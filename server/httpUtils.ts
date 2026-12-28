import { getKvConfig, isVercelRuntime, kvPipeline } from './activityLog.js';

export function extractRequestClientIp(request: Request): string {
  // Trust Vercel's edge-set IP headers first (cannot be spoofed by clients on Vercel)
  const vercelFwd = request.headers.get('x-vercel-forwarded-for')?.trim();
  if (vercelFwd) {
    const first = vercelFwd.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);

  // Fall back to the RIGHTMOST x-forwarded-for entry (added by the closest reverse proxy)
  const xff = request.headers.get('x-forwarded-for')?.trim();
  if (xff) {
    const parts = xff
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.slice(0, 64);
  }
  return 'unknown';
}

export function normalizeIpValue(raw?: string | null): string {
  if (!raw) return 'unknown';
  const trimmed = raw.trim();
  if (!trimmed) return 'unknown';
  const parts = trimmed
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const candidate = (parts[parts.length - 1] ?? 'unknown').replace(/^::ffff:/i, '');
  return candidate.slice(0, 64) || 'unknown';
}

export async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; body: unknown } | { ok: false; status: number; error: string }> {
  const clRaw = request.headers.get('content-length');
  if (clRaw) {
    const cl = Number(clRaw);
    if (Number.isFinite(cl) && cl > maxBytes) {
      return { ok: false, status: 413, error: 'Слишком большой размер запроса.' };
    }
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'Не удалось прочитать тело запроса.' };
  }
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    return { ok: false, status: 413, error: 'Слишком большой размер запроса.' };
  }
  if (!text.trim()) {
    return { ok: false, status: 400, error: 'Пустое тело запроса.' };
  }
  try {
    return { ok: true, body: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, status: 400, error: 'Некорректный JSON в запросе.' };
  }
}

interface LocalBucket {
  count: number;
  resetAt: number;
}

const localRateBuckets = new Map<string, LocalBucket>();
const MAX_LOCAL_BUCKETS = 5_000;

function pruneLocalBuckets(now: number) {
  if (localRateBuckets.size < MAX_LOCAL_BUCKETS) return;
  for (const [k, v] of localRateBuckets.entries()) {
    if (now >= v.resetAt) localRateBuckets.delete(k);
  }
  // Hard cap fallback if still oversized
  if (localRateBuckets.size >= MAX_LOCAL_BUCKETS) {
    const toDelete = localRateBuckets.size - Math.floor(MAX_LOCAL_BUCKETS * 0.7);
    let removed = 0;
    for (const k of localRateBuckets.keys()) {
      localRateBuckets.delete(k);
      removed += 1;
      if (removed >= toDelete) break;
    }
  }
}

export async function checkEndpointRateLimit(params: {
  namespace: string;
  key: string;
  limit: number;
  windowSec: number;
  failClosedInProd?: boolean;
}): Promise<{ allowed: boolean; retryAfterSec?: number; status?: number }> {
  const { namespace, key, limit, windowSec, failClosedInProd = false } = params;
  const windowBucket = Math.floor(Date.now() / (windowSec * 1000));
  const redisKey = `easy9band:rl:${namespace}:${key}:${windowBucket}`;
  const kv = getKvConfig();

  if (kv) {
    try {
      const results = await kvPipeline(kv, [
        ['INCR', redisKey],
        ['EXPIRE', redisKey, windowSec + 30],
      ]);
      const count = results[0];
      if (typeof count !== 'number') {
        throw new Error('Unexpected KV INCR response');
      }
      if (count > limit) {
        const remainingSec = Math.max(
          5,
          Math.ceil(((windowBucket + 1) * windowSec * 1000 - Date.now()) / 1000),
        );
        return { allowed: false, retryAfterSec: remainingSec, status: 429 };
      }
      return { allowed: true };
    } catch (err) {
      console.warn(`KV rate-limit error (${namespace}):`, err);
      if (failClosedInProd && isVercelRuntime()) {
        return { allowed: false, status: 503 };
      }
    }
  }

  const now = Date.now();
  pruneLocalBuckets(now);
  const localKey = `${namespace}:${key}`;
  const entry = localRateBuckets.get(localKey);
  if (!entry || now >= entry.resetAt) {
    localRateBuckets.set(localKey, { count: 1, resetAt: now + windowSec * 1000 });
    return { allowed: true };
  }
  if (entry.count >= limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(5, Math.ceil((entry.resetAt - now) / 1000)),
      status: 429,
    };
  }
  entry.count += 1;
  return { allowed: true };
}
