import { useEffect, useMemo, useRef, useState } from 'react';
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
  Volume2,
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
  maskVocabTermInExample,
  type VocabCategory,
} from '../data/ieltsVocabBank';
import type { EvaluationResult } from '../types/ielts';
import { EvaluationPanel } from './EvaluationPanel';
import { FocusFloatingPill } from './FocusModeControls';
import { AppButton, AppHeader, PageTransition, SurfaceCard } from './ui/DesignSystem';
import { useFocusMode } from '../lib/focusMode';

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

const DRILL_DRAFT_STORAGE_KEY = 'easy9band_writing_drill_drafts_v2';

interface StoredDrillDrafts {
  variantId?: string;
  drafts: Partial<Record<WritingDrillPart, string>>;
}

function loadDrillDraftState(): StoredDrillDrafts {
  try {
    const raw = localStorage.getItem(DRILL_DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDrillDrafts>;
      if (parsed && typeof parsed === 'object' && parsed.drafts && typeof parsed.drafts === 'object') {
        return {
          variantId: typeof parsed.variantId === 'string' ? parsed.variantId : undefined,
          drafts: parsed.drafts,
        };
      }
    }
  } catch {
    // ignore
  }
  return { drafts: {} };
}

function saveDrillDraftState(state: StoredDrillDrafts): void {
  try {
    localStorage.setItem(DRILL_DRAFT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function formatIntervalHint(days: number): string {
  if (days <= 0) return '1 мин';
  if (days === 1) return '1 дн';
  return `${days} дн`;
}

function speakEnglishPhrase(text: string, accent: 'en-GB' | 'en-US') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = accent;
    utter.rate = 0.94;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase())) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

export function PracticeHubScreen({
  theme,
  onToggleTheme,
  onExit,
  onStartShortReading,
}: PracticeHubScreenProps) {
  const [tab, setTab] = useState<PracticeTab>('reading');

  // Writing micro-drill state (persisted together with variantId so drafts always match their prompt/chart)
  const [initialDrillState] = useState<StoredDrillDrafts>(() => loadDrillDraftState());
  const [drillId, setDrillId] = useState<WritingDrillPart>('task1_intro_overview');
  const [variantIdx, setVariantIdx] = useState<number>(() => {
    if (initialDrillState.variantId) {
      const foundIdx = WRITING_VARIANTS.findIndex((v) => v.id === initialDrillState.variantId);
      if (foundIdx >= 0) return foundIdx;
    }
    return Math.floor(Math.random() * WRITING_VARIANTS.length);
  });
  const [draftsByDrill, setDraftsByDrill] = useState<Partial<Record<WritingDrillPart, string>>>(
    () => initialDrillState.drafts,
  );
  const currentVariantId = WRITING_VARIANTS[variantIdx % WRITING_VARIANTS.length].id;
  const draft = draftsByDrill[drillId] ?? '';
  const setDraft = (next: string) => {
    setDraftsByDrill((prev) => {
      const updated = { ...prev, [drillId]: next };
      saveDrillDraftState({ variantId: currentVariantId, drafts: updated });
      return updated;
    });
  };
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<EvaluationResult | null>(null);
  const evalRequestIdRef = useRef(0);

  // Vocab SRS state
  const [vocabCat, setVocabCat] = useState<VocabCategory | 'all'>('all');
  const [srs, setSrs] = useState<SrsMap>(() => loadSrs());
  const { isFocusMode } = useFocusMode();
  const [cardIdx, setCardIdx] = useState(0);
  const [srsTick, setSrsTick] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [clozeMode, setClozeMode] = useState(false);
  const [speechAccent, setSpeechAccent] = useState<'en-GB' | 'en-US'>('en-GB');

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const activeDrill = WRITING_DRILLS.find((d) => d.id === drillId) ?? WRITING_DRILLS[0];
  const writingVariant = WRITING_VARIANTS[variantIdx % WRITING_VARIANTS.length];
  const activeTask = activeDrill.taskType === 'task1' ? writingVariant.task1 : writingVariant.task2;
  const wordCount = countEssayWords(draft);

  const handleSwitchDrill = (next: WritingDrillPart) => {
    evalRequestIdRef.current += 1;
    setDrillId(next);
    setEvaluating(false);
    setEvalResult(null);
    setEvalError(null);
  };

  const handleNextWritingTopic = () => {
    evalRequestIdRef.current += 1;
    const nextIdx = (variantIdx + 1) % WRITING_VARIANTS.length;
    const nextVariantId = WRITING_VARIANTS[nextIdx].id;
    setVariantIdx(nextIdx);
    setDraftsByDrill({});
    saveDrillDraftState({ variantId: nextVariantId, drafts: {} });
    setEvaluating(false);
    setEvalResult(null);
    setEvalError(null);
  };

  const handleEvaluateDrill = async () => {
    if (evaluating) return;
    const reqId = ++evalRequestIdRef.current;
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
      if (reqId !== evalRequestIdRef.current) return;
      setEvalResult(res);
    } catch (err) {
      if (reqId !== evalRequestIdRef.current) return;
      setEvalError(err instanceof Error ? err.message : 'Не удалось проверить ответ.');
    } finally {
      if (reqId === evalRequestIdRef.current) {
        setEvaluating(false);
      }
    }
  };

  // Re-surface short-interval ("again" = 1 min) cards automatically when their due time arrives
  useEffect(() => {
    const now = Date.now();
    let soonestMs = Number.POSITIVE_INFINITY;
    for (const entry of Object.values(srs)) {
      if (entry.nextDueAt > now && entry.nextDueAt - now <= 5 * 60 * 1000) {
        soonestMs = Math.min(soonestMs, entry.nextDueAt - now);
      }
    }
    if (!Number.isFinite(soonestMs)) return;
    const id = window.setTimeout(() => setSrsTick((t) => t + 1), soonestMs + 150);
    return () => window.clearTimeout(id);
  }, [srs, srsTick]);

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
  }, [vocabCat, srs, srsTick]);

  const dueCount = useMemo(() => {
    const now = Date.now();
    return vocabDeck.filter((c) => (srs[c.id]?.nextDueAt ?? 0) <= now).length;
  }, [vocabDeck, srs, srsTick]);

  const masteredCount = useMemo(
    () => vocabDeck.filter((c) => (srs[c.id]?.reps ?? 0) >= 2).length,
    [vocabDeck, srs],
  );

  // vocabDeck is always sorted ascending by nextDueAt, so rating moves the current card back and index 0 holds the next card
  const effectiveIdx = dueCount > 0 ? 0 : cardIdx % Math.max(1, vocabDeck.length);
  const currentCard = vocabDeck[effectiveIdx];

  const handleRateVocab = (quality: 'again' | 'hard' | 'good' | 'easy') => {
    if (!currentCard) return;
    const nextMap: SrsMap = {
      ...srs,
      [currentCard.id]: rateCard(srs[currentCard.id], quality),
    };
    setSrs(nextMap);
    saveSrs(nextMap);
    setFlipped(false);
    setCardIdx(0);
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
        <main
          className={`w-full max-w-5xl mx-auto px-5 sm:px-8 font-reading ${
            isFocusMode ? 'py-5 sm:py-8 space-y-6' : 'py-10 sm:py-14 space-y-9'
          }`}
        >
          {!isFocusMode && (
          <div className="space-y-2.5">
            <p className="font-mono-tabular text-xs text-[#8F1D22] dark:text-[#DF6C70]">
              Короткие сессии · 5–20 мин
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-[-0.02em] text-[#1F1B16] dark:text-[#EFE9DE]">
              Тренировка
            </h1>
            <p className="text-sm sm:text-base text-[#584F45] dark:text-[#ADA69B] max-w-2xl">
              Короткие сессии на 5–20 минут: один академический текст Reading, отработка отдельных абзацев Writing и словарь Band 8+ по методу интервального повторения.
            </p>
          </div>
          )}

          {/* Tabs (hidden in Concentration Mode so only the active drill/cards stay on screen) */}
          {!isFocusMode && (
          <div
            role="tablist"
            aria-label="Режимы тренировки"
            className="inline-flex flex-wrap items-center gap-1 rounded-[8px] border border-[#1F1B16]/12 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-1"
          >
            {[
              { id: 'reading' as const, label: 'Короткий Reading · 20 мин', icon: BookOpen },
              { id: 'writing' as const, label: 'Writing по частям', icon: PenTool },
              { id: 'vocab' as const, label: 'Словарь IELTS · Карточки', icon: Layers },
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
                  className={`inline-flex items-center gap-2 rounded-[6px] px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                      : 'text-[#584F45] hover:text-[#1F1B16] hover:bg-[#EFE9DF] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE] dark:hover:bg-[#262421]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          )}

          {/* TAB 1: SHORT READING (1 PASSAGE · 20 MIN) */}
          {tab === 'reading' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    partIndex: -1,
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
                    className="flex flex-col justify-between gap-5 hover:border-[#1F1B16]/35 dark:hover:border-[#EFE9DE]/25 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#6C6357] dark:text-[#90897E]">
                        {card.badge}
                      </span>
                      <h2 className="font-editorial text-lg font-medium">
                        {card.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#584F45] dark:text-[#ADA69B] leading-relaxed">
                        {card.desc}
                      </p>
                    </div>
                    <AppButton
                      variant={card.accent ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() =>
                        onStartShortReading(
                          card.partIndex === -1 ? Math.floor(Math.random() * 3) : card.partIndex,
                        )
                      }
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
                  onRetry={() => void handleEvaluateDrill()}
                  feedbackContext={`practice-${activeDrill.id}`}
                />
              )}
            </div>
          )}

          {/* TAB 3: IELTS VOCAB FLASHCARDS / SRS (0 TOKENS) */}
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

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#584F45] dark:text-[#ADA69B]">
                  <span className="font-mono-tabular">
                    К повтору:{' '}
                    <strong className="text-[#1F1B16] dark:text-[#EFE9DE]">{dueCount}</strong>
                    {' · '}Освоено:{' '}
                    <strong className="text-[#1F7A4A] dark:text-[#4CC38A]">
                      {masteredCount}/{vocabDeck.length}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setClozeMode((v) => !v);
                      setFlipped(false);
                    }}
                    className={`rounded-[6px] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      clozeMode
                        ? 'border-[#8F1D22] bg-[#8F1D22]/10 text-[#8F1D22] dark:border-[#DF6C70] dark:bg-[#DF6C70]/15 dark:text-[#DF6C70]'
                        : 'border-[#1F1B16]/14 text-[#584F45] hover:text-[#1F1B16] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B]'
                    }`}
                  >
                    {clozeMode ? 'Режим: Контекст (пропуск)' : 'Режим: Карточка'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpeechAccent((a) => (a === 'en-GB' ? 'en-US' : 'en-GB'))}
                    className="rounded-[6px] border border-[#1F1B16]/14 px-2 py-1 font-mono-tabular text-[11px] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:hover:bg-[#262421] cursor-pointer"
                    title="Акцент бесплатной озвучки браузера"
                  >
                    {speechAccent === 'en-GB' ? 'UK 🔊' : 'US 🔊'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetSrs}
                    className="inline-flex items-center gap-1 hover:text-[#1F1B16] dark:hover:text-[#EFE9DE] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Сброс</span>
                  </button>
                </div>
              </div>

              {dueCount === 0 && (
                <div className="mx-auto max-w-2xl rounded-[8px] border border-[#1F7A4A]/30 bg-[#1F7A4A]/10 px-4 py-2.5 text-xs text-[#1F7A4A] dark:border-[#4CC38A]/30 dark:bg-[#4CC38A]/12 dark:text-[#4CC38A] flex items-center justify-between gap-2">
                  <span>Все запланированные на сегодня карточки повторены! Ниже можно продолжить тренировку вне очереди.</span>
                </div>
              )}

              <div className="mx-auto max-w-2xl space-y-4">
                <div className="studio-panel w-full text-left rounded-[10px] border border-[#1F1B16]/14 bg-[#FDFBF7] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] p-7 sm:p-9 min-h-[280px] flex flex-col justify-between transition-colors">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6C6357] dark:text-[#90897E]">
                    <span className="font-mono-tabular uppercase tracking-[0.14em] text-[10px] font-semibold text-[#8F1D22] dark:text-[#DF6C70]">
                      {currentCard.category}
                    </span>
                    <div className="flex items-center gap-2">
                      {(!clozeMode || flipped) && (
                        <button
                          type="button"
                          onClick={() => speakEnglishPhrase(flipped ? currentCard.example : currentCard.term, speechAccent)}
                          title="Озвучить в браузере (0 токенов)"
                          className="inline-flex items-center gap-1 rounded-[6px] border border-[#1F1B16]/14 px-2 py-1 text-[11px] font-medium text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#EFE9DE] dark:hover:bg-[#262421] cursor-pointer"
                        >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>{flipped ? 'Пример' : 'Озвучить'}</span>
                      </button>
                      )}
                      <span className="font-mono-tabular">
                        {effectiveIdx + 1} / {vocabDeck.length}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFlipped((v) => !v)}
                    className="w-full text-left py-6 cursor-pointer focus-visible:outline-none"
                  >
                    {!flipped ? (
                      clozeMode ? (
                        <div className="space-y-3 text-center">
                          <p className="text-xs font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                            Подставьте академическую фразу (Band 8+) вместо «{currentCard.band6}»:
                          </p>
                          <p className="font-reading text-lg sm:text-xl leading-relaxed text-[#1F1B16] dark:text-[#EFE9DE]">
                            «{maskVocabTermInExample(currentCard)}»
                          </p>
                          <p className="text-sm text-[#584F45] dark:text-[#ADA69B]">
                            Подсказка: {currentCard.ru}
                          </p>
                        </div>
                      ) : (
                        <div className="py-4 text-center space-y-3">
                          <p className="font-editorial text-2xl sm:text-3xl font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                            {currentCard.term}
                          </p>
                          <p className="font-mono-tabular text-[11px] text-[#6C6357] dark:text-[#90897E]">
                            Нажмите на карточку, чтобы увидеть перевод и пример Band 8+
                          </p>
                        </div>
                      )
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <p className="font-editorial text-xl sm:text-2xl font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                            {currentCard.term}
                          </p>
                          <p className="mt-1 text-base font-medium text-[#584F45] dark:text-[#ADA69B]">
                            {currentCard.ru}
                          </p>
                        </div>

                        <div className="rounded-[8px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-4 text-sm space-y-1.5">
                          <p className="text-[#1F1B16] dark:text-[#EFE9DE] leading-relaxed">
                            «{currentCard.example}»
                          </p>
                          <p className="text-xs text-[#6C6357] dark:text-[#90897E]">
                            Вместо базового (Band 6): <span className="line-through">{currentCard.band6}</span>
                          </p>
                        </div>
                      </div>
                    )}
                  </button>

                  <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#6C6357] dark:text-[#90897E]">
                    <span>0 токенов · SM-2</span>
                    <span>{flipped ? 'Оцените, насколько легко вспомнили' : 'Нажмите, чтобы перевернуть'}</span>
                  </div>
                </div>

                {flipped ? (
                  <div className="grid grid-cols-4 gap-2">
                    {([
                      { q: 'again' as const, label: 'Снова', cls: 'border-rose-500/35 text-rose-600 dark:text-rose-400' },
                      { q: 'hard' as const, label: 'Трудно', cls: 'border-amber-500/35 text-amber-700 dark:text-amber-300' },
                      { q: 'good' as const, label: 'Хорошо', cls: 'border-emerald-500/35 text-emerald-700 dark:text-emerald-300' },
                      { q: 'easy' as const, label: 'Легко', cls: 'border-[#1F1B16]/20 dark:border-[#EFE9DE]/20 text-[#1F1B16] dark:text-[#EFE9DE]' },
                    ]).map((btn) => {
                      const nextDays = rateCard(srs[currentCard.id], btn.q).intervalDays;
                      return (
                        <button
                          key={btn.q}
                          type="button"
                          onClick={() => handleRateVocab(btn.q)}
                          className={`rounded-[8px] border bg-[#FDFBF7] dark:bg-[#1C1A18] py-2.5 px-2 text-center hover:bg-[#EFE9DF] dark:hover:bg-[#262421] transition-colors cursor-pointer ${btn.cls}`}
                        >
                          <span className="block text-xs font-semibold">
                            {btn.label}
                          </span>
                          <span className="block font-mono-tabular text-[11px] opacity-75">
                            {formatIntervalHint(nextDays)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2 text-xs text-[#6C6357] dark:text-[#90897E]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1F1B16] dark:text-[#EFE9DE]" />
                    <span>Прогресс сохраняется локально · {IELTS_VOCAB_BANK.length} академических карточек</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </PageTransition>

      <FocusFloatingPill>
        <div className="flex items-center gap-0.5">
          {(
            [
              { id: 'reading' as const, short: 'Reading' },
              { id: 'writing' as const, short: 'Writing' },
              { id: 'vocab' as const, short: 'Словарь' },
            ]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[#8F1D22] text-white dark:bg-[#DF6C70] dark:text-[#161513]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {item.short}
            </button>
          ))}
        </div>
      </FocusFloatingPill>
    </div>
  );
}
