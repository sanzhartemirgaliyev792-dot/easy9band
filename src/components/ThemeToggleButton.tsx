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
      className={`no-print apple-press inline-flex h-9 w-9 items-center justify-center rounded-full border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B83B5E] dark:focus-visible:ring-[#E47A96] shrink-0 cursor-pointer ${
        isDark
          ? 'border-[#F4F1EC]/25 bg-transparent text-[#F4F1EC] hover:border-[#F4F1EC] hover:bg-[#F4F1EC]/[0.08]'
          : 'border-[#161616]/25 bg-transparent text-[#161616] hover:border-[#161616] hover:bg-[#161616]/[0.05]'
      } ${className}`}
    >
      {isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
    </button>
  );
}
