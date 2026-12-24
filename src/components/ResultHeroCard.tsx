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
      scoreText: 'text-[#17181B] dark:text-[#ECEEEF]',
      barFill: 'bg-[#17181B] dark:bg-[#ECEEEF]',
      statusLabel: 'Высокий результат',
    };
  }
  if (band >= 6.0) {
    return {
      scoreText: 'text-[#17181B] dark:text-[#ECEEEF]',
      barFill: 'bg-[#5C606A] dark:bg-[#B8BCC6]',
      statusLabel: 'Уверенный уровень',
    };
  }
  return {
    scoreText: 'text-[#5C606A] dark:text-[#B8BCC6]',
    barFill: 'bg-[#828691] dark:bg-[#787C87]',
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
    ? 'border-[#ECEEEF]/10 bg-[#1D1F23] text-[#ECEEEF]'
    : isForcedLight
      ? 'border-[#17181B]/12 bg-white text-[#17181B]'
      : 'border-[#17181B]/10 bg-white text-[#17181B] dark:border-[#ECEEEF]/[0.08] dark:bg-[#1D1F23] dark:text-[#ECEEEF]';

  const secondaryCls = isForcedDark
    ? 'text-[#989CA6]'
    : isForcedLight
      ? 'text-[#5C606A]'
      : 'text-[#5C606A] dark:text-[#989CA6]';

  const barBgCls = isForcedDark
    ? 'bg-[#ECEEEF]/12'
    : isForcedLight
      ? 'bg-[#E7E9ED]'
      : 'bg-[#E7E9ED] dark:bg-[#ECEEEF]/12';

  const tone = getToneFromBand(band);
  const delta =
    typeof previousBand === 'number' ? Number((band - previousBand).toFixed(1)) : null;
  const targetGap = Number((targetBand - band).toFixed(1));

  return (
    <section
      aria-live="polite"
      className={`studio-panel relative overflow-hidden rounded-[4px] border p-6 sm:p-10 transition-colors ${cardCls}`}
    >
      <div className="relative z-10 flex flex-col items-center text-center space-y-5 py-2 sm:py-4">
        <div className={`flex flex-wrap items-center justify-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.2em] ${secondaryCls}`}>
          <Award className="h-3.5 w-3.5 text-[#17181B] dark:text-[#ECEEEF]" strokeWidth={1.6} />
          <span className="text-[#17181B] dark:text-[#ECEEEF]">{title}</span>
          {badgeText && (
            <>
              <span aria-hidden="true">/</span>
              <span>{badgeText}</span>
            </>
          )}
        </div>

        {/* Giant Animated Band Score */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-center gap-3">
            <span
              className={`font-display font-extrabold tracking-[-0.04em] leading-none font-mono-tabular text-[4.5rem] sm:text-[6.25rem] ${tone.scoreText}`}
            >
              {displayBand.toFixed(1)}
            </span>
            <span className={`font-mono-tabular text-xl sm:text-2xl font-medium ${secondaryCls}`}>
              / 9.0
            </span>
          </div>

          {subtitle && (
            <p className={`text-sm sm:text-base max-w-xl mx-auto leading-relaxed ${secondaryCls}`}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Goal & Previous Attempt Comparison Row */}
        <div
          className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs sm:text-sm ${secondaryCls}`}
        >
          {secondaryMetricLabel && secondaryMetricValue && (
            <span>
              {secondaryMetricLabel}:{' '}
              <strong className="font-mono-tabular font-semibold text-[#17181B] dark:text-[#ECEEEF]">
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
              <strong className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">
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
        <div className="relative z-10 mt-8 pt-6 border-t border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 text-left">
          {bars.map((bar) => {
            const clampedPct = Math.max(0, Math.min(100, bar.percent));
            const barTone =
              typeof bar.toneBand === 'number' ? getToneFromBand(bar.toneBand) : tone;
            return (
              <div key={bar.label} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-display font-semibold uppercase tracking-[0.08em]">
                    {bar.label}
                  </span>
                  <span className="font-mono-tabular font-semibold">{bar.valueLabel}</span>
                </div>
                <div className={`h-[2px] w-full overflow-hidden ${barBgCls}`}>
                  <div
                    className={`h-full transition-all duration-700 ease-out ${barTone.barFill}`}
                    style={{ width: `${clampedPct}%` }}
                  />
                </div>
                {bar.note && (
                  <p className={`text-xs sm:text-sm leading-relaxed ${secondaryCls}`}>{bar.note}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
