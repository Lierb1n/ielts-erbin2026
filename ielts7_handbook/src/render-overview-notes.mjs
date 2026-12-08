import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { overviewMeta, overviewChapters } from '../data/course-overview-notes.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DIST_DIR = path.join(ROOT, 'dist');
const HTML_OUT = path.join(DIST_DIR, 'course-overview-notes.html');
const PDF_FILENAME = '雅思开课前听说读写总览笔记.pdf';
const PDF_OUT = path.join(DIST_DIR, PDF_FILENAME);
const PDF_TOP_COPY = path.resolve(ROOT, '..', PDF_FILENAME);
const PDF_FALLBACK_COPY = path.resolve(ROOT, '..', '雅思开课前听说读写总览笔记_新版.pdf');

function esc(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const ACCENTS = {
  indigo: { main: '#1d4ed8', bg: '#eff6ff', border: '#93c5fd', badge: '#dbeafe' },
  forest: { main: '#047857', bg: '#ecfdf5', border: '#6ee7b7', badge: '#d1fae5' },
  burgundy: { main: '#be123c', bg: '#fff1f2', border: '#fda4af', badge: '#ffe4e6' },
  plum: { main: '#6d28d9', bg: '#f5f3ff', border: '#c4b5fd', badge: '#ede9fe' },
  amber: { main: '#b45309', bg: '#fffbeb', border: '#fcd34d', badge: '#fef3c7' }
};

function getAccent(name) {
  return ACCENTS[name] || ACCENTS.indigo;
}

function renderSectionHeader(sec) {
  const a = getAccent(sec.accent);
  return `
    <div class="sec-header" style="border-left: 3.5pt solid ${a.main}; background: ${a.bg};">
      <div class="sec-header-left">
        <span class="sec-num" style="background: ${a.main}; color: #ffffff;">${esc(sec.num)}</span>
        <h3 class="sec-title" style="color: ${a.main};">${esc(sec.title)}</h3>
      </div>
      ${sec.enTitle ? `<span class="sec-en">${esc(sec.enTitle)}</span>` : ''}
    </div>
  `;
}

function renderTableSection(sec) {
  return `
    <section class="note-section">
      ${renderSectionHeader(sec)}
      <table class="editorial-table">
        <thead>
          <tr>
            ${sec.columns.map(c => `<th style="width:${esc(c.width || 'auto')}">${esc(c.header)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${sec.rows.map(row => `
            <tr>
              ${sec.columns.map((c, idx) => `
                <td class="${idx === 0 ? 'col-lead' : ''}">${esc(row[c.key] || '')}</td>
              `).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </section>
  `;
}

function renderCriteriaGridSection(sec) {
  return `
    <section class="note-section">
      ${renderSectionHeader(sec)}
      <div class="criteria-grid">
        ${sec.cards.map(card => {
          const a = getAccent(card.accent);
          return `
            <article class="criteria-card" style="border-color: ${a.border};">
              <div class="criteria-head" style="background: ${a.bg}; border-bottom: 1pt solid ${a.border};">
                <span class="criteria-code" style="background: ${a.main}; color: #ffffff;">${esc(card.code)}</span>
                <span class="criteria-name" style="color: ${a.main};">${esc(card.name)}</span>
              </div>
              <div class="criteria-body">
                <div class="criteria-row">
                  <span class="tag-trap">5 分痛点 / 误区</span>
                  <p>${esc(card.band5Trap)}</p>
                </div>
                <div class="criteria-row">
                  <span class="tag-key" style="background: ${a.badge}; color: ${a.main};">6 → 7 核心抓手</span>
                  <p>${esc(card.band6to7Key)}</p>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function renderFaqPitfallsSection(sec) {
  return `
    <section class="note-section">
      ${renderSectionHeader(sec)}
      <div class="two-col-split">
        <div class="panel-col">
          <div class="panel-subhead" style="color: #1d4ed8; border-color: #93c5fd; background: #eff6ff;">首考高频 3 问（FAQ）</div>
          ${sec.faqs.map(f => `
            <div class="faq-item">
              <div class="faq-q">${esc(f.q)}</div>
              <div class="faq-a">${esc(f.a)}</div>
            </div>
          `).join('')}
        </div>
        <div class="panel-col">
          <div class="panel-subhead" style="color: #be123c; border-color: #fda4af; background: #fff1f2;">3 大考场高频避坑</div>
          ${sec.pitfalls.map(p => `
            <div class="pitfall-item">
              <div class="pitfall-title">${esc(p.title)}</div>
              <div class="pitfall-detail">${esc(p.detail)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderParaphraseAndLexisSection(sec) {
  return `
    <section class="note-section">
      ${renderSectionHeader(sec)}
      <div class="para-box">
        <div class="sub-label">5 种高分同义转述（Paraphrase）实用路径</div>
        <div class="para-grid">
          ${sec.paraphraseTips.map(t => `
            <div class="para-card">
              <div class="para-method">${esc(t.method)}</div>
              <div class="para-ex">${esc(t.example)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="lexis-groups">
        ${sec.lexisGroups.map(g => `
          <div class="lexis-group">
            <div class="lexis-group-title">${esc(g.groupTitle)}</div>
            <table class="lexis-table">
              <tbody>
                ${g.items.map(item => `
                  <tr>
                    <td class="lexis-en">${esc(item.en)}</td>
                    <td class="lexis-zh">${esc(item.zh)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

function renderSamplesSection(sec) {
  return `
    <section class="note-section">
      ${renderSectionHeader(sec)}
      <div class="samples-stack">
        ${sec.samples.map(s => `
          <article class="sample-card">
            <div class="sample-top">
              <span class="sample-part">${esc(s.part)}</span>
              <span class="sample-q">${esc(s.question)}</span>
            </div>
            <div class="sample-en">${esc(s.highlightExpr)}</div>
            <div class="sample-takeaway"><strong>提分拆解：</strong>${esc(s.takeaway)}</div>
          </article>
        `).join('')}
      </div>
    </section>
  `;
}

function renderRoadmapSection(sec) {
  return `
    <section class="note-section">
      ${renderSectionHeader(sec)}
      <div class="roadmap-list">
        ${sec.steps.map(st => `
          <div class="roadmap-item">
            <div class="roadmap-badge">${esc(st.step)}</div>
            <div class="roadmap-content">
              <div class="roadmap-title">${esc(st.title)}</div>
              <div class="roadmap-detail">${esc(st.detail)}</div>
            </div>
          </div>
        `).join('')}
      </div>
      ${sec.bridgeTip ? `
        <div class="bridge-box">
          <span class="bridge-tag">直播衔接</span>
          <span>${esc(sec.bridgeTip)}</span>
        </div>
      ` : ''}
    </section>
  `;
}

function renderSection(sec) {
  switch (sec.type) {
    case 'table':
      return renderTableSection(sec);
    case 'criteriaGrid':
      return renderCriteriaGridSection(sec);
    case 'faqPitfalls':
      return renderFaqPitfallsSection(sec);
    case 'paraphraseAndLexis':
      return renderParaphraseAndLexisSection(sec);
    case 'samples':
      return renderSamplesSection(sec);
    case 'roadmap':
      return renderRoadmapSection(sec);
    default:
      return '';
  }
}

function renderMasthead(meta) {
  return `
    <header class="masthead">
      <div class="masthead-top">
        <div>
          <div class="masthead-kicker">IELTS PRE-COURSE OVERVIEW NOTES · 2026 DEC</div>
          <h1 class="masthead-title">${esc(meta.title)}</h1>
          <p class="masthead-sub">${esc(meta.subtitle)}</p>
        </div>
        <div class="masthead-pills">
          <span class="target-pill">${esc(meta.targetBadge)}</span>
          <span class="date-pill">更新：${esc(meta.updatedDate)}</span>
        </div>
      </div>

      <div class="status-strip">
        <span class="strip-label">概述收录进度</span>
        <div class="status-pills">
          ${meta.lessonStatus.map(item => `
            <span class="status-chip ${item.status === 'done' ? 'is-done' : 'is-pending'}">
              ${item.status === 'done' ? '✓' : '○'} ${esc(item.label)} · ${esc(item.note)}
            </span>
          `).join('')}
        </div>
      </div>

      <div class="schedule-strip">
        <span class="strip-label">第 1 周直播衔接</span>
        <div class="schedule-items">
          ${meta.week1Schedule.map(w => `
            <span class="schedule-item"><strong>${esc(w.day)}</strong> ${esc(w.topic)}</span>
          `).join('')}
        </div>
      </div>
    </header>
  `;
}

function renderChapter(ch, idx) {
  return `
    <article class="chapter ${idx > 0 ? 'chapter-break' : ''}" id="ch-${esc(ch.id)}">
      <div class="chapter-banner">
        <div class="chapter-num-box">${esc(ch.num)}</div>
        <div class="chapter-head-info">
          <div class="chapter-badge">${esc(ch.badge)}</div>
          <h2 class="chapter-title">${esc(ch.title)}</h2>
          <p class="chapter-sub">${esc(ch.subtitle)}</p>
        </div>
      </div>

      <div class="takeaway-banner">
        <span class="takeaway-tag">核心结论</span>
        <span>${esc(ch.coreTakeaway)}</span>
      </div>

      ${ch.sections.map(renderSection).join('\n')}
    </article>
  `;
}

const CSS = `
  :root {
    --ink: #1f2937;
    --ink-2: #374151;
    --ink-muted: #475569;
    --paper: #ffffff;
    --surface: #f8fafc;
    --rule: #cbd5e1;
    --indigo: #1d4ed8;
    --indigo-bg: #eff6ff;
    --indigo-border: #93c5fd;
    --forest: #047857;
    --forest-bg: #ecfdf5;
    --forest-border: #6ee7b7;
    --burgundy: #be123c;
    --burgundy-bg: #fff1f2;
    --burgundy-border: #fda4af;
    --plum: #6d28d9;
    --amber: #b45309;
    --amber-bg: #fffbeb;
    --amber-border: #fcd34d;
    --font-serif: "Georgia", "Noto Serif SC", "SimSun", serif;
    --font-sans: "Segoe UI", "Noto Sans SC", "Microsoft YaHei UI", sans-serif;
  }

  *, *::before, *::after { box-sizing: border-box; }

  @page {
    size: A4 portrait;
    margin: 13mm 12mm 14mm 12mm;
    @top-left {
      content: "雅思 6.5–7.0 首考开课前总览笔记";
      font-family: "Segoe UI", "Noto Sans SC", "Microsoft YaHei UI", sans-serif;
      font-size: 7.4pt;
      font-weight: 700;
      color: #1d4ed8;
      border-bottom: 0.7pt solid #cbd5e1;
      padding-bottom: 3.5pt;
      margin-bottom: 5pt;
    }
    @top-right {
      content: "听说读写概述精校版";
      font-family: "Segoe UI", "Noto Sans SC", "Microsoft YaHei UI", sans-serif;
      font-size: 7.2pt;
      font-weight: 600;
      color: #475569;
      border-bottom: 0.7pt solid #cbd5e1;
      padding-bottom: 3.5pt;
      margin-bottom: 5pt;
    }
    @bottom-left {
      content: "羊驼雅思 7 分直播畅学班 · 首考实战总结";
      font-family: "Segoe UI", "Noto Sans SC", "Microsoft YaHei UI", sans-serif;
      font-size: 7pt;
      color: #64748b;
      border-top: 0.7pt solid #cbd5e1;
      padding-top: 3.5pt;
    }
    @bottom-right {
      content: "Page " counter(page) " / " counter(pages);
      font-family: "Georgia", serif;
      font-size: 7.5pt;
      font-weight: 700;
      color: #1d4ed8;
      border-top: 0.7pt solid #cbd5e1;
      padding-top: 3.5pt;
    }
  }

  @page :first {
    margin-top: 11mm;
    @top-left { content: none; border: none; }
    @top-right { content: none; border: none; }
  }

  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: 8.8pt;
    line-height: 1.48;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .shell {
    width: 100%;
    max-width: 186mm;
    margin: 0 auto;
  }

  /* Compact Magazine Masthead */
  .masthead {
    border: 1.2pt solid var(--indigo-border);
    border-top: 4pt solid var(--indigo);
    border-radius: 6pt;
    padding: 9pt 11pt;
    margin-bottom: 10pt;
    background: #ffffff;
    break-inside: avoid;
  }
  .masthead-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10pt;
  }
  .masthead-kicker {
    font-size: 7pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--indigo);
    margin-bottom: 2pt;
  }
  .masthead-title {
    margin: 0;
    font-size: 15.5pt;
    line-height: 1.2;
    color: var(--ink);
    font-weight: 800;
  }
  .masthead-sub {
    margin: 2.5pt 0 0 0;
    font-size: 8.3pt;
    color: var(--ink-muted);
  }
  .masthead-pills {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 3.5pt;
    flex-shrink: 0;
  }
  .target-pill {
    background: var(--indigo);
    color: #ffffff;
    font-size: 8pt;
    font-weight: 700;
    padding: 2.5pt 8pt;
    border-radius: 999px;
  }
  .date-pill {
    background: var(--surface);
    border: 0.8pt solid var(--rule);
    color: var(--ink-muted);
    font-size: 7.4pt;
    padding: 1.5pt 7pt;
    border-radius: 999px;
  }

  .status-strip, .schedule-strip {
    display: flex;
    align-items: center;
    gap: 7pt;
    margin-top: 6.5pt;
    padding-top: 6pt;
    border-top: 0.7pt dashed var(--rule);
    flex-wrap: wrap;
  }
  .strip-label {
    font-size: 7.4pt;
    font-weight: 700;
    color: var(--ink-2);
    background: var(--surface);
    border: 0.7pt solid var(--rule);
    padding: 1.5pt 5.5pt;
    border-radius: 4pt;
    flex-shrink: 0;
  }
  .status-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 4pt;
  }
  .status-chip {
    font-size: 7.4pt;
    padding: 1.5pt 6pt;
    border-radius: 4pt;
    font-weight: 600;
  }
  .status-chip.is-done {
    background: var(--forest-bg);
    color: var(--forest);
    border: 0.8pt solid var(--forest-border);
  }
  .status-chip.is-pending {
    background: var(--surface);
    color: #64748b;
    border: 0.8pt solid var(--rule);
  }
  .schedule-items {
    display: flex;
    flex-wrap: wrap;
    gap: 4pt 10pt;
    font-size: 7.6pt;
    color: var(--ink-2);
  }
  .schedule-item strong {
    color: var(--indigo);
  }

  /* Chapter Header */
  .chapter-break {
    break-before: page;
  }
  .chapter-banner {
    display: flex;
    align-items: center;
    gap: 9pt;
    padding-bottom: 6pt;
    border-bottom: 1.4pt solid var(--indigo);
    margin-bottom: 7pt;
    break-after: avoid;
  }
  .chapter-num-box {
    width: 32pt;
    height: 32pt;
    border-radius: 6pt;
    background: var(--indigo-bg);
    border: 1.2pt solid var(--indigo);
    color: var(--indigo);
    font-family: var(--font-serif);
    font-size: 14pt;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .chapter-badge {
    font-size: 7.3pt;
    font-weight: 700;
    color: var(--indigo);
    letter-spacing: 0.04em;
  }
  .chapter-title {
    margin: 1pt 0 1.5pt 0;
    font-size: 12.2pt;
    font-weight: 800;
    color: var(--ink);
    line-height: 1.25;
  }
  .chapter-sub {
    margin: 0;
    font-size: 8pt;
    color: var(--ink-muted);
  }

  .takeaway-banner {
    background: var(--amber-bg);
    border: 0.9pt solid var(--amber-border);
    border-left: 3.5pt solid var(--amber);
    border-radius: 4pt;
    padding: 5.5pt 8.5pt;
    margin-bottom: 9pt;
    font-size: 8.4pt;
    color: var(--ink-2);
    break-inside: avoid;
  }
  .takeaway-tag {
    display: inline-block;
    background: var(--amber);
    color: #ffffff;
    font-size: 7.2pt;
    font-weight: 700;
    padding: 1pt 5pt;
    border-radius: 3pt;
    margin-right: 5pt;
    vertical-align: 0.5pt;
  }

  /* Sections */
  .note-section {
    margin-bottom: 9.5pt;
  }
  .sec-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4pt 8pt;
    border-radius: 4pt;
    margin-bottom: 6pt;
    break-after: avoid;
  }
  .sec-header-left {
    display: flex;
    align-items: center;
    gap: 6pt;
  }
  .sec-num {
    font-size: 7pt;
    font-weight: 700;
    padding: 1.5pt 5pt;
    border-radius: 3pt;
  }
  .sec-title {
    margin: 0;
    font-size: 9.8pt;
    font-weight: 800;
  }
  .sec-en {
    font-size: 7.3pt;
    font-weight: 600;
    color: var(--ink-muted);
  }

  /* Table */
  .editorial-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 8.2pt;
    break-inside: avoid;
  }
  .editorial-table th {
    background: var(--indigo-bg);
    color: var(--indigo);
    font-weight: 700;
    text-align: left;
    padding: 4.5pt 6pt;
    border: 0.7pt solid var(--indigo-border);
  }
  .editorial-table td {
    padding: 4.5pt 6pt;
    border: 0.7pt solid var(--rule);
    vertical-align: top;
    color: var(--ink-2);
  }
  .editorial-table tr:nth-child(even) td {
    background: #f8fafc;
  }
  .editorial-table td.col-lead {
    font-weight: 700;
    color: var(--indigo);
  }

  /* 2x2 Criteria Grid */
  .criteria-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6.5pt;
  }
  .criteria-card {
    border: 0.9pt solid var(--rule);
    border-radius: 5pt;
    overflow: hidden;
    background: #ffffff;
    break-inside: avoid;
  }
  .criteria-head {
    display: flex;
    align-items: center;
    gap: 5pt;
    padding: 4pt 7pt;
  }
  .criteria-code {
    font-size: 7.2pt;
    font-weight: 800;
    padding: 1.5pt 5pt;
    border-radius: 3pt;
    flex-shrink: 0;
  }
  .criteria-name {
    font-size: 8.3pt;
    font-weight: 800;
  }
  .criteria-body {
    padding: 5.5pt 7pt;
    display: flex;
    flex-direction: column;
    gap: 4.5pt;
  }
  .criteria-row p {
    margin: 2pt 0 0 0;
    font-size: 8pt;
    color: var(--ink-2);
  }
  .tag-trap {
    display: inline-block;
    background: var(--burgundy-bg);
    color: var(--burgundy);
    border: 0.6pt solid var(--burgundy-border);
    font-size: 7pt;
    font-weight: 700;
    padding: 0.8pt 4.5pt;
    border-radius: 3pt;
  }
  .tag-key {
    display: inline-block;
    font-size: 7pt;
    font-weight: 700;
    padding: 0.8pt 4.5pt;
    border-radius: 3pt;
  }

  /* FAQ + Pitfalls */
  .two-col-split {
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: 7pt;
    align-items: start;
  }
  .panel-col {
    border: 0.8pt solid var(--rule);
    border-radius: 5pt;
    padding: 6pt 7pt;
    background: #ffffff;
    break-inside: avoid;
  }
  .panel-subhead {
    font-size: 8.2pt;
    font-weight: 800;
    padding: 2.5pt 6pt;
    border-radius: 3.5pt;
    border: 0.7pt solid;
    margin-bottom: 5pt;
  }
  .faq-item {
    margin-bottom: 5pt;
    padding-bottom: 4.5pt;
    border-bottom: 0.6pt dashed var(--rule);
  }
  .faq-item:last-child { margin-bottom: 0; padding-bottom: 0; border-bottom: none; }
  .faq-q {
    font-size: 8.1pt;
    font-weight: 700;
    color: var(--indigo);
    margin-bottom: 1.5pt;
  }
  .faq-a {
    font-size: 7.9pt;
    color: var(--ink-2);
  }
  .pitfall-item {
    background: #fff8f8;
    border: 0.7pt solid var(--burgundy-border);
    border-radius: 4pt;
    padding: 4.5pt 6pt;
    margin-bottom: 5pt;
  }
  .pitfall-item:last-child { margin-bottom: 0; }
  .pitfall-title {
    font-size: 8pt;
    font-weight: 800;
    color: var(--burgundy);
    margin-bottom: 1.5pt;
  }
  .pitfall-detail {
    font-size: 7.8pt;
    color: var(--ink-2);
  }

  /* Paraphrase + Lexis */
  .para-box {
    border: 0.8pt solid var(--forest-border);
    background: var(--forest-bg);
    border-radius: 5pt;
    padding: 6pt 7.5pt;
    margin-bottom: 6.5pt;
    break-inside: avoid;
  }
  .sub-label {
    font-size: 8.2pt;
    font-weight: 800;
    color: var(--forest);
    margin-bottom: 4.5pt;
  }
  .para-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 4.5pt;
  }
  .para-card {
    background: #ffffff;
    border: 0.7pt solid var(--forest-border);
    border-radius: 4pt;
    padding: 4pt 6pt;
  }
  .para-method {
    font-size: 7.8pt;
    font-weight: 800;
    color: var(--forest);
  }
  .para-ex {
    font-size: 7.7pt;
    color: var(--ink-2);
    margin-top: 1pt;
    font-family: var(--font-sans);
  }

  .lexis-groups {
    display: flex;
    flex-direction: column;
    gap: 5.5pt;
  }
  .lexis-group {
    border: 0.8pt solid var(--rule);
    border-radius: 5pt;
    overflow: hidden;
    break-inside: avoid;
  }
  .lexis-group-title {
    background: var(--indigo-bg);
    color: var(--indigo);
    font-size: 8pt;
    font-weight: 800;
    padding: 3.5pt 7pt;
    border-bottom: 0.7pt solid var(--indigo-border);
  }
  .lexis-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 8pt;
  }
  .lexis-table td {
    padding: 3.2pt 7pt;
    border-bottom: 0.5pt solid #e2e8f0;
    vertical-align: top;
  }
  .lexis-table tr:last-child td { border-bottom: none; }
  .lexis-en {
    width: 52%;
    font-family: var(--font-serif);
    font-weight: 700;
    color: var(--ink);
  }
  .lexis-zh {
    width: 48%;
    color: var(--ink-2);
  }

  /* Model Samples */
  .samples-stack {
    display: flex;
    flex-direction: column;
    gap: 6pt;
  }
  .sample-card {
    border: 0.8pt solid var(--forest-border);
    border-left: 3pt solid var(--forest);
    border-radius: 5pt;
    padding: 5.5pt 8pt;
    background: #ffffff;
    break-inside: avoid;
  }
  .sample-top {
    display: flex;
    align-items: baseline;
    gap: 6pt;
    margin-bottom: 3.5pt;
  }
  .sample-part {
    background: var(--forest);
    color: #ffffff;
    font-size: 7.2pt;
    font-weight: 700;
    padding: 1pt 5.5pt;
    border-radius: 3pt;
    flex-shrink: 0;
  }
  .sample-q {
    font-size: 8.1pt;
    font-weight: 700;
    color: var(--ink);
  }
  .sample-en {
    background: var(--forest-bg);
    border: 0.6pt solid var(--forest-border);
    border-radius: 4pt;
    padding: 4.5pt 7pt;
    font-family: var(--font-serif);
    font-size: 8.2pt;
    color: var(--ink);
    line-height: 1.48;
    margin-bottom: 3.5pt;
  }
  .sample-takeaway {
    font-size: 7.9pt;
    color: var(--ink-2);
  }

  /* Roadmap */
  .roadmap-list {
    display: flex;
    flex-direction: column;
    gap: 4.5pt;
    margin-bottom: 6pt;
  }
  .roadmap-item {
    display: flex;
    align-items: flex-start;
    gap: 7pt;
    border: 0.8pt solid var(--rule);
    border-radius: 4.5pt;
    padding: 4.5pt 7pt;
    background: #ffffff;
    break-inside: avoid;
  }
  .roadmap-badge {
    background: var(--amber-bg);
    color: var(--amber);
    border: 0.8pt solid var(--amber-border);
    font-size: 7.2pt;
    font-weight: 800;
    padding: 1.5pt 5.5pt;
    border-radius: 3pt;
    flex-shrink: 0;
    margin-top: 0.5pt;
  }
  .roadmap-title {
    font-size: 8.3pt;
    font-weight: 800;
    color: var(--ink);
  }
  .roadmap-detail {
    font-size: 7.9pt;
    color: var(--ink-2);
    margin-top: 1pt;
  }
  .bridge-box {
    background: var(--indigo-bg);
    border: 0.8pt solid var(--indigo-border);
    border-radius: 4.5pt;
    padding: 5.5pt 8pt;
    font-size: 8pt;
    color: var(--ink-2);
    break-inside: avoid;
  }
  .bridge-tag {
    display: inline-block;
    background: var(--indigo);
    color: #ffffff;
    font-size: 7pt;
    font-weight: 700;
    padding: 1pt 5pt;
    border-radius: 3pt;
    margin-right: 5pt;
  }
`;

function main() {
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${esc(overviewMeta.title)}</title>
  <style>${CSS}</style>
</head>
<body>
  <main class="shell">
    ${renderMasthead(overviewMeta)}
    ${overviewChapters.map((ch, idx) => renderChapter(ch, idx)).join('\n')}
  </main>
</body>
</html>`;

  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(HTML_OUT, html, 'utf-8');
  console.log(`✔ Overview HTML built: ${HTML_OUT} (${overviewChapters.length} chapter(s))`);

  const edgePaths = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  ];
  const browser = edgePaths.find(p => fs.existsSync(p));
  if (!browser) {
    console.error('✖ Edge/Chrome not found; cannot export PDF.');
    process.exit(1);
  }

  const fileUrl = pathToFileURL(HTML_OUT).href;
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--run-all-compositor-stages-before-draw',
    '--print-to-pdf-no-header',
    `--print-to-pdf=${PDF_OUT}`,
    fileUrl
  ], { stdio: 'inherit' });

  console.log(`✔ Overview PDF exported: ${PDF_OUT}`);

  try {
    fs.copyFileSync(PDF_OUT, PDF_TOP_COPY);
    console.log(`✔ PDF copied to workspace root: ${PDF_TOP_COPY}`);
  } catch (e) {
    if (e.code === 'EBUSY' || e.code === 'EPERM') {
      fs.copyFileSync(PDF_OUT, PDF_FALLBACK_COPY);
      console.log(`⚠ Root PDF is locked in a viewer; saved new edition to: ${PDF_FALLBACK_COPY}`);
    } else {
      throw e;
    }
  }
}

main();
