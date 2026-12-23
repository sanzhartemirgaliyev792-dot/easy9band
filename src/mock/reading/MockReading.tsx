import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Eraser,
  Eye,
  EyeOff,
  Flag,
  Highlighter,
  Loader2,
  XCircle,
} from 'lucide-react';
import { BandConversionTable } from '../../components/BandConversionTable';
import { FeedbackForm } from '../../components/FeedbackForm';
import { ResultHeroCard, type ResultBreakdownBar } from '../../components/ResultHeroCard';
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
import { submitSchoolResult, validateSessionCode, type StorageStatus } from '../../lib/schoolClient';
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
const STORAGE_KEY = 'mock_reading_attempt';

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
  submitted: boolean;
  gradeResult: MockReadingGradeResult | null;
  studentName?: string;
  studentGroup?: string;
  sessionCode?: string;
  tabSwitches?: number;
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

const fmtTime = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

function renderHighlightedText(
  text: string,
  terms: string[],
  onRemoveTerm: (term: string) => void,
) {
  if (terms.length === 0) return text;
  const escaped = terms
    .filter((t) => t.trim().length > 0)
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);
  return parts.map((chunk, idx) => {
    const matched = terms.find((t) => t === chunk);
    if (!matched) return <span key={idx}>{chunk}</span>;
    return (
      <mark
        key={idx}
        onClick={() => onRemoveTerm(matched)}
        title="Нажмите, чтобы снять выделение"
        className="cursor-pointer rounded bg-amber-200/80 px-0.5 text-slate-900 hover:bg-amber-300/80"
      >
        {chunk}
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
}: {
  onExit: () => void;
  examSession?: ReadingExamSession;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  developerToken?: string | null;
}) {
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

  const loadVariant = useCallback(
    async (excludeId?: string) => {
      setLoading(true);
      setError(null);
      try {
        let targetId: string;
        let saved: Saved | null = null;

        if (examVariantId) {
          targetId = examVariantId;
        } else {
          saved = excludeId ? null : readRawSaved();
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
        const res = await fetch(
          `/api/mock-reading/start?variantId=${encodeURIComponent(targetId)}`,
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
        setInitialSaved(!examVariantId && saved && saved.variantId === data.variant.id ? saved : null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки теста.');
      } finally {
        setLoading(false);
      }
    },
    [examVariantId, developerToken],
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
      examSession={examSession}
      theme={activeTheme}
      onToggleTheme={handleToggleTheme}
      onExit={onExit}
      devAnswers={developerToken ? devAnswers : null}
      onRestart={() => {
        const currentId = variant.id;
        setRun((r) => r + 1);
        void loadVariant(currentId);
      }}
    />
  );
}

function MockReadingRun({
  variant,
  initialSaved,
  examSession,
  theme,
  onToggleTheme,
  onExit,
  onRestart,
  devAnswers,
}: {
  variant: PublicMockReadingVariant;
  initialSaved: Saved | null;
  examSession?: ReadingExamSession;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExit: () => void;
  onRestart: () => void;
  devAnswers: Record<number, DevReadingAnswerHint> | null;
}) {
  const isExam = Boolean(examSession);
  const DURATION_SEC = variant.durationMinutes * 60;
  const ALL_QUESTIONS: PublicMockQuestion[] = useMemo(
    () => variant.parts.flatMap((p) => p.groups.flatMap((g) => g.questions)),
    [variant],
  );

  const [endsAt, setEndsAt] = useState<number | null>(
    examSession ? examSession.endsAt : (initialSaved?.endsAt ?? null),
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
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [showDevAnswers, setShowDevAnswers] = useState(false);
  const [selectionHint, setSelectionHint] = useState<{
    key: string;
    text: string;
    x: number;
    y: number;
  } | null>(null);
  const [participant, setParticipant] = useState<SchoolParticipantInput>({
    studentName: initialSaved?.studentName ?? '',
    studentGroup: initialSaved?.studentGroup ?? '',
    sessionCode: initialSaved?.sessionCode ?? '',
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

  // Сохранение состояния (в examSession передаём наружу в общее хранилище Examination)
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
        submitted,
        gradeResult,
        studentName: participant.studentName,
        studentGroup: participant.studentGroup,
        sessionCode: participant.sessionCode,
        tabSwitches: activityMetrics.tabSwitches,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    isExam,
    variant.id,
    endsAt,
    answers,
    flagged,
    highlights,
    submitted,
    gradeResult,
    participant,
    activityMetrics.tabSwitches,
  ]);

  useEffect(() => {
    if (submitted) markVariantSeen(SCOPE, variant.id);
  }, [submitted, variant.id]);

  useLiveProgressReporter({
    enabled: !isExam && (endsAt !== null || submitted),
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
      if (isExam) return;
      setSaveStatus('saving');
      setSaveError(null);
      const wrongCount = Math.max(0, grade.total - grade.score);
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
      endsAt,
      participant.studentName,
      participant.studentGroup,
      participant.sessionCode,
      activityMetrics.tabSwitches,
    ],
  );

  // Запись прогресса только для standalone Mock Reading (Examination запишет общий итог в конце)
  useEffect(() => {
    if (isExam || !gradeResult) return;
    const key = `mock-reading:${variant.id}:${endsAt ?? 'done'}`;
    recordAttempt({
      dedupeKey: key,
      module: 'reading',
      mode: 'mock',
      band: gradeResult.band,
      raw: gradeResult.score,
      total: gradeResult.total,
      label: `Mock Reading · ${gradeResult.title}`,
    });
    if (resultSentRef.current !== key) {
      resultSentRef.current = key;
      const categoryByN = new Map<number, QuestionCategory>();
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
          for (const q of group.questions) categoryByN.set(q.n, cat);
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
        })),
      );
      void sendSchoolResult(gradeResult);
    }
  }, [isExam, gradeResult, variant.id, endsAt, sendSchoolResult]);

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
        }),
      });
      const payload = (await res.json().catch(() => null)) as
        | (MockReadingGradeResult & { error?: string })
        | null;
      if (!res.ok || !payload || typeof payload.score !== 'number') {
        throw new Error(payload?.error || `Ошибка проверки (${res.status})`);
      }

      markVariantSeen(SCOPE, variant.id);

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
  }, [variant.id, isExam]);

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

  const start = async () => {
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
    }
    setPreStartError(null);
    setEndsAt(Date.now() + DURATION_SEC * 1000);
  };

  const restart = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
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

  const applyHighlight = () => {
    if (!selectionHint) return;
    const { key, text } = selectionHint;
    setHighlights((prev) => {
      const existing = prev[key] ?? [];
      if (existing.includes(text)) return prev;
      return { ...prev, [key]: [...existing, text] };
    });
    window.getSelection()?.removeAllRanges();
    setSelectionHint(null);
  };

  const removeHighlightTerm = (key: string, term: string) => {
    setHighlights((prev) => ({
      ...prev,
      [key]: (prev[key] ?? []).filter((t) => t !== term),
    }));
  };

  const shell =
    'min-h-screen overflow-x-hidden bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors';
  const card = 'rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-white/[0.12] dark:bg-[#111114]';
  const isDark = theme === 'dark';

  /* ---------- Стартовый экран (только для standalone Mock Reading) ---------- */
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
                Mock Reading (Academic)
              </h1>
            </div>
            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
          </div>
          <ul className="space-y-2.5 text-base text-slate-700 dark:text-zinc-200">
            <li>• 3 академических текста, 40 экзаменационных вопросов</li>
            <li>• {variant.durationMinutes} минут без паузы, как на компьютерном IELTS</li>
            <li>• Доступно выделение фрагментов текста и пометка вопросов флагом</li>
            <li>• Ответы сохраняются автоматически и проверяются на сервере после сдачи</li>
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
          maxWidthClass="max-w-5xl"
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

        <PageTransition transitionKey="mock-reading-results" className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
          {gradeResult ? (
            <>
              <ResultHeroCard
                title={`Результат Mock Reading · ${variant.title}`}
                badgeText={totalHighlights > 0 ? `Выделений в тексте: ${totalHighlights}` : '40 вопросов'}
                band={gradeResult.band}
                previousBand={previousBand}
                secondaryMetricLabel="Верных ответов"
                secondaryMetricValue={`${gradeResult.score} / ${gradeResult.total}`}
                bars={partBars}
              />

              <BandConversionTable
                type="reading"
                highlightRaw={gradeResult.score}
                contrastMode={isDark ? 'white-on-black' : 'black-on-white'}
              />

              <SchoolSaveStatusBanner
                status={saveStatus}
                error={saveError}
                storageStatus={storageStatus}
                sessionCode={participant.sessionCode.trim().toUpperCase()}
                onRetry={() => void sendSchoolResult(gradeResult)}
              />
            </>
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
            <SurfaceCard padded={false} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.1] px-5 py-4 bg-slate-50/70 dark:bg-white/[0.03]">
                <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                  Разбор ответов по текстам
                </h2>
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white dark:border-white/[0.12] dark:bg-[#09090B] p-1 text-sm">
                  <button
                    type="button"
                    onClick={() => setReviewFilter('all')}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      reviewFilter === 'all'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white'
                    }`}
                  >
                    Все ({gradeResult.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewFilter('wrong')}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      reviewFilter === 'wrong'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white'
                    }`}
                  >
                    Ошибки ({gradeResult.total - gradeResult.score})
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {gradeResult.perQuestion
                  .filter((item) => (reviewFilter === 'wrong' ? !item.correct : true))
                  .map((item) => (
                    <div key={item.n} className="px-5 py-3.5 text-sm space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-tabular font-semibold text-slate-800 dark:text-zinc-200 w-7">
                            #{item.n}
                          </span>
                          {item.correct ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                          )}
                          <span className="text-slate-600 dark:text-zinc-300">
                            Ваш ответ:{' '}
                            <strong
                              className={
                                item.correct
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-700 dark:text-red-400'
                              }
                            >
                              {item.userAnswer || '—'}
                            </strong>
                          </span>
                          {!item.correct && (
                            <span className="text-slate-700 dark:text-zinc-300">
                              · Правильно:{' '}
                              <strong className="text-slate-900 dark:text-zinc-100">{item.correctAnswer}</strong>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <span className="rounded bg-slate-100 dark:bg-white/[0.06] px-2 py-0.5 font-medium text-slate-700 dark:text-zinc-300">
                            Part {item.partIndex + 1}
                          </span>
                          {item.evidenceParagraph && (
                            <span className="rounded bg-blue-50 dark:bg-blue-500/15 px-2 py-0.5 font-medium text-blue-700 dark:text-blue-300">
                              {item.evidenceParagraph}
                            </span>
                          )}
                        </div>
                      </div>

                      {item.evidenceSnippet && (
                        <p className="pl-9 text-xs leading-relaxed text-slate-600 dark:text-zinc-400 italic">
                          «{item.evidenceSnippet}»
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            </SurfaceCard>
          )}

          {gradeResult && (
            <FeedbackForm
              context="mock-reading"
              contrastMode={isDark ? 'white-on-black' : 'black-on-white'}
            />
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
        className={`flex gap-3 rounded-xl border p-3.5 transition-colors ${
          isFlagged
            ? 'border-amber-400 bg-amber-50/40 dark:border-amber-500/60 dark:bg-amber-500/10'
            : 'border-slate-200 bg-white dark:border-white/[0.1] dark:bg-[#111114]'
        }`}
      >
        <span className="font-mono-tabular text-sm font-semibold w-7 shrink-0 pt-0.5 text-slate-800 dark:text-zinc-200">
          {q.n}
        </span>
        <div className="flex-1 space-y-2.5 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-base leading-relaxed text-slate-950 dark:text-zinc-100">{q.text}</p>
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
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/[0.16] dark:bg-[#09090B] dark:text-zinc-100"
            />
          )}

          {g.input === 'tfng' && (
            <div className="flex flex-wrap gap-2">
              {options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => setAnswer(q.n, value === o.value ? '' : o.value)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    value === o.value
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/[0.14] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.09]'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}

          {g.input === 'letter' && (
            <div className="flex flex-wrap gap-1.5">
              {options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => setAnswer(q.n, value === o.value ? '' : o.value)}
                  className={`h-8 w-8 rounded-lg border text-xs font-medium cursor-pointer ${
                    value === o.value
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/[0.14] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.09]'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}

          {g.input === 'mcq' && (
            <div className="space-y-1.5">
              {options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => setAnswer(q.n, value === o.value ? '' : o.value)}
                  className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-sm cursor-pointer ${
                    value === o.value
                      ? 'border-blue-600 bg-blue-50 text-slate-900 dark:bg-blue-500/15 dark:text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-white/[0.12] dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="font-semibold text-blue-700 dark:text-blue-400">{o.value}</span>
                  <span>{o.label}</span>
                </button>
              ))}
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
      <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white dark:border-white/[0.1] dark:bg-[#09090B] px-3 sm:px-5 py-2.5 sm:py-3">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-zinc-200">
          <BrandLogo className="hidden sm:inline" />
          <span className="hidden sm:inline text-slate-500 dark:text-zinc-300">· Reading</span>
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
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium'
                : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-white/[0.1] dark:bg-white/[0.03] dark:text-zinc-400'
            }`}
          >
            <Check className="h-3 w-3" />
            <span className="hidden xs:inline sm:inline">Сохранено</span>
          </span>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1 font-mono-tabular text-sm sm:text-base font-semibold ${
            timerLow
              ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
              : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-white/[0.12] dark:bg-[#111114] dark:text-zinc-100'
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                showDevAnswers
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/[0.14] dark:bg-[#111114] dark:text-zinc-200 dark:hover:bg-white/[0.08]'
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
            className="rounded-lg bg-blue-600 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer whitespace-nowrap"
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#09090B] px-4 py-2">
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
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium cursor-pointer ${
                  i === partIdx
                    ? 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100'
                }`}
              >
                Part {i + 1}{' '}
                <span className="font-mono-tabular text-xs text-slate-500 dark:text-zinc-400">
                  {done}/{qs.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-zinc-400">
          <span className="hidden md:inline-flex items-center gap-1">
            <Highlighter className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            Выделите фразу в тексте мышкой, чтобы сделать пометку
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
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100 dark:border-white/[0.12] dark:text-zinc-200 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <Eraser className="h-3 w-3" />
              Снять выделения ({partHighlightsCount})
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
          className={`bg-white dark:bg-[#09090B] p-4 sm:p-8 lg:overflow-y-auto lg:border-r border-slate-200 dark:border-white/[0.08] ${
            mobilePane === 'passage' ? 'block' : 'hidden lg:block'
          }`}
        >
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-zinc-100 mb-2">
            {part.passage.title}
          </h2>
          {part.passage.intro && (
            <p className="mb-5 text-sm italic text-slate-600 dark:text-zinc-400">{part.passage.intro}</p>
          )}
          <div className="space-y-4 font-serif text-[16px] sm:text-[17px] leading-[1.84] text-slate-900 dark:text-zinc-200">
            {part.passage.paragraphs.map((p, i) => {
              const pKey = `${partIdx}-${i}`;
              const terms = highlights[pKey] ?? [];
              return (
                <p key={i} onMouseUp={() => handleParagraphMouseUp(pKey)}>
                  {p.label && (
                    <span className="mr-2 font-sans text-sm font-bold text-blue-700 dark:text-blue-400">
                      {p.label}
                    </span>
                  )}
                  {renderHighlightedText(p.text, terms, (term) =>
                    removeHighlightTerm(pKey, term),
                  )}
                </p>
              );
            })}
          </div>
        </section>

        <section
          className={`bg-[#F8FAFC] dark:bg-[#0D0D10] p-4 sm:p-8 space-y-8 lg:overflow-y-auto ${
            mobilePane === 'questions' ? 'block' : 'hidden lg:block'
          }`}
        >
          {part.groups.map((g, gi) => (
            <div key={gi} className="space-y-3.5">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-zinc-100">{g.title}</h3>
                <p className="text-sm text-slate-700 dark:text-zinc-300">{g.instruction}</p>
              </div>
              {g.box && (
                <div className="rounded-xl border border-slate-200 bg-white dark:border-white/[0.1] dark:bg-[#111114] p-3.5 text-sm text-slate-800 dark:text-zinc-200 space-y-1 shadow-2xs">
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

      {/* Всплывающая кнопка выделения */}
      {selectionHint && (
        <button
          type="button"
          onClick={applyHighlight}
          style={{ left: `${selectionHint.x}px`, top: `${selectionHint.y}px` }}
          className="fixed z-40 inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-100 px-2.5 py-1.5 text-xs font-semibold text-slate-900 shadow-md hover:bg-amber-200 cursor-pointer"
        >
          <Highlighter className="h-3.5 w-3.5 text-amber-700" />
          Выделить
        </button>
      )}

      {/* Навигатор по вопросам */}
      <footer className="border-t border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#09090B] px-3 sm:px-4 py-2.5 max-h-28 overflow-y-auto">
        <div className="flex flex-wrap gap-1 justify-center sm:justify-start">
          {ALL_QUESTIONS.map((q) => {
            const isAnswered = !!answers[q.n]?.trim();
            const isFlagged = !!flagged[q.n];
            return (
              <button
                key={q.n}
                type="button"
                onClick={() => jumpTo(q.n)}
                className={`h-7 w-7 rounded-md text-xs font-mono-tabular cursor-pointer transition-colors ${
                  isAnswered
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/[0.14] dark:bg-[#111114] dark:text-zinc-300 dark:hover:bg-white/[0.08]'
                } ${isFlagged ? 'ring-2 ring-amber-400 ring-offset-1' : ''}`}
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
