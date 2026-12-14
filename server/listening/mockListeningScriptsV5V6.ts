import {
  IELTS_EXAMINER_SPEC,
  type SpeakerVoiceSpec,
  type VariantAudioBlueprint,
} from './listeningScriptTypes.js';

// ============================================================================
// VARIANT 5 — Harbourside Hotel · Maritime Festival · Bio-Packaging · Rewilding
// ============================================================================

const V5_CLAIRE: SpeakerVoiceSpec = {
  name: 'Claire',
  voice: 'Zephyr',
  style:
    'Polished, courteous British female events coordinator at a coastal conference hotel, crisp diction and calm hospitality cadence.',
};

const V5_MARTIN: SpeakerVoiceSpec = {
  name: 'Martin',
  voice: 'Puck',
  style:
    'Organised adult British male corporate events manager phoning to update a booking, polite, practical and unhurried.',
};

const V5_ORGANISER: SpeakerVoiceSpec = {
  name: 'Organiser',
  voice: 'Charon',
  style:
    'Enthusiastic British male maritime festival director welcoming dockside crowds, authoritative warm tone and clear projection.',
};

const V5_MAYA: SpeakerVoiceSpec = {
  name: 'Maya',
  voice: 'Zephyr',
  style:
    'Focused British female materials engineering undergraduate, articulate analytical speech with natural academic hesitations.',
};

const V5_SAM: SpeakerVoiceSpec = {
  name: 'Sam',
  voice: 'Fenrir',
  style:
    'Practical British male engineering student collaborating in a project tutorial, conversational phrasing and genuine curiosity.',
};

const V5_LECTURER: SpeakerVoiceSpec = {
  name: 'Lecturer',
  voice: 'Charon',
  style:
    'Authoritative British male urban ecology professor giving an academic Part 4 lecture, crisp RP enunciation and clear rhetorical signposting.',
};

export const VARIANT_5_BLUEPRINT: VariantAudioBlueprint = {
  variantId: 'v5',
  outputFileName: 'mock-test-5.mp3',
  title: 'Вариант 5 — Harbourside Hotel · Maritime Festival · Seaweed Packaging · Urban Rewilding',
  targetDurationSeconds: 1920,
  examiner: IELTS_EXAMINER_SPEC,
  segments: [
    { id: 'v5-chime-start', kind: 'chime', durationMs: 900, label: 'Start chime' },
    {
      id: 'v5-intro',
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
    { id: 'v5-gap-0', kind: 'silence', seconds: 2, label: 'Transition pause', part: 'Part 1' },
    {
      id: 'v5-p1-intro',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 introduction (Q1–5)',
      text:
        'Part 1. You will hear a corporate manager phoning Harbourside Conference Hotel to amend a group booking. ' +
        'First, you have some time to look at questions 1 to 5.',
    },
    { id: 'v5-p1-read-1', kind: 'silence', seconds: 22, label: 'Reading time: Q1–5', part: 'Part 1' },
    {
      id: 'v5-p1-cue-1',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q1–5',
      text: 'Now listen carefully and answer questions 1 to 5.',
    },
    {
      id: 'v5-p1-a1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Contact name, company & reference (Q1–3)',
      speakers: [V5_CLAIRE, V5_MARTIN],
      turns: [
        {
          speaker: 'Claire',
          text: 'Good afternoon, Harbourside Conference Hotel events desk, Claire speaking. How can I assist you?',
        },
        {
          speaker: 'Martin',
          text: 'Hello Claire. <breath> My name is Martin—I am calling to update a corporate workshop booking we made back in August for next month.',
        },
        {
          speaker: 'Claire',
          text: 'Certainly, Martin. Let me pull up your file on our reservation screen. Could you give me your surname first, please?',
        },
        {
          speaker: 'Martin',
          text: 'Sure, it is Kowalski—spelt K-O-W-A-L-S-K-I.',
        },
        {
          speaker: 'Claire',
          text: 'K-O-W-A-L-S-K-I. Got it. And which organisation is the booking under?',
        },
        {
          speaker: 'Martin',
          text: 'We rebranded slightly from Westgate Logistics last spring, so this invoice should say Northbridge Partners—all one word for Northbridge, N-O-R-T-H-B-R-I-D-G-E.',
        },
        {
          speaker: 'Claire',
          text: 'Northbridge Partners, let me check... yes, here it is! Could you confirm your six-character booking reference just for security before we alter any dates?',
        },
        {
          speaker: 'Martin',
          text: 'Let me open the confirmation PDF on my laptop... right, last year’s booking was H-B-3-1-2, |yeah| <breath> and this autumn’s reference code is H-B-4-0-9.',
        },
        {
          speaker: 'Claire',
          text: 'H-B-4-0-9. Thank you—that matches our October schedule.',
        },
      ],
    },
    {
      id: 'v5-p1-a2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Arrival date & room rate (Q4–5)',
      speakers: [V5_CLAIRE, V5_MARTIN],
      turns: [
        {
          speaker: 'Claire',
          text: 'So currently I see twenty-two delegates scheduled to check in on Wednesday the sixteenth of October. What needs to change?',
        },
        {
          speaker: 'Martin',
          text: 'Our regional directors’ flight got pushed back by twenty-four hours, <breath> so instead of arriving on the sixteenth, we now need everyone checking in on Thursday the seventeenth of October for two nights.',
        },
        {
          speaker: 'Claire',
          text: 'Let me check room availability for the seventeenth and eighteenth of October... yes, we have twenty-two sea-view rooms free on both nights. Good news on pricing as well: because October falls outside our summer peak, we can honour your negotiated corporate room rate.',
        },
        {
          speaker: 'Martin',
          text: 'Brilliant! Remind me—was that the standard hundred and thirty pounds per night?',
        },
        {
          speaker: 'Claire',
          text: 'No, hundred and thirty is our walk-in rate without breakfast. Your signed corporate agreement locks the rate at one hundred and fifteen pounds per night, including buffet breakfast and Wi-Fi.',
        },
        {
          speaker: 'Martin',
          text: 'One hundred and fifteen pounds—even better, thank you.',
        },
      ],
    },
    { id: 'v5-p1-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 1' },
    {
      id: 'v5-p1-mid-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 midpoint prompt (Q6–10)',
      text: 'Before you hear the rest of the conversation, you have some time to look at questions 6 to 10.',
    },
    { id: 'v5-p1-read-2', kind: 'silence', seconds: 22, label: 'Reading time: Q6–10', part: 'Part 1' },
    {
      id: 'v5-p1-cue-2',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q6–10',
      text: 'Now listen and answer questions 6 to 10.',
    },
    {
      id: 'v5-p1-b1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Suite, layout & AV gear (Q6–8)',
      speakers: [V5_CLAIRE, V5_MARTIN],
      turns: [
        {
          speaker: 'Claire',
          text: 'Now let us check your daytime meeting room for Friday morning. Originally we placed your group in the Anchor Room on the ground floor, though moving to the seventeenth frees up our brighter upstairs suite overlooking the boats—the Compass Room. Would you prefer to move into the Compass Room?',
        },
        {
          speaker: 'Martin',
          text: 'Oh, natural daylight makes a huge difference for a full-day strategy session. Yes, please move us to the Compass Room—C-O-M-P-A-S-S.',
        },
        {
          speaker: 'Claire',
          text: 'Done. And how should our porters arrange the tables? For twenty-two people, theatre rows work for lectures, or we can set up one long boardroom table, or a U-shape.',
        },
        {
          speaker: 'Martin',
          text: 'We tried U-shape in Manchester and folks felt too spread out, while theatre seating kills group discussion. Let us go with boardroom style so everyone can spread laptops and papers around one table.',
        },
        {
          speaker: 'Claire',
          text: 'Boardroom layout noted. The Compass Room already comes with a wall screen, flipcharts, and dual speakers. Do you need any extra audio-visual equipment?',
        },
        {
          speaker: 'Martin',
          text: 'Yes—two presenters hate standing behind a lectern, so could you provide a wireless microphone they can clip onto a jacket?',
        },
        {
          speaker: 'Claire',
          text: 'A wireless microphone—no extra charge, I will reserve one with fresh batteries.',
        },
      ],
    },
    {
      id: 'v5-p1-b2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Catering & coach drop-off (Q9–10)',
      speakers: [V5_CLAIRE, V5_MARTIN],
      turns: [
        {
          speaker: 'Claire',
          text: 'Turning to catering: morning coffee comes with warm pastries as standard. For the three-o’clock afternoon break, delegates often get sleepy after heavy chocolate biscuits—would you like to swap biscuits for an afternoon snack upgrade?',
        },
        {
          speaker: 'Martin',
          text: 'Definitely! We have several gluten-free and dairy-free colleagues, so pastries or cakes are tricky. Do you do fresh fruit skewers?',
        },
        {
          speaker: 'Claire',
          text: 'We do! Our kitchen prepares chilled pineapple, melon, and berry fruit skewers—naturally gluten-free and very refreshing. I will add fruit skewers for Friday afternoon.',
        },
        {
          speaker: 'Martin',
          text: 'Last question: our delegates are arriving together by hired coach from the rail station at noon on Thursday. Can the coach pull up straight outside the main glass lobby?',
        },
        {
          speaker: 'Claire',
          text: 'Actually, council roadworks have narrowed the front promenade right by the main lobby this month, so large coaches cannot turn round there. Ask your driver to turn down Pier Lane and pull into our wide coach bay outside the east entrance—our porters will meet them there with luggage trolleys.',
        },
        {
          speaker: 'Martin',
          text: 'Outside the east entrance, got it! Thanks for all your help, Claire.',
        },
      ],
    },
    { id: 'v5-p1-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 1 pause', part: 'Part 1' },
    {
      id: 'v5-p1-check-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 check answers',
      text: 'That is the end of Part 1. You now have half a minute to check your answers to Part 1.',
    },
    { id: 'v5-p1-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 1', part: 'Part 1' },

    // ---------------- PART 2 ----------------
    {
      id: 'v5-p2-intro',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 introduction (Q11–14)',
      text:
        'Now turn to Part 2. You will hear an organiser giving an orientation briefing at the Portsmouth Maritime Festival. ' +
        'First, you have some time to look at questions 11 to 14.',
    },
    { id: 'v5-p2-read-1', kind: 'silence', seconds: 24, label: 'Reading time: Q11–14', part: 'Part 2' },
    {
      id: 'v5-p2-cue-1',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q11–14',
      text: 'Now listen carefully and answer questions 11 to 14.',
    },
    {
      id: 'v5-p2-a',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 monologue — Maritime festival orientation (Q11–14)',
      speaker: V5_ORGANISER,
      text:
        'Ahoy there, everyone, and a very warm welcome to this year’s Portsmouth Maritime Festival! I am Captain Neil Dawson, festival director, and whether you sailed here or took the morning train, we are thrilled to have you on the quayside today. Let me run through four important programme announcements before the brass band strikes up. ' +
        'First, our centrepiece Tall Ship Gathering looks extra special this weekend. Although the harbour channel remains the exact same depth as last summer and coastal aviation restrictions prevented any vintage seaplanes from landing in the bay this year, we have arranged something visitors have never experienced here before: for the very first time, three historic nineteenth-century wooden vessels will keep their lantern-lit rigging open for guided evening tours right until ten p.m. ' +
        'Second, families with curious youngsters will not want to miss our traditional sailors’ rope-knotting workshop running every hour on the hour. There is no £3 materials fee this year thanks to our port sponsor, and you do not need to reserve a slot on the festival smartphone app—simply walk right up. However, because heavy hemp ropes and brass marlinespikes require careful supervision, children under twelve taking part must attend together with an adult throughout the session. ' +
        'Third, let us keep one weather eye on the horizon. Forecast showers may drift in off the Solent around two o’clock. Should heavy rain develop this afternoon, the live sea-shanty choirs will still perform every scheduled song, simply relocating indoors from the quayside into the dry, acoustic-friendly Covered Rope Shed. Please note that the Old Customs Hall is hosting an invitation-only exhibition, and the Harbour Gate marquee is reserved strictly for first aid. ' +
        'Finally, a quick safety rule before stepping onto the gangplanks of our heritage sailing ships. Small digital cameras and metal reusable water bottles are warmly welcomed on board—just hold them securely on steep ladders—but large wheeled pushchairs are strictly banned on all historic timber decks because narrow companionways must stay unobstructed in an emergency. Free buggy parking is supervised right beside the gangplank.',
    },
    { id: 'v5-p2-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 2' },
    {
      id: 'v5-p2-mid-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 map prompt (Q15–20)',
      text: 'Before you hear the rest of the talk, you have some time to look at questions 15 to 20.',
    },
    { id: 'v5-p2-read-2', kind: 'silence', seconds: 26, label: 'Reading time: Q15–20', part: 'Part 2' },
    {
      id: 'v5-p2-cue-2',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q15–20',
      text: 'Now listen and answer questions 15 to 20.',
    },
    {
      id: 'v5-p2-b1',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 map directions — Q15–17',
      speaker: V5_ORGANISER,
      text:
        'Now please look down at your dockside festival map so you can find every attraction effortlessly. You entered from the bottom centre through Harbour Gate, with the Security Office just ahead on your right. Walking straight north along the central walkway takes you past Ropewalk Street and the tall stone Signal Tower right up to Quayside Walk along the edge of the Old Harbour Basin. ' +
        'First, where do you queue for those three tall wooden vessels? Walk all the way north to Quayside Walk, turn left, and step out onto the floating pontoons inside the Old Harbour Basin just to the east of the timber West Jetty. That floating boarding berth right inside the water basin—east of West Jetty—is our Tall Ship Boarding Berth. ' +
        'Second, if you fancy browsing hand-carved model boats, brass compasses, and striped sailors’ jumpers, visit the Sailors’ Craft Market. Step south off Quayside Walk into the courtyard sitting squarely between Quayside Walk and Ropewalk Street, just to the west of the Signal Tower. Keep in mind that the symmetrical plot on the eastern side of the Signal Tower houses the press caravan and crew rest tent. ' +
        'Third, our popular coastal Lifeboat Rescue Display—where volunteer crews demonstrate flare launchers and inflatable survival rafts—takes place right at the far western end of Quayside Walk. Simply walk west past the West Jetty turn-off and look immediately south of the promenade at that far western edge.',
    },
    {
      id: 'v5-p2-b2',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 map directions — Q18–20',
      speaker: V5_ORGANISER,
      text:
        'Fourth, when sea air gives you an appetite, follow Ropewalk Street eastwards and step south below Ropewalk Street right into the far south-eastern corner of the festival grounds. That bustling corner is our Street Food Court, serving fresh fish tacos, wood-fired pizza, and hot chowder. Do not confuse it with the smaller tent directly west of Harbour Gate on the south side of Ropewalk Street—that bay beside the gate is purely our lost-property and cloakroom kiosk. ' +
        'Fifth, for open-air folk music while skies stay clear, head up to the north-eastern end of Quayside Walk. Just south of Quayside Walk near that eastern harbour edge stands the wooden Sea-Shanty Stage facing the ships. ' +
        'Finally, if you want to explore century-old black-and-white glass-plate prints of working fishing fleets, drop into the Maritime Photo Tent. From Harbour Gate, follow Ropewalk Street all the way west and duck south into the far south-western corner of the site below Ropewalk Street. Have a wonderful day on the docks!',
    },
    { id: 'v5-p2-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 2 pause', part: 'Part 2' },
    {
      id: 'v5-p2-check-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 check answers',
      text: 'That is the end of Part 2. You now have half a minute to check your answers to Part 2.',
    },
    { id: 'v5-p2-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 2', part: 'Part 2' },

    // ---------------- PART 3 ----------------
    {
      id: 'v5-p3-intro',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 introduction (Q21–25)',
      text:
        'Now turn to Part 3. You will hear two materials engineering students, Maya and Sam, discussing their final-year project on biodegradable seaweed food packaging. ' +
        'First, you have some time to look at questions 21 to 25.',
    },
    { id: 'v5-p3-read-1', kind: 'silence', seconds: 26, label: 'Reading time: Q21–25', part: 'Part 3' },
    {
      id: 'v5-p3-cue-1',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q21–25',
      text: 'Now listen carefully and answer questions 21 to 25.',
    },
    {
      id: 'v5-p3-a1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Switching to kelp, tensile tearing & shops (Q21–23)',
      speakers: [V5_MAYA, V5_SAM],
      turns: [
        {
          speaker: 'Maya',
          text: 'Sam, look at the mechanical tensile numbers from Batch Twelve—finally above forty megapascals! Makes me so glad we ditched maize starch back in November and switched to coastal brown kelp.',
        },
        {
          speaker: 'Sam',
          text: '|Yeah| totally. Though to be honest, maize films actually tolerate slightly higher oven temperatures, and our raw food-grade cornflour supplier had kept prices pretty flat. What tipped me over to brown kelp was the upstream agriculture footprint—wild and farmed kelp grows rapidly in the ocean without consuming a single litre of freshwater irrigation or scarce farmland.',
        },
        {
          speaker: 'Maya',
          text: 'Plus zero synthetic fertiliser runoff. Still, remember how frustrating Batch Four through Seven were during stretching tests? Every strip tore asymmetrically down one side!',
        },
        {
          speaker: 'Sam',
          text: 'Oh, I blamed my own measuring at first—thought maybe adding extra plant glycerol weakened the matrix, or the blunt steel blender blades were shredding polymer chains unevenly. <breath> Turned out it was neither! When we hung a handheld anemometer inside the drying cabinet, the right-hand fan vent blew nearly twice as hard as the left side, creating uneven airflow that dried one edge brittle while the other stayed gummy.',
        },
        {
          speaker: 'Maya',
          text: 'Baffling until we spotted that duct! Speaking of moisture, what did the two campus sandwich shops think of our prototype lunch wraps?',
        },
        {
          speaker: 'Sam',
          text: 'Well, I braced myself for complaints about a faint salty ocean smell, or managers insisting on bright glossy logos—actually, neither bothered them at all, and customers loved the matte natural texture. <breath> Their one sticking point was chilled display cabinets: cold condensation beading on refrigerated salads softened the corners of our wrap within four hours.',
        },
      ],
    },
    {
      id: 'v5-p3-a2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Compost trials & supervisor optimism (Q24–25)',
      speakers: [V5_MAYA, V5_SAM],
      turns: [
        {
          speaker: 'Maya',
          text: 'Right—moisture barrier coating has to be our next chemical tweak before May. Meanwhile, how should we run the formal biodegradation trial next month? Should we bury strips in soil beside the engineering courtyard, or drop them into our seawater aquarium tanks?',
        },
        {
          speaker: 'Sam',
          text: 'Marine breakdown is useful, sure, yet supermarket regulators mainly ask whether consumers can throw sandwich wraps into ordinary home garden compost bins—not industrial fifty-degree municipal kilns. Let us test three regular domestic garden composters over six weeks.',
        },
        {
          speaker: 'Maya',
          text: 'Domestic compost bins give far more realistic household proof. Have you sent Dr Evans our cost-projection spreadsheet yet? He sounded wildly enthusiastic at Tuesday’s review.',
        },
        {
          speaker: 'Sam',
          text: 'I did, and honestly I think he is wearing rose-tinted glasses! Supermarket buyers really are curious, and university patent lawyers say filing looks fast enough. <breath> Where Dr Evans is way too optimistic is factory scaling—cutting per-unit wrapper costs down to compete with petroleum polyethylene within two years looks nearly impossible without cheaper kelp harvesting.',
        },
        {
          speaker: 'Maya',
          text: 'Agreed. Let us frame the commercial outlook honestly in our discussion chapter rather than overpromising.',
        },
      ],
    },
    { id: 'v5-p3-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 3' },
    {
      id: 'v5-p3-mid-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 midpoint prompt (Q26–30)',
      text: 'Before you hear the rest of the discussion, you have some time to look at questions 26 to 30.',
    },
    { id: 'v5-p3-read-2', kind: 'silence', seconds: 26, label: 'Reading time: Q26–30', part: 'Part 3' },
    {
      id: 'v5-p3-cue-2',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q26–30',
      text: 'Now listen and answer questions 26 to 30.',
    },
    {
      id: 'v5-p3-b1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Lab workflow bottlenecks (Q26–28)',
      speakers: [V5_MAYA, V5_SAM],
      turns: [
        {
          speaker: 'Maya',
          text: 'Let us write a quick summary table of every technical hurdle we hit across our five lab preparation stages—Dr Evans wants a candid methods appendix. First, rinsing the raw harvested kelp fronds to remove grit and sea salt.',
        },
        {
          speaker: 'Sam',
          text: 'Oh, remember how thick mucilage clogged every fine mesh sieve? Instead of taking ten minutes, gravity drainage crawled along for nearly three hours per bucket—terribly slow filtration drainage.',
        },
        {
          speaker: 'Maya',
          text: 'Ugh, that sieve bottleneck took half our mornings. Second stage: mixing the heated alginate gel in the high-shear beaker.',
        },
        {
          speaker: 'Sam',
          text: 'That whipped up thousands of stubborn micro-bubbles—excessive surface foaming across the top of the beaker that took ages to settle under vacuum before we could even measure density accurately.',
        },
        {
          speaker: 'Maya',
          text: 'Notice the electronic balance itself stayed calibrated fine; it was pure foam! Then Stage Three: casting the warm viscous liquid out onto flat plates.',
        },
        {
          speaker: 'Sam',
          text: 'Even with our handheld spreader bar, the liquid pooled thicker near the middle and feathered paper-thin at the corners, leaving uneven sheet thickness across almost every early tray.',
        },
      ],
    },
    {
      id: 'v5-p3-b2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Peeling & storage hurdles (Q29–30)',
      speakers: [V5_MAYA, V5_SAM],
      turns: [
        {
          speaker: 'Maya',
          text: 'Stage Four was peeling the dried sheets off the glass casting trays once they cooled.',
        },
        {
          speaker: 'Sam',
          text: 'Yes—without a microscopic silicone mist, edges welded fast to bare glass! Half of Batch Two tore into confetti because of sticking to glass trays.',
        },
        {
          speaker: 'Maya',
          text: 'And finally Stage Five: storing finished heat-sealed pouches in the corridor cupboard over Christmas break.',
        },
        {
          speaker: 'Sam',
          text: 'Surprisingly their amber colour held up fine in sunlight, <breath> yet because the corridor radiator leaked steam, unsealed stack edges swelled and warped overnight from ambient humidity uptake in the damp air.',
        },
        {
          speaker: 'Maya',
          text: 'Ambient humidity uptake—perfect detail to wrap up the lab log. Let us send these notes over before five.',
        },
      ],
    },
    { id: 'v5-p3-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 3 pause', part: 'Part 3' },
    {
      id: 'v5-p3-check-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 check answers',
      text: 'That is the end of Part 3. You now have half a minute to check your answers to Part 3.',
    },
    { id: 'v5-p3-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 3', part: 'Part 3' },

    // ---------------- PART 4 ----------------
    {
      id: 'v5-p4-intro',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 introduction (Q31–40)',
      text:
        'Now turn to Part 4. You will hear part of an ecology lecture about urban rewilding and wildlife corridors. ' +
        'First, you have some time to look at questions 31 to 40.',
    },
    { id: 'v5-p4-read', kind: 'silence', seconds: 38, label: 'Reading time: Q31–40', part: 'Part 4' },
    {
      id: 'v5-p4-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Start Q31–40',
      text: 'Now listen carefully and answer questions 31 to 40.',
    },
    {
      id: 'v5-p4-seg1',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Urban habitat fragmentation & corridors (Q31–34)',
      speaker: V5_LECTURER,
      text:
        'Good morning, everyone. Traditionally, conservation biology drew a sharp border around cities: wild nature belonged out in remote national parks and coastal reserves, while metropolitan centres were written off as sterile concrete deserts fit only for feral pigeons, grey squirrels, and manicured ornamental flowerbeds. Over the past twenty years, however, ecologists and urban planners have fundamentally overturned that assumption through an approach known as urban rewilding—restoring self-sustaining natural processes right inside densely populated towns and suburbs. ' +
        'To see why conventional cities struggle to hold diverse wildlife, imagine flying low over a typical residential district at dawn. Busy arterial roads, fenced railway embankments, brick garden walls, and sprawling supermarket car parks slice remaining green space into tiny disconnected scraps. Even where municipal parks look lush and spacious on a council map, paved tarmac roads act much like deep ocean barriers, trapping hedgehogs, amphibians, slow-moving reptiles, and ground insects inside isolated green islands—preventing healthy interbreeding across generations and leaving small local populations vulnerable to sudden disappearance after a single harsh winter frost or dry summer. ' +
        'Fortunately, remarkably modest shifts in grounds maintenance yield dramatic ecological returns within just two or three growing seasons. Across dozens of British, German, and Dutch towns, park departments have stopped mowing monotonous short-turf grass along roadside verges, school boundaries, and traffic roundabouts every fortnight. Once sown lightly with native red clovers, oxeye daisies, bird’s-foot trefoil, and purple knapweed, those former grass strips transform into vibrant nectar highways that rapidly boost populations of wild pollinators—from solitary ground-nesting mining bees to hoverflies, moths, and meadow butterflies. ' +
        'Even major multi-lane arterial highways no longer need to remain impassable death traps. Civil engineers and landscape ecologists are teaming up to construct wide, vegetated wildlife bridges spanning straight over busy motorways—planted carefully with native hawthorn shrubs and hedgerows so deer, badgers, and foxes can cross safely under cover of darkness without facing oncoming headlights. Meanwhile, inside older city woodlands, arborists increasingly resist the tidy Victorian habit of hauling away every storm-felled limb. Allowing dead tree trunks and rotting logs to remain naturally on the damp soil floor supplies vital shelter and multi-year winter nurseries for specialised wood-boring beetles, centipedes, and woodland fungi.',
    },
    {
      id: 'v5-p4-seg2',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Flood resilience & urban bird acoustics (Q35–36)',
      speaker: V5_LECTURER,
      text:
        'Crucially, letting wild vegetation return delivers measurable engineering benefits to human neighbourhoods as well, particularly along urban streams, culverts, and historic canals. Where vertical concrete embankments and closely shaved parkland lawns shed heavy autumn storm rainwater straight into overloaded underground drains within minutes, tangled unmown riverbanks, gravel shoals, and restored wetland reedbeds act like giant living sponges—slowing surging runoff through deep root networks and dramatically reducing downstream flooding across low-lying residential streets during intense seasonal cloudbursts. ' +
        'Yet bustling city life still forces wild creatures to adjust their daily behaviour in subtle ways that bioacoustics researchers are only now beginning to quantify. By mounting arrays of autonomous waterproof acoustic sensors along noisy inner-ring avenues and comparing those soundtracks with quiet countryside hedges fifty kilometres away, ornithologists discovered that common urban songbirds—such as great tits, robins, and European blackbirds—deliberately shift their territorial dawn melodies to cut clear above low-pitched commuter traffic rumble, consistently singing at a noticeably higher pitch than rural birds of the exact same species.',
    },
    {
      id: 'v5-p4-seg3',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Public perception, signage & long-term planning (Q37–40)',
      speaker: V5_LECTURER,
      text:
        'If ecological rewilding saves local councils thousands of pounds in diesel fuel and mower maintenance while supporting biodiversity, why do municipal meadow trials sometimes provoke fierce, angry phone calls to local councillors? Look closely at early pilot neighbourhoods from the mid-two-thousands in northern England and Scandinavia. When park authorities simply parked their lawnmowers in April without explaining the ecological transition to residents beforehand, neatly manicured neighbourhood greens suddenly shot up into knee-high brown seedheads by late July—prompting upset neighbours to write letters complaining that once-tidy streets were being abandoned to budget cuts and simple council neglect. ' +
        'Environmental psychologists soon tested a remarkably simple visual cure, often nicknamed “cues to care”. By mowing a crisp one-metre frame around pavement edges and benches, and installing neat wooden signs explaining the seasonal benefits for native wildflowers and butterflies, public approval ratings jumped sharply from hostile scepticism to genuine neighbourhood pride—proving that people love wild nature so long as it clearly looks intentional rather than forgotten. ' +
        'At the same time, urban rewilding is turning local parks into collaborative laboratories for ordinary citizen scientists. Across summer evenings in London, Berlin, and Bristol, trained neighbourhood volunteers walk mapped dusk transects holding compact ultrasonic detectors to log elusive nocturnal bats hunting moths above canal trees, uploading tens of thousands of verified echolocation calls to open university databases. ' +
        'Ultimately, fifteen years of urban monitoring teach planners one unmistakable spatial lesson: planting a single isolated pocket meadow helps briefly, yet lasting metropolitan biodiversity depends on weaving large parks, quiet railway embankments, living green roofs, and suburban back gardens together into one continuous network stretching seamlessly from dense city core out to the surrounding countryside.',
    },
    { id: 'v5-p4-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 4 pause', part: 'Part 4' },
    {
      id: 'v5-p4-check-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 check answers',
      text: 'That is the end of Part 4. You now have half a minute to check your answers to Part 4.',
    },
    { id: 'v5-p4-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 4', part: 'Part 4' },

    // ---------------- FINAL 2-MINUTE TRANSFER ----------------
    {
      id: 'v5-transfer-cue',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Two-minute final check announcement',
      text: 'That is the end of the Listening test. You now have two minutes to check and transfer your answers.',
    },
    { id: 'v5-transfer-wait-1', kind: 'silence', seconds: 85, label: 'Transfer window (first 85s)', part: 'Transfer' },
    {
      id: 'v5-transfer-warn',
      kind: 'examiner',
      part: 'Transfer',
      label: '30-second warning',
      text: 'You have thirty seconds remaining.',
    },
    { id: 'v5-transfer-wait-2', kind: 'silence', seconds: 21, label: 'Transfer window (final 21s)', part: 'Transfer' },
    { id: 'v5-chime-end', kind: 'chime', durationMs: 900, label: 'End chime' },
    {
      id: 'v5-closing',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Final submission instruction',
      text: 'That is the end of the Listening test. Please submit your answers now.',
    },
  ],
};

// ============================================================================
// VARIANT 6 — St Jude's Gallery · Eco-Village · Arctic Permafrost · Acoustics
// ============================================================================

const V6_SOPHIE: SpeakerVoiceSpec = {
  name: 'Sophie',
  voice: 'Zephyr',
  style:
    'Warm, creative British female gallery reception coordinator, articulate Southern English pronunciation and welcoming conversational rhythm.',
};

const V6_DAVID: SpeakerVoiceSpec = {
  name: 'David',
  voice: 'Puck',
  style:
    'Friendly British male caller booking an evening pottery workshop, natural relaxed pacing with slight conversational pauses.',
};

const V6_GUIDE: SpeakerVoiceSpec = {
  name: 'Guide',
  voice: 'Kore',
  style:
    'Engaging British female sustainability educator guiding visitors around an eco-village, clear outdoor projection and calm storytelling pace.',
};

const V6_DR_FOSTER: SpeakerVoiceSpec = {
  name: 'Dr Foster',
  voice: 'Charon',
  style:
    'Experienced British male climate-science supervisor in an academic tutorial, measured authoritative voice and encouraging scholarly tone.',
};

const V6_ELENA: SpeakerVoiceSpec = {
  name: 'Elena',
  voice: 'Zephyr',
  style:
    'Diligent British female postgraduate environmental scientist, thoughtful analytical pacing with natural peer dialogue.',
};

const V6_LECTURER: SpeakerVoiceSpec = {
  name: 'Lecturer',
  voice: 'Kore',
  style:
    'Authoritative British female architectural-acoustics professor giving a formal Part 4 lecture, crisp RP clarity and engaging cadence.',
};

export const VARIANT_6_BLUEPRINT: VariantAudioBlueprint = {
  variantId: 'v6',
  outputFileName: 'mock-test-6.mp3',
  title: "Вариант 6 — St Jude's Gallery · Cotswold Eco-Village · Arctic Permafrost · Concert Acoustics",
  targetDurationSeconds: 1920,
  examiner: IELTS_EXAMINER_SPEC,
  segments: [
    { id: 'v6-chime-start', kind: 'chime', durationMs: 900, label: 'Start chime' },
    {
      id: 'v6-intro',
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
    { id: 'v6-gap-0', kind: 'silence', seconds: 2, label: 'Transition pause', part: 'Part 1' },
    {
      id: 'v6-p1-intro',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 introduction (Q1–5)',
      text:
        "Part 1. You will hear a man phoning St Jude's Community Art Gallery to book a place on an evening ceramics course. " +
        'First, you have some time to look at questions 1 to 5.',
    },
    { id: 'v6-p1-read-1', kind: 'silence', seconds: 22, label: 'Reading time: Q1–5', part: 'Part 1' },
    {
      id: 'v6-p1-cue-1',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q1–5',
      text: 'Now listen carefully and answer questions 1 to 5.',
    },
    {
      id: 'v6-p1-a1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Personal details & phone number (Q1–3)',
      speakers: [V6_SOPHIE, V6_DAVID],
      turns: [
        {
          speaker: 'Sophie',
          text: "Good morning, St Jude's Community Art Gallery, Sophie speaking. How can I help you today?",
        },
        {
          speaker: 'David',
          text: 'Oh, hello Sophie. <breath> I spotted a flyer in the café window about your evening ceramics workshop for beginners, and I wondered if there are still spaces left.',
        },
        {
          speaker: 'Sophie',
          text: 'You are in luck—we have two places left on our Thursday evening wheel-throwing class! Let me open the booking sheet and take your details down. Could I start with your full name?',
        },
        {
          speaker: 'David',
          text: 'Yes, it is David Pendleton.',
        },
        {
          speaker: 'Sophie',
          text: 'Pendleton—is that P-E-N-D-E-L-T-O-N or P-E-N-D-L-E-T-O-N?',
        },
        {
          speaker: 'David',
          text: '|Mhm| good thing you asked—everyone swaps those middle letters! It is P-E-N-D-L-E-T-O-N.',
        },
        {
          speaker: 'Sophie',
          text: 'P-E-N-D-L-E-T-O-N, lovely. And what is the best mobile number in case a tutor needs to message the group?',
        },
        {
          speaker: 'David',
          text: 'It is 0-7-7-0-0, 9-0-0, 4-2-8... oh, hang on, sorry! That was my old work SIM. My personal mobile ends in 4-8-2—so 0-7-7-0-0, 9-0-0, 4-8-2.',
        },
        {
          speaker: 'Sophie',
          text: '0-7-7-0-0, 9-0-0, 4-8-2. Got it. And your street address for our emergency register?',
        },
        {
          speaker: 'David',
          text: 'I live at 31 Sycamore Lane—just opposite the park.',
        },
        {
          speaker: 'Sophie',
          text: 'Let me make sure I spell Sycamore accurately—S-Y-C-A-M-O-R-E?',
        },
        {
          speaker: 'David',
          text: 'Spot on, S-Y-C-A-M-O-R-E Lane.',
        },
      ],
    },
    {
      id: 'v6-p1-a2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Start date & course fee (Q4–5)',
      speakers: [V6_SOPHIE, V6_DAVID],
      turns: [
        {
          speaker: 'Sophie',
          text: 'Now, the workshop runs for six consecutive Thursday evenings from seven until nine p.m. Our first November group starting on the second of November filled up completely yesterday, <breath> so the spaces we have open are in the second cohort beginning one week later on Thursday the ninth of November.',
        },
        {
          speaker: 'David',
          text: 'Actually, the ninth of November suits me far better—I am away at a conference on the second anyway.',
        },
        {
          speaker: 'Sophie',
          text: 'Oh, ideal! Now let me explain the fee clearly so there are no surprises. The basic tuition for six weeks is one hundred and twenty-five pounds, which covers wheel hire and tutor supervision—or if you choose the all-inclusive fee with two bags of stoneware clay and kiln firing included, it is one hundred and forty-five pounds total.',
        },
        {
          speaker: 'David',
          text: 'Definitely the full package—I have no idea where to buy pottery clay myself! One hundred and forty-five pounds sounds very reasonable.',
        },
      ],
    },
    { id: 'v6-p1-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 1' },
    {
      id: 'v6-p1-mid-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 midpoint prompt (Q6–10)',
      text: 'Before you hear the rest of the conversation, you have some time to look at questions 6 to 10.',
    },
    { id: 'v6-p1-read-2', kind: 'silence', seconds: 22, label: 'Reading time: Q6–10', part: 'Part 1' },
    {
      id: 'v6-p1-cue-2',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q6–10',
      text: 'Now listen and answer questions 6 to 10.',
    },
    {
      id: 'v6-p1-b1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Studio, clothing & firing wait (Q6–8)',
      speakers: [V6_SOPHIE, V6_DAVID],
      turns: [
        {
          speaker: 'David',
          text: 'When I arrive on the ninth of November, which classroom do I head to? Last winter my friend took watercolours upstairs in Studio Two.',
        },
        {
          speaker: 'Sophie',
          text: 'Studio Two is still painting and drawing, yes—whereas pottery wheels are messy and heavy, so all ceramics classes meet downstairs in Studio Four along the tiled corridor.',
        },
        {
          speaker: 'David',
          text: 'Studio Four, got it. And do I need to bring my own sculpting tools or sponge?',
        },
        {
          speaker: 'Sophie',
          text: 'No, we supply ribs, wire cutters, sponges, and wooden bats. The only item every student must bring from home is an old apron—wet terracotta splashes everywhere!',
        },
        {
          speaker: 'David',
          text: 'Good tip—I will pack an old apron and wear trainers I do not mind staining. How quickly can we take finished bowls home after glazing?',
        },
        {
          speaker: 'Sophie',
          text: 'Well, clay has to dry slowly before its first bisque firing, then cool after glazing—so finished glazed pots are normally ready for collection after ten days, though we keep shelves open for a full month.',
        },
      ],
    },
    {
      id: 'v6-p1-b2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Refreshments & cycle racks (Q9–10)',
      speakers: [V6_SOPHIE, V6_DAVID],
      turns: [
        {
          speaker: 'David',
          text: 'Ten days makes total sense. Oh—someone told me there is a tea break halfway through evening classes?',
        },
        {
          speaker: 'Sophie',
          text: 'Yes! At eight o’clock everyone washes hands and steps out for twenty minutes of complimentary herbal tea and cake in the courtyard café—unless it pours, in which case we still use the covered terrace heaters there.',
        },
        {
          speaker: 'David',
          text: 'Lovely—tea in the courtyard café sounds like half the fun. Lastly, I usually cycle across town after work; do you have somewhere safe to lock my bike?',
        },
        {
          speaker: 'Sophie',
          text: 'Do not leave it chained to the street railings outside the main entrance—we actually installed covered, CCTV-lit bike racks round the back behind the sculpture garden. Just wheel your bicycle through the wooden side arch.',
        },
        {
          speaker: 'David',
          text: 'Behind the sculpture garden—fantastic. See you on November ninth!',
        },
      ],
    },
    { id: 'v6-p1-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 1 pause', part: 'Part 1' },
    {
      id: 'v6-p1-check-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 check answers',
      text: 'That is the end of Part 1. You now have half a minute to check your answers to Part 1.',
    },
    { id: 'v6-p1-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 1', part: 'Part 1' },

    // ---------------- PART 2 ----------------
    {
      id: 'v6-p2-intro',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 introduction (Q11–14)',
      text:
        'Now turn to Part 2. You will hear a sustainability guide introducing visitors to the Cotswold Eco-Village. ' +
        'First, you have some time to look at questions 11 to 14.',
    },
    { id: 'v6-p2-read-1', kind: 'silence', seconds: 24, label: 'Reading time: Q11–14', part: 'Part 2' },
    {
      id: 'v6-p2-cue-1',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q11–14',
      text: 'Now listen carefully and answer questions 11 to 14.',
    },
    {
      id: 'v6-p2-a',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 monologue — Eco-village architecture & community life (Q11–14)',
      speaker: V6_GUIDE,
      text:
        'Hello everyone, and welcome to Cotswold Eco-Village! My name is Tessa, and I have lived in one of the hemp-lime cottages here for six years. Before we walk up the lane, let me explain four key principles behind how our off-grid community works. ' +
        'First, glance up at the slate rooftops as you stroll through the gate. Visitors often notice that every single cottage roof faces due south at an unusually steep thirty-five-degree pitch. That slope is not required by local heritage planners—traditional Cotswold limestone roofs are actually shallower—nor is it meant to speed up rainwater gutter flow. Instead, our architects calculated thirty-five degrees to maximise solar-panel electricity generation during low winter sunshine in December and January. ' +
        'Second, people naturally ask what keeps radiators and showers warm during grey overcast winter weeks when solar batteries dip. We do not connect to national natural gas mains at all, and local clay bedrock made deep geothermal boreholes uneconomic. Instead, every home connects to an insulated district pipe loop fed by shared woodchip biomass boilers burning pruned willow coppice grown right on our own boundary hedges. ' +
        'Third, as we walk beside our heritage apple orchard shortly, you will see branches heavy with red russet apples. No chemical sprays have touched our orchard in twenty years, and ground-nesting birds move out by June—yet we kindly ask day visitors not to pick fruit straight off the trees, because residents harvest and press every orchard crop communally each October to share fresh cider and juice across the village. ' +
        'Finally, before heading home, feel free to browse our small visitor shop near the gate. Our weavers have temporarily paused blanket production until winter, and wood-fired sourdough loaves are baked strictly for Saturday mornings only—yet today our shelves are stocked with golden jars of village wildflower honey collected from our own hives.',
    },
    { id: 'v6-p2-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 2' },
    {
      id: 'v6-p2-mid-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 map prompt (Q15–20)',
      text: 'Before you hear the rest of the talk, you have some time to look at questions 15 to 20.',
    },
    { id: 'v6-p2-read-2', kind: 'silence', seconds: 26, label: 'Reading time: Q15–20', part: 'Part 2' },
    {
      id: 'v6-p2-cue-2',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q15–20',
      text: 'Now listen and answer questions 15 to 20.',
    },
    {
      id: 'v6-p2-b1',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 map directions — Q15–17',
      speaker: V6_GUIDE,
      text:
        'Now please look at your printed site map so you can find six working stations around the village during self-guided exploring time. You arrived at the bottom centre at the Car Park and Gate, with our covered Cycle Hub just off to the left. Walking straight north up the central lane brings you to the circular Village Green, with Solar Panel Meadow stretching across the top and the Reed-Bed Pond tucked down in the south-east. ' +
        'First, walk up the central lane to the Village Green and turn left onto Mill Lane, heading west. Just a few steps along on your right—on the northern side of Mill Lane close to the Village Green—stands our Community Bakery, where those Saturday sourdough loaves are fired. ' +
        'Second, return to the edge of the Village Green and look straight north across the grass toward Solar Panel Meadow. Sitting neatly on the northern edge of the Village Green just below Solar Panel Meadow is our Straw-Bale Library, insulated with packed wheat straw walls half a metre thick. ' +
        'Third, for woodworking enthusiasts, continue north-west past the far western edge of Solar Panel Meadow into the north-western corner of the site. That cedar-roofed barn in the north-west corner near Solar Panel Meadow is our shared Timber Workshop.',
    },
    {
      id: 'v6-p2-b2',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2 map directions — Q18–20',
      speaker: V6_GUIDE,
      text:
        'Fourth, let us cross clear across the northern ridge past Solar Panel Meadow to its opposite far eastern flank. In that north-eastern corner, east of Solar Panel Meadow, you will find our enclosed Composting Shed turning kitchen scraps into rich garden soil within six weeks. ' +
        'Fifth, walk back down toward the central Village Green and turn right onto Orchard Walk heading east. Just to your left—on the northern side of Orchard Walk close to the Village Green—sit the wooden Beekeeping Hives behind a low willow windbreak. ' +
        'Finally, cross Orchard Walk onto its southern side and stroll toward the oval Reed-Bed Pond in the south-east. Immediately west of the Reed-Bed Pond, south of Orchard Walk, stands the Rainwater Pumping Station that filters roof runoff through natural gravel reedbeds. Notice that the small stone block directly east of the Car Park and Gate is simply our visitor toilets. Enjoy exploring the village!',
    },
    { id: 'v6-p2-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 2 pause', part: 'Part 2' },
    {
      id: 'v6-p2-check-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 check answers',
      text: 'That is the end of Part 2. You now have half a minute to check your answers to Part 2.',
    },
    { id: 'v6-p2-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 2', part: 'Part 2' },

    // ---------------- PART 3 ----------------
    {
      id: 'v6-p3-intro',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 introduction (Q21–25)',
      text:
        'Now turn to Part 3. You will hear an environmental science student called Elena talking to her supervisor, Dr Foster, about her Arctic permafrost carbon study. ' +
        'First, you have some time to look at questions 21 to 25.',
    },
    { id: 'v6-p3-read-1', kind: 'silence', seconds: 26, label: 'Reading time: Q21–25', part: 'Part 3' },
    {
      id: 'v6-p3-cue-1',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q21–25',
      text: 'Now listen carefully and answer questions 21 to 25.',
    },
    {
      id: 'v6-p3-a1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Peatland sites, August drilling & thermokarst lakes (Q21–23)',
      speakers: [V6_DR_FOSTER, V6_ELENA],
      turns: [
        {
          speaker: 'Dr Foster',
          text: 'Welcome back from Tromsø, Elena! Looking much warmer than in your field photos. Before we examine your lab spreadsheets, walk me through your sampling rationale—why focus purely on northern peatland basins rather than higher rocky tundra ridges?',
        },
        {
          speaker: 'Elena',
          text: 'Well, the rocky uplands actually lay closer to the research airstrip, and hardly anyone had logged their bedrock angles recently—so accessibility tempted me at first. <breath> Ultimately, though, rocky tundra holds mostly thin gravel, whereas northern peat wetlands pack immense concentrations of ancient frozen organic carbon metre after metre, making thaw risk far more consequential.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Undoubtedly—peatlands account for a disproportionate share of Arctic soil carbon. I saw your late-August satellite message about drilling delays too; did early blizzards or knocked-out GPS pins slow the crew down?',
        },
        {
          speaker: 'Elena',
          text: 'Surprisingly the sky stayed clear until September and every GPS marker worked fine. What bogged us down was heat right at the surface: the top forty centimetres had thawed into sloppy, waterlogged peat mud that kept oozing into our borehole and jamming the stainless-steel drill casing every half metre.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Classic late-summer active-layer headache! Still, those sudden lake-collapse zones you photographed—thermokarst thaw ponds—make vivid proof of abrupt thaw. Remind me of the key warming mechanism there.',
        },
        {
          speaker: 'Elena',
          text: 'Wait—it is not because dark water reflects more sunlight; dark lakes actually absorb more heat, though the decisive climate feedback happens underneath: when ground ice melts and floods dead roots into oxygen-free mud, anaerobic microbes switch over from releasing carbon dioxide to pumping out potent methane gas.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Precisely—methane carries nearly thirty times the century-scale warming punch of CO2.',
        },
      ],
    },
    {
      id: 'v6-p3-a2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Poster critique & next summer fieldwork (Q24–25)',
      speakers: [V6_DR_FOSTER, V6_ELENA],
      turns: [
        {
          speaker: 'Dr Foster',
          text: 'Now let us critique your draft conference poster before Friday’s print deadline. Your bibliography formatting is immaculate, and that condensed table of site coordinates reads cleanly at arm’s length.',
        },
        {
          speaker: 'Elena',
          text: '|Yeah| I spent ages tidying the coordinates. It is the central cross-section diagram of frozen soil layers that feels muddled to me—the hatching shades for peat and mineral silt look practically identical.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Spot on, that soil cross-section diagram is definitely the weakest visual element—switch to clean solid colour bands before sending it to print. Looking ahead, have you sketched your proposal for next summer’s return expedition?',
        },
        {
          speaker: 'Elena',
          text: 'Dr Lindqvist invited me to join her coastal bluff erosion transects, and another team is watching caribou grazing on moss, <breath> yet what really links straight into my thesis is charred tundra scars from last July’s lightning blazes—I want to measure how dark wildfire ash accelerates summer thaw depth down into the peat.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Wildfire ash and thaw depth is urgent, original science—I will back that grant application wholeheartedly.',
        },
      ],
    },
    { id: 'v6-p3-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 3' },
    {
      id: 'v6-p3-mid-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 midpoint prompt (Q26–30)',
      text: 'Before you hear the rest of the discussion, you have some time to look at questions 26 to 30.',
    },
    { id: 'v6-p3-read-2', kind: 'silence', seconds: 26, label: 'Reading time: Q26–30', part: 'Part 3' },
    {
      id: 'v6-p3-cue-2',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q26–30',
      text: 'Now listen and answer questions 26 to 30.',
    },
    {
      id: 'v6-p3-b1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Mapping datasets to thesis chapters (Q26–28)',
      speakers: [V6_DR_FOSTER, V6_ELENA],
      turns: [
        {
          speaker: 'Dr Foster',
          text: 'Let us cross-check which exact evidence stream feeds each section of your thesis methods chapter so nothing gets duplicated. First, those permanent borehole loggers installed down to ten metres back in two thousand and twelve.',
        },
        {
          speaker: 'Elena',
          text: 'They log every six hours continuously—giving me multi-year subsurface temperature curves showing exactly how fast deep permafrost is creeping toward zero degrees.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Clean and continuous. Second, what are we pulling from the tall eddy covariance towers standing on the bog boardwalk?',
        },
        {
          speaker: 'Elena',
          text: 'Those towers carry ultrasonic wind anemometers and laser gas analysers that run right through the polar night—so they deliver year-round methane flux readings across the whole wetland, even under January snow.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Year-round methane flux readings, vital for winter emissions budgets! Third, how are you using the aerial photogrammetry flights you flew with the quadcopter drone?',
        },
        {
          speaker: 'Elena',
          text: 'Overlapping thousands of nadir photographs generates high-resolution drone elevation grids—accurate to two centimetres vertically—so we can quantify how many cubic metres of ground actually subsided between August and June.',
        },
      ],
    },
    {
      id: 'v6-p3-b2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Sediment slices & satellite microwave scans (Q29–30)',
      speakers: [V6_DR_FOSTER, V6_ELENA],
      turns: [
        {
          speaker: 'Dr Foster',
          text: 'Two datasets left. How did those frozen deep sediment slices turn out once your lab technician thawed them under the microscope?',
        },
        {
          speaker: 'Elena',
          text: 'Surprisingly well! Rather than messy root fibres, the lower layers were packed with ancient preserved plant pollen—letting us reconstruct what shrubs and mosses thrived there six thousand years ago.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Wonderful paleo-climate context! And lastly, the passive satellite microwave scans downloaded from the European Space Agency archive?',
        },
        {
          speaker: 'Elena',
          text: 'Because microwaves penetrate dark polar clouds effortlessly, they yield regional winter snow-depth maps—essential for testing whether thick insulating snowdrifts keep the underlying peat warmer through February.',
        },
        {
          speaker: 'Dr Foster',
          text: 'Every piece locks together neatly. Send me Chapter Three by Tuesday!',
        },
      ],
    },
    { id: 'v6-p3-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 3 pause', part: 'Part 3' },
    {
      id: 'v6-p3-check-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 check answers',
      text: 'That is the end of Part 3. You now have half a minute to check your answers to Part 3.',
    },
    { id: 'v6-p3-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 3', part: 'Part 3' },

    // ---------------- PART 4 ----------------
    {
      id: 'v6-p4-intro',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 introduction (Q31–40)',
      text:
        'Now turn to Part 4. You will hear part of an architectural history lecture about acoustic design in concert halls. ' +
        'First, you have some time to look at questions 31 to 40.',
    },
    { id: 'v6-p4-read', kind: 'silence', seconds: 38, label: 'Reading time: Q31–40', part: 'Part 4' },
    {
      id: 'v6-p4-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Start Q31–40',
      text: 'Now listen carefully and answer questions 31 to 40.',
    },
    {
      id: 'v6-p4-seg1',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Classical amphitheatres to 19th-century shoebox halls (Q31–34)',
      speaker: V6_LECTURER,
      text:
        'Good morning, everyone. Today we step inside some of the most celebrated buildings in European cultural history to examine an invisible architectural material that shapes every note of live music: sound itself. Unlike carved marble facades or gilded ceilings that architects can inspect at a glance on a drawing board, designing a truly memorable concert hall demands a delicate marriage between wave physics, room geometry, and human auditory perception. ' +
        'Long before electronic microphones, amplifiers, or loudspeakers existed, ancient Mediterranean builders discovered how bare stone geometry could carry fragile human speech across massive open-air crowds. Visit the fourth-century BCE Greek theatre of Epidaurus in the Peloponnese today, and an actor speaking softly—or even tearing a sheet of paper at centre stage—can still be heard clearly by spectators seated fifty-five metres away in the highest tier. Modern acoustic measurements demonstrate that its steeply banked limestone seats behave remarkably like a selective frequency filter, absorbing low-pitched background wind and crowd murmur while cleanly reflecting crisp vocal consonants upward to every listener. ' +
        'Fast-forward two millennia to the golden era of nineteenth-century symphonic concert halls—revered venues such as the Musikverein in Vienna or the Concertgebouw in Amsterdam. Guided almost entirely by trial, craftsmanship, and musical intuition rather than computer wave equations, Victorian architects converged on narrow, tall rectangular rooms shaped much like a giant shoebox—featuring high plaster ceilings, stacked timber side balconies, and relatively modest hall width so sound waves bounce rapidly off side walls into listeners’ ears from left and right only milliseconds after the direct note arrives from the stage. ' +
        'Interestingly, those ornate nineteenth-century rooms concealed two practical acoustic secrets beneath their gilded decoration. First, elaborate plaster cornices, recessed box bays, and classical statues were never merely expensive visual vanity; their irregular three-dimensional contours diffused flat mirror reflections and scattered harsh echoes before sharp slaps could ricochet across the stalls. Second, heavy velvet-upholstered chairs performed a subtle mathematical duty: thick plush fabric absorbs almost the exact same acoustic energy as a seated, wool-clad concertgoer, keeping orchestral balance steady during daytime rehearsals even when a hall sits partly empty.',
    },
    {
      id: 'v6-p4-seg2',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Modernist mistakes & adjustable canopies (Q35–37)',
      speaker: V6_LECTURER,
      text:
        'Early twentieth-century architectural modernism, however, handed acoustic consultants a painful lesson in humility. Eager to seat larger paying audiences within democratic fan-shaped floorplans and strip away Victorian clutter, post-war civic builders embraced sweeping wide concrete halls framed by vast unbroken ceilings and slick glass foyers. When symphony orchestras finally tuned up onstage, results were frequently disastrous: crisp rhythmic phrases smeared together into muddy confusion because bare parallel concrete surfaces created excessive, prolonged reverberation—leaving rapid violin passages blurred into a booming wash much like music echoing inside an indoor swimming pool. ' +
        'In response, late-twentieth-century acoustic engineers reclaimed control through precision mechanical tuning rather than fixed masonry alone. Instead of trapping a hall permanently with one rigid ceiling height, acclaimed contemporary venues in Birmingham, Lucerne, and Dallas suspend massive movable acoustic canopy panels high above the stage on silent motorised winches—allowing sound technicians to lower heavy timber reflectors close to a chamber quartet for intimacy, or raise them high overhead when a hundred-piece orchestra performs thunderous Romantic symphonies. ' +
        'Crucially, those overhead stage panels serve not only ticket-holders out in the auditorium, yet equally the musicians seated onstage themselves. Across a wide twenty-metre stage, double basses sit far from flutes and first violins; without immediate early sound waves bouncing cleanly down within twenty milliseconds from nearby walls and overhead canopies, distant sections lose rhythmic contact—making those rapid stage reflections indispensable so every player can stay precisely in time together through sudden tempo changes.',
    },
    {
      id: 'v6-p4-seg3',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Structural isolation, models & tonal warmth (Q38–40)',
      speaker: V6_LECTURER,
      text:
        'Today’s quietest concert halls depend equally on heavy civil engineering hidden far beneath the stalls, especially in dense historic city centres. To protect a hushed solo violin pianissimo against metropolitan street rumble outside, modern auditoriums are constructed literally as a self-contained inner concrete box floating clear of its outer shell—resting entire auditorium foundations on thick laminated rubber springs specially engineered to block low-frequency underground train vibration radiating from nearby metro tunnels. ' +
        'Before builders ever pour concrete footings on site, acoustic teams also stress-test every ceiling curve and balcony overhang inside the laboratory. Using ultrasonic sparks inside miniature wooden boxes—alongside high-speed computer ray-tracing inside digital and physical scale models—engineers listen through headphones to simulated orchestral recordings from any virtual seat, catching dead acoustic shadows or stray focusing domes months before construction starts. ' +
        'Ultimately, whether raised in nineteenth-century Vienna or twenty-first-century Hamburg, the world’s finest concert venues resolve one enduring acoustic paradox: delivering razor-sharp clarity across every rapid musical detail while wrapping listeners in rich, enveloping tonal warmth that makes an entire room feel like the body of a finely crafted wooden instrument.',
    },
    { id: 'v6-p4-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 4 pause', part: 'Part 4' },
    {
      id: 'v6-p4-check-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 check answers',
      text: 'That is the end of Part 4. You now have half a minute to check your answers to Part 4.',
    },
    { id: 'v6-p4-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 4', part: 'Part 4' },

    // ---------------- FINAL 2-MINUTE TRANSFER ----------------
    {
      id: 'v6-transfer-cue',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Two-minute final check announcement',
      text: 'That is the end of the Listening test. You now have two minutes to check and transfer your answers.',
    },
    { id: 'v6-transfer-wait-1', kind: 'silence', seconds: 85, label: 'Transfer window (first 85s)', part: 'Transfer' },
    {
      id: 'v6-transfer-warn',
      kind: 'examiner',
      part: 'Transfer',
      label: '30-second warning',
      text: 'You have thirty seconds remaining.',
    },
    { id: 'v6-transfer-wait-2', kind: 'silence', seconds: 21, label: 'Transfer window (final 21s)', part: 'Transfer' },
    { id: 'v6-chime-end', kind: 'chime', durationMs: 900, label: 'End chime' },
    {
      id: 'v6-closing',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Final submission instruction',
      text: 'That is the end of the Listening test. Please submit your answers now.',
    },
  ],
};
