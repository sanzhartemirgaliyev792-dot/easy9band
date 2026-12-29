export type AuthRole = 'teacher' | 'developer';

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

export interface DeveloperListeningAnswerVariant {
  id: string;
  title: string;
  sections: {
    id: string;
    title: string;
    items: {
      n: number;
      prompt: string;
      answer: string;
      label: string;
    }[];
  }[];
}

export interface DeveloperReadingAnswerVariant {
  id: string;
  title: string;
  parts: {
    partNumber: number;
    passageTitle: string;
    items: {
      n: number;
      groupTitle: string;
      prompt: string;
      answer: string;
      allAnswers: string[];
      evidenceParagraph?: string;
      evidenceSnippet?: string;
    }[];
  }[];
}

export interface DeveloperOverviewResponse {
  sessions: SchoolSessionView[];
  archivedSessions: ArchivedSessionSummary[];
  allResults: SchoolResultRecord[];
  liveParticipants: LiveStudentProgress[];
  events: SiteActivityEvent[];
  feedbacks: FeedbackRecord[];
  storageStatus: StorageStatus;
  serverNow: number;
}

export interface DeveloperAnswersResponse {
  listening: DeveloperListeningAnswerVariant[];
  reading: DeveloperReadingAnswerVariant[];
}

export interface SchoolSessionVariantLock {
  listening?: string;
  reading?: string;
  writing?: string;
}

export interface SchoolSessionView {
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
  ownerSecret?: string;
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
  essays?: SchoolResultEssays;
  wrongQuestions?: SchoolResultWrongQuestions;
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

export interface ValidatedSessionInfo {
  code: string;
  schoolName: string;
  active: boolean;
  restrictEvaluate: boolean;
  disableWritingAi?: boolean;
  fixedVariant?: SchoolSessionVariantLock;
  expiresAt?: string;
  blockRepeat?: boolean;
}

const SUBMITTED_SESSIONS_KEY = 'easy9band_submitted_sessions_v1';

export function hasSubmittedSessionOnDevice(sessionCode: string, mode: SchoolResultMode): boolean {
  const clean = sessionCode.trim().toUpperCase();
  if (!clean) return false;
  try {
    const raw = localStorage.getItem(SUBMITTED_SESSIONS_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string[]>;
    return Array.isArray(map[clean]) && map[clean].includes(mode);
  } catch {
    return false;
  }
}

export function markSessionSubmittedOnDevice(sessionCode: string, mode: SchoolResultMode): void {
  const clean = sessionCode.trim().toUpperCase();
  if (!clean) return;
  try {
    const raw = localStorage.getItem(SUBMITTED_SESSIONS_KEY);
    const map: Record<string, string[]> = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    const list = Array.isArray(map[clean]) ? map[clean] : [];
    if (!list.includes(mode)) {
      map[clean] = [...list, mode];
      localStorage.setItem(SUBMITTED_SESSIONS_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore
  }
}

export async function validateSessionCode(code: string): Promise<{
  valid: boolean;
  session?: ValidatedSessionInfo;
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
      session?: ValidatedSessionInfo;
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

const TEACHER_OWNER_ID_KEY = 'easy9band_teacher_owner_id_v1';

export function getOrCreateTeacherOwnerId(): string {
  try {
    const existing = localStorage.getItem(TEACHER_OWNER_ID_KEY);
    if (existing && /^tch_[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const next = `tch_${hex}`;
    localStorage.setItem(TEACHER_OWNER_ID_KEY, next);
    return next;
  } catch {
    return `tch_${Date.now().toString(16)}${Math.random().toString(16).slice(2, 18)}`;
  }
}

export async function fetchTeacherAuthStatus(token?: string | null): Promise<{
  pinConfigured: boolean;
  developerConfigured?: boolean;
  devMode: boolean;
  storageStatus?: StorageStatus;
}> {
  const headers: Record<string, string> | undefined = token
    ? { Authorization: `Bearer ${token}` }
    : undefined;
  const res = await fetch('/api/sessions?action=auth-status', {
    cache: 'no-store',
    headers,
  });
  return parseJson(res);
}

export async function loginTeacherAdmin(
  pin: string,
  loginMode: 'teacher' | 'developer' = 'teacher',
): Promise<{
  token: string;
  role: AuthRole;
  ownerId?: string;
  devMode: boolean;
  storageStatus: StorageStatus;
}> {
  const ownerId = loginMode === 'teacher' ? getOrCreateTeacherOwnerId() : undefined;
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', pin, loginMode, ownerId }),
  });
  const data = await parseJson<{
    token: string;
    role: AuthRole;
    ownerId?: string;
    devMode: boolean;
    storageStatus: StorageStatus;
  }>(res);
  if (data.role === 'teacher' && data.ownerId) {
    try {
      localStorage.setItem(TEACHER_OWNER_ID_KEY, data.ownerId);
    } catch {
      // ignore storage errors
    }
  }
  return data;
}

export async function attachTeacherSession(
  token: string,
  code: string,
  ownerSecret: string,
): Promise<{ session: SchoolSessionView; storageStatus: StorageStatus }> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: 'attach', code, ownerSecret }),
  });
  return parseJson(res);
}

export async function fetchDeveloperOverview(token: string): Promise<DeveloperOverviewResponse> {
  const res = await fetch('/api/developer?action=overview', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJson(res);
}

export async function fetchDeveloperAnswers(token: string): Promise<DeveloperAnswersResponse> {
  const res = await fetch('/api/developer?action=answers', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJson(res);
}

export async function clearDeveloperEvents(token: string): Promise<{ ok: boolean }> {
  const res = await fetch('/api/developer?action=clear-events', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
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
    disableWritingAi?: boolean;
    fixedVariant?: SchoolSessionVariantLock;
    expiresInMinutes?: number | null;
    blockRepeat?: boolean;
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
  input: {
    code: string;
    active?: boolean;
    restrictEvaluate?: boolean;
    disableWritingAi?: boolean;
  },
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
  const rawCode = sessionCode?.trim() ?? '';
  if (rawCode === 'БЕЗ КОДА' || rawCode === '__PUBLIC__') {
    params.set('sessionCode', '__PUBLIC__');
  } else if (rawCode) {
    params.set('sessionCode', rawCode.toUpperCase());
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
  const raw = sessionCode.trim();
  const clean = raw === 'БЕЗ КОДА' || raw === '__PUBLIC__' ? '__PUBLIC__' : raw.toUpperCase();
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
        if (payload.sessionCode.trim()) {
          markSessionSubmittedOnDevice(payload.sessionCode, payload.mode);
        }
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

export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const trimmed = raw.trimStart();
  // Protect Excel/Sheets against CSV formula injection (including leading whitespace/newlines)
  const isFormulaStart = /^[=+\-@]/.test(trimmed) || /^[\t\r\n]/.test(raw);
  const isPlainNumber = /^-?\d+(\.\d+)?$/.test(trimmed);
  const safe = isFormulaStart && !isPlainNumber ? `'${raw}` : raw;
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

