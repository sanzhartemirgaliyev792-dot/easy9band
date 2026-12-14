export interface StorageStatus {
  mode: 'external-kv' | 'local-file' | 'tmp-fallback';
  persistent: boolean;
  warning: string | null;
}

export interface SchoolSessionView {
  code: string;
  schoolName: string;
  active: boolean;
  restrictEvaluate: boolean;
  maxEvaluations: number | null;
  evaluationsUsed: number;
  createdAt: string;
  closedAt?: string;
  resultsCount?: number;
  lastResultAt?: string;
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

export interface SchoolResultPayload {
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

export interface SchoolResultRecord extends SchoolResultPayload {
  id: string;
}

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

export interface LiveProgressReportPayload {
  participantId: string;
  sessionCode: string;
  studentName: string;
  studentGroup: string;
  mode: SchoolResultMode;
  stage: LiveTestStage;
  detail: string;
  sectionEndsAt: number | null;
  startedAt: number;
  tabSwitches: number;
  pasteCount: number;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) {
    throw new Error(data?.error || `Ошибка сервера (${res.status})`);
  }
  return data;
}

export async function validateSessionCode(code: string): Promise<{
  valid: boolean;
  session?: { code: string; schoolName: string; active: boolean; restrictEvaluate: boolean };
  error?: string;
}> {
  const clean = code.trim().toUpperCase();
  if (!clean) return { valid: true };
  try {
    const res = await fetch(`/api/sessions?code=${encodeURIComponent(clean)}`, {
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as {
      valid?: boolean;
      session?: { code: string; schoolName: string; active: boolean; restrictEvaluate: boolean };
      error?: string;
    } | null;
    if (!res.ok || !data?.valid) {
      return {
        valid: false,
        error: data?.error || `Код сессии «${clean}» недействителен.`,
      };
    }
    return { valid: true, session: data.session };
  } catch {
    return {
      valid: false,
      error: 'Не удалось проверить код сессии. Проверьте подключение к сети.',
    };
  }
}

export async function fetchTeacherAuthStatus(): Promise<{
  pinConfigured: boolean;
  devMode: boolean;
  storageStatus: StorageStatus;
}> {
  const res = await fetch('/api/sessions?action=auth-status', { cache: 'no-store' });
  return parseJson(res);
}

export async function loginTeacherAdmin(pin: string): Promise<{
  token: string;
  devMode: boolean;
  storageStatus: StorageStatus;
}> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', pin }),
  });
  return parseJson(res);
}

export async function fetchTeacherSessions(token: string): Promise<{
  sessions: SchoolSessionView[];
  archivedSessions: ArchivedSessionSummary[];
  settings: SchoolSettings;
  storageStatus: StorageStatus;
}> {
  const res = await fetch('/api/sessions', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJson(res);
}

export async function createTeacherSession(
  token: string,
  input: {
    schoolName: string;
    code?: string;
    restrictEvaluate?: boolean;
    maxEvaluations?: number | null;
  },
): Promise<{ session: SchoolSessionView; storageStatus: StorageStatus }> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: 'create', ...input }),
  });
  return parseJson(res);
}

export async function toggleTeacherSession(
  token: string,
  input: { code: string; active?: boolean; restrictEvaluate?: boolean },
): Promise<{ session: SchoolSessionView; storageStatus: StorageStatus }> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: 'toggle', ...input }),
  });
  return parseJson(res);
}

export async function deleteTeacherSession(
  token: string,
  code: string,
  deleteResults = false,
): Promise<{ ok: boolean; deletedResultsCount?: number; storageStatus: StorageStatus }> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: 'delete', code, deleteResults }),
  });
  return parseJson(res);
}

export async function updateTeacherSettings(
  token: string,
  settings: SchoolSettings,
): Promise<{ settings: SchoolSettings; storageStatus: StorageStatus }> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: 'settings', ...settings }),
  });
  return parseJson(res);
}

export async function fetchTeacherResults(
  token: string,
  sessionCode: string,
): Promise<{ results: SchoolResultRecord[]; storageStatus: StorageStatus }> {
  const clean = sessionCode.trim().toUpperCase();
  if (!clean) {
    return {
      results: [],
      storageStatus: { mode: 'external-kv', persistent: true, warning: null },
    };
  }
  const res = await fetch(`/api/results?sessionCode=${encodeURIComponent(clean)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJson(res);
}

export async function deleteTeacherResult(
  token: string,
  resultId: string,
  sessionCode?: string,
): Promise<{ ok: boolean; deletedCount: number; storageStatus: StorageStatus }> {
  const params = new URLSearchParams({ id: resultId });
  if (sessionCode?.trim()) {
    params.set('sessionCode', sessionCode.trim().toUpperCase());
  }
  const res = await fetch(`/api/results?${params.toString()}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJson(res);
}

export async function deleteTeacherSessionResults(
  token: string,
  sessionCode: string,
): Promise<{ ok: boolean; deletedCount: number; storageStatus: StorageStatus }> {
  const clean = sessionCode.trim().toUpperCase();
  const res = await fetch(`/api/results?sessionCode=${encodeURIComponent(clean)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJson(res);
}

export async function reportLiveProgress(
  payload: LiveProgressReportPayload,
  options?: { keepalive?: boolean },
): Promise<void> {
  if (!payload.sessionCode.trim()) return;
  try {
    await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: Boolean(options?.keepalive),
    });
  } catch {
    // Never interrupt an active student exam if a heartbeat fails
  }
}

export async function fetchTeacherLiveProgress(
  token: string,
  sessionCode: string,
): Promise<{
  participants: LiveStudentProgress[];
  serverNow: number;
  storageStatus: StorageStatus;
}> {
  const clean = sessionCode.trim().toUpperCase();
  if (!clean) {
    return {
      participants: [],
      serverNow: Date.now(),
      storageStatus: { mode: 'external-kv', persistent: true, warning: null },
    };
  }
  const res = await fetch(`/api/progress?sessionCode=${encodeURIComponent(clean)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJson(res);
}

export async function submitSchoolResult(payload: SchoolResultPayload): Promise<{
  ok: boolean;
  storageStatus?: StorageStatus;
  error?: string;
}> {
  const retryDelays = [800, 2000];
  let lastError = 'Сервер недоступен при сохранении результата.';

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      const res = await fetch('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        storageStatus?: StorageStatus;
        error?: string;
      } | null;

      if (res.ok && data?.ok) {
        return { ok: true, storageStatus: data.storageStatus };
      }

      lastError = data?.error || `Не удалось сохранить результат (${res.status})`;
      const retryable = res.status >= 500 || res.status === 429;
      if (!retryable || attempt === retryDelays.length) {
        return { ok: false, error: lastError };
      }
    } catch {
      lastError = 'Сервер недоступен при сохранении результата.';
      if (attempt === retryDelays.length) {
        return { ok: false, error: lastError };
      }
    }

    const baseDelay = retryDelays[attempt] ?? 1500;
    const jittered = Math.round(baseDelay * (0.75 + Math.random() * 0.5));
    await new Promise((resolve) => window.setTimeout(resolve, jittered));
  }

  return { ok: false, error: lastError };
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Protect Excel against CSV formula injection on untrusted text
  const safe = /^[=+\-@\t\r]/.test(raw) && !/^-?\d+(\.\d+)?$/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

const MODE_LABELS: Record<SchoolResultMode, string> = {
  examination: 'Examination (полный)',
  'mock-listening': 'Mock Listening',
  'mock-reading': 'Mock Reading',
  'mock-writing': 'Mock Writing',
};

export function downloadResultsCsv(
  results: SchoolResultRecord[],
  sessionFilter = 'all',
): void {
  const headers = [
    'Дата и время',
    'Ученик',
    'Класс / группа',
    'Код сессии',
    'Режим',
    'Overall Band',
    'Listening Band',
    'Listening баллы',
    'Reading Band',
    'Reading баллы',
    'Writing Band',
    'Writing Task 1',
    'Writing Task 2',
    'Сводка ответов и ошибок',
    'Переключений вкладки',
    'Вставок текста (эссе)',
    'Вставлено символов',
  ];

  const rows = results.map((r) => [
    new Date(r.completedAt).toLocaleString('ru-RU'),
    r.studentName,
    r.studentGroup || '—',
    r.sessionCode || 'Без сессии',
    MODE_LABELS[r.mode] ?? r.mode,
    r.bands.overall.toFixed(1),
    r.bands.listening !== undefined ? r.bands.listening.toFixed(1) : '',
    r.summary.listeningRaw ?? '',
    r.bands.reading !== undefined ? r.bands.reading.toFixed(1) : '',
    r.summary.readingRaw ?? '',
    r.bands.writing !== undefined ? r.bands.writing.toFixed(1) : '',
    r.bands.writingTask1 !== undefined ? r.bands.writingTask1.toFixed(1) : '',
    r.bands.writingTask2 !== undefined ? r.bands.writingTask2.toFixed(1) : '',
    r.summary.summaryText || '',
    r.integrity.tabSwitches,
    r.integrity.pasteCount,
    r.integrity.pastedChars,
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(';'));
  // UTF-8 BOM (\uFEFF) ensures Microsoft Excel opens Cyrillic without encoding issues
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `easy9band-results-${sessionFilter}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export type ListeningVariantId = 'v1' | 'v2' | 'v3' | 'v4' | 'v5' | 'v6';

export interface ListeningAudioFileMeta {
  exists: boolean;
  sizeBytes: number;
  durationSec: number | null;
}

export interface ListeningAudioJobStatusResponse {
  tooling: {
    hasGeminiKey: boolean;
    hasFfmpeg: boolean;
    hasFfprobe: boolean;
    existingFiles: Record<ListeningVariantId, ListeningAudioFileMeta>;
  };
  job: {
    running: boolean;
    variantId: ListeningVariantId | null;
    batchMode?: boolean;
    progress: {
      variantId: ListeningVariantId;
      completedSteps: number;
      totalSteps: number;
      currentLabel: string;
      phase: 'synthesizing' | 'assembling' | 'done';
      batchIndex?: number;
      batchTotal?: number;
    } | null;
    lastResult: {
      variantId: ListeningVariantId;
      publicUrl: string;
      totalDurationSec: number;
      speechDurationSec: number;
      silenceDurationSec: number;
      fileSizeBytes: number;
    } | null;
    error: string | null;
    startedAt: string | null;
    finishedAt: string | null;
  };
}

export async function fetchTeacherListeningAudioStatus(
  token: string,
): Promise<ListeningAudioJobStatusResponse> {
  const res = await fetch('/api/listening/audio-job', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJson(res);
}

export async function startTeacherListeningAudioJob(
  token: string,
  variantId: ListeningVariantId | 'missing',
): Promise<{ started: boolean; job: ListeningAudioJobStatusResponse['job'] }> {
  const res = await fetch('/api/listening/audio-job', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ variantId }),
  });
  return parseJson(res);
}

