/**
 * Individual metadata for splitting historical multi-word bundles + crisp 15-20 word IELTS examples.
 * Eliminates all >2-word bundles and all >30-word concatenated paragraph examples.
 */

export const SPLIT_WORD_DATA = {
  // From Module 00 P1-P3 & P5-P7 & P11-P14
  magma: {
    pos: 'n.',
    meaning: '岩浆，熔岩',
    related: '主题关联：erupt / volcano / crust',
    mnemonic: '联想妈骂(magma)火气冲天=滚烫岩浆',
    collocation: 'molten magma / magma chamber',
    collocationTrans: '炽热岩浆 / 岩浆房',
    example: 'Geologists study how molten magma rises through cracks in the Earth’s crust before eruptions.',
    exampleTrans: '地质学家研究炽热岩浆在喷发前如何沿着地壳裂缝上升。'
  },
  erupt: {
    pos: 'v.',
    meaning: '喷发，爆发',
    related: '同根：eruption (n.)；主题：volcano / magma',
    mnemonic: 'e(出)+rupt(断)→冲破岩石而出=喷发',
    collocation: 'volcanic eruption / erupt violently',
    collocationTrans: '火山喷发 / 猛烈喷发',
    example: 'When an underwater volcano erupts, surrounding marine habitats undergo sudden temperature shifts.',
    exampleTrans: '当海底火山喷发时，周边的海洋栖息地会经历剧烈的温度变化。'
  },
  volcano: {
    pos: 'n.',
    meaning: '火山',
    related: '形容词：volcanic；主题：magma / erupt',
    mnemonic: '罗马火神 Vulcan 的山=火山',
    collocation: 'active / dormant volcano',
    collocationTrans: '活火山 / 休眠火山',
    example: 'Communities living near an active volcano rely on early warning systems for safety.',
    exampleTrans: '居住在活火山附近的社区依赖预警系统来保障安全。'
  },
  crust: {
    pos: 'n.',
    meaning: '地壳；面包硬皮',
    related: '地球分层：crust ↔ mantle ↔ core',
    mnemonic: '面包外皮(crust)包着里面=地壳',
    collocation: 'the Earth’s crust / outer crust',
    collocationTrans: '地球地壳 / 外层地壳',
    example: 'Tectonic plates in the Earth’s crust shift gradually, shaping mountain ranges over millions of years.',
    exampleTrans: '地球地壳中的构造板块逐渐移动，在数百万年间塑造出山脉。'
  },
  mantle: {
    pos: 'n.',
    meaning: '地幔；斗篷，披风',
    related: '地球分层：crust ↔ mantle ↔ core',
    mnemonic: '披在地球核心外的斗篷(mantle)=地幔',
    collocation: 'the Earth’s mantle / upper mantle',
    collocationTrans: '地幔 / 上地幔',
    example: 'Convection currents inside the Earth’s mantle slowly drive the movement of continental plates.',
    exampleTrans: '地幔内部的对流缓慢驱动着大陆板块的运动。'
  },
  core: {
    pos: 'n. / adj.',
    meaning: 'n. 地核，核心；adj. 核心的',
    related: '地球分层：crust ↔ mantle ↔ core；近义：central / essential',
    mnemonic: '苹果中间的果核(core)=核心/地核',
    collocation: 'core concept / the Earth’s core',
    collocationTrans: '核心概念 / 地核',
    example: 'Developing critical thinking lies at the core of higher education reform today.',
    exampleTrans: '培养批判性思维正是当今高等教育改革的核心所在。'
  },
  force: {
    pos: 'n. / v.',
    meaning: 'n. 力量，说服力，武力；v. 强迫',
    related: '近义：compel / strength；关联：reinforce',
    mnemonic: 're+in+force 强化→force 本身就是“力量”',
    collocation: 'acknowledge the force of an argument',
    collocationTrans: '承认论据的说服力',
    example: 'Such was the force of public opinion that policymakers quickly revised the housing plan.',
    exampleTrans: '公众舆论的力量如此强大，以至于决策者迅速修订了住房方案。'
  },
  European: {
    pos: 'adj. / n.',
    meaning: '欧洲的；欧洲人',
    related: '⚠️ 专有名词首字母必须大写；冠词用 a European（辅音 /j/ 开头）',
    mnemonic: 'Europe(欧洲)+an→欧洲的（注意用 a European）',
    collocation: 'a European country / European market',
    collocationTrans: '一个欧洲国家 / 欧洲市场',
    example: 'Several European cities have expanded cycling lanes to cut daily traffic emissions.',
    exampleTrans: '数座欧洲城市扩建了自行车道，以削减日常交通排放。'
  },
  silk: {
    pos: 'n.',
    meaning: '丝，丝绸',
    related: '主题：industry / raw material',
    mnemonic: '谐音“丝滑”→丝绸',
    collocation: 'the silk industry / raw silk',
    collocationTrans: '丝绸工业 / 生丝',
    example: 'Trade routes historically carried fine silk and spices across distant Asian and European markets.',
    exampleTrans: '历史上，贸易路线将精美的丝绸与香料运往遥远的亚欧市场。'
  },
  industry: {
    pos: 'n.',
    meaning: '工业，行业，产业',
    related: '派生：industrial (adj. 工业的)',
    mnemonic: 'in+dust(尘)+ry→工厂烟尘滚滚=工业/行业',
    collocation: 'manufacturing industry / stifle industry',
    collocationTrans: '制造业 / 抑制行业发展',
    example: 'Rapid automation has reshaped the manufacturing industry while creating demand for skilled technicians.',
    exampleTrans: '快速自动化重塑了制造业，同时也创造了对熟练技术工人的需求。'
  },
  limitation: {
    pos: 'n.',
    meaning: '局限性，限制，缺陷',
    related: '⚠️ 表具体缺陷时为可数名词，常加冠词或用复数 limitations',
    mnemonic: 'limit(限制)+ation→局限性',
    collocation: 'have clear limitations / overcome limitations',
    collocationTrans: '存在明显局限 / 克服局限性',
    example: 'Every research method has clear limitations that authors should acknowledge in their reports.',
    exampleTrans: '每种研究方法都有其明显局限，作者应当在报告中予以承认。'
  },
  flexibility: {
    pos: 'n.',
    meaning: '灵活性，弹性，适应性',
    related: '形容词：flexible；近义：agility',
    mnemonic: 'flex(弯曲)+ibility→能弯能伸=灵活性',
    collocation: 'show flexibility / workplace flexibility',
    collocationTrans: '展现灵活性 / 职场弹性',
    example: 'Greater workplace flexibility helps employees balance professional duties with family life.',
    exampleTrans: '更大的职场灵活性有助于员工平衡职业职责与家庭生活。'
  },
  muscle: {
    pos: 'n.',
    meaning: '肌肉，体力，力量',
    related: '主题：exercise / physical health',
    mnemonic: '词中 c 不发音，联想“马瘦(muscle)也有肌肉”',
    collocation: 'build muscle / muscle strength',
    collocationTrans: '增长肌肉 / 肌肉力量',
    example: 'Regular strength training builds muscle mass and protects joint health as people age.',
    exampleTrans: '规律的力量训练能增加肌肉量，并在人年长时保护关节健康。'
  },
  distort: {
    pos: 'v.',
    meaning: '曲解，歪曲，使变形',
    related: '派生：distorted (adj.)；反义：clarify',
    mnemonic: 'dis(偏)+tort(扭)→把事实拧歪=曲解/歪曲',
    collocation: 'distort the truth / distorted assumptions',
    collocationTrans: '歪曲事实 / 被扭曲的假设',
    example: 'Biased headlines can easily distort the truth and mislead readers on complex public issues.',
    exampleTrans: '带有偏见的标题很容易歪曲事实，并在复杂公共议题上误导读者。'
  },
  accuse: {
    pos: 'v.',
    meaning: '指控，指责，谴责',
    related: '固定搭配：accuse sb. of doing sth.（指控某人做某事）',
    mnemonic: 'ac+cuse(原因)→把过错原因推给你=指责',
    collocation: 'be accused of distorting / false accusations',
    collocationTrans: '被指控歪曲…… / 虚假指控',
    example: 'Several media outlets were accused of exaggerating minor risks to attract online clicks.',
    exampleTrans: '数家媒体因夸大微小风险以吸引网络点击而遭到指责。'
  },
  assumption: {
    pos: 'n.',
    meaning: '假定，假设，臆断',
    related: '动词：assume；搭配：make / challenge assumptions',
    mnemonic: 'as+sum(拿)+ption→先拿来当真的=假设',
    collocation: 'challenge assumptions / based on the assumption',
    collocationTrans: '质疑假设 / 基于……假定',
    example: 'Critical thinkers routinely challenge untested assumptions before accepting any popular claim.',
    exampleTrans: '批判性思考者在接受任何流行说法之前，通常会质疑未经检验的假设。'
  },
  entire: {
    pos: 'adj.',
    meaning: '全部的，整个的，完整的',
    related: '近义：whole / complete；副词：entirely',
    mnemonic: 'en+tire(完整)→从头到尾完整的=整个的',
    collocation: 'the entire plan / entire population',
    collocationTrans: '整个计划 / 全体人口',
    example: 'A single power failure disrupted subway services across the entire city during rush hour.',
    exampleTrans: '一次电力故障在高峰时段中断了整个城市的地铁服务。'
  },
  client: {
    pos: 'n.',
    meaning: '客户，委托人，当事人',
    related: '对比：customer（零售顾客）vs. client（专业服务客户）',
    mnemonic: 'clien(听从/依赖)+t→依赖专业顾问服务的人=客户',
    collocation: 'meet a client / client satisfaction',
    collocationTrans: '会见客户 / 客户满意度',
    example: 'Lawyers and consultants must protect client confidentiality under strict professional rules.',
    exampleTrans: '律师和顾问必须依据严格的职业规范保护客户隐私。'
  },
  concentration: {
    pos: 'n.',
    meaning: '专注，专心；浓度，集中',
    related: '动词：concentrate on；近义：focus / attention',
    mnemonic: 'con(共)+centr(中心)+ation→聚到中心=专注/浓度',
    collocation: 'demand intense concentration / high concentration',
    collocationTrans: '需要高度专注 / 高浓度',
    example: 'Background noise in open-plan offices often reduces employees’ concentration on complex tasks.',
    exampleTrans: '开放式办公室的背景噪音往往会降低员工对复杂任务的专注度。'
  },
  analyze: {
    pos: 'v.',
    meaning: '分析，剖析（英式拼作 analyse）',
    related: '名词：analysis（复数 analyses）',
    mnemonic: 'ana(分开)+lyze(松开)→拆开理清=分析',
    collocation: 'analyze data / analyze the root cause',
    collocationTrans: '分析数据 / 分析根本原因',
    example: 'Economists analyze long-term employment data before forecasting regional wage trends.',
    exampleTrans: '经济学家在预测区域薪资趋势前会分析长期就业数据。'
  },
  data: {
    pos: 'n.',
    meaning: '数据，资料（常作不可数或复数）',
    related: '搭配：data collection / collate the data',
    mnemonic: 'date(日期/给定事实)的复数兄弟→给出的事实=数据',
    collocation: 'analyze data / accurate data',
    collocationTrans: '分析数据 / 准确数据',
    example: 'Accurate survey data enables local councils to allocate school funding more fairly.',
    exampleTrans: '准确的调查数据使地方议会能够更公平地分配学校经费。'
  },
  evidence: {
    pos: 'n.',
    meaning: '证据，证明（⚠️ 不可数名词）',
    related: '形容词：evident；⚠️ 不可数，绝不加 a 或 -s',
    mnemonic: 'e(出)+vid(看)+ence→看得清清楚楚的东西=证据',
    collocation: 'solid evidence / conclude from the evidence',
    collocationTrans: '确凿证据 / 从证据推断',
    example: 'There is compelling scientific evidence that green spaces reduce urban heat islands.',
    exampleTrans: '有令人信服的科学证据表明绿地能够缓解城市热岛效应。'
  },
  conduct: {
    pos: 'v. / n.',
    meaning: 'v. 进行（调查/实验），引导；n. 行为举止',
    related: '近义：carry out；高频：conduct a survey',
    mnemonic: 'con(共同)+duct(引导)→带头干起来=进行/开展',
    collocation: 'conduct a survey / conduct research',
    collocationTrans: '开展调查 / 进行研究',
    example: 'University researchers conducted a nationwide survey on teenagers’ sleep quality.',
    exampleTrans: '大学研究人员开展了一项关于青少年睡眠质量的全国调查。'
  },
  significant: {
    pos: 'adj.',
    meaning: '显著的，重大的，有意义的',
    related: '副词：significantly（小作文“显著地”）；名词：significance',
    mnemonic: 'sign(标志)+ificant→有鲜明标志的=显著的',
    collocation: 'significant factor / significant progress',
    collocationTrans: '重要因素 / 显著进展',
    example: 'Solar power output experienced a significant increase across coastal provinces last year.',
    exampleTrans: '去年沿海省份的太阳能发电量出现了显著增长。'
  },
  factor: {
    pos: 'n.',
    meaning: '因素，要素',
    related: '近义：element / determinant；搭配：key / contributing factor',
    mnemonic: 'fact(做/事实)+or→起作用的要素=因素',
    collocation: 'a key factor in / contributing factor',
    collocationTrans: '……的关键因素 / 促成因素',
    example: 'Affordable childcare is a decisive factor influencing parents’ return to full-time work.',
    exampleTrans: '负担得起的托幼服务是影响父母重返全职工作的决定性因素。'
  },
  implication: {
    pos: 'n.',
    meaning: '含义，深远影响，暗示',
    related: '动词：imply；近义：consequence / effect',
    mnemonic: 'im(向内)+plic(折叠)+ation→折在里面的深意=含义/影响',
    collocation: 'profound implication / policy implications',
    collocationTrans: '深远影响 / 政策启示',
    example: 'Rising housing prices have profound social implications for young graduates.',
    exampleTrans: '不断上涨的房价对年轻毕业生有着深远的社会影响。'
  },
  feature: {
    pos: 'n. / v.',
    meaning: 'n. 特征，特色；v. 以……为特色',
    related: '近义：characteristic / trait；小作文：main features',
    mnemonic: 'feat(做)+ure→做出来的样子=特征/特色',
    collocation: 'key feature / summarize main features',
    collocationTrans: '关键特征 / 概括主要特征',
    example: 'The chart highlights two striking features of household energy consumption since 2010.',
    exampleTrans: '该图表突出了自 2010 年以来家庭能源消耗的两个显著特征。'
  },
  characteristic: {
    pos: 'n. / adj.',
    meaning: 'n. 特点，特性；adj. 特有的',
    related: '近义：feature / attribute',
    mnemonic: 'character(性格)+istic→独特性格=特点/特有的',
    collocation: 'defining characteristic / shared characteristics',
    collocationTrans: '决定性特征 / 共同特征',
    example: 'Adaptability is a defining characteristic of resilient urban communities.',
    exampleTrans: '适应能力是具有韧性的城市社区的决定性特征。'
  },
  benefit: {
    pos: 'n. / v.',
    meaning: 'n. 好处，益处；v. 受益，有益于',
    related: '形容词：beneficial；反义：drawback',
    mnemonic: 'bene(好)+fit(做)→做出来的益处=好处',
    collocation: 'benefits outweigh drawbacks / benefit from',
    collocationTrans: '利大于弊 / 从……中受益',
    example: 'In the long run, the health benefits of clean air far outweigh industrial compliance costs.',
    exampleTrans: '从长远来看，清洁空气带来的健康益处远大于工业合规成本。'
  },
  primary: {
    pos: 'adj.',
    meaning: '主要的，首要的，初级的',
    related: '对比：secondary（次要的）；副词：primarily',
    mnemonic: 'prim(第一)+ary→排第一位的=主要的/初级的',
    collocation: 'primary source / primary education',
    collocationTrans: '主要来源 / 初等教育',
    example: 'Exhaust from private vehicles remains the primary source of fine particulate air pollution.',
    exampleTrans: '私家车尾气仍然是细颗粒物空气污染的主要来源。'
  },
  secondary: {
    pos: 'adj.',
    meaning: '次要的，第二位的，中等的',
    related: '对比：primary（主要的）；搭配：secondary school',
    mnemonic: 'second(第二)+ary→排第二的=次要的/中学的',
    collocation: 'of secondary importance / secondary education',
    collocationTrans: '处于次要地位 / 中等教育',
    example: 'Cost is of secondary importance when public safety standards are at stake.',
    exampleTrans: '当公共安全标准岌岌可危时，成本是次要考虑的因素。'
  },
  superior: {
    pos: 'adj. / n.',
    meaning: 'adj. 优于的，更高的；n. 上级',
    related: '⚠️ 固定搭配 be superior to（不接 than）；反义：inferior to',
    mnemonic: 'super(上)+ior→在上面=更优的',
    collocation: 'far superior to / superior quality',
    collocationTrans: '远优于…… / 卓越品质',
    example: 'High-speed rail is often superior to short-haul flights in terms of carbon efficiency.',
    exampleTrans: '就碳排放效率而言，高铁往往优于短途航班。'
  },
  inferior: {
    pos: 'adj. / n.',
    meaning: 'adj. 劣于的，较差的；n. 下级',
    related: '⚠️ 固定搭配 be inferior to（不接 than）；反义：superior to',
    mnemonic: 'infer(下)+ior→在下面=较差的/劣于的',
    collocation: 'be inferior to / inferior substitutes',
    collocationTrans: '劣于…… / 劣质替代品',
    example: 'Cheap synthetic materials proved inferior to traditional timber in humid coastal climates.',
    exampleTrans: '在潮湿的沿海气候下，廉价合成材料被证明不如传统木材耐用。'
  },
  increase: {
    pos: 'v. / n.',
    meaning: '增加，增长，上升',
    related: '反义：decrease / decline；小作文：increase sharply',
    mnemonic: 'in(向内)+crease(长)→往里长=增加',
    collocation: 'increase steadily / a sharp increase in',
    collocationTrans: '稳步增长 / ……的急剧增长',
    example: 'Public spending on vocational training increased steadily between 2015 and 2022.',
    exampleTrans: '2015 年至 2022 年间，职业培训方面的公共支出稳步增长。'
  },
  decline: {
    pos: 'v. / n.',
    meaning: '下降，衰退；婉拒（不及物表下降，无被动）',
    related: '近义：decrease / drop / dwindle；⚠️ 表下降无被动',
    mnemonic: 'de(向下)+cline(斜)→往下倾斜=下降/衰退',
    collocation: 'decline sharply / in decline',
    collocationTrans: '急剧下降 / 处于衰退中',
    example: 'Birth rates have continued to decline across several industrialized nations over recent decades.',
    exampleTrans: '近几十年来，多个工业化国家的出生率持续下降。'
  },
  fluctuate: {
    pos: 'v.',
    meaning: '波动，起伏不定（不及物动词）',
    related: '名词：fluctuation；小作文高频词：fluctuate wildly',
    mnemonic: 'fluct(波浪)+uate→像水波一样上下起伏=波动',
    collocation: 'fluctuate wildly / fluctuate around 20%',
    collocationTrans: '剧烈波动 / 在 20% 上下波动',
    example: 'Global grain prices fluctuated wildly due to extreme weather and supply chain delays.',
    exampleTrans: '受极端天气和供应链延误影响，全球粮食价格剧烈波动。'
  },
  stable: {
    pos: 'adj.',
    meaning: '稳定的，稳固的',
    related: '名词：stability；搭配：remain stable（小作文持平）',
    mnemonic: 'st(站)+able→站得稳稳当当=稳定的',
    collocation: 'remain stable / stable employment',
    collocationTrans: '保持稳定 / 稳定就业',
    example: 'Water consumption in residential areas remained relatively stable throughout the five-year period.',
    exampleTrans: '在这五年期间，居民区用水量一直保持相对稳定。'
  },
  predict: {
    pos: 'v.',
    meaning: '预测，预言，预报',
    related: '派生：prediction (n.) / predictable (adj.)；近义：forecast',
    mnemonic: 'pre(提前)+dict(说)→提前说出来=预测',
    collocation: 'predict accurately / be predicted to',
    collocationTrans: '准确预测 / 预计将……',
    example: 'Economists predict that remote work will remain common across knowledge-based sectors.',
    exampleTrans: '经济学家预测，远程办公在知识密集型行业仍将保持普遍。'
  },
  project: {
    pos: 'v. / n.',
    meaning: 'v. 预计，投射；n. 项目，工程',
    related: '小作文未来图神词：be projected to do（预计将……）',
    mnemonic: 'pro(向前)+ject(投)→往前投出计划=项目/预计',
    collocation: 'be projected to rise / extend the project',
    collocationTrans: '预计将上升 / 拓展项目',
    example: 'Urban populations are projected to exceed 65% of the global total by 2040.',
    exampleTrans: '到 2040 年，城市人口预计将超过全球总人口的 65%。'
  },
  aspect: {
    pos: 'n.',
    meaning: '方面，层面，外观',
    related: '近义：dimension / facet；搭配：in every aspect',
    mnemonic: 'a+spect(看)→看过去的这一面=方面',
    collocation: 'every aspect of life / key aspect',
    collocationTrans: '生活的方方面面 / 关键层面',
    example: 'Digital literacy influences nearly every aspect of modern civic and professional life.',
    exampleTrans: '数字素养几乎影响着现代公民和职业生活的方方面面。'
  },
  perspective: {
    pos: 'n.',
    meaning: '视角，观点，透视法',
    related: '近义：viewpoint / standpoint；搭配：from a broader perspective',
    mnemonic: 'per(穿透)+spect(看)+ive→看透问题的角度=视角',
    collocation: 'from a broader perspective / diverse perspectives',
    collocationTrans: '从更宏观的视角来看 / 多元视角',
    example: 'Studying history helps citizens view current policy debates from a much broader perspective.',
    exampleTrans: '学习历史有助于公民从更宏观的视角看待当前的政策辩论。'
  },
  context: {
    pos: 'n.',
    meaning: '背景，语境，上下文',
    related: '搭配：in this context / social context',
    mnemonic: 'con(共同)+text(文本)→上下文连在一起=语境/背景',
    collocation: 'in this context / historical context',
    collocationTrans: '在此语境下 / 历史背景',
    example: 'Individual words can convey very different meanings depending on the social context.',
    exampleTrans: '根据社会语境的不同，单个词语可以传达截然不同的含义。'
  },
  policy: {
    pos: 'n.',
    meaning: '政策，方针，保单',
    related: '关联：policymaker（决策者）；搭配：announce / enforce a policy',
    mnemonic: 'polic(城邦/政治)+y→国家治策=政策',
    collocation: 'public policy / implement a new policy',
    collocationTrans: '公共政策 / 实施新政策',
    example: 'Municipal governments must enforce transparent housing policies to assist young families.',
    exampleTrans: '市政当局必须执行透明的住房政策，以帮助年轻家庭。'
  },
  strategy: {
    pos: 'n.',
    meaning: '策略，战略，规划',
    related: '形容词：strategic；近义：approach / tactic',
    mnemonic: 'strat(铺开/军队)+egy→排兵布阵=战略/策略',
    collocation: 'long-term strategy / adopt a strategy',
    collocationTrans: '长期策略 / 采取策略',
    example: 'Investing in preventive healthcare is a cost-effective strategy for aging societies.',
    exampleTrans: '投资预防性医疗是老龄化社会极具成本效益的策略。'
  },
  personality: {
    pos: 'n.',
    meaning: '性格，个性，名人',
    related: '近义：character / temperament',
    mnemonic: 'personal(个人的)+ity→个人独有特质=性格/个性',
    collocation: 'shape one’s personality / outgoing personality',
    collocationTrans: '塑造个性 / 外向性格',
    example: 'Early childhood experiences play a vital role in shaping an individual’s personality.',
    exampleTrans: '童年早期的经历在塑造个人性格方面起着至关重要的作用。'
  },
  imagination: {
    pos: 'n.',
    meaning: '想象力，创造力',
    related: '动词：imagine；形容词：imaginative / creative',
    mnemonic: 'image(画面)+ination→脑中造出画面的能力=想象力',
    collocation: 'spark imagination / vivid imagination',
    collocationTrans: '激发想象力 / 丰富想象力',
    example: 'Unstructured outdoor play encourages children to develop curiosity and vivid imagination.',
    exampleTrans: '自由的户外玩耍鼓励孩子培养好奇心和丰富的想象力。'
  },
  creative: {
    pos: 'adj.',
    meaning: '有创造力的，创新的',
    related: '动词：create；名词：creativity',
    mnemonic: 'create(创造)+ive→充满创造力的',
    collocation: 'creative thinking / creative solutions',
    collocationTrans: '创造性思维 / 创意解决方案',
    example: 'Art classes cultivate creative thinking skills that also benefit scientific problem solving.',
    exampleTrans: '艺术课程能够培养同样有助于解决科学问题的创造性思维能力。'
  },
  layer: {
    pos: 'n. / v.',
    meaning: 'n. 层，层次；v. 分层放置',
    related: '搭配：a thick layer of / multi-layered',
    mnemonic: 'lay(铺放)+er→铺起来的一层一层的东西=层',
    collocation: 'a thick layer of dust / ozone layer',
    collocationTrans: '厚厚一层灰尘 / 臭氧层',
    example: 'Protective coatings add an extra layer of durability to wooden coastal bridges.',
    exampleTrans: '保护涂层为木质沿海桥梁增加了一层额外的耐用性。'
  },
  apparent: {
    pos: 'adj.',
    meaning: '显而易见的；表面上的',
    related: '副词：apparently；近义：obvious / evident',
    mnemonic: 'ap+par(出现)+ent→明摆着出现的=显而易见的',
    collocation: 'become apparent / for no apparent reason',
    collocationTrans: '变得显而易见 / 无缘无故',
    example: 'It soon became apparent that older subway lines could no longer meet peak demand.',
    exampleTrans: '很快便显而易见，老旧地铁线路已无法满足高峰期需求。'
  },
  assume: {
    pos: 'v.',
    meaning: '假设，假定；承担（责任）',
    related: '名词：assumption；搭配：assume responsibility',
    mnemonic: 'as+sum(拿)+e→先拿来当真的=假设；扛上肩=承担',
    collocation: 'assume responsibility / safely assume that',
    collocationTrans: '承担责任 / 合理假设……',
    example: 'Public broadcasters must assume responsibility for verifying facts before publishing breaking news.',
    exampleTrans: '公共广播机构在发布突发新闻前必须承担核实事实的责任。'
  },
  rehearsal: {
    pos: 'n.',
    meaning: '排练，预演，复述',
    related: '动词：rehearse；搭配：dress rehearsal',
    mnemonic: 're(再)+hear(听)+sal→演出前反复听练=排练',
    collocation: 'dress rehearsal / mental rehearsal',
    collocationTrans: '带妆彩排 / 心理预演',
    example: 'Careful rehearsal before a speaking test significantly lowers anxiety and improves clarity.',
    exampleTrans: '口语考试前认真排练能显著降低紧张感并提升表达清晰度。'
  },
  replay: {
    pos: 'v. / n.',
    meaning: '重放，回放，重赛',
    related: '联想：rehearse / review',
    mnemonic: 're(再)+play(播放)→再放一遍=重放',
    collocation: 'instant replay / replay in one’s mind',
    collocationTrans: '即时回放 / 在脑海中重现',
    example: 'Athletes frequently replay recorded matches to spot tiny flaws in their technique.',
    exampleTrans: '运动员经常回放比赛录像，以发现技术上的细微缺陷。'
  },
  efficient: {
    pos: 'adj.',
    meaning: '效率高的，行之有效的',
    related: '名词：efficiency；副词：efficiently；区别：effective（有效）',
    mnemonic: 'ef(出)+fic(做)+ient→干活出成效=高效率的',
    collocation: 'energy-efficient / work efficiently',
    collocationTrans: '节能高效的 / 高效工作',
    example: 'Modern electric buses provide a far more energy-efficient alternative to diesel coaches.',
    exampleTrans: '现代电动巴士为柴油客车提供了一种节能得多的高效替代方案。'
  },
  efficiency: {
    pos: 'n.',
    meaning: '效率，效能（不可数）',
    related: '形容词：efficient；搭配：improve efficiency',
    mnemonic: 'efficient 变名词词尾 -cy = 效率',
    collocation: 'boost efficiency / fuel efficiency',
    collocationTrans: '提升效率 / 燃油效率',
    example: 'Streamlining administrative procedures can dramatically boost efficiency across public hospitals.',
    exampleTrans: '精简行政流程能够大幅提升公立医院的运转效率。'
  },
  logic: {
    pos: 'n.',
    meaning: '逻辑，逻辑学，条理性',
    related: '形容词：logical；反义：flawed logic / illogical',
    mnemonic: '谐音“逻辑”',
    collocation: 'flawed logic / follow the logic',
    collocationTrans: '有缺陷的逻辑 / 顺着逻辑理解',
    example: 'Although the essay used sophisticated words, its underlying logic remained weak.',
    exampleTrans: '尽管这篇文章使用了高级词汇，但其底层逻辑依然薄弱。'
  },
  journal: {
    pos: 'n.',
    meaning: '学术期刊，日志，日报',
    related: '同义替换：magazine / periodical',
    mnemonic: 'journ(日)+al→每日/定期出版物=期刊/日志',
    collocation: 'scientific journal / peer-reviewed journal',
    collocationTrans: '科学期刊 / 同行评审期刊',
    example: 'The medical breakthrough was first published in a peer-reviewed international journal.',
    exampleTrans: '这项医学突破最初发表在一份经同行评审的国际期刊上。'
  },
  scientific: {
    pos: 'adj.',
    meaning: '科学的，严谨系统的',
    related: '名词：science / scientist',
    mnemonic: 'scient(科学)+ific→科学严谨的',
    collocation: 'scientific evidence / scientific journal',
    collocationTrans: '科学证据 / 科学期刊',
    example: 'Public policy on climate risk must be grounded in rigorous scientific research.',
    exampleTrans: '针对气候风险的公共政策必须建立在严谨的科学研究基础之上。'
  },
  engage: {
    pos: 'v.',
    meaning: '参加，吸引（注意力），雇用',
    related: '固定搭配：engage in（参与）/ engage with；形容词：engaging',
    mnemonic: 'en(进入)+gage(约定/保证)→投入参与其中=参与/吸引',
    collocation: 'engage in community work / engage students',
    collocationTrans: '参与社区工作 / 吸引学生投入',
    example: 'Interactive experiments engage students far better than passive textbook lectures.',
    exampleTrans: '互动实验比被动的课本讲授更能吸引学生投入学习。'
  },
  challenge: {
    pos: 'n. / v.',
    meaning: 'n. 挑战，难题；v. 质疑，向……挑战',
    related: '搭配：challenge assumptions / tackle a challenge',
    mnemonic: 'call(喊)+enge→叫阵挑战=挑战/质疑',
    collocation: 'pose a challenge / challenge assumptions',
    collocationTrans: '构成挑战 / 质疑假设',
    example: 'Aging populations pose a long-term financial challenge to national pension systems.',
    exampleTrans: '人口老龄化对国家养老金体系构成了长期财务挑战。'
  },
  capture: {
    pos: 'v. / n.',
    meaning: '捕获，记录，吸引（注意力）',
    related: '词根 capt(抓)；搭配：capture attention / carbon capture',
    mnemonic: 'capt(抓)+ure→一把抓住记录下来=捕获/记录',
    collocation: 'capture public attention / capture data',
    collocationTrans: '吸引公众注意 / 采集数据',
    example: 'Well-designed infographics capture readers’ attention and clarify complex survey findings.',
    exampleTrans: '设计精良的信息图表能够吸引读者注意并阐明复杂的调查发现。'
  },
  sensitive: {
    pos: 'adj.',
    meaning: '敏感的，体贴的，易受影响的',
    related: '搭配：be sensitive to；注意区分：sensible（明智的）',
    mnemonic: 'sens(感觉)+itive→感觉敏锐的=敏感的/体贴的',
    collocation: 'be sensitive to noise / sensitive data',
    collocationTrans: '对噪音敏感 / 敏感数据',
    example: 'Coastal wetlands are highly sensitive to rising sea levels and industrial runoff.',
    exampleTrans: '沿海湿地对海平面上升和工业径流高度敏感。'
  },
  flare: {
    pos: 'n. / v.',
    meaning: 'n. 照明弹，闪光；v. 突然爆发，加剧',
    related: '搭配：flare up（突然爆发）',
    mnemonic: '联想 flame(火焰)→火焰突然窜起=闪光/爆发',
    collocation: 'flare up / solar flare',
    collocationTrans: '突然爆发 / 太阳耀斑',
    example: 'Tensions over water rights can quickly flare up during prolonged regional droughts.',
    exampleTrans: '在长期区域干旱期间，围绕水权的紧张局势可能会迅速激化爆发。'
  },
  section: {
    pos: 'n.',
    meaning: '部分，章节，部门',
    related: '词根 sect(切)；近义：segment / division',
    mnemonic: 'sect(切)+ion→切分出来的一块=部分/章节',
    collocation: 'a section of / reading section',
    collocationTrans: '……的一部分 / 阅读部分',
    example: 'A large section of the historic harbor has been restored for public leisure.',
    exampleTrans: '历史海港的一大片区域已修缮完毕，供公众休闲使用。'
  },
  vital: {
    pos: 'adj.',
    meaning: '至关重要的，生死攸关的',
    related: '高频句型：play a vital role in；近义：crucial / essential',
    mnemonic: 'vit(生命)+al→关乎生命的=至关重要的',
    collocation: 'play a vital role in / vital signs',
    collocationTrans: '在……中起关键作用 / 生命体征',
    example: 'Clean drinking water plays a vital role in preventing infectious diseases.',
    exampleTrans: '清洁的饮用水在预防传染病方面发挥着至关重要的作用。'
  },
  mental: {
    pos: 'adj.',
    meaning: '心理的，精神的，智力的',
    related: '对比：physical（身体的）；搭配：mental health',
    mnemonic: 'ment(心智)+al→心智层面的=心理的/精神的',
    collocation: 'mental health / mental picture',
    collocationTrans: '心理健康 / 脑海画面',
    example: 'Excessive screen time is closely linked to growing mental fatigue among adolescents.',
    exampleTrans: '过度使用屏幕与青少年日益加剧的精神疲劳密切相关。'
  },
  peel: {
    pos: 'v. / n.',
    meaning: 'v. 剥皮，削皮；n. 果皮',
    related: '学习隐喻：peel off（剥洋葱拆长难句）',
    mnemonic: '剥掉果皮(peel)露出果肉=剥皮/果皮',
    collocation: 'peel away / orange peel',
    collocationTrans: '剥掉 / 橘子皮',
    example: 'Analysts peel away modifiers step by step to expose the core clause of a sentence.',
    exampleTrans: '分析者逐层剥离修饰成分，从而露出句子的核心主干。'
  },
  site: {
    pos: 'n.',
    meaning: '现场，遗址，地点，网站',
    related: '同音区分：sight（视力）vs. cite（引用）vs. site（地点）',
    mnemonic: 'sit(坐落)+e→建筑坐落的地方=场地/遗址',
    collocation: 'mining site / heritage site',
    collocationTrans: '采矿场 / 遗产遗址',
    example: 'Engineers inspected the construction site carefully before approving the safety permit.',
    exampleTrans: '工程师在批准安全许可前仔细勘查了施工现场。'
  },
  further: {
    pos: 'adj. / adv. / v.',
    meaning: '更进一步的，更远的；v. 促进',
    related: '区分：farther（物理距离更远）vs. further（程度更进一步）',
    mnemonic: 'far 的比较级变体→更深一步=进一步的',
    collocation: 'further investigation / further destruction',
    collocationTrans: '进一步调查 / 进一步破坏',
    example: 'The preliminary findings clearly warrant further study over a longer timeframe.',
    exampleTrans: '初步研究结果显然有必要在更长的时间跨度内作进一步研究。'
  },
  effort: {
    pos: 'n.',
    meaning: '努力，尝试，精力',
    related: '搭配：make an effort / devote effort to doing',
    mnemonic: 'ef(出)+fort(力量)→把力量使出来=努力',
    collocation: 'acknowledge sb.’s effort / joint effort',
    collocationTrans: '认可某人的努力 / 共同努力',
    example: 'Sustained community effort transformed the neglected riverfront into a thriving park.',
    exampleTrans: '社区持续的努力将荒废的河岸改造成了一座生机勃勃的公园。'
  },
  assign: {
    pos: 'v.',
    meaning: '指派，分配，布置',
    related: '名词：assignment（作业/任务）',
    mnemonic: 'as(给)+sign(标记)→打上名字标记派活=指派/分配',
    collocation: 'assign a task to sb. / assign roles',
    collocationTrans: '给某人分派任务 / 分配角色',
    example: 'Team leaders should assign tasks clearly so every member understands their responsibility.',
    exampleTrans: '团队负责人应当清晰分派任务，使每位成员都明确自身职责。'
  },
  task: {
    pos: 'n.',
    meaning: '任务，工作，作业',
    related: '近义：duty / assignment；搭配：assign a task',
    mnemonic: 't+ask→派下来要求你做的事=任务',
    collocation: 'assign a task / daunting task',
    collocationTrans: '分派任务 / 艰巨任务',
    example: 'Coordinating disaster relief across remote mountain villages is a demanding task.',
    exampleTrans: '协调偏远山村的救灾工作是一项艰巨的任务。'
  },
  division: {
    pos: 'n.',
    meaning: '部门，划分，分歧，除法',
    related: '动词：divide；形近：vision（视野）',
    mnemonic: 'di(分开)+vis(切)+ion→切分出来的块=部门/分歧',
    collocation: 'each division / digital division',
    collocationTrans: '每个部门 / 鸿沟分歧',
    example: 'Each division of the company submitted an annual budget proposal in October.',
    exampleTrans: '公司各个部门都在十月份提交了年度预算提案。'
  },
  progress: {
    pos: 'n. / v.',
    meaning: 'n. 进展，进步（⚠️ 不可数）；v. 进步',
    related: '⚠️ 不可数名词：make progress（绝不加 a / -s）',
    mnemonic: 'pro(向前)+gress(走)→往前走=进展/进步',
    collocation: 'maintain progress / make steady progress',
    collocationTrans: '保持进展 / 取得稳步进展',
    example: 'Despite early setbacks, medical researchers have made steady progress toward a vaccine.',
    exampleTrans: '尽管早期遭遇挫折，医学研究人员在研发疫苗方面仍取得了稳步进展。'
  },
  setting: {
    pos: 'n.',
    meaning: '环境，背景，设定',
    related: '近义：environment / context；搭配：in a formal setting',
    mnemonic: 'set(布置)+ting→搭好的背景舞台=环境/背景',
    collocation: 'in a stressful setting / academic setting',
    collocationTrans: '在高压环境中 / 学术环境',
    example: 'Young learners often absorb new vocabulary faster in an interactive classroom setting.',
    exampleTrans: '年轻学习者在互动课堂环境中往往能更快吸收新词汇。'
  },
  lead: {
    pos: 'v. / n.',
    meaning: 'v. 导致，引领（三态 lead - led - led）；n. 领先地位',
    related: '固定搭配：lead to（导致，to 为介词）',
    mnemonic: '领头羊走在前面(lead)引导方向→引领/导致',
    collocation: 'lead to conflict / take the lead',
    collocationTrans: '引发冲突 / 占据领先地位',
    example: 'Lack of transparent communication can easily lead to misunderstandings inside large organizations.',
    exampleTrans: '缺乏透明沟通很容易在大型组织内部引发误解。'
  },
  behavior: {
    pos: 'n.',
    meaning: '行为，举止（英式 behaviour，⚠️ 不可数）',
    related: '动词：behave；⚠️ 不可数名词',
    mnemonic: 'be+have(表现)→一个人的表现=行为',
    collocation: 'reinforce positive behavior / consumer behavior',
    collocationTrans: '强化积极行为 / 消费者行为',
    example: 'Clear incentives can effectively encourage pro-environmental behavior among city residents.',
    exampleTrans: '明确的激励措施能够有效鼓励城市居民采取环保行为。'
  },
  meaningful: {
    pos: 'adj.',
    meaning: '有意义的，重要的，意味深长的',
    related: '反义：meaningless；近义：constructive / significant',
    mnemonic: 'meaning(意义)+ful(满)→充满意义的',
    collocation: 'meaningful feedback / meaningful change',
    collocationTrans: '有意义的反馈 / 实质性改变',
    example: 'Constructive dialogue provides a far more meaningful solution than rigid punishment.',
    exampleTrans: '建设性对话比死板的惩罚能提供更有意义的解决办法。'
  },
  corrupt: {
    pos: 'adj. / v.',
    meaning: 'adj. 腐败的，贪腐的；v. 腐蚀，使堕落',
    related: '名词：corruption (腐败)；近义：unethical',
    mnemonic: 'cor(全)+rupt(坏/断)→彻底烂掉=腐败的',
    collocation: 'corrupt practices / fight corruption',
    collocationTrans: '腐败行为 / 反腐败',
    example: 'Independent audits help prevent corrupt practices from undermining public infrastructure projects.',
    exampleTrans: '独立审计有助于防止腐败行为破坏公共基础设施项目。'
  },
  decision: {
    pos: 'n.',
    meaning: '决定，决策，决断力',
    related: '动词：decide；形容词：decisive（果断的）',
    mnemonic: 'de(下)+cis(切)+ion→一刀切定=决定/决策',
    collocation: 'make a decision / policy decision',
    collocationTrans: '作出决定 / 政策决策',
    example: 'Governments must weigh both economic and ecological costs before making major decisions.',
    exampleTrans: '政府在作出重大决策前必须权衡经济成本与生态成本。'
  },
  tutor: {
    pos: 'n. / v.',
    meaning: 'n. 导师，私人教师；v. 辅导',
    related: '名词：tuition（学费/指导）；搭配：make an appointment with a tutor',
    mnemonic: 'tut(保护/教导)+or(人)→指导你的老师=导师',
    collocation: 'personal tutor / seek guidance from a tutor',
    collocationTrans: '私人导师 / 向导师寻求指导',
    example: 'Weekly meetings with a university tutor help freshmen adapt to academic writing standards.',
    exampleTrans: '每周与大学导师会面有助于大一新生适应学术写作规范。'
  },

  // Splitting 5 semi-duplicate 2-word bundles
  propose: {
    pos: 'v.',
    meaning: '提议，建议；求婚',
    related: '名词：proposal；注意：propose doing / that sb. (should) do',
    mnemonic: 'pro(向前)+pose(摆)→摆出方案=提议',
    collocation: 'propose a new policy / propose building',
    collocationTrans: '提出新政策 / 提议修建',
    example: 'City planners proposed expanding the tram network to relieve downtown traffic congestion.',
    exampleTrans: '城市规划者提议扩建有轨电车网络，以缓解市中心交通拥堵。'
  },
  reduce: {
    pos: 'v.',
    meaning: '减少，降低，缩减',
    related: '名词：reduction；近义：curb / cut / shrink',
    mnemonic: 're(回)+duce(引导)→往回拉少=减少',
    collocation: 'reduce fuel consumption / reduce emissions',
    collocationTrans: '减少燃料消耗 / 削减排放',
    example: 'Subsidizing clean public transport helps cities reduce greenhouse gas emissions substantially.',
    exampleTrans: '补贴清洁公共交通有助于城市大幅削减温室气体排放。'
  },
  consume: {
    pos: 'v.',
    meaning: '消耗，消费，吃喝',
    related: '派生：consumer (消费者) / consumption (消耗量)',
    mnemonic: 'con(全)+sume(拿取)→全取光用掉=消耗/消费',
    collocation: 'consume energy / time-consuming',
    collocationTrans: '消耗能源 / 耗时的',
    example: 'Older household appliances often consume nearly twice as much electricity as modern models.',
    exampleTrans: '老旧家用电器消耗的电量往往是现代型号的近两倍。'
  },
  phrase: {
    pos: 'n. / v.',
    meaning: 'n. 短语，词组，措辞；v. 措辞表达',
    related: '搭配：collocation / fixed phrase',
    mnemonic: 'phras(说)+e→连成小串的话=短语/措辞',
    collocation: 'a useful phrase / idiom and phrase',
    collocationTrans: '实用短语 / 习语词组',
    example: 'Recording useful academic phrases in context makes essay writing far more natural.',
    exampleTrans: '在语境中记录实用的学术短语能让论文写作更加地道自然。'
  },
  'manage to': {
    pos: 'v. phr.',
    meaning: '设法成功做到（强调克服困难最终做成）',
    related: '同义：succeed in doing；区分：try to do（尝试但不一定成）',
    mnemonic: 'man(手)+age→亲手克服困难搞定=设法做成',
    collocation: 'manage to overcome / manage to regain confidence',
    collocationTrans: '设法克服 / 设法重拾信心',
    example: 'Despite limited funding, the coastal town managed to restore its damaged wetlands within five years.',
    exampleTrans: '尽管资金有限，这座沿海城镇还是在五年内设法修复了受损湿地。'
  },
  organise: {
    pos: 'v.',
    meaning: '组织，筹备，整理（英式拼写）',
    related: '美式拼写：organize；配对词：operate (运转)',
    mnemonic: 'organ(器官)+ise→把分散部分排成器官般有序=组织',
    collocation: 'organise community events',
    collocationTrans: '组织社区活动',
    example: 'Local volunteers helped organise a neighbourhood recycling workshop last weekend.',
    exampleTrans: '上周末当地志愿者协助组织了一场社区回收利用工作坊。'
  },
  genuine: {
    pos: 'adj.',
    meaning: '真诚的，真正的，货真价实的',
    related: '配对词：concern (担忧关心)；反义：artificial / fake',
    mnemonic: 'genu(生来)+ine→天性流露不掺假=真诚的/真正的',
    collocation: 'show genuine concern',
    collocationTrans: '表现出真诚的关心',
    example: 'Students respond positively when mentors show genuine interest in their progress.',
    exampleTrans: '当导师对学生的进步表现出真诚关心时，学生会给出积极回应。'
  }
};

/**
 * Concise 15-20 word IELTS examples replacing any >30-word paragraph examples or missing examples.
 */
export const SHORT_EXAMPLES = {
  maintain: {
    en: 'Governments must maintain strict air quality standards even during periods of rapid industrial growth.',
    zh: '即使在工业高速增长时期，政府也必须维持严格的空气质量标准。'
  },
  'intense / intensity': {
    en: 'Intense market competition has forced many manufacturers to invest heavily in automated production.',
    zh: '激烈的市场竞争迫使许多制造商大力投资自动化生产。'
  },
  reveal: {
    en: 'Long-term surveys reveal a clear link between green urban spaces and lower resident stress.',
    zh: '长期调查揭示了城市绿地与较低居民压力之间的清晰关联。'
  },
  'genuine / concern': {
    en: 'Local residents expressed genuine concern over how the new highway would affect nearby wetlands.',
    zh: '当地居民对新建高速公路将如何影响附近湿地表达了真诚的关切。'
  },
  'ignore / accurate': {
    en: 'Researchers cannot afford to ignore minor errors if they aim to publish accurate data.',
    zh: '如果研究人员旨在发表准确数据，就不能忽视微小的误差。'
  },
  'emotion / act': {
    en: 'Experienced negotiators stay calm under pressure instead of letting strong emotion dictate how they act.',
    zh: '经验丰富的谈判者在压力下保持冷静，而不是让强烈情绪支配自己的行动。'
  },
  'negative / judgment': {
    en: 'Teachers should avoid making hasty negative judgments before observing a student’s steady progress.',
    zh: '教师在观察学生的稳步进步之前，应避免作出仓促的负面评判。'
  },
  'opponent / invalid': {
    en: 'During the televised debate, she proved that her opponent’s statistical argument was completely invalid.',
    zh: '在电视辩论中，她证明了对手的统计论据完全站不住脚。'
  },
  transform: {
    en: 'Clean solar microgrids can transform remote rural villages by providing reliable daily electricity.',
    zh: '清洁太阳能微电网能够通过提供可靠的日常电力彻底改变偏远乡村。'
  },
  pressure: {
    en: 'Many young professionals face immense pressure to balance demanding careers with personal health.',
    zh: '许多年轻职场人士面临着平衡高强度工作与个人健康的巨大压力。'
  },
  'look forward to doing': {
    en: 'Our research team is looking forward to receiving constructive feedback on the initial proposal.',
    zh: '我们的研究团队正期待收到关于初步提案的建设性反馈。'
  },
  'as if / as though': {
    en: 'He spoke about marine biology as if he had conducted decades of deep-sea fieldwork.',
    zh: '他谈起海洋生物学时，仿佛自己曾进行过数十年的深海实地考察。'
  },
  'command / obey': {
    en: 'We cannot command natural ecosystems sustainably except by obeying their ecological limits.',
    zh: '要可持续地驾驭自然生态系统，我们唯有先顺从其生态边界。'
  },
  'alternative / solution': {
    en: 'Engineers proposed an alternative solution to reduce traffic congestion without widening downtown roads.',
    zh: '工程师们提出了一个替代方案，无需拓宽市中心道路即可缓解交通拥堵。'
  },
  'retire / retirement': {
    en: 'Raising the statutory retirement age sparks heated debate across many rapidly aging economies.',
    zh: '提高法定退休年龄在许多快速老龄化的经济体中引发了热烈辩论。'
  },
  considerable: {
    en: 'Considerable investment in public rail networks is needed before commuters abandon private cars.',
    zh: '在通勤者放弃私家车之前，公共铁路网络需要相当可观的投资。'
  },
  debate: {
    en: 'Public funding for space exploration continues to spark lively debate among taxpayers and scientists.',
    zh: '对太空探索的公共资助继续在纳税人和科学家之间引发热烈辩论。'
  },
  'react / detect': {
    en: 'Sensitive coastal sensors can detect subtle tidal shifts long before storms reach the shore.',
    zh: '灵敏的海岸传感器能在风暴抵达岸边前很久就探测到细微的潮汐变化。'
  },
  alien: {
    en: 'Introducing alien plant species without careful testing can quickly threaten fragile native ecosystems.',
    zh: '未经仔细测试就引入外来植物物种，可能会迅速威胁脆弱的本土生态系统。'
  },
  civilisation: {
    en: 'Archaeologists uncovered ancient irrigation canals that once sustained a thriving desert civilisation.',
    zh: '考古学家发掘出了曾经支撑起繁荣沙漠文明的古代灌溉渠。'
  },
  'interrupt / interrupted': {
    en: 'Severe winter storms interrupted the supply of raw materials to factories across the region.',
    zh: '严酷的冬季风暴中断了该地区各地工厂的原材料供应。'
  },
  'supply / raw material': {
    en: 'Manufacturers are diversifying suppliers to protect their steady supply of essential raw materials.',
    zh: '制造商正在实现供应商多元化，以保障关键原材料的稳定供应。'
  },
  stifle: {
    en: 'Excessively rigid regulations can stifle innovation and discourage small startups from entering the market.',
    zh: '过度僵化的法规会扼杀创新，并打击小型初创企业进入市场的积极性。'
  },
  migration: {
    en: 'Seasonal bird migration patterns are shifting as global temperatures alter traditional nesting habitats.',
    zh: '随着全球气温改变传统筑巢栖息地，候鸟的季节性迁徙规律正在发生改变。'
  },
  complex: {
    en: 'Urban air pollution is a complex issue that requires coordinated policies across transport and industry.',
    zh: '城市空气污染是一个复杂议题，需要交通与工业领域的协同政策。'
  },
  issue: {
    en: 'Governments must address the pressing issue of affordable housing before social disparities widen.',
    zh: '政府必须在社会差距扩大之前解决负担得起住房这一紧迫议题。'
  },
  'biologist / biology': {
    en: 'Marine biologists monitor coral reefs closely to understand how ocean warming affects sea life.',
    zh: '海洋生物学家密切监测珊瑚礁，以了解海洋变暖如何影响海洋生物。'
  },
  'define / depend': {
    en: 'Success in long-term projects depends heavily on how clearly leaders define early milestones.',
    zh: '长期项目的成功很大程度上取决于领导者如何清晰界定早期里程碑。'
  },
  'organise / operate': {
    en: 'Volunteers helped organise backstage tours so visitors could learn how the historic theatre operates.',
    zh: '志愿者协助组织了后台参观，使访客得以了解这座历史剧院是如何运转的。'
  },
  magazine: {
    en: 'Many readers now prefer digital subscriptions over printed weekly magazines and daily newspapers.',
    zh: '许多读者如今更偏爱数字订阅，而非纸质周刊杂志和日报。'
  },
  'disappear / row': {
    en: 'Printed catalogues are starting to disappear from public libraries, replaced by rows of computers.',
    zh: '纸质目录正在从公共图书馆消失，取而代之的是一排排电脑。'
  },
  'reserve / recognize': {
    en: 'She reserved a front seat early and recognized the keynote speaker almost at once.',
    zh: '她早早预订了前排座位，并且几乎一眼就认出了主旨演讲人。'
  },
  'attack / indicate': {
    en: 'Recent audits indicate that outdated security protocols leave public databases vulnerable to attack.',
    zh: '近期审计表明，过时的安全协议使公共数据库容易受到攻击。'
  },
  vertebrate: {
    en: 'Marine mammals and birds are warm-blooded vertebrates adapted to vastly different ecological niches.',
    zh: '海洋哺乳动物与鸟类是适应了截然不同生态位的温血脊椎动物。'
  },
  'counter / observe': {
    en: 'Field researchers observe animal behavior patiently to counter flawed assumptions with real evidence.',
    zh: '野外研究人员耐心观察动物行为，用真实证据反驳有缺陷的假设。'
  },
  'tend / tendency': {
    en: 'Exhausted drivers tend to react more slowly when unexpected hazards appear on dark highways.',
    zh: '疲惫的司机在黑暗高速公路上遇到突发危险时，往往反应更慢。'
  },
  'expect / expectation': {
    en: 'High-speed trains exceeded passenger expectations by cutting regional travel times nearly in half.',
    zh: '高铁将区域出行时间缩短了近一半，超越了乘客的预期。'
  },
  appraisal: {
    en: 'Annual performance appraisals work best when managers offer concrete, constructive feedback.',
    zh: '当管理者提供具体且有建设性的反馈时，年度绩效评估的效果最佳。'
  },
  collate: {
    en: 'Analysts spent two weeks collating survey responses from twelve participating secondary schools.',
    zh: '分析师花了两周时间核对整理了十二所参与中学的调查问卷反馈。'
  },
  lament: {
    en: 'Older residents often lament the rapid loss of neighborhood bookshops to online retail giants.',
    zh: '年长居民常常对社区书店在网络零售巨头冲击下迅速消失感到惋惜。'
  },
  'mindset': {
    en: 'Adopting a growth mindset helps learners treat early mistakes as valuable diagnostic feedback.',
    zh: '采取成长型思维模式有助于学习者把早期失误视为宝贵的诊断性反馈。'
  },
  'rigid': {
    en: 'Rigid academic curricula often leave little room for creative experimentation and independent thought.',
    zh: '僵化的学术课程设置往往几乎没有给创意实验与独立思考留出空间。'
  },
  'conflict': {
    en: 'Transparent workplace guidelines help resolve internal conflicts before they damage team morale.',
    zh: '透明的职场准则有助于在内部冲突损害团队士气之前将其化解。'
  },
  'shrink': {
    en: 'Without sustained investment, rural populations will continue to shrink over the next two decades.',
    zh: '若没有持续投资，未来二十年农村人口将继续萎缩。'
  },
  'uproot': {
    en: 'Severe coastal flooding can uproot entire communities and destroy decades of local infrastructure.',
    zh: '严重的沿海洪涝可能使整个社区背井离乡，并摧毁数十年的当地基础设施。'
  },
  'trilogy': {
    en: 'The acclaimed film trilogy vividly explores how technological change reshapes human identity.',
    zh: '这部备受赞誉的电影三部曲生动探讨了技术变革如何重塑人类身份认同。'
  },
  'cognitive': {
    en: 'Regular aerobic exercise and adequate sleep both protect adolescents’ long-term cognitive development.',
    zh: '规律的有氧运动与充足的睡眠都能保护青少年的长期认知发展。'
  },
  'compassion': {
    en: 'Effective leaders combine decisive strategic planning with genuine compassion for frontline staff.',
    zh: '高效的领导者将果断的战略规划与对一线员工的真诚同情结合起来。'
  },
  'approach': {
    en: 'Cities need a balanced approach that combines clean transit expansion with congestion pricing.',
    zh: '城市需要采取一种平衡的方法，将清洁交通扩建与拥堵收费结合起来。'
  },
  'fuel': {
    en: 'Lowering battery costs could fuel rapid adoption of electric vehicles across developing cities.',
    zh: '降低电池成本有望助推电动汽车在发展中城市的快速普及。'
  },
  'apply': {
    en: 'Doctors can now apply targeted laser techniques to treat delicate eye conditions safely.',
    zh: '医生如今可以应用精准激光技术安全地治疗精细的眼部疾病。'
  },
  'appointment': {
    en: 'Students can book an online appointment with writing tutors two weeks in advance.',
    zh: '学生可以提前两周在线预约写作辅导老师。'
  },
  'threaten': {
    en: 'Unchecked plastic waste continues to threaten marine food chains and coastal biodiversity.',
    zh: '无节制的塑料垃圾继续威胁着海洋食物链与沿海生物多样性。'
  },
  'potential': {
    en: 'Educators must assess the potential of artificial intelligence tools to support personalized learning.',
    zh: '教育工作者必须评估人工智能工具支持个性化学习的潜力。'
  },
  'initial': {
    en: 'Initial test results were promising, though larger clinical trials remain necessary before approval.',
    zh: '初步测试结果令人鼓舞，不过在获批前仍需进行更大规模的临床试验。'
  },
  'technique': {
    en: 'Farmers are adopting water-saving irrigation techniques to cope with increasingly erratic rainfall.',
    zh: '农民正在采用节水灌溉技术，以应对日益不稳定的降雨。'
  },
  'accessory': {
    en: 'Portable chargers have become an indispensable accessory for travelers relying on mobile tickets.',
    zh: '对于依赖电子票据的旅客而言，便携式充电器已成为不可或缺的配件。'
  },
  'contain': {
    en: 'Early quarantine measures helped contain the outbreak before it spread to neighboring towns.',
    zh: '早期的隔离措施在疫情蔓延到邻近城镇前有效遏制了爆发。'
  },
  'dominate / dominant': {
    en: 'A handful of multinational platforms continue to dominate global digital advertising revenues.',
    zh: '少数跨国平台继续主导着全球数字广告收入。'
  },
  'drawback / weakness': {
    en: 'One major drawback of solar energy is its dependence on unpredictable local weather patterns.',
    zh: '太阳能的一大主要缺点是其对难以预测的当地天气规律的依赖。'
  },
  'manage / managed to': {
    en: 'Despite severe budget cuts, the team managed to complete the coastal restoration ahead of schedule.',
    zh: '尽管预算大幅削减，团队仍设法提前完成了海岸修复工程。'
  },
  'consider doing': {
    en: 'Local authorities should consider extending subway operating hours to serve night-shift workers.',
    zh: '地方政府应当考虑延长地铁运营时间，以服务夜班工作人员。'
  },
  'be worth doing': {
    en: 'The initial energy proposal is well worth examining carefully before allocating public funds.',
    zh: '在拨付公共资金之前，这份初步能源提案非常值得仔细审查。'
  },
  'can’t help doing': {
    en: 'Many commuters can’t help checking work messages on their smartphones even during weekend breaks.',
    zh: '许多通勤者即使在周末休息时也忍不住用智能手机查看工作消息。'
  },
  'be used to doing': {
    en: 'Experienced nurses are used to working calmly under intense pressure during busy emergency shifts.',
    zh: '经验丰富的护士习惯了在繁忙的急诊班次中顶着巨大压力冷静工作。'
  },
  'It’s no use / good doing': {
    en: 'It is no use complaining about past delays without taking immediate corrective measures.',
    zh: '如果不立即采取纠正措施，光抱怨过去的延误是没有用的。'
  }
};
