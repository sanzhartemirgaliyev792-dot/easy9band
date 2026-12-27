import { useState } from 'react';
import { Check, Flag, X } from 'lucide-react';
import type { Question, QuestionGroup } from '../data/testTypes';
import { isCorrect } from '../lib/scoring';

export type ContrastOverride = 'black-on-white' | 'white-on-black';

interface QuestionGroupViewProps {
  group: QuestionGroup;
  answers: Record<number, string>;
  onChange: (n: number, value: string) => void;
  submitted: boolean;
  contrastMode?: ContrastOverride;
  flagged?: Record<number, boolean>;
  onToggleFlag?: (n: number) => void;
  reviewByNumber?: Record<number, { correct: boolean; correctLabel: string }>;
  devAnswers?: Record<number, { answer: string; label: string }>;
  showDevAnswers?: boolean;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const BINARY_OPTIONS: Record<string, string[]> = {
  tfng: ['TRUE', 'FALSE', 'NOT GIVEN'],
  ynng: ['YES', 'NO', 'NOT GIVEN'],
};

function GapField({
  question,
  value,
  disabled,
  onChange,
  contrastMode,
}: {
  question: Question;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  contrastMode?: ContrastOverride;
}) {
  const inputCls =
    contrastMode === 'black-on-white'
      ? 'border-neutral-400 bg-white text-black focus:border-blue-600'
      : contrastMode === 'white-on-black'
        ? 'border-white/20 bg-[#141518] text-zinc-100 focus:border-blue-500'
        : 'border-neutral-300 bg-white text-neutral-950 focus:border-blue-500 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-100';

  const textCls =
    contrastMode === 'black-on-white'
      ? 'text-black'
      : contrastMode === 'white-on-black'
        ? 'text-zinc-200'
        : 'text-neutral-900 dark:text-zinc-200';

  const input = (
    <input
      type="text"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      aria-label={`Ответ на вопрос ${question.n}`}
      className={`mx-1 inline-block w-36 rounded-md border px-2 py-1 text-sm outline-none transition-colors disabled:opacity-70 ${inputCls}`}
    />
  );

  const parts = question.text.split('_____');
  if (parts.length < 2) {
    return (
      <div className="space-y-2">
        <p className={`text-sm leading-6 ${textCls}`}>{question.text}</p>
        {input}
      </div>
    );
  }

  return (
    <p className={`text-sm leading-8 ${textCls}`}>
      {parts[0]}
      {input}
      {parts[1]}
    </p>
  );
}

function correctAnswerLabel(group: QuestionGroup, question: Question): string {
  const ans = question.answer ?? '';
  if (group.type === 'mcq' && question.options) {
    const index = LETTERS.indexOf(ans);
    return index >= 0 ? `${ans}. ${question.options[index]}` : ans;
  }
  if (group.type === 'match') {
    const choice = group.choices?.find((c) => c.key === ans);
    return choice ? `${choice.key} — ${choice.label}` : ans;
  }
  return ans;
}

export function QuestionGroupView({
  group,
  answers,
  onChange,
  submitted,
  contrastMode,
  flagged,
  onToggleFlag,
  reviewByNumber,
  devAnswers,
  showDevAnswers = false,
}: QuestionGroupViewProps) {
  const [eliminated, setEliminated] = useState<Record<string, boolean>>({});
  const toggleEliminated = (n: number, key: string) => {
    if (submitted) return;
    setEliminated((prev) => ({ ...prev, [`${n}:${key}`]: !prev[`${n}:${key}`] }));
  };

  const first = group.questions[0].n;
  const last = group.questions[group.questions.length - 1].n;

  const isLight = contrastMode === 'black-on-white';
  const isDark = contrastMode === 'white-on-black';

  const sectionCls = isLight
    ? 'border-neutral-300 bg-neutral-50 text-black'
    : isDark
      ? 'border-white/12 bg-[#1D1F23] text-zinc-100'
      : 'border-neutral-200 bg-neutral-50 dark:border-white/[0.07] dark:bg-white/[0.02]';

  const headingCls = isLight
    ? 'text-black'
    : isDark
      ? 'text-zinc-100'
      : 'text-neutral-950 dark:text-zinc-100';

  const subtextCls = isLight
    ? 'text-neutral-700'
    : isDark
      ? 'text-zinc-400'
      : 'text-neutral-800 dark:text-zinc-400';

  const matchBoxCls = isLight
    ? 'border-neutral-300 bg-white text-black'
    : isDark
      ? 'border-white/12 bg-[#141518]/80 text-zinc-200'
      : 'border-neutral-200 bg-white text-neutral-900 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-zinc-300';

  const numCls = isLight
    ? 'text-neutral-600'
    : isDark
      ? 'text-zinc-400'
      : 'text-neutral-700 dark:text-zinc-500';

  const promptCls = isLight
    ? 'text-black'
    : isDark
      ? 'text-zinc-100'
      : 'text-neutral-950 dark:text-zinc-200';

  const selectCls = isLight
    ? 'border-neutral-400 bg-white text-black focus:border-blue-600'
    : isDark
      ? 'border-white/20 bg-[#141518] text-zinc-100 focus:border-blue-500'
      : 'border-neutral-300 bg-white text-neutral-950 focus:border-blue-500 dark:border-white/[0.12] dark:bg-[#1D1F23] dark:text-zinc-100';

  return (
    <section className={`space-y-4 rounded-xl border p-5 font-reading ${sectionCls}`}>
      <div>
        <h3 className={`font-display text-sm font-semibold ${headingCls}`}>
          Questions {first}–{last}
        </h3>
        <p className={`mt-1 text-sm leading-6 ${subtextCls}`}>{group.instruction}</p>
      </div>

      {group.type === 'match' && group.choices && (
        <ul className={`grid gap-1.5 rounded-xl border p-3 text-sm ${matchBoxCls}`}>
          {group.choices.map((choice) => (
            <li key={choice.key} className="flex gap-3">
              <span className={`w-8 shrink-0 font-mono-tabular ${numCls}`}>{choice.key}</span>
              <span>{choice.label}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-3">
        {group.questions.map((question) => {
          const given = answers[question.n] ?? '';
          const serverReview = reviewByNumber?.[question.n];
          const ok = submitted
            ? serverReview
              ? serverReview.correct
              : isCorrect(group, question, given)
            : false;

          const defaultFrame = isLight
            ? 'border-neutral-300 bg-white'
            : isDark
              ? 'border-white/10 bg-[#141518]/60'
              : 'border-neutral-200 bg-white dark:border-white/[0.07] dark:bg-transparent';

          const correctFrame = isLight
            ? 'border-emerald-500/60 bg-emerald-50'
            : isDark
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-emerald-500/40 bg-emerald-500/[0.08] dark:border-emerald-500/30 dark:bg-emerald-500/[0.05]';

          const wrongFrame = isLight
            ? 'border-red-500/60 bg-red-50'
            : isDark
              ? 'border-red-500/40 bg-red-500/10'
              : 'border-red-500/40 bg-red-500/[0.08] dark:border-red-500/30 dark:bg-red-500/[0.05]';

          const frame = !submitted ? defaultFrame : ok ? correctFrame : wrongFrame;

          return (
            <div key={question.n} id={`q-${question.n}`} className={`rounded-xl border p-3 ${frame}`}>
              <div className="flex items-start gap-3">
                <span className={`w-6 shrink-0 pt-0.5 font-mono-tabular text-xs ${numCls}`}>{question.n}</span>
                <div className="min-w-0 flex-1 space-y-2">
                  {group.type === 'gap' ? (
                    <GapField
                      question={question}
                      value={given}
                      disabled={submitted}
                      onChange={(value) => onChange(question.n, value)}
                      contrastMode={contrastMode}
                    />
                  ) : (
                    <p className={`text-sm leading-6 ${promptCls}`}>{question.text}</p>
                  )}

                  {(group.type === 'tfng' || group.type === 'ynng') && (
                    <div className="flex flex-wrap gap-2">
                      {BINARY_OPTIONS[group.type].map((option) => {
                        const isElim = Boolean(eliminated[`${question.n}:${option}`]);
                        return (
                          <button
                            key={option}
                            type="button"
                            disabled={submitted}
                            aria-pressed={given === option}
                            title={submitted ? undefined : 'ПКМ — зачеркнуть вариант'}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              toggleEliminated(question.n, option);
                            }}
                            onClick={() => onChange(question.n, option)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default ${
                              given === option
                                ? 'border-[#1F1B16] bg-[#1F1B16] text-[#FDFBF7] dark:border-[#EFE9DE] dark:bg-[#EFE9DE] dark:text-[#161513]'
                                : isElim
                                  ? 'border-transparent bg-transparent text-neutral-400 line-through dark:text-zinc-600'
                                  : isLight
                                    ? 'border-neutral-300 bg-neutral-100 text-black hover:bg-neutral-200'
                                    : isDark
                                      ? 'border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.1]'
                                      : 'border-neutral-300 bg-neutral-100 text-neutral-900 hover:bg-neutral-200 dark:border-white/[0.1] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.08]'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {group.type === 'mcq' && question.options && (
                    <div className="space-y-1.5">
                      {question.options.map((option, index) => {
                        const letter = LETTERS[index];
                        const isElim = Boolean(eliminated[`${question.n}:${letter}`]);
                        const activeMcq = isLight
                          ? 'border-[#8F1D22] bg-[#8F1D22]/10 text-black'
                          : isDark
                            ? 'border-[#DF6C70] bg-[#DF6C70]/15 text-white'
                            : 'border-[#8F1D22] bg-[#8F1D22]/10 text-neutral-950 dark:border-[#DF6C70] dark:bg-[#DF6C70]/15 dark:text-zinc-50';
                        const idleMcq = isElim
                          ? 'border-transparent bg-transparent text-neutral-400 line-through dark:text-zinc-600'
                          : isLight
                            ? 'border-neutral-300 bg-neutral-50 text-black hover:bg-neutral-100'
                            : isDark
                              ? 'border-white/10 bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08]'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-900 hover:bg-neutral-100 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-zinc-300 dark:hover:bg-white/[0.06]';

                        return (
                          <button
                            key={letter}
                            type="button"
                            disabled={submitted}
                            aria-pressed={given === letter}
                            title={submitted ? undefined : 'ПКМ — зачеркнуть вариант'}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              toggleEliminated(question.n, letter);
                            }}
                            onClick={() => onChange(question.n, letter)}
                            className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${
                              given === letter ? activeMcq : idleMcq
                            }`}
                          >
                            <span className={`font-mono-tabular ${numCls}`}>{letter}</span>
                            <span>{option}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {group.type === 'match' && group.choices && (
                    <select
                      value={given}
                      disabled={submitted}
                      onChange={(e) => onChange(question.n, e.target.value)}
                      aria-label={`Ответ на вопрос ${question.n}`}
                      className={`rounded-lg border px-3 py-1.5 text-sm outline-none disabled:opacity-70 ${selectCls}`}
                    >
                      <option value="">Выберите…</option>
                      {group.choices.map((choice) => (
                        <option key={choice.key} value={choice.key}>
                          {choice.key}
                        </option>
                      ))}
                    </select>
                  )}

                  {submitted && !ok && (
                    <p className={isLight ? 'text-xs font-medium text-emerald-700' : 'text-xs text-emerald-700 dark:text-emerald-400'}>
                      Правильный ответ: {serverReview ? serverReview.correctLabel : correctAnswerLabel(group, question)}
                    </p>
                  )}

                  {showDevAnswers && devAnswers?.[question.n] && (
                    <p
                      className={`inline-flex flex-wrap items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium ${
                        isLight
                          ? 'border-amber-300 bg-amber-50 text-amber-900'
                          : isDark
                            ? 'border-amber-500/35 bg-amber-500/12 text-amber-200'
                            : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/12 dark:text-amber-200'
                      }`}
                    >
                      <span>Ответ (Dev):</span>
                      <span className="font-mono-tabular font-semibold">
                        {devAnswers[question.n].label || devAnswers[question.n].answer}
                      </span>
                    </p>
                  )}
                </div>

                {onToggleFlag && !submitted && (
                  <button
                    type="button"
                    onClick={() => onToggleFlag(question.n)}
                    aria-label={flagged?.[question.n] ? 'Снять отметку вопроса' : 'Отметить вопрос для проверки'}
                    aria-pressed={Boolean(flagged?.[question.n])}
                    title="Отметить для проверки"
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      flagged?.[question.n]
                        ? 'border-amber-400 bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        : isLight
                          ? 'border-neutral-200 text-neutral-400 hover:border-neutral-300 hover:text-neutral-700'
                          : isDark
                            ? 'border-white/10 text-zinc-500 hover:border-white/25 hover:text-zinc-200'
                            : 'border-neutral-200 text-neutral-400 hover:text-neutral-700 dark:border-white/10 dark:text-zinc-500 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                )}

                {submitted &&
                  (ok ? (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-label="Верно" />
                  ) : (
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-label="Неверно" />
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
