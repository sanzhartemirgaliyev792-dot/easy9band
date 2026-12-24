import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type {
  MockReadingGradeItem,
  MockReadingGradeResult,
  PublicMockReadingVariant,
} from './types';
import { ResultHeroCard, type ResultBreakdownBar } from '../../components/ResultHeroCard';
import { BandConversionTable } from '../../components/BandConversionTable';
import { SchoolSaveStatusBanner } from '../../components/SchoolExamWidgets';
import { SurfaceCard } from '../../components/ui/DesignSystem';
import type { StorageStatus } from '../../lib/schoolClient';

interface ReadingReviewSplitProps {
  variant: PublicMockReadingVariant;
  gradeResult: MockReadingGradeResult;
  previousBand: number | null;
  totalHighlights: number;
  partBars: ResultBreakdownBar[];
  isDark: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  saveError: string | null;
  storageStatus: StorageStatus | null;
  sessionCode: string;
  onRetrySave: () => void;
}

function getParagraphKey(label: string | undefined, idx: number): string {
  return label ? `Абзац ${label}` : `Абзац ${idx + 1}`;
}

export function ReadingReviewSplit({
  variant,
  gradeResult,
  previousBand,
  totalHighlights,
  partBars,
  isDark,
  saveStatus,
  saveError,
  storageStatus,
  sessionCode,
  onRetrySave,
}: ReadingReviewSplitProps) {
  const [selectedPart, setSelectedPart] = useState(0);
  const [filter, setFilter] = useState<'all' | 'wrong'>('all');
  const [activeQ, setActiveQ] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  // Map question number -> prompt text so user sees what the question asked
  const questionTextByN = useMemo(() => {
    const map = new Map<number, string>();
    for (const part of variant.parts) {
      for (const g of part.groups) {
        for (const q of g.questions) {
          map.set(q.n, q.text);
        }
      }
    }
    return map;
  }, [variant]);

  const partItems = useMemo(
    () =>
      gradeResult.perQuestion
        .filter((item) => item.partIndex === selectedPart)
        .filter((item) => (filter === 'wrong' ? !item.correct : true)),
    [gradeResult.perQuestion, selectedPart, filter],
  );

  const allPartItems = useMemo(
    () => gradeResult.perQuestion.filter((item) => item.partIndex === selectedPart),
    [gradeResult.perQuestion, selectedPart],
  );

  const currentPart = variant.parts[selectedPart] ?? variant.parts[0];

  const handleSelectQuestion = (item: MockReadingGradeItem) => {
    setActiveQ(item.n);
    if (item.partIndex !== selectedPart) {
      setSelectedPart(item.partIndex);
    }
    window.setTimeout(() => {
      const target =
        document.getElementById(`review-ev-q-${item.n}`) ??
        (item.evidenceParagraph
          ? document.getElementById(`review-para-${item.partIndex}-${item.evidenceParagraph}`)
          : null);
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Оценка + разбор вопросов */}
      <div className="lg:col-span-5 space-y-5">
        <ResultHeroCard
          title={`Mock Reading · ${variant.title}`}
          badgeText={totalHighlights > 0 ? `Выделений: ${totalHighlights}` : '40 вопросов'}
          band={gradeResult.band}
          previousBand={previousBand}
          secondaryMetricLabel="Верных"
          secondaryMetricValue={`${gradeResult.score} / ${gradeResult.total}`}
          bars={partBars}
          contrastMode={isDark ? 'white-on-black' : 'black-on-white'}
        />

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5C606A] hover:text-[#17181B] dark:text-[#989CA6] dark:hover:text-[#ECEEEF] underline underline-offset-4 cursor-pointer"
          >
            {showTable ? 'Скрыть таблицу перевода баллов' : 'Показать таблицу перевода баллов (из 40)'}
          </button>
        </div>

        {showTable && (
          <BandConversionTable
            type="reading"
            highlightRaw={gradeResult.score}
            contrastMode={isDark ? 'white-on-black' : 'black-on-white'}
          />
        )}

        <SchoolSaveStatusBanner
          status={saveStatus}
          error={saveError}
          storageStatus={storageStatus}
          sessionCode={sessionCode}
          onRetry={onRetrySave}
        />

        {/* Список вопросов по выбранному тексту */}
        <SurfaceCard padded={false} className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] px-4 py-3.5 bg-[#F2F3F5]/80 dark:bg-[#141518]">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[#17181B] dark:text-[#ECEEEF]">
                Разбор · Part {selectedPart + 1}
              </h2>
              <p className="text-xs text-[#5C606A] dark:text-[#989CA6]">
                Нажмите на вопрос, чтобы перейти к предложению в тексте справа
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-[3px] border border-[#17181B]/12 bg-white dark:border-[#ECEEEF]/10 dark:bg-[#1D1F23] p-1 text-xs">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`rounded-[2px] px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  filter === 'all'
                    ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                    : 'text-[#5C606A] hover:text-[#17181B] dark:text-[#989CA6] dark:hover:text-[#ECEEEF]'
                }`}
              >
                Все ({allPartItems.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('wrong')}
                className={`rounded-[2px] px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  filter === 'wrong'
                    ? 'bg-rose-600 text-white dark:bg-rose-400 dark:text-[#141518]'
                    : 'text-[#5C606A] hover:text-[#17181B] dark:text-[#989CA6] dark:hover:text-[#ECEEEF]'
                }`}
              >
                Ошибки ({allPartItems.filter((i) => !i.correct).length})
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#17181B]/8 dark:divide-[#ECEEEF]/[0.06] max-h-[640px] overflow-y-auto">
            {partItems.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-[#5C606A] dark:text-[#989CA6]">
                В этой части нет ошибок — отличный результат!
              </p>
            ) : (
              partItems.map((item) => {
                const isActive = activeQ === item.n;
                const prompt = questionTextByN.get(item.n);
                return (
                  <button
                    key={item.n}
                    type="button"
                    onClick={() => handleSelectQuestion(item)}
                    className={`w-full text-left px-4 py-3.5 space-y-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#17181B]/[0.06] dark:bg-[#ECEEEF]/[0.08]'
                        : 'hover:bg-[#F2F3F5]/70 dark:hover:bg-[#25282E]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 font-mono-tabular text-xs font-semibold ${
                            item.correct
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          Q{item.n}
                        </span>
                        {item.correct ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        )}
                        <span className="text-xs font-medium text-[#5A5751] dark:text-[#A39E93]">
                          {item.correct ? 'Верно' : 'Ошибка'}
                        </span>
                      </div>

                      {item.evidenceParagraph && (
                        <span className="font-mono-tabular text-[11px] text-[#5A5751] dark:text-[#8A8680]">
                          {item.evidenceParagraph}
                        </span>
                      )}
                    </div>

                    {prompt && (
                      <p className="text-xs text-[#5A5751] dark:text-[#A39E93] line-clamp-2 leading-relaxed">
                        {prompt}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-0.5">
                      <span>
                        <span className="text-[#5A5751] dark:text-[#8A8680]">Ваш ответ: </span>
                        <strong
                          className={
                            item.correct
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-600 dark:text-rose-400 line-through'
                          }
                        >
                          {item.userAnswer || '—'}
                        </strong>
                      </span>

                      {!item.correct && (
                        <span>
                          <span className="text-[#5A5751] dark:text-[#8A8680]">Правильно: </span>
                          <strong className="text-emerald-700 dark:text-emerald-300">
                            {item.correctAnswer}
                          </strong>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </SurfaceCard>
      </div>

      {/* RIGHT COLUMN: Полный текст статьи с подсвеченными предложениями и номерами вопросов */}
      <div className="lg:col-span-7 lg:sticky lg:top-20">
        <SurfaceCard padded={false} className="overflow-hidden">
          {/* Переключатель Part 1 / Part 2 / Part 3 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] px-5 py-3.5 bg-[#F2F3F5]/80 dark:bg-[#141518]">
            <div className="flex items-center gap-1.5">
              {variant.parts.map((_, idx) => {
                const pItems = gradeResult.perQuestion.filter((q) => q.partIndex === idx);
                const pCorrect = pItems.filter((q) => q.correct).length;
                const active = selectedPart === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedPart(idx);
                      setActiveQ(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                        : 'border border-[#17181B]/12 bg-white text-[#5C606A] hover:text-[#17181B] dark:border-[#ECEEEF]/10 dark:bg-[#1D1F23] dark:text-[#989CA6] dark:hover:text-[#ECEEEF]'
                    }`}
                  >
                    <span>Part {idx + 1}</span>
                    <span className="font-mono-tabular opacity-75">
                      {pCorrect}/{pItems.length}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-[11px] text-[#5A5751] dark:text-[#A39E93]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500/35 border border-emerald-500/60" />
                Верно
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-500/30 border border-rose-500/60" />
                Ошибка
              </span>
            </div>
          </div>

          {/* Сам текст статьи */}
          <div className="p-5 sm:p-7 max-h-[calc(100vh-11rem)] overflow-y-auto space-y-5">
            <div className="space-y-1.5 pb-3 border-b border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08]">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#828691] dark:text-[#787C87]">
                Reading Passage {selectedPart + 1}
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#17181B] dark:text-[#ECEEEF]">
                {currentPart.passage.title}
              </h3>
              {currentPart.passage.intro && (
                <p className="text-sm text-[#5C606A] dark:text-[#989CA6]">
                  {currentPart.passage.intro}
                </p>
              )}
            </div>

            <div className="space-y-4 text-[15px] leading-[1.75] text-[#17181B] dark:text-[#DFE2E7]">
              {currentPart.passage.paragraphs.map((para, pIdx) => {
                const paraKey = getParagraphKey(para.label, pIdx);
                const paraEvidence = allPartItems.filter(
                  (item) => item.evidenceParagraph === paraKey && item.evidenceSnippet,
                );
                const sentences = para.text.split(/(?<=[.!?])\s+/).filter(Boolean);

                return (
                  <p
                    key={pIdx}
                    id={`review-para-${selectedPart}-${paraKey}`}
                    className="relative"
                  >
                    {para.label && (
                      <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-[2px] bg-[#E7E9ED] dark:bg-[#25282E] font-mono-tabular text-xs font-bold text-[#17181B] dark:text-[#ECEEEF] align-baseline">
                        {para.label}
                      </span>
                    )}

                    {sentences.map((sentence, sIdx) => {
                      const matched = paraEvidence.filter((item) => {
                        const raw = (item.evidenceSnippet ?? '').replace(/…$/, '').trim();
                        if (!raw) return false;
                        return sentence.startsWith(raw) || raw.startsWith(sentence.slice(0, 60));
                      });

                      if (matched.length === 0) {
                        return (
                          <span key={sIdx}>
                            {sentence}
                            {sIdx < sentences.length - 1 ? ' ' : ''}
                          </span>
                        );
                      }

                      const hasWrong = matched.some((m) => !m.correct);
                      const isSelected = matched.some((m) => m.n === activeQ);

                      const highlightCls = hasWrong
                        ? 'bg-rose-500/18 dark:bg-rose-500/22 text-[#161616] dark:text-[#FFF1F3]'
                        : 'bg-emerald-500/16 dark:bg-emerald-500/20 text-[#161616] dark:text-[#ECFDF5]';

                      const ringCls = isSelected
                        ? hasWrong
                          ? 'ring-2 ring-rose-500 dark:ring-rose-400'
                          : 'ring-2 ring-emerald-500 dark:ring-emerald-400'
                        : '';

                      return (
                        <span key={sIdx}>
                          <mark
                            id={`review-ev-q-${matched[0].n}`}
                            onClick={() => setActiveQ(matched[0].n)}
                            className={`rounded-md px-1 py-0.5 transition-shadow cursor-pointer ${highlightCls} ${ringCls}`}
                          >
                            {matched.map((m) => (
                              <span
                                key={m.n}
                                id={m.n !== matched[0].n ? `review-ev-q-${m.n}` : undefined}
                                className={`mr-1 inline-flex items-center rounded px-1.5 py-0.2 font-mono-tabular text-[11px] font-bold align-baseline ${
                                  m.correct
                                    ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#141518]'
                                    : 'bg-rose-600 text-white dark:bg-rose-400 dark:text-[#141518]'
                                }`}
                              >
                                Q{m.n}
                              </span>
                            ))}
                            {sentence}
                          </mark>
                          {sIdx < sentences.length - 1 ? ' ' : ''}
                        </span>
                      );
                    })}
                  </p>
                );
              })}
            </div>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
