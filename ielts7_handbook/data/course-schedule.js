export const COURSE_START_DATE = '2026-12-07';
export const COURSE_END_DATE = '2027-03-07';

export const SUBJECT_META = {
  overview: { label: '开班概况', icon: '🧭', badge: '听说读写概况', color: 'cobalt' },
  listening: { label: '听力课', icon: '🎧', badge: '听力', color: 'cobalt' },
  speaking: { label: '口语课', icon: '🎙️', badge: '口语', color: 'crimson' },
  reading: { label: '阅读课', icon: '📖', badge: '阅读', color: 'emerald' },
  writing: { label: '写作课', icon: '✍️', badge: '写作', color: 'amber' },
  review: { label: '巩固复习', icon: '🔁', badge: '无课巩固日', color: 'violet' },
  holiday: { label: '假期巩固', icon: '🏮', badge: '假期自主打卡', color: 'slate' },
  mock: { label: '模考日', icon: '📝', badge: '阶段模考', color: 'crimson' }
};

export const COURSE_SCHEDULE = [
  // Week 1 (2026-12-07 ~ 2026-12-13)
  { date: '2026-12-07', week: 1, weekday: '周一', subject: 'overview', title: '听说读写概况' },
  { date: '2026-12-08', week: 1, weekday: '周二', subject: 'reading', title: '阅读1：长难句理解' },
  { date: '2026-12-09', week: 1, weekday: '周三', subject: 'speaking', title: '口语1：Part1 基本答题思路和框架' },
  { date: '2026-12-10', week: 1, weekday: '周四', subject: 'writing', title: '写作1：议论文写作基础' },
  { date: '2026-12-11', week: 1, weekday: '周五', subject: 'listening', title: '听力1：听力考题重难点+备考指南+数字字母类信息基本功充实' },
  { date: '2026-12-12', week: 1, weekday: '周六', subject: 'review', title: '巩固复习' },
  { date: '2026-12-13', week: 1, weekday: '周日', subject: 'review', title: '巩固复习' },

  // Week 2 (2026-12-14 ~ 2026-12-20)
  { date: '2026-12-14', week: 2, weekday: '周一', subject: 'writing', title: '写作2：议论文写作基础能力训练' },
  { date: '2026-12-15', week: 2, weekday: '周二', subject: 'review', title: '巩固复习' },
  { date: '2026-12-16', week: 2, weekday: '周三', subject: 'listening', title: '听力2：基础填空题--列表' },
  { date: '2026-12-17', week: 2, weekday: '周四', subject: 'review', title: '巩固复习' },
  { date: '2026-12-18', week: 2, weekday: '周五', subject: 'speaking', title: '口语2：Part2 个人陈述思路及串题方法' },
  { date: '2026-12-19', week: 2, weekday: '周六', subject: 'reading', title: '阅读2：逻辑关系讲解' },
  { date: '2026-12-20', week: 2, weekday: '周日', subject: 'review', title: '巩固复习' },

  // Week 3 (2026-12-21 ~ 2026-12-27)
  { date: '2026-12-21', week: 3, weekday: '周一', subject: 'review', title: '巩固复习' },
  { date: '2026-12-22', week: 3, weekday: '周二', subject: 'writing', title: '写作3：图表写作基础' },
  { date: '2026-12-23', week: 3, weekday: '周三', subject: 'listening', title: '听力3：基础填空题--表格' },
  { date: '2026-12-24', week: 3, weekday: '周四', subject: 'reading', title: '阅读3：段落结构分析' },
  { date: '2026-12-25', week: 3, weekday: '周五', subject: 'speaking', title: '口语3：Part3 基本方法和技巧' },
  { date: '2026-12-26', week: 3, weekday: '周六', subject: 'review', title: '巩固复习' },
  { date: '2026-12-27', week: 3, weekday: '周日', subject: 'writing', title: '写作4：环境&媒体类话题词汇及观点；政府&工作类话题词汇及观点' },

  // Week 4 (2026-12-28 ~ 2027-01-03)
  { date: '2026-12-28', week: 4, weekday: '周一', subject: 'review', title: '巩固复习' },
  { date: '2026-12-29', week: 4, weekday: '周二', subject: 'listening', title: '听力4：进阶填空题--p1p3 基于对话讨论的句子补全' },
  { date: '2026-12-30', week: 4, weekday: '周三', subject: 'reading', title: '阅读4：雅思阅读定位方法' },
  { date: '2026-12-31', week: 4, weekday: '周四', subject: 'speaking', title: '口语4：part1&3 常见回答句型' },
  { date: '2027-01-01', week: 4, weekday: '周五', subject: 'holiday', title: '元旦假期' },
  { date: '2027-01-02', week: 4, weekday: '周六', subject: 'holiday', title: '元旦假期' },
  { date: '2027-01-03', week: 4, weekday: '周日', subject: 'holiday', title: '元旦假期' },

  // Week 5 (2027-01-04 ~ 2027-01-10)
  { date: '2027-01-04', week: 5, weekday: '周一', subject: 'writing', title: '写作5：教育&科技类话题词汇及观点；犯罪&旅游类话题词汇及观点' },
  { date: '2027-01-05', week: 5, weekday: '周二', subject: 'review', title: '巩固复习' },
  { date: '2027-01-06', week: 5, weekday: '周三', subject: 'listening', title: '听力5：进阶填空题--p4 基于短文理解的句子补全' },
  { date: '2027-01-07', week: 5, weekday: '周四', subject: 'speaking', title: '口语5：part2 话题词汇及表达&part3答题策略' },
  { date: '2027-01-08', week: 5, weekday: '周五', subject: 'reading', title: '阅读5：填空题解题方法' },
  { date: '2027-01-09', week: 5, weekday: '周六', subject: 'writing', title: '写作6：小作文数据描述方法' },
  { date: '2027-01-10', week: 5, weekday: '周日', subject: 'review', title: '巩固复习' },

  // Week 6 (2027-01-11 ~ 2027-01-17)
  { date: '2027-01-11', week: 6, weekday: '周一', subject: 'listening', title: '听力6：地图题专题板块(地图信息整合方法+方向方位/路径移动录音线索捕捉)' },
  { date: '2027-01-12', week: 6, weekday: '周二', subject: 'reading', title: '阅读6：判断题解题方法' },
  { date: '2027-01-13', week: 6, weekday: '周三', subject: 'writing', title: '写作7：大作文通用逻辑链' },
  { date: '2027-01-14', week: 6, weekday: '周四', subject: 'speaking', title: '口语6：流利度&发音提升方法' },
  { date: '2027-01-15', week: 6, weekday: '周五', subject: 'listening', title: '听力7：基础单选题--基于p2 简单题干&短选项' },
  { date: '2027-01-16', week: 6, weekday: '周六', subject: 'review', title: '巩固复习' },
  { date: '2027-01-17', week: 6, weekday: '周日', subject: 'review', title: '巩固复习' },

  // Week 7 (2027-01-18 ~ 2027-01-24)
  { date: '2027-01-18', week: 7, weekday: '周一', subject: 'writing', title: '写作8：写作常见语法错误' },
  { date: '2027-01-19', week: 7, weekday: '周二', subject: 'speaking', title: '口语7：词汇&语法丰富度' },
  { date: '2027-01-20', week: 7, weekday: '周三', subject: 'listening', title: '听力8：进阶单选题--基于p3 复杂题干&长选项' },
  { date: '2027-01-21', week: 7, weekday: '周四', subject: 'reading', title: '阅读7：选择题解题方法' },
  { date: '2027-01-22', week: 7, weekday: '周五', subject: 'speaking', title: '口语8：Part1必考话题&日常问答策略' },
  { date: '2027-01-23', week: 7, weekday: '周六', subject: 'writing', title: '写作9：写作常考话题解析' },
  { date: '2027-01-24', week: 7, weekday: '周日', subject: 'review', title: '巩固复习' },

  // Week 8 (2027-01-25 ~ 2027-01-31)
  { date: '2027-01-25', week: 8, weekday: '周一', subject: 'listening', title: '听力9：基础多选题P2' },
  { date: '2027-01-26', week: 8, weekday: '周二', subject: 'reading', title: '阅读8：匹配题解题方法' },
  { date: '2027-01-27', week: 8, weekday: '周三', subject: 'speaking', title: '口语9：Part 2如何构思' },
  { date: '2027-01-28', week: 8, weekday: '周四', subject: 'writing', title: '写作10：大作文破题思路&开头段写作' },
  { date: '2027-01-29', week: 8, weekday: '周五', subject: 'review', title: '巩固复习' },
  { date: '2027-01-30', week: 8, weekday: '周六', subject: 'reading', title: '阅读9：headings 解题方法' },
  { date: '2027-01-31', week: 8, weekday: '周日', subject: 'listening', title: '听力10：进阶多选题 p3' },

  // Week 9 (2027-02-01 ~ 2027-02-07)
  { date: '2027-02-01', week: 9, weekday: '周一', subject: 'speaking', title: '口语10：Part1答题思路' },
  { date: '2027-02-02', week: 9, weekday: '周二', subject: 'reading', title: '阅读10：套题分析1' },
  { date: '2027-02-03', week: 9, weekday: '周三', subject: 'writing', title: '写作11：核心段拓展方法' },
  { date: '2027-02-04', week: 9, weekday: '周四', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-05', week: 9, weekday: '周五', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-06', week: 9, weekday: '周六', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-07', week: 9, weekday: '周日', subject: 'holiday', title: '春节假期' },

  // Week 10 (2027-02-08 ~ 2027-02-14)
  { date: '2027-02-08', week: 10, weekday: '周一', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-09', week: 10, weekday: '周二', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-10', week: 10, weekday: '周三', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-11', week: 10, weekday: '周四', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-12', week: 10, weekday: '周五', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-13', week: 10, weekday: '周六', subject: 'holiday', title: '春节假期' },
  { date: '2027-02-14', week: 10, weekday: '周日', subject: 'listening', title: '听力11：归类型匹配题(观点型选项+关键词选项)' },

  // Week 11 (2027-02-15 ~ 2027-02-21)
  { date: '2027-02-15', week: 11, weekday: '周一', subject: 'reading', title: '阅读11：套题分析2' },
  { date: '2027-02-16', week: 11, weekday: '周二', subject: 'speaking', title: '口语11：Part2基本答题思路(人事地物)' },
  { date: '2027-02-17', week: 11, weekday: '周三', subject: 'writing', title: '写作12：观点类题型写作方法' },
  { date: '2027-02-18', week: 11, weekday: '周四', subject: 'listening', title: '听力12：配对型匹配题(短选项+长选项)' },
  { date: '2027-02-19', week: 11, weekday: '周五', subject: 'reading', title: '阅读12：套题分析3' },
  { date: '2027-02-20', week: 11, weekday: '周六', subject: 'speaking', title: '口语12：Part2串题方法' },
  { date: '2027-02-21', week: 11, weekday: '周日', subject: 'review', title: '巩固复习' },

  // Week 12 (2027-02-22 ~ 2027-02-28)
  { date: '2027-02-22', week: 12, weekday: '周一', subject: 'writing', title: '写作13：讨论类题型和分析报告类题型' },
  { date: '2027-02-23', week: 12, weekday: '周二', subject: 'reading', title: '阅读13：套题分析4' },
  { date: '2027-02-24', week: 12, weekday: '周三', subject: 'listening', title: '听力13：p3 学科专业板块' },
  { date: '2027-02-25', week: 12, weekday: '周四', subject: 'speaking', title: '口语13：Part3答题思路和技巧' },
  { date: '2027-02-26', week: 12, weekday: '周五', subject: 'reading', title: '阅读14：解题方法总结' },
  { date: '2027-02-27', week: 12, weekday: '周六', subject: 'listening', title: '听力14：p4 校园生活板块' },
  { date: '2027-02-28', week: 12, weekday: '周日', subject: 'mock', title: '听力阅读模考', mockSubjects: ['listening', 'reading'] },

  // Week 13 (2027-03-01 ~ 2027-03-07)
  { date: '2027-03-01', week: 13, weekday: '周一', subject: 'writing', title: '写作14：小作文常规图表' },
  { date: '2027-03-02', week: 13, weekday: '周二', subject: 'speaking', title: '口语14：Part2&3 (人物事件类真题)' },
  { date: '2027-03-03', week: 13, weekday: '周三', subject: 'reading', title: '阅读15：模考套题讲解' },
  { date: '2027-03-04', week: 13, weekday: '周四', subject: 'listening', title: '听力15：套题精讲' },
  { date: '2027-03-05', week: 13, weekday: '周五', subject: 'speaking', title: '口语15：Part2&3 (地点物品类真题)' },
  { date: '2027-03-06', week: 13, weekday: '周六', subject: 'writing', title: '写作15：小作文地图流程' },
  { date: '2027-03-07', week: 13, weekday: '周日', subject: 'mock', title: '口语写作模考', mockSubjects: ['speaking', 'writing'] }
];

// Wanglu Corpus Plan A Matrix (Order per study guide: Ch8 -> Ch3 -> Ch4 -> Ch11 -> Ch5)
export const WANGLU_CHAPTERS = [
  {
    id: 'ch8',
    order: 1,
    title: 'Chapter 8 · 雅思听力生存语料库',
    subtitle: '数字 / 字母 / 钱数 / 地址 / 日期 / 专业（基础必过）',
    allowSpeeds: ['1.0', '1.2', '1.5'],
    note: '顺序第1站：每个板块先1.0x盲听→改错→达90%后提速1.2x→1.5x',
    tests: [
      { id: 'ch8_t1_1', group: '训练1·数字', label: 'Test 1（基本 + 特殊1/2）' },
      { id: 'ch8_t1_2', group: '训练1·数字', label: 'Test 2（基本 + 特殊1/2）' },
      { id: 'ch8_t1_3', group: '训练1·数字', label: 'Test 3（基本 + 特殊1/2）' },
      { id: 'ch8_t1_4', group: '训练1·数字', label: 'Test 4（基本 + 特殊1/2）' },
      { id: 'ch8_t1_5', group: '训练1·数字', label: 'Test 5（基本 + 特殊1/2）' },
      { id: 'ch8_t2_1', group: '训练2·字母数字', label: 'Test 1（基本 + 特殊1/2）' },
      { id: 'ch8_t2_2', group: '训练2·字母数字', label: 'Test 2（基本 + 特殊1/2）' },
      { id: 'ch8_t2_3', group: '训练2·字母数字', label: 'Test 3（基本 + 特殊1/2）' },
      { id: 'ch8_t3_1', group: '训练3·钱数', label: '钱数语料（基本 + 特殊1/2）' },
      { id: 'ch8_t4_0', group: '训练4·地址', label: '常见词汇（基本 + 特殊1/2）' },
      { id: 'ch8_t4_1', group: '训练4·地址', label: 'Test 1（基本 + 特殊1/2）' },
      { id: 'ch8_t4_2', group: '训练4·地址', label: 'Test 2（基本 + 特殊1/2）' },
      { id: 'ch8_t4_3', group: '训练4·地址', label: 'Test 3（基本 + 特殊1/2）' },
      { id: 'ch8_t5_1', group: '训练5·日期', label: 'Test 1（基本 + 特殊1/2）' },
      { id: 'ch8_t5_2', group: '训练5·日期', label: 'Test 2（基本 + 特殊1/2）' },
      { id: 'ch8_t5_3', group: '训练5·日期', label: 'Test 3（基本 + 特殊1/2）' },
      { id: 'ch8_t6_1', group: '训练6·专业', label: '专业语料（基本 + 特殊1/2）' }
    ]
  },
  {
    id: 'ch3',
    order: 2,
    title: 'Chapter 3 · 雅思听力特别名词语料库',
    subtitle: '高频名词拼写核心（横向 Test 1-9 / 纵向 Test 1-9）',
    allowSpeeds: ['1.0', '1.2', '1.5'],
    note: '顺序第2站：每天可刷 5-10 个 Test，整章听完再对答案改错',
    tests: [
      { id: 'ch3_h1', group: '横向测试', label: 'Test 1 横向' },
      { id: 'ch3_h2', group: '横向测试', label: 'Test 2 横向' },
      { id: 'ch3_h3', group: '横向测试', label: 'Test 3 横向' },
      { id: 'ch3_h4', group: '横向测试', label: 'Test 4 横向' },
      { id: 'ch3_h5', group: '横向测试', label: 'Test 5 横向' },
      { id: 'ch3_h6', group: '横向测试', label: 'Test 6 横向' },
      { id: 'ch3_h7', group: '横向测试', label: 'Test 7 横向' },
      { id: 'ch3_h8', group: '横向测试', label: 'Test 8 横向' },
      { id: 'ch3_h9', group: '横向测试', label: 'Test 9 横向' },
      { id: 'ch3_v1', group: '纵向测试', label: 'Test 1 纵向' },
      { id: 'ch3_v2', group: '纵向测试', label: 'Test 2 纵向' },
      { id: 'ch3_v3', group: '纵向测试', label: 'Test 3 纵向' },
      { id: 'ch3_v4', group: '纵向测试', label: 'Test 4 纵向' },
      { id: 'ch3_v5', group: '纵向测试', label: 'Test 5 纵向' },
      { id: 'ch3_v6', group: '纵向测试', label: 'Test 6 纵向' },
      { id: 'ch3_v7', group: '纵向测试', label: 'Test 7 纵向' },
      { id: 'ch3_v8', group: '纵向测试', label: 'Test 8 纵向' },
      { id: 'ch3_v9', group: '纵向测试', label: 'Test 9 纵向' }
    ]
  },
  {
    id: 'ch4',
    order: 3,
    title: 'Chapter 4 · 雅思听力形容词副词语料库',
    subtitle: '形容词 Test 1-3 + 副词 Test（横向 / 纵向）',
    allowSpeeds: ['1.0', '1.2', '1.5'],
    note: '顺序第3站：形容词副词常作填空修饰与选择同义替换',
    tests: [
      { id: 'ch4_h1', group: '横向测试', label: '形容词 Test 1 横向' },
      { id: 'ch4_h2', group: '横向测试', label: '形容词 Test 2 横向' },
      { id: 'ch4_h3', group: '横向测试', label: '形容词 Test 3 横向' },
      { id: 'ch4_h4', group: '横向测试', label: '副词 Test 横向' },
      { id: 'ch4_v1', group: '纵向测试', label: '形容词 Test 1 纵向' },
      { id: 'ch4_v2', group: '纵向测试', label: '形容词 Test 2 纵向' },
      { id: 'ch4_v3', group: '纵向测试', label: '形容词 Test 3 纵向' },
      { id: 'ch4_v4', group: '纵向测试', label: '副词 Test 纵向' }
    ]
  },
  {
    id: 'ch11',
    order: 4,
    title: 'Chapter 11 · 《剑10》专用测试',
    subtitle: 'Section 1–4 综合检验（按真题节奏）',
    allowSpeeds: ['1.0', '1.2', '1.5'],
    note: '顺序第4站：达90%正确率后同样可提速至 1.2x → 1.5x',
    tests: [
      { id: 'ch11_s1', group: '剑10测试', label: 'Section 1' },
      { id: 'ch11_s2', group: '剑10测试', label: 'Section 2' },
      { id: 'ch11_s3', group: '剑10测试', label: 'Section 3' },
      { id: 'ch11_s4', group: '剑10测试', label: 'Section 4' }
    ]
  },
  {
    id: 'ch5',
    order: 5,
    title: 'Chapter 5 · 吞音连读混合训练语料库',
    subtitle: '横向 Test 1-12 / 纵向 Test 1-12（固定原速 1.0x）',
    allowSpeeds: ['1.0'],
    note: '顺序第5站（注意：指南明确「第 5 章不用调倍速听」，1.0x 正确率达 90%+ 即通关）',
    tests: [
      { id: 'ch5_h1', group: '横向测试', label: 'Test 1 横向' },
      { id: 'ch5_h2', group: '横向测试', label: 'Test 2 横向' },
      { id: 'ch5_h3', group: '横向测试', label: 'Test 3 横向' },
      { id: 'ch5_h4', group: '横向测试', label: 'Test 4 横向' },
      { id: 'ch5_h5', group: '横向测试', label: 'Test 5 横向' },
      { id: 'ch5_h6', group: '横向测试', label: 'Test 6 横向' },
      { id: 'ch5_h7', group: '横向测试', label: 'Test 7 横向' },
      { id: 'ch5_h8', group: '横向测试', label: 'Test 8 横向' },
      { id: 'ch5_h9', group: '横向测试', label: 'Test 9 横向' },
      { id: 'ch5_h10', group: '横向测试', label: 'Test 10 横向' },
      { id: 'ch5_h11', group: '横向测试', label: 'Test 11 横向' },
      { id: 'ch5_h12', group: '横向测试', label: 'Test 12 横向' },
      { id: 'ch5_v1', group: '纵向测试', label: 'Test 1 纵向' },
      { id: 'ch5_v2', group: '纵向测试', label: 'Test 2 纵向' },
      { id: 'ch5_v3', group: '纵向测试', label: 'Test 3 纵向' },
      { id: 'ch5_v4', group: '纵向测试', label: 'Test 4 纵向' },
      { id: 'ch5_v5', group: '纵向测试', label: 'Test 5 纵向' },
      { id: 'ch5_v6', group: '纵向测试', label: 'Test 6 纵向' },
      { id: 'ch5_v7', group: '纵向测试', label: 'Test 7 纵向' },
      { id: 'ch5_v8', group: '纵向测试', label: 'Test 8 纵向' },
      { id: 'ch5_v9', group: '纵向测试', label: 'Test 9 纵向' },
      { id: 'ch5_v10', group: '纵向测试', label: 'Test 10 纵向' },
      { id: 'ch5_v11', group: '纵向测试', label: 'Test 11 纵向' },
      { id: 'ch5_v12', group: '纵向测试', label: 'Test 12 纵向' }
    ]
  }
];
