import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface StorageStatus {
  mode: 'external-kv' | 'local-file' | 'tmp-fallback';
  persistent: boolean;
  warning: string | null;
}

export type SiteActivityCategory =
  | 'test_start'
  | 'result_submitted'
  | 'writing_evaluated'
  | 'feedback_submitted'
  | 'session_action';

export interface SiteActivityEvent {
  id: string;
  ts: string;
  category: SiteActivityCategory;
  action: string;
  actor: string;
  sessionCode?: string;
  mode?: string;
  detail: string;
}

export interface FeedbackRecord {
  id: string;
  ts: string;
  rating: number;
  context: string;
  comment: string;
}

interface LocalActivityStore {
  events: SiteActivityEvent[];
  feedbacks: FeedbackRecord[];
}

const DEV_EVENTS_KEY = 'easy9band:dev_events:v1';
const FEEDBACK_LIST_KEY = 'easy9band:feedback:v1';
const MAX_EVENTS = 500;
const MAX_FEEDBACKS = 300;

let localActivityQueue: Promise<unknown> = Promise.resolve();
let memoryActivityStore: LocalActivityStore | null = null;

export function isVercelRuntime(): boolean {
  return Boolean(
    process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME,
  );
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

export async function kvCommand<T = unknown>(
  kv: { url: string; token: string },
  command: (string | number)[],
): Promise<T | null> {
  const res = await fetch(kv.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kv.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) {
    throw new Error(`KV command ${command[0]} failed with HTTP ${res.status}`);
  }
  const json = (await res.json()) as { result?: T; error?: string };
  if (json.error) {
    throw new Error(`KV command ${command[0]} error: ${json.error}`);
  }
  return json.result ?? null;
}

export async function kvPipeline(
  kv: { url: string; token: string },
  commands: (string | number)[][],
): Promise<unknown[]> {
  if (commands.length === 0) return [];
  const res = await fetch(`${kv.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kv.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) {
    throw new Error(`KV pipeline failed with HTTP ${res.status}`);
  }
  const json = (await res.json()) as { result?: unknown; error?: string }[];
  if (!Array.isArray(json) || json.length !== commands.length) {
    throw new Error('KV pipeline returned malformed response array');
  }
  for (let i = 0; i < json.length; i++) {
    if (json[i]?.error) {
      throw new Error(`KV pipeline command[${i}] error: ${json[i].error}`);
    }
  }
  return json.map((item) => item?.result ?? null);
}

function getLocalActivityFilePath(): string {
  if (isVercelRuntime()) {
    return path.join(os.tmpdir(), 'easy9band-activity-log.json');
  }
  return path.join(process.cwd(), '.easy9band-data', 'activity-log.json');
}

async function readLocalActivityStore(): Promise<LocalActivityStore> {
  if (memoryActivityStore) return memoryActivityStore;
  try {
    const raw = await fs.readFile(getLocalActivityFilePath(), 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalActivityStore>;
    memoryActivityStore = {
      events: Array.isArray(parsed.events) ? parsed.events : [],
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
    };
    return memoryActivityStore;
  } catch {
    memoryActivityStore = { events: [], feedbacks: [] };
    return memoryActivityStore;
  }
}

async function writeLocalActivityStore(store: LocalActivityStore): Promise<void> {
  memoryActivityStore = store;
  const filePath = getLocalActivityFilePath();
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(store), 'utf8');
  } catch {
    // non-fatal fallback
  }
}

function withLocalActivityLock<T>(
  fn: (store: LocalActivityStore) => Promise<T> | T,
): Promise<T> {
  const run = localActivityQueue.then(async () => {
    const store = await readLocalActivityStore();
    const res = await fn(store);
    await writeLocalActivityStore(store);
    return res;
  });
  localActivityQueue = run.catch(() => undefined);
  return run;
}

export async function recordSiteActivity(input: {
  category: SiteActivityCategory;
  action: string;
  actor?: string;
  sessionCode?: string;
  mode?: string;
  detail: string;
}): Promise<void> {
  const event: SiteActivityEvent = {
    id: `evt_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    ts: new Date().toISOString(),
    category: input.category,
    action: input.action.slice(0, 80),
    actor: (input.actor || 'Участник').trim().slice(0, 100),
    ...(input.sessionCode ? { sessionCode: input.sessionCode.slice(0, 24) } : {}),
    ...(input.mode ? { mode: input.mode.slice(0, 40) } : {}),
    detail: input.detail.trim().slice(0, 320),
  };

  const kv = getKvConfig();
  if (kv) {
    try {
      await kvPipeline(kv, [
        ['LPUSH', DEV_EVENTS_KEY, JSON.stringify(event)],
        ['LTRIM', DEV_EVENTS_KEY, 0, MAX_EVENTS - 1],
      ]);
      return;
    } catch (err) {
      console.warn('KV activity push failed, falling back to local:', err);
    }
  }

  await withLocalActivityLock((store) => {
    store.events.unshift(event);
    if (store.events.length > MAX_EVENTS) {
      store.events = store.events.slice(0, MAX_EVENTS);
    }
  });
}

export async function getSiteActivityEvents(): Promise<SiteActivityEvent[]> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const raw = await kvCommand<string[] | null>(kv, ['LRANGE', DEV_EVENTS_KEY, 0, MAX_EVENTS - 1]);
      if (Array.isArray(raw)) {
        const events: SiteActivityEvent[] = [];
        for (const item of raw) {
          try {
            const parsed = JSON.parse(item) as SiteActivityEvent;
            if (parsed && typeof parsed.id === 'string') {
              events.push(parsed);
            }
          } catch {
            // skip malformed entry
          }
        }
        return events;
      }
    } catch (err) {
      console.warn('KV activity read failed, falling back to local:', err);
    }
  }

  const store = await readLocalActivityStore();
  return [...store.events];
}

export async function clearSiteActivityEvents(): Promise<void> {
  const kv = getKvConfig();
  if (kv) {
    try {
      await kvCommand(kv, ['DEL', DEV_EVENTS_KEY]);
    } catch {
      // ignore
    }
  }
  await withLocalActivityLock((store) => {
    store.events = [];
  });
}

export async function recordStudentFeedback(input: {
  rating: number;
  context: string;
  comment: string;
}): Promise<void> {
  const record: FeedbackRecord = {
    id: `fb_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    ts: new Date().toISOString(),
    rating: input.rating,
    context: input.context.slice(0, 120),
    comment: input.comment.slice(0, 1000),
  };

  const kv = getKvConfig();
  let savedToKv = false;
  if (kv) {
    try {
      await kvPipeline(kv, [
        ['LPUSH', FEEDBACK_LIST_KEY, JSON.stringify(record)],
        ['LTRIM', FEEDBACK_LIST_KEY, 0, MAX_FEEDBACKS - 1],
      ]);
      savedToKv = true;
    } catch (err) {
      console.warn('KV feedback push failed, falling back to local:', err);
    }
  }

  if (!savedToKv) {
    await withLocalActivityLock((store) => {
      store.feedbacks.unshift(record);
      if (store.feedbacks.length > MAX_FEEDBACKS) {
        store.feedbacks = store.feedbacks.slice(0, MAX_FEEDBACKS);
      }
    });
  }

  await recordSiteActivity({
    category: 'feedback_submitted',
    action: `Отзыв: ${record.rating}/5`,
    actor: 'Пользователь сайта',
    detail: record.comment
      ? `[${record.context}] ${record.comment}`
      : `[${record.context}] Без комментария`,
  });
}

export async function getStudentFeedbacks(): Promise<FeedbackRecord[]> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const raw = await kvCommand<string[] | null>(kv, ['LRANGE', FEEDBACK_LIST_KEY, 0, MAX_FEEDBACKS - 1]);
      if (Array.isArray(raw)) {
        const list: FeedbackRecord[] = [];
        for (const item of raw) {
          try {
            const parsed = JSON.parse(item) as FeedbackRecord;
            if (parsed && typeof parsed.id === 'string') {
              list.push(parsed);
            }
          } catch {
            // skip
          }
        }
        return list;
      }
    } catch (err) {
      console.warn('KV feedback read failed, falling back to local:', err);
    }
  }

  const store = await readLocalActivityStore();
  return [...store.feedbacks];
}
