import { useEffect, useRef, useState } from 'react';

/**
 * Показывает системное предупреждение браузера (beforeunload) при попытке закрыть
 * или обновить вкладку во время активного теста.
 */
export function useBeforeUnload(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [active]);
}

/**
 * Возвращает текущее время Date.now(), мгновенно синхронизируясь при возврате
 * вкладки из фона или выходе компьютера из спящего режима.
 */
export function useNowTick(active: boolean, intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    setNow(Date.now());

    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);

    const handleWakeUp = () => {
      if (document.visibilityState !== 'hidden') {
        setNow(Date.now());
      }
    };

    document.addEventListener('visibilitychange', handleWakeUp);
    window.addEventListener('focus', handleWakeUp);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleWakeUp);
      window.removeEventListener('focus', handleWakeUp);
    };
  }, [active, intervalMs]);

  return now;
}

/**
 * Показывает краткий индикатор "Сохранено" при каждом изменении ответов/эссе.
 */
export function useSavedIndicator(signature: string, enabled = true): {
  justSaved: boolean;
  savedTime: string | null;
} {
  const isFirstRender = useRef(true);
  const [justSaved, setJustSaved] = useState(false);
  const [savedTime, setSavedTime] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const stamp = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setSavedTime(stamp);
    setJustSaved(true);
    const timeoutId = window.setTimeout(() => setJustSaved(false), 2200);
    return () => window.clearTimeout(timeoutId);
  }, [signature, enabled]);

  return { justSaved, savedTime };
}

export interface ActivityMetrics {
  tabSwitches: number;
  pasteCount: number;
  pastedChars: number;
}

/**
 * Фиксирует переключения вкладки/потерю фокуса и вставки текста в редактор эссе
 * во время прохождения Mock или Examination (без блокировки интерфейса).
 */
export function useActivityTracker(
  active: boolean,
  initial?: Partial<ActivityMetrics>,
): {
  metrics: ActivityMetrics;
  recordPaste: (pastedText: string) => void;
  resetMetrics: () => void;
} {
  const [metrics, setMetrics] = useState<ActivityMetrics>({
    tabSwitches: initial?.tabSwitches ?? 0,
    pasteCount: initial?.pasteCount ?? 0,
    pastedChars: initial?.pastedChars ?? 0,
  });

  const lastHiddenStampRef = useRef(0);

  useEffect(() => {
    if (!active) return;

    const bumpSwitch = () => {
      const now = Date.now();
      // Deduplicate visibilitychange + blur firing together
      if (now - lastHiddenStampRef.current < 800) return;
      lastHiddenStampRef.current = now;
      setMetrics((prev) => ({
        ...prev,
        tabSwitches: prev.tabSwitches + 1,
      }));
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        bumpSwitch();
      }
    };

    const onBlur = () => {
      bumpSwitch();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
    };
  }, [active]);

  const recordPaste = (pastedText: string) => {
    if (!active) return;
    const len = pastedText.trim().length;
    if (len === 0) return;
    setMetrics((prev) => ({
      ...prev,
      pasteCount: prev.pasteCount + 1,
      pastedChars: prev.pastedChars + len,
    }));
  };

  const resetMetrics = () => {
    setMetrics({ tabSwitches: 0, pasteCount: 0, pastedChars: 0 });
  };

  return { metrics, recordPaste, resetMetrics };
}

