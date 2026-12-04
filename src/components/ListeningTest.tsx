import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, RotateCcw, Send, X } from 'lucide-react';
import { LISTENING_SECTIONS, LISTENING_VIDEO_ID } from '../data/listening';
import type { TaskSheetImage } from '../data/testTypes';
import { LISTENING_BANDS, bandFromRaw, isCorrect } from '../lib/scoring';
import { ListeningAudioBar, type ContrastMode } from './ListeningAudioBar';
import { QuestionGroupView } from './QuestionGroupView';
import { ScoreSummary } from './ScoreSummary';

interface ListeningTestProps {
  isMock?: boolean;
  onExit?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

const STORAGE_KEY = 'easy9band_listening_answers_v2';

export function ListeningTest({ isMock = false, onExit, theme, onToggleTheme }: ListeningTestProps) {
  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as Record<number, string>;
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [submitted, setSubmitted] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [localContrastMode, setLocalContrastMode] = useState<ContrastMode>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'white-on-black';
    }
    return 'black-on-white';
  });
  const [lightboxImage, setLightboxImage] = useState<{ images: TaskSheetImage[]; index: number } | null>(null);

  const contrastMode: ContrastMode = theme
    ? theme === 'dark'
      ? 'white-on-black'
      : 'black-on-white'
    : localContrastMode;

  const toggleContrast = () => {
    if (onToggleTheme) {
      onToggleTheme();
    } else {
      setLocalContrastMode((prev) => (prev === 'white-on-black' ? 'black-on-white' : 'white-on-black'));
    }
  };

  const section = LISTENING_SECTIONS[sectionIndex];
  const isDark = contrastMode === 'white-on-black';

  // Persist answers safely
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
    } catch {
      // ignore
    }
  }, [answers]);

  // Escape key closes lightbox
  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
      } else if (e.key === 'ArrowRight' && lightboxImage.images.length > 1) {
        setLightboxImage((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null,
        );
      } else if (e.key === 'ArrowLeft' && lightboxImage.images.length > 1) {
        setLightboxImage((prev) =>
          prev ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length } : null,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const stats = useMemo(() => {
    const perSection = LISTENING_SECTIONS.map((s) => {
      let raw = 0;
      let total = 0;
      let answered = 0;
      for (const group of s.groups) {
        for (const question of group.questions) {
          total += 1;
          if ((answers[question.n] ?? '').trim()) answered += 1;
          if (isCorrect(group, question, answers[question.n])) raw += 1;
        }
      }
      return { label: s.title, raw, total, answered };
    });
    return {
      perSection,
      raw: perSection.reduce((sum, s) => sum + s.raw, 0),
      total: perSection.reduce((sum, s) => sum + s.total, 0),
    };
  }, [answers]);

  const allQuestions = useMemo(
    () =>
      LISTENING_SECTIONS.flatMap((s, sIdx) =>
        s.groups.flatMap((g) =>
          g.questions.map((q) => ({
            n: q.n,
            sectionIndex: sIdx,
            group: g,
            question: q,
          })),
        ),
      ),
    [],
  );

  const handleChange = (n: number, value: string) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [n]: value }));
  };

  const handleSubmit = () => {
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
    setSectionIndex(0);
    setResetSignal((n) => n + 1);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const jumpToQuestion = (qNum: number, targetSectionIdx: number) => {
    setSectionIndex(targetSectionIdx);
    window.setTimeout(() => {
      document.getElementById(`q-${qNum}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const shellCls = isDark ? 'bg-[#09090B] text-[#F4F4F5]' : 'bg-white text-black';
  const subtleTextCls = isDark ? 'text-zinc-400' : 'text-neutral-600';
  const tabBarCls = isDark
    ? 'border-white/12 bg-white/[0.03]'
    : 'border-neutral-300 bg-neutral-100';
  const secondaryBtnCls = isDark
    ? 'border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09]'
    : 'border-neutral-300 bg-neutral-100 text-neutral-900 hover:bg-neutral-200';
  const cardCls = isDark
    ? 'border-white/12 bg-[#111114] text-zinc-100'
    : 'border-neutral-300 bg-white text-black';

  const sectionImages = section.images ?? [];

  return (
    <div className={`w-full flex-1 transition-colors ${shellCls}`}>
      <main className="mx-auto w-full max-w-[1380px] space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Top Toolbar: Optional Mock Back + 4-Part Switcher + Reset & Submit */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {isMock && onExit && (
              <button
                type="button"
                onClick={onExit}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${secondaryBtnCls}`}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Назад</span>
              </button>
            )}

            <div
              role="tablist"
              aria-label="Части IELTS Listening"
              className={`flex flex-wrap gap-1 rounded-xl border p-1 ${tabBarCls}`}
            >
              {LISTENING_SECTIONS.map((s, index) => {
                const active = index === sectionIndex;
                const activeTabCls = isDark
                  ? 'bg-white/[0.12] text-white shadow-xs'
                  : 'bg-white text-black shadow-xs';
                const idleTabCls = isDark
                  ? 'text-zinc-400 hover:text-zinc-100'
                  : 'text-neutral-700 hover:text-black';

                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSectionIndex(index)}
                    className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      active ? activeTabCls : idleTabCls
                    }`}
                  >
                    <span>{s.title}</span>
                    <span className={`ml-2 font-mono-tabular text-xs ${subtleTextCls}`}>
                      {stats.perSection[index].answered}/{stats.perSection[index].total}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${secondaryBtnCls}`}
            >
              <RotateCcw className="h-4 w-4" />
              Сброс
            </button>
            {!submitted && (
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                Проверить ответы
              </button>
            )}
          </div>
        </div>

        {/* Score Summary after Submit */}
        {submitted && (
          <ScoreSummary
            title="Listening"
            raw={stats.raw}
            total={stats.total}
            band={bandFromRaw(stats.raw, LISTENING_BANDS)}
            parts={stats.perSection.map((s) => ({ label: s.label, raw: s.raw, total: s.total }))}
            contrastMode={contrastMode}
          />
        )}

        {/* Custom IELTS Exam YouTube Audio Bar (persistent across all 4 parts) */}
        <ListeningAudioBar
          videoId={LISTENING_VIDEO_ID}
          sectionTitle={section.title}
          sectionContext={section.context}
          contrastMode={contrastMode}
          onToggleContrast={toggleContrast}
          resetSignal={resetSignal}
          disabled={submitted}
        />

        {/* Two-Column IELTS Workspace: Task Sheet Images (left) + 10 Questions (right) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Task Sheet Images */}
          <div className="lg:col-span-6 space-y-4">
            {sectionImages.map((img, idx) => (
              <figure key={img.src} className={`rounded-2xl border overflow-hidden ${cardCls}`}>
                <div
                  className={`flex items-center justify-between gap-2 border-b px-4 py-2.5 ${
                    isDark ? 'border-white/10' : 'border-neutral-200'
                  }`}
                >
                  <figcaption className="text-xs sm:text-sm font-medium">{img.title}</figcaption>
                  <button
                    type="button"
                    onClick={() => setLightboxImage({ images: sectionImages, index: idx })}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${secondaryBtnCls}`}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Увеличить</span>
                  </button>
                </div>

                {/* Always crisp white paper backdrop for maximum legibility of IELTS exam sheets */}
                <button
                  type="button"
                  onClick={() => setLightboxImage({ images: sectionImages, index: idx })}
                  aria-label={`Открыть лист задания крупнее: ${img.title}`}
                  className="block w-full bg-white p-2 sm:p-3 text-left cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    className="w-full h-auto rounded-lg object-contain select-none"
                    loading="eager"
                  />
                </button>
              </figure>
            ))}
          </div>

          {/* Interactive Answer Sheet for the Active Section (10 questions) */}
          <div className="lg:col-span-6 space-y-4">
            {section.groups.map((group) => (
              <QuestionGroupView
                key={group.questions[0].n}
                group={group}
                answers={answers}
                onChange={handleChange}
                submitted={submitted}
                contrastMode={contrastMode}
              />
            ))}
          </div>
        </div>

        {/* 1–40 Question Navigator */}
        <nav
          aria-label="Навигатор по 40 вопросам Listening"
          className={`rounded-2xl border p-4 ${cardCls}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium">Навигатор по вопросам (1–40)</span>
            <span className={`font-mono-tabular text-xs ${subtleTextCls}`}>
              Отвечено: {stats.perSection.reduce((s, p) => s + p.answered, 0)} / {stats.total}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {allQuestions.map((item) => {
              const hasAnswer = Boolean((answers[item.n] ?? '').trim());
              const isCurrentSection = item.sectionIndex === sectionIndex;
              const ok = submitted && isCorrect(item.group, item.question, answers[item.n]);

              let btnCls = '';
              if (submitted) {
                btnCls = ok
                  ? 'border-emerald-500/60 bg-emerald-600 text-white'
                  : 'border-red-500/60 bg-red-600 text-white';
              } else if (hasAnswer) {
                btnCls = 'border-blue-600 bg-blue-600 text-white';
              } else if (isDark) {
                btnCls = isCurrentSection
                  ? 'border-white/30 bg-white/[0.08] text-zinc-100 hover:bg-white/[0.14]'
                  : 'border-white/10 bg-transparent text-zinc-400 hover:bg-white/[0.06]';
              } else {
                btnCls = isCurrentSection
                  ? 'border-neutral-500 bg-neutral-100 text-black hover:bg-neutral-200'
                  : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100';
              }

              return (
                <button
                  key={item.n}
                  type="button"
                  onClick={() => jumpToQuestion(item.n, item.sectionIndex)}
                  className={`h-8 w-8 rounded-lg border font-mono-tabular text-xs font-medium transition-colors cursor-pointer ${btnCls}`}
                >
                  {item.n}
                </button>
              );
            })}
          </div>
        </nav>
      </main>

      {/* Fullscreen Image Lightbox for Reading Dense Diagrams/Forms */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.images[lightboxImage.index].title}
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#111114] text-zinc-100 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <span className="text-sm font-medium truncate">
                {lightboxImage.images[lightboxImage.index].title}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {lightboxImage.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage((prev) =>
                          prev
                            ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
                            : null,
                        )
                      }
                      aria-label="Предыдущий лист"
                      className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage((prev) =>
                          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null,
                        )
                      }
                      aria-label="Следующий лист"
                      className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Закрыть просмотр"
                  className="rounded-lg border border-white/15 bg-white/[0.05] p-1.5 hover:bg-white/[0.12] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-auto bg-white p-3 sm:p-5">
              <img
                src={lightboxImage.images[lightboxImage.index].src}
                alt={lightboxImage.images[lightboxImage.index].alt}
                className="mx-auto max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
