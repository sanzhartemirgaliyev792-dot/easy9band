import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Flag, Strikethrough, X } from 'lucide-react';
import type { Question, QuestionGroup } from '../data/testTypes';
import { isCorrect } from '../lib/scoring';
import { useFocusMode } from '../lib/focusMode';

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
  disableStickyChoicesMobile?: boolean;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const BINARY_OPTIONS: Record<string, string[]> = {
  tfng: ['TRUE', 'FALSE', 'NOT GIVEN'],
  ynng: ['YES', 'NO', 'NOT GIVEN'],
};

function focusNextGapInput(currentEl: HTMLInputElement) {
  const all = Array.from(
    document.querySelectorAll<HTMLInputElement>('input[data-gap-input="true"]:not([disabled])'),
  );
  const idx = all.indexOf(currentEl);
  if (idx >= 0 && idx + 1 < all.length) {
    const next = all[idx + 1];
    next.focus();
    next.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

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

  // text-base (16px) on mobile/tablet prevents iOS Safari auto-zoom on focus
  const input = (
    <input
      type="text"
      data-gap-input="true"
      enterKeyHint="next"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          focusNextGapInput(e.currentTarget);
        }
      }}
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      aria-label={`Ответ на вопрос ${question.n}`}
      className={`mx-1 inline-block w-36 sm:w-40 max-w-full rounded-md border px-2.5 py-1.5 text-base sm:text-sm outline-none transition-colors disabled:opacity-70 ${inputCls}`}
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
    <p className={`text-sm leading-9 sm:leading-8 ${textCls}`}>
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
  disableStickyChoicesMobile = false,
}: QuestionGroupViewProps) {
  const { isFocusMode } = useFocusMode();
  const [eliminated, setEliminated] = useState<Record<string, boolean>>({});
  const [strikeMode, setStrikeMode] = useState(false);
  const [choicesCollapsed, setChoicesCollapsed] = useState(false);

  const toggleEliminated = (n: number, key: string) => {
    if (submitted) return;
    const elimKey = `${n}:${key}`;
    const willEliminate = !eliminated[elimKey];
    setEliminated((prev) => ({ ...prev, [elimKey]: willEliminate }));
    if (willEliminate && answers[n] === key) {
      onChange(n, '');
    }
  };

  const selectOption = (n: number, key: string) => {
    const elimKey = `${n}:${key}`;
    if (eliminated[elimKey]) {
      setEliminated((prev) => ({ ...prev, [elimKey]: false }));
    }
    onChange(n, key);
  };

  const first = group.questions[0].n;
  const last = group.questions[group.questions.length - 1].n;
  const hasStrikeableOptions =
    !submitted && (group.type === 'mcq' || group.type === 'tfng' || group.type === 'ynng');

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
    ? 'border-neutral-300 bg-white/95 text-black'
    : isDark
      ? 'border-white/14 bg-[#141518]/95 text-zinc-200'
      : 'border-neutral-200 bg-white/95 text-neutral-900 dark:border-white/[0.09] dark:bg-[#141518]/95 dark:text-zinc-300';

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
    <section className={`space-y-4 rounded-xl border p-4 sm:p-5 font-reading ${sectionCls}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className={`font-display text-sm font-semibold ${headingCls}`}>
            Questions {first}–{last}
          </h3>
          <p className={`mt-1 text-sm leading-6 ${subtextCls}`}>{group.instruction}</p>
        </div>

        {hasStrikeableOptions && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setStrikeMode((v) => !v)}
            aria-pressed={strikeMode}
            title="Включите, чтобы зачёркивать лишние варианты нажатием (удобно на телефоне и iPad; на ПК также работает ПКМ)"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              strikeMode
                ? 'border-[#8F1D22] bg-[#8F1D22] text-white dark:border-[#DF6C70] dark:bg-[#DF6C70] dark:text-[#161513]'
                : isLight
                  ? 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100'
                  : isDark
                    ? 'border-white/15 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300'
            }`}
          >
            <Strikethrough className="h-3.5 w-3.5" />
            <span>{strikeMode ? 'Зачёркивание вкл.' : 'Зачеркнуть'}</span>
          </button>
        )}
      </div>

      {/* Sticky choices reference box for Matching so A–H options stay visible while scrolling */}
      {group.type === 'match' && group.choices && (
        <div
          className={`${
            disableStickyChoicesMobile
              ? isFocusMode
                ? 'lg:sticky lg:top-2'
                : 'lg:sticky lg:top-[calc(var(--listening-toolbar-h,68px)+6px)]'
              : isFocusMode
                ? 'sticky top-2'
                : 'sticky top-[calc(var(--listening-toolbar-h,68px)+6px)]'
          } z-10 rounded-xl border backdrop-blur-xs shadow-xs ${matchBoxCls}`}
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-black/5 dark:border-white/10">
            <span className={`text-xs font-semibold ${headingCls}`}>
              Варианты ({group.choices.length})
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setChoicesCollapsed((v) => !v)}
              className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${subtextCls}`}
            >
              <span>{choicesCollapsed ? 'Показать' : 'Свернуть'}</span>
              {choicesCollapsed ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          {!choicesCollapsed && (
            <ul className="grid gap-1.5 p-3 text-sm max-h-40 overflow-y-auto">
              {group.choices.map((choice) => (
                <li key={choice.key} className="flex gap-3">
                  <span className={`w-6 shrink-0 font-mono-tabular font-semibold ${numCls}`}>
                    {choice.key}
                  </span>
                  <span>{choice.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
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
            <div
              key={question.n}
              id={`q-${question.n}`}
              className={`rounded-xl border p-3 scroll-mt-36 ${frame}`}
            >
              <div className="flex items-start gap-3">
                <span className={`w-6 shrink-0 pt-1 font-mono-tabular text-xs font-semibold ${numCls}`}>
                  {question.n}
                </span>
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
                            title={submitted ? undefined : 'ПКМ или режим «Зачеркнуть» — убрать лишний вариант'}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              toggleEliminated(question.n, option);
                            }}
                            onClick={() => {
                              if (strikeMode) toggleEliminated(question.n, option);
                              else selectOption(question.n, option);
                            }}
                            className={`min-h-[40px] sm:min-h-[34px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default ${
                              given === option
                                ? isDark
                                  ? 'border-[#EFE9DE] bg-[#EFE9DE] text-[#161513]'
                                  : 'border-[#1F1B16] bg-[#1F1B16] text-[#FDFBF7]'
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
                            title={submitted ? undefined : 'ПКМ или режим «Зачеркнуть» — убрать лишний вариант'}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              toggleEliminated(question.n, letter);
                            }}
                            onClick={() => {
                              if (strikeMode) toggleEliminated(question.n, letter);
                              else selectOption(question.n, letter);
                            }}
                            className={`flex w-full min-h-[42px] sm:min-h-[38px] items-start gap-3 rounded-lg border px-3 py-2.5 sm:py-2 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${
                              given === letter ? activeMcq : idleMcq
                            }`}
                          >
                            <span className={`font-mono-tabular font-semibold ${numCls}`}>{letter}</span>
                            <span>{option}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Full option labels inside select + 16px on mobile to avoid iOS Safari auto-zoom */}
                  {group.type === 'match' && group.choices && (
                    <select
                      value={given}
                      disabled={submitted}
                      onChange={(e) => onChange(question.n, e.target.value)}
                      aria-label={`Ответ на вопрос ${question.n}`}
                      className={`w-full sm:w-auto max-w-full rounded-lg border px-3 py-2 sm:py-1.5 text-base sm:text-sm outline-none disabled:opacity-70 ${selectCls}`}
                    >
                      <option value="">Выберите вариант…</option>
                      {group.choices.map((choice) => (
                        <option key={choice.key} value={choice.key}>
                          {choice.key} — {choice.label.length > 56 ? `${choice.label.slice(0, 55)}…` : choice.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {submitted && !ok && (
                    <p
                      className={
                        isLight
                          ? 'text-xs font-medium text-emerald-700'
                          : 'text-xs text-emerald-700 dark:text-emerald-400'
                      }
                    >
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

                {/* tabIndex={-1} ensures Tab jumps directly between answer inputs without getting trapped on Flag */}
                {onToggleFlag && !submitted && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => onToggleFlag(question.n)}
                    aria-label={flagged?.[question.n] ? 'Снять отметку вопроса' : 'Отметить вопрос для проверки'}
                    aria-pressed={Boolean(flagged?.[question.n])}
                    title="Отметить для проверки"
                    className={`mt-0.5 flex h-8 w-8 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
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
