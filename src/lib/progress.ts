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
const MAX_MISTAKES = 80;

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

export function recordAttempt(entry: Omit<AttemptRecord, 'id' | 'timestamp' | 'previousBand'>): void {
  try {
    const existing = getHistory();
    if (entry.dedupeKey && existing.some((item) => item.dedupeKey === entry.dedupeKey)) {
      return;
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
  } catch {
    // ignore storage errors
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
  if (typeof latest.previousBand === 'number' && Math.abs(latest.band - currentBand) < 0.01) {
    return latest.previousBand;
  }
  if (latest.previousBand === null && Math.abs(latest.band - currentBand) < 0.01) {
    return null;
  }
  return latest.band;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(MISTAKES_KEY);
    localStorage.removeItem(CATEGORY_STATS_KEY);
  } catch {
    // ignore
  }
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
    prompt?: string;
    evidenceParagraph?: string;
    evidenceSnippet?: string;
    variantId?: string;
  }[],
): void {
  try {
    const rawStats = localStorage.getItem(CATEGORY_STATS_KEY);
    const statsMap: Record<string, { wrong: number; total: number }> = rawStats
      ? (JSON.parse(rawStats) as Record<string, { wrong: number; total: number }>)
      : {};

    const newMistakes: MistakeRecord[] = [];
    const now = Date.now();

    for (const o of outcomes) {
      const bucket = statsMap[o.category] ?? { wrong: 0, total: 0 };
      bucket.total += 1;
      if (!o.correct) {
        bucket.wrong += 1;
        newMistakes.push({
          id: `${now}-${module}-${o.questionNumber}-${Math.random().toString(36).slice(2, 6)}`,
          module,
          category: o.category,
          questionNumber: o.questionNumber,
          userAnswer: o.userAnswer || '—',
          correctAnswer: o.correctAnswer,
          sourceLabel,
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

export function importProgressBackup(rawText: string): {
  ok: boolean;
  importedAttempts: number;
  importedMistakes: number;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText.trim()) as Partial<ProgressBackupPayload>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return { ok: false, importedAttempts: 0, importedMistakes: 0, error: 'Неподдерживаемый формат файла резервной копии.' };
    }
    if (typeof parsed.targetBand === 'number' && parsed.targetBand >= 5 && parsed.targetBand <= 9) {
      setTargetBand(parsed.targetBand);
    }

    const existingHist = getHistory();
    const existingIds = new Set(existingHist.map((h) => h.id));
    const existingDedupe = new Set(existingHist.map((h) => h.dedupeKey).filter(Boolean));
    const incomingHist = Array.isArray(parsed.history) ? parsed.history : [];
    const addedHist = incomingHist.filter(
      (h) =>
        h &&
        typeof h.id === 'string' &&
        typeof h.band === 'number' &&
        !existingIds.has(h.id) &&
        (!h.dedupeKey || !existingDedupe.has(h.dedupeKey)),
    );
    const mergedHist = [...addedHist, ...existingHist]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(mergedHist));

    const existingMist = getMistakes();
    const existingMistIds = new Set(existingMist.map((m) => m.id));
    const incomingMist = Array.isArray(parsed.mistakes) ? parsed.mistakes : [];
    const addedMist = incomingMist.filter(
      (m) => m && typeof m.id === 'string' && !existingMistIds.has(m.id),
    );
    const mergedMist = [...addedMist, ...existingMist]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_MISTAKES);
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(mergedMist));

    if (parsed.categoryStats && typeof parsed.categoryStats === 'object') {
      const rawCur = localStorage.getItem(CATEGORY_STATS_KEY);
      const cur: Record<string, { wrong: number; total: number }> = rawCur
        ? (JSON.parse(rawCur) as Record<string, { wrong: number; total: number }>)
        : {};
      for (const [cat, val] of Object.entries(parsed.categoryStats)) {
        if (val && typeof val.wrong === 'number' && typeof val.total === 'number') {
          const prev = cur[cat];
          cur[cat] = prev
            ? { wrong: Math.max(prev.wrong, val.wrong), total: Math.max(prev.total, val.total) }
            : { wrong: val.wrong, total: val.total };
        }
      }
      localStorage.setItem(CATEGORY_STATS_KEY, JSON.stringify(cur));
    }

    if (parsed.vocabSrs && typeof parsed.vocabSrs === 'object') {
      const rawSrs = localStorage.getItem(SRS_KEY);
      const curSrs: Record<string, unknown> = rawSrs ? (JSON.parse(rawSrs) as Record<string, unknown>) : {};
      localStorage.setItem(SRS_KEY, JSON.stringify({ ...curSrs, ...parsed.vocabSrs }));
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
    return Array.isArray(parsed) ? (parsed as MistakeRecord[]) : [];
  } catch {
    return [];
  }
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
