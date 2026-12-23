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
import { BandUpgradeTip } from './BandUpgradeTip';
import { SpeakingRecorder } from './SpeakingRecorder';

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
  const [activePart, setActivePart] = useState<SpeakingPart>('part1');
  const [part1Topic, setPart1Topic] = useState<SpeakingPart1Topic>(() => pickPart1Topic());
  const [cueTopic, setCueTopic] = useState<SpeakingCueCardTopic>(() => pickCueCardTopic());
  const [questionsHidden, setQuestionsHidden] = useState(false);

  // Part 2 timers (Date.now()-based so background tabs/sleep stay accurate)
  const [prepEndsAt, setPrepEndsAt] = useState<number | null>(null);
  const [prepPausedSec, setPrepPausedSec] = useState<number>(PREP_SECONDS);

  const [speakEndsAt, setSpeakEndsAt] = useState<number | null>(null);
  const [speakPausedSec, setSpeakPausedSec] = useState<number>(SPEAK_SECONDS);
  const [followUpUnlocked, setFollowUpUnlocked] = useState(false);
  const [prepNotes, setPrepNotes] = useState('');

  const anyTimerRunning = prepEndsAt !== null || speakEndsAt !== null;
  const now = useNowTick(anyTimerRunning, 250);

  const prepSecondsLeft =
    prepEndsAt !== null ? Math.max(0, Math.ceil((prepEndsAt - now) / 1000)) : prepPausedSec;

  const speakSecondsLeft =
    speakEndsAt !== null ? Math.max(0, Math.ceil((speakEndsAt - now) / 1000)) : speakPausedSec;

  // When 1-minute prep timer expires, automatically transition to 2-minute speaking timer
  useEffect(() => {
    if (prepEndsAt !== null && prepSecondsLeft === 0) {
      setPrepEndsAt(null);
      setPrepPausedSec(0);
      if (speakEndsAt === null && speakPausedSec > 0 && !followUpUnlocked) {
        setSpeakEndsAt(Date.now() + speakPausedSec * 1000);
      }
    }
  }, [prepEndsAt, prepSecondsLeft, speakEndsAt, speakPausedSec, followUpUnlocked]);

  // When 2-minute speaking timer expires, automatically unlock Part 2 follow-up questions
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
    // Pause speaking timer if running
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
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-9 space-y-6">
      {/* Top Toolbar: Part Switcher + Global Examiner Controls */}
      <SurfaceCard className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#5A5751] dark:text-[#A39E93]">
              <Mic className="h-4 w-4 text-[#B83B5E] dark:text-[#E47A96]" />
              <span className="font-semibold text-[#B83B5E] dark:text-[#E47A96]">IELTS Speaking</span>
              <span aria-hidden="true">·</span>
              <span>Локальный банк тем (Part 1–3)</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#161616] dark:text-[#F4F1EC]">
              Тренажёр устной части Speaking
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AppButton
              variant={questionsHidden ? 'primary' : 'secondary'}
              onClick={() => setQuestionsHidden((prev) => !prev)}
              aria-pressed={questionsHidden}
            >
              {questionsHidden ? (
                <>
                  <Eye className="h-4 w-4" />
                  <span>Показать вопросы</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4" />
                  <span>Скрыть вопросы</span>
                </>
              )}
            </AppButton>

            <AppButton variant="secondary" onClick={handleRestartSeries}>
              <RotateCcw className="h-4 w-4 text-[#B83B5E] dark:text-[#E47A96]" />
              <span>Вся серия заново</span>
            </AppButton>
          </div>
        </div>

        {/* Part Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#D6D2C9] dark:border-[#F4F1EC]/14">
          <div
            role="tablist"
            aria-label="Части IELTS Speaking"
            className="grid grid-cols-3 gap-1 rounded-full border border-[#D6D2C9] bg-[#F6F4F0] p-1 w-full sm:w-auto dark:border-[#F4F1EC]/16 dark:bg-[#0E0E0F]"
          >
            {(
              [
                { id: 'part1', label: 'Part 1 · Интервью' },
                { id: 'part2', label: 'Part 2 · Cue Card' },
                { id: 'part3', label: 'Part 3 · Дискуссия' },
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
                  className={`apple-press min-h-[38px] rounded-full px-3.5 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap select-none ${
                    active
                      ? 'bg-[#161616] text-[#F6F4F0] dark:bg-[#F4F1EC] dark:text-[#0E0E0F]'
                      : 'text-[#5A5751] hover:text-[#161616] dark:text-[#A39E93] dark:hover:text-[#F4F1EC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p className="text-xs sm:text-sm text-[#5A5751] dark:text-[#A39E93]">
            Part 3 автоматически связан с карточкой Part 2
          </p>
        </div>
      </SurfaceCard>

      {/* Active Part Panel */}
      <PageTransition transitionKey={activePart}>
        {activePart === 'part1' && (
          <SurfaceCard className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#D6D2C9] dark:border-[#F4F1EC]/14">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-sm text-[#5A5751] dark:text-[#A39E93]">
                  <span className="font-semibold text-[#B83B5E] dark:text-[#E47A96]">Part 1</span>
                  <span aria-hidden="true">·</span>
                  <span>Знакомство и повседневные темы</span>
                  <span aria-hidden="true">·</span>
                  <span>4–5 минут</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#161616] dark:text-[#F4F1EC]">
                  {questionsHidden
                    ? 'Тема выбрана (скрыта для ученика)'
                    : `${part1Topic.titleRu} · ${part1Topic.titleEn}`}
                </h2>
              </div>

              <AppButton variant="primary" onClick={handleNewPart1Topic}>
                <Shuffle className="h-4 w-4" />
                <span>Новая тема</span>
              </AppButton>
            </div>

            {questionsHidden ? (
              <div className="border border-dashed border-[#D6D2C9] bg-[#F6F4F0] p-6 sm:p-8 text-center space-y-2 dark:border-[#F4F1EC]/18 dark:bg-[#0E0E0F]">
                <EyeOff className="h-6 w-6 mx-auto text-[#5A5751] dark:text-[#A39E93]" />
                <p className="text-base font-semibold text-[#161616] dark:text-[#F4F1EC]">
                  Вопросы скрыты — ученик отвечает на слух
                </p>
                <p className="text-sm text-[#5A5751] dark:text-[#A39E93] max-w-lg mx-auto">
                  Нажмите «Показать вопросы» в верхней панели, чтобы преподаватель или экзаменатор видел текст.
                </p>
              </div>
            ) : (
              <ol className="divide-y divide-[#D6D2C9] border-t border-b border-[#D6D2C9] dark:divide-[#F4F1EC]/12 dark:border-[#F4F1EC]/14">
                {part1Topic.questions.map((question, idx) => (
                  <li
                    key={question}
                    className="flex items-start gap-3.5 py-3.5 px-1"
                  >
                    <span className="font-mono-tabular text-sm font-semibold text-[#B83B5E] dark:text-[#E47A96] mt-0.5 shrink-0">
                      0{idx + 1}
                    </span>
                    <p className="text-base sm:text-[17px] leading-relaxed text-[#161616] dark:text-[#F4F1EC]">
                      {question}
                    </p>
                  </li>
                ))}
              </ol>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D6D2C9] dark:border-[#F4F1EC]/14">
              <span className="text-sm text-[#5A5751] dark:text-[#A39E93]">
                Совет: отвечайте развёрнуто (2–4 предложения на каждый вопрос).
              </span>
              <AppButton variant="secondary" onClick={() => setActivePart('part2')}>
                <span>Перейти к Part 2 (Cue Card)</span>
                <ArrowRight className="h-4 w-4" />
              </AppButton>
            </div>
          </SurfaceCard>
        )}

        {activePart === 'part2' && (
          <div className="space-y-5">
            {/* Timers Card — Always visible even if questions are hidden */}
            <SurfaceCard className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D6D2C9] dark:border-[#F4F1EC]/14">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-[#5A5751] dark:text-[#A39E93]">
                    <Clock className="h-4 w-4 text-[#B83B5E] dark:text-[#E47A96]" />
                    <span className="font-semibold text-[#B83B5E] dark:text-[#E47A96]">Part 2</span>
                    <span aria-hidden="true">·</span>
                    <span>1 минута на подготовку → 2 минуты на монолог</span>
                  </div>
                  <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#161616] dark:text-[#F4F1EC]">
                    {questionsHidden ? 'Карточка скрыта (режим на слух)' : cueTopic.categoryRu}
                  </h2>
                </div>

                <AppButton variant="secondary" onClick={handleNewCueCard}>
                  <Shuffle className="h-4 w-4 text-[#B83B5E] dark:text-[#E47A96]" />
                  <span>Другая карточка</span>
                </AppButton>
              </div>

              {/* Dual Timers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1-Minute Prep Timer */}
                <div
                  className={`border p-4 sm:p-5 space-y-3 transition-colors ${
                    prepEndsAt !== null
                      ? 'border-[#B83B5E]/50 bg-[#B83B5E]/[0.05] dark:border-[#E47A96]/45 dark:bg-[#E47A96]/10'
                      : 'border-[#D6D2C9] bg-[#F6F4F0] dark:border-[#F4F1EC]/14 dark:bg-[#0E0E0F]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-[#5A5751] dark:text-[#A39E93]">
                      Подготовка (1 мин)
                    </span>
                    <span
                      className={`font-mono-tabular text-3xl font-bold tracking-tight ${
                        prepSecondsLeft === 0
                          ? 'text-[#1F6E43] dark:text-[#52B788]'
                          : 'text-[#161616] dark:text-[#F4F1EC]'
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
                      <span>Начать ответ сразу</span>
                    </AppButton>
                  </div>
                </div>

                {/* 2-Minute Answer Timer */}
                <div
                  className={`border p-4 sm:p-5 space-y-3 transition-colors ${
                    speakEndsAt !== null
                      ? 'border-[#B83B5E]/50 bg-[#B83B5E]/[0.05] dark:border-[#E47A96]/45 dark:bg-[#E47A96]/10'
                      : followUpUnlocked
                        ? 'border-[#1F6E43]/40 bg-[#1F6E43]/[0.06] dark:border-[#52B788]/35 dark:bg-[#52B788]/10'
                        : 'border-[#D6D2C9] bg-[#F6F4F0] dark:border-[#F4F1EC]/14 dark:bg-[#0E0E0F]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-[#5A5751] dark:text-[#A39E93]">
                      Монолог (2 мин)
                    </span>
                    <span
                      className={`font-mono-tabular text-3xl font-bold tracking-tight ${
                        followUpUnlocked
                          ? 'text-[#1F6E43] dark:text-[#52B788]'
                          : speakSecondsLeft > 0 && speakSecondsLeft <= 20
                            ? 'text-[#9A5B13] dark:text-[#E9A23B]'
                            : 'text-[#161616] dark:text-[#F4F1EC]'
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
                        <span>Завершить ответ</span>
                      </AppButton>
                    )}
                  </div>
                </div>
              </div>
            </SurfaceCard>

            {/* Cue Card Content */}
            <SurfaceCard className="space-y-5">
              {questionsHidden ? (
                <div className="border border-dashed border-[#D6D2C9] bg-[#F6F4F0] p-6 sm:p-8 text-center space-y-2 dark:border-[#F4F1EC]/18 dark:bg-[#0E0E0F]">
                  <EyeOff className="h-6 w-6 mx-auto text-[#5A5751] dark:text-[#A39E93]" />
                  <p className="text-base font-medium text-[#161616] dark:text-[#F4F1EC]">
                    Cue Card скрыт — ученик готовится и отвечает на слух
                  </p>
                  <p className="text-sm text-[#5A5751] dark:text-[#A39E93] max-w-lg mx-auto">
                    Таймеры подготовки и монолога выше продолжают работать. Нажмите «Показать вопросы», когда нужно
                    прочитать задание.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="border border-[#D6D2C9] bg-[#F6F4F0] p-5 sm:p-6 space-y-4 dark:border-[#F4F1EC]/14 dark:bg-[#0E0E0F]">
                    <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#B83B5E] dark:text-[#E47A96]">
                      Cue Card
                    </p>
                    <h3 className="text-lg sm:text-xl font-bold text-[#161616] dark:text-[#F4F1EC] leading-snug">
                      {cueTopic.cueTitle}
                    </h3>
                    <p className="text-sm font-medium text-[#5A5751] dark:text-[#A39E93]">You should say:</p>
                    <ul className="space-y-2 pl-5 list-disc text-base text-[#161616] dark:text-[#F4F1EC]">
                      {cueTopic.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Optional 1-minute scratchpad */}
                  <div className="space-y-2">
                    <label
                      htmlFor="speaking-prep-notes"
                      className="block text-sm font-medium text-[#161616] dark:text-[#F4F1EC]"
                    >
                      Заметки для подготовки (необязательно)
                    </label>
                    <textarea
                      id="speaking-prep-notes"
                      rows={3}
                      value={prepNotes}
                      onChange={(e) => setPrepNotes(e.target.value)}
                      placeholder="Ключевые слова, примеры, детали истории (1 минута подготовки)…"
                      className="w-full border border-[#D6D2C9] bg-[#F6F4F0] p-4 text-base leading-relaxed text-[#161616] placeholder:text-[#8E8A82] dark:border-[#F4F1EC]/16 dark:bg-[#0E0E0F] dark:text-[#F4F1EC] dark:placeholder:text-[#6E6A63] focus:border-[#B83B5E] dark:focus:border-[#E47A96] focus:bg-white dark:focus:bg-[#151517] focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Automatic Follow-up Questions when 2-minute answer completes */}
              {followUpUnlocked && (
                <div className="border border-[#1F6E43]/40 bg-[#1F6E43]/[0.05] p-5 sm:p-6 space-y-4 dark:border-[#52B788]/30 dark:bg-[#52B788]/[0.08]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#1F6E43] dark:text-[#52B788]">
                      <Sparkles className="h-4 w-4" />
                      <span className="text-base font-semibold">
                        Ответ завершён · Автоматические follow-up вопросы (Part 2)
                      </span>
                    </div>
                    <AppButton variant="primary" size="sm" onClick={() => setActivePart('part3')}>
                      <span>Перейти к Part 3</span>
                      <ArrowRight className="h-4 w-4" />
                    </AppButton>
                  </div>

                  {questionsHidden ? (
                    <p className="text-base text-[#5A5751] dark:text-[#A39E93]">
                      Follow-up вопросы открыты, но скрыты режимом экзаменатора. Нажмите «Показать вопросы», чтобы
                      увидеть их.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {cueTopic.followUpQuestions.map((fq, idx) => (
                        <li
                          key={fq}
                          className="flex items-start gap-3 bg-[#FCFBF8] px-4 py-3 text-base text-[#161616] border border-[#1F6E43]/25 dark:bg-[#0E0E0F] dark:text-[#F4F1EC]"
                        >
                          <span className="font-mono-tabular text-sm font-semibold text-[#1F6E43] dark:text-[#52B788] mt-0.5">
                            0{idx + 1}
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#D6D2C9] dark:border-[#F4F1EC]/14">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-sm text-[#5A5751] dark:text-[#A39E93]">
                  <MessageSquare className="h-4 w-4 text-[#B83B5E] dark:text-[#E47A96]" />
                  <span className="font-semibold text-[#B83B5E] dark:text-[#E47A96]">Part 3</span>
                  <span aria-hidden="true">·</span>
                  <span>Абстрактное обсуждение по теме Part 2</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#161616] dark:text-[#F4F1EC]">
                  {questionsHidden
                    ? 'Вопросы Part 3 скрыты для ученика'
                    : cueTopic.part3ThemeRu}
                </h2>
                {!questionsHidden && (
                  <p className="text-sm sm:text-base text-[#5A5751] dark:text-[#A39E93]">
                    Связь с Cue Card: {cueTopic.cueTitle}
                  </p>
                )}
              </div>

              <AppButton variant="secondary" onClick={handleNewCueCard}>
                <Shuffle className="h-4 w-4 text-[#B83B5E] dark:text-[#E47A96]" />
                <span>Другая тема Part 2 + Part 3</span>
              </AppButton>
            </div>

            {questionsHidden ? (
              <div className="border border-dashed border-[#D6D2C9] bg-[#F6F4F0] p-6 sm:p-8 text-center space-y-2 dark:border-[#F4F1EC]/18 dark:bg-[#0E0E0F]">
                <EyeOff className="h-6 w-6 mx-auto text-[#5A5751] dark:text-[#A39E93]" />
                <p className="text-base font-medium text-[#161616] dark:text-[#F4F1EC]">
                  Вопросы скрыты — ученик отвечает на слух
                </p>
                <p className="text-sm text-[#5A5751] dark:text-[#A39E93] max-w-lg mx-auto">
                  Нажмите «Показать вопросы», чтобы экзаменатор видел вопросы Part 3.
                </p>
              </div>
            ) : (
              <ol className="divide-y divide-[#D6D2C9] border-t border-b border-[#D6D2C9] dark:divide-[#F4F1EC]/12 dark:border-[#F4F1EC]/14">
                {cueTopic.part3Questions.map((question, idx) => (
                  <li
                    key={question}
                    className="flex items-start gap-3.5 py-3.5 px-1"
                  >
                    <span className="font-mono-tabular text-sm font-semibold text-[#B83B5E] dark:text-[#E47A96] mt-0.5 shrink-0">
                      0{idx + 1}
                    </span>
                    <p className="text-base sm:text-[17px] leading-relaxed text-[#161616] dark:text-[#F4F1EC]">
                      {question}
                    </p>
                  </li>
                ))}
              </ol>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D6D2C9] dark:border-[#F4F1EC]/14">
              <AppButton variant="ghost" onClick={() => setActivePart('part2')}>
                <span>Вернуться к Cue Card (Part 2)</span>
              </AppButton>
              <AppButton variant="primary" onClick={handleRestartSeries}>
                <RotateCcw className="h-4 w-4" />
                <span>Вся серия заново</span>
              </AppButton>
            </div>
          </SurfaceCard>
        )}
      </PageTransition>

      <div className="space-y-4">
        <SpeakingRecorder
          topicLabel={activePart === 'part1' ? part1Topic.id : cueTopic.cueTitle}
        />
        <BandUpgradeTip filter="Speaking" />
      </div>
    </main>
  );
}
