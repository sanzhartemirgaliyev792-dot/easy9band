export const EXAM_STORAGE_KEY = 'easy9band_examination_v1';

const ACTIVE_EXAM_STAGES = new Set([
  'listening',
  'pause_reading',
  'reading',
  'pause_writing',
  'writing',
]);

/**
 * Lightweight check that avoids statically importing ExaminationScreen (and its
 * Reading/Writing/Listening children) into the root App bundle.
 */
export function hasActiveExamination(): boolean {
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { stage?: string };
    return Boolean(parsed?.stage && ACTIVE_EXAM_STAGES.has(parsed.stage));
  } catch {
    return false;
  }
}
