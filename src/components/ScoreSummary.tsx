interface ScoreSummaryProps {
  title: string;
  raw: number;
  total: number;
  band: number;
  parts: { label: string; raw: number; total: number }[];
  contrastMode?: 'black-on-white' | 'white-on-black';
}

export function ScoreSummary({ title, raw, total, band, parts, contrastMode }: ScoreSummaryProps) {
  const isLight = contrastMode === 'black-on-white';
  const isDark = contrastMode === 'white-on-black';

  const sectionCls = isLight
    ? 'border-blue-500/35 bg-blue-50 text-black'
    : isDark
      ? 'border-blue-500/30 bg-blue-500/[0.08] text-zinc-100'
      : 'border-blue-500/25 bg-blue-500/[0.05] text-neutral-950 dark:text-zinc-100';

  const labelCls = isLight
    ? 'text-neutral-600'
    : isDark
      ? 'text-zinc-400'
      : 'text-neutral-600 dark:text-zinc-400';

  const mainValCls = isLight
    ? 'text-black'
    : isDark
      ? 'text-zinc-50'
      : 'text-neutral-950 dark:text-zinc-50';

  const partChipCls = isLight
    ? 'border-neutral-300 bg-white text-neutral-800'
    : isDark
      ? 'border-white/12 bg-white/[0.04] text-zinc-300'
      : 'border-neutral-200 bg-white text-neutral-800 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300';

  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${sectionCls}`}>
      <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
        <div>
          <p className={`text-xs uppercase tracking-wide ${labelCls}`}>{title}</p>
          <p className={`mt-1 font-display text-4xl font-semibold ${mainValCls}`}>Band {band.toFixed(1)}</p>
        </div>
        <div>
          <p className={`text-xs uppercase tracking-wide ${labelCls}`}>Правильных ответов</p>
          <p className={`mt-1 font-mono-tabular text-2xl ${mainValCls}`}>
            {raw} / {total}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {parts.map((part) => (
          <span key={part.label} className={`rounded-lg border px-3 py-1.5 text-xs ${partChipCls}`}>
            {part.label}: <span className={`font-mono-tabular font-medium ${mainValCls}`}>{part.raw}/{part.total}</span>
          </span>
        ))}
      </div>

      <p className={`mt-4 text-xs leading-5 ${labelCls}`}>
        Band рассчитан по ориентировочной таблице пересчёта для 40 вопросов. На реальном экзамене таблица немного
        отличается от теста к тесту.
      </p>
    </section>
  );
}
