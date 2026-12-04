import { getPreviousBandForModule } from '../lib/progress';
import { BandConversionTable } from './BandConversionTable';
import { ResultHeroCard, type ResultBreakdownBar } from './ResultHeroCard';

interface ScoreSummaryProps {
  title: string;
  raw: number;
  total: number;
  band: number;
  parts: { label: string; raw: number; total: number }[];
  contrastMode?: 'black-on-white' | 'white-on-black';
}

export function ScoreSummary({ title, raw, total, band, parts, contrastMode }: ScoreSummaryProps) {
  const tableType = title.toLowerCase().includes('reading') ? 'reading' : 'listening';
  const previousBand = getPreviousBandForModule(tableType, band);

  const bars: ResultBreakdownBar[] = parts.map((part) => {
    const pct = part.total > 0 ? Math.round((part.raw / part.total) * 100) : 0;
    return {
      label: part.label,
      valueLabel: `${part.raw} / ${part.total} (${pct}%)`,
      percent: pct,
    };
  });

  return (
    <div className="space-y-4">
      <ResultHeroCard
        title={`Результат ${title}`}
        band={band}
        previousBand={previousBand}
        secondaryMetricLabel="Верных ответов"
        secondaryMetricValue={`${raw} / ${total}`}
        bars={bars}
        contrastMode={contrastMode}
      />

      <BandConversionTable type={tableType} highlightRaw={raw} contrastMode={contrastMode} />
    </div>
  );
}
