import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Dumbbell,
  Headphones,
  Mic,
  PenTool,
  Play,
  Target,
  Trash2,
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
import { AppButton, AppHeader, EmptyState, PageTransition, SurfaceCard } from './ui/DesignSystem';

export type ModuleTarget = 'writing' | 'reading' | 'listening';

interface HomeScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartModule: (module: ModuleTarget, mode: 'mock' | 'training') => void;
  onStartSpeaking: () => void;
  onStartExamination: () => void;
}

const SLOGANS = [
  'IELTS — ясно и структурно. Цель Band 9.',
  'Точная подготовка к Academic IELTS без лишнего шума.',
  'От первого черновика к уверенному Band 8.0+.',
] as const;

const MODULE_META: {
  id: ProgressModule;
  label: string;
  icon: typeof PenTool;
}[] = [
  { id: 'writing', label: 'Writing', icon: PenTool },
  { id: 'reading', label: 'Reading', icon: BookOpen },
  { id: 'listening', label: 'Listening', icon: Headphones },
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
}: HomeScreenProps) {
  const [selectedFlow, setSelectedFlow] = useState<'mock' | 'training' | null>(null);
  const [activeSlogan, setActiveSlogan] = useState(0);
  const [targetBand, setTargetBandState] = useState<number>(() => getTargetBand());
  const [history, setHistory] = useState(() => getHistory());
  const [summary, setSummary] = useState(() => getSkillSummary());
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

  const skillBands = MODULE_META.map((m) => summary[m.id].latestBand).filter(
    (b): b is number => b !== null,
  );
  const averageBand =
    skillBands.length > 0
      ? Math.round((skillBands.reduce((a, b) => a + b, 0) / skillBands.length) * 2) / 2
      : null;

  return (
    <div className="relative min-h-screen overflow-hidden flex flex-col justify-between bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-180px] left-1/2 -translate-x-1/2 h-[420px] w-[780px] rounded-full bg-blue-600/10 blur-[130px] dark:bg-blue-500/15"
      />

      {/* Unified Top Bar */}
      <AppHeader
        maxWidthClass="max-w-6xl"
        theme={theme}
        onToggleTheme={onToggleTheme}
        left={
          <span className="hidden sm:inline text-sm text-slate-600 dark:text-zinc-200 order-2">
            · Подготовка к IELTS Academic
          </span>
        }
        right={
          <div className="hidden sm:flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-white/[0.14] dark:bg-[#15151A]">
            <Target className="h-4 w-4 text-blue-600 dark:text-blue-400 mr-1" />
            <span className="text-sm font-medium text-slate-700 dark:text-zinc-200 mr-1">
              Цель:
            </span>
            {TARGET_BAND_OPTIONS.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => handleSelectTarget(b)}
                className={`rounded-lg px-2 py-0.5 text-sm font-mono-tabular font-semibold transition-colors cursor-pointer ${
                  targetBand === b
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 hover:bg-slate-200/80 dark:text-zinc-200 dark:hover:bg-white/[0.1]'
                }`}
              >
                {formatBandValue(b)}
              </button>
            ))}
          </div>
        }
      />

      {/* Main Content */}
      <PageTransition transitionKey="home-main" className="relative z-10 w-full flex-1">
        <main className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 flex flex-col items-center text-center">
          <p className="text-sm font-semibold tracking-[0.18em] uppercase text-blue-600 dark:text-blue-400">
            Тренажёр IELTS Academic
          </p>

          <h1 className="mt-2.5 font-display text-5xl sm:text-7xl font-semibold tracking-[-0.03em] text-slate-950 dark:text-white">
            easy<span className="text-blue-600 dark:text-blue-400">9</span>band
          </h1>

          {/* Mobile Target Band Selector */}
          <div className="mt-4 flex sm:hidden items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 dark:border-white/[0.14] dark:bg-[#111114]">
            <Target className="h-4 w-4 text-blue-600 dark:text-blue-400 mr-1" />
            <span className="text-sm text-slate-700 dark:text-zinc-200 mr-1">Цель:</span>
            {TARGET_BAND_OPTIONS.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => handleSelectTarget(b)}
                className={`rounded-lg px-2 py-0.5 text-sm font-mono-tabular font-semibold cursor-pointer ${
                  targetBand === b
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-zinc-200'
                }`}
              >
                {formatBandValue(b)}
              </button>
            ))}
          </div>

          {/* Resume Active Attempt Banner */}
          {activeAttempt && (
            <div className="mt-7 w-full rounded-2xl border border-blue-500/40 bg-blue-50/90 dark:border-blue-500/40 dark:bg-blue-500/12 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Play className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    Незавершённая сессия
                  </p>
                  <p className="truncate text-base font-medium text-slate-950 dark:text-white">
                    {activeAttempt.label}
                  </p>
                </div>
              </div>
              <AppButton
                variant="primary"
                onClick={() => {
                  if (activeAttempt.module === 'examination' || activeAttempt.mode === 'examination') {
                    onStartExamination();
                  } else {
                    onStartModule(activeAttempt.module, activeAttempt.mode);
                  }
                }}
              >
                <span>Продолжить</span>
                <ArrowRight className="h-4 w-4" />
              </AppButton>
            </div>
          )}

          {/* Main Mode Grid: Mock | Training + Speaking | Examination */}
          <div className="mt-8 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 text-left">
            {/* MOCK */}
            <button
              type="button"
              onClick={() => setSelectedFlow((prev) => (prev === 'mock' ? null : 'mock'))}
              className={`lg:col-span-3 group relative rounded-2xl border p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between min-h-[210px] ${
                selectedFlow === 'mock'
                  ? 'border-blue-600 bg-white shadow-[0_0_36px_-12px_rgba(37,99,235,0.35)] dark:border-blue-400 dark:bg-[#151822]'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/[0.12] dark:bg-[#111114] dark:hover:border-white/[0.24]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 dark:border-white/[0.14] dark:bg-white/[0.06]">
                  <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </span>
                <span className="text-xs font-semibold tracking-wider uppercase text-slate-600 dark:text-zinc-200">
                  Строгий экзамен
                </span>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">
                    Mock
                  </h2>
                  <ArrowRight className="h-5 w-5 text-slate-500 transition-transform duration-200 group-hover:translate-x-1 dark:text-zinc-200" />
                </div>
                <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-zinc-200">
                  Отдельная секция с таймером и бланком без подсказок.
                </p>
              </div>
            </button>

            {/* TRAINING */}
            <button
              type="button"
              onClick={() => setSelectedFlow((prev) => (prev === 'training' ? null : 'training'))}
              className={`lg:col-span-3 group relative rounded-2xl border p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between min-h-[210px] ${
                selectedFlow === 'training'
                  ? 'border-blue-600 bg-white shadow-[0_0_36px_-12px_rgba(37,99,235,0.35)] dark:border-blue-400 dark:bg-[#151822]'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/[0.12] dark:bg-[#111114] dark:hover:border-white/[0.24]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 dark:border-white/[0.14] dark:bg-white/[0.06]">
                  <Dumbbell className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </span>
                <span className="text-xs font-semibold tracking-wider uppercase text-slate-600 dark:text-zinc-200">
                  Учебный режим
                </span>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">
                    Training
                  </h2>
                  <ArrowRight className="h-5 w-5 text-slate-500 transition-transform duration-200 group-hover:translate-x-1 dark:text-zinc-200" />
                </div>
                <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-zinc-200">
                  Разбор ошибок, доказательства и переписывание до Band 8.5.
                </p>
              </div>
            </button>

            {/* SPEAKING (compact dedicated card right next to Training) */}
            <button
              type="button"
              onClick={() => {
                setSelectedFlow(null);
                onStartSpeaking();
              }}
              className="lg:col-span-3 group relative rounded-2xl border border-slate-200 bg-slate-50/90 hover:border-blue-500/60 hover:bg-white dark:border-white/[0.12] dark:bg-[#13141A] dark:hover:border-blue-400/60 dark:hover:bg-[#171923] p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between min-h-[210px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10">
                  <Mic className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </span>
                <span className="text-xs font-semibold tracking-wider uppercase text-blue-600 dark:text-blue-400">
                  Part 1–3 · Банк тем
                </span>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">
                    Speaking
                  </h2>
                  <ArrowRight className="h-5 w-5 text-blue-600 transition-transform duration-200 group-hover:translate-x-1 dark:text-blue-400" />
                </div>
                <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-zinc-200">
                  Случайные темы, Cue Card с таймерами 1 и 2 мин и скрытый режим.
                </p>
              </div>
            </button>

            {/* EXAMINATION (FULL EXAM) */}
            <button
              type="button"
              onClick={() => {
                setSelectedFlow(null);
                onStartExamination();
              }}
              className="lg:col-span-3 group relative rounded-2xl border border-blue-500/40 bg-white hover:border-blue-600 dark:border-blue-500/35 dark:bg-[#121520] dark:hover:border-blue-400 p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between min-h-[210px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10">
                  <Award className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </span>
                <span className="text-xs font-semibold tracking-wider uppercase text-blue-600 dark:text-blue-400">
                  Полный экзамен
                </span>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">
                    Examination
                  </h2>
                  <ArrowRight className="h-5 w-5 text-blue-600 transition-transform duration-200 group-hover:translate-x-1 dark:text-blue-400" />
                </div>
                <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-zinc-200">
                  Listening → Reading → Writing подряд с итоговым Band и PDF.
                </p>
              </div>
            </button>
          </div>

          {/* Section Picker */}
          {selectedFlow && (
            <SurfaceCard className="mt-5 w-full text-left space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-200">
                  {selectedFlow === 'mock'
                    ? 'Выберите секцию для Mock'
                    : 'Выберите секцию для Training'}
                </span>
                <AppButton variant="ghost" size="sm" onClick={() => setSelectedFlow(null)}>
                  Закрыть
                </AppButton>
              </div>

              <div
                className={`grid grid-cols-1 gap-3 ${
                  selectedFlow === 'training' ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
                }`}
              >
                {MODULE_META.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => onStartModule(mod.id, selectedFlow)}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-left transition-colors hover:border-blue-500/60 hover:bg-white dark:border-white/[0.12] dark:bg-[#09090B]/80 dark:hover:border-blue-400/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-base font-medium text-slate-950 dark:text-white">
                        <Icon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        {mod.label}
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-500 dark:text-zinc-200" />
                    </button>
                  );
                })}

                {selectedFlow === 'training' && (
                  <button
                    type="button"
                    onClick={onStartSpeaking}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-left transition-colors hover:border-blue-500/60 hover:bg-white dark:border-white/[0.12] dark:bg-[#09090B]/80 dark:hover:border-blue-400/60 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-base font-medium text-slate-950 dark:text-white">
                      <Mic className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      Speaking
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-500 dark:text-zinc-200" />
                  </button>
                )}
              </div>
            </SurfaceCard>
          )}

          {/* Progress & Skill Summary */}
          <SurfaceCard className="mt-8 w-full text-left space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
                  Прогресс к цели Band {formatBandValue(targetBand)}
                </h2>
                <p className="text-base text-slate-600 dark:text-zinc-200">
                  {averageBand !== null
                    ? `Текущий средний уровень по пройденным секциям: Band ${formatBandValue(averageBand)}`
                    : 'Пройдите любой Mock или Training тест, чтобы зафиксировать стартовый Band'}
                </p>
              </div>
              {history.length > 0 && (
                <AppButton variant="ghost" size="sm" onClick={handleClearHistory}>
                  <Trash2 className="h-4 w-4" />
                  <span>Сбросить статистику</span>
                </AppButton>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {MODULE_META.map((mod) => {
                const Icon = mod.icon;
                const stats = summary[mod.id];
                const pct =
                  stats.latestBand !== null ? Math.min(100, Math.round((stats.latestBand / 9) * 100)) : 0;
                const targetPct = Math.min(100, Math.round((targetBand / 9) * 100));
                const gap =
                  stats.latestBand !== null ? Number((targetBand - stats.latestBand).toFixed(1)) : null;

                return (
                  <div
                    key={mod.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 dark:border-white/[0.1] dark:bg-[#09090B]/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                        <Icon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        {mod.label}
                      </span>
                      <span className="font-mono-tabular text-sm text-slate-600 dark:text-zinc-200">
                        {stats.count > 0 ? `${stats.count} попыт.` : 'Нет попыток'}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-3xl font-semibold text-slate-950 dark:text-white">
                          {stats.latestBand !== null ? formatBandValue(stats.latestBand) : '—'}
                        </span>
                        <span className="text-sm text-slate-600 dark:text-zinc-300">/ 9</span>
                      </div>
                      {gap !== null && (
                        <span
                          className={`text-sm font-medium ${
                            gap <= 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {gap <= 0 ? 'Цель взята' : `-${formatBandValue(gap)} до цели`}
                        </span>
                      )}
                    </div>

                    <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.1]">
                      <div
                        className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                      <span
                        aria-hidden="true"
                        style={{ left: `${targetPct}%` }}
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-950/60 dark:bg-white/75"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {history.length === 0 ? (
              <div className="pt-2">
                <EmptyState
                  title="История попыток пока пуста"
                  description="Запустите Mock, Training или полный Examination — здесь появится динамика Band и сравнение попыток."
                />
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-200 dark:border-white/[0.1]">
                <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200 mb-3">
                  Последние результаты
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {history.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-white/[0.1] dark:bg-[#09090B]/70 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-base font-medium text-slate-950 dark:text-white">
                          {item.label}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-zinc-200">
                          {item.mode === 'mock' ? 'Mock' : 'Training'} · {formatRelativeDate(item.timestamp)}
                          {typeof item.raw === 'number' && typeof item.total === 'number'
                            ? ` · ${item.raw}/${item.total}`
                            : ''}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono-tabular text-base font-semibold text-blue-600 dark:text-blue-400">
                        {formatBandValue(item.band)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SurfaceCard>
        </main>
      </PageTransition>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pb-6 pt-4 border-t border-slate-200 dark:border-white/[0.1] flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-slate-600 dark:text-zinc-200">
        <button
          type="button"
          onClick={() => setActiveSlogan((prev) => (prev + 1) % SLOGANS.length)}
          title="Нажмите, чтобы сменить девиз"
          className="font-medium hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
        >
          {SLOGANS[activeSlogan]}
        </button>

        <span className="text-sm text-slate-600 dark:text-zinc-300">
          Writing · Reading · Listening · Speaking · Шкала IELTS Academic
        </span>
      </footer>
    </div>
  );
}
