export type VocabCategory =
  | 'Charts & Trends'
  | 'Processes & Maps'
  | 'Environment & Energy'
  | 'Education & Society'
  | 'Technology & Work'
  | 'Health & Urban Life'
  | 'Argument & Hedging';

export interface VocabCard {
  id: string;
  category: VocabCategory;
  term: string;
  ru: string;
  band6: string;
  example: string;
}

export const VOCAB_CATEGORIES: VocabCategory[] = [
  'Charts & Trends',
  'Processes & Maps',
  'Environment & Energy',
  'Education & Society',
  'Technology & Work',
  'Health & Urban Life',
  'Argument & Hedging',
];

type RawCard = readonly [term: string, ru: string, band6: string, example: string];

function buildCategory(prefix: string, category: VocabCategory, items: RawCard[]): VocabCard[] {
  return items.map(([term, ru, band6, example], i) => ({
    id: `${prefix}-${i + 1}`,
    category,
    term,
    ru,
    band6,
    example,
  }));
}

const CHARTS_TRENDS: RawCard[] = [
  ['experience a marked surge', 'пережить заметный резкий рост', 'go up a lot', 'Residential solar output experienced a marked surge between 2010 and 2015.'],
  ['plateau after a steady climb', 'выйти на плато после устойчивого роста', 'stop growing and stay the same', 'Coal consumption plateaued after a steady climb throughout the 2000s.'],
  ['account for the largest share', 'составлять наибольшую долю', 'be the biggest part', 'Housing and utilities accounted for the largest share of household spending in 2025.'],
  ['outstrip sharply', 'заметно превзойти / обогнать', 'become higher than', 'By 2015, Italy had sharply outstripped Spain in residential solar generation.'],
  ['fluctuate within a narrow band', 'колебаться в узком диапазоне', 'go up and down a little bit', 'Nuclear energy output fluctuated within a narrow band of 6 to 9 thousand TWh.'],
  ['a twofold / threefold increase', 'двукратный / трёхкратный рост', 'became two / three times bigger', 'The Netherlands recorded a more than twofold increase in output over the final five years.'],
  ['narrow the gap with', 'сократить разрыв с', 'get closer to', 'Renewables steadily narrowed the gap with coal by the end of the period.'],
  ['edge up marginally', 'незначительно подрасти', 'increase a tiny bit', 'Average daily water use edged up marginally from 142 to 146 litres per capita.'],
  ['plummet from a peak of', 'резко обвалиться с пика в', 'drop very fast from the top', 'Print newspaper circulation plummeted from a peak of 18 million copies in 1995.'],
  ['remain virtually unchanged', 'остаться практически неизменным', 'stay almost the same', 'The proportion of rail commuters remained virtually unchanged over the two decades.'],
  ['follow a broadly similar trajectory', 'следовать схожей траектории', 'move in the same way', 'Both France and Belgium followed a broadly similar trajectory until 2012.'],
  ['eclipse all other categories', 'затмить / значительно превзойти все остальные категории', 'be much bigger than the rest', 'Online retail sales eclipsed all other categories by the final quarter.'],
  ['constitute a negligible fraction', 'составлять ничтожную долю', 'be a very small part', 'Geothermal power constituted a negligible fraction of total electricity output in 2005.'],
  ['reverse an earlier decline', 'развернуть прежний спад', 'start going up again after dropping', 'Public library visits reversed an earlier decline following digital refurbishment.'],
  ['consolidate its lead', 'укрепить своё лидерство', 'stay number one even more', 'Germany consolidated its lead at 49 TWh, nearly double Italy’s figure.'],
  ['steepest proportional surge', 'самый резкий рост в процентном отношении', 'biggest percentage jump', 'Although starting from the lowest base, the Netherlands saw the steepest proportional surge.'],
  ['register a modest downturn', 'зафиксировать умеренный спад', 'go down a little', 'Manufacturing employment registered a modest downturn between 2018 and 2022.'],
  ['stand in stark contrast to', 'резко контрастировать с', 'be very different from', 'Rural broadband adoption stood in stark contrast to near-universal urban coverage.'],
  ['reach a trough in', 'достичь нижней точки (минимума) в', 'hit the lowest point in', 'International air passenger numbers reached a trough in 2020 before rebounding.'],
  ['rebound briskly to', 'быстро восстановиться до', 'go back up fast to', 'Tourism revenue rebounded briskly to pre-pandemic levels within three years.'],
  ['outnumber by a wide margin', 'численно превосходить с большим отрывом', 'be many more than', 'Postgraduate applicants outnumbered available places by a wide margin.'],
  ['dip briefly before recovering', 'ненадолго снизиться перед восстановлением', 'go down a bit then back up', 'Average household savings dipped briefly in 2014 before recovering steadily.'],
  ['represent just over a third', 'составлять чуть более трети', 'be a bit more than 33%', 'Transport emissions represented just over a third of total municipal carbon output.'],
  ['diverge markedly after', 'заметно разойтись после', 'go in different ways after', 'The two age cohorts diverged markedly after 2015 in daily screen exposure.'],
];

const PROCESSES_MAPS: RawCard[] = [
  ['undergo a wholesale transformation', 'подвергнуться полной перестройке', 'change completely', 'Between 1990 and 2025, the northern half of the village underwent a wholesale transformation.'],
  ['be demolished to make way for', 'быть снесённым, чтобы освободить место для', 'be knocked down to build', 'The derelict warehouse was demolished to make way for a waterfront promenade.'],
  ['be converted into', 'быть переоборудованным в', 'be changed into', 'A disused railway depot was converted into a community arts centre.'],
  ['situated directly adjacent to', 'расположенный вплотную к', 'right next to', 'The new tram interchange is situated directly adjacent to the western entrance.'],
  ['flanked on either side by', 'окружённый с обеих сторон', 'with something on both sides', 'The pedestrian avenue is flanked on either side by shaded seating pavilions.'],
  ['remain intact throughout the period', 'сохраниться нетронутым за весь период', 'stay the same the whole time', 'The historic stone bridge and central orchard remained intact throughout the period.'],
  ['expand eastward at the expense of', 'расшириться на восток за счёт', 'grow east by removing', 'Residential housing expanded eastward at the expense of surrounding farmland.'],
  ['be relocated to the periphery', 'быть перенесённым на окраину', 'be moved to the outside edge', 'Heavy logistics facilities were relocated to the periphery to reduce central congestion.'],
  ['be fed into a sorting chamber', 'подаваться в сортировочную камеру', 'be put into a sorting machine', 'Collected plastic bottles are washed and fed into an optical sorting chamber.'],
  ['undergo thermal treatment', 'проходить термическую обработку', 'be heated up', 'After shredding, the pulp undergoes thermal treatment to remove residual ink.'],
  ['be compressed into uniform bales', 'спрессовываться в однородные кипы', 'be pressed into blocks', 'Sorted paper is compressed into uniform bales prior to transport.'],
  ['a closed-loop cyclical process', 'замкнутый циклический процесс', 'a cycle that repeats', 'Glass recycling operates as a closed-loop cyclical process comprising seven distinct stages.'],
  ['channelled via underground conduits', 'направляемый по подземным трубам/каналам', 'sent through underground pipes', 'Collected rainwater is channelled via underground conduits to a filtration reservoir.'],
  ['subsequently passed through a sieve', 'затем пропускаемый через сито', 'next goes through a filter', 'The crushed ore is subsequently passed through a fine mesh sieve to isolate impurities.'],
  ['be pedestrianised entirely', 'стать полностью пешеходным', 'made for walking only', 'By 2024, the former arterial high street had been pedestrianised entirely.'],
  ['linked by a newly constructed footbridge', 'соединённый недавно построенным пешеходным мостом', 'connected by a new bridge', 'The northern campus and sports complex are linked by a newly constructed footbridge.'],
  ['give way to high-density housing', 'уступить место плотной жилой застройке', 'be replaced by big apartments', 'Low-rise cottages along the harbour gave way to high-density housing blocks.'],
  ['culminate in the packaging stage', 'завершаться этапом упаковки', 'end with packing', 'The seven-step manufacturing line culminates in an automated quality-check and packaging stage.'],
  ['be extracted and refined', 'извлекаться и очищаться', 'be taken out and cleaned', 'Crude brine is extracted from geothermal wells and refined to recover lithium salts.'],
  ['bisect the site diagonally', 'пересекать территорию по диагонали', 'cut across the middle', 'A tree-lined cycle path bisects the park diagonally from southwest to northeast.'],
];

const ENVIRONMENT_ENERGY: RawCard[] = [
  ['mitigate environmental degradation', 'смягчить деградацию окружающей среды', 'reduce damage to nature', 'Strict habitat corridors can help mitigate environmental degradation in coastal zones.'],
  ['finite natural reserves', 'ограниченные природные запасы', 'limited natural resources', 'Over-reliance on finite natural reserves leaves regional economies vulnerable.'],
  ['curb carbon emissions', 'сдержать / сократить выбросы углерода', 'make carbon pollution lower', 'Expanding electrified rail networks is among the fastest ways to curb carbon emissions.'],
  ['ecological footprint', 'экологический след', 'effect on the environment', 'Compact urban design lowers the per-capita ecological footprint of city dwellers.'],
  ['irreversible loss of biodiversity', 'необратимая утрата биоразнообразия', 'losing animals and plants forever', 'Unchecked deforestation risks causing an irreversible loss of biodiversity.'],
  ['transition away from fossil fuels', 'постепенно отказаться от ископаемого топлива', 'stop using oil and coal', 'Grid-scale storage is essential for countries seeking to transition away from fossil fuels.'],
  ['intermittent renewable supply', 'нестабильная генерация ВИЭ', 'sun and wind not always on', 'Battery parks help balance intermittent renewable supply during windless winter evenings.'],
  ['deplete non-renewable aquifers', 'истощать невозобновляемые водоносные горизонты', 'use up underground water', 'Intensive desert irrigation can rapidly deplete non-renewable aquifers.'],
  ['single-use plastic proliferation', 'массовое распространение одноразового пластика', 'too much throwaway plastic', 'Deposit-return schemes have markedly slowed single-use plastic proliferation.'],
  ['urban heat island effect', 'эффект городского острова тепла', 'cities getting too hot', 'Expanding street tree canopies measurably reduces the urban heat island effect.'],
  ['biodegradable alternatives', 'биоразлагаемые альтернативы', 'materials that break down naturally', 'Seaweed-based films offer viable biodegradable alternatives to petroleum packaging.'],
  ['enforce stringent emission standards', 'обеспечить соблюдение жёстких норм выбросов', 'make strict pollution rules', 'Municipalities must enforce stringent emission standards on heavy freight vehicles.'],
  ['fragile marine ecosystems', 'хрупкие морские экосистемы', 'delicate ocean nature', 'Deep-sea mineral extraction poses severe risks to fragile marine ecosystems.'],
  ['restore degraded wetlands', 'восстановить деградировавшие водно-болотные угодья', 'fix damaged swamps', 'Restoring degraded wetlands simultaneously buffers floodwaters and stores carbon.'],
  ['circular economy principles', 'принципы экономики замкнутого цикла', 'reusing and recycling everything', 'Designing appliances for repairability exemplifies circular economy principles.'],
  ['incentivise green innovation', 'стимулировать экологические инновации', 'encourage clean tech', 'Predictable carbon pricing can incentivise green innovation across heavy industry.'],
  ['exacerbate extreme weather events', 'усугублять экстремальные погодные явления', 'make bad storms worse', 'Rising ocean temperatures exacerbate extreme weather events along tropical coastlines.'],
  ['per-capita energy intensity', 'удельная энергоёмкость на душу населения', 'how much power each person uses', 'Improved building insulation substantially lowers per-capita energy intensity.'],
  ['conservation-oriented land management', 'природоохранное землепользование', 'taking care of land for nature', 'Conservation-oriented land management reconciles agricultural yields with wildlife corridors.'],
  ['soil erosion and salinisation', 'эрозия и засоление почв', 'land becoming poor and salty', 'Over-irrigation in arid basins accelerates soil erosion and salinisation.'],
  ['phase out coal-fired plants', 'поэтапно вывести из эксплуатации угольные ТЭС', 'slowly close coal stations', 'Several European grids have committed to phasing out coal-fired plants by 2030.'],
  ['microplastic contamination', 'загрязнение микропластиком', 'tiny plastic pieces in water', 'Synthetic textile laundering is a major pathway for freshwater microplastic contamination.'],
  ['habitat fragmentation', 'фрагментация среды обитания', 'splitting animal areas apart', 'Elevated highways cause severe habitat fragmentation unless paired with wildlife overpasses.'],
];

const EDUCATION_SOCIETY: RawCard[] = [
  ['foster critical thinking', 'развивать критическое мышление', 'help students think better', 'Project-based curricula foster critical thinking alongside foundational literacy.'],
  ['bridge socioeconomic disparities', 'сократить социально-экономическое неравенство', 'make rich and poor more equal', 'Subsidised early childhood education helps bridge socioeconomic disparities.'],
  ['practical financial literacy', 'практическая финансовая грамотность', 'knowing how to use money', 'Integrating practical financial literacy into secondary schools prepares graduates for adulthood.'],
  ['upward social mobility', 'восходящая социальная мобильность', 'getting a better life and job', 'Affordable higher education remains a primary engine of upward social mobility.'],
  ['civic engagement', 'гражданская вовлечённость / активность', 'taking part in society', 'Accessible public spaces encourage civic engagement across generations.'],
  ['prohibitively expensive', 'непомерно дорогой', 'too expensive to buy', 'Home ownership in major capitals has become prohibitively expensive for young adults.'],
  ['rote memorisation', 'механическая зубрёжка', 'just learning by heart', 'High-stakes exams often reward rote memorisation at the expense of genuine comprehension.'],
  ['holistic child development', 'всестороннее развитие ребёнка', 'growing in every way', 'Extracurricular arts and sport play a vital role in holistic child development.'],
  ['intergenerational solidarity', 'солидарность поколений', 'young and old helping each other', 'Community mentoring programmes strengthen intergenerational solidarity in ageing societies.'],
  ['erode social cohesion', 'подрывать социальную сплочённость', 'divide people in society', 'Persistent wealth polarisation can gradually erode social cohesion.'],
  ['vocational training pathways', 'профессионально-техническая подготовка', 'job skills schools', 'Well-funded vocational training pathways offer respected alternatives to university degrees.'],
  ['lifelong reskilling', 'непрерывная переквалификация', 'learning new skills at any age', 'Rapid industrial change makes lifelong reskilling indispensable for mid-career workers.'],
  ['preserve cultural heritage', 'сохранять культурное наследие', 'protect old traditions and buildings', 'Public museum funding helps preserve cultural heritage for future generations.'],
  ['demographic ageing', 'демографическое старение населения', 'population getting older', 'Demographic ageing places sustained fiscal pressure on public pension systems.'],
  ['underfunded public institutions', 'недофинансированные государственные учреждения', 'schools with too little money', 'Rural districts frequently struggle with underfunded public institutions and teacher shortages.'],
  ['equitable access to opportunity', 'равный доступ к возможностям', 'fair chances for everyone', 'Universal high-speed internet is now a prerequisite for equitable access to opportunity.'],
  ['curtail juvenile screen time', 'ограничить экранное время подростков', 'reduce kids phone use', 'Parents alone rarely succeed in curtailing juvenile screen time without school norms.'],
  ['broaden intellectual horizons', 'расширять интеллектуальный кругозор', 'learn about more things', 'Studying abroad can broaden intellectual horizons and cultivate cross-cultural empathy.'],
  ['academic rigour', 'академическая строгость / глубина', 'hard and serious study', 'Balancing academic rigour with practical skills remains a central curriculum dilemma.'],
  ['peer-driven conformity', 'конформизм под влиянием сверстников', 'copying friends', 'Adolescent consumer habits are heavily shaped by peer-driven conformity on social platforms.'],
  ['grassroots community initiatives', 'низовые общественные инициативы', 'local projects started by people', 'Grassroots community initiatives often address neighbourhood needs faster than central ministries.'],
  ['disproportionately affect low-income households', 'непропорционально сильно бить по малообеспеченным семьям', 'hurt poor families more', 'Flat consumption taxes disproportionately affect low-income households.'],
  ['cultivate media literacy', 'развивать медиаграмотность', 'teach how to spot fake news', 'Schools should cultivate media literacy early so students can evaluate online claims critically.'],
];

const TECHNOLOGY_WORK: RawCard[] = [
  ['streamline routine workflows', 'упростить и ускорить рутинные рабочие процессы', 'make daily work faster', 'Automation tools streamline routine workflows, freeing staff for analytical tasks.'],
  ['erode work-life boundaries', 'размывать границы между работой и личной жизнью', 'mix work and free time', 'Without clear norms, remote working can gradually erode work-life boundaries.'],
  ['displace entry-level roles', 'вытеснять начальные должности', 'take away beginner jobs', 'Generative software may displace entry-level roles in translation and customer support.'],
  ['geographical flexibility', 'географическая гибкость', 'freedom to live anywhere', 'Hybrid arrangements offer geographical flexibility that eases pressure on urban housing.'],
  ['digital literacy', 'цифровая грамотность', 'knowing how to use computers', 'Lifelong training in digital literacy helps older workers adapt to shifting labour markets.'],
  ['diminish face-to-face mentorship', 'ослаблять живое наставничество', 'give less help in person', 'Fully remote teams risk diminishing informal face-to-face mentorship for junior hires.'],
  ['algorithmic amplification', 'алгоритмическое усиление (контента)', 'apps showing more of something', 'Algorithmic amplification tends to favour sensational claims over nuanced journalism.'],
  ['safeguard personal data privacy', 'защищать конфиденциальность персональных данных', 'keep user info safe', 'Binding regulations are required to safeguard personal data privacy from commercial brokers.'],
  ['augment human capability', 'расширять возможности человека', 'help people do more', 'In clinical diagnostics, machine learning is best deployed to augment human capability.'],
  ['digital divide', 'цифровое неравенство', 'gap in internet access', 'Moving essential services online without offline support deepens the digital divide.'],
  ['precarious gig employment', 'нестабильная занятость в гиг-экономике', 'unstable freelance jobs', 'Platform work has expanded precarious gig employment lacking sick pay or pensions.'],
  ['cognitive overload', 'когнитивная перегрузка', 'brain getting too tired from info', 'Constant smartphone notifications induce cognitive overload and fragmented attention.'],
  ['automate repetitive clerical tasks', 'автоматизировать однообразную офисную работу', 'let computers do boring tasks', 'Modern accounting software can automate repetitive clerical tasks with high accuracy.'],
  ['foster cross-border collaboration', 'способствовать международному сотрудничеству', 'help teams in different countries work', 'Cloud platforms foster cross-border collaboration among distributed scientific teams.'],
  ['obsolete technical skills', 'устаревшие технические навыки', 'old job skills not needed', 'Workers whose technical skills become obsolete require subsidised retraining schemes.'],
  ['regulatory lag', 'отставание законодательства от технологий', 'laws being too slow for new tech', 'Regulatory lag leaves emerging AI systems operating in legal grey areas.'],
  ['productivity gains', 'прирост производительности', 'getting more work done', 'Shortening the working week can sustain output when paired with genuine productivity gains.'],
  ['hyper-connected workplace culture', 'культура постоянной доступности на работе', 'always being online for work', 'Right-to-disconnect laws counter the burnout caused by a hyper-connected workplace culture.'],
  ['cybersecurity vulnerabilities', 'уязвимости кибербезопасности', 'weak spots for hackers', 'Digitising municipal utilities introduces cybersecurity vulnerabilities that require rigorous audits.'],
  ['intellectual property safeguards', 'защита интеллектуальной собственности', 'protecting creators work', 'Clear intellectual property safeguards are vital to reward original research and creative work.'],
  ['remote onboarding challenges', 'сложности удалённой адаптации новичков', 'hard to train new staff online', 'Many firms cite remote onboarding challenges when justifying return-to-office mandates.'],
  ['economies of scale', 'эффект масштаба', 'cheaper when making more', 'Global technology platforms benefit from vast economies of scale that deter smaller rivals.'],
];

const HEALTH_URBAN: RawCard[] = [
  ['sedentary lifestyle', 'малоподвижный образ жизни', 'sitting too much', 'Car-dependent suburbs and desk jobs have normalised a sedentary lifestyle.'],
  ['preventive healthcare investment', 'инвестиции в профилактическую медицину', 'spending to stop illness early', 'Preventive healthcare investment reduces long-term hospital expenditure significantly.'],
  ['induced traffic demand', 'индуцированный спрос на автодороги', 'more lanes bring more cars', 'Widening urban motorways routinely fails due to induced traffic demand.'],
  ['integrated public transit', 'интегрированный общественный транспорт', 'connected buses and trains', 'Reliable, integrated public transit with unified ticketing reduces private car dependency.'],
  ['chronic sleep deprivation', 'хронический недосып', 'not sleeping enough for long', 'Evening blue-light exposure contributes to chronic sleep deprivation among teenagers.'],
  ['ultra-processed diets', 'рацион из ультрапереработанных продуктов', 'eating too much junk food', 'Heavy marketing of ultra-processed diets drives rising rates of metabolic disease.'],
  ['walkable mixed-use neighbourhoods', 'пешеходные многофункциональные кварталы', 'areas where you can walk to shops', 'Walkable mixed-use neighbourhoods cut daily commute distances and boost local trade.'],
  ['strain on healthcare infrastructure', 'нагрузка на систему здравоохранения', 'too many patients for hospitals', 'Preventable lifestyle illnesses place an avoidable strain on healthcare infrastructure.'],
  ['mental wellbeing', 'психическое благополучие', 'good mental health', 'Access to urban green space is strongly correlated with improved mental wellbeing.'],
  ['dedicated cycling corridors', 'выделенные велокоридоры', 'safe bike lanes', 'Protected, dedicated cycling corridors encourage non-athletes to commute by bicycle.'],
  ['affordable housing shortage', 'дефицит доступного жилья', 'not enough cheap homes', 'Restrictive zoning rules often worsen the affordable housing shortage in growing cities.'],
  ['airborne particulate pollution', 'загрязнение воздуха мелкими частицами', 'dirty air dust', 'Low-emission zones measurably reduce airborne particulate pollution near schools.'],
  ['last-mile connectivity', 'транспортная доступность «последней мили»', 'getting from station to home', 'Bike-share docks solve last-mile connectivity for suburban rail passengers.'],
  ['public health intervention', 'меры в сфере общественного здравоохранения', 'government health action', 'Sugar levies represent a well-documented public health intervention with measurable impact.'],
  ['urban sprawl', 'неконтролируемое разрастание городов', 'cities spreading too wide', 'Unchecked urban sprawl increases infrastructure maintenance costs per resident.'],
  ['overstretched emergency services', 'перегруженные экстренные службы', 'busy ambulances and ERs', 'Expanding primary care clinics relieves overstretched emergency services.'],
  ['noise-induced stress', 'стресс, вызванный шумом', 'stress from loud traffic', 'Acoustic barriers and slower speed limits mitigate noise-induced stress along ring roads.'],
  ['subsidised community recreation', 'субсидируемые общественные спортплощадки и досуг', 'cheap local sports centres', 'Subsidised community recreation lowers barriers to regular physical activity.'],
  ['dietary awareness campaigns', 'просветительские кампании о питании', 'ads teaching healthy eating', 'Dietary awareness campaigns work best alongside clear front-of-pack nutritional labelling.'],
  ['rejuvenate declining town centres', 'оживить приходящие в упадок центры городов', 'make old city centres lively', 'Converting vacant retail units into housing and studios can rejuvenate declining town centres.'],
];

const ARGUMENT_HEDGING: RawCard[] = [
  ['a pressing structural challenge', 'острая системная проблема', 'a very big problem', 'Urban congestion represents a pressing structural challenge rather than a temporary inconvenience.'],
  ['yield long-term dividends', 'приносить долгосрочную отдачу', 'be good in the long run', 'Preventive healthcare funding tends to yield substantial long-term dividends.'],
  ['be outweighed by', 'перевешиваться (чем-либо)', 'be less important than', 'The upfront construction costs are clearly outweighed by decades of lower emissions.'],
  ['a compelling case can be made for', 'существуют веские доводы в пользу', 'there are good reasons for', 'A compelling case can be made for combining academic rigour with practical skills.'],
  ['counterproductive in the long run', 'контрпродуктивный в долгосрочной перспективе', 'makes things worse later', 'Widening arterial roads often proves counterproductive in the long run due to induced demand.'],
  ['warrant targeted intervention', 'требовать адресного вмешательства', 'need the government to act', 'Acute housing shortages warrant targeted intervention from municipal authorities.'],
  ['far from being a panacea', 'далеко не панацея', 'not a magic fix for everything', 'While useful, educational technology is far from being a panacea for underfunded schools.'],
  ['carry unintended repercussions', 'влечь непредвиденные последствия', 'cause surprise bad effects', 'Blanket bans on emerging tools can carry unintended repercussions for domestic innovation.'],
  ['strike a pragmatic balance between', 'найти прагматичный баланс между', 'find a good middle way', 'Policymakers must strike a pragmatic balance between economic growth and ecological limits.'],
  ['stem primarily from', 'проистекать главным образом из', 'happen mostly because of', 'Teacher attrition stems primarily from excessive administrative workloads rather than pay alone.'],
  ['be contingent upon', 'зависеть от (быть обусловленным)', 'depend on', 'The success of congestion charging is contingent upon reliable public transport alternatives.'],
  ['a short-sighted approach', 'недальновидный подход', 'not thinking about the future', 'Cutting preventive maintenance budgets to save money today is a short-sighted approach.'],
  ['hold considerable merit', 'обладать весомыми достоинствами', 'have a good point', 'Although the argument for private investment holds considerable merit, oversight remains vital.'],
  ['underscore the urgency of', 'подчёркивать безотлагательность', 'show how urgent something is', 'Recent heatwaves underscore the urgency of modernising urban electrical grids.'],
  ['a nuanced perspective', 'взвешенная / разносторонняя позиция', 'looking at both sides carefully', 'Addressing screen addiction requires a nuanced perspective rather than outright prohibition.'],
  ['prove financially viable', 'оказаться финансово состоятельным', 'make sense with money', 'High-speed rail projects prove financially viable mainly along dense population corridors.'],
  ['be inextricably linked to', 'быть неразрывно связанным с', 'be closely connected to', 'Public trust in journalism is inextricably linked to transparent editorial standards.'],
  ['fail to address the root causes', 'не устранять первопричины', 'not fix the real reason', 'Stricter penalties alone fail to address the root causes of urban youth unemployment.'],
  ['offer a durable remedy', 'предлагать устойчивое / долгосрочное решение', 'give a lasting fix', 'Sustained investment in public transit offers a far more durable remedy than road widening.'],
  ['by no means mutually exclusive', 'отнюдь не взаимоисключающие', 'can happen at the same time', 'Economic competitiveness and environmental stewardship are by no means mutually exclusive.'],
  ['entail substantial upfront capital', 'требовать значительных первоначальных вложений', 'cost a lot at the start', 'Underground metro lines entail substantial upfront capital yet deliver decades of mobility.'],
  ['widen rather than narrow', 'расширять, а не сокращать (разрыв)', 'make the gap bigger not smaller', 'Without scholarships, private tutoring tends to widen rather than narrow educational inequality.'],
  ['remain a contentious issue', 'оставаться спорным вопросом', 'people still argue about this', 'Whether cultural venues should receive state subsidies remains a contentious issue.'],
  ['merit closer scrutiny', 'заслуживать более пристального изучения', 'need to be checked more closely', 'Claims that automation eliminates net employment merit closer empirical scrutiny.'],
  ['tangible societal benefits', 'ощутимая польза для общества', 'real good results for people', 'Libraries deliver tangible societal benefits that extend well beyond book lending.'],
  ['a catalyst for broader reform', 'катализатор более широких реформ', 'something that starts big change', 'Pilot four-day workweek trials have acted as a catalyst for broader workplace reform.'],
  ['mitigate the adverse effects of', 'смягчить неблагоприятные последствия', 'make the bad effects smaller', 'Targeted cash transfers can mitigate the adverse effects of energy price shocks.'],
  ['remain largely speculative', 'оставаться во многом умозрительным', 'not proven yet', 'Long-term projections regarding full artificial autonomy remain largely speculative.'],
];

export const IELTS_VOCAB_BANK: VocabCard[] = [
  ...buildCategory('ct', 'Charts & Trends', CHARTS_TRENDS),
  ...buildCategory('pm', 'Processes & Maps', PROCESSES_MAPS),
  ...buildCategory('ee', 'Environment & Energy', ENVIRONMENT_ENERGY),
  ...buildCategory('es', 'Education & Society', EDUCATION_SOCIETY),
  ...buildCategory('tw', 'Technology & Work', TECHNOLOGY_WORK),
  ...buildCategory('hu', 'Health & Urban Life', HEALTH_URBAN),
  ...buildCategory('ah', 'Argument & Hedging', ARGUMENT_HEDGING),
];

const IRREGULAR_FORMS: Record<string, string[]> = {
  be: ['be', 'is', 'are', 'was', 'were', 'been', 'being'],
  undergo: ['undergo', 'undergoes', 'underwent', 'undergone', 'undergoing'],
  stand: ['stand', 'stands', 'stood', 'standing'],
  give: ['give', 'gives', 'gave', 'given', 'giving'],
  rise: ['rise', 'rises', 'rose', 'risen', 'rising'],
  fall: ['fall', 'falls', 'fell', 'fallen', 'falling'],
  grow: ['grow', 'grows', 'grew', 'grown', 'growing'],
  take: ['take', 'takes', 'took', 'taken', 'taking'],
  lead: ['lead', 'leads', 'led', 'leading'],
  strike: ['strike', 'strikes', 'struck', 'striking'],
  hold: ['hold', 'holds', 'held', 'holding'],
  have: ['have', 'has', 'had', 'having'],
  make: ['make', 'makes', 'made', 'making'],
  become: ['become', 'becomes', 'became', 'becoming'],
  go: ['go', 'goes', 'went', 'gone', 'going'],
  outstrip: ['outstrip', 'outstrips', 'outstripped', 'outstripping'],
  dip: ['dip', 'dips', 'dipped', 'dipping'],
  stem: ['stem', 'stems', 'stemmed', 'stemming'],
  curb: ['curb', 'curbs', 'curbed', 'curbing'],
  carry: ['carry', 'carries', 'carried', 'carrying'],
};

const CLOZE_STOP_WORDS = new Set([
  'a', 'an', 'the', 'of', 'in', 'on', 'to', 'for', 'by', 'at', 'from', 'with',
  'into', 'through', 'via', 'be', 'is', 'are', 'was', 'were', 'been', 'and', 'or',
  'its', 'their', 'site',
]);

function escapeRegexLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wordInflectionPattern(rawWord: string): string {
  const lower = rawWord.toLowerCase();
  if (lower === 'a' || lower === 'an' || lower === 'the') {
    return '(?:a|an|the)';
  }
  const irregular = IRREGULAR_FORMS[lower];
  if (irregular) {
    return `(?:${irregular.map(escapeRegexLiteral).join('|')})`;
  }
  const variants = new Set<string>([lower]);
  if (lower.length >= 3) {
    variants.add(`${lower}s`);
    variants.add(`${lower}es`);
    variants.add(`${lower}ed`);
    variants.add(`${lower}ing`);
    if (lower.endsWith('e')) {
      const stem = lower.slice(0, -1);
      variants.add(`${lower}d`);
      variants.add(`${stem}ing`);
    } else if (lower.endsWith('y') && lower.length >= 4) {
      const stem = lower.slice(0, -1);
      variants.add(`${stem}ies`);
      variants.add(`${stem}ied`);
    } else if (/[^aeiou][aeiou][bcdfghklmnprstvz]$/.test(lower)) {
      const last = lower[lower.length - 1];
      variants.add(`${lower}${last}ed`);
      variants.add(`${lower}${last}ing`);
    }
  }
  const sorted = [...variants].sort((a, b) => b.length - a.length);
  return `(?:${sorted.map(escapeRegexLiteral).join('|')})`;
}

function expandSlashVariants(term: string): string[] {
  const clean = term.trim();
  if (!clean.includes('/')) return [clean];
  const m = clean.match(/^(.*?)([A-Za-z-]+)\s*\/\s*([A-Za-z-]+)(.*)$/);
  if (!m) return [clean];
  const [, prefix, left, right, suffix] = m;
  return [
    `${prefix}${left}${suffix}`.replace(/\s+/g, ' ').trim(),
    `${prefix}${right}${suffix}`.replace(/\s+/g, ' ').trim(),
  ];
}

function buildFlexiblePhraseRegex(phrase: string, maxGapWords: number): RegExp | null {
  const rawTokens = phrase.split(/\s+/).filter(Boolean);
  if (rawTokens.length === 0) return null;

  let tokens = [...rawTokens];
  let leadingBe = false;
  let leadingArticle = false;
  if (tokens[0].toLowerCase() === 'be' && tokens.length > 1) {
    leadingBe = true;
    tokens = tokens.slice(1);
  }
  if (['a', 'an', 'the'].includes(tokens[0].toLowerCase()) && tokens.length > 1) {
    leadingArticle = true;
    tokens = tokens.slice(1);
  }

  const gap = maxGapWords > 0 ? `(?:\\s+(?:[A-Za-z0-9'’-]+\\s+){0,${maxGapWords}})` : '\\s+';
  const parts = tokens.map((tok) => wordInflectionPattern(tok));
  let pattern = parts.join(gap);

  if (leadingArticle) {
    pattern = `(?:(?:a|an|the)\\s+(?:[A-Za-z0-9'’-]+\\s+){0,3})?${pattern}`;
  }
  if (leadingBe) {
    pattern = `(?:(?:(?:has|have|had)\\s+been|is|are|was|were|be|been|being)\\s+(?:[A-Za-z0-9'’-]+\\s+){0,2})?${pattern}`;
  }
  return new RegExp(`\\b${pattern}\\b`, 'i');
}

/**
 * Masks the target vocabulary collocation inside `card.example` for Cloze practice,
 * handling inflections, passive forms, slash alternatives, and inserted modifiers.
 */
export function maskVocabTermInExample(card: VocabCard): string {
  const example = card.example;
  const variants = expandSlashVariants(card.term);

  // 1. Exact literal match (case-insensitive)
  for (const variant of variants) {
    const exact = new RegExp(`\\b${escapeRegexLiteral(variant)}\\b`, 'i');
    if (exact.test(example)) {
      return example.replace(exact, '______');
    }
  }

  // 2. Inflection-aware match (tight gap first, then allowing inserted modifiers)
  for (const maxGap of [0, 2, 4]) {
    for (const variant of variants) {
      const re = buildFlexiblePhraseRegex(variant, maxGap);
      if (re && re.test(example)) {
        return example.replace(re, '______');
      }
      // Also handle 2-word reversed adverb/verb order (e.g., "outstrip sharply" <-> "sharply outstripped")
      const words = variant.split(/\s+/).filter(Boolean);
      if (words.length === 2) {
        const revRe = buildFlexiblePhraseRegex(`${words[1]} ${words[0]}`, maxGap);
        if (revRe && revRe.test(example)) {
          return example.replace(revRe, '______');
        }
      }
    }
  }

  // 3. Content-word span fallback (handles reordered or substituted filler words like "bisect the site diagonally" -> "bisects the park diagonally" or "obsolete technical skills" -> "technical skills become obsolete")
  for (const variant of variants) {
    const contentWords = variant
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !CLOZE_STOP_WORDS.has(w.toLowerCase()));
    if (contentWords.length === 0) continue;

    const spans: Array<{ start: number; end: number }> = [];
    for (const word of contentWords) {
      const re = new RegExp(`\\b${wordInflectionPattern(word)}\\b`, 'i');
      const m = re.exec(example);
      if (m) {
        spans.push({ start: m.index, end: m.index + m[0].length });
      }
    }
    if (spans.length === contentWords.length) {
      const start = Math.min(...spans.map((s) => s.start));
      const end = Math.max(...spans.map((s) => s.end));
      const slice = example.slice(start, end);
      if (slice.split(/\s+/).length <= contentWords.length + 4) {
        return `${example.slice(0, start)}______${example.slice(end)}`;
      }
    }
  }

  return example;
}
