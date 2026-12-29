export interface Option {
  value: string;
  label: string;
}

export interface Question {
  n: number;
  text: string;
  /** Допустимые варианты правильного ответа (регистр и пробелы не важны) */
  answer: string[];
}

export type InputKind = 'tfng' | 'letter' | 'mcq' | 'text';

export interface Group {
  title: string;
  instruction: string;
  /** Список вариантов над вопросами (например, окончания предложений A–G) */
  box?: string[];
  input: InputKind;
  /** Для tfng / letter / mcq. Для mcq у каждого вопроса свои варианты в mcqOptions */
  options?: Option[];
  mcqOptions?: Record<number, Option[]>;
  questions: Question[];
}

export interface Passage {
  title: string;
  intro?: string;
  paragraphs: { label?: string; text: string }[];
}

export interface Part {
  passage: Passage;
  groups: Group[];
}

export interface ReadingVariant {
  id: string;
  title: string;
  durationMinutes: number;
  parts: Part[];
}

export interface PublicMockQuestion {
  n: number;
  text: string;
}

export interface PublicMockGroup {
  title: string;
  instruction: string;
  box?: string[];
  input: InputKind;
  options?: Option[];
  mcqOptions?: Record<number, Option[]>;
  questions: PublicMockQuestion[];
}

export interface PublicMockPart {
  passage: Passage;
  groups: PublicMockGroup[];
}

export interface PublicMockReadingVariant {
  id: string;
  title: string;
  durationMinutes: number;
  parts: PublicMockPart[];
}

export interface MockReadingGradeItem {
  n: number;
  userAnswer: string;
  correctAnswer: string;
  correct: boolean;
  partIndex: number;
  input?: InputKind;
  prompt?: string;
  evidenceParagraph?: string;
  evidenceSnippet?: string;
}

export const READING_VARIANT_IDS = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6'] as const;

export interface MockReadingGradeResult {
  variantId: string;
  title: string;
  score: number;
  total: number;
  band: number;
  perQuestion: MockReadingGradeItem[];
}
