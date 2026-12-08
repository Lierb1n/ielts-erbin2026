/**
 * Comprehensive split metadata, missing Band 7+ examples, extra IPA/collocation translations,
 * and 30-task IELTS Grammar Sentence-Building Bank (covering Topics 01-09, led by Topic 09 Inversion).
 */

export const EXTRA_IPA = {
  'sink': '/sɪŋk/',
  "It's no use doing": '/ɪts nəʊ juːs ˈduːɪŋ/',
  'as if': '/æz ɪf/',
  'as though': '/æz ðəʊ/',
  'foster': '/ˈfɒstə(r)/',
  'consumption': '/kənˈsʌmpʃn/',
  'drive': '/draɪv/',
  'lay': '/leɪ/',
  'gain': '/ɡeɪn/',
  'react': '/riˈækt/',
  'depend': '/dɪˈpend/',
  'raw material': '/ˌrɔː məˈtɪəriəl/',
  'interrupted': '/ˌɪntəˈrʌptɪd/',
  'manage to': '/ˈmænɪdʒ tə/'
};

export const EXTRA_COLLOC_TRANS = {
  'integrate A into B': '将 A 融入 B',
  'combine theory with practice': '将理论与实践结合',
  'a grand vision / grand design': '宏伟愿景 / 宏大设计',
  'spectacular scenery / growth': '壮观风景 / 惊人增长',
  'conclude from the evidence': '从证据中推断出',
  'draw / reach a conclusion': '得出结论',
  'emerge as a dominant force': '作为主导力量浮现',
  'embrace digital innovation': '欣然接受数字创新',
  'intense pressure / competition': '巨大压力 / 激烈竞争',
  'intensity of pollution': '污染强度',
  'dominate the market': '主导市场',
  'dominant market position': '市场主导地位',
  'overcome a major drawback': '克服主要缺点',
  'a fatal weakness': '致命弱点',
  'command authority / respect': '赢得权威 / 令人敬重',
  'obey strict regulations': '遵守严格规定',
  'an alternative approach': '替代方案',
  'a viable solution to': '解决……的可行办法',
  'retire from work early': '提前退休',
  'postpone retirement age': '推迟退休年龄',
  'react promptly to change': '对变化迅速作出反应',
  'interrupt the supply chain': '中断供应链',
  'interrupted sleep / progress': '被打断的睡眠 / 受阻进度',
  'steady supply of clean water': '清洁用水的稳定供应',
  'imported raw materials': '进口原材料',
  'marine biologist': '海洋生物学家',
  'evolutionary biology': '进化生物学',
  'depend heavily on fossil fuels': '严重依赖化石燃料',
  'organise community events': '组织社区活动',
  'operate efficiently': '高效运转',
  'gradually disappear': '逐渐消失',
  'sit in the front row': '坐在前排',
  'reserve resources for emergencies': '为紧急情况储备资源',
  'recognize long-term risks': '认识到长期风险',
  'attack social inequality': '抨击社会不平等',
  'indicate a clear upward trend': '表明清晰的上升趋势',
  'counter misleading claims': '反驳误导性说法',
  'observe strict safety rules': '遵守严格安全规则',
  'an effective weapon against': '应对……的有效武器',
  'every aspect of urban life': '城市生活的方方面面',
  'tend to overlook details': '往往容易忽略细节',
  'a growing tendency to': '日益增长的……趋势',
  'show genuine concern': '表现出真诚的关心',
  'raise public concern over': '引发公众对……的担忧',
  'ignore warning signs': '忽视警告信号',
  'accurate weather forecasts': '准确的天气预报',
  'regulate negative emotions': '调节负面情绪',
  'act responsibly': '负责任地行动',
  'negative long-term impact': '负面的长期影响',
  'cloud one’s judgment': '蒙蔽某人的判断',
  'a formidable opponent': '强大的对手',
  'render an argument invalid': '使论点站不住脚',
  'expect rapid improvement': '期待快速改善',
  'exceed initial expectations': '超出最初预期',
  'coal mining industry': '煤炭开采业',
  'abandon an old mine': '废弃一座旧矿井',
  'drive sustainable innovation': '驱动可持续创新',
  'gain valuable experience': '获得宝贵经验',
  'lay a solid foundation': '奠定坚实基础',
  'cause severe damage to': '对……造成严重破坏',
  'pose a serious risk to': '对……构成严重风险',
  'sink below the horizon': '沉入地平线以下',
  'act as if nothing happened': '表现得好像什么都没发生',
  'even though / as though': '仿佛、好像',
  'foster trust / innovation': '培养信任 / 促进创新',
  'reduce fuel consumption': '减少燃料消耗'
};

export const PAIR_SPLIT_DATA = {
  integrate: {
    pos: 'v.',
    meaning: '整合，融入，使成一体',
    related: '同义对比：combine (结合)；搭配：integrate A into B',
    mnemonic: 'integr(完整)+ate→合为一体=整合融入',
    collocation: 'integrate A into B',
    collocationTrans: '将 A 融入 B',
    example: 'Modern universities integrate digital tools into seminars to encourage active participation.',
    exampleTrans: '现代大学将数字工具融入研讨课，以鼓励学生积极参与。'
  },
  combine: {
    pos: 'v.',
    meaning: '结合，联合，同时兼做',
    related: '同义对比：integrate (融入)；搭配：combine A with B',
    mnemonic: 'com(共同)+bi(二)+ne→把两个合二为一=结合',
    collocation: 'combine theory with practice',
    collocationTrans: '将理论与实践结合',
    example: 'Effective degree programs combine academic theory with hands-on workplace experience.',
    exampleTrans: '高效的学位项目会将学术理论与一线职场实践结合起来。'
  },
  grand: {
    pos: 'adj.',
    meaning: '宏伟的，盛大的，宏大的',
    related: '近义：spectacular (壮观的)；形近区分：grant (授予)',
    mnemonic: 'gr+and(大)→宏大壮丽的（区分 grant 授予）',
    collocation: 'a grand vision / grand design',
    collocationTrans: '宏伟愿景 / 宏大设计',
    example: 'Without realistic funding, even a grand urban renewal vision may stall midway.',
    exampleTrans: '若缺乏切实的资金支持，再宏伟的城市更新愿景也可能半途而废。'
  },
  spectacular: {
    pos: 'adj. / n.',
    meaning: '壮观的，令人惊叹的；n. 壮观场面',
    related: '近义对比：grand (宏伟的)；同根：spectator (观众)',
    mnemonic: 'spect(看)+acular→一看就震撼=壮观的',
    collocation: 'spectacular scenery / growth',
    collocationTrans: '壮观风景 / 惊人增长',
    example: 'Coastal wind farms have achieved spectacular growth in clean power output since 2015.',
    exampleTrans: '自 2015 年以来，海上风电场在清洁电力输出方面取得了惊人增长。'
  },
  conclude: {
    pos: 'v.',
    meaning: '得出结论，推断出，结束',
    related: '名词：conclusion；形近区分：conviction (坚定信念)',
    mnemonic: 'con(共)+clud(关)→合上讨论定音=得出结论',
    collocation: 'conclude from the evidence',
    collocationTrans: '从证据中推断出',
    example: 'Analysts concluded from the survey evidence that commuters prioritized reliability over price.',
    exampleTrans: '分析人士从调查证据中得出结论：通勤者更看重准点率而非票价。'
  },
  conclusion: {
    pos: 'n.',
    meaning: '结论，推论，结尾',
    related: '动词：conclude；形近区分：conviction (信念)',
    mnemonic: 'con(共)+clus(关)+ion→收拢收尾=结论',
    collocation: 'draw / reach a conclusion',
    collocationTrans: '得出结论',
    example: 'Only after comparing data from all five cities did the team reach a firm conclusion.',
    exampleTrans: '直到对比完五个城市的数据后，团队才得出确凿的结论。'
  },
  emerge: {
    pos: 'v.',
    meaning: '出现，浮现，显露',
    related: '形近对比：embrace (欣然接受/拥抱)；名词：emergence',
    mnemonic: 'e(出)+merge(沉没)→从水下冒出来=浮现',
    collocation: 'emerge as a dominant force',
    collocationTrans: '作为主导力量浮现',
    example: 'Solar microgrids have emerged as a reliable power option for remote rural villages.',
    exampleTrans: '太阳能微电网已作为偏远乡村可靠的供电选择脱颖而出。'
  },
  embrace: {
    pos: 'v. / n.',
    meaning: '欣然接受，拥抱，信奉；n. 拥抱',
    related: '形近对比：emerge (浮现出现)',
    mnemonic: 'em(进入)+brace(两臂)→张开双臂揽入怀=拥抱/欣然接受',
    collocation: 'embrace digital innovation',
    collocationTrans: '欣然接受数字创新',
    example: 'Traditional libraries must embrace digital archiving if they wish to remain relevant.',
    exampleTrans: '传统图书馆若想保持时代价值，就必须欣然接纳数字化归档。'
  },
  intense: {
    pos: 'adj.',
    meaning: '强烈的，剧烈的，紧张的',
    related: '名词：intensity (强度)；对比：extend (延长)',
    mnemonic: 'in(向内)+tense(拉紧)→弦绷到极致=强烈的',
    collocation: 'intense pressure / competition',
    collocationTrans: '巨大压力 / 激烈竞争',
    example: 'Under intense academic pressure, adolescents often sacrifice sleep to finish homework.',
    exampleTrans: '在巨大的学业压力下，青少年常常牺牲睡眠来完成作业。'
  },
  intensity: {
    pos: 'n.',
    meaning: '强度，强烈程度，剧烈',
    related: '形容词：intense (强烈的)；派生：intensify (加剧)',
    mnemonic: 'intense+ity(名词后缀)→紧张强烈的程度=强度',
    collocation: 'intensity of pollution',
    collocationTrans: '污染强度',
    example: 'The intensity of coastal storms has risen noticeably as ocean temperatures climb.',
    exampleTrans: '随着海洋温度攀升，沿海风暴的强度已明显上升。'
  },
  dominate: {
    pos: 'v.',
    meaning: '支配，主导，占首要地位',
    related: '形容词：dominant (占支配地位的)',
    mnemonic: 'dom(家主)+inate(动词)→当家做主=主导支配',
    collocation: 'dominate the market',
    collocationTrans: '主导市场',
    example: 'A handful of global platforms currently dominate the digital advertising market.',
    exampleTrans: '少数几个全球平台目前主导着数字广告市场。'
  },
  dominant: {
    pos: 'adj.',
    meaning: '占支配地位的，首要的，显性的',
    related: '动词：dominate (主导支配)',
    mnemonic: 'dom(家主)+inant(形容词)→占主导地位的',
    collocation: 'dominant market position',
    collocationTrans: '市场主导地位',
    example: 'Fossil fuels held a dominant share of global electricity generation until recently.',
    exampleTrans: '直到最近，化石燃料在全球发电结构中仍占据主导份额。'
  },
  drawback: {
    pos: 'n.',
    meaning: '缺点，弊端，不利条件',
    related: '近义对比：weakness (弱点) / limitation (局限)',
    mnemonic: 'draw(拉)+back(后腿)→拖后腿之处=缺点',
    collocation: 'overcome a major drawback',
    collocationTrans: '克服主要缺点',
    example: 'High installation cost remains the main drawback of residential solar battery systems.',
    exampleTrans: '高昂的安装成本依然是家用太阳能电池系统的主要弊端。'
  },
  weakness: {
    pos: 'n.',
    meaning: '弱点，虚弱，不足之处',
    related: '近义对比：drawback (弊端)；反义：strength (优势)',
    mnemonic: 'weak(虚弱)+ness(名词)→薄弱之处=弱点',
    collocation: 'a fatal weakness',
    collocationTrans: '致命弱点',
    example: 'Over-reliance on a single export crop exposes the local economy to fatal weakness.',
    exampleTrans: '过度依赖单一出口作物会让地方经济暴露出致命弱点。'
  },
  command: {
    pos: 'v. / n.',
    meaning: 'v. 命令，指挥，赢得；n. 命令，掌握',
    related: '对应：obey (遵守服从)；搭配：have a good command of',
    mnemonic: 'com+mand(手)→交到手里指挥=命令/掌握',
    collocation: 'command authority / respect',
    collocationTrans: '赢得权威 / 令人敬重',
    example: 'Graduates who have a strong command of data analysis stand out in competitive job markets.',
    exampleTrans: '熟练掌握数据分析的毕业生在竞争激烈的就业市场中脱颖而出。'
  },
  obey: {
    pos: 'v.',
    meaning: '遵守，服从，听从',
    related: '对应：command (命令)；近义：comply with',
    mnemonic: '谐音“欧贝”→乖乖点头说“好贝”=服从遵守',
    collocation: 'obey strict regulations',
    collocationTrans: '遵守严格规定',
    example: 'All industrial plants must obey strict waste-disposal laws or face heavy fines.',
    exampleTrans: '所有工业厂房都必须遵守严格的废物处置法规，否则将面临重罚。'
  },
  alternative: {
    pos: 'n. / adj.',
    meaning: 'n. 替代方案，选择；adj. 备选的，替代的',
    related: '常见搭配：solution (解决办法)；注意：alternative to',
    mnemonic: 'alter(改变)+native→换一个备用方案=替代方案',
    collocation: 'an alternative approach',
    collocationTrans: '替代方案',
    example: 'High-speed rail offers a low-carbon alternative to short-haul domestic flights.',
    exampleTrans: '高铁为短途国内航班提供了一种低碳替代方案。'
  },
  solution: {
    pos: 'n.',
    meaning: '解决办法，解答；溶液',
    related: '搭配：solution to the problem；对比：alternative',
    mnemonic: 'solu(解开)+tion→把难题解开=解决办法',
    collocation: 'a viable solution to',
    collocationTrans: '解决……的可行办法',
    example: 'Expanding affordable childcare is a practical solution to declining workforce participation.',
    exampleTrans: '扩大普惠托育服务是解决劳动力参与率下降的切实方案。'
  },
  retire: {
    pos: 'v.',
    meaning: '退休，退隐，退出',
    related: '名词：retirement (退休生活)',
    mnemonic: 're(回)+tire(累)→干累了退回家=退休',
    collocation: 'retire from work early',
    collocationTrans: '提前退休',
    example: 'Many skilled engineers choose to retire later when flexible part-time roles are offered.',
    exampleTrans: '当企业提供灵活的兼职岗位时，许多资深工程师会选择延迟退休。'
  },
  retirement: {
    pos: 'n.',
    meaning: '退休，退休期，退休生活',
    related: '动词：retire (退休)',
    mnemonic: 'retire+ment(名词)→退休状态=退休生活',
    collocation: 'postpone retirement age',
    collocationTrans: '推迟退休年龄',
    example: 'Rising life expectancy has prompted several nations to raise the statutory retirement age.',
    exampleTrans: '预期寿命的延长已促使多个国家提高法定退休年龄。'
  },
  react: {
    pos: 'v.',
    meaning: '作出反应，起化学反应，过敏',
    related: '配对词：detect (检测查明)；名词：reaction',
    mnemonic: 're(回)+act(行动)→回敬一个动作=作出反应',
    collocation: 'react promptly to change',
    collocationTrans: '对变化迅速作出反应',
    example: 'Small agile firms can react promptly to shifting consumer preferences.',
    exampleTrans: '灵活的小型企业能够对不断变化的消费者偏好迅速作出反应。'
  },
  interrupt: {
    pos: 'v.',
    meaning: '打断，使中断，阻断',
    related: '形容词：interrupted (中断的)；名词：interruption',
    mnemonic: 'inter(在中间)+rupt(断)→从中间弄断=打断中断',
    collocation: 'interrupt the supply chain',
    collocationTrans: '中断供应链',
    example: 'Severe winter storms frequently interrupt regional power transmission and rail schedules.',
    exampleTrans: '严冬暴雪经常中断区域电力输送和铁路运行时刻表。'
  },
  interrupted: {
    pos: 'adj.',
    meaning: '中断的，断断续续的，受阻的',
    related: '动词：interrupt (打断)；反义：continuous',
    mnemonic: 'interrupt+ed→被弄断了的=中断的',
    collocation: 'interrupted sleep / progress',
    collocationTrans: '被打断的睡眠 / 受阻进度',
    example: 'Chronic street noise leads to interrupted sleep and lower daytime concentration.',
    exampleTrans: '长期的街道噪音会导致睡眠中断以及白天注意力下降。'
  },
  supply: {
    pos: 'n. / v.',
    meaning: 'n. 供应，补给品；v. 供应，提供',
    related: '搭配：raw material (原材料)；反义：demand (需求)',
    mnemonic: 'sup(下)+ply(满)→源源不断补满=供应',
    collocation: 'steady supply of clean water',
    collocationTrans: '清洁用水的稳定供应',
    example: 'Droughts threaten the steady supply of fresh water across arid agricultural basins.',
    exampleTrans: '干旱威胁着干旱农业流域的稳定淡水供应。'
  },
  'raw material': {
    pos: 'n. phr.',
    meaning: '原材料，原料',
    related: '关联：supply (供应) / industry (工业)',
    mnemonic: 'raw(未加工的)+material(材料)→生料=原材料',
    collocation: 'imported raw materials',
    collocationTrans: '进口原材料',
    example: 'Recycling electronic waste helps manufacturers recover scarce raw materials locally.',
    exampleTrans: '回收电子垃圾有助于制造商在本地回收稀缺原材料。'
  },
  biologist: {
    pos: 'n.',
    meaning: '生物学家',
    related: '学科名词：biology (生物学)',
    mnemonic: 'bio(生命)+log(学科)+ist(人)→研究生命的人=生物学家',
    collocation: 'marine biologist',
    collocationTrans: '海洋生物学家',
    example: 'Marine biologists monitor coral reefs closely to measure warming impacts.',
    exampleTrans: '海洋生物学家密切监测珊瑚礁，以评估海水变暖的影响。'
  },
  biology: {
    pos: 'n.',
    meaning: '生物学，生态特征',
    related: '人物名词：biologist (生物学家)',
    mnemonic: 'bio(生命)+logy(学说)→生命学科=生物学',
    collocation: 'evolutionary biology',
    collocationTrans: '进化生物学',
    example: 'Advances in molecular biology have accelerated targeted vaccine development.',
    exampleTrans: '分子生物学的进步加速了靶向疫苗的研发。'
  },
  depend: {
    pos: 'v.',
    meaning: '取决于，依赖，依靠',
    related: '词组记忆：define (下定义)；搭配：depend on',
    mnemonic: 'de(下)+pend(挂)→挂在别人身上=依赖/取决于',
    collocation: 'depend heavily on fossil fuels',
    collocationTrans: '严重依赖化石燃料',
    example: 'Whether urban transit succeeds depends heavily on affordability and frequency.',
    exampleTrans: '城市公共交通能否成功，很大程度上取决于票价可负担性与发车频次。'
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
  operate: {
    pos: 'v.',
    meaning: '操作，运转，管理经营，动手术',
    related: '配对词：organise (组织)；名词：operation',
    mnemonic: 'oper(工作)+ate→让机器或机构工作=操作/运转',
    collocation: 'operate efficiently',
    collocationTrans: '高效运转',
    example: 'Automated metro lines can operate reliably around the clock with minimal delays.',
    exampleTrans: '自动化地铁线路能够全天候可靠运转且极少延误。'
  },
  disappear: {
    pos: 'v.',
    meaning: '消失，消散，灭绝',
    related: '配对词：row (一排/划船)；反义：emerge / appear',
    mnemonic: 'dis(不)+appear(出现)→不再出现=消失灭绝',
    collocation: 'gradually disappear',
    collocationTrans: '逐渐消失',
    example: 'Without habitat corridors, several native bird species may disappear within decades.',
    exampleTrans: '若缺乏栖息地廊道，多种本土鸟类可能会在几十年内消失。'
  },
  row: {
    pos: 'n. / v.',
    meaning: 'n. 一排，一行；争吵；v. 划船',
    related: '配对词：disappear (消失)',
    mnemonic: '坐成一排(row)齐心划船(row)',
    collocation: 'sit in the front row',
    collocationTrans: '坐在前排',
    example: 'Rows of newly planted shade trees now cool the once barren pedestrian avenue.',
    exampleTrans: '成排新栽的遮荫树如今为曾经光秃的人行大道带来了凉爽。'
  },
  reserve: {
    pos: 'v. / n.',
    meaning: 'v. 保留，预订；n. 储备，自然保护区',
    related: '配对词：recognize (认出承认)；注意：nature reserve',
    mnemonic: 're(再)+serve(保持)→留下来存好=保留/预订/保护区',
    collocation: 'reserve resources for emergencies',
    collocationTrans: '为紧急情况储备资源',
    example: 'Coastal authorities reserve sensitive wetlands strictly for wildlife conservation.',
    exampleTrans: '沿海管理部门将脆弱湿地专门划定保留，用于野生动物保护。'
  },
  recognize: {
    pos: 'v.',
    meaning: '承认，意识到，认出（英式亦作 recognise）',
    related: '配对词：reserve (保留)；近义：acknowledge',
    mnemonic: 're(再)+cogn(知道)+ize→再次认出=认出/承认',
    collocation: 'recognize long-term risks',
    collocationTrans: '认识到长期风险',
    example: 'Employers increasingly recognize that flexible hours improve long-term retention.',
    exampleTrans: '雇主越来越认识到弹性工时能够提高员工的长期留任率。'
  },
  attack: {
    pos: 'v. / n.',
    meaning: '攻击，抨击，侵害',
    related: '配对词：indicate (表明指出)',
    mnemonic: 'at(向)+tack(钉/刺)→冲上去刺击=攻击抨击',
    collocation: 'attack social inequality',
    collocationTrans: '抨击社会不平等',
    example: 'Critics attacked the subsidy cut as harmful to lower-income commuters.',
    exampleTrans: '批评者抨击削减补贴之举损害了低收入通勤者的利益。'
  },
  indicate: {
    pos: 'v.',
    meaning: '表明，指出，暗示，显示',
    related: '配对词：attack (攻击)；小作文同替：reveal / show',
    mnemonic: 'in(向内)+dic(说/指)+ate→指出来看=表明指出',
    collocation: 'indicate a clear upward trend',
    collocationTrans: '表明清晰的上升趋势',
    example: 'Survey findings indicate a clear shift toward plant-based diets among young adults.',
    exampleTrans: '调查结果显示，年轻成年人明显转向植物性饮食。'
  },
  counter: {
    pos: 'v. / n. / adv.',
    meaning: 'v. 反驳，抵消；n. 柜台；adv. 相反地',
    related: '配对词：observe (观察遵守)',
    mnemonic: 'counter(对着干)→柜台对面怼回去=反驳/抵消',
    collocation: 'counter misleading claims',
    collocationTrans: '反驳误导性说法',
    example: 'Public health campaigns must counter misleading claims with transparent clinical data.',
    exampleTrans: '公共卫生宣传必须用透明的临床数据来反驳误导性说法。'
  },
  observe: {
    pos: 'v.',
    meaning: '观察，注意到；遵守（法规）',
    related: '配对词：counter (反驳)；近义：obey (遵守)',
    mnemonic: 'ob(对着)+serve(看守)→盯着看/守规矩=观察/遵守',
    collocation: 'observe strict safety rules',
    collocationTrans: '遵守严格安全规则',
    example: 'Researchers observed a marked drop in noise complaints after night flights were curbed.',
    exampleTrans: '在夜间航班受到限制后，研究人员观察到噪音投诉量显著下降。'
  },
  weapon: {
    pos: 'n.',
    meaning: '武器，兵器，有效手段',
    related: '配对词：aspect (方面)',
    mnemonic: 'we+apon→保卫自己的兵器=武器/手段',
    collocation: 'an effective weapon against',
    collocationTrans: '应对……的有效武器',
    example: 'Preventive education remains the most cost-effective weapon against youth debt.',
    exampleTrans: '预防性教育依然是应对年轻人债务问题最具性价比的手段。'
  },
  tend: {
    pos: 'v.',
    meaning: '往往会，倾向于；照料',
    related: '名词：tendency (倾向趋势)；搭配：tend to do',
    mnemonic: 'tend(伸向)→心朝那边伸=倾向于',
    collocation: 'tend to overlook details',
    collocationTrans: '往往容易忽略细节',
    example: 'Short news clips tend to oversimplify complex economic debates.',
    exampleTrans: '简短的新闻片段往往会过度简化复杂的经济争论。'
  },
  tendency: {
    pos: 'n.',
    meaning: '倾向，趋势，癖好',
    related: '动词：tend (倾向于)；近义：trend / inclination',
    mnemonic: 'tend(倾向)+ency(名词)→倾向性=趋势',
    collocation: 'a growing tendency to',
    collocationTrans: '日益增长的……趋势',
    example: 'There is a growing tendency among urban graduates to prioritize work-life balance.',
    exampleTrans: '城市毕业生越来越倾向于优先考虑工作与生活的平衡。'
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
  },
  concern: {
    pos: 'n. / v.',
    meaning: 'n. 担忧，关心；要事；v. 牵涉，令担忧',
    related: '配对词：genuine (真诚的)；搭配：be concerned about',
    mnemonic: 'con(全)+cern(筛选/挂念)→全放在心上牵挂=担忧关心',
    collocation: 'raise public concern over',
    collocationTrans: '引发公众对……的担忧',
    example: 'Rising microplastic levels have raised serious public concern over marine food safety.',
    exampleTrans: '微塑料含量的上升引发了公众对海洋食品安全的严重担忧。'
  },
  ignore: {
    pos: 'v.',
    meaning: '忽视，不理睬，对……置之不理',
    related: '配对词：accurate (准确的)；近义：overlook / neglect',
    mnemonic: 'i(不)+gnore(知道)→假装不知道=忽视不理',
    collocation: 'ignore warning signs',
    collocationTrans: '忽视警告信号',
    example: 'Policymakers cannot afford to ignore early warning signs of groundwater depletion.',
    exampleTrans: '决策者绝不能忽视地下水枯竭的早期预警信号。'
  },
  accurate: {
    pos: 'adj.',
    meaning: '准确的，精确的，无误的',
    related: '配对词：ignore (忽视)；名词：accuracy (准确度)',
    mnemonic: 'ac(一再)+cur(用心)+ate→反复用心核对=准确的',
    collocation: 'accurate weather forecasts',
    collocationTrans: '准确的天气预报',
    example: 'Accurate census data enables planners to allocate school funding where demand grows.',
    exampleTrans: '准确的人口普查数据使规划者能够将学校经费分配到需求增长的地区。'
  },
  emotion: {
    pos: 'n.',
    meaning: '感情，情绪，情感',
    related: '配对词：act (行动)；形容词：emotional',
    mnemonic: 'e(出)+mot(动)+ion→内心翻动出来的感觉=情绪',
    collocation: 'regulate negative emotions',
    collocationTrans: '调节负面情绪',
    example: 'Chronic stress can impair how young people regulate intense emotions.',
    exampleTrans: '长期压力会削弱年轻人调节强烈情绪的能力。'
  },
  act: {
    pos: 'v. / n.',
    meaning: 'v. 行动，扮演，起作用；n. 行为，法案',
    related: '配对词：emotion (情绪)；派生：action / active',
    mnemonic: 'act(做/动)→付诸行动',
    collocation: 'act responsibly',
    collocationTrans: '负责任地行动',
    example: 'Local councils must act decisively before seasonal flooding damages coastal roads.',
    exampleTrans: '地方议会必须在季节性洪水损毁沿海道路之前果断采取行动。'
  },
  negative: {
    pos: 'adj. / n.',
    meaning: 'adj. 消极的，负面的，否定的；n. 否定',
    related: '配对词：judgment (判断)；反义：positive',
    mnemonic: 'neg(否定)+ative→带否定色彩的=消极的/负面的',
    collocation: 'negative long-term impact',
    collocationTrans: '负面的长期影响',
    example: 'Excessive screen time before bedtime exerts a negative impact on adolescent sleep.',
    exampleTrans: '睡前过度使用电子屏幕会对青少年睡眠产生负面影响。'
  },
  judgment: {
    pos: 'n.',
    meaning: '判断，判断力，判决，看法',
    related: '英式亦可拼作 judgement；配对词：negative',
    mnemonic: 'judg(判断)+ment→做出的裁决判断',
    collocation: 'cloud one’s judgment',
    collocationTrans: '蒙蔽某人的判断',
    example: 'Emotional bias can easily cloud one’s judgment when evaluating unfamiliar evidence.',
    exampleTrans: '在评估不熟悉的证据时，情绪偏见很容易蒙蔽人的判断力。'
  },
  opponent: {
    pos: 'n.',
    meaning: '对手，竞争者，反对者',
    related: '配对词：invalid (无效的)；反义：advocate / supporter',
    mnemonic: 'op(反)+pon(放)+ent(人)→站在对面的人=对手/反对者',
    collocation: 'a formidable opponent',
    collocationTrans: '强大的对手',
    example: 'Opponents of congestion pricing argue that tolls burden lower-income commuters.',
    exampleTrans: '拥堵费的反对者认为收费会给低收入通勤者带来负担。'
  },
  invalid: {
    pos: 'adj.',
    meaning: '无效的，站不住脚的，作废的',
    related: '配对词：opponent (对手)；反义：valid (有效的)',
    mnemonic: 'in(不)+valid(有效)→无效的/站不住脚的',
    collocation: 'render an argument invalid',
    collocationTrans: '使论点站不住脚',
    example: 'Biased sampling can render an entire statistical conclusion scientifically invalid.',
    exampleTrans: '有偏差的抽样会让整个统计结论在科学上站不住脚。'
  },
  expect: {
    pos: 'v.',
    meaning: '期待，预期，预料',
    related: '名词：expectation (期望)；词根 spect(看)',
    mnemonic: 'ex(向外)+pect(看)→探头往外盼=期待预期',
    collocation: 'expect rapid improvement',
    collocationTrans: '期待快速改善',
    example: 'Economists expect renewable energy investment to outpace coal spending within a decade.',
    exampleTrans: '经济学家预期可再生能源投资将在十年内超过煤炭支出。'
  },
  expectation: {
    pos: 'n.',
    meaning: '期待，期望，预期',
    related: '动词：expect (预期)；搭配：exceed expectations',
    mnemonic: 'expect+ation(名词)→期待/预期',
    collocation: 'exceed initial expectations',
    collocationTrans: '超出最初预期',
    example: 'Public transit ridership exceeded initial expectations after contactless payment launched.',
    exampleTrans: '非接触式支付推出后，公共交通客流量超出了最初预期。'
  },
  mining: {
    pos: 'n.',
    meaning: '采矿，采矿业',
    related: '同根：mine (矿山/开采)',
    mnemonic: 'mine(挖矿)+ing→采矿业',
    collocation: 'coal mining industry',
    collocationTrans: '煤炭开采业',
    example: 'Unregulated open-pit mining often contaminates nearby groundwater reserves.',
    exampleTrans: '缺乏监管的露天采矿经常污染周边的地下水储备。'
  },
  mine: {
    pos: 'n. / v.',
    meaning: 'n. 矿山，矿井；v. 开采',
    related: '同根：mining (采矿业)',
    mnemonic: '从地下挖出属于我的(mine)矿藏=矿山/开采',
    collocation: 'abandon an old mine',
    collocationTrans: '废弃一座旧矿井',
    example: 'Reclaiming an exhausted mine into wetlands can restore local biodiversity.',
    exampleTrans: '将枯竭矿井复垦为湿地能够恢复当地生物多样性。'
  },
  drive: {
    pos: 'v. / n.',
    meaning: 'v. 驱动，促使；驾驶；n. 干劲',
    related: '不规则三态：drive — drove — driven',
    mnemonic: '像开车一样推进=驱动/促使',
    collocation: 'drive sustainable innovation',
    collocationTrans: '驱动可持续创新',
    example: 'Stricter carbon pricing can drive clean innovation across heavy industries.',
    exampleTrans: '更严格的碳定价能够驱动重工业领域的清洁技术创新。'
  },
  gain: {
    pos: 'v. / n.',
    meaning: 'v. 获得，赢得，增长；n. 收益，增长',
    related: '同根：regain (重新获得)；反义：lose',
    mnemonic: '谐音“给恩”→得到收获=获得/增长',
    collocation: 'gain valuable experience',
    collocationTrans: '获得宝贵经验',
    example: 'Apprenticeships allow young trainees to gain practical skills while earning wages.',
    exampleTrans: '学徒制让年轻受训者在领取薪资的同时获得实用技能。'
  },
  lay: {
    pos: 'v.',
    meaning: '放置，铺设，奠定（基础）',
    related: '不规则三态：lay — laid — laid（及物动词，区别 lie 躺）',
    mnemonic: 'lay-laid-laid 铺平放稳=放置/奠定',
    collocation: 'lay a solid foundation',
    collocationTrans: '奠定坚实基础',
    example: 'Early literacy programs lay a solid foundation for lifelong learning.',
    exampleTrans: '早期读写培养项目为终身学习奠定了坚实基础。'
  },
  damage: {
    pos: 'n. / v.',
    meaning: 'n. 破坏，损害（不可数）；v. 损坏',
    related: '⚠️ 作“损害”时不可数，禁加 a/s；配对词：risk',
    mnemonic: 'dam(大坝)+age→大坝垮塌=造成损害',
    collocation: 'cause severe damage to',
    collocationTrans: '对……造成严重破坏',
    example: 'Oil spills cause lasting damage to coastal ecosystems and fisheries.',
    exampleTrans: '石油泄漏会对沿海生态系统和渔业造成持久损害。'
  },
  risk: {
    pos: 'n. / v.',
    meaning: 'n. 风险，危险；v. 冒……的风险',
    related: '配对词：damage (破坏)；搭配：at risk of',
    mnemonic: '谐音“瑞死磕”→死磕冒险=风险',
    collocation: 'pose a serious risk to',
    collocationTrans: '对……构成严重风险',
    example: 'Delaying flood upgrades poses a serious risk to low-lying neighborhoods.',
    exampleTrans: '推迟防洪设施升级会对低洼社区构成严重风险。'
  },
  sink: {
    pos: 'v. / n.',
    meaning: 'v. 下沉，沉没，下降；n. 水槽',
    related: '不规则三态：sink — sank — sunk',
    mnemonic: 'i-a-u 规律：sink-sank-sunk（似 drink）',
    collocation: 'sink below the horizon',
    collocationTrans: '沉入地平线以下',
    example: 'Without financial oversight, municipal debt can sink deep into crisis.',
    exampleTrans: '若缺乏财政监管，市政债务可能会深陷危机。'
  },
  'as if': {
    pos: 'conj. phr.',
    meaning: '好像，仿佛（常接虚拟语气）',
    related: '近义替换：as though；语法：接 did / were / had done',
    mnemonic: 'as(如同)+if(如果)→如同那般=好像',
    collocation: 'act as if nothing happened',
    collocationTrans: '表现得好像什么都没发生',
    example: 'Some firms behave as if natural resources were infinite and cost-free.',
    exampleTrans: '一些企业的行为举止仿佛自然资源是取之不尽、零成本的一样。'
  },
  'as though': {
    pos: 'conj. phr.',
    meaning: '仿佛，似乎，好像',
    related: '近义替换：as if；语法：后常接虚拟语气',
    mnemonic: 'as(如同)+though(虽然/假如)→仿佛/似乎',
    collocation: 'even though / as though',
    collocationTrans: '仿佛、好像',
    example: 'She explained the intricate mechanism as though she had designed it herself.',
    exampleTrans: '她讲解那套精密机械装置时，仿佛是她自己亲自设计的一样。'
  },
  foster: {
    pos: 'v. / adj.',
    meaning: 'v. 促进，培养，培育；adj. 收养的',
    related: '近义：cultivate / promote / nurture',
    mnemonic: '联想 food(食物)→喂养照料=培育促进',
    collocation: 'foster trust / innovation',
    collocationTrans: '培养信任 / 促进创新',
    example: 'Open dialogue in classrooms helps foster mutual trust and creative thinking.',
    exampleTrans: '课堂上的开放对话有助于培养互信与创造性思维。'
  },
  consumption: {
    pos: 'n.',
    meaning: '消耗量，消费',
    related: '动词：consume；人物：consumer (消费者)',
    mnemonic: 'con+sum(拿走)+ption→全用光=消耗消费',
    collocation: 'reduce fuel consumption',
    collocationTrans: '减少燃料消耗',
    example: 'Expanding electric rail networks can substantially cut urban fuel consumption.',
    exampleTrans: '扩建电气化铁路网络能够大幅削减城市燃料消耗。'
  }
};

export const EXTRA_EXAMPLES = {
  'argue': { en: 'Many sociologists argue that affordable housing strengthens social stability.', zh: '许多社会学家主张，经济适用房能够增强社会稳定性。' },
  'distinguish': { en: 'Media literacy helps young readers distinguish verified facts from biased rumors.', zh: '媒介素养有助于年轻读者区分核实过的事实与有偏见的谣言。' },
  'announce': { en: 'The ministry announced a five-year subsidy plan for rural solar microgrids.', zh: '该部委宣布了一项针对农村太阳能微电网的五年补贴计划。' },
  'acquisition': { en: 'Early exposure to diverse texts accelerates second-language vocabulary acquisition.', zh: '早期接触多元文本能够加速第二语言的词汇习得。' },
  'venture': { en: 'Few traditional banks were willing to venture into green startups twenty years ago.', zh: '二十年前，极少有传统银行愿意冒险投资绿色初创企业。' },
  'stake': { en: 'Local residents have a direct stake in keeping nearby rivers clean and accessible.', zh: '当地居民在保持附近河流洁净且可达方面有着直接的利害关系。' },
  'deploy': { en: 'Hospitals can deploy remote triage software to ease emergency-room congestion.', zh: '医院可以部署远程分诊软件以缓解急诊室拥堵。' },
  'performance': { en: 'Constructive feedback improves employee performance far more reliably than criticism.', zh: '建设性反馈比单纯批评更能稳定提升员工表现。' },
  'goal': { en: 'Setting measurable weekly targets helps learners achieve their long-term study goals.', zh: '设定可衡量的每周小目标有助于学习者实现长期学习目标。' },
  'permission': { en: 'Developers must obtain environmental permission before clearing coastal woodland.', zh: '开发商在清理沿海林地之前必须获得环保许可。' },
  'viable': { en: 'Upgrading existing rail tracks is often more economically viable than building new highways.', zh: '升级现有铁路轨道往往比新建高速公路更具经济可行性。' },
  'promising': { en: 'Sodium-ion batteries offer a promising avenue for low-cost grid energy storage.', zh: '钠离子电池为低成本电网储能提供了一条充满希望的路径。' },
  'uncertainty': { en: 'Persistent policy uncertainty often discourages firms from making long-term capital investments.', zh: '持续的政策不确定性往往会阻碍企业进行长期资本投资。' },
  'abandon': { en: 'Cities should not abandon public libraries simply because e-books are popular.', zh: '城市不应仅仅因为电子书流行就放弃公共图书馆。' },
  'device': { en: 'Wearable medical devices allow doctors to monitor elderly patients remotely.', zh: '可穿戴医疗设备让医生能够远程监测老年患者。' },
  'digital': { en: 'Closing the digital divide ensures rural students access the same online courses.', zh: '弥合数字鸿沟能确保农村学生获得同样的在线课程资源。' },
  'structure': { en: 'A clear essay structure allows examiners to follow complex arguments effortlessly.', zh: '清晰的文章结构让考官能够轻松跟上复杂的论证思路。' },
  'internal': { en: 'Transparent internal audits help large organizations detect financial waste early.', zh: '透明的内部审计有助于大型机构尽早发现资金浪费。' },
  'vision': { en: 'Long-term urban planning demands leaders with a clear environmental vision.', zh: '长期城市规划需要具备清晰环保远见的领导者。' },
  'channel': { en: 'Community forums provide a direct channel for residents to voice traffic concerns.', zh: '社区论坛为居民反映交通诉求提供了直接渠道。' },
  'route': { en: 'Dedicated bus routes significantly shorten daily commuting times for suburban workers.', zh: '专用公交路线大幅缩短了郊区上班族的日常通勤时间。' },
  'chain': { en: 'Extreme weather can disrupt global food supply chains within days.', zh: '极端天气可能在几天内打乱全球食品供应链。' },
  'demand': { en: 'Growing urban populations have created unprecedented demand for affordable clean water.', zh: '不断增长的城市人口对可负担清洁用水产生了前所未有的需求。' },
  'investigate': { en: 'Independent panels were appointed to investigate why air quality dropped in winter.', zh: '独立调查小组受命调查冬季空气质量下降的原因。' },
  'source': { en: 'Wind and solar power have become the fastest-growing source of clean electricity.', zh: '风能与太阳能已成为增长最快的清洁电力来源。' },
  'abuse': { en: 'Strict privacy laws are vital to prevent the abuse of personal biometric data.', zh: '严格的隐私法律对于防止滥用个人生物识别数据至关重要。' },
  'caused': { en: 'Heavy traffic congestion caused severe delays across the downtown ring road.', zh: '严重交通拥堵造成了市中心环路的重大延误。' },
  'valuable': { en: 'Internships give university students valuable insight into real industry workflows.', zh: '实习让大学生对真实行业工作流程获得宝贵认知。' },
  'restoration': { en: 'Wetland restoration has brought migratory birds back to the river estuary.', zh: '湿地修复已使候鸟重新回到这片河口地带。' },
  'admit doing': { en: 'Several manufacturers admitted releasing untreated wastewater into the river.', zh: '几家制造商承认曾向河中排放未经处理的废水。' },
  'avoid doing': { en: 'Writers should avoid using informal slang in academic IELTS Task 2 essays.', zh: '考生在雅思大作文学术写作中应避免使用非正式俚语。' },
  'delay doing': { en: 'Authorities cannot afford to delay upgrading aging coastal flood barriers.', zh: '当局绝不能再推迟升级老化的沿海防洪堤坝。' },
  'enjoy doing': { en: 'Many retirees enjoy mentoring younger colleagues on a part-time basis.', zh: '许多退休人员喜欢以兼职方式指导年轻同事。' },
  'give up doing': { en: 'Commuters rarely give up driving unless public transport is fast and reliable.', zh: '除非公共交通既快捷又可靠，否则通勤者很少会放弃开车。' },
  'imagine doing': { en: 'Few citizens could imagine living without high-speed internet just twenty years ago.', zh: '仅仅二十年前，极少有市民能想象没有高速互联网的生活。' },
  'practise doing': { en: 'Candidates should practise writing cohesive topic sentences under timed conditions.', zh: '考生应在限时条件下练习撰写连贯的主题句。' },
  'feel like doing': { en: 'After long commutes, tired workers rarely feel like cooking balanced meals.', zh: '漫长通勤过后，疲惫的上班族很少有精力去烹饪营养均衡的饭菜。' },
  'devote ... to doing': { en: 'Councils should devote more funding to expanding safe bicycle lanes.', zh: '议会应当投入更多资金来扩建安全的自行车道。' },
  "It's no use doing": { en: "It's no use complaining about traffic without investing in better transit.", zh: '光抱怨交通拥堵而不投资更好的公共交通是没有用的。' },
  'insist': { en: 'Safety inspectors insist that every construction worker wear protective headgear.', zh: '安全检查员坚决要求每位建筑工人都佩戴防护头盔。' },
  'recommend': { en: 'Urban planners recommend that cities preserve green belts around new suburbs.', zh: '城市规划者建议城市在新郊区周围保留绿化带。' },
  'request': { en: 'The committee requested that applicants submit verified transcripts before Friday.', zh: '委员会要求申请人在周五前提交经核实的成绩单。' },
  'order': { en: 'The judge ordered that the polluting factory suspend operations immediately.', zh: '法官下令那家排污工厂立即停产。' },
  'advise': { en: 'Academic tutors advise that candidates proofread every paragraph for subject-verb agreement.', zh: '学术导师建议考生逐段校对主谓一致错误。' },
  'necessary': { en: 'It is necessary that local schools provide equal access to science laboratories.', zh: '当地学校为学生提供平等使用科学实验室的机会十分必要。' },
  'essential': { en: 'It is essential that governments regulate online misinformation transparently.', zh: '政府以透明方式监管网络虚假信息至关重要。' },
  'imperative': { en: 'It is imperative that coastal cities strengthen flood defenses without delay.', zh: '沿海城市刻不容缓地加强防洪工程势在必行。' },
  'advisable': { en: 'It is advisable that first-time buyers compare long-term mortgage rates carefully.', zh: '首次购房者仔细比较长期抵押贷款利率是明智之举。' }
};

export const GRAMMAR_TASKS = [
  // Topic 09: Inversion (6 tasks - highest priority)
  {
    id: 'g-09-1',
    topicId: 'topic-09-inversion',
    topicNum: '09',
    topicTitle: '倒装句专题（Inversion）',
    ruleTitle: '否定词置句首的部分倒装（Never / Seldom / Rarely / Little）',
    formula: 'Never / Seldom / Rarely / Little + 助动词(have/do/did/can) + 主语 + 动词原形/分词',
    triggers: 'never, seldom, rarely, little, hardly',
    context: 'Task 2 大作文开头或主体段强调“从不 / 很少有……能如此显著地改变现状”。',
    checkType: 'neg-inversion',
    modelEn: 'Never have urban planners faced such intense pressure to balance housing growth with green conservation.',
    modelZh: '城市规划者从未面临过如此巨大的压力，去平衡住房增长与绿色生态保护。',
    pitfall: '只将助动词/情态动词/be 提到主语前，实义动词留在主语后；若无助动词需补出 do/does/did。'
  },
  {
    id: 'g-09-2',
    topicId: 'topic-09-inversion',
    topicNum: '09',
    topicTitle: '倒装句专题（Inversion）',
    ruleTitle: 'Not only ... but (also) ... 前倒后不倒部分倒装',
    formula: 'Not only + 助动词/情态动词 + 主语 + 动词原形, but + 主语 + also + 正常语序谓语',
    triggers: 'Not only ... but ... (also)',
    context: 'Task 2 大作文双重好处论证：某举措不仅能解决当前问题，还能带来长期积极影响。',
    checkType: 'not-only-inversion',
    modelEn: 'Not only does clean public transit cut fuel consumption, but it also fosters healthier urban neighborhoods.',
    modelZh: '清洁公共交通不仅能削减燃料消耗，还能培育更健康的城市社区。',
    pitfall: '严禁把 but also 后面的分句也倒装！牢记“前倒后不倒”。'
  },
  {
    id: 'g-09-3',
    topicId: 'topic-09-inversion',
    topicNum: '09',
    topicTitle: '倒装句专题（Inversion）',
    ruleTitle: 'Only + 状语置句首的部分倒装',
    formula: 'Only by doing / Only when + 从句 / Only in this way + 助动词/情态动词 + 主语 + 动词原形',
    triggers: 'Only by / Only when / Only in this way / Only then',
    context: 'Task 2 大作文结尾段或对策段：强调“唯有通过某项举措，社会/政府才能实现目标”。',
    checkType: 'only-inversion',
    modelEn: 'Only by coordinating public and private investment can cities build truly resilient transport networks.',
    modelZh: '唯有协调公共与私营投资，城市才能建设真正具有韧性的交通网络。',
    pitfall: 'Only 修饰主语（如 Only students can...）时不倒装；Only 带状语放句首时，主句必须倒装（从句内部不倒装）。'
  },
  {
    id: 'g-09-4',
    topicId: 'topic-09-inversion',
    topicNum: '09',
    topicTitle: '倒装句专题（Inversion）',
    ruleTitle: '省略 if 的虚拟条件句部分倒装（Were / Had / Should）',
    formula: 'Were + 主语 + to do / Had + 主语 + done / Should + 主语 + do, 主语 + would/could + ...',
    triggers: 'Were / Had / Should 置于句首替代 if',
    context: 'Task 2 高级反事实或未来警示句：倘若决策者未能采取行动，将会导致何种后果。',
    checkType: 'omit-if-inversion',
    modelEn: 'Should policymakers fail to regulate excessive mining now, coastal ecosystems would suffer irreversible damage.',
    modelZh: '倘若决策者现在未能监管过度采矿，沿海生态系统将遭受不可逆的破坏。',
    pitfall: '省略 if 时只能提 were / had / should，绝不能提普通实义动词，且否定词 not 留在主语之后（Should they not act...）。'
  },
  {
    id: 'g-09-5',
    topicId: 'topic-09-inversion',
    topicNum: '09',
    topicTitle: '倒装句专题（Inversion）',
    ruleTitle: 'So / Such ... that ... 置于句首的部分倒装',
    formula: 'So + adj./adv. + 助动词/be + 主语 + ... + that ... / Such + be + 名词主语 + that ...',
    triggers: 'So + adj./adv. ... that / Such was/is ... that',
    context: 'Task 2 因果强调句：某种趋势/压力如此强烈，以至于引发了深远的连锁反应。',
    checkType: 'so-such-inversion',
    modelEn: 'So intense has market competition become that small firms must embrace digital innovation to survive.',
    modelZh: '市场竞争已变得如此激烈，以至于小企业必须欣然接受数字创新才能生存。',
    pitfall: 'Such was... that... 句型需保证前后时态一致（例如同为过去时 was ... were）。'
  },
  {
    id: 'g-09-6',
    topicId: 'topic-09-inversion',
    topicNum: '09',
    topicTitle: '倒装句专题（Inversion）',
    ruleTitle: '地点/表语提前的完全倒装（主语须为名词，代词不倒装）',
    formula: '地点介词短语 / Gone / Such + 整个谓语动词 + 名词主语',
    triggers: 'On / In / From / Gone are / Among ... lie(s)',
    context: 'Task 2 引出问题根源或对比今昔（如“在这个问题的核心所在是……”或“……的日子一去不复返了”）。',
    checkType: 'full-inversion',
    modelEn: 'At the core of urban congestion lies a chronic shortage of reliable public transit.',
    modelZh: '城市拥堵的核心所在，正是可靠公共交通的长期短缺。',
    pitfall: '当主语是人称代词（it/he/they）时绝对不倒装；主语为名词时，谓语单复数与后面真正主语一致。'
  },

  // Topic 08: Subjunctive (4 tasks)
  {
    id: 'g-08-1',
    topicId: 'topic-08-subjunctive',
    topicNum: '08',
    topicTitle: '虚拟语气全景',
    ruleTitle: '建议/命令/重要类从句虚拟：(should) + 动词原形',
    formula: 'It is imperative / essential that + 主语 + (should) + 动词原形 / be done',
    triggers: 'imperative, essential, necessary, suggest, recommend, demand, insist',
    context: 'Task 2 结尾段提出官方呼吁或政策建议。',
    checkType: 'subjunctive-should',
    modelEn: 'It is imperative that local authorities allocate sufficient resources to reclaim degraded industrial land.',
    modelZh: '地方政府拨出充足资源来复垦退化工业用地势在必行。',
    pitfall: '即使主语是单数（government / every student），从句谓语也绝不加 -s 或用过去式，必须保留原形或 be done。'
  },
  {
    id: 'g-08-2',
    topicId: 'topic-08-subjunctive',
    topicNum: '08',
    topicTitle: '虚拟语气全景',
    ruleTitle: 'If 与现在/过去事实相反的虚拟条件句',
    formula: 'If + 主语 + did/were (或 had done), 主语 + would/could + do (或 have done)',
    triggers: 'If + did/were / had done ... would/could',
    context: 'Task 2 论证某项政策或习惯的重要性（假设如果没有或当初做了会怎样）。',
    checkType: 'if-counterfactual',
    modelEn: 'If municipal planners had invested in clean rail earlier, urban air quality would not have deteriorated so sharply.',
    modelZh: '如果市政规划者当初更早投资清洁铁路，城市空气质量就不会恶化得如此急剧。',
    pitfall: 'if 条件从句内部绝对禁止出现 would；与现在相反的 be 动词在雅思写作中一律写 were。'
  },
  {
    id: 'g-08-3',
    topicId: 'topic-08-subjunctive',
    topicNum: '08',
    topicTitle: '虚拟语气全景',
    ruleTitle: '含蓄虚拟语气：Without / But for + 名词短语',
    formula: 'Without / But for + 名词短语, 主语 + would/could + do / have done',
    triggers: 'Without / But for ... would/could',
    context: 'Task 2 高级反面论证：若没有某要素支撑，另一方就难以维系。',
    checkType: 'without-subjunctive',
    modelEn: 'Without genuine commitment from employers, flexible work policies would fail to foster employee loyalty.',
    modelZh: '若没有雇主真诚的投入，弹性工作政策就难以培养员工忠诚度。',
    pitfall: 'Without / But for 后只接名词或动名词短语，主句必须配 would/could/might 体现虚拟结果。'
  },
  {
    id: 'g-08-4',
    topicId: 'topic-08-subjunctive',
    topicNum: '08',
    topicTitle: '虚拟语气全景',
    ruleTitle: 'as if / as though 方式状语从句中的虚拟退格',
    formula: '主句 + as if / as though + 主语 + did / were / had done',
    triggers: 'as if / as though',
    context: 'Task 2 批判某种短视现象（人们/企业行事仿佛资源无穷无尽或毫无后果）。',
    checkType: 'as-if-subjunctive',
    modelEn: 'Many consumers discard electronic devices as if raw materials were unlimited.',
    modelZh: '许多消费者丢弃电子设备，仿佛原材料是取之不尽的一样。',
    pitfall: '表达与事实不符的“仿佛”时，be 动词用 were，一般动作退为过去式 did 或 had done。'
  },

  // Topic 06: Non-finite Verbs (4 tasks)
  {
    id: 'g-06-1',
    topicId: 'topic-06-nonfinite',
    topicNum: '06',
    topicTitle: '非谓语动词全解',
    ruleTitle: '介词 to + doing 结构 + 动名词作主语（单数谓语）',
    formula: 'Devoting ... to doing ... / Doing sth. + 单数谓语 is/helps/fosters ...',
    triggers: 'devote ... to doing / look forward to doing / be used to doing / worth doing',
    context: 'Task 2 论点句：将资源投入到……中，对解决某社会问题至关重要。',
    checkType: 'prep-to-doing',
    modelEn: 'Devoting substantial funding to upgrading rural clinics is essential for narrowing the healthcare gap.',
    modelZh: '将大量资金投入到升级农村诊所中，对于缩小医疗差距至关重要。',
    pitfall: 'devote ... to 中的 to 是介词，后面动词必须加 -ing；动名词作主语时谓语必须用单数。'
  },
  {
    id: 'g-06-2',
    topicId: 'topic-06-nonfinite',
    topicNum: '06',
    topicTitle: '非谓语动词全解',
    ruleTitle: '句首分词状语（逻辑主语必须与主句主语严格一致）',
    formula: 'Done (被动条件) / Having done (先发生), 主语(同一对象) + 谓语...',
    triggers: 'Implemented / Faced with / Driven by / Having examined',
    context: 'Task 2 条件或原因浓缩表达：如果实施得当 / 受……驱动，某项措施能够产生显著效果。',
    checkType: 'participle-clause',
    modelEn: 'Implemented consistently, congestion charges can curb peak traffic and justify further transit upgrades.',
    modelZh: '只要持续实施，拥堵费就能遏制高峰交通流量，并为进一步升级公交提供正当理由。',
    pitfall: '严防垂悬分词！逗号前分词的动作承受者/发出者必须与逗号后的主句主语完全一致。'
  },
  {
    id: 'g-06-3',
    topicId: 'topic-06-nonfinite',
    topicNum: '06',
    topicTitle: '非谓语动词全解',
    ruleTitle: '结果分词伴随收尾（, thereby doing / accounting for / reaching）',
    formula: '完整主句, thereby + doing ... / , reaching ... / , fostering ...',
    triggers: ', thereby doing / , leading to / , reaching',
    context: 'Task 1 数据结果收尾或 Task 2 因果链顺滑延展。',
    checkType: 'result-participle',
    modelEn: 'Municipalities are expanding bike-sharing schemes, thereby reducing short-distance car dependency.',
    modelZh: '各市政府正在扩建共享单车项目，从而减少短途汽车依赖。',
    pitfall: '简单句中已有谓语动词，逗号后若不用连词，就必须降级为现在分词 doing 表达自然顺承结果。'
  },
  {
    id: 'g-06-4',
    topicId: 'topic-06-nonfinite',
    topicNum: '06',
    topicTitle: '非谓语动词全解',
    ruleTitle: '形式主语 It’s no use / worth doing 搭配',
    formula: 'It is no use doing ... / 名词 + is well worth doing',
    triggers: 'It is no use doing / be worth doing',
    context: 'Task 2 评判某种低效做法“毫无意义”，或强调某提案“非常值得深究”。',
    checkType: 'gerund-idiom',
    modelEn: 'It is no use imposing rigid fines without offering viable alternatives to commuters.',
    modelZh: '如果不为通勤者提供可行的替代方案，光靠征收严厉罚款是没有用的。',
    pitfall: 'be worth doing 主动形式表被动含义，不可写成 worth to be done。'
  },

  // Topic 05: Clauses (4 tasks)
  {
    id: 'g-05-1',
    topicId: 'topic-05-clauses',
    topicNum: '05',
    topicTitle: '三大从句体系',
    ruleTitle: '非限制性定语从句（, which 指代前整句影响，禁写 that）',
    formula: '完整主句, which + 单数谓语 + 评价/后果.',
    triggers: ', which (指代前句整件事)',
    context: 'Task 2 延伸因果评价：在给出核心观点后，用 , which 总结该现象带来的长远影响。',
    checkType: 'non-restrictive-which',
    modelEn: 'Remote platforms integrate flexible mentoring into daily study, which reinforces long-term learner motivation.',
    modelZh: '远程平台将灵活指导融入日常学习，这强化了学习者的长期动力。',
    pitfall: '逗号后面引导非限制性定语从句绝对禁止使用 that！指代前面整件事时动词用单数。'
  },
  {
    id: 'g-05-2',
    topicId: 'topic-05-clauses',
    topicNum: '05',
    topicTitle: '三大从句体系',
    ruleTitle: '让步对比状语从句（Although / While，严禁叠用 but）',
    formula: 'Although / While + 让步分句, 主句（不加 but）.',
    triggers: 'Although / Even though / While / Whereas',
    context: 'Task 2 平衡论证（先承认某一方的局限或好处，再转折给出己方核心立场）。',
    checkType: 'concession-no-but',
    modelEn: 'Although short-term subsidies ease living costs, long-term skill training offers more sustainable economic security.',
    modelZh: '尽管短期补贴能缓解生活成本，但长期技能培训能提供更可持续的经济保障。',
    pitfall: '英语同一句中绝不能出现 Although ... but ... 或 Because ... so ...！二者只能留其一。'
  },
  {
    id: 'g-05-3',
    topicId: 'topic-05-clauses',
    topicNum: '05',
    topicTitle: '三大从句体系',
    ruleTitle: '句首 Whether 主语从句 & 同位语从句',
    formula: 'Whether + 主谓宾 + will determine ... / There is a compelling argument that + 完整句',
    triggers: 'Whether (句首禁 if) / argument that / belief that',
    context: 'Task 2 探讨争议话题：“……能否成功取决于……”，或引出常见观点。',
    checkType: 'noun-clause-whether',
    modelEn: 'Whether rural clinics can retain qualified staff depends largely on sustained government funding.',
    modelZh: '农村诊所能否留住合格员工，很大程度上取决于持续的政府资助。',
    pitfall: '句首主语从句只能用 Whether，不能用 If；名词性从句内部必须维持“主语+谓语”陈述语序。'
  },
  {
    id: 'g-05-4',
    topicId: 'topic-05-clauses',
    topicNum: '05',
    topicTitle: '三大从句体系',
    ruleTitle: '关系副词 where / when 定语从句（完整主谓宾后补地点/场景）',
    formula: '抽象场景名词 (setting / environment / era) + where + 完整主谓宾',
    triggers: 'where / in which + 完整主谓宾',
    context: 'Task 2 描写职场或教育环境：“在一个……的环境中，人们能够……”。',
    checkType: 'relative-where',
    modelEn: 'Universities should foster an open setting where students feel safe to challenge existing assumptions.',
    modelZh: '大学应当营造一个开放的环境，让学生在其中敢于质疑既有假设。',
    pitfall: '从句主谓宾完整、只缺“在那个环境/阶段里”的状语时，必须用 where（或 in which），不要误用 which。'
  },

  // Topic 07: Parallelism & Comparatives (3 tasks)
  {
    id: 'g-07-1',
    topicId: 'topic-07-parallel-comp',
    topicNum: '07',
    topicTitle: '并列与比较结构',
    ruleTitle: 'Task 1 倍数公式 + 同类替代 that / those',
    formula: 'A was twice / three times as high as that / those in B.',
    triggers: 'twice as ... as that/those',
    context: 'Task 1 柱图/表格对比两组国家或年份的数据差距。',
    checkType: 'multiple-that-those',
    modelEn: 'Electricity consumption in urban districts was nearly twice as high as that in rural areas in 2020.',
    modelZh: '2020 年城市地区的电力消耗量几乎是农村地区的两倍。',
    pitfall: '同类比较切勿漏掉 that（单数/不可数）或 those（复数），也绝不能写 more higher。'
  },
  {
    id: 'g-07-2',
    topicId: 'topic-07-parallel-comp',
    topicNum: '07',
    topicTitle: '并列与比较结构',
    ruleTitle: 'The more ..., the more ... 双向递进因果句',
    formula: 'The more + adj./adv. + 主语 + 谓语(现在时), the more + adj. + 主语 + will + 谓语.',
    triggers: 'The more ... , the more ...',
    context: 'Task 2 论证正相关因果链：“城市越早/越多做某事，社会就会变得越……”。',
    checkType: 'the-more-the-more',
    modelEn: 'The more consistently cities enforce recycling laws, the more resilient local ecosystems will become.',
    modelZh: '城市越是持续执行回收法规，当地生态系统就会变得越有韧性。',
    pitfall: '前半句条件部分用一般现在时表将来；不要漏掉两个分句前的定冠词 the。'
  },
  {
    id: 'g-07-3',
    topicId: 'topic-07-parallel-comp',
    topicNum: '07',
    topicTitle: '并列与比较结构',
    ruleTitle: 'Neither ... nor ... 就近原则 & 词性对称并列',
    formula: 'Neither A nor B + 就近决定单复数谓语 + ...',
    triggers: 'Neither ... nor / Either ... or / both ... and',
    context: 'Task 2 否定两种单一极端方案：“既不是……也不是……能够单独解决问题”。',
    checkType: 'neither-nor',
    modelEn: 'Neither isolated penalties nor short-term subsidies resolve structural housing shortages on their own.',
    modelZh: '无论是孤立的惩罚还是短期补贴，都无法单独解决结构性住房短缺问题。',
    pitfall: 'neither...nor 连接两个主语时，谓语动词单复数与紧挨着的第二个主语保持一致。'
  },

  // Topic 04: Passive Voice (3 tasks)
  {
    id: 'g-04-1',
    topicId: 'topic-04-passive',
    topicNum: '04',
    topicTitle: '被动语态全景矩阵',
    ruleTitle: 'Task 2 情态动词被动（should / must + be + done）',
    formula: '抽象主语 + should/must be + 过去分词 + so that / in order to ...',
    triggers: 'must be / should be / can be + done',
    context: 'Task 2 提出客观政策举措（避免频繁使用空洞的 we should）。',
    checkType: 'modal-passive',
    modelEn: 'Substantial resources should be allocated to investigating the root origin of coastal pollution.',
    modelZh: '应当投入大量资源来调查沿海污染的根本起因。',
    pitfall: '情态动词后接 be + done，注意过去分词的拼写（如 allocated / enforced / reduced）。'
  },
  {
    id: 'g-04-2',
    topicId: 'topic-04-passive',
    topicNum: '04',
    topicTitle: '被动语态全景矩阵',
    ruleTitle: 'Task 1 地图题现在完成被动（has / have been done）',
    formula: 'Over the given period, 区域/设施 + has/have been + converted into / replaced by ...',
    triggers: 'has been / have been + done',
    context: 'Task 1 地图题描述从过去某年至今某块土地或建筑被改建的过程。',
    checkType: 'perfect-passive',
    modelEn: 'Over the past twenty years, the abandoned mining site has been transformed into a public wetland park.',
    modelZh: '在过去二十年间，那处废弃采矿场已被改造成一座公共湿地公园。',
    pitfall: '完成时被动绝对不能漏写 been！'
  },
  {
    id: 'g-04-3',
    topicId: 'topic-04-passive',
    topicNum: '04',
    topicTitle: '被动语态全景矩阵',
    ruleTitle: '不及物动词禁用被动红线（occur / emerge / decline / rise）',
    formula: '趋势/现象主语 + occurred / declined / emerged + 副词（绝不加 be）',
    triggers: 'occurred / emerged / declined / shrank (主动语态)',
    context: 'Task 1 动态图趋势描述或 Task 2 阐述问题如何自然浮现/下降。',
    checkType: 'intransitive-no-passive',
    modelEn: 'A sharp decline in coal output occurred after cleaner energy standards took effect.',
    modelZh: '在更清洁的能源标准生效后，煤炭产量出现了急剧下降。',
    pitfall: 'happen, occur, emerge, decline, shrink, rise, fall 均为不及物语义，绝对禁止写 was occurred / is declined！'
  },

  // Topic 03: Tenses (2 tasks)
  {
    id: 'g-03-1',
    topicId: 'topic-03-tenses',
    topicNum: '03',
    topicTitle: '八大核心时态全景',
    ruleTitle: 'Task 1 未来截止预测：将来完成时（By + 未来年份, will have done）',
    formula: 'By 2035 / 2040, 主语 + will have (been) done ...',
    triggers: 'By 2035 / will have done / will have been done',
    context: 'Task 1 未来预测图表描述到 2035 或 2040 年时某项指标将已达成的水平。',
    checkType: 'future-perfect',
    modelEn: 'By 2035, renewable sources will have replaced more than half of conventional coal power.',
    modelZh: '到 2035 年，可再生能源将已取代一半以上的传统煤电。',
    pitfall: '遇到明确的未来截止年份（by 2035），用 will have (been) done 比简单 will do 更显语法精准度。'
  },
  {
    id: 'g-03-2',
    topicId: 'topic-03-tenses',
    topicNum: '03',
    topicTitle: '八大核心时态全景',
    ruleTitle: '过去完成时 vs. 现在完成时（过去节点对比当下影响）',
    formula: 'Before + 过去动作, ... had done ..., whereas since then, ... has/have done ...',
    triggers: 'had done ... before / since ... has done',
    context: 'Task 2 对比历史积弊与近年改善进展。',
    checkType: 'past-vs-present-perfect',
    modelEn: 'Although decades of neglect had weakened local rail links, recent investment has steadily restored reliability.',
    modelZh: '尽管数十年的忽视曾削弱了当地铁路连接，但近期的投资已稳步恢复了可靠性。',
    pitfall: 'had done 必须锚定在过去参照点之前；封闭历史年份（in 2010）只用一般过去时 did，不用 has done。'
  },

  // Topic 02: Nouns, Articles & Pronouns (2 tasks)
  {
    id: 'g-02-1',
    topicId: 'topic-02-nouns',
    topicNum: '02',
    topicTitle: '名词、冠词与代词',
    ruleTitle: '不可数学术名词防错 + 可数单数穿衣铁律',
    formula: 'constructive feedback / substantial evidence / an alternative solution / clear limitations',
    triggers: 'feedback, evidence, progress, damage, information (不可数禁 a/s)',
    context: 'Task 2 撰写学术论证句，确保不可数名词不误加 a/s，可数单数不裸奔。',
    checkType: 'noun-countability',
    modelEn: 'Timely tutor feedback provides valuable evidence for students to correct recurring mistakes.',
    modelZh: '及时的导师反馈为学生纠正反复出现的错误提供了宝贵依据。',
    pitfall: '绝不写 a useful feedback / many advices / make mistake！'
  },
  {
    id: 'g-02-2',
    topicId: 'topic-02-nouns',
    topicNum: '02',
    topicTitle: '名词、冠词与代词',
    ruleTitle: 'Neither of + 复数名词 + 单数谓语 & 读音决定 a/an',
    formula: 'Neither of + the/these + 复数名词 + is/has ...',
    triggers: 'Neither of ... is / a European / an initial',
    context: 'Task 2 客观评价两个常见对策各自都有明显局限。',
    checkType: 'neither-of-singular',
    modelEn: 'Neither of these short-term proposals is viable without an initial financial appraisal.',
    modelZh: '若没有初步的财务评估，这两项短期提案均不可行。',
    pitfall: 'Neither of 后接复数名词，但正式写作中谓语用单数 is；a/an 取决于后续单词首个音素（a European / an hour）。'
  },

  // Topic 01: Skeleton & POS (2 tasks)
  {
    id: 'g-01-1',
    topicId: 'topic-01-skeleton',
    topicNum: '01',
    topicTitle: '句子骨架与十大词性',
    ruleTitle: 'Task 1 趋势名词 vs. 趋势动词双轨转换（形修名 vs. 副修动）',
    formula: 'There was a + adj. + 趋势名词 + in ..., while ... + 趋势动词 + adv.',
    triggers: 'a sharp increase / rose sharply / a dramatic decline / declined steadily',
    context: 'Task 1 折线图或柱图同句呈现两条相反或同步的变化曲线。',
    checkType: 'adj-n-vs-v-adv',
    modelEn: 'There was a sharp rise in solar output between 2015 and 2020, while coal consumption declined steadily.',
    modelZh: '2015 至 2020 年间太阳能发电量急剧上升，而煤炭消耗量稳步下降。',
    pitfall: '名词用形容词修饰（a sharp rise），动词用副词修饰（rose sharply），绝不可混用成 rose sharp。'
  },
  {
    id: 'g-01-2',
    topicId: 'topic-01-skeleton',
    topicNum: '01',
    topicTitle: '句子骨架与十大词性',
    ruleTitle: '一句一谓语 + 宾补骨架（keeps / makes + 宾语 + adj./done）',
    formula: 'Doing sth. + keeps/makes + 宾语 + adj./done + without + doing...',
    triggers: 'keeps ... motivated / makes ... accessible / without spending',
    context: 'Task 2 论述某项公共设施或教学方法如何激发持续积极性。',
    checkType: 'one-predicate-oc',
    modelEn: 'Maintaining accessible public libraries keeps young readers motivated without imposing extra household costs.',
    modelZh: '维持便捷可达的公共图书馆能让年轻读者保持动力，而不会增加家庭额外开销。',
    pitfall: '简单句只能有 1 个谓语动词；介词 without 后必须接名词或动名词 doing。'
  },

  // Topic 10: Cleft Sentences (2 tasks, 2026-11-30)
  {
    id: 'g-10-1',
    topicId: 'topic-10-cleft',
    topicNum: '10',
    topicTitle: '强调句专题',
    ruleTitle: '强调句基本结构 + 强调原因/方式/地点（禁误用 where / when）',
    formula: 'It + is/was + [被强调部分（人用 who/whom/that，其余一律 that）] + 其余部分',
    triggers: 'It is ... that / It was in this way that / It was in the park that',
    context: 'Task 2 论证正是通过某项关键举措或持续投资，城市才能解决某难题。',
    checkType: 'cleft-emphasis',
    modelEn: 'It is by incorporating clean energy into the power grid that cities can curb emissions substantially.',
    modelZh: '正是通过将清洁能源纳入电网，城市才得以大幅削减碳排放。',
    pitfall: '强调地点、时间或方式状语时，连接词一律用 that，严禁用 where / when / which；去掉 It is...that 后须能还原成完整句。'
  },
  {
    id: 'g-10-2',
    topicId: 'topic-10-cleft',
    topicNum: '10',
    topicTitle: '强调句专题',
    ruleTitle: '否定对比强调句（It is not A but B that ... 精准反驳立意）',
    formula: 'It is not + 表象原因 A + but + 深层原因 B + that + 谓语动词...',
    triggers: 'It is not ... but ... that ...',
    context: 'Task 2 反驳常见表面理由，强调真正制约问题解决的深层原因。',
    checkType: 'cleft-not-but',
    modelEn: 'It is not limited funding but short-term priority setting that constrains municipal governments from upgrading facilities.',
    modelZh: '制约市政当局升级设施的并非有限资金，而是短视的优先级排序。',
    pitfall: '注意主谓一致与连接词 that；用“还原法”检查：去掉 It is ... that 后剩 Not limited funding but short-term priority setting constrains... 完全通顺。'
  },

  // Topic 11: 6 Common Grammar Error Traps (2 tasks, 2026-11-30)
  {
    id: 'g-11-1',
    topicId: 'topic-11-common-errors',
    topicNum: '11',
    topicTitle: '六大常见语法错误排雷',
    ruleTitle: '长主语/不定代词主谓一致 + 规范冠词与固定介词搭配',
    formula: 'The + 单数核心名词 + of ... + 单数谓语 / Everyone + 单数谓语 + 动介/形介固定搭配',
    triggers: 'The quality/volume/impact of ... is / Everyone agrees / correspond to / concern oneself with',
    context: 'Task 2 写长主语评估公共设施或政策影响时，确保主谓一致、可数单数加冠词且介词搭配准确。',
    checkType: 'sva-long-subject',
    modelEn: 'The quality of public facilities across this region depends on continuous funding, and everyone benefits from a reliable network.',
    modelZh: '该地区公共设施的质量取决于持续的资金投入，且每个人都从可靠的网络中受益。',
    pitfall: '切勿被 of 后面的复数名词带偏谓语；不定代词 everyone / each / neither of 后谓语用单数；可数单数不裸奔。'
  },
  {
    id: 'g-11-2',
    topicId: 'topic-11-common-errors',
    topicNum: '11',
    topicTitle: '六大常见语法错误排雷',
    ruleTitle: '消除逗号拼接（Run-on）+ 形副精准 + 三项平行并列',
    formula: '主句 A; moreover/therefore, 主句 B（或用连词）+ 动词/形容词对称三项并列',
    triggers: '; moreover, / ; therefore, / adapted quickly and performed substantially / V1, V2, and V3',
    context: 'Task 2 连续陈述两个完整因果分句并列举三项益处，严防逗号拼接与动词后误用形容词。',
    checkType: 'parallel-no-splice',
    modelEn: 'Modern rail networks reduce traffic volume; moreover, they operate efficiently, cut emissions, and connect remote regions.',
    modelZh: '现代铁路网降低了交通流量；此外，它们还高效运转、削减排放并连接偏远地区。',
    pitfall: '两个完整句之间严禁只用逗号拼接；修饰动词 operate/perform 必须用副词（efficiently / substantially），绝不用形容词。'
  }
];


export const PARAPHRASE_BANK = [
  {
    "id": "hw-p-01",
    "cat": "1# 限制",
    "stemWord": "control the maximum amount of",
    "targets": [
      "limit",
      "restrict",
      "confine",
      "define",
      "narrow",
      "tighten",
      "constrict",
      "cap"
    ],
    "meaning": "限制；限定",
    "stemEn": "New municipal rules **control the maximum amount of** water each factory can draw daily.",
    "passageEn": "Strict municipal rules limit daily industrial water extraction during dry summers.",
    "zh": "严格的市政法规限制了干燥夏季每日的工业取水量。",
    "tip": "1# 限制同替家族：limit / restrict / confine / define / narrow / tighten / constrict / cap"
  },
  {
    "id": "hw-p-02",
    "cat": "1# 限制",
    "stemWord": "keep within strict boundaries",
    "targets": [
      "restrict",
      "limit",
      "confine",
      "define",
      "narrow",
      "tighten",
      "constrict",
      "cap"
    ],
    "meaning": "约束；限制",
    "stemEn": "To protect nesting seabirds, officials **keep** visitor access **within strict boundaries**.",
    "passageEn": "Conservation authorities restrict tourist entry to fragile coastal breeding zones.",
    "zh": "保护机构限制游客进入脆弱的海岸繁殖区。",
    "tip": "1# 限制同替家族：restrict 常强调通过规定限制行动自由或权限"
  },
  {
    "id": "hw-p-03",
    "cat": "1# 限制",
    "stemWord": "keep inside a particular area or topic",
    "targets": [
      "confine",
      "limit",
      "restrict",
      "define",
      "narrow",
      "tighten",
      "constrict",
      "cap"
    ],
    "meaning": "局限于；把……限制在",
    "stemEn": "Early researchers **kept** their fieldwork **inside** a single coastal valley.",
    "passageEn": "Early botanists chose to confine their observations to a single alpine valley.",
    "zh": "早期植物学家选择将观察范围局限于单个高山山谷。",
    "tip": "1# 限制同替家族：confine ... to ... 表示“将某事物局限于某范围”"
  },
  {
    "id": "hw-p-04",
    "cat": "1# 限制",
    "stemWord": "mark out the exact limits of",
    "targets": [
      "define",
      "limit",
      "restrict",
      "confine",
      "narrow",
      "tighten",
      "constrict",
      "cap"
    ],
    "meaning": "界定；限定（边界）",
    "stemEn": "Written contracts **mark out the exact limits of** each partner’s legal responsibility.",
    "passageEn": "Clear guidelines define the scope of responsibilities across both research teams.",
    "zh": "明确的指引界定了两个研究团队各自职责的边界。",
    "tip": "1# 限制同替家族：define 除了“定义”，在阅读中常考“划定边界/限定范围”"
  },
  {
    "id": "hw-p-05",
    "cat": "1# 限制",
    "stemWord": "make the range of choices smaller",
    "targets": [
      "narrow",
      "limit",
      "restrict",
      "confine",
      "define",
      "tighten",
      "constrict",
      "cap"
    ],
    "meaning": "缩小（范围）；使变窄",
    "stemEn": "Rising tuition fees may **make the range of** degree choices **smaller** for low-income applicants.",
    "passageEn": "Higher borrowing costs often narrow housing options for first-time buyers.",
    "zh": "更高的借贷成本往往会缩小首次购房者的住房选择范围。",
    "tip": "1# 限制同替家族：narrow 作动词表“缩小（范围/选择/差距）”"
  },
  {
    "id": "hw-p-06",
    "cat": "1# 限制",
    "stemWord": "make rules or controls stricter",
    "targets": [
      "tighten",
      "limit",
      "restrict",
      "confine",
      "define",
      "narrow",
      "constrict",
      "cap"
    ],
    "meaning": "收紧；加紧（管控/法规）",
    "stemEn": "Regulators plan to **make** safety controls **stricter** on imported food additives.",
    "passageEn": "Aviation regulators decided to tighten safety inspections after the audit.",
    "zh": "航空监管机构在审计后决定收紧安全检查标准。",
    "tip": "1# 限制同替家族：tighten controls / rules / budgets（收紧管控/法规/预算）"
  },
  {
    "id": "hw-p-07",
    "cat": "1# 限制",
    "stemWord": "hold back growth or movement",
    "targets": [
      "constrict",
      "limit",
      "restrict",
      "confine",
      "define",
      "narrow",
      "tighten",
      "cap"
    ],
    "meaning": "束缚；使紧缩；制约",
    "stemEn": "Outdated transport links can **hold back** regional trade expansion.",
    "passageEn": "Severe traffic bottlenecks continue to constrict economic growth in older port cities.",
    "zh": "严重的交通瓶颈持续制约着老牌港口城市的经济增长。",
    "tip": "1# 限制同替家族：con-（共同）+ strict（拉紧）→ 束缚、制约"
  },
  {
    "id": "hw-p-08",
    "cat": "1# 限制",
    "stemWord": "place an upper ceiling on",
    "targets": [
      "cap",
      "limit",
      "restrict",
      "confine",
      "define",
      "narrow",
      "tighten",
      "constrict"
    ],
    "meaning": "设定上限；封顶",
    "stemEn": "Several cities **placed an upper ceiling on** annual carbon emissions from power plants.",
    "passageEn": "City planners moved to cap annual tourist numbers at heritage monuments.",
    "zh": "城市规划者采取措施，对历史古迹的年游客量设定上限。",
    "tip": "1# 限制同替家族：cap 作动词在阅读与 Task 1 中高频表“对价格/人数/排放封顶”"
  },
  {
    "id": "hw-p-09",
    "cat": "2# 集中，聚焦于",
    "stemWord": "direct primary attention to",
    "targets": [
      "focus on",
      "concentrate on",
      "aim",
      "spotlight",
      "be engrossed in",
      "place emphasis on",
      "lay emphasis on",
      "put emphasis on",
      "deal only with",
      "highlight"
    ],
    "meaning": "集中于；聚焦于",
    "stemEn": "Recent medical trials **directed primary attention to** preventive nutrition rather than surgery.",
    "passageEn": "The latest public health campaign will focus on preventive care in rural clinics.",
    "zh": "最新的公共卫生宣传活动将聚焦于农村诊所的预防性护理。",
    "tip": "2# 集中聚焦家族：focus on / concentrate on / highlight / spotlight 等"
  },
  {
    "id": "hw-p-10",
    "cat": "2# 集中，聚焦于",
    "stemWord": "devote full mental effort to",
    "targets": [
      "concentrate on",
      "focus on",
      "aim",
      "spotlight",
      "be engrossed in",
      "place emphasis on",
      "lay emphasis on",
      "put emphasis on",
      "deal only with",
      "highlight"
    ],
    "meaning": "全神贯注于；集中精力于",
    "stemEn": "Quiet study zones help undergraduates **devote full mental effort to** complex readings.",
    "passageEn": "Removing phone notifications allows learners to concentrate on deep reading tasks.",
    "zh": "关闭手机通知能让学生全神贯注于深度阅读任务。",
    "tip": "2# 集中聚焦家族：concentrate on sth / doing 集中精力做某事"
  },
  {
    "id": "hw-p-11",
    "cat": "2# 集中，聚焦于",
    "stemWord": "target or direct efforts toward",
    "targets": [
      "aim",
      "focus on",
      "concentrate on",
      "spotlight",
      "be engrossed in",
      "place emphasis on",
      "lay emphasis on",
      "put emphasis on",
      "deal only with",
      "highlight"
    ],
    "meaning": "旨在；瞄准；针对",
    "stemEn": "The subsidy scheme is **directed toward** helping small farms adopt solar irrigation.",
    "passageEn": "New vocational grants aim to equip young workers with green engineering skills.",
    "zh": "新的职业助学金旨在为青年工人配备绿色工程技能。",
    "tip": "2# 集中聚焦家族：aim to do / be aimed at（旨在、针对）"
  },
  {
    "id": "hw-p-12",
    "cat": "2# 集中，聚焦于",
    "stemWord": "draw wide public attention to",
    "targets": [
      "spotlight",
      "focus on",
      "concentrate on",
      "aim",
      "be engrossed in",
      "place emphasis on",
      "lay emphasis on",
      "put emphasis on",
      "deal only with",
      "highlight"
    ],
    "meaning": "突出关注；将焦点投向",
    "stemEn": "The documentary **drew wide public attention to** vanishing wetland habitats.",
    "passageEn": "Investigative journalists used the series to spotlight unsafe warehouse conditions.",
    "zh": "调查记者通过这部系列报道重点曝光了不安全的仓库条件。",
    "tip": "2# 集中聚焦家族：spotlight（聚光灯）作动词表“重点聚焦、凸显”"
  },
  {
    "id": "hw-p-13",
    "cat": "2# 集中，聚焦于",
    "stemWord": "be completely absorbed in",
    "targets": [
      "be engrossed in",
      "focus on",
      "concentrate on",
      "aim",
      "spotlight",
      "place emphasis on",
      "lay emphasis on",
      "put emphasis on",
      "deal only with",
      "highlight"
    ],
    "meaning": "全神贯注于；沉浸在",
    "stemEn": "Children **were completely absorbed in** building mechanical models during the workshop.",
    "passageEn": "Students tend to be engrossed in experiments when they can design tests themselves.",
    "zh": "当学生能够自行设计测试时，往往会全神贯注于实验之中。",
    "tip": "2# 集中聚焦家族：be engrossed in = be absorbed in（沉浸于、全神贯注于）"
  },
  {
    "id": "hw-p-14",
    "cat": "2# 集中，聚焦于",
    "stemWord": "give special importance to",
    "targets": [
      "place emphasis on",
      "lay emphasis on",
      "put emphasis on",
      "lay / place / put emphasis on",
      "focus on",
      "concentrate on",
      "aim",
      "spotlight",
      "be engrossed in",
      "deal only with",
      "highlight"
    ],
    "meaning": "强调；把重点放在（lay / place / put emphasis on）",
    "stemEn": "Nordic schools **give special importance to** outdoor play during early childhood.",
    "passageEn": "Modern employers increasingly place emphasis on collaborative problem-solving skills.",
    "zh": "现代雇主越来越重视团队协作解决问题的能力。",
    "tip": "2# 集中聚焦家族：lay / place / put emphasis on 三者均可替换“强调/重视”"
  },
  {
    "id": "hw-p-15",
    "cat": "2# 集中，聚焦于",
    "stemWord": "focus exclusively on",
    "targets": [
      "deal only with",
      "focus on",
      "concentrate on",
      "aim",
      "spotlight",
      "be engrossed in",
      "place emphasis on",
      "lay emphasis on",
      "put emphasis on",
      "highlight"
    ],
    "meaning": "仅处理；专门聚焦于",
    "stemEn": "This introductory chapter **focuses exclusively on** coastal erosion along the Atlantic.",
    "passageEn": "The first section of the report will deal only with short-term financial risks.",
    "zh": "报告的第一部分将专门只处理短期财务风险。",
    "tip": "2# 集中聚焦家族：deal only with 在阅读判断题中常对应 only / exclusively 类限定"
  },
  {
    "id": "hw-p-16",
    "cat": "2# 集中，聚焦于",
    "stemWord": "bring into prominent view",
    "targets": [
      "highlight",
      "focus on",
      "concentrate on",
      "aim",
      "spotlight",
      "be engrossed in",
      "place emphasis on",
      "lay emphasis on",
      "put emphasis on",
      "deal only with"
    ],
    "meaning": "突出；强调；凸显",
    "stemEn": "Recent satellite maps **brought into prominent view** how rapidly glaciers are retreating.",
    "passageEn": "Long-term climate records highlight the urgency of upgrading urban drainage networks.",
    "zh": "长期气候记录凸显了升级城市排水管网的紧迫性。",
    "tip": "2# 集中聚焦家族：highlight / underline / stress 都是阅读高分同替词"
  },
  {
    "id": "hw-p-17",
    "cat": "3# 现代的，最新的",
    "stemWord": "belonging to the present age",
    "targets": [
      "contemporary",
      "modern",
      "current",
      "present",
      "recent",
      "up-to-date",
      "latest"
    ],
    "meaning": "当代的；现代的",
    "stemEn": "Few **present-day** architects rely exclusively on hand-drawn blueprints anymore.",
    "passageEn": "Contemporary urban designers rely heavily on digital simulations before construction begins.",
    "zh": "当代城市设计师在施工前高度依赖数字模拟技术。",
    "tip": "3# 现代最新家族：contemporary（当代的/同时代的）在阅读中高频出现"
  },
  {
    "id": "hw-p-18",
    "cat": "3# 现代的，最新的",
    "stemWord": "characteristic of recent times",
    "targets": [
      "modern",
      "contemporary",
      "current",
      "present",
      "recent",
      "up-to-date",
      "latest"
    ],
    "meaning": "现代的；新式的",
    "stemEn": "Compared with nineteenth-century mills, **present-era** factories consume far less water.",
    "passageEn": "Modern logistics hubs depend on automated sorting to keep delivery times predictable.",
    "zh": "现代物流中心依靠自动化分拣来保证配送时间可预期。",
    "tip": "3# 现代最新家族：modern ↔ contemporary / current / up-to-date"
  },
  {
    "id": "hw-p-19",
    "cat": "3# 现代的，最新的",
    "stemWord": "happening or existing right now",
    "targets": [
      "current",
      "contemporary",
      "modern",
      "present",
      "recent",
      "up-to-date",
      "latest"
    ],
    "meaning": "当前的；现行的",
    "stemEn": "Under **existing** traffic regulations, heavy trucks cannot enter the historic district.",
    "passageEn": "Current energy subsidies fail to encourage households to insulate older roofs.",
    "zh": "现行的能源补贴未能激励家庭为老旧屋顶加装隔热层。",
    "tip": "3# 现代最新家族：current 强调“眼下正在执行的/当前的”"
  },
  {
    "id": "hw-p-20",
    "cat": "3# 现代的，最新的",
    "stemWord": "at this moment in time",
    "targets": [
      "present",
      "contemporary",
      "modern",
      "current",
      "recent",
      "up-to-date",
      "latest"
    ],
    "meaning": "目前的；现在的",
    "stemEn": "At **the current** pace of warming, coral reefs face severe bleaching within two decades.",
    "passageEn": "Present recycling rates remain too low to offset rising plastic packaging demand.",
    "zh": "目前的回收率仍然过低，不足以抵消不断增长的塑料包装需求。",
    "tip": "3# 现代最新家族：present 作前置定语时意为“目前的、现在的”"
  },
  {
    "id": "hw-p-21",
    "cat": "3# 现代的，最新的",
    "stemWord": "having happened not long ago",
    "targets": [
      "recent",
      "contemporary",
      "modern",
      "current",
      "present",
      "up-to-date",
      "latest"
    ],
    "meaning": "最近的；新近的",
    "stemEn": "Findings from **late** archaeological digs challenged earlier dating of the harbor.",
    "passageEn": "Recent satellite surveys revealed previously unmapped river channels beneath the desert.",
    "zh": "近期的卫星测绘揭示了沙漠下方此前未被绘制的古河道。",
    "tip": "3# 现代最新家族：recent 常用于引出“最新研究/近期调查”"
  },
  {
    "id": "hw-p-22",
    "cat": "3# 现代的，最新的",
    "stemWord": "incorporating the newest information",
    "targets": [
      "up-to-date",
      "contemporary",
      "modern",
      "current",
      "present",
      "recent",
      "latest"
    ],
    "meaning": "最新的；现代化的",
    "stemEn": "Medical staff need **fresh** clinical guidelines when treating unfamiliar infections.",
    "passageEn": "Air-traffic controllers depend on up-to-date weather radar to reroute flights safely.",
    "zh": "空中交通管制员依靠最新的气象雷达来安全调整航班航线。",
    "tip": "3# 现代最新家族：up-to-date（注意拼写为连字符 up-to-date）表示“最新同步的”"
  },
  {
    "id": "hw-p-23",
    "cat": "3# 现代的，最新的",
    "stemWord": "most newly developed or released",
    "targets": [
      "latest",
      "contemporary",
      "modern",
      "current",
      "present",
      "recent",
      "up-to-date"
    ],
    "meaning": "最新的；最近期的",
    "stemEn": "The **newest** battery prototypes store nearly twice as much energy per kilogram.",
    "passageEn": "The latest oceanographic sensors can operate continuously for five years underwater.",
    "zh": "最新的海洋学传感器可以在水下连续运行五年。",
    "tip": "3# 现代最新家族：latest = most recent（注意不要与 late 混淆）"
  }
];
export const PARAGRAPH_TASKS = [
  {
    id: 'pw-01',
    tag: 'Task 2 · 环保与交通',
    title: '主体段：投资清洁公共交通为何能同时解决拥堵与排放？',
    prompt: 'Write a 70–100 word body paragraph arguing why municipal governments should prioritize electric public transit over expanding urban highways.',
    scaffold: [
      '① Topic Sentence（论点句）：直接提出“投资清洁公交不仅缓解拥堵，还能削减燃料消耗”（可尝试 Not only 倒装）。',
      '② Explain（机制解释）：说明为何只修高速会诱发更多私家车，而高频可靠公交能引导通勤者换乘。',
      '③ Example / Counterfactual（举例或反事实结果）：用 Without ... would ... 或 , which 收尾强化说服力。'
    ],
    modelEn: 'Not only does investing in electric public transit alleviate chronic road congestion, but it also cuts urban fuel consumption substantially. Expanding highways often encourages more residents to drive, whereas frequent and affordable rail lines offer commuters a viable alternative to private cars. Without sustained commitment to clean transit, major cities would struggle to curb air pollution, which ultimately threatens public health and economic productivity.',
    modelZh: '投资电动公共交通不仅能缓解长期的道路拥堵，还能大幅削减城市燃料消耗。扩建高速公路往往会促使更多居民开车，而高频且价格亲民的铁路线则为通勤者提供了私家车之外的可行替代方案。若缺乏对清洁交通的持续投入，大城市将很难遏制空气污染，这最终会威胁公众健康与经济生产力。',
    targetWordsRange: [55, 125]
  },
  {
    id: 'pw-02',
    tag: 'Task 2 · 科技与教育',
    title: '主体段：数字化平台应辅助而非取代面对面教学',
    prompt: 'Write a 70–100 word body paragraph explaining how universities should integrate online platforms while preserving face-to-face tutorials.',
    scaffold: [
      '① Topic Sentence（让步+核心观点）：用 Although / While 承认数字平台便捷无处不在，但指出线下互动不可替代。',
      '② Explain（原因对比）：在线工具擅长传递信息与即时测验，但导师的真诚反馈更能培养学生的认知与批判思维。',
      '③ Result（顺承收尾）：用 , thereby doing 或非限制性定语从句 , which 总结结合两者的长期回报。'
    ],
    modelEn: 'Although ubiquitous digital platforms make lecture recordings widely accessible, they cannot fully replace face-to-face academic dialogue. Online tools streamline content delivery, yet small-group tutorials enable mentors to offer timely feedback and foster genuine intellectual curiosity. Only by integrating flexible digital resources with in-person coaching can universities cultivate independent thinking, thereby preparing graduates for complex workplaces.',
    modelZh: '尽管无处不在的数字平台让讲座录像变得触手可及，但它们无法完全取代面对面的学术对话。在线工具简化了内容传递，但小组辅导让导师能够给出及时反馈并培养真诚的求知欲。唯有将灵活的数字资源与线下指导相结合，大学才能培养独立思考能力，从而帮助毕业生应对复杂的职场。',
    targetWordsRange: [55, 125]
  },
  {
    id: 'pw-03',
    tag: 'Task 2 · 经济与消费',
    title: '主体段：为何应引导理性消费、避免过度追求奢侈品',
    prompt: 'Write a 70–100 word body paragraph discussing the social or financial risks of encouraging conspicuous luxury consumption among young adults.',
    scaffold: [
      '① Topic Sentence（切入风险）：指出把奢侈品包装成必需品会加剧年轻群体的财务压力。',
      '② Explain（因果展开）：社交媒体制造攀比心态，诱使收入有限者借贷消费甚至面临违约风险。',
      '③ Solution / Impact（对策或结果）：呼吁普及金融常识教育，帮助年轻人区分真实需求与营销泡沫。'
    ],
    modelEn: 'Promoting luxury goods as everyday necessities places intense financial pressure on young adults. Ubiquitous social media feeds often distort lifestyle expectations, tempting borrowers with limited savings to rely on high-interest credit and risk eventual default. Therefore, it is imperative that schools integrate practical financial literacy into curricula so that students distinguish genuine personal goals from commercial hype.',
    modelZh: '将奢侈品宣传为日常必需品会给年轻人带来巨大的财务压力。无处不在的社交媒体信息流常常扭曲生活预期，诱使储蓄有限的借款人依赖高息信贷，甚至面临最终违约的风险。因此，学校将实用金融素养融入课程势在必行，从而让学生区分真正的人生目标与商业炒作。',
    targetWordsRange: [55, 125]
  },
  {
    id: 'pw-04',
    tag: 'Task 2 · 政府与民生',
    title: '主体段：复垦旧工业区与保护生态的长期价值',
    prompt: 'Write a 70–100 word body paragraph arguing why governments should allocate resources to reclaiming degraded industrial sites rather than building on farmland.',
    scaffold: [
      '① Topic Sentence（客观举措）：使用情态被动或动名词主语，提出把资金投向棕地修复更具长期合理性。',
      '② Explain（利弊对比）：虽然初期环境评估与清理成本较高，但能恢复生物多样性并防止城市无序扩张。',
      '③ Conclusion（价值升华）：用 justify / warrant 点明长期社会回报远超短期支出。'
    ],
    modelEn: 'Devoting public resources to reclaiming degraded mining and industrial sites offers far greater long-term value than clearing fertile rural farmland for new suburbs. While initial soil decontamination requires substantial investment and strict environmental appraisal, restored brownfield zones curb urban sprawl, revive native wildlife habitats, and provide residents with accessible green parks. Ultimately, healthier neighborhoods and preserved agricultural capacity easily justify these upfront municipal costs, which otherwise would never be recovered once farmland is paved over.',
    modelZh: '将公共资源投入到复垦退化的采矿和工业用地，比占用肥沃的农村耕地来建新郊区具有远为巨大的长期价值。虽然初期土壤去污需要大量投资与严格的环境评估，但修复后的棕地能遏制城市无序扩张、恢复本土野生动物栖息地，并为居民提供便捷可达的绿色公园。归根结底，更健康的社区与得以保留的农业产能完全能够证明这些前期市政支出的合理性——而一旦耕地被水泥覆盖，便将永远无法挽回。',
    targetWordsRange: [55, 125]
  },
  {
    id: 'pw-05',
    tag: 'Task 2 · 职场与管理',
    title: '主体段：为何弹性工作与信任文化比死板考勤更能提升业绩',
    prompt: 'Write a 70–100 word body paragraph explaining why fostering workplace autonomy outperforms rigid supervision in modern companies.',
    scaffold: [
      '① Topic Sentence（核心对比）：用 Whereas 对比“死板管控”与“信任授权”两种管理模式。',
      '② Explain（心理机制）：员工得到尊重与明确反馈时，会积累对团队的认同感，而非陷入机械打卡。',
      '③ Outcome（结果落地）：总结这种正向氛围如何稳定提升长期留任率与工作表现。'
    ],
    modelEn: 'Whereas rigid micromanagement often breeds silent resentment, fostering workplace autonomy reinforces genuine employee commitment across modern organizations. When managers coordinate clear milestones and provide constructive feedback instead of monitoring every hour, staff feel trusted and motivated to solve complex problems creatively. Consequently, companies that embrace flexible schedules tend to retain skilled talent and achieve markedly stronger long-term performance.',
    modelZh: '死板的微观管理往往滋生无声的不满，而培养职场自主权则能在现代组织中强化员工真诚的投入感。当管理者协调清晰里程碑并提供建设性反馈，而非时刻监控工时时，员工会感到被信任，并更有动力创造性地解决复杂难题。因此，欣然接纳弹性工作制的企业往往能留住熟练人才，并取得显著更强的长期业绩。',
    targetWordsRange: [55, 125]
  },
  {
    id: 'pw-06',
    tag: 'Task 1 · 趋势对比段',
    title: '小作文主体段：能源消费十年变迁与未来预测（动态+倍数）',
    prompt: 'Write a 65–95 word Task 1 body paragraph comparing rising solar generation and declining coal consumption between 2010 and 2020, plus a 2035 projection.',
    scaffold: [
      '① Past Trend（历史双轨）：用“形修名”或“副修动”描述 2010–2020 年太阳能激增与煤炭下降（注意封闭过去时）。',
      '② Multiple Comparison（倍数/占比）：用 twice as high as that in... 或 accounted for ...% 点明关键数值差距。',
      '③ Future Projection（未来预测）：用 By 2035, ... will have (been) done 收尾拉开语法档次。'
    ],
    modelEn: 'Between 2010 and 2020, there was a dramatic surge in solar power output, whereas coal consumption declined steadily across the region. By 2020, renewable electricity accounted for 42% of total supply, making it nearly twice as high as that recorded in 2010. Consequently, clean energy capacity is projected to expand further, and solar grids will have replaced over half of fossil-fuel generation by 2035.',
    modelZh: '2010 年至 2020 年间，该地区太阳能发电量急剧激增，而煤炭消耗量则稳步下降。到 2020 年，可再生电力占总供应量的 42%，几乎达到 2010 年水平的两倍。因此，清洁能源装机容量预计将进一步扩大，到 2035 年太阳能电网将已取代一半以上的化石燃料发电。',
    targetWordsRange: [55, 115]
  }
];

export const SPEAKING_CARDS = [
  {
    id: 's-01',
    cat: '01 人物类',
    title: 'Describe a mentor, teacher, or leader who inspired you',
    covers: ['敬佩的老师/导师', '擅长沟通的人', '给你重要建议的人', '鼓励你克服困难的人'],
    cuePoints: [
      'Who this person is and how you knew them',
      'What personal qualities they have',
      'What specific feedback or help they gave you',
      'Explain why they had such a lasting impact on your mindset'
    ],
    vocabWords: ['compassion', 'genuine', 'feedback', 'foster', 'reinforce', 'mindset'],
    tenseTip: '介绍人物身份与习惯用一般现在时；回忆当时如何指导你务必切换一般过去时（gave / encouraged / pointed out）；总结至今影响可用现在完成时（has shaped）。',
    sampleEn: 'I would like to talk about my university project tutor, Dr. Lin, who genuinely reshaped my approach to problem-solving. I first met him two years ago when I was struggling with a demanding research report and felt quite overwhelmed. Unlike some strict instructors who cling to rigid templates, he always showed remarkable compassion and listened patiently to every rough idea. During our weekly tutorials, he never simply fixed my grammar; instead, he gave constructive feedback and asked sharp questions to foster independent thinking. That approach gradually reinforced my confidence and helped me shift from a passive mindset to a more analytical one. Whenever I hit a snag today, I still recall his calm advice to break complex tasks into manageable steps, which is why I admire him so deeply.',
    sampleZh: '我想谈谈我的大学课题导师林博士，他真诚地重塑了我解决问题的方式。我两年前第一次认识他，当时我正在为一份高难度的研究报告发愁，感到压力很大。不像某些固守僵化模板的严格老师，他总是展现出极大的同理心，耐心倾听每一个不成熟的想法。在每周辅导课上，他从不简单替我改语法，而是给出建设性反馈并提出犀利的问题来培养我的独立思考。这种做法逐渐巩固了我的自信，并帮我从被动心态转向更具分析性的思维。直到今天每当我遇到阻碍，依然会想起他建议把复杂任务拆分成可控步骤的冷静叮嘱，这也是我如此敬重他的原因。',
    part3: [
      {
        qEn: 'What qualities make a teacher or leader truly influential today?',
        qZh: '在当今时代，哪些品质能让一位老师或领导者真正具有影响力？',
        idea: '先给出两个核心词：genuine empathy + clear communication（真诚共情 + 清晰沟通），再对比“单向施压 (aggressive)”与“培养信任 (foster trust)”。'
      },
      {
        qEn: 'Can online platforms replace face-to-face mentoring in higher education?',
        qZh: '在线平台能在高等教育中取代面对面的导师指导吗？',
        idea: '采用平衡立场：网课在传递知识方面很高效（convenient），但面对面交流带来的即时反馈与情感支持难以完全替代。'
      }
    ]
  },
  {
    id: 's-02',
    cat: '02 科技应用',
    title: 'Describe a digital platform or app that helps you learn or work efficiently',
    covers: ['有用的手机应用/软件', '最近使用的在线工具', '帮你省时的科技产品', '改变学习方式的技术'],
    cuePoints: [
      'What the platform or app is and how you found it',
      'What core features it offers',
      'How you integrate it into your daily routine',
      'Explain why you find it more effective than traditional methods'
    ],
    vocabWords: ['platform', 'ubiquitous', 'integrate', 'sophisticated', 'accumulate', 'viable'],
    tenseTip: '描述软件功能用一般现在时（tracks / schedules / reminds）；讲当初怎么发现并开始用它用一般过去时（downloaded / started）。',
    sampleEn: 'A digital tool I rely on almost every day is a customized flashcard and cloud-sync web app I use for IELTS preparation. Nowadays, smartphones are ubiquitous, yet most apps just bombard learners with passive multiple-choice quizzes. By contrast, this lightweight platform uses a fairly sophisticated scheduling system that automatically brings back words I keep forgetting after three questions. I found it easy to integrate into my commuting routine because my progress syncs seamlessly between my laptop and my phone. Instead of cramming hundreds of words at once, I spend fifteen minutes on the subway typing spellings and listening to British pronunciation. Over just a few weeks, my active vocabulary has started to accumulate naturally, making it a genuinely viable alternative to carrying heavy paper notebooks everywhere.',
    sampleZh: '我几乎每天都依赖的一款数字工具，是一个用于备考雅思的定制闪卡与云同步网页应用。如今智能手机无处不在，但大多数应用只会用被动选择题轰炸学习者。相比之下，这个轻量平台采用了一套相当精密的排课系统，会在三题后自动把容易遗忘的词插队重测。我发现很容易把它融入通勤日常，因为我的进度能在笔记本和手机之间无缝同步。我不再一口气死记几百个词，而是在地铁上花十五分钟练习听音拼写和跟读英音。短短几周下来，我的积极词汇开始自然积累，使它成为替代随身携带厚重纸质笔记本的切实选择。',
    part3: [
      {
        qEn: 'Do people rely too much on digital devices for basic memory tasks today?',
        qZh: '现代人在基础记忆任务上是否过于依赖电子设备？',
        idea: '承认对电话号码/路线等日常记忆有所退化，但同时指出把机械记忆交给工具能释放精力去做更有创造力的思考（cognitive capacity）。'
      },
      {
        qEn: 'What are the main drawbacks of learning primarily through screens?',
        qZh: '主要通过屏幕学习有哪些主要弊端？',
        idea: '点出两个具体 drawback：注意力易被弹窗打断（interrupted focus）以及长期用眼/睡眠受影响。'
      }
    ]
  },
  {
    id: 's-03',
    cat: '03 城市变化',
    title: 'Describe a positive environmental or public space change in your city',
    covers: ['家乡的积极变化', '喜欢去的城市公园/公共场所', '政府改善环境的举措', '旧貌换新颜的地方'],
    cuePoints: [
      'Where this place is and what it used to look like',
      'What changes were made',
      'Who benefits from this transformation',
      'Explain how you feel about this improvement'
    ],
    vocabWords: ['reclaim', 'restoration', 'invest', 'grand', 'consumption', 'viable'],
    tenseTip: '描述过去旧工业区/荒地用 used to be / had been neglected；讲改造结果非常适合自然带出一般过去被动或现在完成被动（was transformed / has been reclaimed）。',
    sampleEn: 'A striking improvement in my hometown is the restoration of an old riverside freight yard into a vibrant public wetland park. Ten years ago, that entire riverbank used to be dusty and fenced off, with abandoned warehouses blocking the view. Fortunately, the municipal council decided to invest heavily in ecological cleanup and reclaim the polluted land for citizens. Today, instead of concrete walls, there are grand tree-lined walking trails, cycling paths, and solar-powered lamps stretching along the water. Because the park links directly to metro stations, it has also encouraged nearby residents to walk or cycle more, cutting short-distance fuel consumption. Every weekend, families gather there for picnics while elderly neighbors exercise in the shade, and the whole area feels far healthier and more welcoming than before.',
    sampleZh: '我家乡一处令人印象深刻的改善，是将一条老旧的河滨货运站修复成充满活力的公共湿地公园。十年前，整片河岸曾经尘土飞扬、被围栏封锁，废弃仓库挡住了视线。幸运的是，市政府决定大力投资生态清理，并将这片受污染的土地复垦归还给市民。如今，取而代之的不再是水泥墙，而是沿着水岸延伸的宏伟林荫步道、自行车道和太阳能路灯。由于公园直连地铁站，它还鼓励附近居民多步行或骑车，减少了短途燃料消耗。每逢周末，一家老小在那里野餐，老街坊在树荫下锻炼，整个片区比以前健康、宜居得多。',
    part3: [
      {
        qEn: 'Why is preserving green spaces becoming harder in rapidly growing cities?',
        qZh: '为什么在快速扩张的城市中保留绿地变得越来越难？',
        idea: '从土地成本与住房需求切入：财政压力（financial pressure）和人口涌入让开发商更倾向高密度商业楼宇而非短期不创收的公园。'
      },
      {
        qEn: 'Should governments prioritize public parks or expanding road networks?',
        qZh: '政府应该优先建设公共公园还是扩建道路网络？',
        idea: '用 Neither ... nor 过渡或强调平衡：单纯修路往往治标不治本，而投资公交+绿地更能提升长期宜居度。'
      }
    ]
  },
  {
    id: 's-04',
    cat: '04 挑战协作',
    title: 'Describe a difficult team project or challenge you overcame',
    covers: ['难忘的团队合作', '解决过的一个棘手问题', '一次有压力但有收获的经历', '学会新技能的经历'],
    cuePoints: [
      'What the task or challenge was',
      'What obstacles or conflicts emerged',
      'How you coordinated with others to solve it',
      'Explain what you learned from the experience'
    ],
    vocabWords: ['coordinate', 'desperate', 'conflict', 'proposal', 'compromise', 'reward'],
    tenseTip: '全程以一般过去时讲述故事主线（faced / argued / decided / delivered），最后用一般现在时总结收获（taught me / proves）。',
    sampleEn: 'Last autumn, I took part in a tight-deadline marketing competition where our four-person team nearly fell apart halfway through. At first, two teammates held completely opposite views on our core proposal, and intense time pressure quickly turned small disagreements into open conflict. With only three days left before submission, we were pretty desperate to find common ground. I stepped in to coordinate a short evening meeting where everyone listed their strongest data evidence on a shared whiteboard instead of arguing emotionally. Once we saw how well the two ideas complemented each other, we combined the strongest parts into one coherent plan and divided the remaining slides fairly. That experience rewarded us with second place, and more importantly, taught me how calm structure can turn friction into productive teamwork.',
    sampleZh: '去年秋天，我参加了一场时间紧迫的市场策划比赛，我们四人小组在中途差点散伙。起初，两位队友对核心提案抱有截然相反的看法，巨大的时间压力很快把小分歧变成了公开冲突。眼看距离提交只剩三天，我们急切地想找到共识。我出面协调了一次简短的晚间会议，让大家不再情绪化争吵，而是把各自最有力的论据数据列在共享白板上。一旦看清两个点子其实非常互补，我们便把各自最强的部分整合进一套连贯方案，并公平分工完成剩余幻灯片。那次经历不仅让我们拿了二等奖，更重要的是教会了我冷静的结构化沟通如何把摩擦转化为高效协作。',
    part3: [
      {
        qEn: 'Why do conflicts often emerge when people work in diverse teams?',
        qZh: '为什么人们在多元化团队中工作时经常出现冲突？',
        idea: '工作习惯、沟通风格与优先目标（distinct priorities）不同，如果缺乏协调机制就容易产生误解。'
      },
      {
        qEn: 'Is it better for a team leader to be decisive or collaborative?',
        qZh: '团队领导者是果断好，还是注重协作更好？',
        idea: '视情景而定（depends on the scenario）：日常规划需要协作集思广益，但危机或死线前需要果断拍板。'
      }
    ]
  },
  {
    id: 's-05',
    cat: '05 消费决策',
    title: 'Describe a time you resisted buying an expensive item and saved money',
    covers: ['一次理智消费决定', '存钱买某样东西的经历', '收到过的实用礼物/物品', '后悔或庆幸没买的东西'],
    cuePoints: [
      'What the item was and why you wanted it at first',
      'How expensive it was compared to your budget',
      'What made you rethink the purchase',
      'Explain how you felt afterward'
    ],
    vocabWords: ['luxury', 'intense', 'justify', 'alternative', 'uncertainty', 'regain'],
    tenseTip: '注意区分“当时的冲动”与“后来的理性评估”，可自然使用虚拟或对比句（I realized it was a luxury rather than a necessity）。',
    sampleEn: 'About six months ago, I almost spent a huge chunk of my savings on a flagship noise-cancelling headphone model that everyone online was praising. Watching sleek unboxing videos created an intense urge to upgrade right away, even though my existing earphones still worked perfectly fine. Before clicking the checkout button, I paused for a few days to weigh whether the high price was genuinely justified. Given some economic uncertainty around my upcoming study expenses, I realized it was clearly a luxury rather than a necessity. Instead, I bought a much simpler wired pair as a practical alternative and put the rest of the money into my exam fund. Skipping that impulse buy helped me regain a real sense of control over my budget, and I never regretted it once.',
    sampleZh: '大约半年前，我差点花掉一大笔积蓄去买一款网上人人夸赞的旗舰降噪耳机。看着精致的开箱视频让我产生了立刻升级的强烈冲动，尽管我现有的耳机依然完全好用。在点击结账前，我停下来冷静了几天，权衡这笔高昂花销是否真的合理。考虑到接下来学业开销的不确定性，我意识到它明显属于奢侈品而非必需品。相反，我买了一副简单得多的有线耳机作为实用替代，并把剩下的钱存进了考试基金。避开那次冲动消费让我重新找回了对预算的掌控感，而且我一次也没有后悔过。',
    part3: [
      {
        qEn: 'Why do young consumers often spend beyond their means nowadays?',
        qZh: '为什么如今年轻消费者经常超前或超额消费？',
        idea: '双驱动：社交媒体同辈比较（peer pressure）+ 无处不在的一键信贷与分期免息营销。'
      },
      {
        qEn: 'Should financial literacy be taught as a compulsory subject in high school?',
        qZh: '高中是否应当把金融素养作为必修课？',
        idea: '强烈支持：学会做预算、理解复利和借贷风险（default risk）比单纯刷题更贴近成年生活。'
      }
    ]
  },
  {
    id: 's-06',
    cat: '06 观点媒介',
    title: 'Describe an article, documentary, or talk that changed your perspective',
    covers: ['让你印象深刻的文章/纪录片', '改变你看法的一件事', '学到新知识的一次经历', '想向朋友推荐的节目'],
    cuePoints: [
      'What the documentary or article was about',
      'When and where you watched or read it',
      'What surprising evidence or analogy it presented',
      'Explain how it changed your everyday behavior'
    ],
    vocabWords: ['analogy', 'demonstrate', 'evidence', 'conviction', 'distinct', 'embrace'],
    tenseTip: '转述文章/纪录片里的客观内容可用一般现在时（demonstrates / uses），讲自己当时的感受与随后的改变用一般过去时。',
    sampleEn: 'Last winter, I watched a short science documentary about urban heat islands that completely changed how I view city architecture. I came across it late one evening when I was browsing for environmental topics. Rather than throwing dry statistics at viewers, the presenter used a vivid analogy, comparing dark asphalt streets to giant radiators that trap heat long after sunset. Infrared drone footage clearly demonstrated a five-degree gap between concrete blocks and tree-shaded avenues just two streets apart. Backed by such visual evidence, the film left me with a firm conviction that small neighborhood choices genuinely matter. Since watching it, I have actively embraced greener daily habits, like supporting local tree-planting drives and choosing shaded bike routes instead of cabs.',
    sampleZh: '去年冬天，我看了一部关于城市热岛效应的短篇科学纪录片，它彻底改变了我对城市建筑的看法。那是某天深夜我浏览环保话题时偶然刷到的。主讲人没有用枯燥的统计数字轰炸观众，而是作了一个生动的类比：把深色柏油马路比作太阳落山后依然锁住热量的巨大暖气片。无人机红外画面清晰地展示了仅隔两条街的水泥街区与林荫大道之间高达五度的温差。在如此直观的证据支撑下，这部片子让我坚信微小的社区选择确实很重要。看完之后，我开始积极践行更绿色的日常习惯，比如支持社区植树活动，以及选择林荫骑行路线代替打车。',
    part3: [
      {
        qEn: 'How can people tell whether an online news article is reliable or biased?',
        qZh: '人们如何判断一篇网络新闻文章是可靠的还是带有偏见的？',
        idea: '用 distinguish fact from opinion + 检查是否有具体来源与独立数据（verified evidence）作支撑。'
      },
      {
        qEn: 'Do short videos help or harm deep public understanding of complex issues?',
        qZh: '短视频对公众深入理解复杂议题是有帮助还是有伤害？',
        idea: '双面分析：能直观科普（vivid analogies），但过度压缩时长也容易简化复杂因果。'
      }
    ]
  },
  {
    id: 's-07',
    cat: '07 日常习惯',
    title: 'Describe a daily habit you changed to improve your focus or health',
    covers: ['一个好习惯', '你想保持的日常作息', '提高专注力的方法', '克服拖延或坏习惯的经历'],
    cuePoints: [
      'What habit you decided to change',
      'Why your old routine was problematic',
      'What practical steps you took to maintain the new habit',
      'Explain the positive results you noticed'
    ],
    vocabWords: ['rigid', 'linger', 'performance', 'interrupted', 'maintain', 'commitment'],
    tenseTip: '对比今昔习惯非常适合用 used to（过去常常）与如今的坚持（now I maintain... / has improved），注意区分 be used to doing。',
    sampleEn: 'A small routine change that boosted both my sleep and daytime focus was banning my phone from my bedroom at night. Previously, I used to scroll through short clips right up until midnight, which left my mind buzzing and caused interrupted sleep. Even when I tried to sleep early, stress from work messages seemed to linger well past one a.m. Instead of setting a rigid rule I could never keep, I started placing my charger in the living room and switching to a physical alarm clock. Maintaining that boundary took real commitment during the first week, yet within a fortnight my morning energy and study performance improved noticeably. Now I feel far sharper during early study sessions without needing extra coffee.',
    sampleZh: '一个既改善了我睡眠又提升了白天专注力的小习惯改变，就是晚上禁止手机进卧室。以前我常常刷短视频刷到半夜，搞得大脑嗡嗡作响、睡眠断断续续。就算我想早睡，工作消息带来的压力似乎也会一直盘旋到凌晨一点以后。我没有定一个根本守不住的死板规矩，而是开始把充电器放在客厅，换回实体闹钟。第一周坚持这个界限确实需要很大的毅力，但两周内我早晨的精力和学习表现就明显改善了。现在我在早间学习时段头脑清醒得多，甚至不需要额外喝咖啡。',
    part3: [
      {
        qEn: 'Why do people often fail to maintain new healthy habits?',
        qZh: '为什么人们常常无法坚持新的健康习惯？',
        idea: '目标定得太极端僵化（overly rigid），或者忽略了环境设计（environment triggers）与即时正反馈。'
      },
      {
        qEn: 'Should companies limit work emails outside regular office hours?',
        qZh: '公司是否应该限制下班时间之外的工作邮件？',
        idea: '赞成设立合理边界：长期被打断的休息（interrupted rest）会降低次日专注度，反而不利于长期产出。'
      }
    ]
  },
  {
    id: 's-08',
    cat: '08 社会交通',
    title: 'Describe an ideal public transport policy or city improvement you support',
    covers: ['你赞成的一项公共政策', '解决交通拥堵的好办法', '让城市更宜居的建议', '环保相关的生活举措'],
    cuePoints: [
      'What the policy or improvement is',
      'Which urban problem it targets',
      'How it works in practice',
      'Explain why you think it is worth adopting widely'
    ],
    vocabWords: ['proposal', 'coordinate', 'viable', 'consumption', 'embrace', 'justify'],
    tenseTip: '讨论“假想或未来推行的好政策”时，可以自然带入条件句与情态动词（if cities coordinated..., commuters would embrace...）。',
    sampleEn: 'A city policy I strongly support is integrating metro, bus, and bike-sharing tickets into a single affordable monthly pass. In many fast-growing cities, commuters avoid public transit not because they love sitting in traffic, but because transferring between separate operators feels expensive and inconvenient. Under this unified proposal, municipal transit agencies would coordinate schedules and apply one seamless fare cap across every route. Once switching becomes effortless and economically viable, far more office workers would embrace low-carbon commuting instead of driving solo. Although upgrading ticketing software requires upfront public spending, lower road congestion and reduced fuel consumption easily justify the investment. In my view, making green choices convenient is the smartest way to transform urban travel.',
    sampleZh: '我非常支持的一项城市政策，是将地铁、公交和共享单车车票整合成一张价格亲民的通用月卡。在许多快速发展的城市里，通勤者不愿坐公共交通并不是因为喜欢堵在路上，而是因为在不同运营商之间换乘既贵又不方便。在这一统一方案下，市政交通部门会协调时刻表，并在所有线路上实行统一的票价封顶。一旦换乘变得毫不费力且经济可行，更多上班族就会欣然选择低碳通勤而非独自开车。尽管升级票务系统需要前期公共开支，但更低的道路拥堵和减少的燃料消耗完全能够证明这笔投资的合理性。在我看来，让绿色选择变得方便，正是改变城市出行的最聪明办法。',
    part3: [
      {
        qEn: 'How can governments persuade car owners to switch to public transport?',
        qZh: '政府如何说服私家车主改乘公共交通？',
        idea: '胡萝卜+大棒：一方面提升公交准点率与换乘便利（carrot），另一方面在市中心收拥堵费（stick），把收入反哺公交补贴。'
      },
      {
        qEn: 'Will electric private cars alone solve urban traffic problems?',
        qZh: '单靠电动私家车能解决城市交通问题吗？',
        idea: '明确否定：电动车虽能减少尾气排放，但占据的道路空间与普通汽车一样，依然需要高效的轨道交通。'
      }
    ]
  }
];
