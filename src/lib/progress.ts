export type ProgressModule = 'writing' | 'reading' | 'listening' | 'speaking';
export type ProgressMode = 'mock' | 'training';

export interface AttemptRecord {
  id: string;
  dedupeKey?: string;
  module: ProgressModule;
  mode: ProgressMode;
  band: number;
  previousBand?: number | null;
  raw?: number;
  total?: number;
  label: string;
  timestamp: number;
}

export interface ActiveAttemptSummary {
  module: ProgressModule | 'examination';
  mode: ProgressMode | 'examination';
  label: string;
}

export type QuestionCategory = 'TFNG / YNNG' | 'Gap-fill' | 'Matching' | 'Multiple Choice';

export interface MistakeRecord {
  id: string;
  attemptId?: string;
  module: 'reading' | 'listening';
  category: QuestionCategory;
  questionNumber: number;
  userAnswer: string;
  correctAnswer: string;
  sourceLabel: string;
  prompt?: string;
  evidenceParagraph?: string;
  evidenceSnippet?: string;
  variantId?: string;
  flagged?: boolean;
  resolved?: boolean;
  timestamp: number;
}

export interface CategoryStat {
  category: QuestionCategory;
  wrong: number;
  total: number;
}

const TARGET_KEY = 'easy9band_target_band_v1';
const HISTORY_KEY = 'easy9band_progress_history_v1';
const MISTAKES_KEY = 'easy9band_mistakes_v1';
const CATEGORY_STATS_KEY = 'easy9band_category_stats_v1';
const SRS_KEY = 'easy9band_vocab_srs_v1';
const MAX_HISTORY = 60;
const MAX_MISTAKES = 160;

export const TARGET_BAND_OPTIONS = [6.5, 7.0, 7.5, 8.0, 8.5] as const;

export function getTargetBand(): number {
  try {
    const raw = localStorage.getItem(TARGET_KEY);
    const num = raw ? Number(raw) : NaN;
    if (Number.isFinite(num) && num >= 5 && num <= 9) return num;
  } catch {
    // ignore storage errors
  }
  return 7.5;
}

export function setTargetBand(band: number): void {
  try {
    localStorage.setItem(TARGET_KEY, String(band));
  } catch {
    // ignore storage errors
  }
}

export function getHistory(): AttemptRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export function recordAttempt(
  entry: Omit<AttemptRecord, 'id' | 'timestamp' | 'previousBand'>,
): AttemptRecord | null {
  try {
    const existing = getHistory();
    if (entry.dedupeKey) {
      const dup = existing.find((item) => item.dedupeKey === entry.dedupeKey);
      if (dup) return dup;
    }
    const prevForModule = existing.find((item) => item.module === entry.module);
    const next: AttemptRecord = {
      ...entry,
      previousBand: prevForModule ? prevForModule.band : null,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };
    const merged = [next, ...existing].slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(merged));
    return next;
  } catch {
    // ignore storage errors
    return null;
  }
}

export function getPreviousBandForModule(
  module: ProgressModule,
  currentBand: number,
  dedupeKey?: string,
): number | null {
  const history = getHistory().filter((item) => item.module === module);
  if (history.length === 0) return null;

  if (dedupeKey) {
    const match = history.find((item) => item.dedupeKey === dedupeKey);
    if (match) {
      if (typeof match.previousBand === 'number') return match.previousBand;
      if (match.previousBand === null) return null;
      const idx = history.indexOf(match);
      return idx >= 0 && idx + 1 < history.length ? history[idx + 1].band : null;
    }
  }

  const latest = history[0];
  if (Math.abs(latest.band - currentBand) < 0.01) {
    if (typeof latest.previousBand === 'number') return latest.previousBand;
    if (latest.previousBand === null) return null;
    return history[1]?.band ?? null;
  }
  return latest.band;
}

const RECORDED_OUTCOMES_KEY = 'easy9band_recorded_outcome_attempts_v1';

export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(MISTAKES_KEY);
    localStorage.removeItem(CATEGORY_STATS_KEY);
    localStorage.removeItem(RECORDED_OUTCOMES_KEY);
  } catch {
    // ignore
  }
}

function isBlankAnswerValue(value: string | undefined | null): boolean {
  const clean = (value ?? '').trim();
  return clean.length === 0 || clean === '—' || clean === '-';
}

export function recordQuestionOutcomes(
  module: 'reading' | 'listening',
  sourceLabel: string,
  outcomes: {
    category: QuestionCategory;
    questionNumber: number;
    userAnswer: string;
    correctAnswer: string;
    correct: boolean;
    flagged?: boolean;
    prompt?: string;
    evidenceParagraph?: string;
    evidenceSnippet?: string;
    variantId?: string;
  }[],
  options?: { attemptId?: string },
): void {
  try {
    const attemptId = options?.attemptId;
    if (attemptId) {
      const rawRecorded = localStorage.getItem(RECORDED_OUTCOMES_KEY);
      const recordedIds: string[] = rawRecorded ? (JSON.parse(rawRecorded) as string[]) : [];
      if (Array.isArray(recordedIds) && recordedIds.includes(attemptId)) {
        return;
      }
      const nextIds = [attemptId, ...(Array.isArray(recordedIds) ? recordedIds : [])].slice(0, 120);
      localStorage.setItem(RECORDED_OUTCOMES_KEY, JSON.stringify(nextIds));
    }

    const rawStats = localStorage.getItem(CATEGORY_STATS_KEY);
    const statsMap: Record<string, { wrong: number; total: number }> = rawStats
      ? (JSON.parse(rawStats) as Record<string, { wrong: number; total: number }>)
      : {};

    const newMistakes: MistakeRecord[] = [];
    const now = Date.now();

    for (const o of outcomes) {
      const isBlank = isBlankAnswerValue(o.userAnswer);
      const isFlagged = Boolean(o.flagged);

      // Пустой ответ на бланке НЕ считается ошибкой, если только ученик не отметил этот вопрос флажком
      if (!o.correct && isBlank && !isFlagged) {
        continue;
      }

      const bucket = statsMap[o.category] ?? { wrong: 0, total: 0 };
      bucket.total += 1;
      if (!o.correct) {
        bucket.wrong += 1;
        newMistakes.push({
          id: `${now}-${module}-${o.questionNumber}-${Math.random().toString(36).slice(2, 6)}`,
          ...(attemptId ? { attemptId } : {}),
          module,
          category: o.category,
          questionNumber: o.questionNumber,
          userAnswer: isBlank ? '' : o.userAnswer.trim(),
          correctAnswer: o.correctAnswer,
          sourceLabel,
          ...(isFlagged ? { flagged: true } : {}),
          ...(o.prompt ? { prompt: o.prompt.slice(0, 260) } : {}),
          ...(o.evidenceParagraph ? { evidenceParagraph: o.evidenceParagraph } : {}),
          ...(o.evidenceSnippet ? { evidenceSnippet: o.evidenceSnippet.slice(0, 260) } : {}),
          ...(o.variantId ? { variantId: o.variantId } : {}),
          resolved: false,
          timestamp: now,
        });
      }
      statsMap[o.category] = bucket;
    }

    localStorage.setItem(CATEGORY_STATS_KEY, JSON.stringify(statsMap));

    if (newMistakes.length > 0) {
      const existing = getMistakes();
      const merged = [...newMistakes, ...existing].slice(0, MAX_MISTAKES);
      localStorage.setItem(MISTAKES_KEY, JSON.stringify(merged));
    }
  } catch {
    // ignore storage errors
  }
}

export function markMistakeResolved(mistakeId: string, resolved = true): void {
  try {
    const existing = getMistakes();
    const updated = existing.map((m) => (m.id === mistakeId ? { ...m, resolved } : m));
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export function removeMistake(mistakeId: string): void {
  try {
    const existing = getMistakes().filter((m) => m.id !== mistakeId);
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}

export interface ProgressBackupPayload {
  version: 1;
  exportedAt: string;
  targetBand: number;
  history: AttemptRecord[];
  mistakes: MistakeRecord[];
  categoryStats: Record<string, { wrong: number; total: number }>;
  vocabSrs: Record<string, unknown>;
}

export function exportProgressBackup(): string {
  let categoryStats: Record<string, { wrong: number; total: number }> = {};
  let vocabSrs: Record<string, unknown> = {};
  try {
    const rawStats = localStorage.getItem(CATEGORY_STATS_KEY);
    if (rawStats) categoryStats = JSON.parse(rawStats) as Record<string, { wrong: number; total: number }>;
  } catch {
    // ignore
  }
  try {
    const rawSrs = localStorage.getItem(SRS_KEY);
    if (rawSrs) vocabSrs = JSON.parse(rawSrs) as Record<string, unknown>;
  } catch {
    // ignore
  }
  const payload: ProgressBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    targetBand: getTargetBand(),
    history: getHistory(),
    mistakes: getMistakes(),
    categoryStats,
    vocabSrs,
  };
  return JSON.stringify(payload, null, 2);
}

const VALID_PROGRESS_MODULES = new Set<ProgressModule>([
  'listening',
  'reading',
  'writing',
  'speaking',
]);
const VALID_ATTEMPT_MODES = new Set<AttemptRecord['mode']>(['training', 'mock']);
const VALID_MISTAKE_CATEGORIES = new Set<QuestionCategory>([
  'TFNG / YNNG',
  'Multiple Choice',
  'Gap-fill',
  'Matching',
]);
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeAttemptRecord(raw: unknown): AttemptRecord | null {
  if (!isPlainRecord(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim() || raw.id.length > 120) return null;
  if (typeof raw.module !== 'string' || !VALID_PROGRESS_MODULES.has(raw.module as ProgressModule)) {
    return null;
  }
  if (typeof raw.mode !== 'string' || !VALID_ATTEMPT_MODES.has(raw.mode as AttemptRecord['mode'])) {
    return null;
  }
  if (typeof raw.band !== 'number' || !Number.isFinite(raw.band) || raw.band < 0 || raw.band > 9) {
    return null;
  }
  if (typeof raw.timestamp !== 'number' || !Number.isFinite(raw.timestamp) || raw.timestamp <= 0) {
    return null;
  }
  if (typeof raw.label !== 'string') return null;

  const clean: AttemptRecord = {
    id: raw.id.trim(),
    module: raw.module as ProgressModule,
    mode: raw.mode as AttemptRecord['mode'],
    band: Math.round(raw.band * 2) / 2,
    timestamp: Math.floor(raw.timestamp),
    label: raw.label.slice(0, 200),
  };
  if (typeof raw.raw === 'number' && Number.isFinite(raw.raw) && raw.raw >= 0) {
    clean.raw = Math.floor(raw.raw);
  }
  if (typeof raw.total === 'number' && Number.isFinite(raw.total) && raw.total > 0) {
    clean.total = Math.floor(raw.total);
  }
  if (typeof raw.dedupeKey === 'string' && raw.dedupeKey.trim()) {
    clean.dedupeKey = raw.dedupeKey.trim().slice(0, 160);
  }
  if (raw.previousBand === null) {
    clean.previousBand = null;
  } else if (
    typeof raw.previousBand === 'number' &&
    Number.isFinite(raw.previousBand) &&
    raw.previousBand >= 0 &&
    raw.previousBand <= 9
  ) {
    clean.previousBand = Math.round(raw.previousBand * 2) / 2;
  }
  return clean;
}

function sanitizeMistakeRecord(raw: unknown): MistakeRecord | null {
  if (!isPlainRecord(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim() || raw.id.length > 160) return null;
  if (raw.module !== 'listening' && raw.module !== 'reading') return null;
  if (typeof raw.category !== 'string' || !VALID_MISTAKE_CATEGORIES.has(raw.category as QuestionCategory)) {
    return null;
  }
  if (
    typeof raw.questionNumber !== 'number' ||
    !Number.isInteger(raw.questionNumber) ||
    raw.questionNumber < 1 ||
    raw.questionNumber > 100
  ) {
    return null;
  }
  if (typeof raw.timestamp !== 'number' || !Number.isFinite(raw.timestamp) || raw.timestamp <= 0) {
    return null;
  }

  const rawUserAnswer = typeof raw.userAnswer === 'string' ? raw.userAnswer.slice(0, 200) : '';
  const isFlagged = Boolean(raw.flagged);
  if (isBlankAnswerValue(rawUserAnswer) && !isFlagged) {
    return null;
  }

  const clean: MistakeRecord = {
    id: raw.id.trim(),
    ...(typeof raw.attemptId === 'string' && raw.attemptId.trim()
      ? { attemptId: raw.attemptId.trim().slice(0, 120) }
      : {}),
    module: raw.module,
    category: raw.category as QuestionCategory,
    sourceLabel: typeof raw.sourceLabel === 'string' ? raw.sourceLabel.slice(0, 160) : 'IELTS Practice',
    questionNumber: raw.questionNumber,
    userAnswer: isBlankAnswerValue(rawUserAnswer) ? '' : rawUserAnswer.trim(),
    correctAnswer: typeof raw.correctAnswer === 'string' ? raw.correctAnswer.slice(0, 200) : '',
    ...(isFlagged ? { flagged: true } : {}),
    timestamp: Math.floor(raw.timestamp),
    resolved: Boolean(raw.resolved),
  };
  if (typeof raw.prompt === 'string' && raw.prompt.trim()) {
    clean.prompt = raw.prompt.slice(0, 500);
  }
  if (typeof raw.evidenceParagraph === 'string' && raw.evidenceParagraph.trim()) {
    clean.evidenceParagraph = raw.evidenceParagraph.slice(0, 80);
  }
  if (typeof raw.evidenceSnippet === 'string' && raw.evidenceSnippet.trim()) {
    clean.evidenceSnippet = raw.evidenceSnippet.slice(0, 500);
  }
  if (typeof raw.variantId === 'string' && raw.variantId.trim()) {
    clean.variantId = raw.variantId.slice(0, 80);
  }
  return clean;
}

export function importProgressBackup(rawText: string): {
  ok: boolean;
  importedAttempts: number;
  importedMistakes: number;
  error?: string;
} {
  try {
    if (typeof rawText !== 'string' || rawText.length > 2 * 1024 * 1024) {
      return { ok: false, importedAttempts: 0, importedMistakes: 0, error: 'Файл резервной копии слишком большой (макс. 2 МБ).' };
    }
    const parsedRaw: unknown = JSON.parse(rawText.trim());
    if (!isPlainRecord(parsedRaw) || parsedRaw.version !== 1) {
      return { ok: false, importedAttempts: 0, importedMistakes: 0, error: 'Неподдерживаемый формат файла резервной копии.' };
    }
    const parsed = parsedRaw as Partial<ProgressBackupPayload>;
    if (
      typeof parsed.targetBand === 'number' &&
      Number.isFinite(parsed.targetBand) &&
      parsed.targetBand >= 5 &&
      parsed.targetBand <= 9
    ) {
      setTargetBand(parsed.targetBand);
    }

    const existingHist = getHistory();
    const existingIds = new Set(existingHist.map((h) => h.id));
    const existingDedupe = new Set(existingHist.map((h) => h.dedupeKey).filter(Boolean));
    const incomingHist = Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_HISTORY * 2) : [];
    const addedHist: AttemptRecord[] = [];
    for (const item of incomingHist) {
      const clean = sanitizeAttemptRecord(item);
      if (!clean) continue;
      if (existingIds.has(clean.id)) continue;
      if (clean.dedupeKey && existingDedupe.has(clean.dedupeKey)) continue;
      existingIds.add(clean.id);
      if (clean.dedupeKey) existingDedupe.add(clean.dedupeKey);
      addedHist.push(clean);
    }
    const mergedHist = [...addedHist, ...existingHist]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(mergedHist));

    const existingMist = getMistakes();
    const existingMistIds = new Set(existingMist.map((m) => m.id));
    const incomingMist = Array.isArray(parsed.mistakes) ? parsed.mistakes.slice(0, MAX_MISTAKES * 2) : [];
    const addedMist: MistakeRecord[] = [];
    for (const item of incomingMist) {
      const clean = sanitizeMistakeRecord(item);
      if (!clean || existingMistIds.has(clean.id)) continue;
      existingMistIds.add(clean.id);
      addedMist.push(clean);
    }
    const mergedMist = [...addedMist, ...existingMist]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_MISTAKES);
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(mergedMist));

    if (isPlainRecord(parsed.categoryStats)) {
      const rawCur = localStorage.getItem(CATEGORY_STATS_KEY);
      const parsedCur: unknown = rawCur ? JSON.parse(rawCur) : {};
      const cur: Record<string, { wrong: number; total: number }> = isPlainRecord(parsedCur)
        ? (parsedCur as Record<string, { wrong: number; total: number }>)
        : {};
      for (const [cat, val] of Object.entries(parsed.categoryStats)) {
        if (FORBIDDEN_OBJECT_KEYS.has(cat) || !VALID_MISTAKE_CATEGORIES.has(cat as QuestionCategory)) {
          continue;
        }
        if (
          isPlainRecord(val) &&
          typeof val.wrong === 'number' &&
          Number.isFinite(val.wrong) &&
          val.wrong >= 0 &&
          typeof val.total === 'number' &&
          Number.isFinite(val.total) &&
          val.total >= 0
        ) {
          const safeTotal = Math.min(100_000, Math.floor(val.total));
          const safeWrong = Math.min(safeTotal, Math.floor(val.wrong));
          const prev = cur[cat];
          cur[cat] = prev
            ? { wrong: Math.max(prev.wrong, safeWrong), total: Math.max(prev.total, safeTotal) }
            : { wrong: safeWrong, total: safeTotal };
        }
      }
      localStorage.setItem(CATEGORY_STATS_KEY, JSON.stringify(cur));
    }

    if (isPlainRecord(parsed.vocabSrs)) {
      const rawSrs = localStorage.getItem(SRS_KEY);
      const parsedCurSrs: unknown = rawSrs ? JSON.parse(rawSrs) : {};
      const mergedSrs: Record<string, unknown> = Object.create(null);
      if (isPlainRecord(parsedCurSrs)) {
        for (const [k, v] of Object.entries(parsedCurSrs)) {
          if (!FORBIDDEN_OBJECT_KEYS.has(k)) mergedSrs[k] = v;
        }
      }
      let importedSrsCount = 0;
      for (const [k, v] of Object.entries(parsed.vocabSrs)) {
        if (importedSrsCount >= 300) break;
        if (FORBIDDEN_OBJECT_KEYS.has(k) || !/^[a-z]{2}-\d{1,4}$/.test(k) || !isPlainRecord(v)) {
          continue;
        }
        if (
          typeof v.intervalDays === 'number' &&
          Number.isFinite(v.intervalDays) &&
          v.intervalDays >= 0 &&
          v.intervalDays <= 3650 &&
          typeof v.ease === 'number' &&
          Number.isFinite(v.ease) &&
          v.ease >= 1 &&
          v.ease <= 5 &&
          typeof v.nextDueAt === 'number' &&
          Number.isFinite(v.nextDueAt) &&
          v.nextDueAt >= 0 &&
          typeof v.reps === 'number' &&
          Number.isFinite(v.reps) &&
          v.reps >= 0 &&
          v.reps <= 10_000
        ) {
          mergedSrs[k] = {
            intervalDays: Math.floor(v.intervalDays),
            ease: v.ease,
            nextDueAt: Math.floor(v.nextDueAt),
            reps: Math.floor(v.reps),
          };
          importedSrsCount += 1;
        }
      }
      localStorage.setItem(SRS_KEY, JSON.stringify(mergedSrs));
    }

    return {
      ok: true,
      importedAttempts: addedHist.length,
      importedMistakes: addedMist.length,
    };
  } catch {
    return {
      ok: false,
      importedAttempts: 0,
      importedMistakes: 0,
      error: 'Не удалось прочитать JSON. Убедитесь, что вставлен файл резервной копии easy9band.',
    };
  }
}

export function getMistakes(): MistakeRecord[] {
  try {
    const raw = localStorage.getItem(MISTAKES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Ignore legacy unflagged empty-blank entries so blank sheets never pollute the Mistake Book
    return (parsed as MistakeRecord[]).filter(
      (m) => m && (!isBlankAnswerValue(m.userAnswer) || Boolean(m.flagged)),
    );
  } catch {
    return [];
  }
}

export function getMistakesForAttempt(
  attempt: AttemptRecord,
  allMistakes: MistakeRecord[],
): MistakeRecord[] {
  if (attempt.module !== 'reading' && attempt.module !== 'listening') {
    return [];
  }
  const byAttemptId = allMistakes.filter((m) => m.attemptId === attempt.id);
  if (byAttemptId.length > 0) return byAttemptId;

  // Fallback for legacy attempts saved before attemptId existed: match module + close timestamp
  return allMistakes.filter(
    (m) =>
      !m.attemptId &&
      m.module === attempt.module &&
      Math.abs(m.timestamp - attempt.timestamp) <= 15_000,
  );
}

export function getMistakeCategoryStats(): CategoryStat[] {
  try {
    const raw = localStorage.getItem(CATEGORY_STATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, { wrong: number; total: number }>;
    return (Object.entries(parsed) as [QuestionCategory, { wrong: number; total: number }][])
      .filter(([, v]) => v && v.total > 0 && v.wrong > 0)
      .map(([category, v]) => ({ category, wrong: v.wrong, total: v.total }))
      .sort((a, b) => b.wrong / b.total - a.wrong / a.total);
  } catch {
    return [];
  }
}

export function getSkillSummary(): Record<
  ProgressModule,
  { latestBand: number | null; bestBand: number | null; count: number }
> {
  const history = getHistory();
  const result: Record<ProgressModule, { latestBand: number | null; bestBand: number | null; count: number }> = {
    writing: { latestBand: null, bestBand: null, count: 0 },
    reading: { latestBand: null, bestBand: null, count: 0 },
    listening: { latestBand: null, bestBand: null, count: 0 },
    speaking: { latestBand: null, bestBand: null, count: 0 },
  };

  for (const item of history) {
    const bucket = result[item.module];
    if (!bucket) continue;
    bucket.count += 1;
    if (bucket.latestBand === null) bucket.latestBand = item.band;
    if (bucket.bestBand === null || item.band > bucket.bestBand) {
      bucket.bestBand = item.band;
    }
  }
  return result;
}

export function getActiveAttempt(): ActiveAttemptSummary | null {
  try {
    const rawExam = localStorage.getItem('easy9band_examination_v1');
    if (rawExam) {
      const parsed = JSON.parse(rawExam) as {
        stage?: string;
        student?: { fullName?: string };
      };
      if (
        parsed.stage &&
        ['listening', 'pause_reading', 'reading', 'pause_writing', 'writing'].includes(parsed.stage)
      ) {
        const who = parsed.student?.fullName?.trim();
        return {
          module: 'examination',
          mode: 'examination',
          label: who ? `Examination · ${who}` : 'Examination в процессе',
        };
      }
    }

    const rawReading = localStorage.getItem('mock_reading_attempt');
    if (rawReading) {
      const parsed = JSON.parse(rawReading) as { endsAt?: number | null; submitted?: boolean; answers?: Record<string, string> };
      if (parsed.endsAt && !parsed.submitted) {
        const count = parsed.answers ? Object.values(parsed.answers).filter((v) => v?.trim()).length : 0;
        return {
          module: 'reading',
          mode: 'mock',
          label: `Mock Reading в процессе (${count}/40 ответов)`,
        };
      }
    }

    const rawWriting = localStorage.getItem('mock_writing_attempt');
    if (rawWriting) {
      const parsed = JSON.parse(rawWriting) as { endsAt?: number | null; submitted?: boolean };
      if (parsed.endsAt && !parsed.submitted) {
        return {
          module: 'writing',
          mode: 'mock',
          label: 'Mock Writing в процессе (Task 1 & Task 2)',
        };
      }
    }

    const rawListeningMeta = localStorage.getItem('easy9band_mock_listening_meta_v1');
    const rawListeningAns = localStorage.getItem('easy9band_mock_listening_answers_v1');
    if (rawListeningMeta) {
      const meta = JSON.parse(rawListeningMeta) as { started?: boolean; submitted?: boolean };
      if (meta.started && !meta.submitted) {
        const parsedAns = rawListeningAns
          ? (JSON.parse(rawListeningAns) as Record<string, string>)
          : {};
        const count = Object.values(parsedAns).filter((v) => v?.trim()).length;
        return {
          module: 'listening',
          mode: 'mock',
          label: `Mock Listening в процессе (${count}/40 ответов)`,
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function formatBandValue(band: number): string {
  return Number.isInteger(band) ? `${band}.0` : band.toFixed(1);
}
