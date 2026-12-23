import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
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
import { SakuraPetalMark, SakuraScatterScene } from './ui/SakuraMotif';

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

const SECTION_ROWS = [
  {
    index: '01',
    id: 'listening' as const,
    title: 'Listening',
    meta: '32–34 мин · 40 вопросов',
    description: 'Четыре записи, одно прослушивание и мгновенная проверка ответов',
  },
  {
    index: '02',
    id: 'reading' as const,
    title: 'Reading',
    meta: '60 мин · 3 текста',
    description: 'Три академические статьи, выделение фрагментов и разбор каждого вопроса',
  },
  {
    index: '03',
    id: 'writing' as const,
    title: 'Writing',
    meta: '60 мин · Task 1 и 2',
    description: 'График и академическое эссе с разбором по четырём критериям экзамена',
  },
  {
    index: '04',
    id: 'speaking' as const,
    title: 'Speaking',
    meta: '11–14 мин · Part 1–3',
    description: 'Банк тем, Cue Card с таймерами 1 и 2 минуты и режим для преподавателя',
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

  const skillBands = PROGRESS_MODULES.map((m) => summary[m.id].latestBand).filter(
    (b): b is number => b !== null,
  );
  const averageBand =
    skillBands.length > 0
      ? Math.round((skillBands.reduce((a, b) => a + b, 0) / skillBands.length) * 2) / 2
      : null;

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors">
      {/* Живой 60fps-поток лепестков сакуры по всей приветственной странице */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <SakuraScatterScene />
      </div>

      {/* Quiet 3-Zone Header */}
      <div className="relative z-40">
        <AppHeader
        maxWidthClass="max-w-5xl"
        theme={theme}
        onToggleTheme={onToggleTheme}
        center={
          <nav
            aria-label="Основная навигация"
            className="flex items-center gap-7 text-sm font-normal text-[#5A5751] dark:text-[#A39E93]"
          >
            <a
              href="#sections-grid"
              className="hover:text-[#161616] dark:hover:text-[#F4F1EC] transition-colors whitespace-nowrap shrink-0"
            >
              Секции
            </a>
            <button
              type="button"
              onClick={onStartPractice}
              className="hover:text-[#161616] dark:hover:text-[#F4F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Тренировка
            </button>
            <button
              type="button"
              onClick={() => setCriteriaModalOpen(true)}
              className="hover:text-[#161616] dark:hover:text-[#F4F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Критерии IELTS
            </button>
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
            <Users className="h-4 w-4 text-[#5A5751] dark:text-[#A39E93]" strokeWidth={1.5} />
            <span className="hidden sm:inline">
              {adminRole === 'developer' ? 'Портал разработчика' : 'Для учителя'}
            </span>
          </AppButton>
        }
      />
      </div>

      <PageTransition transitionKey="home-main" className="relative z-10 w-full flex-1">
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-16 sm:space-y-24">
          {/* Active Session Resume Strip */}
          {activeAttempt && (
            <div className="pt-6">
              <div className="rounded-xl border border-[#B83B5E]/30 bg-[#FCFBF8] dark:border-[#E47A96]/30 dark:bg-[#151517] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#B83B5E]/10 text-[#B83B5E] dark:bg-[#E47A96]/15 dark:text-[#E47A96]">
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 text-sm">
                    <span className="font-medium text-[#B83B5E] dark:text-[#E47A96] whitespace-nowrap">
                      Незавершённая попытка
                    </span>
                    <span aria-hidden="true" className="text-[#161616]/20 dark:text-[#F4F1EC]/20">
                      ·
                    </span>
                    <span className="truncate text-[#161616] dark:text-[#F4F1EC]">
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
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </AppButton>
              </div>
            </div>
          )}

          {/* 1. OPEN CENTERED SENBONZAKURA HERO */}
          <section
            id="studio-hero"
            aria-labelledby="hero-heading"
            className={`relative scroll-mt-20 py-16 sm:py-28 ${
              activeAttempt ? '' : 'pt-14 sm:pt-24'
            }`}
          >
            <div className="relative z-10 mx-auto max-w-2xl text-center flex flex-col items-center">
              <h1
                id="hero-heading"
                className="font-display text-[clamp(3.5rem,8.5vw,6rem)] font-extrabold tracking-[-0.045em] leading-[1] text-[#161616] dark:text-[#F4F1EC]"
              >
                easy<span className="text-[#B83B5E] dark:text-[#E47A96]">9</span>band
              </h1>

              <p className="mt-4 font-display text-lg sm:text-[22px] font-semibold tracking-[-0.02em] text-[#161616]/85 dark:text-[#F4F1EC]/85">
                Тысяча деталей. Один точный результат
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <AppButton variant="primary" size="lg" onClick={onStartExamination}>
                  <span>Полный пробный экзамен</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </AppButton>

                <AppButton
                  variant="secondary"
                  size="lg"
                  onClick={onStartPractice}
                >
                  <span>Тренировка · 5–20 мин</span>
                </AppButton>

                <AppButton
                  variant="ghost"
                  size="lg"
                  onClick={() => setCriteriaModalOpen(true)}
                >
                  <BookOpenCheck className="h-4 w-4 text-[#B83B5E] dark:text-[#E47A96]" strokeWidth={1.5} />
                  <span>Критерии IELTS</span>
                </AppButton>
              </div>

              <p className="mt-6 font-mono-tabular text-xs text-[#5A5751] dark:text-[#8A8680]">
                Listening · Reading · Writing · Speaking · без регистрации
              </p>
            </div>
          </section>

          {/* 2. FOUR EXAM SECTIONS */}
          <section
            id="sections-grid"
            aria-labelledby="sections-heading"
            className="scroll-mt-20 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <h2
                id="sections-heading"
                className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#161616] dark:text-[#F4F1EC]"
              >
                Секции
              </h2>
              <p className="text-sm text-[#5A5751] dark:text-[#A39E93]">
                Любую часть можно пройти отдельно
              </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#161616]/10 bg-[#FCFBF8] dark:border-[#F4F1EC]/10 dark:bg-[#151517] divide-y divide-[#161616]/8 dark:divide-[#F4F1EC]/8">
              {SECTION_ROWS.map((row) => {
                const handleClick =
                  row.id === 'speaking' ? onStartSpeaking : () => onStartModule(row.id);

                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={handleClick}
                    className="group w-full text-left py-5 px-5 sm:px-6 transition-colors duration-150 hover:bg-[#EDEAE3]/60 dark:hover:bg-[#1D1D21] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B83B5E] dark:focus-visible:ring-[#E47A96]"
                  >
                    <div className="grid grid-cols-12 items-baseline gap-x-4 gap-y-2">
                      <span className="col-span-2 sm:col-span-1 font-mono-tabular text-xs font-medium text-[#B83B5E] dark:text-[#E47A96]">
                        {row.index}
                      </span>

                      <span className="col-span-10 sm:col-span-3 font-display text-lg sm:text-xl font-bold tracking-[-0.025em] text-[#161616] dark:text-[#F4F1EC]">
                        {row.title}
                      </span>

                      <span className="col-span-12 sm:col-span-5 text-sm leading-relaxed text-[#5A5751] dark:text-[#A39E93]">
                        {row.description}
                      </span>

                      <span className="col-span-12 sm:col-span-3 flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0">
                        <span className="font-mono-tabular text-xs text-[#5A5751] dark:text-[#8A8680] whitespace-nowrap">
                          {row.meta}
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 text-[#5A5751] group-hover:text-[#B83B5E] dark:text-[#8A8680] dark:group-hover:text-[#E47A96] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          strokeWidth={1.5}
                        />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. PROGRESS & TARGET BAND */}
          <section
            id="progress-section"
            aria-labelledby="progress-heading"
            className="scroll-mt-20 space-y-5"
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
                    : 'Результаты сохраняются локально в этом браузере после прохождения секций'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#5A5751] dark:text-[#A39E93] whitespace-nowrap">
                    Цель Band
                  </span>
                  <div
                    role="group"
                    aria-label="Выбор целевого Band"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#161616]/12 bg-[#FCFBF8] p-1 dark:border-[#F4F1EC]/12 dark:bg-[#151517]"
                  >
                    {TARGET_BAND_OPTIONS.map((b) => {
                      const active = targetBand === b;
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => handleSelectTarget(b)}
                          className={`apple-press rounded-md px-2.5 py-1 font-mono-tabular text-xs font-medium cursor-pointer whitespace-nowrap select-none ${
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

                {(history.length > 0 || mistakeStats.length > 0) && (
                  <AppButton variant="ghost" size="sm" onClick={handleClearHistory}>
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    <span>Очистить</span>
                  </AppButton>
                )}
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#161616]/10 bg-[#FCFBF8] dark:border-[#F4F1EC]/10 dark:bg-[#151517]">
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#161616]/8 dark:divide-[#F4F1EC]/8">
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
                        <span className="font-medium text-[#161616] dark:text-[#F4F1EC]">
                          {mod.label}
                        </span>
                        <span className="font-mono-tabular text-xs text-[#5A5751] dark:text-[#8A8680]">
                          {stats.count > 0 ? `${stats.count} попыт.` : 'Нет попыток'}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display font-mono-tabular text-3xl font-medium tracking-[-0.03em] text-[#161616] dark:text-[#F4F1EC]">
                            {stats.latestBand !== null ? formatBandValue(stats.latestBand) : '—'}
                          </span>
                          <span className="font-mono-tabular text-xs text-[#5A5751] dark:text-[#8A8680]">
                            / 9.0
                          </span>
                        </div>

                        {gap !== null && (
                          <span
                            className={`font-mono-tabular text-xs font-medium ${
                              gap <= 0
                                ? 'text-[#16A34A] dark:text-[#4CC38A]'
                                : 'text-[#5A5751] dark:text-[#A39E93]'
                            }`}
                          >
                            {gap <= 0 ? 'Цель взята' : `−${formatBandValue(gap)} до цели`}
                          </span>
                        )}
                      </div>

                      <div className="relative h-[3px] w-full rounded-full bg-[#161616]/10 dark:bg-[#F4F1EC]/10">
                        <div
                          className="h-full rounded-full bg-[#B83B5E] dark:bg-[#E47A96] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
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

              {mistakeStats.length > 0 && (
                <div className="border-t border-[#161616]/8 dark:border-[#F4F1EC]/8 px-5 sm:px-6 py-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-[#161616] dark:text-[#F4F1EC]">
                        Книга ошибок · слабые места
                      </span>
                      <span className="text-[#5A5751] dark:text-[#8A8680]">
                        — чаще всего ошибки в {mistakeStats[0].category} ({mistakeStats[0].wrong}/{mistakeStats[0].total})
                      </span>
                    </div>
                    {mistakes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowMistakes((v) => !v)}
                        className="text-xs font-medium text-[#B83B5E] dark:text-[#E47A96] hover:underline cursor-pointer"
                      >
                        {showMistakes ? 'Скрыть список' : `Показать ошибки (${mistakes.length})`}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {mistakeStats.map((st) => (
                      <span
                        key={st.category}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#161616]/10 bg-[#F6F4F0]/70 dark:border-[#F4F1EC]/10 dark:bg-[#1B1B1E] px-2.5 py-1 text-xs"
                      >
                        <span className="text-[#161616] dark:text-[#F4F1EC]">{st.category}</span>
                        <span className="font-mono-tabular text-[#B83B5E] dark:text-[#E47A96]">
                          {st.wrong}/{st.total}
                        </span>
                      </span>
                    ))}
                  </div>

                  {showMistakes && mistakes.length > 0 && (
                    <div className="rounded-lg border border-[#161616]/8 dark:border-[#F4F1EC]/8 divide-y divide-[#161616]/6 dark:divide-[#F4F1EC]/6 max-h-60 overflow-y-auto">
                      {mistakes.slice(0, 12).map((m) => (
                        <div
                          key={m.id}
                          className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="font-mono-tabular text-[#5A5751] dark:text-[#8A8680]">
                              Q{m.questionNumber}
                            </span>
                            <span className="text-[#161616] dark:text-[#F4F1EC]">{m.category}</span>
                            <span className="text-[#5A5751] dark:text-[#8A8680] truncate">
                              {m.sourceLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono-tabular">
                            <span className="text-[#5A5751] dark:text-[#8A8680] line-through">
                              {m.userAnswer}
                            </span>
                            <span className="text-[#16A34A] dark:text-[#4CC38A] font-medium">
                              {m.correctAnswer}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {history.length > 0 && (
                <div className="border-t border-[#161616]/8 dark:border-[#F4F1EC]/8">
                  <div className="px-5 sm:px-6 py-2.5 bg-[#EDEAE3]/50 dark:bg-[#F4F1EC]/[0.03] flex items-center justify-between text-xs text-[#5A5751] dark:text-[#8A8680]">
                    <span>Последние попытки</span>
                    <span>Band</span>
                  </div>
                  <div className="divide-y divide-[#161616]/6 dark:divide-[#F4F1EC]/6">
                    {history.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="px-5 sm:px-6 py-3 flex items-center justify-between gap-4 text-sm hover:bg-[#EDEAE3]/35 dark:hover:bg-[#F4F1EC]/[0.03] transition-colors"
                      >
                        <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <span className="font-medium text-[#161616] dark:text-[#F4F1EC] truncate">
                            {item.label}
                          </span>
                          <span aria-hidden="true" className="text-[#161616]/20 dark:text-[#F4F1EC]/20">
                            ·
                          </span>
                          <span className="font-mono-tabular text-xs text-[#5A5751] dark:text-[#8A8680]">
                            {formatRelativeDate(item.timestamp)}
                            {typeof item.raw === 'number' && typeof item.total === 'number'
                              ? ` · ${item.raw}/${item.total}`
                              : ''}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono-tabular text-sm font-medium text-[#B83B5E] dark:text-[#E47A96]">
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

      {/* Quiet Hairline Footer */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-7 border-t border-[#161616]/8 dark:border-[#F4F1EC]/8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5A5751] dark:text-[#8A8680]">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-2">
            <SakuraPetalMark className="h-3.5 w-3.5 text-[#B83B5E] dark:text-[#E47A96]" />
            <span>easy9band · IELTS Academic</span>
          </span>
          <span aria-hidden="true" className="text-[#161616]/20 dark:text-[#F4F1EC]/20">
            ·
          </span>
          <span>Не является официальным сайтом IELTS</span>
        </div>
        <button
          type="button"
          onClick={() => setCriteriaModalOpen(true)}
          className="hover:text-[#161616] dark:hover:text-[#F4F1EC] transition-colors cursor-pointer"
        >
          Критерии и шкала экзамена
        </button>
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
