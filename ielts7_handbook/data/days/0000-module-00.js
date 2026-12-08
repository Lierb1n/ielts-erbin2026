export default {
  id: 'module-00',
  monthLabel: 'MOD · 00',
  tocSmallLabel: 'MOD',
  dayNum: '00',
  dateFull: 'Module 00 · 筑基启蒙档案',
  tocBadge: '前序筑基 · P1–P16',
  title: '筑基启蒙档案（早期核心词、词伙与基础语法）',
  subtitle: 'Foundational Archive (P1–P16) · Core Lexis, Academic Collocations, Phonetics & Essential Grammar',
  tags: ['早期精校 P1–P16', '核心词与学术词', '话题词伙与同替 10 组', '语音连读 / 名词 / 冠词 / 代词'],
  ironLaw: '雅思听说读写底层地基：<mark class="ielts-alert">可数单数名词严禁裸奔</mark>（必带冠词或变复数）、<mark class="ielts-core">a / an 看音素不看字母</mark>（<code>a university / an hour</code>）、<mark class="ielts-trap">不可数名词不加 a/an/-s</mark>（<code>feedback / progress / damage</code>）！',

  module1: {
    vocabGroups: [
      {
        title: 'P1–P3｜自然地质、真题语境核心词',
        note: '全量精校 P1–P3 词条，深墨蓝星标为雅思阅读写作最高频必背词。',
        items: [
          { word: 'command / obey', pos: 'v. / n.', meaning: '命令、控制、掌握 / 遵守、服从、听从', mnemonic: 'com+mand(手)→交到手里=指挥；obey谐音“欧贝”乖乖服从', collocation: 'command nature / obey the rules' },
          { word: 'magma / erupt / volcano', pos: 'n. / v. / n.', meaning: '岩浆 / 喷发 / 火山（地质类核心词群）', mnemonic: 'e(出)+rupt(断)→冲破而出=喷发；magma联想岩浆滚烫如妈骂', collocation: 'volcanic eruption' },
          { word: 'crust / mantle / core', pos: 'n.', meaning: '地壳 / 地幔 / 地核（地球分层词群）', mnemonic: 'crust面包皮→地壳；mantle斗篷→地幔；core果核→地核', collocation: 'the Earth’s crust / core' },
          { word: 'alternative / solution', pos: 'n. / adj.', meaning: '可供选择的事物、替代方案 / 解决办法', mnemonic: 'alter(改变)+native→换一个=替代；solu(解开)→解法', tip: '注意：表“问题的替代方案”须用 an alternative solution to the problem', collocation: 'an alternative solution to', priority: true },
          { word: 'acknowledge / force / argument', pos: 'v. / n. / n.', meaning: '承认、认可 / 力量、影响力（v. 强迫）/ 争论、论据', mnemonic: 'ac(去)+knowledge(知道)→认下知道了=承认', collocation: 'acknowledge the force of an argument', priority: true },
          { word: 'retire / retirement', pos: 'v. / n.', meaning: '退休、退隐 / 退休生活', mnemonic: 're(回)+tire(累)→干累了退回去=退休', collocation: 'retirement age' },
          { word: 'considerable', pos: 'adj.', meaning: '相当大的、相当重要的', mnemonic: 'consider(考虑)+able→值得认真考虑的=相当大的', collocation: 'considerable debate / progress', priority: true },
          { word: 'debate', pos: 'n. / v.', meaning: '辩论、讨论', mnemonic: 'de(加强)+bat(打)→唇枪舌剑对打=辩论', collocation: 'spark heated debate' },
          { word: 'react / detect', pos: 'v.', meaning: '作出反应、过敏 / 查明、检测、识别', mnemonic: 're(回)+act→回应；de(去掉)+tect(盖子)→揭盖查明', collocation: 'detect a signal / react to', priority: true },
          { word: 'alien', pos: 'adj. / n.', meaning: '陌生的、外来的；n. 外来物种、外国人、外星人', mnemonic: 'ali(其他的)+en→来自别处的=外来的/外星人', tip: '注意：动词“疏远”为派生词 alienate', collocation: 'alien civilisation / alien species' },
          { word: 'civilisation', pos: 'n.', meaning: '文明、文明社会（英式 -sation / 美式 -zation）', mnemonic: 'civil(公民)+isation→公民社会=文明', collocation: 'ancient / alien civilisation' },
          { word: 'interrupt / interrupted', pos: 'v. / adj.', meaning: '打断、使中断、阻断 / 中断的、断续的', mnemonic: 'inter(在中间)+rupt(断)→从中间弄断=打断', collocation: 'interrupt the supply of' },
          { word: 'supply / raw material', pos: 'n. / n. phr.', meaning: '供应、补给 / 原材料（raw 生的、未加工的）', mnemonic: 'sup(下)+ply(满)→源源补满=供应；raw生肉=未加工的', collocation: 'supply of raw materials' },
          { word: 'stifle', pos: 'v.', meaning: '扼杀、抑制、压抑', mnemonic: '联想 stiff(僵硬)→掐死憋僵=扼杀抑制', collocation: 'stifle innovation / industry', priority: true },
          { word: 'European / silk / industry', pos: 'adj. / n. / n.', meaning: '欧洲的（人） / 丝绸 / 工业、行业', mnemonic: 'silk丝绸谐音“丝滑”；industry(勤奋→实业/工业)', collocation: 'the European silk industry' },
          { word: 'migration', pos: 'n.', meaning: '迁徙、移民、迁移', mnemonic: 'migr(移动)+ation→大部队搬家=迁徙', collocation: 'seasonal / urban migration', priority: true },
          { word: 'complex', pos: 'adj. / n.', meaning: '复杂的、难懂的 / 综合楼、综合体', mnemonic: 'com(共同)+plex(折叠)→层层叠在一起=复杂的', collocation: 'a complex issue / sports complex' },
          { word: 'issue', pos: 'n. / v.', meaning: '议题、争议、期号 / 公布、发行、分发', mnemonic: 'is(出)+sue→冒出来的话题=议题/发行', collocation: 'address a complex issue' },
          { word: 'biologist / biology', pos: 'n.', meaning: '生物学家 / 生物学', mnemonic: 'bio(生命)+logy(学科)/ist(人)→生命学科=生物学', collocation: 'marine biologist' },
          { word: 'define / depend', pos: 'v.', meaning: '下定义、阐明 / 取决于、依赖', mnemonic: 'de+fin(界限)→划清界限=下定义；de+pend(挂)→挂在上面=依赖', collocation: 'depend in part on' },
          { word: 'organise / operate', pos: 'v.', meaning: '组织、安排、筹备 / 操作、运转、管理经营', mnemonic: 'organ(器官)→有序组合；oper(工作)+ate→运转操作', collocation: 'organise backstage tours / operate smoothly' },
          { word: 'magazine', pos: 'n.', meaning: '杂志、期刊', mnemonic: '原指“仓库”→装满文章信息的宝库=杂志', collocation: 'books and magazines' },
          { word: 'disappear / row', pos: 'v. / n.', meaning: '消失、灭绝 / 一排、一行（v. 划船）', mnemonic: 'dis(不)+appear(出现)→不出现=消失；row排成一行划船', collocation: 'rows and rows of computers' }
        ]
      },
      {
        title: 'P5 & P7｜高频行为、思维与学术精读词',
        note: '全量精校 P5 与 P7 核心词条，聚焦学术语境高频搭配。',
        items: [
          { word: 'reserve / recognize', pos: 'v. / n.', meaning: '保留、预订（n. 储备） / 承认、意识到、认出', mnemonic: 're(回)+serve(留)→留着=预订；re+cogn(知)→再认出', collocation: 'reserve a seat / recognize at once' },
          { word: 'attack / indicate', pos: 'v. / n.', meaning: '攻击、抨击 / 表明、指出', mnemonic: 'in(向)+dic(说/指)+ate→指向说明=表明', collocation: 'indicate a clear limitation', priority: true },
          { word: 'vertebrate', pos: 'n. / adj.', meaning: '脊椎动物；adj. 有脊椎的（反义 invertebrate）', mnemonic: 'vert(转)+ebrate→能弯曲转动的脊柱=脊椎动物', collocation: 'vertebrates use muscles to move' },
          { word: 'counter / observe', pos: 'v. / n.', meaning: '反驳、抵消（n. 柜台） / 观察、遵守、注意到', mnemonic: 'counter(相反)→反击反驳；ob+serve(看守)→细看=观察', collocation: 'counter an argument / observe movements', priority: true },
          { word: 'weapon / aspect', pos: 'n.', meaning: '武器、手段 / 方面、外观', mnemonic: 'a+spect(看)→看到的面=方面；weapon联想武装防身', collocation: 'in every aspect / best weapon' },
          { word: 'limitation / flexibility / muscle', pos: 'n.', meaning: '局限性、限制 / 灵活性（词根 flex 弯曲）/ 肌肉、体力', mnemonic: 'limit(限)+ation→局限；flex(弯)+ibility→灵活', tip: '注意：limitation 表具体缺陷时为可数名词，须加冠词或用复数', collocation: 'have limitations / show flexibility', priority: true },
          { word: 'reveal / distort / accuse', pos: 'v.', meaning: '揭示、展现 / 曲解、扭曲 / 指控、指责', mnemonic: 're+veal(面纱)→掀面纱=揭示；dis+tort(扭)→扭曲', collocation: 'be accused of distorting the truth', priority: true },
          { word: 'tend / tendency', pos: 'v. / n.', meaning: '往往会、倾向于 / 倾向、习惯', mnemonic: 'tend(伸展/朝向)→总是偏向某方向=倾向于', collocation: 'tend to make assumptions', priority: true },
          { word: 'genuine / concern', pos: 'adj. / n. / v.', meaning: '真诚的、真正的 / 担忧、关心（v. 牵涉）', mnemonic: 'gen(出生)+uine→天生的非假冒=真诚的；con+cern(关切)', collocation: 'genuine concern / emotion' },
          { word: 'ignore / accurate', pos: 'v. / adj.', meaning: '忽视、不理睬 / 准确的、精确的', mnemonic: 'ig(不)+nor(知道)→假装不知=忽视；ac+cur(用心)→精确', collocation: 'get accurate figures / ignore details', priority: true },
          { word: 'emotion / act', pos: 'n. / v.', meaning: '感情、情绪 / 行动、表演（n. 行为）', mnemonic: 'e(向外)+mot(动)→内心涌动出来=情绪', collocation: 'express emotions / act with concentration' },
          { word: 'assumption / entire / client', pos: 'n. / adj. / n.', meaning: '假定、假设 / 全部的、整个的 / 客户、委托人', mnemonic: 'as+sum(拿)→先拿来当真的=假设；en+tire(完整)→全部', collocation: 'challenge assumptions / the entire plan', priority: true },
          { word: 'intense / demand / concentration', pos: 'adj. / v. / n.', meaning: '强烈的、紧张的 / 强烈要求 / 专注、专心', mnemonic: 'in+tense(拉紧)→绷得很紧=强烈；con+centr(中心)→专注', collocation: 'demand intense concentration' },
          { word: 'negative / judgment', pos: 'adj. / n.', meaning: '消极的、负面的 / 判断、判决、看法', mnemonic: 'neg(否认)+ative→否定消极；judge(法官)+ment→判断', collocation: 'make a negative judgment' }
        ]
      },
      {
        title: 'P11–P14｜学术核心词汇与收尾词条',
        note: '涵盖学术四类高频词（研究分析、特征性质、数量趋势、抽象概念）及 P13–P14 核心词。',
        items: [
          { word: 'analyze / data / evidence / conduct / investigate', pos: '学术·研究分析', meaning: '分析 / 数据 / 证据 / 进行（研究、实验）/ 调查', mnemonic: 'e+vid(看)→看得见的证据；in+vest(足迹)→顺迹调查', collocation: 'conduct a survey / analyze data', priority: true },
          { word: 'significant / factor / conclude / implication / source', pos: '学术·研究分析', meaning: '显著的 / 因素 / 得出结论 / 含义、深远影响 / 来源', mnemonic: 'sign(标志)+ificant→有标志性的=显著；im+plic(折叠)→暗含影响', collocation: 'significant factor / profound implication', priority: true },
          { word: 'feature / characteristic / benefit / drawback', pos: '学术·特征性质', meaning: '特征 / 特点 / 好处、有益于 / 缺点', mnemonic: 'bene(好)+fit→好处；draw(拉)+back(后腿)→拉后腿=缺点', collocation: 'benefits outweigh drawbacks', priority: true },
          { word: 'primary / secondary / superior / inferior', pos: '学术·特征性质', meaning: '主要的 / 次要的 / 优于的 / 劣于的', mnemonic: 'prim(第一)→首要；super(上)/infer(下)→优/劣于', tip: '注意：superior / inferior 后固定接介词 to', collocation: 'be superior / inferior to' },
          { word: 'increase / decline / fluctuate / stable', pos: '学术·数量趋势', meaning: '增加 / 下降 / 波动 / 稳定的', mnemonic: 'de(下)+cline(斜)→下斜=下降；fluct(波浪)→波动', collocation: 'fluctuate wildly / remain stable', priority: true },
          { word: 'predict / project / trend / pattern', pos: '学术·数量趋势', meaning: '预测 / 预计 / 趋势 / 模式', mnemonic: 'pre(前)+dict(说)→提前说=预测；pro(前)+ject(投)→预计', collocation: 'upward trend / be projected to' },
          { word: 'aspect / perspective / context / policy / strategy / concept', pos: '学术·抽象概念', meaning: '方面 / 视角 / 背景、语境 / 政策 / 策略 / 概念', mnemonic: 'per(穿透)+spect(看)→透视视角；con+text(文本)→上下文语境', collocation: 'from a broader perspective / in this context', priority: true },
          { word: 'personality / imagination / creative / layer', pos: 'n. / adj. / v.', meaning: '个性魅力 / 想象力 / 有创造力的 / 层（v. 分层放置）', mnemonic: 'person(人)+ality→个性；lay(放)+er→一层一层放=层', collocation: 'a thick layer of dust' },
          { word: 'apparent / assume / assumption / rehearsal / replay', pos: 'adj. / v. / n.', meaning: '显而易见的 / 假设、承担 / 假定 / 排练 / 重放', mnemonic: 'ap+par(出现)→明摆着的=显而易见；re+hear(再听练)→排练', collocation: 'become apparent / assume responsibility' },
          { word: 'efficient / efficiency / benefit / evidence / logic', pos: 'adj. / n.', meaning: '效率高的 / 效率 / 好处 / 证据 / 逻辑', mnemonic: 'ef(出)+fic(做)→做出成效=高效的；logic谐音“逻辑”', collocation: 'work efficiently / flawed logic' },
          { word: 'opponent / invalid', pos: 'n. / adj.', meaning: '对手、竞争者 / 站不住脚的、无效的', mnemonic: 'op(相对)+pon(放)→站在对面的人=对手；in(不)+valid(有效)', collocation: 'opponent’s argument was invalid', priority: true },
          { word: 'expect / expectation', pos: 'v. / n.', meaning: '期待、预期 / 期待、期望（词根 ex- + spect 向外看）', mnemonic: 'ex(向外)+spect(看)→向外张望=期待预期', collocation: 'meet expectations' },
          { word: 'journal / scientific / approach / engage', pos: 'n. / adj. / v.', meaning: '期刊日志 / 科学的 / 方法、接近 / 参加、吸引、雇用', mnemonic: 'journ(日)→日志期刊；ap+proach(近)→接近/方法', collocation: 'scientific journal / engage in' },
          { word: 'drawback / challenge / capture / sensitive', pos: 'n. / v. / adj.', meaning: '缺点 / 挑战、质疑 / 捕获、记录 / 敏感的、体贴的', mnemonic: 'capt(抓)+ure→抓拍捕获；sens(感觉)+itive→敏感的', collocation: 'capture attention / be sensitive to' },
          { word: 'flare / determine / section', pos: 'n. / v.', meaning: '照明弹、爆发 / 确定、决定 / 部分、章节、部门', mnemonic: 'flare联想flame(火焰)→闪光爆发；sect(切)→切分部分', collocation: 'flare up / a section of' },
          { word: 'vital / mental / peel', pos: 'adj. / v. / n.', meaning: '至关重要的 / 心理的、精神的 / 剥皮、果皮', mnemonic: 'vit(生命)+al→关乎生命=至关重要；ment(心智)→心理的', collocation: 'play a vital role in / mental picture', priority: true }
        ]
      }
    ],
    collocationNotes: [
      {
        title: 'P8｜8 大高频学术词根',
        items: [
          ['spect（看）', 'inspect 检查 / perspective 观点 / expect 预期'],
          ['dict（说）', 'dictionary 词典 / contradict 反驳'],
          ['port（运、携带）', 'transport / export / import'],
          ['scrib / script（写）', 'describe / manuscript'],
          ['cred（相信）', 'credible 可信的 / credit 信用'],
          ['bio / geo / hydr', '生物 / 土地地球 / 水']
        ]
      },
      {
        title: 'P9–P11｜六大结构词伙 & 四大话题词伙精粹',
        items: [
          ['动+名 / 形+名', 'raise awareness（提高意识）, conduct a survey（开展调查）, severe drought（严重干旱）'],
          ['动+副 / 副+形', 'study intensively（高强度学习）, environmentally friendly（环保的）, readily available（唾手可得的）'],
          ['教育类核心', 'acquire knowledge（获取知识）, cutting-edge research（前沿研究）, critical thinking（批判性思维）'],
          ['环境类核心', 'combat climate change（应对气候变化）, conserve energy（节约能源）, hazardous waste（有害废物）'],
          ['科技类核心', 'access the internet（接入互联网）, digital divide（数字鸿沟）, invade privacy（侵犯隐私）'],
          ['工作社会核心', 'immense pressure（巨大压力）, work-life balance（工作生活平衡）, boost the economy（提振经济）']
        ]
      }
    ],
    sentences: [
      { num: 'P1-1', group: 'P1 名言', text: 'We cannot command nature except by obeying her.', trans: '要驾驭自然，唯先顺从自然。', note: '介词 by 后接动名词 obeying。' },
      { num: 'P1-2', group: 'P1', text: 'We need to find an alternative solution to this problem.', trans: '我们需要找到解决这个问题的替代方案。', tip: '注意：alternative solution to + 问题，不可省略核心名词 solution' },
      { num: 'P1-3', group: 'P1 真题句', text: 'I had to acknowledge the force of his argument. / There is considerable debate over how we should react if we detect a signal from an alien civilisation.', trans: '我不得不承认他论据的说服力。 / 关于如果我们探测到外星文明信号应如何应对，目前存在相当大的争议。', note: 'over 后接 how 引导的陈述语序宾语从句。' },
      { num: 'P2-1', group: 'P2 真题句', text: 'The two world wars, which interrupted the supply of raw material from Japan, also stifled the European silk industry.', trans: '两次世界大战中断了来自日本的原材料供应，也扼杀了欧洲的丝绸工业。', tip: '注意：国家与民族专有名词 Japan / European 首字母大写' },
      { num: 'P2-2', group: 'P2 真题句', text: 'Migration is a complex issue, and biologists define it differently, depending in part on what sorts of animals they study.', trans: '迁徙是一个复杂的议题，生物学家对它的定义各不相同，这在一定程度上取决于他们研究的是哪类动物。', note: '现在分词 depending on 作伴随状语。' },
      { num: 'P3-1', group: 'P3 真题句', text: 'One way is by organising backstage tours, so people can be shown round the building and learn how a theatre operates.', trans: '一种方法是组织后台参观，这样人们就能在建筑内参观游览，并了解剧院是如何运转的。', tip: '注意：并列连词 so 用逗号连接前句，不宜单独开启新句' },
      { num: 'P3-2', group: 'P3 真题句', text: 'What I’m afraid will happen is that books and magazines will all disappear, and there will just be rows and rows of computers.', trans: '我担心会发生的是，书籍和杂志都将消失，取而代之的只是一排又一排的电脑。', note: 'What 主语从句 + that 表语从句，注意 happen 双写 p。' },
      { num: 'P5-1', group: 'P5 造句', text: 'In one respect, the plan has limitations, but its flexibility is a strength.', trans: '从某一方面来看，这个计划有局限性，但它的灵活性是一大优势。', tip: '注意：可数名词 limitations 用复数或加冠词，避免裸奔' },
      { num: 'P5-2', group: 'P5 造句', text: 'He builds muscle by training every day. / I reserved a seat to observe the meeting, and I recognized him at once.', trans: '他每天通过训练增长肌肉。 / 我预订了一个座位去旁听会议，并且一眼就认出了他。', tip: '注意：叙述过去具体经历，前后谓语统一用一般过去时' },
      { num: 'P5-3', group: 'P5 造句', text: 'He attacked the plan, but his argument was countered, and knowledge was his best weapon. / The results indicate that vertebrates use muscles to move.', trans: '他抨击了这个计划，但他的论点遭到了反驳，知识才是他最好的武器。 / 结果表明，脊椎动物依靠肌肉来移动。' },
      { num: 'P7-1', group: 'P7 造句', text: 'When I’m tired, I tend to make mistakes.', trans: '当我感到疲惫时，往往容易犯错。', tip: '注意：句首与第一人称 I 必须大写；固定搭配 make mistakes / make a mistake' },
      { num: 'P7-2', group: 'P7 段落', text: 'During an intense meeting, the client revealed his genuine emotions and showed concern, but he made a negative judgment about the entire plan. I tend to make assumptions that distort the truth, so I try to observe the facts, get accurate information, and act with concentration instead of ignoring the details. I recognized this tendency in myself, which indicated a limitation in my conversation skills, but in one respect, my flexibility helped me improve.', trans: '在一场紧张的会议中，客户流露出了真实情绪并表达了关切，但他对整个计划作出了负面评价。我往往容易作出歪曲事实的假设，因此我努力观察事实、获取准确信息，并专注行事而不是忽视细节。我意识到了自己的这一倾向，它暴露了我在沟通技巧上的局限，但从某一方面来说，我的灵活性帮助了我不断改进。' },
      { num: 'P10–11', group: '话题金句', text: 'Universities should foster students’ critical thinking skills. / The government must take measures to tackle the environmental crisis. / The widespread use of smartphones has transformed the way we communicate. / Many people are under immense pressure to maintain a work-life balance.', trans: '大学应当培养学生的批判性思维能力。 / 政府必须采取措施应对环境危机。 / 智能手机的广泛使用彻底改变了我们的沟通方式。 / 许多人在维持工作与生活平衡方面面临巨大压力。' },
      { num: 'P13–14', group: '收尾例句', text: 'In the debate, he found the logic of his opponent’s argument was invalid. / I read the paper in a scientific journal. / My skin is sensitive, so I have to be careful with new products. / The police play a vital role in our society. / Do you have a mental picture of what it will look like? / Can you peel the banana for me?', trans: '在辩论中，他发现对手论点的逻辑站不住脚。 / 我在一本科学期刊上读了这篇论文。 / 我的皮肤很敏感，所以使用新产品时必须小心。 / 警察在我们的社会中起着至关重要的作用。 / 你脑海中有它未来样子的画面吗？ / 你能帮我剥一下这根香蕉吗？' }
    ],
    grammar: [
      {
        title: '筑基语法 1（P3 & P6）｜雅思听力语音规则 & 48 国际音标体系',
        ieltsAlert: '雅思听力 Section 1–4 吞音辨音 + a/an 判定底座',
        summary: '听力听不懂往往源于语流中的<strong>连读、失爆与同化</strong>改变了单音形态；同时 48 音素直接决定不定冠词 <code>a / an</code> 的选择。',
        table: {
          headers: ['语音现象', '核心规则', '标准例词'],
          rows: [
            ['连读（Linking）', '辅音 + 元音 / 辅音 + 辅音 / 元音 + 元音', 'look at it / an apple'],
            ['省音 & 失爆', '辅音群中弱化脱落；爆破音 /p,b,t,d,k,g/ 相邻[[*前音只做口型不发声]]', 'friends, mostly, exactly ｜ stopped, good night, what time'],
            ['同化（Assimilation）', '逆向同化（[[?t+y→/tʃ/, d+y→/dʒ/]]）；顺向同化（清/浊复数 -s）；融合同化', 'Don’t you, Can’t you, meet you, this year ｜ cats/books vs. dogs/cars'],
            { cells: ['48 音素结构', '20 元音 + 28 辅音（[[!a / an 判定只听第一个音素，不看拼写字母]]）', '[[*a university]]（/ju:/ 辅音）｜ [[*an hour]]（/aʊ/ 元音）'], alert: true }
          ]
        },
        examWarning: '听力 Section 1 拼写题常因“失爆”听漏词尾 <code>-ed / -s</code>，写答案后务必按句法核查单复数与过去时！'
      },
      {
        title: '筑基语法 2（P4）｜名词复数规则与所有格（’s vs. of）',
        ieltsAlert: '雅思听力拼写失分重灾区：单复数与撇号位置',
        summary: '牢记单复数变化与撇号规范，杜绝雅思听写与写作基础失分。',
        table: {
          headers: ['规则类别', '标准公式与要点', '标准例词'],
          rows: [
            ['复数变化', '以 s, x, ch, sh 结尾 + es ｜ 辅音+y→ies ｜ o 结尾（有生命+es / 无生命+s）｜ f/fe→ves', 'buses, boxes, watches / cities / potatoes, photos / leaves, wives'],
            { cells: ['所有格 ’s / of', '有生命用 ’s；无生命用 of；[[!以 s 结尾的复数名词只加 ’]]；时间/距离/国家可用 ’s', 'the student’s book / [[*the students’ dormitory]]（学生宿舍）/ today’s news / China’s economy'], alert: true }
          ]
        },
        examWarning: '雅思听力填空遇到“学生宿舍 / 教师办公室”时，复数所有格 <code>students’ / teachers’</code> 的撇号在 <code>s</code> 之后，不可写成 <code>student’s</code>。'
      },
      {
        title: '筑基语法 3（P6）｜冠词（a / an / the）与四大类代词',
        ieltsAlert: '雅思写作 GRA 6→7 分最常见扣分点：冠词漏写与指代不清',
        summary: '精准区分冠词的泛指/特指属性，以及不定代词的肯定/否定分工。',
        bullets: [
          '<strong>冠词铁律</strong>：<mark class="ielts-core">a + 辅音音素</mark>（如 <code>a university</code> 一所大学）；<mark class="ielts-core">an + 元音音素</mark>（如 <code>an hour / an honest person</code>）；特指或双方已知用 <code>the</code>；不可数名词/复数泛指用零冠词。',
          '<strong>四大代词</strong>：人称代词（<code>I, me, he, she</code>；物主代词 <code>his, her</code>）、指示代词（<code>this, that, these, those</code>）、关系代词（<code>who, whom, which, that, whose</code>）、不定代词（<mark class="ielts-trap">both/all vs. either/neither</mark>：<code>either</code> 表“两者之一”，<code>neither</code> 表“两者都不”）。'
        ],
        examWarning: '<code>Neither of + 复数名词</code> 作主语时，正式学术写作谓语动词用<mark class="ielts-alert">单数</mark>（如 <em>Neither of the two proposals is viable</em>）。'
      }
    ]
  },

  module2: {
    meaningGuides: [
      { word: 'invalid', core: 'adj. 站不住脚的、无效的（an invalid argument / ticket）', tip: '雅思写作反驳段高频高分词，强力替换 weak / wrong。' },
      { word: 'alien', core: 'adj. 陌生的、外来的 ｜ n. 外来物种、外国人、外星人', tip: '阅读科技与生态文章常考 alien species（外来物种）；动词“疏远”为 alienate。' },
      { word: 'magazine', core: 'n. 杂志、期刊', tip: '听力与阅读常与 journal（学术期刊）、periodical（定期刊物）形成同义替换。' },
      { word: 'vertebrate', core: 'n. 脊椎动物 ｜ adj. 有脊椎的', tip: '剑桥阅读生物类常配反义词 invertebrate（无脊椎动物）考查。' }
    ],
    collocations: [
      { phrase: 'play a vital role in', meaning: '在……中起至关重要的作用', context: '雅思大作文四大话题万能高分骨架' },
      { phrase: 'combat climate change / pose a threat to', meaning: '应对气候变化 / 对……构成威胁', context: '环境类大作文核心动宾词伙' },
      { phrase: 'foster critical thinking skills', meaning: '培养批判性思维能力', context: '教育类大作文 7 分核心表达' },
      { phrase: 'be under immense pressure to', meaning: '面临巨大压力去做……', context: '工作与社会类话题必背搭配' },
      { phrase: 'conduct a survey / reach a conclusion', meaning: '开展调查 / 得出结论', context: '学术研究与报告类地道动宾搭配' },
      { phrase: 'be superior / inferior to', meaning: '优于 / 劣于（固定接介词 to）', context: '写作对比论证高频防错词块' }
    ],
    paraphrases: [
      { source: 'important', target: 'crucial / vital / significant / critical', category: 'P8 核心同替' },
      { source: 'people', target: 'the public / individuals / citizens', category: 'P8 核心同替' },
      { source: 'advantage / disadvantage', target: 'benefit, strength ↔ drawback, weakness', category: 'P8 核心同替' },
      { source: 'think / show', target: 'argue, hold the view that ↔ illustrate, demonstrate', category: 'P8 核心同替' },
      { source: 'many / cheap / famous', target: 'numerous, a host of / affordable / renowned', category: 'P8 核心同替' },
      { source: 'stifle the industry', target: 'hinder / suppress industrial growth', category: '阅读同替' }
    ]
  },

  module3: {
    intro: '将早期筑基档案中的高频话题词伙（<code>foster critical thinking, combat climate change, immense pressure, invalid argument, play a vital role</code>）与主语从句/非限制性定语从句融合，产出 2 句雅思 7.0+ 核心示范句。',
    upgrades: [
      {
        badge: 'Writing Task 2 · 教育与科技（主语从句 + 高级词伙）7.0+ 示范',
        original: 'Universities should foster students’ critical thinking skills. The widespread use of smartphones has transformed the way we communicate.',
        upgraded: 'While the widespread use of smartphones has revolutionized the way individuals access information, what universities must prioritize is fostering students’ critical thinking skills so that they can detect invalid arguments and challenge distorted assumptions.',
        translation: '尽管智能手机的广泛使用彻底改变了人们获取信息的方式，但大学必须优先培养学生的批判性思维能力，以便他们能够识别站不住脚的论点并质疑被扭曲的假设。',
        breakdown: [
          { role: '让步对比状语从句（= 句首“虽然/尽管”背景板）', text: 'While the widespread use of smartphones has revolutionized the way individuals access information,', tone: 'burgundy' },
          { role: 'What 主语从句（= 整句话当主角）+ 动名词表语（= 穿名词外衣的动作）', text: 'what universities must prioritize is fostering students’ critical thinking skills', tone: 'indigo' },
          { role: '目的状语从句（= 交代“为了……”的背景板）', text: 'so that they can detect invalid arguments and challenge distorted assumptions', tone: 'forest' }
        ],
        band7Tip: '将 <code>What... is...</code> 强调句型与 <code>detect, invalid arguments, distorted assumptions, foster critical thinking</code> 无缝串联，词汇密度与句式复杂度双双达标 7.0+。'
      },
      {
        badge: 'Writing Task 2 · 环境政策（非限制性定语从句 + 介词词伙）7.0+ 示范',
        original: 'The government must take measures to tackle the environmental crisis. Renewable energy is important.',
        upgraded: 'To combat climate change without stifling economic growth, governments play a vital role in subsidizing renewable energy, which not only curbs hazardous waste but also lays the groundwork for sustainable development.',
        translation: '为了在不扼杀经济增长的前提下应对气候变化，政府在补贴可再生能源方面起着至关重要的作用，这不仅能遏制有害废物，还能为可持续发展奠定基础。',
        breakdown: [
          { role: '目的不定式（= 交代“为了做什么”）+ 介词动名词', text: 'To combat climate change without stifling economic growth,', tone: 'indigo' },
          { role: '主干（主角 + 核心动作）', text: 'governments play a vital role in subsidizing renewable energy,', tone: 'slate' },
          { role: '非限制性定语从句（= 逗号后顺便补充一句的“画外音滤镜”）', text: 'which not only curbs hazardous waste but also lays the groundwork for sustainable development', tone: 'forest' }
        ],
        band7Tip: '综合运用 <code>stifle</code>、<code>combat climate change / renewable energy / hazardous waste / sustainable development</code> 和 <code>play a vital role in</code>，一句打通环保大作文核心论证。'
      }
    ]
  },

  module4: {
    takeaways: [
      '<strong>词汇与词伙地基</strong>：8 大词根（<code>spect / dict / cred</code> 等）+ 10 组高频同义替换 + 教育/环境/科技/工作四大话题词伙库，是大作文摆脱中式表达的底层弹药库。',
      '<strong>听说读写底层规范</strong>：听力攻克“连读 + 失爆 + 同化”；写作严守“可数名词必带冠词或复数、专有名词与 I 必大写、a/an 看音素而非字母”三大底线。',
      '<strong>学术精读方法论</strong>：面对剑桥长难句，先锁定唯一主干谓语，再剥离 <code>, which ...</code> 非限制性定语从句与 <code>depending on ...</code> 分词状语。'
    ],
    pitfalls: [
      { title: '雷区 1：可数名词裸奔 & 高频词拼写细节', detail: '可数名词单数（如 <code>limitation, mistake, solution</code>）<mark class="ielts-alert">必须配冠词或变复数</mark>；牢记 <code>acquire</code>（含 c）、<code>immense</code>（含 n）、<code>happen</code>（双 p）、<code>expect</code>（含 x）标准拼写。', critical: true },
      { title: '雷区 2：不定代词 either 与 neither 语义分工', detail: '<code>either</code> 表示“两者之一”，<code>neither</code> 表示“两者都不”（作主语时谓语动词通常用单数）。' },
      { title: '雷区 3：不定冠词 a / an 的判定标准', detail: '永远看紧随单词的<mark class="ielts-alert">发音音素而非拼写字母</mark>：如 <code>a university</code>（/ju:/ 辅音音素）、<code>an hour / an honest person</code>（元音音素）。', critical: true }
    ],
    quiz: [
      { q: '填空：When I am under ______ (巨大的) pressure, I tend to make ______ (mistake) and ignore key details.', a: 'immense; mistakes（注意 immense 拼写与 make mistakes 复数）' },
      { q: '选词：______ (Either / Neither) of the two proposals is practical, so we need an alternative ______ (to / solution to) this problem.', a: 'Neither; solution to（两者都不可行用 Neither；针对问题的替代方案用 alternative solution to）' },
      { q: '填空：She holds ______ (a / an) university degree and spent ______ (a / an) hour reviewing the ______ (students’ / student’s) dormitories.', a: 'a; an; students’（university 发辅音 /j/；hour 发元音 /aʊ/；复数所有格只加 ’）' }
    ]
  }
};
