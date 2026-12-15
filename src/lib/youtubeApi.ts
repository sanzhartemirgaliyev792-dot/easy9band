export interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}

export interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { target: YTPlayer; data: number }) => void;
        onError?: (event: { target: YTPlayer; data: number }) => void;
      };
    },
  ) => YTPlayer;
  PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YT_SCRIPT_SRC = 'https://www.youtube.com/iframe_api';
let apiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube API доступен только в браузере.'));
  }

  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (apiPromise) {
    return apiPromise;
  }

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    let settled = false;
    const prevReady = window.onYouTubeIframeAPIReady;

    const cleanupTimers = (timeoutId: number, pollId: number) => {
      window.clearTimeout(timeoutId);
      window.clearInterval(pollId);
    };

    const finishSuccess = (yt: YTNamespace, timeoutId: number, pollId: number) => {
      if (settled) return;
      settled = true;
      cleanupTimers(timeoutId, pollId);
      resolve(yt);
    };

    const finishError = (message: string, timeoutId: number, pollId: number) => {
      if (settled) return;
      settled = true;
      cleanupTimers(timeoutId, pollId);
      apiPromise = null;
      const stale = document.querySelector<HTMLScriptElement>(`script[src="${YT_SCRIPT_SRC}"]`);
      if (stale) stale.remove();
      reject(new Error(message));
    };

    const timeoutId = window.setTimeout(() => {
      finishError('Не удалось загрузить YouTube IFrame API (превышено время ожидания).', timeoutId, pollId);
    }, 12000);

    const pollId = window.setInterval(() => {
      if (window.YT?.Player) {
        finishSuccess(window.YT, timeoutId, pollId);
      }
    }, 150);

    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') {
        try {
          prevReady();
        } catch {
          // ignore previous handler errors
        }
      }
      if (window.YT?.Player) {
        finishSuccess(window.YT, timeoutId, pollId);
      } else {
        finishError('YouTube IFrame API загрузился некорректно.', timeoutId, pollId);
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${YT_SCRIPT_SRC}"]`);
    if (existingScript) {
      // Remove potentially stalled tag on retry if YT didn't populate yet
      if (!window.YT) {
        existingScript.remove();
      } else {
        return;
      }
    }

    const script = document.createElement('script');
    script.src = YT_SCRIPT_SRC;
    script.async = true;
    script.onerror = () => {
      finishError('Не удалось подключиться к YouTube IFrame API. Проверьте сеть или блокировщик.', timeoutId, pollId);
    };
    document.head.appendChild(script);
  });

  return apiPromise;
}
