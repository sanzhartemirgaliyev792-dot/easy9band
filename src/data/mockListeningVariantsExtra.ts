import type { ListeningSection } from './testTypes.js';

export const MOCK_LISTENING_V3_AUDIO_SRC = '/mock/listening/mock-test-3.mp3';
export const MOCK_LISTENING_V4_AUDIO_SRC = '/mock/listening/mock-test-4.mp3';
export const MOCK_LISTENING_V5_AUDIO_SRC = '/mock/listening/mock-test-5.mp3';
export const MOCK_LISTENING_V6_AUDIO_SRC = '/mock/listening/mock-test-6.mp3';

// ============================================================================
// VARIANT 3 — Oakridge Leisure · Riverside Campus · Microclimates · Deep-Sea
// ============================================================================

export const MOCK_LISTENING_V3_SECTIONS: ListeningSection[] = [
  {
    id: 's1',
    title: 'Part 1',
    context: 'Oakridge Sports & Leisure Centre · Membership Enquiry (Questions 1–10)',
    speakers: { Receptionist: 'female', Callum: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.',
        questions: [
          { n: 1, text: 'Applicant surname: Callum _____', answer: 'Whitaker' },
          {
            n: 2,
            text: 'Address: 48 _____ Road',
            answer: 'Bramley',
          },
          {
            n: 3,
            text: 'Postcode: _____',
            answer: 'OX2 7LP',
            accept: ['OX27LP'],
          },
          {
            n: 4,
            text: 'Preferred swimming slot: _____',
            answer: 'Tuesday evenings',
            accept: ['Tuesday evening', 'Tuesday'],
          },
          {
            n: 5,
            text: 'Monthly off-peak membership fee: £ _____',
            answer: '38',
            accept: ['38.00', '£38', 'thirty-eight'],
          },
        ],
      },
      {
        type: 'gap',
        instruction: 'Complete the notes below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.',
        questions: [
          {
            n: 6,
            text: 'Medical note: previous _____ injury',
            answer: 'ankle',
          },
          {
            n: 7,
            text: 'Induction booked with: a _____',
            answer: 'personal trainer',
            accept: ['fitness trainer', 'trainer'],
          },
          {
            n: 8,
            text: 'Changing-room lockers require: a _____',
            answer: 'pound coin',
            accept: ['£1 coin', '1 pound coin'],
          },
          {
            n: 9,
            text: 'Car park free for members up to: _____ hours',
            answer: 'two',
            accept: ['2'],
          },
          {
            n: 10,
            text: 'Collect membership card from: _____',
            answer: 'main reception',
            accept: ['reception', 'reception desk', 'front desk'],
          },
        ],
      },
    ],
  },
  {
    id: 's2',
    title: 'Part 2',
    context: 'Riverside University Open Day · Visitor Briefing & Campus Map (Questions 11–20)',
    speakers: { Coordinator: 'male' },
    images: [
      {
        title: 'Карта кампуса · Questions 15–20',
        src: '/mock/listening/campus-map.svg',
        alt: 'Section 2 Questions 15-20: Riverside University Campus Open Day Map',
      },
    ],
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 11,
            text: "Why has the Vice-Chancellor's morning welcome talk been moved?",
            options: [
              'a larger crowd than expected registered',
              'the main auditorium roof is being repaired',
              'new projection screens are still being fitted',
            ],
            answer: 'B',
          },
          {
            n: 12,
            text: 'How often do the free shuttle buses depart from Main Gate today?',
            options: ['every 10 minutes', 'every 15 minutes', 'every 20 minutes'],
            answer: 'A',
          },
          {
            n: 13,
            text: 'Visitors wanting to join a robotics lab tour must first',
            options: [
              'show photo identification at the door',
              'wear closed-toe shoes provided inside',
              'put their name on the department sign-up sheet',
            ],
            answer: 'C',
          },
          {
            n: 14,
            text: 'What is included free of charge with an Open Day wristband?',
            options: [
              'a hot lunch in the dining hall',
              'hot drinks from outdoor kiosks',
              'printed subject booklets',
            ],
            answer: 'B',
          },
        ],
      },
      {
        type: 'match',
        instruction: 'Label the map. Write the correct letter, A–H, next to Questions 15–20.',
        choices: [
          { key: 'A', label: 'Location A on the map' },
          { key: 'B', label: 'Location B on the map' },
          { key: 'C', label: 'Location C on the map' },
          { key: 'D', label: 'Location D on the map' },
          { key: 'E', label: 'Location E on the map' },
          { key: 'F', label: 'Location F on the map' },
          { key: 'G', label: 'Location G on the map' },
          { key: 'H', label: 'Location H on the map' },
        ],
        questions: [
          { n: 15, text: 'Engineering Pavilion', answer: 'F' },
          { n: 16, text: 'Student Union Café', answer: 'D' },
          { n: 17, text: 'Admissions Helpdesk', answer: 'H' },
          { n: 18, text: 'University Boathouse', answer: 'E' },
          { n: 19, text: 'Medical & Quiet Room', answer: 'C' },
          { n: 20, text: 'Arts & Media Hall', answer: 'B' },
        ],
      },
    ],
  },
  {
    id: 's3',
    title: 'Part 3',
    context: 'Geography Tutorial · Urban Microclimate Fieldwork (Questions 21–30)',
    speakers: { 'Dr Patel': 'female', Noah: 'male' },
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 21,
            text: 'Why did Noah originally select those three inner-city parks?',
            options: [
              'they received similar numbers of visitors',
              'they differed sharply in tree canopy density',
              'they lay at equal distances from the university',
            ],
            answer: 'B',
          },
          {
            n: 22,
            text: 'What problem occurred with the portable temperature loggers?',
            options: [
              'two sensors were shaded unevenly around midday',
              'cold rain drained the batteries overnight',
              'park visitors accidentally moved one tripod',
            ],
            answer: 'A',
          },
          {
            n: 23,
            text: 'Noah and Dr Patel agree that the afternoon humidity rise was caused by',
            options: [
              'light afternoon drizzle',
              'heat released from surrounding paving',
              'evaporation from a nearby ornamental fountain',
            ],
            answer: 'C',
          },
          {
            n: 24,
            text: 'Why does Dr Patel advise against adding satellite thermal maps?',
            options: [
              'the university lacks a software licence',
              'the pixel resolution is too coarse for small parks',
              'no cloud-free images exist from his survey week',
            ],
            answer: 'B',
          },
          {
            n: 25,
            text: 'What will Noah emphasise most in his seminar presentation?',
            options: [
              'hourly differences between shaded and sunlit paths',
              'interviews with municipal park gardeners',
              'comparisons with historic ten-year averages',
            ],
            answer: 'A',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          'What revision do Noah and Dr Patel agree on for each part of his report? Choose FIVE answers from the box and write the correct letter, A–G.',
        choices: [
          { key: 'A', label: 'shorten the historical background' },
          { key: 'B', label: 'insert error-bar charts' },
          { key: 'C', label: 'clarify the sensor calibration steps' },
          { key: 'D', label: 'move raw tables to an appendix' },
          { key: 'E', label: 'collect extra night-time readings' },
          { key: 'F', label: 'expand the planning recommendations' },
          { key: 'G', label: 'recount nearby street traffic' },
        ],
        questions: [
          { n: 26, text: 'Literature review', answer: 'A' },
          { n: 27, text: 'Equipment setup', answer: 'C' },
          { n: 28, text: 'Results graphs', answer: 'B' },
          { n: 29, text: 'Data tables', answer: 'D' },
          { n: 30, text: 'Conclusion', answer: 'F' },
        ],
      },
    ],
  },
  {
    id: 's4',
    title: 'Part 4',
    context: 'Marine Science Lecture · Deep-Sea Polymetallic Nodules (Questions 31–40)',
    speakers: { Lecturer: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the notes below. Write ONE WORD ONLY for each answer.',
        questions: [
          {
            n: 31,
            text: 'Potato-sized nodules sit scattered across flat _____ plains in the Pacific.',
            answer: 'mud',
          },
          {
            n: 32,
            text: 'Each lump concentrates cobalt, nickel, copper, and _____ used in electronics and alloys.',
            answer: 'manganese',
          },
          {
            n: 33,
            text: 'Nodules grow barely a few _____ every million years around shells or teeth.',
            answer: 'millimetres',
            accept: ['millimeters'],
          },
          {
            n: 34,
            text: 'Collector vehicles and riser pipes stir up lingering clouds of fine _____',
            answer: 'sediment',
          },
          {
            n: 35,
            text: 'Suspended plumes drift far beyond mining strips and bury fragile glass-like _____',
            answer: 'sponges',
          },
          {
            n: 36,
            text: 'Continuous low-frequency vessel noise could interfere with long-distance whale _____',
            answer: 'navigation',
          },
          {
            n: 37,
            text: 'Abyssal creatures depend on scarce flakes of marine _____ drifting down from above.',
            answer: 'snow',
          },
          {
            n: 38,
            text: 'Mining supporters argue seabed ores avoid the heavy _____ caused by rainforest mines.',
            answer: 'deforestation',
          },
          {
            n: 39,
            text: 'Automakers adopting iron-based _____ are cutting industrial demand for cobalt.',
            answer: 'batteries',
          },
          {
            n: 40,
            text: 'Over two dozen nations have called for an international _____ pending environmental safeguards.',
            answer: 'moratorium',
            accept: ['pause', 'ban'],
          },
        ],
      },
    ],
  },
];

// ============================================================================
// VARIANT 4 — Meadowbrook Farm · Kewfield Gardens · Bilingualism · Geothermal
// ============================================================================

export const MOCK_LISTENING_V4_SECTIONS: ListeningSection[] = [
  {
    id: 's1',
    title: 'Part 1',
    context: 'Meadowbrook Organic Farm · Seasonal Veg Box Enquiry (Questions 1–10)',
    speakers: { Hannah: 'female', Tom: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the order form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.',
        questions: [
          { n: 1, text: 'Customer name: Tom _____', answer: 'Fletcher' },
          {
            n: 2,
            text: 'Street address: 19 _____ Close',
            answer: 'Hawthorn',
          },
          {
            n: 3,
            text: 'Postcode: _____',
            answer: 'BA12 6NR',
            accept: ['BA126NR'],
          },
          {
            n: 4,
            text: 'Box size selected: _____',
            answer: 'medium',
          },
          {
            n: 5,
            text: 'Discounted weekly price: £ _____',
            answer: '24',
            accept: ['24.00', '£24', 'twenty-four'],
          },
        ],
      },
      {
        type: 'gap',
        instruction: 'Complete the delivery notes below. Write NO MORE THAN TWO WORDS for each answer.',
        questions: [
          {
            n: 6,
            text: 'Delivery day for his neighbourhood: _____',
            answer: 'Thursday',
            accept: ['Thursdays'],
          },
          {
            n: 7,
            text: 'Item permanently excluded from box: _____',
            answer: 'mushrooms',
            accept: ['mushroom'],
          },
          {
            n: 8,
            text: 'Additional weekly item ordered: fresh _____',
            answer: 'eggs',
          },
          {
            n: 9,
            text: 'Driver instruction: leave crate inside the _____',
            answer: 'wooden porch',
            accept: ['porch', 'front porch'],
          },
          {
            n: 10,
            text: 'Chosen payment method: _____',
            answer: 'direct debit',
          },
        ],
      },
    ],
  },
  {
    id: 's2',
    title: 'Part 2',
    context: 'Kewfield Botanical Gardens · Visitor Orientation & Map (Questions 11–20)',
    speakers: { Guide: 'female' },
    images: [
      {
        title: 'Карта ботанического сада · Questions 15–20',
        src: '/mock/listening/botanical-map.svg',
        alt: 'Section 2 Questions 15-20: Kewfield Botanical Gardens Visitor Map',
      },
    ],
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 11,
            text: 'Why is the Victorian Palm House closed for restoration this season?',
            options: [
              'winter storms cracked several roof panes',
              'the underground heating pipes corroded',
              'heavy flooding weakened the stone floor',
            ],
            answer: 'A',
          },
          {
            n: 12,
            text: 'Guides suggest visiting the Alpine Rockery before midday because',
            options: [
              'fewer school groups pass through',
              'overhead mist sprayers turn off at noon',
              'many delicate flowers close in afternoon warmth',
            ],
            answer: 'C',
          },
          {
            n: 13,
            text: 'Where are camera tripods strictly prohibited?',
            options: [
              'along the Rose Terrace',
              'inside the Butterfly House',
              'across the Sculpture Meadow',
            ],
            answer: 'B',
          },
          {
            n: 14,
            text: 'When does the afternoon guided walk leave the Ticket Pavilion?',
            options: ['1.45 p.m.', '2.15 p.m.', '3.00 p.m.'],
            answer: 'B',
          },
        ],
      },
      {
        type: 'match',
        instruction: 'Label the map. Write the correct letter, A–H, next to Questions 15–20.',
        choices: [
          { key: 'A', label: 'Location A on the map' },
          { key: 'B', label: 'Location B on the map' },
          { key: 'C', label: 'Location C on the map' },
          { key: 'D', label: 'Location D on the map' },
          { key: 'E', label: 'Location E on the map' },
          { key: 'F', label: 'Location F on the map' },
          { key: 'G', label: 'Location G on the map' },
          { key: 'H', label: 'Location H on the map' },
        ],
        questions: [
          { n: 15, text: 'Herb & Tea Garden', answer: 'H' },
          { n: 16, text: 'Ancient Oak Trailhead', answer: 'B' },
          { n: 17, text: 'Bamboo Grove', answer: 'A' },
          { n: 18, text: 'Glasshouse Conservatory', answer: 'D' },
          { n: 19, text: 'Japanese Courtyard', answer: 'F' },
          { n: 20, text: 'Seed Bank Exhibition', answer: 'G' },
        ],
      },
    ],
  },
  {
    id: 's3',
    title: 'Part 3',
    context: 'Psycholinguistics Seminar · Childhood Bilingualism Study (Questions 21–30)',
    speakers: { Liam: 'male', Priya: 'female' },
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 21,
            text: 'What surprised Priya most during her parent interviews?',
            options: [
              'how rarely families mixed two languages',
              'how heavily parents relied on phone apps',
              'how many feared early vocabulary delays',
            ],
            answer: 'C',
          },
          {
            n: 22,
            text: 'Why does Liam feel the picture-card story task worked so well?',
            options: [
              'it removed pressure to read printed words',
              'children finished it in under five minutes',
              'younger children copied older partners',
            ],
            answer: 'A',
          },
          {
            n: 23,
            text: 'What technical issue spoiled three pilot recordings?',
            options: [
              'tablet screens froze mid-session',
              'corridor noise blurred response timings',
              'microphones ran out of charge',
            ],
            answer: 'B',
          },
          {
            n: 24,
            text: "Both students disagree with Dr Chen's recommendation to",
            options: [
              'double the overall sample size',
              'remove the rural nursery group',
              'switch to testing older teenagers',
            ],
            answer: 'B',
          },
          {
            n: 25,
            text: 'What unexpected result appeared in the card-sorting puzzle?',
            options: [
              'bilingual children switched rules more smoothly',
              'monolingual children recalled slightly more nouns',
              'evening tiredness affected both groups equally',
            ],
            answer: 'A',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          'Which approach or tool do Liam and Priya agree to use for each stage? Choose FIVE answers from the box and write the correct letter, A–G.',
        choices: [
          { key: 'A', label: 'consult municipal nursery lists' },
          { key: 'B', label: 'collect signed clinic letters' },
          { key: 'C', label: 'slow playback speed manually' },
          { key: 'D', label: 'send a brief parent follow-up form' },
          { key: 'E', label: 'borrow noise-cancelling headsets' },
          { key: 'F', label: 'colour-code transcripts by language' },
          { key: 'G', label: 'exclude incomplete pilot trials' },
        ],
        questions: [
          { n: 26, text: 'Recruiting four-year-olds', answer: 'A' },
          { n: 27, text: 'Fixing audio interference', answer: 'E' },
          { n: 28, text: 'Marking language switches', answer: 'F' },
          { n: 29, text: 'Estimating home exposure', answer: 'D' },
          { n: 30, text: 'Final dataset cleaning', answer: 'G' },
        ],
      },
    ],
  },
  {
    id: 's4',
    title: 'Part 4',
    context: 'Earth Sciences Lecture · Next-Generation Geothermal Power (Questions 31–40)',
    speakers: { Lecturer: 'female' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the notes below. Write ONE WORD ONLY for each answer.',
        questions: [
          {
            n: 31,
            text: 'Conventional plants rely on volcanic hotspots holding pressurised underground _____',
            answer: 'steam',
          },
          {
            n: 32,
            text: 'Enhanced systems bore two parallel _____ several kilometres into hot granite.',
            answer: 'wells',
          },
          {
            n: 33,
            text: 'Hydraulic pressure forces open microscopic _____ across rock to absorb heat.',
            answer: 'fractures',
            accept: ['cracks'],
          },
          {
            n: 34,
            text: 'Unlike solar or wind, geothermal generates continuous baseload _____ year-round.',
            answer: 'electricity',
            accept: ['power'],
          },
          {
            n: 35,
            text: 'Early projects stalled in the 1970s because abrasive granite ruined standard metal _____',
            answer: 'drills',
            accept: ['bits'],
          },
          {
            n: 36,
            text: 'Diamond cutters and millimetre-wave beams now penetrate rapidly through hard rock _____',
            answer: 'layers',
          },
          {
            n: 37,
            text: 'Sensor grids watch nearby communities for imperceptible micro-seismic _____',
            answer: 'tremors',
            accept: ['quakes', 'earthquakes'],
          },
          {
            n: 38,
            text: 'Sealed underground pipes recycle fluid like an inverted _____, avoiding water loss.',
            answer: 'radiator',
          },
          {
            n: 39,
            text: 'Warm discharge water is piped directly into _____ for winter crop production.',
            answer: 'greenhouses',
          },
          {
            n: 40,
            text: 'New subterranean wells can often plug into grid substations beside old _____ plants.',
            answer: 'coal',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// VARIANT 5 — Harbourside Hotel · Maritime Festival · Bio-Packaging · Rewilding
// ============================================================================

export const MOCK_LISTENING_V5_SECTIONS: ListeningSection[] = [
  {
    id: 's1',
    title: 'Part 1',
    context: 'Harbourside Conference Hotel · Corporate Booking Amendment (Questions 1–10)',
    speakers: { Claire: 'female', Martin: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the booking notes below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.',
        questions: [
          { n: 1, text: 'Contact surname: Martin _____', answer: 'Kowalski' },
          {
            n: 2,
            text: 'Company name: _____ Partners',
            answer: 'Northbridge',
          },
          {
            n: 3,
            text: 'Booking reference: _____',
            answer: 'HB-409',
            accept: ['HB409', 'HB 409'],
          },
          {
            n: 4,
            text: 'Confirmed arrival date: _____ October',
            answer: '17',
            accept: ['17th', 'seventeenth'],
          },
          {
            n: 5,
            text: 'Negotiated room rate per night: £ _____',
            answer: '115',
            accept: ['115.00', '£115'],
          },
        ],
      },
      {
        type: 'gap',
        instruction: 'Complete the conference details below. Write NO MORE THAN TWO WORDS for each answer.',
        questions: [
          {
            n: 6,
            text: 'Meeting suite reserved: the _____ Room',
            answer: 'Compass',
          },
          {
            n: 7,
            text: 'Requested seating arrangement: _____',
            answer: 'boardroom',
          },
          {
            n: 8,
            text: 'Additional AV equipment required: a _____',
            answer: 'wireless microphone',
            accept: ['microphone'],
          },
          {
            n: 9,
            text: 'Afternoon snack upgrade: fresh _____',
            answer: 'fruit skewers',
            accept: ['fruit'],
          },
          {
            n: 10,
            text: 'Coach drop-off area: outside the _____',
            answer: 'east entrance',
            accept: ['east door'],
          },
        ],
      },
    ],
  },
  {
    id: 's2',
    title: 'Part 2',
    context: 'Portsmouth Maritime Festival · Dockside Orientation & Map (Questions 11–20)',
    speakers: { Organiser: 'male' },
    images: [
      {
        title: 'Карта фестиваля · Questions 15–20',
        src: '/mock/listening/festival-map.svg',
        alt: 'Section 2 Questions 15-20: Portsmouth Maritime Festival Grounds Map',
      },
    ],
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 11,
            text: "What makes this year's Tall Ship Gathering unusual?",
            options: [
              'a new harbour channel allows larger hulls',
              'vintage seaplanes will land in the bay',
              'three wooden vessels open for evening tours',
            ],
            answer: 'C',
          },
          {
            n: 12,
            text: 'Children under twelve joining the rope-knotting workshop must',
            options: [
              'attend together with an adult',
              'reserve a place on the festival app',
              'pay a £3 rope materials fee',
            ],
            answer: 'A',
          },
          {
            n: 13,
            text: 'If heavy rain develops this afternoon, sea-shanty choirs will move to',
            options: [
              'the Old Customs Hall',
              'the Covered Rope Shed',
              'the Harbour Gate marquee',
            ],
            answer: 'B',
          },
          {
            n: 14,
            text: 'Which item is NOT permitted on board historic ship decks?',
            options: [
              'metal water bottles',
              'digital cameras',
              'large pushchairs',
            ],
            answer: 'C',
          },
        ],
      },
      {
        type: 'match',
        instruction: 'Label the map. Write the correct letter, A–H, next to Questions 15–20.',
        choices: [
          { key: 'A', label: 'Location A on the map' },
          { key: 'B', label: 'Location B on the map' },
          { key: 'C', label: 'Location C on the map' },
          { key: 'D', label: 'Location D on the map' },
          { key: 'E', label: 'Location E on the map' },
          { key: 'F', label: 'Location F on the map' },
          { key: 'G', label: 'Location G on the map' },
          { key: 'H', label: 'Location H on the map' },
        ],
        questions: [
          { n: 15, text: 'Tall Ship Boarding Berth', answer: 'B' },
          { n: 16, text: "Sailors' Craft Market", answer: 'C' },
          { n: 17, text: 'Lifeboat Rescue Display', answer: 'A' },
          { n: 18, text: 'Street Food Court', answer: 'H' },
          { n: 19, text: 'Sea-Shanty Stage', answer: 'D' },
          { n: 20, text: 'Maritime Photo Tent', answer: 'F' },
        ],
      },
    ],
  },
  {
    id: 's3',
    title: 'Part 3',
    context: 'Materials Engineering Project · Seaweed Bio-Packaging (Questions 21–30)',
    speakers: { Maya: 'female', Sam: 'male' },
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 21,
            text: 'Why did Maya and Sam switch from maize starch to brown kelp?',
            options: [
              'kelp needs no freshwater irrigation to cultivate',
              'kelp wrappers survive much higher oven temperatures',
              'maize starch prices doubled last semester',
            ],
            answer: 'A',
          },
          {
            n: 22,
            text: 'What caused finished sample sheets to tear unevenly during stretching?',
            options: [
              'blunt laboratory blender blades',
              'excess plant glycerol in the mix',
              'uneven airflow inside the drying oven',
            ],
            answer: 'C',
          },
          {
            n: 23,
            text: 'What main concern did local sandwich shops raise about the wrappers?',
            options: [
              'a faint coastal smell',
              'softening from cold condensation',
              'lack of glossy colour printing',
            ],
            answer: 'B',
          },
          {
            n: 24,
            text: 'How will Sam test biodegradability next month?',
            options: [
              'in domestic garden compost bins',
              'in warm seawater aquarium tanks',
              'under soil beside the engineering block',
            ],
            answer: 'A',
          },
          {
            n: 25,
            text: 'Both students think their supervisor Dr Evans is overly optimistic about',
            options: [
              'supermarket buyer demand',
              'patent application speed',
              'lowering production costs quickly',
            ],
            answer: 'C',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          'What specific problem did each laboratory stage cause? Choose FIVE answers from the box and write the correct letter, A–G.',
        choices: [
          { key: 'A', label: 'uneven sheet thickness' },
          { key: 'B', label: 'slow filtration drainage' },
          { key: 'C', label: 'ambient humidity uptake' },
          { key: 'D', label: 'sticking to glass trays' },
          { key: 'E', label: 'colour fading in sunlight' },
          { key: 'F', label: 'inaccurate balance readings' },
          { key: 'G', label: 'excessive surface foaming' },
        ],
        questions: [
          { n: 26, text: 'Rinsing harvested kelp', answer: 'B' },
          { n: 27, text: 'Mixing heated gel', answer: 'G' },
          { n: 28, text: 'Casting liquid layers', answer: 'A' },
          { n: 29, text: 'Peeling dried sheets', answer: 'D' },
          { n: 30, text: 'Storing finished pouches', answer: 'C' },
        ],
      },
    ],
  },
  {
    id: 's4',
    title: 'Part 4',
    context: 'Urban Ecology Lecture · Urban Rewilding & Wildlife Corridors (Questions 31–40)',
    speakers: { Lecturer: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the lecture notes below. Write ONE WORD ONLY for each answer.',
        questions: [
          {
            n: 31,
            text: 'Busy roads and brick walls trap ground wildlife inside disconnected green _____',
            answer: 'islands',
          },
          {
            n: 32,
            text: 'Unmown roadside verges sown with clover and daisies create corridors for wild _____',
            answer: 'pollinators',
            accept: ['bees', 'insects'],
          },
          {
            n: 33,
            text: 'Shrub-planted wildlife _____ spanning motorways let foxes and badgers cross safely.',
            answer: 'bridges',
            accept: ['overpasses'],
          },
          {
            n: 34,
            text: 'Allowing storm-felled logs to decay naturally shelters specialised wood-boring _____',
            answer: 'beetles',
          },
          {
            n: 35,
            text: 'Tangled riverbanks and wetland reedbeds act like giant living _____ during storms.',
            answer: 'sponges',
          },
          {
            n: 36,
            text: 'Bioacoustics arrays confirm city songbirds raise their territorial song _____ near traffic.',
            answer: 'pitch',
            accept: ['frequency'],
          },
          {
            n: 37,
            text: 'Unannounced meadow trials drew complaints blaming budget cuts and municipal _____',
            answer: 'neglect',
          },
          {
            n: 38,
            text: 'Mowing tidy borders and installing wooden _____ explaining ecological goals boosted support.',
            answer: 'signs',
            accept: ['boards', 'plaques'],
          },
          {
            n: 39,
            text: 'Trained local volunteers walk dusk transects recording echolocation calls of nocturnal _____',
            answer: 'bats',
          },
          {
            n: 40,
            text: 'Lasting biodiversity depends on linking parks, roofs, and gardens into one continuous _____',
            answer: 'network',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// VARIANT 6 — St Jude's Gallery · Eco-Village · Arctic Permafrost · Acoustics
// ============================================================================

export const MOCK_LISTENING_V6_SECTIONS: ListeningSection[] = [
  {
    id: 's1',
    title: 'Part 1',
    context: "St Jude's Community Art Gallery · Ceramics Course Booking (Questions 1–10)",
    speakers: { Sophie: 'female', David: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the booking form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.',
        questions: [
          { n: 1, text: 'Student surname: David _____', answer: 'Pendleton' },
          {
            n: 2,
            text: 'Mobile number: 07700 900 _____',
            answer: '482',
          },
          {
            n: 3,
            text: 'Home address: 31 _____ Lane',
            answer: 'Sycamore',
          },
          {
            n: 4,
            text: 'Course start date: _____ November',
            answer: '9',
            accept: ['9th', 'ninth'],
          },
          {
            n: 5,
            text: 'Full 6-week fee including clay: £ _____',
            answer: '145',
            accept: ['145.00', '£145'],
          },
        ],
      },
      {
        type: 'gap',
        instruction: 'Complete the course notes below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.',
        questions: [
          {
            n: 6,
            text: 'Classes held in: Studio _____',
            answer: 'Four',
            accept: ['4'],
          },
          {
            n: 7,
            text: 'Item participant should bring: an _____',
            answer: 'old apron',
            accept: ['apron'],
          },
          {
            n: 8,
            text: 'Kiln glazing takes up to: _____',
            answer: 'ten days',
            accept: ['10 days'],
          },
          {
            n: 9,
            text: 'Evening tea and cake served in: the _____',
            answer: 'courtyard café',
            accept: ['courtyard cafe', 'café', 'cafe'],
          },
          {
            n: 10,
            text: 'Covered bicycle racks sit behind the: _____',
            answer: 'sculpture garden',
            accept: ['garden'],
          },
        ],
      },
    ],
  },
  {
    id: 's2',
    title: 'Part 2',
    context: 'Cotswold Eco-Village · Guided Tour & Site Map (Questions 11–20)',
    speakers: { Guide: 'female' },
    images: [
      {
        title: 'Карта эко-поселения · Questions 15–20',
        src: '/mock/listening/ecovillage-map.svg',
        alt: 'Section 2 Questions 15-20: Cotswold Eco-Village Site Map',
      },
    ],
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 11,
            text: 'Why are all cottage roofs pitched at a strict 35-degree angle?',
            options: [
              'to speed up winter rainwater collection',
              'to maximise low winter solar-panel output',
              'to satisfy local heritage building rules',
            ],
            answer: 'B',
          },
          {
            n: 12,
            text: 'How is hot water supplied during overcast winter weeks?',
            options: [
              'via deep geothermal heat wells',
              'through backup natural gas mains',
              'from shared woodchip biomass boilers',
            ],
            answer: 'C',
          },
          {
            n: 13,
            text: 'Why are visitors asked not to pick apples in the orchard?',
            options: [
              'residents harvest and press them together',
              'organic sprays were applied yesterday',
              'ground-nesting birds shelter beneath trees',
            ],
            answer: 'A',
          },
          {
            n: 14,
            text: 'What product is available to buy at the visitor shop today?',
            options: [
              'hand-woven woollen blankets',
              'jars of village wildflower honey',
              'wood-fired sourdough loaves',
            ],
            answer: 'B',
          },
        ],
      },
      {
        type: 'match',
        instruction: 'Label the map. Write the correct letter, A–H, next to Questions 15–20.',
        choices: [
          { key: 'A', label: 'Location A on the map' },
          { key: 'B', label: 'Location B on the map' },
          { key: 'C', label: 'Location C on the map' },
          { key: 'D', label: 'Location D on the map' },
          { key: 'E', label: 'Location E on the map' },
          { key: 'F', label: 'Location F on the map' },
          { key: 'G', label: 'Location G on the map' },
          { key: 'H', label: 'Location H on the map' },
        ],
        questions: [
          { n: 15, text: 'Community Bakery', answer: 'B' },
          { n: 16, text: 'Straw-Bale Library', answer: 'D' },
          { n: 17, text: 'Timber Workshop', answer: 'A' },
          { n: 18, text: 'Composting Shed', answer: 'E' },
          { n: 19, text: 'Beekeeping Hives', answer: 'F' },
          { n: 20, text: 'Rainwater Pumping Station', answer: 'G' },
        ],
      },
    ],
  },
  {
    id: 's3',
    title: 'Part 3',
    context: 'Environmental Science Tutorial · Arctic Permafrost Carbon Study (Questions 21–30)',
    speakers: { 'Dr Foster': 'male', Elena: 'female' },
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 21,
            text: 'Why did Elena study northern peatlands instead of rocky tundra ridges?',
            options: [
              'peat stores far greater densities of frozen carbon',
              'peat wetlands lie closer to research airstrips',
              'tundra ridges had already been mapped recently',
            ],
            answer: 'A',
          },
          {
            n: 22,
            text: 'What delayed core extraction during late August?',
            options: [
              'unexpected early snowstorms',
              'corrupted GPS location pins',
              'soft thawed mud jamming the drill casing',
            ],
            answer: 'C',
          },
          {
            n: 23,
            text: 'According to Dr Foster, sudden lake collapse intensifies warming because',
            options: [
              'dark lake water reflects extra sunlight',
              'waterlogged microbes emit potent methane gas',
              'deep bedrock conducts heat upwards rapidly',
            ],
            answer: 'B',
          },
          {
            n: 24,
            text: "Both agree the weakest feature of Elena's draft conference poster is",
            options: [
              'the cross-section diagram of soil layers',
              'the formatting of reference citations',
              'the table of sampling coordinates',
            ],
            answer: 'A',
          },
          {
            n: 25,
            text: 'What will Elena examine during next summer’s return trip?',
            options: [
              'caribou grazing effects on moss cover',
              'how wildfire ash alters annual thaw depth',
              'rates of coastal permafrost bluff erosion',
            ],
            answer: 'B',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          "What does each dataset provide for Elena's thesis? Choose FIVE answers from the box and write the correct letter, A–G.",
        choices: [
          { key: 'A', label: 'multi-year subsurface temperature curves' },
          { key: 'B', label: 'regional winter snow-depth maps' },
          { key: 'C', label: 'ancient preserved plant pollen' },
          { key: 'D', label: 'year-round methane flux readings' },
          { key: 'E', label: 'historical river ice break-up dates' },
          { key: 'F', label: 'high-resolution drone elevation grids' },
          { key: 'G', label: 'summer root penetration depths' },
        ],
        questions: [
          { n: 26, text: 'Borehole loggers', answer: 'A' },
          { n: 27, text: 'Eddy covariance towers', answer: 'D' },
          { n: 28, text: 'Aerial photogrammetry', answer: 'F' },
          { n: 29, text: 'Deep sediment slices', answer: 'C' },
          { n: 30, text: 'Satellite microwave scans', answer: 'B' },
        ],
      },
    ],
  },
  {
    id: 's4',
    title: 'Part 4',
    context: 'Architectural History Lecture · Acoustic Design in Concert Halls (Questions 31–40)',
    speakers: { Lecturer: 'female' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the lecture notes below. Write ONE WORD ONLY for each answer.',
        questions: [
          {
            n: 31,
            text: 'At Epidaurus, steeply banked limestone _____ filter out wind noise while projecting voices.',
            answer: 'seats',
            accept: ['steps'],
          },
          {
            n: 32,
            text: 'Celebrated nineteenth-century halls in Vienna and Amsterdam favoured tall, narrow _____ geometry.',
            answer: 'shoebox',
          },
          {
            n: 33,
            text: 'Ornate plaster cornices, bays, and statues diffused flat reflections and scattered sharp _____',
            answer: 'echoes',
          },
          {
            n: 34,
            text: 'Chairs upholstered in heavy _____ absorb nearly the same acoustic energy as seated guests.',
            answer: 'velvet',
          },
          {
            n: 35,
            text: 'Bare parallel concrete surfaces in post-war halls blurred music with prolonged _____',
            answer: 'reverberation',
          },
          {
            n: 36,
            text: 'Contemporary venues hang motorised timber _____ above the orchestra to tune sound.',
            answer: 'panels',
            accept: ['reflectors'],
          },
          {
            n: 37,
            text: 'Without rapid stage reflections, distant orchestral sections lose rhythmic _____ during tempo shifts.',
            answer: 'contact',
          },
          {
            n: 38,
            text: 'Floating concrete auditorium boxes rest on laminated rubber springs to block underground _____ vibration.',
            answer: 'train',
            accept: ['rail', 'railway', 'metro'],
          },
          {
            n: 39,
            text: 'Before building, engineers test miniature wooden models with ultrasonic _____ and ray-tracing.',
            answer: 'sparks',
          },
          {
            n: 40,
            text: 'The greatest venues combine razor-sharp musical detail with enveloping tonal _____',
            answer: 'warmth',
          },
        ],
      },
    ],
  },
];
