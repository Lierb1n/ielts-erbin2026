/**
 * Curated contrastive explanations for IELTS synonym / confusable / same-root / antonym / topic pairs,
 * plus external synonym & derivative hints for words not standalone in the 368-word deck.
 */

export const PAIR_EXPLANATIONS = {
  'grand|spectacular': {
    type: 'synonym',
    title: '都是“壮观/宏伟”，但视觉冲击与使用场景不同',
    whyConfused: '两个词常在词表中作为近义词成对出现，但中文“壮观的/令人惊叹的”对应的是 spectacular。',
    difference: 'grand 侧重规模宏大、气势庄重（a grand vision / grand design）；spectacular 强调视觉或数据上令人震撼、叹为观止（spectacular scenery / spectacular growth）。',
    memoryHook: 'grand=宏大有格局；spect(看)+acular=一眼震撼(壮观)'
  },
  'combine|integrate': {
    type: 'synonym',
    title: '都是“合起来”，但融合深度与固定介词不同',
    whyConfused: '两者都含“结合/合并”义，容易在看中写英或介词搭配上混用。',
    difference: 'integrate 常指把部分“有机融入”整体，搭配 integrate A into B；combine 指把两者“联合/兼顾”在一起，搭配 combine A with B。',
    memoryHook: 'integrate into=融为一体；combine with=两者结合'
  },
  'drawback|weakness': {
    type: 'synonym',
    title: '都是“不足”，但语境侧重点不同',
    whyConfused: '二者在雅思议论文里都常用来替换 disadvantage。',
    difference: 'drawback 多指某个方案、技术或政策客观存在的“弊端/不利条件”（overcome a major drawback）；weakness 偏向本身能力或结构上的“薄弱环节/弱点”（a fatal weakness）。',
    memoryHook: 'draw(拉)+back(后腿)=拖后腿的弊端；weak+ness=自身弱点'
  },
  'drawback|limitation': {
    type: 'synonym',
    title: '“弊端” vs “局限性”，写作语域各有偏重',
    whyConfused: '两者都用来谈论缺点，但学术报告和议论文偏好不同。',
    difference: 'drawback 强调“负面拖累/副作用”；limitation 客观指“边界与能力上限”（have clear limitations，注意可数）。',
    memoryHook: 'drawback=负面弊端；limit+ation=能力上限(局限)'
  },
  'limitation|weakness': {
    type: 'synonym',
    title: '“局限性” vs “弱点”',
    whyConfused: '中文都可译作“不足”，但对象不同。',
    difference: 'limitation 多用于研究方法、制度或资源的局限（可数复数 limitations）；weakness 多指系统、论点或性格上的薄弱之处。',
    memoryHook: 'limit 划出边界=局限；weak 力量不够=弱点'
  },
  'embrace|emerge': {
    type: 'confusable',
    title: '高频形近陷阱：emerge（浮现）≠ embrace（欣然接受）',
    whyConfused: '同以 em- 开头、长度接近且都在高频遗忘区，拼写和词义极易串线。',
    difference: 'emerge 是不及物动词“浮现/出现”（emerge as a dominant force，禁写被动）；embrace 是及物动词“拥抱/欣然接受”（embrace digital innovation）。',
    memoryHook: 'e(出)+merge(沉)=从水下冒出(浮现)；em+brace(双臂)=张臂拥抱'
  },
  'grand|grant': {
    type: 'confusable',
    title: '一字母之差：grand（宏伟的）≠ grant（授予/拨款）',
    whyConfused: '仅末尾 d 与 t 不同，读音与拼写都很相近。',
    difference: 'grand 为形容词“宏伟的、盛大的”（a grand vision）；grant 多作动词“授予、准予”或名词“政府拨款/助学金”（take sth for granted / research grant）。',
    memoryHook: 'grand 结尾 d=大(宏伟)；grant 结尾 t=给(拨款/授予)'
  },
  'adapt|adopt': {
    type: 'confusable',
    title: '雅思头号形近词：adopt（采纳/收养）≠ adapt（适应/改编）',
    whyConfused: '只差中间一个元音 o 与 a，听力与写作高频失分点。',
    difference: 'adopt 表示“采纳方案/收养孩子”（adopt a policy）；adapt 表示“调整以适应”或“改编”（adapt to new environments）。',
    memoryHook: 'o 像嘴巴一口“采纳/收养”adopt；a 像调整“适应”adapt'
  },
  'compel|propel': {
    type: 'confusable',
    title: '同根词缀混淆：compel（强迫）≠ propel（推动/驱动）',
    whyConfused: '都有词根 -pel（推），前缀 com- 与 pro- 方向不同。',
    difference: 'compel 强调外力“强迫、迫使”（compel sb to do）；propel 强调向前“推动、驱动”（propel innovation / propel a rocket）。',
    memoryHook: 'com(共同逼迫)=强迫；pro(向前)+pel(推)=向前推进'
  },
  'appraisal|proposal': {
    type: 'confusable',
    title: '形近后缀词：proposal（提案）≠ appraisal（评估）',
    whyConfused: '两者都含 p-r-o/p-r-a 与 -al 名词后缀，在☆重灾区高频互串。',
    difference: 'proposal 来自 propose（向前摆出），意为“提案/建议”（submit a formal proposal）；appraisal 来自 appraise（评估价值），意为“评价/鉴定”（performance appraisal）。',
    memoryHook: 'pro+pos(放)=摆出来提方案(提案)；ap+praise(夸/评)=评估鉴定'
  },
  'conclusion|conviction': {
    type: 'confusable',
    title: '形近长词：conclusion（结论）≠ conviction（坚定信念/定罪）',
    whyConfused: '同以 con- 开头、-ion 结尾，语义又都偏向“认知判断”。',
    difference: 'conclusion 指推理或文章的“结论”（draw/reach a conclusion）；conviction 指发自内心的“深信不疑”或法律上的“定罪”（a firm conviction）。',
    memoryHook: 'con+clus(关)=合上收尾(结论)；con+vict(征服)=心服口服(信念)'
  },
  'conclude|conclusion': {
    type: 'pos_family',
    title: '词根对了，但动词 conclude 与名词 conclusion 词性不同',
    whyConfused: '知道核心词义，但忽略了题目标注的词性要求（v. vs n.）。',
    difference: 'conclude 是动词“得出结论/结束”（conclude from the evidence）；conclusion 是名词“结论/结尾”（reach a conclusion）。',
    memoryHook: '结尾 -de 是动词 conclude；结尾 -sion 是名词 conclusion'
  },
  'intense|intensity': {
    type: 'pos_family',
    title: '同根词性混淆：形容词 intense vs 名词 intensity',
    whyConfused: '词干完全一致，仅差名词后缀 -ity。',
    difference: 'intense 是形容词“强烈的、紧张的”（intense competition）；intensity 是不可数名词“强度、剧烈程度”（the intensity of pollution）。',
    memoryHook: 'intense 修饰名词作定语；intensity 加 -ity 变名词“强度”'
  },
  'dominant|dominate': {
    type: 'pos_family',
    title: '同根词性混淆：动词 dominate vs 形容词 dominant',
    whyConfused: '仅结尾 -ate（动词）与 -ant（形容词）不同。',
    difference: 'dominate 作谓语动词“支配、主导”（dominate the market）；dominant 作定语或表语形容词“占支配地位的”（dominant position）。',
    memoryHook: '-ate 常作动词“去主导”；-ant 常作形容词“占主导的”'
  },
  'command|obey': {
    type: 'antonym',
    title: '上下级反义动作：command（命令/掌握）↔ obey（遵守/服从）',
    whyConfused: '两者常作为“发出指令 vs 执行指令”的反义对应词一起记忆。',
    difference: 'command 是上级“命令、指挥”或“精通掌握”（have a good command of）；obey 是下级或公民“遵守、服从”（obey strict regulations）。',
    memoryHook: 'command=发号施令；obey=乖乖服从'
  },
  'default|fault': {
    type: 'confusable',
    title: '词根衍生混淆：default（违约/默认）≠ fault（过错/故障）',
    whyConfused: 'default 内含 fault，但实际考场义项完全不同。',
    difference: 'fault 指“过错、缺陷”（find fault with）；default 指金融“违约拖欠”（default on a loan）或系统“默认设置”（by default）。',
    memoryHook: 'fault=过错；de(未履行)+fault=没按约履行(违约/默认)'
  },
  'launch|warrant': {
    type: 'confusable',
    title: '词频串联混淆：launch（发起/推出）≠ warrant（使有必要/授权令）',
    whyConfused: '同在高频遗忘词组里出现，且常搭配正式政策或法律语境。',
    difference: 'launch 意为“推出产品、发起活动、发射”（launch a campaign）；warrant 意为“使……显得正当/有必要”（warrant further action）或“搜查/授权令”。',
    memoryHook: 'launch 朗朗升空=发起推出；warrant 担保正当=值得/授权'
  },
  'justify|warrant': {
    type: 'synonym',
    title: '都是“证明正当/值得”，但语气与主语搭配不同',
    whyConfused: '在雅思论证中都可以表达“某理由足以支撑某举措”。',
    difference: 'justify 强调“摆出理由证明……合情合理”（justify the high cost）；warrant 强调客观情况“使某做法成为必要/值得去做”（warrant immediate attention）。',
    memoryHook: 'justify=为……辩护证明合理；warrant=情况严重到“值得/需要”'
  },
  'linger|persist': {
    type: 'synonym',
    title: '都是“持续存在”，但画面感与搭配重点不同',
    whyConfused: '两者都可表示某种问题或情绪迟迟不散。',
    difference: 'linger 偏重“徘徊不去、拖延逗留”，常搭记忆、疑虑、气味（linger in memory / lingering doubts）；persist 偏重“顽强持续、坚持不懈”（persist in doing / problem persists）。',
    memoryHook: 'linger 像“拖拉(long)徘徊”；persist 强调“顽固坚持/持续”'
  },
  'accumulate|amass': {
    type: 'synonym',
    title: '都是“积累”，但渐进过程 vs 大量囤积有别',
    whyConfused: '阅读同义替换中两者常互换，但写作搭配有细微差异。',
    difference: 'accumulate 最通用，强调日积月累“逐渐增加”（accumulate experience / evidence）；amass 偏重“大量聚敛”（amass a fortune / amass data）。',
    memoryHook: 'accumulate=点滴越堆越高；amass=聚成一大堆(mass)'
  },
  'decline|shrink': {
    type: 'synonym',
    title: '都是“下降/减少”，但“趋势下滑”vs“体积数量萎缩”不同',
    whyConfused: '小作文与阅读里都用来替代 decrease。',
    difference: 'decline 通用，可指数字下降、质量衰退或礼貌拒绝（decline steadily）；shrink 强调“体积缩小、市场/预算缩水萎缩”（budgets shrink，过去式 shrank-shrunk）。',
    memoryHook: 'decline=曲线往下滑(下降)；shrink=缩水变小(萎缩)'
  },
  'dwindle|shrink': {
    type: 'synonym',
    title: '“逐渐减少” dwindle vs “缩小萎缩” shrink',
    whyConfused: '在阅读理解中经常构成同义替换。',
    difference: 'shrink 强调尺度、规模或人数“缩水”；dwindle 强调资源、数量或希望“逐渐枯竭耗尽”（dwindling resources）。',
    memoryHook: 'shrink=热胀冷缩(缩水)；dwindle=一点点耗尽减少'
  },
  'alternative|viable': {
    type: 'topic_pair',
    title: '常在“替代可行方案”连用，但词义完全不同',
    whyConfused: '两者常在搭配 an alternative approach / a viable solution 中并列出现。',
    difference: 'alternative 指“可替代的、备选的”（alternative energy）；viable 指“切实可行的、能存活实施的”（economically viable）。',
    memoryHook: 'alter(改变)=二选一替代的；vi(生命)+able=能活下去(可行)'
  },
  'agile|swift': {
    type: 'synonym',
    title: '都是“敏捷迅速”，但“身手/思维灵活”vs“速度极快”有别',
    whyConfused: '中文常同时翻译成“敏捷的”。',
    difference: 'agile 侧重“灵巧、反应灵活、能快速转向”（agile management）；swift 侧重“动作或响应速度快”（a swift response）。',
    memoryHook: 'agile=灵巧柔韧(灵活)；swift=风驰电掣(迅速)'
  },
  'agile|flexible': {
    type: 'synonym',
    title: '“敏捷灵活” agile vs “有弹性的” flexible',
    whyConfused: '二者都可形容企业或思维不僵化。',
    difference: 'flexible 强调“可弯曲变通、时间/规则有弹性”（flexible working hours）；agile 进一步强调“反应敏捷、行动轻快”。',
    memoryHook: 'flexible=能弯曲不变僵；agile=灵活且反应快'
  },
  'ensure|insure': {
    type: 'confusable',
    title: '高频易混拼写：ensure（确保）≠ insure（投保/买保险）',
    whyConfused: '仅首字母 e 与 i 不同，读音几乎一致，写作极易写错。',
    difference: 'ensure 在雅思写作中表示“保证、确保”（ensure public safety）；insure 专指“为……购买保险”（insure a car against theft）。',
    memoryHook: 'e=enable 使发生→ensure(确保)；i=insurance 保险→insure(投保)'
  },
  'client|customer': {
    type: 'synonym',
    title: '都是“客户/顾客”，但专业服务 vs 零售消费不同',
    whyConfused: '中文常统称客户，但雅思写作选词讲究准确。',
    difference: 'client 指接受律师、咨询、设计等“专业定制服务”的客户或委托人；customer 指在商店、餐厅或电商买东西的“零售顾客”。',
    memoryHook: 'client=找律师/顾问的委托人；customer=日常消费顾客'
  },
  'consumer|customer': {
    type: 'synonym',
    title: '“消费者” consumer vs “顾客” customer',
    whyConfused: '经济类大作文里高频出现，容易混用。',
    difference: 'consumer 站在宏观经济视角指最终“消耗产品/服务的人”（consumer behavior）；customer 站在商家视角指“购买者/回头客”（customer service）。',
    memoryHook: 'consumer=消费端群体；customer=进店买单的顾客'
  },
  'consumer|consumption': {
    type: 'pos_family',
    title: '同根名词分家：consumer（消费者）vs consumption（消费/消耗）',
    whyConfused: '同来自 consume，一个是“人”，一个是“行为/量”。',
    difference: 'consumer 是可数名词“消费者”（protect consumers）；consumption 是不可数名词“消费量、消耗”（reduce fuel consumption）。',
    memoryHook: '-er 指人(消费者)；-ption 指抽象行为或量(消费/消耗)'
  },
  'reinforce|strengthen': {
    type: 'synonym',
    title: '都是“加强巩固”，但学术语域与搭配有别',
    whyConfused: '两者是大作文最常见的互相替换词。',
    difference: 'strengthen 最直接指“增强体质、联系或论点”；reinforce 偏正式，常指“通过外力进一步强化既有行为、观念或结构”（reinforce positive behavior）。',
    memoryHook: 'strength+en=变强；re+in+force=再加把力巩固强化'
  },
  'consolidate|reinforce': {
    type: 'synonym',
    title: '“巩固整合” consolidate vs “强化加固” reinforce',
    whyConfused: '都在表示“加强”时互相作为同义替换。',
    difference: 'consolidate 强调把分散的成果“合并稳固下来”（consolidate power / knowledge）；reinforce 强调“增援加固”（reinforce existing views）。',
    memoryHook: 'con+solid(固体)=合为一体稳固；re+in+force=加力强化'
  },
  'cognitive|concept': {
    type: 'confusable',
    title: '形近概念词：concept（概念 n.）≠ cognitive（认知的 adj.）',
    whyConfused: '同以 co- 开头且词义均涉大脑思维，但词性与意思不同。',
    difference: 'concept 是名词“概念、观念”（grasp a core concept）；cognitive 是形容词“认知的、认识过程的”（cognitive development）。',
    memoryHook: 'concept=抓出来的“概念”(n.)；cognitive=大脑“认知的”(adj.)'
  },
  'concept|notion': {
    type: 'synonym',
    title: '都是“概念/观念”，但学术定义感不同',
    whyConfused: '议论文讨论抽象观点时常互换。',
    difference: 'concept 偏向系统、严谨的“学科概念或设计理念”（core concept）；notion 偏向笼统、人们普遍持有的“看法、模糊观念”（challenge the traditional notion）。',
    memoryHook: 'concept=严谨概念；notion=普遍观念/想法'
  },
  'although|despite': {
    type: 'synonym',
    title: '大作文语法红线：despite（介词）≠ although（连词）',
    whyConfused: '中文都译为“尽管/虽然”，但后面接的语法结构完全不同。',
    difference: 'despite / in spite of 是介词，后只接名词或动名词（Despite the high cost）；although 是连词，后必须接完整主谓从句，且绝不能加 but。',
    memoryHook: 'despite+名词短语；although+完整句子(禁加but)'
  },
  'aggressive|persuasive': {
    type: 'confusable',
    title: '语境误用警报：aggressive（好斗/激进）≠ persuasive（有说服力的）',
    whyConfused: '部分同学把“积极进取/强势推销”想成有说服力，写入正面论证会失分。',
    difference: 'aggressive 多含贬义或强势压迫感“好斗的、激进的”（aggressive marketing）；表达正面“令人信服的”应用 persuasive 或 compelling。',
    memoryHook: 'aggressive=带攻击性/激进；persuasive=以理服人'
  },
  'amplify|intensify': {
    type: 'synonym',
    title: '都是“放大/加剧”，但对象有所侧重',
    whyConfused: '大作文描述问题恶化或效应扩大时常互换。',
    difference: 'amplify 原指放大声音/信号，引申为“放大影响或详述”（amplify inequalities）；intensify 强调程度“变得更加剧烈”（intensify competition）。',
    memoryHook: 'amplify=扩音器般放大效应；intensify=拉紧弦加剧程度'
  },
  'amplify|magnify': {
    type: 'synonym',
    title: '“放大增强” amplify vs “视觉放大/夸大” magnify',
    whyConfused: '中文都常译成“放大”。',
    difference: 'amplify 常接声音、情绪或社会效应；magnify 常指用放大镜放大尺寸或“夸大问题”（magnify a minor risk）。',
    memoryHook: 'amplify=扩音增强；magnify=放大镜(magnifier)放大尺寸'
  },
  'origin|source': {
    type: 'synonym',
    title: '都是“源头/来源”，但历史起点 vs 供给来源有别',
    whyConfused: '中文都可表达“根源、来源”。',
    difference: 'origin 强调事物的“历史起源、出身”（the origin of the problem）；source 强调“提供信息、能量或资金的来源”（a reliable source of energy）。',
    memoryHook: 'origin=最初升起的起源；source=源源不断供给的来源'
  },
  'origin|root': {
    type: 'synonym',
    title: '“起源” origin vs “根源” root',
    whyConfused: '搭配 problem 时两者很接近。',
    difference: 'origin 更书面，指历史源头或起因（trace the origin）；root 形象比喻“根本原因”（the root cause of poverty）。',
    memoryHook: 'origin=追溯起源；root=树根(根本原因)'
  },
  'incentive|reward': {
    type: 'synonym',
    title: '都是“奖励/激励”，但事前驱动 vs 事后回报不同',
    whyConfused: '商业与政策类话题经常同时出现。',
    difference: 'incentive 是事前“激励政策/诱因”，旨在促使某人去做某事（financial incentives）；reward 是做好之后的“回报/奖赏”（reward hard work）。',
    memoryHook: 'incentive=事前画饼激励；reward=事后兑现回报'
  },
  'penalty|reward': {
    type: 'antonym',
    title: '奖惩反义词：reward（回报奖励）↔ penalty（惩罚罚款）',
    whyConfused: '两者常作为“胡萝卜与大棒”政策中的反义对子出现。',
    difference: 'reward 表正面回报酬谢；penalty 表违规后的惩罚或罚款（face heavy penalties）。',
    memoryHook: 'reward=回报奖励；penalty=点球/惩罚罚款'
  },
  'adopt|foster': {
    type: 'synonym',
    title: '“采纳/收养” adopt vs “培养/寄养” foster',
    whyConfused: '两个词都有“抚养/收养”义项，但在雅思写作中高频用法不同。',
    difference: 'adopt 写作为主指“采纳政策/方式”（adopt a new method）；foster 写作为主指“培养习惯/促进创新/培养信任”（foster trust / foster innovation）。',
    memoryHook: 'adopt=采纳方案；foster=像养花般培养信任与创新'
  },
  'foster|promote': {
    type: 'synonym',
    title: '都是“促进/培养”，但温柔培育 vs 大力推广有别',
    whyConfused: '在写积极影响时常互相替换。',
    difference: 'foster 侧重“长期滋养培育”氛围、能力或关系（foster creativity）；promote 侧重“推进、推广或升职”（promote public health）。',
    memoryHook: 'foster=慢慢培育氛围；promote=向前推一把促进/推广'
  },
  'ignore|overlook': {
    type: 'synonym',
    title: '“故意无视” ignore vs “无意漏看” overlook',
    whyConfused: '中文常都翻译成“忽视/忽略”。',
    difference: 'ignore 偏主观“明知却故意不理睬”（ignore warning signs）；overlook 偏客观“因疏忽或俯瞰而漏掉”（overlook critical details）。',
    memoryHook: 'ignore=故意不理(无视)；over+look=看漏了(疏忽)'
  },
  'distinct|distinguish': {
    type: 'pos_family',
    title: '同根词性混淆：形容词 distinct vs 动词 distinguish',
    whyConfused: '同源于“区分/明显不同”，一个作定语表语，一个作谓语动词。',
    difference: 'distinct 是形容词“截然不同的、明显的”（distinct cultural traditions）；distinguish 是动词“辨别、区分”（distinguish A from B）。',
    memoryHook: 'distinct=截然不同的(adj.)；distinguish=动手去区分(v.)'
  },
  'distinct|unique': {
    type: 'synonym',
    title: '“截然不同的” distinct vs “独一无二的” unique',
    whyConfused: '两者都用来强调“与众不同”。',
    difference: 'distinct 指“彼此有清晰界线、各不相同”（two distinct issues）；unique 指“世上仅此一份、独一无二”（注意 unique 不加 very/most 修饰）。',
    memoryHook: 'distinct=A和B分得清；unique=世上独一份'
  },
  'allocate|invest': {
    type: 'synonym',
    title: '都是“投钱/给资源”，但“分配”与“投资回报”有别',
    whyConfused: '政府类话题里常同时出现。',
    difference: 'allocate 指把有限资金/时间“分配拨给”不同部门（allocate resources to）；invest 指“投入资金/精力以期获得长期回报”（invest heavily in education）。',
    memoryHook: 'allocate=切蛋糕分配资源；invest=投钱图长远回报'
  },
  'commit|commitment': {
    type: 'pos_family',
    title: '同根词性混淆：动词 commit vs 名词 commitment',
    whyConfused: '词根相同，仅差名词后缀 -ment。',
    difference: 'commit 为动词“投入/承诺/犯(错)”（commit to doing / commit a crime）；commitment 为名词“承诺/投入/奉献”（long-term commitment to）。',
    memoryHook: 'commit=动词去承诺/投入；commitment=名词承诺/奉献'
  },
  'proposal|propose': {
    type: 'pos_family',
    title: '同根词性混淆：名词 proposal vs 动词 propose',
    whyConfused: '词义完全对应，一个名词一个动词。',
    difference: 'proposal 是可数名词“提案/建议”（submit a proposal）；propose 是动词“提议/求婚”（propose that sb (should) do，注意虚拟语气）。',
    memoryHook: '-al 结尾名词 proposal(提案)；-ose 结尾动词 propose(提议)'
  },
  'coordinate|organize': {
    type: 'synonym',
    title: '“协调联动” coordinate vs “组织筹备” organize',
    whyConfused: '团队管理语境下两者经常搭配使用。',
    difference: 'organize 指从无到有“组织筹办活动或整理秩序”；coordinate 强调让多方“步调一致、相互配合”（coordinate efforts across departments）。',
    memoryHook: 'organize=筹办组织起来；co+ordinate=多方有序联动(协调)'
  },
  'coordinate|harmonize': {
    type: 'synonym',
    title: '“协调配合” coordinate vs “使和谐一致” harmonize',
    whyConfused: '词典中常互相解释。',
    difference: 'coordinate 偏重“工作、行动、日程”的配合调度；harmonize 偏重“消除冲突、使审美/标准和谐统一”。',
    memoryHook: 'coordinate=工作协调联动；harmonize=和谐(harmony)一致'
  },
  'ubiquitous|widespread': {
    type: 'synonym',
    title: '都是“普遍存在的”，但雅思亮眼度与绝对程度不同',
    whyConfused: '都是描述手机、互联网、广告等随处可见的超级替换词。',
    difference: 'widespread 指“分布广、流传普遍”（widespread use）；ubiquitous 是 Band 7.5+ 学术词，指“仿佛无所不在、无孔不入”（smartphones have become ubiquitous）。',
    memoryHook: 'widespread=铺得广(普遍)；ubiquitous=到处都在(无处不在)'
  },
  'scenario|situation': {
    type: 'synonym',
    title: '“设想情景” scenario vs “现实处境” situation',
    whyConfused: '中文里经常都被译为“情况/情景”。',
    difference: 'situation 多指当前客观存在的“局面、处境”（economic situation）；scenario 多指“推演设想可能发生的剧情/情景”（worst-case scenario）。',
    memoryHook: 'situation=眼前现状；scenario=推演设想的情景剧本'
  },
  'detect|identify': {
    type: 'synonym',
    title: '“探测查明” detect vs “识别确认” identify',
    whyConfused: '科技与研究类语境常可互换。',
    difference: 'detect 强调发现“隐藏、微弱或难以察觉的事物/故障”（detect early symptoms）；identify 强调“认出身份、找出原因或明确界定”（identify the root cause）。',
    memoryHook: 'detect=侦探般发现隐藏迹象；identify=认出并确认身份'
  },
  'pursue|seek': {
    type: 'synonym',
    title: '都是“寻找/追求”，但持续追逐 vs 主动寻觅有别',
    whyConfused: '搭配机会、幸福、目标时常同时出现。',
    difference: 'seek 偏“寻找、征求”（seek advice / seek employment，过去式 sought）；pursue 偏“长期追逐事业、理想或学位”（pursue higher education）。',
    memoryHook: 'seek=找答案/找机会；pursue=长期追逐目标'
  },
  'rigid|strict': {
    type: 'synonym',
    title: '“死板僵化” rigid vs “严格严厉” strict',
    whyConfused: '中文都带“严”或“不灵活”的意味。',
    difference: 'strict 常为中性或正面，指规则、安全标准“严格”（obey strict rules）；rigid 多带贬义，指制度或思维“僵化死板、不知变通”（rigid curriculum）。',
    memoryHook: 'strict=严格规范(中性)；rigid=僵硬死板(偏贬)'
  },
  'approach|method': {
    type: 'synonym',
    title: '都是“方法途径”，但搭配介词与视角不同',
    whyConfused: '看中写英最常互替的高频词。',
    difference: 'method 常指具体的“操作步骤/方法”（a scientific method of doing）；approach 指看问题的“切入角度/处理途径”，固定搭配介词 to（an approach to solving）。',
    memoryHook: 'method of=具体方法；approach to=切入途径(后接to)'
  },
  'regain|restore': {
    type: 'synonym',
    title: '“重新获得” regain vs “修复恢复” restore',
    whyConfused: '两者都带 re-（重新），含义相近。',
    difference: 'regain 主语常是人或机构，表示“重新拿回失去的东西”（regain confidence / regain market share）；restore 指“把损坏或旧物修复回原状”（restore ecosystems / restore trust）。',
    memoryHook: 're+gain=重新赢回；re+store=修旧如初恢复'
  },
  'recover|regain': {
    type: 'synonym',
    title: '“康复/复苏” recover vs “重拾/夺回” regain',
    whyConfused: '都表示从低谷或丧失状态中恢复。',
    difference: 'recover 常作不及物动词指身体或经济“恢复”（recover from illness）；regain 是及物动词，直接接“重新获得的东西”（regain balance）。',
    memoryHook: 'recover from=从……恢复；regain+名词=夺回重拾'
  },
  'reclaim|regain': {
    type: 'synonym',
    title: '“开垦/索回” reclaim vs “重拾/赢回” regain',
    whyConfused: '前部相同、均在词汇本中出现。',
    difference: 'reclaim 常指“填海造地/土地复垦/回收废料”（reclaim farmland）；regain 多指抽象的信心、地位或控制权“重获”。',
    memoryHook: 'reclaim=生态复垦/回收；regain=重拾信心/优势'
  },
  'affect|effect': {
    type: 'confusable',
    title: '雅思写作头号拼写雷区：affect（动词影响）≠ effect（名词影响）',
    whyConfused: '仅首字母 a/e 差异，无数考生把名词写成 affect 或动词写成 effect。',
    difference: 'affect 几乎只作动词“影响”（affect mental health）；effect 在雅思中主要作名词“影响、效果”（have a profound effect on）。',
    memoryHook: 'a=action 动作(v. affect)；e=end result 结果(n. effect)'
  },
  'lay|lie': {
    type: 'confusable',
    title: '超易混动词变化：lay（放置/奠定）≠ lie（躺/位于/撒谎）',
    whyConfused: 'lie 的过去式恰好也是 lay（lie-lay-lain），令人极易崩溃。',
    difference: 'lay 是及物动词“放置、铺设、产卵”（lay-laid-laid，搭配 lay a foundation）；lie 表“躺/位于”是不及物动词（lie-lay-lain），表“撒谎”变化为 lie-lied-lied。',
    memoryHook: 'lay-laid-laid=放下去/奠定(及物)；lie-lay-lain=躺着/位于(不及物)'
  },
  'raise|rise': {
    type: 'confusable',
    title: '及物 vs 不及物陷阱：rise（自动上升）≠ raise（人为举起/提高）',
    whyConfused: '中文都是“上升/提高”，但小作文被动语态写错直接扣分。',
    difference: 'rise 是不及物动词“自己上升”（rose-risen，禁写 was risen）；raise 是及物动词“人为抬高、筹集、养育”（raise awareness / raise funds）。',
    memoryHook: 'rise=太阳自己升(不及物)；raise=人手举起来(及物)'
  },
  'drive|propel': {
    type: 'synonym',
    title: '都是“驱动”，但隐喻与语境略有侧重',
    whyConfused: '写因果关系时两者都能表达“推动社会/技术创新”。',
    difference: 'drive 用途最广，指“驱动变化、驱使行为”（drive innovation / driven by profit）；propel 更具画面感，指“强力向前推进”（propel growth）。',
    memoryHook: 'drive=开车般驱动；propel=火箭助推般前进'
  },
  'extend|intense': {
    type: 'confusable',
    title: '音形干扰：intense（强烈的 adj.）≠ extend（延长/延伸 v.）',
    whyConfused: '词根都含 ten-（伸展/拉紧），但语义与词性分道扬镳。',
    difference: 'intense 是形容词“强烈的、剧烈的”（intense stress）；extend 是动词“延长期限、扩大范围”（extend working hours）。',
    memoryHook: 'in+tense=向内绷紧(强烈)；ex+tend=向外拉长(延长)'
  },
  'invest|resource': {
    type: 'topic_pair',
    title: '同主题绑定词：resource（资源 n.）vs invest（投资 v.）',
    whyConfused: '作为“资源-投入-承诺”黄金三角词组常一起记。',
    difference: 'resource 指“可供调配的资源/财力”（allocate public resources）；invest 指“把钱/时间投进去”（invest heavily in）。',
    memoryHook: 'resource=手里的资源；invest=把资源投进去'
  },
  'commitment|invest': {
    type: 'topic_pair',
    title: '同主题搭配词：invest（投入 v.）vs commitment（投入/承诺 n.）',
    whyConfused: '中文都含“投入”意思，词性与用法不同。',
    difference: 'invest 是动词“投资/投入”；commitment 是名词“长期承诺与投入”（a long-term commitment to）。',
    memoryHook: 'invest=动词去投入；commitment=名词表长期承诺'
  },
  'crust|mantle': {
    type: 'topic_pair',
    title: '地球分层姊妹词：crust（地壳）vs mantle（地幔）',
    whyConfused: '都在科普阅读地球结构话题中成组出现。',
    difference: 'crust 是最外层硬壳（也指面包皮）；mantle 是地壳下面、包裹地核的中间层“地幔”（也指斗篷）。',
    memoryHook: 'crust=最外面包皮(地壳)；mantle=披在核外的斗篷(地幔)'
  },
  'core|mantle': {
    type: 'topic_pair',
    title: '地球分层姊妹词：mantle（地幔）vs core（地核）',
    whyConfused: '同属地球内部分层词汇。',
    difference: 'mantle 是中间层的“地幔”；core 是最中心的“地核”（也指事物的“核心”）。',
    memoryHook: 'mantle=中间斗篷(地幔)；core=最中心果核(地核/核心)'
  },
  'core|crust': {
    type: 'topic_pair',
    title: '地球分层反义位置：crust（最外层地壳）vs core（最中心地核）',
    whyConfused: '均以 c 开头且属于同一科普词族。',
    difference: 'crust 在最外表面“地壳”；core 在最中心“地核/核心”。',
    memoryHook: 'crust=外皮(地壳)；core=果核(地核)'
  },
  'collect|collection': {
    type: 'pos_family',
    title: '同根词性混淆：动词 collect vs 名词 collection',
    whyConfused: '词干完全相同，仅多名词后缀 -ion。',
    difference: 'collect 是动词“收集、采集”（collect data）；collection 是名词“收藏品、收集物”（a collection of essays）。',
    memoryHook: 'collect=动手去收(v.)；collection=收来的一批东西(n.)'
  },
  'collection|collective': {
    type: 'pos_family',
    title: '同根词性混淆：collection（收藏品 n.）vs collective（集体的 adj.）',
    whyConfused: '同以 collect- 开头，分别是名词与形容词。',
    difference: 'collection 指“收藏品/聚集”；collective 指“集体的、共同的”（collective effort，反义 individual）。',
    memoryHook: '-ion 是名词“收藏品”；-ive 是形容词“集体的”'
  },
  'brand|trademark': {
    type: 'synonym',
    title: '“品牌” brand vs “注册商标” trademark',
    whyConfused: '商业词汇中常互作近义提示。',
    difference: 'brand 指市场认知度与口碑层面的“品牌”（brand image）；trademark 指受法律保护的图形或文字“商标”。',
    memoryHook: 'brand=用户心中的品牌；trade+mark=商业注册商标'
  },
  'exhibit|exhibition': {
    type: 'pos_family',
    title: '同根词性混淆：exhibit（展示 v./展品 n.）vs exhibition（展览会 n.）',
    whyConfused: '都源于“展出”，但在句中担任成分不同。',
    difference: 'exhibit 作动词“展示、表现出”或指单件“展品”；exhibition 专指大型“展览会、陈列展”（a grand exhibition）。',
    memoryHook: 'exhibit=展示动作或单件展品；exhibition=整场展览会'
  },
  'display|exhibition': {
    type: 'synonym',
    title: '“公开展示/陈列” display vs “正式展览会” exhibition',
    whyConfused: '中文都有“展示/展览”之意。',
    difference: 'display 既可作动词“展示/流露”也可作名词“陈列”（on display）；exhibition 专指博物馆或展馆举办的正式“展览会”。',
    memoryHook: 'display=陈列展示(v./n.)；exhibition=大型展览会(n.)'
  },
  'beneath|underneath': {
    type: 'synonym',
    title: '“在下方” beneath vs “在表层深处下方” underneath',
    whyConfused: '两者常在词汇本中互作近义替换。',
    difference: 'beneath 偏书面正式，可指物理下方或抽象“在……影响下”（beneath the surface）；underneath 强调“被完全遮盖在底下/外表深处”。',
    memoryHook: 'beneath=正式“在……之下”；under+neath=严实压在底层下面'
  },
  'below|underneath': {
    type: 'synonym',
    title: '“低于/在下面” below vs “藏在底下面” underneath',
    whyConfused: '都表示方位在下方。',
    difference: 'below 多指水平线、温度或数值“低于……”（below average）；underneath 强调“贴着物体的底面或藏在表面之下”。',
    memoryHook: 'below=刻度/高度低于；underneath=盖在最底下'
  },
  'indigenous|native': {
    type: 'synonym',
    title: '都是“本土的/原住民的”，但通用度与学术度有别',
    whyConfused: '环保与文化类话题经常互相替换。',
    difference: 'native 既可指“出生地的/母语的/本地人”（native speaker / native species）；indigenous 更偏人类学与生态学术词，专指“土生土长的原住民/原生物种”。',
    memoryHook: 'native=本地/母语(通用)；indigenous=土著原生的(学术)'
  },
  'local|native': {
    type: 'synonym',
    title: '“当地的” local vs “本土原生的/出生地的” native',
    whyConfused: '中文有时都翻作“本地的”。',
    difference: 'local 指居住在某地的“当地人/地方社区”（local authorities）；native 强调“与生俱来的/原产于此地的”（native habitat）。',
    memoryHook: 'local=就在当地的；native=天生原产于此的'
  },
  'age|era': {
    type: 'synonym',
    title: '“时代/年龄” age vs “历史纪元/时代” era',
    whyConfused: '在表达“数字时代/新时代”时常互换。',
    difference: 'age 用法多且口语常见（the digital age）；era 更书面庄重，指具有鲜明标志的一整段历史时期（a new era of clean energy）。',
    memoryHook: 'age=常用“时代/年龄”；era=气势更宏大的“历史纪元”'
  },
  'period|era': {
    type: 'synonym',
    title: '“一段时期” period vs “大时代/纪元” era',
    whyConfused: '大小作文写时间跨度时容易混用。',
    difference: 'period 中性泛指任何长度的“时间段”（over a ten-year period）；era 指有重大历史转折或特征的“时代”（the industrial era）。',
    memoryHook: 'period=客观时间段(小作文常用)；era=标志性大时代'
  },
  'prompt|swift': {
    type: 'synonym',
    title: '“及时的/促使” prompt vs “敏捷迅速的” swift',
    whyConfused: '都常修饰“行动/回应”。',
    difference: 'prompt 强调“不拖延、立刻准时”（prompt action），还可作动词“促使”；swift 强调“动作轻快迅猛”（a swift response）。',
    memoryHook: 'prompt=准时立刻(不拖)；swift=像雨燕般迅猛'
  },
  'rapid|swift': {
    type: 'synonym',
    title: '“快速变化的” rapid vs “敏捷迅捷的” swift',
    whyConfused: '都用来替换 fast/quick。',
    difference: 'rapid 多修饰变化、增长、发展（rapid urbanization）；swift 多修饰回应、行动、反应（swift action）。',
    memoryHook: 'rapid=增长变化快；swift=行动回应迅捷'
  },
  'ensure|guarantee': {
    type: 'synonym',
    title: '“确保” ensure vs “担保/保证” guarantee',
    whyConfused: '写作表达“保障安全/权益”时常互换。',
    difference: 'ensure 偏重“通过措施确保某结果发生”（ensure fair access）；guarantee 语气更绝对，含“打包票/保修/法律担保”意味（guarantee success）。',
    memoryHook: 'ensure=采取措施去确保；guarantee=拍胸脯担保'
  },
  'announcement|statement': {
    type: 'synonym',
    title: '“公告通知” announcement vs “正式声明/陈述” statement',
    whyConfused: '中文都涉及“对外公布消息”。',
    difference: 'announcement 多指公开宣布某件新消息或通知（make an announcement）；statement 多指官方或个人就某事发表的“正式立场声明/陈述”（issue a statement）。',
    memoryHook: 'announcement=发布新通知；statement=表态立场声明'
  },
  'claim|statement': {
    type: 'synonym',
    title: '“未经证实的声称” claim vs “正式陈述声明” statement',
    whyConfused: '阅读判断题与议论文常需要区分观点可信度。',
    difference: 'statement 是客观中立的“陈述/声明”；claim 常暗示“尚未被完全证实的主张/声称”（challenge a misleading claim）。',
    memoryHook: 'statement=中性陈述；claim=单方面声称(待检验)'
  },
  'state|statement': {
    type: 'pos_family',
    title: '同根词性混淆：动词 state（陈述）vs 名词 statement（声明）',
    whyConfused: '同根词，名词直接加 -ment。',
    difference: 'state 作动词表示“明确陈述、说明”（state clearly），作名词表“状态/国家”；statement 专作名词“声明/陈述/账单”。',
    memoryHook: 'state=动词去陈述；statement=名词声明文件'
  },
  'manage|management': {
    type: 'pos_family',
    title: '同根词性混淆：动词 manage vs 名词 management',
    whyConfused: '知道词根 manage，但忽略了名词后缀。',
    difference: 'manage 是动词“管理、设法做到”（manage to do）；management 是不可数名词“经营管理、管理层”（time management）。',
    memoryHook: 'manage=动手管理(v.)；management=管理体系/管理层(n.)'
  },
  'automatic|automatically': {
    type: 'pos_family',
    title: '词性写偏：形容词 automatic vs 副词 automatically',
    whyConfused: '知道词根，但漏掉了副词后缀 -ally。',
    difference: 'automatic 是形容词“自动的”（automatic doors）；automatically 是副词“自动地、无意识地”，注意以 -ic 结尾的词变副词要加 -ally！',
    memoryHook: '-ic 结尾形容词变副词，统一加 -ally（automatically）'
  },
  'effective|effectively': {
    type: 'pos_family',
    title: '词性写偏：形容词 effective vs 副词 effectively',
    whyConfused: '两者仅差副词后缀 -ly。',
    difference: 'effective 是形容词“有效的”（an effective solution）；effectively 是副词“有效地 / 实际上”。',
    memoryHook: 'effective 修饰名词；effectively(-ly) 修饰动词或全句'
  },
  'compete|competition': {
    type: 'pos_family',
    title: '同根词性混淆：动词 compete vs 名词 competition',
    whyConfused: '同源自竞争词族，词尾变化不同。',
    difference: 'compete 是不及物动词“竞争”（compete with rivals）；competition 是名词“竞争、比赛”（intense competition）。',
    memoryHook: 'compete=去竞争(v.)；competition=竞争/比赛(n.)'
  },
  'sign|signature': {
    type: 'pos_family',
    title: '同根词性混淆：sign（签字/迹象）vs signature（签名/鲜明特征）',
    whyConfused: '词根同源但用法不完全重叠。',
    difference: 'sign 作动词“签字”或名词“迹象/路标”；signature 专指手写“签名/署名”或定语“标志性的”（a signature policy）。',
    memoryHook: 'sign=签字动作或迹象；signature=签好的名或标志性特征'
  },
  'conceal|seal': {
    type: 'confusable',
    title: '联想干扰词：seal（密封/海豹）≠ conceal（隐藏/隐瞒）',
    whyConfused: '词形相近且记忆法里常互相联想。',
    difference: 'seal 意为“密封、封住、确定”（seal the deal）；conceal 意为“故意隐藏、隐瞒真相”（conceal the truth）。',
    memoryHook: 'seal=封上口(密封)；con+ceal=全部封存藏起来(隐藏)'
  },
  'associate|association': {
    type: 'pos_family',
    title: '同根词性混淆：动词 associate vs 名词 association',
    whyConfused: '同源高频词，名词后缀不同。',
    difference: 'associate 多作动词“把……联系起来”（be associated with）；association 是名词“协会、关联”（in association with）。',
    memoryHook: 'associate=动词联系；association=名词协会/关联'
  },
  'desperate|desperation': {
    type: 'pos_family',
    title: '同根词性混淆：形容词 desperate vs 名词 desperation',
    whyConfused: '词义相近但词性不同。',
    difference: 'desperate 是形容词“绝望的、极度渴望的”（be desperate for）；desperation 是名词“绝望、拼命”（out of desperation）。',
    memoryHook: '-ate 作形容词“绝望的”；-ation 作名词“绝望”'
  },
  'distort|twist': {
    type: 'synonym',
    title: '“曲解歪曲” distort vs “拧/曲解” twist',
    whyConfused: '中文都可译为“扭曲/歪曲”。',
    difference: 'distort 更偏书面学术，常指“歪曲事实、数据或影像”（distort the truth）；twist 既可指物理“拧转”，也可口语指“断章取义曲解话语”。',
    memoryHook: 'distort=学术书面“歪曲事实”；twist=拧转/口语曲解'
  },
  'accuse|blame': {
    type: 'synonym',
    title: '都是“指责”，但正式指控 vs 归咎责备的介词不同',
    whyConfused: '介词搭配极易写错（accuse of vs blame for）。',
    difference: 'accuse 较正式“指控、控告”，固定搭配 accuse sb of doing；blame 较通用“责怪、归咎于”，固定搭配 blame sb for doing。',
    memoryHook: 'accuse sb OF sth（指控）；blame sb FOR sth（责备）'
  },
  'entire|whole': {
    type: 'synonym',
    title: '“全部的/整个的” entire vs whole（冠词位置陷阱）',
    whyConfused: '中文意思完全相同，但语法位置容易出错。',
    difference: 'entire 放冠词后面（the entire city）；whole 放冠词后面（the whole city），注意 all 要放冠词前面（all the city）。',
    memoryHook: 'entire/whole 跟在 the 后面；all 站在 the 前面'
  },
  'concentration|focus': {
    type: 'synonym',
    title: '“专注力/浓度” concentration vs “焦点/专注” focus',
    whyConfused: '在学习/工作专注度话题下常互相替换。',
    difference: 'concentration 强调“长时间聚精会神的能力”或化学“浓度”（intense concentration）；focus 强调“把注意力或资源聚焦到一点上”（shift focus to）。',
    memoryHook: 'concentration=聚精会神/浓度；focus=聚光灯焦点'
  }
};

export const EXTERNAL_SYNONYM_HINTS = {
  magnificent: { pos: 'adj.', meaning: '宏伟的，壮丽的，极好的', synonyms: ['spectacular', 'grand'], collocation: 'magnificent scenery' },
  amazing: { pos: 'adj.', meaning: '令人惊叹的，惊人的', synonyms: ['spectacular'], collocation: 'amazing achievement' },
  stunning: { pos: 'adj.', meaning: '极美的，令人震惊的', synonyms: ['spectacular'], collocation: 'stunning landscape' },
  impressive: { pos: 'adj.', meaning: '令人印象深刻的，壮观的', synonyms: ['spectacular', 'grand'], collocation: 'impressive progress' },
  gorgeous: { pos: 'adj.', meaning: '华丽的，极美的', synonyms: ['spectacular'], collocation: 'gorgeous view' },
  awesome: { pos: 'adj.', meaning: '令人惊叹的，了不起的', synonyms: ['spectacular'], collocation: 'awesome power' },
  strengthen: { pos: 'v.', meaning: '加强，巩固，增强', synonyms: ['reinforce', 'consolidate'], collocation: 'strengthen cooperation' },
  consolidate: { pos: 'v.', meaning: '巩固，加强，合并', synonyms: ['reinforce'], collocation: 'consolidate gains' },
  enhance: { pos: 'v.', meaning: '提高，增强，改善', synonyms: ['reinforce', 'amplify'], collocation: 'enhance efficiency' },
  boost: { pos: 'v. / n.', meaning: '促进，增强，推动', synonyms: ['reinforce', 'propel', 'foster'], collocation: 'boost productivity' },
  persist: { pos: 'v.', meaning: '持续存在，坚持', synonyms: ['linger', 'remain'], collocation: 'problems persist' },
  remain: { pos: 'v.', meaning: '保持，留存，依然', synonyms: ['linger'], collocation: 'remain unchanged' },
  stay: { pos: 'v.', meaning: '停留，保持', synonyms: ['linger'], collocation: 'stay competitive' },
  harmonize: { pos: 'v.', meaning: '使协调，使和谐一致', synonyms: ['coordinate'], collocation: 'harmonize standards' },
  amass: { pos: 'v.', meaning: '大量积累，积聚', synonyms: ['accumulate'], collocation: 'amass wealth' },
  dwindle: { pos: 'v.', meaning: '逐渐减少，缩小', synonyms: ['shrink', 'decline'], collocation: 'dwindling resources' },
  decrease: { pos: 'v. / n.', meaning: '减少，降低', synonyms: ['shrink', 'decline'], collocation: 'decrease sharply' },
  reduce: { pos: 'v.', meaning: '减少，削减', synonyms: ['shrink'], collocation: 'reduce emissions' },
  drop: { pos: 'v. / n.', meaning: '下降，减少；掉落', synonyms: ['shrink', 'decline'], collocation: 'a sharp drop' },
  root: { pos: 'n.', meaning: '根，根源，起因', synonyms: ['origin'], collocation: 'the root cause' },
  source: { pos: 'n.', meaning: '来源，源头，出处', synonyms: ['origin', 'resource'], collocation: 'a primary source' },
  initiate: { pos: 'v.', meaning: '发起，开创，启动', synonyms: ['launch'], collocation: 'initiate a reform' },
  start: { pos: 'v. / n.', meaning: '开始，发起', synonyms: ['launch'], collocation: 'start a project' },
  begin: { pos: 'v.', meaning: '开始，着手', synonyms: ['launch'], collocation: 'begin a campaign' },
  incentive: { pos: 'n.', meaning: '激励，刺激，动机', synonyms: ['reward'], collocation: 'financial incentives' },
  compensation: { pos: 'n.', meaning: '补偿，报酬，赔偿', synonyms: ['reward'], collocation: 'fair compensation' },
  penalty: { pos: 'n.', meaning: '惩罚，罚款，处罚', antonyms: ['reward'], collocation: 'heavy penalty' },
  notion: { pos: 'n.', meaning: '观念，看法，概念', synonyms: ['concept'], collocation: 'traditional notion' },
  idea: { pos: 'n.', meaning: '想法，概念，主意', synonyms: ['concept'], collocation: 'core idea' },
  omnipresent: { pos: 'adj.', meaning: '无所不在的，普遍存在的', synonyms: ['ubiquitous'], collocation: 'omnipresent surveillance' },
  pervasive: { pos: 'adj.', meaning: '遍布的，弥漫的', synonyms: ['ubiquitous'], collocation: 'pervasive influence' },
  widespread: { pos: 'adj.', meaning: '广泛的，普遍的', synonyms: ['ubiquitous'], collocation: 'widespread adoption' },
  situation: { pos: 'n.', meaning: '情况，形势，局面', synonyms: ['scenario'], collocation: 'current situation' },
  hypothesis: { pos: 'n.', meaning: '假设，假说', synonyms: ['scenario', 'assumption'], collocation: 'test a hypothesis' },
  'in spite of': { pos: 'prep.', meaning: '尽管，不管', synonyms: ['despite'], collocation: 'in spite of difficulties' },
  although: { pos: 'conj.', meaning: '尽管，虽然（后接句子）', synonyms: ['despite'], collocation: 'although it is costly' },
  though: { pos: 'conj.', meaning: '虽然，尽管', synonyms: ['despite'], collocation: 'even though' },
  comparison: { pos: 'n.', meaning: '比较，对比，比喻', synonyms: ['analogy'], collocation: 'by comparison' },
  metaphor: { pos: 'n.', meaning: '隐喻，比喻', synonyms: ['analogy'], collocation: 'a vivid metaphor' },
  method: { pos: 'n.', meaning: '方法，办法，条理', synonyms: ['approach'], collocation: 'research method' },
  way: { pos: 'n.', meaning: '方式，方法，道路', synonyms: ['approach'], collocation: 'an effective way' },
  means: { pos: 'n.', meaning: '手段，方法，财力', synonyms: ['approach'], collocation: 'by means of' },
  disadvantage: { pos: 'n.', meaning: '缺点，不利条件', synonyms: ['drawback', 'weakness'], collocation: 'major disadvantage' },
  flaw: { pos: 'n.', meaning: '缺陷，瑕疵，漏洞', synonyms: ['drawback', 'weakness'], collocation: 'a fatal flaw' },
  shortcoming: { pos: 'n.', meaning: '缺点，短处', synonyms: ['drawback', 'weakness'], collocation: 'address shortcomings' },
  overlook: { pos: 'v.', meaning: '忽略，漏看；俯瞰', synonyms: ['ignore'], collocation: 'overlook key facts' },
  neglect: { pos: 'v. / n.', meaning: '疏忽，忽视，未顾及', synonyms: ['ignore'], collocation: 'neglect mental health' },
  promote: { pos: 'v.', meaning: '促进，推动，宣传，晋升', synonyms: ['foster'], collocation: 'promote equity' },
  cultivate: { pos: 'v.', meaning: '培养，培育，耕作', synonyms: ['foster'], collocation: 'cultivate creativity' },
  guarantee: { pos: 'v. / n.', meaning: '保证，担保', synonyms: ['ensure'], collocation: 'guarantee quality' },
  'make sure': { pos: 'phr.', meaning: '确保，查明', synonyms: ['ensure'], collocation: 'make sure that' },
  pursue: { pos: 'v.', meaning: '追求，从事，追赶', synonyms: ['seek'], collocation: 'pursue a career' },
  identify: { pos: 'v.', meaning: '识别，认出，查明', synonyms: ['detect'], collocation: 'identify the cause' },
  spot: { pos: 'v. / n.', meaning: '发现，认出；地点', synonyms: ['detect'], collocation: 'spot errors early' },
  whole: { pos: 'adj. / n.', meaning: '全部的，整个的', synonyms: ['entire'], collocation: 'the whole society' },
  complete: { pos: 'adj. / v.', meaning: '完整的，彻底的；完成', synonyms: ['entire'], collocation: 'a complete change' },
  focus: { pos: 'n. / v.', meaning: '焦点，专注；集中', synonyms: ['concentration'], collocation: 'shift focus to' },
  attention: { pos: 'n.', meaning: '注意力，关注', synonyms: ['concentration'], collocation: 'pay close attention' },
  rapid: { pos: 'adj.', meaning: '迅速的，急剧的', synonyms: ['swift'], collocation: 'rapid urbanization' },
  prompt: { pos: 'adj. / v.', meaning: '敏捷的，及时的；促使', synonyms: ['swift'], collocation: 'prompt action' },
  indigenous: { pos: 'adj.', meaning: '本土的，土著的，原生的', synonyms: ['native'], collocation: 'indigenous species' },
  local: { pos: 'adj. / n.', meaning: '当地的，本地的', synonyms: ['native'], collocation: 'local communities' },
  display: { pos: 'v. / n.', meaning: '展示，陈列，显示', synonyms: ['exhibition'], collocation: 'on public display' },
  beneath: { pos: 'prep. / adv.', meaning: '在……下方，在底下', synonyms: ['underneath'], collocation: 'beneath the surface' },
  below: { pos: 'prep. / adv.', meaning: '在……下面，低于', synonyms: ['underneath'], collocation: 'below average' },
  trademark: { pos: 'n.', meaning: '商标，特征', synonyms: ['brand'], collocation: 'registered trademark' },
  label: { pos: 'n. / v.', meaning: '标签，品牌；贴标签', synonyms: ['brand'], collocation: 'warning label' },
  epoch: { pos: 'n.', meaning: '时代，纪元，新纪元', synonyms: ['era'], collocation: 'mark a new epoch' },
  period: { pos: 'n.', meaning: '时期，阶段，周期', synonyms: ['era'], collocation: 'over a long period' },
  age: { pos: 'n.', meaning: '时代，时期；年龄', synonyms: ['era'], collocation: 'the digital age' },
  announcement: { pos: 'n.', meaning: '公告，通告，宣布', synonyms: ['statement'], collocation: 'official announcement' },
  claim: { pos: 'n. / v.', meaning: '声称，主张，索赔', synonyms: ['statement'], collocation: 'unverified claim' },
  strict: { pos: 'adj.', meaning: '严格的，严厉的，严谨的', synonyms: ['rigid'], collocation: 'strict regulations' },
  recover: { pos: 'v.', meaning: '恢复，康复，重新获得', synonyms: ['regain'], collocation: 'recover from crisis' },
  restore: { pos: 'v.', meaning: '恢复，修复，归还', synonyms: ['regain'], collocation: 'restore public trust' },
  blame: { pos: 'v. / n.', meaning: '责怪，指责，归咎于', synonyms: ['accuse'], collocation: 'blame A for B' },
  twist: { pos: 'v. / n.', meaning: '扭曲，曲解，拧', synonyms: ['distort'], collocation: 'twist the facts' },
  adapt: { pos: 'v.', meaning: '适应，调整，改编', confusables: ['adopt'], collocation: 'adapt to change' },
  grant: { pos: 'v. / n.', meaning: '授予，准予；拨款', confusables: ['grand'], collocation: 'research grant' },
  fault: { pos: 'n.', meaning: '过错，缺点，故障', confusables: ['default'], collocation: 'find fault with' },
  insure: { pos: 'v.', meaning: '给……投保，买保险', confusables: ['ensure'], collocation: 'insure against loss' },
  persuasive: { pos: 'adj.', meaning: '有说服力的，令人信服的', confusables: ['aggressive'], collocation: 'persuasive argument' },
  customer: { pos: 'n.', meaning: '顾客，消费者', synonyms: ['consumer', 'client'], collocation: 'customer satisfaction' },
  conceal: { pos: 'v.', meaning: '隐藏，隐瞒', confusables: ['seal'], collocation: 'conceal the truth' },
  deliberate: { pos: 'adj. / v.', meaning: '故意的，蓄意的；深思', antonyms: ['random'], collocation: 'a deliberate choice' },
  foreign: { pos: 'adj.', meaning: '外国的，外来的，陌生的', antonyms: ['native'], collocation: 'foreign investment' },
  alien: { pos: 'adj. / n.', meaning: '陌生的，外来的；外星人', antonyms: ['native'], collocation: 'alien species' },
  collective: { pos: 'adj. / n.', meaning: '集体的，共同的', antonyms: ['individual'], familyOf: ['collection'], collocation: 'collective effort' },
  clumsy: { pos: 'adj.', meaning: '笨拙的，不灵活的', antonyms: ['agile'], collocation: 'clumsy design' },
  diminish: { pos: 'v.', meaning: '减少，削弱，贬低', antonyms: ['amplify'], collocation: 'diminish the impact' },
  // Common derivatives / same-root forms
  propose: { pos: 'v.', meaning: '提议，建议，求婚', familyOf: ['proposal'], collocation: 'propose a solution' },
  coordination: { pos: 'n.', meaning: '协调，配合，协作', familyOf: ['coordinate'], collocation: 'close coordination' },
  just: { pos: 'adj. / adv.', meaning: '公正的，合理的；仅仅', familyOf: ['justify'], collocation: 'a just decision' },
  justification: { pos: 'n.', meaning: '正当理由，辩护', familyOf: ['justify'], collocation: 'without justification' },
  original: { pos: 'adj. / n.', meaning: '最初的，原创的；原件', familyOf: ['origin'], collocation: 'original plan' },
  originate: { pos: 'v.', meaning: '起源，发源，创立', familyOf: ['origin'], collocation: 'originate from' },
  investment: { pos: 'n.', meaning: '投资，投入，投资额', familyOf: ['invest'], collocation: 'long-term investment' },
  commit: { pos: 'v.', meaning: '投入，承诺，犯（罪/错）', familyOf: ['commitment'], collocation: 'commit to reform' },
  spectator: { pos: 'n.', meaning: '观众，旁观者', familyOf: ['spectacular'], collocation: 'stadium spectators' },
  desperation: { pos: 'n.', meaning: '绝望，拼命，不顾一切', familyOf: ['desperate'], collocation: 'out of desperation' },
  distinguish: { pos: 'v.', meaning: '辨别，区分，使杰出', familyOf: ['distinct'], collocation: 'distinguish A from B' },
  distinction: { pos: 'n.', meaning: '区别，差别，卓越', familyOf: ['distinct'], collocation: 'draw a distinction' },
  convince: { pos: 'v.', meaning: '使信服，说服', familyOf: ['conviction'], collocation: 'convince the public' },
  emergence: { pos: 'n.', meaning: '出现，浮现，兴起', familyOf: ['emerge'], collocation: 'the emergence of AI' },
  intensify: { pos: 'v.', meaning: '加剧，增强，强化', familyOf: ['intense', 'intensity'], collocation: 'intensify competition' },
  exhibit: { pos: 'v. / n.', meaning: '展示，表现出；展品', familyOf: ['exhibition'], collocation: 'exhibit symptoms' },
  fragmented: { pos: 'adj.', meaning: '碎片化的，零散的', familyOf: ['fragment'], collocation: 'fragmented attention' },
  compelling: { pos: 'adj.', meaning: '令人信服的，引人注目的', familyOf: ['compel'], collocation: 'compelling evidence' },
  appealing: { pos: 'adj.', meaning: '有吸引力的，恳求的', familyOf: ['appeal'], collocation: 'an appealing option' },
  organization: { pos: 'n.', meaning: '组织，机构，安排', familyOf: ['organize'], collocation: 'non-profit organization' },
  manage: { pos: 'v.', meaning: '经营，管理，设法做到', familyOf: ['management', 'manage to'], collocation: 'manage resources' },
  manager: { pos: 'n.', meaning: '经理，管理者', familyOf: ['management'], collocation: 'project manager' },
  automatic: { pos: 'adj.', meaning: '自动的，无意识的', familyOf: ['automatically'], collocation: 'automatic system' },
  automation: { pos: 'n.', meaning: '自动化', familyOf: ['automatically'], collocation: 'industrial automation' },
  effective: { pos: 'adj.', meaning: '有效的，实际的', familyOf: ['effectively'], collocation: 'cost-effective policy' },
  competition: { pos: 'n.', meaning: '竞争，比赛', familyOf: ['compete'], collocation: 'fierce competition' },
  competitive: { pos: 'adj.', meaning: '竞争的，有竞争力的', familyOf: ['compete'], collocation: 'competitive market' },
  sign: { pos: 'v. / n.', meaning: '签字；迹象，标志', familyOf: ['signature'], collocation: 'warning sign' },
  advanced: { pos: 'adj.', meaning: '先进的，高级的', familyOf: ['advance'], collocation: 'advanced technology' },
  collect: { pos: 'v.', meaning: '收集，采集，聚集', familyOf: ['collection'], collocation: 'collect evidence' },
  detective: { pos: 'n. / adj.', meaning: '侦探；侦查的', familyOf: ['detect'], collocation: 'detective work' },
  detection: { pos: 'n.', meaning: '探测，发现，查明', familyOf: ['detect'], collocation: 'early detection' },
  association: { pos: 'n.', meaning: '协会，联盟，联想', familyOf: ['associate'], collocation: 'in association with' },
  state: { pos: 'v. / n.', meaning: '陈述，说明；状态，国家', familyOf: ['statement'], collocation: 'state clearly' },
  industrial: { pos: 'adj.', meaning: '工业的，产业的', familyOf: ['industry'], collocation: 'industrial output' },
  distorted: { pos: 'adj.', meaning: '被歪曲的，变形的', familyOf: ['distort'], collocation: 'distorted view' },
  assume: { pos: 'v.', meaning: '假定，假设，承担', familyOf: ['assumption'], collocation: 'assume responsibility' },
  entirely: { pos: 'adv.', meaning: '完全地，彻底地', familyOf: ['entire'], collocation: 'entirely different' },
  concentrate: { pos: 'v.', meaning: '专心，集中，浓缩', familyOf: ['concentration'], collocation: 'concentrate on' },
  flexible: { pos: 'adj.', meaning: '灵活的，有弹性的', familyOf: ['flexibility'], collocation: 'flexible schedule' },
  eruption: { pos: 'n.', meaning: '喷发，爆发', familyOf: ['erupt'], collocation: 'volcanic eruption' },
  volcanic: { pos: 'adj.', meaning: '火山的', familyOf: ['volcano'], collocation: 'volcanic ash' },
  // Basic high-frequency IELTS synonyms & connectors fallback
  actually: { pos: 'adv.', meaning: '实际上，事实上，其实', synonyms: ['effectively', 'virtually', 'practically', 'indeed'], collocation: 'actually happen' },
  'in fact': { pos: 'phr.', meaning: '事实上，实际上', synonyms: ['effectively', 'actually', 'indeed'], collocation: 'in fact' },
  'as a matter of fact': { pos: 'phr.', meaning: '事实上，实际上', synonyms: ['effectively', 'actually'], collocation: 'as a matter of fact' },
  virtually: { pos: 'adv.', meaning: '几乎，事实上，实际上', synonyms: ['effectively', 'practically'], collocation: 'virtually impossible' },
  practically: { pos: 'adv.', meaning: '实际上，几乎', synonyms: ['effectively', 'virtually'], collocation: 'practically all' },
  essentially: { pos: 'adv.', meaning: '本质上，基本上，实际上', synonyms: ['effectively', 'basically'], collocation: 'essentially the same' },
  basically: { pos: 'adv.', meaning: '基本上，大致上', synonyms: ['essentially', 'effectively'], collocation: 'basically true' },
  indeed: { pos: 'adv.', meaning: '确实，实际上，真正地', synonyms: ['effectively', 'actually'], collocation: 'very helpful indeed' },
  really: { pos: 'adv.', meaning: '真正地，事实上，确实', synonyms: ['actually', 'truly'], collocation: 'really matter' },
  truly: { pos: 'adv.', meaning: '真正地，确实', synonyms: ['really', 'genuinely'], collocation: 'truly remarkable' },
  big: { pos: 'adj.', meaning: '大的，重大的，重要的', synonyms: ['considerable', 'grand', 'major'], collocation: 'a big impact' },
  large: { pos: 'adj.', meaning: '大的，大量的，大规模的', synonyms: ['considerable', 'vast'], collocation: 'large scale' },
  huge: { pos: 'adj.', meaning: '巨大的，庞大的', synonyms: ['considerable', 'vast', 'enormous'], collocation: 'huge amount' },
  vast: { pos: 'adj.', meaning: '广阔的，巨大的，大量的', synonyms: ['considerable', 'enormous'], collocation: 'vast majority' },
  enormous: { pos: 'adj.', meaning: '巨大的，庞大的，极大的', synonyms: ['considerable', 'vast'], collocation: 'enormous pressure' },
  significant: { pos: 'adj.', meaning: '重大的，显著的，相当大的', synonyms: ['considerable', 'crucial', 'vital'], collocation: 'significant progress' },
  considerable: { pos: 'adj.', meaning: '相当大的，相当重要的', synonyms: ['significant', 'enormous'], collocation: 'considerable effort' },
  important: { pos: 'adj.', meaning: '重要的，重大的', synonyms: ['vital', 'crucial', 'essential', 'key', 'major'], collocation: 'important role' },
  vital: { pos: 'adj.', meaning: '至关重要的，生死攸关的', synonyms: ['crucial', 'essential', 'important'], collocation: 'play a vital role' },
  crucial: { pos: 'adj.', meaning: '关键的，至关重要的', synonyms: ['vital', 'essential', 'key'], collocation: 'crucial step' },
  essential: { pos: 'adj.', meaning: '必不可少的，本质的，重要的', synonyms: ['vital', 'crucial', 'fundamental'], collocation: 'essential skill' },
  key: { pos: 'adj. / n.', meaning: '关键的，主要的；钥匙', synonyms: ['crucial', 'vital', 'primary'], collocation: 'key factor' },
  major: { pos: 'adj.', meaning: '主要的，重大的，严重的', synonyms: ['primary', 'main', 'significant'], collocation: 'major issue' },
  main: { pos: 'adj.', meaning: '主要的，最重要的', synonyms: ['primary', 'major', 'chief'], collocation: 'main reason' },
  primary: { pos: 'adj.', meaning: '主要的，首要的，初级的', synonyms: ['main', 'major', 'chief'], collocation: 'primary goal' },
  good: { pos: 'adj.', meaning: '好的，有益的，优秀的', synonyms: ['beneficial', 'favorable', 'excellent'], collocation: 'good habit' },
  great: { pos: 'adj.', meaning: '极好的，伟大的，巨大的', synonyms: ['grand', 'excellent', 'wonderful'], collocation: 'great achievement' },
  excellent: { pos: 'adj.', meaning: '极好的，优秀的，卓越的', synonyms: ['spectacular', 'outstanding'], collocation: 'excellent quality' },
  wonderful: { pos: 'adj.', meaning: '精彩的，极好的，令人惊叹的', synonyms: ['spectacular', 'excellent'], collocation: 'wonderful experience' },
  beneficial: { pos: 'adj.', meaning: '有益的，有利的', synonyms: ['helpful', 'positive', 'favorable'], collocation: 'mutually beneficial' },
  bad: { pos: 'adj.', meaning: '坏的，有害的，不利的', synonyms: ['harmful', 'negative', 'adverse'], collocation: 'bad habit' },
  harmful: { pos: 'adj.', meaning: '有害的，不利的', synonyms: ['adverse', 'negative', 'damaging'], collocation: 'harmful effect' },
  negative: { pos: 'adj.', meaning: '负面的，消极的，有害的', synonyms: ['adverse', 'harmful'], collocation: 'negative impact' },
  fast: { pos: 'adj. / adv.', meaning: '快速的，敏捷的；迅速地', synonyms: ['swift', 'rapid'], collocation: 'fast growth' },
  quick: { pos: 'adj.', meaning: '快速的，敏捷的，迅速的', synonyms: ['swift', 'rapid', 'prompt'], collocation: 'quick response' },
  quickly: { pos: 'adv.', meaning: '迅速地，很快地', synonyms: ['rapidly', 'swiftly'], collocation: 'adapt quickly' },
  slow: { pos: 'adj. / v.', meaning: '慢的，缓慢的；放慢', synonyms: ['gradual'], collocation: 'slow pace' },
  hard: { pos: 'adj. / adv.', meaning: '困难的，艰难的；努力地', synonyms: ['difficult', 'tough'], collocation: 'hard work' },
  difficult: { pos: 'adj.', meaning: '困难的，艰难的', synonyms: ['hard', 'tough', 'challenging'], collocation: 'difficult task' },
  tough: { pos: 'adj.', meaning: '艰难的，严厉的，棘手的', synonyms: ['difficult', 'strict', 'rigid'], collocation: 'tough regulations' },
  easy: { pos: 'adj.', meaning: '容易的，轻松的', synonyms: ['simple', 'accessible'], collocation: 'easy access' },
  simple: { pos: 'adj.', meaning: '简单的，朴素的，纯粹的', synonyms: ['easy', 'basic'], collocation: 'simple solution' },
  clear: { pos: 'adj. / v.', meaning: '清晰的，明显的；清理', synonyms: ['visible', 'obvious', 'apparent', 'evident'], collocation: 'clear evidence' },
  obvious: { pos: 'adj.', meaning: '明显的，显而易见的', synonyms: ['visible', 'apparent', 'evident'], collocation: 'obvious advantage' },
  apparent: { pos: 'adj.', meaning: '明显的，显而易见的，表面的', synonyms: ['visible', 'obvious', 'evident'], collocation: 'become apparent' },
  evident: { pos: 'adj.', meaning: '明显的，显而易见的', synonyms: ['visible', 'obvious', 'apparent'], collocation: 'increasingly evident' },
  weak: { pos: 'adj.', meaning: '虚弱的，无力的，微弱的', synonyms: ['feeble', 'mild'], collocation: 'weak argument' },
  soft: { pos: 'adj.', meaning: '柔软的，温和的，轻柔的', synonyms: ['mild', 'fluffy', 'gentle'], collocation: 'soft texture' },
  gentle: { pos: 'adj.', meaning: '温和的，轻柔的，和缓的', synonyms: ['mild', 'soft'], collocation: 'gentle reminder' },
  light: { pos: 'adj. / n.', meaning: '轻微的，轻的；光线', synonyms: ['mild', 'slight'], collocation: 'light workload' },
  slight: { pos: 'adj.', meaning: '轻微的，微小的', synonyms: ['mild', 'minor'], collocation: 'slight increase' },
  common: { pos: 'adj.', meaning: '常见的，普遍的，共同的', synonyms: ['frequent', 'ubiquitous', 'widespread'], collocation: 'common practice' },
  usual: { pos: 'adj.', meaning: '通常的，惯常的，常见的', synonyms: ['frequent', 'common'], collocation: 'usual routine' },
  often: { pos: 'adv.', meaning: '经常，常常，频繁地', synonyms: ['frequently', 'regularly'], collocation: 'often occur' },
  frequently: { pos: 'adv.', meaning: '频繁地，经常地', synonyms: ['often', 'regularly'], collocation: 'frequently asked' },
  rare: { pos: 'adj.', meaning: '稀有的，罕见的，珍贵的', synonyms: ['scarce', 'uncommon'], collocation: 'rare species' },
  different: { pos: 'adj.', meaning: '不同的，各异的', synonyms: ['distinct', 'diverse', 'various'], collocation: 'different views' },
  various: { pos: 'adj.', meaning: '各种各样的，不同的', synonyms: ['diverse', 'multiple'], collocation: 'various factors' },
  diverse: { pos: 'adj.', meaning: '多样的，不同的，多元的', synonyms: ['various', 'distinct'], collocation: 'diverse background' },
  similar: { pos: 'adj.', meaning: '相似的，类似的', synonyms: ['analogous', 'comparable'], collocation: 'similar pattern' },
  opposite: { pos: 'adj. / n.', meaning: '相反的，对立的；对立面', synonyms: ['contrary', 'reverse'], collocation: 'opposite view' },
  enough: { pos: 'adj. / adv.', meaning: '足够的，充足的；足够地', synonyms: ['sufficient', 'adequate'], collocation: 'enough time' },
  sufficient: { pos: 'adj.', meaning: '足够的，充分的', synonyms: ['enough', 'adequate'], collocation: 'sufficient evidence' },
  adequate: { pos: 'adj.', meaning: '充足的，足够的，胜任的', synonyms: ['enough', 'sufficient'], collocation: 'adequate funding' },
  shortage: { pos: 'n.', meaning: '短缺，缺乏，不足', synonyms: ['poverty', 'lack', 'scarcity'], collocation: 'water shortage' },
  lack: { pos: 'n. / v.', meaning: '缺乏，短缺，不足', synonyms: ['shortage', 'poverty'], collocation: 'lack of resources' },
  yearly: { pos: 'adj. / adv.', meaning: '每年的，一年一次地', synonyms: ['annually'], collocation: 'yearly report' },
  'every year': { pos: 'phr.', meaning: '每年，一年一次地', synonyms: ['annually'], collocation: 'happen every year' },
  use: { pos: 'v. / n.', meaning: '使用，利用；用途', synonyms: ['utilize', 'employ', 'apply'], collocation: 'use resources' },
  utilize: { pos: 'v.', meaning: '利用，使用，运用', synonyms: ['use', 'employ'], collocation: 'utilize technology' },
  help: { pos: 'v. / n.', meaning: '帮助，有助于，促进', synonyms: ['assist', 'aid', 'foster'], collocation: 'help students' },
  assist: { pos: 'v.', meaning: '协助，帮助，援助', synonyms: ['help', 'aid'], collocation: 'assist elderly people' },
  aid: { pos: 'v. / n.', meaning: '帮助，援助，资助', synonyms: ['help', 'assist'], collocation: 'financial aid' },
  make: { pos: 'v.', meaning: '制造，制定，使，造成', synonyms: ['create', 'build', 'produce'], collocation: 'make progress' },
  create: { pos: 'v.', meaning: '创造，创建，产生', synonyms: ['make', 'produce', 'generate'], collocation: 'create jobs' },
  build: { pos: 'v.', meaning: '建造，建立，培养', synonyms: ['construct', 'establish'], collocation: 'build confidence' },
  show: { pos: 'v. / n.', meaning: '显示，展示，表明，证明', synonyms: ['demonstrate', 'reveal', 'disclose', 'display'], collocation: 'show results' },
  demonstrate: { pos: 'v.', meaning: '证明，演示，展示', synonyms: ['show', 'prove', 'reveal'], collocation: 'demonstrate ability' },
  reveal: { pos: 'v.', meaning: '揭示，揭露，显示', synonyms: ['disclose', 'show'], collocation: 'reveal the truth' },
  get: { pos: 'v.', meaning: '获得，得到，收到', synonyms: ['obtain', 'gain', 'acquire'], collocation: 'get access' },
  obtain: { pos: 'v.', meaning: '获得，得到，取得', synonyms: ['get', 'gain', 'acquire'], collocation: 'obtain permission' },
  gain: { pos: 'v. / n.', meaning: '获得，赢得；增长', synonyms: ['obtain', 'achieve', 'regain'], collocation: 'gain experience' },
  achieve: { pos: 'v.', meaning: '达到，实现，获得', synonyms: ['attain', 'accomplish', 'gain'], collocation: 'achieve success' },
  keep: { pos: 'v.', meaning: '保持，保留，保存，养', synonyms: ['maintain', 'preserve', 'retain'], collocation: 'keep tidy' },
  save: { pos: 'v.', meaning: '节省，保存，拯救', synonyms: ['preserve', 'conserve'], collocation: 'save energy' },
  preserve: { pos: 'v.', meaning: '保护，保存，维护', synonyms: ['protect', 'maintain', 'keep'], collocation: 'preserve heritage' },
  maintain: { pos: 'v.', meaning: '维持，保持，维护，主张', synonyms: ['keep', 'preserve', 'sustain'], collocation: 'maintain balance' },
  need: { pos: 'v. / n.', meaning: '需要，必需；需求', synonyms: ['require', 'warrant'], collocation: 'need attention' },
  require: { pos: 'v.', meaning: '需要，要求，规定', synonyms: ['need', 'demand'], collocation: 'require effort' },
  stop: { pos: 'v. / n.', meaning: '停止，阻止，终止', synonyms: ['prevent', 'halt', 'cease'], collocation: 'stop pollution' },
  prevent: { pos: 'v.', meaning: '防止，预防，阻止', synonyms: ['stop', 'avoid'], collocation: 'prevent accidents' },
  avoid: { pos: 'v.', meaning: '避免，避开，防止', synonyms: ['prevent', 'evade'], collocation: 'avoid mistakes' },
  increase: { pos: 'v. / n.', meaning: '增加，增长，提高', synonyms: ['grow', 'rise', 'raise', 'expand', 'amplify'], collocation: 'increase steadily' },
  grow: { pos: 'v.', meaning: '增长，成长，发展', synonyms: ['increase', 'expand', 'rise'], collocation: 'grow rapidly' },
  rise: { pos: 'v. / n.', meaning: '上升，增加，上涨', synonyms: ['increase', 'grow'], confusables: ['raise'], collocation: 'prices rise' },
  raise: { pos: 'v.', meaning: '提高，筹集，养育，举起', synonyms: ['increase', 'boost'], confusables: ['rise'], collocation: 'raise awareness' },
  expand: { pos: 'v.', meaning: '扩大，扩展，膨胀', synonyms: ['increase', 'extend', 'grow'], collocation: 'expand business' },
  fall: { pos: 'v. / n.', meaning: '下降，减少，跌落', synonyms: ['decline', 'drop', 'decrease'], collocation: 'fall sharply' },
  lessen: { pos: 'v.', meaning: '减少，减轻，缩小', synonyms: ['reduce', 'shrink', 'diminish'], collocation: 'lessen the burden' },
  solve: { pos: 'v.', meaning: '解决，解答，破解', synonyms: ['address', 'resolve', 'handle'], collocation: 'solve a problem' },
  fix: { pos: 'v.', meaning: '修理，解决，固定', synonyms: ['mend', 'solve', 'repair'], collocation: 'fix an error' },
  handle: { pos: 'v. / n.', meaning: '处理，应对，应付；把手', synonyms: ['manage', 'deal with', 'address'], collocation: 'handle stress' },
  'deal with': { pos: 'phr.', meaning: '处理，应对，解决', synonyms: ['handle', 'address', 'tackle'], collocation: 'deal with pressure' },
  think: { pos: 'v.', meaning: '认为，思考，觉得', synonyms: ['believe', 'consider'], collocation: 'think critically' },
  believe: { pos: 'v.', meaning: '相信，认为', synonyms: ['think', 'consider', 'assume'], collocation: 'widely believe' },
  consider: { pos: 'v.', meaning: '考虑，认为，把……看作', synonyms: ['think', 'regard'], collocation: 'consider factors' },
  suggest: { pos: 'v.', meaning: '建议，提议，推荐，表明', synonyms: ['recommend', 'advise', 'propose'], collocation: 'suggest solutions' },
  advise: { pos: 'v.', meaning: '建议，劝告，推荐', synonyms: ['recommend', 'suggest'], collocation: 'strongly advise' },
  tell: { pos: 'v.', meaning: '告诉，说明，分辨', synonyms: ['inform', 'distinguish'], collocation: 'tell the difference' },
  say: { pos: 'v.', meaning: '说，陈述，表达', synonyms: ['state', 'claim'], collocation: 'experts say' },
  find: { pos: 'v.', meaning: '发现，找到，认为', synonyms: ['detect', 'discover', 'identify'], collocation: 'find evidence' },
  discover: { pos: 'v.', meaning: '发现，发觉，查明', synonyms: ['detect', 'find', 'uncover'], collocation: 'discover patterns' },
  hide: { pos: 'v.', meaning: '隐藏，隐瞒，掩盖', synonyms: ['conceal', 'cover'], collocation: 'hide information' },
  include: { pos: 'v.', meaning: '包含，包括，把……算入', synonyms: ['involve', 'contain'], collocation: 'include details' },
  contain: { pos: 'v.', meaning: '包含，容纳，抑制', synonyms: ['include', 'involve'], collocation: 'contain sugar' },
  replace: { pos: 'v.', meaning: '替换，取代，代替', synonyms: ['substitute', 'switch'], collocation: 'replace fossil fuels' },
  exchange: { pos: 'v. / n.', meaning: '交换，兑换，对调；交流', synonyms: ['switch', 'trade'], collocation: 'exchange ideas' },
  change: { pos: 'v. / n.', meaning: '改变，变化，切换，调换', synonyms: ['switch', 'alter', 'shift', 'vary'], collocation: 'climate change' },
  alter: { pos: 'v.', meaning: '改变，更改，修改', synonyms: ['change', 'modify'], collocation: 'alter behavior' },
  shift: { pos: 'v. / n.', meaning: '转移，改变，切换；转变', synonyms: ['switch', 'change'], collocation: 'shift focus' },
  supply: { pos: 'v. / n.', meaning: '提供，供给，供应', synonyms: ['provide', 'offer', 'feed'], collocation: 'power supply' },
  provide: { pos: 'v.', meaning: '提供，供应，给予', synonyms: ['supply', 'offer'], collocation: 'provide support' },
  offer: { pos: 'v. / n.', meaning: '提供，给予，提议', synonyms: ['provide', 'supply', 'propose'], collocation: 'offer opportunities' },
  allow: { pos: 'v.', meaning: '允许，准许，使能够', synonyms: ['permit', 'enable', 'grant'], collocation: 'allow flexibility' },
  permit: { pos: 'v. / n.', meaning: '允许，许可；许可证', synonyms: ['allow', 'grant'], collocation: 'permit entry' },
  enable: { pos: 'v.', meaning: '使能够，使成为可能', synonyms: ['allow', 'empower'], collocation: 'enable communication' },
  force: { pos: 'v. / n.', meaning: '强迫，迫使；力量', synonyms: ['compel', 'push', 'urge'], collocation: 'force change' },
  push: { pos: 'v. / n.', meaning: '推动，推，督促', synonyms: ['propel', 'drive', 'compel'], collocation: 'push forward' },
  limit: { pos: 'v. / n.', meaning: '限制，限定；限度，界限', synonyms: ['restrict', 'cap'], collocation: 'limit emissions' },
  restrict: { pos: 'v.', meaning: '限制，约束，限定', synonyms: ['limit', 'control'], collocation: 'restrict access' },
  control: { pos: 'v. / n.', meaning: '控制，支配，管理', synonyms: ['dominate', 'manage', 'restrict'], collocation: 'control costs' },
  protect: { pos: 'v.', meaning: '保护，防护，维护', synonyms: ['preserve', 'guard', 'defend'], collocation: 'protect wildlife' },
  guard: { pos: 'v. / n.', meaning: '保卫，守卫，防范', synonyms: ['protect', 'defend'], collocation: 'guard against' },
  destroy: { pos: 'v.', meaning: '破坏，摧毁，毁灭', synonyms: ['ruin', 'damage'], collocation: 'destroy habitats' },
  damage: { pos: 'v. / n.', meaning: '损害，破坏，损伤', synonyms: ['harm', 'destroy', 'degrade'], collocation: 'cause damage' },
  ruin: { pos: 'v. / n.', meaning: '毁坏，破坏；废墟', synonyms: ['destroy', 'damage'], collocation: 'ruin reputation' },
  pollute: { pos: 'v.', meaning: '污染，弄脏，败坏', synonyms: ['contaminate', 'degrade'], collocation: 'pollute rivers' },
  support: { pos: 'v. / n.', meaning: '支持，支撑，资助', synonyms: ['back', 'encourage', 'fund'], collocation: 'financial support' },
  encourage: { pos: 'v.', meaning: '鼓励，激励，促进', synonyms: ['foster', 'promote', 'motivate'], collocation: 'encourage innovation' },
  refuse: { pos: 'v.', meaning: '拒绝，回绝', synonyms: ['reject', 'decline'], collocation: 'refuse a request' },
  reject: { pos: 'v.', meaning: '拒绝，排斥，否决', synonyms: ['refuse', 'decline'], collocation: 'reject a proposal' },
  agree: { pos: 'v.', meaning: '同意，赞成，一致', synonyms: ['approve', 'accept'], collocation: 'broadly agree' },
  accept: { pos: 'v.', meaning: '接受，采纳，认可', synonyms: ['embrace', 'adopt', 'agree'], collocation: 'accept reality' },
  approve: { pos: 'v.', meaning: '批准，赞成，同意', synonyms: ['agree', 'endorse'], collocation: 'approve a plan' },
  explain: { pos: 'v.', meaning: '解释，说明，阐明', synonyms: ['clarify', 'illustrate'], collocation: 'explain clearly' },
  clarify: { pos: 'v.', meaning: '澄清，阐明，使清楚', synonyms: ['explain', 'illustrate'], collocation: 'clarify a rule' },
  prove: { pos: 'v.', meaning: '证明，证实', synonyms: ['demonstrate', 'confirm', 'justify'], collocation: 'prove effective' },
  confirm: { pos: 'v.', meaning: '确认，证实，批准', synonyms: ['prove', 'verify'], collocation: 'confirm a booking' },
  predict: { pos: 'v.', meaning: '预测，预言，预报', synonyms: ['forecast', 'anticipate'], collocation: 'predict trends' },
  forecast: { pos: 'v. / n.', meaning: '预报，预测', synonyms: ['predict'], collocation: 'weather forecast' },
  compare: { pos: 'v.', meaning: '比较，对比，比喻', synonyms: ['contrast'], collocation: 'compare data' },
  connect: { pos: 'v.', meaning: '连接，联系，关联', synonyms: ['link', 'associate', 'combine'], collocation: 'connect communities' },
  link: { pos: 'v. / n.', meaning: '连接，联系；纽带', synonyms: ['connect', 'associate'], collocation: 'direct link' },
  separate: { pos: 'v. / adj.', meaning: '分开，分离；单独的', synonyms: ['divide', 'isolate'], collocation: 'separate waste' },
  divide: { pos: 'v.', meaning: '划分，分开，分配', synonyms: ['separate', 'allocate'], collocation: 'divide equally' },
  gather: { pos: 'v.', meaning: '收集，聚集，采集', synonyms: ['collect', 'accumulate'], collocation: 'gather information' },
  check: { pos: 'v. / n.', meaning: '检查，核对，查看', synonyms: ['examine', 'inspect'], collocation: 'check details' },
  examine: { pos: 'v.', meaning: '检查，调查，检验', synonyms: ['check', 'inspect'], collocation: 'examine closely' },
  improve: { pos: 'v.', meaning: '改善，提高，改进', synonyms: ['enhance', 'boost', 'upgrade'], collocation: 'improve efficiency' },
  worsen: { pos: 'v.', meaning: '恶化，使更坏，退化', synonyms: ['degrade', 'deteriorate'], collocation: 'worsen traffic' },
  cure: { pos: 'v. / n.', meaning: '治愈，治疗；疗法', synonyms: ['heal', 'treat'], collocation: 'cure diseases' },
  mend: { pos: 'v.', meaning: '修补，恢复，好转', synonyms: ['heal', 'repair', 'fix'], collocation: 'mend relationships' },
  copy: { pos: 'v. / n.', meaning: '模仿，复制；副本', synonyms: ['imitate', 'ape'], collocation: 'copy behavior' },
  imitate: { pos: 'v.', meaning: '模仿，仿效', synonyms: ['ape', 'copy', 'mimic'], collocation: 'imitate others' },
  touching: { pos: 'adj.', meaning: '动人的，感人的，令人同情的', synonyms: ['moving'], collocation: 'a touching story' },
  plan: { pos: 'n. / v.', meaning: '计划，方案，规划；打算', synonyms: ['scheme', 'proposal', 'project'], collocation: 'action plan' },
  project: { pos: 'n. / v.', meaning: '项目，计划，方案；预测', synonyms: ['scheme', 'plan'], collocation: 'research project' },
  program: { pos: 'n.', meaning: '计划，方案，项目，节目', synonyms: ['scheme', 'plan'], collocation: 'training program' },
  goal: { pos: 'n.', meaning: '目标，目的，抱负', synonyms: ['aim', 'aspiration', 'target'], collocation: 'long-term goal' },
  aim: { pos: 'n. / v.', meaning: '目标，目的；瞄准，旨在', synonyms: ['goal', 'aspiration'], collocation: 'main aim' },
  dream: { pos: 'n. / v.', meaning: '梦想，抱负，愿望；做梦', synonyms: ['aspiration', 'ambition'], collocation: 'achieve a dream' },
  ambition: { pos: 'n.', meaning: '抱负，志向，雄心', synonyms: ['aspiration', 'goal'], collocation: 'career ambition' },
  feature: { pos: 'n. / v.', meaning: '特征，特性，特点', synonyms: ['characteristic', 'trait', 'quality'], collocation: 'key feature' },
  trait: { pos: 'n.', meaning: '特征，特性，品质', synonyms: ['characteristic', 'feature'], collocation: 'personality trait' },
  quality: { pos: 'n.', meaning: '质量，品质，特性', synonyms: ['characteristic', 'calibre'], collocation: 'quality of life' },
  smell: { pos: 'n. / v.', meaning: '气味，香气，嗅觉；闻', synonyms: ['aroma', 'scent', 'fragrance'], collocation: 'pleasant smell' },
  scent: { pos: 'n.', meaning: '气味，香味，芳香', synonyms: ['aroma', 'smell', 'fragrance'], collocation: 'fresh scent' },
  fragrance: { pos: 'n.', meaning: '芳香，香味，香气', synonyms: ['aroma', 'scent'], collocation: 'natural fragrance' },
  rope: { pos: 'n.', meaning: '绳子，粗绳，绳索', synonyms: ['cord', 'string'], collocation: 'safety rope' },
  string: { pos: 'n.', meaning: '细绳，线，一串', synonyms: ['cord', 'rope'], collocation: 'piece of string' },
  wire: { pos: 'n.', meaning: '电线，金属线，线', synonyms: ['cord'], collocation: 'electric wire' },
  problem: { pos: 'n.', meaning: '问题，难题，困境', synonyms: ['issue', 'challenge'], collocation: 'serious problem' },
  issue: { pos: 'n. / v.', meaning: '问题，议题；发布，发行', synonyms: ['problem', 'statement'], collocation: 'environmental issue' },
  reason: { pos: 'n. / v.', meaning: '原因，理由；推理', synonyms: ['cause', 'justification'], collocation: 'major reason' },
  cause: { pos: 'n. / v.', meaning: '原因，起因，根源；引起', synonyms: ['reason', 'origin', 'root'], collocation: 'root cause' },
  effect: { pos: 'n.', meaning: '影响，效果，结果', synonyms: ['impact', 'influence', 'result'], confusables: ['affect'], collocation: 'side effect' },
  impact: { pos: 'n. / v.', meaning: '影响，冲击，作用', synonyms: ['effect', 'influence'], collocation: 'lasting impact' },
  result: { pos: 'n. / v.', meaning: '结果，后果，成绩', synonyms: ['outcome', 'effect', 'conclusion'], collocation: 'direct result' },
  influence: { pos: 'n. / v.', meaning: '影响，影响力', synonyms: ['impact', 'effect'], collocation: 'social influence' },
  chance: { pos: 'n.', meaning: '机会，可能性', synonyms: ['opportunity', 'possibility'], collocation: 'equal chance' },
  opportunity: { pos: 'n.', meaning: '机会，良机', synonyms: ['chance'], collocation: 'job opportunity' },
  choice: { pos: 'n.', meaning: '选择，选项', synonyms: ['option', 'alternative'], collocation: 'personal choice' },
  option: { pos: 'n.', meaning: '选项，选择，备选方案', synonyms: ['choice', 'alternative'], collocation: 'viable option' },
  part: { pos: 'n.', meaning: '部分，组件，角色', synonyms: ['section', 'portion', 'fragment'], collocation: 'vital part' },
  section: { pos: 'n.', meaning: '部分，部门，章节', synonyms: ['part', 'portion'], collocation: 'listening section' },
  portion: { pos: 'n.', meaning: '一部分，一份', synonyms: ['part', 'section'], collocation: 'large portion' },
  group: { pos: 'n. / v.', meaning: '群体，一群，一批，组', synonyms: ['batch', 'collective'], collocation: 'target group' },
  set: { pos: 'n. / v.', meaning: '一套，一组，一批；设定', synonyms: ['batch', 'collection'], collocation: 'a set of' },
  lot: { pos: 'n.', meaning: '大量，许多，一批', synonyms: ['raft', 'batch'], collocation: 'a lot of' },
  clean: { pos: 'adj. / v.', meaning: '干净的，整洁的；打扫', synonyms: ['tidy', 'neat'], collocation: 'clean environment' },
  neat: { pos: 'adj.', meaning: '整洁的，整齐的，利落的', synonyms: ['tidy', 'clean'], collocation: 'neat handwriting' },
  famous: { pos: 'adj.', meaning: '著名的，知名的，出名的', synonyms: ['well-known', 'prominent'], collocation: 'famous landmark' },
  rich: { pos: 'adj.', meaning: '富有的，丰富的，充足的', synonyms: ['wealthy', 'abundant'], collocation: 'rich experience' },
  wealthy: { pos: 'adj.', meaning: '富有的，富裕的', synonyms: ['rich', 'affluent'], collocation: 'wealthy nations' },
  poor: { pos: 'adj.', meaning: '贫困的，贫穷的，差的', synonyms: ['impoverished', 'needy'], collocation: 'poor regions' },
  free: { pos: 'adj.', meaning: '空闲的，免费的，有空的，可用的', synonyms: ['available'], collocation: 'free time' },
  accessible: { pos: 'adj.', meaning: '可接近的，可使用的，易得到的', synonyms: ['available', 'obtainable'], collocation: 'widely accessible' },
  modern: { pos: 'adj.', meaning: '现代的，当代的，先进的', synonyms: ['contemporary', 'advanced'], collocation: 'modern society' },
  ancient: { pos: 'adj.', meaning: '古代的，古老的', synonyms: ['traditional', 'historic'], collocation: 'ancient civilization' },
  however: { pos: 'adv.', meaning: '然而，不过，但是', synonyms: ['nevertheless', 'nonetheless'], collocation: 'however, ...' },
  therefore: { pos: 'adv.', meaning: '因此，所以，从而', synonyms: ['thus', 'hence', 'consequently'], collocation: 'therefore, ...' },
  thus: { pos: 'adv.', meaning: '因此，从而，这样', synonyms: ['therefore', 'hence'], collocation: 'thus reducing' },
  hence: { pos: 'adv.', meaning: '因此，从此，所以', synonyms: ['therefore', 'thus'], collocation: 'hence the need' },
  moreover: { pos: 'adv.', meaning: '此外，而且，再者', synonyms: ['furthermore', 'besides'], collocation: 'moreover, ...' },
  furthermore: { pos: 'adv.', meaning: '此外，而且，进一步说', synonyms: ['moreover', 'besides'], collocation: 'furthermore, ...' },
  besides: { pos: 'adv. / prep.', meaning: '此外，而且；除……之外', synonyms: ['moreover', 'furthermore'], collocation: 'besides that' },
  'in addition': { pos: 'phr.', meaning: '此外，另外，而且', synonyms: ['moreover', 'furthermore'], collocation: 'in addition to' }
};
