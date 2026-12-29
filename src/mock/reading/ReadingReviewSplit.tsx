import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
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
  singlePartIndex?: number | null;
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

const ABBREV_DOT = '__DOT__';
const ABBREV_RE = /\b(Dr|Mr|Mrs|Ms|Prof|St|Jr|Sr|vs|etc|No|Fig|Vol|approx|e\.g|i\.e|a\.m|p\.m|U\.S|U\.K)\./gi;

function splitSentencesSafe(text: string): string[] {
  const masked = text.replace(ABBREV_RE, (m) => m.slice(0, -1) + ABBREV_DOT);
  return masked
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replaceAll(ABBREV_DOT, '.').trim())
    .filter(Boolean);
}

export function ReadingReviewSplit({
  variant,
  gradeResult,
  singlePartIndex = null,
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
  const [mobileReviewTab, setMobileReviewTab] = useState<'questions' | 'passage'>('questions');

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
    // On mobile/tablet (< lg), switch straight to the passage tab so the user sees the evidence immediately
    setMobileReviewTab('passage');
    window.setTimeout(() => {
      const target =
        document.getElementById(`review-ev-q-${item.n}`) ??
        (item.evidenceParagraph
          ? document.getElementById(`review-para-${item.partIndex}-${item.evidenceParagraph}`)
          : null);
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const scaledRawForTable =
    gradeResult.total > 0 && gradeResult.total < 40
      ? Math.round((gradeResult.score / gradeResult.total) * 40)
      : gradeResult.score;
  const isShortSubset = gradeResult.total > 0 && gradeResult.total < 40;

  return (
    <div className="space-y-4">
      {/* Mobile / Portrait-iPad sticky tab bar between Questions and Highlighted Passage */}
      <div className="sticky top-14 z-20 grid grid-cols-2 gap-1 rounded-[10px] border border-[#1F1B16]/12 bg-[#FDFBF7]/95 backdrop-blur-md p-1 shadow-xs lg:hidden dark:border-[#EFE9DE]/12 dark:bg-[#1C1A18]/95">
        <button
          type="button"
          onClick={() => setMobileReviewTab('questions')}
          className={`rounded-[7px] py-2 text-xs font-medium cursor-pointer transition-colors ${
            mobileReviewTab === 'questions'
              ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
              : 'text-[#584F45] dark:text-[#ADA69B]'
          }`}
        >
          Оценка и вопросы ({gradeResult.score}/{gradeResult.total})
        </button>
        <button
          type="button"
          onClick={() => setMobileReviewTab('passage')}
          className={`rounded-[7px] py-2 text-xs font-medium cursor-pointer transition-colors ${
            mobileReviewTab === 'passage'
              ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
              : 'text-[#584F45] dark:text-[#ADA69B]'
          }`}
        >
          Текст · Part {(singlePartIndex ?? selectedPart) + 1}
          {activeQ ? ` (Q${activeQ})` : ''}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Оценка + разбор вопросов */}
        <div
          className={`lg:col-span-5 space-y-5 ${
            mobileReviewTab === 'questions' ? 'block' : 'hidden lg:block'
          }`}
        >
        <ResultHeroCard
          title={isShortSubset ? `Короткий Reading · ${variant.title}` : `Mock Reading · ${variant.title}`}
          badgeText={
            totalHighlights > 0
              ? `${gradeResult.total} вопр. · Выделений: ${totalHighlights}`
              : `${gradeResult.total} вопросов`
          }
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
            {showTable
              ? 'Скрыть таблицу перевода баллов'
              : isShortSubset
                ? `Таблица перевода (пересчёт ${gradeResult.score}/${gradeResult.total} → ${scaledRawForTable}/40)`
                : 'Показать таблицу перевода баллов (из 40)'}
          </button>
        </div>

        {showTable && (
          <BandConversionTable
            type="reading"
            highlightRaw={scaledRawForTable}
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
        <SurfaceCard padded={false} className="overflow-hidden font-reading">
          <div className="space-y-2.5 border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 px-4 py-3.5 bg-[#F2EDE3] dark:bg-[#191815]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#1F1B16] dark:text-[#EFE9DE]">
                  Разбор · Part {(singlePartIndex ?? selectedPart) + 1}
                </h2>
                <p className="text-xs text-[#584F45] dark:text-[#ADA69B]">
                  Нажмите на вопрос, чтобы перейти к предложению в тексте
                </p>
              </div>

              <div className="inline-flex items-center gap-1 rounded-[6px] border border-[#1F1B16]/12 bg-[#FDFBF7] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`rounded-[4px] px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                    filter === 'all'
                      ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                      : 'text-[#584F45] hover:text-[#1F1B16] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE]'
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

            {variant.parts.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 lg:hidden">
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
                      className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                          : 'border border-[#1F1B16]/12 bg-[#FDFBF7] text-[#584F45] hover:text-[#1F1B16] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE]'
                      }`}
                    >
                      <span>Part {(singlePartIndex ?? idx) + 1}</span>
                      <span className="font-mono-tabular opacity-75">
                        {pCorrect}/{pItems.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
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
      <div
        className={`lg:col-span-7 lg:sticky lg:top-20 ${
          mobileReviewTab === 'passage' ? 'block' : 'hidden lg:block'
        }`}
      >
        <SurfaceCard padded={false} className="overflow-hidden">
          {/* Переключатель Part 1 / Part 2 / Part 3 */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10 px-4 sm:px-5 py-3 bg-[#F2EDE3] dark:bg-[#191815]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileReviewTab('questions')}
                className="lg:hidden inline-flex items-center gap-1 rounded-[6px] border border-[#1F1B16]/16 bg-[#FDFBF7] px-2.5 py-1.5 text-xs font-medium text-[#1F1B16] dark:border-[#EFE9DE]/16 dark:bg-[#1C1A18] dark:text-[#EFE9DE] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>К вопросам</span>
              </button>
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
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1F1B16] text-[#FDFBF7] dark:bg-[#EFE9DE] dark:text-[#161513]'
                        : 'border border-[#1F1B16]/12 bg-[#FDFBF7] text-[#584F45] hover:text-[#1F1B16] dark:border-[#EFE9DE]/10 dark:bg-[#1C1A18] dark:text-[#ADA69B] dark:hover:text-[#EFE9DE]'
                    }`}
                  >
                    <span>Part {(singlePartIndex ?? idx) + 1}</span>
                    <span className="font-mono-tabular opacity-75">
                      {pCorrect}/{pItems.length}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-[11px] text-[#584F45] dark:text-[#ADA69B]">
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

          {/* Сам текст статьи (Inter reading font + 66ch measure) */}
          <div className="p-5 sm:p-8 max-h-[calc(100vh-11rem)] overflow-y-auto font-reading">
            <div className="mx-auto max-w-[66ch] space-y-5">
              <div className="space-y-1.5 pb-3 border-b border-[#1F1B16]/10 dark:border-[#EFE9DE]/10">
                <p className="font-mono-tabular text-xs text-[#6C6357] dark:text-[#90897E]">
                  Reading Passage {(singlePartIndex ?? selectedPart) + 1}
                </p>
                <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.01em] text-[#1F1B16] dark:text-[#EFE9DE]">
                  {currentPart.passage.title}
                </h3>
                {currentPart.passage.intro && (
                  <p className="text-sm text-[#584F45] dark:text-[#ADA69B]">
                    {currentPart.passage.intro}
                  </p>
                )}
              </div>

              <div className="space-y-4 text-[16px] leading-[1.78] text-[#1F1B16] dark:text-[#E8E2D8]">
                {currentPart.passage.paragraphs.map((para, pIdx) => {
                  const paraKey = getParagraphKey(para.label, pIdx);
                  const paraEvidence = allPartItems.filter(
                    (item) => item.evidenceParagraph === paraKey && item.evidenceSnippet,
                  );
                  const sentences = splitSentencesSafe(para.text);

                  return (
                    <p
                      key={pIdx}
                      id={`review-para-${selectedPart}-${paraKey}`}
                      className="relative"
                    >
                      {para.label && (
                        <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#EFE9DF] dark:bg-[#262421] font-mono-tabular text-xs font-semibold text-[#8F1D22] dark:text-[#DF6C70] align-baseline">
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
                          ? 'bg-rose-500/18 dark:bg-rose-500/22 text-[#1F1B16] dark:text-[#FFF1F3]'
                          : 'bg-emerald-500/16 dark:bg-emerald-500/20 text-[#1F1B16] dark:text-[#ECFDF5]';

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
                                      ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#161513]'
                                      : 'bg-rose-600 text-white dark:bg-rose-400 dark:text-[#161513]'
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
          </div>
        </SurfaceCard>
      </div>
      </div>
    </div>
  );
}
