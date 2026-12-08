// Pre-course overview notes dataset (extensible across all 5 recorded overview lessons).
// Strictly purified standard English + concise Chinese study notes.

export const overviewMeta = {
  title: '雅思 6.5–7.0 首考开课前总览笔记',
  subtitle: '羊驼雅思 7 分直播畅学班（2026/12/7 期）· 听说读写概述精校整合版',
  targetBadge: '首考目标 6.5–7.0',
  updatedDate: '2026-12-07',
  lessonStatus: [
    { id: 'speaking-1', label: '口语概述 1', status: 'done', note: '已收录' },
    { id: 'speaking-2', label: '口语概述 2', status: 'pending', note: '待整合' },
    { id: 'writing', label: '写作概述', status: 'pending', note: '待整合' },
    { id: 'listening', label: '听力概述', status: 'pending', note: '待整合' },
    { id: 'reading', label: '阅读概述', status: 'pending', note: '待整合' }
  ],
  week1Schedule: [
    { day: '周二 12/8', topic: '阅读 1：长难句理解' },
    { day: '周三 12/9', topic: '口语 1：Part 1 基本答题思路和框架' },
    { day: '周四 12/10', topic: '写作 1：议论文写作基础' },
    { day: '周五 12/11', topic: '听力 1：考题重难点 + 数字字母基本功' }
  ]
};

export const overviewChapters = [
  {
    id: 'speaking-1',
    num: '01',
    badge: '口语概述 1 · Speaking Overview',
    title: '雅思口语概述 1：考试全貌、评分分水岭与高分词块',
    subtitle: '首考 6.5–7.0 视角 · 从“摸清规则与避坑”到“直接可抄的高分表达”',
    coreTakeaway:
      '口语四项评分标准完全等权（各占 25%）。首考冲 6.5–7.0 的核心不是堆砌生僻大词，而是：中等匀速流畅表达 + 零低级语法失误 + 地道固定搭配与灵活转述 + 清晰饱满的语音语调。',
    sections: [
      {
        type: 'table',
        num: 'Part 01',
        accent: 'indigo',
        title: '考试全貌与三部分作战表（总时长 14–15 分钟）',
        enTitle: 'Exam Structure & Pacing',
        columns: [
          { header: '环节', key: 'stage', width: '16%' },
          { header: '时长与题量', key: 'timing', width: '20%' },
          { header: '考察重点', key: 'focus', width: '24%' },
          { header: '首考实操策略', key: 'strategy', width: '40%' }
        ],
        rows: [
          {
            stage: '热身 (Warm-up)',
            timing: '约 1 分钟 · 核验身份与寒暄',
            focus: '确认身份，进入对话状态（不计分）',
            strategy: '不计入成绩，保持放松微笑；声音清晰洪亮（clear and loud），主动开麦适应节奏。'
          },
          {
            stage: 'Part 1 日常问答',
            timing: '4–5 分钟 · 3 个日常话题，约 12 题',
            focus: '个人生活经验、日常喜好与简短理由',
            strategy: '每题约 30 秒（4–5 句）。直给核心回答 + 1–2 个理由或具体小例子，不拖沓也不只答一句。'
          },
          {
            stage: 'Part 2 个人陈述',
            timing: '3–4 分钟 · 1 分钟准备 + 1–2 分钟独白',
            focus: '人物 / 地点 / 物品 / 事件四大类话题的连贯叙述能力',
            strategy: '领到任务型答题卡（task card）与草稿纸后不写整句：先写大写 ED 提醒过去时；挑 1–2 个提示小问深挖，不必四问平均分配；满 2 分钟被考官打断属正常。'
          },
          {
            stage: 'Part 3 双向讨论',
            timing: '3–5 分钟 · 紧扣 Part 2 话题延伸追问',
            focus: '抽象思辨、社会现象对比与观点论证能力',
            strategy: '视角立刻从“我（个人）”切到“群体/社会”。卡壳时最稳的破题法：按人群或年龄拆分讨论（如 parents vs. children，elderly vs. young people）。'
          }
        ]
      },
      {
        type: 'criteriaGrid',
        num: 'Part 02',
        accent: 'forest',
        title: '四大评分标准（各占 25%）与 5 → 6 → 7 分水岭',
        enTitle: '4 Equal Band Descriptors',
        cards: [
          {
            code: 'FC',
            name: 'Fluency and Coherence · 流利度与连贯性',
            accent: 'indigo',
            band5Trap: '频繁卡顿、反复自我纠正（self-correction），或死记硬背单一连接词（满篇 and / so / because）。',
            band6to7Key: '能自然说出较长话语且不明显吃力；允许“思考内容”的短暂停顿，但尽量减少“找词/找语法”的卡壳；灵活切换因果、转折、递进、举例连接词。'
          },
          {
            code: 'LR',
            name: 'Lexical Resource · 词汇资源',
            accent: 'forest',
            band5Trap: '误把高分等同于堆砌生僻大词或满嘴习语——低频词（less common words）与习语只是“调味料”，全场自然用到 3–4 个即可，用错语境反扣分。',
            band6to7Key: '优先积累固定搭配（collocation）与 5 种同义转述（paraphrase）；注重词的感情色彩（褒贬得体）与话题词汇的广度、准确度。'
          },
          {
            code: 'GRA',
            name: 'Grammatical Range and Accuracy · 语法多样性与准确性',
            accent: 'plum',
            band5Trap: '中国考生最常丢分的 4 类低级错误：三单漏 -s、主谓一致出错、时态乱跳（尤其 Part 2 讲过去事忘用过去时）、人称代词 he / she 混用。',
            band6to7Key: '简单句与复杂句（从句、被动语态、虚拟语气、倒装、强调句等）自然混搭；先消灭基础低级错，比硬拗高难句更稳提分。'
          },
          {
            code: 'PR',
            name: 'Pronunciation · 发音',
            accent: 'amber',
            band5Trap: '元音发得扁而急、单词重音错位、全篇平读无起伏（像机器人），导致考官听辨费力。',
            band6to7Key: '打牢 6 大特征：元音饱满（分清长短音/双元音）、单词重音、句子重音、连读（turn it on / not at all）、失去爆破（good friend）、抑扬顿挫语调；底线是 Clear and loud。'
          }
        ]
      },
      {
        type: 'faqPitfalls',
        num: 'Part 03',
        accent: 'burgundy',
        title: '首考高频 3 问（FAQ）& 3 大考场避坑指南',
        enTitle: 'High-Frequency FAQs & Pitfalls',
        faqs: [
          {
            q: 'Q1：口音重要吗？带中式口音会扣分吗？',
            a: '不会。官方考官明确表示不偏爱英音或美音，中式口音本身不扣分；真正影响分数的是两点：① 可理解度（考官能否轻松听懂）；② 语音语调能否自然传达情绪与态度。'
          },
          {
            q: 'Q2：考试时没听懂考官的问题怎么救场？',
            a: '① 全部环节都可礼貌询问某个生词词义；② Part 1 可请考官重复一遍；③ Part 2 可请简短解释题卡单词，但不能换题；④ Part 3 可请重复、澄清甚至换种说法。宁可礼貌确认也不硬答跑题，但注意不要题题都问。'
          },
          {
            q: 'Q3：机经（题库）怎么使用最省力？',
            a: '雅思口语每 4 个月换一次题（1–4 月、5–8 月、9–12 月），换题月约更换一半题目。羊驼雅思 APP 会标注当季新题与保留题，按当季题库归类准备最省力。'
          }
        ],
        pitfalls: [
          {
            title: '避坑 1 · 别把元音吞掉或发扁',
            detail: '长短音、双元音必须拉饱满；元音发到位，整体清晰度立刻上一个台阶。'
          },
          {
            title: '避坑 2 · 别飙语速，也别死寂长停顿',
            detail: '语速过快极易糊词、漏尾音并带崩语法逻辑；追求“中等匀速 + 自然呼吸停顿”最稳。'
          },
          {
            title: '避坑 3 · 别为了“说真话”而为难自己',
            detail: '口语没有标准答案、不考真实经历；哪个观点你词汇最熟、故事最好展开，就选哪个立场。同时切忌背诵死稿（一背稿语调立刻变平）。'
          }
        ]
      },
      {
        type: 'paraphraseAndLexis',
        num: 'Part 04',
        accent: 'indigo',
        title: '5 种同义转述技巧 & 本节高分地道词块库',
        enTitle: 'Paraphrasing & Ready-to-Use Lexis',
        paraphraseTips: [
          { method: '① 解释 / 类比', example: 'Xiangjiang River is the mother river of Changsha; in other words, Changsha\'s Mississippi.' },
          { method: '② 同义替换', example: '用 be into / be passionate about / have a fancy for 替换单调的 like' },
          { method: '③ 词性转换', example: '形容词/动词/名词灵活互换（如 health ↔ healthy，beneficial ↔ benefit）' },
          { method: '④ 短语替换', example: '用整组自然词块取代单个干瘪动词（如 decide on → opt for，delay → keep putting off）' },
          { method: '⑤ 抽象变具体', example: '不说空泛的 good / useful，改用具体场景（handy、accessible、boost self-confidence）' }
        ],
        lexisGroups: [
          {
            groupTitle: '逻辑衔接与因果替换（告别满篇 because）',
            items: [
              { en: 'since / as / given that / due to the fact that', zh: '因为 / 鉴于 / 由于……（因果多样化）' },
              { en: 'however / what\'s more / for instance', zh: '然而（转折）/ 而且（递进）/ 例如（举例）' }
            ]
          },
          {
            groupTitle: '口语高频质感形容词（自然地道不书面）',
            items: [
              { en: 'handy / aesthetic', zh: '方便的，顺手的 / 审美的，有美感的' },
              { en: 'girly / childish / risky / cool and hip', zh: '少女风的 / 孩子气的 / 有风险的 / 又酷又时髦' }
            ]
          },
          {
            groupTitle: 'Part 2 叙事词块（买物 / 爱好 / 拖延通用）',
            items: [
              { en: 'get back into shape', zh: '恢复身材 / 找回健康状态' },
              { en: 'covet sth. / deep down', zh: '非常想要（垂涎）某物 / 内心深处' },
              { en: 'nip down to the shops / browse a few shops', zh: '顺路跑去商店 / 逛了几家店' },
              { en: 'on a bit of a tight budget / opt for an affordable pair', zh: '预算有点紧 / 选了一双性价比高的……' },
              { en: 'twist one\'s arm / protective gear', zh: '极力劝说某人 / 护具（如头盔、护膝）' },
              { en: 'keep putting it off / sit on the shelf, collecting dust', zh: '一再拖延 / 搁在架子上吃灰' },
              { en: 'get round to doing sth. / once the weather perks up', zh: '终于抽出空做某事 / 等天气好转' }
            ]
          },
          {
            groupTitle: 'Part 3 社会健康 & 常用习语（整场用 3–4 个即可）',
            items: [
              { en: 'go for a stroll (at a leisurely / brisk pace)', zh: '去散步（悠闲地 / 快步地）' },
              { en: 'originating from Taoism', zh: '源自道教的（用于解释太极等传统文化）' },
              { en: 'subsidize jogging clubs / accessible for all age groups', zh: '补贴慢跑俱乐部 / 让各年龄段都能参与' },
              { en: 'boost one\'s self-confidence / personal cultivation', zh: '增强自信 / 提升个人修养' },
              { en: 'a piece of cake / let your hair down', zh: '小菜一碟 / 彻底放松自己' }
            ]
          }
        ]
      },
      {
        type: 'samples',
        num: 'Part 05',
        accent: 'forest',
        title: '三段真题示范精析（Part 1 / Part 2 / Part 3）',
        enTitle: 'Model Answer Breakdown',
        samples: [
          {
            part: 'Part 1 示范',
            question: 'Do you often drive? / When do you usually drive?',
            highlightExpr: 'I usually drive my dad\'s car when it is available.',
            takeaway: '短句直给核心信息 + 用 when it is available（条件/时间状语）自然扩展长度，不堆难词却准确顺滑。'
          },
          {
            part: 'Part 2 示范',
            question: 'Describe something you bought but have rarely used. (You should say: what it was, when/where you bought it, why you bought it, and explain why you have rarely used it.)',
            highlightExpr: 'I felt lazy and inactive and wanted to get back into shape... I coveted their roller skates because they looked cool and hip. Though I was on a bit of a tight budget, I opted for an affordable pair, and the salesman twisted my arm into buying protective gear too. Unfortunately, I kept putting it off, so the skates just sat on the shelf, collecting dust—hopefully I\'ll get round to using them once the weather perks up.',
            takeaway: '完整串联“动机 → 购买纠结 → 闲置现状 → 未来打算”四步：过去时全程统一（felt / coveted / opted / sat），重点展开购买与吃灰细节，自然嵌入习语而不生硬。'
          },
          {
            part: 'Part 3 示范',
            question: 'How do people keep fit in your country?',
            highlightExpr: 'Many people go for a stroll in parks—some at a leisurely pace just to get fresh air, while others walk at a brisk pace. Older generations also enjoy doing Tai Chi, a martial art exercise originating from Taoism. Besides, some local governments subsidize jogging clubs to make sports accessible for people of all age groups, where people can both keep in shape and socialize.',
            takeaway: '典型 Part 3“群体拆分+细节对比”打法：散步节奏对比（leisurely vs. brisk）+ 文化概念简释（太极）+ 政府补贴与社交功能，逻辑层层推进。'
          }
        ]
      },
      {
        type: 'roadmap',
        num: 'Part 06',
        accent: 'amber',
        title: '备考 5 步落地闭环（衔接本周三口语直播课）',
        enTitle: '5-Step Action Loop',
        steps: [
          { step: 'Step 1', title: '按话题建积极词汇库', detail: '不要泛泛背“认识就行”的阅读词，按人物/地点/物品/事件整理“开口就能说”的高频词块与搭配。' },
          { step: 'Step 2', title: '熟记并套用高频句型', detail: '用标准句型把词块串起来（如条件状语、让步转折、对比句），做到换话题也能直接套用。' },
          { step: 'Step 3', title: '专项练逻辑衔接与一题多串', detail: '重点练 Part 2 四个提示点之间的过渡，以及 Part 3 从个人视角切到人群分类思考。' },
          { step: 'Step 4', title: '四级阶梯打磨发音', detail: '按“单词（音标与重音）→ 词组（连读与失爆）→ 整句（句子重音与语调）→ 段落”逐级跟读纠正。' },
          { step: 'Step 5', title: '限时录音 → 自查转写 → 老师批改', detail: '最核心提分闭环：用手机限时录音并自己转写复盘（专抓卡顿、三单、时态和 he/she 混用），再提交老师点拨。' }
        ],
        bridgeTip: '开课衔接提示：周二（12/8）先上《阅读 1：长难句理解》，周三（12/9）上《口语 1：Part 1 基本答题思路和框架》。本周先锚定“Part 1 每题 4–5 句 + 先保流畅清晰与零低级语法错”即可，后续录播笔记将在你发来转写稿后继续整合进本手册。'
      }
    ]
  }
];
