import { Contrast } from 'lucide-react';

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

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Переключить тему: Чёрным по белому' : 'Переключить тему: Белым по чёрному'}
      title={isDark ? 'Переключить тему: Чёрным по белому' : 'Переключить тему: Белым по чёрному'}
      className={`no-print inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        isDark
          ? 'border-white/20 bg-[#111114] text-white hover:bg-white/[0.1]'
          : 'border-neutral-300 bg-white text-neutral-950 hover:bg-neutral-100'
      } ${className}`}
    >
      <Contrast className="h-3.5 w-3.5 shrink-0" />
      <span>{isDark ? 'Чёрным по белому' : 'Белым по чёрному'}</span>
    </button>
  );
}
