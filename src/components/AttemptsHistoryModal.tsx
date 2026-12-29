import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatBandValue,
  getMistakesForAttempt,
  type AttemptRecord,
  type MistakeRecord,
  type ProgressModule,
} from '../lib/progress';
import { AppButton } from './ui/DesignSystem';

interface AttemptsHistoryModalProps {
  isOpen: boolean;
  history: AttemptRecord[];
  mistakes: MistakeRecord[];
  onClose: () => void;
  onDrillMistakes: (items: MistakeRecord[], title: string) => void;
  onClearHistory: () => void;
}

const MODULE_LABELS: Record<ProgressModule, string> = {
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
};

function formatAttemptDate(ts: number): string {
  const diffDays = Math.floor((Date.now() - ts) / 86_400_000);
  if (diffDays <= 0) return 'Сегодня';
  if (diffDays === 1) return 'Вчера';
  if (diffDays < 7) return `${diffDays} дн. назад`;
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

function pluralizeMistakes(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} ошибка`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} ошибки`;
  return `${n} ошибок`;
}

export function AttemptsHistoryModal({
  isOpen,
  history,
  mistakes,
  onClose,
  onDrillMistakes,
  onClearHistory,
}: AttemptsHistoryModalProps) {
  const [moduleFilter, setModuleFilter] = useState<'all' | ProgressModule>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const presentModules = useMemo(
    () => Array.from(new Set(history.map((h) => h.module))),
    [history],
  );

  const filtered = useMemo(
    () =>
      moduleFilter === 'all'
        ? history
        : history.filter((item) => item.module === moduleFilter),
    [history, moduleFilter],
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="История попыток"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[12px] border border-[#1F1B16]/16 bg-[#FDFBF7] text-[#1F1B16] shadow-2xl dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 bg-[#F2EDE3] dark:bg-[#191815] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Clock className="h-4 w-4 text-[#8F1D22] dark:text-[#DF6C70] shrink-0" strokeWidth={1.6} />
            <div className="min-w-0">
              <h2 className="font-editorial text-xl font-normal leading-tight">
                Прошлые попытки
              </h2>
              <p className="text-xs text-[#6C6357] dark:text-[#90897E]">
                Всего сохранено: {history.length} · нажмите на тест, чтобы посмотреть его ошибки
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#1F1B16]/14 text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B] dark:hover:bg-[#262421] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Module Filter Pills */}
        {presentModules.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 px-5 py-3 bg-[#FDFBF7] dark:bg-[#1C1A18]">
            <button
              type="button"
              onClick={() => setModuleFilter('all')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                moduleFilter === 'all'
                  ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                  : 'border border-[#1F1B16]/14 text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B] dark:hover:bg-[#262421]'
              }`}
            >
              Все ({history.length})
            </button>
            {presentModules.map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setModuleFilter(mod)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  moduleFilter === mod
                    ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                    : 'border border-[#1F1B16]/14 text-[#584F45] hover:bg-[#EFE9DF] dark:border-[#EFE9DE]/14 dark:text-[#ADA69B] dark:hover:bg-[#262421]'
                }`}
              >
                {MODULE_LABELS[mod]}
              </button>
            ))}
          </div>
        )}

        {/* Attempts List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6C6357] dark:text-[#90897E]">
              Пока нет сохранённых попыток.
            </div>
          ) : (
            filtered.map((attempt, idx) => {
              const isLatest = moduleFilter === 'all' && idx === 0;
              const isQuestionModule = attempt.module === 'reading' || attempt.module === 'listening';
              const attemptMistakes = isQuestionModule
                ? getMistakesForAttempt(attempt, mistakes)
                : [];
              const unresolvedCount = attemptMistakes.filter((m) => !m.resolved).length;
              const expanded = expandedId === attempt.id;

              const rowInner = (
                <>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[5px] bg-[#F2EDE3] dark:bg-[#262421] px-2 py-0.5 font-mono-tabular text-[11px] font-medium text-[#584F45] dark:text-[#ADA69B]">
                        {MODULE_LABELS[attempt.module]}
                      </span>
                      {isLatest && (
                        <span className="rounded-[5px] bg-[#8F1D22]/12 dark:bg-[#DF6C70]/16 px-2 py-0.5 font-mono-tabular text-[11px] font-medium text-[#8F1D22] dark:text-[#DF6C70]">
                          Последний
                        </span>
                      )}
                      <span className="text-xs text-[#6C6357] dark:text-[#90897E]">
                        {formatAttemptDate(attempt.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#1F1B16] dark:text-[#EFE9DE] truncate">
                      {attempt.label}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="font-mono-tabular text-base font-semibold leading-none text-[#1F1B16] dark:text-[#EFE9DE]">
                        {formatBandValue(attempt.band)}
                      </div>
                      <div className="mt-1 font-mono-tabular text-[11px] text-[#6C6357] dark:text-[#90897E]">
                        {typeof attempt.raw === 'number' && typeof attempt.total === 'number'
                          ? `${attempt.raw}/${attempt.total}`
                          : 'Band'}
                        {isQuestionModule && attemptMistakes.length > 0 && (
                          <span className="ml-1.5 text-[#8F1D22] dark:text-[#DF6C70]">
                            · {pluralizeMistakes(attemptMistakes.length)}
                          </span>
                        )}
                      </div>
                    </div>
                    {isQuestionModule &&
                      (expanded ? (
                        <ChevronUp className="h-4 w-4 text-[#6C6357] dark:text-[#90897E]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#6C6357] dark:text-[#90897E]" />
                      ))}
                  </div>
                </>
              );

              return (
                <div
                  key={attempt.id}
                  className="rounded-[10px] border border-[#1F1B16]/12 bg-white dark:border-[#EFE9DE]/12 dark:bg-[#161513] overflow-hidden"
                >
                  {isQuestionModule ? (
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setExpandedId(expanded ? null : attempt.id)}
                      className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F2EDE3]/50 dark:hover:bg-[#1F1E1B] transition-colors cursor-pointer"
                    >
                      {rowInner}
                    </button>
                  ) : (
                    <div className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3">
                      {rowInner}
                    </div>
                  )}

                  {expanded && isQuestionModule && (
                    <div className="border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 bg-[#FDFBF7] dark:bg-[#191815] px-4 py-3.5 space-y-3">
                      {attemptMistakes.length === 0 ? (
                        <div className="flex items-center gap-2 text-xs text-[#584F45] dark:text-[#ADA69B]">
                          <CheckCircle2 className="h-4 w-4 text-[#1F7A4A] dark:text-[#4CC38A] shrink-0" />
                          <span>
                            {typeof attempt.raw === 'number' &&
                            typeof attempt.total === 'number' &&
                            attempt.raw === attempt.total
                              ? 'В этом тесте без ошибок.'
                              : 'Нет сохранённых ошибок — пустые ответы без флажка не записываются.'}
                          </span>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#584F45] dark:text-[#ADA69B]">
                              Ошибки и флажки в этом тесте ({attemptMistakes.length})
                            </span>
                            {unresolvedCount > 0 && (
                              <button
                                type="button"
                                onClick={() => onDrillMistakes(attemptMistakes, attempt.label)}
                                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#8F1D22] px-2.5 py-1 text-xs font-medium text-[#FDFBF7] hover:bg-[#741519] dark:bg-[#DF6C70] dark:text-[#161513] cursor-pointer"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Повторить ({unresolvedCount})</span>
                              </button>
                            )}
                          </div>

                          <div className="divide-y divide-[#1F1B16]/10 dark:divide-[#EFE9DE]/10">
                            {attemptMistakes.map((m) => (
                              <div key={m.id} className="py-2.5 space-y-1 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className="rounded bg-[#8F1D22]/10 dark:bg-[#DF6C70]/15 px-1.5 py-0.5 font-mono-tabular font-semibold text-[#8F1D22] dark:text-[#DF6C70]">
                                      Q{m.questionNumber}
                                    </span>
                                    <span className="text-[#6C6357] dark:text-[#90897E]">
                                      {m.category}
                                    </span>
                                    {m.flagged && !m.userAnswer && (
                                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                                        <Flag className="h-2.5 w-2.5" />
                                        Флажок
                                      </span>
                                    )}
                                    {m.resolved && (
                                      <span className="inline-flex items-center gap-1 text-[#1F7A4A] dark:text-[#4CC38A]">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Отработано
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 font-mono-tabular">
                                    {m.userAnswer ? (
                                      <span className="line-through text-[#8F1D22] dark:text-[#DF6C70]">
                                        {m.userAnswer}
                                      </span>
                                    ) : (
                                      <span className="text-[#6C6357] dark:text-[#90897E]">
                                        пусто
                                      </span>
                                    )}
                                    <span className="text-[#6C6357]">→</span>
                                    <span className="font-semibold text-[#1F7A4A] dark:text-[#4CC38A]">
                                      {m.correctAnswer}
                                    </span>
                                  </div>
                                </div>
                                {m.prompt && (
                                  <p className="text-[#584F45] dark:text-[#ADA69B] leading-relaxed">
                                    {m.prompt}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Quiet Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 bg-[#F2EDE3]/70 dark:bg-[#191815] px-5 py-3">
          {history.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#8F1D22] dark:text-[#DF6C70] font-medium">
                  Удалить всю историю и ошибки?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClear(false);
                    onClearHistory();
                  }}
                  className="rounded-[6px] bg-[#8F1D22] px-2.5 py-1 font-medium text-white hover:bg-[#741519] cursor-pointer"
                >
                  Да, очистить
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-[6px] border border-[#1F1B16]/16 px-2.5 py-1 text-[#584F45] dark:border-[#EFE9DE]/16 dark:text-[#ADA69B] cursor-pointer"
                >
                  Отмена
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 text-xs text-[#6C6357] hover:text-[#8F1D22] dark:text-[#90897E] dark:hover:text-[#DF6C70] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Очистить историю</span>
              </button>
            )
          ) : (
            <span />
          )}

          <AppButton variant="secondary" size="sm" onClick={onClose}>
            Закрыть
          </AppButton>
        </div>
      </div>
    </div>
  );
}
