import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Minimize2 } from 'lucide-react';

interface FocusModeContextValue {
  isFocusMode: boolean;
  enterFocusMode: () => void;
  exitFocusMode: () => void;
  toggleFocusMode: () => void;
  registerCustomExitPill: () => () => void;
}

const FocusModeContext = createContext<FocusModeContextValue | null>(null);

export function FocusModeProvider({ children }: { children: ReactNode }) {
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [customPillCount, setCustomPillCount] = useState(0);
  const enteredNativeFsRef = useRef(false);

  const enterFocusMode = useCallback(() => {
    setIsFocusMode(true);
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && typeof el.requestFullscreen === 'function') {
        const p = el.requestFullscreen();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            enteredNativeFsRef.current = true;
          }).catch(() => {
            // Gracefully ignore when browser/iOS Safari restricts Fullscreen API
          });
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const exitFocusMode = useCallback(() => {
    setIsFocusMode(false);
    enteredNativeFsRef.current = false;
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        void document.exitFullscreen().catch(() => {
          // ignore
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleFocusMode = useCallback(() => {
    if (isFocusMode) exitFocusMode();
    else enterFocusMode();
  }, [isFocusMode, enterFocusMode, exitFocusMode]);

  const registerCustomExitPill = useCallback(() => {
    setCustomPillCount((c) => c + 1);
    return () => setCustomPillCount((c) => Math.max(0, c - 1));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('focus-mode', isFocusMode);
    return () => {
      document.documentElement.classList.remove('focus-mode');
    };
  }, [isFocusMode]);

  // Sync when user exits browser native fullscreen via Esc
  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && enteredNativeFsRef.current) {
        enteredNativeFsRef.current = false;
        setIsFocusMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Global keyboard shortcuts: Alt+F toggles Focus Mode; Esc exits when no modal dialog is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.code === 'KeyF') {
        e.preventDefault();
        toggleFocusMode();
        return;
      }
      if (e.key === 'Escape' && isFocusMode) {
        const hasOpenDialog = Boolean(document.querySelector('[role="dialog"]'));
        if (!hasOpenDialog) {
          exitFocusMode();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFocusMode, toggleFocusMode, exitFocusMode]);

  const value = useMemo(
    () => ({
      isFocusMode,
      enterFocusMode,
      exitFocusMode,
      toggleFocusMode,
      registerCustomExitPill,
    }),
    [isFocusMode, enterFocusMode, exitFocusMode, toggleFocusMode, registerCustomExitPill],
  );

  return (
    <FocusModeContext.Provider value={value}>
      {children}
      {/* Default floating exit button whenever Focus Mode is active and no screen-specific pill is mounted */}
      {isFocusMode && customPillCount === 0 && (
        <div className="no-print fixed bottom-3 right-3 z-50">
          <button
            type="button"
            onClick={exitFocusMode}
            title="Выйти из режима концентрации (Esc или Alt+F)"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1F1B16]/20 bg-[#FDFBF7]/90 px-3.5 py-2 text-xs font-medium text-[#1F1B16] shadow-lg backdrop-blur-md opacity-85 hover:opacity-100 hover:bg-[#FDFBF7] dark:border-[#EFE9DE]/20 dark:bg-[#1C1A18]/90 dark:text-[#EFE9DE] dark:hover:bg-[#1C1A18] transition-all cursor-pointer"
          >
            <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Выйти из фокуса</span>
          </button>
        </div>
      )}
    </FocusModeContext.Provider>
  );
}

export function useFocusMode(): FocusModeContextValue {
  const ctx = useContext(FocusModeContext);
  if (!ctx) {
    return {
      isFocusMode: false,
      enterFocusMode: () => {},
      exitFocusMode: () => {},
      toggleFocusMode: () => {},
      registerCustomExitPill: () => () => {},
    };
  }
  return ctx;
}
