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
      className={`no-print apple-press inline-flex h-9 w-9 items-center justify-center rounded-sm border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17181B] dark:focus-visible:ring-[#ECEEEF] shrink-0 cursor-pointer ${
        isDark
          ? 'border-[#ECEEEF]/16 bg-[#1D1F23] text-[#ECEEEF] hover:border-[#ECEEEF]/45 hover:bg-[#25282E]'
          : 'border-[#17181B]/18 bg-white text-[#17181B] hover:border-[#17181B] hover:bg-[#E7E9ED]'
      } ${className}`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
      ) : (
        <Moon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
      )}
    </button>
  );
}
