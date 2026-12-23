import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Loader2,
  PenTool,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { WRITING_VARIANTS } from '../mock/writing/variants';
import {
  countEssayWords,
  evaluateEssayRequest,
  type WritingDrillPart,
} from '../lib/evaluateClient';
import {
  IELTS_VOCAB_BANK,
  VOCAB_CATEGORIES,
  type VocabCategory,
} from '../data/ieltsVocabBank';
import type { EvaluationResult } from '../types/ielts';
import { EvaluationPanel } from './EvaluationPanel';
import { AppButton, AppHeader, PageTransition, SurfaceCard } from './ui/DesignSystem';

type PracticeTab = 'reading' | 'writing' | 'vocab';

interface PracticeHubScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExit: () => void;
  onStartShortReading: (partIndex: number) => void;
}

interface DrillOption {
  id: WritingDrillPart;
  taskType: 'task1' | 'task2';
  title: string;
  targetWords: string;
  timeHint: string;
  tip: string;
}

const WRITING_DRILLS: DrillOption[] = [
  {
    id: 'task1_intro_overview',
    taskType: 'task1',
    title: 'Task 1 · Intro + Overview',
    targetWords: '50–85 слов',
    timeHint: '7–10 мин',
    tip: 'Перефразируйте задание (1–2 предложения) и напишите Overview с главными трендами — строго без конкретных цифр внутри Overview.',
  },
  {
    id: 'task2_intro',
    taskType: 'task2',
    title: 'Task 2 · Introduction',
    targetWords: '40–65 слов',
    timeHint: '5–7 мин',
    tip: 'Перефразируйте тему своими словами и дайте чёткий Thesis Statement с ясной позицией по всем частям вопроса.',
  },
  {
    id: 'task2_body',
    taskType: 'task2',
    title: 'Task 2 · Body Paragraph',
    targetWords: '85–130 слов',
    timeHint: '10–12 мин',
    tip: 'Структура PEEL: Topic Sentence → логическое объяснение → конкретный пример (без клише) → микро-вывод.',
  },
  {
    id: 'task2_conclusion',
    taskType: 'task2',
    title: 'Task 2 · Conclusion',
    targetWords: '35–60 слов',
    timeHint: '5 мин',
    tip: 'Синтезируйте ключевые аргументы и подтвердите свою позицию — без новых идей и без дословного повторения темы.',
  },
];

/* ---------- Local SM-2 Spaced Repetition (0 AI tokens) ---------- */
const SRS_STORAGE_KEY = 'easy9band_vocab_srs_v1';

interface SrsEntry {
  intervalDays: number;
  ease: number;
  nextDueAt: number;
  reps: number;
}

type SrsMap = Record<string, SrsEntry>;

function loadSrs(): SrsMap {
  try {
    const raw = localStorage.getItem(SRS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SrsMap;
  } catch {
    return {};
  }
}

function saveSrs(map: SrsMap): void {
  try {
    localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function rateCard(prev: SrsEntry | undefined, quality: 'again' | 'hard' | 'good' | 'easy'): SrsEntry {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const cur = prev ?? { intervalDays: 0, ease: 2.5, nextDueAt: 0, reps: 0 };

  if (quality === 'again') {
    return { intervalDays: 0, ease: Math.max(1.3, cur.ease - 0.2), nextDueAt: now + 60_000, reps: 0 };
  }
  if (quality === 'hard') {
    const days = Math.max(1, Math.round((cur.intervalDays || 1) * 1.2));
    return { intervalDays: days, ease: Math.max(1.3, cur.ease - 0.15), nextDueAt: now + days * dayMs, reps: cur.reps + 1 };
  }
  if (quality === 'good') {
    const days = cur.reps === 0 ? 1 : cur.reps === 1 ? 3 : Math.round(cur.intervalDays * cur.ease);
    return { intervalDays: days, ease: cur.ease, nextDueAt: now + days * dayMs, reps: cur.reps + 1 };
  }
  const days = cur.reps === 0 ? 4 : Math.round(Math.max(2, cur.intervalDays) * (cur.ease + 0.15));
  return { intervalDays: days, ease: cur.ease + 0.15, nextDueAt: now + days * dayMs, reps: cur.reps + 1 };
}

export function PracticeHubScreen({
  theme,
  onToggleTheme,
  onExit,
  onStartShortReading,
}: PracticeHubScreenProps) {
  const [tab, setTab] = useState<PracticeTab>('reading');

  // Writing micro-drill state
  const [drillId, setDrillId] = useState<WritingDrillPart>('task1_intro_overview');
  const [variantIdx, setVariantIdx] = useState<number>(() => Math.floor(Math.random() * WRITING_VARIANTS.length));
  const [draft, setDraft] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<EvaluationResult | null>(null);

  // Vocab Anki state
  const [vocabCat, setVocabCat] = useState<VocabCategory | 'all'>('all');
  const [srs, setSrs] = useState<SrsMap>(() => loadSrs());
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const activeDrill = WRITING_DRILLS.find((d) => d.id === drillId) ?? WRITING_DRILLS[0];
  const writingVariant = WRITING_VARIANTS[variantIdx % WRITING_VARIANTS.length];
  const activeTask = activeDrill.taskType === 'task1' ? writingVariant.task1 : writingVariant.task2;
  const wordCount = countEssayWords(draft);

  const handleSwitchDrill = (next: WritingDrillPart) => {
    setDrillId(next);
    setDraft('');
    setEvalResult(null);
    setEvalError(null);
  };

  const handleNextWritingTopic = () => {
    setVariantIdx((i) => (i + 1) % WRITING_VARIANTS.length);
    setDraft('');
    setEvalResult(null);
    setEvalError(null);
  };

  const handleEvaluateDrill = async () => {
    if (evaluating) return;
    setEvaluating(true);
    setEvalError(null);
    try {
      const res = await evaluateEssayRequest({
        taskType: activeDrill.taskType,
        topicPrompt: activeTask.prompt,
        tableDataText: activeTask.dataText,
        essayText: draft,
        drillPart: activeDrill.id,
      });
      setEvalResult(res);
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Не удалось проверить ответ.');
    } finally {
      setEvaluating(false);
    }
  };

  // Vocab filtered deck (due cards first)
  const vocabDeck = useMemo(() => {
    const now = Date.now();
    const base =
      vocabCat === 'all'
        ? IELTS_VOCAB_BANK
        : IELTS_VOCAB_BANK.filter((c) => c.category === vocabCat);
    return [...base].sort((a, b) => {
      const dueA = srs[a.id]?.nextDueAt ?? 0;
      const dueB = srs[b.id]?.nextDueAt ?? 0;
      const aIsDue = dueA <= now ? 0 : 1;
      const bIsDue = dueB <= now ? 0 : 1;
      if (aIsDue !== bIsDue) return aIsDue - bIsDue;
      return dueA - dueB;
    });
  }, [vocabCat, srs]);

  const dueCount = useMemo(() => {
    const now = Date.now();
    return vocabDeck.filter((c) => (srs[c.id]?.nextDueAt ?? 0) <= now).length;
  }, [vocabDeck, srs]);

  const currentCard = vocabDeck[cardIdx % Math.max(1, vocabDeck.length)];

  const handleRateVocab = (quality: 'again' | 'hard' | 'good' | 'easy') => {
    if (!currentCard) return;
    const nextMap: SrsMap = {
      ...srs,
      [currentCard.id]: rateCard(srs[currentCard.id], quality),
    };
    setSrs(nextMap);
    saveSrs(nextMap);
    setFlipped(false);
    setCardIdx((i) => (i + 1) % Math.max(1, vocabDeck.length));
  };

  const handleResetSrs = () => {
    setSrs({});
    saveSrs({});
    setCardIdx(0);
    setFlipped(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors">
      <AppHeader
        maxWidthClass="max-w-5xl"
        theme={theme}
        onToggleTheme={onToggleTheme}
        left={
          <AppButton variant="secondary" size="sm" onClick={onExit}>
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>Назад</span>
          </AppButton>
        }
      />

      <PageTransition transitionKey="practice-hub" className="w-full flex-1">
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
              Тренировка
            </h1>
            <p className="text-sm sm:text-base text-[#5A5751] dark:text-[#A39E93] max-w-2xl">
              Короткие сессии на 5–20 минут: один академический текст Reading, отработка отдельных абзацев Writing и словарь Band 8+ по методу интервального повторения.
            </p>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Режимы тренировки"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#161616]/10 bg-[#FCFBF8] dark:border-[#F4F1EC]/10 dark:bg-[#151517] p-1.5"
          >
            {[
              { id: 'reading' as const, label: 'Короткий Reading · 20 мин', icon: BookOpen },
              { id: 'writing' as const, label: 'Writing по частям', icon: PenTool },
              { id: 'vocab' as const, label: 'Словарь IELTS (Anki)', icon: Layers },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#161616] text-[#F6F4F0] dark:bg-[#F4F1EC] dark:text-[#0E0E0F]'
                      : 'text-[#5A5751] hover:text-[#161616] dark:text-[#A39E93] dark:hover:text-[#F4F1EC]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: SHORT READING (1 PASSAGE · 20 MIN) */}
          {tab === 'reading' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    partIndex: Math.floor(Math.random() * 3),
                    badge: 'Случайный',
                    title: 'Любой текст',
                    desc: 'Случайный отрывок из 18 академических статей · 20 минут.',
                    accent: true,
                  },
                  {
                    partIndex: 0,
                    badge: 'Part 1',
                    title: 'Базовый уровень',
                    desc: 'Фактические тексты, TFNG и заполнение пропусков (13 вопросов).',
                  },
                  {
                    partIndex: 1,
                    badge: 'Part 2',
                    title: 'Средний уровень',
                    desc: 'Подбор абзацев, matching и смысловые детали (13 вопросов).',
                  },
                  {
                    partIndex: 2,
                    badge: 'Part 3',
                    title: 'Сложный уровень',
                    desc: 'Аргументативные статьи, YNNG и множественный выбор (14 вопросов).',
                  },
                ].map((card) => (
                  <SurfaceCard
                    key={card.badge}
                    className="flex flex-col justify-between gap-5 hover:border-[#B83B5E]/50 dark:hover:border-[#E47A96]/50 transition-colors"
                  >
                    <div className="space-y-2">
                      <span className="font-mono-tabular text-xs font-semibold text-[#B83B5E] dark:text-[#E47A96]">
                        {card.badge}
                      </span>
                      <h2 className="font-display text-lg font-bold">{card.title}</h2>
                      <p className="text-xs sm:text-sm text-[#5A5751] dark:text-[#A39E93] leading-relaxed">
                        {card.desc}
                      </p>
                    </div>
                    <AppButton
                      variant={card.accent ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => onStartShortReading(card.partIndex)}
                      className="w-full"
                    >
                      <span>Начать (20 мин)</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </AppButton>
                  </SurfaceCard>
                ))}
              </div>
              <p className="text-xs text-[#5A5751] dark:text-[#8A8680]">
                После сдачи сразу открывается двухколоночный разбор: оценка и вопросы слева, полный текст с подсветкой Q# справа. Токены ИИ не тратятся.
              </p>
            </div>
          )}

          {/* TAB 2: WRITING MICRO-DRILLS */}
          {tab === 'writing' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {WRITING_DRILLS.map((d) => {
                  const active = d.id === drillId;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleSwitchDrill(d.id)}
                      className={`text-left rounded-xl border p-4 space-y-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#B83B5E] bg-[#B83B5E]/[0.06] dark:border-[#E47A96] dark:bg-[#E47A96]/[0.09]'
                          : 'border-[#161616]/10 bg-[#FCFBF8] hover:border-[#161616]/25 dark:border-[#F4F1EC]/10 dark:bg-[#151517] dark:hover:border-[#F4F1EC]/25'
                      }`}
                    >
                      <p className="font-display text-sm font-bold">{d.title}</p>
                      <p className="font-mono-tabular text-xs text-[#5A5751] dark:text-[#A39E93]">
                        {d.targetWords} · {d.timeHint}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <SurfaceCard className="lg:col-span-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-[#B83B5E] dark:text-[#E47A96]">
                      {activeDrill.title}
                    </span>
                    <AppButton variant="ghost" size="sm" onClick={handleNextWritingTopic}>
                      <Shuffle className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Другая тема</span>
                    </AppButton>
                  </div>

                  <p className="text-sm whitespace-pre-line leading-relaxed text-[#161616] dark:text-[#F4F1EC]">
                    {activeTask.prompt}
                  </p>

                  {activeTask.imageSrc && (
                    <div className="rounded-lg border border-[#161616]/10 bg-white p-3">
                      <img
                        src={activeTask.imageSrc}
                        alt={activeTask.imageAlt ?? 'Task 1 chart'}
                        className="w-full h-auto max-h-64 object-contain"
                      />
                    </div>
                  )}

                  <div className="rounded-lg border border-[#161616]/10 bg-[#F6F4F0] dark:border-[#F4F1EC]/10 dark:bg-[#0E0E0F] p-3 text-xs text-[#5A5751] dark:text-[#A39E93] leading-relaxed">
                    <strong className="text-[#161616] dark:text-[#F4F1EC]">Критерий IELTS: </strong>
                    {activeDrill.tip}
                  </div>
                </SurfaceCard>

                <SurfaceCard className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#161616] dark:text-[#F4F1EC]">
                      Ваш абзац ({activeDrill.targetWords})
                    </span>
                    <span className="font-mono-tabular text-[#5A5751] dark:text-[#A39E93]">
                      Слов: <strong className="text-[#161616] dark:text-[#F4F1EC]">{wordCount}</strong>
                    </span>
                  </div>

                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={9}
                    placeholder="Напишите только выбранный фрагмент на английском…"
                    className="w-full rounded-lg border border-[#161616]/15 bg-[#F6F4F0] p-4 text-sm sm:text-base leading-relaxed text-[#161616] placeholder:text-[#8E8A82] focus:border-[#B83B5E] focus:bg-white focus:outline-none dark:border-[#F4F1EC]/15 dark:bg-[#0E0E0F] dark:text-[#F4F1EC] dark:focus:border-[#E47A96] dark:focus:bg-[#151517] transition-colors resize-y"
                  />

                  {evalError && (
                    <p className="text-xs text-[#B83B5E] dark:text-[#E47A96]" role="alert">
                      {evalError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#5A5751] dark:text-[#8A8680]">
                      Оценка Band + 2–3 правки + эталон Band 8.5+
                    </span>
                    <AppButton
                      variant="primary"
                      disabled={evaluating || wordCount < 15}
                      onClick={() => void handleEvaluateDrill()}
                    >
                      {evaluating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Проверяем…</span>
                        </>
                      ) : (
                        <span>Проверить абзац</span>
                      )}
                    </AppButton>
                  </div>
                </SurfaceCard>
              </div>

              {(evalResult || evaluating) && (
                <EvaluationPanel
                  taskType={activeDrill.taskType}
                  wordCount={wordCount}
                  isLoading={evaluating}
                  error={evalError}
                  result={evalResult}
                  resultsByTask={{
                    task1: activeDrill.taskType === 'task1' ? evalResult : null,
                    task2: activeDrill.taskType === 'task2' ? evalResult : null,
                  }}
                  onSelectTask={() => {}}
                  onRetry={() => void handleEvaluateDrill()}
                  feedbackContext={`practice-${activeDrill.id}`}
                />
              )}
            </div>
          )}

          {/* TAB 3: IELTS VOCAB ANKI / QUIZLET (0 TOKENS) */}
          {tab === 'vocab' && currentCard && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setVocabCat('all');
                      setCardIdx(0);
                      setFlipped(false);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      vocabCat === 'all'
                        ? 'bg-[#161616] text-[#F6F4F0] dark:bg-[#F4F1EC] dark:text-[#0E0E0F]'
                        : 'border border-[#161616]/12 text-[#5A5751] hover:text-[#161616] dark:border-[#F4F1EC]/12 dark:text-[#A39E93] dark:hover:text-[#F4F1EC]'
                    }`}
                  >
                    Все ({IELTS_VOCAB_BANK.length})
                  </button>
                  {VOCAB_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setVocabCat(cat);
                        setCardIdx(0);
                        setFlipped(false);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        vocabCat === cat
                          ? 'bg-[#161616] text-[#F6F4F0] dark:bg-[#F4F1EC] dark:text-[#0E0E0F]'
                          : 'border border-[#161616]/12 text-[#5A5751] hover:text-[#161616] dark:border-[#F4F1EC]/12 dark:text-[#A39E93] dark:hover:text-[#F4F1EC]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 text-xs text-[#5A5751] dark:text-[#A39E93]">
                  <span className="font-mono-tabular">
                    На повторение: <strong className="text-[#B83B5E] dark:text-[#E47A96]">{dueCount}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleResetSrs}
                    className="inline-flex items-center gap-1 hover:text-[#161616] dark:hover:text-[#F4F1EC] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Сброс</span>
                  </button>
                </div>
              </div>

              <div className="mx-auto max-w-2xl space-y-4">
                <button
                  type="button"
                  onClick={() => setFlipped((v) => !v)}
                  className="w-full text-left rounded-2xl border border-[#161616]/12 bg-[#FCFBF8] dark:border-[#F4F1EC]/12 dark:bg-[#151517] p-7 sm:p-10 min-h-[260px] flex flex-col justify-between transition-colors hover:border-[#B83B5E]/40 dark:hover:border-[#E47A96]/40 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5A5751] dark:text-[#8A8680]">
                    <span className="font-mono-tabular text-[#B83B5E] dark:text-[#E47A96]">
                      {currentCard.category}
                    </span>
                    <span className="font-mono-tabular">
                      {(cardIdx % vocabDeck.length) + 1} / {vocabDeck.length}
                    </span>
                  </div>

                  {!flipped ? (
                    <div className="py-8 text-center space-y-3">
                      <p className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#161616] dark:text-[#F4F1EC]">
                        {currentCard.term}
                      </p>
                      <p className="text-xs text-[#5A5751] dark:text-[#8A8680]">
                        Нажмите на карточку, чтобы увидеть перевод и пример Band 8+
                      </p>
                    </div>
                  ) : (
                    <div className="py-4 space-y-4">
                      <div>
                        <p className="font-display text-xl sm:text-2xl font-bold text-[#161616] dark:text-[#F4F1EC]">
                          {currentCard.term}
                        </p>
                        <p className="mt-1 text-base font-medium text-[#B83B5E] dark:text-[#E47A96]">
                          {currentCard.ru}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#F6F4F0] dark:bg-[#0E0E0F] p-3.5 text-sm space-y-1.5">
                        <p className="text-[#161616] dark:text-[#F4F1EC] leading-relaxed">
                          «{currentCard.example}»
                        </p>
                        <p className="text-xs text-[#5A5751] dark:text-[#8A8680]">
                          Вместо базового (Band 6): <span className="line-through">{currentCard.band6}</span>
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-[#5A5751] dark:text-[#8A8680]">
                    <span>0 токенов · интервальное повторение SM-2</span>
                    <span>{flipped ? 'Оцените, насколько легко вспомнили' : 'Показать ответ'}</span>
                  </div>
                </button>

                {flipped ? (
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { q: 'again' as const, label: 'Снова', hint: '1 мин', cls: 'border-rose-500/40 text-rose-600 dark:text-rose-400' },
                      { q: 'hard' as const, label: 'Трудно', hint: '1 дн', cls: 'border-amber-500/40 text-amber-700 dark:text-amber-300' },
                      { q: 'good' as const, label: 'Хорошо', hint: '3 дн', cls: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300' },
                      { q: 'easy' as const, label: 'Легко', hint: '4+ дн', cls: 'border-[#161616]/20 dark:border-[#F4F1EC]/20' },
                    ].map((btn) => (
                      <button
                        key={btn.q}
                        type="button"
                        onClick={() => handleRateVocab(btn.q)}
                        className={`rounded-xl border bg-[#FCFBF8] dark:bg-[#151517] py-2.5 px-2 text-center hover:bg-[#EDEAE3]/60 dark:hover:bg-[#1D1D21] transition-colors cursor-pointer ${btn.cls}`}
                      >
                        <span className="block text-sm font-semibold">{btn.label}</span>
                        <span className="block font-mono-tabular text-[11px] opacity-75">{btn.hint}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2 text-xs text-[#5A5751] dark:text-[#8A8680]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#B83B5E] dark:text-[#E47A96]" />
                    <span>Прогресс сохраняется локально в этом браузере</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </PageTransition>
    </div>
  );
}
