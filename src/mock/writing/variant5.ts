import type { WritingVariant } from './types';

export const WRITING_VARIANT_5: WritingVariant = {
  id: 'w5',
  title: 'Academic Writing — Variant 5',
  durationMinutes: 60,

  task1: {
    prompt: `The two maps below show the village of Meadowford in 1990 and its layout after redevelopment in 2025.

Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`,
    imageSrc: '/mock/writing/v5-task1.svg',
    imageAlt: 'Maps: Village of Meadowford in 1990 and 2025',
    dataText: `Map comparison: The village of Meadowford in 1990 vs 2025 (Main Road runs west-to-east through the centre; River Meadow flows diagonally across the south-east).
Changes from 1990 to 2025:
- North-west: Farmland in 1990 was replaced by a new Housing Estate in 2025.
- North-east: Woods in 1990 were converted into a Public Park with walking paths in 2025.
- North of Main Road (centre): The Corner Shop was replaced by a Supermarket & Car Park; the small School was expanded and a Sports Hall was added.
- South-west: The small cluster of Houses was expanded into a larger residential area; the Post Office was replaced by a Health Centre.
- South-east (by River Meadow): The Old Mill was converted into a Hotel & Café; a new riverside Pedestrian Path was built along the northern bank of River Meadow.`,
  },

  task2: {
    prompt: `Write about the following topic:

In many countries, young adults increasingly choose to rent accommodation rather than buy their own homes.

Why is this happening, and do you think this is a positive or negative development?`,
  },
};
