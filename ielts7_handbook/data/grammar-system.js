/**
 * Structured IELTS Grammar System (9 Thematic Topics · 4-Step Cards + Output Frameworks)
 * {{token}} marks core grammar targets for interactive [语法自测模式] cloze blanks.
 */
export const GRAMMAR_TOPICS = [
  {
    id: 'topic-01-skeleton',
    num: '01',
    title: '句子骨架与十大词性',
    enTitle: 'Sentence Skeletons & Parts of Speech',
    badge: '底层地基',
    tone: 'indigo',
    summary: '所有雅思长难句本质都是“拍电影”：先锁定唯一主角（主语）和唯一核心动作（谓语），再剥离美颜滤镜（定语）与背景板（状语）。',
    cards: [
      {
        title: '一句一谓语 & 五大基本句型骨架',
        tag: '核心底层铁律',
        essence: '再长的英文句子也只有 5 种承重骨架（主谓 / 主谓宾 / 主系表 / 主谓双宾 / 主谓宾补）；简单句里<mark class="hl-alert">只能有 1 个谓语动词</mark>当主角动作，其余多余动作必须降级为非谓语动词。',
        triggers: '<mark class="hl-core">五大骨架</mark>：<code>S+V</code>（主角自己动）· <code>S+V+O</code>（主角操作对象）· <code>S+V+P</code>（主角=标签，系动词 be/become/seem/remain）· <code>S+V+IO+DO</code>（给人某物）· <code>S+V+O+C</code>（让对象变成某样）｜ <mark class="hl-core">长难句剥洋葱顺序</mark>：先去句首/句尾状语 → 再去名词前后定语 → 露出主谓宾。',
        examples: [
          { en: '{{Having examined}} the destructive mining site yesterday, the experienced researchers who came from London quickly {{pinpointed}} the root cause of urban pollution.', zh: '在昨天勘查了那处破坏性采矿场后，来自伦敦的资深研究人员迅速定位了城市污染的根本原因。（骨架：Researchers pinpointed the root cause.）' },
          { en: 'Meaningful feedback {{keeps}} teams {{motivated}}.', zh: '有意义的反馈能让团队保持动力。（主 + 谓 + 宾 + 宾补）' }
        ],
        pitfall: '绝对禁止在一个没有连词的简单句中出现两个谓语动词（如误写 <em>There are many people choose...</em> 必须改为 <em>choosing</em> 或 <em>who choose</em>）。',
        pitfallPair: {
          wrong: 'There are many students choose online courses because of flexibility.',
          right: 'There are many students choosing (or who choose) online courses because of flexibility.'
        }
      },
      {
        title: '十大词性分工与“形修名、副修动形副”铁律',
        tag: '小作文词性转换 90% 考点',
        essence: '名词演主角/宾语，动词演核心动作，形容词是“名词专属美颜滤镜”，副词是“动作/程度调节器”，介词是“胶水”（后面必须粘名词或动名词）。',
        triggers: '<mark class="hl-core">形修名</mark>：<code>adj. + n.</code>（如 <code>a sharp increase</code>）｜ <mark class="hl-core">副修动形副</mark>：<code>v. + adv.</code> / <code>adv. + adj.</code>（如 <code>increase sharply</code> / <code>environmentally friendly</code>）｜ <mark class="hl-trap">介词胶水</mark>：<code>in / despite / without / to(介词) + n. / doing</code>',
        examples: [
          { en: 'There was a {{sharp}} increase in fuel consumption, and prices rose {{sharply}}.', zh: '燃料消耗出现了急剧增长（形容词 sharp 修饰名词 increase），价格也随之急剧上升（副词 sharply 修饰动词 rose）。' },
          { en: '{{Swimming}} is an effective way to stay healthy without {{spending}} much money.', zh: '游泳是在不花太多钱的情况下保持健康的有效方式。（动词加 -ing 穿名词外衣当主语；介词 without 后接 spending）' }
        ],
        pitfall: '动词绝不能直接坐上主语位置（须变 <code>doing</code>），形容词也绝不能直接修饰动词（不可写 <em>increase sharp</em> 或 <em>work efficient</em>）。',
        pitfallPair: {
          wrong: 'Renewable energy production increased sharp, while teams worked efficient.',
          right: 'Renewable energy production increased sharply, while teams worked efficiently.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（骨架升级 & 形副双轨切换）',
      items: [
        {
          task: 'Task 1 小作文 · 趋势双轨句式',
          formula: 'There was a + adj. + 趋势名词 + in..., while... + 趋势动词 + adv.',
          en: 'There was a {{dramatic}} surge in solar output between 2015 and 2020, while coal consumption declined {{steadily}}.',
          zh: '2015 年至 2020 年间太阳能发电量急剧激增，而煤炭消耗量则稳步下降。'
        },
        {
          task: 'Task 2 大作文 · 动词主语 + 宾补骨架',
          formula: 'Doing sth. + keeps/makes + 宾语 + adj./done + by + doing...',
          en: '{{Expanding}} urban green spaces keeps city residents {{motivated}} to exercise outdoors without {{spending}} extra money.',
          zh: '扩建城市绿地能让城市居民保持户外锻炼的动力，而无需额外花钱。'
        }
      ]
    }
  },
  {
    id: 'topic-02-nouns',
    num: '02',
    title: '名词、冠词与代词',
    enTitle: 'Nouns, Articles & Pronouns',
    badge: '听力拼写 & 写作防裸奔',
    tone: 'burgundy',
    summary: '雅思写作 GRA 6 分停滞和听力填空失分的头号隐形杀手：可数单数名词裸奔、不可数名词乱加 -s、a/an 看字母不看读音、复数所有格撇号错位。',
    cards: [
      {
        title: '可数名词防裸奔 vs. 不可数名词防护服',
        tag: '写作 GRA 必避红线',
        essence: '英文里的可数名词单数不能光溜溜单独出门，要么前面“戴帽子”（冠词/物主代词），要么“穿团服”变复数；而不可数名词自带防护服，既不能戴 <code>a/an</code> 的帽子，也不能加 <code>-s</code>。',
        triggers: '<mark class="hl-alert">可数单数必穿衣</mark>：<code>plan, limitation, mistake, proposal, solution, approach</code> → 必须写 <code>a/an/the/my + 单数</code> 或 <code>复数 -s</code> ｜ <mark class="hl-trap">高频不可数清单</mark>：<code>feedback, progress, damage, evidence, information, advice, research, stress, behavior</code>（禁加 <code>a/an</code> 与 <code>-s</code>，量化用 <code>a piece of / substantial</code>）。',
        examples: [
          { en: 'We need to find {{an alternative solution}} to this problem, as the current plan has clear {{limitations}}.', zh: '我们需要找到解决这个问题的替代方案，因为当前计划存在明显局限性。' },
          { en: 'The tutor gave me {{useful feedback}}, which helped me make {{significant progress}}.', zh: '导师给了我很有用的反馈，这帮助我取得了显著进步。' }
        ],
        pitfall: '切勿写出 <em>a useful feedback / many advices / make mistake</em>；同时牢记单复数同形词 <code>headquarters</code>（永远带 -s）、不规则复数 <code>stimulus → stimuli</code>、<code>phenomenon → phenomena</code>、<code>medium → media</code>。',
        pitfallPair: {
          wrong: 'The tutor gave me a useful feedback on how to avoid making mistake.',
          right: 'The tutor gave me useful feedback on how to avoid making mistakes.'
        }
      },
      {
        title: '冠词 a / an / the 与名词复数/所有格',
        tag: '听力拼写高频陷阱',
        essence: '<code>a</code> 还是 <code>an</code> 只看“耳朵听到的第一个音素”，不看拼写字母；<code>the</code> 表示“双方都知道特指哪一个”；复数所有格以 <code>-s</code> 结尾时只加撇号 <code>’</code>。',
        triggers: '<mark class="hl-core">a + 辅音音素</mark>：<code>a university / a European country / a useful phrase</code> ｜ <mark class="hl-core">an + 元音音素</mark>：<code>an hour / an honest tutor / an initial appraisal</code> ｜ <mark class="hl-trap">复数所有格</mark>：<code>the students’ dormitory</code>（以 s 结尾只加 <code>’</code>）；无生命用 <code>of</code>（<code>the end of the story</code>）。',
        examples: [
          { en: 'She holds {{a}} university degree and spent {{an}} hour reviewing the {{students’}} proposals.', zh: '她拥有大学学位，并花了一小时审阅学生们的提案。' },
          { en: '{{China’s}} economy has achieved remarkable growth over the past decade.', zh: '中国经济在过去十年里实现了显著增长。（国家/时间可用 ’s）' }
        ],
        pitfall: '听力填空遇到 <code>students’ / teachers’</code> 复数所有格切勿写成单数 <code>student’s</code>；遇到国家、语言与第一人称 <code>I</code> 务必首字母大写。',
        pitfallPair: {
          wrong: 'He graduated from an university and visited the student’s dormitories.',
          right: 'He graduated from a university and visited the students’ dormitories.'
        }
      },
      {
        title: '高频代词分工：either / neither & it / that / those',
        tag: '主谓一致 & 比较替代',
        essence: '代词是名词的替身演员。<code>either</code> 指“两者之一”，<code>neither</code> 指“两者都不”；比较对象同类替代时，单数/不可数用 <code>that</code>，复数用 <code>those</code>。',
        triggers: '<mark class="hl-core">either / neither</mark>：作主语时正式写作谓语用<mark class="hl-alert">单数</mark>（<code>Neither of the two proposals is...</code>）｜ <mark class="hl-core">that / those 同类替代</mark>：<code>the weather ... than that in Beijing</code> / <code>emissions ... than those in 2010</code>。',
        examples: [
          { en: '{{Neither}} of the two proposals {{is}} financially viable at this stage.', zh: '这两份提案在现阶段在财务上都不可行。' },
          { en: 'The air quality in this city is far better than {{that}} in industrial towns.', zh: '这座城市的空气质量远好于工业城镇的空气质量。' }
        ],
        pitfall: '避免把 <em>He is taller than Beijing</em>（人与城市比较）写进作文，必须用 <code>that / those</code> 补齐比较对象。',
        pitfallPair: {
          wrong: 'Neither of the two plans are viable, and Shanghai’s weather is hotter than Beijing.',
          right: 'Neither of the two plans is viable, and Shanghai’s weather is hotter than that in Beijing.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（同类替代 & 不可数学术表达）',
      items: [
        {
          task: 'Task 1 小作文 · 同类复数/单数数据对比',
          formula: 'The figures for A were higher than those for B / The rate in A exceeded that in B.',
          en: 'Carbon emissions in Country A were nearly twice as high as {{those}} in Country B in 2020.',
          zh: '2020 年 A 国的碳排放量几乎是 B 国的两倍。'
        },
        {
          task: 'Task 2 大作文 · 不可数抽象名词 + 不定代词评价',
          formula: 'Neither of... + 单数谓语 + without substantial evidence / constructive feedback.',
          en: '{{Neither}} of these short-term measures {{is}} effective without {{substantial evidence}} and public cooperation.',
          zh: '在没有确凿证据和公众配合的情况下，这两项短期举措均难以奏效。'
        }
      ]
    }
  },
  {
    id: 'topic-03-tenses',
    num: '03',
    title: '八大核心时态全景',
    enTitle: 'Core Tenses & Time Anchors',
    badge: '小作文 & 口语核心',
    tone: 'indigo',
    summary: '英语时态的灵魂是“时间锚点”：现在完成时脚踩过去眼看现在，过去完成时必须锚定在另一个过去点之前，将来完成时专攻未来截止年份。',
    cards: [
      {
        title: '现在完成时 vs. 一般过去时',
        tag: '小作文 & 口语 Part 2 红线',
        essence: '现在完成时（<code>have/has + done</code>）强调“过去发生但影响延续至今或结果仍在”；一般过去时（<code>did</code>）纯粹陈述“过去某封闭时间点已翻篇的事”。',
        triggers: '<mark class="hl-core">现在完成时标志</mark>：<code>for + 时长, since + 起点, so far, up to now, recently, ever since, already, yet</code> ｜ <mark class="hl-alert">封闭过去标志（必用 did）</mark>：<code>yesterday, last week, in 2010, between 2000 and 2020, two days ago</code>。',
        examples: [
          { en: 'She {{moved}} to London in 2021, and she {{has lived}} there ever since.', zh: '她 2021 年搬到伦敦，从那以后一直住在那里。' },
          { en: 'Between 2010 and 2020, urban emissions {{increased}} steadily by 15%.', zh: '2010 年至 2020 年间，城市排放量稳步上升了 15%。（封闭历史年份用一般过去时）' }
        ],
        pitfall: '小作文遇到 <code>in 2015 / from 2000 to 2010</code> 等历史时间段，绝对禁止使用现在完成时 <em>has increased</em>！',
        pitfallPair: {
          wrong: 'Urban carbon emissions have increased sharply in 2015.',
          right: 'Urban carbon emissions increased sharply in 2015.'
        }
      },
      {
        title: '过去完成时（had + done）：“过去的过去”',
        tag: '大作文历史对比加分',
        essence: '站在过去的某个时间点回头看，“在那之前已经做完或发生的事”才用 <code>had + done</code>；绝不能脱离过去参照点孤立使用。',
        triggers: '<mark class="hl-core">过去完成时锚点</mark>：<code>by the time + 过去时</code> / <code>before + 过去时</code> / <code>when + 过去动作</code> / <code>had done ... before ... did</code>；也用于与过去事实相反的虚拟语气。',
        examples: [
          { en: 'Although years of unchecked mining {{had severely degraded}} the ecosystem before restoration began, collaboration {{has laid}} a solid foundation.', zh: '尽管在修复启动前多年无节制采矿已严重破坏了生态，但协作已奠定了坚实基础。' },
          { en: 'By the time the environmental report was released, pollution levels {{had already surged}}.', zh: '到环境报告发布时，污染水平已经激增了。' }
        ],
        pitfall: '句中或上文若没有出现任何一般过去时参照动作，绝不能凭空写出 <code>had done</code>。',
        pitfallPair: {
          wrong: 'By the time the report was released, air pollution surged to a record high.',
          right: 'By the time the report was released, air pollution had surged to a record high.'
        }
      },
      {
        title: '表达将来的五种形式 & 将来进行时 / 将来完成时',
        tag: '小作文未来预测图杀手锏',
        essence: '根据“临时预测、事先打算、时刻表、未来进行、到未来某时已完成”精准选型；小作文写 2030/2035 等未来年份数据时，<code>will have (been) done</code> 最能拉开分数差距。',
        triggers: '<mark class="hl-core">五种将来式</mark>：<code>will do</code>（客观预测）· <code>be going to do</code>（打算/迹象）· <code>am/is/are doing</code>（敲定日程）· <code>do/does</code>（时刻表）· <code>be to do</code>（官方正式安排）｜ <mark class="hl-core">将来进行</mark>：<code>will be doing</code> ｜ <mark class="hl-alert">将来完成</mark>：<code>by + 将来时间（by 2035）</code> → <code>will have (been) done</code>。',
        examples: [
          { en: 'By 2035, carbon emissions from mining are projected to {{have been reduced}} significantly, while degraded land {{will have been reclaimed}}.', zh: '到 2035 年，采矿业的碳排放预计将大幅减少，同时退化土地也将完成复垦。' },
          { en: 'By next July, I {{will have lived}} in this city for five years.', zh: '到明年七月，我就将在这座城市住满五年了。' }
        ],
        pitfall: '助动词/情态动词 <code>will / can / must</code> 后永远接动词原形；时间/条件状语从句中用一般现在时表将来（<code>by the time he arrives</code>），不用 <code>will</code>。',
        pitfallPair: {
          wrong: 'By the time he will arrive tomorrow, we will finished the report.',
          right: 'By the time he arrives tomorrow, we will have finished the report.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（未来截止预测 & 过去今昔对照）',
      items: [
        {
          task: 'Task 1 小作文 · 未来年份预测图神仙句',
          formula: 'By + 未来年份, 主语 + will have been done / is projected to have done...',
          en: 'By 2040, renewable sources {{will have replaced}} over half of fossil fuels in urban power grids.',
          zh: '到 2040 年，可再生能源将已取代城市电网中超过一半的化石燃料。'
        },
        {
          task: 'Task 2 大作文 · 过去积累影响当下趋势',
          formula: 'Since + 过去年份, 主语 + has/have done..., whereas prior to that, ... had done...',
          en: 'Since 2010, remote learning {{has expanded}} rapidly, whereas previously traditional lectures {{had dominated}} higher education.',
          zh: '自 2010 年以来远程学习迅速扩展，而在此之前传统面授一直主导着高等教育。'
        }
      ]
    }
  },
  {
    id: 'topic-04-passive',
    num: '04',
    title: '被动语态全景矩阵',
    enTitle: 'Complete Passive Voice Matrix',
    badge: 'Task 1 流程图 & 地图核心',
    tone: 'forest',
    summary: '万能公式 be + done：时态全部交给 be 动词去变形，过去分词 done 永远保持不变。学术写作与雅思流程图用被动呈现客观性。',
    cards: [
      {
        title: '9 种被动语态变化矩阵（be + done）',
        tag: '流程图 & 地图题 70% 句型底座',
        essence: '把“被操作的对象”推到主语位置。只要记住“时态给 <code>be</code>，实义动词永远变 <code>done</code>”，所有时态的被动都能一秒拼出来。',
        triggers: '<mark class="hl-core">一般态</mark>：<code>am/is/are done</code>（流程图）· <code>was/were done</code> · <code>will be done</code> ｜ <mark class="hl-alert">进行态（勿漏 being）</mark>：<code>am/is/are being done</code> · <code>was/were being done</code> ｜ <mark class="hl-alert">完成态（勿漏 been）</mark>：<code>has/have been done</code>（地图题从过去到现在变化）· <code>had been done</code> · <code>will have been done</code> ｜ <mark class="hl-core">情态被动</mark>：<code>can/must/should + be + done</code>。',
        examples: [
          { en: 'Substantial resources {{must be allocated}} to investigating the primary source of urban pollution.', zh: '必须投入大量资源来调查城市污染的主要源头。（情态被动）' },
          { en: 'Over the past decade, the old industrial zone {{has been transformed}} into a green residential park.', zh: '在过去十年里，旧工业区已被改造成绿色住宅公园。（地图题现在完成被动）' }
        ],
        pitfall: '进行被动漏写 <code>being</code>、完成被动漏写 <code>been</code> 是高频笔误；此外在 Task 1 中除非需要交代具体主体，一般省略 <code>by ...</code>。',
        pitfallPair: {
          wrong: 'The old library is renovating now, and two wings have completed.',
          right: 'The old library is being renovated now, and two wings have been completed.'
        }
      },
      {
        title: '不及物动词“绝对禁用被动语态”红线',
        tag: '小作文 & 阅读极高频错点',
        essence: '只有能接动作对象的及物动词才有被动语态；表示“发生、出现、自行上升/下降、消失”的不及物动词本身没有承受者，绝不能写成 <code>be + done</code>。',
        triggers: '<mark class="hl-alert">绝对禁用被动清单</mark>：<code>happen, occur, take place, appear, disappear, emerge, decrease, decline, rise, fall, surge, dwindle, shrink</code>（自行发生或趋势变化只用主动语态）。',
        examples: [
          { en: 'A sudden surge in dust pollution {{occurred}} near the mining site last month.', zh: '上个月采矿场附近出现了粉尘污染激增。（绝不可写 was occurred）' },
          { en: 'The intensity of pollution {{decreases}} steadily with distance.', zh: '污染强度随距离增加而稳步减弱。（绝不可写 is decreased）' }
        ],
        pitfall: '写动态图趋势时直接写 <code>figures fell / emissions declined / changes took place</code>，切勿多此一举加 <code>be</code> 动词。',
        pitfallPair: {
          wrong: 'A sudden surge in energy costs was occurred after oil output was decreased.',
          right: 'A sudden surge in energy costs occurred after oil output decreased.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（地图题完成被动 & 大作文客观情态被动）',
      items: [
        {
          task: 'Task 1 地图题 · 变迁标准被动句',
          formula: 'Over the given period, 区域 + has been + replaced by / converted into + 新设施.',
          en: 'Over the twenty-year period, the southern farmland {{has been converted}} into a modern sports complex.',
          zh: '在这二十年间，南部的农田已被改建为一座现代化体育综合体。'
        },
        {
          task: 'Task 2 大作文 · 客观建议情态被动',
          formula: 'Stricter regulations + should be enforced + so that + 目的结果 + can be achieved.',
          en: 'Stricter safety standards {{should be enforced}} immediately so that workplace injuries {{can be minimized}}.',
          zh: '应当立即执行更严格的安全标准，从而使职场伤害降至最低。'
        }
      ]
    }
  },
  {
    id: 'topic-05-clauses',
    num: '05',
    title: '三大从句体系',
    enTitle: 'Noun, Relative & Adverbial Clauses',
    badge: '写作 GRA 7.0+ 骨架',
    tone: 'indigo',
    summary: '三大从句本质分工：名词性从句＝整句话当名词；定语从句＝给名词加超长美颜滤镜；状语从句＝给主句交代时间/原因/让步背景板。',
    cards: [
      {
        title: '名词性从句（主语 / 宾语 / 表语 / 同位语从句）',
        tag: '陈述语序 & whether 铁律',
        essence: '把一整句话打包成“名词积木”，用来当主角（主语从句）、动作对象（宾语从句）、贴标签（表语从句）或解释 <code>fact / idea / argument</code> 等抽象名词（同位语从句）。',
        triggers: '<mark class="hl-core">引导词三分法</mark>：连词 <code>that / whether / if</code>（不作成分）· 连接代词 <code>what / who / which / whose</code>（作主宾定）· 连接副词 <code>when / where / how / why</code>（作状语）｜ <mark class="hl-alert">铁律</mark>：① 内部必用<mark class="hl-core">陈述语序（主语+谓语）</mark>；② 句首主语从句、表语从句、介词后、紧接 <code>or not</code> 时<mark class="hl-alert">只能用 whether，禁写 if</mark>。',
        examples: [
          { en: '{{Whether}} cities can curb fuel consumption will determine the future of urban sustainability.', zh: '城市能否控制燃料消耗将决定城市可持续发展的未来。（句首主语从句只能用 Whether）' },
          { en: 'There is a compelling argument {{that}} universities should foster critical thinking skills.', zh: '有一个极具说服力的观点认为，大学应当培养批判性思维能力。（同位语从句展开解释 argument）' }
        ],
        pitfall: '不要把宾语从句写成疑问语序（误：<em>I don’t know where is the library</em> → 正：<code>where the library is</code>）。',
        pitfallPair: {
          wrong: 'If cities can cut waste matters, and I don’t know where is the data.',
          right: 'Whether cities can cut waste matters, and I don’t know where the data is.'
        }
      },
      {
        title: '定语从句（限制性 vs. 非限制性，关系代词 vs. 关系副词）',
        tag: '非限制性禁 that 红线',
        essence: '紧跟先行词后面做修饰滤镜。判断用关系代词还是关系副词，只看一件事：<mark class="hl-core">从句里缺不缺主角（主语）或对象（宾语）</mark>——缺就用代词，主谓宾完整只缺时间/地点/原因背景就用副词。',
        triggers: '<mark class="hl-core">缺主/宾/定</mark>：<code>who / whom / whose / which / that</code> ｜ <mark class="hl-core">主谓宾完整（= 介词+which）</mark>：<code>when / where / why</code> ｜ <mark class="hl-alert">逗号后非限制性定语从句</mark>：对前面名词或整句补充评价，只能用 <code>, which / , who</code>，<mark class="hl-alert">绝对禁用 that</mark>。',
        examples: [
          { en: 'This is the stressful setting {{where}} employees need greater autonomy.', zh: '这就是员工需要更大自主权的高压环境。（从句 employees need autonomy 主谓宾完整，缺地点状语用 where）' },
          { en: 'An effective manager fosters trust and respects autonomy, {{which}} ultimately reinforces positive behavior.', zh: '高效的管理者培养信任并尊重自主权，这最终会强化积极行为。（逗号后用 which 指代前整句）' }
        ],
        pitfall: '大作文里用 <code>, which ...</code> 总结前句影响是最稳的 7 分句式，但只要在逗号后面误写 <code>, that ...</code> 就会直接扣分！',
        pitfallPair: {
          wrong: 'Cities invest in clean buses, that reduces traffic noise in the setting which we live.',
          right: 'Cities invest in clean buses, which reduces traffic noise in the setting where we live.'
        }
      },
      {
        title: '九类状语从句与“中式连词禁叠用”红线',
        tag: '写作 CC 连贯与衔接',
        essence: '把时间、地点、原因、目的、结果、条件、让步对比等整句背景板挂在主句前后，交代清晰逻辑关系。',
        triggers: '<mark class="hl-core">高频高分连接词</mark>：让步对比 <code>although / even though / whereas / while</code> · 条件 <code>if / unless / as long as / provided that</code> · 目的 <code>so that / in order that</code> · 原因 <code>because / since / as</code> ｜ <mark class="hl-alert">中式叠用禁令</mark>：同一句中从属连词与并列连词二选一！',
        examples: [
          { en: '{{Whereas}} an aggressive leader tends to dominate discussions, a good leader shows compassion.', zh: '好斗的领导者往往主导讨论，而优秀的领导者则富有同情心。（Whereas 强对比）' },
          { en: '{{Although}} the budget was tight, the team delivered high-quality results.', zh: '尽管预算紧张，团队还是交付了高质量成果。（用了 Although 绝不加 but）' }
        ],
        pitfall: '严禁写出 <mark class="hl-alert">Although ... but ...</mark> 或 <mark class="hl-alert">Because ... so ...</mark>；同时牢记 <code>unless / if / when</code> 引导的条件/时间状语从句遵循“主将从现”。',
        pitfallPair: {
          wrong: 'Although the budget was tight, but the team delivered great results.',
          right: 'Although the budget was tight, the team delivered great results.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（非限制性定语从句 & 让步对比从句）',
      items: [
        {
          task: 'Task 2 大作文 · 让步 + 非限制性定语双复合句',
          formula: 'While + 让步分句, 主句 + , which + 评价整句影响.',
          en: '{{While}} online courses expand access to education, face-to-face tutorials foster deeper dialogue, {{which}} remains vital for young learners.',
          zh: '尽管网课扩大了受教育机会，但面对面辅导能促进更深度的交流，这对年轻学习者而言依然至关重要。'
        },
        {
          task: 'Task 2 大作文 · 观点引入同位语从句',
          formula: 'There is a widespread belief that + 核心论点..., as + 原因状语从句.',
          en: 'There is a compelling argument {{that}} cities should subsidize clean transit, as {{whether}} commuters switch depends on cost.',
          zh: '一个极具说服力的观点认为城市应补贴清洁交通，因为通勤者是否换乘取决于成本。'
        }
      ]
    }
  },
  {
    id: 'topic-06-nonfinite',
    num: '06',
    title: '非谓语动词全解',
    enTitle: 'Gerunds, Infinitives & Participles',
    badge: '6.5 冲 7.0 分水岭',
    tone: 'plum',
    summary: '一个简单句只有 1 个谓语动词，其余动作必须“改行当配角”：动名词当名词、不定式表目的将来、分词当定语滤镜或状语背景板。',
    cards: [
      {
        title: '动名词（doing）4 大功能、时态语态与 17 组必背搭配',
        tag: '介词 to + doing 必考陷阱',
        essence: '动名词就是“穿名词外衣的动词”，能做主语、动词/介词宾语、表语及表用途的定语（如 <code>a swimming pool</code>）。作主语时谓语用<mark class="hl-alert">单数</mark>。',
        triggers: '<mark class="hl-core">必接 doing 动词/短语</mark>：<code>admit, avoid, consider, delay, enjoy, finish, give up, imagine, practise, suggest, be worth（主动表被动）, can’t help, feel like, It’s no use/good</code> ｜ <mark class="hl-alert">介词 to + doing（必考！）</mark>：<code>look forward to / be used to / devote ... to / allocate ... to / object to / contribute to</code> ｜ <mark class="hl-core">完成被动式</mark>：<code>having been done</code>。',
        examples: [
          { en: 'Devoting genuine effort to {{fostering}} trust rather than {{clinging}} to a rigid mindset {{is}} essential for modern leaders.', zh: '将真诚努力投入到培养信任中而非固守僵化思维，对现代领导者至关重要。（介词 to 后接 fostering；动名词作主语配单数谓语 is）' },
          { en: 'The proposal is well worth {{examining}} carefully, and it is no use {{delaying}} the decision.', zh: '这份提案非常值得仔细审查，推迟决定是没有用的。（be worth doing 主动表被动）' }
        ],
        pitfall: '区分 <code>be used to doing</code>（习惯于做，to 是介词）与 <code>used to do</code>（过去常常做）；非谓语否定词 <code>not</code> 永远放最前面（<code>not to lament / not doing</code>）。',
        pitfallPair: {
          wrong: 'I look forward to hear from you, and he learned to not lament the past.',
          right: 'I look forward to hearing from you, and he learned not to lament the past.'
        }
      },
      {
        title: '现在分词（主动/进行）vs. 过去分词（被动/完成）与状语铁律',
        tag: '严防垂悬分词病句',
        essence: '分词是“穿形容词和副词外衣的动词”：主动进行用 <code>doing</code>，被动完成用 <code>done</code>；先于主句完成用 <code>having done / having been done</code>。',
        triggers: '<mark class="hl-trap">情感词区分</mark>：<code>-ing</code>（令人……的，修饰事物：<code>an exciting game</code>）vs. <code>-ed</code>（感到……的，修饰人：<code>excited fans</code>）｜ <mark class="hl-alert">分词状语黄金法则</mark>：句首分词的逻辑主语必须与逗号后主句主语<mark class="hl-alert">严格一致</mark>！',
        examples: [
          { en: '{{Having been thoroughly examined}} in an initial appraisal, the new technique can shrink emissions significantly.', zh: '在初步评估中经过彻底审查后，这项新技术能够大幅削减排放。（逻辑主语 technique 与 examine 为先完成且被动关系）' },
          { en: '{{Used}} properly, this tool can be very helpful. / {{Hearing}} the news, they jumped with joy.', zh: '如果使用得当，这个工具会很有帮助。 / 听到消息，他们高兴得跳了起来。' }
        ],
        pitfall: '绝不能写 <em>Used properly, we can apply this tool</em>（垂悬分词错句——被使用的是 tool，不是 we），必须让主句主语也是 <code>this tool</code>！',
        pitfallPair: {
          wrong: 'Used properly, we can apply this tool to solve the problem.',
          right: 'Used properly, this tool can help us solve the problem.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（结果分词伴随 & 动名词主语论证）',
      items: [
        {
          task: 'Task 1 小作文 · 趋势 + 分词伴随收尾',
          formula: '主句数据变化..., + reaching / accounting for / marking + 极值.',
          en: 'Online retail sales rose steadily throughout the decade, {{reaching}} a peak of 42% and {{accounting}} for nearly half of total revenue.',
          zh: '网络零售额在整个十年间稳步攀升，达到 42% 的峰值，并占到总营收的近一半。'
        },
        {
          task: 'Task 2 大作文 · 过去分词条件状语 + 动名词',
          formula: 'Implemented effectively, + 主语 + can..., thereby + doing...',
          en: '{{Implemented}} consistently, congestion charges can curb peak traffic, thereby {{cutting}} urban air pollution.',
          zh: '只要持续有效实施，拥堵费就能遏制高峰交通流量，从而削减城市空气污染。'
        }
      ]
    }
  },
  {
    id: 'topic-07-parallel-comp',
    num: '07',
    title: '并列与比较结构',
    enTitle: 'Parallelism & Comparatives',
    badge: 'Task 1 数据对比 & 避错',
    tone: 'indigo',
    summary: '并列讲究“语法天平两端词性/形式对称”；比较讲究“同类相比较、绝不双重叠加、than/as 从句不用将来时”。',
    cards: [
      {
        title: 'FANBOYS 逗号铁律 & 五大关联并列连词就近原则',
        tag: '消灭逗号拼接病句',
        essence: '<code>FANBOYS</code>（for, and, nor, but, or, yet, so）和五大关联连词把语法角色完全对称的成分拼在一起；连接两个完整独立句子时，前面必须有逗号（或分号）。',
        triggers: '<mark class="hl-core">主谓一致</mark>：<code>both A and B</code> 永远用复数；<code>not only...but also / either...or / neither...nor</code> 遵循<mark class="hl-alert">就近原则</mark>（看第二个主语）｜ <mark class="hl-alert">倒装触发</mark>：<code>nor</code> 或 <code>Not only</code> 放句首须部分倒装。',
        examples: [
          { en: 'Neither the manager nor the employees {{were}} satisfied, nor {{did they accept}} the delay.', zh: '经理和员工都不满意，他们也不接受这次延误。（employees 复数决定 were；nor 放句首倒装）' },
          { en: 'Not only {{does green infrastructure curb}} pollution, but it also fosters public health.', zh: '绿色基础设施不仅遏制污染，还能促进公众健康。（前倒后不倒）' }
        ],
        pitfall: '严禁把两个独立完整句只用逗号连接（Comma Splice）；使用 <code>and / or</code> 时两端必须是同词性（如 <code>outnumbering ... and ranking ...</code>）。',
        pitfallPair: {
          wrong: 'Cities grow rapidly, air pollution gets worse. / Neither the tutor nor the students is ready.',
          right: 'Cities grow rapidly, so air pollution gets worse. / Neither the tutor nor the students are ready.'
        }
      },
      {
        title: '比较等级、倍数公式与阅读 no / not + 比较级陷阱',
        tag: 'Task 1 倍数 & 阅读 TFNG',
        essence: '比较级和最高级不能双重叠加；倍数对比牢记 <code>倍数 + as + 原级 + as</code>；阅读判断题最爱用 <code>no + 比较级 + than</code> 隐蔽地否定双方。',
        triggers: '<mark class="hl-core">小作文高频公式</mark>：<code>twice / three times as high as that in...</code> · <code>the second highest</code> · <code>by far the best</code> · <code>the more..., the more...</code> ｜ <mark class="hl-alert">阅读 TFNG 陷阱</mark>：<code>no + 比较级 + than</code> = <mark class="hl-alert">两者都不……</mark>（如 <code>no richer than</code> = 一样穷）；<code>not + 比较级 + than</code> = 不如……；<code>no less ... than</code> = 和……一样（肯定双方）。',
        examples: [
          { en: 'Renewable energy consumption in Country A was more than {{twice as high as}} {{that}} in Country B.', zh: 'A 国的可再生能源消耗量是 B 国的两倍多。（that 替代 consumption）' },
          { en: 'He is {{no richer than}} I am. / {{The more}} you practice, {{the better}} you will become.', zh: '他和我都一样穷（两人都没钱）。 / 你练习得越多，就会变得越优秀。' }
        ],
        pitfall: '① 严禁写 <em>more better / more bigger</em>；② 最高级前绝不能漏加 <code>the</code>；③ <code>than / as</code> 比较从句不用将来时（正：<code>than his father is</code>）；④ <code>superior / inferior</code> 后接 <code>to</code> 不接 <code>than</code>。',
        pitfallPair: {
          wrong: 'Solar power is more better and far superior than coal, and it is best option.',
          right: 'Solar power is better and far superior to coal, and it is the best option.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（倍数排名 & 越……越……因果链）',
      items: [
        {
          task: 'Task 1 小作文 · 倍数 + 序数词最高级',
          formula: 'A was twice as high as that in B, ranking as the second highest figure...',
          en: 'Spending on healthcare was {{twice as high as}} {{that}} on transport, ranking as {{the second largest}} budget item.',
          zh: '医疗支出是交通支出的两倍，位居第二大预算项目。'
        },
        {
          task: 'Task 2 大作文 · the more..., the more... 对称递进',
          formula: 'The more + adv./adj. + 主语 + 一般现在时, the more + adj. + 主语 + will become.',
          en: '{{The more}} aggressively cities invest in clean transit, {{the more}} sustainable modern neighborhoods will become.',
          zh: '城市越是大力度投资清洁交通，现代社区就会变得越可持续。'
        }
      ]
    }
  },
  {
    id: 'topic-08-subjunctive',
    num: '08',
    title: '虚拟语气全景',
    enTitle: 'Subjunctive Mood & Counterfactuals',
    badge: 'Task 2 GRA 7.5+ 核心',
    tone: 'burgundy',
    summary: '核心思想是“所说非所是”：表达反事实假设时动词时态往过去退一格；建议/命令/要求/重要类从句锁死 (should) + 动词原形。',
    cards: [
      {
        title: 'if 三大反事实条件句（时态往过去退一格）',
        tag: '口语 Part 2/3 & 写作假设论证',
        essence: '把条件句的动作时态往过去推一步，暗示“实际并非如此”：对现在退到一般过去式（be 用 <code>were</code>），对过去退到过去完成式，对将来小概率用 <code>should / were to</code>。',
        triggers: '<mark class="hl-core">与现在相反</mark>：<code>If + 主 + did/were</code> → 主句 <code>would/could/might + do</code> ｜ <mark class="hl-core">与过去相反</mark>：<code>If + 主 + had done</code> → 主句 <code>would/could/might have done</code> ｜ <mark class="hl-core">与将来相反</mark>：<code>If + 主 + should / were to + do</code> → 主句 <code>would/could/might + do</code>。',
        examples: [
          { en: 'If I {{were}} you, I {{would accept}} that job. / If you {{had worked}} harder, you {{would have passed}} the exam.', zh: '如果我是你，我会接受那份工作。 / 如果你当初更努力，早就通过考试了。' },
          { en: 'If it {{should rain}} tomorrow, the picnic would be {{cancelled}}.', zh: '万一明天下雨，野餐就会被取消。（英式 cancelled 双写 l）' }
        ],
        pitfall: '两大禁区：① <code>if</code> 从句内部<mark class="hl-alert">绝不可出现 would</mark>；② 雅思书面语中与现在相反的 be 动词一律写 <code>were</code>，不写 <code>was</code>。',
        pitfallPair: {
          wrong: 'If I would have enough time, or if I was you, I would accept it.',
          right: 'If I had enough time, or if I were you, I would accept it.'
        }
      },
      {
        title: '四大从句虚拟：(should) do、as if 与 wish',
        tag: '大作文建议段单三必避红线',
        essence: '在“建议、命令、要求、重要/迫切”触发词后的宾语/主语从句中，<code>should</code> 常被省略但“原形魔力”仍在；<code>as if</code> 与 <code>wish</code> 则遵循时间退格规则。',
        triggers: '<mark class="hl-alert">触发动词/形容词（接 (should) + 动词原形）</mark>：<code>suggest, insist, recommend, demand, request, order, advise</code> · <code>It is important / necessary / essential / imperative / advisable / suggested / demanded / requested that...</code> ｜ <mark class="hl-trap">双义辨析</mark>：<code>suggest</code> 表“表明客观事实”/<code>insist</code> 表“坚持说”时用正常陈述语气 ｜ <mark class="hl-core">as if / wish</mark>：现在退 <code>did/were</code>、过去退 <code>had done</code>、<code>wish</code> 将来用 <code>would/could/might do</code>。',
        examples: [
          { en: 'I suggest that he {{see}} a doctor. / It is imperative that every student {{have}} equal access.', zh: '我建议他去看医生。 / 每位学生都享有平等机会势在必行。（单数主语后仍用原形 see / have）' },
          { en: 'He talks as if he {{knew}} everything. / She looked as though she {{had seen}} a ghost. / I wish I {{were}} taller.', zh: '他说话好像什么都懂似的。 / 她当时看起来好像见了鬼。 / 我真希望自己更高一点。' }
        ],
        pitfall: '写 <code>It is essential that the government...</code> 时切勿顺手写单三 <em>takes</em> 或过去式，必须用动词原形 <code>take</code> 或被动 <code>be taken</code>；<code>wish</code> 后表达将来愿望不用 <code>will</code>。',
        pitfallPair: {
          wrong: 'It is imperative that the government takes strict measures immediately.',
          right: 'It is imperative that the government take (or should take) strict measures immediately.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（呼吁建议虚拟 & 反事实含蓄虚拟）',
      items: [
        {
          task: 'Task 2 大作文 · 结尾呼吁万能模板',
          formula: 'It is imperative that + 主语 + 动词原形 / be done...',
          en: 'It is imperative that municipal authorities {{enforce}} strict emission rules and {{invest}} in clean transit.',
          zh: '市政当局严格执行排放法规并投资清洁交通势在必行。'
        },
        {
          task: 'Task 2 大作文 · 反事实后果论证',
          formula: 'Without / But for + 名词短语, 主语 + would + 动词原形 / have done.',
          en: 'Without sustained public investment, rural healthcare clinics {{would struggle}} to retain qualified doctors.',
          zh: '若没有持续的公共投资，农村医疗诊所将很难留住合格医生。'
        }
      ]
    }
  },
  {
    id: 'topic-09-inversion',
    num: '09',
    title: '倒装句专题（Inversion）',
    enTitle: 'Full Inversion & Partial Inversion',
    badge: 'GRA 7.5+ 核武器',
    tone: 'burgundy',
    summary: '将句子中的谓语动词或其中一部分（助动词/情态动词/be 动词）提到主语前面的强调句型。分清“完全倒装”与“部分倒装”的触发边界即可零失误。',
    cards: [
      {
        title: '一、完全倒装：整个谓语动词提到主语前',
        tag: '地点/方向/表语提前 · 代词不倒装',
        essence: '为了场景描绘或强调，把“地点/方向或表语”搬到句首，然后把<strong>整个谓语动词</strong>直接搬到主语前面（即 <code>地点/表语 + 谓语 + 名词主语</code>）。',
        triggers: '<mark class="hl-core">三大触发条件</mark>：① 句首为地点/方向副词（<code>here, there, out, in, up, down, away</code>）+ <strong>名词主语</strong>；② 句首为表示地点的介词短语（<code>On the hill / From the valley / In front of...</code>）；③ 表语置于句首表强调（<code>Such was... / Gone are...</code>）。<br><mark class="hl-alert">核心特例</mark>：当主语是<strong>人称代词（it / he / she / they）</strong>时，<strong>绝对不倒装</strong>！',
        examples: [
          { en: 'Here {{comes the bus}}. / Away {{flew the bird}}. （对比特例：Here {{it comes}}. / Away {{he went}}.）', zh: '公交车来了。 / 鸟飞走了。（特例：主语为代词 it / he 时不倒装！）' },
          { en: 'On the hill {{stands}} an ancient temple. / From the valley {{came}} a strange sound. / In front of the house {{sat}} a little girl.', zh: '山顶上矗立着一座古庙。 / 山谷里传来一阵奇怪的声音。 / 房子前面坐着一个小女孩。' },
          { en: 'Such {{was}} the force of the explosion that all the windows {{were broken}}. / Gone {{are}} the days when we played together.', zh: '爆炸的威力如此之大，以至于所有的窗户都被震碎了。（已修正为过去时态一致 was... were broken） / 我们一起玩耍的日子一去不复返了。' }
        ],
        pitfall: '① 见到 <code>Here / Away</code> 开头先看主语是名词还是代词——<code>Away went the boy</code>（对），<code>Away he went</code>（对，代词不倒装）；② <code>Such was... that...</code> 句型前后时态必须保持一致（同为一般过去时 <code>was / were</code>）。',
        pitfallPair: {
          wrong: 'Away went he, and such was the force that all the windows are broken.',
          right: 'Away he went, and such was the force that all the windows were broken.'
        }
      },
      {
        title: '二、部分倒装（1）：否定词、only+状语、so/such 句首提前',
        tag: '一般疑问句语序（只提助/情/be）',
        essence: '只把“助动词 / 情态动词 / be 动词”提到主语前，实义动词依然留在主语后面（即变成一般疑问句语序），专门用来制造强烈的否定或程度强调。',
        triggers: '<mark class="hl-alert">否定/半否定词置句首</mark>：<code>never, seldom, rarely, little, hardly, not only...</code>（<code>Not only</code> 句型记住<mark class="hl-alert">前倒后不倒</mark>）｜ <mark class="hl-core">only + 状语置句首</mark>：<code>only + 副词 / 介词短语 / 状语从句</code>（注意：<code>only</code> 修饰<strong>主语</strong>时不倒装）｜ <mark class="hl-core">so / such...that 提前</mark>：<code>So + adj./adv. + 助动词 + 主语 + ... + that...</code>',
        examples: [
          { en: 'Never {{have I seen}} such a beautiful sunset. / Not only {{is he}} smart, but {{he is}} also hardworking.', zh: '我从未见过如此美丽的日落。 / 他不仅聪明，而且工作非常努力。（Not only 分句倒装，but also 分句保持正常语序）' },
          { en: 'Only then {{did I realize}} the importance of health.', zh: '直到那时我才意识到健康的重要性。（若为 Only he knows the truth 修饰主语，则不倒装）' },
          { en: 'So quickly {{did he run}} that we couldn’t catch up.', zh: '他跑得如此之快，以至于我们追不上。' }
        ],
        pitfall: '① <code>Only</code> 必须带状语放句首才倒装，如 <code>Only in this way can we...</code>，切勿看到 <code>Only students can...</code>（修饰主语）也倒装；② <code>Not only ... but also ...</code> 千万不能把后半句也倒装！',
        pitfallPair: {
          wrong: 'Not only is he smart, but also is he hardworking. / Only then I realized it.',
          right: 'Not only is he smart, but he is also hardworking. / Only then did I realize it.'
        }
      },
      {
        title: '三、部分倒装（2）：省略 if 虚拟倒装 & “也 / 也不”呼应特例',
        tag: 'so + 主 + 助（确认不倒装）',
        essence: '正式文体省略 <code>if</code> 时把 <code>were / had / should</code> 提至句首；回应别人“我也一样 / 我也不”时用倒装，但如果是赞同确认“的确如此”则不倒装。',
        triggers: '<mark class="hl-core">省略 if 虚拟倒装</mark>：将 <code>were / had / should</code> 提至句首（如 <code>Were I you / Had I known / Should it rain</code>）｜ <mark class="hl-core">表“也 / 也不”</mark>：“也不” <code>neither / nor + 助动词 + 主语</code>；“另一主语也……” <code>so + 助动词 + 主语</code> ｜ <mark class="hl-alert">确认特例（不倒装）</mark>：表示“的确如此”时用 <code>so + 主语 + 助动词</code>。',
        examples: [
          { en: '{{Were I}} you, I would go. / {{Had I known}} earlier, I would have told you.', zh: '如果我是你，我会去的。 / 要是我早知道，我早就告诉你了。' },
          { en: 'I don’t like smoking. — {{Neither do I}}. / I love reading. — {{So do I}}.', zh: '我不喜欢抽烟。——我也不喜欢。 / 我喜欢阅读。——我也是。（两句皆为另一主语“也/也不”，须倒装）' },
          { en: 'It’s raining. — {{So it is}}.', zh: '下雨了。——的确如此啊。（同一件事的赞同确认，用 So + 主语 + 助动词，不倒装）' }
        ],
        pitfall: '<strong>核心触发条件速记对比</strong>：完全倒装看“地点/方向/表语在句首 + 名词主语”；部分倒装看“否定词、<code>only+状语</code>、<code>so/such</code> 在句首、省略 <code>if</code> 虚拟句，或表另一人‘也/也不’的 <code>so/neither/nor</code>”；省略 <code>if</code> 倒装严禁提普通实义动词，且 <code>not</code> 留在主语后。',
        pitfallPair: {
          wrong: 'Hadn’t I known earlier, I would have failed. / It’s raining. — So is it.',
          right: 'Had I not known earlier, I would have failed. / It’s raining. — So it is.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（Only + 状语倒装 & 省略 if 虚拟倒装）',
      items: [
        {
          task: 'Task 2 大作文 · Only + 介词短语/从句部分倒装',
          formula: 'Only by + doing / Only when + 从句 + 助动词/情态动词 + 主语 + 动词原形...',
          en: 'Only by coordinating public and private investment {{can cities build}} truly resilient transport networks.',
          zh: '唯有协调公共与私营投资，城市才能建设真正具有韧性的交通网络。'
        },
        {
          task: 'Task 2 大作文 · 省略 if 虚拟条件倒装',
          formula: 'Should + 主语 + fail to do..., 主语 + would... / Had + 主语 + done..., 主语 + would have done...',
          en: '{{Should policymakers fail}} to regulate digital monopolies now, small innovators would lose fair market access.',
          zh: '倘若决策者现在未能监管数字垄断企业，小型创新者将失去公平的市场准入机会。'
        }
      ]
    }
  },
  {
    id: 'topic-10-cleft',
    num: '10',
    title: '强调句专题（Cleft Sentences）',
    enTitle: 'It is/was ... that/who Emphasis & Restoration Test',
    badge: '今日新增 · 舞台聚光灯句型',
    tone: 'plum',
    summary: '用 <code>It is/was + [被强调部分] + that/who/whom + 其余部分</code> 把句子主角、对象、地点、时间或方式单独打上聚光灯，并用“还原法”一秒验明真假强调句。',
    cards: [
      {
        title: '一、基本结构与五大可强调成分（主 / 宾 / 地 / 时 / 方）',
        tag: '连接词选择 & 时态一致',
        essence: '把原句的某一个成分（主语、宾语、地点状语、时间状语或方式状语）拎到 <code>It is/was</code> 后面聚焦，其余部分原封不动放到 <code>that/who/whom</code> 后面。',
        triggers: '<mark class="hl-core">基本公式</mark>：<code>It + is/was + [被强调部分] + that/who/whom + 其它部分</code> ｜ <mark class="hl-alert">连接词铁律</mark>：指人可用 <code>who / whom / that</code>，其余（物、时间、地点、方式）<mark class="hl-alert">一律用 that</mark>，严禁用 <code>where / when / which</code> ｜ <mark class="hl-core">时态一致</mark>：原句现在/将来用 <code>It is</code>，原句过去用 <code>It was</code>。',
        examples: [
          { en: 'It {{was}} Tom {{that/who}} met my sister in the park yesterday. / It was my sister {{that/whom}} Tom met.', zh: '昨天在公园遇见我妹妹的正是汤姆。 / 汤姆昨天在公园遇见的正是我妹妹。' },
          { en: 'It was {{in the park that}} Tom met my sister yesterday. / It was {{in this way that}} she solved the problem.', zh: '汤姆昨天正是在公园里遇见了我妹妹。 / 她正是用这种方法解决了问题。（地点与方式一律用 that）' }
        ],
        pitfall: '强调地点状语（<code>in the park</code>）或时间状语（<code>yesterday</code>）时，绝对不能受中文影响误用 <em>where</em> 或 <em>when</em>！',
        pitfallPair: {
          wrong: 'It was in the park where Tom met my sister yesterday.',
          right: 'It was in the park that Tom met my sister yesterday.'
        }
      },
      {
        title: '二、强调句的疑问句与否定句结构（一般 / 特殊 / 否定对比）',
        tag: '特殊疑问语序 is/was + it',
        essence: '把强调句变成一般疑问句只需把 <code>is/was</code> 提至句首；变成特殊疑问句遵循“特殊疑问词 + <code>is/was + it + that</code>”；否定句在 <code>is/was</code> 后加 <code>not</code>。',
        triggers: '<mark class="hl-core">一般疑问句</mark>：<code>Is/Was + it + [被强调部分] + that/who ...?</code> ｜ <mark class="hl-alert">特殊疑问句</mark>：<code>特殊疑问词 + is/was + it + that ...?</code> ｜ <mark class="hl-core">否定与对比</mark>：<code>It is/was not + [被强调部分] + that ...</code>（高分升级：<code>It is not A but B that ...</code>）。',
        examples: [
          { en: '{{Was it}} yesterday that Tom met your sister? / {{Who was it that}} met your sister in the park?', zh: '汤姆是在昨天遇见你妹妹的吗？ / 究竟是谁在公园遇见了你妹妹？' },
          { en: '{{When was it that}} Tom met your sister? / It {{was not}} Tom that I met.', zh: '汤姆究竟是什么时候遇见你妹妹的？ / 我遇见的并不是汤姆。' }
        ],
        pitfall: '特殊疑问句务必把 <code>is/was</code> 放在 <code>it</code> 前面（如 <code>Who was it that...</code>），绝不能写成陈述语序 <em>Who it was that...</em>（作宾语从句除外）。',
        pitfallPair: {
          wrong: 'When it was that Tom met your sister?',
          right: 'When was it that Tom met your sister?'
        }
      },
      {
        title: '三、不能强调的成分与“还原法”辨析其他 it 句型',
        tag: '黄金验证法：去掉 It is/was ... that',
        essence: '<code>It is/was...that</code> 不能直接强调谓语动词（强调谓语用 <code>do/does/did + 动词原形</code>）；判断它是不是真强调句，只需把 <code>It is/was</code> 和 <code>that</code> 一起删掉，看剩下的词能不能拼成一句完整通顺的话！',
        triggers: '<mark class="hl-alert">不能直接强调</mark>：谓语动词（改用 <code>do/does/did + V原形</code>）与表语形容词 ｜ <mark class="hl-core">验证方式：还原法</mark>：去掉 <code>It is/was ... that</code> 后<mark class="hl-core">句子完整通顺 = 真强调句</mark>；去掉后残缺不通 = 主语从句/时间状语等其他 it 句型。',
        examples: [
          { en: '【强调句】It is {{consistent practice that}} builds confidence. → 还原：{{Consistent practice builds confidence.}}', zh: '正是持续练习建立了信心。（去掉 It is...that 后完全通顺 = 真强调句）' },
          { en: '【非强调句·主语从句】It is essential {{that}} students {{practise}} daily. （去掉 It is...that 后剩 essential students practise 不成句）', zh: '学生每天练习至关重要。（此为形式主语 + 主语从句，非强调句）' }
        ],
        pitfall: '阅读和写作中切勿混淆 <code>It is + adj. + that</code>（形式主语）与强调句；用“还原法”一划便知真伪！',
        pitfallPair: {
          wrong: 'It was meet my sister that Tom did in the park yesterday.',
          right: 'Tom did meet my sister in the park yesterday. / It was my sister that Tom met in the park yesterday.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思大小作文高分输出骨架（对比强调 not A but B & 强调核心方式）',
      items: [
        {
          task: 'Task 2 大作文 · 对比反驳核心观点（It is not A but B that...）',
          formula: 'It is not + 表象原因 + but + 深层本质原因 + that + 谓语动词...',
          en: 'It is not {{a lack of funding}} but {{short-term priority setting}} that constrains cities from upgrading public facilities.',
          zh: '制约城市升级公共设施的并非资金匮乏，而是短视的优先级排序。'
        },
        {
          task: 'Task 2 大作文 · 强调核心解决途径（It is by doing ... that ...）',
          formula: 'It is by + doing sth. + that + 主语 + can + 动词原形...',
          en: 'It is {{by incorporating}} ethical judgment into technical training {{that}} universities can prepare graduates for AI.',
          zh: '正是通过将伦理判断融入技术培训，大学才能让毕业生做好应对人工智能的准备。'
        }
      ]
    }
  },
  {
    id: 'topic-11-common-errors',
    num: '11',
    title: '雅思六大常见语法错误排雷',
    enTitle: '6 High-Frequency GRA Error Traps & Self-Audit Checklist',
    badge: '今日新增 · GRA 6→7 零失误清单',
    tone: 'burgundy',
    summary: '考官判定写作 GRA 能否上 7.0 的第一道门槛，就是能否清零<strong>主谓一致、时态、指代、冠词、介词、五大结构病句</strong>这六类高频失分错误。',
    cards: [
      {
        title: '一、主谓一致（4 陷阱）& 二、时态混用与不一致（2 陷阱）',
        tag: '考场高频丢分 TOP 1',
        essence: '写长主语时别被中间的介词短语带偏，写条件/时间从句时别误塞 <code>will</code>，同一段背景叙述别突然乱跳时态。',
        triggers: '<mark class="hl-alert">主谓一致 4 陷阱</mark>：① 忽略真正主语（介词短语前才是主语）② <code>and</code> 连接复合主语（表两物用复数）③ <code>or / nor</code> 连接主语（就近原则）④ 不定代词作主语（<code>everyone / someone / each</code> 一律单数）｜ <mark class="hl-alert">时态 2 陷阱</mark>：① 条件/时间状语从句误用将来时（主将从现）② 时态随意跳跃。',
        examples: [
          { en: 'The quality of public facilities across these regions {{depends}} on continuous funding, and everyone {{benefits}} from it.', zh: '这些地区公共设施的质量取决于持续资金，且每个人都从中受益。（真正主语 quality 与不定代词 everyone 均为单数）' },
          { en: 'If the city {{scales up}} clean power grids next year, residents {{will enjoy}} more reliable electricity.', zh: '如果该市明年扩大清洁电网规模，居民将享受到更可靠的电力。（条件从句用一般现在时 scales up）' }
        ],
        pitfall: '看见 <code>The cost / impact / volume of + 复数名词</code> 时，谓语一定要跟 <code>of</code> 前面的单数核心词保持一致；<code>if / when / before / until</code> 引导从句表将来时禁用 <code>will</code>。',
        pitfallPair: {
          wrong: 'The volume of urban vehicles are rising, and if governments will invest more, traffic improve.',
          right: 'The volume of urban vehicles is rising, and if governments invest more, traffic will improve.'
        }
      },
      {
        title: '三、代词指代 + 四、冠词误用 + 五、介词固定搭配',
        tag: '细节地道度三道防线',
        essence: '让每个代词都能一眼找对主人，让每个可数单数名词穿好冠词外衣，让动词/形容词牵手正确的介词。',
        triggers: '<mark class="hl-core">三、代词指代</mark>：① 指代不清（两个复数名词后笼统用 <code>they</code>）② 缺少明确指代对象 ｜ <mark class="hl-core">四、冠词误用</mark>：① 可数名词单数前缺少冠词（裸奔）② 定冠词 <code>the</code> 与不定冠词 <code>a/an</code> 混淆 ｜ <mark class="hl-core">五、介词误用</mark>：① 动介搭配（<code>correspond to/with, concern oneself with</code>）② 形介搭配（<code>be available to, constrained by</code>）③ 时间/地点介词（<code>at/on/in</code>）。',
        examples: [
          { en: 'When a city builds {{a new facility}}, {{the facility}} becomes {{a valuable asset}} to residents.', zh: '当城市修建一座新设施时，这座设施就会成为居民的宝贵资产。（首次泛指用 a，再次特指用 the）' },
          { en: 'Young graduates should {{concern themselves with}} skills that {{correspond to}} current market demand.', zh: '年轻毕业生应当关注与当前市场需求相契合的技能。（固定动介搭配）' }
        ],
        pitfall: '可数名词单数（如 <code>facility, asset, priority, region</code>）绝对不能单独“裸奔”；前句同时出现多个名词时，重复核心词或用 <code>the former / the latter</code> 替代模糊的 <code>they / it</code>。',
        pitfallPair: {
          wrong: 'Students love new facilities and teachers support them, though they often fail to correspond with budget.',
          right: 'Students love new facilities and teachers support them, though these facilities often fail to correspond to the budget.'
        }
      },
      {
        title: '六、其他五大常见结构错误（悬垂 / 不平行 / 形副 / 残缺 / 连写）',
        tag: 'GRA 6.0 封顶硬伤红线',
        essence: '把这五种中式病句全部清除，你的句子结构就不再有明显硬伤：逻辑主语对齐、并列对称、副词修动词、每句有谓语、拒绝逗号拼接。',
        triggers: '<mark class="hl-alert">五大结构错误</mark>：① <strong>悬垂修饰语</strong>（句首分词主语与主句主语不一致）② <strong>并列结构不平行</strong>（<code>and/or</code> 两端词性不一致）③ <strong>混淆形容词与副词</strong>（动词后误用形容词）④ <strong>句子不完整</strong>（缺谓语或只写从句）⑤ <strong>连写句 / 逗号拼接</strong>（两完整句之间只用逗号连接）。',
        examples: [
          { en: '{{Facing intense pressure}}, small businesses adapted {{quickly}} and performed {{substantially}} better.', zh: '面对巨大压力，小型企业迅速作出调整，并取得了显著更佳的表现。（逻辑主语一致 + 副词修饰动词）' },
          { en: 'Public transit reduces traffic volume{{; moreover,}} it lowers emissions and improves air quality.', zh: '公共交通降低了交通流量；此外，它还减少排放并改善空气质量。（分号消除逗号拼接 + 动词平行）' }
        ],
        pitfall: '最隐蔽的两个硬伤是<strong>逗号拼接</strong>（用逗号直接连两句）和<strong>从句当整句</strong>（只写 <em>Because traffic is heavy.</em> 就打句号）。',
        pitfallPair: {
          wrong: 'Traffic is rising rapid, cities should build more subways, this will help.',
          right: 'Traffic is rising rapidly; therefore, cities should build more subways, which will help.'
        }
      }
    ],
    outputCard: {
      title: '🎯 雅思考前 3 分钟语法排雷改写骨架（零硬伤 7.5+ 范式）',
      items: [
        {
          task: '排雷范式 ① · 长主语主谓一致 + 三项动词平行并列',
          formula: 'The + 核心单数名词 + of ... + 单数谓语（helps/enables）... to V1, V2, and V3.',
          en: 'The continuous expansion of public rail networks {{enables}} commuters to save time, {{cut}} travel costs, and {{reduce}} emissions.',
          zh: '公共交通铁路网的持续扩张使通勤者能够节省时间、削减出行成本并减少排放。'
        },
        {
          task: '排雷范式 ② · 消除悬垂分词 + 消除逗号拼接',
          formula: '过去/现在分词短语, 同一逻辑主语 + 谓语...; consequently, 完整结果句.',
          en: '{{Guided by}} clear priorities, local leaders allocated substantial funds; {{consequently,}} rural facilities improved rapidly.',
          zh: '在明确优先事项的指引下，地方领导者拨付了大量资金；因此，乡村设施迅速得到了改善。'
        }
      ]
    }
  }
];
