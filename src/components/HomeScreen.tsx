import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Headphones,
  Mic,
  PenTool,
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

const EXAM_SECTIONS = [
  {
    id: 'listening' as const,
    title: 'Listening',
    meta: '30 мин · 40 вопросов',
    description: 'Четыре последовательные аудиосекции с однократным прослушиванием и бланком ответов.',
    icon: Headphones,
  },
  {
    id: 'reading' as const,
    title: 'Reading',
    meta: '60 мин · 40 вопросов',
    description: 'Три академических текста с выделением фрагментов, навигацией по вопросам и разбором.',
    icon: BookOpen,
  },
  {
    id: 'writing' as const,
    title: 'Writing',
    meta: '60 мин · Task 1 и Task 2',
    description: 'Две письменные работы с подсчётом слов и оценкой по четырём официальным критериям IELTS.',
    icon: PenTool,
  },
  {
    id: 'speaking' as const,
    title: 'Speaking',
    meta: 'Part 1–3 · Cue Card',
    description: 'Банк экзаменационных тем, таймеры 1 и 2 минуты для монолога и скрытый режим экзаменатора.',
    icon: Mic,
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
      {/* Clean 3-Zone Top Bar */}
      <AppHeader
        maxWidthClass="max-w-6xl"
        theme={theme}
        onToggleTheme={onToggleTheme}
        center={
          <nav
            aria-label="Основная навигация"
            className="flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-zinc-400"
          >
            <a
              href="#examination-section"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Экзамен
            </a>
            <a
              href="#sections-grid"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Секции
            </a>
            <button
              type="button"
              onClick={onStartSpeaking}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Speaking
            </button>
            <a
              href="#progress-section"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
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
            <Users className="h-4 w-4 text-slate-500 dark:text-zinc-400" />
            <span className="hidden sm:inline">
              {adminRole === 'developer' ? 'Портал разработчика' : 'Для учителя'}
            </span>
          </AppButton>
        }
      />

      {/* Main Content */}
      <PageTransition transitionKey="home-main" className="w-full flex-1">
        <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
          {/* Active Session Resume Strip */}
          {activeAttempt && (
            <div className="rounded-xl border border-blue-600/30 bg-blue-50/70 dark:border-blue-500/30 dark:bg-blue-500/[0.08] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Play className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 text-sm">
                  <span className="font-medium text-blue-800 dark:text-blue-300 whitespace-nowrap">
                    Незавершённая сессия
                  </span>
                  <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600">
                    ·
                  </span>
                  <span className="truncate font-medium text-slate-950 dark:text-white">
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

          {/* 1. HERO & FULL EXAMINATION ENTRY */}
          <section
            id="examination-section"
            aria-labelledby="hero-heading"
            className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
          >
            <div className="lg:col-span-7 space-y-4">
              <p className="text-sm font-medium text-slate-500 dark:text-zinc-400">
                IELTS Academic · Экзаменационная платформа
              </p>

              <h1
                id="hero-heading"
                style={{ textWrap: 'balance' }}
                className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.03em] leading-[1.14] text-slate-950 dark:text-white"
              >
                Пробный экзамен IELTS в официальном формате
              </h1>

              <p className="text-base leading-relaxed text-slate-600 dark:text-zinc-400 max-w-2xl">
                Последовательная сдача Listening, Reading и Writing со строгим таймером, автоматическим подсчётом баллов, разбором эссе по четырём критериям и выгрузкой протокола для преподавателя.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <AppButton variant="primary" size="lg" onClick={onStartExamination}>
                  <span>Начать Examination</span>
                  <ArrowRight className="h-4 w-4" />
                </AppButton>
                <a
                  href="#sections-grid"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-950 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
                >
                  Выбрать отдельную секцию
                </a>
              </div>
            </div>

            {/* Examination Specification Card (Single Focal Anchor) */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-white/[0.1] dark:bg-[#111317] divide-y divide-slate-200 dark:divide-white/[0.08]">
              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <span className="font-display text-sm font-semibold text-slate-950 dark:text-white">
                  Регламент Examination
                </span>
                <span className="font-mono-tabular text-xs font-medium text-slate-500 dark:text-zinc-400">
                  2 ч 30 мин · 3 секции
                </span>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] text-sm">
                <div className="px-5 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-700 dark:text-zinc-200">01. Listening</span>
                  <span className="font-mono-tabular text-slate-500 dark:text-zinc-400">
                    30 мин · 40 вопросов
                  </span>
                </div>
                <div className="px-5 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-700 dark:text-zinc-200">02. Reading</span>
                  <span className="font-mono-tabular text-slate-500 dark:text-zinc-400">
                    60 мин · 40 вопросов
                  </span>
                </div>
                <div className="px-5 py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-700 dark:text-zinc-200">03. Writing</span>
                  <span className="font-mono-tabular text-slate-500 dark:text-zinc-400">
                    60 мин · Task 1 и 2
                  </span>
                </div>
              </div>

              <div className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
                <span>Итоговый Band Score, печать PDF и школьный код сессии</span>
              </div>
            </div>
          </section>

          {/* 2. INDIVIDUAL MOCK SECTIONS + SPEAKING */}
          <section
            id="sections-grid"
            aria-labelledby="sections-heading"
            className="scroll-mt-20 space-y-5 pt-10 border-t border-slate-200 dark:border-white/[0.08]"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1">
                <h2
                  id="sections-heading"
                  className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-950 dark:text-white"
                >
                  Отдельные секции
                </h2>
                <p className="text-sm text-slate-600 dark:text-zinc-400">
                  Запуск любой секции напрямую в экзаменационном формате без лишних шагов.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-white/[0.1] rounded-xl overflow-hidden bg-slate-200 dark:bg-white/[0.08] gap-px">
              {EXAM_SECTIONS.map((sec) => {
                const Icon = sec.icon;
                const handleClick =
                  sec.id === 'speaking'
                    ? onStartSpeaking
                    : () => onStartModule(sec.id);

                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={handleClick}
                    className="group bg-white dark:bg-[#111317] hover:bg-slate-50 dark:hover:bg-[#161920] p-5 sm:p-6 text-left transition-colors duration-150 flex flex-col justify-between min-h-[192px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Icon className="h-4 w-4 text-slate-500 group-hover:text-blue-700 dark:text-zinc-400 dark:group-hover:text-blue-400 transition-colors" />
                        <span className="font-mono-tabular text-xs text-slate-500 dark:text-zinc-400">
                          {sec.meta}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-slate-950 dark:text-white">
                          {sec.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                          {sec.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-5 flex items-center gap-1.5 text-sm font-medium text-blue-700 dark:text-blue-400">
                      <span>Открыть</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. PROGRESS & RECENT ATTEMPTS (Flat Single-Elevation Table) */}
          <section
            id="progress-section"
            aria-labelledby="progress-heading"
            className="scroll-mt-20 space-y-5 pt-10 border-t border-slate-200 dark:border-white/[0.08]"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2
                  id="progress-heading"
                  className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-950 dark:text-white"
                >
                  Прогресс к цели Band {formatBandValue(targetBand)}
                </h2>
                <p className="text-sm text-slate-600 dark:text-zinc-400">
                  {averageBand !== null
                    ? `Средний результат по последним попыткам: Band ${formatBandValue(averageBand)}`
                    : 'Пройдите Examination или любую секцию, чтобы зафиксировать стартовый уровень.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Inline Target Band Segmented Control */}
                <div
                  role="group"
                  aria-label="Выбор целевого Band"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-white/[0.1] dark:bg-[#111317]"
                >
                  <span className="px-2 text-xs font-medium text-slate-500 dark:text-zinc-400">
                    Цель
                  </span>
                  {TARGET_BAND_OPTIONS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => handleSelectTarget(b)}
                      className={`rounded-md px-2 py-1 text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                        targetBand === b
                          ? 'bg-blue-700 text-white dark:bg-blue-600'
                          : 'text-slate-600 hover:text-slate-950 hover:bg-slate-200/70 dark:text-zinc-300 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {formatBandValue(b)}
                    </button>
                  ))}
                </div>

                {history.length > 0 && (
                  <AppButton variant="ghost" size="sm" onClick={handleClearHistory}>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Сбросить</span>
                  </AppButton>
                )}
              </div>
            </div>

            {/* Single-Elevation Metric Strip */}
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#111317] overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-white/[0.08]">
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
                    <div key={mod.id} className="p-5 space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-900 dark:text-white">
                          {mod.label}
                        </span>
                        <span className="font-mono-tabular text-xs text-slate-500 dark:text-zinc-400">
                          {stats.count > 0 ? `${stats.count} попыт.` : 'Нет данных'}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-1">
                          <span className="font-display font-mono-tabular text-3xl font-semibold text-slate-950 dark:text-white">
                            {stats.latestBand !== null ? formatBandValue(stats.latestBand) : '—'}
                          </span>
                          <span className="font-mono-tabular text-xs text-slate-500 dark:text-zinc-400">
                            / 9.0
                          </span>
                        </div>

                        {gap !== null && (
                          <span
                            className={`text-xs font-medium ${
                              gap <= 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-600 dark:text-zinc-400'
                            }`}
                          >
                            {gap <= 0 ? 'Цель достигнута' : `−${formatBandValue(gap)} до цели`}
                          </span>
                        )}
                      </div>

                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.08]">
                        <div
                          className="h-full rounded-full bg-blue-700 dark:bg-blue-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                        <span
                          aria-hidden="true"
                          style={{ left: `${targetPct}%` }}
                          className="absolute top-0 bottom-0 w-0.5 bg-slate-900/60 dark:bg-white/75"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recent Attempts List (Flat Table Rows, No Nested Cards) */}
              {history.length > 0 && (
                <div className="border-t border-slate-200 dark:border-white/[0.08]">
                  <div className="px-5 py-2.5 bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between text-xs font-medium text-slate-500 dark:text-zinc-400">
                    <span>Последние результаты</span>
                    <span>Band</span>
                  </div>
                  <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                    {history.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="px-5 py-3 flex items-center justify-between gap-4 text-sm hover:bg-slate-50/60 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-medium text-slate-900 dark:text-zinc-100 truncate">
                            {item.label}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                            ·
                          </span>
                          <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono-tabular">
                            {formatRelativeDate(item.timestamp)}
                            {typeof item.raw === 'number' && typeof item.total === 'number'
                              ? ` · ${item.raw}/${item.total}`
                              : ''}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono-tabular text-sm font-semibold text-blue-700 dark:text-blue-400">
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

      {/* Quiet Minimal Footer */}
      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 border-t border-slate-200 dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-500">
        <span>easy9band · Подготовка к IELTS Academic</span>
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
