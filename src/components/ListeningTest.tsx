import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Loader2,
  Maximize2,
  RotateCcw,
  Send,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { QuestionGroup, TaskSheetImage } from '../data/testTypes';
import { MOCK_LISTENING_VARIANTS_META } from '../data/mockListeningMeta';
import { recordAttempt, recordQuestionOutcomes, type QuestionCategory } from '../lib/progress';
import {
  useActivityTracker,
  useBeforeUnload,
  useNowTick,
  useSavedIndicator,
} from '../lib/useExamProtection';
import {
  hasSubmittedSessionOnDevice,
  submitSchoolResult,
  validateSessionCode,
  type StorageStatus,
} from '../lib/schoolClient';
import { useLiveProgressReporter } from '../lib/useLiveProgress';
import { markVariantSeen, pickVariant } from '../lib/variantPicker';
import { FeedbackForm } from './FeedbackForm';
import { FocusFloatingPill, FocusModeButton } from './FocusModeControls';
import { ListeningAudioBar, type ContrastMode } from './ListeningAudioBar';
import { useFocusMode } from '../lib/focusMode';
import { QuestionGroupView } from './QuestionGroupView';
import {
  SchoolPreStartFields,
  SchoolSaveStatusBanner,
  type SchoolParticipantInput,
} from './SchoolExamWidgets';
import { ScoreSummary } from './ScoreSummary';
import { ThemeToggleButton } from './ThemeToggleButton';
import { AppButton, EmptyState, LoadingState, SurfaceCard } from './ui/DesignSystem';

export interface ListeningTranscriptLine {
  speaker: string;
  text: string;
  matchedQuestions: number[];
}

export interface ListeningTranscriptPart {
  part: string;
  lines: ListeningTranscriptLine[];
}

export interface ListeningExamGrade {
  raw: number;
  total: number;
  band: number;
  perSection: { id: string; title: string; raw: number; total: number }[];
  perQuestion: {
    n: number;
    sectionIndex: number;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    correctLabel: string;
    correct: boolean;
  }[];
  variantId?: string;
  transcript?: ListeningTranscriptPart[];
}

export interface ListeningExamSession {
  variantId?: string;
  endsAt: number;
  audioStartedAt?: number | null;
  initialAnswers: Record<number, string>;
  initialFlagged?: Record<number, boolean>;
  onAudioStarted?: (startedAtMs: number) => void;
  onUpdateState?: (answers: Record<number, string>, flagged: Record<number, boolean>) => void;
  onCompleteSection: (answers: Record<number, string>, grade: ListeningExamGrade) => void;
}

interface PublicListeningSection {
  id: string;
  title: string;
  context: string;
  images?: TaskSheetImage[];
  groups: QuestionGroup[];
}

interface DevListeningAnswerHint {
  answer: string;
  label: string;
}

interface ListeningTestProps {
  isMock?: boolean;
  onExit?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  examSession?: ListeningExamSession;
  developerToken?: string | null;
}

const TRAINING_STORAGE_KEY = 'easy9band_listening_answers_v2';
const TRAINING_FLAGGED_STORAGE_KEY = 'easy9band_listening_flagged_v2';
const MOCK_STORAGE_KEY = 'easy9band_mock_listening_answers_v1';
const MOCK_FLAGGED_STORAGE_KEY = 'easy9band_mock_listening_flagged_v1';
const MOCK_META_STORAGE_KEY = 'easy9band_mock_listening_meta_v1';
const MOCK_RESULT_STORAGE_KEY = 'easy9band_mock_listening_result_v1';

function readSavedMockResult(): ListeningExamGrade | null {
  try {
    const raw = localStorage.getItem(MOCK_RESULT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ListeningExamGrade;
    if (parsed && typeof parsed.raw === 'number' && Array.isArray(parsed.perQuestion)) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

interface MockListeningMeta extends SchoolParticipantInput {
  started: boolean;
  submitted?: boolean;
  variantId: string;
  attemptId: string;
  audioStartedAt?: number | null;
  tabSwitches: number;
}

function isValidMockVariantId(id: unknown): id is string {
  return typeof id === 'string' && MOCK_LISTENING_VARIANTS_META.some((v) => v.id === id);
}

function readMockMeta(hasExistingAnswers: boolean): MockListeningMeta {
  const defaultVariantId = pickVariant('mock-listening', MOCK_LISTENING_VARIANTS_META).id;
  try {
    const raw = localStorage.getItem(MOCK_META_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MockListeningMeta>;
      const started = Boolean(parsed.started || hasExistingAnswers);
      const submitted = Boolean(parsed.submitted);
      return {
        started,
        submitted,
        variantId:
          (started || submitted) && isValidMockVariantId(parsed.variantId)
            ? parsed.variantId
            : defaultVariantId,
        attemptId: typeof parsed.attemptId === 'string' && parsed.attemptId ? parsed.attemptId : String(Date.now()),
        audioStartedAt:
          typeof parsed.audioStartedAt === 'number' && Number.isFinite(parsed.audioStartedAt)
            ? parsed.audioStartedAt
            : null,
        studentName: typeof parsed.studentName === 'string' ? parsed.studentName : '',
        studentGroup: typeof parsed.studentGroup === 'string' ? parsed.studentGroup : '',
        sessionCode: typeof parsed.sessionCode === 'string' ? parsed.sessionCode : '',
        tabSwitches: typeof parsed.tabSwitches === 'number' ? parsed.tabSwitches : 0,
      };
    }
  } catch {
    // ignore
  }
  return {
    started: hasExistingAnswers,
    submitted: false,
    variantId: defaultVariantId,
    attemptId: String(Date.now()),
    audioStartedAt: null,
    studentName: '',
    studentGroup: '',
    sessionCode: '',
    tabSwitches: 0,
  };
}

const fmtTime = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

export function ListeningTest({
  isMock = false,
  onExit,
  theme,
  onToggleTheme,
  examSession,
  developerToken = null,
}: ListeningTestProps) {
  const isExam = Boolean(examSession);
  const answerStorageKey = isMock ? MOCK_STORAGE_KEY : TRAINING_STORAGE_KEY;
  const flaggedStorageKey = isMock ? MOCK_FLAGGED_STORAGE_KEY : TRAINING_FLAGGED_STORAGE_KEY;

  const [sections, setSections] = useState<PublicListeningSection[]>([]);
  const [videoId, setVideoId] = useState<string>('');
  const [audioSrc, setAudioSrc] = useState<string>('');
  const [devAnswers, setDevAnswers] = useState<Record<number, DevListeningAnswerHint> | null>(null);
  const [showDevAnswers, setShowDevAnswers] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>(() => {
    if (examSession) return examSession.initialAnswers;
    try {
      const saved = localStorage.getItem(answerStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<number, string>;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [flagged, setFlagged] = useState<Record<number, boolean>>(() => {
    if (examSession?.initialFlagged) return examSession.initialFlagged;
    try {
      const saved = localStorage.getItem(flaggedStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<number, boolean>;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [initialMockMeta] = useState<MockListeningMeta>(() => {
    if (!isMock || isExam) {
      return {
        started: true,
        submitted: false,
        variantId: examSession?.variantId ?? '',
        attemptId: String(Date.now()),
        audioStartedAt: null,
        studentName: '',
        studentGroup: '',
        sessionCode: '',
        tabSwitches: 0,
      };
    }
    const hasExisting = Object.values(answers).some((v) => typeof v === 'string' && v.trim() !== '');
    return readMockMeta(hasExisting);
  });
  const [mockStarted, setMockStarted] = useState<boolean>(() => !isMock || isExam || initialMockMeta.started);
  const [mockAudioStartedAt, setMockAudioStartedAt] = useState<number | null>(
    () => (isMock && !isExam ? (initialMockMeta.audioStartedAt ?? null) : null),
  );
  const [variantId, setVariantId] = useState<string>(() =>
    examSession?.variantId ?? (isMock ? initialMockMeta.variantId : ''),
  );
  const [variantTitle, setVariantTitle] = useState<string>('');
  const [attemptId, setAttemptId] = useState<string>(initialMockMeta.attemptId);
  const [participant, setParticipant] = useState<SchoolParticipantInput>({
    studentName: initialMockMeta.studentName,
    studentGroup: initialMockMeta.studentGroup,
    sessionCode: initialMockMeta.sessionCode,
  });
  const [preStartError, setPreStartError] = useState<string | null>(null);
  const [validatingSession, setValidatingSession] = useState(false);

  const [savedResult] = useState<ListeningExamGrade | null>(() =>
    isMock && !isExam && initialMockMeta.submitted ? readSavedMockResult() : null,
  );
  const [submitted, setSubmitted] = useState<boolean>(() => Boolean(savedResult));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<ListeningExamGrade | null>(() => savedResult);
  const [suggestedPartIdx, setSuggestedPartIdx] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [mapCollapsedMobile, setMapCollapsedMobile] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState<1 | 1.5 | 2>(1);
  const [audioProgress, setAudioProgress] = useState<{
    currentTime: number;
    duration: number;
    isPlaying: boolean;
  }>({ currentTime: 0, duration: 0, isPlaying: false });
  const [resetSignal, setResetSignal] = useState(0);
  const workspaceTopRef = useRef<HTMLDivElement | null>(null);
  const stickyToolbarRef = useRef<HTMLDivElement | null>(null);
  const [toolbarHeight, setToolbarHeight] = useState(68);
  const { isFocusMode } = useFocusMode();
  const now = useNowTick(Boolean(isExam && !submitted), 1000);
  const [localContrastMode, setLocalContrastMode] = useState<ContrastMode>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'white-on-black';
    }
    return 'black-on-white';
  });
  const [lightboxImage, setLightboxImage] = useState<{ images: TaskSheetImage[]; index: number } | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const flaggedRef = useRef(flagged);
  flaggedRef.current = flagged;
  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;
  const completedRef = useRef(Boolean(savedResult));
  const submittingRef = useRef(false);
  const autoSubmittedRef = useRef(false);
  const resolvedVariantIdRef = useRef<string>(variantId);
  const fetchSeqRef = useRef(0);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const examSessionRef = useRef(examSession);
  examSessionRef.current = examSession;
  const firstSyncRef = useRef(true);

  const shouldLoadSections = !isMock || isExam || mockStarted || submitted;

  const fetchSections = useCallback(async () => {
    if (!shouldLoadSections) return;
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    const seq = ++fetchSeqRef.current;

    setLoading(true);
    setLoadError(null);
    const modeParam = isMock ? 'mock' : 'training';
    const variantQuery = isMock && variantId ? `&variantId=${encodeURIComponent(variantId)}` : '';
    const headers: Record<string, string> | undefined = developerToken
      ? { Authorization: `Bearer ${developerToken}` }
      : undefined;
    const loadOnce = async () => {
      const res = await fetch(`/api/listening/start?mode=${modeParam}${variantQuery}`, {
        cache: 'no-store',
        headers,
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as
        | {
            variantId?: string;
            variantTitle?: string;
            videoId?: string;
            audioSrc?: string;
            sections?: PublicListeningSection[];
            devAnswers?: Record<number, DevListeningAnswerHint>;
            error?: string;
          }
        | null;
      const hasAudioSource = Boolean(data?.videoId) || Boolean(data?.audioSrc);
      if (!res.ok || !data?.sections || data.sections.length === 0 || !hasAudioSource) {
        throw new Error(data?.error || 'Не удалось загрузить Listening тест.');
      }
      return {
        variantId: data.variantId ?? variantId,
        variantTitle: data.variantTitle ?? '',
        sections: data.sections,
        videoId: data.videoId ?? '',
        audioSrc: data.audioSrc ?? '',
        devAnswers: data.devAnswers ?? null,
      };
    };
    try {
      let data: {
        variantId: string;
        variantTitle: string;
        sections: PublicListeningSection[];
        videoId: string;
        audioSrc: string;
        devAnswers: Record<number, DevListeningAnswerHint> | null;
      };
      try {
        data = await loadOnce();
      } catch (firstErr) {
        if (controller.signal.aborted || seq !== fetchSeqRef.current) return;
        await new Promise((r) => window.setTimeout(r, 650));
        if (controller.signal.aborted || seq !== fetchSeqRef.current) return;
        data = await loadOnce();
      }
      if (controller.signal.aborted || seq !== fetchSeqRef.current) return;
      if (data.variantId) {
        resolvedVariantIdRef.current = data.variantId;
      }
      setSections(data.sections);
      setVideoId(data.videoId);
      setAudioSrc(data.audioSrc);
      setDevAnswers(data.devAnswers);
      if (!data.devAnswers) setShowDevAnswers(false);
      if (data.variantTitle) setVariantTitle(data.variantTitle);
    } catch (err) {
      if (controller.signal.aborted || seq !== fetchSeqRef.current) return;
      setLoadError(err instanceof Error ? err.message : 'Ошибка загрузки.');
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  }, [shouldLoadSections, isMock, variantId, developerToken]);

  useEffect(() => {
    void fetchSections();
    return () => {
      fetchAbortRef.current?.abort();
    };
  }, [fetchSections]);

  // Measure sticky toolbar height dynamically so sticky map & matching choices never overlap it
  useEffect(() => {
    const el = stickyToolbarRef.current;
    if (!el || isFocusMode) return;
    const update = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) setToolbarHeight(h);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFocusMode, loading, sections.length, suggestedPartIdx, submitted]);

  const contrastMode: ContrastMode =
    theme !== undefined
      ? theme === 'dark'
        ? 'white-on-black'
        : 'black-on-white'
      : localContrastMode;

  const toggleContrast = () => {
    if (onToggleTheme) {
      onToggleTheme();
    } else {
      setLocalContrastMode((prev) => (prev === 'white-on-black' ? 'black-on-white' : 'white-on-black'));
    }
  };

  const toggleFlag = (n: number) => {
    setFlagged((prev) => ({ ...prev, [n]: !prev[n] }));
  };

  const hasAnyAnswer = useMemo(
    () => Object.values(answers).some((v) => v.trim() !== ''),
    [answers],
  );
  useBeforeUnload(!submitted && (isExam || (isMock && mockStarted) || hasAnyAnswer));
  const { justSaved } = useSavedIndicator(
    JSON.stringify({ answers, flagged }),
    !submitted && (isExam || (isMock && mockStarted) || hasAnyAnswer),
  );
  const { metrics: activityMetrics, resetMetrics: resetActivityMetrics } = useActivityTracker(
    isMock && !isExam && mockStarted && !submitted,
    { tabSwitches: initialMockMeta.tabSwitches },
  );
  const activityRef = useRef(activityMetrics);
  activityRef.current = activityMetrics;

  // Persist answers safely
  useEffect(() => {
    if (isExam) {
      if (firstSyncRef.current) {
        firstSyncRef.current = false;
        return;
      }
      examSessionRef.current?.onUpdateState?.(answers, flagged);
      return;
    }
    try {
      localStorage.setItem(answerStorageKey, JSON.stringify(answers));
      localStorage.setItem(flaggedStorageKey, JSON.stringify(flagged));
    } catch {
      // ignore
    }
  }, [answers, flagged, isExam, answerStorageKey, flaggedStorageKey]);

  // Persist standalone Mock Listening participant & integrity metadata
  useEffect(() => {
    if (!isMock || isExam) return;
    try {
      const meta: MockListeningMeta = {
        started: mockStarted,
        submitted,
        variantId,
        attemptId,
        audioStartedAt: mockAudioStartedAt,
        studentName: participant.studentName,
        studentGroup: participant.studentGroup,
        sessionCode: participant.sessionCode,
        tabSwitches: activityMetrics.tabSwitches,
      };
      localStorage.setItem(MOCK_META_STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // ignore
    }
  }, [
    isMock,
    isExam,
    mockStarted,
    submitted,
    variantId,
    attemptId,
    mockAudioStartedAt,
    participant,
    activityMetrics.tabSwitches,
  ]);

  useLiveProgressReporter({
    enabled: isMock && !isExam && mockStarted,
    sessionCode: participant.sessionCode,
    attemptKey: `ml-${attemptId}`,
    studentName: participant.studentName,
    studentGroup: participant.studentGroup,
    mode: 'mock-listening',
    stage: submitted ? 'completed' : 'listening',
    detail: submitted ? 'Listening сдан' : `Listening · Part ${sectionIndex + 1}`,
    sectionEndsAt: null,
    startedAt: Number(attemptId) || Date.now(),
    tabSwitches: activityMetrics.tabSwitches,
    pasteCount: 0,
  });

  // Exam timer синхронизируется через useNowTick (Date.now + visibilitychange/focus)

  // Escape key closes lightbox
  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
      } else if (e.key === 'ArrowRight' && lightboxImage.images.length > 1) {
        setLightboxImage((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null,
        );
      } else if (e.key === 'ArrowLeft' && lightboxImage.images.length > 1) {
        setLightboxImage((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length } : null,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const saveStandaloneMockResult = useCallback(
    async (grade: ListeningExamGrade) => {
      if (!isMock || isExam) return;
      setSaveStatus('saving');
      setSaveError(null);
      const wrongCount = Math.max(0, grade.total - grade.raw);
      const wrongNums = grade.perQuestion.filter((q) => !q.correct).map((q) => q.n);
      const sectionBrief = grade.perSection
        .map((s) => `${s.title}: ${s.raw}/${s.total}`)
        .join(', ');
      const res = await submitSchoolResult({
        dedupeKey: `mock-listening:${attemptId}`,
        studentName: participant.studentName.trim() || 'Ученик (без имени)',
        studentGroup: participant.studentGroup.trim(),
        sessionCode: participant.sessionCode.trim().toUpperCase(),
        mode: 'mock-listening',
        completedAt: new Date().toISOString(),
        bands: {
          listening: grade.band,
          overall: grade.band,
        },
        summary: {
          listeningRaw: `${grade.raw}/${grade.total}`,
          wrongCount,
          totalQuestions: grade.total,
          summaryText: `Listening ${grade.raw}/${grade.total} (ошибок: ${wrongCount}; ${sectionBrief})`,
        },
        integrity: {
          tabSwitches: activityRef.current.tabSwitches,
          pasteCount: 0,
          pastedChars: 0,
        },
        wrongQuestions: {
          listeningVariantId: grade.variantId || resolvedVariantIdRef.current || variantId || undefined,
          listeningWrong: wrongNums,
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
      isMock,
      isExam,
      attemptId,
      variantId,
      participant.studentName,
      participant.studentGroup,
      participant.sessionCode,
    ],
  );

  const handleSubmit = useCallback(async () => {
    if (completedRef.current || submittingRef.current) return;
    completedRef.current = true;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    const activeVariantId = resolvedVariantIdRef.current || variantId;
    try {
      const res = await fetch('/api/listening/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: isMock ? 'mock' : 'training',
          ...(isMock && activeVariantId ? { variantId: activeVariantId } : {}),
          answers: answersRef.current,
        }),
      });
      const payload = (await res.json().catch(() => null)) as
        | (ListeningExamGrade & { error?: string })
        | null;
      if (!res.ok || !payload || typeof payload.raw !== 'number') {
        throw new Error(payload?.error || `Ошибка проверки (${res.status})`);
      }

      if (examSessionRef.current) {
        setSubmitted(true);
        examSessionRef.current.onCompleteSection(answersRef.current, payload);
        return;
      }

      if (isMock && activeVariantId) {
        markVariantSeen('mock-listening', activeVariantId);
      }

      setGradeResult(payload);
      setSubmitted(true);
      if (isMock) {
        try {
          localStorage.setItem(MOCK_RESULT_STORAGE_KEY, JSON.stringify(payload));
        } catch {
          // ignore
        }
      }
      const savedAttempt = recordAttempt({
        module: 'listening',
        mode: isMock ? 'mock' : 'training',
        band: payload.band,
        raw: payload.raw,
        total: payload.total,
        label: isMock
          ? `Mock Listening · ${variantTitle || activeVariantId || 'Вариант'} (40 вопросов)`
          : 'Listening Тренировка (40 вопросов)',
      });
      const categoryByN = new Map<number, QuestionCategory>();
      for (const sec of sectionsRef.current) {
        for (const group of sec.groups) {
          const cat: QuestionCategory =
            group.type === 'gap'
              ? 'Gap-fill'
              : group.type === 'match'
                ? 'Matching'
                : 'Multiple Choice';
          for (const q of group.questions) categoryByN.set(q.n, cat);
        }
      }
      recordQuestionOutcomes(
        'listening',
        isMock ? `Mock Listening · ${variantTitle || activeVariantId || 'Вариант'}` : 'Listening Тренировка',
        payload.perQuestion.map((item) => ({
          category: categoryByN.get(item.n) ?? 'Multiple Choice',
          questionNumber: item.n,
          userAnswer: item.userAnswer,
          correctAnswer: item.correctLabel || item.correctAnswer,
          correct: item.correct,
          flagged: Boolean(flaggedRef.current[item.n]),
          prompt: item.prompt,
          variantId: activeVariantId || undefined,
        })),
        { attemptId: savedAttempt?.id },
      );
      if (isMock) {
        void saveStandaloneMockResult(payload);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      completedRef.current = false;
      setSubmitError(err instanceof Error ? err.message : 'Не удалось проверить ответы.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [isMock, variantId, variantTitle, saveStandaloneMockResult]);

  // Auto-submit once when exam Listening timer reaches 0 (never loop on failure — let user retry manually)
  const examSecondsLeft = examSession
    ? Math.max(0, Math.floor((examSession.endsAt - now) / 1000))
    : 0;

  useEffect(() => {
    if (
      isExam &&
      sections.length > 0 &&
      examSecondsLeft === 0 &&
      !submitted &&
      !completedRef.current &&
      !autoSubmittedRef.current
    ) {
      autoSubmittedRef.current = true;
      void handleSubmit();
    }
  }, [isExam, sections.length, examSecondsLeft, submitted, handleSubmit]);

  const sectionCounts = useMemo(() => {
    return sections.map((s) => {
      let total = 0;
      let answered = 0;
      for (const group of s.groups) {
        for (const question of group.questions) {
          total += 1;
          if ((answers[question.n] ?? '').trim()) answered += 1;
        }
      }
      return { answered, total };
    });
  }, [sections, answers]);

  const allQuestions = useMemo(
    () =>
      sections.flatMap((s, sIdx) =>
        s.groups.flatMap((g) =>
          g.questions.map((q) => ({
            n: q.n,
            sectionIndex: sIdx,
          })),
        ),
      ),
    [sections],
  );

  const reviewByNumber = useMemo(() => {
    if (!gradeResult) return undefined;
    const map: Record<number, { correct: boolean; correctLabel: string }> = {};
    for (const item of gradeResult.perQuestion) {
      map[item.n] = { correct: item.correct, correctLabel: item.correctLabel };
    }
    return map;
  }, [gradeResult]);

  const handleChange = (n: number, value: string) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [n]: value }));
  };

  const handleStartMock = async () => {
    const cleanCode = participant.sessionCode.trim().toUpperCase();
    if (cleanCode && !participant.studentName.trim()) {
      setPreStartError('При вводе кода сессии обязательно укажите имя и фамилию ученика.');
      return;
    }
    if (cleanCode) {
      setValidatingSession(true);
      const check = await validateSessionCode(cleanCode);
      setValidatingSession(false);
      if (!check.valid) {
        setPreStartError(check.error || 'Код сессии недействителен.');
        return;
      }
      if (check.session?.blockRepeat && hasSubmittedSessionOnDevice(cleanCode, 'mock-listening')) {
        setPreStartError(
          `В сессии «${cleanCode}» повторная сдача с одного устройства отключена преподавателем.`,
        );
        return;
      }
      const locked = check.session?.fixedVariant?.listening;
      if (locked && isValidMockVariantId(locked) && locked !== variantId) {
        setSections([]);
        setLoading(true);
        setVariantId(locked);
        resolvedVariantIdRef.current = locked;
      }
    }
    setPreStartError(null);
    setAttemptId(String(Date.now()));
    setMockAudioStartedAt(null);
    resetActivityMetrics();
    setMockStarted(true);
  };

  const handleReset = () => {
    if (isExam) return;
    completedRef.current = false;
    autoSubmittedRef.current = false;
    setAnswers({});
    setFlagged({});
    setSubmitted(false);
    setGradeResult(null);
    setSubmitError(null);
    setSaveStatus('idle');
    setSaveError(null);
    setSectionIndex(0);
    setSuggestedPartIdx(null);
    setMockAudioStartedAt(null);
    setResetSignal((n) => n + 1);
    resetActivityMetrics();
    if (isMock) {
      const nextVariant = pickVariant('mock-listening', MOCK_LISTENING_VARIANTS_META, variantId);
      setSections([]);
      setVariantId(nextVariant.id);
      resolvedVariantIdRef.current = nextVariant.id;
      setAttemptId(String(Date.now()));
      setMockStarted(false);
    }
    try {
      localStorage.removeItem(answerStorageKey);
      localStorage.removeItem(flaggedStorageKey);
      if (isMock) {
        localStorage.removeItem(MOCK_META_STORAGE_KEY);
        localStorage.removeItem(MOCK_RESULT_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  };

  const selectSection = (nextIdx: number) => {
    setSectionIndex(nextIdx);
    setMapCollapsedMobile(false);
    window.setTimeout(() => {
      workspaceTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const jumpToQuestion = (qNum: number, targetSectionIdx: number) => {
    setSectionIndex(targetSectionIdx);
    window.setTimeout(() => {
      document.getElementById(`q-${qNum}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const isDark = contrastMode === 'white-on-black';
  const shellCls = isDark ? 'bg-[#141518] text-[#F4F4F5]' : 'bg-white text-[#0F172A]';
  const subtleTextCls = isDark ? 'text-zinc-200' : 'text-slate-600';
  const tabBarCls = isDark
    ? 'border-white/15 bg-white/[0.04]'
    : 'border-slate-300 bg-slate-100';
  const secondaryBtnCls = isDark
    ? 'border-white/16 bg-white/[0.05] text-zinc-100 hover:bg-white/[0.1]'
    : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100';
  const cardCls = isDark
    ? 'border-white/14 bg-[#1D1F23] text-zinc-100'
    : 'border-slate-200 bg-white text-slate-950';

  if (isMock && !isExam && !mockStarted && !submitted) {
    return (
      <div className={`min-h-screen w-full flex-1 flex items-center justify-center p-6 transition-colors ${shellCls}`}>
        <SurfaceCard contrastMode={contrastMode} className="max-w-lg w-full space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
                easy9band · Строгий экзамен
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">
                Mock Listening (Academic)
              </h1>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FocusModeButton compact contrastMode={contrastMode} />
              <ThemeToggleButton theme={isDark ? 'dark' : 'light'} onToggle={toggleContrast} />
            </div>
          </div>

          <ul className={`space-y-2.5 text-base ${subtleTextCls}`}>
            <li>• Случайный экзаменационный вариант: 4 секции, 40 вопросов разных форматов</li>
            <li>• Единая непрерывная аудиозапись (30 мин аудио + 2 мин на перенос) без пауз при переключении частей</li>
            <li>• Ответы сохраняются автоматически и проверяются на сервере после завершения</li>
          </ul>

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
              onClick={() => void handleStartMock()}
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
            {onExit && (
              <AppButton variant="secondary" size="lg" onClick={onExit}>
                Назад
              </AppButton>
            )}
          </div>
        </SurfaceCard>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={`w-full flex-1 flex items-center justify-center p-6 ${shellCls}`}>
        <LoadingState label="Загружаем задания Listening…" />
      </div>
    );
  }

  if (loadError || sections.length === 0) {
    return (
      <div className={`w-full flex-1 flex items-center justify-center p-8 ${shellCls}`}>
        <div className="space-y-4 w-full max-w-xl">
          <EmptyState
            tone="error"
            title="Не удалось загрузить Listening"
            description={loadError ?? 'Задания Listening временно недоступны.'}
            actionLabel="Повторить"
            onAction={() => void fetchSections()}
          />
          {!isExam && onExit && (
            <div className="flex justify-center">
              <AppButton variant="secondary" onClick={onExit}>
                Назад в меню
              </AppButton>
            </div>
          )}
        </div>
      </div>
    );
  }

  const section = sections[sectionIndex] ?? sections[0];
  const sectionImages = section.images ?? [];
  const totalQuestions = allQuestions.length;
  const totalAnswered = allQuestions.filter((item) => (answers[item.n] ?? '').trim()).length;
  const inTransferWindow = isExam && examSecondsLeft <= 120;

  const audioProgressPct =
    audioProgress.duration > 0
      ? Math.min(100, Math.max(0, (audioProgress.currentTime / audioProgress.duration) * 100))
      : 0;

  return (
    <div
      style={{ ['--listening-toolbar-h' as string]: `${toolbarHeight}px` }}
      className={`w-full flex-1 overflow-x-clip transition-colors ${shellCls}`}
    >
      {/* Sticky Exam Toolbar (hidden in Concentration Mode so only the task remains) */}
      {!isFocusMode && (
      <div
        ref={stickyToolbarRef}
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          isDark
            ? 'border-white/12 bg-[#141518]/92'
            : 'border-slate-200 bg-white/94'
        }`}
      >
        <div className="mx-auto w-full max-w-[1380px] px-3 py-2.5 sm:px-6 lg:px-8 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 max-w-full">
              <div
                role="tablist"
                aria-label="Части IELTS Listening"
                className={`flex items-center gap-1 overflow-x-auto rounded-xl border p-1 ${tabBarCls}`}
              >
                {sections.map((s, index) => {
                  const active = index === sectionIndex;
                  const activeTabCls = isDark
                    ? 'bg-white/[0.14] text-white shadow-xs'
                    : 'bg-white text-slate-900 shadow-xs';
                  const idleTabCls = isDark
                    ? 'text-zinc-300 hover:text-white'
                    : 'text-slate-700 hover:text-slate-950';

                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => selectSection(index)}
                      className={`whitespace-nowrap rounded-lg px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                        active ? activeTabCls : idleTabCls
                      }`}
                    >
                      <span>{s.title}</span>
                      <span className={`ml-1.5 font-mono-tabular text-[11px] sm:text-xs ${subtleTextCls}`}>
                        {sectionCounts[index]?.answered ?? 0}/{sectionCounts[index]?.total ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
              {isMock && variantTitle && (
                <span className={`hidden xl:inline text-xs font-medium truncate ${subtleTextCls}`}>
                  {variantTitle}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {audioProgress.duration > 0 && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono-tabular text-xs ${
                    isDark
                      ? 'border-white/12 bg-white/[0.04] text-zinc-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                  title="Текущая позиция аудиозаписи"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      audioProgress.isPlaying
                        ? 'bg-[#8F1D22] dark:bg-[#DF6C70] animate-pulse'
                        : 'bg-slate-400 dark:bg-zinc-500'
                    }`}
                  />
                  <span>
                    {fmtTime(Math.floor(audioProgress.currentTime))} / {fmtTime(Math.floor(audioProgress.duration))}
                  </span>
                </span>
              )}

              {!submitted && (isExam || isMock || hasAnyAnswer) && (
                <span
                  aria-live="polite"
                  className={`hidden sm:inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                    justSaved
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium'
                      : isDark
                        ? 'border-white/15 bg-white/[0.04] text-zinc-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  <Check className="h-3 w-3" />
                  <span>Сохранено</span>
                </span>
              )}

              {isExam && examSession && (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono-tabular text-xs sm:text-sm font-semibold ${
                    inTransferWindow
                      ? isDark
                        ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                        : 'border-amber-300 bg-amber-50 text-amber-800'
                      : isDark
                        ? 'border-white/15 bg-[#1D1F23] text-white'
                        : 'border-slate-200 bg-white text-slate-950'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{inTransferWindow ? 'Перенос · ' : ''}</span>
                  <span>{fmtTime(examSecondsLeft)}</span>
                </div>
              )}

              {developerToken && devAnswers && (
                <button
                  type="button"
                  onClick={() => setShowDevAnswers((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    showDevAnswers
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                      : secondaryBtnCls
                  }`}
                >
                  {showDevAnswers ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">Ответы (Dev)</span>
                </button>
              )}

              {!isExam && (!isMock || submitted) && (
                <AppButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (submitted || !hasAnyAnswer) handleReset();
                    else setConfirmingReset(true);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{isMock ? 'Пройти заново' : 'Сброс'}</span>
                </AppButton>
              )}
              {!isExam && isMock && onExit && (
                <AppButton variant="secondary" size="sm" onClick={onExit}>
                  В меню
                </AppButton>
              )}
              <FocusModeButton contrastMode={contrastMode} />
              {!submitted && (
                <AppButton
                  variant="primary"
                  size="sm"
                  disabled={submitting}
                  onClick={() => setConfirmingSubmit(true)}
                >
                  {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>
                    {isExam
                      ? `Завершить (${totalAnswered}/${totalQuestions})`
                      : `Сдать (${totalAnswered}/${totalQuestions})`}
                  </span>
                </AppButton>
              )}
            </div>
          </div>

          {!submitted && suggestedPartIdx !== null && suggestedPartIdx !== sectionIndex && sections[suggestedPartIdx] && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                isDark
                  ? 'border-[#DF6C70]/35 bg-[#DF6C70]/12 text-[#EFE9DE]'
                  : 'border-[#8F1D22]/25 bg-[#8F1D22]/[0.07] text-[#1F1B16]'
              }`}
            >
              <span>
                По таймкоду запись ориентировочно перешла к <strong>Part {suggestedPartIdx + 1}</strong>.
              </span>
              <button
                type="button"
                onClick={() => selectSection(suggestedPartIdx)}
                className={`rounded-[6px] px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#EFE9DE] text-[#161513] hover:bg-white'
                    : 'bg-[#1F1B16] text-[#FDFBF7] hover:bg-[#342D25]'
                }`}
              >
                Перейти к Part {suggestedPartIdx + 1}
              </button>
            </div>
          )}
        </div>

        {/* Thin continuous audio progress indicator at the bottom edge of sticky bar */}
        {audioProgress.duration > 0 && (
          <div className="h-[2.5px] w-full bg-black/[0.06] dark:bg-white/[0.08]">
            <div
              className="h-full bg-[#8F1D22] dark:bg-[#DF6C70] transition-[width] duration-200"
              style={{ width: `${audioProgressPct}%` }}
            />
          </div>
        )}
      </div>
      )}

      <main className={`mx-auto w-full max-w-[1380px] space-y-5 ${isFocusMode ? 'px-3 py-3 sm:px-6 sm:py-4' : 'px-3 py-4 sm:px-6 sm:py-6 lg:px-8'}`}>

        {submitError && (
          <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {submitError}
          </p>
        )}

        {/* Score Summary after Submit (never shown inside Examination) */}
        {submitted && !isExam && gradeResult && (
          <div className="space-y-4">
            <ScoreSummary
              title="Listening"
              raw={gradeResult.raw}
              total={gradeResult.total}
              band={gradeResult.band}
              parts={gradeResult.perSection.map((s) => ({ label: s.title, raw: s.raw, total: s.total }))}
              contrastMode={contrastMode}
            />
            {gradeResult.transcript && gradeResult.transcript.length > 0 && (
              <SurfaceCard contrastMode={contrastMode} padded={false} className="overflow-hidden font-reading">
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5 ${
                    isDark
                      ? 'border-[#EFE9DE]/10 bg-[#191815]'
                      : 'border-[#1F1B16]/10 bg-[#F2EDE3]'
                  }`}
                >
                  <div>
                    <h3 className={`text-base font-semibold ${isDark ? 'text-[#EFE9DE]' : 'text-[#1F1B16]'}`}>
                      Транскрипт записи · Part {sectionIndex + 1}
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-[#ADA69B]' : 'text-[#584F45]'}`}>
                      Подсвечены реплики, в которых прозвучали ответы на вопросы этой части
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {gradeResult.transcript.map((tp, idx) => (
                      <button
                        key={tp.part}
                        type="button"
                        onClick={() => setSectionIndex(idx)}
                        className={`rounded-[6px] px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                          sectionIndex === idx
                            ? isDark
                              ? 'bg-[#EFE9DE] text-[#161513]'
                              : 'bg-[#1F1B16] text-[#FDFBF7]'
                            : isDark
                              ? 'border border-[#EFE9DE]/14 text-[#ADA69B] hover:text-[#EFE9DE]'
                              : 'border border-[#1F1B16]/14 text-[#584F45] hover:text-[#1F1B16]'
                        }`}
                      >
                        {tp.part}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-5 max-h-[420px] overflow-y-auto space-y-2.5 text-[15px] leading-[1.72] max-w-[68ch]">
                  {(gradeResult.transcript[sectionIndex]?.lines ?? []).map((line, i) => {
                    const matched = line.matchedQuestions
                      .map((n) => gradeResult.perQuestion.find((q) => q.n === n))
                      .filter((q): q is NonNullable<typeof q> => Boolean(q));
                    const hasHit = matched.length > 0;
                    const hasWrong = matched.some((m) => !m.correct);
                    return (
                      <p
                        key={i}
                        className={`rounded-lg px-3 py-2 ${
                          hasHit
                            ? hasWrong
                              ? 'bg-rose-500/14 dark:bg-rose-500/20'
                              : 'bg-emerald-500/14 dark:bg-emerald-500/18'
                            : ''
                        }`}
                      >
                        {hasHit &&
                          matched.map((m) => (
                            <span
                              key={m.n}
                              className={`mr-1.5 inline-flex items-center rounded px-1.5 py-0.5 font-mono-tabular text-[11px] font-bold ${
                                m.correct
                                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#161513]'
                                  : 'bg-rose-600 text-white dark:bg-rose-400 dark:text-[#161513]'
                              }`}
                            >
                              Q{m.n}
                            </span>
                          ))}
                        <span className="font-semibold text-[#584F45] dark:text-[#ADA69B] mr-1.5">
                          {line.speaker}:
                        </span>
                        <span className="text-[#1F1B16] dark:text-[#E8E2D8]">{line.text}</span>
                      </p>
                    );
                  })}
                </div>
              </SurfaceCard>
            )}
            {isMock && (
              <SchoolSaveStatusBanner
                status={saveStatus}
                error={saveError}
                storageStatus={storageStatus}
                sessionCode={participant.sessionCode.trim().toUpperCase()}
                onRetry={() => void saveStandaloneMockResult(gradeResult)}
              />
            )}
            <FeedbackForm
              context={isMock ? 'mock-listening' : 'training-listening'}
              contrastMode={contrastMode}
            />
          </div>
        )}

        {/* IELTS Audio Bar */}
        <ListeningAudioBar
          videoId={videoId}
          audioSrc={audioSrc}
          sectionTitle={section.title}
          sectionContext={section.context}
          contrastMode={contrastMode}
          onToggleContrast={toggleContrast}
          resetSignal={resetSignal}
          disabled={submitted}
          allowSeek={Boolean(developerToken)}
          strictPlayback={isExam || isMock}
          examAudioStartedAt={examSession?.audioStartedAt ?? (isMock && !isExam ? mockAudioStartedAt : null)}
          onPlaybackStart={
            examSession?.onAudioStarted ??
            (isMock && !isExam
              ? (startedAtMs) => {
                  setMockAudioStartedAt((prev) => prev ?? startedAtMs);
                }
              : undefined)
          }
          onEstimatedPartChange={(pIdx) => {
            if (!submitted) setSuggestedPartIdx(pIdx);
          }}
          onProgressChange={setAudioProgress}
          minimal={isFocusMode}
        />

        {/* Workspace (plain container without transform so sticky maps & sticky matching boxes always stick!) */}
        <div key={section.id} ref={workspaceTopRef} className={isFocusMode ? 'scroll-mt-4' : 'scroll-mt-24'}>
          <div
            className={
              sectionImages.length > 0
                ? 'grid grid-cols-1 gap-5 lg:grid-cols-12 items-start'
                : 'mx-auto w-full max-w-4xl space-y-4'
            }
          >
            {sectionImages.length > 0 && (
              <div
                className={`sticky z-20 lg:col-span-6 space-y-3 lg:overflow-y-auto ${
                  isFocusMode
                    ? 'top-2 lg:top-3 lg:max-h-[calc(100dvh-24px)]'
                    : 'top-[calc(var(--listening-toolbar-h,68px)+6px)] lg:max-h-[calc(100dvh-var(--listening-toolbar-h,68px)-20px)]'
                }`}
              >
                {sectionImages.map((img, idx) => (
                  <figure
                    key={img.src}
                    className={`rounded-2xl border overflow-hidden shadow-sm ${cardCls}`}
                  >
                    <div
                      className={`flex items-center justify-between gap-2 border-b px-3.5 py-2 ${
                        isDark ? 'border-white/10 bg-[#1D1F23]' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <figcaption className="text-xs sm:text-sm font-medium truncate">
                        {img.title}
                      </figcaption>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setMapCollapsedMobile((v) => !v)}
                          className={`lg:hidden inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${secondaryBtnCls}`}
                        >
                          <span>{mapCollapsedMobile ? 'Показать' : 'Свернуть'}</span>
                          {mapCollapsedMobile ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronUp className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLightboxZoom(1);
                            setLightboxImage({ images: sectionImages, index: idx });
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${secondaryBtnCls}`}
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          <span>Увеличить</span>
                        </button>
                      </div>
                    </div>

                    <div
                      className={
                        mapCollapsedMobile
                          ? 'hidden lg:block'
                          : 'max-h-[34dvh] lg:max-h-none overflow-y-auto bg-white'
                      }
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setLightboxZoom(1);
                          setLightboxImage({ images: sectionImages, index: idx });
                        }}
                        aria-label={`Открыть схему крупнее: ${img.title}`}
                        className="block w-full bg-white p-2 sm:p-3 text-left cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <img
                          src={img.src}
                          alt={img.alt}
                          className="w-full h-auto rounded-lg object-contain select-none"
                          loading="eager"
                        />
                      </button>
                    </div>
                  </figure>
                ))}
              </div>
            )}

            <div className={sectionImages.length > 0 ? 'lg:col-span-6 space-y-4' : 'space-y-4'}>
              {section.groups.map((group) => (
                <QuestionGroupView
                  key={group.questions[0].n}
                  group={group}
                  answers={answers}
                  onChange={handleChange}
                  submitted={submitted && !isExam}
                  contrastMode={contrastMode}
                  flagged={flagged}
                  onToggleFlag={toggleFlag}
                  reviewByNumber={reviewByNumber}
                  devAnswers={developerToken ? (devAnswers ?? undefined) : undefined}
                  showDevAnswers={Boolean(developerToken && showDevAnswers)}
                  disableStickyChoicesMobile={sectionImages.length > 0}
                />
              ))}
            </div>
          </div>
        </div>

        {/* 1–40 Question Navigator (hidden in Concentration Mode) */}
        {!isFocusMode && (
        <SurfaceCard contrastMode={contrastMode} padded={false} className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold">Навигатор по вопросам (1–40)</span>
              {Object.values(flagged).some(Boolean) && !submitted && (
                <span className="inline-flex items-center gap-1 text-sm text-amber-600 dark:text-amber-300">
                  <Flag className="h-3.5 w-3.5" />
                  Отмечено: {Object.values(flagged).filter(Boolean).length}
                </span>
              )}
            </div>
            <span className={`font-mono-tabular text-sm ${subtleTextCls}`}>
              Отвечено: {totalAnswered} / {totalQuestions}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {allQuestions.map((item) => {
              const hasAnswer = Boolean((answers[item.n] ?? '').trim());
              const isFlagged = Boolean(flagged[item.n]) && !submitted;
              const isCurrentSection = item.sectionIndex === sectionIndex;
              const ok = submitted && !isExam && Boolean(reviewByNumber?.[item.n]?.correct);

              let btnCls = '';
              if (submitted && !isExam) {
                btnCls = ok
                  ? 'border-emerald-500/60 bg-emerald-600 text-white'
                  : 'border-red-500/60 bg-red-600 text-white';
              } else if (hasAnswer) {
                btnCls = 'border-blue-600 bg-blue-600 text-white';
              } else if (isDark) {
                btnCls = isCurrentSection
                  ? 'border-white/30 bg-white/[0.08] text-zinc-100 hover:bg-white/[0.14]'
                  : 'border-white/10 bg-transparent text-zinc-300 hover:bg-white/[0.06]';
              } else {
                btnCls = isCurrentSection
                  ? 'border-slate-500 bg-slate-100 text-slate-950 hover:bg-slate-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100';
              }

              return (
                <button
                  key={item.n}
                  type="button"
                  onClick={() => jumpToQuestion(item.n, item.sectionIndex)}
                  className={`relative h-9 w-9 sm:h-8 sm:w-8 rounded-lg border font-mono-tabular text-xs font-medium transition-colors cursor-pointer ${btnCls} ${
                    isFlagged ? 'ring-2 ring-amber-400 ring-offset-1' : ''
                  }`}
                >
                  {item.n}
                </button>
              );
            })}
          </div>
        </SurfaceCard>
        )}
      </main>

      {/* Compact Focus Mode Floating Control Pill */}
      <FocusFloatingPill contrastMode={contrastMode}>
        <div className="flex items-center gap-0.5">
          {sections.map((s, idx) => {
            const active = idx === sectionIndex;
            const suggested = !submitted && suggestedPartIdx === idx && !active;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSection(idx)}
                className={`rounded-full px-2 py-0.5 font-mono-tabular text-[11px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#8F1D22] text-white dark:bg-[#DF6C70] dark:text-[#161513]'
                    : suggested
                      ? 'border border-[#8F1D22]/60 text-[#8F1D22] dark:border-[#DF6C70]/60 dark:text-[#DF6C70] animate-pulse'
                      : 'opacity-70 hover:opacity-100'
                }`}
              >
                P{idx + 1}
              </button>
            );
          })}
        </div>
        {(isExam && examSession) ? (
          <span className="font-mono-tabular text-[11px] font-semibold px-1.5 border-l border-current/15">
            {fmtTime(examSecondsLeft)}
          </span>
        ) : audioProgress.duration > 0 ? (
          <span className="font-mono-tabular text-[11px] opacity-80 px-1.5 border-l border-current/15">
            {fmtTime(Math.floor(audioProgress.currentTime))}
          </span>
        ) : null}
        {!submitted && (
          <button
            type="button"
            onClick={() => setConfirmingSubmit(true)}
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#EFE9DE] text-[#161513] hover:bg-white'
                : 'bg-[#1F1B16] text-[#FDFBF7] hover:bg-[#342D25]'
            }`}
          >
            Сдать
          </button>
        )}
      </FocusFloatingPill>

      {confirmingSubmit && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className={`max-w-sm w-full rounded-2xl border p-6 space-y-4 shadow-xl ${cardCls}`}>
            <h2 className="font-display text-lg font-semibold">
              {isExam ? 'Завершить раздел Listening?' : 'Сдать Listening на проверку?'}
            </h2>
            <p className={`text-sm ${subtleTextCls}`}>
              {totalQuestions - totalAnswered > 0
                ? isExam
                  ? `Без ответа осталось вопросов: ${totalQuestions - totalAnswered}. Перейти к следующему разделу (Reading)?`
                  : `Без ответа осталось вопросов: ${totalQuestions - totalAnswered}. Завершить тест и посмотреть разбор?`
                : isExam
                  ? 'Сохранить ответы и перейти к следующему разделу (Reading)?'
                  : 'Завершить тест и посмотреть результат и транскрипт?'}
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmingSubmit(false)}
                className={`rounded-lg border px-4 py-2 text-sm cursor-pointer ${secondaryBtnCls}`}
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingSubmit(false);
                  void handleSubmit();
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-[#EFE9DE] text-[#161513] hover:bg-white'
                    : 'bg-[#1F1B16] text-[#FDFBF7] hover:bg-[#342D25]'
                }`}
              >
                {isExam ? 'Перейти к Reading' : 'Проверить ответы'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmingReset && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className={`max-w-sm w-full rounded-2xl border p-6 space-y-4 shadow-xl ${cardCls}`}>
            <h2 className="font-display text-lg font-semibold">Сбросить все ответы?</h2>
            <p className={`text-sm ${subtleTextCls}`}>
              Введённые ответы ({totalAnswered}) и прогресс аудио будут очищены. Это действие нельзя отменить.
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className={`rounded-lg border px-4 py-2 text-sm cursor-pointer ${secondaryBtnCls}`}
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingReset(false);
                  handleReset();
                }}
                className="rounded-lg bg-[#8F1D22] px-4 py-2 text-sm font-medium text-white hover:bg-[#741519] cursor-pointer"
              >
                Сбросить
              </button>
            </div>
          </div>
        </div>
      )}

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.images[lightboxImage.index].title}
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-2 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#1D1F23] text-zinc-100 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 sm:px-4 py-2.5">
              <span className="text-xs sm:text-sm font-medium truncate">
                {lightboxImage.images[lightboxImage.index].title}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxZoom((z) => (z === 2 ? 1.5 : 1))
                  }
                  disabled={lightboxZoom === 1}
                  aria-label="Уменьшить масштаб"
                  className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="font-mono-tabular text-xs w-10 text-center">
                  {Math.round(lightboxZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxZoom((z) => (z === 1 ? 1.5 : 2))
                  }
                  disabled={lightboxZoom === 2}
                  aria-label="Увеличить масштаб"
                  className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                {lightboxImage.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setLightboxZoom(1);
                        setLightboxImage((prev) =>
                          prev
                            ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
                            : null,
                        );
                      }}
                      aria-label="Предыдущий лист"
                      className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLightboxZoom(1);
                        setLightboxImage((prev) =>
                          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null,
                        );
                      }}
                      aria-label="Следующий лист"
                      className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Закрыть просмотр"
                  className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-auto bg-white p-3 sm:p-5">
              <img
                src={lightboxImage.images[lightboxImage.index].src}
                alt={lightboxImage.images[lightboxImage.index].alt}
                style={{ width: `${lightboxZoom * 100}%`, maxWidth: 'none' }}
                className="mx-auto rounded-lg object-contain transition-[width] duration-150"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
