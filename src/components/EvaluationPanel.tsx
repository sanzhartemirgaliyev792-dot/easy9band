import { useEffect, useState } from 'react';
import { ArrowRight, BookOpenCheck, Check, Copy, Loader2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getPreviousBandForModule } from '../lib/progress';
import { FeedbackForm } from './FeedbackForm';
import { ResultHeroCard, type ResultBreakdownBar } from './ResultHeroCard';
import { AppButton, EmptyState, SurfaceCard } from './ui/DesignSystem';
import type { EvaluationResult, TaskType } from '../types/ielts';

const LOADING_STATUSES = [
  'Изучаем структуру и логику ответа...',
  'Проверяем академическую лексику и грамматику...',
  'Экзаменатор выставляет баллы по 4 критериям IELTS...',
  'Генерируем идеальный вариант на Band 8.5...',
] as const;

function EvaluationLoader() {
  const [statusIndex, setStatusIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % LOADING_STATUSES.length);
    }, 2500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <SurfaceCard
      className="space-y-6"
    >
      {/* Active Examiner Progress Header */}
      <div className="space-y-4 pb-6 border-b border-slate-200 dark:border-white/[0.1]" id="evaluation-section" aria-live="polite" aria-busy="true">
        <div className="flex items-start gap-4">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-[#17181B]/15 bg-[#F2F3F5] text-[#17181B] dark:border-[#ECEEEF]/14 dark:bg-[#141518] dark:text-[#ECEEEF]">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-zinc-200">
              <span>Идёт проверка работы</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-slate-900 dark:text-white font-medium">
                Этап {statusIndex + 1} из {LOADING_STATUSES.length}
              </span>
            </div>

            <div className="min-h-[28px] flex items-center">
              <AnimatePresence mode="wait">
                <motion.p
                  key={statusIndex}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 5 }}
                  animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="text-base font-medium text-slate-950 dark:text-white"
                >
                  {LOADING_STATUSES[statusIndex]}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* 4-Step Hairline Progress Indicator */}
        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
          {LOADING_STATUSES.map((_, idx) => (
            <div
              key={idx}
              className={`h-[3px] transition-colors duration-300 ${
                idx <= statusIndex ? 'bg-[#17181B] dark:bg-[#ECEEEF]' : 'bg-[#17181B]/12 dark:bg-[#ECEEEF]/12'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Structural Skeleton Preview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {[
          'Task Response',
          'Coherence & Cohesion',
          'Lexical Resource',
          'Grammatical Range',
        ].map((label) => (
          <div
            key={label}
            className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700 dark:text-zinc-200">{label}</span>
              <div className="h-4 w-9 rounded bg-slate-200 dark:bg-white/[0.1] animate-pulse" />
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/[0.08]" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-full rounded bg-slate-200 dark:bg-white/[0.08] animate-pulse" />
              <div className="h-3.5 w-4/5 rounded bg-slate-200 dark:bg-white/[0.06] animate-pulse" />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3 pt-1">
        <div className="h-4 w-48 rounded bg-slate-200 dark:bg-white/[0.1] animate-pulse" />
        <div className="h-20 w-full rounded-xl bg-slate-200 dark:bg-white/[0.06] animate-pulse" />
      </div>
    </SurfaceCard>
  );
}

interface EvaluationPanelProps {
  taskType: TaskType;
  wordCount: number;
  isLoading: boolean;
  error: string | null;
  result: EvaluationResult | null;
  resultsByTask: Record<TaskType, EvaluationResult | null>;
  onSelectTask?: (task: TaskType) => void;
  onClearResults?: () => void;
  onRetry?: () => void;
  feedbackContext?: string;
  dedupeKey?: string;
  hidePreviousDelta?: boolean;
}

function getBandTone(band: number): { bar: string; text: string; label: string } {
  if (band >= 7.5) {
    return {
      bar: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-400',
      label: 'Высокий уровень',
    };
  }
  if (band >= 6.0) {
    return {
      bar: 'bg-blue-500',
      text: 'text-blue-700 dark:text-blue-400',
      label: 'Рабочий уровень',
    };
  }
  return {
    bar: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
    label: 'Требует доработки',
  };
}

function formatBand(band: number): string {
  return Number.isInteger(band) ? `${band}.0` : band.toFixed(1);
}

function calculateOverallWritingBand(task1Band: number, task2Band: number): number {
  const weightedAverage = (task1Band + 2 * task2Band) / 3;
  return Math.round(weightedAverage * 2 + 1e-9) / 2;
}

function getCefrFromBand(band: number): string {
  if (band >= 8.5) return 'C2';
  if (band >= 7.0) return 'C1';
  if (band >= 5.5) return 'B2';
  if (band >= 4.0) return 'B1';
  return 'A2';
}

export function EvaluationPanel({
  taskType,
  wordCount,
  isLoading,
  error,
  result,
  resultsByTask,
  onSelectTask,
  onClearResults,
  onRetry,
  feedbackContext,
  dedupeKey,
  hidePreviousDelta = false,
}: EvaluationPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyImproved = async () => {
    if (!result?.rewrittenEssay) return;
    try {
      await navigator.clipboard.writeText(result.rewrittenEssay);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = result.rewrittenEssay;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isLoading) {
    return <EvaluationLoader />;
  }

  if (error) {
    return (
      <div id="evaluation-section" role="alert">
        <EmptyState
          tone="error"
          title="Не удалось завершить проверку"
          description={error}
          actionLabel={onRetry ? 'Повторить проверку' : undefined}
          onAction={onRetry}
        />
      </div>
    );
  }

  if (!result) {
    const firstCriterion = taskType === 'task1' ? 'Task Achievement' : 'Task Response';
    const minWords = taskType === 'task1' ? 150 : 250;
    const otherTaskKey: TaskType = taskType === 'task1' ? 'task2' : 'task1';
    const otherTaskResult = resultsByTask[otherTaskKey];

    return (
      <SurfaceCard className="flex flex-col justify-between">
        <div id="evaluation-section">
          <div className="flex items-center gap-2.5 text-[#5C606A] dark:text-[#989CA6] font-display text-[11px] font-semibold uppercase tracking-[0.18em]">
            <BookOpenCheck className="h-4 w-4 text-[#17181B] dark:text-[#ECEEEF]" />
            <span>Оценка экзаменатора IELTS</span>
            <span aria-hidden="true">/</span>
            <span>Band 0.0–9.0</span>
          </div>

          <h2 className="mt-3 font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
            Разбор появится здесь после проверки
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-700 dark:text-zinc-200">
            Напишите ответ не короче {minWords} слов и нажмите «Проверить эссе». Система проведёт строгий аудит по
            критериям IELTS и перепишет текст на уровень Band 8.5 с сохранением ваших аргументов.
          </p>

          {otherTaskResult && (
            <p className="mt-3 text-sm font-medium text-blue-700 dark:text-blue-300">
              Оценка {otherTaskKey === 'task1' ? 'Task 1' : 'Task 2'} ({formatBand(otherTaskResult.overallBand)})
              сохранена · после проверки {taskType === 'task1' ? 'Task 1' : 'Task 2'} рассчитается общий Overall Writing
              Band.
            </p>
          )}

          <div className="mt-7 divide-y divide-slate-200 border-t border-b border-slate-200 dark:divide-white/[0.1] dark:border-white/[0.1]">
            {[
              {
                title: firstCriterion,
                desc:
                  taskType === 'task1'
                    ? 'Наличие чёткого Overview, отбор ключевых трендов и точность приведённых данных.'
                    : 'Полнота ответа на все части вопроса, ясная позиция и глубина аргументации.',
              },
              {
                title: 'Coherence & Cohesion',
                desc: 'Логика деления на абзацы, естественность связок и отсутствие шаблонных клише.',
              },
              {
                title: 'Lexical Resource',
                desc: 'Академические коллокации, точность словоупотребления и отсутствие повторов.',
              },
              {
                title: 'Grammatical Range & Accuracy',
                desc: 'Баланс сложных и простых структур, пунктуация, артикли и согласование времён.',
              },
            ].map((item) => (
              <div key={item.title} className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                <div className="sm:w-56 shrink-0 text-base font-medium text-slate-950 dark:text-white">
                  {item.title}
                </div>
                <div className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-200">
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 text-sm text-slate-600 dark:text-zinc-200 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>Формат разбора ошибок:</span>
          <span className="text-slate-950 dark:text-white font-medium">Было → Как лучше на Band 8.5</span>
          <span aria-hidden="true">·</span>
          <span>Полный переписанный текст с копированием в один клик</span>
        </div>
      </SurfaceCard>
    );
  }

  const rewrittenWords = result.rewrittenEssay
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const task1Result = resultsByTask.task1;
  const task2Result = resultsByTask.task2;
  const hasBothEvaluated = Boolean(task1Result && task2Result);
  const combinedOverall =
    task1Result && task2Result
      ? calculateOverallWritingBand(task1Result.overallBand, task2Result.overallBand)
      : null;
  const combinedTone = combinedOverall !== null ? getBandTone(combinedOverall) : null;
  const otherTask: TaskType = taskType === 'task1' ? 'task2' : 'task1';

  const previousBand = hidePreviousDelta
    ? null
    : getPreviousBandForModule('writing', result.overallBand, dedupeKey);
  const hasRewrittenEssay = result.rewrittenEssay.trim().length > 0;
  const isZeroAttempt = result.overallBand === 0 && !hasRewrittenEssay;
  const criteriaBars: ResultBreakdownBar[] = result.criteria.map((c) => ({
    label: c.name,
    valueLabel: `${formatBand(c.band)} / 9.0`,
    percent: Math.min(100, Math.max(0, (c.band / 9) * 100)),
    toneBand: c.band,
  }));

  return (
    <section id="evaluation-section" aria-live="polite" className="space-y-6 font-reading">
      {/* Celebratory Animated Result Hero Card */}
      <ResultHeroCard
        title={taskType === 'task1' ? 'Результат Task 1 (Отчёт)' : 'Результат Task 2 (Эссе)'}
        badgeText={`CEFR ${result.cefrLevel}`}
        band={result.overallBand}
        previousBand={previousBand}
        secondaryMetricLabel="Слов в ответе"
        secondaryMetricValue={String(wordCount)}
        subtitle={result.examinerSummary}
        bars={criteriaBars}
      />

      {/* Combined Overall Writing Score (shown once both Task 1 and Task 2 are evaluated) */}
      {hasBothEvaluated && combinedOverall !== null && combinedTone && task1Result && task2Result && (
        <SurfaceCard className="space-y-5 border-blue-500/35 dark:border-blue-500/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-zinc-200">
                <span className="font-semibold text-blue-600 dark:text-blue-400">Итог IELTS Writing</span>
                <span aria-hidden="true">·</span>
                <span>CEFR {getCefrFromBand(combinedOverall)}</span>
                <span aria-hidden="true">·</span>
                <span>Оба задания проверены</span>
              </div>
              <h2 className="font-display text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                Overall Writing Band
              </h2>
              <p className="text-sm text-slate-600 dark:text-zinc-200">
                По формуле IELTS: Task 1 (1/3) + Task 2 (2/3)
              </p>
            </div>

            <div className="shrink-0 flex sm:flex-col items-baseline sm:items-end justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 dark:border-white/[0.12] dark:bg-[#141518] px-5 py-3.5">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-200">Overall</span>
              <div className="flex items-baseline gap-1.5">
                <span className={`font-mono-tabular text-4xl font-semibold tracking-tight ${combinedTone.text}`}>
                  {formatBand(combinedOverall)}
                </span>
                <span className="text-sm text-slate-600 dark:text-zinc-300 font-mono-tabular">/ 9.0</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 dark:divide-white/[0.1] dark:border-white/[0.1] dark:bg-[#141518]/70 overflow-hidden">
            {(
              [
                { key: 'task1' as const, label: 'Task 1 · Отчёт (33%)', res: task1Result },
                { key: 'task2' as const, label: 'Task 2 · Эссе (67%)', res: task2Result },
              ] as const
            ).map((item) => {
              const isActive = taskType === item.key;
              const itemTone = getBandTone(item.res.overallBand);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectTask?.(item.key)}
                  className={`px-4 py-3 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-white/[0.08]'
                      : 'hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="text-xs sm:text-sm text-slate-600 dark:text-zinc-200 flex items-center justify-between gap-2">
                    <span className="truncate">{item.label}</span>
                    {isActive && <span className="text-blue-600 dark:text-blue-400 font-medium shrink-0">Открыто</span>}
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className={`font-mono-tabular text-xl font-semibold ${itemTone.text}`}>
                      {formatBand(item.res.overallBand)}
                    </span>
                    <span className="text-xs text-slate-600 dark:text-zinc-300 font-mono-tabular">
                      CEFR {item.res.cefrLevel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {onClearResults && (
            <div className="flex items-center justify-end">
              <AppButton variant="ghost" size="sm" onClick={onClearResults}>
                Сбросить обе оценки
              </AppButton>
            </div>
          )}
        </SurfaceCard>
      )}

      {/* 1. Detailed Criteria Breakdown */}
      <SurfaceCard className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-white/[0.1]">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-950 dark:text-white">
            Детальный разбор по критериям ({taskType === 'task1' ? 'Task 1' : 'Task 2'})
          </h2>
          {!hasBothEvaluated && onSelectTask && (
            <button
              type="button"
              onClick={() => onSelectTask(otherTask)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 transition-colors hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer"
            >
              <span>Оценить также {otherTask === 'task1' ? 'Task 1' : 'Task 2'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {result.criteria.map((criterion) => {
            const tone = getBandTone(criterion.band);
            const percentage = Math.min(100, Math.max(0, (criterion.band / 9) * 100));
            return (
              <div
                key={criterion.name}
                className="rounded-xl border border-slate-200 bg-slate-50/80 dark:border-white/[0.1] dark:bg-[#141518]/70 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-950 dark:text-white">{criterion.name}</h3>
                    <span className={`font-mono-tabular text-lg font-semibold ${tone.text}`}>
                      {formatBand(criterion.band)}
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.1]">
                    <div
                      className={`h-full rounded-full ${tone.bar} transition-all duration-300`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-800 dark:text-zinc-200">
                    {criterion.feedback}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </SurfaceCard>

      {/* 3. Grammar & Lexical Corrections List ("Было -> Как лучше на Band 8.5") */}
      <SurfaceCard>
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-200 dark:border-white/[0.1]">
          <h3 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
            Разбор ошибок и точек роста
          </h3>
          <span className="text-sm text-slate-600 dark:text-zinc-200 font-mono-tabular">
            {result.corrections.length} исправлений · Было → Band 8.5
          </span>
        </div>

        {result.corrections.length === 0 ? (
          <p className="pt-4 text-base text-slate-700 dark:text-zinc-200">
            {isZeroAttempt
              ? 'Недостаточно текста для разбора ошибок.'
              : 'Критичных грамматических или лексических ошибок не обнаружено.'}
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-white/[0.1]">
            {result.corrections.map((item, idx) => (
              <li key={`${item.category}-${idx}`} className="py-4 first:pt-4 last:pb-1 space-y-2.5">
                <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-zinc-200">
                  <span className="font-mono-tabular text-slate-600 dark:text-zinc-300">0{idx + 1}.</span>
                  <span className="text-slate-950 dark:text-white font-semibold">{item.category}</span>
                </div>

                <div className="grid grid-cols-1 gap-2 text-base leading-relaxed">
                  <div className="rounded-xl bg-red-500/[0.08] border border-red-500/25 dark:bg-red-500/[0.08] dark:border-red-500/25 px-3.5 py-2.5 text-slate-900 dark:text-zinc-100">
                    <span className="block text-xs font-semibold text-red-700 dark:text-red-300 mb-1">Было</span>
                    <span className="line-through decoration-red-500/60 dark:decoration-red-400/60 text-slate-800 dark:text-zinc-200">
                      {item.original}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pl-1 text-slate-600 dark:text-zinc-200" aria-hidden="true">
                    <ArrowRight className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <span className="text-xs font-medium">Как лучше на Band 8.5</span>
                  </div>

                  <div className="rounded-xl bg-emerald-500/[0.08] border border-emerald-500/25 dark:bg-emerald-500/[0.08] dark:border-emerald-500/25 px-3.5 py-2.5 text-slate-950 dark:text-zinc-100">
                    {item.improved}
                  </div>
                </div>

                <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-200">
                  {item.explanation}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>

      {/* 4. Rewritten Essay on Band 8.5 + Copy Button */}
      {hasRewrittenEssay && (
      <SurfaceCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.1]">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              Переписанный вариант на уровень Band 8.5
            </h3>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-zinc-200">
              Ваши исходные аргументы сохранены ·{' '}
              <span className="font-mono-tabular font-medium text-slate-950 dark:text-white">
                {rewrittenWords} слов
              </span>
            </p>
          </div>

          <AppButton variant="secondary" onClick={handleCopyImproved}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Скопировано</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Скопировать текст</span>
              </>
            )}
          </AppButton>
        </div>

        {result.rewriteHighlights && result.rewriteHighlights.length > 0 && (
          <div className="mt-4 pb-4 border-b border-slate-200 dark:border-white/[0.1] space-y-2">
            <div className="text-sm font-semibold text-slate-700 dark:text-zinc-200">
              Что усилено в редакции Band 8.5:
            </div>
            <ul className="space-y-1.5 text-sm sm:text-base text-slate-800 dark:text-zinc-200">
              {result.rewriteHighlights.map((highlight, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-blue-600 dark:text-blue-400 mt-0.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 space-y-4 font-reading text-[16px] leading-[1.78] text-[#1F1B16] dark:text-[#E8E2D8] max-w-[66ch]">
          {result.rewrittenEssay
            .split(/\n{2,}/)
            .map((para) => para.trim())
            .filter(Boolean)
            .map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
        </div>
      </SurfaceCard>
      )}

      {feedbackContext && <FeedbackForm context={feedbackContext} />}
    </section>
  );
}
