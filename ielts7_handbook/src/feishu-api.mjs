/**
 * Feishu Open Platform API client & IELTS Wiki Native Rich-Text Formatter
 * Credentials are read from ~/.ielts_feishu_cred.json (never committed to repo).
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { MODULE_B_NEW_2026_12_14 } from '../data/vocab-2026-12-14.js';

const BASE = 'https://open.feishu.cn/open-apis';

export function loadCredentials() {
  const envId = (process.env.FEISHU_APP_ID || '').trim();
  const envSecret = (process.env.FEISHU_APP_SECRET || '').trim();
  if (envId && envSecret) return { appId: envId, appSecret: envSecret };

  const credPath = path.join(os.homedir(), '.ielts_feishu_cred.json');
  if (!fs.existsSync(credPath)) {
    throw new Error(`Missing Feishu credentials at ${credPath}`);
  }
  const raw = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  if (!raw.appId || !raw.appSecret) {
    throw new Error(`Invalid Feishu credentials in ${credPath}`);
  }
  return { appId: raw.appId.trim(), appSecret: raw.appSecret.trim() };
}

export async function getTenantAccessToken() {
  const { appId, appSecret } = loadCredentials();
  const res = await fetch(`${BASE}/auth/v3/tenant_access_token/internal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: appId, app_secret: appSecret })
  });
  const data = await res.json();
  if (data.code !== 0 || !data.tenant_access_token) {
    throw new Error(`Feishu auth failed (${data.code}): ${data.msg}`);
  }
  return data.tenant_access_token;
}

async function apiReq(token, method, apiPath, body = null) {
  const opts = {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };
  if (body !== null) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${apiPath}`, opts);
  const data = await res.json();
  if (data.code !== 0) {
    throw new Error(`Feishu API ${method} ${apiPath} failed (${data.code}): ${data.msg}`);
  }
  return data.data;
}

export async function getWikiNode(token, nodeToken) {
  const data = await apiReq(token, 'GET', `/wiki/v2/spaces/get_node?token=${encodeURIComponent(nodeToken)}`);
  return data.node;
}

export async function listWikiChildren(token, spaceId, parentNodeToken = '') {
  const items = [];
  let pageToken = '';
  do {
    const q = new URLSearchParams({ page_size: '50' });
    if (parentNodeToken) q.set('parent_node_token', parentNodeToken);
    if (pageToken) q.set('page_token', pageToken);
    const data = await apiReq(token, 'GET', `/wiki/v2/spaces/${encodeURIComponent(spaceId)}/nodes?${q}`);
    items.push(...(data.items || []));
    pageToken = data.has_more ? data.page_token : '';
  } while (pageToken);
  return items;
}

export async function createWikiNode(token, spaceId, parentNodeToken, title) {
  const body = { obj_type: 'docx', node_type: 'origin', title };
  if (parentNodeToken) body.parent_node_token = parentNodeToken;
  const data = await apiReq(token, 'POST', `/wiki/v2/spaces/${encodeURIComponent(spaceId)}/nodes`, body);
  return data.node;
}

export async function listAllBlocks(token, docId) {
  const items = [];
  let pageToken = '';
  do {
    const q = new URLSearchParams({ page_size: '500' });
    if (pageToken) q.set('page_token', pageToken);
    const data = await apiReq(token, 'GET', `/docx/v1/documents/${encodeURIComponent(docId)}/blocks?${q}`);
    items.push(...(data.items || []));
    pageToken = data.has_more ? data.page_token : '';
  } while (pageToken);
  return items;
}

export async function deleteChildrenRange(token, docId, parentBlockId, startIndex, endIndex) {
  if (endIndex <= startIndex) return;
  await apiReq(
    token,
    'DELETE',
    `/docx/v1/documents/${encodeURIComponent(docId)}/blocks/${encodeURIComponent(parentBlockId)}/children/batch_delete`,
    { start_index: startIndex, end_index: endIndex }
  );
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function appendChildren(token, docId, parentBlockId, children, insertIndex = undefined) {
  let idx = insertIndex;
  const created = [];
  for (let i = 0; i < children.length; i += 50) {
    const chunk = children.slice(i, i + 50);
    const body = { children: chunk };
    if (typeof idx === 'number') {
      body.index = idx;
      idx += chunk.length;
    }
    const res = await apiReq(
      token,
      'POST',
      `/docx/v1/documents/${encodeURIComponent(docId)}/blocks/${encodeURIComponent(parentBlockId)}/children`,
      body
    );
    if (Array.isArray(res?.children)) created.push(...res.children);
    if (i + 50 < children.length) await sleep(180);
  }
  return created;
}

// ---------- Native Block Builders ----------
export function run(content, style = {}) {
  return { text_run: { content: String(content), text_element_style: style } };
}

export function h2(text) {
  return { block_type: 4, heading2: { elements: [run(text)] } };
}

export function h3(text) {
  return { block_type: 5, heading3: { elements: [run(text)] } };
}

export function para(elements) {
  return { block_type: 2, text: { elements: Array.isArray(elements) ? elements : [run(elements)] } };
}

export function bullet(elements) {
  return { block_type: 12, bullet: { elements: Array.isArray(elements) ? elements : [run(elements)] } };
}

export function ordered(elements) {
  return { block_type: 13, ordered: { elements: Array.isArray(elements) ? elements : [run(elements)] } };
}

export function quote(elements) {
  return { block_type: 15, quote: { elements: Array.isArray(elements) ? elements : [run(elements)] } };
}

export function divider() {
  return { block_type: 22, divider: {} };
}

// ---------- Document 1: 2026-12-14 议论文写作基础能力训练 ----------
function buildWritingCourseBlocks() {
  return [
    quote([run('课程：', { bold: true }), run('羊驼雅思 · 议论文写作基础能力训练')]),
    quote([
      run('笔记要点：', { bold: true }),
      run('结合课堂 PPT 与手写笔记整理，重点关注 '),
      run('审题大纲、开头段8种改写、主体段因果/举例论证、开头语与连接词', { bold: true }),
      run('。')
    ]),
    divider(),

    h2('一、雅思写作概况与时间分配'),
    bullet([run('总时长：', { bold: true }), run('60 min（Task 1 与 Task 2 不单独限时）')]),
    bullet([
      run('Task 1（小作文）：', { bold: true }),
      run('数据图表分析，约 150 词，占总分 '),
      run('1/3', { bold: true }),
      run('（课件建议 20 min；实战紧凑分配：'),
      run('15 min', { bold: true }),
      run('）')
    ]),
    bullet([
      run('Task 2（大作文）：', { bold: true }),
      run('议论文写作，约 250 词，占总分 '),
      run('2/3', { bold: true }),
      run('（课件建议 40 min；实战紧凑分配：'),
      run('35 min', { bold: true }),
      run(' + 预留约 10 min '),
      run('Check 检查', { bold: true }),
      run('）')
    ]),
    bullet([run('四大评分维度（各占 25%）：', { bold: true })]),
    ordered([run('TR（Task Response 回应写作任务）：', { bold: true }), run('紧扣题目、回答所有提问、论证充分。')]),
    ordered([
      run('CC（Coherence and Cohesion 连贯与衔接）：', { bold: true }),
      run('逻辑顺畅、前言搭后语、正确使用衔接词（'),
      run('课堂红笔重点：开头语、连接词', { bold: true }),
      run('，如 For example、Thus、Therefore）。')
    ]),
    ordered([run('LR（Lexical Resources 词汇丰富度）：', { bold: true }), run('避免同一个词反复使用，灵活同义替换；7分+需较高级地道表达。')]),
    ordered([run('GRA（Grammatical Range and Accuracy 语法多样性及准确性）：', { bold: true }), run('简单句与复杂句变换使用，语法正确。')]),
    divider(),

    h2('二、大作文三大题型与写作框架（4–5段）'),
    h3('1. 三大常见题型'),
    bullet([run('观点类：', { bold: true }), run('Agree or Disagree（To what extent do you agree or disagree?）')]),
    bullet([run('讨论类：', { bold: true }), run('Discuss both views and give your own opinion / Positive or negative development? / Do the advantages outweigh the disadvantages?')]),
    bullet([run('报告类：', { bold: true }), run('Why and How / Reason & Solution / Reason + Positive or negative?')]),

    h3('2. 标准四/五段式框架'),
    bullet([run('Introduction（开头段）：', { bold: true }), run('话题背景（改写题目）+ 我的观点（Context + My view）')]),
    bullet([run('Body Paragraph（主体段）', { bold: true })]),
    bullet([run('BP1：', { bold: true }), run('段落主题句（Subject / Topic sentence）+ 支持句（Support）')]),
    bullet([run('BP2：', { bold: true }), run('段落主题句（与 BP1 并列、转折或对比）+ 支持句')]),
    bullet([run('BP3：', { bold: true }), run('非必需（视篇幅与论点需要）')]),
    bullet([run('Conclusion（结尾段）：', { bold: true }), run('Restate my view & reason（重申观点，概括 BP1 与 BP2 的核心理由）')]),

    h3('3. 考场 5 步写作流程（+ 检查）'),
    para([
      run('1. 审题 (1-2 min) → ', { bold: true }),
      run('2. 写大纲 (3-5 min) ★ → ', { bold: true }),
      run('3. 开头段 (2-3 min) → ', { bold: true }),
      run('4. 主体段 (20-30 min) ★ → ', { bold: true }),
      run('5. 结尾段 (3-5 min) → Check', { bold: true })
    ]),
    quote([run('第 2 步（写大纲）和第 4 步（主体段）最花时间，也最为重要。')]),
    divider(),

    h2('三、开头段写作：8 种题目改写（Paraphrasing）技巧'),
    ordered([
      run('主动 ⇄ 被动：', { bold: true }),
      run('Foreign visitors should pay more... → It is sometimes argued that tourists from overseas should be charged more than local residents to visit important sites and monuments.')
    ]),
    ordered([
      run('There be... ⇄ ...can be found 或其他句型：', { bold: true }),
      run('There are many different types of music... → It is true that a rich variety of musical styles can be found around the world.')
    ]),
    ordered([
      run('有灵主语 ⇄ 无灵主语：', { bold: true }),
      run('More and more people are migrating to cities... → Cities are often seen as places of opportunity, but there are also some major drawbacks of living in a large metropolis.')
    ]),
    ordered([
      run('调换句子顺序（因果倒置）：', { bold: true }),
      run('Wild animals have no place..., so protecting them is a waste... → Some people argue that it is pointless to spend money on the protection of wild animals because we humans have no need for them.')
    ]),
    ordered([
      run('转换词性：', { bold: true }),
      run('...traditional cultures will be lost as technology develops. → Some people believe that technological developments lead to the loss of traditional cultures.')
    ]),
    ordered([
      run('下定义（具象化 / 抽象化）：', { bold: true }),
      run('具象化（source of news → the best place to find information about what is happening in the world）；抽象化（fathers stay at home → '),
      run('househusband', { bold: true }),
      run('；mothers go out to work → '),
      run('breadwinners', { bold: true }),
      run('）。')
    ]),
    ordered([
      run('换句话说，反过来说：', { bold: true }),
      run('...governments should not allow salaries above a certain level. → People have different views about whether governments should introduce a maximum wage.')
    ]),
    ordered([
      run('聊聊原因 / 结果引出背景：', { bold: true }),
      run('Climate change represents a major threat to life on Earth, but some people argue that we need to accept it rather than try to stop it.')
    ]),
    divider(),

    h2('四、主体段论证：Topic Sentence + Supporting Sentences'),
    bullet([run('Topic Sentence（主题句）：', { bold: true }), run('主体段每段第一句话，直接呈现段落核心观点。')]),
    bullet([run('Supporting Sentences（支持句）：', { bold: true }), run('解释中心句观点，使其具体且有说服力，'), run('直接决定 TR 和 CC 的分数', { bold: true }), run('。')]),

    h3('论证方法一：因果论证链（因 → 拓展结果 → 最终结果）'),
    bullet([run('经典例句（开车 → 环境污染）：', { bold: true }), run('汽车增多 → 依赖化石燃料提供动能 → 引擎燃烧释放含 SO2 / CO2 的有害尾气 → 导致空气污染。')]),
    quote([run('范文：The growth of car ownership puts much strain on the environment. Most cars rely heavily on the fossil fuels as they serve as the major power source for the device. When fuels are burnt in the car engines, they give off exhaust fumes containing a variety of harmful chemicals ranging from sulfur dioxide to carbon dioxide, thereby leading to air pollution.（注：课件原文 raging from 为拼写笔误，应为 ranging from。）')]),
    bullet([run('课堂练习（Music class should be mandatory in high school）：', { bold: true })]),
    ordered([run('了解音乐风格流派 → 探索历史文化背景 → 理解不同社会价值观与信仰 → 培养同理心与尊重 → 减少文化冲突。')]),
    ordered([run('学习乐器 → 艺术对认知要求较低 → 学生放松休息、恢复精力 → 理解记忆知识更快 → 提升其他学术课程成绩。')]),
    ordered([run('音乐课 → 艺术没有对错 → 敢于尝试不同方式表达感受 → 提高创造力 → 学会用有效且富有创造力的方式解决问题 → 提升解决问题的能力。')]),

    h3('论证方法二：因果论证 + 举例子 + 进一步因果论证'),
    bullet([run('主题句：', { bold: true }), run('Online socializing has a negative impact on interpersonal relationships.')]),
    bullet([run('因果1：', { bold: true }), run('网聊主要靠打字或语音，不需要现实交流技巧 → 减少面对面交流，沟通能力退化。')]),
    bullet([run('举例子（For example）：', { bold: true }), run('和网友聊天无法提供像线下聚餐（礼貌表达意图、询问喜欢的菜、祝酒）一样的社交体验。')]),
    bullet([run('进一步因果：', { bold: true }), run('缺乏人际技巧 → 在派对或商务场合不自信 → 难以建立现实人脉并变得不善社交。')]),
    divider(),

    h2('五、每日训练计划（Daily Training）'),
    bullet([run('每日任务：', { bold: true }), run('1 篇大作文 + 1 篇小作文 / 范文翻译（同步强化开头语与连接词运用）。')])
  ];
}

// ---------- Document 2: 词汇搭配积累 (words) ----------
function cleanMeaning(s) {
  return String(s || '').replace(/（[^）]*）/g, '').trim();
}

function buildWordsAppendBlocks() {
  const part1 = MODULE_B_NEW_2026_12_14.slice(0, 99);
  const part2 = MODULE_B_NEW_2026_12_14.slice(99);
  const p2Map = new Map(part2.map(w => [w.word, w]));

  const shortTip = {
    therefore: '（须用句号或分号）',
    thus: '（可接 , thus + doing）',
    consequently: '（句首或分号后）',
    hence: '（可接 hence + 名词）',
    moreover: '（句首或分号后）',
    furthermore: '（句首递进）',
    additionally: '（等同 In addition,）',
    meanwhile: '（时间/对比过渡）',
    nevertheless: '（句首或分号后）',
    nonetheless: '（可与 nevertheless 互换）',
    whereas: '（连词，直接连两分句）',
    conversely: '（引出反面情况）',
    albeit: '（接短语不接完整句）',
    'on the contrary': '（彻底推翻前句）',
    'for instance': '（与 for example 互换）',
    specifically: '（细化主题句）',
    namely: '（精确列举前文）',
    'in particular': '（可放名词后）',
    arguably: '（客观礼貌表达）',
    admittedly: '（让步段开头，配 however）',
    undoubtedly: '（加强核心结论）',
    evidently: '（基于证据判断）',
    presumably: '（合理推测）',
    'in recent years': '（开头段配现在完成时）',
    'on the other hand': '（引出对立观点）',
    'in contrast': '（接名词用 to）',
    'in conclusion': '（结尾段首）',
    'to sum up': '（结尾段首）'
  };

  const groups = [
    ['因果推导', ['therefore', 'thus', 'consequently', 'hence']],
    ['递进补充', ['moreover', 'furthermore', 'additionally', 'meanwhile']],
    ['转折 / 让步 / 对比', ['nevertheless', 'nonetheless', 'whereas', 'conversely', 'albeit', 'on the contrary']],
    ['举例 / 细化', ['for instance', 'specifically', 'namely', 'in particular']],
    ['开头 / 态度副词', ['arguably', 'admittedly', 'undoubtedly', 'evidently', 'presumably']],
    ['段首 / 结尾高频短语', ['in recent years', 'on the other hand', 'in contrast', 'in conclusion', 'to sum up']]
  ];

  const blocks = [
    h2(`12.14 NEW WORDS (${part1.length} 条)`),
    ...part1.map(w => bullet([run(w.word, { bold: true }), run(`  ${cleanMeaning(w.meaning)}`)])),
    h2(`12.14 写作常用连接词与开头词 (${part2.length} 条)`)
  ];

  for (const [gName, keys] of groups) {
    blocks.push(h3(gName));
    for (const k of keys) {
      const w = p2Map.get(k);
      blocks.push(bullet([run(w.word, { bold: true }), run(`  ${cleanMeaning(w.meaning)}${shortTip[k] || ''}`)]));
    }
  }
  return blocks;
}

// ---------- Main CLI ----------
async function fixWritingDoc(token) {
  const node = await getWikiNode(token, 'N3RlwJxmQigluNklCo2cFv5Wn7Q');
  const docId = node.obj_token;
  const blocks = await listAllBlocks(token, docId);
  const root = blocks.find(b => b.block_id === docId || b.block_type === 1);
  const topCount = (root?.children || []).length;
  if (topCount > 0) {
    await deleteChildrenRange(token, docId, root.block_id, 0, topCount);
  }
  const newBlocks = buildWritingCourseBlocks();
  await appendChildren(token, docId, root.block_id, newBlocks);
  console.log(`✔ Fixed 《${node.title}》 (${docId}): wrote ${newBlocks.length} native blocks`);
}

async function fixWordsDoc(token) {
  const node = await getWikiNode(token, 'EzctwJkASiJCRyks1wvcjqqinMe');
  const docId = node.obj_token;
  const blocks = await listAllBlocks(token, docId);
  const blockMap = new Map(blocks.map(b => [b.block_id, b]));
  const root = blocks.find(b => b.block_id === docId || b.block_type === 1);
  const topIds = root?.children || [];

  const getPlain = b => {
    const body = b?.text || b?.heading1 || b?.heading2 || b?.heading3 || b?.bullet || b?.ordered || b?.quote;
    return (body?.elements || []).map(e => e.text_run?.content || '').join('');
  };

  let cutIdx = -1;
  for (let i = 0; i < topIds.length; i++) {
    const txt = getPlain(blockMap.get(topIds[i]));
    if (
      txt.includes('2026-12-14 新增词汇') ||
      txt.includes('12.14 NEW WORDS') ||
      txt.includes('一、12.14 NEW WORDS')
    ) {
      cutIdx = i;
      break;
    }
  }

  if (cutIdx !== -1) {
    await deleteChildrenRange(token, docId, root.block_id, cutIdx, topIds.length);
  }
  const newBlocks = buildWordsAppendBlocks();
  await appendChildren(token, docId, root.block_id, newBlocks);
  console.log(`✔ Fixed 《${node.title}》 (${docId}): cut from idx ${cutIdx}, appended ${newBlocks.length} native blocks`);
}

async function fixListeningSubpages(token) {
  const listeningList = await listWikiChildren(token, (await getWikiNode(token, 'QNPqwY0yKi64i3kVd8ZcvsbHnMb')).space_id, 'QNPqwY0yKi64i3kVd8ZcvsbHnMb');
  const listeningNode = listeningList.find(n => n.title.includes('listening') || n.title.includes('听力精听'));
  if (!listeningNode) throw new Error('Could not find 听力精听 node under 📚 备考积累与素材库');

  const subpages = await listWikiChildren(token, listeningNode.space_id, listeningNode.node_token);
  for (const sub of subpages) {
    const docId = sub.obj_token;
    const blocks = await listAllBlocks(token, docId);
    const blockMap = new Map(blocks.map(b => [b.block_id, b]));
    const root = blocks.find(b => b.block_id === docId || b.block_type === 1);
    const topIds = root?.children || [];

    const tableIdx = topIds.findIndex(id => blockMap.get(id)?.block_type === 31);
    if (tableIdx === -1) {
      console.log(`ℹ 《${sub.title}》 (${docId}): no table found, skipping`);
      continue;
    }

    const tbl = blockMap.get(topIds[tableIdx]);
    const cols = tbl.table?.property?.column_size || 3;
    const rows = tbl.table?.property?.row_size || 0;
    const cellIds = tbl.table?.cells || [];

    const extractCellElements = cellId => {
      const cell = blockMap.get(cellId);
      const out = [];
      for (const childId of (cell?.children || [])) {
        const cb = blockMap.get(childId);
        const body = cb?.text || cb?.bullet || cb?.ordered || cb?.quote;
        const elems = (body?.elements || []).filter(e => e.text_run && e.text_run.content !== '');
        if (out.length > 0 && elems.length > 0) out.push(run(' '));
        out.push(...elems.map(e => ({ text_run: e.text_run })));
      }
      return out;
    };

    const stackedBlocks = [];
    let sentenceNum = 0;
    for (let r = 0; r < rows; r++) {
      // Determine column mapping: if 3 cols and col 0 is empty, col1=dictation, col2=correction; if 2 cols, col0=dictation, col1=correction
      let dictElems = [];
      let corrElems = [];
      if (cols >= 3) {
        dictElems = extractCellElements(cellIds[r * cols + 1]);
        corrElems = extractCellElements(cellIds[r * cols + 2]);
      } else if (cols === 2) {
        dictElems = extractCellElements(cellIds[r * cols + 0]);
        corrElems = extractCellElements(cellIds[r * cols + 1]);
      }
      const dictText = dictElems.map(e => e.text_run.content).join('').trim();
      const corrText = corrElems.map(e => e.text_run.content).join('').trim();

      // Skip header row ("听写原文" / "右侧核对")
      if (r === 0 && (dictText.includes('听写原文') || corrText.includes('核对'))) continue;
      if (!dictText && !corrText) continue;

      sentenceNum++;
      stackedBlocks.push(para([run(`${sentenceNum}. `, { bold: true }), ...dictElems]));
      if (corrText) {
        stackedBlocks.push(para([run('    ↳ '), run('核对：', { bold: true }), ...corrElems]));
      }
    }

    await deleteChildrenRange(token, docId, root.block_id, tableIdx, tableIdx + 1);
    await appendChildren(token, docId, root.block_id, stackedBlocks, tableIdx);
    console.log(`✔ Fixed 《${sub.title}》 (${docId}): converted ${sentenceNum} rows to ${stackedBlocks.length} mobile-friendly stacked blocks`);
  }
}

async function verifyAll(token) {
  const targets = [
    { label: '写作笔记', token: 'N3RlwJxmQigluNklCo2cFv5Wn7Q' },
    { label: '词汇积累', token: 'EzctwJkASiJCRyks1wvcjqqinMe' }
  ];
  const libNode = await getWikiNode(token, 'QNPqwY0yKi64i3kVd8ZcvsbHnMb');
  const libChildren = await listWikiChildren(token, libNode.space_id, libNode.node_token);
  const listeningNode = libChildren.find(n => n.title.includes('listening') || n.title.includes('听力精听'));
  if (listeningNode) {
    const subs = await listWikiChildren(token, listeningNode.space_id, listeningNode.node_token);
    for (const s of subs) targets.push({ label: `精听-${s.title}`, token: s.node_token });
  }

  for (const t of targets) {
    const node = await getWikiNode(token, t.token);
    const blocks = await listAllBlocks(token, node.obj_token);
    const hCount = blocks.filter(b => b.block_type === 4 || b.block_type === 5).length;
    const bCount = blocks.filter(b => b.block_type === 12 || b.block_type === 13).length;
    const tblCount = blocks.filter(b => b.block_type === 31).length;
    const rawMdHits = blocks.filter(b => {
      const body = b.text || b.heading2 || b.heading3 || b.bullet || b.ordered || b.quote;
      const txt = (body?.elements || []).map(e => e.text_run?.content || '').join('');
      return /(^|\s)#{1,3}\s|\*\*[^*]+\*\*/.test(txt);
    }).length;
    console.log(`VERIFY [${t.label}] 《${node.title}》: blocks=${blocks.length}, headings=${hCount}, lists=${bCount}, tables=${tblCount}, rawMdHits=${rawMdHits}`);
  }
}

function mapRgbToFeishuColor(hex) {
  const h = String(hex || '').toUpperCase();
  if (!h || h === 'NONE' || h === '000000') return undefined;
  // Feishu docx text_color: 1=red, 2=orange, 3=yellow, 4=green, 5=blue, 6=purple, 7=grey
  if (h.startsWith('FF00') || h.startsWith('E54C') || h.startsWith('E539') || h.startsWith('C000') || h.startsWith('D32') || h.startsWith('DC26') || h.startsWith('EF44')) return 1;
  if (h.startsWith('00B0') || h.startsWith('0080') || h.startsWith('2E7D') || h.startsWith('388E')) return 4;
  if (h.startsWith('0070') || h.startsWith('0000FF') || h.startsWith('1976')) return 5;
  if (h.startsWith('7030') || h.startsWith('7B1F') || h.startsWith('800080')) return 6;
  return undefined;
}

function runsToElements(runs) {
  return (runs || []).filter(r => r.text).map(r => {
    const style = {};
    if (r.bold) style.bold = true;
    if (r.strike) style.strikethrough = true;
    const tc = mapRgbToFeishuColor(r.color);
    if (tc) style.text_color = tc;
    return run(r.text, style);
  });
}

async function ensureNode(token, spaceId, parentToken, title) {
  const existing = await listWikiChildren(token, spaceId, parentToken);
  const found = existing.find(n => n.title === title);
  if (found) return found;
  return await createWikiNode(token, spaceId, parentToken, title);
}

async function replaceDocBody(token, docId, blocksToAppend) {
  const existing = await listAllBlocks(token, docId);
  const root = existing.find(b => b.block_id === docId || b.block_type === 1);
  const topCount = (root?.children || []).length;
  if (topCount > 0) {
    await deleteChildrenRange(token, docId, root.block_id, 0, topCount);
  }
  if (blocksToAppend.length > 0) {
    return await appendChildren(token, docId, root.block_id, blocksToAppend);
  }
  return [];
}

async function writeListeningUnified(token, docId, rows) {
  const legend = para([
    run(`完整保留原文档标记颜色（共 ${rows.length} 句 · `),
    run('红色 = 错听', { text_color: 1 }),
    run(' · '),
    run('绿色 = 漏听', { text_color: 4 }),
    run(' · '),
    run('紫色 = 完全不认识', { text_color: 6 }),
    run(' · 按 Enter+Tab 在句下缩进核对）')
  ]);
  const topBlocks = [legend, ...rows.map(r => ordered(r.dictEls))];
  const created = await replaceDocBody(token, docId, topBlocks);
  // created[0] is legend, created[1..n] are the ordered sentence blocks
  for (let i = 0; i < rows.length; i++) {
    const corrEls = rows[i].corrEls;
    const parentBlock = created[i + 1];
    if (corrEls && corrEls.length > 0 && parentBlock?.block_id) {
      await appendChildren(token, docId, parentBlock.block_id, [bullet(corrEls)]);
      await sleep(80);
    }
  }
}

async function fixTalkingDoc(token, talkingJsonPath) {
  const credPath = path.join(os.homedir(), '.ielts_feishu_cred.json');
  const cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  const node = await getWikiNode(token, cred.nodes.talking);
  const docId = node.obj_token;
  const data = JSON.parse(fs.readFileSync(talkingJsonPath, 'utf8'));

  const buildSection = (heading, list) => {
    const out = [{ block: h2(heading), children: [] }];
    for (const item of list) {
      const mainLine = (item.c0[0] || '').replace(/^\d+\.\s*/, '').trim();
      const extraC0 = item.c0.slice(1);
      const childBullets = [
        ...extraC0.map(ln => bullet(ln)),
        ...item.c1.map(ln => bullet(ln))
      ];
      out.push({ block: ordered([run(mainLine, { bold: true })]), children: childBullets });
    }
    return out;
  };

  const plan = [];
  if (data.banner) plan.push({ block: quote(data.banner), children: [] });
  plan.push(...buildSection('#1 Myself', data.myself));
  plan.push(...buildSection('#2 Family', data.family));
  if (data.p1_title) {
    plan.push({ block: h2(data.p1_title), children: [] });
    if (data.p1[0]) plan.push({ block: bullet([run(data.p1[0], { bold: true })]), children: [] });
    for (const ans of data.p1.slice(1)) {
      plan.push({ block: para(ans), children: [] });
    }
  }

  const created = await replaceDocBody(token, docId, plan.map(p => p.block));
  for (let i = 0; i < plan.length; i++) {
    if (plan[i].children.length > 0 && created[i]?.block_id) {
      await appendChildren(token, docId, created[i].block_id, plan[i].children);
      await sleep(80);
    }
  }
  console.log(`✔ Restored 《${node.title}》 (${docId}): ${data.myself.length} + ${data.family.length} sentences + P1 Q&A`);
}

function stripLeadingPrefix(elements, regex) {
  const cloned = elements.map(e => ({ text_run: { content: e.text_run.content, text_element_style: { ...(e.text_run.text_element_style || {}) } } }));
  while (cloned.length > 0) {
    const first = cloned[0].text_run.content;
    const stripped = first.replace(regex, '');
    if (stripped !== first) {
      cloned[0].text_run.content = stripped;
      if (cloned[0].text_run.content === '') cloned.shift();
      else break;
    } else {
      break;
    }
  }
  return cloned.filter(e => e.text_run.content !== '');
}

async function unifyListeningLive(token) {
  const credPath = path.join(os.homedir(), '.ielts_feishu_cred.json');
  const cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  const subs = await listWikiChildren(token, cred.wikiSpaceId, cred.nodes.listening);

  for (const sub of subs) {
    const docId = sub.obj_token;
    const blocks = await listAllBlocks(token, docId);
    const map = new Map(blocks.map(b => [b.block_id, b]));
    const root = blocks.find(b => b.block_id === docId || b.block_type === 1);
    const topIds = root?.children || [];

    const getEls = b => ((b?.text || b?.ordered || b?.bullet)?.elements || []).filter(e => e.text_run && e.text_run.content !== '');
    const getTxt = els => els.map(e => e.text_run.content).join('').trim();

    const rows = [];
    // Parse existing blocks:
    // Case A: already ordered block (type 13) with nested child bullet(s) -> keep!
    // Case B: para "N. <dictation>" optionally followed by para "    ↳ 核对：<corr>"
    // Case C: user-typed ordered blocks (type 13) without children, where next ordered block is either blank ("") or correction line
    let i = 0;
    while (i < topIds.length) {
      const b = map.get(topIds[i]);
      const els = getEls(b);
      const txt = getTxt(els);

      // Skip legend line or empty non-ordered blocks
      if (!txt && b?.block_type !== 13) { i++; continue; }
      if (txt.includes('完整保留原文档标记颜色')) { i++; continue; }

      if (b?.block_type === 2 && /^\d+\.\s*/.test(txt)) {
        const dictEls = stripLeadingPrefix(els, /^\d+\.\s*/);
        let corrEls = [];
        if (i + 1 < topIds.length) {
          const nb = map.get(topIds[i + 1]);
          const nEls = getEls(nb);
          const nTxt = getTxt(nEls);
          if (nTxt.startsWith('↳') || nTxt.includes('核对：')) {
            corrEls = stripLeadingPrefix(nEls, /^\s*↳?\s*核对：\s*/);
            i++;
          }
        }
        rows.push({ dictEls, corrEls });
        i++;
        continue;
      }

      if (b?.block_type === 13) {
        if (!txt) { i++; continue; } // skip blank numbered lines (31., 33., 39.)
        // Check if it already has nested children
        if ((b.children || []).length > 0) {
          const childEls = [];
          for (const cid of b.children) {
            childEls.push(...getEls(map.get(cid)));
          }
          rows.push({ dictEls: els, corrEls: childEls });
          i++;
          continue;
        }
        // User-typed ordered line: peek next ordered block
        let corrEls = [];
        if (i + 1 < topIds.length) {
          const nb = map.get(topIds[i + 1]);
          const nEls = getEls(nb);
          const nTxt = getTxt(nEls);
          if (nb?.block_type === 13 && nTxt) {
            // Heuristic: if next ordered line is short/fragment or starts with correction-like text and current line has red/green/blank or ends with ?/.
            // Specifically in user's C13T1P1: 30(""), 32(""), 38("") had empty lines after them; all paired corrections were immediately followed by non-empty lines!
            // Check if current line has colored runs or '--', or if next line is non-empty and followed by a new sentence (no blank after current)
            const hasErrMark = els.some(e => e.text_run.text_element_style?.text_color === 1 || e.text_run.content.includes('--'));
            const nextHasColor = nEls.some(e => {
              const c = e.text_run.text_element_style?.text_color;
              return c === 1 || c === 4 || c === 6;
            });
            // In user's C13T1P1, lines 60..83: every non-empty next ordered line whose current line has err/red OR next line has err/purple/red is a correction pair, EXCEPT 66(4,1)+67(1) etc.
            // Even cleaner: 64 has no blank? Wait: 65 WAS blank! 81 WAS blank! 57 WAS blank! 59 WAS blank!
            // So whenever current line had NO correction, user hit Enter twice leaving a blank ordered block (57, 59, 65, 81)!
            // Whenever next block is non-empty ordered AND (hasErrMark || nextHasColor), it IS the correction line!
            if (hasErrMark || nextHasColor) {
              corrEls = nEls;
              i++;
            }
          }
        }
        rows.push({ dictEls: els, corrEls });
        i++;
        continue;
      }

      i++;
    }

    await writeListeningUnified(token, docId, rows);
    console.log(`✔ Unified 《${sub.title}》 (${docId}): ${rows.length} sentences (ordered + Tab-indented child bullets)`);
  }
}

function buildListeningBlocks(pairs) {
  const legend = para([
    run(`完整保留原文档标记颜色（共 ${pairs.length} 句 · `),
    run('红色 = 错听', { text_color: 1 }),
    run(' · '),
    run('绿色 = 漏听', { text_color: 4 }),
    run(' · '),
    run('紫色 = 完全不认识', { text_color: 6 }),
    run('）')
  ]);
  const blocks = [legend];
  pairs.forEach((row, idx) => {
    blocks.push(para([run(`${idx + 1}. `, { bold: true }), ...runsToElements(row.dict)]));
    if (row.corr && row.corr.length > 0) {
      blocks.push(para([run('    ↳ '), run('核对：', { bold: true }), ...runsToElements(row.corr)]));
    }
  });
  return blocks;
}

function buildWordsFullBlocks(wordsOld) {
  const dateHeadings = new Set(['12.9', '12.10', '12.11', '12.12.2026', '12.14.2026']);
  const blocks = [h2('基础词汇与搭配积累')];
  for (const line of wordsOld) {
    if (dateHeadings.has(line)) {
      blocks.push(h2(line));
    } else {
      blocks.push(bullet(line));
    }
  }
  return [...blocks, ...buildWordsAppendBlocks()];
}

function buildSimpleDocBlocks(paras) {
  return (paras || []).map(p => {
    const els = runsToElements(p.runs);
    if ((p.style || '').startsWith('Heading')) {
      return h2(els.map(e => e.text_run.content).join(''));
    }
    return bullet(els);
  });
}

async function bootstrapSpace(token, spaceId, exportJsonPath) {
  const hw = JSON.parse(fs.readFileSync(exportJsonPath, 'utf8'));

  // 1. Root folders
  const libFolder = await ensureNode(token, spaceId, '', '📚 备考积累与素材库');
  const courseFolder = await ensureNode(token, spaceId, '', '📖 课程内容');

  // 2. Under 📚 备考积累与素材库
  const listeningNode = await ensureNode(token, spaceId, libFolder.node_token, '🎧 听力精听 (listening)');
  const c21Node = await ensureNode(token, spaceId, listeningNode.node_token, 'C21T1P1');
  await replaceDocBody(token, c21Node.obj_token, buildListeningBlocks(hw.c21));
  console.log(`✔ C21T1P1 (${c21Node.node_token})`);

  const c13Node = await ensureNode(token, spaceId, listeningNode.node_token, 'C13T1P1');
  await replaceDocBody(token, c13Node.obj_token, buildListeningBlocks(hw.c13));
  console.log(`✔ C13T1P1 (${c13Node.node_token})`);

  const talkingNode = await ensureNode(token, spaceId, libFolder.node_token, '口语素材 (talking)');
  await replaceDocBody(token, talkingNode.obj_token, buildSimpleDocBlocks(hw.talking));
  console.log(`✔ 口语素材 (${talkingNode.node_token})`);

  const wordsNode = await ensureNode(token, spaceId, libFolder.node_token, '词汇搭配积累 (words)');
  await replaceDocBody(token, wordsNode.obj_token, buildWordsFullBlocks(hw.words_old));
  console.log(`✔ 词汇搭配积累 (${wordsNode.node_token})`);

  const synNode = await ensureNode(token, spaceId, libFolder.node_token, '阅读同义替换');
  await replaceDocBody(token, synNode.obj_token, buildSimpleDocBlocks(hw.synonyms));
  console.log(`✔ 阅读同义替换 (${synNode.node_token})`);

  const kwNode = await ensureNode(token, spaceId, libFolder.node_token, '阅读考点词');
  await replaceDocBody(token, kwNode.obj_token, buildSimpleDocBlocks(hw.keywords));
  console.log(`✔ 阅读考点词 (${kwNode.node_token})`);

  // 3. Under 📖 课程内容
  const lCourse = await ensureNode(token, spaceId, courseFolder.node_token, '🎧 听力（Listening）');
  const sCourse = await ensureNode(token, spaceId, courseFolder.node_token, '🗣️ 口语（Speaking）');
  const rCourse = await ensureNode(token, spaceId, courseFolder.node_token, '📖 阅读（Reading）');
  const wCourse = await ensureNode(token, spaceId, courseFolder.node_token, '✍️ 写作（Writing）');

  const w1214 = await ensureNode(token, spaceId, wCourse.node_token, '2026-12-14 议论文写作基础能力训练');
  await replaceDocBody(token, w1214.obj_token, buildWritingCourseBlocks());
  console.log(`✔ 2026-12-14 议论文写作基础能力训练 (${w1214.node_token})`);

  // Save node map to ~/.ielts_feishu_cred.json
  const credPath = path.join(os.homedir(), '.ielts_feishu_cred.json');
  const cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  cred.wikiSpaceId = spaceId;
  cred.nodes = {
    libFolder: libFolder.node_token,
    listening: listeningNode.node_token,
    c21t1p1: c21Node.node_token,
    c13t1p1: c13Node.node_token,
    talking: talkingNode.node_token,
    words: wordsNode.node_token,
    synonyms: synNode.node_token,
    keywords: kwNode.node_token,
    courseFolder: courseFolder.node_token,
    listeningCourse: lCourse.node_token,
    speakingCourse: sCourse.node_token,
    readingCourse: rCourse.node_token,
    writingCourse: wCourse.node_token,
    writing_2026_12_14: w1214.node_token
  };
  fs.writeFileSync(credPath, JSON.stringify(cred, null, 2), 'utf8');
  console.log('✔ Saved wikiSpaceId & node map to', credPath);
}

async function pullNewVocab(token) {
  const credPath = path.join(os.homedir(), '.ielts_feishu_cred.json');
  const cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  if (!cred.wikiSpaceId || !cred.nodes?.words || !cred.nodes?.listening) {
    throw new Error('Missing wikiSpaceId or nodes.words / nodes.listening in ~/.ielts_feishu_cred.json');
  }

  const { buildUnifiedVocabEntries } = await import('./vocab-dataset.mjs');
  const appEntries = await buildUnifiedVocabEntries();
  const appSet = new Set();
  for (const e of appEntries) {
    if (e.word) appSet.add(e.word.toLowerCase().trim());
    for (const acc of (e.accepted || [])) appSet.add(String(acc).toLowerCase().trim());
  }

  // 1. Scan 词汇搭配积累 (words)
  const wordsNode = await getWikiNode(token, cred.nodes.words);
  const wordsBlocks = await listAllBlocks(token, wordsNode.obj_token);
  const newFromWords = [];
  const seenWords = new Set();

  for (const b of wordsBlocks) {
    if (b.block_type !== 2 && b.block_type !== 12 && b.block_type !== 13) continue;
    const body = b.text || b.bullet || b.ordered;
    const txt = (body?.elements || []).map(e => e.text_run?.content || '').join('').trim();
    if (!txt || /^\d{1,2}\.\d{1,2}/.test(txt)) continue;

    // Extract leading English word/phrase before POS (n./v./adj./adv./prep./conj./phr.) or Chinese
    const m = txt.match(/^([A-Za-z][A-Za-z\s'\-\/\.]+?)(?=\s+(?:n\.|v\.|adj\.|adv\.|prep\.|conj\.|phr\.)|\s*[\u4e00-\u9fff（]|$)/);
    if (!m) continue;
    const rawPhrase = m[1].replace(/[.,;:]+$/, '').trim();
    // Skip multi-word full sentences (> 4 words) or single-letter artifacts
    if (!rawPhrase || rawPhrase.split(/\s+/).length > 4 || rawPhrase.length < 2) continue;

    const parts = rawPhrase.includes('/') ? rawPhrase.split('/').map(s => s.trim()).filter(Boolean) : [rawPhrase];
    for (const p of parts) {
      const low = p.toLowerCase();
      if (low.length < 2 || seenWords.has(low)) continue;
      seenWords.add(low);
      if (!appSet.has(low)) {
        newFromWords.push({ word: p, context: txt });
      }
    }
  }

  // 2. Scan 🎧 听力精听 (listening) subpages for purple (text_color === 6) words
  const listeningSubs = await listWikiChildren(token, cred.wikiSpaceId, cred.nodes.listening);
  const purpleAll = [];
  const purpleNew = [];
  const seenPurple = new Set();

  for (const sub of listeningSubs) {
    const blocks = await listAllBlocks(token, sub.obj_token);
    for (const b of blocks) {
      const body = b.text || b.bullet || b.ordered || b.quote;
      for (const el of (body?.elements || [])) {
        const tr = el.text_run;
        if (!tr || tr.text_element_style?.text_color !== 6) continue;
        const raw = String(tr.content || '').trim();
        if (!raw || raw.includes('紫色') || raw.includes('完全不认识')) continue;
        for (const seg of raw.split(/[,，/]+/)) {
          const tok = seg.replace(/^[\s"'“”‘’()]+|[\s"'“”‘’().?!;:]+$/g, '').trim();
          if (!tok || !/[A-Za-z]/.test(tok)) continue;
          const low = tok.toLowerCase();
          if (seenPurple.has(low)) continue;
          seenPurple.add(low);
          const item = { word: tok, source: sub.title };
          purpleAll.push(item);
          if (!appSet.has(low)) purpleNew.push(item);
        }
      }
    }
  }

  console.log(`=== Feishu New Vocab Scan (App total: ${appEntries.length} words) ===`);
  console.log(`1) From 《词汇搭配积累 (words)》 not in App: ${newFromWords.length}`);
  for (const it of newFromWords) console.log(`   - ${it.word}  [${it.context.slice(0, 60)}]`);
  console.log(`2) From 《听力精听》 purple (完全不认识): ${purpleAll.length} found, ${purpleNew.length} not in App`);
  for (const it of purpleNew) console.log(`   - ${it.word}  (${it.source})`);
}

const cmd = process.argv[2];
if (cmd === '--fix-all') {
  const token = await getTenantAccessToken();
  await fixWritingDoc(token);
  await fixWordsDoc(token);
  await fixListeningSubpages(token);
  await verifyAll(token);
} else if (cmd === '--verify-all') {
  const token = await getTenantAccessToken();
  await verifyAll(token);
} else if (cmd === '--pull-new') {
  const token = await getTenantAccessToken();
  await pullNewVocab(token);
} else if (cmd === '--fix-talking') {
  const jsonPath = process.argv[3];
  if (!jsonPath) throw new Error('Usage: node feishu-api.mjs --fix-talking <talkingJsonPath>');
  const token = await getTenantAccessToken();
  await fixTalkingDoc(token, jsonPath);
} else if (cmd === '--unify-listening') {
  const token = await getTenantAccessToken();
  await unifyListeningLive(token);
} else if (cmd === '--bootstrap-space') {
  const spaceId = process.argv[3];
  const jsonPath = process.argv[4];
  if (!spaceId || !jsonPath) {
    throw new Error('Usage: node feishu-api.mjs --bootstrap-space <spaceId> <exportJsonPath>');
  }
  const token = await getTenantAccessToken();
  await bootstrapSpace(token, spaceId, jsonPath);
}
