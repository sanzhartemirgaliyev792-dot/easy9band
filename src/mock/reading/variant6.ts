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

export const READING_VARIANT_6: ReadingVariant = {
  id: 'v6',
  title: 'Academic Reading — Variant 6',
  durationMinutes: 60,
  parts: [
    /* ===================== PART 1 ===================== */
    {
      passage: {
        title: 'Before GPS: The Great Trigonometrical Survey of India',
        paragraphs: [
          {
            text: `In April 1802, British infantry officer and mathematician William Lambton stretched a heavy hundred-foot steel chain across flat sandy ground near Madras (modern Chennai), shielding each delicate link inside wooden coffers and checking five mercury thermometers whenever tropical sunlight warmed the metal. That meticulous twelve-kilometre baseline marked the opening step of the Great Trigonometrical Survey of India—a monumental seventy-year endeavour to map an entire subcontinent and determine Earth’s precise elliptical curvature using nothing more than spherical geometry, brass optics, and relentless human endurance. Funded initially by the East India Company to produce reliable maps for administration, road-building, and coastal navigation, the undertaking also promised to settle a long-standing European scientific debate over how markedly Earth flattens toward the poles.`,
          },
          {
            text: `Rather than dragging measuring chains across dense jungles, monsoon-swollen rivers, and sheer granite cliffs, surveyors relied on geometric triangulation. Once a single baseline’s length was known to the fraction of an inch, engineers sighted a distant hilltop cairn or masonry tower from both ends, measuring horizontal and vertical angles with a precision theodolite to compute the remaining triangle sides trigonometrically. Each solved side then became the base of the next triangle, marching a rigid chain of invisible geometry thousands of kilometres northward toward the Himalayas and Afghanistan. To guard against mechanical wear or human slip-ups, observers rotated the instrument’s circular scale and repeated each sighting dozens of times, logging every reading in leather-bound field books before computing the triangle’s geometry.`,
          },
          {
            text: `Success hinged on optical instruments of unprecedented scale and mechanical delicacy. In 1830, Lambton’s successor, George Everest, commissioned London instrument-maker William Troughton to build the Great Theodolite—a brass marvel spanning thirty-six inches across its graduated horizontal circle and weighing roughly half a ton. Carried through crocodile-infested swamps and mountain passes in padded crates slung between teams of bearers, the instrument could resolve horizontal angles to less than a single arcsecond—equivalent to spotting the width of a small coin from several kilometres away. Moving such fragile apparatus across the subcontinent required travelling camps of bullock carts, elephants, and skilled mechanics who built level masonry plinths at every station and shielded polished lenses from monsoon humidity.`,
          },
          {
            text: `Operating across north India’s vast Gangetic plain posed a subtler obstacle: because the ground lay dead flat and shrouded in monsoon haze or shimmering heat distortion, distant landmarks vanished below the horizon. Everest ordered the construction of fifty-foot brick observation towers spaced miles apart and shifted sighting work to cool, clear nights. Teams flashed bright magnesium "blue lights" by night and aimed sunlight with mirrored heliostats by day, compensating mathematically for atmospheric refraction—the bending of light rays through layers of warm and cold air.`,
          },
          {
            text: `Just as punishing as optical distortion was the toll on human crews. Surveyors spent months trekking through malarial wetlands in the Terai foothills bordering Nepal—forbidden by political treaties from entering Nepal itself—while felling timber corridors solely to clear lines of sight. Fever, tigers, and monsoon floods claimed dozens of surveyors and porters every decade, forcing teams to calibrate instruments with hands shaking from recurrent malaria. Fieldwork followed a rigid seasonal rhythm: once torrential summer rains obscured distant horizons and flooded supply tracks, surviving parties withdrew to regional headquarters to reconcile their ledgers and repair weathered equipment.`,
          },
          {
            text: `Because British surveyors could not climb Himalayan summits inside Nepal, high peaks had to be measured remotely from lowland stations more than a hundred miles away. In 1849, field officers recorded sightings of an unremarkable snow dome catalogued simply as Peak XV. Back in the Calcutta computing office, Bengali mathematician Radhanath Sikdar—head "chief computer" trained in spherical trigonometry—spent months cross-checking observations from six separate stations, correcting each angle for atmospheric refraction and Earth’s curvature. In 1852, Sikdar walked into the Surveyor General’s office to announce that Peak XV was the highest mountain on Earth, calculated at exactly 29,000 feet—though officials later published the figure as 29,002 feet so readers would not assume it was a rounded guess.`,
          },
          {
            text: `Yet the survey yielded an unexpected geophysical discovery unrelated to mountain heights. When surveyors compared astronomical latitudes (measured using star angles against a hanging plumb bob) with trigonometric latitudes computed southward from the Himalayas, the two numbers disagreed slightly. Mathematician John Henry Pratt calculated that the immense rock mass of the Himalayas ought to pull plumb bobs even harder toward the mountains than the modest deflection actually observed. Even a minute sideways tilt in a plumb line translated into hundreds of metres of error on a finished map, puzzling surveyors who had already eliminated every known mechanical flaw from their instruments.`,
          },
          {
            text: `In 1855, Astronomer Royal George Biddell Airy solved that discrepancy by proposing that colossal mountain ranges do not sit atop Earth’s crust like extra bricks on a rigid floor; instead, tall peaks possess deep, buoyant low-density "roots" floating inside denser mantle rock beneath—a balance later named isostasy. Born as an imperial mapping project, the Great Trigonometrical Survey thus accidentally revealed how Earth’s continents float and balance above its interior.`,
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
            { n: 1, text: 'William Lambton’s team measured temperature changes along their steel chain to account for thermal expansion.', answer: ['TRUE'] },
            { n: 2, text: 'Triangulation required teams to drag steel chains physically across every mountain and river along the route.', answer: ['FALSE'] },
            { n: 3, text: 'George Everest personally crafted the thirty-six-inch Great Theodolite in his Calcutta workshop.', answer: ['FALSE'] },
            { n: 4, text: 'Observation towers on the Gangetic plain helped surveyors sight signals above heat haze and flat terrain.', answer: ['TRUE'] },
            { n: 5, text: 'Political agreements allowed British surveyors to climb Peak XV directly in 1849.', answer: ['FALSE'] },
            { n: 6, text: 'Officials added two feet to Radhanath Sikdar’s 29,000-foot calculation purely to avoid looking like an imprecise estimate.', answer: ['TRUE'] },
            { n: 7, text: 'Radhanath Sikdar later accompanied George Airy to London to publish papers on Earth’s crust.', answer: ['NOT GIVEN'] },
          ],
        },
        {
          title: 'Questions 8–13',
          instruction: `Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 8, text: '1802 start: Lambton measured a ________ baseline near Madras using a steel chain inside wooden boxes.', answer: ['twelve-kilometre', '12-kilometre', 'twelve kilometre', '12 kilometre', '12 km'] },
            { n: 9, text: 'Precision instrument: the Great Theodolite weighed roughly half a ________ and resolved horizontal angles below one arcsecond.', answer: ['ton', 'half a ton'] },
            { n: 10, text: 'Signalling gear: teams used glowing magnesium lights by night and mirrored ________ by day.', answer: ['heliostats'] },
            { n: 11, text: 'Optical adjustments: calculators corrected distant angles for Earth’s curvature and ________.', answer: ['atmospheric refraction', 'refraction'] },
            { n: 12, text: 'Peak XV calculations: Radhanath Sikdar combined angle measurements taken from ________ separate stations.', answer: ['six', '6'] },
            { n: 13, text: 'Geophysical breakthrough (1855): George Airy explained gravitational anomalies via buoyant mountain ________, a balance called isostasy.', answer: ['roots'] },
          ],
        },
      ],
    },

    /* ===================== PART 2 ===================== */
    {
      passage: {
        title: 'The Microbiome of the Built Environment: Rewilding Indoor Spaces',
        paragraphs: [
          {
            label: 'A',
            text: `Modern urbanites spend roughly ninety percent of their lives indoors—surrounded by sealed double-glazed windows, painted drywall, seamless vinyl flooring, and mechanically filtered air. For more than a century after Louis Pasteur’s germ theory revolutionized public sanitation and saved millions from waterborne plagues, modern architectural design treated microbes almost exclusively as enemies to be scrubbed away with chlorine bleach, alcohol sprays, and sterile synthetic surfaces. Yet over the past fifteen years, high-throughput DNA sequencing has revealed that buildings harbour complex microbial ecosystems of their own—and that hyper-sanitized interiors can carry unexpected biological costs. Whereas earlier microbiologists could examine only the tiny fraction of organisms capable of growing on laboratory agar plates, genetic sequencing profiles entire communities directly from dust and air filters, showing how ventilation, humidity, and building materials shape invisible indoor life.`,
          },
          {
            label: 'B',
            text: `To observe how an indoor microbiome assembles from scratch, microbial ecologist Jack Gilbert and colleagues launched the Hospital Microbiome Project at the University of Chicago, collecting over ten thousand swabs from floors, bedrails, air ducts, nurse stations, staff hands, and patient skin before and throughout the first year after a brand-new hospital pavilion opened in 2013. Before patients arrived, the gleaming wards held sparse environmental bacteria typical of outdoor soil and air. Within twenty-four hours of opening, human skin microbes—notably Staphylococcus and Streptococcus—rapidly colonized surfaces, while patients’ skin microbiomes began acquiring strains residing in their rooms. Because the researchers sampled the same wards repeatedly across changing seasons, they could also track how room communities shifted whenever a ward was vacated, cleaned, and assigned to a newly admitted occupant.`,
          },
          {
            label: 'C',
            text: `More troublingly, research by microbiologists including Hans-Peter Horz and colleagues comparing heavily disinfected intensive-care units with less aggressively scrubbed residential spaces revealed a striking paradox of extreme sterility. Broad-spectrum chemical cleaners eliminate benign, competing environmental microbes while leaving behind trace chemical residues and hardier survivors. Deprived of ecological competition for space and nutrients, opportunistic bacteria inside sterile corridors frequently enrich for mobile genes conferring resistance to both clinical antibiotics and hospital disinfectants—demonstrating that trying to wage total war on indoor microbes can inadvertently breed tougher pathogens. In less heavily treated settings, by contrast, a crowded mosaic of harmless environmental organisms occupies surface niches and consumes available trace nutrients, making it far harder for any single hardy strain to dominate.`,
          },
          {
            label: 'D',
            text: `Outside clinics, Finnish ecologist Ilkka Hanski and public-health researchers proposed the "biodiversity hypothesis" to explain surging rates of asthma, eczema, inflammatory bowel disorders, and allergic disease across industrialized cities. During human evolution, infant immune systems calibrated themselves through constant daily contact with diverse, harmless bacteria, fungi, and plant-derived microbes found in rich soil, forest litter, and livestock. When concrete, asphalt, and indoor isolation sever that early microbial education, developing immune cells lack the regulatory signals needed to distinguish harmless pollen or food proteins from genuine infectious threats. Across the twentieth century, rapid urbanisation, smaller households, and paved housing estates transformed daily surroundings within just a few generations—far more swiftly than human physiology could adjust to such abrupt ecological isolation.`,
          },
          {
            label: 'E',
            text: `Testing that hypothesis experimentally required moving beyond observational surveys. In 2020, Finnish environmental scientist Marja Roslund and colleagues at the University of Helsinki published the first controlled human biodiversity intervention in Science Advances. Working across ten urban daycare centres in Finland with seventy-five children aged three to five, the researchers transformed standard gravel-and-asphalt play yards at four centres by installing natural forest floor—bringing in woodland soil, moss, dwarf heather, and blueberry turf—for twenty-eight days while leaving control yards unchanged and comparing both against nature-oriented daycares whose pupils visited real forests daily. Throughout the trial, staff kept meal plans and indoor routines comparable across all participating centres so that differences in outdoor ground cover could be evaluated without confounding lifestyle shifts.`,
          },
          {
            label: 'F',
            text: `After just four weeks of playing roughly ninety minutes a day on imported forest turf, children in the rewilded urban daycares showed striking biological shifts. Their skin microbiota diversified substantially—marked by sharp gains in Gammaproteobacteria, a soil-dwelling bacterial class linked to immune tolerance—closely matching children who visited forests every day. Blood tests simultaneously revealed elevated plasma levels of anti-inflammatory signalling molecule TGF-beta 1, higher proportions of regulatory T cells that restrain autoimmune overreactions, and a healthier balance between anti-inflammatory and inflammatory cytokines.`,
          },
          {
            label: 'G',
            text: `Architects and hospital engineers are cautious, however, not to mistake microbial diversity for a licence to abandon hygiene. Pathogens in surgical suites, food kitchens, and immunocompromised wards still require strict targeted disinfection and handwashing. Rather than indiscriminate sterilization everywhere, researchers envision "probiotic architecture": porous clay plasters, untreated timber, natural cross-ventilation where outdoor air quality permits, and biodiverse school courtyards that restore beneficial ecological competition indoors while keeping targeted sanitation focused strictly where infection risks genuinely demand it. Translating those principles into mainstream construction will require close collaboration between building-standards committees, landscape designers, and microbial ecologists to verify that natural finishes remain durable, affordable, and practical across varied climates.`,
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
            { n: 14, text: 'Blood-test measurements showing beneficial shifts in immune-regulating cells after a four-week trial.', answer: ['F'] },
            { n: 15, text: 'An explanation of why aggressive chemical cleaning can select for drug-resistant indoor bacteria.', answer: ['C'] },
            { n: 16, text: 'A tracking study documenting how human skin bacteria rapidly take over a newly opened medical building.', answer: ['B'] },
            { n: 17, text: 'A warning that surgical rooms and high-risk hospital areas still require strict disinfection.', answer: ['G'] },
            { n: 18, text: 'The evolutionary argument linking reduced soil contact in cities to rising childhood allergies.', answer: ['D'] },
            { n: 19, text: 'Details of how researchers modified existing urban playground surfaces for an experiment in Finland.', answer: ['E'] },
          ],
        },
        {
          title: 'Questions 20–23',
          instruction: `Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 20, text: 'City residents spend nearly ________ of their time indoors, largely isolated from outdoor soil microbes.', answer: ['ninety percent', '90%', '90 percent'] },
            { n: 21, text: 'In Chicago, microbes typical of ________ occupied surfaces within one day of the new hospital opening.', answer: ['human skin'] },
            { n: 22, text: 'According to the ________, early exposure to varied environmental microbes trains immune cells not to overreact.', answer: ['biodiversity hypothesis'] },
            { n: 23, text: 'In Finland, adding woodland turf boosted skin ________, a bacterial group associated with immune balance.', answer: ['Gammaproteobacteria'] },
          ],
        },
        {
          title: 'Questions 24–26',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            24: abcd(
              'Killing harmless competing microbes leaves hardy resistant strains room to dominate.',
              'Cleaners should be replaced by forest soil inside operating theatres.',
              'Intensive-care units contain fewer resistant genes than ordinary homes.',
              'Antibiotics work better when applied directly to vinyl flooring.',
            ),
            25: abcd(
              'Children required an entire school year indoors before immune changes appeared.',
              'Asphalt control yards produced identical blood changes to forest-floor yards.',
              'Blood markers declined sharply among children who touched moss and soil.',
              'Ninety minutes of daily contact with imported woodland turf matched daily forest visits.',
            ),
            26: abcd(
              'Banning all disinfectants from public schools and hospitals.',
              'Combining natural materials and biodiverse yards with targeted hygiene in high-risk zones.',
              'Replacing every sealed building immediately with open-air tents.',
              'Requiring hospital patients to garden outdoors immediately after surgery.',
            ),
          },
          questions: [
            { n: 24, text: 'What paradox does Hans-Peter Horz’s research highlight in Paragraph C?', answer: ['A'] },
            { n: 25, text: 'What did Marja Roslund’s Finnish trial demonstrate in Paragraphs E and F?', answer: ['D'] },
            { n: 26, text: 'What future approach does "probiotic architecture" advocate in Paragraph G?', answer: ['B'] },
          ],
        },
      ],
    },

    /* ===================== PART 3 ===================== */
    {
      passage: {
        title: 'Why Experts Disagree: Noise, Bias and Structured Judgement',
        intro: 'Behavioural decision science separates systematic bias from random variability—and tests how structured rules curb costly errors.',
        paragraphs: [
          {
            label: 'A',
            text: `When experienced professionals of comparable training evaluate identical cases—two veteran radiologists reading the same chest X-ray, two insurance underwriters pricing an identical factory policy, or two criminal judges sentencing defendants with identical prior records—institutions and society naturally expect them to reach roughly similar conclusions. Yet decades of empirical field audits reveal staggering inconsistency. In a landmark audit of American insurance underwriters, senior executives estimated that colleagues’ pricing quotes for the exact same commercial risk would vary by around ten percent; empirical testing across hundreds of files showed the median gap exceeded fifty-five percent. Such wide discrepancies are rarely harmless quirks: in commercial settings they translate into underpriced liabilities or lost clients, while in public institutions they quietly undermine confidence that comparable cases receive comparable treatment.`,
          },
          {
            label: 'B',
            text: `Psychologist Daniel Kahneman, strategy scholar Olivier Sibony, and legal theorist Cass Sunstein draw a sharp analytical distinction between two distinct sources of human error: bias and noise. Imagine a team of competitive archers aiming at a distant target. If every arrow lands five centimetres to the left of the bullseye in a tight cluster, the team suffers from bias—a consistent, directional pull caused by a misaligned sight or shared psychological prejudice. If arrows scatter widely above, below, left, and right of the bullseye with no shared direction at all, the team exhibits noise: unwanted random variability in professional judgements that ought to agree. In everyday organisational life, the two errors frequently coexist: a team’s judgements may lean consistently to one side of the mark while simultaneously fanning out unpredictably around that off-centre cluster.`,
          },
          {
            label: 'C',
            text: `Noise proves far harder to spot inside organizations than bias precisely because its opposing errors cancel out on average. A hospital board reviewing annual mortality rates or an appellate panel reviewing average sentence lengths sees a reassuringly stable statistical mean, completely unaware that individual patients or defendants faced wildly divergent outcomes depending solely on which specialist happened to be on duty—or even transient "occasion noise" such as afternoon fatigue, skipped meals, sporting outcomes, or unexpected outdoor temperatures on the morning a high-stakes decision was made. Because institutions seldom conduct blind audits in which multiple specialists evaluate the same anonymised case independently, this hidden lottery typically remains invisible until a formal review or external study brings it to light.`,
          },
          {
            label: 'D',
            text: `Long before modern machine learning, psychologist Paul Meehl provoked fierce resistance in 1954 by auditing twenty clinical studies comparing trained psychiatrists, admissions officers, and parole boards against simple arithmetic formulas weighting basic background predictors. Across virtually every domain—from predicting university grades to diagnosing psychiatric conditions and forecasting criminal recidivism—mechanical formulas matched or outperformed experienced human experts. Subsequent work by Robyn Dawes demonstrated that even simple linear checklists with equal unit weights frequently beat clinical intuition, not because formulas grasp deeper psychology, but because they apply the exact same criteria consistently without fatigue or distraction. Human decision-makers, by contrast, tend to improvise—assigning heavy weight to a vivid anecdote in one file and overlooking the same factor in the next—which introduces erratic swings that erode predictive accuracy.`,
          },
          {
            label: 'E',
            text: `Where formal formulas are impractical—such as geopolitical forecasting or complex strategic hiring—political scientist Philip Tetlock’s multi-year tournaments uncovered how top human forecasters ("superforecasters") minimize noise without computers. Rather than trusting gut impressions or crafting dramatic narratives, high performers began with the "outside view"—checking statistical base rates for how often similar events historically occurred—before nudging probabilities upward or downward in small increments as fresh evidence arrived, and actively testing reasons their own thesis might fail. Many also maintained personal track records, reviewing past estimates against real outcomes to calibrate whether events they judged seventy percent likely actually occurred roughly seven times out of ten.`,
          },
          {
            label: 'F',
            text: `Crucially, cognitive psychologists stress that "decision hygiene"—preventive procedures for reducing noise—differs fundamentally from simply telling experts to "try harder" or attend bias workshops. When hiring panels hold open group discussions immediately after an interview, a vocal senior colleague routinely anchors everyone else’s impression, creating false consensus without improving accuracy. Structured protocols instead require panellists to score predefined job dimensions independently on paper before any discussion begins, preserving genuine diversity of independent signals. Breaking an overall assessment into distinct, concrete sub-questions also curbs the "halo effect", preventing a striking first impression in a single area from spilling over and colouring every subsequent rating.`,
          },
          {
            label: 'G',
            text: `Resistant practitioners often object that structured rubrics strip away nuanced human empathy and professional dignity, reducing complex lives to cold boxes. Yet Kahneman, Sibony, and Sunstein turn that objection on its head: when a defendant’s liberty or a patient’s diagnosis swings by years or months simply because of which desk received the file—or whether an evaluator skipped lunch—unchecked intuition is neither humane nor fair. Bringing quiet discipline to judgement does not replace expertise; it protects expertise from its own hidden randomness.`,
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
            { n: 27, text: 'Insurance executives accurately predicted how widely their colleagues’ risk quotes varied from one another.', answer: ['NO'] },
            { n: 28, text: 'Reviewing institutional averages often hides severe random inconsistency in individual expert decisions.', answer: ['YES'] },
            { n: 29, text: 'Paul Meehl’s 1954 findings were immediately welcomed by clinical psychiatrists across American universities.', answer: ['NO'] },
            { n: 30, text: 'Philip Tetlock’s top forecasters refused to adjust their probability estimates once an initial base rate was chosen.', answer: ['NO'] },
            { n: 31, text: 'Criminal sentencing disparities are larger in European courts than in American federal courts.', answer: ['NOT GIVEN'] },
          ],
        },
        {
          title: 'Questions 32–36',
          instruction: `Complete each sentence with the correct ending, A–G, from the box below.`,
          box: [
            'A  allows an outspoken senior member to sway independent opinions.',
            'B  removes all systemic errors caused by misaligned prejudice.',
            'C  outperformed subjective human experts mainly through steady consistency.',
            'D  scatters individual judgements widely without leaning in one direction.',
            'E  protects independent evaluations before group discussion occurs.',
            'F  measures historical frequency before weighing unique case details.',
            'G  eliminates occasion noise by lengthening each judicial hearing.',
          ],
          input: 'letter',
          options: letters('A', 'G'),
          questions: [
            { n: 32, text: 'Unlike directional bias, random decision noise', answer: ['D'] },
            { n: 33, text: 'In Meehl and Dawes’s studies, simple statistical formulas', answer: ['C'] },
            { n: 34, text: 'Adopting an "outside view" during geopolitical forecasting', answer: ['F'] },
            { n: 35, text: 'Holding immediate open debate in a hiring committee often', answer: ['A'] },
            { n: 36, text: 'Having evaluators score predefined criteria separately first', answer: ['E'] },
          ],
        },
        {
          title: 'Questions 37–40',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            37: abcd(
              'Directional bias always creates larger errors than random noise.',
              'Noise is easier to detect in summary averages than bias.',
              'Bias shifts decisions systematically one way, whereas noise scatters them unpredictably.',
              'Only inexperienced trainees suffer from occasion noise.',
            ),
            38: abcd(
              'Formulas understand subtle emotional context better than psychiatrists.',
              'Simple weighting rules apply criteria uniformly without fatigue or mood swings.',
              'Dawes proved complex non-linear neural nets were necessary in 1954.',
              'Experts ignored arithmetic formulas because they took hours to compute.',
            ),
            39: abcd(
              'They rely primarily on dramatic personal stories about key leaders.',
              'They rely on group brainstorming before recording any personal estimate.',
              'They avoid using historical statistics because every political event is unique.',
              'They update baseline probabilities gradually as new facts emerge and consider counter-arguments.',
            ),
            40: abcd(
              'Reducing random variability makes professional judgement fairer and more reliable.',
              'Structured rubrics completely replace human empathy with automated software.',
              'Unstructured intuition guarantees fairer outcomes for patients and defendants.',
              'Professionals refuse to adopt checklists unless financial bonuses are offered.',
            ),
          },
          questions: [
            { n: 37, text: 'How do Kahneman, Sibony, and Sunstein distinguish bias from noise in Paragraphs B and C?', answer: ['C'] },
            { n: 38, text: 'Why did simple linear models beat clinical intuition in Paragraph D?', answer: ['B'] },
            { n: 39, text: 'How do Tetlock’s "superforecasters" form predictions in Paragraph E?', answer: ['D'] },
            { n: 40, text: 'What is the writer’s main conclusion in Paragraph G?', answer: ['A'] },
          ],
        },
      ],
    },
  ],
};

export const VARIANT_6 = READING_VARIANT_6;
