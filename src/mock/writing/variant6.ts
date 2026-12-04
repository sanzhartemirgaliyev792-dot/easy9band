import type { WritingVariant } from './types';

export const WRITING_VARIANT_6: WritingVariant = {
  id: 'w6',
  title: 'Academic Writing — Variant 6',
  durationMinutes: 60,

  task1: {
    prompt: `The table below shows the percentage of undergraduate and postgraduate students satisfied with four university services, while the bar chart compares average weekly study hours across four faculties.

Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`,
    imageSrc: '/mock/writing/v6-task1.svg',
    imageAlt: 'Table and Bar Chart: University student satisfaction and weekly study hours by faculty',
    dataText: `Table: Student satisfaction with university services (%)
Service / Facility | Undergraduate (%) | Postgraduate (%)
Teaching Quality | 84% | 89%
Library Resources | 78% | 91%
IT & Online Portal | 72% | 68%
Campus Accommodation | 61% | 54%

Bar Chart: Average weekly study hours by faculty (hours/week)
Faculty | Independent study | Lectures & Labs
Medicine | 26 | 22
Engineering | 21 | 19
Business | 15 | 12
Humanities | 19 | 10`,
  },

  task2: {
    prompt: `Write about the following topic:

Artificial intelligence translation tools are now widely used in international travel, business, and education, reducing the need for people to learn foreign languages.

Is this a positive or negative development?`,
  },
};
