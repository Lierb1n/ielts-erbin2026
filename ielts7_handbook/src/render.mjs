import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { getIpa } from '../data/ipa-dict.js';
import { getCollocTrans } from '../data/colloc-trans.js';
import { semanticFamilies } from '../data/vocab-book.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DAYS_DIR = path.join(ROOT, 'data', 'days');
const STYLES_PATH = path.join(ROOT, 'src', 'styles.css');
const DIST_DIR = path.join(ROOT, 'dist');
const HTML_OUT = path.join(DIST_DIR, 'index.html');
const PDF_OUT = path.join(DIST_DIR, '雅思7分冲刺复习手册_2026年11月.pdf');
const PDF_TOP_COPY = path.resolve(ROOT, '..', '雅思7分冲刺复习手册_2026年11月.pdf');

function esc(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function richEsc(str = '') {
  return esc(str)
    .replace(/\[\[!([\s\S]*?)\]\]/g, '<mark class="ielts-alert">$1</mark>')
    .replace(/\[\[\*([\s\S]*?)\]\]/g, '<mark class="ielts-core">$1</mark>')
    .replace(/\[\[\?([\s\S]*?)\]\]/g, '<mark class="ielts-trap">$1</mark>');
}

function renderGrammarMap(day) {
  return `
    <section class="day-chapter grammar-map-chapter" id="day-${esc(day.id)}">
      <header class="day-header">
        <div class="day-date-box">
          <span class="month">${esc(day.monthLabel)}</span>
          <span class="num" style="font-size:17pt;">${esc(day.dayNum)}</span>
        </div>
        <div>
          <div class="day-meta-top">
            <span class="day-date-full">${esc(day.dateFull)}</span>
            <span class="latest-pill" style="background:var(--slate);">开篇地基 · 必看速查</span>
          </div>
          <h2 class="day-title">${esc(day.title)}</h2>
          <p class="day-subtitle">${esc(day.subtitle)}</p>
          <div class="day-tags">
            ${day.tags.map(t => `<span class="day-tag">${esc(t)}</span>`).join('')}
          </div>
        </div>
      </header>

      <div class="iron-law-banner">
        <span class="il-tag">⚡ 底层总心法</span>${day.ironLaw}
      </div>

      <div class="module-block">
        <div class="module-header m1">
          <span class="module-num">Part 01</span>
          <h3 class="module-title">句子 7 大角色（拍电影分工速查表）</h3>
          <span class="module-en">7 Sentence Roles</span>
        </div>
        <table class="editorial-table">
          <thead>
            <tr>
              <th style="width:13%">句子角色</th>
              <th style="width:15%">拍电影比喻</th>
              <th style="width:26%">大白话定义</th>
              <th style="width:22%">极简生活例句</th>
              <th style="width:24%">实战要点</th>
            </tr>
          </thead>
          <tbody>
            ${day.sevenRoles.map(r => `
              <tr class="${r.alert ? 'is-alert-row' : ''}">
                <td class="word-cell"><span class="word-priority-badge">${esc(r.role)}</span></td>
                <td style="font-weight:800; color:var(--indigo);">${esc(r.metaphor)}</td>
                <td>${richEsc(r.plain)}</td>
                <td style="font-family:var(--font-serif); font-weight:700; color:var(--forest);">${esc(r.example)}</td>
                <td class="rule-tip" style="color:var(--ink-2);">${richEsc(r.note)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="module-block">
        <div class="module-header m2">
          <span class="module-num">Part 02</span>
          <h3 class="module-title">五大基本句型（所有英文长难句的 5 种承重骨架）</h3>
          <span class="module-en">5 Core Skeletons</span>
        </div>
        <table class="editorial-table">
          <thead>
            <tr>
              <th style="width:28%">基本句型骨架</th>
              <th style="width:15%">白话画面</th>
              <th style="width:26%">极简例句</th>
              <th style="width:31%">一句话看懂</th>
            </tr>
          </thead>
          <tbody>
            ${day.fiveSkeletons.map(s => `
              <tr>
                <td class="word-cell">${esc(s.code)}</td>
                <td style="font-weight:800; color:var(--forest);">${esc(s.metaphor)}</td>
                <td style="font-family:var(--font-serif); font-weight:700;">${esc(s.example)}</td>
                <td>${esc(s.plain)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="onion-box">
          <div class="onion-title">🧅 雅思长难句“剥洋葱”实战演示（25 词长句瞬间打回原形）</div>
          <div class="onion-sent">${esc(day.onionDemo.sentence)}</div>
          <ul class="onion-steps">
            ${day.onionDemo.peels.map(p => `<li>${esc(p)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="module-block">
        <div class="module-header m3">
          <span class="module-num">Part 03</span>
          <h3 class="module-title">十大词性实战分工（打通非谓语动词与词性转换）</h3>
          <span class="module-en">Parts of Speech</span>
        </div>
        <table class="editorial-table">
          <thead>
            <tr>
              <th style="width:17%">词性</th>
              <th style="width:21%">白话岗位</th>
              <th style="width:38%">说人话分工</th>
              <th style="width:24%">本手册高频例词</th>
            </tr>
          </thead>
          <tbody>
            ${day.tenPos.map(p => `
              <tr class="${p.alert ? 'is-alert-row' : ''}">
                <td class="word-cell">${esc(p.pos)}</td>
                <td style="font-weight:800; color:var(--burgundy);">${esc(p.job)}</td>
                <td>${richEsc(p.plain)}</td>
                <td style="font-family:var(--font-serif); color:var(--indigo);">${esc(p.example)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="bridge-grid">
          ${day.posBridges.map(b => `
            <div class="bridge-card">
              <h4>💡 ${esc(b.title)}</h4>
              <div>${b.detail}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="module-block">
        <div class="module-header m4">
          <span class="module-num">Part 04</span>
          <h3 class="module-title">冠词（a / an / the）与名词单复数防裸奔铁律</h3>
          <span class="module-en">Articles &amp; Nouns</span>
        </div>
        <div class="bridge-grid">
          ${day.antiBareRules.map(r => `
            <div class="bridge-card ${r.critical ? 'is-critical' : 'terra'}">
              <h4>${r.critical ? '🚨' : '🛡️'} ${esc(r.title)}${r.critical ? '<span class="critical-pill">🚨 必避红线</span>' : ''}</h4>
              <div>${r.detail}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderDay(day) {
  if (day.isGrammarMap) return renderGrammarMap(day);
  const m1 = day.module1;
  const m2 = day.module2;
  const m3 = day.module3;
  const m4 = day.module4;

  // Module 1: Vocab groups (100% purified + Priority Highlighting)
  const vocabHtml = (m1.vocabGroups || []).map(group => `
    <div class="sub-heading">${esc(group.title)}</div>
    ${group.note ? `<p class="sub-note">${esc(group.note)}</p>` : ''}
    <table class="editorial-table">
      <thead>
        <tr>
          <th style="width:22%">核心词汇 / 音标</th>
          <th style="width:11%">词性 / 结构</th>
          <th style="width:43%">精校核心释义与极简记忆法</th>
          <th style="width:24%">雅思高频搭配</th>
        </tr>
      </thead>
      <tbody>
        ${group.items.map(item => `
          <tr class="${item.priority ? 'is-priority' : ''}">
            <td class="word-cell">
              ${item.priority
                ? `<span class="word-priority-badge">${esc(item.word)}</span>`
                : esc(item.word)}
              <span class="ipa-text">${esc(getIpa(item.word))}</span>
              ${item.priority ? '<span class="star-pill">★ 优先掌握</span>' : ''}
            </td>
            <td class="pos-cell">${esc(item.pos)}</td>
            <td>
              <div><span>${esc(item.meaning)}</span>${item.tip ? `<span class="rule-tip">（${esc(item.tip)}）</span>` : ''}</div>
              ${item.mnemonic ? `<div class="mnemonic-line"><span class="mnemonic-tag">[记忆法]</span>${esc(item.mnemonic)}</div>` : ''}
            </td>
            <td class="colloc-cell">
              ${item.collocation ? `<div>${esc(item.collocation)}</div><span class="colloc-trans">${esc(item.collocationTrans || getCollocTrans(item.collocation))}</span>` : ''}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `).join('');

  // Module 1: Collocation / Contrast panels
  const collocNotesHtml = m1.collocationNotes && m1.collocationNotes.length ? `
    <div class="two-col-grid">
      ${m1.collocationNotes.map(panel => `
        <div class="mini-panel">
          <div class="mini-panel-title">${esc(panel.title)}</div>
          <ul class="mini-kv-list">
            ${panel.items.map(([k, v]) => `<li><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></li>`).join('')}
          </ul>
        </div>
      `).join('')}
    </div>
  ` : '';

  // Module 1: Standard Sentences (100% purified + Chinese translation)
  const sentencesHtml = m1.sentences && m1.sentences.length ? `
    <div class="sub-heading">精校标准语境例句与地道中文翻译（可遮英文练回译）</div>
    <div class="sentence-list">
      ${m1.sentences.map(s => `
        <div class="sentence-card ${s.alert ? 'is-alert' : ''}">
          <div class="sentence-num">${esc(s.num)}</div>
          <div>
            <div class="sentence-en">
              ${s.alertTag ? `<span class="sentence-alert-tag">⚠ ${esc(s.alertTag)}</span>` : ''}
              ${s.group ? `<span class="sentence-group-tag">${esc(s.group)}</span>` : ''}
              ${esc(s.text)}
              ${s.tip ? `<span class="rule-tip">（${esc(s.tip)}）</span>` : ''}
            </div>
            ${s.trans ? `<div class="sentence-trans">${esc(s.trans)}</div>` : ''}
            ${s.note ? `<div class="sentence-note">✎ ${richEsc(s.note)}</div>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  ` : '';

  // Module 1: Grammar (Deep Indigo cards + IELTS Dark Alert Focus)
  const grammarHtml = m1.grammar && m1.grammar.length ? `
    <div class="sub-heading">筑基课核心语法铁律与公式</div>
    ${m1.grammar.map(g => `
      <div class="grammar-card ${g.ieltsAlert ? 'is-ielts-focus' : ''}">
        <div class="grammar-card-head">
          <div class="grammar-card-title">${esc(g.title)}</div>
          ${g.ieltsAlert ? `<span class="ielts-alert-pill">🚨 ${esc(g.ieltsAlert)}</span>` : ''}
        </div>
        <div class="grammar-card-body">
          ${g.summary ? `<p class="grammar-summary">${g.summary}</p>` : ''}
          ${g.table ? `
            <table class="editorial-table" style="margin-bottom:4pt;">
              <thead>
                <tr>${g.table.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr>
              </thead>
              <tbody>
                ${g.table.rows.map(r => {
                  const isObj = r && !Array.isArray(r);
                  const cells = isObj ? r.cells : r;
                  const rowCls = isObj && r.alert ? 'is-alert-row' : '';
                  return `<tr class="${rowCls}">${cells.map(c => `<td>${richEsc(c)}</td>`).join('')}</tr>`;
                }).join('')}
              </tbody>
            </table>
          ` : ''}
          ${g.bullets && g.bullets.length ? `
            <ul class="grammar-bullets">
              ${g.bullets.map(b => `<li>${b}</li>`).join('')}
            </ul>
          ` : ''}
          ${g.examWarning ? `<div class="grammar-exam-alert"><strong>⚠ 雅思实战警醒：</strong>${g.examWarning}</div>` : ''}
        </div>
      </div>
    `).join('')}
  ` : '';

  // Module 2: Cambridge Enrichment & Paraphrasing (Deep Forest Green)
  const m2Html = `
    <div class="module-block">
      <div class="module-header m2">
        <span class="module-num">Module 02</span>
        <h3 class="module-title">剑桥词典级核心义项与同义替换拓展</h3>
        <span class="module-en">Cambridge Enrichment &amp; Paraphrasing</span>
      </div>

      <div class="sub-heading forest">雅思核心精准释义与语境定位</div>
      <div class="meaning-fix-grid">
        ${m2.meaningGuides.map(mg => `
          <div class="meaning-fix-card">
            <div class="mf-word">${esc(mg.word)}</div>
            <div class="mf-keep">✓ ${esc(mg.core)}</div>
            <div class="mf-tip">${mg.tip}</div>
          </div>
        `).join('')}
      </div>

      <div class="sub-heading forest">地道高频搭配（High-Frequency Collocations）</div>
      <div class="colloc-grid">
        ${m2.collocations.map(c => `
          <div class="colloc-item">
            <div class="colloc-phrase">${esc(c.phrase)}</div>
            <div class="colloc-meaning">${esc(c.meaning)}</div>
            <div class="colloc-ctx">${esc(c.context)}</div>
          </div>
        `).join('')}
      </div>

      <div class="sub-heading forest">雅思阅读与写作同义替换对（Paraphrasing Pairs）</div>
      <div class="paraphrase-grid">
        ${m2.paraphrases.map(p => `
          <div class="para-pill">
            <div class="para-top">
              <div class="para-pair">
                <span>${esc(p.source)}</span>
                <span class="arrow">↔</span>
                <span class="target">${esc(p.target)}</span>
              </div>
              <span class="para-cat">${esc(p.category)}</span>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Module 3: IELTS 7.0 Upgrade (Deep Burgundy & Deep Plum)
  const renderUpgradeCard = u => `
    <div class="upgrade-card">
      <div class="upgrade-badge">${esc(u.badge)}</div>
      <div class="upgrade-orig"><strong>基础对照句：</strong>${esc(u.original)}</div>
      <div class="upgrade-model">${esc(u.upgraded)}</div>
      <div class="upgrade-trans">${esc(u.translation)}</div>
      <div class="breakdown-wrap">
        ${u.breakdown.map(b => `
          <div class="bd-chip ${b.tone || 'plum'}">
            <span class="bd-role">${esc(b.role)}</span>
            <span class="bd-text">${esc(b.text)}</span>
          </div>
        `).join('')}
      </div>
      <div class="upgrade-tip"><strong>7.0 提分密码：</strong>${u.band7Tip}</div>
    </div>
  `;
  const [firstUpgrade, ...restUpgrades] = m3.upgrades || [];
  const m3Html = `
    <div class="module-block">
      <div class="m3-lead">
        <div class="module-header m3">
          <span class="module-num">Module 03</span>
          <h3 class="module-title">语法实战升级：雅思 7.0+ 示范句拆解</h3>
          <span class="module-en">IELTS 7.0 Upgrade</span>
        </div>
        <p class="sub-note">${m3.intro}</p>
        ${firstUpgrade ? renderUpgradeCard(firstUpgrade) : ''}
      </div>
      ${restUpgrades.map(renderUpgradeCard).join('')}
    </div>
  `;

  // Module 4: Daily Executive Summary (Deep Slate & Deep Terracotta)
  const m4Html = `
    <div class="module-block">
      <div class="module-header m4">
        <span class="module-num">Module 04</span>
        <h3 class="module-title">核心要点 &amp; 避坑指南复盘卡</h3>
        <span class="module-en">Daily Executive Summary</span>
      </div>
      <div class="summary-card">
        <div class="summary-grid">
          <div>
            <div class="summary-col-title">① 今日 3 大核心要点（Key Takeaways）</div>
            <ol class="takeaway-list">
              ${m4.takeaways.map(t => `<li>${t}</li>`).join('')}
            </ol>
          </div>
          <div>
            <div class="summary-col-title pitfall">② 高频易错点与雅思雷区（Common Pitfalls）</div>
            <div class="pitfall-list">
              ${m4.pitfalls.map(p => `
                <div class="pitfall-item ${p.critical ? 'is-critical' : ''}">
                  <strong>${esc(p.title)}${p.critical ? '<span class="critical-pill">🚨 必避红线</span>' : ''}</strong>
                  <span>${p.detail}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="quiz-box">
          <div class="quiz-title">③ 明日速测自检题（3-Question Quick Quiz）</div>
          <ol class="quiz-list">
            ${m4.quiz.map(item => `<li>${esc(item.q)}</li>`).join('')}
          </ol>
          <div class="quiz-answers">
            <strong>参考答案底注：</strong>
            ${m4.quiz.map((item, idx) => `(${idx + 1}) ${esc(item.a)}`).join(' ｜ ')}
          </div>
        </div>
        ${m4.nextPreview ? `<div class="next-preview">➜ ${m4.nextPreview}</div>` : ''}
      </div>
    </div>
  `;

  return `
    <section class="day-chapter" id="day-${esc(day.id)}">
      <header class="day-header">
        <div class="day-date-box">
          <span class="month">${esc(day.monthLabel)}</span>
          <span class="num">${esc(day.dayNum)}</span>
        </div>
        <div>
          <div class="day-meta-top">
            <span class="day-date-full">${esc(day.dateFull)}</span>
            ${day.isLatest ? `<span class="latest-pill">LATEST · 11.${esc(day.dayNum)}</span>` : ''}
          </div>
          <h2 class="day-title">${esc(day.title)}</h2>
          <p class="day-subtitle">${esc(day.subtitle)}</p>
          <div class="day-tags">
            ${day.tags.map(t => `<span class="day-tag">${esc(t)}</span>`).join('')}
          </div>
        </div>
      </header>

      <div class="module-block">
        ${day.ironLaw ? `<div class="iron-law-banner"><span class="il-tag">⚡ 底层铁律</span>${day.ironLaw}</div>` : ''}
        <div class="module-header m1">
          <span class="module-num">Module 01</span>
          <h3 class="module-title">精校核心词库与标准语境例句</h3>
          <span class="module-en">Curated Core Lexis &amp; Standard Context</span>
        </div>
        ${vocabHtml}
        ${collocNotesHtml}
        ${sentencesHtml}
        ${grammarHtml}
      </div>

      ${m2Html}
      ${m3Html}
      ${m4Html}
    </section>
  `;
}

function splitTokens(wordStr = '') {
  return String(wordStr)
    .split('/')
    .map(t => t.replace(/[—–-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase())
    .filter(Boolean);
}

function buildAppendixData(days) {
  const seenTokens = new Set();
  const byDay = new Map();
  for (const d of days) {
    if (!d.isGrammarMap) byDay.set(d.id, []);
  }

  // 1. Seed with all 86 unique items from semanticFamilies, mapped to their origin module
  const ORIGIN_MAP = {
    approach: 'module-00',
    'intense / intensity': '2026-11-16',
    'dominate / dominant': '2026-11-26'
  };
  for (const fam of semanticFamilies) {
    for (const it of fam.items) {
      const targetDay = it.sourceTag === '11.26新词' ? '2026-11-26' : (ORIGIN_MAP[it.word] || '2026-11-22');
      if (byDay.has(targetDay)) byDay.get(targetDay).push(it);
      seenTokens.add(it.word.toLowerCase().trim());
      for (const tok of splitTokens(it.word)) seenTokens.add(tok);
    }
  }

  // 2. Append all remaining 141 deduplicated items across Module 00 – 11.25
  for (const d of days) {
    if (d.isGrammarMap || d.id === '2026-11-26') continue;
    for (const vg of (d.module1.vocabGroups || [])) {
      for (const item of vg.items) {
        const fullLower = item.word.toLowerCase().trim();
        const tokens = splitTokens(item.word);
        if (!tokens.some(t => !seenTokens.has(t))) continue;
        byDay.get(d.id).push(item);
        seenTokens.add(fullLower);
        for (const t of tokens) seenTokens.add(t);
      }
    }
  }

  const sections = [];
  for (const d of days) {
    if (d.isGrammarMap) continue;
    const list = byDay.get(d.id) || [];
    if (list.length > 0) {
      sections.push({ id: d.id, label: d.dateFull, title: d.title, items: list });
    }
  }
  const totalUnique = sections.reduce((s, sec) => s + sec.items.length, 0);
  return { sections, totalUnique };
}

function renderAppendix(appendix) {
  return `
    <section class="day-chapter" id="appendix-vocab">
      <header class="day-header">
        <div class="day-date-box" style="background:var(--plum-bg); border-color:var(--plum-border); border-top-color:var(--plum); color:var(--plum);">
          <span class="month" style="color:var(--plum);">APP</span>
          <span class="num" style="font-size:16pt;">${appendix.totalUnique}</span>
        </div>
        <div>
          <div class="day-meta-top">
            <span class="day-date-full" style="color:var(--plum);">Appendix · 全书核心词库总览</span>
            <span class="latest-pill" style="background:var(--plum);">全量去重 · 100% 音标</span>
          </div>
          <h2 class="day-title">全书核心词库总览（${appendix.totalUnique} 组全量索引）</h2>
          <p class="day-subtitle">Comprehensive Lexis Index · British IPA, Core Meanings, Mnemonics &amp; High-Frequency Collocations</p>
          <div class="day-tags">
            <span class="day-tag">去重汇总 ${appendix.totalUnique} 组</span>
            <span class="day-tag">100% 标准国际音标</span>
            <span class="day-tag">100% 极简记忆法</span>
            <span class="day-tag">按学习模块归档</span>
          </div>
        </div>
      </header>

      <div class="module-block">
        <div class="module-header m5">
          <span class="module-num">Appendix</span>
          <h3 class="module-title">全书核心词库总览（按学习模块归档 · ${appendix.totalUnique} 组）</h3>
          <span class="module-en">Full Lexis &amp; IPA Index</span>
        </div>
        ${appendix.sections.map(sec => `
          <div class="sub-heading" style="color:var(--plum);">${esc(sec.label)}｜${esc(sec.title)}（${sec.items.length} 组）</div>
          <table class="editorial-table">
            <thead>
              <tr>
                <th style="width:22%">核心词汇 / 音标</th>
                <th style="width:11%">词性</th>
                <th style="width:43%">精校中文释义与极简记忆法</th>
                <th style="width:24%">雅思高频搭配</th>
              </tr>
            </thead>
            <tbody>
              ${sec.items.map(item => `
                <tr class="${item.priority ? 'is-priority' : ''}">
                  <td class="word-cell">
                    ${item.priority ? `<span class="word-priority-badge">${esc(item.word)}</span>` : esc(item.word)}
                    <span class="ipa-text">${esc(getIpa(item.word))}</span>
                    ${item.priority ? '<span class="star-pill">★ 优先掌握</span>' : ''}
                  </td>
                  <td class="pos-cell">${esc(item.pos)}</td>
                  <td>
                    <div><span>${esc(item.meaning)}</span>${item.tip ? `<span class="rule-tip">（${esc(item.tip)}）</span>` : ''}</div>
                    ${item.mnemonic ? `<div class="mnemonic-line"><span class="mnemonic-tag">[记忆法]</span>${esc(item.mnemonic)}</div>` : ''}
                  </td>
                  <td class="colloc-cell">
              ${item.collocation ? `<div>${esc(item.collocation)}</div><span class="colloc-trans">${esc(item.collocationTrans || getCollocTrans(item.collocation))}</span>` : ''}
            </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `).join('')}
      </div>
    </section>
  `;
}

async function main() {
  const files = fs.readdirSync(DAYS_DIR)
    .filter(f => f.endsWith('.js') && !f.startsWith('_'))
    .sort();

  const days = [];
  for (const file of files) {
    const mod = await import(pathToFileURL(path.join(DAYS_DIR, file)).href);
    days.push(mod.default);
  }

  let totalVocab = 0;
  let totalPriority = 0;
  let totalUpgrades = 0;
  for (const d of days) {
    if (d.isGrammarMap) continue;
    for (const vg of (d.module1.vocabGroups || [])) {
      totalVocab += vg.items.length;
      totalPriority += vg.items.filter(i => i.priority).length;
    }
    totalUpgrades += (d.module3.upgrades || []).length;
  }
  const appendix = buildAppendixData(days);

  const css = fs.readFileSync(STYLES_PATH, 'utf-8');

  const coverHtml = `
    <section class="cover-page">
      <div>
        <div class="cover-top-bar">
          <span>IELTS BAND 6.5–7.0 ACADEMIC SPRINT MONOGRAPH</span>
          <span>2026 NOV – DEC</span>
        </div>

        <div class="cover-hero">
          <div class="cover-eyebrow">IELTS 6.5–7.0 · 个人冲刺复习手册</div>
          <h1 class="cover-title">雅思 <span class="accent">7分</span> 冲刺复习手册</h1>
          <p class="cover-subtitle">Core Academic Lexis, Plain-English Grammar Skeletons, Cambridge Paraphrasing &amp; Band 7.0 Upgrades</p>
          <p class="cover-desc">
            专注高频学术词汇、核心语法骨架与 7.0+ 实战句式替换，每日闭环复盘，直击雅思总分 6.5–7.0 目标。
          </p>
        </div>

        <div class="cover-kpi-grid">
          <div class="kpi-card">
            <div class="kpi-val">${days.length}</div>
            <div class="kpi-label">已归档学习模块（含语法地图）</div>
          </div>
          <div class="kpi-card forest">
            <div class="kpi-val">${appendix.totalUnique}</div>
            <div class="kpi-label">去重核心词组（100% 标音标）</div>
          </div>
          <div class="kpi-card indigo">
            <div class="kpi-val">${totalPriority}</div>
            <div class="kpi-label">★ 优先掌握高频必背词</div>
          </div>
          <div class="kpi-card burgundy">
            <div class="kpi-val">${totalUpgrades}</div>
            <div class="kpi-label">雅思 7.0+ 写作口语示范句</div>
          </div>
        </div>

        <div class="cover-legend">
          <div class="legend-item">
            <span class="legend-swatch indigo"></span>
            <div><strong>Module 01 · 核心词库与语法铁律</strong>：规范词表、标准例句与大白话语法公式，重点词加深高亮。</div>
          </div>
          <div class="legend-item">
            <span class="legend-swatch forest"></span>
            <div><strong>Module 02 · 剑桥核心义与同义替换</strong>：精准锁定雅思听读核心义、地道搭配与同义替换对。</div>
          </div>
          <div class="legend-item">
            <span class="legend-swatch burgundy"></span>
            <div><strong>Module 03 · 雅思 7.0+ 示范句拆解</strong>：基础句升级为 7.0+ 复合示范句，直观拆解主干与修饰。</div>
          </div>
          <div class="legend-item">
            <span class="legend-swatch slate"></span>
            <div><strong>Module 04 · 核心要点与避坑复盘卡</strong>：每日 3 大核心结论 + 3 项雅思雷区预警 + 3 题速测自检。</div>
          </div>
        </div>
        <div class="cover-alert-legend">
          <span><strong>🚨 雅思备考深色标记警醒图例：</strong></span>
          <span><mark class="ielts-alert">深酒红底</mark> = 失分红线 / 绝对禁区</span>
          <span><mark class="ielts-core">深藏蓝底</mark> = 7.0+ 核心必考公式</span>
          <span><mark class="ielts-trap">深琥珀底</mark> = 易混辨析 / 防坑陷阱</span>
        </div>
      </div>

      <div class="toc-section">
        <div class="toc-heading">
          <h2>学习章节导航目录</h2>
          <span>Click any chapter to jump · 按学习脉络归档</span>
        </div>
        <div class="toc-list">
          ${days.map(d => `
            <a class="toc-row ${d.isLatest ? 'latest' : ''} ${d.isGrammarMap ? 'map-row' : ''}" href="#day-${esc(d.id)}">
              <div class="toc-day">
                <small>${esc(d.tocSmallLabel || 'NOV')}</small>
                ${esc(d.dayNum)}
              </div>
              <div>
                <div class="toc-main-title">${esc(d.title)}</div>
                <div class="toc-main-sub">${esc(d.tags.join(' · '))}</div>
              </div>
              <div class="toc-badge">${d.isLatest ? `最新更新 · ${esc(d.id.slice(5).replace('-', '.'))}` : esc(d.tocBadge || d.dateFull)}</div>
            </a>
          `).join('')}
          <a class="toc-row app-row" href="#appendix-vocab">
            <div class="toc-day">
              <small>APP</small>
              ${appendix.totalUnique}
            </div>
            <div>
              <div class="toc-main-title">Appendix · 全书核心词库总览（${appendix.totalUnique} 组全量索引）</div>
              <div class="toc-main-sub">Module 00 至最新章节去重全覆盖 · 英文 + 国际音标 + 词性 + 释义 + [记忆法] + 搭配</div>
            </div>
            <div class="toc-badge">全量附录</div>
          </a>
        </div>
      </div>

      <div class="cover-footer">
        <span>《雅思 7 分冲刺复习手册》· 个人冲刺精校版</span>
        <span>Target Score: IELTS Band 6.5–7.0 · 2026 Nov–Dec</span>
      </div>
    </section>
  `;

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>雅思7分冲刺复习手册 · 净化高对比版</title>
  <style>${css}</style>
</head>
<body>
  <main class="handbook-shell">
    ${coverHtml}
    ${days.map(renderDay).join('\n')}
    ${renderAppendix(appendix)}
  </main>
</body>
</html>`;

  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(HTML_OUT, html, 'utf-8');
  console.log(`✔ HTML built: ${HTML_OUT} (${days.length} chapters, ${totalVocab} vocab items, ${totalPriority} priority stars)`);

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

  console.log(`✔ PDF exported: ${PDF_OUT}`);
  const PDF_NEW_COPY = path.resolve(ROOT, '..', '雅思7分冲刺复习手册_2026年11月_净化高对比版.pdf');
  try {
    fs.copyFileSync(PDF_OUT, PDF_TOP_COPY);
    console.log(`✔ PDF copied to workspace root: ${PDF_TOP_COPY}`);
  } catch (e) {
    if (e.code === 'EBUSY' || e.code === 'EPERM') {
      fs.copyFileSync(PDF_OUT, PDF_NEW_COPY);
      console.log(`⚠ Root PDF is currently open in a viewer; saved new edition to: ${PDF_NEW_COPY}`);
    } else {
      throw e;
    }
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
