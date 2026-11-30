import type { WritingVariant } from './types';

export const WRITING_VARIANT_1: WritingVariant = {
  id: 'w1',
  title: 'Academic Writing — Variant 1',
  durationMinutes: 60,

  task1: {
    prompt: `The chart below shows the total number of minutes (in billions) of telephone calls in the UK, divided into three categories, from 1995-2002.

Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`,
    imageSrc: '/mock/writing/v1-task1.png',
    imageAlt: 'Bar chart: UK telephone calls by category, 1995-2002',
    // Значения считаны с графика приблизительно (±1-2). Проверьте и поправьте при необходимости.
    dataText: `Chart: UK telephone calls, by category, 1995-2002. Total minutes, in billions.
Year | Local - fixed line | National and international - fixed line | Mobiles (all calls)
1995 | 72 | 37 | 3
1996 | 79 | 41 | 5
1997 | 85 | 45 | 7
1998 | 89 | 48 | 9
1999 | 90 | 50 | 13
2000 | 85 | 56 | 24
2001 | 79 | 60 | 39
2002 | 72 | 61 | 45`,
  },

  task2: {
    prompt: `Write about the following topic:

Some people believe that schools should focus mainly on academic subjects such as mathematics and science, while others argue that practical life skills, such as financial management and communication, are equally important.

Discuss both these views and give your own opinion.`,
  },
};
export const VARIANT_1 = WRITING_VARIANT_1;
