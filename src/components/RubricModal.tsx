import { useEffect } from 'react';
import { X } from 'lucide-react';

interface RubricModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BAND_GUIDE = [
  {
    band: '8.5 – 9.0',
    cefr: 'C2',
    summary:
      'Исчерпывающий, глубоко аргументированный ответ, безупречная связность без механических шаблонов, точные академические коллокации и естественное разнообразие сложных грамматических конструкций практически без ошибок.',
  },
  {
    band: '7.5 – 8.0',
    cefr: 'C1',
    summary:
      'Полноценное раскрытие всех частей задания, логичная прогрессия идей, широкий словарный запас с редкими неточностями в стиле, уверенное владение сложными предложениями с редкими мелкими опечатками.',
  },
  {
    band: '6.5 – 7.0',
    cefr: 'B2–C1',
    summary:
      'Ясная позиция и уместные примеры, понятная структура абзацев, достаточная лексика для рассуждения на абстрактные темы, но встречаются ошибки в артиклях, предлогах, согласовании или предсказуемые связки.',
  },
  {
    band: '5.5 – 6.0',
    cefr: 'B2',
    summary:
      'Задание выполнено частично или неравномерно; идеи иногда повторяются; лексика базовая; заметные грамматические ошибки в сложных конструкциях, однако общий смысл остается понятным.',
  },
];

export function RubricModal({ isOpen, onClose }: RubricModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rubric-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-950 dark:border-white/[0.12] dark:bg-[#111114] dark:text-zinc-100 p-6 sm:p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/[0.1]">
          <div>
            <h2 id="rubric-modal-title" className="font-display text-xl font-semibold text-slate-950 dark:text-white">
              Официальная шкала оценивания IELTS Writing
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-200">
              Итоговый балл — среднее арифметическое 4 критериев, округлённое до 0.5 (.25 → .5, .75 → целое вверх)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть шкалу"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-zinc-200 dark:hover:bg-white/[0.08] dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-200 dark:divide-white/[0.1]">
          {BAND_GUIDE.map((item) => (
            <div key={item.band} className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-start gap-3">
              <div className="sm:w-32 shrink-0">
                <div className="font-mono-tabular text-base font-semibold text-slate-950 dark:text-white">
                  {item.band}
                </div>
                <div className="text-sm text-slate-600 dark:text-zinc-300">CEFR {item.cefr}</div>
              </div>
              <p className="text-base leading-relaxed text-slate-800 dark:text-zinc-200">{item.summary}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-white/[0.1] grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600 dark:text-zinc-200">
          <div>
            <span className="font-semibold text-slate-950 dark:text-white">Task 1 (минимум 150 слов):</span> обзор
            ключевых трендов (Overview), точные сравнения данных без домысливания причин.
          </div>
          <div>
            <span className="font-semibold text-slate-950 dark:text-white">Task 2 (минимум 250 слов):</span> чёткая
            позиция на протяжении всего эссе, развёрнутые аргументы и релевантные примеры.
          </div>
        </div>
      </div>
    </div>
  );
}
