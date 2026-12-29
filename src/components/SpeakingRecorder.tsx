import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  Gauge,
  Loader2,
  Lock,
  Mic,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { formatBandValue, recordAttempt } from '../lib/progress';
import {
  analyzeSpeakingMetrics,
  appendFinalTranscript,
  evaluateSpeakingResponse,
  getMinSecondsForPart,
  getMinWordsForPart,
  mergeInterimWithFinal,
  type SpeakingEvaluationResult,
  type SpeakingPartId,
} from '../lib/speakingEvaluator';
import { AppButton } from './ui/DesignSystem';

interface BrowserSpeechAlternative {
  transcript: string;
  confidence?: number;
}

interface BrowserSpeechResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechResult;
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function formatRecTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function pickBestAlternative(result: BrowserSpeechResult): BrowserSpeechAlternative | null {
  let best: BrowserSpeechAlternative | null = null;
  const len = typeof result.length === 'number' && result.length > 0 ? result.length : 1;
  for (let i = 0; i < len; i++) {
    const alt = result[i];
    if (!alt || !alt.transcript || !alt.transcript.trim()) continue;
    if (!best) {
      best = alt;
      continue;
    }
    const bestConf = typeof best.confidence === 'number' ? best.confidence : 0;
    const altConf = typeof alt.confidence === 'number' ? alt.confidence : 0;
    if (altConf > bestConf) {
      best = alt;
    }
  }
  return best;
}

export function SpeakingRecorder({
  topicLabel,
  part = 'part2',
}: {
  topicLabel: string;
  part?: SpeakingPartId;
}) {
  const [recording, setRecording] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedTotalSec, setRecordedTotalSec] = useState(0);
  const [recordedActiveSec, setRecordedActiveSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/webm');
  const [error, setError] = useState<string | null>(null);

  // Default to en-US: significantly more accurate for non-native / international accents in Web Speech API
  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);
  const [speechLang, setSpeechLang] = useState<'en-US' | 'en-GB'>('en-US');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // Locked, non-editable evaluation state (only populated AFTER speaking + clicking Evaluate)
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluationResult | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const recognitionSessionIdRef = useRef(0);
  const restartTimerRef = useRef<number | null>(null);
  const evalTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);
  const recordingActiveRef = useRef(false);
  const startingRef = useRef(false);
  const speechDisabledRef = useRef(false);
  const speechNetworkRetriesRef = useRef(0);
  const recordingStartedAtRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const confidenceSamplesRef = useRef<number[]>([]);
  const elapsedSecRef = useRef(0);
  const firstSpeechAtRef = useRef<number | null>(null);
  const lastSpeechAtRef = useRef<number | null>(null);

  const stopStream = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    recognitionSessionIdRef.current += 1;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      recordingActiveRef.current = false;
      if (evalTimerRef.current !== null) {
        window.clearTimeout(evalTimerRef.current);
        evalTimerRef.current = null;
      }
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.ondataavailable = null;
        if (mediaRecorderRef.current.state !== 'inactive') {
          try {
            mediaRecorderRef.current.stop();
          } catch {
            // ignore
          }
        }
        mediaRecorderRef.current = null;
      }
      stopStream();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const combinedTranscript = useMemo(() => {
    if (!interimTranscript.trim()) return finalTranscript.trim();
    return mergeInterimWithFinal(finalTranscript, interimTranscript);
  }, [finalTranscript, interimTranscript]);

  const livePreviewMetrics = useMemo(
    () =>
      analyzeSpeakingMetrics(
        combinedTranscript,
        recording ? elapsedSec : recordedTotalSec,
        recording ? undefined : recordedActiveSec,
      ),
    [combinedTranscript, recording, elapsedSec, recordedTotalSec, recordedActiveSec],
  );

  const startRecognitionSession = (lang: 'en-US' | 'en-GB') => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || !recordingActiveRef.current) return;

    // Increment session id so stale events from any prior instance are ignored
    const sessionId = ++recognitionSessionIdRef.current;
    const processedFinalIndices = new Set<number>();

    try {
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 3;

      rec.onresult = (event) => {
        if (sessionId !== recognitionSessionIdRef.current) return;
        let interim = '';
        let sawSpeech = false;

        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          if (!res) continue;

          if (res.isFinal) {
            if (processedFinalIndices.has(i)) continue;
            processedFinalIndices.add(i);
            const best = pickBestAlternative(res);
            if (best && best.transcript.trim()) {
              sawSpeech = true;
              finalTranscriptRef.current = appendFinalTranscript(
                finalTranscriptRef.current,
                best.transcript,
              );
              setFinalTranscript(finalTranscriptRef.current);
              if (typeof best.confidence === 'number' && best.confidence > 0 && best.confidence <= 1) {
                confidenceSamplesRef.current.push(best.confidence);
              }
            }
          } else {
            const piece = res[0]?.transcript ?? '';
            if (piece.trim()) {
              sawSpeech = true;
              interim = interim ? `${interim} ${piece.trim()}` : piece.trim();
            }
          }
        }

        if (sawSpeech) {
          const now = Date.now();
          if (firstSpeechAtRef.current === null) firstSpeechAtRef.current = now;
          lastSpeechAtRef.current = now;
        }

        interimTranscriptRef.current = interim;
        setInterimTranscript(interim);
      };

      rec.onerror = (ev) => {
        if (sessionId !== recognitionSessionIdRef.current) return;
        const fatalErrors = new Set([
          'not-allowed',
          'service-not-allowed',
          'audio-capture',
          'language-not-supported',
        ]);
        if (ev.error && fatalErrors.has(ev.error)) {
          speechDisabledRef.current = true;
          setSpeechNotice('Расшифровка речи отключена браузером — аудио продолжает записываться.');
        } else if (ev.error === 'network') {
          speechNetworkRetriesRef.current += 1;
          if (speechNetworkRetriesRef.current >= 2) {
            speechDisabledRef.current = true;
          }
          setSpeechNotice('Сбой сети распознавания браузера — аудио записывается локально.');
        }
      };

      rec.onend = () => {
        if (
          sessionId !== recognitionSessionIdRef.current ||
          !recordingActiveRef.current ||
          speechDisabledRef.current
        ) {
          return;
        }
        // Flush any trailing interim text before launching a clean fresh recognition instance
        if (interimTranscriptRef.current.trim()) {
          finalTranscriptRef.current = mergeInterimWithFinal(
            finalTranscriptRef.current,
            interimTranscriptRef.current,
          );
          interimTranscriptRef.current = '';
          setFinalTranscript(finalTranscriptRef.current);
          setInterimTranscript('');
        }
        // Always spawn a NEW SpeechRecognition instance after a brief pause to avoid Chrome duplicate-buffer bugs
        const delayMs = speechNetworkRetriesRef.current > 0 ? 1200 : 120;
        restartTimerRef.current = window.setTimeout(() => {
          if (recordingActiveRef.current && !speechDisabledRef.current) {
            startRecognitionSession(lang);
          }
        }, delayMs);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setSpeechNotice('В этом браузере авто-расшифровка недоступна — рекомендуем Chrome или Edge.');
    }
  };

  const resetAttemptState = () => {
    if (evalTimerRef.current !== null) {
      window.clearTimeout(evalTimerRef.current);
      evalTimerRef.current = null;
    }
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    confidenceSamplesRef.current = [];
    elapsedSecRef.current = 0;
    firstSpeechAtRef.current = null;
    lastSpeechAtRef.current = null;

    setFinalTranscript('');
    setInterimTranscript('');
    setElapsedSec(0);
    setRecordedTotalSec(0);
    setRecordedActiveSec(0);
    setError(null);
    setSpeechNotice(null);
    setAttemptId(null);
    setIsEvaluating(false);
    setEvaluation(null);
  };

  const startRecording = async () => {
    if (startingRef.current || recordingActiveRef.current) return;
    startingRef.current = true;
    setIsStarting(true);
    resetAttemptState();
    speechDisabledRef.current = false;
    speechNetworkRetriesRef.current = 0;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      startingRef.current = false;
      setIsStarting(false);
      setError('Ваш браузер не поддерживает запись голоса.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onerror = () => {
        recordingActiveRef.current = false;
        stopStream();
        if (isMountedRef.current) {
          setRecording(false);
          setError('Запись голоса была прервана браузером. Попробуйте снова.');
        }
      };

      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.onended = () => {
          if (!recordingActiveRef.current) return;
          recordingActiveRef.current = false;
          if (recorder.state !== 'inactive') {
            try {
              recorder.stop();
            } catch {
              stopStream();
              if (isMountedRef.current) setRecording(false);
            }
          } else {
            stopStream();
            if (isMountedRef.current) setRecording(false);
          }
          if (isMountedRef.current) {
            setError('Микрофон был отключён во время записи.');
          }
        };
      }

      recorder.onstop = () => {
        recordingActiveRef.current = false;
        if (!isMountedRef.current) {
          stopStream();
          return;
        }

        // Flush any unfinalized interim phrase so the last spoken words are never lost
        if (interimTranscriptRef.current.trim()) {
          finalTranscriptRef.current = mergeInterimWithFinal(
            finalTranscriptRef.current,
            interimTranscriptRef.current,
          );
          interimTranscriptRef.current = '';
          setFinalTranscript(finalTranscriptRef.current);
        }
        setInterimTranscript('');

        const wallElapsed =
          recordingStartedAtRef.current !== null
            ? Math.max(0, Math.floor((Date.now() - recordingStartedAtRef.current) / 1000))
            : elapsedSecRef.current;
        const totalSec = Math.max(wallElapsed, elapsedSecRef.current);
        const activeSec =
          firstSpeechAtRef.current !== null && lastSpeechAtRef.current !== null
            ? Math.max(
                5,
                Math.min(
                  Math.max(totalSec, 5),
                  Math.round((lastSpeechAtRef.current - firstSpeechAtRef.current) / 1000) + 2,
                ),
              )
            : totalSec;

        setRecordedTotalSec(totalSec);
        setRecordedActiveSec(activeSec);
        setAttemptId(`${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);

        stopStream();
        setRecording(false);

        if (chunksRef.current.length > 0) {
          const resolvedMime = recorder.mimeType || mimeType || 'audio/webm';
          setAudioMimeType(resolvedMime);
          const blob = new Blob(chunksRef.current, { type: resolvedMime });
          setAudioUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
        }
      };

      recordingActiveRef.current = true;
      recordingStartedAtRef.current = Date.now();
      recorder.start();
      setRecording(true);

      if (speechSupported) {
        startRecognitionSession(speechLang);
      } else {
        setSpeechNotice(
          'Ваш браузер не поддерживает Web Speech API — запись голоса сохранится, но для автооценки откройте сайт в Chrome или Edge.',
        );
      }

      timerRef.current = window.setInterval(() => {
        const nextSec =
          recordingStartedAtRef.current !== null
            ? Math.max(0, Math.floor((Date.now() - recordingStartedAtRef.current) / 1000))
            : elapsedSecRef.current + 1;
        elapsedSecRef.current = nextSec;
        setElapsedSec(nextSec);
      }, 500);
    } catch {
      recordingActiveRef.current = false;
      stopStream();
      if (isMountedRef.current) {
        setRecording(false);
        setError('Не удалось получить доступ к микрофону. Проверьте разрешения браузера.');
      }
    } finally {
      startingRef.current = false;
      if (isMountedRef.current) {
        setIsStarting(false);
      }
    }
  };

  const stopRecording = () => {
    recordingActiveRef.current = false;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      stopStream();
      setRecording(false);
    }
  };

  const minWords = getMinWordsForPart(part);
  const minSeconds = getMinSecondsForPart(part);
  const canEvaluate =
    !recording &&
    Boolean(audioUrl) &&
    !evaluation &&
    !isEvaluating &&
    livePreviewMetrics.wordCount >= minWords &&
    recordedTotalSec >= minSeconds;

  const handleEvaluate = () => {
    if (!canEvaluate || !attemptId) return;
    setIsEvaluating(true);

    const snapshotTranscript = finalTranscriptRef.current.trim();
    const snapshotTotal = recordedTotalSec;
    const snapshotActive = recordedActiveSec;
    const snapshotConf = [...confidenceSamplesRef.current];
    const snapshotAttemptId = attemptId;
    const snapshotTopic = topicLabel;
    const snapshotPart = part;

    evalTimerRef.current = window.setTimeout(() => {
      const result = evaluateSpeakingResponse({
        transcript: snapshotTranscript,
        totalDurationSec: snapshotTotal,
        activeDurationSec: snapshotActive,
        confidenceSamples: snapshotConf,
        topicLabel: snapshotTopic,
        part: snapshotPart,
      });

      // Automatically record locked Speaking Band once per recording (immutable)
      recordAttempt({
        dedupeKey: `speaking-${snapshotAttemptId}`,
        module: 'speaking',
        mode: 'training',
        band: result.overallBand,
        label: `Speaking · ${snapshotTopic.slice(0, 42)}${result.metrics.wpm ? ` (${result.metrics.wpm} WPM)` : ''}`,
      });

      setEvaluation(result);
      setIsEvaluating(false);
      evalTimerRef.current = null;
    }, 320);
  };

  const evalWpm = evaluation?.metrics.wpm ?? null;
  const wpmTone =
    evalWpm === null
      ? 'text-[#6C6357] dark:text-[#90897E]'
      : evalWpm >= 115 && evalWpm <= 165
        ? 'text-[#1F7A4A] dark:text-[#4CC38A]'
        : 'text-amber-700 dark:text-amber-300';

  return (
    <div className="studio-panel rounded-[10px] border border-[#1F1B16]/12 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Mic
              className={`h-4 w-4 ${
                recording ? 'text-[#8F1D22] dark:text-[#DF6C70]' : 'text-[#584F45] dark:text-[#ADA69B]'
              }`}
              strokeWidth={1.5}
            />
            <span className="text-sm font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
              Запись ответа и оценка Speaking
            </span>
            <span className="rounded-[4px] border border-[#1F1B16]/14 bg-[#F2EDE3] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[#584F45] dark:border-[#EFE9DE]/14 dark:bg-[#191815] dark:text-[#ADA69B]">
              0 токенов AI
            </span>
            {recording && (
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                <span className="h-2 w-2 rounded-full bg-[#8F1D22] dark:bg-[#DF6C70] animate-pulse" />
                {formatRecTime(elapsedSec)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#584F45] dark:text-[#ADA69B]">
            Запишите ответ на английском, затем нажмите «Оценить ответ». Итоговый Band рассчитывается автоматически и фиксируется без права ручного изменения.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {speechSupported && !recording && (
            <button
              type="button"
              onClick={() => setSpeechLang((l) => (l === 'en-US' ? 'en-GB' : 'en-US'))}
              className="h-9 rounded-[8px] border border-[#1F1B16]/14 px-2.5 font-mono-tabular text-xs text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B] dark:hover:bg-[#262421] cursor-pointer"
              title="Язык распознавания речи браузера (US обычно точнее понимает международный акцент)"
            >
              {speechLang === 'en-US' ? 'US (рек.)' : 'UK'}
            </button>
          )}
          {!recording ? (
            <AppButton
              variant="primary"
              size="sm"
              disabled={isStarting}
              onClick={() => void startRecording()}
            >
              {audioUrl ? (
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              ) : (
                <Mic className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              <span>{isStarting ? 'Запуск…' : audioUrl ? 'Записать заново' : 'Начать запись'}</span>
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
        <p className="text-xs text-[#8F1D22] dark:text-[#DF6C70]" role="alert">
          {error}
        </p>
      )}
      {speechNotice && <p className="text-xs text-[#6C6357] dark:text-[#90897E]">{speechNotice}</p>}

      {/* Audio player after recording stops */}
      {audioUrl && !recording && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <audio controls src={audioUrl} className="h-9 flex-1 min-w-[220px]" />
          <a
            href={audioUrl}
            download={`easy9band-speaking-${
              topicLabel
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '')
                .slice(0, 32) || 'answer'
            }.${
              audioMimeType.includes('mp4')
                ? 'm4a'
                : audioMimeType.includes('ogg')
                  ? 'ogg'
                  : 'webm'
            }`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#1F1B16]/16 px-3 text-xs font-medium text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/16 dark:text-[#EFE9DE] dark:hover:bg-[#262421] transition-colors"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Скачать</span>
          </a>
          <button
            type="button"
            onClick={resetAttemptState}
            aria-label="Удалить запись"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-transparent text-[#584F45] hover:border-[#1F1B16]/15 hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:border-[#EFE9DE]/15 dark:hover:text-[#EFE9DE] transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Read-only transcript (strictly non-editable to prevent score tampering) */}
      {(recording || Boolean(audioUrl)) && (
        <div className="rounded-[8px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6C6357] dark:text-[#90897E]">
            <span>
              {recording
                ? 'Живая расшифровка речи…'
                : 'Расшифровка вашего ответа (только чтение)'}
            </span>
            <span className="font-mono-tabular">
              {livePreviewMetrics.wordCount} слов · {formatRecTime(recording ? elapsedSec : recordedTotalSec)}
            </span>
          </div>

          <div
            aria-live={recording ? 'polite' : 'off'}
            className="min-h-[76px] max-h-48 overflow-y-auto rounded-[8px] border border-[#1F1B16]/12 bg-[#FDFBF7] px-3.5 py-2.5 text-sm leading-relaxed text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#EFE9DE] select-text"
          >
            {combinedTranscript ? (
              <span>
                {finalTranscript}
                {interimTranscript ? (
                  <span className="text-[#6C6357] dark:text-[#90897E]">
                    {finalTranscript ? ' ' : ''}
                    {interimTranscript}
                  </span>
                ) : null}
              </span>
            ) : (
              <span className="text-[#6C6357] dark:text-[#90897E]">
                {recording
                  ? 'Говорите на английском чётко и в естественном темпе — текст появится здесь…'
                  : 'Речь не распознана. Убедитесь, что микрофон работает и сайт открыт в Chrome или Edge.'}
              </span>
            )}
          </div>

          <p className="text-[11px] leading-relaxed text-[#6C6357] dark:text-[#90897E]">
            Бесплатная расшифровка работает через браузер (Web Speech API, 0 токенов) и при акценте или шуме может подменять созвучные слова — при сомнениях сверьте звучание по аудиозаписи выше. Режим <strong className="font-medium">US</strong> обычно точнее понимает международный акцент.
          </p>
        </div>
      )}

      {/* Step 2: Post-speaking Evaluate trigger (NO score displayed until user clicks Evaluate) */}
      {!recording && audioUrl && !evaluation && (
        <div className="rounded-[8px] border border-[#1F1B16]/12 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-4 flex flex-wrap items-center justify-between gap-3">
          {canEvaluate ? (
            <>
              <div className="space-y-0.5 text-xs">
                <p className="font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                  Запись готова к оцениванию
                </p>
                <p className="text-[#584F45] dark:text-[#ADA69B]">
                  Нажмите кнопку, чтобы получить итоговый Speaking Band по 4 критериям IELTS и перефраз фраз из вашей речи.
                </p>
              </div>
              <AppButton variant="primary" size="sm" onClick={handleEvaluate} disabled={isEvaluating}>
                {isEvaluating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Оцениваем…</span>
                  </>
                ) : (
                  <>
                    <Award className="h-3.5 w-3.5" />
                    <span>Оценить ответ</span>
                  </>
                )}
              </AppButton>
            </>
          ) : isEvaluating ? (
            <div className="flex items-center gap-2 text-xs font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
              <Loader2 className="h-4 w-4 animate-spin text-[#8F1D22] dark:text-[#DF6C70]" />
              <span>Анализируем темп, лексику, грамматику и разборчивость речи…</span>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Для объективной оценки нужно минимум <strong>{minWords} распознанных слов</strong> и{' '}
                <strong>{minSeconds} сек.</strong> записи (сейчас: {livePreviewMetrics.wordCount} слов,{' '}
                {recordedTotalSec} сек.). Нажмите «Записать заново», говорите чуть ближе к микрофону и используйте Chrome/Edge в режиме US.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Locked, non-editable Evaluation Report (visible ONLY after speaking & evaluation) */}
      {evaluation && !recording && (
        <div className="space-y-4 pt-1 border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10">
          {/* Overall Band Banner — Locked */}
          <div className="rounded-[10px] border border-[#8F1D22]/25 bg-[#8F1D22]/[0.05] dark:border-[#DF6C70]/30 dark:bg-[#DF6C70]/[0.08] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#8F1D22] dark:text-[#DF6C70]">
                  Итоговый Speaking Band
                </span>
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#1F1B16]/14 bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-medium text-[#584F45] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] dark:text-[#ADA69B]">
                  <Lock className="h-3 w-3" />
                  Оценка зафиксирована · изменить нельзя
                </span>
              </div>
              <p className="text-xs text-[#584F45] dark:text-[#ADA69B]">
                Тема: {evaluation.topicLabel}
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F7A4A] dark:text-[#4CC38A]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Band {formatBandValue(evaluation.overallBand)} автоматически записан в ведомость. Чтобы улучшить балл, запишите новую попытку.
                </span>
              </p>
            </div>

            <div className="rounded-[8px] border border-[#8F1D22]/30 bg-[#FDFBF7] dark:border-[#DF6C70]/35 dark:bg-[#1C1A18] px-4 py-2.5 text-center shrink-0">
              <span className="block font-mono-tabular text-[10px] uppercase tracking-wider text-[#6C6357] dark:text-[#90897E]">
                Band
              </span>
              <span className="font-mono-tabular text-3xl font-bold text-[#8F1D22] dark:text-[#DF6C70]">
                {formatBandValue(evaluation.overallBand)}
              </span>
            </div>
          </div>

          {evaluation.lowConfidenceWarning && (
            <div className="rounded-[8px] border border-amber-600/25 bg-amber-500/[0.08] px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Уверенность браузерного распознавания была невысокой ({evaluation.metrics.avgConfidencePct}%). Некоторые слова в расшифровке могли быть подменены на созвучные — прослушайте свою запись выше, чтобы проверить произношение.
              </p>
            </div>
          )}

          {/* 4 Read-Only Speech Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-2.5">
              <div className="flex items-center gap-1 text-[#6C6357] dark:text-[#90897E]">
                <Gauge className="h-3.5 w-3.5" />
                <span>Активный темп</span>
              </div>
              <p className={`mt-1 font-mono-tabular text-lg font-semibold ${wpmTone}`}>
                {evaluation.metrics.wpm ?? '—'} <span className="text-[11px] font-normal">WPM</span>
              </p>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E]">Норма: 115–165</p>
            </div>

            <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-2.5">
              <span className="text-[#6C6357] dark:text-[#90897E]">Слов / уник.</span>
              <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                {evaluation.metrics.wordCount}{' '}
                <span className="text-xs font-normal text-[#6C6357] dark:text-[#90897E]">
                  ({evaluation.metrics.lexicalDiversity}%)
                </span>
              </p>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E]">Разнообразие лексики</p>
            </div>

            <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-2.5">
              <span className="text-[#6C6357] dark:text-[#90897E]">Паразиты / запинки</span>
              <p
                className={`mt-1 font-mono-tabular text-lg font-semibold ${
                  evaluation.metrics.fillerCount + evaluation.metrics.hesitationRepeats <= 2
                    ? 'text-[#1F7A4A] dark:text-[#4CC38A]'
                    : 'text-[#8F1D22] dark:text-[#DF6C70]'
                }`}
              >
                {evaluation.metrics.fillerCount + evaluation.metrics.hesitationRepeats}
              </p>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E] truncate">
                {evaluation.metrics.fillerCount === 0 && evaluation.metrics.hesitationRepeats === 0
                  ? 'Чистая речь'
                  : [
                      evaluation.metrics.fillerCount > 0 ? `паразиты: ${evaluation.metrics.fillerCount}` : null,
                      evaluation.metrics.hesitationRepeats > 0
                        ? `запинки: ${evaluation.metrics.hesitationRepeats}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(', ')}
              </p>
            </div>

            <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-2.5">
              <span className="text-[#6C6357] dark:text-[#90897E]">Связки (Cohesion)</span>
              <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                {evaluation.metrics.usedMarkers.length}
              </p>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E] truncate">
                {evaluation.metrics.usedMarkers.length > 0
                  ? evaluation.metrics.usedMarkers.slice(0, 3).join(', ')
                  : 'Нет вводных связок'}
              </p>
            </div>
          </div>

          {/* 4 Locked Read-Only IELTS Criteria Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {evaluation.criteria.map((crit) => (
              <div
                key={crit.key}
                className="rounded-[8px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                    {crit.label}
                  </span>
                  <span className="rounded-[5px] border border-[#1F1B16]/14 bg-[#FDFBF7] px-2 py-0.5 font-mono-tabular text-xs font-bold text-[#8F1D22] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] dark:text-[#DF6C70]">
                    {formatBandValue(crit.band)}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#584F45] dark:text-[#ADA69B]">
                  {crit.summary}
                </p>
              </div>
            ))}
          </div>

          {/* Transcript-grounded Paraphrases & Upgrades (STRICTLY from what the user actually said) */}
          <div className="rounded-[8px] border border-[#1F1B16]/12 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-4 space-y-3">
            <div className="space-y-0.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#1F1B16] dark:text-[#EFE9DE]">
                Перефраз и правки по вашей речи (Band 6 → Band 8+)
              </h3>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E]">
                Показаны только реальные фразы из вашей расшифровки выше.
              </p>
            </div>

            {evaluation.upgrades.length > 0 ? (
              <div className="space-y-2.5">
                {evaluation.upgrades.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[8px] border border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#6C6357] dark:text-[#90897E]">
                        {item.kind === 'grammar'
                          ? 'Грамматика'
                          : item.kind === 'repetition'
                            ? 'Повтор в речи'
                            : 'Усиление лексики'}
                      </span>
                      <span className="text-[11px] text-[#6C6357] dark:text-[#90897E] truncate max-w-full">
                        Контекст: «{item.contextSnippet}»
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] px-3 py-2">
                        <span className="block font-mono-tabular text-[10px] text-[#6C6357] dark:text-[#90897E] mb-0.5">
                          Было в вашей речи
                        </span>
                        <span className="text-[#584F45] dark:text-[#ADA69B] line-through decoration-[#8F1D22]/60">
                          {item.matchedPhrase}
                        </span>
                      </div>
                      <div className="rounded-[6px] border border-[#8F1D22]/25 bg-[#8F1D22]/[0.06] dark:border-[#DF6C70]/30 dark:bg-[#DF6C70]/[0.10] px-3 py-2">
                        <span className="block font-mono-tabular text-[10px] text-[#8F1D22] dark:text-[#DF6C70] mb-0.5">
                          На Band 8.0+
                        </span>
                        <span className="font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                          {item.upgraded}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#584F45] dark:text-[#ADA69B]">{item.note}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-[6px] border border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] px-3.5 py-2.5 text-xs text-[#584F45] dark:text-[#ADA69B]">
                Явных шаблонов уровня Band 5–6 или частых грамматических оговорок в вашей расшифровке не найдено — формулировки звучат достаточно естественно.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
