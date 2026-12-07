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
  videoId: string;
  sectionTitle: string;
  sectionContext: string;
  contrastMode: ContrastMode;
  onToggleContrast: () => void;
  resetSignal: number;
  disabled?: boolean;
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
  videoId,
  sectionTitle,
  sectionContext,
  contrastMode,
  onToggleContrast,
  resetSignal,
  disabled = false,
}: ListeningAudioBarProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);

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

  // Initialize YouTube IFrame Player
  useEffect(() => {
    if (!videoId) return;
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

        // Clear any previous iframe node cleanly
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
  }, [videoId, reloadKey]);

  // Poll current time & duration while playing (read-only progress indicator, no seeking)
  useEffect(() => {
    if (!isPlaying && !isBuffering) return;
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
  }, [isPlaying, isBuffering]);

  // Stop audio when test is reset or submitted
  useEffect(() => {
    if (resetSignal === 0) return;
    try {
      playerRef.current?.stopVideo();
    } catch {
      // ignore
    }
    setIsPlaying(false);
    setIsBuffering(false);
    setHasStarted(false);
    setHasEnded(false);
    setCurrentTime(0);
  }, [resetSignal]);

  useEffect(() => {
    if (!disabled) return;
    try {
      playerRef.current?.pauseVideo();
    } catch {
      // ignore
    }
    setIsPlaying(false);
  }, [disabled]);

  const handlePlayPause = () => {
    const p = playerRef.current;
    if (!p || !isReady || error || disabled) return;
    try {
      if (isPlaying) {
        p.pauseVideo();
      } else {
        p.playVideo();
      }
    } catch {
      setError({ code: null, message: 'Не удалось запустить воспроизведение аудио.' });
    }
  };

  const handleVolumeChange = (nextVolume: number) => {
    const clamped = Math.max(0, Math.min(100, nextVolume));
    setVolume(clamped);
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
    const p = playerRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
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

  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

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
    ? 'border-white/15 bg-[#111114] text-zinc-100'
    : 'border-neutral-300 bg-white text-black shadow-xs';

  const subtleTextClass = isDark ? 'text-zinc-400' : 'text-neutral-600';
  const trackBgClass = isDark ? 'bg-white/10' : 'bg-neutral-200';
  const controlBtnClass = isDark
    ? 'border-white/15 bg-white/[0.06] text-zinc-100 hover:bg-white/[0.12]'
    : 'border-neutral-300 bg-neutral-100 text-neutral-950 hover:bg-neutral-200';

  return (
    <section
      aria-label="IELTS Audio Player"
      className={`rounded-2xl border p-4 sm:p-5 transition-colors ${containerClass}`}
    >
      {/* Hidden YouTube IFrame container (non-zero size off-screen so browser permits audio playback) */}
      <div
        ref={hostRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-[180px] w-[320px] opacity-0 overflow-hidden"
      />

      <div className="flex flex-col gap-4">
        {/* Top Row: Section heading + Contrast toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                isDark ? 'border-white/12 bg-white/[0.04] text-blue-400' : 'border-neutral-200 bg-neutral-100 text-blue-600'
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
          className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-xl border px-3.5 py-3 ${
            isDark ? 'border-white/10 bg-[#09090B]/70' : 'border-neutral-200 bg-neutral-50'
          }`}
        >
          {/* Start / Play / Pause (no seek buttons) */}
          <button
            type="button"
            onClick={handlePlayPause}
            disabled={!isReady || Boolean(error) || disabled}
            className="inline-flex min-h-[40px] min-w-[126px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shrink-0"
          >
            {!isReady && !error ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Загрузка</span>
              </>
            ) : isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                <span>Пауза</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>{hasStarted ? 'Продолжить' : 'Начать аудио'}</span>
              </>
            )}
          </button>

          {/* Non-interactive Progress Bar + Time Readout */}
          <div className="flex flex-1 items-center gap-3 min-w-0">
            <div
              role="progressbar"
              aria-label="Прогресс воспроизведения аудио"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              className={`relative h-2 flex-1 overflow-hidden rounded-full select-none pointer-events-none ${trackBgClass}`}
            >
              <div
                className="h-full rounded-full bg-blue-600 transition-[width] duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <span className={`font-mono-tabular text-xs shrink-0 ${subtleTextClass}`}>
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted || volume === 0 ? 'Включить звук' : 'Выключить звук'}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${controlBtnClass}`}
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
              className="w-24 accent-blue-600 cursor-pointer"
            />
          </div>
        </div>

        {/* YouTube Error Banner (101 / 150 / network) */}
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
              <a
                href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
              >
                <span>Открыть на YouTube</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
