interface BandConversionTableProps {
  type: 'listening' | 'reading';
  highlightRaw?: number;
  contrastMode?: 'black-on-white' | 'white-on-black';
}

const READING_ROWS: { range: string; min: number; max: number; band: string }[] = [
  { range: '39–40', min: 39, max: 40, band: '9.0' },
  { range: '37–38', min: 37, max: 38, band: '8.5' },
  { range: '35–36', min: 35, max: 36, band: '8.0' },
  { range: '33–34', min: 33, max: 34, band: '7.5' },
  { range: '30–32', min: 30, max: 32, band: '7.0' },
  { range: '27–29', min: 27, max: 29, band: '6.5' },
  { range: '23–26', min: 23, max: 26, band: '6.0' },
  { range: '19–22', min: 19, max: 22, band: '5.5' },
  { range: '15–18', min: 15, max: 18, band: '5.0' },
  { range: '13–14', min: 13, max: 14, band: '4.5' },
  { range: '10–12', min: 10, max: 12, band: '4.0' },
  { range: '8–9', min: 8, max: 9, band: '3.5' },
  { range: '6–7', min: 6, max: 7, band: '3.0' },
  { range: '4–5', min: 4, max: 5, band: '2.5' },
];

const LISTENING_ROWS: { range: string; min: number; max: number; band: string }[] = [
  { range: '39–40', min: 39, max: 40, band: '9.0' },
  { range: '37–38', min: 37, max: 38, band: '8.5' },
  { range: '35–36', min: 35, max: 36, band: '8.0' },
  { range: '32–34', min: 32, max: 34, band: '7.5' },
  { range: '30–31', min: 30, max: 31, band: '7.0' },
  { range: '26–29', min: 26, max: 29, band: '6.5' },
  { range: '23–25', min: 23, max: 25, band: '6.0' },
  { range: '18–22', min: 18, max: 22, band: '5.5' },
  { range: '16–17', min: 16, max: 17, band: '5.0' },
  { range: '13–15', min: 13, max: 15, band: '4.5' },
  { range: '11–12', min: 11, max: 12, band: '4.0' },
  { range: '8–10', min: 8, max: 10, band: '3.5' },
  { range: '6–7', min: 6, max: 7, band: '3.0' },
  { range: '4–5', min: 4, max: 5, band: '2.5' },
];

export function BandConversionTable({ type, highlightRaw, contrastMode }: BandConversionTableProps) {
  const rows = type === 'reading' ? READING_ROWS : LISTENING_ROWS;
  const isLight = contrastMode === 'black-on-white';
  const isDark = contrastMode === 'white-on-black';

  const wrapperCls = isLight
    ? 'border-slate-200 bg-white text-slate-900'
    : isDark
      ? 'border-white/12 bg-[#111114] text-zinc-100'
      : 'border-neutral-200 bg-white text-neutral-900 dark:border-white/[0.08] dark:bg-[#111114] dark:text-zinc-100';

  const cellIdleCls = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-700'
    : isDark
      ? 'border-white/12 bg-white/[0.04] text-zinc-200'
      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-200';

  const cellActiveCls = isLight
    ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-500/30'
    : 'border-blue-500 bg-blue-500/18 text-blue-200 ring-1 ring-blue-500/40';

  return (
    <div className={`rounded-xl border p-4 sm:p-5 space-y-3 ${wrapperCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider">
          Таблица перевода {type === 'reading' ? 'Academic Reading' : 'Listening'} (из 40)
        </h3>
        {typeof highlightRaw === 'number' && (
          <span className="font-mono-tabular text-sm font-semibold text-blue-600 dark:text-blue-400">
            Ваш результат: {highlightRaw}/40
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 text-sm">
        {rows.map((row) => {
          const active =
            typeof highlightRaw === 'number' && highlightRaw >= row.min && highlightRaw <= row.max;
          return (
            <div
              key={row.range}
              className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono-tabular ${
                active ? cellActiveCls : cellIdleCls
              }`}
            >
              <span>{row.range}</span>
              <span className="font-semibold">{row.band}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
