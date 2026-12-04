import { useEffect, useState } from 'react';
import { Award, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { formatBandValue, getTargetBand } from '../lib/progress';

export interface ResultBreakdownBar {
  label: string;
  valueLabel: string;
  percent: number;
  note?: string;
  toneBand?: number;
}

interface ResultHeroCardProps {
  title: string;
  subtitle?: string;
  band: number;
  previousBand?: number | null;
  secondaryMetricLabel?: string;
  secondaryMetricValue?: string;
  bars?: ResultBreakdownBar[];
  contrastMode?: 'black-on-white' | 'white-on-black';
  badgeText?: string;
}

function getToneFromBand(band: number): {
  scoreText: string;
  barFill: string;
  statusLabel: string;
} {
  if (band >= 7.5) {
    return {
      scoreText: 'text-emerald-600 dark:text-emerald-400',
      barFill: 'bg-emerald-500',
      statusLabel: 'Высокий результат',
    };
  }
  if (band >= 6.0) {
    return {
      scoreText: 'text-blue-600 dark:text-blue-400',
      barFill: 'bg-blue-600 dark:bg-blue-500',
      statusLabel: 'Уверенный уровень',
    };
  }
  return {
    scoreText: 'text-amber-600 dark:text-amber-400',
    barFill: 'bg-amber-500',
    statusLabel: 'Есть зоны роста',
  };
}

export function ResultHeroCard({
  title,
  subtitle,
  band,
  previousBand = null,
  secondaryMetricLabel,
  secondaryMetricValue,
  bars = [],
  contrastMode,
  badgeText,
}: ResultHeroCardProps) {
  const reduceMotion = useReducedMotion();
  const [displayBand, setDisplayBand] = useState<number>(reduceMotion ? band : 0);
  const targetBand = getTargetBand();

  useEffect(() => {
    if (reduceMotion) {
      setDisplayBand(band);
      return;
    }

    let frameId = 0;
    const start = performance.now();
    const duration = 850;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayBand(band * eased);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayBand(band);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [band, reduceMotion]);

  const isForcedDark = contrastMode === 'white-on-black';
  const isForcedLight = contrastMode === 'black-on-white';

  const cardCls = isForcedDark
    ? 'border-white/[0.12] bg-[#111114] text-zinc-100'
    : isForcedLight
      ? 'border-slate-200 bg-white text-slate-950'
      : 'border-slate-200 bg-white text-slate-950 dark:border-white/[0.12] dark:bg-[#111114] dark:text-zinc-100';

  const secondaryCls = isForcedDark
    ? 'text-zinc-200'
    : isForcedLight
      ? 'text-slate-600'
      : 'text-slate-600 dark:text-zinc-200';

  const barBgCls = isForcedDark
    ? 'bg-white/[0.1]'
    : isForcedLight
      ? 'bg-slate-200'
      : 'bg-slate-200 dark:bg-white/[0.1]';

  const tone = getToneFromBand(band);
  const delta =
    typeof previousBand === 'number' ? Number((band - previousBand).toFixed(1)) : null;
  const targetGap = Number((targetBand - band).toFixed(1));

  return (
    <section
      aria-live="polite"
      className={`relative overflow-hidden rounded-3xl border p-6 sm:p-10 shadow-sm transition-colors ${cardCls}`}
    >
      {/* Subtle celebratory aura behind the Band figure */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[480px] rounded-full bg-blue-500/15 blur-[90px] dark:bg-blue-500/20"
      />

      <div className="relative z-10 flex flex-col items-center text-center space-y-5 py-2 sm:py-4">
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400">
          <Award className="h-4 w-4" />
          <span>{title}</span>
          {badgeText && (
            <>
              <span aria-hidden="true">·</span>
              <span className={secondaryCls}>{badgeText}</span>
            </>
          )}
        </div>

        {/* Giant Animated Band Score (Half-Screen Visual Centerpiece) */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-center gap-3">
            <span
              className={`font-display font-bold tracking-[-0.04em] leading-none font-mono-tabular text-[4.5rem] sm:text-[6.25rem] ${tone.scoreText}`}
            >
              {displayBand.toFixed(1)}
            </span>
            <span className={`font-mono-tabular text-xl sm:text-2xl font-medium ${secondaryCls}`}>
              / 9.0
            </span>
          </div>

          {subtitle && (
            <p className={`text-base sm:text-lg max-w-xl mx-auto leading-relaxed ${secondaryCls}`}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Goal & Previous Attempt Comparison Row */}
        <div
          className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-sm sm:text-base ${secondaryCls}`}
        >
          {secondaryMetricLabel && secondaryMetricValue && (
            <span>
              {secondaryMetricLabel}:{' '}
              <strong className="font-mono-tabular font-semibold text-slate-950 dark:text-white">
                {secondaryMetricValue}
              </strong>
            </span>
          )}

          <span>
            Цель {formatBandValue(targetBand)}:{' '}
            {targetGap <= 0 ? (
              <strong className="font-semibold text-emerald-600 dark:text-emerald-400">
                достигнута
              </strong>
            ) : (
              <strong className="font-semibold text-amber-600 dark:text-amber-300">
                осталось +{formatBandValue(targetGap)}
              </strong>
            )}
          </span>

          <span className="inline-flex items-center gap-1.5">
            {delta === null ? (
              <span>Первая зафиксированная попытка</span>
            ) : delta > 0 ? (
              <>
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                  +{formatBandValue(delta)} к прошлой ({formatBandValue(previousBand!)})
                </span>
              </>
            ) : delta < 0 ? (
              <>
                <TrendingDown className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span className="font-medium text-amber-700 dark:text-amber-300">
                  {formatBandValue(delta)} к прошлой ({formatBandValue(previousBand!)})
                </span>
              </>
            ) : (
              <>
                <Minus className="h-4 w-4" />
                <span>На уровне прошлой попытки ({formatBandValue(previousBand!)})</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Criteria / Parts Progress Bars */}
      {bars.length > 0 && (
        <div className="relative z-10 mt-8 pt-6 border-t border-slate-200 dark:border-white/[0.1] grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 text-left">
          {bars.map((bar) => {
            const clampedPct = Math.max(0, Math.min(100, bar.percent));
            const barTone =
              typeof bar.toneBand === 'number' ? getToneFromBand(bar.toneBand) : tone;
            return (
              <div key={bar.label} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2 text-sm sm:text-base">
                  <span className="font-medium">{bar.label}</span>
                  <span className="font-mono-tabular font-semibold">{bar.valueLabel}</span>
                </div>
                <div className={`h-2 w-full overflow-hidden rounded-full ${barBgCls}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${barTone.barFill}`}
                    style={{ width: `${clampedPct}%` }}
                  />
                </div>
                {bar.note && (
                  <p className={`text-sm leading-relaxed ${secondaryCls}`}>{bar.note}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
