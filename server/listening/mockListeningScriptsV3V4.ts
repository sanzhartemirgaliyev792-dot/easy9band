import {
  IELTS_EXAMINER_SPEC,
  type SpeakerVoiceSpec,
  type VariantAudioBlueprint,
} from './listeningScriptTypes.js';

// ============================================================================
// VARIANT 3 — Oakridge Leisure · Riverside Campus · Urban Microclimates · Deep-Sea
// ============================================================================

const V3_RECEPTIONIST: SpeakerVoiceSpec = {
  name: 'Receptionist',
  voice: 'Zephyr',
  style:
    'Warm, efficient British female leisure-centre receptionist, clear Southern English diction, friendly professional pace.',
};

const V3_CALLUM: SpeakerVoiceSpec = {
  name: 'Callum',
  voice: 'Puck',
  style:
    'Polite young British male caller enquiring about swimming and gym membership, natural conversational cadence with slight pauses.',
};

const V3_COORDINATOR: SpeakerVoiceSpec = {
  name: 'Coordinator',
  voice: 'Charon',
  style:
    'Welcoming, articulate British male university open-day coordinator, clear projection and steady guiding rhythm.',
};

const V3_DR_PATEL: SpeakerVoiceSpec = {
  name: 'Dr Patel',
  voice: 'Kore',
  style:
    'Insightful British female physical geography lecturer in a tutorial, encouraging yet constructively critical academic tone.',
};

const V3_NOAH: SpeakerVoiceSpec = {
  name: 'Noah',
  voice: 'Fenrir',
  style:
    'Thoughtful British male third-year geography undergraduate, engaged conversational academic register with occasional hesitation.',
};

const V3_LECTURER: SpeakerVoiceSpec = {
  name: 'Lecturer',
  voice: 'Charon',
  style:
    'Authoritative British male marine geology professor delivering an IELTS Part 4 academic lecture, crisp RP enunciation and clear signposting.',
};

export const VARIANT_3_BLUEPRINT: VariantAudioBlueprint = {
  variantId: 'v3',
  outputFileName: 'mock-test-3.mp3',
  title: 'Вариант 3 — Oakridge Leisure · Riverside Campus · Urban Microclimates · Deep-Sea Mining',
  targetDurationSeconds: 1920,
  examiner: IELTS_EXAMINER_SPEC,
  segments: [
    { id: 'v3-chime-start', kind: 'chime', durationMs: 900, label: 'Start chime' },
    {
      id: 'v3-intro',
      kind: 'examiner',
      part: 'Intro',
      label: 'Official IELTS Academic opening announcement',
      text:
        'IELTS Academic Listening Test. You will hear a number of different recordings, and you will have to answer questions on what you hear. ' +
        'There will be time for you to read the instructions and questions, and you will have a chance to check your work. ' +
        'All the recordings will be played once only. The test is in four parts. ' +
        'At the end of the test, you will be given two minutes to check and transfer your answers. ' +
        'Now turn to Part 1.',
    },
    { id: 'v3-gap-0', kind: 'silence', seconds: 2, label: 'Transition pause', part: 'Part 1' },
    {
      id: 'v3-p1-intro',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 introduction (Q1–5)',
      text:
        'Part 1. You will hear a man phoning Oakridge Sports and Leisure Centre to enquire about a new membership. ' +
        'First, you have some time to look at questions 1 to 5.',
    },
    { id: 'v3-p1-read-1', kind: 'silence', seconds: 22, label: 'Reading time: Q1–5', part: 'Part 1' },
    {
      id: 'v3-p1-cue-1',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q1–5',
      text: 'Now listen carefully and answer questions 1 to 5.',
    },
    {
      id: 'v3-p1-a1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Applicant details & address (Q1–3)',
      speakers: [V3_RECEPTIONIST, V3_CALLUM],
      turns: [
        {
          speaker: 'Receptionist',
          text: 'Good morning, Oakridge Sports and Leisure Centre, how can I help you today?',
        },
        {
          speaker: 'Callum',
          text: 'Hi there. <breath> I moved to Oakridge last week and walked past your building yesterday evening. I would really like to join, mainly to use the twenty-five-metre pool and the fitness studio.',
        },
        {
          speaker: 'Receptionist',
          text: 'You are very welcome! We have just refurbished the changing rooms as well. I can set up your application over the phone right now if you have a couple of minutes. Could I take your full name first?',
        },
        {
          speaker: 'Callum',
          text: 'Yes, of course. My first name is Callum, C-A-L-L-U-M, and my surname is Whitaker.',
        },
        {
          speaker: 'Receptionist',
          text: 'Whitaker—let me check the spelling on that. Is it double T and E-R at the end, like W-H-I-T-T-A-K-E-R?',
        },
        {
          speaker: 'Callum',
          text: 'People always put an extra T in, |yeah| <breath> Actually it is just one T, so W-H-I-T-A-K-E-R.',
        },
        {
          speaker: 'Receptionist',
          text: 'Single T, W-H-I-T-A-K-E-R. Got it. Now, what is your current home address for the registration form?',
        },
        {
          speaker: 'Callum',
          text: 'Until Monday I was staying temporarily with my cousin at 12 Stanley Grove, <breath> but my own lease has started now at 48 Bramley Road.',
        },
        {
          speaker: 'Receptionist',
          text: '48 Bramley Road. Is Bramley spelt B-R-A-M-L-E-Y, like the cooking apples?',
        },
        {
          speaker: 'Callum',
          text: '|Mhm| exactly like the apples—B-R-A-M-L-E-Y.',
        },
        {
          speaker: 'Receptionist',
          text: 'Lovely street, that. And do you happen to know the postcode for 48 Bramley Road?',
        },
        {
          speaker: 'Callum',
          text: 'Let me check my tenancy email so I do not mix up the last letter... right, it is O-X-2, 7-L-P. Wait—let me read that again carefully. Yes, O-X-2, 7-L-P, P for Papa, not B.',
        },
        {
          speaker: 'Receptionist',
          text: 'O-X-2, 7-L-P. Thank you, that shows straight up on our local map.',
        },
      ],
    },
    {
      id: 'v3-p1-a2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Swimming slot & membership fee (Q4–5)',
      speakers: [V3_RECEPTIONIST, V3_CALLUM],
      turns: [
        {
          speaker: 'Receptionist',
          text: 'Now, Callum, we ask new swimmers roughly when they hope to book lane sessions so we can manage pool numbers smoothly. Would mornings or evenings suit you better?',
        },
        {
          speaker: 'Callum',
          text: 'I teach at a secondary school near the station, so mornings are impossible during term time. <breath> I thought about Wednesday nights at first, though that clashes with my five-a-side football match. So Tuesday evenings would be ideal—say around seven o’clock.',
        },
        {
          speaker: 'Receptionist',
          text: 'Tuesday evenings are actually much quieter than Wednesdays, so you will have plenty of lane space. Now let us look at membership tiers. Our All-Hours Peak package is forty-five pounds a month, which covers weekdays after five and weekends.',
        },
        {
          speaker: 'Callum',
          text: 'Right, forty-five pounds. Wait—if I want to swim on Tuesday evenings at seven, does that count as peak?',
        },
        {
          speaker: 'Receptionist',
          text: 'Good catch—our evening peak window actually finishes at six-thirty, so any swim session starting after six-thirty qualifies for our Off-Peak plan! That brings the monthly fee down to thirty-eight pounds, provided you avoid the four-to-six-thirty rush and Saturday mornings.',
        },
        {
          speaker: 'Callum',
          text: 'Oh, brilliant! Seven o’clock on Tuesdays and late weekday gym visits fit easily into off-peak, then. Let us go with the thirty-eight-pound monthly off-peak option, please.',
        },
      ],
    },
    { id: 'v3-p1-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 1' },
    {
      id: 'v3-p1-mid-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 midpoint prompt (Q6–10)',
      text: 'Before you hear the rest of the conversation, you have some time to look at questions 6 to 10.',
    },
    { id: 'v3-p1-read-2', kind: 'silence', seconds: 22, label: 'Reading time: Q6–10', part: 'Part 1' },
    {
      id: 'v3-p1-cue-2',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q6–10',
      text: 'Now listen and answer questions 6 to 10.',
    },
    {
      id: 'v3-p1-b1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Health note & induction (Q6–7)',
      speakers: [V3_RECEPTIONIST, V3_CALLUM],
      turns: [
        {
          speaker: 'Receptionist',
          text: 'Before I finalise the form, there is a quick health screening section. Do you have any heart conditions, asthma, or joint injuries our gym team should be aware of?',
        },
        {
          speaker: 'Callum',
          text: 'Nothing serious like asthma or blood pressure. Years ago I strained a muscle in my shoulder, though that healed completely. <breath> More recently—about eight months back—I sprained my left ankle playing football. It is fine for swimming, though I should probably go easy on heavy treadmill sprints at first.',
        },
        {
          speaker: 'Receptionist',
          text: 'I will note down previous ankle injury on your profile so the staff can suggest low-impact warm-ups. Because you mentioned the fitness studio, would you like our standard group orientation on Friday, or a short one-to-one induction?',
        },
        {
          speaker: 'Callum',
          text: 'Because of that ankle, a one-to-one session sounds much safer. Would that be with the duty lifeguard or a fitness instructor?',
        },
        {
          speaker: 'Receptionist',
          text: 'Lifeguards stay poolside at all times—we will book your thirty-minute equipment induction with a personal trainer. They can build a tailored programme around your ankle.',
        },
        {
          speaker: 'Callum',
          text: 'A personal trainer—great, thank you.',
        },
      ],
    },
    {
      id: 'v3-p1-b2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Lockers, parking & card collection (Q8–10)',
      speakers: [V3_RECEPTIONIST, V3_CALLUM],
      turns: [
        {
          speaker: 'Callum',
          text: 'Just three quick practical things before we hang up. For the changing-room lockers, do I need to bring my own padlock?',
        },
        {
          speaker: 'Receptionist',
          text: 'No, we phased out padlocks last autumn. All lockers now take a refundable pound coin—or a standard trolley token of the same size—and you get it straight back when you open the door.',
        },
        {
          speaker: 'Callum',
          text: 'Okay, I will keep a pound coin in my swim bag. Also, if I drive over after school, is parking free for members?',
        },
        {
          speaker: 'Receptionist',
          text: 'It is, yes, up to a limit. Visitors pay three pounds per visit, whereas members get two hours of free parking—just scan your barcode at the barrier machine. Keep in mind that staying beyond two hours triggers the standard town-centre hourly charge.',
        },
        {
          speaker: 'Callum',
          text: 'Two hours is plenty for a swim and shower. Where do I pick up my actual membership card on Tuesday?',
        },
        {
          speaker: 'Receptionist',
          text: 'Usually we post cards out, which takes five working days, <breath> but since you want to start this coming Tuesday, we will print yours today and leave it waiting at main reception. Just show some photo ID when you walk through the glass doors—ignore the side café counter.',
        },
        {
          speaker: 'Callum',
          text: 'Main reception, got it. Thanks so much for sorting everything out so quickly!',
        },
      ],
    },
    { id: 'v3-p1-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 1 pause', part: 'Part 1' },
    {
      id: 'v3-p1-check-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 check answers',
      text: 'That is the end of Part 1. You now have half a minute to check your answers to Part 1.',
    },
    { id: 'v3-p1-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 1', part: 'Part 1' },

    // ---------------- PART 2 ----------------
    {
      id: 'v3-p2-intro',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 introduction (Q11–14)',
      text:
        'Now turn to Part 2. You will hear an open-day coordinator welcoming prospective students and parents to Riverside University Campus. ' +
        'First, you have some time to look at questions 11 to 14.',
    },
    { id: 'v3-p2-read-1', kind: 'silence', seconds: 24, label: 'Reading time: Q11–14', part: 'Part 2' },
    {
      id: 'v3-p2-cue-1',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q11–14',
      text: 'Now listen carefully and answer questions 11 to 14.',
    },
    {
      id: 'v3-p2-a',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 monologue — Campus Open Day briefing (Q11–14)',
      speaker: V3_COORDINATOR,
      text:
        'Good morning, everyone, and a very warm welcome to Riverside University’s autumn Open Day! My name is Graham Lewis, and I am coordinating today’s campus events. Before you head off to your subject talks, please let me share four important practical updates so your day runs smoothly. ' +
        'First, please note a venue change for the Vice-Chancellor’s official welcome address at ten o’clock. You may have read in your digital programme that it was scheduled for the Main Auditorium. Fortunately, registration numbers matched our original projections, and the new sound system passed every test yesterday afternoon; however, scaffolding crews had to close the auditorium overnight because leaking tiles on the roof are currently being replaced. Therefore, the ten-o’clock welcome has been moved across the lawn to the Great Library Atrium. ' +
        'Second, let me explain how to get around without wearing yourselves out, as Riverside stretches almost two kilometres from river to sports fields. Free electric shuttle buses operate throughout the day right outside the Main Gate. On normal term-time weekdays they run every fifteen minutes, and on Sundays every twenty minutes, but specially for today’s Open Day we have doubled the fleet so a shuttle leaves the Main Gate every ten minutes—just look for the blue route boards. ' +
        'Third, if you are hoping to join one of our popular demonstrations inside the autonomous robotics laboratory this afternoon, there is a small booking rule. Unlike general lecture halls, numbers in the lab are strictly capped at sixteen visitors per half-hour slot. You do not need to show photo ID at the laboratory door, and flat walking shoes are already fine without special safety boots—all you need to do beforehand is write your name on the department sign-up sheet at the Engineering stall before noon. ' +
        'Finally, if you picked up one of our yellow paper Open Day wristbands at the Welcome Tent, do keep it on your wrist all day. Printed subject booklets and course guides are already free to everyone at every stall regardless of whether you have a wristband, and buffet lunches in the dining hall remain charged at the normal student price. What your wristband entitles you to is unlimited free tea, coffee, and hot chocolate from any of our outdoor drinks kiosks whenever you fancy warming up.',
    },
    { id: 'v3-p2-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 2' },
    {
      id: 'v3-p2-mid-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 map prompt (Q15–20)',
      text: 'Before you hear the rest of the talk, you have some time to look at questions 15 to 20.',
    },
    { id: 'v3-p2-read-2', kind: 'silence', seconds: 26, label: 'Reading time: Q15–20', part: 'Part 2' },
    {
      id: 'v3-p2-cue-2',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q15–20',
      text: 'Now listen and answer questions 15 to 20.',
    },
    {
      id: 'v3-p2-b1',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 map directions — Q15–17',
      speaker: V3_COORDINATOR,
      text:
        'Now please unfold your printed map of Riverside Campus so we can orient ourselves before you set off. At the very bottom centre you will see the Main Gate where you entered, with the Welcome Tent tucked slightly to the north-east of the gate. Running straight north from the Main Gate is our broad central footpath leading past the Clock Tower on the left and straight across Central Lawn toward the Footbridge over the River Camber. ' +
        'Let us start with the Engineering Pavilion, where those robotics sign-up sheets are located. Walk north past the Welcome Tent until you reach the east-west road on the right-hand side of Central Lawn, marked Science Avenue. Turn right onto Science Avenue and walk a short distance east past the edge of the lawn. On the northern side of Science Avenue, facing the grass, sits the modern glass-fronted Engineering Pavilion. Do not walk all the way to the far eastern end of Science Avenue—that larger brick block at the far corner is our indoor sports hall. ' +
        'Next, for anyone craving breakfast or lunch, the Student Union Café has gorgeous views of the water. From Central Lawn, keep heading straight north along the main footpath toward the River Camber, stopping just before you step onto the wooden Footbridge. Immediately to your left—that is, just west of the Footbridge on the southern riverbank—stands the Student Union Café with outdoor picnic benches. ' +
        'If you have questions about entry grades, accommodation guarantees, or tuition bursaries, make your way to the Admissions Helpdesk. Instead of walking all the way up to Central Lawn, turn right right after entering through the Main Gate onto College Road, heading east past the Welcome Tent. Just north of College Road, roughly opposite the south-eastern corner of Central Lawn, you will spot the white marquee housing our Admissions Helpdesk.',
    },
    {
      id: 'v3-p2-b2',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 map directions — Q18–20',
      speaker: V3_COORDINATOR,
      text:
        'Now let us cross the water to locate the University Boathouse, which hosts rowing taster sessions until three o’clock. Walk all the way up the central footpath past Central Lawn, cross directly over the River Camber via the Footbridge, and look immediately to your right along the northern riverbank. Set back slightly from the water on that northern bank is the timber-clad University Boathouse. ' +
        'For any visitor needing first aid, quiet prayer space, or a sensory break away from the Open Day crowds, we also maintain a Medical and Quiet Room. Go back to the southern edge of campus and follow College Road west past the Clock Tower until you almost reach the south-western corner of the grounds. Sitting neatly on the northern side of College Road at that far western end is the calm single-storey building used as our Medical and Quiet Room. ' +
        'Finally, if you are attending portfolio reviews or film screenings, you will need the Arts and Media Hall. Head north-west from the Clock Tower across West Quad Walk—or simply walk straight west off the side of Central Lawn. Directly to the west of Central Lawn, on the northern side of West Quad Walk, stands the Arts and Media Hall with two large digital banners outside. Keep in mind that the smaller stone cottage tucked much further north-west by the river bend is only an old university archive store, closed to the public today. Enjoy exploring Riverside!',
    },
    { id: 'v3-p2-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 2 pause', part: 'Part 2' },
    {
      id: 'v3-p2-check-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 check answers',
      text: 'That is the end of Part 2. You now have half a minute to check your answers to Part 2.',
    },
    { id: 'v3-p2-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 2', part: 'Part 2' },

    // ---------------- PART 3 ----------------
    {
      id: 'v3-p3-intro',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 introduction (Q21–25)',
      text:
        'Now turn to Part 3. You will hear a geography student called Noah talking to his tutor, Dr Patel, about his dissertation fieldwork on urban microclimates. ' +
        'First, you have some time to look at questions 21 to 25.',
    },
    { id: 'v3-p3-read-1', kind: 'silence', seconds: 26, label: 'Reading time: Q21–25', part: 'Part 3' },
    {
      id: 'v3-p3-cue-1',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q21–25',
      text: 'Now listen carefully and answer questions 21 to 25.',
    },
    {
      id: 'v3-p3-a1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Park selection, sensors & humidity spike (Q21–23)',
      speakers: [V3_DR_PATEL, V3_NOAH],
      turns: [
        {
          speaker: 'Dr Patel',
          text: 'Come in, Noah. Take a seat. I have read through your draft fieldwork chapter on daytime cooling in three inner-city parks—very methodical work overall. Before we dissect the graphs, remind me what made you pick those three specific parks in the first place?',
        },
        {
          speaker: 'Noah',
          text: 'Well, at first I thought I ought to choose parks roughly equidistant from the geography building so I could cycle between them quickly. <breath> Actually, when I looked closer at council records, they were not equal distances at all, and pedestrian counts varied wildly too. What really sold me was how sharply they contrasted in tree canopy cover—one is practically open turf, one has scattered plane trees, and the third has dense mature oaks.',
        },
        {
          speaker: 'Dr Patel',
          text: 'That makes complete experimental sense; having that clear structural gradient gives your comparisons real teeth. Now, in Section Two you flagged an anomaly with your portable temperature loggers during week two. Did rain get into the battery packs overnight?',
        },
        {
          speaker: 'Noah',
          text: 'Surprisingly no—the waterproof housings stayed bone dry, and thankfully none of the park runners knocked the tripods over either. <breath> The headache was solar exposure around twelve-thirty: two of my loggers sat under patchy birch branches, so one caught direct sunbeams while the other sat in deep leaf shadow, skewing their midday readings by nearly two degrees.',
        },
        {
          speaker: 'Dr Patel',
          text: '|Mhm| micro-shading always catches field researchers off guard on clear summer days. Still, look at Figure Four—that sudden jump in relative humidity at three p.m. across the central square was genuinely striking. Could a passing drizzle shower explain it?',
        },
        {
          speaker: 'Noah',
          text: 'That was my first hunch too, until I checked the airport met log—not a drop of rain fell within twenty miles. And hot tarmac radiates dry heat, which actually lowers relative humidity.',
        },
        {
          speaker: 'Dr Patel',
          text: 'Wait—did the municipal gardeners switch on that large ornamental fountain in the middle of the square at half past two?',
        },
        {
          speaker: 'Noah',
          text: 'Yes! Once I stood downwind of the spray basin, the breeze carried cool mist straight over my tripod. Evaporation from the fountain explains the whole afternoon peak.',
        },
      ],
    },
    {
      id: 'v3-p3-a2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Satellite maps & presentation focus (Q24–25)',
      speakers: [V3_DR_PATEL, V3_NOAH],
      turns: [
        {
          speaker: 'Dr Patel',
          text: 'Make sure you note that fountain schedule explicitly in your site log—it turns a puzzling outlier into an insightful observation. Now, you wrote in your email that you were tempted to download commercial satellite thermal maps to overlay onto your park diagrams. Honestly, I would steer clear of them.',
        },
        {
          speaker: 'Noah',
          text: 'Really? Is the university licence expired, or were there too many clouds during my July survey week?',
        },
        {
          speaker: 'Dr Patel',
          text: 'Neither—we have full campus access and the July skies were spotless. The catch is spatial resolution. Each thermal pixel on open-access Landsat tiles measures roughly thirty by thirty metres, and your smallest pocket park is barely forty metres wide! One pixel blurs pavement, benches, and lawn together.',
        },
        {
          speaker: 'Noah',
          text: 'Right, |yeah| that would completely smudge out the canopy differences I spent six weeks measuring on foot. Good thing I checked before building the maps. That leaves me deciding what to put front and centre in Friday’s ten-minute seminar slides.',
        },
        {
          speaker: 'Dr Patel',
          text: 'You have quite a bit of material—transcripts from the park maintenance staff, ten-year city climate tables, plus your paired transect logs.',
        },
        {
          speaker: 'Noah',
          text: 'If I only get ten minutes, quoting the gardeners might feel anecdotal, and the ten-year averages are easy to stick on a reference handout. <breath> What listeners really remember is seeing hour-by-hour temperature gaps between shaded and unshaded footpaths side by side.',
        },
        {
          speaker: 'Dr Patel',
          text: 'Spot on. Lead with those hourly shade-versus-sunlight curves and keep everything else brief.',
        },
      ],
    },
    { id: 'v3-p3-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 3' },
    {
      id: 'v3-p3-mid-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 midpoint prompt (Q26–30)',
      text: 'Before you hear the rest of the discussion, you have some time to look at questions 26 to 30.',
    },
    { id: 'v3-p3-read-2', kind: 'silence', seconds: 26, label: 'Reading time: Q26–30', part: 'Part 3' },
    {
      id: 'v3-p3-cue-2',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q26–30',
      text: 'Now listen and answer questions 26 to 30.',
    },
    {
      id: 'v3-p3-b1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Report revisions (Q26–28)',
      speakers: [V3_DR_PATEL, V3_NOAH],
      turns: [
        {
          speaker: 'Dr Patel',
          text: 'Let us walk rapidly through the remaining edits for your written dissertation before submission next month. Starting with your literature review—you traced urban park design all the way back to nineteenth-century industrial London.',
        },
        {
          speaker: 'Noah',
          text: 'Too far back? I worried eight pages on Victorian squares felt a bit bloated before getting to modern sensors.',
        },
        {
          speaker: 'Dr Patel',
          text: 'Precisely. Keep one punchy paragraph on Victorian context, trim the rest of the historical background right down, and give those words to recent cooling studies instead. What about your equipment setup chapter?',
        },
        {
          speaker: 'Noah',
          text: 'I listed the logger model and battery voltage, though I realised last night I never explained how I cross-checked all six sensors in the lab cold-room before going outdoors.',
        },
        {
          speaker: 'Dr Patel',
          text: 'Add a step-by-step paragraph explaining those calibration checks—examiners look straight for baseline accuracy before trusting field numbers. Do you think you need extra night-time measurements as well?',
        },
        {
          speaker: 'Noah',
          text: 'My ethics permit only covered daylight park opening hours, so night data is off the table anyway.',
        },
        {
          speaker: 'Dr Patel',
          text: 'Fair enough—leave night readings out and just clarify the calibration method. Now let us glance at your results graphs. The line plots look tidy, though readers cannot tell how widely individual readings scattered around each hourly mean.',
        },
        {
          speaker: 'Noah',
          text: 'Easy fix—I can regenerate the charts with vertical error bars showing standard deviation for each hour.',
        },
        {
          speaker: 'Dr Patel',
          text: 'Yes, error-bar charts will make your statistical claims look far more rigorous.',
        },
      ],
    },
    {
      id: 'v3-p3-b2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Data tables & conclusion (Q29–30)',
      speakers: [V3_DR_PATEL, V3_NOAH],
      turns: [
        {
          speaker: 'Dr Patel',
          text: 'Moving down to pages eighteen through twenty-three: you pasted four massive spreadsheets of raw hourly readings straight into the middle of the main discussion.',
        },
        {
          speaker: 'Noah',
          text: 'I wanted to prove I had not cherry-picked values, <breath> though honestly it breaks up the prose terribly, doesn’t it? Should I delete the raw tables altogether?',
        },
        {
          speaker: 'Dr Patel',
          text: 'Definitely do not delete your primary evidence! Simply shift those long raw tables into an appendix at the back, and keep one crisp summary table inside the chapter. What about street traffic counts—do we need to go back and re-tally passing cars?',
        },
        {
          speaker: 'Noah',
          text: 'Traffic volumes did not correlate at all with morning canopy temperatures, so recounting cars feels pointless.',
        },
        {
          speaker: 'Dr Patel',
          text: 'Agreed. That brings us to your conclusion. At present it wraps up in half a page by simply repeating your numbers. City planners reading your dissertation want concrete takeaways on tree species and bench spacing.',
        },
        {
          speaker: 'Noah',
          text: 'Right, so instead of merely restating statistics, I will build out practical planning recommendations for council landscape architects.',
        },
        {
          speaker: 'Dr Patel',
          text: 'Expand those planning recommendations thoroughly and you will have a first-class thesis.',
        },
      ],
    },
    { id: 'v3-p3-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 3 pause', part: 'Part 3' },
    {
      id: 'v3-p3-check-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 check answers',
      text: 'That is the end of Part 3. You now have half a minute to check your answers to Part 3.',
    },
    { id: 'v3-p3-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 3', part: 'Part 3' },

    // ---------------- PART 4 ----------------
    {
      id: 'v3-p4-intro',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 introduction (Q31–40)',
      text:
        'Now turn to Part 4. You will hear part of a marine science lecture about deep-sea polymetallic nodules and seabed mining. ' +
        'First, you have some time to look at questions 31 to 40.',
    },
    { id: 'v3-p4-read', kind: 'silence', seconds: 38, label: 'Reading time: Q31–40', part: 'Part 4' },
    {
      id: 'v3-p4-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Start Q31–40',
      text: 'Now listen carefully and answer questions 31 to 40.',
    },
    {
      id: 'v3-p4-seg1',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Formation & composition of abyssal nodules (Q31–33)',
      speaker: V3_LECTURER,
      text:
        'Good afternoon, everyone. Today we leave sunlit coral reefs behind and descend into one of the least explored frontiers on Earth: the abyssal ocean floor, and the intense scientific and political debate surrounding deep-sea polymetallic nodules. ' +
        'First, let us clarify where these remarkable mineral lumps actually sit. Between Hawaii and Mexico lies a vast submarine expanse called the Clarion-Clipperton Zone. Here, across flat mud plains plunging at depths well below four thousand metres—far darker and colder than any surface ocean—trillions of potato-sized black rocks lie loosely scattered across the surface without being buried beneath rock strata. ' +
        'Chemically, oceanographers value these polymetallic nodules because each lump concentrates four high-demand metals used in modern electronics and industrial steel alloys: cobalt, nickel, copper, and manganese. Unlike land-based copper mines, where ore bodies must be blasted out of solid mountains, seabed nodules sit open on the soft plain waiting to be scooped up. ' +
        'Yet their astonishing age explains why conservation biologists treat them with extreme caution. A single nodule forms through microscopic chemical precipitation over millions of years—adding barely a few millimetres every million years as dissolved metals slowly crystalise around a tiny hard nucleus resting on the seabed, such as a mineral grain, a broken shell fragment, or ancient fossilised shark teeth. Once harvested, those formations will not regrow within any human timescale.',
    },
    {
      id: 'v3-p4-seg2',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Environmental risks & ecological recovery (Q34–37)',
      speaker: V3_LECTURER,
      text:
        'Let us examine what happens ecologically when prototype robotic harvester tracks crawl across that ancient mud plain. First, as giant collector vehicles vacuum up the nodules and pump slurry upward through vertical riser pipes, their treads and discharge plumes kick up dense, lingering clouds of fine sediment. In the calm abyssal currents, those clouds do not settle cleanly back onto the spot where they started. Instead, suspended plumes can drift tens of kilometres beyond the licensed mining strip, gradually burying delicate suspension-feeding creatures—most notably fragile glass-like deep-sea sponges that require crystal-clear water to filter microscopic organic nutrients. ' +
        'Environmental impact teams are equally concerned about energy radiating far beyond physical mud tracks. Around the clock, surface support ships, underwater hydraulic pumps, and electric thrusters generate continuous low-frequency acoustic noise. Because sound travels dramatically farther underwater than in air, marine acousticians warn that uninterrupted industrial rumble could interfere with long-distance whale navigation across entire ocean basins, masking natural calls and feeding clicks. ' +
        'Crucially, deep-sea ecosystems operate on radically slower biological clocks than tropical forests. With no sunlight to power photosynthesis, abyssal animals rely entirely on sparse flakes of marine snow drifting down from surface waters thousands of metres above. Because seabed food is so scarce, field surveys of small experimental plough tracks carved back in the nineteen-eighties show stark wheel ruts remaining untouched nearly forty years later—demonstrating that disturbed abyssal habitats may take many centuries to recover, if they ever regain their original biodiversity at all.',
    },
    {
      id: 'v3-p4-seg3',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Industrial debate & policy moratorium (Q38–40)',
      speaker: V3_LECTURER,
      text:
        'Why, then, are commercial consortiums investing billions of dollars into deep-ocean extraction prototypes? Supporters argue that decarbonising global transport and electricity grids demands unprecedented quantities of nickel and cobalt, while terrestrial rainforest mining brings heavy deforestation, freshwater pollution, and human rights abuses. From their perspective, tapping concentrated ocean ores could accelerate the global energy transition without tearing up fragile tropical landscapes. ' +
        'However, battery chemists and circular-economy researchers challenge whether seabed cobalt is truly indispensable. Over the past five years, major electric-vehicle manufacturers across Asia and Europe have shifted rapidly toward lithium-iron-phosphate chemistry—demonstrating how newer iron-based batteries can dramatically reduce industrial demand for cobalt and nickel altogether, while automated urban recycling plants recover existing metals from retired packs. ' +
        'Faced with unresolved scientific unknowns—including recent measurements hinting that nodules may even play a subtle chemical role in dark-oxygen production on the seafloor—governance talks at the International Seabed Authority remain fiercely divided. Rather than rushing into commercial licences under incomplete guidelines, over two dozen coastal and island nations, backed by major automotive and electronics brands, have called for a formal international moratorium on deep-sea mining until independent baseline surveys and binding environmental safeguards are firmly established.',
    },
    { id: 'v3-p4-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 4 pause', part: 'Part 4' },
    {
      id: 'v3-p4-check-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 check answers',
      text: 'That is the end of Part 4. You now have half a minute to check your answers to Part 4.',
    },
    { id: 'v3-p4-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 4', part: 'Part 4' },

    // ---------------- FINAL 2-MINUTE TRANSFER ----------------
    {
      id: 'v3-transfer-cue',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Two-minute final check announcement',
      text: 'That is the end of the Listening test. You now have two minutes to check and transfer your answers.',
    },
    { id: 'v3-transfer-wait-1', kind: 'silence', seconds: 85, label: 'Transfer window (first 85s)', part: 'Transfer' },
    {
      id: 'v3-transfer-warn',
      kind: 'examiner',
      part: 'Transfer',
      label: '30-second warning',
      text: 'You have thirty seconds remaining.',
    },
    { id: 'v3-transfer-wait-2', kind: 'silence', seconds: 21, label: 'Transfer window (final 21s)', part: 'Transfer' },
    { id: 'v3-chime-end', kind: 'chime', durationMs: 900, label: 'End chime' },
    {
      id: 'v3-closing',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Final submission instruction',
      text: 'That is the end of the Listening test. Please submit your answers now.',
    },
  ],
};

// ============================================================================
// VARIANT 4 — Meadowbrook Farm · Kewfield Gardens · Bilingualism · Geothermal
// ============================================================================

const V4_HANNAH: SpeakerVoiceSpec = {
  name: 'Hannah',
  voice: 'Zephyr',
  style:
    'Cheerful, helpful British female organic-farm shop coordinator, natural West Country warmth with crisp clear pronunciation.',
};

const V4_TOM: SpeakerVoiceSpec = {
  name: 'Tom',
  voice: 'Puck',
  style:
    'Friendly British male customer calling to set up a weekly vegetable box order, polite and relaxed conversational pacing.',
};

const V4_GUIDE: SpeakerVoiceSpec = {
  name: 'Guide',
  voice: 'Kore',
  style:
    'Knowledgeable British female head gardener welcoming visitors to a botanical garden, refined clear projection and calm guiding rhythm.',
};

const V4_LIAM: SpeakerVoiceSpec = {
  name: 'Liam',
  voice: 'Fenrir',
  style:
    'Inquisitive British male postgraduate psychology student, conversational academic tone with thoughtful pauses.',
};

const V4_PRIYA: SpeakerVoiceSpec = {
  name: 'Priya',
  voice: 'Zephyr',
  style:
    'Articulate British-Indian female psycholinguistics researcher, analytical yet warm collaborative peer tone.',
};

const V4_LECTURER: SpeakerVoiceSpec = {
  name: 'Lecturer',
  voice: 'Kore',
  style:
    'Authoritative British female earth-sciences professor delivering a formal Part 4 lecture, crisp RP clarity and strong rhetorical signposting.',
};

export const VARIANT_4_BLUEPRINT: VariantAudioBlueprint = {
  variantId: 'v4',
  outputFileName: 'mock-test-4.mp3',
  title: 'Вариант 4 — Meadowbrook Farm · Kewfield Gardens · Bilingualism · Geothermal Energy',
  targetDurationSeconds: 1920,
  examiner: IELTS_EXAMINER_SPEC,
  segments: [
    { id: 'v4-chime-start', kind: 'chime', durationMs: 900, label: 'Start chime' },
    {
      id: 'v4-intro',
      kind: 'examiner',
      part: 'Intro',
      label: 'Official IELTS Academic opening announcement',
      text:
        'IELTS Academic Listening Test. You will hear a number of different recordings, and you will have to answer questions on what you hear. ' +
        'There will be time for you to read the instructions and questions, and you will have a chance to check your work. ' +
        'All the recordings will be played once only. The test is in four parts. ' +
        'At the end of the test, you will be given two minutes to check and transfer your answers. ' +
        'Now turn to Part 1.',
    },
    { id: 'v4-gap-0', kind: 'silence', seconds: 2, label: 'Transition pause', part: 'Part 1' },
    {
      id: 'v4-p1-intro',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 introduction (Q1–5)',
      text:
        'Part 1. You will hear a customer phoning Meadowbrook Organic Farm to set up a weekly seasonal vegetable box delivery. ' +
        'First, you have some time to look at questions 1 to 5.',
    },
    { id: 'v4-p1-read-1', kind: 'silence', seconds: 22, label: 'Reading time: Q1–5', part: 'Part 1' },
    {
      id: 'v4-p1-cue-1',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q1–5',
      text: 'Now listen carefully and answer questions 1 to 5.',
    },
    {
      id: 'v4-p1-a1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Customer address & postcode (Q1–3)',
      speakers: [V4_HANNAH, V4_TOM],
      turns: [
        {
          speaker: 'Hannah',
          text: 'Good morning, Meadowbrook Organic Farm, Hannah speaking. How can I help you today?',
        },
        {
          speaker: 'Tom',
          text: 'Oh, hi Hannah! <breath> I tasted some of your heritage tomatoes at a neighbour’s barbecue on Sunday and they told me you deliver weekly veg boxes straight to the door. Could I sign up?',
        },
        {
          speaker: 'Hannah',
          text: 'We certainly do—that is lovely to hear! Let me open a new customer order sheet for you. First, could I take your full name, please?',
        },
        {
          speaker: 'Tom',
          text: 'Sure, it is Tom Fletcher. That is F-L-E-T-C-H-E-R.',
        },
        {
          speaker: 'Hannah',
          text: 'Tom Fletcher, F-L-E-T-C-H-E-R. Nice and straightforward. And where would we be delivering the box to?',
        },
        {
          speaker: 'Tom',
          text: 'I am at 19 Hawthorn Close—near the old mill pond on the north side of town.',
        },
        {
          speaker: 'Hannah',
          text: '19 Hawthorn Close. Quick check on the spelling: does your street sign have an E on the end of Hawthorn, or no E?',
        },
        {
          speaker: 'Tom',
          text: 'Wait, let me picture the road sign at the corner... |yeah| no E at the end. It is H-A-W-T-H-O-R-N, Hawthorn Close.',
        },
        {
          speaker: 'Hannah',
          text: 'H-A-W-T-H-O-R-N, lovely. And what is your postcode, Tom?',
        },
        {
          speaker: 'Tom',
          text: 'It is B-A-1-2, 6-N-R.',
        },
        {
          speaker: 'Hannah',
          text: 'Let me repeat that back: B-A-1-2, 6-M-R, M for Mike?',
        },
        {
          speaker: 'Tom',
          text: 'No, N for November—6-N-R, B-A-1-2 6-N-R.',
        },
        {
          speaker: 'Hannah',
          text: 'Thank goodness I checked—B-A-1-2 6-N-R is right on our main local route.',
        },
      ],
    },
    {
      id: 'v4-p1-a2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Box size & weekly price (Q4–5)',
      speakers: [V4_HANNAH, V4_TOM],
      turns: [
        {
          speaker: 'Hannah',
          text: 'Now, we pack three sizes of seasonal vegetable box each week. The small box has six varieties for solo cooks, the medium box carries nine seasonal crops ideal for couples or small families, and the large family crate weighs roughly ten kilos.',
        },
        {
          speaker: 'Tom',
          text: 'There are three of us in the house—my wife, myself, and our toddler. At first I wondered about the large crate, <breath> though ten kilos sounds like we might end up wasting greens if we eat out twice a week. Let us try the medium box to start with.',
        },
        {
          speaker: 'Hannah',
          text: 'You can always bump it up later on your account if needed, so medium is a very sensible place to begin. Normally the medium box is twenty-eight pounds a week including delivery, <breath> however because you live inside our zero-emission van zone under four miles from the farm, you get our local discount—bringing the weekly cost down to twenty-four pounds.',
        },
        {
          speaker: 'Tom',
          text: 'Twenty-four pounds including delivery? That is actually less than we spend at the supermarket! Sign me up for that.',
        },
      ],
    },
    { id: 'v4-p1-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 1' },
    {
      id: 'v4-p1-mid-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 midpoint prompt (Q6–10)',
      text: 'Before you hear the rest of the conversation, you have some time to look at questions 6 to 10.',
    },
    { id: 'v4-p1-read-2', kind: 'silence', seconds: 22, label: 'Reading time: Q6–10', part: 'Part 1' },
    {
      id: 'v4-p1-cue-2',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q6–10',
      text: 'Now listen and answer questions 6 to 10.',
    },
    {
      id: 'v4-p1-b1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Delivery day, swaps & extras (Q6–8)',
      speakers: [V4_HANNAH, V4_TOM],
      turns: [
        {
          speaker: 'Hannah',
          text: 'Great! Let me check which van run covers B-A-1-2. Our vans go south toward the abbey on Wednesdays, <breath> and they do the north-side mill-pond loop—including Hawthorn Close—every Thursday between eight and eleven in the morning.',
        },
        {
          speaker: 'Tom',
          text: 'Thursday morning works brilliantly; I work from home on Thursdays anyway. Oh—can we request not to get a particular vegetable? Neither my wife nor I can stand mushrooms, no matter how fresh they are.',
        },
        {
          speaker: 'Hannah',
          text: 'No problem at all! Every customer gets two permanent dislike slots. I will mark down mushrooms as permanently excluded, and our packers will swap them out automatically for extra carrots or sweetcorn.',
        },
        {
          speaker: 'Tom',
          text: 'Awesome, thank you. Do you still sell artisan loaves or jars of wildflower honey as weekly extras?',
        },
        {
          speaker: 'Hannah',
          text: 'We only bake sourdough on Saturday market mornings now, and our bees are resting until spring so honey is sold out. What we do have fresh every morning from our pasture hens is free-range eggs—half a dozen costs two pounds fifty.',
        },
        {
          speaker: 'Tom',
          text: 'Ooh, yes please! Add one box of fresh eggs every week—our little one eats them nearly every morning.',
        },
      ],
    },
    {
      id: 'v4-p1-b2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Drop-off spot & payment (Q9–10)',
      speakers: [V4_HANNAH, V4_TOM],
      turns: [
        {
          speaker: 'Hannah',
          text: 'One box of eggs added. Now, if you happen to be on a video call when our driver knocks on Thursday morning, where is the safest sheltered spot to leave your crate?',
        },
        {
          speaker: 'Tom',
          text: 'Please tell the driver not to leave it by the back garden gate—our neighbour’s dog sometimes pokes his nose under there. <breath> Right at the front of the cottage we have a covered wooden porch—if they pop the crate inside the wooden porch behind the latch, it stays completely dry.',
        },
        {
          speaker: 'Hannah',
          text: 'Inside the wooden porch, noted clearly on the driver sheet. Finally, how would you like to pay for your weekly orders? We accept monthly card billing or direct debit from your bank account—though we no longer take cash on the doorstep.',
        },
        {
          speaker: 'Tom',
          text: 'Direct debit is easiest so I never have to remember card expiry dates.',
        },
        {
          speaker: 'Hannah',
          text: 'Direct debit it is. I will email your mandate link this afternoon, and your very first box arrives next Thursday!',
        },
      ],
    },
    { id: 'v4-p1-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 1 pause', part: 'Part 1' },
    {
      id: 'v4-p1-check-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 check answers',
      text: 'That is the end of Part 1. You now have half a minute to check your answers to Part 1.',
    },
    { id: 'v4-p1-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 1', part: 'Part 1' },

    // ---------------- PART 2 ----------------
    {
      id: 'v4-p2-intro',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 introduction (Q11–14)',
      text:
        'Now turn to Part 2. You will hear a head gardener welcoming visitors to Kewfield Botanical Gardens. ' +
        'First, you have some time to look at questions 11 to 14.',
    },
    { id: 'v4-p2-read-1', kind: 'silence', seconds: 24, label: 'Reading time: Q11–14', part: 'Part 2' },
    {
      id: 'v4-p2-cue-1',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q11–14',
      text: 'Now listen carefully and answer questions 11 to 14.',
    },
    {
      id: 'v4-p2-a',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 monologue — Garden briefing & rules (Q11–14)',
      speaker: V4_GUIDE,
      text:
        'Good morning, ladies and gentlemen, and welcome to Kewfield Botanical Gardens! My name is Eleanor, one of the senior horticulturists here, and I am delighted to see so many sunshine visitors today. Before you wander onto the trails, please take note of four updates for your visit. ' +
        'First, if you have walked past the grand ironwork arch of our nineteenth-century Victorian Palm House this morning, you will have noticed scaffolding surrounding the central dome. Fortunately, our heritage biomass heating pipes held steady all winter and the drainage channels kept floodwater well clear of the tree roots; however, severe January gales blew loose branches onto the skylight and cracked several high curved roof panes. For visitor safety, the Palm House interior remains closed while specialist glaziers complete repairs. ' +
        'Second, a quick tip for flower enthusiasts: if the Alpine Rockery is high on your list, try to head up there before noon. Not because of bus crowds—actually most tour coaches arrive closer to lunchtime—and our mist sprayers operate automatically all day regardless of the clock. The real reason is botanical: dozens of our high-altitude mountain daisies and crocuses open fully in crisp morning light, yet fold their delicate petals shut once midday warmth builds up on the limestone slopes. ' +
        'Third, photographers are warmly encouraged to bring handheld cameras across the Rose Terrace and Sculpture Meadow, though we ask for strict cooperation inside the tropical Butterfly House. Because narrow wooden walkways twist past nectar feeders, freestanding camera tripods are strictly prohibited inside the Butterfly House—they create tripping hazards and startle resting butterflies. Folding stools and tripods may be left free of charge with the attendant outside the curtain. ' +
        'Finally, if you would like to hear stories behind our rarest specimens, do join our free afternoon guided tour. In spring those walks set off at one-forty-five, and last summer we ran a three-o’clock group, but this autumn our afternoon tour departs outside the Ticket Pavilion at two-fifteen sharp—lasting roughly fifty minutes.',
    },
    { id: 'v4-p2-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 2' },
    {
      id: 'v4-p2-mid-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 map prompt (Q15–20)',
      text: 'Before you hear the rest of the talk, you have some time to look at questions 15 to 20.',
    },
    { id: 'v4-p2-read-2', kind: 'silence', seconds: 26, label: 'Reading time: Q15–20', part: 'Part 2' },
    {
      id: 'v4-p2-cue-2',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q15–20',
      text: 'Now listen and answer questions 15 to 20.',
    },
    {
      id: 'v4-p2-b1',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 map directions — Q15–17',
      speaker: V4_GUIDE,
      text:
        'Now please take out your folded visitor map of Kewfield Botanical Gardens so I can point out six highlights around the grounds. At the bottom centre is the Visitor Gate where you arrived, with the Ticket Pavilion just ahead on the right. Walking straight north along the main gravel avenue takes you past the central Lily Pond right up to Sundial Plaza near the top of the map. ' +
        'Let us start close to the entrance with our fragrant Herb and Tea Garden, where chamomile and mint borders are still in full leaf. Step through the Visitor Gate and turn left immediately onto South Promenade, walking west away from the Ticket Pavilion. Just to your left on the southern side of South Promenade—south-west of the Visitor Gate—you will smell the Herb and Tea Garden straight away. ' +
        'If you keep walking straight west along South Promenade until you cross inside the dashed boundary of our shaded Woodland Zone on the left side of the map, you will reach our second stop: the Ancient Oak Trailhead. Right there in the south-western corner inside the Woodland Zone stands our six-hundred-year-old oak trunk marking the start of the forest loop. ' +
        'Now follow that shaded forest track north through the tall pines all the way toward the upper western section of the Woodland Zone. Tucked deep inside that north-western corner of the Woodland Zone is our whispering Bamboo Grove, sheltered nicely from the breeze.',
    },
    {
      id: 'v4-p2-b2',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 map directions — Q18–20',
      speaker: V4_GUIDE,
      text:
        'Next, for anyone wanting warm tropical humidity while the Palm House dome is under repair, our modern Glasshouse Conservatory remains wide open. Walk out of the woods toward the top-central walkway and look just north-west of Sundial Plaza. Sitting right on that upper northern border just west of Sundial Plaza is the Glasshouse Conservatory—note that the matching building on the north-eastern side of Sundial Plaza is merely our gardeners’ potting shed and staff compound, closed to guests. ' +
        'Returning south past Sundial Plaza toward the middle of the gardens, take the footpath that branches directly east from the Lily Pond, marked East Path on your sheet. Walk roughly halfway along East Path and look to your left—on the northern side of East Path lies the serene Japanese Courtyard, complete with raked gravel and crimson maples. ' +
        'Finally, directly across East Path from the Japanese Courtyard—that is, on the southern side of East Path, still well to the east of the Lily Pond—is our newly opened Seed Bank Exhibition, where you can view tiny orchids and wild cereal seeds preserved in glass vaults. Enjoy a peaceful day at Kewfield!',
    },
    { id: 'v4-p2-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 2 pause', part: 'Part 2' },
    {
      id: 'v4-p2-check-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 check answers',
      text: 'That is the end of Part 2. You now have half a minute to check your answers to Part 2.',
    },
    { id: 'v4-p2-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 2', part: 'Part 2' },

    // ---------------- PART 3 ----------------
    {
      id: 'v4-p3-intro',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 introduction (Q21–25)',
      text:
        'Now turn to Part 3. You will hear two psycholinguistics students, Liam and Priya, discussing their research project on childhood bilingualism. ' +
        'First, you have some time to look at questions 21 to 25.',
    },
    { id: 'v4-p3-read-1', kind: 'silence', seconds: 26, label: 'Reading time: Q21–25', part: 'Part 3' },
    {
      id: 'v4-p3-cue-1',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q21–25',
      text: 'Now listen carefully and answer questions 21 to 25.',
    },
    {
      id: 'v4-p3-a1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Parent beliefs, story task & pilot flaw (Q21–23)',
      speakers: [V4_LIAM, V4_PRIYA],
      turns: [
        {
          speaker: 'Liam',
          text: 'Hey Priya, thanks for meeting before seminar—I just finished logging our thirty parent interview sheets! Anything catch your eye while reading through your transcripts?',
        },
        {
          speaker: 'Priya',
          text: '|Yeah| actually—I expected most households to rely heavily on paid language apps or complain that one parent barely got time to speak their native tongue. Instead, parents spoke both languages naturally at home and barely touched screens. <breath> What genuinely surprised me was how many mothers and fathers still worried that hearing two languages early on would delay their child’s basic vocabulary, even though linguists disproved that myth decades ago.',
        },
        {
          speaker: 'Liam',
          text: 'Right, that anxiety kept popping up in my transcripts too—worth highlighting in our introduction! At least our nursery sessions went much more smoothly than expected. That picture-card story-retelling task worked brilliantly with the four-year-olds.',
        },
        {
          speaker: 'Priya',
          text: 'It really did! Was it just because each session took less than five minutes?',
        },
        {
          speaker: 'Liam',
          text: 'Short timing helped keep them focused, <breath> though honestly the magic ingredient was the bright illustrated story cards—because the children did not see any printed letters, it wiped out early reading anxiety, so even shy kids chatted happily in both languages.',
        },
        {
          speaker: 'Priya',
          text: 'True—compare that to our word-switching game during Tuesday’s pilot! Remember how three recordings turned out almost unusable?',
        },
        {
          speaker: 'Liam',
          text: 'Don’t remind me! At first I blamed the tablet touchscreens freezing, or thought our battery packs were dying mid-game. When we played back the audio waveforms, though, the real culprit was loud lunchtime chatter echoing straight down the nursery corridor—it buried the exact start of each child’s voice so we lost all our millisecond response timings.',
        },
      ],
    },
    {
      id: 'v4-p3-a2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Supervisor advice & puzzle finding (Q24–25)',
      speakers: [V4_LIAM, V4_PRIYA],
      turns: [
        {
          speaker: 'Priya',
          text: 'Speaking of sample design, did you read Dr Chen’s margin comments on our draft proposal?',
        },
        {
          speaker: 'Liam',
          text: 'I did. She suggested doubling our sample size if grant money stretches, which makes sense statistically, and sticking with preschoolers rather than switching to older teenagers. <breath> Where I strongly disagreed, though, was her idea to drop our rural village nursery group just to save two hours of driving.',
        },
        {
          speaker: 'Priya',
          text: 'Same! If we cut the rural nurseries out, our entire dataset reflects only affluent city suburbs—we would lose all socio-economic balance. Let us politely defend keeping the rural cohort at tomorrow’s supervision.',
        },
        {
          speaker: 'Liam',
          text: 'Deal. On a brighter note, have you plotted the scores from our shape-versus-colour card-sorting puzzle yet? I assumed bilingual and monolingual children would score identically, or maybe monolingual kids would remember slightly more animal nouns.',
        },
        {
          speaker: 'Priya',
          text: 'Actually, noun memory was dead level across both groups—and afternoon tiredness pulled everyone’s speed down equally. What jumped off the spreadsheet was rule switching: the moment we flipped the sorting rule from colour to shape halfway through the deck, the bilingual four-year-olds adapted markedly faster with half as many sticky mistakes.',
        },
        {
          speaker: 'Liam',
          text: 'Executive attention control right in action! Dr Chen is going to love that chart.',
        },
      ],
    },
    { id: 'v4-p3-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 3' },
    {
      id: 'v4-p3-mid-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 midpoint prompt (Q26–30)',
      text: 'Before you hear the rest of the discussion, you have some time to look at questions 26 to 30.',
    },
    { id: 'v4-p3-read-2', kind: 'silence', seconds: 26, label: 'Reading time: Q26–30', part: 'Part 3' },
    {
      id: 'v4-p3-cue-2',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q26–30',
      text: 'Now listen and answer questions 26 to 30.',
    },
    {
      id: 'v4-p3-b1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Assigning research methods (Q26–28)',
      speakers: [V4_LIAM, V4_PRIYA],
      turns: [
        {
          speaker: 'Priya',
          text: 'Right, let us lock down the practical method for each remaining stage before our ethics form goes in on Friday. First, recruiting enough four-year-olds across both city and rural districts—do we go through the local speech therapy clinic for referrals?',
        },
        {
          speaker: 'Liam',
          text: 'Wait—speech clinic families already suspect language difficulties, which would bias a general population sample! Instead, the education office publishes public municipal nursery lists, so we can email headteachers randomly across twelve nurseries.',
        },
        {
          speaker: 'Priya',
          text: 'Smart—municipal nursery lists avoid selection bias completely. Second, fixing that corridor audio interference before we collect our main batch of recordings.',
        },
        {
          speaker: 'Liam',
          text: 'Rather than hauling heavy sound booths into school corridors, I spoke to the psychology lab technician yesterday—we can borrow six pairs of padded noise-cancelling headsets with directional boom mics free of charge.',
        },
        {
          speaker: 'Priya',
          text: 'Borrowing noise-cancelling headsets solves the corridor echo instantly. Now, once those recordings come back, how should we mark every spot where a child switches languages mid-sentence—should we slow playback speed manually and just underline words in black ink?',
        },
        {
          speaker: 'Liam',
          text: 'Black ink gets impossible to scan visually when a story switches tongues twelve times a minute! In ELAN we can colour-code transcripts by language—say blue for English and green for Spanish or Urdu—so switch frequency leaps straight off the page.',
        },
        {
          speaker: 'Priya',
          text: 'Colour-coding transcripts by language will save us hours during data review.',
        },
      ],
    },
    {
      id: 'v4-p3-b2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Home exposure & dataset cleaning (Q29–30)',
      speakers: [V4_LIAM, V4_PRIYA],
      turns: [
        {
          speaker: 'Liam',
          text: 'Two items left on our checklist. How are we verifying how many hours a week each child actually hears both languages at home—some initial parent answers sounded pretty vague.',
        },
        {
          speaker: 'Priya',
          text: '|Yeah| ticking “bilingual” on a gate form tells us very little. Let us send a brief five-minute parent follow-up form asking specifically about bedtime stories, grandparents, and weekend routines.',
        },
        {
          speaker: 'Liam',
          text: 'Perfect—a short follow-up questionnaire covers exposure neatly. Finally, what should we do with our final dataset cleaning? Remember three children from Tuesday’s pilot had to leave halfway through for snack time, leaving half-empty score sheets.',
        },
        {
          speaker: 'Priya',
          text: 'Never guess missing scores or average them in! Our pre-registration protocol says we strictly exclude incomplete pilot trials from the statistical spreadsheet and simply note the reason in a footnote.',
        },
        {
          speaker: 'Liam',
          text: 'Agreed—drop the incomplete pilot trials cleanly. Let us write up the checklist tonight.',
        },
      ],
    },
    { id: 'v4-p3-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 3 pause', part: 'Part 3' },
    {
      id: 'v4-p3-check-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 check answers',
      text: 'That is the end of Part 3. You now have half a minute to check your answers to Part 3.',
    },
    { id: 'v4-p3-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 3', part: 'Part 3' },

    // ---------------- PART 4 ----------------
    {
      id: 'v4-p4-intro',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 introduction (Q31–40)',
      text:
        'Now turn to Part 4. You will hear part of an earth sciences lecture about next-generation geothermal energy. ' +
        'First, you have some time to look at questions 31 to 40.',
    },
    { id: 'v4-p4-read', kind: 'silence', seconds: 38, label: 'Reading time: Q31–40', part: 'Part 4' },
    {
      id: 'v4-p4-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Start Q31–40',
      text: 'Now listen carefully and answer questions 31 to 40.',
    },
    {
      id: 'v4-p4-seg1',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Conventional vs Enhanced Geothermal Systems (Q31–34)',
      speaker: V4_LECTURER,
      text:
        'Good morning, everyone. When people picture clean renewable energy today, their minds jump immediately to sunlit solar arrays or offshore wind turbines spinning in coastal gales. Yet far beneath our boots lies an energy reservoir thousands of times larger than global fossil fuel reserves combined: the intense thermal energy stored inside the Earth’s crust. Today we look at how engineers are reinventing geothermal power to unlock that heat almost anywhere on the planet. ' +
        'For over a century, conventional geothermal stations have been restricted to rare volcanic hotspots—places such as Iceland, New Zealand, or northern California. These traditional plants work only where tectonic fissures bring molten rock close enough to groundwater to create natural, pressurised pockets of underground steam. Drill into those unusual reservoirs, pipe the rising vapour directly through a turbine, and you harvest effortless power. Everywhere else, however, deep rock stays dry and impermeable, leaving conventional geothermal off the map. ' +
        'That geographical barrier is now falling thanks to Enhanced Geothermal Systems, or EGS. Instead of hunting for rare natural geysers, engineers simply bore two parallel deep wells three to five kilometres straight down into solid, scorching hot basement rock. Cold water from the surface is pumped forcefully down the first injection shaft. Under carefully controlled hydraulic pressure, the cold fluid forces open microscopic existing fractures across the granite—creating an artificial underground heat exchanger. As water migrates across that network of heated cracks, it picks up temperatures exceeding two hundred degrees Celsius before shooting back up the second shaft to drive surface generators. ' +
        'Crucially, grid planners prize geothermal for one superpower that wind and solar still struggle to deliver without giant battery banks: uninterrupted reliability. Because subterranean rock stays blisteringly hot regardless of winter cloud cover or calm summer nights, geothermal stations generate constant baseload electricity twenty-four hours a day, three hundred and sixty-five days a year.',
    },
    {
      id: 'v4-p4-seg2',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Drilling breakthroughs & seismic monitoring (Q35–37)',
      speaker: V4_LECTURER,
      text:
        'If the physics sounds straightforward, why did enhanced geothermal stall for nearly forty years after early experimental tests in the nineteen-seventies? Simply put, deep granite destroys conventional oil-and-gas hardware. Early hard-rock projects ran straight into brutal maintenance delays and spiralling rig fees because abrasive quartz-rich granite—combined with extreme subterranean temperatures—rapidly warped and wore out standard metal drills, forcing crews to hoist miles of steel pipe out of the ground every few dozen metres just to replace blunted cutting heads. ' +
        'Recently, however, cross-pollination from horizontal shale engineering and advanced physics labs has transformed deep boring speed. Armed with synthetic diamond cutters and experimental millimetre-wave energy beams that vapourise rock without physical contact, modern rigs can now penetrate swiftly through extraordinarily hard, deep geological layers—dropping drilling schedules from months down to mere weeks. ' +
        'Of course, pumping high-pressure fluid deep into stressed crust raises a vital public safety question: could stimulation trigger unwanted ground movement? Back in two thousand and seventeen, a geothermal pilot in South Korea had to be halted after triggering a damaging earthquake along a previously unknown fault. Consequently, modern sites surround every borefield with dense grids of sensitive underground sensors. These continuous monitoring stations keep watch around nearby communities for even tiny, imperceptible micro-seismic earth tremors, automatically dialling back pump pressure the instant rock stress rises above safe thresholds.',
    },
    {
      id: 'v4-p4-seg3',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Closed-loop recycling, co-products & economics (Q38–40)',
      speaker: V4_LECTURER,
      text:
        'Water scarcity in arid regions has pushed engineers toward a second clean refinement. Early open-field plants vented steam clouds into the desert sky, steadily draining local aquifers. By contrast, next-generation closed-loop designs seal the working fluid inside insulated underground pipes—much like an inverted radiator—recirculating the exact same water endlessly around a continuous loop so virtually zero groundwater escapes or gets contaminated. ' +
        'Nor does thermal value end once electricity leaves the transformer yard. After powering steam turbines, leftover warm water still holds temperatures around seventy to ninety degrees Celsius—too cool for efficient power generation, yet ideal for direct local heating. Across the Netherlands, Iceland, and rural Colorado, geothermal operators pipe that warm discharge straight into agricultural greenhouses, allowing farmers to grow fresh tomatoes, lettuce, and peppers through freezing sub-zero winters without burning natural gas. ' +
        'Looking ahead over the next two decades, analysts forecast rapid growth, particularly near old coal power plants whose existing grid substations can simply be plugged into new subterranean wells. Even so, one stubborn economic hurdle keeps commercial banks cautious when financing standalone stations: unlike solar parks that earn revenue panel by panel, deep geothermal requires massive exploratory boring long before a single kilowatt is sold, meaning high upfront costs remain the single biggest obstacle slowing global expansion.',
    },
    { id: 'v4-p4-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 4 pause', part: 'Part 4' },
    {
      id: 'v4-p4-check-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 check answers',
      text: 'That is the end of Part 4. You now have half a minute to check your answers to Part 4.',
    },
    { id: 'v4-p4-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 4', part: 'Part 4' },

    // ---------------- FINAL 2-MINUTE TRANSFER ----------------
    {
      id: 'v4-transfer-cue',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Two-minute final check announcement',
      text: 'That is the end of the Listening test. You now have two minutes to check and transfer your answers.',
    },
    { id: 'v4-transfer-wait-1', kind: 'silence', seconds: 85, label: 'Transfer window (first 85s)', part: 'Transfer' },
    {
      id: 'v4-transfer-warn',
      kind: 'examiner',
      part: 'Transfer',
      label: '30-second warning',
      text: 'You have thirty seconds remaining.',
    },
    { id: 'v4-transfer-wait-2', kind: 'silence', seconds: 21, label: 'Transfer window (final 21s)', part: 'Transfer' },
    { id: 'v4-chime-end', kind: 'chime', durationMs: 900, label: 'End chime' },
    {
      id: 'v4-closing',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Final submission instruction',
      text: 'That is the end of the Listening test. Please submit your answers now.',
    },
  ],
};
