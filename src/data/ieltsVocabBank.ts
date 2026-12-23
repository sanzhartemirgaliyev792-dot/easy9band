export type VocabCategory =
  | 'Charts & Trends'
  | 'Environment & Energy'
  | 'Education & Society'
  | 'Technology & Work'
  | 'Argument & Hedging';

export interface VocabCard {
  id: string;
  category: VocabCategory;
  term: string;
  ru: string;
  band6: string;
  example: string;
}

export const VOCAB_CATEGORIES: VocabCategory[] = [
  'Charts & Trends',
  'Environment & Energy',
  'Education & Society',
  'Technology & Work',
  'Argument & Hedging',
];

export const IELTS_VOCAB_BANK: VocabCard[] = [
  // Charts & Trends (Task 1)
  {
    id: 'ct-1',
    category: 'Charts & Trends',
    term: 'experience a marked surge',
    ru: 'пережить заметный резкий рост',
    band6: 'go up a lot',
    example: 'Residential solar output experienced a marked surge between 2010 and 2015.',
  },
  {
    id: 'ct-2',
    category: 'Charts & Trends',
    term: 'plateau after a steady climb',
    ru: 'выйти на плато после устойчивого роста',
    band6: 'stop growing and stay the same',
    example: 'Coal consumption plateaued after a steady climb throughout the 2000s.',
  },
  {
    id: 'ct-3',
    category: 'Charts & Trends',
    term: 'account for the largest share',
    ru: 'составлять наибольшую долю',
    band6: 'be the biggest part',
    example: 'Housing and utilities accounted for the largest share of household spending in 2025.',
  },
  {
    id: 'ct-4',
    category: 'Charts & Trends',
    term: 'outstrip / overtake sharply',
    ru: 'заметно превзойти / обогнать',
    band6: 'become higher than',
    example: 'By 2015, Italy had sharply overtaken Spain in residential solar generation.',
  },
  {
    id: 'ct-5',
    category: 'Charts & Trends',
    term: 'fluctuate within a narrow band',
    ru: 'колебаться в узком диапазоне',
    band6: 'go up and down a little bit',
    example: 'Nuclear energy output fluctuated within a narrow band of 6 to 9 thousand TWh.',
  },
  {
    id: 'ct-6',
    category: 'Charts & Trends',
    term: 'undergo a wholesale transformation',
    ru: 'подвергнуться полной перестройке (для карт Task 1)',
    band6: 'change completely',
    example: 'Between 1990 and 2025, the northern half of the village underwent a wholesale transformation.',
  },
  {
    id: 'ct-7',
    category: 'Charts & Trends',
    term: 'a twofold / threefold increase',
    ru: 'двукратный / трёхкратный рост',
    band6: 'became two / three times bigger',
    example: 'The Netherlands recorded a more than twofold increase in output over the final five years.',
  },
  {
    id: 'ct-8',
    category: 'Charts & Trends',
    term: 'narrow the gap with',
    ru: 'сократить разрыв с',
    band6: 'get closer to',
    example: 'Renewables steadily narrowed the gap with coal by the end of the period.',
  },

  // Environment & Energy
  {
    id: 'ee-1',
    category: 'Environment & Energy',
    term: 'mitigate environmental degradation',
    ru: 'смягчить деградацию окружающей среды',
    band6: 'reduce damage to nature',
    example: 'Strict habitat corridors can help mitigate environmental degradation in coastal zones.',
  },
  {
    id: 'ee-2',
    category: 'Environment & Energy',
    term: 'finite natural reserves',
    ru: 'ограниченные природные запасы',
    band6: 'limited natural resources',
    example: 'Over-reliance on finite natural reserves leaves regional economies vulnerable.',
  },
  {
    id: 'ee-3',
    category: 'Environment & Energy',
    term: 'curb carbon emissions',
    ru: 'сдержать / сократить выбросы углерода',
    band6: 'make carbon pollution lower',
    example: 'Expanding electrified rail networks is among the fastest ways to curb carbon emissions.',
  },
  {
    id: 'ee-4',
    category: 'Environment & Energy',
    term: 'ecological footprint',
    ru: 'экологический след',
    band6: 'effect on the environment',
    example: 'Compact urban design lowers the per-capita ecological footprint of city dwellers.',
  },
  {
    id: 'ee-5',
    category: 'Environment & Energy',
    term: 'irreversible loss of biodiversity',
    ru: 'необратимая утрата биоразнообразия',
    band6: 'losing animals and plants forever',
    example: 'Unchecked deforestation risks causing an irreversible loss of biodiversity.',
  },
  {
    id: 'ee-6',
    category: 'Environment & Energy',
    term: 'transition away from fossil fuels',
    ru: 'постепенно отказаться от ископаемого топлива',
    band6: 'stop using oil and coal',
    example: 'Grid-scale storage is essential for countries seeking to transition away from fossil fuels.',
  },

  // Education & Society
  {
    id: 'es-1',
    category: 'Education & Society',
    term: 'foster critical thinking',
    ru: 'развивать критическое мышление',
    band6: 'help students think better',
    example: 'Project-based curricula foster critical thinking alongside foundational literacy.',
  },
  {
    id: 'es-2',
    category: 'Education & Society',
    term: 'bridge socioeconomic disparities',
    ru: 'сократить социально-экономическое неравенство',
    band6: 'make rich and poor more equal',
    example: 'Subsidised early childhood education helps bridge socioeconomic disparities.',
  },
  {
    id: 'es-3',
    category: 'Education & Society',
    term: 'practical financial literacy',
    ru: 'практическая финансовая грамотность',
    band6: 'knowing how to use money',
    example: 'Integrating practical financial literacy into secondary schools prepares graduates for adulthood.',
  },
  {
    id: 'es-4',
    category: 'Education & Society',
    term: 'upward social mobility',
    ru: 'восходящая социальная мобильность',
    band6: 'getting a better life and job',
    example: 'Affordable higher education remains a primary engine of upward social mobility.',
  },
  {
    id: 'es-5',
    category: 'Education & Society',
    term: 'civic engagement',
    ru: 'гражданская вовлечённость / активность',
    band6: 'taking part in society',
    example: 'Accessible public spaces encourage civic engagement across generations.',
  },
  {
    id: 'es-6',
    category: 'Education & Society',
    term: 'prohibitively expensive',
    ru: 'непомерно дорогой',
    band6: 'too expensive to buy',
    example: 'Home ownership in major capitals has become prohibitively expensive for young adults.',
  },

  // Technology & Work
  {
    id: 'tw-1',
    category: 'Technology & Work',
    term: 'streamline routine workflows',
    ru: 'упростить и ускорить рутинные рабочие процессы',
    band6: 'make daily work faster',
    example: 'Automation tools streamline routine workflows, freeing staff for analytical tasks.',
  },
  {
    id: 'tw-2',
    category: 'Technology & Work',
    term: 'erode work-life boundaries',
    ru: 'размывать границы между работой и личной жизнью',
    band6: 'mix work and free time',
    example: 'Without clear norms, remote working can gradually erode work-life boundaries.',
  },
  {
    id: 'tw-3',
    category: 'Technology & Work',
    term: 'displace entry-level roles',
    ru: 'вытеснять начальные должности',
    band6: 'take away beginner jobs',
    example: 'Generative software may displace entry-level roles in translation and customer support.',
  },
  {
    id: 'tw-4',
    category: 'Technology & Work',
    term: 'geographical flexibility',
    ru: 'географическая гибкость',
    band6: 'freedom to live anywhere',
    example: 'Hybrid arrangements offer geographical flexibility that eases pressure on urban housing.',
  },
  {
    id: 'tw-5',
    category: 'Technology & Work',
    term: 'digital literacy',
    ru: 'цифровая грамотность',
    band6: 'knowing how to use computers',
    example: 'Lifelong training in digital literacy helps older workers adapt to shifting labour markets.',
  },
  {
    id: 'tw-6',
    category: 'Technology & Work',
    term: 'diminish face-to-face mentorship',
    ru: 'ослаблять живое наставничество',
    band6: 'give less help in person',
    example: 'Fully remote teams risk diminishing informal face-to-face mentorship for junior hires.',
  },

  // Argument & Hedging
  {
    id: 'ah-1',
    category: 'Argument & Hedging',
    term: 'a pressing structural challenge',
    ru: 'острая системная проблема',
    band6: 'a very big problem',
    example: 'Urban congestion represents a pressing structural challenge rather than a temporary inconvenience.',
  },
  {
    id: 'ah-2',
    category: 'Argument & Hedging',
    term: 'yield long-term dividends',
    ru: 'приносить долгосрочную отдачу',
    band6: 'be good in the long run',
    example: 'Preventive healthcare funding tends to yield substantial long-term dividends.',
  },
  {
    id: 'ah-3',
    category: 'Argument & Hedging',
    term: 'be outweighed by',
    ru: 'перевешиваться (чем-либо)',
    band6: 'be less important than',
    example: 'The upfront construction costs are clearly outweighed by decades of lower emissions.',
  },
  {
    id: 'ah-4',
    category: 'Argument & Hedging',
    term: 'a compelling case can be made for',
    ru: 'существуют веские доводы в пользу',
    band6: 'there are good reasons for',
    example: 'A compelling case can be made for combining academic rigour with practical skills.',
  },
  {
    id: 'ah-5',
    category: 'Argument & Hedging',
    term: 'counterproductive in the long run',
    ru: 'контрпродуктивный в долгосрочной перспективе',
    band6: 'makes things worse later',
    example: 'Widening arterial roads often proves counterproductive in the long run due to induced demand.',
  },
  {
    id: 'ah-6',
    category: 'Argument & Hedging',
    term: 'warrant targeted intervention',
    ru: 'требовать адресного вмешательства',
    band6: 'need the government to act',
    example: 'Acute housing shortages warrant targeted intervention from municipal authorities.',
  },
];
