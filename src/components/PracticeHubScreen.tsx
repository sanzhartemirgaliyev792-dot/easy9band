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
    <div className="min-h-screen flex flex-col studio-backdrop text-[var(--text-primary)] transition-colors">
      <AppHeader
        maxWidthClass="max-w-5xl"
        theme={theme}
        onToggleTheme={onToggleTheme}
        left={
          <AppButton variant="secondary" size="sm" onClick={onExit}>
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Назад</span>
          </AppButton>
        }
      />

      <PageTransition transitionKey="practice-hub" className="w-full flex-1">
        <main className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-9">
          <div className="space-y-2.5">
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.28em] text-[#828691] dark:text-[#6B707B]">
              MICRO-SESSIONS · 5–20 MIN
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-[0.1em]">
              Тренировка
            </h1>
            <p className="text-sm sm:text-base text-[#5C606A] dark:text-[#989CA6] max-w-2xl">
              Короткие сессии на 5–20 минут: один академический текст Reading, отработка отдельных абзацев Writing и словарь Band 8+ по методу интервального повторения.
            </p>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Режимы тренировки"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-[4px] border border-[#17181B]/10 bg-white dark:border-[#ECEEEF]/[0.08] dark:bg-[#1D1F23] p-1.5"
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
                  className={`font-display inline-flex items-center gap-2 rounded-[3px] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                      : 'text-[#5C606A] hover:text-[#17181B] dark:text-[#8E929C] dark:hover:text-[#ECEEEF]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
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
                    badge: '.00 · Случайный',
                    title: 'Любой текст',
                    desc: 'Случайный отрывок из 18 академических статей · 20 минут.',
                    accent: true,
                  },
                  {
                    partIndex: 0,
                    badge: '.01 · Part 1',
                    title: 'Базовый уровень',
                    desc: 'Фактические тексты, TFNG и заполнение пропусков (13 вопросов).',
                  },
                  {
                    partIndex: 1,
                    badge: '.02 · Part 2',
                    title: 'Средний уровень',
                    desc: 'Подбор абзацев, matching и смысловые детали (13 вопросов).',
                  },
                  {
                    partIndex: 2,
                    badge: '.03 · Part 3',
                    title: 'Сложный уровень',
                    desc: 'Аргументативные статьи, YNNG и множественный выбор (14 вопросов).',
                  },
                ].map((card) => (
                  <SurfaceCard
                    key={card.badge}
                    className="flex flex-col justify-between gap-5 hover:border-[#17181B]/35 dark:hover:border-[#ECEEEF]/25 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#828691] dark:text-[#787C87]">
                        {card.badge}
                      </span>
                      <h2 className="font-display text-base font-bold uppercase tracking-[0.06em]">
                        {card.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#5C606A] dark:text-[#989CA6] leading-relaxed">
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
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </AppButton>
                  </SurfaceCard>
                ))}
              </div>
              <p className="text-xs text-[#828691] dark:text-[#6B707B]">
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
                      className={`text-left rounded-[3px] border p-4 space-y-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#17181B] bg-[#17181B] text-[#F2F3F5] dark:border-[#ECEEEF] dark:bg-[#ECEEEF] dark:text-[#141518]'
                          : 'border-[#17181B]/10 bg-white hover:border-[#17181B]/30 dark:border-[#ECEEEF]/[0.08] dark:bg-[#1D1F23] dark:hover:border-[#ECEEEF]/25'
                      }`}
                    >
                      <p className="font-display text-xs font-bold uppercase tracking-[0.08em]">
                        {d.title}
                      </p>
                      <p
                        className={`font-mono-tabular text-xs ${
                          active
                            ? 'opacity-75'
                            : 'text-[#5C606A] dark:text-[#989CA6]'
                        }`}
                      >
                        {d.targetWords} · {d.timeHint}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <SurfaceCard className="lg:col-span-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#828691] dark:text-[#8E929C]">
                      {activeDrill.title}
                    </span>
                    <AppButton variant="ghost" size="sm" onClick={handleNextWritingTopic}>
                      <Shuffle className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>Другая тема</span>
                    </AppButton>
                  </div>

                  <p className="text-sm whitespace-pre-line leading-relaxed text-[#17181B] dark:text-[#ECEEEF]">
                    {activeTask.prompt}
                  </p>

                  {activeTask.imageSrc && (
                    <div className="rounded-[3px] border border-[#17181B]/10 bg-white p-3">
                      <img
                        src={activeTask.imageSrc}
                        alt={activeTask.imageAlt ?? 'Task 1 chart'}
                        className="w-full h-auto max-h-64 object-contain"
                      />
                    </div>
                  )}

                  <div className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] p-3.5 text-xs text-[#5C606A] dark:text-[#989CA6] leading-relaxed">
                    <strong className="text-[#17181B] dark:text-[#ECEEEF]">Критерий IELTS: </strong>
                    {activeDrill.tip}
                  </div>
                </SurfaceCard>

                <SurfaceCard className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#17181B] dark:text-[#ECEEEF]">
                      Ваш абзац ({activeDrill.targetWords})
                    </span>
                    <span className="font-mono-tabular text-[#5C606A] dark:text-[#989CA6]">
                      Слов: <strong className="text-[#17181B] dark:text-[#ECEEEF]">{wordCount}</strong>
                    </span>
                  </div>

                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={9}
                    placeholder="Напишите только выбранный фрагмент на английском…"
                    className="w-full rounded-[3px] border border-[#17181B]/15 bg-[#F2F3F5] p-4 text-sm sm:text-base leading-relaxed text-[#17181B] placeholder:text-[#828691] focus:border-[#17181B] focus:bg-white focus:outline-none dark:border-[#ECEEEF]/12 dark:bg-[#141518] dark:text-[#ECEEEF] dark:placeholder:text-[#656973] dark:focus:border-[#ECEEEF]/50 transition-colors resize-y"
                  />

                  {evalError && (
                    <p className="text-xs text-rose-500 dark:text-rose-400" role="alert">
                      {evalError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#828691] dark:text-[#6B707B]">
                      Оценка Band + 2–3 правки + эталон Band 8.5+
                    </span>
                    <AppButton
                      variant="primary"
                      disabled={evaluating || wordCount < 15}
                      onClick={() => void handleEvaluateDrill()}
                    >
                      {evaluating ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Проверяем…</span>
                        </>
                      ) : (
                        <>
                          <span>Проверить абзац</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                        </>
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
                    className={`font-display rounded-[3px] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                      vocabCat === 'all'
                        ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                        : 'border border-[#17181B]/12 text-[#5C606A] hover:text-[#17181B] dark:border-[#ECEEEF]/12 dark:text-[#989CA6] dark:hover:text-[#ECEEEF]'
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
                      className={`font-display rounded-[3px] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                        vocabCat === cat
                          ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                          : 'border border-[#17181B]/12 text-[#5C606A] hover:text-[#17181B] dark:border-[#ECEEEF]/12 dark:text-[#989CA6] dark:hover:text-[#ECEEEF]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 text-xs text-[#5C606A] dark:text-[#989CA6]">
                  <span className="font-mono-tabular">
                    На повторение:{' '}
                    <strong className="text-[#17181B] dark:text-[#ECEEEF]">{dueCount}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleResetSrs}
                    className="inline-flex items-center gap-1 hover:text-[#17181B] dark:hover:text-[#ECEEEF] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Сброс</span>
                  </button>
                </div>
              </div>

              <div className="mx-auto max-w-2xl space-y-4">
                <button
                  type="button"
                  onClick={() => setFlipped((v) => !v)}
                  className="studio-panel w-full text-left rounded-[4px] border border-[#17181B]/12 bg-white dark:border-[#ECEEEF]/10 dark:bg-[#1D1F23] p-8 sm:p-10 min-h-[270px] flex flex-col justify-between transition-colors hover:border-[#17181B]/35 dark:hover:border-[#ECEEEF]/28 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#828691] dark:text-[#6B707B]">
                    <span className="font-display uppercase tracking-[0.18em] text-[10px] font-semibold text-[#17181B] dark:text-[#ECEEEF]">
                      {currentCard.category}
                    </span>
                    <span className="font-mono-tabular">
                      {(cardIdx % vocabDeck.length) + 1} / {vocabDeck.length}
                    </span>
                  </div>

                  {!flipped ? (
                    <div className="py-8 text-center space-y-3">
                      <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.02em] text-[#17181B] dark:text-[#ECEEEF]">
                        {currentCard.term}
                      </p>
                      <p className="font-display text-[10px] uppercase tracking-[0.2em] text-[#828691] dark:text-[#6B707B]">
                        Нажмите, чтобы увидеть перевод и пример Band 8+
                      </p>
                    </div>
                  ) : (
                    <div className="py-4 space-y-4">
                      <div>
                        <p className="font-display text-xl sm:text-2xl font-extrabold text-[#17181B] dark:text-[#ECEEEF]">
                          {currentCard.term}
                        </p>
                        <p className="mt-1 text-base font-medium text-[#5C606A] dark:text-[#D5D8DE]">
                          {currentCard.ru}
                        </p>
                      </div>

                      <div className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] p-4 text-sm space-y-1.5">
                        <p className="text-[#17181B] dark:text-[#ECEEEF] leading-relaxed">
                          «{currentCard.example}»
                        </p>
                        <p className="text-xs text-[#828691] dark:text-[#787C87]">
                          Вместо базового (Band 6): <span className="line-through">{currentCard.band6}</span>
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#828691] dark:text-[#6B707B]">
                    <span>0 токенов · SM-2</span>
                    <span>{flipped ? 'Оцените сложность' : 'Показать ответ'}</span>
                  </div>
                </button>

                {flipped ? (
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { q: 'again' as const, label: 'Снова', hint: '1 мин', cls: 'border-rose-500/35 text-rose-600 dark:text-rose-400' },
                      { q: 'hard' as const, label: 'Трудно', hint: '1 дн', cls: 'border-amber-500/35 text-amber-700 dark:text-amber-300' },
                      { q: 'good' as const, label: 'Хорошо', hint: '3 дн', cls: 'border-emerald-500/35 text-emerald-700 dark:text-emerald-300' },
                      { q: 'easy' as const, label: 'Легко', hint: '4+ дн', cls: 'border-[#17181B]/20 dark:border-[#ECEEEF]/20 text-[#17181B] dark:text-[#ECEEEF]' },
                    ].map((btn) => (
                      <button
                        key={btn.q}
                        type="button"
                        onClick={() => handleRateVocab(btn.q)}
                        className={`rounded-[3px] border bg-white dark:bg-[#1D1F23] py-2.5 px-2 text-center hover:bg-[#F2F3F5] dark:hover:bg-[#25282E] transition-colors cursor-pointer ${btn.cls}`}
                      >
                        <span className="block font-display text-xs font-bold uppercase tracking-[0.1em]">
                          {btn.label}
                        </span>
                        <span className="block font-mono-tabular text-[11px] opacity-75">{btn.hint}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2 text-xs text-[#828691] dark:text-[#6B707B]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#17181B] dark:text-[#ECEEEF]" />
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
