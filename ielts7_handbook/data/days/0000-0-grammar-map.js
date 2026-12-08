export default {
  id: 'module-00a',
  isGrammarMap: true,
  monthLabel: 'MOD 00-A',
  tocSmallLabel: '00-A',
  dayNum: 'MAP',
  dateFull: 'Module 00-A · 零基础语法白话地图（说人话版）',
  tocBadge: '开篇地基 · 必看速查',
  title: '零基础语法白话地图（拍电影 / 建房子说人话版）',
  subtitle: 'Plain-English Grammar Blueprint · 7 Sentence Roles, 5 Core Skeletons, 10 Parts of Speech & Anti-Bare-Noun Rule',
  tags: ['句子 7 大角色', '五大基本句型骨架', '十大词性分工', '冠词与防裸奔铁律'],

  ironLaw: '学语法的核心秘密：再吓人的雅思长难句，本质都是“拍电影”——先找唯一的<mark class="ielts-core">主角（主语）</mark>和<mark class="ielts-alert">核心动作（1 个谓语动词）</mark>，其他所有长长短短的修饰成分，全都是“美颜滤镜（定语）”和“时间地点背景板（状语）”！',

  // ① 句子 7 大角色（拍电影分工图）
  sevenRoles: [
    { role: '主语 (S)', metaphor: '🎬 电影主角', plain: '这句话到底在说“谁”或“什么事”。', example: 'I love coffee. / Swimming is fun.', note: '通常由名词、代词，或穿了名词外衣的动名词（doing）来演。' },
    { role: '谓语 (V)', metaphor: '⚡ 核心动作', plain: '主角发出的核心动作，决定整句话的[[*时态]]。', example: 'She works hard. / The sun sank.', note: '[[!铁律：一个简单句只能有 1 个谓语动词！]]多余动作必须变非谓语。', alert: true },
    { role: '宾语 (O)', metaphor: '🎯 动作对象', plain: '核心动作打在谁身上（承受动作的人或物）。', example: 'I read a book. / We reduced pollution.', note: '跟在及物动词或介词后面，同样由名词、代词或动名词担任。' },
    { role: '表语 (P)', metaphor: '🏷️ 给主角贴标签', plain: '跟在 be 动词/感官系动词后，说明主角“是什么”或“怎么样”。', example: 'The plan is rigid. / He became a tutor.', note: '系动词（be / become / feel / seem）像等号“=”，把主角和标签连起来。' },
    { role: '定语 (Attr)', metaphor: '✨ 名词美颜滤镜', plain: '专门用来修饰名词的词/短语/从句，回答“什么样的……”。', example: 'a rigid mindset / the man standing there', note: '短滤镜放名词前（a broken window），长滤镜（分词短语/定语从句）放名词后。' },
    { role: '状语 (Adv)', metaphor: '🗺️ 场景背景板', plain: '交代动作发生的时间、地点、原因、方式、条件或结果。', example: 'Yesterday, he worked hard at home.', note: '删掉背景板，句子骨架依然成立；常由副词、介词短语、状语从句或分词担任。' },
    { role: '补语 (C)', metaphor: '🧩 意思补全块', plain: '放在宾语后面，把“宾语怎么样了”补充完整（少了意思不通）。', example: 'The news made me happy. / I saw him crossing.', note: '对比：The news made me（意思残缺！）➔ 加上 happy 才完整。' }
  ],

  // ② 五大基本句型（建房子的 5 种承重骨架）
  fiveSkeletons: [
    { code: '骨架 1 · 主 + 谓 (S + V)', metaphor: '主角自己动', example: 'The sun sank. / Worries shrink.', plain: '动词本身意思已完整（不及物动词），后面不需要动作对象。' },
    { code: '骨架 2 · 主 + 谓 + 宾 (S + V + O)', metaphor: '主角操作对象', example: 'Good leaders foster trust.', plain: '最常见骨架：主角通过及物动词作用到一个对象上。' },
    { code: '骨架 3 · 主 + 系 + 表 (S + V + P)', metaphor: '主角 = 标签', example: 'A rigid mindset is harmful.', plain: '不表具体动作，而是用 be / become / remain 给主角贴状态标签。' },
    { code: '骨架 4 · 主 + 谓 + 间宾 + 直宾 (S + V + IO + DO)', metaphor: '主角给人某物', example: 'The tutor gave me feedback.', plain: '给“谁（人）”“什么东西（物）”，双宾语常可改写成 give sth. to sb.。' },
    { code: '骨架 5 · 主 + 谓 + 宾 + 宾补 (S + V + O + C)', metaphor: '让对象变成某样', example: 'Feedback keeps teams motivated.', plain: '宾语 + 补语存在隐含逻辑关系（teams are motivated）。' }
  ],

  onionDemo: {
    sentence: 'Having examined the destructive mining site yesterday, the experienced researchers who came from London quickly pinpointed the root cause of urban pollution.',
    core: 'researchers（主角） + pinpointed（核心动作） + the root cause（动作对象）',
    peels: [
      '✂ 剥掉句首背景板（分词状语）：Having examined the destructive mining site yesterday',
      '✂ 剥掉主角前/后美颜滤镜（定语 + 定语从句）：the experienced ... who came from London',
      '✂ 剥掉动作修饰与尾缀滤镜（副词 + 介词短语）：quickly ... of urban pollution',
      '✅ 露出真实承重骨架（骨架 2 · 主谓宾）：Researchers pinpointed the root cause.（研究人员定位了根本原因）'
    ]
  },

  // ③ 十大词性实战分工
  tenPos: [
    { pos: '名词 (n.)', job: '主角 / 对象专业户', plain: '人、物、抽象概念的名字，天然胜任主语和宾语。', example: 'mindset, appraisal, pollution' },
    { pos: '动词 (v.)', job: '核心动作发动机', plain: '表示动作或状态；[[!一个简单句只能有 1 个当谓语！]]', example: 'assess, foster, shrink', alert: true },
    { pos: '形容词 (adj.)', job: '名词专属美颜滤镜', plain: '[[?只修饰名词或跟在 be 后贴标签（绝不直接修饰动词）]]。', example: 'rigid, vital, destructive' },
    { pos: '副词 (adv.)', job: '动作/程度调节器', plain: '修饰动词、形容词、其他副词或整句话（多以 -ly 结尾）。', example: 'ultimately, significantly' },
    { pos: '代词 (pron.)', job: '名词的替身演员', plain: '代替前面提过的名词，避免重复啰嗦。', example: 'it, they, which, neither' },
    { pos: '介词 (prep.)', job: '胶水粘合剂（后必接名词/doing）', plain: '不能单独用，必须拉着[[*名词或动名词]]组成“介词短语”作背景或滤镜。', example: 'in, despite, without, to (介词)', alert: true },
    { pos: '连词 (conj.)', job: '逻辑桥梁', plain: '把两个句子粘在一起（并列 and/but/so；从属 because/although/if）。', example: 'whereas, although, so that' },
    { pos: '冠词 (art.)', job: '名词出门戴的帽子', plain: 'a / an（泛指一个）与 the（特指那个），[[!防止可数单数名词裸奔]]。', example: 'a university, an hour, the report', alert: true },
    { pos: '数词 & 感叹词', job: '数量标尺 / 情绪词', plain: '表精确数量顺序（first, two）或口语感叹（oh, well，学术写作不用）。', example: 'two world wars, first' }
  ],

  posBridges: [
    {
      title: '打通非谓语核心疑问：为什么动词不能直接当主语？',
      detail: '因为动词天生是“核心动作发动机”，<mark class="ielts-alert">不能直接坐上“主角（名词）”的椅子</mark>！想让“游泳/学习”当主语，必须给动词穿上一件名词外衣——变成<mark class="ielts-core">动名词（doing）</mark>，如 <code>Swimming is a good form of exercise.</code>；同理，介词（胶水）后面也只能粘名词，所以 <code>without / look forward to / devote...to</code> 后接动词必须变成 <code>doing</code>！'
    },
    {
      title: '打通修饰防错铁律：形容词 vs. 副词绝不串岗',
      detail: '记住口诀：<mark class="ielts-core">“形修名，副修动形副”</mark>。修饰名词用形容词（<code>a sharp increase</code> 急剧的增长）；修饰动词用副词（<code>increase sharply</code> 急剧地增长）。<mark class="ielts-trap">雅思小作文动态图 90% 的词性转换全靠这一句！</mark>'
    }
  ],

  // ④ 冠词与名词单复数防裸奔铁律
  antiBareRules: [
    {
      title: '铁律 1：可数单数名词“出门必须穿衣服”（绝不裸奔！）',
      detail: '中文说“我有计划 / 我犯错”，但英文里可数名词单数（<code>plan, limitation, mistake, proposal</code>）<mark class="ielts-alert">绝对不能光溜溜单独出现</mark>！出门只有两种合法穿法：<strong>① 戴帽子</strong>（<code>a / an / the / my / this + 单数</code>）；<strong>② 穿团服变复数</strong>（<code>plans / limitations / mistakes</code>）。',
      critical: true
    },
    {
      title: '铁律 2：a vs. an 只看“耳朵听到的第一个音”，不看拼写字母',
      detail: '发元音音素开头用 <code>an</code>（如 <code>an hour / an honest tutor / an initial appraisal</code>）；发辅音音素开头用 <code>a</code>（如 <code>a university / a European country / a useful phrase</code>）。'
    },
    {
      title: '铁律 3：the = “咱俩都知道是哪一个”',
      detail: '第一次泛指提到用 <code>a / an</code>（<code>a report</code> 某份报告）；第二次再提、或后面有滤镜限定、或世界独一无二时用 <code>the</code>（<code>the report / the sun / the origin of the problem</code>）。'
    },
    {
      title: '铁律 4：不可数名词“自带防护服”（不加 a/an，也不加 -s）',
      detail: '雅思高频不可数名词（<code>feedback, progress, damage, evidence, information, advice, research, stress</code>）<mark class="ielts-alert">前面绝不加 a/an，词尾绝不加 -s</mark>；想表数量用 <code>a piece of / much / substantial</code>。',
      critical: true
    }
  ]
};
