import { LISTENING_SECTIONS, LISTENING_VIDEO_ID } from '../../src/data/listening.js';
import type { ListeningSection, Question, QuestionGroup } from '../../src/data/testTypes.js';
import { LISTENING_BANDS, bandFromRaw, isCorrect } from '../../src/lib/scoring.js';

type CoreResult<T> = { status: number; body: T | { error: string } };

const MAX_ANSWER_LENGTH = 200;
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export interface PublicListeningQuestion {
  n: number;
  text: string;
  options?: string[];
}

export interface PublicListeningGroup {
  instruction: string;
  type: QuestionGroup['type'];
  choices?: { key: string; label: string }[];
  questions: PublicListeningQuestion[];
}

export interface PublicListeningSection {
  id: string;
  title: string;
  context: string;
  images?: ListeningSection['images'];
  groups: PublicListeningGroup[];
}

export interface ListeningGradeItem {
  n: number;
  sectionIndex: number;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  correctLabel: string;
  correct: boolean;
}

export interface ListeningGradeResult {
  raw: number;
  total: number;
  band: number;
  perSection: { id: string; title: string; raw: number; total: number }[];
  perQuestion: ListeningGradeItem[];
}

function correctAnswerLabel(group: QuestionGroup, question: Question): string {
  const ans = question.answer ?? '';
  if (group.type === 'mcq' && question.options) {
    const index = LETTERS.indexOf(ans);
    return index >= 0 ? `${ans}. ${question.options[index]}` : ans;
  }
  if (group.type === 'match') {
    const choice = group.choices?.find((c) => c.key === ans);
    return choice ? `${choice.key} — ${choice.label}` : ans;
  }
  return ans;
}

export function startListening(): CoreResult<{
  videoId: string;
  sections: PublicListeningSection[];
}> {
  const sections: PublicListeningSection[] = LISTENING_SECTIONS.map((s) => ({
    id: s.id,
    title: s.title,
    context: s.context,
    ...(s.images ? { images: s.images.map((img) => ({ ...img })) } : {}),
    groups: s.groups.map((g) => ({
      instruction: g.instruction,
      type: g.type,
      ...(g.choices ? { choices: g.choices.map((c) => ({ ...c })) } : {}),
      questions: g.questions.map((q) => ({
        n: q.n,
        text: q.text,
        ...(q.options ? { options: [...q.options] } : {}),
      })),
    })),
  }));

  return {
    status: 200,
    body: {
      videoId: LISTENING_VIDEO_ID,
      sections,
    },
  };
}

export function submitListening(body: unknown): CoreResult<ListeningGradeResult> {
  if (typeof body !== 'object' || body === null) {
    return { status: 400, body: { error: 'Некорректный запрос.' } };
  }
  const { answers } = body as { answers?: unknown };
  if (typeof answers !== 'object' || answers === null || Array.isArray(answers)) {
    return { status: 400, body: { error: 'Некорректный формат ответов.' } };
  }

  const cleanAnswers: Record<number, string> = {};
  for (const [k, v] of Object.entries(answers)) {
    const n = Number(k);
    if (Number.isInteger(n) && typeof v === 'string') {
      cleanAnswers[n] = v.slice(0, MAX_ANSWER_LENGTH);
    }
  }

  const perQuestion: ListeningGradeItem[] = [];
  const perSection = LISTENING_SECTIONS.map((section, sectionIndex) => {
    let raw = 0;
    let total = 0;
    for (const group of section.groups) {
      for (const question of group.questions) {
        total += 1;
        const userAnswer = (cleanAnswers[question.n] ?? '').trim();
        const ok = isCorrect(group, question, userAnswer);
        if (ok) raw += 1;
        perQuestion.push({
          n: question.n,
          sectionIndex,
          prompt: question.text,
          userAnswer,
          correctAnswer: question.answer ?? '',
          correctLabel: correctAnswerLabel(group, question),
          correct: ok,
        });
      }
    }
    return {
      id: section.id,
      title: section.title,
      raw,
      total,
    };
  });

  const raw = perSection.reduce((sum, s) => sum + s.raw, 0);
  const total = perSection.reduce((sum, s) => sum + s.total, 0);

  return {
    status: 200,
    body: {
      raw,
      total,
      band: bandFromRaw(raw, LISTENING_BANDS),
      perSection,
      perQuestion,
    },
  };
}
