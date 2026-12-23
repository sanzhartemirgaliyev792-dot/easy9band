import { useEffect, useState } from 'react';
import { Award, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { formatBandValue, getTargetBand } from '../lib/progress';
import { SakuraCelebrationBurst } from './ui/SakuraMotif';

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
      scoreText: 'text-[#1F6E43] dark:text-[#52B788]',
      barFill: 'bg-[#1F6E43] dark:bg-[#52B788]',
      statusLabel: 'Высокий результат',
    };
  }
  if (band >= 6.0) {
    return {
      scoreText: 'text-[#B83B5E] dark:text-[#E47A96]',
      barFill: 'bg-[#B83B5E] dark:bg-[#E47A96]',
      statusLabel: 'Уверенный уровень',
    };
  }
  return {
    scoreText: 'text-[#9A5B13] dark:text-[#E9A23B]',
    barFill: 'bg-[#9A5B13] dark:bg-[#E9A23B]',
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
    ? 'border-[#F4F1EC]/14 bg-[#151517] text-[#F4F1EC]'
    : isForcedLight
      ? 'border-[#D6D2C9] bg-[#FCFBF8] text-[#161616]'
      : 'border-[#D6D2C9] bg-[#FCFBF8] text-[#161616] dark:border-[#F4F1EC]/14 dark:bg-[#151517] dark:text-[#F4F1EC]';

  const secondaryCls = isForcedDark
    ? 'text-[#A39E93]'
    : isForcedLight
      ? 'text-[#5A5751]'
      : 'text-[#5A5751] dark:text-[#A39E93]';

  const barBgCls = isForcedDark
    ? 'bg-[#F4F1EC]/12'
    : isForcedLight
      ? 'bg-[#E5E1D8]'
      : 'bg-[#E5E1D8] dark:bg-[#F4F1EC]/12';

  const tone = getToneFromBand(band);
  const delta =
    typeof previousBand === 'number' ? Number((band - previousBand).toFixed(1)) : null;
  const targetGap = Number((targetBand - band).toFixed(1));

  return (
    <section
      aria-live="polite"
      className={`relative overflow-hidden rounded-xl border p-6 sm:p-10 transition-colors ${cardCls}`}
    >
      <SakuraCelebrationBurst active={!reduceMotion && targetGap <= 0} />
      <div className="relative z-10 flex flex-col items-center text-center space-y-5 py-2 sm:py-4">
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm font-semibold text-[#B83B5E] dark:text-[#E47A96]">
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
        <div className="relative z-10 mt-8 pt-6 border-t border-[#D6D2C9] dark:border-[#F4F1EC]/14 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 text-left">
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
                <div className={`h-[3px] w-full overflow-hidden ${barBgCls}`}>
                  <div
                    className={`h-full transition-all duration-700 ease-out ${barTone.barFill}`}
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
