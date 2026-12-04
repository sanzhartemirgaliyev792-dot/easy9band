export interface SpeakingPart1Topic {
  id: string;
  titleRu: string;
  titleEn: string;
  questions: string[];
}

export interface SpeakingCueCardTopic {
  id: string;
  categoryRu: string;
  cueTitle: string;
  bullets: string[];
  followUpQuestions: string[];
  part3ThemeRu: string;
  part3Questions: string[];
}

export const SPEAKING_PART1_BANK: SpeakingPart1Topic[] = [
  {
    id: 'p1-home',
    titleRu: 'Дом и жильё',
    titleEn: 'Home & Accommodation',
    questions: [
      'Do you live in a house or an apartment?',
      'Which room in your home do you spend the most time in, and why?',
      'What do you like most about the area where you live?',
      'Is there anything you would like to change about your current home?',
      'Do you plan to stay in the same neighbourhood in the future?',
    ],
  },
  {
    id: 'p1-work',
    titleRu: 'Работа и профессия',
    titleEn: 'Work & Career',
    questions: [
      'What kind of work do you do, or what would you like to do in the future?',
      'Why did you choose that particular line of work?',
      'What is the most enjoyable part of your typical workday?',
      'Do you prefer working independently or as part of a team?',
      'Would you say it is easy to balance work and personal life in your field?',
    ],
  },
  {
    id: 'p1-study',
    titleRu: 'Учёба и специальность',
    titleEn: 'Study & Education',
    questions: [
      'What subject or field are you currently studying?',
      'What made you decide to study that subject?',
      'Do you prefer studying in the morning or late at night?',
      'How do you usually prepare for important exams or deadlines?',
      'Would you like to continue studying in the future?',
    ],
  },
  {
    id: 'p1-hometown',
    titleRu: 'Родной город',
    titleEn: 'Hometown',
    questions: [
      'Where is your hometown located, and what is it known for?',
      'Has your hometown changed much since you were a child?',
      'What would you recommend a first-time visitor see in your hometown?',
      'Is your hometown a good place for young people to live and work?',
    ],
  },
  {
    id: 'p1-hobbies',
    titleRu: 'Хобби и свободное время',
    titleEn: 'Hobbies & Free Time',
    questions: [
      'What do you usually enjoy doing in your spare time?',
      'Did you have any different hobbies when you were younger?',
      'Is it important to have a hobby outside of work or study?',
      'Are there any new activities you would like to try this year?',
    ],
  },
  {
    id: 'p1-food',
    titleRu: 'Еда и кулинария',
    titleEn: 'Food & Cooking',
    questions: [
      'What kind of food do you like to eat on a daily basis?',
      'Do you enjoy cooking at home, or do you prefer eating out?',
      'Was there a dish you disliked as a child that you enjoy now?',
      'How often do you try cuisine from other countries?',
      'Do you think people eat more healthily today than in the past?',
    ],
  },
  {
    id: 'p1-travel',
    titleRu: 'Путешествия и поездки',
    titleEn: 'Travel & Holidays',
    questions: [
      'Do you enjoy travelling to new places?',
      'When you go on holiday, do you prefer relaxing or sightseeing?',
      'What kind of transport do you usually choose for long journeys?',
      'Do you prefer travelling alone, with family, or with friends?',
      'What is one place you would really like to visit in the next few years?',
    ],
  },
  {
    id: 'p1-daily-routine',
    titleRu: 'Распорядок дня',
    titleEn: 'Daily Routine',
    questions: [
      'What does a typical weekday look like for you?',
      'What part of the day are you usually most productive?',
      'Has your daily schedule changed much over the past year?',
      'Do you like planning every hour of your day, or being flexible?',
    ],
  },
  {
    id: 'p1-music',
    titleRu: 'Музыка',
    titleEn: 'Music',
    questions: [
      'What kind of music do you usually listen to?',
      'When and where do you mostly listen to music?',
      'Have you ever learned to play a musical instrument?',
      'Do you prefer listening to recorded music or going to live concerts?',
    ],
  },
  {
    id: 'p1-reading',
    titleRu: 'Чтение и книги',
    titleEn: 'Reading & Books',
    questions: [
      'Do you enjoy reading in your free time?',
      'Do you prefer printed books, e-books, or audiobooks?',
      'What kind of books or articles do you read most often?',
      'Did your parents read stories to you when you were a child?',
    ],
  },
  {
    id: 'p1-tech',
    titleRu: 'Технологии и смартфоны',
    titleEn: 'Technology & Smartphones',
    questions: [
      'How many hours a day do you roughly spend using your phone?',
      'Which apps or digital tools do you rely on most for work or study?',
      'Do you ever take breaks from screens or social media?',
      'How has technology changed the way you keep in touch with friends?',
    ],
  },
  {
    id: 'p1-sports',
    titleRu: 'Спорт и физическая активность',
    titleEn: 'Sports & Exercise',
    questions: [
      'What do you do to stay physically active?',
      'Did you play any sports at school?',
      'Do you prefer exercising indoors at a gym or outdoors?',
      'Is watching live sports popular in your country?',
    ],
  },
  {
    id: 'p1-weather',
    titleRu: 'Погода и времена года',
    titleEn: 'Weather & Seasons',
    questions: [
      'What kind of weather do you enjoy most?',
      'Does the weather strongly affect your mood or daily plans?',
      'Which season is the nicest in the place where you live?',
      'Do people in your country often talk about the weather?',
    ],
  },
  {
    id: 'p1-shopping',
    titleRu: 'Покупки и одежда',
    titleEn: 'Shopping & Clothes',
    questions: [
      'Do you enjoy shopping, or do you see it more as a chore?',
      'Do you buy most things online or in physical stores?',
      'What matters most to you when choosing clothes: comfort, price, or style?',
      'Have your clothing preferences changed over the last few years?',
    ],
  },
  {
    id: 'p1-friends',
    titleRu: 'Друзья и общение',
    titleEn: 'Friends & Socialising',
    questions: [
      'Do you prefer having a few close friends or a large social circle?',
      'How do you usually spend time when you meet up with friends?',
      'Is it easy for you to make new friends as an adult?',
      'How do you stay connected with friends who live far away?',
    ],
  },
  {
    id: 'p1-films',
    titleRu: 'Фильмы и кино',
    titleEn: 'Films & Cinema',
    questions: [
      'What genres of films do you enjoy watching?',
      'Do you prefer watching films at a cinema or at home?',
      'How often do you watch foreign films with subtitles?',
      'Do you ever rewatch your favourite films, or do you always look for something new?',
    ],
  },
  {
    id: 'p1-sleep',
    titleRu: 'Сон и отдых',
    titleEn: 'Sleep & Rest',
    questions: [
      'How many hours of sleep do you usually get on weekdays?',
      'Do you find it easy to fall asleep at night?',
      'Do you ever take a short nap during the day?',
      'What helps you unwind properly after a stressful day?',
    ],
  },
  {
    id: 'p1-transport',
    titleRu: 'Транспорт и дорога',
    titleEn: 'Transport & Commuting',
    questions: [
      'How do you usually travel to work, school, or university?',
      'What is public transport like in your city?',
      'Do you enjoy long drives or train rides, or do they tire you out?',
      'Would you like to see more cycle lanes or pedestrian zones in your area?',
    ],
  },
  {
    id: 'p1-art',
    titleRu: 'Искусство и музеи',
    titleEn: 'Art & Museums',
    questions: [
      'Are you interested in art, painting, or design?',
      'When was the last time you visited a museum or art gallery?',
      'Do you think art classes at school are important for children?',
      'Would you like to have original artwork in your home?',
    ],
  },
  {
    id: 'p1-nature',
    titleRu: 'Природа и парки',
    titleEn: 'Nature & Parks',
    questions: [
      'How often do you spend time in parks or green spaces?',
      'What do you usually do when you go out into nature?',
      'Are there enough green areas in the city where you live?',
      'Did you enjoy spending time outdoors as a child?',
    ],
  },
  {
    id: 'p1-languages',
    titleRu: 'Изучение языков',
    titleEn: 'Languages',
    questions: [
      'Which languages can you speak, and which are you learning now?',
      'What do you find most challenging about learning a foreign language?',
      'Do you think watching videos or reading helps more with vocabulary?',
      'Would you like to learn another language after English?',
    ],
  },
  {
    id: 'p1-photography',
    titleRu: 'Фотография',
    titleEn: 'Photography',
    questions: [
      'Do you take photos often, for example with your phone?',
      'What kind of things do you usually photograph?',
      'Do you prefer keeping photos digitally or printing them out?',
      'Do you like being in photographs yourself, or being behind the camera?',
    ],
  },
  {
    id: 'p1-weekends',
    titleRu: 'Выходные дни',
    titleEn: 'Weekends',
    questions: [
      'What do you normally do on weekends?',
      'Do you try to catch up on work or study on weekends, or keep them completely free?',
      'Is Sunday a relaxing day for you, or do you spend it preparing for Monday?',
      'What would make an ideal weekend for you?',
    ],
  },
  {
    id: 'p1-mornings',
    titleRu: 'Утро и пробуждение',
    titleEn: 'Mornings',
    questions: [
      'Would you describe yourself as a morning person or a night owl?',
      'What is the first thing you usually do after waking up?',
      'Do you always eat breakfast before leaving home?',
      'Has your morning routine changed compared to a few years ago?',
    ],
  },
  {
    id: 'p1-gifts',
    titleRu: 'Подарки и праздники',
    titleEn: 'Gifts & Celebrations',
    questions: [
      'Do you enjoy choosing gifts for other people?',
      'What kind of gifts do you usually prefer to receive?',
      'Is it better to give something practical or something memorable?',
      'Are handmade gifts appreciated in your culture?',
    ],
  },
  {
    id: 'p1-memory',
    titleRu: 'Память и заметки',
    titleEn: 'Memory & Notes',
    questions: [
      'Do you consider yourself someone with a good memory?',
      'What kind of things do you tend to forget most easily?',
      'Do you write reminders on paper or use apps on your phone?',
      'Is there anything you do to help yourself remember important dates?',
    ],
  },
  {
    id: 'p1-coffee-tea',
    titleRu: 'Чай, кофе и напитки',
    titleEn: 'Coffee & Tea',
    questions: [
      'Do you prefer drinking tea or coffee?',
      'When people visit your home, what drinks do you usually offer them?',
      'Do you enjoy spending time in cafés with friends or studying there?',
      'Have your drinking habits changed as you got older?',
    ],
  },
];

export const SPEAKING_PART2_BANK: SpeakingCueCardTopic[] = [
  {
    id: 'p2-skill',
    categoryRu: 'Опыт и обучение',
    cueTitle: 'Describe a practical skill you learned outside of school or university.',
    bullets: [
      'what the skill is',
      'when and where you learned it',
      'how difficult it was at the beginning',
      'and explain how this skill has been useful to you.',
    ],
    followUpQuestions: [
      'Do you still practise this skill regularly today?',
      'Would you recommend that your friends learn this skill too?',
    ],
    part3ThemeRu: 'Практические навыки и самообразование',
    part3Questions: [
      'Why do some practical skills remain useful even in a highly digital world?',
      'Do schools focus too much on academic theory rather than life skills?',
      'Is it easier for young people or older adults to pick up new practical skills?',
      'How has online video content changed the way people learn practical abilities?',
      'Which skills do you think will be most valuable in the workplace twenty years from now?',
    ],
  },
  {
    id: 'p2-person-inspired',
    categoryRu: 'Люди и влияние',
    cueTitle: 'Describe a person who encouraged you to achieve an important goal.',
    bullets: [
      'who this person is',
      'what goal you were trying to reach',
      'how they supported or advised you',
      'and explain how their encouragement affected the result.',
    ],
    followUpQuestions: [
      'Are you still in regular contact with this person?',
      'Have you ever tried to encourage someone else in a similar way?',
    ],
    part3ThemeRu: 'Мотивация, наставничество и лидерство',
    part3Questions: [
      'What qualities make someone an effective mentor or teacher?',
      'Why do some people respond better to gentle encouragement than strict criticism?',
      'How important are role models for teenagers when choosing a career?',
      'Can online communities replace face-to-face support when working toward difficult goals?',
    ],
  },
  {
    id: 'p2-city-visit',
    categoryRu: 'Города и путешествия',
    cueTitle: 'Describe a city or town you visited that made a strong impression on you.',
    bullets: [
      'where the place is located',
      'why and when you went there',
      'what you saw and did during your stay',
      'and explain why it left such a strong impression on you.',
    ],
    followUpQuestions: [
      'Would you consider living in that city permanently?',
      'Did you buy anything there to remind you of the trip?',
    ],
    part3ThemeRu: 'Урбанизация, туризм и жизнь в городе',
    part3Questions: [
      'What makes a modern city genuinely comfortable for both residents and tourists?',
      'How can popular tourist cities protect their local culture from mass tourism?',
      'Why do so many young professionals still move to major megacities despite high living costs?',
      'Do you think remote work will reverse the growth of large cities in the long term?',
    ],
  },
  {
    id: 'p2-decision',
    categoryRu: 'Выбор и ответственность',
    cueTitle: 'Describe an important decision that took you a long time to make.',
    bullets: [
      'what the decision was about',
      'why it was difficult to decide',
      'who or what helped you think it through',
      'and explain how you felt after making the decision.',
    ],
    followUpQuestions: [
      'Looking back, would you make the same decision again?',
      'Do you generally consider yourself a decisive person?',
    ],
    part3ThemeRu: 'Принятие решений и риск',
    part3Questions: [
      'Why do people often struggle more with decisions when they have too many options?',
      'In major life choices, should people rely more on logic or intuition?',
      'How does family pressure influence the career decisions of young adults in your country?',
      'Are older generations more cautious when making financial or life changes than younger people?',
    ],
  },
  {
    id: 'p2-book-article',
    categoryRu: 'Книги и медиа',
    cueTitle: 'Describe a book or long article that changed the way you think about something.',
    bullets: [
      'what the book or article was about',
      'how you came across it',
      'which idea stood out most to you',
      'and explain how it influenced your perspective.',
    ],
    followUpQuestions: [
      'Have you recommended this book or article to anyone else?',
      'Do you usually finish every book you start reading?',
    ],
    part3ThemeRu: 'Чтение и критическое мышление',
    part3Questions: [
      'How does reading long-form texts differ mentally from scrolling short social media posts?',
      'Why do fiction books continue to stay popular even when people want practical knowledge?',
      'Should governments subsidise public libraries in an era when almost everything is online?',
      'Do you think printed books will eventually become luxury collector items?',
    ],
  },
  {
    id: 'p2-app-website',
    categoryRu: 'Технологии',
    cueTitle: 'Describe a website or mobile app that you find genuinely helpful.',
    bullets: [
      'what the app or website does',
      'how you first started using it',
      'how often you use it now',
      'and explain why you find it better than alternatives.',
    ],
    followUpQuestions: [
      'Have you ever paid for a premium version of this app?',
      'Do your family members use this tool as well?',
    ],
    part3ThemeRu: 'Цифровые сервисы и зависимость от технологий',
    part3Questions: [
      'How can users tell whether a digital tool is improving productivity or merely wasting time?',
      'Are people losing basic navigation or memory skills because they rely so heavily on apps?',
      'What responsibilities should tech companies have regarding user data privacy?',
      'Why do older citizens sometimes feel excluded as essential services move completely online?',
    ],
  },
  {
    id: 'p2-celebration',
    categoryRu: 'Культура и события',
    cueTitle: 'Describe a memorable family celebration or traditional event you attended.',
    bullets: [
      'what the occasion was',
      'who was present at the event',
      'what activities or food were part of it',
      'and explain why it remains memorable to you.',
    ],
    followUpQuestions: [
      'Do you enjoy large gatherings more than quiet dinners?',
      'Are photos an important part of family celebrations for you?',
    ],
    part3ThemeRu: 'Традиции и общественные праздники',
    part3Questions: [
      'Why do traditional festivals still matter in fast-paced modern societies?',
      'How have weddings and family celebrations become more commercialised in recent decades?',
      'Do younger generations celebrate national holidays differently from their grandparents?',
      'Can shared public celebrations genuinely strengthen social cohesion in diverse cities?',
    ],
  },
  {
    id: 'p2-environmental-project',
    categoryRu: 'Природа и экология',
    cueTitle: 'Describe something you or your community did to help protect the local environment.',
    bullets: [
      'what the action or project was',
      'who took part in it',
      'what challenges came up during the activity',
      'and explain what impact it had.',
    ],
    followUpQuestions: [
      'Would you get involved in a similar project again?',
      'Is recycling straightforward in your neighbourhood?',
    ],
    part3ThemeRu: 'Экологическая ответственность общества',
    part3Questions: [
      'Should environmental protection be driven mainly by government laws or individual habits?',
      'Why is it often difficult to persuade consumers to pay more for eco-friendly products?',
      'How effectively do schools educate children about climate and conservation?',
      'What role can local businesses play in reducing urban waste and pollution?',
    ],
  },
  {
    id: 'p2-team-project',
    categoryRu: 'Командная работа',
    cueTitle: 'Describe a successful project you completed as part of a team.',
    bullets: [
      'what the project was about',
      'who the other team members were',
      'what role you played in the group',
      'and explain why the team worked well together.',
    ],
    followUpQuestions: [
      'Were there any disagreements during the project?',
      'Do you usually take the lead in group work?',
    ],
    part3ThemeRu: 'Сотрудничество и динамика в коллективе',
    part3Questions: [
      'What makes some teams succeed while equally talented groups fail?',
      'Is remote collaboration as effective as working together in the same room?',
      'How should a team leader handle a member who contributes far less than others?',
      'Why do many modern companies value communication skills as highly as technical expertise?',
    ],
  },
  {
    id: 'p2-outdoor-place',
    categoryRu: 'Природа и отдых',
    cueTitle: 'Describe a quiet outdoor place where you like to go to relax or think.',
    bullets: [
      'where this place is',
      'what it looks like',
      'what you normally do while you are there',
      'and explain why you find this place peaceful.',
    ],
    followUpQuestions: [
      'Do many other people know about this spot?',
      'What time of year does this place look best?',
    ],
    part3ThemeRu: 'Шум, тишина и городское пространство',
    part3Questions: [
      'Why do people living in busy cities increasingly seek out quiet natural spaces?',
      'How does urban noise pollution affect people’s physical and mental health?',
      'Should city planners prioritise green parks even when housing land is expensive?',
      'Is true silence becoming rare in modern society?',
    ],
  },
  {
    id: 'p2-mistake-lesson',
    categoryRu: 'Личный рост',
    cueTitle: 'Describe a mistake you made that taught you a valuable lesson.',
    bullets: [
      'what happened and when it occurred',
      'why you made the mistake',
      'how you fixed or dealt with the situation',
      'and explain what you learned from the experience.',
    ],
    followUpQuestions: [
      'Were other people affected by this mistake?',
      'Do you think people learn more from mistakes or from successes?',
    ],
    part3ThemeRu: 'Ошибки, обучение и культура успеха',
    part3Questions: [
      'Why are many people afraid of admitting mistakes at work or school?',
      'How should parents react when children fail at something they tried hard to do?',
      'Does modern education punish errors too harshly instead of treating them as learning steps?',
      'What is the difference between a constructive mistake and careless negligence?',
    ],
  },
  {
    id: 'p2-healthy-habit',
    categoryRu: 'Здоровье и привычки',
    cueTitle: 'Describe a healthy habit you started and managed to keep up.',
    bullets: [
      'what the habit is',
      'why you decided to start it',
      'how you managed to stay consistent',
      'and explain how it has improved your daily life.',
    ],
    followUpQuestions: [
      'Was there a moment when you almost gave up on this habit?',
      'Do you track your progress using an app or notebook?',
    ],
    part3ThemeRu: 'Общественное здоровье и образ жизни',
    part3Questions: [
      'Why do so many people know what a healthy lifestyle requires yet struggle to maintain it?',
      'Do modern workplaces contribute to unhealthy habits among office workers?',
      'Should governments tax unhealthy food and sugary drinks, or rely on education instead?',
      'How much influence do social media fitness trends have on young people’s health?',
    ],
  },
  {
    id: 'p2-historic-building',
    categoryRu: 'Архитектура и история',
    cueTitle: 'Describe an old or historic building you have visited or seen.',
    bullets: [
      'where the building is located',
      'what it looks like from the outside and inside',
      'what it was originally used for',
      'and explain why you found it interesting.',
    ],
    followUpQuestions: [
      'Is this building open to tourists all year round?',
      'Do you enjoy learning about architecture when you travel?',
    ],
    part3ThemeRu: 'Сохранение исторического наследия',
    part3Questions: [
      'Is it always worth spending public money to restore very old buildings?',
      'How can architects balance preserving historic districts with building modern infrastructure?',
      'What can old buildings teach future generations that history textbooks cannot?',
      'Should historic monuments be repurposed as cafés and offices, or kept strictly as museums?',
    ],
  },
  {
    id: 'p2-gift-received',
    categoryRu: 'Отношения и подарки',
    cueTitle: 'Describe a meaningful gift you received from someone close to you.',
    bullets: [
      'what the gift was',
      'who gave it to you and for what occasion',
      'why you did not expect it',
      'and explain why it meant so much to you.',
    ],
    followUpQuestions: [
      'Do you still keep or use that gift today?',
      'Are you usually good at keeping gifts a surprise?',
    ],
    part3ThemeRu: 'Потребление и культура дарения',
    part3Questions: [
      'Why do expensive gifts sometimes feel less meaningful than inexpensive personal ones?',
      'Is gift-giving becoming more about social obligation than genuine affection?',
      'How do children’s attitudes toward gifts change as they grow up?',
      'In business settings, where should the line be drawn between polite gifts and bribery?',
    ],
  },
  {
    id: 'p2-customer-service',
    categoryRu: 'Сервис и повседневность',
    cueTitle: 'Describe an occasion when you received unexpectedly good customer service.',
    bullets: [
      'where and when this happened',
      'what you were buying or trying to solve',
      'how the staff member helped you',
      'and explain why this service stood out to you.',
    ],
    followUpQuestions: [
      'Did you leave a positive review or tell friends about it?',
      'Have you returned to that company since then?',
    ],
    part3ThemeRu: 'Качество сервиса и автоматизация',
    part3Questions: [
      'Why do many customers feel frustrated when companies replace human support with chatbots?',
      'What training do staff need in order to handle angry customers calmly?',
      'Are customer expectations higher today than they were twenty years ago?',
      'How strongly do online reviews affect the survival of small businesses?',
    ],
  },
  {
    id: 'p2-childhood-toy-object',
    categoryRu: 'Детство и память',
    cueTitle: 'Describe a favourite object or toy from your childhood.',
    bullets: [
      'what the object was and what it looked like',
      'how you got it',
      'how you used to play with or use it',
      'and explain why you were so attached to it.',
    ],
    followUpQuestions: [
      'Do your parents still have this item at home?',
      'Did you share your toys easily as a child?',
    ],
    part3ThemeRu: 'Детство, игры и воспитание',
    part3Questions: [
      'How do modern electronic toys affect children’s creativity compared with simple traditional toys?',
      'Why do adults often feel nostalgic about objects from their childhood?',
      'Do parents today buy too many toys for their children?',
      'What role does unstructured play have in a child’s social development?',
    ],
  },
  {
    id: 'p2-new-law',
    categoryRu: 'Общество и законы',
    cueTitle: 'Describe a local rule or law you think is very positive for your city or country.',
    bullets: [
      'what the rule or law is',
      'when it was introduced or how it works',
      'who benefits from it most',
      'and explain why you think it is effective.',
    ],
    followUpQuestions: [
      'Do most citizens follow this rule willingly?',
      'Is there any small drawback to it?',
    ],
    part3ThemeRu: 'Законы, гражданская ответственность и порядок',
    part3Questions: [
      'Why do some well-intentioned laws fail to change people’s actual behaviour?',
      'Is strict fining or public education more effective for improving road safety?',
      'Should citizens have a more direct vote on local municipal rules?',
      'How should laws adapt quickly when new technologies create unexpected problems?',
    ],
  },
  {
    id: 'p2-live-performance',
    categoryRu: 'Искусство и досуг',
    cueTitle: 'Describe a concert, play, or live performance you watched and enjoyed.',
    bullets: [
      'what kind of performance it was',
      'where it took place and who went with you',
      'what impressed you most about the performers',
      'and explain why you enjoyed the atmosphere.',
    ],
    followUpQuestions: [
      'How long did the performance last?',
      'Would you like to see the same performers again?',
    ],
    part3ThemeRu: 'Живое искусство в эпоху стриминга',
    part3Questions: [
      'Why are people willing to pay high ticket prices for live shows when recordings are nearly free?',
      'Should the state fund theatre and classical music, or should they rely solely on ticket sales?',
      'How does experiencing a performance in a crowd differ from watching it alone at home?',
      'Are traditional local art forms losing younger audiences?',
    ],
  },
  {
    id: 'p2-long-wait',
    categoryRu: 'Ситуации из жизни',
    cueTitle: 'Describe a time when you had to wait a long time for something important.',
    bullets: [
      'what you were waiting for',
      'where you waited and for how long',
      'how you passed the time',
      'and explain how you felt once the wait was over.',
    ],
    followUpQuestions: [
      'Was waiting worth the final outcome?',
      'Are you generally a patient person?',
    ],
    part3ThemeRu: 'Терпение и темп современной жизни',
    part3Questions: [
      'Has instant delivery and high-speed internet made modern society less patient?',
      'Why is patience still considered an important professional strength?',
      'In which situations can rushing lead to worse results than waiting carefully?',
      'How do people in your culture react to delays in public services or transport?',
    ],
  },
  {
    id: 'p2-advertisement',
    categoryRu: 'Медиа и маркетинг',
    cueTitle: 'Describe an advertisement or commercial that you found clever or memorable.',
    bullets: [
      'what product or service was advertised',
      'where you saw or heard it',
      'what happened in the advertisement',
      'and explain why it caught your attention.',
    ],
    followUpQuestions: [
      'Did the advert make you buy or look up the product?',
      'Do you usually skip ads when watching videos online?',
    ],
    part3ThemeRu: 'Реклама и поведение потребителей',
    part3Questions: [
      'How has targeted social media advertising changed consumer spending habits?',
      'Should advertisements aimed specifically at young children be restricted by law?',
      'What makes consumers trust a brand recommendation from an influencer versus a traditional advert?',
      'Do creative adverts actually improve a product’s reputation, or can too many ads annoy viewers?',
    ],
  },
  {
    id: 'p2-foreign-person',
    categoryRu: 'Культуры и общение',
    cueTitle: 'Describe an interesting conversation you had with someone from another country.',
    bullets: [
      'who the person was and where they were from',
      'how you met them',
      'what you talked about',
      'and explain what you learned from that conversation.',
    ],
    followUpQuestions: [
      'Did you have any language difficulties while talking?',
      'Would you like to visit their country one day?',
    ],
    part3ThemeRu: 'Межкультурная коммуникация и глобализация',
    part3Questions: [
      'How does direct contact with people from other cultures reduce stereotypes?',
      'Is globalisation making different countries look too similar to one another?',
      'Why is knowing cultural etiquette sometimes just as important as speaking a language fluently?',
      'Can international student exchange programmes benefit a country’s economy in the long run?',
    ],
  },
  {
    id: 'p2-invention',
    categoryRu: 'Наука и изобретения',
    cueTitle: 'Describe a modern invention or device (apart from a phone) that you could not easily live without.',
    bullets: [
      'what the invention is',
      'how often you use it in your daily life',
      'what problem it solves for you',
      'and explain what daily life would be like without it.',
    ],
    followUpQuestions: [
      'When was the last time this device broke down or was unavailable?',
      'Did previous generations in your family have this device?',
    ],
    part3ThemeRu: 'Научный прогресс и бытовые технологии',
    part3Questions: [
      'Which everyday invention of the last century has saved people the most time?',
      'Why do some technological breakthroughs create unexpected environmental or social problems?',
      'Should scientific research prioritise medical discoveries over space exploration?',
      'How can governments encourage young people to pursue careers in engineering and science?',
    ],
  },
  {
    id: 'p2-science-subject',
    categoryRu: 'Наука и образование',
    cueTitle: 'Describe an area of science or academic topic that you find fascinating.',
    bullets: [
      'what the topic or field is',
      'when you first became interested in it',
      'what recent fact or discovery fascinated you',
      'and explain why you think this field is important.',
    ],
    followUpQuestions: [
      'Do you follow science news or podcasts about this topic?',
      'Would you like to work in a related area?',
    ],
    part3ThemeRu: 'Популяризация науки и исследования',
    part3Questions: [
      'Why should ordinary citizens understand basic scientific principles even if they are not scientists?',
      'How can journalists explain complex research accurately without oversimplifying it?',
      'Why is public scepticism toward scientific advice growing in some parts of the world?',
      'Should universities fund theoretical research that has no immediate commercial profit?',
    ],
  },
  {
    id: 'p2-photo-memory',
    categoryRu: 'Воспоминания',
    cueTitle: 'Describe a photograph you took or own that captures a special moment.',
    bullets: [
      'when and where the photo was taken',
      'who or what appears in the picture',
      'what was happening at that moment',
      'and explain why this photograph is special to you.',
    ],
    followUpQuestions: [
      'Is this photo printed or saved on your phone?',
      'Do you enjoy showing old photos to guests?',
    ],
    part3ThemeRu: 'Фотография, память и цифровая эпоха',
    part3Questions: [
      'Do people focus too much on taking photos at events instead of enjoying the moment?',
      'How has the ability to edit photos easily changed our trust in news photography?',
      'Why are old family albums still treasured more than thousands of phone photos?',
      'Can a single photograph capture historical truth better than a written article?',
    ],
  },
  {
    id: 'p2-sport-event',
    categoryRu: 'Спорт и зрелища',
    cueTitle: 'Describe an exciting sports match or athletic competition you watched.',
    bullets: [
      'what sport and competition it was',
      'where you watched it and with whom',
      'what made the event particularly tense or exciting',
      'and explain how you felt at the end.',
    ],
    followUpQuestions: [
      'Do you play that sport yourself?',
      'Do you usually support a specific team or athlete?',
    ],
    part3ThemeRu: 'Большой спорт и общество',
    part3Questions: [
      'Are top professional athletes overpaid compared with essential workers like nurses or teachers?',
      'Does hosting huge international tournaments bring lasting benefits to a host city?',
      'Why do international sporting events create such strong feelings of national pride?',
      'What can be done to encourage more people to participate in sports rather than only watching them?',
    ],
  },
  {
    id: 'p2-advice',
    categoryRu: 'Советы и общение',
    cueTitle: 'Describe a piece of practical advice you gave to someone, or received from someone.',
    bullets: [
      'who was involved in the conversation',
      'what problem needed to be solved',
      'what the advice was',
      'and explain whether the advice worked in practice.',
    ],
    followUpQuestions: [
      'Do people often come to you for advice?',
      'Is it harder to take advice when it comes from family members?',
    ],
    part3ThemeRu: 'Экспертиза и обмен опытом',
    part3Questions: [
      'Why do people sometimes ignore good advice even when they asked for it?',
      'Whose advice do young people trust more today: parents, peers, or online experts?',
      'What makes someone qualified to give career or financial advice to others?',
      'How does giving unsolicited advice often backfire in personal relationships?',
    ],
  },
];
