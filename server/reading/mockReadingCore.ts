import { READING_VARIANTS } from '../../src/mock/reading/variants.js';
import type {
  MockReadingGradeItem,
  MockReadingGradeResult,
  Part,
  PublicMockReadingVariant,
  Question,
  ReadingVariant,
} from '../../src/mock/reading/types.js';
import { READING_BANDS, bandFromRaw } from '../../src/lib/scoring.js';
import { verifyDeveloperAuth } from '../schoolCore.js';

export interface DevReadingAnswerHint {
  answer: string;
  allAnswers: string[];
  evidenceParagraph?: string;
  evidenceSnippet?: string;
}

type CoreResult<T> = { status: number; body: T | { error: string } };

const MAX_ANSWER_LENGTH = 200;

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'that',
  'with',
  'this',
  'from',
  'were',
  'was',
  'are',
  'have',
  'has',
  'had',
  'not',
  'but',
  'their',
  'they',
  'which',
  'into',
  'more',
  'than',
  'most',
  'some',
  'such',
  'only',
  'when',
  'while',
  'both',
  'each',
  'other',
  'over',
  'about',
  'between',
  'through',
  'before',
  'after',
  'according',
  'passage',
  'writer',
  'author',
  'true',
  'false',
  'given',
]);

function toBand(raw: number): number {
  return bandFromRaw(raw, READING_BANDS);
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[“”″]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—−]/g, '-')
    .replace(/\s+/g, '')
    .trim();
}

function toPublicVariant(variant: ReadingVariant): PublicMockReadingVariant {
  return {
    id: variant.id,
    title: variant.title,
    durationMinutes: variant.durationMinutes,
    parts: variant.parts.map((part) => ({
      passage: {
        title: part.passage.title,
        intro: part.passage.intro,
        paragraphs: part.passage.paragraphs.map((p) => ({
          ...(p.label ? { label: p.label } : {}),
          text: p.text,
        })),
      },
      groups: part.groups.map((g) => ({
        title: g.title,
        instruction: g.instruction,
        ...(g.box ? { box: [...g.box] } : {}),
        input: g.input,
        ...(g.options ? { options: g.options.map((o) => ({ ...o })) } : {}),
        ...(g.mcqOptions
          ? {
              mcqOptions: Object.fromEntries(
                Object.entries(g.mcqOptions).map(([k, opts]) => [k, opts.map((o) => ({ ...o }))]),
              ),
            }
          : {}),
        questions: g.questions.map((q) => ({ n: q.n, text: q.text })),
      })),
    })),
  };
}

function extractTokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9-]{3,}/g) ?? []).filter((w) => !STOP_WORDS.has(w));
}

export function findEvidenceForQuestion(
  part: Part,
  q: Question,
): { evidenceParagraph?: string; evidenceSnippet?: string } {
  const paragraphs = part.passage.paragraphs;
  if (paragraphs.length === 0) return {};

  const primaryAnswer = q.answer[0] ?? '';

  // If answer is a paragraph label (e.g. A..H), return that paragraph directly
  if (/^[A-H]$/.test(primaryAnswer.trim())) {
    const matched = paragraphs.find((p) => p.label?.trim().toUpperCase() === primaryAnswer.trim());
    if (matched) {
      const firstSentence = matched.text.split(/(?<=[.!?])\s+/)[0] ?? matched.text.slice(0, 180);
      return {
        evidenceParagraph: matched.label ? `Абзац ${matched.label}` : undefined,
        evidenceSnippet: firstSentence,
      };
    }
  }

  const promptTokens = extractTokens(q.text);
  const answerTokens =
    /^(TRUE|FALSE|NOT GIVEN|YES|NO|[A-Z])$/i.test(primaryAnswer.trim())
      ? []
      : extractTokens(primaryAnswer);

  let bestIdx = 0;
  let bestScore = -1;

  paragraphs.forEach((p, idx) => {
    const lower = p.text.toLowerCase();
    let score = 0;
    if (primaryAnswer.length >= 3 && !/^(TRUE|FALSE|NOT GIVEN|YES|NO|[A-Z])$/i.test(primaryAnswer)) {
      if (lower.includes(primaryAnswer.toLowerCase())) score += 8;
    }
    for (const tok of answerTokens) {
      if (lower.includes(tok)) score += 4;
    }
    for (const tok of promptTokens) {
      if (lower.includes(tok)) score += 1.5;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  if (bestScore <= 0) return {};

  const targetPara = paragraphs[bestIdx];
  const sentences = targetPara.text.split(/(?<=[.!?])\s+/).filter(Boolean);
  let bestSentence = sentences[0] ?? targetPara.text.slice(0, 180);
  let bestSentenceScore = -1;

  for (const s of sentences) {
    const lower = s.toLowerCase();
    let score = 0;
    if (primaryAnswer.length >= 3 && !/^(TRUE|FALSE|NOT GIVEN|YES|NO|[A-Z])$/i.test(primaryAnswer)) {
      if (lower.includes(primaryAnswer.toLowerCase())) score += 8;
    }
    for (const tok of answerTokens) {
      if (lower.includes(tok)) score += 4;
    }
    for (const tok of promptTokens) {
      if (lower.includes(tok)) score += 1.5;
    }
    if (score > bestSentenceScore) {
      bestSentenceScore = score;
      bestSentence = s;
    }
  }

  return {
    evidenceParagraph: targetPara.label ? `Абзац ${targetPara.label}` : `Абзац ${bestIdx + 1}`,
    evidenceSnippet: bestSentence.length > 220 ? `${bestSentence.slice(0, 217)}…` : bestSentence,
  };
}

function buildDevAnswers(variant: ReadingVariant): Record<number, DevReadingAnswerHint> {
  const map: Record<number, DevReadingAnswerHint> = {};
  for (const part of variant.parts) {
    for (const group of part.groups) {
      for (const q of group.questions) {
        const evidence = findEvidenceForQuestion(part, q);
        map[q.n] = {
          answer: q.answer[0] ?? '',
          allAnswers: [...q.answer],
          ...evidence,
        };
      }
    }
  }
  return map;
}

export function startMockReading(
  excludeId?: string | null,
  variantId?: string | null,
  seenIds?: string[],
  authHeader?: string | null,
  partIndex?: number | null,
): CoreResult<{
  variant: PublicMockReadingVariant;
  devAnswers?: Record<number, DevReadingAnswerHint>;
}> {
  if (READING_VARIANTS.length === 0) {
    return { status: 500, body: { error: 'Варианты Mock Reading не найдены.' } };
  }

  const isDeveloper = verifyDeveloperAuth(authHeader);
  const validPartIdx =
    typeof partIndex === 'number' && Number.isInteger(partIndex) && partIndex >= 0 && partIndex <= 2
      ? partIndex
      : null;

  const slicePublic = (v: ReadingVariant): PublicMockReadingVariant => {
    const pub = toPublicVariant(v);
    if (validPartIdx === null) return pub;
    const chosen = pub.parts[validPartIdx] ?? pub.parts[0];
    return {
      ...pub,
      title: `${pub.title} · Part ${validPartIdx + 1}`,
      durationMinutes: 20,
      parts: [chosen],
    };
  };

  const sliceDev = (v: ReadingVariant): Record<number, DevReadingAnswerHint> => {
    if (validPartIdx === null) return buildDevAnswers(v);
    const chosen = v.parts[validPartIdx] ?? v.parts[0];
    return buildDevAnswers({ ...v, parts: [chosen] });
  };

  if (variantId) {
    const requested = READING_VARIANTS.find((v) => v.id === variantId);
    if (requested) {
      return {
        status: 200,
        body: {
          variant: slicePublic(requested),
          ...(isDeveloper ? { devAnswers: sliceDev(requested) } : {}),
        },
      };
    }
  }

  const seenSet = new Set(seenIds ?? []);
  const unseen = READING_VARIANTS.filter((v) => !seenSet.has(v.id) && v.id !== excludeId);
  const nonExcluded = READING_VARIANTS.filter((v) => v.id !== excludeId);
  const pool = unseen.length > 0 ? unseen : nonExcluded.length > 0 ? nonExcluded : READING_VARIANTS;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  return {
    status: 200,
    body: {
      variant: slicePublic(picked),
      ...(isDeveloper ? { devAnswers: sliceDev(picked) } : {}),
    },
  };
}

export function submitMockReading(body: unknown): CoreResult<MockReadingGradeResult> {
  if (typeof body !== 'object' || body === null) {
    return { status: 400, body: { error: 'Некорректный запрос.' } };
  }

  const { variantId, answers, partIndex } = body as {
    variantId?: unknown;
    answers?: unknown;
    partIndex?: unknown;
  };
  if (
    typeof variantId !== 'string' ||
    typeof answers !== 'object' ||
    answers === null ||
    Array.isArray(answers)
  ) {
    return { status: 400, body: { error: 'Некорректный запрос.' } };
  }

  const variant = READING_VARIANTS.find((v) => v.id === variantId);
  if (!variant) {
    return { status: 404, body: { error: 'Вариант Mock Reading не найден.' } };
  }

  const validPartIdx =
    typeof partIndex === 'number' && Number.isInteger(partIndex) && partIndex >= 0 && partIndex <= 2
      ? partIndex
      : null;

  const cleanAnswers: Record<number, string> = {};
  for (const [k, v] of Object.entries(answers)) {
    const num = Number(k);
    if (Number.isInteger(num) && typeof v === 'string') {
      cleanAnswers[num] = v.slice(0, MAX_ANSWER_LENGTH);
    }
  }

  const targetParts = validPartIdx !== null ? [variant.parts[validPartIdx] ?? variant.parts[0]] : variant.parts;

  const perQuestion: MockReadingGradeItem[] = [];
  targetParts.forEach((part, idx) => {
    part.groups.forEach((g) => {
      g.questions.forEach((q) => {
        const userAnswer = (cleanAnswers[q.n] ?? '').trim();
        const correct = !!userAnswer && q.answer.some((expected) => norm(expected) === norm(userAnswer));
        const evidence = findEvidenceForQuestion(part, q);
        perQuestion.push({
          n: q.n,
          userAnswer,
          correctAnswer: q.answer[0] ?? '',
          correct,
          partIndex: idx,
          ...evidence,
        });
      });
    });
  });

  const score = perQuestion.filter((item) => item.correct).length;
  const total = perQuestion.length;
  const scaledRaw = total > 0 && total < 40 ? Math.round((score / total) * 40) : score;
  return {
    status: 200,
    body: {
      variantId: variant.id,
      title: validPartIdx !== null ? `${variant.title} · Part ${validPartIdx + 1}` : variant.title,
      score,
      total,
      band: toBand(scaledRaw),
      perQuestion,
    },
  };
}
