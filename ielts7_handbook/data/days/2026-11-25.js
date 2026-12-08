export default {
  id: '2026-11-25',
  monthLabel: '2026 · NOV',
  dayNum: '25',
  dateFull: '2026年11月25日',
  title: '非谓语动词全解：动名词、固定搭配与分词实战',
  subtitle: 'Non-Finite Verbs Deep Dive · Gerunds, Collocations & Participles Mastery',
  tags: ['最新精校 5 页', '动名词 4 大功能 + 17 组搭配', '分词 4 大功能 + 时态语态'],
  isLatest: false,
  ironLaw: '<mark class="ielts-alert">一个简单句只能有一个谓语动词</mark>（唯一主角核心动作），其余所有动作必须变成非谓语动词：想当<mark class="ielts-core">名词（主角/宾语）</mark>就变<strong>动名词 doing</strong>；想当<mark class="ielts-core">滤镜（定语）或背景板（状语）</mark>就变<strong>分词（主动 doing / 被动 done）</strong>；介词 <code>to</code> 后<mark class="ielts-alert">必接 doing</mark>！',

  module1: {
    vocabGroups: [
      {
        title: '动名词核心固定搭配全表（17 组）',
        note: '全量精校动词 + doing 与短语结构 + doing；深墨蓝星标为雅思写作/口语最高频必背结构。',
        items: [
          { word: 'admit doing', pos: 'v. + doing', meaning: '承认做某事', mnemonic: 'ad+mit(送)→把锅认领进来=承认', collocation: 'admit making a mistake' },
          { word: 'avoid doing', pos: 'v. + doing', meaning: '避免做某事', mnemonic: 'a+void(空)→绕开走空路=避免', collocation: 'avoid suffering from stress', priority: true },
          { word: 'consider doing', pos: 'v. + doing', meaning: '考虑做某事', mnemonic: 'con+sider(星星)→观星思索=考虑', collocation: 'consider extending the project', priority: true },
          { word: 'delay doing', pos: 'v. + doing', meaning: '推迟做某事', mnemonic: 'de(下)+lay(放)→先放下晚点做=推迟', collocation: 'delay making a judgment' },
          { word: 'enjoy doing', pos: 'v. + doing', meaning: '享受做某事', mnemonic: 'en(使)+joy(快乐)→沉浸快乐=享受', collocation: 'enjoy reading / watching movies' },
          { word: 'finish doing', pos: 'v. + doing', meaning: '完成做某事', mnemonic: 'fin(结束)+ish→画上终点线=完成', collocation: 'finish collating the results' },
          { word: 'give up doing', pos: 'v. phr. + doing', meaning: '放弃做某事', mnemonic: '举手投降交上去(up)=放弃', collocation: 'give up trying' },
          { word: 'imagine doing', pos: 'v. + doing', meaning: '想象做某事', mnemonic: 'image(画面)+ine→脑中造画面=想象', collocation: 'imagine living without technology' },
          { word: 'practise doing', pos: 'v. + doing', meaning: '练习做某事（英式动词 practise，名词 practice）', mnemonic: '动词s像蛇爱动，名词c像静止圆', collocation: 'practise speaking fluently' },
          { word: 'suggest doing', pos: 'v. + doing', meaning: '建议做某事', mnemonic: 'sug(下)+gest(带)→暗暗递点子=建议', tip: '注意：接从句用 suggest that sb. (should) do', collocation: 'suggest reducing fuel consumption', priority: true },
          { word: 'be worth doing', pos: 'adj. + doing', meaning: '值得做（主动形式表被动含义）', mnemonic: 'worth(价值)→有价值配doing表被动', tip: '注意：主动表被动，直接接 doing', collocation: 'be worth examining carefully', priority: true },
          { word: 'can’t help doing', pos: 'v. phr. + doing', meaning: '忍不住做某事', mnemonic: 'help=控制不住自己→情不自禁', collocation: 'can’t help lamenting' },
          { word: 'feel like doing', pos: 'v. phr. + doing', meaning: '想要做某事', mnemonic: 'like是介词“像”→感觉想做接doing', collocation: 'feel like taking a break' },
          { word: 'look forward to doing', pos: 'prep. to + doing', meaning: '期待做某事（to 为介词）', mnemonic: '向前看(to朝向)某事→介词to+doing', collocation: 'look forward to receiving feedback', priority: true },
          { word: 'be used to doing', pos: 'prep. to + doing', meaning: '习惯于做某事（区别于 used to do 过去常常）', mnemonic: '有be表状态“习惯了”→介词to+doing', collocation: 'be used to working under stress', priority: true },
          { word: 'devote ... to doing', pos: 'prep. to + doing', meaning: '致力于做某事（to 为介词）', mnemonic: 'de+vote(发誓)→献身于某事(to+doing)', collocation: 'devote resources to reclaiming land', priority: true },
          { word: 'It’s no use / good doing', pos: '形式主语结构', meaning: '做……没用 / 没好处', mnemonic: 'It占主角位，真主语doing放后面', collocation: 'It is no use crying over spilt milk.' }
        ]
      }
    ],
    sentences: [
      { num: '01', group: '动名词作主语', text: 'Swimming is a good form of exercise.', trans: '游泳是一种很好的锻炼方式。', tip: '注意：form 名词“形式”；动名词作主语谓语用单数 is' },
      { num: '02', group: '动名词作主语', text: 'Learning without thinking is useless.', trans: '学而不思则罔（只学习不思考是没有用的）。', note: '单个动名词短语作主语，谓语动词用单数 is。' },
      { num: '03', group: '形式主语 It', text: 'It is no use crying over spilt milk.', trans: '覆水难收（为打翻的牛奶哭泣没有用）。', note: '形式主语 It 后置动名词，[[*It is no use / good + doing]] 为高频固定句型。', alert: true, alertTag: '动名词固定句型' },
      { num: '04', group: '形式主语 It', text: 'It is worthwhile visiting this museum.', trans: '参观这座博物馆是值得的。', tip: '注意：worthwhile 后可接 visiting 或 to visit，句首 It 大写' },
      { num: '05', group: '宾语 / 表语 / 定语', text: 'I enjoy reading. / She is good at playing the piano. / My favorite hobby is collecting stamps. / a swimming pool (= a pool for swimming)', trans: '我喜欢阅读。 / 她擅长弹钢琴。 / 我最喜欢的爱好是集邮。 / 一个游泳池（供游泳用的池子）。', note: '动名词作前置定语表“用途/功能”，区别于现在分词表“正在进行”。' },
      { num: '06', group: '动名词时态语态', text: '一般主动：I enjoy watching movies. ｜ 一般被动：He hates being laughed at. ｜ 完成主动：I regret having told her the secret. (= I regret telling her the secret.) ｜ 完成被动：He was proud of having been elected chairman.', trans: '我喜欢看电影。 ｜ 他讨厌被人嘲笑。 ｜ 我后悔把秘密告诉了她。 ｜ 他为自己曾当选主席而感到自豪。', note: '注意完成被动结构 [[*having been done]]（having 后必接 been）。', alert: true, alertTag: '完成被动重点' },
      { num: '07', group: '分词作定语 / 表语', text: 'This is an interesting story. / The man standing by the window is my teacher. (= who is standing...) / The news is disappointing. / I was disappointed with the news.', trans: '这是一个有趣的故事。 / 站在窗边的那位男士是我的老师。 / 这个消息令人失望。 / 我对这个消息感到失望。', note: '单个分词前置；分词短语后置，相当于省略关系代词和 be 动词的定语从句。' },
      { num: '08', group: '分词作宾语补足语', text: '感官动词：I saw him crossing the street.（动作正在进行）vs. I saw him cross the street.（动作全过程）｜ 使役动词：I can’t have you doing that. / He had his hair cut yesterday.', trans: '我看见他正在过马路 vs. 我看见他过了马路。 ｜ 我不能容忍你那样做。 / 他昨天理了发。', note: '口语 & 写作高频：[[!have sth. done]]（让某事被做 / 找人做某事，如 had his hair cut）。', alert: true, alertTag: '感官/使役必考' },
      { num: '09', group: '分词作时间状语', text: 'Hearing the news, they all jumped with joy.', trans: '听到这个消息，他们都高兴得跳了起来。', tip: '注意：逻辑主语 they 与 Hearing 保持一致' },
      { num: '10', group: '分词作原因状语', text: 'Being sick, I stayed at home.', trans: '因为生病了，我待在了家里。', tip: '注意：叙述过去具体事件，主句用一般过去时 stayed' },
      { num: '11', group: '分词作条件状语', text: 'Used properly, this tool can be very helpful. (= If it is used properly)', trans: '如果使用得当，这个工具会非常有帮助。', note: '[[!逻辑主语一致红线]]：this tool 与 use 为被动关系，句首用过去分词 [[*Used]]。', alert: true, alertTag: '逻辑主语红线' }
    ],
    grammar: [
      {
        title: '筑基课 1｜动名词（= 穿名词外衣的动词，让动作能当主角或宾语）时态与语态',
        ieltsAlert: '雅思大作文“动作当主语” & 介词 to + doing 必考公式',
        summary: '基本形式为动词 -ing，在句中起<strong>名词作用</strong>（作主语、动词/介词宾语、表语、表用途的定语）。',
        table: {
          headers: ['时态', '主动语态', '被动语态（核心公式）', '大白话时间关系'],
          rows: [
            ['一般式', 'doing', '[[*being done]]（= 正在被做）', '动作与主句谓语同时发生或之后发生'],
            { cells: ['完成式', '[[*having done]]（= 已经做完）', '[[!having been done]]（= 既先发生又是“被做”）', '动作在主句谓语之前已经发生（[[!having 后必接 been]]）'], alert: true }
          ]
        },
        examWarning: '① 单个动名词短语作主语时，谓语动词永远用<mark class="ielts-alert">单数</mark>（如 <em>Devoting effort to this is vital</em>）；② <code>look forward to / be used to / devote...to</code> 中的 <code>to</code> 是介词，后接动词<mark class="ielts-alert">必须变 doing</mark>！'
      },
      {
        title: '筑基课 2｜现在分词（= 主动/进行滤镜）vs. 过去分词（= 被动/完成滤镜）核心对比',
        ieltsAlert: '雅思阅读长难句后置定语 & 口语情感词防混区',
        summary: '分词是<strong>穿形容词和副词外衣的动词</strong>，主要充当定语（名词滤镜）、表语（贴标签）、宾补（意思补全）与状语（句首/句尾背景板）。',
        table: {
          headers: ['对比维度', '现在分词（doing）', '过去分词（done）'],
          rows: [
            ['构成形式', '动词 -ing（doing, making）', '规则动词 -ed（worked, asked）；不规则动词第三态（done, made）'],
            { cells: ['核心语态', '[[*主动]]', '[[!被动 或 完成]]'], alert: true },
            ['时间关系', '进行 或 与谓语动词同时发生', '完成 或 在谓语动词之前发生'],
            { cells: ['情感类动词', '[[*令人……的（描述事物特性）]]：a boring book / an exciting game', '[[?感到……的（描述人的感受）]]：a bored reader / the excited fans'], alert: true },
            ['状态对比例词', 'a falling leaf（正在飘落的叶子）', 'a fallen leaf（已经落在地上的叶子）']
          ]
        },
        examWarning: '雅思口语 Part 2 描述经历时切忌混用 <code>-ing / -ed</code> 情感词：修饰人用 <code>excited / interested / disappointed</code>，修饰物/事件用 <code>exciting / interesting / disappointing</code>！'
      },
      {
        title: '筑基课 3｜分词作状语（= 放在句首/句尾交代背景的动作）铁律 & 时态语态总表',
        ieltsAlert: '雅思写作 GRA 7.5+ 核心利器 · 严防垂悬分词扣分',
        summary: '黄金原则：<strong>分词的逻辑主语必须是句子的主角（主语）</strong>；通常放在句首或句尾，用逗号与主句隔开。',
        table: {
          headers: ['时态', '现在分词（主动）', '过去分词 / 被动式（被动）'],
          rows: [
            ['一般式', '[[*doing]]（与主句动作同时发生）', '[[*done / being done]]（表被动状态或正在被做）'],
            { cells: ['完成式', '[[*having done]]（先于主句动作完成）', '[[!having been done]]（先于主句动作且已被完成）'], alert: true }
          ]
        },
        examWarning: '把分词放句首时务必核对逗号后的主语！若写 <em>Used properly, we can apply this tool</em> 即属<mark class="ielts-alert">垂悬分词病句</mark>（因为被用的是 tool，不是 we）；必须改为 <em>Used properly, this tool...</em>！'
      }
    ]
  },

  module2: {
    meaningGuides: [
      { word: 'practise vs. practice', core: '英式：practise (v.) / practice (n.)；美式：动名皆为 practice', tip: '雅思写作保持英式或美式全文统一即可，推荐英式 <code>practise doing</code>。' },
      { word: 'be used to doing vs. used to do', core: 'be used to doing = 习惯于做（to 为介词）；used to do = 过去常常做（现在不了）', tip: '口语 Part 1/2 必考高频辨析：I used to live in a small town, but now I am used to living in a metropolis.' },
      { word: 'be worth doing vs. worthwhile', core: 'be worth + doing（主动表被动）；It is worthwhile + doing / to do', tip: '例：The proposal is well worth considering（简洁高级）。' },
      { word: 'having been done', core: '完成被动式标准结构（动名词 & 分词通用）', tip: '用于强调动作先于主句且主语为被动承受者，是雅思写作 7.5 分高级结构。' }
    ],
    collocations: [
      { phrase: 'devote substantial funding to doing', meaning: '将大量资金投入到……中', context: '雅思大作文政府类万能 7 分搭配（to 为介词）' },
      { phrase: 'be well worth examining / considering', meaning: '非常值得审查 / 考虑', context: '大作文引出观点或让步段地道句型' },
      { phrase: 'look forward to receiving feedback', meaning: '期待收到反馈', context: '雅思 G 类书信 / 学术邮件标准结尾' },
      { phrase: 'avoid falling into a rigid mindset', meaning: '避免陷入僵化思维', context: '联动核心词 + 动名词高频搭配' },
      { phrase: 'having been assessed thoroughly', meaning: '在经过彻底评估之后', context: '完成被动分词状语，大小作文 7.5 分利器' },
      { phrase: 'used properly / implemented effectively', meaning: '若使用得当 / 若有效实施', context: '过去分词作条件状语高分模板' }
    ],
    paraphrases: [
      { source: 'devote resources to doing', target: 'allocate funds to doing / invest heavily in doing', category: '写作同替' },
      { source: 'avoid doing', target: 'refrain from doing / steer clear of doing', category: '写作升级' },
      { source: 'delay doing', target: 'postpone doing / defer doing', category: '阅读同替' },
      { source: 'give up doing', target: 'abandon / cease doing', category: '写作升级' },
      { source: 'be worth doing', target: 'merit consideration / justify doing', category: '写作升级' },
      { source: 'a good form of exercise', target: 'an effective type of physical activity', category: '口语/写作' }
    ]
  },

  module3: {
    intro: '将今日核心【动名词 + 分词状语/定语（含完成式与被动式）】与高频词汇（<code>initial appraisal, fuel consumption, rigid mindset, foster trust, shrink</code>）深度融合，打造 2 句雅思写作 Task 2 与口语 Part 3 的 7.0+ 满格示范句。',
    upgrades: [
      {
        badge: 'Writing Task 2 · 能源政策（完成被动分词 + 动名词短语）7.0+ 示范',
        original: 'The report contained a strong argument for reducing fuel consumption. Used properly, this technique can be very helpful.',
        upgraded: 'Having been thoroughly examined in an initial appraisal, the new technique for reducing fuel consumption is well worth applying on a wider scale, potentially shrinking urban emissions by a substantial margin.',
        translation: '在初步评估中经过彻底审查后，这项旨在减少燃料消耗的新技术非常值得在更大范围内推广应用，有望大幅削减城市碳排放。',
        breakdown: [
          { role: '完成被动分词作状语（= 句首交代“先被审查完”的背景动作）', text: 'Having been thoroughly examined in an initial appraisal,', tone: 'indigo' },
          { role: '主干（介词 + 动名词滤镜 + be worth doing）', text: 'the new technique for reducing fuel consumption is well worth applying on a wider scale,', tone: 'slate' },
          { role: '现在分词作结果状语（= 顺带带来的自然结果）', text: 'potentially shrinking urban emissions by a substantial margin', tone: 'forest' }
        ],
        band7Tip: '一箭三雕：① 用 <code>Having been examined</code> 巩固完成被动式；② 嵌入 <code>be worth applying</code> 主动表被动；③ 句尾用现在分词 <code>shrinking</code> 表自然结果，逻辑主语完全一致，直冲 GRA 7.5+。'
      },
      {
        badge: 'Speaking Part 3 / Writing Task 2 · 职场与思维（动名词作主语 + 过去分词条件状语）7.0+ 示范',
        original: 'In a stressful setting, a rigid mindset can lead to conflict. A good leader fosters trust and reinforces positive behavior.',
        upgraded: 'Devoting genuine effort to fostering trust rather than clinging to a rigid mindset is essential for modern leaders; implemented consistently, meaningful feedback can transform a stressful setting into a collaborative workplace.',
        translation: '将真诚的努力投入到培养信任中，而非固守僵化思维，对现代领导者至关重要；只要持续落实，有意义的反馈就能把高压环境转化为协作型职场。',
        breakdown: [
          { role: '动名词短语作主语（= 穿名词外衣的动作当主角，谓语用单数 is）', text: 'Devoting genuine effort to fostering trust rather than clinging to a rigid mindset', tone: 'indigo' },
          { role: '主句表语（= 给主角贴标签）', text: 'is essential for modern leaders;', tone: 'slate' },
          { role: '过去分词作条件状语（= 句首交代“如果被持续落实”的背景）', text: 'implemented consistently,', tone: 'burgundy' },
          { role: '分号后主干（主角 + 核心动作）', text: 'meaningful feedback can transform a stressful setting into a collaborative workplace', tone: 'forest' }
        ],
        band7Tip: '精准呈现 <code>devote ... to doing</code>（介词 to 后接 fostering）、动名词作主语配单数谓语 <code>is</code>、以及 <code>implemented consistently</code>（过去分词表被动条件），完美展示 7.0 分语法多样性。'
      }
    ]
  },

  module4: {
    takeaways: [
      '<strong>动名词 vs. 分词本质分水岭</strong>：同为 <code>doing</code>，动名词是<strong>“穿动词外衣的名词”</strong>（作主/宾/表/表用途定语），分词是<strong>“穿动词外衣的形容词/副词”</strong>（作定/表/补/状）。',
      '<strong>四大核心结构铁律</strong>：① 动名词作主语谓语用<strong>单数</strong>；② <code>look forward to / be used to / devote...to</code> 中的 <code>to</code> 是<strong>介词</strong>，后接 <code>doing</code>；③ 完成被动式唯一标准为 <code>having been done</code>。',
      '<strong>分词状语“主语一致”铁律</strong>：把分词短语放句首时，逗号后主句的第一个主语必须是该分词动作的发出者（主动用 <code>doing</code>）或承受者（被动用 <code>done</code>）。'
    ],
    pitfalls: [
      { title: '雷区 1：严防垂悬分词（逻辑主语必须一致）', detail: '句首分词的动作发出者必须与主句主语严格同一。<mark class="ielts-alert">规范示范</mark>：<em>Walking down the street, I noticed a tall building.</em>（主语 I 发出 Walking）。', critical: true },
      { title: '雷区 2：介词 to 后必须接动名词 doing', detail: '<code>look forward to / be used to / devote...to / object to / contribute to</code> 中的 <code>to</code> 全是介词，<mark class="ielts-alert">后接动词一律用 doing</mark>（如 <em>look forward to hearing</em>）。', critical: true },
      { title: '雷区 3：完成被动式与不规则三态精准记忆', detail: '牢记完成被动式 <code>having been done</code>（<code>having</code> 后接过去分词 <code>been</code>）；同时牢记 <code>shrink - shrank - shrunk</code> 以及 <code>be worth doing</code> 主动表被动。' }
    ],
    quiz: [
      { q: '填空：______ (hear) the exciting news, they all jumped with joy and looked forward to ______ (celebrate) it.', a: 'Hearing; celebrating（主动时间状语用 Hearing；look forward to 后接动名词 celebrating）' },
      { q: '填空：______ (train) thoroughly for months, the team was finally ready, and it is no use ______ (complain) now.', a: 'Having been trained; complaining（完成被动分词状语；It is no use doing）' },
      { q: '选句：以下哪句不存在逻辑主语不一致？ A. Used properly, this new technique can reduce fuel consumption. / B. Used properly, we can use this new technique to reduce fuel consumption.', a: 'A（Used 的逻辑主语必须是被动承受者 this new technique，而不是 we）' }
    ],
    nextPreview: '下节筑基课预告：<strong>独立主格结构（Absolute Construction）</strong>——当分词短语有自己独立的逻辑主语、与主句主语不一致时，用“名词/代词 + doing/done”优雅破局！'
  }
};
