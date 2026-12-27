import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, Gauge, Mic, Sparkles, Square, Trash2 } from 'lucide-react';
import { IELTS_VOCAB_BANK } from '../data/ieltsVocabBank';
import { formatBandValue, recordAttempt } from '../lib/progress';
import { roundToHalfBand } from '../lib/scoring';
import { AppButton } from './ui/DesignSystem';

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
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

const FILLER_PATTERNS = [
  /\b(um+|uh+|er+|erm+|hmm+)\b/gi,
  /\byou know\b/gi,
  /\bkind of\b/gi,
  /\bsort of\b/gi,
  /\bbasically\b/gi,
  /\bliterally\b/gi,
];

const DISCOURSE_MARKERS = [
  'however',
  'moreover',
  'furthermore',
  'nevertheless',
  'consequently',
  'therefore',
  'although',
  'whereas',
  'for instance',
  'for example',
  'in contrast',
  'on the other hand',
  'as a result',
  'in addition',
  'personally',
  'broadly speaking',
  'to be honest',
  'in particular',
];

const VOCAB_PHRASES = IELTS_VOCAB_BANK.map((c) => c.term.split('/')[0].trim().toLowerCase()).filter(
  (t) => t.length >= 6,
);

function analyzeTranscript(transcript: string, durationSec: number) {
  const clean = transcript.trim();
  const words = clean ? clean.toLowerCase().match(/[a-z']+/g) ?? [] : [];
  const wordCount = words.length;
  const uniqueWords = new Set(words).size;
  const lexicalDiversity = wordCount > 0 ? Math.round((uniqueWords / wordCount) * 100) : 0;
  const wpm = durationSec >= 5 && wordCount > 0 ? Math.round((wordCount / durationSec) * 60) : null;

  let fillerCount = 0;
  const fillerHits = new Set<string>();
  for (const re of FILLER_PATTERNS) {
    const matches = clean.match(re);
    if (matches) {
      fillerCount += matches.length;
      matches.forEach((m) => fillerHits.add(m.toLowerCase()));
    }
  }

  const lower = clean.toLowerCase();
  const usedMarkers = DISCOURSE_MARKERS.filter((m) => lower.includes(m));
  const usedAcademicPhrases = VOCAB_PHRASES.filter((p) => lower.includes(p));
  const longAcademicWords = Array.from(new Set(words.filter((w) => w.length >= 8)));

  // Soft 0-token estimated baseline (transparently presented as orientation for self-assessment)
  let suggestedFc = 6.0;
  if (wpm !== null) {
    if (wpm >= 115 && wpm <= 165 && fillerCount <= 3) suggestedFc = 7.5;
    else if (wpm >= 100 && wpm <= 175 && fillerCount <= 6) suggestedFc = 6.5;
    else if (wpm < 85) suggestedFc = 5.5;
  }
  if (usedMarkers.length >= 3) suggestedFc = Math.min(8.5, suggestedFc + 0.5);

  let suggestedLr = 6.0;
  if (usedAcademicPhrases.length >= 2 || longAcademicWords.length >= 10) suggestedLr = 7.5;
  else if (lexicalDiversity >= 58 && longAcademicWords.length >= 5) suggestedLr = 7.0;
  else if (wordCount < 35) suggestedLr = 5.5;

  return {
    wordCount,
    uniqueWords,
    lexicalDiversity,
    wpm,
    fillerCount,
    fillerHits: Array.from(fillerHits),
    usedMarkers,
    usedAcademicPhrases,
    longAcademicWords: longAcademicWords.slice(0, 8),
    suggestedFc,
    suggestedLr,
  };
}

const BAND_CHOICES = [4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0] as const;

export function SpeakingRecorder({ topicLabel }: { topicLabel: string }) {
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 0-token Web Speech API live transcript
  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);
  const [speechLang, setSpeechLang] = useState<'en-GB' | 'en-US'>('en-GB');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // 4-criterion self-assessment -> writes Speaking Band into local ledger
  const [showRubric, setShowRubric] = useState(false);
  const [fcBand, setFcBand] = useState(6.5);
  const [lrBand, setLrBand] = useState(6.5);
  const [graBand, setGraBand] = useState(6.5);
  const [pronBand, setPronBand] = useState(6.5);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const recordingActiveRef = useRef(false);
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
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      recordingActiveRef.current = false;
      stopStream();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const combinedTranscript = `${finalTranscript}${interimTranscript ? ` ${interimTranscript}` : ''}`.trim();
  const metrics = useMemo(
    () => analyzeTranscript(combinedTranscript, elapsedSec),
    [combinedTranscript, elapsedSec],
  );

  const startRecognition = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    try {
      const rec = new Ctor();
      rec.lang = speechLang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        let addedFinal = '';
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) addedFinal += `${piece} `;
          else interim += piece;
        }
        if (addedFinal.trim()) {
          setFinalTranscript((prev) => `${prev} ${addedFinal}`.trim());
        }
        setInterimTranscript(interim.trim());
      };
      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setSpeechNotice('Расшифровка речи отключена браузером — аудио продолжает записываться.');
        }
      };
      rec.onend = () => {
        // Chrome stops continuous recognition after short silence; gently restart while still recording
        if (recordingActiveRef.current) {
          try {
            rec.start();
          } catch {
            // ignore
          }
        }
      };
      rec.start();
      recognitionRef.current = rec;
    } catch {
      setSpeechNotice('В этом браузере авто-расшифровка недоступна — можно записать голос и оценить себя по чеклисту.');
    }
  };

  const startRecording = async () => {
    setError(null);
    setSpeechNotice(null);
    setSavedNotice(null);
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
        recordingActiveRef.current = false;
        stopStream();
        setRecording(false);
        setInterimTranscript('');
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          setAudioUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
        }
        setShowRubric(true);
      };

      setFinalTranscript('');
      setInterimTranscript('');
      setElapsedSec(0);
      recordingActiveRef.current = true;
      recorder.start();
      setRecording(true);
      if (speechSupported) {
        startRecognition();
      }
      timerRef.current = window.setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
    } catch {
      recordingActiveRef.current = false;
      stopStream();
      setRecording(false);
      setError('Не удалось получить доступ к микрофону. Проверьте разрешения браузера.');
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

  const clearRecording = () => {
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFinalTranscript('');
    setInterimTranscript('');
    setElapsedSec(0);
    setError(null);
    setSavedNotice(null);
  };

  const applySuggestedEstimates = () => {
    setFcBand(metrics.suggestedFc);
    setLrBand(metrics.suggestedLr);
  };

  const overallSpeakingBand = roundToHalfBand((fcBand + lrBand + graBand + pronBand) / 4);

  const handleSaveToLedger = () => {
    recordAttempt({
      module: 'speaking',
      mode: 'training',
      band: overallSpeakingBand,
      label: `Speaking · ${topicLabel.slice(0, 42)}${metrics.wpm ? ` (${metrics.wpm} WPM)` : ''}`,
    });
    setSavedNotice(
      `Band ${formatBandValue(overallSpeakingBand)} сохранён в вашу локальную ведомость на главной странице.`,
    );
  };

  const wpmTone =
    metrics.wpm === null
      ? 'text-[#6C6357] dark:text-[#90897E]'
      : metrics.wpm >= 115 && metrics.wpm <= 165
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
              Запись ответа + локальный анализатор речи
            </span>
            <span className="rounded-[4px] border border-[#1F1B16]/14 bg-[#F2EDE3] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[#584F45] dark:border-[#EFE9DE]/14 dark:bg-[#191815] dark:text-[#ADA69B]">
              0 токенов AI
            </span>
            {recording && (
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                <span className="h-2 w-2 rounded-full bg-[#8F1D22] dark:bg-[#DF6C70]" />
                {formatRecTime(elapsedSec)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#584F45] dark:text-[#ADA69B]">
            Локальная запись + бесплатная браузерная расшифровка, темп речи (WPM), слова-паразиты и самооценка по 4 критериям IELTS.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {speechSupported && !recording && (
            <button
              type="button"
              onClick={() => setSpeechLang((l) => (l === 'en-GB' ? 'en-US' : 'en-GB'))}
              className="h-9 rounded-[8px] border border-[#1F1B16]/14 px-2.5 font-mono-tabular text-xs text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B] dark:hover:bg-[#262421] cursor-pointer"
              title="Язык распознавания речи"
            >
              {speechLang === 'en-GB' ? 'UK' : 'US'}
            </button>
          )}
          {!recording ? (
            <AppButton variant="primary" size="sm" onClick={() => void startRecording()}>
              <Mic className="h-3.5 w-3.5" strokeWidth={1.5} />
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
        <p className="text-xs text-[#8F1D22] dark:text-[#DF6C70]" role="alert">
          {error}
        </p>
      )}
      {speechNotice && <p className="text-xs text-[#6C6357] dark:text-[#90897E]">{speechNotice}</p>}

      {audioUrl && !recording && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <audio controls src={audioUrl} className="h-9 flex-1 min-w-[220px]" />
          <a
            href={audioUrl}
            download={`easy9band-speaking-${topicLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'answer'}.webm`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#1F1B16]/16 px-3 text-xs font-medium text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/16 dark:text-[#EFE9DE] dark:hover:bg-[#262421] transition-colors"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Скачать</span>
          </a>
          <button
            type="button"
            onClick={clearRecording}
            aria-label="Удалить запись"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-transparent text-[#584F45] hover:border-[#1F1B16]/15 hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:border-[#EFE9DE]/15 dark:hover:text-[#EFE9DE] transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Live / Post-Recording 0-Token Transcript & Speech Metrics */}
      {(recording || combinedTranscript.length > 0 || audioUrl) && (
        <div className="rounded-[8px] border border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-4 space-y-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-2.5">
              <div className="flex items-center gap-1 text-[#6C6357] dark:text-[#90897E]">
                <Gauge className="h-3.5 w-3.5" />
                <span>Темп (WPM)</span>
              </div>
              <p className={`mt-1 font-mono-tabular text-lg font-semibold ${wpmTone}`}>
                {metrics.wpm ?? '—'}
              </p>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E]">Норма: 115–165</p>
            </div>

            <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-2.5">
              <span className="text-[#6C6357] dark:text-[#90897E]">Слов / уник.</span>
              <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                {metrics.wordCount}{' '}
                <span className="text-xs font-normal text-[#6C6357] dark:text-[#90897E]">
                  ({metrics.lexicalDiversity}%)
                </span>
              </p>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E]">Разнообразие лексики</p>
            </div>

            <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-2.5">
              <span className="text-[#6C6357] dark:text-[#90897E]">Паразиты (um/like)</span>
              <p
                className={`mt-1 font-mono-tabular text-lg font-semibold ${
                  metrics.fillerCount <= 2
                    ? 'text-[#1F7A4A] dark:text-[#4CC38A]'
                    : 'text-[#8F1D22] dark:text-[#DF6C70]'
                }`}
              >
                {metrics.fillerCount}
              </p>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E] truncate">
                {metrics.fillerHits.length > 0 ? metrics.fillerHits.join(', ') : 'Чистая речь'}
              </p>
            </div>

            <div className="rounded-[6px] border border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-2.5">
              <span className="text-[#6C6357] dark:text-[#90897E]">Связки (Cohesion)</span>
              <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                {metrics.usedMarkers.length}
              </p>
              <p className="text-[11px] text-[#6C6357] dark:text-[#90897E] truncate">
                {metrics.usedMarkers.length > 0
                  ? metrics.usedMarkers.slice(0, 3).join(', ')
                  : 'Добавьте however / for instance'}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#6C6357] dark:text-[#90897E]">
              <span>
                {recording
                  ? 'Живая расшифровка речи…'
                  : speechSupported
                    ? 'Расшифровка вашего ответа (можно править вручную)'
                    : 'Вставьте или запишите текст своего ответа для подсчёта метрик'}
              </span>
              {metrics.usedAcademicPhrases.length > 0 && (
                <span className="text-[#1F7A4A] dark:text-[#4CC38A] font-medium">
                  Band 8+ фразы: {metrics.usedAcademicPhrases.join(', ')}
                </span>
              )}
            </div>
            <textarea
              rows={3}
              value={combinedTranscript}
              readOnly={recording}
              onChange={(e) => setFinalTranscript(e.target.value)}
              placeholder={
                recording
                  ? 'Говорите на английском — текст появится здесь…'
                  : 'Расшифровка появится автоматически после записи в Chrome/Edge/Safari, либо введите текст ответа вручную.'
              }
              className="w-full rounded-[8px] border border-[#1F1B16]/14 bg-[#FDFBF7] p-3 text-sm leading-relaxed text-[#1F1B16] placeholder:text-[#6C6357] focus:border-[#8F1D22] focus:outline-none dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:placeholder:text-[#90897E]"
            />
          </div>
        </div>
      )}

      {/* 4-Criterion Self-Assessment -> Records Speaking Band into Home Ledger */}
      <div className="pt-1 border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowRubric((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8F1D22] dark:text-[#DF6C70] hover:underline cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {showRubric
                ? 'Скрыть самооценку по 4 критериям IELTS'
                : 'Оценить ответ по 4 критериям IELTS и сохранить в ведомость'}
            </span>
          </button>

          {showRubric && metrics.wordCount >= 15 && (
            <button
              type="button"
              onClick={applySuggestedEstimates}
              className="text-xs text-[#584F45] hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE] underline cursor-pointer"
            >
              Подставить ориентир по WPM/лексике
            </button>
          )}
        </div>

        {showRubric && (
          <div className="rounded-[8px] border border-[#1F1B16]/12 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {([
                { label: 'Fluency & Coherence', val: fcBand, set: setFcBand },
                { label: 'Lexical Resource', val: lrBand, set: setLrBand },
                { label: 'Grammatical Range & Accuracy', val: graBand, set: setGraBand },
                { label: 'Pronunciation', val: pronBand, set: setPronBand },
              ]).map((crit) => (
                <div
                  key={crit.label}
                  className="flex items-center justify-between gap-2 rounded-[6px] border border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] px-3 py-2"
                >
                  <span className="font-medium text-[#1F1B16] dark:text-[#EFE9DE]">{crit.label}</span>
                  <select
                    value={crit.val}
                    onChange={(e) => crit.set(Number(e.target.value))}
                    className="rounded border border-[#1F1B16]/16 bg-[#F2EDE3] px-2 py-1 font-mono-tabular text-xs font-semibold text-[#1F1B16] dark:border-[#EFE9DE]/16 dark:bg-[#191815] dark:text-[#EFE9DE]"
                  >
                    {BAND_CHOICES.map((b) => (
                      <option key={b} value={b}>
                        {formatBandValue(b)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-[#1F1B16] dark:text-[#EFE9DE]">
                Итоговый Speaking Band:{' '}
                <strong className="font-mono-tabular text-base text-[#8F1D22] dark:text-[#DF6C70]">
                  {formatBandValue(overallSpeakingBand)}
                </strong>
              </div>
              <AppButton variant="primary" size="sm" onClick={handleSaveToLedger}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Сохранить в ведомость</span>
              </AppButton>
            </div>

            {savedNotice && (
              <p className="text-xs font-medium text-[#1F7A4A] dark:text-[#4CC38A]">{savedNotice}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
