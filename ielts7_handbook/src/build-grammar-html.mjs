import fs from 'node:fs';
import path from 'node:path';
import { GRAMMAR_TOPICS } from '../data/grammar-system.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE_ROOT = path.resolve(ROOT, '..');
const DIST_OUT = path.join(ROOT, 'dist', '01_雅思语法体系手册.html');
const ROOT_OUT = path.join(WORKSPACE_ROOT, '01_雅思语法体系手册.html');

function esc(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function renderClozeSentence(str = '') {
  return esc(str).replace(/\{\{([\s\S]*?)\}\}/g, '<span class="cloze-blank" tabindex="0" role="button" title="自测模式下点击揭晓">$1</span>');
}

const totalTopics = GRAMMAR_TOPICS.length;
const totalCards = GRAMMAR_TOPICS.reduce((s, t) => s + t.cards.length, 0);
const totalExamples = GRAMMAR_TOPICS.reduce((s, t) => s + t.cards.reduce((cs, c) => cs + c.examples.length, 0) + (t.outputCard?.items?.length || 0), 0);

const isNewTopic = id => id === 'topic-10-cleft' || id === 'topic-11-common-errors';

const navChipsHtml = GRAMMAR_TOPICS.map(t => `
  <a class="nav-chip tone-${t.tone}${isNewTopic(t.id) ? ' is-new' : ''}" href="#${t.id}">
    <span class="nav-num">${t.num}</span>
    <span class="nav-label">${esc(t.title)}</span>
    ${isNewTopic(t.id) ? '<span class="new-pill">NEW</span>' : ''}
  </a>
`).join('');

const drawerLinksHtml = GRAMMAR_TOPICS.map(t => `
  <a class="drawer-link${isNewTopic(t.id) ? ' is-new' : ''}" href="#${t.id}">
    <span class="drawer-num">${t.num}</span>
    <span class="drawer-title">${esc(t.title)}</span>
    <span class="drawer-badge">${esc(t.badge)}</span>
  </a>
`).join('');

const topicsHtml = GRAMMAR_TOPICS.map(t => {
  const out = t.outputCard;
  const outputHtml = out ? `
    <article class="output-card" data-searchable="${esc((t.title + ' ' + out.title + ' ' + out.items.map(i => i.task + ' ' + i.formula + ' ' + i.en).join(' ')).replace(/\{\{|\}\}/g, ''))}">
      <div class="output-head">
        <h3>${esc(out.title)}</h3>
        <span class="output-pill">Band 7.5+ 直接套用</span>
      </div>
      <div class="output-grid">
        ${out.items.map(it => `
          <div class="output-item">
            <div class="output-task">${esc(it.task)}</div>
            <div class="output-formula"><code>${esc(it.formula)}</code></div>
            <div class="output-en">${renderClozeSentence(it.en)}</div>
            <div class="output-zh">${esc(it.zh)}</div>
          </div>
        `).join('')}
      </div>
    </article>
  ` : '';

  return `
  <section class="topic-section tone-${t.tone}" id="${t.id}">
    <header class="topic-header">
      <div class="topic-badge-col">
        <span class="topic-num">TOPIC ${t.num}</span>
        <span class="topic-tag">${esc(t.badge)}</span>
      </div>
      <div class="topic-head-main">
        <div class="topic-title-row">
          <h2>${esc(t.title)}</h2>
          <span class="topic-en">${esc(t.enTitle)}</span>
        </div>
        <p class="topic-summary">${esc(t.summary)}</p>
      </div>
    </header>

    <div class="cards-stack">
      ${t.cards.map((c, idx) => `
        <article class="grammar-card" data-searchable="${esc((t.title + ' ' + c.title + ' ' + c.tag + ' ' + c.essence + ' ' + c.triggers + ' ' + c.pitfall).replace(/<[^>]+>/g, ''))}">
          <div class="card-head">
            <div class="card-title-wrap">
              <span class="card-index">${t.num}.${idx + 1}</span>
              <h3>${esc(c.title)}</h3>
            </div>
            <span class="card-pill">${esc(c.tag)}</span>
          </div>

          <div class="four-step-grid">
            <div class="step-block step-essence">
              <div class="step-label"><span class="step-num">①</span> 通俗人话本质</div>
              <div class="step-body">${c.essence}</div>
            </div>

            <div class="step-block step-triggers">
              <div class="step-label"><span class="step-num">②</span> 触发条件与信号词（深色高亮）</div>
              <div class="step-body">${c.triggers}</div>
            </div>

            <div class="step-block step-examples">
              <div class="step-label"><span class="step-num">③</span> 干净例句与中文翻译</div>
              <div class="step-body">
                <ul class="example-list">
                  ${c.examples.map(ex => `
                    <li>
                      <div class="ex-en">${renderClozeSentence(ex.en)}</div>
                      <div class="ex-zh">${esc(ex.zh)}</div>
                    </li>
                  `).join('')}
                </ul>
              </div>
            </div>

            <div class="step-block step-pitfall">
              <div class="step-label"><span class="step-num">④</span> 雅思读写避坑红线</div>
              <div class="step-body">
                <div>${c.pitfall}</div>
                ${c.pitfallPair ? `
                  <div class="pitfall-compare">
                    <div class="pf-row pf-wrong"><span class="pf-badge">❌ 错句</span><span class="pf-sent">${esc(c.pitfallPair.wrong)}</span></div>
                    <div class="pf-row pf-right"><span class="pf-badge">✅ 改写</span><span class="pf-sent">${esc(c.pitfallPair.right)}</span></div>
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        </article>
      `).join('')}
      ${outputHtml}
    </div>
  </section>
`;
}).join('');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>01_雅思语法体系手册 · 自测 & 写作骨架版</title>
  <style>
    :root {
      --bg: #f4f6f9;
      --paper: #ffffff;
      --surface: #f8fafc;
      --ink: #1e293b;
      --ink-2: #334155;
      --muted: #64748b;
      --border: #dbe2ea;
      --indigo: #1e3a8a;
      --indigo-soft: #eff6ff;
      --indigo-bd: #bfdbfe;
      --burgundy: #881337;
      --burgundy-soft: #fff1f2;
      --burgundy-bd: #fecdd3;
      --forest: #065f46;
      --forest-soft: #ecfdf5;
      --forest-bd: #a7f3d0;
      --plum: #5b21b6;
      --plum-soft: #f5f3ff;
      --plum-bd: #ddd6fe;
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", sans-serif;
      --font-serif: "Georgia", "Noto Serif SC", "Songti SC", serif;
      --font-mono: ui-monospace, "SFMono-Regular", Consolas, monospace;
    }

    * { box-sizing: border-box; }
    button, a, [role="button"] {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-sans);
      font-size: 15px;
      line-height: 1.65;
      -webkit-font-smoothing: antialiased;
    }

    .shell {
      max-width: 1080px;
      margin: 0 auto;
      padding: 20px 18px 86px;
    }

    /* Header & Top Anchor Navigation */
    .hero {
      background: var(--paper);
      border: 1px solid var(--border);
      border-top: 4px solid var(--indigo);
      border-radius: 12px;
      padding: 22px 24px 18px;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.05);
      margin-bottom: 16px;
    }

    .hero-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }

    .eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--indigo);
      background: var(--indigo-soft);
      border: 1px solid var(--indigo-bd);
      padding: 2px 9px;
      border-radius: 999px;
      margin-bottom: 8px;
    }

    h1 {
      margin: 0 0 4px;
      font-family: var(--font-serif);
      font-size: 26px;
      color: var(--ink);
      line-height: 1.25;
    }

    .subtitle {
      margin: 0;
      font-size: 13.5px;
      color: var(--muted);
    }

    .kpi-strip {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .kpi-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 14px;
      text-align: center;
      min-width: 84px;
    }

    .kpi-box strong {
      display: block;
      font-family: var(--font-serif);
      font-size: 20px;
      color: var(--indigo);
      line-height: 1.1;
    }

    .kpi-box span {
      font-size: 11.5px;
      color: var(--muted);
      font-weight: 600;
    }

    .legend-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin-top: 14px;
      padding: 9px 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 12.5px;
      color: var(--ink-2);
    }

    .sticky-nav {
      position: sticky;
      top: 10px;
      z-index: 25;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px 14px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.07);
      margin-bottom: 22px;
    }

    .nav-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }

    .search-input {
      flex: 1;
      min-width: 200px;
      padding: 7px 12px;
      font-size: 13.5px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface);
      color: var(--ink);
      outline: none;
    }

    .search-input:focus {
      border-color: var(--indigo);
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);
    }

    .cloze-toggle-btn {
      border: 1.5px solid var(--indigo);
      background: var(--indigo-soft);
      color: var(--indigo);
      border-radius: 8px;
      padding: 7px 12px;
      font-size: 12.8px;
      font-weight: 800;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .cloze-toggle-btn.is-on {
      background: var(--indigo);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(30, 58, 138, 0.25);
    }

    .cloze-all-btn {
      border: 1px solid var(--border);
      background: var(--paper);
      color: var(--ink-2);
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 12.2px;
      font-weight: 700;
      cursor: pointer;
    }
    .cloze-all-btn[hidden] { display: none; }

    .nav-meta {
      font-size: 12px;
      color: var(--muted);
      font-weight: 600;
    }

    .nav-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .nav-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      text-decoration: none;
      font-size: 12.5px;
      font-weight: 600;
      transition: all 0.15s ease;
    }

    .nav-chip:hover {
      border-color: var(--indigo);
      background: var(--indigo-soft);
      color: var(--indigo);
      transform: translateY(-1px);
    }

    .nav-chip.is-new {
      border-color: var(--burgundy-bd);
      background: var(--burgundy-soft);
      color: var(--burgundy);
    }

    .nav-num {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 800;
      opacity: 0.78;
    }

    .new-pill {
      font-size: 10px;
      font-weight: 800;
      background: var(--burgundy);
      color: #ffffff;
      padding: 1px 5px;
      border-radius: 4px;
    }

    /* Topic Sections */
    .topic-section {
      margin-bottom: 30px;
      scroll-margin-top: 130px;
    }

    .topic-header {
      display: flex;
      gap: 14px;
      align-items: flex-start;
      background: var(--paper);
      border: 1px solid var(--border);
      border-left: 5px solid var(--indigo);
      border-radius: 10px;
      padding: 14px 18px;
      margin-bottom: 12px;
    }

    .topic-section.tone-burgundy .topic-header { border-left-color: var(--burgundy); }
    .topic-section.tone-forest .topic-header { border-left-color: var(--forest); }
    .topic-section.tone-plum .topic-header { border-left-color: var(--plum); }

    .topic-badge-col {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex-shrink: 0;
      min-width: 116px;
    }

    .topic-num {
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 800;
      color: var(--indigo);
      letter-spacing: 0.06em;
    }
    .topic-section.tone-burgundy .topic-num { color: var(--burgundy); }
    .topic-section.tone-forest .topic-num { color: var(--forest); }
    .topic-section.tone-plum .topic-num { color: var(--plum); }

    .topic-tag {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 5px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--ink-2);
      width: fit-content;
    }

    .topic-head-main { flex: 1; }

    .topic-title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 10px;
      margin-bottom: 4px;
    }

    .topic-title-row h2 {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 20px;
      color: var(--ink);
    }

    .topic-en {
      font-size: 12px;
      color: var(--muted);
      font-weight: 600;
      letter-spacing: 0.03em;
    }

    .topic-summary {
      margin: 0;
      font-size: 13.5px;
      color: var(--ink-2);
    }

    /* Four-Step Grammar Cards */
    .cards-stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .grammar-card, .output-card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
    }

    .grammar-card.is-hidden, .output-card.is-hidden { display: none; }

    .card-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 11px 16px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
    }

    .card-title-wrap {
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .card-index {
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 800;
      color: #ffffff;
      background: var(--indigo);
      padding: 2px 7px;
      border-radius: 5px;
    }

    .topic-section.tone-burgundy .card-index { background: var(--burgundy); }
    .topic-section.tone-forest .card-index { background: var(--forest); }
    .topic-section.tone-plum .card-index { background: var(--plum); }

    .card-head h3 {
      margin: 0;
      font-size: 16px;
      color: var(--ink);
    }

    .card-pill {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--burgundy);
      background: var(--burgundy-soft);
      border: 1px solid var(--burgundy-bd);
      padding: 2px 8px;
      border-radius: 999px;
    }

    .four-step-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1px;
      background: var(--border);
    }

    .step-block {
      background: var(--paper);
      padding: 12px 15px;
    }

    .step-block.step-examples {
      grid-column: span 2;
      background: #fcfdff;
    }

    .step-block.step-pitfall {
      grid-column: span 2;
      background: #fff8f9;
      border-top: 2px solid var(--burgundy-bd);
    }

    .pitfall-compare {
      margin-top: 9px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .pf-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
      padding: 6px 10px;
      border-radius: 7px;
      font-size: 13.4px;
      line-height: 1.48;
    }

    .pf-row.pf-wrong {
      background: #ffe4e6;
      border-left: 3.5px solid #9f1239;
      color: #881337;
    }

    .pf-row.pf-right {
      background: #ecfdf5;
      border-left: 3.5px solid #047857;
      color: #065f46;
    }

    .pf-badge {
      font-size: 11.5px;
      font-weight: 800;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .pf-sent {
      font-family: var(--font-serif);
      font-weight: 600;
    }

    .pf-row.pf-wrong .pf-sent {
      text-decoration: line-through rgba(136, 19, 55, 0.35);
    }

    .pf-row.pf-right .pf-sent {
      font-weight: 700;
    }

    .step-label {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.02em;
      margin-bottom: 6px;
      color: var(--indigo);
    }

    .step-examples .step-label { color: var(--forest); }
    .step-pitfall .step-label { color: var(--burgundy); }

    .step-body {
      font-size: 13.8px;
      color: var(--ink-2);
    }

    /* Writing Output Card */
    .output-card {
      border: 1.5px solid var(--forest-bd);
      border-left: 5px solid var(--forest);
    }

    .output-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      background: var(--forest-soft);
      border-bottom: 1px solid var(--forest-bd);
    }

    .output-head h3 {
      margin: 0;
      font-size: 15.2px;
      color: var(--forest);
    }

    .output-pill {
      font-size: 11px;
      font-weight: 800;
      background: var(--forest);
      color: #ffffff;
      padding: 2px 8px;
      border-radius: 999px;
    }

    .output-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1px;
      background: var(--border);
    }

    .output-item {
      background: var(--paper);
      padding: 12px 15px;
    }

    .output-task {
      font-size: 12px;
      font-weight: 800;
      color: var(--forest);
      margin-bottom: 5px;
    }

    .output-formula {
      margin-bottom: 7px;
    }

    .output-en {
      font-family: var(--font-serif);
      font-size: 14px;
      font-weight: 700;
      color: var(--ink);
      margin-bottom: 3px;
    }

    .output-zh {
      font-size: 12.6px;
      color: var(--muted);
    }

    /* Cloze Self-Test Blanks */
    .cloze-blank {
      border-bottom: 1.5px dashed rgba(30, 58, 138, 0.35);
      padding: 0 2px;
      border-radius: 3px;
      transition: all 0.14s ease;
    }

    body.cloze-mode .cloze-blank {
      display: inline-block;
      min-width: 58px;
      text-align: center;
      background: #1e3a8a;
      color: transparent;
      border-bottom: none;
      border-radius: 5px;
      padding: 0 7px;
      margin: 0 2px;
      cursor: pointer;
      user-select: none;
      position: relative;
      box-shadow: inset 0 -2px 0 rgba(255,255,255,0.22);
    }

    body.cloze-mode .cloze-blank::after {
      content: "点击填写/揭晓";
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #dbeafe;
      font-family: var(--font-sans);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }

    body.cloze-mode .cloze-blank.is-revealed {
      background: #dbeafe;
      color: #1e3a8a;
      font-weight: 800;
      border: 1px solid #93c5fd;
      min-width: auto;
      user-select: text;
    }

    body.cloze-mode .cloze-blank.is-revealed::after {
      display: none;
    }

    /* Dark-Tone High-Contrast Marks */
    mark.hl-core {
      background: #1e3a8a;
      color: #ffffff;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 12.8px;
    }

    mark.hl-alert {
      background: #881337;
      color: #ffffff;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 12.8px;
    }

    mark.hl-trap {
      background: #92400e;
      color: #ffffff;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 12.8px;
    }

    code {
      font-family: var(--font-mono);
      font-size: 12.5px;
      font-weight: 700;
      background: #eef2ff;
      color: #1e3a8a;
      padding: 1px 5px;
      border-radius: 4px;
      border: 1px solid #dbeafe;
    }

    .example-list {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .ex-en {
      font-family: var(--font-serif);
      font-size: 14.4px;
      font-weight: 700;
      color: var(--ink);
    }

    .ex-zh {
      font-size: 13px;
      color: var(--muted);
      margin-top: 2px;
    }

    /* Floating Bottom-Right Actions + Mobile TOC Drawer */
    .fab-group {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 50;
      display: flex;
      gap: 8px;
    }

    .fab-btn {
      background: var(--indigo);
      color: #ffffff;
      border: none;
      border-radius: 999px;
      padding: 10px 15px;
      font-size: 13px;
      font-weight: 800;
      text-decoration: none;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(30, 58, 138, 0.28);
    }

    .fab-btn.fab-toc {
      background: var(--burgundy);
      box-shadow: 0 6px 18px rgba(136, 19, 55, 0.28);
    }

    .drawer-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.48);
      z-index: 80;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 12px;
    }

    .drawer-backdrop[hidden] { display: none; }

    .drawer-panel {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 14px;
      width: 100%;
      max-width: 520px;
      max-height: 82vh;
      overflow-y: auto;
      padding: 16px;
      box-shadow: 0 18px 42px rgba(15, 23, 42, 0.24);
    }

    .drawer-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border);
    }

    .drawer-head h3 { margin: 0; font-size: 16px; color: var(--ink); }

    .drawer-close {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 7px;
      padding: 4px 10px;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }

    .drawer-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .drawer-link {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 9px 11px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface);
      text-decoration: none;
      color: var(--ink);
    }

    .drawer-link.is-new {
      background: var(--burgundy-soft);
      border-color: var(--burgundy-bd);
    }

    .drawer-num {
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 800;
      color: var(--indigo);
    }

    .drawer-title {
      flex: 1;
      font-size: 14px;
      font-weight: 700;
    }

    .drawer-badge {
      font-size: 11px;
      color: var(--muted);
      font-weight: 600;
    }

    @media (max-width: 780px) {
      .hero { padding: 10px 12px; margin-bottom: 8px; }
      .hero .eyebrow, .hero .subtitle, .hero .kpi-strip, .legend-bar { display: none; }
      .hero h1 { font-size: 17px; margin: 0; }
      .four-step-grid, .output-grid { grid-template-columns: 1fr; }
      .step-block.step-examples, .step-block.step-pitfall { grid-column: span 1; }
      .topic-header { flex-direction: column; gap: 8px; }
      .sticky-nav {
        position: static;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        background: #ffffff;
        padding: 8px 10px;
        margin-bottom: 10px;
      }
      .nav-controls { gap: 6px; }
      .nav-grid {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        gap: 5px;
        margin-top: 6px;
        padding-bottom: 2px;
      }
      .nav-grid::-webkit-scrollbar { display: none; }
      .nav-grid > * { flex: 0 0 auto; white-space: nowrap; }
    }

    @media print {
      body { background: #ffffff; font-size: 12px; }
      .sticky-nav, .fab-group, .drawer-backdrop { display: none; }
      .grammar-card, .output-card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="shell" id="top">
    <header class="hero">
      <div class="hero-top">
        <div>
          <span class="eyebrow">IELTS 7.0+ GRAMMAR SYSTEM · 自测填空 & 高分写作骨架版</span>
          <h1>01_雅思语法体系手册</h1>
          <p class="subtitle">${totalTopics} 大专题 × 四段式精简卡片 + 【🎯 雅思大小作文高分输出骨架】· 支持一键开启核心考点填空自测与移动端目录抽屉</p>
        </div>
        <div class="kpi-strip">
          <div class="kpi-box"><strong>${totalTopics}</strong><span>语法专题</span></div>
          <div class="kpi-box"><strong>${totalCards}</strong><span>精简卡片</span></div>
          <div class="kpi-box"><strong>${totalTopics}</strong><span>写作骨架卡</span></div>
          <div class="kpi-box"><strong>${totalExamples}</strong><span>精校例句</span></div>
        </div>
      </div>

      <div class="legend-bar">
        <span><strong>深色高亮说明：</strong></span>
        <span><mark class="hl-core">深藏蓝底</mark> = 核心触发词 / 必背公式</span>
        <span><mark class="hl-alert">深酒红底</mark> = 失分红线 / 绝对禁区</span>
        <span><mark class="hl-trap">深琥珀底</mark> = 易混辨析 / 细节陷阱</span>
      </div>
    </header>

    <nav class="sticky-nav" aria-label="语法专题导航">
      <div class="nav-controls">
        <input type="search" id="grammarSearch" class="search-input" placeholder="🔍 搜索语法点（如：强调句、主谓一致、连写句、倒装、虚拟、非谓语）..." />
        <button type="button" id="clozeToggleBtn" class="cloze-toggle-btn" aria-pressed="false">🙈 语法自测模式</button>
        <button type="button" id="clozeRevealAllBtn" class="cloze-all-btn" hidden>👁️ 全部揭晓</button>
        <span class="nav-meta" id="searchStatus">显示全部 ${totalTopics} 个专题</span>
      </div>
      <div class="nav-grid">
        ${navChipsHtml}
      </div>
    </nav>

    <main>
      ${topicsHtml}
    </main>
  </div>

  <div class="fab-group">
    <button type="button" id="openDrawerBtn" class="fab-btn fab-toc">☰ 目录</button>
    <a class="fab-btn" href="#top">↑ 顶部</a>
  </div>

  <div class="drawer-backdrop" id="tocDrawer" hidden>
    <div class="drawer-panel">
      <div class="drawer-head">
        <h3>☰ 雅思语法专题快速跳转</h3>
        <button type="button" id="closeDrawerBtn" class="drawer-close">✕ 关闭</button>
      </div>
      <div class="drawer-list">
        ${drawerLinksHtml}
      </div>
    </div>
  </div>

  <script>
    (function () {
      const input = document.getElementById('grammarSearch');
      const status = document.getElementById('searchStatus');
      const sections = Array.from(document.querySelectorAll('.topic-section'));
      const clozeToggleBtn = document.getElementById('clozeToggleBtn');
      const clozeRevealAllBtn = document.getElementById('clozeRevealAllBtn');
      const blanks = Array.from(document.querySelectorAll('.cloze-blank'));
      const openDrawerBtn = document.getElementById('openDrawerBtn');
      const closeDrawerBtn = document.getElementById('closeDrawerBtn');
      const tocDrawer = document.getElementById('tocDrawer');

      const totalCards = ${totalCards};
      let allRevealed = false;

      input.addEventListener('input', function () {
        const q = input.value.trim().toLowerCase();
        let visible = 0;

        sections.forEach(sec => {
          const cards = Array.from(sec.querySelectorAll('.grammar-card, .output-card'));
          let secVisible = 0;
          cards.forEach(card => {
            const hay = (card.getAttribute('data-searchable') || '') + ' ' + card.textContent.toLowerCase();
            const match = !q || hay.toLowerCase().includes(q);
            card.classList.toggle('is-hidden', !match);
            if (match) {
              visible++;
              secVisible++;
            }
          });
          sec.style.display = secVisible > 0 ? '' : 'none';
        });

        status.textContent = q
          ? '匹配到 ' + visible + ' 张卡片'
          : '显示全部 ' + ${totalTopics} + ' 个专题';
      });

      // Cloze self-test mode
      clozeToggleBtn.addEventListener('click', function () {
        const on = !document.body.classList.contains('cloze-mode');
        document.body.classList.toggle('cloze-mode', on);
        clozeToggleBtn.classList.toggle('is-on', on);
        clozeToggleBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        clozeToggleBtn.textContent = on ? '👁️ 退出语法自测' : '🙈 语法自测模式';
        clozeRevealAllBtn.hidden = !on;
        allRevealed = false;
        clozeRevealAllBtn.textContent = '👁️ 全部揭晓';
        blanks.forEach(b => b.classList.remove('is-revealed'));
      });

      clozeRevealAllBtn.addEventListener('click', function () {
        allRevealed = !allRevealed;
        blanks.forEach(b => b.classList.toggle('is-revealed', allRevealed));
        clozeRevealAllBtn.textContent = allRevealed ? '🙈 重新遮挡' : '👁️ 全部揭晓';
      });

      document.addEventListener('click', function (e) {
        const blank = e.target.closest('.cloze-blank');
        if (blank && document.body.classList.contains('cloze-mode')) {
          blank.classList.toggle('is-revealed');
        }
      });

      document.addEventListener('keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('cloze-blank') && document.body.classList.contains('cloze-mode')) {
          e.preventDefault();
          e.target.classList.toggle('is-revealed');
        }
      });

      // Mobile / Floating TOC Drawer
      openDrawerBtn.addEventListener('click', () => { tocDrawer.hidden = false; });
      closeDrawerBtn.addEventListener('click', () => { tocDrawer.hidden = true; });
      tocDrawer.addEventListener('click', e => {
        if (e.target === tocDrawer || e.target.closest('.drawer-link')) {
          tocDrawer.hidden = true;
        }
      });
    })();
  </script>
</body>
</html>
`;

fs.mkdirSync(path.dirname(DIST_OUT), { recursive: true });
fs.writeFileSync(DIST_OUT, html, 'utf-8');
fs.writeFileSync(ROOT_OUT, html, 'utf-8');
console.log(`✔ Built 01_雅思语法体系手册.html (${totalTopics} topics, ${totalCards} cards, ${totalTopics} output cards, ${totalExamples} examples)`);
console.log(`  - ${ROOT_OUT}`);
console.log(`  - ${DIST_OUT}`);
