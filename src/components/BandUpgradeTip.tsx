import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface BandUpgradeItem {
  context: 'Writing' | 'Speaking';
  basic: string;
  upgraded: string;
  note: string;
}

const BAND_UPGRADES: BandUpgradeItem[] = [
  {
    context: 'Writing',
    basic: 'a big problem in modern cities',
    upgraded: 'a pressing structural challenge in urban centres',
    note: 'Заменяет разговорное «big problem» точной академической коллокацией.',
  },
  {
    context: 'Writing',
    basic: 'went up sharply from 2010 to 2020',
    upgraded: 'experienced a marked surge over the decade to 2020',
    note: 'Номинализация («experienced a surge») поднимает Lexical Resource и GRA в Task 1.',
  },
  {
    context: 'Writing',
    basic: 'a lot of people think that…',
    upgraded: 'a widespread view holds that…',
    note: 'Убирает шаблонное «a lot of people» в пользу академического регистра.',
  },
  {
    context: 'Writing',
    basic: 'this is good for the environment',
    upgraded: 'this yields measurable ecological dividends',
    note: 'Конкретнее и естественнее для Band 7.5–8.5, чем «good for».',
  },
  {
    context: 'Writing',
    basic: 'governments should make strict laws',
    upgraded: 'policymakers ought to enforce binding regulatory frameworks',
    note: 'Точная лексика для эссе о политике, экологии и городском управлении.',
  },
  {
    context: 'Writing',
    basic: 'stayed almost the same',
    upgraded: 'remained broadly stable, fluctuating within a narrow band',
    note: 'Идеально для описания плато на графиках в Task 1.',
  },
  {
    context: 'Speaking',
    basic: 'I really like spending time with my friends',
    upgraded: 'I genuinely unwind whenever I catch up with close friends',
    note: 'Естественные фразовые глаголы («unwind», «catch up with») без книжной искусственности.',
  },
  {
    context: 'Speaking',
    basic: 'It was a very interesting experience',
    upgraded: 'It turned out to be surprisingly eye-opening',
    note: 'Убирает «very interesting» и добавляет точную эмоциональную окраску в Part 2.',
  },
  {
    context: 'Speaking',
    basic: 'Nowadays, technology changes everything',
    upgraded: 'Digital tools have quietly reshaped the way we handle everyday routines',
    note: 'Избегает заезженного «nowadays» и даёт живую, развёрнутую формулировку для Part 3.',
  },
  {
    context: 'Speaking',
    basic: 'In my opinion, both sides have good points',
    upgraded: 'I can see the merit in both arguments, though on balance I lean towards…',
    note: 'Звучит естественно и сразу задаёт нюансированную позицию в Part 3.',
  },
  {
    context: 'Writing',
    basic: 'because of this, prices increased',
    upgraded: 'as a direct consequence, retail prices climbed noticeably',
    note: 'Более точная причинно-следственная связка для Coherence & Cohesion.',
  },
  {
    context: 'Speaking',
    basic: 'I was very tired after the trip',
    upgraded: 'By the time we got back, I was completely drained — in a good way',
    note: 'Идиоматичное «completely drained» и естественная интонация уровня Band 8.',
  },
];

export function BandUpgradeTip({
  filter,
  className = '',
}: {
  filter?: 'Writing' | 'Speaking';
  className?: string;
}) {
  const pool = filter ? BAND_UPGRADES.filter((item) => item.context === filter) : BAND_UPGRADES;
  const [index, setIndex] = useState<number>(() => {
    const daySeed = Math.floor(Date.now() / (1000 * 60 * 60 * 12));
    return daySeed % pool.length;
  });

  const item = pool[index % pool.length];

  return (
    <div
      className={`studio-panel rounded-[4px] border border-[#17181B]/10 bg-white dark:border-[#ECEEEF]/[0.07] dark:bg-[#1D1F23] px-5 py-4 text-left space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-[#828691] dark:text-[#8E929C]">
          Перефраз Band 6 → Band 8+ · {item.context}
        </span>
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev + 1) % pool.length)}
          aria-label="Следующий пример"
          className="inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5C606A] hover:bg-[#17181B]/[0.05] hover:text-[#17181B] dark:text-[#989CA6] dark:hover:bg-[#ECEEEF]/[0.06] dark:hover:text-[#ECEEEF] transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3 w-3" strokeWidth={1.6} />
          <span>Ещё</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div className="rounded-[3px] bg-[#F2F3F5] dark:bg-[#141518] px-3.5 py-2.5">
          <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[#828691] dark:text-[#6B707B] mb-1">
            Band 6.0
          </span>
          <span className="text-[#5C606A] dark:text-[#8E929C] line-through decoration-[#828691]/60">
            {item.basic}
          </span>
        </div>
        <div className="rounded-[3px] border border-[#17181B]/20 bg-[#17181B]/[0.03] dark:border-[#ECEEEF]/18 dark:bg-[#ECEEEF]/[0.04] px-3.5 py-2.5">
          <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-[#17181B] dark:text-[#ECEEEF] mb-1">
            Band 8.0+
          </span>
          <span className="font-medium text-[#17181B] dark:text-[#ECEEEF]">{item.upgraded}</span>
        </div>
      </div>

      <p className="text-xs text-[#5C606A] dark:text-[#989CA6]">{item.note}</p>
    </div>
  );
}
