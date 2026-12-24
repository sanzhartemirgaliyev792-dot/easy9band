import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Mic,
  PenTool,
  Play,
  Trash2,
} from 'lucide-react';
import {
  TARGET_BAND_OPTIONS,
  clearHistory,
  formatBandValue,
  getActiveAttempt,
  getHistory,
  getMistakeCategoryStats,
  getMistakes,
  getSkillSummary,
  getTargetBand,
  setTargetBand,
  type ProgressModule,
} from '../lib/progress';
import type { AuthRole } from '../lib/schoolClient';
import { ExamCriteriaModal } from './ExamCriteriaModal';
import { TeacherSessionsModal } from './TeacherSessionsModal';
import { AppButton, AppHeader, PageTransition } from './ui/DesignSystem';

export type ModuleTarget = 'writing' | 'reading' | 'listening';

interface HomeScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartModule: (module: ModuleTarget) => void;
  onStartSpeaking: () => void;
  onStartExamination: () => void;
  onStartPractice: () => void;
  adminToken: string | null;
  adminRole: AuthRole | null;
  onAuthChange: (token: string | null, role: AuthRole | null) => void;
}

const PROGRESS_MODULES: {
  id: ProgressModule;
  label: string;
}[] = [
  { id: 'listening', label: 'Listening' },
  { id: 'reading', label: 'Reading' },
  { id: 'writing', label: 'Writing' },
];

type SectionId = 'listening' | 'reading' | 'writing' | 'speaking';

interface SectionSlide {
  index: string;
  id: SectionId;
  title: string;
  subtitle: string;
  meta: string;
  description: string;
  ctaLabel: string;
}

const SECTION_SLIDES: SectionSlide[] = [
  {
    index: '01',
    id: 'listening',
    title: 'LISTENING',
    subtitle: 'Audio Comprehension',
    meta: '32–34 МИН · 40 ВОПРОСОВ',
    description:
      'Четыре оригинальные записи академического формата, одно прослушивание и мгновенный разбор всех ответов с транскриптом.',
    ctaLabel: 'Начать Listening',
  },
  {
    index: '02',
    id: 'reading',
    title: 'READING',
    subtitle: 'Academic Passages',
    meta: '60 МИН · 3 ТЕКСТА',
    description:
      'Три академические статьи, выделение ключевых фрагментов и двухколоночный разбор с подсветкой предложений Q#.',
    ctaLabel: 'Начать Reading',
  },
  {
    index: '03',
    id: 'writing',
    title: 'WRITING',
    subtitle: 'Task 1 & Essay',
    meta: '60 МИН · TASK 1 И 2',
    description:
      'Академический график и аргументативное эссе с детальным аудитом по четырём официальным критериям и эталоном Band 8.5.',
    ctaLabel: 'Начать Writing',
  },
  {
    index: '04',
    id: 'speaking',
    title: 'SPEAKING',
    subtitle: 'Part 1–3 Cue Cards',
    meta: '11–14 МИН · PART 1–3',
    description:
      'Актуальный банк тем, Cue Card с точными таймерами 1 и 2 минуты, запись ответа и режим скрытых вопросов для преподавателя.',
    ctaLabel: 'Начать Speaking',
  },
];

function formatRelativeDate(ts: number): string {
  const date = new Date(ts);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

/** Monochrome dark studio miniature UI previews inside the Slide .02 showcase cards */
function SectionPreviewVisual({ id, active }: { id: SectionId; active: boolean }) {
  const pad = active ? 'p-5 sm:p-6' : 'p-4';

  if (id === 'listening') {
    const heights = active
      ? [22, 42, 68, 36, 82, 54, 90, 46, 62, 30, 74, 48, 86, 40, 56, 26, 64, 38]
      : [26, 52, 74, 42, 86, 58, 72, 38, 66, 44, 58, 34];
    return (
      <div className={`flex h-full flex-col justify-between ${pad}`}>
        <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-mono-tabular uppercase tracking-[0.16em] text-[#7D818C] whitespace-nowrap">
          <span>{active ? 'SECTION 01 — 04' : 'SEC 01–04'}</span>
          <span>40 Q</span>
        </div>
        <div className="my-auto flex items-end justify-center gap-[5px] h-20 sm:h-24 px-1">
          {heights.map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className={`w-[3px] rounded-[1px] transition-colors ${
                i < Math.round(heights.length * 0.58)
                  ? 'bg-[#17181B] dark:bg-[#ECEEEF]'
                  : 'bg-[#17181B]/20 dark:bg-[#ECEEEF]/18'
              }`}
            />
          ))}
        </div>
        <div className="space-y-1.5">
          <div className="h-[2px] w-full bg-[#17181B]/12 dark:bg-[#ECEEEF]/12 overflow-hidden">
            <div className="h-full w-[58%] bg-[#17181B] dark:bg-[#ECEEEF]" />
          </div>
          <div className="flex items-center justify-between gap-2 font-mono-tabular text-[9px] sm:text-[10px] text-[#7D818C] whitespace-nowrap">
            <span>18:24</span>
            {active && <span>SINGLE PLAYBACK</span>}
            <span>32:00</span>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'reading') {
    return (
      <div className={`flex h-full flex-col justify-between ${pad}`}>
        <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-mono-tabular uppercase tracking-[0.16em] text-[#7D818C] whitespace-nowrap">
          <span>{active ? 'PASSAGE 01 — 03' : 'PASSAGE 1–3'}</span>
          <span>60:00</span>
        </div>
        <div className={`my-auto grid ${active ? 'grid-cols-12 gap-3.5' : 'grid-cols-1 gap-2'} items-start`}>
          <div className={`${active ? 'col-span-7' : ''} space-y-2`}>
            <div className="h-2.5 w-3/4 bg-[#17181B]/80 dark:bg-[#ECEEEF]/85" />
            <div className="h-1.5 w-full bg-[#17181B]/15 dark:bg-[#ECEEEF]/16" />
            <div className="h-1.5 w-11/12 bg-[#17181B]/15 dark:bg-[#ECEEEF]/16" />
            <div className="h-2 w-full bg-[#17181B]/28 dark:bg-[#ECEEEF]/26 border-l-2 border-[#17181B] dark:border-[#ECEEEF]" />
            <div className="h-1.5 w-5/6 bg-[#17181B]/15 dark:bg-[#ECEEEF]/16" />
          </div>
          {active && (
            <div className="col-span-5 space-y-1.5 border-l border-[#17181B]/10 dark:border-[#ECEEEF]/10 pl-3">
              {['Q12 · TRUE', 'Q13 · FALSE', 'Q14 · NG'].map((item, idx) => (
                <div
                  key={item}
                  className={`px-2 py-1 font-mono-tabular text-[9px] tracking-[0.08em] whitespace-nowrap border ${
                    idx === 0
                      ? 'border-[#17181B]/40 bg-[#17181B]/10 text-[#17181B] dark:border-[#ECEEEF]/40 dark:bg-[#ECEEEF]/12 dark:text-[#ECEEEF]'
                      : 'border-[#17181B]/10 text-[#7D818C] dark:border-[#ECEEEF]/10'
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 font-mono-tabular text-[9px] sm:text-[10px] text-[#7D818C] whitespace-nowrap">
          <span>{active ? 'SPLIT REVIEW' : 'READING'}</span>
          <span>Q1 — Q40</span>
        </div>
      </div>
    );
  }

  if (id === 'writing') {
    const bars = [38, 62, 51, 84, 72, 92];
    return (
      <div className={`flex h-full flex-col justify-between ${pad}`}>
        <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-mono-tabular uppercase tracking-[0.16em] text-[#7D818C] whitespace-nowrap">
          <span>{active ? 'TASK 1 & TASK 2' : 'TASK 1 / 2'}</span>
          <span>8.5</span>
        </div>
        <div className={`my-auto grid ${active ? 'grid-cols-12 gap-4' : 'grid-cols-1'} items-end`}>
          <div className={`${active ? 'col-span-6' : ''} flex items-end gap-1.5 h-16 sm:h-20 border-b border-[#17181B]/15 dark:border-[#ECEEEF]/15 pb-1`}>
            {bars.map((v, idx) => (
              <div
                key={idx}
                style={{ height: `${v}%` }}
                className={`flex-1 ${
                  idx === 5
                    ? 'bg-[#17181B] dark:bg-[#ECEEEF]'
                    : 'bg-[#17181B]/25 dark:bg-[#ECEEEF]/22'
                }`}
              />
            ))}
          </div>
          {active && (
            <div className="col-span-6 space-y-2 pb-1">
              <div className="flex justify-between font-mono-tabular text-[9px] text-[#7D818C]">
                <span>TA / TR</span>
                <span className="text-[#17181B] dark:text-[#ECEEEF]">8.0</span>
              </div>
              <div className="flex justify-between font-mono-tabular text-[9px] text-[#7D818C]">
                <span>CC</span>
                <span className="text-[#17181B] dark:text-[#ECEEEF]">8.5</span>
              </div>
              <div className="flex justify-between font-mono-tabular text-[9px] text-[#7D818C]">
                <span>LR / GRA</span>
                <span className="text-[#17181B] dark:text-[#ECEEEF]">8.0</span>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 font-mono-tabular text-[9px] sm:text-[10px] text-[#7D818C] whitespace-nowrap">
          <span>{active ? '150+ / 250+ WORDS' : 'ESSAY'}</span>
          <span>4 CRITERIA</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-full flex-col justify-between ${pad}`}>
      <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-mono-tabular uppercase tracking-[0.16em] text-[#7D818C] whitespace-nowrap">
        <span>CUE CARD</span>
        <span>P1–3</span>
      </div>
      <div className="my-auto text-center space-y-1.5">
        <p className={`font-mono-tabular ${active ? 'text-3xl sm:text-4xl' : 'text-2xl'} font-semibold tracking-[0.06em] text-[#17181B] dark:text-[#ECEEEF]`}>
          02:00
        </p>
        <p className="font-display text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[#7D818C] whitespace-nowrap">
          {active ? 'PREP 01:00 · SPEAK 02:00' : '1M PREP · 2M TALK'}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2 font-mono-tabular text-[9px] sm:text-[10px] text-[#7D818C] whitespace-nowrap">
        <span>{active ? 'LOCAL RECORDER' : 'MIC'}</span>
        <span>EXAMINER</span>
      </div>
    </div>
  );
}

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
  const [mistakeStats, setMistakeStats] = useState(() => getMistakeCategoryStats());
  const [showMistakes, setShowMistakes] = useState(false);
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [criteriaModalOpen, setCriteriaModalOpen] = useState(false);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const activeAttempt = getActiveAttempt();

  const handleSelectTarget = (band: number) => {
    setTargetBand(band);
    setTargetBandState(band);
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
    setMistakes([]);
    setMistakeStats([]);
    setShowMistakes(false);
    setSummary(getSkillSummary());
  };

  const launchSection = (id: SectionId) => {
    if (id === 'speaking') onStartSpeaking();
    else onStartModule(id);
  };

  const totalSlides = SECTION_SLIDES.length;
  const prevIdx = (activeSlideIdx - 1 + totalSlides) % totalSlides;
  const nextIdx = (activeSlideIdx + 1) % totalSlides;
  const currentSlide = SECTION_SLIDES[activeSlideIdx];
  const prevSlide = SECTION_SLIDES[prevIdx];
  const nextSlide = SECTION_SLIDES[nextIdx];

  const skillBands = PROGRESS_MODULES.map((m) => summary[m.id].latestBand).filter(
    (b): b is number => b !== null,
  );
  const averageBand =
    skillBands.length > 0
      ? Math.round((skillBands.reduce((a, b) => a + b, 0) / skillBands.length) * 2) / 2
      : null;

  const totalAttemptsCount = PROGRESS_MODULES.reduce((acc, m) => acc + summary[m.id].count, 0);

  return (
    <div className="relative min-h-screen flex flex-col studio-backdrop text-[var(--text-primary)] transition-colors overflow-x-clip">
      {/* Quiet Architectural Fixed Edge Rails (Desktop, matching reference corner chrome) */}
      <aside
        aria-label="Быстрый запуск секций"
        className="hidden xl:flex fixed left-7 bottom-10 z-30 flex-col items-center gap-4 text-[#828691] dark:text-[#656973]"
      >
        {[
          { id: 'listening' as const, label: 'Listening', icon: Headphones },
          { id: 'reading' as const, label: 'Reading', icon: BookOpen },
          { id: 'writing' as const, label: 'Writing', icon: PenTool },
          { id: 'speaking' as const, label: 'Speaking', icon: Mic },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => launchSection(item.id)}
              title={item.label}
              aria-label={`Открыть ${item.label}`}
              className="p-1 hover:text-[#17181B] dark:hover:text-[#ECEEEF] transition-colors cursor-pointer"
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          );
        })}
      </aside>

      <div
        aria-hidden="true"
        className="hidden xl:flex fixed right-7 bottom-10 z-30 flex-col items-center gap-3 text-[#828691] dark:text-[#656973] select-none pointer-events-none"
      >
        <span className="writing-vertical font-display text-[9px] font-semibold uppercase tracking-[0.3em]">
          SCROLL
        </span>
        <span className="h-10 w-[1px] bg-[#17181B]/25 dark:bg-[#ECEEEF]/25" />
      </div>

      {/* Top Minimal Architectural Header */}
      <div className="relative z-40">
        <AppHeader
          maxWidthClass="max-w-6xl"
          theme={theme}
          onToggleTheme={onToggleTheme}
          center={
            <nav
              aria-label="Основная навигация"
              className="flex items-center gap-8 font-display text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5C606A] dark:text-[#8E929C]"
            >
              <a
                href="#sections-grid"
                className="hover:text-[#17181B] dark:hover:text-[#ECEEEF] transition-colors whitespace-nowrap shrink-0"
              >
                Секции
              </a>
              <button
                type="button"
                onClick={onStartPractice}
                className="uppercase hover:text-[#17181B] dark:hover:text-[#ECEEEF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Тренировка
              </button>
              <button
                type="button"
                onClick={() => setCriteriaModalOpen(true)}
                className="uppercase hover:text-[#17181B] dark:hover:text-[#ECEEEF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Критерии
              </button>
              <a
                href="#progress-section"
                className="hover:text-[#17181B] dark:hover:text-[#ECEEEF] transition-colors whitespace-nowrap shrink-0"
              >
                Прогресс
              </a>
            </nav>
          }
          right={
            <button
              type="button"
              onClick={() => setTeacherModalOpen(true)}
              className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C606A] hover:text-[#17181B] dark:text-[#8E929C] dark:hover:text-[#ECEEEF] transition-colors px-2 py-1.5 cursor-pointer whitespace-nowrap"
            >
              {adminRole === 'developer' ? 'Портал Dev' : 'Для учителя'}
            </button>
          }
        />
      </div>

      <PageTransition transitionKey="home-main" className="relative z-10 w-full flex-1">
        <main className="w-full max-w-6xl mx-auto px-5 sm:px-8 pb-24">
          {/* Active Session Resume Strip */}
          {activeAttempt && (
            <div className="pt-8">
              <div className="studio-panel rounded-[4px] border border-[#17181B]/12 bg-white dark:border-[#ECEEEF]/10 dark:bg-[#1D1F23] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border border-[#17181B]/15 bg-[#F2F3F5] text-[#17181B] dark:border-[#ECEEEF]/15 dark:bg-[#141518] dark:text-[#ECEEEF]">
                    <Play className="h-3 w-3 fill-current" />
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0 text-xs sm:text-sm">
                    <span className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-[#17181B] dark:text-[#ECEEEF] whitespace-nowrap">
                      Незавершённая попытка
                    </span>
                    <span aria-hidden="true" className="text-[#828691] dark:text-[#656973]">
                      /
                    </span>
                    <span className="truncate text-[#5C606A] dark:text-[#989CA6]">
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
                    } else {
                      onStartModule(activeAttempt.module);
                    }
                  }}
                >
                  <span>Продолжить</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                </AppButton>
              </div>
            </div>
          )}

          {/* .01 — MONUMENTAL CENTERED HERO (matches Slide .01) */}
          <section
            id="studio-hero"
            aria-labelledby="hero-heading"
            className="relative scroll-mt-20 min-h-[78vh] sm:min-h-[82vh] flex flex-col justify-center py-16 sm:py-24"
          >
            <span
              aria-hidden="true"
              className="hidden md:block absolute left-0 bottom-10 font-mono-tabular text-xs font-medium tracking-[0.12em] text-[#828691] dark:text-[#656973]"
            >
              .01
            </span>

            <div className="mx-auto w-full max-w-3xl flex flex-col items-center text-center">
              {/* Typographic Lockup mirroring "I AM / TURA / A JUNIOR WEB-DESIGNER" */}
              <div className="inline-flex flex-col items-center">
                <span className="self-start pl-1 sm:pl-3 mb-2 font-display text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.34em] text-[#828691] dark:text-[#6B707B]">
                  IELTS ACADEMIC
                </span>

                <h1
                  id="hero-heading"
                  className="font-display text-[clamp(2.85rem,9.2vw,6.6rem)] font-extrabold uppercase tracking-[0.07em] leading-[0.95] text-[#17181B] dark:text-[#ECEEEF]"
                >
                  EASY9BAND
                </h1>

                <div className="self-end pr-1 sm:pr-2 mt-3 text-left font-display text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.26em] leading-[1.7] text-[#5C606A] dark:text-[#7F8490]">
                  <span className="block">ТЫСЯЧА ДЕТАЛЕЙ</span>
                  <span className="block">ОДИН ТОЧНЫЙ РЕЗУЛЬТАТ</span>
                </div>
              </div>

              {/* Studio Monochrome Actions */}
              <div className="mt-14 flex flex-wrap items-center justify-center gap-4">
                <AppButton variant="primary" size="lg" onClick={onStartExamination}>
                  <span>Полный пробный экзамен</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                </AppButton>

                <AppButton variant="secondary" size="lg" onClick={onStartPractice}>
                  <span>Тренировка · 5–20 мин</span>
                </AppButton>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#828691] dark:text-[#656973]">
                <span>Listening</span>
                <span aria-hidden="true">·</span>
                <span>Reading</span>
                <span aria-hidden="true">·</span>
                <span>Writing</span>
                <span aria-hidden="true">·</span>
                <span>Speaking</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setCriteriaModalOpen(true)}
                  className="uppercase underline decoration-[#17181B]/25 dark:decoration-[#ECEEEF]/25 underline-offset-4 hover:text-[#17181B] dark:hover:text-[#ECEEEF] transition-colors cursor-pointer"
                >
                  Критерии IELTS
                </button>
              </div>
            </div>
          </section>

          {/* Subtle Divider */}
          <div className="h-[1px] w-full bg-[#17181B]/8 dark:bg-[#ECEEEF]/[0.06]" />

          {/* .02 — SPOTLIGHT SHOWCASE STAGE FOR IELTS SECTIONS (matches Slide .02 KEET CAFE) */}
          <section
            id="sections-grid"
            aria-labelledby="sections-heading"
            className="relative scroll-mt-20 py-20 sm:py-28"
          >
            <span
              aria-hidden="true"
              className="hidden md:block absolute left-0 bottom-16 font-mono-tabular text-xs font-medium tracking-[0.12em] text-[#828691] dark:text-[#656973]"
            >
              .02
            </span>

            <h2 id="sections-heading" className="sr-only">
              Секции экзамена IELTS
            </h2>

            {/* 3-Card Focal Stage */}
            <div className="relative mx-auto max-w-4xl">
              <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-5">
                {/* Left Recessed Preview Card */}
                <button
                  type="button"
                  onClick={() => setActiveSlideIdx(prevIdx)}
                  aria-label={`Показать секцию ${prevSlide.title}`}
                  className="hidden md:block md:col-span-3 h-48 rounded-[3px] border border-[#17181B]/10 bg-white/75 dark:border-[#ECEEEF]/[0.06] dark:bg-[#191B1F] opacity-45 hover:opacity-75 scale-[0.94] hover:scale-[0.97] transition-[opacity,transform] duration-200 cursor-pointer text-left overflow-hidden studio-panel"
                >
                  <SectionPreviewVisual id={prevSlide.id} active={false} />
                </button>

                {/* Center Focal Card */}
                <div className="md:col-span-6 relative">
                  <div
                    onClick={() => launchSection(currentSlide.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        launchSection(currentSlide.id);
                      }
                    }}
                    className="group relative h-60 sm:h-68 rounded-[3px] border border-[#17181B]/14 bg-white dark:border-[#ECEEEF]/12 dark:bg-[#1E2025] studio-panel overflow-hidden cursor-pointer transition-colors hover:border-[#17181B]/35 dark:hover:border-[#ECEEEF]/28"
                  >
                    <SectionPreviewVisual id={currentSlide.id} active={true} />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white/95 via-white/35 to-transparent dark:from-[#16171A]/95 dark:via-[#16171A]/35 dark:to-transparent"
                    />
                  </div>

                  {/* Mobile Prev/Next Controls */}
                  <div className="flex md:hidden items-center justify-between mt-3">
                    <button
                      type="button"
                      onClick={() => setActiveSlideIdx(prevIdx)}
                      aria-label="Предыдущая секция"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-[#17181B]/15 dark:border-[#ECEEEF]/12 text-[#5C606A] dark:text-[#989CA6] cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#828691] dark:text-[#656973]">
                      {currentSlide.index} / 04
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSlideIdx(nextIdx)}
                      aria-label="Следующая секция"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-[#17181B]/15 dark:border-[#ECEEEF]/12 text-[#5C606A] dark:text-[#989CA6] cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Right Recessed Preview Card */}
                <button
                  type="button"
                  onClick={() => setActiveSlideIdx(nextIdx)}
                  aria-label={`Показать секцию ${nextSlide.title}`}
                  className="hidden md:block md:col-span-3 h-48 rounded-[3px] border border-[#17181B]/10 bg-white/75 dark:border-[#ECEEEF]/[0.06] dark:bg-[#191B1F] opacity-45 hover:opacity-75 scale-[0.94] hover:scale-[0.97] transition-[opacity,transform] duration-200 cursor-pointer text-left overflow-hidden studio-panel"
                >
                  <SectionPreviewVisual id={nextSlide.id} active={false} />
                </button>
              </div>

              {/* Bold Centered Display Title + Description + Dark Shadowed CTA */}
              <div className="relative z-10 -mt-5 sm:-mt-7 text-center flex flex-col items-center">
                <h3 className="font-display text-3xl sm:text-[44px] font-extrabold uppercase tracking-[0.1em] text-[#17181B] dark:text-[#ECEEEF]">
                  {currentSlide.title}
                </h3>

                <p className="mt-2 font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#828691] dark:text-[#787C87]">
                  {currentSlide.meta}
                </p>

                <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#5C606A] dark:text-[#989CA6]">
                  {currentSlide.description}
                </p>

                <div className="mt-7">
                  <AppButton
                    variant="primary"
                    size="md"
                    onClick={() => launchSection(currentSlide.id)}
                  >
                    <span>{currentSlide.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </AppButton>
                </div>
              </div>

              {/* Direct 4-Section Architectural Index Strip */}
              <div className="mt-14 pt-6 border-t border-[#17181B]/8 dark:border-[#ECEEEF]/[0.06] grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                {SECTION_SLIDES.map((item, idx) => {
                  const isActive = idx === activeSlideIdx;
                  return (
                    <div
                      key={item.id}
                      className={`group flex flex-col justify-between rounded-[3px] border p-3.5 transition-colors ${
                        isActive
                          ? 'border-[#17181B]/30 bg-white dark:border-[#ECEEEF]/22 dark:bg-[#1E2025]'
                          : 'border-transparent hover:border-[#17181B]/12 hover:bg-white/60 dark:hover:border-[#ECEEEF]/10 dark:hover:bg-[#1B1D21]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveSlideIdx(idx)}
                        className="text-left cursor-pointer space-y-1 w-full"
                      >
                        <div className="flex items-center justify-between font-mono-tabular text-[10px] tracking-[0.18em]">
                          <span
                            className={
                              isActive
                                ? 'text-[#17181B] dark:text-[#ECEEEF] font-semibold'
                                : 'text-[#828691] dark:text-[#656973]'
                            }
                          >
                            .{item.index}
                          </span>
                          <span className="text-[#828691] dark:text-[#656973] uppercase">
                            {item.subtitle.split(' ')[0]}
                          </span>
                        </div>
                        <p
                          className={`font-display text-xs sm:text-sm font-bold uppercase tracking-[0.14em] ${
                            isActive
                              ? 'text-[#17181B] dark:text-[#ECEEEF]'
                              : 'text-[#5C606A] dark:text-[#8E929C] group-hover:text-[#17181B] dark:group-hover:text-[#ECEEEF]'
                          }`}
                        >
                          {item.title}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => launchSection(item.id)}
                        className="mt-3 pt-2 border-t border-[#17181B]/8 dark:border-[#ECEEEF]/[0.06] flex items-center justify-between font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#828691] hover:text-[#17181B] dark:text-[#787C87] dark:hover:text-[#ECEEEF] transition-colors cursor-pointer"
                      >
                        <span>Открыть</span>
                        <ArrowRight className="h-3 w-3" strokeWidth={1.6} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Subtle Divider */}
          <div className="h-[1px] w-full bg-[#17181B]/8 dark:bg-[#ECEEEF]/[0.06]" />

          {/* .03 — SPLIT PROGRESS & ELEVATED STUDIO PANEL (matches Slide .03 CONTACT / CONTACT FORM) */}
          <section
            id="progress-section"
            aria-labelledby="progress-heading"
            className="relative scroll-mt-20 py-20 sm:py-28"
          >
            <span
              aria-hidden="true"
              className="hidden md:block absolute left-0 bottom-16 font-mono-tabular text-xs font-medium tracking-[0.12em] text-[#828691] dark:text-[#656973]"
            >
              .03
            </span>

            <div className="mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
              {/* Left Column — Editorial Info & Target Band (mirrors CONTACT column) */}
              <div className="lg:col-span-5 space-y-8 text-center lg:text-left">
                <div className="space-y-4">
                  <h2
                    id="progress-heading"
                    className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.12em] text-[#17181B] dark:text-[#ECEEEF]"
                  >
                    ПРОГРЕСС
                  </h2>
                  <p className="text-sm leading-relaxed text-[#5C606A] dark:text-[#989CA6]">
                    {averageBand !== null
                      ? `Текущий средний результат по последним попыткам: Band ${formatBandValue(averageBand)}. Все данные сохраняются локально в браузере.`
                      : 'Результаты всех секций и книга ошибок автоматически сохраняются локально в этом браузере без регистрации.'}
                  </p>
                </div>

                <div className="space-y-6 pt-2">
                  <div className="space-y-1">
                    <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
                      Средний Band
                    </p>
                    <p className="font-mono-tabular text-lg font-medium text-[#5C606A] dark:text-[#989CA6]">
                      {averageBand !== null ? `${formatBandValue(averageBand)} / 9.0` : 'Нет попыток'}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
                      Цель Band
                    </p>
                    <div
                      role="group"
                      aria-label="Выбор целевого Band"
                      className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-1 border border-[#17181B]/12 bg-white dark:border-[#ECEEEF]/10 dark:bg-[#191B1F] p-1 rounded-[3px]"
                    >
                      {TARGET_BAND_OPTIONS.map((b) => {
                        const active = targetBand === b;
                        return (
                          <button
                            key={b}
                            type="button"
                            onClick={() => handleSelectTarget(b)}
                            className={`apple-press rounded-[2px] px-2.5 py-1 font-mono-tabular text-xs font-medium cursor-pointer whitespace-nowrap select-none ${
                              active
                                ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                                : 'text-[#5C606A] hover:text-[#17181B] dark:text-[#8E929C] dark:hover:text-[#ECEEEF]'
                            }`}
                          >
                            {formatBandValue(b)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
                      Активность
                    </p>
                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
                      <span className="font-mono-tabular text-xs text-[#5C606A] dark:text-[#989CA6]">
                        {totalAttemptsCount > 0
                          ? `Завершено попыток: ${totalAttemptsCount}`
                          : 'Пройдите любую секцию для замера'}
                      </span>
                      {(history.length > 0 || mistakeStats.length > 0) && (
                        <button
                          type="button"
                          onClick={handleClearHistory}
                          className="inline-flex items-center gap-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#828691] hover:text-[#17181B] dark:text-[#787C87] dark:hover:text-[#ECEEEF] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Очистить</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column — Deep-Shadowed Matte Elevated Card (mirrors CONTACT FORM card) */}
              <div className="lg:col-span-7 studio-panel rounded-[4px] border border-[#17181B]/10 bg-white dark:border-[#ECEEEF]/[0.07] dark:bg-[#1D1F23] p-6 sm:p-9 space-y-8">
                <div className="text-center space-y-1.5">
                  <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
                    СВОДКА ПО СЕКЦИЯМ
                  </h3>
                  <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#828691] dark:text-[#6B707B]">
                    TARGET BAND {formatBandValue(targetBand)}
                  </p>
                </div>

                {/* Underline-rhythm skill gauges echoing the Contact Form horizontal lines */}
                <div className="space-y-6">
                  {PROGRESS_MODULES.map((mod) => {
                    const stats = summary[mod.id];
                    const pct =
                      stats.latestBand !== null
                        ? Math.min(100, Math.round((stats.latestBand / 9) * 100))
                        : 0;
                    const targetPct = Math.min(100, Math.round((targetBand / 9) * 100));
                    const gap =
                      stats.latestBand !== null
                        ? Number((targetBand - stats.latestBand).toFixed(1))
                        : null;

                    return (
                      <div key={mod.id} className="space-y-2.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#17181B] dark:text-[#ECEEEF]">
                              {mod.label}
                            </span>
                            <span className="font-mono-tabular text-[11px] text-[#828691] dark:text-[#6B707B]">
                              {stats.count > 0 ? `${stats.count} попыт.` : 'нет попыток'}
                            </span>
                          </div>

                          <div className="flex items-baseline gap-3">
                            {gap !== null && (
                              <span
                                className={`font-mono-tabular text-[11px] ${
                                  gap <= 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-[#828691] dark:text-[#787C87]'
                                }`}
                              >
                                {gap <= 0 ? 'Цель взята' : `−${formatBandValue(gap)}`}
                              </span>
                            )}
                            <span className="font-mono-tabular text-base font-semibold text-[#17181B] dark:text-[#ECEEEF]">
                              {stats.latestBand !== null ? formatBandValue(stats.latestBand) : '—'}
                              <span className="text-[11px] font-normal text-[#828691] dark:text-[#6B707B] ml-1">
                                / 9.0
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="relative h-[2px] w-full bg-[#17181B]/12 dark:bg-[#ECEEEF]/12">
                          <div
                            className="h-full bg-[#17181B] dark:bg-[#ECEEEF] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                            style={{ width: `${pct}%` }}
                          />
                          <span
                            aria-hidden="true"
                            style={{ left: `${targetPct}%` }}
                            className="absolute -top-1 -bottom-1 w-[2px] bg-[#17181B]/70 dark:bg-[#ECEEEF]/70"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mistake Book */}
                {mistakeStats.length > 0 && (
                  <div className="pt-6 border-t border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
                        Книга ошибок · {mistakeStats[0].category} ({mistakeStats[0].wrong}/{mistakeStats[0].total})
                      </span>
                      {mistakes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowMistakes((v) => !v)}
                          className="font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5C606A] hover:text-[#17181B] dark:text-[#989CA6] dark:hover:text-[#ECEEEF] underline underline-offset-4 cursor-pointer"
                        >
                          {showMistakes ? 'Скрыть' : `Все (${mistakes.length})`}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {mistakeStats.map((st) => (
                        <span
                          key={st.category}
                          className="inline-flex items-center gap-2 rounded-[2px] border border-[#17181B]/12 bg-[#F2F3F5] dark:border-[#ECEEEF]/10 dark:bg-[#141518] px-2.5 py-1 text-xs"
                        >
                          <span className="text-[#17181B] dark:text-[#D5D8DE]">{st.category}</span>
                          <span className="font-mono-tabular text-[#5C606A] dark:text-[#8E929C]">
                            {st.wrong}/{st.total}
                          </span>
                        </span>
                      ))}
                    </div>

                    {showMistakes && mistakes.length > 0 && (
                      <div className="rounded-[3px] border border-[#17181B]/10 dark:border-[#ECEEEF]/10 divide-y divide-[#17181B]/8 dark:divide-[#ECEEEF]/[0.06] max-h-56 overflow-y-auto bg-[#F2F3F5]/60 dark:bg-[#141518]">
                        {mistakes.slice(0, 12).map((m) => (
                          <div
                            key={m.id}
                            className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="font-mono-tabular text-[#828691] dark:text-[#6B707B]">
                                Q{m.questionNumber}
                              </span>
                              <span className="text-[#17181B] dark:text-[#ECEEEF]">{m.category}</span>
                              <span className="text-[#5C606A] dark:text-[#8E929C] truncate">
                                {m.sourceLabel}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 font-mono-tabular">
                              <span className="text-[#828691] dark:text-[#787C87] line-through">
                                {m.userAnswer}
                              </span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                {m.correctAnswer}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Recent Attempts */}
                {history.length > 0 && (
                  <div className="pt-6 border-t border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] space-y-2.5">
                    <div className="flex items-center justify-between font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-[#828691] dark:text-[#6B707B]">
                      <span>Последние попытки</span>
                      <span>Band</span>
                    </div>
                    <div className="divide-y divide-[#17181B]/8 dark:divide-[#ECEEEF]/[0.06]">
                      {history.slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          className="py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm"
                        >
                          <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <span className="font-medium text-[#17181B] dark:text-[#ECEEEF] truncate">
                              {item.label}
                            </span>
                            <span className="font-mono-tabular text-[11px] text-[#828691] dark:text-[#6B707B]">
                              {formatRelativeDate(item.timestamp)}
                              {typeof item.raw === 'number' && typeof item.total === 'number'
                                ? ` · ${item.raw}/${item.total}`
                                : ''}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono-tabular text-sm font-semibold text-[#17181B] dark:text-[#ECEEEF]">
                            {formatBandValue(item.band)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Centered Matte Shadowed CTA (echoing SEND MESSAGE →) */}
                <div className="pt-2 flex justify-center">
                  <AppButton variant="primary" size="md" onClick={onStartExamination}>
                    <span>Запустить полный экзамен</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </AppButton>
                </div>
              </div>
            </div>
          </section>
        </main>
      </PageTransition>

      {/* Architectural Editorial Footer (echoes "THE END / THANKS FOR WATCHING!") */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 py-14 border-t border-[#17181B]/8 dark:border-[#ECEEEF]/[0.06] text-center space-y-4">
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-[#828691] dark:text-[#656973]">
          IELTS ACADEMIC PREPARATION
        </p>
        <p className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-[0.18em] text-[#17181B] dark:text-[#ECEEEF]">
          EASY9BAND STUDIO
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 font-mono-tabular text-[11px] text-[#828691] dark:text-[#6B707B]">
          <span>Не является официальным сайтом IELTS</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setCriteriaModalOpen(true)}
            className="hover:text-[#17181B] dark:hover:text-[#ECEEEF] transition-colors cursor-pointer underline underline-offset-4 decoration-[#17181B]/20 dark:decoration-[#ECEEEF]/20"
          >
            Критерии и шкала экзамена
          </button>
        </div>
      </footer>

      <ExamCriteriaModal
        isOpen={criteriaModalOpen}
        onClose={() => setCriteriaModalOpen(false)}
      />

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
    </div>
  );
}
