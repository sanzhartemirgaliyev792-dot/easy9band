import { useEffect, useRef, useState } from 'react';
import { Download, Mic, Square, Trash2 } from 'lucide-react';
import { AppButton } from './ui/DesignSystem';

function formatRecTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SpeakingRecorder({ topicLabel }: { topicLabel: string }) {
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const stopStream = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopStream();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Ваш браузер не поддерживает запись голоса.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stopStream();
        setRecording(false);
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          setAudioUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
        }
      };

      recorder.start();
      setElapsedSec(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
    } catch {
      stopStream();
      setRecording(false);
      setError('Не удалось получить доступ к микрофону. Проверьте разрешения браузера.');
    }
  };

  const stopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      stopStream();
      setRecording(false);
    }
  };

  const clearRecording = () => {
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setElapsedSec(0);
    setError(null);
  };

  return (
    <div className="rounded-xl border border-[#161616]/10 bg-[#FCFBF8] dark:border-[#F4F1EC]/10 dark:bg-[#151517] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Mic
              className={`h-4 w-4 ${
                recording ? 'text-[#B83B5E] dark:text-[#E47A96]' : 'text-[#5A5751] dark:text-[#A39E93]'
              }`}
              strokeWidth={1.5}
            />
            <span className="text-sm font-medium text-[#161616] dark:text-[#F4F1EC]">
              Запись ответа на микрофон
            </span>
            {recording && (
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-medium text-[#B83B5E] dark:text-[#E47A96]">
                <span className="h-2 w-2 rounded-full bg-[#B83B5E] dark:bg-[#E47A96]" />
                {formatRecTime(elapsedSec)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#5A5751] dark:text-[#A39E93]">
            Запишите свой монолог и переслушайте его локально — аудио не отправляется на сервер.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!recording ? (
            <AppButton variant="secondary" size="sm" onClick={() => void startRecording()}>
              <Mic className="h-3.5 w-3.5 text-[#B83B5E] dark:text-[#E47A96]" strokeWidth={1.5} />
              <span>{audioUrl ? 'Записать заново' : 'Начать запись'}</span>
            </AppButton>
          ) : (
            <AppButton variant="danger" size="sm" onClick={stopRecording}>
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Остановить</span>
            </AppButton>
          )}
        </div>
      </div>

      {error && (
        <p className="text-xs text-[#B83B5E] dark:text-[#E47A96]" role="alert">
          {error}
        </p>
      )}

      {audioUrl && !recording && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <audio controls src={audioUrl} className="h-9 flex-1 min-w-[220px]" />
          <a
            href={audioUrl}
            download={`easy9band-speaking-${topicLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'answer'}.webm`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#161616]/15 px-3 text-xs font-medium text-[#161616] hover:bg-[#161616]/[0.04] dark:border-[#F4F1EC]/16 dark:text-[#F4F1EC] dark:hover:bg-[#F4F1EC]/[0.06] transition-colors"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Скачать</span>
          </a>
          <button
            type="button"
            onClick={clearRecording}
            aria-label="Удалить запись"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-[#5A5751] hover:border-[#161616]/12 hover:text-[#161616] dark:text-[#A39E93] dark:hover:border-[#F4F1EC]/14 dark:hover:text-[#F4F1EC] transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
}
