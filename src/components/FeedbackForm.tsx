import { useState } from 'react';
import { CheckCircle2, Loader2, MessageSquarePlus, Send } from 'lucide-react';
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
    ? 'border-white/[0.1] bg-[#111114] text-zinc-100'
    : isForcedLight
      ? 'border-slate-200 bg-white text-slate-900'
      : 'border-neutral-200 bg-white text-neutral-950 dark:border-white/[0.08] dark:bg-[#111114] dark:text-zinc-100';

  const mutedTextClass = isForcedDark
    ? 'text-zinc-300'
    : isForcedLight
      ? 'text-slate-600'
      : 'text-neutral-600 dark:text-zinc-300';

  const inputClass = isForcedDark
    ? 'border-white/[0.14] bg-[#09090B] text-zinc-100 placeholder:text-zinc-500'
    : isForcedLight
      ? 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400'
      : 'border-neutral-300 bg-white text-neutral-950 placeholder:text-neutral-400 dark:border-white/[0.12] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500';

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
        className={`no-print rounded-2xl border p-5 sm:p-6 ${cardClass}`}
      >
        <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Спасибо! Ваш отзыв сохранён и поможет улучшить тренажёр.</span>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Обратная связь по тесту"
      className={`no-print rounded-2xl border p-5 sm:p-6 ${cardClass}`}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="flex items-start gap-2.5">
          <MessageSquarePlus className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h3 className="text-sm sm:text-base font-semibold">
              Оцените, насколько полезен был тест
            </h3>
            <p className={`text-xs ${mutedTextClass}`}>
              Оценка от 1 до 5 и короткий комментарий, если что-то сработало не так.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Оценка полезности от 1 до 5">
          {[1, 2, 3, 4, 5].map((value) => {
            const active = rating === value;
            const btnStyle = active
              ? 'border-blue-600 bg-blue-600 text-white'
              : isForcedDark
                ? 'border-white/[0.14] bg-white/[0.04] text-zinc-200 hover:bg-white/[0.1]'
                : isForcedLight
                  ? 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  : 'border-neutral-300 bg-neutral-50 text-neutral-800 hover:bg-neutral-100 dark:border-white/[0.14] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.1]';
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
                className={`min-h-[38px] min-w-[44px] rounded-xl border px-3 py-1.5 font-mono-tabular text-sm font-semibold transition-colors cursor-pointer ${btnStyle}`}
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
          <label htmlFor={`feedback-comment-${context}`} className={`block text-xs font-medium ${mutedTextClass}`}>
            Что было непонятно или не работало
          </label>
          <textarea
            id={`feedback-comment-${context}`}
            rows={2}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Например: сложный вопрос, не открылся график или зависла проверка…"
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${inputClass}`}
          />
        </div>

        {error && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>{submitting ? 'Отправляем…' : 'Отправить отзыв'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
