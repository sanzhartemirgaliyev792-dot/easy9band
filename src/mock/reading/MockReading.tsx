import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Eraser,
  Eye,
  EyeOff,
  Flag,
  GripVertical,
  Highlighter,
  Loader2,
  StickyNote,
  Strikethrough,
  X,
} from 'lucide-react';
import { FeedbackForm } from '../../components/FeedbackForm';
import { FocusFloatingPill, FocusModeButton } from '../../components/FocusModeControls';
import type { ResultBreakdownBar } from '../../components/ResultHeroCard';
import { useFocusMode } from '../../lib/focusMode';
import { ReadingReviewSplit } from './ReadingReviewSplit';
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
  EmptyState,
  LoadingState,
  PageTransition,
  SurfaceCard,
} from '../../components/ui/DesignSystem';
import {
  getPreviousBandForModule,
  recordAttempt,
  recordQuestionOutcomes,
  type QuestionCategory,
} from '../../lib/progress';
import {
  hasSubmittedSessionOnDevice,
  submitSchoolResult,
  validateSessionCode,
  type StorageStatus,
} from '../../lib/schoolClient';
import { useLiveProgressReporter } from '../../lib/useLiveProgress';
import {
  useActivityTracker,
  useBeforeUnload,
  useNowTick,
  useSavedIndicator,
} from '../../lib/useExamProtection';
import { markVariantSeen, pickVariant } from '../../lib/variantPicker';
import {
  addHighlightSpan,
  extractSelectionSegments,
  hydrateHighlightSpans,
  removeHighlightSpan,
  serializeHighlightSpans,
  updateHighlightSpanNote,
  type HighlightSpan,
  type SelectionSegment,
} from './highlightUtils';
import {
  READING_VARIANT_IDS,
  type MockReadingGradeResult,
  type PublicMockGroup,
  type PublicMockQuestion,
  type PublicMockReadingVariant,
} from './types';

const SCOPE = 'mock-reading';
const SHORT_SCOPE = 'short-reading';
const STORAGE_KEY = 'mock_reading_attempt';
const SHORT_STORAGE_KEY = 'short_reading_attempt';

export interface ReadingExamSession {
  variantId: string;
  endsAt: number;
  initialAnswers: Record<number, string>;
  initialFlagged?: Record<number, boolean>;
  initialHighlights?: Record<string, string[]>;
  onUpdateState?: (state: {
    answers: Record<number, string>;
    flagged: Record<number, boolean>;
    highlights: Record<string, string[]>;
  }) => void;
  onCompleteSection: (answers: Record<number, string>, grade: MockReadingGradeResult) => void;
}

interface Saved {
  variantId: string;
  singlePartIndex?: number | null;
  endsAt: number | null;
  answers: Record<number, string>;
  flagged: Record<number, boolean>;
  highlights: Record<string, string[]>;
  highlightNotes?: Record<string, string>;
  highlightSpans?: Record<string, HighlightSpan[]>;
  submitted: boolean;
  gradeResult: MockReadingGradeResult | null;
  studentName?: string;
  studentGroup?: string;
  sessionCode?: string;
  tabSwitches?: number;
}

function readRawSaved(storageKey: string): Saved | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    // ignore
  }
  return null;
}

const fmtTime = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

function focusNextReadingInput(currentEl: HTMLInputElement) {
  const all = Array.from(
    document.querySelectorAll<HTMLInputElement>('input[data-reading-input="true"]:not([disabled])'),
  );
  const idx = all.indexOf(currentEl);
  if (idx >= 0 && idx + 1 < all.length) {
    const next = all[idx + 1];
    next.focus();
    next.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function renderHighlightedText(
  text: string,
  spans: HighlightSpan[],
  onSelectHighlight: (span: HighlightSpan) => void,
) {
  if (spans.length === 0) return text;

  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const span of spans) {
    const start = Math.max(cursor, Math.min(text.length, span.start));
    const end = Math.max(start, Math.min(text.length, span.end));
    if (end <= start) continue;

    if (start > cursor) {
      nodes.push(text.slice(cursor, start));
    }

    const chunk = text.slice(start, end);
    nodes.push(
      <mark
        key={`${start}-${end}`}
        onClick={(e) => {
          const sel = window.getSelection();
          if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
            return;
          }
          e.stopPropagation();
          onSelectHighlight(span);
        }}
        title={
          span.note
            ? `Заметка: ${span.note} (нажмите для просмотра или удаления)`
            : 'Нажмите, чтобы добавить заметку или снять выделение'
        }
        className="cursor-pointer rounded bg-amber-200/90 px-0.5 text-slate-900 hover:bg-amber-300/90 dark:bg-amber-300/85 dark:text-slate-950 dark:hover:bg-amber-200"
      >
        {chunk}
        {span.note && (
          <span
            data-highlight-badge="true"
            aria-hidden="true"
            className="ml-0.5 inline-block rounded bg-amber-500/30 px-1 text-[10px] font-semibold text-amber-950 align-super select-none"
          >
            ✎
          </span>
        )}
      </mark>,
    );
    cursor = end;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return nodes.length > 0 ? nodes : text;
}

interface DevReadingAnswerHint {
  answer: string;
  allAnswers: string[];
  evidenceParagraph?: string;
  evidenceSnippet?: string;
}

export function MockReading({
  onExit,
  examSession,
  theme,
  onToggleTheme,
  developerToken = null,
  singlePartIndex = null,
}: {
  onExit: () => void;
  examSession?: ReadingExamSession;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  developerToken?: string | null;
  singlePartIndex?: number | null;
}) {
  const isShortDrill = singlePartIndex !== null && singlePartIndex !== undefined;
  const [localTheme, setLocalTheme] = useState<'light' | 'dark'>('light');
  const activeTheme = theme ?? localTheme;
  const handleToggleTheme =
    onToggleTheme ?? (() => setLocalTheme((prev) => (prev === 'dark' ? 'light' : 'dark')));

  const [variant, setVariant] = useState<PublicMockReadingVariant | null>(null);
  const [devAnswers, setDevAnswers] = useState<Record<number, DevReadingAnswerHint> | null>(null);
  const [initialSaved, setInitialSaved] = useState<Saved | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [pendingStartParticipant, setPendingStartParticipant] = useState<SchoolParticipantInput | null>(null);

  const examVariantId = examSession?.variantId;
  const activeStorageKey = isShortDrill ? SHORT_STORAGE_KEY : STORAGE_KEY;
  const activeScope = isShortDrill ? SHORT_SCOPE : SCOPE;

  const loadVariant = useCallback(
    async (excludeId?: string, forcedVariantId?: string) => {
      setLoading(true);
      setError(null);
      try {
        let targetId: string;
        let saved: Saved | null = null;

        if (forcedVariantId) {
          targetId = forcedVariantId;
        } else if (examVariantId) {
          targetId = examVariantId;
        } else if (isShortDrill) {
          const rawShort = excludeId ? null : readRawSaved(SHORT_STORAGE_KEY);
          if (
            rawShort &&
            rawShort.singlePartIndex === singlePartIndex &&
            typeof rawShort.variantId === 'string' &&
            rawShort.variantId.length > 0 &&
            (rawShort.endsAt !== null || rawShort.submitted)
          ) {
            saved = rawShort;
            targetId = rawShort.variantId;
          } else {
            const picked = pickVariant(
              SHORT_SCOPE,
              READING_VARIANT_IDS.map((id) => ({ id })),
              excludeId,
            );
            targetId = picked.id;
          }
        } else {
          saved = excludeId ? null : readRawSaved(STORAGE_KEY);
          if (
            saved &&
            typeof saved.variantId === 'string' &&
            saved.variantId.length > 0 &&
            (saved.endsAt !== null || saved.submitted)
          ) {
            targetId = saved.variantId;
          } else {
            const picked = pickVariant(
              SCOPE,
              READING_VARIANT_IDS.map((id) => ({ id })),
              excludeId,
            );
            targetId = picked.id;
          }
        }

        const headers: Record<string, string> | undefined = developerToken
          ? { Authorization: `Bearer ${developerToken}` }
          : undefined;
        const partParam = isShortDrill ? `&partIndex=${singlePartIndex}` : '';
        const res = await fetch(
          `/api/mock-reading/start?variantId=${encodeURIComponent(targetId)}${partParam}`,
          { cache: 'no-store', headers },
        );
        const data = (await res.json().catch(() => null)) as
          | {
              variant?: PublicMockReadingVariant;
              devAnswers?: Record<number, DevReadingAnswerHint>;
              error?: string;
            }
          | null;
        if (!res.ok || !data?.variant) {
          throw new Error(data?.error || 'Не удалось загрузить вариант Mock Reading.');
        }
        setVariant(data.variant);
        setDevAnswers(data.devAnswers ?? null);
        setInitialSaved(
          !examVariantId && !forcedVariantId && saved && saved.variantId === data.variant.id
            ? saved
            : null,
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки теста.');
      } finally {
        setLoading(false);
      }
    },
    [examVariantId, developerToken, isShortDrill, singlePartIndex],
  );

  useEffect(() => {
    void loadVariant();
  }, [loadVariant]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
        <LoadingState label="Загружаем Academic Reading…" />
      </div>
    );
  }

  if (!variant || error) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
        <div className="space-y-4 w-full max-w-xl">
          <EmptyState
            tone="error"
            title="Вариант Reading недоступен"
            description={error ?? 'Не удалось загрузить экзаменационный вариант.'}
            actionLabel="Повторить"
            onAction={() => void loadVariant()}
          />
          {!examSession && (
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

  return (
    <MockReadingRun
      key={`${variant.id}-${run}`}
      variant={variant}
      initialSaved={initialSaved}
      autoStartParticipant={pendingStartParticipant}
      storageKey={activeStorageKey}
      variantScope={activeScope}
      examSession={examSession}
      theme={activeTheme}
      onToggleTheme={handleToggleTheme}
      onExit={onExit}
      devAnswers={developerToken ? devAnswers : null}
      singlePartIndex={singlePartIndex}
      onSwitchLockedVariant={(lockedVariantId, participantInfo) => {
        setPendingStartParticipant(participantInfo);
        setRun((r) => r + 1);
        void loadVariant(undefined, lockedVariantId);
      }}
      onRestart={() => {
        const currentId = variant.id;
        setPendingStartParticipant(null);
        setRun((r) => r + 1);
        void loadVariant(currentId);
      }}
    />
  );
}

function MockReadingRun({
  variant,
  initialSaved,
  autoStartParticipant = null,
  storageKey,
  variantScope,
  examSession,
  theme,
  onToggleTheme,
  onExit,
  onRestart,
  onSwitchLockedVariant,
  devAnswers,
  singlePartIndex = null,
}: {
  variant: PublicMockReadingVariant;
  initialSaved: Saved | null;
  autoStartParticipant?: SchoolParticipantInput | null;
  storageKey: string;
  variantScope: string;
  examSession?: ReadingExamSession;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExit: () => void;
  onRestart: () => void;
  onSwitchLockedVariant: (lockedId: string, participant: SchoolParticipantInput) => void;
  devAnswers: Record<number, DevReadingAnswerHint> | null;
  singlePartIndex?: number | null;
}) {
  const isExam = Boolean(examSession);
  const isShortDrill = singlePartIndex !== null && singlePartIndex !== undefined;
  const DURATION_SEC = variant.durationMinutes * 60;
  const ALL_QUESTIONS: PublicMockQuestion[] = useMemo(
    () => variant.parts.flatMap((p) => p.groups.flatMap((g) => g.questions)),
    [variant],
  );

  const [endsAt, setEndsAt] = useState<number | null>(
    examSession
      ? examSession.endsAt
      : autoStartParticipant
        ? Date.now() + DURATION_SEC * 1000
        : (initialSaved?.endsAt ?? null),
  );
  const [answers, setAnswers] = useState<Record<number, string>>(
    examSession ? examSession.initialAnswers : (initialSaved?.answers ?? {}),
  );
  const [flagged, setFlagged] = useState<Record<number, boolean>>(
    examSession ? (examSession.initialFlagged ?? {}) : (initialSaved?.flagged ?? {}),
  );
  const [highlightSpans, setHighlightSpans] = useState<Record<string, HighlightSpan[]>>(() =>
    hydrateHighlightSpans(
      variant,
      examSession ? undefined : initialSaved?.highlightSpans,
      examSession ? examSession.initialHighlights : initialSaved?.highlights,
      examSession ? undefined : initialSaved?.highlightNotes,
    ),
  );
  const [eliminated, setEliminated] = useState<Record<string, boolean>>({});
  const [strikeMode, setStrikeMode] = useState(false);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [splitPct, setSplitPct] = useState(50);
  const [collapsedBoxes, setCollapsedBoxes] = useState<Record<string, boolean>>({});
  const [activeHighlight, setActiveHighlight] = useState<{
    key: string;
    start: number;
    end: number;
    text: string;
  } | null>(null);
  const [editingNoteValue, setEditingNoteValue] = useState('');
  const [submitted, setSubmitted] = useState<boolean>(
    examSession ? false : (initialSaved?.submitted ?? false),
  );
  const [gradeResult, setGradeResult] = useState<MockReadingGradeResult | null>(
    examSession ? null : (initialSaved?.gradeResult ?? null),
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [partIdx, setPartIdx] = useState(0);
  const [mobilePane, setMobilePane] = useState<'passage' | 'questions'>('passage');
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [showDevAnswers, setShowDevAnswers] = useState(false);
  const [selectionHint, setSelectionHint] = useState<{
    segments: SelectionSegment[];
    x: number;
    y: number;
  } | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [participant, setParticipant] = useState<SchoolParticipantInput>({
    studentName: autoStartParticipant?.studentName ?? initialSaved?.studentName ?? '',
    studentGroup: autoStartParticipant?.studentGroup ?? initialSaved?.studentGroup ?? '',
    sessionCode: autoStartParticipant?.sessionCode ?? initialSaved?.sessionCode ?? '',
  });
  const [preStartError, setPreStartError] = useState<string | null>(null);
  const [validatingSession, setValidatingSession] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [recordedPreviousBand, setRecordedPreviousBand] = useState<number | null | undefined>(undefined);
  const { isFocusMode } = useFocusMode();

  const serializedHighlights = useMemo(
    () => serializeHighlightSpans(highlightSpans),
    [highlightSpans],
  );
  const now = useNowTick(Boolean(endsAt && !submitted), 1000);
  useBeforeUnload(Boolean((endsAt !== null || isExam) && !submitted));
  const { justSaved } = useSavedIndicator(
    JSON.stringify({ answers, flagged, highlightSpans }),
    Boolean((endsAt !== null || isExam) && !submitted),
  );
  const { metrics: activityMetrics } = useActivityTracker(
    !isExam && Boolean(endsAt) && !submitted,
    { tabSwitches: initialSaved?.tabSwitches ?? 0 },
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submitStartedRef = useRef(false);
  const resultSentRef = useRef<string | null>(null);
  const examSessionRef = useRef(examSession);
  examSessionRef.current = examSession;
  const firstSyncRef = useRef(true);
  const splitContainerRef = useRef<HTMLElement | null>(null);
  const passagePaneRef = useRef<HTMLElement | null>(null);
  const questionsPaneRef = useRef<HTMLElement | null>(null);
  const selectionPopoverRef = useRef<HTMLDivElement | null>(null);
  const noteDraftRef = useRef<string | null>(noteDraft);
  noteDraftRef.current = noteDraft;
  const splitCleanupRef = useRef<(() => void) | null>(null);
  const savedMobileScrollRef = useRef<{ passage: number; questions: number }>({
    passage: 0,
    questions: 0,
  });

  useEffect(() => {
    return () => {
      splitCleanupRef.current?.();
    };
  }, []);

  // Сохранение состояния (Short Reading хранится отдельно и никогда не перезаписывает Mock Reading)
  useEffect(() => {
    if (isExam) {
      if (firstSyncRef.current) {
        firstSyncRef.current = false;
        return;
      }
      examSessionRef.current?.onUpdateState?.({
        answers,
        flagged,
        highlights: serializedHighlights,
      });
      return;
    }
    if (endsAt === null && !submitted) return;
    try {
      const payload: Saved = {
        variantId: variant.id,
        singlePartIndex,
        endsAt,
        answers,
        flagged,
        highlights: serializedHighlights,
        highlightSpans,
        submitted,
        gradeResult,
        studentName: participant.studentName,
        studentGroup: participant.studentGroup,
        sessionCode: participant.sessionCode,
        tabSwitches: activityMetrics.tabSwitches,
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    isExam,
    storageKey,
    variant.id,
    singlePartIndex,
    endsAt,
    answers,
    flagged,
    serializedHighlights,
    highlightSpans,
    submitted,
    gradeResult,
    participant,
    activityMetrics.tabSwitches,
  ]);

  useEffect(() => {
    if (submitted) markVariantSeen(variantScope, variant.id);
  }, [submitted, variant.id, variantScope]);

  useLiveProgressReporter({
    enabled: !isExam && !isShortDrill && (endsAt !== null || submitted),
    sessionCode: participant.sessionCode,
    attemptKey: `mr-${variant.id}-${endsAt ?? 'done'}`,
    studentName: participant.studentName,
    studentGroup: participant.studentGroup,
    mode: 'mock-reading',
    stage: submitted ? 'completed' : 'reading',
    detail: submitted ? 'Reading сдан' : `Reading · Passage ${partIdx + 1}`,
    sectionEndsAt: submitted ? null : endsAt,
    startedAt: endsAt ? endsAt - DURATION_SEC * 1000 : Date.now(),
    tabSwitches: activityMetrics.tabSwitches,
    pasteCount: 0,
  });

  const sendSchoolResult = useCallback(
    async (grade: MockReadingGradeResult) => {
      if (isExam || isShortDrill) return;
      setSaveStatus('saving');
      setSaveError(null);
      const wrongCount = Math.max(0, grade.total - grade.score);
      const wrongNums = grade.perQuestion.filter((q) => !q.correct).map((q) => q.n);
      const res = await submitSchoolResult({
        dedupeKey: `mock-reading:${variant.id}:${endsAt ?? 'done'}`,
        studentName: participant.studentName.trim() || 'Ученик (без имени)',
        studentGroup: participant.studentGroup.trim(),
        sessionCode: participant.sessionCode.trim().toUpperCase(),
        mode: 'mock-reading',
        completedAt: new Date().toISOString(),
        bands: {
          reading: grade.band,
          overall: grade.band,
        },
        summary: {
          readingRaw: `${grade.score}/${grade.total}`,
          wrongCount,
          totalQuestions: grade.total,
          summaryText: `Reading (${grade.title}): ${grade.score}/${grade.total}, ошибок: ${wrongCount}`,
        },
        integrity: {
          tabSwitches: activityMetrics.tabSwitches,
          pasteCount: 0,
          pastedChars: 0,
        },
        wrongQuestions: {
          readingVariantId: variant.id,
          readingWrong: wrongNums,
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
      isShortDrill,
      variant.id,
      endsAt,
      participant.studentName,
      participant.studentGroup,
      participant.sessionCode,
      activityMetrics.tabSwitches,
    ],
  );

  // Запись прогресса только для standalone Mock Reading / Short Reading
  useEffect(() => {
    if (isExam || !gradeResult) return;
    const key = `${isShortDrill ? 'short-reading' : 'mock-reading'}:${variant.id}:${endsAt ?? 'done'}`;
    const savedAttempt = recordAttempt({
      dedupeKey: key,
      module: 'reading',
      mode: isShortDrill ? 'training' : 'mock',
      band: gradeResult.band,
      raw: gradeResult.score,
      total: gradeResult.total,
      label: isShortDrill
        ? `Короткий Reading · ${gradeResult.title}`
        : `Mock Reading · ${gradeResult.title}`,
    });
    if (savedAttempt) {
      setRecordedPreviousBand(
        typeof savedAttempt.previousBand === 'number' ? savedAttempt.previousBand : null,
      );
    }
    if (resultSentRef.current !== key) {
      resultSentRef.current = key;
      const categoryByN = new Map<number, QuestionCategory>();
      const promptByN = new Map<number, string>();
      for (const part of variant.parts) {
        for (const group of part.groups) {
          const cat: QuestionCategory =
            group.input === 'tfng'
              ? 'TFNG / YNNG'
              : group.input === 'text'
                ? 'Gap-fill'
                : group.input === 'letter'
                  ? 'Matching'
                  : 'Multiple Choice';
          for (const q of group.questions) {
            categoryByN.set(q.n, cat);
            promptByN.set(q.n, q.text);
          }
        }
      }
      recordQuestionOutcomes(
        'reading',
        isShortDrill ? `Короткий Reading · ${gradeResult.title}` : `Mock Reading · ${gradeResult.title}`,
        gradeResult.perQuestion.map((item) => ({
          category: categoryByN.get(item.n) ?? 'Multiple Choice',
          questionNumber: item.n,
          userAnswer: item.userAnswer,
          correctAnswer: item.correctAnswer,
          correct: item.correct,
          flagged: Boolean(flagged[item.n]),
          prompt: promptByN.get(item.n),
          evidenceParagraph: item.evidenceParagraph,
          evidenceSnippet: item.evidenceSnippet,
          variantId: variant.id,
        })),
        { attemptId: savedAttempt?.id },
      );
      if (!isShortDrill) {
        void sendSchoolResult(gradeResult);
      }
    }
  }, [isExam, isShortDrill, gradeResult, variant.id, variant.parts, endsAt, flagged, sendSchoolResult]);

  // Таймер синхронизируется через useNowTick (Date.now + visibilitychange/focus)

  const submitToServer = useCallback(async () => {
    if (submitStartedRef.current) return;
    submitStartedRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    if (!isExam) setSubmitted(true);
    try {
      const res = await fetch('/api/mock-reading/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          variantId: variant.id,
          answers: answersRef.current,
          ...(singlePartIndex !== null ? { partIndex: singlePartIndex } : {}),
        }),
      });
      const payload = (await res.json().catch(() => null)) as
        | (MockReadingGradeResult & { error?: string })
        | null;
      if (!res.ok || !payload || typeof payload.score !== 'number') {
        throw new Error(payload?.error || `Ошибка проверки (${res.status})`);
      }

      markVariantSeen(variantScope, variant.id);

      if (examSessionRef.current) {
        setSubmitted(true);
        examSessionRef.current.onCompleteSection(answersRef.current, payload);
        return;
      }

      setGradeResult(payload);
    } catch (err) {
      submitStartedRef.current = false;
      setSubmitError(err instanceof Error ? err.message : 'Не удалось проверить тест.');
    } finally {
      setSubmitting(false);
    }
  }, [variant.id, isExam, singlePartIndex, variantScope]);

  // Автосдача по окончании времени
  useEffect(() => {
    if (endsAt && !submitted && !submitError && now >= endsAt) {
      void submitToServer();
    }
  }, [now, endsAt, submitted, submitError, submitToServer]);

  // Догрузка результата после перезагрузки на экране сдачи
  useEffect(() => {
    if (!isExam && submitted && !gradeResult && !submitting && !submitError && !submitStartedRef.current) {
      void submitToServer();
    }
  }, [isExam, submitted, gradeResult, submitting, submitError, submitToServer]);

  const secondsLeft = endsAt ? Math.max(0, Math.floor((endsAt - now) / 1000)) : DURATION_SEC;
  const answeredCount = ALL_QUESTIONS.filter((q) => answers[q.n]?.trim()).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  const setAnswer = (n: number, v: string) => setAnswers((p) => ({ ...p, [n]: v }));
  const toggleFlag = (n: number) => setFlagged((p) => ({ ...p, [n]: !p[n] }));
  const toggleEliminated = (n: number, val: string) =>
    setEliminated((p) => ({ ...p, [`${n}:${val}`]: !p[`${n}:${val}`] }));

  const currentPart = variant.parts[partIdx] ?? variant.parts[0];
  const currentPartParaTextMap = useMemo(() => {
    const map = new Map<string, string>();
    currentPart.passage.paragraphs.forEach((p, idx) => {
      map.set(`${partIdx}-${idx}`, p.text);
    });
    return map;
  }, [currentPart, partIdx]);
  const currentPartParaTextMapRef = useRef(currentPartParaTextMap);
  currentPartParaTextMapRef.current = currentPartParaTextMap;

  const capturePassageSelection = useCallback((clearIfEmpty: boolean) => {
    if (noteDraftRef.current !== null) return;
    const passageEl = passagePaneRef.current;
    if (!passageEl) return;

    const extracted = extractSelectionSegments(passageEl, currentPartParaTextMapRef.current);
    if (!extracted) {
      if (clearIfEmpty) setSelectionHint(null);
      return;
    }

    const { segments, rect } = extracted;
    const popoverWidth = 260;
    const x = Math.min(
      Math.max(12, window.innerWidth - popoverWidth - 12),
      Math.max(12, rect.left + rect.width / 2 - popoverWidth / 2),
    );
    const y =
      rect.top >= 64
        ? rect.top - 48
        : Math.min(window.innerHeight - 64, rect.bottom + 8);

    setActiveHighlight(null);
    setSelectionHint({ segments, x, y });
  }, []);

  // Dismiss floating highlight popover when the passage pane scrolls on desktop (never while typing a note)
  useEffect(() => {
    if (!selectionHint) return;
    const passageEl = passagePaneRef.current;
    if (!passageEl) return;
    const hideOnScroll = () => {
      if (window.innerWidth >= 768 && noteDraftRef.current === null) {
        setSelectionHint(null);
      }
    };
    passageEl.addEventListener('scroll', hideOnScroll, { passive: true });
    return () => passageEl.removeEventListener('scroll', hideOnScroll);
  }, [selectionHint]);

  // Dismiss selection popover when clicking outside it
  useEffect(() => {
    if (!selectionHint) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (target && selectionPopoverRef.current?.contains(target)) return;
      setSelectionHint(null);
      setNoteDraft(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [selectionHint]);

  // Touch & keyboard selectionchange listener so iPad/phone/Shift+Arrow highlighting works reliably
  useEffect(() => {
    const isTestVisible = Boolean((isExam || endsAt) && !submitted);
    if (!isTestVisible) return;

    let timer: number | null = null;
    const onSelectionChange = () => {
      if (noteDraftRef.current !== null) return;
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        capturePassageSelection(false);
      }, 130);
    };

    document.addEventListener('selectionchange', onSelectionChange);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('selectionchange', onSelectionChange);
    };
  }, [isExam, endsAt, submitted, capturePassageSelection]);

  const startSplitResize = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = splitContainerRef.current;
    if (!container) return;
    e.preventDefault();
    splitCleanupRef.current?.();
    const rect = container.getBoundingClientRect();
    const onMove = (moveEvt: PointerEvent) => {
      const pct = ((moveEvt.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(32, Math.min(68, Math.round(pct * 10) / 10)));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      splitCleanupRef.current = null;
    };
    splitCleanupRef.current = onUp;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const switchMobilePane = (nextPane: 'passage' | 'questions') => {
    if (nextPane === mobilePane) return;
    if (mobilePane === 'passage' && passagePaneRef.current) {
      savedMobileScrollRef.current.passage = passagePaneRef.current.scrollTop;
    } else if (mobilePane === 'questions' && questionsPaneRef.current) {
      savedMobileScrollRef.current.questions = questionsPaneRef.current.scrollTop;
    }
    setMobilePane(nextPane);
    window.requestAnimationFrame(() => {
      if (nextPane === 'passage' && passagePaneRef.current) {
        passagePaneRef.current.scrollTop = savedMobileScrollRef.current.passage;
      } else if (nextPane === 'questions' && questionsPaneRef.current) {
        questionsPaneRef.current.scrollTop = savedMobileScrollRef.current.questions;
      }
    });
  };

  const selectPart = (nextIdx: number) => {
    setSelectionHint(null);
    setNoteDraft(null);
    setActiveHighlight(null);
    setPartIdx(nextIdx);
    savedMobileScrollRef.current = { passage: 0, questions: 0 };
    window.requestAnimationFrame(() => {
      passagePaneRef.current?.scrollTo({ top: 0 });
      questionsPaneRef.current?.scrollTo({ top: 0 });
    });
  };

  const start = async () => {
    const cleanCode = participant.sessionCode.trim().toUpperCase();
    if (!isShortDrill && cleanCode && !participant.studentName.trim()) {
      setPreStartError('При вводе кода сессии обязательно укажите имя и фамилию ученика.');
      return;
    }
    if (!isShortDrill && cleanCode) {
      setValidatingSession(true);
      const check = await validateSessionCode(cleanCode);
      setValidatingSession(false);
      if (!check.valid) {
        setPreStartError(check.error || 'Код сессии недействителен.');
        return;
      }
      if (check.session?.blockRepeat && hasSubmittedSessionOnDevice(cleanCode, 'mock-reading')) {
        setPreStartError(
          `В сессии «${cleanCode}» повторная сдача с одного устройства отключена преподавателем.`,
        );
        return;
      }
      const locked = check.session?.fixedVariant?.reading;
      if (locked && locked !== variant.id) {
        onSwitchLockedVariant(locked, {
          studentName: participant.studentName.trim(),
          studentGroup: participant.studentGroup.trim(),
          sessionCode: cleanCode,
        });
        return;
      }
    }
    setPreStartError(null);
    setEndsAt(Date.now() + DURATION_SEC * 1000);
  };

  const restart = () => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    onRestart();
  };

  const jumpTo = (n: number) => {
    const idx = variant.parts.findIndex((p) => p.groups.some((g) => g.questions.some((q) => q.n === n)));
    if (idx >= 0 && idx !== partIdx) {
      setSelectionHint(null);
      setNoteDraft(null);
      setActiveHighlight(null);
      setPartIdx(idx);
      savedMobileScrollRef.current = { passage: 0, questions: 0 };
      setMobilePane('questions');
    } else {
      switchMobilePane('questions');
    }
    window.setTimeout(
      () => document.getElementById(`q-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      60,
    );
  };

  const handlePassageMouseUp = () => {
    capturePassageSelection(true);
  };

  const applyHighlight = (note?: string) => {
    if (!selectionHint || selectionHint.segments.length === 0) return;
    const trimmedNote = note?.trim().slice(0, 180) || undefined;
    const { segments } = selectionHint;
    setHighlightSpans((prev) => {
      const next = { ...prev };
      segments.forEach((seg, idx) => {
        next[seg.key] = addHighlightSpan(next[seg.key] ?? [], {
          start: seg.start,
          end: seg.end,
          note: idx === 0 ? trimmedNote : undefined,
        });
      });
      return next;
    });
    window.getSelection()?.removeAllRanges();
    setSelectionHint(null);
    setNoteDraft(null);
  };

  const openHighlightInspector = (key: string, span: HighlightSpan, paraText: string) => {
    setSelectionHint(null);
    setNoteDraft(null);
    setActiveHighlight({
      key,
      start: span.start,
      end: span.end,
      text: paraText.slice(span.start, span.end),
    });
    setEditingNoteValue(span.note ?? '');
  };

  const saveHighlightNote = (key: string, start: number, end: number, note: string) => {
    setHighlightSpans((prev) => ({
      ...prev,
      [key]: updateHighlightSpanNote(prev[key] ?? [], start, end, note),
    }));
    setActiveHighlight(null);
  };

  const removeHighlightItem = (key: string, start: number, end: number) => {
    setHighlightSpans((prev) => {
      const nextList = removeHighlightSpan(prev[key] ?? [], start, end);
      const copy = { ...prev };
      if (nextList.length > 0) copy[key] = nextList;
      else delete copy[key];
      return copy;
    });
    setActiveHighlight((cur) =>
      cur && cur.key === key && cur.start === start && cur.end === end ? null : cur,
    );
  };

  const shell =
    'min-h-screen overflow-x-hidden bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors';
  const card = 'rounded-xl border border-[#1F1B16]/12 bg-[#FDFBF7] shadow-xs dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18]';
  const isDark = theme === 'dark';

  /* ---------- Стартовый экран (только для standalone Mock Reading / Short Reading) ---------- */
  if (!isExam && !endsAt && !submitted) {
    return (
      <div className={`${shell} flex items-center justify-center p-6`}>
        <SurfaceCard className="max-w-lg w-full space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono-tabular text-xs text-[#8F1D22] dark:text-[#DF6C70]">
                {isShortDrill ? 'easy9band · Короткая тренировка' : 'easy9band · Строгий экзамен'}
              </p>
              <h1 className="mt-1 font-editorial text-2xl sm:text-3xl font-normal text-[#1F1B16] dark:text-[#EFE9DE]">
                {isShortDrill
                  ? `Короткий Reading · Part ${(singlePartIndex ?? 0) + 1}`
                  : 'Mock Reading (Academic)'}
              </h1>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FocusModeButton compact />
              <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
            </div>
          </div>
          <ul className="space-y-2.5 text-base text-[#584F45] dark:text-[#ADA69B]">
            <li>
              •{' '}
              {isShortDrill
                ? `1 академический текст (${ALL_QUESTIONS.length} вопросов) — формат одной части IELTS`
                : '3 академических текста, 40 экзаменационных вопросов'}
            </li>
            <li>• {variant.durationMinutes} минут без паузы, как на компьютерном IELTS</li>
            <li>• Выделение текста, заметки и зачёркивание лишних вариантов (правый клик)</li>
            <li>• После сдачи откроется Split Review с подсветкой предложений-доказательств</li>
          </ul>
          {!isShortDrill && (
            <SchoolPreStartFields
              value={participant}
              onChange={(next) => {
                setParticipant(next);
                if (preStartError) setPreStartError(null);
              }}
              error={preStartError}
            />
          )}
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

  /* ---------- Результаты + разбор ответов (только для standalone Mock Reading) ---------- */
  if (submitted && !isExam) {
    const totalHighlights = Object.values(highlightSpans).reduce((acc, arr) => acc + arr.length, 0);
    const previousBand =
      recordedPreviousBand !== undefined
        ? recordedPreviousBand
        : gradeResult
          ? getPreviousBandForModule(
              'reading',
              gradeResult.band,
              `${isShortDrill ? 'short-reading' : 'mock-reading'}:${variant.id}:${endsAt ?? 'done'}`,
            )
          : null;

    const partBars: ResultBreakdownBar[] = gradeResult
      ? variant.parts.map((p, idx) => {
          const items = gradeResult.perQuestion.filter((q) => q.partIndex === idx);
          const correct = items.filter((q) => q.correct).length;
          const total = items.length || 1;
          const pct = Math.round((correct / total) * 100);
          return {
            label: `Part ${(singlePartIndex ?? idx) + 1} · ${p.passage.title}`,
            valueLabel: `${correct} / ${total} (${pct}%)`,
            percent: pct,
          };
        })
      : [];

    return (
      <div className={shell}>
        <AppHeader
          maxWidthClass="max-w-[1400px]"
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

        <PageTransition transitionKey="mock-reading-results" className="mx-auto max-w-[1400px] px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {gradeResult ? (
            <ReadingReviewSplit
              variant={variant}
              gradeResult={gradeResult}
              singlePartIndex={singlePartIndex}
              previousBand={previousBand}
              totalHighlights={totalHighlights}
              partBars={partBars}
              isDark={isDark}
              saveStatus={saveStatus}
              saveError={saveError}
              storageStatus={storageStatus}
              sessionCode={participant.sessionCode.trim().toUpperCase()}
              onRetrySave={() => void sendSchoolResult(gradeResult)}
            />
          ) : submitting ? (
            <LoadingState label="Проверяем ответы на сервере и ищем подтверждения в текстах…" />
          ) : (
            <EmptyState
              tone="error"
              title="Не удалось проверить тест"
              description={submitError ?? 'Ошибка проверки ответов.'}
              actionLabel="Повторить проверку"
              onAction={() => void submitToServer()}
            />
          )}

          {gradeResult && (
            <div className="max-w-3xl">
              <FeedbackForm
                context={isShortDrill ? 'short-reading' : 'mock-reading'}
                contrastMode={isDark ? 'white-on-black' : 'black-on-white'}
              />
            </div>
          )}
        </PageTransition>
      </div>
    );
  }

  /* ---------- Сам тест (Strict Light-Paper Exam Mode) ---------- */
  const part = currentPart;
  const timerLow = secondsLeft <= 300;
  const partHighlightsCount = part.passage.paragraphs.reduce(
    (sum, _, i) => sum + (highlightSpans[`${partIdx}-${i}`]?.length ?? 0),
    0,
  );

  const renderQuestion = (g: PublicMockGroup, q: PublicMockQuestion) => {
    const value = answers[q.n] ?? '';
    const isFlagged = !!flagged[q.n];
    const options = g.input === 'mcq' ? g.mcqOptions?.[q.n] ?? [] : g.options ?? [];

    return (
      <div
        key={q.n}
        id={`q-${q.n}`}
        className={`flex gap-3 rounded-xl border p-3.5 transition-colors font-reading ${
          isFlagged
            ? 'border-amber-400 bg-amber-50/40 dark:border-amber-500/60 dark:bg-amber-500/10'
            : 'border-[#1F1B16]/12 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18]'
        }`}
      >
        <span className="font-mono-tabular text-sm font-semibold w-7 shrink-0 pt-0.5 text-[#8F1D22] dark:text-[#DF6C70]">
          {q.n}
        </span>
        <div className="flex-1 space-y-2.5 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[15.5px] leading-[1.62] text-[#1F1B16] dark:text-[#EFE9DE]">{q.text}</p>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => toggleFlag(q.n)}
              title={isFlagged ? 'Снять пометку' : 'Вернуться к вопросу позже'}
              aria-label={isFlagged ? 'Снять пометку вопроса' : 'Отметить вопрос'}
              className={`shrink-0 rounded-md p-1.5 sm:p-1 transition-colors cursor-pointer ${
                isFlagged
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
          </div>

          {g.input === 'text' && (
            <input
              type="text"
              data-reading-input="true"
              enterKeyHint="next"
              value={value}
              onChange={(e) => setAnswer(q.n, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  focusNextReadingInput(e.currentTarget);
                }
              }}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 sm:py-1.5 text-base sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/[0.16] dark:bg-[#141518] dark:text-zinc-100"
            />
          )}

          {g.input === 'tfng' && (
            <div className="flex flex-wrap gap-2">
              {options.map((o) => {
                const isElim = Boolean(eliminated[`${q.n}:${o.value}`]);
                return (
                  <button
                    key={o.value}
                    type="button"
                    title="ПКМ или режим «Зачеркнуть» — убрать лишний вариант"
                    onContextMenu={(e) => {
                      e.preventDefault();
                      toggleEliminated(q.n, o.value);
                    }}
                    onClick={() => {
                      if (strikeMode) toggleEliminated(q.n, o.value);
                      else setAnswer(q.n, value === o.value ? '' : o.value);
                    }}
                    className={`min-h-[38px] sm:min-h-[32px] rounded-[6px] border px-3.5 sm:px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      value === o.value
                        ? 'border-[#1F1B16] bg-[#1F1B16] text-[#FDFBF7] dark:border-[#EFE9DE] dark:bg-[#EFE9DE] dark:text-[#161513]'
                        : isElim
                          ? 'border-[#1F1B16]/10 bg-transparent text-[#6C6357]/60 line-through dark:border-[#EFE9DE]/10 dark:text-[#90897E]/50'
                          : 'border-[#1F1B16]/16 bg-[#F2EDE3] text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:bg-[#191815] dark:text-[#EFE9DE] dark:hover:bg-[#262421]'
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          )}

          {g.input === 'letter' && (
            <div className="flex flex-wrap gap-1.5">
              {options.map((o) => {
                const isElim = Boolean(eliminated[`${q.n}:${o.value}`]);
                return (
                  <button
                    key={o.value}
                    type="button"
                    title="ПКМ или режим «Зачеркнуть» — убрать букву"
                    onContextMenu={(e) => {
                      e.preventDefault();
                      toggleEliminated(q.n, o.value);
                    }}
                    onClick={() => {
                      if (strikeMode) toggleEliminated(q.n, o.value);
                      else setAnswer(q.n, value === o.value ? '' : o.value);
                    }}
                    className={`h-10 w-10 sm:h-8 sm:w-8 rounded-[6px] border text-xs font-medium cursor-pointer transition-colors ${
                      value === o.value
                        ? 'border-[#1F1B16] bg-[#1F1B16] text-[#FDFBF7] dark:border-[#EFE9DE] dark:bg-[#EFE9DE] dark:text-[#161513]'
                        : isElim
                          ? 'border-[#1F1B16]/10 bg-transparent text-[#6C6357]/60 line-through dark:border-[#EFE9DE]/10 dark:text-[#90897E]/50'
                          : 'border-[#1F1B16]/16 bg-[#F2EDE3] text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:bg-[#191815] dark:text-[#EFE9DE] dark:hover:bg-[#262421]'
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          )}

          {g.input === 'mcq' && (
            <div className="space-y-1.5">
              {options.map((o) => {
                const isElim = Boolean(eliminated[`${q.n}:${o.value}`]);
                return (
                  <button
                    key={o.value}
                    type="button"
                    title="ПКМ или режим «Зачеркнуть» — убрать вариант"
                    onContextMenu={(e) => {
                      e.preventDefault();
                      toggleEliminated(q.n, o.value);
                    }}
                    onClick={() => {
                      if (strikeMode) toggleEliminated(q.n, o.value);
                      else setAnswer(q.n, value === o.value ? '' : o.value);
                    }}
                    className={`flex w-full min-h-[42px] sm:min-h-[38px] items-start gap-2.5 rounded-[8px] border px-3 py-2.5 sm:py-2 text-left text-sm cursor-pointer transition-colors ${
                      value === o.value
                        ? 'border-[#8F1D22] bg-[#8F1D22]/10 text-[#1F1B16] dark:border-[#DF6C70] dark:bg-[#DF6C70]/15 dark:text-[#EFE9DE]'
                        : isElim
                          ? 'border-[#1F1B16]/10 bg-transparent text-[#6C6357]/60 line-through dark:border-[#EFE9DE]/10 dark:text-[#90897E]/50'
                          : 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:hover:bg-[#262421]'
                    }`}
                  >
                    <span className="font-mono-tabular font-semibold text-[#8F1D22] dark:text-[#DF6C70]">
                      {o.value}
                    </span>
                    <span>{o.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {showDevAnswers && devAnswers?.[q.n] && (
            <div className="rounded-lg border border-amber-300 bg-amber-50/90 px-2.5 py-1.5 text-xs text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/12 dark:text-amber-200 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 font-medium">
                <span>Ответ (Dev):</span>
                <span className="font-mono-tabular font-semibold">
                  {devAnswers[q.n].allAnswers.join(' / ')}
                </span>
                {devAnswers[q.n].evidenceParagraph && (
                  <span className="rounded bg-amber-200/70 px-1.5 py-0.5 text-[11px] dark:bg-amber-500/25">
                    {devAnswers[q.n].evidenceParagraph}
                  </span>
                )}
              </div>
              {devAnswers[q.n].evidenceSnippet && (
                <p className="italic opacity-90">«{devAnswers[q.n].evidenceSnippet}»</p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`${shell} flex h-[100dvh] flex-col`}>
      {/* Верхняя панель (скрывается в режиме концентрации для абсолютно чистого экрана) */}
      {!isFocusMode && (
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#161513] px-3 sm:px-4 py-2">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#584F45] dark:text-[#ADA69B]">
          <BrandLogo className="hidden sm:inline" />
          <span className="hidden sm:inline text-[#6C6357] dark:text-[#90897E]">· Reading</span>
          {flaggedCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-amber-800 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-300">
              <Flag className="h-3 w-3" />
              {flaggedCount}
            </span>
          )}
          <span
            aria-live="polite"
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] ${
              justSaved
                ? 'border-[#1F7A4A]/40 bg-[#1F7A4A]/10 text-[#1F7A4A] dark:text-[#4CC38A] font-medium'
                : 'border-[#1F1B16]/12 bg-[#F2EDE3] text-[#6C6357] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] dark:text-[#90897E]'
            }`}
          >
            <Check className="h-3 w-3" />
            <span className="hidden xs:inline sm:inline">Сохранено</span>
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
          {devAnswers && (
            <button
              type="button"
              onClick={() => setShowDevAnswers((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                showDevAnswers
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                  : 'border-[#1F1B16]/16 bg-[#FDFBF7] text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] dark:text-[#ADA69B] dark:hover:bg-[#262421]'
              }`}
            >
              {showDevAnswers ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">Ответы (Dev)</span>
            </button>
          )}
          <FocusModeButton />
          <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
          <button
            type="button"
            disabled={submitting}
            onClick={() => setConfirmingSubmit(true)}
            className="rounded-[8px] bg-[#1F1B16] px-3.5 sm:px-4 h-9 text-xs sm:text-sm font-medium text-[#FDFBF7] hover:bg-[#342D25] dark:bg-[#EFE9DE] dark:text-[#161513] dark:hover:bg-white disabled:opacity-60 cursor-pointer whitespace-nowrap transition-colors"
          >
            {submitting
              ? 'Сохраняем…'
              : isExam
                ? `Завершить (${answeredCount}/${ALL_QUESTIONS.length})`
                : `Сдать (${answeredCount}/${ALL_QUESTIONS.length})`}
          </button>
        </div>
      </header>
      )}

      {submitError && (
        <div className="border-b border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 px-4 py-2 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
          <span>{submitError}</span>
          <button
            type="button"
            onClick={() => void submitToServer()}
            className="font-semibold underline cursor-pointer"
          >
            Повторить отправку
          </button>
        </div>
      )}

      {/* Вкладки частей + инструменты (скрываются в режиме концентрации) */}
      {!isFocusMode && (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] px-3 sm:px-4 py-1.5">
        <div className="flex gap-1 overflow-x-auto">
          {variant.parts.map((p, i) => {
            const qs = p.groups.flatMap((g) => g.questions);
            const done = qs.filter((q) => answers[q.n]?.trim()).length;
            return (
              <button
                key={i}
                type="button"
                onClick={() => selectPart(i)}
                className={`whitespace-nowrap rounded-[6px] px-3 py-1 text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                  i === partIdx
                    ? 'bg-[#FDFBF7] text-[#1F1B16] border border-[#8F1D22]/30 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:border-[#DF6C70]/35'
                    : 'text-[#584F45] hover:bg-[#EFE9DF] hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:bg-[#262421] dark:hover:text-[#EFE9DE]'
                }`}
              >
                Part {(singlePartIndex ?? i) + 1}{' '}
                <span className="font-mono-tabular text-[11px] sm:text-xs text-[#6C6357] dark:text-[#90897E]">
                  {done}/{qs.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#584F45] dark:text-[#ADA69B]">
          <div
            className="inline-flex items-center rounded-[6px] border border-[#1F1B16]/14 bg-[#FDFBF7] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] p-0.5"
            aria-label="Размер шрифта текста"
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

          <button
            type="button"
            tabIndex={-1}
            onClick={() => setStrikeMode((v) => !v)}
            aria-pressed={strikeMode}
            title="Включите, чтобы зачёркивать лишние варианты нажатием (для iPad/телефона; на ПК также работает ПКМ)"
            className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
              strikeMode
                ? 'border-[#8F1D22] bg-[#8F1D22] text-[#FDFBF7] dark:border-[#DF6C70] dark:bg-[#DF6C70] dark:text-[#161513]'
                : 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] dark:text-[#ADA69B] dark:hover:bg-[#262421]'
            }`}
          >
            <Strikethrough className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{strikeMode ? 'Зачёркивание вкл.' : 'Зачеркнуть'}</span>
          </button>

          <span className="hidden xl:inline-flex items-center gap-1">
            <Highlighter className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            Выделите текст для маркера/заметки
          </span>
          {partHighlightsCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setActiveHighlight(null);
                setHighlightSpans((prev) => {
                  const copy = { ...prev };
                  part.passage.paragraphs.forEach((_, idx) => {
                    delete copy[`${partIdx}-${idx}`];
                  });
                  return copy;
                });
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[#1F1B16]/14 px-2 py-1 text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#EFE9DE] dark:hover:bg-[#262421] cursor-pointer"
            >
              <Eraser className="h-3 w-3" />
              Снять ({partHighlightsCount})
            </button>
          )}
        </div>
      </div>
      )}

      {/* Мобильный переключатель Текст / Вопросы (только на телефонах < md; iPad 768px+ сразу в 2-колоночном Split-режиме!) */}
      <div className="grid grid-cols-2 gap-1 border-b border-[#1F1B16]/10 bg-[#F2EDE3] p-1.5 md:hidden dark:border-[#EFE9DE]/10 dark:bg-[#191815]">
        <button
          type="button"
          onClick={() => switchMobilePane('passage')}
          className={`rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
            mobilePane === 'passage'
              ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-xs dark:bg-[#262421] dark:text-[#EFE9DE]'
              : 'text-[#584F45] hover:text-[#1F1B16] dark:text-[#C5BEB2] dark:hover:text-[#EFE9DE]'
          }`}
        >
          Текст (Part {(singlePartIndex ?? partIdx) + 1})
        </button>
        <button
          type="button"
          onClick={() => switchMobilePane('questions')}
          className={`rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
            mobilePane === 'questions'
              ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-xs dark:bg-[#262421] dark:text-[#EFE9DE]'
              : 'text-[#584F45] hover:text-[#1F1B16] dark:text-[#C5BEB2] dark:hover:text-[#EFE9DE]'
          }`}
        >
          Вопросы ({answeredCount}/{ALL_QUESTIONS.length})
        </button>
      </div>

      {/* Текст + перетягиваемый разделитель + вопросы (раздельный скролл на всех экранах!) */}
      <main
        ref={splitContainerRef}
        style={{ '--reading-split': `${splitPct}%` } as CSSProperties}
        className="flex flex-1 min-h-0 flex-col md:flex-row overflow-hidden"
      >
        <section
          ref={passagePaneRef}
          onMouseUp={handlePassageMouseUp}
          className={`h-full overflow-y-auto bg-[#FDFBF7] dark:bg-[#181715] p-5 sm:p-7 lg:p-9 font-reading md:shrink-0 md:w-[var(--reading-split)] ${
            mobilePane === 'passage' ? 'block flex-1 md:flex-none' : 'hidden md:block'
          }`}
        >
          <div className="mx-auto max-w-[66ch]">
            <h2 className="text-[19px] sm:text-[21px] font-semibold leading-snug tracking-[-0.01em] text-[#1F1B16] dark:text-[#EFE9DE] mb-2">
              {part.passage.title}
            </h2>
            {part.passage.intro && (
              <p className="mb-5 text-[14.5px] leading-relaxed text-[#584F45] dark:text-[#ADA69B]">
                {part.passage.intro}
              </p>
            )}
            <div
              className={`space-y-4 text-[#1F1B16] dark:text-[#E8E2D8] ${
                fontSize === 'sm'
                  ? 'text-[14.5px] leading-[1.72]'
                  : fontSize === 'lg'
                    ? 'text-[18.5px] leading-[1.82]'
                    : 'text-[16px] sm:text-[16.5px] leading-[1.78]'
              }`}
            >
              {part.passage.paragraphs.map((p, i) => {
                const pKey = `${partIdx}-${i}`;
                const spans = highlightSpans[pKey] ?? [];
                return (
                  <p key={i} data-para-key={pKey}>
                    {p.label && (
                      <span
                        aria-hidden="true"
                        className="mr-2 font-mono-tabular text-xs font-semibold text-[#8F1D22] dark:text-[#DF6C70] select-none"
                      >
                        {p.label}
                      </span>
                    )}
                    <span data-para-text={pKey}>
                      {renderHighlightedText(p.text, spans, (span) =>
                        openHighlightInspector(pKey, span, p.text),
                      )}
                    </span>
                  </p>
                );
              })}
            </div>
          </div>
        </section>

        {/* Resizable Split Handle (iPad 768px+ & Desktop; double-click resets to 50/50) */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Изменить ширину текста и вопросов"
          title="Потяните, чтобы изменить ширину (двойной клик — 50/50)"
          onPointerDown={startSplitResize}
          onDoubleClick={() => setSplitPct(50)}
          className="hidden md:flex w-2.5 shrink-0 cursor-col-resize items-center justify-center border-x border-[#1F1B16]/10 bg-[#F2EDE3] hover:bg-[#E7E0D4] dark:border-[#EFE9DE]/10 dark:bg-[#191815] dark:hover:bg-[#262421] select-none touch-none transition-colors"
        >
          <GripVertical className="h-4 w-4 text-[#6C6357] dark:text-[#90897E]" />
        </div>

        <section
          ref={questionsPaneRef}
          className={`h-full flex-1 min-w-0 overflow-y-auto bg-[#F7F4EE] dark:bg-[#141311] p-4 sm:p-6 lg:p-7 space-y-7 font-reading ${
            mobilePane === 'questions' ? 'block' : 'hidden md:block'
          }`}
        >
          {part.groups.map((g, gi) => {
            const boxKey = `${partIdx}-${gi}`;
            const isBoxCollapsed = Boolean(collapsedBoxes[boxKey]);
            return (
              <div key={gi} className="space-y-3.5">
                <div>
                  <h3 className="font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">{g.title}</h3>
                  <p className="text-sm leading-relaxed text-[#584F45] dark:text-[#ADA69B]">
                    {g.instruction}
                  </p>
                </div>
                {g.box && (
                  <div className="sticky top-0 z-10 rounded-xl border border-[#1F1B16]/15 bg-[#FDFBF7]/95 backdrop-blur-xs dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18]/95 shadow-xs">
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[#1F1B16]/8 dark:border-[#EFE9DE]/10">
                      <span className="text-xs font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                        Список вариантов ({g.box.length})
                      </span>
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() =>
                          setCollapsedBoxes((prev) => ({ ...prev, [boxKey]: !prev[boxKey] }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#584F45] dark:text-[#ADA69B] cursor-pointer"
                      >
                        <span>{isBoxCollapsed ? 'Показать' : 'Свернуть'}</span>
                        {isBoxCollapsed ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronUp className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    {!isBoxCollapsed && (
                      <div className="p-3 text-sm leading-relaxed text-[#1F1B16] dark:text-[#E8E2D8] space-y-1 max-h-40 overflow-y-auto">
                        {g.box.map((line) => (
                          <p key={line}>{line}</p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <div className="space-y-3">{g.questions.map((q) => renderQuestion(g, q))}</div>
              </div>
            );
          })}
        </section>
      </main>

      {/* Всплывающая панель выделения и заметок (на телефоне закреплена над футером, чтобы не перекрываться меню iOS и панелью вопросов) */}
      {selectionHint && (
        <div
          ref={selectionPopoverRef}
          style={{ '--sel-x': `${selectionHint.x}px`, '--sel-y': `${selectionHint.y}px` } as CSSProperties}
          onMouseDown={(e) => {
            if ((e.target as HTMLElement).tagName !== 'INPUT') {
              e.preventDefault();
            }
          }}
          onMouseUp={(e) => e.stopPropagation()}
          className="fixed z-40 bottom-28 left-1/2 -translate-x-1/2 md:bottom-auto md:translate-x-0 md:left-[var(--sel-x)] md:top-[var(--sel-y)] rounded-lg border border-amber-400 bg-amber-50 dark:border-amber-500/50 dark:bg-[#22201D] p-1.5 shadow-lg space-y-1.5 max-w-[94vw] sm:max-w-[320px]"
        >
          {noteDraft === null ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => applyHighlight()}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-amber-200/90 px-2.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-amber-300 cursor-pointer"
              >
                <Highlighter className="h-3.5 w-3.5 shrink-0 text-amber-800" />
                Выделить
              </button>
              <button
                type="button"
                onClick={() => setNoteDraft('')}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-amber-400/60 bg-white dark:bg-[#161513] px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-[#EFE9DE] hover:bg-amber-100 dark:hover:bg-[#2B2824] cursor-pointer"
              >
                <StickyNote className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                + Заметка
              </button>
              <button
                type="button"
                aria-label="Закрыть"
                onClick={() => {
                  setSelectionHint(null);
                  setNoteDraft(null);
                }}
                className="rounded-md p-1 text-slate-600 dark:text-[#ADA69B] hover:bg-amber-100 dark:hover:bg-[#2B2824] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyHighlight(noteDraft);
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                autoFocus
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSelectionHint(null);
                    setNoteDraft(null);
                  }
                }}
                placeholder="Короткая заметка…"
                maxLength={180}
                className="w-44 rounded border border-amber-400 bg-white dark:bg-[#161513] px-2 py-1 text-base sm:text-xs text-slate-900 dark:text-[#EFE9DE] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer whitespace-nowrap"
              >
                ОК
              </button>
              <button
                type="button"
                aria-label="Закрыть"
                onClick={() => {
                  setSelectionHint(null);
                  setNoteDraft(null);
                }}
                className="rounded-md p-1 text-slate-600 dark:text-[#ADA69B] hover:bg-amber-100 dark:hover:bg-[#2B2824] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </div>
      )}

      {/* Инспектор существующего выделения/заметки (тап на iPad/телефоне открывает заметку вместо случайного удаления!) */}
      {activeHighlight && (
        <div
          role="dialog"
          aria-label="Выделенный фрагмент и заметка"
          className="fixed z-40 bottom-28 md:bottom-16 left-1/2 -translate-x-1/2 w-[min(92vw,360px)] rounded-xl border border-amber-400/80 bg-[#FDFBF7] dark:bg-[#1C1A18] p-3.5 shadow-xl space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[#1F1B16] dark:text-[#EFE9DE] line-clamp-2">
              «{activeHighlight.text}»
            </p>
            <button
              type="button"
              onClick={() => setActiveHighlight(null)}
              aria-label="Закрыть заметку"
              className="rounded p-1 text-[#584F45] hover:bg-[#EFE9DF] dark:text-[#ADA69B] dark:hover:bg-[#262421] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveHighlightNote(
                activeHighlight.key,
                activeHighlight.start,
                activeHighlight.end,
                editingNoteValue,
              );
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={editingNoteValue}
              onChange={(e) => setEditingNoteValue(e.target.value)}
              placeholder="Текст заметки к выделению…"
              maxLength={180}
              className="flex-1 rounded-lg border border-[#1F1B16]/16 dark:border-[#EFE9DE]/16 bg-white dark:bg-[#141311] px-2.5 py-1.5 text-base sm:text-xs text-[#1F1B16] dark:text-[#EFE9DE] focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#1F1B16] dark:bg-[#EFE9DE] px-3 py-1.5 text-xs font-medium text-[#FDFBF7] dark:text-[#161513] cursor-pointer"
            >
              Сохранить
            </button>
          </form>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                removeHighlightItem(
                  activeHighlight.key,
                  activeHighlight.start,
                  activeHighlight.end,
                )
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#8F1D22] dark:text-[#DF6C70] hover:underline cursor-pointer"
            >
              <Eraser className="h-3.5 w-3.5" />
              Снять выделение
            </button>
          </div>
        </div>
      )}

      {/* Навигатор по вопросам (скрывается в режиме концентрации) */}
      {!isFocusMode && (
      <footer className="border-t border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#161513] px-2.5 sm:px-3.5 py-1.5 sm:py-2 max-h-24 overflow-y-auto">
        <div className="flex flex-wrap gap-1 justify-center sm:justify-start">
          {ALL_QUESTIONS.map((q) => {
            const isAnswered = !!answers[q.n]?.trim();
            const isFlagged = !!flagged[q.n];
            return (
              <button
                key={q.n}
                type="button"
                onClick={() => jumpTo(q.n)}
                className={`h-9 w-9 sm:h-7 sm:w-[27px] rounded-[6px] text-xs font-mono-tabular cursor-pointer transition-colors ${
                  isAnswered
                    ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                    : 'border border-[#1F1B16]/16 bg-[#F2EDE3] text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] dark:text-[#ADA69B] dark:hover:bg-[#262421]'
                } ${isFlagged ? 'ring-2 ring-[#8F1D22] dark:ring-[#DF6C70] ring-offset-1' : ''}`}
              >
                {q.n}
              </button>
            );
          })}
        </div>
      </footer>
      )}

      {/* Минималистичная плавающая капсула выхода из режима концентрации */}
      <FocusFloatingPill>
        {variant.parts.length > 1 && (
          <div className="flex items-center gap-0.5">
            {variant.parts.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => selectPart(i)}
                className={`rounded-full px-2 py-0.5 font-mono-tabular text-[11px] font-semibold cursor-pointer transition-colors ${
                  i === partIdx
                    ? 'bg-[#8F1D22] text-white dark:bg-[#DF6C70] dark:text-[#161513]'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                P{i + 1}
              </button>
            ))}
          </div>
        )}
        <span
          className={`font-mono-tabular text-[11px] font-semibold px-1.5 ${
            variant.parts.length > 1 ? 'border-l border-current/15' : ''
          } ${timerLow ? 'text-[#8F1D22] dark:text-[#DF6C70]' : ''}`}
        >
          {fmtTime(secondsLeft)}
        </span>
        <button
          type="button"
          onClick={() => setConfirmingSubmit(true)}
          className="rounded-full bg-[#1F1B16] px-2.5 py-0.5 text-[11px] font-semibold text-[#FDFBF7] hover:bg-[#342D25] dark:bg-[#EFE9DE] dark:text-[#161513] dark:hover:bg-[#E2DBCD] cursor-pointer"
        >
          Сдать
        </button>
      </FocusFloatingPill>

      {confirmingSubmit && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className={`${card} max-w-sm w-full p-6 space-y-4 shadow-xl`}>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-zinc-100">
              {isExam ? 'Завершить раздел Reading?' : 'Сдать работу?'}
            </h2>
            <p className="text-sm text-slate-700 dark:text-zinc-300">
              {ALL_QUESTIONS.length - answeredCount > 0
                ? isExam
                  ? `Без ответа осталось вопросов: ${ALL_QUESTIONS.length - answeredCount}. Завершить Reading и перейти к разделу Writing?`
                  : `Без ответа осталось вопросов: ${ALL_QUESTIONS.length - answeredCount}. Завершить тест и посмотреть разбор?`
                : isExam
                  ? 'Сохранить ответы по Reading и перейти к разделу Writing?'
                  : 'Завершить тест и посмотреть результат и разбор?'}
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmingSubmit(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-white/[0.14] dark:text-zinc-200 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingSubmit(false);
                  void submitToServer();
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
              >
                {isExam ? 'Перейти к Writing' : 'Сдать работу'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
