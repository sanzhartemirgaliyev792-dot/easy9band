import { useEffect, useRef, useState } from 'react';
import { Clock, Loader2, Maximize2, X } from 'lucide-react';
import { WRITING_VARIANTS } from './variants';
import { markVariantSeen, pickVariant } from '../../lib/variantPicker';
import { EvaluationPanel } from '../../components/EvaluationPanel';
import type { EvaluationResult, TaskType } from '../../types/ielts';
import type { WritingVariant } from './types';

const SCOPE = 'mock-writing';
const STORAGE_KEY = 'mock_writing_attempt';
const MIN_WORDS: Record<TaskType, number> = { task1: 150, task2: 250 };

type Essays = Record<TaskType, string>;
type Results = Record<TaskType, EvaluationResult | null>;
type Errors = Record<TaskType, string | null>;

interface Saved {
  variantId: string;
  endsAt: number | null;
  essays: Essays;
  submitted: boolean;
  results: Results;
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

function loadSaved(variantId: string): Saved {
  const s = readRawSaved();
  if (s && s.variantId === variantId) return s;
  return {
    variantId,
    endsAt: null,
    essays: { task1: '', task2: '' },
    submitted: false,
    results: { task1: null, task2: null },
  };
}

function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

const fmtTime = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

/** Writing Overall по правилам IELTS: Task 1 = 1/3, Task 2 = 2/3, округление до 0.5 */
function writingOverall(task1: number, task2: number): number {
  const weighted = (task1 + 2 * task2) / 3;
  return Math.round(weighted * 2) / 2;
}

const fmtBand = (b: number) => (Number.isInteger(b) ? `${b}.0` : b.toFixed(1));

export function MockWriting({ onExit }: { onExit: () => void }) {
  const [variant, setVariant] = useState<WritingVariant>(() => {
    const saved = readRawSaved();
    if (saved && (saved.endsAt !== null || saved.submitted)) {
      return WRITING_VARIANTS.find((v) => v.id === saved.variantId) ?? pickVariant(SCOPE, WRITING_VARIANTS);
    }
    return pickVariant(SCOPE, WRITING_VARIANTS);
  });
  const [run, setRun] = useState(0);

  return (
    <MockWritingRun
      key={`${variant.id}-${run}`}
      variant={variant}
      onExit={onExit}
      onRestart={() => {
        setVariant((prev) => pickVariant(SCOPE, WRITING_VARIANTS, prev.id));
        setRun((r) => r + 1);
      }}
    />
  );
}

function MockWritingRun({
  variant,
  onExit,
  onRestart,
}: {
  variant: WritingVariant;
  onExit: () => void;
  onRestart: () => void;
}) {
  const DURATION_SEC = variant.durationMinutes * 60;
  const [saved] = useState<Saved>(() => loadSaved(variant.id));
  const [endsAt, setEndsAt] = useState<number | null>(saved.endsAt);
  const [essays, setEssays] = useState<Essays>(saved.essays);
  const [submitted, setSubmitted] = useState(saved.submitted);
  const [results, setResults] = useState<Results>(saved.results);
  const [errors, setErrors] = useState<Errors>({ task1: null, task2: null });
  const [evaluating, setEvaluating] = useState<Record<TaskType, boolean>>({ task1: false, task2: false });
  const [activeTask, setActiveTask] = useState<TaskType>('task1');
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string } | null>(null);
  const [now, setNow] = useState(Date.now());

  const essaysRef = useRef(essays);
  essaysRef.current = essays;
  const submittedRef = useRef(submitted);
  submittedRef.current = submitted;

  useEffect(() => {
    if (!endsAt && !submitted) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ variantId: variant.id, endsAt, essays, submitted, results }));
    } catch {
      // ignore
    }
  }, [variant.id, endsAt, essays, submitted, results]);

  // как только работа сдана, вариант считается пройденным
  useEffect(() => {
    if (submitted) markVariantSeen(SCOPE, variant.id);
  }, [submitted, variant.id]);

  useEffect(() => {
    if (!endsAt || submitted) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [endsAt, submitted]);

  const evaluate = async (task: TaskType) => {
    const text = essaysRef.current[task];
    const words = countWords(text);
    if (words < 10) {
      setErrors((p) => ({ ...p, [task]: 'Эссе слишком короткое для проверки (меньше 10 слов).' }));
      return;
    }
    const cfg = task === 'task1' ? variant.task1 : variant.task2;
    setEvaluating((p) => ({ ...p, [task]: true }));
    setErrors((p) => ({ ...p, [task]: null }));
    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType: task,
          topicPrompt: cfg.prompt,
          tableDataText: cfg.dataText ?? '',
          essayText: text,
          wordCount: words,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload) throw new Error(payload?.error || `Ошибка сервера (${response.status})`);
      setResults((p) => ({ ...p, [task]: payload as EvaluationResult }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Неизвестная ошибка при проверке эссе.';
      setErrors((p) => ({ ...p, [task]: message }));
    } finally {
      setEvaluating((p) => ({ ...p, [task]: false }));
    }
  };

  const finishTest = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitted(true);
    // два отдельных запроса, чтобы не упереться в таймаут Vercel
    void evaluate('task1');
    void evaluate('task2');
  };

  // автосдача по окончании времени
  useEffect(() => {
    if (endsAt && !submitted && now >= endsAt) finishTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, endsAt, submitted]);

  // если страницу обновили после сдачи, а результата нет — повторяем проверку
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !saved.submitted) return;
    resumed.current = true;
    (['task1', 'task2'] as const).forEach((t) => {
      if (!saved.results[t]) void evaluate(t);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const secondsLeft = endsAt ? Math.max(0, Math.floor((endsAt - now) / 1000)) : DURATION_SEC;
  const words1 = countWords(essays.task1);
  const words2 = countWords(essays.task2);

  const start = () => {
    const t = Date.now();
    setNow(t);
    setEndsAt(t + DURATION_SEC * 1000);
  };

  const handleSubmit = () => {
    setConfirmingSubmit(true);
  };

  const restart = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    onRestart();
  };

  const shell = 'min-h-screen bg-white text-black dark:bg-[#09090B] dark:text-[#F4F4F5]';
  const card = 'rounded-2xl border border-neutral-200 dark:border-white/[0.08] bg-white dark:bg-[#111114]';

  /* ---------- Стартовый экран ---------- */
  if (!endsAt && !submitted) {
    return (
      <div className={`${shell} flex items-center justify-center p-6`}>
        <div className={`${card} max-w-lg w-full p-8 space-y-5`}>
          <h1 className="font-display text-2xl font-semibold">IELTS Academic Writing — Mock Test</h1>
          <ul className="space-y-1.5 text-sm text-neutral-700 dark:text-zinc-400">
            <li>• Случайный экзаменационный вариант: Task 1 (минимум 150 слов) и Task 2 (минимум 250 слов)</li>
            <li>• {variant.durationMinutes} минут на оба задания без паузы и подсказок (рекомендуем: 20 мин на Task 1 и 40 мин на Task 2)</li>
            <li>• Текст сохраняется автоматически, при перезагрузке страницы таймер не сбрасывается</li>
            <li>• По окончании времени работа сдаётся автоматически и проверяется по официальным критериям IELTS</li>
          </ul>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={start}
              className="flex-1 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
            >
              Начать тест
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-xl border border-neutral-300 dark:border-white/[0.1] px-5 py-3 text-sm cursor-pointer"
            >
              Назад
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Результаты ---------- */
  if (submitted) {
    const anyLoading = evaluating.task1 || evaluating.task2;
    return (
      <div className={`${shell} p-4 sm:p-8`}>
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-xl font-semibold">{variant.title}: результаты</h1>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={restart}
                className="rounded-lg border border-neutral-300 dark:border-white/[0.1] px-4 py-2 text-sm cursor-pointer"
              >
                Пройти заново
              </button>
              <button
                type="button"
                onClick={onExit}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
              >
                В меню
              </button>
            </div>
          </div>

          {anyLoading && (
            <p className="inline-flex items-center gap-2 text-sm text-neutral-600 dark:text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Проверяем работу, это может занять до минуты…
            </p>
          )}

          {(['task1', 'task2'] as const).some((t) => !results[t] && !evaluating[t]) && (
            <div className="flex flex-wrap gap-2">
              {(['task1', 'task2'] as const).map(
                (t) =>
                  !results[t] &&
                  !evaluating[t] && (
                    <button
                      key={t}
                      type="button"
                      onClick={() => void evaluate(t)}
                      className="rounded-lg border border-neutral-300 dark:border-white/[0.1] px-3 py-1.5 text-xs cursor-pointer"
                    >
                      Повторить проверку {t === 'task1' ? 'Task 1' : 'Task 2'}
                    </button>
                  ),
              )}
            </div>
          )}

          {(() => {
            const b1 = results.task1?.overallBand;
            const b2 = results.task2?.overallBand;
            const both = typeof b1 === 'number' && typeof b2 === 'number';
            return (
              <div className={`${card} p-6 sm:p-8 text-center space-y-3`}>
                <p className="text-sm font-medium text-neutral-600 dark:text-zinc-400">Writing Overall</p>
                {both ? (
                  <>
                    <p className="font-display text-6xl font-semibold text-blue-600 dark:text-blue-400">
                      {fmtBand(writingOverall(b1, b2))}
                    </p>
                    <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm">
                      <span>
                        Task 1: <span className="font-semibold">{fmtBand(b1)}</span>
                        <span className="text-neutral-500"> · 1/3 балла</span>
                      </span>
                      <span>
                        Task 2: <span className="font-semibold">{fmtBand(b2)}</span>
                        <span className="text-neutral-500"> · 2/3 балла</span>
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 dark:text-zinc-500">
                      Как на экзамене: Task 2 весит вдвое больше Task 1. Подробный разбор каждого эссе ниже.
                    </p>
                  </>
                ) : anyLoading ? (
                  <p className="text-sm text-neutral-600 dark:text-zinc-400">Считаем итоговый балл…</p>
                ) : (
                  <p className="text-sm text-neutral-600 dark:text-zinc-400">
                    Overall появится, когда проверены оба задания. Если одно не проверилось, нажмите «Повторить проверку».
                  </p>
                )}
              </div>
            );
          })()}

          <EvaluationPanel
            taskType={activeTask}
            wordCount={activeTask === 'task1' ? words1 : words2}
            isLoading={evaluating[activeTask]}
            error={errors[activeTask]}
            result={results[activeTask]}
            resultsByTask={results}
            onSelectTask={setActiveTask}
          />
        </div>
      </div>
    );
  }

  /* ---------- Сам тест ---------- */
  const cfg = activeTask === 'task1' ? variant.task1 : variant.task2;
  const words = activeTask === 'task1' ? words1 : words2;
  const min = MIN_WORDS[activeTask];
  const timerLow = secondsLeft <= 300;

  return (
    <div className={`${shell} flex h-screen flex-col`}>
      <header className="flex items-center justify-between gap-3 border-b border-neutral-200 dark:border-white/[0.07] px-4 py-3">
        <div className="w-16" aria-hidden="true" />

        <div
          className={`inline-flex items-center gap-2 font-mono-tabular text-lg font-semibold ${
            timerLow ? 'text-red-600 dark:text-red-400' : ''
          }`}
        >
          <Clock className="h-4 w-4" />
          {fmtTime(secondsLeft)}
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
        >
          Сдать работу
        </button>
      </header>

      <div className="grid grid-cols-2 gap-3 border-b border-neutral-200 dark:border-white/[0.07] px-4 py-3">
        {(['task1', 'task2'] as const).map((t) => {
          const active = t === activeTask;
          const count = t === 'task1' ? words1 : words2;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTask(t)}
              className={`flex w-full items-center justify-center gap-3 rounded-xl border px-4 py-3.5 text-base font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                  : 'border-neutral-300 bg-neutral-100 text-neutral-800 hover:bg-neutral-200 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.09]'
              }`}
            >
              <span>{t === 'task1' ? 'Task 1' : 'Task 2'}</span>
              <span
                className={`font-mono-tabular text-xs font-medium ${
                  active ? 'text-white/80' : 'text-neutral-500 dark:text-zinc-400'
                }`}
              >
                {count} слов
              </span>
            </button>
          );
        })}
      </div>

      <main className="grid flex-1 min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden">
        <section className="p-5 sm:p-8 space-y-4 lg:overflow-y-auto lg:border-r border-neutral-200 dark:border-white/[0.07]">
          <h2 className="font-display text-lg font-semibold">
            {activeTask === 'task1' ? 'Writing Task 1' : 'Writing Task 2'}
          </h2>
          <p className="whitespace-pre-line text-[15px] leading-[1.7]">{cfg.prompt}</p>
          {cfg.imageSrc && (
            <div className="relative group w-full max-w-2xl">
              <button
                type="button"
                onClick={() => setZoomedImage({ src: cfg.imageSrc!, alt: cfg.imageAlt ?? '' })}
                aria-label="Увеличить изображение задания"
                className="block w-full overflow-hidden rounded-xl border border-neutral-200 bg-white p-1.5 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <img src={cfg.imageSrc} alt={cfg.imageAlt ?? ''} className="w-full h-auto rounded-lg" />
              </button>
              <button
                type="button"
                onClick={() => setZoomedImage({ src: cfg.imageSrc!, alt: cfg.imageAlt ?? '' })}
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-950 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Открыть график / схему крупнее</span>
              </button>
            </div>
          )}
          <p className="text-sm text-neutral-600 dark:text-zinc-400">
            {activeTask === 'task1'
              ? 'Write at least 150 words.'
              : 'Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.'}
          </p>
        </section>

        <section className="flex flex-col p-5 sm:p-8 lg:overflow-hidden">
          <textarea
            value={essays[activeTask]}
            onChange={(e) => setEssays((p) => ({ ...p, [activeTask]: e.target.value }))}
            spellCheck={false}
            placeholder="Пишите ответ здесь…"
            className="min-h-[320px] flex-1 w-full resize-none rounded-xl border border-neutral-300 bg-white p-4 text-[15px] leading-[1.75] placeholder:text-neutral-400 dark:border-white/[0.1] dark:bg-[#111114] dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <p className="mt-2 text-xs text-neutral-600 dark:text-zinc-400 font-mono-tabular">
            {words} / {min}+ слов
          </p>
        </section>
      </main>

      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-auto rounded-2xl bg-white p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              aria-label="Закрыть просмотр"
              className="absolute right-3 top-3 rounded-lg border border-neutral-300 bg-white/90 p-1.5 text-neutral-800 hover:bg-neutral-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={zoomedImage.src} alt={zoomedImage.alt} className="mx-auto max-h-[82vh] w-auto object-contain" />
          </div>
        </div>
      )}

      {confirmingSubmit && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className={`${card} max-w-sm w-full p-6 space-y-4 shadow-xl`}>
            <h2 className="font-display text-lg font-semibold">Сдать работу?</h2>
            <p className="text-sm text-neutral-700 dark:text-zinc-400">
              Вернуться к редактированию текста после отправки на проверку будет нельзя.
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmingSubmit(false)}
                className="rounded-lg border border-neutral-300 dark:border-white/[0.1] px-4 py-2 text-sm cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingSubmit(false);
                  finishTest();
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
              >
                Сдать и проверить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
