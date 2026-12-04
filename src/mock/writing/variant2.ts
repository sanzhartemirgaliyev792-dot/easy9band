import type { WritingVariant } from './types';

export const WRITING_VARIANT_2: WritingVariant = {
  id: 'w2',
  title: 'Academic Writing — Variant 2',
  durationMinutes: 60,

  task1: {
    prompt: `The line graph below shows global primary energy consumption by source from 1990 to 2025.

Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`,
    imageSrc: '/mock/writing/v2-task1.svg',
    imageAlt: 'Line graph: Global primary energy consumption by source, 1990-2025',
    dataText: `Line graph: Global primary energy consumption by source, 1990–2025 (thousand TWh).
Year | Oil | Coal | Natural Gas | Renewables (incl. Hydro) | Nuclear
1990 | 38 | 26 | 22 | 7 | 6
1995 | 40 | 27 | 24 | 8 | 7
2000 | 43 | 29 | 27 | 9 | 8
2005 | 46 | 36 | 31 | 10 | 8
2010 | 48 | 42 | 35 | 13 | 8
2015 | 51 | 45 | 39 | 17 | 7
2020 | 49 | 44 | 43 | 23 | 8
2025 | 53 | 43 | 47 | 31 | 9`,
  },

  task2: {
    prompt: `Write about the following topic:

In many major cities, traffic congestion is a growing problem. Some people argue that the best solution is to invest heavily in public transport, while others believe that building wider roads and expanding highways is more effective.

To what extent do you agree or disagree with investing in public transport as the best solution?`,
  },
};
