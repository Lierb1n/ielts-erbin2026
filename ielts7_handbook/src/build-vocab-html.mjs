import fs from 'node:fs';
import path from 'node:path';
import { buildUnifiedVocabEntries } from './vocab-dataset.mjs';
import { createSharedSyncMergeScript } from './sync-client.mjs';
import { createSharedAudioClientScript } from './audio-client.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE_ROOT = path.resolve(ROOT, '..');
const DIST_OUT = path.join(ROOT, 'dist', '02_雅思动态词汇本.html');
const ROOT_OUT = path.join(WORKSPACE_ROOT, '02_雅思动态词汇本.html');
const READING_TOPIC_VOCAB = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'reading-topic-vocab.json'), 'utf8'));

function esc(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const USAGE_CUE_RX = /\+\s*(?:to do|doing|do|sb|sth|n\.|that|for|whether)|不接|to 为介词|不及物|常搭|be desperate|be suitable|under pressure|make an effort|It is |approach to|distract sb|accuse sb|depend on|engage in|benefit from|suffer from|react to|insist on|lead to|switch to|apply to|appeal to|compete to|intention of|risk of|tendency to|permission to/;

function formatMeaningHtml(htmlStr) {
  let out = String(htmlStr || '');
  if (!out) return '';
  out = out.replace(
    /(^|[；;]\s*)(v\. phr\.|n\. phr\.|conj\. phr\.|adj\. phr\.|(?:adj|adv|prep|conj|pron|phr|vt|vi|v|n)\.(?:\s*\/\s*(?:adj|adv|prep|conj|pron|phr|vt|vi|v|n)\.)*|句型)(\s+)/gi,
    (full, lead, posTok, sp, offset, src) => {
      if (lead.startsWith(';')) {
        const before = src.slice(Math.max(0, offset - 10), offset + 1);
        if (/&[a-zA-Z0-9#]+;$/.test(before)) return full;
      }
      return `${lead}<span class="m-pos">${posTok}</span>${sp}`;
    }
  );
  out = out.replace(/（([^（）]+)）/g, (full, inner) => {
    if (full.includes('<span')) return full;
    return USAGE_CUE_RX.test(inner) ? `<span class="m-usage">${full}</span>` : full;
  });
  return out;
}

function splitTokens(wordStr = '') {
  return String(wordStr)
    .split('/')
    .map(t => t.replace(/[—–-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase())
    .filter(Boolean);
}

const IRREGULAR_FORMS = {
  seek: ['seek', 'seeks', 'seeking', 'sought'],
  shrink: ['shrink', 'shrinks', 'shrinking', 'shrank', 'shrunk'],
  sink: ['sink', 'sinks', 'sinking', 'sank', 'sunk'],
  lay: ['lay', 'lays', 'laying', 'laid'],
  lead: ['lead', 'leads', 'leading', 'led'],
  drive: ['drive', 'drives', 'driving', 'drove', 'driven'],
  compel: ['compel', 'compels', 'compelled', 'compelling'],
  embed: ['embed', 'embeds', 'embedded', 'embedding'],
  cancel: ['cancel', 'cancels', 'cancelled', 'canceled', 'cancelling', 'canceling'],
  stress: ['stress', 'stresses', 'stressed', 'stressing', 'stressful'],
  arise: ['arise', 'arises', 'arising', 'arose', 'arisen'],
  undergo: ['undergo', 'undergoes', 'undergoing', 'underwent', 'undergone'],
  spend: ['spend', 'spends', 'spending', 'spent'],
  build: ['build', 'builds', 'building', 'built'],
  rise: ['rise', 'rises', 'rising', 'rose', 'risen'],
  fall: ['fall', 'falls', 'falling', 'fell', 'fallen'],
  phenomenon: ['phenomenon', 'phenomena'],
  medium: ['medium', 'media'],
  stimulus: ['stimulus', 'stimuli'],
  dinghy: ['dinghy', 'dinghies'],
  be: ['am', 'is', 'are', 'was', 'were', 'be', 'been']
};

function buildWordHighlightRegex(wordStr = '') {
  const variants = new Set();
  const rawTokens = splitTokens(wordStr);

  for (const tok of rawTokens) {
    if (tok.includes('...')) {
      for (const piece of tok.split('...').map(s => s.trim()).filter(s => s.length >= 2)) {
        variants.add(piece);
      }
      continue;
    }
    if (tok === 'it’s no use' || tok === "it's no use doing" || tok === 'it’s no use doing' || tok === 'good doing') {
      variants.add('no use');
      variants.add('no good');
      continue;
    }
    if (tok.endsWith(' doing')) {
      const stem = tok.replace(/\s+doing$/, '').trim();
      if (stem === 'be worth') {
        variants.add('worth');
      } else if (stem === 'be used to') {
        variants.add('used to');
      } else if (stem === 'look forward to') {
        variants.add('look forward to');
        variants.add('looking forward to');
        variants.add('looks forward to');
      } else if (stem === 'can’t help' || stem === "can't help") {
        variants.add('can’t help');
        variants.add("can't help");
        variants.add('couldn’t help');
        variants.add("couldn't help");
      } else if (stem.length >= 3) {
        variants.add(stem);
        variants.add(stem + 's');
        variants.add(stem + 'ed');
        variants.add(stem + 'ing');
      }
      continue;
    }
    if (tok === 'manage to' || tok === 'managed to') {
      variants.add('manage to');
      variants.add('managed to');
      variants.add('manages to');
      continue;
    }
    if (tok.includes(' ')) {
      variants.add(tok);
      const head = tok.split(' ')[0];
      if (head.length >= 4 && !['be', 'give', 'feel', 'look', 'can’t', "can't"].includes(head)) {
        variants.add(head);
      }
      continue;
    }
    const base = tok.toLowerCase();
    if (IRREGULAR_FORMS[base]) {
      for (const f of IRREGULAR_FORMS[base]) variants.add(f);
    } else {
      variants.add(base);
      variants.add(base + 's');
      variants.add(base + 'es');
      variants.add(base + 'ed');
      variants.add(base + 'd');
      variants.add(base + 'ing');
      if (base.endsWith('e') && base.length > 3) {
        variants.add(base.slice(0, -1) + 'ing');
        variants.add(base.slice(0, -1) + 'ed');
      }
      if (base.endsWith('y') && base.length > 3) {
        variants.add(base.slice(0, -1) + 'ies');
        variants.add(base.slice(0, -1) + 'ied');
      }
    }
  }

  const list = [...variants]
    .filter(v => v.length >= 2)
    .sort((a, b) => b.length - a.length)
    .map(v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!list.length) return null;
  return new RegExp(`\\b(${list.join('|')})\\b`, 'gi');
}

function highlightTargetInExample(sentence = '', wordStr = '') {
  if (!sentence) return '';
  const safe = esc(sentence);
  const rx = buildWordHighlightRegex(wordStr);
  if (!rx) return safe;
  return safe.replace(rx, '<strong class="ex-target">$1</strong>');
}

const entries = await buildUnifiedVocabEntries();
const counts = {
  all: entries.length,
  starred: entries.filter(e => e.status === 'starred').length,
  forgotten: entries.filter(e => e.status === 'forgotten').length,
  weak: entries.filter(e => e.status === 'starred' || e.status === 'forgotten').length,
  new: entries.filter(e => e.status === 'new').length,
  mastered: entries.filter(e => e.status === 'mastered').length
};

const rowsHtml = entries.map((e, idx) => {
  const trStatus = e.status; // 'starred' | 'forgotten' | 'new' | 'mastered'
  const isStarred = trStatus === 'starred';
  const domStatus = isStarred ? 'forgotten' : trStatus;
  const statusLabel = trStatus === 'starred'
    ? '🔴 ☆重灾区'
    : trStatus === 'forgotten'
      ? '🔴 高频遗忘'
      : trStatus === 'new'
        ? '🟡 新词待背'
        : '🟢 已掌握';

  const hasDetail = Boolean(e.mnemonic || e.collocation || e.example_en || e.note);
  const acceptedAnswers = (e.accepted || [e.word.toLowerCase()]).join('||');
  const highlightedEx = e.example_en ? highlightTargetInExample(e.example_en, e.word) : '';

  return `
    <article class="vocab-row status-${domStatus}${isStarred ? ' is-starred' : ''}" data-id="${esc(e.id)}" data-word="${esc(e.word)}" data-order="${idx}" data-tr-status="${trStatus}" data-default-tr-status="${trStatus}" data-status="${domStatus}" data-starred="${isStarred ? '1' : '0'}" data-answers="${esc(acceptedAnswers)}" data-search="${esc((e.word + ' ' + e.meaning + ' ' + e.related + ' ' + e.collocation).toLowerCase())}">
      <div class="row-main">
        <div class="col-word">
          <div class="word-line">
            <span class="row-idx">${String(idx + 1).padStart(3, '0')}</span>
            <button type="button" class="star-btn${isStarred ? ' is-active' : ''}" title="设为/取消 ☆ 重灾区置顶" aria-pressed="${isStarred ? 'true' : 'false'}">${isStarred ? '★' : '☆'}</button>
            <button type="button" class="status-pill st-${domStatus}" title="点击循环切换掌握状态">${statusLabel}</button>
            <span class="word-text">${esc(e.word)}</span>
            <button type="button" class="tts-btn" data-speak="${esc(e.speechText)}" title="朗读单词">🔊</button>
            <span class="pos-tag">${esc(e.pos)}</span>
            <span class="sync-meta-tag" hidden></span>
          </div>
          <div class="ipa-line">${esc(e.ipa)}</div>
          <div class="spell-box">
            <input type="text" class="spell-input" placeholder="听音/看中文拼写英文..." autocomplete="off" spellcheck="false" />
            <button type="button" class="spell-check-btn">核对</button>
            <button type="button" class="spell-reveal-btn">揭晓</button>
            <span class="spell-feedback"></span>
          </div>
        </div>

        <div class="col-meaning" title="遮中文模式下点击此词条揭晓中文释义">
          <div class="meaning-box">
            <span class="meaning-text">${formatMeaningHtml(esc(e.meaning))}</span>
            <span class="mask-hint">🙈 点击揭晓中文释义</span>
          </div>
          ${e.related ? `<div class="related-line"><span class="rel-badge">关联/易混</span>${esc(e.related)}</div>` : ''}
        </div>

        <div class="col-actions">
          ${hasDetail ? `<button type="button" class="detail-toggle" aria-expanded="false">展开记忆/例句 ▾</button>` : ''}
        </div>
      </div>

      ${hasDetail ? `
        <div class="row-details" hidden>
          ${e.mnemonic ? `<div class="det-item"><span class="det-tag tag-mem">💡 记忆法</span><span>${esc(e.mnemonic)}</span></div>` : ''}
          ${e.collocation ? `<div class="det-item"><span class="det-tag tag-col">🔗 雅思搭配</span><span><strong>${esc(e.collocation)}</strong>${e.collocationTrans ? ` <span class="col-zh">（${esc(e.collocationTrans)}）</span>` : ''}</span></div>` : ''}
          ${e.example_en ? `<div class="det-item det-ex"><span class="det-tag tag-ex">📝 语境例句</span><div class="ex-wrap"><div class="ex-en-row"><span class="ex-en">${highlightedEx}</span><button type="button" class="tts-btn tts-sm" data-speak="${esc(e.example_en)}" title="朗读例句">🔊</button></div>${e.example_zh ? `<div class="ex-zh">${esc(e.example_zh)}</div>` : ''}</div></div>` : ''}
          ${e.note ? `<div class="det-item"><span class="det-tag tag-note">⚠️ 注意事项</span><span class="note-text">${esc(e.note)}</span></div>` : ''}
        </div>
      ` : ''}
    </article>
  `;
}).join('');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>02_雅思动态词汇本 · 三态自测 & 实训台双向同步版</title>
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
      --red: #9f1239;
      --red-soft: #fff1f2;
      --red-bd: #fecdd3;
      --amber: #92400e;
      --amber-soft: #fffbeb;
      --amber-bd: #fde68a;
      --green: #065f46;
      --green-soft: #ecfdf5;
      --green-bd: #a7f3d0;
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", sans-serif;
      --font-serif: "Georgia", "Noto Serif SC", "Songti SC", serif;
      --font-mono: ui-monospace, "SFMono-Regular", Consolas, monospace;
    }

    * { box-sizing: border-box; }
    button, a, [role="button"] {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-sans);
      font-size: 14.5px;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    .shell {
      max-width: 1120px;
      margin: 0 auto;
      padding: 18px 16px 68px;
    }

    .hero {
      background: var(--paper);
      border: 1px solid var(--border);
      border-top: 4px solid var(--red);
      border-radius: 12px;
      padding: 20px 22px 16px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
      margin-bottom: 14px;
    }

    .hero-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }

    .eyebrow-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 7px;
    }

    .eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--red);
      background: var(--red-soft);
      border: 1px solid var(--red-bd);
      padding: 2px 9px;
      border-radius: 999px;
    }

    .sync-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11.5px;
      font-weight: 800;
      padding: 2px 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .sync-pill:hover { border-color: var(--indigo); color: var(--indigo); }
    .sync-pill.sync-local { background: var(--indigo-soft); border-color: var(--indigo-bd); color: var(--indigo); }
    .sync-pill.sync-cloud { background: var(--green-soft); border-color: var(--green-bd); color: var(--green); }
    .sync-pill.sync-busy { background: var(--indigo-soft); border-color: var(--indigo-bd); color: var(--indigo); }
    .sync-pill.sync-warn { background: var(--amber-soft); border-color: var(--amber-bd); color: var(--amber); }

    h1 {
      margin: 0 0 4px;
      font-family: var(--font-serif);
      font-size: 25px;
      color: var(--ink);
    }

    .subtitle {
      margin: 0;
      font-size: 13px;
      color: var(--muted);
    }

    .kpi-strip {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .kpi {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 7px 12px;
      text-align: center;
      min-width: 78px;
    }

    .kpi strong {
      display: block;
      font-family: var(--font-serif);
      font-size: 18px;
      line-height: 1.15;
    }

    .kpi span { font-size: 11px; color: var(--muted); font-weight: 600; }
    .kpi.k-star strong { color: var(--red); }
    .kpi.k-red strong { color: var(--red); }
    .kpi.k-amber strong { color: var(--amber); }
    .kpi.k-green strong { color: var(--green); }

    /* Sticky Toolbar */
    .toolbar {
      position: sticky;
      top: 10px;
      z-index: 30;
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(10px);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px 14px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.07);
      margin-bottom: 16px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .filter-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 7px;
    }

    .filter-btn {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 8px;
      padding: 6px 11px;
      font-size: 12.6px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .filter-btn:hover { border-color: var(--indigo); }
    .filter-btn.active { background: var(--indigo); color: #ffffff; border-color: var(--indigo); }
    .filter-btn[data-filter="starred"].active,
    .filter-btn[data-filter="forgotten"].active,
    .filter-btn[data-filter="weak"].active { background: var(--red); border-color: var(--red); }
    .filter-btn[data-filter="new"].active { background: var(--amber); border-color: var(--amber); }
    .filter-btn[data-filter="mastered"].active { background: var(--green); border-color: var(--green); }
    .filter-btn.filter-rvocab { border-color: #6ee7b7; background: #ecfdf5; color: #065f46; margin-left: auto; }
    .filter-btn.filter-rvocab.active { background: #059669; border-color: #059669; color: #ffffff; }

    .rv-panel { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
    .rv-panel[hidden] { display: none; }
    .rv-banner { background: #ecfdf5; border: 1px solid #a7f3d0; border-left: 4px solid #059669; border-radius: 10px; padding: 10px 14px; font-size: 13px; color: #065f46; font-weight: 700; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
    .rv-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; background: var(--paper); border: 1px solid var(--border); border-radius: 10px; padding: 9px 12px; }
    .rv-flash { background: var(--paper); border: 1.5px solid #a7f3d0; border-top: 4px solid #059669; border-radius: 12px; padding: 16px; text-align: center; }
    .rv-flash-box { margin-top: 10px; padding: 10px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; cursor: pointer; text-align: left; }
    .rv-row { background: var(--paper); border: 1px solid var(--border); border-radius: 10px; padding: 11px 14px; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
    .rv-row.is-known { background: #fafffd; border-color: #a7f3d0; }
    .rv-mask-pill { display: inline-block; padding: 2px 9px; border-radius: 6px; background: var(--indigo-soft); color: var(--indigo); border: 1px dashed var(--indigo-bd); font-size: 12px; font-weight: 700; cursor: pointer; }
    .rv-row.is-masked:not(.is-revealed) .rv-m-body { display: none; }
    .rv-row.is-revealed .rv-mask-pill { display: none; }

    .controls-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 7px;
    }

    .search-box {
      flex: 1;
      min-width: 190px;
      padding: 7px 11px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 13.5px;
      background: var(--surface);
      color: var(--ink);
      outline: none;
    }

    .search-box:focus {
      border-color: var(--indigo);
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);
    }

    .mode-btn {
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

    .mode-btn.mode-1 {
      background: var(--indigo);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(30, 58, 138, 0.24);
    }

    .mode-btn.mode-2 {
      background: var(--red);
      border-color: var(--red);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(159, 18, 57, 0.24);
    }

    .ghost-btn {
      border: 1px solid var(--border);
      background: var(--paper);
      color: var(--ink-2);
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 12.2px;
      font-weight: 700;
      cursor: pointer;
    }
    .ghost-btn:hover { color: var(--indigo); border-color: var(--indigo); background: var(--indigo-soft); }
    .ghost-btn.is-active { background: var(--amber-soft); color: var(--amber); border-color: var(--amber-bd); }

    .bar-hint {
      font-size: 11.8px;
      color: var(--muted);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
    }

    /* Vocab List */
    .vocab-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .vocab-row {
      background: var(--paper);
      border: 1px solid var(--border);
      border-left: 4px solid var(--border);
      border-radius: 9px;
      padding: 10px 14px;
      transition: border-color 0.12s ease, box-shadow 0.12s ease;
      content-visibility: auto;
      contain-intrinsic-size: auto 78px;
    }

    .vocab-row.status-forgotten { border-left-color: var(--red); }
    .vocab-row.status-forgotten.is-starred {
      background: #fff9fa;
      border-color: #fda4af;
      border-left: 5px solid var(--red);
    }
    .vocab-row.status-new { border-left-color: #d97706; }
    .vocab-row.status-mastered { border-left-color: #10b981; }
    .vocab-row.is-hidden { display: none; }

    .row-main {
      display: grid;
      grid-template-columns: minmax(270px, 41%) 1fr auto;
      align-items: center;
      gap: 12px;
    }

    .word-line {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
    }

    .row-idx {
      font-family: var(--font-mono);
      font-size: 11px;
      color: #94a3b8;
      font-weight: 700;
    }

    .star-btn {
      border: 1px solid var(--border);
      background: var(--surface);
      color: #94a3b8;
      border-radius: 6px;
      width: 24px;
      height: 24px;
      padding: 0;
      font-size: 13px;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .star-btn:hover { border-color: #fb7185; color: var(--red); }
    .star-btn.is-active {
      background: var(--red-soft);
      border-color: #fda4af;
      color: var(--red);
    }

    .status-pill {
      border: 1px solid transparent;
      border-radius: 6px;
      padding: 2px 7px;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }

    .st-forgotten { background: var(--red-soft); color: var(--red); border-color: var(--red-bd); }
    .st-new { background: var(--amber-soft); color: var(--amber); border-color: var(--amber-bd); }
    .st-mastered { background: var(--green-soft); color: var(--green); border-color: var(--green-bd); }

    .word-text {
      font-family: var(--font-serif);
      font-size: 16.8px;
      font-weight: 700;
      color: var(--ink);
    }

    .tts-btn {
      border: 1px solid var(--indigo-bd);
      background: var(--indigo-soft);
      color: var(--indigo);
      border-radius: 6px;
      padding: 1px 6px;
      font-size: 12px;
      cursor: pointer;
      line-height: 1.4;
    }
    .tts-btn:hover { background: var(--indigo); color: #ffffff; }
    .tts-btn.speaking { background: var(--red); border-color: var(--red); color: #ffffff; }
    .tts-btn.tts-sm { padding: 0 5px; font-size: 11px; margin-left: 6px; vertical-align: middle; }

    .pos-tag {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 1px 6px;
      border-radius: 5px;
      font-weight: 600;
    }

    .sync-meta-tag {
      font-size: 10.8px;
      font-weight: 800;
      padding: 1px 7px;
      border-radius: 999px;
      border: 1px solid var(--border);
      white-space: nowrap;
    }
    .sync-meta-tag[hidden] { display: none; }
    .sync-meta-tag.tag-due { background: var(--amber-soft); color: var(--amber); border-color: var(--amber-bd); }
    .sync-meta-tag.tag-cool { background: var(--indigo-soft); color: var(--indigo); border-color: var(--indigo-bd); }
    .sync-meta-tag.tag-warn { background: var(--amber-soft); color: var(--amber); border-color: var(--amber-bd); }

    .ipa-line {
      font-size: 12.6px;
      font-weight: 600;
      color: var(--indigo);
      margin-top: 2px;
      padding-left: 30px;
    }

    /* Spelling Test Input (Mode 2) */
    .spell-box {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
      padding-left: 30px;
    }

    body.mode-mask-en .spell-box { display: flex; }

    body.mode-mask-en .vocab-row:not(.spell-revealed) .word-text,
    body.mode-mask-en .vocab-row:not(.spell-revealed) .ipa-line {
      display: none;
    }

    .spell-input {
      width: 190px;
      padding: 5px 9px;
      border: 1.5px solid var(--indigo-bd);
      border-radius: 6px;
      font-family: var(--font-serif);
      font-size: 16px;
      font-weight: 700;
      color: var(--ink);
      background: #ffffff;
      outline: none;
    }

    .spell-input:focus { border-color: var(--indigo); box-shadow: 0 0 0 2px rgba(30, 58, 138, 0.12); }
    .spell-input.ok { border-color: #059669; background: #ecfdf5; color: #065f46; }
    .spell-input.err { border-color: #be123c; background: #fff1f2; color: #881337; }

    .spell-check-btn, .spell-reveal-btn {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .spell-check-btn { border-color: var(--indigo-bd); background: var(--indigo-soft); color: var(--indigo); }
    .spell-feedback { font-size: 12px; font-weight: 700; }

    /* Chinese Masking (Mode 1) */
    .col-meaning { min-width: 0; }
    .meaning-text { font-size: 14.4px; font-weight: 600; color: var(--ink-2); }
    .m-pos {
      display: inline-block;
      font-family: var(--font-mono);
      font-size: 0.82em;
      font-weight: 800;
      color: var(--indigo);
      background: var(--indigo-soft);
      border: 1px solid var(--indigo-bd);
      border-radius: 5px;
      padding: 0 5px;
      margin-right: 4px;
      vertical-align: 0.04em;
      line-height: 1.45;
    }
    .m-usage {
      display: inline-block;
      font-family: var(--font-mono), var(--font-sans);
      font-size: 0.8em;
      font-weight: 700;
      color: var(--amber);
      background: var(--amber-soft);
      border: 1px solid var(--amber-bd);
      border-radius: 6px;
      padding: 0 6px;
      margin: 0 2px;
      vertical-align: 0.03em;
      line-height: 1.45;
    }
    .mask-hint {
      display: none;
      font-size: 12.2px;
      font-weight: 700;
      color: var(--indigo);
      background: var(--indigo-soft);
      border: 1px dashed var(--indigo-bd);
      padding: 3px 10px;
      border-radius: 6px;
      cursor: pointer;
    }

    body.mode-mask-zh .vocab-row:not(.revealed) .meaning-text,
    body.mode-mask-zh .vocab-row:not(.revealed) .related-line { display: none; }
    body.mode-mask-zh .vocab-row:not(.revealed) .mask-hint { display: inline-block; }
    body.mode-mask-zh .vocab-row { cursor: pointer; }
    body.mode-mask-zh .vocab-row.revealed { background: #f8fbff; }

    .related-line { margin-top: 4px; font-size: 12px; color: var(--muted); }
    .rel-badge {
      display: inline-block;
      font-size: 10.5px;
      font-weight: 800;
      color: var(--indigo);
      background: var(--indigo-soft);
      border: 1px solid var(--indigo-bd);
      padding: 0 5px;
      border-radius: 4px;
      margin-right: 5px;
    }

    .detail-toggle {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 7px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .detail-toggle:hover { border-color: var(--indigo); color: var(--indigo); background: var(--indigo-soft); }

    .row-details {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px dashed var(--border);
      display: flex;
      flex-direction: column;
      gap: 7px;
      font-size: 13.2px;
      color: var(--ink-2);
    }
    .row-details[hidden] { display: none; }

    .det-item { display: flex; align-items: flex-start; gap: 8px; }
    .det-tag {
      font-size: 11px;
      font-weight: 800;
      padding: 1px 7px;
      border-radius: 5px;
      white-space: nowrap;
      flex-shrink: 0;
      margin-top: 2px;
    }

    .tag-mem { background: var(--green-soft); color: var(--green); border: 1px solid var(--green-bd); }
    .tag-col { background: var(--indigo-soft); color: var(--indigo); border: 1px solid var(--indigo-bd); }
    .tag-ex { background: var(--surface); color: var(--ink); border: 1px solid var(--border); }
    .tag-note { background: var(--red-soft); color: var(--red); border: 1px solid var(--red-bd); }

    .col-zh { color: var(--muted); font-size: 12.5px; }
    .ex-wrap { flex: 1; }
    .ex-en { font-family: var(--font-serif); font-weight: 500; color: var(--ink); }
    .ex-target {
      background: #dbeafe;
      color: #1e3a8a;
      font-weight: 800;
      padding: 0 3px;
      border-radius: 3px;
      border-bottom: 1.5px solid #1e3a8a;
    }
    .ex-zh { font-size: 12.5px; color: var(--muted); margin-top: 2px; }
    .note-text { color: var(--red); font-weight: 600; }

    /* Export Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      z-index: 90;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .modal-backdrop[hidden] { display: none; }
    .modal-card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 12px;
      max-width: 620px;
      width: 100%;
      padding: 18px 20px;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.22);
    }
    .modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .modal-head h3 { margin: 0; font-size: 16px; color: var(--ink); }
    .modal-textarea {
      width: 100%;
      height: 220px;
      font-family: var(--font-mono);
      font-size: 12.5px;
      padding: 10px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface);
      color: var(--ink);
      resize: vertical;
    }
    .modal-foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }

    @media (max-width: 780px) {
      .hero { padding: 10px 12px; margin-bottom: 8px; }
      .hero .eyebrow, .hero .subtitle { display: none; }
      .hero h1 { font-size: 16px; margin: 2px 0 4px; }
      .title-num-prefix { display: none; }
      .hero .kpi-strip {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 4px;
        margin-top: 6px;
        width: 100%;
      }
      .hero .kpi { padding: 4px 2px; border-radius: 8px; }
      .hero .kpi strong { font-size: 13px; }
      .hero .kpi span { font-size: 9.5px; }
      .filter-row {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        gap: 5px;
        padding-bottom: 2px;
      }
      .filter-row::-webkit-scrollbar { display: none; }
      .filter-btn { flex: 0 0 auto; white-space: nowrap; padding: 5px 9px; font-size: 12px; }
      .controls-row { gap: 6px; }
      .controls-row .search-box { flex: 1 1 100%; min-width: 0; }
      .controls-row .mode-btn,
      .controls-row .ghost-btn { padding: 5px 9px; font-size: 12px; white-space: nowrap; }
      .bar-hint span:nth-child(2) { display: none; }
      .row-main { grid-template-columns: 1fr; gap: 6px; }
      .col-actions { justify-self: start; }
      .toolbar {
        position: static;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        background: #ffffff;
        padding: 8px 10px;
      }
      .spell-box, .ipa-line { padding-left: 0; }
      .search-box { font-size: 16px; }
    }
  </style>
</head>
<body>
  <div class="shell">
    <header class="hero">
      <div class="hero-top">
        <div>
          <div class="eyebrow-row">
            <span class="eyebrow">IELTS UNIFIED VOCABULARY · 483 独立词条 · 02/03 实时双向同步</span>
            <button type="button" class="sync-pill sync-local" id="vocabSyncPill" title="与 03_雅思综合实战训练台 共享词汇状态与云同步口令（点击立即同步）">🔄 已与03本地同步</button>
          </div>
          <h1><span class="title-num-prefix">02_</span>雅思动态词汇本</h1>
          <p class="subtitle">已与 03 实战训练台完全对齐（共 ${counts.all} 独立词条，100% 音标 + 精炼例句）· 任一端修改 ☆重灾区 / 遗忘 / 已掌握均自动同步</p>
        </div>
        <div class="kpi-strip">
          <div class="kpi"><strong>${counts.all}</strong><span>总词条</span></div>
          <div class="kpi k-star"><strong id="kpiStarred">${counts.starred}</strong><span>☆ 重灾区</span></div>
          <div class="kpi k-red"><strong id="kpiForgotten">${counts.forgotten}</strong><span>🔴 高频遗忘</span></div>
          <div class="kpi k-amber"><strong id="kpiNew">${counts.new}</strong><span>🟡 新词待背</span></div>
          <div class="kpi k-green"><strong id="kpiMastered">${counts.mastered}</strong><span>🟢 已掌握</span></div>
        </div>
      </div>
    </header>

    <div class="toolbar">
      <div class="filter-row" id="filterBar">
        <button type="button" class="filter-btn active" data-filter="all">全部 (<span class="cnt-all">${counts.all}</span>)</button>
        <button type="button" class="filter-btn" data-filter="starred">☆ 重灾区 (<span class="cnt-starred">${counts.starred}</span>)</button>
        <button type="button" class="filter-btn" data-filter="forgotten">🔴 高频遗忘 (<span class="cnt-forgotten">${counts.forgotten}</span>)</button>
        <button type="button" class="filter-btn" data-filter="weak">🔴 重灾+遗忘 (<span class="cnt-weak">${counts.weak}</span>)</button>
        <button type="button" class="filter-btn" data-filter="new">🟡 新词待背 (<span class="cnt-new">${counts.new}</span>)</button>
        <button type="button" class="filter-btn" data-filter="mastered">🟢 已掌握 (<span class="cnt-mastered">${counts.mastered}</span>)</button>
        <button type="button" class="filter-btn filter-rvocab" data-filter="rvocab">📗 阅读生词本 (<span class="cnt-rvocab">0</span>)</button>
      </div>

      <div class="controls-row">
        <input type="search" id="vocabSearch" class="search-box" placeholder="🔍 搜索英文、中文释义、关联词或搭配..." />
        <button type="button" id="selfTestBtn" class="mode-btn">📖 正常模式（点击切自测）</button>
        <button type="button" id="shuffleBtn" class="ghost-btn">🔀 乱序洗牌</button>
        <button type="button" id="expandAllBtn" class="ghost-btn">展开例句/记忆法</button>
        <button type="button" id="exportJsonBtn" class="ghost-btn" title="下载 ielts_progress.json 同步至 iCloud / 其他设备">💾 导出进度(JSON)</button>
        <button type="button" id="importJsonBtn" class="ghost-btn" title="选择 ielts_progress.json 恢复所有词条状态与星标">📥 导入进度(JSON)</button>
        <input type="file" id="importJsonInput" accept=".json,application/json" hidden />
        <button type="button" id="exportBtn" class="ghost-btn">📋 导出状态变更</button>
        <button type="button" id="resetStatusBtn" class="ghost-btn" title="恢复为初始导入状态与默认排序（同步至03）">重置</button>
      </div>

      <div class="bar-hint">
        <span id="visibleInfo">当前显示 ${counts.all} 组词条</span>
        <span>💡 点击 <strong>☆</strong> 设/取消重灾区；点击状态徽标循环切换（自动同步至 03 实训台）；云端同步口令请在 03 实训台右上角绑定</span>
      </div>
    </div>

    <main class="vocab-list" id="vocabList">
      ${rowsHtml}
    </main>

    <section class="rv-panel" id="readingVocabPanel" hidden>
      <div class="rv-banner">
        <span>📗 独立阅读生词本 · 看词知意即可（与核心词库隔离，不考拼写）</span>
        <span id="rvSummaryLine" style="font-size:12px;">共 0 词 · 待眼熟 0</span>
      </div>
      <div class="rv-controls">
        <button type="button" class="ghost-btn" data-rvstat="all">全部 (<span id="rvStAll">0</span>)</button>
        <button type="button" class="ghost-btn" data-rvstat="todo">🟡 待眼熟 (<span id="rvStTodo">0</span>)</button>
        <button type="button" class="ghost-btn" data-rvstat="known">🟢 已眼熟 (<span id="rvStKnown">0</span>)</button>
        <select id="rvSrcSel" class="ghost-btn" aria-label="来源筛选"><option value="all">全部来源</option></select>
        <button type="button" class="ghost-btn" id="rvMaskBtn">🙈 遮中文自测</button>
        <button type="button" class="mode-btn" id="rvFlashBtn">⚡ 速刷模式</button>
      </div>
      <div id="rvFlashBox" hidden></div>
      <div id="rvListEl" style="display:flex;flex-direction:column;gap:8px;"></div>
    </section>
  </div>

  <div class="modal-backdrop" id="exportModal" hidden>
    <div class="modal-card">
      <div class="modal-head">
        <h3>📋 跨端状态变更清单（复制发给助手同步源文件）</h3>
        <button type="button" id="closeModalBtn" class="ghost-btn">✕ 关闭</button>
      </div>
      <textarea id="exportTextarea" class="modal-textarea" readonly></textarea>
      <div class="modal-foot">
        <span id="copyFeedback" style="font-size:12px; color:var(--green); font-weight:700; align-self:center; margin-right:auto;"></span>
        <button type="button" id="copyModalBtn" class="mode-btn">一键复制内容</button>
      </div>
    </div>
  </div>

  <script>${createSharedAudioClientScript({ manifestUrls: ['./audio/audio-manifest.json', './audio/checkin-audio-manifest.json'], defaultAccent: 'en-GB' })}</script>
  <script>${createSharedSyncMergeScript()}</script>
  <script>
    (function () {
      const READING_TOPIC_VOCAB_INLINE = /*__RTVOCAB_START__*/${JSON.stringify(READING_TOPIC_VOCAB).replace(/<\//g, '<\\/')}/*__RTVOCAB_END__*/;
      let readingTopicList = Array.isArray(READING_TOPIC_VOCAB_INLINE) ? READING_TOPIC_VOCAB_INLINE : null;
      const TOPIC_SEED_TS = 1733664000000;
      const TRAINER_STORAGE_KEY = 'ielts_trainer_v1_state';
      const SUPABASE_URL = 'https://snrbyxobrwalngkhhklo.supabase.co';
      const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNucmJ5eG9icndhbG5na2hoa2xvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NjY5ODMsImV4cCI6MjExMTQ0Mjk4M30.t0UtJj5PLU5295TjF-OgLkenLTBuEHrLuCcmpUiQvh0';
      const LEGACY_PUBLIC_SYNC_KEY = 'erbin2026';

      const listEl = document.getElementById('vocabList');
      let rows = Array.from(listEl.querySelectorAll('.vocab-row'));
      const rowById = new Map(rows.map(r => [r.getAttribute('data-id'), r]));
      const rowByLowerWord = new Map(rows.map(r => [String(r.getAttribute('data-word') || '').toLowerCase().trim(), r]));

      const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
      const searchEl = document.getElementById('vocabSearch');
      const selfTestBtn = document.getElementById('selfTestBtn');
      const shuffleBtn = document.getElementById('shuffleBtn');
      const expandAllBtn = document.getElementById('expandAllBtn');
      const exportJsonBtn = document.getElementById('exportJsonBtn');
      const importJsonBtn = document.getElementById('importJsonBtn');
      const importJsonInput = document.getElementById('importJsonInput');
      const exportBtn = document.getElementById('exportBtn');
      const resetStatusBtn = document.getElementById('resetStatusBtn');
      const visibleInfo = document.getElementById('visibleInfo');
      const vocabSyncPill = document.getElementById('vocabSyncPill');

      const exportModal = document.getElementById('exportModal');
      const exportTextarea = document.getElementById('exportTextarea');
      const copyModalBtn = document.getElementById('copyModalBtn');
      const closeModalBtn = document.getElementById('closeModalBtn');
      const copyFeedback = document.getElementById('copyFeedback');

      const TR_STATUS_ORDER = ['starred', 'forgotten', 'new', 'mastered'];
      const STATUS_RANK = { starred: 0, forgotten: 1, new: 2, mastered: 3 };
      const TEST_MODES = [
        { cls: '', label: '📖 正常模式（点击切自测）' },
        { cls: 'mode-mask-zh', label: '🙈 遮中文（阅读自测）' },
        { cls: 'mode-mask-en', label: '✍️ 遮英文+拼写（听力自测）' }
      ];

      let activeFilter = 'all';
      let testMode = 0;
      let isShuffled = false;
      let allExpanded = false;
      let cloudPushTimer = null;
      let lastCloudSyncAt = 0;
      let cloudSyncMode = 'local'; // 'local' | 'cloud' | 'busy' | 'warn'
      let pendingCloudPush = false;
      let hasPulledCloudOnce = false;
      let cloudSyncPromise = null;

      const READING_SRC_RE = /C\d+T\d+|阅读|语境/i;
      function makeRvId(w) {
        return 'rv_' + String(w || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      }

      function migrateReadingWordsOut(st) {
        if (!st || typeof st !== 'object') return false;
        if (!Array.isArray(st.readingVocab)) st.readingVocab = [];
        if (!st.readingVocabDeleted || typeof st.readingVocabDeleted !== 'object') st.readingVocabDeleted = {};
        const rvSet = new Set(st.readingVocab.map(x => String((x && x.word) || '').toLowerCase().trim()).filter(Boolean));
        const now = Date.now();
        let changed = false;
        const pushRv = (it, src) => {
          const w = String(it.word || '').trim();
          const lk = w.toLowerCase();
          if (!lk || rvSet.has(lk)) return;
          if (Number(st.readingVocabDeleted[lk] || 0) >= Number(it.addedAt || 0) && st.readingVocabDeleted[lk]) return;
          rvSet.add(lk);
          st.readingVocab.unshift({
            id: makeRvId(w), word: w, ipa: String(it.ipa || ''), pos: String(it.pos || ''),
            meaning: String(it.meaning || ''), source: String(it.source || src || '微短文阅读'),
            contextExplain: String(it.contextExplain || ''), collocation: String(it.collocation || ''),
            example_en: String(it.example_en || ''), example_zh: String(it.example_zh || ''),
            known: false, addedAt: Number(it.addedAt || now), updatedAt: now
          });
          changed = true;
        };
        if (Array.isArray(st.customVocab) && st.customVocab.length) {
          const keep = [];
          for (const it of st.customVocab) {
            if (!it || !it.word) continue;
            const lk = String(it.word).toLowerCase().trim();
            if (READING_SRC_RE.test(String(it.source || '')) || rvSet.has(lk) || st.readingVocabDeleted[lk]) {
              pushRv(it, it.source);
              const cvId = it.id || ('cv_' + lk.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
              if (st.statuses) delete st.statuses[cvId];
              if (st.statusMeta) delete st.statusMeta[cvId];
              changed = true;
            } else keep.push(it);
          }
          st.customVocab = keep;
        }
        if (Array.isArray(st.customNotebook) && st.customNotebook.length) {
          for (const it of st.customNotebook) if (it && it.word) pushRv(it, '微短文阅读');
          st.customNotebook = [];
          changed = true;
        }
        if (changed) {
          st.readingVocabUpdatedAt = Math.max(Number(st.readingVocabUpdatedAt || 0), now);
          st.vocabUpdatedAt = Math.max(Number(st.vocabUpdatedAt || 0), now);
          st.updatedAt = Math.max(Number(st.updatedAt || 0), now);
        }
        return changed;
      }

      function seedReadingTopicVocab(st, list) {
        if (!st || typeof st !== 'object' || !Array.isArray(list) || !list.length) return false;
        if (!Array.isArray(st.readingVocab)) st.readingVocab = [];
        if (!st.readingVocabDeleted || typeof st.readingVocabDeleted !== 'object') st.readingVocabDeleted = {};
        const rvSet = new Set(st.readingVocab.map(x => String((x && x.word) || '').toLowerCase().trim()).filter(Boolean));
        let added = false;
        for (const it of list) {
          if (!it || !it.word) continue;
          const w = String(it.word).trim();
          const lk = w.toLowerCase();
          if (!lk || rvSet.has(lk) || st.readingVocabDeleted[lk]) continue;
          rvSet.add(lk);
          st.readingVocab.push({
            id: makeRvId(w),
            word: w,
            ipa: String(it.ipa || ''),
            pos: String(it.pos || ''),
            meaning: String(it.meaning || ''),
            source: String(it.source || '阅读主题词汇'),
            contextExplain: '',
            collocation: '',
            example_en: '',
            example_zh: '',
            known: false,
            addedAt: TOPIC_SEED_TS,
            updatedAt: TOPIC_SEED_TS
          });
          added = true;
        }
        return added;
      }

      function readTrainerState() {
        let parsed = null;
        try {
          const raw = localStorage.getItem(TRAINER_STORAGE_KEY);
          if (raw) parsed = JSON.parse(raw);
        } catch (e) {}
        if (!parsed || typeof parsed !== 'object') parsed = {};
        if (!parsed.statuses || typeof parsed.statuses !== 'object') parsed.statuses = {};
        if (!parsed.wordStats || typeof parsed.wordStats !== 'object') parsed.wordStats = {};
        if (typeof parsed.syncKey !== 'string') parsed.syncKey = '';
        if (typeof parsed.updatedAt !== 'number') parsed.updatedAt = Number(parsed.updatedAt || 0);
        const migrated = migrateReadingWordsOut(parsed);
        const seeded = seedReadingTopicVocab(parsed, readingTopicList);
        if (migrated || seeded) {
          try { localStorage.setItem(TRAINER_STORAGE_KEY, JSON.stringify(parsed)); } catch (e) {}
        }
        return parsed;
      }

      function writeTrainerState(st) {
        try {
          localStorage.setItem(TRAINER_STORAGE_KEY, JSON.stringify(st));
        } catch (e) {}
      }

      function updateSyncPillUI(mode, text) {
        cloudSyncMode = mode;
        if (!vocabSyncPill) return;
        vocabSyncPill.classList.remove('sync-local', 'sync-cloud', 'sync-busy', 'sync-warn');
        vocabSyncPill.classList.add('sync-' + mode);
        vocabSyncPill.textContent = text;
      }

      function refreshSyncPillForState(st) {
        const key = String((st && st.syncKey) || '').trim();
        if (!key) {
          updateSyncPillUI('local', '🔄 已与03本地同步');
        } else if (key === LEGACY_PUBLIC_SYNC_KEY) {
          updateSyncPillUI('warn', '⚠️ 建议在03更换旧口令');
        } else if (cloudSyncMode === 'cloud') {
          updateSyncPillUI('cloud', '☁️ 与03云端已同步');
        } else if (cloudSyncMode === 'warn') {
          updateSyncPillUI('warn', '⚠️ 离线本地同步');
        } else {
          updateSyncPillUI('local', '🔄 已与03本地同步');
        }
      }

      function applyRowVisual(row, trStatus, stat) {
        const validTr = TR_STATUS_ORDER.includes(trStatus)
          ? trStatus
          : (row.getAttribute('data-default-tr-status') || 'mastered');
        const isStarred = validTr === 'starred';
        const domStatus = isStarred ? 'forgotten' : validTr;

        row.setAttribute('data-tr-status', validTr);
        row.setAttribute('data-status', domStatus);
        row.setAttribute('data-starred', isStarred ? '1' : '0');
        row.classList.remove('status-forgotten', 'status-new', 'status-mastered', 'is-starred');
        row.classList.add('status-' + domStatus);
        if (isStarred) row.classList.add('is-starred');

        const pill = row.querySelector('.status-pill');
        pill.classList.remove('st-forgotten', 'st-new', 'st-mastered');
        pill.classList.add('st-' + domStatus);
        pill.textContent = validTr === 'starred'
          ? '🔴 ☆重灾区'
          : (validTr === 'forgotten' ? '🔴 高频遗忘' : (validTr === 'new' ? '🟡 新词待背' : '🟢 已掌握'));

        const starBtn = row.querySelector('.star-btn');
        starBtn.classList.toggle('is-active', isStarred);
        starBtn.textContent = isStarred ? '★' : '☆';
        starBtn.setAttribute('aria-pressed', isStarred ? 'true' : 'false');

        const metaTag = row.querySelector('.sync-meta-tag');
        if (metaTag) {
          const s = stat && typeof stat === 'object' ? stat : null;
          metaTag.classList.remove('tag-due', 'tag-cool', 'tag-warn');
          if (validTr !== 'mastered' && s && Number(s.coolingUntil || 0) > 0) {
            if (Number(s.coolingUntil) <= Date.now()) {
              metaTag.textContent = '⏰ 待冷测';
              metaTag.classList.add('tag-due');
              metaTag.hidden = false;
            } else {
              metaTag.textContent = '🧊 冷静期';
              metaTag.classList.add('tag-cool');
              metaTag.hidden = false;
            }
          } else if (validTr === 'mastered' && s && Number(s.wrongStreak || 0) > 0) {
            metaTag.textContent = '🛡️ 复核中(' + Number(s.wrongStreak) + '/2)';
            metaTag.classList.add('tag-warn');
            metaTag.hidden = false;
          } else {
            metaTag.textContent = '';
            metaTag.hidden = true;
          }
        }
      }

      function sortRowsByStatus() {
        if (isShuffled) return;
        rows.sort((a, b) => {
          const ra = STATUS_RANK[a.getAttribute('data-tr-status')] ?? 3;
          const rb = STATUS_RANK[b.getAttribute('data-tr-status')] ?? 3;
          if (ra !== rb) return ra - rb;
          return Number(a.getAttribute('data-order')) - Number(b.getAttribute('data-order'));
        });
        const frag = document.createDocumentFragment();
        rows.forEach(r => frag.appendChild(r));
        listEl.appendChild(frag);
      }

      function updateCounts() {
        let st = 0, f = 0, n = 0, m = 0;
        rows.forEach(r => {
          const tr = r.getAttribute('data-tr-status');
          if (tr === 'starred') st++;
          else if (tr === 'forgotten') f++;
          else if (tr === 'new') n++;
          else m++;
        });
        const weak = st + f;
        document.querySelector('.cnt-all').textContent = rows.length;
        document.querySelector('.cnt-starred').textContent = st;
        document.querySelector('.cnt-forgotten').textContent = f;
        document.querySelector('.cnt-weak').textContent = weak;
        document.querySelector('.cnt-new').textContent = n;
        document.querySelector('.cnt-mastered').textContent = m;
        document.getElementById('kpiStarred').textContent = st;
        document.getElementById('kpiForgotten').textContent = f;
        document.getElementById('kpiNew').textContent = n;
        document.getElementById('kpiMastered').textContent = m;
      }

      function refreshIndices() {
        let n = 1;
        rows.forEach(r => {
          if (!r.classList.contains('is-hidden')) {
            r.querySelector('.row-idx').textContent = String(n++).padStart(3, '0');
          }
        });
      }

      let rvStatus = 'all';
      let rvSource = 'all';
      let rvMasked = false;
      let rvFlashOn = false;
      let rvFlashReveal = false;
      let rvFlashIdx = 0;

      function renderReadingVocabPanel(st) {
        const state = st || readTrainerState();
        const list = Array.isArray(state.readingVocab) ? state.readingVocab : [];
        document.querySelectorAll('.cnt-rvocab').forEach(el => { el.textContent = list.length; });
        const knownCnt = list.filter(x => x && x.known).length;
        const todoCnt = list.length - knownCnt;
        const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        setTxt('rvStAll', list.length);
        setTxt('rvStTodo', todoCnt);
        setTxt('rvStKnown', knownCnt);
        setTxt('rvSummaryLine', '共 ' + list.length + ' 词 · 待眼熟 ' + todoCnt);

        const srcSel = document.getElementById('rvSrcSel');
        if (srcSel) {
          const srcs = [...new Set(list.map(x => String((x && x.source) || '未分组')).filter(Boolean))];
          srcSel.innerHTML = '<option value="all">全部来源 (' + list.length + ')</option>' +
            srcs.map(s => '<option value="' + escDom(s) + '">' + escDom(s) + '</option>').join('');
          srcSel.value = srcs.includes(rvSource) ? rvSource : 'all';
          rvSource = srcSel.value;
        }
        const mBtn = document.getElementById('rvMaskBtn');
        if (mBtn) mBtn.textContent = rvMasked ? '👁️ 退出遮中文' : '🙈 遮中文自测';
        const fBtn = document.getElementById('rvFlashBtn');
        if (fBtn) fBtn.textContent = rvFlashOn ? '✕ 关闭速刷' : '⚡ 速刷模式';

        const q = searchEl.value.trim().toLowerCase();
        const filtered = list.filter(it => {
          if (!it || !it.word) return false;
          if (rvStatus === 'todo' && it.known) return false;
          if (rvStatus === 'known' && !it.known) return false;
          if (rvSource !== 'all' && String(it.source || '未分组') !== rvSource) return false;
          if (q && !(it.word + ' ' + (it.meaning || '') + ' ' + (it.source || '')).toLowerCase().includes(q)) return false;
          return true;
        });

        const flashBox = document.getElementById('rvFlashBox');
        if (flashBox) {
          if (!rvFlashOn) {
            flashBox.hidden = true;
            flashBox.innerHTML = '';
          } else {
            flashBox.hidden = false;
            const todoPool = filtered.filter(x => !x.known);
            const pool = todoPool.length ? todoPool : filtered;
            if (!pool.length) {
              flashBox.innerHTML = '<div class="rv-flash" style="color:var(--muted);">暂无可速刷的阅读生词</div>';
            } else {
              if (rvFlashIdx >= pool.length) rvFlashIdx = 0;
              const cur = pool[rvFlashIdx];
              flashBox.innerHTML =
                '<div class="rv-flash">' +
                  '<div style="font-size:12px;color:var(--muted);display:flex;justify-content:space-between;margin-bottom:6px;">' +
                    '<span>⚡ 看词知意速刷（' + (rvFlashIdx + 1) + ' / ' + pool.length + '）</span>' +
                    '<span>' + escDom(cur.source || '') + '</span>' +
                  '</div>' +
                  '<div style="font-family:var(--font-serif);font-size:26px;font-weight:800;color:var(--ink);">' + escDom(cur.word) + '</div>' +
                  '<div style="margin:4px 0 6px;display:flex;justify-content:center;gap:8px;align-items:center;">' +
                    (cur.ipa ? '<span style="font-family:var(--font-mono);font-size:12.5px;color:var(--muted);">' + escDom(cur.ipa) + '</span>' : '') +
                    (cur.pos ? '<span class="pos-tag">' + escDom(cur.pos) + '</span>' : '') +
                    '<button type="button" class="tts-btn" data-speak="' + escDom(cur.word) + '">🔊</button>' +
                  '</div>' +
                  '<div class="rv-flash-box" id="rvFlashInner">' +
                    (rvFlashReveal
                      ? '<div style="font-size:15.5px;font-weight:800;">' + escDom(cur.meaning || '（暂无释义）') + '</div>' +
                        (cur.contextExplain ? '<div style="font-size:12.5px;color:var(--indigo);margin-top:3px;">📍 ' + escDom(cur.contextExplain) + '</div>' : '')
                      : '<div style="text-align:center;color:var(--indigo);font-weight:700;">👀 点击揭晓中文意思</div>'
                    ) +
                  '</div>' +
                  '<div style="display:flex;justify-content:center;gap:10px;margin-top:10px;">' +
                    '<button type="button" class="ghost-btn" id="rvFlashOk" style="border-color:var(--green);color:var(--green);">✓ 认识（已眼熟）</button>' +
                    '<button type="button" class="ghost-btn" id="rvFlashNext">↻ 仍模糊（下一词）</button>' +
                  '</div>' +
                '</div>';
              document.getElementById('rvFlashInner').addEventListener('click', () => { rvFlashReveal = !rvFlashReveal; renderReadingVocabPanel(state); });
              document.getElementById('rvFlashOk').addEventListener('click', () => {
                rvFlashReveal = false;
                toggleRvKnown(cur.word, true);
              });
              document.getElementById('rvFlashNext').addEventListener('click', () => {
                rvFlashReveal = false;
                rvFlashIdx = (rvFlashIdx + 1) % pool.length;
                renderReadingVocabPanel(state);
              });
            }
          }
        }

        const listNode = document.getElementById('rvListEl');
        if (!listNode) return;
        if (!filtered.length) {
          listNode.innerHTML = '<div class="rv-row" style="justify-content:center;color:var(--muted);">暂无阅读生词；在阅读1精读网页或03微短文收录的词汇会自动汇总于此。</div>';
          return;
        }
        listNode.innerHTML = filtered.map((it, idx) => {
          return '<article class="rv-row' + (it.known ? ' is-known' : '') + (rvMasked ? ' is-masked' : '') + '">' +
            '<div style="min-width:0;flex:1;">' +
              '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:4px;">' +
                '<span class="row-idx">' + String(idx + 1).padStart(3, '0') + '</span>' +
                '<span class="word-text">' + escDom(it.word) + '</span>' +
                '<button type="button" class="tts-btn" data-speak="' + escDom(it.word) + '" title="朗读单词">🔊</button>' +
                (it.ipa ? '<span class="ipa-line" style="padding:0;">' + escDom(it.ipa) + '</span>' : '') +
                (it.pos ? '<span class="pos-tag">' + escDom(it.pos) + '</span>' : '') +
                (it.source ? '<span class="sync-meta-tag">' + escDom(it.source) + '</span>' : '') +
              '</div>' +
              (rvMasked ? '<span class="rv-mask-pill">🙈 点击看中文意思</span>' : '') +
              '<div class="rv-m-body">' +
                '<div class="meaning-text">' + escDom(it.meaning || '（暂无释义）') + '</div>' +
                (it.contextExplain ? '<div style="font-size:12.5px;color:var(--indigo);margin-top:2px;">📍 ' + escDom(it.contextExplain) + '</div>' : '') +
                (it.collocation ? '<div style="font-size:12.5px;color:var(--muted);margin-top:2px;">🔗 ' + escDom(it.collocation) + '</div>' : '') +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:5px;flex-shrink:0;">' +
              '<button type="button" class="ghost-btn" data-rvknown="' + escDom(it.word) + '" style="' + (it.known ? 'border-color:var(--green);color:var(--green);background:var(--green-soft);' : '') + '">' + (it.known ? '🟢 已眼熟' : '🟡 标为眼熟') + '</button>' +
              '<button type="button" class="ghost-btn" data-rvdel="' + escDom(it.word) + '">✕</button>' +
            '</div>' +
          '</article>';
        }).join('');
      }

      function toggleRvKnown(wordStr, forceVal) {
        const st = readTrainerState();
        if (!Array.isArray(st.readingVocab)) st.readingVocab = [];
        const lk = String(wordStr || '').toLowerCase().trim();
        const it = st.readingVocab.find(x => String(x.word || '').toLowerCase() === lk);
        if (!it) return;
        it.known = typeof forceVal === 'boolean' ? forceVal : !it.known;
        it.updatedAt = Date.now();
        st.readingVocabUpdatedAt = it.updatedAt;
        st.updatedAt = Math.max(Number(st.updatedAt || 0), it.updatedAt);
        writeTrainerState(st);
        renderReadingVocabPanel(st);
        pushCloudProgressFromVocab();
      }

      function removeRvWord(wordStr) {
        const st = readTrainerState();
        if (!Array.isArray(st.readingVocab)) st.readingVocab = [];
        if (!st.readingVocabDeleted || typeof st.readingVocabDeleted !== 'object') st.readingVocabDeleted = {};
        const lk = String(wordStr || '').toLowerCase().trim();
        st.readingVocab = st.readingVocab.filter(x => String(x.word || '').toLowerCase() !== lk);
        const now = Date.now();
        st.readingVocabDeleted[lk] = now;
        st.readingVocabUpdatedAt = now;
        st.updatedAt = Math.max(Number(st.updatedAt || 0), now);
        writeTrainerState(st);
        renderReadingVocabPanel(st);
        pushCloudProgressFromVocab();
      }

      function applyFilter() {
        const q = searchEl.value.trim().toLowerCase();
        const isRv = activeFilter === 'rvocab';
        const rvPanel = document.getElementById('readingVocabPanel');
        listEl.hidden = isRv;
        listEl.style.display = isRv ? 'none' : '';
        if (rvPanel) rvPanel.hidden = !isRv;
        if (isRv) {
          const st = readTrainerState();
          renderReadingVocabPanel(st);
          const cnt = Array.isArray(st.readingVocab) ? st.readingVocab.length : 0;
          visibleInfo.textContent = '📗 独立阅读生词本（共 ' + cnt + ' 词 · 看词知意即可）';
          return;
        }
        let vis = 0;
        rows.forEach(row => {
          const tr = row.getAttribute('data-tr-status');
          const matchFilter = activeFilter === 'all'
            ? true
            : (activeFilter === 'weak' ? (tr === 'starred' || tr === 'forgotten') : tr === activeFilter);
          const hay = (row.getAttribute('data-search') || '') + ' ' + row.textContent.toLowerCase();
          const matchSearch = !q || hay.includes(q);
          const show = matchFilter && matchSearch;
          row.classList.toggle('is-hidden', !show);
          if (show) vis++;
        });
        refreshIndices();
        visibleInfo.textContent = '当前显示 ' + vis + ' / ' + rows.length + ' 组词条';
      }

      function escDom(s) {
        return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      }

      function ensureCustomVocabRows(st) {
        const list = st && Array.isArray(st.customVocab) ? st.customVocab : [];
        if (!list.length) return;
        for (const item of list) {
          if (!item || !item.word) continue;
          const wText = String(item.word || '').trim();
          const lk = wText.toLowerCase();
          if (!lk || rowByLowerWord.has(lk)) continue;
          const cvId = String(item.id || ('cv_' + lk.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''))).trim();
          if (!cvId || rowById.has(cvId)) continue;
          const idx = rows.length;
          const mnemonic = item.source ? ('来源：' + item.source) : '阅读精读自动收录';
          const hasDetail = Boolean(mnemonic || item.collocation || item.example_en);
          const wrap = document.createElement('div');
          wrap.innerHTML =
            '<article class="vocab-row status-new" data-id="' + escDom(cvId) + '" data-word="' + escDom(wText) + '" data-order="' + idx + '" data-tr-status="new" data-default-tr-status="new" data-status="new" data-starred="0" data-answers="' + escDom(lk) + '" data-search="' + escDom((wText + ' ' + (item.meaning || '') + ' ' + (item.source || '')).toLowerCase()) + '">' +
              '<div class="row-main">' +
                '<div class="col-word">' +
                  '<div class="word-line">' +
                    '<span class="row-idx">' + String(idx + 1).padStart(3, '0') + '</span>' +
                    '<button type="button" class="star-btn" title="设为/取消 ☆ 重灾区置顶" aria-pressed="false">☆</button>' +
                    '<button type="button" class="status-pill st-new" title="点击循环切换掌握状态">🟡 新词待背</button>' +
                    '<span class="word-text">' + escDom(wText) + '</span>' +
                    '<button type="button" class="tts-btn" data-speak="' + escDom(wText) + '" title="朗读单词">🔊</button>' +
                    '<span class="pos-tag">' + escDom(item.pos || '') + '</span>' +
                    '<span class="sync-meta-tag" hidden></span>' +
                  '</div>' +
                  '<div class="ipa-line">' + escDom(item.ipa || '') + '</div>' +
                  '<div class="spell-box">' +
                    '<input type="text" class="spell-input" placeholder="听音/看中文拼写英文..." autocomplete="off" spellcheck="false" />' +
                    '<button type="button" class="spell-check-btn">核对</button>' +
                    '<button type="button" class="spell-reveal-btn">揭晓</button>' +
                    '<span class="spell-feedback"></span>' +
                  '</div>' +
                '</div>' +
                '<div class="col-meaning" title="遮中文模式下点击此词条揭晓中文释义">' +
                  '<div class="meaning-box">' +
                    '<span class="meaning-text">' + escDom(item.meaning || '阅读精读收录生词') + '</span>' +
                    '<span class="mask-hint">🙈 点击揭晓中文释义</span>' +
                  '</div>' +
                '</div>' +
                '<div class="col-actions">' +
                  (hasDetail ? '<button type="button" class="detail-toggle" aria-expanded="false">展开记忆/例句 ▾</button>' : '') +
                '</div>' +
              '</div>' +
              (hasDetail ? '<div class="row-details" hidden><div class="det-item"><span class="det-tag tag-mem">💡 记忆法</span><span>' + escDom(mnemonic) + '</span></div></div>' : '') +
            '</article>';
          const rowEl = wrap.firstElementChild;
          if (!rowEl) continue;
          listEl.appendChild(rowEl);
          rows.push(rowEl);
          rowById.set(cvId, rowEl);
          rowByLowerWord.set(lk, rowEl);
        }
      }

      function hydrateFromTrainerState(shouldSort = true) {
        const st = readTrainerState();
        const keepCv = new Set((Array.isArray(st.customVocab) ? st.customVocab : []).map(x => String(x.id || ('cv_' + String(x.word || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')))));
        for (let i = rows.length - 1; i >= 0; i--) {
          const r = rows[i];
          const id = r.getAttribute('data-id') || '';
          if (id.startsWith('cv_') && !keepCv.has(id)) {
            const lk = String(r.getAttribute('data-word') || '').toLowerCase().trim();
            r.remove();
            rows.splice(i, 1);
            rowById.delete(id);
            if (rowByLowerWord.get(lk) === r) rowByLowerWord.delete(lk);
          }
        }
        ensureCustomVocabRows(st);
        rows.forEach(row => {
          const id = row.getAttribute('data-id');
          const defTr = row.getAttribute('data-default-tr-status');
          const curTr = TR_STATUS_ORDER.includes(st.statuses[id]) ? st.statuses[id] : defTr;
          const stat = st.wordStats[id] || null;
          applyRowVisual(row, curTr, stat);
        });
        if (shouldSort && !isShuffled) sortRowsByStatus();
        updateCounts();
        renderReadingVocabPanel(st);
        applyFilter();
        refreshSyncPillForState(st);
      }

      async function pushCloudProgressFromVocab(immediate = false, opts = {}) {
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
        const st = readTrainerState();
        const syncKey = String(st.syncKey || '').trim();
        if (!syncKey) {
          updateSyncPillUI('local', '🔄 已与03本地同步');
          if (immediate) {
            visibleInfo.textContent = '🔒 当前为本地双向同步模式；如需多设备云同步，请先在「03_雅思综合实战训练台」绑定私人口令';
          }
          return;
        }
        if (cloudSyncPromise && !immediate && !opts.keepalive) {
          pendingCloudPush = true;
          return cloudSyncPromise;
        }
        const run = (async () => {
          updateSyncPillUI('busy', '⏳ 云端同步中...');
          const syncApi = window.__IELTS_SYNC__;
          try {
            let current = readTrainerState();
            const ts = current.updatedAt || Date.now();
            current.updatedAt = ts;
            current.vocabUpdatedAt = Number(current.vocabUpdatedAt || ts);
            writeTrainerState(current);

            if (!opts.forceOverwrite && syncApi && (!hasPulledCloudOnce || immediate || Date.now() - lastCloudSyncAt > 10000)) {
              const pullRes = await syncApi.fetchCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey);
              if (pullRes.ok) {
                hasPulledCloudOnce = true;
                if (pullRes.found && pullRes.remote) {
                  const merged = syncApi.mergeStates(current, pullRes.remote);
                  if (syncApi.statesDiffer(current, merged)) {
                    current = merged;
                    writeTrainerState(current);
                    hydrateFromTrainerState(true);
                  }
                }
              }
            }

            const up = syncApi
              ? await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, current, current.updatedAt || Date.now(), { keepalive: Boolean(opts.keepalive) })
              : { ok: false, error: 'Sync client unavailable' };
            if (!up.ok) throw new Error(up.error || ('HTTP ' + up.status));

            pendingCloudPush = false;
            hasPulledCloudOnce = true;
            lastCloudSyncAt = Date.now();
            if (syncKey === LEGACY_PUBLIC_SYNC_KEY) {
              updateSyncPillUI('warn', '⚠️ 建议在03更换旧口令');
            } else {
              updateSyncPillUI('cloud', '☁️ 与03云端已同步');
            }
          } catch (err) {
            pendingCloudPush = true;
            updateSyncPillUI('warn', '⚠️ 待重传（离线保留）');
          }
        })();
        cloudSyncPromise = run;
        try { return await run; } finally { if (cloudSyncPromise === run) cloudSyncPromise = null; }
      }

      async function pullCloudProgressFromVocab(opts = {}) {
        const silent = opts.silent !== false;
        const force = Boolean(opts.force);
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
        const localState = readTrainerState();
        const syncKey = String(localState.syncKey || '').trim();
        if (!syncKey) {
          updateSyncPillUI('local', '🔄 已与03本地同步');
          if (!silent) {
            visibleInfo.textContent = '🔒 当前已与 03 实训台本地实时同步（未绑定云口令时仅本地保存，可在 03 右上角配置私人口令开启三端云同步）';
          }
          return;
        }
        if (cloudSyncPromise && !force) return cloudSyncPromise;
        const run = (async () => {
          updateSyncPillUI('busy', '⏳ 同步中...');
          const syncApi = window.__IELTS_SYNC__;
          try {
            const res = await syncApi.fetchCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey);
            if (!res.ok) throw new Error(res.error || ('HTTP ' + res.status));
            hasPulledCloudOnce = true;

            const latestLocal = readTrainerState();
            if (res.found && res.remote) {
              const remote = res.remote;
              const merged = force
                ? { ...latestLocal, ...remote, syncKey, updatedAt: res.remoteTs, cleanSlateV2: Boolean(remote.cleanSlateV2) }
                : syncApi.mergeStates(latestLocal, remote);
              const localChanged = force || syncApi.statesDiffer(latestLocal, merged);
              const remoteNeedsPush = !force && (pendingCloudPush || !remote.cleanSlateV2 || syncApi.statesDiffer(remote, merged));

              if (localChanged) {
                writeTrainerState(merged);
                hydrateFromTrainerState(true);
              }
              if (remoteNeedsPush) {
                const up = await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, merged, merged.updatedAt || Date.now(), { keepalive: false });
                if (!up.ok) {
                  pendingCloudPush = true;
                  throw new Error(up.error || ('HTTP ' + up.status));
                }
                pendingCloudPush = false;
              }
              if (!silent) visibleInfo.textContent = '☁️ 已从云端拉取最新 02/03 同步状态';
            } else if (pendingCloudPush || Number(latestLocal.updatedAt || 0) > 0 || Object.keys(latestLocal.statuses || {}).length > 0) {
              const up = await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, latestLocal, latestLocal.updatedAt || Date.now(), { keepalive: false });
              if (!up.ok) {
                pendingCloudPush = true;
                throw new Error(up.error || ('HTTP ' + up.status));
              }
              pendingCloudPush = false;
              if (!silent) visibleInfo.textContent = '☁️ 云端与本地已是最新同步状态';
            }

            lastCloudSyncAt = Date.now();
            if (syncKey === LEGACY_PUBLIC_SYNC_KEY) {
              updateSyncPillUI('warn', '⚠️ 建议在03更换旧口令');
            } else {
              updateSyncPillUI('cloud', '☁️ 与03云端已同步');
            }
          } catch (err) {
            updateSyncPillUI('warn', pendingCloudPush ? '⚠️ 待重传（离线保留）' : '⚠️ 离线本地同步');
            if (!silent) visibleInfo.textContent = '⚠️ 无法连接云端，当前仍保持与 03 本地实时同步';
          }
        })();
        cloudSyncPromise = run;
        try { return await run; } finally { if (cloudSyncPromise === run) cloudSyncPromise = null; }
      }

      function persistChangesToTrainer(changedRows) {
        const st = readTrainerState();
        const now = Date.now();
        if (!st.statusMeta || typeof st.statusMeta !== 'object') st.statusMeta = {};
        for (const row of changedRows) {
          const id = row.getAttribute('data-id');
          const curTr = row.getAttribute('data-tr-status');
          const defTr = row.getAttribute('data-default-tr-status');
          if (curTr === defTr) {
            delete st.statuses[id];
          } else {
            st.statuses[id] = curTr;
          }
          st.statusMeta[id] = now;
          delete st.wordStats[id];
        }
        st.cleanSlateV2 = true;
        st.updatedAt = now;
        st.vocabUpdatedAt = now;
        pendingCloudPush = true;
        writeTrainerState(st);
        clearTimeout(cloudPushTimer);
        if (String(st.syncKey || '').trim()) {
          cloudPushTimer = setTimeout(() => { pushCloudProgressFromVocab(false); }, 350);
        } else {
          updateSyncPillUI('local', '🔄 已与03本地同步');
        }
      }

      // TTS Speech Synthesis (iOS-Safe + Cached Voices + Async Dispatch)
      let activeTtsBtn = null;
      let cachedVoices = [];
      let speakSeq = 0;
      let speakDispatchTimer = null;
      let lastSpeakClickAt = 0;

      function refreshVoices() {
        if (!('speechSynthesis' in window)) return [];
        try {
          const list = window.speechSynthesis.getVoices();
          if (Array.isArray(list) && list.length) cachedVoices = list;
        } catch (e) {}
        return cachedVoices;
      }

      function getCachedVoices() {
        return cachedVoices.length ? cachedVoices : refreshVoices();
      }

      if ('speechSynthesis' in window) {
        refreshVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
          window.speechSynthesis.onvoiceschanged = refreshVoices;
        }
        if (typeof window.speechSynthesis.addEventListener === 'function') {
          window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
        }
      }

      function cleanSpeechText(raw) {
        return String(raw || '')
          .replace(/\\*\\*/g, '')
          .replace(/^\\s*Q\\d+\\s*[:：.)\\-]?\\s*/i, '')
          .replace(/[\\r\\n]+/g, ' ')
          .replace(/\\s+/g, ' ')
          .trim();
      }

      function splitLongSpeechChunks(text, maxLen = 220) {
        if (text.length <= maxLen) return [text];
        const sentences = text.match(/[^.!?]+[.!?]+(?:\\s+|$)|[^.!?]+$/g) || [text];
        const chunks = [];
        let buf = '';
        for (const rawSeg of sentences) {
          const seg = rawSeg.trim();
          if (!seg) continue;
          if (!buf) {
            buf = seg;
          } else if (buf.length + 1 + seg.length <= maxLen) {
            buf += ' ' + seg;
          } else {
            chunks.push(buf);
            buf = seg;
          }
        }
        if (buf) chunks.push(buf);
        return chunks.length ? chunks : [text];
      }

      function pickBestVoice(voices) {
        if (!Array.isArray(voices) || !voices.length) return null;
        let best = null;
        let bestScore = -Infinity;
        for (const v of voices) {
          const lang = (v.lang || '').replace(/_/g, '-').toLowerCase();
          if (!(lang === 'en' || lang.startsWith('en-'))) continue;
          const name = v.name || '';
          let score = 0;
          if (lang === 'en-gb') score += 120;
          else if (lang === 'en-us') score += 80;
          else score += 30;
          if (/natural|neural|online|google/i.test(name)) score += 60;
          if (/enhanced|premium/i.test(name)) score += 50;
          if (/serena|daniel|arthur|martha|samantha|ava|allison|libby|sonia|ryan|jenny|aria/i.test(name)) score += 35;
          if (/compact/i.test(name)) score -= 15;
          if (score > bestScore) {
            bestScore = score;
            best = v;
          }
        }
        return best;
      }

      function setBtnSpeakingVisual(btn) {
        if (!btn) return;
        btn.classList.add('speaking');
        if (btn.dataset.origLabel === undefined) {
          btn.dataset.origLabel = btn.textContent;
        }
        btn.textContent = btn.dataset.origLabel.trim() === '🔊' ? '🔊...' : '🔊 朗读中...';
      }

      function clearBtnSpeakingVisual(btn) {
        if (!btn) return;
        btn.classList.remove('speaking');
        if (btn.dataset.origLabel !== undefined) {
          btn.textContent = btn.dataset.origLabel;
          delete btn.dataset.origLabel;
        }
      }

      function speakText(text, btn) {
        if (window.IeltsAudio && typeof window.IeltsAudio.play === 'function') {
          window.IeltsAudio.play(text, { rate: 1.0, btn, accent: 'en-GB' });
          return;
        }
        if (!('speechSynthesis' in window)) {
          alert('当前浏览器不支持原生 speechSynthesis 语音朗读');
          return;
        }
        const cleanText = cleanSpeechText(text);
        if (!cleanText) return;
        const seq = ++speakSeq;
        clearTimeout(speakDispatchTimer);
        if (activeTtsBtn) clearBtnSpeakingVisual(activeTtsBtn);
        activeTtsBtn = btn || null;
        setBtnSpeakingVisual(btn);

        function finishSpeaking() {
          if (seq !== speakSeq) return;
          window._activeUtterance = null;
          clearBtnSpeakingVisual(btn);
          if (activeTtsBtn === btn) activeTtsBtn = null;
        }

        speakDispatchTimer = setTimeout(() => {
          if (seq !== speakSeq) return;
          try {
            window.speechSynthesis.cancel();
            if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          } catch (e) {}

          const voices = getCachedVoices();
          const voice = pickBestVoice(voices);
          const chunks = splitLongSpeechChunks(cleanText, 220);

          function playChunk(idx) {
            if (seq !== speakSeq) return;
            const rawChunk = chunks[idx];
            if (!rawChunk) {
              finishSpeaking();
              return;
            }
            const spokenChunk = /\\s/.test(rawChunk) ? rawChunk : rawChunk + '.';
            const utter = new SpeechSynthesisUtterance(spokenChunk);
            window._activeUtterance = utter;
            if (voice) {
              utter.voice = voice;
              utter.lang = voice.lang || 'en-GB';
            } else {
              utter.lang = 'en-GB';
            }
            utter.rate = 0.92;
            utter.onend = () => {
              if (seq !== speakSeq) return;
              if (idx + 1 < chunks.length) {
                playChunk(idx + 1);
              } else {
                finishSpeaking();
              }
            };
            utter.onerror = () => finishSpeaking();
            try {
              window.speechSynthesis.resume();
              window.speechSynthesis.speak(utter);
            } catch (e) {
              finishSpeaking();
            }
          }

          playChunk(0);
        }, 30);
      }

      document.addEventListener('click', e => {
        const ttsBtn = e.target.closest('.tts-btn, [data-speak]');
        if (!ttsBtn) return;
        e.stopPropagation();
        const now = Date.now();
        if (now - lastSpeakClickAt < 250) return;
        lastSpeakClickAt = now;
        speakText(ttsBtn.getAttribute('data-speak') || '', ttsBtn);
      });

      if (vocabSyncPill) {
        vocabSyncPill.addEventListener('click', () => {
          hydrateFromTrainerState(true);
          pullCloudProgressFromVocab({ silent: false, force: true });
        });
      }

      // Filter buttons
      filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          filterBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeFilter = btn.getAttribute('data-filter');
          if (!isShuffled) sortRowsByStatus();
          applyFilter();
        });
      });

      searchEl.addEventListener('input', applyFilter);

      const rvPanelNode = document.getElementById('readingVocabPanel');
      if (rvPanelNode) {
        rvPanelNode.addEventListener('click', e => {
          const stBtn = e.target.closest('[data-rvstat]');
          if (stBtn) {
            rvStatus = stBtn.getAttribute('data-rvstat');
            rvFlashIdx = 0;
            renderReadingVocabPanel();
            return;
          }
          if (e.target.closest('#rvMaskBtn')) { rvMasked = !rvMasked; renderReadingVocabPanel(); return; }
          if (e.target.closest('#rvFlashBtn')) { rvFlashOn = !rvFlashOn; rvFlashReveal = false; renderReadingVocabPanel(); return; }
          const kBtn = e.target.closest('[data-rvknown]');
          if (kBtn) { toggleRvKnown(kBtn.getAttribute('data-rvknown')); return; }
          const dBtn = e.target.closest('[data-rvdel]');
          if (dBtn) { removeRvWord(dBtn.getAttribute('data-rvdel')); return; }
          const row = e.target.closest('.rv-row');
          if (row && rvMasked) row.classList.toggle('is-revealed');
        });
        const srcSelNode = document.getElementById('rvSrcSel');
        if (srcSelNode) srcSelNode.addEventListener('change', e => { rvSource = e.target.value; rvFlashIdx = 0; renderReadingVocabPanel(); });
      }

      // 3-State Self-Test Toggle
      selfTestBtn.addEventListener('click', () => {
        testMode = (testMode + 1) % TEST_MODES.length;
        document.body.classList.remove('mode-mask-zh', 'mode-mask-en');
        selfTestBtn.classList.remove('mode-1', 'mode-2');
        if (testMode > 0) {
          document.body.classList.add(TEST_MODES[testMode].cls);
          selfTestBtn.classList.add('mode-' + testMode);
        }
        selfTestBtn.textContent = TEST_MODES[testMode].label;
        rows.forEach(r => r.classList.remove('revealed', 'spell-revealed'));
      });

      // Shuffle / Restore Order
      shuffleBtn.addEventListener('click', () => {
        if (!isShuffled) {
          for (let i = rows.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [rows[i], rows[j]] = [rows[j], rows[i]];
          }
          isShuffled = true;
          shuffleBtn.textContent = '↩ 恢复状态排序';
          shuffleBtn.classList.add('is-active');
          const frag = document.createDocumentFragment();
          rows.forEach(r => frag.appendChild(r));
          listEl.appendChild(frag);
        } else {
          isShuffled = false;
          shuffleBtn.textContent = '🔀 乱序洗牌';
          shuffleBtn.classList.remove('is-active');
          sortRowsByStatus();
        }
        refreshIndices();
      });

      // Expand / Collapse all visible details
      expandAllBtn.addEventListener('click', () => {
        allExpanded = !allExpanded;
        expandAllBtn.textContent = allExpanded ? '折叠例句/记忆法' : '展开例句/记忆法';
        rows.forEach(r => {
          if (r.classList.contains('is-hidden')) return;
          const det = r.querySelector('.row-details');
          const btn = r.querySelector('.detail-toggle');
          if (det && btn) {
            det.hidden = !allExpanded;
            btn.setAttribute('aria-expanded', allExpanded ? 'true' : 'false');
            btn.textContent = allExpanded ? '收起详情 ▴' : '展开记忆/例句 ▾';
          }
        });
      });

      // Spelling check helper
      function checkSpelling(row) {
        const input = row.querySelector('.spell-input');
        const fb = row.querySelector('.spell-feedback');
        const userVal = input.value.trim().toLowerCase().replace(/[’']/g, "'").replace(/\\s+/g, ' ');
        if (!userVal) return;
        const accepted = (row.getAttribute('data-answers') || '').split('||').map(s => s.replace(/[’']/g, "'"));
        const isOk = accepted.some(a => a === userVal);
        input.classList.remove('ok', 'err');
        if (isOk) {
          input.classList.add('ok');
          fb.textContent = '✅ 拼写正确';
          fb.style.color = '#065f46';
          row.classList.add('spell-revealed');
        } else {
          input.classList.add('err');
          fb.textContent = '❌ 再听一遍或点揭晓';
          fb.style.color = '#9f1239';
        }
      }

      // Export status changes
      exportBtn.addEventListener('click', async () => {
        const changed = [];
        rows.forEach(r => {
          const curTr = r.getAttribute('data-tr-status');
          const defTr = r.getAttribute('data-default-tr-status');
          if (curTr !== defTr) {
            changed.push({
              word: r.getAttribute('data-word'),
              from: defTr,
              to: curTr
            });
          }
        });

        let report = '';
        if (!changed.length) {
          report = '当前暂无手动或训练变更的词条状态（全部与源文件一致）。';
        } else {
          const mapName = {
            starred: '🔴 ☆重灾区',
            forgotten: '🔴 高频遗忘',
            new: '🟡 新词待背',
            mastered: '🟢 已掌握'
          };
          const lines = [
            '# 雅思动态词汇本 · 状态变更同步清单（' + new Date().toLocaleString() + '）',
            '共修改 ' + changed.length + ' 项（已与 03 实训台同步）：',
            ''
          ];
          changed.forEach((c, i) => {
            lines.push((i + 1) + '. \\x60' + c.word + '\\x60 → ' + mapName[c.to] + '（原：' + mapName[c.from] + '）');
          });
          report = lines.join('\\n');
        }

        exportTextarea.value = report;
        copyFeedback.textContent = '';
        exportModal.hidden = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(report);
            copyFeedback.textContent = '✔ 已自动复制到剪贴板！';
          } catch (e) {}
        }
      });

      copyModalBtn.addEventListener('click', async () => {
        exportTextarea.select();
        try {
          await navigator.clipboard.writeText(exportTextarea.value);
          copyFeedback.textContent = '✔ 已复制！';
        } catch (e) {
          document.execCommand('copy');
          copyFeedback.textContent = '✔ 已复制！';
        }
      });

      closeModalBtn.addEventListener('click', () => { exportModal.hidden = true; });
      exportModal.addEventListener('click', e => {
        if (e.target === exportModal) exportModal.hidden = true;
      });

      // Safe Reset (resets statuses & wordStats across 02 and 03 without erasing syncKey/notebook/reading/AI)
      resetStatusBtn.addEventListener('click', () => {
        if (!confirm('确定要重置全部单词的掌握状态吗？\\n\\n这会同步重置 02 词汇本与 03 训练台的单词状态和复核统计（不会清除云同步口令、生词本、阅读记录或 AI 配置）。')) {
          return;
        }
        const st = readTrainerState();
        const nowReset = Date.now();
        st.statuses = {};
        st.statusMeta = {};
        for (const r of rows) {
          const rid = r.getAttribute('data-id');
          if (rid) st.statusMeta[rid] = nowReset;
        }
        st.wordStats = {};
        st.cleanSlateV2 = true;
        st.updatedAt = nowReset;
        st.vocabUpdatedAt = nowReset;
        pendingCloudPush = true;
        writeTrainerState(st);

        rows.forEach(r => {
          r.classList.remove('revealed', 'spell-revealed');
          const inp = r.querySelector('.spell-input');
          const fb = r.querySelector('.spell-feedback');
          if (inp) { inp.value = ''; inp.classList.remove('ok', 'err'); }
          if (fb) fb.textContent = '';
        });
        if (isShuffled) {
          isShuffled = false;
          shuffleBtn.textContent = '🔀 乱序洗牌';
          shuffleBtn.classList.remove('is-active');
        }
        hydrateFromTrainerState(true);
        if (String(st.syncKey || '').trim()) {
          pushCloudProgressFromVocab(false);
        }
        visibleInfo.textContent = '↺ 已重置所有词条为初始状态（已同步至 03 实训台）';
      });

      // Export full progress JSON (compatible with both 02 and 03)
      exportJsonBtn.addEventListener('click', () => {
        const wordsMap = {};
        const statusesMap = {};
        rows.forEach(r => {
          const id = r.getAttribute('data-id');
          const w = r.getAttribute('data-word');
          const tr = r.getAttribute('data-tr-status');
          const defTr = r.getAttribute('data-default-tr-status');
          const domSt = tr === 'starred' ? 'forgotten' : tr;
          wordsMap[w] = {
            status: domSt,
            starred: tr === 'starred',
            trStatus: tr
          };
          if (tr !== defTr) {
            statusesMap[id] = tr;
          }
        });
        const payload = {
          version: 2,
          app: 'ielts_vocab_v2',
          updatedAt: new Date().toISOString(),
          totalWords: rows.length,
          statuses: statusesMap,
          words: wordsMap
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ielts_progress.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        visibleInfo.textContent = '💾 已导出 ielts_progress.json（共 ' + rows.length + ' 词，兼容 02/03 双端导入）';
      });

      // Import progress JSON (supports both 02 words-map and 03 trainer state formats)
      importJsonBtn.addEventListener('click', () => {
        importJsonInput.value = '';
        importJsonInput.click();
      });

      importJsonInput.addEventListener('change', () => {
        const file = importJsonInput.files && importJsonInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(String(reader.result || '{}'));
            const st = readTrainerState();
            let restored = 0;

            const trainerStatuses = (data && data.state && typeof data.state.statuses === 'object')
              ? data.state.statuses
              : ((data && typeof data.statuses === 'object') ? data.statuses : null);

            if (trainerStatuses && (!data.words || data.app === 'ielts_trainer_v1')) {
              const incomingWordStats = (data.state && typeof data.state.wordStats === 'object')
                ? data.state.wordStats
                : ((data && typeof data.wordStats === 'object') ? data.wordStats : null);
              st.statuses = {};
              for (const [id, val] of Object.entries(trainerStatuses)) {
                if (rowById.has(id) && TR_STATUS_ORDER.includes(val)) {
                  const row = rowById.get(id);
                  if (val !== row.getAttribute('data-default-tr-status')) {
                    st.statuses[id] = val;
                  }
                  restored++;
                }
              }
              if (incomingWordStats) {
                st.wordStats = { ...incomingWordStats };
              }
              if (restored === 0 && Object.keys(trainerStatuses).length === 0) {
                restored = rows.length;
              }
            } else {
              const wordsObj = data && typeof data.words === 'object' ? data.words : data;
              if (!wordsObj || typeof wordsObj !== 'object') {
                throw new Error('JSON 格式无效');
              }
              const lookup = new Map();
              Object.keys(wordsObj).forEach(k => {
                lookup.set(String(k).toLowerCase().trim(), wordsObj[k]);
              });
              rows.forEach(r => {
                const key = (r.getAttribute('data-word') || '').toLowerCase().trim();
                const rec = lookup.get(key);
                if (!rec || typeof rec !== 'object') return;
                let tr = rec.trStatus;
                if (!TR_STATUS_ORDER.includes(tr)) {
                  if (rec.starred && (rec.status === 'forgotten' || rec.status === 'starred' || !rec.status)) {
                    tr = 'starred';
                  } else if (TR_STATUS_ORDER.includes(rec.status)) {
                    tr = rec.status;
                  }
                }
                if (TR_STATUS_ORDER.includes(tr)) {
                  const id = r.getAttribute('data-id');
                  const defTr = r.getAttribute('data-default-tr-status');
                  if (tr === defTr) delete st.statuses[id];
                  else st.statuses[id] = tr;
                  delete st.wordStats[id];
                  restored++;
                }
              });
            }

            if (!restored) {
              throw new Error('未识别到有效词条状态字段');
            }

            const nowImp = Date.now();
            if (!st.statusMeta || typeof st.statusMeta !== 'object') st.statusMeta = {};
            for (const wid of Object.keys(st.statuses || {})) {
              st.statusMeta[wid] = nowImp;
            }
            st.cleanSlateV2 = true;
            st.updatedAt = nowImp;
            st.vocabUpdatedAt = nowImp;
            pendingCloudPush = true;
            writeTrainerState(st);
            hydrateFromTrainerState(true);
            if (String(st.syncKey || '').trim()) {
              pushCloudProgressFromVocab(true, { forceOverwrite: true });
            }
            visibleInfo.textContent = '📥 已导入 ' + file.name + '，成功恢复 ' + restored + ' 条状态并同步至 03 实训台';
          } catch (err) {
            alert('导入失败：请确认选择的是有效的 ielts_progress.json 文件（' + err.message + '）');
          }
        };
        reader.readAsText(file, 'utf-8');
      });

      // Row delegated interactions
      listEl.addEventListener('click', e => {
        const row = e.target.closest('.vocab-row');
        if (!row) return;

        // TTS speak handled via global document click delegation
        if (e.target.closest('.tts-btn, [data-speak]')) return;

        // Star toggle (starred <-> forgotten)
        if (e.target.closest('.star-btn')) {
          e.stopPropagation();
          const curTr = row.getAttribute('data-tr-status');
          const nextTr = curTr === 'starred' ? 'forgotten' : 'starred';
          applyRowVisual(row, nextTr, null);
          persistChangesToTrainer([row]);
          updateCounts();
          applyFilter();
          return;
        }

        // Status pill cycle: starred -> forgotten -> new -> mastered
        if (e.target.closest('.status-pill')) {
          e.stopPropagation();
          const curTr = row.getAttribute('data-tr-status');
          const nextTr = TR_STATUS_ORDER[(TR_STATUS_ORDER.indexOf(curTr) + 1) % TR_STATUS_ORDER.length];
          applyRowVisual(row, nextTr, null);
          persistChangesToTrainer([row]);
          updateCounts();
          applyFilter();
          return;
        }

        // Spelling check / reveal
        if (e.target.closest('.spell-check-btn')) {
          e.stopPropagation();
          checkSpelling(row);
          return;
        }
        if (e.target.closest('.spell-reveal-btn')) {
          e.stopPropagation();
          const revealed = row.classList.toggle('spell-revealed');
          e.target.textContent = revealed ? '隐藏' : '揭晓';
          return;
        }
        if (e.target.closest('.spell-input')) {
          e.stopPropagation();
          return;
        }

        // Detail expand/collapse
        const detBtn = e.target.closest('.detail-toggle');
        if (detBtn) {
          e.stopPropagation();
          const det = row.querySelector('.row-details');
          if (det) {
            const willOpen = det.hidden;
            det.hidden = !willOpen;
            detBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            detBtn.textContent = willOpen ? '收起详情 ▴' : '展开记忆/例句 ▾';
          }
          return;
        }

        // Mode 1: click row to toggle Chinese meaning
        if (document.body.classList.contains('mode-mask-zh')) {
          row.classList.toggle('revealed');
        }
      });

      listEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.target.classList.contains('spell-input')) {
          e.preventDefault();
          const row = e.target.closest('.vocab-row');
          if (row) checkSpelling(row);
        }
      });

      function triggerVocabForegroundSync() {
        hydrateFromTrainerState(true);
        const st = readTrainerState();
        if (!String(st.syncKey || '').trim()) return;
        if (pendingCloudPush) pushCloudProgressFromVocab(false);
        else if (Date.now() - lastCloudSyncAt > 4000) pullCloudProgressFromVocab({ silent: true });
      }

      // Live cross-tab & bfcache & cloud sync listeners
      window.addEventListener('storage', e => {
        if (e.key === TRAINER_STORAGE_KEY) {
          hydrateFromTrainerState(true);
        }
      });
      window.addEventListener('pageshow', triggerVocabForegroundSync);
      window.addEventListener('focus', triggerVocabForegroundSync);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          const st = readTrainerState();
          if (pendingCloudPush && String(st.syncKey || '').trim()) {
            clearTimeout(cloudPushTimer);
            pushCloudProgressFromVocab(false, { keepalive: true });
          }
        } else {
          triggerVocabForegroundSync();
        }
      });
      window.addEventListener('pagehide', () => {
        const st = readTrainerState();
        if (pendingCloudPush && String(st.syncKey || '').trim()) {
          clearTimeout(cloudPushTimer);
          pushCloudProgressFromVocab(false, { keepalive: true });
        }
      });
      window.addEventListener('online', () => {
        const st = readTrainerState();
        if (!String(st.syncKey || '').trim()) return;
        if (pendingCloudPush) pushCloudProgressFromVocab(false);
        else pullCloudProgressFromVocab({ silent: true });
      });
      setInterval(() => {
        const st = readTrainerState();
        if (document.hidden || !String(st.syncKey || '').trim()) return;
        if (pendingCloudPush) pushCloudProgressFromVocab(false);
        else if (Date.now() - lastCloudSyncAt > 20000) pullCloudProgressFromVocab({ silent: true });
      }, 25000);

      hydrateFromTrainerState(true);
      if (!readingTopicList && typeof fetch === 'function') {
        fetch('./data/reading-topic-vocab.json')
          .then(r => (r && r.ok ? r.json() : null))
          .then(data => {
            if (!Array.isArray(data) || !data.length) return;
            readingTopicList = data;
            hydrateFromTrainerState(false);
          })
          .catch(() => {});
      }
      pullCloudProgressFromVocab({ silent: true });
    })();
  </script>
</body>
</html>
`;

fs.mkdirSync(path.dirname(DIST_OUT), { recursive: true });
fs.writeFileSync(DIST_OUT, html, 'utf-8');
fs.writeFileSync(ROOT_OUT, html, 'utf-8');
console.log(`✔ Built 02_雅思动态词汇本.html (Total: ${counts.all} | ☆Starred: ${counts.starred} | 🔴Forgotten: ${counts.forgotten} | 🟡New: ${counts.new} | 🟢Mastered: ${counts.mastered})`);
console.log(`  - ${ROOT_OUT}`);
console.log(`  - ${DIST_OUT}`);
