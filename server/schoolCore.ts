import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  getKvConfig,
  getStorageStatus,
  kvCommand,
  kvPipeline,
  recordSiteActivity,
  type StorageStatus,
} from './activityLog.js';
import { checkEndpointRateLimit, normalizeIpValue } from './httpUtils.js';

export { getKvConfig, getStorageStatus, kvCommand, kvPipeline, type StorageStatus };

export interface SchoolSessionVariantLock {
  listening?: string;
  reading?: string;
  writing?: string;
}

export interface SchoolSession {
  code: string;
  schoolName: string;
  active: boolean;
  restrictEvaluate: boolean;
  disableWritingAi?: boolean;
  fixedVariant?: SchoolSessionVariantLock;
  expiresAt?: string;
  blockRepeat?: boolean;
  maxEvaluations: number | null;
  evaluationsUsed: number;
  createdAt: string;
  closedAt?: string;
  ownerId?: string;
  ownerIds?: string[];
  ownerSecret?: string;
}

export interface ArchivedSessionSummary {
  code: string;
  resultsCount: number;
  lastResultAt: string;
}

export interface SchoolSettings {
  requireSessionCodeForEvaluate: boolean;
}

export type SchoolResultMode =
  | 'examination'
  | 'mock-listening'
  | 'mock-reading'
  | 'mock-writing';

export interface SchoolResultEssays {
  task1?: string;
  task2?: string;
  task1Summary?: string;
  task2Summary?: string;
  task1Criteria?: { name: string; band: number }[];
  task2Criteria?: { name: string; band: number }[];
}

export interface SchoolResultWrongQuestions {
  listeningVariantId?: string;
  listeningWrong?: number[];
  readingVariantId?: string;
  readingWrong?: number[];
}

export interface SchoolResultRecord {
  id: string;
  dedupeKey: string;
  studentName: string;
  studentGroup: string;
  sessionCode: string;
  mode: SchoolResultMode;
  completedAt: string;
  bands: {
    listening?: number;
    reading?: number;
    writing?: number;
    writingTask1?: number;
    writingTask2?: number;
    overall: number;
  };
  summary: {
    listeningRaw?: string;
    readingRaw?: string;
    wrongCount?: number;
    totalQuestions?: number;
    wordCounts?: { task1?: number; task2?: number };
    summaryText: string;
  };
  integrity: {
    tabSwitches: number;
    pasteCount: number;
    pastedChars: number;
  };
  essays?: SchoolResultEssays;
  wrongQuestions?: SchoolResultWrongQuestions;
}

export type AuthRole = 'teacher' | 'developer';

export interface AuthContext {
  role: AuthRole;
  ownerId: string | null;
}

export const PUBLIC_SESSION_BUCKET = '__PUBLIC__';

interface SchoolStoreData {
  sessions: SchoolSession[];
  results: SchoolResultRecord[];
  settings: SchoolSettings;
  developerKeyHash?: string;
}

// Legacy v1 single-blob key (read-only migration source)
const LEGACY_STORE_KEY = 'easy9band:school_store:v1';

// Atomic v2 Redis keys (safe for 200+ concurrent serverless writes)
const SESSIONS_HASH_KEY = 'easy9band:sessions:v2';
const EVAL_COUNTS_HASH_KEY = 'easy9band:eval_counts:v2';
const SETTINGS_KEY = 'easy9band:settings:v2';
const RESULT_SESSIONS_SET_KEY = 'easy9band:result_sessions:v2';
const RESULTS_HASH_PREFIX = 'easy9band:results:v2:';
const PUBLIC_RESULTS_KV_KEY = 'easy9band:public_results:v2';
const DEV_KEY_HASH_KV_KEY = 'easy9band:dev_key_hash:v1';
const MIGRATED_FLAG_KEY = 'easy9band:migrated_v2:flag';

const MAX_LOCAL_RESULTS = 10_000;
const DEV_EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

let memoryStore: SchoolStoreData | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();
let v2MigrationChecked = false;

function resultsHashKey(sessionCode: string): string {
  if (sessionCode === PUBLIC_SESSION_BUCKET) return PUBLIC_RESULTS_KV_KEY;
  return `${RESULTS_HASH_PREFIX}${sessionCode}`;
}

function createDefaultStore(): SchoolStoreData {
  return {
    sessions: [],
    results: [],
    settings: {
      requireSessionCodeForEvaluate: false,
    },
  };
}



function parseHashResult(raw: unknown): Map<string, string> {
  const map = new Map<string, string>();
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const k = raw[i];
      const v = raw[i + 1];
      if (typeof k === 'string' && typeof v === 'string') {
        map.set(k, v);
      }
    }
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === 'string') map.set(k, v);
    }
  }
  return map;
}

function parseJsonSafe<T>(raw: string | null | undefined): T | null {
  if (typeof raw !== 'string' || raw.length === 0) return null;
  try {
    let parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'string') {
      parsed = JSON.parse(parsed);
    }
    return parsed as T;
  } catch {
    return null;
  }
}

/**
 * One-time transparent migration from legacy single-blob v1 key to atomic v2 Redis Hashes.
 */
async function ensureKvMigrated(kv: { url: string; token: string }): Promise<void> {
  if (v2MigrationChecked) return;
  try {
    const flag = await kvCommand<string | null>(kv, ['GET', MIGRATED_FLAG_KEY]);
    if (flag === '1') {
      v2MigrationChecked = true;
      return;
    }

    const legacyRaw = await kvCommand<string | null>(kv, ['GET', LEGACY_STORE_KEY]);
    const legacy = sanitizeLoadedStore(parseJsonSafe<unknown>(legacyRaw));
    const commands: (string | number)[][] = [];

    for (const s of legacy.sessions) {
      const code = normalizeSessionCode(s.code);
      if (!code) continue;
      commands.push(['HSETNX', SESSIONS_HASH_KEY, code, JSON.stringify({ ...s, code })]);
      if (typeof s.evaluationsUsed === 'number' && s.evaluationsUsed > 0) {
        commands.push(['HSETNX', EVAL_COUNTS_HASH_KEY, code, Math.round(s.evaluationsUsed)]);
      }
    }

    for (const r of legacy.results) {
      const code = normalizeSessionCode(r.sessionCode);
      if (!code) continue;
      const field = r.dedupeKey || r.id;
      commands.push(['HSETNX', resultsHashKey(code), field, JSON.stringify({ ...r, sessionCode: code })]);
      commands.push(['SADD', RESULT_SESSIONS_SET_KEY, code]);
    }

    commands.push(['SETNX', SETTINGS_KEY, JSON.stringify(legacy.settings)]);
    commands.push(['SET', MIGRATED_FLAG_KEY, '1']);

    // Send in batches of 200 commands to respect Upstash payload sizes
    for (let i = 0; i < commands.length; i += 200) {
      await kvPipeline(kv, commands.slice(i, i + 200));
    }
    v2MigrationChecked = true;
  } catch (err) {
    console.warn('KV v2 migration check skipped due to transient error:', err);
  }
}

let sessionCodeCache: { codes: Set<string>; fetchedAt: number } | null = null;
const SESSION_CODE_CACHE_TTL_MS = 30_000;

function invalidateSessionCodeCache(): void {
  sessionCodeCache = null;
}

export async function isKnownSessionCode(rawCode: unknown): Promise<boolean> {
  const code = normalizeSessionCode(rawCode);
  if (!code) return false;
  const now = Date.now();
  if (sessionCodeCache && now - sessionCodeCache.fetchedAt < SESSION_CODE_CACHE_TTL_MS) {
    if (sessionCodeCache.codes.has(code)) return true;
  }

  const kv = getKvConfig();
  if (kv) {
    try {
      await ensureKvMigrated(kv);
      const exists = await kvCommand<number>(kv, ['HEXISTS', SESSIONS_HASH_KEY, code]);
      if (exists === 1) {
        if (!sessionCodeCache || now - sessionCodeCache.fetchedAt >= SESSION_CODE_CACHE_TTL_MS) {
          sessionCodeCache = { codes: new Set([code]), fetchedAt: now };
        } else {
          sessionCodeCache.codes.add(code);
        }
        return true;
      }
      return false;
    } catch (err) {
      console.warn('KV HEXISTS check failed, falling back to local store:', err);
    }
  }

  const store = await readLocalStore();
  const codes = new Set(store.sessions.map((s) => normalizeSessionCode(s.code)).filter(Boolean));
  sessionCodeCache = { codes, fetchedAt: now };
  return codes.has(code);
}

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

export function getFallbackFilePath(): string {
  if (isVercelRuntime()) {
    return path.join(os.tmpdir(), 'easy9band-school-store.json');
  }
  return path.join(process.cwd(), '.easy9band-data', 'school-store.json');
}

function sanitizeLoadedStore(raw: unknown): SchoolStoreData {
  if (typeof raw !== 'object' || raw === null) return createDefaultStore();
  const obj = raw as Partial<SchoolStoreData>;
  return {
    sessions: Array.isArray(obj.sessions) ? obj.sessions : [],
    results: Array.isArray(obj.results) ? obj.results : [],
    settings: {
      requireSessionCodeForEvaluate: Boolean(obj.settings?.requireSessionCodeForEvaluate),
    },
    ...(typeof obj.developerKeyHash === 'string' && obj.developerKeyHash.length > 0
      ? { developerKeyHash: obj.developerKeyHash }
      : {}),
  };
}

async function readLocalStore(): Promise<SchoolStoreData> {
  const filePath = getFallbackFilePath();
  try {
    const content = await fs.readFile(filePath, 'utf8');
    const parsed = sanitizeLoadedStore(JSON.parse(content));
    memoryStore = parsed;
    return parsed;
  } catch {
    if (!memoryStore) memoryStore = createDefaultStore();
    return memoryStore;
  }
}

async function writeLocalStore(data: SchoolStoreData): Promise<void> {
  memoryStore = data;
  const serialized = JSON.stringify(data);
  const filePath = getFallbackFilePath();
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, serialized, 'utf8');
  } catch (err) {
    console.warn('Fallback store file write failed (keeping in-memory):', err);
  }
}

function withLocalStoreLock<T>(
  task: (store: SchoolStoreData) => Promise<{ nextStore?: SchoolStoreData; result: T }>,
): Promise<T> {
  const run = writeQueue.then(async () => {
    const current = await readLocalStore();
    const cloned: SchoolStoreData = JSON.parse(JSON.stringify(current)) as SchoolStoreData;
    const { nextStore, result } = await task(cloned);
    if (nextStore) {
      await writeLocalStore(nextStore);
      invalidateSessionCodeCache();
    }
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

async function readKvSessionsWithCounts(kv: { url: string; token: string }): Promise<{
  sessions: SchoolSession[];
  settings: SchoolSettings;
}> {
  await ensureKvMigrated(kv);
  const [rawSessions, rawCounts, rawSettings] = await kvPipeline(kv, [
    ['HGETALL', SESSIONS_HASH_KEY],
    ['HGETALL', EVAL_COUNTS_HASH_KEY],
    ['GET', SETTINGS_KEY],
  ]);

  const countsMap = parseHashResult(rawCounts);
  const sessionsMap = parseHashResult(rawSessions);
  const sessions: SchoolSession[] = [];

  for (const [, rawVal] of sessionsMap.entries()) {
    const parsed = parseJsonSafe<SchoolSession>(rawVal);
    if (!parsed || typeof parsed.code !== 'string') continue;
    const atomicCountRaw = countsMap.get(parsed.code);
    const atomicCount = atomicCountRaw !== undefined ? Number.parseInt(atomicCountRaw, 10) : NaN;
    sessions.push({
      ...parsed,
      evaluationsUsed: Number.isFinite(atomicCount)
        ? Math.max(parsed.evaluationsUsed ?? 0, atomicCount)
        : parsed.evaluationsUsed ?? 0,
    });
  }

  sessions.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const parsedSettings = parseJsonSafe<Partial<SchoolSettings>>(
    typeof rawSettings === 'string' ? rawSettings : null,
  );
  const settings: SchoolSettings = {
    requireSessionCodeForEvaluate: Boolean(parsedSettings?.requireSessionCodeForEvaluate),
  };

  return { sessions, settings };
}

async function readKvResultsForSession(
  kv: { url: string; token: string },
  sessionCode: string,
): Promise<SchoolResultRecord[]> {
  await ensureKvMigrated(kv);
  const raw = await kvCommand(kv, ['HGETALL', resultsHashKey(sessionCode)]);
  const map = parseHashResult(raw);
  const records: SchoolResultRecord[] = [];
  for (const rawVal of map.values()) {
    const parsed = parseJsonSafe<SchoolResultRecord>(rawVal);
    if (parsed && typeof parsed.id === 'string') {
      records.push(parsed);
    }
  }
  records.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  return records;
}

export function normalizeSessionCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24);
}

const SESSION_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateSessionCode(existingCodes: Set<string>): string {
  for (let i = 0; i < 20; i++) {
    const bytes = crypto.randomBytes(6);
    let suffix = '';
    for (let j = 0; j < 6; j++) {
      suffix += SESSION_CODE_ALPHABET[bytes[j] % SESSION_CODE_ALPHABET.length];
    }
    const candidate = `SCH-${suffix}`;
    if (!existingCodes.has(candidate)) return candidate;
  }
  return `SCH-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

const DEFAULT_TEACHER_CODE_SALT = 'easy9band:teacher_code:v1';
const DEFAULT_TEACHER_CODE_HASH =
  '8d7ac34793764579ba99759426a2ba1c12230a6da6b6cad9cb13cd63e57b1f37';

const OWNER_SECRET_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateOwnerSecret(): string {
  const bytes = crypto.randomBytes(8);
  let chars = '';
  for (let i = 0; i < 8; i++) {
    chars += OWNER_SECRET_ALPHABET[bytes[i] % OWNER_SECRET_ALPHABET.length];
  }
  return `KEY-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

function normalizeOwnerId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return /^tch_[a-zA-Z0-9_-]{12,64}$/.test(trimmed) ? trimmed : null;
}

function createOwnerId(): string {
  return `tch_${crypto.randomBytes(16).toString('hex')}`;
}

function normalizeOwnerSecret(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 32);
}

function hashTeacherCode(candidate: string): string {
  return crypto
    .createHash('sha256')
    .update(`${DEFAULT_TEACHER_CODE_SALT}:${candidate}`)
    .digest('hex');
}

function isPinConfigured(): boolean {
  return true;
}

function isEnvDeveloperKeyConfigured(): boolean {
  return Boolean(process.env.DEVELOPER_SECRET_KEY?.trim());
}

function isDevModeAllowed(): boolean {
  return false;
}

function hasPersistentSigningSecret(): boolean {
  return Boolean(
    process.env.AUTH_SIGNING_SECRET?.trim() ||
      getKvConfig()?.token ||
      process.env.DEVELOPER_SECRET_KEY?.trim(),
  );
}

function getSigningSecret(role: AuthRole): string {
  if (role === 'developer') {
    const base =
      process.env.DEVELOPER_SECRET_KEY?.trim() ||
      process.env.AUTH_SIGNING_SECRET?.trim() ||
      getKvConfig()?.token ||
      DEV_EPHEMERAL_SECRET;
    return crypto.createHmac('sha256', base).update('easy9band:token:developer:v2').digest('hex');
  }

  // Never fall back to hardcoded source constants or the shared login PIN for HMAC signing
  const base =
    process.env.AUTH_SIGNING_SECRET?.trim() ||
    getKvConfig()?.token ||
    process.env.DEVELOPER_SECRET_KEY?.trim() ||
    DEV_EPHEMERAL_SECRET;
  return crypto.createHmac('sha256', base).update('easy9band:token:teacher:v2').digest('hex');
}

function verifyTeacherCode(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  const explicitTeacherCode = process.env.TEACHER_ACCESS_CODE?.trim();
  if (explicitTeacherCode) {
    return timingSafeEqualString(trimmed, explicitTeacherCode);
  }
  return timingSafeEqualString(hashTeacherCode(trimmed), DEFAULT_TEACHER_CODE_HASH);
}

function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyDeveloperSecretHash(secret: string, encodedHash: string): boolean {
  const parts = encodedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, storedHex] = parts;
  if (!salt || !storedHex) return false;
  try {
    const derived = crypto.scryptSync(secret, salt, 64);
    const stored = Buffer.from(storedHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

async function readClaimedDeveloperKeyHash(): Promise<string | null> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const val = await kvCommand<string | null>(kv, ['GET', DEV_KEY_HASH_KV_KEY]);
      if (typeof val === 'string' && val.startsWith('scrypt:')) return val;
      return null;
    } catch (err) {
      console.warn('KV dev key hash lookup failed:', err);
      return null;
    }
  }
  if (isVercelRuntime()) return null;
  const store = await readLocalStore();
  return typeof store.developerKeyHash === 'string' && store.developerKeyHash.startsWith('scrypt:')
    ? store.developerKeyHash
    : null;
}

async function verifyDeveloperSecretAsync(candidate: string): Promise<boolean> {
  if (!candidate) return false;
  const envKey = process.env.DEVELOPER_SECRET_KEY?.trim();
  if (envKey) {
    return timingSafeEqualString(candidate, envKey);
  }
  const claimedHash = await readClaimedDeveloperKeyHash();
  if (!claimedHash) return false;
  return verifyDeveloperSecretHash(candidate, claimedHash);
}

async function isDeveloperKeyConfiguredAsync(): Promise<boolean> {
  if (isEnvDeveloperKeyConfigured()) return true;
  const claimedHash = await readClaimedDeveloperKeyHash();
  return Boolean(claimedHash);
}

function issueAuthToken(role: AuthRole, ownerId: string | null = null): string {
  const payload = Buffer.from(
    JSON.stringify({
      role,
      ...(role === 'teacher' && ownerId ? { ownerId } : {}),
      exp: Date.now() + 12 * 60 * 60 * 1000,
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret(role))
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAuthContext(authHeader?: string | null): AuthContext | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  let parsed: { role?: string; ownerId?: string; exp?: number };
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      role?: string;
      ownerId?: string;
      exp?: number;
    };
  } catch {
    return null;
  }

  if (parsed.role !== 'developer' && parsed.role !== 'teacher') return null;
  if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret(parsed.role))
    .update(payloadB64)
    .digest('base64url');
  if (!timingSafeEqualString(sigB64, expectedSig)) return null;

  if (parsed.role === 'developer') {
    return { role: 'developer', ownerId: null };
  }

  const ownerId = normalizeOwnerId(parsed.ownerId);
  if (!ownerId) return null;
  return { role: 'teacher', ownerId };
}

export function verifyAuthRole(authHeader?: string | null): AuthRole | null {
  return verifyAuthContext(authHeader)?.role ?? null;
}

export function verifyAdminAuth(authHeader?: string | null): boolean {
  return verifyAuthContext(authHeader) !== null;
}

export function verifyDeveloperAuth(authHeader?: string | null): boolean {
  return verifyAuthContext(authHeader)?.role === 'developer';
}

function canAccessSession(auth: AuthContext, session: SchoolSession): boolean {
  if (auth.role === 'developer') return true;
  if (!auth.ownerId) return false;
  if (session.ownerId === auth.ownerId) return true;
  return Array.isArray(session.ownerIds) && session.ownerIds.includes(auth.ownerId);
}

async function readSessionByCode(
  code: string,
  options?: { throwOnKvError?: boolean },
): Promise<SchoolSession | null> {
  const clean = normalizeSessionCode(code);
  if (!clean) return null;
  const kv = getKvConfig();
  if (kv) {
    try {
      await ensureKvMigrated(kv);
      const raw = await kvCommand<string | null>(kv, ['HGET', SESSIONS_HASH_KEY, clean]);
      return parseJsonSafe<SchoolSession>(raw);
    } catch (err) {
      console.warn('KV readSessionByCode failed:', err);
      if (options?.throwOnKvError) throw err;
      return null;
    }
  }
  const store = await readLocalStore();
  return store.sessions.find((s) => s.code === clean) ?? null;
}

export async function canAuthAccessSessionCode(
  auth: AuthContext,
  sessionCode: string,
): Promise<boolean> {
  if (auth.role === 'developer') return true;
  const session = await readSessionByCode(sessionCode, { throwOnKvError: true });
  if (!session) return false;
  return canAccessSession(auth, session);
}

const AUTH_RATE_WINDOW_SEC = 15 * 60;
const MAX_AUTH_ATTEMPTS_PER_WINDOW = 15;
const localAuthAttempts = new Map<string, number[]>();

function isSessionExpired(session: SchoolSession, nowMs = Date.now()): boolean {
  if (!session.expiresAt) return false;
  const expMs = Date.parse(session.expiresAt);
  return Number.isFinite(expMs) && nowMs > expMs;
}

function isSessionEffectivelyActive(session: SchoolSession, nowMs = Date.now()): boolean {
  return session.active && !isSessionExpired(session, nowMs);
}

function sanitizeVariantLock(raw: unknown): SchoolSessionVariantLock | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const out: SchoolSessionVariantLock = {};
  if (typeof obj.listening === 'string' && /^v[1-6]$/.test(obj.listening.trim())) {
    out.listening = obj.listening.trim();
  }
  if (typeof obj.reading === 'string' && /^v[1-6]$/.test(obj.reading.trim())) {
    out.reading = obj.reading.trim();
  }
  if (typeof obj.writing === 'string' && /^w[1-6]$/.test(obj.writing.trim())) {
    out.writing = obj.writing.trim();
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

async function checkAuthRateLimit(clientIp?: string): Promise<{ allowed: boolean; status?: number }> {
  const ip = normalizeIpValue(clientIp);
  const res = await checkEndpointRateLimit({
    namespace: 'auth',
    key: ip,
    limit: MAX_AUTH_ATTEMPTS_PER_WINDOW,
    windowSec: AUTH_RATE_WINDOW_SEC,
    failClosedInProd: true,
  });
  return { allowed: res.allowed, status: res.status };
}

function sanitizeSessionForResponse(
  session: SchoolSession,
  extra?: { resultsCount?: number; lastResultAt?: string },
) {
  const expired = isSessionExpired(session);
  return {
    code: session.code,
    schoolName: session.schoolName,
    active: session.active && !expired,
    restrictEvaluate: session.restrictEvaluate,
    ...(session.disableWritingAi ? { disableWritingAi: true } : {}),
    ...(session.fixedVariant ? { fixedVariant: session.fixedVariant } : {}),
    ...(session.expiresAt ? { expiresAt: session.expiresAt } : {}),
    ...(session.blockRepeat ? { blockRepeat: true } : {}),
    maxEvaluations: session.maxEvaluations,
    evaluationsUsed: session.evaluationsUsed,
    createdAt: session.createdAt,
    ...(session.closedAt ? { closedAt: session.closedAt } : {}),
    ...(session.ownerSecret ? { ownerSecret: session.ownerSecret } : {}),
    ...(typeof extra?.resultsCount === 'number' ? { resultsCount: extra.resultsCount } : {}),
    ...(extra?.lastResultAt ? { lastResultAt: extra.lastResultAt } : {}),
  };
}

export async function handleSessionsGet(
  query: { action?: string | null; code?: string | null },
  authHeader?: string | null,
  meta?: { clientIp?: string },
): Promise<{ status: number; body: unknown }> {
  const storageStatus = getStorageStatus();

  if (query.action === 'auth-status') {
    const developerConfigured = await isDeveloperKeyConfiguredAsync();
    const isAuthed = Boolean(verifyAuthContext(authHeader));
    return {
      status: 200,
      body: {
        pinConfigured: isPinConfigured(),
        developerConfigured,
        devMode: isDevModeAllowed(),
        ...(isAuthed ? { storageStatus } : {}),
      },
    };
  }

  if (query.code !== undefined && query.code !== null && query.code.trim() !== '') {
    const rl = await checkEndpointRateLimit({
      namespace: 'session-lookup',
      key: normalizeIpValue(meta?.clientIp),
      limit: 400,
      windowSec: 15 * 60,
    });
    if (!rl.allowed) {
      return {
        status: rl.status ?? 429,
        body: {
          valid: false,
          error: 'Слишком много проверок кода сессии. Подождите немного и попробуйте снова.',
        },
      };
    }

    const code = normalizeSessionCode(query.code);
    let found: SchoolSession | undefined;

    const kv = getKvConfig();
    if (kv) {
      try {
        await ensureKvMigrated(kv);
        const raw = await kvCommand<string | null>(kv, ['HGET', SESSIONS_HASH_KEY, code]);
        found = parseJsonSafe<SchoolSession>(raw) ?? undefined;
      } catch (err) {
        console.warn('KV session lookup failed:', err);
        return {
          status: 503,
          body: {
            valid: false,
            error: 'Временная ошибка базы данных при проверке кода сессии. Попробуйте через пару секунд.',
          },
        };
      }
    } else {
      const store = await readLocalStore();
      found = store.sessions.find((s) => s.code === code);
    }

    if (!found) {
      return {
        status: 404,
        body: {
          valid: false,
          error: `Сессия с кодом «${code}» не найдена. Проверьте код у преподавателя.`,
        },
      };
    }
    if (!found.active || isSessionExpired(found)) {
      return {
        status: 403,
        body: {
          valid: false,
          error: isSessionExpired(found)
            ? `Время действия сессии «${found.code}» истекло.`
            : `Сессия «${found.code}» сейчас закрыта организатором.`,
        },
      };
    }
    return {
      status: 200,
      body: {
        valid: true,
        session: {
          code: found.code,
          schoolName: found.schoolName,
          active: true,
          restrictEvaluate: found.restrictEvaluate,
          ...(found.disableWritingAi ? { disableWritingAi: true } : {}),
          ...(found.fixedVariant ? { fixedVariant: found.fixedVariant } : {}),
          ...(found.expiresAt ? { expiresAt: found.expiresAt } : {}),
          ...(found.blockRepeat ? { blockRepeat: true } : {}),
        },
      },
    };
  }

  const auth = verifyAuthContext(authHeader);
  if (!auth) {
    return { status: 401, body: { error: 'Требуется вход по коду доступа.' } };
  }

  const kv = getKvConfig();
  if (kv) {
    try {
      const { sessions: allSessions, settings } = await readKvSessionsWithCounts(kv);
      const visibleSessions = allSessions.filter((s) => canAccessSession(auth, s));
      const allCodes = new Set<string>(visibleSessions.map((s) => s.code));

      if (auth.role === 'developer') {
        const resultSessionCodesRaw = await kvCommand<string[] | null>(kv, [
          'SMEMBERS',
          RESULT_SESSIONS_SET_KEY,
        ]);
        if (Array.isArray(resultSessionCodesRaw)) {
          for (const c of resultSessionCodesRaw) {
            const norm = normalizeSessionCode(c);
            if (norm) allCodes.add(norm);
          }
        }
      }

      const codeList = Array.from(allCodes);
      const counts = new Map<string, number>();
      const lastResultMap = new Map<string, string>();

      if (codeList.length > 0) {
        const pipeResults = await kvPipeline(
          kv,
          codeList.map((c) => ['HVALS', resultsHashKey(c)]),
        );
        for (let i = 0; i < codeList.length; i++) {
          const code = codeList[i];
          const rawVals = pipeResults[i];
          if (!Array.isArray(rawVals) || rawVals.length === 0) continue;
          counts.set(code, rawVals.length);
          let latestIso = '';
          let latestTs = 0;
          for (const rv of rawVals) {
            const rec = parseJsonSafe<{ completedAt?: string }>(typeof rv === 'string' ? rv : null);
            if (!rec?.completedAt) continue;
            const ts = Date.parse(rec.completedAt);
            if (!Number.isNaN(ts) && ts > latestTs) {
              latestTs = ts;
              latestIso = rec.completedAt;
            }
          }
          if (latestIso) lastResultMap.set(code, latestIso);
        }
      }

      const archivedSessions: ArchivedSessionSummary[] = [];
      if (auth.role === 'developer') {
        const sessionCodeSet = new Set(allSessions.map((s) => s.code));
        for (const [code, resultsCount] of counts.entries()) {
          if (!sessionCodeSet.has(code)) {
            archivedSessions.push({
              code,
              resultsCount,
              lastResultAt: lastResultMap.get(code) ?? new Date().toISOString(),
            });
          }
        }
        archivedSessions.sort((a, b) => Date.parse(b.lastResultAt) - Date.parse(a.lastResultAt));
      }

      return {
        status: 200,
        body: {
          sessions: visibleSessions.map((s) =>
            sanitizeSessionForResponse(s, {
              resultsCount: counts.get(s.code) ?? 0,
              lastResultAt: lastResultMap.get(s.code),
            }),
          ),
          archivedSessions,
          settings,
          storageStatus,
        },
      };
    } catch (err) {
      console.warn('KV sessions list failed:', err);
      return {
        status: 503,
        body: { error: 'Временная ошибка базы данных при загрузке сессий. Попробуйте снова.' },
      };
    }
  }

  const store = await readLocalStore();
  const visibleSessions = store.sessions.filter((s) => canAccessSession(auth, s));
  const visibleCodeSet = new Set(visibleSessions.map((s) => s.code));
  const counts = new Map<string, number>();
  const lastResultMap = new Map<string, string>();
  for (const r of store.results) {
    const code = normalizeSessionCode(r.sessionCode);
    if (!code) continue;
    if (auth.role !== 'developer' && !visibleCodeSet.has(code)) continue;
    counts.set(code, (counts.get(code) ?? 0) + 1);
    const prevLast = lastResultMap.get(code);
    if (!prevLast || Date.parse(r.completedAt) > Date.parse(prevLast)) {
      lastResultMap.set(code, r.completedAt);
    }
  }

  const archivedSessions: ArchivedSessionSummary[] = [];
  if (auth.role === 'developer') {
    const sessionCodeSet = new Set(store.sessions.map((s) => s.code));
    for (const [code, resultsCount] of counts.entries()) {
      if (!sessionCodeSet.has(code)) {
        archivedSessions.push({
          code,
          resultsCount,
          lastResultAt: lastResultMap.get(code) ?? new Date().toISOString(),
        });
      }
    }
    archivedSessions.sort((a, b) => Date.parse(b.lastResultAt) - Date.parse(a.lastResultAt));
  }

  return {
    status: 200,
    body: {
      sessions: visibleSessions.map((s) =>
        sanitizeSessionForResponse(s, {
          resultsCount: counts.get(s.code) ?? 0,
          lastResultAt: lastResultMap.get(s.code),
        }),
      ),
      archivedSessions,
      settings: store.settings,
      storageStatus,
    },
  };
}

export async function handleSessionsPost(
  rawBody: unknown,
  authHeader?: string | null,
  meta?: { clientIp?: string },
): Promise<{ status: number; body: unknown }> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return { status: 400, body: { error: 'Некорректный запрос.' } };
  }

  const body = rawBody as Record<string, unknown>;
  const action = typeof body.action === 'string' ? body.action : '';

  if (action === 'claim-developer-key') {
    return {
      status: 403,
      body: {
        error:
          'Регистрация ключа разработчика через API отключена в целях безопасности. Задайте DEVELOPER_SECRET_KEY в переменных окружения сервера.',
      },
    };
  }

  if (action === 'login') {
    const authRl = await checkAuthRateLimit(meta?.clientIp);
    if (!authRl.allowed) {
      if (authRl.status === 503) {
        return {
          status: 503,
          body: { error: 'Временная ошибка базы данных при проверке входа. Попробуйте снова.' },
        };
      }
      return {
        status: 429,
        body: { error: 'Слишком много попыток входа. Подождите 15 минут и попробуйте снова.' },
      };
    }
    if (isVercelRuntime() && !hasPersistentSigningSecret()) {
      return {
        status: 503,
        body: {
          error:
            'На сервере не задан секрет подписи токенов (AUTH_SIGNING_SECRET). Добавьте переменную окружения в Vercel.',
        },
      };
    }
    const storageStatus = getStorageStatus();
    const givenPin = typeof body.pin === 'string' ? body.pin.trim() : '';
    const loginMode =
      body.loginMode === 'teacher' || body.loginMode === 'developer' ? body.loginMode : 'auto';

    if (loginMode === 'developer') {
      if (!(await isDeveloperKeyConfiguredAsync())) {
        return {
          status: 503,
          body: {
            error:
              'Ключ разработчика не настроен на сервере. Добавьте DEVELOPER_SECRET_KEY в Settings → Environment Variables.',
          },
        };
      }
      if (!givenPin || !(await verifyDeveloperSecretAsync(givenPin))) {
        return { status: 401, body: { error: 'Неверный секретный ключ разработчика.' } };
      }
      return {
        status: 200,
        body: {
          token: issueAuthToken('developer', null),
          role: 'developer' as AuthRole,
          devMode: false,
          storageStatus,
        },
      };
    }

    if (loginMode === 'auto' && givenPin && (await verifyDeveloperSecretAsync(givenPin))) {
      return {
        status: 200,
        body: {
          token: issueAuthToken('developer', null),
          role: 'developer' as AuthRole,
          devMode: false,
          storageStatus,
        },
      };
    }

    if (!givenPin || !verifyTeacherCode(givenPin)) {
      return { status: 401, body: { error: 'Неверный код доступа учителя.' } };
    }

    const ownerId = normalizeOwnerId(body.ownerId) ?? createOwnerId();
    return {
      status: 200,
      body: {
        token: issueAuthToken('teacher', ownerId),
        role: 'teacher' as AuthRole,
        ownerId,
        devMode: false,
        storageStatus,
      },
    };
  }

  const auth = verifyAuthContext(authHeader);
  if (!auth) {
    return { status: 401, body: { error: 'Сессия истекла или не подтверждена. Войдите снова.' } };
  }
  const actorRole = auth.role;

  const kv = getKvConfig();

  if (action === 'attach') {
    if (actorRole !== 'teacher' || !auth.ownerId) {
      return { status: 400, body: { error: 'Привязка сессии требуется только для учителя.' } };
    }
    const authRl = await checkAuthRateLimit(meta?.clientIp);
    if (!authRl.allowed) {
      if (authRl.status === 503) {
        return {
          status: 503,
          body: { error: 'Временная ошибка базы данных. Попробуйте снова.' },
        };
      }
      return {
        status: 429,
        body: { error: 'Слишком много попыток привязки. Подождите 15 минут.' },
      };
    }
    const code = normalizeSessionCode(body.code);
    const ownerSecret = normalizeOwnerSecret(body.ownerSecret);
    if (!code || !ownerSecret) {
      return { status: 400, body: { error: 'Укажите код сессии и личный ключ доступа к сессии.' } };
    }

    if (kv) {
      try {
        await ensureKvMigrated(kv);
        const raw = await kvCommand<string | null>(kv, ['HGET', SESSIONS_HASH_KEY, code]);
        const target = parseJsonSafe<SchoolSession>(raw);
        if (
          !target ||
          !target.ownerSecret ||
          !timingSafeEqualString(ownerSecret, normalizeOwnerSecret(target.ownerSecret))
        ) {
          return { status: 403, body: { error: 'Неверный код сессии или ключ доступа учителя.' } };
        }
        const nextOwners = new Set<string>(Array.isArray(target.ownerIds) ? target.ownerIds : []);
        if (target.ownerId) nextOwners.add(target.ownerId);
        nextOwners.add(auth.ownerId);
        target.ownerIds = Array.from(nextOwners);
        await kvCommand(kv, ['HSET', SESSIONS_HASH_KEY, code, JSON.stringify(target)]);
        const attachedCountRaw = await kvCommand<number>(kv, ['HLEN', resultsHashKey(code)]);
        const attachedCount = typeof attachedCountRaw === 'number' ? attachedCountRaw : 0;
        return {
          status: 200,
          body: {
            session: sanitizeSessionForResponse(target, { resultsCount: attachedCount }),
            storageStatus: getStorageStatus(),
          },
        };
      } catch (err) {
        console.warn('KV attach session failed:', err);
        return { status: 503, body: { error: 'Не удалось привязать сессию. Попробуйте позже.' } };
      }
    }

    return withLocalStoreLock<{ status: number; body: unknown }>(async (store) => {
      const target = store.sessions.find((s) => s.code === code);
      if (
        !target ||
        !target.ownerSecret ||
        !timingSafeEqualString(ownerSecret, normalizeOwnerSecret(target.ownerSecret))
      ) {
        return {
          result: { status: 403, body: { error: 'Неверный код сессии или ключ доступа учителя.' } },
        };
      }
      const nextOwners = new Set<string>(Array.isArray(target.ownerIds) ? target.ownerIds : []);
      if (target.ownerId) nextOwners.add(target.ownerId);
      nextOwners.add(auth.ownerId!);
      target.ownerIds = Array.from(nextOwners);
      const localCount = store.results.filter((r) => normalizeSessionCode(r.sessionCode) === code).length;
      return {
        nextStore: store,
        result: {
          status: 200,
          body: {
            session: sanitizeSessionForResponse(target, { resultsCount: localCount }),
            storageStatus: getStorageStatus(),
          },
        },
      };
    });
  }

  if (action === 'create') {
    const schoolName =
      typeof body.schoolName === 'string' ? body.schoolName.trim().slice(0, 120) : '';
    if (!schoolName) {
      return { status: 400, body: { error: 'Укажите название школы или группы.' } };
    }

    const customCode = normalizeSessionCode(body.code);
    const restrictEvaluate = Boolean(body.restrictEvaluate);
    const disableWritingAi = Boolean(body.disableWritingAi);
    const blockRepeat = Boolean(body.blockRepeat);
    const fixedVariant = sanitizeVariantLock(body.fixedVariant);
    let expiresAt: string | undefined;
    if (typeof body.expiresInMinutes === 'number' && Number.isFinite(body.expiresInMinutes) && body.expiresInMinutes >= 15 && body.expiresInMinutes <= 43_200) {
      expiresAt = new Date(Date.now() + Math.round(body.expiresInMinutes) * 60_000).toISOString();
    } else if (typeof body.expiresAt === 'string' && !Number.isNaN(Date.parse(body.expiresAt))) {
      expiresAt = new Date(Date.parse(body.expiresAt)).toISOString();
    }
    const maxEvaluations =
      typeof body.maxEvaluations === 'number' &&
      Number.isInteger(body.maxEvaluations) &&
      body.maxEvaluations > 0 &&
      body.maxEvaluations <= 10_000
        ? body.maxEvaluations
        : null;
    const ownerSecret = generateOwnerSecret();

    if (kv) {
      try {
        await ensureKvMigrated(kv);
        const [existingKeysRaw, archivedKeysRaw] = await kvPipeline(kv, [
          ['HKEYS', SESSIONS_HASH_KEY],
          ['SMEMBERS', RESULT_SESSIONS_SET_KEY],
        ]);
        const existing = new Set<string>(Array.isArray(existingKeysRaw) ? (existingKeysRaw as string[]) : []);
        const archived = new Set<string>(
          Array.isArray(archivedKeysRaw) ? (archivedKeysRaw as string[]).map((c) => normalizeSessionCode(c)) : [],
        );
        const reservedCodes = new Set<string>([...existing, ...archived]);
        const code = customCode || generateSessionCode(reservedCodes);
        if (code.length < 4) {
          return {
            status: 400,
            body: { error: 'Код сессии должен содержать минимум 4 символа.' },
          };
        }
        // Prevent cross-tenant IDOR: never allow reusing a code that still has archived results
        if (existing.has(code) || archived.has(code)) {
          return {
            status: 409,
            body: { error: `Код сессии «${code}» уже занят или используется в архиве результатов.` },
          };
        }

        const session: SchoolSession = {
          code,
          schoolName,
          active: true,
          restrictEvaluate,
          ...(disableWritingAi ? { disableWritingAi: true } : {}),
          ...(blockRepeat ? { blockRepeat: true } : {}),
          ...(fixedVariant ? { fixedVariant } : {}),
          ...(expiresAt ? { expiresAt } : {}),
          maxEvaluations,
          evaluationsUsed: 0,
          createdAt: new Date().toISOString(),
          ...(auth.ownerId ? { ownerId: auth.ownerId, ownerIds: [auth.ownerId] } : {}),
          ownerSecret,
        };
        const created = await kvCommand<number>(kv, [
          'HSETNX',
          SESSIONS_HASH_KEY,
          code,
          JSON.stringify(session),
        ]);
        if (created === 0) {
          return { status: 409, body: { error: `Код сессии «${code}» уже существует.` } };
        }
        invalidateSessionCodeCache();
        await recordSiteActivity({
          category: 'session_action',
          action: 'Создана сессия',
          actor: actorRole === 'developer' ? 'Разработчик' : 'Преподаватель',
          sessionCode: code,
          detail: `${schoolName}${maxEvaluations ? ` (лимит эссе: ${maxEvaluations})` : ''}`,
        }).catch(() => undefined);
        return {
          status: 201,
          body: {
            session: sanitizeSessionForResponse(session, { resultsCount: 0 }),
            storageStatus: getStorageStatus(),
          },
        };
      } catch (err) {
        console.warn('KV create session failed:', err);
        return { status: 503, body: { error: 'Временная ошибка базы данных при создании сессии. Попробуйте снова.' } };
      }
    }

    return withLocalStoreLock<{ status: number; body: unknown }>(async (store) => {
      const existing = new Set<string>([
        ...store.sessions.map((s) => s.code),
        ...store.results.map((r) => normalizeSessionCode(r.sessionCode)).filter(Boolean),
      ]);
      const code = customCode || generateSessionCode(existing);
      if (code.length < 4) {
        return {
          result: { status: 400, body: { error: 'Код сессии должен содержать минимум 4 символа.' } },
        };
      }
      if (existing.has(code)) {
        return {
          result: { status: 409, body: { error: `Код сессии «${code}» уже занят или используется в архиве.` } },
        };
      }

      const session: SchoolSession = {
        code,
        schoolName,
        active: true,
        restrictEvaluate,
        ...(disableWritingAi ? { disableWritingAi: true } : {}),
        ...(blockRepeat ? { blockRepeat: true } : {}),
        ...(fixedVariant ? { fixedVariant } : {}),
        ...(expiresAt ? { expiresAt } : {}),
        maxEvaluations,
        evaluationsUsed: 0,
        createdAt: new Date().toISOString(),
        ...(auth.ownerId ? { ownerId: auth.ownerId, ownerIds: [auth.ownerId] } : {}),
        ownerSecret,
      };
      store.sessions.unshift(session);
      await recordSiteActivity({
        category: 'session_action',
        action: 'Создана сессия',
        actor: actorRole === 'developer' ? 'Разработчик' : 'Преподаватель',
        sessionCode: code,
        detail: `${schoolName}${maxEvaluations ? ` (лимит эссе: ${maxEvaluations})` : ''}`,
      }).catch(() => undefined);
      return {
        nextStore: store,
        result: {
          status: 201,
          body: {
            session: sanitizeSessionForResponse(session, { resultsCount: 0 }),
            storageStatus: getStorageStatus(),
          },
        },
      };
    });
  }

  if (action === 'toggle') {
    const code = normalizeSessionCode(body.code);
    if (!code) {
      return { status: 400, body: { error: 'Укажите код сессии.' } };
    }

    if (kv) {
      try {
        await ensureKvMigrated(kv);
        const raw = await kvCommand<string | null>(kv, ['HGET', SESSIONS_HASH_KEY, code]);
        const target = parseJsonSafe<SchoolSession>(raw);
        if (!target) {
          return { status: 404, body: { error: 'Сессия не найдена.' } };
        }
        if (!canAccessSession(auth, target)) {
          return { status: 403, body: { error: 'Нет доступа к чужой сессии.' } };
        }
        if (typeof body.active === 'boolean') {
          target.active = body.active;
          if (!body.active) {
            target.closedAt = new Date().toISOString();
          } else {
            delete target.closedAt;
            if (isSessionExpired(target)) delete target.expiresAt;
          }
        }
        if (typeof body.restrictEvaluate === 'boolean') {
          target.restrictEvaluate = body.restrictEvaluate;
        }
        if (typeof body.disableWritingAi === 'boolean') {
          target.disableWritingAi = body.disableWritingAi;
        }
        await kvCommand(kv, ['HSET', SESSIONS_HASH_KEY, code, JSON.stringify(target)]);
        invalidateSessionCodeCache();
        return {
          status: 200,
          body: {
            session: sanitizeSessionForResponse(target),
            storageStatus: getStorageStatus(),
          },
        };
      } catch (err) {
        console.warn('KV toggle session failed:', err);
        return { status: 503, body: { error: 'Временная ошибка базы данных при обновлении сессии.' } };
      }
    }

    return withLocalStoreLock<{ status: number; body: unknown }>(async (store) => {
      const target = store.sessions.find((s) => s.code === code);
      if (!target) {
        return { result: { status: 404, body: { error: 'Сессия не найдена.' } } };
      }
      if (!canAccessSession(auth, target)) {
        return { result: { status: 403, body: { error: 'Нет доступа к чужой сессии.' } } };
      }
      if (typeof body.active === 'boolean') {
        target.active = body.active;
        if (!body.active) {
          target.closedAt = new Date().toISOString();
        } else {
          delete target.closedAt;
          if (isSessionExpired(target)) delete target.expiresAt;
        }
      }
      if (typeof body.restrictEvaluate === 'boolean') target.restrictEvaluate = body.restrictEvaluate;
      if (typeof body.disableWritingAi === 'boolean') target.disableWritingAi = body.disableWritingAi;
      return {
        nextStore: store,
        result: {
          status: 200,
          body: {
            session: sanitizeSessionForResponse(target),
            storageStatus: getStorageStatus(),
          },
        },
      };
    });
  }

  if (action === 'delete') {
    const code = normalizeSessionCode(body.code);
    if (!code) {
      return { status: 400, body: { error: 'Укажите код сессии.' } };
    }
    const deleteResults = body.deleteResults === true;

    if (kv) {
      try {
        await ensureKvMigrated(kv);
        const raw = await kvCommand<string | null>(kv, ['HGET', SESSIONS_HASH_KEY, code]);
        const target = parseJsonSafe<SchoolSession>(raw);
        if (!target) {
          return { status: 404, body: { error: 'Сессия не найдена.' } };
        }
        if (!canAccessSession(auth, target)) {
          return { status: 403, body: { error: 'Нет доступа к чужой сессии.' } };
        }
        const removed = await kvCommand<number>(kv, ['HDEL', SESSIONS_HASH_KEY, code]);
        if (!removed) {
          return { status: 404, body: { error: 'Сессия не найдена.' } };
        }
        let deletedResultsCount = 0;
        const cmds: (string | number)[][] = [['HDEL', EVAL_COUNTS_HASH_KEY, code]];
        if (deleteResults) {
          const prevCount = await kvCommand<number>(kv, ['HLEN', resultsHashKey(code)]);
          deletedResultsCount = typeof prevCount === 'number' ? prevCount : 0;
          cmds.push(['DEL', resultsHashKey(code)]);
          cmds.push(['SREM', RESULT_SESSIONS_SET_KEY, code]);
        }
        await kvPipeline(kv, cmds);
        invalidateSessionCodeCache();
        await recordSiteActivity({
          category: 'session_action',
          action: 'Удалена сессия',
          actor: actorRole === 'developer' ? 'Разработчик' : 'Преподаватель',
          sessionCode: code,
          detail: deleteResults ? `Удалено результатов: ${deletedResultsCount}` : 'Результаты оставлены в архиве',
        }).catch(() => undefined);
        return {
          status: 200,
          body: { ok: true, deletedResultsCount, storageStatus: getStorageStatus() },
        };
      } catch (err) {
        console.warn('KV delete session failed:', err);
        return { status: 503, body: { error: 'Временная ошибка базы данных при удалении сессии.' } };
      }
    }

    return withLocalStoreLock<{ status: number; body: unknown }>(async (store) => {
      const target = store.sessions.find((s) => s.code === code);
      if (!target) {
        return { result: { status: 404, body: { error: 'Сессия не найдена.' } } };
      }
      if (!canAccessSession(auth, target)) {
        return { result: { status: 403, body: { error: 'Нет доступа к чужой сессии.' } } };
      }
      store.sessions = store.sessions.filter((s) => s.code !== code);
      let deletedResultsCount = 0;
      if (deleteResults) {
        const prevResultsLen = store.results.length;
        store.results = store.results.filter((r) => normalizeSessionCode(r.sessionCode) !== code);
        deletedResultsCount = prevResultsLen - store.results.length;
      }
      return {
        nextStore: store,
        result: {
          status: 200,
          body: { ok: true, deletedResultsCount, storageStatus: getStorageStatus() },
        },
      };
    });
  }

  if (action === 'settings') {
    if (actorRole !== 'developer') {
      return {
        status: 403,
        body: { error: 'Изменение глобальных настроек доступно только разработчику.' },
      };
    }
    const requireCode = Boolean(body.requireSessionCodeForEvaluate);
    const nextSettings: SchoolSettings = { requireSessionCodeForEvaluate: requireCode };

    if (kv) {
      try {
        await ensureKvMigrated(kv);
        await kvCommand(kv, ['SET', SETTINGS_KEY, JSON.stringify(nextSettings)]);
        return {
          status: 200,
          body: { settings: nextSettings, storageStatus: getStorageStatus() },
        };
      } catch (err) {
        console.warn('KV settings write failed:', err);
        return {
          status: 503,
          body: { error: 'Не удалось сохранить глобальные настройки в базу данных. Попробуйте снова.' },
        };
      }
    }

    return withLocalStoreLock(async (store) => {
      store.settings.requireSessionCodeForEvaluate = requireCode;
      return {
        nextStore: store,
        result: { status: 200, body: { settings: store.settings, storageStatus: getStorageStatus() } },
      };
    });
  }

  return { status: 400, body: { error: 'Неизвестное действие.' } };
}

export async function verifySessionForEvaluate(sessionCodeRaw?: unknown): Promise<{
  allowed: boolean;
  countedSessionCode?: string;
  status?: number;
  error?: string;
}> {
  const code = normalizeSessionCode(sessionCodeRaw);
  const envStrict = process.env.REQUIRE_SESSION_CODE_FOR_EVALUATE === 'true';
  const kv = getKvConfig();

  if (!code) {
    if (envStrict) {
      return {
        allowed: false,
        status: 403,
        error:
          'Проверка эссе доступна только участникам школьных сессий. Введите действующий код сессии перед началом теста.',
      };
    }
    if (kv) {
      try {
        await ensureKvMigrated(kv);
        const rawSettings = await kvCommand<string | null>(kv, ['GET', SETTINGS_KEY]);
        const settings = parseJsonSafe<Partial<SchoolSettings>>(rawSettings);
        if (settings?.requireSessionCodeForEvaluate) {
          return {
            allowed: false,
            status: 403,
            error:
              'Проверка эссе доступна только участникам школьных сессий. Введите действующий код сессии перед началом теста.',
          };
        }
        return { allowed: true };
      } catch (err) {
        console.warn('KV settings check failed in verifySessionForEvaluate:', err);
        return {
          allowed: false,
          status: 503,
          error: 'Сервис проверки настроек квоты временно недоступен. Попробуйте через пару секунд.',
        };
      }
    }
    const store = await readLocalStore();
    if (store.settings.requireSessionCodeForEvaluate) {
      return {
        allowed: false,
        status: 403,
        error:
          'Проверка эссе доступна только участникам школьных сессий. Введите действующий код сессии перед началом теста.',
      };
    }
    return { allowed: true };
  }

  if (kv) {
    try {
      await ensureKvMigrated(kv);
      const rawSession = await kvCommand<string | null>(kv, ['HGET', SESSIONS_HASH_KEY, code]);
      const session = parseJsonSafe<SchoolSession>(rawSession);
      if (!session) {
        return {
          allowed: false,
          status: 403,
          error: `Код сессии «${code}» не найден. Уточните код у преподавателя.`,
        };
      }
      if (!isSessionEffectivelyActive(session)) {
        return {
          allowed: false,
          status: 403,
          error: isSessionExpired(session)
            ? `Время действия сессии «${code}» истекло.`
            : `Сессия «${code}» уже закрыта организатором.`,
        };
      }
      if (session.disableWritingAi) {
        return {
          allowed: false,
          status: 403,
          error: `В сессии «${code}» автоматическая AI-проверка эссе отключена преподавателем.`,
        };
      }

      // Atomic counter increment via HINCRBY — zero contention across 400 concurrent essay evaluations
      const newCount = await kvCommand<number>(kv, ['HINCRBY', EVAL_COUNTS_HASH_KEY, code, 1]);
      if (
        session.maxEvaluations !== null &&
        typeof newCount === 'number' &&
        newCount > session.maxEvaluations
      ) {
        await kvCommand(kv, ['HINCRBY', EVAL_COUNTS_HASH_KEY, code, -1]).catch(() => undefined);
        return {
          allowed: false,
          status: 429,
          error: `Лимит AI-проверок для сессии «${code}» исчерпан.`,
        };
      }
      return { allowed: true, countedSessionCode: code };
    } catch (err) {
      console.warn('KV verifySessionForEvaluate failed:', err);
      return {
        allowed: false,
        status: 503,
        error: 'Временная ошибка базы данных при проверке квоты сессии. Повторите через пару секунд.',
      };
    }
  }

  return withLocalStoreLock<{
    allowed: boolean;
    countedSessionCode?: string;
    status?: number;
    error?: string;
  }>(async (store) => {
    const session = store.sessions.find((s) => s.code === code);
    if (!session) {
      return {
        result: {
          allowed: false,
          status: 403,
          error: `Код сессии «${code}» не найден. Уточните код у преподавателя.`,
        },
      };
    }
    if (!isSessionEffectivelyActive(session)) {
      return {
        result: {
          allowed: false,
          status: 403,
          error: isSessionExpired(session)
            ? `Время действия сессии «${code}» истекло.`
            : `Сессия «${code}» уже закрыта организатором.`,
        },
      };
    }
    if (session.disableWritingAi) {
      return {
        result: {
          allowed: false,
          status: 403,
          error: `В сессии «${code}» автоматическая AI-проверка эссе отключена преподавателем.`,
        },
      };
    }
    if (
      session.maxEvaluations !== null &&
      session.evaluationsUsed >= session.maxEvaluations
    ) {
      return {
        result: {
          allowed: false,
          status: 429,
          error: `Лимит AI-проверок для сессии «${code}» исчерпан.`,
        },
      };
    }

    session.evaluationsUsed += 1;
    return {
      nextStore: store,
      result: { allowed: true, countedSessionCode: code },
    };
  });
}

export async function releaseSessionEvaluationQuota(sessionCodeRaw?: unknown): Promise<void> {
  const code = normalizeSessionCode(sessionCodeRaw);
  if (!code) return;
  const kv = getKvConfig();
  if (kv) {
    try {
      const next = await kvCommand<number>(kv, ['HINCRBY', EVAL_COUNTS_HASH_KEY, code, -1]);
      if (typeof next === 'number' && next < 0) {
        await kvCommand(kv, ['HSET', EVAL_COUNTS_HASH_KEY, code, 0]).catch(() => undefined);
      }
      return;
    } catch {
      return;
    }
  }
  await withLocalStoreLock(async (store) => {
    const session = store.sessions.find((s) => s.code === code);
    if (!session) return { result: undefined };
    session.evaluationsUsed = Math.max(0, session.evaluationsUsed - 1);
    return { nextStore: store, result: undefined };
  }).catch(() => undefined);
}

function clampBand(val: unknown): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(0, Math.min(9, Math.round(val * 2) / 2));
}

function clampInt(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.round(val));
}

const VALID_MODES = new Set<SchoolResultMode>([
  'examination',
  'mock-listening',
  'mock-reading',
  'mock-writing',
]);

function sanitizeEssays(raw: unknown): SchoolResultEssays | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const sanitizeCriteria = (arr: unknown): { name: string; band: number }[] | undefined => {
    if (!Array.isArray(arr)) return undefined;
    const clean = arr
      .slice(0, 6)
      .map((item) => {
        if (typeof item !== 'object' || item === null) return null;
        const c = item as Record<string, unknown>;
        const b = clampBand(c.band);
        if (typeof c.name !== 'string' || b === undefined) return null;
        return { name: c.name.trim().slice(0, 60), band: b };
      })
      .filter((x): x is { name: string; band: number } => Boolean(x));
    return clean.length > 0 ? clean : undefined;
  };
  const out: SchoolResultEssays = {};
  if (typeof obj.task1 === 'string' && obj.task1.trim()) out.task1 = obj.task1.trim().slice(0, 8000);
  if (typeof obj.task2 === 'string' && obj.task2.trim()) out.task2 = obj.task2.trim().slice(0, 10000);
  if (typeof obj.task1Summary === 'string' && obj.task1Summary.trim()) {
    out.task1Summary = obj.task1Summary.trim().slice(0, 1500);
  }
  if (typeof obj.task2Summary === 'string' && obj.task2Summary.trim()) {
    out.task2Summary = obj.task2Summary.trim().slice(0, 1500);
  }
  const c1 = sanitizeCriteria(obj.task1Criteria);
  if (c1) out.task1Criteria = c1;
  const c2 = sanitizeCriteria(obj.task2Criteria);
  if (c2) out.task2Criteria = c2;
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeWrongQuestions(raw: unknown): SchoolResultWrongQuestions | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const cleanNums = (arr: unknown): number[] | undefined => {
    if (!Array.isArray(arr)) return undefined;
    const nums = Array.from(
      new Set(
        arr
          .map((n) => (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 40 ? n : null))
          .filter((n): n is number => n !== null),
      ),
    ).sort((a, b) => a - b);
    return nums.length > 0 ? nums : undefined;
  };
  const out: SchoolResultWrongQuestions = {};
  if (typeof obj.listeningVariantId === 'string' && /^[a-z0-9_-]{1,20}$/i.test(obj.listeningVariantId.trim())) {
    out.listeningVariantId = obj.listeningVariantId.trim();
  }
  const lw = cleanNums(obj.listeningWrong);
  if (lw) out.listeningWrong = lw;
  if (typeof obj.readingVariantId === 'string' && /^[a-z0-9_-]{1,20}$/i.test(obj.readingVariantId.trim())) {
    out.readingVariantId = obj.readingVariantId.trim();
  }
  const rw = cleanNums(obj.readingWrong);
  if (rw) out.readingWrong = rw;
  return Object.keys(out).length > 0 ? out : undefined;
}

function mergeUpsertRecord(
  existing: SchoolResultRecord,
  incoming: SchoolResultRecord,
): SchoolResultRecord {
  // Keep richer bands, essays, wrongQuestions & summary when preliminary L+R save is upgraded with Writing scores
  const mergedEssays: SchoolResultEssays | undefined =
    existing.essays || incoming.essays
      ? { ...(existing.essays ?? {}), ...(incoming.essays ?? {}) }
      : undefined;
  const mergedWrong: SchoolResultWrongQuestions | undefined =
    existing.wrongQuestions || incoming.wrongQuestions
      ? { ...(existing.wrongQuestions ?? {}), ...(incoming.wrongQuestions ?? {}) }
      : undefined;
  return {
    ...existing,
    ...incoming,
    id: existing.id,
    bands: {
      ...existing.bands,
      ...incoming.bands,
      overall: incoming.bands.overall,
    },
    summary: {
      ...existing.summary,
      ...incoming.summary,
      wordCounts: {
        ...(existing.summary.wordCounts ?? {}),
        ...(incoming.summary.wordCounts ?? {}),
      },
      summaryText: incoming.summary.summaryText || existing.summary.summaryText,
    },
    integrity: {
      tabSwitches: Math.max(existing.integrity.tabSwitches, incoming.integrity.tabSwitches),
      pasteCount: Math.max(existing.integrity.pasteCount, incoming.integrity.pasteCount),
      pastedChars: Math.max(existing.integrity.pastedChars, incoming.integrity.pastedChars),
    },
    ...(mergedEssays ? { essays: mergedEssays } : {}),
    ...(mergedWrong ? { wrongQuestions: mergedWrong } : {}),
  };
}

const MAX_RESULTS_PER_SESSION = 600;
const MAX_PUBLIC_RESULTS_KV = 1000;

function sanitizeRawScoreFraction(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return /^\d{1,2}\s*\/\s*\d{1,2}$/.test(trimmed) ? trimmed.replace(/\s+/g, '') : undefined;
}

export async function handleResultsPost(
  rawBody: unknown,
  meta?: { clientIp?: string },
): Promise<{
  status: number;
  body: unknown;
}> {
  const rl = await checkEndpointRateLimit({
    namespace: 'results-post',
    key: normalizeIpValue(meta?.clientIp),
    limit: 400,
    windowSec: 15 * 60,
  });
  if (!rl.allowed) {
    return {
      status: rl.status ?? 429,
      body: { error: 'Слишком много отправок результатов. Подождите немного.' },
    };
  }

  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return { status: 400, body: { error: 'Некорректный формат результата.' } };
  }

  const body = rawBody as Record<string, unknown>;
  const mode =
    typeof body.mode === 'string' && VALID_MODES.has(body.mode as SchoolResultMode)
      ? (body.mode as SchoolResultMode)
      : null;
  if (!mode) {
    return { status: 400, body: { error: 'Некорректный тип теста.' } };
  }

  const studentNameRaw = typeof body.studentName === 'string' ? body.studentName.trim() : '';
  const studentName = (studentNameRaw || 'Участник').slice(0, 100);
  const studentGroup =
    typeof body.studentGroup === 'string' ? body.studentGroup.trim().slice(0, 80) : '';
  const sessionCode = normalizeSessionCode(body.sessionCode);
  const isPublicSubmission = !sessionCode;
  const bucketKey = isPublicSubmission ? PUBLIC_SESSION_BUCKET : sessionCode;
  const storedSessionCode = isPublicSubmission ? 'БЕЗ КОДА' : sessionCode;
  const dedupeKey =
    typeof body.dedupeKey === 'string' ? body.dedupeKey.trim().slice(0, 120) : '';

  const rawBands =
    typeof body.bands === 'object' && body.bands !== null
      ? (body.bands as Record<string, unknown>)
      : {};
  const overall = clampBand(rawBands.overall);
  if (overall === undefined) {
    return { status: 400, body: { error: 'Не указан итоговый балл Band.' } };
  }

  const rawSummary =
    typeof body.summary === 'object' && body.summary !== null
      ? (body.summary as Record<string, unknown>)
      : {};
  const rawIntegrity =
    typeof body.integrity === 'object' && body.integrity !== null
      ? (body.integrity as Record<string, unknown>)
      : {};
  const rawWordCounts =
    typeof rawSummary.wordCounts === 'object' && rawSummary.wordCounts !== null
      ? (rawSummary.wordCounts as Record<string, unknown>)
      : undefined;
  const sanitizedEssays = sanitizeEssays(body.essays);
  const sanitizedWrong = sanitizeWrongQuestions(body.wrongQuestions);

  // When a school sessionCode is provided, verify the session exists and is open (15 min grace after close/expiry)
  const RESULT_CLOSE_GRACE_MS = 15 * 60 * 1000;
  let targetSession: SchoolSession | null = null;
  if (!isPublicSubmission) {
    try {
      targetSession = await readSessionByCode(sessionCode, { throwOnKvError: true });
    } catch {
      return {
        status: 503,
        body: { error: 'Временная ошибка базы данных при проверке сессии. Нажмите «Повторить».' },
      };
    }
    if (!targetSession) {
      return {
        status: 404,
        body: { error: `Сессия «${sessionCode}» не найдена. Результат не принят.` },
      };
    }
    const nowMs = Date.now();
    const closedMs = targetSession.closedAt ? Date.parse(targetSession.closedAt) : NaN;
    const expMs = targetSession.expiresAt ? Date.parse(targetSession.expiresAt) : NaN;
    const closedBeyondGrace =
      !targetSession.active && (!Number.isFinite(closedMs) || nowMs - closedMs > RESULT_CLOSE_GRACE_MS);
    const expiredBeyondGrace = Number.isFinite(expMs) && nowMs - expMs > RESULT_CLOSE_GRACE_MS;
    if (closedBeyondGrace || expiredBeyondGrace) {
      return {
        status: 403,
        body: { error: `Сессия «${sessionCode}» закрыта — приём новых результатов завершён.` },
      };
    }
  }

  const listeningRawClean = sanitizeRawScoreFraction(rawSummary.listeningRaw);
  const readingRawClean = sanitizeRawScoreFraction(rawSummary.readingRaw);

  const record: SchoolResultRecord = {
    id: `res_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    dedupeKey,
    studentName,
    studentGroup,
    sessionCode: storedSessionCode,
    mode,
    // Always stamp completedAt on the server to prevent forged future timestamps
    completedAt: new Date().toISOString(),
    bands: {
      ...(clampBand(rawBands.listening) !== undefined
        ? { listening: clampBand(rawBands.listening) }
        : {}),
      ...(clampBand(rawBands.reading) !== undefined
        ? { reading: clampBand(rawBands.reading) }
        : {}),
      ...(clampBand(rawBands.writing) !== undefined
        ? { writing: clampBand(rawBands.writing) }
        : {}),
      ...(clampBand(rawBands.writingTask1) !== undefined
        ? { writingTask1: clampBand(rawBands.writingTask1) }
        : {}),
      ...(clampBand(rawBands.writingTask2) !== undefined
        ? { writingTask2: clampBand(rawBands.writingTask2) }
        : {}),
      overall,
    },
    summary: {
      ...(listeningRawClean ? { listeningRaw: listeningRawClean } : {}),
      ...(readingRawClean ? { readingRaw: readingRawClean } : {}),
      ...(typeof rawSummary.wrongCount === 'number'
        ? { wrongCount: clampInt(rawSummary.wrongCount) }
        : {}),
      ...(typeof rawSummary.totalQuestions === 'number'
        ? { totalQuestions: clampInt(rawSummary.totalQuestions) }
        : {}),
      ...(rawWordCounts
        ? {
            wordCounts: {
              ...(typeof rawWordCounts.task1 === 'number'
                ? { task1: clampInt(rawWordCounts.task1) }
                : {}),
              ...(typeof rawWordCounts.task2 === 'number'
                ? { task2: clampInt(rawWordCounts.task2) }
                : {}),
            },
          }
        : {}),
      summaryText:
        typeof rawSummary.summaryText === 'string'
          ? rawSummary.summaryText.trim().slice(0, 320)
          : '',
    },
    integrity: {
      tabSwitches: clampInt(rawIntegrity.tabSwitches),
      pasteCount: clampInt(rawIntegrity.pasteCount),
      pastedChars: clampInt(rawIntegrity.pastedChars),
    },
    ...(sanitizedEssays ? { essays: sanitizedEssays } : {}),
    ...(sanitizedWrong ? { wrongQuestions: sanitizedWrong } : {}),
  };

  const kv = getKvConfig();
  if (kv) {
    try {
      await ensureKvMigrated(kv);
      const hashKey = resultsHashKey(bucketKey);
      let fieldKey = record.dedupeKey || record.id;

      let finalRecord = record;
      let updated = false;
      if (record.dedupeKey) {
        const prevRaw = await kvCommand<string | null>(kv, ['HGET', hashKey, fieldKey]);
        const prev = parseJsonSafe<SchoolResultRecord>(prevRaw);
        if (prev) {
          if (
            prev.studentName.trim().toLowerCase() === record.studentName.trim().toLowerCase() &&
            prev.mode === record.mode
          ) {
            finalRecord = mergeUpsertRecord(prev, record);
            updated = true;
          } else {
            fieldKey = record.id;
          }
        }
      }

      if (!updated) {
        const currentLen = await kvCommand<number>(kv, ['HLEN', hashKey]);
        const cap = isPublicSubmission ? MAX_PUBLIC_RESULTS_KV : MAX_RESULTS_PER_SESSION;
        if (typeof currentLen === 'number' && currentLen >= cap) {
          return {
            status: 429,
            body: { error: 'Достигнут максимальный лимит результатов в этой сессии.' },
          };
        }

        // Server-side enforcement of blockRepeat (prevents Incognito/localStorage bypass)
        if (targetSession?.blockRepeat) {
          const existingVals = await kvCommand<string[] | null>(kv, ['HVALS', hashKey]);
          if (Array.isArray(existingVals)) {
            const normName = record.studentName.trim().toLowerCase();
            const normGroup = record.studentGroup.trim().toLowerCase();
            const duplicate = existingVals.some((raw) => {
              const r = parseJsonSafe<SchoolResultRecord>(raw);
              return (
                r &&
                r.mode === record.mode &&
                r.studentName.trim().toLowerCase() === normName &&
                r.studentGroup.trim().toLowerCase() === normGroup
              );
            });
            if (duplicate) {
              return {
                status: 403,
                body: {
                  error: `В сессии «${sessionCode}» повторная сдача отключена преподавателем (результат для «${record.studentName}» уже записан).`,
                },
              };
            }
          }
        }
      }

      // Atomic per-record write inside session hash (never add __PUBLIC__ to teacher RESULT_SESSIONS_SET_KEY)
      const cmds: (string | number)[][] = [['HSET', hashKey, fieldKey, JSON.stringify(finalRecord)]];
      if (!isPublicSubmission) {
        cmds.push(['SADD', RESULT_SESSIONS_SET_KEY, sessionCode]);
      }
      await kvPipeline(kv, cmds);

      await recordSiteActivity({
        category: 'result_submitted',
        action: updated ? `Обновлён результат (${mode})` : `Сдан тест (${mode})`,
        actor: studentName,
        sessionCode: storedSessionCode,
        mode,
        detail: `Band ${finalRecord.bands.overall.toFixed(1)} · ${finalRecord.summary.summaryText || mode}`,
      }).catch(() => undefined);

      return {
        status: updated ? 200 : 201,
        body: {
          ok: true,
          record: finalRecord,
          updated,
          storageStatus: getStorageStatus(),
        },
      };
    } catch (err) {
      console.warn('KV results write failed:', err);
      return {
        status: 503,
        body: { error: 'Временная ошибка базы данных при сохранении результата. Нажмите «Повторить».' },
      };
    }
  }

  return withLocalStoreLock<{ status: number; body: unknown }>(async (store) => {
    const matchBucket = (r: SchoolResultRecord) =>
      isPublicSubmission
        ? !normalizeSessionCode(r.sessionCode)
        : normalizeSessionCode(r.sessionCode) === sessionCode;

    if (record.dedupeKey) {
      const existingIdx = store.results.findIndex(
        (r) =>
          r.dedupeKey === record.dedupeKey &&
          matchBucket(r) &&
          r.studentName.trim().toLowerCase() === record.studentName.trim().toLowerCase() &&
          r.mode === record.mode,
      );
      if (existingIdx >= 0) {
        const merged = mergeUpsertRecord(store.results[existingIdx], record);
        store.results[existingIdx] = merged;
        await recordSiteActivity({
          category: 'result_submitted',
          action: `Обновлён результат (${mode})`,
          actor: studentName,
          sessionCode: storedSessionCode,
          mode,
          detail: `Band ${merged.bands.overall.toFixed(1)} · ${merged.summary.summaryText || mode}`,
        }).catch(() => undefined);
        return {
          nextStore: store,
          result: {
            status: 200,
            body: { ok: true, record: merged, updated: true, storageStatus: getStorageStatus() },
          },
        };
      }
    }

    const bucketRecords = store.results.filter(matchBucket);
    const cap = isPublicSubmission ? MAX_PUBLIC_RESULTS_KV : MAX_RESULTS_PER_SESSION;
    if (bucketRecords.length >= cap) {
      return {
        result: {
          status: 429,
          body: { error: 'Достигнут максимальный лимит результатов в этой сессии.' },
        },
      };
    }

    if (targetSession?.blockRepeat) {
      const normName = record.studentName.trim().toLowerCase();
      const normGroup = record.studentGroup.trim().toLowerCase();
      const duplicate = bucketRecords.some(
        (r) =>
          r.mode === record.mode &&
          r.studentName.trim().toLowerCase() === normName &&
          r.studentGroup.trim().toLowerCase() === normGroup,
      );
      if (duplicate) {
        return {
          result: {
            status: 403,
            body: {
              error: `В сессии «${sessionCode}» повторная сдача отключена преподавателем (результат для «${record.studentName}» уже записан).`,
            },
          },
        };
      }
    }

    store.results.unshift(record);
    if (store.results.length > MAX_LOCAL_RESULTS) {
      store.results = store.results.slice(0, MAX_LOCAL_RESULTS);
    }

    await recordSiteActivity({
      category: 'result_submitted',
      action: `Сдан тест (${mode})`,
      actor: studentName,
      sessionCode: storedSessionCode,
      mode,
      detail: `Band ${record.bands.overall.toFixed(1)} · ${record.summary.summaryText || mode}`,
    }).catch(() => undefined);

    return {
      nextStore: store,
      result: {
        status: 201,
        body: { ok: true, record, storageStatus: getStorageStatus() },
      },
    };
  });
}

export async function handleResultsGet(
  query: { sessionCode?: string | null },
  authHeader?: string | null,
): Promise<{ status: number; body: unknown }> {
  const auth = verifyAuthContext(authHeader);
  if (!auth) {
    return { status: 401, body: { error: 'Требуется вход по коду доступа.' } };
  }

  const filterCode = normalizeSessionCode(query.sessionCode);
  if (!filterCode) {
    return {
      status: 200,
      body: {
        results: [],
        storageStatus: getStorageStatus(),
      },
    };
  }

  if (auth.role === 'teacher') {
    let allowed = false;
    try {
      allowed = await canAuthAccessSessionCode(auth, filterCode);
    } catch {
      return {
        status: 503,
        body: { error: 'Временная ошибка базы данных при проверке доступа к сессии. Попробуйте снова.' },
      };
    }
    if (!allowed) {
      return {
        status: 403,
        body: { error: 'Доступ запрещён: вы можете просматривать результаты только своих сессий.' },
      };
    }
  }

  const kv = getKvConfig();
  if (kv) {
    try {
      const records = await readKvResultsForSession(kv, filterCode);
      return {
        status: 200,
        body: {
          results: records,
          storageStatus: getStorageStatus(),
        },
      };
    } catch (err) {
      console.warn('KV results read failed:', err);
      return {
        status: 503,
        body: { error: 'Временная ошибка базы данных при загрузке результатов. Попробуйте снова.' },
      };
    }
  }

  const store = await readLocalStore();
  const filtered = store.results.filter(
    (r) => normalizeSessionCode(r.sessionCode) === filterCode,
  );

  return {
    status: 200,
    body: {
      results: filtered,
      storageStatus: getStorageStatus(),
    },
  };
}

export async function handleResultsDelete(
  query: { id?: string | null; sessionCode?: string | null },
  authHeader?: string | null,
): Promise<{ status: number; body: unknown }> {
  const auth = verifyAuthContext(authHeader);
  if (!auth) {
    return { status: 401, body: { error: 'Требуется вход по коду доступа.' } };
  }
  const actorRole = auth.role;

  const resultId = typeof query.id === 'string' ? query.id.trim().slice(0, 100) : '';
  const rawSessionParam = typeof query.sessionCode === 'string' ? query.sessionCode.trim() : '';
  const targetsPublicBucket =
    rawSessionParam === PUBLIC_SESSION_BUCKET || rawSessionParam.toUpperCase() === 'БЕЗ КОДА';
  const sessionCode = targetsPublicBucket ? PUBLIC_SESSION_BUCKET : normalizeSessionCode(rawSessionParam);

  if (targetsPublicBucket && actorRole !== 'developer') {
    return { status: 403, body: { error: 'Доступно только в режиме разработчика.' } };
  }

  if (actorRole === 'teacher') {
    if (!sessionCode) {
      return { status: 400, body: { error: 'Укажите код вашей сессии для удаления результата.' } };
    }
    let allowed = false;
    try {
      allowed = await canAuthAccessSessionCode(auth, sessionCode);
    } catch {
      return {
        status: 503,
        body: { error: 'Временная ошибка базы данных при проверке доступа к сессии. Попробуйте снова.' },
      };
    }
    if (!allowed) {
      return { status: 403, body: { error: 'Нет доступа к результатам чужой сессии.' } };
    }
  }

  if (!resultId && !sessionCode) {
    return {
      status: 400,
      body: { error: 'Укажите идентификатор результата или код сессии для удаления.' },
    };
  }

  const kv = getKvConfig();
  if (kv) {
    try {
      await ensureKvMigrated(kv);
      if (resultId) {
        const codesToSearch: string[] = [];
        if (sessionCode) {
          codesToSearch.push(sessionCode);
        } else {
          const members = await kvCommand<string[] | null>(kv, [
            'SMEMBERS',
            RESULT_SESSIONS_SET_KEY,
          ]);
          if (Array.isArray(members)) {
            for (const m of members) {
              const norm = normalizeSessionCode(m);
              if (norm) codesToSearch.push(norm);
            }
          }
          if (actorRole === 'developer') {
            codesToSearch.push(PUBLIC_SESSION_BUCKET);
          }
        }

        for (const code of codesToSearch) {
          const hashKey = resultsHashKey(code);
          const raw = await kvCommand(kv, ['HGETALL', hashKey]);
          const map = parseHashResult(raw);
          for (const [field, val] of map.entries()) {
            const rec = parseJsonSafe<SchoolResultRecord>(val);
            if (rec?.id === resultId) {
              await kvCommand(kv, ['HDEL', hashKey, field]);
              return {
                status: 200,
                body: { ok: true, deletedCount: 1, storageStatus: getStorageStatus() },
              };
            }
          }
        }

        return { status: 404, body: { error: 'Результаты для удаления не найдены.' } };
      }

      if (sessionCode) {
        const hashKey = resultsHashKey(sessionCode);
        const count = await kvCommand<number>(kv, ['HLEN', hashKey]);
        if (!count) {
          return { status: 404, body: { error: 'Результаты для удаления не найдены.' } };
        }
        const cmds: (string | number)[][] = [['DEL', hashKey]];
        if (sessionCode !== PUBLIC_SESSION_BUCKET) {
          cmds.push(['SREM', RESULT_SESSIONS_SET_KEY, sessionCode]);
        }
        await kvPipeline(kv, cmds);
        return {
          status: 200,
          body: { ok: true, deletedCount: count, storageStatus: getStorageStatus() },
        };
      }
    } catch (err) {
      console.warn('KV results delete failed:', err);
      return {
        status: 503,
        body: { error: 'Временная ошибка базы данных при удалении результатов. Попробуйте снова.' },
      };
    }
  }

  return withLocalStoreLock<{ status: number; body: unknown }>(async (store) => {
    const prevLen = store.results.length;
    if (resultId) {
      store.results = store.results.filter((r) => {
        if (r.id !== resultId) return true;
        if (actorRole === 'teacher' && normalizeSessionCode(r.sessionCode) !== sessionCode) {
          return true;
        }
        return false;
      });
    } else if (sessionCode === PUBLIC_SESSION_BUCKET) {
      store.results = store.results.filter((r) => Boolean(normalizeSessionCode(r.sessionCode)));
    } else if (sessionCode) {
      store.results = store.results.filter(
        (r) => normalizeSessionCode(r.sessionCode) !== sessionCode,
      );
    }

    const deletedCount = prevLen - store.results.length;
    if (deletedCount === 0) {
      return {
        result: { status: 404, body: { error: 'Результаты для удаления не найдены.' } },
      };
    }

    return {
      nextStore: store,
      result: {
        status: 200,
        body: { ok: true, deletedCount, storageStatus: getStorageStatus() },
      },
    };
  });
}

export async function readAllDeveloperSessionsAndResults(): Promise<{
  sessions: (ReturnType<typeof sanitizeSessionForResponse> & { resultsCount: number })[];
  archivedSessions: ArchivedSessionSummary[];
  allResults: SchoolResultRecord[];
  storageStatus: StorageStatus;
}> {
  const storageStatus = getStorageStatus();
  const kv = getKvConfig();
  if (kv) {
    try {
      const { sessions } = await readKvSessionsWithCounts(kv);
      const resultSessionCodesRaw = await kvCommand<string[] | null>(kv, [
        'SMEMBERS',
        RESULT_SESSIONS_SET_KEY,
      ]);
      const allCodes = new Set<string>(sessions.map((s) => s.code));
      if (Array.isArray(resultSessionCodesRaw)) {
        for (const c of resultSessionCodesRaw) {
          const norm = normalizeSessionCode(c);
          if (norm) allCodes.add(norm);
        }
      }

      const codeList = Array.from(allCodes);
      const hashKeysToFetch = [
        ...codeList.map((c) => resultsHashKey(c)),
        PUBLIC_RESULTS_KV_KEY,
      ];
      const pipeResults = await kvPipeline(
        kv,
        hashKeysToFetch.map((k) => ['HVALS', k]),
      );

      const allResults: SchoolResultRecord[] = [];
      const counts = new Map<string, number>();
      const lastResultMap = new Map<string, string>();

      for (let i = 0; i < codeList.length; i++) {
        const code = codeList[i];
        const rawVals = pipeResults[i];
        if (!Array.isArray(rawVals) || rawVals.length === 0) continue;
        let count = 0;
        let latestIso = '';
        let latestTs = 0;
        for (const rv of rawVals) {
          const rec = parseJsonSafe<SchoolResultRecord>(typeof rv === 'string' ? rv : null);
          if (!rec || typeof rec.id !== 'string') continue;
          allResults.push(rec);
          count += 1;
          const ts = Date.parse(rec.completedAt);
          if (!Number.isNaN(ts) && ts > latestTs) {
            latestTs = ts;
            latestIso = rec.completedAt;
          }
        }
        if (count > 0) {
          counts.set(code, count);
          if (latestIso) lastResultMap.set(code, latestIso);
        }
      }

      const publicVals = pipeResults[codeList.length];
      if (Array.isArray(publicVals)) {
        for (const rv of publicVals) {
          const rec = parseJsonSafe<SchoolResultRecord>(typeof rv === 'string' ? rv : null);
          if (rec && typeof rec.id === 'string') {
            allResults.push({ ...rec, sessionCode: rec.sessionCode || 'БЕЗ КОДА' });
          }
        }
      }

      allResults.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));

      const sessionCodeSet = new Set(sessions.map((s) => s.code));
      const archivedSessions: ArchivedSessionSummary[] = [];
      for (const [code, resultsCount] of counts.entries()) {
        if (!sessionCodeSet.has(code)) {
          archivedSessions.push({
            code,
            resultsCount,
            lastResultAt: lastResultMap.get(code) ?? new Date().toISOString(),
          });
        }
      }
      archivedSessions.sort((a, b) => Date.parse(b.lastResultAt) - Date.parse(a.lastResultAt));

      return {
        sessions: sessions.map((s) => ({
          ...sanitizeSessionForResponse(s, {
            resultsCount: counts.get(s.code) ?? 0,
            lastResultAt: lastResultMap.get(s.code),
          }),
          resultsCount: counts.get(s.code) ?? 0,
        })),
        archivedSessions,
        allResults,
        storageStatus,
      };
    } catch (err) {
      console.warn('KV readAllDeveloperSessionsAndResults failed, falling back to local:', err);
    }
  }

  const store = await readLocalStore();
  const counts = new Map<string, number>();
  const lastResultMap = new Map<string, string>();
  const allResults = store.results
    .map((r) => ({ ...r, sessionCode: r.sessionCode || 'БЕЗ КОДА' }))
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));

  for (const r of allResults) {
    const code = normalizeSessionCode(r.sessionCode);
    if (!code) continue;
    counts.set(code, (counts.get(code) ?? 0) + 1);
    const prevLast = lastResultMap.get(code);
    if (!prevLast || Date.parse(r.completedAt) > Date.parse(prevLast)) {
      lastResultMap.set(code, r.completedAt);
    }
  }

  const sessionCodeSet = new Set(store.sessions.map((s) => s.code));
  const archivedSessions: ArchivedSessionSummary[] = [];
  for (const [code, resultsCount] of counts.entries()) {
    if (!sessionCodeSet.has(code)) {
      archivedSessions.push({
        code,
        resultsCount,
        lastResultAt: lastResultMap.get(code) ?? new Date().toISOString(),
      });
    }
  }
  archivedSessions.sort((a, b) => Date.parse(b.lastResultAt) - Date.parse(a.lastResultAt));

  return {
    sessions: store.sessions.map((s) => ({
      ...sanitizeSessionForResponse(s, {
        resultsCount: counts.get(s.code) ?? 0,
        lastResultAt: lastResultMap.get(s.code),
      }),
      resultsCount: counts.get(s.code) ?? 0,
    })),
    archivedSessions,
    allResults,
    storageStatus,
  };
}
