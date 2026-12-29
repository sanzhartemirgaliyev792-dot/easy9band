import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Clock, Loader2, Maximize2, X } from 'lucide-react';
import { WRITING_VARIANTS } from './variants';
import { markVariantSeen, pickVariant } from '../../lib/variantPicker';
import { EvaluationPanel } from '../../components/EvaluationPanel';
import { BandUpgradeTip } from '../../components/BandUpgradeTip';
import { FeedbackForm } from '../../components/FeedbackForm';
import { FocusFloatingPill, FocusModeButton } from '../../components/FocusModeControls';
import { ResultHeroCard, type ResultBreakdownBar } from '../../components/ResultHeroCard';
import { useFocusMode } from '../../lib/focusMode';
import {
  SchoolPreStartFields,
  SchoolSaveStatusBanner,
  type SchoolParticipantInput,
} from '../../components/SchoolExamWidgets';
import { ThemeToggleButton } from '../../components/ThemeToggleButton';
import {
  AppButton,
  AppHeader,
  BrandLogo,
  LoadingState,
  PageTransition,
  SurfaceCard,
} from '../../components/ui/DesignSystem';
import { getPreviousBandForModule, recordAttempt } from '../../lib/progress';
import {
  hasSubmittedSessionOnDevice,
  submitSchoolResult,
  validateSessionCode,
  type StorageStatus,
} from '../../lib/schoolClient';
import { useLiveProgressReporter } from '../../lib/useLiveProgress';
import {
  MAX_ESSAY_WORDS,
  MIN_ESSAY_WORDS,
  countEssayWords,
  evaluateEssayRequest,
} from '../../lib/evaluateClient';
import {
  useActivityTracker,
  useBeforeUnload,
  useNowTick,
  useSavedIndicator,
} from '../../lib/useExamProtection';
import type { EvaluationResult, TaskType } from '../../types/ielts';
import type { WritingVariant } from './types';

const SCOPE = 'mock-writing';
const STORAGE_KEY = 'mock_writing_attempt';
const MIN_WORDS: Record<TaskType, number> = { task1: 150, task2: 250 };

export interface WritingExamSession {
  variantId: string;
  endsAt: number;
  initialEssays: Record<TaskType, string>;
  sessionCode?: string;
  onUpdateEssays?: (essays: Record<TaskType, string>) => void;
  onEssayPaste?: (pastedText: string) => void;
  onCompleteSection: (essays: Record<TaskType, string>) => void;
}

type Essays = Record<TaskType, string>;
type Results = Record<TaskType, EvaluationResult | null>;
type Errors = Record<TaskType, string | null>;

interface Saved {
  variantId: string;
  endsAt: number | null;
  essays: Essays;
  submitted: boolean;
  results: Results;
  studentName?: string;
  studentGroup?: string;
  sessionCode?: string;
  disableWritingAi?: boolean;
  tabSwitches?: number;
  pasteCount?: number;
  pastedChars?: number;
}

function readRawSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    // ignore
  }
  return null;
}

function loadSaved(variantId: string): Saved {
  const s = readRawSaved();
  if (s && s.variantId === variantId) return s;
  return {
    variantId,
    endsAt: null,
    essays: { task1: '', task2: '' },
    submitted: false,
    results: { task1: null, task2: null },
  };
}

function countWords(text: string): number {
  return countEssayWords(text);
}

const fmtTime = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

/** Writing Overall по правилам IELTS: Task 1 = 1/3, Task 2 = 2/3, округление до 0.5 */
function writingOverall(task1: number, task2: number): number {
  const weighted = (task1 + 2 * task2) / 3;
  return Math.round(weighted * 2 + 1e-9) / 2;
}

function zeroEvaluation(taskType: TaskType): EvaluationResult {
  const firstName = taskType === 'task1' ? 'Task Achievement' : 'Task Response';
  return {
    overallBand: 0,
    cefrLevel: 'A2',
    examinerSummary:
      'Ответ не был написан (менее 10 слов). По правилам IELTS за невыполненное задание выставляется Band 0.0.',
    criteria: [
      { name: firstName, band: 0, feedback: 'Недостаточно текста для оценки выполнения задания.' },
      { name: 'Coherence & Cohesion', band: 0, feedback: 'Структура и связность отсутствуют.' },
      { name: 'Lexical Resource', band: 0, feedback: 'Недостаточно лексики для оценки.' },
      { name: 'Grammatical Range & Accuracy', band: 0, feedback: 'Недостаточно предложений для оценки.' },
    ],
    corrections: [],
    rewrittenEssay: '',
    rewriteHighlights: [],
  };
}

const fmtBand = (b: number) => (Number.isInteger(b) ? `${b}.0` : b.toFixed(1));

export function MockWriting({
  onExit,
  examSession,
  theme,
  onToggleTheme,
}: {
  onExit: () => void;
  examSession?: WritingExamSession;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}) {
  const [localTheme, setLocalTheme] = useState<'light' | 'dark'>('dark');
  const activeTheme = theme ?? localTheme;
  const handleToggleTheme =
    onToggleTheme ?? (() => setLocalTheme((prev) => (prev === 'dark' ? 'light' : 'dark')));

  const [variant, setVariant] = useState<WritingVariant>(() => {
    if (examSession) {
      return WRITING_VARIANTS.find((v) => v.id === examSession.variantId) ?? WRITING_VARIANTS[0];
    }
    const saved = readRawSaved();
    if (saved && (saved.endsAt !== null || saved.submitted)) {
      return WRITING_VARIANTS.find((v) => v.id === saved.variantId) ?? pickVariant(SCOPE, WRITING_VARIANTS);
    }
    return pickVariant(SCOPE, WRITING_VARIANTS);
  });
  const [run, setRun] = useState(0);
  const [autoStartConfig, setAutoStartConfig] = useState<{
    participant: SchoolParticipantInput;
    disableWritingAi: boolean;
  } | null>(null);

  return (
    <MockWritingRun
      key={`${variant.id}-${run}`}
      variant={variant}
      autoStartConfig={autoStartConfig}
      examSession={examSession}
      theme={activeTheme}
      onToggleTheme={handleToggleTheme}
      onExit={onExit}
      onSwitchLockedVariant={(lockedId, cfg) => {
        const target = WRITING_VARIANTS.find((v) => v.id === lockedId);
        if (target) setVariant(target);
        setAutoStartConfig(cfg);
        setRun((r) => r + 1);
      }}
      onRestart={() => {
        setAutoStartConfig(null);
        setVariant((prev) => pickVariant(SCOPE, WRITING_VARIANTS, prev.id));
        setRun((r) => r + 1);
      }}
    />
  );
}

function MockWritingRun({
  variant,
  autoStartConfig = null,
  examSession,
  theme,
  onToggleTheme,
  onExit,
  onRestart,
  onSwitchLockedVariant,
}: {
  variant: WritingVariant;
  autoStartConfig?: { participant: SchoolParticipantInput; disableWritingAi: boolean } | null;
  examSession?: WritingExamSession;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExit: () => void;
  onRestart: () => void;
  onSwitchLockedVariant: (
    lockedId: string,
    cfg: { participant: SchoolParticipantInput; disableWritingAi: boolean },
  ) => void;
}) {
  const isExam = Boolean(examSession);
  const DURATION_SEC = variant.durationMinutes * 60;
  const [saved] = useState<Saved>(() => loadSaved(variant.id));
  const [endsAt, setEndsAt] = useState<number | null>(
    examSession
      ? examSession.endsAt
      : autoStartConfig
        ? Date.now() + DURATION_SEC * 1000
        : saved.endsAt,
  );
  const [essays, setEssays] = useState<Essays>(
    examSession ? examSession.initialEssays : saved.essays,
  );
  const [submitted, setSubmitted] = useState(isExam ? false : saved.submitted);
  const [results, setResults] = useState<Results>(isExam ? { task1: null, task2: null } : saved.results);
  const [errors, setErrors] = useState<Errors>({ task1: null, task2: null });
  const [evaluating, setEvaluating] = useState<Record<TaskType, boolean>>({ task1: false, task2: false });
  const [activeTask, setActiveTask] = useState<TaskType>('task1');
  const [mobilePane, setMobilePane] = useState<'prompt' | 'editor'>('prompt');
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string } | null>(null);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [dismissed20MinCue, setDismissed20MinCue] = useState(false);
  const [disableWritingAi, setDisableWritingAi] = useState<boolean>(
    autoStartConfig?.disableWritingAi ?? Boolean(saved.disableWritingAi),
  );
  const [participant, setParticipant] = useState<SchoolParticipantInput>({
    studentName: autoStartConfig?.participant.studentName ?? saved.studentName ?? '',
    studentGroup: autoStartConfig?.participant.studentGroup ?? saved.studentGroup ?? '',
    sessionCode: autoStartConfig?.participant.sessionCode ?? saved.sessionCode ?? '',
  });
  const [preStartError, setPreStartError] = useState<string | null>(null);
  const [validatingSession, setValidatingSession] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const { isFocusMode } = useFocusMode();

  const now = useNowTick(Boolean(endsAt && !submitted), 1000);
  useBeforeUnload(Boolean((endsAt !== null || isExam) && !submitted));
  const { justSaved, savedTime } = useSavedIndicator(
    JSON.stringify(essays),
    Boolean((endsAt !== null || isExam) && !submitted),
  );
  const { metrics: activityMetrics, recordPaste } = useActivityTracker(
    !isExam && Boolean(endsAt) && !submitted,
    {
      tabSwitches: saved.tabSwitches ?? 0,
      pasteCount: saved.pasteCount ?? 0,
      pastedChars: saved.pastedChars ?? 0,
    },
  );

  const essaysRef = useRef(essays);
  essaysRef.current = essays;
  const submittedRef = useRef(submitted);
  submittedRef.current = submitted;
  const resultSentRef = useRef<string | null>(null);
  const examSessionRef = useRef(examSession);
  examSessionRef.current = examSession;
  const firstSyncRef = useRef(true);
  const mountedRef = useRef(true);
  const jitterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (jitterTimerRef.current !== null) {
        window.clearTimeout(jitterTimerRef.current);
        jitterTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!zoomedImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomedImage]);

  useEffect(() => {
    if (isExam) {
      if (firstSyncRef.current) {
        firstSyncRef.current = false;
        return;
      }
      examSessionRef.current?.onUpdateEssays?.(essays);
      return;
    }
    if (!endsAt && !submitted) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          variantId: variant.id,
          endsAt,
          essays,
          submitted,
          results,
          studentName: participant.studentName,
          studentGroup: participant.studentGroup,
          sessionCode: participant.sessionCode,
          disableWritingAi,
          tabSwitches: activityMetrics.tabSwitches,
          pasteCount: activityMetrics.pasteCount,
          pastedChars: activityMetrics.pastedChars,
        }),
      );
    } catch {
      // ignore
    }
  }, [
    isExam,
    variant.id,
    endsAt,
    essays,
    submitted,
    results,
    participant,
    disableWritingAi,
    activityMetrics.tabSwitches,
    activityMetrics.pasteCount,
    activityMetrics.pastedChars,
  ]);

  // как только работа сдана, вариант считается пройденным
  useEffect(() => {
    if (submitted) markVariantSeen(SCOPE, variant.id);
  }, [submitted, variant.id]);

  useLiveProgressReporter({
    enabled: !isExam && (endsAt !== null || submitted),
    sessionCode: participant.sessionCode,
    attemptKey: `mw-${variant.id}-${endsAt ?? 'done'}`,
    studentName: participant.studentName,
    studentGroup: participant.studentGroup,
    mode: 'mock-writing',
    stage: submitted ? 'completed' : 'writing',
    detail: submitted
      ? 'Writing сдан'
      : activeTask === 'task1'
        ? 'Writing · Task 1'
        : 'Writing · Task 2',
    sectionEndsAt: submitted ? null : endsAt,
    startedAt: endsAt ? endsAt - DURATION_SEC * 1000 : Date.now(),
    tabSwitches: activityMetrics.tabSwitches,
    pasteCount: activityMetrics.pasteCount,
  });

  const sendSchoolResult = useCallback(
    async (b1: number, b2: number, manualOnly = false) => {
      if (isExam) return;
      const overall = manualOnly ? 0 : writingOverall(b1, b2);
      const w1 = countWords(essaysRef.current.task1);
      const w2 = countWords(essaysRef.current.task2);
      const t1Res = results.task1;
      const t2Res = results.task2;
      setSaveStatus('saving');
      setSaveError(null);
      const res = await submitSchoolResult({
        dedupeKey: `mock-writing:${variant.id}:${endsAt ?? 'done'}`,
        studentName: participant.studentName.trim() || 'Ученик (без имени)',
        studentGroup: participant.studentGroup.trim(),
        sessionCode: participant.sessionCode.trim().toUpperCase(),
        mode: 'mock-writing',
        completedAt: new Date().toISOString(),
        bands: manualOnly
          ? { overall: 0 }
          : {
              writing: overall,
              writingTask1: b1,
              writingTask2: b2,
              overall,
            },
        summary: {
          wordCounts: { task1: w1, task2: w2 },
          summaryText: manualOnly
            ? `Writing (${variant.title}): отправлено на проверку преподавателю (T1 ${w1} сл., T2 ${w2} сл.)`
            : `Writing (${variant.title}): Band ${fmtBand(overall)} (T1 ${fmtBand(b1)} / ${w1} сл., T2 ${fmtBand(b2)} / ${w2} сл.)`,
        },
        integrity: {
          tabSwitches: activityMetrics.tabSwitches,
          pasteCount: activityMetrics.pasteCount,
          pastedChars: activityMetrics.pastedChars,
        },
        essays: {
          task1: essaysRef.current.task1,
          task2: essaysRef.current.task2,
          ...(t1Res?.examinerSummary ? { task1Summary: t1Res.examinerSummary } : {}),
          ...(t2Res?.examinerSummary ? { task2Summary: t2Res.examinerSummary } : {}),
          ...(t1Res?.criteria?.length
            ? { task1Criteria: t1Res.criteria.map((c) => ({ name: c.name, band: c.band })) }
            : {}),
          ...(t2Res?.criteria?.length
            ? { task2Criteria: t2Res.criteria.map((c) => ({ name: c.name, band: c.band })) }
            : {}),
        },
      });
      if (res.ok) {
        setSaveStatus('saved');
        setStorageStatus(res.storageStatus ?? null);
      } else {
        setSaveStatus('error');
        setSaveError(res.error ?? 'Не удалось сохранить результат.');
      }
    },
    [
      isExam,
      variant.id,
      variant.title,
      endsAt,
      results.task1,
      results.task2,
      participant.studentName,
      participant.studentGroup,
      participant.sessionCode,
      activityMetrics.tabSwitches,
      activityMetrics.pasteCount,
      activityMetrics.pastedChars,
    ],
  );

  // Запись итогового Writing Overall в общую историю прогресса (только standalone Mock)
  useEffect(() => {
    if (isExam || !submitted) return;
    const key = `mock-writing:${variant.id}:${endsAt ?? 'done'}`;
    if (disableWritingAi) {
      if (resultSentRef.current !== key) {
        resultSentRef.current = key;
        void sendSchoolResult(0, 0, true);
      }
      return;
    }
    const b1 = results.task1?.overallBand;
    const b2 = results.task2?.overallBand;
    if (typeof b1 !== 'number' || typeof b2 !== 'number') return;
    recordAttempt({
      dedupeKey: key,
      module: 'writing',
      mode: 'mock',
      band: writingOverall(b1, b2),
      label: `Mock Writing · ${variant.title}`,
    });
    if (resultSentRef.current !== key) {
      resultSentRef.current = key;
      void sendSchoolResult(b1, b2, false);
    }
  }, [isExam, submitted, disableWritingAi, results.task1, results.task2, variant.id, variant.title, endsAt, sendSchoolResult]);

  // Таймер синхронизируется через useNowTick (Date.now + visibilitychange/focus)

  const evaluate = async (task: TaskType) => {
    if (disableWritingAi) return;
    const text = essaysRef.current[task];
    const words = countWords(text);
    if (words < MIN_ESSAY_WORDS) {
      setEvaluating((p) => ({ ...p, [task]: false }));
      setResults((p) => ({ ...p, [task]: zeroEvaluation(task) }));
      return;
    }
    if (words > MAX_ESSAY_WORDS) {
      setEvaluating((p) => ({ ...p, [task]: false }));
      setErrors((p) => ({
        ...p,
        [task]: `Текст слишком длинный: ${words} слов (максимум ${MAX_ESSAY_WORDS} слов).`,
      }));
      return;
    }
    const cfg = task === 'task1' ? variant.task1 : variant.task2;
    const activeSessionCode =
      (examSessionRef.current?.sessionCode ?? participant.sessionCode).trim().toUpperCase() || undefined;
    setEvaluating((p) => ({ ...p, [task]: true }));
    setErrors((p) => ({ ...p, [task]: null }));
    try {
      const payload = await evaluateEssayRequest({
        taskType: task,
        topicPrompt: cfg.prompt,
        tableDataText: cfg.dataText ?? '',
        essayText: text,
        wordCount: words,
        sessionCode: activeSessionCode,
      });
      if (!mountedRef.current) return;
      setResults((p) => ({ ...p, [task]: payload }));
    } catch (err: unknown) {
      if (!mountedRef.current) return;
      const message = err instanceof Error ? err.message : 'Неизвестная ошибка при проверке эссе.';
      setErrors((p) => ({ ...p, [task]: message }));
    } finally {
      if (mountedRef.current) {
        setEvaluating((p) => ({ ...p, [task]: false }));
      }
    }
  };

  const evaluateSequential = async (tasks: TaskType[]) => {
    if (tasks.length === 0 || !mountedRef.current) return;
    setEvaluating((p) => {
      const next = { ...p };
      for (const t of tasks) next[t] = true;
      return next;
    });
    if (tasks.length > 1) {
      const jitterMs = Math.floor(Math.random() * 3000);
      await new Promise<void>((resolve) => {
        jitterTimerRef.current = window.setTimeout(() => {
          jitterTimerRef.current = null;
          resolve();
        }, jitterMs);
      });
    }
    for (const t of tasks) {
      if (!mountedRef.current) return;
      await evaluate(t);
    }
  };

  const finishTest = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    markVariantSeen(SCOPE, variant.id);
    if (examSessionRef.current) {
      setSubmitted(true);
      examSessionRef.current.onCompleteSection(essaysRef.current);
      return;
    }
    setSubmitted(true);
    if (!disableWritingAi) {
      // последовательная проверка, чтобы не создавать двойную нагрузку на AI и счётчик сессии
      void evaluateSequential(['task1', 'task2']);
    }
  };

  // автосдача по окончании времени
  useEffect(() => {
    if (endsAt && !submitted && now >= endsAt) finishTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, endsAt, submitted]);

  // если страницу обновили после сдачи, а результата нет — повторяем проверку
  const resumed = useRef(false);
  useEffect(() => {
    if (isExam || disableWritingAi || resumed.current || !saved.submitted) return;
    resumed.current = true;
    const pending = (['task1', 'task2'] as const).filter((t) => !saved.results[t]);
    void evaluateSequential(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const secondsLeft = endsAt ? Math.max(0, Math.floor((endsAt - now) / 1000)) : DURATION_SEC;
  const words1 = countWords(essays.task1);
  const words2 = countWords(essays.task2);

  const start = async () => {
    const cleanCode = participant.sessionCode.trim().toUpperCase();
    if (cleanCode && !participant.studentName.trim()) {
      setPreStartError('При вводе кода сессии обязательно укажите имя и фамилию ученика.');
      return;
    }
    let sessionDisableAi = false;
    if (cleanCode) {
      setValidatingSession(true);
      const check = await validateSessionCode(cleanCode);
      setValidatingSession(false);
      if (!check.valid) {
        setPreStartError(check.error || 'Код сессии недействителен.');
        return;
      }
      if (check.session?.blockRepeat && hasSubmittedSessionOnDevice(cleanCode, 'mock-writing')) {
        setPreStartError(
          `В сессии «${cleanCode}» повторная сдача с одного устройства отключена преподавателем.`,
        );
        return;
      }
      sessionDisableAi = Boolean(check.session?.disableWritingAi);
      const locked = check.session?.fixedVariant?.writing;
      if (locked && locked !== variant.id) {
        onSwitchLockedVariant(locked, {
          participant: {
            studentName: participant.studentName.trim(),
            studentGroup: participant.studentGroup.trim(),
            sessionCode: cleanCode,
          },
          disableWritingAi: sessionDisableAi,
        });
        return;
      }
    }
    setDisableWritingAi(sessionDisableAi);
    setPreStartError(null);
    setEndsAt(Date.now() + DURATION_SEC * 1000);
  };

  const handleEssayChange = (task: TaskType, value: string) => {
    setEssays((prev) => {
      const next = { ...prev, [task]: value };
      if (!isExam) {
        try {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              variantId: variant.id,
              endsAt,
              essays: next,
              submitted,
              results,
              studentName: participant.studentName,
              studentGroup: participant.studentGroup,
              sessionCode: participant.sessionCode,
              disableWritingAi,
              tabSwitches: activityMetrics.tabSwitches,
              pasteCount: activityMetrics.pasteCount,
              pastedChars: activityMetrics.pastedChars,
            }),
          );
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const handleSubmit = () => {
    setConfirmingSubmit(true);
  };

  const restart = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    onRestart();
  };

  const shell =
    'min-h-screen overflow-x-hidden bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors';
  const card = 'rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-white/[0.12] dark:bg-[#1D1F23]';

  /* ---------- Стартовый экран (только для standalone Mock) ---------- */
  if (!isExam && !endsAt && !submitted) {
    return (
      <div className={`${shell} flex items-center justify-center p-6`}>
        <SurfaceCard className="max-w-lg w-full space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
                easy9band · Строгий экзамен
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-white">
                Mock Writing (Academic)
              </h1>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FocusModeButton compact />
              <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
            </div>
          </div>
          <ul className="space-y-2.5 text-base text-slate-700 dark:text-zinc-200">
            <li>• Случайный экзаменационный вариант: Task 1 (минимум 150 слов) и Task 2 (минимум 250 слов)</li>
            <li>• {variant.durationMinutes} минут на оба задания без паузы и подсказок (рекомендуем: 20 мин на Task 1 и 40 мин на Task 2)</li>
            <li>• Текст сохраняется автоматически, при перезагрузке страницы таймер не сбрасывается</li>
            <li>• По окончании времени работа сдаётся автоматически и проверяется по строгим критериям IELTS</li>
          </ul>
          <BandUpgradeTip filter="Writing" />
          <SchoolPreStartFields
            value={participant}
            onChange={(next) => {
              setParticipant(next);
              if (preStartError) setPreStartError(null);
            }}
            error={preStartError}
          />
          <div className="flex gap-3 pt-1">
            <AppButton
              variant="primary"
              size="lg"
              disabled={validatingSession}
              onClick={() => void start()}
              className="flex-1"
            >
              {validatingSession ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Проверяем код…</span>
                </>
              ) : (
                'Начать тест'
              )}
            </AppButton>
            <AppButton variant="secondary" size="lg" onClick={onExit}>
              Назад
            </AppButton>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  /* ---------- Результаты (только для standalone Mock) ---------- */
  if (submitted && !isExam) {
    const anyLoading = evaluating.task1 || evaluating.task2;
    const b1 = results.task1?.overallBand;
    const b2 = results.task2?.overallBand;
    const both = typeof b1 === 'number' && typeof b2 === 'number';
    const overall = both ? writingOverall(b1, b2) : null;
    const previousBand =
      overall !== null
        ? getPreviousBandForModule('writing', overall, `mock-writing:${variant.id}:${endsAt ?? 'done'}`)
        : null;

    const writingBars: ResultBreakdownBar[] =
      both && b1 !== undefined && b2 !== undefined
        ? [
            {
              label: 'Task 1 · Отчёт (33%)',
              valueLabel: `${fmtBand(b1)} / 9.0`,
              percent: Math.round((b1 / 9) * 100),
              toneBand: b1,
            },
            {
              label: 'Task 2 · Эссе (67%)',
              valueLabel: `${fmtBand(b2)} / 9.0`,
              percent: Math.round((b2 / 9) * 100),
              toneBand: b2,
            },
          ]
        : [];

    return (
      <div className={shell}>
        <AppHeader
          maxWidthClass="max-w-5xl"
          theme={theme}
          onToggleTheme={onToggleTheme}
          right={
            <div className="flex items-center gap-1.5 sm:gap-2">
              <AppButton variant="secondary" size="sm" onClick={restart} className="px-2.5 sm:px-3.5 text-xs sm:text-[13px]">
                <span className="sm:hidden">Новый</span>
                <span className="hidden sm:inline">Новый вариант</span>
              </AppButton>
              <AppButton variant="primary" size="sm" onClick={onExit} className="px-2.5 sm:px-3.5 text-xs sm:text-[13px]">
                В меню
              </AppButton>
            </div>
          }
        />

        <PageTransition transitionKey="mock-writing-results" className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
          {disableWritingAi && (
            <SurfaceCard className="space-y-3">
              <h2 className="font-editorial text-xl font-medium text-[#1F1B16] dark:text-[#EFE9DE]">
                Работы сданы на проверку преподавателю
              </h2>
              <p className="text-sm text-[#584F45] dark:text-[#ADA69B]">
                В этой школьной сессии автоматическая AI-проверка эссе отключена преподавателем. Оба текста (Task 1: {words1} сл., Task 2: {words2} сл.) отправлены в ведомость класса.
              </p>
              <SchoolSaveStatusBanner
                status={saveStatus}
                error={saveError}
                storageStatus={storageStatus}
                sessionCode={participant.sessionCode.trim().toUpperCase()}
                onRetry={() => void sendSchoolResult(0, 0, true)}
              />
            </SurfaceCard>
          )}

          {!disableWritingAi && anyLoading && !both && (
            <LoadingState label="Проверяем Task 1 и Task 2, это может занять до минуты…" />
          )}

          {!disableWritingAi && (['task1', 'task2'] as const).some((t) => !results[t] && !evaluating[t]) && (
            <SurfaceCard className="border-amber-500/40 bg-amber-50/50 dark:bg-amber-500/[0.08] space-y-3">
              {(['task1', 'task2'] as const).map(
                (t) =>
                  errors[t] &&
                  !evaluating[t] && (
                    <p key={t} className="text-sm sm:text-base text-red-700 dark:text-red-300">
                      <span className="font-semibold">{t === 'task1' ? 'Task 1' : 'Task 2'}:</span> {errors[t]}
                    </p>
                  ),
              )}
              <div className="flex flex-wrap gap-2">
                {(['task1', 'task2'] as const).map(
                  (t) =>
                    !results[t] &&
                    !evaluating[t] && (
                      <AppButton
                        key={t}
                        variant="primary"
                        size="sm"
                        onClick={() => void evaluate(t)}
                      >
                        Повторить проверку {t === 'task1' ? 'Task 1' : 'Task 2'}
                      </AppButton>
                    ),
                )}
              </div>
            </SurfaceCard>
          )}

          {both && overall !== null && b1 !== undefined && b2 !== undefined && (
            <>
              <ResultHeroCard
                title={`Результат Mock Writing · ${variant.title}`}
                badgeText="Task 1 (1/3) + Task 2 (2/3)"
                band={overall}
                previousBand={previousBand}
                bars={writingBars}
              />
              <SchoolSaveStatusBanner
                status={saveStatus}
                error={saveError}
                storageStatus={storageStatus}
                sessionCode={participant.sessionCode.trim().toUpperCase()}
                onRetry={() => void sendSchoolResult(b1, b2)}
              />
            </>
          )}

          {!disableWritingAi && (
            <>
              <div
                role="tablist"
                aria-label="Переключение заданий Writing"
                className="grid grid-cols-2 gap-1 rounded-[10px] border border-[#1F1B16]/12 bg-[#F2EDE3] p-1 dark:border-[#EFE9DE]/10 dark:bg-[#191815]"
              >
                {(['task1', 'task2'] as const).map((t) => {
                  const active = activeTask === t;
                  const res = results[t];
                  const isLoad = evaluating[t];
                  const hasErr = Boolean(errors[t]);
                  return (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTask(t)}
                      className={`flex items-center justify-between gap-2 rounded-[7px] px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-xs dark:bg-[#262421] dark:text-[#EFE9DE]'
                          : 'text-[#584F45] hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE]'
                      }`}
                    >
                      <span>{t === 'task1' ? 'Task 1 · Отчёт' : 'Task 2 · Эссе'}</span>
                      <span className="font-mono-tabular text-xs shrink-0">
                        {isLoad ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin inline" />
                        ) : res ? (
                          `Band ${res.overallBand.toFixed(1)}`
                        ) : hasErr ? (
                          <span className="text-[#8F1D22] dark:text-[#DF6C70]">Ошибка</span>
                        ) : (
                          '—'
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <EvaluationPanel
                taskType={activeTask}
                wordCount={activeTask === 'task1' ? words1 : words2}
                isLoading={evaluating[activeTask]}
                error={errors[activeTask]}
                result={results[activeTask]}
                resultsByTask={results}
                hidePreviousDelta={both}
                dedupeKey={`mock-writing:${variant.id}:${endsAt ?? 'done'}`}
                onSelectTask={setActiveTask}
                onRetry={() => void evaluate(activeTask)}
              />
            </>
          )}

          <FeedbackForm
            context="mock-writing"
            contrastMode={theme === 'dark' ? 'white-on-black' : 'black-on-white'}
          />
        </PageTransition>
      </div>
    );
  }

  /* ---------- Сам тест ---------- */
  const cfg = activeTask === 'task1' ? variant.task1 : variant.task2;
  const words = activeTask === 'task1' ? words1 : words2;
  const min = MIN_WORDS[activeTask];
  const timerLow = secondsLeft <= 300;

  const exceedsLimit = words > MAX_ESSAY_WORDS;
  const anyExceedsLimit = words1 > MAX_ESSAY_WORDS || words2 > MAX_ESSAY_WORDS;
  const show20MinCue =
    !dismissed20MinCue &&
    activeTask === 'task1' &&
    endsAt !== null &&
    secondsLeft <= 40 * 60 &&
    secondsLeft > 5 * 60 &&
    words2 < 30;

  return (
    <div className={`${shell} flex h-[100dvh] flex-col`}>
      {!isFocusMode && (
      <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#161513] px-3 sm:px-5 py-2.5 sm:py-3">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#584F45] dark:text-[#ADA69B]">
          <BrandLogo className="hidden sm:inline" />
          <span className="hidden sm:inline text-[#6C6357] dark:text-[#90897E]">· Writing</span>
          <span
            aria-live="polite"
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-normal ${
              justSaved
                ? 'border-[#1F7A4A]/40 bg-[#1F7A4A]/10 text-[#1F7A4A] dark:text-[#4CC38A] font-medium'
                : 'border-[#1F1B16]/12 bg-[#F2EDE3] text-[#6C6357] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] dark:text-[#90897E]'
            }`}
          >
            <Check className="h-3 w-3" />
            <span>Сохранено{savedTime ? ` · ${savedTime}` : ''}</span>
          </span>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-[8px] border px-3 py-1 font-mono-tabular text-sm sm:text-base font-medium ${
            timerLow
              ? 'border-[#8F1D22]/40 bg-[#8F1D22]/10 text-[#8F1D22] dark:border-[#DF6C70]/45 dark:bg-[#DF6C70]/15 dark:text-[#DF6C70]'
              : 'border-[#1F1B16]/14 bg-[#F2EDE3] text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#EFE9DE]'
          }`}
        >
          <Clock className="h-4 w-4" />
          {fmtTime(secondsLeft)}
        </div>

        <div className="flex items-center gap-2">
          <div
            className="hidden sm:inline-flex items-center rounded-[6px] border border-[#1F1B16]/14 bg-[#F2EDE3] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] p-0.5"
            aria-label="Размер шрифта"
          >
            {(['sm', 'md', 'lg'] as const).map((sz, i) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                className={`px-2 py-0.5 rounded-[4px] font-mono-tabular text-[11px] font-medium cursor-pointer transition-colors ${
                  fontSize === sz
                    ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                    : 'text-[#584F45] hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE]'
                }`}
              >
                {i === 0 ? 'A−' : i === 1 ? 'A' : 'A+'}
              </button>
            ))}
          </div>
          <FocusModeButton />
          <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-[8px] bg-[#1F1B16] px-3.5 sm:px-4 h-9 text-xs sm:text-sm font-medium text-[#FDFBF7] hover:bg-[#342D25] dark:bg-[#EFE9DE] dark:text-[#161513] dark:hover:bg-white cursor-pointer whitespace-nowrap transition-colors"
          >
            Сдать работу
          </button>
        </div>
      </header>
      )}

      {!isFocusMode && show20MinCue && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/40 bg-amber-50/90 dark:border-amber-500/30 dark:bg-amber-500/12 px-4 py-2 text-xs text-amber-950 dark:text-amber-200">
          <span>
            <strong>Ориентир тайминга (40:00 осталось):</strong> прошло 20 минут — рекомендуем перейти к Task 2 (он даёт 2/3 балла Writing).
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTask('task2');
                setDismissed20MinCue(true);
              }}
              className="rounded-[5px] bg-[#1F1B16] px-2.5 py-1 font-medium text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513] cursor-pointer"
            >
              К Task 2
            </button>
            <button
              type="button"
              onClick={() => setDismissed20MinCue(true)}
              className="underline opacity-75 hover:opacity-100 cursor-pointer"
            >
              Скрыть
            </button>
          </div>
        </div>
      )}

      {!isFocusMode && (
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 border-b border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] px-3 sm:px-4 py-2.5 sm:py-3">
        {(['task1', 'task2'] as const).map((t) => {
          const active = t === activeTask;
          const count = t === 'task1' ? words1 : words2;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTask(t)}
              className={`flex w-full items-center justify-center gap-2 sm:gap-3 rounded-[8px] border px-3 sm:px-4 py-2.5 text-sm sm:text-base font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#1F1B16] bg-[#1F1B16] text-[#FDFBF7] dark:border-[#EFE9DE] dark:bg-[#EFE9DE] dark:text-[#161513]'
                  : 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#ADA69B] dark:hover:bg-[#262421]'
              }`}
            >
              <span>{t === 'task1' ? 'Task 1' : 'Task 2'}</span>
              <span
                className={`font-mono-tabular text-xs font-medium ${
                  active ? 'opacity-80' : 'text-[#6C6357] dark:text-[#90897E]'
                }`}
              >
                {count} слов
              </span>
            </button>
          );
        })}
      </div>
      )}

      {/* Мобильный переключатель Задание / Ответ (< lg) */}
      <div className="grid grid-cols-2 gap-1 border-b border-slate-200 bg-slate-50 p-1.5 lg:hidden dark:border-white/[0.08] dark:bg-[#0D0D10]">
        <button
          type="button"
          onClick={() => setMobilePane('prompt')}
          className={`rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mobilePane === 'prompt'
              ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.12] dark:text-zinc-100'
              : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400'
          }`}
        >
          Задание
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('editor')}
          className={`rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mobilePane === 'editor'
              ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.12] dark:text-zinc-100'
              : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400'
          }`}
        >
          Ответ ({words} слов)
        </button>
      </div>

      <main className="grid flex-1 min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden font-reading">
        <section
          className={`bg-[#FDFBF7] dark:bg-[#181715] p-5 sm:p-8 space-y-4 lg:overflow-y-auto lg:border-r border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 ${
            mobilePane === 'prompt' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="mx-auto max-w-[66ch] space-y-4">
            <h2 className="text-xl font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
              {activeTask === 'task1' ? 'Writing Task 1' : 'Writing Task 2'}
            </h2>
            <p className="whitespace-pre-line text-[16px] leading-[1.78] text-[#1F1B16] dark:text-[#E8E2D8]">
              {cfg.prompt}
            </p>
            {cfg.imageSrc && (
              <div className="relative group w-full max-w-2xl">
                <button
                  type="button"
                  onClick={() => setZoomedImage({ src: cfg.imageSrc!, alt: cfg.imageAlt ?? '' })}
                  aria-label="Увеличить изображение задания"
                  className="block w-full overflow-hidden rounded-xl border border-[#1F1B16]/12 bg-white p-1.5 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F1D22]"
                >
                  <img
                    src={cfg.imageSrc}
                    alt={cfg.imageAlt ?? ''}
                    className="block w-full h-auto min-h-[180px] object-contain rounded-lg"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomedImage({ src: cfg.imageSrc!, alt: cfg.imageAlt ?? '' })}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#584F45] hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE] cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Открыть график / схему крупнее</span>
                </button>
              </div>
            )}
            <p className="text-sm text-[#584F45] dark:text-[#ADA69B]">
              {activeTask === 'task1'
                ? 'Write at least 150 words.'
                : 'Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.'}
            </p>

            <button
              type="button"
              onClick={() => setMobilePane('editor')}
              className="lg:hidden w-full rounded-xl bg-[#1F1B16] dark:bg-[#EFE9DE] px-4 py-2.5 text-xs font-medium text-[#FDFBF7] dark:text-[#161513] cursor-pointer"
            >
              Перейти к написанию ответа
            </button>
          </div>
        </section>

        <section
          className={`flex-col bg-[#F7F4EE] dark:bg-[#141311] p-4 sm:p-8 lg:overflow-hidden ${
            mobilePane === 'editor' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <textarea
            value={essays[activeTask]}
            onChange={(e) => handleEssayChange(activeTask, e.target.value)}
            onPaste={(e) => {
              const pastedText = e.clipboardData?.getData('text') ?? '';
              if (!pastedText.trim()) return;
              if (isExam) {
                examSessionRef.current?.onEssayPaste?.(pastedText);
              } else {
                recordPaste(pastedText);
              }
            }}
            spellCheck={false}
            placeholder="Пишите ответ здесь…"
            className={`font-reading min-h-[320px] flex-1 w-full resize-none rounded-xl border border-[#1F1B16]/16 bg-[#FDFBF7] p-5 text-[#1F1B16] placeholder:text-[#6C6357] focus:border-[#8F1D22] focus:outline-none dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] dark:text-[#E8E2D8] dark:placeholder:text-[#90897E] dark:focus:border-[#DF6C70] ${
              fontSize === 'sm'
                ? 'text-[14.5px] leading-[1.7]'
                : fontSize === 'lg'
                  ? 'text-[18.5px] leading-[1.82]'
                  : 'text-[16px] leading-[1.78]'
            }`}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <p
              className={`font-mono-tabular ${
                exceedsLimit ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              {words} / {min}+ слов{exceedsLimit ? ` (макс. ${MAX_ESSAY_WORDS})` : ''}
            </p>
            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-zinc-400">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Автосохранение активно
            </span>
          </div>
        </section>
      </main>

      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-auto rounded-2xl bg-white p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              aria-label="Закрыть просмотр"
              className="absolute right-3 top-3 rounded-lg border border-slate-300 bg-white/90 p-1.5 text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={zoomedImage.src} alt={zoomedImage.alt} className="mx-auto max-h-[82vh] w-auto object-contain" />
          </div>
        </div>
      )}

      {confirmingSubmit && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className={`${card} max-w-sm w-full p-6 space-y-4 shadow-xl`}>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-zinc-100">
              {anyExceedsLimit ? 'Превышен лимит слов' : 'Сдать работу?'}
            </h2>
            {anyExceedsLimit ? (
              <p className="text-sm text-rose-700 dark:text-rose-300 leading-relaxed">
                {words1 > MAX_ESSAY_WORDS
                  ? `Task 1 содержит ${words1} слов (максимум ${MAX_ESSAY_WORDS}). `
                  : ''}
                {words2 > MAX_ESSAY_WORDS
                  ? `Task 2 содержит ${words2} слов (максимум ${MAX_ESSAY_WORDS}). `
                  : ''}
                Сократите текст до {MAX_ESSAY_WORDS} слов, иначе AI-проверка не сможет его принять.
              </p>
            ) : (
              <p className="text-sm text-slate-700 dark:text-zinc-300">
                Вернуться к редактированию текста после отправки на проверку будет нельзя.
              </p>
            )}
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmingSubmit(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-white/[0.14] dark:text-zinc-200 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                {anyExceedsLimit ? 'Вернуться и сократить' : 'Отмена'}
              </button>
              {!anyExceedsLimit && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingSubmit(false);
                    finishTest();
                  }}
                  className="rounded-lg bg-[#1F1B16] px-4 py-2 text-sm font-medium text-[#FDFBF7] hover:bg-[#342D25] dark:bg-[#EFE9DE] dark:text-[#161513] cursor-pointer"
                >
                  Сдать и проверить
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Минималистичная плавающая капсула выхода из режима концентрации */}
      <FocusFloatingPill>
        <div className="flex items-center gap-0.5">
          {(['task1', 'task2'] as const).map((t, i) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTask(t)}
              className={`rounded-full px-2 py-0.5 font-mono-tabular text-[11px] font-semibold cursor-pointer transition-colors ${
                t === activeTask
                  ? 'bg-[#8F1D22] text-white dark:bg-[#DF6C70] dark:text-[#161513]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              T{i + 1}
            </button>
          ))}
        </div>
        <span
          className={`font-mono-tabular text-[11px] font-semibold px-1.5 border-l border-current/15 ${
            timerLow ? 'text-[#8F1D22] dark:text-[#DF6C70]' : ''
          }`}
        >
          {fmtTime(secondsLeft)}
        </span>
        <button
          type="button"
          onClick={handleSubmit}
          className="rounded-full bg-[#1F1B16] px-2.5 py-0.5 text-[11px] font-semibold text-[#FDFBF7] hover:bg-[#342D25] dark:bg-[#EFE9DE] dark:text-[#161513] dark:hover:bg-[#E2DBCD] cursor-pointer"
        >
          Сдать
        </button>
      </FocusFloatingPill>
    </div>
  );
}
