import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { roundToHalfBand } from '../lib/scoring';
import { formatBandValue } from '../lib/progress';

interface ExamCriteriaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CriteriaTab = 'overall' | 'listening' | 'reading' | 'writing' | 'speaking';

const TABS: { id: CriteriaTab; label: string }[] = [
  { id: 'overall', label: 'Общая шкала' },
  { id: 'listening', label: 'Listening' },
  { id: 'reading', label: 'Reading' },
  { id: 'writing', label: 'Writing' },
  { id: 'speaking', label: 'Speaking' },
];

const LISTENING_SCALE: [string, string][] = [
  ['39–40', '9.0'],
  ['37–38', '8.5'],
  ['35–36', '8.0'],
  ['32–34', '7.5'],
  ['30–31', '7.0'],
  ['26–29', '6.5'],
  ['23–25', '6.0'],
  ['18–22', '5.5'],
  ['16–17', '5.0'],
  ['13–15', '4.5'],
  ['11–12', '4.0'],
];

const READING_SCALE: [string, string][] = [
  ['39–40', '9.0'],
  ['37–38', '8.5'],
  ['35–36', '8.0'],
  ['33–34', '7.5'],
  ['30–32', '7.0'],
  ['27–29', '6.5'],
  ['23–26', '6.0'],
  ['19–22', '5.5'],
  ['15–18', '5.0'],
  ['13–14', '4.5'],
  ['10–12', '4.0'],
];

const WRITING_CRITERIA = [
  {
    code: 'TA / TR',
    title: 'Task Achievement / Task Response',
    weight: '25%',
    detail:
      'В Task 1 — наличие чёткого Overview без цифр, точный отбор и сравнение ключевых данных (от 150 слов). В Task 2 — ответ на все части вопроса, ясная позиция и развёрнутая аргументация (от 250 слов).',
  },
  {
    code: 'CC',
    title: 'Coherence & Cohesion',
    weight: '25%',
    detail:
      'Логичное деление на абзацы, естественные смысловые переходы и референсы (this trend, the former) вместо механических связок в начале каждого предложения.',
  },
  {
    code: 'LR',
    title: 'Lexical Resource',
    weight: '25%',
    detail:
      'Точность академических коллокаций, умение перефразировать без повторов базовых слов и корректная орфография.',
  },
  {
    code: 'GRA',
    title: 'Grammatical Range & Accuracy',
    weight: '25%',
    detail:
      'Разнообразие сложных конструкций (причастные обороты, придаточные, пассив, инверсия) и контроль пунктуации без систематических ошибок.',
  },
];

const SPEAKING_CRITERIA = [
  {
    code: 'FC',
    title: 'Fluency & Coherence',
    weight: '25%',
    detail: 'Свободный темп речи без частых пауз и самоповторов, логичное развитие мысли и естественные связки.',
  },
  {
    code: 'LR',
    title: 'Lexical Resource',
    weight: '25%',
    detail: 'Точная идиоматика и менее частотная лексика, умение перефразировать, если забыто конкретное слово.',
  },
  {
    code: 'GRA',
    title: 'Grammatical Range & Accuracy',
    weight: '25%',
    detail: 'Свободное сочетание простых и сложных грамматических структур с минимальным числом ошибок.',
  },
  {
    code: 'PR',
    title: 'Pronunciation',
    weight: '25%',
    detail: 'Чёткая артикуляция, естественные ударения, интонация и лёгкость восприятия речи на слух.',
  },
];

const CEFR_MAP = [
  { band: '8.5 – 9.0', cefr: 'C2', label: 'Свободное владение на уровне эксперта' },
  { band: '7.0 – 8.0', cefr: 'C1', label: 'Уверенный академический уровень для топ-вузов' },
  { band: '5.5 – 6.5', cefr: 'B2', label: 'Рабочий академический уровень (базовый порог поступления)' },
  { band: '4.0 – 5.0', cefr: 'B1', label: 'Ограниченное владение в знакомых ситуациях' },
];

export function ExamCriteriaModal({ isOpen, onClose }: ExamCriteriaModalProps) {
  const [tab, setTab] = useState<CriteriaTab>('overall');
  const [calcBands, setCalcBands] = useState({
    listening: 7.5,
    reading: 7.0,
    writing: 6.5,
    speaking: 7.0,
  });

  const adjustCalc = (key: keyof typeof calcBands, delta: number) => {
    setCalcBands((prev) => ({
      ...prev,
      [key]: Math.min(9, Math.max(4, Number((prev[key] + delta).toFixed(1)))),
    }));
  };

  const calcMean = (calcBands.listening + calcBands.reading + calcBands.writing + calcBands.speaking) / 4;
  const calcOverall = roundToHalfBand(calcMean);
  const nextBand = calcOverall < 9 ? Number((calcOverall + 0.5).toFixed(1)) : null;
  const neededSum = nextBand !== null ? Math.ceil((nextBand - 0.25) * 4 * 2) / 2 : null;
  const currentSum = calcBands.listening + calcBands.reading + calcBands.writing + calcBands.speaking;
  const neededDelta = neededSum !== null ? Math.max(0.5, Number((neededSum - currentSum).toFixed(1))) : null;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-criteria-title"
      onClick={onClose}
    >
      <div
        className="studio-panel w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden rounded-[4px] border border-[#17181B]/12 bg-white text-[#17181B] dark:border-[#ECEEEF]/10 dark:bg-[#1D1F23] dark:text-[#ECEEEF]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08]">
          <div className="space-y-1">
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.26em] text-[#828691] dark:text-[#6B707B]">
              IELTS ACADEMIC
            </p>
            <h2
              id="exam-criteria-title"
              className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-[0.1em]"
            >
              Критерии и шкала экзамена
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно критериев"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border border-transparent text-[#5C606A] hover:border-[#17181B]/15 hover:text-[#17181B] dark:text-[#8E929C] dark:hover:border-[#ECEEEF]/15 dark:hover:text-[#ECEEEF] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Разделы критериев IELTS"
          className="flex items-center gap-1 overflow-x-auto px-6 py-2.5 border-b border-[#17181B]/8 dark:border-[#ECEEEF]/[0.07] bg-[#F2F3F5]/80 dark:bg-[#141518]"
        >
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`font-display rounded-[3px] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#17181B] text-[#F2F3F5] dark:bg-[#ECEEEF] dark:text-[#141518]'
                    : 'text-[#5C606A] hover:text-[#17181B] dark:text-[#8E929C] dark:hover:text-[#ECEEEF]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 text-sm leading-relaxed">
          {tab === 'overall' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { name: 'Listening', time: '32–34 мин', detail: '40 вопросов' },
                  { name: 'Reading', time: '60 мин', detail: '3 текста · 40 вопр.' },
                  { name: 'Writing', time: '60 мин', detail: 'Task 1 и Task 2' },
                  { name: 'Speaking', time: '11–14 мин', detail: 'Part 1–3' },
                ].map((s) => (
                  <div
                    key={s.name}
                    className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] p-3.5 space-y-1"
                  >
                    <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#17181B] dark:text-[#ECEEEF]">
                      {s.name}
                    </p>
                    <p className="font-mono-tabular text-xs font-medium text-[#17181B] dark:text-[#ECEEEF]">
                      {s.time}
                    </p>
                    <p className="text-xs text-[#5C606A] dark:text-[#8E929C]">{s.detail}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5]/70 dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] p-5 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#17181B] dark:text-[#ECEEEF]">
                      Калькулятор Overall Band
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C606A] dark:text-[#989CA6]">
                      Пересчёт по правилам округления IELTS (.25 → .5, .75 → +1.0)
                    </p>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-tabular text-xs text-[#828691] dark:text-[#6B707B]">
                      среднее {calcMean.toFixed(3)} →
                    </span>
                    <span className="font-display font-mono-tabular text-2xl font-extrabold text-[#17181B] dark:text-[#ECEEEF]">
                      {formatBandValue(calcOverall)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      ['listening', 'Listening'],
                      ['reading', 'Reading'],
                      ['writing', 'Writing'],
                      ['speaking', 'Speaking'],
                    ] as const
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="rounded-[3px] border border-[#17181B]/10 bg-white dark:border-[#ECEEEF]/[0.08] dark:bg-[#1D1F23] px-3 py-2.5 space-y-2"
                    >
                      <span className="block font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-[#828691] dark:text-[#8E929C]">
                        {label}
                      </span>
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => adjustCalc(key, -0.5)}
                          disabled={calcBands[key] <= 4}
                          aria-label={`Уменьшить ${label}`}
                          className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#17181B]/15 text-[#17181B] hover:bg-[#17181B]/[0.06] disabled:opacity-30 dark:border-[#ECEEEF]/15 dark:text-[#ECEEEF] dark:hover:bg-[#ECEEEF]/10 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                        <span className="font-mono-tabular text-base font-semibold">
                          {formatBandValue(calcBands[key])}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustCalc(key, 0.5)}
                          disabled={calcBands[key] >= 9}
                          aria-label={`Увеличить ${label}`}
                          className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#17181B]/15 text-[#17181B] hover:bg-[#17181B]/[0.06] disabled:opacity-30 dark:border-[#ECEEEF]/15 dark:text-[#ECEEEF] dark:hover:bg-[#ECEEEF]/10 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {nextBand !== null && neededDelta !== null && (
                  <p className="text-xs text-[#5C606A] dark:text-[#989CA6]">
                    До{' '}
                    <span className="font-mono-tabular font-semibold text-[#17181B] dark:text-[#ECEEEF]">
                      Band {formatBandValue(nextBand)}
                    </span>{' '}
                    не хватает{' '}
                    <span className="font-mono-tabular font-semibold text-[#17181B] dark:text-[#ECEEEF]">
                      +{formatBandValue(neededDelta)}
                    </span>{' '}
                    в сумме по любым секциям.
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
                  Соответствие шкале CEFR
                </p>
                <div className="rounded-[3px] border border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] divide-y divide-[#17181B]/8 dark:divide-[#ECEEEF]/[0.06]">
                  {CEFR_MAP.map((row) => (
                    <div
                      key={row.band}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono-tabular font-semibold text-[#17181B] dark:text-[#ECEEEF] w-20">
                          {row.band}
                        </span>
                        <span className="font-mono-tabular text-xs text-[#828691] dark:text-[#6B707B] w-8">
                          {row.cefr}
                        </span>
                      </div>
                      <span className="text-[#5C606A] dark:text-[#989CA6] flex-1 sm:text-right">
                        {row.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'listening' && (
            <>
              <div className="space-y-1.5 text-[#5C606A] dark:text-[#989CA6]">
                <p>
                  Четыре части по 10 вопросов (всего 40): бытовой диалог, монолог на общую тему, академическое обсуждение и университетская лекция.
                </p>
                <p>
                  В экзаменационном режиме запись звучит{' '}
                  <span className="text-[#17181B] dark:text-[#ECEEEF] font-semibold">один раз</span>{' '}
                  без паузы и перемотки; после окончания аудио даются 2 минуты на проверку ответов.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
                  Таблица перевода баллов (из 40)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LISTENING_SCALE.map(([range, band]) => (
                    <div
                      key={range}
                      className="flex items-center justify-between rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] px-3 py-2 font-mono-tabular text-xs"
                    >
                      <span className="text-[#5C606A] dark:text-[#8E929C]">{range}</span>
                      <span className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">{band}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'reading' && (
            <>
              <div className="space-y-1.5 text-[#5C606A] dark:text-[#989CA6]">
                <p>
                  Три академических текста объёмом ~700–950 слов каждый (40 вопросов, 60 минут без дополнительного времени на перенос).
                </p>
                <p>
                  Типы заданий: True / False / Not Given, Yes / No / Not Given, подбор заголовков и абзацев, выбор ответа (MCQ) и заполнение пропусков с лимитом слов.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF]">
                  Таблица перевода Academic Reading (из 40)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {READING_SCALE.map(([range, band]) => (
                    <div
                      key={range}
                      className="flex items-center justify-between rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] px-3 py-2 font-mono-tabular text-xs"
                    >
                      <span className="text-[#5C606A] dark:text-[#8E929C]">{range}</span>
                      <span className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">{band}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'writing' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold uppercase tracking-[0.12em]">
                      Task 1 · Отчёт
                    </span>
                    <span className="font-mono-tabular text-xs text-[#828691] dark:text-[#8E929C]">
                      вес 1/3 · ~20 мин
                    </span>
                  </div>
                  <p className="text-xs text-[#5C606A] dark:text-[#989CA6]">
                    Минимум 150 слов. График, таблица, карта или процесс — обязателен Overview и сравнение данных.
                  </p>
                </div>
                <div className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold uppercase tracking-[0.12em]">
                      Task 2 · Эссе
                    </span>
                    <span className="font-mono-tabular text-xs text-[#828691] dark:text-[#8E929C]">
                      вес 2/3 · ~40 мин
                    </span>
                  </div>
                  <p className="text-xs text-[#5C606A] dark:text-[#989CA6]">
                    Минимум 250 слов. Аргументированное академическое эссе с ясной позицией и примерами.
                  </p>
                </div>
              </div>

              <div className="rounded-[3px] border border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] divide-y divide-[#17181B]/8 dark:divide-[#ECEEEF]/[0.06]">
                {WRITING_CRITERIA.map((c) => (
                  <div key={c.code} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">{c.title}</span>
                      <span className="font-mono-tabular text-xs text-[#828691] dark:text-[#6B707B]">
                        {c.weight}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C606A] dark:text-[#989CA6]">{c.detail}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'speaking' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { part: 'Part 1', time: '4–5 мин', desc: 'Короткие вопросы о жизни, учёбе и интересах' },
                  { part: 'Part 2', time: '3–4 мин', desc: 'Cue Card: 1 минута на подготовку, 2 минуты монолога' },
                  { part: 'Part 3', time: '4–5 мин', desc: 'Развёрнутая дискуссия по теме карточки' },
                ].map((p) => (
                  <div
                    key={p.part}
                    className="rounded-[3px] border border-[#17181B]/10 bg-[#F2F3F5] dark:border-[#ECEEEF]/[0.08] dark:bg-[#141518] p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-bold uppercase tracking-[0.12em]">
                        {p.part}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#828691] dark:text-[#8E929C]">
                        {p.time}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C606A] dark:text-[#989CA6]">{p.desc}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-[3px] border border-[#17181B]/10 dark:border-[#ECEEEF]/[0.08] divide-y divide-[#17181B]/8 dark:divide-[#ECEEEF]/[0.06]">
                {SPEAKING_CRITERIA.map((c) => (
                  <div key={c.code} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#17181B] dark:text-[#ECEEEF]">{c.title}</span>
                      <span className="font-mono-tabular text-xs text-[#828691] dark:text-[#6B707B]">
                        {c.weight}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C606A] dark:text-[#989CA6]">{c.detail}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
