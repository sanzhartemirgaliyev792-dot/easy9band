import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { loadYouTubeIframeApi, type YTPlayer } from '../lib/youtubeApi';
import { ThemeToggleButton } from './ThemeToggleButton';

export type ContrastMode = 'black-on-white' | 'white-on-black';

interface ListeningAudioBarProps {
  videoId?: string;
  audioSrc?: string;
  sectionTitle: string;
  sectionContext: string;
  contrastMode: ContrastMode;
  onToggleContrast: () => void;
  resetSignal: number;
  disabled?: boolean;
  allowSeek?: boolean;
  /**
   * Экзаменационный режим IELTS: запись звучит один раз — без паузы, без повторного
   * прослушивания и без перемотки. Если воспроизведение остановилось само (сеть, система),
   * его можно продолжить, а при наличии examAudioStartedAt позиция синхронизируется с
   * реальным временем экзамена.
   */
  strictPlayback?: boolean;
  /** Момент (ms epoch) первого запуска записи в экзамене — для синхронизации после перезагрузки */
  examAudioStartedAt?: number | null;
  /** Вызывается один раз при первом успешном запуске записи */
  onPlaybackStart?: (startedAtMs: number) => void;
  /** Опциональный колбэк ориентировочной части (0..3) по прогрессу аудио */
  onEstimatedPartChange?: (partIdx: number) => void;
  /** Синхронизация прогресса аудио со sticky-шапкой экзамена */
  onProgressChange?: (info: { currentTime: number; duration: number; isPlaying: boolean }) => void;
  /** Компактный режим концентрации — не размонтирует плеер, скрывает визуальную обвязку */
  minimal?: boolean;
}

interface PlayerErrorState {
  code: number | null;
  message: string;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function mapYouTubeError(code: number): PlayerErrorState {
  if (code === 101 || code === 150) {
    return {
      code,
      message:
        'Владелец видео запретил встраивание (ошибка YouTube 101/150). Укажите другое видео с разрешённым встраиванием или откройте аудио напрямую на YouTube.',
    };
  }
  if (code === 100) {
    return {
      code,
      message: 'Видео не найдено или доступ к нему ограничен (ошибка YouTube 100).',
    };
  }
  if (code === 2) {
    return {
      code,
      message: 'Некорректный идентификатор видео YouTube (ошибка 2).',
    };
  }
  if (code === 5) {
    return {
      code,
      message: 'Ошибка HTML5-плеера YouTube при воспроизведении (ошибка 5).',
    };
  }
  return {
    code,
    message: `Не удалось воспроизвести аудио через YouTube (код ${code}).`,
  };
}

export function ListeningAudioBar({
  videoId = '',
  audioSrc,
  sectionTitle,
  sectionContext,
  contrastMode,
  onToggleContrast,
  resetSignal,
  disabled = false,
  allowSeek = false,
  strictPlayback = false,
  examAudioStartedAt = null,
  onPlaybackStart,
  onEstimatedPartChange,
  onProgressChange,
  minimal = false,
}: ListeningAudioBarProps) {
  const isNativeAudio = Boolean(audioSrc);
  const isStrict = strictPlayback && !allowSeek;
  // On iOS/iPadOS Safari, HTMLMediaElement.volume is read-only (controlled only by hardware buttons)
  const isIosDevice =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(85);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState<PlayerErrorState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const isDark = contrastMode === 'white-on-black';

  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const lastNotifiedPartRef = useRef<number | null>(null);
  const onEstimatedPartChangeRef = useRef(onEstimatedPartChange);
  onEstimatedPartChangeRef.current = onEstimatedPartChange;

  // Native <audio> setup when audioSrc is provided
  useEffect(() => {
    if (!isNativeAudio || !audioSrc) return;
    lastNotifiedPartRef.current = null;
    setIsReady(false);
    setIsPlaying(false);
    setIsBuffering(false);
    setHasStarted(false);
    setHasEnded(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);

    const el = audioRef.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
    el.volume = volumeRef.current / 100;
    el.muted = isMutedRef.current;
    el.load();

    // iOS/Safari fallback: preload="metadata" may wait for a user gesture before firing loadedmetadata
    const readyFallback = window.setTimeout(() => {
      setIsReady(true);
    }, 3500);
    return () => window.clearTimeout(readyFallback);
  }, [isNativeAudio, audioSrc, reloadKey]);

  // Initialize YouTube IFrame Player only when audioSrc is NOT used
  useEffect(() => {
    if (isNativeAudio || !videoId) return;
    lastNotifiedPartRef.current = null;
    let active = true;
    let readyReached = false;
    setIsReady(false);
    setIsPlaying(false);
    setIsBuffering(false);
    setHasStarted(false);
    setHasEnded(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);

    const readyFallbackTimer = window.setTimeout(() => {
      if (!active || readyReached) return;
      setError({
        code: null,
        message:
          'Плеер YouTube не ответил вовремя. Нажмите «Повторить» или откройте запись напрямую на YouTube.',
      });
    }, 15000);

    const mountPlayer = async () => {
      try {
        const YT = await loadYouTubeIframeApi();
        if (!active || !hostRef.current) return;

        hostRef.current.innerHTML = '';
        const target = document.createElement('div');
        hostRef.current.appendChild(target);

        const player = new YT.Player(target, {
          width: 320,
          height: 180,
          videoId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (!active) return;
              readyReached = true;
              window.clearTimeout(readyFallbackTimer);
              const p = event.target;
              playerRef.current = p;
              p.setVolume(volumeRef.current);
              if (isMutedRef.current) p.mute();
              else p.unMute();
              const d = p.getDuration();
              if (Number.isFinite(d) && d > 0) setDuration(d);
              setIsReady(true);
            },
            onStateChange: (event) => {
              if (!active) return;
              const state = event.data;
              const States = YT.PlayerState;
              if (state === States.PLAYING) {
                setIsPlaying(true);
                setIsBuffering(false);
                setHasStarted(true);
                setHasEnded(false);
                const d = event.target.getDuration();
                if (Number.isFinite(d) && d > 0) setDuration(d);
              } else if (state === States.PAUSED) {
                setIsPlaying(false);
                setIsBuffering(false);
              } else if (state === States.BUFFERING) {
                setIsBuffering(true);
              } else if (state === States.ENDED) {
                setIsPlaying(false);
                setIsBuffering(false);
                setHasEnded(true);
                const d = event.target.getDuration();
                if (Number.isFinite(d) && d > 0) {
                  setDuration(d);
                  setCurrentTime(d);
                }
              }
            },
            onError: (event) => {
              if (!active) return;
              readyReached = true;
              window.clearTimeout(readyFallbackTimer);
              setIsPlaying(false);
              setIsBuffering(false);
              setError(mapYouTubeError(event.data));
            },
          },
        });

        playerRef.current = player;
      } catch (err) {
        if (!active) return;
        readyReached = true;
        window.clearTimeout(readyFallbackTimer);
        const message = err instanceof Error ? err.message : 'Не удалось инициализировать аудиоплеер YouTube.';
        setError({ code: null, message });
      }
    };

    void mountPlayer();

    return () => {
      active = false;
      window.clearTimeout(readyFallbackTimer);
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore destroy errors
      }
      playerRef.current = null;
    };
  }, [isNativeAudio, videoId, reloadKey]);

  // Poll YouTube current time & duration while playing
  useEffect(() => {
    if (isNativeAudio || (!isPlaying && !isBuffering)) return;
    const interval = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        const t = p.getCurrentTime();
        const d = p.getDuration();
        if (Number.isFinite(t) && t >= 0) setCurrentTime(t);
        if (Number.isFinite(d) && d > 0) setDuration(d);
      } catch {
        // ignore polling errors
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [isNativeAudio, isPlaying, isBuffering]);

  // Stop audio when test is reset
  useEffect(() => {
    if (resetSignal === 0) return;
    lastNotifiedPartRef.current = null;
    if (isNativeAudio) {
      const el = audioRef.current;
      if (el) {
        el.pause();
        el.currentTime = 0;
      }
    } else {
      try {
        playerRef.current?.stopVideo();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
    setIsBuffering(false);
    setHasStarted(false);
    setHasEnded(false);
    setCurrentTime(0);
  }, [resetSignal, isNativeAudio]);

  // Pause audio when disabled / submitted
  useEffect(() => {
    if (!disabled) return;
    if (isNativeAudio) {
      audioRef.current?.pause();
    } else {
      try {
        playerRef.current?.pauseVideo();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
  }, [disabled, isNativeAudio]);

  const handlePlayPause = async () => {
    if (!isReady || error || disabled) return;
    // Строгий режим: пауза и повторное прослушивание запрещены (формат IELTS)
    if (isStrict && (isPlaying || hasEnded)) return;

    if (isNativeAudio) {
      const el = audioRef.current;
      if (!el) return;
      try {
        if (isPlaying) {
          el.pause();
        } else {
          if (hasEnded) {
            el.currentTime = 0;
            setHasEnded(false);
          }
          if (isStrict && examAudioStartedAt) {
            // Синхронизация с реальным временем экзамена (после перезагрузки страницы или сбоя, включая iOS/Safari с readyState === 0)
            const syncToElapsed = (): boolean => {
              const elapsedSec = (Date.now() - examAudioStartedAt) / 1000;
              const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration;
              if (total > 0 && elapsedSec >= total - 0.5) {
                el.pause();
                setIsPlaying(false);
                setHasEnded(true);
                setCurrentTime(total);
                return false;
              }
              if (elapsedSec > 0) {
                try {
                  el.currentTime = elapsedSec;
                } catch {
                  // ignore seek error
                }
              }
              return true;
            };

            if (el.readyState < 1) {
              await el.play();
              if (el.readyState < 1) {
                await new Promise<void>((resolve) => {
                  const done = () => {
                    el.removeEventListener('loadedmetadata', done);
                    el.removeEventListener('canplay', done);
                    resolve();
                  };
                  el.addEventListener('loadedmetadata', done, { once: true });
                  el.addEventListener('canplay', done, { once: true });
                  window.setTimeout(done, 4000);
                });
              }
              syncToElapsed();
              return;
            }
            if (!syncToElapsed()) return;
          }
          await el.play();
          if (!examAudioStartedAt && !hasStarted) onPlaybackStart?.(Date.now());
        }
      } catch {
        setError({ code: null, message: 'Не удалось запустить воспроизведение аудиозаписи.' });
      }
      return;
    }

    const p = playerRef.current;
    if (!p) return;
    try {
      if (isPlaying) {
        p.pauseVideo();
      } else {
        p.playVideo();
        if (!examAudioStartedAt && !hasStarted) onPlaybackStart?.(Date.now());
      }
    } catch {
      setError({ code: null, message: 'Не удалось запустить воспроизведение аудио.' });
    }
  };

  const strictLocked = isStrict && (isPlaying || hasEnded);

  const handleVolumeChange = (nextVolume: number) => {
    const clamped = Math.max(0, Math.min(100, nextVolume));
    setVolume(clamped);

    if (isNativeAudio) {
      const el = audioRef.current;
      if (!el) return;
      el.volume = clamped / 100;
      if (clamped === 0) {
        el.muted = true;
        setIsMuted(true);
      } else if (isMuted) {
        el.muted = false;
        setIsMuted(false);
      }
      return;
    }

    const p = playerRef.current;
    if (!p) return;
    try {
      p.setVolume(clamped);
      if (clamped === 0) {
        p.mute();
        setIsMuted(true);
      } else if (isMuted) {
        p.unMute();
        setIsMuted(false);
      }
    } catch {
      // ignore
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (isNativeAudio) {
      const el = audioRef.current;
      if (!el) return;
      el.muted = nextMuted;
      if (!nextMuted && volume === 0) {
        setVolume(50);
        el.volume = 0.5;
      }
      return;
    }

    const p = playerRef.current;
    if (!p) return;
    try {
      if (nextMuted) {
        p.mute();
      } else {
        p.unMute();
        if (volume === 0) {
          setVolume(50);
          p.setVolume(50);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleSeekTo = (nextTimeSeconds: number) => {
    if (!allowSeek || !isReady || error || disabled) return;
    const maxDuration = duration > 0 ? duration : Math.max(nextTimeSeconds, currentTime);
    const clamped = Math.max(0, Math.min(maxDuration, nextTimeSeconds));
    setCurrentTime(clamped);
    if (hasEnded && duration > 0 && clamped < duration - 0.5) {
      setHasEnded(false);
    }

    if (isNativeAudio) {
      const el = audioRef.current;
      if (!el) return;
      try {
        el.currentTime = clamped;
      } catch {
        // ignore seek errors
      }
      return;
    }

    const p = playerRef.current;
    if (!p) return;
    try {
      p.seekTo(clamped, true);
    } catch {
      // ignore seek errors
    }
  };

  const handleSeekBy = (deltaSeconds: number) => {
    handleSeekTo(currentTime + deltaSeconds);
  };

  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  // Approximate IELTS Listening part splits (Part 1: 0–22%, Part 2: 22–48%, Part 3: 48–74%, Part 4: 74–100%)
  const estimatedPartIdx =
    duration > 60 && (isPlaying || hasStarted)
      ? progressPercent < 22
        ? 0
        : progressPercent < 48
          ? 1
          : progressPercent < 74
            ? 2
            : 3
      : null;

  useEffect(() => {
    if (estimatedPartIdx !== null && estimatedPartIdx !== lastNotifiedPartRef.current) {
      lastNotifiedPartRef.current = estimatedPartIdx;
      onEstimatedPartChangeRef.current?.(estimatedPartIdx);
    }
  }, [estimatedPartIdx]);

  const onProgressRef = useRef(onProgressChange);
  onProgressRef.current = onProgressChange;
  useEffect(() => {
    onProgressRef.current?.({ currentTime, duration, isPlaying });
  }, [currentTime, duration, isPlaying]);

  const statusText = error
    ? 'Ошибка аудио'
    : !isReady
      ? 'Загрузка аудио…'
      : isBuffering
        ? 'Буферизация…'
        : isPlaying
          ? 'Воспроизведение'
          : hasEnded
            ? 'Запись завершена'
            : hasStarted
              ? 'Пауза'
              : 'Готово к запуску';

  const containerClass = isDark
    ? 'border-[#EFE9DE]/12 bg-[#1C1A18] text-[#EFE9DE] rounded-[10px]'
    : 'border-[#1F1B16]/12 bg-[#FDFBF7] text-[#1F1B16] rounded-[10px]';

  const subtleTextClass = isDark ? 'text-[#ADA69B]' : 'text-[#584F45]';
  const trackBgClass = isDark ? 'bg-[#EFE9DE]/14' : 'bg-[#EFE9DF]';
  const controlBtnClass = isDark
    ? 'border-[#EFE9DE]/16 bg-[#1C1A18] text-[#EFE9DE] hover:border-[#EFE9DE]/40 hover:bg-[#262421]'
    : 'border-[#1F1B16]/16 bg-[#FDFBF7] text-[#1F1B16] hover:border-[#1F1B16] hover:bg-[#EFE9DF]';

  return (
    <section
      aria-label="IELTS Audio Player"
      className={
        minimal
          ? 'relative'
          : `border p-4 sm:p-5 transition-colors ${containerClass}`
      }
    >
      {isNativeAudio && audioSrc ? (
        <audio
          ref={audioRef}
          src={audioSrc}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
            setIsReady(true);
            setIsBuffering(false);
          }}
          onCanPlay={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
            setIsReady(true);
            setIsBuffering(false);
          }}
          onDurationChange={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onPlay={() => {
            setIsPlaying(true);
            setIsBuffering(false);
            setHasStarted(true);
            setHasEnded(false);
          }}
          onPause={() => {
            setIsPlaying(false);
            setIsBuffering(false);
          }}
          onWaiting={() => {
            setIsBuffering(true);
          }}
          onPlaying={() => {
            setIsBuffering(false);
          }}
          onEnded={(e) => {
            setIsPlaying(false);
            setIsBuffering(false);
            setHasEnded(true);
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDuration(d);
              setCurrentTime(d);
            }
          }}
          onError={() => {
            setIsPlaying(false);
            setIsBuffering(false);
            setError({
              code: null,
              message:
                'Не удалось загрузить аудиодорожку IELTS. Проверьте подключение к интернету и нажмите «Повторить».',
            });
          }}
        />
      ) : (
        <div
          ref={hostRef}
          aria-hidden="true"
          className="pointer-events-none fixed -left-[9999px] top-0 h-[180px] w-[320px] opacity-0 overflow-hidden"
        />
      )}

      {minimal ? (
        <>
          {/* Ultra-thin edge progress indicator in Focus Mode */}
          {duration > 0 && (
            <div className="fixed top-0 left-0 right-0 z-40 h-[3px] bg-black/10 dark:bg-white/10 pointer-events-none">
              <div
                className="h-full bg-[#8F1D22] dark:bg-[#DF6C70] transition-[width] duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}
          {/* Show compact Play / Resume / Error control whenever audio is paused/not started or errored */}
          {((!isPlaying && !hasEnded) || Boolean(error)) && !disabled && (
            <div className={`mb-3 flex flex-wrap items-center justify-between gap-2 border px-3.5 py-2 text-xs ${containerClass}`}>
              <span className={subtleTextClass}>
                {error ? error.message : `${sectionTitle} · ${statusText}`}
              </span>
              <div className="flex items-center gap-2">
                {error ? (
                  <button
                    type="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${controlBtnClass}`}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Повторить
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handlePlayPause()}
                    disabled={!isReady || disabled || strictLocked}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1F1B16] px-3 py-1.5 text-xs font-medium text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513] disabled:opacity-50 cursor-pointer"
                  >
                    {!isReady ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current" />
                    )}
                    <span>{hasStarted ? 'Продолжить' : 'Начать аудио'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
      <div className="flex flex-col gap-4">
        {/* Top Row: Section heading + Contrast toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border ${
                isDark ? 'border-[#ECEEEF]/14 bg-[#141518] text-[#ECEEEF]' : 'border-[#17181B]/12 bg-[#F2F3F5] text-[#17181B]'
              }`}
            >
              <Headphones className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base sm:text-lg font-semibold tracking-tight">{sectionTitle}</h2>
                <span aria-hidden="true" className={subtleTextClass}>
                  ·
                </span>
                <span className={`text-xs ${subtleTextClass}`}>{statusText}</span>
              </div>
              <p className={`mt-0.5 text-xs sm:text-sm truncate ${subtleTextClass}`}>{sectionContext}</p>
            </div>
          </div>

          <ThemeToggleButton theme={isDark ? 'dark' : 'light'} onToggle={onToggleContrast} />
        </div>

        {/* Bottom Row: Start/Play button · Read-only Progress Indicator · Volume */}
        <div
          className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-[3px] border px-4 py-3 ${
            isDark ? 'border-[#ECEEEF]/10 bg-[#141518]' : 'border-[#17181B]/10 bg-[#F2F3F5]'
          }`}
        >
          <button
            type="button"
            onClick={() => void handlePlayPause()}
            disabled={!isReady || Boolean(error) || disabled || strictLocked}
            aria-disabled={strictLocked || undefined}
            className="apple-press studio-btn-shadow font-display inline-flex min-h-[40px] min-w-[144px] items-center justify-center gap-2 rounded-[3px] border border-[#17181B] bg-[#17181B] px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F2F3F5] hover:bg-[#2C2F36] dark:border-[#ECEEEF]/16 dark:bg-[#22242A] dark:text-[#ECEEEF] dark:hover:bg-[#ECEEEF] dark:hover:text-[#141518] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shrink-0 select-none"
          >
            {!isReady && !error ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Загрузка</span>
              </>
            ) : isPlaying && isStrict ? (
              <>
                <Headphones className="h-4 w-4" />
                <span>Идёт запись</span>
              </>
            ) : isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                <span>Пауза</span>
              </>
            ) : hasEnded && isStrict ? (
              <span>Запись завершена</span>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>{hasEnded ? 'Прослушать снова' : hasStarted ? 'Продолжить' : 'Начать аудио'}</span>
              </>
            )}
          </button>

          <div className="flex flex-1 items-center gap-3 min-w-0">
            {allowSeek ? (
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.floor(duration || 0))}
                step={1}
                disabled={!isReady || Boolean(error) || disabled || duration <= 0}
                value={Math.min(Math.floor(currentTime), Math.max(1, Math.floor(duration || 0)))}
                onChange={(e) => handleSeekTo(Number(e.target.value))}
                aria-label="Перемотка аудио (режим разработчика)"
                className="h-2 flex-1 accent-amber-500 cursor-pointer disabled:opacity-50"
              />
            ) : (
              <div
                role="progressbar"
                aria-label="Прогресс воспроизведения аудио"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(currentTime)}
                className={`relative h-[5px] rounded-full flex-1 overflow-hidden select-none pointer-events-none ${trackBgClass}`}
              >
                <div
                  className="h-full bg-[#8F1D22] dark:bg-[#DF6C70] transition-[width] duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
                {isNativeAudio &&
                  [22, 48, 74].map((mark) => (
                    <span
                      key={mark}
                      aria-hidden="true"
                      style={{ left: `${mark}%` }}
                      className="absolute top-0 bottom-0 w-[1.5px] bg-[#FDFBF7]/70 dark:bg-[#161513]/70"
                    />
                  ))}
              </div>
            )}

            <span className={`font-mono-tabular text-xs shrink-0 ${subtleTextClass}`}>
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          {!isIosDevice && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted || volume === 0 ? 'Включить звук' : 'Выключить звук'}
                className={`apple-press flex h-8 w-8 items-center justify-center rounded-[3px] border cursor-pointer ${controlBtnClass}`}
              >
                {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Громкость"
                className="w-24 accent-[#17181B] dark:accent-[#ECEEEF] cursor-pointer"
              />
            </div>
          )}
        </div>

        {isStrict && !hasStarted && !error && (
          <p className={`text-xs ${subtleTextClass}`}>
            Как на реальном экзамене: запись звучит один раз — без паузы, перемотки и повторного прослушивания.
            Заранее проверьте громкость.
          </p>
        )}

        {allowSeek && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs ${
              isDark
                ? 'border-amber-500/30 bg-amber-500/[0.07] text-amber-200'
                : 'border-amber-300 bg-amber-50/80 text-amber-950'
            }`}
          >
            <span className="font-semibold">Перемотка разработчика</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: '−2м', delta: -120 },
                { label: '−30с', delta: -30 },
                { label: '−10с', delta: -10 },
                { label: '+10с', delta: 10 },
                { label: '+30с', delta: 30 },
                { label: '+2м', delta: 120 },
              ].map((step) => (
                <button
                  key={step.label}
                  type="button"
                  disabled={!isReady || Boolean(error) || disabled}
                  onClick={() => handleSeekBy(step.delta)}
                  className={`rounded-md border px-2 py-1 font-mono-tabular font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                    isDark
                      ? 'border-amber-400/30 bg-black/30 text-amber-200 hover:bg-amber-500/20'
                      : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  {step.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
              isDark
                ? 'border-red-500/35 bg-red-500/10 text-red-200'
                : 'border-red-300 bg-red-50 text-red-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <div className="space-y-0.5">
                <p className="font-medium">{error.message}</p>
                <p className={isDark ? 'text-xs text-red-300/80' : 'text-xs text-red-700'}>
                  Перемотка вперёд и назад отключена в соответствии с форматом экзамена IELTS.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${controlBtnClass}`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                Повторить
              </button>
              {!isNativeAudio && videoId && (
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#17181B] dark:bg-[#ECEEEF] px-3 py-1.5 text-xs font-medium text-[#F2F3F5] dark:text-[#141518]"
                >
                  <span>Открыть на YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
      )}
    </section>
  );
}
