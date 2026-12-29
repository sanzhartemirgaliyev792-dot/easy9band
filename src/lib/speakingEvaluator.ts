import { IELTS_VOCAB_BANK } from '../data/ieltsVocabBank';
import { floorToHalfBand, roundToHalfBand } from './scoring';

export type SpeakingPartId = 'part1' | 'part2' | 'part3';

export interface TranscriptUpgradeMatch {
  id: string;
  kind: 'grammar' | 'lexical' | 'repetition';
  matchedPhrase: string;
  contextSnippet: string;
  upgraded: string;
  note: string;
}

export interface SpeakingCriterionScore {
  key: 'fc' | 'lr' | 'gra' | 'pron';
  label: string;
  band: number;
  summary: string;
}

export interface SpeakingMetrics {
  wordCount: number;
  uniqueWords: number;
  lexicalDiversity: number;
  wpm: number | null;
  activeDurationSec: number;
  totalDurationSec: number;
  fillerCount: number;
  fillerHits: string[];
  hesitationRepeats: number;
  hesitationExamples: string[];
  usedMarkers: string[];
  usedAcademicPhrases: string[];
  avgConfidencePct: number | null;
}

export interface SpeakingEvaluationResult {
  overallBand: number;
  criteria: SpeakingCriterionScore[];
  metrics: SpeakingMetrics;
  upgrades: TranscriptUpgradeMatch[];
  grammarSlipsCount: number;
  lowConfidenceWarning: boolean;
  evaluatedAt: number;
  topicLabel: string;
  part: SpeakingPartId;
}

function normalizeWord(token: string): string {
  return token.toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
}

/**
 * Appends a finalized Web Speech API utterance cleanly without erasing real speaker
 * stutters or self-repetitions (duplicate API events are filtered by resultIndex instead).
 */
export function appendFinalTranscript(prev: string, incoming: string): string {
  const cleanPrev = prev.replace(/\s+/g, ' ').trim();
  const cleanIncoming = incoming.replace(/\s+/g, ' ').trim();
  if (!cleanIncoming) return cleanPrev;
  if (!cleanPrev) return cleanIncoming;
  return `${cleanPrev} ${cleanIncoming}`;
}

/**
 * Merges a live/unfinalized interim buffer onto the finalized transcript (used for live preview
 * and flushing the trailing interim phrase on stop/restart) so the same in-progress buffer
 * is not duplicated with an already-finalized tail.
 */
export function mergeInterimWithFinal(finalText: string, interimText: string): string {
  const cleanPrev = finalText.replace(/\s+/g, ' ').trim();
  const cleanIncoming = interimText.replace(/\s+/g, ' ').trim();
  if (!cleanIncoming) return cleanPrev;
  if (!cleanPrev) return cleanIncoming;

  const prevTokens = cleanPrev.split(' ');
  const nextTokens = cleanIncoming.split(' ');
  const prevNorm = prevTokens.map(normalizeWord);
  const nextNorm = nextTokens.map(normalizeWord);

  // If the trailing interim buffer is already contained in the very end of finalText, skip it
  if (nextNorm.length >= 2 && nextNorm.length <= 12) {
    const tailStart = Math.max(0, prevNorm.length - 12);
    for (let start = tailStart; start <= prevNorm.length - nextNorm.length; start++) {
      let allMatch = true;
      for (let j = 0; j < nextNorm.length; j++) {
        if (!nextNorm[j] || prevNorm[start + j] !== nextNorm[j]) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        return cleanPrev;
      }
    }
  }

  // Strip overlap between the tail of finalText and prefix of interimText
  const maxOverlap = Math.min(10, prevNorm.length, nextNorm.length);
  let overlapLen = 0;
  for (let k = maxOverlap; k >= 1; k--) {
    let matches = true;
    for (let j = 0; j < k; j++) {
      const a = prevNorm[prevNorm.length - k + j];
      const b = nextNorm[j];
      if (!a || !b || a !== b) {
        matches = false;
        break;
      }
    }
    if (matches) {
      overlapLen = k;
      break;
    }
  }

  const remainder = nextTokens.slice(overlapLen);
  if (remainder.length === 0) return cleanPrev;
  return `${cleanPrev} ${remainder.join(' ')}`.replace(/\s+/g, ' ').trim();
}

const VALID_DOUBLE_WORDS = new Set(['had', 'that', 'is', 'do']);

/**
 * Counts genuine speaker self-repetitions / stutters (immediate repeated words or 2..7-word
 * restarted phrases like "every every" or "it can be a great idea to it can be a great idea to"),
 * which IELTS examiners evaluate under Fluency & Coherence.
 */
export function detectHesitationRepeats(transcript: string): {
  count: number;
  repeatedWordsCount: number;
  examples: string[];
} {
  const words = transcript
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .match(/[a-z']+/g);
  if (!words || words.length < 2) return { count: 0, repeatedWordsCount: 0, examples: [] };

  let count = 0;
  let repeatedWordsCount = 0;
  const examples: string[] = [];
  let i = 0;

  while (i < words.length - 1) {
    let matchedSpan = 0;
    // Check phrase restarts first (longest span 7 down to 2) so a multi-word restart counts once
    const maxSpan = Math.min(7, Math.floor((words.length - i) / 2));
    for (let span = maxSpan; span >= 2; span--) {
      let same = true;
      for (let j = 0; j < span; j++) {
        if (words[i + j] !== words[i + span + j]) {
          same = false;
          break;
        }
      }
      if (same) {
        matchedSpan = span;
        break;
      }
    }

    if (matchedSpan >= 2) {
      count += 1;
      repeatedWordsCount += matchedSpan;
      if (examples.length < 3) {
        examples.push(`${words.slice(i, i + matchedSpan).join(' ')} (×2)`);
      }
      i += matchedSpan * 2;
      continue;
    }

    // Immediate single-word stutter (e.g. "every every", "to to", "I I")
    if (words[i] === words[i + 1] && !VALID_DOUBLE_WORDS.has(words[i])) {
      count += 1;
      if (examples.length < 3) {
        examples.push(`${words[i]} ${words[i + 1]}`);
      }
      // Advance past any triple/quad stutter of the same word
      const w = words[i];
      let extra = 1;
      i += 2;
      while (i < words.length && words[i] === w) {
        extra += 1;
        i += 1;
      }
      repeatedWordsCount += extra;
      continue;
    }

    i += 1;
  }

  return { count, repeatedWordsCount, examples };
}

const FILLER_PATTERNS: RegExp[] = [
  /\b(um+|uh+|er+|erm+|hmm+)\b/gi,
  /\byou know\b/gi,
  /\bkind of\b/gi,
  /\bsort of\b/gi,
  /\bbasically\b/gi,
  /\bliterally\b/gi,
  /\bi mean\b/gi,
];

const DISCOURSE_MARKERS = [
  'however',
  'moreover',
  'furthermore',
  'nevertheless',
  'consequently',
  'therefore',
  'although',
  'even though',
  'whereas',
  'for instance',
  'for example',
  'in contrast',
  'on the other hand',
  'as a result',
  'in addition',
  'personally',
  'from my perspective',
  'from my point of view',
  'in my view',
  'broadly speaking',
  'generally speaking',
  'to be honest',
  'in particular',
  'having said that',
  'that being said',
  'apart from that',
  'on top of that',
  'first of all',
  'ultimately',
  'overall',
  'actually',
  'honestly',
];

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'to', 'of', 'in', 'and', 'or', 'it', 'its', 'i', 'me', 'my', 'you',
  'your', 'we', 'our', 'they', 'them', 'their', 'he', 'him', 'his', 'she',
  'her', 'that', 'this', 'these', 'those', 'for', 'on', 'with', 'at', 'by',
  'from', 'have', 'has', 'had', 'do', 'does', 'did', 'can', 'could', 'will',
  'would', 'should', 'may', 'might', 'must', 'not', 'no', 'so', 'but', 'as',
  'if', 'then', 'than', 'very', 'really', 'just', 'also', 'too', 'about',
  'into', 'over', 'after', 'before', 'up', 'out', 'all', 'some', 'any',
  'more', 'most', 'much', 'many', 'there', 'here', 'when', 'where', 'what',
  'which', 'who', 'how', 'why', 'get', 'got', 'go', 'going', 'went', 'make',
  'made', 'thing', 'things', 'people', 'one', 'two', 'good', 'bad', 'big',
]);

const ADVANCED_SPOKEN_LEXIS = [
  'perspective', 'opportunity', 'opportunities', 'environment', 'atmosphere',
  'community', 'experience', 'comfortable', 'memorable', 'affordable',
  'sustainable', 'convenient', 'beneficial', 'challenging', 'worthwhile',
  'overwhelming', 'accessible', 'significantly', 'particularly', 'genuinely',
  'essentially', 'ultimately', 'fascinating', 'rewarding', 'infrastructure',
  'lifestyle', 'tradition', 'traditional', 'generation', 'generations',
  'productivity', 'flexibility', 'creativity', 'independent', 'independence',
  'stressful', 'motivating', 'unforgettable', 'breathtaking', 'picturesque',
  'crowded', 'hectic', 'vibrant', 'diverse', 'diversity', 'balanced',
  'practical', 'efficient', 'reliable', 'influential', 'competitive',
  'ambitious', 'exhausted', 'relieved', 'enthusiastic', 'appreciate',
  'encourage', 'contribute', 'transform', 'maintain', 'prioritise',
  'prioritize', 'overcome', 'broaden', 'enhance', 'unwind', 'drawback',
  'advantage', 'downside', 'consequence', 'consequences', 'remarkable',
  'appealing', 'fulfilling', 'inspiring', 'contemporary', 'cosy', 'cozy',
  'isolated', 'connected', 'resilient', 'meaningful', 'conscious',
  'cope with', 'keep up with', 'end up', 'figure out', 'turn out',
  'stand out', 'look forward to', 'get used to', 'catch up with',
  'take advantage of', 'play a role', 'make a difference', 'in the long run',
];

const VOCAB_BANK_PHRASES = IELTS_VOCAB_BANK.map((c) => c.term.split('/')[0].trim().toLowerCase()).filter(
  (t) => t.length >= 6,
);

interface UpgradeRule {
  id: string;
  kind: 'grammar' | 'lexical';
  pattern: RegExp;
  upgraded: string;
  note: string;
}

const TRANSCRIPT_UPGRADE_RULES: UpgradeRule[] = [
  // --- Grammar slips (high precision, zero false positives) ---
  {
    id: 'gram-every-things',
    kind: 'grammar',
    pattern: /\bevery\s+things\b/i,
    upgraded: 'everything / all the essentials',
    note: '«Everything» — неисчисляемое в единственном числе (без -s и слитно).',
  },
  {
    id: 'gram-double-opinion',
    kind: 'grammar',
    pattern: /\b(?:i\s+think\s+(?:that\s+)?from\s+my\s+perspective|from\s+my\s+perspective\s+i\s+think|in\s+my\s+opinion\s+i\s+think|i\s+think\s+in\s+my\s+opinion)\b/i,
    upgraded: "From my perspective, … / Personally, I'd argue that …",
    note: 'Убирает двойной вводный оборот («I think» + «from my perspective» вместе звучат избыточно).',
  },
  {
    id: 'gram-peoples',
    kind: 'grammar',
    pattern: /\bpeoples\b(?!\s+of\b)/i,
    upgraded: 'people / residents / individuals',
    note: '«People» уже во множественном числе — окончание -s здесь не нужно.',
  },
  {
    id: 'gram-double-comparative',
    kind: 'grammar',
    pattern: /\bmore\s+(better|worse|easier|harder|cheaper|faster|bigger|smaller|older|younger)\b/i,
    upgraded: 'far better / much easier / noticeably cheaper',
    note: 'Избегайте двойной сравнительной степени («more better») — используйте «much» или «far».',
  },
  {
    id: 'gram-uncountable-plural',
    kind: 'grammar',
    pattern: /\b(informations|advices|equipments|furnitures|homeworks|knowledges)\b/i,
    upgraded: 'information / advice / equipment (без -s)',
    note: 'Неисчисляемое существительное в английском не принимает множественное число -s.',
  },
  {
    id: 'gram-depend-of',
    kind: 'grammar',
    pattern: /\bdepends?\s+of\b/i,
    upgraded: 'depend(s) on',
    note: 'Правильный предлог после глагола depend — всегда «on».',
  },
  {
    id: 'gram-married-with',
    kind: 'grammar',
    pattern: /\bmarried\s+with\b/i,
    upgraded: 'married to',
    note: 'В английском говорят «married to someone», а не «with».',
  },
  {
    id: 'gram-discuss-about',
    kind: 'grammar',
    pattern: /\bdiscuss(?:ed|ing)?\s+about\b/i,
    upgraded: 'discuss [topic] (без about)',
    note: 'Глагол «discuss» переходный и употребляется напрямую без «about».',
  },
  {
    id: 'gram-am-agree',
    kind: 'grammar',
    pattern: /\b(?:i\s+am|i'm)\s+agree\b/i,
    upgraded: 'I agree / I completely agree',
    note: '«Agree» — это глагол, поэтому связка «am» перед ним не нужна.',
  },
  {
    id: 'gram-explain-me',
    kind: 'grammar',
    pattern: /\bexplain\s+me\b/i,
    upgraded: 'explain to me',
    note: 'После «explain» перед адресатом нужен предлог «to».',
  },
  {
    id: 'gram-most-of-people',
    kind: 'grammar',
    pattern: /\bmost\s+of\s+people\b/i,
    upgraded: 'most people / the majority of people',
    note: 'Перед общим существительным без артикля используется просто «most people».',
  },
  {
    id: 'gram-there-is-many',
    kind: 'grammar',
    pattern:
      /\bthere\s+is\s+(?:many|several|(?:a\s+lot\s+of|lots\s+of)\s+(?!(?:stress|progress|news|focus|business|access|success|chaos|grass|glass|class|gas|loss|bias|analysis|emphasis|physics|economics|politics|mathematics|athletics|electronics|[a-z]+(?:ness|ics|ss))\b)[a-z]+s)\b/i,
    upgraded: 'there are many / there are quite a few …',
    note: 'Со множественным числом согласуйте глагол: «there are», а не «there is».',
  },
  {
    id: 'gram-listen-no-to',
    kind: 'grammar',
    pattern: /\blisten\s+(?:music|podcasts|radio|songs)\b/i,
    upgraded: 'listen to music / podcasts',
    note: 'После «listen» перед объектом нужен предлог «to».',
  },

  // --- Lexical upgrades grounded in actual spoken clichés ---
  {
    id: 'lex-in-our-time',
    kind: 'lexical',
    pattern: /\bin\s+our\s+time\b|\bin\s+these\s+days\b/i,
    upgraded: "in today's fast-paced world / in modern life",
    note: '«In our time» звучит как калька; естественнее сказать «in modern life» или «these days».',
  },
  {
    id: 'lex-great-place',
    kind: 'lexical',
    pattern: /\b(?:a\s+)?(?:very\s+|really\s+)?(?:great|good|nice)\s+place\b/i,
    upgraded: 'a vibrant destination / a genuinely appealing spot',
    note: 'Заменяет базовое «great/good place» на более выразительную коллокацию уровня Band 8.',
  },
  {
    id: 'lex-great-idea',
    kind: 'lexical',
    pattern: /\b(?:a\s+)?(?:very\s+|really\s+)?(?:great|good|nice)\s+idea\b/i,
    upgraded: 'a worthwhile step / a smart move / a compelling option',
    note: 'Делает рекомендацию точнее и богаче, чем шаблонное «great/good idea».',
  },
  {
    id: 'lex-young-people',
    kind: 'lexical',
    pattern: /\byoung\s+people\b/i,
    upgraded: 'young adults / the younger generation',
    note: 'Отличный синоним, чтобы не повторять базовое «young people» в Part 2 и Part 3.',
  },
  {
    id: 'lex-old-people',
    kind: 'lexical',
    pattern: /\bold\s+people\b/i,
    upgraded: 'older generations / senior citizens',
    note: 'Звучит вежливее и естественнее для IELTS Speaking Band 7.5–8.5.',
  },
  {
    id: 'lex-whole-life',
    kind: 'lexical',
    pattern: /\b(?:my|their|your|our|his|her)\s+whole\s+life\b/i,
    upgraded: "their entire outlook on life / one's long-term trajectory",
    note: 'Добавляет нюанс вместо прямолинейного «whole life».',
  },
  {
    id: 'lex-feel-differently',
    kind: 'lexical',
    pattern: /\bmake\s+people\s+feel\s+differently\b|\bfeel\s+differently\b/i,
    upgraded: "shift people's perspective / give them a fresh outlook",
    note: 'Идиоматичный оборот для описания перемен в восприятии.',
  },
  {
    id: 'lex-change-life',
    kind: 'lexical',
    pattern: /\bchange\s+(?:my|their|your|our)\s+(?:life|lives)\b/i,
    upgraded: 'reshape their lifestyle / be genuinely transformative',
    note: 'Более точный глагол («reshape») сразу усиливает Lexical Resource.',
  },
  {
    id: 'lex-a-lot-of-people',
    kind: 'lexical',
    pattern: /\b(?:a\s+lot\s+of|lots\s+of)\s+people\b/i,
    upgraded: 'a growing number of people / plenty of residents',
    note: 'Убирает переиспользуемое «a lot of people» без лишней книжности.',
  },
  {
    id: 'lex-a-lot-of',
    kind: 'lexical',
    pattern: /\b(?:a\s+lot\s+of|lots\s+of)\s+(?!people\b)[a-z]+\b/i,
    upgraded: 'a wide range of … / a fair amount of … / plenty of …',
    note: 'Чередуйте «a lot of» с более точными квантификаторами.',
  },
  {
    id: 'lex-very-good',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+good\b/i,
    upgraded: 'genuinely rewarding / impressive / top-notch',
    note: 'Связка «very + простое прилагательное» характерна для Band 6; замените на одно точное слово.',
  },
  {
    id: 'lex-very-bad',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+bad\b/i,
    upgraded: 'detrimental / deeply frustrating / underwhelming',
    note: 'Точное оценочное прилагательное звучит на порядок сильнее «very bad».',
  },
  {
    id: 'lex-very-important',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+important\b/i,
    upgraded: 'crucial / plays a pivotal role / essential',
    note: 'Убирает слабое «very important» в пользу естественной коллокации.',
  },
  {
    id: 'lex-very-interesting',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+interesting\b/i,
    upgraded: 'fascinating / surprisingly eye-opening / engaging',
    note: '«Eye-opening» или «engaging» дают эмоциональную точность уровня Band 8.',
  },
  {
    id: 'lex-very-big',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+big\b/i,
    upgraded: 'substantial / sizeable / considerable',
    note: 'Более выразительный синоним вместо базового «very big».',
  },
  {
    id: 'lex-very-tired',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+tired\b/i,
    upgraded: 'completely drained / worn out / exhausted',
    note: 'Естественная разговорная идиома («completely drained / worn out»).',
  },
  {
    id: 'lex-very-happy',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+happy\b/i,
    upgraded: 'thrilled / genuinely fulfilled / over the moon',
    note: 'Точнее передаёт эмоцию, чем базовое «very happy».',
  },
  {
    id: 'lex-very-hard',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+(?:hard|difficult)\b/i,
    upgraded: 'demanding / particularly challenging / tough',
    note: 'Заменяет «very hard/difficult» на естественный уровень Band 7.5–8.0.',
  },
  {
    id: 'lex-very-popular',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+popular\b/i,
    upgraded: 'widely sought-after / hugely appealing',
    note: 'Богаче и точнее, чем шаблонное «very popular».',
  },
  {
    id: 'lex-very-expensive',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+expensive\b/i,
    upgraded: 'costly / quite pricey / financially demanding',
    note: '«Quite pricey» звучит живо и естественно в устной речи.',
  },
  {
    id: 'lex-very-busy',
    kind: 'lexical',
    pattern: /\b(?:very|really)\s+busy\b/i,
    upgraded: 'hectic / jam-packed / fast-paced',
    note: 'Отличная разговорная замена для описания графика или города.',
  },
  {
    id: 'lex-big-problem',
    kind: 'lexical',
    pattern: /\b(?:a\s+)?(?:big|huge)\s+problem\b/i,
    upgraded: 'a pressing issue / a major drawback',
    note: 'Сильная коллокация, особенно для дискуссии в Part 3.',
  },
  {
    id: 'lex-good-for',
    kind: 'lexical',
    pattern: /\bgood\s+for\s+(?:the\s+)?(?:health|environment|economy|society|people|students|children)\b/i,
    upgraded: 'beneficial for … / pays off for …',
    note: 'Конкретнее и естественнее для Band 7.5+, чем «good for».',
  },
  {
    id: 'lex-bad-for',
    kind: 'lexical',
    pattern: /\bbad\s+for\s+(?:the\s+)?(?:health|environment|economy|society|people|students|children)\b/i,
    upgraded: 'harmful to … / takes a toll on …',
    note: 'Идиома «take a toll on» отлично звучит в устном IELTS.',
  },
  {
    id: 'lex-nowadays',
    kind: 'lexical',
    pattern: /\bnowadays\b/i,
    upgraded: "these days / in today's world",
    note: '«Nowadays» часто используют слишком шаблонно — чередуйте с «these days».',
  },
  {
    id: 'lex-really-like',
    kind: 'lexical',
    pattern: /\bi\s+(?:really\s+)?like\s+(?:to\s+[a-z]+|[a-z]+ing)\b/i,
    upgraded: "I genuinely enjoy … / I'm particularly drawn to …",
    note: 'Разнообразит выражение симпатий в Part 1 и Part 2.',
  },
  {
    id: 'lex-more-and-more',
    kind: 'lexical',
    pattern: /\bmore\s+and\s+more\b/i,
    upgraded: 'an increasingly large number of / steadily growing',
    note: 'Делает описание трендов в Part 3 взрослее и точнее.',
  },
  {
    id: 'lex-spend-time',
    kind: 'lexical',
    pattern: /\bspend\s+time\s+with\b/i,
    upgraded: 'catch up with / unwind with / share quality time with',
    note: 'Фразовые глаголы «catch up with» и «unwind» — маркер Band 8 в Speaking.',
  },
  {
    id: 'lex-have-fun',
    kind: 'lexical',
    pattern: /\bhave\s+fun\b/i,
    upgraded: 'unwind / thoroughly enjoy myself / have a blast',
    note: 'Естественные разговорные выражения вместо базового «have fun».',
  },
  {
    id: 'lex-different-kinds',
    kind: 'lexical',
    pattern: /\b(?:different|many)\s+(?:kinds|types)\s+of\b/i,
    upgraded: 'a diverse array of / a broad mix of',
    note: 'Усиливает точность лексики без искусственной официальности.',
  },
  {
    id: 'lex-vague-stuff',
    kind: 'lexical',
    pattern: /\b(?:things\s+like\s+that|and\s+stuff|and\s+things)\b/i,
    upgraded: 'назовите 1 конкретный пример (e.g. «…as well as local cafés and parks»)',
    note: 'Конкретный пример вместо размытого «things like that / stuff» поднимает LR и FC.',
  },
  {
    id: 'lex-do-sport',
    kind: 'lexical',
    pattern: /\bdo\s+sports?\b/i,
    upgraded: 'stay active / work out / play sports',
    note: 'В естественном английском чаще говорят «play sports», «work out» или «stay active».',
  },
  {
    id: 'lex-make-money',
    kind: 'lexical',
    pattern: /\b(?:make|earn)\s+(?:a\s+lot\s+of\s+)?money\b/i,
    upgraded: 'earn a comfortable living / achieve financial stability',
    note: 'Более естественная и взрослая коллокация для обсуждения работы и карьеры.',
  },
  {
    id: 'lex-in-the-future',
    kind: 'lexical',
    pattern: /\bin\s+the\s+future\b/i,
    upgraded: 'in the years ahead / down the line / over the long term',
    note: 'Живой идиоматичный вариант («down the line») для прогнозов в Part 3.',
  },
  {
    id: 'lex-every-day',
    kind: 'lexical',
    pattern: /\bevery\s+day\b/i,
    upgraded: 'on a daily basis / as part of my daily routine',
    note: 'Хороший способ разнообразить рассказ о привычках в Part 1.',
  },
  {
    id: 'lex-modern-tech',
    kind: 'lexical',
    pattern: /\b(?:modern|new)\s+technology\b/i,
    upgraded: 'cutting-edge digital tools / recent tech advances',
    note: 'Точнее и выразительнее, чем заезженное «modern technology».',
  },
];

function extractContextSnippet(text: string, matchIndex: number, matchLen: number): string {
  const wordsBefore = text.slice(0, matchIndex).trim().split(/\s+/).filter(Boolean);
  const wordsAfter = text.slice(matchIndex + matchLen).trim().split(/\s+/).filter(Boolean);
  const prefix = wordsBefore.slice(-3).join(' ');
  const suffix = wordsAfter.slice(0, 3).join(' ');
  const matched = text.slice(matchIndex, matchIndex + matchLen);
  const leftEllipsis = wordsBefore.length > 3 ? '…' : '';
  const rightEllipsis = wordsAfter.length > 3 ? '…' : '';
  return `${leftEllipsis}${prefix ? `${prefix} ` : ''}${matched}${suffix ? ` ${suffix}` : ''}${rightEllipsis}`;
}

/**
 * Scans ONLY what the user actually said and returns matched grammar slips,
 * Band 6 -> Band 8+ lexical upgrades, and overuse repetitions. Never fabricates random phrases.
 */
export function detectRealSpeakingUpgrades(transcript: string): TranscriptUpgradeMatch[] {
  const clean = transcript.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const results: TranscriptUpgradeMatch[] = [];
  const seenIds = new Set<string>();

  for (const rule of TRANSCRIPT_UPGRADE_RULES) {
    const m = rule.pattern.exec(clean);
    if (m && m[0]) {
      if (seenIds.has(rule.id)) continue;
      seenIds.add(rule.id);
      results.push({
        id: rule.id,
        kind: rule.kind,
        matchedPhrase: m[0].trim(),
        contextSnippet: extractContextSnippet(clean, m.index, m[0].length),
        upgraded: rule.upgraded,
        note: rule.note,
      });
    }
  }

  // Detect overused anchors only when they truly appear repeatedly in the transcript
  const iThinkCount = (clean.match(/\bi\s+think\b/gi) ?? []).length;
  if (iThinkCount >= 3) {
    results.push({
      id: 'rep-i-think',
      kind: 'repetition',
      matchedPhrase: `«I think» (${iThinkCount}× в вашей речи)`,
      contextSnippet: `Фраза «I think» повторилась ${iThinkCount} раза`,
      upgraded: "I'd say / Personally, I feel / From my standpoint / To my mind",
      note: 'Чередуйте способы выражения мнения — многократное «I think» ограничивает Lexical Resource.',
    });
  }

  const becauseCount = (clean.match(/\bbecause\b/gi) ?? []).length;
  if (becauseCount >= 4) {
    results.push({
      id: 'rep-because',
      kind: 'repetition',
      matchedPhrase: `«because» (${becauseCount}× в вашей речи)`,
      contextSnippet: `Союз «because» повторился ${becauseCount} раза`,
      upgraded: 'since / given that / mainly due to the fact that',
      note: 'Разнообразие причинно-следственных связок повышает Coherence & Cohesion и GRA.',
    });
  }

  const forExampleCount = (clean.match(/\bfor\s+example\b/gi) ?? []).length;
  if (forExampleCount >= 2) {
    results.push({
      id: 'rep-for-example',
      kind: 'repetition',
      matchedPhrase: `«for example» (${forExampleCount}× в вашей речи)`,
      contextSnippet: `Связка «for example» повторилась ${forExampleCount} раза`,
      upgraded: 'for instance / a good case in point is / take … as an illustration',
      note: 'Чередуйте ввод примеров для более естественной речи уровня Band 7.5+.',
    });
  }

  // Prioritize grammar slips first, then lexical upgrades, then repetitions
  const order: Record<TranscriptUpgradeMatch['kind'], number> = {
    grammar: 0,
    lexical: 1,
    repetition: 2,
  };
  return results.sort((a, b) => order[a.kind] - order[b.kind]);
}

export function analyzeSpeakingMetrics(
  transcript: string,
  totalDurationSec: number,
  activeDurationSec?: number,
  confidenceSamples: number[] = [],
): SpeakingMetrics {
  const clean = transcript.replace(/\s+/g, ' ').trim();
  const words = clean ? clean.toLowerCase().match(/[a-z']+/g) ?? [] : [];
  const wordCount = words.length;
  const uniqueWords = new Set(words).size;
  const lexicalDiversity = wordCount > 0 ? Math.round((uniqueWords / wordCount) * 100) : 0;

  const safeTotal = Number.isFinite(totalDurationSec) && totalDurationSec > 0 ? Math.round(totalDurationSec) : 0;
  const safeActive =
    typeof activeDurationSec === 'number' && Number.isFinite(activeDurationSec) && activeDurationSec >= 5
      ? Math.min(safeTotal > 0 ? safeTotal : Math.round(activeDurationSec), Math.round(activeDurationSec))
      : safeTotal;

  const hesitation = detectHesitationRepeats(clean);
  const fluentWordCount = Math.max(0, wordCount - hesitation.repeatedWordsCount);
  const wpm = safeActive >= 5 && fluentWordCount > 0 ? Math.round((fluentWordCount / safeActive) * 60) : null;

  let fillerCount = 0;
  const fillerHits = new Set<string>();
  for (const re of FILLER_PATTERNS) {
    const matches = clean.match(re);
    if (matches) {
      fillerCount += matches.length;
      matches.forEach((m) => fillerHits.add(m.toLowerCase()));
    }
  }

  const lower = clean.toLowerCase();
  const usedMarkers = DISCOURSE_MARKERS.filter((m) => new RegExp(`\\b${m.replace(/\s+/g, '\\s+')}\\b`, 'i').test(lower));
  const usedAcademicPhrases = Array.from(
    new Set([
      ...VOCAB_BANK_PHRASES.filter((p) => lower.includes(p)),
      ...ADVANCED_SPOKEN_LEXIS.filter((p) => new RegExp(`\\b${p.replace(/\s+/g, '\\s+')}\\b`, 'i').test(lower)),
    ]),
  );

  const validConf = confidenceSamples.filter((c) => Number.isFinite(c) && c > 0 && c <= 1);
  const avgConfidencePct =
    validConf.length > 0 ? Math.round((validConf.reduce((sum, v) => sum + v, 0) / validConf.length) * 100) : null;

  return {
    wordCount,
    uniqueWords,
    lexicalDiversity,
    wpm,
    activeDurationSec: safeActive,
    totalDurationSec: safeTotal,
    fillerCount,
    fillerHits: Array.from(fillerHits),
    hesitationRepeats: hesitation.count,
    hesitationExamples: hesitation.examples,
    usedMarkers,
    usedAcademicPhrases,
    avgConfidencePct,
  };
}

export function getMinWordsForPart(part: SpeakingPartId): number {
  return part === 'part2' ? 25 : 20;
}

export function getMinSecondsForPart(part: SpeakingPartId): number {
  return part === 'part2' ? 10 : 8;
}

function clampBand(val: number, min = 4.0, max = 8.5): number {
  return roundToHalfBand(Math.max(min, Math.min(max, val)));
}

/**
 * Deterministic, read-only 0-token IELTS Speaking evaluator.
 * Produces locked scores across all 4 IELTS criteria + transcript-grounded upgrades.
 */
export function evaluateSpeakingResponse(params: {
  transcript: string;
  totalDurationSec: number;
  activeDurationSec?: number;
  confidenceSamples?: number[];
  topicLabel: string;
  part: SpeakingPartId;
}): SpeakingEvaluationResult {
  const { transcript, totalDurationSec, activeDurationSec, confidenceSamples = [], topicLabel, part } = params;
  const clean = transcript.replace(/\s+/g, ' ').trim();
  const lower = clean.toLowerCase();
  const words = clean ? lower.match(/[a-z']+/g) ?? [] : [];

  const metrics = analyzeSpeakingMetrics(clean, totalDurationSec, activeDurationSec, confidenceSamples);
  const allUpgrades = detectRealSpeakingUpgrades(clean);
  const grammarSlipsCount = allUpgrades.filter((u) => u.kind === 'grammar').length;
  const lexicalClichésCount = allUpgrades.filter((u) => u.kind === 'lexical').length;
  const upgrades = allUpgrades.slice(0, 6);

  // Anti-spam check: repeating the same few words cannot earn a high band
  const isSpamRepetition = metrics.wordCount >= 15 && metrics.lexicalDiversity < 28;

  // 1) Fluency & Coherence (FC)
  let fc = 6.0;
  if (metrics.wpm !== null) {
    if (metrics.wpm >= 115 && metrics.wpm <= 165) fc = 7.0;
    else if ((metrics.wpm >= 95 && metrics.wpm < 115) || (metrics.wpm > 165 && metrics.wpm <= 185)) fc = 6.5;
    else if ((metrics.wpm >= 75 && metrics.wpm < 95) || (metrics.wpm > 185 && metrics.wpm <= 205)) fc = 6.0;
    else if ((metrics.wpm >= 55 && metrics.wpm < 75) || metrics.wpm > 205) fc = 5.5;
    else fc = 5.0;
  }

  if (metrics.usedMarkers.length >= 4) fc += 1.0;
  else if (metrics.usedMarkers.length >= 2) fc += 0.5;
  else if (metrics.usedMarkers.length === 0 && metrics.wordCount >= 40) fc -= 0.5;

  const fillerPer100 = metrics.wordCount > 0 ? (metrics.fillerCount / metrics.wordCount) * 100 : 0;
  if (fillerPer100 >= 6) fc -= 1.0;
  else if (fillerPer100 >= 3) fc -= 0.5;

  const hesitationInfo = detectHesitationRepeats(clean);
  const fluentWordCount = Math.max(0, metrics.wordCount - hesitationInfo.repeatedWordsCount);

  if (part === 'part2') {
    if (fluentWordCount < 70) fc = Math.min(fc, 5.5);
    else if (fluentWordCount < 115) fc = Math.min(fc, 6.5);
  } else if (part === 'part3' && fluentWordCount < 45) {
    fc = Math.min(fc, 6.0);
  } else if (part === 'part1' && fluentWordCount < 30) {
    fc = Math.min(fc, 6.0);
  }

  // Apply hesitation penalty AFTER length caps so frequent stuttering always reduces FC
  if (metrics.hesitationRepeats >= 6) fc -= 1.0;
  else if (metrics.hesitationRepeats >= 3) fc -= 0.5;
  if (isSpamRepetition) fc = 4.0;
  fc = clampBand(fc);

  // 2) Lexical Resource (LR)
  const contentWords = words.filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  const uniqueContentWords = new Set(contentWords).size;
  const guiraud = metrics.wordCount > 0 ? metrics.uniqueWords / Math.sqrt(metrics.wordCount) : 0;
  const longWordsCount = new Set(contentWords.filter((w) => w.length >= 8)).size;
  const richLexisCount = metrics.usedAcademicPhrases.length + Math.min(4, Math.floor(longWordsCount / 2));

  let lr = 5.5;
  if (guiraud >= 7.8 || (metrics.wordCount < 65 && metrics.lexicalDiversity >= 68)) lr += 1.0;
  else if (guiraud >= 6.3 || (metrics.wordCount < 65 && metrics.lexicalDiversity >= 58)) lr += 0.5;
  else if (guiraud < 4.7 && metrics.wordCount >= 40) lr -= 0.5;

  if (richLexisCount >= 7) lr += 1.5;
  else if (richLexisCount >= 4) lr += 1.0;
  else if (richLexisCount >= 2) lr += 0.5;

  if (lexicalClichésCount >= 4) lr -= 0.5;
  if (metrics.wordCount < 35) lr = Math.min(lr, 6.0);
  if (uniqueContentWords < 12) lr = Math.min(lr, 5.5);
  if (isSpamRepetition) lr = 4.0;
  lr = clampBand(lr);

  // 3) Grammatical Range & Accuracy (GRA)
  const subordinatorHits = (
    lower.match(/\b(because|although|even though|whereas|while|unless|whenever|since|so that|provided that)\b/g) ?? []
  ).length;
  const conditionalModalHits = (
    lower.match(/\b(would|could|might|should|ought to|used to)\b/g) ?? []
  ).length;
  const relativeClauseHits = (lower.match(/\b(which|who|whose|where)\b/g) ?? []).length;
  const perfectOrPassiveHits = (
    lower.match(
      /\b(?:have|has|had|'ve|'d)\s+(?:(?:not|never|always|already|just|really|often|recently|ever|still)\s+)?(?:been|[a-z]{3,}ed|done|made|seen|gone|taken|given|known|become|grown|found|built|felt|kept|spent|had|heard|read|written|spoken|chosen|driven|met|left|thought|brought)\b/g,
    ) ?? []
  ).length;
  const comparativeHits = (
    lower.match(
      /\b(more\s+[a-z]{4,}|less\s+[a-z]{4,}|better|worse|easier|harder|cheaper|faster|bigger|smaller|younger|older|higher|lower|stronger|safer|healthier|happier|most\s+[a-z]{4,}|one of the (?:best|most|biggest|main)|[a-z]{3,}er\s+than)\b/g,
    ) ?? []
  ).length;
  const continuousHits = (lower.match(/\b(?:am|is|are|was|were)\s+[a-z]{3,}ing\b/g) ?? []).length;

  const structureFamilies = [
    subordinatorHits > 0,
    conditionalModalHits > 0,
    relativeClauseHits > 0,
    perfectOrPassiveHits > 0,
    comparativeHits > 0,
    continuousHits > 0,
  ].filter(Boolean).length;
  const totalComplexHits =
    subordinatorHits + conditionalModalHits + relativeClauseHits + perfectOrPassiveHits + comparativeHits + continuousHits;

  let gra = 5.5;
  if (structureFamilies >= 5 && totalComplexHits >= 6) gra += 2.0;
  else if (structureFamilies >= 4 && totalComplexHits >= 5) gra += 1.5;
  else if (structureFamilies >= 3 && totalComplexHits >= 3) gra += 1.0;
  else if (structureFamilies >= 2) gra += 0.5;
  else if (structureFamilies <= 1) gra -= 0.5;

  if (grammarSlipsCount >= 3) gra -= 1.0;
  else if (grammarSlipsCount >= 1) gra -= 0.5;

  if (metrics.wordCount < 35) gra = Math.min(gra, 6.0);
  if (isSpamRepetition) gra = 4.0;
  gra = clampBand(gra);

  // 4) Pronunciation & Clarity (Pron)
  let pron = 6.0;
  if (metrics.avgConfidencePct !== null) {
    if (metrics.avgConfidencePct >= 92) pron = 7.5;
    else if (metrics.avgConfidencePct >= 86) pron = 7.0;
    else if (metrics.avgConfidencePct >= 79) pron = 6.5;
    else if (metrics.avgConfidencePct >= 71) pron = 6.0;
    else if (metrics.avgConfidencePct >= 62) pron = 5.5;
    else pron = 5.0;

    if (metrics.avgConfidencePct >= 93 && metrics.wpm !== null && metrics.wpm >= 115 && metrics.wpm <= 165 && metrics.wordCount >= 60) {
      pron = 8.0;
    }
    if (metrics.wpm !== null && (metrics.wpm < 65 || metrics.wpm > 205)) {
      pron -= 0.5;
    }
  } else {
    // Fallback when browser doesn't expose numeric recognition confidence (e.g. Safari)
    if (metrics.wpm !== null && metrics.wpm >= 110 && metrics.wpm <= 170 && metrics.wordCount >= 45) pron = 6.5;
    else if (metrics.wpm !== null && metrics.wpm >= 80 && metrics.wpm <= 190) pron = 6.0;
    else pron = 5.5;
  }
  if (isSpamRepetition) pron = 4.0;
  pron = clampBand(pron, 4.0, 8.0);

  // Official IELTS Speaking rounds criteria average DOWN to nearest 0.5 (.25 -> .0, .75 -> .5)
  const overallBand = floorToHalfBand((fc + lr + gra + pron) / 4);

  // Human-readable Russian justifications grounded in actual metrics
  const fcSummary = [
    metrics.wpm !== null ? `Темп: ${metrics.wpm} WPM (ориентир 115–165)` : 'Темп не определён',
    metrics.usedMarkers.length > 0
      ? `связки (${metrics.usedMarkers.length}): ${metrics.usedMarkers.slice(0, 3).join(', ')}`
      : 'связок (however / for instance) не найдено',
    metrics.fillerCount > 0 ? `паразиты: ${metrics.fillerCount}` : null,
    metrics.hesitationRepeats > 0
      ? `запинки/самоповторы: ${metrics.hesitationRepeats}`
      : null,
    metrics.fillerCount === 0 && metrics.hesitationRepeats === 0 ? 'без запинок и слов-паразитов' : null,
    part === 'part2' && fluentWordCount < 115 ? 'для Part 2 ответ коротковат (цель 130+ слов)' : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const lrSummary = [
    `Уникальных слов: ${metrics.uniqueWords} из ${metrics.wordCount} (${metrics.lexicalDiversity}%)`,
    metrics.usedAcademicPhrases.length > 0
      ? `сильная лексика: ${metrics.usedAcademicPhrases.slice(0, 4).join(', ')}`
      : 'мало лексики уровня B2–C1',
    lexicalClichésCount > 0 ? `найдено базовых штампов: ${lexicalClichésCount}` : 'без явных клише Band 5–6',
  ].join(' · ');

  const graSummary = [
    `Сложные конструкции: ${structureFamilies} из 6 типов (придаточные, модальные, сравнения и др.)`,
    grammarSlipsCount > 0
      ? `замечены грамматические неточности: ${grammarSlipsCount} (см. разбор ниже)`
      : 'грубых типовых ошибок в тексте не найдено',
  ].join(' · ');

  const pronSummary =
    metrics.avgConfidencePct !== null
      ? `Уверенность распознавания браузера: ${metrics.avgConfidencePct}% (при 0 токенах оценивается разборчивость и ритм, без фонетического разбора акцента).`
      : 'Браузер не передал коэффициент распознавания — оценка опирается на ритм и стабильность расшифровки; прослушайте аудио выше.';

  const lowConfidenceWarning = metrics.avgConfidencePct !== null && metrics.avgConfidencePct < 84;

  return {
    overallBand,
    criteria: [
      { key: 'fc', label: 'Fluency & Coherence', band: fc, summary: fcSummary },
      { key: 'lr', label: 'Lexical Resource', band: lr, summary: lrSummary },
      { key: 'gra', label: 'Grammatical Range & Accuracy', band: gra, summary: graSummary },
      { key: 'pron', label: 'Pronunciation & Clarity', band: pron, summary: pronSummary },
    ],
    metrics,
    upgrades,
    grammarSlipsCount,
    lowConfidenceWarning,
    evaluatedAt: Date.now(),
    topicLabel,
    part,
  };
}
