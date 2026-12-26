import {
  IELTS_EXAMINER_SPEC,
  type DialogueTurn,
  type ListeningVariantId,
  type SpeakerVoiceSpec,
  type TimelineSegment,
  type TtsVoiceName,
  type VariantAudioBlueprint,
} from './listeningScriptTypes.js';
import { VARIANT_3_BLUEPRINT, VARIANT_4_BLUEPRINT } from './mockListeningScriptsV3V4.js';
import { VARIANT_5_BLUEPRINT, VARIANT_6_BLUEPRINT } from './mockListeningScriptsV5V6.js';

export {
  IELTS_EXAMINER_SPEC,
  type DialogueTurn,
  type ListeningVariantId,
  type SpeakerVoiceSpec,
  type TimelineSegment,
  type TtsVoiceName,
  type VariantAudioBlueprint,
};

// ============================================================================
// VARIANT 2 — Bayside Marina · Ashridge Museum · Microplastics · Sleep Science
// ============================================================================

const V2_EMMA: SpeakerVoiceSpec = {
  name: 'Emma',
  voice: 'Zephyr',
  style:
    'Friendly, articulate British female marina coordinator at a reception desk, clear educated Southern English accent, helpful and unhurried conversational tone.',
};

const V2_DANIEL: SpeakerVoiceSpec = {
  name: 'Daniel',
  voice: 'Puck',
  style:
    'Natural young adult British-Australian male caller, polite and upbeat, slight conversational pauses when checking personal details.',
};

const V2_ARTHUR: SpeakerVoiceSpec = {
  name: 'Arthur',
  voice: 'Charon',
  style:
    'Mature, engaging British male open-air museum curator in his late fifties, warm Received Pronunciation, clear projection suitable for guiding visitors outdoors.',
};

const V2_MAYA: SpeakerVoiceSpec = {
  name: 'Maya',
  voice: 'Zephyr',
  style:
    'Thoughtful British female postgraduate marine science student, analytical tone, natural hesitations, polite disagreement and collaborative energy.',
};

const V2_OWEN: SpeakerVoiceSpec = {
  name: 'Owen',
  voice: 'Fenrir',
  style:
    'Engaged British male marine science student, conversational academic register, responsive backchanneling and reflective pacing.',
};

const V2_LECTURER: SpeakerVoiceSpec = {
  name: 'Lecturer',
  voice: 'Kore',
  style:
    'Authoritative British female university neuroscience professor giving an academic lecture, crisp RP diction, clear rhetorical signposting and measured scholarly cadence.',
};

export const VARIANT_2_BLUEPRINT: VariantAudioBlueprint = {
  variantId: 'v2',
  outputFileName: 'mock-test-2.mp3',
  title: 'Вариант 2 — Bayside Marina · Ashridge Museum · Microplastics · Sleep Neuroscience',
  targetDurationSeconds: 1920,
  examiner: IELTS_EXAMINER_SPEC,
  segments: [
    { id: 'v2-chime-start', kind: 'chime', durationMs: 900, label: 'Start chime' },
    {
      id: 'v2-intro',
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
    { id: 'v2-gap-0', kind: 'silence', seconds: 2, label: 'Transition pause', part: 'Part 1' },
    {
      id: 'v2-p1-intro',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 introduction (Q1–5)',
      text:
        'Part 1. You will hear a man phoning a coastal watersports coordinator to register as a member of the Bayside Marina and Kayak Club. ' +
        'First, you have some time to look at questions 1 to 5.',
    },
    { id: 'v2-p1-read-1', kind: 'silence', seconds: 22, label: 'Reading time: Q1–5', part: 'Part 1' },
    {
      id: 'v2-p1-cue-1',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q1–5',
      text: 'Now listen carefully and answer questions 1 to 5.',
    },
    {
      id: 'v2-p1-a1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Registration details (Q1–5) part 1',
      speakers: [V2_EMMA, V2_DANIEL],
      turns: [
        {
          speaker: 'Emma',
          text: 'Good morning, Bayside Marina and Kayak Club, Emma speaking. How can I help you today?',
        },
        {
          speaker: 'Daniel',
          text: "Oh, hello Emma. I moved into the area a couple of weeks ago and spotted your kayaks out by the breakwater yesterday. I'm hoping to sign up as a new club member.",
        },
        {
          speaker: 'Emma',
          text: "Lovely, welcome to Bayside! We've got quite a lively paddling group here. Let me open up the digital registration form and take your details. Could I start with your full name, please?",
        },
        {
          speaker: 'Daniel',
          text: 'Sure, first name is Daniel, and my surname is Kerrigan.',
        },
        {
          speaker: 'Emma',
          text: 'Kerrigan. Let me make sure I spell that right—does it start with the letter C, like C-A-R-R-I-G-A-N?',
        },
        {
          speaker: 'Daniel',
          text: "People always guess that, yeah! No, it starts with K, with a double R—so K-E-R-R-I-G-A-N.",
        },
        {
          speaker: 'Emma',
          text: "Got it, K-E-R-R-I-G-A-N. Thanks. And what's your current street address for our safety register, Daniel?",
        },
        {
          speaker: 'Daniel',
          text: "The place I'm renting now is 24 Harbour Lane. My driving licence still says 18 Station Road, because I only handed back the keys to that flat last month.",
        },
        {
          speaker: 'Emma',
          text: "24 Harbour Lane—spelt H-A-R-B-O-U-R, right? Just round the corner from the boatyard.",
        },
        {
          speaker: 'Daniel',
          text: "That's right, yeah—with a U. Only takes me ten minutes on foot to get down to the water.",
        },
      ],
    },
    {
      id: 'v2-p1-a2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Registration details (Q1–5) part 2',
      speakers: [V2_EMMA, V2_DANIEL],
      turns: [
        {
          speaker: 'Emma',
          text: "Brilliant. Now, we offer three types of membership depending on when you expect to paddle. There's our Full Access pass for seven days a week at any hour, an Off-Peak pass covering weekday mornings and afternoons plus Sunday evenings, or a Weekend pass for Saturday and Sunday only.",
        },
        {
          speaker: 'Daniel',
          text: "Right. I work shifts at the hospital, so I'm actually free most Tuesday and Thursday mornings, and I rarely get weekends off anyway. Should I still go for Full Access just in case?",
        },
        {
          speaker: 'Emma',
          text: "You can, though it's eighty-five pounds a month, whereas the Off-Peak pass is fifty-two pounds and you can always pay a small guest top-up if you happen to come on a Saturday morning.",
        },
        {
          speaker: 'Daniel',
          text: "Oh, good point—no sense paying extra every month if I'm working most weekends. Put me down for the off-peak pass then, please.",
        },
        {
          speaker: 'Emma',
          text: "Sensible choice. Before we activate your keycard, everyone attends a short two-hour water induction. Let me look at the diary. We've got slots on Tuesday the fourteenth of October, this Saturday the twenty-eighth of September, or the tenth of October.",
        },
        {
          speaker: 'Daniel',
          text: "The fourteenth of October works perfectly—I'm off that Tuesday morning. Saturday the twenty-eighth is out because I'm on a late shift, and my brother's visiting from Leeds until the eleventh.",
        },
        {
          speaker: 'Emma',
          text: "Great, I'll book you in for nine-thirty on the fourteenth. Anything else you'd like to add?",
        },
        {
          speaker: 'Daniel',
          text: "Actually, yes—what about storing my wetsuit and dry-bag? Do you have lockers down at the clubhouse?",
        },
        {
          speaker: 'Emma',
          text: "We do. A standard annual locker rental is forty-five pounds for the year. We also have oversized double lockers for sea-kayak sails at fifty-five pounds, or you can pay six pounds a month casually.",
        },
        {
          speaker: 'Daniel',
          text: "I won't need a sail locker—just room for a wetsuit and towel. Let's go with the standard yearly option.",
        },
      ],
    },
    { id: 'v2-p1-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 1' },
    {
      id: 'v2-p1-mid-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 midpoint prompt (Q6–10)',
      text: 'Before you hear the rest of the conversation, you have some time to look at questions 6 to 10.',
    },
    { id: 'v2-p1-read-2', kind: 'silence', seconds: 22, label: 'Reading time: Q6–10', part: 'Part 1' },
    {
      id: 'v2-p1-cue-2',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q6–10',
      text: 'Now listen and answer questions 6 to 10.',
    },
    {
      id: 'v2-p1-b1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Safety & logistics (Q6–10) part 1',
      speakers: [V2_EMMA, V2_DANIEL],
      turns: [
        {
          speaker: 'Emma',
          text: "Now let's run through a few practical and safety items for your induction day. You don't need to buy a kayak or paddle, of course—those are all included, and we lend out buoyancy aids and helmets too.",
        },
        {
          speaker: 'Daniel',
          text: 'What about footwear? Can I just wear an old pair of running trainers on the slipway?',
        },
        {
          speaker: 'Emma',
          text: "Actually, we ask everyone to bring proper water shoes. Running trainers hold grit and slip badly on the wet concrete ramp, and bare feet aren't allowed because of sharp shells.",
        },
        {
          speaker: 'Daniel',
          text: "Okay, I'll pick up a pair before the fourteenth. And how's parking near the boathouse, or is it easier by public transport?",
        },
        {
          speaker: 'Emma',
          text: "Honestly, seafront parking fills up fast and the meters are pricey. Your easiest option is the ferry terminal—both the harbour shuttle boat and the cross-bay bus drop off right there, barely a two-minute flat walk along the promenade. The coastal bus stop outside the pier is closed for pipe repairs at the moment, and the railway station is a twenty-minute uphill walk.",
        },
      ],
    },
    {
      id: 'v2-p1-b2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Safety & logistics (Q6–10) part 2',
      speakers: [V2_EMMA, V2_DANIEL],
      turns: [
        {
          speaker: 'Daniel',
          text: "Oh, that's really handy from my side of town.",
        },
        {
          speaker: 'Emma',
          text: 'Next, we need an emergency contact on file—ideally someone local who can answer the phone during the day.',
        },
        {
          speaker: 'Daniel',
          text: "Well, I normally list my mum, though she's just gone out to Canada for three months to stay with my aunt. Let me give you my sister instead—she lives twenty minutes away and works from home.",
        },
        {
          speaker: 'Emma',
          text: "That's ideal. I'll note her down and grab her mobile number at the end. Oh, and there's a quick swim declaration we ask every paddler to confirm. Can you swim comfortably in open water?",
        },
        {
          speaker: 'Daniel',
          text: 'Yes, I swam competitively at school. How far do we actually need to swim for club approval?',
        },
        {
          speaker: 'Emma',
          text: "Twenty-five metres is fine for sheltered indoor pool sessions, and our standard harbour minimum is fifty metres unaided—though later on, if you join offshore sea expeditions, you'll need one hundred metres in a wetsuit.",
        },
        {
          speaker: 'Daniel',
          text: "No problem at all, I can manage that easily.",
        },
        {
          speaker: 'Emma',
          text: "Wonderful. Last question for the form: how would you prefer to get club updates—like high-wind cancellations or tide changes? Most people take our weekly email bulletin, and a few older members still ask for printed post.",
        },
        {
          speaker: 'Daniel',
          text: "To be honest, my email inbox gets buried while I'm on ward duty, so I'm bound to miss a cancellation notice. Could you send everything by text message instead?",
        },
        {
          speaker: 'Emma',
          text: "Yes, of course—those alerts are actually fastest when the wind picks up. Let me just take your mobile number and your sister's details, and we'll see you on the fourteenth.",
        },
      ],
    },
    { id: 'v2-p1-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 1 pause', part: 'Part 1' },
    {
      id: 'v2-p1-check-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 check answers',
      text: 'That is the end of Part 1. You now have half a minute to check your answers to Part 1.',
    },
    { id: 'v2-p1-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 1', part: 'Part 1' },

    // ---------------- PART 2 ----------------
    {
      id: 'v2-p2-intro',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 introduction (Q11–14)',
      text:
        'Part 2. You will hear the curator of the Ashridge Heritage Open-Air Museum welcoming a group of visitors and explaining the layout of the grounds. ' +
        'First, you have some time to look at questions 11 to 14.',
    },
    { id: 'v2-p2-read-1', kind: 'silence', seconds: 25, label: 'Reading time: Q11–14', part: 'Part 2' },
    {
      id: 'v2-p2-cue-1',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q11–14',
      text: 'Now listen carefully and answer questions 11 to 14.',
    },
    {
      id: 'v2-p2-a1',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2a monologue — Museum welcome & notices (Q11–14)',
      speaker: V2_ARTHUR,
      text:
        "Good morning everyone, and a very warm welcome to the Ashridge Heritage Open-Air Museum. My name's Arthur, and as senior curator I'd like to spend a few minutes getting you oriented before you head out to explore our historic cottages and working workshops. " +
        "For anyone who visited us two or three years ago, you'll notice a few changes near the entrance. Over last winter, our estate team worked hard to make arrival more comfortable in poor weather. Some visitors have asked whether we've already built the larger coach car park we applied for—that permit was only approved last month, so work won't start until next spring. What we did complete is a spacious covered picnic shelter right beside the gate so families and school parties have somewhere dry to sit. We also looked at moving the wooden ticket office indoors into the welcome barn, though in the end we left it outside where queues flow more smoothly. " +
        "Now, a quick update on today's opening times. Almost every workshop is running on its usual summer schedule, except the Victorian Printing Press, which stays closed until twelve noon. One of the heavy cast-iron rollers developed a hairline crack during Friday's demonstration, so our mechanical technician is fitting a replacement roller this morning. Don't worry—our visiting primary school group is only arriving after lunch, so it isn't booked out privately, and the special linseed ink supplies we waited on turned up yesterday afternoon. " +
        "Before you wander down toward the stream, one safety reminder near the River Mill. Last autumn our engineers rebuilt the stone footbridge downstream, so there are no weight restrictions, and our resident flock of geese generally stays over on the far eastern meadow well clear of visitors. Where you genuinely need to watch your footing is on the narrow wooden steps leading down to the mill race, which get surprisingly slippery after morning dew and water spray. Please hold the handrail at all times. " +
        "Finally, don't miss our two o'clock blacksmith demonstration, where our master smith shapes traditional iron hinges on a coal-fired hearth. Because space inside the forge is tight, attendance is capped at twenty-five people. You'll notice a small QR code on the timber post outside the door, though that's purely for downloading our audio guide. To reserve a spot, just stop by the Information Desk before half past one and collect a free wooden token—there's no charge at all, unlike our hands-on horseshoe workshop at four p.m., which carries a small materials fee paid to the smith.",
    },
    { id: 'v2-p2-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 2' },
    {
      id: 'v2-p2-mid-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 midpoint prompt (Q15–20)',
      text: 'Before you hear the rest of the talk, you have some time to look at questions 15 to 20.',
    },
    { id: 'v2-p2-read-2', kind: 'silence', seconds: 25, label: 'Reading time: Q15–20', part: 'Part 2' },
    {
      id: 'v2-p2-cue-2',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q15–20',
      text: 'Now listen and answer questions 15 to 20.',
    },
    {
      id: 'v2-p2-b1',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2b monologue — Museum map walkthrough (Q15–20)',
      speaker: V2_ARTHUR,
      text:
        "Now please take out your folded visitor map of the grounds so I can point out six key places. Notice the compass rose in the top right-hand corner: north is straight ahead as you enter through the Main Gate and Ticket Kiosk at the bottom of your sheet. Behind you to the left is the West Gate Area, and just inside the gate on the right is the Information Desk where you collect those afternoon tokens. Over in the bottom-right corner is the separate Coach Gate and parking bays. " +
        "Let's trace the main path straight north from the entrance until you step into the central Courtyard Square. From here, our two craft lanes branch out to the west and the east. First, if you're looking for the Blacksmith's Forge—where that two o'clock demonstration takes place—turn left out of Courtyard Square onto West Craft Walk. Ignore the empty north-west plot at the far end of the lane, which used to hold the wheelwright's hut; instead, look immediately to your right as you leave the courtyard. Directly west of the square, facing the Souvenir Barn across the cobbles, sits the Blacksmith's Forge. " +
        "Next, head back through Courtyard Square and take the opposite turning onto East Orchard Lane. Just as you step out of the square, you'll notice a wonderful smell of warm sourdough and woodsmoke. Immediately east of the courtyard, right on the southern side of East Orchard Lane, stands our Timber-Framed Bakery, where loaves are still pulled from a brick oven every hour. " +
        "To see our oldest piece of working machinery, return to the middle of Courtyard Square and walk straight ahead along North Path. You'll soon reach the Stone Bridge arching over the Mill Stream. Cross the bridge, and directly in front of you on the northern bank is the Watermill and Wheel—its great oak paddles turn whenever the sluice gate is raised. " +
        "Now, from the Watermill, walk back across the Stone Bridge and follow East Orchard Lane all the way toward the eastern side of the museum. Don't follow the lower track down to the south-east corner near the Coach Gate—that building down there is merely our maintenance tractor shed. Instead, stay on East Orchard Lane as it bends sharply northward into the Apple Orchard. Nestled deep inside the orchard in the far north-east corner is the Cider Press Barn, surrounded by heritage apple trees. " +
        "Hopefully nobody will need our First Aid and Lost Property post today, though it's always wise to know where it is. If you return toward the main entrance and walk west past the Souvenir Barn along the lower path, you'll find it tucked into the quiet south-west corner, directly south of West Craft Walk. " +
        "Finally, if you want a peaceful ten minutes before heading home, look just north-east of Courtyard Square. Right on the southern bank of the Mill Stream, above East Orchard Lane just before the lane turns up toward the orchard, we've planted our Herb and Apothecary Garden, full of medieval medicinal plants and lavender beds. Enjoy your day at Ashridge!",
    },
    { id: 'v2-p2-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 2 pause', part: 'Part 2' },
    {
      id: 'v2-p2-check-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 check answers',
      text: 'That is the end of Part 2. You now have half a minute to check your answers to Part 2.',
    },
    { id: 'v2-p2-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 2', part: 'Part 2' },

    // ---------------- PART 3 ----------------
    {
      id: 'v2-p3-intro',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 introduction (Q21–25)',
      text:
        'Part 3. You will hear two marine science students, Maya and Owen, discussing their coastal microplastics field study and preparing their research poster. ' +
        'First, you have some time to look at questions 21 to 25.',
    },
    { id: 'v2-p3-read-1', kind: 'silence', seconds: 25, label: 'Reading time: Q21–25', part: 'Part 3' },
    {
      id: 'v2-p3-cue-1',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q21–25',
      text: 'Now listen carefully and answer questions 21 to 25.',
    },
    {
      id: 'v2-p3-a1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Field study discussion (Q21–25) part 1',
      speakers: [V2_MAYA, V2_OWEN],
      turns: [
        {
          speaker: 'Maya',
          text: 'Hey Owen, thanks for uploading the raw spreadsheets last night. Before we draft the poster, Dr. Singh asked us to justify why we abandoned Pebble Cove and switched to North Bay.',
        },
        {
          speaker: 'Owen',
          text: "Yeah, I've written a paragraph on that. The real problem at Pebble Cove was the local council bringing diggers onto the upper beach to reinforce the sea wall—they bulldozed the whole top layer of sand, so it was useless as a control site.",
        },
        {
          speaker: 'Maya',
          text: "Right, completely scrambled our baseline cores. Weren't people also asking if the autumn tide tables were too risky under the cliffs, or if the new tourist ferry was leaving diesel film?",
        },
        {
          speaker: 'Owen',
          text: "They were, though the low-tide window gave us plenty of time, and the harbourmaster confirmed the ferries actually anchor half a mile out. Anyway, once we shifted to North Bay, your sediment counts came back fast—anything catch you off guard?",
        },
        {
          speaker: 'Maya',
          text: "Actually, didn't you run those tallies? I thought you'd expect deeper seabed grabs to look cleaner than surface sand.",
        },
        {
          speaker: 'Owen',
          text: "I did assume that going in, though in reality deep water showed steady background levels. What genuinely threw me was the ratio of particle shapes—synthetic plastic fibres outnumbered solid resin pellets three to one on almost every transect. And unlike what I'd predicted, tiny broken fragments didn't drop off near the river mouth either.",
        },
        {
          speaker: 'Maya',
          text: 'Three to one! Almost all laundry microfibres, then, rather than industrial pellets.',
        },
      ],
    },
    {
      id: 'v2-p3-a2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Field study discussion (Q21–25) part 2',
      speakers: [V2_MAYA, V2_OWEN],
      turns: [
        {
          speaker: 'Owen',
          text: "Exactly. Speaking of fibres—didn't you flag a mistake in your lab logbook during vacuum filtering?",
        },
        {
          speaker: 'Maya',
          text: "Oh, don't remind me—I've got to own up to that in our limitations section. Under the microscope I spotted bright cobalt-blue threads in four consecutive filters, and realised I'd been leaning over open petri dishes wearing my navy fleece jacket!",
        },
        {
          speaker: 'Owen',
          text: "Self-contamination from your own clothes! Wait—I thought you'd overheated the zinc chloride salt solution or forgotten to double-rinse the glass beakers.",
        },
        {
          speaker: 'Maya',
          text: "Thankfully both of those checked out fine—it was purely my fleece. Which brings up next month's follow-up survey. How do we make the data rock solid? I know you suggested recruiting five or six first-years to double sample volume, and Dr. Singh mentioned the automated optical scanners in chemistry.",
        },
        {
          speaker: 'Owen',
          text: "Honestly, the scanners are booked solid until January, and extra untrained volunteers might stir up even more dust. What'll actually lift reliability right away is placing open damp blank control dishes beside every workstation and field quadrat to measure airborne fallout.",
        },
        {
          speaker: 'Maya',
          text: "Yes! Simple blank controls at every station—Dr. Singh'll love that, it's cheap and rigorous.",
        },
        {
          speaker: 'Owen',
          text: "Speaking of Dr. Singh, I saw her margin notes on our draft journal article this morning. She told us to cut the opening literature review by a third, didn't she?",
        },
        {
          speaker: 'Maya',
          text: "She did, yeah—even though we cited thirty papers. What she singled out for real praise was how crisp and readable our site maps were; she said readers could grasp the tidal currents and sampling points in five seconds. Oh, and she wants us to reformat the big statistical comparison table too.",
        },
        {
          speaker: 'Owen',
          text: 'Well, at least my evening spent redrawing the shoreline contours paid off!',
        },
      ],
    },
    { id: 'v2-p3-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 3' },
    {
      id: 'v2-p3-mid-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 midpoint prompt (Q26–30)',
      text: 'Before you hear the rest of the discussion, you have some time to look at questions 26 to 30.',
    },
    { id: 'v2-p3-read-2', kind: 'silence', seconds: 25, label: 'Reading time: Q26–30', part: 'Part 3' },
    {
      id: 'v2-p3-cue-2',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q26–30',
      text: 'Now listen and answer questions 26 to 30.',
    },
    {
      id: 'v2-p3-b1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Poster revisions (Q26–30)',
      speakers: [V2_MAYA, V2_OWEN],
      turns: [
        {
          speaker: 'Maya',
          text: "Now let's check the final layout for our conference poster before sending it to print on Friday. Let's go panel by panel so we split the edits fairly.",
        },
        {
          speaker: 'Owen',
          text: 'Right. Starting at the top with the Title and Abstract banner. Have we checked the word count?',
        },
        {
          speaker: 'Maya',
          text: "The layout looks clean, though the summary paragraph is sitting at two hundred and ten words—and the conference caps poster summaries strictly under one hundred and fifty. No need for translated captions either, it's an English-only symposium. I'll trim that down tonight.",
        },
        {
          speaker: 'Owen',
          text: 'Good catch. Next down is the Sampling Map panel—the one Dr. Singh liked. Anything left to fix there?',
        },
        {
          speaker: 'Maya',
          text: "Visually it's spot-on, except when I zoomed into the corner key, one of the latitude and longitude figures looked mistyped from our handheld tracker. Before we lock the PDF, let's cross-check those GPS coordinates against our field notebook.",
        },
        {
          speaker: 'Owen',
          text: "Definitely, I don't want someone looking up an inland car park! What about the Particle Frequency graph next to it? I already checked all the percentage totals, and they add up to one hundred cleanly.",
        },
        {
          speaker: 'Maya',
          text: "Yeah, the maths is fine, though the columns look a bit bare on their own. Dr. Singh warned us that reviewers expect vertical spread indicators showing standard deviation across replicates.",
        },
        {
          speaker: 'Owen',
          text: "Right, I'll export error bars straight from R onto the columns. Moving across to the Lab Magnifications box with the close-up fibre shots—do they hold up at full A0 size?",
        },
        {
          speaker: 'Maya',
          text: "Honestly, no. Two of the microscope shots came out way too pale and washed out, so you can barely tell the filament apart from the filter paper. Let's swap them out for the sharper frames we took on the second rig.",
        },
        {
          speaker: 'Owen',
          text: "Agreed, clearer contrast'll look far better from across the hall. Finally, the Bibliography strip along the bottom—I pasted all twelve citations in last night.",
        },
        {
          speaker: 'Maya',
          text: "I spotted a snag there too: half of them are in APA and the rest follow Marine Pollution Bulletin style. We need to go through every entry so the punctuation and italics match the journal's house style.",
        },
        {
          speaker: 'Owen',
          text: "Fair enough, I'll standardise the citation formatting before lunch so we can send it to print.",
        },
      ],
    },
    { id: 'v2-p3-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 3 pause', part: 'Part 3' },
    {
      id: 'v2-p3-check-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 check answers',
      text: 'That is the end of Part 3. You now have half a minute to check your answers to Part 3.',
    },
    { id: 'v2-p3-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 3', part: 'Part 3' },

    // ---------------- PART 4 ----------------
    {
      id: 'v2-p4-intro',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 introduction (Q31–40)',
      text:
        'Part 4. You will hear part of a neuroscience lecture on how sleep restores brain function and supports human health. ' +
        'First, you have some time to look at questions 31 to 40.',
    },
    { id: 'v2-p4-read', kind: 'silence', seconds: 40, label: 'Reading time: Q31–40', part: 'Part 4' },
    {
      id: 'v2-p4-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Start Q31–40',
      text: 'Now listen carefully and answer questions 31 to 40.',
    },
    {
      id: 'v2-p4-seg1',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Cellular cleanup & glymphatic system (Q31–32)',
      speaker: V2_LECTURER,
      text:
        'Good afternoon, everyone. For centuries, sleep was dismissed by early physiologists as a passive shutdown—little more than the brain switching off its lights to conserve calories. Over the past fifteen years, however, high-resolution imaging has overturned that view entirely. Far from idling, the sleeping brain runs an intensive, tightly choreographed maintenance programme that cannot take place while we are awake and processing sensory input. ' +
        'Let us begin with the physical cleaning process that occurs during our deepest stages of non-REM sleep. Every organ in the body relies on the lymphatic network to clear away cellular rubbish, yet the brain itself contains no conventional lymph vessels. Instead, researchers discovered a dedicated plumbing mechanism powered by glial cells, often termed the glymphatic system. While you are awake, brain tissue is tightly packed, leaving only narrow microscopic spaces around neurons. Once you enter deep restorative sleep, however, those brain cells physically contract by roughly sixty per cent in volume. Early anatomists assumed the structural gaps between cells remained fixed; in reality, shrinking the cells deliberately widens fluid channels throughout the tissue. ' +
        'Through these newly opened pathways, clear cerebrospinal fluid surges smoothly across the cortex like a midnight tide. Why does this flushing matter so much? During normal daytime thinking, neurons burn huge quantities of glucose and leave behind sticky metabolic debris—most notably beta-amyloid and tau fragments. If left to accumulate year after year, these unwanted waste proteins form toxic plaques closely associated with cognitive ageing and long-term memory decline. In fact, a single night of total sleep deprivation produces a measurable spike in those proteins by the very next morning.',
    },
    {
      id: 'v2-p4-seg2',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Memory consolidation & REM regulation (Q33–35)',
      speaker: V2_LECTURER,
      text:
        'Turning now from physical housekeeping to learning and memory. Whenever you practise a musical passage, read a dense textbook, or master a new vocabulary list during the day, your brain encodes that information by building and strengthening chemical connections across thousands of tiny synapses between neurons. Yet there is a biological catch: you cannot simply keep thickening every synapse indefinitely, or the neural circuit soon saturates, leaving no headroom to absorb fresh skills tomorrow. ' +
        'This is where slow-wave sleep intervenes like a disciplined editor. During the first half of the night, deep slow electrical oscillations sweep from the front of the cortex to the back, testing which memories genuinely deserve permanent storage. Important patterns that were rehearsed repeatedly are replayed and transferred to long-term cortical archives. Simultaneously, slow-wave sleep acts like a selective filter, pruning away weak, noisy, or irrelevant details so that the essential structure of what you learned stands out clearly the next day. ' +
        'Later toward dawn, our sleep architecture shifts toward longer episodes of dream-rich REM sleep, characterised by rapid eye movements and vivid cortical activity. While slow-wave sleep consolidates facts and motor skills, REM sleep serves a subtly different purpose: it strips the painful sting from difficult memories. Neurotransmitters tied to acute alarm—particularly noradrenaline—drop almost to zero during REM dreaming, letting the brain revisit upsetting experiences in a chemically safe environment and thereby regulate emotional stress. Without adequate REM sleep, the amygdala remains hyper-reactive, which explains why sleep-deprived individuals often overreact to minor everyday frustrations.',
    },
    {
      id: 'v2-p4-seg3',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Circadian triggers & light/temperature (Q36–37)',
      speaker: V2_LECTURER,
      text:
        'Understanding these biological phases raises an obvious practical question: what modern habits quietly disrupt them? One well-documented culprit sits in our pockets and on our bedside tables. Human circadian rhythms evolved under natural sunlight and firelight, relying on specialised retinal cells that are exquisitely sensitive to short-wavelength blue light. When people scroll through laptops or smartphones late in the evening, that artificial glare tricks the brain’s master clock into assuming midday has not yet ended, significantly delaying the evening release of a vital sleep hormone known as melatonin. Even a dim bedside tablet can push biological nightfall back by forty-five minutes or more. ' +
        'Thermal environment plays an equally underrated role. Many people turn up central heating to make a bedroom feel cosy, not realising that falling asleep requires a biological drop of roughly one degree Celsius. Keeping a bedroom slightly cool—ideally around eighteen degrees—actively supports vasodilation in the hands and feet, which vents excess warmth and steadily lowers the body’s core temperature. Without that downward thermal shift, deep slow-wave sleep becomes fragmented and shallow.',
    },
    {
      id: 'v2-p4-seg4',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Shift work, naps & catch-up myths (Q38–40)',
      speaker: V2_LECTURER,
      text:
        'What happens when sleep disruption becomes chronic rather than occasional? Large epidemiological studies tracking nurses, pilots, and overnight factory staff over decades reveal sobering long-term patterns. People who work rotating night shifts struggle to align their internal clocks with daytime darkness, and as a result face significantly elevated risks of metabolic disorders such as type-two diabetes as well as cardiovascular and heart disease, driven in part by sustained evening cortisol and raised blood pressure. ' +
        'Of course, not every daytime dip requires eight uninterrupted hours right away. Controlled workplace trials show that a brief twenty-minute afternoon nap—kept short enough to avoid entering deep slow-wave inertia—measurably restores alertness, sharpens sustained attention, and improves motor reaction speed without harming that night’s bedtime. ' +
        'Let me conclude, however, by addressing one persistent modern myth: the belief that you can run up a five-day sleep debt from Monday to Friday and simply pay it off by sleeping until noon on Saturday and Sunday. Recent metabolic chamber experiments prove otherwise. While sleeping in at the weekend brings temporary subjective relief, researchers warn that weekend catch-up sleep cannot restore insulin sensitivity or reverse chronic fatigue built up across the working week. Consistent nightly timing remains irreplaceable.',
    },
    { id: 'v2-p4-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 4 pause', part: 'Part 4' },
    {
      id: 'v2-p4-check-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 check answers',
      text: 'That is the end of Part 4. You now have half a minute to check your answers to Part 4.',
    },
    { id: 'v2-p4-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 4', part: 'Part 4' },

    // ---------------- FINAL 2-MINUTE TRANSFER ----------------
    {
      id: 'v2-transfer-cue',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Two-minute final check announcement',
      text: 'That is the end of the Listening test. You now have two minutes to check and transfer your answers.',
    },
    { id: 'v2-transfer-wait-1', kind: 'silence', seconds: 85, label: 'Transfer window (first 85s)', part: 'Transfer' },
    {
      id: 'v2-transfer-warn',
      kind: 'examiner',
      part: 'Transfer',
      label: '30-second warning',
      text: 'You have thirty seconds remaining.',
    },
    { id: 'v2-transfer-wait-2', kind: 'silence', seconds: 21, label: 'Transfer window (final 21s)', part: 'Transfer' },
    { id: 'v2-chime-end', kind: 'chime', durationMs: 900, label: 'End chime' },
    {
      id: 'v2-closing',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Final submission instruction',
      text: 'That is the end of the Listening test. Please submit your answers now.',
    },
  ],
};

// ============================================================================
// VARIANT 1 — Greenway Cycle · Rosewood Sanctuary · Aquaponics · Roman Concrete
// ============================================================================

const V1_COORDINATOR: SpeakerVoiceSpec = {
  name: 'Coordinator',
  voice: 'Zephyr',
  style:
    'Warm, efficient British female community project coordinator, clear RP accent, polite and organised telephone manner.',
};

const V1_LIAM: SpeakerVoiceSpec = {
  name: 'Liam',
  voice: 'Puck',
  style:
    'Enthusiastic young British male volunteer, friendly everyday tone, natural hesitations when recalling details.',
};

const V1_GUIDE: SpeakerVoiceSpec = {
  name: 'Guide',
  voice: 'Fenrir',
  style:
    'Cheerful, knowledgeable Australian wildlife sanctuary ranger guiding visitors, clear natural articulation and warm enthusiasm.',
};

const V1_CLARA: SpeakerVoiceSpec = {
  name: 'Clara',
  voice: 'Zephyr',
  style:
    'Focused British female environmental science undergraduate, expressive conversational academic tone.',
};

const V1_BEN: SpeakerVoiceSpec = {
  name: 'Ben',
  voice: 'Puck',
  style:
    'Thoughtful British male university student, collaborative seminar tone with natural backchanneling.',
};

const V1_LECTURER: SpeakerVoiceSpec = {
  name: 'Lecturer',
  voice: 'Charon',
  style:
    'Authoritative British male civil engineering professor delivering an undergraduate lecture, measured RP cadence with clear emphasis on technical terms.',
};

export const VARIANT_1_BLUEPRINT: VariantAudioBlueprint = {
  variantId: 'v1',
  outputFileName: 'mock-test-1.mp3',
  title: 'Вариант 1 — Greenway Cycle · Rosewood Sanctuary · Aquaponics · Roman Concrete',
  targetDurationSeconds: 1920,
  examiner: IELTS_EXAMINER_SPEC,
  segments: [
    { id: 'v1-chime-start', kind: 'chime', durationMs: 900, label: 'Start chime' },
    {
      id: 'v1-intro',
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
    { id: 'v1-gap-0', kind: 'silence', seconds: 2, label: 'Transition pause', part: 'Part 1' },
    {
      id: 'v1-p1-intro',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 introduction (Q1–5)',
      text:
        'Part 1. You will hear a student telephoning a volunteer coordinator to sign up for the Greenway Cycle and Trail Project. ' +
        'First, you have some time to look at questions 1 to 5.',
    },
    { id: 'v1-p1-read-1', kind: 'silence', seconds: 22, label: 'Reading time: Q1–5', part: 'Part 1' },
    {
      id: 'v1-p1-cue-1',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q1–5',
      text: 'Now listen carefully and answer questions 1 to 5.',
    },
    {
      id: 'v1-p1-a1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Volunteer application (Q1–5) part 1',
      speakers: [V1_COORDINATOR, V1_LIAM],
      turns: [
        {
          speaker: 'Coordinator',
          text: 'Hello, Greenway Cycle and Trail Project, volunteer desk. How can I help?',
        },
        {
          speaker: 'Liam',
          text: "Hi there! My name's Liam—I saw your poster about weekend trail maintenance and cycling workshops, and I'd really like to register as a volunteer.",
        },
        {
          speaker: 'Coordinator',
          text: "Fantastic, we're always glad to welcome new helpers. Let me open up the volunteer registration form. Could you give me your surname, please, Liam?",
        },
        {
          speaker: 'Liam',
          text: "Sure, it's Bramwell.",
        },
        {
          speaker: 'Coordinator',
          text: 'Bramwell—is that B-R-A-M-W-E-L with a single L at the end, or double L?',
        },
        {
          speaker: 'Liam',
          text: 'Double L—so B-R-A-M-W-E-L-L.',
        },
        {
          speaker: 'Coordinator',
          text: "Got it. And what's your home postcode so we can match you to your nearest trail hub?",
        },
        {
          speaker: 'Liam',
          text: "Wait—let me check my hall key tag, I moved rooms last week. The old block was R-G-2, 7-L-P, and my new address is R-G-4, 8-T-P.",
        },
        {
          speaker: 'Coordinator',
          text: 'Let me read that back: R-G-4, 8-T-P?',
        },
        {
          speaker: 'Liam',
          text: "Yeah, that's it—T for tango, P for papa.",
        },
      ],
    },
    {
      id: 'v1-p1-a2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1a dialogue — Volunteer application (Q1–5) part 2',
      speakers: [V1_COORDINATOR, V1_LIAM],
      turns: [
        {
          speaker: 'Coordinator',
          text: "Lovely, that puts you right near the canal towpath section. Now, when are you hoping to do your regular weekly shift? We run Saturday morning groups, Saturday afternoon rides, and a quieter Sunday afternoon crew.",
        },
        {
          speaker: 'Liam',
          text: "Saturday morning's tricky because I play hockey for the college, and on Saturday afternoons I usually do a part-time café shift. Would Sunday afternoon be possible?",
        },
        {
          speaker: 'Coordinator',
          text: "That's actually where we're shortest on volunteers, so ideal! There are three roles on that shift: helping at the mobile workshop with bike repairs, clearing overhanging branches along the path, or leading newcomer map walks.",
        },
        {
          speaker: 'Liam',
          text: "Oh, definitely bike repairs! I used to spend every weekend fixing punctures and adjusting gears on my dad's racing bikes.",
        },
        {
          speaker: 'Coordinator',
          text: "Brilliant—a skilled mechanic's worth their weight in gold. Lastly for this section, we issue every new volunteer with a starter kit—high-vis vest, gloves, and multi-tool. The refundable deposit for the standard starter kit is eighteen pounds, returned whenever you leave. We also offer a full waterproof set for twenty-five pounds, or twelve pounds if someone just borrows a vest.",
        },
        {
          speaker: 'Liam',
          text: "The standard kit's fine—I can transfer that or bring cash on Sunday.",
        },
      ],
    },
    { id: 'v1-p1-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 1' },
    {
      id: 'v1-p1-mid-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 midpoint prompt (Q6–10)',
      text: 'Before you hear the rest of the conversation, you have some time to look at questions 6 to 10.',
    },
    { id: 'v1-p1-read-2', kind: 'silence', seconds: 22, label: 'Reading time: Q6–10', part: 'Part 1' },
    {
      id: 'v1-p1-cue-2',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Start Q6–10',
      text: 'Now listen and answer questions 6 to 10.',
    },
    {
      id: 'v1-p1-b1',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Background & health notes (Q6–10) part 1',
      speakers: [V1_COORDINATOR, V1_LIAM],
      turns: [
        {
          speaker: 'Coordinator',
          text: "Now just a few background notes for our coordinator's log. Have you done any community volunteering before, Liam?",
        },
        {
          speaker: 'Liam',
          text: "Yes, back home I spent two summers helping out at a local animal shelter—walking dogs and cleaning enclosures. I'd thought about a museum archive too, though I preferred being outdoors.",
        },
        {
          speaker: 'Coordinator',
          text: "Wonderful, so you don't mind muddy boots! Next, any medical or health notes our trail leaders should know about? Asthma, pollen sensitivity, anything like that?",
        },
        {
          speaker: 'Liam',
          text: "Nothing serious, no asthma or hay fever. I do have a mild allergy to bee stings, though—nothing dangerous, it just swells up a bit if I get caught near wildflower hedges.",
        },
        {
          speaker: 'Coordinator',
          text: 'Good to know, we keep antihistamine cream in every kit. Speaking of medical kits, do you hold any current safety or training certificates—say in basic first aid or woodland tool handling?',
        },
        {
          speaker: 'Liam',
          text: 'Actually, yes! I completed a two-day first aid course through my university sports club back in March.',
        },
      ],
    },
    {
      id: 'v1-p1-b2',
      kind: 'dialogue',
      part: 'Part 1',
      label: 'Part 1b dialogue — Background & health notes (Q6–10) part 2',
      speakers: [V1_COORDINATOR, V1_LIAM],
      turns: [
        {
          speaker: 'Coordinator',
          text: "Oh, having someone qualified on the Sunday crew is a huge bonus. We also bring packed lunch boxes out to the trail hub at one o'clock. Any dietary requirements?",
        },
        {
          speaker: 'Liam',
          text: "I'm lactose intolerant, so my lunch needs to be dairy-free—no cheese sandwiches or yoghurt. Meat and gluten are both totally fine.",
        },
        {
          speaker: 'Coordinator',
          text: "I'll flag that for the caterers. Last question for our outreach records: how did you hear about Greenway? Was it on local radio or Instagram?",
        },
        {
          speaker: 'Liam',
          text: 'Neither, actually—I barely check social media during term. I spotted your flyer pinned up on the library noticeboard while I was revising for exams.',
        },
        {
          speaker: 'Coordinator',
          text: "Good to know those paper posters still work! Thanks, Liam—we'll see you this Sunday at one-thirty.",
        },
      ],
    },
    { id: 'v1-p1-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 1 pause', part: 'Part 1' },
    {
      id: 'v1-p1-check-cue',
      kind: 'examiner',
      part: 'Part 1',
      label: 'Part 1 check answers',
      text: 'That is the end of Part 1. You now have half a minute to check your answers to Part 1.',
    },
    { id: 'v1-p1-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 1', part: 'Part 1' },

    // ---------------- PART 2 ----------------
    {
      id: 'v1-p2-intro',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 introduction (Q11–14)',
      text:
        'Part 2. You will hear a wildlife ranger giving a morning briefing to visitors arriving at Rosewood Wildlife Sanctuary. ' +
        'First, you have some time to look at questions 11 to 14.',
    },
    { id: 'v1-p2-read-1', kind: 'silence', seconds: 25, label: 'Reading time: Q11–14', part: 'Part 2' },
    {
      id: 'v1-p2-cue-1',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q11–14',
      text: 'Now listen carefully and answer questions 11 to 14.',
    },
    {
      id: 'v1-p2-a1',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2a monologue — Sanctuary briefing (Q11–14)',
      speaker: V1_GUIDE,
      text:
        "Good morning everybody, and welcome to Rosewood Wildlife Sanctuary! My name's Callum, and I'm one of the senior rangers here. Before you head through the gates, let me give you a quick rundown of what's new today and a couple of timetable updates so you don't miss out. " +
        "Our brand-new highlight—which we only opened to the public last week—is the elevated treetop walkway. It winds twenty metres up through the eucalyptus canopy and gives you a brilliant eye-level view of the cockatoos. Of course, returning visitors will also remember our nocturnal house with the possums, which opened three summers ago, and the wetland boardwalk we built the year after that—both are looking great this morning too. " +
        "Now, grab your timetable leaflets for a quick adjustment to today's penguin feeding demonstration. Normally our keepers bring out the buckets of fish at eleven-fifteen a.m., though because a school excursion bus is running late on the highway, we've pushed today's show back half an hour to eleven-forty-five a.m., giving you plenty of time for a coffee beforehand. And just to clear up any confusion from old leaflets, we only run the extra twelve-thirty afternoon show during peak summer holidays. " +
        "Also, when you walk along the eastern kangaroo enclosure, you'll notice orange tape cordoning off the far corner of the paddock. Don't worry—it isn't because earlier rain flooded the gravel path; that drained nicely overnight, and although we're expecting several young kangaroos next month, they haven't arrived yet. Our grounds crew are simply replacing an old timber fence line with stronger wire mesh today, so please stick to the western viewing rail. " +
        "Finally, if anyone in your group struggles with long walks, our electric shuttle loops slowly round the park perimeter every twenty minutes. To hop on and off all day, just swing by the Visitor Kiosk by the main gate and pick up a bright yellow wristband—it's completely free. Unlike our evening spotlight tours, you don't need to book a seat at reception or sit through a safety video beforehand.",
    },
    { id: 'v1-p2-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 2' },
    {
      id: 'v1-p2-mid-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 midpoint prompt (Q15–20)',
      text: 'Before you hear the rest of the talk, you have some time to look at questions 15 to 20.',
    },
    { id: 'v1-p2-read-2', kind: 'silence', seconds: 25, label: 'Reading time: Q15–20', part: 'Part 2' },
    {
      id: 'v1-p2-cue-2',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Start Q15–20',
      text: 'Now listen and answer questions 15 to 20.',
    },
    {
      id: 'v1-p2-b1',
      kind: 'monologue',
      part: 'Part 2',
      label: 'Part 2b monologue — Sanctuary map walkthrough (Q15–20)',
      speaker: V1_GUIDE,
      text:
        "Now, let's unfold your sanctuary visitor map so you know where everything sits before you set off. We're standing right here at the Main Gate at the bottom of the map, with north straight ahead. Just to your left as you step in are the Visitor Kiosk and the Bike Racks. " +
        "Let's start with our star attraction, the Koala Pavilion. Follow the main path straight north from the Main Gate until it splits, then take the right-hand fork heading east toward the Picnic Lawn and River Bend. Just before the path reaches the river, look along the northern edge of the Picnic Lawn—that timber building right beside the trail is the Koala Pavilion. " +
        "Next, in case anyone needs a plaster or sunscreen, let's locate the First Aid Hut. Stay near the entrance: walk west past the Visitor Kiosk to the Bike Racks on the south-western side, and look immediately behind the Bike Racks—that small white cabin is First Aid. " +
        "If you're feeling hungry after the morning journey, head back to the fork and take the left-hand path curving around the western edge of Central Lake. Walk past the shaded rest bench further south-west on your left and keep going north until you're directly opposite the Wooden Bridge on the lake's western shore. That lakeside building is our Café and Terrace, with lovely views across the water. " +
        "From the café, carry on north past the top edge of Central Lake—don't take the little spur to the lookout jetty at the lake's northern tip; instead turn sharp left along the path leading straight into Pine Grove in the north-west corner. Tucked inside the trees there is our climate-controlled Reptile Dome. " +
        "When you're ready to pick up gifts or postcards, remember the Exit Gate is over on the far south-eastern side. Walk past the Picnic Lawn and the Old Barn toward the exit—right next to the Exit Gate, just south of the Old Barn, stands the Souvenir Shop. " +
        "Lastly, to catch the afternoon parrots and kookaburras, walk east across the Wooden Bridge over Central Lake and follow the trail up into North Ridge in the top-right corner of the sanctuary. Right in the middle of North Ridge is the walk-through Bird Aviary. Have a wonderful day exploring Rosewood!",
    },
    { id: 'v1-p2-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 2 pause', part: 'Part 2' },
    {
      id: 'v1-p2-check-cue',
      kind: 'examiner',
      part: 'Part 2',
      label: 'Part 2 check answers',
      text: 'That is the end of Part 2. You now have half a minute to check your answers to Part 2.',
    },
    { id: 'v1-p2-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 2', part: 'Part 2' },

    // ---------------- PART 3 ----------------
    {
      id: 'v1-p3-intro',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 introduction (Q21–25)',
      text:
        'Part 3. You will hear two university students, Clara and Ben, discussing their rooftop aquaponics research project and planning their next steps. ' +
        'First, you have some time to look at questions 21 to 25.',
    },
    { id: 'v1-p3-read-1', kind: 'silence', seconds: 25, label: 'Reading time: Q21–25', part: 'Part 3' },
    {
      id: 'v1-p3-cue-1',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q21–25',
      text: 'Now listen carefully and answer questions 21 to 25.',
    },
    {
      id: 'v1-p3-a1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Aquaponics trial (Q21–25) part 1',
      speakers: [V1_CLARA, V1_BEN],
      turns: [
        {
          speaker: 'Clara',
          text: 'Hi Ben, glad you could make it before our seminar check-in. Looking back at our rooftop aquaponics trial, it feels amazing we actually got it built—remember how nervous we both were back in October waiting for estate approval?',
        },
        {
          speaker: 'Ben',
          text: "Yeah, I kept refreshing my inbox every hour! Our tutor had mentioned autumn gusts bending the aluminium frames, though once we bolted them down nobody worried about wind. What nearly got the proposal rejected was the sheer weight of four hundred litres of water sitting on an old concrete roof slab—and picking the south ledge sorted out the sunlight hours too.",
        },
        {
          speaker: 'Clara',
          text: "Right, those strict structural load rules! Good thing we spaced the tanks right over the main support beams. Once everything was running, though, what surprised you most about keeping the fish tanks?",
        },
        {
          speaker: 'Ben',
          text: "Honestly, evaporation—or the total lack of it! Because the water recirculated constantly beneath the grow beds, I barely ever had to top up the tanks.",
        },
        {
          speaker: 'Clara',
          text: "What about trout growth and pump noise? Didn't you think the pumps might keep the floor below awake?",
        },
        {
          speaker: 'Ben',
          text: "Once we slipped rubber mats underneath they ran pretty quietly, and the brochure had already promised trout put on weight fast, so neither of those was a shock. Week three gave us a proper scare with the lettuce, though—remember how all the young leaves started turning pale yellow?",
        },
        {
          speaker: 'Clara',
          text: "At first I blamed the cold overnight frost, or figured we'd packed the seedlings too tightly in the foam trays. Neither explained why older bottom leaves stayed green while new shoots yellowed. Once we ran chemical test strips, it turned out the fish waste simply wasn't supplying enough soluble iron—classic iron deficiency.",
        },
      ],
    },
    {
      id: 'v1-p3-a2',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3a dialogue — Aquaponics trial (Q21–25) part 2',
      speakers: [V1_CLARA, V1_BEN],
      turns: [
        {
          speaker: 'Ben',
          text: "Once we added the chelated iron supplement, they bounced back in four days. Now, what about our consumer taste survey? Looking back, I think we both agree there was one glaring flaw.",
        },
        {
          speaker: 'Clara',
          text: "Definitely standing exclusively outside the university cafeteria—only polling people queuing for cheap student lunches completely skewed the demographics, so we missed local residents and market shoppers.",
        },
        {
          speaker: 'Ben',
          text: "Yeah, that was our slip-up. At least we collected over ninety responses, so sample size was fine, and nobody seemed confused by the one-to-five rating scales. Right—we've got to trim our twelve-minute presentation slides tonight. What should we cut?",
        },
        {
          speaker: 'Clara',
          text: "Our supervisor definitely wants the supplier price breakdown so the faculty sees if the rig's affordable. What dragged on endlessly in rehearsal was walking slide-by-slide through twelve weeks of water measurements—we can leave that timeline in the written appendix and keep the comparison with European rooftop farms for context.",
        },
        {
          speaker: 'Ben',
          text: "Agreed, nobody needs twelve weeks of nitrate readings read aloud.",
        },
      ],
    },
    { id: 'v1-p3-mid-gap', kind: 'silence', seconds: 3, label: 'Mid-part transition', part: 'Part 3' },
    {
      id: 'v1-p3-mid-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 midpoint prompt (Q26–30)',
      text: 'Before you hear the rest of the discussion, you have some time to look at questions 26 to 30.',
    },
    { id: 'v1-p3-read-2', kind: 'silence', seconds: 25, label: 'Reading time: Q26–30', part: 'Part 3' },
    {
      id: 'v1-p3-cue-2',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Start Q26–30',
      text: 'Now listen and answer questions 26 to 30.',
    },
    {
      id: 'v1-p3-b1',
      kind: 'dialogue',
      part: 'Part 3',
      label: 'Part 3b dialogue — Next steps for project (Q26–30)',
      speakers: [V1_CLARA, V1_BEN],
      turns: [
        {
          speaker: 'Ben',
          text: "Okay, before we wrap up, let's make sure we agree on the action plan for the five remaining bits of the project so nothing slips through the cracks.",
        },
        {
          speaker: 'Clara',
          text: "First on the list is the water filtration unit. That cheap plastic pump's been clogging every fourth day with fish sludge—we can't leave it like that.",
        },
        {
          speaker: 'Ben',
          text: "Definitely not, and cutting back the fish rations would starve the plants of nitrogen anyway. Let's order a heavier-duty stainless-steel model and swap it in before the next cohort takes over.",
        },
        {
          speaker: 'Clara',
          text: "Sounds good. What about the structural load report for the estate office?",
        },
        {
          speaker: 'Ben',
          text: "I tried working out the wet gravel density myself, though I'm no structural specialist. Before anyone signs off on expansion, we ought to walk over to civil engineering and ask them to verify the figures.",
        },
        {
          speaker: 'Clara',
          text: "Smart move. Next up, checking the quality of our basil and butterhead harvest. Stretching the trial another month isn't possible since we lose lab access after finals—so how do we test flavour and shelf-life properly?",
        },
        {
          speaker: 'Ben',
          text: "Remember Maya's brother knows two head cooks at town-centre bistros? Why not drop off sample crates and ask them for blind tasting notes?",
        },
        {
          speaker: 'Clara',
          text: "Way more credible than student guesses! Now, for the written dissertation, Dr. Patel underlined the whole methods chapter in red.",
        },
        {
          speaker: 'Ben',
          text: "Yeah, she said our procedure notes read like a personal diary instead of repeatable science. I'll spend tomorrow evening completely redrafting that chapter in proper academic style.",
        },
        {
          speaker: 'Clara',
          text: "Brilliant, and I'll tackle the PowerPoint slides. Instead of dense bullet lists, I'm going to drop in crisp visual plots straight from the pH and dissolved-oxygen data loggers so the audience sees trends immediately.",
        },
      ],
    },
    { id: 'v1-p3-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 3 pause', part: 'Part 3' },
    {
      id: 'v1-p3-check-cue',
      kind: 'examiner',
      part: 'Part 3',
      label: 'Part 3 check answers',
      text: 'That is the end of Part 3. You now have half a minute to check your answers to Part 3.',
    },
    { id: 'v1-p3-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 3', part: 'Part 3' },

    // ---------------- PART 4 ----------------
    {
      id: 'v1-p4-intro',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 introduction (Q31–40)',
      text:
        'Part 4. You will hear part of a civil engineering lecture about the chemistry and modern potential of ancient Roman concrete. ' +
        'First, you have some time to look at questions 31 to 40.',
    },
    { id: 'v1-p4-read', kind: 'silence', seconds: 40, label: 'Reading time: Q31–40', part: 'Part 4' },
    {
      id: 'v1-p4-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Start Q31–40',
      text: 'Now listen carefully and answer questions 31 to 40.',
    },
    {
      id: 'v1-p4-seg1',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Volcanic ash & marine durability (Q31–32)',
      speaker: V1_LECTURER,
      text:
        'Good morning, everyone. Today we turn from modern reinforced polymers to one of the most enduring mysteries in structural engineering: why Roman harbour piers, aqueducts, and civic monuments built two thousand years ago remain standing, while modern concrete bridges often begin spalling within sixty or seventy years. Walk along the Italian coast today and you will still find Roman seawalls battered relentlessly by winter storms yet structurally intact—including the unreinforced concrete dome of the Pantheon in Rome, still the largest of its kind anywhere in the world. ' +
        'As early as the first century BCE, the Roman architect Vitruvius documented precise mortar proportions in his engineering treatises, yet modern engineers assumed ancient builders had simply stumbled upon luck. When we examine the chemistry closely, however, we find deliberate materials science. Unlike modern Portland cement, which relies on heating crushed limestone and clay in massive kilns and blending the powder with ordinary river sand, Roman builders formulated a remarkably reactive binder. Their breakthrough came from mixing slaked lime with fine volcanic ash quarried around Mount Vesuvius and the Bay of Naples, known locally as pozzolana. When combined with coarse rock aggregate, this lime-and-ash mortar locked masonry together into a dense, rock-like matrix. ' +
        'Even more astonishing is what happens when this material sits submerged in coastal waters. With modern reinforced concrete, salt spray is an engineer’s worst nightmare, steadily eating away at the binder from the very first decade. Yet core samples drilled from ancient Mediterranean harbours—from Cosa in Tuscany to Caesarea Maritima—show the exact opposite pattern: Roman marine structures actually grow measurably stronger over the centuries after reacting chemically with seawater. Rather than dissolving the mortar, penetrating saltwater triggers the slow crystallisation of interlocking aluminous minerals called tobermorite that weld microscopic voids tightly shut.',
    },
    {
      id: 'v1-p4-seg2',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Lime clasts, hot-mixing & self-healing (Q33–36)',
      speaker: V1_LECTURER,
      text:
        'For decades, however, one subtle visual feature inside Roman concrete samples puzzled archaeologists and materials scientists alike. Whenever analysts sliced open ancient piers or aqueduct linings under a microscope, they noticed tiny white, chalky mineral lumps scattered throughout the mortar—known technically as lime clasts. Earlier twentieth-century researchers dismissed these pockets as nothing more than evidence of sloppy quality control or poor mixing on busy construction sites, assuming ancient labourers simply lacked uniform industrial grinders. ' +
        'Recent laboratory testing at MIT and across Italy has completely overturned that dismissive view. Far from being careless mistakes, those white inclusions were deliberate consequences of an ingenious production technique called hot-mixing. Instead of slaking lime in water beforehand to form a cool paste, Roman engineers frequently blended dry, reactive quicklime directly with volcanic ash and water. That rapid exothermic chemical reaction generated extreme heat right inside the mixing pit—pushing mortar temperatures well above two hundred degrees Celsius and trapping high-calcium pockets before the batch finished setting. ' +
        'Why go to all that trouble and thermal risk? Because those trapped pockets give Roman concrete an extraordinary self-healing capability that modern binders still struggle to match. When hairline fractures inevitably open as ground settles or heavy waves strike a pier, incoming rainwater dissolves the calcium inside the lime clasts, creating a saturated mineral solution that flows into the gaps and recrystallises to seal tiny cracks completely within just a few weeks. Moreover, because fresh crystals continue growing inside microscopic pores over long periods, this living barrier keeps moisture out and prevents internal erosion from hollowing out the structure from within.',
    },
    {
      id: 'v1-p4-seg3',
      kind: 'monologue',
      part: 'Part 4',
      label: 'Part 4 lecture — Modern steel corrosion, carbon footprint & trials (Q37–40)',
      speaker: V1_LECTURER,
      text:
        'To appreciate why rediscovering this mechanism matters so urgently today, consider the primary structural weakness of contemporary twentieth- and twenty-first-century building codes. Modern concrete handles compression well on its own, yet fractures easily under bending tension, so engineers embed long grids of reinforcement inside beams and bridge decks. Unfortunately, the moment salty moisture seeps through surface fissures, that internal steel rusts—and because iron oxide expands to several times the metal’s original volume, it forces the surrounding concrete apart from the inside out, demanding costly repairs or premature demolition. ' +
        'There is also a pressing environmental motive behind studying ancient recipes. Thanks to global urbanisation, modern cement manufacturing ranks among the heaviest industrial polluters on earth, generating roughly eight per cent of all human-made carbon emissions—far exceeding the entire commercial aviation sector. Substituting reactive volcanic ash or regional industrial pozzolans, while lowering kiln firing temperatures, could substantially cut that global footprint. ' +
        'Promisingly, civil engineers across Europe and North America are no longer confining Roman formulas to heritage museum conservation. Several maritime engineering startups are already casting and field-testing Roman-inspired hot-mixed blocks for offshore breakwaters and coastal barriers exposed to rising storm surges. Still, one stubborn practical hurdle slows widespread adoption on commercial building sites. Modern contractors work to tight crane schedules and expect poured floor slabs to bear load within twenty-four hours; by contrast, Roman-inspired mixes face a significantly slower initial drying time before reaching full early strength. Solving that setting-rate bottleneck without sacrificing self-healing longevity may well define the next decade of sustainable infrastructure.',
    },
    { id: 'v1-p4-end-gap', kind: 'silence', seconds: 2, label: 'End of Part 4 pause', part: 'Part 4' },
    {
      id: 'v1-p4-check-cue',
      kind: 'examiner',
      part: 'Part 4',
      label: 'Part 4 check answers',
      text: 'That is the end of Part 4. You now have half a minute to check your answers to Part 4.',
    },
    { id: 'v1-p4-check-wait', kind: 'silence', seconds: 25, label: 'Check answers: Part 4', part: 'Part 4' },

    // ---------------- FINAL 2-MINUTE TRANSFER ----------------
    {
      id: 'v1-transfer-cue',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Two-minute final check announcement',
      text: 'That is the end of the Listening test. You now have two minutes to check and transfer your answers.',
    },
    { id: 'v1-transfer-wait-1', kind: 'silence', seconds: 85, label: 'Transfer window (first 85s)', part: 'Transfer' },
    {
      id: 'v1-transfer-warn',
      kind: 'examiner',
      part: 'Transfer',
      label: '30-second warning',
      text: 'You have thirty seconds remaining.',
    },
    { id: 'v1-transfer-wait-2', kind: 'silence', seconds: 21, label: 'Transfer window (final 21s)', part: 'Transfer' },
    { id: 'v1-chime-end', kind: 'chime', durationMs: 900, label: 'End chime' },
    {
      id: 'v1-closing',
      kind: 'examiner',
      part: 'Transfer',
      label: 'Final submission instruction',
      text: 'That is the end of the Listening test. Please submit your answers now.',
    },
  ],
};

export const LISTENING_VARIANT_IDS: ListeningVariantId[] = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6'];

export const LISTENING_AUDIO_BLUEPRINTS: Record<ListeningVariantId, VariantAudioBlueprint> = {
  v1: VARIANT_1_BLUEPRINT,
  v2: VARIANT_2_BLUEPRINT,
  v3: VARIANT_3_BLUEPRINT,
  v4: VARIANT_4_BLUEPRINT,
  v5: VARIANT_5_BLUEPRINT,
  v6: VARIANT_6_BLUEPRINT,
};
