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
  const label = isDark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`no-print inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 shrink-0 cursor-pointer ${
        isDark
          ? 'border-white/[0.12] bg-[#16181E] text-zinc-200 hover:bg-white/[0.08] hover:text-white'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-950'
      } ${className}`}
    >
      {isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
    </button>
  );
}
