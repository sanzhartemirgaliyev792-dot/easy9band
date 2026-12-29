import fs from 'node:fs';
import path from 'node:path';
import { LISTENING_SECTIONS, LISTENING_VIDEO_ID } from '../../src/data/listening.js';
import { MOCK_LISTENING_VARIANTS } from '../../src/data/mockListening.js';
import type { ListeningSection, Question, QuestionGroup } from '../../src/data/testTypes.js';
import { LISTENING_BANDS, bandFromRaw, isCorrect } from '../../src/lib/scoring.js';
import { splitSentencesSafe } from '../reading/mockReadingCore.js';
import { verifyDeveloperAuth } from '../schoolCore.js';
import { LISTENING_AUDIO_BLUEPRINTS, type ListeningVariantId } from './mockListeningScripts.js';

type CoreResult<T> = { status: number; body: T | { error: string } };

const MAX_ANSWER_LENGTH = 200;
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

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

export interface ListeningTranscriptLine {
  speaker: string;
  text: string;
  matchedQuestions: number[];
}

export interface ListeningTranscriptPart {
  part: string;
  lines: ListeningTranscriptLine[];
}

export interface ListeningGradeResult {
  variantId?: string;
  raw: number;
  total: number;
  band: number;
  perSection: { id: string; title: string; raw: number; total: number }[];
  perQuestion: ListeningGradeItem[];
  transcript?: ListeningTranscriptPart[];
}

export interface DevListeningAnswerHint {
  answer: string;
  label: string;
}

export function formatListeningAnswerLabel(group: QuestionGroup, question: Question): string {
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

function hasStaticAudioFile(audioSrc: string): boolean {
  const cleanRel = audioSrc.replace(/^\/+/, '');
  if (!cleanRel) return false;
  const fullPath = path.resolve(process.cwd(), 'public', cleanRel);
  try {
    const stat = fs.statSync(fullPath);
    return stat.isFile() && stat.size > 1024;
  } catch {
    return false;
  }
}

function resolveMockVariant(variantId?: string | null, excludeId?: string | null) {
  if (variantId) {
    const exact = MOCK_LISTENING_VARIANTS.find((v) => v.id === variantId);
    if (exact) return exact;
  }
  const pool = excludeId
    ? MOCK_LISTENING_VARIANTS.filter((v) => v.id !== excludeId)
    : MOCK_LISTENING_VARIANTS;
  const candidates = pool.length > 0 ? pool : MOCK_LISTENING_VARIANTS;
  const readyCandidates = candidates.filter((v) => hasStaticAudioFile(v.audioSrc));
  const pickFrom = readyCandidates.length > 0 ? readyCandidates : candidates;
  const idx = Math.floor(Math.random() * pickFrom.length);
  return pickFrom[idx];
}

export function startListening(
  mode?: string | null,
  variantId?: string | null,
  excludeId?: string | null,
  authHeader?: string | null,
): CoreResult<{
  variantId?: string;
  variantTitle?: string;
  videoId: string;
  audioSrc?: string;
  sections: PublicListeningSection[];
  devAnswers?: Record<number, DevListeningAnswerHint>;
}> {
  const isMock = mode === 'mock';
  const mockVariant = isMock ? resolveMockVariant(variantId, excludeId) : null;
  const sourceSections = mockVariant ? mockVariant.sections : LISTENING_SECTIONS;
  const sections: PublicListeningSection[] = sourceSections.map((s) => ({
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

  const isDeveloper = verifyDeveloperAuth(authHeader);
  let devAnswers: Record<number, DevListeningAnswerHint> | undefined;
  if (isDeveloper) {
    devAnswers = {};
    for (const s of sourceSections) {
      for (const g of s.groups) {
        for (const q of g.questions) {
          devAnswers[q.n] = {
            answer: q.answer ?? '',
            label: formatListeningAnswerLabel(g, q),
          };
        }
      }
    }
  }

  return {
    status: 200,
    body: {
      ...(mockVariant ? { variantId: mockVariant.id, variantTitle: mockVariant.title } : {}),
      videoId: isMock ? '' : LISTENING_VIDEO_ID,
      ...(mockVariant ? { audioSrc: mockVariant.audioSrc } : {}),
      sections,
      ...(devAnswers ? { devAnswers } : {}),
    },
  };
}

export function submitListening(body: unknown): CoreResult<ListeningGradeResult> {
  if (typeof body !== 'object' || body === null) {
    return { status: 400, body: { error: 'Некорректный запрос.' } };
  }
  const { answers, mode, variantId } = body as {
    answers?: unknown;
    mode?: unknown;
    variantId?: unknown;
  };
  if (typeof answers !== 'object' || answers === null || Array.isArray(answers)) {
    return { status: 400, body: { error: 'Некорректный формат ответов.' } };
  }

  const isMock = mode === 'mock';
  let mockVariant: (typeof MOCK_LISTENING_VARIANTS)[number] | null = null;
  if (isMock) {
    if (typeof variantId !== 'string' || !variantId.trim()) {
      return { status: 400, body: { error: 'Не указан вариант Mock Listening (variantId).' } };
    }
    const exact = MOCK_LISTENING_VARIANTS.find((v) => v.id === variantId.trim());
    if (!exact) {
      return { status: 404, body: { error: `Вариант Mock Listening «${variantId}» не найден.` } };
    }
    mockVariant = exact;
  }
  const sourceSections = mockVariant ? mockVariant.sections : LISTENING_SECTIONS;

  const cleanAnswers: Record<number, string> = {};
  for (const [k, v] of Object.entries(answers).slice(0, 100)) {
    const n = Number(k);
    if (Number.isInteger(n) && typeof v === 'string') {
      cleanAnswers[n] = v.slice(0, MAX_ANSWER_LENGTH);
    }
  }

  const questionMetaByN = new Map<number, { type: QuestionGroup['type']; accept: string[] }>();
  const perQuestion: ListeningGradeItem[] = [];
  const perSection = sourceSections.map((section, sectionIndex) => {
    let raw = 0;
    let total = 0;
    for (const group of section.groups) {
      for (const question of group.questions) {
        total += 1;
        questionMetaByN.set(question.n, {
          type: group.type,
          accept: question.accept ?? [],
        });
        const userAnswer = (cleanAnswers[question.n] ?? '').trim();
        const ok = isCorrect(group, question, userAnswer);
        if (ok) raw += 1;
        perQuestion.push({
          n: question.n,
          sectionIndex,
          prompt: question.text,
          userAnswer,
          correctAnswer: question.answer ?? '',
          correctLabel: formatListeningAnswerLabel(group, question),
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

  let transcript: ListeningTranscriptPart[] | undefined;
  if (mockVariant && mockVariant.id in LISTENING_AUDIO_BLUEPRINTS) {
    const bp = LISTENING_AUDIO_BLUEPRINTS[mockVariant.id as ListeningVariantId];
    const partsMap = new Map<string, ListeningTranscriptLine[]>();
    for (const partName of ['Part 1', 'Part 2', 'Part 3', 'Part 4']) {
      partsMap.set(partName, []);
    }

    for (const seg of bp.segments) {
      if (seg.kind !== 'dialogue' && seg.kind !== 'monologue') continue;
      const partKey = seg.part ?? 'Part 1';
      const bucket = partsMap.get(partKey);
      if (!bucket) continue;
      const secIdx = Number(partKey.replace('Part ', '')) - 1;
      const secQuestions = perQuestion.filter((q) => q.sectionIndex === secIdx);

      const NUMBER_WORDS: Record<string, string> = {
        '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four',
        '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine',
        '10': 'ten', '11': 'eleven', '12': 'twelve', '13': 'thirteen',
        '14': 'fourteen', '15': 'fifteen', '16': 'sixteen', '17': 'seventeen',
        '18': 'eighteen', '19': 'nineteen', '20': 'twenty', '30': 'thirty',
        '40': 'forty', '50': 'fifty', '60': 'sixty', '70': 'seventy',
        '80': 'eighty', '90': 'ninety',
      };
      const numberToSpokenForms = (numStr: string): string[] => {
        const forms: string[] = [];
        const n = Number(numStr);
        if (!Number.isInteger(n) || n < 0 || n > 999) return forms;
        if (NUMBER_WORDS[numStr]) forms.push(NUMBER_WORDS[numStr]);
        const under100 = (v: number): string => {
          if (NUMBER_WORDS[String(v)]) return NUMBER_WORDS[String(v)];
          const tens = Math.floor(v / 10) * 10;
          const ones = v % 10;
          return `${NUMBER_WORDS[String(tens)]} ${NUMBER_WORDS[String(ones)]}`;
        };
        if (n >= 21 && n <= 99 && !NUMBER_WORDS[numStr]) {
          const sp = under100(n);
          forms.push(sp, sp.replace(' ', '-'));
        } else if (n >= 100 && n <= 999) {
          const h = Math.floor(n / 100);
          const rem = n % 100;
          const hWord = `${NUMBER_WORDS[String(h)]} hundred`;
          if (rem === 0) {
            forms.push(hWord);
          } else {
            const remWord = under100(rem);
            const remHyphen = remWord.replace(' ', '-');
            forms.push(`${hWord} and ${remWord}`, `${hWord} ${remWord}`);
            if (remHyphen !== remWord) {
              forms.push(`${hWord} and ${remHyphen}`, `${hWord} ${remHyphen}`);
            }
          }
          // Digit-by-digit spoken sequence (e.g., "482" -> "four-eight-two" / "four eight two")
          const digits = numStr.split('').map((d) => NUMBER_WORDS[d]);
          forms.push(digits.join(' '), digits.join('-'));
        }
        return forms;
      };
      const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const hasWordMatch = (haystack: string, needle: string): boolean => {
        if (!needle) return false;
        const startsWord = /^[a-z0-9]/i.test(needle);
        const endsWord = /[a-z0-9]$/i.test(needle);
        const pattern = `${startsWord ? '\\b' : ''}${escapeRe(needle)}${endsWord ? '\\b' : ''}`;
        return new RegExp(pattern, 'i').test(haystack);
      };
      const MAP_STOP_WORDS = new Set([
        'location', 'area', 'room', 'place', 'section', 'building', 'where',
        'which', 'what', 'choose', 'correct', 'letter', 'write', 'question',
        'from', 'with', 'that', 'this', 'near', 'next', 'main', 'centre', 'center',
      ]);

      const matchLine = (text: string): number[] => {
        const lower = text.toLowerCase();
        const hits: number[] = [];

        for (const q of secQuestions) {
          const meta = questionMetaByN.get(q.n);
          const ans = q.correctAnswer.trim().toLowerCase();
          const isLetterAnswer = (meta?.type === 'mcq' || meta?.type === 'match') && /^[a-h]$/.test(ans);

          if (!isLetterAnswer) {
            const candidates = [ans, ...(meta?.accept ?? []).map((a) => a.trim().toLowerCase())].filter(Boolean);
            const matched = candidates.some((cand) => {
              if (cand.length >= 3 && hasWordMatch(lower, cand)) return true;
              if (/^\d{1,3}$/.test(cand)) {
                const digitRe = new RegExp(`(?:^|[^\\d])${cand}(?:$|[^\\d])`);
                if (digitRe.test(lower)) return true;
                for (const form of numberToSpokenForms(cand)) {
                  if (hasWordMatch(lower, form)) return true;
                }
              }
              return false;
            });
            if (matched) hits.push(q.n);
          } else {
            const labelBody = q.correctLabel.replace(/^[A-H][.\s—-]+/, '').trim().toLowerCase();
            const isGenericMapLabel = /^location\s+[a-h]\b/.test(labelBody);
            const sourceText = isGenericMapLabel ? q.prompt.toLowerCase() : labelBody;
            const cleanedWords = sourceText
              .replace(/[^a-z0-9\s-]/g, ' ')
              .split(/\s+/)
              .filter((w) => w.length >= 4 && !(isGenericMapLabel && MAP_STOP_WORDS.has(w)));
            const words = cleanedWords.length > 0
              ? cleanedWords
              : sourceText.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length >= 3);
            if (
              words.length > 0 &&
              words.filter((w) => hasWordMatch(lower, w)).length >= Math.min(2, words.length)
            ) {
              hits.push(q.n);
            }
          }
        }
        return hits;
      };

      if (seg.kind === 'dialogue') {
        for (const turn of seg.turns) {
          const clean = turn.text.replace(/<[^>]+>/g, '').replace(/\|([^|]+)\|/g, '$1').trim();
          if (clean) bucket.push({ speaker: turn.speaker, text: clean, matchedQuestions: matchLine(clean) });
        }
      } else {
        const cleanedMonologue = seg.text
          .replace(/<[^>]+>/g, '')
          .replace(/\|([^|]+)\|/g, '$1');
        const sentences = splitSentencesSafe(cleanedMonologue);
        for (const s of sentences) {
          bucket.push({ speaker: seg.speaker.name, text: s.trim(), matchedQuestions: matchLine(s) });
        }
      }
    }

    transcript = ['Part 1', 'Part 2', 'Part 3', 'Part 4'].map((part) => ({
      part,
      lines: partsMap.get(part) ?? [],
    }));
  }

  return {
    status: 200,
    body: {
      ...(mockVariant ? { variantId: mockVariant.id } : {}),
      raw,
      total,
      band: bandFromRaw(raw, LISTENING_BANDS),
      perSection,
      perQuestion,
      ...(transcript ? { transcript } : {}),
    },
  };
}
