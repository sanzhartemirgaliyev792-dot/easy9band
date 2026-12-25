import { Moon, Sun } from 'lucide-react';

interface ThemeToggleButtonProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  className?: string;
}

export function ThemeToggleButton({
  theme,
  onToggle,
  className = '',
}: ThemeToggleButtonProps) {
  const isDark = theme === 'dark';
  const label = isDark ? 'Включить светлую бумажную тему' : 'Включить тёмную вечернюю тему';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`no-print apple-press inline-flex h-9 w-9 items-center justify-center rounded-[8px] border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D22] dark:focus-visible:ring-[#DF6C70] shrink-0 cursor-pointer ${
        isDark
          ? 'border-[#EFE9DE]/12 bg-[#1C1A18] text-[#ADA69B] hover:border-[#EFE9DE]/24 hover:bg-[#262421] hover:text-[#EFE9DE]'
          : 'border-[#1F1B16]/12 bg-[#FDFBF7] text-[#584F45] hover:border-[#1F1B16]/24 hover:bg-[#EFE9DF] hover:text-[#1F1B16]'
      } ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      ) : (
        <Moon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      )}
    </button>
  );
}
