import { recordStudentFeedback } from './activityLog.js';
import { checkEndpointRateLimit, normalizeIpValue } from './httpUtils.js';

interface FeedbackBody {
  rating?: unknown;
  comment?: unknown;
  context?: unknown;
}

export interface FeedbackResult {
  status: number;
  body: unknown;
}

const FEEDBACK_WINDOW_SEC = 60 * 60;
const MAX_FEEDBACK_PER_IP_HOUR = 10;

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

  const ip = normalizeIpValue(meta?.clientIp);
  const clientId =
    typeof meta?.clientId === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(meta.clientId.trim())
      ? meta.clientId.trim()
      : null;

  // Always enforce distributed IP rate limit (X-Client-Id can never bypass IP throttling)
  const ipRl = await checkEndpointRateLimit({
    namespace: 'feedback-ip',
    key: ip,
    limit: MAX_FEEDBACK_PER_IP_HOUR,
    windowSec: FEEDBACK_WINDOW_SEC,
  });
  if (!ipRl.allowed) {
    return {
      status: ipRl.status ?? 429,
      body: { error: 'Слишком много отзывов за час. Попробуйте позже.' },
    };
  }

  const comment = sanitizeText(body.comment, 1000);
  const context = sanitizeText(body.context, 120) || 'result';

  const entry = {
    ts: new Date().toISOString(),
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
