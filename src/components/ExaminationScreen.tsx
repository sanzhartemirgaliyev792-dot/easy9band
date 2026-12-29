import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Headphones,
  KeyRound,
  Loader2,
  PenTool,
  Printer,
  RotateCcw,
  User,
  XCircle,
} from 'lucide-react';
import { ListeningTest, type ListeningExamGrade } from './ListeningTest';
import { useFocusMode } from '../lib/focusMode';
import {
  LISTENING_START_GRACE_SEC,
  MOCK_LISTENING_VARIANTS_META,
  getListeningAudioDurationSec,
  getListeningWindowMs,
} from '../data/mockListeningMeta';
import { MockReading } from '../mock/reading/MockReading';
import {
  READING_VARIANT_IDS,
  type MockReadingGradeResult,
} from '../mock/reading/types';
import { MockWriting } from '../mock/writing/MockWriting';
import { WRITING_VARIANTS } from '../mock/writing/variants';
import { EvaluationPanel } from './EvaluationPanel';
import { BandConversionTable } from './BandConversionTable';
import { FeedbackForm } from './FeedbackForm';
import { ResultHeroCard } from './ResultHeroCard';
import { SchoolSaveStatusBanner } from './SchoolExamWidgets';
import { FocusModeButton } from './FocusModeControls';
import { ThemeToggleButton } from './ThemeToggleButton';
import {
  AppButton,
  AppHeader,
  BrandLogo,
  LoadingState,
  PageTransition,
  SurfaceCard,
} from './ui/DesignSystem';
import { MAX_ESSAY_WORDS, MIN_ESSAY_WORDS, evaluateEssayRequest } from '../lib/evaluateClient';
import { EXAM_STORAGE_KEY, hasActiveExamination } from '../lib/examStorage';
import {
  formatBandValue,
  getPreviousBandForModule,
  recordAttempt,
  recordQuestionOutcomes,
  type QuestionCategory,
} from '../lib/progress';
import { examOverallBand, roundToHalfBand } from '../lib/scoring';
import {
  hasSubmittedSessionOnDevice,
  submitSchoolResult,
  validateSessionCode,
  type LiveTestStage,
  type StorageStatus,
} from '../lib/schoolClient';
import { useActivityTracker, useBeforeUnload } from '../lib/useExamProtection';
import { useLiveProgressReporter } from '../lib/useLiveProgress';
import { markVariantSeen, pickVariant } from '../lib/variantPicker';
import type { EvaluationResult, TaskType } from '../types/ielts';

export { EXAM_STORAGE_KEY, hasActiveExamination };

const READING_DURATION_MS = 60 * 60 * 1000;
const WRITING_DURATION_MS = 60 * 60 * 1000;

export type ExamStage =
  | 'setup'
  | 'listening'
  | 'pause_reading'
  | 'reading'
  | 'pause_writing'
  | 'writing'
  | 'results';

interface StudentInfo {
  fullName: string;
  group: string;
  sessionCode: string;
}

interface ExamIntegrityMetrics {
  tabSwitches: number;
  pasteCount: number;
  pastedChars: number;
}

interface ExaminationState {
  stage: ExamStage;
  student: StudentInfo;
  disableWritingAi?: boolean;
  startedAt: number | null;
  completedAt: number | null;
  sectionEndsAt: number | null;
  listeningAudioStartedAt: number | null;
  listeningVariantId: string;
  readingVariantId: string;
  writingVariantId: string;
  listeningAnswers: Record<number, string>;
  listeningFlagged: Record<number, boolean>;
  listeningGrade: ListeningExamGrade | null;
  readingAnswers: Record<number, string>;
  readingFlagged: Record<number, boolean>;
  readingHighlights: Record<string, string[]>;
  readingGrade: MockReadingGradeResult | null;
  writingEssays: Record<TaskType, string>;
  writingResults: Record<TaskType, EvaluationResult | null>;
  integrity: ExamIntegrityMetrics;
}

const ACTIVE_STAGES: ExamStage[] = [
  'listening',
  'pause_reading',
  'reading',
  'pause_writing',
  'writing',
];

function createEmptyExamState(): ExaminationState {
  return {
    stage: 'setup',
    student: { fullName: '', group: '', sessionCode: '' },
    disableWritingAi: false,
    startedAt: null,
    completedAt: null,
    sectionEndsAt: null,
    listeningAudioStartedAt: null,
    listeningVariantId: pickVariant('mock-listening', MOCK_LISTENING_VARIANTS_META).id,
    readingVariantId: pickVariant(
      'mock-reading',
      READING_VARIANT_IDS.map((id) => ({ id })),
    ).id,
    writingVariantId: pickVariant('mock-writing', WRITING_VARIANTS).id,
    listeningAnswers: {},
    listeningFlagged: {},
    listeningGrade: null,
    readingAnswers: {},
    readingFlagged: {},
    readingHighlights: {},
    readingGrade: null,
    writingEssays: { task1: '', task2: '' },
    writingResults: { task1: null, task2: null },
    integrity: { tabSwitches: 0, pasteCount: 0, pastedChars: 0 },
  };
}

export function loadExaminationState(): ExaminationState | null {
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ExaminationState>;
    const base = createEmptyExamState();
    const isSetup = !parsed.stage || parsed.stage === 'setup';
    return {
      ...base,
      ...parsed,
      ...(isSetup
        ? {
            listeningVariantId: base.listeningVariantId,
            readingVariantId: base.readingVariantId,
            writingVariantId: base.writingVariantId,
          }
        : {}),
      student: { ...base.student, ...(parsed.student ?? {}) },
      integrity: { ...base.integrity, ...(parsed.integrity ?? {}) },
      writingEssays: { ...base.writingEssays, ...(parsed.writingEssays ?? {}) },
      writingResults: { ...base.writingResults, ...(parsed.writingResults ?? {}) },
    };
  } catch {
    return null;
  }
}

function saveExaminationState(state: ExaminationState) {
  try {
    localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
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

function writingOverall(task1: number, task2: number): number {
  return roundToHalfBand((task1 + 2 * task2) / 3);
}

export function ExaminationScreen({
  onExit,
  theme,
  onToggleTheme,
  developerToken = null,
  initialSessionCode = '',
}: {
  onExit: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  developerToken?: string | null;
  initialSessionCode?: string;
}) {
  const [localTheme, setLocalTheme] = useState<'light' | 'dark'>('light');
  const activeTheme = theme ?? localTheme;
  const handleToggleTheme =
    onToggleTheme ?? (() => setLocalTheme((prev) => (prev === 'dark' ? 'light' : 'dark')));
  const { isFocusMode } = useFocusMode();

  const [state, setState] = useState<ExaminationState>(() => {
    const saved = loadExaminationState();
    const cleanIncoming = initialSessionCode.trim().toUpperCase();
    if (
      saved &&
      saved.stage === 'results' &&
      cleanIncoming &&
      saved.student.sessionCode.trim().toUpperCase() !== cleanIncoming
    ) {
      try {
        localStorage.removeItem(EXAM_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return createEmptyExamState();
    }
    if (saved) return saved;
    return createEmptyExamState();
  });
  const [nameInput, setNameInput] = useState(state.student.fullName);
  const [groupInput, setGroupInput] = useState(state.student.group);
  const [sessionCodeInput, setSessionCodeInput] = useState(
    () => initialSessionCode.trim().toUpperCase() || state.student.sessionCode,
  );

  useEffect(() => {
    const clean = initialSessionCode.trim().toUpperCase();
    if (clean && state.stage === 'setup') {
      setSessionCodeInput(clean);
    }
  }, [initialSessionCode, state.stage]);
  const [nameError, setNameError] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [validatingSession, setValidatingSession] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);

  const [writingEvalLoading, setWritingEvalLoading] = useState<Record<TaskType, boolean>>({
    task1: false,
    task2: false,
  });
  const [writingEvalError, setWritingEvalError] = useState<Record<TaskType, string | null>>({
    task1: null,
    task2: null,
  });
  const [reviewTab, setReviewTab] = useState<'listening' | 'reading' | 'writing'>('listening');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [activeWritingTask, setActiveWritingTask] = useState<TaskType>('task1');
  const [copiedReport, setCopiedReport] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const evalTriggeredRef = useRef<Record<TaskType, boolean>>({ task1: false, task2: false });
  const schoolResultSentRef = useRef<string | null>(null);
  const preliminarySentRef = useRef<string | null>(null);

  const isInActiveSection =
    state.stage === 'listening' || state.stage === 'reading' || state.stage === 'writing';
  const {
    metrics: activityMetrics,
    recordPaste: recordExamEssayPaste,
    resetMetrics: resetActivityMetrics,
  } = useActivityTracker(isInActiveSection, state.integrity);

  useBeforeUnload(state.stage === 'pause_reading' || state.stage === 'pause_writing');

  useEffect(() => {
    if (!isInActiveSection) return;
    setState((prev) => {
      if (
        activityMetrics.tabSwitches <= prev.integrity.tabSwitches &&
        activityMetrics.pasteCount <= prev.integrity.pasteCount &&
        activityMetrics.pastedChars <= prev.integrity.pastedChars
      ) {
        return prev;
      }
      return {
        ...prev,
        integrity: {
          tabSwitches: Math.max(prev.integrity.tabSwitches, activityMetrics.tabSwitches),
          pasteCount: Math.max(prev.integrity.pasteCount, activityMetrics.pasteCount),
          pastedChars: Math.max(prev.integrity.pastedChars, activityMetrics.pastedChars),
        },
      };
    });
  }, [
    isInActiveSection,
    activityMetrics.tabSwitches,
    activityMetrics.pasteCount,
    activityMetrics.pastedChars,
  ]);

  useEffect(() => {
    saveExaminationState(state);
  }, [state]);

  const liveStage: LiveTestStage =
    state.stage === 'results'
      ? 'completed'
      : state.stage === 'setup'
        ? 'listening'
        : state.stage;

  const liveDetail =
    state.stage === 'listening'
      ? 'Listening · Этап 1 из 3'
      : state.stage === 'pause_reading'
        ? 'Пауза перед Reading'
        : state.stage === 'reading'
          ? 'Reading · Этап 2 из 3'
          : state.stage === 'pause_writing'
            ? 'Пауза перед Writing'
            : state.stage === 'writing'
              ? 'Writing · Этап 3 из 3'
              : 'Экзамен завершён';

  useLiveProgressReporter({
    enabled: state.stage !== 'setup' && Boolean(state.startedAt),
    sessionCode: state.student.sessionCode,
    attemptKey: `exam-${state.startedAt ?? 0}`,
    studentName: state.student.fullName,
    studentGroup: state.student.group,
    mode: 'examination',
    stage: liveStage,
    detail: liveDetail,
    sectionEndsAt:
      state.stage === 'listening' || state.stage === 'reading' || state.stage === 'writing'
        ? state.sectionEndsAt
        : null,
    startedAt: state.startedAt ?? Date.now(),
    tabSwitches: state.integrity.tabSwitches,
    pasteCount: state.integrity.pasteCount,
  });

  const evaluateWritingTask = useCallback(async (task: TaskType) => {
    const current = stateRef.current;
    if (current.writingResults[task]) {
      setWritingEvalLoading((p) => ({ ...p, [task]: false }));
      return;
    }

    const essayText = current.writingEssays[task] ?? '';
    const words = countWords(essayText);

    if (words < MIN_ESSAY_WORDS) {
      setWritingEvalLoading((p) => ({ ...p, [task]: false }));
      setState((prev) => ({
        ...prev,
        writingResults: { ...prev.writingResults, [task]: zeroEvaluation(task) },
      }));
      return;
    }

    if (words > MAX_ESSAY_WORDS) {
      setWritingEvalLoading((p) => ({ ...p, [task]: false }));
      setWritingEvalError((p) => ({
        ...p,
        [task]: `Текст превышает лимит ${MAX_ESSAY_WORDS} слов (${words} слов) и не может быть проверен.`,
      }));
      return;
    }

    const variant =
      WRITING_VARIANTS.find((v) => v.id === current.writingVariantId) ?? WRITING_VARIANTS[0];
    const cfg = task === 'task1' ? variant.task1 : variant.task2;

    setWritingEvalLoading((p) => ({ ...p, [task]: true }));
    setWritingEvalError((p) => ({ ...p, [task]: null }));

    try {
      const payload = await evaluateEssayRequest({
        taskType: task,
        topicPrompt: cfg.prompt,
        tableDataText: cfg.dataText ?? '',
        essayText,
        wordCount: words,
        sessionCode: current.student.sessionCode || undefined,
      });
      setState((prev) => ({
        ...prev,
        writingResults: { ...prev.writingResults, [task]: payload },
      }));
    } catch (err) {
      evalTriggeredRef.current[task] = false;
      setWritingEvalError((p) => ({
        ...p,
        [task]: err instanceof Error ? err.message : 'Не удалось проверить эссе.',
      }));
    } finally {
      setWritingEvalLoading((p) => ({ ...p, [task]: false }));
    }
  }, []);

  // Последовательная автоматическая проверка Task 1 и Task 2 на экране результатов с джиттером 0–3.5с
  useEffect(() => {
    if (state.stage !== 'results' || state.disableWritingAi) return;
    const pending = (['task1', 'task2'] as const).filter(
      (task) => !stateRef.current.writingResults[task] && !evalTriggeredRef.current[task],
    );
    if (pending.length === 0) return;

    for (const task of pending) {
      evalTriggeredRef.current[task] = true;
    }
    setWritingEvalLoading((p) => {
      const next = { ...p };
      for (const task of pending) next[task] = true;
      return next;
    });

    let cancelled = false;
    const jitterMs = Math.floor(Math.random() * 3500);
    let timerId: number | undefined;
    void (async () => {
      if (jitterMs > 0) {
        await new Promise<void>((resolve) => {
          timerId = window.setTimeout(resolve, jitterMs);
        });
      }
      for (const task of pending) {
        if (cancelled) return;
        await evaluateWritingTask(task);
      }
    })();

    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
      for (const task of pending) {
        if (!stateRef.current.writingResults[task]) {
          evalTriggeredRef.current[task] = false;
        }
      }
      setWritingEvalLoading((p) => {
        const next = { ...p };
        for (const task of pending) {
          if (!stateRef.current.writingResults[task]) {
            next[task] = false;
          }
        }
        return next;
      });
    };
  }, [state.stage, state.disableWritingAi, evaluateWritingTask]);

  // Предварительное сохранение Listening + Reading сразу при завершении Writing (обновится после проверки эссе)
  useEffect(() => {
    if (
      state.stage !== 'results' ||
      state.disableWritingAi ||
      !state.startedAt ||
      !state.listeningGrade ||
      !state.readingGrade
    ) {
      return;
    }
    const cleanCode = state.student.sessionCode.trim().toUpperCase();
    if (!cleanCode) return;
    const prelimKey = `exam-prelim:${state.startedAt}`;
    if (preliminarySentRef.current === prelimKey) return;
    if (state.writingResults.task1 && state.writingResults.task2) return;

    preliminarySentRef.current = prelimKey;
    const lg = state.listeningGrade;
    const rg = state.readingGrade;
    const wrongCount = Math.max(0, lg.total - lg.raw) + Math.max(0, rg.total - rg.score);
    const w1 = countWords(state.writingEssays.task1 ?? '');
    const w2 = countWords(state.writingEssays.task2 ?? '');
    const prelimOverall = roundToHalfBand((lg.band + rg.band) / 2);

    void submitSchoolResult({
      dedupeKey: `exam:${state.startedAt}`,
      studentName: state.student.fullName.trim() || 'Ученик (без имени)',
      studentGroup: state.student.group.trim(),
      sessionCode: cleanCode,
      mode: 'examination',
      completedAt: new Date(state.completedAt ?? Date.now()).toISOString(),
      bands: {
        listening: lg.band,
        reading: rg.band,
        overall: prelimOverall,
      },
      summary: {
        listeningRaw: `${lg.raw}/${lg.total}`,
        readingRaw: `${rg.score}/${rg.total}`,
        wrongCount,
        totalQuestions: lg.total + rg.total,
        wordCounts: { task1: w1, task2: w2 },
        summaryText: state.disableWritingAi
          ? `L ${lg.raw}/${lg.total} (${formatBandValue(lg.band)}) · R ${rg.score}/${rg.total} (${formatBandValue(rg.band)}) · Writing на проверке преподавателя (${w1}/${w2} слов)`
          : `L ${lg.raw}/${lg.total} (${formatBandValue(lg.band)}) · R ${rg.score}/${rg.total} (${formatBandValue(rg.band)}) · Writing проверяется (${w1}/${w2} слов)`,
      },
      integrity: {
        tabSwitches: state.integrity.tabSwitches,
        pasteCount: state.integrity.pasteCount,
        pastedChars: state.integrity.pastedChars,
      },
      essays: {
        task1: state.writingEssays.task1,
        task2: state.writingEssays.task2,
      },
      wrongQuestions: {
        listeningVariantId: state.listeningVariantId,
        listeningWrong: lg.perQuestion.filter((q) => !q.correct).map((q) => q.n),
        readingVariantId: state.readingVariantId,
        readingWrong: rg.perQuestion.filter((q) => !q.correct).map((q) => q.n),
      },
    });
  }, [
    state.stage,
    state.disableWritingAi,
    state.startedAt,
    state.completedAt,
    state.listeningGrade,
    state.readingGrade,
    state.listeningVariantId,
    state.readingVariantId,
    state.student.fullName,
    state.student.group,
    state.student.sessionCode,
    state.writingEssays.task1,
    state.writingEssays.task2,
    state.writingResults.task1,
    state.writingResults.task2,
    state.integrity.tabSwitches,
    state.integrity.pasteCount,
    state.integrity.pastedChars,
  ]);

  const writingBand =
    state.writingResults.task1 && state.writingResults.task2
      ? writingOverall(state.writingResults.task1.overallBand, state.writingResults.task2.overallBand)
      : null;

  const manualWritingComplete = Boolean(
    state.stage === 'results' &&
      state.disableWritingAi &&
      state.listeningGrade &&
      state.readingGrade,
  );

  const allCompleted = Boolean(
    state.stage === 'results' &&
      state.listeningGrade &&
      state.readingGrade &&
      state.writingResults.task1 &&
      state.writingResults.task2 &&
      writingBand !== null,
  );

  const overallBand =
    allCompleted && state.listeningGrade && state.readingGrade && writingBand !== null
      ? examOverallBand(state.listeningGrade.band, state.readingGrade.band, writingBand)
      : manualWritingComplete && state.listeningGrade && state.readingGrade
        ? roundToHalfBand((state.listeningGrade.band + state.readingGrade.band) / 2)
        : null;

  const sendExamSchoolResult = useCallback(async () => {
    const current = stateRef.current;
    const lg = current.listeningGrade;
    const rg = current.readingGrade;
    const t1 = current.writingResults.task1;
    const t2 = current.writingResults.task2;
    if (!current.startedAt || !lg || !rg) return;
    if (!current.disableWritingAi && (!t1 || !t2)) return;
    const wBand = t1 && t2 ? writingOverall(t1.overallBand, t2.overallBand) : undefined;
    const overall =
      wBand !== undefined
        ? examOverallBand(lg.band, rg.band, wBand)
        : roundToHalfBand((lg.band + rg.band) / 2);
    const wrongCount = Math.max(0, lg.total - lg.raw) + Math.max(0, rg.total - rg.score);
    const w1 = countWords(current.writingEssays.task1 ?? '');
    const w2 = countWords(current.writingEssays.task2 ?? '');
    setSaveStatus('saving');
    setSaveError(null);
    const res = await submitSchoolResult({
      dedupeKey: `exam:${current.startedAt}`,
      studentName: current.student.fullName.trim() || 'Ученик (без имени)',
      studentGroup: current.student.group.trim(),
      sessionCode: current.student.sessionCode.trim().toUpperCase(),
      mode: 'examination',
      completedAt: new Date(current.completedAt ?? Date.now()).toISOString(),
      bands: {
        listening: lg.band,
        reading: rg.band,
        ...(wBand !== undefined ? { writing: wBand } : {}),
        ...(t1 ? { writingTask1: t1.overallBand } : {}),
        ...(t2 ? { writingTask2: t2.overallBand } : {}),
        overall,
      },
      summary: {
        listeningRaw: `${lg.raw}/${lg.total}`,
        readingRaw: `${rg.score}/${rg.total}`,
        wrongCount,
        totalQuestions: lg.total + rg.total,
        wordCounts: { task1: w1, task2: w2 },
        summaryText:
          wBand !== undefined
            ? `L ${lg.raw}/${lg.total} (${formatBandValue(lg.band)}) · R ${rg.score}/${rg.total} (${formatBandValue(rg.band)}) · W ${formatBandValue(wBand)} · Ошибок в тестах: ${wrongCount}`
            : `L ${lg.raw}/${lg.total} (${formatBandValue(lg.band)}) · R ${rg.score}/${rg.total} (${formatBandValue(rg.band)}) · Эссе сданы преподавателю (${w1}/${w2} сл.)`,
      },
      integrity: {
        tabSwitches: current.integrity.tabSwitches,
        pasteCount: current.integrity.pasteCount,
        pastedChars: current.integrity.pastedChars,
      },
      essays: {
        task1: current.writingEssays.task1,
        task2: current.writingEssays.task2,
        ...(t1?.examinerSummary ? { task1Summary: t1.examinerSummary } : {}),
        ...(t2?.examinerSummary ? { task2Summary: t2.examinerSummary } : {}),
        ...(t1?.criteria?.length
          ? { task1Criteria: t1.criteria.map((c) => ({ name: c.name, band: c.band })) }
          : {}),
        ...(t2?.criteria?.length
          ? { task2Criteria: t2.criteria.map((c) => ({ name: c.name, band: c.band })) }
          : {}),
      },
      wrongQuestions: {
        listeningVariantId: current.listeningVariantId,
        listeningWrong: lg.perQuestion.filter((q) => !q.correct).map((q) => q.n),
        readingVariantId: current.readingVariantId,
        readingWrong: rg.perQuestion.filter((q) => !q.correct).map((q) => q.n),
      },
    });
    if (res.ok) {
      setSaveStatus('saved');
      setStorageStatus(res.storageStatus ?? null);
    } else {
      setSaveStatus('error');
      setSaveError(res.error ?? 'Не удалось сохранить результат.');
    }
  }, []);

  const examMistakesRecordedRef = useRef<string | null>(null);

  // Запись завершённого полного экзамена в общую статистику Home, книгу ошибок и журнал учителя
  useEffect(() => {
    if (
      (!allCompleted && !manualWritingComplete) ||
      !state.startedAt ||
      !state.listeningGrade ||
      !state.readingGrade
    ) {
      return;
    }
    const stamp = state.startedAt;
    const studentTag = state.student.fullName ? ` (${state.student.fullName})` : '';
    const listeningAttempt = recordAttempt({
      dedupeKey: `exam-l:${stamp}`,
      module: 'listening',
      mode: 'mock',
      band: state.listeningGrade.band,
      raw: state.listeningGrade.raw,
      total: state.listeningGrade.total,
      label: `Examination · Listening${studentTag}`,
    });
    const readingAttempt = recordAttempt({
      dedupeKey: `exam-r:${stamp}`,
      module: 'reading',
      mode: 'mock',
      band: state.readingGrade.band,
      raw: state.readingGrade.score,
      total: state.readingGrade.total,
      label: `Examination · Reading${studentTag}`,
    });
    if (writingBand !== null) {
      recordAttempt({
        dedupeKey: `exam-w:${stamp}`,
        module: 'writing',
        mode: 'mock',
        band: writingBand,
        label: `Examination · Writing${studentTag}`,
      });
    }

    const examKey = `exam:${stamp}`;
    if (examMistakesRecordedRef.current !== examKey) {
      examMistakesRecordedRef.current = examKey;
      const inferCategory = (ans: string): QuestionCategory => {
        const up = ans.trim().toUpperCase();
        if (['TRUE', 'FALSE', 'NOT GIVEN', 'YES', 'NO'].includes(up)) return 'TFNG / YNNG';
        if (/^[A-H]$/.test(up)) return 'Matching';
        return 'Gap-fill';
      };
      recordQuestionOutcomes(
        'listening',
        `Examination · Listening (${state.listeningVariantId})`,
        state.listeningGrade.perQuestion.map((q) => ({
          category: /^[A-F]\.\s/.test(q.correctLabel)
            ? 'Multiple Choice'
            : /^[A-H]\s—/.test(q.correctLabel)
              ? 'Matching'
              : 'Gap-fill',
          questionNumber: q.n,
          userAnswer: q.userAnswer,
          correctAnswer: q.correctLabel || q.correctAnswer,
          correct: q.correct,
          flagged: Boolean(state.listeningFlagged[q.n]),
          prompt: q.prompt,
          variantId: state.listeningVariantId,
        })),
        { attemptId: listeningAttempt?.id },
      );
      recordQuestionOutcomes(
        'reading',
        `Examination · Reading (${state.readingVariantId})`,
        state.readingGrade.perQuestion.map((q) => ({
          category:
            q.input === 'tfng'
              ? 'TFNG / YNNG'
              : q.input === 'text'
                ? 'Gap-fill'
                : q.input === 'letter'
                  ? 'Matching'
                  : q.input === 'mcq'
                    ? 'Multiple Choice'
                    : inferCategory(q.correctAnswer),
          questionNumber: q.n,
          userAnswer: q.userAnswer,
          correctAnswer: q.correctAnswer,
          correct: q.correct,
          flagged: Boolean(state.readingFlagged[q.n]),
          ...(q.prompt ? { prompt: q.prompt } : {}),
          evidenceParagraph: q.evidenceParagraph,
          evidenceSnippet: q.evidenceSnippet,
          variantId: state.readingVariantId,
        })),
        { attemptId: readingAttempt?.id },
      );
    }

    if (schoolResultSentRef.current !== examKey) {
      schoolResultSentRef.current = examKey;
      void sendExamSchoolResult();
    }
  }, [
    allCompleted,
    manualWritingComplete,
    state.startedAt,
    state.listeningGrade,
    state.readingGrade,
    state.listeningVariantId,
    state.readingVariantId,
    state.student.fullName,
    writingBand,
    sendExamSchoolResult,
  ]);

  const handleStartExam = async () => {
    const trimmedName = nameInput.trim();
    const cleanCode = sessionCodeInput.trim().toUpperCase();
    if (!trimmedName) {
      setNameError('Введите имя и фамилию ученика перед началом экзамена.');
      return;
    }
    setNameError(null);
    let sessionDisableAi = false;
    let lockedVariants: { listening?: string; reading?: string; writing?: string } | undefined;
    if (cleanCode) {
      setValidatingSession(true);
      const check = await validateSessionCode(cleanCode);
      setValidatingSession(false);
      if (!check.valid) {
        setSessionError(check.error || 'Код сессии недействителен.');
        return;
      }
      if (check.session?.blockRepeat && hasSubmittedSessionOnDevice(cleanCode, 'examination')) {
        setSessionError(
          `В сессии «${cleanCode}» повторная сдача экзамена с одного устройства отключена преподавателем.`,
        );
        return;
      }
      sessionDisableAi = Boolean(check.session?.disableWritingAi);
      lockedVariants = check.session?.fixedVariant;
    }
    setSessionError(null);
    const now = Date.now();
    evalTriggeredRef.current = { task1: false, task2: false };
    schoolResultSentRef.current = null;
    preliminarySentRef.current = null;
    examMistakesRecordedRef.current = null;
    setSaveStatus('idle');
    setSaveError(null);
    resetActivityMetrics();
    const fresh = createEmptyExamState();
    const listeningVariantId = lockedVariants?.listening ?? fresh.listeningVariantId;
    const readingVariantId = lockedVariants?.reading ?? fresh.readingVariantId;
    const writingVariantId = lockedVariants?.writing ?? fresh.writingVariantId;
    setState({
      ...fresh,
      stage: 'listening',
      disableWritingAi: sessionDisableAi,
      listeningVariantId,
      readingVariantId,
      writingVariantId,
      student: { fullName: trimmedName, group: groupInput.trim(), sessionCode: cleanCode },
      startedAt: now,
      sectionEndsAt: now + getListeningWindowMs(listeningVariantId) + LISTENING_START_GRACE_SEC * 1000,
    });
  };

  const handleResetToNewExam = () => {
    try {
      localStorage.removeItem(EXAM_STORAGE_KEY);
    } catch {
      // ignore
    }
    evalTriggeredRef.current = { task1: false, task2: false };
    schoolResultSentRef.current = null;
    preliminarySentRef.current = null;
    setSaveStatus('idle');
    setSaveError(null);
    resetActivityMetrics();
    const fresh = createEmptyExamState();
    setState(fresh);
    setNameInput('');
    setGroupInput('');
    setSessionCodeInput('');
    setNameError(null);
    setSessionError(null);
  };

  const handleExitFromResults = () => {
    try {
      localStorage.removeItem(EXAM_STORAGE_KEY);
    } catch {
      // ignore
    }
    onExit();
  };

  /* ---------- 1. Экран ввода данных ученика ---------- */
  if (state.stage === 'setup') {
    return (
      <div className="min-h-screen overflow-x-hidden studio-backdrop text-[var(--text-primary)] transition-colors flex items-center justify-center p-5 sm:p-8">
        <SurfaceCard className="max-w-xl w-full space-y-7">
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-[10px] font-semibold uppercase tracking-[0.26em] text-[#828691] dark:text-[#6B707B]">
                  EASY9BAND · ПОЛНЫЙ ПРОБНЫЙ ЭКЗАМЕН
                </p>
                <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.08em] text-[#17181B] dark:text-[#ECEEEF]">
                  ПОЛНЫЙ ЭКЗАМЕН IELTS
                </h1>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <FocusModeButton compact />
                <ThemeToggleButton theme={activeTheme} onToggle={handleToggleTheme} />
              </div>
            </div>
            <p className="text-sm text-[#5C606A] dark:text-[#989CA6] leading-relaxed">
              Три секции подряд с экзаменационным таймером. Итоговый Overall Band Score и разбор ответов откроются сразу после сдачи Writing.
            </p>
          </div>

          <div className="grid grid-cols-3 rounded-[3px] overflow-hidden border border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] divide-x divide-[#17181B]/10 dark:divide-[#ECEEEF]/[0.08] bg-[#F2F3F5] dark:bg-[#141518] text-left">
            <div className="p-3.5">
              <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#17181B] dark:text-[#ECEEEF]">
                <Headphones className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Listening</span>
              </div>
              <p className="mt-1 font-mono-tabular text-xs text-[#5C606A] dark:text-[#8E929C]">32–34 мин</p>
            </div>
            <div className="p-3.5">
              <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#17181B] dark:text-[#ECEEEF]">
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Reading</span>
              </div>
              <p className="mt-1 font-mono-tabular text-xs text-[#5C606A] dark:text-[#8E929C]">60 мин</p>
            </div>
            <div className="p-3.5">
              <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#17181B] dark:text-[#ECEEEF]">
                <PenTool className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Writing</span>
              </div>
              <p className="mt-1 font-mono-tabular text-xs text-[#5C606A] dark:text-[#8E929C]">60 мин</p>
            </div>
          </div>

          <div
            role="note"
            className="rounded-[3px] border border-[#17181B]/12 bg-[#F2F3F5]/80 dark:border-[#ECEEEF]/10 dark:bg-[#141518] px-4 py-3 text-xs sm:text-sm text-[#5C606A] dark:text-[#989CA6] leading-relaxed"
          >
            <span className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">Важно: </span>
            секция <span className="font-medium text-[#17181B] dark:text-[#ECEEEF]">Speaking не оценивается</span> в полном пробном экзамене — итоговый Overall Band рассчитывается по Listening, Reading и Writing. Потренировать Speaking можно отдельно на главной странице.
          </div>

          <div className="space-y-5">
            <div>
              <label
                htmlFor="exam-student-name"
                className="block font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#828691] dark:text-[#8E929C] mb-1"
              >
                Имя и фамилия ученика <span className="text-[#17181B] dark:text-[#ECEEEF]">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-4 w-4 text-[#828691] dark:text-[#656973]" />
                <input
                  id="exam-student-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  placeholder="Например: Алия Нурланова"
                  className="studio-underline-input w-full pl-7 py-2.5 text-sm sm:text-base text-[#17181B] placeholder:text-[#828691] dark:text-[#ECEEEF] dark:placeholder:text-[#656973]"
                />
              </div>
              {nameError && <p className="mt-1.5 text-xs font-medium text-rose-500 dark:text-rose-400">{nameError}</p>}
            </div>

            <div>
              <label
                htmlFor="exam-student-group"
                className="block font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#828691] dark:text-[#8E929C] mb-1"
              >
                Класс или группа <span className="font-normal opacity-75">(необязательно)</span>
              </label>
              <input
                id="exam-student-group"
                type="text"
                value={groupInput}
                onChange={(e) => setGroupInput(e.target.value)}
                placeholder="Например: 11A / Group B2"
                className="studio-underline-input w-full py-2.5 text-sm sm:text-base text-[#17181B] placeholder:text-[#828691] dark:text-[#ECEEEF] dark:placeholder:text-[#656973]"
              />
            </div>

            <div>
              <label
                htmlFor="exam-session-code"
                className="block font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-[#828691] dark:text-[#8E929C] mb-1"
              >
                Код сессии <span className="font-normal opacity-75">(если сдаёте школьный пробник)</span>
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-4 w-4 text-[#828691] dark:text-[#656973]" />
                <input
                  id="exam-session-code"
                  type="text"
                  value={sessionCodeInput}
                  onChange={(e) => {
                    setSessionCodeInput(e.target.value.toUpperCase());
                    if (sessionError) setSessionError(null);
                  }}
                  placeholder="Например: SCH-4821"
                  className="studio-underline-input w-full pl-7 py-2.5 font-mono-tabular text-sm sm:text-base uppercase tracking-wider text-[#17181B] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#828691] dark:text-[#ECEEEF] dark:placeholder:text-[#656973]"
                />
              </div>
              {sessionError && (
                <p className="mt-1.5 text-xs font-medium text-rose-500 dark:text-rose-400" role="alert">
                  {sessionError}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <AppButton
              variant="primary"
              size="lg"
              disabled={validatingSession}
              onClick={() => void handleStartExam()}
              className="flex-1"
            >
              {validatingSession ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Проверяем код сессии…</span>
                </>
              ) : (
                <>
                  <span>Начать полный экзамен</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                </>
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

  /* ---------- 2. Секция Listening ---------- */
  if (state.stage === 'listening') {
    const listeningAudioMins = Math.ceil(getListeningAudioDurationSec(state.listeningVariantId) / 60);
    const endsAt =
      state.sectionEndsAt ??
      Date.now() + getListeningWindowMs(state.listeningVariantId) + LISTENING_START_GRACE_SEC * 1000;
    return (
      <div className="min-h-screen flex flex-col bg-white text-[#0F172A] dark:bg-[#141518] dark:text-[#F4F4F5] transition-colors">
        {!isFocusMode && (
          <div className="border-b border-slate-200 bg-white dark:border-white/[0.1] dark:bg-[#141518] px-4 py-2.5 text-sm text-slate-600 dark:text-zinc-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <BrandLogo />
              <span className="font-semibold text-slate-950 dark:text-white">
                · Examination · Этап 1 из 3: Listening · {state.student.fullName}
              </span>
            </div>
            <span>Таймер: ~{listeningAudioMins} мин аудио + 2 мин перенос</span>
          </div>
        )}
        <ListeningTest
          isMock
          theme={activeTheme}
          onToggleTheme={handleToggleTheme}
          developerToken={developerToken}
          examSession={{
            variantId: state.listeningVariantId,
            endsAt,
            audioStartedAt: state.listeningAudioStartedAt,
            initialAnswers: state.listeningAnswers,
            initialFlagged: state.listeningFlagged,
            onAudioStarted: (startedAtMs) => {
              setState((prev) =>
                prev.listeningAudioStartedAt
                  ? prev
                  : {
                      ...prev,
                      listeningAudioStartedAt: startedAtMs,
                      sectionEndsAt: startedAtMs + getListeningWindowMs(prev.listeningVariantId),
                    },
              );
            },
            onUpdateState: (answers, flagged) => {
              setState((prev) => ({
                ...prev,
                listeningAnswers: answers,
                listeningFlagged: flagged,
              }));
            },
            onCompleteSection: (answers, grade) => {
              markVariantSeen('mock-listening', state.listeningVariantId);
              setState((prev) => ({
                ...prev,
                listeningAnswers: answers,
                listeningGrade: grade,
                stage: 'pause_reading',
                sectionEndsAt: null,
              }));
            },
          }}
        />
      </div>
    );
  }

  /* ---------- 3. Пауза перед Reading ---------- */
  if (state.stage === 'pause_reading') {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors flex items-center justify-center p-6">
        <SurfaceCard className="max-w-lg w-full space-y-5 text-center">
          <div className="flex items-center justify-between">
            <BrandLogo />
            <div className="flex items-center gap-2 shrink-0">
              <FocusModeButton compact />
              <ThemeToggleButton theme={activeTheme} onToggle={handleToggleTheme} />
            </div>
          </div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
              Этап 1 из 3 завершён · {state.student.fullName}
            </p>
            <h1 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
              Ответы Listening сохранены
            </h1>
            <p className="text-base text-slate-600 dark:text-zinc-200 leading-relaxed">
              Результаты откроются после завершения всего экзамена. Далее: <strong>Academic Reading</strong> — 3
              текста, 40 вопросов, строго 60 минут.
            </p>
          </div>
          <AppButton
            variant="primary"
            size="lg"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                stage: 'reading',
                sectionEndsAt: Date.now() + READING_DURATION_MS,
              }))
            }
            className="w-full"
          >
            <span>Начать следующий раздел (Reading)</span>
            <ArrowRight className="h-4 w-4" />
          </AppButton>
        </SurfaceCard>
      </div>
    );
  }

  /* ---------- 4. Секция Reading ---------- */
  if (state.stage === 'reading') {
    const endsAt = state.sectionEndsAt ?? Date.now() + READING_DURATION_MS;
    return (
      <MockReading
        theme={activeTheme}
        onToggleTheme={handleToggleTheme}
        onExit={onExit}
        developerToken={developerToken}
        examSession={{
          variantId: state.readingVariantId,
          endsAt,
          initialAnswers: state.readingAnswers,
          initialFlagged: state.readingFlagged,
          initialHighlights: state.readingHighlights,
          onUpdateState: ({ answers, flagged, highlights }) => {
            setState((prev) => ({
              ...prev,
              readingAnswers: answers,
              readingFlagged: flagged,
              readingHighlights: highlights,
            }));
          },
          onCompleteSection: (answers, grade) => {
            setState((prev) => ({
              ...prev,
              readingAnswers: answers,
              readingGrade: grade,
              stage: 'pause_writing',
              sectionEndsAt: null,
            }));
          },
        }}
      />
    );
  }

  /* ---------- 5. Пауза перед Writing ---------- */
  if (state.stage === 'pause_writing') {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors flex items-center justify-center p-6">
        <SurfaceCard className="max-w-lg w-full space-y-5 text-center">
          <div className="flex items-center justify-between">
            <BrandLogo />
            <div className="flex items-center gap-2 shrink-0">
              <FocusModeButton compact />
              <ThemeToggleButton theme={activeTheme} onToggle={handleToggleTheme} />
            </div>
          </div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
              Этап 2 из 3 завершён · {state.student.fullName}
            </p>
            <h1 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
              Ответы Reading сохранены
            </h1>
            <p className="text-base text-slate-600 dark:text-zinc-200 leading-relaxed">
              Финальный раздел: <strong>Academic Writing</strong> — Task 1 (отчёт от 150 слов) и Task 2 (эссе от
              250 слов), всего 60 минут.
            </p>
          </div>
          <AppButton
            variant="primary"
            size="lg"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                stage: 'writing',
                sectionEndsAt: Date.now() + WRITING_DURATION_MS,
              }))
            }
            className="w-full"
          >
            <span>Начать следующий раздел (Writing)</span>
            <ArrowRight className="h-4 w-4" />
          </AppButton>
        </SurfaceCard>
      </div>
    );
  }

  /* ---------- 6. Секция Writing ---------- */
  if (state.stage === 'writing') {
    const endsAt = state.sectionEndsAt ?? Date.now() + WRITING_DURATION_MS;
    return (
      <MockWriting
        theme={activeTheme}
        onToggleTheme={handleToggleTheme}
        onExit={onExit}
        examSession={{
          variantId: state.writingVariantId,
          endsAt,
          initialEssays: state.writingEssays,
          sessionCode: state.student.sessionCode || undefined,
          onUpdateEssays: (essays) => {
            setState((prev) => ({ ...prev, writingEssays: essays }));
          },
          onEssayPaste: recordExamEssayPaste,
          onCompleteSection: (essays) => {
            setState((prev) => ({
              ...prev,
              writingEssays: essays,
              stage: 'results',
              sectionEndsAt: null,
              completedAt: prev.completedAt ?? Date.now(),
            }));
          },
        }}
      />
    );
  }

  /* ---------- 7. Итоговые результаты экзамена ---------- */
  const completedDate = new Date(state.completedAt ?? Date.now()).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const anyWritingLoading = writingEvalLoading.task1 || writingEvalLoading.task2;
  const listeningGrade = state.listeningGrade;
  const readingGrade = state.readingGrade;
  const t1Result = state.writingResults.task1;
  const t2Result = state.writingResults.task2;

  const handleCopyReport = async () => {
    if (!allCompleted || !listeningGrade || !readingGrade || writingBand === null || overallBand === null || !t1Result || !t2Result) {
      return;
    }
    const lines = [
      'easy9band — IELTS Examination Report',
      `Ученик: ${state.student.fullName}${state.student.group ? ` (${state.student.group})` : ''}`,
      `Дата: ${completedDate}`,
      `Overall Band (без Speaking): ${formatBandValue(overallBand)}`,
      '',
      `Listening: Band ${formatBandValue(listeningGrade.band)} (${listeningGrade.raw}/${listeningGrade.total})`,
      `Reading:   Band ${formatBandValue(readingGrade.band)} (${readingGrade.score}/${readingGrade.total})`,
      `Writing:   Band ${formatBandValue(writingBand)} (Task 1: ${formatBandValue(t1Result.overallBand)}, Task 2: ${formatBandValue(t2Result.overallBand)})`,
      '',
      'Критерии Writing Task 1:',
      ...t1Result.criteria.map((c) => `  - ${c.name}: ${formatBandValue(c.band)}`),
      'Критерии Writing Task 2:',
      ...t2Result.criteria.map((c) => `  - ${c.name}: ${formatBandValue(c.band)}`),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = lines.join('\n');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2200);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-neutral-950 dark:bg-[#141518] dark:text-[#F4F4F5] transition-colors p-3 sm:p-8">
      {/* Специальный печатный лист для PDF / window.print() */}
      {allCompleted && listeningGrade && readingGrade && writingBand !== null && overallBand !== null && t1Result && t2Result && (
        <section className="exam-print-only space-y-6 text-slate-900">
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
                easy9band · IELTS Academic Certificate
              </p>
              <h1 className="mt-1 text-2xl font-bold">Результаты полного экзамена</h1>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold">{state.student.fullName}</p>
              {state.student.group && <p className="text-slate-600">{state.student.group}</p>}
              {state.student.sessionCode && <p className="text-slate-600">Сессия: {state.student.sessionCode}</p>}
              <p className="text-slate-600">{completedDate}</p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-300 bg-slate-50 p-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-600">Overall Band Score</p>
              <p className="text-4xl font-bold text-blue-700">{formatBandValue(overallBand)}</p>
              <p className="text-xs font-medium text-slate-700 mt-1">без Speaking</p>
            </div>
            <div className="grid grid-cols-3 gap-6 text-center">
              <div>
                <p className="text-xs text-slate-600">Listening</p>
                <p className="text-xl font-bold">{formatBandValue(listeningGrade.band)}</p>
                <p className="text-xs text-slate-600">{listeningGrade.raw}/{listeningGrade.total}</p>
              </div>
              <div>
                <p className="text-xs text-slate-600">Reading</p>
                <p className="text-xl font-bold">{formatBandValue(readingGrade.band)}</p>
                <p className="text-xs text-slate-600">{readingGrade.score}/{readingGrade.total}</p>
              </div>
              <div>
                <p className="text-xs text-slate-600">Writing</p>
                <p className="text-xl font-bold">{formatBandValue(writingBand)}</p>
                <p className="text-xs text-slate-600">
                  T1 {formatBandValue(t1Result.overallBand)} · T2 {formatBandValue(t2Result.overallBand)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-slate-300 p-4 space-y-1.5">
              <h2 className="font-semibold text-sm">Writing Task 1 — критерии ({formatBandValue(t1Result.overallBand)})</h2>
              {t1Result.criteria.map((c) => (
                <div key={c.name} className="flex justify-between border-b border-slate-200 pb-1 last:border-0">
                  <span>{c.name}</span>
                  <span className="font-semibold">{formatBandValue(c.band)}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-300 p-4 space-y-1.5">
              <h2 className="font-semibold text-sm">Writing Task 2 — критерии ({formatBandValue(t2Result.overallBand)})</h2>
              {t2Result.criteria.map((c) => (
                <div key={c.name} className="flex justify-between border-b border-slate-200 pb-1 last:border-0">
                  <span>{c.name}</span>
                  <span className="font-semibold">{formatBandValue(c.band)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <BandConversionTable type="listening" highlightRaw={listeningGrade.raw} contrastMode="black-on-white" />
            <BandConversionTable type="reading" highlightRaw={readingGrade.score} contrastMode="black-on-white" />
          </div>
        </section>
      )}

      {/* Интерактивный экран результатов */}
      <div className="no-print mx-auto max-w-5xl space-y-6">
        <AppHeader
          maxWidthClass="max-w-5xl"
          theme={activeTheme}
          onToggleTheme={handleToggleTheme}
          right={
            <div className="flex flex-wrap items-center gap-2">
              {allCompleted && (
                <>
                  <AppButton variant="secondary" size="sm" onClick={() => window.print()}>
                    <Printer className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <span>PDF</span>
                  </AppButton>
                  <AppButton variant="secondary" size="sm" onClick={() => void handleCopyReport()}>
                    {copiedReport ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Скопировано</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Копировать</span>
                      </>
                    )}
                  </AppButton>
                </>
              )}

              <AppButton variant="secondary" size="sm" onClick={handleResetToNewExam}>
                <RotateCcw className="h-4 w-4" />
                <span>Новый экзамен</span>
              </AppButton>
              <AppButton variant="primary" size="sm" onClick={handleExitFromResults}>
                В меню
              </AppButton>
            </div>
          }
        />

        <SurfaceCard className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
              Итоговый отчёт Examination
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-white">
              {state.student.fullName}
              {state.student.group && (
                <span className="ml-2 text-base font-normal text-slate-600 dark:text-zinc-200">
                  · {state.student.group}
                </span>
              )}
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-200">
              Дата сдачи: {completedDate}
              {state.student.sessionCode ? ` · Сессия: ${state.student.sessionCode}` : ''}
            </p>
          </div>
          <span className="text-sm font-medium text-slate-600 dark:text-zinc-200">
            Listening · Reading · Writing
          </span>
        </SurfaceCard>

        {/* Ожидание оценки Writing (Overall заблокирован, пока все 3 секции не готовы) */}
        {!allCompleted && !manualWritingComplete && (
          <div className="space-y-4">
            {anyWritingLoading && (
              <LoadingState label="Проверяем Writing Task 1 и Task 2… Итоговый Overall откроется автоматически." />
            )}

            {(['task1', 'task2'] as const).some((t) => !state.writingResults[t] && !writingEvalLoading[t]) && (
              <SurfaceCard className="text-center space-y-3">
                <p className="text-base font-medium text-slate-900 dark:text-white">
                  Для расчёта Overall нужно завершить проверку обоих заданий Writing.
                </p>
                {(['task1', 'task2'] as const).map(
                  (t) =>
                    writingEvalError[t] &&
                    !writingEvalLoading[t] && (
                      <p key={t} className="text-sm sm:text-base text-red-700 dark:text-red-300">
                        <span className="font-semibold">{t === 'task1' ? 'Task 1' : 'Task 2'}:</span>{' '}
                        {writingEvalError[t]}
                      </p>
                    ),
                )}
                <div className="flex flex-wrap justify-center gap-2">
                  {(['task1', 'task2'] as const).map(
                    (t) =>
                      !state.writingResults[t] &&
                      !writingEvalLoading[t] && (
                        <AppButton
                          key={t}
                          variant="primary"
                          size="sm"
                          onClick={() => void evaluateWritingTask(t)}
                        >
                          {writingEvalError[t]
                            ? `Повторить проверку ${t === 'task1' ? 'Task 1' : 'Task 2'}`
                            : `Проверить ${t === 'task1' ? 'Task 1' : 'Task 2'}`}
                        </AppButton>
                      ),
                  )}
                  {(writingEvalError.task1 || writingEvalError.task2) && !anyWritingLoading && (
                    <AppButton
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          disableWritingAi: true,
                        }))
                      }
                    >
                      Открыть результаты L + R без AI-оценки Writing
                    </AppButton>
                  )}
                </div>
              </SurfaceCard>
            )}
          </div>
        )}

        {/* Итоговый Overall (когда все 3 раздела завершены, либо L+R в сессии без AI-проверки эссе) */}
        {(allCompleted || manualWritingComplete) && listeningGrade && readingGrade && overallBand !== null && (
          <PageTransition transitionKey="exam-overall-ready" className="space-y-6">
            <ResultHeroCard
              title={
                manualWritingComplete
                  ? 'Предварительный результат (L + R)'
                  : 'Итоговый Overall Band Examination'
              }
              badgeText={manualWritingComplete ? 'Эссе отправлены преподавателю' : 'без Speaking'}
              band={overallBand}
              previousBand={(() => {
                if (!state.startedAt || !allCompleted || writingBand === null) return null;
                const prevL = getPreviousBandForModule('listening', listeningGrade.band, `exam-l:${state.startedAt}`);
                const prevR = getPreviousBandForModule('reading', readingGrade.band, `exam-r:${state.startedAt}`);
                const prevW = getPreviousBandForModule('writing', writingBand, `exam-w:${state.startedAt}`);
                return prevL !== null && prevR !== null && prevW !== null
                  ? examOverallBand(prevL, prevR, prevW)
                  : null;
              })()}
              subtitle={
                manualWritingComplete
                  ? 'AI-проверка Writing отключена в настройках этой сессии — ваши эссе сохранены и доступны преподавателю для ручной проверки.'
                  : 'Среднее по трём модулям (Listening, Reading, Writing) с округлением до 0.5 по правилам IELTS.'
              }
              bars={[
                {
                  label: 'Listening',
                  valueLabel: `Band ${formatBandValue(listeningGrade.band)} · ${listeningGrade.raw}/${listeningGrade.total}`,
                  percent: Math.round((listeningGrade.band / 9) * 100),
                  toneBand: listeningGrade.band,
                },
                {
                  label: 'Reading',
                  valueLabel: `Band ${formatBandValue(readingGrade.band)} · ${readingGrade.score}/${readingGrade.total}`,
                  percent: Math.round((readingGrade.band / 9) * 100),
                  toneBand: readingGrade.band,
                },
                ...(writingBand !== null && t1Result && t2Result
                  ? [
                      {
                        label: 'Writing',
                        valueLabel: `Band ${formatBandValue(writingBand)} (T1 ${formatBandValue(t1Result.overallBand)} · T2 ${formatBandValue(t2Result.overallBand)})`,
                        percent: Math.round((writingBand / 9) * 100),
                        toneBand: writingBand,
                      },
                    ]
                  : []),
              ]}
            />

            <SchoolSaveStatusBanner
              status={saveStatus}
              error={saveError}
              storageStatus={storageStatus}
              sessionCode={state.student.sessionCode}
              onRetry={() => void sendExamSchoolResult()}
            />

            <SurfaceCard className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <BandConversionTable type="listening" highlightRaw={listeningGrade.raw} />
              <BandConversionTable type="reading" highlightRaw={readingGrade.score} />
            </SurfaceCard>

            {/* Детальный разбор по 3 разделам */}
            <section className="rounded-3xl border border-neutral-200 bg-white dark:border-white/[0.08] dark:bg-[#1D1F23] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-white/[0.08] px-5 py-3.5">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'listening', label: `Listening (${listeningGrade.raw}/${listeningGrade.total})` },
                      { id: 'reading', label: `Reading (${readingGrade.score}/${readingGrade.total})` },
                      {
                        id: 'writing',
                        label:
                          writingBand !== null
                            ? `Writing (${formatBandValue(writingBand)})`
                            : 'Writing (отправлено)',
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReviewTab(tab.id)}
                      className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                        reviewTab === tab.id
                          ? 'bg-blue-600 text-white'
                          : 'text-neutral-700 hover:bg-neutral-100 dark:text-zinc-300 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {reviewTab !== 'writing' && (
                  <div className="flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-white/[0.1] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setReviewFilter('all')}
                      className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        reviewFilter === 'all'
                          ? 'bg-blue-600 text-white'
                          : 'text-neutral-600 dark:text-zinc-300'
                      }`}
                    >
                      Все (40)
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewFilter('wrong')}
                      className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        reviewFilter === 'wrong'
                          ? 'bg-blue-600 text-white'
                          : 'text-neutral-600 dark:text-zinc-300'
                      }`}
                    >
                      Только ошибки
                    </button>
                  </div>
                )}
              </div>

              {reviewTab === 'listening' && (
                <div className="divide-y divide-neutral-200 dark:divide-white/[0.06]">
                  {listeningGrade.perQuestion
                    .filter((item) => (reviewFilter === 'wrong' ? !item.correct : true))
                    .map((item) => (
                      <div key={item.n} className="px-5 py-3 text-sm flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono-tabular font-semibold w-7 shrink-0">#{item.n}</span>
                          {item.correct ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                          )}
                          <span className="text-neutral-700 dark:text-zinc-300">
                            Ваш ответ:{' '}
                            <strong className={item.correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                              {item.userAnswer || '—'}
                            </strong>
                          </span>
                          <span className="text-neutral-700 dark:text-zinc-300">
                            · Правильно:{' '}
                            <strong className="text-neutral-950 dark:text-zinc-100">{item.correctLabel}</strong>
                          </span>
                        </div>
                        <span className="rounded bg-neutral-100 dark:bg-white/[0.06] px-2 py-0.5 text-xs text-neutral-700 dark:text-zinc-300">
                          Part {item.sectionIndex + 1}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              {reviewTab === 'reading' && (
                <div className="divide-y divide-neutral-200 dark:divide-white/[0.06]">
                  {readingGrade.perQuestion
                    .filter((item) => (reviewFilter === 'wrong' ? !item.correct : true))
                    .map((item) => (
                      <div key={item.n} className="px-5 py-3.5 text-sm space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono-tabular font-semibold w-7 shrink-0">#{item.n}</span>
                            {item.correct ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                            )}
                            <span className="text-neutral-700 dark:text-zinc-300">
                              Ваш ответ:{' '}
                              <strong className={item.correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                                {item.userAnswer || '—'}
                              </strong>
                            </span>
                            <span className="text-neutral-700 dark:text-zinc-300">
                              · Правильно:{' '}
                              <strong className="text-neutral-950 dark:text-zinc-100">{item.correctAnswer}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="rounded bg-neutral-100 dark:bg-white/[0.06] px-2 py-0.5 text-neutral-700 dark:text-zinc-300">
                              Part {item.partIndex + 1}
                            </span>
                            {item.evidenceParagraph && (
                              <span className="rounded bg-blue-500/10 px-2 py-0.5 font-medium text-blue-700 dark:text-blue-300">
                                {item.evidenceParagraph}
                              </span>
                            )}
                          </div>
                        </div>
                        {item.evidenceSnippet && (
                          <p className="pl-9 text-xs italic text-neutral-600 dark:text-zinc-400">
                            «{item.evidenceSnippet}»
                          </p>
                        )}
                      </div>
                    ))}
                </div>
              )}

              {reviewTab === 'writing' && (
                <div className="p-4 sm:p-6">
                  {manualWritingComplete ? (
                    <div className="space-y-4 font-reading text-sm text-[#1F1B16] dark:text-[#EFE9DE]">
                      <p className="text-[#584F45] dark:text-[#ADA69B]">
                        Тексты сохранены и переданы преподавателю:
                      </p>
                      <div className="rounded-xl border border-[#1F1B16]/12 dark:border-[#EFE9DE]/12 p-4 space-y-2">
                        <p className="font-semibold">Task 1 ({countWords(state.writingEssays.task1 ?? '')} слов)</p>
                        <p className="whitespace-pre-line text-[#584F45] dark:text-[#ADA69B]">
                          {state.writingEssays.task1 || '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#1F1B16]/12 dark:border-[#EFE9DE]/12 p-4 space-y-2">
                        <p className="font-semibold">Task 2 ({countWords(state.writingEssays.task2 ?? '')} слов)</p>
                        <p className="whitespace-pre-line text-[#584F45] dark:text-[#ADA69B]">
                          {state.writingEssays.task2 || '—'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <EvaluationPanel
                      taskType={activeWritingTask}
                      wordCount={countWords(state.writingEssays[activeWritingTask] ?? '')}
                      isLoading={writingEvalLoading[activeWritingTask]}
                      error={writingEvalError[activeWritingTask]}
                      result={state.writingResults[activeWritingTask]}
                      resultsByTask={state.writingResults}
                      onSelectTask={setActiveWritingTask}
                      onRetry={() => void evaluateWritingTask(activeWritingTask)}
                    />
                  )}
                </div>
              )}
            </section>

            <FeedbackForm
              context="examination"
              contrastMode={activeTheme === 'dark' ? 'white-on-black' : 'black-on-white'}
            />
          </PageTransition>
        )}
      </div>
    </div>
  );
}
