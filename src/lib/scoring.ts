import type { Question, QuestionGroup } from '../data/testTypes.js';

/** Приводит ответ к виду без регистра, диакритики, пробелов и знаков: "café" -> "cafe", "6.30 pm" -> "630pm" */
export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function isCorrect(group: QuestionGroup, question: Question, given: string | undefined): boolean {
  if (!given || !question.answer) return false;

  if (group.type === 'gap') {
    const normalizedGiven = normalizeAnswer(given);
    if (!normalizedGiven) return false;
    const stripZeroDecimals = (s: string) => s.replace(/^([£$€]?\s*\d+)\.00$/, '$1');
    const cleanGivenNum = normalizeAnswer(stripZeroDecimals(given.trim()));
    return [question.answer, ...(question.accept ?? [])].some((a) => {
      const normA = normalizeAnswer(a);
      return normA === normalizedGiven || normA === cleanGivenNum;
    });
  }

  return given.trim().toUpperCase() === question.answer.trim().toUpperCase();
}

type BandTable = ReadonlyArray<readonly [minRaw: number, band: number]>;

/** Academic Reading, 40 вопросов (ориентировочная таблица) */
export const READING_BANDS: BandTable = [
  [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5],
  [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5],
];

/** Listening, 40 вопросов (ориентировочная таблица) */
export const LISTENING_BANDS: BandTable = [
  [39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5],
  [16, 5], [13, 4.5], [11, 4], [8, 3.5], [6, 3], [4, 2.5],
];

export function bandFromRaw(raw: number, table: BandTable): number {
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  for (const [minRaw, band] of table) {
    if (raw >= minRaw) return band;
  }
  return raw >= 2 ? 2 : raw >= 1 ? 1 : 0;
}

/** Округление среднего балла IELTS до ближайших 0.5 (.25 -> .5, .75 -> +1.0) с защитой от NaN/-0 */
export function roundToHalfBand(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = Math.max(0, Math.min(9, value));
  const rounded = Math.round(clamped * 2 + 1e-9) / 2;
  return rounded === 0 ? 0 : rounded;
}

/** Официальное округление IELTS Speaking/Writing критериев вниз до 0.5 (.25 -> .0, .75 -> .5) */
export function floorToHalfBand(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = Math.max(0, Math.min(9, value));
  const floored = Math.floor(clamped * 2 + 1e-9) / 2;
  return floored === 0 ? 0 : floored;
}

export function examOverallBand(listening: number, reading: number, writing: number): number {
  if (!Number.isFinite(listening) || !Number.isFinite(reading) || !Number.isFinite(writing)) {
    return 0;
  }
  return roundToHalfBand((listening + reading + writing) / 3);
}
