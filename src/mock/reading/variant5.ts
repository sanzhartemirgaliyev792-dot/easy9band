import type { Option, ReadingVariant } from './types.js';

const TFNG: Option[] = ['TRUE', 'FALSE', 'NOT GIVEN'].map((v) => ({ value: v, label: v }));
const YNNG: Option[] = ['YES', 'NO', 'NOT GIVEN'].map((v) => ({ value: v, label: v }));
const letters = (from: string, to: string): Option[] => {
  const out: Option[] = [];
  for (let c = from.charCodeAt(0); c <= to.charCodeAt(0); c++) {
    const l = String.fromCharCode(c);
    out.push({ value: l, label: l });
  }
  return out;
};
const abcd = (a: string, b: string, c: string, d: string): Option[] => [
  { value: 'A', label: a },
  { value: 'B', label: b },
  { value: 'C', label: c },
  { value: 'D', label: d },
];

export const READING_VARIANT_5: ReadingVariant = {
  id: 'v5',
  title: 'Academic Reading — Variant 5',
  durationMinutes: 60,
  parts: [
    /* ===================== PART 1 ===================== */
    {
      passage: {
        title: 'The Antikythera Mechanism: Decoding an Ancient Greek Astronomical Computer',
        paragraphs: [
          {
            text: `In the spring of 1900, a crew of Greek sponge divers sailing from the island of Symi took shelter from a sudden Mediterranean gale near the rocky, sparsely inhabited islet of Antikythera. When the storm subsided, veteran diver Elias Stadiatis descended roughly forty-five metres in a heavy brass-helmeted suit to check the seabed for sponges and returned to the deck badly shaken, reporting a ghostly heap of marble horses and human limbs strewn across the sand. Within months, Greek authorities mounted a perilous salvage operation—working at extreme depths where one diver died and two were paralyzed—to recover amphorae, bronze statues, glassware, and luxury furnishings from a massive first-century BCE Roman merchant shipwreck. Strong currents, numbing cold, and the primitive diving apparatus of the era limited each descent to mere minutes, yet the crew’s persistence yielded one of the richest assemblages of Hellenistic art ever retrieved from the Mediterranean seabed.`,
          },
          {
            text: `Among the salvaged treasures lay an unassuming green lump of corroded bronze and calcified marine sediment that drew little attention until May 1902, when archaeologist Valerios Stais noticed a finely cut toothed gearwheel protruding from a split fragment. Classicists initially struggled to believe Hellenistic workshops had produced precision gearing of such mathematical complexity, because comparable geared astronomical clocks did not reappear in Europe until the fourteenth century. Over decades of handling and storage, the surviving artefact fractured into eighty-two pieces representing barely one-third of the original shoebox-sized wooden-cased instrument. Paradoxically, two millennia of immersion beneath thick calcareous concretions had both obscured its intricate interior and shielded the remaining bronze plates from complete dissolution.`,
          },
          {
            text: `Little real progress on its internal workings occurred until the 1950s and 1970s, when physicist and science historian Derek de Solla Price teamed up with Greek radiographer Charalampos Karakalos to pass gamma rays and X-rays through the fused bronze plates. Price recognized thirty interlocking gears arranged across multiple closely spaced planes and realized the mechanism functioned as a hand-cranked analog astronomical computer—reconstructing celestial positions rather than merely telling daily hours. Yet traditional two-dimensional radiographs superimposed overlapping wheels onto a single flat sheet, leaving crucial tooth counts and rear dials partly speculative.`,
          },
          {
            text: `That stalemate ended in 2005, when an international Anglo-Greek team including mathematician Tony Freeth and astrophysicist Mike Edmunds brought an eight-ton micro-focus X-ray computed tomography scanner directly to the National Archaeological Museum in Athens alongside high-resolution polynomial texture mapping. Scanning through dense corrosion without touching the fragile bronze, researchers reconstructed thirty surviving gearwheels in sharp three-dimensional detail and tripled the number of readable Greek inscriptions engraved inside the casing.`,
          },
          {
            text: `The decoded inscriptions revealed a remarkable front-and-back cosmic display. Turning a side crank drove a central bronze gear representing the calendar year, spinning pointers across the front zodiac dial to indicate the positions of the Sun, the Moon, and visible planets—together with a rotating half-black, half-silver sphere displaying lunar phases. Meanwhile, the back plate housed two spiral dials resembling coiled grooves: an upper nineteen-year Metonic calendar aligning lunar months with solar years, and a lower 223-month Saros dial predicting the exact timing, colour, and direction of solar and lunar eclipses. By turning the crank forward or backward, an operator could step seamlessly through past and future dates, watching multiple pointers glide in unison across finely engraved bronze scales like a portable mechanical almanac.`,
          },
          {
            text: `Even more astonishing was a tiny mechanical solution tucked behind the Moon pointer. Ancient Greek astronomers, notably Hipparchus in the second century BCE, knew that the Moon does not travel around Earth at constant speed because its orbit is elliptical—accelerating near perigee and slowing near apogee. Freeth’s CT scans showed that the Antikythera builders reproduced this irregular motion mechanically using an epicyclic pin-and-slot drive: two slightly off-centre gears coupled by a sliding pin that smoothly varied rotational speed over each lunar month.`,
          },
          {
            text: `Small subsidiary dials even tracked the four-year Olympiad cycle governing Panhellenic athletic festivals—including Olympia, Delphi, Isthmia, and Nemea—linking cosmic mathematics directly to civic timekeeping. Radiocarbon limits on shipwreck pottery and paleographic letter forms date the device’s manufacture to roughly the second or first century BCE, with regional month names pointing toward Corinthian colonies such as Syracuse, home of the mathematician Archimedes, or Rhodes, where astronomer Hipparchus worked.`,
          },
          {
            text: `Why no other surviving instrument matches its sophistication remains partly an accident of preservation: bronze from damaged devices was routinely melted down and reused for weapons, coinage, or statues, whereas only a sunken cargo sealed beneath Aegean mud escaped recycling. Today, the Antikythera Mechanism forces historians to revise linear narratives of technological progress, demonstrating that Hellenistic engineers possessed theoretical astronomy and precision metallurgy centuries ahead of what written records alone ever preserved. Working modern replicas constructed directly from the tomography blueprints confirm that its hand-cut triangular gear teeth meshed smoothly enough to sustain reliable astronomical forecasts across multi-year cycles.`,
          },
        ],
      },
      groups: [
        {
          title: 'Questions 1–6',
          instruction: `Do the following statements agree with the information given in Reading Passage 1? Choose TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, NOT GIVEN if there is no information on this.`,
          input: 'tfng',
          options: TFNG,
          questions: [
            { n: 1, text: 'The sponge divers originally anchored near Antikythera because they were searching for an ancient shipwreck.', answer: ['FALSE'] },
            { n: 2, text: 'Valerios Stais was the first researcher to spot a gearwheel embedded in the corroded bronze lump.', answer: ['TRUE'] },
            { n: 3, text: 'Two-dimensional X-rays in the 1970s clearly separated every overlapping gear wheel without ambiguity.', answer: ['FALSE'] },
            { n: 4, text: 'The 2005 scanning team transported the mechanism from Athens to London for tomography tests.', answer: ['FALSE'] },
            { n: 5, text: 'Inscriptions on the mechanism include specific references to regional athletic games.', answer: ['TRUE'] },
            { n: 6, text: 'Archaeologists have proven conclusively that Archimedes personally crafted the Antikythera Mechanism.', answer: ['NOT GIVEN'] },
          ],
        },
        {
          title: 'Questions 7–13',
          instruction: `Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 7, text: 'Depth & survival: found at around ________ metres deep; surviving fragments represent one-third of the device.', answer: ['forty-five', '45'] },
            { n: 8, text: 'Scanning breakthrough: 3D X-ray tomography revealed thirty gearwheels and tripled readable ________.', answer: ['Greek inscriptions', 'inscriptions'] },
            { n: 9, text: 'Front dial feature: lunar phases were shown via a half-black, half-silver ________.', answer: ['sphere'] },
            { n: 10, text: 'Rear eclipse dial: a coiled 223-month ________ dial predicted upcoming solar and lunar eclipses.', answer: ['Saros'] },
            { n: 11, text: 'Lunar speed irregularity: modeled using an off-centre ________ drive linking two gears.', answer: ['pin-and-slot', 'pin and slot'] },
            { n: 12, text: 'Possible origin clues: month names resemble calendars used in ________ colonies like Syracuse.', answer: ['Corinthian'] },
            { n: 13, text: 'Rarity explanation: damaged bronze devices on land were typically ________ for tools, coins, or statues.', answer: ['melted down'] },
          ],
        },
      ],
    },

    /* ===================== PART 2 ===================== */
    {
      passage: {
        title: 'Listening to the Ocean: How Anthropogenic Noise Disrupts Marine Life',
        paragraphs: [
          {
            label: 'A',
            text: `Beneath the ocean surface, sunlight penetrates barely two hundred metres into clear tropical water—and far less in coastal estuaries—before fading into perpetual twilight and total darkness, rendering vision almost useless across vast marine expanses. Over tens of millions of years, marine organisms adapted to that dim realm by evolving an extraordinary reliance on sound. Acoustic waves travel roughly 1,500 metres per second in seawater—more than four times faster than in air—and low-frequency vibrations can propagate across entire ocean basins through deep sound channels with minimal energy loss, turning the sea into an interconnected acoustic landscape. Subtle vertical gradients in temperature, salinity, and hydrostatic pressure bend sound rays into these deep horizontal waveguides, allowing acoustic cues to convey information about storms, underwater topography, and distant biological activity far beyond the reach of light.`,
          },
          {
            label: 'B',
            text: `Over the past half-century, however, human industrialization has dramatically reshaped the ocean’s sonic environment. Global commercial shipping tonnage and average vessel speeds have multiplied severalfold since the 1960s, and giant container ships, crude tankers, and bulk carriers generate continuous low-frequency rumble through propeller cavitation—the formation and violent implosion of millions of microscopic vacuum bubbles around spinning blades. Acoustic ecologist Christopher Clark has described the resulting background din along major maritime corridors as "acoustic smog," noting that ambient low-frequency ocean noise roughly doubled every decade in parts of the North Pacific during the late twentieth century. Across the North Atlantic, Mediterranean, and Indian Ocean alike, the steady expansion of year-round transoceanic trade and larger hull displacements has transformed formerly tranquil offshore waters into corridors of near-constant mechanical hum.`,
          },
          {
            label: 'C',
            text: `That same low-frequency band overlaps directly with the vocalizations of great baleen whales such as blue, fin, humpback, and North Atlantic right whales. Using resonant calls pitched between 10 and 200 hertz, whales coordinate seasonal migrations, locate dense krill aggregations, and find breeding partners separated by tens of kilometres of open sea. When continuous vessel noise raises background decibels in the exact same bandwidth, it creates "acoustic masking"—shrinking a whale’s effective communication range by up to 80 percent in busy shipping lanes, effectively isolating animals that navigate, forage, and socialize by ear. Because baleen whales disperse widely across pelagic feeding and breeding grounds, dependable long-range vocal contact is vital for maintaining social cohesion and guiding seasonal group movements across featureless open water.`,
          },
          {
            label: 'D',
            text: `Long-term acoustic monitoring reveals that whales actively adjust their voices in response to passing traffic, though at real physiological cost. Marine bioacoustician Susan Parks compared archival recordings of critically endangered North Atlantic right whales from the 1950s with contemporary acoustic tracks collected in the Bay of Fundy and Massachusetts Bay. She found that individuals now produce contact calls at significantly higher minimum frequencies and greater vocal amplitude whenever vessels pass nearby—analogous to shouting across a clattering restaurant—a compensatory effort that burns extra metabolic energy and still leaves mothers and calves dangerously vulnerable to separation and ship strikes.`,
          },
          {
            label: 'E',
            text: `Commercial vessels are not the sole disturbance. Offshore oil and gas surveys deploy arrays of pneumatic seismic airguns that fire explosive low-frequency pressure pulses every ten seconds around the clock for weeks, penetrating kilometres beneath the seafloor. Coastal pile-driving for bridge pilings and offshore wind-turbine foundations sends sharp percussive shock waves through water columns, capable of damaging delicate sensory hair cells in fish swim bladders or frightening harbour porpoises away from vital nursing grounds for days. Because major marine construction and offshore energy surveys frequently overlap with seasonal spawning and migration windows, sustained exposure to impulsive industrial sounds can disrupt feeding routines and elevate stress hormones across entire coastal communities.`,
          },
          {
            label: 'F',
            text: `Crucially, ocean noise affects far smaller creatures than charismatic whales. Marine biologist Stephen Simpson demonstrated that tiny reef-fish larvae and juvenile crustaceans drift out in the open pelagic ocean for weeks before swimming back to settle on coral reefs. How do millimetre-long larvae locate a home reef against currents? Simpson’s hydrophone experiments revealed they home in on the distinctive chorus of crackling snapping shrimp and fish grunts radiating from healthy reefs. When motorboat engine noise masks those natural cues, disoriented larvae swim past suitable habitat or settle on degraded rubble instead. Healthy coral ecosystems generate a remarkably layered biological soundscape—combining the rhythmic pops of crustaceans, the low choruses of territorial damselfish, and the scraping of parrotfish grazing on algae—that normally serves as an acoustic beacon across kilometres of open sea.`,
          },
          {
            label: 'G',
            text: `Encouragingly, unlike persistent chemical pollutants or microplastics that linger for centuries, acoustic pollution vanishes almost instantly once the source quiets. Naval architects have begun retrofitting commercial hulls with streamlined propellers that minimize cavitation, while simply slowing container fleets by ten percent cuts underwater radiated noise substantially and trims fuel burn at the same time. Paired with seasonal speed restrictions near whale calving corridors and bubble curtains around coastal pile-driving rigs, quiet engineering offers rare, immediate relief for stressed marine ecosystems.`,
          },
        ],
      },
      groups: [
        {
          title: 'Questions 14–19',
          instruction: `Reading Passage 2 has seven paragraphs, A–G. Which paragraph contains the following information? Choose the correct letter, A–G.`,
          input: 'letter',
          options: letters('A', 'G'),
          questions: [
            { n: 14, text: 'An explanation of why visual orientation works poorly across most of the ocean.', answer: ['A'] },
            { n: 15, text: 'Evidence showing how young reef organisms use biological sounds to locate settlement sites.', answer: ['F'] },
            { n: 16, text: 'Historical voice comparisons demonstrating that whales alter both pitch and loudness around ships.', answer: ['D'] },
            { n: 17, text: 'Why reducing underwater noise differs from cleaning up long-lived chemical waste.', answer: ['G'] },
            { n: 18, text: 'The physical mechanism by which spinning ship propellers generate continuous underwater rumble.', answer: ['B'] },
            { n: 19, text: 'Repeated underwater blasts used to map rock layers beneath the seabed.', answer: ['E'] },
          ],
        },
        {
          title: 'Questions 20–22',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            20: abcd(
              'It damages whale ear bones permanently during their first migration.',
              'It shrinks the distance across which whales can hear each other’s calls.',
              'It forces whales to switch entirely to ultrasonic clicks above 20,000 hertz.',
              'It increases water temperature along busy shipping lanes.',
            ),
            21: abcd(
              'They rely solely on moonlight and ocean currents to find coral.',
              'Boat noise can drown out reef sounds and prevent them from finding healthy habitat.',
              'Snapping shrimp deliberately silence their clicks whenever larvae approach.',
              'Larvae swim faster toward motorboat engines than toward natural reef sounds.',
            ),
            22: abcd(
              'Slowing container ships raises fuel consumption while slightly lowering noise.',
              'Redesigned propellers and modest speed reductions lower noise immediately.',
              'Bubble curtains are effective only for deep-ocean seismic airgun arrays.',
              'Underwater acoustic smog takes decades to fade after ships stop running.',
            ),
          },
          questions: [
            { n: 20, text: 'According to Paragraph C, what is the main effect of "acoustic masking" on baleen whales?', answer: ['B'] },
            { n: 21, text: 'What did Stephen Simpson’s experiments reveal in Paragraph F?', answer: ['B'] },
            { n: 22, text: 'What practical solutions are highlighted in Paragraph G?', answer: ['B'] },
          ],
        },
        {
          title: 'Questions 23–26',
          instruction: `Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 23, text: 'Acoustic waves move more than ________ faster in seawater than through air, allowing signals to cross basins.', answer: ['four times', '4 times'] },
            { n: 24, text: 'Christopher Clark coined the term ________ to describe rising low-frequency background noise along shipping routes.', answer: ['acoustic smog'] },
            { n: 25, text: 'Sharp impulses from coastal ________ for wind turbines can injure fish sensory hair cells.', answer: ['pile-driving', 'pile driving'] },
            { n: 26, text: 'Installing ________ around coastal construction rigs helps dampen percussive underwater shock waves.', answer: ['bubble curtains'] },
          ],
        },
      ],
    },

    /* ===================== PART 3 ===================== */
    {
      passage: {
        title: 'The Economics of Trust: Reputation Systems and Informal Trade',
        intro: 'Economic historians and game theorists examine how strangers cooperate without formal courts—and why modern digital ratings struggle.',
        paragraphs: [
          {
            label: 'A',
            text: `Long-distance commerce has always confronted a perennial commitment dilemma: a merchant who ships silk, spices, indigo, or silver across borders to an overseas agent risks never seeing either goods or payment again once the cargo leaves port. Conventional institutional economics once assumed that impersonal trade among non-relatives could flourish only after sovereign states built impartial courts, centralized contract registries, and cross-border policing. Yet historical merchant archives and empirical field studies of rural commons reveal that sophisticated economic cooperation frequently thrives even where formal legal enforcement is slow, fragmentary, or absent altogether. Whenever a substantial delay separates the dispatch of valuable merchandise from final settlement, trading communities have historically had to devise durable social and institutional safeguards long before modern commercial law took shape.`,
          },
          {
            label: 'B',
            text: `One celebrated historical case was reconstructed by economic historian Avner Greif using eleventh-century business letters preserved in a sealed storeroom of Cairo’s Ben Ezra Synagogue—known to scholars as the Cairo Geniza. Jewish merchants originating from North Africa, whom Greif termed the Maghribi traders, conducted lucrative Mediterranean commerce across Sicily, Egypt, Tunisia, and the Levant using autonomous overseas agents rather than permanent salaried branch offices. Because courts scattered across rival medieval jurisdictions could rarely compel a distant agent to return embezzled profits, commercial honesty had to be entirely self-enforcing. Preserved in Cairo’s arid climate, the Geniza archive—comprising thousands of business letters, shipping invoices, partnership contracts, and market price lists—offered economic historians an unusually granular record of how everyday Mediterranean trade was organised.`,
          },
          {
            label: 'C',
            text: `Greif demonstrated through game-theoretic analysis that the Maghribis solved this commitment problem via a "multilateral reputation coalition." Every trader circulated detailed correspondence reporting precisely how agents handled consignments, auction pricing, currency exchange, and accounts. Under an unwritten collective rule, any agent caught cheating a single coalition member faced immediate, permanent ostracism by every merchant across the entire network—and no coalition merchant dared hire a blacklisted agent for fear of forfeiting mutual commercial insurance himself. Because the lifetime value of honest agency fees far exceeded any one-time theft, betrayal became economically irrational. Those same commercial letters simultaneously circulated practical intelligence on port tariffs, harvest yields, and currency movements, weaving reputation monitoring seamlessly into the routine flow of business information across Mediterranean harbours.`,
          },
          {
            label: 'D',
            text: `Nobel laureate Elinor Ostrom documented an analogous logic in her comparative global studies of shared coastal fisheries, mountain irrigation canals, and alpine pastures—resources mid-century economists once predicted would inevitably collapse in a "tragedy of the commons." Ostrom demonstrated that durable self-governing communities avoided resource depletion without wholesale privatization or central state control by combining clear group boundaries, locally tailored appropriation rules, graduated sanctions—starting with mild social shaming before escalating to heavy fines or exclusion—and transparent peer monitoring where cheaters could not hide behind anonymity. From centuries-old Spanish irrigation tribunals to Japanese mountain villages, such communities adapted withdrawal schedules to seasonal conditions and settled local disputes through accessible forums rather than distant bureaucracies.`,
          },
          {
            label: 'E',
            text: `In environments where reputational networks are thin or actively hazardous, sociologists such as Diego Gambetta point to another mechanism: costly signalling. Because cheap promises can be mimicked easily by opportunists, trustworthy partners convey reliability through actions that would be prohibitively expensive for a fraudster to fake—posting forfeitable collateral, investing years in specialized apprenticeships, or staking irreplaceable family honour. Trustworthiness thus becomes legible not from warm sentiment, but from incentive structures that make dishonesty unprofitable. In high-stakes exchanges, verifiable upfront commitments act as a self-selecting filter: partners intending to honour long-term agreements can expect to recoup their initial outlay over time, whereas short-term opportunists find the entry cost prohibitive.`,
          },
          {
            label: 'F',
            text: `Modern e-commerce platforms and gig-economy marketplaces attempted to automate these ancient reputation mechanisms at global scale through five-star user ratings. On paper, public review scores recreate the Maghribi letter network instantaneously across millions of strangers. In practice, empirical economists studying digital marketplaces have uncovered severe distortions. Fear of retaliatory negative reviews, social discomfort, and algorithmic penalties against sellers below 4.8 stars have compressed ratings heavily toward the top—a phenomenon called "grade inflation"—leaving consumers unable to distinguish genuinely reliable providers from mediocre ones. When the vast majority of listings cluster within a fraction of a point of one another, buyers are left to sift through lengthy written anecdotes or fall back on familiar brand names rather than trusting headline scores alone.`,
          },
          {
            label: 'G',
            text: `Worse still, anonymous accounts erode the accountability that made historical coalitions work. Whereas a Maghribi merchant verified gossip through long-standing personal correspondents whose own credibility was at stake, online platforms struggle against purchased fake reviews, coordinated smear campaigns, and disposable profiles discarded after a single scam. Informal trust, researchers conclude, never scaled automatically with raw information volume; it depends on persistent identities, shared consequences, and credible penalties when promises are broken.`,
          },
        ],
      },
      groups: [
        {
          title: 'Questions 27–31',
          instruction: `Do the following statements agree with the claims of the writer in Reading Passage 3? Choose YES if the statement agrees with the claims of the writer, NO if the statement contradicts the claims of the writer, NOT GIVEN if it is impossible to say what the writer thinks about this.`,
          input: 'tfng',
          options: YNNG,
          questions: [
            { n: 27, text: 'Historical evidence shows that trade between non-relatives always collapsed whenever state courts were absent.', answer: ['NO'] },
            { n: 28, text: 'Eleventh-century Maghribi merchants relied heavily on permanent overseas branch offices staffed exclusively by siblings.', answer: ['NO'] },
            { n: 29, text: 'Elinor Ostrom found that shared natural resources could be sustained without selling them into private ownership.', answer: ['YES'] },
            { n: 30, text: 'Five-star online review systems have successfully eliminated all forms of opportunistic fraud in modern marketplaces.', answer: ['NO'] },
            { n: 31, text: 'Medieval Maghribi merchants charged higher commission rates than European merchant guilds of the same century.', answer: ['NOT GIVEN'] },
          ],
        },
        {
          title: 'Questions 32–36',
          instruction: `Complete each sentence with the correct ending, A–G, from the box below.`,
          box: [
            'A  makes most online seller scores cluster near the top of the scale.',
            'B  guarantees total anonymity for first-time buyers and sellers.',
            'C  deterred agents from cheating any single member of the network.',
            'D  allows unreliable actors to create fresh profiles after misconduct.',
            'E  prevents dishonest imitators from easily faking commitment.',
            'F  replaces graduated community penalties with immediate imprisonment.',
            'G  keeps shared irrigation systems and fisheries viable over generations.',
          ],
          input: 'letter',
          options: letters('A', 'G'),
          questions: [
            { n: 32, text: 'Collective ostracism across the Maghribi coalition', answer: ['C'] },
            { n: 33, text: 'Combining transparent monitoring with graduated local sanctions', answer: ['G'] },
            { n: 34, text: 'In Diego Gambetta’s analysis, sending a costly signal', answer: ['E'] },
            { n: 35, text: 'Fear of retaliatory feedback and strict platform thresholds', answer: ['A'] },
            { n: 36, text: 'Weak identity verification on digital marketplaces', answer: ['D'] },
          ],
        },
        {
          title: 'Questions 37–40',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            37: abcd(
              'Judges travelled continuously between Sicily and Egypt to settle agent disputes.',
              'Long-term honest earnings outweighed what an agent could steal in a single transaction.',
              'Agents deposited gold bars with local rulers before sailing.',
              'Cairo Geniza letters functioned as legally binding state warrants.',
            ),
            38: abcd(
              'Central government inspectors set strict daily quotas for every village.',
              'Graduated sanctions began lightly before escalating to harsher fines.',
              'Fishermen operated anonymously so rivals could not observe their catch.',
              'Privatizing common pastures was essential before rules could work.',
            ),
            39: abcd(
              'Genuine five-star reviews take too long for busy consumers to type.',
              'Top-heavy scoring masks real quality differences among service providers.',
              'Platform algorithms delete negative comments posted by verified buyers.',
              'Most digital consumers refuse to read written feedback before buying.',
            ),
            40: abcd(
              'Large volumes of online data automatically produce stronger cooperation than small networks.',
              'Modern platforms succeed best when user accounts are easy to delete and recreate.',
              'Durable trust relies on persistent identity and real accountability rather than sheer data volume.',
              'Informal reputation systems only ever functioned in medieval Mediterranean ports.',
            ),
          },
          questions: [
            { n: 37, text: 'Why was cheating irrational for Maghribi agents according to Paragraph C?', answer: ['B'] },
            { n: 38, text: 'Which feature characterized successful self-governing commons in Ostrom’s research (Paragraph D)?', answer: ['B'] },
            { n: 39, text: 'What problem does "grade inflation" cause on rating platforms in Paragraph F?', answer: ['B'] },
            { n: 40, text: 'What overarching conclusion does Paragraph G draw about trust?', answer: ['C'] },
          ],
        },
      ],
    },
  ],
};

export const VARIANT_5 = READING_VARIANT_5;
