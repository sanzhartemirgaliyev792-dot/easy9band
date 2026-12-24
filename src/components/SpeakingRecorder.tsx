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
    <div className="studio-panel rounded-[4px] border border-[#17181B]/10 bg-white dark:border-[#ECEEEF]/[0.07] dark:bg-[#1D1F23] p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Mic
              className={`h-4 w-4 ${
                recording ? 'text-rose-500 dark:text-rose-400' : 'text-[#5C606A] dark:text-[#989CA6]'
              }`}
              strokeWidth={1.6}
            />
            <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#17181B] dark:text-[#ECEEEF]">
              Запись ответа на микрофон
            </span>
            {recording && (
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-rose-500 dark:text-rose-400">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                {formatRecTime(elapsedSec)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#5C606A] dark:text-[#989CA6]">
            Запишите свой монолог и переслушайте его локально — аудио не отправляется на сервер.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!recording ? (
            <AppButton variant="secondary" size="sm" onClick={() => void startRecording()}>
              <Mic className="h-3.5 w-3.5" strokeWidth={1.6} />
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
        <p className="text-xs text-rose-500 dark:text-rose-400" role="alert">
          {error}
        </p>
      )}

      {audioUrl && !recording && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <audio controls src={audioUrl} className="h-9 flex-1 min-w-[220px]" />
          <a
            href={audioUrl}
            download={`easy9band-speaking-${topicLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'answer'}.webm`}
            className="font-display inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[#17181B]/18 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#17181B] hover:bg-[#17181B]/[0.05] dark:border-[#ECEEEF]/16 dark:text-[#ECEEEF] dark:hover:bg-[#ECEEEF]/[0.06] transition-colors"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Скачать</span>
          </a>
          <button
            type="button"
            onClick={clearRecording}
            aria-label="Удалить запись"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-transparent text-[#5C606A] hover:border-[#17181B]/15 hover:text-[#17181B] dark:text-[#989CA6] dark:hover:border-[#ECEEEF]/15 dark:hover:text-[#ECEEEF] transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      )}
    </div>
  );
}
