import { useEffect, type ReactNode } from 'react';
import { Focus, Minimize2 } from 'lucide-react';
import { useFocusMode } from '../lib/focusMode';

interface FocusModeButtonProps {
  compact?: boolean;
  contrastMode?: 'black-on-white' | 'white-on-black';
  className?: string;
}

export function FocusModeButton({
  compact = false,
  contrastMode,
  className = '',
}: FocusModeButtonProps) {
  const { isFocusMode, toggleFocusMode } = useFocusMode();

  const isForcedDark = contrastMode === 'white-on-black';
  const isForcedLight = contrastMode === 'black-on-white';

  const toneCls = isFocusMode
    ? 'border-[#8F1D22] bg-[#8F1D22] text-[#FDFBF7] hover:bg-[#741519] dark:border-[#DF6C70] dark:bg-[#DF6C70] dark:text-[#161513]'
    : isForcedDark
      ? 'border-white/16 bg-white/[0.05] text-zinc-100 hover:bg-white/[0.12]'
      : isForcedLight
        ? 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
        : 'border-[#1F1B16]/16 bg-[#FDFBF7] text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:hover:bg-[#262421]';

  return (
    <button
      type="button"
      onClick={toggleFocusMode}
      aria-pressed={isFocusMode}
      aria-label={isFocusMode ? 'Выйти из режима концентрации' : 'Включить режим концентрации'}
      title={
        isFocusMode
          ? 'Выйти из режима концентрации (Esc или Alt+F)'
          : 'Режим концентрации — чистый экран, только задание (Alt+F)'
      }
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] border px-2.5 text-xs font-medium transition-colors cursor-pointer shrink-0 select-none ${toneCls} ${className}`}
    >
      {isFocusMode ? (
        <Minimize2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      ) : (
        <Focus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      )}
      {!compact && (
        <span className="hidden sm:inline whitespace-nowrap">
          {isFocusMode ? 'Выйти' : 'Концентрация'}
        </span>
      )}
    </button>
  );
}

/**
 * Minimal translucent floating control bar rendered ONLY while Focus Mode is active on
 * exam/task screens (carries minimal Part/Task switcher + timer + Exit button).
 */
export function FocusFloatingPill({
  children,
  contrastMode,
}: {
  children?: ReactNode;
  contrastMode?: 'black-on-white' | 'white-on-black';
}) {
  const { isFocusMode, exitFocusMode, registerCustomExitPill } = useFocusMode();

  useEffect(() => {
    if (!isFocusMode) return;
    return registerCustomExitPill();
  }, [isFocusMode, registerCustomExitPill]);

  if (!isFocusMode) return null;

  const isForcedDark = contrastMode === 'white-on-black';
  const isForcedLight = contrastMode === 'black-on-white';

  const pillCls = isForcedDark
    ? 'border-white/18 bg-[#1D1F23]/92 text-zinc-100'
    : isForcedLight
      ? 'border-slate-300 bg-white/94 text-slate-900'
      : 'border-[#1F1B16]/18 bg-[#FDFBF7]/92 text-[#1F1B16] dark:border-[#EFE9DE]/18 dark:bg-[#1C1A18]/92 dark:text-[#EFE9DE]';

  const exitBtnCls = isForcedDark
    ? 'bg-[#EFE9DE] text-[#161513] hover:bg-white'
    : isForcedLight
      ? 'bg-[#1F1B16] text-[#FDFBF7] hover:bg-[#342D25]'
      : 'bg-[#1F1B16] text-[#FDFBF7] hover:bg-[#342D25] dark:bg-[#EFE9DE] dark:text-[#161513] dark:hover:bg-white';

  return (
    <div
      className={`no-print fixed bottom-3 right-3 z-50 flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs shadow-lg backdrop-blur-md opacity-85 hover:opacity-100 transition-opacity max-w-[calc(100vw-24px)] overflow-x-auto ${pillCls}`}
    >
      {children}
      <button
        type="button"
        onClick={exitFocusMode}
        title="Выйти из режима концентрации (Esc или Alt+F)"
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${exitBtnCls}`}
      >
        <Minimize2 className="h-3 w-3" strokeWidth={1.8} />
        <span>Выйти</span>
      </button>
    </div>
  );
}
