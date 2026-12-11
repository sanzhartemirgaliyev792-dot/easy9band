import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface SchoolSession {
  code: string;
  schoolName: string;
  active: boolean;
  restrictEvaluate: boolean;
  maxEvaluations: number | null;
  evaluationsUsed: number;
  createdAt: string;
  closedAt?: string;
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
}

export interface StorageStatus {
  mode: 'external-kv' | 'local-file' | 'tmp-fallback';
  persistent: boolean;
  warning: string | null;
}

interface SchoolStoreData {
  sessions: SchoolSession[];
  results: SchoolResultRecord[];
  settings: SchoolSettings;
}

const STORE_KEY = 'easy9band:school_store:v1';
const MAX_RESULTS = 2000;
const DEV_EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

let memoryStore: SchoolStoreData | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

function createDefaultStore(): SchoolStoreData {
  return {
    sessions: [],
    results: [],
    settings: {
      requireSessionCodeForEvaluate: false,
    },
  };
}

export function getKvConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL?.trim() ||
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    '';
  const token =
    process.env.KV_REST_API_TOKEN?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    '';
  if (url && token) return { url: url.replace(/\/+$/, ''), token };
  return null;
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
  const store = await readStore();
  const codes = new Set(store.sessions.map((s) => normalizeSessionCode(s.code)).filter(Boolean));
  sessionCodeCache = { codes, fetchedAt: now };
  return codes.has(code);
}

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function getFallbackFilePath(): string {
  if (isVercelRuntime()) {
    return path.join(os.tmpdir(), 'easy9band-school-store.json');
  }
  return path.join(process.cwd(), '.easy9band-data', 'school-store.json');
}

export function getStorageStatus(): StorageStatus {
  if (getKvConfig()) {
    return {
      mode: 'external-kv',
      persistent: true,
      warning: null,
    };
  }
  if (isVercelRuntime()) {
    return {
      mode: 'tmp-fallback',
      persistent: false,
      warning:
        'Внешняя база данных не подключена: используется временное локальное хранилище serverless-инстанса (/tmp). Данные могут сбрасываться при холодном старте — для постоянной работы на Vercel подключите Upstash Redis / Vercel KV.',
    };
  }
  return {
    mode: 'local-file',
    persistent: false,
    warning:
      'Внешняя база данных не подключена: используется локальный JSON-файл на сервере. Для облачного деплоя на Vercel подключите Upstash Redis / Vercel KV (KV_REST_API_URL и KV_REST_API_TOKEN).',
  };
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
  };
}

async function readStore(): Promise<SchoolStoreData> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const res = await fetch(`${kv.url}/get/${encodeURIComponent(STORE_KEY)}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        if (typeof json.result === 'string' && json.result.length > 0) {
          let rawValue: unknown = JSON.parse(json.result);
          if (typeof rawValue === 'string') {
            rawValue = JSON.parse(rawValue);
          }
          const parsed = sanitizeLoadedStore(rawValue);
          memoryStore = parsed;
          return parsed;
        }
        const empty = createDefaultStore();
        memoryStore = empty;
        return empty;
      }
    } catch (err) {
      console.warn('External KV read failed, falling back to file/memory:', err);
    }
  }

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

async function writeStore(data: SchoolStoreData): Promise<void> {
  memoryStore = data;
  const serialized = JSON.stringify(data);

  const kv = getKvConfig();
  if (kv) {
    try {
      const res = await fetch(kv.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kv.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['SET', STORE_KEY, serialized]),
      });
      if (res.ok) return;
      console.warn('External KV write returned non-OK status:', res.status);
    } catch (err) {
      console.warn('External KV write failed, falling back to file:', err);
    }
  }

  const filePath = getFallbackFilePath();
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, serialized, 'utf8');
  } catch (err) {
    console.warn('Fallback store file write failed (keeping in-memory):', err);
  }
}

function withStoreLock<T>(task: (store: SchoolStoreData) => Promise<{ nextStore?: SchoolStoreData; result: T }>): Promise<T> {
  const run = writeQueue.then(async () => {
    const current = await readStore();
    const cloned: SchoolStoreData = JSON.parse(JSON.stringify(current)) as SchoolStoreData;
    const { nextStore, result } = await task(cloned);
    if (nextStore) {
      await writeStore(nextStore);
      invalidateSessionCodeCache();
    }
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export function normalizeSessionCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24);
}

function generateSessionCode(existingCodes: Set<string>): string {
  for (let i = 0; i < 20; i++) {
    const digits = crypto.randomInt(1000, 9999);
    const candidate = `SCH-${digits}`;
    if (!existingCodes.has(candidate)) return candidate;
  }
  return `SCH-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

function isPinConfigured(): boolean {
  return Boolean(process.env.SESSION_ADMIN_PIN?.trim());
}

function isDevModeAllowed(): boolean {
  return !isPinConfigured() && process.env.NODE_ENV !== 'production';
}

function getSigningSecret(): string {
  return process.env.SESSION_ADMIN_PIN?.trim() || DEV_EPHEMERAL_SECRET;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function issueAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'teacher',
      exp: Date.now() + 12 * 60 * 60 * 1000,
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminAuth(authHeader?: string | null): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  if (!isPinConfigured() && !isDevModeAllowed()) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');
  if (!timingSafeEqualString(sigB64, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'teacher' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export async function handleSessionsGet(
  query: { action?: string | null; code?: string | null },
  authHeader?: string | null,
): Promise<{ status: number; body: unknown }> {
  const storageStatus = getStorageStatus();

  if (query.action === 'auth-status') {
    return {
      status: 200,
      body: {
        pinConfigured: isPinConfigured(),
        devMode: isDevModeAllowed(),
        storageStatus,
      },
    };
  }

  if (query.code !== undefined && query.code !== null && query.code.trim() !== '') {
    const code = normalizeSessionCode(query.code);
    const store = await readStore();
    const found = store.sessions.find((s) => s.code === code);
    if (!found) {
      return {
        status: 404,
        body: {
          valid: false,
          error: `Сессия с кодом «${code}» не найдена. Проверьте код у преподавателя.`,
        },
      };
    }
    if (!found.active) {
      return {
        status: 403,
        body: {
          valid: false,
          error: `Сессия «${found.code}» сейчас закрыта организатором.`,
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
          active: found.active,
          restrictEvaluate: found.restrictEvaluate,
        },
      },
    };
  }

  if (!verifyAdminAuth(authHeader)) {
    return { status: 401, body: { error: 'Требуется вход по PIN-коду организатора.' } };
  }

  const store = await readStore();
  const counts = new Map<string, number>();
  const lastResultMap = new Map<string, string>();
  for (const r of store.results) {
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
    status: 200,
    body: {
      sessions: store.sessions.map((s) => ({
        ...s,
        resultsCount: counts.get(s.code) ?? 0,
        lastResultAt: lastResultMap.get(s.code),
      })),
      archivedSessions,
      settings: store.settings,
      storageStatus,
    },
  };
}

export async function handleSessionsPost(
  rawBody: unknown,
  authHeader?: string | null,
): Promise<{ status: number; body: unknown }> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return { status: 400, body: { error: 'Некорректный запрос.' } };
  }

  const body = rawBody as Record<string, unknown>;
  const action = typeof body.action === 'string' ? body.action : '';

  if (action === 'login') {
    const storageStatus = getStorageStatus();
    if (isPinConfigured()) {
      const expectedPin = process.env.SESSION_ADMIN_PIN?.trim() ?? '';
      const givenPin = typeof body.pin === 'string' ? body.pin.trim() : '';
      if (!givenPin || !timingSafeEqualString(givenPin, expectedPin)) {
        return { status: 401, body: { error: 'Неверный PIN-код организатора.' } };
      }
      return {
        status: 200,
        body: {
          token: issueAdminToken(),
          devMode: false,
          storageStatus,
        },
      };
    }

    if (isDevModeAllowed()) {
      return {
        status: 200,
        body: {
          token: issueAdminToken(),
          devMode: true,
          storageStatus,
        },
      };
    }

    return {
      status: 503,
      body: {
        error:
          'Переменная окружения SESSION_ADMIN_PIN не настроена на сервере. Добавьте её в Settings → Environment Variables.',
      },
    };
  }

  if (!verifyAdminAuth(authHeader)) {
    return { status: 401, body: { error: 'Сессия организатора истекла или не подтверждена.' } };
  }

  if (action === 'create') {
    const schoolName =
      typeof body.schoolName === 'string' ? body.schoolName.trim().slice(0, 120) : '';
    if (!schoolName) {
      return { status: 400, body: { error: 'Укажите название школы или группы.' } };
    }

    const customCode = normalizeSessionCode(body.code);
    const restrictEvaluate = Boolean(body.restrictEvaluate);
    const maxEvaluations =
      typeof body.maxEvaluations === 'number' &&
      Number.isInteger(body.maxEvaluations) &&
      body.maxEvaluations > 0 &&
      body.maxEvaluations <= 10_000
        ? body.maxEvaluations
        : null;

    return withStoreLock<{ status: number; body: unknown }>(async (store) => {
      const existing = new Set(store.sessions.map((s) => s.code));
      const code = customCode || generateSessionCode(existing);
      if (code.length < 4) {
        return {
          result: { status: 400, body: { error: 'Код сессии должен содержать минимум 4 символа.' } },
        };
      }
      if (existing.has(code)) {
        return {
          result: { status: 409, body: { error: `Код сессии «${code}» уже существует.` } },
        };
      }

      const session: SchoolSession = {
        code,
        schoolName,
        active: true,
        restrictEvaluate,
        maxEvaluations,
        evaluationsUsed: 0,
        createdAt: new Date().toISOString(),
      };
      store.sessions.unshift(session);
      return {
        nextStore: store,
        result: {
          status: 201,
          body: { session: { ...session, resultsCount: 0 }, storageStatus: getStorageStatus() },
        },
      };
    });
  }

  if (action === 'toggle') {
    const code = normalizeSessionCode(body.code);
    if (!code) {
      return { status: 400, body: { error: 'Укажите код сессии.' } };
    }

    return withStoreLock<{ status: number; body: unknown }>(async (store) => {
      const target = store.sessions.find((s) => s.code === code);
      if (!target) {
        return { result: { status: 404, body: { error: 'Сессия не найдена.' } } };
      }
      if (typeof body.active === 'boolean') {
        target.active = body.active;
        if (!body.active) {
          target.closedAt = new Date().toISOString();
        } else {
          delete target.closedAt;
        }
      }
      if (typeof body.restrictEvaluate === 'boolean') target.restrictEvaluate = body.restrictEvaluate;
      return {
        nextStore: store,
        result: { status: 200, body: { session: target, storageStatus: getStorageStatus() } },
      };
    });
  }

  if (action === 'delete') {
    const code = normalizeSessionCode(body.code);
    if (!code) {
      return { status: 400, body: { error: 'Укажите код сессии.' } };
    }
    const deleteResults = body.deleteResults === true;

    return withStoreLock<{ status: number; body: unknown }>(async (store) => {
      const prevLen = store.sessions.length;
      store.sessions = store.sessions.filter((s) => s.code !== code);
      if (store.sessions.length === prevLen) {
        return { result: { status: 404, body: { error: 'Сессия не найдена.' } } };
      }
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
    const requireCode = Boolean(body.requireSessionCodeForEvaluate);
    return withStoreLock(async (store) => {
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
  status?: number;
  error?: string;
}> {
  const code = normalizeSessionCode(sessionCodeRaw);
  const envStrict = process.env.REQUIRE_SESSION_CODE_FOR_EVALUATE === 'true';

  if (!code) {
    const store = await readStore();
    if (envStrict || store.settings.requireSessionCodeForEvaluate) {
      return {
        allowed: false,
        status: 403,
        error:
          'Проверка эссе доступна только участникам школьных сессий. Введите действующий код сессии перед началом теста.',
      };
    }
    return { allowed: true };
  }

  return withStoreLock<{ allowed: boolean; status?: number; error?: string }>(async (store) => {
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
    if (!session.active) {
      return {
        result: {
          allowed: false,
          status: 403,
          error: `Сессия «${code}» уже закрыта организатором.`,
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
      result: { allowed: true },
    };
  });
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

export async function handleResultsPost(rawBody: unknown): Promise<{
  status: number;
  body: unknown;
}> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return { status: 400, body: { error: 'Некорректный формат результата.' } };
  }

  const body = rawBody as Record<string, unknown>;
  const mode = typeof body.mode === 'string' && VALID_MODES.has(body.mode as SchoolResultMode)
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
  if (!sessionCode) {
    // Самостоятельные прохождения без кода сессии не записываются в школьный журнал преподавателя
    return {
      status: 200,
      body: { ok: true, skipped: true, storageStatus: getStorageStatus() },
    };
  }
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

  const record: SchoolResultRecord = {
    id: `res_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    dedupeKey,
    studentName,
    studentGroup,
    sessionCode,
    mode,
    completedAt:
      typeof body.completedAt === 'string' && !Number.isNaN(Date.parse(body.completedAt))
        ? body.completedAt
        : new Date().toISOString(),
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
      ...(typeof rawSummary.listeningRaw === 'string'
        ? { listeningRaw: rawSummary.listeningRaw.slice(0, 40) }
        : {}),
      ...(typeof rawSummary.readingRaw === 'string'
        ? { readingRaw: rawSummary.readingRaw.slice(0, 40) }
        : {}),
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
  };

  return withStoreLock<{ status: number; body: unknown }>(async (store) => {
    if (record.dedupeKey) {
      const existing = store.results.find((r) => r.dedupeKey === record.dedupeKey);
      if (existing) {
        return {
          result: {
            status: 200,
            body: { ok: true, record: existing, deduplicated: true, storageStatus: getStorageStatus() },
          },
        };
      }
    }

    store.results.unshift(record);
    if (store.results.length > MAX_RESULTS) {
      store.results = store.results.slice(0, MAX_RESULTS);
    }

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
  if (!verifyAdminAuth(authHeader)) {
    return { status: 401, body: { error: 'Требуется вход по PIN-коду организатора.' } };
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

  const store = await readStore();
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
  if (!verifyAdminAuth(authHeader)) {
    return { status: 401, body: { error: 'Требуется вход по PIN-коду организатора.' } };
  }

  const resultId = typeof query.id === 'string' ? query.id.trim().slice(0, 100) : '';
  const sessionCode = normalizeSessionCode(query.sessionCode);

  if (!resultId && !sessionCode) {
    return {
      status: 400,
      body: { error: 'Укажите идентификатор результата или код сессии для удаления.' },
    };
  }

  return withStoreLock<{ status: number; body: unknown }>(async (store) => {
    const prevLen = store.results.length;
    if (resultId) {
      store.results = store.results.filter((r) => r.id !== resultId);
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
