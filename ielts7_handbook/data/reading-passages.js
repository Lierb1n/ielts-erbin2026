/**
 * 2026-12-04 Contextual Micro-Reading Lab (8 Band 7.5+ IELTS Passages)
 * Every [[canonicalWord|displayForm]] token is validated against VOCAB_DATA at build time.
 */

export const READING_PASSAGES = [
  {
    id: 'rp-01',
    badge: '⭐ 12.04 摘抄 14 词专攻',
    topic: '城市科技与设计',
    title: 'Designing the Resilient City Exhibition',
    targetWords: [
      'exhibition', 'landscape', 'structure', 'facility', 'concept',
      'coordinate', 'item', 'generate', 'project', 'conclusion',
      'foster', 'comic', 'agile', 'feeble'
    ],
    clozeWords: ['exhibition', 'coordinate', 'generate', 'project', 'foster', 'feeble'],
    body:
      'Last weekend, an interactive urban design [[exhibition|exhibition]] opened downtown to reimagine our future [[landscape|landscape]]. ' +
      'Rather than showcasing a [[feeble|feeble]] collection of paper posters, organizers built a full-scale timber [[structure|structure]] housing a working solar [[facility|facility]]. ' +
      'Each display [[item|item]] demonstrated a bold architectural [[concept|concept]] that lets rooftops [[generate|generate]] clean electricity while keeping offices cool. ' +
      'To keep visitors engaged, an [[agile|agile]] young engineer used a humorous [[comic|comic]] animation to explain how smart sensors [[coordinate|coordinate]] grid demand across neighborhoods. ' +
      'Based on pilot data from twelve districts, researchers [[project|project]] a twenty-percent drop in summer peak power waste. ' +
      'Visitors left with a clear [[conclusion|conclusion]]: practical neighborhood demonstrations can genuinely [[foster|foster]] public support for greener cities.',
    zh: '上周末，一场互动城市设计展览在市中心拉开帷幕，旨在重新构想我们未来的城市风貌。主办方没有展示单薄无力的纸质海报集合，而是搭建了一座全尺寸木质结构建筑，内部配备了一套真实运转的太阳能设施。每一件展品都演示了一个大胆的建筑理念，使屋顶既能产生清洁电力，又能为办公空间降温。为了让观众保持专注，一位思维敏捷的年轻工程师还用幽默的漫画动画，解释智能传感器如何在各街区之间协调电网需求。基于十二个区的试点数据，研究人员预计夏季高峰用电浪费将下降百分之二十。观众带着明确的结论离开：贴近生活的社区实景展示，能够真正培养公众对更绿色城市的支持。',
    questions: [
      {
        q: 'According to the passage, the exhibition relied mainly on paper posters to present its ideas.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 1,
        explain: 'FALSE。原文第二句明确写出 Rather than showcasing a feeble collection of paper posters，主办方搭建了真实木质结构与运转的太阳能设施。'
      },
      {
        q: 'What do researchers project based on data from twelve districts?',
        options: [
          'A 20% reduction in summer peak electricity waste',
          'A complete replacement of conventional timber buildings',
          'Free comic animations for every local school'
        ],
        answer: 0,
        explain: '原文指出 researchers project a twenty-percent drop in summer peak power waste（预计夏季高峰用电浪费下降 20%）。注意 project 作动词意为“预计、预测”。'
      }
    ]
  },
  {
    id: 'rp-02',
    badge: '11.30 核心词 · 科技教育',
    topic: '人工智能与课堂',
    title: 'Navigating Artificial Intelligence in Modern Classrooms',
    targetWords: [
      'navigate', 'artificial', 'intelligence', 'domain', 'embed',
      'incorporate', 'distract', 'conventional', 'technical', 'plausible',
      'impact', 'substantial', 'available'
    ],
    clozeWords: ['navigate', 'domain', 'incorporate', 'distract', 'plausible', 'substantial'],
    body:
      '[[artificial|Artificial]] [[intelligence|intelligence]] has moved rapidly from a narrow research [[domain|domain]] into everyday university teaching. ' +
      'While [[conventional|conventional]] textbooks remain [[available|available]] on campus, many lecturers now [[incorporate|incorporate]] adaptive writing assistants into weekly seminars. ' +
      'Critics warn that poorly designed alerts can [[distract|distract]] students or produce [[plausible|plausible]] yet inaccurate summaries. ' +
      'However, a [[substantial|substantial]] body of classroom evidence suggests that when tutors [[embed|embed]] clear guidelines and [[technical|technical]] checks into assignments, digital tools have a positive [[impact|impact]] on revision quality. ' +
      'Ultimately, guiding learners to [[navigate|navigate]] automated feedback critically matters far more than banning new software outright.',
    zh: '人工智能已迅速从狭窄的研究领域走进日常大学课堂。虽然校园里依然提供传统教材，但许多讲师如今在每周研讨课中融入了自适应写作辅助工具。批评者警告称，设计欠佳的弹窗提醒会分散学生注意力，或者生成看似合理却并不准确的摘要。然而，大量课堂证据表明，只要导师将清晰规范与技术核查嵌入作业流程，数字工具就能对修改质量产生积极影响。归根结底，引导学生批判性地驾驭自动化反馈，远比一刀切禁用新软件重要得多。',
    questions: [
      {
        q: 'The writer argues that banning automated feedback software is the best way to protect students.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 1,
        explain: 'FALSE。最后一句明确指出 guiding learners to navigate automated feedback critically matters far more than banning new software outright。'
      },
      {
        q: 'Why can AI summaries be risky for careless readers?',
        options: [
          'They are always shorter than conventional textbooks',
          'They may sound plausible even when factually inaccurate',
          'They are only available to technical engineering departments'
        ],
        answer: 1,
        explain: '原文指出这类工具可能产出 plausible yet inaccurate summaries（貌似合理但其实不准确的摘要）。'
      }
    ]
  },
  {
    id: 'rp-03',
    badge: '11.30 核心词 · 能源交通',
    topic: '基础设施与转型',
    title: 'Scaling Up Clean Power Grids for Urban Commuters',
    targetWords: [
      'scale', 'grid', 'continuous', 'stretch', 'priority',
      'constrain', 'volume', 'operate', 'current', 'climate',
      'contrast', 'asset'
    ],
    clozeWords: ['scale', 'grid', 'continuous', 'constrain', 'volume', 'priority'],
    body:
      'Under the [[current|current]] economic [[climate|climate]], municipal planners face a clear [[priority|priority]]: upgrading transit before rising traffic [[volume|volume]] overwhelms downtown streets. ' +
      'In sharp [[contrast|contrast]] to diesel buses, electrified tram networks [[operate|operate]] quietly and cut urban air pollution. ' +
      'Yet outdated substations often [[constrain|constrain]] how fast cities can [[scale|scale]] up clean transport. ' +
      'Modern metro lines require a [[continuous|continuous]] supply of stable voltage across tracks that [[stretch|stretch]] into suburban districts. ' +
      'By modernizing the regional power [[grid|grid]] early, authorities turn clean electricity into a lasting public [[asset|asset]] rather than a seasonal bottleneck.',
    zh: '在当前的经济氛围下，市政规划者面临着一项明确的首要任务：在不断上升的交通流量压垮市中心街道之前升级公共交通。与柴油公交形成鲜明对比的是，电气化有轨电车网络运转安静且能削减城市空气污染。然而，老旧的变电站往往限制了城市扩大清洁交通规模的速度。现代地铁线路需要在延伸至郊区的轨道沿线获得稳定电压的连续供应。通过尽早升级区域电网，当局能够把清洁电力转化为持久的公共资产，而非季节性的运行瓶颈。',
    questions: [
      {
        q: 'What currently limits the speed at which cities expand electrified transport?',
        options: [
          'A lack of passenger demand in suburban districts',
          'Outdated substations and grid capacity constraints',
          'Excessive noise produced by electrified tram networks'
        ],
        answer: 1,
        explain: '原文提到 outdated substations often constrain how fast cities can scale up clean transport（老旧变电站限制了扩大规模的速度）。'
      },
      {
        q: 'Modernizing the regional power grid can turn clean electricity into a long-term public asset.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 0,
        explain: 'TRUE。末句直接对应 turn clean electricity into a lasting public asset。'
      }
    ]
  },
  {
    id: 'rp-04',
    badge: '11.28 核心词 · 商业消费',
    topic: '品牌与市场竞争',
    title: 'Why Established Brands Embrace Agile Innovation',
    targetWords: [
      'luxury', 'brand', 'sophisticated', 'demonstrate', 'identity',
      'innovation', 'premium', 'appeal', 'consumer', 'compete',
      'deploy', 'viable', 'ubiquitous', 'launch', 'venture'
    ],
    clozeWords: ['luxury', 'sophisticated', 'appeal', 'deploy', 'viable', 'ubiquitous'],
    body:
      'Even a heritage [[luxury|luxury]] [[brand|brand]] can no longer rely purely on history to [[compete|compete]] in a market shaped by [[ubiquitous|ubiquitous]] social media. ' +
      'Today’s [[sophisticated|sophisticated]] [[consumer|consumer]] expects every [[premium|premium]] product to [[demonstrate|demonstrate]] genuine environmental responsibility alongside craftsmanship. ' +
      'When a small design [[venture|venture]] plans to [[launch|launch]] a refillable skincare line, its fresh [[identity|identity]] often holds stronger [[appeal|appeal]] for younger buyers than traditional advertising. ' +
      'Consequently, established firms increasingly [[deploy|deploy]] cross-disciplinary teams to test [[viable|viable]] low-waste packaging and sustain continuous [[innovation|innovation]].',
    zh: '在无处不在的社交媒体塑造的市场中，即便是历史悠久的奢侈品牌也无法再单纯依靠历史底蕴去竞争。如今精明老练的消费者期望每一件高端产品在展现精湛工艺的同时，还能证明其真诚的环境责任感。当一家小型设计创业公司计划推出可替换装护肤系列时，其鲜明的品牌形象对年轻买家往往比传统广告更具吸引力。因此，老牌企业越来越多地调动跨学科团队来测试切实可行的低浪费包装，并维持持续创新。',
    questions: [
      {
        q: 'Traditional advertising alone is still sufficient for heritage luxury brands to win younger buyers.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 1,
        explain: 'FALSE。原文明确说明传统品牌不能再单纯依赖历史底蕴，且新锐品牌的环保定位比传统广告对年轻买家更具吸引力。'
      },
      {
        q: 'Why do established firms deploy cross-disciplinary teams?',
        options: [
          'To test viable low-waste packaging and keep innovating',
          'To raise prices on all conventional luxury items',
          'To replace online stores with physical boutiques'
        ],
        answer: 0,
        explain: '末句指出 deploy cross-disciplinary teams to test viable low-waste packaging and sustain continuous innovation。'
      }
    ]
  },
  {
    id: 'rp-05',
    badge: '高频遗忘 · 论证逻辑',
    topic: '学术评估与辨析',
    title: 'Distinguishing Plausible Evidence from Obscure Claims',
    targetWords: [
      'appraisal', 'collate', 'obscure', 'claim', 'correspond',
      'estimate', 'reject', 'justify', 'conviction', 'analogy',
      'distinguish', 'warrant', 'linger', 'reinforce'
    ],
    clozeWords: ['appraisal', 'collate', 'obscure', 'correspond', 'justify', 'warrant'],
    body:
      'Before policy analysts accept any dramatic health [[claim|claim]], they must [[collate|collate]] independent trial records for an objective [[appraisal|appraisal]]. ' +
      'Too often, commercial brochures rely on [[obscure|obscure]] footnotes or a misleading [[analogy|analogy]] to [[justify|justify]] high prices, even when clinical outcomes fail to [[correspond|correspond]] to marketing promises. ' +
      'Skilled reviewers [[distinguish|distinguish]] verified statistics from personal [[conviction|conviction]], and they [[reject|reject]] flawed studies whose sample sizes do not [[warrant|warrant]] national spending. ' +
      'Even when public doubts [[linger|linger]], transparent peer review helps [[reinforce|reinforce]] trust in careful cost [[estimate|estimate]] reports.',
    zh: '在政策分析师采信任何惊人的健康宣称之前，他们必须核对整理独立试验记录以进行客观评估。商业宣传册常常依赖晦涩模糊的脚注或误导性的类比来为高价辩护，即便临床结果并不符合营销承诺。经验丰富的评审者能够区分核实过的统计数据与个人主观信念，并驳回那些样本量不足以证明值得全国投入的缺陷研究。即便公众疑虑依然萦绕，透明的同行评审也能帮助强化人们对严谨成本估算报告的信任。',
    questions: [
      {
        q: 'What do skilled reviewers reject?',
        options: [
          'All independent clinical trials',
          'Flawed studies whose sample sizes do not justify national spending',
          'Any health report containing statistical estimates'
        ],
        answer: 1,
        explain: '原文指出 they reject flawed studies whose sample sizes do not warrant national spending。'
      },
      {
        q: 'Commercial brochures sometimes use misleading analogies even when results do not match promises.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 0,
        explain: 'TRUE。原文第二句明确指出宣传册常借 obscure footnotes or a misleading analogy 来粉饰高价，尽管实际效果与承诺并不相符。'
      }
    ]
  },
  {
    id: 'rp-06',
    badge: '11.30 核心词 · 身心职场',
    topic: '压力与职场适应',
    title: 'Managing Chronic Pressure and Metabolic Health',
    targetWords: [
      'pressure', 'metabolic', 'instinct', 'behave', 'arrangement',
      'load', 'concern', 'interact', 'presence', 'perform',
      'adaptation', 'mature', 'shrink', 'maintain'
    ],
    clozeWords: ['pressure', 'metabolic', 'arrangement', 'load', 'adaptation', 'shrink'],
    body:
      'When intense workplace [[pressure|pressure]] persists for months, employees rarely [[behave|behave]] with the calm clarity needed to [[perform|perform]] creative tasks. ' +
      'Human survival [[instinct|instinct]] treats a heavy email [[load|load]] like physical danger, disturbing sleep and long-term [[metabolic|metabolic]] balance. ' +
      'As far as occupational doctors are [[concern|concerned]], a flexible work [[arrangement|arrangement]] is no longer an optional perk but an essential [[adaptation|adaptation]]. ' +
      'Allowing teams to [[interact|interact]] in supportive check-ins while protecting quiet focus time helps [[maintain|maintain]] morale as stress-related absences [[shrink|shrink]]. ' +
      'Even the calm [[presence|presence]] of [[mature|mature]] mentors steadies younger colleagues during busy quarters.',
    zh: '当高强度的职场压力持续数月时，员工很难保持镇定清晰的头脑去完成创造性任务。人类的生存本能会把繁重的邮件负荷当作身体危险来应对，从而扰乱睡眠与长期新陈代谢平衡。在职业健康医生看来，弹性工作安排已不再是可有可无的福利，而是一项必要的适应机制。让团队在支持性的沟通中互动交流，同时保护安静的专注时段，有助于在与压力相关的缺勤减少的同时维持士气。即便只是成熟导师沉稳地在场陪伴，也能在繁忙季度稳住年轻同事的心态。',
    questions: [
      {
        q: 'Occupational doctors regard flexible work arrangements as an unnecessary luxury.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 1,
        explain: 'FALSE。原文明确写出 is no longer an optional perk but an essential adaptation（不再是可选福利，而是必要适应机制）。'
      },
      {
        q: 'How does the human survival instinct react to a heavy workload?',
        options: [
          'It treats chronic workload like physical danger, disrupting sleep and metabolism',
          'It automatically boosts creative performance without rest',
          'It eliminates the need for mentor support'
        ],
        answer: 0,
        explain: '原文指出生存本能会把 heavy email load 当作身体危险，从而扰乱睡眠和新陈代谢平衡。'
      }
    ]
  },
  {
    id: 'rp-07',
    badge: '历史核心词 · 生态政策',
    topic: '环境与资源治理',
    title: 'Reclaiming Degraded Regions Through Green Policy',
    targetWords: [
      'region', 'reclaim', 'uproot', 'threaten', 'consumption',
      'fuel', 'stream', 'material', 'exist', 'emerge',
      'accumulate', 'abandon', 'integrate', 'proposal'
    ],
    clozeWords: ['reclaim', 'threaten', 'consumption', 'accumulate', 'abandon', 'integrate'],
    body:
      'Decades of heavy mining once left this coastal [[region|region]] scarred, forcing storms to [[uproot|uproot]] hillside trees and [[threaten|threaten]] local farms. ' +
      'Industrial waste continued to [[accumulate|accumulate]] near every mountain [[stream|stream]], while high fossil [[fuel|fuel]] [[consumption|consumption]] worsened seasonal haze. ' +
      'Rather than [[abandon|abandon]] the valley, civic leaders backed a bold ecological [[proposal|proposal]] to [[reclaim|reclaim]] damaged soil and recycle construction [[material|material]]. ' +
      'Gradually, native wetlands began to [[emerge|emerge]] where toxic pits used to [[exist|exist]]. ' +
      'Today, planners [[integrate|integrate]] solar microgrids with community forestry so clean industry and natural habitats thrive together.',
    zh: '数十年的重度采矿曾让这座沿海地区满目疮痍，导致风暴将山坡树木连根拔起并危及当地农田。工业废料持续在每条山间溪流旁堆积，而高企的化石燃料消耗则加剧了季节性雾霾。市政领导者没有放弃这片山谷，而是支持了一项大胆的生态提案，旨在复垦受损土壤并回收建筑材料。渐渐地，昔日毒坑所在之处开始浮现出原生湿地。如今，规划者将太阳能微电网与社区林地整合起来，使清洁产业与自然栖息地共同繁荣。',
    questions: [
      {
        q: 'What happened after civic leaders backed the ecological proposal?',
        options: [
          'Local residents abandoned the coastal valley permanently',
          'Native wetlands gradually reappeared and soil was reclaimed',
          'Fossil fuel consumption doubled across hillside farms'
        ],
        answer: 1,
        explain: '原文指出当局采纳生态提案后，受损土壤得到复垦，native wetlands began to emerge（原生湿地逐渐恢复浮现）。'
      },
      {
        q: 'Construction materials in the valley were recycled as part of the recovery plan.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 0,
        explain: 'TRUE。原文明确写出 to reclaim damaged soil and recycle construction material。'
      }
    ]
  },
  {
    id: 'rp-08',
    badge: '学习方法 · 认知进阶',
    topic: '记忆科学',
    title: 'From Feeble Memorization to Active Cognitive Mastery',
    targetWords: [
      'feeble', 'cognitive', 'mindset', 'rigid', 'acquisition',
      'commitment', 'approach', 'technique', 'potential', 'reward',
      'apply', 'assign', 'progress', 'compassion'
    ],
    clozeWords: ['cognitive', 'rigid', 'acquisition', 'commitment', 'technique', 'potential'],
    body:
      'Copying isolated word lists without context is a [[feeble|feeble]] strategy for long-term vocabulary [[acquisition|acquisition]]. ' +
      'Psychologists explain that a [[rigid|rigid]] cramming [[mindset|mindset]] overloads short-term recall while starving deeper [[cognitive|cognitive]] connections. ' +
      'By contrast, a spaced retrieval [[approach|approach]] encourages learners to [[apply|apply]] new expressions inside meaningful paragraphs and [[assign|assign]] honest difficulty tags to slippery items. ' +
      'With steady daily [[commitment|commitment]], even a five-minute cold-test [[technique|technique]] unlocks remarkable memory [[potential|potential]]. ' +
      'Most importantly, treating occasional forgetting with [[compassion|compassion]] rather than frustration keeps learners motivated until visible [[progress|progress]] brings its own [[reward|reward]].',
    zh: '脱离语境孤立地抄写单词表，对于长期词汇习得而言是一种收效微弱的策略。心理学家解释说，僵化的死记硬背心态会让短期记忆超负荷，却无法建立深层的认知联结。相比之下，间隔提取法鼓励学习者在有意义的段落中应用新表达，并为容易滑走的词条标记真实的掌握难度。只要保持每天稳定的投入，哪怕是五分钟的裸词冷测技巧，也能释放惊人的记忆潜力。最重要的是，带着温和包容而非挫败感去面对偶尔的遗忘，能让学习者持续保持动力，直到肉眼可见的进步带来最好的回报。',
    questions: [
      {
        q: 'According to psychologists, what is wrong with a rigid cramming mindset?',
        options: [
          'It overloads short-term recall without building deep cognitive links',
          'It takes too little time to see any short-term spelling gain',
          'It prevents learners from ever reading short paragraphs'
        ],
        answer: 0,
        explain: '原文第二句直接说明 a rigid cramming mindset overloads short-term recall while starving deeper cognitive connections。'
      },
      {
        q: 'The passage recommends tagging difficult words honestly and practicing spaced retrieval.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 0,
        explain: 'TRUE。原文第三句提到 spaced retrieval approach 鼓励在段落中应用表达并 assign honest difficulty tags。'
      }
    ]
  },
  {
    id: 'rp-09',
    badge: '12.01 核心词 · 海洋生态',
    topic: '海洋与栖息地保护',
    title: 'Protecting Coastal Habitats and Sheltered Reefs',
    targetWords: [
      'considerable', 'visible', 'characteristic', 'shellfish', 'raft',
      'degrade', 'annually', 'frequent', 'heal', 'mild',
      'feed', 'scheme'
    ],
    clozeWords: ['considerable', 'characteristic', 'degrade', 'annually', 'heal', 'scheme'],
    body:
      'Marine biologists devote [[considerable|considerable]] attention to shallow estuaries where [[visible|visible]] kelp forests shelter juvenile fish and [[shellfish|shellfish]]. ' +
      'A [[characteristic|characteristic]] feature of these coastal waters is a floating mussel [[raft|raft]], which helps filter sediment before waves [[degrade|degrade]] fragile shorelines. ' +
      'Researchers monitor reef salinity [[annually|annually]], noting that [[frequent|frequent]] summer heatwaves make damaged coral slower to [[heal|heal]] than during [[mild|mild]] winters. ' +
      'Because diverse seagrass meadows [[feed|feed]] migratory sea turtles, local councils backed a community restoration [[scheme|scheme]] to protect nursery bays year-round.',
    zh: '海洋生物学家对浅水河口倾注了大量关注，那里肉眼可见的海藻林庇护着幼鱼和贝类。这些沿海水域的一个典型特征是漂浮的贻贝养殖排架，它能在海浪侵蚀脆弱海岸线前过滤泥沙。研究人员每年监测珊瑚礁盐度，发现频繁的夏季热浪使受损珊瑚比在温和冬季时恢复得更慢。由于多样的海草床为迁徙海龟提供食物，地方议会支持了一项社区生态修复计划，全年保护这些育幼海湾。',
    questions: [
      {
        q: 'Coral reefs recover more quickly during frequent summer heatwaves than in mild winters.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 1,
        explain: 'FALSE。原文明确指出频繁的夏季热浪使受损珊瑚比在温和冬季时恢复得更慢（slower to heal）。'
      },
      {
        q: 'Why do floating mussel rafts benefit fragile shorelines?',
        options: [
          'They attract migratory turtles away from bays',
          'They filter sediment before waves erode the coast',
          'They increase ocean salinity during winter'
        ],
        answer: 1,
        explain: '原文第二句指出 floating mussel raft helps filter sediment before waves degrade fragile shorelines。'
      }
    ]
  },
  {
    id: 'rp-10',
    badge: '12.01 核心词 · 考古工艺',
    topic: '古代器物与声学',
    title: 'Decoding Ancient Artifacts and Acoustic Chambers',
    targetWords: [
      'artifact', 'acoustic', 'analogous', 'inanimate', 'lining',
      'fibre', 'aroma', 'disclose', 'calibre', 'repertoire',
      'involve', 'contrary'
    ],
    clozeWords: ['artifact', 'acoustic', 'analogous', 'disclose', 'calibre', 'contrary'],
    body:
      'Museum curators recently examined a ceremonial clay [[artifact|artifact]] discovered inside an [[acoustic|acoustic]] stone hall whose curved ceiling produced echoes [[analogous|analogous]] to a modern concert chamber. ' +
      'Although the vessel itself seemed an [[inanimate|inanimate]] relic, microscopic inspection of its resin [[lining|lining]] revealed woven plant [[fibre|fibre]] and traces of a spiced cedar [[aroma|aroma]]. ' +
      'These clues [[disclose|disclose]] the high technical [[calibre|calibre]] of ancient artisans, whose musical [[repertoire|repertoire]] did not simply [[involve|involve]] loud drums. ' +
      '[[contrary|Contrary]] to earlier assumptions, rituals relied on subtle resonance tailored to quiet stone alcoves.',
    zh: '博物馆策展人近期检测了一件礼仪陶制器物，它出土于一座声学石厅，其弧形穹顶能产生类似于现代音乐厅的回声。尽管器皿本身看似只是一件无生命的遗物，对其树脂内衬的显微检验却发现了编织植物纤维与一丝雪松香料的余香。这些线索揭示了古代工匠高超的工艺水准——他们的音乐曲目并非仅仅包含震耳的鼓声。与早期假设相反，当时仪式依赖的是为幽静石室量身定制的精妙共鸣。',
    questions: [
      {
        q: 'What did microscopic inspection of the vessel’s lining reveal?',
        options: [
          'Modern metal repairs added in the nineteenth century',
          'Woven plant fibres and traces of cedar aroma',
          'Written scores of loud ceremonial drum songs'
        ],
        answer: 1,
        explain: '原文第二句指出对其内衬的显微检查发现了 woven plant fibre 与 spiced cedar aroma。'
      },
      {
        q: 'Earlier researchers underestimated the subtlety of rituals held inside the stone hall.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 0,
        explain: 'TRUE。末句 Contrary to earlier assumptions, rituals relied on subtle resonance 说明此前假设低估了仪式音效的细腻度。'
      }
    ]
  },
  {
    id: 'rp-11',
    badge: '12.02–03 场景词 · 航海体验',
    topic: '剑桥听力高频场景',
    title: 'Preparing for a Practical Coastal Sailing Taster',
    targetWords: [
      'harbour', 'bay', 'tide', 'dinghy', 'sail',
      'instructor', 'taster', 'practical', 'terminology', 'wetsuit',
      'locker', 'valuables', 'certificate', 'recommend', 'prepare',
      'reasonable'
    ],
    clozeWords: ['harbour', 'tide', 'dinghy', 'terminology', 'valuables', 'certificate'],
    body:
      'Every Saturday morning, the [[harbour|harbour]] club hosts a two-hour sailing [[taster|taster]] across a calm sheltered [[bay|bay]]. ' +
      'Before launching a lightweight [[dinghy|dinghy]], a qualified [[instructor|instructor]] checks the morning [[tide|tide]] and teaches [[practical|practical]] safety rules alongside basic nautical [[terminology|terminology]]. ' +
      'Staff [[recommend|recommend]] that newcomers arrive early to [[prepare|prepare]] a warm [[wetsuit|wetsuit]] and lock away watches or other [[valuables|valuables]] inside a waterproof [[locker|locker]]. ' +
      'For a [[reasonable|reasonable]] fee, beginners can learn how to [[sail|sail]] cleanly around channel buoys and earn a completion [[certificate|certificate]].',
    zh: '每周六上午，海港俱乐部都会在风平浪静的避风海湾举办两小时帆船体验课。在将轻型小帆船推入水中前，持证教练会查看早潮潮汐，并在讲授基础航海术语的同时示范实用安全规范。工作人员建议新手提前到场，准备好保暖潜水服，并将手表或其他贵重物品锁进防水储物柜。只需合理费用，初学者就能学会围绕航道浮标平稳航行，并获得一张结业证书。',
    questions: [
      {
        q: 'What should newcomers store inside a waterproof locker before going on the water?',
        options: [
          'Their wetsuits and printed certificates',
          'Watches and other personal valuables',
          'Channel buoys used by the instructor'
        ],
        answer: 1,
        explain: '原文指出工作人员建议 lock away watches or other valuables inside a waterproof locker。'
      },
      {
        q: 'The instructor checks the morning tide after launching the dinghy into the bay.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 1,
        explain: 'FALSE。原文明确说明是 Before launching a lightweight dinghy（下水前）查看早潮。'
      }
    ]
  },
  {
    id: 'rp-12',
    badge: '11.28 核心词 · 媒介时代',
    topic: '数字传播与个体',
    title: 'How Digital Media Amplify Trends and Identity',
    targetWords: [
      'trend', 'medium', 'amplify', 'fragment', 'phenomenon',
      'era', 'swift', 'unique', 'detect', 'automatically',
      'effectively', 'feedback', 'individual', 'ensure'
    ],
    clozeWords: ['medium', 'amplify', 'phenomenon', 'detect', 'feedback', 'ensure'],
    body:
      'In the modern video [[era|era]], a short clip can turn a quiet local hobby into a global [[trend|trend]] within hours. ' +
      'Unlike print journalism, an algorithmic social [[medium|medium]] can [[amplify|amplify]] every brief [[fragment|fragment]] of music or humor, creating a [[swift|swift]] cultural [[phenomenon|phenomenon]]. ' +
      'Automated platforms [[detect|detect]] viewer reactions [[automatically|automatically]], pushing tailored recommendations to each [[individual|individual]] feed based on real-time [[feedback|feedback]]. ' +
      'While this helps creators express a [[unique|unique]] artistic voice [[effectively|effectively]], media educators urge users to verify sources so viral clips [[ensure|ensure]] accuracy as well as speed.',
    zh: '在现代短视频时代，一段简短的视频就能在数小时内把一个小众的本地爱好变成全球潮流。与纸质新闻不同，算法驱动的社交媒介能放大音乐或幽默的每一个简短片段，制造出迅速扩散的文化现象。自动化平台会自动侦测观众反应，依据实时反馈向每个人的信息流推送定制推荐。虽然这有助于创作者高效表达独特的艺术声音，但媒介教育者呼吁用户核实信息来源，从而让爆款短片在追求速度的同时确保准确性。',
    questions: [
      {
        q: 'How do automated social platforms decide what to push to each user’s feed?',
        options: [
          'They detect viewer reactions automatically using real-time feedback',
          'They publish only articles reviewed by print journalists',
          'They hide short music fragments from global audiences'
        ],
        answer: 0,
        explain: '原文指出平台会 detect viewer reactions automatically，并依据 real-time feedback 推送内容。'
      },
      {
        q: 'Media educators believe speed matters more than accuracy in viral clips.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 1,
        explain: 'FALSE。末句强调要核实来源以 ensure accuracy as well as speed（兼顾准确性与速度）。'
      }
    ]
  },
  {
    id: 'rp-13',
    badge: '11.26 核心词 · 商业供应链',
    topic: '商业战略与风控',
    title: 'Managing Uncertainty in Global Supply Chains',
    targetWords: [
      'uncertainty', 'chain', 'route', 'channel', 'platform',
      'device', 'digital', 'internal', 'vision', 'dominant',
      'drawback', 'weakness', 'stake', 'default'
    ],
    clozeWords: ['uncertainty', 'route', 'dominant', 'drawback', 'stake', 'default'],
    body:
      'Amid economic [[uncertainty|uncertainty]], manufacturers cannot rely on a single shipping [[route|route]] or sales [[channel|channel]] across their global supply [[chain|chain]]. ' +
      'Even a [[dominant|dominant]] electronics firm making every smart [[device|device]] in one hub faces a major [[drawback|drawback]]: one storm can expose [[internal|internal]] [[weakness|weakness]] and trigger costly contract [[default|default]]. ' +
      'To protect every partner’s financial [[stake|stake]], forward-looking executives share a clear [[vision|vision]] built on a unified [[digital|digital]] tracking [[platform|platform]]. ' +
      'By rerouting freight before bottlenecks widen, diversified networks stay resilient when single-region suppliers stall.',
    zh: '在经济不确定性之中，制造商无法在整个全球供应链中只依赖单一航运路线或销售渠道。即便是占据主导地位、在同一枢纽生产全部智能设备的电子企业，也面临一个重大缺点：一场风暴就可能暴露内部弱点并引发代价高昂的合同违约。为了保护每位合作伙伴的财务利益，有远见的高管们共同秉持建立在统一数字追踪平台上的清晰愿景。通过在瓶颈扩大前重新调配货运，多元化网络就能在单一地区供应商停摆时保持韧性。',
    questions: [
      {
        q: 'What major drawback does a single-hub manufacturer face during severe storms?',
        options: [
          'Internal weaknesses can be exposed and lead to contract default',
          'Smart devices automatically lose digital platform access forever',
          'Sales channels immediately double without extra shipping routes'
        ],
        answer: 0,
        explain: '原文第二句指出即便主导企业也面临重大缺点：一场风暴就可能暴露 internal weakness 并引发 contract default。'
      },
      {
        q: 'A unified digital tracking platform helps protect partners’ financial stakes.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 0,
        explain: 'TRUE。原文第三句直接写出 To protect every partner’s financial stake ... built on a unified digital tracking platform。'
      }
    ]
  },
  {
    id: 'rp-14',
    badge: '11.22–23 核心词 · 组织治理',
    topic: '职场决策与监督',
    title: 'Balancing Autonomy and Accountability at Headquarters',
    targetWords: [
      'headquarters', 'autonomy', 'judgment', 'pattern', 'manifest',
      'intention', 'conscious', 'professional', 'stress', 'conflict',
      'decision', 'corrupt', 'acknowledge', 'assess'
    ],
    clozeWords: ['headquarters', 'autonomy', 'judgment', 'conflict', 'corrupt', 'assess'],
    body:
      'Regional branch managers often ask corporate [[headquarters|headquarters]] for greater [[autonomy|autonomy]] so they can respond locally instead of waiting days for every [[decision|decision]]. ' +
      'Yet granting freedom without clear oversight can cloud [[judgment|judgment]] under quarterly [[stress|stress]], allowing subtle [[corrupt|corrupt]] practices to [[manifest|manifest]] in procurement bids. ' +
      'When teams [[acknowledge|acknowledge]] an unusual spending [[pattern|pattern]] early, auditors can [[assess|assess]] whether a [[conflict|conflict]] of interest arose from honest error or deliberate [[intention|intention]]. ' +
      'Combining [[conscious|conscious]] ethical training with transparent [[professional|professional]] reviews keeps local agility aligned with company integrity.',
    zh: '区域分公司经理经常向公司总部请求更大的自主权，以便就地迅速响应，而不必为每项决策苦等数日。然而，若只下放自由而缺乏清晰监管，在季度业绩压力下判断力就可能受蒙蔽，从而使隐蔽的腐败行为在采购招标中显现出来。当团队及早正视异常的支出模式时，审计人员就能评估利益冲突究竟源于无心之失还是蓄意为之。将有意识的职业伦理培训与透明的专业审查结合起来，才能让地方灵活性与企业诚信保持一致。',
    questions: [
      {
        q: 'Why do regional branch managers request greater autonomy from headquarters?',
        options: [
          'To avoid transparent professional reviews',
          'To respond locally without waiting days for every decision',
          'To increase quarterly stress on procurement teams'
        ],
        answer: 1,
        explain: '原文第一句指出分公司请求更多自主权是为了 respond locally instead of waiting days for every decision。'
      },
      {
        q: 'Early detection of unusual spending patterns helps auditors assess possible conflicts of interest.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 0,
        explain: 'TRUE。原文第三句明确说明及早正视异常支出模式能帮助审计员评估利益冲突。'
      }
    ]
  },
  {
    id: 'rp-15',
    badge: '12.01 & 11.26 · 社会发展',
    topic: '扶贫培训与就业',
    title: 'Lifting Rural Families Out of Poverty Through Skill Schemes',
    targetWords: [
      'poverty', 'aspiration', 'scheme', 'rotation', 'batch',
      'switch', 'invest', 'resource', 'promising', 'viable',
      'combine', 'effort', 'progress', 'meaningful'
    ],
    clozeWords: ['poverty', 'aspiration', 'rotation', 'invest', 'viable', 'meaningful'],
    body:
      'Breaking cycles of rural [[poverty|poverty]] requires turning each teenager’s career [[aspiration|aspiration]] into a [[viable|viable]] livelihood rather than offering temporary handouts. ' +
      'Under one regional apprenticeship [[scheme|scheme]], local colleges [[invest|invest]] shared lab [[resource|resource]] budgets so every seasonal [[batch|batch]] of trainees experiences a workshop [[rotation|rotation]]. ' +
      'Participants learn how to [[switch|switch]] between solar maintenance and agri-tech repair, a [[promising|promising]] mix that helps [[combine|combine]] classroom theory with steady income. ' +
      'Through sustained community [[effort|effort]], towns track measurable [[progress|progress]] and watch young technicians build [[meaningful|meaningful]] careers close to home.',
    zh: '打破乡村贫困循环需要把每位青少年的职业抱负转化为切实可行的生计，而不仅仅是提供临时救济。在一项区域学徒计划下，地方学院共同投入共享实验室资源预算，让每一批季节性学员都能参与车间轮岗培训。参与者学习在太阳能维护与农业科技维修之间切换技能，这种大有前途的组合有助于将课堂理论与稳定收入结合起来。通过持续的社区努力，城镇追踪到可衡量的进步，并见证年轻技师在家乡附近建立起有意义的职业生涯。',
    questions: [
      {
        q: 'According to the passage, temporary handouts alone are enough to break cycles of rural poverty.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 1,
        explain: 'FALSE。首句指出打破贫困循环需要把职业抱负转化为可行生计，rather than offering temporary handouts。'
      },
      {
        q: 'What does the apprenticeship rotation allow trainees to do?',
        options: [
          'Combine solar maintenance and agri-tech repair skills with real income',
          'Avoid attending any classroom theory sessions',
          'Move away from rural towns permanently after graduation'
        ],
        answer: 0,
        explain: '原文指出学员通过轮岗学会在太阳能维护与农业科技维修之间切换，将课堂理论与稳定收入结合起来。'
      }
    ]
  },
  {
    id: 'rp-16',
    badge: '11.28 & 11.22 · 科学探索',
    topic: '深海科考与未知',
    title: 'Expanding Our Scientific Horizon Beyond Conventional Limits',
    targetWords: [
      'horizon', 'seek', 'propel', 'random', 'compel',
      'native', 'capsule', 'underneath', 'collection', 'seal',
      'associate', 'statement', 'exact', 'figure'
    ],
    clozeWords: ['horizon', 'seek', 'propel', 'underneath', 'seal', 'exact'],
    body:
      'Oceanographers constantly [[seek|seek]] to push the scientific [[horizon|horizon]] beyond coastal charts. ' +
      'Compact battery thrusters [[propel|propel]] an uncrewed sampling [[capsule|capsule]] deep [[underneath|underneath]] Arctic ice shelves, where extreme currents [[compel|compel]] engineers to reinforce every watertight [[seal|seal]]. ' +
      'Rather than drifting in a [[random|random]] path, sensors gather a systematic [[collection|collection]] of thermal readings and [[native|native]] microbe traces. ' +
      'Back at the lab, researchers [[associate|associate]] each temperature jump with shifting currents before issuing an official [[statement|statement]] containing the [[exact|exact]] melt-rate [[figure|figure]].',
    zh: '海洋学家不断寻求将科学视野推向近海海图之外的未知边界。紧凑型电池推进器推动无人采样舱深入北极冰架下方，那里的极端洋流迫使工程师加固每一道防水密封。传感器并非随机漂流，而是系统性地采集温度读数和本土微生物痕迹的样本集。回到实验室后，研究人员把每一次温度跃升与洋流变化关联起来，再发布包含精确融化速率数据的官方声明。',
    questions: [
      {
        q: 'Why do engineers reinforce every watertight seal on the sampling capsule?',
        options: [
          'Because extreme currents beneath the ice demand high durability',
          'Because the capsule carries human divers for weeks',
          'Because researchers want the capsule to drift at random'
        ],
        answer: 0,
        explain: '原文第二句写出 where extreme currents compel engineers to reinforce every watertight seal。'
      },
      {
        q: 'The capsule collects thermal readings in a systematic way rather than drifting randomly.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 0,
        explain: 'TRUE。原文第三句明确说明 Rather than drifting in a random path, sensors gather a systematic collection...'
      }
    ]
  }
];
