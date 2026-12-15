import { recordStudentFeedback } from './activityLog.js';

interface FeedbackBody {
  rating?: unknown;
  comment?: unknown;
  context?: unknown;
}

export interface FeedbackResult {
  status: number;
  body: unknown;
}

const FEEDBACK_WINDOW_MS = 60 * 60 * 1000;
const MAX_FEEDBACK_PER_HOUR = 20;
const feedbackBuckets = new Map<string, number[]>();

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export async function submitFeedback(
  rawBody: unknown,
  meta?: { clientIp?: string; clientId?: string },
): Promise<FeedbackResult> {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return { status: 400, body: { error: 'Некорректный формат отзыва.' } };
  }

  const body = rawBody as FeedbackBody;
  const rating = typeof body.rating === 'number' ? Math.round(body.rating) : NaN;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { status: 400, body: { error: 'Выберите оценку от 1 до 5.' } };
  }

  const ip = (meta?.clientIp?.split(',')[0]?.trim() || 'unknown').slice(0, 64);
  const clientId =
    typeof meta?.clientId === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(meta.clientId.trim())
      ? meta.clientId.trim()
      : null;
  const key = clientId ? `fb-client:${clientId}` : `fb-ip:${ip}`;

  const now = Date.now();
  const list = (feedbackBuckets.get(key) ?? []).filter((ts) => now - ts < FEEDBACK_WINDOW_MS);
  if (list.length >= MAX_FEEDBACK_PER_HOUR) {
    return { status: 429, body: { error: 'Слишком много отзывов за час. Попробуйте позже.' } };
  }
  list.push(now);
  feedbackBuckets.set(key, list);

  const comment = sanitizeText(body.comment, 1000);
  const context = sanitizeText(body.context, 120) || 'result';

  const entry = {
    ts: new Date(now).toISOString(),
    rating,
    context,
    comment,
    clientId: clientId ?? undefined,
    ip,
  };

  console.info('[STUDENT_FEEDBACK]', JSON.stringify(entry));
  await recordStudentFeedback({ rating, context, comment });

  return { status: 200, body: { ok: true } };
}
