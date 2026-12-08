/**
 * 每日增量更新标准模板（复制为 YYYY-MM-DD.js 后填写内容，运行 node src/render.mjs 自动编译导出 PDF）
 *
 * 硬性规范（自动遵循）：
 * 1. 100% 净化精校：严禁写入任何错误拼写或错句，仅保留标准英文 + 极简防坑提示（tip）
 * 2. 100% 国际音标：同步在 data/ipa-dict.js 补充新词英式音标（构建期自动校验）
 * 3. 100% 极简记忆法：每个词条必填 mnemonic（15字以内：词根拆解 / 熟词联想 / 画面谐音）
 * 4. 100% 高频搭配中文翻译：每个词条必填 collocationTrans（或写入 data/colloc-trans.js 字典，构建期自动校验）
 * 5. 100% 地道中文翻译：每条语境例句必填 trans，语法对照例句同步附中文翻译
 * 6. 重点词标记：雅思听读写最高频核心词设置 priority: true（自动渲染亮蓝徽章 + ★ 优先掌握）
 * 7. 白话语法标注：专业语法术语旁括号附大白话解释（如：非限制性定语从句 = 逗号后顺便补充的画外音滤镜）
 */
export default {
  id: '2026-11-26',
  monthLabel: '2026 · NOV',
  dayNum: '26',
  dateFull: '2026年11月26日',
  title: '今日学习主题标题',
  subtitle: 'English Subtitle · Core Lexis & Grammar Focus',
  tags: ['精校词表 N 词', '标准例句 N 句', '今日核心语法主题'],
  isLatest: false,
  ironLaw: '可选：今日最核心的一句底层语法白话铁律（支持 <strong> 加粗）。',

  module1: {
    vocabGroups: [
      {
        title: '精校核心词表（N 词）',
        note: '全量精校，深墨蓝星标为雅思阅读写作最高频必背词。',
        items: [
          {
            word: 'mitigate',
            pos: 'v.',
            meaning: '缓解、减轻（问题/风险）',
            mnemonic: 'mit(温和)+igate→让危机变温和=缓解',
            tip: '注意：常搭配 risk / impact / damage',
            collocation: 'mitigate the adverse impact',
            collocationTrans: '减轻不利影响',
            priority: true
          }
        ]
      }
    ],
    sentences: [
      {
        num: '01',
        group: '主题标签',
        text: 'Governments should take proactive measures to mitigate the adverse impact of climate change.',
        trans: '政府应当采取积极措施，以减轻气候变化带来的不利影响。',
        tip: '可选：简短防坑语法提示',
        note: '可选：句式结构解析'
      }
    ],
    grammar: [
      {
        title: '筑基课 1｜语法术语（= 大白话解释）',
        summary: '一句话白话总结核心规则。',
        table: {
          headers: ['类别', '标准公式', '标准例句（含中文翻译）'],
          rows: [
            ['类别 1', '公式', 'Example sentence.（中文翻译）']
          ]
        },
        bullets: [
          '<strong>要点 1</strong>：说明文字。例：<em>Example sentence.</em>（中文翻译）'
        ]
      }
    ]
  },

  module2: {
    meaningGuides: [
      { word: 'mitigate', core: 'v. 缓解、减轻', tip: '写作 7 分高频替换 reduce / ease。' }
    ],
    collocations: [
      { phrase: 'mitigate the risk of', meaning: '降低……的风险', context: '大作文高频动宾搭配' }
    ],
    paraphrases: [
      { source: 'reduce damage', target: 'mitigate / alleviate harm', category: '写作升级' }
    ]
  },

  module3: {
    intro: '将今日核心语法与高频词汇融合，升级为雅思 7.0+ 示范句。',
    upgrades: [
      {
        badge: 'Writing Task 2 · 主题 7.0+ 示范',
        original: '基础对照句。',
        upgraded: 'Band 7.0+ upgraded model sentence.',
        translation: '地道中文翻译。',
        breakdown: [
          { role: '语法成分（= 白话解释）', text: 'Clause or phrase', tone: 'indigo' }
        ],
        band7Tip: '7.0 提分要点解析。'
      }
    ]
  },

  module4: {
    takeaways: [
      '<strong>核心要点 1</strong>：总结内容。',
      '<strong>核心要点 2</strong>：总结内容。',
      '<strong>核心要点 3</strong>：总结内容。'
    ],
    pitfalls: [
      { title: '雷区 1：标题', detail: '避坑细节。' },
      { title: '雷区 2：标题', detail: '避坑细节。' },
      { title: '雷区 3：标题', detail: '避坑细节。' }
    ],
    quiz: [
      { q: '填空题 1', a: '参考答案 1' },
      { q: '填空题 2', a: '参考答案 2' },
      { q: '选词题 3', a: '参考答案 3' }
    ]
  }
};
