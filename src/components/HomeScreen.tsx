import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Trash2,
  Users,
} from 'lucide-react';
import {
  TARGET_BAND_OPTIONS,
  clearHistory,
  formatBandValue,
  getActiveAttempt,
  getHistory,
  getSkillSummary,
  getTargetBand,
  setTargetBand,
  type ProgressModule,
} from '../lib/progress';
import type { AuthRole } from '../lib/schoolClient';
import { TeacherSessionsModal } from './TeacherSessionsModal';
import { AppButton, AppHeader, PageTransition } from './ui/DesignSystem';
import { SakuraBranchAccent, SakuraPetalMark } from './ui/SakuraMotif';

export type ModuleTarget = 'writing' | 'reading' | 'listening';

interface HomeScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartModule: (module: ModuleTarget) => void;
  onStartSpeaking: () => void;
  onStartExamination: () => void;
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

const EXAM_OVERVIEW_COLUMNS = [
  {
    index: '01',
    title: 'Что такое IELTS Academic',
    body: 'Международный экзамен по академическому английскому для поступления в университеты. Состоит из четырёх частей и оценивается по шкале от 0 до 9 с шагом 0.5.',
  },
  {
    index: '02',
    title: 'Как устроен тест на сайте',
    body: 'В полном режиме Listening, Reading и Writing идут подряд с точным таймером. После завершения открываются Overall Band, разбор ответов и PDF-отчёт.',
  },
  {
    index: '03',
    title: 'Школьные сессии',
    body: 'Преподаватель может создать сессию и выдать ученикам код. Результаты всех участников собираются в одной таблице с выгрузкой в Excel.',
  },
];

const SECTION_ROWS = [
  {
    index: '01',
    id: 'listening' as const,
    title: 'Listening',
    meta: '30 мин · 40 вопросов',
    description:
      'Четыре аудиозаписи с однократным прослушиванием и автоматической проверкой ответов.',
  },
  {
    index: '02',
    id: 'reading' as const,
    title: 'Reading',
    meta: '60 мин · 3 текста',
    description:
      'Три академические статьи, 40 заданий, выделение текста и разбор каждого ответа.',
  },
  {
    index: '03',
    id: 'writing' as const,
    title: 'Writing',
    meta: '60 мин · Task 1 и 2',
    description:
      'Описание графика и академическое эссе со счётчиком слов и оценкой по четырём критериям IELTS.',
  },
  {
    index: '04',
    id: 'speaking' as const,
    title: 'Speaking',
    meta: '11–14 мин · Part 1–3',
    description:
      'Темы для интервью, Cue Card с таймерами 1 и 2 минуты и режим скрытия вопросов для преподавателя.',
  },
];

function formatRelativeDate(ts: number): string {
  const date = new Date(ts);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

export function HomeScreen({
  theme,
  onToggleTheme,
  onStartModule,
  onStartSpeaking,
  onStartExamination,
  adminToken,
  adminRole,
  onAuthChange,
}: HomeScreenProps) {
  const [targetBand, setTargetBandState] = useState<number>(() => getTargetBand());
  const [history, setHistory] = useState(() => getHistory());
  const [summary, setSummary] = useState(() => getSkillSummary());
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const activeAttempt = getActiveAttempt();

  const handleSelectTarget = (band: number) => {
    setTargetBand(band);
    setTargetBandState(band);
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
    setSummary(getSkillSummary());
  };

  const skillBands = PROGRESS_MODULES.map((m) => summary[m.id].latestBand).filter(
    (b): b is number => b !== null,
  );
  const averageBand =
    skillBands.length > 0
      ? Math.round((skillBands.reduce((a, b) => a + b, 0) / skillBands.length) * 2) / 2
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors">
      {/* Swiss Hairline 3-Zone Header */}
      <AppHeader
        maxWidthClass="max-w-5xl"
        theme={theme}
        onToggleTheme={onToggleTheme}
        center={
          <nav
            aria-label="Основная навигация"
            className="flex items-center gap-7 text-[13px] font-medium text-[#5A5751] dark:text-[#A39E93]"
          >
            <a
              href="#about-ielts"
              className="hover:text-[#161616] dark:hover:text-[#F4F1EC] transition-colors whitespace-nowrap shrink-0"
            >
              Об экзамене
            </a>
            <a
              href="#sections-grid"
              className="hover:text-[#161616] dark:hover:text-[#F4F1EC] transition-colors whitespace-nowrap shrink-0"
            >
              Секции
            </a>
            <button
              type="button"
              onClick={onStartSpeaking}
              className="hover:text-[#161616] dark:hover:text-[#F4F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Speaking
            </button>
            <a
              href="#progress-section"
              className="hover:text-[#161616] dark:hover:text-[#F4F1EC] transition-colors whitespace-nowrap shrink-0"
            >
              Прогресс
            </a>
          </nav>
        }
        right={
          <AppButton
            variant="secondary"
            size="sm"
            onClick={() => setTeacherModalOpen(true)}
          >
            <Users className="h-3.5 w-3.5 text-[#5A5751] dark:text-[#A39E93]" />
            <span className="hidden sm:inline">
              {adminRole === 'developer' ? 'Портал разработчика' : 'Для учителя'}
            </span>
          </AppButton>
        }
      />

      {/* Main Editorial Grid */}
      <PageTransition transitionKey="home-main" className="w-full flex-1">
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 sm:pt-12 sm:pb-24 space-y-14 sm:space-y-20">
          {/* Active Session Resume Strip */}
          {activeAttempt && (
            <div className="border border-[#B83B5E]/40 bg-[#FCFBF8] dark:border-[#E47A96]/35 dark:bg-[#151517] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#B83B5E]/10 text-[#B83B5E] dark:bg-[#E47A96]/15 dark:text-[#E47A96]">
                  <Play className="h-3 w-3 fill-current" />
                </span>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 text-sm">
                  <span className="font-semibold text-[#B83B5E] dark:text-[#E47A96] whitespace-nowrap">
                    Незавершённая попытка
                  </span>
                  <span aria-hidden="true" className="text-[#D6D2C9] dark:text-[#F4F1EC]/20">
                    ·
                  </span>
                  <span className="truncate font-medium text-[#161616] dark:text-[#F4F1EC]">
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
                <ArrowRight className="h-3.5 w-3.5" />
              </AppButton>
            </div>
          )}

          {/* 1. SWISS-SAKURA EDITORIAL MASTHEAD */}
          <section
            id="studio-hero"
            aria-labelledby="hero-heading"
            className="relative scroll-mt-20 pt-2 sm:pt-4"
          >
            {/* Subtle ink-and-blossom sakura branch in top-right corner */}
            <SakuraBranchAccent className="hidden md:block absolute -top-2 right-0 w-[360px] h-[185px] opacity-90" />

            <div className="relative z-10 max-w-2xl space-y-6">
              <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5A5751] dark:text-[#A39E93]">
                <SakuraPetalMark className="h-3.5 w-3.5 text-[#B83B5E] dark:text-[#E47A96]" />
                <span>IELTS Academic · Пробное тестирование</span>
              </div>

              <h1
                id="hero-heading"
                style={{ textWrap: 'balance' }}
                className="font-display text-[clamp(2.25rem,4.8vw,3.75rem)] font-bold tracking-[-0.035em] leading-[1.06] text-[#161616] dark:text-[#F4F1EC]"
              >
                Пробный экзамен IELTS Academic
              </h1>

              <p className="text-base sm:text-[17px] leading-[1.65] text-[#5A5751] dark:text-[#A39E93] max-w-[58ch]">
                Учебная платформа для прохождения полного пробного теста IELTS или тренировки отдельных секций. При каждом запуске выдаётся случайный вариант, ответы Listening и Reading проверяются сразу, а Writing оценивается по официальным критериям экзамена.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <AppButton variant="primary" size="lg" onClick={onStartExamination}>
                  <span>Начать полный экзамен</span>
                  <ArrowRight className="h-4 w-4" />
                </AppButton>

                <a
                  href="#sections-grid"
                  className="apple-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#161616]/20 bg-[#FCFBF8] px-7 py-3 text-[15px] font-medium text-[#161616] hover:border-[#161616] hover:bg-white dark:border-[#F4F1EC]/20 dark:bg-[#151517] dark:text-[#F4F1EC] dark:hover:border-[#F4F1EC]/60 dark:hover:bg-[#1E1E21] whitespace-nowrap shrink-0 select-none"
                >
                  <span>Выбрать секцию</span>
                </a>

                <span className="tabular-nums text-xs sm:text-[13px] text-[#5A5751] dark:text-[#A39E93] pl-1">
                  2 ч 30 мин · без регистрации
                </span>
              </div>
            </div>
          </section>

          {/* 2. FACTUAL OVERVIEW — ABOUT THE EXAM & PLATFORM */}
          <section
            id="about-ielts"
            aria-labelledby="about-heading"
            className="scroll-mt-20 border-t border-[#161616] dark:border-[#F4F1EC]/25 pt-6 sm:pt-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <h2
                id="about-heading"
                className="font-display text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#161616] dark:text-[#F4F1EC]"
              >
                Об экзамене и сайте
              </h2>
              <span className="tabular-nums text-xs sm:text-[13px] text-[#5A5751] dark:text-[#A39E93]">
                Шкала оценки: Band 0.0 – 9.0
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7 md:gap-9">
              {EXAM_OVERVIEW_COLUMNS.map((col) => (
                <div
                  key={col.index}
                  className="space-y-2.5 border-t border-[#D6D2C9] dark:border-[#F4F1EC]/14 pt-4"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-tabular text-xs font-semibold text-[#B83B5E] dark:text-[#E47A96]">
                      {col.index}
                    </span>
                    <h3 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[#161616] dark:text-[#F4F1EC]">
                      {col.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-[1.65] text-[#5A5751] dark:text-[#A39E93]">
                    {col.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 3. FOUR EXAM SECTIONS — SWISS NUMBERED INDEX LEDGER */}
          <section
            id="sections-grid"
            aria-labelledby="sections-heading"
            className="scroll-mt-20 border-t border-[#161616] dark:border-[#F4F1EC]/25 pt-6 sm:pt-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <h2
                id="sections-heading"
                className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#161616] dark:text-[#F4F1EC]"
              >
                Секции экзамена
              </h2>
              <p className="text-xs sm:text-sm text-[#5A5751] dark:text-[#A39E93]">
                Любую часть можно пройти отдельно
              </p>
            </div>

            <div className="border-t border-b border-[#D6D2C9] dark:border-[#F4F1EC]/14 divide-y divide-[#D6D2C9] dark:divide-[#F4F1EC]/14">
              {SECTION_ROWS.map((row) => {
                const handleClick =
                  row.id === 'speaking' ? onStartSpeaking : () => onStartModule(row.id);

                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={handleClick}
                    className="group w-full text-left py-5 sm:py-6 px-3 sm:px-4 transition-colors duration-150 hover:bg-[#161616] hover:text-[#F6F4F0] dark:hover:bg-[#F4F1EC] dark:hover:text-[#0E0E0F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B5E] dark:focus-visible:ring-[#E47A96]"
                  >
                    <div className="grid grid-cols-12 items-baseline gap-x-4 gap-y-2">
                      <span className="col-span-2 sm:col-span-1 font-mono-tabular text-xs sm:text-sm font-semibold text-[#B83B5E] dark:text-[#E47A96] group-hover:text-[#F2A7BA] dark:group-hover:text-[#B83B5E]">
                        {row.index}
                      </span>

                      <span className="col-span-10 sm:col-span-3 font-display text-xl sm:text-2xl font-bold tracking-[-0.025em]">
                        {row.title}
                      </span>

                      <span className="col-span-12 sm:col-span-5 text-sm leading-relaxed text-[#5A5751] dark:text-[#A39E93] group-hover:text-[#D6D2C9] dark:group-hover:text-[#4F4B45]">
                        {row.description}
                      </span>

                      <span className="col-span-12 sm:col-span-3 flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0">
                        <span className="tabular-nums text-xs sm:text-[13px] font-medium text-[#5A5751] dark:text-[#A39E93] group-hover:text-[#F6F4F0]/80 dark:group-hover:text-[#0E0E0F]/75 whitespace-nowrap">
                          {row.meta}
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#B83B5E] dark:text-[#E47A96] group-hover:text-[#F6F4F0] dark:group-hover:text-[#0E0E0F] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. PROGRESS & TARGET BAND LEDGER */}
          <section
            id="progress-section"
            aria-labelledby="progress-heading"
            className="scroll-mt-20 border-t border-[#161616] dark:border-[#F4F1EC]/25 pt-6 sm:pt-8 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1">
                <h2
                  id="progress-heading"
                  className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#161616] dark:text-[#F4F1EC]"
                >
                  Прогресс
                </h2>
                <p className="text-sm text-[#5A5751] dark:text-[#A39E93]">
                  {averageBand !== null
                    ? `Средний балл по последним попыткам: Band ${formatBandValue(averageBand)}`
                    : 'Результаты сохраняются локально в этом браузере после прохождения секций.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#5A5751] dark:text-[#A39E93] whitespace-nowrap">
                    Цель Band:
                  </span>
                  <div
                    role="group"
                    aria-label="Выбор целевого Band"
                    className="inline-flex items-center gap-1 rounded-full border border-[#D6D2C9] bg-[#FCFBF8] p-1 dark:border-[#F4F1EC]/16 dark:bg-[#151517]"
                  >
                    {TARGET_BAND_OPTIONS.map((b) => {
                      const active = targetBand === b;
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => handleSelectTarget(b)}
                          className={`apple-press rounded-full px-3 py-1 font-mono-tabular text-xs font-semibold cursor-pointer whitespace-nowrap select-none ${
                            active
                              ? 'bg-[#161616] text-[#F6F4F0] dark:bg-[#F4F1EC] dark:text-[#0E0E0F]'
                              : 'text-[#5A5751] hover:text-[#161616] dark:text-[#A39E93] dark:hover:text-[#F4F1EC]'
                          }`}
                        >
                          {formatBandValue(b)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {history.length > 0 && (
                  <AppButton variant="ghost" size="sm" onClick={handleClearHistory}>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Очистить</span>
                  </AppButton>
                )}
              </div>
            </div>

            <div className="border border-[#D6D2C9] bg-[#FCFBF8] dark:border-[#F4F1EC]/14 dark:bg-[#151517]">
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#D6D2C9] dark:divide-[#F4F1EC]/14">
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
                    <div key={mod.id} className="p-5 sm:p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-[#161616] dark:text-[#F4F1EC]">
                          {mod.label}
                        </span>
                        <span className="tabular-nums text-xs text-[#5A5751] dark:text-[#A39E93]">
                          {stats.count > 0 ? `${stats.count} попыт.` : 'Нет попыток'}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display font-mono-tabular text-4xl font-bold tracking-[-0.04em] text-[#161616] dark:text-[#F4F1EC]">
                            {stats.latestBand !== null ? formatBandValue(stats.latestBand) : '—'}
                          </span>
                          <span className="font-mono-tabular text-xs text-[#5A5751] dark:text-[#A39E93]">
                            / 9.0
                          </span>
                        </div>

                        {gap !== null && (
                          <span
                            className={`tabular-nums text-xs font-semibold ${
                              gap <= 0
                                ? 'text-[#1F6E43] dark:text-[#52B788]'
                                : 'text-[#5A5751] dark:text-[#A39E93]'
                            }`}
                          >
                            {gap <= 0 ? 'Цель взята' : `−${formatBandValue(gap)} до цели`}
                          </span>
                        )}
                      </div>

                      <div className="relative h-[3px] w-full bg-[#E5E1D8] dark:bg-[#F4F1EC]/12">
                        <div
                          className="h-full bg-[#B83B5E] dark:bg-[#E47A96] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                          style={{ width: `${pct}%` }}
                        />
                        <span
                          aria-hidden="true"
                          style={{ left: `${targetPct}%` }}
                          className="absolute -top-1 -bottom-1 w-[2px] bg-[#161616] dark:bg-[#F4F1EC]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {history.length > 0 && (
                <div className="border-t border-[#D6D2C9] dark:border-[#F4F1EC]/14">
                  <div className="px-5 sm:px-6 py-2.5 bg-[#EDEAE3]/60 dark:bg-[#F4F1EC]/[0.03] flex items-center justify-between text-xs font-medium text-[#5A5751] dark:text-[#A39E93]">
                    <span>Последние попытки</span>
                    <span>Band</span>
                  </div>
                  <div className="divide-y divide-[#D6D2C9]/70 dark:divide-[#F4F1EC]/10">
                    {history.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="px-5 sm:px-6 py-3 flex items-center justify-between gap-4 text-sm hover:bg-[#EDEAE3]/40 dark:hover:bg-[#F4F1EC]/[0.03] transition-colors"
                      >
                        <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <span className="font-medium text-[#161616] dark:text-[#F4F1EC] truncate">
                            {item.label}
                          </span>
                          <span aria-hidden="true" className="text-[#D6D2C9] dark:text-[#F4F1EC]/20">
                            ·
                          </span>
                          <span className="tabular-nums text-xs text-[#5A5751] dark:text-[#A39E93]">
                            {formatRelativeDate(item.timestamp)}
                            {typeof item.raw === 'number' && typeof item.total === 'number'
                              ? ` · ${item.raw}/${item.total}`
                              : ''}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono-tabular text-sm font-bold text-[#B83B5E] dark:text-[#E47A96]">
                          {formatBandValue(item.band)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </main>
      </PageTransition>

      {/* Swiss-Sakura Hairline Footer */}
      <footer className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-7 border-t border-[#D6D2C9] dark:border-[#F4F1EC]/14 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5A5751] dark:text-[#A39E93]">
        <span className="inline-flex items-center gap-2">
          <SakuraPetalMark className="h-3.5 w-3.5 text-[#B83B5E] dark:text-[#E47A96]" />
          <span>easy9band · IELTS Academic</span>
        </span>
        <span>Listening · Reading · Writing · Speaking</span>
      </footer>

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
