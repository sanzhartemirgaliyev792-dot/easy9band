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

export const READING_VARIANT_1: ReadingVariant = {
  id: 'v1',
  title: 'Academic Reading — Variant 1',
  durationMinutes: 60,
  parts: [
    /* ===================== PART 1 ===================== */
    {
      passage: {
        title: 'The Forgotten Oasis: How the Garamantes Farmed the Ancient Sahara',
        paragraphs: [
          {
            text: `To modern travellers crossing the Fezzan desert in southwestern Libya—hundreds of kilometres of scorching gravel plains and towering sand dunes—the central Sahara looks profoundly inhospitable to permanent urban life. Classical Greek and Roman writers largely reinforced that impression: the fifth-century BCE historian Herodotus briefly dismissed the region’s inhabitants, the Garamantes, as elusive nomads chasing desert ostriches and raiding coastal caravans. Yet half a century of desert excavation has overturned that caricature, revealing an indigenous African civilization that engineered towns, trade routes, and lush irrigated farms across the hyper-arid Sahara for roughly a thousand years. The gulf between the ancient accounts and the material record is a reminder of how much of the history of the region was written by outsiders who rarely, if ever, ventured far beyond the Mediterranean coast, and who tended to describe distant peoples in terms of what they lacked rather than what they had achieved.`,
          },
          {
            text: `Systematic archaeological fieldwork initiated by British archaeologist Charles Daniels in the 1960s, and later expanded dramatically by David Mattingly and international teams from the University of Leicester using satellite imagery and radiocarbon dating, uncovered dense clusters of mud-brick settlements along the Wadi al-Ajal valley. At its height between 100 BCE and 400 CE, the Garamantian heartland supported dozens of fortified villages and a capital city at Garama boasting stone temples, public baths, and workshops smelting imported copper and iron. Much of this work was slow and painstaking. Mud-brick walls erode rapidly once exposed to wind-blown sand, and many structures now survive only as low, weathered mounds that can be difficult to distinguish from natural features on the ground, so that the full extent of a settlement often became clear only when field observations were combined with images taken from above.`,
          },
          {
            text: `Farming in a landscape receiving barely ten millimetres of annual rainfall required an audacious hydraulic solution. Below the desert floor lay vast reserves of "fossil water"—non-renewable aquifers trapped beneath sandstone layers since wetter prehistoric millennia. To bring that subterranean water to sunlit fields without modern pumps, Garamantian engineers dug hundreds of sloping underground tunnels known locally as foggaras, inspired by Persian qanat technology yet adapted ingeniously to Saharan geology.`,
          },
          {
            text: `Constructing a single foggara demanded extraordinary labour and geometric precision. Crews sank vertical access shafts spaced every ten to twenty metres along a straight line from elevated gravel escarpments down toward low-lying valley fields, then connected their bases with gently inclined galleries up to five kilometres long. Satellite surveys by Mattingly and Martin Sterry mapped over 600 distinct foggara channels—spanning more than two thousand kilometres of underground excavation—ventilated and maintained through thousands of circular spoil rings still visible from orbit today.`,
          },
          {
            text: `Once groundwater emerged softly into surface ditches, Garamantian farmers cultivated an unexpectedly diverse agricultural calendar. Archaeobotanical sieving of ancient middens and desiccated dung revealed Mediterranean winter crops such as bread wheat, barley, olives, figs, and grapes grown alongside heat-tolerant sub-Saharan summer staples including sorghum, pearl millet, and cotton—all shaded beneath canopies of date palms that slowed surface evaporation. Combining crops from two very different climatic traditions meant that fields could be kept productive for much of the year, spreading both the demands of cultivation and the rewards of the harvest more evenly across the seasons.`,
          },
          {
            text: `Agricultural surplus fuelled long-distance commerce linking Mediterranean Roman ports with sub-Saharan West Africa. Excavated tombs near Garama contain finely blown Roman glassware, fine North African red-slip pottery, and wine amphorae exchanged for Saharan carnelian gemstones, desert salt, ivory, and enslaved captives. Rather than living at Rome’s passive periphery, the Garamantes acted as indispensable middlemen controlling central Saharan oases. Their position allowed them to regulate the movement of caravans through the desert, and their dealings with the Roman provinces to the north appear to have alternated between occasional episodes of open hostility and much longer phases of diplomatic and commercial cooperation.`,
          },
          {
            text: `That hydraulic prosperity nonetheless carried steep social and ecological costs. Excavating and clearing silt from kilometres of narrow, unlined tunnels was exhausting, dangerous work; bioarchaeological skeletons from Garamantian cemeteries show severe spinal compression and bone wear consistent with forced captive labour. Worse still, foggaras relied on gravity flow from finite fossil aquifers whose water tables dropped gradually century after century. Similar patterns have been observed in other societies that have depended on non-renewable groundwater, where an apparent abundance in the short term has concealed a steady decline that becomes obvious only once it is too late to reverse.`,
          },
          {
            text: `By the fifth and sixth centuries CE, declining groundwater levels forced engineers to deepen tunnels repeatedly before abandoning channel after channel. As irrigated fields shrank, Garama contracted into smaller mud-brick hamlets reliant on shallow shaduf bucket-lifts until desert trade shifted eastward. Yet the surviving foggara lines remain a vivid monument to ancient dryland ingenuity—proving that thriving cities once bloomed where only barren dunes appear today.`,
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
            { n: 1, text: 'Classical writer Herodotus portrayed the Garamantes as settled engineers of major desert cities.', answer: ['FALSE'] },
            { n: 2, text: 'Fieldwork by Charles Daniels and David Mattingly revealed mud-brick towns and metal workshops at Garama.', answer: ['TRUE'] },
            { n: 3, text: 'The underground water tapped by Garamantian foggaras was replenished every year by heavy winter rains.', answer: ['FALSE'] },
            { n: 4, text: 'Aerial and satellite surveys identified over two thousand kilometres of Garamantian underground channels.', answer: ['TRUE'] },
            { n: 5, text: 'Roman engineers travelled personally to Garama to instruct local workers in building public baths.', answer: ['NOT GIVEN'] },
            { n: 6, text: 'Skeletal evidence from cemeteries suggests physically gruelling tunnel labour was carried out by captives.', answer: ['TRUE'] },
          ],
        },
        {
          title: 'Questions 7–13',
          instruction: `Complete the notes below. Choose NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 7, text: 'Climate challenge: the Wadi al-Ajal valley receives roughly ________ of rain per year.', answer: ['ten millimetres', '10 millimetres', '10 mm'] },
            { n: 8, text: 'Water source: engineers tapped ancient underground reserves known as ________.', answer: ['fossil water'] },
            { n: 9, text: 'Tunnel design: vertical ________ were dug every 10–20 metres and linked below ground.', answer: ['access shafts', 'shafts'] },
            { n: 10, text: 'Crop protection: ________ canopies helped shade summer crops and reduce evaporation.', answer: ['date palms', 'date palm'] },
            { n: 11, text: 'Trade goods: the Garamantes traded desert salt, ivory, and ________ gemstones for Roman glassware.', answer: ['carnelian'] },
            { n: 12, text: 'Later adaptation: after gravity tunnels dried up, shrinking hamlets drew water with shallow ________ lifts.', answer: ['shaduf'] },
            { n: 13, text: 'Peak timeline: Garamantian urban life flourished most strongly between 100 BCE and ________.', answer: ['400 CE'] },
          ],
        },
      ],
    },

    /* ===================== PART 2 ===================== */
    {
      passage: {
        title: 'The Return of Life to Bare Ground',
        paragraphs: [
          {
            label: 'A',
            text: `When a glacier withdraws from a valley, or a lava flow cools and hardens, the surface left behind is almost entirely without life. There is no soil to speak of, only broken mineral fragments, and the first seasons are harsh: the ground is exposed to wind, scorching sun and long spells without moisture. Yet the bareness rarely lasts. Within a few years, small patches of colour begin to appear on the rock, within a few decades the same place may carry shrubs, and in time it may be covered by trees. Ecologists call this sequence of change succession, and the question of what drives it, and how far its course can be predicted, has occupied the discipline for well over a century.`,
          },
          {
            label: 'B',
            text: `The earliest arrivals are almost never the plants that most people picture when they think of a landscape. Lichens, which are partnerships between a fungus and an alga, and a handful of mosses reach the bare surface as spores or fragments carried on the wind, and they can survive conditions that most other organisms could not tolerate. Because they need very little, they are described as pioneer species. Their significance, however, lies less in their own survival than in what they do to the surface beneath them. Acids produced by lichens slowly loosen the minerals of the rock, and as generation after generation dies and decays, a thin layer of organic matter accumulates in cracks and hollows. This is the beginning of soil.`,
          },
          {
            label: 'C',
            text: `Fresh mineral material is poor in nitrogen, an element that every plant needs in order to build proteins, and the supply in the air is of no direct use to them. A small number of plants have found a way round this limit. Their roots shelter bacteria that convert nitrogen from the air into a form the plant can absorb, and when the leaves and roots of these plants die, the nitrogen they have gathered passes into the ground. Alder trees and lupins are commonly cited examples. Where such plants take hold, the soil changes noticeably: it darkens, holds more water and becomes capable of supporting species that could not have survived there at the start.`,
          },
          {
            label: 'D',
            text: `For much of the twentieth century, this chain of events was taken as the model of how communities develop. Early ecologists argued that each group of species alters the surroundings in ways that suit its successors, and that the changes continue until a stable community, usually called the climax, is reached and then maintains itself. Under this view, a bare surface passes inevitably through a fixed series of stages, much as a child grows into an adult. The comparison was persuasive because the examples that had been studied, such as the plants colonising dunes or newly exposed lake shores, seemed to fit it neatly. Textbooks repeated the account for decades, and few people thought to question it.`,
          },
          {
            label: 'E',
            text: `Later fieldwork complicated the picture. Which species arrive first on a cleared surface depends heavily on chance: on the direction of the prevailing wind, on how far the nearest seed source lies, and on whether animals happen to pass through. Birds, for instance, perch on isolated rocks and posts, and the seeds in their droppings give rise to small islands of shrubs from which colonisation then spreads outward. Two apparently identical sites, only a short distance apart, can therefore develop quite different communities simply because different seeds reached them in the first few seasons. Such accidents of arrival could not be fitted into any fixed series of stages.`,
          },
          {
            label: 'F',
            text: `Relations between species also turned out to be less cooperative than the original account implied. Early occupants do not always prepare the ground for their successors; sometimes they obstruct them. A dense mat of grass, once established, can shade the soil and compete so effectively for water that tree seedlings fail to take root, and a site may remain grassland for far longer than the standard sequence would predict. In other cases the species already present neither help nor hinder those that follow, and later arrivals simply tolerate whatever conditions they find. What emerges is not a ladder in which each step is cleared for the next but a contest whose outcome depends on timing, tolerance and competition.`,
          },
          {
            label: 'G',
            text: `Disturbance adds a further layer of complexity. Fire, storm, flood and grazing can set a community back to an earlier stage, or to a quite different one, at almost any point in its development. Succession that begins on abandoned farmland or after a forest fire, where soil and buried seeds are still present, generally proceeds far faster than succession on newly exposed rock, because the slow work of building soil has already been done. A typical landscape is therefore a patchwork of areas at different stages, each recovering from a different event, and many ecologists now doubt that any single stable end point exists at all.`,
          },
          {
            label: 'H',
            text: `None of this has made the study of succession obsolete. Those who restore land damaged by quarrying or mining draw on it constantly: planting nitrogen-gathering species can speed the recovery of poor ground, while controlling the grasses that block tree growth can prevent a site from stalling. Yet the more cautious view of the process has changed what restorers promise. They tend to speak of encouraging a range of likely outcomes rather than of delivering a particular end point, and they accept that the result will depend on conditions and events no one can fully foresee. The sequence that early ecologists described is still visible on many sites, but it is better understood as a common tendency than as a rule.`,
          },
        ],
      },
      groups: [
        {
          title: 'Questions 14–19',
          instruction: `Reading Passage 2 has eight paragraphs, A–H. Which paragraph contains the following information? Choose the correct letter, A–H.`,
          input: 'letter',
          options: letters('A', 'H'),
          questions: [
            { n: 14, text: 'Examples of how ecological concepts are applied today when restoring damaged land.', answer: ['H'] },
            { n: 15, text: 'A comparison between ecological development and human growth from childhood to adulthood.', answer: ['D'] },
            { n: 16, text: 'How chance events and animals spreading seeds can make nearby sites develop differently.', answer: ['E'] },
            { n: 17, text: 'A description of how early organisms help start soil formation on rock.', answer: ['B'] },
            { n: 18, text: 'Why succession on land that already has soil and seeds happens quicker than on bare rock.', answer: ['G'] },
            { n: 19, text: 'How existing plants can block or slow down later species instead of helping them.', answer: ['F'] },
          ],
        },
        {
          title: 'Questions 20–23',
          instruction: `Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.`,
          input: 'text',
          questions: [
            { n: 20, text: 'New mineral surfaces lack ________, which plants need to make proteins.', answer: ['nitrogen'] },
            { n: 21, text: 'Certain plants, such as ________ and lupins, host bacteria in their roots.', answer: ['alder trees', 'alder'] },
            { n: 22, text: 'These plants host ________ in their roots that turn atmospheric nitrogen into a usable form.', answer: ['bacteria'] },
            { n: 23, text: 'As plant material decays and enriches the ground, the soil becomes darker, retains more ________, and can support more demanding species.', answer: ['water'] },
          ],
        },
        {
          title: 'Questions 24–26',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            24: abcd(
              'Pioneer species always prepare ideal conditions for trees.',
              'Ecologists now agree that every site reaches the same climax community.',
              'Grasses usually prevent shrubs from growing on bare rock.',
              'Species interactions are often competitive rather than purely cooperative.',
            ),
            25: abcd(
              'They can push a community back or shift it onto a different path.',
              'They only occur after a climax community has formed.',
              'They permanently stop succession from continuing.',
              'They remove all seeds buried in the ground.',
            ),
            26: abcd(
              'They guarantee a single fixed ecological outcome.',
              'They avoid using nitrogen-fixing plants.',
              'They aim to support probable outcomes while accepting uncertainty.',
              'They treat succession as a strict law with no exceptions.',
            ),
          },
          questions: [
            { n: 24, text: 'What is the main point of Paragraph F regarding interactions between species?', answer: ['D'] },
            { n: 25, text: 'According to Paragraph G, what effect do disturbances like fire, storms, or grazing have?', answer: ['A'] },
            { n: 26, text: 'How do land restorers described in Paragraph H approach their work today?', answer: ['C'] },
          ],
        },
      ],
    },

    /* ===================== PART 3 ===================== */
    {
      passage: {
        title: 'The persistence and peril of misinformation',
        intro: 'Brian Southwell looks at how human brains verify information and discusses some of the challenges of battling widespread falsehoods.',
        paragraphs: [
          {
            label: 'A',
            text: `Misinformation – both deliberately promoted and accidentally shared – is perhaps an inevitable part of the world in which we live, but it is not a new problem. People likely have lied to one another for roughly as long as verbal communication has existed. Deceiving others can offer an apparent opportunity to gain strategic advantage, to motivate others to action, or even to protect interpersonal bonds. Moreover, people inadvertently have been sharing inaccurate information with one another for thousands of years.`,
          },
          {
            label: 'B',
            text: `However, we currently live in an era in which technology enables information to reach large audiences distributed across the globe, and thus the potential for immediate and widespread effects from misinformation now looms larger than in the past. Yet the means to correct misinformation might, over time, be found in those same patterns of mass communication and of the facilitated spread of information.`,
          },
          {
            label: 'C',
            text: `The main worry regarding misinformation is its potential to unduly influence attitudes and behavior, leading people to think and act differently than they would if they were correctly informed, as suggested by the research teams of Stephan Lewandowsky of the University of Bristol and Elizabeth Marsh of Duke University, among others. In other words, we worry that misinformation might lead people to hold misperceptions (or false beliefs) and that these misperceptions, especially when they occur among large groups of people, may have detrimental, downstream consequences for health, social harmony, and the political climate.`,
          },
          {
            label: 'D',
            text: `At least three observations related to misinformation in the contemporary mass-media environment warrant the attention of researchers, policy makers, and really everyone who watches television, listens to the radio, or reads information online. First of all, people who encounter misinformation tend to believe it, at least initially. Secondly, electronic and print media often do not block many types of misinformation before it appears in content available to large audiences. Thirdly, countering misinformation once it has enjoyed wide exposure can be a resource-intensive effort.`,
          },
          {
            label: 'E',
            text: `Knowing what happens when people initially encounter misinformation holds tremendous importance for estimating the potential for subsequent problems. Although it is fairly routine for individuals to come across information that is false, the question of exactly how – and when – we mentally label information as true or false has garnered philosophical debate. The dilemma is neatly summarized by a contrast between how the 17th-century philosophers René Descartes and Baruch Spinoza described human information engagement, with conflicting predictions that only recently have been empirically tested in robust ways. Descartes argued that a person only accepts or rejects information after considering its truth or falsehood; Spinoza argued that people accept all encountered information (or misinformation) by default and then subsequently verify or reject it through a separate cognitive process. In recent decades, empirical evidence from the research teams of Erik Asp of the University of Chicago and Daniel Gilbert at Harvard University, among others, has supported Spinoza's account: people appear to encode all new information as if it were true, even if only momentarily, and later tag the information as being either true or false, a pattern that seems consistent with the observation that mental resources for skepticism physically reside in a different part of the brain than the resources used in perceiving and encoding.`,
          },
          {
            label: 'F',
            text: `What about our second observation that misinformation often can appear in electronic or print media without being preemptively blocked? In support of this, one might consider the nature of regulatory structures in the United States: regulatory agencies here tend to focus on post hoc detection of broadcast information. Organizations such as the Food and Drug Administration (FDA) offer considerable monitoring and notification functions, but these roles typically do not involve preemptive censoring. The FDA oversees direct-to-consumer prescription drug advertising, for example, and has developed mechanisms such as the 'Bad Ad' program, through which people can report advertising in apparent violation of FDA guidelines on drug risks. Such programs, although laudable and useful, do not keep false advertising off the airwaves. In addition, even misinformation that is successfully corrected can continue to affect attitudes.`,
          },
          {
            label: 'G',
            text: `This leads us to our third observation: a campaign to correct misinformation, even if rhetorically compelling, requires resources and planning to accomplish necessary reach and frequency. For corrective campaigns to be persuasive, audiences need to be able to comprehend them, which requires either effort to frame messages in ways that are accessible or effort to educate and sensitize audiences to the possibility of misinformation. That some audiences might be unaware of the potential for misinformation also suggests the utility of media literacy efforts as early as elementary school. Even with journalists and scholars pointing to the phenomenon of 'fake news', people do not distinguish between demonstrably false stories and those based in fact when scanning and processing written information.`,
          },
          {
            label: 'H',
            text: `We live at a time when widespread misinformation is common. Yet at this time many people also are passionately developing potential solutions and remedies. The journey forward undoubtedly will be a long and arduous one. Future remedies will require not only continued theoretical consideration but also the development and maintenance of consistent monitoring tools – and a recognition among fellow members of society that claims which find prominence in the media that are insufficiently based in scientific consensus and social reality should be countered. Misinformation arises as a result of human fallibility and human information needs. To overcome the worst effects of the phenomenon, we will need coordinated efforts over time, rather than any singular one-time panacea we could hope to offer.`,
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
            { n: 27, text: 'Deliberate deception and accidental inaccuracy have existed in human communication for a very long time.', answer: ['YES'] },
            { n: 28, text: 'Modern communication technology makes rapid, wide-reaching effects of misinformation more likely than in earlier eras.', answer: ['YES'] },
            { n: 29, text: "Research by Erik Asp and Daniel Gilbert supports Descartes's view over Spinoza's.", answer: ['NO'] },
            { n: 30, text: 'US regulatory bodies like the FDA primarily focus on checking/responding after information appears rather than blocking false claims in advance.', answer: ['YES'] },
            { n: 31, text: 'Teaching media literacy should wait until university level rather than starting early.', answer: ['NO'] },
          ],
        },
        {
          title: 'Questions 32–36',
          instruction: `Complete each sentence with the correct ending, A–G, from the box below.`,
          box: [
            'A  physical resources for skepticism in the brain.',
            'B  health, social harmony, and politics.',
            'C  sustained, coordinated efforts rather than a single quick fix.',
            'D  influence people’s attitudes.',
            'E  sufficient reach and frequency.',
            'F  factual reporting from clearly false claims.',
            'G  bans on all prescription drug advertising.',
          ],
          input: 'letter',
          options: letters('A', 'G'),
          questions: [
            { n: 32, text: 'Large-scale false beliefs among the public can negatively affect', answer: ['B'] },
            { n: 33, text: 'Even after misinformation is corrected, it can still', answer: ['D'] },
            { n: 34, text: 'Persuasive correction campaigns require careful planning and resources to achieve', answer: ['E'] },
            { n: 35, text: 'When people quickly scan written stories, they often fail to separate', answer: ['F'] },
            { n: 36, text: 'Tackling widespread misinformation in the long run will depend on', answer: ['C'] },
          ],
        },
        {
          title: 'Questions 37–40',
          instruction: `Choose the correct letter, A, B, C or D.`,
          input: 'mcq',
          mcqOptions: {
            37: abcd(
              'Only to harm political rivals.',
              'For strategic advantage, to prompt action, or to protect social bonds.',
              'Because they cannot tell truth from fiction.',
              'Mainly due to modern mass media.',
            ),
            38: abcd(
              'People immediately reject claims until they prove them false.',
              'Philosophical debates on this topic ended in the 17th century.',
              'Skepticism and perception use the exact same brain region.',
              'Humans temporarily treat new information as true before verifying or rejecting it.',
            ),
            39: abcd(
              'It allows people to report ads that appear to break drug-risk rules.',
              'It prevents all misleading ads from ever being broadcast.',
              'It replaces scientific monitoring tools.',
              'It is run by universities rather than regulators.',
            ),
            40: abcd(
              'Misinformation is unrelated to human information needs.',
              'A single technological breakthrough will solve the problem soon.',
              'Monitoring tools and broader societal pushback against unsupported claims are needed.',
              'Efforts to counter misinformation should be abandoned as too slow.',
            ),
          },
          questions: [
            { n: 37, text: 'According to Paragraph A, why might people lie to others?', answer: ['B'] },
            { n: 38, text: 'What does Paragraph E say about how humans process new information?', answer: ['D'] },
            { n: 39, text: 'What is mentioned in Paragraph F about the FDA’s ‘Bad Ad’ program?', answer: ['A'] },
            { n: 40, text: 'In Paragraph H, what does the writer conclude about future solutions to misinformation?', answer: ['C'] },
          ],
        },
      ],
    },
  ],
};
export const VARIANT_1 = READING_VARIANT_1;
