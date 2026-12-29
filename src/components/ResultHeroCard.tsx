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

function getToneFromBand(
  band: number,
  contrastMode?: 'black-on-white' | 'white-on-black',
): {
  scoreText: string;
  barFill: string;
  statusLabel: string;
} {
  const isForcedDark = contrastMode === 'white-on-black';
  const isForcedLight = contrastMode === 'black-on-white';

  if (band >= 7.5) {
    return {
      scoreText: isForcedDark
        ? 'text-[#EFE9DE]'
        : isForcedLight
          ? 'text-[#1F1B16]'
          : 'text-[#1F1B16] dark:text-[#EFE9DE]',
      barFill: isForcedDark
        ? 'bg-[#EFE9DE]'
        : isForcedLight
          ? 'bg-[#1F1B16]'
          : 'bg-[#1F1B16] dark:bg-[#EFE9DE]',
      statusLabel: 'Высокий результат',
    };
  }
  if (band >= 6.0) {
    return {
      scoreText: isForcedDark
        ? 'text-[#EFE9DE]'
        : isForcedLight
          ? 'text-[#1F1B16]'
          : 'text-[#1F1B16] dark:text-[#EFE9DE]',
      barFill: isForcedDark
        ? 'bg-[#ADA69B]'
        : isForcedLight
          ? 'bg-[#584F45]'
          : 'bg-[#584F45] dark:bg-[#ADA69B]',
      statusLabel: 'Уверенный уровень',
    };
  }
  return {
    scoreText: isForcedDark
      ? 'text-[#DF6C70]'
      : isForcedLight
        ? 'text-[#8F1D22]'
        : 'text-[#8F1D22] dark:text-[#DF6C70]',
    barFill: isForcedDark
      ? 'bg-[#DF6C70]'
      : isForcedLight
        ? 'bg-[#8F1D22]'
        : 'bg-[#8F1D22] dark:bg-[#DF6C70]',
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
    const duration = 700;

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
    ? 'border-[#EFE9DE]/14 bg-[#1C1A18] text-[#EFE9DE]'
    : isForcedLight
      ? 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#1F1B16]'
      : 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#EFE9DE]';

  const secondaryCls = isForcedDark
    ? 'text-[#ADA69B]'
    : isForcedLight
      ? 'text-[#584F45]'
      : 'text-[#584F45] dark:text-[#ADA69B]';

  const primaryTextCls = isForcedDark
    ? 'text-[#EFE9DE]'
    : isForcedLight
      ? 'text-[#1F1B16]'
      : 'text-[#1F1B16] dark:text-[#EFE9DE]';

  const accentTextCls = isForcedDark
    ? 'text-[#DF6C70]'
    : isForcedLight
      ? 'text-[#8F1D22]'
      : 'text-[#8F1D22] dark:text-[#DF6C70]';

  const posTextCls = isForcedDark
    ? 'text-[#4CC38A]'
    : isForcedLight
      ? 'text-[#1F7A4A]'
      : 'text-[#1F7A4A] dark:text-[#4CC38A]';

  const dividerCls = isForcedDark
    ? 'border-[#EFE9DE]/10'
    : isForcedLight
      ? 'border-[#1F1B16]/10'
      : 'border-[#1F1B16]/10 dark:border-[#EFE9DE]/10';

  const barBgCls = isForcedDark
    ? 'bg-[#262421]'
    : isForcedLight
      ? 'bg-[#EFE9DF]'
      : 'bg-[#EFE9DF] dark:bg-[#262421]';

  const tone = getToneFromBand(band, contrastMode);
  const delta =
    typeof previousBand === 'number' ? Number((band - previousBand).toFixed(1)) : null;
  const targetGap = Number((targetBand - band).toFixed(1));

  return (
    <section
      aria-live="polite"
      className={`studio-panel relative overflow-hidden rounded-[10px] border p-6 sm:p-10 transition-colors font-reading ${cardCls}`}
    >
      <div className="relative z-10 flex flex-col items-center text-center space-y-5 py-2 sm:py-4">
        <div className={`flex flex-wrap items-center justify-center gap-2 font-mono-tabular text-xs ${secondaryCls}`}>
          <Award className={`h-4 w-4 ${accentTextCls}`} strokeWidth={1.5} />
          <span className={`font-medium ${primaryTextCls}`}>{title}</span>
          {badgeText && (
            <>
              <span aria-hidden="true">·</span>
              <span>{badgeText}</span>
            </>
          )}
        </div>

        {/* Animated Band Score */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-center gap-3">
            <span
              className={`font-mono-tabular font-medium tracking-[-0.03em] leading-none text-[4rem] sm:text-[5.5rem] ${tone.scoreText}`}
            >
              {displayBand.toFixed(1)}
            </span>
            <span className={`font-mono-tabular text-xl sm:text-2xl font-normal ${secondaryCls}`}>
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
              <strong className={`font-mono-tabular font-medium ${primaryTextCls}`}>
                {secondaryMetricValue}
              </strong>
            </span>
          )}

          <span>
            Цель {formatBandValue(targetBand)}:{' '}
            {targetGap <= 0 ? (
              <strong className={`font-medium ${posTextCls}`}>
                достигнута
              </strong>
            ) : (
              <strong className={`font-medium ${accentTextCls}`}>
                осталось +{formatBandValue(targetGap)}
              </strong>
            )}
          </span>

          <span className="inline-flex items-center gap-1.5">
            {delta === null ? (
              <span>Первая зафиксированная попытка</span>
            ) : delta > 0 ? (
              <>
                <TrendingUp className={`h-4 w-4 ${posTextCls}`} />
                <span className={`font-medium ${posTextCls}`}>
                  +{formatBandValue(delta)} к прошлой ({formatBandValue(previousBand!)})
                </span>
              </>
            ) : delta < 0 ? (
              <>
                <TrendingDown className={`h-4 w-4 ${accentTextCls}`} />
                <span className={`font-medium ${accentTextCls}`}>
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
        <div className={`relative z-10 mt-8 pt-6 border-t ${dividerCls} grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 text-left`}>
          {bars.map((bar) => {
            const clampedPct = Math.max(0, Math.min(100, bar.percent));
            const barTone =
              typeof bar.toneBand === 'number' ? getToneFromBand(bar.toneBand, contrastMode) : tone;
            return (
              <div key={bar.label} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-medium">{bar.label}</span>
                  <span className="font-mono-tabular font-medium">{bar.valueLabel}</span>
                </div>
                <div className={`h-2 w-full rounded-[3px] overflow-hidden ${barBgCls}`}>
                  <div
                    className={`h-full rounded-[3px] transition-[width] duration-500 ease-out ${barTone.barFill}`}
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
