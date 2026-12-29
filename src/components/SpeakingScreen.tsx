import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  MessageSquare,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  SPEAKING_PART1_BANK,
  SPEAKING_PART2_BANK,
  type SpeakingCueCardTopic,
  type SpeakingPart1Topic,
} from '../data/speakingBank';
import { pickUnseen } from '../lib/topicBag';
import { useNowTick } from '../lib/useExamProtection';
import { AppButton, PageTransition, SurfaceCard } from './ui/DesignSystem';
import { FocusFloatingPill } from './FocusModeControls';
import { SpeakingRecorder } from './SpeakingRecorder';
import { useFocusMode } from '../lib/focusMode';

type SpeakingPart = 'part1' | 'part2' | 'part3';

const PREP_SECONDS = 60;
const SPEAK_SECONDS = 120;

function pickPart1Topic(avoidId?: string): SpeakingPart1Topic {
  const id = pickUnseen(
    SPEAKING_PART1_BANK.map((t) => t.id),
    'speaking_part1',
    avoidId,
  );
  return SPEAKING_PART1_BANK.find((t) => t.id === id) ?? SPEAKING_PART1_BANK[0];
}

function pickCueCardTopic(avoidId?: string): SpeakingCueCardTopic {
  const id = pickUnseen(
    SPEAKING_PART2_BANK.map((t) => t.id),
    'speaking_part2',
    avoidId,
  );
  return SPEAKING_PART2_BANK.find((t) => t.id === id) ?? SPEAKING_PART2_BANK[0];
}

function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SpeakingScreen() {
  const { isFocusMode } = useFocusMode();
  const [activePart, setActivePart] = useState<SpeakingPart>('part1');
  const [part1Topic, setPart1Topic] = useState<SpeakingPart1Topic>(() => pickPart1Topic());
  const [cueTopic, setCueTopic] = useState<SpeakingCueCardTopic>(() => pickCueCardTopic());
  const [questionsHidden, setQuestionsHidden] = useState(false);

  const [prepEndsAt, setPrepEndsAt] = useState<number | null>(null);
  const [prepPausedSec, setPrepPausedSec] = useState<number>(PREP_SECONDS);

  const [speakEndsAt, setSpeakEndsAt] = useState<number | null>(null);
  const [speakPausedSec, setSpeakPausedSec] = useState<number>(SPEAK_SECONDS);
  const [followUpUnlocked, setFollowUpUnlocked] = useState(false);
  const [prepNotes, setPrepNotes] = useState('');

  const anyTimerRunning = prepEndsAt !== null || speakEndsAt !== null;
  const now = useNowTick(anyTimerRunning, 250);

  const prepSecondsLeft =
    prepEndsAt !== null
      ? Math.min(prepPausedSec, Math.max(0, Math.ceil((prepEndsAt - now) / 1000)))
      : prepPausedSec;

  const speakSecondsLeft =
    speakEndsAt !== null
      ? Math.min(speakPausedSec, Math.max(0, Math.ceil((speakEndsAt - now) / 1000)))
      : speakPausedSec;

  useEffect(() => {
    if (prepEndsAt !== null && prepSecondsLeft === 0) {
      setPrepEndsAt(null);
      setPrepPausedSec(0);
      if (speakEndsAt === null && speakPausedSec > 0 && !followUpUnlocked) {
        setSpeakEndsAt(Date.now() + speakPausedSec * 1000);
      }
    }
  }, [prepEndsAt, prepSecondsLeft, speakEndsAt, speakPausedSec, followUpUnlocked]);

  useEffect(() => {
    if (speakEndsAt !== null && speakSecondsLeft === 0) {
      setSpeakEndsAt(null);
      setSpeakPausedSec(0);
      setFollowUpUnlocked(true);
    }
  }, [speakEndsAt, speakSecondsLeft]);

  const resetPart2Timers = () => {
    setPrepEndsAt(null);
    setPrepPausedSec(PREP_SECONDS);
    setSpeakEndsAt(null);
    setSpeakPausedSec(SPEAK_SECONDS);
    setFollowUpUnlocked(false);
    setPrepNotes('');
  };

  const handleNewPart1Topic = () => {
    setPart1Topic((prev) => pickPart1Topic(prev.id));
  };

  const handleNewCueCard = () => {
    setCueTopic((prev) => pickCueCardTopic(prev.id));
    resetPart2Timers();
  };

  const handleRestartSeries = () => {
    setPart1Topic((prev) => pickPart1Topic(prev.id));
    setCueTopic((prev) => pickCueCardTopic(prev.id));
    resetPart2Timers();
    setActivePart('part1');
  };

  const handleTogglePrepTimer = () => {
    if (prepEndsAt !== null) {
      setPrepPausedSec(Math.max(0, Math.ceil((prepEndsAt - Date.now()) / 1000)));
      setPrepEndsAt(null);
      return;
    }
    if (prepPausedSec <= 0) return;
    if (speakEndsAt !== null) {
      setSpeakPausedSec(Math.max(0, Math.ceil((speakEndsAt - Date.now()) / 1000)));
      setSpeakEndsAt(null);
    }
    setPrepEndsAt(Date.now() + prepPausedSec * 1000);
  };

  const handleSkipPrepToAnswer = () => {
    setPrepEndsAt(null);
    setPrepPausedSec(0);
    setFollowUpUnlocked(false);
    setSpeakPausedSec(SPEAK_SECONDS);
    setSpeakEndsAt(Date.now() + SPEAK_SECONDS * 1000);
  };

  const handleToggleSpeakTimer = () => {
    if (speakEndsAt !== null) {
      setSpeakPausedSec(Math.max(0, Math.ceil((speakEndsAt - Date.now()) / 1000)));
      setSpeakEndsAt(null);
      return;
    }
    if (speakPausedSec <= 0) return;
    if (prepEndsAt !== null) {
      setPrepPausedSec(Math.max(0, Math.ceil((prepEndsAt - Date.now()) / 1000)));
      setPrepEndsAt(null);
    }
    setSpeakEndsAt(Date.now() + speakPausedSec * 1000);
  };

  const handleFinishSpeakingAnswer = () => {
    setSpeakEndsAt(null);
    setSpeakPausedSec(0);
    setFollowUpUnlocked(true);
  };

  return (
    <main
      className={`mx-auto w-full max-w-5xl flex-1 px-5 sm:px-8 font-reading ${
        isFocusMode ? 'py-4 sm:py-6 space-y-5' : 'py-8 sm:py-11 space-y-6'
      }`}
    >
      {/* Top Toolbar (hidden in Concentration Mode) */}
      {!isFocusMode && (
      <SurfaceCard className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-[#8F1D22] dark:text-[#DF6C70]">
              <Mic className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>IELTS Speaking · Part 1–3</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-normal tracking-[-0.02em] text-[#1F1B16] dark:text-[#EFE9DE]">
              Тренажёр Speaking
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AppButton
              variant={questionsHidden ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setQuestionsHidden((prev) => !prev)}
              aria-pressed={questionsHidden}
            >
              {questionsHidden ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Показать вопросы</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Скрыть вопросы</span>
                </>
              )}
            </AppButton>

            <AppButton variant="secondary" size="sm" onClick={handleRestartSeries}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Вся серия заново</span>
            </AppButton>
          </div>
        </div>

        {/* Part Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08]">
          <div
            role="tablist"
            aria-label="Части IELTS Speaking"
            className="grid grid-cols-3 gap-1 rounded-[3px] border border-[#17181B]/12 bg-[#F2F3F5] p-1 w-full sm:w-auto dark:border-[#ECEEEF]/10 dark:bg-[#141518]"
          >
            {(
              [
                { id: 'part1', shortLabel: 'Part 1', suffix: ' · Интервью' },
                { id: 'part2', shortLabel: 'Part 2', suffix: ' · Cue Card' },
                { id: 'part3', shortLabel: 'Part 3', suffix: ' · Дискуссия' },
              ] as const
            ).map((tab) => {
              const active = activePart === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActivePart(tab.id)}
                  className={`apple-press font-display min-h-[36px] min-w-0 rounded-[2px] px-2 sm:px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] sm:tracking-[0.14em] cursor-pointer whitespace-nowrap truncate select-none ${
                    active
                      ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                      : 'text-[#5C606A] hover:text-[#17181B] dark:text-[#8E929C] dark:hover:text-[#ECEEEF]'
                  }`}
                >
                  {tab.shortLabel}
                  <span className="hidden sm:inline">{tab.suffix}</span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#828691] dark:text-[#6B707B]">
            Part 3 автоматически связан с карточкой Part 2
          </p>
        </div>
      </SurfaceCard>
      )}

      {/* Active Part Panel */}
      <PageTransition transitionKey={activePart}>
        {activePart === 'part1' && (
          <SurfaceCard className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08]">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-[#828691] dark:text-[#787C87]">
                  <span className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">PART 1</span>
                  <span aria-hidden="true">/</span>
                  <span>Знакомство и повседневные темы</span>
                  <span aria-hidden="true">/</span>
                  <span>4–5 мин</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#17181B] dark:text-[#ECEEEF]">
                  {questionsHidden
                    ? 'Тема выбрана (скрыта для ученика)'
                    : `${part1Topic.titleRu} · ${part1Topic.titleEn}`}
                </h2>
              </div>

              <AppButton variant="primary" size="sm" onClick={handleNewPart1Topic}>
                <Shuffle className="h-3.5 w-3.5" />
                <span>Новая тема</span>
              </AppButton>
            </div>

            {questionsHidden ? (
              <div className="rounded-[3px] border border-dashed border-[#17181B]/18 bg-[#F2F3F5] p-6 sm:p-8 text-center space-y-2 dark:border-[#ECEEEF]/16 dark:bg-[#141518]">
                <EyeOff className="h-6 w-6 mx-auto text-[#828691] dark:text-[#787C87]" />
                <p className="text-base font-semibold text-[#17181B] dark:text-[#ECEEEF]">
                  Вопросы скрыты — ученик отвечает на слух
                </p>
                <p className="text-sm text-[#5C606A] dark:text-[#989CA6] max-w-lg mx-auto">
                  Нажмите «Показать вопросы» в верхней панели, чтобы преподаватель или экзаменатор видел текст.
                </p>
              </div>
            ) : (
              <ol className="divide-y divide-[#17181B]/10 border-t border-b border-[#17181B]/10 dark:divide-[#ECEEEF]/[0.07] dark:border-[#ECEEEF]/[0.08]">
                {part1Topic.questions.map((question, idx) => (
                  <li key={question} className="flex items-start gap-4 py-4 px-1">
                    <span className="font-mono-tabular text-xs font-semibold text-[#828691] dark:text-[#6B707B] mt-1 shrink-0">
                      .0{idx + 1}
                    </span>
                    <p className="text-base sm:text-[17px] leading-relaxed text-[#17181B] dark:text-[#ECEEEF]">
                      {question}
                    </p>
                  </li>
                ))}
              </ol>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs sm:text-sm text-[#5C606A] dark:text-[#989CA6]">
                Совет: отвечайте развёрнуто (2–4 предложения на каждый вопрос).
              </span>
              <AppButton variant="secondary" size="sm" onClick={() => setActivePart('part2')}>
                <span>К Part 2 (Cue Card)</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </AppButton>
            </div>
          </SurfaceCard>
        )}

        {activePart === 'part2' && (
          <div className="space-y-5">
            <SurfaceCard className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-[#828691] dark:text-[#787C87]">
                    <Clock className="h-3.5 w-3.5 text-[#17181B] dark:text-[#ECEEEF]" />
                    <span className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">PART 2</span>
                    <span aria-hidden="true">/</span>
                    <span>1 мин подготовка → 2 мин монолог</span>
                  </div>
                  <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#17181B] dark:text-[#ECEEEF]">
                    {questionsHidden ? 'Карточка скрыта (режим на слух)' : cueTopic.categoryRu}
                  </h2>
                </div>

                <AppButton variant="secondary" size="sm" onClick={handleNewCueCard}>
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Другая карточка</span>
                </AppButton>
              </div>

              {/* Dual Timers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className={`rounded-[3px] border p-5 space-y-3.5 transition-colors ${
                    prepEndsAt !== null
                      ? 'border-[#17181B] bg-[#17181B]/[0.04] dark:border-[#ECEEEF]/45 dark:bg-[#ECEEEF]/[0.05]'
                      : 'border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5C606A] dark:text-[#989CA6]">
                      Подготовка · 1 мин
                    </span>
                    <span
                      className={`font-mono-tabular text-3xl font-bold tracking-tight ${
                        prepSecondsLeft === 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[#17181B] dark:text-[#ECEEEF]'
                      }`}
                    >
                      {formatTimer(prepSecondsLeft)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <AppButton
                      variant={prepEndsAt !== null ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={handleTogglePrepTimer}
                      disabled={prepSecondsLeft === 0}
                    >
                      {prepEndsAt !== null ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Пауза</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>{prepSecondsLeft === 0 ? 'Готово' : 'Старт 1:00'}</span>
                        </>
                      )}
                    </AppButton>

                    <AppButton
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setPrepEndsAt(null);
                        setPrepPausedSec(PREP_SECONDS);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Сброс</span>
                    </AppButton>

                    <AppButton variant="ghost" size="sm" onClick={handleSkipPrepToAnswer}>
                      <span>Сразу ответ</span>
                    </AppButton>
                  </div>
                </div>

                <div
                  className={`rounded-[3px] border p-5 space-y-3.5 transition-colors ${
                    speakEndsAt !== null
                      ? 'border-[#17181B] bg-[#17181B]/[0.04] dark:border-[#ECEEEF]/45 dark:bg-[#ECEEEF]/[0.05]'
                      : followUpUnlocked
                        ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
                        : 'border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5C606A] dark:text-[#989CA6]">
                      Монолог · 2 мин
                    </span>
                    <span
                      className={`font-mono-tabular text-3xl font-bold tracking-tight ${
                        followUpUnlocked
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : speakSecondsLeft > 0 && speakSecondsLeft <= 20
                            ? 'text-amber-600 dark:text-amber-300'
                            : 'text-[#17181B] dark:text-[#ECEEEF]'
                      }`}
                    >
                      {formatTimer(speakSecondsLeft)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <AppButton
                      variant={speakEndsAt !== null ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={handleToggleSpeakTimer}
                      disabled={speakSecondsLeft === 0}
                    >
                      {speakEndsAt !== null ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Пауза</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>{speakSecondsLeft === 0 ? 'Завершено' : 'Старт 2:00'}</span>
                        </>
                      )}
                    </AppButton>

                    <AppButton
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSpeakEndsAt(null);
                        setSpeakPausedSec(SPEAK_SECONDS);
                        setFollowUpUnlocked(false);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Сброс</span>
                    </AppButton>

                    {!followUpUnlocked && (
                      <AppButton variant="secondary" size="sm" onClick={handleFinishSpeakingAnswer}>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Завершить</span>
                      </AppButton>
                    )}
                  </div>
                </div>
              </div>
            </SurfaceCard>

            <SurfaceCard className="space-y-5">
              {questionsHidden ? (
                <div className="rounded-[3px] border border-dashed border-[#17181B]/18 bg-[#F2F3F5] p-6 sm:p-8 text-center space-y-2 dark:border-[#ECEEEF]/16 dark:bg-[#141518]">
                  <EyeOff className="h-6 w-6 mx-auto text-[#828691] dark:text-[#787C87]" />
                  <p className="text-base font-medium text-[#17181B] dark:text-[#ECEEEF]">
                    Cue Card скрыт — ученик готовится и отвечает на слух
                  </p>
                  <p className="text-sm text-[#5C606A] dark:text-[#989CA6] max-w-lg mx-auto">
                    Таймеры подготовки и монолога выше продолжают работать. Нажмите «Показать вопросы», когда нужно
                    прочитать задание.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] p-6 space-y-4 dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518]">
                    <p className="font-display text-[10px] font-bold tracking-[0.26em] uppercase text-[#828691] dark:text-[#787C87]">
                      Cue Card
                    </p>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#17181B] dark:text-[#ECEEEF] leading-snug">
                      {cueTopic.cueTitle}
                    </h3>
                    <p className="text-sm font-medium text-[#5C606A] dark:text-[#989CA6]">You should say:</p>
                    <ul className="space-y-2 pl-5 list-disc text-base text-[#17181B] dark:text-[#ECEEEF]">
                      {cueTopic.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="speaking-prep-notes"
                      className="block font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#828691] dark:text-[#8E929C]"
                    >
                      Заметки для подготовки (необязательно)
                    </label>
                    <textarea
                      id="speaking-prep-notes"
                      rows={3}
                      value={prepNotes}
                      onChange={(e) => setPrepNotes(e.target.value)}
                      placeholder="Ключевые слова, примеры, детали истории (1 минута подготовки)…"
                      className="studio-underline-input w-full py-2.5 text-sm sm:text-base leading-relaxed text-[#17181B] placeholder:text-[#828691] dark:text-[#ECEEEF] dark:placeholder:text-[#656973]"
                    />
                  </div>
                </div>
              )}

              {followUpUnlocked && (
                <div className="rounded-[3px] border border-emerald-500/35 bg-emerald-500/[0.06] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                      <Sparkles className="h-4 w-4" />
                      <span className="font-display text-xs font-bold uppercase tracking-[0.12em]">
                        Ответ завершён · Follow-up вопросы (Part 2)
                      </span>
                    </div>
                    <AppButton variant="primary" size="sm" onClick={() => setActivePart('part3')}>
                      <span>К Part 3</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </AppButton>
                  </div>

                  {questionsHidden ? (
                    <p className="text-sm text-[#5C606A] dark:text-[#989CA6]">
                      Follow-up вопросы открыты, но скрыты режимом экзаменатора. Нажмите «Показать вопросы», чтобы увидеть их.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {cueTopic.followUpQuestions.map((fq, idx) => (
                        <li
                          key={fq}
                          className="flex items-start gap-3 rounded-[2px] bg-white px-4 py-3 text-sm sm:text-base text-[#17181B] border border-emerald-500/25 dark:bg-[#141518] dark:text-[#ECEEEF]"
                        >
                          <span className="font-mono-tabular text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
                            .0{idx + 1}
                          </span>
                          <span>{fq}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </SurfaceCard>
          </div>
        )}

        {activePart === 'part3' && (
          <SurfaceCard className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08]">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-[#828691] dark:text-[#787C87]">
                  <MessageSquare className="h-3.5 w-3.5 text-[#17181B] dark:text-[#ECEEEF]" />
                  <span className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">PART 3</span>
                  <span aria-hidden="true">/</span>
                  <span>Дискуссия по теме Part 2</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#17181B] dark:text-[#ECEEEF]">
                  {questionsHidden ? 'Вопросы Part 3 скрыты для ученика' : cueTopic.part3ThemeRu}
                </h2>
                {!questionsHidden && (
                  <p className="text-sm text-[#5C606A] dark:text-[#989CA6]">
                    Связь с Cue Card: {cueTopic.cueTitle}
                  </p>
                )}
              </div>

              <AppButton variant="secondary" size="sm" onClick={handleNewCueCard}>
                <Shuffle className="h-3.5 w-3.5" />
                <span>Другая тема Part 2 + 3</span>
              </AppButton>
            </div>

            {questionsHidden ? (
              <div className="rounded-[3px] border border-dashed border-[#17181B]/18 bg-[#F2F3F5] p-6 sm:p-8 text-center space-y-2 dark:border-[#ECEEEF]/16 dark:bg-[#141518]">
                <EyeOff className="h-6 w-6 mx-auto text-[#828691] dark:text-[#787C87]" />
                <p className="text-base font-medium text-[#17181B] dark:text-[#ECEEEF]">
                  Вопросы скрыты — ученик отвечает на слух
                </p>
                <p className="text-sm text-[#5C606A] dark:text-[#989CA6] max-w-lg mx-auto">
                  Нажмите «Показать вопросы», чтобы экзаменатор видел вопросы Part 3.
                </p>
              </div>
            ) : (
              <ol className="divide-y divide-[#17181B]/10 border-t border-b border-[#17181B]/10 dark:divide-[#ECEEEF]/[0.07] dark:border-[#ECEEEF]/[0.08]">
                {cueTopic.part3Questions.map((question, idx) => (
                  <li key={question} className="flex items-start gap-4 py-4 px-1">
                    <span className="font-mono-tabular text-xs font-semibold text-[#828691] dark:text-[#6B707B] mt-1 shrink-0">
                      .0{idx + 1}
                    </span>
                    <p className="text-base sm:text-[17px] leading-relaxed text-[#17181B] dark:text-[#ECEEEF]">
                      {question}
                    </p>
                  </li>
                ))}
              </ol>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <AppButton variant="ghost" size="sm" onClick={() => setActivePart('part2')}>
                <span>К Cue Card (Part 2)</span>
              </AppButton>
              <AppButton variant="primary" size="sm" onClick={handleRestartSeries}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Вся серия заново</span>
              </AppButton>
            </div>
          </SurfaceCard>
        )}
      </PageTransition>

      <SpeakingRecorder
        key={`${activePart}-${activePart === 'part1' ? part1Topic.id : cueTopic.id}`}
        part={activePart}
        topicLabel={
          activePart === 'part1'
            ? part1Topic.titleEn
            : activePart === 'part2'
              ? cueTopic.cueTitle
              : cueTopic.part3ThemeRu
        }
      />

      <FocusFloatingPill>
        <div className="flex items-center gap-0.5">
          {(['part1', 'part2', 'part3'] as const).map((p, idx) => (
            <button
              key={p}
              type="button"
              onClick={() => setActivePart(p)}
              className={`rounded-full px-2 py-0.5 font-mono-tabular text-[11px] font-semibold cursor-pointer transition-colors ${
                activePart === p
                  ? 'bg-[#8F1D22] text-white dark:bg-[#DF6C70] dark:text-[#161513]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              P{idx + 1}
            </button>
          ))}
        </div>
      </FocusFloatingPill>
    </main>
  );
}
