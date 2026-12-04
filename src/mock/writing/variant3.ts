import type { WritingVariant } from './types';

export const WRITING_VARIANT_3: WritingVariant = {
  id: 'w3',
  title: 'Academic Writing — Variant 3',
  durationMinutes: 60,

  task1: {
    prompt: `The pie charts below compare the average household expenditure across six categories in a European country in 1975 and 2025.

Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`,
    imageSrc: '/mock/writing/v3-task1.svg',
    imageAlt: 'Pie charts: Average household expenditure in Country X in 1975 and 2025',
    dataText: `Two pie charts: Average household expenditure in Country X, 1975 and 2025 (% of total spending).
Category | 1975 | 2025
Food & Drink | 34% | 15%
Housing & Utilities | 22% | 33%
Clothing & Footwear | 14% | 6%
Transport | 12% | 18%
Leisure & Entertainment | 10% | 17%
Healthcare & Other | 8% | 11%`,
  },

  task2: {
    prompt: `Write about the following topic:

In recent years, remote and hybrid working arrangements have become standard practice for many office-based companies.

Do the advantages of this trend outweigh the disadvantages?`,
  },
};
