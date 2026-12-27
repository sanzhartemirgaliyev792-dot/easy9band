import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Eraser,
  Eye,
  EyeOff,
  Flag,
  Highlighter,
  Loader2,
  StickyNote,
} from 'lucide-react';
import { FeedbackForm } from '../../components/FeedbackForm';
import type { ResultBreakdownBar } from '../../components/ResultHeroCard';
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
  endsAt: number | null;
  answers: Record<number, string>;
  flagged: Record<number, boolean>;
  highlights: Record<string, string[]>;
  highlightNotes?: Record<string, string>;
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

function renderHighlightedText(
  text: string,
  terms: string[],
  notesMap: Record<string, string>,
  paraKey: string,
  onRemoveTerm: (term: string) => void,
) {
  if (terms.length === 0) return text;
  const escaped = terms
    .filter((t) => t.trim().length > 0)
    .sort((a, b) => b.length - a.length)
    .map((t) => {
      const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const startsWord = /^[a-zA-Z0-9]/.test(t);
      const endsWord = /[a-zA-Z0-9]$/.test(t);
      return `${startsWord ? '\\b' : ''}${esc}${endsWord ? '\\b' : ''}`;
    });
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);
  return parts.map((chunk, idx) => {
    const matched = terms.find((t) => t === chunk);
    if (!matched) return <span key={idx}>{chunk}</span>;
    const note = notesMap[`${paraKey}::${matched}`];
    return (
      <mark
        key={idx}
        onClick={() => onRemoveTerm(matched)}
        title={note ? `Заметка: ${note} (нажмите, чтобы снять выделение)` : 'Нажмите, чтобы снять выделение'}
        className="cursor-pointer rounded bg-amber-200/85 px-0.5 text-slate-900 hover:bg-amber-300/85"
      >
        {chunk}
        {note && (
          <span className="ml-0.5 inline-block rounded bg-amber-500/30 px-1 text-[10px] font-semibold text-amber-950 align-super">
            ✎
          </span>
        )}
      </mark>
    );
  });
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
          const picked = pickVariant(
            SHORT_SCOPE,
            READING_VARIANT_IDS.map((id) => ({ id })),
            excludeId,
          );
          targetId = picked.id;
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

  const [pendingStartParticipant, setPendingStartParticipant] = useState<SchoolParticipantInput | null>(null);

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
  const [highlights, setHighlights] = useState<Record<string, string[]>>(
    examSession ? (examSession.initialHighlights ?? {}) : (initialSaved?.highlights ?? {}),
  );
  const [highlightNotes, setHighlightNotes] = useState<Record<string, string>>(
    initialSaved?.highlightNotes ?? {},
  );
  const [eliminated, setEliminated] = useState<Record<string, boolean>>({});
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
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
    key: string;
    text: string;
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

  const now = useNowTick(Boolean(endsAt && !submitted), 1000);
  useBeforeUnload(Boolean((endsAt !== null || isExam) && !submitted));
  const { justSaved } = useSavedIndicator(
    JSON.stringify({ answers, flagged, highlights }),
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

  // Сохранение состояния (Short Reading хранится отдельно и никогда не перезаписывает Mock Reading)
  useEffect(() => {
    if (isExam) {
      if (firstSyncRef.current) {
        firstSyncRef.current = false;
        return;
      }
      examSessionRef.current?.onUpdateState?.({ answers, flagged, highlights });
      return;
    }
    if (endsAt === null && !submitted) return;
    try {
      const payload: Saved = {
        variantId: variant.id,
        endsAt,
        answers,
        flagged,
        highlights,
        highlightNotes,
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
    endsAt,
    answers,
    flagged,
    highlights,
    highlightNotes,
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
    recordAttempt({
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
        `Reading · ${gradeResult.title}`,
        gradeResult.perQuestion.map((item) => ({
          category: categoryByN.get(item.n) ?? 'Multiple Choice',
          questionNumber: item.n,
          userAnswer: item.userAnswer,
          correctAnswer: item.correctAnswer,
          correct: item.correct,
          prompt: promptByN.get(item.n),
          evidenceParagraph: item.evidenceParagraph,
          evidenceSnippet: item.evidenceSnippet,
          variantId: variant.id,
        })),
      );
      if (!isShortDrill) {
        void sendSchoolResult(gradeResult);
      }
    }
  }, [isExam, isShortDrill, gradeResult, variant.id, variant.parts, endsAt, sendSchoolResult]);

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
    if (endsAt && !submitted && now >= endsAt) {
      void submitToServer();
    }
  }, [now, endsAt, submitted, submitToServer]);

  // Догрузка результата после перезагрузки на экране сдачи
  useEffect(() => {
    if (!isExam && submitted && !gradeResult && !submitting && !submitStartedRef.current) {
      void submitToServer();
    }
  }, [isExam, submitted, gradeResult, submitting, submitToServer]);

  const secondsLeft = endsAt ? Math.max(0, Math.floor((endsAt - now) / 1000)) : DURATION_SEC;
  const answeredCount = ALL_QUESTIONS.filter((q) => answers[q.n]?.trim()).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  const setAnswer = (n: number, v: string) => setAnswers((p) => ({ ...p, [n]: v }));
  const toggleFlag = (n: number) => setFlagged((p) => ({ ...p, [n]: !p[n] }));
  const toggleEliminated = (n: number, val: string) =>
    setEliminated((p) => ({ ...p, [`${n}:${val}`]: !p[`${n}:${val}`] }));

  // Dismiss floating highlight popover on any scroll
  useEffect(() => {
    if (!selectionHint) return;
    const hide = () => {
      setSelectionHint(null);
      setNoteDraft(null);
    };
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [selectionHint]);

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
    if (idx >= 0) setPartIdx(idx);
    setMobilePane('questions');
    window.setTimeout(
      () => document.getElementById(`q-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      60,
    );
  };

  const handleParagraphMouseUp = (key: string) => {
    const sel = window.getSelection();
    const raw = sel?.toString().trim() ?? '';
    if (raw.length < 3 || raw.length > 140 || !sel || sel.rangeCount === 0) {
      setSelectionHint(null);
      return;
    }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    setSelectionHint({
      key,
      text: raw,
      x: Math.min(window.innerWidth - 130, Math.max(16, rect.left + rect.width / 2 - 55)),
      y: Math.max(12, rect.top - 40),
    });
  };

  const applyHighlight = (note?: string) => {
    if (!selectionHint) return;
    const { key, text } = selectionHint;
    setHighlights((prev) => {
      const existing = prev[key] ?? [];
      if (existing.includes(text)) return prev;
      return { ...prev, [key]: [...existing, text] };
    });
    if (note && note.trim()) {
      setHighlightNotes((prev) => ({
        ...prev,
        [`${key}::${text}`]: note.trim().slice(0, 180),
      }));
    }
    window.getSelection()?.removeAllRanges();
    setSelectionHint(null);
    setNoteDraft(null);
  };

  const removeHighlightTerm = (key: string, term: string) => {
    setHighlights((prev) => ({
      ...prev,
      [key]: (prev[key] ?? []).filter((t) => t !== term),
    }));
    setHighlightNotes((prev) => {
      const copy = { ...prev };
      delete copy[`${key}::${term}`];
      return copy;
    });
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
            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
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
    const totalHighlights = Object.values(highlights).reduce((acc, arr) => acc + arr.length, 0);
    const previousBand = gradeResult
      ? getPreviousBandForModule('reading', gradeResult.band, `mock-reading:${variant.id}:${endsAt ?? 'done'}`)
      : null;

    const partBars: ResultBreakdownBar[] = gradeResult
      ? variant.parts.map((p, idx) => {
          const items = gradeResult.perQuestion.filter((q) => q.partIndex === idx);
          const correct = items.filter((q) => q.correct).length;
          const total = items.length || 1;
          const pct = Math.round((correct / total) * 100);
          return {
            label: `Part ${idx + 1} · ${p.passage.title}`,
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
            <div className="flex items-center gap-2">
              <AppButton variant="secondary" size="sm" onClick={restart}>
                Новый вариант
              </AppButton>
              <AppButton variant="primary" size="sm" onClick={onExit}>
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
                context="mock-reading"
                contrastMode={isDark ? 'white-on-black' : 'black-on-white'}
              />
            </div>
          )}
        </PageTransition>
      </div>
    );
  }

  /* ---------- Сам тест (Strict Light-Paper Exam Mode) ---------- */
  const part = variant.parts[partIdx] ?? variant.parts[0];
  const timerLow = secondsLeft <= 300;
  const partHighlightsCount = part.passage.paragraphs.reduce(
    (sum, _, i) => sum + (highlights[`${partIdx}-${i}`]?.length ?? 0),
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
              onClick={() => toggleFlag(q.n)}
              title={isFlagged ? 'Снять пометку' : 'Вернуться к вопросу позже'}
              aria-label={isFlagged ? 'Снять пометку вопроса' : 'Отметить вопрос'}
              className={`shrink-0 rounded-md p-1 transition-colors cursor-pointer ${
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
              value={value}
              onChange={(e) => setAnswer(q.n, e.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/[0.16] dark:bg-[#141518] dark:text-zinc-100"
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
                    title="ПКМ — зачеркнуть вариант"
                    onContextMenu={(e) => {
                      e.preventDefault();
                      toggleEliminated(q.n, o.value);
                    }}
                    onClick={() => setAnswer(q.n, value === o.value ? '' : o.value)}
                    className={`rounded-[6px] border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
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
                    title="ПКМ — зачеркнуть букву"
                    onContextMenu={(e) => {
                      e.preventDefault();
                      toggleEliminated(q.n, o.value);
                    }}
                    onClick={() => setAnswer(q.n, value === o.value ? '' : o.value)}
                    className={`h-8 w-8 rounded-[6px] border text-xs font-medium cursor-pointer transition-colors ${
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
                    title="ПКМ — зачеркнуть вариант"
                    onContextMenu={(e) => {
                      e.preventDefault();
                      toggleEliminated(q.n, o.value);
                    }}
                    onClick={() => setAnswer(q.n, value === o.value ? '' : o.value)}
                    className={`flex w-full items-start gap-2.5 rounded-[8px] border px-3 py-2 text-left text-sm cursor-pointer transition-colors ${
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
    <div className={`${shell} flex h-screen flex-col`}>
      {/* Верхняя панель */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#161513] px-3 sm:px-5 py-2.5 sm:py-3">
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

      {/* Вкладки частей */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F1B16]/10 bg-[#F2EDE3] dark:border-[#EFE9DE]/10 dark:bg-[#191815] px-4 py-2">
        <div className="flex gap-1">
          {variant.parts.map((p, i) => {
            const qs = p.groups.flatMap((g) => g.questions);
            const done = qs.filter((q) => answers[q.n]?.trim()).length;
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setSelectionHint(null);
                  setPartIdx(i);
                }}
                className={`rounded-[6px] px-3.5 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                  i === partIdx
                    ? 'bg-[#FDFBF7] text-[#1F1B16] border border-[#8F1D22]/30 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:border-[#DF6C70]/35'
                    : 'text-[#584F45] hover:bg-[#EFE9DF] hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:bg-[#262421] dark:hover:text-[#EFE9DE]'
                }`}
              >
                Part {i + 1}{' '}
                <span className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                  {done}/{qs.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 text-xs text-[#584F45] dark:text-[#ADA69B]">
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
          <span className="hidden md:inline-flex items-center gap-1">
            <Highlighter className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            Выделите текст для маркера/заметки · ПКМ по варианту — зачеркнуть
          </span>
          {partHighlightsCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setHighlights((prev) => {
                  const copy = { ...prev };
                  part.passage.paragraphs.forEach((_, idx) => {
                    delete copy[`${partIdx}-${idx}`];
                  });
                  return copy;
                })
              }
              className="inline-flex items-center gap-1 rounded-md border border-[#1F1B16]/14 px-2 py-1 text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#EFE9DE] dark:hover:bg-[#262421] cursor-pointer"
            >
              <Eraser className="h-3 w-3" />
              Снять ({partHighlightsCount})
            </button>
          )}
        </div>
      </div>

      {/* Мобильный переключатель Текст / Вопросы (< lg) */}
      <div className="grid grid-cols-2 gap-1 border-b border-slate-200 bg-slate-50 p-1.5 lg:hidden dark:border-white/[0.08] dark:bg-[#0D0D10]">
        <button
          type="button"
          onClick={() => setMobilePane('passage')}
          className={`rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mobilePane === 'passage'
              ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.12] dark:text-zinc-100'
              : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400'
          }`}
        >
          Текст (Part {partIdx + 1})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('questions')}
          className={`rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mobilePane === 'questions'
              ? 'bg-white text-slate-950 shadow-xs dark:bg-white/[0.12] dark:text-zinc-100'
              : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400'
          }`}
        >
          Вопросы ({answeredCount}/{ALL_QUESTIONS.length})
        </button>
      </div>

      {/* Текст + вопросы */}
      <main className="grid flex-1 min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden">
        <section
          className={`bg-[#FDFBF7] dark:bg-[#181715] p-5 sm:p-8 lg:p-10 lg:overflow-y-auto lg:border-r border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 font-reading ${
            mobilePane === 'passage' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="mx-auto max-w-[66ch]">
            <h2 className="text-[20px] sm:text-[22px] font-semibold leading-snug tracking-[-0.01em] text-[#1F1B16] dark:text-[#EFE9DE] mb-2">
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
                const terms = highlights[pKey] ?? [];
                return (
                  <p key={i} onMouseUp={() => handleParagraphMouseUp(pKey)}>
                    {p.label && (
                      <span className="mr-2 font-mono-tabular text-xs font-semibold text-[#8F1D22] dark:text-[#DF6C70]">
                        {p.label}
                      </span>
                    )}
                    {renderHighlightedText(p.text, terms, highlightNotes, pKey, (term) =>
                      removeHighlightTerm(pKey, term),
                    )}
                  </p>
                );
              })}
            </div>
          </div>
        </section>

        <section
          className={`bg-[#F7F4EE] dark:bg-[#141311] p-4 sm:p-8 space-y-8 lg:overflow-y-auto font-reading ${
            mobilePane === 'questions' ? 'block' : 'hidden lg:block'
          }`}
        >
          {part.groups.map((g, gi) => (
            <div key={gi} className="space-y-3.5">
              <div>
                <h3 className="font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">{g.title}</h3>
                <p className="text-sm leading-relaxed text-[#584F45] dark:text-[#ADA69B]">{g.instruction}</p>
              </div>
              {g.box && (
                <div className="rounded-xl border border-[#1F1B16]/12 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-3.5 text-sm leading-relaxed text-[#1F1B16] dark:text-[#E8E2D8] space-y-1 shadow-2xs">
                  {g.box.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              )}
              <div className="space-y-3">{g.questions.map((q) => renderQuestion(g, q))}</div>
            </div>
          ))}
        </section>
      </main>

      {/* Всплывающая панель выделения и заметок (скрывается при прокрутке) */}
      {selectionHint && (
        <div
          style={{ left: `${selectionHint.x}px`, top: `${selectionHint.y}px` }}
          className="fixed z-40 rounded-lg border border-amber-400 bg-amber-50 p-1.5 shadow-lg space-y-1.5 max-w-[260px]"
        >
          {noteDraft === null ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => applyHighlight()}
                className="inline-flex items-center gap-1 rounded-md bg-amber-200/80 px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-amber-300 cursor-pointer"
              >
                <Highlighter className="h-3.5 w-3.5 text-amber-800" />
                Выделить
              </button>
              <button
                type="button"
                onClick={() => setNoteDraft('')}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-white px-2 py-1 text-xs font-medium text-slate-800 hover:bg-amber-100 cursor-pointer"
              >
                <StickyNote className="h-3.5 w-3.5 text-amber-700" />
                + Заметка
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
                placeholder="Короткая заметка…"
                maxLength={140}
                className="w-40 rounded border border-amber-400 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded bg-amber-600 px-2 py-1 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer"
              >
                ОК
              </button>
            </form>
          )}
        </div>
      )}

      {/* Навигатор по вопросам */}
      <footer className="border-t border-[#1F1B16]/10 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#161513] px-3 sm:px-4 py-2.5 max-h-28 overflow-y-auto">
        <div className="flex flex-wrap gap-1 justify-center sm:justify-start">
          {ALL_QUESTIONS.map((q) => {
            const isAnswered = !!answers[q.n]?.trim();
            const isFlagged = !!flagged[q.n];
            return (
              <button
                key={q.n}
                type="button"
                onClick={() => jumpTo(q.n)}
                className={`h-7 w-7 rounded-[6px] text-xs font-mono-tabular cursor-pointer transition-colors ${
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
