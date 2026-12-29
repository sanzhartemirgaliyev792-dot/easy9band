import type { EvaluationResult, TaskType } from '../types/ielts';

export const MIN_ESSAY_WORDS = 10;
export const MAX_ESSAY_WORDS = 800;

const CLIENT_ID_KEY = 'easy9band_client_id_v1';
const RETRY_DELAYS_MS = [2000, 5000] as const;
const FETCH_TIMEOUT_MS = 70_000;

export const SERVER_BUSY_MESSAGE =
  'Сервер занят, ваш текст сохранён, нажмите «Повторить проверку»';

export function countEssayWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return 'anonymous_browser';
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export type WritingDrillPart =
  | 'task1_intro_overview'
  | 'task2_intro'
  | 'task2_body'
  | 'task2_conclusion';

export interface EvaluateRequestInput {
  taskType: TaskType;
  topicPrompt: string;
  tableDataText?: string;
  essayText: string;
  wordCount?: number;
  sessionCode?: string;
  drillPart?: WritingDrillPart;
}

export async function evaluateEssayRequest(input: EvaluateRequestInput): Promise<EvaluationResult> {
  const topicPrompt = input.topicPrompt.trim();
  const essayText = input.essayText.trim();
  const words = countEssayWords(essayText);

  if (!topicPrompt) {
    throw new Error('Введите формулировку темы эссе перед отправкой на проверку.');
  }
  if (!essayText || words < MIN_ESSAY_WORDS) {
    throw new Error(`Напишите хотя бы ${MIN_ESSAY_WORDS} слов, чтобы экзаменатор мог оценить вашу работу.`);
  }
  if (words > MAX_ESSAY_WORDS) {
    throw new Error(
      `Текст слишком длинный: ${words} слов (максимум ${MAX_ESSAY_WORDS} слов). Сократите эссе и повторите проверку.`,
    );
  }

  const clientId = getOrCreateClientId();
  const maxAttempts = 1 + RETRY_DELAYS_MS.length;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    const attemptStartedAt = Date.now();

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-Id': clientId,
        },
        signal: controller.signal,
        body: JSON.stringify({
          taskType: input.taskType,
          topicPrompt,
          tableDataText: input.tableDataText ?? '',
          essayText,
          wordCount: words,
          ...(input.drillPart ? { drillPart: input.drillPart } : {}),
          ...(input.sessionCode?.trim() ? { sessionCode: input.sessionCode.trim() } : {}),
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | (EvaluationResult & { error?: string; retriedOnServer?: boolean; rateLimited?: boolean })
        | { error?: string; retriedOnServer?: boolean; rateLimited?: boolean }
        | null;

      if (response.ok && payload && !('error' in payload && payload.error)) {
        return payload as EvaluationResult;
      }

      const isPermanentConfigError =
        response.status === 503 &&
        typeof payload?.error === 'string' &&
        payload.error.toLowerCase().includes('не настроен');

      if (
        payload?.rateLimited ||
        isPermanentConfigError ||
        response.status === 400 ||
        response.status === 401 ||
        response.status === 403 ||
        response.status === 502
      ) {
        throw new Error(payload?.error || `Ошибка проверки (${response.status}).`);
      }

      const elapsed = Date.now() - attemptStartedAt;
      if (payload?.retriedOnServer && (attempt > 0 || elapsed >= 28_000)) {
        throw new Error(payload.error || SERVER_BUSY_MESSAGE);
      }

      if (attempt < RETRY_DELAYS_MS.length) {
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }

      throw new Error(payload?.error || SERVER_BUSY_MESSAGE);
    } catch (err: unknown) {
      const isAbortError =
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError');
      const isNetworkError = err instanceof TypeError;

      // Never retry twice after a full 70s client timeout — fail fast so user can click Retry
      if (isAbortError) {
        throw new Error(SERVER_BUSY_MESSAGE);
      }

      if (isNetworkError && attempt < RETRY_DELAYS_MS.length) {
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }

      if (isNetworkError) {
        throw new Error(SERVER_BUSY_MESSAGE);
      }

      throw err instanceof Error ? err : new Error(SERVER_BUSY_MESSAGE);
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  throw new Error(SERVER_BUSY_MESSAGE);
}
