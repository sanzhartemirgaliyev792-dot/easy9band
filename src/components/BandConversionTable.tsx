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
    ? 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#1F1B16]'
    : isDark
      ? 'border-[#EFE9DE]/14 bg-[#1C1A18] text-[#EFE9DE]'
      : 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#EFE9DE]';

  const cellIdleCls = isLight
    ? 'border-[#1F1B16]/10 bg-[#F2EDE3] text-[#584F45]'
    : isDark
      ? 'border-[#EFE9DE]/10 bg-[#191815] text-[#ADA69B]'
      : 'border-[#1F1B16]/10 bg-[#F2EDE3] text-[#584F45] dark:border-[#EFE9DE]/10 dark:bg-[#191815] dark:text-[#ADA69B]';

  const cellActiveCls = isLight
    ? 'border-[#8F1D22] bg-[#8F1D22] text-[#FDFBF7]'
    : isDark
      ? 'border-[#DF6C70] bg-[#DF6C70] text-[#161513]'
      : 'border-[#8F1D22] bg-[#8F1D22] text-[#FDFBF7] dark:border-[#DF6C70] dark:bg-[#DF6C70] dark:text-[#161513]';

  return (
    <div className={`studio-panel rounded-[10px] border p-5 space-y-3.5 ${wrapperCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">
          Таблица перевода {type === 'reading' ? 'Academic Reading' : 'Listening'} (из 40)
        </h3>
        {typeof highlightRaw === 'number' && (
          <span
            className={`font-mono-tabular text-xs font-medium ${
              isDark
                ? 'text-[#DF6C70]'
                : isLight
                  ? 'text-[#8F1D22]'
                  : 'text-[#8F1D22] dark:text-[#DF6C70]'
            }`}
          >
            Ваш результат: {highlightRaw}/40
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 text-xs">
        {rows.map((row) => {
          const active =
            typeof highlightRaw === 'number' && highlightRaw >= row.min && highlightRaw <= row.max;
          return (
            <div
              key={row.range}
              className={`flex items-center justify-between rounded-[6px] border px-2.5 py-1.5 font-mono-tabular ${
                active ? cellActiveCls : cellIdleCls
              }`}
            >
              <span>{row.range}</span>
              <span className="font-medium">{row.band}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
