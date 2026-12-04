export type ProgressModule = 'writing' | 'reading' | 'listening';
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

const TARGET_KEY = 'easy9band_target_band_v1';
const HISTORY_KEY = 'easy9band_progress_history_v1';
const MAX_HISTORY = 40;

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
  } catch {
    // ignore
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

    const draft2 = localStorage.getItem('ielts_essay_draft_task2') ?? '';
    const draft1 = localStorage.getItem('ielts_essay_draft_task1') ?? '';
    if (draft2.trim().length > 20 || draft1.trim().length > 20) {
      const words = (draft2.trim().length > 20 ? draft2 : draft1).trim().split(/\s+/).length;
      return {
        module: 'writing',
        mode: 'training',
        label: `Черновик Writing (${words} слов)`,
      };
    }

    const rawListening = localStorage.getItem('easy9band_listening_answers_v2');
    if (rawListening) {
      const parsed = JSON.parse(rawListening) as Record<string, string>;
      const count = Object.values(parsed).filter((v) => v?.trim()).length;
      if (count > 0) {
        return {
          module: 'listening',
          mode: 'training',
          label: `Listening в процессе (${count}/40 ответов)`,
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
