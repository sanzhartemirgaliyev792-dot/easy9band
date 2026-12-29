import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, X, XCircle } from 'lucide-react';
import {
  markMistakeResolved,
  type MistakeRecord,
  type QuestionCategory,
} from '../lib/progress';
import { AppButton } from './ui/DesignSystem';

interface MistakeDrillModalProps {
  isOpen: boolean;
  mistakes: MistakeRecord[];
  title?: string;
  onClose: () => void;
  onMistakesUpdated: () => void;
}

function normAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[“”″‘’']/g, '')
    .replace(/[–—−-]/g, ' ')
    .replace(/^[\s.,;:!?()]+|[\s.,;:!?()]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesExpected(user: string, expected: string, category?: QuestionCategory): boolean {
  const u = normAnswer(user);
  const e = normAnswer(expected);
  if (!u || !e) return false;
  if (u === e) return true;
  // Support letter answers ONLY for letter-based categories where correctLabel is "B. something", "C — something", or "D"
  if (category === 'Multiple Choice' || category === 'Matching') {
    const leadingLetter = expected.trim().match(/^([A-H])(?:\.\s|\s[—-]\s|$)/)?.[1]?.toLowerCase();
    if (leadingLetter && u === leadingLetter) return true;
  }
  return u.replace(/[^a-z0-9]/g, '') === e.replace(/[^a-z0-9]/g, '');
}

const TFNG_OPTS = ['TRUE', 'FALSE', 'NOT GIVEN'] as const;
const YNNG_OPTS = ['YES', 'NO', 'NOT GIVEN'] as const;

export function MistakeDrillModal({
  isOpen,
  mistakes,
  title,
  onClose,
  onMistakesUpdated,
}: MistakeDrillModalProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | QuestionCategory>('all');
  const [idx, setIdx] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [checked, setChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showEvidence, setShowEvidence] = useState(false);
  const [lockedMistake, setLockedMistake] = useState<MistakeRecord | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(mistakes.filter((m) => !m.resolved).map((m) => m.category))),
    [mistakes],
  );
  const effectiveFilter: 'all' | QuestionCategory =
    categoryFilter !== 'all' && !categories.includes(categoryFilter) ? 'all' : categoryFilter;

  const unresolved = useMemo(
    () =>
      mistakes.filter((m) => {
        if (m.resolved) return false;
        if (effectiveFilter !== 'all' && m.category !== effectiveFilter) return false;
        return true;
      }),
    [mistakes, effectiveFilter],
  );

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const current =
    checked !== 'idle' && lockedMistake
      ? lockedMistake
      : unresolved[idx % Math.max(1, unresolved.length)];
  const expectedUp = (current?.correctAnswer ?? '').trim().toUpperCase();
  const prevUserUp = (current?.userAnswer ?? '').trim().toUpperCase();
  const quickChoices =
    expectedUp === 'TRUE' || expectedUp === 'FALSE'
      ? TFNG_OPTS
      : expectedUp === 'YES' || expectedUp === 'NO'
        ? YNNG_OPTS
        : expectedUp === 'NOT GIVEN'
          ? prevUserUp === 'YES' || prevUserUp === 'NO'
            ? YNNG_OPTS
            : TFNG_OPTS
          : null;

  const handleCheck = (candidate?: string) => {
    if (!current) return;
    const val = (candidate ?? answerInput).trim();
    if (!val) return;
    const ok = matchesExpected(val, current.correctAnswer, current.category);
    setLockedMistake(current);
    setChecked(ok ? 'correct' : 'wrong');
    setShowEvidence(true);
    if (ok) {
      markMistakeResolved(current.id, true);
      onMistakesUpdated();
    }
  };

  const handleNext = () => {
    const wasCorrect = checked === 'correct';
    setLockedMistake(null);
    setAnswerInput('');
    setChecked('idle');
    setShowEvidence(false);
    if (categoryFilter !== 'all' && !categories.includes(categoryFilter)) {
      setCategoryFilter('all');
      setIdx(0);
      return;
    }
    if (wasCorrect) {
      // Current item was already removed from `unresolved` during handleCheck; clamp idx cleanly
      setIdx((prev) => (unresolved.length <= 1 ? 0 : prev % unresolved.length));
    } else {
      setIdx((prev) => (unresolved.length <= 1 ? 0 : (prev + 1) % unresolved.length));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Работа над ошибками"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-[12px] border border-[#1F1B16]/16 bg-[#FDFBF7] text-[#1F1B16] shadow-2xl dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE] overflow-hidden"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 bg-[#F2EDE3] dark:bg-[#191815] px-5 py-3.5">
          <div>
            <p className="font-mono-tabular text-[11px] text-[#8F1D22] dark:text-[#DF6C70]">
              Повтор ошибок
            </p>
            <h2 className="font-editorial text-xl font-normal">{title || 'Работа над ошибками'}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#1F1B16]/14 text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B] dark:hover:bg-[#262421] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 font-reading">
          {(categories.length > 1 || effectiveFilter !== 'all') && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setIdx(0);
                  setLockedMistake(null);
                  setChecked('idle');
                  setAnswerInput('');
                }}
                className={`rounded-[6px] px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  effectiveFilter === 'all'
                    ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                    : 'border border-[#1F1B16]/14 text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B] dark:hover:bg-[#262421]'
                }`}
              >
                Все ({mistakes.filter((m) => !m.resolved).length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setIdx(0);
                    setLockedMistake(null);
                    setChecked('idle');
                    setAnswerInput('');
                  }}
                  className={`rounded-[6px] px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                    effectiveFilter === cat
                      ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                      : 'border border-[#1F1B16]/14 text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B] dark:hover:bg-[#262421]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {!current ? (
            <div className="py-10 text-center space-y-3">
              <Sparkles className="h-8 w-8 mx-auto text-[#1F7A4A] dark:text-[#4CC38A]" />
              <h3 className="font-editorial text-xl">Все ошибки в этой выборке отработаны!</h3>
              <p className="text-sm text-[#584F45] dark:text-[#ADA69B]">
                Отличная работа — после новых тестов ошибки снова автоматически соберутся здесь.
              </p>
              <AppButton variant="primary" size="sm" onClick={onClose}>
                Готово
              </AppButton>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-[#6C6357] dark:text-[#90897E]">
                <span className="text-[#8F1D22] dark:text-[#DF6C70] font-medium">
                  {current.module === 'reading' ? 'Reading' : 'Listening'} · Q{current.questionNumber} · {current.category}
                </span>
                <span>
                  Осталось: {unresolved.length}
                </span>
              </div>

              <div className="rounded-[10px] border border-[#1F1B16]/12 bg-[#F2EDE3] dark:border-[#EFE9DE]/12 dark:bg-[#191815] p-4 space-y-2">
                <p className="text-xs text-[#6C6357] dark:text-[#90897E]">{current.sourceLabel}</p>
                {current.prompt ? (
                  <p className="text-[15.5px] leading-relaxed text-[#1F1B16] dark:text-[#EFE9DE]">
                    {current.prompt}
                  </p>
                ) : (
                  <p className="text-sm text-[#584F45] dark:text-[#ADA69B]">
                    Вспомните верный ответ для вопроса Q{current.questionNumber} ({current.category}).
                  </p>
                )}
                <p className="text-xs text-[#6C6357] dark:text-[#90897E]">
                  {current.flagged && !current.userAnswer ? (
                    <span className="font-medium text-amber-700 dark:text-amber-300">
                      Оставлено пустым и отмечено флажком
                    </span>
                  ) : (
                    <>
                      В прошлый раз вы ответили:{' '}
                      <span className="font-mono-tabular line-through text-[#8F1D22] dark:text-[#DF6C70]">
                        {current.userAnswer}
                      </span>
                    </>
                  )}
                </p>
              </div>

              {quickChoices ? (
                <div className="flex flex-wrap gap-2">
                  {quickChoices.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={checked !== 'idle'}
                      onClick={() => {
                        setAnswerInput(opt);
                        handleCheck(opt);
                      }}
                      className={`rounded-[8px] border px-4 py-2 text-xs font-mono-tabular font-medium cursor-pointer transition-colors disabled:opacity-70 ${
                        answerInput === opt
                          ? 'border-[#1F1B16] bg-[#1F1B16] text-[#FDFBF7] dark:border-[#EFE9DE] dark:bg-[#EFE9DE] dark:text-[#161513]'
                          : 'border-[#1F1B16]/16 bg-[#FDFBF7] text-[#1F1B16] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:bg-[#1C1A18] dark:text-[#EFE9DE] dark:hover:bg-[#262421]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCheck();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={answerInput}
                    disabled={checked !== 'idle'}
                    onChange={(e) => setAnswerInput(e.target.value)}
                    placeholder="Введите правильный ответ (слово или букву)…"
                    autoFocus
                    className="flex-1 rounded-[8px] border border-[#1F1B16]/18 bg-[#FDFBF7] px-3.5 py-2 text-sm text-[#1F1B16] focus:border-[#8F1D22] focus:outline-none dark:border-[#EFE9DE]/18 dark:bg-[#141311] dark:text-[#EFE9DE] dark:focus:border-[#DF6C70]"
                  />
                  {checked === 'idle' && (
                    <AppButton type="submit" variant="primary" size="md" disabled={!answerInput.trim()}>
                      Проверить
                    </AppButton>
                  )}
                </form>
              )}

              {checked !== 'idle' && (
                <div
                  className={`rounded-[8px] border p-4 space-y-2 text-sm ${
                    checked === 'correct'
                      ? 'border-[#1F7A4A]/35 bg-[#1F7A4A]/10 text-[#1F7A4A] dark:border-[#4CC38A]/35 dark:bg-[#4CC38A]/12 dark:text-[#4CC38A]'
                      : 'border-[#A62626]/35 bg-[#A62626]/10 text-[#A62626] dark:border-[#E56A6F]/35 dark:bg-[#E56A6F]/12 dark:text-[#E56A6F]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium">
                    {checked === 'correct' ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Верно! Ошибка отмечена как отработанная.</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 shrink-0" />
                        <span>
                          Правильный ответ:{' '}
                          <strong className="font-mono-tabular underline">{current.correctAnswer}</strong>
                        </span>
                      </>
                    )}
                  </div>
                  {showEvidence && (current.evidenceParagraph || current.evidenceSnippet) && (
                    <p className="text-xs text-[#1F1B16] dark:text-[#EFE9DE] leading-relaxed">
                      {current.evidenceParagraph ? <strong>{current.evidenceParagraph}: </strong> : null}
                      {current.evidenceSnippet ? `«${current.evidenceSnippet}»` : null}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10">
                <button
                  type="button"
                  onClick={() => {
                    setChecked('wrong');
                    setShowEvidence(true);
                  }}
                  disabled={checked !== 'idle'}
                  className="text-xs text-[#6C6357] hover:text-[#1F1B16] dark:text-[#90897E] dark:hover:text-[#EFE9DE] disabled:opacity-40 cursor-pointer"
                >
                  Показать ответ
                </button>

                <div className="flex items-center gap-2">
                  {checked === 'wrong' && (
                    <AppButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setAnswerInput('');
                        setChecked('idle');
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Ещё раз</span>
                    </AppButton>
                  )}
                  <AppButton variant="primary" size="sm" onClick={handleNext}>
                    {checked === 'idle' ? 'Пропустить' : 'Следующая ошибка →'}
                  </AppButton>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
