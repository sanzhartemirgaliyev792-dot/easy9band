import type { ListeningSection } from './testTypes.js';
import {
  MOCK_LISTENING_V3_AUDIO_SRC,
  MOCK_LISTENING_V3_SECTIONS,
  MOCK_LISTENING_V4_AUDIO_SRC,
  MOCK_LISTENING_V4_SECTIONS,
  MOCK_LISTENING_V5_AUDIO_SRC,
  MOCK_LISTENING_V5_SECTIONS,
  MOCK_LISTENING_V6_AUDIO_SRC,
  MOCK_LISTENING_V6_SECTIONS,
} from './mockListeningVariantsExtra.js';

export const MOCK_LISTENING_AUDIO_SRC = '/mock/listening/mock-test-1.mp3';

export const MOCK_LISTENING_SECTIONS: ListeningSection[] = [
  {
    id: 's1',
    title: 'Part 1',
    context: 'Greenway Cycle & Trail Project · Volunteer Registration Form (Questions 1–10)',
    speakers: { Coordinator: 'female', Liam: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.',
        questions: [
          { n: 1, text: 'Applicant: Liam _____', answer: 'Bramwell' },
          {
            n: 2,
            text: 'Postcode: _____',
            answer: 'RG4 8TP',
            accept: ['RG48TP'],
          },
          {
            n: 3,
            text: 'Preferred shift: _____',
            answer: 'Sunday afternoon',
            accept: ['Sunday afternoons'],
          },
          {
            n: 4,
            text: 'Main responsibility: _____',
            answer: 'bike repairs',
            accept: ['bicycle repairs'],
          },
          {
            n: 5,
            text: 'Deposit for starter kit: £ _____',
            answer: '18',
            accept: ['18.00', '£18', 'eighteen'],
          },
        ],
      },
      {
        type: 'gap',
        instruction: 'Complete the notes below. Write NO MORE THAN TWO WORDS for each answer.',
        questions: [
          {
            n: 6,
            text: 'Previous volunteer experience: at a local _____',
            answer: 'animal shelter',
          },
          {
            n: 7,
            text: 'Health note: mild allergy to _____',
            answer: 'bee stings',
            accept: ['bees', 'bee sting'],
          },
          {
            n: 8,
            text: 'Certification held: _____',
            answer: 'first aid',
            accept: ['first-aid'],
          },
          {
            n: 9,
            text: 'Dietary requirement for lunch box: _____',
            answer: 'dairy-free',
            accept: ['dairy free', 'no dairy'],
          },
          {
            n: 10,
            text: 'Heard about project via: _____',
            answer: 'library noticeboard',
            accept: ['noticeboard', 'library notice board', 'library'],
          },
        ],
      },
    ],
  },
  {
    id: 's2',
    title: 'Part 2',
    context: 'Rosewood Wildlife Sanctuary · Visitor Briefing & Map (Questions 11–20)',
    speakers: { Guide: 'male' },
    images: [
      {
        title: 'Карта заповедника · Questions 15–20',
        src: '/mock/listening/sanctuary-map.svg',
        alt: 'Section 2 Questions 15-20: Rosewood Wildlife Sanctuary Visitor Map',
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
            text: 'What is the newest attraction at Rosewood Sanctuary?',
            options: [
              'the nocturnal house',
              'the wetland boardwalk',
              'the treetop walkway',
            ],
            answer: 'C',
          },
          {
            n: 12,
            text: "Today's penguin feeding demonstration has been moved to",
            options: ['11.15 a.m.', '11.45 a.m.', '12.30 p.m.'],
            answer: 'B',
          },
          {
            n: 13,
            text: 'Why is the eastern kangaroo enclosure partially closed today?',
            options: [
              'a fence is being replaced',
              'young animals have just arrived',
              'heavy rain flooded the path',
            ],
            answer: 'A',
          },
          {
            n: 14,
            text: 'Visitors who want to ride the electric shuttle must first',
            options: [
              'pick up a free wristband',
              'book a seat at reception',
              'watch a short safety video',
            ],
            answer: 'A',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          'Label the map. Write the correct letter, A–H, next to Questions 15–20.',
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
          { n: 15, text: 'Koala Pavilion', answer: 'B' },
          { n: 16, text: 'First Aid Hut', answer: 'A' },
          { n: 17, text: 'Café & Terrace', answer: 'E' },
          { n: 18, text: 'Reptile Dome', answer: 'D' },
          { n: 19, text: 'Souvenir Shop', answer: 'H' },
          { n: 20, text: 'Bird Aviary', answer: 'F' },
        ],
      },
    ],
  },
  {
    id: 's3',
    title: 'Part 3',
    context: 'University Seminar · Aquaponics Rooftop Research Project (Questions 21–30)',
    speakers: { Clara: 'female', Ben: 'male' },
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 21,
            text: 'Why did Clara and Ben initially worry about getting approval for their rooftop trial?',
            options: [
              'insufficient sunlight hours',
              'wind damage to the frames',
              'weight limits on the roof',
            ],
            answer: 'C',
          },
          {
            n: 22,
            text: 'What surprised Ben most about the fish tanks?',
            options: [
              'how little water needed topping up',
              'how quickly the trout gained weight',
              'how quietly the water pumps ran',
            ],
            answer: 'A',
          },
          {
            n: 23,
            text: 'What caused the lettuce leaves to turn yellow in Week 3?',
            options: [
              'cold overnight temperatures',
              'an iron deficiency in the water',
              'overcrowding in the trays',
            ],
            answer: 'B',
          },
          {
            n: 24,
            text: 'Both students agree that the biggest flaw in their survey was',
            options: [
              'too few student respondents',
              'unclear rating scales',
              'sampling only cafeteria diners',
            ],
            answer: 'C',
          },
          {
            n: 25,
            text: 'What do they decide to cut from their final presentation?',
            options: [
              'the supplier price breakdown',
              'the timeline of weekly measurements',
              'the comparison with European farms',
            ],
            answer: 'B',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          'What next step do the students agree on for each part of the project? Choose FIVE answers from the box and write the correct letter, A–G.',
        choices: [
          { key: 'A', label: 'consult the engineering department' },
          { key: 'B', label: 'extend the experiment for four weeks' },
          { key: 'C', label: 'replace the current pump model' },
          { key: 'D', label: 'collect feedback from local chefs' },
          { key: 'E', label: 'rewrite the methodology section' },
          { key: 'F', label: 'add high-resolution sensor graphs' },
          { key: 'G', label: 'reduce fish feeding portions' },
        ],
        questions: [
          { n: 26, text: 'Water filtration unit', answer: 'C' },
          { n: 27, text: 'Structural load report', answer: 'A' },
          { n: 28, text: 'Harvest quality check', answer: 'D' },
          { n: 29, text: 'Written dissertation', answer: 'E' },
          { n: 30, text: 'PowerPoint slides', answer: 'F' },
        ],
      },
    ],
  },
  {
    id: 's4',
    title: 'Part 4',
    context: 'Civil Engineering Lecture · Ancient Roman Concrete (Questions 31–40)',
    speakers: { Lecturer: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the notes below. Write ONE WORD ONLY for each answer.',
        questions: [
          {
            n: 31,
            text: 'Unlike modern Portland cement, Roman builders did not blend their mortar with river _____',
            answer: 'sand',
          },
          {
            n: 32,
            text: 'Harbour cores show Roman marine piers gain strength after chemical contact with _____',
            answer: 'seawater',
            accept: ['sea water'],
          },
          {
            n: 33,
            text: 'Twentieth-century scholars originally blamed chalky white pockets on sloppy _____',
            answer: 'mixing',
          },
          {
            n: 34,
            text: 'Combining quicklime directly with ash triggered a reaction producing intense _____',
            answer: 'heat',
          },
          {
            n: 35,
            text: 'Rainwater dissolving trapped calcium can mend tiny fractures within a few _____',
            answer: 'weeks',
          },
          {
            n: 36,
            text: 'Ongoing crystal growth inside microscopic pores keeps moisture out and stops interior _____',
            answer: 'erosion',
          },
          {
            n: 37,
            text: 'Modern reinforced beams split from within because rusting metal expands in _____',
            answer: 'volume',
          },
          {
            n: 38,
            text: 'Global cement manufacturing creates a larger carbon footprint than commercial _____',
            answer: 'aviation',
          },
          {
            n: 39,
            text: 'Maritime startups are field-testing hot-mixed blocks for storm-exposed coastal _____',
            answer: 'barriers',
            accept: ['breakwaters'],
          },
          {
            n: 40,
            text: 'Commercial adoption is slowed by a longer initial _____ period before slabs bear load.',
            answer: 'drying',
            accept: ['curing', 'hardening'],
          },
        ],
      },
    ],
  },
];

export const MOCK_LISTENING_V2_AUDIO_SRC = '/mock/listening/mock-test-2.mp3';

export const MOCK_LISTENING_V2_SECTIONS: ListeningSection[] = [
  {
    id: 's1',
    title: 'Part 1',
    context: 'Bayside Marina & Kayak Club · Membership Registration (Questions 1–10)',
    speakers: { Emma: 'female', Daniel: 'male' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the form below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.',
        questions: [
          { n: 1, text: 'Applicant surname: Daniel _____', answer: 'Kerrigan' },
          {
            n: 2,
            text: 'Street address: 24 _____ Lane',
            answer: 'Harbour',
            accept: ['Harbor'],
          },
          {
            n: 3,
            text: 'Chosen membership type: _____ pass',
            answer: 'off-peak',
            accept: ['off peak'],
          },
          {
            n: 4,
            text: 'Induction session date: 14 _____',
            answer: 'October',
          },
          {
            n: 5,
            text: 'Annual locker rental fee: £ _____',
            answer: '45',
            accept: ['45.00', '£45', 'forty-five', 'forty five'],
          },
        ],
      },
      {
        type: 'gap',
        instruction: 'Complete the notes below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER.',
        questions: [
          {
            n: 6,
            text: 'Required safety item to bring: _____',
            answer: 'water shoes',
            accept: ['water-shoes'],
          },
          {
            n: 7,
            text: 'Nearest public transport stop: _____',
            answer: 'ferry terminal',
            accept: ['the ferry terminal'],
          },
          {
            n: 8,
            text: 'Emergency contact relationship: _____',
            answer: 'sister',
          },
          {
            n: 9,
            text: 'Minimum swimming ability: _____',
            answer: '50 metres',
            accept: ['50 meters', '50m', 'fifty metres', 'fifty meters'],
          },
          {
            n: 10,
            text: 'Preferred club updates format: _____',
            answer: 'text message',
            accept: ['text messages', 'SMS', 'text'],
          },
        ],
      },
    ],
  },
  {
    id: 's2',
    title: 'Part 2',
    context: 'Ashridge Heritage Open-Air Museum · Curator Talk & Map (Questions 11–20)',
    speakers: { Arthur: 'male' },
    images: [
      {
        title: 'Карта музея · Questions 15–20',
        src: '/mock/listening/museum-map.svg',
        alt: 'Section 2 Questions 15-20: Ashridge Heritage Open-Air Museum Grounds Map',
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
            text: 'What change was made to the museum entrance area last winter?',
            options: [
              'A larger coach car park was built',
              'The ticket office was moved indoors',
              'A covered picnic shelter was added',
            ],
            answer: 'C',
          },
          {
            n: 12,
            text: 'Why is the Victorian Printing Press closed until midday?',
            options: [
              'A school group has booked it exclusively',
              'A technician is repairing a roller',
              'Ink supplies failed to arrive on time',
            ],
            answer: 'B',
          },
          {
            n: 13,
            text: 'What does Arthur warn visitors about near the River Mill?',
            options: [
              'Wooden steps can be slippery',
              'The footbridge has a weight limit',
              'Geese frequently block the path',
            ],
            answer: 'A',
          },
          {
            n: 14,
            text: 'How can visitors join the 2 p.m. blacksmith demonstration?',
            options: [
              'Scan a QR code outside the forge',
              'Collect a free token at the Information Desk',
              'Pay a small fee to the blacksmith',
            ],
            answer: 'B',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          'Label the map. Write the correct letter, A–H, next to Questions 15–20.',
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
          { n: 15, text: "Blacksmith's Forge", answer: 'C' },
          { n: 16, text: 'Timber-Framed Bakery', answer: 'E' },
          { n: 17, text: 'Watermill & Wheel', answer: 'D' },
          { n: 18, text: 'Cider Press Barn', answer: 'F' },
          { n: 19, text: 'First Aid & Lost Property', answer: 'B' },
          { n: 20, text: 'Herb & Apothecary Garden', answer: 'H' },
        ],
      },
    ],
  },
  {
    id: 's3',
    title: 'Part 3',
    context: 'Marine Science Tutorial · Coastal Microplastics Field Study (Questions 21–30)',
    speakers: { Maya: 'female', Owen: 'male' },
    script: [],
    groups: [
      {
        type: 'mcq',
        instruction: 'Choose the correct letter, A, B or C.',
        questions: [
          {
            n: 21,
            text: 'Why did Maya and Owen decide to change their original sampling beach?',
            options: [
              'Tide tables made access too dangerous',
              'Local council construction disturbed the sand',
              'Boat traffic contaminated the shoreline',
            ],
            answer: 'B',
          },
          {
            n: 22,
            text: "What unexpected pattern appeared in Owen's sediment counts?",
            options: [
              'Smaller fragments were rarer near river mouths',
              'Plastic fibres outnumbered hard pellets three to one',
              'Deep-water samples were cleaner than surface sand',
            ],
            answer: 'B',
          },
          {
            n: 23,
            text: 'What mistake did Maya admit she made during laboratory filtering?',
            options: [
              'Heating the salt solution too quickly',
              'Forgetting to rinse the glass beakers twice',
              'Contaminating samples from her own clothing',
            ],
            answer: 'C',
          },
          {
            n: 24,
            text: "How do they plan to improve the reliability of next month's survey?",
            options: [
              'Recruit more undergraduate volunteers',
              'Run blank control dishes at every station',
              'Switch to automated optical scanners',
            ],
            answer: 'B',
          },
          {
            n: 25,
            text: 'Which part of the journal article did their tutor praise most?',
            options: [
              'The statistical comparison table',
              'The clarity of the site maps',
              'The opening literature review',
            ],
            answer: 'B',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          'What task do the students agree is needed for each section of the final poster? Choose FIVE answers from the box and write the correct letter, A–G.',
        choices: [
          { key: 'A', label: 'check references against journal style' },
          { key: 'B', label: 'recalculate percentage totals' },
          { key: 'C', label: 'replace low-contrast microscope photos' },
          { key: 'D', label: 'shorten the abstract below 150 words' },
          { key: 'E', label: 'verify GPS coordinates on the legend' },
          { key: 'F', label: 'add error bars to the bar chart' },
          { key: 'G', label: 'translate summary captions' },
        ],
        questions: [
          { n: 26, text: 'Title & Abstract banner', answer: 'D' },
          { n: 27, text: 'Sampling Map panel', answer: 'E' },
          { n: 28, text: 'Particle Frequency graph', answer: 'F' },
          { n: 29, text: 'Lab Magnifications box', answer: 'C' },
          { n: 30, text: 'Bibliography strip', answer: 'A' },
        ],
      },
    ],
  },
  {
    id: 's4',
    title: 'Part 4',
    context: 'Neuroscience Lecture · How Sleep Resets the Brain (Questions 31–40)',
    speakers: { Lecturer: 'female' },
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the notes below. Write ONE WORD ONLY for each answer.',
        questions: [
          {
            n: 31,
            text: 'During deep non-REM sleep, shrinking brain cells widen fluid _____ across tissue.',
            answer: 'channels',
          },
          {
            n: 32,
            text: 'Daytime neuron activity burns large amounts of _____ and leaves sticky debris.',
            answer: 'glucose',
          },
          {
            n: 33,
            text: 'Acquiring new daytime skills relies on reinforcing chemical _____ across synapses.',
            answer: 'connections',
          },
          {
            n: 34,
            text: 'Slow-wave sleep acts as a filter, pruning weak or irrelevant _____ overnight.',
            answer: 'details',
          },
          {
            n: 35,
            text: 'Without sufficient REM sleep, the brain reacts too strongly to everyday _____',
            answer: 'frustrations',
          },
          {
            n: 36,
            text: 'Even a dim bedside _____ can delay biological nightfall by forty-five minutes.',
            answer: 'tablet',
          },
          {
            n: 37,
            text: 'Keeping a bedroom near eighteen degrees promotes heat loss through the hands and _____',
            answer: 'feet',
          },
          {
            n: 38,
            text: 'Long-term studies of pilots, factory staff, and _____ reveal elevated risks from night shifts.',
            answer: 'nurses',
          },
          {
            n: 39,
            text: 'Controlled workplace trials show a twenty-minute afternoon nap sharpens sustained _____',
            answer: 'attention',
          },
          {
            n: 40,
            text: 'Metabolic chamber tests warn weekend lie-ins cannot restore lost insulin _____',
            answer: 'sensitivity',
          },
        ],
      },
    ],
  },
];

export interface MockListeningVariant {
  id: string;
  title: string;
  audioSrc: string;
  sections: ListeningSection[];
}

export const MOCK_LISTENING_VARIANTS: MockListeningVariant[] = [
  {
    id: 'v1',
    title: 'Вариант 1',
    audioSrc: MOCK_LISTENING_AUDIO_SRC,
    sections: MOCK_LISTENING_SECTIONS,
  },
  {
    id: 'v2',
    title: 'Вариант 2',
    audioSrc: MOCK_LISTENING_V2_AUDIO_SRC,
    sections: MOCK_LISTENING_V2_SECTIONS,
  },
  {
    id: 'v3',
    title: 'Вариант 3',
    audioSrc: MOCK_LISTENING_V3_AUDIO_SRC,
    sections: MOCK_LISTENING_V3_SECTIONS,
  },
  {
    id: 'v4',
    title: 'Вариант 4',
    audioSrc: MOCK_LISTENING_V4_AUDIO_SRC,
    sections: MOCK_LISTENING_V4_SECTIONS,
  },
  {
    id: 'v5',
    title: 'Вариант 5',
    audioSrc: MOCK_LISTENING_V5_AUDIO_SRC,
    sections: MOCK_LISTENING_V5_SECTIONS,
  },
  {
    id: 'v6',
    title: 'Вариант 6',
    audioSrc: MOCK_LISTENING_V6_AUDIO_SRC,
    sections: MOCK_LISTENING_V6_SECTIONS,
  },
];

