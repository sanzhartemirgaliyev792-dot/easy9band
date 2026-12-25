import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Check, CheckCircle2, Clock, Flag, RotateCcw, XCircle } from "lucide-react";
import { fetchPassage, submitAnswers } from "./api";
import { getPreviousBandForModule, recordAttempt } from "../lib/progress";
import { useBeforeUnload, useNowTick, useSavedIndicator } from "../lib/useExamProtection";
import { FeedbackForm } from "../components/FeedbackForm";
import { ResultHeroCard } from "../components/ResultHeroCard";
import { AppButton, EmptyState, LoadingState } from "../components/ui/DesignSystem";
import type { GradeResult, PublicPassage, PublicQuestion } from "./types";

const TOTAL_SECONDS = 60 * 60;
const LAST_ID_KEY = "reading:lastPassageId:1";
const ACTIVE_ATTEMPT_KEY = "reading:activeAttempt:v1";
const BLANK = "________";

interface SavedTrainingAttempt {
  passage: PublicPassage;
  answers: Record<number, string>;
  flagged: Record<number, boolean>;
  endsAt: number;
}

const readActiveAttempt = (): SavedTrainingAttempt | null => {
  try {
    const raw = localStorage.getItem(ACTIVE_ATTEMPT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedTrainingAttempt>;
    if (!parsed.passage || typeof parsed.endsAt !== "number") return null;
    return {
      passage: parsed.passage,
      answers: parsed.answers ?? {},
      flagged: parsed.flagged ?? {},
      endsAt: parsed.endsAt,
    };
  } catch {
    return null;
  }
};

const writeActiveAttempt = (attempt: SavedTrainingAttempt | null): void => {
  try {
    if (!attempt) {
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
    } else {
      localStorage.setItem(ACTIVE_ATTEMPT_KEY, JSON.stringify(attempt));
    }
  } catch {
    /* ignore storage errors */
  }
};

const readLastId = (): string | undefined => {
  try {
    return localStorage.getItem(LAST_ID_KEY) ?? undefined;
  } catch {
    return undefined;
  }
};

const saveLastId = (id: string): void => {
  try {
    localStorage.setItem(LAST_ID_KEY, id);
  } catch {
    /* хранилище недоступно — не страшно */
  }
};

const formatTime = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

function estimateTrainingBand(correct: number, total: number): number {
  if (total <= 0) return 4.0;
  const scaled = Math.round((correct / total) * 40);
  const table: [number, number][] = [
    [39, 9.0],
    [37, 8.5],
    [35, 8.0],
    [33, 7.5],
    [30, 7.0],
    [27, 6.5],
    [23, 6.0],
    [19, 5.5],
    [15, 5.0],
    [12, 4.5],
    [9, 4.0],
  ];
  return table.find(([min]) => scaled >= min)?.[1] ?? 3.5;
}

type Group = { type: PublicQuestion["type"]; items: PublicQuestion[] };

function groupByType(questions: PublicQuestion[]): Group[] {
  const groups: Group[] = [];
  for (const q of questions) {
    const last = groups[groups.length - 1];
    if (last && last.type === q.type) last.items.push(q);
    else groups.push({ type: q.type, items: [q] });
  }
  return groups;
}

function instructionFor(group: Group): string {
  const first = group.items[0];
  if (first.type === "tfng") {
    return "Do the following statements agree with the information given in the passage? Choose TRUE if the statement agrees, FALSE if it contradicts, NOT GIVEN if there is no information on this.";
  }
  return `Complete the sentences. Write NO MORE THAN ${first.maxWords} WORDS for each answer.`;
}

type ReviewItem = GradeResult["perQuestion"][number];

type RowProps = {
  question: PublicQuestion;
  value: string;
  disabled: boolean;
  flagged: boolean;
  review: ReviewItem | undefined;
  onToggleFlag: () => void;
  onChange: (value: string) => void;
};

function QuestionRow({
  question,
  value,
  disabled,
  flagged,
  review,
  onToggleFlag,
  onChange,
}: RowProps) {
  const cardTone =
    review === undefined
      ? flagged
        ? "border-amber-400 bg-amber-50/40 dark:border-amber-400/70 dark:bg-amber-500/10"
        : "border-slate-200 bg-white dark:border-white/[0.12] dark:bg-[#1D1F23]"
      : review.correct
        ? "border-emerald-500/50 bg-emerald-50/30 dark:border-emerald-500/45 dark:bg-emerald-500/[0.06]"
        : "border-red-500/50 bg-red-50/30 dark:border-red-500/45 dark:bg-red-500/[0.06]";

  return (
    <li
      className={`rounded-xl border p-4 text-slate-950 dark:text-zinc-100 transition-colors ${cardTone}`}
    >
      <div className="flex gap-3">
        <span className="w-7 shrink-0 font-mono-tabular text-base font-semibold pt-0.5 text-slate-900 dark:text-white">
          {question.number}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              {question.type === "tfng" ? (
                <div>
                  <p className="mb-3 text-base leading-relaxed text-slate-950 dark:text-zinc-100">
                    {question.prompt}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {question.options.map((option) => {
                      const active = value === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={disabled}
                          onClick={() => onChange(active ? "" : option)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default ${
                            active
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-neutral-300 bg-neutral-50 text-neutral-800 hover:bg-neutral-100 dark:border-white/[0.14] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.09]"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <CompletionPrompt
                  question={question}
                  value={value}
                  disabled={disabled}
                  onChange={onChange}
                />
              )}
            </div>

            {!disabled && (
              <button
                type="button"
                onClick={onToggleFlag}
                title={flagged ? "Снять пометку" : "Вернуться к вопросу позже"}
                aria-label={flagged ? "Снять пометку вопроса" : "Отметить вопрос для проверки"}
                className={`shrink-0 rounded-md p-1.5 transition-colors cursor-pointer ${
                  flagged
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : "text-neutral-400 hover:text-neutral-700 dark:text-zinc-500 dark:hover:text-zinc-200"
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {review !== undefined && (
            <div className="mt-3 rounded-lg border border-neutral-200 dark:border-white/[0.08] bg-neutral-50 dark:bg-[#141518]/80 p-3 space-y-1.5 text-xs sm:text-[13px]">
              <div className="flex flex-wrap items-center gap-2">
                {review.correct ? (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Верно
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
                    <XCircle className="h-3.5 w-3.5" />
                    Неверно · Правильный ответ:{" "}
                    <span className="font-semibold text-neutral-950 dark:text-zinc-100">
                      {review.correctAnswer}
                    </span>
                  </span>
                )}
                {review.evidenceParagraph && (
                  <span className="rounded bg-blue-500/10 px-1.5 py-0.5 font-medium text-blue-700 dark:text-blue-300">
                    Абзац {review.evidenceParagraph}
                  </span>
                )}
              </div>
              {review.explanation && (
                <p className="leading-relaxed text-neutral-700 dark:text-zinc-300">
                  {review.explanation}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function CompletionPrompt({
  question,
  value,
  disabled,
  onChange,
}: {
  question: Extract<PublicQuestion, { type: "completion" }>;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const [before, after] = question.prompt.split(BLANK);
  const input = (
    <input
      type="text"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      aria-label={`Answer for question ${question.number}`}
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      className="mx-1 w-36 sm:w-44 max-w-full border-b-2 border-slate-400 bg-transparent px-1.5 py-0.5 text-base text-slate-950 focus:border-blue-600 focus:outline-none dark:border-zinc-400 dark:text-white dark:focus:border-blue-400"
    />
  );
  if (after === undefined) {
    return (
      <div>
        <p className="mb-2 text-base leading-relaxed">{question.prompt}</p>
        {input}
      </div>
    );
  }
  return (
    <p className="text-base leading-relaxed">
      {before}
      {input}
      {after}
    </p>
  );
}

export default function ReadingScreen() {
  const [passage, setPassage] = useState<PublicPassage | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [result, setResult] = useState<GradeResult | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [mobilePane, setMobilePane] = useState<"passage" | "questions">("passage");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoSubmitted = useRef(false);

  const load = useCallback(async (forceNew = false) => {
    setLoading(true);
    setError(null);
    setResult(null);
    autoSubmitted.current = false;

    if (!forceNew) {
      const saved = readActiveAttempt();
      const savedHasAnswers =
        saved && Object.values(saved.answers).some((v) => typeof v === 'string' && v.trim() !== '');
      if (saved && (saved.endsAt > Date.now() || savedHasAnswers)) {
        setPassage(saved.passage);
        setAnswers(saved.answers);
        setFlagged(saved.flagged);
        setEndsAt(saved.endsAt);
        setLoading(false);
        return;
      }
      if (saved) writeActiveAttempt(null);
    } else {
      writeActiveAttempt(null);
    }

    setAnswers({});
    setFlagged({});
    try {
      const next = await fetchPassage(readLastId());
      const nextEndsAt = Date.now() + TOTAL_SECONDS * 1000;
      setPassage(next);
      saveLastId(next.id);
      setEndsAt(nextEndsAt);
      writeActiveAttempt({ passage: next, answers: {}, flagged: {}, endsAt: nextEndsAt });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить текст.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const handleSubmit = useCallback(async () => {
    if (!passage || result || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const graded = await submitAnswers(passage.id, answers);
      setResult(graded);
      writeActiveAttempt(null);
      setMobilePane("questions");
      recordAttempt({
        module: "reading",
        mode: "training",
        band: estimateTrainingBand(graded.correct, graded.total),
        raw: graded.correct,
        total: graded.total,
        label: `Training Reading · ${passage.title}`,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось проверить ответы.");
    } finally {
      setSubmitting(false);
    }
  }, [passage, result, submitting, answers]);

  const now = useNowTick(Boolean(passage && !result && endsAt), 1000);
  const secondsLeft = endsAt ? Math.max(0, Math.floor((endsAt - now) / 1000)) : TOTAL_SECONDS;

  const hasAnyAnswer = Object.values(answers).some((v) => v.trim() !== "");
  useBeforeUnload(Boolean(passage && !result && hasAnyAnswer));

  const saveSignature = `${passage?.id ?? ""}:${JSON.stringify(answers)}:${JSON.stringify(flagged)}`;
  const { justSaved } = useSavedIndicator(saveSignature, Boolean(passage && !result && hasAnyAnswer));

  useEffect(() => {
    if (!passage || result || !endsAt) return;
    writeActiveAttempt({ passage, answers, flagged, endsAt });
  }, [passage, result, endsAt, answers, flagged]);

  useEffect(() => {
    if (endsAt && secondsLeft === 0 && passage && !result && !autoSubmitted.current) {
      autoSubmitted.current = true;
      void handleSubmit();
    }
  }, [endsAt, secondsLeft, passage, result, handleSubmit]);

  if (loading) {
    return <LoadingState label="Загружаем текст для тренировки Reading…" />;
  }

  if (!passage) {
    return (
      <div className="mx-auto max-w-3xl p-6" role="alert">
        <EmptyState
          tone="error"
          title="Не удалось загрузить текст"
          description={error ?? "Текст недоступен. Попробуйте загрузить другой вариант."}
          actionLabel="Попробовать снова"
          onAction={() => void load(true)}
        />
      </div>
    );
  }

  const reviewByNum = new Map(result?.perQuestion.map((r) => [r.number, r]));
  const answeredCount = passage.questions.filter((q) => (answers[q.number] ?? "").trim() !== "").length;
  const done = result !== null;
  const timerLow = secondsLeft <= 300 && !done;
  const estimatedBand = result ? estimateTrainingBand(result.correct, result.total) : null;
  const previousReadingBand =
    estimatedBand !== null ? getPreviousBandForModule("reading", estimatedBand) : null;

  return (
    <div className="mx-auto w-full max-w-[1380px] overflow-x-hidden px-4 sm:px-6 lg:px-8 py-6 text-slate-950 dark:text-zinc-100">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.1] pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <BookOpen className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-semibold truncate">
              Тренировка Reading · Passage {passage.passageSlot}
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-200">
              {passage.topic} · Отвечено {answeredCount} из {passage.questions.length}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!done && hasAnyAnswer && (
            <span
              aria-live="polite"
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-sm ${
                justSaved
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium"
                  : "border-slate-200 bg-slate-50 text-slate-600 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-200"
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              Сохранено
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono-tabular text-base font-semibold ${
              timerLow
                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : "border-slate-200 bg-slate-50 text-slate-950 dark:border-white/[0.14] dark:bg-white/[0.05] dark:text-white"
            }`}
            aria-label="Оставшееся время"
          >
            <Clock className="h-4 w-4" />
            {formatTime(secondsLeft)}
          </span>

          {done ? (
            <AppButton variant="primary" onClick={() => void load(true)}>
              <RotateCcw className="h-4 w-4" />
              <span>Другой текст</span>
            </AppButton>
          ) : (
            <AppButton variant="primary" onClick={() => void handleSubmit()} disabled={submitting}>
              {submitting ? "Проверяем…" : "Сдать ответы"}
            </AppButton>
          )}
        </div>
      </header>

      {result && estimatedBand !== null && (
        <div className="mb-6">
          <ResultHeroCard
            title={`Результат Reading · Passage ${passage.passageSlot}`}
            badgeText={passage.topic}
            band={estimatedBand}
            previousBand={previousReadingBand}
            secondaryMetricLabel="Верных ответов"
            secondaryMetricValue={`${result.correct} / ${result.total}`}
            subtitle="Правильные ответы, абзац с доказательством и объяснения открыты под каждым вопросом ниже."
            bars={[
              {
                label: `Passage ${passage.passageSlot} (${passage.title})`,
                valueLabel: `${result.correct} / ${result.total} (${Math.round((result.correct / Math.max(1, result.total)) * 100)}%)`,
                percent: Math.round((result.correct / Math.max(1, result.total)) * 100),
              },
            ]}
          />
        </div>
      )}

      {error && (
        <p
          className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
          role="alert"
        >
          {error}
        </p>
      )}

      {/* Mobile Tabs (< lg): Текст / Вопросы */}
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 lg:hidden dark:border-white/[0.08] dark:bg-[#1D1F23]">
        <button
          type="button"
          onClick={() => setMobilePane("passage")}
          className={`rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
            mobilePane === "passage"
              ? "bg-white text-neutral-950 shadow-xs dark:bg-white/[0.12] dark:text-zinc-100"
              : "text-neutral-700 hover:text-neutral-950 dark:text-zinc-400"
          }`}
        >
          Текст
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("questions")}
          className={`rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
            mobilePane === "questions"
              ? "bg-white text-neutral-950 shadow-xs dark:bg-white/[0.12] dark:text-zinc-100"
              : "text-neutral-700 hover:text-neutral-950 dark:text-zinc-400"
          }`}
        >
          Вопросы ({answeredCount}/{passage.questions.length})
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <article
          className={`rounded-xl border border-[#1F1B16]/12 dark:border-[#EFE9DE]/10 bg-[#FDFBF7] dark:bg-[#181715] p-5 sm:p-8 lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto font-reading ${
            mobilePane === "passage" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="mx-auto max-w-[66ch]">
            <h2 className="mb-4 text-[20px] sm:text-[22px] font-semibold tracking-[-0.01em] text-[#1F1B16] dark:text-[#EFE9DE]">
              {passage.title}
            </h2>
            <div className="space-y-4 text-[16px] sm:text-[16.5px] leading-[1.78] text-[#1F1B16] dark:text-[#E8E2D8]">
              {passage.paragraphs.map((p) => (
                <p key={p.label}>
                  <span className="mr-2 font-mono-tabular text-xs font-semibold text-[#8F1D22] dark:text-[#DF6C70]">
                    {p.label}
                  </span>
                  {p.text}
                </p>
              ))}
            </div>
          </div>
        </article>

        <section
          className={`space-y-6 lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto lg:pr-1 font-reading ${
            mobilePane === "questions" ? "block" : "hidden lg:block"
          }`}
        >
          {groupByType(passage.questions).map((group) => {
            const first = group.items[0].number;
            const last = group.items[group.items.length - 1].number;
            return (
              <div key={first} className="space-y-3">
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-slate-950 dark:text-white">
                    Questions {first}–{last}
                  </h3>
                  <p className="mt-0.5 text-sm sm:text-base text-slate-700 dark:text-zinc-200">
                    {instructionFor(group)}
                  </p>
                </div>
                <ul className="space-y-2.5">
                  {group.items.map((q) => (
                    <QuestionRow
                      key={q.number}
                      question={q}
                      value={answers[q.number] ?? ""}
                      disabled={done || submitting}
                      flagged={!!flagged[q.number]}
                      review={reviewByNum.get(q.number)}
                      onToggleFlag={() =>
                        setFlagged((prev) => ({ ...prev, [q.number]: !prev[q.number] }))
                      }
                      onChange={(value) => setAnswers((prev) => ({ ...prev, [q.number]: value }))}
                    />
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      </div>

      {result && (
        <div className="mt-6">
          <FeedbackForm context="training-reading" />
        </div>
      )}
    </div>
  );
}
