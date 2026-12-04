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
