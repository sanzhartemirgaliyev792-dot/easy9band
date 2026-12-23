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

export const READING_VARIANT_3: ReadingVariant = {
  id: 'v3',
  title: 'Academic Reading — Variant 3',
  durationMinutes: 60,
  parts: [
    /* ===================== PART 1 ===================== */
    {
      passage: {
        title: 'Chronometers at Sea: Solving the Longitude Problem',
        paragraphs: [
          {
            text: `For centuries, ocean navigators possessed a reliable method for determining latitude—how far north or south a ship lay from the equator—simply by measuring the midday altitude of the Sun with a cross-staff or the nightly angle of Polaris above the horizon. Longitude, the east–west coordinate, remained far deadlier to estimate. Without a steady reference point rotating uniformly across the sky, sailors relied on "dead reckoning," guessing their hull speed with a knotted rope and sandglass tossed astern while tracking magnetic compass bearings—methods blind to unseen ocean currents, leeway drift, and storm displacement. Errors accumulated rapidly across open water, turning coastal approaches in fog or darkness into lethal gambles.`,
          },
          {
            text: `The scale of the crisis became impossible to ignore on 22 October 1707, when a Royal Navy fleet returning from the Mediterranean struck submerged granite reefs off the Isles of Scilly, southwest of England. Four warships foundered and nearly two thousand sailors drowned—including Admiral Sir Cloudesley Shovell—largely because navigators miscalculated their eastward position after days of overcast skies. Public outcry and petitions from London merchants prompted Britain’s Parliament to pass the Longitude Act of 1714, establishing a Board of Longitude composed of naval admirals, astronomers, and politicians, and offering a prize of 20,000 pounds—an immense fortune—to anyone who could devise a practical method for finding longitude within half a degree after a six-week voyage to the West Indies.`,
          },
          {
            text: `In principle, the mathematics was straightforward: Earth rotates 360 degrees in twenty-four hours, or fifteen degrees every hour. If a navigator knew the exact local noon at sea (from the Sun’s highest point) and simultaneously knew the exact time at a reference port such as Greenwich, each four-minute discrepancy would translate directly into one degree of longitude. Yet eighteenth-century pendulum clocks swung wildly on pitching decks, thickened with oil in Arctic cold, and slowed as brass expanded in tropical heat.`,
          },
          {
            text: `Convinced that mechanical clocks could never survive oceanic voyages, Britain’s leading astronomers favoured a celestial alternative known as the lunar-distance method. Because the Moon shifts measurably against background stars each hour, measuring the angular gap between the Moon’s edge and a bright star allowed an observer to look up Greenwich time in pre-printed nautical almanacs. Pioneered geometrically by German astronomer Tobias Mayer and championed in Britain by Astronomer Royal Nevil Maskelyne, the method required no fragile timekeeper—only a high-grade sextant, clear skies, and up to four hours of complex spherical trigonometry.`,
          },
          {
            text: `Into this scholarly consensus stepped John Harrison, a self-taught carpenter and clockmaker from rural Lincolnshire. Having built longcase clocks with wooden gears that needed no lubrication—eliminating oil congealing at sea—Harrison moved to London and spent five years constructing his first marine timekeeper, H1, completed in 1735. Weighing over thirty kilograms, H1 linked two counter-swinging bar balances with helical springs so that the roll of a ship cancelled out rather than disturbed its beat. Sea trials to Lisbon in 1736 proved encouraging enough for the Board to advance modest development funds.`,
          },
          {
            text: `Ever perfectionist, Harrison spent nearly two decades building two further heavy prototypes, H2 and H3, adding a temperature-compensating bimetallic strip made of fused brass and steel that bent subtly with heat or cold to preserve spring tension. Yet he abandoned H3 before full sea trials upon realizing that a compact, fast-oscillating balance wheel inside a large pocket watch might outperform massive frames altogether. Completed in 1759, H4 measured barely thirteen centimetres across, used diamond-tipped escapement pallets to curb friction, and beat five times per second.`,
          },
          {
            text: `In November 1761, Harrison’s son William sailed aboard HMS Deptford to Jamaica carrying H4 on its official prize trial. After eighty-one days at sea, H4 had lost just five seconds—corresponding to a navigational error of roughly one nautical mile, dramatically beating the Parliament’s thirty-nautical-mile threshold. Despite this triumph, the Board of Longitude—dominated by astronomers—withheld the full award, arguing that a single lucky run did not rule out chance and demanding another voyage plus full disclosure of Harrison’s internal mechanism.`,
          },
          {
            text: `Only after a second Caribbean trial to Barbados in 1764, the construction of an exact replica by London watchmaker Larcum Kendall (whose K1 carried Captain James Cook safely around the Pacific), and personal intervention by King George III did Parliament finally grant Harrison substantial remaining compensation in 1773, three years before his death. Both traditions ultimately shaped navigation: marine chronometers soon became standard shipboard instruments once mass-produced by rivals like John Arnold and Thomas Earnshaw, while lunar distances remained an essential backup whenever clocks failed.`,
          },
        ],
      },
      groups: [
        {
          title: 'Questions 1–7',
          instruction: `Do the following statements agree with the information given in Reading Passage 1? Choose TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, NOT GIVEN if there is no information on this.`,
          input: 'tfng',
          options: TFNG,
          questions: [
            { n: 1, text: 'Before marine chronometers, sailors could determine latitude more reliably than longitude.', answer: ['TRUE'] },
            { n: 2, text: 'The 1707 Scilly disaster occurred because the fleet’s compasses broke during a storm.', answer: ['FALSE'] },
            { n: 3, text: 'Under the Longitude Act of 1714, the top prize required determining longitude to within half a degree.', answer: ['TRUE'] },
            { n: 4, text: 'John Harrison received formal university training in mathematics before moving to London.', answer: ['FALSE'] },
            { n: 5, text: 'The Board of Longitude paid Harrison nothing at all during his lifetime.', answer: ['FALSE'] },
            { n: 6, text: 'Larcum Kendall’s replica watch K1 was used on voyages led by Captain James Cook.', answer: ['TRUE'] },
            { n: 7, text: 'John Arnold and Thomas Earnshaw learned watchmaking directly as apprentices under John Harrison.', answer: ['NOT GIVEN'] },
          ],
        },
        {
          title: 'Questions 8–13',
          instruction: `Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 8, text: 'Time-to-angle link: every ________ difference between local noon and Greenwich equals one degree of longitude.', answer: ['four-minute', 'four minute', '4-minute', '4 minute'] },
            { n: 9, text: 'Celestial rival: the lunar-distance method required a sextant, clear skies, and ________ to calculate time.', answer: ['spherical trigonometry', 'trigonometry'] },
            { n: 10, text: 'Early innovation: Harrison used ________ in his early clocks so no oil would thicken in cold weather.', answer: ['wooden gears'] },
            { n: 11, text: 'Thermal fix: H3 introduced a ________ made from brass and steel to offset temperature changes.', answer: ['bimetallic strip'] },
            { n: 12, text: 'Compact breakthrough (1759): H4 used ________ escapement pallets to reduce internal friction.', answer: ['diamond-tipped', 'diamond tipped'] },
            { n: 13, text: '1761 Jamaica trial: after ________ at sea aboard HMS Deptford, H4 had lost only five seconds.', answer: ['eighty-one days', '81 days'] },
          ],
        },
      ],
    },

    /* ===================== PART 2 ===================== */
    {
      passage: {
        title: 'Talking Through Roots: Mycorrhizal Networks in Forest Ecology',
        paragraphs: [
          {
            label: 'A',
            text: `Beneath the leaf litter of almost any temperate or boreal forest lies an unseen biological architecture far denser than the branches overhead. In 1885, the German botanist Albert Bernhard Frank coined the term "mycorrhiza"—literally "fungus-root"—while investigating why truffle fungi flourished exclusively near oak and beech groves. Frank observed that forest trees seldom grow healthy roots on their own; instead, their root tips are sheathed or penetrated by microscopic fungal threads called hyphae that weave outward through mineral grains. In this ancient mutualistic exchange—dating back roughly 450 million years to the earliest land plants—trees supply fungi with photosynthetic sugars while fungal filaments mine tiny soil pores for phosphorus, nitrogen, and water far beyond the reach of bare roots. Botanists now classify these symbioses into two main structural forms: ectomycorrhizal fungi, which wrap tightly around the outer root tips of conifers and temperate hardwoods, and arbuscular mycorrhizae, which branch inside the root cells of most herbaceous plants and tropical trees.`,
          },
          {
            label: 'B',
            text: `Because a single fungal mycelium can colonize the roots of multiple neighbouring plants simultaneously, ecologists began asking whether underground links could connect entire stands of trees into shared resource pools. In 1997, forest ecologist Suzanne Simard and colleagues published an influential experiment in British Columbia using stable and radioactive carbon isotopes to trace resource movement between shaded Douglas fir seedlings and sunlit paper birch trees growing side by side in mixed plots. Measurable amounts of carbon travelled from birch to fir through shared ectomycorrhizal threads rather than open soil, prompting Simard and later popular writers to dub these underground fungal conduits the "wood-wide web."`,
          },
          {
            label: 'C',
            text: `Subsequent greenhouse and field studies documented additional forms of below-ground transfer across several plant families. Researchers working with David Read and others reported tiny movements of nitrogen, phosphorus, and even biochemical defence signals when one plant was attacked by aphids or defoliating caterpillars, enabling connected neighbours to elevate bitter defensive compounds before pests arrived. Simard further proposed that towering, long-lived "mother trees"—or hub trees—act as central nodes in forest networks, maintaining hundreds of fungal connections, selectively nurturing shaded kin seedlings with carbon surpluses, and guiding regeneration after timber harvest or drought.`,
          },
          {
            label: 'D',
            text: `As documentaries, museum exhibits, and best-selling books embraced the comforting metaphor of nurturing, communicative trees, however, a growing group of soil and mycorrhizal biologists cautioned that popular storytelling had far outrun experimental proof. In a rigorous 2023 synthesis published in Nature Ecology & Evolution, forest ecologists Justine Karst, Melanie Jones, and Jason Hoeksema—who collectively brought decades of mycorrhizal field research—systematically audited hundreds of published studies on common mycorrhizal networks (CMNs) and concluded that sweeping claims about cooperative, forest-wide intelligence rested on surprisingly thin and inconsistent empirical evidence. Their review did not dismiss the ecological importance of mycorrhizal associations, but it emphasised that popular accounts frequently blended laboratory demonstrations with untested assumptions about how intact, wild woodlands behave across different climates and soil types.`,
          },
          {
            label: 'E',
            text: `The authors highlighted several methodological bottlenecks. First, proving that two trees are physically linked by a continuous living fungal bridge underground—without severing delicate hyphae during excavation—is notoriously difficult in mature forests. Second, researchers frequently struggle to separate genuine transfers through fungal hyphae from ordinary nutrient diffusion through moist soil water or uptake by unattached microbes. In many field tests where mesh barriers blocked roots while allowing fungi through, seedlings connected to mature trees grew no better—and occasionally grew worse—than isolated seedlings due to fierce competition for scarce soil moisture.`,
          },
          {
            label: 'F',
            text: `Karst, Jones, and Hoeksema also uncovered a striking distortion in how scientists themselves cite existing work: "positive citation bias." Papers reporting supportive evidence of beneficial nutrient sharing via mycorrhizal networks were cited far more heavily than studies finding neutral, negligible, or harmful competitive effects. Over time, repeated selective citation created the false impression of settled consensus—even when the underlying data showed carbon transferred between trees often amounted to a tiny fraction of a seedling’s energy budget, or stayed locked inside fungal tissue rather than entering the recipient tree’s leaves.`,
          },
          {
            label: 'G',
            text: `Importantly, neither camp disputes that mycorrhizal fungi are indispensable to forest health; without fungal partners, most conifers and broadleaf trees struggle to survive on nutrient-poor soils. What contemporary forest ecology is refining is agency and scale. Rather than portraying trees as altruistic parents consciously distributing gifts to kin, many researchers view underground nutrient flows through the lens of fungal economics—fungi trading minerals to whichever hosts offer the richest carbon returns, shifting resources dynamically across patchy soils, and shaping forest regeneration through subtle, context-dependent trade-offs rather than fairy-tale cooperation. Advances in environmental DNA sequencing and long-term forest monitoring are now allowing ecologists to catalogue fungal diversity across entire landscapes and assess how these below-ground partnerships respond to warming temperatures and shifting rainfall patterns.`,
          },
        ],
      },
      groups: [
        {
          title: 'Questions 14–18',
          instruction: `Reading Passage 2 has seven paragraphs, A–G. Which paragraph contains the following information? Choose the correct letter, A–G.`,
          input: 'letter',
          options: letters('A', 'G'),
          questions: [
            { n: 14, text: 'Experimental difficulties in distinguishing fungal transport from ordinary movement of nutrients through soil water.', answer: ['E'] },
            { n: 15, text: 'The nineteenth-century origin of the scientific word describing fungus-root partnerships.', answer: ['A'] },
            { n: 16, text: 'How disproportionate referencing of encouraging studies distorted perception of scientific agreement.', answer: ['F'] },
            { n: 17, text: 'An alternative economic perspective framing fungi as self-interested traders rather than trees acting out of generosity.', answer: ['G'] },
            { n: 18, text: 'An isotope-tracking field study in Canada showing carbon moving between two tree species.', answer: ['B'] },
          ],
        },
        {
          title: 'Questions 19–22',
          instruction: `Look at the following statements (Questions 19–22) and the list of researchers below. Match each statement with the correct researcher(s), A–D.`,
          box: [
            'A  Albert Bernhard Frank',
            'B  Suzanne Simard',
            'C  David Read and colleagues',
            'D  Justine Karst, Melanie Jones, and Jason Hoeksema',
          ],
          input: 'letter',
          options: letters('A', 'D'),
          questions: [
            { n: 19, text: 'Suggested that old, large trees serve as central hubs supporting younger shaded trees.', answer: ['B'] },
            { n: 20, text: 'Found that connected plants could boost chemical defences after another plant suffered insect damage.', answer: ['C'] },
            { n: 21, text: 'Documented that scholarly citations favour studies showing network benefits while neglecting neutral or negative findings.', answer: ['D'] },
            { n: 22, text: 'First observed that forest trees rarely thrive without fungal threads coating or entering their roots.', answer: ['A'] },
          ],
        },
        {
          title: 'Questions 23–26',
          instruction: `Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 23, text: 'In a typical mycorrhizal partnership, trees furnish fungi with ________ while fungi extract scarce water and minerals.', answer: ['photosynthetic sugars', 'sugars'] },
            { n: 24, text: 'Critics note that excavating mature soil risks breaking fragile ________, making physical connections hard to verify.', answer: ['hyphae'] },
            { n: 25, text: 'In mesh-barrier field trials, linked seedlings sometimes fared poorly because mature trees outcompeted them for ________.', answer: ['soil moisture', 'moisture'] },
            { n: 26, text: 'Even when carbon reaches a neighbour’s roots, much of it may remain inside ________ rather than reaching the leaves.', answer: ['fungal tissue'] },
          ],
        },
      ],
    },

    /* ===================== PART 3 ===================== */
    {
      passage: {
        title: 'The Architecture of Attention: How Reading Medium Shapes Comprehension',
        intro: 'Psychologists and neuroscientists investigate whether reading on screens alters how deeply readers process complex texts.',
        paragraphs: [
          {
            label: 'A',
            text: `For more than five millennia, serious reading was anchored to physical artefacts—baked clay tablets, papyrus scrolls, folded parchment codices, and bound printed paper. Over the past two decades, however, vast quantities of academic, journalistic, legal, and workplace reading have migrated onto glowing backlit screens. Early educational commentators routinely assumed that text is text regardless of its delivery surface: once printed characters are decoded accurately by the eye, the medium presenting them should make little difference to deep comprehension or critical analysis. Yet a growing body of cognitive psychology, eye-tracking, and neuroimaging research suggests that the physical format of a text quietly shapes attention, spatial memory, and mental effort. This shift is historically unprecedented in both speed and scale: whereas the transition from hand-copied manuscripts to mass-printed books unfolded across several centuries, digital displays have reshaped everyday literacy—from primary classrooms to parliamentary briefings—within a single generation.`,
          },
          {
            label: 'B',
            text: `In 2018, educational psychologist Pablo Delgado and colleagues—Cristina Vargas, Rakefet Ackerman, and Ladislao Salmerón—published a landmark meta-analysis in Educational Research Review synthesizing 54 experimental studies conducted between 2000 and 2017 across more than 171,055 participants in multiple countries. Comparing identical texts read on paper versus digital screens, the researchers documented a small but statistically robust overall print advantage—widely termed the "screen inferiority effect." Crucially, the effect was not uniform across genres: whereas narrative fiction showed virtually no comprehension gap between formats, informational and expository texts—requiring readers to integrate dense arguments, retain technical details, and monitor understanding—consistently favoured paper. Notably, the studies included in the analysis spanned diverse age groups, languages, and display technologies—ranging from desktop monitors to e-readers—and controlled for text length and readability so that differences could be attributed to the reading medium itself rather than to disparities in prose complexity.`,
          },
          {
            label: 'C',
            text: `Two moderating patterns inside Delgado’s synthesis surprised educators and software designers alike. First, the print advantage widened substantially whenever participants read under strict time limits rather than at a comfortable, self-directed pace—suggesting that digital comprehension falters most sharply under cognitive pressure. Second, contrary to widespread expectations that younger "digital natives" raised alongside laptops, smartphones, and classroom tablets would naturally adapt and eliminate the gap, the screen inferiority effect grew slightly larger over the seventeen-year span studied. Simply spending more daily hours staring at screens did not automatically confer deeper analytical reading skills.`,
          },
          {
            label: 'D',
            text: `To explain why format influences thought, literacy scholar Maryanne Wolf points to neuroplasticity. Unlike spoken language, reading has no dedicated genetic blueprint; each reader’s brain constructs a reading circuit by repurposing neural regions evolved for vision, language, and object recognition. Wolf argues that screen habits—rapid scrolling, hyperlink scanning, and fragmented multitasking—train an efficient "skimming circuit" optimized for sampling keywords in seconds. While invaluable for triaging emails, that same habit can carry over unconsciously into serious academic reading, nudging readers to glide over subtle qualifications or logical transitions that demand slower reflection.`,
          },
          {
            label: 'E',
            text: `A complementary explanation centres on spatial cognition. Norwegian reading researcher Anne Mangen emphasizes that printed books offer tangible, three-dimensional landmarks: a passage sits near the top-left corner of a spread, while the thickness of pages held in each hand subconsciously signals how far a reader has progressed. Laboratory studies led by Mangen found that participants reading a mystery story in print reconstructed the chronological sequence of events significantly more accurately than those reading the same story on a screen—suggesting that fixed page layouts act as an external scaffold for mental mapping, whereas continuous vertical scrolling blurs spatial anchors. Many readers recognise this phenomenon informally when they recall that a crucial quotation appeared near the bottom of a right-hand page, even before retrieving its exact wording—a form of incidental spatial encoding that depends on the stable geometry of a physical book.`,
          },
          {
            label: 'F',
            text: `Metacognitive calibration—how accurately people judge their own understanding—may be just as critical. Psychologists Rakefet Ackerman and Morris Goldsmith observed that learners reading on screens tend to overestimate how well they have mastered a text compared with paper readers, a distortion known as "screen overconfidence." Because digital screens are strongly associated in daily life with effortless entertainment, quick chats, and rapid browsing, readers appear to bring lower mental stamina and shallower self-testing to screen-based study unless explicitly prompted to slow down.`,
          },
          {
            label: 'G',
            text: `Crucially, researchers warn against nostalgic technophobia. Follow-up classroom interventions show that the screen gap shrinks markedly when digital readers are taught active self-regulation strategies—such as pausing after each section to summarize main claims from memory, annotating passages deliberately, or disabling notifications—and when digital interfaces use paginated views rather than endless scrolling. Paper holds no magical monopoly on deep thought; rather, print naturally slows our pace and anchors our spatial memory, whereas digital reading demands conscious design and metacognitive discipline to achieve the same depth.`,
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
            { n: 27, text: 'In Delgado’s meta-analysis, reading fictional stories on paper offered a large advantage over reading them on screens.', answer: ['NO'] },
            { n: 28, text: 'The screen inferiority effect observed in studies disappeared among younger generations accustomed to digital devices.', answer: ['NO'] },
            { n: 29, text: 'Maryanne Wolf believes the skimming habits formed online are entirely harmful and have no practical value.', answer: ['NO'] },
            { n: 30, text: 'Anne Mangen’s research indicates that fixed physical page layouts help readers organize events in memory.', answer: ['YES'] },
            { n: 31, text: 'Most university students currently prefer printed textbooks to digital versions for exam preparation.', answer: ['NOT GIVEN'] },
          ],
        },
        {
          title: 'Questions 32–35',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            32: abcd(
              'Paper outperformed screens primarily on dense informational texts rather than stories.',
              'Digital screens improved comprehension whenever time limits were strict.',
              'Participants remembered fewer facts from paper when reading at their own pace.',
              'The print advantage vanished entirely in studies conducted after 2010.',
            ),
            33: abcd(
              'Humans inherit a specialized brain area genetically pre-wired exclusively for reading.',
              'Frequent online scanning can condition readers to rush past complex logical steps.',
              'Hyperlinks always strengthen readers’ retention of main arguments.',
              'Visual brain regions are unrelated to how reading circuits develop.',
            ),
            34: abcd(
              'Screen readers typically underestimate how well they understood a passage.',
              'Daily habits with fast digital media can reduce readers’ mental effort on screens.',
              'Paper readers rarely bother testing their own comprehension while studying.',
              'Printed books prevent overconfidence solely because of their heavier weight.',
            ),
            35: abcd(
              'Digital devices should be banned from university libraries and classrooms.',
              'Deep comprehension on screens is impossible regardless of reading strategy.',
              'Structured pacing, active summarizing, and paginated layouts can narrow the screen gap.',
              'Disabling notifications makes paper books unnecessary for young learners.',
            ),
          },
          questions: [
            { n: 32, text: 'What was a key finding of Delgado’s 2018 meta-analysis in Paragraph B?', answer: ['A'] },
            { n: 33, text: 'What does Maryanne Wolf argue in Paragraph D about reading circuits?', answer: ['B'] },
            { n: 34, text: 'According to Paragraph F, why does "screen overconfidence" arise?', answer: ['B'] },
            { n: 35, text: 'What conclusion does the writer reach in Paragraph G?', answer: ['C'] },
          ],
        },
        {
          title: 'Questions 36–40',
          instruction: `Complete each sentence with the correct ending, A–G, from the box below.`,
          box: [
            'A  overlooks qualifying clauses and subtle argument shifts.',
            'B  removes tactile cues that help map text structure.',
            'C  widens the comprehension advantage of printed pages.',
            'D  eliminates the need for any spatial memory during study.',
            'E  helps readers reconstruct the order of narrative events.',
            'F  prompts digital learners to verify how much they actually retain.',
            'G  determines whether narrative stories are emotionally engaging.',
          ],
          input: 'letter',
          options: letters('A', 'G'),
          questions: [
            { n: 36, text: 'Imposing strict time pressure during reading tasks', answer: ['C'] },
            { n: 37, text: 'Applying a rapid keyword-skimming habit to complex prose often', answer: ['A'] },
            { n: 38, text: 'Continuous vertical scrolling on digital interfaces', answer: ['B'] },
            { n: 39, text: 'Having fixed left-and-right page boundaries in print', answer: ['E'] },
            { n: 40, text: 'Pausing at the end of sections to summarize key points from memory', answer: ['F'] },
          ],
        },
      ],
    },
  ],
};

export const VARIANT_3 = READING_VARIANT_3;
