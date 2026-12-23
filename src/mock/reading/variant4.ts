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

export const READING_VARIANT_4: ReadingVariant = {
  id: 'v4',
  title: 'Academic Reading — Variant 4',
  durationMinutes: 60,
  parts: [
    /* ===================== PART 1 ===================== */
    {
      passage: {
        title: 'Ice from the Tropics: Frederic Tudor and the Nineteenth-Century Ice Trade',
        paragraphs: [
          {
            text: `In the winter of 1806, Boston newspapers ridiculed a twenty-two-year-old merchant named Frederic Tudor for attempting what seemed an obvious folly: loading a wooden brig, the Favorite, with 130 tons of frozen pond water destined for the Caribbean island of Martinique. At a time when mechanical refrigeration lay decades in the future and ice was seen mainly as a winter nuisance that burst water pipes and blocked harbours, most observers assumed a cargo of New England ice would dissolve into bilge water long before crossing the Gulf Stream. Yet Tudor arrived in Saint-Pierre with most of his shipment intact, losing money chiefly because Martinique lacked insulated icehouses to store the blocks once unloaded onto sun-baked wharves. Even seasoned shipowners in New England struggled to imagine how a perishable winter by-product could ever compete with established cargoes such as timber, salted cod, or textiles, and several vessel captains initially refused to sign on for fear that thawing water would destabilise their ships in heavy Atlantic swells.`,
          },
          {
            text: `Undeterred by early debts and brief imprisonment by creditors in Boston, Tudor spent nearly two decades transforming seasonal pond ice into a dependable international commodity. Prior to his venture, wealthy estates occasionally packed river ice into underground brick pits padded with straw or hay, which trapped warm air poorly, absorbed moisture, and stained blocks with damp rot. Searching for lighter, drier insulation that lay practically free beside New England sawmills, Tudor experimented with pine sawdust. Packed tightly around stacked ice blocks inside double-walled wooden holds and thick-walled warehouses, dry sawdust slowed melting dramatically, cutting losses on tropical voyages from over half to under ten percent.`,
          },
          {
            text: `Harvesting uniform blocks cheaply proved equally vital. In 1825, Tudor’s energetic foreman and contractor Nathaniel Wyeth invented a horse-drawn ice plough—a heavy iron frame fitted with serrated parallel blades that scored frozen lakes such as Fresh Pond near Cambridge into crisp, even grids. Instead of chopping jagged slabs slowly by hand with iron axes, winter crews could saw and float thousands of identical rectangular cakes down wooden chutes into lakeside icehouses in days. Uniform dimensions meant blocks stacked flush without gaps, eliminating warm air pockets inside ship hulls and allowing rapid stevedoring. Each January and February, this mechanised harvest briefly became one of New England’s largest rural employers, drawing thousands of farmers and off-season labourers onto the frozen ponds during months when local fields lay dormant under snow.`,
          },
          {
            text: `Tudor’s logistics reshaped both sea routes and consumer tastes. Sailing ships heading south from Boston to collect cotton, sugar, or spices had previously carried heavy stone ballast on outbound voyages; Tudor offered merchants a clean, paying cargo that doubled as ballast. To create demand where people had never tasted chilled drinks, he gave away free ice to bartenders in Havana and Charleston, wagering correctly that patrons accustomed to iced beverages would refuse warm ones afterward. He also distributed portable home iceboxes lined with zinc and cork, turning seasonal luxury into an urban necessity.`,
          },
          {
            text: `In 1833, Tudor launched his boldest gamble yet: shipping 180 tons of Fresh Pond ice sixteen thousand miles around the Cape of Good Hope aboard the Tuscany to Calcutta, India. Packed in pine sawdust and felt, roughly two-thirds of the cargo survived four months at sea, dazzling British colonial residents who subscribed immediately to build a dedicated stone icehouse along the Hooghly River. Within a decade, New England ice reached Bombay, Madras, Canton, Rio de Janeiro, and even London, where Wenham Lake ice was marketed as a crystal-pure health tonic.`,
          },
          {
            text: `Before refrigeration, natural ice quietly revolutionized nineteenth-century agriculture and medicine as well as hospitality. Ice-cooled railway cars carried fresh Midwest beef, California fruit, and Atlantic fish across continents without spoilage, reshaping rural diets and meatpacking cities like Chicago. Hospitals packed ice around feverish patients and surgical supplies, while brewing companies discovered they could ferment pale lager year-round instead of halting production every summer.`,
          },
          {
            text: `At its peak in the 1870s, Massachusetts alone exported hundreds of thousands of tons of harvested pond and river ice annually, earning Tudor the nickname the "Ice King" and a vast fortune before his death in 1864. Yet the industry’s very success created pressures that undermined it: industrial sewage and coal soot fouled urban ponds near Boston, forcing harvesters farther north into Maine while stoking public anxieties over contaminated meltwater.`,
          },
          {
            text: `Meanwhile, engineers including Ferdinand Carré and Carl von Linde refined vapor-compression machines powered by ammonia and steam engines that could freeze water indoors on demand beside southern ports and breweries. Although natural ice held on in rural towns until the 1920s, reliable mechanical ice plants rendered transoceanic shipments obsolete, ending an extraordinary era in which frozen New England ponds cooled drinks halfway across the globe.`,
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
            { n: 1, text: 'Most of Tudor’s 1806 ice cargo melted completely before the Favorite reached Martinique.', answer: ['FALSE'] },
            { n: 2, text: 'Pine sawdust proved cheaper and more effective at preserving ice than straw or hay.', answer: ['TRUE'] },
            { n: 3, text: 'Nathaniel Wyeth’s ice plough allowed workers to cut ice into uniform rectangular blocks faster than chopping with axes.', answer: ['TRUE'] },
            { n: 4, text: 'Tudor charged bartenders in Havana double the normal price for his initial ice deliveries.', answer: ['FALSE'] },
            { n: 5, text: 'London physicians conducted clinical experiments proving Wenham Lake ice cured tropical fevers.', answer: ['NOT GIVEN'] },
            { n: 6, text: 'Pollution of ponds near Boston forced ice harvesters to move operations north into Maine.', answer: ['TRUE'] },
          ],
        },
        {
          title: 'Questions 7–13',
          instruction: `Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 7, text: 'Early setback: Tudor lost money in Martinique mainly because the island had no ________ to store the unloaded ice.', answer: ['insulated icehouses', 'icehouses'] },
            { n: 8, text: 'Improved insulation: packing blocks in sawdust lowered losses on warm voyages to less than ________.', answer: ['ten percent', '10%', '10 percent'] },
            { n: 9, text: 'Outbound shipping advantage: merchants used Tudor’s ice in place of unprofitable ________.', answer: ['stone ballast', 'ballast'] },
            { n: 10, text: 'Home storage: Tudor supplied domestic iceboxes insulated with ________ and cork.', answer: ['zinc'] },
            { n: 11, text: '1833 Calcutta voyage: roughly ________ of the 180-ton shipment survived four months at sea.', answer: ['two-thirds', 'two thirds', '2/3'] },
            { n: 12, text: 'Brewing impact: steady ice supplies allowed brewers to produce ________ throughout the year.', answer: ['pale lager', 'lager'] },
            { n: 13, text: 'Industrial replacement: vapor-compression plants using ________ and steam engines made ocean ice shipping obsolete.', answer: ['ammonia'] },
          ],
        },
      ],
    },

    /* ===================== PART 2 ===================== */
    {
      passage: {
        title: 'Biomimicry in Aerodynamics and Structural Engineering',
        paragraphs: [
          {
            label: 'A',
            text: `For centuries, industrial engineers treated nature largely as raw material to be cleared, smelted, or mined, designing machines from abstract geometric primitives—cylinders, flat plates, and sharp right angles. Over the past thirty years, however, a discipline known as biomimicry has reversed that habit by studying how living organisms solve formidable physical problems under tight energy constraints. Rather than copying biological shapes superficially for mere aesthetic flair, modern biomimetic engineers analyze fluid dynamics, composite load distribution, and passive thermal regulation refined through millions of years of natural selection. Because biological structures must function using locally available materials and ambient temperatures, they often achieve remarkable resilience without relying on extreme heat, toxic solvents, or high-pressure manufacturing. Consequently, research laboratories increasingly pair evolutionary biologists with mechanical and materials engineers, translating field observations of living systems into mathematical models that can be tested in standard industrial workflows.`,
          },
          {
            label: 'B',
            text: `One of engineering’s best-documented breakthroughs began in the 1990s with Japan’s high-speed Shinkansen trains. As bullet trains hurtled into narrow mountain tunnels at 300 kilometres per hour, their blunt noses acted like pistons, compressing air ahead into a shock wave that erupted from distant tunnel exits with a thunderclap reaching 70 to 80 decibels—rattling windows and violating strict residential noise limits. Chief engineer Eiji Nakatsu, an avid birdwatcher, recalled how the kingfisher dives headfirst from low-density air into high-density water—crossing an abrupt jump in fluid resistance—without raising a splash. Measuring museum kingfisher beaks, Nakatsu’s team sculpted the 500 Series Shinkansen into a tapering, fifteen-metre beak profile; when it entered service in 1997, tunnel booms vanished, aerodynamic drag fell by roughly thirty percent, and electricity consumption dropped by around fifteen percent.`,
          },
          {
            label: 'C',
            text: `Marine biology inspired an equally counter-intuitive advance in wind-power aerodynamics. Conventional textbook theory insists that aircraft wings and turbine blades operate most efficiently with perfectly smooth leading edges. Yet marine biologist Frank Fish noticed that humpback whales—massive cetaceans weighing thirty tons—execute surprisingly tight underwater banking turns while corralling krill, aided by large bumpy nodules called tubercles arrayed along the front edge of their pectoral flippers. Subsequent wind-tunnel testing demonstrated that scalloped tubercle ridges channel incoming flow into swirling pairs of streamwise vortices that keep boundary layers attached at steep angles of attack, delaying aerodynamic stall and boosting lift. For aerodynamicists trained to polish every wing surface to a mirror finish, the discovery that deliberate surface irregularities could stabilise turbulent flow rather than disrupt it prompted a broad re-examination of how marine mammals navigate dense fluids.`,
          },
          {
            label: 'D',
            text: `Translating whale tubercles into commercial hardware required careful engineering compromises. Applied to industrial ceiling fans and prototype wind-turbine rotors, leading-edge tubercles cut tonal blade noise and let turbines harvest energy at lower, gustier wind speeds where smooth blades normally stall. Yet aerospace researchers noted that at ultra-high cruise speeds typical of commercial jetliners, protruding bumps can introduce unwanted parasitic drag. Biomimetic geometry therefore excels not as a universal template, but within specific speed and turbulence regimes matching the animal’s own environment.`,
          },
          {
            label: 'E',
            text: `In architecture, thermal regulation has looked to social insects. In the mid-1990s, Zimbabwean architect Mick Pearce designed the Eastgate Centre in Harare—an expansive office and retail complex built without conventional central air-conditioning—drawing inspiration from the towering mounds of Macrotermes michaelseni termites. Contrary to popular belief, termites do not inhabit the mound itself to escape sun; rather, they farm subterranean fungus gardens whose metabolic heat must be vented continuously while shielding delicate chambers from scorching midday air and chilly desert nights. Built from soil particles cemented with saliva, these earthen towers can rise several metres above the savannah floor and maintain a remarkably steady internal microclimate through an intricate network of porous walls and branching ventilation conduits.`,
          },
          {
            label: 'F',
            text: `Eastgate mimics that principle through high-thermal-mass concrete slabs paired with a labyrinth of vertical shafts and rooftop exhaust stacks. During Harare’s hot days, concrete floors and ceilings soak up warmth from computers, lights, and occupants; at night, cool outside air is drawn through lower vents, flushing stored daytime heat upward out of the roof chimneys. Monitoring data showed Eastgate consumes roughly 35 percent less total energy than comparable air-conditioned office blocks in the city, saving millions in upfront chiller equipment and running costs.`,
          },
          {
            label: 'G',
            text: `Subsequent building-science audits, however, caution against over-romanticizing the termite analogy. Unlike passive termite mounds driven purely by wind and buoyancy, Eastgate still relies on low-power electric fans to guarantee steady night-time purging across deep office floors, and its comfort hinges on Harare’s wide day-to-night temperature swings—conditions absent in humid coastal cities like Bangkok or Miami. Leading practitioners such as British architect Michael Pawlyn argue that honest biomimicry must pair biological insight with rigorous physics, measuring real-world performance rather than assuming nature’s motifs transfer effortlessly across scales.`,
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
            { n: 14, text: 'An explanation of why a whale-inspired blade design is poorly suited to fast commercial airliners.', answer: ['D'] },
            { n: 15, text: 'A correction of a common misconception about what termites actually keep inside their mounds.', answer: ['E'] },
            { n: 16, text: 'How an acoustic nuisance caused by trains entering tunnels violated noise standards.', answer: ['B'] },
            { n: 17, text: 'Why Eastgate Centre’s cooling strategy would struggle in cities with narrow daily temperature ranges.', answer: ['G'] },
            { n: 18, text: 'How bumpy ridges on whale flippers alter airflow to prevent sudden loss of lift.', answer: ['C'] },
            { n: 19, text: 'Measured energy savings achieved by pairing concrete thermal storage with vertical air shafts.', answer: ['F'] },
          ],
        },
        {
          title: 'Questions 20–23',
          instruction: `Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 20, text: 'Unlike standard engineering, biomimicry studies how organisms solve physical challenges under tight ________.', answer: ['energy constraints'] },
            { n: 21, text: 'Modeled on a kingfisher’s beak, the 500 Series Shinkansen cut ________ by nearly a third.', answer: ['aerodynamic drag', 'drag'] },
            { n: 22, text: 'Humpback whales use leading-edge ________ on their pectoral flippers to execute sharp turns underwater.', answer: ['tubercles'] },
            { n: 23, text: 'Termites construct ventilated mounds mainly to release heat generated by underground ________.', answer: ['fungus gardens'] },
          ],
        },
        {
          title: 'Questions 24–26',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            24: abcd(
              'Kingfishers fold their wings backward only after hitting the water.',
              'Their tapering beak transitions smoothly between air and denser water without splashing.',
              'They fly at speeds approaching 300 kilometres per hour before diving.',
              'Their feathers absorb acoustic shock waves during steep dives.',
            ),
            25: abcd(
              'Smooth blades always generate less drag in turbulent low-speed winds.',
              'Tubercle-edged blades can keep harvesting power in gusty, low-speed winds.',
              'Humpback whales move too slowly for their flippers to guide aircraft engineers.',
              'Leading-edge bumps increase tonal noise on industrial ceiling fans.',
            ),
            26: abcd(
              'Eastgate operates with zero electricity for air movement.',
              'The building’s ventilation fails to reduce energy compared with nearby towers.',
              'Mechanical fans and local climate swings both contribute to Eastgate’s performance.',
              'Michael Pawlyn believes architects should stop borrowing structural ideas from insects.',
            ),
          },
          questions: [
            { n: 24, text: 'Why did the kingfisher inspire Eiji Nakatsu’s train redesign in Paragraph B?', answer: ['B'] },
            { n: 25, text: 'What practical advantage of tubercle-shaped blades is described in Paragraph D?', answer: ['B'] },
            { n: 26, text: 'What nuance about the Eastgate Centre does Paragraph G emphasize?', answer: ['C'] },
          ],
        },
      ],
    },

    /* ===================== PART 3 ===================== */
    {
      passage: {
        title: 'Counting Without Words: Insights from Numerical Cognition',
        intro: 'Studies of remote Amazonian communities, infants, and brain imaging reveal how language transforms innate human number sense.',
        paragraphs: [
          {
            label: 'A',
            text: `To educated adults surrounded daily by digital clocks, price tags, bank balances, and spreadsheets, exact counting feels as effortless and biological as breathing. Yet across the long sweep of human evolution, written numerals and formal arithmetic are remarkably recent cultural inventions, emerging alongside urban taxation and temple grain accounting roughly five thousand years ago in Mesopotamia. That contrast posed a foundational puzzle for cognitive scientists, anthropologists, and developmental psychologists: how much of our mathematical intuition is hardwired into the human brain at birth, and how much depends on cultural tools such as spoken counting words? Answering that question has proved difficult precisely because most adults in industrialised societies acquire number words so early in childhood that separating biological instinct from linguistic training in ordinary laboratory settings is nearly impossible.`,
          },
          {
            label: 'B',
            text: `Neuroscientist Stanislas Dehaene and colleagues have gathered compelling evidence from neuroimaging, lesion studies, and cross-species experiments that humans—along with monkeys, corvid birds, and even schooling fish—share an evolutionarily ancient Approximate Number System (ANS) anchored in the brain’s intraparietal sulcus. Pre-verbal human infants and wild animals can swiftly judge whether a cluster of sixteen dots outnumbers a cluster of eight without verbal labels. Crucially, however, this innate sense obeys Weber’s Law: discrimination accuracy depends on relative ratios rather than absolute numerical differences. Distinguishing eight dots from sixteen (a 1:2 ratio) is effortless, whereas telling fifteen from sixteen without counting words becomes largely guesswork. In everyday life, the same rapid estimation mechanism allows shoppers to glance at two supermarket queues or diners to compare two bowls of berries and immediately pick the larger set without silently tallying individual items.`,
          },
          {
            label: 'C',
            text: `To test what happens when adults grow up without exact counting vocabulary, researchers turned to small Amazonian societies whose languages lack a standardized number sequence. In 2004, psycholinguist Peter Gordon published widely debated field experiments with the Pirahã people of northwestern Brazil, whose vocabulary includes words roughly translating to "one," "two," and "many"—though even the first two terms shift flexibly depending on context rather than denoting fixed integers. When Gordon asked Pirahã adults to match exact arrays of AA batteries, sticks, or nuts laid out across a table, participants matched sets of one to three items accurately, yet erred systematically whenever quantities climbed to four or more.`,
          },
          {
            label: 'D',
            text: `Subsequent fieldwork by cognitive scientist Michael Frank and colleagues in 2008 refined Gordon’s interpretation. Frank showed that Pirahã speakers could match exact quantities perfectly when arrays remained simultaneously visible in front of them—proving they possessed no perceptual blindness to quantity and fully understood the task goal of one-to-one correspondence. Errors emerged only when arrays were hidden inside a box or matched across time and space, demonstrating that number words act primarily as a "cognitive technology" that stores exact cardinal values in working memory once physical items disappear from view.`,
          },
          {
            label: 'E',
            text: `A related picture emerged from studies of the Munduruku, another Amazonian group whose native language has exact words only up to five, led by Pierre Pica, Stanislas Dehaene, and developmental psychologist Brian Butterworth. Although Munduruku participants excelled at approximate comparisons and geometric intuition, they struggled to compute exact subtractions like six minus four without falling back on estimation. Yet when asked to map quantities onto a horizontal line, Munduruku speakers—unlike Western adults who space numbers evenly—compressed larger quantities closer together logarithmically, much as young children do before mastering school arithmetic.`,
          },
          {
            label: 'F',
            text: `Developmental psychologist Susan Carey has explored how children bridge the gap between approximate sense and exact integers during early childhood. Through a slow, multi-year process she terms "bootstrapping," toddlers first memorize the rhythm of "one, two, three, four" as meaningless recited labels, gradually link "one" to single objects, then "two" and "three," before suddenly grasping the "successor principle"—the insight that moving one step forward in the count list always adds exactly one unit regardless of set size. Until that conceptual leap occurs around age three-and-a-half, a child who fluently recites to ten may still hand over a handful of toys when asked for "four." Parents and nursery teachers frequently observe this transitional phase firsthand, noticing that a toddler who can proudly count aloud while climbing a staircase still struggles to fetch an exact number of spoons or building blocks from another room.`,
          },
          {
            label: 'G',
            text: `Far from implying any deficit among anumeric cultures—whose members track forest resources, kinship, and trade with remarkable skill—these findings illuminate the division of labour between biology and culture. Evolution equipped human brains with a fast, ratio-based estimator suited for foraging and survival, as well as a dedicated object-tracking system limited to about three items. Exact arithmetic, by contrast, appears to be a collaborative achievement: a biological foundation amplified by external symbols that turn fleeting impressions into durable, precise thought.`,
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
            { n: 27, text: 'The brain’s Approximate Number System is unique to human beings and absent in other animals.', answer: ['NO'] },
            { n: 28, text: 'According to Weber’s Law, the ANS distinguishes quantities by their relative ratio rather than the exact numerical gap between them.', answer: ['YES'] },
            { n: 29, text: 'Peter Gordon’s 2004 study proved that Pirahã adults cannot tell the difference between visual shapes of triangles and circles.', answer: ['NOT GIVEN'] },
            { n: 30, text: 'Michael Frank showed that Pirahã adults failed matching tasks even when all objects stayed clearly visible on the table.', answer: ['NO'] },
            { n: 31, text: 'The writer believes that lacking exact counting words reflects lower overall practical intelligence.', answer: ['NO'] },
          ],
        },
        {
          title: 'Questions 32–36',
          instruction: `Look at the following statements (Questions 32–36) and the list of researchers below. Match each statement with the correct researcher(s), A–E.`,
          box: [
            'A  Stanislas Dehaene',
            'B  Peter Gordon',
            'C  Michael Frank',
            'D  Pierre Pica and Brian Butterworth (with Dehaene)',
            'E  Susan Carey',
          ],
          input: 'letter',
          options: letters('A', 'E'),
          questions: [
            { n: 32, text: 'Demonstrated that young children recite counting sequences smoothly long before grasping what exact numbers above three represent.', answer: ['E'] },
            { n: 33, text: 'Identified a brain region in the intraparietal sulcus supporting ratio-based estimation.', answer: ['A'] },
            { n: 34, text: 'Showed that errors in exact matching among Pirahã speakers appeared specifically when memory across time or hidden containers was required.', answer: ['C'] },
            { n: 35, text: 'Observed that Munduruku speakers place larger numbers progressively closer together along a spatial line rather than at equal intervals.', answer: ['D'] },
            { n: 36, text: 'First reported that Pirahã words resembling "one" and "two" shift flexibly instead of functioning as fixed integers.', answer: ['B'] },
          ],
        },
        {
          title: 'Questions 37–40',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            37: abcd(
              'Why written numerals appeared only after modern calculators were built.',
              'How much mathematical thought is innate versus shaped by linguistic symbols.',
              'Whether taxation systems were invented before spoken language existed.',
              'Why adults lose their ability to estimate large dot clusters.',
            ),
            38: abcd(
              'Counting words allow exact quantities to be held in working memory when objects are out of sight.',
              'Pirahã speakers reject the concept of one-to-one correspondence in all tasks.',
              'Visual matching becomes impossible once sets exceed two items.',
              'Working memory is unnecessary for arithmetic when items are hidden.',
            ),
            39: abcd(
              'Logarithmic spacing is taught explicitly in Western elementary schools.',
              'Adults without formal arithmetic distribute numbers evenly by instinct.',
              'Linear spacing of numbers on a line appears linked to formal schooling rather than being automatic.',
              'Geometric intuition requires knowing exact words for numbers up to one hundred.',
            ),
            40: abcd(
              'Biology alone explains all advanced human calculation.',
              'Symbolic number systems extend a modest innate perceptual capacity.',
              'Object tracking handles up to ten distinct items effortlessly without words.',
              'Foraging animals rely on exact subtraction to survive.',
            ),
          },
          questions: [
            { n: 37, text: 'What central question does Paragraph A introduce?', answer: ['B'] },
            { n: 38, text: 'What key function of number words did Michael Frank highlight in Paragraph D?', answer: ['A'] },
            { n: 39, text: 'What does the number-line finding in Paragraph E suggest?', answer: ['C'] },
            { n: 40, text: 'What overall conclusion does the writer draw in Paragraph G?', answer: ['B'] },
          ],
        },
      ],
    },
  ],
};

export const VARIANT_4 = READING_VARIANT_4;
