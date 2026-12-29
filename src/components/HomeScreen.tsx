import { Suspense, lazy, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Flag,
  Headphones,
  Lock,
  Menu,
  Mic,
  PenTool,
  Play,
  RotateCcw,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  TARGET_BAND_OPTIONS,
  clearHistory,
  exportProgressBackup,
  formatBandValue,
  getActiveAttempt,
  getHistory,
  getMistakes,
  getMistakesForAttempt,
  getSkillSummary,
  getTargetBand,
  importProgressBackup,
  setTargetBand,
  type MistakeRecord,
  type ProgressModule,
} from '../lib/progress';
import type { AuthRole } from '../lib/schoolClient';
import { FocusModeButton } from './FocusModeControls';
import { ThemeToggleButton } from './ThemeToggleButton';
import { AppButton, BrandLogo, PageTransition } from './ui/DesignSystem';
import { useFocusMode } from '../lib/focusMode';

const ExamCriteriaModal = lazy(() =>
  import('./ExamCriteriaModal').then((m) => ({ default: m.ExamCriteriaModal })),
);
const TeacherSessionsModal = lazy(() =>
  import('./TeacherSessionsModal').then((m) => ({ default: m.TeacherSessionsModal })),
);
const MistakeDrillModal = lazy(() =>
  import('./MistakeDrillModal').then((m) => ({ default: m.MistakeDrillModal })),
);
const AttemptsHistoryModal = lazy(() =>
  import('./AttemptsHistoryModal').then((m) => ({ default: m.AttemptsHistoryModal })),
);

export type ModuleTarget = 'writing' | 'reading' | 'listening';

interface HomeScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartModule: (module: ModuleTarget) => void;
  onStartSpeaking: () => void;
  onStartExamination: (sessionCode?: string) => void;
  onStartPractice: () => void;
  adminToken: string | null;
  adminRole: AuthRole | null;
  onAuthChange: (token: string | null, role: AuthRole | null) => void;
}

type SectionId = 'listening' | 'reading' | 'writing' | 'speaking';
type HeroQuestionId = '12' | '13' | '14';
type TfngOption = 'TRUE' | 'FALSE' | 'NOT GIVEN';

interface SectionSpec {
  id: SectionId;
  title: string;
  duration: string;
  format: string;
  description: string;
  highlights: string[];
  ctaLabel: string;
  badgeCls: string;
}

const SECTION_SPECS: SectionSpec[] = [
  {
    id: 'listening',
    title: 'Listening',
    duration: '32–34 мин',
    format: '40 вопросов',
    description:
      '4 части академического аудио с однократным прослушиванием и разбором по транскрипту.',
    highlights: ['Аудио 1 раз', 'Карты и схемы', 'Транскрипт с ответами'],
    ctaLabel: 'Начать Listening',
    badgeCls:
      'bg-blue-500/12 text-blue-700 border-blue-500/20 dark:bg-blue-400/15 dark:text-blue-300 dark:border-blue-400/25',
  },
  {
    id: 'reading',
    title: 'Reading',
    duration: '60 мин',
    format: '3 текста · 40 вопр.',
    description:
      'Три академических текста с маркером, заметками и подсветкой точных доказательств в тексте.',
    highlights: ['Маркер и заметки', 'Split-экран', 'Цитаты Q1–Q40'],
    ctaLabel: 'Начать Reading',
    badgeCls:
      'bg-emerald-500/12 text-emerald-700 border-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/25',
  },
  {
    id: 'writing',
    title: 'Writing',
    duration: '60 мин',
    format: 'Task 1 и Task 2',
    description:
      'Описание графика и эссе со счётчиком слов и проверкой по 4 официальным критериям IELTS.',
    highlights: ['TA / CC / LR / GRA', 'Счётчик слов', 'Эталон Band 8.5'],
    ctaLabel: 'Начать Writing',
    badgeCls:
      'bg-amber-500/14 text-amber-800 border-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/25',
  },
  {
    id: 'speaking',
    title: 'Speaking',
    duration: '11–14 мин',
    format: 'Part 1–3',
    description:
      'Запись голоса в браузере, авто-расшифровка, темп речи WPM и оценка по 4 критериям.',
    highlights: ['Cue Card таймер', 'Запись и WPM', 'Оценка Band'],
    ctaLabel: 'Начать Speaking',
    badgeCls:
      'bg-[#8F1D22]/12 text-[#8F1D22] border-[#8F1D22]/20 dark:bg-[#DF6C70]/15 dark:text-[#DF6C70] dark:border-[#DF6C70]/25',
  },
];

const HERO_QUIZ: Record<
  HeroQuestionId,
  {
    prompt: string;
    answer: TfngOption;
    ref: string;
    explanation: string;
  }
> = {
  '12': {
    prompt: 'Floor materials helped reduce noise without separating readers',
    answer: 'TRUE',
    ref: 'Пометка экзаменатора · Q12',
    explanation:
      'В абзаце прямо указано, что пробковый пол гасил шаги и позволял двумстам читателям работать в одном зале без перегородок («without partitions»).',
  },
  '13': {
    prompt: 'Woollen curtains were ordered primarily for decorative appeal',
    answer: 'FALSE',
    ref: 'Пометка экзаменатора · Q13',
    explanation:
      'Счета 1884 года прямо опровергают предположение критиков: шерстяные шторы заказали исключительно для глушения уличного шума, а не ради декора.',
  },
  '14': {
    prompt: 'Visiting scholars preferred sitting beneath the northern skylight',
    answer: 'NOT GIVEN',
    ref: 'Пометка экзаменатора · Q14',
    explanation:
      'Формулировка «no surviving survey indicates» означает отсутствие сведений о предпочтениях исследователей — подтвердить или опровергнуть нельзя.',
  },
};

const TFNG_CHOICES: TfngOption[] = ['TRUE', 'FALSE', 'NOT GIVEN'];

const PROGRESS_MODULES: { id: ProgressModule; label: string; short: string }[] = [
  { id: 'listening', label: 'Listening', short: 'L' },
  { id: 'reading', label: 'Reading', short: 'R' },
  { id: 'writing', label: 'Writing', short: 'W' },
  { id: 'speaking', label: 'Speaking', short: 'S' },
];

const DEMO_SCORES: Record<SectionId, number> = {
  listening: 8.0,
  reading: 7.5,
  writing: 6.5,
  speaking: 7.5,
};

const DEMO_MISTAKES = [
  {
    id: 'demo-1',
    questionNumber: 14,
    category: 'TFNG / YNNG',
    prompt: 'Visiting scholars preferred sitting beneath the northern skylight.',
    userAnswer: 'FALSE',
    correctAnswer: 'NOT GIVEN',
    flagged: false,
    tip: 'В тексте сказано «no surviving survey indicates» — это отсутствие данных (NOT GIVEN), а не прямое отрицание.',
  },
  {
    id: 'demo-2',
    questionNumber: 22,
    category: 'Gap-fill',
    prompt: 'The final timber bridge was reinforced using ______ imported from Wales.',
    userAnswer: 'granite',
    correctAnswer: 'slate',
    flagged: false,
    tip: 'В абзаце C гранит упоминается для опор 1820 года, а финальное укрепление моста сделали из сланца (slate).',
  },
  {
    id: 'demo-3',
    questionNumber: 31,
    category: 'Matching',
    prompt: 'Which researcher argued that urban heat islands accelerate night-time pollen release?',
    userAnswer: '',
    correctAnswer: 'D — Dr. H. Lindholm',
    flagged: true,
    tip: 'Вы отметили пустой вопрос флажком во время теста — поэтому он сохранился здесь для разбора.',
  },
];

function formatRelativeDate(ts: number): string {
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

function SkillIcon({ id, className = 'h-4 w-4' }: { id: SectionId; className?: string }) {
  if (id === 'listening') return <Headphones className={className} strokeWidth={1.6} />;
  if (id === 'reading') return <BookOpen className={className} strokeWidth={1.6} />;
  if (id === 'writing') return <PenTool className={className} strokeWidth={1.6} />;
  return <Mic className={className} strokeWidth={1.6} />;
}

/* ==========================================================================
   Main HomeScreen Component
   ========================================================================== */

export function HomeScreen({
  theme,
  onToggleTheme,
  onStartModule,
  onStartSpeaking,
  onStartExamination,
  onStartPractice,
  adminToken,
  adminRole,
  onAuthChange,
}: HomeScreenProps) {
  const [targetBand, setTargetBandState] = useState<number>(() => getTargetBand());
  const [history, setHistory] = useState(() => getHistory());
  const [summary, setSummary] = useState(() => getSkillSummary());
  const [mistakes, setMistakes] = useState(() => getMistakes());
  const [showAllMistakes, setShowAllMistakes] = useState(false);

  // Show honest local data by default; offer optional sample preview only when local history is empty
  const hasRealProgress = history.length > 0 || mistakes.length > 0;
  const [previewDemoLedger, setPreviewDemoLedger] = useState(false);
  const [expandedMistakeId, setExpandedMistakeId] = useState<string | null>(null);

  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [criteriaModalOpen, setCriteriaModalOpen] = useState(false);
  const [attemptsModalOpen, setAttemptsModalOpen] = useState(false);
  const [drillSession, setDrillSession] = useState<{
    mistakes: MistakeRecord[];
    title: string;
  } | null>(null);
  const [transferPanelOpen, setTransferPanelOpen] = useState(false);
  const [transferNotice, setTransferNotice] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const refreshLocalProgress = () => {
    setTargetBandState(getTargetBand());
    const nextHistory = getHistory();
    const nextMistakes = getMistakes();
    setHistory(nextHistory);
    setSummary(getSkillSummary());
    setMistakes(nextMistakes);
    // Keep active drill session synchronized with resolved flags
    setDrillSession((prev) => {
      if (!prev) return null;
      const byId = new Map(nextMistakes.map((m) => [m.id, m]));
      return {
        ...prev,
        mistakes: prev.mistakes.map((m) => byId.get(m.id) ?? m),
      };
    });
  };

  const handleDownloadBackup = () => {
    const json = exportProgressBackup();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `easy9band-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setTransferNotice('Файл резервной копии скачан — откройте его на другом устройстве для переноса прогресса.');
  };

  const handleImportBackupFile = async (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setTransferNotice('Файл резервной копии слишком большой (максимум 2 МБ).');
      return;
    }
    const text = await file.text();
    const res = importProgressBackup(text);
    if (res.ok) {
      refreshLocalProgress();
      setTransferNotice(
        `Прогресс объединён: добавлено попыток — ${res.importedAttempts}, ошибок — ${res.importedMistakes}.`,
      );
    } else {
      setTransferNotice(res.error ?? 'Ошибка импорта файла.');
    }
  };

  // Lazy-load secondary hero image only when theme switches or toggle is hovered
  const [loadedHeroThemes, setLoadedHeroThemes] = useState<{ light: boolean; dark: boolean }>(() => ({
    light: theme === 'light',
    dark: theme === 'dark',
  }));
  const { isFocusMode } = useFocusMode();

  useEffect(() => {
    setLoadedHeroThemes((prev) =>
      prev[theme] ? prev : { ...prev, [theme]: true },
    );
  }, [theme]);

  const preloadOtherHero = () => {
    const other = theme === 'dark' ? 'light' : 'dark';
    setLoadedHeroThemes((prev) => (prev[other] ? prev : { ...prev, [other]: true }));
  };

  // Close mobile drawer automatically on Escape or viewport grow >= 1024px
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    mq.addEventListener('change', onChange);
    window.addEventListener('keydown', onKey);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  // Hero Interactive Reading Mini-Quiz state (Q12 pre-solved as example; Q13 & Q14 try-it)
  const [heroAnswers, setHeroAnswers] = useState<Partial<Record<HeroQuestionId, TfngOption>>>({
    '12': 'TRUE',
  });
  const [focusedHeroQ, setFocusedHeroQ] = useState<HeroQuestionId>('12');

  const handleHeroPick = (qId: HeroQuestionId, pick: TfngOption) => {
    setHeroAnswers((prev) => ({ ...prev, [qId]: pick }));
    setFocusedHeroQ(qId);
  };

  const heroSolvedCount = Object.keys(heroAnswers).length;
  const focusedHeroMeta = HERO_QUIZ[focusedHeroQ];
  const focusedHeroAnswer = heroAnswers[focusedHeroQ];

  // Student session code join form
  const [sessionCodeDraft, setSessionCodeDraft] = useState('');
  const [sessionCodeError, setSessionCodeError] = useState<string | null>(null);

  const handleJoinSessionSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (activeAttempt?.module === 'examination') {
      setSessionCodeError(
        'У вас уже есть незавершённый экзамен — завершите или продолжите его в верхней панели.',
      );
      return;
    }
    const clean = sessionCodeDraft.trim().toUpperCase();
    if (!clean) {
      setSessionCodeError('Введите код сессии от преподавателя (например, SCH-4821)');
      return;
    }
    if (!/^[A-Z0-9-]{4,24}$/.test(clean)) {
      setSessionCodeError('Код должен содержать от 4 до 24 латинских букв, цифр или дефис');
      return;
    }
    setSessionCodeError(null);
    onStartExamination(clean);
  };

  const activeAttempt = getActiveAttempt();

  const handleSelectTarget = (band: number) => {
    setTargetBand(band);
    setTargetBandState(band);
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
    setMistakes([]);
    setShowAllMistakes(false);
    setExpandedMistakeId(null);
    setDrillSession(null);
    setSummary(getSkillSummary());
  };

  const launchSection = (id: SectionId) => {
    if (id === 'speaking') onStartSpeaking();
    else onStartModule(id);
  };

  const showDemoMode = !hasRealProgress && previewDemoLedger;

  const demoValues = Object.values(DEMO_SCORES);
  const demoAverageBand =
    Math.round((demoValues.reduce((a, b) => a + b, 0) / demoValues.length) * 2) / 2;

  const realSkillBands = (['listening', 'reading', 'writing', 'speaking'] as const)
    .map((id) => summary[id].latestBand)
    .filter((b): b is number => b !== null);
  const averageBand = showDemoMode
    ? demoAverageBand
    : realSkillBands.length > 0
      ? Math.round((realSkillBands.reduce((a, b) => a + b, 0) / realSkillBands.length) * 2) / 2
      : null;

  const latestAttempt = history[0] ?? null;
  const latestQuestionAttempt =
    history.find((h) => h.module === 'reading' || h.module === 'listening') ?? null;
  const latestTestMistakes = latestQuestionAttempt
    ? getMistakesForAttempt(latestQuestionAttempt, mistakes)
    : [];
  const latestUnresolvedCount = latestTestMistakes.filter((m) => !m.resolved).length;
  const targetGap = averageBand !== null ? Math.max(0, +(targetBand - averageBand).toFixed(1)) : null;
  const targetProgressPct =
    averageBand !== null ? Math.min(100, Math.round((averageBand / targetBand) * 100)) : 0;

  useEffect(() => {
    if (isFocusMode) setMobileMenuOpen(false);
  }, [isFocusMode]);

  return (
    <div
      id="top"
      className="relative min-h-screen flex flex-col bg-[#F7F4EE] text-[#1F1B16] dark:bg-[#161513] dark:text-[#EFE9DE] transition-colors overflow-x-clip"
    >
      {/* Quiet Sticky Header (hidden in Concentration Mode) */}
      {!isFocusMode && (
      <header className="no-print sticky top-0 z-40 h-16 border-b border-[#1F1B16]/10 bg-[#F7F4EE]/90 dark:border-[#EFE9DE]/10 dark:bg-[#161513]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
          <BrandLogo href="#top" />

          <nav aria-label="Основная навигация" className="hidden lg:flex items-center gap-1">
            <a
              href="#sections-grid"
              className="inline-flex h-9 items-center px-3 rounded-[8px] text-sm text-[#584F45] hover:text-[#1F1B16] hover:bg-[#EFE9DF] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE] dark:hover:bg-[#262421] transition-colors whitespace-nowrap"
            >
              Секции
            </a>
            <button
              type="button"
              onClick={onStartPractice}
              className="inline-flex h-9 items-center px-3 rounded-[8px] text-sm text-[#584F45] hover:text-[#1F1B16] hover:bg-[#EFE9DF] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE] dark:hover:bg-[#262421] transition-colors whitespace-nowrap cursor-pointer"
            >
              Тренировка
            </button>
            <button
              type="button"
              onClick={() => setCriteriaModalOpen(true)}
              className="inline-flex h-9 items-center px-3 rounded-[8px] text-sm text-[#584F45] hover:text-[#1F1B16] hover:bg-[#EFE9DF] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE] dark:hover:bg-[#262421] transition-colors whitespace-nowrap cursor-pointer"
            >
              Критерии
            </button>
            <a
              href="#progress-section"
              className="inline-flex h-9 items-center px-3 rounded-[8px] text-sm text-[#584F45] hover:text-[#1F1B16] hover:bg-[#EFE9DF] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE] dark:hover:bg-[#262421] transition-colors whitespace-nowrap"
            >
              Прогресс
            </a>
            <button
              type="button"
              onClick={() => setTeacherModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 px-3 rounded-[8px] text-sm text-[#6C6357] hover:text-[#1F1B16] hover:bg-[#EFE9DF] dark:text-[#90897E] dark:hover:text-[#EFE9DE] dark:hover:bg-[#262421] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{adminRole === 'developer' ? 'Портал Dev' : 'Для учителя'}</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0" onPointerEnter={preloadOtherHero}>
            <FocusModeButton />
            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />

            <AppButton
              variant="primary"
              size="sm"
              onClick={() => onStartExamination()}
              className="hidden lg:inline-flex"
            >
              Пробный экзамен
            </AppButton>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Закрыть меню навигации' : 'Открыть меню навигации'}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#1F1B16]/12 bg-[#FDFBF7] text-[#584F45] hover:bg-[#EFE9DF] hover:text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#ADA69B] dark:hover:bg-[#262421] dark:hover:text-[#EFE9DE] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </header>
      )}

      {/* Mobile & Tablet Drawer */}
      {mobileMenuOpen && !isFocusMode && (
        <div
          className="lg:hidden fixed inset-x-0 top-16 bottom-0 z-[39] flex flex-col justify-between border-t border-[#1F1B16]/10 bg-[#F7F4EE] dark:border-[#EFE9DE]/10 dark:bg-[#161513] p-6 overflow-y-auto"
          role="dialog"
          aria-label="Мобильная навигация"
        >
          <nav className="flex flex-col gap-1">
            <a
              href="#sections-grid"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center justify-between px-3 rounded-[8px] text-base font-medium hover:bg-[#EFE9DF] dark:hover:bg-[#262421]"
            >
              <span>Секции экзамена</span>
              <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                4 части
              </span>
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onStartPractice();
              }}
              className="flex h-11 items-center justify-between px-3 rounded-[8px] text-base font-medium hover:bg-[#EFE9DF] dark:hover:bg-[#262421] cursor-pointer"
            >
              <span>Короткая тренировка</span>
              <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                5–20 мин
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCriteriaModalOpen(true);
              }}
              className="flex h-11 items-center justify-between px-3 rounded-[8px] text-base font-medium hover:bg-[#EFE9DF] dark:hover:bg-[#262421] cursor-pointer"
            >
              <span>Критерии и шкала Band</span>
              <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                0–9.0
              </span>
            </button>
            <a
              href="#progress-section"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center justify-between px-3 rounded-[8px] text-base font-medium hover:bg-[#EFE9DF] dark:hover:bg-[#262421]"
            >
              <span>Прогресс и книга ошибок</span>
              <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                Локально
              </span>
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setTeacherModalOpen(true);
              }}
              className="flex h-11 items-center justify-between px-3 rounded-[8px] text-base font-medium hover:bg-[#EFE9DF] dark:hover:bg-[#262421] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#6C6357] dark:text-[#90897E]" strokeWidth={1.5} />
                <span>{adminRole === 'developer' ? 'Портал Dev' : 'Для учителя'}</span>
              </span>
              <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                По паролю
              </span>
            </button>
          </nav>

          <div className="pt-6 border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 flex flex-col gap-3">
            <AppButton
              variant="primary"
              size="lg"
              onClick={() => {
                setMobileMenuOpen(false);
                onStartExamination();
              }}
              className="w-full"
            >
              <span>Начать пробный экзамен</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </AppButton>
          </div>
        </div>
      )}

      <PageTransition transitionKey="home-main" className="flex-1 flex flex-col">
        <main className="flex-1">
          {/* Active Attempt Resume Strip */}
          {activeAttempt && (
            <div className="border-b border-[#1F1B16]/12 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18]">
              <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#8F1D22]/10 text-[#8F1D22] dark:bg-[#DF6C70]/15 dark:text-[#DF6C70]">
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm min-w-0">
                    <span className="font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                      Незавершённая попытка
                    </span>
                    <span aria-hidden="true" className="text-[#6C6357] dark:text-[#90897E]">
                      ·
                    </span>
                    <span className="truncate text-[#584F45] dark:text-[#ADA69B]">
                      {activeAttempt.label}
                    </span>
                  </div>
                </div>
                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (activeAttempt.module === 'examination') {
                      onStartExamination();
                    } else if (activeAttempt.module === 'speaking') {
                      onStartSpeaking();
                    } else {
                      onStartModule(activeAttempt.module);
                    }
                  }}
                >
                  <span>Продолжить</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </AppButton>
              </div>
            </div>
          )}

          {/* Section 1: Scene Hero + Live Try-It Reading Mini-Quiz */}
          <section
            aria-labelledby="hero-heading"
            className="relative overflow-hidden pb-16 sm:pb-20 border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10"
          >
            {/* Sunlit Desk (Light) & Evening Desk Lamp (Dark) Backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[440px] lg:h-[604px] z-0 overflow-hidden"
            >
              {loadedHeroThemes.light && (
                <img
                  src="/assets/hero-light.jpg"
                  alt=""
                  width={1600}
                  height={900}
                  fetchPriority={theme === 'light' ? 'high' : 'auto'}
                  className={`absolute inset-0 h-full w-full object-cover object-[85%_92%] lg:object-[92%_96%] lg:scale-[1.08] origin-bottom-right transition-opacity duration-300 ${
                    theme === 'light' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
              {loadedHeroThemes.dark && (
                <img
                  src="/assets/hero-dark.jpg"
                  alt=""
                  width={1600}
                  height={900}
                  fetchPriority={theme === 'dark' ? 'high' : 'auto'}
                  className={`absolute inset-0 h-full w-full object-cover object-[86%_52%] lg:scale-[1.06] origin-right transition-opacity duration-300 ${
                    theme === 'dark' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
              <div className="hero-scene-veil absolute inset-0" />
            </div>

            <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-8">
              <div className="max-w-[600px] pt-14 pb-12 lg:pt-24 lg:pb-20">
                <div className="hero-enter inline-flex items-center gap-2 mb-5 font-mono-tabular text-xs text-[#8F1D22] dark:text-[#DF6C70]">
                  <span className="inline-block h-[2px] w-4 rounded-[1px] bg-[#8F1D22] dark:bg-[#DF6C70]" />
                  <span>IELTS Academic · симулятор экзамена</span>
                </div>

                <h1
                  id="hero-heading"
                  className="hero-enter hero-enter-2 font-editorial text-[36px] sm:text-[46px] lg:text-[58px] font-normal leading-[1.05] tracking-[-0.025em] text-[#1F1B16] dark:text-[#EFE9DE] mb-5"
                >
                  IELTS Academic
                  <br />
                  {'в\u00A0реальном формате'}
                </h1>

                <p className="hero-enter hero-enter-3 max-w-[472px] text-base sm:text-[18px] leading-[1.55] text-[#584F45] dark:text-[#ADA69B] mb-8">
                  Четыре секции с точными таймерами, проверкой по критериям и книгой ошибок — без регистрации, с сохранением прямо в браузере
                </p>

                <div className="hero-enter hero-enter-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                  <AppButton variant="primary" size="lg" onClick={() => onStartExamination()}>
                    <span>Начать пробный экзамен</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </AppButton>
                  <AppButton variant="secondary" size="lg" onClick={onStartPractice}>
                    <span>Тренировка · 5–20 мин</span>
                  </AppButton>
                </div>
              </div>

              {/* Rising Product Preview Window: Interactive Try-It Reading Mini-Quiz */}
              <div
                role="region"
                aria-label="Интерактивный мини-тест IELTS Reading"
                className="hero-enter hero-enter-4 studio-window-shadow rounded-[14px] border border-[#1F1B16]/16 bg-[#FDFBF7] dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] overflow-hidden"
              >
                <div className="flex items-center justify-between gap-4 h-12 px-4 sm:px-5 bg-[#F2EDE3] dark:bg-[#191815] border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10">
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#1F1B16] dark:text-[#EFE9DE] whitespace-nowrap">
                      <BookOpen
                        className="h-4 w-4 text-[#8F1D22] dark:text-[#DF6C70]"
                        strokeWidth={1.5}
                      />
                      <span>Reading · Passage 2</span>
                    </span>
                    <span className="hidden sm:inline font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E] whitespace-nowrap">
                      Q12–Q14 · True / False / Not Given
                    </span>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="hidden lg:inline font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                      Попробуйте ответить на Q13 и Q14
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[13px] font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#8F1D22] dark:bg-[#DF6C70]"
                      />
                      <span>41:18</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Left: Authentic Academic Passage (Inter reading font for effortless focus) */}
                  <article className="lg:col-span-7 p-5 sm:p-8 border-b lg:border-b-0 lg:border-r border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 bg-[#FDFBF7] dark:bg-[#1C1A18] font-reading">
                    <div className="flex items-center justify-between mb-3 font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                      <span>Paragraph C</span>
                      <span>Band 8.0 passage</span>
                    </div>
                    <h2 className="text-[19px] sm:text-[20px] font-semibold leading-snug tracking-[-0.01em] text-[#1F1B16] dark:text-[#EFE9DE] mb-4 max-w-[64ch]">
                      Acoustic engineering in Victorian reading rooms
                    </h2>
                    <p className="text-[15px] leading-[1.74] text-[#2B2620] dark:text-[#DDD6CC] mb-3.5 max-w-[64ch]">
                      When municipal architects designed public reading halls in the late nineteenth century, silence was treated as a structural material rather than an afterthought.{' '}
                      <span
                        role={heroAnswers['12'] ? 'button' : undefined}
                        tabIndex={heroAnswers['12'] ? 0 : undefined}
                        onClick={() => heroAnswers['12'] && setFocusedHeroQ('12')}
                        onKeyDown={(e) => {
                          if (heroAnswers['12'] && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            setFocusedHeroQ('12');
                          }
                        }}
                        className={`evidence-span ${heroAnswers['12'] ? 'is-revealed' : ''} ${
                          heroAnswers['12'] && focusedHeroQ === '12' ? 'is-active' : ''
                        }`}
                      >
                        Cork flooring laid over hollow timber joists absorbed footsteps before vibration could reach the domed ceiling
                      </span>
                      , allowing two hundred readers to share one chamber without partitions.
                    </p>
                    <p className="text-[15px] leading-[1.74] text-[#2B2620] dark:text-[#DDD6CC] mb-3.5 max-w-[64ch]">
                      Although contemporary critics assumed that heavy drapery was added mainly for ornament, surviving procurement ledgers tell a different story.{' '}
                      <span
                        role={heroAnswers['13'] ? 'button' : undefined}
                        tabIndex={heroAnswers['13'] ? 0 : undefined}
                        onClick={() => heroAnswers['13'] && setFocusedHeroQ('13')}
                        onKeyDown={(e) => {
                          if (heroAnswers['13'] && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            setFocusedHeroQ('13');
                          }
                        }}
                        className={`evidence-span ${heroAnswers['13'] ? 'is-revealed' : ''} ${
                          heroAnswers['13'] && focusedHeroQ === '13' ? 'is-active' : ''
                        }`}
                      >
                        Records from 1884 show that woollen curtains were commissioned solely to dampen street traffic from neighbouring cobbled avenues
                      </span>
                      , whereas ventilation shafts were left completely unlined until the early 1920s.
                    </p>
                    <p className="text-[15px] leading-[1.74] text-[#2B2620] dark:text-[#DDD6CC] max-w-[64ch]">
                      <span
                        role={heroAnswers['14'] ? 'button' : undefined}
                        tabIndex={heroAnswers['14'] ? 0 : undefined}
                        onClick={() => heroAnswers['14'] && setFocusedHeroQ('14')}
                        onKeyDown={(e) => {
                          if (heroAnswers['14'] && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            setFocusedHeroQ('14');
                          }
                        }}
                        className={`evidence-span ${heroAnswers['14'] ? 'is-revealed' : ''} ${
                          heroAnswers['14'] && focusedHeroQ === '14' ? 'is-active' : ''
                        }`}
                      >
                        No surviving survey indicates whether visiting scholars preferred the northern skylight wing to the lower gallery
                      </span>
                      , yet seating occupancy remained near capacity throughout winter terms.
                    </p>
                  </article>

                  {/* Right: Interactive Questions + Examiner Note */}
                  <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-6 bg-[#F2EDE3] dark:bg-[#191815]">
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-4 text-[13px] font-medium">
                        <span className="text-[#1F1B16] dark:text-[#EFE9DE]">Проверка по тексту</span>
                        <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                          {heroSolvedCount} / 3 проверено
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {(['12', '13', '14'] as const).map((qId) => {
                          const q = HERO_QUIZ[qId];
                          const picked = heroAnswers[qId];
                          const isFocused = focusedHeroQ === qId;
                          const isCorrect = picked === q.answer;

                          return (
                            <div
                              key={qId}
                              className={`p-3.5 rounded-[8px] border bg-[#FDFBF7] dark:bg-[#1C1A18] transition-colors ${
                                isFocused
                                  ? 'border-[#8F1D22]/30 shadow-[inset_3px_0_0_var(--accent-primary)] dark:border-[#DF6C70]/35'
                                  : 'border-[#1F1B16]/10 dark:border-[#EFE9DE]/10'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2.5 mb-2.5">
                                <button
                                  type="button"
                                  onClick={() => setFocusedHeroQ(qId)}
                                  className="flex gap-2.5 text-left min-w-0 cursor-pointer"
                                >
                                  <span className="font-mono-tabular text-xs font-medium text-[#8F1D22] dark:text-[#DF6C70] shrink-0 pt-0.5">
                                    Q{qId}
                                  </span>
                                  <span className="font-reading text-[13.5px] leading-snug text-[#1F1B16] dark:text-[#EFE9DE]">
                                    {q.prompt}
                                  </span>
                                </button>

                                <span
                                  className={`font-mono-tabular text-[11px] font-medium whitespace-nowrap pt-0.5 ${
                                    !picked
                                      ? 'text-[#6C6357] dark:text-[#90897E]'
                                      : isCorrect
                                        ? 'text-[#1F7A4A] dark:text-[#4CC38A]'
                                        : 'text-[#A62626] dark:text-[#E56A6F]'
                                  }`}
                                >
                                  {!picked
                                    ? 'Выберите'
                                    : isCorrect
                                      ? 'Верно'
                                      : `Ответ: ${q.answer}`}
                                </span>
                              </div>

                              <div className="flex flex-wrap gap-1.5 sm:pl-8">
                                {TFNG_CHOICES.map((opt) => {
                                  const showCorrect = Boolean(picked) && opt === q.answer;
                                  const showWrong = Boolean(picked) && opt === picked && opt !== q.answer;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => handleHeroPick(qId, opt)}
                                      className={`h-7 px-2.5 rounded-[4px] border font-mono-tabular text-[11px] font-medium transition-colors cursor-pointer ${
                                        showCorrect
                                          ? 'border-[#1F7A4A] bg-[#1F7A4A]/10 text-[#1F7A4A] dark:border-[#4CC38A] dark:bg-[#4CC38A]/15 dark:text-[#4CC38A]'
                                          : showWrong
                                            ? 'border-[#A62626] bg-[#A62626]/10 text-[#A62626] dark:border-[#E56A6F] dark:bg-[#E56A6F]/15 dark:text-[#E56A6F]'
                                            : 'border-[#1F1B16]/12 bg-[#F2EDE3] text-[#584F45] hover:bg-[#EFE9DF] hover:text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:bg-[#191815] dark:text-[#ADA69B] dark:hover:bg-[#262421] dark:hover:text-[#EFE9DE]'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Signature Examiner Margin Note */}
                    <div
                      aria-live="polite"
                      className="mt-4 px-3.5 py-3 border-l-2 border-[#8F1D22] bg-[#8F1D22]/[0.07] dark:border-[#DF6C70] dark:bg-[#DF6C70]/[0.12] rounded-r-[6px]"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1 font-mono-tabular text-[11px] font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                        <span>
                          {focusedHeroAnswer ? focusedHeroMeta.ref : `Вопрос Q${focusedHeroQ} · проверка`}
                        </span>
                        <span>
                          {!focusedHeroAnswer
                            ? 'Ожидает ответа'
                            : focusedHeroAnswer === focusedHeroMeta.answer
                              ? `${focusedHeroMeta.answer} · верно`
                              : `Ответ: ${focusedHeroMeta.answer}`}
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed text-[#1F1B16] dark:text-[#EFE9DE]">
                        {focusedHeroAnswer
                          ? focusedHeroMeta.explanation
                          : 'Выберите TRUE, FALSE или NOT GIVEN — сразу подсветится предложение-доказательство в тексте и комментарий экзаменатора.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: 01 — Clear 4-Section IELTS Launchpad (No Fake Previews, Bold Start CTAs) */}
          <section
            id="sections-grid"
            aria-labelledby="sections-heading"
            className="scroll-mt-16 py-16 sm:py-24 border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10"
          >
            <div className="mx-auto max-w-[1200px] px-5 sm:px-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="max-w-[620px]">
                  <div className="inline-flex items-center gap-2.5 mb-2.5 font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                    <span className="text-[#8F1D22] dark:text-[#DF6C70]">01</span>
                    <span>Выберите секцию или полный экзамен</span>
                  </div>
                  <h2
                    id="sections-heading"
                    className="font-editorial text-[28px] sm:text-[38px] font-normal leading-[1.12] tracking-[-0.02em] text-[#1F1B16] dark:text-[#EFE9DE]"
                  >
                    Четыре части по регламенту IELTS Academic
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#584F45] dark:text-[#ADA69B]">
                    Нажмите на нужную секцию, чтобы сразу начать тест — без лишних переходов и превью.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onStartPractice}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#1F1B16]/16 bg-[#FDFBF7] px-4 text-xs sm:text-sm font-medium text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:hover:bg-[#262421] transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <span>Короткая тренировка (5–20 мин)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Featured Full Exam Banner — Bold & Unmistakable */}
              <div className="relative overflow-hidden rounded-[14px] border border-[#1F1B16] bg-[#1F1B16] text-[#FDFBF7] dark:border-[#DF6C70]/35 dark:bg-[#211E1B] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md">
                <div className="space-y-2.5 max-w-2xl">
                  <div className="inline-flex flex-wrap items-center gap-2 font-mono-tabular text-[11px]">
                    <span className="rounded-full bg-[#8F1D22] px-2.5 py-0.5 font-semibold text-white">
                      Полный экзамен
                    </span>
                    <span className="text-[#D8CFC3]">2 ч 45 мин · подряд как на реальном IELTS</span>
                  </div>
                  <h3 className="font-editorial text-2xl sm:text-[28px] font-normal leading-tight text-[#FDFBF7]">
                    Пройдите весь экзамен целиком с общим Band
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs font-mono-tabular text-[#D8CFC3]">
                    <span className="rounded-[6px] bg-white/10 px-2.5 py-1">1. Listening</span>
                    <span aria-hidden="true" className="opacity-50">→</span>
                    <span className="rounded-[6px] bg-white/10 px-2.5 py-1">2. Reading</span>
                    <span aria-hidden="true" className="opacity-50">→</span>
                    <span className="rounded-[6px] bg-white/10 px-2.5 py-1">3. Writing</span>
                    <span aria-hidden="true" className="opacity-50">→</span>
                    <span className="rounded-[6px] bg-[#DF6C70]/20 text-[#F7B6B9] px-2.5 py-1">
                      Итоговый Band
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStartExamination()}
                    className="apple-press inline-flex h-12 items-center justify-center gap-2.5 rounded-[10px] bg-[#8F1D22] hover:bg-[#A82329] px-6 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Начать полный экзамен</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 2×2 Interactive Section Launch Cards (All 4 immediately clickable!) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {SECTION_SPECS.map((sec) => {
                  const latestBand = summary[sec.id].latestBand;
                  return (
                    <div
                      key={sec.id}
                      className="group rounded-[14px] border border-[#1F1B16]/14 bg-[#FDFBF7] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] p-6 flex flex-col justify-between gap-5 hover:-translate-y-0.5 hover:border-[#8F1D22]/45 hover:shadow-md dark:hover:border-[#DF6C70]/45 transition-all"
                    >
                      <div className="space-y-4">
                        {/* Icon + Timing + Latest Band */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border ${sec.badgeCls}`}
                            >
                              <SkillIcon id={sec.id} className="h-5 w-5" />
                            </span>
                            <div>
                              <h3 className="font-editorial text-[24px] font-normal leading-tight text-[#1F1B16] dark:text-[#EFE9DE]">
                                {sec.title}
                              </h3>
                              <p className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                                {sec.duration} · {sec.format}
                              </p>
                            </div>
                          </div>

                          {latestBand !== null && (
                            <span className="rounded-full border border-[#1F1B16]/12 bg-[#F2EDE3] dark:border-[#EFE9DE]/12 dark:bg-[#262421] px-2.5 py-1 font-mono-tabular text-xs font-semibold text-[#1F1B16] dark:text-[#EFE9DE] shrink-0">
                              Band {formatBandValue(latestBand)}
                            </span>
                          )}
                        </div>

                        <p className="text-[14.5px] leading-relaxed text-[#584F45] dark:text-[#ADA69B]">
                          {sec.description}
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {sec.highlights.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-[6px] border border-[#1F1B16]/10 bg-[#F2EDE3]/70 dark:border-[#EFE9DE]/10 dark:bg-[#161513] px-2.5 py-1 text-xs text-[#584F45] dark:text-[#ADA69B]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => launchSection(sec.id)}
                        className="apple-press w-full inline-flex h-12 items-center justify-between gap-3 rounded-[10px] bg-[#1F1B16] group-hover:bg-[#8F1D22] px-5 text-sm font-semibold text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513] dark:group-hover:bg-[#DF6C70] dark:group-hover:text-[#161513] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Play className="h-4 w-4 fill-current" />
                          <span>{sec.ctaLabel}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Compact Teacher Session Code Strip */}
              <div className="rounded-[12px] border border-[#1F1B16]/14 bg-[#FDFBF7] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3 text-sm text-[#584F45] dark:text-[#ADA69B]">
                  <Users
                    className="h-4 w-4 shrink-0 text-[#8F1D22] dark:text-[#DF6C70] mt-0.5 sm:mt-0"
                    strokeWidth={1.6}
                  />
                  <div>
                    <strong className="font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                      Есть код от преподавателя?
                    </strong>{' '}
                    Введите его сюда — результат автоматически попадёт в ведомость группы
                    {sessionCodeError && (
                      <p className="mt-1 text-xs text-[#8F1D22] dark:text-[#DF6C70]" role="alert">
                        {sessionCodeError}
                      </p>
                    )}
                  </div>
                </div>

                <form
                  onSubmit={handleJoinSessionSubmit}
                  className="flex items-center gap-2 shrink-0"
                  noValidate
                >
                  <label htmlFor="home-session-code" className="sr-only">
                    Код учебной сессии
                  </label>
                  <input
                    id="home-session-code"
                    type="text"
                    value={sessionCodeDraft}
                    onChange={(e) => {
                      setSessionCodeDraft(e.target.value.toUpperCase());
                      if (sessionCodeError) setSessionCodeError(null);
                    }}
                    placeholder="SCH-4821"
                    maxLength={24}
                    autoComplete="off"
                    spellCheck={false}
                    className="h-9 w-36 sm:w-40 px-3 rounded-[8px] border border-[#1F1B16]/18 bg-[#F7F4EE] font-mono-tabular text-sm uppercase tracking-[0.04em] text-[#1F1B16] placeholder:text-[#6C6357] focus:outline-none focus:border-[#8F1D22] dark:border-[#EFE9DE]/18 dark:bg-[#161513] dark:text-[#EFE9DE] dark:placeholder:text-[#90897E] dark:focus:border-[#DF6C70]"
                  />
                  <AppButton type="submit" variant="secondary" size="sm">
                    Войти по коду
                  </AppButton>
                </form>
              </div>
            </div>
          </section>

          {/* Section 3: 02 — Simple Progress & Latest Test Mistakes (goprep.gg clarity) */}
          <section
            id="progress-section"
            aria-labelledby="progress-heading"
            className="scroll-mt-16 py-16 sm:py-24"
          >
            <div className="mx-auto max-w-[1200px] px-5 sm:px-8 space-y-6">
              {/* Clean Header + Unobtrusive Attempts & Transfer Controls */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="max-w-[600px]">
                  <div className="inline-flex items-center gap-2.5 mb-2.5 font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                    <span className="text-[#8F1D22] dark:text-[#DF6C70]">02</span>
                    <span>Ваш прогресс</span>
                  </div>
                  <h2
                    id="progress-heading"
                    className="font-editorial text-[28px] sm:text-[38px] font-normal leading-[1.12] tracking-[-0.02em] text-[#1F1B16] dark:text-[#EFE9DE]"
                  >
                    Прогресс и книга ошибок
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#584F45] dark:text-[#ADA69B]">
                    Текущий Band, цель и ошибки из последнего теста — только вопросы, где вы ошиблись или поставили флажок.
                  </p>
                </div>

                {/* Unobtrusive nearby controls: Попытки + Перенос */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAttemptsModalOpen(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#1F1B16]/14 bg-[#FDFBF7] px-3 text-xs font-medium text-[#584F45] hover:border-[#1F1B16]/30 hover:text-[#1F1B16] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] dark:text-[#ADA69B] dark:hover:border-[#EFE9DE]/30 dark:hover:text-[#EFE9DE] transition-colors cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Попытки{history.length > 0 ? ` (${history.length})` : ''}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTransferPanelOpen((v) => !v);
                      setTransferNotice(null);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#1F1B16]/12 bg-transparent px-3 text-xs font-medium text-[#6C6357] hover:bg-[#EFE9DF] hover:text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:text-[#90897E] dark:hover:bg-[#262421] dark:hover:text-[#EFE9DE] transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Перенос</span>
                  </button>
                </div>
              </div>

              {transferPanelOpen && (
                <div className="rounded-[12px] border border-[#1F1B16]/14 bg-[#FDFBF7] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 max-w-xl">
                    <p className="font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                      Резервная копия прогресса (JSON)
                    </p>
                    <p className="text-[#584F45] dark:text-[#ADA69B]">
                      Скачайте файл, чтобы перенести историю попыток, цель и книгу ошибок на другое устройство.
                    </p>
                    {transferNotice && (
                      <p className="font-medium text-[#1F7A4A] dark:text-[#4CC38A]">{transferNotice}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AppButton variant="secondary" size="sm" onClick={handleDownloadBackup}>
                      <Download className="h-3.5 w-3.5" />
                      <span>Скачать</span>
                    </AppButton>
                    <label className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[#1F1B16]/18 bg-[#FDFBF7] px-3.5 text-[13px] font-medium text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:hover:bg-[#262421] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Загрузить JSON</span>
                      <input
                        type="file"
                        accept="application/json,.json"
                        className="sr-only"
                        onChange={(e) => {
                          void handleImportBackupFile(e.target.files?.[0] ?? null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* 3 Simple Top KPI Cards (goprep.gg simplicity) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Card 1: Current Band + 4 Skill Pills */}
                <div className="rounded-[12px] border border-[#1F1B16]/14 bg-[#FDFBF7] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] p-5 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#6C6357] dark:text-[#90897E]">
                      Текущий уровень
                    </p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-mono-tabular text-[34px] font-semibold leading-none text-[#1F1B16] dark:text-[#EFE9DE]">
                        {averageBand !== null ? formatBandValue(averageBand) : '—'}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                        / 9.0 Band
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {PROGRESS_MODULES.map((mod) => {
                      const val = showDemoMode ? DEMO_SCORES[mod.id] : summary[mod.id].latestBand;
                      const belowTarget = val !== null && val < targetBand;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => launchSection(mod.id)}
                          title={`Открыть ${mod.label}`}
                          className="rounded-[8px] border border-[#1F1B16]/10 bg-[#F2EDE3]/70 hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/10 dark:bg-[#161513] dark:hover:bg-[#262421] px-2 py-2 text-center transition-colors cursor-pointer"
                        >
                          <span className="block font-mono-tabular text-[10px] font-medium text-[#6C6357] dark:text-[#90897E]">
                            {mod.short}
                          </span>
                          <span
                            className={`mt-0.5 block font-mono-tabular text-sm font-semibold ${
                              val === null
                                ? 'text-[#90897E]'
                                : belowTarget
                                  ? 'text-[#8F1D22] dark:text-[#DF6C70]'
                                  : 'text-[#1F1B16] dark:text-[#EFE9DE]'
                            }`}
                          >
                            {val !== null ? formatBandValue(val) : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card 2: Target Goal */}
                <div className="rounded-[12px] border border-[#1F1B16]/14 bg-[#FDFBF7] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#6C6357] dark:text-[#90897E]">
                        Ваша цель
                      </p>
                      {targetGap !== null && (
                        <span
                          className={`font-mono-tabular text-[11px] font-medium ${
                            targetGap === 0
                              ? 'text-[#1F7A4A] dark:text-[#4CC38A]'
                              : 'text-[#8F1D22] dark:text-[#DF6C70]'
                          }`}
                        >
                          {targetGap === 0 ? 'Цель достигнута' : `Осталось +${formatBandValue(targetGap)}`}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-mono-tabular text-[34px] font-semibold leading-none text-[#1F1B16] dark:text-[#EFE9DE]">
                        {formatBandValue(targetBand)}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                        Band
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full rounded-full bg-[#EFE9DF] dark:bg-[#262421] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#8F1D22] dark:bg-[#DF6C70] transition-[width] duration-300"
                        style={{ width: `${targetProgressPct}%` }}
                      />
                    </div>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Выберите целевой Band"
                    className="flex flex-wrap gap-1.5"
                  >
                    {TARGET_BAND_OPTIONS.map((b) => {
                      const active = targetBand === b;
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => handleSelectTarget(b)}
                          className={`h-7 px-2.5 rounded-[6px] font-mono-tabular text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'border-transparent bg-[#8F1D22] text-[#FDFBF7] dark:bg-[#DF6C70] dark:text-[#161513]'
                              : 'border-[#1F1B16]/12 bg-[#F2EDE3]/70 text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/12 dark:bg-[#161513] dark:text-[#ADA69B] dark:hover:bg-[#262421]'
                          }`}
                        >
                          {formatBandValue(b)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card 3: Latest Test Summary */}
                <div className="rounded-[12px] border border-[#1F1B16]/14 bg-[#FDFBF7] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] p-5 flex flex-col justify-between gap-4">
                  {showDemoMode ? (
                    <>
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                            Последний тест · пример
                          </span>
                          <span className="text-[#6C6357] dark:text-[#90897E]">Сегодня</span>
                        </div>
                        <p className="mt-2 text-base font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                          Mock Reading · Вариант 2
                        </p>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10">
                        <span className="font-mono-tabular text-2xl font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                          Band 7.5
                        </span>
                        <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                          33/40 · 3 ошибки
                        </span>
                      </div>
                    </>
                  ) : latestAttempt ? (
                    <>
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                            Последний тест
                          </span>
                          <span className="text-[#6C6357] dark:text-[#90897E]">
                            {formatRelativeDate(latestAttempt.timestamp)}
                          </span>
                        </div>
                        <p className="mt-2 text-base font-medium text-[#1F1B16] dark:text-[#EFE9DE] line-clamp-2">
                          {latestAttempt.label}
                        </p>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10">
                        <span className="font-mono-tabular text-2xl font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                          Band {formatBandValue(latestAttempt.band)}
                        </span>
                        <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                          {typeof latestAttempt.raw === 'number' && typeof latestAttempt.total === 'number'
                            ? `${latestAttempt.raw}/${latestAttempt.total}`
                            : latestAttempt.module}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <p className="text-xs font-medium text-[#6C6357] dark:text-[#90897E]">
                          Последний тест
                        </p>
                        <p className="mt-2 text-base font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                          Тестов пока нет
                        </p>
                        <p className="mt-1 text-xs text-[#6C6357] dark:text-[#90897E]">
                          Пройдите любую секцию, чтобы увидеть свой результат.
                        </p>
                      </div>
                      <AppButton variant="primary" size="sm" onClick={() => onStartExamination()}>
                        <span>Начать тест</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </AppButton>
                    </>
                  )}
                </div>
              </div>

              {/* Main Card: Mistakes From the Latest Test ONLY */}
              <div className="rounded-[12px] border border-[#1F1B16]/16 bg-[#FDFBF7] dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#1F1B16]/12 dark:border-[#EFE9DE]/12 bg-[#F2EDE3]/80 dark:bg-[#191815]">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                        Ошибки в последнем тесте
                      </h3>
                      {showDemoMode ? (
                        <span className="rounded-full bg-[#8F1D22]/10 dark:bg-[#DF6C70]/15 px-2.5 py-0.5 font-mono-tabular text-[11px] font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                          Пример · Mock Reading
                        </span>
                      ) : latestQuestionAttempt ? (
                        <span className="rounded-full border border-[#1F1B16]/12 bg-[#FDFBF7] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] px-2.5 py-0.5 font-mono-tabular text-[11px] text-[#584F45] dark:text-[#ADA69B]">
                          {latestQuestionAttempt.label} · {formatRelativeDate(latestQuestionAttempt.timestamp)}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#6C6357] dark:text-[#90897E]">
                      {showDemoMode
                        ? 'Так будут выглядеть ваши ошибки после сдачи теста — нажмите на любую строку для подсказки.'
                        : latestQuestionAttempt
                          ? latestTestMistakes.length > 0
                            ? 'Показаны только неправильные ответы и пустые вопросы с флажком. Нажмите на строку для пояснения.'
                            : 'Пустые ответы без флажка не считаются ошибками.'
                          : 'После первого теста Reading или Listening здесь появятся только те вопросы, где вы ошиблись.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {showDemoMode ? (
                      <button
                        type="button"
                        onClick={() => setPreviewDemoLedger(false)}
                        className="rounded-[8px] border border-[#1F1B16]/16 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:hover:bg-[#262421] cursor-pointer"
                      >
                        Скрыть пример
                      </button>
                    ) : (
                      <>
                        {latestUnresolvedCount > 0 && latestQuestionAttempt && (
                          <button
                            type="button"
                            onClick={() =>
                              setDrillSession({
                                mistakes: latestTestMistakes,
                                title: `Ошибки · ${latestQuestionAttempt.label}`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#8F1D22] px-3.5 py-2 text-xs font-medium text-[#FDFBF7] hover:bg-[#741519] dark:bg-[#DF6C70] dark:text-[#161513] cursor-pointer transition-colors"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Повторить ошибки ({latestUnresolvedCount})</span>
                          </button>
                        )}
                        {latestTestMistakes.length > 5 && (
                          <button
                            type="button"
                            onClick={() => setShowAllMistakes((v) => !v)}
                            className="font-mono-tabular text-xs text-[#8F1D22] dark:text-[#DF6C70] hover:underline cursor-pointer"
                          >
                            {showAllMistakes ? 'Свернуть' : `Все (${latestTestMistakes.length})`}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Mistakes Body */}
                {showDemoMode ? (
                  <div className="divide-y divide-[#1F1B16]/10 dark:divide-[#EFE9DE]/10">
                    {DEMO_MISTAKES.map((item) => {
                      const expanded = expandedMistakeId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => setExpandedMistakeId(expanded ? null : item.id)}
                          className="w-full px-5 sm:px-6 py-4 text-left hover:bg-[#F2EDE3]/50 dark:hover:bg-[#24221F] transition-colors cursor-pointer"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-[5px] bg-[#8F1D22]/10 dark:bg-[#DF6C70]/15 px-2 py-0.5 font-mono-tabular text-xs font-semibold text-[#8F1D22] dark:text-[#DF6C70]">
                                  Q{item.questionNumber}
                                </span>
                                <span className="text-xs text-[#6C6357] dark:text-[#90897E]">
                                  {item.category}
                                </span>
                                {item.flagged && (
                                  <span className="inline-flex items-center gap-1 rounded-[5px] bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                                    <Flag className="h-3 w-3" />
                                    Флажок
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-[#1F1B16] dark:text-[#EFE9DE] leading-snug">
                                {item.prompt}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 font-mono-tabular text-xs shrink-0">
                              {item.userAnswer ? (
                                <span className="rounded bg-[#8F1D22]/10 dark:bg-[#DF6C70]/15 px-2 py-1 line-through text-[#8F1D22] dark:text-[#DF6C70]">
                                  {item.userAnswer}
                                </span>
                              ) : (
                                <span className="rounded bg-amber-500/12 px-2 py-1 text-amber-800 dark:text-amber-300">
                                  пусто
                                </span>
                              )}
                              <span className="text-[#6C6357]">→</span>
                              <span className="rounded bg-[#1F7A4A]/12 dark:bg-[#4CC38A]/15 px-2 py-1 font-semibold text-[#1F7A4A] dark:text-[#4CC38A]">
                                {item.correctAnswer}
                              </span>
                            </div>
                          </div>

                          {expanded && (
                            <p className="mt-3 pl-3 border-l-2 border-[#8F1D22]/35 dark:border-[#DF6C70]/40 text-xs sm:text-[13px] leading-relaxed text-[#584F45] dark:text-[#ADA69B]">
                              {item.tip}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : latestQuestionAttempt ? (
                  latestTestMistakes.length > 0 ? (
                    <div className="divide-y divide-[#1F1B16]/10 dark:divide-[#EFE9DE]/10">
                      {(showAllMistakes ? latestTestMistakes : latestTestMistakes.slice(0, 5)).map((m) => {
                        const hasDetails = Boolean(m.evidenceSnippet || m.evidenceParagraph);
                        const expanded = expandedMistakeId === m.id;
                        const isFlaggedBlank = Boolean(m.flagged && !m.userAnswer);

                        return (
                          <div
                            key={m.id}
                            role={hasDetails ? 'button' : undefined}
                            tabIndex={hasDetails ? 0 : undefined}
                            aria-expanded={hasDetails ? expanded : undefined}
                            onClick={() => {
                              if (hasDetails) setExpandedMistakeId(expanded ? null : m.id);
                            }}
                            onKeyDown={(e) => {
                              if (hasDetails && (e.key === 'Enter' || e.key === ' ')) {
                                e.preventDefault();
                                setExpandedMistakeId(expanded ? null : m.id);
                              }
                            }}
                            className={`px-5 sm:px-6 py-4 transition-colors ${
                              hasDetails
                                ? 'hover:bg-[#F2EDE3]/50 dark:hover:bg-[#24221F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8F1D22] dark:focus-visible:ring-[#DF6C70]'
                                : ''
                            } ${m.resolved ? 'opacity-65' : ''}`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded-[5px] bg-[#8F1D22]/10 dark:bg-[#DF6C70]/15 px-2 py-0.5 font-mono-tabular text-xs font-semibold text-[#8F1D22] dark:text-[#DF6C70]">
                                    Q{m.questionNumber}
                                  </span>
                                  <span className="text-xs text-[#6C6357] dark:text-[#90897E]">
                                    {m.category}
                                  </span>
                                  {isFlaggedBlank && (
                                    <span className="inline-flex items-center gap-1 rounded-[5px] bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                                      <Flag className="h-3 w-3" />
                                      Отмечено флажком
                                    </span>
                                  )}
                                  {m.resolved && (
                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F7A4A] dark:text-[#4CC38A]">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Отработано
                                    </span>
                                  )}
                                </div>
                                {m.prompt ? (
                                  <p className="text-sm text-[#1F1B16] dark:text-[#EFE9DE] leading-snug">
                                    {m.prompt}
                                  </p>
                                ) : (
                                  <p className="text-xs text-[#6C6357] dark:text-[#90897E]">
                                    Вопрос №{m.questionNumber} · {m.module === 'reading' ? 'Reading' : 'Listening'}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2 font-mono-tabular text-xs shrink-0">
                                {m.userAnswer ? (
                                  <span className="rounded bg-[#8F1D22]/10 dark:bg-[#DF6C70]/15 px-2 py-1 line-through text-[#8F1D22] dark:text-[#DF6C70]">
                                    {m.userAnswer}
                                  </span>
                                ) : (
                                  <span className="rounded bg-amber-500/12 px-2 py-1 text-amber-800 dark:text-amber-300">
                                    пусто (флажок)
                                  </span>
                                )}
                                <span className="text-[#6C6357]">→</span>
                                <span className="rounded bg-[#1F7A4A]/12 dark:bg-[#4CC38A]/15 px-2 py-1 font-semibold text-[#1F7A4A] dark:text-[#4CC38A]">
                                  {m.correctAnswer}
                                </span>
                              </div>
                            </div>

                            {expanded && hasDetails && (
                              <div className="mt-3 pl-3 border-l-2 border-[#8F1D22]/35 dark:border-[#DF6C70]/40 text-xs sm:text-[13px] leading-relaxed text-[#584F45] dark:text-[#ADA69B] space-y-1">
                                {m.evidenceParagraph && (
                                  <p className="font-mono-tabular text-[11px] font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                                    {m.evidenceParagraph}
                                  </p>
                                )}
                                {m.evidenceSnippet && <p>«{m.evidenceSnippet}»</p>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-5 sm:px-6 py-7 flex flex-col sm:flex-row sm:items-center gap-3 text-sm">
                      <CheckCircle2 className="h-5 w-5 text-[#1F7A4A] dark:text-[#4CC38A] shrink-0" />
                      <div className="space-y-0.5">
                        <p className="font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                          {typeof latestQuestionAttempt.raw === 'number' &&
                          typeof latestQuestionAttempt.total === 'number' &&
                          latestQuestionAttempt.raw === latestQuestionAttempt.total
                            ? 'В последнем тесте ни одной ошибки — отличный результат!'
                            : 'В последнем тесте нет ошибок для разбора'}
                        </p>
                        <p className="text-xs text-[#6C6357] dark:text-[#90897E]">
                          {typeof latestQuestionAttempt.raw === 'number' &&
                          typeof latestQuestionAttempt.total === 'number' &&
                          latestQuestionAttempt.raw === latestQuestionAttempt.total
                            ? 'Все ответы верны. Можно переходить к следующему варианту.'
                            : 'Пустые ответы в бланке не считаются ошибками. Если хотите сохранить сложный пустой вопрос сюда — отметьте его флажком во время теста.'}
                        </p>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="px-5 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-lg">
                      <p className="text-sm font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                        Здесь появятся ошибки вашего последнего теста
                      </p>
                      <p className="text-xs leading-relaxed text-[#6C6357] dark:text-[#90897E]">
                        Только те вопросы, где вы дали неверный ответ или отметили пустой вопрос флажком.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <AppButton variant="primary" size="sm" onClick={() => launchSection('reading')}>
                        Начать Reading
                      </AppButton>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewDemoLedger(true);
                          setExpandedMistakeId('demo-1');
                        }}
                        className="text-xs font-medium text-[#6C6357] hover:text-[#1F1B16] dark:text-[#90897E] dark:hover:text-[#EFE9DE] underline underline-offset-4 cursor-pointer"
                      >
                        Показать пример
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Quiet Single-Row Past Attempts Anchor (goprep.gg "Test History" pattern) */}
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAttemptsModalOpen(true)}
                  className="w-full rounded-[12px] border border-[#1F1B16]/12 bg-[#FDFBF7]/80 hover:bg-[#FDFBF7] hover:border-[#1F1B16]/25 dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18]/80 dark:hover:bg-[#1C1A18] dark:hover:border-[#EFE9DE]/25 px-5 py-3.5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#F2EDE3] dark:bg-[#262421] text-[#8F1D22] dark:text-[#DF6C70]">
                      <Clock className="h-4 w-4" strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                        Прошлые попытки · {history.length}
                      </p>
                      <p className="text-xs text-[#6C6357] dark:text-[#90897E] truncate">
                        Вся история пройденных тестов с результатами и разбором ошибок
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#6C6357] dark:text-[#90897E] shrink-0" />
                </button>
              )}
            </div>
          </section>
        </main>
      </PageTransition>

      {/* Quiet Footer */}
      <footer className="border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 py-10">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 flex flex-wrap items-center justify-between gap-5">
          <div className="flex flex-col gap-1">
            <span className="font-sans text-[15px] font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
              easy9band
            </span>
            <span className="text-[13px] text-[#6C6357] dark:text-[#90897E]">
              Подготовка к IELTS Academic · Не является официальным сайтом IELTS
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[13px] text-[#584F45] dark:text-[#ADA69B]">
            <a
              href="#sections-grid"
              className="hover:text-[#1F1B16] dark:hover:text-[#EFE9DE] transition-colors"
            >
              Секции
            </a>
            <a
              href="#progress-section"
              className="hover:text-[#1F1B16] dark:hover:text-[#EFE9DE] transition-colors"
            >
              Прогресс
            </a>
            <button
              type="button"
              onClick={() => setCriteriaModalOpen(true)}
              className="hover:text-[#1F1B16] dark:hover:text-[#EFE9DE] transition-colors cursor-pointer"
            >
              Критерии и шкала экзамена
            </button>
            <button
              type="button"
              onClick={() => setTeacherModalOpen(true)}
              className="hover:text-[#1F1B16] dark:hover:text-[#EFE9DE] transition-colors cursor-pointer"
            >
              {adminRole === 'developer' ? 'Портал Dev' : 'Для учителя'}
            </button>
          </div>
        </div>
      </footer>

      {criteriaModalOpen && (
        <Suspense fallback={null}>
          <ExamCriteriaModal
            isOpen={criteriaModalOpen}
            onClose={() => setCriteriaModalOpen(false)}
          />
        </Suspense>
      )}

      {teacherModalOpen && (
        <Suspense fallback={null}>
          <TeacherSessionsModal
            isOpen={teacherModalOpen}
            onClose={() => setTeacherModalOpen(false)}
            adminToken={adminToken}
            adminRole={adminRole}
            onAuthChange={onAuthChange}
            onLaunchSection={(target) => {
              setTeacherModalOpen(false);
              if (target === 'examination') onStartExamination();
              else if (target === 'speaking') onStartSpeaking();
              else onStartModule(target);
            }}
          />
        </Suspense>
      )}

      {drillSession && (
        <Suspense fallback={null}>
          <MistakeDrillModal
            isOpen={Boolean(drillSession)}
            mistakes={drillSession.mistakes}
            title={drillSession.title}
            onClose={() => setDrillSession(null)}
            onMistakesUpdated={refreshLocalProgress}
          />
        </Suspense>
      )}

      {attemptsModalOpen && (
        <Suspense fallback={null}>
          <AttemptsHistoryModal
            isOpen={attemptsModalOpen}
            history={history}
            mistakes={mistakes}
            onClose={() => setAttemptsModalOpen(false)}
            onDrillMistakes={(items, title) => {
              setAttemptsModalOpen(false);
              setDrillSession({ mistakes: items, title });
            }}
            onClearHistory={handleClearHistory}
          />
        </Suspense>
      )}
    </div>
  );
}
