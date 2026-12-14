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
          text: 'Oh, hello Emma. <breath> I moved into the area a couple of weeks ago and I saw your kayaks out by the breakwater yesterday. I was hoping to sign up as a new club member.',
        },
        {
          speaker: 'Emma',
          text: 'Lovely, welcome to Bayside! We have quite a lively paddling group here. Let me open up the digital registration form so we can get your details down. Could I start with your full name, please?',
        },
        {
          speaker: 'Daniel',
          text: 'Sure, first name is Daniel, D-A-N-I-E-L, and my surname is Kerrigan.',
        },
        {
          speaker: 'Emma',
          text: 'Kerrigan. Let me make sure I spell that properly—is it with a C at the start, like C-A-R-R-I-G-A-N?',
        },
        {
          speaker: 'Daniel',
          text: 'People always guess that, |yeah| <breath> No, it begins with a K, and there are two Rs. So it is K-E-R-R-I-G-A-N.',
        },
        {
          speaker: 'Emma',
          text: 'Got it, K-E-R-R-I-G-A-N. Thank you. And what is your current street address for our safety register, Daniel?',
        },
        {
          speaker: 'Daniel',
          text: 'Well, on my driving licence it still says 18 Station Road, because I only handed back the keys to that flat last month. <breath> The place I am renting now is 24 Harbour Lane.',
        },
        {
          speaker: 'Emma',
          text: '24 Harbour Lane. That is H-A-R-B-O-U-R, right? Just round the corner from the boatyard.',
        },
        {
          speaker: 'Daniel',
          text: '|Mhm| that is right, yes—with a U in Harbour. It only takes me ten minutes on foot to get down to the water.',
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
          text: 'Brilliant. Now, we offer three types of membership here, depending on when you expect to paddle. Our Full Access pass lets you take boats out seven days a week at any hour. There is also a Weekend pass for Saturday and Sunday only, or an Off-Peak pass which covers weekday mornings and afternoons plus Sunday evenings.',
        },
        {
          speaker: 'Daniel',
          text: 'Right. I work shifts at the hospital, so I am actually free most Tuesday and Thursday mornings, and I rarely get weekends off anyway. Could I go for the Full Access just in case?',
        },
        {
          speaker: 'Emma',
          text: 'You can, though it is eighty-five pounds a month, whereas the Off-Peak pass is fifty-two pounds and you can always pay a small guest top-up if you happen to come on a Saturday morning.',
        },
        {
          speaker: 'Daniel',
          text: 'Oh, good point—no sense paying extra every month if I am mostly working weekends. Put me down for the off-peak pass then, please.',
        },
        {
          speaker: 'Emma',
          text: 'Sensible choice. Before your keycard is activated, everyone attends a short two-hour water induction. Let me look at the diary. <breath> There is one space left this Saturday, the twenty-eighth of September, or we have slots on the tenth and the fourteenth of October.',
        },
        {
          speaker: 'Daniel',
          text: 'Saturday the twenty-eighth is out, I am on a late shift. And the tenth of October... wait, my brother is visiting from Leeds until the eleventh. Is the fourteenth of October a Tuesday?',
        },
        {
          speaker: 'Emma',
          text: 'Let me check—yes, Tuesday the fourteenth of October, starting at nine-thirty in the morning.',
        },
        {
          speaker: 'Daniel',
          text: 'Fourteenth of October works perfectly. Now, what about storing my wetsuit and dry-bag? Do you have lockers down at the clubhouse?',
        },
        {
          speaker: 'Emma',
          text: 'We do. You can pay six pounds a month, or take an annual locker rental. Our oversized double lockers for full sea-kayak sails cost fifty-five pounds a year, while the standard annual locker rental is forty-five pounds.',
        },
        {
          speaker: 'Daniel',
          text: 'I will not need a sail locker—just room for a wetsuit and towel. Forty-five pounds for the year sounds great.',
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
          text: 'Now let us run through a few practical and safety items for your induction day. You do not need to buy a kayak or paddle, of course—those are all included. We also lend out buoyancy aids and helmets.',
        },
        {
          speaker: 'Daniel',
          text: 'What about footwear? Can I just wear an old pair of running trainers on the slipway?',
        },
        {
          speaker: 'Emma',
          text: 'Actually, we ask everyone to bring proper water shoes. Running trainers hold grit and slip badly on the wet concrete ramp, and bare feet are not allowed because of sharp shells.',
        },
        {
          speaker: 'Daniel',
          text: 'Okay, water shoes—I will pick up a pair before the fourteenth. And how is the parking near the boathouse? Or is it easier by public transport?',
        },
        {
          speaker: 'Emma',
          text: 'Honestly, parking along the seafront fills up fast and the meters are pricey. The main railway station is about a twenty-minute uphill walk, and the coastal bus stop right outside the pier is temporarily closed because of water-pipe repairs.',
        },
        {
          speaker: 'Daniel',
          text: 'Oh, right. So what is the nearest stop that is actually open?',
        },
        {
          speaker: 'Emma',
          text: 'The ferry terminal. Both the harbour shuttle boat and the cross-bay bus drop off right at the ferry terminal, and from there it is barely a two-minute flat walk along the promenade.',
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
          text: 'Ferry terminal—got it, that is super easy from my side of town.',
        },
        {
          speaker: 'Emma',
          text: 'Next, we need an emergency contact on file. Ideally someone local who can pick up the phone during the day.',
        },
        {
          speaker: 'Daniel',
          text: 'Well, I normally list my mum, though she has just gone out to Canada for three months to stay with my aunt. Let me give you my sister instead—she lives twenty minutes away and works from home.',
        },
        {
          speaker: 'Emma',
          text: 'Your sister is ideal. I will note her relationship and grab her mobile number at the end. Oh, and there is a quick swim declaration we ask every paddler to confirm. Can you swim comfortably in open water?',
        },
        {
          speaker: 'Daniel',
          text: 'Yes, I swam competitively at school. How far do we actually have to be able to swim for club approval?',
        },
        {
          speaker: 'Emma',
          text: 'For offshore sea expeditions you eventually need one hundred metres in a wetsuit, and twenty-five metres is fine for sheltered indoor pool sessions, <breath> but our standard harbour minimum is fifty metres unaided.',
        },
        {
          speaker: 'Daniel',
          text: 'Fifty metres is no problem at all.',
        },
        {
          speaker: 'Emma',
          text: 'Wonderful. Last question for the form: how would you prefer to receive club updates—such as high-wind cancellations or tide changes? Most people take our weekly email bulletin, and a few older members still ask for printed post.',
        },
        {
          speaker: 'Daniel',
          text: 'To be honest, my email inbox gets buried while I am on ward duty, and I am bound to miss a cancellation notice. Could you send everything by text message instead?',
        },
        {
          speaker: 'Emma',
          text: 'Yes, of course—text message alerts are actually fastest when the wind picks up. Let me just take down your mobile number and your sister’s details, and we will see you on the fourteenth.',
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
        'Good morning everyone, and a very warm welcome to the Ashridge Heritage Open-Air Museum. My name is Arthur, and as senior curator I would like to spend a few minutes getting you oriented before you head out to explore our historic cottages and working workshops. ' +
        'First, for anyone who visited us two or three years ago, you will immediately notice a few changes around the entrance area. Over the last winter, our estate team worked hard to make arrival more comfortable in poor weather. Some visitors have asked whether we have already built the larger coach car park we applied for—that planning permit was only approved last month, so work will not start until next spring. We did also look closely at moving the wooden ticket office indoors into the welcome barn, though in the end we decided to leave it outside where queues flow more smoothly, and instead we built a spacious covered picnic shelter right beside the gate so school parties and families have somewhere dry to sit. ' +
        'Now, a quick update on today’s opening times across our working exhibits. Almost every building is running on its usual summer schedule, with one minor exception: the Victorian Printing Press will remain closed until twelve noon. Do not worry—it is not booked out by a private school tour, as our visiting primary school group is only arriving after lunch, and the special linseed ink supplies we were waiting for finally turned up yesterday afternoon. What happened is that one of the heavy cast-iron rollers developed a hairline crack during Friday’s demonstration, so our mechanical technician is busy fitting a replacement roller this morning. By midday it will be thundering away again. ' +
        'Before you wander down toward the stream, I do have one safety reminder regarding the area around the River Mill. Last autumn, our engineers completely rebuilt the stone footbridge downstream, so there are no weight restrictions to worry about, and you may spot our resident flock of geese wandering about, though they generally stay over on the far eastern meadow well clear of visitors. Where you genuinely need to watch your footing, however, is on the narrow wooden steps leading down to the mill race, which get surprisingly slippery after morning dew and water spray. Please use the handrail at all times. ' +
        'Finally, one highlight you will not want to miss is our two o’clock blacksmith demonstration, where our master smith shapes traditional iron hinges using a coal-fired hearth. Because space inside the forge is quite tight, attendance is capped at twenty-five people. You will see a small QR code mounted on the timber post outside the door, though please note that is purely for downloading our audio-history guide and will not reserve you a place. Likewise, there is no charge whatsoever—unlike our hands-on horseshoe workshop at four p.m., which carries a small materials fee payable to the smith. Simply stop by the Information Desk at any time before half past one and ask for a free wooden token to guarantee your spot.',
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
        'Now please take out your folded visitor map of the grounds so I can point out six key places marked with the letters A through H. Notice the compass rose in the top right-hand corner: north is straight ahead as you enter through the Main Gate and Ticket Kiosk at the bottom of your sheet. Behind you to the left is the new Picnic Shelter, and just inside the gate on the right is the Information Desk where you collect those afternoon tokens. Over in the bottom-right corner is the separate Coach Gate and parking bays. ' +
        'Let us trace the main path straight north from the entrance until you step into the central Courtyard Square. From here, our two craft lanes branch out to the west and the east. First, if you are looking for the Blacksmith’s Forge—where that two o’clock demonstration takes place—turn left out of Courtyard Square onto West Craft Walk. Ignore the empty north-west plot at the far end of the lane, letter A, which used to hold the wheelwright’s hut; instead, look immediately to your right as you leave the courtyard. Directly west of the square, facing the Souvenir Barn across the cobbles, sits the Blacksmith’s Forge. ' +
        'Next, let us head back through Courtyard Square and take the opposite turning onto East Orchard Lane. Just as you step out of the square, you will notice a wonderful smell of warm sourdough and woodsmoke. Immediately east of the courtyard, right on the southern side of East Orchard Lane, stands our Timber-Framed Bakery, where loaves are still pulled from a brick oven every hour. ' +
        'To see our oldest piece of working machinery, return to the middle of Courtyard Square and walk straight ahead along North Path. You will soon reach the Stone Bridge arching over the Mill Stream. Cross the bridge, and directly in front of you on the northern bank is the Watermill and Wheel—its great oak paddles turn whenever the sluice gate is raised. ' +
        'Now, from the Watermill, walk back across the Stone Bridge and follow East Orchard Lane all the way toward the eastern side of the museum. Do not follow the lower track down to the south-east corner near the Coach Gate—that building marked G is merely our maintenance tractor shed. Instead, stay on East Orchard Lane as it bends sharply northward into the Apple Orchard. Nestled deep inside the orchard in the far north-east corner is the Cider Press Barn, surrounded by heritage apple trees. ' +
        'Hopefully nobody will need our First Aid and Lost Property post today, though it is always wise to know where it is. If you return toward the main entrance and walk west past the Souvenir Barn along the lower path, you will find it tucked into the quiet south-west corner, directly south of West Craft Walk. ' +
        'Finally, if you want a peaceful ten minutes before heading home, look just north-east of Courtyard Square. Right on the southern bank of the Mill Stream, above East Orchard Lane just before the lane turns up toward the orchard, we have planted our Herb and Apothecary Garden, full of medieval medicinal plants and lavender beds. Enjoy your day at Ashridge!',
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
          text: '|Yeah|, I wrote a paragraph on that. Remember how worried you were at first that the autumn tide tables would trap us under the cliffs at Pebble Cove?',
        },
        {
          speaker: 'Maya',
          text: 'Right, and I also wondered if the new tourist ferry was churning up diesel film along that shoreline.',
        },
        {
          speaker: 'Owen',
          text: 'Well, the harbourmaster told us the boats actually anchor half a mile out, and the low-tide window gave us plenty of time. <breath> What ruined Pebble Cove as a control site was the local council bringing diggers onto the upper beach to reinforce the sea wall—the whole top layer of sand had been bulldozed.',
        },
        {
          speaker: 'Maya',
          text: 'Of course, the council construction work. No wonder our baseline core samples looked completely scrambled. Anyway, once we moved to North Bay, your sediment counts came back pretty fast. Did anything in the tallies catch you off guard?',
        },
        {
          speaker: 'Owen',
          text: 'Definitely. Going in, I assumed our deeper seabed grabs would be noticeably cleaner than the surface sand, and I also expected tiny broken fragments to drop off near the river mouth. In reality, both showed pretty steady background levels. <breath> What genuinely shocked me was the ratio of particle shapes: synthetic plastic fibres outnumbered solid resin pellets three to one across almost every transect.',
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
          text: '|Mhm|. Still, speaking of fibres—didn’t you flag an issue in your lab logbook during vacuum filtering?',
        },
        {
          speaker: 'Maya',
          text: 'Ugh, yes, I have to own up to that in our limitations section. At first I panicked thinking I had heated the zinc chloride salt solution too fast, or forgotten to double-rinse the glass beakers between batches—both of those checked out fine, thankfully. <breath> Then under the microscope I spotted bright cobalt-blue threads in four consecutive filters, and realised I had been leaning over open petri dishes wearing my navy fleece jacket!',
        },
        {
          speaker: 'Owen',
          text: 'Oh no—self-contamination from your own clothes! At least you spotted the colour match before plotting those four samples.',
        },
        {
          speaker: 'Maya',
          text: 'Exactly. Which brings up next month’s follow-up survey. How do we make the data rock solid next time? I know you suggested recruiting five or six first-year undergraduates to double our sample volume, and Dr. Singh mentioned those automated optical scanners in the chemistry department.',
        },
        {
          speaker: 'Owen',
          text: 'Honestly, the scanners are booked solid until January, and extra untrained volunteers might introduce even more background dust. What would actually raise reliability right away is placing open damp blank control dishes beside every workstation and field quadrat to measure airborne fallout.',
        },
        {
          speaker: 'Maya',
          text: 'Yes! Simple blank controls at every station—Dr. Singh will love that, it is cheap and scientifically rigorous.',
        },
        {
          speaker: 'Owen',
          text: 'Speaking of Dr. Singh, I read her margin notes on our draft journal article this morning. I thought she would compliment our opening literature review, since we cited thirty recent papers, or maybe the big statistical comparison table.',
        },
        {
          speaker: 'Maya',
          text: 'Wait—she actually told us to cut the literature review by a third and reformat the statistics table! <breath> What she singled out for real praise was how crisp and readable our site maps were—she said readers could grasp the tidal currents and sampling points in five seconds.',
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
          text: 'Now let us check the final layout for our conference poster before we send it to the print shop on Friday. Let us go section by section so we divide the edits fairly.',
        },
        {
          speaker: 'Owen',
          text: 'Right. Starting right at the top with the Title and Abstract banner. Have we checked the word limit?',
        },
        {
          speaker: 'Maya',
          text: 'The design looks clean, though the summary paragraph is currently sitting at two hundred and ten words. The conference guidelines strictly cap poster abstracts under one hundred and fifty words—and no need to add translated captions, it is an English-only symposium. Let me trim that summary right down.',
        },
        {
          speaker: 'Owen',
          text: 'Good catch. Next down is the Sampling Map panel—the one Dr. Singh liked. Anything left to touch there?',
        },
        {
          speaker: 'Maya',
          text: 'Visually it is spot-on, except when I zoomed into the legend box in the corner, one of the latitude and longitude numbers looked transposed from our handheld tracker. Before we lock the PDF, let us check those exact GPS coordinates in the legend against our field notebook.',
        },
        {
          speaker: 'Owen',
          text: 'Definitely, I do not want someone looking up an inland car park! What about the Particle Frequency graph next to it? I already double-checked all the percentage totals, and they add up to one hundred cleanly.',
        },
        {
          speaker: 'Maya',
          text: '|Yeah|, the percentages are accurate, though the bars look a bit bare on their own. Dr. Singh warned us that reviewers expect to see standard deviation error bars plotted on top of each column to show how spread out the replicate counts were.',
        },
        {
          speaker: 'Owen',
          text: 'Adding error bars to the chart—easy enough, I can export those straight from R. <breath> Moving across to the Lab Magnifications box with the close-up fibre pictures—do they look okay at full A0 poster size?',
        },
        {
          speaker: 'Maya',
          text: 'Honestly, no. Two of the microscope shots came out really pale and washed out, so you can barely tell the plastic filament apart from the filter paper. Let us swap those dim grey images out for the sharper high-contrast shots we took on the second rig.',
        },
        {
          speaker: 'Owen',
          text: 'Agreed, high-contrast images will look much better from across the hall. Finally, the Bibliography strip along the bottom edge—I pasted all twelve citations in last night.',
        },
        {
          speaker: 'Maya',
          text: 'I noticed a snag there too: half of them are formatted in APA and the other half follow the Marine Pollution Bulletin style. We need to go through every entry and make sure the punctuation and italics match the journal’s exact reference format.',
        },
        {
          speaker: 'Owen',
          text: 'Right, standardise the references against the journal guide. Let us knock those five fixes out before lunch and send it to print.',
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
          text: 'Hi there! <breath> My name is Liam—I saw your poster about weekend trail maintenance and cycling workshops, and I would really like to register as a volunteer.',
        },
        {
          speaker: 'Coordinator',
          text: 'Fantastic, we are always glad to welcome new helpers. Let me open up the volunteer registration form. Could you give me your surname, please, Liam?',
        },
        {
          speaker: 'Liam',
          text: 'Sure, it is Bramwell.',
        },
        {
          speaker: 'Coordinator',
          text: 'Bramwell—is that B-R-A-M-W-E-L with one L at the end, or two?',
        },
        {
          speaker: 'Liam',
          text: 'Two Ls—so B-R-A-M-W-E-L-L.',
        },
        {
          speaker: 'Coordinator',
          text: 'Got it, double L. And what is your home postcode so we can match you to your nearest trail hub?',
        },
        {
          speaker: 'Liam',
          text: 'Wait—let me check my hall key tag, I moved rooms last week. The old block was RG2 7LP, <breath> but my current address is RG4 8TP.',
        },
        {
          speaker: 'Coordinator',
          text: 'Let me read that back: R-G-4, 8-T-P?',
        },
        {
          speaker: 'Liam',
          text: '|Yeah|, RG4 8TP—T for tango, P for papa.',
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
          text: 'Lovely, that puts you right near the canal towpath section. Now, when are you hoping to do your regular weekly shift? We run Saturday morning groups, Saturday afternoon rides, and a quieter Sunday afternoon crew.',
        },
        {
          speaker: 'Liam',
          text: 'Saturday morning would be tricky because I play hockey for the college, and Saturday afternoons I usually have a part-time cafe shift. Would Sunday afternoon be possible?',
        },
        {
          speaker: 'Coordinator',
          text: 'Sunday afternoon is actually where we are shortest on volunteers, so that is ideal. Now, there are three roles on that shift: clearing overhanging branches along the path, leading the newcomer map walks, or helping at the mobile workshop with bike repairs.',
        },
        {
          speaker: 'Liam',
          text: 'Oh, definitely bike repairs! I used to spend every weekend fixing punctures and adjusting gears on my dad’s racing bikes.',
        },
        {
          speaker: 'Coordinator',
          text: 'Brilliant—a skilled mechanic is worth their weight in gold. Lastly for this section, we issue every new volunteer with a starter kit containing a high-vis vest, gloves, and multi-tool. There is a refundable deposit on the kit. It used to be twenty-five pounds for the full waterproof set, or twelve pounds just for the vest, <breath> though for the standard starter kit it is currently eighteen pounds, returned whenever you leave the project.',
        },
        {
          speaker: 'Liam',
          text: 'Eighteen pounds is completely fine—I can transfer that or bring cash on Sunday.',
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
          text: 'Now just a few background notes for our coordinator’s log. Have you done any community volunteering before, Liam?',
        },
        {
          speaker: 'Liam',
          text: 'Yes, back home I thought about joining a museum archive, though in the end I spent two summers helping out at a local animal shelter—walking dogs and cleaning out the enclosures.',
        },
        {
          speaker: 'Coordinator',
          text: 'An animal shelter—wonderful, so you do not mind muddy boots! Next, any medical or health notes our trail leaders ought to be aware of? Asthma, pollen sensitivity, anything like that?',
        },
        {
          speaker: 'Liam',
          text: 'Nothing serious, no asthma or hay fever. I do have a mild allergy to bee stings, though—nothing life-threatening, it just swells up a bit if I get caught near the wildflower hedges.',
        },
        {
          speaker: 'Coordinator',
          text: 'Good to note, we keep antihistamine cream in every kit. Speaking of medical kits, do you hold any current safety or training certificates—for instance, in woodland tool handling or basic first aid?',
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
          text: 'Oh, having someone with first aid certification on the Sunday crew is a huge bonus. We also bring packed lunch boxes out to the trail hub at one o’clock. Do you have any dietary requirements?',
        },
        {
          speaker: 'Liam',
          text: 'I eat meat and gluten is fine, <breath> but I am lactose intolerant, so my lunch needs to be dairy-free—no cheese sandwiches or yoghurt.',
        },
        {
          speaker: 'Coordinator',
          text: 'Dairy-free, I will flag that for the caterers. Last question just for our outreach records: how did you first hear about Greenway? Was it on our local radio spot or Instagram?',
        },
        {
          speaker: 'Liam',
          text: 'Neither, actually—I barely use social media during term. I spotted your flyer pinned up on the library noticeboard while I was revising for exams.',
        },
        {
          speaker: 'Coordinator',
          text: 'The library noticeboard! Good to know those paper posters still work. Thank you, Liam—we will see you this Sunday at one-thirty.',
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
        'G’day everybody, and welcome to Rosewood Wildlife Sanctuary! My name’s Callum, and I’m one of the senior rangers here. Before you head through the gates, let me give you a quick rundown of what’s new today and a couple of timetable updates so you don’t miss out. ' +
        'For those of you returning after a year or two away, you might remember our nocturnal house with the possums, which opened three summers ago, and the wetland boardwalk we built the year after that. Both are looking fantastic this morning, though the brand-new highlight we only opened to the public last week is our elevated treetop walkway—it winds twenty metres up through the eucalyptus canopy and gives you a brilliant view of the cockatoos at eye level. ' +
        'Now, grab your timetable leaflets for a quick adjustment to today’s penguin feeding demonstration. Normally our keepers bring out the buckets of fish at eleven-fifteen a.m., and there used to be a second afternoon show at twelve-thirty p.m. over the peak holiday period. Because we’ve got a school excursion bus running slightly late on the highway this morning, we’ve pushed today’s feeding demonstration back half an hour to eleven-forty-five a.m., so you’ll have plenty of time to grab a coffee before wandering down to the pool. ' +
        'Also, when you walk along the eastern kangaroo enclosure, you’ll notice orange tape cordoning off the far corner of the paddock. Don’t worry—it’s not because the heavy rain earlier this week flooded the gravel path; that drained nicely overnight, and although we’re expecting several young joeys next month, they haven’t arrived yet. The simple reason is maintenance: our grounds crew are pulling out an old timber fence line and putting in stronger wire mesh today, so please stick to the western viewing rail. ' +
        'Finally, if anyone in your group struggles with long walks, our electric shuttle loops slowly round the park perimeter every twenty minutes. Unlike the evening spotlight tours, you don’t need to book a seat at reception or sit through a safety video beforehand. All you need to do is swing by the Visitor Kiosk by the main gate and pick up a bright yellow wristband—it’s completely free and lets you hop on and off all day.',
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
        'Now, let’s unfold your sanctuary visitor map so you know where everything sits before you set off. We’re standing right here at the Main Gate at the bottom of the map, with north straight ahead. Just to your left as you step in are the Visitor Kiosk and Bike Racks. ' +
        'Let’s start with our star attraction, the Koala Pavilion. Follow the path straight north from the Main Gate until it splits, then take the right-hand fork heading east toward the Picnic Lawn and River Bend. Just before the path reaches the river, look on the northern edge of the Picnic Lawn—that timber building marked B is the Koala Pavilion. ' +
        'Next, in case anyone needs a plaster or sunscreen, let’s locate the First Aid Hut. Stay near the entrance: walk just behind the Visitor Kiosk, right beside the Bike Racks on the south-western side. You’ll see a small white cabin marked A—that’s First Aid. ' +
        'If you’re feeling hungry after the morning journey, head back to the fork and take the left-hand curve around the western edge of Central Lake. Ignore the shaded rest bench further south-west at C; keep walking north until you’re directly opposite the Wooden Bridge on the lake’s western shore. That lakeside building at E is our Café and Terrace, with lovely views across the water. ' +
        'From the café, carry on north past the top edge of Central Lake—don’t take the little spur to the lookout jetty at G at the lake’s northern tip; instead turn sharp left along the path leading straight into Pine Grove in the north-west corner. Tucked inside the trees at D is our climate-controlled Reptile Dome. ' +
        'When you’re ready to pick up gifts or postcards, remember the Exit Gate is over on the far south-eastern side. Walk past the Picnic Lawn and the Old Barn toward the exit—right next to the Exit Gate, just south of the Old Barn, stands the Souvenir Shop at H. ' +
        'Lastly, to catch the afternoon parrots and kookaburras, walk across the Wooden Bridge in the middle of Central Lake and follow the trail up into North Ridge in the top-right corner of the sanctuary. Right in the middle of North Ridge at F is the walk-through Bird Aviary. Have a wonderful day exploring Rosewood!',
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
          text: 'Hi Ben, glad you could make it before our seminar check-in. Looking back at our rooftop aquaponics trial, it feels amazing that we actually got it built—remember how nervous we both were back in October waiting for estate approval?',
        },
        {
          speaker: 'Ben',
          text: '|Yeah|, honestly I kept checking my inbox every hour. Our tutor had warned us about autumn gusts bending the aluminium frames, and there was that shaded corner with fewer sunlight hours, <breath> though once we picked the south ledge neither of those scared the safety committee. What nearly got us rejected was the sheer weight of four hundred litres of water on an old concrete roof slab.',
        },
        {
          speaker: 'Clara',
          text: 'Right—those strict structural weight limits! Good thing we spaced the tanks right over the main support beams. Once everything was running, though, what surprised you most about keeping the fish tanks?',
        },
        {
          speaker: 'Ben',
          text: 'Well, the brochure claimed trout grow remarkably fast, and that held true, and the submersible pumps were fairly quiet once we put rubber mats underneath. <breath> What genuinely stunned me was evaporation—or lack of it: because the water recirculated constantly beneath the grow beds, I barely had to top up the tanks at all.',
        },
        {
          speaker: 'Clara',
          text: 'True, water loss was minimal. Week three gave us a scare with the lettuce crops, though—remember how all the young leaves started turning pale yellow?',
        },
        {
          speaker: 'Ben',
          text: 'At first I blamed the cold frost overnight, or figured we had packed the seedlings too tightly in the foam trays. Neither explained why the older bottom leaves stayed green while new shoots yellowed. Once we ran the chemical test strips, it turned out the fish waste simply wasn’t supplying enough soluble iron—classic iron deficiency.',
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
          speaker: 'Clara',
          text: 'Once we added the chelated iron supplement, they bounced back in four days. Now, what about our consumer taste survey? Looking back, I think we both agree there was one glaring flaw.',
        },
        {
          speaker: 'Ben',
          text: '|Mhm|, definitely. People sometimes complain about sample size, yet we collected over ninety forms, and nobody seemed confused by the one-to-five rating scales. Where we slipped up was standing exclusively outside the university cafeteria—only polling people queuing for cheap cafeteria lunches totally skewed the demographics.',
        },
        {
          speaker: 'Clara',
          text: 'Agreed, we completely missed local residents and market shoppers. Still, we need to prepare our final twelve-minute presentation slides tonight, and right now we have far too much material. What should we cut?',
        },
        {
          speaker: 'Ben',
          text: 'Our supervisor really wants to see the supplier cost breakdown so the faculty knows if the rig is affordable, and our quick comparison with commercial European rooftop farms sets great context. What dragged on endlessly during rehearsal was walking slide-by-slide through the timeline of weekly water measurements.',
        },
        {
          speaker: 'Clara',
          text: 'You are right, nobody needs twelve weeks of nitrate readings read aloud. Let us drop that weekly timeline from the talk and leave it in the written appendix.',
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
          text: 'Okay, before we wrap up, let us make sure we agree on the action plan for the five remaining components of the project so nothing falls through the cracks.',
        },
        {
          speaker: 'Clara',
          text: 'First on the list is the water filtration unit. That cheap plastic pump has been clogging every fourth day with fish sludge—we cannot leave it as it is.',
        },
        {
          speaker: 'Ben',
          text: 'Definitely not, and lowering the fish food rations would starve the plants of nitrogen anyway. Let us order a heavier-duty stainless pump model and swap it out before the next cohort takes over.',
        },
        {
          speaker: 'Clara',
          text: 'Swap out the current pump, yes. What about the structural load report for the estate office?',
        },
        {
          speaker: 'Ben',
          text: 'I tried calculating the wet gravel density myself, though I am no structural specialist. Before anyone signs off on expansion, we ought to walk over and get a proper sign-off from the civil engineering department.',
        },
        {
          speaker: 'Clara',
          text: 'Smart—consult the engineers. Next up, our harvest quality check on the basil and butterhead lettuce. Rather than stretching the trial out another month—we do not have lab access after finals anyway—how do we verify flavour and shelf-life?',
        },
        {
          speaker: 'Ben',
          text: 'Remember Maya’s brother knows two head cooks at town-centre bistros? Why not drop off sample crates and ask local chefs for blind tasting notes?',
        },
        {
          speaker: 'Clara',
          text: 'Getting real feedback from local chefs is way more credible than student guesses! Now, for our written dissertation, Dr. Patel underlined the whole methods chapter in red.',
        },
        {
          speaker: 'Ben',
          text: '|Yeah|, she said our procedure notes read like a diary instead of repeatable science. I will spend tomorrow evening completely redrafting the methodology section in proper academic prose.',
        },
        {
          speaker: 'Clara',
          text: 'Brilliant, and I will tackle the PowerPoint slides. Instead of dense bullet lists, I am going to pull crisp, high-resolution sensor graphs straight from the data logger so the audience can see pH and dissolved oxygen trends instantly.',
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
