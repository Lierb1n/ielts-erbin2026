import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { confusableTwins, semanticFamilies, crossTopicSentences } from '../data/vocab-book.js';
import { PAIR_EXPLANATIONS } from '../data/confusion-explanations.js';
import { getIpa } from '../data/ipa-dict.js';
import { getCollocTrans } from '../data/colloc-trans.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DAYS_DIR = path.join(ROOT, 'data', 'days');
const STYLES_PATH = path.join(ROOT, 'src', 'styles.css');
const DIST_DIR = path.join(ROOT, 'dist');
const HTML_OUT = path.join(DIST_DIR, 'vocab-book.html');
const PDF_OUT = path.join(DIST_DIR, '雅思高频遗忘词攻坚单词本.pdf');
const PDF_TOP_COPY = path.resolve(ROOT, '..', '雅思高频遗忘词攻坚单词本.pdf');

function esc(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function splitTokens(wordStr = '') {
  return String(wordStr)
    .split('/')
    .map(t => t.replace(/[—–-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase())
    .filter(Boolean);
}

const STAGE_META = {
  'module-00': {
    code: '阶段 ①',
    title: 'Module 00 筑基启蒙档案（P1–P16 核心词与学术词）'
  },
  '2026-11-15': {
    code: '阶段 ②',
    title: '11.15 环境治理与核心行为词汇'
  },
  '2026-11-16': {
    code: '阶段 ③',
    title: '11.16 词形巩固与生态修复拓展词'
  },
  '2026-11-22': {
    code: '阶段 ④',
    title: '11.22 学术核心词库（含 headquarters 等重点词）'
  },
  '2026-11-23': {
    code: '阶段 ⑤',
    title: '11.23 语境实战词组与不规则动词三态'
  },
  '2026-11-25': {
    code: '阶段 ⑥',
    title: '11.25 动名词 17 组核心固定搭配全表'
  },
  '2026-11-27': {
    code: '阶段 ⑦',
    title: '11.27 虚拟语气核心触发动词与形容词（15 组）'
  },
  '2026-11-30': {
    code: '阶段 ⑧',
    title: '11.30 强调句与学术科技核心新词（49 组）'
  },
  '2026-12-01': {
    code: '阶段 ⑨',
    title: '12.01 精听连读复盘与 36 组手写核心新词'
  },
  '2026-12-02': {
    code: '阶段 ⑩',
    title: '12.02 剑21精听紫色生词库（25 组）'
  },
  '2026-12-03': {
    code: '阶段 ⑪',
    title: '12.03 剑21 S1 收官场景词（10 组）'
  }
};

const extraCss = `
/* ==========================================================================
   VOCAB BOOK MINIMALIST "左英右中" PURE FLASHCARD OVERRIDES (Zero Dark-Ink)
   ========================================================================== */
@page {
  @top-left { content: "IELTS CORE & FORGOTTEN WORDS · IPA FLASHCARD WORKBOOK"; }
  @top-right { content: "雅思高频遗忘词攻坚单词本 · 极简音标盲测版"; }
  @bottom-left { content: "Priority Words · Confusable Twins & Quick-Ref Sheet · Context Drills · Historical Review"; }
}

.vb-cover {
  height: 296mm;
  padding: 10mm 15mm 9mm 15mm;
}

.vb-cover .cover-hero {
  margin-top: 3.5mm;
  padding-bottom: 3mm;
}

.vb-cover .cover-kpi-grid {
  margin: 3.5mm 0 3.5mm;
}

.vb-checkin-bar {
  background: #f8fafc;
  border: 1pt solid var(--indigo-border);
  border-left: 3.5pt solid var(--burgundy);
  border-radius: 3pt;
  padding: 7pt 10pt;
  margin-top: 3.5mm;
}

.vb-checkin-title {
  font-size: 8.8pt;
  font-weight: 800;
  color: var(--burgundy);
  margin: 0 0 4.5pt;
}

.vb-rounds {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7pt;
}

.vb-round-box {
  background: #ffffff;
  border: 0.9pt solid var(--rule);
  border-radius: 2.5pt;
  padding: 5.5pt 7.5pt;
  font-size: 8pt;
  color: var(--ink);
}

.vb-round-box .r-head {
  font-weight: 800;
  color: var(--indigo);
  margin-bottom: 2pt;
}

.vb-round-box .r-meta {
  font-size: 7pt;
  color: var(--ink-muted);
}

.vb-structure-list {
  display: flex;
  flex-direction: column;
  gap: 4.5pt;
  margin-top: 4mm;
}

.vb-part-row {
  display: grid;
  grid-template-columns: 50pt 1fr auto;
  align-items: center;
  gap: 9pt;
  padding: 6pt 9.5pt;
  border: 0.9pt solid var(--rule);
  border-left: 3.5pt solid var(--burgundy);
  border-radius: 2.5pt;
  background: #ffffff;
  text-decoration: none;
  color: inherit;
}

.vb-part-row.p2 { border-left-color: var(--indigo); }
.vb-part-row.p3 { border-left-color: var(--forest); }
.vb-part-row.p4 { border-left-color: var(--plum); }

.vb-part-code {
  font-family: var(--font-serif);
  font-size: 12.2pt;
  font-weight: 800;
  color: var(--burgundy);
  text-align: center;
  border-right: 1pt solid var(--rule);
  padding-right: 8pt;
}
.vb-part-row.p2 .vb-part-code { color: var(--indigo); }
.vb-part-row.p3 .vb-part-code { color: var(--forest); }
.vb-part-row.p4 .vb-part-code { color: var(--plum); }

.vb-section {
  page-break-before: always;
  break-before: page;
}

/* Minimalist "左英右中" Pure 2-Column Flashcard Table */
.flash-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #eff6ff;
  border-left: 3.5pt solid var(--indigo);
  border-bottom: 1pt solid var(--indigo-border);
  padding: 4.5pt 8.5pt;
  margin: 8pt 0 4pt;
  border-radius: 2pt;
  break-after: avoid;
  page-break-after: avoid;
}

.flash-group-head.crimson {
  background: #fff1f2;
  border-left-color: var(--burgundy);
  border-bottom-color: var(--burgundy-border);
}

.flash-group-head.emerald {
  background: #ecfdf5;
  border-left-color: var(--forest);
  border-bottom-color: var(--forest-border);
}

.flash-group-head.violet {
  background: #f5f3ff;
  border-left-color: var(--plum);
  border-bottom-color: var(--plum-border);
}

.flash-group-title {
  font-size: 9pt;
  font-weight: 800;
  color: var(--ink);
}

.flash-group-count {
  font-size: 7.3pt;
  font-weight: 700;
  color: var(--ink-muted);
}

.flash-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 8pt;
  font-size: 8.3pt;
}

.flash-table thead { display: table-header-group; }

.flash-table th {
  background: #f8fafc;
  color: var(--indigo);
  font-weight: 800;
  text-align: left;
  padding: 4pt 7pt;
  border-top: 1.4pt solid var(--indigo);
  border-bottom: 1pt solid var(--indigo-border);
  font-size: 7.6pt;
}

.flash-table td {
  padding: 4.2pt 7pt;
  border-bottom: 0.6pt solid #e2e8f0;
  vertical-align: top;
}

.flash-table tbody tr {
  break-inside: avoid;
  page-break-inside: avoid;
}

.flash-table tbody tr:nth-child(even) {
  background: #f8fafc;
}

.flash-table tbody tr.is-hot {
  background: #fff8f8;
}

.flash-left {
  width: 39%;
  border-right: 0.8pt dashed #94a3b8;
}

.flash-right {
  width: 61%;
}

.flash-word-row {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4pt;
}

.flash-word {
  font-family: var(--font-serif);
  font-weight: 800;
  font-size: 9pt;
  color: var(--ink);
}

.flash-fire {
  font-size: 8pt;
}

.flash-pos {
  font-family: var(--font-mono);
  font-size: 7.1pt;
  font-weight: 600;
  color: var(--ink-muted);
}

.flash-meaning {
  color: var(--ink);
  font-weight: 600;
  line-height: 1.42;
}

/* Part B: Confusable Twins 2-Col Comparison Cards */
.twin-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 7pt;
  margin-top: 6pt;
}

.twin-card {
  border: 1pt solid var(--burgundy-border);
  border-top: 2.8pt solid var(--burgundy);
  border-radius: 3pt;
  background: #ffffff;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  break-inside: avoid;
  page-break-inside: avoid;
}

.twin-card-head {
  background: var(--burgundy-bg);
  border-bottom: 0.8pt solid var(--burgundy-border);
  padding: 4.5pt 8pt;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6pt;
}

.twin-num {
  font-family: var(--font-mono);
  font-size: 7pt;
  font-weight: 800;
  color: #ffffff;
  background: var(--burgundy);
  padding: 1pt 5pt;
  border-radius: 2pt;
}

.twin-title {
  font-family: var(--font-serif);
  font-size: 9pt;
  font-weight: 800;
  color: var(--burgundy);
  flex: 1;
}

.twin-pair-body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  flex: 1;
}

.twin-col {
  padding: 6pt 7.5pt;
  font-size: 7.7pt;
  line-height: 1.42;
}

.twin-col:first-child {
  border-right: 0.7pt dashed var(--rule-strong);
}

.twin-word {
  font-family: var(--font-serif);
  font-weight: 800;
  font-size: 8.8pt;
  color: var(--indigo);
}

.twin-pos {
  font-family: var(--font-mono);
  font-size: 6.7pt;
  color: var(--ink-muted);
  margin-left: 3pt;
}

.twin-meaning {
  color: var(--ink);
  font-weight: 600;
  margin-top: 2pt;
}

.twin-colloc {
  font-family: var(--font-serif);
  font-size: 7.3pt;
  color: var(--ink-muted);
  margin-top: 2.5pt;
}

.twin-diff-bar {
  background: #f8fafc;
  border-top: 0.7pt solid var(--rule);
  padding: 4pt 8pt;
  font-size: 7.4pt;
  color: var(--ink);
  line-height: 1.4;
}

.twin-diff-bar strong {
  color: var(--burgundy);
}

/* Part C: Cross-Topic Bilingual Drills + 3-Round Checklist */
.cross-sent-grid {
  display: flex;
  flex-direction: column;
  gap: 5.5pt;
  margin-bottom: 10pt;
}

.cross-sent-card {
  display: grid;
  grid-template-columns: 24pt 1fr;
  gap: 8pt;
  padding: 6pt 9pt;
  background: #ffffff;
  border: 0.9pt solid var(--indigo-border);
  border-left: 3.2pt solid var(--indigo);
  border-radius: 2.5pt;
  break-inside: avoid;
  page-break-inside: avoid;
}

.cross-sent-card .cs-en {
  font-family: var(--font-serif);
  font-size: 8.9pt;
  color: var(--ink);
  line-height: 1.48;
}

.cross-sent-card .cs-en strong {
  color: var(--burgundy);
  background: var(--burgundy-bg);
  padding: 0 2.5pt;
  border-radius: 1.5pt;
}

.cross-sent-card .cs-trans {
  font-size: 8pt;
  color: #334155;
  margin-top: 2.2pt;
}

.cs-tag-grammar {
  display: inline-block;
  font-size: 6.5pt;
  font-weight: 700;
  color: var(--forest);
  background: var(--forest-bg);
  border: 0.6pt solid var(--forest-border);
  padding: 0.5pt 4.5pt;
  border-radius: 2pt;
  margin-right: 5pt;
}

.drill-checklist-card {
  background: #f8fafc;
  border: 1pt solid var(--forest-border);
  border-top: 3pt solid var(--forest);
  border-radius: 3pt;
  padding: 9pt 11pt;
  break-inside: avoid;
  page-break-inside: avoid;
}

.drill-checklist-title {
  font-size: 9.2pt;
  font-weight: 800;
  color: var(--forest);
  margin: 0 0 6pt;
}

.chk-cell {
  text-align: center;
  font-family: var(--font-mono);
  font-size: 8.2pt;
  color: var(--ink);
  white-space: nowrap;
}

/* Part B2: 1-Page Printable Confusable & Synonym Quick-Reference Sheet */
.conf-sheet {
  page-break-before: always;
  break-before: page;
}

.conf-sheet .module-header {
  margin-bottom: 3pt;
}

.conf-ref-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 6.65pt;
  line-height: 1.22;
  margin-top: 2pt;
}

.conf-ref-table thead { display: table-header-group; }

.conf-ref-table th {
  background: #f8fafc;
  color: var(--indigo);
  font-weight: 800;
  text-align: left;
  padding: 2.5pt 4.5pt;
  border-top: 1.3pt solid var(--burgundy);
  border-bottom: 0.9pt solid var(--burgundy-border);
  font-size: 6.8pt;
}

.conf-ref-table td {
  padding: 1.9pt 4.5pt;
  border-bottom: 0.5pt solid #e2e8f0;
  vertical-align: top;
}

.conf-ref-table tbody tr {
  break-inside: avoid;
  page-break-inside: avoid;
}

.conf-ref-table tbody tr:nth-child(even) {
  background: #f8fafc;
}

.conf-pair-name {
  font-family: var(--font-serif);
  font-weight: 800;
  font-size: 7.1pt;
  color: var(--ink);
  display: inline;
  margin-right: 3pt;
}

.conf-pill {
  display: inline-block;
  font-size: 5.8pt;
  font-weight: 800;
  padding: 0.3pt 3.5pt;
  border-radius: 2pt;
  vertical-align: middle;
}

.conf-pill-red { background: #fff1f2; color: #be123c; border: 0.6pt solid #fecdd3; }
.conf-pill-amber { background: #fffbeb; color: #b45309; border: 0.6pt solid #fde68a; }
.conf-pill-violet { background: #f5f3ff; color: #6d28d9; border: 0.6pt solid #ddd6fe; }

.conf-diff-text {
  color: var(--ink);
  font-weight: 500;
}

.conf-hook-text {
  color: #334155;
  font-weight: 600;
}
`;

const QUICK_REF_KEYS = [
  // 形近 & 语法雷区 (9)
  'grand|grant',
  'embrace|emerge',
  'adapt|adopt',
  'appraisal|proposal',
  'compel|propel',
  'ensure|insure',
  'affect|effect',
  'lay|lie',
  'raise|rise',
  // 高频近义词辨析 (12)
  'grand|spectacular',
  'combine|integrate',
  'drawback|weakness',
  'decline|shrink',
  'linger|persist',
  'justify|warrant',
  'accumulate|amass',
  'although|despite',
  'ignore|overlook',
  'approach|method',
  'reinforce|strengthen',
  'foster|promote',
  // 同根词性 & 反义速辨 (5)
  'conclude|conclusion',
  'intense|intensity',
  'consumer|consumption',
  'command|obey',
  'penalty|reward'
];

function renderFlashTable(items) {
  return `
    <table class="flash-table">
      <thead>
        <tr>
          <th class="flash-left">英文单词 · 国际音标（IPA）· 词性</th>
          <th class="flash-right">核心中文释义 · 极简 [记忆法]</th>
        </tr>
      </thead>
      <tbody>
        ${items.map(item => `
          <tr class="${item.repeatForget ? 'is-hot' : ''}">
            <td class="flash-left">
              <div class="flash-word-row">
                ${item.repeatForget ? '<span class="flash-fire">🔥</span>' : ''}
                <span class="flash-word">${esc(item.word)}</span>
                <span class="flash-pos">${esc(item.pos)}</span>
              </div>
              <span class="ipa-text">${esc(getIpa(item.word))}</span>
            </td>
            <td class="flash-right">
              <div class="flash-meaning">${esc(item.meaning)}</div>
              ${item.mnemonic ? `<div class="mnemonic-line"><span class="mnemonic-tag">[记忆法]</span>${esc(item.mnemonic)}</div>` : ''}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function loadHistoricalPartDGroups() {
  const seenTokens = new Set();
  for (const fam of semanticFamilies) {
    for (const it of fam.items) {
      seenTokens.add(it.word.toLowerCase().trim());
      for (const tok of splitTokens(it.word)) {
        seenTokens.add(tok);
      }
    }
  }

  const dayFiles = fs.readdirSync(DAYS_DIR)
    .filter(f => f.endsWith('.js') && !f.startsWith('_'))
    .sort();

  const stageGroups = [];
  for (const file of dayFiles) {
    const mod = await import(pathToFileURL(path.join(DAYS_DIR, file)).href);
    const day = mod.default;
    if (day.isGrammarMap || day.id === '2026-11-26') continue;

    const kept = [];
    for (const vg of (day.module1.vocabGroups || [])) {
      for (const item of vg.items) {
        const fullLower = item.word.toLowerCase().trim();
        const tokens = splitTokens(item.word);
        const hasNewToken = tokens.some(t => !seenTokens.has(t));
        if (!hasNewToken) continue;

        kept.push(item);
        seenTokens.add(fullLower);
        for (const t of tokens) seenTokens.add(t);
      }
    }

    if (kept.length > 0) {
      const meta = STAGE_META[day.id] || { code: day.id, title: day.title };
      stageGroups.push({
        id: day.id,
        code: meta.code,
        title: meta.title,
        items: kept
      });
    }
  }

  return stageGroups;
}

async function main() {
  const allPartAItems = semanticFamilies.flatMap(f => f.items);
  const a1Forgotten = allPartAItems
    .filter(i => i.sourceTag !== '11.26新词')
    .sort((a, b) => (b.repeatForget ? 1 : 0) - (a.repeatForget ? 1 : 0));
  const a2New1126 = allPartAItems.filter(i => i.sourceTag === '11.26新词');

  const partDGroups = await loadHistoricalPartDGroups();
  const totalPartDWords = partDGroups.reduce((sum, g) => sum + g.items.length, 0);
  const totalPartAWords = allPartAItems.length;
  const totalAllWords = totalPartAWords + totalPartDWords;
  const repeatCount = allPartAItems.filter(i => i.repeatForget).length;
  const baseCss = fs.readFileSync(STYLES_PATH, 'utf-8');

  // Verify every twin & Part A/D item resolves IPA & collocation translation before writing
  for (const tw of confusableTwins) {
    for (const it of tw.items) {
      getIpa(it.word);
      getCollocTrans(it.collocation);
    }
  }
  for (const it of allPartAItems) getIpa(it.word);
  for (const grp of partDGroups) {
    for (const it of grp.items) getIpa(it.word);
  }
  for (const key of QUICK_REF_KEYS) {
    if (!PAIR_EXPLANATIONS[key]) {
      throw new Error(`Missing PAIR_EXPLANATIONS entry for quick-ref key: ${key}`);
    }
  }

  const coverHtml = `
    <section class="cover-page vb-cover">
      <div>
        <div class="cover-top-bar">
          <span>IELTS CORE &amp; FORGOTTEN WORDS · IPA FLASHCARD WORKBOOK</span>
          <span>2026 NOVEMBER</span>
        </div>

        <div class="cover-hero">
          <div class="cover-eyebrow" style="background:var(--burgundy);">极简“左英右中”刷词版 · 100% 标准国际音标</div>
          <h1 class="cover-title">雅思高频遗忘词 <span class="accent" style="color:var(--burgundy);">攻坚单词本</span></h1>
          <p class="cover-subtitle">Prioritized Unknowns (${totalPartAWords}) · Confusable Twins (${confusableTwins.length}) · Context Drills (${crossTopicSentences.length}) · Historical Review (${totalPartDWords})</p>
          <p class="cover-desc">
            采用极简清爽的<strong>“左英右中”两列纯刷词表格</strong>（左侧加粗英文 + 国际音标 + 词性；右侧核心释义 + 极简记忆法），先攻克 <strong>${totalPartAWords} 组</strong>重点生词与 <strong>12 组</strong>易混双胞胎，再通过 <strong>14 句</strong>语境回译与 <strong>${totalPartDWords} 组</strong>历史旧词复习防回生，全书 <strong>${totalAllWords} 组词条 100% 覆盖</strong>。
          </p>
        </div>

        <div class="cover-kpi-grid">
          <div class="kpi-card burgundy">
            <div class="kpi-val">${totalPartAWords}</div>
            <div class="kpi-label">Part A 重点攻坚生词（含 ${repeatCount} 🔥）</div>
          </div>
          <div class="kpi-card indigo">
            <div class="kpi-val">${confusableTwins.length}</div>
            <div class="kpi-label">Part B 形近易混双胞胎组</div>
          </div>
          <div class="kpi-card forest">
            <div class="kpi-val">${crossTopicSentences.length}</div>
            <div class="kpi-label">Part C 双语串联语境特训句</div>
          </div>
          <div class="kpi-card" style="border-top-color:var(--plum); background:var(--plum-bg); border-color:var(--plum-border);">
            <div class="kpi-val" style="color:var(--plum);">${totalPartDWords}</div>
            <div class="kpi-label">Part D 历史旧词（总库 ${totalAllWords} 组）</div>
          </div>
        </div>

        <div class="vb-checkin-bar">
          <div class="vb-checkin-title">✅ 三轮极简盲测打卡机制（遮住左侧或右侧快速过词）</div>
          <div class="vb-rounds">
            <div class="vb-round-box">
              <div class="r-head">□ 第 1 轮 · 遮中测英</div>
              <div class="r-meta">遮住右栏释义，看左栏英文+音标速记</div>
            </div>
            <div class="vb-round-box">
              <div class="r-head">□ 第 2 轮 · 遮英回译</div>
              <div class="r-meta">遮住左栏英文，看中文与记忆法默写</div>
            </div>
            <div class="vb-round-box">
              <div class="r-head">□ 第 3 轮 · 难词终极清零</div>
              <div class="r-meta">重点抽查 🔥 置顶词与 12 组双胞胎</div>
            </div>
          </div>
        </div>

        <div class="vb-structure-list">
          <a class="vb-part-row" href="#part-a">
            <div class="vb-part-code">Part A</div>
            <div>
              <div class="toc-main-title">🔥 当前重点攻坚生词（11.26 遗忘词 + 11.26 新词 · 共 ${totalPartAWords} 词）</div>
              <div class="toc-main-sub">A1 遗忘重点词（${a1Forgotten.length}词 · 🔥 置顶）+ A2 新学核心词（${a2New1126.length}词）· 左英右中极简排版</div>
            </div>
            <div class="toc-badge" style="background:var(--burgundy); color:#fff; border-color:var(--burgundy);">优先背诵</div>
          </a>
          <a class="vb-part-row p2" href="#part-b">
            <div class="vb-part-code">Part B</div>
            <div>
              <div class="toc-main-title">👯 12 组形近 / 词根“易混淆双胞胎”对照排雷</div>
              <div class="toc-main-sub">两两并排对比 + 全量音标 + 附 1 页 26 组高频易混/近义速查总表（可单独打印）</div>
            </div>
            <div class="toc-badge">易混排雷</div>
          </a>
          <a class="vb-part-row p3" href="#part-c">
            <div class="vb-part-code">Part C</div>
            <div>
              <div class="toc-main-title">🎲 14 句双语串联语境特训（融入并列与比较结构）</div>
              <div class="toc-main-sub">串联全书 86 个重点词 · 遮英文练中译英回译 · 附三轮打卡表</div>
            </div>
            <div class="toc-badge" style="background:var(--forest); color:#fff; border-color:var(--forest);">语境回译</div>
          </a>
          <a class="vb-part-row p4" href="#part-d">
            <div class="vb-part-code">Part D</div>
            <div>
              <div class="toc-main-title">📚 之前学过的全部核心词复习库（Module 00 至 12.03 · ${totalPartDWords} 组）</div>
              <div class="toc-main-sub">极简“左英右中”一词一行 · 含动名词搭配与虚拟语气触发词 · 防止旧词回生</div>
            </div>
            <div class="toc-badge" style="background:var(--plum); color:#fff; border-color:var(--plum);">旧词防忘</div>
          </a>
        </div>
      </div>

      <div class="cover-footer">
        <span>《雅思高频遗忘词攻坚单词本》· 极简音标盲测版</span>
        <span>IELTS Band 6.5–7.0 Sprint · 100% British IPA</span>
      </div>
    </section>
  `;

  const partAHtml = `
    <section class="vb-section" id="part-a">
      <div class="module-header m3" style="margin-top:0;">
        <span class="module-num">Part A</span>
        <h3 class="module-title">🔥 当前重点攻坚生词（11.26 遗忘词 + 11.26 新词 · 共 ${totalPartAWords} 词）</h3>
        <span class="module-en">${totalPartAWords} Priority Words</span>
      </div>
      <p class="sub-note">每日优先刷词区：已去除多余标签装饰，采用<strong>“左英右中”</strong>纯刷词排版；<strong>🔥</strong> 为多次遗忘置顶词，记牢后可随时划掉剔除。</p>

      <div class="flash-group-head crimson">
        <span class="flash-group-title">A1 · 11.26 专项筛查遗忘词（🔥 多次遗忘词已置顶）</span>
        <span class="flash-group-count">${a1Forgotten.length} 词</span>
      </div>
      ${renderFlashTable(a1Forgotten)}

      <div class="flash-group-head">
        <span class="flash-group-title">A2 · 11.26 新学商业科技核心词（含 100% 音标与记忆法）</span>
        <span class="flash-group-count">${a2New1126.length} 词</span>
      </div>
      ${renderFlashTable(a2New1126)}
    </section>
  `;

  const partBHtml = `
    <section class="vb-section" id="part-b">
      <div class="module-header m1" style="margin-top:0;">
        <span class="module-num">Part B</span>
        <h3 class="module-title">👯 ${confusableTwins.length} 组形近 / 音近 / 词根“易混淆双胞胎”对照排雷</h3>
        <span class="module-en">Confusable Twin Pairs</span>
      </div>
      <p class="sub-note">专治拼写与读音混淆：左右并排对照，每词均标有<strong>标准国际音标</strong>，底部红字一句话钉死差异。</p>

      <div class="twin-grid">
        ${confusableTwins.map(tw => `
          <div class="twin-card">
            <div class="twin-card-head">
              <span class="twin-num">${esc(tw.num)}</span>
              <div class="twin-title">${esc(tw.title)}</div>
            </div>
            <div class="twin-pair-body">
              ${tw.items.map(it => `
                <div class="twin-col">
                  <div><span class="twin-word">${esc(it.word)}</span><span class="twin-pos">${esc(it.pos)}</span></div>
                  <span class="ipa-text">${esc(getIpa(it.word))}</span>
                  <div class="twin-meaning">${esc(it.meaning)}</div>
                  <div class="mnemonic-line"><span class="mnemonic-tag">[记忆法]</span>${esc(it.mnemonic)}</div>
                  <div class="twin-colloc">搭配：${esc(it.collocation)}<span class="twin-colloc-trans">（${esc(it.collocationTrans || getCollocTrans(it.collocation))}）</span></div>
                </div>
              `).join('')}
            </div>
            <div class="twin-diff-bar"><strong>⚡ 一句话排雷：</strong>${esc(tw.diffTip)}</div>
          </div>
        `).join('')}
      </div>
    </section>
  `;

  const partBQuickRefHtml = `
    <section class="conf-sheet" id="part-b-ref">
      <div class="module-header m1" style="margin-top:0;">
        <span class="module-num">Part B2</span>
        <h3 class="module-title">⚡ ${QUICK_REF_KEYS.length} 组高频易混 / 近义 / 词性速查对照表</h3>
        <span class="module-en">1-Page Printable Cheat Sheet</span>
      </div>
      <p class="sub-note" style="margin-bottom:4pt;">与 Part B 双胞胎卡片互补，并同步自线上训练台错因诊断库；覆盖形近/语法雷区、写作近义辨析与词性反义，适合单独打印随身速查。</p>

      <table class="conf-ref-table">
        <thead>
          <tr>
            <th style="width:23%">易混词对 &amp; 类别</th>
            <th style="width:46%">考场核心区别与高频搭配</th>
            <th style="width:31%">一句话记忆口诀</th>
          </tr>
        </thead>
        <tbody>
          ${QUICK_REF_KEYS.map(key => {
            const [wA, wB] = key.split('|');
            const entry = PAIR_EXPLANATIONS[key];
            const pillMeta = entry.type === 'synonym'
              ? { cls: 'conf-pill-amber', label: '近义辨析' }
              : (entry.type === 'pos_family'
                  ? { cls: 'conf-pill-violet', label: '同根词性' }
                  : (entry.type === 'antonym'
                      ? { cls: 'conf-pill-violet', label: '反义速辨' }
                      : { cls: 'conf-pill-red', label: '形近/语法' }));
            return `
              <tr>
                <td>
                  <span class="conf-pair-name">${esc(wA)} ↔ ${esc(wB)}</span>
                  <span class="conf-pill ${pillMeta.cls}">${pillMeta.label}</span>
                </td>
                <td class="conf-diff-text">${esc(entry.difference)}</td>
                <td class="conf-hook-text">${esc(entry.memoryHook)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </section>
  `;

  const partCHtml = `
    <section class="vb-section" id="part-c">
      <div class="module-header m2" style="margin-top:0;">
        <span class="module-num">Part C</span>
        <h3 class="module-title">🎲 ${crossTopicSentences.length} 句双语串联语境特训（融入并列与比较结构）</h3>
        <span class="module-en">Cross-Topic Context Drills</span>
      </div>
      <p class="sub-note">串联 Part A 全部 86 个重点词的高分长短句；复习时遮住英文，对照中文练习中译英回译。</p>

      <div class="cross-sent-grid">
        ${crossTopicSentences.map(s => `
          <div class="cross-sent-card">
            <div class="sentence-num">${esc(s.num)}</div>
            <div>
              <div class="cs-en">
                <span class="sentence-group-tag">${esc(s.topic)}</span>
                <span class="cs-tag-grammar">${esc(s.grammarTag)}</span>
                ${s.textHtml}
              </div>
              <div class="cs-trans">${esc(s.trans)}</div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="drill-checklist-card">
        <div class="drill-checklist-title">✅ 三轮极简盲测通关打卡表</div>
        <table class="editorial-table" style="margin-bottom:0; background:#ffffff;">
          <thead>
            <tr>
              <th style="width:32%">复习板块</th>
              <th style="width:17%; text-align:center;">第 1 轮（遮中测英）</th>
              <th style="width:17%; text-align:center;">第 2 轮（遮英回译）</th>
              <th style="width:17%; text-align:center;">第 3 轮（难词清零）</th>
              <th style="width:17%">日期记录</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Part A · 86 重点生词</strong>（A1 36 + A2 50）</td>
              <td class="chk-cell">□ __ / 86</td>
              <td class="chk-cell">□ __ / 86</td>
              <td class="chk-cell">□ 🔥 清零</td>
              <td></td>
            </tr>
            <tr>
              <td><strong>Part B · 12 组易混双胞胎</strong></td>
              <td class="chk-cell">□ __ / 12</td>
              <td class="chk-cell">□ __ / 12</td>
              <td class="chk-cell">□ 零混淆</td>
              <td></td>
            </tr>
            <tr>
              <td><strong>Part C · 14 句双语回译特训</strong></td>
              <td class="chk-cell">□ 精读</td>
              <td class="chk-cell">□ 口译</td>
              <td class="chk-cell">□ 默写</td>
              <td></td>
            </tr>
            <tr>
              <td><strong>Part D · ${totalPartDWords} 历史旧词复习库</strong></td>
              <td class="chk-cell">□ __ / ${totalPartDWords}</td>
              <td class="chk-cell">□ __ / ${totalPartDWords}</td>
              <td class="chk-cell">□ 防回生</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `;

  const partDHtml = `
    <section class="vb-section" id="part-d">
      <div class="module-header m5" style="margin-top:0;">
        <span class="module-num">Part D</span>
        <h3 class="module-title">📚 之前学过的全部核心词复习库（Module 00 至 12.03 · ${totalPartDWords} 组）</h3>
        <span class="module-en">Historical Review (${totalPartDWords} Groups)</span>
      </div>
      <p class="sub-note">完整收录其余 <strong>${totalPartDWords}</strong> 组历史与新学语法词条（含 17 组动名词搭配与 11.27 虚拟语气触发词），保持极简<strong>“左英右中”</strong>一词一行排版，防止旧词回生。</p>

      ${partDGroups.map(grp => `
        <div class="flash-group-head violet">
          <span class="flash-group-title">${esc(grp.code)} · ${esc(grp.title)}</span>
          <span class="flash-group-count">${grp.items.length} 组</span>
        </div>
        ${renderFlashTable(grp.items)}
      `).join('')}
    </section>
  `;

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>雅思高频遗忘词攻坚单词本 · 极简音标盲测版</title>
  <style>${baseCss}\n${extraCss}</style>
</head>
<body>
  <main class="handbook-shell">
    ${coverHtml}
    ${partAHtml}
    ${partBHtml}
    ${partBQuickRefHtml}
    ${partCHtml}
    ${partDHtml}
  </main>
</body>
</html>`;

  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(HTML_OUT, html, 'utf-8');
  console.log(`✔ Vocab Book HTML built: ${HTML_OUT} (Part A: ${totalPartAWords}, Part B: ${confusableTwins.length} twins + ${QUICK_REF_KEYS.length} quick-ref pairs, Part C: ${crossTopicSentences.length} drills, Part D: ${totalPartDWords}, Total: ${totalAllWords})`);

  const edgePaths = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  ];
  const browser = edgePaths.find(p => fs.existsSync(p));
  if (!browser) {
    console.warn('⚠ Edge/Chrome not found; skipping PDF export.');
    return;
  }

  const fileUrl = pathToFileURL(HTML_OUT).href;
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--run-all-compositor-stages-before-draw',
    `--print-to-pdf=${PDF_OUT}`,
    fileUrl
  ], { stdio: 'inherit' });

  console.log(`✔ Vocab Book PDF exported: ${PDF_OUT}`);
  const PDF_FALLBACK = path.resolve(ROOT, '..', '雅思高频遗忘词攻坚单词本_最新版.pdf');
  try {
    fs.copyFileSync(PDF_OUT, PDF_TOP_COPY);
    console.log(`✔ Vocab Book PDF copied to workspace root: ${PDF_TOP_COPY}`);
  } catch (e) {
    if (e.code === 'EBUSY' || e.code === 'EPERM') {
      fs.copyFileSync(PDF_OUT, PDF_FALLBACK);
      console.log(`⚠ Root PDF is locked; saved new edition to: ${PDF_FALLBACK}`);
    } else {
      throw e;
    }
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
