import { MockReading } from './mock/reading/MockReading';
import { MockWriting } from './mock/writing/MockWriting';
import { HomeScreen, type ModuleTarget } from './components/HomeScreen';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { IELTS_TOPICS_2026 } from './data/topics2026';
import type { EvaluationResult, IeltsTopic, TaskType } from './types/ielts';
import { RubricModal } from './components/RubricModal';
import { EvaluationPanel } from './components/EvaluationPanel';
import { ListeningTest } from './components/ListeningTest';
import { ExaminationScreen, hasActiveExamination } from './components/ExaminationScreen';
import { SpeakingScreen } from './components/SpeakingScreen';
import { AppButton, AppHeader, EmptyState, PageTransition, SurfaceCard } from './components/ui/DesignSystem';
import ReadingScreen from './reading/ReadingScreen';
import { pickUnseen } from './lib/topicBag';
import { recordAttempt } from './lib/progress';
import {
  MAX_ESSAY_WORDS,
  MIN_ESSAY_WORDS,
  countEssayWords,
  evaluateEssayRequest,
} from './lib/evaluateClient';
import { useBeforeUnload, useNowTick, useSavedIndicator } from './lib/useExamProtection';

const DRAFT_STORAGE_PREFIX = 'ielts_essay_draft_';
const RESULTS_STORAGE_KEY = 'ielts_evaluation_results_v1';

const TASK_CONFIG: Record<TaskType, { durationSeconds: number; minWords: number; label: string }> = {
  task1: { durationSeconds: 20 * 60, minWords: 150, label: 'Task 1' },
  task2: { durationSeconds: 40 * 60, minWords: 250, label: 'Task 2' },
};

function countWords(text: string): number {
  return countEssayWords(text);
}

function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatTableForPrompt(topic: IeltsTopic): string {
  if (!topic.dataTable) return '';
  const headerLine = topic.dataTable.headers.join(' | ');
  const rows = topic.dataTable.rows.map((r) => `${r.label} | ${r.values.join(' | ')}`).join('\n');
  return `${headerLine}\n${rows}`;
}

type AppModule = 'home' | 'writing' | 'reading' | 'listening' | 'speaking' | 'examination';

const MODULES: { id: AppModule; label: string }[] = [
  { id: 'writing', label: 'Writing' },
  { id: 'reading', label: 'Reading' },
  { id: 'listening', label: 'Listening' },
  { id: 'speaking', label: 'Speaking' },
];
function pickTopic(task: TaskType, avoidId?: string): IeltsTopic {
  const pool = IELTS_TOPICS_2026.filter((t) => t.taskType === task);
  if (pool.length === 0) return IELTS_TOPICS_2026[0];
  const id = pickUnseen(
    pool.map((t) => String(t.id)),
    `writing_${task}`,
    avoidId,
  );
  return pool.find((t) => String(t.id) === id) ?? pool[0];
}

export default function App() {
  const [activeModule, setActiveModule] = useState<AppModule>(() =>
    hasActiveExamination() ? 'examination' : 'home',
  );
  const [mode, setMode] = useState<'mock' | 'training'>('training');
  const [taskType, setTaskType] = useState<TaskType>('task2');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('easy9band_theme_v2');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('easy9band_theme_v2', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);


  const [topicByTask, setTopicByTask] = useState<Record<TaskType, IeltsTopic>>(() => ({
    task1: pickTopic('task1'),
    task2: pickTopic('task2'),
  }));

  const selectedTopic = topicByTask[taskType];

  const [isCustomPromptMode, setIsCustomPromptMode] = useState(false);
  const [customPromptText, setCustomPromptText] = useState('');

  const [essayByTask, setEssayByTask] = useState<Record<TaskType, string>>(() => {
    try {
      return {
        task1: localStorage.getItem(`${DRAFT_STORAGE_PREFIX}task1`) ?? '',
        task2: localStorage.getItem(`${DRAFT_STORAGE_PREFIX}task2`) ?? '',
      };
    } catch {
      return { task1: '', task2: '' };
    }
  });

  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null);
  const [pausedSecondsByTask, setPausedSecondsByTask] = useState<Record<TaskType, number>>({
    task1: TASK_CONFIG.task1.durationSeconds,
    task2: TASK_CONFIG.task2.durationSeconds,
  });
  const [mobilePane, setMobilePane] = useState<'prompt' | 'editor' | 'review'>('prompt');

  const [isRubricOpen, setIsRubricOpen] = useState(false);

  const [evaluatingTask, setEvaluatingTask] = useState<TaskType | null>(null);
  const [errorsByTask, setErrorsByTask] = useState<Record<TaskType, string | null>>({
    task1: null,
    task2: null,
  });
  const [resultsByTask, setResultsByTask] = useState<Record<TaskType, EvaluationResult | null>>(() => {
    try {
      const saved = localStorage.getItem(RESULTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<TaskType, EvaluationResult | null>>;
        return {
          task1: parsed.task1 ?? null,
          task2: parsed.task2 ?? null,
        };
      }
    } catch {
      // Ignore invalid JSON
    }
    return { task1: null, task2: null };
  });

  const evaluationRef = useRef<HTMLDivElement | null>(null);

  const isTimerRunning = timerEndsAt !== null;
  const timerNow = useNowTick(activeModule === 'writing' && mode === 'training' && isTimerRunning, 1000);
  const currentEssay = essayByTask[taskType];
  const wordCount = useMemo(() => countWords(currentEssay), [currentEssay]);
  const { minWords, durationSeconds } = TASK_CONFIG[taskType];
  const secondsLeft =
    timerEndsAt !== null
      ? Math.max(0, Math.ceil((timerEndsAt - timerNow) / 1000))
      : pausedSecondsByTask[taskType];
  const meetsMinWords = wordCount >= minWords;
  const exceedsMaxWords = wordCount > MAX_ESSAY_WORDS;
  const isEvaluating = evaluatingTask === taskType;
  const evaluationError = errorsByTask[taskType];
  const evaluationResult = resultsByTask[taskType];

  useBeforeUnload(
    activeModule === 'writing' &&
      mode === 'training' &&
      (currentEssay.trim().length > 0 || isTimerRunning),
  );

  const { justSaved, savedTime } = useSavedIndicator(
    `${taskType}:${currentEssay}`,
    activeModule === 'writing' && mode === 'training',
  );

  // Persist essay drafts safely
  useEffect(() => {
    try {
      localStorage.setItem(`${DRAFT_STORAGE_PREFIX}${taskType}`, currentEssay);
    } catch {
      // Ignore storage quota errors
    }
  }, [currentEssay, taskType]);

  // Persist evaluation results safely
  useEffect(() => {
    try {
      localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(resultsByTask));
    } catch {
      // Ignore storage quota errors
    }
  }, [resultsByTask]);

  // Auto-stop timer when deadline passes (sleep/background safe via Date.now())
  useEffect(() => {
    if (timerEndsAt !== null && secondsLeft === 0) {
      setTimerEndsAt(null);
      setPausedSecondsByTask((prev) => ({ ...prev, [taskType]: 0 }));
    }
  }, [timerEndsAt, secondsLeft, taskType]);

  const handleTaskChange = (nextTask: TaskType) => {
    if (nextTask === taskType) return;
    if (timerEndsAt !== null) {
      const remaining = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
      setPausedSecondsByTask((prev) => ({ ...prev, [taskType]: remaining }));
      setTimerEndsAt(null);
    }
    setTaskType(nextTask);
    setIsCustomPromptMode(false);
  };

  const handleRandomTopic = () => {
    setIsCustomPromptMode(false);
    const nextTopic = pickTopic(taskType, String(selectedTopic.id));
    setTopicByTask((prev) => ({
      ...prev,
      [taskType]: nextTopic,
    }));
  };

  const handleToggleCustomPrompt = () => {
    if (!isCustomPromptMode) {
      setCustomPromptText(selectedTopic.prompt);
      setIsCustomPromptMode(true);
    } else {
      setIsCustomPromptMode(false);
    }
  };

  const handleEssayChange = (value: string) => {
    setEssayByTask((prev) => ({
      ...prev,
      [taskType]: value,
    }));
    try {
      localStorage.setItem(`${DRAFT_STORAGE_PREFIX}${taskType}`, value);
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleToggleTimer = () => {
    if (timerEndsAt !== null) {
      const remaining = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
      setPausedSecondsByTask((prev) => ({ ...prev, [taskType]: remaining }));
      setTimerEndsAt(null);
      return;
    }
    const baseSeconds = pausedSecondsByTask[taskType];
    if (baseSeconds <= 0) return;
    setTimerEndsAt(Date.now() + baseSeconds * 1000);
  };

  const handleResetTimer = () => {
    setTimerEndsAt(null);
    setPausedSecondsByTask((prev) => ({ ...prev, [taskType]: durationSeconds }));
  };

  const handleEvaluate = async () => {
    const targetTask = taskType;
    const activePrompt = isCustomPromptMode ? customPromptText.trim() : selectedTopic.prompt;
    const essaySnapshot = essayByTask[targetTask];
    const words = countWords(essaySnapshot);

    if (!activePrompt) {
      setErrorsByTask((prev) => ({
        ...prev,
        [targetTask]: 'Введите формулировку темы эссе перед отправкой на проверку.',
      }));
      if (window.innerWidth < 1024) setMobilePane('review');
      return;
    }

    if (words < MIN_ESSAY_WORDS) {
      setErrorsByTask((prev) => ({
        ...prev,
        [targetTask]: `Напишите хотя бы ${MIN_ESSAY_WORDS} слов, чтобы экзаменатор мог оценить вашу работу.`,
      }));
      if (window.innerWidth < 1024) setMobilePane('review');
      return;
    }

    if (words > MAX_ESSAY_WORDS) {
      setErrorsByTask((prev) => ({
        ...prev,
        [targetTask]: `Текст слишком длинный: ${words} слов (максимум ${MAX_ESSAY_WORDS} слов). Сократите эссе и повторите проверку.`,
      }));
      if (window.innerWidth < 1024) setMobilePane('review');
      return;
    }

    setEvaluatingTask(targetTask);
    setErrorsByTask((prev) => ({ ...prev, [targetTask]: null }));

    if (window.innerWidth < 1024) {
      setMobilePane('review');
    }

    try {
      const nextEval = await evaluateEssayRequest({
        taskType: targetTask,
        topicPrompt: activePrompt,
        tableDataText: !isCustomPromptMode ? formatTableForPrompt(selectedTopic) : '',
        essayText: essaySnapshot,
        wordCount: words,
      });

      setResultsByTask((prev) => ({
        ...prev,
        [targetTask]: nextEval,
      }));
      recordAttempt({
        module: 'writing',
        mode: 'training',
        band: nextEval.overallBand,
        label: `Training ${targetTask === 'task1' ? 'Task 1' : 'Task 2'} (${words} слов)`,
      });

      if (window.innerWidth < 1024) {
        setMobilePane('review');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Неизвестная ошибка при проверке эссе.';
      setErrorsByTask((prev) => ({ ...prev, [targetTask]: message }));
    } finally {
      setEvaluatingTask((prev) => (prev === targetTask ? null : prev));
    }
  };

  const handleClearResults = () => {
    setResultsByTask({ task1: null, task2: null });
    setErrorsByTask({ task1: null, task2: null });
  };

  const timerIsLow = secondsLeft > 0 && secondsLeft <= 120;
  const timerExpired = secondsLeft === 0;
  const wordProgressPercent = Math.min(100, Math.round((wordCount / minWords) * 100));
  if (activeModule === 'examination') {
    return (
      <ExaminationScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={() => {
          setMode('training');
          setActiveModule('home');
        }}
      />
    );
  }

  if (activeModule === 'home') {
    return (
      <HomeScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        onStartModule={(mod, m) => {
          setMode(m);
          setActiveModule(mod);
        }}
        onStartSpeaking={() => {
          setMode('training');
          setActiveModule('speaking');
        }}
        onStartExamination={() => setActiveModule('examination')}
      />
    );
  }

  if (mode === 'mock') {
      if (activeModule === 'reading') {
    return (
      <MockReading
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={() => {
          setMode('training');
          setActiveModule('home');
        }}
      />
    );
  }
      if (activeModule === 'writing') {
    return (
      <MockWriting
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={() => {
          setMode('training');
          setActiveModule('home');
        }}
      />
    );
  }
      if (activeModule === 'listening') {
    return (
      <div className="min-h-screen flex flex-col">
        <ListeningTest
          isMock
          theme={theme}
          onToggleTheme={toggleTheme}
          onExit={() => {
            setMode('training');
            setActiveModule('home');
          }}
        />
      </div>
    );
  }
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--surface-canvas)] text-[var(--text-primary)]">
        <EmptyState
          title={`Mock: ${activeModule}`}
          description="Этот раздел доступен в учебном режиме Training."
          actionLabel="Вернуться в меню"
          onAction={() => {
            setMode('training');
            setActiveModule('home');
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--surface-canvas)] text-[var(--text-primary)] flex flex-col transition-colors">
      {/* Unified Top Navigation Bar */}
      <AppHeader
        theme={theme}
        onToggleTheme={toggleTheme}
        left={
          <AppButton
            variant="secondary"
            size="sm"
            onClick={() => setActiveModule('home')}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Назад</span>
          </AppButton>
        }
        center={
          <div
            role="tablist"
            aria-label="Раздел IELTS"
            className="w-full sm:w-auto flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/[0.12] bg-slate-100 dark:bg-[#15151A] p-1"
          >
            {MODULES.map((module) => (
              <button
                key={module.id}
                type="button"
                role="tab"
                aria-selected={activeModule === module.id}
                onClick={() => setActiveModule(module.id)}
                className={`flex-1 sm:flex-initial rounded-lg px-3 sm:px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeModule === module.id
                    ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.14] dark:text-white'
                    : 'text-slate-700 hover:text-slate-950 dark:text-zinc-200 dark:hover:text-white'
                }`}
              >
                {module.label}
              </button>
            ))}
          </div>
        }
        right={
          activeModule === 'writing' ? (
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700 dark:text-zinc-200 mr-1">
              <a
                href="#editor-section"
                className="transition-colors hover:text-slate-950 dark:hover:text-white whitespace-nowrap shrink-0"
              >
                Тренажёр
              </a>
              <a
                href="#evaluation-section"
                className="transition-colors hover:text-slate-950 dark:hover:text-white whitespace-nowrap shrink-0"
              >
                Разбор
              </a>
              <button
                type="button"
                onClick={() => setIsRubricOpen(true)}
                className="transition-colors hover:text-slate-950 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Шкала IELTS
              </button>
            </nav>
          ) : null
        }
      />

      {/* Active Workspace with smooth transitions */}
      <PageTransition transitionKey={activeModule} className="flex-1 flex flex-col">
        {activeModule === 'reading' && <ReadingScreen />}
        {activeModule === 'listening' && (
          <ListeningTest
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        )}
        {activeModule === 'speaking' && <SpeakingScreen />}

        {activeModule === 'writing' && (
          <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Mobile Tab Bar (< lg): Задание / Ответ / Разбор */}
          <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 lg:hidden dark:border-white/[0.08] dark:bg-[#111114]">
            {(
              [
                { id: 'prompt', label: 'Задание' },
                { id: 'editor', label: `Ответ (${wordCount})` },
                { id: 'review', label: isEvaluating ? 'Проверка…' : 'Разбор' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobilePane(tab.id)}
                className={`rounded-lg py-2 px-2 text-xs font-medium transition-colors cursor-pointer ${
                  mobilePane === tab.id
                    ? 'bg-white text-neutral-950 shadow-xs dark:bg-white/[0.12] dark:text-zinc-100'
                    : 'text-neutral-700 hover:text-neutral-950 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Column: Writing Workspace */}
            <section
              id="editor-section"
              className={`lg:col-span-7 space-y-5 ${mobilePane === 'review' ? 'hidden lg:block' : 'block'}`}
            >
              {/* Toolbar: Task 1 / Task 2 Segmented Switcher & Random Topic Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Выбор задания IELTS Writing"
                  className="inline-flex items-center rounded-xl border border-neutral-200 bg-neutral-100 dark:border-white/[0.08] dark:bg-[#111114] p-1 self-start max-w-full overflow-x-auto"
                >
                  {(['task1', 'task2'] as const).map((type) => {
                    const active = taskType === type;
                    const savedScore = resultsByTask[type]?.overallBand;
                    return (
                      <button
                        key={type}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => handleTaskChange(type)}
                        className={`min-h-[38px] rounded-lg px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-neutral-950 shadow-xs dark:bg-white/[0.1] dark:text-zinc-100'
                            : 'text-neutral-700 hover:text-neutral-950 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                      >
                        {type === 'task1' ? 'Task 1 · 20 мин' : 'Task 2 · 40 мин'}
                        {savedScore !== undefined && (
                          <span className="ml-1.5 font-mono-tabular text-blue-600 dark:text-blue-400">
                            · {Number.isInteger(savedScore) ? `${savedScore}.0` : savedScore.toFixed(1)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <AppButton
                  variant="secondary"
                  onClick={handleRandomTopic}
                  className={mobilePane === 'editor' ? 'hidden lg:inline-flex' : 'inline-flex'}
                >
                  <Shuffle className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Случайная тема</span>
                </AppButton>
              </div>

              {/* Topic Prompt Container */}
              <SurfaceCard
                className={`space-y-4 ${
                  mobilePane === 'prompt' ? 'block' : 'hidden lg:block'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-zinc-200">
                    <span className="text-slate-950 dark:text-white font-semibold">
                      {isCustomPromptMode ? 'Пользовательская тема' : selectedTopic.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{isCustomPromptMode ? TASK_CONFIG[taskType].label : selectedTopic.questionType}</span>
                    <span aria-hidden="true">·</span>
                    <span>IELTS 2026</span>
                  </div>

                  <AppButton variant="ghost" size="sm" onClick={handleToggleCustomPrompt}>
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{isCustomPromptMode ? 'Вернуть тему из базы' : 'Ввести свою тему'}</span>
                  </AppButton>
                </div>

                {isCustomPromptMode ? (
                  <textarea
                    value={customPromptText}
                    onChange={(e) => setCustomPromptText(e.target.value)}
                    rows={3}
                    placeholder="Вставьте формулировку задания IELTS Writing сюда…"
                    className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base leading-relaxed text-slate-950 placeholder:text-slate-400 dark:border-white/[0.14] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                ) : (
                  <>
                    <p className="text-base sm:text-[17px] leading-[1.7] text-slate-950 dark:text-zinc-100">
                      {selectedTopic.prompt}
                    </p>

                    {selectedTopic.dataTable && (
                      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white dark:border-white/[0.07] dark:bg-[#09090B]">
                        <table className="w-full border-collapse text-left text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-neutral-200 text-neutral-700 dark:border-white/[0.07] dark:text-zinc-400">
                              {selectedTopic.dataTable.headers.map((header, idx) => (
                                <th
                                  key={header}
                                  className={`px-3.5 py-2.5 font-medium ${
                                    idx > 0 ? 'text-right font-mono-tabular' : ''
                                  }`}
                                >
                                  {header}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200 dark:divide-white/[0.05]">
                            {selectedTopic.dataTable.rows.map((row) => (
                              <tr key={row.label} className="hover:bg-neutral-50 dark:hover:bg-white/[0.02]">
                                <td className="px-3.5 py-2.5 font-medium text-neutral-950 dark:text-zinc-200">{row.label}</td>
                                {row.values.map((val, idx) => (
                                  <td
                                    key={idx}
                                    className="px-3.5 py-2.5 text-right font-mono-tabular text-neutral-800 dark:text-zinc-300"
                                  >
                                    {val}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}

                <AppButton
                  variant="primary"
                  onClick={() => setMobilePane('editor')}
                  className="lg:hidden w-full"
                >
                  Перейти к написанию ответа
                </AppButton>
              </SurfaceCard>

              {/* Editor Container: Timer + Word Count + Textarea + Primary CTA */}
              <div
                className={`rounded-2xl border border-slate-200 bg-white dark:border-white/[0.12] dark:bg-[#111114] overflow-hidden shadow-xs ${
                  mobilePane === 'editor' ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* Timer & Word Count Control Strip */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-white/[0.07] px-4 sm:px-6 py-3.5">
                  {/* Timer Controls */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-baseline gap-2 pr-1">
                      <span
                        className={`font-mono-tabular text-lg font-semibold tracking-tight ${
                          timerExpired
                            ? 'text-red-600 dark:text-red-400'
                            : timerIsLow
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-neutral-950 dark:text-zinc-100'
                        }`}
                      >
                        {formatTimer(secondsLeft)}
                      </span>
                      <span className="text-xs text-neutral-600 dark:text-zinc-500">
                        {timerExpired ? 'Время вышло' : isTimerRunning ? 'Идет отсчет' : 'Таймер'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleToggleTimer}
                        disabled={timerExpired}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-neutral-300 bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-900 transition-colors hover:bg-neutral-200 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.09] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isTimerRunning ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            <span>Пауза</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span>Старт</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleResetTimer}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:border-white/[0.08] dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-200 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Сброс</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Word Count */}
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="text-xs text-neutral-700 dark:text-zinc-400 flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono-tabular text-sm font-semibold ${
                          exceedsMaxWords
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-neutral-950 dark:text-zinc-100'
                        }`}
                      >
                        {wordCount}
                      </span>
                      <span className="font-mono-tabular text-neutral-600 dark:text-zinc-500">
                        / {minWords}+ слов
                      </span>
                      <span aria-hidden="true">·</span>
                      {exceedsMaxWords ? (
                        <span className="text-red-600 dark:text-red-400 font-medium">
                          Лимит {MAX_ESSAY_WORDS} слов превышен
                        </span>
                      ) : meetsMinWords ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Объем достигнут
                        </span>
                      ) : (
                        <span className="text-neutral-700 dark:text-zinc-400">До минимума: {minWords - wordCount}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Subtle 2px word progress bar */}
                <div className="h-0.5 w-full bg-neutral-200 dark:bg-white/[0.04]">
                  <div
                    className={`h-full transition-all duration-200 ${
                      exceedsMaxWords ? 'bg-red-500' : meetsMinWords ? 'bg-emerald-500' : 'bg-blue-500'
                    }`}
                    style={{ width: `${wordProgressPercent}%` }}
                  />
                </div>

                {/* Textarea */}
                <div className="p-4 sm:p-6">
                  <label htmlFor="ielts-essay-input" className="sr-only">
                    Поле ввода эссе IELTS
                  </label>
                  <textarea
                    id="ielts-essay-input"
                    value={currentEssay}
                    onChange={(e) => handleEssayChange(e.target.value)}
                    spellCheck={false}
                    placeholder={
                      taskType === 'task1'
                        ? 'Начните аналитический отчет на английском: Introduction, Overview ключевых трендов и 2 абзаца детальных сравнений…'
                        : 'Начните эссе на английском: Introduction с четкой позицией, два аргументированных Body Paragraphs и Conclusion…'
                    }
                    className="min-h-[300px] sm:min-h-[380px] w-full resize-y bg-transparent text-[15px] sm:text-base leading-[1.75] text-neutral-950 placeholder:text-neutral-400 dark:text-zinc-100 dark:placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>

                {/* Bottom Action Bar */}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-neutral-200 bg-neutral-50 dark:border-white/[0.07] dark:bg-[#0D0D10] px-4 sm:px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
                    {currentEssay.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleEssayChange('')}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-200 hover:text-neutral-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-200 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Очистить текст</span>
                      </button>
                    )}

                    <span
                      aria-live="polite"
                      className={`inline-flex items-center gap-1 text-sm transition-colors ${
                        justSaved
                          ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                          : 'text-slate-600 dark:text-zinc-200'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Сохранено{savedTime ? ` · ${savedTime}` : ''}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => setIsRubricOpen(true)}
                      className="lg:hidden text-sm font-medium text-slate-700 hover:text-slate-950 dark:text-zinc-200 dark:hover:text-white underline underline-offset-4"
                    >
                      Шкала IELTS
                    </button>
                  </div>

                  <AppButton
                    variant="primary"
                    size="lg"
                    onClick={() => void handleEvaluate()}
                    disabled={isEvaluating}
                    className="w-full sm:w-auto"
                  >
                    {isEvaluating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Проверяем работу…</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Проверить эссе</span>
                      </>
                    )}
                  </AppButton>
                </div>
              </div>
            </section>

            {/* Right Column: Examiner Feedback & Band 8.5 Rewrite */}
            <div
              ref={evaluationRef}
              className={`lg:col-span-5 ${mobilePane === 'review' ? 'block' : 'hidden lg:block'}`}
            >
              <EvaluationPanel
                taskType={taskType}
                wordCount={wordCount}
                isLoading={isEvaluating}
                error={evaluationError}
                result={evaluationResult}
                resultsByTask={resultsByTask}
                onSelectTask={handleTaskChange}
                onClearResults={handleClearResults}
                onRetry={() => void handleEvaluate()}
                feedbackContext={`training-writing-${taskType}`}
              />
            </div>
          </div>
          </main>
        )}
      </PageTransition>

      <RubricModal isOpen={isRubricOpen} onClose={() => setIsRubricOpen(false)} />
    </div>
  );
}
