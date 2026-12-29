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
    ? 'border-[#EFE9DE]/14 bg-[#1C1A18] text-[#EFE9DE]'
    : isForcedLight
      ? 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#1F1B16]'
      : 'border-[#1F1B16]/14 bg-[#FDFBF7] text-[#1F1B16] dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18] dark:text-[#EFE9DE]';

  const mutedTextClass = isForcedDark
    ? 'text-[#ADA69B]'
    : isForcedLight
      ? 'text-[#584F45]'
      : 'text-[#584F45] dark:text-[#ADA69B]';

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
        className={`no-print studio-panel rounded-[10px] border p-6 ${cardClass}`}
      >
        <div
          className={`flex items-center gap-2.5 text-sm font-medium ${
            isForcedDark
              ? 'text-[#4CC38A]'
              : isForcedLight
                ? 'text-[#1F7A4A]'
                : 'text-[#1F7A4A] dark:text-[#4CC38A]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Спасибо! Ваш отзыв сохранён и поможет улучшить тренажёр.</span>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Обратная связь по тесту"
      className={`no-print studio-panel rounded-[10px] border p-6 sm:p-7 ${cardClass}`}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
        <div className="space-y-1">
          <h3 className="text-base font-medium">Обратная связь</h3>
          <p className={`text-xs ${mutedTextClass}`}>
            Оценка от 1 до 5 и короткий комментарий, если что-то сработало не так.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Оценка полезности от 1 до 5">
          {[1, 2, 3, 4, 5].map((value) => {
            const active = rating === value;
            const btnStyle = active
              ? isForcedLight
                ? 'border-[#8F1D22] bg-[#8F1D22] text-[#FDFBF7]'
                : isForcedDark
                  ? 'border-[#DF6C70] bg-[#DF6C70] text-[#161513]'
                  : 'border-[#8F1D22] bg-[#8F1D22] text-[#FDFBF7] dark:border-[#DF6C70] dark:bg-[#DF6C70] dark:text-[#161513]'
              : isForcedDark
                ? 'border-[#EFE9DE]/16 bg-[#191815] text-[#EFE9DE] hover:border-[#EFE9DE]/35'
                : isForcedLight
                  ? 'border-[#1F1B16]/16 bg-[#F2EDE3] text-[#1F1B16] hover:border-[#1F1B16]/35'
                  : 'border-[#1F1B16]/16 bg-[#F2EDE3] text-[#1F1B16] hover:border-[#1F1B16]/35 dark:border-[#EFE9DE]/16 dark:bg-[#191815] dark:text-[#EFE9DE] dark:hover:border-[#EFE9DE]/35';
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
                className={`h-9 min-w-[42px] rounded-[6px] border px-3 font-mono-tabular text-sm font-medium transition-colors cursor-pointer ${btnStyle}`}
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
            className={`block text-xs font-medium ${mutedTextClass}`}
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
            className={`studio-underline-input w-full py-2 text-sm leading-relaxed placeholder:text-[#6C6357] dark:placeholder:text-[#90897E] ${
              isForcedDark ? 'text-[#EFE9DE]' : isForcedLight ? 'text-[#1F1B16]' : 'text-[#1F1B16] dark:text-[#EFE9DE]'
            }`}
          />
        </div>

        {error && (
          <p
            className={`text-xs font-medium ${
              isForcedDark
                ? 'text-[#DF6C70]'
                : isForcedLight
                  ? 'text-[#8F1D22]'
                  : 'text-[#8F1D22] dark:text-[#DF6C70]'
            }`}
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className={`studio-btn-shadow apple-press inline-flex h-10 items-center gap-2 rounded-[8px] border border-transparent px-4 text-sm font-medium disabled:opacity-50 cursor-pointer ${
              isForcedDark
                ? 'bg-[#EFE9DE] text-[#161513] hover:bg-white'
                : isForcedLight
                  ? 'bg-[#1F1B16] text-[#FDFBF7] hover:bg-[#342D25]'
                  : 'bg-[#1F1B16] text-[#FDFBF7] hover:bg-[#342D25] dark:bg-[#EFE9DE] dark:text-[#161513] dark:hover:bg-white'
            }`}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span>Отправить отзыв</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
