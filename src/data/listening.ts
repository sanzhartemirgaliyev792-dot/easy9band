import type { ListeningSection } from './testTypes';

export const LISTENING_VIDEO_ID = 'Y63kmQrofzo';

export const LISTENING_SECTIONS: ListeningSection[] = [
  {
    id: 's1',
    title: 'Part 1',
    context: "Sarah's Health & Fitness Club · Membership Form & Lifestyle Questionnaire (Questions 1–10)",
    speakers: { Receptionist: 'female', Harry: 'male' },
    images: [
      {
        title: 'Questions 1–5 · Membership Form',
        src: '/assets/aistudio/_ED8EF04B-4FA3-4FDA-B620-33395E983765__836f8160.png',
        alt: "Section 1 Questions 1-5: Sarah's Health and Fitness Club Membership Form",
      },
      {
        title: 'Questions 6–10 · Lifestyle Questionnaire',
        src: '/assets/aistudio/_F488F78F-63C4-44B4-8353-9597D0791838__15b62bdf.png',
        alt: 'Section 1 Questions 6-10: Lifestyle questionnaire',
      },
    ],
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the form below. Write NO MORE THAN TWO WORDS OR A NUMBER.',
        questions: [
          { n: 1, text: 'First name: Harry · Last name: _____', answer: 'Symonds' },
          { n: 2, text: 'Date of birth: 11th December _____', answer: '1996' },
          {
            n: 3,
            text: 'Type of membership: _____',
            answer: 'full-time',
            accept: ['full time', 'fulltime'],
          },
          { n: 4, text: 'Activities: badminton and _____', answer: 'swimming' },
          { n: 5, text: 'Payment details: total – £450, to be paid _____', answer: 'monthly' },
        ],
      },
      {
        type: 'gap',
        instruction: 'Answer the questions below. Write NO MORE THAN TWO WORDS.',
        questions: [
          {
            n: 6,
            text: 'What exercises do you do regularly? _____',
            answer: 'jogging',
            accept: ['go jogging', 'do jogging'],
          },
          {
            n: 7,
            text: 'Do you have any injuries? Has a _____',
            answer: 'bad ankle',
            accept: ['ankle injury', 'sore ankle'],
          },
          {
            n: 8,
            text: 'What is your goal or target? A better _____',
            answer: 'fitness level',
            accept: ['fitness'],
          },
          { n: 9, text: 'What is your occupation? A _____', answer: 'charity worker' },
          {
            n: 10,
            text: 'How did you hear about the club? _____',
            answer: 'radio',
            accept: ['the radio', 'on radio', 'on the radio'],
          },
        ],
      },
    ],
  },
  {
    id: 's2',
    title: 'Part 2',
    context: 'Hotel Event Briefing · Duties & General Instructions (Questions 11–20)',
    speakers: { Manager: 'male' },
    images: [
      {
        title: 'Questions 11–14 · Multiple Choice',
        src: '/assets/aistudio/_5F11DC15-0AE8-4F31-A499-C4C1C4BE4464__bfaa8ffb.png',
        alt: 'Section 2 Questions 11-14: Hotel event multiple choice',
      },
      {
        title: 'Questions 15–20 · Staff Jobs & General Instructions',
        src: '/assets/aistudio/_BFF8F507-4F0F-44DE-9D8B-CAA755DC79AF__6a325e57.png',
        alt: 'Section 2 Questions 15-20: Staff jobs and general instructions',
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
            text: 'The next event at the hotel will be',
            options: ['trade fair', 'wedding', 'party'],
            answer: 'C',
          },
          {
            n: 12,
            text: 'The number of guests will be',
            options: ['less than 50', 'from 50 to 100', 'more than 100'],
            answer: 'B',
          },
          {
            n: 13,
            text: 'Guests will start arriving at',
            options: ['7.15', '7.30', '7.45'],
            answer: 'B',
          },
          {
            n: 14,
            text: 'The entertainment will be a',
            options: ['live band', 'comedian', 'magician'],
            answer: 'C',
          },
        ],
      },
      {
        type: 'match',
        instruction:
          'Choose THREE answers from the box and write correct letter A–E. Who will be responsible for the following jobs as the guests arrive?',
        choices: [
          { key: 'A', label: 'Susan' },
          { key: 'B', label: 'Ahmed' },
          { key: 'C', label: 'Gary' },
          { key: 'D', label: 'Olav' },
          { key: 'E', label: 'Monica' },
        ],
        questions: [
          { n: 15, text: 'offer drinks to guests', answer: 'C' },
          { n: 16, text: "take guests' coats and hats", answer: 'E' },
          { n: 17, text: 'show guests where to go', answer: 'A' },
        ],
      },
      {
        type: 'gap',
        instruction: 'Complete the sentences below. Write NO MORE THAN THREE WORDS for each answer.',
        questions: [
          {
            n: 18,
            text: 'In order to get the guests to move to the restaurant the hotel manager will _____',
            answer: 'ring a bell',
            accept: ['ring the bell'],
          },
          {
            n: 19,
            text: 'Seating plans will be placed on each table and also in the _____',
            answer: 'lounge',
            accept: ['lobby', 'entrance lobby'],
          },
          {
            n: 20,
            text: 'There will be a total of three _____',
            answer: 'speeches',
            accept: ['speakers'],
          },
        ],
      },
    ],
  },
  {
    id: 's3',
    title: 'Part 3',
    context: 'Paper Production & Recycling · Alan & Melanie Assignment (Questions 21–30)',
    speakers: { Alan: 'male', Melanie: 'female' },
    images: [
      {
        title: 'Questions 21–25 · Production & Recycling Flow Chart',
        src: '/assets/aistudio/_E1DA0A87-C953-4C14-A55C-AA79C962722A__c3bf5b4a.png',
        alt: 'Section 3 Questions 21-25: Paper production and recycling flow chart',
      },
      {
        title: 'Questions 26–30 · Assignment Questions',
        src: '/assets/aistudio/_90A40977-7D33-4C3C-AF0F-E9D3586CAB3D__f8111e30.png',
        alt: 'Section 3 Questions 26-30: Assignment questions',
      },
    ],
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the flow chart below. Write NO MORE THAN TWO WORDS for each answer.',
        questions: [
          {
            n: 21,
            text: 'Get raw materials from _____',
            answer: 'pine forests',
            accept: ['pine trees', 'forests'],
          },
          { n: 22, text: 'add _____ then heat and pulp mixture', answer: 'water' },
          { n: 23, text: '_____ and distribute materials', answer: 'print' },
          { n: 24, text: '_____ Used paper', answer: 'sort' },
          { n: 25, text: 'Use chemicals to _____', answer: 'remove ink' },
        ],
      },
      {
        type: 'gap',
        instruction: 'Answer the questions below. Write NO MORE THAN TWO WORDS for each answer.',
        questions: [
          {
            n: 26,
            text: 'What part of the assignment is Alan going to start working on? _____',
            answer: 'introduction',
            accept: ['the introduction'],
          },
          {
            n: 27,
            text: 'Where will Melanie get more information on used paper collection? _____',
            answer: 'council',
            accept: ['the council', 'local council'],
          },
          {
            n: 28,
            text: 'What will they add to the assignment to make it more interesting? _____',
            answer: 'data',
          },
          {
            n: 29,
            text: 'What do they agree to complete by the end of the month? _____',
            answer: 'first draft',
            accept: ['a first draft', 'the first draft'],
          },
          {
            n: 30,
            text: 'Who will they ask to review their work? _____',
            answer: 'tutor',
            accept: ['the tutor', 'their tutor'],
          },
        ],
      },
    ],
  },
  {
    id: 's4',
    title: 'Part 4',
    context: 'Academic Lecture · Facts About Hair & Health (Questions 31–40)',
    speakers: { Lecturer: 'male' },
    images: [
      {
        title: 'Questions 31–40 · Facts About Hair & Health Summary',
        src: '/assets/aistudio/_868BB150-75F4-452C-943B-C273C3F34AA7__fed33ff2.png',
        alt: 'Section 4 Questions 31-40: Facts about hair and health summary',
      },
    ],
    script: [],
    groups: [
      {
        type: 'gap',
        instruction: 'Complete the notes below. Write NO MORE THAN ONE WORD OR A NUMBER.',
        questions: [
          { n: 31, text: 'Main purposes – warmth and _____', answer: 'protection' },
          { n: 32, text: 'Main component keratin – makes fingernails _____', answer: 'flexible' },
          {
            n: 33,
            text: 'Full head of hair can support a large weight – equal to two _____',
            answer: 'elephants',
            accept: ['elephant'],
          },
          {
            n: 34,
            text: 'Average number of strands of hair – _____ for an adult',
            answer: '100,000',
            accept: ['100000', 'one hundred thousand'],
          },
          { n: 35, text: 'Large amount of money spent on _____ for hair in the UK', answer: 'products' },
          { n: 36, text: 'A) Bulb – like a _____ over end of hair follicle', answer: 'cap' },
          { n: 37, text: 'B) Root – contains glands that supply _____ to hair strand', answer: 'nutrients' },
          { n: 38, text: 'C) Shaft – not _____', answer: 'living' },
        ],
      },
      {
        type: 'gap',
        instruction: 'Complete the summary below. Write ONE WORD ONLY for each answer.',
        questions: [
          {
            n: 39,
            text: 'Changes in diet will take longer to affect your hair than your _____',
            answer: 'skin',
          },
          {
            n: 40,
            text: 'Vitamins C, D and E are all important for healthy hair and _____ are one of the best sources of Vitamin C',
            answer: 'blueberries',
          },
        ],
      },
    ],
  },
];
