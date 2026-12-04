import type { WritingVariant } from './types';

export const WRITING_VARIANT_4: WritingVariant = {
  id: 'w4',
  title: 'Academic Writing — Variant 4',
  durationMinutes: 60,

  task1: {
    prompt: `The diagram below shows how geothermal energy is used to produce electricity.

Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`,
    imageSrc: '/mock/writing/v4-task1.svg',
    imageAlt: 'Process diagram: How geothermal energy is used to produce electricity',
    dataText: `Process diagram: How geothermal energy is used to produce electricity (5 sequential stages).
Stage 1: Cold water stored in a surface tank is pumped down underground through a vertical injection well (4.5 km deep).
Stage 2: At 4.5 km depth in the geothermal zone, the cold water passes through fractured hot rocks and heats up.
Stage 3: The heated water is pumped back up to the surface through a production well.
Stage 4: On the surface, the hot water enters a condenser which produces steam; the steam drives a turbine.
Stage 5: The spinning turbine powers a generator, which produces electricity and transmits it to the power grid.`,
  },

  task2: {
    prompt: `Write about the following topic:

Human economic activity has led to a rapid decline in global biodiversity and the destruction of natural habitats.

What are the main causes of this problem, and what measures can governments and individuals take to address it?`,
  },
};
