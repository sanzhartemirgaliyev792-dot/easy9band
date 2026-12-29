import { READING_VARIANTS } from '../../src/mock/reading/variants.js';
import type {
  Group,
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
    .replace(/[–—−-]/g, ' ')
    .replace(/^[\s.,;:!?'"()]+|[\s.,;:!?'"()]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normCompact(s: string): string {
  return norm(s).replace(/[^a-z0-9/%]/g, '');
}

function isReadingAnswerMatch(expected: string, given: string): boolean {
  const nExp = norm(expected);
  const nGiv = norm(given);
  if (!nExp || !nGiv) return false;
  if (nExp === nGiv) return true;
  // Also allow space/hyphen/punctuation differences like "10mm" vs "10 mm", "notgiven" vs "NOT GIVEN"
  const cExp = normCompact(expected);
  const cGiv = normCompact(given);
  return cExp.length > 0 && cExp === cGiv;
}

const ABBREV_PLACEHOLDER = '__DOT__';
const ABBREV_RE = /\b(Dr|Mr|Mrs|Ms|Prof|St|Jr|Sr|vs|etc|No|Fig|Vol|approx|e\.g|i\.e|a\.m|p\.m|U\.S|U\.K)\./gi;

export function splitSentencesSafe(text: string): string[] {
  const masked = text.replace(ABBREV_RE, (m) => m.slice(0, -1) + ABBREV_PLACEHOLDER);
  return masked
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replaceAll(ABBREV_PLACEHOLDER, '.').trim())
    .filter(Boolean);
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
  group?: Group,
): { evidenceParagraph?: string; evidenceSnippet?: string } {
  const paragraphs = part.passage.paragraphs;
  if (paragraphs.length === 0) return {};

  const primaryAnswer = (q.answer[0] ?? '').trim();

  // Only treat single-letter answer A-H as a paragraph label when the group is genuinely paragraph/section matching
  const isParagraphMatchingGroup = group
    ? group.input === 'letter' &&
      !group.box &&
      /\b(paragraph|section)s?\b/i.test(group.instruction)
    : false;

  if (isParagraphMatchingGroup && /^[A-H]$/i.test(primaryAnswer)) {
    const matched = paragraphs.find(
      (p) => p.label?.trim().toUpperCase() === primaryAnswer.toUpperCase(),
    );
    if (matched) {
      const promptTokensForPara = extractTokens(q.text);
      const sentences = splitSentencesSafe(matched.text);
      let bestSent = sentences[0] ?? matched.text.slice(0, 180);
      let bestSentScore = -1;
      for (const s of sentences) {
        const lower = s.toLowerCase();
        let sc = 0;
        for (const tok of promptTokensForPara) {
          if (lower.includes(tok)) sc += 2;
        }
        if (sc > bestSentScore) {
          bestSentScore = sc;
          bestSent = s;
        }
      }
      return {
        evidenceParagraph: matched.label ? `Абзац ${matched.label}` : undefined,
        evidenceSnippet: bestSent.length > 220 ? `${bestSent.slice(0, 217)}…` : bestSent,
      };
    }
  }

  // Extract extra semantic tokens from correct MCQ option or box ending (e.g. "B  health, social harmony...")
  let extraAnswerText = '';
  if (group?.input === 'mcq' && group.mcqOptions?.[q.n]) {
    const opt = group.mcqOptions[q.n].find(
      (o) => o.value.toUpperCase() === primaryAnswer.toUpperCase(),
    );
    if (opt) extraAnswerText = opt.label;
  } else if (group?.input === 'letter' && group.box && /^[A-Z]$/i.test(primaryAnswer)) {
    const boxLine = group.box.find((line) =>
      new RegExp(`^${primaryAnswer}\\b`, 'i').test(line.trim()),
    );
    if (boxLine) extraAnswerText = boxLine.replace(/^[A-Z]\s+/i, '');
  }

  // Check if the question explicitly references paragraph(s) ("According to Paragraph G...", "in Paragraphs E and F")
  const explicitParaLabels = new Set<string>();
  const pluralParaMatch = q.text.match(
    /\b(?:Paragraphs?|Sections?)\s+([A-H])(?:\s*(?:and|&|,)\s*([A-H]))?\b/i,
  );
  if (pluralParaMatch) {
    if (pluralParaMatch[1]) explicitParaLabels.add(pluralParaMatch[1].toUpperCase());
    if (pluralParaMatch[2]) explicitParaLabels.add(pluralParaMatch[2].toUpperCase());
  }

  const promptTokens = extractTokens(q.text);
  const answerTokens =
    /^(TRUE|FALSE|NOT GIVEN|YES|NO|[A-Z])$/i.test(primaryAnswer)
      ? extractTokens(extraAnswerText)
      : extractTokens(primaryAnswer);

  let bestIdx = 0;
  let bestScore = -1;

  paragraphs.forEach((p, idx) => {
    const lower = p.text.toLowerCase();
    let score = 0;
    if (explicitParaLabels.size > 0 && p.label && explicitParaLabels.has(p.label.trim().toUpperCase())) {
      score += 50;
    }
    if (primaryAnswer.length >= 3 && !/^(TRUE|FALSE|NOT GIVEN|YES|NO|[A-Z])$/i.test(primaryAnswer)) {
      if (lower.includes(primaryAnswer.toLowerCase())) score += 8;
    }
    for (const tok of answerTokens) {
      if (lower.includes(tok)) score += 3.5;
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
  const sentences = splitSentencesSafe(targetPara.text);
  let bestSentence = sentences[0] ?? targetPara.text.slice(0, 180);
  let bestSentenceScore = -1;

  for (const s of sentences) {
    const lower = s.toLowerCase();
    let score = 0;
    if (primaryAnswer.length >= 3 && !/^(TRUE|FALSE|NOT GIVEN|YES|NO|[A-Z])$/i.test(primaryAnswer)) {
      if (lower.includes(primaryAnswer.toLowerCase())) score += 8;
    }
    for (const tok of answerTokens) {
      if (lower.includes(tok)) score += 3.5;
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
        const evidence = findEvidenceForQuestion(part, q, group);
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
  for (const [k, v] of Object.entries(answers).slice(0, 100)) {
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
        const correct = !!userAnswer && q.answer.some((expected) => isReadingAnswerMatch(expected, userAnswer));
        const evidence = findEvidenceForQuestion(part, q, g);
        perQuestion.push({
          n: q.n,
          userAnswer,
          correctAnswer: q.answer[0] ?? '',
          correct,
          partIndex: idx,
          input: g.input,
          prompt: q.text,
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
