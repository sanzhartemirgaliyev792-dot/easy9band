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

export const READING_VARIANT_2: ReadingVariant = {
  id: 'v2',
  title: 'Academic Reading — Variant 2',
  durationMinutes: 60,
  parts: [
    /* ===================== PART 1 ===================== */
    {
      passage: {
        title: 'The Glassmakers of Murano: Craft, Secrecy and Silica',
        paragraphs: [
          {
            text: `Throughout much of medieval Europe, glass remained a relatively rare luxury commodity, prized by cathedral builders for stained-glass windows and by apothecaries for rudimentary flasks, yet frequently cloudy, greenish, and brittle. In Venice, however, centuries of maritime commerce with the eastern Mediterranean—particularly Tyre, Antioch, and Alexandria—gave local workshops privileged access to both Syrian glassblowing expertise and unusually pure raw ingredients. Crusaders returning from the Levant brought fragments of enamelled Islamic vessels that inspired Venetian guilds to refine their own furnaces. By the late thirteenth century, glassmaking had evolved into one of the Venetian Republic’s most lucrative export industries, clustered densely along narrow streets of timber workshops in the crowded parish of San Marco.`,
          },
          {
            text: `That urban concentration carried a severe hazard. Glass furnaces had to burn continuously at temperatures exceeding 1,400 degrees Celsius, and sparks escaping from wood-fired kilns repeatedly ignited neighbouring timber roofs, tarred boatyards, and merchant warehouses. In November 1291, Venice’s Great Council enacted a decisive decree: all glassmaking furnaces were to be dismantled within the city and relocated across the lagoon to the island of Murano, leaving behind only small beadmakers’ lamps. Although officials publicly justified the expulsion purely on grounds of fire safety, economic historians note a second, equally calculated motive. Isolating the workshops on a single guarded island made it far easier for state inspectors to monitor master craftsmen, tax finished crates, and prevent proprietary recipes from leaking to rival Italian city-states.`,
          },
          {
            text: `On Murano, glassmakers operated under an extraordinary social bargain. Strictly barred from emigrating without permission, masters who attempted to carry their knowledge abroad risked forfeiture of property and, in cases involving persistent defiance, assassination by agents of the Council of Ten. Yet inside Venice they enjoyed privileges seldom granted to manual workers. Master glassblowers could carry swords, received immunity from certain civic taxes, and—uniquely among artisans—could marry their daughters into Venice’s patrician nobility without tarnishing the family’s aristocratic standing.`,
          },
          {
            text: `Technical supremacy rested as much on chemistry as on manual skill. Ordinary European glass used potash extracted from burnt forest wood, which introduced iron impurities and gave vessels a murky olive tint. Venetian workshops instead relied on two carefully controlled ingredients: quartz pebbles gathered from the bed of the Ticino River in northern Italy, which were roasted and ground into luminous silica, and soda ash shipped from the Levant. Known locally as allume catino, this ash came from coastal salt-tolerant plants burned in Syria and Egypt and acted as a flux that lowered the melting temperature of silica while leaving the molten batch remarkably clear.`,
          },
          {
            text: `Even with superior ingredients, Renaissance glass still retained faint grey or yellow tinges until the mid-fifteenth century, when Murano master Angelo Barovier perfected a purification process around 1450. By repeatedly dissolving Levantine plant ash in boiling water, filtering out insoluble salts, and adding tiny measured doses of manganese dioxide to neutralize residual iron tints, Barovier created cristallo. Resembling natural rock crystal in its transparency and lightness, cristallo transformed European dining and luxury trade, commanding prices higher than silver in royal courts from Madrid to Prague.`,
          },
          {
            text: `Innovation extended beyond tableware into optical science and mirrors. In 1507, Andrea and Domenico dal Gallo obtained a twenty-year monopoly for producing flat glass mirrors backed with a reflective amalgam of tin and mercury, replacing distorted polished-metal looking glasses across Europe. Meanwhile, Murano’s lens grinders supplied spectacles and, later, precision lenses that Galileo Galilei adapted in nearby Padua when refining his astronomical telescope in 1609.`,
          },
          {
            text: `Venice’s long monopoly nevertheless carried the seeds of its own decline. Restrictive guild rules discouraged large-scale factory mechanization and enforced rigid annual production pauses, while deforestation around the Adriatic steadily drove up the cost of firewood. During the seventeenth century, despite the Republic’s draconian travel bans, skilled Muranese craftsmen slipped away to France, England, and the Low Countries, lured by royal pensions and workshops eager to replicate cristallo.`,
          },
          {
            text: `A decisive blow arrived from central Europe around 1680, when Bohemian glassmakers perfected a thick, brilliant potash-chalk glass using abundant beechwood ash and chalk. Too heavy for delicate free-blowing, Bohemian crystal excelled at deep wheel-engraving and facet cutting—styles that suited Baroque taste far better than fragile Venetian stems. By the time Napoleon conquered Venice in 1797 and abolished the ancient guilds, Murano’s industry had shrunk to a handful of struggling furnaces, surviving primarily through beadwork until a nineteenth-century revival restored its reputation as a center of artistic glass.`,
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
            { n: 1, text: 'Venetian glassmakers initially gained access to Syrian techniques through sea trade with the eastern Mediterranean.', answer: ['TRUE'] },
            { n: 2, text: 'The 1291 order moving glass furnaces to Murano was driven solely by concern over fires in Venice.', answer: ['FALSE'] },
            { n: 3, text: 'Master glassmakers on Murano were permitted to marry into Venetian noble families without lowering those families’ status.', answer: ['TRUE'] },
            { n: 4, text: 'Angelo Barovier travelled to Syria to learn how to refine allume catino.', answer: ['NOT GIVEN'] },
            { n: 5, text: 'Galileo Galilei personally visited Murano to design new mirror-backing methods with the dal Gallo brothers.', answer: ['FALSE'] },
            { n: 6, text: 'Bohemian potash-chalk glass was better suited to deep engraving than fragile Venetian cristallo.', answer: ['TRUE'] },
          ],
        },
        {
          title: 'Questions 7–13',
          instruction: `Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 7, text: 'Furnace heat: kilns burned continuously above ________ degrees Celsius inside timber neighbourhoods.', answer: ['1,400', '1400'] },
            { n: 8, text: 'Silica source: pure quartz ________ collected from the Ticino River were roasted and ground.', answer: ['pebbles'] },
            { n: 9, text: 'Flux ingredient: soda ash imported from the ________ lowered the melting point of silica.', answer: ['Levant'] },
            { n: 10, text: 'Cristallo (c. 1450): Angelo Barovier removed yellow/grey tints by adding small amounts of ________.', answer: ['manganese dioxide'] },
            { n: 11, text: '1507 mirror breakthrough: flat glass backed with an amalgam of ________ and mercury.', answer: ['tin'] },
            { n: 12, text: 'Rising fuel costs: local ________ around the Adriatic made wood fuel increasingly expensive.', answer: ['deforestation'] },
            { n: 13, text: 'After 1797 guild abolition: Murano survived mainly by producing ________ until its 19th-century revival.', answer: ['beadwork'] },
          ],
        },
      ],
    },

    /* ===================== PART 2 ===================== */
    {
      passage: {
        title: 'Why Cities Heat Up: Measuring and Cooling the Urban Heat Island',
        paragraphs: [
          {
            label: 'A',
            text: `In 1818, the British meteorologist and amateur chemist Luke Howard published a painstaking multi-year comparison of thermometer readings collected inside London and in surrounding rural pastures across the Thames valley. Howard noticed that urban air consistently stayed warmer than the countryside, particularly after sunset and during calm, cloudless winter nights, by an average of nearly two degrees Celsius. Because Victorian London also burned prodigious quantities of domestic coal, Howard initially attributed much of the surplus warmth to chimneys and industrial hearths alongside stone masonry. What he documented without modern satellite arrays or automated weather loggers is now termed the urban heat island (UHI) effect—a measurable microclimatic phenomenon in which densely built districts accumulate, trap, and retain far more thermal energy than vegetated landscapes nearby.`,
          },
          {
            label: 'B',
            text: `Modern satellite thermal imaging and dense street-level sensor networks show that surface temperatures can differ far more dramatically than ambient air readings suggest. On a clear midsummer afternoon, dark asphalt roadways, rubberized athletic tracks, and bitumen rooftops routinely reach 60 to 70 degrees Celsius, whereas shaded park soil or irrigated turf a hundred metres away remains close to ambient air temperature. Air temperatures, by contrast, diverge most sharply after nightfall: while open fields rapidly radiate stored heat upward into a clear sky after dusk, high-heat-capacity brick, concrete, and stone facades release absorbed solar energy slowly across several hours, keeping overnight city temperatures up to five degrees higher than rural baselines and denying residents nocturnal relief during prolonged heatwaves.`,
          },
          {
            label: 'C',
            text: `Urban climatologist Tim Oke demonstrated in the 1980s that surface materials tell only half the story; three-dimensional street geometry plays an equally decisive role. Narrow streets flanked by tall buildings form what researchers call an urban canyon, reducing the "sky view factor"—the fraction of overhead sky visible from street level. Because tall walls trap outgoing long-wave infrared radiation and reflect sunlight repeatedly from facade to facade before it can escape, heat lingers in dense street corridors. Simultaneously, closely spaced structures obstruct cooling winds, trapping vehicle exhaust, air-conditioning waste heat, and moisture.`,
          },
          {
            label: 'D',
            text: `Just as important is the disappearance of water from city surfaces. In forests and meadows, a substantial share of incoming solar radiation does not warm the air at all; instead, it powers evaporation from damp soil and transpiration through plant leaves—processes collectively known as evapotranspiration. Impervious pavements and storm drains swiftly channel rainwater underground, stripping cities of this natural evaporative air-conditioning. When air-conditioning units inside buildings compensate by pumping indoor heat directly into street canyons, they trigger a feedback loop that raises outdoor night-time temperatures even further.`,
          },
          {
            label: 'E',
            text: `To counter these mechanisms, civil engineers have tested high-albedo "cool roofs" and reflective pavements coated with light-colored mineral aggregates or titanium-dioxide pigments. Conventional black roofs reflect barely 5 to 10 percent of incoming sunlight, whereas high-reflectance white membranes bounce back 70 percent or more. Field experiments in California and Athens reported roof surface drops of 20 to 30 degrees Celsius and measurable reductions in upper-floor cooling demand. Yet albedo interventions carry nuances: overly bright sidewalks can create uncomfortable glare for pedestrians and reflect solar radiation onto adjacent glass office towers, inadvertently warming the buildings beside them.`,
          },
          {
            label: 'F',
            text: `Vegetation offers a broader suite of benefits, though its cooling power depends heavily on species selection, canopy continuity, and water availability. Street trees cool pedestrians primarily through direct shade—blocking solar radiation before it strikes asphalt—and secondarily through transpiration. In Medellín, Colombia, municipal planners replaced concrete medians along thirty major transit arteries with continuous multi-layered "green corridors" of shade trees, palms, and shrubs between 2016 and 2019, reporting localized street-level temperature drops of around two degrees Celsius alongside cleaner air. By contrast, during severe droughts, water-stressed trees close their leaf stomata to conserve moisture, sharply curbing evaporative cooling precisely when heatwaves peak.`,
          },
          {
            label: 'G',
            text: `Increasingly, urban climate scientists warn against treating UHI mitigation as a uniform checklist applicable everywhere. In high-latitude cities such as Toronto or Helsinki, dark winter surfaces and retained warmth actually reduce cold-season heating fuel use, meaning poorly planned cool-roof mandates could raise annual heating bills more than they save on summer cooling. Conversely, in humid tropical metropolises like Singapore, high humidity already limits evaporative cooling, making wind corridors—deliberately aligned streets and staggered building heights that channel coastal breezes—far more effective than isolated pocket parks. Successful cooling therefore requires matching material reflectance, greenery, and airflow geometry to each city’s local climate.`,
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
            { n: 14, text: 'An explanation of why bright reflective surfaces at street level can create unintended thermal problems for nearby buildings.', answer: ['E'] },
            { n: 15, text: 'Evidence from early nineteenth-century temperature measurements showing cities stay warmer than nearby farmland.', answer: ['A'] },
            { n: 16, text: 'Why cool-roof policies may backfire energetically in cities with long cold winters.', answer: ['G'] },
            { n: 17, text: 'How the vertical layout of buildings traps infrared heat and weakens natural ventilation.', answer: ['C'] },
            { n: 18, text: 'A real-world urban project converting concrete road dividers into layered planted strips.', answer: ['F'] },
            { n: 19, text: 'How mechanical indoor cooling devices worsen night-time street heat.', answer: ['D'] },
          ],
        },
        {
          title: 'Questions 20–23',
          instruction: `Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 20, text: 'In natural landscapes, solar energy drives ________, turning water in soil and leaves into cooling vapour.', answer: ['evapotranspiration'] },
            { n: 21, text: 'When cities replace soil with ________ and storm drains, rainwater disappears rapidly instead of cooling the air.', answer: ['impervious pavements'] },
            { n: 22, text: 'Coated white roof ________ can reflect at least 70% of incoming sunlight, cutting upper-floor energy demand.', answer: ['membranes'] },
            { n: 23, text: 'During extreme droughts, trees shut their ________ to save water, which reduces their cooling effect.', answer: ['leaf stomata', 'stomata'] },
          ],
        },
        {
          title: 'Questions 24–26',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            24: abcd(
              'Asphalt and concrete cool down far faster than rural grass after sunset.',
              'Air temperature differences between city and countryside are usually largest at night.',
              'Surface temperatures on dark roofs rarely exceed ambient air temperature.',
              'Satellite imaging shows park soil gets hotter than bitumen rooftops.',
            ),
            25: abcd(
              'They absorb all incoming long-wave radiation within seconds.',
              'Tall buildings block wind and repeatedly bounce heat between walls.',
              'They increase the sky view factor above busy intersections.',
              'They work only in cities located near coastal breezes.',
            ),
            26: abcd(
              'Planting isolated lawns cools tropical cities faster than any architectural change.',
              'Reflective pavements eliminate the need for street trees in all climates.',
              'Designers should align streets and building heights to guide cooling winds.',
              'High-albedo surfaces work best when humidity stays consistently high.',
            ),
          },
          questions: [
            { n: 24, text: 'What does Paragraph B state about temperature differences between urban and rural areas?', answer: ['B'] },
            { n: 25, text: 'According to Tim Oke in Paragraph C, why do narrow urban canyons retain heat?', answer: ['B'] },
            { n: 26, text: 'What does Paragraph G suggest is most effective for humid tropical cities like Singapore?', answer: ['C'] },
          ],
        },
      ],
    },

    /* ===================== PART 3 ===================== */
    {
      passage: {
        title: 'The Paradox of Memory: Why Forgetting Enables Intelligence',
        intro: 'Recent neurobiology and cognitive science challenge the assumption that forgetting is merely a failure of mental storage.',
        paragraphs: [
          {
            label: 'A',
            text: `Ever since the German psychologist Hermann Ebbinghaus tested himself rigorously on thousands of nonsense consonant-vowel-consonant syllables in the 1880s and plotted his famous exponential "forgetting curve," memory loss has been widely treated as a design flaw of the human brain. In everyday life, misplacing names, historical dates, or login passwords feels unmistakably like hardware degradation—an involuntary erosion of valuable information we wished to keep intact. Digital computing has strongly reinforced that intuition: because silicon servers store, copy, and retrieve files with near-perfect fidelity over decades, both laypeople and early cognitive theorists tended to assume an ideal biological memory would operate like an exhaustive, searchable hard drive.`,
          },
          {
            label: 'B',
            text: `Over the past decade, however, neuroscientists have marshalled molecular and behavioural evidence showing that the brain is not merely failing when it forgets; rather, it invests substantial metabolic energy in actively clearing away select memories. In a landmark 2017 review published in Neuron, Paul Frankland and Blake Richards of the University of Toronto proposed that the evolutionary goal of memory is not faithful archival recording, but optimizing future decision-making in a noisy, shifting world. Retaining every trivial detail—every parked car’s exact bay, fleeting facial expression, or outdated telephone number—would clutter retrieval pathways, inflate metabolic overhead, and slow adaptive behaviour whenever environmental rules or social contexts change.`,
          },
          {
            label: 'C',
            text: `At the cellular level, forgetting is neither purely passive decay nor simple erasure. Research on rodent and insect brains shows that learning initiates both stabilization pathways and deliberate dismantling mechanisms. In the hippocampus, the ongoing birth of new neurons—a process called adult neurogenesis—rewires existing synaptic circuits. When Frankland’s team experimentally boosted neurogenesis in mice after fear conditioning, the animals forgot specific context associations faster; conversely, suppressing new neuron growth preserved old memories intact, yet left the mice less flexible when learning updated spatial rules.`,
          },
          {
            label: 'D',
            text: `This biological trade-off mirrors a fundamental dilemma in machine learning known as overfitting. An algorithm trained too tightly on past examples memorizes irrelevant background noise—lighting quirks or rare coincidences—and performs poorly when confronted with unfamiliar data. Richards and Frankland argue that controlled forgetting prevents human brains from overfitting to past episodes. By pruning incidental specifics while keeping durable statistical patterns, forgetting allows people to abstract general principles and apply lessons across new situations rather than remaining trapped by rigid precedents.`,
          },
          {
            label: 'E',
            text: `Psychologist Elizabeth Loftus’s decades of research into eyewitness testimony highlight another facet of memory’s mutability. Far from replaying video recordings stored in fixed vaults, human recall is inherently reconstructive: each time we retrieve an episode, the memory becomes temporarily labile and vulnerable to subtle updating with new expectations, vocabulary, or post-event suggestions. While this malleability can produce troubling false recollections in courtrooms, cognitive scientists view it as an essential feature allowing existing knowledge to integrate fresh facts without creating separate, contradictory archives.`,
          },
          {
            label: 'F',
            text: `Paradoxically, partial forgetting can also strengthen long-term learning. Cognitive psychologists Robert and Elizabeth Bjork distinguish between "retrieval strength" (how easily an item comes to mind right now) and "storage strength" (how deeply an item is anchored in memory). Cramming a textbook chapter before an exam produces high immediate retrieval strength, yet poor long-term storage. By contrast, spacing study sessions apart allows initial retrieval strength to fade—forcing the learner to struggle slightly to reconstruct the material. The Bjorks call such productive friction "desirable difficulties," demonstrating that effortful retrieval following partial forgetting boosts lasting retention far more effectively than effortless repetition.`,
          },
          {
            label: 'G',
            text: `Extreme clinical cases illustrate the cognitive cost of forgetting too little. A handful of individuals diagnosed with Highly Superior Autobiographical Memory (HSAM) can recall the exact weather and minor events of almost any calendar date from their adolescence onward. Yet neuroimaging and psychological assessments reveal that HSAM is not a generalized superpower: many individuals with the condition struggle to abstract overarching themes, feel immobilized by intrusive emotional details from old conflicts, and perform no better than control groups on standard laboratory tests of reasoning or word-list recall.`,
          },
          {
            label: 'H',
            text: `Taken together, these findings reframe forgetting from an embarrassing glitch into a quiet curator of human intelligence. Without mechanisms that dim outdated facts, loosen rigid contextual links, and elevate general patterns above fleeting particulars, cognition would drown in its own records. Remembering well, it turns out, depends intimately on knowing what to let go.`,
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
            { n: 27, text: 'The rise of digital storage has encouraged people to view human memory loss as a defect.', answer: ['YES'] },
            { n: 28, text: 'Forgetting occurs solely because neural connections passively wear away over time.', answer: ['NO'] },
            { n: 29, text: 'Elizabeth Loftus’s courtroom studies prove that eyewitness memories are completely useless in legal cases.', answer: ['NOT GIVEN'] },
            { n: 30, text: 'Re-reading material immediately after studying builds stronger lasting retention than spacing practice apart.', answer: ['NO'] },
            { n: 31, text: 'People with Highly Superior Autobiographical Memory typically outperform average individuals on abstract reasoning tasks.', answer: ['NO'] },
          ],
        },
        {
          title: 'Questions 32–36',
          instruction: `Complete each sentence with the correct ending, A–G, from the box below.`,
          box: [
            'A  prevents the brain from adapting quickly to new environments.',
            'B  allows stored memories to incorporate updated information.',
            'C  improves performance on unrelated mathematical puzzles.',
            'D  helps learners generalize broad rules from past experience.',
            'E  eliminates all emotional distress from traumatic episodes.',
            'F  produces deeper long-term retention than effortless review.',
            'G  weakens older contextual memories while increasing behavioural flexibility.',
          ],
          input: 'letter',
          options: letters('A', 'G'),
          questions: [
            { n: 32, text: 'In Frankland’s experiments, increasing adult neurogenesis in mice', answer: ['G'] },
            { n: 33, text: 'Similar to avoiding overfitting in algorithms, controlled forgetting', answer: ['D'] },
            { n: 34, text: 'Because recalled memories temporarily become malleable, retrieval', answer: ['B'] },
            { n: 35, text: 'According to the Bjorks, struggling to recall partly forgotten material', answer: ['F'] },
            { n: 36, text: 'Retaining every minor sensory and emotional detail without pruning', answer: ['A'] },
          ],
        },
        {
          title: 'Questions 37–40',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            37: abcd(
              'To preserve an exact, permanent record of every sensory experience.',
              'To guide effective decisions when circumstances change.',
              'To match the storage accuracy of modern computer hard drives.',
              'To eliminate all emotional memories formed during childhood.',
            ),
            38: abcd(
              'They remembered old fear associations better and adapted more quickly.',
              'They retained old spatial memories longer but struggled with updated rules.',
              'They lost the ability to form any new hippocampal synapses.',
              'They forgot fear associations immediately within minutes.',
            ),
            39: abcd(
              'High retrieval strength right after cramming guarantees high storage strength.',
              'Storage strength reflects immediate familiarity, whereas retrieval strength decays.',
              'Allowing slight forgetting before restudying raises long-term storage strength.',
              'Effortless repetition is the only reliable way to overcome desirable difficulties.',
            ),
            40: abcd(
              'Individuals with HSAM excel at every kind of laboratory memory task.',
              'Perfect autobiographical recall often comes with difficulty filtering intrusive details.',
              'HSAM proves that forgetting has no biological benefits for reasoning.',
              'People with HSAM deliberately train their brains using Ebbinghaus syllable lists.',
            ),
          },
          questions: [
            { n: 37, text: 'According to Frankland and Richards in Paragraph B, what is the primary purpose of memory?', answer: ['B'] },
            { n: 38, text: 'What happened when researchers blocked new neuron growth in mice in Paragraph C?', answer: ['B'] },
            { n: 39, text: 'What distinction do Robert and Elizabeth Bjork make in Paragraph F?', answer: ['C'] },
            { n: 40, text: 'What conclusion does Paragraph G draw from studying people with HSAM?', answer: ['B'] },
          ],
        },
      ],
    },
  ],
};

export const VARIANT_2 = READING_VARIANT_2;
