export default {
  id: '2026-11-16',
  monthLabel: '2026 · NOV',
  dayNum: '16',
  dateFull: '2026年11月16日',
  title: '复现词形巩固、将来完成时与被动语态全景',
  subtitle: 'Word Forms Review · Future Perfect & Complete Passive Voice Matrix',
  tags: ['精校词形 38 条', '将来完成时', '被动语态 9 种结构'],
  ironLaw: '被动语态万能公式：<mark class="ielts-core">“时态全给 be，动词永远变 done”</mark>；看到 <code>by + 将来年份</code>（如 <code>by 2035</code>）立刻启用 <mark class="ielts-core">will have (been) done</mark>；遇到 <code>happen / occur / decrease / surge</code> 等不及物动词<mark class="ielts-alert">绝对禁用被动语态</mark>！',

  module1: {
    vocabGroups: [
      {
        title: '精校核心词形对照表（38 条）',
        note: '保留全部并列词形与不规则变化，深墨蓝星标为雅思高频必背词。',
        items: [
          { word: 'examine', pos: 'v.', meaning: '检查、审查', mnemonic: 'exam(考试)+ine→像考试般细查=审查', collocation: 'examine thoroughly' },
          { word: 'determine', pos: 'v.', meaning: '确定、查明', mnemonic: 'de+term(界限)+ine→定界限=确定', collocation: 'determine the outcome', priority: true },
          { word: 'mining / mine', pos: 'n. / v.', meaning: '采矿 / 矿山', mnemonic: 'mine(我的)→占山挖宝=矿山/采矿', collocation: 'mining industry' },
          { word: 'caused', pos: 'v. (pt./pp.)', meaning: '导致（cause 的过去式/过去分词）', mnemonic: 'cause(原因)→引发结果=导致', collocation: 'be caused by' },
          { word: 'surge', pos: 'n. / v.', meaning: '激增', mnemonic: '联想 surf(冲浪)→浪潮猛涨=激增', collocation: 'experience a surge', priority: true },
          { word: 'pollution', pos: 'n.', meaning: '污染', mnemonic: 'pollute(污染)+ion→弄脏环境=污染', collocation: 'air / noise pollution' },
          { word: 'pattern', pos: 'n.', meaning: '模式、规律', mnemonic: 'pat(模子)+tern→固定套路=模式', collocation: 'consumption pattern' },
          { word: 'intensity / intense', pos: 'n. / adj.', meaning: '强度 / 强烈的', mnemonic: 'in+tense(拉紧)→绷得极紧=强烈/强度', collocation: 'high-intensity work' },
          { word: 'decrease', pos: 'v. / n.', meaning: '减少、下降（不及物动词表自行下降，无被动）', mnemonic: 'de(向下)+crease(增长)→往下长=减少', collocation: 'decrease steadily by 10%', priority: true },
          { word: 'manifest', pos: 'v.', meaning: '显现、表现', mnemonic: 'mani(手)+fest(抓)→触手可及=显现', collocation: 'manifest clear signs of', priority: true },
          { word: 'sensation', pos: 'n.', meaning: '感觉、知觉', mnemonic: 'sens(感觉)+ation→身体感知=感觉', collocation: 'physical sensation' },
          { word: 'chest', pos: 'n.', meaning: '胸部', mnemonic: '胸腔似藏心肺的箱子=胸部', collocation: 'chest tightness' },
          { word: 'driven / drive', pos: 'v. (pp./v.)', meaning: '驱动、促使（driven 为过去分词）', mnemonic: 'drive(开车)→像引擎推动=驱动', collocation: 'be driven by curiosity', priority: true },
          { word: 'curiosity / curious', pos: 'n. / adj.', meaning: '好奇心 / 好奇的', mnemonic: 'cur(关心)+ious→凡事好奇追问', collocation: 'driven by curiosity' },
          { word: 'investigate', pos: 'v.', meaning: '调查、研究', mnemonic: 'in+vest(足迹)+igate→顺足迹追查=调查', collocation: 'investigate the incident', priority: true },
          { word: 'gain / regain', pos: 'v.', meaning: '获得 / 重新获得', mnemonic: 're(重新)+gain(获得)→失而复得', collocation: 'gain valuable experience', priority: true },
          { word: 'valuable', pos: 'adj.', meaning: '有价值的、宝贵的', mnemonic: 'value(价值)+able→很有价值的', collocation: 'valuable insight' },
          { word: 'manage / managed to', pos: 'v.', meaning: '设法成功做到（强调克服困难达成结果）', mnemonic: 'man(手)+age→亲手搞定=设法做成', collocation: 'manage to overcome', priority: true },
          { word: 'pinpoint', pos: 'v.', meaning: '准确找出、精准定位', mnemonic: 'pin(针)+point(点)→一针定准', collocation: 'pinpoint the source', priority: true },
          { word: 'source', pos: 'n.', meaning: '来源、源头', mnemonic: '联想 resource(资源)→水流源头=来源', collocation: 'primary source of' },
          { word: 'intention', pos: 'n.', meaning: '意图、目的', mnemonic: 'in+tent(伸展)→内心所向=意图', collocation: 'original intention' },
          { word: 'reclaim', pos: 'v.', meaning: '开垦、复垦、取回', mnemonic: 're(回)+claim(宣称)→收回荒地=复垦', collocation: 'reclaim wasteland', priority: true },
          { word: 'collaboration', pos: 'n.', meaning: '合作、协作', mnemonic: 'col(共)+labor(干活)→共同干活=协作', collocation: 'close collaboration', priority: true },
          { word: 'laid / lay', pos: 'v. (pt./pp.)', meaning: '放置、奠定（三态 lay - laid - laid）', mnemonic: 'lay下蛋放平→铺设奠定(过去式laid)', collocation: 'lay the groundwork' },
          { word: 'solid', pos: 'adj.', meaning: '坚固的、扎实的（论据/基础）', mnemonic: 'sol(稳固)+id→像固体一样结实=扎实', collocation: 'solid evidence / foundation' },
          { word: 'foundation', pos: 'n.', meaning: '基础、地基', mnemonic: 'found(建立)+ation→房子地基=基础', collocation: 'solid foundation' },
          { word: 'process', pos: 'n.', meaning: '过程、流程', mnemonic: 'pro(前)+cess(走)→向前推进=流程', collocation: 'restoration process' },
          { word: 'conscious', pos: 'adj.', meaning: '意识到的、自觉的', mnemonic: 'con+sci(知)→心知肚明=意识到的', collocation: 'environmentally conscious' },
          { word: 'boundary', pos: 'n.', meaning: '边界、界限', mnemonic: 'bound(界限)+ary→边界线', collocation: 'push the boundaries' },
          { word: 'clarity', pos: 'n.', meaning: '清晰、明确', mnemonic: 'clar(清，联想clear)+ity→清晰度', collocation: 'lack of clarity' },
          { word: 'despite', pos: 'prep.', meaning: '尽管（介词，直接接名词/动名词，不加 of）', mnemonic: 'de(向下)+spite(轻视)→无视困难=尽管', tip: '注意：despite 后直接接名词短语或动名词', collocation: 'despite intense pressure', priority: true },
          { word: 'pressure', pos: 'n.', meaning: '压力', mnemonic: 'press(按压)+ure→往下压=压力', collocation: 'under immense pressure' },
          { word: 'visual', pos: 'adj.', meaning: '视觉的', mnemonic: 'vis(看)+ual→眼睛看到的=视觉的', collocation: 'visual stimulus / aid' },
          { word: 'stimulus', pos: 'n.', meaning: '刺激物、刺激因素（复数 stimuli）', mnemonic: 'stimul(刺)+us→刺一下激发=刺激物', collocation: 'external stimulus' },
          { word: 'motivate', pos: 'v.', meaning: '激励、激发', mnemonic: 'mot(动)+ivate→驱动前行=激励', collocation: 'motivate residents to participate' },
          { word: 'resident', pos: 'n.', meaning: '居民', mnemonic: 're+sid(坐)+ent→长坐定居的人=居民', collocation: 'local residents' },
          { word: 'promote', pos: 'v.', meaning: '促进、推动', mnemonic: 'pro(前)+mot(动)→往前推动=促进', collocation: 'promote ecological restoration' },
          { word: 'restoration', pos: 'n.', meaning: '生态修复、恢复、修缮', mnemonic: 're(重新)+store(存/立)→重新恢复原貌', collocation: 'habitat / ecological restoration', priority: true }
        ]
      }
    ],
    sentences: [
      { num: '01', text: 'I will have finished this work by next Friday.', trans: '到下周五之前，我将已经完成这项工作。', note: '将来完成时：站在“下周五”这一未来节点回看已经完成的动作。' },
      { num: '02', text: 'I will finish this work soon.', trans: '我很快就会完成这项工作。', tip: '注意：助动词/情态动词 will 后必须接动词原形' }
    ],
    grammar: [
      {
        title: '筑基课 1｜将来完成时（will have + done）',
        ieltsAlert: '雅思 Task 1 未来预测图 7.0+ 核心杀手锏',
        summary: '以未来某一时间点为参照，表示<strong>“到那时为止已经完成”</strong>的动作或<strong>“一直持续到那时”</strong>的状态。',
        table: {
          headers: ['句型', '标准结构公式', '典型时间标志词'],
          rows: [
            { cells: ['肯定句', '主语 + [[*will have + 过去分词]]', '[[*by + 将来时间]]（by 2030 / by next Friday）'], alert: true },
            ['否定句', '主语 + will not (won’t) have + 过去分词', 'by then（到那时）'],
            ['一般疑问句', 'Will + 主语 + have + 过去分词？', '[[?by the time + 一般现在时]] / before / in + 一段时间']
          ]
        },
        bullets: [
          '<strong>用法 1（已完成）</strong>：到未来某时间点前已结束。例：<em>By 2030, renewable energy <mark class="ielts-core">will have replaced</mark> half of fossil fuels.</em>',
          '<strong>用法 2（持续状态）</strong>：常与 <code>live, work, study, know</code> 等持续性动词连用。例：<em>By next July, I will have lived in this city for five years.</em>'
        ],
        examWarning: '在雅思小作文未来年份预测图（如 2030 / 2050）中，穿插 1–2 句 <code>By 2035, ... will have been reduced</code> 或 <code>be projected to</code>，可直接超越只会写 <code>will increase</code> 的 6 分考生。'
      },
      {
        title: '筑基课 2｜被动语态（= 把“被操作的对象”推到主角位置）全景矩阵',
        ieltsAlert: '雅思 Task 1 流程图 & 地图题 70% 句型底座',
        summary: '核心公式（<code>be + done</code>）：<strong>时态全靠 be 动词变化，过去分词 done 永远不变</strong>；动作执行者用 by phrase（如 by him）引出，学术写作中常省略。',
        table: {
          headers: ['时态 / 类别', '被动结构公式', '主动原句', '被动转换'],
          rows: [
            ['一般现在时', '[[*am/is/are + done]]', 'He writes the letter.', 'The letter is written by him.'],
            ['一般过去时', 'was/were + done', 'He wrote the letter.', 'The letter was written by him.'],
            ['一般将来时', 'will be + done', 'He will write the letter.', 'The letter will be written by him.'],
            { cells: ['现在进行时', '[[!am/is/are being + done]]（切勿漏 being）', 'He is writing the letter.', 'The letter is being written by him.'], alert: true },
            ['过去进行时', 'was/were being + done', 'He was writing the letter.', 'The letter was being written by him.'],
            { cells: ['现在完成时', '[[!has/have been + done]]（地图题高频）', 'He has written the letter.', 'The letter has been written by him.'], alert: true },
            ['过去完成时', 'had been + done', 'He had written the letter.', 'The letter had been written by him.'],
            ['将来完成时', '[[*will have been + done]]', 'He will have written the letter.', 'The letter will have been written by him.'],
            ['含情态动词', '[[*情态动词 + be + done]]', 'He can write the letter.', 'The letter can be written by him.']
          ]
        },
        examWarning: '① 地图题“从过去到现在的变化”必用<mark class="ielts-core">现在完成被动</mark>（<code>has been replaced by</code>）；② 流程图必用<mark class="ielts-core">一般现在被动</mark>；③ <code>decrease / rise / happen / occur</code> 为不及物动词，<mark class="ielts-alert">严禁写成 is decreased / was happened</mark>！'
      }
    ]
  },

  module2: {
    meaningGuides: [
      { word: 'despite', core: 'prep. 尽管（后接名词 / 动名词 / the fact that 从句）', tip: '等同于 in spite of，本身已是完整介词，直接接宾语即可。' },
      { word: 'manage to do', core: 'v. 设法成功做成（强调克服困难后达成结果）', tip: '等同于 succeed in doing，比 try to do 多了一层“最终成功”的含义。' },
      { word: 'restoration', core: 'n. 生态修复、古建筑修缮、秩序恢复', tip: '雅思阅读高频主题词：ecological restoration / building restoration。' },
      { word: 'decrease / dwindle', core: 'v. 减少、逐渐萎缩（不及物动词，无被动）', tip: '小作文动态图与环保阅读高频核心动词。' }
    ],
    collocations: [
      { phrase: 'be driven by curiosity / profit', meaning: '受好奇心 / 利益驱动', context: '被动语态与分词状语高频表达' },
      { phrase: 'despite intense pressure', meaning: '尽管面临巨大压力', context: '高级替换 although there is much pressure' },
      { phrase: 'manage to pinpoint the source', meaning: '设法精准查明源头', context: '阅读与写作问题解决类核心搭配' },
      { phrase: 'promote ecological restoration', meaning: '推动生态修复', context: '环保类大作文 7 分词汇搭配' },
      { phrase: 'decrease steadily / sharply', meaning: '稳步 / 急剧下降', context: '小作文动态图必背搭配' },
      { phrase: 'lay the groundwork for', meaning: '为……打下前期基础', context: '替换 lay a foundation，丰富词汇多样性' }
    ],
    paraphrases: [
      { source: 'investigate / examine', target: 'look into / scrutinize / probe', category: '阅读同替' },
      { source: 'decrease', target: 'decline / drop / dwindle', category: '小作文同替' },
      { source: 'manage to do', target: 'succeed in doing / accomplish', category: '阅读同替' },
      { source: 'despite', target: 'in spite of / notwithstanding', category: '写作升级' },
      { source: 'local residents', target: 'inhabitants / community members', category: '写作同替' },
      { source: 'restoration', target: 'rehabilitation / recovery / renewal', category: '阅读同替' }
    ]
  },

  module3: {
    intro: '将今日的【将来完成时】与【被动语态】融入雅思小作文（流程图/未来预测图）及大作文，展现学术客观性与时态掌控力。',
    upgrades: [
      {
        badge: 'Writing Task 1 · 未来预测图 7.0 示范',
        original: 'I will finish this work by next Friday. / The pollution will decrease.',
        upgraded: 'By 2035, carbon emissions from the mining sector are projected to have been reduced significantly, while over half of the degraded land will have been reclaimed through sustained restoration efforts.',
        translation: '到 2035 年，采矿业的碳排放预计将大幅减少，同时超过一半的退化土地将通过持续的修复努力得以复垦。',
        breakdown: [
          { role: '未来截止时间状语', text: 'By 2035,', tone: 'burgundy' },
          { role: '客观预测 + 完成被动', text: 'carbon emissions ... are projected to have been reduced significantly', tone: 'indigo' },
          { role: '对比从句（将来完成被动）', text: 'while over half of the degraded land will have been reclaimed', tone: 'forest' }
        ],
        band7Tip: '雅思小作文遇到 2030/2035 等未来年份数据时，使用 <code>by + 年份 + will have been done</code> 或 <code>be projected to</code> 能瞬间拉开与 6 分句的差距。'
      },
      {
        badge: 'Writing Task 2 · 客观学术被动 7.0 示范',
        original: 'Driven by curiosity, we managed to pinpoint the source despite intense pressure.',
        upgraded: 'Despite mounting financial pressure, substantial resources must be allocated to investigating the primary source of urban pollution so that long-term ecological restoration can be achieved.',
        translation: '尽管面临日益增加的财政压力，仍必须投入大量资源调查城市污染的主要源头，以实现长期的生态修复。',
        breakdown: [
          { role: '介词让步短语', text: 'Despite mounting financial pressure,', tone: 'burgundy' },
          { role: '情态被动主干', text: 'substantial resources must be allocated to investigating the primary source', tone: 'slate' },
          { role: '目的从句（情态被动）', text: 'so that long-term ecological restoration can be achieved', tone: 'indigo' }
        ],
        band7Tip: '用 <code>be allocated to doing</code>（注意 to 为介词）和情态被动语态替代主观表达，立刻呈现 7 分学术正式语域。'
      }
    ]
  },

  module4: {
    takeaways: [
      '<strong>将来完成时铁律</strong>：只要看到 <code>by + 将来时间点</code>，立刻启用 <code>will have done</code>（主动）或 <code>will have been done</code>（被动）。',
      '<strong>被动语态万能公式</strong>：全部 9 种被动变化均遵循<strong>“时态给 be，动词变 done”</strong>；雅思流程图与大作文客观论述中，被动语态是提升学术感的核心利器。',
      '<strong>介词 despite 铁律</strong>：<code>despite</code> 后直接接名词或动名词短语，结构简洁紧凑。'
    ],
    pitfalls: [
      { title: '雷区 1：助动词 / 情态动词后必须接动词原形', detail: '<code>will / can / must / should / may</code> 后永远紧跟动词原形（<code>will finish / can achieve</code>），不受主语人称和时态变形影响。' },
      { title: '雷区 2：进行被动与完成被动的助动词链', detail: '现在进行被动必须完整写出 <code>is/are being done</code>，现在完成被动必须完整写出 <code>has/have been done</code>，<mark class="ielts-alert">切勿漏写 being / been</mark>。', critical: true },
      { title: '雷区 3：不及物动词无被动语态', detail: '<code>happen / occur / appear / decrease / surge</code> 表示“发生、下降、激增”时均为不及物动词，<mark class="ielts-alert">绝对禁用被动语态</mark>。', critical: true }
    ],
    quiz: [
      { q: '填空：______ (Despite / Although) the intense pressure, the team managed ______ (complete) the restoration.', a: 'Despite; to complete（despite 后接名词短语；manage to do）' },
      { q: '填空：By the end of this decade, the new policy ______ (implement) across all major cities.', a: 'will have been implemented（将来完成时的被动语态）' },
      { q: '选词：A sudden surge in dust pollution ______ (occurred / was occurred) near the mining site last month.', a: 'occurred（occur 为不及物动词，无被动语态）' }
    ]
  }
};
