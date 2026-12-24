import { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { getOrCreateClientId } from '../lib/evaluateClient';

interface FeedbackFormProps {
  context: string;
  contrastMode?: 'black-on-white' | 'white-on-black';
}

export function FeedbackForm({ context, contrastMode }: FeedbackFormProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isForcedDark = contrastMode === 'white-on-black';
  const isForcedLight = contrastMode === 'black-on-white';

  const cardClass = isForcedDark
    ? 'border-[#ECEEEF]/10 bg-[#1D1F23] text-[#ECEEEF]'
    : isForcedLight
      ? 'border-[#17181B]/12 bg-white text-[#17181B]'
      : 'border-[#17181B]/10 bg-white text-[#17181B] dark:border-[#ECEEEF]/[0.07] dark:bg-[#1D1F23] dark:text-[#ECEEEF]';

  const mutedTextClass = isForcedDark
    ? 'text-[#989CA6]'
    : isForcedLight
      ? 'text-[#5C606A]'
      : 'text-[#5C606A] dark:text-[#989CA6]';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) {
      setError('Поставьте оценку от 1 до 5.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-Id': getOrCreateClientId(),
        },
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
          context,
        }),
      });

      const payload = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || `Не удалось отправить отзыв (${response.status})`);
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить отзыв.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <section
        aria-live="polite"
        className={`no-print studio-panel rounded-[4px] border p-6 ${cardClass}`}
      >
        <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Спасибо! Ваш отзыв сохранён и поможет улучшить тренажёр.</span>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Обратная связь по тесту"
      className={`no-print studio-panel rounded-[4px] border p-6 sm:p-8 ${cardClass}`}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <div className="space-y-1">
          <h3 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.14em]">
            Обратная связь
          </h3>
          <p className={`text-xs ${mutedTextClass}`}>
            Оценка от 1 до 5 и короткий комментарий, если что-то сработало не так.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Оценка полезности от 1 до 5">
          {[1, 2, 3, 4, 5].map((value) => {
            const active = rating === value;
            const btnStyle = active
              ? isForcedLight
                ? 'border-[#17181B] bg-[#17181B] text-[#F2F3F5]'
                : 'border-[#ECEEEF] bg-[#ECEEEF] text-[#141518]'
              : isForcedDark
                ? 'border-[#ECEEEF]/14 bg-transparent text-[#D5D8DE] hover:border-[#ECEEEF]/45'
                : isForcedLight
                  ? 'border-[#17181B]/18 bg-transparent text-[#17181B] hover:border-[#17181B]'
                  : 'border-[#17181B]/18 bg-transparent text-[#17181B] hover:border-[#17181B] dark:border-[#ECEEEF]/14 dark:text-[#D5D8DE] dark:hover:border-[#ECEEEF]/45';
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setRating(value);
                  if (error) setError(null);
                }}
                className={`min-h-[38px] min-w-[44px] rounded-[3px] border px-3 py-1.5 font-mono-tabular text-sm font-semibold transition-colors cursor-pointer ${btnStyle}`}
              >
                {value}
              </button>
            );
          })}
          <span className={`text-xs ml-1 ${mutedTextClass}`}>
            {rating === 1 && 'Совсем не полезно'}
            {rating === 2 && 'Слабо помогло'}
            {rating === 3 && 'Нормально'}
            {rating === 4 && 'Полезно'}
            {rating === 5 && 'Очень полезно'}
          </span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`feedback-comment-${context}`}
            className={`block font-display text-[10px] font-semibold uppercase tracking-[0.18em] ${mutedTextClass}`}
          >
            Комментарий
          </label>
          <textarea
            id={`feedback-comment-${context}`}
            rows={2}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Например: сложный вопрос, не открылся график или зависла проверка…"
            className={`studio-underline-input w-full py-2.5 text-sm leading-relaxed placeholder:text-[#828691] dark:placeholder:text-[#656973] ${
              isForcedDark ? 'text-[#ECEEEF]' : isForcedLight ? 'text-[#17181B]' : 'text-[#17181B] dark:text-[#ECEEEF]'
            }`}
          />
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-500 dark:text-rose-400" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="studio-btn-shadow apple-press font-display inline-flex min-h-[42px] items-center gap-2.5 rounded-[3px] border border-[#17181B] bg-[#17181B] px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F2F3F5] hover:bg-[#2C2F36] dark:border-[#ECEEEF]/16 dark:bg-[#22242A] dark:text-[#ECEEEF] dark:hover:bg-[#ECEEEF] dark:hover:text-[#141518] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <span>Отправить отзыв</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
