import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { recordSiteActivity } from './activityLog.js';
import { checkEndpointRateLimit, normalizeIpValue } from './httpUtils.js';
import {
  PUBLIC_SESSION_BUCKET,
  canAuthAccessSessionCode,
  getKvConfig,
  getStorageStatus,
  isKnownSessionCode,
  kvCommand,
  kvPipeline,
  normalizeSessionCode,
  verifyAuthContext,
  type SchoolResultMode,
} from './schoolCore.js';

export type LiveTestStage =
  | 'listening'
  | 'pause_reading'
  | 'reading'
  | 'pause_writing'
  | 'writing'
  | 'completed';

export interface LiveStudentProgress {
  participantId: string;
  sessionCode: string;
  studentName: string;
  studentGroup: string;
  mode: SchoolResultMode;
  stage: LiveTestStage;
  detail: string;
  sectionEndsAt: number | null;
  startedAt: number;
  updatedAt: number;
  tabSwitches: number;
  pasteCount: number;
}

const LIVE_KEY_PREFIX = 'easy9band:live:v1:';
const LIVE_BUCKETS_SET_KEY = 'easy9band:live_buckets:v1';
const LIVE_KEY_TTL_SEC = 2 * 60 * 60; // 2 hours auto-expiry in Redis
const ACTIVE_STALE_WINDOW_MS = 20 * 60 * 1000; // keep visible for 20 min after last ping
const COMPLETED_WINDOW_MS = 15 * 60 * 1000; // show "Завершил(а)" for 15 min
const MAX_PARTICIPANTS_PER_SESSION = 1000;

const VALID_MODES = new Set<SchoolResultMode>([
  'examination',
  'mock-listening',
  'mock-reading',
  'mock-writing',
]);

const VALID_STAGES = new Set<LiveTestStage>([
  'listening',
  'pause_reading',
  'reading',
  'pause_writing',
  'writing',
  'completed',
]);

// Local fallback store when Upstash KV is not configured
const localLiveStore = new Map<string, Map<string, LiveStudentProgress>>();
let localFileQueue: Promise<unknown> = Promise.resolve();
let localFileHydrated = false;
const lastSeenStageMap = new Map<string, string>();

function isVercelRuntime(): boolean {
  return Boolean(
    process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME,
  );
}

function getLocalLiveFilePath(): string {
  if (isVercelRuntime()) {
    return path.join(os.tmpdir(), 'easy9band-live-progress.json');
  }
  return path.join(process.cwd(), '.easy9band-data', 'live-progress.json');
}

function clampNonNegInt(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100_000, Math.round(val)));
}

function normalizeParticipantId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 80);
  return /^[a-zA-Z0-9_:-]{6,80}$/.test(trimmed) ? trimmed : '';
}

function parseEntry(raw: unknown): LiveStudentProgress | null {
  try {
    const obj = typeof raw === 'string' ? (JSON.parse(raw) as unknown) : raw;
    if (typeof obj !== 'object' || obj === null) return null;
    const e = obj as Partial<LiveStudentProgress>;
    if (
      typeof e.participantId !== 'string' ||
      typeof e.sessionCode !== 'string' ||
      typeof e.studentName !== 'string' ||
      typeof e.updatedAt !== 'number'
    ) {
      return null;
    }
    return {
      participantId: e.participantId,
      sessionCode: e.sessionCode,
      studentName: e.studentName,
      studentGroup: typeof e.studentGroup === 'string' ? e.studentGroup : '',
      mode: VALID_MODES.has(e.mode as SchoolResultMode)
        ? (e.mode as SchoolResultMode)
        : 'examination',
      stage: VALID_STAGES.has(e.stage as LiveTestStage)
        ? (e.stage as LiveTestStage)
        : 'listening',
      detail: typeof e.detail === 'string' ? e.detail : '',
      sectionEndsAt:
        typeof e.sectionEndsAt === 'number' && Number.isFinite(e.sectionEndsAt)
          ? e.sectionEndsAt
          : null,
      startedAt:
        typeof e.startedAt === 'number' && Number.isFinite(e.startedAt)
          ? e.startedAt
          : e.updatedAt,
      updatedAt: e.updatedAt,
      tabSwitches: clampNonNegInt(e.tabSwitches),
      pasteCount: clampNonNegInt(e.pasteCount),
    };
  } catch {
    return null;
  }
}

async function readLocalSessionMap(sessionCode: string): Promise<Map<string, LiveStudentProgress>> {
  await hydrateAllLocalBuckets();
  const existing = localLiveStore.get(sessionCode);
  if (existing) return existing;

  const empty = new Map<string, LiveStudentProgress>();
  localLiveStore.set(sessionCode, empty);
  return empty;
}

async function persistLocalStore(): Promise<void> {
  const filePath = getLocalLiveFilePath();
  const serializable: Record<string, Record<string, LiveStudentProgress>> = {};
  const now = Date.now();
  for (const [code, participants] of localLiveStore.entries()) {
    const activeEntries: Record<string, LiveStudentProgress> = {};
    for (const [pid, entry] of participants.entries()) {
      const windowMs = entry.stage === 'completed' ? COMPLETED_WINDOW_MS : ACTIVE_STALE_WINDOW_MS;
      if (now - entry.updatedAt <= windowMs) {
        activeEntries[pid] = entry;
      } else {
        participants.delete(pid);
      }
    }
    if (Object.keys(activeEntries).length > 0) {
      serializable[code] = activeEntries;
    } else {
      localLiveStore.delete(code);
    }
  }

  localFileQueue = localFileQueue
    .then(async () => {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, JSON.stringify(serializable), 'utf8');
    })
    .catch(() => undefined);
  await localFileQueue;
}

async function hydrateAllLocalBuckets(): Promise<void> {
  if (localFileHydrated) return;
  localFileHydrated = true;
  try {
    const raw = await fs.readFile(getLocalLiveFilePath(), 'utf8');
    const parsed = JSON.parse(raw) as Record<string, Record<string, unknown>>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [bucketKey, bucket] of Object.entries(parsed)) {
      if (!bucket || typeof bucket !== 'object') continue;
      const map = localLiveStore.get(bucketKey) ?? new Map<string, LiveStudentProgress>();
      for (const [pid, val] of Object.entries(bucket)) {
        const entry = parseEntry(val);
        if (entry && !map.has(pid)) map.set(pid, entry);
      }
      if (map.size > 0) localLiveStore.set(bucketKey, map);
    }
  } catch {
    // ignore missing local file
  }
}

async function writeProgressEntry(bucketKey: string, entry: LiveStudentProgress): Promise<void> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const liveKey = `${LIVE_KEY_PREFIX}${bucketKey}`;
      const [exists, len] = await kvPipeline(kv, [
        ['HEXISTS', liveKey, entry.participantId],
        ['HLEN', liveKey],
      ]);
      if (exists !== 1 && typeof len === 'number' && len >= MAX_PARTICIPANTS_PER_SESSION) {
        return;
      }
      await kvPipeline(kv, [
        ['HSET', liveKey, entry.participantId, JSON.stringify(entry)],
        ['EXPIRE', liveKey, LIVE_KEY_TTL_SEC],
        ['SADD', LIVE_BUCKETS_SET_KEY, bucketKey],
      ]);
      return;
    } catch (err) {
      console.warn('External KV live progress write failed, using local fallback:', err);
    }
  }

  const map = await readLocalSessionMap(bucketKey);
  if (map.size >= MAX_PARTICIPANTS_PER_SESSION && !map.has(entry.participantId)) {
    // Evict oldest entry to bound memory
    let oldestKey: string | null = null;
    let oldestTs = Infinity;
    for (const [pid, item] of map.entries()) {
      if (item.updatedAt < oldestTs) {
        oldestTs = item.updatedAt;
        oldestKey = pid;
      }
    }
    if (oldestKey) map.delete(oldestKey);
  }
  map.set(entry.participantId, entry);
  await persistLocalStore();
}

async function readSessionProgressEntries(sessionCode: string): Promise<LiveStudentProgress[]> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const liveKey = `${LIVE_KEY_PREFIX}${sessionCode}`;
      const raw = await kvCommand<string[] | Record<string, string> | null>(kv, [
        'HGETALL',
        liveKey,
      ]);
      const entries: LiveStudentProgress[] = [];
      if (Array.isArray(raw)) {
        for (let i = 0; i + 1 < raw.length; i += 2) {
          const parsed = parseEntry(raw[i + 1]);
          if (parsed) entries.push(parsed);
        }
      } else if (raw && typeof raw === 'object') {
        for (const val of Object.values(raw)) {
          const parsed = parseEntry(val);
          if (parsed) entries.push(parsed);
        }
      }
      return entries;
    } catch (err) {
      console.warn('External KV live progress read failed, falling back to local:', err);
    }
  }

  const map = await readLocalSessionMap(sessionCode);
  return Array.from(map.values());
}

export async function handleProgressPost(
  rawBody: unknown,
  meta?: { clientIp?: string },
): Promise<{
  status: number;
  body: unknown;
}> {
  const ip = normalizeIpValue(meta?.clientIp);
  // Generous IP ceiling for shared school Wi-Fi NAT (200+ simultaneous students)
  const rl = await checkEndpointRateLimit({
    namespace: 'live-progress',
    key: ip,
    limit: 1800,
    windowSec: 5 * 60,
  });
  if (!rl.allowed) {
    return { status: rl.status ?? 429, body: { error: 'Слишком частые обновления прогресса.' } };
  }

  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return { status: 400, body: { error: 'Некорректный формат прогресса.' } };
  }

  const body = rawBody as Record<string, unknown>;
  const sessionCode = normalizeSessionCode(body.sessionCode);
  const participantId = normalizeParticipantId(body.participantId);
  if (!participantId) {
    return { status: 400, body: { error: 'Некорректный идентификатор участника.' } };
  }

  const participantRl = await checkEndpointRateLimit({
    namespace: 'live-progress-participant',
    key: `${ip}:${participantId}`,
    limit: 30,
    windowSec: 5 * 60,
  });
  if (!participantRl.allowed) {
    return {
      status: participantRl.status ?? 429,
      body: { error: 'Слишком частые обновления прогресса.' },
    };
  }

  const mode =
    typeof body.mode === 'string' && VALID_MODES.has(body.mode as SchoolResultMode)
      ? (body.mode as SchoolResultMode)
      : null;
  const stage =
    typeof body.stage === 'string' && VALID_STAGES.has(body.stage as LiveTestStage)
      ? (body.stage as LiveTestStage)
      : null;
  if (!mode || !stage) {
    return { status: 400, body: { error: 'Некорректный режим или этап экзамена.' } };
  }

  // Prevent arbitrary Redis key creation by verifying sessionCode exists when provided
  if (sessionCode) {
    const known = await isKnownSessionCode(sessionCode);
    if (!known) {
      return { status: 200, body: { ok: true, skipped: true } };
    }
  }

  const bucketKey = sessionCode || PUBLIC_SESSION_BUCKET;
  const displayCode = sessionCode || 'БЕЗ КОДА';

  const now = Date.now();
  const studentNameRaw = typeof body.studentName === 'string' ? body.studentName.trim() : '';
  const studentName = (studentNameRaw || 'Участник').slice(0, 100);
  const studentGroup =
    typeof body.studentGroup === 'string' ? body.studentGroup.trim().slice(0, 80) : '';
  const detail = typeof body.detail === 'string' ? body.detail.trim().slice(0, 80) : '';

  const sectionEndsAt =
    typeof body.sectionEndsAt === 'number' &&
    Number.isFinite(body.sectionEndsAt) &&
    body.sectionEndsAt > 0
      ? Math.round(body.sectionEndsAt)
      : null;
  const startedAt =
    typeof body.startedAt === 'number' && Number.isFinite(body.startedAt) && body.startedAt > 0
      ? Math.round(body.startedAt)
      : now;

  const entry: LiveStudentProgress = {
    participantId,
    sessionCode: displayCode,
    studentName,
    studentGroup,
    mode,
    stage,
    detail,
    sectionEndsAt,
    startedAt,
    updatedAt: now,
    tabSwitches: clampNonNegInt(body.tabSwitches),
    pasteCount: clampNonNegInt(body.pasteCount),
  };

  await writeProgressEntry(bucketKey, entry);

  // Only record stage transitions in DEV_EVENTS_KEY for verified school sessions (prevents unauth flood wiping audit logs)
  if (sessionCode) {
    const stageSignature = `${stage}:${detail}`;
    const prevStageSig = lastSeenStageMap.get(participantId);
    if (prevStageSig !== stageSignature) {
      if (lastSeenStageMap.size > 2000) lastSeenStageMap.clear();
      lastSeenStageMap.set(participantId, stageSignature);
      if (stage !== 'completed') {
        await recordSiteActivity({
          category: 'test_start',
          action: prevStageSig ? `Переход на этап (${mode})` : `Старт теста (${mode})`,
          actor: studentName,
          sessionCode: displayCode,
          mode,
          detail: detail || `${mode} · ${stage}`,
        }).catch(() => undefined);
      }
    }
  }

  return {
    status: 200,
    body: { ok: true, serverNow: now },
  };
}

export async function handleProgressGet(
  query: { sessionCode?: string | null },
  authHeader?: string | null,
): Promise<{ status: number; body: unknown }> {
  const auth = verifyAuthContext(authHeader);
  if (!auth) {
    return { status: 401, body: { error: 'Требуется вход по коду доступа.' } };
  }

  const sessionCode = normalizeSessionCode(query.sessionCode);
  const now = Date.now();
  if (!sessionCode) {
    return {
      status: 200,
      body: { participants: [], serverNow: now, storageStatus: getStorageStatus() },
    };
  }

  if (auth.role === 'teacher') {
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
      return {
        status: 403,
        body: { error: 'Доступ запрещён: наблюдение доступно только по вашим сессиям.' },
      };
    }
  }

  const rawEntries = await readSessionProgressEntries(sessionCode);
  const fresh = rawEntries.filter((entry) => {
    const windowMs = entry.stage === 'completed' ? COMPLETED_WINDOW_MS : ACTIVE_STALE_WINDOW_MS;
    return now - entry.updatedAt <= windowMs;
  });

  // Sort: actively testing first (most recently updated on top), then recently completed
  fresh.sort((a, b) => {
    const aDone = a.stage === 'completed' ? 1 : 0;
    const bDone = b.stage === 'completed' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    return b.updatedAt - a.updatedAt;
  });

  return {
    status: 200,
    body: {
      participants: fresh,
      serverNow: now,
      storageStatus: getStorageStatus(),
    },
  };
}

export async function getAllLiveProgress(): Promise<LiveStudentProgress[]> {
  const now = Date.now();
  const entries: LiveStudentProgress[] = [];

  const kv = getKvConfig();
  let kvSucceeded = false;
  if (kv) {
    try {
      const members = await kvCommand<string[] | null>(kv, ['SMEMBERS', LIVE_BUCKETS_SET_KEY]);
      const buckets = new Set<string>([PUBLIC_SESSION_BUCKET]);
      if (Array.isArray(members)) {
        for (const m of members) {
          if (typeof m === 'string' && m.trim()) buckets.add(m.trim());
        }
      }
      const bucketList = Array.from(buckets);
      const pipeResults = await kvPipeline(
        kv,
        bucketList.map((b) => ['HGETALL', `${LIVE_KEY_PREFIX}${b}`]),
      );

      const emptyExpiredBuckets: string[] = [];
      for (let idx = 0; idx < pipeResults.length; idx++) {
        const raw = pipeResults[idx];
        const bKey = bucketList[idx];
        let bucketCount = 0;
        if (Array.isArray(raw)) {
          for (let i = 0; i + 1 < raw.length; i += 2) {
            const parsed = parseEntry(raw[i + 1]);
            if (parsed) {
              entries.push(parsed);
              bucketCount += 1;
            }
          }
        } else if (raw && typeof raw === 'object') {
          for (const val of Object.values(raw as Record<string, unknown>)) {
            const parsed = parseEntry(val);
            if (parsed) {
              entries.push(parsed);
              bucketCount += 1;
            }
          }
        }
        if (bucketCount === 0 && bKey !== PUBLIC_SESSION_BUCKET) {
          emptyExpiredBuckets.push(bKey);
        }
      }

      if (emptyExpiredBuckets.length > 0) {
        await kvPipeline(
          kv,
          emptyExpiredBuckets.map((b) => ['SREM', LIVE_BUCKETS_SET_KEY, b]),
        ).catch(() => undefined);
      }
      kvSucceeded = true;
    } catch (err) {
      console.warn('KV getAllLiveProgress failed, falling back to local:', err);
    }
  }

  if (!kvSucceeded) {
    await hydrateAllLocalBuckets();
    for (const map of localLiveStore.values()) {
      for (const item of map.values()) {
        entries.push(item);
      }
    }
  }

  const fresh = entries.filter((entry) => {
    const windowMs = entry.stage === 'completed' ? COMPLETED_WINDOW_MS : ACTIVE_STALE_WINDOW_MS;
    return now - entry.updatedAt <= windowMs;
  });

  fresh.sort((a, b) => {
    const aDone = a.stage === 'completed' ? 1 : 0;
    const bDone = b.stage === 'completed' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    return b.updatedAt - a.updatedAt;
  });

  return fresh;
}
