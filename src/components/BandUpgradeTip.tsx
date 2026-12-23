import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { SakuraPetalMark } from './ui/SakuraMotif';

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
      className={`rounded-xl border border-[#161616]/10 bg-[#FCFBF8] dark:border-[#F4F1EC]/10 dark:bg-[#151517] px-4 py-3.5 text-left space-y-2 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs text-[#5A5751] dark:text-[#A39E93]">
          <SakuraPetalMark className="h-3.5 w-3.5 text-[#B83B5E] dark:text-[#E47A96]" />
          <span>Перефраз Band 6 → Band 8+ · {item.context}</span>
        </div>
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev + 1) % pool.length)}
          aria-label="Следующий пример"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[#5A5751] hover:bg-[#161616]/[0.05] hover:text-[#161616] dark:text-[#A39E93] dark:hover:bg-[#F4F1EC]/[0.06] dark:hover:text-[#F4F1EC] transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Ещё</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-[#F6F4F0] dark:bg-[#0E0E0F] px-3 py-2">
          <span className="block font-mono-tabular text-[11px] text-[#5A5751] dark:text-[#8A8680] mb-0.5">
            Band 6.0
          </span>
          <span className="text-[#5A5751] dark:text-[#A39E93] line-through decoration-[#B83B5E]/40">
            {item.basic}
          </span>
        </div>
        <div className="rounded-lg border border-[#B83B5E]/25 bg-[#B83B5E]/[0.04] dark:border-[#E47A96]/25 dark:bg-[#E47A96]/[0.06] px-3 py-2">
          <span className="block font-mono-tabular text-[11px] text-[#B83B5E] dark:text-[#E47A96] mb-0.5">
            Band 8.0+
          </span>
          <span className="font-medium text-[#161616] dark:text-[#F4F1EC]">{item.upgraded}</span>
        </div>
      </div>

      <p className="text-xs text-[#5A5751] dark:text-[#A39E93]">{item.note}</p>
    </div>
  );
}
