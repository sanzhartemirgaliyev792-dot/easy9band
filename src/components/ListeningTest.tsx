import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Loader2,
  Maximize2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { QuestionGroup, TaskSheetImage } from '../data/testTypes';
import { recordAttempt } from '../lib/progress';
import { useBeforeUnload, useNowTick, useSavedIndicator } from '../lib/useExamProtection';
import { FeedbackForm } from './FeedbackForm';
import { ListeningAudioBar, type ContrastMode } from './ListeningAudioBar';
import { QuestionGroupView } from './QuestionGroupView';
import { ScoreSummary } from './ScoreSummary';
import { AppButton, EmptyState, LoadingState, PageTransition, SurfaceCard } from './ui/DesignSystem';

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
}

export interface ListeningExamSession {
  endsAt: number;
  initialAnswers: Record<number, string>;
  initialFlagged?: Record<number, boolean>;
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

interface ListeningTestProps {
  isMock?: boolean;
  onExit?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  examSession?: ListeningExamSession;
}

const STORAGE_KEY = 'easy9band_listening_answers_v2';
const FLAGGED_STORAGE_KEY = 'easy9band_listening_flagged_v2';

const fmtTime = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

export function ListeningTest({
  isMock = false,
  onExit,
  theme,
  onToggleTheme,
  examSession,
}: ListeningTestProps) {
  const isExam = Boolean(examSession);
  const [sections, setSections] = useState<PublicListeningSection[]>([]);
  const [videoId, setVideoId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>(() => {
    if (examSession) return examSession.initialAnswers;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as Record<number, string>;
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [flagged, setFlagged] = useState<Record<number, boolean>>(() => {
    if (examSession?.initialFlagged) return examSession.initialFlagged;
    try {
      const saved = localStorage.getItem(FLAGGED_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as Record<number, boolean>;
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<ListeningExamGrade | null>(null);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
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
  const completedRef = useRef(false);
  const examSessionRef = useRef(examSession);
  examSessionRef.current = examSession;
  const firstSyncRef = useRef(true);

  const fetchSections = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/listening/start', { cache: 'no-store' });
      const data = (await res.json().catch(() => null)) as
        | { videoId?: string; sections?: PublicListeningSection[]; error?: string }
        | null;
      if (!res.ok || !data?.sections || !data.videoId) {
        throw new Error(data?.error || 'Не удалось загрузить Listening тест.');
      }
      setSections(data.sections);
      setVideoId(data.videoId);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Ошибка загрузки.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSections();
  }, [fetchSections]);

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
  useBeforeUnload(!submitted && (isExam || isMock || hasAnyAnswer));
  const { justSaved } = useSavedIndicator(
    JSON.stringify({ answers, flagged }),
    !submitted && (isExam || isMock || hasAnyAnswer),
  );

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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
      localStorage.setItem(FLAGGED_STORAGE_KEY, JSON.stringify(flagged));
    } catch {
      // ignore
    }
  }, [answers, flagged, isExam]);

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

  const handleSubmit = useCallback(async () => {
    if (completedRef.current || submitting) return;
    completedRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/listening/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: answersRef.current }),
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

      setGradeResult(payload);
      setSubmitted(true);
      recordAttempt({
        module: 'listening',
        mode: isMock ? 'mock' : 'training',
        band: payload.band,
        raw: payload.raw,
        total: payload.total,
        label: isMock ? 'Mock Listening (40 вопросов)' : 'Listening Тренировка (40 вопросов)',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      completedRef.current = false;
      setSubmitError(err instanceof Error ? err.message : 'Не удалось проверить ответы.');
    } finally {
      setSubmitting(false);
    }
  }, [isMock, submitting]);

  // Auto-submit when exam Listening timer reaches 0
  const examSecondsLeft = examSession
    ? Math.max(0, Math.floor((examSession.endsAt - now) / 1000))
    : 0;

  useEffect(() => {
    if (examSession && sections.length > 0 && examSecondsLeft === 0 && !submitted && !completedRef.current) {
      void handleSubmit();
    }
  }, [examSession, sections.length, examSecondsLeft, submitted, handleSubmit]);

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

  const handleReset = () => {
    if (isExam) return;
    completedRef.current = false;
    setAnswers({});
    setFlagged({});
    setSubmitted(false);
    setGradeResult(null);
    setSubmitError(null);
    setSectionIndex(0);
    setResetSignal((n) => n + 1);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(FLAGGED_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const jumpToQuestion = (qNum: number, targetSectionIdx: number) => {
    setSectionIndex(targetSectionIdx);
    window.setTimeout(() => {
      document.getElementById(`q-${qNum}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const isDark = contrastMode === 'white-on-black';
  const shellCls = isDark ? 'bg-[#09090B] text-[#F4F4F5]' : 'bg-white text-[#0F172A]';
  const subtleTextCls = isDark ? 'text-zinc-200' : 'text-slate-600';
  const tabBarCls = isDark
    ? 'border-white/15 bg-white/[0.04]'
    : 'border-slate-300 bg-slate-100';
  const secondaryBtnCls = isDark
    ? 'border-white/16 bg-white/[0.05] text-zinc-100 hover:bg-white/[0.1]'
    : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100';
  const cardCls = isDark
    ? 'border-white/14 bg-[#111114] text-zinc-100'
    : 'border-slate-200 bg-white text-slate-950';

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
        <EmptyState
          tone="error"
          title="Не удалось загрузить Listening"
          description={loadError ?? 'Задания Listening временно недоступны.'}
          actionLabel="Повторить"
          onAction={() => void fetchSections()}
        />
      </div>
    );
  }

  const section = sections[sectionIndex];
  const sectionImages = section.images ?? [];
  const totalQuestions = allQuestions.length;
  const totalAnswered = allQuestions.filter((item) => (answers[item.n] ?? '').trim()).length;
  const inTransferWindow = isExam && examSecondsLeft <= 120;

  return (
    <div className={`w-full flex-1 overflow-x-hidden transition-colors ${shellCls}`}>
      <main className="mx-auto w-full max-w-[1380px] space-y-5 px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Части IELTS Listening"
              className={`flex flex-wrap gap-1 rounded-xl border p-1 ${tabBarCls}`}
            >
              {sections.map((s, index) => {
                const active = index === sectionIndex;
                const activeTabCls = isDark
                  ? 'bg-white/[0.12] text-white shadow-xs'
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
                    onClick={() => setSectionIndex(index)}
                    className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      active ? activeTabCls : idleTabCls
                    }`}
                  >
                    <span>{s.title}</span>
                    <span className={`ml-2 font-mono-tabular text-xs sm:text-sm ${subtleTextCls}`}>
                      {sectionCounts[index]?.answered ?? 0}/{sectionCounts[index]?.total ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!submitted && (isExam || isMock || hasAnyAnswer) && (
              <span
                aria-live="polite"
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-sm ${
                  justSaved
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium'
                    : isDark
                      ? 'border-white/15 bg-white/[0.04] text-zinc-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Сохранено</span>
              </span>
            )}

            {isExam && examSession && (
              <div
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono-tabular text-base font-semibold ${
                  inTransferWindow
                    ? isDark
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                      : 'border-amber-300 bg-amber-50 text-amber-800'
                    : isDark
                      ? 'border-white/15 bg-[#111114] text-white'
                      : 'border-slate-200 bg-white text-slate-950'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{inTransferWindow ? 'Перенос ответов · ' : 'Listening · '}</span>
                <span>{fmtTime(examSecondsLeft)}</span>
              </div>
            )}

            {!isExam && (!isMock || submitted) && (
              <AppButton variant="secondary" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
                <span>{isMock ? 'Пройти заново' : 'Сброс'}</span>
              </AppButton>
            )}
            {!isExam && isMock && submitted && onExit && (
              <AppButton variant="secondary" size="sm" onClick={onExit}>
                В меню
              </AppButton>
            )}
            {!submitted && (
              <AppButton
                variant="primary"
                disabled={submitting}
                onClick={() => {
                  if (isExam) setConfirmingSubmit(true);
                  else void handleSubmit();
                }}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>{isExam ? 'Завершить Listening' : 'Проверить ответы'}</span>
              </AppButton>
            )}
          </div>
        </div>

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
            <FeedbackForm
              context={isMock ? 'mock-listening' : 'training-listening'}
              contrastMode={contrastMode}
            />
          </div>
        )}

        {/* Custom IELTS Exam YouTube Audio Bar */}
        <ListeningAudioBar
          videoId={videoId}
          sectionTitle={section.title}
          sectionContext={section.context}
          contrastMode={contrastMode}
          onToggleContrast={toggleContrast}
          resetSignal={resetSignal}
          disabled={submitted}
        />

        {/* Workspace */}
        <PageTransition transitionKey={section.id}>
          <div
            className={
              sectionImages.length > 0
                ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 items-start'
                : 'mx-auto w-full max-w-4xl space-y-4'
            }
          >
            {sectionImages.length > 0 && (
              <div className="lg:col-span-6 space-y-4">
                {sectionImages.map((img, idx) => (
                  <figure key={img.src} className={`rounded-2xl border overflow-hidden ${cardCls}`}>
                    <div
                      className={`flex items-center justify-between gap-2 border-b px-4 py-2.5 ${
                        isDark ? 'border-white/10' : 'border-slate-200'
                      }`}
                    >
                      <figcaption className="text-sm font-medium">{img.title}</figcaption>
                      <button
                        type="button"
                        onClick={() => setLightboxImage({ images: sectionImages, index: idx })}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${secondaryBtnCls}`}
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span>Увеличить</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setLightboxImage({ images: sectionImages, index: idx })}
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
                />
              ))}
            </div>
          </div>
        </PageTransition>

        {/* 1–40 Question Navigator */}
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
                  className={`relative h-8 w-8 rounded-lg border font-mono-tabular text-xs font-medium transition-colors cursor-pointer ${btnCls} ${
                    isFlagged ? 'ring-2 ring-amber-400 ring-offset-1' : ''
                  }`}
                >
                  {item.n}
                </button>
              );
            })}
          </div>
        </SurfaceCard>
      </main>

      {confirmingSubmit && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className={`max-w-sm w-full rounded-2xl border p-6 space-y-4 shadow-xl ${cardCls}`}>
            <h2 className="font-display text-lg font-semibold">Завершить раздел Listening?</h2>
            <p className={`text-sm ${subtleTextCls}`}>
              {totalQuestions - totalAnswered > 0
                ? `Без ответа осталось вопросов: ${totalQuestions - totalAnswered}. Перейти к следующему разделу (Reading)?`
                : 'Сохранить ответы и перейти к следующему разделу (Reading)?'}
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
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
              >
                Перейти к Reading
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#111114] text-zinc-100 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <span className="text-sm font-medium truncate">
                {lightboxImage.images[lightboxImage.index].title}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {lightboxImage.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage((prev) =>
                          prev
                            ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
                            : null,
                        )
                      }
                      aria-label="Предыдущий лист"
                      className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage((prev) =>
                          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null,
                        )
                      }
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
                className="mx-auto max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
