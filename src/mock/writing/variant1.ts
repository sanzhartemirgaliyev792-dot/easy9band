import type { WritingVariant } from './types';

export const WRITING_VARIANT_1: WritingVariant = {
  id: 'w1',
  title: 'Academic Writing — Variant 1',
  durationMinutes: 60,

  task1: {
    prompt: `The bar chart below shows residential solar electricity output (in terawatt-hours, TWh) in four European countries between 2005 and 2020.

Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`,
    imageSrc: '/mock/writing/v1-task1.svg',
    imageAlt: 'Bar chart: Residential solar electricity output in four European countries, 2005–2020',
    dataText: `Chart: Residential solar electricity output (TWh), 2005–2020.
Country | 2005 | 2010 | 2015 | 2020
Germany | 2 | 12 | 39 | 49
Spain | 1 | 7 | 14 | 21
Italy | 0.5 | 5 | 23 | 25
Netherlands | 0.4 | 1 | 8 | 17`,
  },

  task2: {
    prompt: `Write about the following topic:

Some people believe that schools should focus mainly on academic subjects such as mathematics and science, while others argue that practical life skills, such as financial management and communication, are equally important.

Discuss both these views and give your own opinion.`,
  },
};
export const VARIANT_1 = WRITING_VARIANT_1;
