import fs from 'node:fs';
import path from 'node:path';
import { GRAMMAR_TOPICS } from '../data/grammar-system.js';
import {
  GRAMMAR_TASKS,
  PARAPHRASE_BANK,
  PARAGRAPH_TASKS,
  SPEAKING_CARDS
} from '../data/trainer-data.js';
import { PAIR_EXPLANATIONS, EXTERNAL_SYNONYM_HINTS } from '../data/confusion-explanations.js';
import { LISTENING_DRILLS } from '../data/listening-drills.js';
import { READING_PASSAGES } from '../data/reading-passages.js';
import { buildUnifiedVocabEntries } from './vocab-dataset.mjs';
import { createSharedSyncMergeScript } from './sync-client.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE_ROOT = path.resolve(ROOT, '..');
const DIST_OUT = path.join(ROOT, 'dist', '03_雅思综合实战训练台.html');
const ROOT_OUT = path.join(WORKSPACE_ROOT, '03_雅思综合实战训练台.html');
const READING_TOPIC_VOCAB = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'reading-topic-vocab.json'), 'utf8'));

async function buildTrainerDataset() {
  const entries = await buildUnifiedVocabEntries();

  for (const e of entries) {
    e.status = 'new';
    e.defaultStatus = 'new';
  }

  // Build-time Relation Graph (synonyms, confusables, family, antonyms, topicLinks)
  const relationSets = new Map();
  for (const e of entries) {
    relationSets.set(e.word.toLowerCase(), {
      synonyms: new Set(),
      confusables: new Set(),
      family: new Set(),
      antonyms: new Set(),
      topicLinks: new Set()
    });
  }

  function addRelEdge(wordA, bucket, wordB) {
    const a = String(wordA || '').toLowerCase().trim();
    const b = String(wordB || '').toLowerCase().trim();
    if (!a || !b || a === b) return;
    const setA = relationSets.get(a);
    if (setA && setA[bucket]) setA[bucket].add(b);
    const setB = relationSets.get(b);
    if (setB && setB[bucket]) setB[bucket].add(a);
  }

  function extractEnglishTerms(text) {
    const cleaned = String(text || '')
      .replace(/（[^）]*）/g, ' ')
      .replace(/\([^)]*\)/g, ' ');
    const tokens = [];
    for (const seg of cleaned.split(/[\/／,，、↔]/)) {
      const m = seg.match(/[a-zA-Z][a-zA-Z\s'’-]{1,28}/g);
      if (!m) continue;
      for (const raw of m) {
        const norm = raw.trim().replace(/\s+/g, ' ').toLowerCase();
        if (norm.length >= 2 && !/^(n|v|adj|adv|prep|conj|phr|pt|pp|sth|sb|or|and|to|vs)$/.test(norm)) {
          tokens.push(norm);
        }
      }
    }
    return tokens;
  }

  for (const e of entries) {
    const selfLower = e.word.toLowerCase();
    const clauses = String(e.related || '').split(/[；;｜|]/);
    for (const cl of clauses) {
      const c = cl.trim();
      if (!c) continue;
      let bucket = null;
      if (/^(同义替换|同义对比|同义词|近义对比|近义词|关联近义|同义|近义|替换)[：:]/.test(c)) bucket = 'synonyms';
      else if (/^(形近区分|形近对比|形近提醒|形近|区分|对比)[：:]/.test(c)) bucket = 'confusables';
      else if (/^(关联同根词|同根|派生|名词|动词|形容词|副词|过去式|常见变体)[：:]/.test(c)) bucket = 'family';
      else if (/^反义(?:词)?[：:]/.test(c)) bucket = 'antonyms';
      else if (/^(主题关联|对应|关联词组|关联|地球分层|主题)[：:]/.test(c)) bucket = 'topicLinks';
      if (!bucket) continue;
      const body = c.replace(/^[^：:]+[：:]/, '');
      for (const term of extractEnglishTerms(body)) {
        addRelEdge(selfLower, bucket, term);
      }
    }
  }

  for (const p of PARAPHRASE_BANK) {
    const targets = (p.targets || []).map(t => String(t).toLowerCase().trim()).filter(Boolean);
    for (let i = 0; i < targets.length; i++) {
      for (let j = i + 1; j < targets.length; j++) {
        addRelEdge(targets[i], 'synonyms', targets[j]);
      }
    }
  }

  for (const [pairKey, info] of Object.entries(PAIR_EXPLANATIONS)) {
    const [w1, w2] = pairKey.split('|');
    const bucket =
      info.type === 'synonym' ? 'synonyms' :
      info.type === 'confusable' ? 'confusables' :
      info.type === 'pos_family' ? 'family' :
      info.type === 'antonym' ? 'antonyms' : 'topicLinks';
    addRelEdge(w1, bucket, w2);
  }

  for (const e of entries) {
    const sets = relationSets.get(e.word.toLowerCase());
    e.relations = {
      synonyms: [...sets.synonyms],
      confusables: [...sets.confusables],
      family: [...sets.family],
      antonyms: [...sets.antonyms],
      topicLinks: [...sets.topicLinks]
    };
  }

  return entries;
}

const VOCAB_DATA = await buildTrainerDataset();

// Build-time validation: ensure every [[word|display]] & targetWord in READING_PASSAGES resolves in VOCAB_DATA
{
  const vocabLowerSet = new Set(VOCAB_DATA.map(w => w.word.toLowerCase()));
  for (const rp of READING_PASSAGES) {
    for (const tw of (rp.targetWords || [])) {
      if (!vocabLowerSet.has(tw.toLowerCase())) {
        throw new Error(`READING_PASSAGES (${rp.id}) references unknown targetWord "${tw}"`);
      }
    }
    const tokenMatches = [...String(rp.body || '').matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\]/g)];
    for (const m of tokenMatches) {
      if (!vocabLowerSet.has(m[1].toLowerCase())) {
        throw new Error(`READING_PASSAGES (${rp.id}) body token [[${m[1]}|${m[2]}]] not found in VOCAB_DATA`);
      }
    }
    for (const cw of (rp.clozeWords || [])) {
      if (!tokenMatches.some(m => m[1].toLowerCase() === cw.toLowerCase())) {
        throw new Error(`READING_PASSAGES (${rp.id}) clozeWord "${cw}" does not appear as [[word|...]] in body`);
      }
    }
  }
}

const TOPIC_META = GRAMMAR_TOPICS.map(t => ({
  id: t.id,
  num: t.num,
  title: t.title,
  enTitle: t.enTitle,
  badge: t.badge,
  summary: t.summary
}));

const counts = {
  total: VOCAB_DATA.length,
  starred: VOCAB_DATA.filter(w => w.status === 'starred').length,
  forgotten: VOCAB_DATA.filter(w => w.status === 'forgotten').length,
  new: VOCAB_DATA.filter(w => w.status === 'new').length,
  mastered: VOCAB_DATA.filter(w => w.status === 'mastered').length
};

function safeJsonEmbed(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const htmlTemplate = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>03_雅思综合实战训练台 · 主动回忆与造句系统</title>
  <style>
    :root {
      --bg: #f4f6f9;
      --paper: #ffffff;
      --surface: #f8fafc;
      --ink: #1e293b;
      --ink-2: #334155;
      --muted: #64748b;
      --border: #dbe2ea;
      --cobalt: #1d4ed8;
      --cobalt-soft: #eff6ff;
      --cobalt-bd: #bfdbfe;
      --crimson: #be123c;
      --crimson-soft: #fff1f2;
      --crimson-bd: #fecdd3;
      --amber: #b45309;
      --amber-soft: #fffbeb;
      --amber-bd: #fde68a;
      --emerald: #047857;
      --emerald-soft: #ecfdf5;
      --emerald-bd: #a7f3d0;
      --violet: #6d28d9;
      --violet-soft: #f5f3ff;
      --violet-bd: #ddd6fe;
      --radius: 14px;
      --shadow: 0 6px 22px rgba(30, 58, 138, 0.06);
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", sans-serif;
      --font-serif: "Georgia", "Noto Serif SC", "Songti SC", serif;
      --font-mono: ui-monospace, "SFMono-Regular", Consolas, monospace;
    }

    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body { margin: 0; padding: 0; max-width: 100%; overflow-x: clip; background: var(--bg); color: var(--ink); font-family: var(--font-sans); font-size: 15px; line-height: 1.55; -webkit-font-smoothing: antialiased; }
    button, input, textarea, select { font-family: inherit; }
    button, a, [role="button"], select, label {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    button { cursor: pointer; }

    .app-shell {
      width: 100%;
      max-width: 960px;
      margin: 0 auto;
      padding: 12px 12px calc(64px + env(safe-area-inset-bottom));
    }

    /* Top Header */
    .topbar {
      background: var(--paper);
      border: 1px solid var(--border);
      border-top: 4px solid var(--cobalt);
      border-radius: var(--radius);
      padding: 10px 14px;
      box-shadow: var(--shadow);
      margin-bottom: 10px;
    }

    .topbar-head {
      display: flex;
      flex-wrap: nowrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .brand-title {
      display: flex;
      align-items: center;
      gap: 7px;
      flex: 1 1 0%;
      min-width: 0;
      overflow: hidden;
    }

    .brand-title h1 {
      margin: 0;
      font-family: var(--font-serif);
      font-size: 18px;
      color: var(--ink);
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .brand-badge {
      font-size: 11px;
      font-weight: 800;
      color: var(--cobalt);
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      border-radius: 999px;
      padding: 2px 8px;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .sync-bar {
      display: flex;
      flex-wrap: nowrap;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .backup-menu-wrap {
      position: relative;
    }

    .backup-dropdown {
      position: absolute;
      right: 0;
      top: calc(100% + 6px);
      z-index: 60;
      min-width: 176px;
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 6px;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .backup-dropdown .sync-btn {
      width: 100%;
      justify-content: flex-start;
    }

    .sync-btn {
      min-height: 32px;
      padding: 4px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
      transition: all 0.14s ease;
    }

    .sync-btn:hover { border-color: var(--cobalt); color: var(--cobalt); background: var(--cobalt-soft); }
    .sync-btn.primary { background: var(--cobalt-soft); border-color: var(--cobalt-bd); color: var(--cobalt); }

    .cloud-pill {
      min-height: 32px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
      border: 1px solid var(--border);
      transition: all 0.14s ease;
    }
    .cloud-synced { background: var(--emerald-soft); border-color: var(--emerald-bd); color: var(--emerald); }
    .cloud-syncing { background: var(--cobalt-soft); border-color: var(--cobalt-bd); color: var(--cobalt); }
    .cloud-offline { background: var(--amber-soft); border-color: var(--amber-bd); color: var(--amber); }
    .cloud-local { background: var(--surface); border-color: var(--border); color: var(--muted); }
    .cloud-warn-banner {
      background: var(--amber-soft);
      border: 1px solid var(--amber-bd);
      color: var(--amber);
      border-radius: 10px;
      padding: 9px 11px;
      font-size: 12.5px;
      line-height: 1.5;
      margin-bottom: 10px;
    }

    .cloud-meta-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 13px;
      color: var(--ink-2);
      margin-bottom: 12px;
    }

    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 5px;
      margin-bottom: 8px;
    }

    .kpi-pill {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 4px 4px;
      text-align: center;
      min-width: 0;
    }

    .kpi-pill strong {
      display: block;
      font-family: var(--font-serif);
      font-size: 14px;
      line-height: 1.15;
      white-space: nowrap;
    }

    .kpi-pill span {
      display: block;
      font-size: 10.5px;
      color: var(--muted);
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .kpi-star strong { color: var(--crimson); }
    .kpi-forg strong { color: #e11d48; }
    .kpi-new strong { color: var(--ink-2); }
    .kpi-mast strong { color: var(--emerald); }
    .kpi-stat strong { color: var(--cobalt); }

    /* Mode Tabs */
    .mode-tabs {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 6px;
    }

    .mode-tab {
      min-height: 40px;
      padding: 5px 6px;
      border-radius: 10px;
      border: 1.5px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      white-space: nowrap;
      transition: all 0.15s ease;
    }

    /* Compact Filter Summary Bar */
    .filter-summary-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 7px 11px;
      margin-bottom: 8px;
      box-shadow: var(--shadow);
    }

    .filter-summary-text {
      flex: 1 1 0%;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--ink-2);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }

    .filter-toggle-btn {
      flex-shrink: 0;
      min-height: 30px;
      padding: 4px 10px;
      border-radius: 8px;
      border: 1px solid var(--cobalt-bd);
      background: var(--cobalt-soft);
      color: var(--cobalt);
      font-size: 12px;
      font-weight: 800;
      white-space: nowrap;
    }

    .mode-tab.active {
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(29, 78, 216, 0.22);
    }

    /* Controls Strip */
    .panel {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px;
      box-shadow: var(--shadow);
      margin-bottom: 12px;
    }

    .ctrl-group {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .ctrl-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }

    .ctrl-label {
      font-size: 12px;
      font-weight: 800;
      color: var(--muted);
      margin-right: 2px;
    }

    .chip-btn {
      min-height: 36px;
      padding: 5px 11px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      font-size: 12.5px;
      font-weight: 700;
      transition: all 0.14s ease;
    }

    .chip-btn.active {
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
    }

    .chip-btn.violet.active {
      background: var(--violet);
      border-color: var(--violet);
      color: #ffffff;
    }

    .type-toggle {
      min-height: 36px;
      padding: 5px 11px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      font-size: 12.5px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .type-toggle.on {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
      color: var(--emerald);
    }

    .accent-toggle {
      margin-left: auto;
      min-height: 36px;
      padding: 5px 11px;
      border-radius: 9px;
      border: 1px solid var(--cobalt-bd);
      background: var(--cobalt-soft);
      color: var(--cobalt);
      font-size: 12.5px;
      font-weight: 800;
    }

    /* Date Filter Strip & Round Completion */
    .date-filter-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .date-select {
      min-height: 36px;
      padding: 5px 10px;
      border-radius: 9px;
      border: 1.5px solid var(--cobalt-bd);
      background: var(--paper);
      color: var(--ink);
      font-size: 13px;
      font-weight: 700;
      outline: none;
      max-width: 100%;
    }
    .date-select:focus {
      border-color: var(--cobalt);
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }
    .date-filter-check {
      min-height: 36px;
      padding: 4px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--paper);
      font-size: 12.5px;
      font-weight: 700;
      color: var(--ink-2);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      user-select: none;
    }
    .date-filter-check.is-on {
      background: var(--amber-soft);
      border-color: var(--amber-bd);
      color: var(--amber);
    }
    .date-count-pill {
      margin-left: auto;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      color: var(--cobalt);
      font-size: 12.5px;
      font-weight: 800;
      white-space: nowrap;
    }
    .date-badge {
      font-size: 11.5px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--ink-2);
    }
    .round-complete-box {
      text-align: left;
      background: var(--emerald-soft);
      border: 1.5px solid var(--emerald-bd);
      border-radius: 13px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .round-complete-title {
      font-family: var(--font-serif);
      font-size: 19px;
      font-weight: 800;
      color: var(--emerald);
    }
    .round-missed-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .round-missed-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 9px;
      border-radius: 999px;
      background: var(--paper);
      border: 1px solid var(--crimson-bd);
      color: var(--crimson);
      font-size: 12.5px;
      font-weight: 700;
    }

    /* Main Training Card */
    .train-card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 18px 16px;
      box-shadow: var(--shadow);
      margin-bottom: 12px;
    }

    .card-meta-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 14px;
    }

    .meta-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }

    .qtype-badge {
      font-size: 12px;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 999px;
    }

    .qt-en2zh { background: var(--cobalt-soft); color: var(--cobalt); border: 1px solid var(--cobalt-bd); }
    .qt-zh2en { background: var(--violet-soft); color: var(--violet); border: 1px solid var(--violet-bd); }
    .qt-listen { background: var(--amber-soft); color: var(--amber); border: 1px solid var(--amber-bd); }
    .qt-syn4 { background: #ecfeff; color: #0e7490; border: 1px solid #a5f3fc; }

    .tier-badge {
      font-size: 11.5px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: #f8fafc;
      color: var(--muted);
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .tier-badge.is-reading {
      background: #ecfeff;
      color: #0e7490;
      border-color: #a5f3fc;
    }
    .tier-badge.is-active {
      background: #f1f5f9;
      color: #475569;
      border-color: #cbd5e1;
    }
    .tier-badge:hover { filter: brightness(0.96); }

    .syn4-ex-box {
      margin: 12px auto 0;
      padding: 12px 16px;
      border-radius: 12px;
      background: #f8fafc;
      border: 1px solid var(--line);
      font-size: 15.5px;
      line-height: 1.65;
      color: var(--ink);
      width: min(100%, 620px);
      text-align: left;
    }
    .syn4-ex-box strong.ex-target {
      color: #0e7490;
      background: #cffafe;
      padding: 1px 5px;
      border-radius: 5px;
    }
    @media (min-width: 1600px) {
      .syn4-ex-box { width: min(100%, 720px); font-size: 16.5px; }
    }

    .syn4-compare-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0;
      border: 1px solid var(--line);
      border-radius: 14px;
      background: #fff;
      overflow: hidden;
    }
    .syn4-compare-col {
      padding: 14px 16px;
      min-width: 0;
    }
    .syn4-compare-col + .syn4-compare-col {
      border-left: 1px dashed var(--line);
      background: #fafcff;
    }
    .syn4-col-tag {
      display: inline-flex;
      align-items: center;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      margin-bottom: 8px;
    }
    .syn4-col-tag.is-orig { background: var(--cobalt-soft); color: var(--cobalt); border: 1px solid var(--cobalt-bd); }
    .syn4-col-tag.is-syn { background: #ecfeff; color: #0e7490; border: 1px solid #a5f3fc; }
    @media (max-width: 768px) {
      .syn4-compare-grid { grid-template-columns: 1fr; }
      .syn4-compare-col + .syn4-compare-col {
        border-left: none;
        border-top: 1px dashed var(--line);
      }
    }

    .streak-badge {
      font-size: 12px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--violet-soft);
      color: var(--violet);
      border: 1px solid var(--violet-bd);
    }

    .streak-badge.is-warn {
      background: var(--amber-soft);
      color: var(--amber);
      border: 1px solid var(--amber-bd);
    }

    .status-badge {
      font-size: 12px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .st-starred { background: var(--crimson-soft); color: var(--crimson); border: 1px solid var(--crimson-bd); }
    .st-forgotten { background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; }
    .st-new { background: var(--surface); color: var(--ink-2); border: 1px solid var(--border); }
    .st-mastered { background: var(--emerald-soft); color: var(--emerald); border: 1px solid var(--emerald-bd); }

    .retry-badge {
      font-size: 12px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 999px;
      background: #fef2f2;
      color: var(--crimson);
      border: 1px solid var(--crimson-bd);
    }

    .queue-info {
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
    }

    /* Prompt Area */
    .prompt-stage {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 13px;
      padding: 18px 16px;
      text-align: center;
      margin-bottom: 14px;
    }

    .prompt-word {
      font-family: var(--font-serif);
      font-size: clamp(26px, 5vw, 36px);
      font-weight: 800;
      color: var(--ink);
      letter-spacing: -0.01em;
      margin-bottom: 6px;
      word-break: break-word;
    }

    .prompt-pos {
      display: inline-block;
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 700;
      color: var(--cobalt);
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      padding: 2px 10px;
      border-radius: 999px;
      margin-bottom: 8px;
    }

    .prompt-pos-row {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin-bottom: 8px;
    }

    .accent-mini-tag {
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
    }

    .prompt-meaning {
      font-size: clamp(18px, 3.6vw, 22px);
      font-weight: 800;
      color: var(--ink);
      margin: 6px 0 8px;
    }

    .audio-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      margin-top: 8px;
    }

    .audio-btn {
      min-height: 44px;
      padding: 8px 16px;
      border-radius: 11px;
      border: 1.5px solid var(--cobalt-bd);
      background: var(--paper);
      color: var(--cobalt);
      font-size: 14px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      white-space: nowrap;
      flex-shrink: 0;
      transition: all 0.14s ease;
    }
    #btnRevealSpeak { min-width: 78px; }

    .audio-btn:hover { background: var(--cobalt-soft); }
    .audio-btn.hero-audio {
      min-height: 54px;
      padding: 10px 24px;
      font-size: 16px;
      background: var(--amber-soft);
      border-color: var(--amber-bd);
      color: var(--amber);
    }
    .audio-btn.loading {
      background: var(--amber-soft);
      color: var(--amber);
      border-color: var(--amber-bd);
      opacity: 0.92;
      cursor: wait;
    }
    .audio-btn.speaking {
      background: var(--cobalt);
      color: #ffffff;
      border-color: var(--cobalt);
    }

    .hint-box {
      margin-top: 10px;
      font-family: var(--font-mono);
      font-size: 16px;
      font-weight: 700;
      color: var(--violet);
      letter-spacing: 0.08em;
      background: var(--violet-soft);
      border: 1px dashed var(--violet-bd);
      border-radius: 9px;
      padding: 8px 12px;
      display: inline-block;
    }

    .hint-box-en2zh {
      font-family: var(--font-sans);
      font-size: 14px;
      font-weight: 600;
      letter-spacing: normal;
      line-height: 1.55;
      color: var(--ink);
      text-align: left;
      width: min(100%, 580px);
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 12px auto 0;
      padding: 10px 14px;
    }

    .hint-box-en2zh .hint-step {
      display: flex;
      align-items: baseline;
      gap: 8px;
      flex-wrap: wrap;
    }

    .hint-box-en2zh .hint-step-tag {
      font-size: 11px;
      font-weight: 800;
      color: var(--violet);
      background: rgba(124, 58, 237, 0.12);
      border-radius: 999px;
      padding: 1px 7px;
      flex-shrink: 0;
    }

    @media (min-width: 1600px) {
      .hint-box-en2zh {
        width: min(100%, 680px);
        font-size: 15px;
        padding: 12px 16px;
      }
    }

    /* Input & Action Buttons (16px+ prevents iPhone zoom) */
    .answer-form {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .answer-input, .grammar-textarea, .search-input {
      width: 100%;
      font-size: 16px !important;
      line-height: 1.45;
      padding: 12px 14px;
      border: 1.5px solid var(--border);
      border-radius: 11px;
      background: var(--paper);
      color: var(--ink);
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .answer-input:focus, .grammar-textarea:focus, .search-input:focus {
      border-color: var(--cobalt);
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }

    .btn-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .btn {
      min-height: 46px;
      padding: 10px 16px;
      border-radius: 11px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      font-size: 14.5px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.14s ease;
    }

    .btn-primary {
      flex: 1 1 180px;
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
    }
    .btn-primary:hover { filter: brightness(1.06); }

    .btn-success {
      flex: 1 1 160px;
      background: var(--emerald);
      border-color: var(--emerald);
      color: #ffffff;
    }

    .btn-danger {
      flex: 1 1 160px;
      background: var(--crimson-soft);
      border-color: var(--crimson-bd);
      color: var(--crimson);
    }

    .btn-violet {
      background: var(--violet-soft);
      border-color: var(--violet-bd);
      color: var(--violet);
    }

    .btn-sm {
      min-height: 36px;
      padding: 6px 12px;
      font-size: 13px;
      border-radius: 9px;
    }

    /* Character-level Diff & Result Reveal */
    .result-box {
      margin-top: 8px;
      padding-top: 0;
      border-top: none;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .verdict-banner {
      border-radius: 10px;
      padding: 8px 12px;
      font-weight: 800;
      font-size: 13.5px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
    }

    .verdict-ok { background: var(--emerald-soft); color: var(--emerald); border: 1px solid var(--emerald-bd); }
    .verdict-err { background: var(--crimson-soft); color: var(--crimson); border: 1px solid var(--crimson-bd); }
    .verdict-info { background: var(--amber-soft); color: var(--amber); border: 1px solid var(--amber-bd); }

    .synonym-hint-bar {
      background: var(--amber-soft);
      color: var(--amber);
      border: 1px solid var(--amber-bd);
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 800;
      line-height: 1.45;
    }

    /* Unified Red Mistake & Diff Card */
    .mistake-compare-card {
      background: #fffafb;
      border: 1.5px solid var(--crimson-bd);
      border-left: 4px solid var(--crimson);
      border-radius: 12px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .mistake-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 5px 8px;
    }
    .mistake-status {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--crimson);
      line-height: 1.35;
    }
    .mistake-reason {
      font-size: 12px;
      font-weight: 800;
      color: var(--amber);
      background: var(--amber-soft);
      border: 1px solid var(--amber-bd);
      padding: 1px 8px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .mistake-compare-body {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px 14px;
      padding-top: 6px;
      border-top: 1px dashed var(--crimson-bd);
      font-size: 13px;
    }
    .mistake-pair-item {
      display: inline-flex;
      align-items: baseline;
      gap: 5px;
      flex-wrap: wrap;
    }
    .mistake-pair-lbl {
      font-size: 12px;
      font-weight: 800;
      color: var(--muted);
    }
    .mistake-user-val {
      font-family: var(--font-mono);
      font-size: 14.5px;
      font-weight: 800;
      color: var(--crimson);
      background: #ffe4e6;
      padding: 1px 6px;
      border-radius: 5px;
      word-break: break-word;
    }
    .mistake-compare-card .diff-stream {
      font-size: 17px;
      line-height: 1.45;
    }

    .diff-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 12px 14px;
    }

    .diff-label {
      font-size: 12px;
      font-weight: 800;
      color: var(--muted);
      margin-bottom: 6px;
    }

    .diff-stream {
      font-family: var(--font-mono);
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 0.04em;
      line-height: 1.7;
      word-break: break-word;
    }

    .diff-ok {
      color: var(--emerald);
      background: var(--emerald-soft);
      padding: 1px 3px;
      border-radius: 4px;
    }

    .diff-del {
      color: var(--crimson);
      background: #ffe4e6;
      text-decoration: line-through;
      padding: 1px 3px;
      border-radius: 4px;
      margin: 0 1px;
    }

    .diff-ins {
      color: var(--crimson);
      background: #ffffff;
      border: 1.5px solid var(--crimson);
      padding: 0 4px;
      border-radius: 5px;
      margin: 0 1px;
    }

    /* Smart Diagnosis & Contrastive Explanation Card */
    .explain-card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-left: 4px solid var(--cobalt);
      border-radius: 12px;
      padding: 13px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .explain-card.exp-synonym { border-left-color: var(--amber); background: #fffdf7; }
    .explain-card.exp-pos_family { border-left-color: var(--violet); background: #fcfaff; }
    .explain-card.exp-confusable,
    .explain-card.exp-antonym { border-left-color: var(--crimson); background: #fffafb; }
    .explain-card.exp-wrong_vocab_word,
    .explain-card.exp-typo,
    .explain-card.exp-far_miss { border-left-color: var(--cobalt); background: #f8fbff; }

    .explain-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .explain-head-left {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }
    .exp-badge {
      font-size: 11.5px;
      font-weight: 800;
      padding: 2px 9px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .exp-synonym .exp-badge { background: var(--amber-soft); color: var(--amber); border: 1px solid var(--amber-bd); }
    .exp-pos_family .exp-badge { background: var(--violet-soft); color: var(--violet); border: 1px solid var(--violet-bd); }
    .exp-confusable .exp-badge,
    .exp-antonym .exp-badge { background: var(--crimson-soft); color: var(--crimson); border: 1px solid var(--crimson-bd); }
    .exp-wrong_vocab_word .exp-badge,
    .exp-typo .exp-badge,
    .exp-far_miss .exp-badge { background: var(--cobalt-soft); color: var(--cobalt); border: 1px solid var(--cobalt-bd); }

    .exp-title {
      font-size: 14.5px;
      font-weight: 800;
      color: var(--ink);
    }

    .compare-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 9px;
    }
    .compare-col {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 11px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .compare-col.is-user { border-color: var(--amber-bd); background: var(--amber-soft); }
    .compare-col.is-target { border-color: var(--emerald-bd); background: var(--emerald-soft); }
    .compare-role {
      font-size: 11px;
      font-weight: 800;
      color: var(--muted);
    }
    .compare-col.is-user .compare-role { color: var(--amber); }
    .compare-col.is-target .compare-role { color: var(--emerald); }
    .compare-word-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .compare-word {
      font-family: var(--font-serif);
      font-size: 18px;
      font-weight: 800;
      color: var(--ink);
    }
    .compare-meta {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--cobalt);
      font-weight: 700;
    }
    .compare-meaning {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--ink);
    }
    .compare-colloc {
      font-size: 12px;
      color: var(--ink-2);
    }

    .explain-points {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 13.5px;
      color: var(--ink-2);
    }
    .explain-point {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: baseline;
      line-height: 1.5;
    }
    .diff-letter-hl {
      background: #fee2e2;
      color: var(--crimson);
      padding: 0 2px;
      border-radius: 3px;
      font-weight: 800;
    }

    /* Unified Blue Full Word Detail Card */
    .word-detail-card {
      background: var(--paper);
      border: 1.5px solid var(--cobalt-bd);
      border-left: 4px solid var(--cobalt);
      border-radius: 12px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    .word-detail-top {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .word-detail-divider {
      height: 1px;
      background: var(--border);
      margin: 8px 0;
    }

    .word-detail-body {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .detail-header {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 7px;
    }

    .detail-word {
      font-family: var(--font-serif);
      font-size: 20px;
      font-weight: 800;
      color: var(--ink);
    }

    .detail-ipa {
      font-family: var(--font-mono);
      font-size: 13px;
      color: var(--cobalt);
      font-weight: 700;
    }

    .detail-meaning {
      font-size: 14.5px;
      font-weight: 800;
      color: var(--ink);
    }

    .m-pos {
      display: inline-block;
      font-family: var(--font-mono);
      font-size: 0.82em;
      font-weight: 800;
      color: var(--cobalt);
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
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

    .kw-hit {
      background: #dcfce7;
      color: #065f46;
      padding: 0 3px;
      border-radius: 4px;
    }

    .det-line {
      font-size: 13.5px;
      color: var(--ink-2);
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: baseline;
    }

    .det-tag {
      font-size: 11.5px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 6px;
      white-space: nowrap;
    }
    .tag-mem { background: var(--amber-soft); color: var(--amber); border: 1px solid var(--amber-bd); }
    .tag-col { background: var(--cobalt-soft); color: var(--cobalt); border: 1px solid var(--cobalt-bd); }
    .tag-ex { background: var(--emerald-soft); color: var(--emerald); border: 1px solid var(--emerald-bd); }
    .tag-rel { background: var(--violet-soft); color: var(--violet); border: 1px solid var(--violet-bd); }
    .tag-use { background: var(--emerald-soft); color: var(--emerald); border: 1px solid var(--emerald-bd); }
    .swf-box {
      border: 1px solid var(--border);
      background: var(--card);
      border-radius: 12px;
      padding: 12px 14px;
      margin-top: 8px;
    }
    .swf-prompt { font-size: 16px; font-weight: 800; color: var(--ink); margin: 8px 0 10px; line-height: 1.5; }
    .swf-answer {
      border-top: 1px dashed var(--border);
      padding-top: 10px;
      margin-top: 8px;
    }
    .swf-en { font-size: 17px; font-weight: 900; color: var(--cobalt); line-height: 1.45; }
    .swf-tip { font-size: 12.5px; color: var(--amber, #b45309); margin-top: 4px; font-weight: 700; }
    .swf-ex { font-size: 13px; color: var(--ink-2); margin-top: 4px; line-height: 1.5; }

    .ex-target {
      color: var(--cobalt);
      background: var(--cobalt-soft);
      padding: 0 3px;
      border-radius: 4px;
    }

    .quick-status-bar {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
      padding: 8px 0 4px;
      border-top: 1px dashed var(--border);
    }

    .status-btns {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      width: 100%;
    }
    .status-btns.has-4 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .qs-btn {
      min-height: 35px;
      padding: 5px 8px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--paper);
      font-size: 12.5px;
      font-weight: 800;
      color: var(--ink-2);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
    }
    .quick-status-bar .btn-row {
      width: 100%;
    }
    .quick-status-bar .btn-row .btn {
      flex: 1 1 0;
      min-height: 42px;
      justify-content: center;
    }
    .qs-btn.active-star { background: var(--crimson); border-color: var(--crimson); color: #fff; }
    .qs-btn.active-forg { background: #e11d48; border-color: #e11d48; color: #fff; }
    .qs-btn.active-mast { background: var(--emerald); border-color: var(--emerald); color: #fff; }

    /* Grammar Module */
    .grammar-box-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
    }

    .topic-pill {
      font-size: 12px;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--crimson-soft);
      color: var(--crimson);
      border: 1px solid var(--crimson-bd);
    }

    .grammar-rule-title {
      font-family: var(--font-serif);
      font-size: 19px;
      font-weight: 800;
      margin: 4px 0 8px;
      color: var(--ink);
    }

    .formula-box {
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      border-left: 4px solid var(--cobalt);
      border-radius: 10px;
      padding: 10px 12px;
      font-family: var(--font-mono);
      font-size: 13.5px;
      font-weight: 700;
      color: var(--cobalt);
      margin-bottom: 10px;
      word-break: break-word;
    }

    .context-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 14px;
      color: var(--ink-2);
      margin-bottom: 12px;
    }

    .bound-vocab-wrap {
      background: var(--amber-soft);
      border: 1px solid var(--amber-bd);
      border-radius: 11px;
      padding: 11px 12px;
      margin-bottom: 12px;
    }

    .bound-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      font-size: 12.5px;
      font-weight: 800;
      color: var(--amber);
    }

    .bound-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .bound-chip {
      background: var(--paper);
      border: 1.5px solid var(--amber-bd);
      border-radius: 10px;
      padding: 7px 11px;
      text-align: left;
      min-height: 44px;
    }

    .bound-chip strong {
      font-family: var(--font-serif);
      font-size: 15.5px;
      color: var(--ink);
    }

    .bound-chip small {
      display: block;
      font-size: 12px;
      color: var(--muted);
      font-weight: 600;
    }

    .check-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .check-item {
      padding: 8px 11px;
      border-radius: 9px;
      font-size: 13.5px;
      font-weight: 700;
    }
    .ci-ok { background: var(--emerald-soft); color: var(--emerald); border: 1px solid var(--emerald-bd); }
    .ci-warn { background: var(--amber-soft); color: var(--amber); border: 1px solid var(--amber-bd); }
    .ci-err { background: var(--crimson-soft); color: var(--crimson); border: 1px solid var(--crimson-bd); }

    /* Collapsible Drawer & History */
    details.drawer {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 12px 14px;
      margin-top: 12px;
    }

    details.drawer summary {
      cursor: pointer;
      font-weight: 800;
      font-size: 14px;
      color: var(--ink);
      list-style: none;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .mini-list {
      margin-top: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 360px;
      overflow-y: auto;
    }

    .mini-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 9px 11px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 13.5px;
      content-visibility: auto;
      contain-intrinsic-size: auto 56px;
    }

    /* Modal & Toast */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 100;
    }
    .modal-backdrop[hidden] { display: none; }

    .modal-card {
      width: 100%;
      max-width: 620px;
      background: var(--paper);
      border-radius: 16px;
      border: 1px solid var(--border);
      padding: 18px;
      box-shadow: 0 20px 48px rgba(15, 23, 42, 0.18);
    }

    .modal-card h3 { margin: 0 0 8px; font-size: 17px; }
    .modal-textarea {
      width: 100%;
      min-height: 200px;
      font-size: 14px;
      font-family: var(--font-mono);
      padding: 10px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      color: var(--ink);
      margin-bottom: 10px;
    }

    .toast {
      position: fixed;
      bottom: calc(20px + env(safe-area-inset-bottom));
      left: 50%;
      transform: translateX(-50%);
      background: var(--cobalt);
      color: #ffffff;
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 13.5px;
      font-weight: 800;
      box-shadow: 0 10px 25px rgba(29, 78, 216, 0.28);
      z-index: 120;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }
    .toast.show { opacity: 1; }
    .toast.has-action.show {
      pointer-events: auto;
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .toast-action-btn {
      border: 1px solid rgba(255, 255, 255, 0.45);
      background: rgba(255, 255, 255, 0.18);
      color: inherit;
      border-radius: 999px;
      padding: 2px 10px;
      font-size: 12px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .toast-action-btn:hover { background: rgba(255, 255, 255, 0.30); }
    @media (max-width: 768px) {
      .toast-action-btn {
        border-color: rgba(0, 113, 227, 0.32);
        background: rgba(0, 113, 227, 0.10);
        color: #0071e3;
      }
    }

    .qs-slash-subtle {
      color: var(--muted) !important;
      border: 1px dashed var(--border) !important;
      background: transparent !important;
      font-weight: 700 !important;
    }
    .qs-slash-subtle:hover {
      color: var(--amber) !important;
      border-color: var(--amber-bd) !important;
      background: var(--amber-soft) !important;
    }
    .qs-slash-subtle.is-confirm-armed,
    .is-confirm-armed {
      color: var(--amber) !important;
      border: 1.5px solid var(--amber) !important;
      background: var(--amber-soft) !important;
      font-weight: 800 !important;
    }

    .hidden { display: none !important; }

    /* Listening Dictation & Linking Drills */
    .listen-context-box {
      font-family: var(--font-serif);
      font-size: 18px;
      line-height: 1.65;
      color: var(--ink);
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
      margin-top: 10px;
      text-align: left;
    }
    .listen-blank {
      display: inline-block;
      min-width: 72px;
      padding: 1px 10px;
      margin: 0 3px;
      border-radius: 7px;
      background: var(--amber-soft);
      border: 1.5px dashed var(--amber);
      color: var(--amber);
      font-family: var(--font-mono);
      font-size: 14px;
      font-weight: 800;
      text-align: center;
      vertical-align: baseline;
    }
    .listen-target-hl {
      background: var(--emerald-soft);
      color: var(--emerald);
      border-bottom: 2px solid var(--emerald);
      padding: 1px 5px;
      border-radius: 5px;
      font-weight: 800;
    }
    .listen-tip-box {
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      border-left: 4px solid var(--cobalt);
      border-radius: 10px;
      padding: 10px 13px;
      margin-top: 10px;
      font-size: 13.5px;
      line-height: 1.6;
      color: var(--ink-2);
    }
    .speed-pill.active {
      background: var(--emerald);
      border-color: var(--emerald);
      color: #ffffff;
    }

    /* Paraphrase, PEEL Paragraph & Speaking Extensions */
    .choice-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 9px;
      margin-top: 10px;
    }
    .choice-btn {
      min-height: 50px;
      padding: 10px 12px;
      border-radius: 11px;
      border: 1.5px solid var(--border);
      background: var(--paper);
      color: var(--ink);
      font-size: 15px;
      font-weight: 800;
      text-align: center;
      transition: all 0.14s ease;
    }
    .choice-btn:hover { border-color: var(--cobalt); background: var(--cobalt-soft); }
    .choice-btn.is-correct { background: var(--emerald-soft); border-color: var(--emerald); color: var(--emerald); }
    .choice-btn.is-wrong { background: var(--crimson-soft); border-color: var(--crimson); color: var(--crimson); }
    .stem-hl {
      background: var(--amber-soft);
      color: var(--amber);
      border-bottom: 2px solid var(--amber);
      padding: 0 4px;
      border-radius: 4px;
    }
    .submode-bar {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    @media (max-width: 820px) {
      .submode-bar {
        grid-auto-flow: row;
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      #vocabSubBar .submode-btn[data-vsub="checkpoint"] {
        order: 3;
        grid-column: 1 / -1;
      }
    }
    .submode-btn {
      min-height: 42px;
      border-radius: 10px;
      border: 1.5px solid var(--border);
      background: var(--paper);
      color: var(--ink-2);
      font-size: 13.5px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 6px 10px;
      line-height: 1.25;
      text-align: center;
    }
    .submode-btn.active {
      background: var(--violet);
      border-color: var(--violet);
      color: #ffffff;
    }
    .cp-sub-badge {
      font-size: 11px;
      font-weight: 800;
      padding: 1px 7px;
      border-radius: 999px;
      background: var(--surface);
      color: var(--muted);
      border: 1px solid var(--border);
      white-space: nowrap;
    }
    .submode-btn.active .cp-sub-badge {
      background: rgba(255, 255, 255, 0.22);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.36);
    }
    .cp-sub-badge.is-due {
      background: var(--amber-soft);
      color: var(--amber);
      border-color: var(--amber-bd);
    }
    .submode-btn.active .cp-sub-badge.is-due {
      background: #ffd60a;
      color: #1d1d1f;
      border-color: transparent;
    }
    .cp-banner {
      background: var(--amber-soft);
      border: 1px solid var(--amber-bd);
      color: var(--amber);
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 700;
      text-align: center;
    }
    .cp-banner.is-due {
      background: var(--crimson-soft);
      border-color: var(--crimson-bd);
      color: var(--crimson);
    }
    .topbar .mode-tabs { display: none !important; }
    .cb-wrap { display: flex; flex-direction: column; gap: 10px; }
    .cb-pools { display: flex; gap: 8px; }
    .cb-pool-btn {
      flex: 1 1 0;
      min-height: 40px;
      border-radius: 11px;
      border: 1.5px solid var(--border);
      background: var(--card);
      color: var(--ink-2);
      font-size: 13.5px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.15s ease;
    }
    .cb-pool-btn.active {
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
      box-shadow: 0 3px 10px rgba(0, 113, 227, 0.22);
    }
    .cb-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px;
      box-shadow: var(--shadow-sm);
    }
    .cb-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }
    .cb-audio-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .cb-play-btn {
      min-height: 40px;
      padding: 6px 16px;
      border-radius: 11px;
      border: 1.5px solid var(--amber-bd);
      background: var(--amber-soft);
      color: #92400e;
      font-size: 14px;
      font-weight: 800;
      cursor: pointer;
    }
    .cb-play-btn.is-playing { background: #fde68a; }
    .cb-speed-group { display: inline-flex; gap: 4px; margin-left: auto; }
    .cb-sent {
      font-size: 18px;
      line-height: 2.05;
      color: var(--ink);
      font-weight: 600;
      padding: 14px 14px;
      border-radius: 12px;
      background: var(--bg-soft);
      border: 1px solid var(--border);
      margin-bottom: 12px;
    }
    .cb-blank-input {
      display: inline-block;
      min-width: 78px;
      padding: 1px 6px;
      margin: 0 3px;
      border: none;
      border-bottom: 2.5px solid var(--cobalt);
      background: #ffffff;
      border-radius: 6px 6px 0 0;
      font-size: 17px;
      font-weight: 700;
      color: var(--cobalt);
      text-align: center;
      outline: none;
      vertical-align: baseline;
    }
    .cb-blank-input:focus { background: #eef6ff; }
    .cb-blank-input.is-ok { border-bottom-color: var(--emerald); color: var(--emerald); background: var(--emerald-soft); }
    .cb-blank-input.is-err { border-bottom-color: var(--crimson); color: var(--crimson); background: var(--crimson-soft); }
    .cb-reveal {
      border-top: 1px dashed var(--border);
      padding-top: 12px;
      margin-top: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cb-reason {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 10px;
      border-radius: 9px;
      background: var(--amber-soft);
      border: 1px solid var(--amber-bd);
      color: #92400e;
      font-size: 12.5px;
      font-weight: 700;
    }
    .cb-zh { font-size: 14px; color: var(--ink-2); line-height: 1.55; }
    .cb-diff-row { font-size: 13.5px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .cb-ans-pill {
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 12.5px;
    }
    .cb-ans-pill.ok { background: var(--emerald-soft); color: var(--emerald); border: 1px solid var(--emerald-bd); }
    .cb-ans-pill.err { background: var(--crimson-soft); color: var(--crimson); border: 1px solid var(--crimson-bd); }
    .cb-done-box { text-align: center; padding: 24px 16px; }
    @media (max-width: 640px) {
      .cb-card { padding: 12px; }
      .cb-sent { font-size: 16px; line-height: 2.0; padding: 11px 10px; }
      .cb-blank-input { font-size: 16px; min-width: 70px; }
    }
    .rm-wrap { display: flex; flex-direction: column; gap: 10px; }
    .rm-para {
      font-size: 15.5px;
      line-height: 1.85;
      color: var(--ink);
      background: var(--bg-soft);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
      margin-bottom: 12px;
    }
    .rm-hl-ok {
      background: #dcfce7;
      color: #14532d;
      border-radius: 4px;
      padding: 1px 3px;
      font-weight: 700;
    }
    .rm-hl-err {
      background: #fee2e2;
      color: #7f1d1d;
      border-radius: 4px;
      padding: 1px 3px;
      text-decoration: underline wavy #dc2626;
    }
    .rm-qbox {
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px 14px;
      background: #ffffff;
      margin-bottom: 10px;
    }
    .rm-qtext { font-size: 15px; font-weight: 700; color: var(--ink); line-height: 1.6; margin-bottom: 10px; }
    .rm-opts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .rm-opt-btn {
      min-height: 42px;
      border-radius: 10px;
      border: 1.5px solid var(--border);
      background: var(--card);
      color: var(--ink);
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
    }
    .rm-opt-btn:hover { border-color: var(--cobalt); color: var(--cobalt); }
    .rm-opt-btn.is-ok { background: var(--emerald-soft); border-color: var(--emerald-bd); color: var(--emerald); }
    .rm-opt-btn.is-err { background: var(--crimson-soft); border-color: var(--crimson-bd); color: var(--crimson); }
    .rm-meta-box {
      padding: 9px 12px;
      border-radius: 10px;
      font-size: 13px;
      line-height: 1.6;
      border: 1px solid var(--border);
      background: var(--bg-soft);
    }
    .rm-meta-box.is-syn { background: #eff6ff; border-color: #bfdbfe; color: #1e3a8a; }
    .rm-meta-box.is-loc { background: #fef3c7; border-color: #fde68a; color: #78350f; }
    @media (max-width: 640px) {
      .rm-para { font-size: 14.5px; line-height: 1.75; padding: 11px 11px; }
      .rm-qtext { font-size: 14px; }
      .rm-opt-btn { font-size: 12px; padding: 4px 2px; }
    }
    @media (min-width: 1600px) {
      .rm-para { font-size: 17.5px; line-height: 1.9; padding: 18px 22px; }
      .rm-qtext { font-size: 17px; }
      .rm-opt-btn { min-height: 48px; font-size: 15px; }
      .train-card, .cb-card { padding: 24px 26px; }
      .prompt-stage { padding: 26px 20px; margin-bottom: 16px; }
      .prompt-word { font-size: 36px; }
      .prompt-meaning { font-size: 22px; }
      .answer-input { min-height: 54px; font-size: 18px; }
      .cb-sent { font-size: 21px; line-height: 2.1; padding: 20px 22px; }
      .cb-blank-input { font-size: 20px; min-width: 92px; }
      .btn, .audio-btn, .cb-play-btn { min-height: 44px; font-size: 15px; }
    }
    .mob-kpi-toggle { display: none; }
    .daily-plan-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: nowrap;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 8px 13px;
      margin-bottom: 10px;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
    }
    .dp-stats {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: nowrap;
      font-size: 13px;
      font-weight: 700;
      color: var(--ink);
      min-width: 0;
    }
    .dp-progress-mini {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      margin-left: auto;
      font-size: 12px;
      font-weight: 800;
      color: var(--ink-2);
      white-space: nowrap;
    }
    .dp-progress-track {
      width: 72px;
      height: 6px;
      border-radius: 999px;
      background: var(--border);
      overflow: hidden;
    }
    .dp-progress-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--emerald);
      transition: width .25s ease;
    }
    .dp-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 800;
      border: 1px solid var(--border);
      background: var(--bg-soft);
      color: var(--ink-2);
    }
    .dp-pill.is-new {
      background: var(--cobalt-soft);
      border-color: var(--cobalt-bd);
      color: var(--cobalt);
    }
    .dp-pill.is-rev {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
      color: var(--emerald);
    }
    .dp-pill.is-due {
      background: var(--amber-soft);
      border-color: var(--amber-bd);
      color: var(--amber);
    }
    .dp-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-left: auto;
    }
    .dp-ratio-wrap {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: var(--bg-soft);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 2px 4px;
      font-size: 12px;
      color: var(--ink-2);
      font-weight: 700;
    }
    .dp-ratio-btn {
      border: none;
      background: transparent;
      color: var(--ink-2);
      font-size: 12px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 999px;
      cursor: pointer;
    }
    .dp-ratio-btn.active {
      background: var(--cobalt);
      color: #ffffff;
    }
    .review-gate-card {
      background: var(--amber-soft);
      border: 1.5px solid var(--amber-bd);
      border-radius: 12px;
      padding: 12px 14px;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .review-gate-card.is-ok {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
    }
    .tr-inflect-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 10px;
      border-radius: 999px;
      background: #fff7ed;
      color: #c2410c;
      border: 1px solid #fdba74;
      font-size: 12.5px;
      font-weight: 800;
      margin: 4px auto 2px;
    }
    .tr-inflect-callout {
      padding: 8px 12px;
      border-radius: 10px;
      background: #fff7ed;
      border: 1.5px solid #fb923c;
      color: #9a3412;
      font-size: 13.5px;
      font-weight: 800;
      text-align: center;
      margin-bottom: 8px;
    }
    .tr-chip-clear-btn {
      border: 1px solid #d1d5db;
      background: #ffffff;
      color: #059669;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      padding: 0 6px;
      margin-left: 4px;
      cursor: pointer;
    }
    .tr-chip-clear-btn:hover {
      background: #ecfdf5;
      border-color: #6ee7b7;
    }
    .tr-toggle-btn {
      font-size: 12px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      cursor: pointer;
    }
    .tr-toggle-btn.on {
      background: #fff7ed;
      color: #c2410c;
      border-color: #fdba74;
    }
    .tr-cleared-details {
      margin-top: 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
    }
    .tr-cleared-summary {
      cursor: pointer;
      font-size: 13px;
      font-weight: 800;
      color: var(--emerald);
      user-select: none;
    }
    .tr-cleared-list {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-top: 10px;
    }
    .tr-cleared-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 8px 4px 10px;
      border-radius: 999px;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
      font-size: 12.5px;
      font-weight: 700;
    }
    .tr-putback-btn {
      border: 1px solid #6ee7b7;
      background: #ffffff;
      color: #047857;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      padding: 1px 7px;
      cursor: pointer;
    }
    .tr-putback-btn:hover {
      background: #d1fae5;
    }
    /* Sentence Word-by-Word Dictation (Mastered Pool) */
    .sd-card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 20px 20px 18px;
      box-shadow: var(--shadow);
      margin-bottom: 12px;
      text-align: center;
    }
    .sd-card.is-focus {
      position: fixed;
      inset: 0;
      z-index: 1200;
      margin: 0;
      border-radius: 0;
      border: none;
      background: #f5f7fb;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 28px 20px calc(28px + env(safe-area-inset-bottom));
    }
    .sd-card.is-focus .sd-inner {
      width: 100%;
      max-width: 820px;
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 28px 26px 22px;
      box-shadow: 0 18px 46px rgba(15, 23, 42, 0.10);
    }
    .sd-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: nowrap;
      margin-bottom: 8px;
      font-size: 12.5px;
      color: var(--muted);
    }
    .sd-topbar-right {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .sd-quick-pill {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      min-height: 28px;
      line-height: 1.2;
      transition: all 0.14s ease;
    }
    .sd-quick-pill:hover {
      border-color: var(--cobalt-bd);
      color: var(--cobalt);
    }
    .sd-quick-pill.active {
      background: var(--cobalt-soft);
      border-color: var(--cobalt-bd);
      color: var(--cobalt);
    }
    .sd-prev-line {
      text-align: left;
      font-family: var(--font-serif);
      font-size: 12px;
      color: var(--muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-bottom: 6px;
    }
    .sd-prev-line .sd-prev-ok {
      color: var(--emerald);
      font-weight: 800;
      margin-left: 4px;
    }
    .sd-zh {
      font-size: 20px;
      font-weight: 700;
      color: var(--ink);
      line-height: 1.45;
      margin: 4px 0 12px;
    }
    .sd-zh.is-hidden {
      display: none;
    }
    .sd-slots {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: baseline;
      gap: 12px 9px;
      margin: 14px 0 14px;
      padding: 6px 2px;
    }
    .sd-token {
      display: inline-flex;
      align-items: baseline;
      gap: 1px;
    }
    .sd-punct {
      font-family: var(--font-serif);
      font-size: 24px;
      font-weight: 700;
      color: var(--ink-2);
      line-height: 1.2;
      user-select: none;
    }
    .sd-plain-word {
      font-family: var(--font-serif);
      font-size: 24px;
      font-weight: 700;
      color: var(--ink);
      line-height: 1.25;
      padding: 2px 1px;
    }
    .sd-word-input {
      font-family: var(--font-serif);
      font-size: 24px;
      font-weight: 700;
      color: var(--ink);
      background: transparent;
      border: none;
      border-bottom: 2.5px solid #94a3b8;
      border-radius: 0;
      padding: 2px 3px 3px;
      text-align: center;
      outline: none;
      min-width: 34px;
      max-width: 100%;
      line-height: 1.2;
      transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
    }
    .sd-word-input.is-target-blank {
      border-bottom: 2.5px solid var(--cobalt);
      background: rgba(0, 113, 227, 0.06);
      border-radius: 6px 6px 0 0;
      padding: 2px 6px 3px;
    }
    .sd-word-input:focus {
      border-bottom-color: var(--cobalt);
      background: rgba(0, 113, 227, 0.06);
    }
    .sd-word-input.is-ok {
      color: var(--emerald);
      border-bottom-color: var(--emerald);
      background: rgba(29, 131, 72, 0.05);
    }
    .sd-word-input.is-wrong {
      color: var(--crimson);
      border-bottom-color: var(--crimson);
      background: rgba(220, 38, 38, 0.06);
    }
    .sd-word-input::placeholder {
      color: rgba(100, 116, 139, 0.45);
      font-weight: 600;
    }
    .sd-feedback {
      min-height: 20px;
      font-size: 13px;
      font-weight: 700;
      color: var(--muted);
      margin-bottom: 12px;
    }
    .sd-feedback.is-err { color: var(--crimson); }
    .sd-feedback.is-ok { color: var(--emerald); }
    .sd-stats-bar {
      display: inline-flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px 14px;
      padding: 6px 14px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      font-size: 12.5px;
      font-weight: 700;
      color: var(--ink-2);
      margin-bottom: 14px;
    }
    .sd-stats-bar strong { color: var(--cobalt); }
    .sd-controls {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-width: 520px;
      margin: 0 auto;
    }
    .sd-ctrl-primary {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      gap: 8px;
      align-items: stretch;
    }
    .sd-ctrl-secondary {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }
    .sd-ctrl-primary .btn,
    .sd-ctrl-primary .audio-btn,
    .sd-ctrl-secondary .btn {
      justify-content: center;
    }
    .sd-kbd {
      display: inline-block;
      font-size: 10.5px;
      font-weight: 700;
      opacity: 0.72;
      margin-left: 4px;
    }
    .sd-word-reveal {
      margin: 12px auto 14px;
      max-width: 640px;
      text-align: left;
      background: var(--emerald-soft);
      border: 1px solid var(--emerald-bd);
      border-radius: 11px;
      padding: 10px 13px;
      font-size: 13.5px;
      color: var(--ink);
    }
    .sd-word-reveal-head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px 10px;
      margin-bottom: 4px;
    }
    .sd-word-reveal-head strong {
      font-family: var(--font-serif);
      font-size: 17px;
      color: var(--emerald);
    }
    .sd-empty-box {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 24px 16px;
      text-align: center;
      box-shadow: var(--shadow);
    }
    .scaffold-list {
      margin: 0 0 12px;
      padding: 10px 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 13.5px;
      color: var(--ink-2);
    }
    .timer-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .timer-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }
    .timer-readout {
      font-family: var(--font-mono);
      font-size: 24px;
      font-weight: 800;
      color: var(--cobalt);
    }
    .timer-readout.is-warn { color: var(--crimson); }
    .timer-track {
      height: 7px;
      background: var(--border);
      border-radius: 999px;
      overflow: hidden;
    }
    .timer-fill {
      height: 100%;
      width: 0%;
      background: var(--cobalt);
      transition: width 0.25s linear;
    }
    .timer-fill.is-warn { background: var(--crimson); }
    .vocab-check-chip {
      background: var(--paper);
      border: 1.5px solid var(--border);
      border-radius: 10px;
      padding: 7px 11px;
      text-align: left;
      min-height: 44px;
      transition: all 0.14s ease;
    }
    .vocab-check-chip.used {
      background: var(--emerald-soft);
      border-color: var(--emerald);
    }
    .part3-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 11px 13px;
      margin-top: 8px;
    }

    /* Retype Muscle-Memory Box & Confused Pairs Badges */
    .retype-box {
      background: var(--cobalt-soft);
      border: 1.5px solid var(--cobalt-bd);
      border-radius: 11px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .retype-box.is-done {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
    }
    .retype-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .retype-input {
      flex: 1 1 180px;
      font-size: 16px !important;
      line-height: 1.4;
      padding: 7px 10px;
      border: 1.5px solid var(--cobalt-bd);
      border-radius: 9px;
      background: var(--paper);
      color: var(--ink);
      outline: none;
    }
    .retype-input:focus {
      border-color: var(--cobalt);
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }
    .retype-msg {
      font-size: 12.5px;
      font-weight: 800;
    }
    .retype-msg.ok { color: var(--emerald); }
    .retype-msg.err { color: var(--crimson); }
    .pair-chip-badge {
      font-size: 11px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--amber-soft);
      color: var(--amber);
      border: 1px solid var(--amber-bd);
    }

    /* Cooling SRS Lock, Cold Test & Contextual Reading Lab */
    .cooling-badge {
      font-size: 12px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 999px;
      background: #e0f2fe;
      color: #0369a1;
      border: 1px solid #bae6fd;
    }
    .cooling-badge.is-due {
      background: var(--amber-soft);
      color: var(--amber);
      border-color: var(--amber-bd);
    }
    .qs-btn.active-nb {
      background: var(--amber-soft);
      color: var(--amber);
      border-color: var(--amber-bd);
    }

    /* Contextual Micro-Reading Lab */
    .rd-top-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 13px;
      padding: 8px 11px;
      margin-bottom: 10px;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.03);
    }
    .rd-seg {
      display: inline-flex;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 2px;
      gap: 2px;
      flex-shrink: 0;
    }
    .rd-seg-btn {
      min-height: 30px;
      padding: 3px 10px;
      border-radius: 7px;
      border: none;
      background: transparent;
      color: var(--muted);
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.14s ease;
    }
    .rd-seg-btn.active {
      background: var(--paper);
      color: var(--cobalt);
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
    }
    .rd-nav-group {
      display: flex;
      align-items: center;
      gap: 5px;
      flex: 1 1 240px;
      min-width: 0;
    }
    .rd-nav-group.hidden { display: none; }
    .rd-select {
      flex: 1 1 160px;
      min-width: 0;
      min-height: 34px;
      padding: 4px 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .rd-icon-btn {
      min-width: 34px;
      min-height: 34px;
      padding: 0 9px;
      font-size: 15px;
      font-weight: 800;
    }
    .rd-card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding-bottom: 10px;
      margin-bottom: 10px;
      border-bottom: 1px solid var(--border);
    }
    .rd-meta-line {
      font-size: 12.5px;
      color: var(--muted);
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .rd-card-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .rd-act-btn {
      min-height: 30px;
      padding: 3px 9px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.14s ease;
    }
    .rd-act-btn:hover { border-color: var(--cobalt-bd); color: var(--cobalt); }
    .rd-act-btn.is-on { background: var(--cobalt-soft); border-color: var(--cobalt-bd); color: var(--cobalt); }
    .rd-act-btn.is-done { background: var(--emerald-soft); border-color: var(--emerald-bd); color: var(--emerald); }
    .rd-act-btn.is-danger { color: var(--crimson); }
    .rd-act-btn.is-danger:hover { background: var(--crimson-soft); border-color: var(--crimson-bd); }
    .rd-hint-line {
      font-size: 12px;
      color: var(--muted);
      margin: -4px 0 10px;
    }
    .reading-passage-body {
      font-family: var(--font-serif);
      font-size: 17.5px;
      line-height: 1.92;
      color: var(--ink);
      background: #fcfdff;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 12px;
    }
    .rd-word {
      display: inline;
      padding: 0 1.5px;
      border-radius: 4px;
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease;
    }
    .rd-word:hover {
      background: rgba(37, 99, 235, 0.09);
      color: var(--cobalt);
    }
    .rd-word.is-active {
      background: var(--cobalt-soft);
      color: var(--cobalt);
      box-shadow: inset 0 -2px 0 var(--cobalt);
    }
    .rd-para {
      margin-bottom: 16px;
    }
    .rd-para:last-child {
      margin-bottom: 0;
    }
    .rd-para-tag {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      margin-right: 7px;
      border-radius: 6px;
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      color: var(--cobalt);
      font-family: var(--font-sans);
      font-size: 11px;
      font-weight: 800;
      vertical-align: 1px;
    }
    .rd-sent-block {
      display: inline;
      margin: 0;
    }
    .rd-sent-en {
      display: inline;
      line-height: 1.88;
    }
    .rd-sent-tail {
      white-space: nowrap;
    }
    .rd-sent-zh-btn {
      display: inline-block;
      font-family: var(--font-sans);
      font-size: 11px;
      font-weight: 700;
      color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 5px;
      padding: 0 5px;
      margin-left: 5px;
      line-height: 1.45;
      vertical-align: middle;
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .rd-sent-zh-btn:hover,
    .rd-sent-zh-btn.is-open {
      background: var(--cobalt-soft);
      border-color: var(--cobalt-bd);
      color: var(--cobalt);
    }
    .rd-sent-zh {
      display: block;
      font-family: var(--font-sans);
      font-size: 13.5px;
      line-height: 1.65;
      color: var(--ink-2);
      margin: 6px 0 10px;
      padding: 2px 0 2px 10px;
      border-left: 2.5px solid var(--cobalt-bd);
    }
    .rd-card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 12px;
      padding-top: 11px;
      border-top: 1px solid var(--border);
    }
    .rd-bt-box {
      background: var(--surface);
      border: 1.5px solid var(--cobalt-bd);
      border-radius: 12px;
      padding: 13px 14px;
      margin-top: 11px;
    }
    .rd-bt-zh {
      background: var(--paper);
      border: 1px solid var(--border);
      border-left: 3.5px solid var(--violet);
      border-radius: 9px;
      padding: 9px 12px;
      font-size: 14.5px;
      font-weight: 700;
      line-height: 1.65;
      color: var(--ink);
      margin: 8px 0;
    }
    .rd-bt-textarea {
      width: 100%;
      min-height: 68px;
      padding: 9px 11px;
      border-radius: 9px;
      border: 1.5px solid var(--border);
      background: var(--paper);
      color: var(--ink);
      font-family: var(--font-sans);
      font-size: 14.5px;
      line-height: 1.55;
      resize: vertical;
      outline: none;
    }
    .rd-bt-textarea:focus {
      border-color: var(--cobalt);
    }
    .rd-bt-compare {
      background: var(--paper);
      border: 1px solid var(--emerald-bd);
      border-left: 3.5px solid var(--emerald);
      border-radius: 9px;
      padding: 9px 12px;
      margin-top: 8px;
    }
    .rd-bt-kw {
      display: inline-block;
      font-size: 12px;
      font-weight: 700;
      padding: 1px 7px;
      border-radius: 999px;
      margin: 2px 4px 2px 0;
    }
    .rd-bt-kw.hit {
      background: var(--emerald-soft);
      color: var(--emerald);
      border: 1px solid var(--emerald-bd);
    }
    .rd-bt-kw.miss {
      background: var(--amber-soft);
      color: var(--amber);
      border: 1px solid var(--amber-bd);
    }
    .rd-bt-ai-card {
      background: var(--paper);
      border: 1px solid var(--violet-bd);
      border-left: 3.5px solid var(--violet);
      border-radius: 9px;
      padding: 10px 12px;
      margin-top: 8px;
      font-size: 13.5px;
      line-height: 1.6;
      color: var(--ink-2);
    }
    .rd-peek-card {
      background: var(--paper);
      border: 1.5px solid var(--cobalt-bd);
      border-left: 4px solid var(--cobalt);
      border-radius: 12px;
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .rd-peek-card.is-inline {
      display: block;
      margin: 8px 0 10px;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.08);
    }

    /* Independent Reading Vocab Book (看词知意) */
    .rv-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      border-left: 4px solid #059669;
      border-radius: 12px;
      padding: 10px 14px;
      margin-bottom: 10px;
      font-size: 13px;
      color: #065f46;
      font-weight: 700;
    }
    .rv-ctrl-bar {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
      margin-bottom: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .rv-flash-card {
      background: var(--paper);
      border: 1.5px solid #a7f3d0;
      border-top: 4px solid #059669;
      border-radius: 14px;
      padding: 18px 18px;
      margin-bottom: 12px;
      box-shadow: 0 4px 16px rgba(5, 150, 105, 0.08);
      text-align: center;
    }
    .rv-flash-word {
      font-family: var(--font-serif);
      font-size: 28px;
      font-weight: 800;
      color: var(--ink);
      margin-bottom: 4px;
    }
    .rv-flash-reveal {
      margin-top: 12px;
      padding: 12px 14px;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px solid var(--border);
      text-align: left;
      cursor: pointer;
    }
    .rv-item {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px 14px;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      transition: background 0.15s ease, border-color 0.15s ease;
    }
    .rv-item.is-known {
      background: #fafffd;
      border-color: #a7f3d0;
    }
    .rv-meaning-mask {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 7px;
      background: #f1f5f9;
      color: var(--cobalt);
      font-size: 12.5px;
      font-weight: 700;
      border: 1px dashed #93c5fd;
      cursor: pointer;
    }
    .rv-item.is-revealed .rv-meaning-mask { display: none; }
    .rv-item.is-masked:not(.is-revealed) .rv-meaning-body { display: none; }
    .para-glossary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 10px;
    }
    .para-glossary-col {
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
    }
    .para-glossary-col h4 {
      margin: 0 0 8px;
      font-size: 13.5px;
      color: var(--cobalt);
      font-weight: 800;
    }
    .para-glossary-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 3px 8px;
      margin: 2px 4px 2px 0;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--ink);
      cursor: pointer;
    }
    .para-glossary-chip:hover {
      border-color: var(--cobalt);
      color: var(--cobalt);
      background: var(--cobalt-soft);
    }

    /* 20-Word Group Sprint & Mini-Theater Styles */
    .gs-bar {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 13px;
      padding: 10px 13px;
      margin-bottom: 10px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .gs-bar-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .gs-title {
      font-size: 14px;
      font-weight: 800;
      color: var(--ink);
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
    }
    .gs-steps {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .gs-step {
      font-size: 12px;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--muted);
      cursor: pointer;
    }
    .gs-step.is-active {
      background: var(--cobalt-soft);
      border-color: var(--cobalt);
      color: var(--cobalt);
    }
    .gs-step.is-done {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
      color: var(--emerald);
    }
    .gs-progress-wrap {
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .gs-progress-track {
      flex: 1;
      height: 8px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      overflow: hidden;
    }
    .gs-progress-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, var(--cobalt), var(--violet));
      transition: width 0.25s ease;
    }
    .gs-progress-fill.is-done {
      background: var(--emerald);
    }
    .gs-progress-text {
      font-size: 12px;
      font-weight: 800;
      color: var(--ink-2);
      white-space: nowrap;
    }
    .gs-preview-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin: 10px 0 12px;
    }
    .gs-preview-item {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      transition: opacity 0.15s ease, background 0.15s ease, border-color 0.15s ease;
    }
    .gs-preview-item.is-family {
      border-left: 3.5px solid var(--violet);
    }
    .gs-family-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 10.5px;
      font-weight: 800;
      color: var(--violet);
      background: var(--violet-soft);
      border: 1px solid var(--violet-bd);
      border-radius: 999px;
      padding: 1px 7px;
      white-space: nowrap;
    }
    .recog-util-row {
      display: flex;
      justify-content: center;
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px dashed var(--border);
    }
    .gs-preview-item.is-slashed {
      background: var(--emerald-soft);
      border-style: dashed;
      border-color: var(--emerald-bd);
      opacity: 0.68;
    }
    .gs-preview-item.is-slashed .gs-preview-word {
      text-decoration: line-through;
      color: var(--emerald);
    }
    .gs-slash-btn {
      font-size: 11.5px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--paper);
      color: var(--ink-2);
      cursor: pointer;
    }
    .gs-slash-btn:hover {
      border-color: var(--emerald);
      color: var(--emerald);
    }
    .gs-slash-btn.is-slashed {
      background: var(--emerald);
      border-color: var(--emerald);
      color: #ffffff;
    }
    .gs-recog-stage {
      text-align: center;
      padding: 22px 12px 14px;
    }
    .gs-recog-word {
      font-family: var(--font-serif);
      font-size: 34px;
      font-weight: 800;
      color: var(--ink);
      line-height: 1.2;
      margin-bottom: 6px;
    }
    .gs-preview-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
    }
    .gs-word-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin: 8px 0;
    }
    .gs-wchip {
      font-size: 12px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--ink-2);
    }
    .due-forecast-box { margin: 10px 0 12px; padding: 10px 12px; border-radius: 12px; background: var(--surface, #f8fafc); border: 1px solid var(--border, #e2e8f0); }
    .due-forecast-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; font-size: 12.5px; }
    .due-forecast-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
    .due-fday { padding: 7px 6px; border-radius: 10px; border: 1px solid var(--border, #e2e8f0); background: #fff; text-align: center; }
    .due-fday.is-heavy { background: #fef2f2; border-color: #fecaca; }
    .due-fday.is-mid { background: #fffbeb; border-color: #fde68a; }
    .due-fday.is-light { background: #ecfdf5; border-color: #a7f3d0; }
    .due-fday-lbl { font-size: 11px; color: var(--muted, #64748b); font-weight: 700; }
    .due-fday-cnt { font-size: 15px; font-weight: 900; color: var(--ink, #0f172a); margin: 2px 0; }
    .due-fday.is-heavy .due-fday-cnt { color: #dc2626; }
    .due-fday.is-mid .due-fday-cnt { color: #d97706; }
    .due-fday.is-light .due-fday-cnt { color: #059669; }
    .due-fday-sub { font-size: 10.5px; color: var(--muted, #64748b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    @media (max-width: 768px) {
      .due-forecast-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
      .due-fday { padding: 6px 4px; }
      .due-fday-cnt { font-size: 13.5px; }
    }
    @media (min-width: 1600px) {
      .due-forecast-box { padding: 12px 16px; }
      .due-forecast-grid { gap: 10px; }
      .due-fday { padding: 10px 8px; }
      .due-fday-cnt { font-size: 16.5px; }
    }
    .ant-link-btn {
      appearance: none;
      border: none;
      background: transparent;
      padding: 0;
      color: var(--cobalt);
      font-weight: 800;
      font-size: inherit;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-color: rgba(30, 64, 175, 0.35);
      cursor: pointer;
    }
    .ant-link-btn:hover { text-decoration-color: var(--cobalt); }
    .ant-inline-card {
      margin-top: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--cobalt-bd);
      background: var(--cobalt-soft);
      font-size: 13px;
      line-height: 1.55;
      color: var(--ink);
    }
    .ant-inline-head {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 4px;
    }
    .rel-rows {
      display: flex;
      flex-direction: column;
      gap: 5px;
      width: 100%;
    }
    .rel-row {
      display: flex;
      align-items: baseline;
      gap: 6px;
      flex-wrap: wrap;
      line-height: 1.55;
    }
    .rel-row-label {
      font-size: 11.5px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 6px;
      background: var(--surface, #f1f5f9);
      color: var(--ink-2, #475569);
      border: 1px solid var(--border);
      flex: 0 0 auto;
    }
    .rel-row-val {
      flex: 1;
      min-width: 0;
      word-break: break-word;
    }
    .rel-ext-link {
      color: var(--cobalt);
      font-weight: 700;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-style: dashed;
      text-decoration-color: rgba(30, 64, 175, 0.35);
    }
    .rel-ext-link:hover {
      text-decoration-style: solid;
      text-decoration-color: var(--cobalt);
    }
    .usage-ex-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
      width: 100%;
    }
    .usage-ex-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding-bottom: 6px;
      border-bottom: 1px dashed var(--border);
    }
    .usage-ex-item:last-child {
      padding-bottom: 0;
      border-bottom: none;
    }
    .usage-ex-tag {
      display: inline-flex;
      align-items: center;
      font-size: 11px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 5px;
      background: var(--emerald-soft, #ecfdf5);
      color: var(--emerald, #047857);
      border: 1px solid var(--emerald-bd, #a7f3d0);
      margin-right: 6px;
      vertical-align: middle;
    }
    @media (max-width: 768px) {
      .rel-row { gap: 5px; }
      .rel-row-label { font-size: 11px; padding: 1px 5px; }
      .usage-ex-tag { font-size: 10.5px; }
    }
    @media (min-width: 1600px) {
      .rel-rows { gap: 6px; }
      .rel-row-label { font-size: 12px; }
      .usage-ex-tag { font-size: 11.5px; }
    }
    .flatten-cap-chips { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
    .flatten-preview-box {
      border: 1px solid var(--border);
      background: var(--surface, #f8fafc);
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 12px;
      font-size: 13px;
    }
    .flatten-preview-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .fp-chip {
      display: inline-flex;
      align-items: center;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      border: 1px solid var(--border);
      background: #fff;
      color: var(--ink-2);
    }
    .fp-chip.is-zero { background: #ecfdf5; border-color: #a7f3d0; color: #047857; }
    .fp-chip.is-mid { background: #eff6ff; border-color: #bfdbfe; color: #1e40af; }
    .fp-chip.is-full { background: #fffbeb; border-color: #fde68a; color: #b45309; }
    .forecast-strip-wrap { margin: 0 0 8px; }
    .forecast-strip-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 11px;
      border-radius: 10px;
      background: #ffffff;
      border: 1px solid var(--border, #e2e8f0);
      font-size: 12px;
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .forecast-strip-bar::-webkit-scrollbar { display: none; }
    .fs-pills {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex-wrap: nowrap;
      white-space: nowrap;
    }
    .fs-label { font-weight: 800; color: var(--ink, #0f172a); margin-right: 2px; white-space: nowrap; }
    .fs-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      border: 1px solid var(--border, #e2e8f0);
      background: var(--surface, #f8fafc);
      color: var(--ink-2, #334155);
      white-space: nowrap;
    }
    .fs-pill.is-heavy { background: #fef2f2; border-color: #fecaca; color: #dc2626; }
    .fs-pill.is-mid { background: #fffbeb; border-color: #fde68a; color: #b45309; }
    .fs-pill.is-light { background: #ecfdf5; border-color: #a7f3d0; color: #047857; }
    .fs-right { display: inline-flex; align-items: center; gap: 8px; margin-left: auto; white-space: nowrap; flex-shrink: 0; }
    .fs-tip { font-size: 11.5px; font-weight: 800; white-space: nowrap; }
    .fs-toggle {
      appearance: none;
      border: 1px solid var(--border, #cbd5e1);
      background: var(--surface, #f8fafc);
      color: var(--cobalt, #1e40af);
      border-radius: 999px;
      padding: 2px 9px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .fs-toggle:hover { background: var(--cobalt-soft, #eff6ff); border-color: var(--cobalt-bd, #bfdbfe); }
    .forecast-strip-detail .due-forecast-box { margin: 6px 0 0; }
    @media (max-width: 768px) {
      .forecast-strip-bar { padding: 5px 8px; gap: 6px; }
      .fs-tip { display: none; }
      .fs-pill { padding: 2px 6px; font-size: 11px; }
    }
    @media (min-width: 1200px) and (max-width: 1599px) {
      .forecast-strip-bar { padding: 5px 11px; }
    }
    @media (min-width: 1600px) {
      .forecast-strip-bar { padding: 8px 14px; font-size: 13px; }
      .fs-pill { padding: 3px 9px; font-size: 12.5px; }
      .fs-tip, .fs-toggle { font-size: 12.5px; }
    }
    .gs-wchip.is-peeked {
      background: var(--amber-soft);
      border-color: var(--amber-bd);
      color: var(--amber);
    }
    .gs-gate-box {
      background: var(--emerald-soft);
      border: 1.5px solid var(--emerald-bd);
      border-radius: 12px;
      padding: 12px 14px;
      margin-top: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .gs-gate-box.has-peeked {
      background: var(--amber-soft);
      border-color: var(--amber-bd);
    }
    .rd-q-box {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
    }
    .rd-q-item {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 11px 13px;
    }
    .rd-q-title {
      font-weight: 800;
      color: var(--ink);
      font-size: 14px;
      margin-bottom: 7px;
    }
    .rd-q-opts {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .rd-q-opt {
      padding: 6px 12px;
      border-radius: 9px;
      border: 1.5px solid var(--border);
      background: var(--paper);
      color: var(--ink-2);
      font-size: 13px;
      font-weight: 700;
      min-height: 36px;
      text-align: left;
    }
    .rd-q-opt.is-ok {
      background: var(--emerald-soft);
      border-color: var(--emerald);
      color: var(--emerald);
    }
    .rd-q-opt.is-err {
      background: var(--crimson-soft);
      border-color: var(--crimson);
      color: var(--crimson);
    }
    .rd-sentence-item {
      background: var(--paper);
      border: 1px solid var(--border);
      border-left: 4px solid var(--cobalt);
      border-radius: 11px;
      padding: 11px 13px;
      margin-bottom: 9px;
    }
    .rd-sentence-item.is-weak-sent { border-left-color: var(--crimson); }

    /* AI Passage Generator Panel */
    .ai-gen-panel {
      background: var(--violet-soft);
      border: 1.5px solid var(--violet-bd);
      border-radius: 13px;
      padding: 12px 14px;
      margin-bottom: 11px;
    }
    .ai-cfg-box {
      background: var(--paper);
      border: 1px solid var(--violet-bd);
      border-radius: 11px;
      padding: 11px 13px;
      margin-top: 9px;
    }
    .ai-cfg-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-top: 8px;
    }
    .ai-field label {
      display: block;
      font-size: 12px;
      font-weight: 800;
      color: var(--ink-2);
      margin-bottom: 3px;
    }
    .ai-input {
      width: 100%;
      padding: 7px 10px;
      border-radius: 8px;
      border: 1.5px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      font-size: 13.5px;
      min-height: 36px;
      outline: none;
    }
    .ai-input:focus {
      border-color: var(--violet);
      background: var(--paper);
    }
    .ai-status-line {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--ink-2);
    }
    .ai-status-line.ok { color: var(--emerald); }
    .ai-status-line.err { color: var(--crimson); }
    .chip-btn.is-ai {
      border-style: dashed;
      border-color: var(--violet-bd);
    }
    @media (max-width: 640px) {
      .ai-cfg-grid { grid-template-columns: 1fr; }
      .ai-input { font-size: 16px; }
    }

    @media (max-width: 780px) {
      .topbar, .panel, .modal-card {
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
      }
      .date-select {
        font-size: 16px;
        min-height: 40px;
      }
      .date-count-pill {
        margin-left: 0;
      }
    }

    @media (max-width: 640px) {
      .app-shell { padding: 6px 8px calc(64px + env(safe-area-inset-bottom)); }
      .topbar { padding: 7px 9px; margin-bottom: 6px; }
      .topbar-head { gap: 4px; margin-bottom: 5px; }
      .brand-title h1 { font-size: 14px; }
      .title-num-prefix { display: none; }
      .brand-badge { display: none; }
      .sync-bar { gap: 4px; }
      .mob-kpi-toggle { display: inline-flex; align-items: center; gap: 3px; }
      .cloud-pill, .sync-btn { min-height: 27px; padding: 2px 7px; font-size: 11px; }
      .tab-ext { display: none; }
      .mob-hide { display: none; }
      .kpi-strip { display: none; }
      .kpi-strip.is-open { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 3px; margin-bottom: 6px; }
      .kpi-pill { padding: 3px 2px; border-radius: 7px; }
      .kpi-pill strong { font-size: 12px; }
      .kpi-pill span { font-size: 9px; }
      .mode-tabs {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        gap: 5px;
        padding-bottom: 1px;
      }
      .mode-tabs::-webkit-scrollbar { display: none; }
      .mode-tab {
        flex: 0 0 auto;
        min-height: 32px;
        padding: 4px 10px;
        font-size: 12px;
        gap: 2px;
        border-radius: 8px;
        white-space: nowrap;
      }
      .daily-plan-bar { flex-wrap: wrap; padding: 6px 10px; margin-bottom: 6px; gap: 6px; }
      .dp-stats { flex: 1 1 auto; min-width: 0; gap: 6px; font-size: 12px; flex-wrap: wrap; }
      .dp-actions { flex-wrap: wrap; gap: 6px; margin-left: auto; }
      .dp-actions:has(#btnDpAdvanceDue) { flex: 1 1 100%; justify-content: space-between; margin-left: 0; }
      #btnDpAdvanceDue { width: 100%; justify-content: center; padding: 6px 10px; font-size: 12.5px; }
      .dp-pill { padding: 2px 8px; font-size: 12px; white-space: nowrap; }
      .dp-progress-track { width: 44px; }
      #btnDpGoDue { display: none; }
      .gs-preview-grid { grid-template-columns: 1fr; }
      .panel { padding: 10px; margin-bottom: 8px; }
      .ctrl-group { gap: 6px; }
      .ctrl-row { gap: 5px; }
      .submode-bar { gap: 6px; margin-bottom: 6px; }
      .submode-btn { min-height: 34px; font-size: 12px; padding: 5px 8px; }
      .reading-passage-body { font-size: 16px; padding: 12px 12px; line-height: 1.8; }
      .rd-top-bar { padding: 6px 8px; gap: 5px; }
      .rd-nav-group { flex: 1 1 100%; }
      .rd-select { font-size: 16px; min-height: 36px; }
      .rd-bt-textarea { font-size: 16px; }
      .filter-summary-bar { padding: 4px 8px; margin-bottom: 6px; }
      .filter-summary-text { font-size: 11.5px; }
      .filter-toggle-btn { min-height: 26px; padding: 3px 8px; font-size: 11px; }
      .choice-grid { grid-template-columns: 1fr; }
      .compare-grid { grid-template-columns: 1fr; }
      .train-card { padding: 10px 9px; margin-bottom: 8px; }
      .card-meta-top {
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 6px;
        row-gap: 5px;
        column-gap: 6px;
      }
      .card-meta-top .meta-badges {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        min-width: 0;
        flex: 1 1 auto;
      }
      .card-meta-top #wordStatusBadge,
      .card-meta-top #wordDateBadge,
      .card-meta-top #retryBadge { display: none !important; }
      .card-meta-top .qtype-badge {
        font-size: 10.5px;
        padding: 2px 7px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 165px;
        flex-shrink: 0;
      }
      .card-meta-top .tier-badge,
      .card-meta-top .streak-badge {
        font-size: 10.5px;
        padding: 2px 7px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
        flex-shrink: 0;
      }
      .card-meta-top .queue-info {
        font-size: 11px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
      }
      .prompt-stage { padding: 9px 8px; margin-bottom: 8px; }
      .prompt-word { font-size: 24px; margin-bottom: 4px; }
      .audio-row { display: flex; flex-wrap: nowrap; justify-content: center; gap: 5px; }
      .audio-row .audio-btn {
        flex: 1 1 0;
        min-width: 0;
        min-height: 34px;
        padding: 5px 6px;
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .audio-btn { min-height: 36px; padding: 6px 10px; font-size: 12.5px; }
      .answer-input { min-height: 42px; padding: 8px 11px; }
      .mistake-compare-card, .word-detail-card, .retype-box { padding: 8px 10px; }
      .btn { min-height: 38px; padding: 6px 11px; font-size: 13.5px; }
      .accent-toggle { margin-left: 0; }
      .sd-card { padding: 11px 10px 12px; }
      .sd-card.is-focus .sd-inner { padding: 14px 10px; }
      .sd-zh { font-size: 17px; margin: 4px 0 10px; }
      .sd-slots { gap: 11px 6px; margin: 10px 0 12px; padding: 4px 0; }
      .sd-word-input, .sd-punct, .sd-plain-word { font-size: 17px; }
      .sd-word-input { min-width: 2.6ch; padding: 2px 2px 3px; }
      .sd-stats-bar { font-size: 11.5px; padding: 5px 11px; gap: 6px 10px; margin-bottom: 10px; }
      .sd-feedback { font-size: 12px; margin-bottom: 9px; }
      .sd-ctrl-primary { gap: 6px; }
      .sd-ctrl-secondary { gap: 6px; }
      .sd-kbd { display: none; }
    }
    @media (max-width: 820px) {
      .sd-kbd { display: none; }
    }

    /* Wide-screen Reading Side-by-Side Split (>=1280px) */
    .rd-split-grid { display: block; }
    @media (min-width: 1280px) {
      .rd-split-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.18fr) minmax(300px, 0.82fr);
        gap: 18px;
        align-items: start;
      }
      .rd-split-right {
        position: sticky;
        top: 16px;
        max-height: calc(100vh - 36px);
        overflow-y: auto;
        padding-right: 2px;
      }
      .rd-split-left .reading-passage-body {
        margin-bottom: 0;
      }
    }

    /* Right Collapsible Companion Rail Inner UI */
    .rr-head {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .rr-tabs {
      flex: 1 1 auto;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 4px;
      padding: 3px;
      border-radius: 14px;
      background: rgba(0, 0, 0, 0.045);
    }
    .rr-tab-btn {
      height: 32px;
      border: none;
      border-radius: 11px;
      background: transparent;
      color: var(--ink-2);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      padding: 0 4px;
      white-space: nowrap;
      transition: background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
    }
    .rr-tab-btn.active {
      background: #ffffff;
      color: var(--cobalt);
      box-shadow: 0 2px 8px rgba(0, 113, 227, 0.14);
    }
    .rr-toggle-btn {
      width: 32px;
      height: 32px;
      border-radius: 11px;
      border: 1px solid rgba(0, 0, 0, 0.08);
      background: rgba(255, 255, 255, 0.78);
      color: var(--muted);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .rr-toggle-btn:hover {
      background: #ffffff;
      color: var(--ink);
    }
    html.alg-right-collapsed #appleRightRail .rr-head {
      justify-content: center;
    }
    .rr-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      padding-right: 2px;
    }
    #appleRightRail details.drawer {
      display: none;
      border: none;
      background: transparent;
      box-shadow: none;
      padding: 0;
      margin: 0;
    }
    #appleRightRail details.drawer.rr-active-drawer {
      display: block !important;
    }
    #appleRightRail details.drawer > summary {
      display: none;
    }
    #appleRightRail .mini-list {
      max-height: none;
      overflow-y: visible;
    }
  </style>
</head>
<body>
  <noscript>
    <div style="max-width:640px;margin:20px auto;padding:16px 18px;background:#fffbeb;border:2px solid #f59e0b;border-radius:12px;color:#92400e;font-family:-apple-system,BlinkMacSystemFont,sans-serif;line-height:1.6;">
      <strong>⚠️ 当前预览环境未启用 JavaScript（例如 iPhone 自带「文件」App）</strong><br/>
      本页面为交互式训练台，需要 JavaScript 才能加载词库、发音与云端同步。<br/>
      请使用 <strong>Safari 浏览器网址</strong> 或 iPhone <strong>Documents App</strong> 打开此页面。
    </div>
  </noscript>
  <div class="app-shell">
    <header class="topbar">
      <div class="topbar-head">
        <div class="brand-title">
          <h1><span class="title-num-prefix">03_</span>雅思综合实战训练台</h1>
          <span class="brand-badge">6.5→7.0 三端云同步版</span>
        </div>
        <div class="sync-bar">
          <button type="button" class="sync-btn mob-kpi-toggle" id="btnMobKpiToggle" aria-expanded="false">📊 <span id="mobKpiBrief">0/0</span> ▾</button>
          <a class="sync-btn" href="./checkin.html?view=schedule" title="查看13周课表" style="text-decoration:none;">🗓️ 课表</a>
          <button type="button" class="cloud-pill cloud-local" id="btnCloudSync" title="点击配置私人口令开启三端云同步或切换本地模式">🔒 仅本地保存</button>
          <div class="backup-menu-wrap">
            <button type="button" class="sync-btn" id="btnBackupToggle" aria-expanded="false" aria-controls="backupDropdown">⚙️ <span class="tab-ext">进度</span>备份 ▾</button>
            <div class="backup-dropdown hidden" id="backupDropdown">
              <button type="button" class="sync-btn primary" id="btnExportJson">💾 导出进度文件</button>
              <button type="button" class="sync-btn" id="btnImportJson">📥 导入进度文件</button>
              <button type="button" class="sync-btn" id="btnCopySync">📋 复制进度给反重力</button>
              <button type="button" class="sync-btn" id="btnFlattenBacklog">🗓️ 展平未来排期...</button>
              <button type="button" class="sync-btn" id="btnUndoFlatten" style="display:none;">↩️ 撤回上次展平</button>
              <button type="button" class="sync-btn" id="btnBackupCheckUpdate">🔄 检查更新</button>
            </div>
          </div>
          <input type="file" id="fileImportInput" accept=".json,application/json" hidden />
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-pill kpi-star"><strong id="kpiStarred">0</strong><span>☆ 重灾区</span></div>
        <div class="kpi-pill kpi-forg"><strong id="kpiForgotten">0</strong><span>🔴 遗忘词</span></div>
        <div class="kpi-pill kpi-new"><strong id="kpiNew">0</strong><span>⬜ 未学</span></div>
        <div class="kpi-pill kpi-mast"><strong id="kpiMastered">0</strong><span>🟢 已掌握</span></div>
        <div class="kpi-pill kpi-stat"><strong id="kpiToday">0 / 0%</strong><span>今日已刷</span></div>
      </div>

      <nav class="mode-tabs" role="tablist">
        <button type="button" class="mode-tab active" data-tab="vocab" role="tab" aria-selected="true">🧠 刷词<span class="tab-ext">听写</span></button>
        <button type="button" class="mode-tab" data-tab="reading" role="tab" aria-selected="false">📖 语境<span class="tab-ext">阅读</span></button>
        <button type="button" class="mode-tab" data-tab="listening" role="tab" aria-selected="false">🎧 精听<span class="tab-ext">连读</span></button>
        <button type="button" class="mode-tab" data-tab="paraphrase" role="tab" aria-selected="false">🔀 同义<span class="tab-ext">替换</span></button>
        <button type="button" class="mode-tab" data-tab="grammar" role="tab" aria-selected="false">✍️ 写作<span class="tab-ext">实战</span></button>
        <button type="button" class="mode-tab" data-tab="speaking" role="tab" aria-selected="false">🎙️ 口语<span class="tab-ext">实战</span></button>
      </nav>
    </header>

    <!-- MODULE 1: MIXED VOCABULARY TRAINER -->
    <section id="tabVocab">
      <div class="daily-plan-bar" id="dailyPlanBar"></div>
      <div class="forecast-strip-wrap" id="vocabForecastStrip"></div>
      <div class="submode-bar hidden" id="vocabSubBar">
        <button type="button" class="submode-btn active" data-vsub="due">⏰ 复习 <span class="cp-sub-badge" id="dueReviewSubBadge">0词</span></button>
        <button type="button" class="submode-btn" data-vsub="group">🎯 20词学新词</button>
      </div>

      <div class="gs-bar hidden" id="vocabDueBar"></div>
      <div id="vocabDueOverviewPane" class="hidden"></div>
      <div id="vocabDueDonePane" class="hidden"></div>
      <div class="gs-bar" id="vocabGroupBar"></div>
      <div id="vocabGroupPreviewPane"></div>
      <div id="vocabGroupRecognizePane" class="hidden"></div>
      <div id="vocabGroupDonePane" class="hidden"></div>
      <div class="gs-bar hidden" id="vocabCheckpointBar"></div>
      <div id="vocabCheckpointOverviewPane" class="hidden"></div>
      <div id="vocabCheckpointDonePane" class="hidden"></div>
      <div class="gs-bar hidden" id="vocabTodayBar"></div>
      <div id="vocabTodayOverviewPane" class="hidden"></div>
      <div id="vocabTodayDonePane" class="hidden"></div>

      <div id="vocabDrillPane" class="hidden">
      <div id="vocabFilterWrap">
      <div class="filter-summary-bar" id="vocabFilterBar">
        <span class="filter-summary-text" id="vocabFilterSummary">🎛️ 刷词范围：已学词复习池 · 待测 0 词</span>
        <button type="button" class="filter-toggle-btn" id="btnToggleVocabFilter" aria-expanded="false" aria-controls="vocabFilterPanel">展开设置 ▾</button>
      </div>
      <div class="panel hidden" id="vocabFilterPanel">
        <div class="ctrl-group">
          <div class="ctrl-row hidden" id="scopeRow">
            <span class="ctrl-label">排课范围</span>
            <button type="button" class="chip-btn violet active" data-scope="learned" id="btnScopeLearned">📚 已学词复习池 (<span id="learnedGroupScopeCount">0</span>)</button>
            <button type="button" class="chip-btn" data-scope="weak">🔴 遗忘与重灾区</button>
            <button type="button" class="chip-btn" data-scope="notebook" id="btnScopeNotebook">📌 阅读生词本 (<span id="notebookScopeCount">0</span>)</button>
            <button type="button" class="chip-btn violet" data-scope="confused" id="btnScopeConfused">🧩 易混词对 (<span id="confusedScopeCount">0</span>)</button>
          </div>
          <div class="ctrl-row">
            <span class="ctrl-label">混合题型</span>
            <button type="button" class="type-toggle on" data-qtype="en2zh">☑ 看英写中</button>
            <button type="button" class="type-toggle on" data-qtype="zh2en">☑ 听音看意拼词</button>
            <button type="button" class="type-toggle on" id="btnRetypeToggle" title="拼写出错或揭晓后顺手再敲对1遍，巩固肌肉记忆">☑ 错词再敲1遍</button>
            <button type="button" class="accent-toggle" id="btnAccent">🇬🇧 英音 en-GB</button>
          </div>
        </div>
      </div>
      </div>

      <article class="train-card" id="vocabCard">
        <div class="card-meta-top">
          <div class="meta-badges">
            <span class="qtype-badge qt-en2zh" id="qTypeBadge">看英写中</span>
            <span class="status-badge st-starred" id="wordStatusBadge">🔴 ☆重灾区</span>
            <button type="button" class="tier-badge is-active" id="btnToggleWordTier" title="点击切换：👁️ 仅认读（免拼写） / ✍️ 产出拼写">✍️ 产出</button>
            <span class="date-badge" id="wordDateBadge"></span>
            <span class="streak-badge hidden" id="streakBadge"></span>
            <span class="cooling-badge hidden" id="coolingBadge"></span>
            <span class="retry-badge hidden" id="retryBadge">🔄 错题稍后随机重测</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="queue-info" id="queueInfo">第 1 题 · 错题队列 0</span>
            <button type="button" class="btn btn-sm hidden" id="btnCardQuickSettings" title="题型与音色" style="padding:2px 7px;min-height:24px;font-size:12px;line-height:1.2;">⚙️</button>
            <button type="button" class="btn btn-sm hidden" id="btnCardQuickOverview" title="返回总览" style="padding:2px 7px;min-height:24px;font-size:12px;line-height:1.2;">📋</button>
          </div>
        </div>

        <div class="prompt-stage" id="promptStage">
          <!-- Rendered dynamically -->
        </div>

        <div id="vocabSynChoiceZone" class="choice-grid hidden" style="margin-top:12px;"></div>

        <form class="answer-form" id="vocabForm" autocomplete="off">
          <div id="inflectCalloutBar" class="tr-inflect-callout hidden" role="status"></div>
          <input
            type="text"
            id="vocabInput"
            class="answer-input"
            placeholder="请输入中文释义（或直接回车揭晓答案）..."
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            spellcheck="false"
          />
          <div id="synonymHintBar" class="synonym-hint-bar hidden" role="status" aria-live="polite"></div>
          <div class="btn-row" id="preSubmitRow">
            <button type="submit" class="btn btn-primary" id="btnSubmitVocab">提交核对 (Enter)</button>
            <button type="button" class="btn btn-violet hidden" id="btnHint">💡 提示首字母与词长</button>
            <button type="button" class="btn" id="btnSkipVocab">跳过 / 不会（看答案）</button>
            <button type="button" class="btn btn-sm qs-slash-subtle hidden" id="btnGroupSlashCard" style="margin-left:auto;" title="连点两次：移入已掌握并跳过本组">⚡ 太熟斩词</button>
            <button type="button" class="btn btn-sm qs-slash-subtle hidden" id="btnTodayQuickClear" style="margin-left:auto;" title="已完全掌握：直接从今日巩固清单清除">⚡ 已熟秒清</button>
          </div>
        </form>

        <div class="result-box hidden" id="vocabResultBox">
          <!-- Feedback + Diff + Full Details + Quick Status -->
        </div>
      </article>
      </div>

      <div id="vocabDrawersHome">
      <details class="drawer" id="swFlashDrawer">
        <summary>
          <span>⚡ 口语/写作词伙闪卡（已熟 <span id="swFlashProgressText">0/68</span> · 独立不占复习池）</span>
          <span>点击展开 ▾</span>
        </summary>
        <div style="margin-top:10px;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
            <button type="button" class="chip-btn active" data-swf-skill="all">全部</button>
            <button type="button" class="chip-btn" data-swf-skill="speaking">🗣️ 口语</button>
            <button type="button" class="chip-btn" data-swf-skill="writing">✍️ 写作</button>
            <button type="button" class="btn btn-sm" id="btnSwFlashReset" style="margin-left:auto;">🔄 重置进度</button>
          </div>
          <div id="swFlashCardMount" class="swf-box"><span style="color:var(--muted);font-size:13px;">展开后自动加载词伙闪卡...</span></div>
        </div>
      </details>
      <details class="drawer" id="notebookDrawer">
        <summary>
          <span>📌 阅读生词本 · 短文生词速览（共 <span id="notebookCount">0</span> 词 · 云端同步）</span>
          <span>点击展开 ▾</span>
        </summary>
        <div style="margin-top:10px;">
          <div class="btn-row" style="margin-bottom:8px;">
            <button type="button" class="btn btn-primary btn-sm" id="btnDrillNotebook">🧠 刷词听写生词本</button>
            <button type="button" class="btn btn-violet btn-sm" id="btnReadNotebook">📖 用生词连句阅读</button>
            <button type="button" class="btn btn-danger btn-sm" id="btnStarAllNotebook">🚨 全部标为 ☆重灾区</button>
            <button type="button" class="btn btn-sm" id="btnCopyNotebook">📋 复制词伙清单</button>
            <button type="button" class="btn btn-sm" id="btnClearNotebook">🧹 清空生词本</button>
          </div>
          <div class="mini-list" id="notebookList"></div>
        </div>
      </details>

      <details class="drawer" id="confusedPairsDrawer">
        <summary>
          <span>🧩 我的高频易混串词榜（共 <span id="confusedPairCount">0</span> 组 · 云端同步）</span>
          <span>点击展开 ▾</span>
        </summary>
        <div style="margin-top:10px;">
          <div class="btn-row" style="margin-bottom:8px;">
            <button type="button" class="btn btn-violet btn-sm" id="btnPracticeAllConfused">🎯 专练这些易混词</button>
            <button type="button" class="btn btn-sm" id="btnClearConfused">🧹 清空记录</button>
          </div>
          <div class="mini-list" id="confusedPairsList"></div>
        </div>
      </details>
      </div>
    </section>

    <!-- MODULE 1C: CONTEXTUAL MICRO-READING LAB -->
    <section id="tabReading" class="hidden">
      <div id="readMistakeShell" class="rm-wrap">
        <div class="cb-pools" id="rmSubBar">
          <button type="button" class="cb-pool-btn active" data-rmsub="mistakes">🔴 阅读错题重做 (<span id="rmCntLeft">0</span>)</button>
          <button type="button" class="cb-pool-btn" data-rmsub="paraphrase">🔀 同义替换</button>
        </div>
        <div class="cb-card" id="rmCard">
          <div style="text-align:center;color:var(--muted);padding:18px;font-size:13.5px;">正在加载飞书阅读错题库...</div>
        </div>
      </div>
      <div class="rd-top-bar hidden">
        <div class="rd-seg" id="readingSubBar">
          <button type="button" class="rd-seg-btn active" data-rsub="passages">📖 微短文 (16)</button>
          <button type="button" class="rd-seg-btn" data-rsub="myfeed">🧩 生词连句</button>
          <button type="button" class="rd-seg-btn" data-rsub="rvocab">📗 阅读生词本 (<span id="rvocabTabCount">0</span>)</button>
        </div>
        <div class="rd-nav-group" id="readingPassageNavWrap">
          <button type="button" class="btn btn-sm rd-icon-btn" id="btnReadPrev" title="上一篇">‹</button>
          <select id="readingPassageSelect" class="rd-select" aria-label="选择微短文"></select>
          <button type="button" class="btn btn-sm rd-icon-btn" id="btnReadNext" title="下一篇">›</button>
          <button type="button" class="btn btn-sm" id="btnReadRandom" title="随机抽一篇未读短文">🎲 随机</button>
          <button type="button" class="btn btn-violet btn-sm" id="btnToggleAiGen" aria-expanded="false">✨ AI 生成</button>
        </div>
      </div>

      <div id="readingPassagesPane" class="hidden">
        <div class="ai-gen-panel hidden" id="aiGenPanel">
          <div class="ctrl-group">
            <div class="ctrl-row" id="aiPoolRow">
              <span class="ctrl-label">抽词范围</span>
              <button type="button" class="chip-btn violet active" data-aipool="mastered">🟢 已掌握词随机 (<span id="aiMasteredPoolCount">0</span>)</button>
              <button type="button" class="chip-btn violet" data-aipool="weak">🔴 遗忘+生词本优先</button>
              <button type="button" class="chip-btn violet" data-aipool="all">🎲 全库随机抽词</button>
              <select id="aiWordCountSelect" class="date-select" aria-label="抽词数量" style="min-height:32px;padding:3px 8px;font-size:12.5px;">
                <option value="10">抽 10 词（~230词 · 2段）</option>
                <option value="12" selected>抽 12 词（~280词 · 3段 推荐）</option>
                <option value="15">抽 15 词（~330词 · 3段）</option>
              </select>
              <select id="aiTopicSelect" class="date-select" aria-label="短文话题" style="min-height:32px;padding:3px 8px;font-size:12.5px;">
                <option value="随机雅思高频话题">话题：随机雅思话题</option>
                <option value="科技与人工智能">话题：科技与 AI</option>
                <option value="城市规划与环境保护">话题：城市与环保</option>
                <option value="教育学习与职场发展">话题：教育与职场</option>
                <option value="商业创新与消费趋势">话题：商业与消费</option>
                <option value="健康生活与心理学">话题：健康与心理</option>
              </select>
            </div>
            <div class="ctrl-row">
              <button type="button" class="btn btn-violet btn-sm" id="btnAiGenerate">✨ 立即随机抽词生成短文</button>
              <button type="button" class="btn btn-sm" id="btnToggleAiCfg" aria-expanded="false">⚙️ 接口设置（云影 API / DeepSeek）</button>
              <span class="ai-status-line" id="aiGenStatus">免 VPN 直连（预设云影 API · Key 随云端同步口令三端共享，不写入公开源码）</span>
            </div>
          </div>

          <div class="ai-cfg-box hidden" id="aiCfgBox">
            <div class="ctrl-row" id="aiPresetRow" style="margin-bottom:4px;">
              <span class="ctrl-label">免梯预设</span>
              <button type="button" class="chip-btn" data-aipreset="yyapi">☁️ 云影 API（默认）</button>
              <button type="button" class="chip-btn" data-aipreset="deepseek">🐋 DeepSeek 官方</button>
              <button type="button" class="chip-btn" data-aipreset="siliconflow">⚡ 硅基流动</button>
            </div>
            <div class="ai-cfg-grid">
              <div class="ai-field">
                <label for="aiBaseUrlInput">接口地址（Base URL，自动拼 /chat/completions）</label>
                <input type="text" id="aiBaseUrlInput" class="ai-input" placeholder="https://www.yyapi.cloud/v1" />
              </div>
              <div class="ai-field">
                <label for="aiApiKeyInput">API Key（☁️ 随 Supabase 口令三端同步，不写入公开源码；建议后台设小额上限）</label>
                <div style="display:flex;gap:5px;">
                  <input type="password" id="aiApiKeyInput" class="ai-input" placeholder="粘贴 sk-..." autocomplete="off" />
                  <button type="button" class="btn btn-sm" id="btnToggleKeyVis" style="flex:0 0 auto;min-height:36px;">👁️</button>
                </div>
              </div>
              <div class="ai-field" style="grid-column:1 / -1;">
                <label for="aiModelInput">模型名称（可直接点选常用或点“拉取可用模型”）</label>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
                  <input type="text" id="aiModelInput" class="ai-input" style="flex:1 1 200px;" placeholder="deepseek-v4.1-flash" />
                  <select id="aiModelSelect" class="ai-input hidden" style="flex:1 1 200px;"></select>
                  <button type="button" class="btn btn-sm" id="btnAiFetchModels" style="min-height:36px;">🔍 拉取可用模型</button>
                  <button type="button" class="btn btn-sm" id="btnAiTestConn" style="min-height:36px;">🧪 测试连接</button>
                  <button type="button" class="btn btn-primary btn-sm" id="btnAiSaveCfg" style="min-height:36px;">💾 保存并同步云端</button>
                </div>
                <div class="ctrl-row" id="aiQuickModelRow">
                  <button type="button" class="chip-btn" data-aimodel="deepseek-v4.1-flash">deepseek-v4.1-flash</button>
                  <button type="button" class="chip-btn" data-aimodel="deepseek-v4-pro">deepseek-v4-pro</button>
                  <button type="button" class="chip-btn" data-aimodel="gemini-2.5-flash">gemini-2.5-flash</button>
                  <button type="button" class="chip-btn" data-aimodel="gpt-4o-mini">gpt-4o-mini</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <article class="train-card" id="readingCard">
          <div class="rd-card-head">
            <div class="rd-meta-line">
              <span id="readingBadge">⭐ 专攻短文</span>
              <span>·</span>
              <span id="readingProgressInfo">已读 0 / ${READING_PASSAGES.length} 篇</span>
            </div>
            <div class="rd-card-actions">
              <button type="button" class="rd-act-btn" id="btnReadSpeakAll">🔊 朗读</button>
              <button type="button" class="rd-act-btn" id="btnReadToggleZh">🈶 逐句译文</button>
              <button type="button" class="rd-act-btn is-danger hidden" id="btnReadDeleteAi" title="删除此篇 AI 短文">🗑️</button>
            </div>
          </div>

          <h2 class="grammar-rule-title" id="readingTitle" style="margin-bottom:6px;"></h2>
          <div class="rd-hint-line" id="readingHintLine">点击文中任意单词就地查词与发音（再点一次隐藏），可收藏入生词本；点句末「译」可单句展开译文</div>

          <div class="rd-split-grid">
            <div class="rd-split-left">
              <div class="reading-passage-body" id="readingBody"></div>
              <div id="readingPeekHome"><div class="rd-peek-card hidden" id="readingPeekCard"></div></div>
            </div>
            <div class="rd-split-right">
              <div class="rd-q-box" id="readingQuestionsBox"></div>
              <div class="rd-card-footer">
                <button type="button" class="btn btn-violet btn-sm" id="btnToggleBackTrans" aria-expanded="false">✍️ 读后汉译英（精选 3 句）</button>
                <button type="button" class="btn btn-success btn-sm" id="btnReadMarkDone">✅ 标为已读</button>
              </div>
              <div class="rd-bt-box hidden" id="readingBackTransBox"></div>
            </div>
          </div>
        </article>

        <details class="drawer" id="btUpgradeDrawer" style="margin-top:10px;">
          <summary>
            <span>⭐ 我的汉译英 &amp; 7.5+ 升级句库（共 <span id="btSavedCount">0</span> 句 · 云端同步）</span>
            <span>点击展开 ▾</span>
          </summary>
          <div style="margin-top:10px;">
            <div class="btn-row" style="margin-bottom:8px;">
              <button type="button" class="btn btn-violet btn-sm" id="btnCopyBtUpgrades">📋 复制全部 7.5+ 升级句</button>
            </div>
            <div class="mini-list" id="btUpgradeList"></div>
          </div>
        </details>
      </div>

      <div id="readingFeedPane" class="hidden">
        <div class="filter-summary-bar" id="feedFilterBar">
          <span class="filter-summary-text" id="feedFilterSummary">📌 句库：我的生词本</span>
          <button type="button" class="filter-toggle-btn" id="btnToggleFeedFilter" aria-expanded="false" aria-controls="feedFilterPanel">筛选 ▾</button>
        </div>
        <div class="panel hidden" id="feedFilterPanel">
          <div class="ctrl-group">
            <div class="ctrl-row" id="feedSourceRow">
              <span class="ctrl-label">句库来源</span>
              <button type="button" class="chip-btn active" data-fsrc="notebook">📌 我的生词本</button>
              <button type="button" class="chip-btn" data-fsrc="weak">🔴 重灾+遗忘</button>
              <button type="button" class="chip-btn" data-fsrc="mastered">🟢 已掌握词</button>
              <button type="button" class="btn btn-sm" id="btnFeedToggleZh">🙈 隐藏中文译文</button>
              <button type="button" class="btn btn-violet btn-sm" id="btnFeedAiPrompt" style="margin-left:auto;">🤖 复制 AI 定制短文指令</button>
            </div>
          </div>
        </div>
        <div id="readingFeedList"></div>
      </div>

      <div id="readingVocabPane" class="hidden">
        <div class="rv-banner">
          <span>📗 独立阅读生词本 · 看词知意即可（与雅思核心词库完全隔离，不考拼写）</span>
          <span id="rvCountStats" style="font-size:12px;">共 0 词 · 待眼熟 0</span>
        </div>
        <div class="rv-ctrl-bar">
          <div class="ctrl-row" id="rvFilterRow">
            <span class="ctrl-label">状态</span>
            <button type="button" class="chip-btn active" data-rvstatus="all">全部 (<span id="rvCntAll">0</span>)</button>
            <button type="button" class="chip-btn" data-rvstatus="todo">🟡 待眼熟 (<span id="rvCntTodo">0</span>)</button>
            <button type="button" class="chip-btn" data-rvstatus="known">🟢 已眼熟 (<span id="rvCntKnown">0</span>)</button>
            <select id="rvSourceSelect" class="date-select" aria-label="来源筛选" style="min-height:32px;padding:3px 8px;font-size:12.5px;">
              <option value="all">全部来源</option>
            </select>
          </div>
          <div class="ctrl-row">
            <input type="search" id="rvSearchInput" class="answer-input" placeholder="🔍 搜索阅读生词或中文释义..." style="flex:1 1 180px;min-height:34px;padding:5px 10px;font-size:13px;" />
            <button type="button" class="btn btn-sm" id="btnRvMaskToggle">🙈 遮中文自测</button>
            <button type="button" class="btn btn-primary btn-sm" id="btnRvFlashToggle">⚡ 看词知意速刷</button>
            <button type="button" class="btn btn-sm" id="btnRvCopyList">📋 复制词表</button>
          </div>
        </div>
        <div id="rvFlashStage" class="hidden"></div>
        <div id="readingVocabList"></div>
      </div>
    </section>

    <!-- MODULE 1B: LISTENING DICTATION & WEAK-FORM LINKING DRILLS -->
    <section id="tabListening" class="hidden">
      <div id="camBlankPane" class="cb-wrap">
        <div class="cb-pools" id="cbPoolBar">
          <button type="button" class="cb-pool-btn active" data-cbpool="mine">🔴 我的错句 (<span id="cbCntMine">0</span>)</button>
          <button type="button" class="cb-pool-btn" data-cbpool="trap">🟡 同篇易错 (<span id="cbCntTrap">0</span>)</button>
        </div>
        <div class="cb-card" id="cbCard">
          <div style="text-align:center;color:var(--muted);padding:18px;font-size:13.5px;">正在加载剑雅真题原声错句库...</div>
        </div>
      </div>
      <div class="submode-bar hidden" id="listenSubBar">
        <button type="button" class="submode-btn active" data-lsub="drills">🎧 剑21连读精听（36句）</button>
        <button type="button" class="submode-btn" data-lsub="sentences">⌨️ 已掌握词·生活听写 <span class="cp-sub-badge" id="sentDictSubBadge">0句</span></button>
      </div>

      <div id="listenDrillsPane" class="hidden">
      <div class="filter-summary-bar" id="listenFilterBar">
        <span class="filter-summary-text" id="listenFilterSummary">🎧 全部 4 类 · 盲听挖空 · 1.0x · 已攻克 0/36</span>
        <button type="button" class="filter-toggle-btn" id="btnToggleListenFilter" aria-expanded="false" aria-controls="listenFilterPanel">设置 ▾</button>
      </div>
      <div class="panel hidden" id="listenFilterPanel">
        <div class="ctrl-group">
          <div class="ctrl-row" id="listenCatRow">
            <span class="ctrl-label">语音难点</span>
            <button type="button" class="chip-btn active" data-lcat="all">全部 4 类</button>
            <button type="button" class="chip-btn" data-lcat="辅元连读">辅元连读</button>
            <button type="button" class="chip-btn" data-lcat="功能词弱读">功能词弱读</button>
            <button type="button" class="chip-btn" data-lcat="弱读词干与专名">弱读词干与专名</button>
            <button type="button" class="chip-btn" data-lcat="语法预判与词块">语法预判与词块</button>
          </div>
          <div class="ctrl-row" id="listenModeRow">
            <span class="ctrl-label">练习方式</span>
            <button type="button" class="chip-btn active" data-lmode="dictate" id="btnListenDictate">⌨️ 盲听挖空听写</button>
            <button type="button" class="chip-btn" data-lmode="flash" id="btnListenFlash">⚡ 闪听自检（手机无打字）</button>
            <span class="ctrl-label" style="margin-left:6px;">语速</span>
            <button type="button" class="chip-btn speed-pill" data-lspeed="0.85">0.85x 慢速</button>
            <button type="button" class="chip-btn speed-pill active" data-lspeed="1.0">1.0x 原速</button>
            <button type="button" class="chip-btn speed-pill" data-lspeed="1.2">1.2x 闪刷</button>
            <span class="queue-info" id="listenMasteredInfo" style="margin-left:auto;">已攻克 0 / 36 句</span>
          </div>
        </div>
      </div>

      <article class="train-card" id="listenCard">
        <div class="card-meta-top">
          <div class="meta-badges">
            <span class="status-badge st-new" id="listenSourceBadge">C21-T1-S1</span>
            <span class="qtype-badge qt-listen" id="listenCatBadge">辅元连读</span>
            <span class="retry-badge hidden" id="listenRetryBadge">🔄 错句 3 题后重测</span>
          </div>
          <span class="queue-info" id="listenStepInfo">第 1 句 · 精准度 0%</span>
        </div>

        <div class="prompt-stage" id="listenPromptStage"></div>

        <form class="answer-form" id="listenDictateForm" autocomplete="off">
          <input
            type="text"
            id="listenInput"
            class="answer-input"
            placeholder="输入听到的连读 / 弱读词块 (Enter 提交)..."
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            spellcheck="false"
          />
          <div class="btn-row">
            <button type="submit" class="btn btn-primary" id="btnSubmitListen">提交核对 (Enter)</button>
            <button type="button" class="btn btn-violet" id="btnListenHint">💡 首字母提示</button>
            <button type="button" class="btn" id="btnListenSkip">跳过 / 揭晓答案</button>
          </div>
          <div id="listenHintSlot"></div>
        </form>

        <div id="listenFlashZone" class="hidden" style="margin-top:10px;">
          <div class="btn-row" id="listenFlashPreRow">
            <button type="button" class="btn btn-primary" id="btnListenFlashReveal">👀 揭晓完整原句与连读拆解</button>
          </div>
          <div class="btn-row hidden" id="listenFlashJudgeRow">
            <button type="button" class="btn btn-emerald" id="btnListenFlashRight">✅ 一耳听清（标记已攻克）</button>
            <button type="button" class="btn btn-crimson" id="btnListenFlashWrong">🔴 还是糊音（3 题后重测）</button>
          </div>
        </div>

        <div class="result-box hidden" id="listenResultBox"></div>
      </article>

      <details class="drawer" id="listenListDrawer">
        <summary>
          <span>📋 精听连读错句总览（共 36 句 · 点开可逐句点播跟读）</span>
          <span>点击展开 ▾</span>
        </summary>
        <div style="margin-top:10px;">
          <div class="btn-row" style="margin-bottom:8px;">
            <button type="button" class="btn btn-sm" id="btnListenResetProgress">↺ 重置已攻克进度</button>
          </div>
          <div class="mini-list" id="listenDrillList"></div>
        </div>
      </details>
      </div>

      <div id="listenSentDictPane" class="hidden">
        <div class="filter-summary-bar" id="sdFilterBar">
          <span class="filter-summary-text" id="sdFilterSummary">🟢 已掌握(0) · 🟣 全句盲听 · 🙈 纯盲听 · 1x</span>
          <button type="button" class="filter-toggle-btn" id="btnToggleSdFilter" aria-expanded="false" aria-controls="sdFilterPanel">设置 ▾</button>
        </div>
        <div class="panel hidden" id="sdFilterPanel">
          <div class="ctrl-group">
            <div class="ctrl-row" id="sdPoolRow">
              <span class="ctrl-label">句库范围</span>
              <button type="button" class="chip-btn active" data-sdpool="mastered">🟢 已掌握词 (<span id="sdPoolMasteredCnt">0</span>)</button>
              <button type="button" class="chip-btn" data-sdpool="starred">⭐ 收藏句子 (<span id="sdPoolStarredCnt">0</span>)</button>
              <button type="button" class="chip-btn" data-sdpool="all">📚 全库体验 (483)</button>
            </div>
            <div class="ctrl-row" id="sdDiffRow">
              <span class="ctrl-label">听写难度</span>
              <button type="button" class="chip-btn" data-sddiff="cloze">🟢 核心词挖空</button>
              <button type="button" class="chip-btn" data-sddiff="guided">🔵 首字母半盲听</button>
              <button type="button" class="chip-btn active" data-sddiff="full">🟣 全句盲听</button>
            </div>
            <div class="ctrl-row" id="sdOptRow">
              <span class="ctrl-label">听写设置</span>
              <button type="button" class="chip-btn" id="btnSdToggleZh">🙈 中文提示：关</button>
              <button type="button" class="chip-btn" id="btnSdSpeed">🔊 语速：1x</button>
              <button type="button" class="chip-btn" id="btnSdFocus">⛶ 专注全屏</button>
              <button type="button" class="chip-btn" id="btnSdReset" style="margin-left:auto;">↺ 重置本页进度</button>
            </div>
          </div>
        </div>

        <div id="sdEmptyBox" class="sd-empty-box hidden">
          <div style="font-size:16px;font-weight:800;color:var(--ink);margin-bottom:6px;" id="sdEmptyTitle">🟢 暂无「已掌握」单词例句</div>
          <div style="font-size:13.5px;color:var(--ink-2);margin-bottom:14px;" id="sdEmptyDesc">先在「🧠 刷词」里把熟悉的词刷入「已掌握」，或点击下方直接用全库 483 句体验整句听写。</div>
          <div class="btn-row" style="justify-content:center;">
            <button type="button" class="btn btn-primary" id="btnSdGoVocab">🧠 去刷词积累已掌握词</button>
            <button type="button" class="btn btn-violet" id="btnSdSwitchAll">📚 先用全库 483 句体验</button>
          </div>
        </div>

        <article class="sd-card hidden" id="sdMainCard">
          <div class="sd-inner">
            <div class="sd-topbar">
              <span id="sdProgressText" style="font-weight:800;color:var(--ink-2);">第 0 / 0 句 · 0%</span>
              <div class="sd-topbar-right">
                <button type="button" class="sd-quick-pill" id="btnSdQuickZh" title="切换中文提示">🙈 盲听</button>
                <button type="button" class="sd-quick-pill" id="btnSdQuickSpeed" title="切换朗读语速">1x</button>
                <button type="button" class="btn btn-sm hidden" id="btnSdExitFocus">✕ 退出全屏</button>
              </div>
            </div>
            <div class="sd-prev-line hidden" id="sdPrevLine"></div>

            <div class="sd-zh is-hidden" id="sdZhPrompt"></div>
            <div class="sd-slots" id="sdSlotsWrap"></div>
            <div class="sd-feedback" id="sdFeedbackLine">听音逐词拼写，空格跳格 · 回车核对</div>
            <div class="sd-word-reveal hidden" id="sdRevealCard"></div>

            <div>
              <div class="sd-stats-bar" id="sdStatsBar">
                <span>已答对词 <strong id="sdStatRight">0</strong></span>
                <span>已掌握 <strong id="sdStatMastered">0</strong> 句</span>
                <span>实时正确率 <strong id="sdStatAcc">0%</strong></span>
              </div>
            </div>

            <div class="sd-controls">
              <div class="sd-ctrl-primary">
                <button type="button" class="audio-btn btn-sm" id="btnSdPlay">🔊 朗读 <span class="sd-kbd">Alt+S</span></button>
                <button type="button" class="btn btn-primary btn-sm" id="btnSdSubmit">提交 <span class="sd-kbd">Enter</span></button>
                <button type="button" class="btn btn-violet btn-sm" id="btnSdHint">💡 提示 <span class="sd-kbd">Ctrl</span></button>
              </div>
              <div class="sd-ctrl-secondary">
                <button type="button" class="btn btn-sm" id="btnSdPrev">← 上一句 <span class="sd-kbd">Shift+←</span></button>
                <button type="button" class="btn btn-sm" id="btnSdStar">☆ 收藏</button>
                <button type="button" class="btn btn-sm" id="btnSdNext">下一句 → <span class="sd-kbd">Shift+→</span></button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- MODULE 2: PARAPHRASE TRAINER (READING & LISTENING) -->
    <section id="tabParaphrase" class="hidden">
      <div class="filter-summary-bar" id="paraFilterBar">
        <span class="filter-summary-text" id="paraFilterSummary">🔀 全部 3 组 · 四选一 · 已攻克 0/23</span>
        <button type="button" class="filter-toggle-btn" id="btnToggleParaFilter" aria-expanded="false" aria-controls="paraFilterPanel">设置 ▾</button>
      </div>
      <div class="panel hidden" id="paraFilterPanel">
        <div class="ctrl-group">
          <div class="ctrl-row" id="paraCatRow">
            <span class="ctrl-label">替换家族</span>
            <button type="button" class="chip-btn active" data-pcat="all">全部 3 组</button>
            <button type="button" class="chip-btn" data-pcat="1# 限制">1# 限制</button>
            <button type="button" class="chip-btn" data-pcat="2# 集中，聚焦于">2# 集中，聚焦于</button>
            <button type="button" class="chip-btn" data-pcat="3# 现代的，最新的">3# 现代的，最新的</button>
          </div>
          <div class="ctrl-row">
            <span class="ctrl-label">训练方式</span>
            <button type="button" class="chip-btn active" data-pmode="choice" id="btnParaChoice">🎯 四选一快速定位（听/读）</button>
            <button type="button" class="chip-btn" data-pmode="type" id="btnParaType">⌨️ 主动默写替换词（写）</button>
            <span class="queue-info" id="paraMasteredInfo" style="margin-left:auto;">已攻克 0 / 23 组</span>
          </div>
        </div>
      </div>

      <div class="ctrl-row" id="paraPackBar" style="margin:0 0 10px;padding:8px 10px;background:#f8fafc;border:1px solid var(--line);border-radius:12px;flex-wrap:wrap;gap:6px;">
        <span class="ctrl-label">词库包</span>
        <button type="button" class="chip-btn active" data-synpack="featured">✨ 精选例句 (23)</button>
        <button type="button" class="chip-btn" data-synpack="zhenjing538">📖 真经538 (分批)</button>
        <button type="button" class="chip-btn" data-synpack="yangtuo">🦙 羊驼同替 (分批)</button>
        <button type="button" class="chip-btn" data-synpack="myvocab">📚 我的词库同替 (分批)</button>
      </div>

      <div id="paraSynPackZone" class="hidden">
        <div class="ctrl-row" id="paraSynBatchRow" style="margin:0 0 10px;flex-wrap:wrap;gap:6px;"></div>
        <article class="train-card" id="paraSynCard">
          <div class="card-meta-top">
            <div class="meta-badges">
              <span class="qtype-badge qt-syn4" id="paraSynBadge">同义替换闯关</span>
              <span class="retry-badge hidden" id="paraSynRetryBadge">🔄 错题随机回炉</span>
            </div>
            <span class="queue-info" id="paraSynProgress">已掌握 0 / 0</span>
          </div>
          <div class="prompt-stage" id="paraSynPromptStage" style="text-align:left;"></div>
          <div id="paraSynChoices" class="choice-grid" style="margin-top:12px;"></div>
          <div id="paraSynFeedback" class="result-box hidden"></div>
        </article>
      </div>

      <article class="train-card" id="paraCard">
        <div class="card-meta-top">
          <div class="meta-badges">
            <span class="qtype-badge qt-en2zh" id="paraCatBadge">变化趋势</span>
            <span class="retry-badge hidden" id="paraRetryBadge">🔄 错题插队重测</span>
          </div>
          <span class="queue-info" id="paraStepInfo">第 1 组 · 精准度 0%</span>
        </div>

        <div class="prompt-stage" id="paraPromptStage" style="text-align:left;"></div>

        <div id="paraChoiceZone" class="choice-grid"></div>

        <form class="answer-form hidden" id="paraTypeForm" autocomplete="off">
          <input
            type="text"
            id="paraTypeInput"
            class="answer-input"
            placeholder="请写出与高亮部分等价的雅思核心替换词..."
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            spellcheck="false"
          />
          <div class="btn-row">
            <button type="submit" class="btn btn-primary">提交核对 (Enter)</button>
            <button type="button" class="btn btn-violet" id="btnParaHint">💡 首字母提示</button>
            <button type="button" class="btn" id="btnParaSkip">跳过 / 看答案</button>
          </div>
        </form>

        <div class="result-box hidden" id="paraResultBox"></div>
      </article>

      <details class="drawer" id="paraGlossaryDrawer" style="margin-top:10px;">
        <summary>
          <span>📋 同义替换速览表（共 3 组 · 23 词 · 点击朗读）</span>
          <span>点击展开 ▾</span>
        </summary>
        <div id="paraGlossaryBody" class="para-glossary-grid" style="margin-top:10px;"></div>
      </details>
    </section>

    <!-- MODULE 3: WRITING (SENTENCE + PEEL PARAGRAPH) -->
    <section id="tabGrammar" class="hidden">
      <div class="submode-bar">
        <button type="button" class="submode-btn active" data-wsub="sentence">📐 单句语法造句（34题）</button>
        <button type="button" class="submode-btn" data-wsub="paragraph">📝 主体段微写作（PEEL 80词）</button>
      </div>

      <div id="sentenceSubPane">
      <div class="filter-summary-bar" id="grammarFilterBar">
        <span class="filter-summary-text" id="grammarFilterSummary">📐 专题：🔥 最新学习优先（推荐）</span>
        <button type="button" class="filter-toggle-btn" id="btnToggleGrammarFilter" aria-expanded="false" aria-controls="grammarFilterPanel">换专题 ▾</button>
      </div>
      <div class="panel hidden" id="grammarFilterPanel">
        <div class="ctrl-group">
          <div class="ctrl-row" id="grammarFilterRow">
            <span class="ctrl-label">专题出题</span>
            <button type="button" class="chip-btn violet active" data-gfilter="latest">🔥 最新学习优先（推荐）</button>
            <button type="button" class="chip-btn violet" data-gfilter="all">🎲 全 11 专题随机</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-10-cleft">10 强调句 NEW</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-11-common-errors">11 排雷清单 NEW</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-09-inversion">09 倒装</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-08-subjunctive">08 虚拟</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-06-nonfinite">06 非谓语</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-05-clauses">05 从句</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-07-parallel-comp">07 并列比较</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-04-passive">04 被动</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-03-tenses">03 时态</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-02-nouns">02 名冠代</button>
            <button type="button" class="chip-btn violet" data-gfilter="topic-01-skeleton">01 骨架</button>
          </div>
        </div>
      </div>

      <article class="train-card" id="grammarCard">
        <div class="grammar-box-head">
          <span class="topic-pill" id="gTopicPill">TOPIC 10 · 强调句专题</span>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" id="btnToggleBindCount">绑定词数：2 词</button>
            <button type="button" class="btn btn-sm" id="btnRebindVocab">🔄 换一组词汇</button>
            <button type="button" class="btn btn-sm" id="btnNextGrammar">⏭ 换一道题</button>
          </div>
        </div>

        <h2 class="grammar-rule-title" id="gRuleTitle"></h2>
        <div class="formula-box" id="gFormula"></div>
        <div class="context-box" id="gContext"></div>

        <div class="bound-vocab-wrap">
          <div class="bound-head">
            <span>🎯 本题强制绑定词库单词（造句时必须使用，点击词卡可发音与看搭配）：</span>
          </div>
          <div class="bound-chips" id="gBoundChips"></div>
          <div id="gBoundTip" class="det-line hidden" style="margin-top:8px;"></div>
        </div>

        <textarea
          id="grammarInput"
          class="grammar-textarea"
          rows="3"
          placeholder="请结合上方语法公式与绑定词汇，撰写一句雅思 Band 7.0+ 学术句子..."
          autocomplete="off"
          autocorrect="off"
          spellcheck="false"
        ></textarea>

        <div class="btn-row" style="margin-top:10px;">
          <button type="button" class="btn btn-primary" id="btnCheckGrammar">✅ 本地规则体检 + 查看范句</button>
          <button type="button" class="btn btn-violet" id="btnCopyAiPrompt">🤖 复制 AI 考官精批指令</button>
        </div>

        <div class="result-box hidden" id="grammarResultBox"></div>
      </article>

      <details class="drawer" id="sentenceHistoryDrawer">
        <summary>
          <span>📝 今日造句与段落记录（<span id="historyCount">0</span> 条）</span>
          <span>点击展开 ▾</span>
        </summary>
        <div class="mini-list" id="sentenceHistoryList"></div>
      </details>
      </div>

      <!-- SUB-PANE B: PEEL PARAGRAPH MICRO-WRITING -->
      <div id="paragraphSubPane" class="hidden">
        <div class="filter-summary-bar" id="pwFilterBar">
          <span class="filter-summary-text" id="pwFilterSummary">📝 写作话题：Task 2 · 环保与交通</span>
          <button type="button" class="filter-toggle-btn" id="btnTogglePwFilter" aria-expanded="false" aria-controls="pwFilterPanel">换话题 ▾</button>
        </div>
        <div class="panel hidden" id="pwFilterPanel">
          <div class="ctrl-row" id="paraTaskChipRow">
            <span class="ctrl-label">写作话题</span>
          </div>
        </div>

        <article class="train-card">
          <div class="grammar-box-head">
            <span class="topic-pill" id="pwTagPill">Task 2 · 环保与交通</span>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" id="btnPwRebind">🔄 换一组词库词</button>
              <button type="button" class="btn btn-sm" id="btnPwNext">⏭ 换一道题</button>
            </div>
          </div>

          <h2 class="grammar-rule-title" id="pwTitle"></h2>
          <div class="context-box" id="pwPrompt"></div>
          <ul class="scaffold-list" id="pwScaffold"></ul>

          <div class="bound-vocab-wrap">
            <div class="bound-head">
              <span>🎯 本段建议融入 3 个高频词库词（点击词卡听音看搭配）：</span>
            </div>
            <div class="bound-chips" id="pwBoundChips"></div>
            <div id="pwBoundTip" class="det-line hidden" style="margin-top:8px;"></div>
          </div>

          <textarea
            id="pwInput"
            class="grammar-textarea"
            rows="5"
            placeholder="请按上方 3 步 PEEL 支架撰写 60–110 词的雅思主体段..."
            autocomplete="off"
            autocorrect="off"
            spellcheck="false"
          ></textarea>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:12.5px;color:var(--muted);font-weight:700;">
            <span id="pwWordCount">当前 0 词 · 建议 60–110 词</span>
            <span>涵盖 TR / CC / LR / GRA 四维体检</span>
          </div>

          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn btn-primary" id="btnCheckPw">✅ 段落本地体检 + 看范文</button>
            <button type="button" class="btn btn-violet" id="btnCopyPwPrompt">🤖 复制 AI 考官四维精批</button>
          </div>

          <div class="result-box hidden" id="pwResultBox"></div>
        </article>
      </div>
    </section>

    <!-- MODULE 4: SPEAKING PART 2 & 3 WORKSTATION -->
    <section id="tabSpeaking" class="hidden">
      <div class="filter-summary-bar" id="speakingFilterBar">
        <span class="filter-summary-text" id="speakingFilterSummary">🎙️ 串题卡：01 人物类</span>
        <button type="button" class="filter-toggle-btn" id="btnToggleSpeakingFilter" aria-expanded="false" aria-controls="speakingFilterPanel">换题卡 ▾</button>
      </div>
      <div class="panel hidden" id="speakingFilterPanel">
        <div class="ctrl-row" id="speakingCardRow">
          <span class="ctrl-label">万能串题卡</span>
        </div>
      </div>

      <article class="train-card">
        <div class="grammar-box-head">
          <span class="topic-pill" id="spCatPill">01 人物类</span>
          <span class="queue-info">口语 Part 2 + Part 3 联动演练</span>
        </div>

        <h2 class="grammar-rule-title" id="spTitle"></h2>
        <div class="ctrl-row" id="spCoversRow" style="margin-bottom:10px;"></div>
        <ul class="scaffold-list" id="spCueList"></ul>
        <div class="context-box" id="spTenseTip"></div>

        <div class="timer-box">
          <div class="timer-top">
            <div>
              <div style="font-size:12px;font-weight:800;color:var(--muted);" id="spTimerLabel">考场计时器（未启动）</div>
              <div class="timer-readout" id="spTimerReadout">02:00</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-sm" id="btnSpPrep">⏱️ 1:00 准备</button>
              <button type="button" class="btn btn-primary btn-sm" id="btnSpTalk">🎙️ 2:00 答题</button>
              <button type="button" class="btn btn-sm" id="btnSpReset">⏹ 重置</button>
            </div>
          </div>
          <div class="timer-track"><div class="timer-fill" id="spTimerFill"></div></div>
        </div>

        <div class="bound-vocab-wrap">
          <div class="bound-head">
            <span>🗣️ 开口打卡词汇（点击卡片发音并标记“已用上”）：</span>
          </div>
          <div class="bound-chips" id="spVocabChips"></div>
        </div>

        <label for="spNoteInput" style="display:block;font-size:13px;font-weight:800;color:var(--ink-2);margin-bottom:6px;">📝 我的个人串题提纲 / 关键词笔记（自动云端同步）：</label>
        <textarea
          id="spNoteInput"
          class="grammar-textarea"
          rows="4"
          placeholder="写下你的真实故事关键词（人物/地点/转折/感受，不必写死板逐字稿）..."
        ></textarea>
        <div class="btn-row" style="margin-top:10px;">
          <button type="button" class="btn btn-violet" id="btnCopySpPrompt">🤖 复制 AI 口语考官四维点评指令</button>
        </div>

        <details class="drawer" id="spSampleDrawer" style="margin-top:12px;">
          <summary>
            <span>🌟 Band 7.5+ 口语参考示范 & 跟读音频</span>
            <span>点击展开 ▾</span>
          </summary>
          <div style="margin-top:10px;">
            <div class="btn-row" style="margin-bottom:8px;">
              <button type="button" class="audio-btn btn-sm" id="btnSpSampleSpeak" data-speak-rate="0.95">🔊 正常语速朗读 (0.95x)</button>
              <button type="button" class="audio-btn btn-sm" id="btnSpSampleSlow" data-speak-rate="0.8">🐢 跟读慢速 (0.8x)</button>
              <button type="button" class="btn btn-sm" id="btnSpToggleZh">显示/隐藏中文对照</button>
            </div>
            <div id="spSampleEn" style="font-size:14.5px;line-height:1.7;color:var(--ink);"></div>
            <div id="spSampleZh" class="hidden" style="margin-top:8px;font-size:13.5px;color:var(--muted);border-top:1px dashed var(--border);padding-top:8px;"></div>
          </div>
        </details>

        <div style="margin-top:12px;">
          <div style="font-size:13px;font-weight:800;color:var(--ink);margin-bottom:6px;">💬 Part 3 深度追问（点击听考官提问 + 看破题思路）</div>
          <div id="spPart3List"></div>
        </div>
      </article>
    </section>
  </div>

  <!-- Modal for Sync / AI Prompt / Import Fallback -->
  <div class="modal-backdrop" id="infoModal" hidden>
    <div class="modal-card">
      <h3 id="modalTitle">导出与同步</h3>
      <p id="modalDesc" style="margin:0 0 8px;font-size:13px;color:var(--muted);"></p>
      <textarea class="modal-textarea" id="modalTextarea"></textarea>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" id="btnModalCopy">📋 复制全部内容</button>
        <button type="button" class="btn" id="btnModalClose">关闭</button>
      </div>
    </div>
  </div>

  <!-- Cloud Sync Settings Modal -->
  <div class="modal-backdrop" id="cloudModal" hidden>
    <div class="modal-card">
      <h3>☁️ 三端云端同步设置</h3>
      <p style="margin:0 0 10px;font-size:13px;color:var(--muted);">未填口令时默认纯本地保存（与他人完全隔离）；在两台电脑和手机填入同一私人口令，即可自动同步单词掌握度、星标、生词本、造句记录与 AI 配置。</p>
      <div class="cloud-warn-banner" id="cloudLegacyWarn" hidden>⚠️ 当前使用的是曾公开过的旧口令 <code>erbin2026</code>，其他人可能读写该进度。建议点击下方「🎲 生成私人口令」→「⬆️ 立即推送到云端」完成迁移，再去 Supabase 删除旧记录。</div>
      <div class="cloud-meta-box" id="cloudMetaInfo">同步状态：初始化中...</div>
      <label for="cloudSyncKeyInput" style="display:block;font-size:12.5px;font-weight:800;color:var(--ink-2);margin-bottom:5px;">同步口令（sync_key）</label>
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;">
        <input type="password" id="cloudSyncKeyInput" class="answer-input" autocomplete="off" placeholder="留空 = 纯本地保存；填写私人口令开启三端同步" style="flex:1;min-width:0;" />
        <button type="button" class="btn btn-sm" id="btnCloudToggleKey" style="white-space:nowrap;">👁 显示</button>
      </div>
      <div class="btn-row" style="margin-bottom:8px;">
        <button type="button" class="btn btn-primary" id="btnCloudSavePull">💾 保存口令并拉取</button>
        <button type="button" class="btn btn-success" id="btnCloudForcePush">⬆️ 立即推送到云端</button>
        <button type="button" class="btn" id="btnCloudModalClose">关闭</button>
      </div>
      <div class="btn-row">
        <button type="button" class="btn" id="btnCloudGenKey">🎲 生成私人口令</button>
        <button type="button" class="btn" id="btnCloudCopyLink">🔗 复制三端绑定链接</button>
        <button type="button" class="btn" id="btnCloudDisconnect">🔌 仅本地保存</button>
      </div>
    </div>
  </div>

  <!-- Custom Flatten Backlog Preview Modal -->
  <div class="modal-backdrop" id="flattenModal" hidden>
    <div class="modal-card">
      <h3>🗓️ 自定义展平未来排期</h3>
      <p style="margin:0 0 10px;font-size:13px;color:var(--muted);">绝不把未来词拉回今天；按优先级（重灾 → 遗忘 → 已掌握）重新均摊，不改遗忘曲线等级，且当天可撤回。</p>
      <div class="flatten-cap-chips" id="flattenCapChips">
        <button type="button" class="chip-btn" data-fcap="80">80 词/天</button>
        <button type="button" class="chip-btn" data-fcap="100">100 词/天</button>
        <button type="button" class="chip-btn" data-fcap="120">120 词/天</button>
        <button type="button" class="chip-btn" data-fcap="150">150 词/天</button>
      </div>
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;">
        <label for="flattenCapInput" style="font-size:12.5px;font-weight:800;color:var(--ink-2);white-space:nowrap;">每日上限：</label>
        <input type="number" id="flattenCapInput" class="answer-input" min="30" max="300" step="10" style="width:110px;min-height:36px;padding:4px 10px;" />
        <span style="font-size:12.5px;color:var(--muted);">词/天（30–300）</span>
      </div>
      <div class="flatten-preview-box" id="flattenPreviewBox"></div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" id="btnFlattenConfirm">✅ 确认展平</button>
        <button type="button" class="btn" id="btnFlattenCancel">取消</button>
      </div>
    </div>
  </div>

  <aside id="appleRightRail" aria-label="学习辅助副栏">
    <div class="rr-head">
      <div class="rr-tabs" id="appleRightRailTabs">
        <button type="button" class="rr-tab-btn active" data-rr="notebookDrawer">📌 阅读生词</button>
        <button type="button" class="rr-tab-btn" data-rr="swFlashDrawer">⚡ 词伙</button>
        <button type="button" class="rr-tab-btn" data-rr="confusedPairsDrawer">🧩 易混</button>
      </div>
      <button type="button" class="rr-toggle-btn" id="btnRightRailToggle" title="收起右侧副栏">▶</button>
    </div>
    <div class="rr-body" id="appleRightRailBody"></div>
  </aside>

  <div class="toast" id="toast"></div>

  <script>__SHARED_SYNC_CLIENT__</script>
  <script>
__CLIENT_SCRIPT__
  </script>
</body>
</html>
`;

const CLIENT_SCRIPT = String.raw`
    (function () {
      'use strict';

      const VOCAB_DATA = __VOCAB_DATA__;
      const GRAMMAR_TASKS = __GRAMMAR_TASKS__;
      const TOPIC_META = __TOPIC_META__;
      const LISTENING_DRILLS = __LISTENING_DRILLS__;
      const PARAPHRASE_BANK = __PARAPHRASE_BANK__;
      const PARAGRAPH_TASKS = __PARAGRAPH_TASKS__;
      const SPEAKING_CARDS = __SPEAKING_CARDS__;
      const PAIR_EXPLANATIONS = __PAIR_EXPLANATIONS__;
      const EXTERNAL_SYNONYM_HINTS = __EXTERNAL_SYNONYM_HINTS__;
      const READING_PASSAGES = __READING_PASSAGES__;
      const READING_TOPIC_VOCAB_INLINE = /*__RTVOCAB_START__*/__READING_TOPIC_VOCAB__/*__RTVOCAB_END__*/;
      let readingTopicList = Array.isArray(READING_TOPIC_VOCAB_INLINE) ? READING_TOPIC_VOCAB_INLINE : null;
      const TOPIC_SEED_TS = 1733664000000;

      const STORAGE_KEY = 'ielts_trainer_v1_state';
      const SUPABASE_URL = 'https://snrbyxobrwalngkhhklo.supabase.co';
      const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNucmJ5eG9icndhbG5na2hoa2xvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NjY5ODMsImV4cCI6MjExMTQ0Mjk4M30.t0UtJj5PLU5295TjF-OgLkenLTBuEHrLuCcmpUiQvh0';
      const LEGACY_PUBLIC_SYNC_KEY = 'erbin2026';
      const STATUS_LABELS = {
        starred: '🔴 ☆重灾区',
        forgotten: '🔴 高频遗忘',
        new: '⬜ 未学',
        mastered: '🟢 已掌握'
      };
      const STATUS_WEIGHTS = { starred: 10, forgotten: 6, new: 3, mastered: 1 };
      const IRREGULAR_FORMS = {
        drive: ['drive', 'drives', 'driving', 'drove', 'driven'],
        lay: ['lay', 'lays', 'laying', 'laid'],
        sink: ['sink', 'sinks', 'sinking', 'sank', 'sunk'],
        seek: ['seek', 'seeks', 'seeking', 'sought'],
        shrink: ['shrink', 'shrinks', 'shrinking', 'shrank', 'shrunk'],
        lead: ['lead', 'leads', 'leading', 'led'],
        arise: ['arise', 'arises', 'arising', 'arose', 'arisen'],
        undergo: ['undergo', 'undergoes', 'undergoing', 'underwent', 'undergone'],
        spend: ['spend', 'spends', 'spending', 'spent'],
        build: ['build', 'builds', 'building', 'built'],
        rise: ['rise', 'rises', 'rising', 'rose', 'risen'],
        fall: ['fall', 'falls', 'falling', 'fell', 'fallen']
      };

      const wordById = new Map(VOCAB_DATA.map(w => [w.id, w]));
      const wordByLower = new Map();
      for (const w of VOCAB_DATA) {
        wordByLower.set(w.word.toLowerCase(), w);
        if (Array.isArray(w.accepted)) {
          for (const acc of w.accepted) {
            const lk = String(acc).toLowerCase().trim();
            if (lk && !wordByLower.has(lk)) wordByLower.set(lk, w);
          }
        }
      }

      function getTodayKey() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }

      const defaultDateFilter = () => ({
        mode: 'all',
        singleDate: '',
        startDate: '',
        endDate: '',
        onlyUnmastered: false
      });

      const DAY_MS = 24 * 60 * 60 * 1000;
      const SRS_INTERVAL_DAYS = [1, 3, 7, 15, 30];
      const COOLING_MS = 4 * 60 * 60 * 1000;
      const AI_CFG_STORAGE_KEY = 'ielts_trainer_ai_cfg_v1';
      const DEFAULT_AI_CFG = { baseUrl: 'https://www.yyapi.cloud/v1', apiKey: '', model: 'deepseek-v4.1-flash' };
      const SEED_NOTEBOOK_IDS = [
        'w-conclusion', 'w-generate', 'w-agile', 'w-item', 'w-foster',
        'w-landscape', 'w-concept', 'w-facility', 'w-project', 'w-coordinate',
        'w-comic', 'w-feeble', 'w-exhibition', 'w-structure'
      ];

      function normalizeAiConfig(st) {
        const cur = st && st.aiConfig && typeof st.aiConfig === 'object' ? st.aiConfig : {};
        let normalized = {
          baseUrl: String(cur.baseUrl || DEFAULT_AI_CFG.baseUrl).trim() || DEFAULT_AI_CFG.baseUrl,
          apiKey: String(cur.apiKey || '').trim(),
          model: String(cur.model || DEFAULT_AI_CFG.model).trim() || DEFAULT_AI_CFG.model
        };
        if (!normalized.apiKey) {
          try {
            const raw = localStorage.getItem(AI_CFG_STORAGE_KEY);
            if (raw) {
              const p = JSON.parse(raw);
              const legacyKey = String((p && p.apiKey) || '').trim();
              if (legacyKey) {
                normalized = {
                  baseUrl: String((p && p.baseUrl) || normalized.baseUrl).trim() || DEFAULT_AI_CFG.baseUrl,
                  apiKey: legacyKey,
                  model: String((p && p.model) || normalized.model).trim() || DEFAULT_AI_CFG.model
                };
              }
            }
          } catch (e) {}
        }
        if (st && typeof st === 'object') st.aiConfig = normalized;
        if (normalized.apiKey) {
          try { localStorage.setItem(AI_CFG_STORAGE_KEY, JSON.stringify(normalized)); } catch (e) {}
        }
        return normalized;
      }

      function loadAiCfg() {
        if (typeof appState !== 'undefined' && appState && appState.aiConfig) {
          return normalizeAiConfig(appState);
        }
        try {
          const raw = localStorage.getItem(AI_CFG_STORAGE_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            return {
              baseUrl: String((p && p.baseUrl) || DEFAULT_AI_CFG.baseUrl).trim() || DEFAULT_AI_CFG.baseUrl,
              apiKey: String((p && p.apiKey) || '').trim(),
              model: String((p && p.model) || DEFAULT_AI_CFG.model).trim() || DEFAULT_AI_CFG.model
            };
          }
        } catch (e) {}
        return { ...DEFAULT_AI_CFG };
      }

      function saveAiCfg(cfg, opts = {}) {
        const next = {
          baseUrl: String((cfg && cfg.baseUrl) || DEFAULT_AI_CFG.baseUrl).trim() || DEFAULT_AI_CFG.baseUrl,
          apiKey: String((cfg && cfg.apiKey) || '').trim(),
          model: String((cfg && cfg.model) || DEFAULT_AI_CFG.model).trim() || DEFAULT_AI_CFG.model
        };
        if (typeof appState !== 'undefined' && appState) {
          appState.aiConfig = next;
        }
        try {
          localStorage.setItem(AI_CFG_STORAGE_KEY, JSON.stringify(next));
        } catch (e) {}
        if (typeof appState !== 'undefined' && appState) {
          if (opts.sync !== false) markDirtyAndSync();
          else saveState();
        }
      }

      const defaultGroupSprint = () => ({
        groupNum: 1,
        cycle: 1,
        rerollCount: 0,
        stage: 'preview', // 'preview' | 'recognize' | 'quiz' | 'done'
        wordIds: [],
        slashedIds: [],
        recogQueue: [],
        recogDoneIds: [],
        recogUnknownIds: [],
        quizQueue: [],
        quizPassedIds: [],
        quizMissedIds: [],
        quizQTypes: {},
        completedGroupCount: 0,
        checkpointPoolIds: [],
        groupsSinceCheckpoint: 0,
        checkpointStage: 'idle', // 'idle' | 'testing' | 'done'
        checkpointQueue: [],
        checkpointPassedIds: [],
        checkpointDemotedIds: [],
        checkpointQTypes: {},
        checkpointMigratedV1: false
      });

      const familyGroupOfId = new Map();
      (() => {
        const adj = new Map(VOCAB_DATA.map(w => [w.id, new Set()]));
        const confusablePairs = new Set();
        const pairKey = (a, b) => a < b ? (a + '::' + b) : (b + '::' + a);

        for (const w of VOCAB_DATA) {
          for (const cw of ((w.relations && w.relations.confusables) || [])) {
            const target = wordByLower.get(String(cw || '').toLowerCase());
            if (target && target.id !== w.id) confusablePairs.add(pairKey(w.id, target.id));
          }
        }
        for (const w of VOCAB_DATA) {
          for (const fw of ((w.relations && w.relations.family) || [])) {
            const target = wordByLower.get(String(fw || '').toLowerCase());
            if (target && target.id !== w.id && !confusablePairs.has(pairKey(w.id, target.id))) {
              adj.get(w.id).add(target.id);
              adj.get(target.id).add(w.id);
            }
          }
        }

        const morphSuffixes = [
          'ation', 'ition', 'sion', 'tion', 'ment', 'ness', 'ity', 'ance', 'ence',
          'able', 'ible', 'ical', 'ous', 'ive', 'al', 'ly', 'er', 'or', 's'
        ];
        const stemBuckets = new Map();
        const getMorphStems = (low) => {
          if (!low || low.includes(' ')) return [];
          const out = new Set([low]);
          for (const suf of morphSuffixes) {
            if (low.length > suf.length + 3 && low.endsWith(suf)) {
              const stem = low.slice(0, -suf.length);
              if (stem.length >= 4) out.add(stem);
              if (stem.length >= 5 && (stem.endsWith('t') || stem.endsWith('d') || stem.endsWith('s'))) {
                out.add(stem.slice(0, -1));
              }
              if (stem.length >= 6 && stem.endsWith('at')) {
                out.add(stem.slice(0, -2));
              }
            }
          }
          return [...out];
        };
        for (const w of VOCAB_DATA) {
          const low = w.word.toLowerCase();
          if (low.includes(' ')) continue;
          for (const st of getMorphStems(low)) {
            if (!stemBuckets.has(st)) stemBuckets.set(st, new Set());
            stemBuckets.get(st).add(w.id);
          }
        }
        for (const bucket of stemBuckets.values()) {
          if (bucket.size < 2 || bucket.size > 4) continue;
          const ids = [...bucket];
          for (let i = 0; i < ids.length; i++) {
            for (let j = i + 1; j < ids.length; j++) {
              if (!confusablePairs.has(pairKey(ids[i], ids[j]))) {
                adj.get(ids[i]).add(ids[j]);
                adj.get(ids[j]).add(ids[i]);
              }
            }
          }
        }

        const visited = new Set();
        for (const w of VOCAB_DATA) {
          if (visited.has(w.id)) continue;
          const q = [w.id];
          const comp = [];
          visited.add(w.id);
          while (q.length) {
            const cur = q.shift();
            comp.push(cur);
            for (const nxt of (adj.get(cur) || [])) {
              if (!visited.has(nxt)) {
                visited.add(nxt);
                q.push(nxt);
              }
            }
          }
          if (comp.length > 1) {
            const key = comp.slice().sort()[0];
            for (const id of comp) familyGroupOfId.set(id, key);
          }
        }
      })();

      function makeSeededRandom(seedInt) {
        let a = (Number(seedInt) || 1) >>> 0;
        return () => {
          a = (a + 0x6D2B79F5) >>> 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      function drawFreshGroupWords(count = 20, statusSource = null, seedVal = null) {
        const unlearned = VOCAB_DATA
          .filter(w => (((statusSource && statusSource[w.id]) || w.defaultStatus) === 'new'))
          .map(w => w.id);

        const clusterMap = new Map();
        for (const id of unlearned) {
          const key = familyGroupOfId.get(id) || id;
          if (!clusterMap.has(key)) clusterMap.set(key, []);
          clusterMap.get(key).push(id);
        }
        const clusters = [...clusterMap.values()].map(arr => {
          if (arr.length <= 1) return arr;
          return arr.slice().sort((a, b) => {
            const wa = (wordById.get(a)?.word || '').toLowerCase();
            const wb = (wordById.get(b)?.word || '').toLowerCase();
            return wa.length - wb.length || wa.localeCompare(wb);
          });
        }).sort((a, b) => String(a[0] || '').localeCompare(String(b[0] || '')));
        const rng = seedVal !== null ? makeSeededRandom(seedVal + unlearned.length * 17) : Math.random;
        for (let i = clusters.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [clusters[i], clusters[j]] = [clusters[j], clusters[i]];
        }

        const picked = [];
        const skipped = [];
        for (const cl of clusters) {
          if (picked.length >= count) break;
          if (picked.length + cl.length <= count) {
            picked.push(...cl);
          } else {
            skipped.push(cl);
          }
        }
        if (picked.length < count) {
          for (const cl of skipped) {
            for (const id of cl) {
              if (picked.length >= count) break;
              picked.push(id);
            }
            if (picked.length >= count) break;
          }
        }

        return {
          wordIds: picked,
          remainingCount: unlearned.length
        };
      }

      function shuffleWithFamilySpacing(ids) {
        const pool = (ids || []).slice();
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const result = [];
        while (pool.length) {
          const prev1 = result.length >= 1 ? (familyGroupOfId.get(result[result.length - 1]) || result[result.length - 1]) : null;
          const prev2 = result.length >= 2 ? (familyGroupOfId.get(result[result.length - 2]) || result[result.length - 2]) : null;
          let idx = pool.findIndex(id => {
            const k = familyGroupOfId.get(id) || id;
            return k !== prev1 && k !== prev2;
          });
          if (idx === -1) {
            idx = pool.findIndex(id => (familyGroupOfId.get(id) || id) !== prev1);
          }
          if (idx === -1) idx = 0;
          result.push(pool.splice(idx, 1)[0]);
        }
        return result;
      }

      function getActiveGroupWordIds(gs) {
        const slashedSet = new Set((gs && gs.slashedIds) || []);
        return ((gs && gs.wordIds) || []).filter(id => !slashedSet.has(id));
      }

      function normalizeGroupSprint(st) {
        const base = defaultGroupSprint();
        const cur = st && st.groupSprint && typeof st.groupSprint === 'object' ? st.groupSprint : {};
        const statusSource = (st && st.statuses && typeof st.statuses === 'object') ? st.statuses : {};
        const gs = {
          ...base,
          ...cur,
          groupNum: Math.max(1, Number(cur.groupNum) || 1),
          cycle: Math.max(1, Number(cur.cycle) || 1),
          rerollCount: Math.max(0, Number(cur.rerollCount) || 0),
          stage: ['preview', 'recognize', 'quiz', 'done'].includes(cur.stage) ? cur.stage : 'preview',
          completedGroupCount: Math.max(0, Number(cur.completedGroupCount) || 0)
        };
        gs.wordIds = Array.isArray(cur.wordIds) ? [...new Set(cur.wordIds.filter(id => wordById.has(id)))] : [];
        gs.slashedIds = Array.isArray(cur.slashedIds) ? [...new Set(cur.slashedIds.filter(id => gs.wordIds.includes(id)))] : [];
        const activeIds = getActiveGroupWordIds(gs);
        const activeSet = new Set(activeIds);
        gs.recogDoneIds = Array.isArray(cur.recogDoneIds) ? [...new Set(cur.recogDoneIds.filter(id => activeSet.has(id)))] : [];
        gs.recogUnknownIds = Array.isArray(cur.recogUnknownIds) ? [...new Set(cur.recogUnknownIds.filter(id => activeSet.has(id)))] : [];
        const doneSet = new Set(gs.recogDoneIds);
        gs.recogQueue = Array.isArray(cur.recogQueue)
          ? cur.recogQueue.filter(id => activeSet.has(id) && !doneSet.has(id))
          : [];
        gs.quizPassedIds = Array.isArray(cur.quizPassedIds) ? [...new Set(cur.quizPassedIds.filter(id => activeSet.has(id)))] : [];
        gs.quizMissedIds = Array.isArray(cur.quizMissedIds) ? [...new Set(cur.quizMissedIds.filter(id => activeSet.has(id)))] : [];
        const passedSet = new Set(gs.quizPassedIds);
        gs.quizQueue = Array.isArray(cur.quizQueue)
          ? cur.quizQueue.filter(id => activeSet.has(id) && !passedSet.has(id))
          : [];
        gs.quizQTypes = {};
        if (cur.quizQTypes && typeof cur.quizQTypes === 'object') {
          for (const id of activeIds) {
            const qt = cur.quizQTypes[id];
            if (qt === 'en2zh' || qt === 'zh2en') gs.quizQTypes[id] = qt;
          }
        }
        gs.checkpointPoolIds = Array.isArray(cur.checkpointPoolIds)
          ? [...new Set(cur.checkpointPoolIds.filter(id => wordById.has(id)))]
          : [];
        gs.groupsSinceCheckpoint = Math.max(0, Number(cur.groupsSinceCheckpoint) || 0);
        gs.checkpointStage = ['idle', 'testing', 'done'].includes(cur.checkpointStage) ? cur.checkpointStage : 'idle';
        gs.checkpointQueue = Array.isArray(cur.checkpointQueue)
          ? [...new Set(cur.checkpointQueue.filter(id => wordById.has(id)))]
          : [];
        gs.checkpointPassedIds = Array.isArray(cur.checkpointPassedIds)
          ? [...new Set(cur.checkpointPassedIds.filter(id => wordById.has(id)))]
          : [];
        gs.checkpointDemotedIds = Array.isArray(cur.checkpointDemotedIds)
          ? [...new Set(cur.checkpointDemotedIds.filter(id => wordById.has(id)))]
          : [];
        gs.checkpointQTypes = {};
        if (cur.checkpointQTypes && typeof cur.checkpointQTypes === 'object') {
          for (const [id, qt] of Object.entries(cur.checkpointQTypes)) {
            if (wordById.has(id) && (qt === 'en2zh' || qt === 'zh2en')) gs.checkpointQTypes[id] = qt;
          }
        }
        gs.checkpointMigratedV1 = Boolean(cur.checkpointMigratedV1);
        if (!gs.checkpointMigratedV1) {
          if (gs.stage === 'done' && Array.isArray(gs.quizMissedIds)) {
            for (const mid of gs.quizMissedIds) {
              if (wordById.has(mid) && !gs.checkpointPoolIds.includes(mid)) {
                gs.checkpointPoolIds.push(mid);
              }
            }
          }
          if (gs.groupsSinceCheckpoint === 0 && gs.completedGroupCount > 0) {
            const rem = gs.completedGroupCount % 5;
            gs.groupsSinceCheckpoint = rem === 0 ? 5 : rem;
          }
          gs.checkpointMigratedV1 = true;
        }
        if (gs.checkpointStage === 'testing' && gs.checkpointQueue.length === 0) {
          gs.checkpointStage = (gs.checkpointPassedIds.length || gs.checkpointDemotedIds.length) ? 'done' : 'idle';
        }

        if (!gs.wordIds.length) {
          const seed = gs.groupNum * 100003 + gs.cycle * 997 + (gs.rerollCount || 0) * 131;
          const drawn = drawFreshGroupWords(20, statusSource, seed);
          gs.wordIds = drawn.wordIds;
          gs.slashedIds = [];
          gs.recogQueue = [];
          gs.recogDoneIds = [];
          gs.recogUnknownIds = [];
          gs.quizQueue = [];
          gs.quizPassedIds = [];
          gs.quizMissedIds = [];
          gs.quizQTypes = {};
          gs.stage = 'preview';
        } else if (gs.stage === 'recognize' && gs.recogQueue.length === 0) {
          const rem = activeIds.filter(id => !doneSet.has(id));
          if (rem.length) {
            for (let i = rem.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [rem[i], rem[j]] = [rem[j], rem[i]];
            }
            gs.recogQueue = rem;
          }
        } else if (gs.stage === 'quiz' && gs.quizQueue.length === 0) {
          const rem = activeIds.filter(id => !passedSet.has(id));
          if (rem.length) {
            for (let i = rem.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [rem[i], rem[j]] = [rem[j], rem[i]];
            }
            gs.quizQueue = rem;
          }
        }
        if (st && typeof st === 'object') st.groupSprint = gs;
        return gs;
      }

      const TODAY_IRREGULAR_VERBS = {
        arise: { s: 'arises', ing: 'arising', past: 'arose', pp: 'arisen' },
        bear: { s: 'bears', ing: 'bearing', past: 'bore', pp: 'borne' },
        beat: { s: 'beats', ing: 'beating', past: 'beat', pp: 'beaten' },
        become: { s: 'becomes', ing: 'becoming', past: 'became', pp: 'become' },
        begin: { s: 'begins', ing: 'beginning', past: 'began', pp: 'begun' },
        bend: { s: 'bends', ing: 'bending', past: 'bent', pp: 'bent' },
        bet: { s: 'bets', ing: 'betting', past: 'bet', pp: 'bet' },
        bind: { s: 'binds', ing: 'binding', past: 'bound', pp: 'bound' },
        bite: { s: 'bites', ing: 'biting', past: 'bit', pp: 'bitten' },
        blow: { s: 'blows', ing: 'blowing', past: 'blew', pp: 'blown' },
        break: { s: 'breaks', ing: 'breaking', past: 'broke', pp: 'broken' },
        bring: { s: 'brings', ing: 'bringing', past: 'brought', pp: 'brought' },
        build: { s: 'builds', ing: 'building', past: 'built', pp: 'built' },
        burn: { s: 'burns', ing: 'burning', past: 'burnt', pp: 'burnt' },
        burst: { s: 'bursts', ing: 'bursting', past: 'burst', pp: 'burst' },
        buy: { s: 'buys', ing: 'buying', past: 'bought', pp: 'bought' },
        cast: { s: 'casts', ing: 'casting', past: 'cast', pp: 'cast' },
        catch: { s: 'catches', ing: 'catching', past: 'caught', pp: 'caught' },
        choose: { s: 'chooses', ing: 'choosing', past: 'chose', pp: 'chosen' },
        come: { s: 'comes', ing: 'coming', past: 'came', pp: 'come' },
        cost: { s: 'costs', ing: 'costing', past: 'cost', pp: 'cost' },
        cut: { s: 'cuts', ing: 'cutting', past: 'cut', pp: 'cut' },
        deal: { s: 'deals', ing: 'dealing', past: 'dealt', pp: 'dealt' },
        dig: { s: 'digs', ing: 'digging', past: 'dug', pp: 'dug' },
        do: { s: 'does', ing: 'doing', past: 'did', pp: 'done' },
        draw: { s: 'draws', ing: 'drawing', past: 'drew', pp: 'drawn' },
        drive: { s: 'drives', ing: 'driving', past: 'drove', pp: 'driven' },
        eat: { s: 'eats', ing: 'eating', past: 'ate', pp: 'eaten' },
        fall: { s: 'falls', ing: 'falling', past: 'fell', pp: 'fallen' },
        feed: { s: 'feeds', ing: 'feeding', past: 'fed', pp: 'fed' },
        feel: { s: 'feels', ing: 'feeling', past: 'felt', pp: 'felt' },
        fight: { s: 'fights', ing: 'fighting', past: 'fought', pp: 'fought' },
        find: { s: 'finds', ing: 'finding', past: 'found', pp: 'found' },
        flee: { s: 'flees', ing: 'fleeing', past: 'fled', pp: 'fled' },
        fly: { s: 'flies', ing: 'flying', past: 'flew', pp: 'flown' },
        forbid: { s: 'forbids', ing: 'forbidding', past: 'forbade', pp: 'forbidden' },
        forget: { s: 'forgets', ing: 'forgetting', past: 'forgot', pp: 'forgotten' },
        forgive: { s: 'forgives', ing: 'forgiving', past: 'forgave', pp: 'forgiven' },
        freeze: { s: 'freezes', ing: 'freezing', past: 'froze', pp: 'frozen' },
        get: { s: 'gets', ing: 'getting', past: 'got', pp: 'got' },
        give: { s: 'gives', ing: 'giving', past: 'gave', pp: 'given' },
        go: { s: 'goes', ing: 'going', past: 'went', pp: 'gone' },
        grow: { s: 'grows', ing: 'growing', past: 'grew', pp: 'grown' },
        hang: { s: 'hangs', ing: 'hanging', past: 'hung', pp: 'hung' },
        have: { s: 'has', ing: 'having', past: 'had', pp: 'had' },
        hear: { s: 'hears', ing: 'hearing', past: 'heard', pp: 'heard' },
        hide: { s: 'hides', ing: 'hiding', past: 'hid', pp: 'hidden' },
        hit: { s: 'hits', ing: 'hitting', past: 'hit', pp: 'hit' },
        hold: { s: 'holds', ing: 'holding', past: 'held', pp: 'held' },
        hurt: { s: 'hurts', ing: 'hurting', past: 'hurt', pp: 'hurt' },
        keep: { s: 'keeps', ing: 'keeping', past: 'kept', pp: 'kept' },
        know: { s: 'knows', ing: 'knowing', past: 'knew', pp: 'known' },
        lay: { s: 'lays', ing: 'laying', past: 'laid', pp: 'laid' },
        lead: { s: 'leads', ing: 'leading', past: 'led', pp: 'led' },
        leave: { s: 'leaves', ing: 'leaving', past: 'left', pp: 'left' },
        lend: { s: 'lends', ing: 'lending', past: 'lent', pp: 'lent' },
        let: { s: 'lets', ing: 'letting', past: 'let', pp: 'let' },
        lie: { s: 'lies', ing: 'lying', past: 'lay', pp: 'lain' },
        light: { s: 'lights', ing: 'lighting', past: 'lit', pp: 'lit' },
        lose: { s: 'loses', ing: 'losing', past: 'lost', pp: 'lost' },
        make: { s: 'makes', ing: 'making', past: 'made', pp: 'made' },
        mean: { s: 'means', ing: 'meaning', past: 'meant', pp: 'meant' },
        meet: { s: 'meets', ing: 'meeting', past: 'met', pp: 'met' },
        mistake: { s: 'mistakes', ing: 'mistaking', past: 'mistook', pp: 'mistaken' },
        overcome: { s: 'overcomes', ing: 'overcoming', past: 'overcame', pp: 'overcome' },
        overtake: { s: 'overtakes', ing: 'overtaking', past: 'overtook', pp: 'overtaken' },
        pay: { s: 'pays', ing: 'paying', past: 'paid', pp: 'paid' },
        put: { s: 'puts', ing: 'putting', past: 'put', pp: 'put' },
        read: { s: 'reads', ing: 'reading', past: 'read', pp: 'read' },
        ride: { s: 'rides', ing: 'riding', past: 'rode', pp: 'ridden' },
        ring: { s: 'rings', ing: 'ringing', past: 'rang', pp: 'rung' },
        rise: { s: 'rises', ing: 'rising', past: 'rose', pp: 'risen' },
        run: { s: 'runs', ing: 'running', past: 'ran', pp: 'run' },
        say: { s: 'says', ing: 'saying', past: 'said', pp: 'said' },
        see: { s: 'sees', ing: 'seeing', past: 'saw', pp: 'seen' },
        seek: { s: 'seeks', ing: 'seeking', past: 'sought', pp: 'sought' },
        sell: { s: 'sells', ing: 'selling', past: 'sold', pp: 'sold' },
        send: { s: 'sends', ing: 'sending', past: 'sent', pp: 'sent' },
        set: { s: 'sets', ing: 'setting', past: 'set', pp: 'set' },
        shake: { s: 'shakes', ing: 'shaking', past: 'shook', pp: 'shaken' },
        shine: { s: 'shines', ing: 'shining', past: 'shone', pp: 'shone' },
        shoot: { s: 'shoots', ing: 'shooting', past: 'shot', pp: 'shot' },
        show: { s: 'shows', ing: 'showing', past: 'showed', pp: 'shown' },
        shrink: { s: 'shrinks', ing: 'shrinking', past: 'shrank', pp: 'shrunk' },
        shut: { s: 'shuts', ing: 'shutting', past: 'shut', pp: 'shut' },
        sing: { s: 'sings', ing: 'singing', past: 'sang', pp: 'sung' },
        sink: { s: 'sinks', ing: 'sinking', past: 'sank', pp: 'sunk' },
        sit: { s: 'sits', ing: 'sitting', past: 'sat', pp: 'sat' },
        sleep: { s: 'sleeps', ing: 'sleeping', past: 'slept', pp: 'slept' },
        slide: { s: 'slides', ing: 'sliding', past: 'slid', pp: 'slid' },
        speak: { s: 'speaks', ing: 'speaking', past: 'spoke', pp: 'spoken' },
        spend: { s: 'spends', ing: 'spending', past: 'spent', pp: 'spent' },
        spin: { s: 'spins', ing: 'spinning', past: 'spun', pp: 'spun' },
        split: { s: 'splits', ing: 'splitting', past: 'split', pp: 'split' },
        spread: { s: 'spreads', ing: 'spreading', past: 'spread', pp: 'spread' },
        spring: { s: 'springs', ing: 'springing', past: 'sprang', pp: 'sprung' },
        stand: { s: 'stands', ing: 'standing', past: 'stood', pp: 'stood' },
        steal: { s: 'steals', ing: 'stealing', past: 'stole', pp: 'stolen' },
        stick: { s: 'sticks', ing: 'sticking', past: 'stuck', pp: 'stuck' },
        strike: { s: 'strikes', ing: 'striking', past: 'struck', pp: 'struck' },
        swear: { s: 'swears', ing: 'swearing', past: 'swore', pp: 'sworn' },
        sweep: { s: 'sweeps', ing: 'sweeping', past: 'swept', pp: 'swept' },
        swim: { s: 'swims', ing: 'swimming', past: 'swam', pp: 'swum' },
        swing: { s: 'swings', ing: 'swinging', past: 'swung', pp: 'swung' },
        take: { s: 'takes', ing: 'taking', past: 'took', pp: 'taken' },
        teach: { s: 'teaches', ing: 'teaching', past: 'taught', pp: 'taught' },
        tear: { s: 'tears', ing: 'tearing', past: 'tore', pp: 'torn' },
        tell: { s: 'tells', ing: 'telling', past: 'told', pp: 'told' },
        think: { s: 'thinks', ing: 'thinking', past: 'thought', pp: 'thought' },
        throw: { s: 'throws', ing: 'throwing', past: 'threw', pp: 'thrown' },
        undergo: { s: 'undergoes', ing: 'undergoing', past: 'underwent', pp: 'undergone' },
        understand: { s: 'understands', ing: 'understanding', past: 'understood', pp: 'understood' },
        undertake: { s: 'undertakes', ing: 'undertaking', past: 'undertook', pp: 'undertaken' },
        wake: { s: 'wakes', ing: 'waking', past: 'woke', pp: 'woken' },
        wear: { s: 'wears', ing: 'wearing', past: 'wore', pp: 'worn' },
        weave: { s: 'weaves', ing: 'weaving', past: 'wove', pp: 'woven' },
        weep: { s: 'weeps', ing: 'weeping', past: 'wept', pp: 'wept' },
        win: { s: 'wins', ing: 'winning', past: 'won', pp: 'won' },
        wind: { s: 'winds', ing: 'winding', past: 'wound', pp: 'wound' },
        withdraw: { s: 'withdraws', ing: 'withdrawing', past: 'withdrew', pp: 'withdrawn' },
        withstand: { s: 'withstands', ing: 'withstanding', past: 'withstood', pp: 'withstood' },
        write: { s: 'writes', ing: 'writing', past: 'wrote', pp: 'written' }
      };

      const TODAY_IRREGULAR_PLURALS = {
        phenomenon: 'phenomena',
        criterion: 'criteria',
        analysis: 'analyses',
        crisis: 'crises',
        hypothesis: 'hypotheses',
        thesis: 'theses',
        basis: 'bases',
        axis: 'axes',
        medium: 'media',
        curriculum: 'curricula',
        stimulus: 'stimuli',
        index: 'indices',
        appendix: 'appendices',
        child: 'children',
        person: 'people',
        foot: 'feet',
        tooth: 'teeth',
        mouse: 'mice',
        life: 'lives',
        knife: 'knives',
        leaf: 'leaves',
        half: 'halves',
        shelf: 'shelves',
        wolf: 'wolves',
        thief: 'thieves'
      };

      const UNCOUNTABLE_NOUN_SET = new Set([
        'equipment', 'precision', 'significance', 'goodwill', 'information', 'advice',
        'evidence', 'research', 'knowledge', 'furniture', 'luggage', 'baggage', 'traffic',
        'weather', 'software', 'hardware', 'advertising', 'music', 'poetry', 'scenery',
        'machinery', 'clothing', 'data', 'news', 'homework', 'feedback', 'efficiency',
        'flexibility', 'biology', 'concentration', 'imagination', 'honesty', 'anger',
        'silence', 'poverty', 'pollution', 'poverty', 'wealth', 'health', 'progress',
        'sweat', 'cash', 'milk', 'rice', 'sugar', 'salt', 'air', 'water'
      ]);

      const CVC_DOUBLING_VERBS = new Set([
        'stop', 'plan', 'ban', 'drop', 'shop', 'slip', 'skip', 'step', 'trip', 'wrap',
        'trap', 'grab', 'drag', 'hug', 'rub', 'nod', 'rob', 'sob', 'beg', 'jog', 'log',
        'tap', 'cap', 'map', 'pat', 'chat', 'fit', 'knit', 'spot', 'rot', 'plot', 'trot',
        'blur', 'stir', 'spur', 'scar', 'star', 'bar', 'jar', 'dip', 'rip', 'sip', 'tip',
        'zip', 'clip', 'flip', 'grip', 'ship', 'whip', 'chop', 'crop', 'hop', 'mop', 'pop',
        'top', 'snap', 'flap', 'clap', 'slap', 'scan', 'span', 'thin', 'grin', 'pin', 'sin',
        'slim', 'trim', 'hum', 'sum', 'drum', 'stun', 'shun', 'jam', 'ram', 'slam', 'cram',
        'dam', 'hem', 'stem', 'dim', 'skim', 'plug', 'shrug', 'tug', 'bug', 'mug', 'rug',
        'nap', 'lap', 'gap', 'zap', 'bid', 'kid', 'rid', 'skid', 'bud', 'thud', 'pad',
        'vet', 'wet', 'pet', 'net', 'jet', 'fret', 'quit', 'control', 'regret', 'prefer',
        'refer', 'occur', 'admit', 'commit', 'permit', 'submit', 'omit', 'equip', 'compel',
        'propel', 'expel', 'repel', 'rebel', 'upset', 'cancel', 'travel', 'label', 'signal',
        'model', 'level', 'channel', 'fuel', 'quarrel', 'marvel'
      ]);

      function inflectRegularVerb(base) {
        const b = String(base || '').toLowerCase().trim();
        let s = b + 's';
        if (/(?:s|sh|ch|x|z|o)$/.test(b)) s = b + 'es';
        else if (/[^aeiou]y$/.test(b)) s = b.slice(0, -1) + 'ies';

        let ing = b + 'ing';
        let past = b + 'ed';
        if (b.endsWith('ie')) {
          ing = b.slice(0, -2) + 'ying';
          past = b + 'd';
        } else if (/(?:ic)$/.test(b)) {
          ing = b + 'king';
          past = b + 'ked';
        } else if (CVC_DOUBLING_VERBS.has(b) && /[aeiou][bcdfghjklmnpqrstvwxz]$/.test(b)) {
          const last = b.slice(-1);
          ing = b + last + 'ing';
          past = b + last + 'ed';
        } else if (b.endsWith('e') && !/(?:ee|ye|oe)$/.test(b)) {
          ing = b.slice(0, -1) + 'ing';
          past = b + 'd';
        } else {
          if (b.endsWith('e')) past = b + 'd';
          else if (/[^aeiou]y$/.test(b)) past = b.slice(0, -1) + 'ied';
        }
        return { s, ing, past, pp: past };
      }

      const NON_PLURAL_CALENDAR_SET = new Set([
        'january', 'february', 'march', 'april', 'may', 'june',
        'july', 'august', 'september', 'october', 'november', 'december',
        'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'
      ]);

      function pluralizeCountableNoun(w) {
        const raw = String((w && w.word) || '').trim();
        const base = raw.toLowerCase();
        if (!base || /[^a-z]/.test(base) || base.length < 2) return '';
        // Skip months, weekdays & capitalized proper nouns (e.g. May -> mays)
        if (/^[A-Z]/.test(raw) || NON_PLURAL_CALENDAR_SET.has(base)) return '';
        if (UNCOUNTABLE_NOUN_SET.has(base)) return '';
        const metaTxt = String((w && w.related) || '') + ' ' + String((w && w.meaning) || '');
        if (/(?:\[U\]|不可数)/.test(metaTxt) && !/(?:\[C|可数)/.test(metaTxt)) return '';
        if (TODAY_IRREGULAR_PLURALS[base]) return TODAY_IRREGULAR_PLURALS[base];
        if (/(?:s|sh|ch|x|z)$/.test(base)) return base + 'es';
        if (/[^aeiou]y$/.test(base)) return base.slice(0, -1) + 'ies';
        if (/(?:hero|potato|tomato|echo|volcano|mosquito)$/.test(base)) return base + 'es';
        return base + 's';
      }

      function buildInflectedAccepted(form, baseWord) {
        const out = new Set();
        const add = (v) => {
          const s = String(v || '').toLowerCase().trim();
          if (s) out.add(s);
        };
        const f = String(form || '').toLowerCase().trim();
        add(f);
        if (f.includes('ise')) add(f.replace(/ise/g, 'ize'));
        if (f.includes('ize')) add(f.replace(/ize/g, 'ise'));
        if (f.includes('ising')) add(f.replace(/ising/g, 'izing'));
        if (f.includes('izing')) add(f.replace(/izing/g, 'ising'));
        if (f.includes('ised')) add(f.replace(/ised/g, 'ized'));
        if (f.includes('ized')) add(f.replace(/ized/g, 'ised'));
        if (f.includes('mould')) add(f.replace(/mould/g, 'mold'));
        if (f.includes('mold')) add(f.replace(/mold/g, 'mould'));
        if (f.includes('lling')) add(f.replace(/lling$/, 'ling'));
        if (f.includes('lled')) add(f.replace(/lled$/, 'led'));
        if (f === 'burnt') add('burned');
        if (f === 'got') add('gotten');
        if (f === 'phenomena') add('phenomenons');
        if (f === 'criteria') add('criterions');
        if (f === 'indices') add('indexes');
        if (f === 'appendices') add('appendixes');
        if (String(baseWord || '').toLowerCase() === 'freeze' && f === 'froze') add('froze');
        return [...out];
      }

      function buildTodayInflection(w) {
        const dr = appState && appState.dueReview;
        const tr = appState && appState.todayReview;
        const inflectOn = dr && typeof dr.inflectEnabled === 'boolean'
          ? dr.inflectEnabled
          : (tr ? Boolean(tr.inflectEnabled) : false);
        if (!inflectOn || !w || !w.word) return null;
        const raw = String(w.word).trim();
        if (!raw || /[^a-zA-Z]/.test(raw)) return null;
        const base = raw.toLowerCase();
        const posStr = String(w.pos || '');
        const isVerb = /(?:^|\b)(?:v|vt|vi)\./i.test(posStr);
        const isNoun = /(?:^|\b)n\./i.test(posStr);

        if (isVerb && Math.random() < 0.2) {
          const tbl = TODAY_IRREGULAR_VERBS[base] || inflectRegularVerb(base);
          const choices = [
            { form: tbl.past, label: '过去式 (V2)' },
            { form: tbl.pp, label: '过去分词 (V3)' },
            { form: tbl.ing, label: '现在分词 (-ing)' },
            { form: tbl.s, label: '第三人称单数 (-s/-es)' }
          ];
          const nonBase = choices.filter(c => c.form && c.form !== base);
          const pool = nonBase.length ? nonBase : choices;
          const picked = pool[Math.floor(Math.random() * pool.length)];
          return {
            form: picked.form,
            label: picked.label,
            speechText: picked.form,
            accepted: buildInflectedAccepted(picked.form, raw)
          };
        }

        if (isNoun && Math.random() < 0.2) {
          const plural = pluralizeCountableNoun(w);
          if (plural && plural !== base) {
            return {
              form: plural,
              label: '复数形式 (pl.)',
              speechText: plural,
              accepted: buildInflectedAccepted(plural, raw)
            };
          }
        }
        return null;
      }

      const defaultDueReview = () => ({
        date: getTodayKey(),
        stage: 'overview',
        reviewScope: 'due', // 'due' | 'weak'
        inflectEnabled: false,
        firstLetterHint: false,
        autoNextOnRight: false,
        queue: [],
        passedIds: [],
        missedIds: [],
        totalTarget: 0,
        qTypes: {},
        updatedAt: 0
      });

      function normalizeDueReview(st) {
        const tk = getTodayKey();
        const cur = st && st.dueReview && typeof st.dueReview === 'object' ? st.dueReview : {};
        const reviewScope = cur.reviewScope === 'weak' ? 'weak' : 'due';
        const inflectEnabled = typeof cur.inflectEnabled === 'boolean' ? cur.inflectEnabled : false;
        const firstLetterHint = typeof cur.firstLetterHint === 'boolean' ? cur.firstLetterHint : false;
        const autoNextOnRight = typeof cur.autoNextOnRight === 'boolean' ? cur.autoNextOnRight : false;
        if (cur.date && cur.date !== tk) {
          const fresh = {
            ...defaultDueReview(),
            reviewScope,
            inflectEnabled,
            firstLetterHint,
            autoNextOnRight
          };
          if (st && typeof st === 'object') st.dueReview = fresh;
          return fresh;
        }
        const dr = {
          date: tk,
          stage: ['overview', 'quiz', 'done'].includes(cur.stage) ? cur.stage : 'overview',
          reviewScope,
          inflectEnabled,
          firstLetterHint,
          autoNextOnRight,
          queue: Array.isArray(cur.queue) ? [...new Set(cur.queue.filter(id => wordById.has(id)))] : [],
          passedIds: Array.isArray(cur.passedIds) ? [...new Set(cur.passedIds.filter(id => wordById.has(id)))] : [],
          missedIds: Array.isArray(cur.missedIds) ? [...new Set(cur.missedIds.filter(id => wordById.has(id)))] : [],
          totalTarget: Math.max(0, Number(cur.totalTarget || 0)),
          qTypes: (cur.qTypes && typeof cur.qTypes === 'object') ? { ...cur.qTypes } : {},
          updatedAt: Number(cur.updatedAt || 0)
        };
        if (dr.stage === 'quiz' && dr.queue.length === 0) {
          dr.stage = dr.passedIds.length > 0 ? 'done' : 'overview';
        }
        if (st && typeof st === 'object') st.dueReview = dr;
        return dr;
      }

      const defaultTodayReview = () => ({
        date: getTodayKey(),
        stage: 'overview',
        inflectEnabled: false,
        firstLetterHint: false,
        autoNextOnRight: false,
        progress: {},
        passedTypes: {},
        hardIds: [],
        clearedIds: [],
        queue: [],
        updatedAt: 0
      });

      const TODAY_IRREGULAR_REV = (() => {
        const rev = {};
        for (const [base, tbl] of Object.entries(TODAY_IRREGULAR_VERBS)) {
          for (const f of [tbl.s, tbl.ing, tbl.past, tbl.pp]) {
            if (f && f !== base) rev[f] = base;
          }
        }
        for (const [base, pl] of Object.entries(TODAY_IRREGULAR_PLURALS)) {
          if (pl && pl !== base) rev[pl] = base;
        }
        return rev;
      })();

      function lemmatizeForSynCheck(raw) {
        const w = String(raw || '').toLowerCase().trim().replace(/[^a-z\s'-]/g, '').replace(/\s+/g, ' ');
        if (!w || w.length < 3) return [];
        const out = new Set([w]);
        if (TODAY_IRREGULAR_REV[w]) out.add(TODAY_IRREGULAR_REV[w]);
        if (w.endsWith('ied') && w.length > 4) out.add(w.slice(0, -3) + 'y');
        if (w.endsWith('ies') && w.length > 4) out.add(w.slice(0, -3) + 'y');
        if (w.endsWith('ying') && w.length > 5) out.add(w.slice(0, -4) + 'ie');
        if (w.endsWith('ing') && w.length > 5) {
          const stem = w.slice(0, -3);
          out.add(stem);
          out.add(stem + 'e');
          if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) out.add(stem.slice(0, -1));
        }
        if (w.endsWith('ed') && w.length > 4) {
          const stem = w.slice(0, -2);
          out.add(stem);
          out.add(stem + 'e');
          if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) out.add(stem.slice(0, -1));
        }
        if (w.endsWith('es') && w.length > 4) out.add(w.slice(0, -2));
        if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) out.add(w.slice(0, -1));
        return [...out].filter(x => x.length >= 3);
      }

      function getTodayTargetStages(tr, wordId) {
        return (tr && Array.isArray(tr.hardIds) && tr.hardIds.includes(wordId)) ? 3 : 2;
      }

      function pickWideRandomOffset(queueLen, minFrac = 0.25, maxFrac = 0.9, minAbs = 4) {
        if (queueLen <= 1) return queueLen;
        const lo = Math.min(queueLen, Math.max(minAbs, Math.floor(queueLen * minFrac)));
        const hi = Math.min(queueLen, Math.max(lo, Math.ceil(queueLen * maxFrac)));
        return lo + Math.floor(Math.random() * (hi - lo + 1));
      }

      function getTodayLearnedWordIds() {
        const parts = getTodayKey().split('-').map(Number);
        const startTs = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0).getTime();
        const meta = (appState && appState.statusMeta && typeof appState.statusMeta === 'object') ? appState.statusMeta : {};
        const items = [];
        for (const [id, ts] of Object.entries(meta)) {
          if (wordById.has(id) && Number(ts || 0) >= startTs) {
            items.push({ id, ts: Number(ts || 0) });
          }
        }
        items.sort((a, b) => b.ts - a.ts);
        return items.map(x => x.id);
      }

      function normalizeTodayReview(st) {
        const base = defaultTodayReview();
        const cur = st && st.todayReview && typeof st.todayReview === 'object' ? st.todayReview : {};
        const today = getTodayKey();
        const inflectOn = typeof cur.inflectEnabled === 'boolean' ? cur.inflectEnabled : false;
        const firstHintOn = typeof cur.firstLetterHint === 'boolean' ? cur.firstLetterHint : false;
        const autoNextOn = typeof cur.autoNextOnRight === 'boolean' ? cur.autoNextOnRight : false;
        if (cur.date !== today) {
          const fresh = { ...base, date: today, inflectEnabled: inflectOn, firstLetterHint: firstHintOn, autoNextOnRight: autoNextOn };
          if (st && typeof st === 'object') st.todayReview = fresh;
          return fresh;
        }
        const tr = {
          date: today,
          stage: ['overview', 'quiz', 'done'].includes(cur.stage) ? cur.stage : 'overview',
          inflectEnabled: inflectOn,
          firstLetterHint: firstHintOn,
          autoNextOnRight: autoNextOn,
          progress: {},
          passedTypes: {},
          hardIds: Array.isArray(cur.hardIds) ? [...new Set(cur.hardIds.filter(id => wordById.has(id)))] : [],
          clearedIds: Array.isArray(cur.clearedIds) ? [...new Set(cur.clearedIds.filter(id => wordById.has(id)))] : [],
          queue: Array.isArray(cur.queue) ? [...new Set(cur.queue.filter(id => wordById.has(id)))] : [],
          updatedAt: Number(cur.updatedAt || 0)
        };
        const clearedSet = new Set(tr.clearedIds);
        tr.hardIds = tr.hardIds.filter(id => !clearedSet.has(id));
        const rawPassed = cur.passedTypes && typeof cur.passedTypes === 'object' ? cur.passedTypes : {};
        for (const [id, arr] of Object.entries(rawPassed)) {
          if (!wordById.has(id) || clearedSet.has(id) || !Array.isArray(arr)) continue;
          const valid = [...new Set(arr.filter(t => t === 'en2zh' || t === 'zh2en' || t === 'listen'))];
          if (valid.length < 3) {
            tr.passedTypes[id] = valid;
            tr.progress[id] = valid.length;
          }
        }
        if (cur.progress && typeof cur.progress === 'object') {
          for (const [id, val] of Object.entries(cur.progress)) {
            if (!wordById.has(id) || clearedSet.has(id)) continue;
            if (!Array.isArray(tr.passedTypes[id])) {
              const cnt = Math.max(0, Math.min(2, Number(val) || 0));
              const fallback = ['en2zh', 'zh2en', 'listen'].slice(0, cnt);
              tr.passedTypes[id] = fallback;
              tr.progress[id] = cnt;
            }
          }
        }
        tr.queue = tr.queue.filter(id => !clearedSet.has(id));
        if (st && typeof st === 'object') st.todayReview = tr;
        return tr;
      }

      function syncTodayReviewPool(st) {
        const tr = normalizeTodayReview(st);
        const parts = getTodayKey().split('-').map(Number);
        const startTs = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0).getTime();
        const meta = (st && st.statusMeta && typeof st.statusMeta === 'object') ? st.statusMeta : {};
        const todayIds = [];
        const seenToday = new Set();
        for (const [id, ts] of Object.entries(meta)) {
          if (wordById.has(id) && Number(ts || 0) >= startTs) {
            todayIds.push({ id, ts: Number(ts || 0) });
            seenToday.add(id);
          }
        }
        todayIds.sort((a, b) => b.ts - a.ts);
        if (st && st.todayDate === getTodayKey()) {
          for (const id of [...(st.todayNewIds || []), ...(st.todayReviewIds || [])]) {
            if (wordById.has(id) && !seenToday.has(id)) {
              seenToday.add(id);
              todayIds.push({ id, ts: startTs });
            }
          }
        }
        const clearedSet = new Set(tr.clearedIds);
        const queueSet = new Set(tr.queue);
        let added = 0;
        for (const item of todayIds) {
          if (!clearedSet.has(item.id)) {
            if (!Array.isArray(tr.passedTypes[item.id])) tr.passedTypes[item.id] = [];
            tr.progress[item.id] = tr.passedTypes[item.id].length;
            if (!queueSet.has(item.id)) {
              tr.queue.push(item.id);
              queueSet.add(item.id);
              added++;
            }
          }
        }
        if (added > 0 && tr.stage === 'done') {
          tr.stage = 'overview';
        }
        if (tr.stage === 'quiz' && tr.queue.length === 0) {
          tr.stage = tr.clearedIds.length > 0 ? 'done' : 'overview';
        }
        return tr;
      }

      const defaultState = () => ({
        version: 1,
        cleanSlateV2: true,
        syncKey: '',
        updatedAt: 0,
        vocabUpdatedAt: 0,
        checkinUpdatedAt: 0,
        accent: 'en-GB',
        scope: 'learned',
        dateFilter: defaultDateFilter(),
        enabledTypes: { en2zh: true, zh2en: true, listen: false },
        retypeOnMiss: true,
        grammarFilter: 'latest',
        bindCount: 2,
        statuses: {},
        statusMeta: {},
        wordStats: {},
        confusedPairs: {},
        notebookIds: [],
        customNotebook: [],
        customVocab: [],
        readingVocab: [],
        readingVocabDeleted: {},
        readingVocabUpdatedAt: 0,
        notebookSeeded_20261204: false,
        groupSprint: defaultGroupSprint(),
        dueReview: defaultDueReview(),
        todayReview: defaultTodayReview(),
        readingStats: { readIds: [], savedPassages: [], backTransRecords: {} },
        aiConfig: { ...DEFAULT_AI_CFG },
        listeningStats: { done: 0, right: 0, masteredIds: [] },
        paraphraseStats: { done: 0, right: 0, masteredIds: [] },
        vocabTierOverrides: {},
        synPackMastered: {},
        speakingNotes: {},
        customZhSynonyms: {},
        sentDictation: {
          done: 0,
          right: 0,
          masteredIds: [],
          starredIds: [],
          pool: 'mastered',
          diff: 'full',
          showZh: false,
          blindDefaultV1: true,
          speed: 1.0,
          lastWordId: ''
        },
        dailyCheckin: null,
        todayDate: getTodayKey(),
        todayDone: 0,
        todayRight: 0,
        todayWordOutcomes: {},
        todayNewIds: [],
        todayReviewIds: [],
        reviewPrefsV2: true,
        dailyReviewRatio: 3,
        dailyNewGoal: 20,
        backlogFlattenedAt: 0,
        swFlashMastered: [],
        swFlashResetAt: 0,
        todayGateBypassDate: '',
        sentenceHistory: []
      });

      function applyReviewPrefsV2(st) {
        if (!st || typeof st !== 'object') return false;
        if (st.reviewPrefsV2 === true) return false;
        const now = Date.now();
        st.reviewPrefsV2 = true;
        st.dailyReviewRatio = 3;
        if (st.dueReview && typeof st.dueReview === 'object') {
          st.dueReview.autoNextOnRight = false;
          st.dueReview.inflectEnabled = false;
          st.dueReview.updatedAt = now;
        }
        if (st.todayReview && typeof st.todayReview === 'object') {
          st.todayReview.autoNextOnRight = false;
          st.todayReview.inflectEnabled = false;
          st.todayReview.updatedAt = now;
        }
        st.vocabUpdatedAt = Math.max(Number(st.vocabUpdatedAt || 0), now);
        st.updatedAt = Math.max(Number(st.updatedAt || 0), now);
        return true;
      }

      function migrateToCleanSlateV2(st) {
        if (!st || typeof st !== 'object') return false;
        if (st.cleanSlateV2 === true) return false;

        const oldGs = st.groupSprint && typeof st.groupSprint === 'object' ? st.groupSprint : {};
        const hadProgress = Boolean(
          st.updatedAt ||
          (st.statuses && Object.keys(st.statuses).length) ||
          (oldGs.learnedWordIds && oldGs.learnedWordIds.length) ||
          (oldGs.completedWordIds && oldGs.completedWordIds.length) ||
          oldGs.completedGroupCount ||
          (oldGs.stage && oldGs.stage !== 'preview')
        );

        const keepIds = new Set();
        for (const id of (Array.isArray(oldGs.learnedWordIds) ? oldGs.learnedWordIds : [])) {
          if (wordById.has(id)) keepIds.add(id);
        }
        for (const id of (Array.isArray(oldGs.completedWordIds) ? oldGs.completedWordIds : [])) {
          if (wordById.has(id)) keepIds.add(id);
        }

        let nextGroupNum = Math.max(1, Number(oldGs.groupNum) || 1);
        let nextCompletedCount = Math.max(0, Number(oldGs.completedGroupCount) || 0);
        if (keepIds.size === 0 && Array.isArray(oldGs.wordIds) && oldGs.wordIds.length) {
          const passVals = Object.values(oldGs.passCounts || {}).filter(v => Number(v) >= 1).length;
          if (oldGs.stage === 'story' || passVals >= Math.min(10, oldGs.wordIds.length)) {
            for (const id of oldGs.wordIds) {
              if (wordById.has(id)) keepIds.add(id);
            }
            nextCompletedCount = Math.max(1, nextCompletedCount + 1);
            nextGroupNum = Math.max(2, nextGroupNum + 1);
          }
        } else if (keepIds.size > 0 && nextCompletedCount === 0) {
          nextCompletedCount = 1;
          nextGroupNum = Math.max(2, nextGroupNum);
        }

        st.statuses = {};
        st.statusMeta = {};
        st.wordStats = {};
        const baseMetaTs = Number(st.updatedAt || 0);
        for (const id of keepIds) {
          st.statuses[id] = 'mastered';
          if (baseMetaTs > 0) st.statusMeta[id] = baseMetaTs;
        }

        const nextCycle = Math.max(1, Number(oldGs.cycle) || 1);
        const drawn = drawFreshGroupWords(20, st.statuses, nextGroupNum * 100003 + nextCycle * 997);
        st.groupSprint = {
          ...defaultGroupSprint(),
          groupNum: nextGroupNum,
          cycle: nextCycle,
          rerollCount: 0,
          stage: 'preview',
          wordIds: drawn.wordIds,
          completedGroupCount: nextCompletedCount
        };
        st.scope = 'learned';
        st.cleanSlateV2 = true;
        st.updatedAt = baseMetaTs;
        st.vocabUpdatedAt = Number(st.vocabUpdatedAt || baseMetaTs);
        st.checkinUpdatedAt = Number(st.checkinUpdatedAt || baseMetaTs);
        return true;
      }

      function makeCustomVocabId(wordStr) {
        const slug = String(wordStr || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        return 'cv_' + (slug || 'w');
      }

      function hydrateCustomVocabIntoDeck(st) {
        if (!st || typeof st !== 'object') return;
        if (!Array.isArray(st.customVocab)) st.customVocab = [];
        const seenCv = new Set();
        st.customVocab = st.customVocab
          .filter(item => item && typeof item === 'object' && item.word)
          .map(item => ({
            id: String(item.id || makeCustomVocabId(item.word)).trim(),
            word: String(item.word || '').trim(),
            ipa: String(item.ipa || '').trim(),
            pos: String(item.pos || '').trim(),
            meaning: String(item.meaning || '').trim(),
            source: String(item.source || '').trim(),
            collocation: String(item.collocation || '').trim(),
            example_en: String(item.example_en || '').trim(),
            example_zh: String(item.example_zh || '').trim(),
            addedAt: Number(item.addedAt) || Date.now()
          }))
          .filter(item => {
            const lk = item.word.toLowerCase();
            if (!lk || seenCv.has(lk)) return false;
            seenCv.add(lk);
            return true;
          })
          .slice(0, 500);

        for (const item of st.customVocab) {
          const lk = item.word.toLowerCase();
          if (wordByLower.has(lk)) continue;
          const cvId = item.id || makeCustomVocabId(item.word);
          if (wordById.has(cvId)) continue;
          const newEntry = {
            id: cvId,
            word: item.word,
            ipa: item.ipa || '',
            pos: item.pos || '',
            meaning: item.meaning || '阅读精读收录生词',
            date: '阅读生词',
            dateLabel: '阅读生词',
            status: 'new',
            defaultStatus: 'new',
            starred: false,
            mnemonic: item.source ? ('来源：' + item.source) : '阅读精读自动收录',
            collocation: item.collocation || '',
            collocationTrans: '',
            example_en: item.example_en || '',
            example_zh: item.example_zh || '',
            note: '',
            related: '',
            accepted: [item.word],
            speechText: item.word,
            relations: { synonyms: [], confusables: [], antonyms: [], family: [] },
            isCustomVocab: true
          };
          VOCAB_DATA.push(newEntry);
          wordById.set(cvId, newEntry);
          wordByLower.set(lk, newEntry);
        }
      }

      // Independent Reading Vocab Book: move reading-sourced words out of the core deck.
      const READING_SOURCE_RE = /C\d+T\d+|阅读|语境/i;
      function makeReadingVocabId(wordStr) {
        const slug = String(wordStr || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        return 'rv_' + (slug || 'w');
      }

      function migrateReadingWordsOutOfCustomVocab(st) {
        if (!st || typeof st !== 'object') return false;
        if (!Array.isArray(st.readingVocab)) st.readingVocab = [];
        if (!st.readingVocabDeleted || typeof st.readingVocabDeleted !== 'object') st.readingVocabDeleted = {};
        st.readingVocabUpdatedAt = Number(st.readingVocabUpdatedAt || 0);
        const rvSet = new Set(st.readingVocab.map(x => String((x && x.word) || '').toLowerCase().trim()).filter(Boolean));
        const now = Date.now();
        let changed = false;
        const pushRv = (it, source) => {
          const w = String(it.word || '').trim();
          const lk = w.toLowerCase();
          if (!lk || rvSet.has(lk)) return;
          if (Number(st.readingVocabDeleted[lk] || 0) >= Number(it.addedAt || 0) && st.readingVocabDeleted[lk]) return;
          rvSet.add(lk);
          st.readingVocab.unshift({
            id: makeReadingVocabId(w), word: w,
            ipa: String(it.ipa || ''), pos: String(it.pos || ''), meaning: String(it.meaning || ''),
            source: String(it.source || source || '微短文阅读'),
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
            if (READING_SOURCE_RE.test(String(it.source || '')) || rvSet.has(lk) || st.readingVocabDeleted[lk]) {
              pushRv(it, it.source);
              const cvId = it.id || makeCustomVocabId(it.word);
              if (st.statuses) delete st.statuses[cvId];
              if (st.statusMeta) delete st.statusMeta[cvId];
              changed = true;
            } else {
              keep.push(it);
            }
          }
          st.customVocab = keep;
        }
        if (Array.isArray(st.customNotebook) && st.customNotebook.length) {
          for (const it of st.customNotebook) if (it && it.word) pushRv(it, '微短文阅读');
          st.customNotebook = [];
          changed = true;
        }
        if (changed) {
          st.readingVocabUpdatedAt = Math.max(st.readingVocabUpdatedAt, now);
          st.vocabUpdatedAt = Math.max(Number(st.vocabUpdatedAt || 0), now);
          st.updatedAt = Math.max(Number(st.updatedAt || 0), now);
        }
        return changed;
      }

      function dehydrateStaleCustomVocab(st) {
        const keepIds = new Set((Array.isArray(st.customVocab) ? st.customVocab : []).map(x => x.id || makeCustomVocabId(x.word)));
        for (let i = VOCAB_DATA.length - 1; i >= 0; i--) {
          const w = VOCAB_DATA[i];
          if (w && w.isCustomVocab && !keepIds.has(w.id)) {
            VOCAB_DATA.splice(i, 1);
            wordById.delete(w.id);
            if (wordByLower.get(String(w.word || '').toLowerCase()) === w) wordByLower.delete(String(w.word || '').toLowerCase());
          }
        }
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
            id: makeReadingVocabId(w),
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

      function normalizeNotebookAndReading(st) {
        migrateToCleanSlateV2(st);
        migrateReadingWordsOutOfCustomVocab(st);
        seedReadingTopicVocab(st, readingTopicList);
        dehydrateStaleCustomVocab(st);
        hydrateCustomVocabIntoDeck(st);
        if (!st.statusMeta || typeof st.statusMeta !== 'object') st.statusMeta = {};
        st.vocabUpdatedAt = Number(st.vocabUpdatedAt || st.updatedAt || 0);
        st.checkinUpdatedAt = Number(st.checkinUpdatedAt || st.updatedAt || 0);
        if (!['learned', 'weak', 'notebook', 'confused'].includes(st.scope)) st.scope = 'learned';
        if (!Array.isArray(st.notebookIds)) st.notebookIds = [];
        st.notebookIds = [...new Set(st.notebookIds.filter(id => wordById.has(id)))];
        if (!st.notebookSeeded_20261204) {
          st.notebookSeeded_20261204 = true;
        }
        if (!st.readingStats || typeof st.readingStats !== 'object') {
          st.readingStats = { readIds: [], savedPassages: [], backTransRecords: {} };
        }
        if (!Array.isArray(st.readingStats.readIds)) st.readingStats.readIds = [];
        st.readingStats.readIds = [...new Set(st.readingStats.readIds)];
        if (!Array.isArray(st.readingStats.savedPassages)) st.readingStats.savedPassages = [];
        st.readingStats.savedPassages = st.readingStats.savedPassages
          .filter(p => p && typeof p === 'object' && p.id && p.title && (p.body || (Array.isArray(p.sentences) && p.sentences.length)))
          .slice(0, 30);
        if (!st.readingStats.backTransRecords || typeof st.readingStats.backTransRecords !== 'object') {
          st.readingStats.backTransRecords = {};
        }
        const btEntries = Object.entries(st.readingStats.backTransRecords)
          .filter(([, v]) => v && typeof v === 'object')
          .sort((a, b) => Number((b[1] && b[1].updatedAt) || 0) - Number((a[1] && a[1].updatedAt) || 0))
          .slice(0, 15);
        st.readingStats.backTransRecords = Object.fromEntries(btEntries);
        if (!Array.isArray(st.customNotebook)) st.customNotebook = [];
        const seenCustom = new Set();
        st.customNotebook = st.customNotebook
          .filter(item => item && typeof item === 'object' && item.word)
          .map(item => ({
            word: String(item.word || '').trim(),
            ipa: String(item.ipa || '').trim(),
            pos: String(item.pos || '').trim(),
            meaning: String(item.meaning || '').trim(),
            collocation: String(item.collocation || '').trim(),
            example_en: String(item.example_en || '').trim(),
            example_zh: String(item.example_zh || '').trim(),
            addedAt: Number(item.addedAt) || Date.now()
          }))
          .filter(item => {
            const lk = item.word.toLowerCase();
            if (!lk || seenCustom.has(lk)) return false;
            seenCustom.add(lk);
            return true;
          })
          .slice(0, 300);
        normalizeGroupSprint(st);
        normalizeTodayReview(st);
        normalizeAiConfig(st);
        if (!st.customZhSynonyms || typeof st.customZhSynonyms !== 'object') {
          st.customZhSynonyms = {};
        } else {
          const cleanSyn = {};
          for (const [wid, arr] of Object.entries(st.customZhSynonyms)) {
            if (!wordById.has(wid) || !Array.isArray(arr)) continue;
            const list = [...new Set(arr.map(s => String(s || '').trim()).filter(Boolean))].slice(0, 12);
            if (list.length) cleanSyn[wid] = list;
          }
          st.customZhSynonyms = cleanSyn;
        }
        const sdRaw = st.sentDictation && typeof st.sentDictation === 'object' ? st.sentDictation : {};
        const needsBlindDefault = !sdRaw.blindDefaultV1;
        st.sentDictation = {
          done: Math.max(0, Number(sdRaw.done) || 0),
          right: Math.max(0, Number(sdRaw.right) || 0),
          masteredIds: Array.isArray(sdRaw.masteredIds) ? [...new Set(sdRaw.masteredIds.filter(id => wordById.has(id)))] : [],
          starredIds: Array.isArray(sdRaw.starredIds) ? [...new Set(sdRaw.starredIds.filter(id => wordById.has(id)))] : [],
          pool: ['mastered', 'starred', 'all'].includes(sdRaw.pool) ? sdRaw.pool : 'mastered',
          diff: needsBlindDefault ? 'full' : (['cloze', 'guided', 'full'].includes(sdRaw.diff) ? sdRaw.diff : 'full'),
          showZh: needsBlindDefault ? false : (typeof sdRaw.showZh === 'boolean' ? sdRaw.showZh : false),
          blindDefaultV1: true,
          speed: [0.75, 0.85, 1.0, 1.15].includes(Number(sdRaw.speed)) ? Number(sdRaw.speed) : 1.0,
          lastWordId: typeof sdRaw.lastWordId === 'string' && wordById.has(sdRaw.lastWordId) ? sdRaw.lastWordId : ''
        };
        if (st.dailyCheckin && typeof st.dailyCheckin !== 'object') {
          st.dailyCheckin = null;
        }
      }

      function normalizeClientDateFilter() {
        return defaultDateFilter();
      }

      let appState = defaultState();
      let localWasAutoMigratedV2 = false;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          appState = { ...defaultState(), ...parsed };
          appState.cleanSlateV2 = Boolean(parsed.cleanSlateV2);
          appState.reviewPrefsV2 = Boolean(parsed.reviewPrefsV2);
          appState.syncKey = String(appState.syncKey || '').trim();
          if (typeof appState.retypeOnMiss !== 'boolean') appState.retypeOnMiss = true;
          if (!appState.confusedPairs || typeof appState.confusedPairs !== 'object') appState.confusedPairs = {};
          appState.dateFilter = normalizeClientDateFilter(appState.dateFilter);
          if (!appState.todayWordOutcomes || typeof appState.todayWordOutcomes !== 'object') appState.todayWordOutcomes = {};
          if (!Array.isArray(appState.todayNewIds)) appState.todayNewIds = [];
          if (!Array.isArray(appState.todayReviewIds)) appState.todayReviewIds = [];
          if (![1, 2, 3].includes(Number(appState.dailyReviewRatio))) appState.dailyReviewRatio = 3;
          appState.dailyNewGoal = Math.max(10, Number(appState.dailyNewGoal || 20));
          if (appState.todayDate !== getTodayKey()) {
            appState.todayDate = getTodayKey();
            appState.todayDone = 0;
            appState.todayRight = 0;
            appState.todayWordOutcomes = {};
            appState.todayNewIds = [];
            appState.todayReviewIds = [];
          }
          if (migrateToCleanSlateV2(appState)) localWasAutoMigratedV2 = true;
          if (applyReviewPrefsV2(appState)) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
          }
        }
      } catch (e) {}
      normalizeNotebookAndReading(appState);

      function getActiveSyncKey() {
        return String((appState && appState.syncKey) || '').trim();
      }

      let hashSyncedFromUrl = false;
      try {
        const hashMatch = String(location.hash || '').match(/(?:^#|&)sync=([^&]+)/);
        if (hashMatch && hashMatch[1]) {
          const importedKey = decodeURIComponent(hashMatch[1]).trim();
          if (importedKey) {
            appState.syncKey = importedKey;
            hashSyncedFromUrl = true;
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (err) {}
          }
          if (window.history && history.replaceState) {
            history.replaceState(null, '', location.pathname + location.search);
          }
        }
      } catch (e) {}

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
        } catch (e) {}
      }

      let cloudPushTimer = null;
      let lastCloudSyncAt = 0;
      let cloudMode = 'local';
      let pendingCloudPush = false;
      let hasPulledCloudOnce = false;
      let cloudSyncPromise = null;

      function setCloudStatusUI(mode, labelText) {
        cloudMode = mode;
        const btn = document.getElementById('btnCloudSync');
        if (!btn) return;
        btn.classList.remove('cloud-synced', 'cloud-syncing', 'cloud-offline', 'cloud-local');
        btn.classList.add(
          mode === 'synced' ? 'cloud-synced'
            : (mode === 'offline' ? 'cloud-offline'
              : (mode === 'local' ? 'cloud-local' : 'cloud-syncing'))
        );
        btn.textContent = labelText;
      }

      function markDirtyAndSync() {
        const now = Date.now();
        appState.updatedAt = now;
        appState.vocabUpdatedAt = now;
        pendingCloudPush = true;
        saveState();
        clearTimeout(cloudPushTimer);
        if (!getActiveSyncKey()) {
          setCloudStatusUI('local', '🔒 仅本地保存');
          return;
        }
        cloudPushTimer = setTimeout(() => { pushCloudProgress(false); }, 350);
      }

      function getWordStatus(w) {
        return appState.statuses[w.id] || w.defaultStatus;
      }

      function getWordStat(w) {
        if (!appState.wordStats) appState.wordStats = {};
        const cur = appState.wordStats[w.id] || {};
        return {
          streak: Number(cur.streak || 0),
          spellStreak: Number(cur.spellStreak || 0),
          en2zhPassed: Number(cur.en2zhPassed || 0),
          spellPassed: Number(cur.spellPassed || 0),
          coolingUntil: Number(cur.coolingUntil || 0),
          retryStep: Number(cur.retryStep || 0),
          wrongStreak: Number(cur.wrongStreak || 0),
          totalWrong: Number(cur.totalWrong || 0),
          srsLevel: Number(cur.srsLevel || 0),
          nextReviewAt: Number(cur.nextReviewAt || 0),
          lastReviewedAt: Number(cur.lastReviewedAt || 0)
        };
      }

      function saveWordStat(w, stat) {
        if (!appState.wordStats) appState.wordStats = {};
        if (!stat.streak && !stat.spellStreak && !stat.en2zhPassed && !stat.spellPassed && !stat.coolingUntil && !stat.retryStep && !stat.wrongStreak && !stat.totalWrong && !stat.srsLevel && !stat.nextReviewAt && !stat.lastReviewedAt) {
          delete appState.wordStats[w.id];
        } else {
          appState.wordStats[w.id] = { ...stat };
        }
      }

      function ensureTodayCounters() {
        const tk = getTodayKey();
        if (appState.todayDate !== tk) {
          appState.todayDate = tk;
          appState.todayDone = 0;
          appState.todayRight = 0;
          appState.todayWordOutcomes = {};
          appState.todayNewIds = [];
          appState.todayReviewIds = [];
        }
        if (!Array.isArray(appState.todayNewIds)) appState.todayNewIds = [];
        if (!Array.isArray(appState.todayReviewIds)) appState.todayReviewIds = [];
        if (![1, 2, 3].includes(Number(appState.dailyReviewRatio))) appState.dailyReviewRatio = 3;
        appState.dailyNewGoal = Math.max(10, Number(appState.dailyNewGoal || 20));
      }

      function getTodayStartMs(now = Date.now()) {
        const td = new Date(now);
        td.setHours(0, 0, 0, 0);
        return td.getTime();
      }

      function recordWordSrsOutcome(w, isCorrect, opts = {}) {
        if (!w || !w.id) return;
        ensureTodayCounters();
        const now = Date.now();
        const todayStartMs = getTodayStartMs(now);
        const stat = getWordStat(w);
        if (opts.isNewLearn) {
          stat.srsLevel = Math.max(1, Number(stat.srsLevel || 0));
          stat.lastReviewedAt = now;
          stat.nextReviewAt = todayStartMs + DAY_MS + 60000;
          stat.wrongStreak = 0;
          stat.retryStep = 0;
          if (!appState.todayNewIds.includes(w.id)) appState.todayNewIds.push(w.id);
        } else if (isCorrect && opts.usedHint) {
          // Used hint: pass current card without advancing SRS level (re-test tomorrow 00:01)
          stat.srsLevel = Number(stat.srsLevel || 0);
          stat.lastReviewedAt = now;
          stat.nextReviewAt = todayStartMs + DAY_MS + 60000;
          if (!appState.todayReviewIds.includes(w.id)) appState.todayReviewIds.push(w.id);
        } else if (isCorrect) {
          const nextLv = Math.min(SRS_INTERVAL_DAYS.length, Math.max(1, Number(stat.srsLevel || 0) + 1));
          const days = SRS_INTERVAL_DAYS[nextLv - 1] || 30;
          stat.srsLevel = nextLv;
          stat.lastReviewedAt = now;
          stat.nextReviewAt = todayStartMs + days * DAY_MS + 60000;
          if (!appState.todayReviewIds.includes(w.id)) appState.todayReviewIds.push(w.id);
        } else {
          stat.srsLevel = 0;
          stat.lastReviewedAt = now;
          stat.nextReviewAt = now;
        }
        if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
        appState.statusMeta[w.id] = now;
        saveWordStat(w, stat);
      }

      function getWordDueAt(w, now = Date.now()) {
        if (!w) return Infinity;
        const st = getWordStatus(w);
        if (st === 'new') return Infinity;
        const stat = getWordStat(w);
        if (stat.srsLevel === 0 && stat.wrongStreak > 0) {
          const td = new Date(now);
          td.setHours(0, 0, 0, 0);
          if (stat.lastReviewedAt >= td.getTime()) return now - 1;
        }
        if (stat.nextReviewAt > 0) return stat.nextReviewAt;
        if (st === 'forgotten' || st === 'starred') return now - 1;
        const metaTs = Number((appState.statusMeta && appState.statusMeta[w.id]) || 0);
        if (metaTs > 0) return metaTs + DAY_MS;
        return now - 1;
      }

      function getDueReviewWords(now = Date.now()) {
        ensureTodayCounters();
        const todayEndMs = getTodayStartMs(now) + DAY_MS;
        const todayNewSet = new Set(appState.todayNewIds || []);
        const todayRevSet = new Set(appState.todayReviewIds || []);
        const list = [];
        for (const w of VOCAB_DATA) {
          const st = getWordStatus(w);
          if (st === 'new') continue;
          if (todayNewSet.has(w.id) || todayRevSet.has(w.id)) continue;
          const dueAt = getWordDueAt(w, now);
          if (dueAt < todayEndMs) {
            list.push({ w, st, dueAt });
          }
        }
        list.sort((a, b) => {
          const sa = getWordStat(a.w);
          const sb = getWordStat(b.w);
          const pa = (a.st === 'starred' ? 0 : (a.st === 'forgotten' ? 1 : (sa.srsLevel <= 1 || sa.totalWrong > 0 ? 2 : 3)));
          const pb = (b.st === 'starred' ? 0 : (b.st === 'forgotten' ? 1 : (sb.srsLevel <= 1 || sb.totalWrong > 0 ? 2 : 3)));
          if (pa !== pb) return pa - pb;
          if (pa === 2) {
            return Number(sb.lastReviewedAt || 0) - Number(sa.lastReviewedAt || 0) || (a.dueAt - b.dueAt);
          }
          return a.dueAt - b.dueAt;
        });
        return list.map(x => x.w);
      }

      function isGateBypassedToday() {
        return appState.todayGateBypassDate === getTodayKey();
      }

      function getDailyPlanStats() {
        ensureTodayCounters();
        const ratio = Number(appState.dailyReviewRatio || 3);
        const newGoal = Number(appState.dailyNewGoal || 20);
        const reviewGoal = Math.max(100, newGoal * ratio);
        const newCount = (appState.todayNewIds || []).length;
        const reviewCount = (appState.todayReviewIds || []).length;
        const dueWords = getDueReviewWords();
        const dueCount = dueWords.length;
        const remainingToGoal = Math.max(0, reviewGoal - reviewCount);
        const reviewGateBlocked = dueCount > 0 && remainingToGoal > 0 && !isGateBypassedToday();
        return {
          ratio,
          newGoal,
          reviewGoal,
          newCount,
          reviewCount,
          dueWords,
          dueCount,
          remainingToGoal,
          reviewGateBlocked
        };
      }

      function isCooling(w) {
        return false;
      }

      function isDueColdReview(w) {
        return false;
      }

      function getRetryOffset(retryStep) {
        if (retryStep <= 1) return 5 + Math.floor(Math.random() * 10);
        if (retryStep === 2) return 8 + Math.floor(Math.random() * 10);
        return 12 + Math.floor(Math.random() * 12);
      }

      function isInNotebook(wordId) {
        return Array.isArray(appState.notebookIds) && appState.notebookIds.includes(wordId);
      }

      function addWordToNotebook(wordId) {
        if (!wordById.has(wordId)) return;
        if (!Array.isArray(appState.notebookIds)) appState.notebookIds = [];
        if (!appState.notebookIds.includes(wordId)) {
          appState.notebookIds.unshift(wordId);
          markDirtyAndSync();
          updateScopeCounts();
        }
      }

      function toggleNotebookWord(wordId) {
        if (!wordById.has(wordId)) return false;
        if (!Array.isArray(appState.notebookIds)) appState.notebookIds = [];
        const idx = appState.notebookIds.indexOf(wordId);
        let added = false;
        if (idx >= 0) {
          appState.notebookIds.splice(idx, 1);
        } else {
          appState.notebookIds.unshift(wordId);
          added = true;
        }
        markDirtyAndSync();
        updateKPIs();
        updateScopeCounts();
        renderNotebookDrawer();
        if (typeof refreshSwFlashUi === 'function') refreshSwFlashUi();
        return added;
      }

      // ===== Independent Reading Vocab Book (看词知意, isolated from core deck) =====
      function isInReadingVocab(wordStr) {
        const lk = String(wordStr || '').toLowerCase().trim();
        if (!lk || !Array.isArray(appState.readingVocab)) return false;
        return appState.readingVocab.some(x => String(x.word || '').toLowerCase() === lk);
      }

      function touchReadingVocab() {
        const now = Date.now();
        appState.readingVocabUpdatedAt = now;
        markDirtyAndSync();
        if (typeof refreshReadingVocabUi === 'function') refreshReadingVocabUi();
      }

      function addReadingVocabWord(entry) {
        const wText = String((entry && entry.word) || '').trim();
        const lk = wText.toLowerCase();
        if (!lk) return false;
        if (!Array.isArray(appState.readingVocab)) appState.readingVocab = [];
        if (!appState.readingVocabDeleted || typeof appState.readingVocabDeleted !== 'object') appState.readingVocabDeleted = {};
        if (isInReadingVocab(wText)) return false;
        const now = Date.now();
        delete appState.readingVocabDeleted[lk];
        appState.readingVocab.unshift({
          id: makeReadingVocabId(wText),
          word: wText,
          ipa: String(entry.ipa || '').trim(),
          pos: String(entry.pos || '').trim(),
          meaning: String(entry.meaning || '').trim(),
          source: String(entry.source || '微短文阅读').trim(),
          contextExplain: String(entry.contextExplain || '').trim(),
          collocation: String(entry.collocation || '').trim(),
          example_en: String(entry.example_en || '').trim(),
          example_zh: String(entry.example_zh || '').trim(),
          known: false,
          addedAt: now,
          updatedAt: now
        });
        touchReadingVocab();
        return true;
      }

      function removeReadingVocabWord(wordStr) {
        const lk = String(wordStr || '').toLowerCase().trim();
        if (!lk || !Array.isArray(appState.readingVocab)) return false;
        const idx = appState.readingVocab.findIndex(x => String(x.word || '').toLowerCase() === lk);
        if (idx < 0) return false;
        appState.readingVocab.splice(idx, 1);
        if (!appState.readingVocabDeleted || typeof appState.readingVocabDeleted !== 'object') appState.readingVocabDeleted = {};
        appState.readingVocabDeleted[lk] = Date.now();
        touchReadingVocab();
        return true;
      }

      function toggleReadingVocabWord(entry) {
        const wText = String((entry && entry.word) || '').trim();
        if (isInReadingVocab(wText)) {
          removeReadingVocabWord(wText);
          return false;
        }
        return addReadingVocabWord(entry);
      }

      function toggleReadingVocabKnown(wordStr, forceVal) {
        const lk = String(wordStr || '').toLowerCase().trim();
        const it = (appState.readingVocab || []).find(x => String(x.word || '').toLowerCase() === lk);
        if (!it) return false;
        it.known = typeof forceVal === 'boolean' ? forceVal : !it.known;
        it.updatedAt = Date.now();
        touchReadingVocab();
        return it.known;
      }

      // Legacy aliases: reading-collected words now go to the independent Reading Vocab Book.
      function isInCustomNotebook(wordStr) {
        return isInReadingVocab(wordStr);
      }

      function toggleCustomNotebookWord(entry) {
        return toggleReadingVocabWord(Object.assign({ source: '微短文阅读' }, entry || {}));
      }

      function legacyToggleCustomNotebookWordUnused(entry) {
        const wText = String((entry && entry.word) || '').trim();
        const lk = wText.toLowerCase();
        if (!lk) return false;
        if (!Array.isArray(appState.customNotebook)) appState.customNotebook = [];
        const idx = appState.customNotebook.findIndex(x => String(x.word || '').toLowerCase() === lk);
        let added = false;
        if (idx >= 0) {
          appState.customNotebook.splice(idx, 1);
        } else {
          appState.customNotebook.unshift({
            word: wText,
            ipa: String(entry.ipa || '').trim(),
            pos: String(entry.pos || '').trim(),
            meaning: String(entry.meaning || '').trim(),
            collocation: String(entry.collocation || '').trim(),
            example_en: String(entry.example_en || '').trim(),
            example_zh: String(entry.example_zh || '').trim(),
            addedAt: Date.now()
          });
          if (appState.customNotebook.length > 300) {
            appState.customNotebook = appState.customNotebook.slice(0, 300);
          }
          added = true;
          // Option A: enroll into App unlearned deck or demote mastered main-deck word to forgotten
          const deckHit = wordByLower.get(lk);
          if (deckHit) {
            if (getWordStatus(deckHit) === 'mastered') {
              setWordStatus(deckHit, 'forgotten');
            }
          } else {
            if (!Array.isArray(appState.customVocab)) appState.customVocab = [];
            const cvId = makeCustomVocabId(wText);
            if (!appState.customVocab.some(x => String(x.word || '').toLowerCase() === lk)) {
              appState.customVocab.unshift({
                id: cvId,
                word: wText,
                ipa: String(entry.ipa || '').trim(),
                pos: String(entry.pos || '').trim(),
                meaning: String(entry.meaning || '').trim(),
                source: '语境阅读自建',
                collocation: String(entry.collocation || '').trim(),
                example_en: String(entry.example_en || '').trim(),
                example_zh: String(entry.example_zh || '').trim(),
                addedAt: Date.now()
              });
              hydrateCustomVocabIntoDeck(appState);
              if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
              appState.statusMeta[cvId] = Date.now();
            }
          }
        }
        markDirtyAndSync();
        updateKPIs();
        updateScopeCounts();
        renderNotebookDrawer();
        if (typeof refreshSwFlashUi === 'function') refreshSwFlashUi();
        return added;
      }

      function updateScopeCounts() {
        const nbCnt = Array.isArray(appState.notebookIds) ? appState.notebookIds.length : 0;
        const customCnt = Array.isArray(appState.customNotebook) ? appState.customNotebook.length : 0;
        const learnedCnt = VOCAB_DATA.filter(w => getWordStatus(w) !== 'new').length;
        const masteredCnt = VOCAB_DATA.filter(w => getWordStatus(w) === 'mastered').length;
        const nbScopeEl = document.getElementById('notebookScopeCount');
        if (nbScopeEl) nbScopeEl.textContent = nbCnt;
        const nbDrawerEl = document.getElementById('notebookCount');
        if (nbDrawerEl) nbDrawerEl.textContent = nbCnt + customCnt;
        const lrEl = document.getElementById('learnedGroupScopeCount');
        if (lrEl) lrEl.textContent = learnedCnt;
        const aiMastEl = document.getElementById('aiMasteredPoolCount');
        if (aiMastEl) aiMastEl.textContent = masteredCnt;
      }

      function resetWordStat(w) {
        if (appState.wordStats) delete appState.wordStats[w.id];
      }

      function setWordStatus(w, nextStatus, opts = {}) {
        if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
        appState.statusMeta[w.id] = Date.now();
        if (nextStatus === w.defaultStatus) {
          delete appState.statuses[w.id];
        } else {
          appState.statuses[w.id] = nextStatus;
        }
        if (opts.resetStat) resetWordStat(w);
        markDirtyAndSync();
        updateKPIs();
        updateScopeCounts();
        if (typeof renderTodayReviewSubBadge === 'function') renderTodayReviewSubBadge();
      }

      // Runtime training session variables
      let activeTab = 'vocab';
      let currentCard = null;
      let currentQType = 'en2zh';
      let currentSyn4 = null;
      let synDictMap = null;
      fetch('./data/synonym-dict.json').then(r => (r.ok ? r.json() : null)).then(d => {
        if (d && typeof d === 'object') synDictMap = d;
      }).catch(() => {});
      let currentInflection = null;
      let lastTodayRollback = null;
      let todayAutoNextTimer = null;
      const todayResetIds = new Set();
      const recentTodayIds = [];
      let currentIsRetry = false;
      let cardStep = 0;
      let hintLevel = 0;
      let cardSubmitted = false;
      let lastCardSubmittedAt = 0;
      let retryQueue = []; // { id, dueAt }
      let recentIds = [];
      let speechTimer = null;
      let retypeAdvanceTimer = null;
      let lastAttemptRollback = null;
      let lastMissedEn2Zh = null;

      let currentGrammarTask = null;
      let currentBoundWords = [];

      // Elements
      const toastEl = document.getElementById('toast');
      let toastTimer = null;
      function showToast(msg, opts = {}) {
        clearTimeout(toastTimer);
        toastEl.classList.remove('has-action');
        if (opts && opts.actionLabel && typeof opts.onAction === 'function') {
          toastEl.innerHTML = '<span>' + esc(msg) + '</span><button type="button" class="toast-action-btn" id="toastActionBtn">' + esc(opts.actionLabel) + '</button>';
          toastEl.classList.add('has-action', 'show');
          const actBtn = document.getElementById('toastActionBtn');
          if (actBtn) {
            actBtn.addEventListener('click', () => {
              clearTimeout(toastTimer);
              toastEl.classList.remove('show', 'has-action');
              opts.onAction();
            });
          }
          toastTimer = setTimeout(() => {
            toastEl.classList.remove('show', 'has-action');
          }, opts.duration || 5000);
          return;
        }
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), opts.duration || 2200);
      }

      function esc(str = '') {
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      const POS_PREFIX_CHECK_RX = /^(?:(?:v|n|adj|adv|prep|conj|pron|vt|vi|phr)\.(?:\s*phr\.)?(?:\s*\/\s*(?:v|n|adj|adv|prep|conj|pron|vt|vi|phr)\.(?:\s*phr\.)?)*|句型)\s*/i;
      const USAGE_CUE_RX = /\+\s*(?:to do|doing|do|sb|sth|n\.|that|for|whether)|不接|to 为介词|不及物|常搭|be desperate|be suitable|under pressure|make an effort|It is |approach to|distract sb|accuse sb|depend on|engage in|benefit from|suffer from|react to|insist on|lead to|switch to|apply to|appeal to|compete to|intention of|risk of|tendency to|permission to/;

      function formatPosMeaning(pos, meaning) {
        const m = String(meaning || '').trim();
        const p = String(pos || '').trim();
        if (!m) return p;
        if (POS_PREFIX_CHECK_RX.test(m)) return m;
        return p ? (p + ' ' + m) : m;
      }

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
            return lead + '<span class="m-pos">' + posTok + '</span>' + sp;
          }
        );
        out = out.replace(/（([^（）]+)）/g, (full, inner) => {
          if (full.includes('<span')) return full;
          return USAGE_CUE_RX.test(inner) ? '<span class="m-usage">' + full + '</span>' : full;
        });
        return out;
      }

      const ZH2EN_CUE_STOPWORDS = new Set([
        'do', 'doing', 'done', 'to', 'be', 'sb', 'sth', 'of', 'on', 'in', 'for', 'at', 'up',
        'it', 'is', 'no', 'its', 'can', 'not', 'the', 'and', 'or', 'that', 'should', 'from',
        'into', 'with', 'about', 'as', 'by', 'whether', 'wh', 'phrase', 'phrases'
      ]);
      const ZH2EN_SPOILER_CLAUSE_RX = /(?:美式|英式|复数|三态|过去式|过去分词|亦作|反义|名词不可数|名词\s*[a-z]|区别\s*[a-z]|-sation|-zation|shrank|shrunk)/i;

      function buildForbiddenTokensForWord(w) {
        const rawParts = [w.word, w.speechText, ...(Array.isArray(w.accepted) ? w.accepted : [])];
        const baseTokens = new Set();
        for (const p of rawParts) {
          const words = String(p || '').toLowerCase().replace(/[’']/g, "'").match(/[a-z]{3,}/g) || [];
          for (const tok of words) {
            if (!ZH2EN_CUE_STOPWORDS.has(tok)) baseTokens.add(tok);
          }
        }
        const exactSet = new Set();
        const stemSet = new Set();
        const addExact = (t) => {
          const s = String(t || '').toLowerCase().trim();
          if (s && s.length >= 3 && !ZH2EN_CUE_STOPWORDS.has(s)) exactSet.add(s);
        };
        for (const tok of baseTokens) {
          addExact(tok);
          if (tok.length >= 4) stemSet.add(tok);
          if (typeof IRREGULAR_FORMS === 'object' && IRREGULAR_FORMS) {
            if (Array.isArray(IRREGULAR_FORMS[tok])) {
              for (const f of IRREGULAR_FORMS[tok]) addExact(f);
            }
            for (const [k, arr] of Object.entries(IRREGULAR_FORMS)) {
              if (Array.isArray(arr) && arr.includes(tok)) {
                addExact(k);
                for (const f of arr) addExact(f);
              }
            }
          }
          addExact(tok + 's');
          addExact(tok + 'es');
          addExact(tok + 'ed');
          addExact(tok + 'd');
          addExact(tok + 'ing');
          if (tok.endsWith('e')) {
            addExact(tok.slice(0, -1) + 'ing');
            addExact(tok.slice(0, -1) + 'ed');
          }
          if (tok.endsWith('y')) {
            addExact(tok.slice(0, -1) + 'ies');
            addExact(tok.slice(0, -1) + 'ied');
          }
          if (tok.endsWith('us')) addExact(tok.slice(0, -2) + 'i');
          if (tok.endsWith('our')) addExact(tok.slice(0, -3) + 'or');
          else if (tok.endsWith('or')) addExact(tok.slice(0, -2) + 'our');
          if (tok.endsWith('re')) addExact(tok.slice(0, -2) + 'er');
          else if (tok.endsWith('er')) addExact(tok.slice(0, -2) + 're');
          if (tok.includes('ise')) addExact(tok.replace(/ise/g, 'ize'));
          if (tok.includes('ize')) addExact(tok.replace(/ize/g, 'ise'));
          if (tok.includes('sation')) addExact(tok.replace(/sation/g, 'zation'));
          if (tok.includes('zation')) addExact(tok.replace(/zation/g, 'sation'));
          if (tok === 'practise') addExact('practice');
          if (tok === 'practice') addExact('practise');
          if (tok === 'advise') addExact('advice');
          if (tok === 'advice') addExact('advise');
          if (tok === 'artifact') addExact('artefact');
          if (tok === 'artefact') addExact('artifact');
          if (tok === 'cancel') { addExact('cancelled'); addExact('canceled'); }
        }
        return { exactSet, stemSet };
      }

      function isLeakingEnglishToken(tokLower, forbidden) {
        if (!tokLower || tokLower.length < 3 || ZH2EN_CUE_STOPWORDS.has(tokLower)) return false;
        if (forbidden.exactSet.has(tokLower)) return true;
        for (const stem of forbidden.stemSet) {
          if (tokLower.startsWith(stem) || (tokLower.length >= 4 && stem.startsWith(tokLower))) return true;
          if (stem.length >= 5 && tokLower.length >= 5 && tokLower.slice(0, 4) === stem.slice(0, 4)) return true;
        }
        return false;
      }

      function maskMeaningForZh2En(meaning, w) {
        const raw = String(meaning || '');
        if (!raw || !w) return raw;
        const forbidden = buildForbiddenTokensForWord(w);
        const maskSegment = (inner) => {
          const semiParts = inner.split(/[；;]/);
          const keptParts = [];
          for (const sp of semiParts) {
            const subParts = sp.split(/[，,]/);
            const keptSubs = [];
            for (const sub of subParts) {
              const trimmed = sub.trim();
              if (!trimmed) continue;
              const wordsInSub = trimmed.toLowerCase().match(/[a-z]{3,}/g) || [];
              const hasLeak = wordsInSub.some(tok => isLeakingEnglishToken(tok, forbidden));
              if (ZH2EN_SPOILER_CLAUSE_RX.test(trimmed) && (hasLeak || /-sation|-zation|三态|复数|过去式|过去分词|亦作|反义|名词不可数|名词\s*[a-z]|区别\s*[a-z]/i.test(trimmed))) {
                continue;
              }
              let masked = trimmed.replace(/\b[A-Za-z]{3,}\b/g, (m) => {
                return isLeakingEnglishToken(m.toLowerCase(), forbidden) ? '___' : m;
              });
              masked = masked
                .replace(/___\s*的\s*(?:口语简称|简称)/g, '口语简称')
                .replace(/___\s*的\s*(?:过去式|过去分词|过去式\/过去分词)/g, '过去式/过去分词')
                .replace(/^(?:复数|美式拼写|美式|英式|英式亦作|英式拼作|反义)[：:\s]*___(?:\s*[\/／]\s*___)*$/i, '')
                .trim();
              if (masked) keptSubs.push(masked);
            }
            if (keptSubs.length) keptParts.push(keptSubs.join('，'));
          }
          return keptParts.join('；');
        };
        return raw
          .replace(/（([^（）]+)）/g, (_, inner) => {
            const cleaned = maskSegment(inner);
            return cleaned ? '（' + cleaned + '）' : '';
          })
          .replace(/\(([^()]+)\)/g, (_, inner) => {
            const cleaned = maskSegment(inner);
            return cleaned ? '(' + cleaned + ')' : '';
          })
          .replace(/\s{2,}/g, ' ')
          .trim();
      }

      function updateKPIs() {
        let s = 0, f = 0, n = 0, m = 0;
        for (const w of VOCAB_DATA) {
          const st = getWordStatus(w);
          if (st === 'starred') s++;
          else if (st === 'forgotten') f++;
          else if (st === 'new') n++;
          else m++;
        }
        document.getElementById('kpiStarred').textContent = s;
        document.getElementById('kpiForgotten').textContent = f;
        document.getElementById('kpiNew').textContent = n;
        document.getElementById('kpiMastered').textContent = m;
        const mobKpiBriefEl = document.getElementById('mobKpiBrief');
        if (mobKpiBriefEl) mobKpiBriefEl.textContent = m + '/' + VOCAB_DATA.length;
        const acc = appState.todayDone ? Math.round((appState.todayRight / appState.todayDone) * 100) : 0;
        document.getElementById('kpiToday').textContent = appState.todayDone + ' / ' + acc + '%';
        if (typeof renderSentDictBadge === 'function') renderSentDictBadge();
        if (typeof renderDailyPlanBar === 'function') renderDailyPlanBar();
        if (typeof renderDueSubBadge === 'function') renderDueSubBadge();
      }

      // Unified Studio Neural MP3 + Preload + 30-LRU + 3-State + 2.5s Timeout Fallback Audio Engine
      let audioPlayer = typeof Audio !== 'undefined' ? new Audio() : null;
      if (audioPlayer) {
        audioPlayer.preload = 'auto';
        try {
          audioPlayer.playsInline = true;
          audioPlayer.setAttribute('playsinline', '');
        } catch (e) {}
      }
      let speakSeq = 0;
      let activeSpeakingBtn = null;
      let activeSpeakingState = 'idle'; // 'idle' | 'loading' | 'playing'
      let cachedVoices = [];
      let audioLoadTimer = null;
      let autoPlayBlockedNotified = false;
      let autoSpeakVocab = (() => {
        try { return localStorage.getItem('ielts7_vocab_autospeak') !== '0'; } catch { return true; }
      })();
      let lastAutoSpokenRecogId = null;
      let bedtimeRevealed = false;
      let lastAutoSpokenBedtimeId = null;

      function toggleAutoSpeakVocab() {
        autoSpeakVocab = !autoSpeakVocab;
        try { localStorage.setItem('ielts7_vocab_autospeak', autoSpeakVocab ? '1' : '0'); } catch {}
        document.querySelectorAll('#btnToggleAutoSpeak, #btnRecogAutoSpeak, #btnBedtimeAutoSpeak').forEach(b => {
          b.textContent = autoSpeakVocab ? '🔊 自动读音：开' : '🔇 自动读音：关';
        });
        showToast(autoSpeakVocab ? '🔊 已开启背单词自动读音' : '🔇 已关闭背单词自动读音');
      }

      const MAX_AUDIO_CACHE = 30;
      const audioBlobCache = new Map(); // cacheKey -> blobUrl
      const audioInFlight = new Map(); // cacheKey -> Promise<string|null>
      let audioManifest = null;
      let audioManifestPromise = null;
      let warmAudioCtx = null;

      function warmAudioChannel() {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!warmAudioCtx) warmAudioCtx = new Ctx();
          if (warmAudioCtx.state === 'suspended') {
            warmAudioCtx.resume().catch(() => {});
          }
          const len = Math.max(1, Math.floor((warmAudioCtx.sampleRate || 44100) * 0.06));
          const buf = warmAudioCtx.createBuffer(1, len, warmAudioCtx.sampleRate || 44100);
          const src = warmAudioCtx.createBufferSource();
          src.buffer = buf;
          src.connect(warmAudioCtx.destination);
          src.start(0);
        } catch (e) {}
      }

      function ensureAudioManifest() {
        if (audioManifest) return Promise.resolve(audioManifest);
        if (audioManifestPromise) return audioManifestPromise;
        if (typeof fetch !== 'function' || (location.protocol !== 'http:' && location.protocol !== 'https:')) {
          return Promise.resolve(null);
        }
        audioManifestPromise = fetch('./audio/audio-manifest.json', { cache: 'no-cache' })
          .then(res => (res && res.ok ? res.json() : null))
          .then(json => {
            if (json && json.packs && json.uk) {
              audioManifest = json;
              return json;
            }
            return null;
          })
          .catch(() => null);
        return audioManifestPromise;
      }

      if (location.protocol === 'http:' || location.protocol === 'https:') {
        ensureAudioManifest();
      }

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
          .replace(/\*\*/g, '')
          .replace(/^\s*Q\d+\s*[:：.)\-]?\s*/i, '')
          .replace(/[\r\n]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }

      function splitLongSpeechChunks(text, maxLen = 150) {
        if (text.length <= maxLen) return [text];
        const sentences = text.match(/[^.!?;]+[.!?;]+(?:\s+|$)|[^.!?;]+$/g) || [text];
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

      function getCachedBlobUrl(cacheKey) {
        if (!audioBlobCache.has(cacheKey)) return null;
        const url = audioBlobCache.get(cacheKey);
        audioBlobCache.delete(cacheKey);
        audioBlobCache.set(cacheKey, url);
        return url;
      }

      function putCachedBlobUrl(cacheKey, blobUrl) {
        if (!blobUrl) return;
        if (audioBlobCache.has(cacheKey)) {
          const prev = audioBlobCache.get(cacheKey);
          audioBlobCache.delete(cacheKey);
          if (prev && prev !== blobUrl) {
            try { URL.revokeObjectURL(prev); } catch (e) {}
          }
        }
        audioBlobCache.set(cacheKey, blobUrl);
        while (audioBlobCache.size > MAX_AUDIO_CACHE) {
          const oldestKey = audioBlobCache.keys().next().value;
          const oldestUrl = audioBlobCache.get(oldestKey);
          audioBlobCache.delete(oldestKey);
          if (oldestUrl) {
            try { URL.revokeObjectURL(oldestUrl); } catch (e) {}
          }
        }
      }

      function resolveManifestEntry(normKey, preferredAccent) {
        if (!audioManifest || !normKey) return null;
        const order = preferredAccent === 'us' ? ['us', 'uk'] : ['uk', 'us'];
        for (const acc of order) {
          const ref = audioManifest[acc] && audioManifest[acc][normKey];
          if (Array.isArray(ref) && ref.length >= 3 && audioManifest.packs[ref[0]]) {
            return {
              accent: acc,
              packName: audioManifest.packs[ref[0]],
              offset: ref[1],
              length: ref[2]
            };
          }
        }
        return null;
      }

      async function fetchPackedAudioBlobUrl(normKey, preferredAccent) {
        if (!normKey || typeof fetch !== 'function') return null;
        if (!audioManifest) {
          await ensureAudioManifest();
        }
        const entry = resolveManifestEntry(normKey, preferredAccent);
        if (!entry) return null;

        const cacheKey = entry.accent + '|' + normKey;
        const cached = getCachedBlobUrl(cacheKey);
        if (cached) return cached;
        if (audioInFlight.has(cacheKey)) return audioInFlight.get(cacheKey);

        const task = (async () => {
          try {
            const endByte = entry.offset + entry.length - 1;
            const res = await fetch('./audio/' + entry.packName, {
              headers: { Range: 'bytes=' + entry.offset + '-' + endByte }
            });
            if (!res || (!res.ok && res.status !== 206)) return null;
            const rawBuf = await res.arrayBuffer();
            const slice = res.status === 206
              ? rawBuf.slice(0, entry.length)
              : rawBuf.slice(entry.offset, entry.offset + entry.length);
            if (!slice || slice.byteLength < 128) return null;
            const blobUrl = URL.createObjectURL(new Blob([slice], { type: 'audio/mpeg' }));
            putCachedBlobUrl(cacheKey, blobUrl);
            return blobUrl;
          } catch (e) {
            return null;
          } finally {
            audioInFlight.delete(cacheKey);
          }
        })();

        audioInFlight.set(cacheKey, task);
        return task;
      }

      function preloadEnglishAudio(text, preferredAccent) {
        if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
        const cleanText = cleanSpeechText(text);
        if (!cleanText) return;
        const acc = (preferredAccent === 'en-US' || preferredAccent === 'us')
          ? 'us'
          : ((preferredAccent === 'en-GB' || preferredAccent === 'uk')
              ? 'uk'
              : ((appState.accent || 'en-GB') === 'en-US' ? 'us' : 'uk'));
        fetchPackedAudioBlobUrl(cleanText.toLowerCase(), acc).catch(() => {});
      }

      function setAudioBtnState(btn, state, skipLabelSwap) {
        if (!btn) return;
        if (state === 'idle') {
          btn.classList.remove('loading', 'speaking');
          if (!skipLabelSwap && btn.dataset.origHtml !== undefined) {
            btn.innerHTML = btn.dataset.origHtml;
            delete btn.dataset.origHtml;
          }
          return;
        }
        btn.classList.remove('loading', 'speaking');
        if (skipLabelSwap) {
          if (state === 'loading') btn.classList.add('loading');
          else if (state === 'playing') btn.classList.add('speaking');
          return;
        }
        if (btn.dataset.origHtml === undefined) {
          btn.dataset.origHtml = btn.innerHTML;
        }
        const compact = btn.textContent.trim() === '🔊';
        if (state === 'loading') {
          btn.classList.add('loading');
          btn.textContent = compact ? '⏳' : '⏳ 加载';
        } else if (state === 'playing') {
          btn.classList.add('speaking');
          btn.textContent = compact ? '⏹' : '⏹ 停止';
        }
      }

      function pickBestSystemVoice(voices, langTarget) {
        if (!Array.isArray(voices) || !voices.length) return null;
        const targetLower = (langTarget || 'en-GB').replace(/_/g, '-').toLowerCase();
        const altLower = targetLower === 'en-gb' ? 'en-us' : 'en-gb';
        let best = null;
        let bestScore = -Infinity;
        for (const v of voices) {
          const lang = (v.lang || '').replace(/_/g, '-').toLowerCase();
          if (!(lang === 'en' || lang.startsWith('en-'))) continue;
          const name = v.name || '';
          let score = 0;
          if (lang === targetLower) score += 120;
          else if (lang === altLower) score += 80;
          else score += 30;
          if (/natural|neural|online|google/i.test(name)) score += 60;
          if (/enhanced|premium/i.test(name)) score += 50;
          if (/serena|daniel|arthur|martha|samantha|ava|allison|libby|sonia|ryan|jenny|aria/i.test(name)) score += 35;
          if (/compact/i.test(name)) score -= 15;
          if (/albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox/i.test(name)) score -= 60;
          if (score > bestScore) {
            bestScore = score;
            best = v;
          }
        }
        return best;
      }

      function stopEnglishAudio() {
        speakSeq++;
        clearTimeout(speechTimer);
        clearTimeout(audioLoadTimer);
        window._activeUtterance = null;
        if (audioPlayer) {
          try {
            audioPlayer.pause();
            audioPlayer.onplaying = null;
            audioPlayer.onended = null;
            audioPlayer.onerror = null;
          } catch (e) {}
        }
        if ('speechSynthesis' in window) {
          try {
            if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
              window.speechSynthesis.cancel();
            }
          } catch (e) {}
        }
        if (activeSpeakingBtn) {
          setAudioBtnState(activeSpeakingBtn, 'idle');
          activeSpeakingBtn = null;
        }
        activeSpeakingState = 'idle';
      }

      function playEnglishAudio(text, rateOrOpts = 1.0) {
        const opts = (typeof rateOrOpts === 'number')
          ? { rate: rateOrOpts }
          : (rateOrOpts || {});
        const btn = opts.btn || null;
        const skipLabelSwap = Boolean(opts.skipLabelSwap);

        if (btn && btn === activeSpeakingBtn) {
          if (activeSpeakingState === 'loading') return false;
          if (activeSpeakingState === 'playing') {
            stopEnglishAudio();
            return false;
          }
        }

        const cleanText = cleanSpeechText(text);
        if (!cleanText) return false;

        stopEnglishAudio();
        const seq = speakSeq;
        const repeat = opts.repeat || 1;
        const langTarget = (opts.accent === 'en-US' || opts.accent === 'en-GB') ? opts.accent : (appState.accent || 'en-GB');
        const accentCode = langTarget === 'en-US' ? 'us' : 'uk';
        const normKey = cleanText.toLowerCase();
        const audioRate = opts.rate ? opts.rate : 1.0;
        const ttsRate = opts.rate ? Math.max(0.55, Math.min(1.5, opts.rate)) : 0.92;
        const wordCount = cleanText.split(/\s+/).filter(Boolean).length;
        const canTryYoudao = Boolean(audioPlayer) && navigator.onLine !== false && wordCount <= 3 && cleanText.length <= 45;

        activeSpeakingBtn = btn;

        function setVisual(state) {
          if (seq !== speakSeq) return;
          activeSpeakingState = state;
          if (btn) setAudioBtnState(btn, state, skipLabelSwap);
        }

        function finishSpeaking() {
          if (seq !== speakSeq) return;
          clearTimeout(speechTimer);
          clearTimeout(audioLoadTimer);
          window._activeUtterance = null;
          if (activeSpeakingBtn) {
            setAudioBtnState(activeSpeakingBtn, 'idle');
            activeSpeakingBtn = null;
          }
          activeSpeakingState = 'idle';
        }

        function playTtsFallback(remaining) {
          if (seq !== speakSeq) return;
          if (!('speechSynthesis' in window)) {
            finishSpeaking();
            showToast('当前环境不支持语音朗读');
            return;
          }

          let wasBusy = false;
          try {
            wasBusy = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
            if (wasBusy) window.speechSynthesis.cancel();
            if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          } catch (e) {}

          const voices = getCachedVoices();
          const voice = pickBestSystemVoice(voices, langTarget);
          const chunks = splitLongSpeechChunks(cleanText, 150);

          function playChunk(chunkIdx) {
            if (seq !== speakSeq) return;
            const rawChunk = chunks[chunkIdx];
            if (!rawChunk) {
              if (remaining > 1) {
                speechTimer = setTimeout(() => playTtsFallback(remaining - 1), 580);
              } else {
                finishSpeaking();
              }
              return;
            }
            const spokenChunk = /\s/.test(rawChunk) ? rawChunk : rawChunk + '.';
            const u = new SpeechSynthesisUtterance(spokenChunk);
            window._activeUtterance = u;
            if (voice) {
              u.voice = voice;
              u.lang = voice.lang || langTarget;
            } else {
              u.lang = langTarget;
            }
            u.rate = ttsRate;
            setVisual('playing');
            u.onstart = () => {
              if (seq === speakSeq) setVisual('playing');
            };
            u.onend = () => {
              if (seq !== speakSeq) return;
              if (chunkIdx + 1 < chunks.length) {
                playChunk(chunkIdx + 1);
              } else if (remaining > 1) {
                speechTimer = setTimeout(() => playTtsFallback(remaining - 1), 580);
              } else {
                finishSpeaking();
              }
            };
            u.onerror = () => finishSpeaking();
            try {
              if (window.speechSynthesis.paused) window.speechSynthesis.resume();
              window.speechSynthesis.speak(u);
            } catch (e) {
              finishSpeaking();
            }
          }

          if (wasBusy) {
            speechTimer = setTimeout(() => playChunk(0), 60);
          } else {
            playChunk(0);
          }
        }

        function playAudioUrlOnce(audioSrc, remaining, onAbortFallback) {
          if (seq !== speakSeq || !audioPlayer) {
            onAbortFallback();
            return;
          }
          let started = false;
          let fallbackDone = false;
          const triggerFallback = () => {
            if (fallbackDone || seq !== speakSeq) return;
            fallbackDone = true;
            clearTimeout(audioLoadTimer);
            try {
              audioPlayer.pause();
              audioPlayer.onplaying = null;
              audioPlayer.onended = null;
              audioPlayer.onerror = null;
            } catch (e) {}
            onAbortFallback();
          };

          clearTimeout(audioLoadTimer);
          audioLoadTimer = setTimeout(() => {
            if (!started) triggerFallback();
          }, 2500);

          audioPlayer.onplaying = () => {
            started = true;
            clearTimeout(audioLoadTimer);
            if (seq !== speakSeq) return;
            try { audioPlayer.playbackRate = audioRate; } catch (e) {}
            setVisual('playing');
          };
          audioPlayer.onended = () => {
            clearTimeout(audioLoadTimer);
            if (seq !== speakSeq) return;
            if (remaining > 1) {
              speechTimer = setTimeout(() => playAudioUrlOnce(audioSrc, remaining - 1, onAbortFallback), 520);
            } else {
              finishSpeaking();
            }
          };
          audioPlayer.onerror = () => triggerFallback();

          try {
            warmAudioChannel();
            audioPlayer.pause();
            audioPlayer.preload = 'auto';
            audioPlayer.src = audioSrc;
            audioPlayer.defaultPlaybackRate = audioRate;
            audioPlayer.playbackRate = audioRate;
            const doPlay = () => {
              if (seq !== speakSeq || !audioPlayer) return;
              try { audioPlayer.currentTime = 0; } catch (e) {}
              try {
                const p = audioPlayer.play();
                if (p && typeof p.catch === 'function') {
                  p.catch(err => {
                    if (err && err.name === 'NotAllowedError' && opts.isAuto) {
                      finishSpeaking();
                      if (!autoPlayBlockedNotified) {
                        autoPlayBlockedNotified = true;
                        showToast('🔇 手机拦截了自动播音，请轻点一下「🔊 朗读」开启声音');
                      }
                    } else {
                      triggerFallback();
                    }
                  });
                }
              } catch (e) {
                triggerFallback();
              }
            };
            const startAfterLoad = () => {
              if (seq !== speakSeq) return;
              if (opts.isAuto) {
                speechTimer = setTimeout(doPlay, 110);
              } else {
                doPlay();
              }
            };
            if (audioPlayer.readyState >= 2) {
              startAfterLoad();
            } else {
              let fired = false;
              const onReady = () => {
                if (fired) return;
                fired = true;
                audioPlayer.removeEventListener('loadeddata', onReady);
                audioPlayer.removeEventListener('canplay', onReady);
                startAfterLoad();
              };
              audioPlayer.addEventListener('loadeddata', onReady);
              audioPlayer.addEventListener('canplay', onReady);
              audioPlayer.load();
            }
          } catch (e) {
            triggerFallback();
          }
        }

        // Synchronous path: cached Studio Neural MP3 Blob -> zero-delay playback inside tap gesture
        const manifestHit = resolveManifestEntry(normKey, accentCode);
        const cachedUrl = manifestHit ? getCachedBlobUrl(manifestHit.accent + '|' + normKey) : null;
        if (cachedUrl && audioPlayer) {
          setVisual('playing');
          playAudioUrlOnce(cachedUrl, repeat, () => playTtsFallback(repeat));
          return true;
        }

        // Show loading state immediately to block double-taps
        setVisual('loading');

        if ((location.protocol === 'http:' || location.protocol === 'https:') && audioPlayer && (!audioManifest || manifestHit)) {
          let settled = false;
          const guardTimer = setTimeout(() => {
            if (settled || seq !== speakSeq) return;
            settled = true;
            if (canTryYoudao) {
              const accentType = accentCode === 'us' ? '2' : '1';
              playAudioUrlOnce(
                'https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(cleanText) + '&type=' + accentType,
                repeat,
                () => playTtsFallback(repeat)
              );
            } else {
              playTtsFallback(repeat);
            }
          }, 2500);

          fetchPackedAudioBlobUrl(normKey, accentCode).then(blobUrl => {
            if (settled || seq !== speakSeq) return;
            settled = true;
            clearTimeout(guardTimer);
            if (blobUrl) {
              playAudioUrlOnce(blobUrl, repeat, () => playTtsFallback(repeat));
            } else if (canTryYoudao) {
              const accentType = accentCode === 'us' ? '2' : '1';
              playAudioUrlOnce(
                'https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(cleanText) + '&type=' + accentType,
                repeat,
                () => playTtsFallback(repeat)
              );
            } else {
              playTtsFallback(repeat);
            }
          });
          return true;
        }

        if (canTryYoudao) {
          const accentType = accentCode === 'us' ? '2' : '1';
          playAudioUrlOnce(
            'https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(cleanText) + '&type=' + accentType,
            repeat,
            () => playTtsFallback(repeat)
          );
          return true;
        }

        playTtsFallback(repeat);
        return true;
      }

      const speak = playEnglishAudio;

      document.addEventListener('click', e => {
        const btn = e.target.closest('[data-speak], [data-exp-speak], [data-p3speak], #btnSpSampleSpeak, #btnSpSampleSlow');
        if (!btn) return;
        e.stopPropagation();
        let rawText = btn.getAttribute('data-speak') || btn.getAttribute('data-exp-speak') || btn.getAttribute('data-p3speak') || '';
        if (!rawText && (btn.id === 'btnSpSampleSpeak' || btn.id === 'btnSpSampleSlow') && currentSpeakingCard) {
          rawText = currentSpeakingCard.sampleEn || '';
        }
        const rateAttr = parseFloat(btn.getAttribute('data-speak-rate'));
        const repeatAttr = parseInt(btn.getAttribute('data-speak-repeat'), 10);
        playEnglishAudio(rawText, {
          btn,
          rate: Number.isFinite(rateAttr) ? rateAttr : undefined,
          repeat: Number.isFinite(repeatAttr) && repeatAttr > 0 ? repeatAttr : 1
        });
      });

      // LCS Character-Level Diff for Spelling Verification
      function computeCharDiff(userRaw, targetRaw) {
        const a = userRaw;
        const b = targetRaw;
        const m = a.length;
        const n = b.length;
        const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
        for (let i = m - 1; i >= 0; i--) {
          for (let j = n - 1; j >= 0; j--) {
            if (a[i].toLowerCase() === b[j].toLowerCase()) {
              dp[i][j] = 1 + dp[i + 1][j + 1];
            } else {
              dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
            }
          }
        }
        const ops = [];
        let i = 0, j = 0;
        while (i < m && j < n) {
          if (a[i].toLowerCase() === b[j].toLowerCase()) {
            ops.push({ type: 'ok', ch: b[j] });
            i++; j++;
          } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            ops.push({ type: 'del', ch: a[i] });
            i++;
          } else {
            ops.push({ type: 'ins', ch: b[j] });
            j++;
          }
        }
        while (i < m) ops.push({ type: 'del', ch: a[i++] });
        while (j < n) ops.push({ type: 'ins', ch: b[j++] });
        return ops;
      }

      function normalizeSpellStr(raw) {
        return String(raw || '')
          .trim()
          .replace(/[’‘ʼ´\x60]/g, "'")
          .replace(/[–—−]/g, '-')
          .replace(/[“”]/g, '"')
          .replace(/\s+/g, ' ');
      }

      function renderCharDiffHtml(userRaw, acceptedList, displayTarget) {
        let cleanUser = normalizeSpellStr(userRaw);
        const rawList = Array.isArray(acceptedList) && acceptedList.length ? acceptedList : [displayTarget];
        const normTargets = [];
        for (const cand of rawList) {
          const nc = normalizeSpellStr(cand);
          if (!nc) continue;
          if (!normTargets.includes(nc)) normTargets.push(nc);
          if (nc.includes('-')) {
            const spaced = nc.replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
            if (spaced && !normTargets.includes(spaced)) normTargets.push(spaced);
          }
        }
        if (!normTargets.length && displayTarget) normTargets.push(normalizeSpellStr(displayTarget));
        const hasPlaceholderTailTarget = /\b(doing|to)\b/i.test(displayTarget) ||
          normTargets.some(cand => /\b(doing|to)\b/i.test(cand));
        if (hasPlaceholderTailTarget) {
          const stripped = cleanUser.replace(/(?:\s+(?:sth\.?|something|sb\.?|someone|somebody))+$/i, '').trim();
          if (stripped) cleanUser = stripped;
        }
        let bestTarget = normalizeSpellStr(displayTarget) || normTargets[0] || '';
        let bestOps = null;
        let bestErr = Infinity;
        for (const cand of normTargets) {
          const ops = computeCharDiff(cleanUser, cand);
          const errCount = ops.filter(o => o.type !== 'ok').length;
          if (errCount < bestErr) {
            bestErr = errCount;
            bestOps = ops;
            bestTarget = cand;
          }
        }
        if (!bestOps) bestOps = computeCharDiff(cleanUser, bestTarget);
        const isExact = bestErr === 0;
        const html = bestOps.map(op => {
          const ch = op.ch === ' ' ? '&nbsp;' : esc(op.ch);
          if (op.type === 'ok') return '<span class="diff-ok">' + ch + '</span>';
          if (op.type === 'del') return '<span class="diff-del" title="多写字母">' + ch + '</span>';
          return '<span class="diff-ins" title="漏写/应为">' + ch + '</span>';
        }).join('');
        return { isExact, html, bestTarget };
      }

      // Smart Error Diagnosis & Contrastive Explanation Engine
      function levenshtein(a, b) {
        const s = String(a || '').toLowerCase();
        const t = String(b || '').toLowerCase();
        const m = s.length;
        const n = t.length;
        if (!m) return n;
        if (!n) return m;
        const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
        for (let i = 0; i <= m; i++) dp[i][0] = i;
        for (let j = 0; j <= n; j++) dp[0][j] = j;
        for (let i = 1; i <= m; i++) {
          for (let j = 1; j <= n; j++) {
            const cost = s[i - 1] === t[j - 1] ? 0 : 1;
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
          }
        }
        return dp[m][n];
      }

      function stripZhTokens(meaning) {
        return String(meaning || '')
          .replace(/\b(n|v|vt|vi|adj|adv|prep|conj|pron|num|art|phr|phrase|pt|pp)\.\s*/gi, '')
          .replace(/[（(][^）)]*[）)]/g, ' ')
          .replace(/[【\[][^】\]]*[】\]]/g, ' ')
          .split(/[，,、；;／/\s]+/)
          .map(t => t.trim().replace(/^使|的$|地$/g, ''))
          .filter(t => t.length >= 2);
      }

      function hasChineseSemanticOverlap(meaningA, meaningB) {
        const toksA = stripZhTokens(meaningA);
        const toksB = stripZhTokens(meaningB);
        if (!toksA.length || !toksB.length) return false;
        for (const a of toksA) {
          for (const b of toksB) {
            if (a === b || a.includes(b) || b.includes(a)) return true;
          }
        }
        for (const group of ZH_SYNONYM_GROUPS) {
          const hitA = toksA.some(tok => group.some(g => tok.includes(g) || g.includes(tok)));
          if (!hitA) continue;
          const hitB = toksB.some(tok => group.some(g => tok.includes(g) || g.includes(tok)));
          if (hitB) return true;
        }
        return false;
      }

      const MORPH_SUFFIXES = new Set([
        '', 's', 'es', 'ed', 'd', 'ing', 'er', 'or', 'al', 'ally', 'ly', 'ity', 'ty',
        'ness', 'ment', 'tion', 'sion', 'ation', 'ive', 'ous', 'ant', 'ent', 'ance',
        'ence', 'ize', 'ise', 'fy', 'ify', 'ic', 'ical', 'able', 'ible', 'e', 'y', 'ate'
      ]);

      function isMorphologicalFamily(a, b) {
        const s1 = String(a || '').toLowerCase().trim();
        const s2 = String(b || '').toLowerCase().trim();
        if (!/^[a-z]{4,}$/.test(s1) || !/^[a-z]{4,}$/.test(s2) || s1 === s2) return false;
        let p = 0;
        const minLen = Math.min(s1.length, s2.length);
        while (p < minLen && s1[p] === s2[p]) p++;
        if (p < 4 || p / minLen < 0.55) return false;
        const tail1 = s1.slice(p);
        const tail2 = s2.slice(p);
        return MORPH_SUFFIXES.has(tail1) && MORPH_SUFFIXES.has(tail2);
      }

      function lookupKnownWordMeta(lowerWord) {
        const lk = String(lowerWord || '').toLowerCase().trim();
        if (!lk) return null;
        const entry = wordByLower.get(lk);
        if (entry) {
          return {
            word: entry.word,
            ipa: entry.ipa || '',
            pos: entry.pos || '',
            meaning: entry.meaning || '',
            collocation: entry.collocation || '',
            collocationTrans: entry.collocationTrans || '',
            mnemonic: entry.mnemonic || '',
            speechText: entry.speechText || entry.word,
            isInDeck: true,
            entry
          };
        }
        const ext = EXTERNAL_SYNONYM_HINTS[lk];
        if (ext) {
          return {
            word: lk,
            ipa: '',
            pos: ext.pos || '',
            meaning: ext.meaning || '',
            collocation: ext.collocation || '',
            collocationTrans: '',
            mnemonic: '',
            speechText: lk,
            isInDeck: false,
            ext
          };
        }
        return null;
      }

      function highlightDiffWordHtml(wordStr, otherStr) {
        const ops = computeCharDiff(otherStr, wordStr);
        return ops.map(op => {
          if (op.type === 'del') return '';
          if (op.type === 'ok') return esc(op.ch);
          return '<span class="diff-letter-hl">' + esc(op.ch) + '</span>';
        }).join('');
      }

      function analyzeTypoPattern(userStr, targetStr, targetObj) {
        const u = normalizeSpellStr(userStr).toLowerCase();
        const t = normalizeSpellStr(targetStr).toLowerCase();
        const findings = [];
        if (u.length === t.length) {
          for (let i = 0; i < u.length - 1; i++) {
            if (u[i] !== t[i] && u[i] === t[i + 1] && u[i + 1] === t[i]) {
              findings.push('相邻字母顺序写反（把「' + t[i] + t[i + 1] + '」写成了「' + u[i] + u[i + 1] + '」）');
              break;
            }
          }
        }
        const ops = computeCharDiff(u, t);
        const ins = ops.filter(o => o.type === 'ins').map(o => o.ch);
        const dels = ops.filter(o => o.type === 'del').map(o => o.ch);
        const vowels = new Set(['a', 'e', 'i', 'o', 'u']);
        if (ins.length === 1 && dels.length === 1 && vowels.has(ins[0].toLowerCase()) && vowels.has(dels[0].toLowerCase())) {
          findings.push('元音字母混淆：把「' + ins[0] + '」误写成了「' + dels[0] + '」');
        }
        for (let i = 0; i < t.length - 1; i++) {
          if (t[i] === t[i + 1] && /[a-z]/i.test(t[i]) && ins.includes(t[i]) && !u.includes(t[i] + t[i])) {
            findings.push('漏写了双写字母「' + t[i] + t[i] + '」（只写了单个 ' + t[i] + '）');
            break;
          }
        }
        for (let i = 0; i < u.length - 1; i++) {
          if (u[i] === u[i + 1] && /[a-z]/i.test(u[i]) && dels.includes(u[i]) && !t.includes(u[i] + u[i])) {
            findings.push('多写了双写字母「' + u[i] + u[i] + '」（标准拼写只有一个 ' + u[i] + '）');
            break;
          }
        }
        if (!findings.length) {
          const parts = [];
          if (ins.length) parts.push('漏写/应为「' + ins.join('') + '」');
          if (dels.length) parts.push('多写了「' + dels.join('') + '」');
          if (parts.length) findings.push('拼写细节偏差：' + parts.join('，'));
        }
        if (targetObj && targetObj.ipa) {
          findings.push('按音节拆读记忆：' + targetObj.word + ' ' + targetObj.ipa);
        }
        return findings;
      }

      function getConciseTypoReason(userStr, targetStr) {
        const u = normalizeSpellStr(userStr).toLowerCase();
        const t = normalizeSpellStr(targetStr).toLowerCase();
        if (!u || !t || u === t) return '';
        if (u.length === t.length) {
          for (let i = 0; i < u.length - 1; i++) {
            if (u[i] !== t[i] && u[i] === t[i + 1] && u[i + 1] === t[i]) {
              return '把「' + t[i] + t[i + 1] + '」写反成了「' + u[i] + u[i + 1] + '」';
            }
          }
        }
        const ops = computeCharDiff(u, t);
        const ins = ops.filter(o => o.type === 'ins').map(o => o.ch);
        const dels = ops.filter(o => o.type === 'del').map(o => o.ch);
        if (ins.length === 1 && dels.length === 1) {
          return '把「' + ins[0] + '」误写成了「' + dels[0] + '」';
        }
        for (let i = 0; i < t.length - 1; i++) {
          if (t[i] === t[i + 1] && /[a-z]/i.test(t[i]) && ins.includes(t[i]) && !u.includes(t[i] + t[i])) {
            return '漏写了双写「' + t[i] + t[i] + '」';
          }
        }
        for (let i = 0; i < u.length - 1; i++) {
          if (u[i] === u[i + 1] && /[a-z]/i.test(u[i]) && dels.includes(u[i]) && !t.includes(u[i] + u[i])) {
            return '多写了双写「' + u[i] + u[i] + '」';
          }
        }
        const parts = [];
        if (ins.length) parts.push('漏写「' + ins.join('') + '」');
        if (dels.length) parts.push('多写「' + dels.join('') + '」');
        return parts.join('，');
      }

      function relatedMentionsSynonym(targetObj, userLower) {
        const relText = String((targetObj && targetObj.related) || '');
        if (!relText || !userLower) return false;
        const rels = (targetObj && targetObj.relations) || {};
        if ((rels.confusables && rels.confusables.includes(userLower)) ||
            (rels.antonyms && rels.antonyms.includes(userLower)) ||
            (rels.family && rels.family.includes(userLower))) {
          return false;
        }
        const META_CHARS = '.*+?^$' + '{}' + '()|[]\\\\';
        const escWord = Array.from(userLower).map(ch => (META_CHARS.includes(ch) ? '\\\\' + ch : ch)).join('');
        const re = new RegExp('(?:^|[^a-z])' + escWord + '(?:$|[^a-z])', 'i');
        for (const cl of relText.split(/[；;｜|]/)) {
          const c = cl.trim();
          if (!c) continue;
          if (/^(反义|形近|区分|对比|同根|派生|过去式|常见变体|名词|动词|形容词|副词|主题|地球分层)[：:]/.test(c)) continue;
          if (re.test(c)) return true;
        }
        return false;
      }

      function diagnoseSpellingAttempt(userRaw, targetObj, qType) {
        let cleanUser = normalizeSpellStr(userRaw);
        const hasPlaceholderTailTarget = /\b(doing|to)\b/i.test(targetObj.word) ||
          (targetObj.accepted || []).some(cand => /\b(doing|to)\b/i.test(cand));
        if (hasPlaceholderTailTarget) {
          const stripped = cleanUser.replace(/(?:\s+(?:sth\.?|something|sb\.?|someone|somebody))+$/i, '').trim();
          if (stripped) cleanUser = stripped;
        }
        const diffRes = renderCharDiffHtml(userRaw, targetObj.accepted, targetObj.word);
        if (diffRes.isExact) {
          return { kind: 'exact', diffRes, cleanUser: cleanUser.toLowerCase(), showCharDiff: true, softMiss: false };
        }

        const userLower = cleanUser.toLowerCase();
        const targetLower = normalizeSpellStr(targetObj.word).toLowerCase();
        const pairKey = [userLower, targetLower].sort().join('|');
        const curated = PAIR_EXPLANATIONS[pairKey] || null;
        const typedMeta = lookupKnownWordMeta(userLower);
        const rels = targetObj.relations || {};
        const ext = EXTERNAL_SYNONYM_HINTS[userLower] || null;
        const typedRels = typedMeta && typedMeta.entry && typedMeta.entry.relations ? typedMeta.entry.relations : {};

        let kind = '';
        if (curated && ['synonym', 'pos_family', 'confusable', 'antonym'].includes(curated.type)) {
          kind = curated.type;
        } else if (
          (rels.family && rels.family.includes(userLower)) ||
          (typedRels.family && typedRels.family.includes(targetLower)) ||
          (ext && ext.familyOf && ext.familyOf.includes(targetLower)) ||
          (typedMeta && isMorphologicalFamily(userLower, targetLower))
        ) {
          kind = 'pos_family';
        } else if (
          (rels.synonyms && rels.synonyms.includes(userLower)) ||
          (typedRels.synonyms && typedRels.synonyms.includes(targetLower)) ||
          (ext && ext.synonyms && ext.synonyms.some(s => s === targetLower || (targetObj.accepted || []).some(a => a.toLowerCase() === s))) ||
          relatedMentionsSynonym(targetObj, userLower)
        ) {
          kind = 'synonym';
        } else if (
          (rels.confusables && rels.confusables.includes(userLower)) ||
          (typedRels.confusables && typedRels.confusables.includes(targetLower)) ||
          (ext && ext.confusables && ext.confusables.includes(targetLower))
        ) {
          kind = 'confusable';
        } else if (
          (rels.antonyms && rels.antonyms.includes(userLower)) ||
          (typedRels.antonyms && typedRels.antonyms.includes(targetLower)) ||
          (ext && ext.antonyms && ext.antonyms.includes(targetLower))
        ) {
          kind = 'antonym';
        } else if (typedMeta && hasChineseSemanticOverlap(typedMeta.meaning, targetObj.meaning)) {
          kind = 'synonym';
        } else if (typedMeta && levenshtein(userLower, targetLower) <= 2) {
          kind = 'confusable';
        } else if (typedMeta) {
          kind = 'wrong_vocab_word';
        } else {
          const ops = computeCharDiff(userLower, diffRes.bestTarget.toLowerCase());
          const okCount = ops.filter(o => o.type === 'ok').length;
          const maxLen = Math.max(userLower.length, diffRes.bestTarget.length, 1);
          const sim = okCount / maxLen;
          const dist = levenshtein(userLower, diffRes.bestTarget.toLowerCase());
          kind = (sim >= 0.45 || dist <= 3) ? 'typo' : 'far_miss';
        }

        return {
          kind,
          diffRes,
          cleanUser: userLower,
          rawUser: cleanUser,
          typedMeta,
          curated,
          showCharDiff: kind === 'typo',
          softMiss: kind === 'synonym' && qType === 'zh2en'
        };
      }

      function buildExplainAiPrompt(diag, targetObj, qType) {
        const qName = qType === 'listen' ? '听音拼词' : (qType === 'en2zh' ? '看英写中' : '看中写英');
        const userTxt = diag.rawUser || diag.cleanUser || '';
        return [
          '我在做雅思词汇「' + qName + '」训练时写错了，请用简明清晰的中文帮我做深度辨析讲解：',
          '',
          '- **题目目标词**：' + targetObj.word + ' ' + (targetObj.ipa || '') + ' — ' + formatPosMeaning(targetObj.pos, targetObj.meaning),
          '- **我的作答**：' + userTxt + (diag.typedMeta ? '（' + formatPosMeaning(diag.typedMeta.pos, diag.typedMeta.meaning) + '）' : ''),
          '- **系统初判类型**：' + diag.kind,
          '',
          '请给我：① 为什么我会犯这个错误（近义混淆/形近/词性/拼写规律）；② 两者在雅思阅读与写作中的核心用法区别与固定搭配；③ 一句地道例句对比 + 15 字内记忆口诀。'
        ].join('\n');
      }

      function renderDiagnosisExplainCard(diag, targetObj, qType) {
        const badgeMeta = {
          synonym: { badge: '🔀 近义词串词讲解', defTitle: '方向对了！你写出了近义表达，但本题锁定另一个词' },
          pos_family: { badge: '🧩 同根词 / 词性写偏', defTitle: '词根记牢了，只需修正词性与词尾后缀' },
          confusable: { badge: '👀 形近易混词警报', defTitle: '触发形近干扰陷阱，重点盯住字母差异' },
          antonym: { badge: '🔄 反义词写反了', defTitle: '把语义关联的反义词写反了方向' },
          wrong_vocab_word: { badge: '📚 串到了另一个词', defTitle: '你的输入是另一个有效英文词，注意词义锚定' },
          typo: { badge: '✍️ 拼写病因诊断', defTitle: '核心词汇记得没错，只需修补局部拼写细节' },
          far_miss: { badge: '🧭 拼写偏差较大 · 词根引导', defTitle: '先别死磕字母对比，用词根与音节重新搭起记忆' },
          zh_confusable: { badge: '👀 看英写中 · 形近/关联词串意', defTitle: '你写出的中文释义属于另一个易混词' }
        }[diag.kind] || { badge: '🧠 错因诊断讲解', defTitle: '辨析对比与记忆要点' };

        const title = (diag.curated && diag.curated.title) || badgeMeta.defTitle;
        const userMeta = diag.typedMeta || diag.matchedMeta || null;
        const isPairCompare = Boolean(userMeta && ['synonym', 'pos_family', 'confusable', 'antonym', 'wrong_vocab_word', 'zh_confusable'].includes(diag.kind));

        let compareHtml = '';
        if (isPairCompare) {
          const highlightLetters = diag.kind === 'confusable' || diag.kind === 'pos_family';
          const userWordHtml = highlightLetters ? highlightDiffWordHtml(userMeta.word, targetObj.word) : esc(userMeta.word);
          const targetWordHtml = highlightLetters ? highlightDiffWordHtml(targetObj.word, userMeta.word) : esc(targetObj.word);
          compareHtml =
            '<div class="compare-grid">' +
              '<div class="compare-col is-user">' +
                '<div class="compare-role">' + (diag.kind === 'zh_confusable' ? '你写出的中文对应的是' : '你输入的词') + '</div>' +
                '<div class="compare-word-row">' +
                  '<span class="compare-word">' + userWordHtml + '</span>' +
                  (userMeta.ipa ? '<span class="compare-meta">' + esc(userMeta.ipa) + '</span>' : '') +
                  (userMeta.pos ? '<span class="compare-meta">' + esc(userMeta.pos) + '</span>' : '') +
                  '<button type="button" class="audio-btn btn-sm" data-exp-speak="' + esc(userMeta.speechText || userMeta.word) + '" style="min-height:26px;padding:1px 7px;font-size:11.5px;">🔊</button>' +
                '</div>' +
                '<div class="compare-meaning">' + formatMeaningHtml(esc(userMeta.meaning)) + '</div>' +
                (userMeta.collocation ? '<div class="compare-colloc">搭配：' + esc(userMeta.collocation) + (userMeta.collocationTrans ? '（' + esc(userMeta.collocationTrans) + '）' : '') + '</div>' : '') +
              '</div>' +
              '<div class="compare-col is-target">' +
                '<div class="compare-role">本题目标词</div>' +
                '<div class="compare-word-row">' +
                  '<span class="compare-word">' + targetWordHtml + '</span>' +
                  (targetObj.ipa ? '<span class="compare-meta">' + esc(targetObj.ipa) + '</span>' : '') +
                  (targetObj.pos ? '<span class="compare-meta">' + esc(targetObj.pos) + '</span>' : '') +
                  '<button type="button" class="audio-btn btn-sm" data-exp-speak="' + esc(targetObj.speechText || targetObj.word) + '" style="min-height:26px;padding:1px 7px;font-size:11.5px;">🔊</button>' +
                '</div>' +
                '<div class="compare-meaning">' + formatMeaningHtml(esc(targetObj.meaning)) + '</div>' +
                (targetObj.collocation ? '<div class="compare-colloc">搭配：' + esc(targetObj.collocation) + (targetObj.collocationTrans ? '（' + esc(targetObj.collocationTrans) + '）' : '') + '</div>' : '') +
              '</div>' +
            '</div>';
        }

        const points = [];
        if (qType === 'listen' && isPairCompare) {
          points.push({
            tag: '🎧 听音辨音',
            cls: 'tag-col',
            text: '本题是听音拼词，音频读的是 ' + targetObj.word + ' ' + (targetObj.ipa || '') + '，注意区分与「' + userMeta.word + '」' + (userMeta.ipa ? ' ' + userMeta.ipa : '') + ' 的重音与音节差异。'
          });
        }
        if (diag.stemTrapMsg) {
          points.push({ tag: '⚠️ 同替提醒', cls: 'tag-mem', text: diag.stemTrapMsg });
        }

        if (diag.curated) {
          points.push({ tag: '🎯 为什么容易混', cls: 'tag-mem', text: diag.curated.whyConfused });
          points.push({ tag: '⚖️ 核心区别', cls: 'tag-col', text: diag.curated.difference });
          points.push({ tag: '💡 防串词口诀', cls: 'tag-ex', text: diag.curated.memoryHook });
        } else if (isPairCompare) {
          if (diag.kind === 'synonym') {
            points.push({ tag: '🎯 为什么容易混', cls: 'tag-mem', text: '「' + userMeta.word + '」和「' + targetObj.word + '」中文语义相近，因此看中文时很自然想到你写的词。' });
            points.push({ tag: '⚖️ 考场区分', cls: 'tag-col', text: userMeta.word + '（' + formatPosMeaning(userMeta.pos, userMeta.meaning) + (userMeta.collocation ? '；搭配 ' + userMeta.collocation : '') + '） vs ' + targetObj.word + '（' + formatPosMeaning(targetObj.pos, targetObj.meaning) + (targetObj.collocation ? '；搭配 ' + targetObj.collocation : '') + '）。' });
          } else if (diag.kind === 'pos_family') {
            points.push({ tag: '🎯 词性诊断', cls: 'tag-mem', text: '词根记忆准确！但你写的是 ' + (userMeta.pos || '另一词性') + '「' + userMeta.word + '」，而本题要求 ' + (targetObj.pos || '目标词性') + '「' + targetObj.word + '」。' });
            points.push({ tag: '⚖️ 词尾定位', cls: 'tag-col', text: '对比词形：' + userMeta.word + '（' + userMeta.meaning + '） → ' + targetObj.word + '（' + targetObj.meaning + '）。' });
          } else if (diag.kind === 'confusable') {
            points.push({ tag: '🎯 为什么容易混', cls: 'tag-mem', text: '「' + userMeta.word + '」与「' + targetObj.word + '」拼写外观高度相似，容易造成视觉误判。' });
            points.push({ tag: '⚖️ 关键区分', cls: 'tag-col', text: userMeta.word + ' 意为「' + userMeta.meaning + '」；' + targetObj.word + ' 意为「' + targetObj.meaning + '」。' });
          } else if (diag.kind === 'antonym') {
            points.push({ tag: '🎯 方向写反', cls: 'tag-mem', text: '「' + userMeta.word + '」（' + userMeta.meaning + '）与「' + targetObj.word + '」（' + targetObj.meaning + '）属于反义对应词。' });
          } else {
            points.push({ tag: '🎯 词义对照', cls: 'tag-col', text: '你输入的是「' + userMeta.word + '」（' + formatPosMeaning(userMeta.pos, userMeta.meaning) + '），而本题考察的是「' + targetObj.word + '」（' + formatPosMeaning(targetObj.pos, targetObj.meaning) + '）。' });
          }
          if (targetObj.mnemonic) {
            points.push({ tag: '💡 目标词记忆法', cls: 'tag-ex', text: targetObj.word + '：' + targetObj.mnemonic });
          }
        } else if (diag.kind === 'typo') {
          const typoNotes = analyzeTypoPattern(diag.rawUser || diag.cleanUser, diag.diffRes.bestTarget, targetObj);
          for (const note of typoNotes) {
            points.push({ tag: '🔍 拼写病因', cls: 'tag-mem', text: note });
          }
          if (targetObj.mnemonic) {
            points.push({ tag: '🧩 词根助记', cls: 'tag-ex', text: targetObj.mnemonic });
          }
        } else {
          if (diag.rawUser) {
            points.push({ tag: '🔍 你的输入', cls: 'tag-mem', text: '「' + diag.rawUser + '」与目标词「' + targetObj.word + '」字母重合度较低，建议先按词根和音节重建印象。' });
          }
          if (targetObj.ipa) {
            points.push({ tag: '🔊 读音拆解', cls: 'tag-col', text: targetObj.word + ' ' + targetObj.ipa + '（先跟读 2 遍，再对照词根记忆）' });
          }
          if (targetObj.mnemonic) {
            points.push({ tag: '🧩 词根记忆法', cls: 'tag-ex', text: targetObj.mnemonic });
          }
        }

        const aiPrompt = buildExplainAiPrompt(diag, targetObj, qType);
        const cardCls = diag.kind === 'zh_confusable' ? 'exp-confusable' : 'exp-' + diag.kind;

        return '<div class="explain-card ' + cardCls + '" data-ai-prompt="' + esc(aiPrompt) + '">' +
          '<div class="explain-head">' +
            '<div class="explain-head-left">' +
              '<span class="exp-badge">' + esc(badgeMeta.badge) + '</span>' +
              '<span class="exp-title">' + esc(title) + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-violet btn-sm" data-copy-explain="1" style="min-height:30px;padding:3px 10px;font-size:12px;">🤖 复制AI深讲</button>' +
          '</div>' +
          compareHtml +
          '<div class="explain-points">' +
            points.map(p =>
              '<div class="explain-point"><span class="det-tag ' + p.cls + '">' + esc(p.tag) + '</span><span>' + esc(p.text) + '</span></div>'
            ).join('') +
          '</div>' +
        '</div>';
      }

      function diagnoseChineseAttempt(userZh, targetObj) {
        const clean = String(userZh || '').trim();
        if (!clean) return null;
        const rels = targetObj.relations || {};
        const targetLower = targetObj.word.toLowerCase();
        const candidateSet = new Set([
          ...(rels.confusables || []),
          ...(rels.antonyms || []),
          ...(rels.topicLinks || []),
          ...(rels.family || [])
        ]);
        for (const other of VOCAB_DATA) {
          const ol = other.word.toLowerCase();
          if (ol !== targetLower && levenshtein(ol, targetLower) <= 2) {
            candidateSet.add(ol);
          }
        }
        for (const candLower of candidateSet) {
          const meta = lookupKnownWordMeta(candLower);
          if (!meta || !meta.meaning) continue;
          const hitRes = evaluateChineseInput(clean, meta.meaning);
          if (hitRes.hit) {
            const pairKey = [candLower, targetLower].sort().join('|');
            const curated = PAIR_EXPLANATIONS[pairKey] || null;
            return {
              kind: 'zh_confusable',
              cleanUser: candLower,
              rawUser: clean,
              matchedMeta: meta,
              curated,
              showCharDiff: false,
              softMiss: false
            };
          }
        }
        return null;
      }

      // Chinese Keyword & Synonym Matcher for en2zh
      const ZH_SYNONYM_GROUPS = [
        ['星期一', '周一', '礼拜一'],
        ['星期二', '周二', '礼拜二'],
        ['星期三', '周三', '礼拜三'],
        ['星期四', '周四', '礼拜四'],
        ['星期五', '周五', '礼拜五'],
        ['星期六', '周六', '礼拜六'],
        ['星期日', '星期天', '周日', '周天', '礼拜日', '礼拜天'],
        ['一月', '1月', '一月份', '正月'],
        ['二月', '2月', '二月份'],
        ['三月', '3月', '三月份'],
        ['四月', '4月', '四月份'],
        ['五月', '5月', '五月份'],
        ['六月', '6月', '六月份'],
        ['七月', '7月', '七月份'],
        ['八月', '8月', '八月份'],
        ['九月', '9月', '九月份'],
        ['十月', '10月', '十月份'],
        ['十一月', '11月', '十一月份'],
        ['十二月', '12月', '十二月份'],
        ['接近', '靠近', '临近', '走近', '逼近'],
        ['方法', '办法', '方式', '途径', '手段'],
        ['强化', '加强', '增强', '巩固', '加固'],
        ['减少', '降低', '下降', '缩小', '削减', '萎缩', '骤降', '变少', '衰退'],
        ['增加', '增长', '上升', '提高', '提升', '激增', '扩大', '积累', '累积', '积聚'],
        ['培养', '培育', '促进', '推动', '鼓励', '滋养'],
        ['忽视', '忽略', '无视', '不理', '轻视'],
        ['缺点', '弊端', '缺陷', '弱点', '局限', '不足', '短板'],
        ['可行', '切实', '实用', '能行', '可实施'],
        ['出现', '浮现', '显现', '显露', '涌现', '冒出'],
        ['接受', '拥抱', '采纳', '接纳', '信奉'],
        ['评估', '评价', '评定', '鉴定', '估价'],
        ['结论', '推断', '推论', '断定', '结尾', '结束'],
        ['协调', '配合', '协同', '统筹', '合作', '协作'],
        ['证明', '证实', '辩护', '正当', '合理', '值得', '有必要'],
        ['维持', '保持', '维护', '保养', '保留', '留存', '持续', '徘徊', '逗留'],
        ['消耗', '消费', '耗费', '花掉', '吃喝'],
        ['承诺', '投入', '奉献', '致力', '专注'],
        ['威胁', '危及', '恐吓', '危害', '风险', '危险'],
        ['僵化', '死板', '严格', '固执', '刻板'],
        ['普遍', '到处', '无处不在', '无所不在', '广泛', '普及'],
        ['壮观', '宏伟', '宏大', '盛大', '惊人', '壮丽'],
        ['精密', '复杂', '精致', '老练', '高级', '先进'],
        ['提案', '建议', '提议', '方案', '计划'],
        ['起源', '起因', '源头', '根源', '出身', '来源'],
        ['推出', '发起', '发射', '发布', '启动'],
        ['违约', '拖欠', '默认'],
        ['整合', '融入', '结合', '联合', '组合', '合并'],
        ['回报', '奖励', '报酬', '酬谢', '奖赏'],
        ['资源', '财力', '资金', '原料', '原材料'],
        ['投资', '投入', '资助', '拨款', '分配'],
        ['概念', '观念', '想法', '理念'],
        ['设想', '情景', '情况', '场景'],
        ['绝望', '拼命', '渴望', '急切', '孤注一掷'],
        ['尽管', '即使', '虽然', '不管'],
        ['不同', '区别', '截然不同', '明显', '辨别', '区分'],
        ['信念', '深信', '坚信', '相信', '定罪'],
        ['好斗', '激进', '进取', '攻击'],
        ['类比', '比喻', '对比', '比较'],
        ['奢侈', '豪华', '奢华', '奢侈品'],
        ['数字', '数据', '人物', '图表', '推测', '认为'],
        ['全球', '世界', '整体', '国际'],
        ['解释', '账户', '占比例', '占比', '描述'],
        ['表明', '指出', '显示', '揭示', '展示', '演示'],
        ['支配', '主导', '控制', '首要', '占主导'],
        ['代替', '替代', '备选', '替换', '选择'],
        ['强烈', '剧烈', '紧张', '严重', '强度'],
        ['破坏', '损害', '损坏', '毁坏', '伤害'],
        ['复垦', '开垦', '修复', '恢复', '重拾', '重新获得'],
        ['同情', '怜悯', '同理心', '关心', '担忧'],
        ['认知', '认识', '思维', '心态'],
        ['推迟', '延迟', '延误', '耽搁', '推延', '延后', '推后'],
        ['阻止', '阻碍', '妨碍', '阻挠', '抑制', '遏制', '限制', '约束', '制约'],
        ['获得', '获取', '得到', '取得', '赢得', '博得', '斩获'],
        ['导致', '引起', '造成', '引发', '致使', '招致', '带来'],
        ['包含', '包括', '涵盖', '囊括', '涉及', '牵涉', '使参与'],
        ['依靠', '依赖', '取决于', '仰仗', '凭借'],
        ['改善', '改进', '改良', '优化', '完善', '好转'],
        ['保护', '守护', '保全', '捍卫', '防护', '庇护', '遮蔽'],
        ['放弃', '舍弃', '抛弃', '遗弃', '戒除', '断念'],
        ['拒绝', '回绝', '谢绝', '婉拒', '排斥', '抵制', '否认'],
        ['允许', '准许', '许可', '批准', '授权', '同意', '容许'],
        ['需要', '要求', '需求', '必需', '必要', '不可或缺', '请求'],
        ['遵守', '遵循', '服从', '恪守', '依从'],
        ['避免', '躲避', '规避', '逃避', '避开', '防止'],
        ['改变', '转变', '转换', '变换', '变动', '修改', '调整', '对调', '切换'],
        ['提供', '供给', '供应', '给予', '赋予', '呈现', '饲养', '养活'],
        ['产生', '生成', '制造', '创造', '产出', '催生'],
        ['解决', '处理', '应对', '处置', '克服', '化解', '应付'],
        ['鼓励', '激励', '鼓舞', '刺激', '激发', '驱动', '推动', '促使', '促进'],
        ['吸引', '招引', '诱惑', '有吸引力', '吸引力', '迷人'],
        ['承认', '认可', '认同', '公认', '意识到', '认出'],
        ['指责', '指控', '谴责', '责备', '批评', '控告'],
        ['遭受', '承受', '忍受', '经受', '经历', '受困扰', '蒙受'],
        ['确定', '决定', '查明', '明确', '确认', '查清'],
        ['明显', '显著', '显而易见', '清晰', '清楚', '鲜明', '突显'],
        ['充足', '充分', '足够', '丰富', '充裕', '大量', '富裕', '许多'],
        ['合适', '适宜', '恰当', '相配', '适用', '适合', '妥当'],
        ['紧急', '迫切', '紧迫', '当务之急', '势在必行', '极重要', '极其重要'],
        ['取消', '撤销', '废除', '终止', '停止', '作废'],
        ['坚持', '坚决', '执着', '坚守', '主张', '竭力主张', '敦促'],
        ['分心', '分散注意力', '转移注意力', '打扰', '干扰', '走神'],
        ['适应', '顺应', '习惯', '习惯于', '磨合', '熟悉'],
        ['推荐', '建议', '劝告', '提议', '劝说', '举荐'],
        ['准备', '预备', '筹备', '做好准备'],
        ['挣扎', '奋斗', '艰难应对', '努力', '尝试', '精力', '干劲'],
        ['观察', '注意', '察觉', '发现', '留意', '观测'],
        ['期待', '预期', '预料', '盼望', '期望', '指望'],
        ['竞争', '比赛', '角逐', '抗衡', '竞赛'],
        ['辩论', '讨论', '争论', '论证', '探讨', '争议'],
        ['冒险', '冒风险', '风险', '危险', '风险投资'],
        ['计划', '方案', '体系', '规划', '安排', '图谋', '诡计'],
        ['命令', '指令', '指挥', '指示', '掌控', '掌握'],
        ['强迫', '迫使', '胁迫', '逼迫', '施压'],
        ['寻找', '谋求', '试图', '追求', '征求', '探寻'],
        ['保证', '确保', '担保', '保障', '必定'],
        ['申请', '应用', '适用', '运用', '涂敷'],
        ['指派', '分配', '布置', '委派', '分派'],
        ['反应', '响应', '回应', '起反应', '过敏'],
        ['倾向', '趋势', '往往会', '癖好', '偏爱'],
        ['意图', '目的', '打算', '目标', '动机'],
        ['参加', '参与', '加入', '从事', '雇用'],
        ['影响', '作用', '冲击', '效应', '波及'],
        ['重要', '关键', '核心', '本质', '首要', '根本'],
        ['明智', '可取', '值得建议', '妥善', '合理'],
        ['考虑', '思考', '思索', '斟酌', '顾及'],
        ['想象', '设想', '幻想', '构想'],
        ['完成', '结束', '完毕', '达成', '做成', '设法'],
        ['享受', '喜爱', '喜欢', '乐于', '欣赏'],
        ['练习', '训练', '演练', '实践', '操练'],
        ['忍不住', '情不自禁', '禁不住', '无法控制'],
        ['想要', '渴望', '希望', '但愿', '盼望', '祝愿'],
        ['致力于', '专心', '投入', '奉献', '献身'],
        ['没用', '无用', '没好处', '徒劳', '白费'],
        ['港口', '海港', '码头', '港湾'],
        ['设施', '设备', '场所', '装置', '器材'],
        ['配件', '附件', '配饰', '附属'],
        ['信息', '资料', '情报', '消息', '资讯'],
        ['行为', '举止', '表现', '行动', '品行'],
        ['声称', '声明', '宣称', '索赔'],
        ['呼吁', '上诉', '恳求', '号召'],
        ['人工制品', '手工艺品', '文物', '工艺品'],
        ['眼界', '领域', '视野', '地平线'],
        ['刺激物', '促进因素', '诱因'],
        ['运动鞋', '球鞋', '跑鞋'],
        ['小帆船', '小艇', '橡皮艇', '划艇'],
        ['更衣室', '换衣间', '试衣间'],
        ['能力', '才干', '水准', '素质', '口径'],
        ['最终', '最后', '归根结底', '终究', '终于'],
        ['相似', '类似', '可比拟', '相近', '仿佛'],
        ['抱负', '志向', '理想', '雄心'],
        ['值得', '划算', '有价值', '配得上'],
        ['领先', '引领', '带领', '引导', '带头'],
        ['缺乏', '缺少', '匮乏', '短缺', '不足'],
        ['超过', '超出', '超越', '胜过', '逾越'],
        ['扩大', '扩张', '拓展', '延伸', '膨胀', '蔓延'],
        ['限制', '限定', '局限', '约束', '边界'],
        ['怀疑', '质疑', '猜疑', '不信任'],
        ['同意', '赞同', '赞成', '认可', '一致'],
        ['反对', '抗议', '抵制', '异议', '对抗'],
        ['解释', '阐明', '说明', '阐述', '解读'],
        ['强调', '突出', '着重', '重视', '凸显'],
        ['预测', '预言', '预计', '预报', '推测'],
        ['消除', '根除', '消灭', '清除', '去掉'],
        ['缓解', '减轻', '缓和', '舒缓', '减缓'],
        ['加剧', '恶化', '加重', '升级', '激化'],
        ['脆弱', '易碎', '薄弱', '敏感', '易受伤害'],
        ['持久', '长久', '永久', '持续', '长期', '恒久'],
        ['临时', '暂时', '短期', '短暂', '暂行'],
        ['独特', '特有', '独一无二', '别致', '罕见'],
        ['传统', '惯例', '常规', '习俗', '旧式'],
        ['现代', '当代', '当今', '近代', '新潮'],
        ['准确', '精确', '精准', '确切', '严密'],
        ['模糊', '含糊', '不清', '隐约', '笼统'],
        ['效率', '高效', '有效', '奏效', '管用'],
        ['浪费', '挥霍', '虚耗', '白费'],
        ['节约', '节省', '保护', '保存', '储存', '保留'],
        ['污染', '玷污', '弄脏', '毒害'],
        ['繁荣', '兴旺', '昌盛', '蓬勃', '兴盛'],
        ['贫穷', '贫困', '匮乏', '贫瘠', '拮据'],
        ['富裕', '富有', '宽裕', '丰裕', '富足'],
        ['安全', '稳妥', '牢靠', '保障', '无危险'],
        ['危险', '隐患', '危机', '危急', '险恶'],
        ['诚实', '坦诚', '真诚', '正直', '忠实'],
        ['欺骗', '哄骗', '蒙骗', '诈欺', '误导'],
        ['耐心', '耐性', '忍耐', '容忍', '宽容'],
        ['好奇', '求知', '稀奇', '新奇'],
        ['悲观', '消极', '沮丧', '低落', '沮丧的'],
        ['乐观', '积极', '正面', '主动', '向上'],
        ['焦虑', '担忧', '忧虑', '焦急', '不安', '紧张'],
        ['满意', '满足', '称心', '欣慰', '惬意'],
        ['失望', '沮丧', '灰心', '落空', '泄气'],
        ['独立', '自主', '自立', '单独', '各自'],
        ['共同', '共有', '联合', '协作', '一起', '相互'],
        ['正式', '正规', '官方', '庄重', '严谨'],
        ['非正式', '随意', '日常', '口语', '轻松']
      ];

      const HANZI_CHAR_RX = /[\u4e00-\u9fff]/;
      const LEADING_PREFIX_RX = /^(?:\s+|(?:v\. phr\.|n\. phr\.|conj\. phr\.|adj\. phr\.|(?:adj|adv|prep|conj|pron|phr|vt|vi|aux|num|art|int|pt|pp|v|n)\.(?:\s*[\/／]\s*(?:adj|adv|prep|conj|pron|phr|vt|vi|aux|num|art|int|pt|pp|v|n)\.)*|phrase\.?(?=\s|$)|句型(?=\s|$))|（[^）]*）|\([^)]*\)|【[^】]*】|\[[^\]]*\])+/i;
      const TRAILING_NOTE_RX = /(?:\s+|（[^）]*）|\([^)]*\)|【[^】]*】|\[[^\]]*\])+$/;

      function splitTopLevelDelims(str) {
        const res = [];
        let cur = '';
        let depth = 0;
        for (let i = 0; i < str.length; i++) {
          const ch = str[i];
          if (ch === '(' || ch === '（' || ch === '[' || ch === '【') {
            depth++;
            cur += ch;
          } else if (ch === ')' || ch === '）' || ch === ']' || ch === '】') {
            if (depth > 0) depth--;
            cur += ch;
          } else if (depth === 0 && /[；;，,、/／]/.test(ch)) {
            if (cur) res.push(cur);
            res.push(ch);
            cur = '';
          } else {
            cur += ch;
          }
        }
        if (cur) res.push(cur);
        return res;
      }

      function extractHanzi(str) {
        return String(str || '').replace(/[^\u4e00-\u9fff]/g, '');
      }

      function findFirstNHanziSpan(core, count) {
        let firstIdx = -1;
        let seen = 0;
        for (let i = 0; i < core.length; i++) {
          if (HANZI_CHAR_RX.test(core[i])) {
            if (firstIdx === -1) firstIdx = i;
            seen++;
            if (seen === count) return [firstIdx, i + 1];
          }
        }
        return null;
      }

      function parseMeaningSegments(officialMeaning) {
        const parts = splitTopLevelDelims(String(officialMeaning || ''));
        return parts.map(raw => {
          if (!raw || /^[；;，,、/／]$/.test(raw)) {
            return { raw, isDelim: true, prefixLen: 0, core: '', coreHanzi: '' };
          }
          const prefixMatch = raw.match(LEADING_PREFIX_RX);
          const prefixLen = prefixMatch ? prefixMatch[0].length : 0;
          const afterPrefix = raw.slice(prefixLen);
          const core = afterPrefix.replace(TRAILING_NOTE_RX, '');
          return {
            raw,
            isDelim: false,
            prefixLen,
            core,
            coreHanzi: extractHanzi(core)
          };
        });
      }

      function cleanUserChinese(userZh) {
        return String(userZh || '')
          .trim()
          .replace(/\s+/g, ' ')
          .replace(/^[，,、；;。.！!？?：:"'“”‘’（）()【】\[\]\s]+|[，,、；;。.！!？?：:"'“”‘’（）()【】\[\]\s]+$/g, '');
      }

      function matchCandidateToSegments(candidate, segments) {
        const cand = cleanUserChinese(candidate);
        if (!cand) return null;
        const candLower = cand.toLowerCase();
        const candHanzi = extractHanzi(cand);
        let best = null;

        for (let idx = 0; idx < segments.length; idx++) {
          const seg = segments[idx];
          if (seg.isDelim || !seg.core) continue;
          const core = seg.core;
          const coreLower = core.toLowerCase();
          let rank = 99;
          let hlStart = -1;
          let hlEnd = -1;

          if (candLower === coreLower) {
            rank = 1;
            hlStart = seg.prefixLen;
            hlEnd = seg.prefixLen + core.length;
          } else if (candLower.length >= 2 && coreLower.includes(candLower)) {
            const pos = coreLower.indexOf(candLower);
            rank = 2;
            hlStart = seg.prefixLen + pos;
            hlEnd = seg.prefixLen + pos + cand.length;
          } else if (coreLower.length >= 2 && candLower.includes(coreLower)) {
            rank = 3;
            hlStart = seg.prefixLen;
            hlEnd = seg.prefixLen + core.length;
          } else if (seg.coreHanzi.length === 1 && candHanzi === seg.coreHanzi) {
            const span = findFirstNHanziSpan(core, 1);
            if (span) {
              rank = 4;
              hlStart = seg.prefixLen + span[0];
              hlEnd = seg.prefixLen + span[1];
            }
          } else if (candHanzi.length >= 2 && seg.coreHanzi.length >= 2 && candHanzi.slice(0, 2) === seg.coreHanzi.slice(0, 2)) {
            const span = findFirstNHanziSpan(core, 2);
            if (span) {
              rank = 4;
              hlStart = seg.prefixLen + span[0];
              hlEnd = seg.prefixLen + span[1];
            }
          }

          if (rank < 99 && (!best || rank < best.rank)) {
            best = {
              rank,
              segIdx: idx,
              hlStart,
              hlEnd,
              matchedText: seg.raw.slice(hlStart, hlEnd)
            };
            if (rank === 1) break;
          }
        }
        return best;
      }

      function stripZhFillers(str) {
        const raw = String(str || '');
        const stripped = raw.replace(/(?:做某事|某事|某人|某物|的|地|得|了|着|过)/g, '');
        return stripped.length >= 2 ? stripped : raw;
      }

      function evaluateChineseInput(userZh, officialMeaning, wordId = '') {
        const cleanUser = cleanUserChinese(userZh);
        if (!cleanUser) return { empty: true, hit: false, synonymHit: false, hits: [], segments: [], match: null };

        const segments = parseMeaningSegments(officialMeaning);
        const userHanziRaw = extractHanzi(cleanUser);
        const userHanziTrim = stripZhFillers(userHanziRaw);

        const customList = (wordId && appState.customZhSynonyms && Array.isArray(appState.customZhSynonyms[wordId]))
          ? appState.customZhSynonyms[wordId]
          : [];
        if (customList.length) {
          const customMatched = customList.some(saved => {
            const c = cleanUserChinese(saved);
            if (!c) return false;
            if (c.toLowerCase() === cleanUser.toLowerCase()) return true;
            const cHz = stripZhFillers(extractHanzi(c));
            return Boolean(userHanziTrim && cHz && (cHz === userHanziTrim || (userHanziTrim.length >= 2 && cHz.includes(userHanziTrim)) || (cHz.length >= 2 && userHanziTrim.includes(cHz))));
          });
          if (customMatched) {
            return {
              empty: false,
              hit: true,
              synonymHit: true,
              customHit: true,
              hits: [cleanUser],
              segments,
              match: null
            };
          }
        }

        let best = matchCandidateToSegments(cleanUser, segments);
        if (!best && userHanziTrim && userHanziTrim !== userHanziRaw) {
          best = matchCandidateToSegments(userHanziTrim, segments);
        }

        if (!best) {
          const subInputs = cleanUser.split(/[，,、；;／/\s]+/).map(cleanUserChinese).filter(Boolean);
          for (const sub of subInputs) {
            const subMatch = matchCandidateToSegments(sub, segments) || matchCandidateToSegments(stripZhFillers(extractHanzi(sub)), segments);
            if (subMatch && (!best || subMatch.rank < best.rank)) {
              best = subMatch;
              if (best.rank === 1) break;
            }
          }
        }

        let synonymHit = false;
        if (!best) {
          const userProbes = [...new Set([userHanziRaw, userHanziTrim, cleanUser.toLowerCase()].filter(Boolean))];
          outerSyn: for (const group of ZH_SYNONYM_GROUPS) {
            const userMatched = userProbes.some(p =>
              group.some(w => p.includes(w) || (w.includes(p) && p.length >= 2))
            );
            if (!userMatched) continue;
            for (let idx = 0; idx < segments.length; idx++) {
              const seg = segments[idx];
              if (seg.isDelim || !seg.core) continue;
              const segTrim = stripZhFillers(seg.coreHanzi);
              const hitWord = group.find(w =>
                seg.core.includes(w) ||
                (segTrim && (segTrim.includes(w) || (w.includes(segTrim) && segTrim.length >= 2))) ||
                (w.includes(seg.core) && seg.core.length >= 2)
              );
              if (hitWord) {
                const pos = seg.core.indexOf(hitWord);
                const hlStart = pos >= 0 ? seg.prefixLen + pos : seg.prefixLen;
                const hlEnd = pos >= 0 ? hlStart + hitWord.length : seg.prefixLen + seg.core.length;
                best = {
                  rank: 5,
                  segIdx: idx,
                  hlStart,
                  hlEnd,
                  matchedText: seg.raw.slice(hlStart, hlEnd)
                };
                synonymHit = true;
                break outerSyn;
              }
            }
          }
        }

        return {
          empty: false,
          hit: Boolean(best),
          synonymHit,
          hits: best ? [best.matchedText] : [],
          segments,
          match: best
        };
      }

      function highlightChineseHits(meaning, evalOrHits) {
        if (evalOrHits && Array.isArray(evalOrHits.segments)) {
          if (!evalOrHits.match) return esc(meaning);
          const { segIdx, hlStart, hlEnd } = evalOrHits.match;
          return evalOrHits.segments.map((seg, idx) => {
            if (idx !== segIdx) return esc(seg.raw);
            return (
              esc(seg.raw.slice(0, hlStart)) +
              '<span class="kw-hit">' + esc(seg.raw.slice(hlStart, hlEnd)) + '</span>' +
              esc(seg.raw.slice(hlEnd))
            );
          }).join('');
        }
        const hits = Array.isArray(evalOrHits) ? evalOrHits : [];
        if (!hits.length) return esc(meaning);
        const evalFallback = evaluateChineseInput(hits[0], meaning);
        if (evalFallback && evalFallback.match) {
          return highlightChineseHits(meaning, evalFallback);
        }
        return esc(meaning);
      }

      function highlightExampleTarget(sentence, word) {
        const safe = esc(sentence);
        const base = word.toLowerCase().replace(/[^a-z\s]/g, ' ').trim().split(/\s+/)[0];
        if (!base || base.length < 3) return safe;
        const forms = new Set(IRREGULAR_FORMS[base] || [
          base, base + 's', base + 'es', base + 'ed', base + 'd', base + 'ing',
          base.endsWith('e') ? base.slice(0, -1) + 'ing' : base,
          base.endsWith('e') ? base.slice(0, -1) + 'ed' : base,
          base.endsWith('y') ? base.slice(0, -1) + 'ies' : base,
          base.endsWith('y') ? base.slice(0, -1) + 'ied' : base
        ]);
        const rx = new RegExp('\\b(' + [...forms].sort((a, b) => b.length - a.length).join('|') + ')\\b', 'gi');
        return safe.replace(rx, '<strong class="ex-target">$1</strong>');
      }

      function buildWordHint(word, level) {
        const clean = word.replace(/[’']/g, "'");
        const parts = clean.split(' ');
        const lettersCount = clean.replace(/[^a-zA-Z]/g, '').length;
        const masked = parts.map(p => {
          if (p.length <= 2) return p[0] + '_'.repeat(Math.max(0, p.length - 1));
          if (level >= 2 && p.length >= 4) {
            return p.slice(0, 2) + ' ' + '_ '.repeat(p.length - 3).trim() + ' ' + p[p.length - 1];
          }
          return p[0] + ' ' + '_ '.repeat(p.length - 2).trim() + ' ' + p[p.length - 1];
        }).join('   ');
        return masked + '  (' + lettersCount + '字母)';
      }

      function buildPhraseSkeletonHint(phrase) {
        const parts = String(phrase || '').trim().split(/\s+/).filter(Boolean);
        if (parts.length < 2) return '';
        const skel = parts.map(p => (p.length <= 1 ? p : (p[0] + '...'))).join(' ');
        return parts.length + '词短语 · ' + skel;
      }

      function buildEn2ZhHint(wordObj, level) {
        const steps = [];
        const colloc = String((wordObj && wordObj.collocation) || '').trim();
        const exEn = String((wordObj && wordObj.example_en) || '').trim();
        if (colloc) steps.push({ label: '搭配词组', text: colloc });
        if (exEn) steps.push({ label: '英文例句', text: exEn });
        if (!steps.length) {
          return {
            html: '<div class="hint-box hint-box-en2zh"><span class="hint-step"><span class="hint-step-tag">提示</span><span>暂无搭配词组或英文例句，可先尝试猜义或跳过看答案</span></span></div>',
            shownLevel: 0,
            maxLevel: 0,
            hasMore: false
          };
        }
        const shownLevel = Math.min(steps.length, Math.max(1, Number(level || 1)));
        const rows = steps.slice(0, shownLevel).map(s =>
          '<div class="hint-step"><span class="hint-step-tag">' + esc(s.label) + '</span><span>' + esc(s.text) + '</span></div>'
        ).join('');
        return {
          html: '<div class="hint-box hint-box-en2zh">' + rows + '</div>',
          shownLevel,
          maxLevel: steps.length,
          hasMore: shownLevel < steps.length
        };
      }

      // Confused Pairs Tracker & Sniper Queue
      const PAIR_KIND_LABELS = {
        synonym: '近义串词',
        pos_family: '词性写偏',
        confusable: '形近易混',
        antonym: '反义写反',
        wrong_vocab_word: '串词混淆'
      };

      function recordConfusedPair(targetWord, otherWord, kind) {
        const w1 = String(targetWord || '').trim().toLowerCase();
        const w2 = String(otherWord || '').trim().toLowerCase();
        if (!w1 || !w2 || w1 === w2) return null;
        const sorted = [w1, w2].sort();
        const key = sorted[0] + '|' + sorted[1];
        if (!appState.confusedPairs || typeof appState.confusedPairs !== 'object') {
          appState.confusedPairs = {};
        }
        const prev = appState.confusedPairs[key];
        appState.confusedPairs[key] = {
          a: sorted[0],
          b: sorted[1],
          count: (prev ? Number(prev.count || 0) : 0) + 1,
          kind: kind || (prev && prev.kind) || 'confusable',
          lastAt: Date.now()
        };
        markDirtyAndSync();
        renderConfusedPairsDrawer();
        return appState.confusedPairs[key];
      }

      function getConfusedWordWeightMap() {
        const map = new Map();
        const pairs = appState.confusedPairs || {};
        for (const key of Object.keys(pairs)) {
          const item = pairs[key];
          if (!item) continue;
          const cnt = Math.max(1, Number(item.count || 1));
          for (const rawW of [item.a, item.b]) {
            const w = wordByLower.get(String(rawW || '').toLowerCase());
            if (w) map.set(w.id, (map.get(w.id) || 0) + cnt);
          }
        }
        return map;
      }

      function renderConfusedPairsDrawer() {
        const pairs = appState.confusedPairs || {};
        const entries = Object.entries(pairs)
          .filter(([, v]) => v && v.a && v.b)
          .sort((a, b) => (Number(b[1].count || 0) - Number(a[1].count || 0)) || (Number(b[1].lastAt || 0) - Number(a[1].lastAt || 0)));

        const cntEl = document.getElementById('confusedPairCount');
        if (cntEl) cntEl.textContent = entries.length;
        const scopeCntEl = document.getElementById('confusedScopeCount');
        if (scopeCntEl) scopeCntEl.textContent = entries.length;

        const listEl = document.getElementById('confusedPairsList');
        if (!listEl) return;

        if (!entries.length) {
          listEl.innerHTML = '<div style="padding:10px;color:var(--muted);font-size:13px;">暂无个人串词记录。刷词时只要发生近义串词、形近误写或词性偏差，系统会自动把这对词沉淀到这里；你也可以直接点击上方「🎯 专练这些易混词」刷内置高频易混词精选。</div>';
          return;
        }

        listEl.innerHTML = entries.map(([key, item]) => {
          const mA = lookupKnownWordMeta(item.a);
          const mB = lookupKnownWordMeta(item.b);
          const curated = PAIR_EXPLANATIONS[key];
          const kindLabel = PAIR_KIND_LABELS[item.kind] || '易混词对';
          const hook = curated
            ? curated.memoryHook
            : ((mA ? item.a + '（' + mA.meaning + '）' : item.a) + ' vs ' + (mB ? item.b + '（' + mB.meaning + '）' : item.b));
          const hasInDeck = Boolean((mA && mA.entry) || (mB && mB.entry));
          return '<div class="mini-row">' +
            '<div style="min-width:0;flex:1 1 220px;">' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">' +
                '<strong>' + esc(item.a) + ' ↔ ' + esc(item.b) + '</strong>' +
                '<span class="pair-chip-badge">' + esc(kindLabel) + ' · 错 ' + Number(item.count || 1) + ' 次</span>' +
              '</div>' +
              '<div style="font-size:12.5px;color:var(--ink-2);margin-top:2px;">' + esc(hook) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:5px;align-items:center;">' +
              (hasInDeck ? '<button type="button" class="btn btn-violet btn-sm" data-drillpair="' + esc(key) + '">🎯 练这对</button>' : '') +
              '<button type="button" class="qs-btn" data-delpair="' + esc(key) + '">✅ 已攻克</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }

      // Dynamic Date Catalog & Date-Driven Round Mastery Loop
      function getWordDates(w) {
        return (Array.isArray(w.dates) && w.dates.length) ? w.dates : [w.date || '筑基档案'];
      }

      const DATE_CATALOG = (() => {
        const countMap = new Map();
        for (const w of VOCAB_DATA) {
          const seen = new Set(getWordDates(w));
          for (const d of seen) {
            countMap.set(d, (countMap.get(d) || 0) + 1);
          }
        }
        return [...countMap.entries()]
          .sort((a, b) => {
            if (a[0] === b[0]) return 0;
            if (a[0] === '筑基档案') return 1;
            if (b[0] === '筑基档案') return -1;
            return b[0].localeCompare(a[0]);
          })
          .map(([key, count]) => ({
            key,
            count,
            isArchive: key === '筑基档案'
          }));
      })();
      const CONCRETE_DATES = DATE_CATALOG.filter(d => !d.isArchive);

      function ensureValidDateFilterDefaults() {
        appState.dateFilter = normalizeClientDateFilter(appState.dateFilter);
        const df = appState.dateFilter;
        const validSingle = new Set(DATE_CATALOG.map(d => d.key));
        const validConcrete = new Set(CONCRETE_DATES.map(d => d.key));
        if (!validSingle.has(df.singleDate)) {
          df.singleDate = DATE_CATALOG[0] ? DATE_CATALOG[0].key : '筑基档案';
        }
        if (!validConcrete.has(df.endDate)) {
          df.endDate = CONCRETE_DATES[0] ? CONCRETE_DATES[0].key : '';
        }
        if (!validConcrete.has(df.startDate)) {
          const fallbackIdx = Math.min(2, Math.max(0, CONCRETE_DATES.length - 1));
          df.startDate = CONCRETE_DATES[fallbackIdx] ? CONCRETE_DATES[fallbackIdx].key : df.endDate;
        }
      }
      ensureValidDateFilterDefaults();

      function populateDateSelects() {
        const singleEl = document.getElementById('singleDateSelect');
        const startEl = document.getElementById('dateRangeStart');
        const endEl = document.getElementById('dateRangeEnd');
        if (singleEl) {
          singleEl.innerHTML = DATE_CATALOG.map(d =>
            '<option value="' + esc(d.key) + '">' + esc(d.key) + ' (' + d.count + '词)</option>'
          ).join('');
        }
        const rangeOpts = CONCRETE_DATES.map(d =>
          '<option value="' + esc(d.key) + '">' + esc(d.key) + ' (' + d.count + '词)</option>'
        ).join('');
        if (startEl) startEl.innerHTML = rangeOpts;
        if (endEl) endEl.innerHTML = rangeOpts;
      }
      populateDateSelects();

      function isUnmasteredOrWrong(w) {
        return getWordStatus(w) !== 'mastered' || getWordStat(w).totalWrong > 0;
      }

      function getDateFilteredPool() {
        ensureValidDateFilterDefaults();
        const df = appState.dateFilter;
        let pool;
        if (df.mode === 'single') {
          pool = VOCAB_DATA.filter(w => getWordDates(w).includes(df.singleDate));
        } else if (df.mode === 'range') {
          const a = df.startDate;
          const b = df.endDate;
          const lo = a <= b ? a : b;
          const hi = a <= b ? b : a;
          pool = VOCAB_DATA.filter(w =>
            getWordDates(w).some(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= lo && d <= hi)
          );
        } else {
          pool = getPoolForScope();
        }
        if (df.onlyUnmastered) {
          pool = pool.filter(isUnmasteredOrWrong);
        }
        return pool;
      }

      function getDateFilterLabel() {
        const df = appState.dateFilter;
        if (df.mode === 'single') return df.singleDate || '指定日期';
        if (df.mode === 'range') {
          const lo = df.startDate <= df.endDate ? df.startDate : df.endDate;
          const hi = df.startDate <= df.endDate ? df.endDate : df.startDate;
          return lo === hi ? lo : (lo + ' ~ ' + hi);
        }
        return '全部日期';
      }

      function updateDateFilterUI() {
        ensureValidDateFilterDefaults();
        const df = appState.dateFilter;
        document.querySelectorAll('#dateModeRow [data-dmode]').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-dmode') === df.mode);
        });
        const pickerRow = document.getElementById('datePickerRow');
        const singleWrap = document.getElementById('singleDateWrap');
        const rangeWrap = document.getElementById('rangeDateWrap');
        if (pickerRow) pickerRow.classList.toggle('hidden', df.mode === 'all');
        if (singleWrap) singleWrap.classList.toggle('hidden', df.mode !== 'single');
        if (rangeWrap) rangeWrap.classList.toggle('hidden', df.mode !== 'range');

        const singleEl = document.getElementById('singleDateSelect');
        const startEl = document.getElementById('dateRangeStart');
        const endEl = document.getElementById('dateRangeEnd');
        if (singleEl && singleEl.value !== df.singleDate) singleEl.value = df.singleDate;
        if (startEl && startEl.value !== df.startDate) startEl.value = df.startDate;
        if (endEl && endEl.value !== df.endDate) endEl.value = df.endDate;

        const chk = document.getElementById('chkDateOnlyUnmastered');
        const lbl = document.getElementById('lblOnlyUnmastered');
        if (chk) chk.checked = Boolean(df.onlyUnmastered);
        if (lbl) lbl.classList.toggle('is-on', Boolean(df.onlyUnmastered));

        const scopeRowEl = document.getElementById('scopeRow');
        if (scopeRowEl) scopeRowEl.classList.toggle('hidden', df.mode !== 'all');

        const pool = getDateFilteredPool();
        const cntEl = document.getElementById('dateMatchCount');
        if (cntEl) cntEl.textContent = '当前待测：' + pool.length + ' 词';
        updateVocabFilterSummary(pool.length);
      }

      const SCOPE_LABELS = {
        learned: '已学词复习池',
        weak: '遗忘与重灾区',
        notebook: '阅读生词本',
        confused: '易混词对'
      };

      function setVocabFilterOpen(open) {
        const panel = document.getElementById('vocabFilterPanel');
        const btn = document.getElementById('btnToggleVocabFilter');
        if (!panel || !btn) return;
        panel.classList.toggle('hidden', !open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.textContent = open ? '收起设置 ▴' : '展开设置 ▾';
      }

      function updateVocabFilterSummary(poolCount) {
        const sumEl = document.getElementById('vocabFilterSummary');
        if (!sumEl) return;
        const scopePart = SCOPE_LABELS[appState.scope] || '已学词复习池';
        const countVal = typeof poolCount === 'number' ? poolCount : getDateFilteredPool().length;
        sumEl.textContent = '🎛️ 刷词范围：' + scopePart + ' · 待测 ' + countVal + ' 词';
      }

      let dateRound = {
        active: false,
        label: '',
        sourceIds: [],
        queue: [],
        passedIds: new Set(),
        missedIds: new Set(),
        requeuedIds: new Set(),
        completed: false
      };

      function shuffleArrayCopy(arr) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      }

      function startDateRound(words, customLabel = '') {
        const ids = shuffleArrayCopy(words.map(w => w.id));
        dateRound = {
          active: true,
          label: customLabel || getDateFilterLabel(),
          sourceIds: [...ids],
          queue: [...ids],
          passedIds: new Set(),
          missedIds: new Set(),
          requeuedIds: new Set(),
          completed: false
        };
        cardStep = 0;
        retryQueue = [];
      }

      function syncDateRoundWithFilter(autoSpeakAllowed = false) {
        updateDateFilterUI();
        if (appState.dateFilter.mode === 'all') {
          dateRound.active = false;
          dateRound.completed = false;
        } else {
          startDateRound(getDateFilteredPool());
        }
        if (vocabSubMode === 'drill' || isGroupQuizActive() || isCheckpointTestActive() || isDueReviewActive()) {
          pickNextVocabCard(autoSpeakAllowed);
        }
      }

      function requeueCurrentRoundWord(wordId) {
        if (!dateRound.active || !wordId) return;
        dateRound.missedIds.add(wordId);
        dateRound.passedIds.delete(wordId);
        dateRound.requeuedIds.add(wordId);
        if (!dateRound.queue.includes(wordId)) {
          dateRound.queue.push(wordId);
        }
      }

      function markCurrentRoundWordPassed(wordId, clearMissed = false) {
        if (!dateRound.active || !wordId) return;
        dateRound.passedIds.add(wordId);
        dateRound.requeuedIds.delete(wordId);
        if (clearMissed) dateRound.missedIds.delete(wordId);
        dateRound.queue = dateRound.queue.filter(id => id !== wordId);
      }

      function renderDateRoundEmpty() {
        currentCard = null;
        cardSubmitted = false;
        document.getElementById('vocabForm').classList.add('hidden');
        document.getElementById('vocabResultBox').classList.add('hidden');
        document.getElementById('vocabResultBox').innerHTML = '';
        document.getElementById('retryBadge').classList.add('hidden');
        document.getElementById('streakBadge').classList.add('hidden');
        if (appState.scope === 'learned' && appState.dateFilter.mode === 'all') {
          document.getElementById('wordDateBadge').textContent = '📚 已学词复习池';
          document.getElementById('queueInfo').textContent = '已学 0 词';
          document.getElementById('promptStage').innerHTML =
            '<div class="round-complete-box" style="background:var(--surface);border-color:var(--border);">' +
              '<div class="round-complete-title" style="color:var(--ink);">📚 还没有已学的单词</div>' +
              '<div style="font-size:13.5px;color:var(--ink-2);">先在「🎯 20词分组学新词」完成 1 组（或在速览里直接斩掉已熟词），这些词会自动进入你的复习池。</div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnGoGroupSprint">🎯 去 20 词分组学新词</button>' +
                '<button type="button" class="btn btn-sm" id="btnSwitchSmartScope">🔴 先刷遗忘与重灾区</button>' +
              '</div>' +
            '</div>';
          const goBtn = document.getElementById('btnGoGroupSprint');
          if (goBtn) goBtn.addEventListener('click', () => setVocabSubMode('group'));
          const swBtn = document.getElementById('btnSwitchSmartScope');
          if (swBtn) swBtn.addEventListener('click', () => {
            appState.scope = 'weak';
            saveState();
            applyHydratedUi();
            pickNextVocabCard(true);
          });
          return;
        }
        document.getElementById('wordDateBadge').textContent = '📅 ' + (dateRound.label || getDateFilterLabel());
        document.getElementById('queueInfo').textContent = '当前筛选 0 词';
        const stage = document.getElementById('promptStage');
        stage.innerHTML =
          '<div class="round-complete-box" style="background:var(--surface);border-color:var(--border);">' +
            '<div class="round-complete-title" style="color:var(--ink);">📭 当前日期筛选范围内没有待测词</div>' +
            '<div style="font-size:13.5px;color:var(--ink-2);">当前条件（<strong>' + esc(dateRound.label || getDateFilterLabel()) + '</strong>' + (appState.dateFilter.onlyUnmastered ? ' + 仅测未掌握 / 错词' : '') + '）下暂无符合条件的单词，可能均已掌握！</div>' +
            '<div class="btn-row">' +
              (appState.dateFilter.onlyUnmastered
                ? '<button type="button" class="btn btn-primary btn-sm" id="btnClearUnmasteredFilter">取消「仅测未掌握 / 错词」并重测全量</button>'
                : '') +
              '<button type="button" class="btn btn-sm" id="btnBackToAllDates">切回全部日期</button>' +
            '</div>' +
          '</div>';
        const clearBtn = document.getElementById('btnClearUnmasteredFilter');
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            appState.dateFilter.onlyUnmastered = false;
            markDirtyAndSync();
            syncDateRoundWithFilter(true);
          });
        }
        const backBtn = document.getElementById('btnBackToAllDates');
        if (backBtn) {
          backBtn.addEventListener('click', () => {
            appState.dateFilter.mode = 'all';
            markDirtyAndSync();
            syncDateRoundWithFilter(true);
          });
        }
      }

      function renderDateRoundComplete() {
        currentCard = null;
        cardSubmitted = false;
        document.getElementById('vocabForm').classList.add('hidden');
        document.getElementById('vocabResultBox').classList.add('hidden');
        document.getElementById('vocabResultBox').innerHTML = '';
        document.getElementById('retryBadge').classList.add('hidden');
        document.getElementById('streakBadge').classList.add('hidden');
        document.getElementById('wordDateBadge').textContent = '📅 ' + dateRound.label;
        document.getElementById('queueInfo').textContent = '🎉 本轮已全部拼对通关 (' + dateRound.sourceIds.length + '/' + dateRound.sourceIds.length + ')';

        const missedWords = [...dateRound.missedIds].map(id => wordById.get(id)).filter(Boolean);
        const total = dateRound.sourceIds.length;
        const firstPass = Math.max(0, total - missedWords.length);

        const stage = document.getElementById('promptStage');
        stage.innerHTML =
          '<div class="round-complete-box">' +
            '<div class="round-complete-title">🏆 本轮日期抽测全部通关！</div>' +
            '<div style="font-size:13.8px;color:var(--ink-2);">' +
              '测试范围：<strong>' + esc(dateRound.label) + '</strong> · 本轮共 <strong>' + total + '</strong> 词全部拼对过关！<br/>' +
              '一次通过：<strong>' + firstPass + '</strong> 词 · 错词回炉后过关：<strong>' + missedWords.length + '</strong> 词' +
            '</div>' +
            (missedWords.length
              ? '<div><div style="font-size:12.5px;font-weight:800;color:var(--crimson);margin-bottom:6px;">📌 本轮曾拼错/跳过的词（点击小喇叭可复听）：</div>' +
                  '<div class="round-missed-chips">' +
                    missedWords.map(w =>
                      '<span class="round-missed-chip">' +
                        '<span>' + esc(w.word) + '</span>' +
                        '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(w.speechText) + '" style="min-height:24px;padding:1px 6px;font-size:11px;">🔊</button>' +
                      '</span>'
                    ).join('') +
                  '</div>' +
                '</div>'
              : '<div style="font-size:13px;font-weight:700;color:var(--emerald);">✨ 零失误一次通关！</div>') +
            '<div class="btn-row" style="margin-top:4px;">' +
              '<button type="button" class="btn btn-primary" id="btnRetestDateRound">🔁 重测当前所选日期 (' + total + '词)</button>' +
              '<button type="button" class="btn btn-violet" id="btnRetestMissedRound"' + (missedWords.length ? '' : ' disabled') + '>🎯 仅重测刚才拼错的词 (' + missedWords.length + '词)</button>' +
            '</div>' +
          '</div>';

        const btnAll = document.getElementById('btnRetestDateRound');
        if (btnAll) {
          btnAll.addEventListener('click', () => {
            const freshPool = getDateFilteredPool();
            const sourceWords = freshPool.length ? freshPool : dateRound.sourceIds.map(id => wordById.get(id)).filter(Boolean);
            startDateRound(sourceWords, getDateFilterLabel());
            updateDateFilterUI();
            pickNextVocabCard(true);
          });
        }
        const btnMissed = document.getElementById('btnRetestMissedRound');
        if (btnMissed && missedWords.length) {
          btnMissed.addEventListener('click', () => {
            startDateRound(missedWords, dateRound.label + ' · 错词专攻');
            pickNextVocabCard(true);
          });
        }
      }

      // Smart Queue Picker
      function getPoolForScope() {
        const sc = appState.scope;
        let base;
        if (sc === 'learned') {
          base = VOCAB_DATA.filter(w => getWordStatus(w) !== 'new');
        } else if (sc === 'weak') {
          const pool = VOCAB_DATA.filter(w => {
            const st = getWordStatus(w);
            return st === 'starred' || st === 'forgotten';
          });
          base = pool.length ? pool : VOCAB_DATA;
        } else if (sc === 'new') {
          const pool = VOCAB_DATA.filter(w => getWordStatus(w) === 'new');
          base = pool.length ? pool : VOCAB_DATA;
        } else if (sc === 'notebook') {
          const nbIds = new Set(appState.notebookIds || []);
          const pool = VOCAB_DATA.filter(w => nbIds.has(w.id));
          base = pool.length ? pool : VOCAB_DATA;
        } else if (sc === 'confused') {
          const wMap = getConfusedWordWeightMap();
          if (wMap.size > 0) {
            base = VOCAB_DATA.filter(w => wMap.has(w.id));
          } else {
            const builtinIds = new Set();
            for (const key of Object.keys(PAIR_EXPLANATIONS)) {
              const parts = key.split('|');
              for (const p of parts) {
                const found = wordByLower.get(p);
                if (found) builtinIds.add(found.id);
              }
            }
            const builtinPool = VOCAB_DATA.filter(w => builtinIds.has(w.id));
            base = builtinPool.length ? builtinPool : VOCAB_DATA;
          }
        } else {
          base = VOCAB_DATA;
        }
        if (appState.dateFilter && appState.dateFilter.mode === 'all' && appState.dateFilter.onlyUnmastered) {
          const filtered = base.filter(isUnmasteredOrWrong);
          return filtered;
        }
        return base;
      }

      function getEffectiveWordTier(w) {
        if (!w || !w.id) return 'active';
        const ov = appState && appState.vocabTierOverrides && appState.vocabTierOverrides[w.id];
        if (ov && (ov.tier === 'reading' || ov.tier === 'active')) return ov.tier;
        return w.tier === 'reading' ? 'reading' : 'active';
      }

      function toggleWordTier(w) {
        if (!w || !w.id) return;
        if (!appState.vocabTierOverrides || typeof appState.vocabTierOverrides !== 'object') {
          appState.vocabTierOverrides = {};
        }
        const cur = getEffectiveWordTier(w);
        const next = cur === 'reading' ? 'active' : 'reading';
        appState.vocabTierOverrides[w.id] = { tier: next, updatedAt: Date.now() };
        markDirtyAndSync();
        refreshCardHeaderBadges(w);
        showToast(next === 'reading'
          ? '👁️ 已设为仅认读（后续只出「看英写中 / 同义替换」，免拼写）'
          : '✍️ 已设为产出词（后续包含「听音看意拼词」）');
      }

      function getPrimaryPosTag(posStr) {
        const s = String(posStr || '').toLowerCase();
        if (/\b(?:v|vt|vi)\./.test(s)) return 'v';
        if (/\badj\./.test(s)) return 'adj';
        if (/\badv\./.test(s)) return 'adv';
        if (/\bn\./.test(s)) return 'n';
        return 'other';
      }

      function extractWordSynonyms(w) {
        if (!w) return [];
        const base = String(w.word || '').toLowerCase().trim();
        const out = [];
        const seen = new Set([base]);
        const addRaw = (raw) => {
          const clean = String(raw || '').replace(/[（(][^）)]*[）)]/g, '').trim();
          if (!clean || clean.length < 2 || clean.length > 28) return;
          if (!/^[a-zA-Z][a-zA-Z\s-]*$/.test(clean)) return;
          const lk = clean.toLowerCase();
          if (seen.has(lk) || lk.includes(base) && lk.length <= base.length + 2) return;
          seen.add(lk);
          out.push(clean);
        };
        if (w.relations && Array.isArray(w.relations.synonyms)) {
          for (const s of w.relations.synonyms) addRaw(s);
        }
        const rel = String(w.related || '');
        const segs = rel.split(/[；;\n]/);
        for (const seg of segs) {
          const m = seg.match(/(?:同义替换|同义词|近义词|同义)[：:]\s*(.+)/);
          if (m) {
            for (const tok of m[1].split(/[,，\/、]/)) addRaw(tok);
          }
        }
        return out;
      }

      function buildSyn4Question(w) {
        const syns = extractWordSynonyms(w);
        if (!syns.length) return null;
        const deckSyns = syns.filter(s => wordByLower.has(s.toLowerCase()));
        const pickPool = deckSyns.length ? deckSyns : syns;
        const correct = pickPool[Math.floor(Math.random() * Math.min(pickPool.length, 4))];
        const targetPos = getPrimaryPosTag(w.pos);
        const exclude = new Set([String(w.word || '').toLowerCase(), ...syns.map(s => s.toLowerCase())]);
        if (w.relations && Array.isArray(w.relations.family)) {
          for (const f of w.relations.family) exclude.add(String(f || '').toLowerCase());
        }
        const samePosPool = [];
        const otherPool = [];
        for (const cand of VOCAB_DATA) {
          const cw = String(cand.word || '').trim();
          const cl = cw.toLowerCase();
          if (!cw || cw.includes(' ') || /^[A-Z]/.test(cw) || NON_PLURAL_CALENDAR_SET.has(cl) || exclude.has(cl) || cl.length < 3 || cl.length > 18) continue;
          if (getPrimaryPosTag(cand.pos) === targetPos) samePosPool.push(cw);
          else otherPool.push(cw);
        }
        const distractors = [];
        const used = new Set([correct.toLowerCase(), ...exclude]);
        const pickFrom = (arr) => {
          let tries = 0;
          while (distractors.length < 3 && arr.length && tries < 60) {
            tries++;
            const cand = arr[Math.floor(Math.random() * arr.length)];
            const cl = cand.toLowerCase();
            if (!used.has(cl)) {
              used.add(cl);
              distractors.push(cand);
            }
          }
        };
        pickFrom(samePosPool);
        if (distractors.length < 3) pickFrom(otherPool);
        if (distractors.length < 3) return null;
        const options = [correct, ...distractors];
        for (let i = options.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [options[i], options[j]] = [options[j], options[i]];
        }
        return { correct, options, allSyns: syns };
      }

      function pickQuestionType(w) {
        const tier = w ? getEffectiveWordTier(w) : 'active';
        if (tier === 'reading') {
          const hasSyn = Boolean(w && extractWordSynonyms(w).length > 0);
          if (hasSyn && Math.random() < 0.5) return 'syn4';
          return 'en2zh';
        }
        const et = appState.enabledTypes || {};
        const active = [];
        if (et.en2zh) active.push('en2zh');
        if (et.zh2en || et.listen) active.push('zh2en');
        const list = active.length ? active : ['en2zh', 'zh2en'];
        return list[Math.floor(Math.random() * list.length)];
      }

      function pickNextVocabCard(autoSpeakAllowed = false) {
        stopEnglishAudio();
        clearTimeout(retypeAdvanceTimer);
        clearTimeout(todayAutoNextTimer);
        cardStep++;
        cardSubmitted = false;
        hintLevel = 0;
        currentIsRetry = false;
        currentInflection = null;
        lastTodayRollback = null;
        lastMissedEn2Zh = null;

        if (isDueReviewActive()) {
          const dueSession = getDueSession();
          dueSession.queue = (dueSession.queue || []).filter(id => wordById.has(id));
          if (!dueSession.queue.length) {
            dueSession.stage = 'done';
            renderDueReviewUi();
            return;
          }
          const nextId = dueSession.queue[0];
          const w = wordById.get(nextId);
          if (!w) {
            dueSession.queue.shift();
            pickNextVocabCard(autoSpeakAllowed);
            return;
          }
          currentCard = w;
          currentIsRetry = (dueSession.missedIds || []).includes(nextId);
          document.getElementById('vocabForm').classList.remove('hidden');
          const rawAssigned = dueSession.qTypes && dueSession.qTypes[nextId];
          const assignedType = rawAssigned === 'listen' ? 'zh2en' : rawAssigned;
          if (getEffectiveWordTier(w) === 'reading') {
            const hasSyn = extractWordSynonyms(w).length > 0;
            currentQType = (assignedType === 'syn4' && hasSyn)
              ? 'syn4'
              : (assignedType === 'en2zh' ? 'en2zh' : ((hasSyn && Math.random() < 0.5) ? 'syn4' : 'en2zh'));
          } else {
            const et = appState.enabledTypes || {};
            const enabledList = [];
            if (et.en2zh) enabledList.push('en2zh');
            if (et.zh2en || et.listen) enabledList.push('zh2en');
            const qPool = enabledList.length ? enabledList : ['en2zh', 'zh2en'];
            currentQType = qPool.includes(assignedType) ? assignedType : qPool[Math.floor(Math.random() * qPool.length)];
          }
          dueSession.qTypes[nextId] = currentQType;
          currentInflection = currentQType === 'syn4' ? null : buildTodayInflection(w);
          renderVocabCard(autoSpeakAllowed);
          return;
        }

        if (vocabSubMode === 'due') {
          renderDueReviewUi(autoSpeakAllowed);
          return;
        }
        if (vocabSubMode === 'group' && !isGroupQuizActive()) {
          renderGroupSprintUi();
          return;
        }

        if (isGroupQuizActive()) {
          const gs = appState.groupSprint;
          const activeIds = getActiveGroupWordIds(gs);
          const activeSet = new Set(activeIds);
          const passedSet = new Set(gs.quizPassedIds || []);
          gs.quizQueue = (gs.quizQueue || []).filter(id => activeSet.has(id) && !passedSet.has(id));
          if (!gs.quizQueue.length) {
            const unpassed = activeIds.filter(id => !passedSet.has(id));
            if (!unpassed.length) {
              finalizeCurrentGroupMastery(gs);
              renderGroupSprintUi();
              return;
            }
            gs.quizQueue = shuffleWithFamilySpacing(unpassed);
          }
          const nextId = gs.quizQueue.shift();
          const w = wordById.get(nextId);
          if (!w) {
            pickNextVocabCard(autoSpeakAllowed);
            return;
          }
          currentCard = w;
          currentIsRetry = (gs.quizMissedIds || []).includes(nextId);
          document.getElementById('vocabForm').classList.remove('hidden');
          const assignedType = gs.quizQTypes && gs.quizQTypes[nextId];
          if (getEffectiveWordTier(w) === 'reading') {
            const hasSyn = extractWordSynonyms(w).length > 0;
            currentQType = (assignedType === 'syn4' && hasSyn)
              ? 'syn4'
              : (assignedType === 'en2zh' ? 'en2zh' : ((hasSyn && Math.random() < 0.5) ? 'syn4' : 'en2zh'));
          } else {
            currentQType = (assignedType === 'en2zh' || assignedType === 'zh2en')
              ? assignedType
              : (Math.random() < 0.5 ? 'en2zh' : 'zh2en');
          }
          gs.quizQTypes[nextId] = currentQType;
          markDirtyAndSync();
          renderVocabCard(autoSpeakAllowed);
          return;
        }

        if (isCheckpointTestActive()) {
          const gs = appState.groupSprint || normalizeGroupSprint(appState);
          gs.checkpointQueue = (gs.checkpointQueue || []).filter(id => wordById.has(id));
          if (!gs.checkpointQueue.length) {
            gs.checkpointStage = 'done';
            if (!(gs.checkpointPoolIds || []).length) gs.groupsSinceCheckpoint = 0;
            markDirtyAndSync();
            renderCheckpointUi();
            return;
          }
          const nextId = gs.checkpointQueue.shift();
          const w = wordById.get(nextId);
          if (!w) {
            pickNextVocabCard(autoSpeakAllowed);
            return;
          }
          currentCard = w;
          currentIsRetry = false;
          document.getElementById('vocabForm').classList.remove('hidden');
          const assignedType = gs.checkpointQTypes && gs.checkpointQTypes[nextId];
          if (getEffectiveWordTier(w) === 'reading') {
            const hasSyn = extractWordSynonyms(w).length > 0;
            currentQType = (assignedType === 'syn4' && hasSyn) ? 'syn4' : 'en2zh';
          } else {
            currentQType = (assignedType === 'en2zh' || assignedType === 'zh2en')
              ? assignedType
              : (Math.random() < 0.5 ? 'en2zh' : 'zh2en');
          }
          gs.checkpointQTypes[nextId] = currentQType;
          markDirtyAndSync();
          renderVocabCard(autoSpeakAllowed);
          return;
        }

        if (isTodayReviewActive()) {
          const tr = syncTodayReviewPool(appState);
          tr.queue = (tr.queue || []).filter(id => wordById.has(id) && !(tr.clearedIds || []).includes(id));
          if (!tr.queue.length) {
            tr.stage = (tr.clearedIds || []).length > 0 ? 'done' : 'overview';
            markDirtyAndSync();
            renderTodayReviewUi();
            return;
          }
          const prevCardId = currentCard ? currentCard.id : '';
          let candidates = tr.queue.filter(id => !recentTodayIds.includes(id));
          if (!candidates.length && tr.queue.length > 1 && prevCardId) {
            candidates = tr.queue.filter(id => id !== prevCardId);
          }
          if (!candidates.length) candidates = tr.queue;
          const nextId = candidates[Math.floor(Math.random() * candidates.length)];
          const w = wordById.get(nextId);
          if (!w) {
            tr.queue = tr.queue.filter(id => id !== nextId);
            pickNextVocabCard(autoSpeakAllowed);
            return;
          }
          recentTodayIds.push(nextId);
          const maxRecent = Math.min(5, Math.max(1, tr.queue.length - 1));
          while (recentTodayIds.length > maxRecent) recentTodayIds.shift();
          currentCard = w;
          const passed = Array.isArray(tr.passedTypes[nextId]) ? tr.passedTypes[nextId] : [];
          const targetN = getTodayTargetStages(tr, nextId);
          let typePool;
          if (getEffectiveWordTier(w) === 'reading') {
            const hasSyn = extractWordSynonyms(w).length > 0;
            typePool = hasSyn ? ['en2zh', 'syn4'].filter(t => !passed.includes(t)) : ['en2zh'];
            if (!typePool.length) typePool = ['en2zh'];
          } else {
            typePool = ['en2zh', 'zh2en', 'listen'].filter(t => !passed.includes(t));
            if (targetN === 2 && passed.length === 1) {
              typePool = passed.includes('en2zh') ? ['zh2en', 'listen'] : ['en2zh'];
            }
            if (!typePool.length) typePool = ['en2zh', 'zh2en', 'listen'];
          }
          currentQType = typePool[Math.floor(Math.random() * typePool.length)];
          currentInflection = currentQType === 'syn4' ? null : buildTodayInflection(w);
          currentIsRetry = passed.length === 0 && todayResetIds.has(nextId);
          document.getElementById('vocabForm').classList.remove('hidden');
          renderTodayReviewHeaderBar();
          markDirtyAndSync();
          renderVocabCard(autoSpeakAllowed);
          return;
        }

        if (dateRound.active) {
          if (dateRound.sourceIds.length === 0) {
            renderDateRoundEmpty();
            return;
          }
          if (dateRound.queue.length === 0) {
            dateRound.completed = true;
            renderDateRoundComplete();
            return;
          }
          const nextId = dateRound.queue.shift();
          const w = wordById.get(nextId);
          if (!w) {
            pickNextVocabCard(autoSpeakAllowed);
            return;
          }
          currentCard = w;
          currentIsRetry = dateRound.requeuedIds.has(nextId);
          document.getElementById('vocabForm').classList.remove('hidden');
          currentQType = pickQuestionType(w);
          renderVocabCard(autoSpeakAllowed);
          return;
        }

        // 1. Check due retry queue (only for focused weak/confused/notebook scopes; keep 'learned' & 'all' purely random)
        let currentRetryOffset = 3;
        if (appState.scope !== 'all' && appState.scope !== 'learned') {
          const dueIdx = retryQueue.findIndex(r => cardStep >= r.dueAt);
          if (dueIdx !== -1) {
            const dueItem = retryQueue.splice(dueIdx, 1)[0];
            const w = wordById.get(dueItem.id);
            if (w) {
              currentCard = w;
              currentIsRetry = true;
              currentRetryOffset = dueItem.offset || 3;
            }
          }
        }

        if (!currentIsRetry) {
          const pool = getPoolForScope();
          if (!pool.length) {
            renderDateRoundEmpty();
            return;
          }
          const filtered = pool.filter(w => !recentIds.includes(w.id));
          const candidates = filtered.length ? filtered : pool;

          if (appState.scope === 'all' || appState.scope === 'learned') {
            currentCard = candidates[Math.floor(Math.random() * candidates.length)];
          } else {
            const confusedMap = appState.scope === 'confused' ? getConfusedWordWeightMap() : null;
            let totalW = 0;
            const weights = candidates.map(w => {
              const stNow = getWordStatus(w);
              let wt;
              if (confusedMap && confusedMap.size > 0) {
                wt = confusedMap.get(w.id) || 1;
              } else if (stNow === 'mastered' && getWordStat(w).wrongStreak > 0) {
                wt = 6;
              } else {
                wt = STATUS_WEIGHTS[stNow] || 1;
              }
              totalW += wt;
              return wt;
            });
            let r = Math.random() * totalW;
            let chosen = candidates[0];
            for (let i = 0; i < candidates.length; i++) {
              r -= weights[i];
              if (r <= 0) { chosen = candidates[i]; break; }
            }
            currentCard = chosen;
          }
        }

        document.getElementById('vocabForm').classList.remove('hidden');
        recentIds.push(currentCard.id);
        if (recentIds.length > 10) recentIds.shift();

        currentQType = pickQuestionType(currentCard);
        renderVocabCard(autoSpeakAllowed, currentRetryOffset);
      }

      function refreshCardHeaderBadges(w) {
        const st = getWordStatus(w);
        const stBadge = document.getElementById('wordStatusBadge');
        if (stBadge) {
          stBadge.textContent = STATUS_LABELS[st];
          stBadge.className = 'status-badge st-' + st;
        }
        const tierBtn = document.getElementById('btnToggleWordTier');
        if (tierBtn && w) {
          const tier = getEffectiveWordTier(w);
          tierBtn.textContent = tier === 'reading' ? '👁️ 仅认读' : '✍️ 产出';
          tierBtn.className = 'tier-badge ' + (tier === 'reading' ? 'is-reading' : 'is-active');
          tierBtn.title = tier === 'reading'
            ? '当前：仅认读（免拼写，考看英写中/同义替换）。点击切换为产出拼写'
            : '当前：产出词（含拼写题）。点击切换为仅认读（免拼写）';
        }
        const dateBadge = document.getElementById('wordDateBadge');
        if (dateBadge) {
          dateBadge.textContent = '📅 ' + (w.date || '筑基档案');
        }
        const stat = getWordStat(w);
        const coolBadge = document.getElementById('coolingBadge');
        if (coolBadge) {
          coolBadge.className = 'cooling-badge hidden';
        }
        const streakBadge = document.getElementById('streakBadge');
        if (!streakBadge) return;
        streakBadge.classList.remove('is-warn');
        if (isGroupQuizActive() || isCheckpointTestActive() || isTodayReviewActive()) {
          streakBadge.classList.add('hidden');
        } else if (isDueReviewActive()) {
          if ((st === 'starred' || st === 'forgotten') && stat.streak > 0) {
            const targetLabel = st === 'starred' ? '脱离重灾区' : '晋级已掌握';
            streakBadge.textContent = '🔥 升级进度 ' + stat.streak + '/2（再对' + Math.max(0, 2 - stat.streak) + '次' + targetLabel + '）';
            streakBadge.classList.remove('hidden');
          } else if (st === 'mastered' && stat.wrongStreak > 0) {
            streakBadge.textContent = '🛡️ 待复核 (' + stat.wrongStreak + '/2) · 答对即稳固';
            streakBadge.classList.add('is-warn');
            streakBadge.classList.remove('hidden');
          } else {
            streakBadge.classList.add('hidden');
          }
        } else if (st === 'mastered' && stat.wrongStreak > 0) {
          streakBadge.textContent = '🛡️ 待复核 (' + stat.wrongStreak + '/2) · 答对即稳固';
          streakBadge.classList.add('is-warn');
          streakBadge.classList.remove('hidden');
        } else if (st !== 'mastered' && stat.streak > 0) {
          const targetRounds = st === 'new' ? 1 : 2;
          streakBadge.textContent = '🔥 恢复连对 ' + stat.streak + '/' + targetRounds;
          streakBadge.classList.remove('hidden');
        } else if (st === 'forgotten' && stat.totalWrong > 0) {
          streakBadge.textContent = '⚠️ 累计错 ' + stat.totalWrong + ' 次';
          streakBadge.classList.add('is-warn');
          streakBadge.classList.remove('hidden');
        } else {
          streakBadge.classList.add('hidden');
        }
      }

      let vocabZhMeaningMapCache = null;
      function hasVocabSynonymConflict(wordObj) {
        if (!wordObj) return false;
        if (wordObj.relations && Array.isArray(wordObj.relations.synonyms) && wordObj.relations.synonyms.length > 0) {
          return true;
        }
        if (!vocabZhMeaningMapCache) {
          vocabZhMeaningMapCache = new Map();
          for (const vw of VOCAB_DATA) {
            const rawM = String(vw.meaning || '').replace(/\b(?:n|v|vt|vi|adj|adv|prep|conj|pron|num|int|art|aux|modal|det)\.\s*/gi, '');
            const toks = rawM.split(/[；;，,、/\s]+/).map(t => t.replace(/[（()）\[\]]/g, '').trim()).filter(t => t.length >= 2);
            for (const tk of new Set(toks)) {
              vocabZhMeaningMapCache.set(tk, (vocabZhMeaningMapCache.get(tk) || 0) + 1);
            }
          }
        }
        const m = String(wordObj.meaning || '').replace(/\b(?:n|v|vt|vi|adj|adv|prep|conj|pron|num|int|art|aux|modal|det)\.\s*/gi, '');
        const myToks = m.split(/[；;，,、/\s]+/).map(t => t.replace(/[（()）\[\]]/g, '').trim()).filter(t => t.length >= 2);
        return myToks.some(tk => (vocabZhMeaningMapCache.get(tk) || 0) >= 2);
      }

      function renderVocabCard(autoSpeakAllowed, retryOffset = 3) {
        const w = currentCard;
        currentSyn4 = currentQType === 'syn4' ? buildSyn4Question(w) : null;
        if (currentQType === 'syn4' && !currentSyn4) currentQType = 'en2zh';
        const qMeta = {
          en2zh: { label: '题型 1 · 看英写中（阅读反应）', cls: 'qt-en2zh', ph: '请输入中文意思（或直接回车揭晓）...' },
          zh2en: { label: '题型 2 · 听音看意拼词', cls: 'qt-zh2en', ph: '听读音并结合中文释义拼写英文...' },
          listen: { label: '题型 2 · 听音看意拼词', cls: 'qt-zh2en', ph: '听读音并结合中文释义拼写英文...' },
          syn4: { label: '题型 3 · 语境同义替换', cls: 'qt-syn4', ph: '' }
        }[currentQType];

        const qBadge = document.getElementById('qTypeBadge');
        qBadge.textContent = qMeta.label;
        qBadge.className = 'qtype-badge ' + qMeta.cls;

        refreshCardHeaderBadges(w);

        const retryBadgeEl = document.getElementById('retryBadge');
        if (isGroupQuizActive()) {
          const gs = appState.groupSprint;
          const activeIds = getActiveGroupWordIds(gs);
          const passedCnt = (gs.quizPassedIds || []).length;
          if ((gs.quizMissedIds || []).includes(w.id)) {
            retryBadgeEl.textContent = '🔄 本组错词回炉';
          } else {
            retryBadgeEl.textContent = '🎯 ③ 随机中英验收';
          }
          retryBadgeEl.classList.remove('hidden');
          document.getElementById('queueInfo').textContent =
            '🎯 第 ' + gs.groupNum + ' 组 · 已过 ' + passedCnt + '/' + activeIds.length + ' 词 · 队列余 ' + ((gs.quizQueue || []).length + 1) + ' 词';
        } else if (isCheckpointTestActive()) {
          const gs = appState.groupSprint;
          const passedCnt = (gs.checkpointPassedIds || []).length;
          const demotedCnt = (gs.checkpointDemotedIds || []).length;
          const remCnt = (gs.checkpointQueue || []).length;
          const totalBatch = passedCnt + demotedCnt + remCnt + 1;
          retryBadgeEl.textContent = '🔥 5组回炉再测（连错2次移入遗忘）';
          retryBadgeEl.classList.remove('hidden');
          document.getElementById('queueInfo').textContent =
            '🔥 回炉再测 · 已测 ' + (passedCnt + demotedCnt) + '/' + totalBatch + ' · 队列余 ' + (remCnt + 1) + ' 词';
        } else if (isTodayReviewActive()) {
          const tr = appState.todayReview || defaultTodayReview();
          const passedCnt = Array.isArray(tr.passedTypes && tr.passedTypes[w.id])
            ? tr.passedTypes[w.id].length
            : Math.max(0, Math.min(2, Number((tr.progress && tr.progress[w.id]) || 0)));
          const targetN = getTodayTargetStages(tr, w.id);
          const qtNames = { en2zh: '看英写中', zh2en: '听音看意拼词', listen: '听音看意拼词', syn4: '同义替换' };
          retryBadgeEl.textContent = currentIsRetry
            ? ('🔄 错词升' + targetN + '关 · 进度 ' + passedCnt + '/' + targetN + ' · ' + qtNames[currentQType])
            : ('🎲 进度 ' + passedCnt + '/' + targetN + (targetN === 3 ? ' (错词3关)' : '') + ' · ' + qtNames[currentQType]);
          retryBadgeEl.classList.remove('hidden');
          const remCnt = (tr.queue || []).length;
          const clearedCnt = (tr.clearedIds || []).length;
          document.getElementById('queueInfo').textContent =
            '📅 今日巩固 · 剩余 ' + remCnt + ' 词 · 已清零 ' + clearedCnt + ' 词';
        } else if (isDueReviewActive()) {
          const dueSession = getDueSession();
          const passedCnt = (dueSession.passedIds || []).length;
          const totalBatch = dueSession.totalTarget || (passedCnt + (dueSession.queue || []).length);
          const lv = getWordStat(w).srsLevel || 0;
          const nextLv = Math.min(SRS_INTERVAL_DAYS.length, Math.max(1, lv + 1));
          const nextDays = SRS_INTERVAL_DAYS[nextLv - 1] || 30;
          retryBadgeEl.textContent = currentIsRetry
            ? '🔄 错词回炉 · 遗忘曲线重置'
            : ('⏰ 遗忘曲线 Lv.' + lv + ' → 答对后 ' + nextDays + ' 天再复习');
          retryBadgeEl.classList.remove('hidden');
          document.getElementById('queueInfo').textContent = dueSession.reviewScope === 'weak'
            ? ('🔴 重灾专攻 · 队列余 ' + (dueSession.queue || []).length + ' 词')
            : '';
        } else {
          retryBadgeEl.textContent = (dateRound.active && currentIsRetry) ? '🔄 本轮错词回炉' : ('🔄 阶梯重测（+' + retryOffset + '题）');
          retryBadgeEl.classList.toggle('hidden', !currentIsRetry);
          document.getElementById('queueInfo').textContent = dateRound.active
            ? ('📅 ' + dateRound.label + ' · 已过 ' + dateRound.passedIds.size + '/' + dateRound.sourceIds.length + ' 词 · 队列余 ' + (dateRound.queue.length + 1) + ' 词')
            : ('第 ' + cardStep + ' 题 · 错题插队 ' + retryQueue.length);
        }
        const quickSettingsBtn = document.getElementById('btnCardQuickSettings');
        const quickOverviewBtn = document.getElementById('btnCardQuickOverview');
        const showQuickIcons = isDueReviewActive() || isGroupQuizActive();
        if (quickSettingsBtn) quickSettingsBtn.classList.toggle('hidden', !showQuickIcons);
        if (quickOverviewBtn) {
          quickOverviewBtn.classList.toggle('hidden', !isGroupQuizActive());
          if (isGroupQuizActive()) quickOverviewBtn.title = '返回本组词表';
        }

        const activeForm = currentInflection ? currentInflection.form : w.word;
        const activeSpeech = currentInflection ? currentInflection.speechText : w.speechText;
        const inflectBadgeHtml = currentInflection
          ? '<div class="tr-inflect-badge">⏱ ' + esc(currentInflection.label) + '</div>'
          : '';
        const stage = document.getElementById('promptStage');
        const synZone = document.getElementById('vocabSynChoiceZone');
        if (currentQType === 'syn4' && currentSyn4) {
          const exEn = String(w.example_en || '').trim();
          const exHtml = exEn
            ? '<div class="syn4-ex-box">' + highlightExampleTarget(exEn, w.word) + '</div>'
            : '';
          stage.innerHTML =
            '<div class="prompt-word">' + esc(w.word) + '</div>' +
            '<div class="prompt-pos">' + esc(w.pos) + '</div>' +
            exHtml +
            '<div class="audio-row" style="margin-top:10px;">' +
              '<button type="button" class="audio-btn" id="btnSpeakMain" data-speak="' + esc(activeSpeech) + '" data-speak-repeat="1">🔊 朗读发音</button>' +
              '<button type="button" class="audio-btn" id="btnToggleAutoSpeak">' + (autoSpeakVocab ? '🔊 自动读音：开' : '🔇 自动读音：关') + '</button>' +
            '</div>';
          if (synZone) {
            synZone.innerHTML = currentSyn4.options.map(opt =>
              '<button type="button" class="choice-btn" data-syn4="' + esc(opt) + '">' + esc(opt) + '</button>'
            ).join('');
            synZone.classList.remove('hidden');
          }
        } else if (currentQType === 'en2zh') {
          if (synZone) { synZone.classList.add('hidden'); synZone.innerHTML = ''; }
          stage.innerHTML =
            '<div class="prompt-word">' + esc(activeForm) + '</div>' +
            '<div class="prompt-pos">' + esc(w.pos) + '</div>' +
            inflectBadgeHtml +
            '<div class="audio-row">' +
              '<button type="button" class="audio-btn" id="btnSpeakMain" data-speak="' + esc(activeSpeech) + '" data-speak-repeat="1">🔊 朗读发音</button>' +
              '<button type="button" class="audio-btn" id="btnSpeakSlow" data-speak="' + esc(activeSpeech) + '" data-speak-rate="0.75" data-speak-repeat="1">🐢 0.75x 慢速</button>' +
              '<button type="button" class="audio-btn" id="btnToggleAutoSpeak">' + (autoSpeakVocab ? '🔊 自动读音：开' : '🔇 自动读音：关') + '</button>' +
            '</div>' +
            '<div id="hintContainer"></div>';
        } else {
          const maskedMeaning = currentInflection
            ? maskMeaningForZh2En(maskMeaningForZh2En(w.meaning, w), { ...w, word: activeForm, accepted: currentInflection.accepted })
            : maskMeaningForZh2En(w.meaning, w);
          const hasLeadingPos = /^(?:n|v|vt|vi|adj|adv|prep|conj|pron|num|int|art|aux|modal|det)\./i.test(String(maskedMeaning || '').trim());
          stage.innerHTML =
            '<div class="prompt-pos-row">' + (hasLeadingPos ? '' : '<span class="prompt-pos" style="margin:0;">' + esc(w.pos) + '</span>') + '<span class="accent-mini-tag">[' + (appState.accent === 'en-GB' ? '英音' : '美音') + ']</span></div>' +
            (currentInflection ? '<div class="tr-inflect-badge">⏱ 请拼写：' + esc(currentInflection.label) + '</div>' : '') +
            '<div class="prompt-meaning">' + formatMeaningHtml(esc(maskedMeaning)) + '</div>' +
            '<div class="audio-row">' +
              '<button type="button" class="audio-btn hero-audio" id="btnSpeakMain" data-speak="' + esc(activeSpeech) + '" data-speak-repeat="2">🔊 <span class="mob-hide">播放</span>读<span class="mob-hide">音 (</span>2遍<span class="mob-hide">)</span></button>' +
              '<button type="button" class="audio-btn" id="btnSpeakOnce" data-speak="' + esc(activeSpeech) + '" data-speak-repeat="1">🔁 <span class="mob-hide">重播 </span>1<span class="mob-hide"> </span>遍</button>' +
              '<button type="button" class="audio-btn" id="btnSpeakSlow" data-speak="' + esc(activeSpeech) + '" data-speak-rate="0.75" data-speak-repeat="1">🐢 0.75x<span class="mob-hide"> 慢速</span></button>' +
              '<button type="button" class="audio-btn" id="btnToggleAutoSpeak">' + (autoSpeakVocab ? '🔊 自动读音：开' : '🔇 自动读音：关') + '</button>' +
            '</div>' +
            '<div id="hintContainer"></div>';
        }

        const btnMain = document.getElementById('btnSpeakMain');

        const calloutBar = document.getElementById('inflectCalloutBar');
        if (calloutBar) {
          if (currentInflection && currentQType !== 'en2zh') {
            calloutBar.textContent = '⏱ 本题要求拼写：' + currentInflection.label + '（请勿直接填原形）';
            calloutBar.classList.remove('hidden');
          } else {
            calloutBar.textContent = '';
            calloutBar.classList.add('hidden');
          }
        }
        if (currentQType !== 'en2zh') {
          const hc = document.getElementById('hintContainer');
          if (hc) {
            if ((isTodayReviewActive() && appState.todayReview && appState.todayReview.firstLetterHint) || (isDueReviewActive() && getDueSession().firstLetterHint)) {
              hc.innerHTML = '<div class="hint-box">💡 防撞词提示：' + esc(buildWordHint(activeForm, 1)) + '</div>';
            } else {
              const phraseHint = buildPhraseSkeletonHint(activeForm);
              if (phraseHint) {
                hc.innerHTML = '<div class="hint-box">💡 短语防撞词：' + esc(phraseHint) + '</div>';
              }
            }
          }
        }

        const inp = document.getElementById('vocabInput');
        inp.value = '';
        inp.placeholder = (currentInflection && currentQType !== 'en2zh')
          ? ('请按「' + currentInflection.label + '」拼写英文...')
          : qMeta.ph;
        inp.disabled = false;

        const synBar = document.getElementById('synonymHintBar');
        if (synBar) {
          synBar.textContent = '';
          synBar.classList.add('hidden');
        }

        if (currentQType === 'syn4') {
          document.getElementById('vocabForm').classList.add('hidden');
        } else {
          document.getElementById('vocabForm').classList.remove('hidden');
          if (synZone) { synZone.classList.add('hidden'); synZone.innerHTML = ''; }
        }
        const _hintBtn = document.getElementById('btnHint');
        if (_hintBtn) {
          _hintBtn.classList.remove('hidden');
          _hintBtn.disabled = false;
          _hintBtn.textContent = currentQType === 'en2zh' ? '💡 提示（搭配 / 例句）' : '💡 提示首字母与词长';
        }
        const groupSlashBtn = document.getElementById('btnGroupSlashCard');
        if (groupSlashBtn) {
          disarmSlashButton(groupSlashBtn, '⚡ 太熟斩词');
          groupSlashBtn.classList.toggle('hidden', !isGroupQuizActive());
        }
        const todayQuickBtn = document.getElementById('btnTodayQuickClear');
        if (todayQuickBtn) {
          todayQuickBtn.classList.toggle('hidden', !isTodayReviewActive());
        }
        document.getElementById('preSubmitRow').classList.remove('hidden');
        document.getElementById('vocabResultBox').classList.add('hidden');
        document.getElementById('vocabResultBox').innerHTML = '';

        preloadEnglishAudio(activeSpeech);
        if (isDueReviewActive()) {
          const nextDueId = (getDueSession().queue || [])[1];
          const nextDueWord = nextDueId ? wordById.get(nextDueId) : null;
          if (nextDueWord && nextDueWord.speechText) preloadEnglishAudio(nextDueWord.speechText);
        } else if (isGroupQuizActive()) {
          const nextGrpId = (appState.groupSprint && appState.groupSprint.quizQueue || [])[0];
          const nextGrpWord = nextGrpId ? wordById.get(nextGrpId) : null;
          if (nextGrpWord && nextGrpWord.speechText) preloadEnglishAudio(nextGrpWord.speechText);
        }

        const btnAutoToggle = document.getElementById('btnToggleAutoSpeak');
        if (btnAutoToggle) btnAutoToggle.addEventListener('click', toggleAutoSpeakVocab);

        if (autoSpeakAllowed && autoSpeakVocab && hasVocabSynonymConflict(w)) {
          playEnglishAudio(activeSpeech, { repeat: currentQType === 'en2zh' ? 1 : 2, btn: btnMain, isAuto: true });
        }

        if (window.innerWidth > 720) inp.focus();
      }

      function enqueueRetry(w, offset = 3) {
        const exists = retryQueue.find(r => r.id === w.id);
        if (exists) {
          exists.dueAt = cardStep + offset;
          exists.offset = offset;
        } else {
          retryQueue.push({ id: w.id, dueAt: cardStep + offset, offset });
        }
        return offset;
      }

      function applyMasteryOutcome(w, { isCorrect, isSpelling, usedHint = false, softMiss = false, minorSlip = false }) {
        const prevStatus = getWordStatus(w);
        const prevStat = getWordStat(w);
        lastAttemptRollback = { wordId: w.id, prevStatus, prevStat: { ...prevStat } };

        const stat = { ...prevStat };
        let nextStatus = prevStatus;
        let transitionType = null;
        let transitionMsg = '';
        const allowQueueRetry = !isDueReviewActive() && appState.scope !== 'all' && appState.scope !== 'learned';
        let retryOffset = allowQueueRetry ? 3 : 0;

        if (isCorrect) {
          const wasMasteredWarn = prevStatus === 'mastered' && prevStat.wrongStreak > 0;
          stat.streak += 1;
          stat.wrongStreak = 0;
          stat.coolingUntil = 0;
          if (isSpelling) {
            stat.spellStreak += 1;
            stat.spellPassed += 1;
          } else {
            stat.en2zhPassed += 1;
          }

          if (prevStatus === 'starred' && !usedHint && stat.streak >= 2) {
            nextStatus = 'forgotten';
            stat.streak = 0;
            stat.spellStreak = 0;
            stat.en2zhPassed = 0;
            stat.spellPassed = 0;
            stat.retryStep = 0;
            transitionType = 'promote';
            transitionMsg = '🎉 连对 2 次！已移出 ☆重灾区 → 🔴 高频遗忘';
          } else if (prevStatus === 'forgotten' && !usedHint && stat.streak >= 2) {
            nextStatus = 'mastered';
            stat.streak = 0;
            stat.spellStreak = 0;
            stat.en2zhPassed = 0;
            stat.spellPassed = 0;
            stat.retryStep = 0;
            stat.totalWrong = 0;
            transitionType = 'promote';
            transitionMsg = '🏆 连对 2 次！已移出 🔴 高频遗忘 → 🟢 已掌握！';
          } else if (!usedHint && (prevStatus === 'starred' || prevStatus === 'forgotten') && stat.streak === 1) {
            transitionType = 'promote_step';
            transitionMsg = prevStatus === 'starred'
              ? '🔥 升级进度 1/2：再无提示答对 1 次即可脱离 ☆重灾区 → 🔴 遗忘'
              : '🔥 升级进度 1/2：再无提示答对 1 次即可晋级 🟢 已掌握';
          } else if (prevStatus === 'new' && stat.streak >= 1) {
            nextStatus = 'mastered';
            stat.streak = 0;
            stat.spellStreak = 0;
            stat.en2zhPassed = 0;
            stat.spellPassed = 0;
            stat.retryStep = 0;
            stat.totalWrong = 0;
            transitionType = 'promote';
            transitionMsg = '✅ 已掌握该词 → 🟢 已掌握';
          } else if (wasMasteredWarn) {
            stat.retryStep = 0;
            if (stat.totalWrong <= 1) stat.totalWrong = 0;
            transitionType = 'recover';
            transitionMsg = '✅ 复核通过！已解除预警，稳固保留 🟢 已掌握';
          }
        } else if (softMiss) {
          retryOffset = allowQueueRetry ? enqueueRetry(w, getRetryOffset(1)) : 0;
          transitionType = 'soft';
          transitionMsg = allowQueueRetry
            ? '🛡️ 近义表达已保护：未计入重灾区惩罚，+' + retryOffset + '题后随机巩固目标词「' + w.word + '」'
            : '🛡️ 近义表达已保护：未计入重灾区惩罚';
        } else if (prevStatus === 'mastered' && minorSlip) {
          retryOffset = allowQueueRetry ? enqueueRetry(w, getRetryOffset(1)) : 0;
          transitionType = 'minor_protect';
          transitionMsg = allowQueueRetry
            ? '🛡️ 轻微手误保护：保留 🟢 已掌握（不计入遗忘，+' + retryOffset + '题后顺手巩固）'
            : '🛡️ 轻微手误保护：保留 🟢 已掌握（不计入遗忘）';
        } else {
          stat.streak = 0;
          stat.spellStreak = 0;
          stat.en2zhPassed = 0;
          stat.spellPassed = 0;
          stat.coolingUntil = 0;
          stat.retryStep += 1;
          stat.wrongStreak += 1;
          stat.totalWrong += 1;

          if (prevStatus === 'mastered') {
            if (stat.wrongStreak < 2) {
              retryOffset = allowQueueRetry ? enqueueRetry(w, getRetryOffset(1)) : 0;
              transitionType = 'mastered_warn';
              transitionMsg = allowQueueRetry
                ? '🛡️ 首次失误缓冲：暂保留 🟢 已掌握（+' + retryOffset + '题后随机复核，连错 2 次才退回遗忘）'
                : '🛡️ 首次失误缓冲：暂保留 🟢 已掌握（连错 2 次才自动移入遗忘）';
            } else {
              nextStatus = 'forgotten';
              retryOffset = allowQueueRetry ? enqueueRetry(w, getRetryOffset(stat.retryStep)) : 0;
              transitionType = 'demote';
              transitionMsg = allowQueueRetry
                ? '⬇️ 已掌握词连续失误 ' + stat.wrongStreak + ' 次，已退回 🔴 高频遗忘（+' + retryOffset + '题后阶梯重测）'
                : '🔴 已掌握词连续失误 ' + stat.wrongStreak + ' 次，已移入 🔴 遗忘（复习仍随机抽，可点「遗忘与重灾区」专攻）';
            }
          } else {
            retryOffset = allowQueueRetry ? enqueueRetry(w, getRetryOffset(stat.retryStep)) : 0;
            if (prevStatus === 'new') {
              nextStatus = 'forgotten';
              transitionType = 'demote';
              transitionMsg = allowQueueRetry
                ? '⬇️ 未学词未答对，已记入 🔴 高频遗忘（+' + retryOffset + '题后阶梯重测）'
                : '🔴 未学词未答对，已移入 🔴 遗忘（可点「遗忘与重灾区」专攻）';
            } else if (prevStatus === 'forgotten' && (stat.wrongStreak >= 2 || stat.totalWrong >= 3)) {
              nextStatus = 'starred';
              transitionType = 'escalate';
              transitionMsg = '🚨 多次遗忘（累计错 ' + stat.totalWrong + ' 次），已升级至 🔴 ☆重灾区！';
            }
          }
        }

        saveWordStat(w, stat);
        if (isCorrect) {
          recordWordSrsOutcome(w, true, { isNewLearn: prevStatus === 'new', usedHint });
        } else if (!softMiss && !(prevStatus === 'mastered' && minorSlip)) {
          recordWordSrsOutcome(w, false);
        }
        if (nextStatus !== prevStatus) {
          setWordStatus(w, nextStatus);
        } else {
          markDirtyAndSync();
          updateKPIs();
          updateScopeCounts();
        }
        return { prevStatus, nextStatus, transitionType, transitionMsg, retryOffset };
      }

      function formatStatusSummary({ lead = '', outcome = null, retryLabel = '', showRetry = false }) {
        let statusChange = '';
        if (outcome && outcome.transitionType === 'demote') {
          statusChange = '降级为 🔴 高频遗忘';
        } else if (outcome && outcome.transitionType === 'mastered_warn') {
          statusChange = '🛡️ 首次失误缓冲（暂保留 🟢 已掌握，连错2次才入遗忘）';
        } else if (outcome && outcome.transitionType === 'minor_protect') {
          statusChange = '🛡️ 轻微手误保护（保留 🟢 已掌握，不计入遗忘）';
        } else if (outcome && outcome.transitionType === 'recover') {
          statusChange = '✅ 复核通过 · 稳固保留 🟢 已掌握';
        } else if (outcome && outcome.transitionType === 'escalate') {
          statusChange = '升级至 🔴 ☆重灾区';
        } else if (outcome && outcome.transitionType === 'promote') {
          statusChange = outcome.nextStatus === 'forgotten' ? '移出重灾区 → 🔴 高频遗忘' : '🏆 已晋升 🟢 已掌握';
        }

        let summary = lead;
        const effectiveRetry = (outcome && outcome.retryOffset && !dateRound.active && !isGroupQuizActive())
          ? ('+' + outcome.retryOffset + '题后阶梯重测')
          : retryLabel;
        if (statusChange && showRetry && effectiveRetry) {
          summary += ' · ' + statusChange + '（' + effectiveRetry + '）';
        } else if (statusChange) {
          summary += ' · ' + statusChange;
        } else if (showRetry && effectiveRetry) {
          summary += ' · ' + effectiveRetry;
        }
        return summary;
      }

      function buildCompactStatusBanner({ tone = 'info', lead = '', rightText = '', outcome = null, retryLabel = '', showRetry = false }) {
        const summary = formatStatusSummary({ lead, outcome, retryLabel, showRetry });
        const cls = tone === 'ok'
          ? 'verdict-ok'
          : (tone === 'err' ? 'verdict-err' : 'verdict-info');
        const rightSpan = rightText ? '<span>' + esc(rightText) + '</span>' : '';
        return '<div class="verdict-banner ' + cls + '"><span>' + esc(summary) + '</span>' + rightSpan + '</div>';
      }

      function buildMistakeCompareCard({ statusText = '', reasonText = '', userText = '', diffHtml = '', isChinese = false }) {
        const hasBody = Boolean(userText || diffHtml);
        let bodyHtml = '';
        if (hasBody) {
          if (isChinese) {
            bodyHtml =
              '<div class="mistake-compare-body">' +
                '<div class="mistake-pair-item"><span class="mistake-pair-lbl">你的回答：</span><span class="mistake-user-val">' + esc(userText) + '</span></div>' +
              '</div>';
          } else {
            bodyHtml =
              '<div class="mistake-compare-body">' +
                (userText ? '<div class="mistake-pair-item"><span class="mistake-pair-lbl">你的输入：</span><code class="mistake-user-val">' + esc(userText) + '</code></div>' : '') +
                (diffHtml ? '<div class="mistake-pair-item"><span class="mistake-pair-lbl">逐字母对比：</span><span class="diff-stream">' + diffHtml + '</span></div>' : '') +
              '</div>';
          }
        }
        return '<div class="mistake-compare-card">' +
          '<div class="mistake-head">' +
            '<span class="mistake-status">' + esc(statusText) + '</span>' +
            (reasonText ? '<span class="mistake-reason">' + esc(reasonText) + '</span>' : '') +
          '</div>' +
          bodyHtml +
        '</div>';
      }

      function recordAttempt(isCorrect, wordId) {
        ensureTodayCounters();
        if (!appState.todayWordOutcomes || typeof appState.todayWordOutcomes !== 'object') {
          appState.todayWordOutcomes = {};
        }
        const key = wordId !== undefined && wordId !== null ? String(wordId).trim() : '';
        if (key) {
          if (Object.prototype.hasOwnProperty.call(appState.todayWordOutcomes, key)) {
            return;
          }
          appState.todayWordOutcomes[key] = Boolean(isCorrect);
          const vals = Object.values(appState.todayWordOutcomes);
          appState.todayDone = vals.length;
          appState.todayRight = vals.filter(Boolean).length;
        } else {
          appState.todayDone++;
          if (isCorrect) appState.todayRight++;
        }
        markDirtyAndSync();
        updateKPIs();
      }

      function bindExplainCardHandlers(container) {
        if (!container) return;
        container.querySelectorAll('[data-copy-explain]').forEach(btn => {
          btn.addEventListener('click', () => {
            const card = btn.closest('.explain-card');
            const prompt = card ? card.getAttribute('data-ai-prompt') : '';
            if (prompt) copyTextSafely(prompt, '🤖 AI 深度辨析讲解指令');
          });
        });
      }

      const CURATED_WORD_USAGE = {
        adapt: 'adapt to + n./doing（适应……，勿混 adopt 采取）',
        adopt: '及物动词：直接加宾语（adopt a policy / eco-friendly lifestyles）',
        affect: '及物动词：直接加宾语，不加 on（affect health）',
        allocate: 'allocate A to B（把 A 分配给 B）',
        associate: 'associate A with B / be associated with（与……相关联）',
        attribute: 'attribute A to B / be attributable to（归因于）',
        benefit: 'v. benefit from + n.（受益于）；n. benefit of / to',
        compel: 'compel sb. to do（强迫某人做某事）',
        consist: 'consist of + n.（由……组成，无被动语态）',
        contribute: 'contribute to + n./doing（有助于/导致，to 为介词）',
        depend: 'depend on + n./doing（取决于/依赖）',
        devote: 'devote A to + n./doing（把 A 投入到，to 为介词）',
        engage: 'engage in + n./doing（参与）；engage with（互动）',
        focus: 'focus on + n./doing（集中于）',
        impose: 'impose A on B（把 A 强加于/征收于 B）',
        inflict: 'inflict damage/harm on B（对 B 造成破坏）',
        interact: 'interact with sb.（与某人互动）',
        lead: 'lead to + n./doing（导致，to 为介词，不是 to do）',
        prevent: 'prevent sb. from doing（阻止某人做某事）',
        rely: 'rely on + n./doing（依赖，副词常放后：rely heavily on）',
        result: 'result in（导致结果）；result from（源自原因）',
        suffer: 'suffer from + n.（遭受疾病/困难）',
        admit: 'admit doing / that...（承认做过某事）',
        avoid: 'avoid + n./doing（避免做某事，不接 to do）',
        consider: 'consider doing / consider A as B（考虑做某事）',
        delay: 'delay + n./doing（推迟做某事）',
        suggest: 'suggest doing / that sb. (should) do（不接 sb. to do）',
        available: 'be available to sb. / for sth.（可获得；有空）',
        aware: 'be aware of + n.（意识到）',
        capable: 'be capable of + n./doing（有能力做某事）',
        conducive: 'be conducive to + n./doing（有助于，to 为介词）',
        detrimental: 'be detrimental to + n./doing（对……有害）',
        prone: 'be prone to + n./doing（易于/倾向于）',
        responsible: 'be responsible for + n./doing（对……负责）',
        sensitive: 'be sensitive to + n.（对……敏感）',
        suitable: 'be suitable for + n./doing（适合于）',
        superior: 'be superior to + n.（优于，不用 than）',
        vulnerable: 'be vulnerable to + n.（易受……伤害）',
        access: '不可数 [U]：have access to + n.（不加 a/an 和 -s）',
        advice: '不可数 [U]：a piece of advice（不加 a/an 和 -s）',
        equipment: '不可数 [U]：不加 a/an 和 -s',
        evidence: '不可数 [U]：不加 a/an 和 -s',
        information: '不可数 [U]：不加 a/an 和 -s',
        progress: '不可数 [U]：make progress in（不加 a/an 和 -s）',
        accommodation: '不可数 [U]：不加 -s（英式常作不可数）',
        impact: 'have an impact on + n.（对……有影响）',
        effect: 'have an effect on + n.（对……有影响）',
        demand: 'demand for + n.（对……的需求）',
        lack: 'n. a lack of + n.；v. 直接加宾语（不加 of）',
        emphasis: 'put emphasis on + n.（重视/强调）',
        research: '不可数 [U]：research into / on + n.'
      };

      let usageExamplesMap = {};
      if (typeof fetch === 'function' && /^https?:$/i.test(location.protocol)) {
        fetch('./data/usage-examples.json')
          .then(r => (r && r.ok) ? r.json() : null)
          .then(d => {
            if (d && typeof d === 'object' && !Array.isArray(d)) usageExamplesMap = d;
          })
          .catch(() => {});
      }

      function buildExampleSectionHtml(w, opts = {}) {
        if (!w) return '';
        const lk = String(w.word || '').toLowerCase().trim();
        const items = Array.isArray(usageExamplesMap[lk]) ? usageExamplesMap[lk].filter(it => it && it.en) : [];
        if (items.length) {
          const rows = items.map(it =>
            '<div class="usage-ex-item">' +
              '<div>' +
                (it.tag ? '<span class="usage-ex-tag">' + esc(it.tag) + '</span>' : '') +
                '<span>' + highlightExampleTarget(it.en, w.word) + '</span> ' +
                '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(it.en) + '" style="min-height:26px;padding:1px 7px;font-size:12px;">🔊</button>' +
              '</div>' +
              (it.zh ? '<div style="color:var(--muted);font-size:13px;">' + esc(it.zh) + '</div>' : '') +
            '</div>'
          ).join('');
          return '<div class="det-line" style="align-items:flex-start;"><span class="det-tag tag-ex">📝 例句</span><div class="usage-ex-list">' + rows + '</div></div>';
        }
        if (!w.example_en) return '';
        const btnAttr = opts.speakBtnId ? ' id="' + esc(opts.speakBtnId) + '"' : '';
        return '<div class="det-line"><span class="det-tag tag-ex">📝 例句</span><div><div>' + highlightExampleTarget(w.example_en, w.word) + ' <button type="button" class="audio-btn btn-sm"' + btnAttr + ' data-speak="' + esc(w.example_en) + '" style="min-height:28px;padding:2px 8px;font-size:12px;">🔊</button></div><div style="color:var(--muted);font-size:13px;">' + esc(w.example_zh || '') + '</div></div></div>';
      }

      function deriveWordUsageGuide(w) {
        if (!w || !w.word) return '';
        const lk = String(w.word).toLowerCase().trim();
        if (CURATED_WORD_USAGE[lk]) return CURATED_WORD_USAGE[lk];
        const rel = String(w.related || '');
        const meaning = String(w.meaning || '');
        const pos = String(w.pos || '').toLowerCase();
        const col = String(w.collocation || '');
        const tips = [];
        const safeLk = lk.replace(/[.*+?^()|[\]\\{}]/g, '\\$&');
        const prepMatch = col.match(new RegExp('\\b' + safeLk + '\\s+(to|on|in|for|of|with|from|at|by|into|about)\\b', 'i'));
        if (prepMatch) tips.push('常配介词 ' + prepMatch[1].toLowerCase() + '（' + lk + ' ' + prepMatch[1].toLowerCase() + '）');
        if (/\[C\s*\/\s*U\]|\[U\s*\/\s*C\]/i.test(rel)) tips.push('可数/不可数 [C/U]');
        else if (/\[U\]/i.test(rel) && !/\[C\]/i.test(rel)) tips.push('不可数名词：不加 a/an 和 -s');
        else if (/\[C\]/i.test(rel) && !/\[U\]/i.test(rel)) tips.push('可数名词：单数加 a/an，泛指加 -s');
        const gramSeg = rel.split(/[；;｜|]/).map(s => s.trim()).find(s => /^语法[：:]/.test(s));
        if (gramSeg) {
          const gramBody = gramSeg.replace(/^语法[：:]/, '').trim();
          const parenMatch = gramBody.match(/[（(]([^（）()]+)[）)]/);
          if (parenMatch && parenMatch[1]) {
            const inner = parenMatch[1].trim();
            if (inner && /[a-zA-Z]/.test(inner)) tips.push('结构：' + inner);
          }
        }
        if (!tips.some(t => t.indexOf('结构：') === 0)) {
          const mPat = meaning.match(/[（(]\s*(\+\s*[^（）()]+)[）)]/);
          if (mPat && mPat[1]) tips.push('结构：' + lk + ' ' + mPat[1].trim());
        }
        if (!tips.length) {
          if (/\badv\./.test(pos)) tips.push('副词：放实义动词前、be/助动词后，或句首修饰整句');
          else if (/\badj\./.test(pos)) tips.push('形容词：放名词前作定语，或 be/become 后作表语');
          else if (/\bv\./.test(pos)) {
            if (/\[VN\]|\[V n\]/i.test(rel)) tips.push('及物动词：直接加宾语（不乱加介词）');
            else tips.push('动词：放主语后作谓语，注意第三人称单数与时态');
          } else if (/\bn\./.test(pos)) tips.push('名词：可作主语或宾语，注意单复数与冠词 a/an/the');
        }
        return tips.join(' · ');
      }

      const LINKABLE_REL_LABEL_RE = /^(词形|同义词|近义词|同义替换|近义替换|同义表达|近义表达|同义|近义|反义词|反义|派生|易混|易混词|形近|形近词|形近辨析|形近区分|形近对比|形近提醒|对比|辨析|区分|同类词|关联|关联词|关联同根词|同根|美式拼写|英式拼写|美式对应|美拼|复数|名词|动词|形容词|副词|过去式|常见变体)$/;
      const REL_NON_LINK_STOPWORDS = new Set([
        'n','v','vt','vi','adj','adv','prep','conj','pron','pl','sg','sb','sth',
        'to','of','in','on','for','with','from','by','at','into','onto','about',
        'over','under','up','down','out','off','a','an','the','do','doing','done',
        'be','being','been','or','and','as','vs','etc','eg','ie','us','uk','c','u'
      ]);

      function linkifyRelTermsHtml(rawText, selfLower) {
        const text = String(rawText || '');
        const tokenRe = /[A-Za-z][A-Za-z'-]*/g;
        let out = '';
        let lastIdx = 0;
        let m;
        while ((m = tokenRe.exec(text)) !== null) {
          out += esc(text.slice(lastIdx, m.index));
          const tok = m[0];
          const low = tok.toLowerCase();
          if (low.length <= 1 || REL_NON_LINK_STOPWORDS.has(low) || low === selfLower) {
            out += esc(tok);
          } else {
            let target = wordByLower.get(low) || null;
            if (!target) {
              const stems = [];
              if (low.endsWith('es') && low.length > 4) stems.push(low.slice(0, -2));
              if (low.endsWith('s') && !low.endsWith('ss') && low.length > 3) stems.push(low.slice(0, -1));
              if (low.endsWith('ed') && low.length > 4) stems.push(low.slice(0, -2), low.slice(0, -1));
              if (low.endsWith('ing') && low.length > 5) stems.push(low.slice(0, -3), low.slice(0, -3) + 'e');
              for (const st of stems) {
                if (st === selfLower) continue;
                const cand = wordByLower.get(st);
                if (cand) { target = cand; break; }
              }
            }
            if (target && target.word.toLowerCase() !== selfLower) {
              out += '<button type="button" class="ant-link-btn" data-ant-id="' + esc(target.id) + '" title="点击展开词卡">' + esc(tok) + '</button>';
            } else {
              const slug = encodeURIComponent(low.replace(/\s+/g, '-'));
              out += '<a href="https://dictionary.cambridge.org/dictionary/english-chinese-simplified/' + slug + '" target="_blank" rel="noopener" class="rel-ext-link" title="去剑桥词典查词">' + esc(tok) + '↗</a>';
            }
          }
          lastIdx = m.index + tok.length;
        }
        out += esc(text.slice(lastIdx));
        return out;
      }

      function buildRelatedRowsHtml(w) {
        if (!w) return '';
        const selfLower = String(w.word || '').toLowerCase().trim();
        const rows = [];
        const rawSegments = String(w.related || '').split(/[；;｜|]/).map(s => s.trim()).filter(Boolean);
        let antonymRowIdx = -1;
        const coveredLower = new Set();
        const collectCovered = (txt) => {
          const matches = String(txt || '').toLowerCase().match(/[a-z][a-z'-]*/g) || [];
          for (const tok of matches) coveredLower.add(tok);
        };
        for (const seg of rawSegments) {
          const lm = seg.match(/^([^：:]{1,12})[：:]\s*(.*)$/);
          if (lm) {
            const label = lm[1].trim();
            const val = lm[2].trim();
            if (!val) continue;
            if (/^反义(?:词)?$/.test(label)) {
              antonymRowIdx = rows.length;
              collectCovered(val);
            }
            rows.push({ label, val, linkable: LINKABLE_REL_LABEL_RE.test(label) });
          } else {
            rows.push({ label: '', val: seg, linkable: false });
          }
        }
        const graphAnts = (w.relations && Array.isArray(w.relations.antonyms)) ? w.relations.antonyms : [];
        const extraAnts = [];
        for (const a of graphAnts) {
          const aStr = String(a || '').trim();
          const aLow = aStr.toLowerCase();
          if (!aLow || aLow === selfLower || coveredLower.has(aLow)) continue;
          coveredLower.add(aLow);
          extraAnts.push(aStr);
        }
        if (extraAnts.length) {
          if (antonymRowIdx >= 0) {
            rows[antonymRowIdx].val = rows[antonymRowIdx].val + ' / ' + extraAnts.join(' / ');
          } else {
            rows.push({ label: '反义词', val: extraAnts.join(' / '), linkable: true });
          }
        }
        if (!rows.length) return '';
        let hasLinkable = false;
        const rowsHtml = rows.map(r => {
          if (r.linkable) hasLinkable = true;
          const valHtml = r.linkable ? linkifyRelTermsHtml(r.val, selfLower) : esc(r.val);
          return '<div class="rel-row">' +
            (r.label ? '<span class="rel-row-label">' + esc(r.label) + '</span>' : '') +
            '<span class="rel-row-val">' + valHtml + '</span>' +
          '</div>';
        }).join('');
        return '<div class="det-line" style="align-items:flex-start;">' +
          '<span class="det-tag tag-rel">🔀 关联对比</span>' +
          '<div class="rel-rows">' + rowsHtml + (hasLinkable ? '<div class="ant-inline-card hidden"></div>' : '') + '</div>' +
        '</div>';
      }

      function bindRelLinkHandlers(container) {
        if (!container) return;
        container.querySelectorAll('[data-ant-id]').forEach(btn => {
          if (btn.getAttribute('data-rel-bound') === '1') return;
          btn.setAttribute('data-rel-bound', '1');
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const antId = btn.getAttribute('data-ant-id');
            const scope = btn.closest('.word-detail-body') || container;
            const slot = scope.querySelector('.ant-inline-card');
            const tw = wordById.get(antId);
            if (!slot || !tw) return;
            if (!slot.classList.contains('hidden') && slot.getAttribute('data-open-id') === antId) {
              slot.classList.add('hidden');
              slot.removeAttribute('data-open-id');
              return;
            }
            const tSt = getWordStatus(tw);
            slot.setAttribute('data-open-id', antId);
            const tUse = deriveWordUsageGuide(tw);
            const canQueue = vocabSubMode === 'due';
            slot.innerHTML =
              '<div class="ant-inline-head">' +
                '<strong style="font-size:15px;color:var(--cobalt);">' + esc(tw.word) + '</strong>' +
                (tw.ipa ? '<span style="color:var(--muted);font-size:12.5px;">' + esc(tw.ipa) + '</span>' : '') +
                '<span class="date-badge">' + esc(STATUS_LABELS[tSt] || tSt) + '</span>' +
                '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(tw.speechText || tw.word) + '" style="min-height:24px;padding:1px 8px;font-size:12px;">🔊 朗读</button>' +
                (canQueue ? '<button type="button" class="btn btn-sm" data-ant-queue="' + esc(tw.id) + '" style="min-height:24px;padding:1px 8px;font-size:12px;margin-left:auto;">🎯 插队练</button>' : '') +
              '</div>' +
              '<div style="margin-bottom:4px;">' + formatMeaningHtml(esc(tw.meaning || '')) + '</div>' +
              (tUse ? '<div style="font-size:12.5px;color:var(--emerald);font-weight:700;">🧭 ' + esc(tUse) + '</div>' : '') +
              (tw.mnemonic ? '<div style="font-size:12.5px;color:var(--ink-2);">💡 ' + esc(tw.mnemonic) + '</div>' : '') +
              (tw.collocation ? '<div style="font-size:12.5px;color:var(--cobalt);font-weight:700;">🔗 ' + esc(tw.collocation) + (tw.collocationTrans ? '（' + esc(tw.collocationTrans) + '）' : '') + '</div>' : '') +
              (tw.example_en ? '<div style="font-size:12.5px;color:var(--ink-2);margin-top:3px;">📝 ' + esc(tw.example_en) + (tw.example_zh ? '<br>' + esc(tw.example_zh) : '') + '</div>' : '');
            slot.classList.remove('hidden');
            const qBtn = slot.querySelector('[data-ant-queue]');
            if (qBtn) {
              qBtn.addEventListener('click', (e2) => {
                e2.stopPropagation();
                const ds = getDueSession();
                if (!Array.isArray(ds.queue)) ds.queue = [];
                if (!Array.isArray(ds.passedIds)) ds.passedIds = [];
                ds.passedIds = ds.passedIds.filter(id => id !== tw.id);
                ds.queue = [tw.id, ...ds.queue.filter(id => id !== tw.id)];
                ds.totalTarget = ds.passedIds.length + ds.queue.length;
                ds.updatedAt = Date.now();
                markDirtyAndSync();
                showToast('🎯 已将「' + tw.word + '」插到队首，下一题就练它！');
              });
            }
          });
        });
      }

      function buildWordDetailExtraHtml(w) {
        if (!w) return '';
        const slug = encodeURIComponent(String(w.word || '').toLowerCase().replace(/\s+/g, '-'));
        return '<div class="det-line"><span class="det-tag tag-rel">📖 权威词典</span><span style="display:inline-flex;gap:12px;flex-wrap:wrap;font-size:12.5px;font-weight:700;">' +
          '<a href="https://www.collinsdictionary.com/dictionary/english/' + slug + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">柯林斯 ↗</a>' +
          '<a href="https://dictionary.cambridge.org/dictionary/english-chinese-simplified/' + slug + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">剑桥词典 ↗</a>' +
        '</span></div>';
      }

      function renderVocabReveal({ topFeedbackHtml = '', verdictHtml = '', explainHtml = '', meaningHtml, isRevealedMiss = false, isCorrect = false, allowRetype = false, overrideLabel = '意思对/手误，算过', retypeWord = '', retypeAccepted = null, retypeSpeech = '', synPairWord = '', synPairAll = null }) {
        const w = currentCard;
        const st = getWordStatus(w);
        const rWord = retypeWord || w.word;
        const rAccepted = Array.isArray(retypeAccepted) && retypeAccepted.length ? retypeAccepted : w.accepted;
        const rSpeech = retypeSpeech || w.speechText;
        refreshCardHeaderBadges(w);
        const box = document.getElementById('vocabResultBox');
        const exEnHtml = highlightExampleTarget(w.example_en, w.word);
        const shouldRetype = Boolean(allowRetype && appState.retypeOnMiss);
        const retypeHtml = shouldRetype
          ? '<div class="retype-box" id="retypeBox">' +
              '<div style="font-size:13px;font-weight:800;color:var(--cobalt);">✍️ 敲一遍巩固（或直接点“下一题”）</div>' +
              '<form class="retype-row" id="retypeForm" autocomplete="off">' +
                '<input type="text" id="retypeInput" class="retype-input" placeholder="再输入一遍 ' + esc(rWord) + ' ..." autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />' +
                '<button type="submit" class="btn btn-primary btn-sm" style="flex:0 0 auto;">✓ 巩固</button>' +
              '</form>' +
              '<div class="retype-msg" id="retypeMsg"></div>' +
            '</div>'
          : '';

        const useLine = deriveWordUsageGuide(w);
        const detailLinesHtml =
          (w.mnemonic ? '<div class="det-line"><span class="det-tag tag-mem">💡 记忆法</span><span>' + esc(w.mnemonic) + '</span></div>' : '') +
          (useLine ? '<div class="det-line"><span class="det-tag tag-use">🧭 怎么用</span><span>' + esc(useLine) + '</span></div>' : '') +
          (w.collocation ? '<div class="det-line"><span class="det-tag tag-col">🔗 雅思搭配</span><span><strong>' + esc(w.collocation) + '</strong>' + (w.collocationTrans ? '（' + esc(w.collocationTrans) + '）' : '') + '</span></div>' : '') +
          buildExampleSectionHtml(w, { speakBtnId: 'btnExSpeak' }) +
          buildRelatedRowsHtml(w) +
          (w.note ? '<div class="det-line"><span class="det-tag tag-mem">⚠️ 提醒</span><span>' + esc(w.note) + '</span></div>' : '') +
          buildWordDetailExtraHtml(w);

        const inflectNoteHtml = currentInflection
          ? '<div style="margin:4px 0 2px;"><span class="tr-inflect-badge">⏱ 本题变形：' + esc(w.word) + ' → ' + esc(currentInflection.form) + '（' + esc(currentInflection.label) + '）</span></div>'
          : '';
        let wordDetailCardHtml;
        if (synPairWord) {
          const synEntry = wordByLower.get(String(synPairWord).toLowerCase()) || null;
          let synColInner = '';
          if (synEntry) {
            const sExHtml = synEntry.example_en ? highlightExampleTarget(synEntry.example_en, synEntry.word) : '';
            const sUseLine = deriveWordUsageGuide(synEntry);
            const sLines =
              (synEntry.mnemonic ? '<div class="det-line"><span class="det-tag tag-mem">💡 记忆法</span><span>' + esc(synEntry.mnemonic) + '</span></div>' : '') +
              (sUseLine ? '<div class="det-line"><span class="det-tag tag-use">🧭 怎么用</span><span>' + esc(sUseLine) + '</span></div>' : '') +
              (synEntry.collocation ? '<div class="det-line"><span class="det-tag tag-col">🔗 雅思搭配</span><span><strong>' + esc(synEntry.collocation) + '</strong>' + (synEntry.collocationTrans ? '（' + esc(synEntry.collocationTrans) + '）' : '') + '</span></div>' : '') +
              buildExampleSectionHtml(synEntry) +
              buildRelatedRowsHtml(synEntry) +
              buildWordDetailExtraHtml(synEntry);
            synColInner =
              '<span class="syn4-col-tag is-syn">正确替换词</span>' +
              '<div class="word-detail-top">' +
                '<div class="detail-header">' +
                  '<span class="detail-word">' + esc(synEntry.word) + '</span>' +
                  '<span class="detail-ipa">' + esc(synEntry.ipa) + '</span>' +
                  '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(synEntry.speechText || synEntry.word) + '">🔊 朗读</button>' +
                '</div>' +
                '<div class="detail-meaning">' + formatMeaningHtml(esc(synEntry.meaning)) + '</div>' +
              '</div>' +
              (sLines ? '<div class="word-detail-divider"></div><div class="word-detail-body">' + sLines + '</div>' : '');
          } else {
            const lkSyn = String(synPairWord).toLowerCase().trim();
            let aiCache = null;
            try { aiCache = JSON.parse(localStorage.getItem('ielts_syn_ai_cache_v1') || '{}'); } catch (e) { aiCache = {}; }
            const extDict = (synDictMap && synDictMap[lkSyn]) || (aiCache && aiCache[lkSyn]) || null;
            const meta = extDict || lookupKnownWordMeta(lkSyn);
            const slug = encodeURIComponent(lkSyn.replace(/\s+/g, '-'));
            const otherSyns = Array.isArray(synPairAll) ? synPairAll.filter(s => s.toLowerCase() !== lkSyn) : [];
            const rawMeaning = meta && meta.meaning ? String(meta.meaning).trim() : '';
            const posPrefix = meta && meta.pos ? String(meta.pos).trim() : '';
            const fullMeaning = rawMeaning
              ? (posPrefix && !/^(?:v|n|adj|adv|prep|conj|pron|phr)\./i.test(rawMeaning) ? (posPrefix + ' ' + rawMeaning) : rawMeaning)
              : '';
            const ipaStr = extDict && extDict.ipa ? String(extDict.ipa).trim() : '';
            const collocStr = extDict && extDict.collocation ? String(extDict.collocation).trim() : '';
            const canAiLookup = !fullMeaning && Boolean(appState.aiConfig && appState.aiConfig.apiKey && appState.aiConfig.baseUrl);
            synColInner =
              '<span class="syn4-col-tag is-syn">正确替换词</span>' +
              '<div class="word-detail-top">' +
                '<div class="detail-header">' +
                  '<span class="detail-word">' + esc(synPairWord) + '</span>' +
                  (ipaStr ? '<span class="detail-ipa" id="syn4ExtIpa">' + esc(ipaStr) + '</span>' : '<span class="detail-ipa hidden" id="syn4ExtIpa"></span>') +
                  '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(synPairWord) + '">🔊 朗读</button>' +
                '</div>' +
                (fullMeaning
                  ? '<div class="detail-meaning" id="syn4ExtMeaningSlot">' + formatMeaningHtml(esc(fullMeaning)) + '</div>'
                  : (canAiLookup ? '<div class="detail-meaning" id="syn4ExtMeaningSlot" style="color:var(--muted);font-size:13px;">⏳ 正在补充词义...</div>' : '<div class="detail-meaning hidden" id="syn4ExtMeaningSlot"></div>')) +
              '</div>' +
              '<div class="word-detail-divider"></div>' +
              '<div class="word-detail-body">' +
                (collocStr
                  ? '<div class="det-line" id="syn4ExtCollocRow"><span class="det-tag tag-col">🔗 雅思搭配</span><span><strong>' + esc(collocStr) + '</strong></span></div>'
                  : '<div class="det-line hidden" id="syn4ExtCollocRow"><span class="det-tag tag-col">🔗 雅思搭配</span><span></span></div>') +
                (otherSyns.length ? '<div class="det-line"><span class="det-tag tag-rel">🔀 同组替换</span><span>' + esc(otherSyns.join(' / ')) + '</span></div>' : '') +
                '<div class="det-line"><span class="det-tag tag-col">权威词典</span><span style="display:inline-flex;gap:10px;font-weight:700;">' +
                  '<a href="https://www.collinsdictionary.com/dictionary/english/' + slug + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">柯林斯 ↗</a>' +
                  '<a href="https://dictionary.cambridge.org/dictionary/english-chinese-simplified/' + slug + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">剑桥词典 ↗</a>' +
                '</span></div>' +
              '</div>';
            if (canAiLookup) {
              const cfg = appState.aiConfig;
              fetch(cfg.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.apiKey },
                body: JSON.stringify({
                  model: cfg.model || 'gpt-4o-mini',
                  temperature: 0.1,
                  messages: [
                    { role: 'system', content: 'Return ONLY compact JSON: {"ipa":"/uk_ipa/","pos":"n./v./adj./adv./phr.","meaning":"简明中文释义","collocation":"1个高频搭配（中文）"}' },
                    { role: 'user', content: synPairWord }
                  ]
                })
              }).then(r => r.json()).then(data => {
                const raw = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
                const m = String(raw).match(/\{[\s\S]*\}/);
                if (!m) return;
                const parsed = JSON.parse(m[0]);
                if (!parsed || !parsed.meaning) return;
                try {
                  const cur = JSON.parse(localStorage.getItem('ielts_syn_ai_cache_v1') || '{}');
                  cur[lkSyn] = { ipa: String(parsed.ipa || ''), pos: String(parsed.pos || ''), meaning: String(parsed.meaning || ''), collocation: String(parsed.collocation || '') };
                  localStorage.setItem('ielts_syn_ai_cache_v1', JSON.stringify(cur));
                } catch (e) {}
                const slot = document.getElementById('syn4ExtMeaningSlot');
                if (slot) {
                  const fm = parsed.pos ? (parsed.pos + ' ' + parsed.meaning) : parsed.meaning;
                  slot.style.color = ''; slot.style.fontSize = '';
                  slot.innerHTML = formatMeaningHtml(esc(fm));
                  slot.classList.remove('hidden');
                }
                const ipaEl = document.getElementById('syn4ExtIpa');
                if (ipaEl && parsed.ipa) { ipaEl.textContent = parsed.ipa; ipaEl.classList.remove('hidden'); }
                const colEl = document.getElementById('syn4ExtCollocRow');
                if (colEl && parsed.collocation) {
                  const sp = colEl.querySelector('span:last-child');
                  if (sp) sp.innerHTML = '<strong>' + esc(parsed.collocation) + '</strong>';
                  colEl.classList.remove('hidden');
                }
              }).catch(() => {
                const slot = document.getElementById('syn4ExtMeaningSlot');
                if (slot) slot.classList.add('hidden');
              });
            }
          }
          wordDetailCardHtml =
            '<div class="syn4-compare-grid">' +
              '<div class="syn4-compare-col">' +
                '<span class="syn4-col-tag is-orig">原词</span>' +
                '<div class="word-detail-top">' +
                  '<div class="detail-header">' +
                    '<span class="detail-word">' + esc(w.word) + '</span>' +
                    '<span class="detail-ipa">' + esc(w.ipa) + '</span>' +
                    '<button type="button" class="audio-btn btn-sm" id="btnRevealSpeak" data-speak="' + esc(w.speechText) + '">🔊 朗读</button>' +
                  '</div>' +
                  inflectNoteHtml +
                  '<div class="detail-meaning">' + formatMeaningHtml(meaningHtml) + '</div>' +
                '</div>' +
                (detailLinesHtml ? '<div class="word-detail-divider"></div><div class="word-detail-body">' + detailLinesHtml + '</div>' : '') +
              '</div>' +
              '<div class="syn4-compare-col">' + synColInner + '</div>' +
            '</div>';
        } else {
          wordDetailCardHtml =
            '<div class="word-detail-card">' +
              '<div class="word-detail-top">' +
                '<div class="detail-header">' +
                  '<span class="detail-word">' + esc(w.word) + '</span>' +
                  '<span class="detail-ipa">' + esc(w.ipa) + '</span>' +
                  '<button type="button" class="audio-btn btn-sm" id="btnRevealSpeak" data-speak="' + esc(w.speechText) + '">🔊 朗读</button>' +
                '</div>' +
                inflectNoteHtml +
                '<div class="detail-meaning">' + formatMeaningHtml(meaningHtml) + '</div>' +
              '</div>' +
              (detailLinesHtml ? '<div class="word-detail-divider"></div><div class="word-detail-body">' + detailLinesHtml + '</div>' : '') +
            '</div>';
        }

        const showGroupSlash = Boolean(isGroupQuizActive() && (isRevealedMiss || !isCorrect));
        const nextBtnLabel = (vocabSubMode === 'group' && appState.groupSprint && appState.groupSprint.stage === 'done')
          ? '🏆 本组通关！查看结算 →'
          : ((vocabSubMode === 'checkpoint' && appState.groupSprint && appState.groupSprint.checkpointStage === 'done')
            ? '🏁 查看复盘战报 →'
            : ((vocabSubMode === 'today' && appState.todayReview && appState.todayReview.stage === 'done')
              ? '🎉 今日已清零！查看战报 →'
              : '下一题 (Enter) →'));
        const postBtnsHtml = isCorrect
          ? '<button type="button" class="btn btn-danger btn-sm" id="btnMarkWrong">' + (vocabSubMode === 'checkpoint' ? '不熟，移入遗忘' : (vocabSubMode === 'today' ? '不熟，退阶升3关' : ((vocabSubMode === 'group' || dateRound.active) ? '不熟，本组再测' : (appState.scope === 'learned' ? '不熟，记入遗忘' : '不熟，阶梯重测')))) + '</button><button type="button" class="btn btn-primary btn-sm" id="btnNextCard">' + nextBtnLabel + '</button>'
          : (isRevealedMiss
              ? '<button type="button" class="btn btn-primary btn-sm" id="btnNextCard">' + nextBtnLabel + '</button>'
              : '<button type="button" class="btn btn-success btn-sm" id="btnOverrideRight">' + esc(overrideLabel) + '</button><button type="button" class="btn btn-primary btn-sm" id="btnNextCard">' + nextBtnLabel + '</button>');

        box.innerHTML =
          (topFeedbackHtml || verdictHtml) +
          wordDetailCardHtml +
          retypeHtml +
          explainHtml +
          '<div class="quick-status-bar">' +
            '<div class="status-btns' + (showGroupSlash ? ' has-4' : '') + '" id="quickStatusBtns">' +
              '<button type="button" class="qs-btn' + (st === 'starred' ? ' active-star' : '') + '" data-setst="starred">☆ 重灾区</button>' +
              '<button type="button" class="qs-btn' + (st === 'forgotten' ? ' active-forg' : '') + '" data-setst="forgotten">' + (!isCorrect && st === 'mastered' ? '🔴 直接移入遗忘' : '🔴 遗忘') + '</button>' +
              '<button type="button" class="qs-btn' + (st === 'mastered' ? ' active-mast' : '') + '" data-setst="mastered">🟢 已掌握</button>' +
              (showGroupSlash ? '<button type="button" class="qs-btn qs-slash-subtle" id="btnRevealSlashWord" title="连点两次：移入已掌握并跳过本组">⚡ 太熟斩词</button>' : '') +
            '</div>' +
            '<div class="btn-row" id="postActionBtns">' +
              postBtnsHtml +
            '</div>' +
          '</div>';

        box.classList.remove('hidden');
        document.getElementById('vocabForm').classList.add('hidden');
        document.getElementById('preSubmitRow').classList.add('hidden');
        document.getElementById('vocabInput').disabled = true;
        if (!allowRetype) {
          try {
            if (document.activeElement && typeof document.activeElement.blur === 'function') {
              document.activeElement.blur();
            }
          } catch (e) {}
        }

        bindExplainCardHandlers(box);
        bindRelLinkHandlers(box);
        if (autoSpeakVocab && w && w.speechText) {
          playEnglishAudio(w.speechText, { repeat: 1, btn: document.getElementById('btnRevealSpeak'), isAuto: true });
        }
        const retypeForm = document.getElementById('retypeForm');
        if (retypeForm) {
          const retypeInput = document.getElementById('retypeInput');
          const retypeBox = document.getElementById('retypeBox');
          const retypeMsg = document.getElementById('retypeMsg');
          retypeForm.addEventListener('submit', e => {
            e.preventDefault();
            const val = retypeInput.value;
            if (!val.trim()) {
              retypeMsg.textContent = '请先输入目标单词「' + rWord + '」';
              retypeMsg.className = 'retype-msg err';
              retypeInput.focus();
              return;
            }
            const check = renderCharDiffHtml(val, rAccepted, rWord);
            if (check.isExact) {
              retypeBox.classList.add('is-done');
              retypeInput.disabled = true;
              retypeMsg.textContent = '✅ 肌肉记忆打卡完成！正在进入下一题…';
              retypeMsg.className = 'retype-msg ok';
              speak(rSpeech);
              clearTimeout(retypeAdvanceTimer);
              retypeAdvanceTimer = setTimeout(() => {
                if (cardSubmitted && currentCard && currentCard.id === w.id) {
                  pickNextVocabCard(true);
                }
              }, 650);
            } else {
              retypeMsg.textContent = '❌ 还没完全拼对，请对照上方「' + rWord + '」再试一次';
              retypeMsg.className = 'retype-msg err';
              retypeInput.focus();
              retypeInput.select();
            }
          });
          if (window.innerWidth > 720) {
            setTimeout(() => { try { retypeInput.focus(); } catch (e) {} }, 20);
          }
        }

        box.querySelectorAll('[data-setst]').forEach(btn => {
          btn.addEventListener('click', () => {
            const nextSt = btn.getAttribute('data-setst');
            setWordStatus(w, nextSt, { resetStat: true });
            updateScopeCounts();
            box.querySelectorAll('[data-setst]').forEach(b => b.classList.remove('active-star', 'active-forg', 'active-mast'));
            btn.classList.add(nextSt === 'starred' ? 'active-star' : (nextSt === 'forgotten' ? 'active-forg' : 'active-mast'));
            refreshCardHeaderBadges(w);
            showToast('已标记为 ' + STATUS_LABELS[nextSt]);
          });
        });

        const btnRight = document.getElementById('btnMarkRight');
        const btnWrong = document.getElementById('btnMarkWrong');
        const btnOverride = document.getElementById('btnOverrideRight');
        const btnRevealSlash = document.getElementById('btnRevealSlashWord');
        const btnNext = document.getElementById('btnNextCard');

        if (btnRight) {
          btnRight.addEventListener('click', () => {
            recordAttempt(true, w.id);
            if (isGroupQuizActive()) {
              const gRes = recordGroupQuizOutcome(w.id, true);
              if (gRes.groupFinished) {
                showToast('🏆 第 ' + appState.groupSprint.groupNum + ' 组通关！已全部转入 🟢 已掌握');
                renderGroupSprintUi();
                return;
              }
              pickNextVocabCard(true);
              return;
            }
            if (vocabSubMode === 'checkpoint') {
              const cRes = recordCheckpointOutcome(w.id, true);
              showToast('✅ 回炉通过 · 稳固保留 🟢 已掌握');
              if (cRes.finished) {
                renderCheckpointUi();
                return;
              }
              pickNextVocabCard(true);
              return;
            }
            if (isTodayReviewActive()) {
              const tRes = recordTodayReviewOutcome(w.id, true);
              showToast(tRes.cleared ? '🎉 过关！已从今日清单清除' : ('✅ 通过 (' + tRes.passedStage + '/' + tRes.targetStages + ')'));
              if (tRes.finished) {
                renderTodayReviewUi();
                return;
              }
              pickNextVocabCard(true);
              return;
            }
            if (isDueReviewActive()) {
              const dRes = recordDueReviewOutcome(w.id, true, { isSpelling: currentQType !== 'en2zh', usedHint: hintLevel > 0 });
              showToast((dRes.outcome && dRes.outcome.transitionMsg) ? dRes.outcome.transitionMsg : '✅ 复习通过，记忆间隔已延长');
              if (dRes.finished) {
                cardSubmitted = false;
                renderDueReviewUi();
                return;
              }
              pickNextVocabCard(true);
              return;
            }
            const outcome = applyMasteryOutcome(w, { isCorrect: true, isSpelling: false, usedHint: false });
            if (dateRound.active) markCurrentRoundWordPassed(w.id);
            updateDateFilterUI();
            if (outcome.transitionMsg) showToast(outcome.transitionMsg);
            pickNextVocabCard(true);
          });
        }
        if (btnWrong) {
          btnWrong.addEventListener('click', () => {
            clearTimeout(todayAutoNextTimer);
            if (lastAttemptRollback && lastAttemptRollback.wordId === w.id) {
              // User had been marked right on auto-check, roll back the right count/stat first
              if (appState.todayRight > 0) appState.todayRight--;
              if (!isGroupQuizActive() && vocabSubMode !== 'checkpoint' && !isTodayReviewActive() && !isDueReviewActive()) {
                setWordStatus(w, lastAttemptRollback.prevStatus);
                saveWordStat(w, lastAttemptRollback.prevStat);
              }
            }
            if (isGroupQuizActive()) {
              recordGroupQuizOutcome(w.id, false, { rollbackPass: true });
              showToast('🔄 已插回本组队列，稍后重测');
              pickNextVocabCard(true);
              return;
            }
            if (vocabSubMode === 'checkpoint') {
              const cRes = recordCheckpointOutcome(w.id, false, { rollbackPass: true });
              showToast(cRes.buffered
                ? '🛡️ 首次失误缓冲：暂保留 🟢 已掌握（稍后队列复核，连错 2 次才退回遗忘）'
                : '🔴 已移入遗忘词（可点「遗忘与重灾区」单独专攻）');
              if (cRes.finished) {
                renderCheckpointUi();
                return;
              }
              pickNextVocabCard(true);
              return;
            }
            if (isTodayReviewActive()) {
              const tRes = recordTodayReviewOutcome(w.id, false, { rollbackPass: true });
              showToast('🔄 已退阶并升为 3 关，稍后随机重测');
              pickNextVocabCard(true);
              return;
            }
            if (isDueReviewActive()) {
              const dRes = recordDueReviewOutcome(w.id, false, { rollbackPass: true, isSpelling: currentQType !== 'en2zh', usedHint: hintLevel > 0 });
              showToast((dRes.outcome && dRes.outcome.transitionMsg) ? dRes.outcome.transitionMsg : '🔄 已插回队列，稍后随机重测');
              pickNextVocabCard(true);
              return;
            }
            const outcome = applyMasteryOutcome(w, { isCorrect: false, isSpelling: currentQType !== 'en2zh', usedHint: hintLevel > 0 });
            if (dateRound.active) requeueCurrentRoundWord(w.id);
            updateDateFilterUI();
            showToast(outcome.transitionMsg || (dateRound.active ? '已插回本轮末尾，稍后重测' : '已记录遗忘，稍后随机重测'));
            pickNextVocabCard(true);
          });
        }
        if (btnOverride) {
          btnOverride.addEventListener('click', () => {
            retryQueue = retryQueue.filter(r => r.id !== w.id);
            if (lastAttemptRollback && lastAttemptRollback.wordId === w.id && !isGroupQuizActive() && vocabSubMode !== 'checkpoint' && !isTodayReviewActive() && !isDueReviewActive()) {
              setWordStatus(w, lastAttemptRollback.prevStatus);
              saveWordStat(w, lastAttemptRollback.prevStat);
            }
            appState.todayRight++;
            let learnedSynMsg = '';
            if (currentQType === 'en2zh' && lastMissedEn2Zh && lastMissedEn2Zh.wordId === w.id && lastMissedEn2Zh.text && HANZI_CHAR_RX.test(lastMissedEn2Zh.text)) {
              if (!appState.customZhSynonyms || typeof appState.customZhSynonyms !== 'object') appState.customZhSynonyms = {};
              const arr = Array.isArray(appState.customZhSynonyms[w.id]) ? appState.customZhSynonyms[w.id] : [];
              if (!arr.includes(lastMissedEn2Zh.text)) {
                arr.push(lastMissedEn2Zh.text);
                appState.customZhSynonyms[w.id] = arr.slice(-12);
                learnedSynMsg = ' · 已记住近义「' + lastMissedEn2Zh.text + '」';
              }
            }
            lastMissedEn2Zh = null;
            if (isGroupQuizActive()) {
              const gRes = recordGroupQuizOutcome(w.id, true, { clearMissed: true });
              if (gRes.groupFinished) {
                showToast('🏆 第 ' + appState.groupSprint.groupNum + ' 组通关！已全部转入 🟢 已掌握');
                renderGroupSprintUi();
                return;
              }
              if (learnedSynMsg) showToast('✅ 已算过' + learnedSynMsg);
              pickNextVocabCard(true);
              return;
            }
            if (vocabSubMode === 'checkpoint') {
              const cRes = recordCheckpointOutcome(w.id, true, { clearDemoted: true });
              showToast('✅ 已改判通过 · 保留 🟢 已掌握' + learnedSynMsg);
              if (cRes.finished) {
                renderCheckpointUi();
                return;
              }
              pickNextVocabCard(true);
              return;
            }
            if (isTodayReviewActive()) {
              const tRes = recordTodayReviewOutcome(w.id, true, { rollbackFromReset: true });
              showToast((tRes.cleared ? '🎉 已改判通过并清除' : ('✅ 已改判通过 (' + tRes.passedStage + '/' + tRes.targetStages + ')')) + learnedSynMsg);
              if (tRes.finished) {
                renderTodayReviewUi();
                return;
              }
              pickNextVocabCard(true);
              return;
            }
            if (isDueReviewActive()) {
              const dRes = recordDueReviewOutcome(w.id, true, { clearMissed: true, isSpelling: currentQType !== 'en2zh', usedHint: hintLevel > 0 });
              showToast(((dRes.outcome && dRes.outcome.transitionMsg) ? dRes.outcome.transitionMsg : '✅ 已改判通过 · 记忆间隔已延长') + learnedSynMsg);
              if (dRes.finished) {
                cardSubmitted = false;
                renderDueReviewUi();
                return;
              }
              pickNextVocabCard(true);
              return;
            }
            const outcome = applyMasteryOutcome(w, { isCorrect: true, isSpelling: currentQType !== 'en2zh', usedHint: hintLevel > 0 });
            if (dateRound.active) markCurrentRoundWordPassed(w.id, true);
            updateDateFilterUI();
            showToast((outcome.transitionMsg || '已豁免本题并恢复连对记录') + learnedSynMsg);
            pickNextVocabCard(true);
          });
        }
        if (btnRevealSlash) {
          bindTwoStepSlashButton(btnRevealSlash, () => {
            if (!isGroupQuizActive()) return;
            executeSlashWithUndo(w, { sourceStage: 'quiz' });
          }, '⚡ 太熟斩词');
        }
        if (btnNext) {
          btnNext.addEventListener('click', () => {
            clearTimeout(todayAutoNextTimer);
            if (vocabSubMode === 'group' && appState.groupSprint && appState.groupSprint.stage === 'done') {
              renderGroupSprintUi();
              return;
            }
            if (vocabSubMode === 'checkpoint' && appState.groupSprint && appState.groupSprint.checkpointStage === 'done') {
              renderCheckpointUi();
              return;
            }
            if (vocabSubMode === 'today' && appState.todayReview && appState.todayReview.stage === 'done') {
              renderTodayReviewUi();
              return;
            }
            if (vocabSubMode === 'due' && getDueSession().stage === 'done') {
              cardSubmitted = false;
              renderDueReviewUi();
              return;
            }
            pickNextVocabCard(true);
          });
        }
      }

      function handleVocabSubmit(forceReveal = false) {
        if (vocabSubMode === 'drill' && dateRound.active && (dateRound.completed || !currentCard)) return;
        if (vocabSubMode === 'group' && (!isGroupQuizActive() || !currentCard)) {
          if (cardSubmitted && appState.groupSprint && appState.groupSprint.stage === 'done') {
            renderGroupSprintUi();
          }
          return;
        }
        if (vocabSubMode === 'checkpoint' && (!isCheckpointTestActive() || !currentCard)) {
          if (cardSubmitted && appState.groupSprint && appState.groupSprint.checkpointStage === 'done') {
            renderCheckpointUi();
          }
          return;
        }
        if (vocabSubMode === 'today' && (!isTodayReviewActive() || !currentCard)) {
          if (cardSubmitted && appState.todayReview && appState.todayReview.stage === 'done') {
            renderTodayReviewUi();
          }
          return;
        }
        if (vocabSubMode === 'due' && (!isDueReviewActive() || !currentCard)) {
          const ds = getDueSession();
          if (cardSubmitted && ds.stage === 'done') {
            cardSubmitted = false;
            renderDueReviewUi();
            return;
          }
          if (currentCard) {
            ds.stage = 'quiz';
            const passedSet = new Set(ds.passedIds || []);
            if (ds.reviewScope === 'weak') {
              const poolIds = getWeakReviewWords().map(x => x.id).filter(id => !passedSet.has(id));
              ds.queue = [...new Set([currentCard.id, ...(ds.queue || []).filter(id => id !== currentCard.id), ...poolIds])];
            } else {
              ds.queue = [currentCard.id, ...(ds.queue || []).filter(id => id !== currentCard.id)];
              syncDueQueueWithDueWords(ds);
              if (!ds.queue.includes(currentCard.id) && !passedSet.has(currentCard.id)) {
                ds.queue.unshift(currentCard.id);
              }
            }
            ds.totalTarget = (ds.passedIds || []).length + ds.queue.length;
            ds.updatedAt = Date.now();
            saveState();
            renderDailyPlanBar();
          } else {
            cardSubmitted = false;
            renderDueReviewUi();
            return;
          }
        }
        if (cardSubmitted) {
          pickNextVocabCard(true);
          return;
        }
        const w = currentCard;
        const inp = document.getElementById('vocabInput');
        const synBar = document.getElementById('synonymHintBar');
        const userVal = inp ? inp.value : '';
        const inGroupQuiz = isGroupQuizActive();
        const inCheckpoint = isCheckpointTestActive();
        const inToday = isTodayReviewActive();
        const inDue = isDueReviewActive();
        const defaultRetryLabel = (inGroupQuiz || dateRound.active) ? '本组稍后随机重测' : (inToday ? '错后归零 · 随机重测' : '稍后随机重测');
        const getRetryLabel = (out) => inCheckpoint
          ? ((out && out.transitionType === 'mastered_warn') ? '稍后随机复核' : '可去「遗忘与重灾区」专攻')
          : defaultRetryLabel;

        if (currentQType === 'en2zh') {
          if (synBar) { synBar.textContent = ''; synBar.classList.add('hidden'); }
          cardSubmitted = true;
          lastCardSubmittedAt = Date.now();
          const evalRes = evaluateChineseInput(userVal, w.meaning, w.id);
          lastMissedEn2Zh = (!forceReveal && !evalRes.empty && !evalRes.hit)
            ? { wordId: w.id, text: cleanUserChinese(userVal) }
            : null;
          if (forceReveal || evalRes.empty) {
            lastAttemptRollback = null;
            recordAttempt(false, w.id);
            let outcome = null;
            if (inGroupQuiz) {
              recordGroupQuizOutcome(w.id, false);
            } else if (inCheckpoint) {
              const cRes = recordCheckpointOutcome(w.id, false);
              outcome = cRes.outcome || null;
              if (cRes.finished) {
                showToast('🏁 5组回炉再测已完成，点击下方查看战报');
              }
            } else if (inToday) {
              recordTodayReviewOutcome(w.id, false);
            } else if (inDue) {
              const dRes = recordDueReviewOutcome(w.id, false, { isSpelling: false, usedHint: false });
              outcome = dRes.outcome || null;
            } else {
              outcome = applyMasteryOutcome(w, { isCorrect: false, isSpelling: false, usedHint: false });
              if (dateRound.active) requeueCurrentRoundWord(w.id);
            }
            updateDateFilterUI();
            renderVocabReveal({
              verdictHtml: buildCompactStatusBanner({
                tone: 'warn',
                lead: inCheckpoint ? '👀 已揭晓释义' : (inToday ? '👀 已揭晓 · 进度重置为第 1/3 关' : ('👀 已揭晓释义 · ' + defaultRetryLabel)),
                outcome,
                retryLabel: inCheckpoint ? getRetryLabel(outcome) : '',
                showRetry: inCheckpoint
              }),
              meaningHtml: esc(w.meaning),
              isCorrect: false,
              isRevealedMiss: true
            });
            return;
          }
          recordAttempt(evalRes.hit, w.id);
          let outcome = null;
          let todayRes = null;
          let dueRes = null;
          const usedHintThisTurn = hintLevel > 0;
          if (inGroupQuiz) {
            lastAttemptRollback = { wordId: w.id, prevStatus: getWordStatus(w), prevStat: { ...getWordStat(w) } };
            const gRes = recordGroupQuizOutcome(w.id, evalRes.hit);
            if (gRes.groupFinished) {
              showToast('🏆 第 ' + appState.groupSprint.groupNum + ' 组通关！已全部转入 🟢 已掌握');
            }
          } else if (inCheckpoint) {
            lastAttemptRollback = { wordId: w.id, prevStatus: getWordStatus(w), prevStat: { ...getWordStat(w) } };
            const cRes = recordCheckpointOutcome(w.id, evalRes.hit);
            outcome = cRes.outcome || null;
            if (cRes.finished) {
              showToast('🏁 5组回炉再测已完成，点击下方查看战报');
            }
          } else if (inToday) {
            todayRes = recordTodayReviewOutcome(w.id, evalRes.hit);
            if (todayRes.finished) {
              showToast('🎉 今日学词已全部 3 关连过清零！');
            }
          } else if (inDue) {
            lastAttemptRollback = { wordId: w.id, prevStatus: getWordStatus(w), prevStat: { ...getWordStat(w) } };
            dueRes = recordDueReviewOutcome(w.id, evalRes.hit, { isSpelling: false, usedHint: usedHintThisTurn });
            outcome = dueRes.outcome || null;
            if (dueRes.finished) {
              showToast('🏆 今日复习已完成！');
            }
          } else {
            outcome = applyMasteryOutcome(w, { isCorrect: evalRes.hit, isSpelling: false, usedHint: usedHintThisTurn });
            if (dateRound.active) {
              if (evalRes.hit) markCurrentRoundWordPassed(w.id);
              else requeueCurrentRoundWord(w.id);
            }
          }
          updateDateFilterUI();
          const todayOkLead = todayRes
            ? (todayRes.cleared ? '🎉 今日该词已过关并清除！' : ('✅ 通过 (' + todayRes.passedStage + '/' + todayRes.targetStages + ') · 全池随机继续'))
            : '';
          const shouldAutoNext = Boolean(
            !usedHintThisTurn && (
              (inToday && evalRes.hit && appState.todayReview && appState.todayReview.autoNextOnRight) ||
              (inDue && evalRes.hit && getDueSession().autoNextOnRight)
            )
          );
          const vHtml = evalRes.hit
            ? buildCompactStatusBanner({
                tone: 'ok',
                lead: usedHintThisTurn
                  ? '✅ 答对（用了提示 · 遗忘曲线暂不升级，1 天后再测）'
                  : (inToday ? (todayOkLead + (shouldAutoNext ? ' · ⏩ 自动下一题' : '')) : (inCheckpoint ? '✅ 回炉通过 · 稳固保留 🟢 已掌握' : (evalRes.customHit ? '✅ 已记住你的近义表达' : (evalRes.synonymHit ? '✅ 同义语义命中' : '✅ 命中核心语义')))),
                rightText: '你的回答：' + userVal.trim(),
                outcome
              })
            : buildMistakeCompareCard({
                statusText: formatStatusSummary({
                  lead: inToday ? '↩ 未命中释义，已退 1 阶并升为 3 关' : (inCheckpoint ? '↩ 回炉再次失误' : '❌ 未命中核心释义'),
                  outcome,
                  retryLabel: getRetryLabel(outcome),
                  showRetry: true
                }),
                userText: userVal.trim(),
                isChinese: true
              });
          let zhExplainHtml = '';
          if (!evalRes.hit) {
            const zhDiag = diagnoseChineseAttempt(userVal, w);
            if (zhDiag) {
              zhExplainHtml = renderDiagnosisExplainCard(zhDiag, w, 'en2zh');
              if (zhDiag.cleanUser) {
                recordConfusedPair(w.word, zhDiag.cleanUser, 'confusable');
              }
            }
          }
          renderVocabReveal({
            topFeedbackHtml: vHtml,
            explainHtml: zhExplainHtml,
            meaningHtml: highlightChineseHits(w.meaning, evalRes),
            isCorrect: evalRes.hit
          });
          if (shouldAutoNext) {
            clearTimeout(todayAutoNextTimer);
            todayAutoNextTimer = setTimeout(() => {
              if (cardSubmitted && currentCard && currentCard.id === w.id && vocabSubMode === 'today') {
                if (todayRes && todayRes.finished) renderTodayReviewUi();
                else pickNextVocabCard(true);
              } else if (cardSubmitted && currentCard && currentCard.id === w.id && vocabSubMode === 'due') {
                if (dueRes && dueRes.finished) {
                  cardSubmitted = false;
                  renderDueReviewUi();
                } else {
                  pickNextVocabCard(true);
                }
              }
            }, 550);
          }
          return;
        }

        // zh2en or listen -> handle force reveal / empty
        const targetWord = currentInflection ? currentInflection.form : w.word;
        const targetAccepted = currentInflection ? currentInflection.accepted : w.accepted;
        const targetSpeech = currentInflection ? currentInflection.speechText : w.speechText;
        const diagTarget = currentInflection ? { ...w, word: targetWord, accepted: targetAccepted } : w;

        if (forceReveal || !userVal.trim()) {
          if (synBar) { synBar.textContent = ''; synBar.classList.add('hidden'); }
          cardSubmitted = true;
          lastCardSubmittedAt = Date.now();
          recordAttempt(false, w.id);
          let outcome = null;
          if (inGroupQuiz) {
            lastAttemptRollback = null;
            recordGroupQuizOutcome(w.id, false);
          } else if (inCheckpoint) {
            lastAttemptRollback = null;
            const cRes = recordCheckpointOutcome(w.id, false);
            outcome = cRes.outcome || null;
          } else if (inToday) {
            lastAttemptRollback = null;
            recordTodayReviewOutcome(w.id, false);
          } else if (inDue) {
            lastAttemptRollback = null;
            const dRes = recordDueReviewOutcome(w.id, false, { isSpelling: true, usedHint: hintLevel > 0 });
            outcome = dRes.outcome || null;
          } else {
            outcome = applyMasteryOutcome(w, { isCorrect: false, isSpelling: true, usedHint: hintLevel > 0 });
            if (dateRound.active) requeueCurrentRoundWord(w.id);
          }
          updateDateFilterUI();
          renderVocabReveal({
            topFeedbackHtml: buildMistakeCompareCard({
              statusText: formatStatusSummary({
                lead: inToday ? '👀 已揭晓 · 已退 1 阶并升为 3 关' : '👀 已揭晓',
                outcome,
                retryLabel: getRetryLabel(outcome),
                showRetry: true
              })
            }),
            explainHtml: '',
            meaningHtml: esc(w.meaning),
            isCorrect: false,
            isRevealedMiss: true,
            allowRetype: true,
            retypeWord: targetWord,
            retypeAccepted: targetAccepted,
            retypeSpeech: targetSpeech
          });
          speak(targetSpeech);
          return;
        }

        // Base-form soft intercept when tense/plural inflection is required (never penalize, keep question active)
        if (currentInflection && targetWord.toLowerCase() !== w.word.toLowerCase()) {
          const uClean = normalizeSpellStr(userVal).toLowerCase();
          const isBaseForm = uClean === w.word.toLowerCase() || (w.accepted || []).some(a => String(a).toLowerCase() === uClean);
          if (isBaseForm) {
            if (synBar) {
              synBar.textContent = '⏱ 你填的是原形「' + userVal.trim() + '」！本题要求「' + currentInflection.label + '」，请直接改成对应变形后再按回车';
              synBar.classList.remove('hidden');
            }
            if (inp) {
              inp.disabled = false;
              try { inp.focus(); inp.select(); } catch (e) {}
            }
            return;
          }
        }

        const diag = diagnoseSpellingAttempt(userVal, diagTarget, currentQType);

        // Enhanced synonym soft protection for zh2en (covers base & inflected synonyms)
        let isSynSoftHit = diag.kind === 'synonym';
        if (currentQType === 'zh2en' && !isSynSoftHit && diag.kind !== 'exact') {
          const baseCands = lemmatizeForSynCheck(userVal);
          for (const cand of baseCands) {
            if (cand === w.word.toLowerCase()) continue;
            if (relatedMentionsSynonym(w, cand) || diagnoseSpellingAttempt(cand, w, 'zh2en').kind === 'synonym') {
              isSynSoftHit = true;
              break;
            }
          }
        }
        if (currentQType === 'zh2en' && isSynSoftHit) {
          const targetClean = String(targetWord || '').trim();
          const firstLetter = targetClean.charAt(0);
          const letterCount = targetClean.replace(/[^a-zA-Z]/g, '').length || targetClean.length;
          if (synBar) {
            synBar.textContent = '⚠️ 语义正确（「' + userVal.trim() + '」也是该含义），但本题目标词以 ' + firstLetter + ' 开头（共 ' + letterCount + ' 个字母' + (currentInflection ? (' · 要求 ' + currentInflection.label) : '') + '），请换词再试';
            synBar.classList.remove('hidden');
          }
          showToast('⚠️ 「' + userVal.trim() + '」是同义词，目标词以 ' + firstLetter + ' 开头（共 ' + letterCount + ' 字母）');
          if (inp) {
            inp.disabled = false;
            try { inp.focus(); inp.select(); } catch (e) {}
          }
          return;
        }

        if (synBar) { synBar.textContent = ''; synBar.classList.add('hidden'); }
        cardSubmitted = true;
        lastCardSubmittedAt = Date.now();

        const isExact = diag.kind === 'exact';
        const usedHintThisTurn = hintLevel > 0;
        recordAttempt(isExact, w.id);
        if (!isExact && ['synonym', 'pos_family', 'confusable', 'antonym', 'wrong_vocab_word'].includes(diag.kind) && diag.cleanUser) {
          recordConfusedPair(w.word, diag.cleanUser, diag.kind);
        }
        let outcome = null;
        let todayRes = null;
        let dueRes = null;
        if (inGroupQuiz) {
          lastAttemptRollback = { wordId: w.id, prevStatus: getWordStatus(w), prevStat: { ...getWordStat(w) } };
          const gRes = recordGroupQuizOutcome(w.id, Boolean(isExact && !usedHintThisTurn));
          if (gRes.groupFinished) {
            showToast('🏆 第 ' + appState.groupSprint.groupNum + ' 组通关！已全部转入 🟢 已掌握');
          }
        } else if (inCheckpoint) {
          lastAttemptRollback = { wordId: w.id, prevStatus: getWordStatus(w), prevStat: { ...getWordStat(w) } };
          const cRes = recordCheckpointOutcome(w.id, Boolean(isExact && !usedHintThisTurn));
          outcome = cRes.outcome || null;
          if (cRes.finished) {
            showToast('🏁 5组回炉再测已完成，点击下方查看战报');
          }
        } else if (inToday) {
          todayRes = recordTodayReviewOutcome(w.id, Boolean(isExact && !usedHintThisTurn));
          if (todayRes.finished) {
            showToast('🎉 今日学词已全部巩固清零！');
          }
        } else if (inDue) {
          lastAttemptRollback = { wordId: w.id, prevStatus: getWordStatus(w), prevStat: { ...getWordStat(w) } };
          const bestTargetLower = String((diag.diffRes && diag.diffRes.bestTarget) || w.word || '').toLowerCase();
          const editDist = levenshtein(diag.cleanUser || '', bestTargetLower);
          const isMinorMasteredSlip =
            !isExact &&
            getWordStatus(w) === 'mastered' &&
            (diag.kind === 'pos_family' || (diag.kind === 'typo' && editDist <= 1 && bestTargetLower.length >= 4));
          dueRes = recordDueReviewOutcome(w.id, Boolean(isExact && !usedHintThisTurn), {
            isSpelling: true,
            usedHint: usedHintThisTurn,
            minorSlip: isMinorMasteredSlip
          });
          outcome = dueRes.outcome || null;
          if (dueRes.finished) {
            showToast('🏆 今日复习已完成！');
          }
        } else {
          const bestTargetLower = String((diag.diffRes && diag.diffRes.bestTarget) || w.word || '').toLowerCase();
          const editDist = levenshtein(diag.cleanUser || '', bestTargetLower);
          const isMinorMasteredSlip =
            !isExact &&
            getWordStatus(w) === 'mastered' &&
            (diag.kind === 'pos_family' || (diag.kind === 'typo' && editDist <= 1 && bestTargetLower.length >= 4));
          outcome = applyMasteryOutcome(w, {
            isCorrect: isExact,
            isSpelling: true,
            usedHint: usedHintThisTurn,
            softMiss: false,
            minorSlip: isMinorMasteredSlip
          });
          if (dateRound.active) {
            if (isExact && !usedHintThisTurn) markCurrentRoundWordPassed(w.id);
            else requeueCurrentRoundWord(w.id);
          }
        }
        updateDateFilterUI();

        let topFeedbackHtml = '';
        const shouldAutoNextSpell = Boolean(
          (inToday && isExact && !usedHintThisTurn && appState.todayReview && appState.todayReview.autoNextOnRight) ||
          (inDue && isExact && !usedHintThisTurn && getDueSession().autoNextOnRight)
        );
        if (isExact && usedHintThisTurn && (inGroupQuiz || inCheckpoint || dateRound.active || inToday || inDue)) {
          topFeedbackHtml = buildCompactStatusBanner({
            tone: 'info',
            lead: '💡 拼写正确（用了提示）',
            retryLabel: getRetryLabel(outcome),
            showRetry: true
          });
        } else if (isExact) {
          const todayOkLead = todayRes
            ? (todayRes.cleared ? '🎉 今日该词已过关并清除！' : ('✅ 通过 (' + todayRes.passedStage + '/' + todayRes.targetStages + ') · 全池随机继续'))
            : '';
          topFeedbackHtml = buildCompactStatusBanner({
            tone: 'ok',
            lead: inToday ? (todayOkLead + (shouldAutoNextSpell ? ' · ⏩ 自动下一题' : '')) : (inCheckpoint ? '✅ 回炉通过 · 稳固保留 🟢 已掌握' : '✅ 拼写完全正确'),
            outcome
          });
        } else {
          let lead = '❌ 拼写有误';
          let reasonText = '';
          if (currentInflection && normalizeSpellStr(userVal).toLowerCase() === w.word.toLowerCase() && targetWord.toLowerCase() !== w.word.toLowerCase()) {
            lead = '⏱ 时态/复数未变：你写了原形「' + userVal.trim() + '」，本题要求「' + currentInflection.label + '」';
          } else if (diag.kind === 'synonym') {
            lead = '🎧 听音有误：你写了近义词「' + userVal.trim() + '」';
          } else if (diag.kind === 'pos_family') {
            lead = '🧩 词根正确但词性不符（需 ' + w.pos + '）';
          } else if (diag.kind === 'confusable') {
            lead = '👀 触发形近易混词：「' + userVal.trim() + '」';
            reasonText = getConciseTypoReason(userVal, diag.diffRes.bestTarget);
          } else if (diag.kind === 'antonym') {
            lead = '🔄 写成了反义词「' + userVal.trim() + '」';
          } else if (diag.kind === 'wrong_vocab_word') {
            lead = '📚 串词为「' + userVal.trim() + '」';
          } else {
            reasonText = getConciseTypoReason(userVal, diag.diffRes.bestTarget);
          }
          topFeedbackHtml = buildMistakeCompareCard({
            statusText: formatStatusSummary({
              lead,
              outcome,
              retryLabel: getRetryLabel(outcome),
              showRetry: true
            }),
            reasonText,
            userText: userVal.trim(),
            diffHtml: diag.diffRes.html
          });
        }

        const explainHtml = (isExact || diag.kind === 'typo' || diag.kind === 'far_miss')
          ? ''
          : renderDiagnosisExplainCard(diag, w, currentQType);
        const overrideLabel = diag.kind === 'synonym'
          ? '✅ 近义表达算过'
          : (diag.kind === 'pos_family' ? '✅ 词根对/手误，算过' : '意思对/手误，算过');

        renderVocabReveal({
          topFeedbackHtml,
          explainHtml,
          meaningHtml: esc(w.meaning),
          isCorrect: isExact,
          allowRetype: !isExact,
          overrideLabel,
          retypeWord: targetWord,
          retypeAccepted: targetAccepted,
          retypeSpeech: targetSpeech
        });
        speak(targetSpeech);
        if (shouldAutoNextSpell) {
          clearTimeout(todayAutoNextTimer);
          todayAutoNextTimer = setTimeout(() => {
            if (cardSubmitted && currentCard && currentCard.id === w.id && vocabSubMode === 'today') {
              if (todayRes && todayRes.finished) renderTodayReviewUi();
              else pickNextVocabCard(true);
            } else if (cardSubmitted && currentCard && currentCard.id === w.id && vocabSubMode === 'due') {
              if (dueRes && dueRes.finished) {
                cardSubmitted = false;
                renderDueReviewUi();
              } else {
                pickNextVocabCard(true);
              }
            }
          }, 550);
        }
      }

      // Vocab Controls Event Listeners
      const vocabFilterBtn = document.getElementById('btnToggleVocabFilter');
      if (vocabFilterBtn) {
        vocabFilterBtn.addEventListener('click', () => {
          const panel = document.getElementById('vocabFilterPanel');
          setVocabFilterOpen(panel ? panel.classList.contains('hidden') : false);
        });
      }

      const cardQuickSettingsBtn = document.getElementById('btnCardQuickSettings');
      if (cardQuickSettingsBtn) {
        cardQuickSettingsBtn.addEventListener('click', () => {
          const fp = document.getElementById('vocabFilterPanel');
          const fw = document.getElementById('vocabFilterWrap');
          const fb = document.getElementById('vocabFilterBar');
          if (fw) fw.classList.remove('hidden');
          if (fb) fb.classList.add('hidden');
          if (fp) fp.classList.toggle('hidden');
        });
      }

      const cardQuickOverviewBtn = document.getElementById('btnCardQuickOverview');
      if (cardQuickOverviewBtn) {
        cardQuickOverviewBtn.addEventListener('click', () => {
          if (isDueReviewActive()) {
            const ds = getDueSession();
            ds.stage = 'overview';
            ds.updatedAt = Date.now();
            markDirtyAndSync();
            renderDueReviewUi();
          } else if (isGroupQuizActive()) {
            const gs = appState.groupSprint || normalizeGroupSprint(appState);
            gs.stage = 'preview';
            gs.updatedAt = Date.now();
            markDirtyAndSync();
            renderGroupSprintUi();
          }
        });
      }

      const vocabInputEl = document.getElementById('vocabInput');
      if (vocabInputEl) {
        vocabInputEl.addEventListener('focus', () => {
          setVocabFilterOpen(false);
        });
      }

      let lastVocabSubmitAt = 0;
      function triggerVocabSubmit(forceReveal = false) {
        const now = Date.now();
        if (now - lastVocabSubmitAt < 280) return;
        lastVocabSubmitAt = now;
        setVocabFilterOpen(false);
        handleVocabSubmit(forceReveal);
      }

      document.getElementById('vocabForm').addEventListener('submit', e => {
        e.preventDefault();
        triggerVocabSubmit(false);
      });
      const submitVocabBtn = document.getElementById('btnSubmitVocab');
      if (submitVocabBtn) {
        submitVocabBtn.addEventListener('pointerdown', e => {
          if (e.pointerType === 'touch' || e.pointerType === 'pen') {
            e.preventDefault();
            triggerVocabSubmit(false);
          }
        });
        submitVocabBtn.addEventListener('click', e => {
          e.preventDefault();
          triggerVocabSubmit(false);
        });
      }
      document.getElementById('btnSkipVocab').addEventListener('click', () => handleVocabSubmit(true));
      const groupSlashCardBtn = document.getElementById('btnGroupSlashCard');
      if (groupSlashCardBtn) {
        bindTwoStepSlashButton(groupSlashCardBtn, () => {
          if (!isGroupQuizActive() || !currentCard) return;
          executeSlashWithUndo(currentCard, { sourceStage: 'quiz' });
        }, '⚡ 太熟斩词');
      }
      const todayQuickClearBtn = document.getElementById('btnTodayQuickClear');
      if (todayQuickClearBtn) {
        todayQuickClearBtn.addEventListener('click', () => {
          if (!isTodayReviewActive() || !currentCard) return;
          const clearedWord = currentCard.word;
          const res = quickClearTodayWord(currentCard.id);
          showToast('⚡ 已秒清「' + clearedWord + '」→ 今日已完全记住');
          if (res.finished) renderTodayReviewUi();
          else pickNextVocabCard(true);
        });
      }
      const _btnToggleWordTier = document.getElementById('btnToggleWordTier');
      if (_btnToggleWordTier) {
        _btnToggleWordTier.addEventListener('click', () => {
          if (currentCard) toggleWordTier(currentCard);
        });
      }

      const _vocabSynChoiceZone = document.getElementById('vocabSynChoiceZone');
      if (_vocabSynChoiceZone) {
        _vocabSynChoiceZone.addEventListener('click', e => {
          const btn = e.target.closest('[data-syn4]');
          if (!btn || cardSubmitted || !currentCard || !currentSyn4) return;
          cardSubmitted = true;
          lastCardSubmittedAt = Date.now();
          const picked = btn.getAttribute('data-syn4');
          const isCorrect = picked.toLowerCase() === currentSyn4.correct.toLowerCase();
          const w = currentCard;
          _vocabSynChoiceZone.querySelectorAll('.choice-btn').forEach(b => {
            const val = String(b.getAttribute('data-syn4') || '').toLowerCase();
            b.disabled = true;
            if (val === currentSyn4.correct.toLowerCase()) b.classList.add('is-right');
            else if (b === btn && !isCorrect) b.classList.add('is-wrong');
          });
          recordAttempt(isCorrect, w.id);
          const inGroupQuiz = isGroupQuizActive();
          const inCheckpoint = isCheckpointTestActive();
          const inToday = isTodayReviewActive();
          const inDue = isDueReviewActive();
          let outcome = null;
          if (inGroupQuiz) {
            recordGroupQuizOutcome(w.id, isCorrect);
          } else if (inCheckpoint) {
            const cRes = recordCheckpointOutcome(w.id, isCorrect);
            outcome = cRes.outcome || null;
          } else if (inToday) {
            recordTodayReviewOutcome(w.id, isCorrect);
          } else if (inDue) {
            const dRes = recordDueReviewOutcome(w.id, isCorrect, { isSpelling: false, usedHint: false });
            outcome = dRes.outcome || null;
            if (dRes.finished) {
              showToast('🏆 今日复习已完成！');
            }
          } else {
            outcome = applyMasteryOutcome(w, { isCorrect, isSpelling: false, usedHint: false });
            if (dateRound.active) {
              if (isCorrect) markCurrentRoundWordPassed(w.id);
              else requeueCurrentRoundWord(w.id);
            }
          }
          const vHtml = isCorrect
            ? buildCompactStatusBanner({
                tone: 'ok',
                lead: '✅ 同义替换命中：' + w.word + ' ≈ ' + currentSyn4.correct,
                rightText: '其余同义：' + currentSyn4.allSyns.slice(0, 3).join(' / '),
                outcome
              })
            : buildCompactStatusBanner({
                tone: 'bad',
                lead: '❌ 选错啦（你选了 ' + picked + '）· 正确替换：' + currentSyn4.correct,
                rightText: '已排入随机回炉',
                outcome
              });
          renderVocabReveal({
            verdictHtml: vHtml,
            meaningHtml: esc(w.meaning),
            isRevealedMiss: !isCorrect,
            isCorrect,
            allowRetype: false,
            synPairWord: currentSyn4.correct,
            synPairAll: currentSyn4.allSyns
          });
        });
      }

      document.getElementById('btnHint').addEventListener('click', () => {
        const hc = document.getElementById('hintContainer');
        const btn = document.getElementById('btnHint');
        if (currentQType === 'en2zh') {
          if (!hc || !currentCard) return;
          const res = buildEn2ZhHint(currentCard, hintLevel + 1);
          hintLevel = res.shownLevel;
          hc.innerHTML = res.html;
          if (btn) {
            if (res.hasMore) {
              btn.textContent = '💡 再看英文例句';
              btn.disabled = false;
            } else {
              btn.textContent = res.maxLevel === 0 ? '暂无提示' : '✅ 已显示全部提示';
              btn.disabled = true;
            }
          }
          return;
        }
        hintLevel = Math.min(2, hintLevel + 1);
        if (hc && currentCard) {
          const hintTarget = currentInflection ? currentInflection.form : currentCard.word;
          hc.innerHTML = '<div class="hint-box">' + esc(buildWordHint(hintTarget, hintLevel)) + '</div>';
        }
      });

      const _dateModeRow = document.getElementById('dateModeRow');
      if (_dateModeRow) {
        _dateModeRow.addEventListener('click', e => {
          const btn = e.target.closest('[data-dmode]');
          if (!btn) return;
          appState.dateFilter.mode = btn.getAttribute('data-dmode');
          saveState();
          syncDateRoundWithFilter(true);
        });
      }
      const _singleDateSel = document.getElementById('singleDateSelect');
      if (_singleDateSel) {
        _singleDateSel.addEventListener('change', e => {
          appState.dateFilter.singleDate = e.target.value;
          appState.dateFilter.mode = 'single';
          saveState();
          syncDateRoundWithFilter(true);
        });
      }
      const _rangeStartSel = document.getElementById('dateRangeStart');
      if (_rangeStartSel) {
        _rangeStartSel.addEventListener('change', e => {
          appState.dateFilter.startDate = e.target.value;
          appState.dateFilter.mode = 'range';
          saveState();
          syncDateRoundWithFilter(true);
        });
      }
      const _rangeEndSel = document.getElementById('dateRangeEnd');
      if (_rangeEndSel) {
        _rangeEndSel.addEventListener('change', e => {
          appState.dateFilter.endDate = e.target.value;
          appState.dateFilter.mode = 'range';
          saveState();
          syncDateRoundWithFilter(true);
        });
      }
      const _chkUnmast = document.getElementById('chkDateOnlyUnmastered');
      if (_chkUnmast) {
        _chkUnmast.addEventListener('change', e => {
          appState.dateFilter.onlyUnmastered = Boolean(e.target.checked);
          saveState();
          syncDateRoundWithFilter(true);
        });
      }

      document.getElementById('scopeRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-scope]');
        if (!btn) return;
        appState.scope = btn.getAttribute('data-scope');
        if (appState.dateFilter.mode !== 'all') {
          appState.dateFilter.mode = 'all';
          dateRound.active = false;
          dateRound.completed = false;
        }
        saveState();
        updateDateFilterUI();
        document.querySelectorAll('#scopeRow [data-scope]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (appState.scope === 'confused' && Object.keys(appState.confusedPairs || {}).length === 0) {
          showToast('暂无个人串词记录，已自动加载内置高频易混词精选');
        }
        pickNextVocabCard(true);
      });

      const retypeToggleBtn = document.getElementById('btnRetypeToggle');
      function refreshRetypeBtn() {
        if (!retypeToggleBtn) return;
        const on = appState.retypeOnMiss !== false;
        retypeToggleBtn.classList.toggle('on', on);
        retypeToggleBtn.textContent = (on ? '☑ ' : '☐ ') + '错词再敲1遍';
      }
      if (retypeToggleBtn) {
        retypeToggleBtn.addEventListener('click', () => {
          appState.retypeOnMiss = appState.retypeOnMiss === false;
          markDirtyAndSync();
          refreshRetypeBtn();
          showToast(appState.retypeOnMiss ? '✅ 已开启：错词/跳过后顺手再敲1遍' : '已关闭：错词不再弹出再敲巩固框');
        });
      }

      document.querySelectorAll('[data-qtype]').forEach(btn => {
        btn.addEventListener('click', () => {
          const qt = btn.getAttribute('data-qtype');
          const next = { ...appState.enabledTypes, [qt]: !appState.enabledTypes[qt] };
          if (!Object.values(next).some(Boolean)) {
            showToast('请至少保留一种题型');
            return;
          }
          appState.enabledTypes = next;
          saveState();
          btn.classList.toggle('on', next[qt]);
          btn.textContent = (next[qt] ? '☑ ' : '☐ ') + btn.textContent.replace(/^[☑☐]\s*/, '');
          if (!cardSubmitted) {
            currentQType = pickQuestionType();
            renderVocabCard(true);
          }
        });
      });

      const accentBtn = document.getElementById('btnAccent');
      function refreshAccentBtn() {
        accentBtn.textContent = appState.accent === 'en-US' ? '🇺🇸 美音 en-US' : '🇬🇧 英音 en-GB';
      }
      accentBtn.addEventListener('click', () => {
        appState.accent = appState.accent === 'en-GB' ? 'en-US' : 'en-GB';
        saveState();
        refreshAccentBtn();
        if (currentCard) {
          preloadEnglishAudio(currentCard.speechText);
          playEnglishAudio(currentCard.speechText);
        }
      });

      // Keyboard shortcuts (desktop)
      document.addEventListener('keydown', e => {
        if (activeTab !== 'vocab') return;
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (vocabSubMode === 'group' && appState.groupSprint && appState.groupSprint.stage === 'recognize') {
          if ((e.key === 'Enter' || e.key === ' ') && tag !== 'BUTTON' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
            e.preventDefault();
            const knownBtn = document.getElementById('btnRecogKnown');
            const nextBtn = document.getElementById('btnRecogNext');
            if (nextBtn) nextBtn.click();
            else if (knownBtn) knownBtn.click();
          }
          return;
        }
        if (vocabSubMode !== 'drill' && !isGroupQuizActive() && !isCheckpointTestActive() && !isTodayReviewActive() && !isDueReviewActive() && !(vocabSubMode === 'checkpoint' && appState.groupSprint && appState.groupSprint.checkpointStage === 'done') && !(vocabSubMode === 'today' && appState.todayReview && appState.todayReview.stage === 'done') && !(vocabSubMode === 'due' && getDueSession().stage === 'done')) return;
        const activeEl = document.activeElement;
        const retypeEl = document.getElementById('retypeInput');
        const isTypingInRetype = Boolean(retypeEl && !retypeEl.disabled && activeEl === retypeEl);
        const isTypingInActiveInput = Boolean(activeEl && !activeEl.disabled && ((tag === 'INPUT' && activeEl.id !== 'vocabInput') || tag === 'TEXTAREA'));
        const isInsideModal = Boolean(activeEl && activeEl.closest && activeEl.closest('.modal-backdrop:not(.hidden), .drawer:not(.hidden)'));
        if (e.key === 'Enter' && !e.isComposing && !e.repeat && cardSubmitted && (Date.now() - lastCardSubmittedAt >= 450) && !isTypingInRetype && !isTypingInActiveInput && !isInsideModal) {
          if (vocabSubMode === 'due' && getDueSession().stage === 'done') {
            e.preventDefault();
            renderDueReviewUi();
            return;
          }
          if (vocabSubMode === 'group' && appState.groupSprint && appState.groupSprint.stage === 'done') {
            e.preventDefault();
            renderGroupSprintUi();
            return;
          }
          if (vocabSubMode === 'checkpoint' && appState.groupSprint && appState.groupSprint.checkpointStage === 'done') {
            e.preventDefault();
            renderCheckpointUi();
            return;
          }
          if (vocabSubMode === 'today' && appState.todayReview && appState.todayReview.stage === 'done') {
            e.preventDefault();
            renderTodayReviewUi();
            return;
          }
          if (vocabSubMode === 'drill' && dateRound.active && (dateRound.completed || dateRound.sourceIds.length === 0 || !currentCard)) return;
          e.preventDefault();
          clearTimeout(todayAutoNextTimer);
          pickNextVocabCard(true);
        } else if (e.altKey && e.key.toLowerCase() === 'r' && currentCard) {
          e.preventDefault();
          speak(currentInflection ? currentInflection.speechText : currentCard.speechText);
        } else if (e.altKey && e.key.toLowerCase() === 'h' && currentQType !== 'en2zh' && currentCard) {
          e.preventDefault();
          document.getElementById('btnHint').click();
        }
      });

      // ================================================================
      // SUBMODE: 20-WORD GROUP SPRINT (PLAN B 3-STAGE) + RANDOM DRILL
      // ================================================================
      let vocabSubMode = 'due'; // 'due' | 'group'
      let recogRevealed = false;

      function isGroupQuizActive() {
        return vocabSubMode === 'group' && Boolean(appState.groupSprint && appState.groupSprint.stage === 'quiz');
      }

      function isCheckpointTestActive() {
        return vocabSubMode === 'checkpoint' && Boolean(appState.groupSprint && appState.groupSprint.checkpointStage === 'testing');
      }

      function isTodayReviewActive() {
        return vocabSubMode === 'today' && Boolean(appState.todayReview && appState.todayReview.stage === 'quiz');
      }

      function renderCheckpointSubBadge() {
        const badge = document.getElementById('checkpointSubBadge');
        if (!badge) return;
        const gs = appState.groupSprint || defaultGroupSprint();
        const cnt = Math.max(0, Number(gs.groupsSinceCheckpoint) || 0);
        const poolLen = Array.isArray(gs.checkpointPoolIds) ? gs.checkpointPoolIds.length : 0;
        badge.textContent = cnt + '/5 · ' + poolLen + '词';
        badge.classList.toggle('is-due', cnt >= 5 && poolLen > 0);
      }

      function getGroupProgressStats() {
        const gs = appState.groupSprint || defaultGroupSprint();
        const totalDrawn = (gs.wordIds || []).length;
        const slashedCnt = (gs.slashedIds || []).length;
        const activeIds = getActiveGroupWordIds(gs);
        const activeTotal = activeIds.length;
        const activeSet = new Set(activeIds);
        const recogDone = (gs.recogDoneIds || []).filter(id => activeSet.has(id)).length;
        const quizPassed = (gs.quizPassedIds || []).filter(id => activeSet.has(id)).length;
        const totalSteps = activeTotal * 2;
        const doneSteps = recogDone + quizPassed;
        return { totalDrawn, slashedCnt, activeIds, activeTotal, recogDone, quizPassed, totalSteps, doneSteps };
      }

      function checkGroupQuizFinished(gs) {
        const activeIds = getActiveGroupWordIds(gs);
        const passedSet = new Set((gs && gs.quizPassedIds) || []);
        return activeIds.every(id => passedSet.has(id));
      }

      function initGroupQuizQueue(gs) {
        const activeIds = getActiveGroupWordIds(gs);
        const shuffledForTypes = shuffleArrayCopy(activeIds);
        const enCount = Math.random() < 0.5
          ? Math.floor(shuffledForTypes.length / 2)
          : Math.ceil(shuffledForTypes.length / 2);
        const qTypes = {};
        shuffledForTypes.forEach((id, idx) => {
          qTypes[id] = idx < enCount ? 'en2zh' : 'zh2en';
        });
        gs.quizQTypes = qTypes;
        gs.quizPassedIds = [];
        gs.quizMissedIds = [];
        gs.quizQueue = shuffleWithFamilySpacing(activeIds);
      }

      function slashGroupWord(w) {
        if (!w) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        if (gs.wordIds.includes(w.id) && !gs.slashedIds.includes(w.id)) {
          gs.slashedIds.push(w.id);
        }
        gs.recogQueue = (gs.recogQueue || []).filter(id => id !== w.id);
        gs.quizQueue = (gs.quizQueue || []).filter(id => id !== w.id);
        gs.quizPassedIds = (gs.quizPassedIds || []).filter(id => id !== w.id);
        gs.quizMissedIds = (gs.quizMissedIds || []).filter(id => id !== w.id);
        const wasNew = getWordStatus(w) === 'new';
        setWordStatus(w, 'mastered', { resetStat: true });
        recordWordSrsOutcome(w, true, { isNewLearn: wasNew });
      }

      function unslashGroupWord(w) {
        if (!w) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        gs.slashedIds = (gs.slashedIds || []).filter(id => id !== w.id);
        setWordStatus(w, 'new', { resetStat: true });
      }

      function disarmSlashButton(btn, baseLabel = '⚡ 太熟斩词') {
        if (!btn) return;
        if (btn._confirmTimer) {
          clearTimeout(btn._confirmTimer);
          btn._confirmTimer = null;
        }
        btn.dataset.confirmArmed = '';
        btn.classList.remove('is-confirm-armed');
        btn.textContent = baseLabel;
      }

      function bindTwoStepSlashButton(btn, onConfirm, baseLabel = '⚡ 太熟斩词') {
        if (!btn) return;
        disarmSlashButton(btn, baseLabel);
        btn.addEventListener('click', () => {
          if (btn.dataset.confirmArmed === '1') {
            disarmSlashButton(btn, baseLabel);
            onConfirm();
            return;
          }
          btn.dataset.confirmArmed = '1';
          btn.classList.add('is-confirm-armed');
          btn.textContent = '确认斩词？';
          clearTimeout(btn._confirmTimer);
          btn._confirmTimer = setTimeout(() => {
            disarmSlashButton(btn, baseLabel);
          }, 3000);
        });
      }

      function executeSlashWithUndo(w, { sourceStage }) {
        if (!w) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const prevStage = gs.stage;
        const prevCompletedCount = gs.completedGroupCount || 0;
        const wasMissed = (gs.quizMissedIds || []).includes(w.id);

        slashGroupWord(w);

        if (sourceStage === 'recognize') {
          recogRevealed = false;
          renderGroupSprintUi();
        } else {
          if (checkGroupQuizFinished(gs)) {
            finalizeCurrentGroupMastery(gs);
            renderGroupSprintUi();
          } else {
            renderGroupHeaderBar();
            pickNextVocabCard(true);
          }
        }

        showToast('⚡ 已斩「' + w.word + '」→ 🟢 已掌握', {
          duration: 5000,
          actionLabel: '↩ 撤销',
          onAction: () => {
            unslashGroupWord(w);
            if (gs.stage === 'done' && prevStage !== 'done') {
              gs.stage = prevStage;
              gs.completedGroupCount = prevCompletedCount;
            }
            if (sourceStage === 'recognize') {
              gs.stage = 'recognize';
              gs.recogQueue = (gs.recogQueue || []).filter(id => id !== w.id);
              gs.recogQueue.unshift(w.id);
              recogRevealed = false;
              markDirtyAndSync();
              renderGroupSprintUi();
            } else {
              gs.stage = 'quiz';
              if (currentCard && currentCard.id !== w.id) {
                const curPassed = (gs.quizPassedIds || []).includes(currentCard.id);
                if (!curPassed && !(gs.quizQueue || []).includes(currentCard.id) && !(gs.slashedIds || []).includes(currentCard.id)) {
                  gs.quizQueue.unshift(currentCard.id);
                }
              }
              if (wasMissed && !(gs.quizMissedIds || []).includes(w.id)) {
                gs.quizMissedIds.push(w.id);
              }
              gs.quizQueue = (gs.quizQueue || []).filter(id => id !== w.id);
              gs.quizQueue.unshift(w.id);
              markDirtyAndSync();
              renderGroupSprintUi();
            }
            showToast('↩ 已撤销，恢复「' + w.word + '」到本组队列');
          }
        });
      }

      function finalizeCurrentGroupMastery(gs) {
        if (!gs) return;
        const now = Date.now();
        if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
        for (const id of (gs.wordIds || [])) {
          const w = wordById.get(id);
          if (!w) continue;
          const wasNew = getWordStatus(w) === 'new';
          appState.statuses[w.id] = 'mastered';
          appState.statusMeta[w.id] = now;
          recordWordSrsOutcome(w, true, { isNewLearn: wasNew });
        }
        if (gs.stage !== 'done') {
          gs.completedGroupCount = (gs.completedGroupCount || 0) + 1;
          gs.groupsSinceCheckpoint = (gs.groupsSinceCheckpoint || 0) + 1;
          if (!Array.isArray(gs.checkpointPoolIds)) gs.checkpointPoolIds = [];
          for (const mid of (gs.quizMissedIds || [])) {
            if (wordById.has(mid) && !gs.checkpointPoolIds.includes(mid)) {
              gs.checkpointPoolIds.push(mid);
            }
          }
          gs.checkpointMigratedV1 = true;
        }
        gs.stage = 'done';
        gs.quizQueue = [];
        markDirtyAndSync();
        updateKPIs();
        updateScopeCounts();
        renderCheckpointSubBadge();
        renderTodayReviewSubBadge();
      }

      function buildReviewGateBannerHtml() {
        const plan = getDailyPlanStats();
        if (plan.dueCount <= 0 && plan.reviewCount === 0) return '';
        if (plan.reviewGateBlocked) {
          return '<div class="review-gate-card">' +
            '<div style="font-size:13px;line-height:1.5;color:var(--ink);">' +
              '<strong>🔒 建议先复习再开新词</strong>：今日已复习 <strong>' + plan.reviewCount + ' / ' + plan.reviewGoal + ' 词</strong>（还差 ' + plan.remainingToGoal + ' 词达标），当前到期旧词 <strong>' + plan.dueCount + ' 词</strong>。' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-primary btn-sm" id="btnGateGoDue">⏰ 先去复习到期词</button>' +
              '<button type="button" class="btn btn-sm" id="btnGateBypassToday">今日先跳过</button>' +
            '</div>' +
          '</div>';
        }
        return '<div class="review-gate-card is-ok">' +
          '<div style="font-size:13px;line-height:1.5;color:var(--emerald);font-weight:700;">' +
            '✅ 今日复习进度：已复习 ' + plan.reviewCount + ' / ' + plan.reviewGoal + ' 词' + (plan.dueCount > 0 ? (' · 剩余到期 ' + plan.dueCount + ' 词') : ' · 到期词已全部清完') +
          '</div>' +
        '</div>';
      }

      function bindReviewGateBanner(container) {
        if (!container) return;
        const goBtn = container.querySelector('#btnGateGoDue');
        if (goBtn) {
          goBtn.addEventListener('click', () => {
            setVocabSubMode('due');
            resumeOrStartDueReview();
          });
        }
        const bypassBtn = container.querySelector('#btnGateBypassToday');
        if (bypassBtn) {
          bypassBtn.addEventListener('click', () => {
            appState.todayGateBypassDate = getTodayKey();
            markDirtyAndSync();
            renderGroupSprintUi();
            showToast('已允许今日直接学新词（仍建议抽空清完到期复习）');
          });
        }
      }

      function startNextGroupSprint(alreadyMasteredAll = false) {
        if (!alreadyMasteredAll) {
          const plan = getDailyPlanStats();
          if (plan.reviewGateBlocked) {
            showToast('⏰ 今日复习还差 ' + plan.remainingToGoal + ' 词达标，先帮你打开到期复习（也可点跳过）');
            setVocabSubMode('due');
            resumeOrStartDueReview();
            return;
          }
        }
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        if (alreadyMasteredAll) {
          const now = Date.now();
          if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
          for (const id of (gs.wordIds || [])) {
            const w = wordById.get(id);
            if (!w) continue;
            const wasNew = getWordStatus(w) === 'new';
            appState.statuses[w.id] = 'mastered';
            appState.statusMeta[w.id] = now;
            recordWordSrsOutcome(w, true, { isNewLearn: wasNew });
          }
          gs.completedGroupCount = (gs.completedGroupCount || 0) + 1;
        }
        gs.groupNum = (gs.groupNum || 1) + 1;
        gs.rerollCount = 0;
        const drawn = drawFreshGroupWords(20, appState.statuses, gs.groupNum * 100003 + (gs.cycle || 1) * 997);
        gs.wordIds = drawn.wordIds;
        gs.slashedIds = [];
        gs.recogQueue = [];
        gs.recogDoneIds = [];
        gs.recogUnknownIds = [];
        gs.quizQueue = [];
        gs.quizPassedIds = [];
        gs.quizMissedIds = [];
        gs.quizQTypes = {};
        gs.stage = 'preview';
        recogRevealed = false;
        markDirtyAndSync();
        updateKPIs();
        updateScopeCounts();
        renderTodayReviewSubBadge();
        renderGroupSprintUi();
        if (drawn.wordIds.length) {
          showToast('🚀 已开启第 ' + gs.groupNum + ' 组未学新词（' + drawn.wordIds.length + ' 词）');
        } else {
          showToast('🎉 全库所有新词已全部掌握！');
        }
      }

      function recordGroupQuizOutcome(wordId, isCorrect, opts = {}) {
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const activeIds = getActiveGroupWordIds(gs);
        if (!activeIds.includes(wordId)) return { groupFinished: false };
        if (isCorrect) {
          if (!gs.quizPassedIds.includes(wordId)) gs.quizPassedIds.push(wordId);
          if (opts.clearMissed) {
            gs.quizMissedIds = (gs.quizMissedIds || []).filter(id => id !== wordId);
          }
          gs.quizQueue = (gs.quizQueue || []).filter(id => id !== wordId);
          const finished = checkGroupQuizFinished(gs);
          if (finished) {
            finalizeCurrentGroupMastery(gs);
          } else {
            markDirtyAndSync();
          }
          renderGroupHeaderBar();
          return { groupFinished: finished };
        }
        if (opts.rollbackPass) {
          gs.quizPassedIds = (gs.quizPassedIds || []).filter(id => id !== wordId);
          if (gs.stage === 'done') gs.stage = 'quiz';
        }
        if (!gs.quizMissedIds.includes(wordId)) gs.quizMissedIds.push(wordId);
        if (!gs.quizQueue.includes(wordId)) {
          const insertAt = pickWideRandomOffset(gs.quizQueue.length, 0.25, 0.9, 4);
          gs.quizQueue.splice(insertAt, 0, wordId);
        }
        markDirtyAndSync();
        renderGroupHeaderBar();
        return { groupFinished: false };
      }

      function renderGroupHeaderBar() {
        const bar = document.getElementById('vocabGroupBar');
        if (!bar) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const st = getGroupProgressStats();
        const masteredCnt = VOCAB_DATA.filter(w => getWordStatus(w) === 'mastered').length;
        const unlearnedCnt = VOCAB_DATA.filter(w => getWordStatus(w) === 'new').length;
        const pct = gs.stage === 'done'
          ? 100
          : (st.totalSteps ? Math.round((st.doneSteps / st.totalSteps) * 100) : (st.slashedCnt ? 100 : 0));

        bar.innerHTML =
          '<div class="gs-bar-top">' +
            '<div class="gs-title">' +
              '<span>🎯 第 ' + gs.groupNum + ' 组新词（待测 ' + st.activeTotal + ' 词' + (st.slashedCnt > 0 ? (' · 已斩 ' + st.slashedCnt) : '') + '）</span>' +
              '<span class="date-badge">🟢 已掌握 ' + masteredCnt + '/' + VOCAB_DATA.length + ' · ⬜ 未学 ' + unlearnedCnt + '</span>' +
            '</div>' +
            '<div class="gs-steps">' +
              '<button type="button" class="gs-step' + (gs.stage === 'preview' ? ' is-active' : ' is-done') + '" data-gstep="preview">① 速览筛词</button>' +
              '<button type="button" class="gs-step' + (gs.stage === 'recognize' ? ' is-active' : ((gs.stage === 'quiz' || gs.stage === 'done') ? ' is-done' : '')) + '" data-gstep="recognize">② 快速认读 ' + st.recogDone + '/' + st.activeTotal + '</button>' +
              '<button type="button" class="gs-step' + (gs.stage === 'quiz' ? ' is-active' : (gs.stage === 'done' ? ' is-done' : '')) + '" data-gstep="quiz">③ 中英验收 ' + st.quizPassed + '/' + st.activeTotal + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="gs-progress-wrap">' +
            '<div class="gs-progress-track"><div class="gs-progress-fill' + (pct >= 100 ? ' is-done' : '') + '" style="width:' + pct + '%;"></div></div>' +
            '<span class="gs-progress-text">' + (gs.stage === 'done' ? '本组已通关' : ('总进度 ' + st.doneSteps + ' / ' + st.totalSteps + '（' + pct + '%）')) + '</span>' +
          '</div>';
      }

      function renderGroupPreviewPane() {
        const pane = document.getElementById('vocabGroupPreviewPane');
        if (!pane) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const words = gs.wordIds.map(id => wordById.get(id)).filter(Boolean);
        const slashedSet = new Set(gs.slashedIds || []);
        const activeIds = getActiveGroupWordIds(gs);

        if (!words.length) {
          const masteredCnt = VOCAB_DATA.filter(w => getWordStatus(w) === 'mastered').length;
          pane.innerHTML =
            '<div class="train-card" style="text-align:center;padding:24px 16px;">' +
              '<div style="font-size:20px;font-weight:900;color:var(--emerald);margin-bottom:8px;">🎉 全库 ' + VOCAB_DATA.length + ' 个新词已全部学完！</div>' +
              '<div style="font-size:13.5px;color:var(--ink-2);margin-bottom:14px;">当前已掌握 <strong>' + masteredCnt + '</strong> 词。现在可以在「🔄 已掌握随机刷词」巩固旧词，或去「📖 语境阅读」用已掌握词生成 AI 短文检验！</div>' +
              '<div class="btn-row" style="justify-content:center;">' +
                '<button type="button" class="btn btn-primary" id="btnAllDoneGoDrill">🔄 去已掌握随机刷词</button>' +
                '<button type="button" class="btn btn-violet" id="btnAllDoneGoAi">📖 去 AI 语境生文</button>' +
              '</div>' +
            '</div>';
          document.getElementById('btnAllDoneGoDrill').addEventListener('click', () => {
            setVocabSubMode('due');
          });
          document.getElementById('btnAllDoneGoAi').addEventListener('click', () => {
            const tabBtn = document.querySelector('.mode-tab[data-tab="reading"]');
            if (tabBtn) tabBtn.click();
            const panel = document.getElementById('aiGenPanel');
            if (panel) panel.classList.remove('hidden');
            const mBtn = document.querySelector('#aiPoolRow [data-aipool="mastered"]');
            if (mBtn) mBtn.click();
          });
          return;
        }

        const previewFamCounts = new Map();
        for (const w of words) {
          const fk = familyGroupOfId.get(w.id);
          if (fk) previewFamCounts.set(fk, (previewFamCounts.get(fk) || 0) + 1);
        }

        pane.innerHTML =
          buildReviewGateBannerHtml() +
          '<div class="train-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<div>' +
                '<div style="font-size:16px;font-weight:900;color:var(--ink);">📖 第 ' + gs.groupNum + ' 组 · ① 速览筛词（仅从未学池抽取）</div>' +
                '<div style="font-size:12.5px;color:var(--muted);">扫一眼本组 ' + words.length + ' 词：同根词已自动打包相邻排布；本来就很熟的直接点「⚡ 已熟跳过」划掉（剩 <strong>' + activeIds.length + '</strong> 词进入认读与验收）。</div>' +
              '</div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-sm" id="btnGsReroll">🔀 换一批未学词</button>' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnGsStartRecog">' + (activeIds.length ? ('▶ 开始 ② 快速认读（' + activeIds.length + ' 词）') : ('🎉 本组已全斩！开启第 ' + (gs.groupNum + 1) + ' 组 →')) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="gs-preview-grid">' +
              words.map((w, idx) => {
                const isSlashed = slashedSet.has(w.id);
                const fk = familyGroupOfId.get(w.id);
                const isFamily = Boolean(fk && (previewFamCounts.get(fk) || 0) > 1);
                return '<div class="gs-preview-item' + (isFamily ? ' is-family' : '') + (isSlashed ? ' is-slashed' : '') + '">' +
                  '<div class="gs-preview-head">' +
                    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                      '<span style="font-size:11.5px;font-weight:800;color:var(--muted);">' + String(idx + 1).padStart(2, '0') + '</span>' +
                      '<strong class="gs-preview-word" style="font-family:var(--font-serif);font-size:17px;color:var(--ink);">' + esc(w.word) + '</strong>' +
                      '<span style="font-family:var(--font-mono);font-size:11.5px;color:var(--muted);">' + esc(w.ipa) + '</span>' +
                      (isFamily ? '<span class="gs-family-badge">🔗 同根连记</span>' : '') +
                    '</div>' +
                    '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">' +
                      '<button type="button" class="gs-slash-btn' + (isSlashed ? ' is-slashed' : '') + '" data-gsslash="' + w.id + '">' + (isSlashed ? '✓ 已斩(撤回)' : '⚡ 已熟跳过') + '</button>' +
                      '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(w.speechText) + '" style="min-height:26px;padding:1px 7px;font-size:11.5px;">🔊</button>' +
                    '</div>' +
                  '</div>' +
                  '<div style="font-size:13.5px;font-weight:800;color:var(--ink);">' + formatMeaningHtml(esc(w.meaning)) + '</div>' +
                  (w.collocation ? '<div style="font-size:12px;color:var(--cobalt);font-weight:700;">🔗 ' + esc(w.collocation) + (w.collocationTrans ? '（' + esc(w.collocationTrans) + '）' : '') + '</div>' : '') +
                  (w.mnemonic ? '<div style="font-size:11.5px;color:var(--muted);">💡 ' + esc(w.mnemonic) + '</div>' : '') +
                '</div>';
              }).join('') +
            '</div>' +
            '<div class="btn-row" style="justify-content:center;">' +
              '<button type="button" class="btn btn-primary" id="btnGsStartRecogBottom">' + (activeIds.length ? ('▶ 看完了，进入 ② 快速认读（' + activeIds.length + ' 词）→') : ('🎉 本组已全斩！开启第 ' + (gs.groupNum + 1) + ' 组 →')) + '</button>' +
            '</div>' +
          '</div>';

        pane.querySelectorAll('[data-gsslash]').forEach(btn => {
          btn.addEventListener('click', () => {
            const wid = btn.getAttribute('data-gsslash');
            const w = wordById.get(wid);
            if (!w) return;
            if ((gs.slashedIds || []).includes(wid)) {
              unslashGroupWord(w);
              showToast('↩ 已恢复「' + w.word + '」到本组待测');
            } else {
              slashGroupWord(w);
              showToast('⚡ 已斩「' + w.word + '」→ 🟢 已掌握（待测 -1）');
            }
            renderGroupSprintUi();
          });
        });

        const startFn = () => {
          const curActive = getActiveGroupWordIds(gs);
          if (!curActive.length) {
            startNextGroupSprint(true);
            return;
          }
          if (!gs.recogQueue.length || gs.recogDoneIds.length >= curActive.length) {
            gs.recogQueue = shuffleWithFamilySpacing(curActive);
            gs.recogDoneIds = [];
            gs.recogUnknownIds = [];
          }
          gs.stage = 'recognize';
          recogRevealed = false;
          lastAutoSpokenRecogId = null;
          markDirtyAndSync();
          renderGroupSprintUi(true);
        };
        document.getElementById('btnGsStartRecog').addEventListener('click', startFn);
        document.getElementById('btnGsStartRecogBottom').addEventListener('click', startFn);
        document.getElementById('btnGsReroll').addEventListener('click', () => {
          gs.rerollCount = (gs.rerollCount || 0) + 1;
          const drawn = drawFreshGroupWords(20, appState.statuses, (gs.groupNum || 1) * 100003 + (gs.cycle || 1) * 997 + gs.rerollCount * 131);
          gs.wordIds = drawn.wordIds;
          gs.slashedIds = [];
          gs.recogQueue = [];
          gs.recogDoneIds = [];
          gs.recogUnknownIds = [];
          gs.quizQueue = [];
          gs.quizPassedIds = [];
          gs.quizMissedIds = [];
          gs.quizQTypes = {};
          gs.stage = 'preview';
          markDirtyAndSync();
          renderGroupSprintUi();
          showToast('🔀 已重新抽取 ' + drawn.wordIds.length + ' 个未学词');
        });
        bindReviewGateBanner(pane);
      }

      function renderGroupRecognizePane(autoSpeak = false) {
        const pane = document.getElementById('vocabGroupRecognizePane');
        if (!pane) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const activeIds = getActiveGroupWordIds(gs);
        if (!activeIds.length) {
          finalizeCurrentGroupMastery(gs);
          renderGroupSprintUi();
          return;
        }
        const activeSet = new Set(activeIds);
        const doneSet = new Set(gs.recogDoneIds || []);
        gs.recogQueue = (gs.recogQueue || []).filter(id => activeSet.has(id) && !doneSet.has(id));
        if (!gs.recogQueue.length) {
          const rem = activeIds.filter(id => !doneSet.has(id));
          if (!rem.length) {
            initGroupQuizQueue(gs);
            gs.stage = 'quiz';
            recogRevealed = false;
            lastAutoSpokenRecogId = null;
            markDirtyAndSync();
            showToast('⚡ 认读完成！进入 ③ 随机看英写中 / 看中写英验收（' + activeIds.length + ' 词）');
            renderGroupSprintUi(true);
            return;
          }
          gs.recogQueue = shuffleArrayCopy(rem);
        }

        const w = wordById.get(gs.recogQueue[0]);
        if (!w) {
          gs.recogQueue.shift();
          renderGroupRecognizePane();
          return;
        }
        const extraRecogHtml = buildWordDetailExtraHtml(w);
        const recogUseLine = deriveWordUsageGuide(w);
        const hasDetailLines = Boolean(w.mnemonic || recogUseLine || w.collocation || w.example_en || w.related || extraRecogHtml);
        const st = getGroupProgressStats();
        const curNum = Math.min(st.activeTotal, st.recogDone + 1);

        pane.innerHTML =
          '<article class="train-card">' +
            '<div class="card-meta-top">' +
              '<div class="meta-badges">' +
                '<span class="qtype-badge qt-en2zh">② 快速认读（先混脸熟）</span>' +
                '<span class="date-badge">📅 ' + esc(w.date || '筑基档案') + '</span>' +
              '</div>' +
              '<span class="queue-info">第 ' + curNum + ' / ' + st.activeTotal + ' 词 · 待测 ' + gs.recogQueue.length + ' 词</span>' +
            '</div>' +
            '<div class="gs-recog-stage">' +
              '<div class="gs-recog-word">' + esc(w.word) + '</div>' +
              '<div style="display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
                '<span style="font-family:var(--font-mono);font-size:13px;color:var(--muted);">' + esc(w.ipa) + '</span>' +
                (!recogRevealed ? '<span class="prompt-pos" style="margin:0;">' + esc(w.pos) + '</span>' : '') +
              '</div>' +
              '<div class="audio-row">' +
                '<button type="button" class="audio-btn" id="btnRecogSpeak" data-speak="' + esc(w.speechText) + '" data-speak-repeat="1">🔊 朗读发音</button>' +
                '<button type="button" class="audio-btn" id="btnRecogSlow" data-speak="' + esc(w.speechText) + '" data-speak-rate="0.75" data-speak-repeat="1">🐢 0.75x 慢速</button>' +
                '<button type="button" class="audio-btn" id="btnRecogAutoSpeak">' + (autoSpeakVocab ? '🔊 自动读音：开' : '🔇 自动读音：关') + '</button>' +
              '</div>' +
            '</div>' +
            (!recogRevealed
              ? '<div class="btn-row" style="justify-content:center;margin-top:4px;">' +
                  '<button type="button" class="btn btn-success" id="btnRecogKnown">✅ 认识（下一词）</button>' +
                  '<button type="button" class="btn btn-primary" id="btnRecogUnknown">👀 不熟（看释义）</button>' +
                '</div>' +
                '<div class="recog-util-row"><button type="button" class="qs-btn qs-slash-subtle" id="btnRecogSlash" title="连点两次：移入已掌握并跳过本组">⚡ 太熟斩词</button></div>'
              : '<div class="result-box" style="margin-top:8px;">' +
                  '<div class="word-detail-card">' +
                    '<div class="word-detail-top">' +
                      '<div class="detail-meaning">' + formatMeaningHtml(esc(w.meaning)) + '</div>' +
                    '</div>' +
                    (hasDetailLines
                      ? '<div class="word-detail-divider"></div><div class="word-detail-body">' +
                          (w.mnemonic ? '<div class="det-line"><span class="det-tag tag-mem">💡 记忆法</span><span>' + esc(w.mnemonic) + '</span></div>' : '') +
                          (recogUseLine ? '<div class="det-line"><span class="det-tag tag-use">🧭 怎么用</span><span>' + esc(recogUseLine) + '</span></div>' : '') +
                          (w.collocation ? '<div class="det-line"><span class="det-tag tag-col">🔗 雅思搭配</span><span><strong>' + esc(w.collocation) + '</strong>' + (w.collocationTrans ? '（' + esc(w.collocationTrans) + '）' : '') + '</span></div>' : '') +
                          buildExampleSectionHtml(w) +
                          buildRelatedRowsHtml(w) +
                          extraRecogHtml +
                        '</div>'
                      : '') +
                  '</div>' +
                  '<div class="btn-row" style="justify-content:center;margin-top:8px;">' +
                    '<button type="button" class="btn btn-primary" id="btnRecogNext">记一下，下一词 (Enter) →</button>' +
                  '</div>' +
                  '<div class="recog-util-row"><button type="button" class="qs-btn qs-slash-subtle" id="btnRecogSlash" title="连点两次：移入已掌握并跳过本组">⚡ 太熟斩词</button></div>' +
                '</div>') +
          '</article>';

        preloadEnglishAudio(w.speechText);
        const nextRecogWord = gs.recogQueue[1] ? wordById.get(gs.recogQueue[1]) : null;
        if (nextRecogWord && nextRecogWord.speechText) preloadEnglishAudio(nextRecogWord.speechText);

        const recogAutoBtn = document.getElementById('btnRecogAutoSpeak');
        if (recogAutoBtn) recogAutoBtn.addEventListener('click', toggleAutoSpeakVocab);

        if (!recogRevealed && autoSpeak && autoSpeakVocab && lastAutoSpokenRecogId !== w.id) {
          lastAutoSpokenRecogId = w.id;
          playEnglishAudio(w.speechText, { repeat: 1, btn: document.getElementById('btnRecogSpeak'), isAuto: true });
        }

        const advanceRecog = () => {
          const curId = gs.recogQueue.shift();
          if (curId && !gs.recogDoneIds.includes(curId)) gs.recogDoneIds.push(curId);
          recogRevealed = false;
          lastAutoSpokenRecogId = null;
          markDirtyAndSync();
          renderGroupSprintUi(true);
        };

        const knownBtn = document.getElementById('btnRecogKnown');
        if (knownBtn) knownBtn.addEventListener('click', advanceRecog);

        const unknownBtn = document.getElementById('btnRecogUnknown');
        if (unknownBtn) {
          unknownBtn.addEventListener('click', () => {
            if (!gs.recogUnknownIds.includes(w.id)) gs.recogUnknownIds.push(w.id);
            recogRevealed = true;
            markDirtyAndSync();
            speak(w.speechText);
            renderGroupRecognizePane();
          });
        }

        const nextBtn = document.getElementById('btnRecogNext');
        if (nextBtn) nextBtn.addEventListener('click', advanceRecog);

        const slashBtn = document.getElementById('btnRecogSlash');
        if (slashBtn) {
          bindTwoStepSlashButton(slashBtn, () => {
            executeSlashWithUndo(w, { sourceStage: 'recognize' });
          }, '⚡ 太熟斩词');
        }
        bindRelLinkHandlers(pane);
      }

      function renderGroupDonePane() {
        const pane = document.getElementById('vocabGroupDonePane');
        if (!pane) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const allWords = (gs.wordIds || []).map(id => wordById.get(id)).filter(Boolean);
        const slashedSet = new Set(gs.slashedIds || []);
        const missedSet = new Set(gs.quizMissedIds || []);
        const activeCount = Math.max(0, allWords.length - slashedSet.size);
        const missedWords = allWords.filter(w => missedSet.has(w.id));
        const firstPass = Math.max(0, activeCount - missedWords.length);
        const cpCount = Math.max(0, Number(gs.groupsSinceCheckpoint) || 0);
        const cpPoolLen = Array.isArray(gs.checkpointPoolIds) ? gs.checkpointPoolIds.length : 0;
        const cpDue = cpCount >= 5 && cpPoolLen > 0;

        pane.innerHTML =
          '<div class="train-card">' +
            '<div class="round-complete-box">' +
              '<div class="round-complete-title">🏆 第 ' + gs.groupNum + ' 组通关！' + allWords.length + ' 词已正式转入 🟢 已掌握</div>' +
              '<div style="font-size:13.8px;color:var(--ink-2);line-height:1.6;">' +
                '⚡ 速览/中途斩熟词：<strong>' + slashedSet.size + '</strong> 词 · ' +
                '✅ 验收一次通过：<strong>' + firstPass + '</strong> 词 · ' +
                '🔄 错词回炉攻克：<strong>' + missedWords.length + '</strong> 词' +
              '</div>' +
              '<div class="cp-banner' + (cpDue ? ' is-due' : '') + '">' +
                (cpDue
                  ? ('🔥 已完成 ' + cpCount + '/5 组！回炉池已累积 ' + cpPoolLen + ' 个卡壳词，建议立刻进行一次「5组回炉再测」（没错留在 🟢 已掌握，连错2次移入 🔴 遗忘，不回未学）')
                  : (missedWords.length
                      ? ('🔥 本组 ' + missedWords.length + ' 个卡壳词已自动收入「5组回炉池」（累计 ' + cpPoolLen + ' 词 · 当前进度 ' + cpCount + '/5 组）')
                      : ('✨ 本组无卡壳词！5组回炉进度：' + cpCount + '/5 组（回炉池累计 ' + cpPoolLen + ' 词）'))) +
              '</div>' +
              '<div class="gs-word-chips">' +
                allWords.map(w => {
                  const isMissed = missedSet.has(w.id);
                  const isSlashed = slashedSet.has(w.id);
                  return '<span class="gs-wchip' + (isMissed ? ' is-peeked' : '') + '">' +
                    (isSlashed ? '⚡ ' : (isMissed ? '🔄 ' : '✓ ')) + esc(w.word) +
                  '</span>';
                }).join('') +
              '</div>' +
              '<div class="btn-row" style="margin-top:4px;">' +
                '<button type="button" class="btn btn-success" id="btnGsNextGroup">🚀 开启第 ' + (gs.groupNum + 1) + ' 组未学新词 →</button>' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnGsGoReview">⏰ 去复习到期词</button>' +
                '<button type="button" class="btn btn-violet btn-sm" id="btnGsGoAiRead">📖 去 AI 语境生文</button>' +
              '</div>' +
            '</div>' +
          '</div>';

        document.getElementById('btnGsNextGroup').addEventListener('click', () => startNextGroupSprint(false));
        document.getElementById('btnGsGoReview').addEventListener('click', () => {
          setVocabSubMode('due');
          resumeOrStartDueReview();
        });
        document.getElementById('btnGsGoAiRead').addEventListener('click', () => {
          const tabBtn = document.querySelector('.mode-tab[data-tab="reading"]');
          if (tabBtn) tabBtn.click();
          const panel = document.getElementById('aiGenPanel');
          if (panel) panel.classList.remove('hidden');
          const mBtn = document.querySelector('#aiPoolRow [data-aipool="mastered"]');
          if (mBtn) mBtn.click();
        });
      }

      document.getElementById('vocabGroupBar').addEventListener('click', e => {
        const btn = e.target.closest('[data-gstep]');
        if (!btn) return;
        const nextStage = btn.getAttribute('data-gstep');
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const activeIds = getActiveGroupWordIds(gs);
        if (nextStage !== 'preview' && !activeIds.length) {
          showToast('本组已全部斩完，请直接开启下一组');
          return;
        }
        if (nextStage === 'recognize') {
          if (!gs.recogQueue.length || gs.recogDoneIds.length >= activeIds.length) {
            gs.recogQueue = shuffleArrayCopy(activeIds);
            gs.recogDoneIds = [];
          }
          recogRevealed = false;
        } else if (nextStage === 'quiz') {
          if (!gs.quizQueue.length || checkGroupQuizFinished(gs)) {
            initGroupQuizQueue(gs);
          }
        }
        gs.stage = nextStage;
        lastAutoSpokenRecogId = null;
        markDirtyAndSync();
        renderGroupSprintUi(true);
      });

      function renderGroupSprintUi(autoSpeak = false) {
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const barEl = document.getElementById('vocabGroupBar');
        const prevEl = document.getElementById('vocabGroupPreviewPane');
        const recogEl = document.getElementById('vocabGroupRecognizePane');
        const doneEl = document.getElementById('vocabGroupDonePane');
        const drillPane = document.getElementById('vocabDrillPane');
        const filterWrap = document.getElementById('vocabFilterWrap');

        if (vocabSubMode !== 'group') {
          if (barEl) barEl.classList.add('hidden');
          if (prevEl) prevEl.classList.add('hidden');
          if (recogEl) recogEl.classList.add('hidden');
          if (doneEl) doneEl.classList.add('hidden');
          if (filterWrap) filterWrap.classList.remove('hidden');
          return;
        }
        if (barEl) barEl.classList.remove('hidden');
        renderGroupHeaderBar();
        if (filterWrap) filterWrap.classList.add('hidden');

        if (gs.stage === 'preview') {
          if (prevEl) prevEl.classList.remove('hidden');
          if (recogEl) recogEl.classList.add('hidden');
          if (doneEl) doneEl.classList.add('hidden');
          if (drillPane) drillPane.classList.add('hidden');
          renderGroupPreviewPane();
        } else if (gs.stage === 'recognize') {
          if (prevEl) prevEl.classList.add('hidden');
          if (recogEl) recogEl.classList.remove('hidden');
          if (doneEl) doneEl.classList.add('hidden');
          if (drillPane) drillPane.classList.add('hidden');
          renderGroupRecognizePane(autoSpeak);
        } else if (gs.stage === 'quiz') {
          if (barEl) barEl.classList.add('hidden');
          if (prevEl) prevEl.classList.add('hidden');
          if (recogEl) recogEl.classList.add('hidden');
          if (doneEl) doneEl.classList.add('hidden');
          if (drillPane) drillPane.classList.remove('hidden');
          pickNextVocabCard(autoSpeak);
        } else {
          if (prevEl) prevEl.classList.add('hidden');
          if (recogEl) recogEl.classList.add('hidden');
          if (doneEl) doneEl.classList.remove('hidden');
          if (drillPane) drillPane.classList.add('hidden');
          renderGroupDonePane();
        }
      }

      function startCheckpointTest() {
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const pool = Array.isArray(gs.checkpointPoolIds) ? gs.checkpointPoolIds.filter(id => wordById.has(id)) : [];
        if (!pool.length) {
          showToast('当前回炉池暂无待测词');
          return;
        }
        gs.checkpointQueue = shuffleWithFamilySpacing(pool);
        const qTypes = {};
        const mixed = shuffleArrayCopy(pool);
        const enCount = Math.random() < 0.5 ? Math.floor(mixed.length / 2) : Math.ceil(mixed.length / 2);
        mixed.forEach((id, idx) => {
          qTypes[id] = idx < enCount ? 'en2zh' : 'zh2en';
        });
        gs.checkpointQTypes = qTypes;
        gs.checkpointPassedIds = [];
        gs.checkpointDemotedIds = [];
        gs.checkpointStage = 'testing';
        markDirtyAndSync();
        vocabSubMode = 'checkpoint';
        document.querySelectorAll('#vocabSubBar [data-vsub]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-vsub') === 'checkpoint');
        });
        renderGroupSprintUi();
        renderCheckpointUi();
      }

      function recordCheckpointOutcome(wordId, isCorrect, opts = {}) {
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const w = wordById.get(wordId);
        if (!w) return { finished: false, buffered: false, demoted: false, outcome: null };
        gs.checkpointQueue = (gs.checkpointQueue || []).filter(id => id !== wordId);
        let buffered = false;
        let demoted = false;
        let outcome = null;
        if (isCorrect) {
          gs.checkpointPoolIds = (gs.checkpointPoolIds || []).filter(id => id !== wordId);
          if (opts.clearDemoted) {
            gs.checkpointDemotedIds = (gs.checkpointDemotedIds || []).filter(id => id !== wordId);
          }
          if (!Array.isArray(gs.checkpointPassedIds)) gs.checkpointPassedIds = [];
          if (!gs.checkpointPassedIds.includes(wordId)) gs.checkpointPassedIds.push(wordId);
          setWordStatus(w, 'mastered', { resetStat: true });
          recordWordSrsOutcome(w, true);
          outcome = { transitionType: 'recover', nextStatus: 'mastered' };
        } else {
          if (opts.rollbackPass) {
            gs.checkpointPassedIds = (gs.checkpointPassedIds || []).filter(id => id !== wordId);
          }
          const stat = getWordStat(w);
          stat.wrongStreak = Number(stat.wrongStreak || 0) + 1;
          stat.totalWrong = Number(stat.totalWrong || 0) + 1;
          if (getWordStatus(w) === 'mastered' && stat.wrongStreak < 2) {
            saveWordStat(w, stat);
            const insertAt = pickWideRandomOffset(gs.checkpointQueue.length, 0.25, 0.9, 4);
            gs.checkpointQueue.splice(insertAt, 0, wordId);
            buffered = true;
            outcome = { transitionType: 'mastered_warn', nextStatus: 'mastered' };
          } else {
            gs.checkpointPoolIds = (gs.checkpointPoolIds || []).filter(id => id !== wordId);
            if (!Array.isArray(gs.checkpointDemotedIds)) gs.checkpointDemotedIds = [];
            if (!gs.checkpointDemotedIds.includes(wordId)) gs.checkpointDemotedIds.push(wordId);
            setWordStatus(w, 'forgotten', { resetStat: true });
            recordWordSrsOutcome(w, false);
            demoted = true;
            outcome = { transitionType: 'demote', nextStatus: 'forgotten' };
          }
        }
        const finished = gs.checkpointQueue.length === 0;
        if (finished) {
          gs.checkpointStage = 'done';
          if (!(gs.checkpointPoolIds || []).length) {
            gs.groupsSinceCheckpoint = 0;
          }
        }
        markDirtyAndSync();
        updateKPIs();
        updateScopeCounts();
        renderCheckpointSubBadge();
        renderCheckpointHeaderBar();
        return { finished, buffered, demoted, outcome };
      }

      function renderCheckpointHeaderBar() {
        const bar = document.getElementById('vocabCheckpointBar');
        if (!bar) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const passedCnt = (gs.checkpointPassedIds || []).length;
        const demotedCnt = (gs.checkpointDemotedIds || []).length;
        const remCnt = (gs.checkpointQueue || []).length;
        const doneCnt = passedCnt + demotedCnt;
        const total = doneCnt + remCnt;
        const pct = total ? Math.round((doneCnt / total) * 100) : 0;
        bar.innerHTML =
          '<div class="gs-bar-top">' +
            '<div class="gs-title">' +
              '<span>🔥 5组回炉再测（没错通过，首错稍后随机复核，连错2次移入 🔴 遗忘）</span>' +
              '<span class="date-badge">✅ 通过 ' + passedCnt + ' · 🔴 移入遗忘 ' + demotedCnt + '</span>' +
            '</div>' +
            '<div class="gs-steps">' +
              '<button type="button" class="btn btn-sm" id="btnCpBackOverview">← 退回池概览</button>' +
            '</div>' +
          '</div>' +
          '<div class="gs-progress-wrap">' +
            '<div class="gs-progress-track"><div class="gs-progress-fill' + (pct >= 100 ? ' is-done' : '') + '" style="width:' + pct + '%;"></div></div>' +
            '<span class="gs-progress-text">已测 ' + doneCnt + ' / ' + total + '（' + pct + '%）</span>' +
          '</div>';
        const backBtn = document.getElementById('btnCpBackOverview');
        if (backBtn) {
          backBtn.addEventListener('click', () => {
            gs.checkpointStage = 'idle';
            markDirtyAndSync();
            renderCheckpointUi();
          });
        }
      }

      function renderCheckpointOverviewPane() {
        const pane = document.getElementById('vocabCheckpointOverviewPane');
        if (!pane) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const poolWords = (gs.checkpointPoolIds || []).map(id => wordById.get(id)).filter(Boolean);
        const cpCount = Math.max(0, Number(gs.groupsSinceCheckpoint) || 0);
        const pct = Math.min(100, Math.round((cpCount / 5) * 100));
        const isDue = cpCount >= 5 && poolWords.length > 0;

        pane.innerHTML =
          '<div class="train-card">' +
            '<div class="gs-bar-top" style="margin-bottom:8px;">' +
              '<div class="gs-title">' +
                '<span>🔥 5组回炉复盘池（累积各组卡壳词，五组一再测）</span>' +
                '<span class="date-badge">' + (isDue ? '🚨 已满5组待测' : ('进度 ' + cpCount + '/5 组')) + ' · 共 ' + poolWords.length + ' 词</span>' +
              '</div>' +
              '<div class="btn-row">' +
                (poolWords.length
                  ? '<button type="button" class="btn ' + (isDue ? 'btn-danger' : 'btn-primary') + ' btn-sm" id="btnCpStartTest">🔥 立即开始回炉再测（' + poolWords.length + ' 词）→</button>'
                  : '') +
                '<button type="button" class="btn btn-sm" id="btnCpGoGroup">🎯 回到 20 词学新词</button>' +
              '</div>' +
            '</div>' +
            '<div class="gs-progress-wrap" style="margin-bottom:10px;">' +
              '<div class="gs-progress-track"><div class="gs-progress-fill' + (isDue ? ' is-done' : '') + '" style="width:' + pct + '%;"></div></div>' +
              '<span class="gs-progress-text">' + cpCount + ' / 5 组</span>' +
            '</div>' +
            '<div style="font-size:13px;color:var(--ink-2);line-height:1.6;margin-bottom:10px;">' +
              '规则：每组 20 词通关后，该组曾卡壳回炉的词会自动进入这里。回炉再测采用<strong>随机混合（看英写中 / 看中写英）</strong>，<strong>没错即通过（稳固在 🟢 已掌握）</strong>，<strong>首次错稍后随机复核，连错2次移入 🔴 遗忘词（不退回未学）</strong>（日常复习仍随机抽取，想专攻时点击「🔴 遗忘与重灾区」即可）。' +
            '</div>' +
            (poolWords.length
              ? '<div class="gs-word-chips" style="justify-content:flex-start;">' +
                  poolWords.map(w =>
                    '<button type="button" class="gs-wchip is-peeked" data-speak="' + esc(w.speechText) + '" title="' + esc(w.meaning) + '" style="cursor:pointer;">🔊 ' + esc(w.word) + ' <span style="opacity:0.75;font-weight:600;">(' + esc(w.pos) + ')</span></button>'
                  ).join('') +
                '</div>'
              : '<div class="round-complete-box" style="background:var(--surface);border-color:var(--border);">' +
                  '<div style="font-size:15px;font-weight:800;color:var(--ink);">✨ 回炉池暂空</div>' +
                  '<div style="font-size:13px;color:var(--muted);">继续在「🎯 20词分组学新词」通关新组，若组内出现卡壳词会自动收集到这里。</div>' +
                '</div>') +
          '</div>';

        const startBtn = document.getElementById('btnCpStartTest');
        if (startBtn) startBtn.addEventListener('click', startCheckpointTest);
        const goGrp = document.getElementById('btnCpGoGroup');
        if (goGrp) goGrp.addEventListener('click', () => setVocabSubMode('group'));
      }

      function renderCheckpointDonePane() {
        const pane = document.getElementById('vocabCheckpointDonePane');
        if (!pane) return;
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const passedWords = (gs.checkpointPassedIds || []).map(id => wordById.get(id)).filter(Boolean);
        const demotedWords = (gs.checkpointDemotedIds || []).map(id => wordById.get(id)).filter(Boolean);

        pane.innerHTML =
          '<div class="train-card">' +
            '<div class="round-complete-box">' +
              '<div class="round-complete-title">🏁 阶段回炉再测完成！</div>' +
              '<div style="font-size:13.8px;color:var(--ink-2);line-height:1.6;">' +
                '✅ 彻底通过（留存 🟢 已掌握）：<strong>' + passedWords.length + '</strong> 词 · ' +
                '🔴 移入遗忘（可点「遗忘与重灾区」专攻）：<strong>' + demotedWords.length + '</strong> 词' +
              '</div>' +
              '<div class="gs-word-chips">' +
                passedWords.map(w => '<span class="gs-wchip">✓ ' + esc(w.word) + '</span>').join('') +
                demotedWords.map(w => '<span class="gs-wchip is-peeked">🔴 ' + esc(w.word) + '</span>').join('') +
              '</div>' +
              '<div class="btn-row" style="margin-top:4px;">' +
                '<button type="button" class="btn btn-success" id="btnCpDoneToGroup">🚀 回到 20 词分组学新词 →</button>' +
                '<button type="button" class="btn btn-sm" id="btnCpDoneOverview">📋 查看回炉池</button>' +
              '</div>' +
            '</div>' +
          '</div>';

        document.getElementById('btnCpDoneToGroup').addEventListener('click', () => {
          gs.checkpointStage = 'idle';
          markDirtyAndSync();
          setVocabSubMode('group');
        });
        document.getElementById('btnCpDoneOverview').addEventListener('click', () => {
          gs.checkpointStage = 'idle';
          markDirtyAndSync();
          renderCheckpointUi();
        });
      }

      function renderCheckpointUi() {
        const gs = appState.groupSprint || normalizeGroupSprint(appState);
        const cpBar = document.getElementById('vocabCheckpointBar');
        const cpOver = document.getElementById('vocabCheckpointOverviewPane');
        const cpDone = document.getElementById('vocabCheckpointDonePane');
        const drillPane = document.getElementById('vocabDrillPane');
        const filterWrap = document.getElementById('vocabFilterWrap');
        renderCheckpointSubBadge();

        if (vocabSubMode !== 'checkpoint') {
          if (cpBar) cpBar.classList.add('hidden');
          if (cpOver) cpOver.classList.add('hidden');
          if (cpDone) cpDone.classList.add('hidden');
          return;
        }

        if (gs.checkpointStage === 'testing') {
          if (cpBar) cpBar.classList.remove('hidden');
          if (cpOver) cpOver.classList.add('hidden');
          if (cpDone) cpDone.classList.add('hidden');
          if (filterWrap) filterWrap.classList.add('hidden');
          if (drillPane) drillPane.classList.remove('hidden');
          renderCheckpointHeaderBar();
          pickNextVocabCard(false);
        } else if (gs.checkpointStage === 'done') {
          if (cpBar) cpBar.classList.add('hidden');
          if (cpOver) cpOver.classList.add('hidden');
          if (cpDone) cpDone.classList.remove('hidden');
          if (drillPane) drillPane.classList.add('hidden');
          renderCheckpointDonePane();
        } else {
          if (cpBar) cpBar.classList.add('hidden');
          if (cpOver) cpOver.classList.remove('hidden');
          if (cpDone) cpDone.classList.add('hidden');
          if (drillPane) drillPane.classList.add('hidden');
          renderCheckpointOverviewPane();
        }
      }

      function renderTodayReviewSubBadge() {
        const badge = document.getElementById('todayReviewSubBadge');
        if (!badge) return;
        const tr = syncTodayReviewPool(appState);
        const rem = (tr.queue || []).length;
        const cleared = (tr.clearedIds || []).length;
        if (rem > 0) {
          badge.textContent = '剩 ' + rem + ' 词';
          badge.classList.add('is-due');
        } else if (cleared > 0) {
          badge.textContent = '🎉 已清零';
          badge.classList.remove('is-due');
        } else {
          badge.textContent = '0词';
          badge.classList.remove('is-due');
        }
      }

      function recordTodayReviewOutcome(wordId, isCorrect, opts = {}) {
        const tr = syncTodayReviewPool(appState);
        const w = wordById.get(wordId);
        if (!w) return { cleared: false, finished: false, passedStage: 0, targetStages: 2 };
        if (!tr.passedTypes || typeof tr.passedTypes !== 'object') tr.passedTypes = {};
        if (!Array.isArray(tr.hardIds)) tr.hardIds = [];
        let prevPassed = Array.isArray(tr.passedTypes[wordId]) ? [...tr.passedTypes[wordId]] : [];
        let wasHard = tr.hardIds.includes(wordId);
        if (opts.rollbackFromReset && lastTodayRollback && lastTodayRollback.wordId === wordId) {
          prevPassed = [...(lastTodayRollback.prevPassed || [])];
          wasHard = Boolean(lastTodayRollback.prevHard);
          if (wasHard && !tr.hardIds.includes(wordId)) tr.hardIds.push(wordId);
          else if (!wasHard) tr.hardIds = tr.hardIds.filter(id => id !== wordId);
        }
        const wasCleared = (tr.clearedIds || []).includes(wordId);
        lastTodayRollback = { wordId, prevPassed: [...prevPassed], prevHard: wasHard, wasCleared };

        let cleared = false;
        let passedStage = 0;
        let targetStages = getTodayTargetStages(tr, wordId);
        if (isCorrect) {
          todayResetIds.delete(wordId);
          const nextPassed = [...prevPassed];
          if (!nextPassed.includes(currentQType)) nextPassed.push(currentQType);
          passedStage = Math.min(targetStages, nextPassed.length);
          if (nextPassed.length >= targetStages) {
            tr.queue = (tr.queue || []).filter(id => id !== wordId);
            tr.hardIds = tr.hardIds.filter(id => id !== wordId);
            delete tr.progress[wordId];
            delete tr.passedTypes[wordId];
            if (!tr.clearedIds.includes(wordId)) tr.clearedIds.push(wordId);
            cleared = true;
          } else {
            tr.clearedIds = tr.clearedIds.filter(id => id !== wordId);
            if (!tr.queue.includes(wordId)) tr.queue.push(wordId);
            tr.passedTypes[wordId] = nextPassed;
            tr.progress[wordId] = nextPassed.length;
          }
        } else {
          todayResetIds.add(wordId);
          tr.clearedIds = tr.clearedIds.filter(id => id !== wordId);
          if (!tr.queue.includes(wordId)) tr.queue.push(wordId);
          if (!tr.hardIds.includes(wordId)) tr.hardIds.push(wordId);
          targetStages = 3;
          const stepped = prevPassed.slice(0, Math.max(0, prevPassed.length - 1));
          tr.passedTypes[wordId] = stepped;
          tr.progress[wordId] = stepped.length;
          passedStage = stepped.length;
          tr.stage = 'quiz';
          recordWordSrsOutcome(w, false);
        }

        const finished = tr.queue.length === 0;
        if (finished && tr.clearedIds.length > 0) {
          tr.stage = 'done';
        }
        tr.updatedAt = Date.now();
        markDirtyAndSync();
        renderTodayReviewSubBadge();
        renderTodayReviewHeaderBar();
        return { cleared, finished, passedStage, targetStages };
      }

      function quickClearTodayWord(wordId) {
        const tr = syncTodayReviewPool(appState);
        if (!wordById.has(wordId)) return { finished: false };
        tr.queue = (tr.queue || []).filter(id => id !== wordId);
        tr.hardIds = (tr.hardIds || []).filter(id => id !== wordId);
        if (tr.progress) delete tr.progress[wordId];
        if (tr.passedTypes) delete tr.passedTypes[wordId];
        todayResetIds.delete(wordId);
        if (!tr.clearedIds.includes(wordId)) tr.clearedIds.push(wordId);
        const finished = tr.queue.length === 0;
        if (finished && tr.clearedIds.length > 0 && tr.stage === 'quiz') {
          tr.stage = 'done';
        }
        tr.updatedAt = Date.now();
        markDirtyAndSync();
        renderTodayReviewSubBadge();
        renderTodayReviewHeaderBar();
        return { finished };
      }

      function putBackTodayClearedWord(wordId) {
        const tr = syncTodayReviewPool(appState);
        if (!wordById.has(wordId)) return;
        tr.clearedIds = (tr.clearedIds || []).filter(id => id !== wordId);
        if (!tr.passedTypes || typeof tr.passedTypes !== 'object') tr.passedTypes = {};
        tr.passedTypes[wordId] = [];
        tr.progress[wordId] = 0;
        todayResetIds.delete(wordId);
        if (!tr.queue.includes(wordId)) tr.queue.unshift(wordId);
        if (tr.stage === 'done') tr.stage = 'overview';
        tr.updatedAt = Date.now();
        markDirtyAndSync();
        renderTodayReviewUi();
        showToast('↩ 已放回今日待测池（高效 2 关重置）');
      }

      function buildTodayClearedDrawerHtml(tr) {
        const clearedWords = (tr.clearedIds || []).map(id => wordById.get(id)).filter(Boolean);
        if (!clearedWords.length) return '';
        return '<details class="tr-cleared-details">' +
          '<summary class="tr-cleared-summary">✅ 今日已完全记住（' + clearedWords.length + ' 词）· 点击展开回顾 / 放回重测</summary>' +
          '<div class="tr-cleared-list">' +
            clearedWords.map(w =>
              '<span class="tr-cleared-chip">' +
                '<span>✓ ' + esc(w.word) + '</span>' +
                '<button type="button" class="tr-putback-btn" data-tr-putback="' + esc(w.id) + '">↩ 放回重测</button>' +
              '</span>'
            ).join('') +
          '</div>' +
        '</details>';
      }

      function bindTodayClearedDrawerHandlers(container) {
        if (!container) return;
        container.querySelectorAll('[data-tr-putback]').forEach(btn => {
          btn.addEventListener('click', () => {
            putBackTodayClearedWord(btn.getAttribute('data-tr-putback'));
          });
        });
      }

      function toggleTodayInflectionSetting() {
        const tr = syncTodayReviewPool(appState);
        tr.inflectEnabled = !tr.inflectEnabled;
        tr.updatedAt = Date.now();
        markDirtyAndSync();
        if (isTodayReviewActive() && currentCard && !cardSubmitted) {
          currentInflection = buildTodayInflection(currentCard);
          renderVocabCard(false);
        } else {
          renderTodayReviewUi();
        }
        showToast(tr.inflectEnabled ? '⏱ 已开启：动词时态 & 可数名词复数穿插考核' : '已切换为：仅考核原形单词');
      }

      function toggleTodayFirstHintSetting() {
        const tr = syncTodayReviewPool(appState);
        tr.firstLetterHint = !tr.firstLetterHint;
        tr.updatedAt = Date.now();
        markDirtyAndSync();
        if (isTodayReviewActive() && currentCard && !cardSubmitted) {
          renderVocabCard(false);
          renderTodayReviewHeaderBar();
        } else {
          renderTodayReviewUi();
        }
        showToast(tr.firstLetterHint ? '💡 已开启：看中写英直接显示首字母与词长防撞词' : '已关闭：看中写英盲拼不显示首字母');
      }

      function toggleTodayAutoNextSetting() {
        const tr = syncTodayReviewPool(appState);
        tr.autoNextOnRight = !tr.autoNextOnRight;
        tr.updatedAt = Date.now();
        markDirtyAndSync();
        if (isTodayReviewActive()) renderTodayReviewHeaderBar();
        else renderTodayReviewUi();
        showToast(tr.autoNextOnRight ? '⏩ 已开启：答对后自动切下一题' : '已关闭：答对后需按回车进入下一题');
      }

      function renderTodayReviewHeaderBar() {
        const bar = document.getElementById('vocabTodayBar');
        if (!bar) return;
        const tr = syncTodayReviewPool(appState);
        const remCnt = (tr.queue || []).length;
        const clearedCnt = (tr.clearedIds || []).length;
        const total = remCnt + clearedCnt;
        const pct = total ? Math.round((clearedCnt / total) * 100) : 0;
        bar.innerHTML =
          '<div class="gs-bar-top">' +
            '<div class="gs-title">' +
              '<span>🌙 今日已刷回炉</span>' +
              '<span class="date-badge">✅ 已过 ' + clearedCnt + ' · ⏳ 剩余 ' + remCnt + '</span>' +
            '</div>' +
            '<div class="gs-steps">' +
              '<button type="button" class="tr-toggle-btn' + (tr.inflectEnabled ? ' on' : '') + '" id="btnTrToggleInflectBar">' +
                (tr.inflectEnabled ? '⏱ 时态/复数：开' : '⏱ 时态/复数：关') +
              '</button>' +
              '<button type="button" class="tr-toggle-btn' + (tr.firstLetterHint ? ' on' : '') + '" id="btnTrToggleFirstHintBar">' +
                (tr.firstLetterHint ? '💡 防撞词：开' : '💡 防撞词：关') +
              '</button>' +
              '<button type="button" class="tr-toggle-btn' + (tr.autoNextOnRight ? ' on' : '') + '" id="btnTrToggleAutoNextBar">' +
                (tr.autoNextOnRight ? '⏩ 自动下一题：开' : '⏩ 自动下一题：关') +
              '</button>' +
              '<button type="button" class="btn btn-sm" id="btnTrBackOverview">← 返回总览</button>' +
            '</div>' +
          '</div>' +
          '<div class="gs-progress-wrap">' +
            '<div class="gs-progress-track"><div class="gs-progress-fill' + (pct >= 100 ? ' is-done' : '') + '" style="width:' + pct + '%;"></div></div>' +
            '<span class="gs-progress-text">已清零 ' + clearedCnt + ' / ' + total + '（' + pct + '%）</span>' +
          '</div>';
        const tog = document.getElementById('btnTrToggleInflectBar');
        if (tog) tog.addEventListener('click', toggleTodayInflectionSetting);
        const fh = document.getElementById('btnTrToggleFirstHintBar');
        if (fh) fh.addEventListener('click', toggleTodayFirstHintSetting);
        const an = document.getElementById('btnTrToggleAutoNextBar');
        if (an) an.addEventListener('click', toggleTodayAutoNextSetting);
        const backBtn = document.getElementById('btnTrBackOverview');
        if (backBtn) {
          backBtn.addEventListener('click', () => {
            clearTimeout(todayAutoNextTimer);
            tr.stage = 'overview';
            tr.updatedAt = Date.now();
            markDirtyAndSync();
            renderTodayReviewUi();
          });
        }
      }

      function renderBedtimeFlashcardPane(autoSpeak = false) {
        const pane = document.getElementById('vocabTodayOverviewPane');
        if (!pane) return;
        const tr = syncTodayReviewPool(appState);
        const remIds = (tr.queue || []).filter(id => wordById.has(id));
        const clearedCnt = (tr.clearedIds || []).length;
        const fuzzyCnt = (tr.hardIds || []).length;
        const total = remIds.length + clearedCnt;
        const pct = total ? Math.round((clearedCnt / total) * 100) : 0;

        if (!remIds.length) {
          pane.innerHTML =
            '<div class="train-card" style="text-align:center;padding:24px 16px;">' +
              '<div style="font-size:20px;font-weight:900;color:var(--emerald);margin-bottom:6px;">' + (total > 0 ? '🌙 今晚睡前速览已完成！' : '📭 今日暂无已刷词记录') + '</div>' +
              '<div style="font-size:13.5px;color:var(--ink-2);line-height:1.6;margin-bottom:14px;">' +
                (total > 0
                  ? ('今日（' + esc(tr.date) + '）共过完 <strong>' + clearedCnt + '</strong> 词' + (fuzzyCnt > 0 ? (' · 其中 <strong>' + fuzzyCnt + '</strong> 词标为模糊，明天优先进入 ⏰ 复习') : ' · 全部稳稳记住！'))
                  : '先去「⏰ 复习」或「🎯 20词学新词」刷几组词，睡前这里会自动汇总。') +
              '</div>' +
              '<div class="btn-row" style="justify-content:center;">' +
                '<button type="button" class="btn btn-primary" id="btnBedtimeBackDue">← 返回到期复习</button>' +
                (clearedCnt > 0 ? '<button type="button" class="btn btn-sm" id="btnBedtimeRestart">🔁 再过一遍（' + total + ' 词）</button>' : '') +
              '</div>' +
            '</div>';
          document.getElementById('btnBedtimeBackDue').addEventListener('click', () => setVocabSubMode('due'));
          const restartBtn = document.getElementById('btnBedtimeRestart');
          if (restartBtn) {
            restartBtn.addEventListener('click', () => {
              tr.clearedIds = [];
              tr.hardIds = [];
              tr.queue = [];
              syncTodayReviewPool(appState);
              tr.updatedAt = Date.now();
              bedtimeRevealed = false;
              lastAutoSpokenBedtimeId = null;
              markDirtyAndSync();
              renderTodayReviewUi(true);
            });
          }
          return;
        }

        const w = wordById.get(remIds[0]);
        if (!w) {
          tr.queue = tr.queue.filter(id => id !== remIds[0]);
          renderBedtimeFlashcardPane(autoSpeak);
          return;
        }
        const curNum = Math.min(total, clearedCnt + 1);
        pane.innerHTML =
          '<article class="train-card">' +
            '<div class="card-meta-top">' +
              '<div class="meta-badges">' +
                '<span class="qtype-badge qt-en2zh">🌙 睡前速览（零打字）</span>' +
                '<span class="date-badge">第 ' + curNum + ' / ' + total + ' 词</span>' +
              '</div>' +
              '<button type="button" class="btn btn-sm" id="btnBedtimeBackDueTop">← 返回复习</button>' +
            '</div>' +
            '<div class="gs-progress-wrap" style="margin:6px 0 10px;">' +
              '<div class="gs-progress-track"><div class="gs-progress-fill' + (pct >= 100 ? ' is-done' : '') + '" style="width:' + pct + '%;"></div></div>' +
              '<span class="gs-progress-text">' + clearedCnt + ' / ' + total + '（' + pct + '%）</span>' +
            '</div>' +
            '<div class="gs-recog-stage" id="bedtimeCardStage" style="' + (!bedtimeRevealed ? 'cursor:pointer;' : '') + '">' +
              '<div class="gs-recog-word">' + esc(w.word) + '</div>' +
              '<div style="display:flex;justify-content:center;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
                '<span style="font-family:var(--font-mono);font-size:13px;color:var(--muted);">' + esc(w.ipa) + '</span>' +
                (!bedtimeRevealed ? '<span class="prompt-pos" style="margin:0;">' + esc(w.pos) + '</span>' : '') +
              '</div>' +
              '<div class="audio-row">' +
                '<button type="button" class="audio-btn" id="btnBedtimeSpeak" data-speak="' + esc(w.speechText) + '" data-speak-repeat="1">🔊 朗读</button>' +
                '<button type="button" class="audio-btn" data-speak="' + esc(w.speechText) + '" data-speak-rate="0.75" data-speak-repeat="1">🐢 0.75x</button>' +
                '<button type="button" class="audio-btn" id="btnBedtimeAutoSpeak">' + (autoSpeakVocab ? '🔊 自动读音：开' : '🔇 自动读音：关') + '</button>' +
              '</div>' +
            '</div>' +
            (!bedtimeRevealed
              ? '<div class="btn-row" style="justify-content:center;margin-top:6px;">' +
                  '<button type="button" class="btn btn-primary" id="btnBedtimeReveal">👀 翻看释义</button>' +
                  '<button type="button" class="btn btn-success" id="btnBedtimeFastPass">✅ 很熟，下一词</button>' +
                '</div>'
              : '<div class="result-box" style="margin-top:8px;">' +
                  '<div class="word-detail-card">' +
                    '<div class="word-detail-top">' +
                      '<div class="detail-meaning">' + formatMeaningHtml(esc(w.meaning)) + '</div>' +
                    '</div>' +
                    ((w.mnemonic || w.collocation || w.example_en)
                      ? '<div class="word-detail-divider"></div><div class="word-detail-body">' +
                          (w.mnemonic ? '<div class="det-line"><span class="det-tag tag-mem">💡 记忆法</span><span>' + esc(w.mnemonic) + '</span></div>' : '') +
                          (recogUseLine ? '<div class="det-line"><span class="det-tag tag-use">🧭 怎么用</span><span>' + esc(recogUseLine) + '</span></div>' : '') +
                          (w.collocation ? '<div class="det-line"><span class="det-tag tag-col">🔗 搭配</span><span><strong>' + esc(w.collocation) + '</strong>' + (w.collocationTrans ? '（' + esc(w.collocationTrans) + '）' : '') + '</span></div>' : '') +
                          (w.example_en ? '<div class="det-line"><span class="det-tag tag-ex">📝 例句</span><div><div>' + highlightExampleTarget(w.example_en, w.word) + '</div><div style="color:var(--muted);font-size:13px;">' + esc(w.example_zh) + '</div></div></div>' : '') +
                        '</div>'
                      : '') +
                  '</div>' +
                  '<div class="btn-row" style="justify-content:center;margin-top:10px;">' +
                    '<button type="button" class="btn btn-success" id="btnBedtimeRemember">✅ 记住了（下一词）</button>' +
                    '<button type="button" class="btn btn-primary" id="btnBedtimeFuzzy">❓ 模糊（明天重测）</button>' +
                  '</div>' +
                '</div>') +
          '</article>';

        preloadEnglishAudio(w.speechText);
        const nextWord = remIds[1] ? wordById.get(remIds[1]) : null;
        if (nextWord && nextWord.speechText) preloadEnglishAudio(nextWord.speechText);

        const autoBtn = document.getElementById('btnBedtimeAutoSpeak');
        if (autoBtn) autoBtn.addEventListener('click', toggleAutoSpeakVocab);
        document.getElementById('btnBedtimeBackDueTop').addEventListener('click', () => setVocabSubMode('due'));

        if (!bedtimeRevealed && autoSpeak && autoSpeakVocab && lastAutoSpokenBedtimeId !== w.id) {
          lastAutoSpokenBedtimeId = w.id;
          playEnglishAudio(w.speechText, { repeat: 1, btn: document.getElementById('btnBedtimeSpeak'), isAuto: true });
        }

        const flipCard = () => {
          bedtimeRevealed = true;
          renderBedtimeFlashcardPane(false);
        };
        const advanceCard = (isFuzzy) => {
          tr.queue = (tr.queue || []).filter(id => id !== w.id);
          if (!tr.clearedIds.includes(w.id)) tr.clearedIds.push(w.id);
          if (isFuzzy) {
            if (!tr.hardIds.includes(w.id)) tr.hardIds.push(w.id);
            recordWordSrsOutcome(w, false);
            showToast('📌 已标模糊「' + w.word + '」，明天优先进入 ⏰ 复习');
          } else {
            tr.hardIds = (tr.hardIds || []).filter(id => id !== w.id);
          }
          tr.updatedAt = Date.now();
          bedtimeRevealed = false;
          lastAutoSpokenBedtimeId = null;
          markDirtyAndSync();
          renderDueSubBadge();
          renderTodayReviewUi(true);
        };

        if (!bedtimeRevealed) {
          const stageEl = document.getElementById('bedtimeCardStage');
          if (stageEl) {
            stageEl.addEventListener('click', e => {
              if (e.target.closest('button')) return;
              flipCard();
            });
          }
          const revBtn = document.getElementById('btnBedtimeReveal');
          if (revBtn) revBtn.addEventListener('click', flipCard);
          const fastBtn = document.getElementById('btnBedtimeFastPass');
          if (fastBtn) fastBtn.addEventListener('click', () => advanceCard(false));
        } else {
          const remBtn = document.getElementById('btnBedtimeRemember');
          if (remBtn) remBtn.addEventListener('click', () => advanceCard(false));
          const fuzBtn = document.getElementById('btnBedtimeFuzzy');
          if (fuzBtn) fuzBtn.addEventListener('click', () => advanceCard(true));
        }
      }

      function renderTodayReviewUi() {
        const bar = document.getElementById('vocabTodayBar');
        const over = document.getElementById('vocabTodayOverviewPane');
        const done = document.getElementById('vocabTodayDonePane');
        if (bar) bar.classList.add('hidden');
        if (over) over.classList.add('hidden');
        if (done) done.classList.add('hidden');
      }

      function getDueSession() {
        return normalizeDueReview(appState);
      }

      function isDueReviewActive() {
        return vocabSubMode === 'due' && getDueSession().stage === 'quiz';
      }

      function renderDueSubBadge() {
        const badge = document.getElementById('dueReviewSubBadge');
        if (!badge) return;
        const plan = getDailyPlanStats();
        badge.textContent = plan.dueCount + '词';
        badge.classList.toggle('is-due', plan.dueCount > 0 && plan.remainingToGoal > 0);
      }

      function getAdvanceReviewCandidates(now = Date.now()) {
        ensureTodayCounters();
        const td = new Date(now);
        td.setHours(0, 0, 0, 0);
        const todayStart = td.getTime();
        const todayEndMs = todayStart + DAY_MS;
        const todayNewSet = new Set(appState.todayNewIds || []);
        const todayRevSet = new Set(appState.todayReviewIds || []);
        const list = [];
        for (const w of VOCAB_DATA) {
          const st = getWordStatus(w);
          if (st === 'new') continue;
          if (todayNewSet.has(w.id) || todayRevSet.has(w.id)) continue;
          const dueAt = getWordDueAt(w, now);
          if (dueAt >= todayEndMs) {
            list.push({ w, st, dueAt, dayBucket: Math.floor((dueAt - todayStart) / DAY_MS) });
          }
        }
        list.sort((a, b) => {
          if (a.dayBucket !== b.dayBucket) return a.dayBucket - b.dayBucket;
          const pa = a.st === 'starred' ? 0 : (a.st === 'forgotten' ? 1 : 2);
          const pb = b.st === 'starred' ? 0 : (b.st === 'forgotten' ? 1 : 2);
          if (pa !== pb) return pa - pb;
          return a.dueAt - b.dueAt;
        });
        return list.map(x => x.w);
      }

      function pullAdvanceReviewWords(count = 30) {
        const now = Date.now();
        const picked = getAdvanceReviewCandidates(now).slice(0, count);
        if (!picked.length) {
          showToast('🎉 暂无可提前复习的未来到期词');
          return 0;
        }
        if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
        for (const w of picked) {
          const stat = getWordStat(w);
          stat.nextReviewAt = now - 1000;
          saveWordStat(w, stat);
          appState.statusMeta[w.id] = now;
        }
        const ds = getDueSession();
        ds.reviewScope = 'due';
        ds.stage = 'quiz';
        ds.queue = [...new Set([...picked.map(w => w.id), ...getDailyPlanStats().dueWords.map(w => w.id)])];
        ds.passedIds = [];
        ds.missedIds = [];
        ds.totalTarget = ds.queue.length;
        ds.qTypes = {};
        ds.updatedAt = now;
        currentCard = null;
        cardSubmitted = false;
        markDirtyAndSync();
        updateKPIs();
        setVocabSubMode('due');
        renderDueReviewUi(true);
        showToast('⏩ 已提前拉取 ' + picked.length + ' 个未来到期词，开始复习！');
        return picked.length;
      }

      let vocabForecastExpanded = false;

      function renderDailyPlanBar() {
        const bar = document.getElementById('dailyPlanBar');
        if (!bar) return;
        const plan = getDailyPlanStats();
        const totalTask = plan.reviewCount + plan.dueCount;
        const pct = totalTask > 0 ? Math.min(100, Math.round((plan.reviewCount / totalTask) * 100)) : 100;
        const inDueQuiz = vocabSubMode === 'due' && appState.dueReview && appState.dueReview.stage === 'quiz';
        const advCnt = (!inDueQuiz && plan.dueCount === 0) ? getAdvanceReviewCandidates().length : 0;
        bar.innerHTML =
          '<div class="dp-stats">' +
            '<span class="dp-pill is-new">📋 今日任务 ' + totalTask + ' 词</span>' +
            '<span class="dp-pill is-rev">✅ 已完成 ' + plan.reviewCount + ' 词</span>' +
          '</div>' +
          '<div class="dp-actions">' +
            '<div class="dp-progress-mini">' +
              '<div class="dp-progress-track"><div class="dp-progress-fill" style="width:' + pct + '%;"></div></div>' +
              '<span>' + (plan.dueCount === 0 && totalTask > 0 ? '已清零' : (pct + '%')) + '</span>' +
            '</div>' +
            (!inDueQuiz && plan.dueCount > 0
              ? '<button type="button" class="btn btn-primary btn-sm" id="btnDpGoDue">⏰ 继续复习</button>'
              : (advCnt > 0
                ? '<button type="button" class="btn btn-primary btn-sm" id="btnDpAdvanceDue">⏩ 提前复习（+' + Math.min(30, advCnt) + '词）</button>'
                : '')) +
          '</div>';
        const goBtn = document.getElementById('btnDpGoDue');
        if (goBtn) {
          goBtn.addEventListener('click', () => {
            setVocabSubMode('due');
            resumeOrStartDueReview();
          });
        }
        const advBtn = document.getElementById('btnDpAdvanceDue');
        if (advBtn) {
          advBtn.addEventListener('click', () => pullAdvanceReviewWords(30));
        }
        renderVocabForecastStrip();
      }

      function getWeakReviewWords() {
        const list = VOCAB_DATA.filter(w => {
          const s = getWordStatus(w);
          return s === 'starred' || s === 'forgotten';
        });
        list.sort((a, b) => {
          const sa = getWordStatus(a) === 'starred' ? 0 : 1;
          const sb = getWordStatus(b) === 'starred' ? 0 : 1;
          if (sa !== sb) return sa - sb;
          return getWordDueAt(a) - getWordDueAt(b);
        });
        return list;
      }

      function startDueReviewBatch(maxBatch) {
        const dueSession = getDueSession();
        const plan = getDailyPlanStats();
        const isWeakScope = dueSession.reviewScope === 'weak';
        const poolWords = isWeakScope ? getWeakReviewWords() : plan.dueWords;
        if (!poolWords.length) {
          dueSession.stage = 'done';
          dueSession.queue = [];
          dueSession.updatedAt = Date.now();
          markDirtyAndSync();
          renderDueReviewUi();
          showToast(isWeakScope ? '🎉 当前没有需要攻克的遗忘或重灾区词！' : '🎉 今日到期待测已全部清零！');
          return;
        }
        const picked = maxBatch ? poolWords.slice(0, maxBatch).map(w => w.id) : poolWords.map(w => w.id);
        dueSession.stage = 'quiz';
        dueSession.queue = picked;
        dueSession.passedIds = [];
        dueSession.missedIds = [];
        dueSession.totalTarget = picked.length;
        dueSession.qTypes = {};
        dueSession.updatedAt = Date.now();
        cardStep = 0;
        currentCard = null;
        cardSubmitted = false;
        markDirtyAndSync();
        renderDueReviewUi(true);
      }

      function syncDueQueueWithDueWords(ds) {
        if (!ds || ds.reviewScope === 'weak' || cardSubmitted || !Array.isArray(ds.queue)) return false;
        const dueWords = getDailyPlanStats().dueWords;
        const dueIdSet = new Set(dueWords.map(w => w.id));
        const kept = [];
        const seen = new Set();
        for (const id of ds.queue) {
          if (dueIdSet.has(id) && !seen.has(id)) {
            kept.push(id);
            seen.add(id);
          }
        }
        for (const w of dueWords) {
          if (!seen.has(w.id)) {
            kept.push(w.id);
            seen.add(w.id);
          }
        }
        const changed = kept.length !== ds.queue.length || kept.some((id, idx) => id !== ds.queue[idx]);
        if (changed) {
          ds.queue = kept;
          ds.totalTarget = (ds.passedIds || []).length + kept.length;
          if (kept.length === 0) ds.stage = 'done';
          ds.updatedAt = Date.now();
        }
        return changed;
      }

      function resumeOrStartDueReview() {
        const ds = getDueSession();
        if (ds.queue && ds.queue.length > 0) {
          syncDueQueueWithDueWords(ds);
          if (ds.queue.length === 0) {
            startDueReviewBatch();
            return;
          }
          ds.stage = 'quiz';
          ds.updatedAt = Date.now();
          if (!currentCard || !ds.queue.includes(currentCard.id)) {
            currentCard = null;
            cardSubmitted = false;
          }
          markDirtyAndSync();
          renderDueReviewUi(true);
        } else {
          startDueReviewBatch();
        }
      }

      function recordDueReviewOutcome(wordId, isCorrect, opts = {}) {
        const dueSession = getDueSession();
        const w = wordById.get(wordId);
        if (!w) return { finished: false, outcome: null };
        dueSession.queue = (dueSession.queue || []).filter(id => id !== wordId);
        const outcome = applyMasteryOutcome(w, {
          isCorrect: Boolean(isCorrect),
          isSpelling: Boolean(opts.isSpelling),
          usedHint: Boolean(opts.usedHint),
          softMiss: false,
          minorSlip: Boolean(opts.minorSlip)
        });
        if (isCorrect) {
          if (!dueSession.passedIds.includes(wordId)) dueSession.passedIds.push(wordId);
          if (opts.clearMissed) {
            dueSession.missedIds = (dueSession.missedIds || []).filter(id => id !== wordId);
          }
        } else {
          if (opts.rollbackPass) {
            dueSession.passedIds = (dueSession.passedIds || []).filter(id => id !== wordId);
            if (Array.isArray(appState.todayReviewIds)) {
              appState.todayReviewIds = appState.todayReviewIds.filter(id => id !== wordId);
            }
          }
          if (!dueSession.missedIds.includes(wordId)) dueSession.missedIds.push(wordId);
          const insertAt = pickWideRandomOffset(dueSession.queue.length, 0.25, 0.9, 4);
          dueSession.queue.splice(insertAt, 0, wordId);
        }
        if (dueSession.queue.length === 0 && dueSession.reviewScope !== 'weak') {
          const moreDue = getDailyPlanStats().dueWords;
          if (moreDue.length > 0) {
            dueSession.queue = moreDue.map(x => x.id);
            dueSession.totalTarget = (dueSession.passedIds || []).length + dueSession.queue.length;
          }
        }
        const finished = dueSession.queue.length === 0;
        if (dueSession.stage === 'done' && !finished) dueSession.stage = 'quiz';
        dueSession.updatedAt = Date.now();
        markDirtyAndSync();
        updateKPIs();
        renderDailyPlanBar();
        renderDueSubBadge();
        renderDueHeaderBar();
        return { finished, outcome };
      }

      function renderDueHeaderBar() {
        const dueSession = getDueSession();
        const bar = document.getElementById('vocabDueBar');
        if (!bar) return;
        const plan = getDailyPlanStats();
        const doneCnt = (dueSession.passedIds || []).length;
        const total = dueSession.totalTarget || (doneCnt + (dueSession.queue || []).length);
        const pct = total ? Math.round((doneCnt / total) * 100) : 0;
        const scopeTag = dueSession.reviewScope === 'weak' ? '🔴 遗忘与重灾区专攻' : '⏰ 到期遗忘曲线复习（1→3→7→15→30天）';
        const filterPanel = document.getElementById('vocabFilterPanel');
        const filterOpen = filterPanel && !filterPanel.classList.contains('hidden');
        bar.innerHTML =
          '<div class="gs-bar-top">' +
            '<div class="gs-title">' +
              '<span>' + scopeTag + '</span>' +
              '<span class="date-badge">已过 ' + doneCnt + '/' + total + ' 词 · 今日已复 ' + plan.reviewCount + ' 词</span>' +
            '</div>' +
            '<div class="gs-steps">' +
              '<button type="button" class="btn btn-sm" id="btnDueToggleSettings">' + (filterOpen ? '⚙️ 收起题型' : '⚙️ 题型与音色') + '</button>' +
              '<button type="button" class="btn btn-sm" id="btnDueBackOverview">📋 复习总览</button>' +
            '</div>' +
          '</div>' +
          '<div class="gs-progress-wrap">' +
            '<div class="gs-progress-track"><div class="gs-progress-fill' + (pct >= 100 ? ' is-done' : '') + '" style="width:' + pct + '%;"></div></div>' +
            '<span class="gs-progress-text">进度 ' + doneCnt + ' / ' + total + '（' + pct + '%）</span>' +
          '</div>';
        const setBtn = document.getElementById('btnDueToggleSettings');
        if (setBtn) {
          setBtn.addEventListener('click', () => {
            const fp = document.getElementById('vocabFilterPanel');
            const fw = document.getElementById('vocabFilterWrap');
            const fb = document.getElementById('vocabFilterBar');
            if (fw) fw.classList.remove('hidden');
            if (fb) fb.classList.add('hidden');
            if (fp) {
              fp.classList.toggle('hidden');
              setBtn.textContent = fp.classList.contains('hidden') ? '⚙️ 题型与音色' : '⚙️ 收起题型';
            }
          });
        }
        const backBtn = document.getElementById('btnDueBackOverview');
        if (backBtn) {
          backBtn.addEventListener('click', () => {
            const ds = getDueSession();
            ds.stage = 'overview';
            ds.updatedAt = Date.now();
            markDirtyAndSync();
            renderDueReviewUi();
          });
        }
      }

      function computeDueForecast7d() {
        ensureTodayCounters();
        const now = Date.now();
        const td = new Date(now);
        td.setHours(0, 0, 0, 0);
        const todayStart = td.getTime();
        const todayNewSet = new Set(appState.todayNewIds || []);
        const todayRevSet = new Set(appState.todayReviewIds || []);
        const days = Array.from({ length: 7 }, (_, i) => {
          const dt = new Date(todayStart + i * DAY_MS);
          const md = (dt.getMonth() + 1) + '/' + dt.getDate();
          const label = i === 0 ? '今天' : (i === 1 ? '明天' : (i === 2 ? '后天' : md));
          return { i, md, label, total: 0, mastered: 0, forgotten: 0, starred: 0, dueNow: 0 };
        });
        let laterCount = 0;
        for (const w of VOCAB_DATA) {
          const st = getWordStatus(w);
          if (st === 'new') continue;
          const dueAt = getWordDueAt(w, now);
          const alreadyDoneToday = todayNewSet.has(w.id) || todayRevSet.has(w.id);
          let idx;
          if (!alreadyDoneToday && dueAt < todayStart + DAY_MS) {
            idx = 0;
            if (dueAt <= now) days[0].dueNow++;
          } else {
            const offset = Math.floor((dueAt - todayStart) / DAY_MS);
            if (offset >= 1 && offset <= 6) {
              idx = offset;
            } else if (offset > 6) {
              laterCount++;
              continue;
            } else {
              idx = 1;
            }
          }
          days[idx].total++;
          if (st === 'starred') days[idx].starred++;
          else if (st === 'forgotten') days[idx].forgotten++;
          else days[idx].mastered++;
        }
        const recDay = days.find(b => b.total <= 80 && b.starred === 0) || null;
        return { days, laterCount, recDay };
      }

      function buildDueForecast7dHtml() {
        const { days, laterCount, recDay } = computeDueForecast7d();
        let tipHtml;
        if (recDay && recDay.i === 0) {
          tipHtml = '<span style="color:#059669;font-weight:800;">🟢 今日压力较轻，可放心开新词</span>';
        } else if (recDay) {
          tipHtml = '<span style="color:#2563eb;font-weight:800;">💡 建议 ' + recDay.md + ' 起重启新词（降至 ' + recDay.total + ' 词）</span>';
        } else {
          tipHtml = '<span style="color:#dc2626;font-weight:800;">⚠️ 近 7 天到期较密，建议先清积压</span>';
        }
        const cellsHtml = days.map(b => {
          const cls = b.total >= 120 || b.starred >= 10 ? 'is-heavy' : (b.total >= 60 ? 'is-mid' : 'is-light');
          const sub = b.starred > 0
            ? ('☆' + b.starred + ' · 🔴' + b.forgotten)
            : (b.forgotten > 0 ? ('🔴' + b.forgotten + ' · 🟢' + b.mastered) : ('🟢' + b.mastered));
          const title = b.md + '：共 ' + b.total + ' 词（已掌握 ' + b.mastered + ' / 遗忘 ' + b.forgotten + ' / 重灾 ' + b.starred + '）';
          return '<div class="due-fday ' + cls + '" title="' + esc(title) + '">' +
            '<div class="due-fday-lbl">' + esc(b.label) + '</div>' +
            '<div class="due-fday-cnt">' + b.total + '词</div>' +
            '<div class="due-fday-sub">' + esc(sub) + '</div>' +
          '</div>';
        }).join('');
        return '<div class="due-forecast-box">' +
          '<div class="due-forecast-head">' +
            '<span style="font-weight:800;color:var(--ink);">📅 未来 7 天到期排期' + (laterCount > 0 ? (' <span style="font-weight:600;color:var(--muted);">（7天后 ' + laterCount + ' 词）</span>') : '') + '</span>' +
            tipHtml +
          '</div>' +
          '<div class="due-forecast-grid">' + cellsHtml + '</div>' +
        '</div>';
      }

      function renderVocabForecastStrip() {
        const el = document.getElementById('vocabForecastStrip');
        if (!el) return;
        const { days, recDay } = computeDueForecast7d();
        const pillsHtml = days.map(b => {
          const cls = b.total >= 120 || b.starred >= 10 ? 'is-heavy' : (b.total >= 60 ? 'is-mid' : 'is-light');
          const title = b.md + '：共 ' + b.total + ' 词（重灾 ' + b.starred + ' / 遗忘 ' + b.forgotten + ' / 已掌握 ' + b.mastered + '）';
          return '<span class="fs-pill ' + cls + '" title="' + esc(title) + '">' + esc(b.label) + ' ' + b.total + '</span>';
        }).join('');
        let shortTip;
        if (recDay && recDay.i === 0) {
          shortTip = '<span class="fs-tip" style="color:#059669;">🟢 可开新词</span>';
        } else if (recDay) {
          shortTip = '<span class="fs-tip" style="color:#2563eb;">💡 建议 ' + esc(recDay.md) + ' 开新词</span>';
        } else {
          shortTip = '<span class="fs-tip" style="color:#dc2626;">⚠️ 建议先清积压</span>';
        }
        el.innerHTML =
          '<div class="forecast-strip-bar">' +
            '<div class="fs-pills"><span class="fs-label">📅 排期</span>' + pillsHtml + '</div>' +
            '<div class="fs-right">' +
              shortTip +
              '<button type="button" class="fs-toggle" id="btnToggleForecastStrip">' + (vocabForecastExpanded ? '收起 ▴' : '详情 ▾') + '</button>' +
            '</div>' +
          '</div>' +
          (vocabForecastExpanded ? '<div class="forecast-strip-detail">' + buildDueForecast7dHtml() + '</div>' : '');
        const btn = document.getElementById('btnToggleForecastStrip');
        if (btn) {
          btn.addEventListener('click', () => {
            vocabForecastExpanded = !vocabForecastExpanded;
            renderVocabForecastStrip();
          });
        }
      }

      function renderDueOverviewPane() {
        const pane = document.getElementById('vocabDueOverviewPane');
        if (!pane) return;
        const ds = getDueSession();
        const plan = getDailyPlanStats();
        const weakWords = getWeakReviewWords();
        const isWeakScope = ds.reviewScope === 'weak';
        const activePool = isWeakScope ? weakWords : plan.dueWords;
        const hasPausedBatch = Array.isArray(ds.queue) && ds.queue.length > 0;
        const previewWords = activePool.slice(0, 24);
        const nextCap = isWeakScope ? Math.min(40, activePool.length) : Math.min(plan.dueCount, plan.remainingToGoal > 0 ? Math.max(10, plan.remainingToGoal) : 30);
        pane.innerHTML =
          '<div class="train-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
              '<div>' +
                '<div style="font-size:17px;font-weight:900;color:var(--ink);">' + (isWeakScope ? ('🔴 遗忘与重灾区专攻（待攻克 ' + weakWords.length + ' 词）') : ('⏰ 到期复习池（当前待测 ' + plan.dueCount + ' 词）')) + '</div>' +
                '<div style="font-size:12.5px;color:var(--muted);margin-top:2px;">融合规则：<strong>1→3→7→15→30天遗忘曲线</strong> + <strong>错词降级回炉</strong> + <strong>可选时态/复数变形</strong></div>' +
              '</div>' +
              '<div class="btn-row">' +
                (hasPausedBatch
                  ? '<button type="button" class="btn btn-primary btn-sm" id="btnResumeDueBatch">▶️ 继续当前复习（剩余 ' + ds.queue.length + ' 词）→</button>' +
                    '<button type="button" class="btn btn-sm" id="btnStartDueBatch">🔀 重新开始</button>'
                  : (activePool.length > 0
                    ? '<button type="button" class="btn btn-primary btn-sm" id="btnStartDueBatch">🚀 开始今日复习（' + nextCap + ' 词）→</button>'
                    : '')) +
                '<button type="button" class="btn btn-sm" id="btnDueGoGroup">🎯 去学 20 词新词</button>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">' +
              '<button type="button" class="chip-btn' + (!isWeakScope ? ' active violet' : '') + '" data-due-scope="due">⏰ 到期遗忘曲线 (' + plan.dueCount + ')</button>' +
              '<button type="button" class="chip-btn' + (isWeakScope ? ' active violet' : '') + '" data-due-scope="weak">🔴 遗忘与重灾区专攻 (' + weakWords.length + ')</button>' +
              '<button type="button" class="tr-toggle-btn' + (ds.inflectEnabled ? ' on' : '') + '" id="btnDueToggleInflect">' + (ds.inflectEnabled ? '⏱ 时态/复数变形：开' : '⏱ 时态/复数变形：关') + '</button>' +
              '<button type="button" class="tr-toggle-btn' + (ds.firstLetterHint ? ' on' : '') + '" id="btnDueToggleFirstHint">' + (ds.firstLetterHint ? '💡 首字母防撞词：开' : '💡 首字母防撞词：关') + '</button>' +
              '<button type="button" class="tr-toggle-btn' + (ds.autoNextOnRight ? ' on' : '') + '" id="btnDueToggleAutoNext">' + (ds.autoNextOnRight ? '⏩ 答对自动切题：开' : '⏩ 答对自动切题：关') + '</button>' +
            '</div>' +
            buildDueForecast7dHtml() +
            (activePool.length > 0
              ? '<div class="gs-word-chips" style="justify-content:flex-start;">' +
                  previewWords.map(w => {
                    const st = getWordStatus(w);
                    const lv = getWordStat(w).srsLevel || 0;
                    const tag = st === 'starred' ? '☆' : (st === 'forgotten' ? '🔴' : ('Lv' + lv));
                    return '<span class="gs-wchip" data-speak="' + esc(w.speechText) + '" title="' + esc(w.meaning) + '" style="cursor:pointer;">🔊 ' + esc(w.word) + ' <span style="opacity:0.75;font-size:11px;">' + tag + '</span></span>';
                  }).join('') +
                  (activePool.length > previewWords.length ? '<span class="gs-wchip">… 还有 ' + (activePool.length - previewWords.length) + ' 词</span>' : '') +
                '</div>'
              : '<div class="round-complete-box" style="background:var(--surface);border-color:var(--border);">' +
                  '<div style="font-size:15px;font-weight:800;color:var(--emerald);">' + (isWeakScope ? '🎉 当前没有遗忘或重灾区单词！' : '🎉 当前没有到期的旧词！') + '</div>' +
                  '<div style="font-size:13px;color:var(--muted);">已学词均在 1→3→7→15→30 天记忆保护期内，现在可以放心去学新词。</div>' +
                '</div>') +
          '</div>';
        pane.querySelectorAll('[data-due-scope]').forEach(btn => {
          btn.addEventListener('click', () => {
            const nextScope = btn.getAttribute('data-due-scope') === 'weak' ? 'weak' : 'due';
            const cur = getDueSession();
            if (cur.reviewScope !== nextScope) {
              cur.reviewScope = nextScope;
              cur.queue = [];
              cur.passedIds = [];
              cur.missedIds = [];
              cur.totalTarget = 0;
              cur.stage = 'overview';
              cur.updatedAt = Date.now();
              markDirtyAndSync();
              renderDueReviewUi();
            }
          });
        });
        const infBtn = document.getElementById('btnDueToggleInflect');
        if (infBtn) {
          infBtn.addEventListener('click', () => {
            const cur = getDueSession();
            cur.inflectEnabled = !cur.inflectEnabled;
            cur.updatedAt = Date.now();
            markDirtyAndSync();
            renderDueOverviewPane();
            showToast(cur.inflectEnabled ? '⏱ 已开启：动词时态 & 可数名词复数穿插考核' : '已切换为：仅考核原形单词');
          });
        }
        const fhBtn = document.getElementById('btnDueToggleFirstHint');
        if (fhBtn) {
          fhBtn.addEventListener('click', () => {
            const cur = getDueSession();
            cur.firstLetterHint = !cur.firstLetterHint;
            cur.updatedAt = Date.now();
            markDirtyAndSync();
            renderDueOverviewPane();
            showToast(cur.firstLetterHint ? '💡 已开启：看中写英默认显示首字母防撞词' : '已关闭：看中写英隐藏首字母提示');
          });
        }
        const anBtn = document.getElementById('btnDueToggleAutoNext');
        if (anBtn) {
          anBtn.addEventListener('click', () => {
            const cur = getDueSession();
            cur.autoNextOnRight = !cur.autoNextOnRight;
            cur.updatedAt = Date.now();
            markDirtyAndSync();
            renderDueOverviewPane();
            showToast(cur.autoNextOnRight ? '⏩ 已开启：答对自动切下一题' : '已关闭：答对后停留查看详解，按回车切题');
          });
        }
        const resBtn = document.getElementById('btnResumeDueBatch');
        if (resBtn) resBtn.addEventListener('click', resumeOrStartDueReview);
        const stBtn = document.getElementById('btnStartDueBatch');
        if (stBtn) stBtn.addEventListener('click', () => startDueReviewBatch());
        const grpBtn = document.getElementById('btnDueGoGroup');
        if (grpBtn) grpBtn.addEventListener('click', () => setVocabSubMode('group'));
      }

      function renderDueDonePane() {
        const pane = document.getElementById('vocabDueDonePane');
        if (!pane) return;
        const plan = getDailyPlanStats();
        const weakCount = getWeakReviewWords().length;
        const advCnt = plan.dueCount === 0 ? getAdvanceReviewCandidates().length : 0;
        pane.innerHTML =
          '<div class="train-card" style="text-align:center;padding:24px 16px;">' +
            '<div style="font-size:20px;font-weight:900;color:var(--emerald);margin-bottom:6px;">🏆 今日到期复习已完成！</div>' +
            '<div style="font-size:13.5px;color:var(--ink-2);margin-bottom:14px;">' +
              '今日累计复习 <strong>' + plan.reviewCount + '</strong> / ' + plan.reviewGoal + ' 词 · 新学 <strong>' + plan.newCount + '</strong> / ' + plan.newGoal + ' 词 · 剩余到期 <strong>' + plan.dueCount + '</strong> 词' +
            '</div>' +
            '<div class="btn-row" style="justify-content:center;">' +
              (plan.dueCount > 0
                ? '<button type="button" class="btn btn-primary" id="btnDueContinueNext">⏰ 继续复习剩余到期词（' + plan.dueCount + ' 词）</button>'
                : (advCnt > 0
                  ? '<button type="button" class="btn btn-primary" id="btnDueDoneAdvance">⏩ 提前复习未来到期词（+' + Math.min(30, advCnt) + '词）</button>'
                  : '')) +
              (weakCount > 0 ? '<button type="button" class="btn btn-sm" id="btnDueDoneWeak">🔴 攻克遗忘与重灾区（' + weakCount + ' 词）</button>' : '') +
              '<button type="button" class="btn btn-emerald" id="btnDueDoneGoNew">🎯 去学 20 词新词</button>' +
            '</div>' +
          '</div>';
        const contBtn = document.getElementById('btnDueContinueNext');
        if (contBtn) contBtn.addEventListener('click', () => startDueReviewBatch());
        const advBtn = document.getElementById('btnDueDoneAdvance');
        if (advBtn) advBtn.addEventListener('click', () => pullAdvanceReviewWords(30));
        const weakBtn = document.getElementById('btnDueDoneWeak');
        if (weakBtn) weakBtn.addEventListener('click', () => {
          const ds = getDueSession();
          ds.reviewScope = 'weak';
          ds.queue = [];
          ds.passedIds = [];
          ds.missedIds = [];
          ds.totalTarget = 0;
          startDueReviewBatch();
        });
        const goNewBtn = document.getElementById('btnDueDoneGoNew');
        if (goNewBtn) goNewBtn.addEventListener('click', () => setVocabSubMode('group'));
      }

      function renderDueReviewUi(autoSpeak = false) {
        const dueSession = getDueSession();
        const bar = document.getElementById('vocabDueBar');
        const over = document.getElementById('vocabDueOverviewPane');
        const done = document.getElementById('vocabDueDonePane');
        const drillPane = document.getElementById('vocabDrillPane');
        const filterWrap = document.getElementById('vocabFilterWrap');

        if (vocabSubMode !== 'due') {
          if (bar) bar.classList.add('hidden');
          if (over) over.classList.add('hidden');
          if (done) done.classList.add('hidden');
          renderDueSubBadge();
          renderDailyPlanBar();
          return;
        }
        if (dueSession.reviewScope !== 'weak' && dueSession.stage === 'quiz' && !cardSubmitted && Array.isArray(dueSession.queue) && dueSession.queue.length > 0) {
          if (syncDueQueueWithDueWords(dueSession)) {
            markDirtyAndSync();
          }
        }
        if (dueSession.stage === 'quiz' && (dueSession.queue.length > 0 || cardSubmitted)) {
          if (bar) bar.classList.add('hidden');
          if (over) over.classList.add('hidden');
          if (done) done.classList.add('hidden');
          if (filterWrap) filterWrap.classList.add('hidden');
          if (drillPane) drillPane.classList.remove('hidden');
          renderDueHeaderBar();
          if (!currentCard || (!cardSubmitted && dueSession.queue.length > 0 && currentCard.id !== dueSession.queue[0])) {
            pickNextVocabCard(autoSpeak);
          }
        } else if (dueSession.stage === 'done' && !cardSubmitted && (dueSession.reviewScope === 'weak' || getDailyPlanStats().dueCount === 0)) {
          if (bar) bar.classList.add('hidden');
          if (over) over.classList.add('hidden');
          if (done) done.classList.remove('hidden');
          if (drillPane) drillPane.classList.add('hidden');
          renderDueDonePane();
        } else {
          const isWeakScope = dueSession.reviewScope === 'weak';
          const poolWords = isWeakScope ? getWeakReviewWords() : getDailyPlanStats().dueWords;
          if (poolWords.length > 0) {
            dueSession.stage = 'quiz';
            dueSession.queue = poolWords.map(w => w.id);
            dueSession.totalTarget = dueSession.queue.length;
            dueSession.passedIds = [];
            dueSession.missedIds = [];
            dueSession.qTypes = {};
            dueSession.updatedAt = Date.now();
            saveState();
            if (bar) bar.classList.add('hidden');
            if (over) over.classList.add('hidden');
            if (done) done.classList.add('hidden');
            if (filterWrap) filterWrap.classList.add('hidden');
            if (drillPane) drillPane.classList.remove('hidden');
            renderDueHeaderBar();
            if (!currentCard || (!cardSubmitted && currentCard.id !== dueSession.queue[0])) {
              pickNextVocabCard(autoSpeak);
            }
          } else {
            dueSession.stage = 'done';
            if (bar) bar.classList.add('hidden');
            if (over) over.classList.add('hidden');
            if (done) done.classList.remove('hidden');
            if (drillPane) drillPane.classList.add('hidden');
            renderDueDonePane();
          }
        }
        renderDueSubBadge();
        renderDailyPlanBar();
      }

      function setVocabSubMode(mode) {
        vocabSubMode = mode === 'group' ? 'group' : 'due';
        clearTimeout(todayAutoNextTimer);
        stopEnglishAudio();
        document.querySelectorAll('#vocabSubBar [data-vsub]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-vsub') === vocabSubMode);
        });
        renderDailyPlanBar();
        renderDueSubBadge();
        renderCheckpointSubBadge();
        renderTodayReviewSubBadge();
        if (vocabSubMode === 'due') {
          renderGroupSprintUi();
          renderCheckpointUi();
          renderTodayReviewUi();
          renderDueReviewUi();
        } else {
          renderDueReviewUi();
          renderCheckpointUi();
          renderTodayReviewUi();
          renderGroupSprintUi();
        }
      }

      document.getElementById('vocabSubBar').addEventListener('click', e => {
        const btn = e.target.closest('[data-vsub]');
        if (!btn) return;
        setVocabSubMode(btn.getAttribute('data-vsub'));
      });

      // Notebook Drawer (Mini-Chunks + Reading Custom Words & Quick Actions)
      function renderNotebookDrawer() {
        const listEl = document.getElementById('notebookList');
        const cntEl = document.getElementById('notebookCount');
        const ids = Array.isArray(appState.notebookIds) ? appState.notebookIds : [];
        const customWords = Array.isArray(appState.customNotebook) ? appState.customNotebook : [];
        if (cntEl) cntEl.textContent = ids.length + customWords.length;
        updateScopeCounts();
        if (!listEl) return;
        const words = ids.map(id => wordById.get(id)).filter(Boolean);
        if (!words.length && !customWords.length) {
          listEl.innerHTML = '<div style="padding:10px;color:var(--muted);font-size:13px;">生词本暂无词条；刷词或阅读点词遇到卡壳词时，点击「📌 加生词本」即可归集在此。</div>';
          return;
        }
        const customHtml = customWords.map(cw => {
          return '<div class="mini-row">' +
            '<div style="min-width:0;flex:1;">' +
              '<div><strong>' + esc(cw.word) + '</strong> <span style="color:var(--muted);font-size:12px;">' + esc(cw.ipa || '') + (cw.pos ? ' · ' + esc(cw.pos) : '') + '</span> <span class="date-badge" style="font-size:10.5px;">📖 阅读摘录</span></div>' +
              (cw.collocation ? '<div style="font-size:12.5px;color:var(--cobalt);font-weight:700;">🔗 ' + esc(cw.collocation) + '</div>' : '') +
              '<div style="font-size:12.5px;color:var(--ink-2);">' + formatMeaningHtml(esc(cw.meaning || '')) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:5px;align-items:center;flex-shrink:0;">' +
              '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(cw.word) + '" style="min-height:30px;padding:3px 8px;font-size:12px;">🔊</button>' +
              '<button type="button" class="btn btn-sm" data-nbcustomdel="' + esc(cw.word) + '" title="移出生词本">✕</button>' +
            '</div>' +
          '</div>';
        }).join('');
        const coreHtml = words.map(w => {
          const st = getWordStatus(w);
          const chunk = w.collocation
            ? (w.collocation + (w.collocationTrans ? '（' + w.collocationTrans + '）' : ''))
            : w.meaning;
          return '<div class="mini-row">' +
            '<div style="min-width:0;flex:1;">' +
              '<div><strong>' + esc(w.word) + '</strong> <span style="color:var(--muted);font-size:12px;">' + esc(w.ipa) + ' · ' + esc(w.pos) + ' · ' + STATUS_LABELS[st] + '</span></div>' +
              '<div style="font-size:12.5px;color:var(--cobalt);font-weight:700;">🔗 ' + esc(chunk) + '</div>' +
              '<div style="font-size:12.5px;color:var(--ink-2);">' + formatMeaningHtml(esc(w.meaning)) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:5px;align-items:center;flex-shrink:0;">' +
              '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(w.speechText) + '" style="min-height:30px;padding:3px 8px;font-size:12px;">🔊</button>' +
              '<button type="button" class="btn btn-sm" data-nbpick="' + w.id + '">练</button>' +
              '<button type="button" class="btn btn-sm" data-nbdel="' + w.id + '" title="移出生词本">✕</button>' +
            '</div>' +
          '</div>';
        }).join('');
        listEl.innerHTML = customHtml + coreHtml;
      }

      // ===== Standalone Speaking/Writing Phrase Flashcards (isolated from 969-word SRS deck) =====
      let swFlashData = null;
      let swFlashSkill = 'all';
      let swFlashQueue = [];
      let swFlashRevealed = false;
      let swFlashLoading = false;

      function getSwFlashMasteredSet() {
        if (!Array.isArray(appState.swFlashMastered)) appState.swFlashMastered = [];
        return new Set(appState.swFlashMastered);
      }

      function rebuildSwFlashQueue() {
        if (!Array.isArray(swFlashData)) return;
        const mSet = getSwFlashMasteredSet();
        swFlashQueue = swFlashData
          .filter(c => (swFlashSkill === 'all' || c.skill === swFlashSkill) && !mSet.has(c.id))
          .map(c => c.id);
        swFlashRevealed = false;
      }

      function refreshSwFlashUi() {
        const progEl = document.getElementById('swFlashProgressText');
        const mount = document.getElementById('swFlashCardMount');
        if (!Array.isArray(swFlashData)) {
          if (progEl) progEl.textContent = (getSwFlashMasteredSet().size) + '/68';
          return;
        }
        const scoped = swFlashData.filter(c => swFlashSkill === 'all' || c.skill === swFlashSkill);
        const mSet = getSwFlashMasteredSet();
        const doneCnt = scoped.filter(c => mSet.has(c.id)).length;
        if (progEl) progEl.textContent = mSet.size + '/' + swFlashData.length;
        if (!mount) return;
        const validSet = new Set(scoped.map(c => c.id));
        swFlashQueue = swFlashQueue.filter(id => validSet.has(id) && !mSet.has(id));
        if (!swFlashQueue.length) {
          mount.innerHTML =
            '<div style="text-align:center;padding:10px 4px;">' +
              '<div style="font-weight:900;color:var(--emerald);font-size:15px;">🎉 当前分类 ' + doneCnt + '/' + scoped.length + ' 条词伙已全部熟记！</div>' +
              '<div style="font-size:12.5px;color:var(--muted);margin-top:4px;">可切换其他分类或点右上角「重置进度」再来一轮。</div>' +
            '</div>';
          return;
        }
        const card = swFlashData.find(c => c.id === swFlashQueue[0]);
        if (!card) return;
        mount.innerHTML =
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span class="date-badge">' + (card.skill === 'speaking' ? '🗣️ 口语' : '✍️ 写作') + ' · ' + esc(card.cat) + '</span>' +
            '<span style="margin-left:auto;font-size:12px;color:var(--muted);font-weight:700;">已熟 ' + doneCnt + '/' + scoped.length + ' · 余 ' + swFlashQueue.length + '</span>' +
          '</div>' +
          '<div class="swf-prompt">' + esc(card.zh) + '</div>' +
          (!swFlashRevealed
            ? '<button type="button" class="btn btn-primary btn-sm" id="btnSwfReveal">👀 看英文表达</button>'
            : '<div class="swf-answer">' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                  '<span class="swf-en">' + esc(card.en) + '</span>' +
                  '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(card.en) + '" style="min-height:26px;padding:2px 8px;font-size:12px;">🔊 朗读</button>' +
                '</div>' +
                (card.tip ? '<div class="swf-tip">💡 ' + esc(card.tip) + '</div>' : '') +
                (card.example ? '<div class="swf-ex">📝 ' + esc(card.example) + '</div>' : '') +
                '<div class="btn-row" style="margin-top:10px;">' +
                  '<button type="button" class="btn btn-success btn-sm" id="btnSwfKnow">✅ 熟了</button>' +
                  '<button type="button" class="btn btn-danger btn-sm" id="btnSwfMiss">🔄 还没熟（随机回炉）</button>' +
                '</div>' +
              '</div>');
        const revBtn = document.getElementById('btnSwfReveal');
        if (revBtn) {
          revBtn.addEventListener('click', () => {
            swFlashRevealed = true;
            refreshSwFlashUi();
            if (card.en && typeof playEnglishAudio === 'function') {
              playEnglishAudio(card.en.replace(/\.\.\./g, '').trim(), { repeat: 1 });
            }
          });
        }
        const knowBtn = document.getElementById('btnSwfKnow');
        if (knowBtn) {
          knowBtn.addEventListener('click', () => {
            if (!Array.isArray(appState.swFlashMastered)) appState.swFlashMastered = [];
            if (!appState.swFlashMastered.includes(card.id)) appState.swFlashMastered.push(card.id);
            swFlashQueue = swFlashQueue.filter(id => id !== card.id);
            swFlashRevealed = false;
            markDirtyAndSync();
            refreshSwFlashUi();
          });
        }
        const missBtn = document.getElementById('btnSwfMiss');
        if (missBtn) {
          missBtn.addEventListener('click', () => {
            swFlashQueue = swFlashQueue.filter(id => id !== card.id);
            const win = 4 + Math.floor(Math.random() * 6); // 4-9 items later
            const insertAt = Math.min(swFlashQueue.length, win);
            swFlashQueue.splice(insertAt, 0, card.id);
            swFlashRevealed = false;
            refreshSwFlashUi();
          });
        }
      }

      function ensureSwFlashLoaded() {
        if (Array.isArray(swFlashData)) { refreshSwFlashUi(); return; }
        if (swFlashLoading) return;
        swFlashLoading = true;
        fetch('./data/sw-flashcards.json')
          .then(r => r.json())
          .then(list => {
            swFlashData = Array.isArray(list) ? list : [];
            rebuildSwFlashQueue();
            refreshSwFlashUi();
          })
          .catch(() => {
            const mount = document.getElementById('swFlashCardMount');
            if (mount) mount.innerHTML = '<span style="color:var(--crimson);font-size:13px;">暂未加载到词伙数据，请联网刷新后重试。</span>';
          })
          .finally(() => { swFlashLoading = false; });
      }

      const swFlashDrawerEl = document.getElementById('swFlashDrawer');
      if (swFlashDrawerEl) {
        swFlashDrawerEl.addEventListener('toggle', e => {
          if (e.target.open) ensureSwFlashLoaded();
        });
      }
      document.querySelectorAll('[data-swf-skill]').forEach(btn => {
        btn.addEventListener('click', () => {
          swFlashSkill = btn.getAttribute('data-swf-skill') || 'all';
          document.querySelectorAll('[data-swf-skill]').forEach(b => b.classList.toggle('active', b === btn));
          rebuildSwFlashQueue();
          refreshSwFlashUi();
        });
      });
      const swResetBtn = document.getElementById('btnSwFlashReset');
      if (swResetBtn) {
        swResetBtn.addEventListener('click', () => {
          if (!confirm('重置口语/写作词伙闪卡的已熟记录吗？')) return;
          appState.swFlashMastered = [];
          appState.swFlashResetAt = Date.now();
          rebuildSwFlashQueue();
          markDirtyAndSync();
          refreshSwFlashUi();
          showToast('🔄 已重置词伙闪卡进度');
        });
      }

      const notebookDrawer = document.getElementById('notebookDrawer');
      if (notebookDrawer) {
        notebookDrawer.addEventListener('toggle', e => {
          if (e.target.open) renderNotebookDrawer();
        });
      }
      document.getElementById('notebookList').addEventListener('click', e => {
        const pickBtn = e.target.closest('[data-nbpick]');
        if (pickBtn) {
          const w = wordById.get(pickBtn.getAttribute('data-nbpick'));
          if (w) {
            const ds = getDueSession();
            ds.stage = 'quiz';
            ds.queue = [w.id, ...(ds.queue || []).filter(id => id !== w.id)];
            ds.totalTarget = Math.max(ds.totalTarget || 0, ds.queue.length);
            ds.updatedAt = Date.now();
            setVocabSubMode('due');
            currentCard = w;
            currentIsRetry = false;
            cardSubmitted = false;
            hintLevel = 0;
            document.getElementById('vocabForm').classList.remove('hidden');
            currentQType = 'en2zh';
            currentInflection = buildTodayInflection(w);
            renderVocabCard(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          return;
        }
        const customDelBtn = e.target.closest('[data-nbcustomdel]');
        if (customDelBtn) {
          toggleCustomNotebookWord({ word: customDelBtn.getAttribute('data-nbcustomdel') });
          showToast('已从生词本移出');
          return;
        }
        const delBtn = e.target.closest('[data-nbdel]');
        if (delBtn) {
          toggleNotebookWord(delBtn.getAttribute('data-nbdel'));
          showToast('已从生词本移出');
        }
      });
      document.getElementById('btnDrillNotebook').addEventListener('click', () => {
        const ids = (appState.notebookIds || []).filter(id => wordById.has(id));
        if (!ids.length) {
          showToast('📌 生词本里暂无核心词条');
          return;
        }
        const ds = getDueSession();
        ds.stage = 'quiz';
        ds.queue = shuffleWithFamilySpacing(ids);
        ds.passedIds = [];
        ds.missedIds = [];
        ds.totalTarget = ids.length;
        ds.qTypes = {};
        ds.updatedAt = Date.now();
        markDirtyAndSync();
        setVocabSubMode('due');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      document.getElementById('btnReadNotebook').addEventListener('click', () => {
        const tabBtn = document.querySelector('.mode-tab[data-tab="reading"]');
        if (tabBtn) tabBtn.click();
        setReadingSubMode('myfeed');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      document.getElementById('btnStarAllNotebook').addEventListener('click', () => {
        const ids = appState.notebookIds || [];
        if (!ids.length) { showToast('生词本为空'); return; }
        let changed = 0;
        for (const id of ids) {
          const w = wordById.get(id);
          if (w && getWordStatus(w) !== 'starred') {
            appState.statuses[w.id] = 'starred';
            changed++;
          }
        }
        markDirtyAndSync();
        updateKPIs();
        renderNotebookDrawer();
        if (typeof refreshSwFlashUi === 'function') refreshSwFlashUi();
        showToast('🚨 已将生词本 ' + ids.length + ' 词设为 ☆重灾区（新增标记 ' + changed + ' 词）');
      });
      document.getElementById('btnCopyNotebook').addEventListener('click', () => {
        const words = (appState.notebookIds || []).map(id => wordById.get(id)).filter(Boolean);
        const customWords = Array.isArray(appState.customNotebook) ? appState.customNotebook : [];
        if (!words.length && !customWords.length) { showToast('生词本为空'); return; }
        const lines = [
          ...customWords.map((c, i) => (i + 1) + '. ' + c.word + (c.pos ? ' (' + c.pos + ')' : '') + ' — ' + (c.collocation || c.meaning) + ' | ' + c.meaning + ' [阅读摘录]'),
          ...words.map((w, i) =>
            (customWords.length + i + 1) + '. ' + w.word + ' (' + w.pos + ') — ' + (w.collocation || w.meaning) +
            (w.collocationTrans ? ' [' + w.collocationTrans + ']' : '') + ' | ' + w.meaning
          )
        ];
        copyTextSafely(lines.join('\n'), '📋 生词本迷你词伙清单');
      });
      document.getElementById('btnClearNotebook').addEventListener('click', () => {
        appState.notebookIds = [];
        appState.customNotebook = [];
        markDirtyAndSync();
        renderNotebookDrawer();
        if (typeof refreshSwFlashUi === 'function') refreshSwFlashUi();
        showToast('🧹 已清空生词本');
      });

      // Confused Pairs Drawer Listeners
      const confusedDrawer = document.getElementById('confusedPairsDrawer');
      if (confusedDrawer) {
        confusedDrawer.addEventListener('toggle', e => {
          if (e.target.open) renderConfusedPairsDrawer();
        });
      }
      const btnPracticeAllConfused = document.getElementById('btnPracticeAllConfused');
      if (btnPracticeAllConfused) {
        btnPracticeAllConfused.addEventListener('click', () => {
          appState.scope = 'confused';
          appState.dateFilter.mode = 'all';
          dateRound.active = false;
          dateRound.completed = false;
          saveState();
          updateDateFilterUI();
          document.querySelectorAll('#scopeRow [data-scope]').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-scope') === 'confused');
          });
          pickNextVocabCard(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          showToast(Object.keys(appState.confusedPairs || {}).length ? '🎯 已进入易混词对专项狙击模式' : '🎯 已加载内置高频易混词精选');
        });
      }
      const btnClearConfused = document.getElementById('btnClearConfused');
      if (btnClearConfused) {
        btnClearConfused.addEventListener('click', () => {
          appState.confusedPairs = {};
          markDirtyAndSync();
          renderConfusedPairsDrawer();
          showToast('🧹 已清空个人易混串词榜');
        });
      }
      const confusedPairsListEl = document.getElementById('confusedPairsList');
      if (confusedPairsListEl) {
        confusedPairsListEl.addEventListener('click', e => {
          const drillBtn = e.target.closest('[data-drillpair]');
          if (drillBtn) {
            const key = drillBtn.getAttribute('data-drillpair');
            const item = (appState.confusedPairs || {})[key];
            if (!item) return;
            const wA = wordByLower.get(String(item.a || '').toLowerCase());
            const wB = wordByLower.get(String(item.b || '').toLowerCase());
            const first = wA || wB;
            const second = (wA && wB && wA.id !== wB.id) ? wB : null;
            if (first) {
              clearTimeout(retypeAdvanceTimer);
              if (second) {
                retryQueue = retryQueue.filter(r => r.id !== second.id);
                retryQueue.unshift({ id: second.id, dueAt: cardStep + 1 });
              }
              currentCard = first;
              currentIsRetry = false;
              cardSubmitted = false;
              hintLevel = 0;
              currentQType = (appState.enabledTypes && appState.enabledTypes.zh2en) ? 'zh2en' : pickQuestionType();
              renderVocabCard(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
              showToast('🎯 正在专项对比演练：' + item.a + ' ↔ ' + item.b);
            }
            return;
          }
          const delBtn = e.target.closest('[data-delpair]');
          if (delBtn) {
            const key = delBtn.getAttribute('data-delpair');
            if (appState.confusedPairs && appState.confusedPairs[key]) {
              delete appState.confusedPairs[key];
              markDirtyAndSync();
              renderConfusedPairsDrawer();
              showToast('✅ 已将该易混词对标为已攻克');
            }
          }
        });
      }

      // Vocab Lookup Drawer
      function renderLookupList() {
        const q = document.getElementById('vocabSearchInput').value.trim().toLowerCase();
        const listEl = document.getElementById('vocabSearchList');
        const matches = VOCAB_DATA.filter(w =>
          !q || w.word.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q)
        ).slice(0, 40);
        listEl.innerHTML = matches.map(w => {
          const st = getWordStatus(w);
          return '<div class="mini-row">' +
            '<div><strong>' + esc(w.word) + '</strong> <span style="color:var(--muted);font-size:12px;">' + esc(w.ipa) + ' · ' + esc(w.pos) + ' · 📅 ' + esc(w.date || '筑基档案') + '</span><div style="font-size:12.5px;color:var(--ink-2);">' + formatMeaningHtml(esc(w.meaning)) + '</div></div>' +
            '<div style="display:flex;gap:5px;align-items:center;">' +
              '<button type="button" class="btn btn-sm" data-pickid="' + w.id + '">练此词</button>' +
              '<button type="button" class="qs-btn" data-cycleid="' + w.id + '">' + STATUS_LABELS[st] + '</button>' +
            '</div>' +
          '</div>';
        }).join('') || '<div style="padding:10px;color:var(--muted);font-size:13px;">未找到匹配词条</div>';
      }

      const _vocabSearchInp = document.getElementById('vocabSearchInput');
      if (_vocabSearchInp) _vocabSearchInp.addEventListener('input', renderLookupList);
      const _vocabLookupDrw = document.getElementById('vocabLookupDrawer');
      if (_vocabLookupDrw) {
        _vocabLookupDrw.addEventListener('toggle', e => {
          if (e.target.open) renderLookupList();
        });
      }
      const _vocabSearchList = document.getElementById('vocabSearchList');
      if (_vocabSearchList) {
        _vocabSearchList.addEventListener('click', e => {
          const pickBtn = e.target.closest('[data-pickid]');
          if (pickBtn) {
            const w = wordById.get(pickBtn.getAttribute('data-pickid'));
            if (w) {
              currentCard = w;
              currentIsRetry = false;
              cardSubmitted = false;
              hintLevel = 0;
              document.getElementById('vocabForm').classList.remove('hidden');
              currentQType = pickQuestionType();
              renderVocabCard(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            return;
          }
          const cycBtn = e.target.closest('[data-cycleid]');
          if (cycBtn) {
            const w = wordById.get(cycBtn.getAttribute('data-cycleid'));
            if (w) {
              const order = ['starred', 'forgotten', 'new', 'mastered'];
              const next = order[(order.indexOf(getWordStatus(w)) + 1) % order.length];
              setWordStatus(w, next, { resetStat: true });
              renderLookupList();
            }
          }
        });
      }

      // ================================================================
      // MODULE 2: GRAMMAR SENTENCE-BUILDING + LIVE VOCABULARY BINDING
      // ================================================================
      const TOPIC_WEIGHTS = {
        'topic-10-cleft': 26,
        'topic-11-common-errors': 22,
        'topic-09-inversion': 16,
        'topic-08-subjunctive': 11,
        'topic-06-nonfinite': 8,
        'topic-05-clauses': 6,
        'topic-07-parallel-comp': 4,
        'topic-04-passive': 3,
        'topic-03-tenses': 2,
        'topic-02-nouns': 1,
        'topic-01-skeleton': 1
      };

      function pickGrammarTask() {
        const gf = appState.grammarFilter;
        let candidates = GRAMMAR_TASKS;
        if (gf !== 'latest' && gf !== 'all') {
          candidates = GRAMMAR_TASKS.filter(t => t.topicId === gf);
        }
        if (currentGrammarTask && candidates.length > 1) {
          candidates = candidates.filter(t => t.id !== currentGrammarTask.id);
        }
        if (gf === 'latest') {
          let total = 0;
          const weights = candidates.map(t => {
            const wt = TOPIC_WEIGHTS[t.topicId] || 3;
            total += wt;
            return wt;
          });
          let r = Math.random() * total;
          for (let i = 0; i < candidates.length; i++) {
            r -= weights[i];
            if (r <= 0) return candidates[i];
          }
        }
        return candidates[Math.floor(Math.random() * candidates.length)];
      }

      function pickBoundWords(count) {
        // Prefer single words (no spaces / ...) from starred > forgotten > new
        const singlePool = VOCAB_DATA.filter(w => !w.word.includes(' ') && !w.word.includes('...'));
        const weak = singlePool.filter(w => {
          const st = getWordStatus(w);
          return st === 'starred' || st === 'forgotten';
        });
        const newPool = singlePool.filter(w => getWordStatus(w) === 'new');
        const source = weak.length >= count ? weak : (weak.concat(newPool).length >= count ? weak.concat(newPool) : singlePool);
        const picked = [];
        const usedIds = new Set();
        for (let i = 0; i < count && i < source.length; i++) {
          let guard = 0;
          let cand = source[Math.floor(Math.random() * source.length)];
          while (usedIds.has(cand.id) && guard < 20) {
            cand = source[Math.floor(Math.random() * source.length)];
            guard++;
          }
          usedIds.add(cand.id);
          picked.push(cand);
        }
        return picked;
      }

      function renderGrammarTask(keepWords = false) {
        if (!currentGrammarTask) currentGrammarTask = pickGrammarTask();
        if (!keepWords || !currentBoundWords.length) {
          currentBoundWords = pickBoundWords(appState.bindCount || 2);
        }
        const t = currentGrammarTask;
        document.getElementById('gTopicPill').textContent = 'TOPIC ' + t.topicNum + ' · ' + t.topicTitle;
        document.getElementById('gRuleTitle').textContent = t.ruleTitle;
        document.getElementById('gFormula').textContent = '公式：' + t.formula;
        document.getElementById('gContext').innerHTML = '<strong>写作语境：</strong>' + esc(t.context);
        document.getElementById('btnToggleBindCount').textContent = '绑定词数：' + (appState.bindCount || 2) + ' 词';

        const chipsEl = document.getElementById('gBoundChips');
        chipsEl.innerHTML = currentBoundWords.map(w =>
          '<button type="button" class="bound-chip" data-bwid="' + w.id + '">' +
            '<strong>' + esc(w.word) + '</strong> <span style="font-size:11.5px;color:var(--cobalt);">' + esc(w.pos) + '</span>' +
            '<small>' + esc(w.meaning) + '</small>' +
          '</button>'
        ).join('');
        document.getElementById('gBoundTip').classList.add('hidden');
        document.getElementById('grammarResultBox').classList.add('hidden');
        document.getElementById('grammarResultBox').innerHTML = '';
        refreshAllFilterSummaries();
      }

      document.getElementById('gBoundChips').addEventListener('click', e => {
        const chip = e.target.closest('[data-bwid]');
        if (!chip) return;
        const w = wordById.get(chip.getAttribute('data-bwid'));
        if (!w) return;
        speak(w.speechText, { btn: chip, skipLabelSwap: true });
        const tip = document.getElementById('gBoundTip');
        tip.innerHTML = '<span class="det-tag tag-col">搭配参考</span> <strong>' + esc(w.collocation) + '</strong>' + (w.collocationTrans ? '（' + esc(w.collocationTrans) + '）' : '') + ' · 例：' + esc(w.example_en);
        tip.classList.remove('hidden');
      });

      function containsBoundWord(sentence, wordObj) {
        const lower = sentence.toLowerCase();
        const base = wordObj.word.toLowerCase();
        const forms = new Set(IRREGULAR_FORMS[base] || [
          base, base + 's', base + 'es', base + 'ed', base + 'd', base + 'ing',
          base.endsWith('e') ? base.slice(0, -1) + 'ing' : base,
          base.endsWith('e') ? base.slice(0, -1) + 'ed' : base,
          base.endsWith('y') ? base.slice(0, -1) + 'ies' : base,
          base.endsWith('y') ? base.slice(0, -1) + 'ied' : base
        ]);
        for (const a of wordObj.accepted) forms.add(a);
        return [...forms].some(f => new RegExp('\\b' + f.replace(/[.*+?^{}$()|[\]\\]/g, '\\$&') + '\\b', 'i').test(lower));
      }

      function validateGrammarSentence(text, task) {
        const checks = [];
        const trimmed = text.trim();

        // 1. Bound vocab checks
        for (const bw of currentBoundWords) {
          const used = containsBoundWord(trimmed, bw);
          checks.push({
            level: used ? 'ok' : 'err',
            msg: (used ? '✅ 已使用绑定词：' : '❌ 尚未检测到绑定词：') + bw.word + '（支持词形变化）'
          });
        }

        // 2. Common IELTS fatal redlines
        if (/\b(although|even though|though)\b[^.?!]*\bbut\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：同一句中误叠用了 Although ... but ...，请删去 but。' });
        }
        if (/\bbecause\b[^.?!]*\bso\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：同一句中误叠用了 Because ... so ...，请删去 so。' });
        }
        if (/,\s*that\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：逗号后非限制性定语从句禁写 , that，请改为 , which 或 , who。' });
        }
        if (/\b(more better|more bigger|more higher|more worse)\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：检测到双重比较级（如 more better / more higher）。' });
        }
        if (/\b(a|an|many|several)\s+(feedback|advice|information|evidence|progress|research|damage)s?\b/i.test(trimmed) ||
            /\b(feedbacks|advices|informations|evidences|damages)\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：不可数名词（feedback / evidence / damage 等）不可加 a/an 或复数 -s。' });
        }
        if (/\b(is|are|was|were|been)\s+(occurred|happened|emerged|declined|shrank|risen)\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：occur / happen / emerge / decline / rise 等不及物语义禁止写被动语态。' });
        }

        // 3. Topic-specific pattern checks
        const auxRx = '(am|is|are|was|were|do|does|did|have|has|had|can|could|will|would|should|may|might|must)';
        switch (task.checkType) {
          case 'neg-inversion': {
            const ok = new RegExp('^(never|seldom|rarely|little|hardly|scarcely)\\s+' + auxRx + '\\b', 'i').test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到句首否定词 + 助动词部分倒装结构。' : '⚠️ 提示：句首否定词（Never/Seldom/Rarely/Little）后应紧跟助动词/情态动词/be。' });
            break;
          }
          case 'not-only-inversion': {
            const frontOk = new RegExp('^not\\s+only\\s+' + auxRx + '\\b', 'i').test(trimmed);
            const backBad = new RegExp('\\bbut\\s+(also\\s+)?' + auxRx + '\\s+(they|it|we|he|she|cities|governments|people)\\b', 'i').test(trimmed);
            checks.push({ level: frontOk && !backBad ? 'ok' : 'err', msg: !frontOk ? '⚠️ 提示：Not only 置句首时，前半句须接助动词/情态动词部分倒装。' : (backBad ? '❌ 疑似将 but also 后半句也倒装了！请保持“前倒后不倒”。' : '✅ 符合“Not only 前倒后不倒”结构。') });
            break;
          }
          case 'only-inversion': {
            const hasOnly = /^only\s+(by|when|if|in|after|through|then|with|under|at|before)\b/i.test(trimmed);
            const subjList = '(?:we|they|it|he|she|i|you|there|the|a|an|this|that|these|those|our|their|its|local|public|modern|urban|young|small|new|many|most|each|every|cities|governments|authorities|policymakers|people|students|society|firms|companies|nations|countries|individuals|schools|universities)';
            const hasInvertedAux = new RegExp('(?:,|\\s)' + auxRx + '\\s+' + subjList + '\\b', 'i').test(trimmed);
            const uninvertedAfterOnly = !hasInvertedAux && new RegExp('(?:,|\\s)(?:we|they|it|he|she|i|you|cities|governments|authorities|policymakers|people|students|society|firms|companies|nations|countries|individuals|schools|universities)\\s+' + auxRx + '\\b', 'i').test(trimmed);
            if (!hasOnly) {
              checks.push({ level: 'warn', msg: '⚠️ 提示：请以 Only by / Only when / Only in this way 等“Only + 状语”置于句首。' });
            } else if (uninvertedAfterOnly) {
              checks.push({ level: 'err', msg: '❌ Only + 状语置于句首后，主句必须倒装！请把助动词/情态动词提到主语前（如 can cities，而非 cities can）。' });
            } else if (hasInvertedAux) {
              checks.push({ level: 'ok', msg: '✅ 检测到 Only + 状语置句首与主句“助动词 + 主语”部分倒装。' });
            } else {
              checks.push({ level: 'warn', msg: '⚠️ 提示：主句须将助动词/情态动词（can/will/do/did/have 等）提到主语前面。' });
            }
            break;
          }
          case 'omit-if-inversion': {
            const ok = /^(were|had|should)\s+[a-z]/i.test(trimmed) && !/^if\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到省略 if 的 Were / Had / Should 句首倒装。' : '⚠️ 提示：请省略 if，直接将 Were / Had / Should 置于句首。' });
            break;
          }
          case 'so-such-inversion': {
            const ok = new RegExp('^(so\\s+\\S+|such\\s+(is|are|was|were))\\b', 'i').test(trimmed) && /\bthat\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到 So/Such 置句首 + that 结果倒装结构。' : '⚠️ 提示：请使用 So + adj./adv. + 助动词 + 主语 ... that 或 Such was/is ... that。' });
            break;
          }
          case 'full-inversion': {
            const startsPlace = /^(on|in|at|from|among|under|behind|here|there|away|gone|such)\b/i.test(trimmed);
            checks.push({ level: startsPlace ? 'ok' : 'warn', msg: startsPlace ? '✅ 检测到地点/表语提前的完全倒装开头。' : '⚠️ 提示：请把地点介词短语或 Gone/Such 放句首，整个谓语动词置于名词主语前。' });
            break;
          }
          case 'subjunctive-should': {
            const hasTrig = /\b(imperative|essential|necessary|important|advisable|suggest|recommend|insist|demand|request)\b[^.?!]*\bthat\b/i.test(trimmed);
            checks.push({ level: hasTrig ? 'ok' : 'warn', msg: hasTrig ? '✅ 检测到建议/重要类虚拟触发结构（注意从句谓语保持原形）。' : '⚠️ 提示：请使用 It is imperative/essential that ... 或 suggest/recommend that ...。' });
            break;
          }
          case 'if-counterfactual': {
            const ifWould = /\bif\b[^,]*\bwould\b/i.test(trimmed);
            const ok = /\bif\b/i.test(trimmed) && /\b(would|could|might)\b/i.test(trimmed) && !ifWould;
            checks.push({ level: ifWould ? 'err' : (ok ? 'ok' : 'warn'), msg: ifWould ? '❌ if 条件从句内部禁止使用 would！' : (ok ? '✅ 符合 if 反事实虚拟结构。' : '⚠️ 提示：请确保包含 If 从句与主句 would/could/might。') });
            break;
          }
          case 'without-subjunctive': {
            const ok = /^(without|but\s+for)\b/i.test(trimmed) && /\b(would|could|might)\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到 Without / But for 含蓄虚拟结构。' : '⚠️ 提示：请用 Without / But for + 名词短语开头，主句搭配 would/could/might。' });
            break;
          }
          case 'as-if-subjunctive': {
            const ok = /\bas\s+(if|though)\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到 as if / as though 方式从句（注意时态往过去退一格）。' : '⚠️ 提示：请在句中使用 as if 或 as though 引导虚拟对比。' });
            break;
          }
          case 'prep-to-doing': {
            const ok = /\b(?:devot(?:e|es|ed|ing)|dedicat(?:e|es|ed|ing)|allocat(?:e|es|ed|ing)|contribut(?:e|es|ed|ing)|look(?:s|ed|ing)?\s+forward|used|object(?:s|ed|ing)?)\b[^.?!]*\bto\s+[a-z]+ing\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到介词 to + doing 动名词结构。' : '⚠️ 提示：请注意 devote/allocate ... to 后必须接动名词 (-ing)。' });
            break;
          }
          case 'participle-clause': {
            const ok = /^(?:having\s+[a-z]+(?:ed|en|t)|faced\s+with|driven\s+by|used|implemented|given|guided\s+by|equipped\s+with|[a-z]{3,}(?:ed|ing))\b[^,]*,\s*[a-z]/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到句首分词状语 + 主句结构（请确认逗号前后逻辑主语一致）。' : '⚠️ 提示：请以过去分词（如 Implemented / Driven by）或现在分词（Having examined）作句首状语，逗号后紧跟同一逻辑主语。' });
            break;
          }
          case 'result-participle': {
            const ok = /,\s*(?:thereby|thus|consequently|ultimately)?\s*[a-z]{3,}ing\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到逗号后现在分词伴随结果收尾（, thereby doing / reaching）。' : '⚠️ 提示：请在完整主句后用逗号接现在分词（如 , thereby reducing / , reaching）。' });
            break;
          }
          case 'gerund-idiom': {
            const badWorthTo = /\bworth\s+to\b/i.test(trimmed);
            const ok = /\bit(?:'s|’s|\s+is)\s+no\s+(?:use|good)\s+[a-z]+ing\b/i.test(trimmed) || /\bworth\s+[a-z]+ing\b/i.test(trimmed);
            checks.push({ level: badWorthTo ? 'err' : (ok ? 'ok' : 'warn'), msg: badWorthTo ? '❌ 触发红线：be worth 后必须直接接 doing（主动表被动），绝不写 worth to！' : (ok ? '✅ 检测到标准 It is no use doing / be worth doing 动名词固定搭配。' : '⚠️ 提示：请使用 It is no use doing ... 或 ... is well worth doing ...。') });
            break;
          }
          case 'non-restrictive-which': {
            const ok = /,\s*which\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到标准非限制性定语从句 , which。' : '⚠️ 提示：请用逗号 + which 对前句整件事进行补充评价。' });
            break;
          }
          case 'concession-no-but': {
            const ok = /\b(although|even\s+though|while|whereas)\b/i.test(trimmed) && !/\bbut\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 让步对比从句结构清晰，未叠用 but。' : '⚠️ 提示：请用 Although / While / Whereas 引导让步对比分句，且不要加 but。' });
            break;
          }
          case 'noun-clause-whether': {
            const ok = /^whether\b/i.test(trimmed) || /\b(argument|belief|fact|idea)\s+that\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到 Whether 句首主语从句或同位语从句。' : '⚠️ 提示：可用 Whether ... 放句首作主语，或用 argument/belief that 引导同位语从句。' });
            break;
          }
          case 'relative-where': {
            const ok = /\b(?:where|when|in\s+which|at\s+which)\s+[a-z]+\s+[a-z]+/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到 where / in which 引导的场景定语从句。' : '⚠️ 提示：请在抽象场景名词（setting / environment / era）后用 where 或 in which 接完整主谓宾。' });
            break;
          }
          case 'multiple-that-those': {
            const ok = /\b(twice|three\s+times|double)\b/i.test(trimmed) && /\b(that|those)\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到倍数比较 + that/those 同类替代。' : '⚠️ 提示：请用 twice as ... as that/those 保证比较对象同类。' });
            break;
          }
          case 'the-more-the-more': {
            const ok = /\bthe\s+more\b[\s\S]*,\s*the\s+more\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到 The more ..., the more ... 递进结构。' : '⚠️ 提示：请确保前半句与后半句均以 the more 呼应。' });
            break;
          }
          case 'neither-nor': {
            const ok = /\b(?:neither\b[^.?!]*\bnor|either\b[^.?!]*\bor|both\b[^.?!]*\band)\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到并列关联连词结构（请确认两端词性对称、neither...nor 谓语就近一致）。' : '⚠️ 提示：请使用 Neither ... nor ...（或 Either ... or / Both ... and）连接对称结构。' });
            break;
          }
          case 'modal-passive': {
            const ok = /\b(?:must|should|can|could|may|might|will|would|ought\s+to|need\s+to)\s+(?:not\s+)?be\s+[a-z]+(?:ed|en|t)\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到情态动词被动语态（modal + be + done）。' : '⚠️ 提示：请使用 should / must / can + be + 过去分词 表达客观举措。' });
            break;
          }
          case 'perfect-passive': {
            const missingBeen = /\b(?:has|have|had)\s+(?:converted|transformed|replaced|built|expanded|reclaimed|upgraded)\b/i.test(trimmed) && !/\bbeen\b/i.test(trimmed);
            const ok = /\b(?:has|have|had)\s+(?:[a-z]+ly\s+)?been\s+[a-z]+(?:ed|en|t)\b/i.test(trimmed);
            checks.push({ level: missingBeen ? 'err' : (ok ? 'ok' : 'warn'), msg: missingBeen ? '❌ 完成时被动疑似漏写了 been！必须写 has/have been done。' : (ok ? '✅ 检测到现在/过去完成被动语态（has/have/had been done）。' : '⚠️ 提示：请使用 has / have been + 过去分词 描述空间变迁。') });
            break;
          }
          case 'intransitive-no-passive': {
            const hasPassiveTrap = /\b(?:is|are|was|were|been)\s+(?:occurred|happened|emerged|declined|shrank|risen|fallen|appeared|disappeared|decreased|dwindled)\b/i.test(trimmed);
            const hasActiveIntransitive = /\b(?:occur(?:s|red)?|happen(?:s|ed)?|emerge(?:s|d)?|decline(?:s|d)?|rose|risen|fell|fallen|shrank|shrunk|surge(?:s|d)?|appear(?:s|ed)?|disappear(?:s|ed)?|decrease(?:s|d)?|dwindle(?:s|d)?|took\s+place|take\s+place)\b/i.test(trimmed);
            checks.push({ level: hasPassiveTrap ? 'err' : (hasActiveIntransitive ? 'ok' : 'warn'), msg: hasPassiveTrap ? '❌ 检测到不及物动词误用被动语态！' : (hasActiveIntransitive ? '✅ 正确使用不及物趋势/发生动词的主动语态。' : '⚠️ 提示：请使用 occurred / declined / emerged / took place 等主动形式。') });
            break;
          }
          case 'future-perfect': {
            const ok = /\bby\s+20\d{2}\b/i.test(trimmed) && /\bwill\s+have\b/i.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到 By + 未来年份 + will have (been) done。' : '⚠️ 提示：建议搭配 By 2035/2040 与 will have (been) done。' });
            break;
          }
          case 'past-vs-present-perfect': {
            const hasPastPerf = /\bhad\s+(?:[a-z]+ly\s+)?[a-z]+(?:ed|en|t|built|spent|led|laid|sunk|driven|made|done|held|kept|grown|risen|fallen)\b/i.test(trimmed);
            const hasAnchorOrPresPerf = /\b(?:has|have)\s+(?:[a-z]+ly\s+)?[a-z]+(?:ed|en|t|built|spent|led|laid|sunk|driven|made|done|held|kept|grown|risen|fallen)\b/i.test(trimmed) || /\b(?:before|when|by\s+the\s+time|since)\b/i.test(trimmed);
            checks.push({ level: hasPastPerf && hasAnchorOrPresPerf ? 'ok' : 'warn', msg: hasPastPerf && hasAnchorOrPresPerf ? '✅ 检测到过去完成时（had done）与过去参照点/现在完成时的时态衔接。' : '⚠️ 提示：请用 had done 锚定在过去参照点之前，并与 since / recent has done 形成对比。' });
            break;
          }
          case 'noun-countability': {
            const hasUncountable = /\b(feedback|evidence|progress|damage|information|advice|research|stress|behavior|behaviour|knowledge|funding|equipment|consumption)\b/i.test(trimmed);
            checks.push({ level: hasUncountable ? 'ok' : 'warn', msg: hasUncountable ? '✅ 检测到学术不可数名词且未发现误加 a/an/-s 违规。' : '⚠️ 提示：请在句中使用 feedback / evidence / progress / damage 等学术不可数名词（禁加 a/s）。' });
            break;
          }
          case 'neither-of-singular': {
            const pluralTrap = /\bneither\s+of\b[^.?!]*\b(?:are|were|have)\b/i.test(trimmed);
            const ok = /\bneither\s+of\b/i.test(trimmed) && /\b(?:is|was|has|remains|seems|proves|appears)\b/i.test(trimmed);
            checks.push({ level: pluralTrap ? 'err' : (ok ? 'ok' : 'warn'), msg: pluralTrap ? '❌ 触发红线：Neither of + 复数名词 作主语时，正式书面语谓语必须用单数（is/has），禁写 are/were/have！' : (ok ? '✅ 检测到 Neither of + 复数名词 + 单数谓语标准结构。' : '⚠️ 提示：请使用 Neither of the/these + 复数名词 + 单数谓语（is/has/remains）。') });
            break;
          }
          case 'adj-n-vs-v-adv': {
            const adjAsAdvTrap = /\b(?:rose|increased|declined|fell|dropped|grew)\s+(?:sharp|dramatic|steady|rapid|gradual|significant)\b/i.test(trimmed);
            const hasNounTrack = /\b(?:a|an)\s+[a-z]+\s+(?:rise|increase|surge|decline|drop|fall|growth|shift)\b/i.test(trimmed);
            const hasVerbAdvTrack = /\b(?:rose|increased|surged|declined|fell|dropped|grew)\s+[a-z]+ly\b/i.test(trimmed);
            checks.push({ level: adjAsAdvTrap ? 'err' : (hasNounTrack && hasVerbAdvTrack ? 'ok' : (hasNounTrack || hasVerbAdvTrack ? 'ok' : 'warn')), msg: adjAsAdvTrap ? '❌ 触发红线：动词后不可直接用形容词修饰（如 rose sharp），请改为副词 sharply！' : (hasNounTrack || hasVerbAdvTrack ? '✅ 检测到“形容词+趋势名词”或“趋势动词+副词”规范转换。' : '⚠️ 提示：请在句中组合使用 There was a + adj. + 趋势名词 与 趋势动词 + adv.。') });
            break;
          }
          case 'one-predicate-oc': {
            const ok = /\b(?:keep|keeps|kept|make|makes|made|leave|leaves|render|renders)\s+[^.?!]+\s+(?:motivated|accessible|engaged|affordable|sustainable|effective|viable|clean|safe|[a-z]+ed)\b/i.test(trimmed) || /^[A-Z][a-z]+ing\b/.test(trimmed);
            checks.push({ level: ok ? 'ok' : 'warn', msg: ok ? '✅ 检测到动名词主语或 keeps/makes + 宾语 + 宾补骨架。' : '⚠️ 提示：请用 Doing sth. + keeps/makes + 宾语 + adj./done 构造单谓语高效句。' });
            break;
          }
          case 'cleft-emphasis': {
            const badConnector = /^it\s+(?:is|was)\b[^.?!]*\b(?:where|when|which)\b/i.test(trimmed) && !/\b(?:that|who|whom)\b/i.test(trimmed);
            const ok = /^it\s+(?:is|was)\b[\s\S]*\b(?:that|who|whom)\b/i.test(trimmed);
            checks.push({
              level: badConnector ? 'err' : (ok ? 'ok' : 'warn'),
              msg: badConnector
                ? '❌ 触发红线：强调地点、时间或方式时连接词一律用 that，不能用 where / when / which！'
                : (ok ? '✅ 检测到标准强调句结构（It is/was ... that/who/whom），可用还原法验证完整性。' : '⚠️ 提示：请以 It is/was + [被强调部分] + that/who ... 开头构建强调句。')
            });
            break;
          }
          case 'cleft-not-but': {
            const ok = /^it\s+(?:is|was)\s+not\b[\s\S]*\bbut\b[\s\S]*\b(?:that|who)\b/i.test(trimmed);
            checks.push({
              level: ok ? 'ok' : 'warn',
              msg: ok ? '✅ 检测到否定对比强调句（It is not A but B that ...）。' : '⚠️ 提示：请使用 It is not + A + but + B + that ... 反驳表象并突出本质原因。'
            });
            break;
          }
          case 'sva-long-subject': {
            const indefTrap = /\b(?:everyone|everybody|someone|somebody|each|neither\s+of|the\s+number\s+of)\b[^.?!]*\b(?:are|were|have)\b/i.test(trimmed);
            const ok = /\b(?:the\s+(?:quality|volume|impact|cost|number)\s+of\b|everyone|each|neither\s+of)\b/i.test(trimmed);
            checks.push({
              level: indefTrap ? 'err' : (ok ? 'ok' : 'warn'),
              msg: indefTrap
                ? '❌ 触发红线：everyone / each / neither of 等不定代词或单数核心词作主语时，谓语必须用单数（is / depends / agrees / benefits）！'
                : (ok ? '✅ 检测到长主语或不定代词主谓一致结构（未发现复数谓语误用）。' : '⚠️ 提示：请用 The quality/volume/impact of ... + 单数谓语 或 everyone + 单数谓语。')
            });
            break;
          }
          case 'parallel-no-splice': {
            const adjTrap = /\b(?:operate|perform|adapt|rise|rose|increase|decline|grow)\s+(?:rapid|quick|substantial|efficient|steady|sharp)\b/i.test(trimmed);
            const hasJoin = /;|\b(?:moreover|therefore|consequently|however|and|while|although)\b/i.test(trimmed);
            const hasList = /,\s*and\b/i.test(trimmed);
            checks.push({
              level: adjTrap ? 'err' : (hasJoin && hasList ? 'ok' : 'warn'),
              msg: adjTrap
                ? '❌ 触发红线：动词后不可直接用形容词修饰，请改为副词（如 efficiently / substantially / rapidly）！'
                : (hasJoin && hasList ? '✅ 检测到规范分句衔接（无逗号拼接）与平行并列结构。' : '⚠️ 提示：请用分号（; moreover,）或连词连接两完整句，并用 A, B, and C 保持平行。')
            });
            break;
          }
          default: {
            const wc = trimmed.split(/\s+/).filter(Boolean).length;
            checks.push({ level: wc >= 8 ? 'ok' : 'warn', msg: wc >= 8 ? '✅ 句子长度达标（' + wc + ' 词），符合雅思复合句规模。' : '⚠️ 句子较短（' + wc + ' 词），建议补充完整语境与修饰成分。' });
          }
        }

        // 4. Capitalization & ending punctuation
        const capOk = /^[A-Z]/.test(trimmed);
        const endOk = /[.?!]$/.test(trimmed);
        checks.push({
          level: capOk && endOk ? 'ok' : 'warn',
          msg: (capOk ? '✅ 首字母已大写' : '⚠️ 句首字母请大写') + ' · ' + (endOk ? '句末标点规范' : '句末请补上句号 .')
        });

        return checks;
      }

      function buildExaminerPrompt() {
        const t = currentGrammarTask;
        const userSent = document.getElementById('grammarInput').value.trim() || '（尚未输入，请帮我示范一句并拆解）';
        const boundList = currentBoundWords.map(w => w.word + ' (' + formatPosMeaning(w.pos, w.meaning) + ')').join('、');
        return [
          '请作为雅思写作 8.5 分考官，对我写的造句进行逐词批改与 Band 7.5+ 润色：',
          '',
          '- **目标语法专题**：Topic ' + t.topicNum + ' · ' + t.topicTitle + '（' + t.ruleTitle + '）',
          '- **公式骨架**：' + t.formula,
          '- **写作语境**：' + t.context,
          '- **强制绑定词汇**：' + boundList,
          '- **我写的句子**：' + userSent,
          '',
          '请按以下 4 点反馈：① 语法与词性硬伤诊断（是否触发倒装/虚拟/可数性/搭配错误）；② 绑定词汇是否自然地道；③ 修改为最自然的一版 Band 7.5+ 学术表达；④ 给出中文译文与一句记忆点睛。'
        ].join('\n');
      }

      function renderSentenceHistory() {
        const list = appState.sentenceHistory || [];
        document.getElementById('historyCount').textContent = list.length;
        const el = document.getElementById('sentenceHistoryList');
        el.innerHTML = list.slice(0, 20).map(it =>
          '<div class="mini-row" style="flex-direction:column;align-items:flex-start;">' +
            '<div style="font-size:12px;font-weight:800;color:var(--cobalt);">[' + esc(it.topicNum) + '] ' + esc(it.ruleTitle) + ' · 绑定词：' + esc(it.bound) + '</div>' +
            '<div style="font-size:14px;color:var(--ink);">' + esc(it.sentence) + '</div>' +
          '</div>'
        ).join('') || '<div style="padding:10px;color:var(--muted);font-size:13px;">暂无造句记录，提交一句后将自动保存于此。</div>';
      }

      document.getElementById('grammarFilterRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-gfilter]');
        if (!btn) return;
        appState.grammarFilter = btn.getAttribute('data-gfilter');
        saveState();
        document.querySelectorAll('#grammarFilterRow [data-gfilter]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentGrammarTask = pickGrammarTask();
        renderGrammarTask(false);
      });

      document.getElementById('btnToggleBindCount').addEventListener('click', () => {
        appState.bindCount = (appState.bindCount || 2) === 2 ? 1 : 2;
        saveState();
        currentBoundWords = pickBoundWords(appState.bindCount);
        renderGrammarTask(true);
      });

      document.getElementById('btnRebindVocab').addEventListener('click', () => {
        currentBoundWords = pickBoundWords(appState.bindCount || 2);
        renderGrammarTask(true);
      });

      document.getElementById('btnNextGrammar').addEventListener('click', () => {
        currentGrammarTask = pickGrammarTask();
        document.getElementById('grammarInput').value = '';
        renderGrammarTask(false);
      });

      document.getElementById('btnCheckGrammar').addEventListener('click', () => {
        const text = document.getElementById('grammarInput').value.trim();
        if (!text) {
          showToast('请先输入你的造句，再进行规则体检');
          document.getElementById('grammarInput').focus();
          return;
        }
        const checks = validateGrammarSentence(text, currentGrammarTask);
        const t = currentGrammarTask;
        const resBox = document.getElementById('grammarResultBox');
        resBox.innerHTML =
          '<ul class="check-list">' +
            checks.map(c => '<li class="check-item ci-' + c.level + '">' + esc(c.msg) + '</li>').join('') +
          '</ul>' +
          '<div class="detail-card">' +
            '<div class="det-line"><span class="det-tag tag-ex">🌟 Band 7.5+ 参考范句</span> <button type="button" class="audio-btn btn-sm" id="btnModelSpeak" data-speak="' + esc(t.modelEn) + '">🔊 朗读范句</button></div>' +
            '<div style="font-size:15.5px;font-weight:700;color:var(--ink);">' + esc(t.modelEn) + '</div>' +
            '<div style="font-size:13.5px;color:var(--muted);">' + esc(t.modelZh) + '</div>' +
            '<div class="det-line" style="margin-top:4px;"><span class="det-tag tag-mem">⚠️ 避坑红线</span><span>' + esc(t.pitfall) + '</span></div>' +
          '</div>';
        resBox.classList.remove('hidden');

        // Save to sentence history (dedupe identical top item)
        const hist = appState.sentenceHistory || [];
        if (!hist.length || hist[0].sentence !== text) {
          hist.unshift({
            time: new Date().toISOString(),
            topicNum: t.topicNum,
            ruleTitle: t.ruleTitle,
            bound: currentBoundWords.map(w => w.word).join(', '),
            sentence: text
          });
          appState.sentenceHistory = hist.slice(0, 60);
          markDirtyAndSync();
          renderSentenceHistory();
        }
      });

      // Modal Helpers & Cross-Device Sync
      const modal = document.getElementById('infoModal');
      function openModal(title, desc, content) {
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalDesc').textContent = desc;
        document.getElementById('modalTextarea').value = content;
        modal.hidden = false;
      }

      async function copyTextSafely(text, titleIfFallback) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(text);
            showToast('✔ 已复制到剪贴板！');
            return true;
          } catch (e) {}
        }
        openModal(titleIfFallback, '当前本地浏览器限制自动写入剪贴板，请点击下方“复制全部内容”或全选复制：', text);
        return false;
      }

      document.getElementById('btnCopyAiPrompt').addEventListener('click', () => {
        const prompt = buildExaminerPrompt();
        copyTextSafely(prompt, '🤖 AI 考官精批指令');
      });

      const mobKpiBtn = document.getElementById('btnMobKpiToggle');
      const kpiStripEl = document.querySelector('.topbar .kpi-strip');
      if (mobKpiBtn && kpiStripEl) {
        mobKpiBtn.addEventListener('click', () => {
          const isOpen = kpiStripEl.classList.toggle('is-open');
          mobKpiBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          const brief = document.getElementById('mobKpiBrief');
          mobKpiBtn.innerHTML = '📊 <span id="mobKpiBrief">' + (brief ? brief.textContent : '0/0') + '</span> ' + (isOpen ? '▴' : '▾');
        });
      }

      const backupToggleBtn = document.getElementById('btnBackupToggle');
      const backupDropdownEl = document.getElementById('backupDropdown');
      function setBackupMenuOpen(open) {
        if (!backupDropdownEl || !backupToggleBtn) return;
        backupDropdownEl.classList.toggle('hidden', !open);
        backupToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        backupToggleBtn.innerHTML = open ? '⚙️ <span class="tab-ext">进度</span>备份 ▴' : '⚙️ <span class="tab-ext">进度</span>备份 ▾';
      }
      if (backupToggleBtn && backupDropdownEl) {
        backupToggleBtn.addEventListener('click', e => {
          e.stopPropagation();
          setBackupMenuOpen(backupDropdownEl.classList.contains('hidden'));
        });
        backupDropdownEl.addEventListener('click', () => {
          setBackupMenuOpen(false);
        });
        document.addEventListener('click', e => {
          if (!e.target.closest('.backup-menu-wrap')) {
            setBackupMenuOpen(false);
          }
        });
      }

      document.getElementById('btnExportJson').addEventListener('click', () => {
        const payload = {
          app: 'ielts_trainer_v1',
          exportedAt: new Date().toISOString(),
          state: appState
        };
        const jsonStr = JSON.stringify(payload, null, 2);
        try {
          const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'ielts_progress.json';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('✔ 已导出 ielts_progress.json');
        } catch (e) {
          openModal('💾 导出进度 JSON', '请全选复制并保存为 ielts_progress.json：', jsonStr);
        }
      });

      document.getElementById('btnImportJson').addEventListener('click', () => {
        document.getElementById('fileImportInput').click();
      });

      document.getElementById('fileImportInput').addEventListener('change', e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ''));
            if (parsed && parsed.words && typeof parsed.words === 'object' && parsed.app !== 'ielts_trainer_v1') {
              const nextStatuses = {};
              let restored = 0;
              for (const [wordKey, rec] of Object.entries(parsed.words)) {
                const wObj = wordByLower.get(String(wordKey || '').toLowerCase().trim());
                if (!wObj || !rec || typeof rec !== 'object') continue;
                let tr = rec.trStatus;
                if (!['starred', 'forgotten', 'new', 'mastered'].includes(tr)) {
                  if (rec.starred && (rec.status === 'forgotten' || rec.status === 'starred' || !rec.status)) tr = 'starred';
                  else if (['starred', 'forgotten', 'new', 'mastered'].includes(rec.status)) tr = rec.status;
                }
                if (['starred', 'forgotten', 'new', 'mastered'].includes(tr)) {
                  if (tr !== wObj.defaultStatus) nextStatuses[wObj.id] = tr;
                  restored++;
                }
              }
              if (!restored) throw new Error('Invalid format');
              const nowImp = Date.now();
              appState.statuses = nextStatuses;
              appState.statusMeta = {};
              for (const wid of Object.keys(nextStatuses)) appState.statusMeta[wid] = nowImp;
              appState.wordStats = {};
              appState.cleanSlateV2 = true;
              localWasAutoMigratedV2 = false;
              normalizeNotebookAndReading(appState);
              markDirtyAndSync();
              applyHydratedUi();
              if (getActiveSyncKey()) pushCloudProgress(true, { forceOverwrite: true });
              showToast('✔ 已导入词汇本进度（' + restored + ' 词）并同步！');
              e.target.value = '';
              return;
            }
            const incoming = parsed.state || parsed;
            if (!incoming || typeof incoming.statuses !== 'object') {
              throw new Error('Invalid format');
            }
            const nowImp = Date.now();
            appState = { ...defaultState(), ...incoming };
            appState.cleanSlateV2 = Boolean(incoming.cleanSlateV2);
            if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
            for (const wid of Object.keys(appState.statuses || {})) {
              appState.statusMeta[wid] = Math.max(Number(appState.statusMeta[wid] || 0), nowImp);
            }
            appState.vocabUpdatedAt = nowImp;
            appState.checkinUpdatedAt = Math.max(Number(appState.checkinUpdatedAt || 0), nowImp);
            localWasAutoMigratedV2 = false;
            normalizeNotebookAndReading(appState);
            markDirtyAndSync();
            applyHydratedUi();
            if (getActiveSyncKey()) pushCloudProgress(true, { forceOverwrite: true });
            showToast('✔ 成功恢复全部跨端进度并同步至云端！');
          } catch (err) {
            alert('导入失败：请选择有效的 ielts_progress.json 文件');
          }
          e.target.value = '';
        };
        reader.readAsText(file, 'utf-8');
      });

      document.getElementById('btnCopySync').addEventListener('click', () => {
        const changed = [];
        for (const w of VOCAB_DATA) {
          const cur = getWordStatus(w);
          if (cur !== w.defaultStatus) {
            changed.push({ word: w.word, from: w.defaultStatus, to: cur });
          }
        }
        const lines = [
          '# 雅思综合实战训练台 · 进度同步摘要（' + new Date().toLocaleString() + '）',
          '今日刷词：' + appState.todayDone + ' 题（正确率 ' + (appState.todayDone ? Math.round(appState.todayRight / appState.todayDone * 100) : 0) + '%）',
          '状态变更共 ' + changed.length + ' 项：',
          ''
        ];
        if (!changed.length) {
          lines.push('（暂无单词掌握等级变更）');
        } else {
          changed.forEach((c, i) => {
            lines.push((i + 1) + '. \x60' + c.word + '\x60 ：' + STATUS_LABELS[c.from] + ' → ' + STATUS_LABELS[c.to]);
          });
        }
        if ((appState.sentenceHistory || []).length) {
          lines.push('', '最近造句（前 5 句）：');
          appState.sentenceHistory.slice(0, 5).forEach((s, i) => {
            lines.push((i + 1) + '. [' + s.topicNum + '] ' + s.sentence);
          });
        }
        const report = lines.join('\n');
        copyTextSafely(report, '📋 复制进度给反重力');
        openModal('📋 进度同步摘要（已尝试复制）', '可直接粘贴发送给 Antigravity 固化回 HTML 源码：', report);
      });

      document.getElementById('btnModalCopy').addEventListener('click', async () => {
        const ta = document.getElementById('modalTextarea');
        ta.select();
        try {
          await navigator.clipboard.writeText(ta.value);
          showToast('✔ 已复制！');
        } catch (e) {
          document.execCommand('copy');
          showToast('✔ 已复制！');
        }
      });
      document.getElementById('btnModalClose').addEventListener('click', () => { modal.hidden = true; });
      modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });

      // Hash-aware Tab Switching + Dock Active Sync
      function syncDockActive(tabName) {
        document.querySelectorAll('#appleAppDock .alg-tab').forEach(a => {
          const href = a.getAttribute('href') || '';
          const match =
            (tabName === 'vocab' && href.includes('#vocab')) ||
            (tabName === 'listening' && href.includes('#listening')) ||
            ((tabName === 'reading' || tabName === 'paraphrase') && href.includes('#reading'));
          a.classList.toggle('active', match);
          if (match) a.setAttribute('aria-current', 'page');
          else a.removeAttribute('aria-current');
        });
      }

      function activateTrainerTab(targetTab, pushHash = false) {
        const valid = ['vocab', 'reading', 'listening', 'paraphrase', 'grammar', 'speaking'];
        const nextTab = valid.includes(targetTab) ? targetTab : 'vocab';
        stopEnglishAudio();
        if (typeof stopCamBlankAudio === 'function') stopCamBlankAudio();
        activeTab = nextTab;
        document.querySelectorAll('.mode-tab').forEach(t => {
          const on = t.getAttribute('data-tab') === nextTab;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        document.getElementById('tabVocab').classList.toggle('hidden', nextTab !== 'vocab');
        document.getElementById('tabReading').classList.toggle('hidden', nextTab !== 'reading' && nextTab !== 'paraphrase');
        document.getElementById('tabListening').classList.toggle('hidden', nextTab !== 'listening');
        document.getElementById('tabParaphrase').classList.toggle('hidden', nextTab !== 'paraphrase');
        document.getElementById('tabGrammar').classList.toggle('hidden', nextTab !== 'grammar');
        document.getElementById('tabSpeaking').classList.toggle('hidden', nextTab !== 'speaking');
        const rmCardEl = document.getElementById('rmCard');
        if (rmCardEl) rmCardEl.classList.toggle('hidden', nextTab === 'paraphrase');
        document.querySelectorAll('#rmSubBar .cb-pool-btn').forEach(b => {
          const sub = b.getAttribute('data-rmsub');
          b.classList.toggle('active', (nextTab === 'paraphrase' && sub === 'paraphrase') || (nextTab === 'reading' && sub === 'mistakes'));
        });
        syncDockActive(nextTab);
        if (pushHash && (nextTab === 'vocab' || nextTab === 'listening' || nextTab === 'reading')) {
          try { history.replaceState(null, '', '#' + nextTab); } catch {}
        }
        if (nextTab === 'reading') {
          if (typeof initReadingMistakePane === 'function') initReadingMistakePane();
        } else if (nextTab === 'listening') {
          if (typeof initCamBlankPane === 'function') initCamBlankPane();
        } else if (nextTab === 'paraphrase') {
          if (typeof initReadingMistakePane === 'function') initReadingMistakePane();
          if (!currentParaItem) pickNextParaphrase(false);
        } else if (nextTab === 'grammar' && !currentGrammarTask) {
          renderGrammarTask(false);
        } else if (nextTab === 'speaking' && !currentSpeakingCard) {
          renderSpeakingCard();
        }
      }

      document.querySelectorAll('.mode-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          activateTrainerTab(tab.getAttribute('data-tab'), true);
        });
      });

      const FLATTEN_UNDO_KEY = 'ielts_flatten_undo_v1';
      const FLATTEN_CAP_KEY = 'ielts_flatten_cap_v1';

      function getSavedFlattenCap() {
        try {
          const n = Number(localStorage.getItem(FLATTEN_CAP_KEY) || 100);
          return (n >= 30 && n <= 300) ? Math.round(n) : 100;
        } catch (e) {
          return 100;
        }
      }

      function computeFlattenPlan(perDay = 100) {
        ensureTodayCounters();
        const cap = Math.max(30, Math.min(300, Math.round(Number(perDay) || 100)));
        const now = Date.now();
        const todayStartMs = getTodayStartMs(now);
        const todayEndMs = todayStartMs + DAY_MS;
        const windowEndMs = todayStartMs + 7 * DAY_MS;
        const todayNewSet = new Set(appState.todayNewIds || []);
        const todayRevSet = new Set(appState.todayReviewIds || []);
        const todayDoneCount = todayRevSet.size;
        const todayRemainingQuota = Math.max(0, cap - todayDoneCount);

        const pendingToday = [];
        const futurePool = [];
        const curFutureDayCounts = {};
        const occupied = {};

        for (const w of VOCAB_DATA) {
          const st = getWordStatus(w);
          if (st === 'new') continue;
          const isDoneToday = todayNewSet.has(w.id) || todayRevSet.has(w.id);
          const dueAt = getWordDueAt(w, now);
          if (!isDoneToday && dueAt < todayEndMs) {
            pendingToday.push({ w, st, stat: getWordStat(w), dueAt });
          } else if (dueAt < windowEndMs) {
            futurePool.push({ w, st, stat: getWordStat(w), dueAt });
            const effDay = Math.max(1, Math.floor((dueAt - todayStartMs) / DAY_MS));
            curFutureDayCounts[effDay] = (curFutureDayCounts[effDay] || 0) + 1;
          } else {
            const dd = Math.floor((dueAt - todayStartMs) / DAY_MS);
            occupied[dd] = (occupied[dd] || 0) + 1;
          }
        }

        const maxUpcomingDay = Object.values(curFutureDayCounts).reduce((m, c) => Math.max(m, c), 0);
        const needsRebalance = pendingToday.length > todayRemainingQuota || maxUpcomingDay > cap;

        const cmpPriority = (a, b) => {
          const sa = a.stat;
          const sb = b.stat;
          const pa = (a.st === 'starred' ? 0 : (a.st === 'forgotten' ? 1 : (sa.srsLevel <= 1 || sa.totalWrong > 0 ? 2 : 3)));
          const pb = (b.st === 'starred' ? 0 : (b.st === 'forgotten' ? 1 : (sb.srsLevel <= 1 || sb.totalWrong > 0 ? 2 : 3)));
          if (pa !== pb) return pa - pb;
          if (pa === 2) {
            return Number(sb.lastReviewedAt || 0) - Number(sa.lastReviewedAt || 0) || (a.dueAt - b.dueAt);
          }
          return a.dueAt - b.dueAt;
        };

        pendingToday.sort(cmpPriority);
        const todayKeepCount = Math.min(pendingToday.length, todayRemainingQuota);
        const keepToday = pendingToday.slice(0, todayKeepCount);
        const toScheduleFuture = [...pendingToday.slice(todayKeepCount), ...futurePool].sort(cmpPriority);

        const futureAssignments = [];
        const finalDayCounts = { 0: keepToday.length };
        let d = 1;
        let maxDay = 1;
        for (const item of toScheduleFuture) {
          while ((occupied[d] || 0) >= cap) d++;
          futureAssignments.push({ item, dayOffset: d });
          occupied[d] = (occupied[d] || 0) + 1;
          finalDayCounts[d] = (finalDayCounts[d] || 0) + 1;
          if (d > maxDay) maxDay = d;
        }
        const dayChips = [];
        for (let i = 0; i <= Math.min(maxDay, 14); i++) {
          const dt = new Date(todayStartMs + i * DAY_MS);
          const lbl = i === 0 ? '今天' : (i === 1 ? '明天' : (i === 2 ? '后天' : ((dt.getMonth() + 1) + '/' + dt.getDate())));
          const cnt = i === 0 ? keepToday.length : (occupied[i] || 0);
          dayChips.push({ i, lbl, cnt });
        }
        return { cap, now, todayStartMs, needsRebalance, keepToday, toScheduleFuture, futureAssignments, maxDay, dayChips };
      }

      function flattenOverdueBacklog(perDay = 100, silent = false) {
        const plan = computeFlattenPlan(perDay);
        if (!plan.needsRebalance) {
          if (!silent) showToast('当前每天到期词均不超过 ' + plan.cap + ' 词，无需展平！');
          return 0;
        }
        const { cap, now, todayStartMs, keepToday, toScheduleFuture, futureAssignments } = plan;
        try {
          const items = {};
          for (const it of keepToday) items[it.w.id] = Number(it.stat.nextReviewAt || 0);
          for (const it of toScheduleFuture) items[it.w.id] = Number(it.stat.nextReviewAt || 0);
          localStorage.setItem(FLATTEN_UNDO_KEY, JSON.stringify({ date: getTodayKey(), createdAt: now, items }));
          localStorage.setItem(FLATTEN_CAP_KEY, String(cap));
        } catch (e) {}

        if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
        for (const { w, stat } of keepToday) {
          stat.nextReviewAt = now - 1000;
          saveWordStat(w, stat);
          appState.statusMeta[w.id] = now;
        }
        for (const { item, dayOffset } of futureAssignments) {
          item.stat.nextReviewAt = todayStartMs + dayOffset * DAY_MS + 60000;
          saveWordStat(item.w, item.stat);
          appState.statusMeta[item.w.id] = now;
        }
        appState.backlogFlattenedAt = now;
        if (appState.dueReview) {
          appState.dueReview.queue = [];
          appState.dueReview.passedIds = [];
          appState.dueReview.missedIds = [];
          appState.dueReview.totalTarget = 0;
          appState.dueReview.qTypes = {};
          appState.dueReview.stage = keepToday.length === 0 ? 'done' : 'overview';
          appState.dueReview.updatedAt = now;
        }
        currentCard = null;
        cardSubmitted = false;
        refreshUndoFlattenBtn();
        markDirtyAndSync();
        updateKPIs();
        renderDailyPlanBar();
        renderDueSubBadge();
        if (typeof renderDueReviewUi === 'function' && vocabSubMode === 'due') renderDueReviewUi();
        showToast('✅ 展平完成：今天保留 ' + keepToday.length + ' 词，明天起 ' + toScheduleFuture.length + ' 词已压平至 ≤ ' + cap + ' 词/天！');
        return toScheduleFuture.length;
      }

      function renderFlattenPreview(perDay) {
        const box = document.getElementById('flattenPreviewBox');
        const btnOk = document.getElementById('btnFlattenConfirm');
        const chipsWrap = document.getElementById('flattenCapChips');
        if (!box) return;
        const plan = computeFlattenPlan(perDay);
        if (chipsWrap) {
          chipsWrap.querySelectorAll('[data-fcap]').forEach(c => {
            c.classList.toggle('active', Number(c.getAttribute('data-fcap')) === plan.cap);
          });
        }
        const chipsHtml = plan.dayChips.map(c => {
          const cls = c.cnt === 0 ? 'is-zero' : (c.cnt >= plan.cap ? 'is-full' : 'is-mid');
          return '<span class="fp-chip ' + cls + '">' + esc(c.lbl) + ' ' + c.cnt + '</span>';
        }).join('');
        box.innerHTML =
          '<div style="font-weight:800;color:var(--ink);">' +
            (plan.needsRebalance
              ? ('展平后：今天保留 ' + plan.keepToday.length + ' 词 · 明天起 ' + plan.toScheduleFuture.length + ' 词排至第 ' + plan.maxDay + ' 天（≤ ' + plan.cap + ' 词/天）')
              : ('✅ 当前每日到期词均已 ≤ ' + plan.cap + ' 词，无需展平')) +
          '</div>' +
          '<div class="flatten-preview-grid">' + chipsHtml + '</div>';
        if (btnOk) btnOk.disabled = !plan.needsRebalance;
      }

      function openFlattenModal() {
        const modal = document.getElementById('flattenModal');
        const inp = document.getElementById('flattenCapInput');
        if (!modal || !inp) return;
        const cap = getSavedFlattenCap();
        inp.value = String(cap);
        renderFlattenPreview(cap);
        modal.hidden = false;
      }

      function closeFlattenModal() {
        const modal = document.getElementById('flattenModal');
        if (modal) modal.hidden = true;
      }

      const flattenBtn = document.getElementById('btnFlattenBacklog');
      if (flattenBtn) {
        flattenBtn.addEventListener('click', openFlattenModal);
      }
      const flattenChips = document.getElementById('flattenCapChips');
      if (flattenChips) {
        flattenChips.querySelectorAll('[data-fcap]').forEach(btn => {
          btn.addEventListener('click', () => {
            const val = Number(btn.getAttribute('data-fcap')) || 100;
            const inp = document.getElementById('flattenCapInput');
            if (inp) inp.value = String(val);
            renderFlattenPreview(val);
          });
        });
      }
      const flattenInp = document.getElementById('flattenCapInput');
      if (flattenInp) {
        flattenInp.addEventListener('input', () => {
          renderFlattenPreview(Number(flattenInp.value) || 100);
        });
      }
      const flattenConfirmBtn = document.getElementById('btnFlattenConfirm');
      if (flattenConfirmBtn) {
        flattenConfirmBtn.addEventListener('click', () => {
          const inp = document.getElementById('flattenCapInput');
          const cap = Math.max(30, Math.min(300, Math.round(Number(inp && inp.value) || 100)));
          closeFlattenModal();
          flattenOverdueBacklog(cap, false);
        });
      }
      const flattenCancelBtn = document.getElementById('btnFlattenCancel');
      if (flattenCancelBtn) {
        flattenCancelBtn.addEventListener('click', closeFlattenModal);
      }
      const flattenModalEl = document.getElementById('flattenModal');
      if (flattenModalEl) {
        flattenModalEl.addEventListener('click', (e) => {
          if (e.target === flattenModalEl) closeFlattenModal();
        });
      }
      function loadFlattenUndo() {
        try {
          const raw = localStorage.getItem(FLATTEN_UNDO_KEY);
          if (!raw) return null;
          const obj = JSON.parse(raw);
          if (!obj || obj.date !== getTodayKey() || !obj.items || typeof obj.items !== 'object') return null;
          return obj;
        } catch (e) {
          return null;
        }
      }

      function refreshUndoFlattenBtn() {
        const btn = document.getElementById('btnUndoFlatten');
        if (!btn) return;
        btn.style.display = loadFlattenUndo() ? '' : 'none';
      }

      function undoLastFlatten() {
        const snap = loadFlattenUndo();
        if (!snap) {
          showToast('暂无可撤回的今日展平记录');
          refreshUndoFlattenBtn();
          return;
        }
        if (!confirm('确定撤回上次展平，恢复展平前的到期排期吗？')) return;
        const now = Date.now();
        if (!appState.statusMeta || typeof appState.statusMeta !== 'object') appState.statusMeta = {};
        for (const [id, prevNext] of Object.entries(snap.items)) {
          const w = wordById.get(id);
          if (!w) continue;
          const stat = getWordStat(w);
          stat.nextReviewAt = Number(prevNext || 0);
          saveWordStat(w, stat);
          appState.statusMeta[w.id] = now;
        }
        try { localStorage.removeItem(FLATTEN_UNDO_KEY); } catch (e) {}
        refreshUndoFlattenBtn();
        if (appState.dueReview) {
          appState.dueReview.queue = [];
          appState.dueReview.passedIds = [];
          appState.dueReview.missedIds = [];
          appState.dueReview.totalTarget = 0;
          appState.dueReview.qTypes = {};
          appState.dueReview.stage = 'overview';
          appState.dueReview.updatedAt = now;
        }
        currentCard = null;
        cardSubmitted = false;
        markDirtyAndSync();
        updateKPIs();
        renderDailyPlanBar();
        renderDueSubBadge();
        if (typeof renderDueReviewUi === 'function' && vocabSubMode === 'due') renderDueReviewUi();
        showToast('↩️ 已撤回上次展平并同步到云端！');
      }

      const undoFlattenBtn = document.getElementById('btnUndoFlatten');
      if (undoFlattenBtn) {
        undoFlattenBtn.addEventListener('click', () => {
          undoLastFlatten();
        });
      }
      refreshUndoFlattenBtn();

      const backupUpdBtn = document.getElementById('btnBackupCheckUpdate');
      if (backupUpdBtn) {
        backupUpdBtn.addEventListener('click', () => {
          const dockUpd = document.getElementById('appleCheckUpdateBtn');
          if (dockUpd) dockUpd.click();
          else if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistration().then(reg => {
              if (reg) reg.update().then(() => showToast('已检查最新版本'));
              else showToast('当前已是最新版本');
            }).catch(() => showToast('检查更新失败'));
          } else {
            showToast('当前已是最新版本');
          }
        });
      }

      // ================================================================
      // CAMBRIDGE REAL-AUDIO MISTAKE BLANK-FILL (2-POOL ZERO SPOILER)
      // ================================================================
      let cbDataset = null;
      let cbPool = 'mine'; // 'mine' | 'trap'
      let cbSpeed = 1.0;
      let cbCurrent = null;
      let cbRevealed = false;
      let cbQueue = [];
      let cbAudioEl = typeof Audio !== 'undefined' ? new Audio() : null;

      function getCbClearedSet() {
        if (!Array.isArray(appState.camBlankCleared)) appState.camBlankCleared = [];
        return new Set(appState.camBlankCleared);
      }

      function stopCamBlankAudio() {
        if (cbAudioEl) {
          try { cbAudioEl.pause(); cbAudioEl.currentTime = 0; } catch {}
        }
        const pb = document.getElementById('cbPlayBtn');
        if (pb) pb.classList.remove('is-playing');
      }

      function playCamBlankAudio(item) {
        if (!item || !cbAudioEl) return;
        stopCamBlankAudio();
        const url = './audio/clips/' + encodeURIComponent(item.id) + '.mp3';
        cbAudioEl.src = url;
        cbAudioEl.playbackRate = cbSpeed;
        const pb = document.getElementById('cbPlayBtn');
        if (pb) pb.classList.add('is-playing');
        cbAudioEl.onended = () => { if (pb) pb.classList.remove('is-playing'); };
        cbAudioEl.onerror = () => {
          if (pb) pb.classList.remove('is-playing');
          speakEnglishText(item.sentence, { rate: cbSpeed, repeat: 1 });
        };
        cbAudioEl.play().catch(() => {
          if (pb) pb.classList.remove('is-playing');
        });
      }

      function cbNorm(s) {
        return String(s || '').toLowerCase().trim().replace(/[^a-z0-9\s'-]/g, '').replace(/\s+/g, ' ');
      }

      function cbPoolItems(pool) {
        const items = (cbDataset && Array.isArray(cbDataset.items)) ? cbDataset.items : [];
        return items.filter(it => it.pool === pool);
      }

      function updateCbPoolCounts() {
        const cleared = getCbClearedSet();
        const mineAll = cbPoolItems('mine');
        const trapAll = cbPoolItems('trap');
        const mineLeft = mineAll.filter(x => !cleared.has(x.id)).length;
        const trapLeft = trapAll.filter(x => !cleared.has(x.id)).length;
        const cM = document.getElementById('cbCntMine');
        const cT = document.getElementById('cbCntTrap');
        if (cM) cM.textContent = mineLeft + '/' + mineAll.length;
        if (cT) cT.textContent = trapLeft + '/' + trapAll.length;
        document.querySelectorAll('#cbPoolBar .cb-pool-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-cbpool') === cbPool);
        });
      }

      function cbRandomRequeueOffset(len) {
        if (len <= 1) return len;
        const lo = Math.min(4, len);
        const hi = Math.min(9, len);
        return lo + Math.floor(Math.random() * (hi - lo + 1));
      }

      function rebuildCbQueue() {
        const cleared = getCbClearedSet();
        const chapters = (cbDataset && Array.isArray(cbDataset.completedChapters)) ? cbDataset.completedChapters : [];
        const chapterRank = new Map();
        chapters.forEach((ch, idx) => {
          chapterRank.set(String(ch || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase(), idx);
        });
        const all = cbPoolItems(cbPool);
        const indexed = all
          .map((item, origIdx) => {
            const normSrc = String(item.source || item.audioKey || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().replace(/\.\d+$/, '');
            return { item, origIdx, chIdx: chapterRank.has(normSrc) ? chapterRank.get(normSrc) : -1 };
          })
          .filter(x => !cleared.has(x.item.id));
        indexed.sort((a, b) => {
          const da = String(a.item.addedAt || '');
          const db = String(b.item.addedAt || '');
          if (da !== db) return db.localeCompare(da);
          if (a.chIdx !== b.chIdx) return b.chIdx - a.chIdx;
          return a.origIdx - b.origIdx;
        });
        cbQueue = indexed.map(x => x.item);
      }

      function renderCbSentenceWithBlanks(item, revealed, answers) {
        let html = esc(item.sentence);
        const blanks = item.blanks || [];
        blanks.forEach((b, idx) => {
          const escapedB = esc(b).replace(/[.*+?^\\$\\{\\}()|[\\]\\\\]/g, '\\\\$&');
          const re = new RegExp('\\b' + escapedB + '\\b', 'i');
          const val = answers && answers[idx] != null ? answers[idx] : '';
          const ok = revealed && cbNorm(val) === cbNorm(b);
          const cls = revealed ? (ok ? ' is-ok' : ' is-err') : '';
          const widthCh = Math.max(6, b.length + 2);
          const inputHtml = '<input type="text" class="cb-blank-input' + cls + '" data-cbidx="' + idx + '" value="' + esc(revealed ? (ok ? val : val || '') : val) + '" placeholder="' + (idx + 1) + '" style="width:' + widthCh + 'ch;" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"' + (revealed ? ' readonly' : '') + ' />';
          if (re.test(html)) html = html.replace(re, inputHtml);
          else html += ' ' + inputHtml;
        });
        return html;
      }

      function renderCbCard(autoPlay) {
        updateCbPoolCounts();
        const card = document.getElementById('cbCard');
        if (!card) return;
        if (!cbDataset || !(cbDataset.items || []).length) {
          card.innerHTML = '<div class="cb-done-box">暂无已裁切的错句数据，请先在电脑运行 <code>clip-listening-mistakes.mjs</code>。</div>';
          return;
        }
        if (!cbCurrent) {
          if (!cbQueue.length) rebuildCbQueue();
          cbCurrent = cbQueue[0] || null;
        }
        if (!cbCurrent) {
          const trapAll = cbPoolItems('trap');
          const cleared = getCbClearedSet();
          const trapLeft = trapAll.filter(x => !cleared.has(x.id)).length;
          if (cbPool === 'mine') {
            card.innerHTML =
              '<div class="cb-done-box">' +
                '<div style="font-size:20px;font-weight:900;color:var(--emerald);margin-bottom:8px;">🎉 我的错句已全部清零！</div>' +
                '<div style="font-size:13.5px;color:var(--muted);margin-bottom:16px;">已完成章节：' + esc((cbDataset.completedChapters || []).join(' / ')) + '</div>' +
                '<div class="btn-row" style="justify-content:center;gap:8px;">' +
                  (trapLeft > 0 ? '<button type="button" class="btn btn-primary" id="cbGoTrapBtn">继续刷同篇易错 (' + trapLeft + '句) →</button>' : '') +
                  '<button type="button" class="btn" id="cbResetPoolBtn">↺ 重新刷一遍</button>' +
                '</div>' +
              '</div>';
            const gt = document.getElementById('cbGoTrapBtn');
            if (gt) gt.addEventListener('click', () => { cbPool = 'trap'; cbCurrent = null; cbRevealed = false; rebuildCbQueue(); renderCbCard(true); });
          } else {
            card.innerHTML =
              '<div class="cb-done-box">' +
                '<div style="font-size:20px;font-weight:900;color:var(--emerald);margin-bottom:8px;">🏆 同篇易错也全部通关！</div>' +
                '<div class="btn-row" style="justify-content:center;gap:8px;">' +
                  '<button type="button" class="btn" id="cbResetPoolBtn">↺ 重新刷一遍</button>' +
                '</div>' +
              '</div>';
          }
          const rb = document.getElementById('cbResetPoolBtn');
          if (rb) rb.addEventListener('click', () => {
            const ids = new Set(cbPoolItems(cbPool).map(x => x.id));
            appState.camBlankCleared = (appState.camBlankCleared || []).filter(id => !ids.has(id));
            appState.camBlankResetAt = Date.now();
            markDirtyAndSync();
            cbCurrent = null; cbRevealed = false; rebuildCbQueue(); renderCbCard(true);
          });
          return;
        }

        const item = cbCurrent;
        const total = cbPoolItems(cbPool).length;
        const done = total - cbQueue.length;
        card.innerHTML =
          '<div class="cb-head">' +
            '<span class="status-badge st-new">' + esc(item.source) + ' · 真题原声</span>' +
            '<span class="queue-info">已清 ' + done + '/' + total + ' · 余 ' + cbQueue.length + '</span>' +
          '</div>' +
          '<div class="cb-audio-bar">' +
            '<button type="button" class="cb-play-btn" id="cbPlayBtn">🔊 播放真题原声</button>' +
            '<div class="cb-speed-group">' +
              [0.8, 1.0, 1.15].map(sp => '<button type="button" class="chip-btn speed-pill' + (cbSpeed === sp ? ' active' : '') + '" data-cbspeed="' + sp + '">' + sp + 'x</button>').join('') +
            '</div>' +
          '</div>' +
          '<div class="cb-sent">' + renderCbSentenceWithBlanks(item, false, null) + '</div>' +
          '<div class="btn-row" id="cbPreRow">' +
            '<button type="button" class="btn btn-primary" id="cbSubmitBtn">核对 (Enter)</button>' +
            '<button type="button" class="btn" id="cbSkipBtn">不会 / 看答案</button>' +
          '</div>' +
          '<div id="cbRevealSlot"></div>';

        const inputs = Array.from(card.querySelectorAll('.cb-blank-input'));
        document.getElementById('cbPlayBtn').addEventListener('click', () => playCamBlankAudio(item));
        card.querySelectorAll('[data-cbspeed]').forEach(btn => {
          btn.addEventListener('click', () => {
            cbSpeed = Number(btn.getAttribute('data-cbspeed')) || 1.0;
            card.querySelectorAll('[data-cbspeed]').forEach(b => b.classList.toggle('active', b === btn));
            playCamBlankAudio(item);
          });
        });

        function submitCb(forceSkip) {
          if (cbRevealed) { advanceCb(); return; }
          cbRevealed = true;
          const userVals = inputs.map(inp => inp.value.trim());
          const results = (item.blanks || []).map((b, i) => !forceSkip && cbNorm(userVals[i]) === cbNorm(b));
          const allOk = results.length > 0 && results.every(Boolean);
          inputs.forEach((inp, i) => {
            inp.readOnly = true;
            inp.classList.add(results[i] ? 'is-ok' : 'is-err');
          });
          document.getElementById('cbPreRow').classList.add('hidden');
          const diffHtml = (item.blanks || []).map((b, i) =>
            results[i]
              ? '<span class="cb-ans-pill ok">✓ ' + esc(b) + '</span>'
              : '<span class="cb-ans-pill err">✗ ' + esc(userVals[i] || '空') + ' → ' + esc(b) + '</span>'
          ).join('');
          const slot = document.getElementById('cbRevealSlot');
          slot.innerHTML =
            '<div class="cb-reveal">' +
              '<div class="cb-diff-row">' + diffHtml + '</div>' +
              '<div class="cb-zh">' + esc(item.zh || '') + '</div>' +
              (item.reason ? '<div class="cb-reason">🎯 错因：' + esc(item.reason) + '</div>' : '') +
              '<div class="btn-row" style="margin-top:4px;">' +
                '<button type="button" class="btn" id="cbReplayBtn">🔊 重听原声</button>' +
                '<button type="button" class="btn" id="cbRequeueBtn">🔄 稍后回炉</button>' +
                '<button type="button" class="btn btn-primary" id="cbNextBtn" style="margin-left:auto;">下一句 (Enter) →</button>' +
              '</div>' +
            '</div>';
          if (allOk) {
            if (!Array.isArray(appState.camBlankCleared)) appState.camBlankCleared = [];
            if (!appState.camBlankCleared.includes(item.id)) appState.camBlankCleared.push(item.id);
            cbQueue = cbQueue.filter(x => x.id !== item.id);
            markDirtyAndSync();
            updateCbPoolCounts();
          } else {
            // Re-queue randomly 4–9 items later to avoid short-term echo memory
            cbQueue = cbQueue.filter(x => x.id !== item.id);
            cbQueue.splice(cbRandomRequeueOffset(cbQueue.length), 0, item);
          }
          document.getElementById('cbReplayBtn').addEventListener('click', () => playCamBlankAudio(item));
          document.getElementById('cbRequeueBtn').addEventListener('click', () => {
            appState.camBlankCleared = (appState.camBlankCleared || []).filter(id => id !== item.id);
            appState.camBlankResetAt = Date.now();
            if (!cbQueue.some(x => x.id === item.id)) cbQueue.splice(cbRandomRequeueOffset(cbQueue.length), 0, item);
            markDirtyAndSync();
            advanceCb();
          });
          document.getElementById('cbNextBtn').addEventListener('click', advanceCb);
          document.getElementById('cbNextBtn').focus();
        }

        function advanceCb() {
          stopCamBlankAudio();
          cbRevealed = false;
          cbCurrent = cbQueue[0] || null;
          renderCbCard(true);
        }

        document.getElementById('cbSubmitBtn').addEventListener('click', () => submitCb(false));
        document.getElementById('cbSkipBtn').addEventListener('click', () => submitCb(true));
        inputs.forEach((inp, idx) => {
          inp.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submitCb(false);
            } else if ((e.key === ' ' && !item.blanks[idx].includes(' ')) && inputs[idx + 1]) {
              e.preventDefault();
              inputs[idx + 1].focus();
            }
          });
        });
        if (inputs[0]) inputs[0].focus();
        if (autoPlay) playCamBlankAudio(item);
      }

      function initCamBlankPane() {
        document.querySelectorAll('#cbPoolBar .cb-pool-btn').forEach(btn => {
          if (btn._cbBound) return;
          btn._cbBound = true;
          btn.addEventListener('click', () => {
            cbPool = btn.getAttribute('data-cbpool') || 'mine';
            cbCurrent = null; cbRevealed = false;
            rebuildCbQueue();
            renderCbCard(true);
          });
        });
        if (cbDataset) { renderCbCard(false); return; }
        fetch('./data/listening-mistake-drills.json', { cache: 'no-cache' })
          .then(r => r.json())
          .then(data => {
            cbDataset = data || { completedChapters: [], items: [] };
            rebuildCbQueue();
            renderCbCard(false);
          })
          .catch(() => {
            const card = document.getElementById('cbCard');
            if (card) card.innerHTML = '<div class="cb-done-box">无法加载错句库，请检查网络或刷新重试。</div>';
          });
      }

      function refreshCamBlankAfterSync() {
        updateCbPoolCounts();
        if (!cbDataset) return;
        rebuildCbQueue();
        if (activeTab === 'listening' && !cbRevealed && (!cbCurrent || getCbClearedSet().has(cbCurrent.id))) {
          cbCurrent = cbQueue[0] || null;
          renderCbCard(false);
        }
      }

      // ================================================================
      // READING MISTAKE RE-DO (FULL PARAGRAPH + GREEN/RED HIGHLIGHT)
      // ================================================================
      let rmDataset = null;
      let rmQueue = [];
      let rmCurrent = null;
      let rmRevealed = false;

      function getRmClearedSet() {
        if (!Array.isArray(appState.readingMistakeCleared)) appState.readingMistakeCleared = [];
        return new Set(appState.readingMistakeCleared);
      }

      function rmNorm(s) {
        return String(s || '').toLowerCase().trim().replace(/[^a-z0-9\s'-]/g, '').replace(/\s+/g, ' ');
      }

      function updateRmCount() {
        const items = (rmDataset && Array.isArray(rmDataset.items)) ? rmDataset.items : [];
        const cleared = getRmClearedSet();
        const left = items.filter(x => !cleared.has(x.id)).length;
        const el = document.getElementById('rmCntLeft');
        if (el) el.textContent = left + '/' + items.length;
      }

      function rebuildRmQueue() {
        const cleared = getRmClearedSet();
        const items = (rmDataset && Array.isArray(rmDataset.items)) ? rmDataset.items : [];
        const passages = (rmDataset && Array.isArray(rmDataset.completedPassages)) ? rmDataset.completedPassages : [];
        const rank = new Map();
        passages.forEach((p, idx) => rank.set(String(p || '').toUpperCase(), idx));
        const indexed = items
          .map((item, origIdx) => ({ item, origIdx, pIdx: rank.has(String(item.code || '').toUpperCase()) ? rank.get(String(item.code || '').toUpperCase()) : -1 }))
          .filter(x => !cleared.has(x.item.id));
        indexed.sort((a, b) => {
          const da = String(a.item.addedAt || '');
          const db = String(b.item.addedAt || '');
          if (da !== db) return db.localeCompare(da);
          if (a.pIdx !== b.pIdx) return b.pIdx - a.pIdx;
          return a.origIdx - b.origIdx;
        });
        rmQueue = indexed.map(x => x.item);
      }

      function highlightSentenceInPara(paraText, ansSent, wrongSent) {
        let html = esc(paraText || '');
        const wrapMatch = (target, cls) => {
          if (!target) return;
          const clean = String(target).replace(/\s+/g, ' ').trim();
          if (clean.length < 18) return;
          const key = clean.slice(0, Math.min(48, clean.length));
          const escKey = esc(key);
          const idx = html.toLowerCase().indexOf(escKey.toLowerCase());
          if (idx === -1) return;
          const endDot = html.indexOf('.', idx + escKey.length);
          const end = endDot !== -1 ? Math.min(html.length, endDot + 1) : Math.min(html.length, idx + esc(clean).length);
          html = html.slice(0, idx) + '<mark class="' + cls + '">' + html.slice(idx, end) + '</mark>' + html.slice(end);
        };
        if (wrongSent && wrongSent !== ansSent && rmNorm(wrongSent).slice(0, 28) !== rmNorm(ansSent).slice(0, 28)) {
          wrapMatch(wrongSent, 'rm-hl-err');
        }
        wrapMatch(ansSent, 'rm-hl-ok');
        return html;
      }

      function renderRmCard() {
        updateRmCount();
        const card = document.getElementById('rmCard');
        if (!card) return;
        if (!rmDataset || !(rmDataset.items || []).length) {
          card.innerHTML = '<div class="cb-done-box">暂无飞书阅读错题数据，请先运行 <code>sync-reading-mistakes.mjs</code>。</div>';
          return;
        }
        if (!rmCurrent) {
          if (!rmQueue.length) rebuildRmQueue();
          rmCurrent = rmQueue[0] || null;
        }
        if (!rmCurrent) {
          card.innerHTML =
            '<div class="cb-done-box">' +
              '<div style="font-size:20px;font-weight:900;color:var(--emerald);margin-bottom:8px;">🎉 阅读错题已全部清零！</div>' +
              '<div style="font-size:13.5px;color:var(--muted);margin-bottom:16px;">已覆盖篇目：' + esc((rmDataset.completedPassages || []).join(' / ')) + '</div>' +
              '<button type="button" class="btn btn-primary" id="rmResetBtn">↺ 重新刷一遍</button>' +
            '</div>';
          const rb = document.getElementById('rmResetBtn');
          if (rb) rb.addEventListener('click', () => {
            appState.readingMistakeCleared = [];
            appState.readingMistakeResetAt = Date.now();
            markDirtyAndSync();
            rmCurrent = null; rmRevealed = false; rebuildRmQueue(); renderRmCard();
          });
          return;
        }
        const item = rmCurrent;
        const total = rmDataset.items.length;
        const done = total - rmQueue.length;
        const typeLabel = item.type === 'tfng' ? 'T/F/NG' : (item.type === 'ynng' ? 'Y/N/NG' : (item.type === 'heading' ? '标题匹配' : '填空'));
        let inputHtml = '';
        if (item.type === 'tfng' || item.type === 'ynng') {
          const opts = item.type === 'ynng' ? ['YES', 'NO', 'NOT GIVEN'] : ['TRUE', 'FALSE', 'NOT GIVEN'];
          inputHtml = '<div class="rm-opts" id="rmOptRow">' + opts.map(o => '<button type="button" class="rm-opt-btn" data-rmopt="' + o + '">' + o + '</button>').join('') + '</div>';
        } else {
          inputHtml =
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<input type="text" id="rmFillInput" class="answer-input" style="flex:1 1 200px;" placeholder="' + (item.type === 'heading' ? '输入标题字母（如 G）...' : '输入原文答案词 (Enter 提交)...') + '" autocomplete="off" autocapitalize="off" spellcheck="false" />' +
              '<button type="button" class="btn btn-primary" id="rmSubmitBtn">核对</button>' +
              '<button type="button" class="btn" id="rmSkipBtn">看解析</button>' +
            '</div>';
        }
        card.innerHTML =
          '<div class="cb-head">' +
            '<span class="status-badge st-new">' + esc(item.source + ' · ' + item.qNum + ' · ' + typeLabel) + '</span>' +
            '<span class="queue-info">已清 ' + done + '/' + total + ' · 余 ' + rmQueue.length + '</span>' +
          '</div>' +
          '<div class="rm-para" id="rmParaBox">' + esc(item.paragraph || '') + '</div>' +
          '<div class="rm-qbox">' +
            '<div class="rm-qtext">' + esc(item.question) + '</div>' +
            '<div id="rmInputZone">' + inputHtml + '</div>' +
          '</div>' +
          '<div id="rmRevealSlot"></div>';

        function revealRm(userVal, forceSkip) {
          if (rmRevealed) { advanceRm(); return; }
          rmRevealed = true;
          const nu = rmNorm(userVal);
          const ok = !forceSkip && (item.accepted || []).some(a => rmNorm(a) === nu);
          const paraBox = document.getElementById('rmParaBox');
          if (paraBox) paraBox.innerHTML = highlightSentenceInPara(item.paragraph, item.answerSentence, item.wrongSentence);
          const fillEl = document.getElementById('rmFillInput');
          if (fillEl) fillEl.disabled = true;
          document.querySelectorAll('#rmOptRow .rm-opt-btn').forEach(b => {
            b.disabled = true;
            const val = b.getAttribute('data-rmopt');
            if ((item.accepted || []).some(a => rmNorm(a) === rmNorm(val))) b.classList.add('is-ok');
            else if (rmNorm(val) === nu && !ok) b.classList.add('is-err');
          });
          const slot = document.getElementById('rmRevealSlot');
          slot.innerHTML =
            '<div class="cb-reveal">' +
              '<div class="cb-diff-row">' +
                (ok
                  ? '<span class="cb-ans-pill ok">✓ 答对了：' + esc(item.displayAnswer) + '</span>'
                  : '<span class="cb-ans-pill err">✗ 你的作答：' + esc(userVal || '跳过') + ' → 正确：' + esc(item.displayAnswer) + '</span>') +
                (item.userPrevAnswer ? '<span style="font-size:12px;color:var(--muted);">（上次错写：' + esc(item.userPrevAnswer) + '）</span>' : '') +
              '</div>' +
              (item.synonyms ? '<div class="rm-meta-box is-syn"><strong>🔀 同义替换：</strong>' + esc(item.synonyms) + '</div>' : '') +
              (item.locCompare ? '<div class="rm-meta-box is-loc"><strong>📍 定位对照：</strong>' + esc(item.locCompare) + '</div>' : '') +
              (item.analysis ? '<div class="rm-meta-box"><strong>💡 深度解析：</strong>' + esc(item.analysis) + '</div>' : '') +
              (item.originZh ? '<div class="cb-zh"><strong>原文译文：</strong>' + esc(item.originZh) + '</div>' : '') +
              '<div class="btn-row" style="margin-top:4px;">' +
                '<button type="button" class="btn" id="rmRequeueBtn">🔄 稍后回炉</button>' +
                '<button type="button" class="btn btn-primary" id="rmNextBtn" style="margin-left:auto;">下一题 (Enter) →</button>' +
              '</div>' +
            '</div>';
          if (ok) {
            if (!Array.isArray(appState.readingMistakeCleared)) appState.readingMistakeCleared = [];
            if (!appState.readingMistakeCleared.includes(item.id)) appState.readingMistakeCleared.push(item.id);
            rmQueue = rmQueue.filter(x => x.id !== item.id);
            markDirtyAndSync();
            updateRmCount();
          } else {
            rmQueue = rmQueue.filter(x => x.id !== item.id);
            rmQueue.splice(cbRandomRequeueOffset(rmQueue.length), 0, item);
          }
          document.getElementById('rmRequeueBtn').addEventListener('click', () => {
            appState.readingMistakeCleared = (appState.readingMistakeCleared || []).filter(id => id !== item.id);
            appState.readingMistakeResetAt = Date.now();
            if (!rmQueue.some(x => x.id === item.id)) rmQueue.splice(cbRandomRequeueOffset(rmQueue.length), 0, item);
            markDirtyAndSync();
            advanceRm();
          });
          document.getElementById('rmNextBtn').addEventListener('click', advanceRm);
          document.getElementById('rmNextBtn').focus();
        }

        function advanceRm() {
          rmRevealed = false;
          rmCurrent = rmQueue[0] || null;
          renderRmCard();
        }

        document.querySelectorAll('#rmOptRow .rm-opt-btn').forEach(b => {
          b.addEventListener('click', () => revealRm(b.getAttribute('data-rmopt'), false));
        });
        const sb = document.getElementById('rmSubmitBtn');
        const sk = document.getElementById('rmSkipBtn');
        const fi = document.getElementById('rmFillInput');
        if (sb) sb.addEventListener('click', () => revealRm(fi ? fi.value.trim() : '', false));
        if (sk) sk.addEventListener('click', () => revealRm('', true));
        if (fi) {
          fi.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); revealRm(fi.value.trim(), false); } });
          fi.focus();
        }
      }

      function initReadingMistakePane() {
        document.querySelectorAll('#rmSubBar .cb-pool-btn').forEach(btn => {
          if (btn._rmBound) return;
          btn._rmBound = true;
          btn.addEventListener('click', () => {
            const sub = btn.getAttribute('data-rmsub');
            if (sub === 'paraphrase') activateTrainerTab('paraphrase', false);
            else activateTrainerTab('reading', true);
          });
        });
        if (rmDataset) { renderRmCard(); return; }
        fetch('./data/reading-mistake-drills.json', { cache: 'no-cache' })
          .then(r => r.json())
          .then(data => {
            rmDataset = data || { completedPassages: [], items: [] };
            rebuildRmQueue();
            renderRmCard();
          })
          .catch(() => {
            const card = document.getElementById('rmCard');
            if (card) card.innerHTML = '<div class="cb-done-box">无法加载阅读错题库，请检查网络或刷新重试。</div>';
          });
      }

      function refreshReadingMistakeAfterSync() {
        updateRmCount();
        if (!rmDataset) return;
        rebuildRmQueue();
        if (activeTab === 'reading' && !rmRevealed && (!rmCurrent || getRmClearedSet().has(rmCurrent.id))) {
          rmCurrent = rmQueue[0] || null;
          renderRmCard();
        }
      }

      window.addEventListener('hashchange', () => {
        const h = (location.hash || '').replace(/^#/, '');
        if (h === 'vocab' || h === 'listening' || h === 'reading' || h === 'paraphrase') {
          activateTrainerTab(h, false);
        }
      });
      setTimeout(() => {
        const h = (location.hash || '').replace(/^#/, '');
        if (h === 'listening' || h === 'reading' || h === 'paraphrase') activateTrainerTab(h, false);
        else activateTrainerTab('vocab', false);
      }, 0);

      // ================================================================
      // MODULE 1C: CONTEXTUAL MICRO-READING LAB (PASSAGES & WEAK FEED)
      // ================================================================
      let readingSubMode = 'passages'; // 'passages' | 'myfeed'
      let currentPassageIdx = 0;
      let readingShowZh = false;
      let expandedSentZh = new Set();
      let readingQuestionAnswers = {}; // qIdx -> optIdx
      let feedSource = 'notebook'; // 'notebook' | 'weak' | 'cold'
      let feedHideZh = false;
      let currentRenderedSentencePlainTexts = [];
      let currentRenderedSentenceZhTexts = [];
      let peekReqSeq = 0;

      // Post-reading Back-Translation (Chinese -> English) state
      let btOpen = false;
      let btShowAll = false;
      let btActivePos = 0;
      let btDrafts = {};
      let btRevealed = new Set();
      let btHints = new Set();
      let btAiReviews = {};
      let btGradingIdx = -1;
      let btSaveTimer = null;
      let activePeekSentIdx = -1;

      function loadPassageBtRecord(passageId) {
        const recs = (appState.readingStats && appState.readingStats.backTransRecords) || {};
        const rec = recs[passageId];
        btDrafts = (rec && rec.drafts && typeof rec.drafts === 'object') ? { ...rec.drafts } : {};
        btAiReviews = (rec && rec.reviews && typeof rec.reviews === 'object') ? { ...rec.reviews } : {};
        btRevealed = new Set(Object.keys(btAiReviews).map(k => Number(k)).filter(Number.isFinite));
      }

      function persistPassageBtState(p) {
        if (!p || !p.id) return;
        if (!appState.readingStats) appState.readingStats = { readIds: [], savedPassages: [], backTransRecords: {} };
        if (!appState.readingStats.backTransRecords || typeof appState.readingStats.backTransRecords !== 'object') {
          appState.readingStats.backTransRecords = {};
        }
        const cleanDrafts = {};
        for (const [k, v] of Object.entries(btDrafts || {})) {
          if (String(v || '').trim()) cleanDrafts[k] = String(v);
        }
        const cleanReviews = {};
        for (const [k, v] of Object.entries(btAiReviews || {})) {
          if (v && typeof v === 'object' && v.score !== '⚠️ 批改请求失败') cleanReviews[k] = v;
        }
        if (!Object.keys(cleanDrafts).length && !Object.keys(cleanReviews).length) {
          delete appState.readingStats.backTransRecords[p.id];
        } else {
          appState.readingStats.backTransRecords[p.id] = {
            title: p.title || p.topic || '阅读练习',
            updatedAt: Date.now(),
            drafts: cleanDrafts,
            reviews: cleanReviews
          };
          const entries = Object.entries(appState.readingStats.backTransRecords)
            .sort((a, b) => Number((b[1] && b[1].updatedAt) || 0) - Number((a[1] && a[1].updatedAt) || 0))
            .slice(0, 15);
          appState.readingStats.backTransRecords = Object.fromEntries(entries);
        }
        markDirtyAndSync();
        renderBtUpgradeDrawer();
      }

      function getSavedBtUpgradesList() {
        const recs = (appState.readingStats && appState.readingStats.backTransRecords) || {};
        const items = [];
        for (const [pid, rec] of Object.entries(recs)) {
          if (!rec || typeof rec !== 'object' || !rec.reviews) continue;
          for (const [sIdx, rv] of Object.entries(rec.reviews)) {
            if (!rv || typeof rv !== 'object' || (!rv.upgraded && !rv.verdict)) continue;
            items.push({
              pid,
              sIdx,
              title: rec.title || '阅读回译',
              zh: rv.zh || '',
              userEn: rv.userEn || (rec.drafts && rec.drafts[sIdx]) || '',
              refEn: rv.refEn || '',
              score: rv.score || '已批改',
              verdict: rv.verdict || '',
              fixes: rv.fixes || '',
              upgraded: rv.upgraded || '',
              savedAt: Number(rv.savedAt || rec.updatedAt || 0)
            });
          }
        }
        items.sort((a, b) => b.savedAt - a.savedAt);
        return items;
      }

      function renderBtUpgradeDrawer() {
        const cntEl = document.getElementById('btSavedCount');
        const listEl = document.getElementById('btUpgradeList');
        const items = getSavedBtUpgradesList();
        if (cntEl) cntEl.textContent = items.length;
        if (!listEl) return;
        if (!items.length) {
          listEl.innerHTML = '<div style="padding:10px;color:var(--muted);font-size:13px;">暂无已保存的回译点评；在短文底部点「✍️ 读后汉译英 → 🤖 AI 考官批改」后，升级金句与草稿会自动保存在此并三端同步。</div>';
          return;
        }
        listEl.innerHTML = items.map(it => {
          return '<div class="mini-row" style="align-items:flex-start;">' +
            '<div style="min-width:0;flex:1;">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">' +
                '<span class="date-badge">' + esc(it.title) + '</span>' +
                '<span class="status-badge st-mastered">' + esc(it.score) + '</span>' +
              '</div>' +
              (it.zh ? '<div style="font-size:12.5px;color:var(--muted);margin-bottom:2px;">🇨🇳 ' + esc(it.zh) + '</div>' : '') +
              (it.userEn ? '<div style="font-size:12.5px;color:var(--ink-2);margin-bottom:2px;">✍️ 我的试译：' + esc(it.userEn) + '</div>' : '') +
              (it.upgraded ? '<div style="font-size:13.5px;font-weight:700;color:var(--cobalt);font-family:var(--font-serif);">⭐ 7.5+ 升级：' + esc(it.upgraded) + '</div>' : '') +
              (it.fixes ? '<div style="font-size:12px;color:var(--ink-2);margin-top:2px;">💡 ' + esc(it.fixes) + '</div>' : '') +
            '</div>' +
            '<div style="display:flex;gap:5px;flex-shrink:0;">' +
              (it.upgraded ? '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(it.upgraded) + '" style="min-height:28px;padding:2px 8px;font-size:12px;">🔊</button>' : '') +
              '<button type="button" class="btn btn-sm" data-btdel-pid="' + esc(it.pid) + '" data-btdel-sidx="' + esc(it.sIdx) + '" title="删除此条">✕</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }

      function resetPassageSessionState() {
        expandedSentZh = new Set();
        readingQuestionAnswers = {};
        btOpen = false;
        btShowAll = false;
        btActivePos = 0;
        btGradingIdx = -1;
        clearTimeout(btSaveTimer);
        loadPassageBtRecord((getCurrentPassage() || {}).id);
        closeReadingPeekCard();
      }

      const EXT_DICT_CACHE_KEY = 'ielts_ext_dict_cache_v3';
      let extDictCache = {};
      try {
        const rawDict = localStorage.getItem(EXT_DICT_CACHE_KEY);
        if (rawDict) {
          const parsedDict = JSON.parse(rawDict);
          if (parsedDict && typeof parsedDict === 'object') extDictCache = parsedDict;
        }
      } catch (e) {}

      function makeExtDictCacheKey(word, sentenceText) {
        const normWord = String(word || '').trim().toLowerCase();
        const normSent = String(sentenceText || '').trim().replace(/\s+/g, ' ').toLowerCase();
        if (!normSent) return normWord;
        let h = 2166136261;
        for (let i = 0; i < normSent.length; i++) {
          h ^= normSent.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return normWord + '::' + (h >>> 0).toString(36);
      }

      function saveExtDictCache() {
        try {
          const keys = Object.keys(extDictCache);
          if (keys.length > 400) {
            for (let i = 0; i < keys.length - 400; i++) delete extDictCache[keys[i]];
          }
          localStorage.setItem(EXT_DICT_CACHE_KEY, JSON.stringify(extDictCache));
        } catch (e) {}
      }

      const irregularToBase = new Map();
      for (const baseKey of Object.keys(IRREGULAR_FORMS)) {
        for (const form of IRREGULAR_FORMS[baseKey]) {
          irregularToBase.set(String(form).toLowerCase(), baseKey);
        }
      }

      function resolveVocabWord(rawWord, canonHint) {
        if (canonHint) {
          const c = String(canonHint).toLowerCase().trim();
          if (wordByLower.has(c)) return wordByLower.get(c);
        }
        const low = String(rawWord || '').toLowerCase().trim().replace(/^[^a-z]+|[^a-z]+$/g, '');
        if (!low) return null;
        if (wordByLower.has(low)) return wordByLower.get(low);
        const irr = irregularToBase.get(low);
        if (irr && wordByLower.has(irr)) return wordByLower.get(irr);

        const cands = [];
        if (low.endsWith('ies') && low.length > 4) cands.push(low.slice(0, -3) + 'y');
        if (low.endsWith('es') && low.length > 3) cands.push(low.slice(0, -2));
        if (low.endsWith('s') && low.length > 3) cands.push(low.slice(0, -1));
        if (low.endsWith('ied') && low.length > 4) cands.push(low.slice(0, -3) + 'y');
        if (low.endsWith('ed') && low.length > 3) {
          cands.push(low.slice(0, -2));
          cands.push(low.slice(0, -1));
          const stem = low.slice(0, -2);
          if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
            cands.push(stem.slice(0, -1));
          }
        }
        if (low.endsWith('ing') && low.length > 4) {
          const stem = low.slice(0, -3);
          cands.push(stem);
          cands.push(stem + 'e');
          if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
            cands.push(stem.slice(0, -1));
          }
        }
        if (low.endsWith('ly') && low.length > 4) {
          cands.push(low.slice(0, -2));
          if (low.endsWith('ily')) cands.push(low.slice(0, -3) + 'y');
        }
        if (low.endsWith('er') && low.length > 4) {
          cands.push(low.slice(0, -2));
          cands.push(low.slice(0, -1));
        }
        if (low.endsWith('est') && low.length > 5) {
          cands.push(low.slice(0, -3));
          cands.push(low.slice(0, -2));
        }
        for (const cand of cands) {
          if (wordByLower.has(cand)) return wordByLower.get(cand);
        }
        return null;
      }

      function setReadingSubMode(sub) {
        readingSubMode = (sub === 'myfeed' || sub === 'rvocab') ? sub : 'passages';
        document.querySelectorAll('#readingSubBar [data-rsub]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-rsub') === readingSubMode);
        });
        const navWrap = document.getElementById('readingPassageNavWrap');
        if (navWrap) navWrap.classList.toggle('hidden', readingSubMode !== 'passages');
        document.getElementById('readingPassagesPane').classList.toggle('hidden', readingSubMode !== 'passages');
        document.getElementById('readingFeedPane').classList.toggle('hidden', readingSubMode !== 'myfeed');
        const rvPane = document.getElementById('readingVocabPane');
        if (rvPane) rvPane.classList.toggle('hidden', readingSubMode !== 'rvocab');
        if (readingSubMode === 'myfeed') renderReadingFeed();
        else if (readingSubMode === 'rvocab') renderReadingVocabPane();
        else {
          renderReadingNav();
          renderReadingPassage();
        }
      }

      document.getElementById('readingSubBar').addEventListener('click', e => {
        const btn = e.target.closest('[data-rsub]');
        if (!btn) return;
        setReadingSubMode(btn.getAttribute('data-rsub'));
      });

      function getAllReadingPassages() {
        const saved = (appState.readingStats && Array.isArray(appState.readingStats.savedPassages))
          ? appState.readingStats.savedPassages
          : [];
        return [...saved, ...READING_PASSAGES];
      }

      function getCurrentPassage() {
        const all = getAllReadingPassages();
        if (currentPassageIdx >= all.length) currentPassageIdx = 0;
        if (currentPassageIdx < 0) currentPassageIdx = 0;
        return all[currentPassageIdx] || READING_PASSAGES[0];
      }

      function renderReadingNav() {
        const sel = document.getElementById('readingPassageSelect');
        const all = getAllReadingPassages();
        if (currentPassageIdx >= all.length) currentPassageIdx = 0;
        const readSet = new Set((appState.readingStats && appState.readingStats.readIds) || []);
        if (sel) {
          sel.innerHTML = all.map((p, idx) => {
            const isRead = readSet.has(p.id);
            const prefix = (isRead ? '✓ ' : '') + (p.isAi ? '✨ ' : (String(idx + 1).padStart(2, '0') + ' · '));
            return '<option value="' + idx + '">' + esc(prefix + p.topic + ' — ' + p.title) + '</option>';
          }).join('');
          sel.value = String(currentPassageIdx);
        }
        const progEl = document.getElementById('readingProgressInfo');
        if (progEl) progEl.textContent = '已读 ' + readSet.size + ' / ' + all.length + ' 篇';
        const subBtn = document.querySelector('#readingSubBar [data-rsub="passages"]');
        if (subBtn) subBtn.textContent = '📖 微短文 (' + all.length + ')';
      }

      function switchToPassage(idx) {
        const all = getAllReadingPassages();
        if (!all.length) return;
        currentPassageIdx = ((idx % all.length) + all.length) % all.length;
        resetPassageSessionState();
        renderReadingNav();
        renderReadingPassage();
      }

      function splitBodyIntoSentenceSpans(bodyStr) {
        const s = String(bodyStr || '');
        const abbrevRx = /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|e\.g|i\.e|etc|vs|U\.S|U\.K)\.$/i;
        const spans = [];
        let start = 0;
        let paraIdx = 0;
        let inBracket = false;
        for (let i = 0; i < s.length; i++) {
          if (s[i] === '[' && s[i + 1] === '[') { inBracket = true; continue; }
          if (s[i] === ']' && s[i + 1] === ']') { inBracket = false; i++; continue; }
          if (inBracket) continue;
          const ch = s[i];
          if (ch === '.' || ch === '!' || ch === '?') {
            if (ch === '.' && i > 0 && /\d/.test(s[i - 1]) && /\d/.test(s[i + 1] || '')) continue;
            let end = i + 1;
            while (end < s.length && /["'”’)\]]/.test(s[end])) end++;
            const chunk = s.slice(start, end);
            const plainChunk = chunk.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2');
            if (ch === '.' && abbrevRx.test(plainChunk.trim())) continue;
            if (end === s.length || /\s/.test(s[end])) {
              const leadTrim = chunk.length - chunk.trimStart().length;
              const segStart = start + leadTrim;
              const segText = s.slice(segStart, end).trimEnd();
              if (segText) {
                spans.push({
                  text: segText,
                  startOffset: segStart,
                  plainText: segText.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2'),
                  paraIdx
                });
              }
              const wsStart = end;
              while (end < s.length && /\s/.test(s[end])) end++;
              if (s.slice(wsStart, end).includes('\n')) paraIdx++;
              start = end;
              i = end - 1;
            }
          }
        }
        if (start < s.length) {
          const tail = s.slice(start).trim();
          if (tail) {
            const leadTrim = s.slice(start).length - s.slice(start).trimStart().length;
            spans.push({
              text: tail,
              startOffset: start + leadTrim,
              plainText: tail.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2'),
              paraIdx
            });
          }
        }
        return spans;
      }

      function splitZhSentences(zhStr) {
        const s = String(zhStr || '').trim();
        if (!s) return [];
        const parts = s.match(/[^。！？]+[。！？]+(?:[”’」』）)]*)?/g);
        if (!parts) return [s];
        const joinedLen = parts.join('').length;
        const rest = s.slice(joinedLen).trim();
        if (rest) parts.push(rest);
        return parts.map(x => x.trim()).filter(Boolean);
      }

      function alignZhToEnSentences(passage, enCount) {
        if (!enCount) return [];
        if (Array.isArray(passage.zhSentences) && passage.zhSentences.length === enCount) {
          return passage.zhSentences.map(x => String(x || '').trim());
        }
        const zhList = splitZhSentences(passage.zh || '');
        if (!zhList.length) return new Array(enCount).fill('');
        if (zhList.length === enCount) return zhList;
        if (zhList.length > enCount) {
          const out = [];
          for (let i = 0; i < enCount; i++) {
            const from = Math.floor(i * zhList.length / enCount);
            const to = Math.floor((i + 1) * zhList.length / enCount);
            out.push(zhList.slice(from, to).join(''));
          }
          return out;
        }
        const out = new Array(enCount).fill('');
        for (let i = 0; i < zhList.length; i++) {
          const targetIdx = Math.min(enCount - 1, Math.floor(i * enCount / zhList.length));
          out[targetIdx] = out[targetIdx] ? (out[targetIdx] + zhList[i]) : zhList[i];
        }
        return out;
      }

      function wrapPlainTextWords(textSlice, sentIdx, canonHint) {
        const wordRx = /([A-Za-z]+(?:['’-][A-Za-z]+)*)/g;
        let last = 0;
        let html = '';
        let wm;
        while ((wm = wordRx.exec(textSlice)) !== null) {
          if (wm.index > last) html += esc(textSlice.slice(last, wm.index));
          const raw = wm[1];
          const canonAttr = canonHint ? (' data-canon="' + esc(canonHint) + '"') : '';
          html += '<span class="rd-word" data-word="' + esc(raw.toLowerCase()) + '" data-raw="' + esc(raw) + '" data-sent="' + sentIdx + '"' + canonAttr + '>' + esc(raw) + '</span>';
          last = wm.index + wm[0].length;
        }
        if (last < textSlice.length) html += esc(textSlice.slice(last));
        return html;
      }

      function renderSentenceBodyHtml(span, sentIdx) {
        const rx = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;
        let lastIdx = 0;
        let out = '';
        let m;
        while ((m = rx.exec(span.text)) !== null) {
          if (m.index > lastIdx) {
            out += wrapPlainTextWords(span.text.slice(lastIdx, m.index), sentIdx, '');
          }
          const canon = m[1].toLowerCase();
          const disp = m[2];
          out += wrapPlainTextWords(disp, sentIdx, canon);
          lastIdx = m.index + m[0].length;
        }
        if (lastIdx < span.text.length) {
          out += wrapPlainTextWords(span.text.slice(lastIdx), sentIdx, '');
        }
        return out;
      }

      function extractSentenceKeywords(rawSpanText, plainText) {
        const seen = new Set();
        const kws = [];
        const rx = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;
        let m;
        while ((m = rx.exec(rawSpanText)) !== null) {
          const canon = m[1].toLowerCase().trim();
          if (canon && !seen.has(canon)) {
            seen.add(canon);
            kws.push(m[2]);
          }
        }
        if (kws.length < 4) {
          const tokens = (plainText || '').match(/[A-Za-z][A-Za-z-]{3,}/g) || [];
          for (const tk of tokens) {
            const wObj = resolveVocabWord(tk, '');
            if (wObj) {
              const lk = wObj.word.toLowerCase();
              if (!seen.has(lk)) {
                seen.add(lk);
                kws.push(tk);
                if (kws.length >= 5) break;
              }
            }
          }
        }
        return kws.slice(0, 5);
      }

      function getBackTransIndices(p, sentSpans, zhLines) {
        const candidates = [];
        for (let i = 0; i < sentSpans.length; i++) {
          const zh = (zhLines[i] || '').trim();
          const en = (sentSpans[i].plainText || '').trim();
          if (!zh || !en) continue;
          const tagMatches = (sentSpans[i].text.match(/\[\[[^|\]]+\|[^\]]+\]\]/g) || []).length;
          const words = en.split(/\s+/).filter(Boolean);
          let vocabHits = 0;
          for (const wd of words) {
            if (resolveVocabWord(wd, '')) vocabHits++;
          }
          const lenScore = (words.length >= 10 && words.length <= 28) ? 3 : (words.length >= 7 ? 1 : 0);
          const score = tagMatches * 4 + vocabHits * 2 + lenScore;
          candidates.push({ idx: i, score });
        }
        const allIndices = candidates.map(c => c.idx);
        const topIndices = [...candidates]
          .sort((a, b) => (b.score - a.score) || (a.idx - b.idx))
          .slice(0, Math.min(3, candidates.length))
          .map(c => c.idx)
          .sort((a, b) => a - b);
        return { topIndices, allIndices };
      }

      function renderBackTransBox() {
        const p = getCurrentPassage();
        const box = document.getElementById('readingBackTransBox');
        const toggleBtn = document.getElementById('btnToggleBackTrans');
        if (!p || !box) return;

        const sentSpans = splitBodyIntoSentenceSpans(p.body);
        const zhLines = alignZhToEnSentences(p, sentSpans.length);
        const { topIndices, allIndices } = getBackTransIndices(p, sentSpans, zhLines);

        if (toggleBtn) {
          const cntLabel = topIndices.length || allIndices.length;
          toggleBtn.textContent = btOpen ? '🙈 收起汉译英' : ('✍️ 读后汉译英（精选 ' + cntLabel + ' 句）');
          toggleBtn.setAttribute('aria-expanded', btOpen ? 'true' : 'false');
        }

        if (!btOpen) {
          box.classList.add('hidden');
          return;
        }
        box.classList.remove('hidden');

        const activeList = (btShowAll || !topIndices.length) ? allIndices : topIndices;
        if (!activeList.length) {
          box.innerHTML = '<div style="font-size:13px;color:var(--muted);">当前短文暂无可对齐的中文句子。</div>';
          return;
        }
        if (btActivePos >= activeList.length) btActivePos = 0;
        if (btActivePos < 0) btActivePos = 0;
        const sIdx = activeList[btActivePos];
        const refEn = (sentSpans[sIdx] && sentSpans[sIdx].plainText) || '';
        const zhText = zhLines[sIdx] || '';
        const rawSpan = (sentSpans[sIdx] && sentSpans[sIdx].text) || '';
        const keywords = extractSentenceKeywords(rawSpan, refEn);
        const draft = btDrafts[sIdx] || '';
        const showHint = btHints.has(sIdx);
        const isRevealed = btRevealed.has(sIdx);
        const review = btAiReviews[sIdx];
        const isGrading = btGradingIdx === sIdx;

        const draftLow = draft.toLowerCase();
        const kwHtml = isRevealed && keywords.length
          ? ('<div style="margin-top:6px;display:flex;flex-wrap:wrap;align-items:center;gap:4px;"><span style="font-size:12px;color:var(--muted);font-weight:700;">核心词命中：</span>' +
              keywords.map(kw => {
                const stem = kw.toLowerCase().slice(0, Math.max(4, Math.min(kw.length, 5)));
                const hit = draftLow.includes(kw.toLowerCase()) || (stem.length >= 4 && draftLow.includes(stem));
                return '<span class="rd-bt-kw ' + (hit ? 'hit' : 'miss') + '">' + (hit ? '✓ ' : '○ ') + esc(kw) + '</span>';
              }).join('') +
            '</div>')
          : '';

        box.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<div style="font-size:13px;font-weight:800;color:var(--ink);">✍️ 读后汉译英 <span style="font-size:12px;color:var(--muted);font-weight:700;">（第 ' + (btActivePos + 1) + ' / ' + activeList.length + ' 句 · 原文第 ' + (sIdx + 1) + ' 句）</span></div>' +
            '<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">' +
              activeList.map((_, pos) => '<button type="button" class="chip-btn' + (pos === btActivePos ? ' active' : '') + '" data-btpos="' + pos + '" style="min-height:26px;padding:2px 8px;font-size:11.5px;">' + (pos + 1) + '</button>').join('') +
              (allIndices.length > topIndices.length ? '<button type="button" class="btn btn-sm" id="btnBtToggleScope" style="min-height:26px;padding:2px 8px;font-size:11.5px;">' + (btShowAll ? '只练精选 3 句' : ('展开全部 ' + allIndices.length + ' 句')) + '</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="rd-bt-zh">' + esc(zhText) + '</div>' +
          (showHint && keywords.length
            ? '<div style="font-size:12.5px;color:var(--violet);font-weight:700;margin-bottom:6px;">💡 参考关键词：' + keywords.map(k => '<span class="rd-bt-kw miss" style="background:var(--violet-soft);color:var(--violet);border-color:var(--violet-bd);">' + esc(k) + '</span>').join('') + '</div>'
            : '') +
          '<textarea id="btTextarea" class="rd-bt-textarea" placeholder="看着上面的中文，尝试把这句还原成地道英文（不必一字不差，用上刚读到的词伙即可）...">' + esc(draft) + '</textarea>' +
          '<div class="btn-row" style="margin-top:8px;">' +
            '<button type="button" class="btn btn-sm" id="btnBtHint">' + (showHint ? '🙈 隐藏提示词' : '💡 提示核心词') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" id="btnBtCompare">' + (isRevealed ? '🙈 收起原文' : '👀 对照原文') + '</button>' +
            '<button type="button" class="btn btn-violet btn-sm" id="btnBtAiGrade"' + (isGrading ? ' disabled' : '') + '>' + (isGrading ? '⏳ 批改中...' : '🤖 AI 考官批改') + '</button>' +
            (activeList.length > 1 ? '<button type="button" class="btn btn-sm" id="btnBtNext" style="margin-left:auto;">下一句 →</button>' : '') +
          '</div>' +
          (isRevealed
            ? '<div class="rd-bt-compare">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
                  '<span style="font-size:12px;font-weight:800;color:var(--emerald);">📖 短文参考原文</span>' +
                  '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(refEn) + '" style="min-height:26px;padding:2px 8px;font-size:11.5px;">🔊 朗读原文</button>' +
                '</div>' +
                '<div style="font-family:var(--font-serif);font-size:15.5px;line-height:1.65;color:var(--ink);">' + esc(refEn) + '</div>' +
                kwHtml +
              '</div>'
            : '') +
          (review
            ? '<div class="rd-bt-ai-card">' +
                '<div style="font-weight:800;color:var(--violet);margin-bottom:4px;">🤖 AI 考官点评 · ' + esc(review.score || '已批改') + '</div>' +
                (review.verdict ? '<div style="margin-bottom:4px;"><strong>总评：</strong>' + esc(review.verdict) + '</div>' : '') +
                (review.fixes ? '<div style="margin-bottom:4px;"><strong>微调建议：</strong>' + esc(review.fixes) + '</div>' : '') +
                (review.upgraded ? '<div><strong>雅思 7.5+ 升级句：</strong><span style="font-family:var(--font-serif);color:var(--ink);">' + esc(review.upgraded) + '</span> <button type="button" class="audio-btn btn-sm" data-speak="' + esc(review.upgraded) + '" style="min-height:24px;padding:1px 7px;font-size:11px;">🔊</button></div>' : '') +
              '</div>'
            : '');

        const ta = document.getElementById('btTextarea');
        if (ta) {
          ta.addEventListener('input', e => {
            btDrafts[sIdx] = e.target.value;
            clearTimeout(btSaveTimer);
            btSaveTimer = setTimeout(() => { persistPassageBtState(p); }, 700);
          });
        }
        const scopeBtn = document.getElementById('btnBtToggleScope');
        if (scopeBtn) {
          scopeBtn.addEventListener('click', () => {
            btShowAll = !btShowAll;
            btActivePos = 0;
            renderBackTransBox();
          });
        }
        box.querySelectorAll('[data-btpos]').forEach(btn => {
          btn.addEventListener('click', () => {
            btActivePos = Number(btn.getAttribute('data-btpos')) || 0;
            renderBackTransBox();
          });
        });
        document.getElementById('btnBtHint').addEventListener('click', () => {
          if (btHints.has(sIdx)) btHints.delete(sIdx);
          else btHints.add(sIdx);
          renderBackTransBox();
        });
        document.getElementById('btnBtCompare').addEventListener('click', () => {
          if (btRevealed.has(sIdx)) btRevealed.delete(sIdx);
          else btRevealed.add(sIdx);
          renderBackTransBox();
        });
        document.getElementById('btnBtAiGrade').addEventListener('click', () => {
          gradeBackTransWithAi(sIdx, zhText, refEn, (btDrafts[sIdx] || '').trim());
        });
        const nextBtn = document.getElementById('btnBtNext');
        if (nextBtn) {
          nextBtn.addEventListener('click', () => {
            btActivePos = (btActivePos + 1) % activeList.length;
            renderBackTransBox();
          });
        }
      }

      async function callAiChatCompletions(cfg, payload, opts = {}) {
        const useStream = opts.stream !== false;
        const timeoutMs = Number(opts.timeoutMs) || 60000;
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetch(cfg.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
            method: 'POST',
            signal: controller.signal,
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + cfg.apiKey
            },
            body: JSON.stringify({ ...payload, stream: useStream })
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error((errData.error && errData.error.message) || ('HTTP ' + res.status));
          }
          const ctype = String(res.headers.get('content-type') || '').toLowerCase();
          if (!useStream || !ctype.includes('text/event-stream') || !res.body || !res.body.getReader) {
            const data = await res.json().catch(() => ({}));
            if (data.error && data.error.message) throw new Error(data.error.message);
            return String((data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '');
          }
          const reader = res.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let buf = '';
          let full = '';
          let reasoningLen = 0;
          const consumeLine = rawLine => {
            const line = String(rawLine || '').trim();
            if (!line || line.startsWith(':')) return;
            if (!line.startsWith('data:')) return;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr || jsonStr === '[DONE]') return;
            let parsed = null;
            try { parsed = JSON.parse(jsonStr); } catch (e) { return; }
            if (parsed && parsed.error && parsed.error.message) {
              throw new Error(parsed.error.message);
            }
            const choice = parsed && parsed.choices && parsed.choices[0];
            if (!choice) return;
            const delta = choice.delta || choice.message || {};
            if (typeof delta.content === 'string' && delta.content) {
              full += delta.content;
              if (opts.onProgress) opts.onProgress(full.length, reasoningLen);
            }
            if (typeof delta.reasoning_content === 'string' && delta.reasoning_content) {
              reasoningLen += delta.reasoning_content.length;
              if (opts.onProgress) opts.onProgress(full.length, reasoningLen);
            }
          };
          while (true) {
            const step = await reader.read();
            buf += decoder.decode(step.value || new Uint8Array(), { stream: !step.done });
            const lines = buf.split('\n');
            buf = step.done ? '' : (lines.pop() || '');
            for (const ln of lines) consumeLine(ln);
            if (step.done) break;
          }
          if (buf.trim()) consumeLine(buf);
          return full;
        } finally {
          clearTimeout(tid);
        }
      }

      async function gradeBackTransWithAi(sentIdx, zhText, refEn, userEn) {
        if (!userEn || userEn.length < 3) {
          showToast('请先输入你的英文试译句子');
          const ta = document.getElementById('btTextarea');
          if (ta) ta.focus();
          return;
        }
        const cfg = loadAiCfg();
        if (!cfg || !cfg.apiKey) {
          document.getElementById('aiGenPanel').classList.remove('hidden');
          document.getElementById('btnToggleAiGen').setAttribute('aria-expanded', 'true');
          document.getElementById('aiCfgBox').classList.remove('hidden');
          document.getElementById('btnToggleAiCfg').setAttribute('aria-expanded', 'true');
          setAiStatus('⚠️ 请先保存云影 API Key，即可使用 AI 考官批改回译', 'err');
          showToast('请先填好并保存 API Key');
          return;
        }
        btGradingIdx = sentIdx;
        btRevealed.add(sentIdx);
        renderBackTransBox();

        try {
          const raw = await callAiChatCompletions(
            cfg,
            {
              model: cfg.model,
              temperature: 0.3,
              max_tokens: 600,
              messages: [
                {
                  role: 'system',
                  content: 'You are an encouraging IELTS Writing/Reading tutor evaluating a student\'s Chinese-to-English back-translation. Accept any natural accurate paraphrase (do not demand exact word matching with reference). Return ONLY valid JSON: {"score":"如：Band 7.0 / 语义准确","verdict":"一句话简洁肯定与核心问题","fixes":"语法/冠词/搭配微调建议（全对则写无需修改）","upgraded":"1句地道 Band 7.5+ 参考英文"}.'
                },
                {
                  role: 'user',
                  content: 'Chinese prompt: "' + zhText + '"\nPassage original sentence: "' + refEn + '"\nStudent translation: "' + userEn + '"'
                }
              ]
            },
            { stream: true, timeoutMs: 45000 }
          );
          const parsed = extractJsonObject(raw);
          btAiReviews[sentIdx] = {
            score: String(parsed.score || '已批改'),
            verdict: String(parsed.verdict || ''),
            fixes: String(parsed.fixes || ''),
            upgraded: String(parsed.upgraded || ''),
            zh: zhText,
            refEn,
            userEn,
            savedAt: Date.now()
          };
          persistPassageBtState(getCurrentPassage());
          showToast('✅ AI 批改完成并已存入 7.5+ 升级句库');
        } catch (err) {
          btAiReviews[sentIdx] = {
            score: '⚠️ 批改请求失败',
            verdict: err.name === 'AbortError' ? '请求超时（45s），可先参考上方原文对照或重试' : err.message,
            fixes: '',
            upgraded: ''
          };
        } finally {
          btGradingIdx = -1;
          renderBackTransBox();
        }
      }

      function glueSentenceTailWithBtn(enHtml, tailBtnHtml) {
        if (!tailBtnHtml) return enHtml;
        const tailRx = /(<span class="rd-word"[^>]*>[^<]*<\/span>[^<]*)$/;
        if (tailRx.test(enHtml)) {
          return enHtml.replace(tailRx, '<span class="rd-sent-tail">$1 ' + tailBtnHtml + '</span>');
        }
        return enHtml + ' ' + tailBtnHtml;
      }

      function renderReadingPassage() {
        const p = getCurrentPassage();
        if (!p) return;
        const readSet = new Set((appState.readingStats && appState.readingStats.readIds) || []);
        const isRead = readSet.has(p.id);

        document.getElementById('readingBadge').textContent = (p.isAi ? '✨ AI · ' : '') + p.topic + ' · ' + (p.targetWords ? p.targetWords.length : 0) + ' 词';
        const topicEl = document.getElementById('readingTopicTag');
        if (topicEl) topicEl.textContent = p.topic;
        document.getElementById('readingTitle').textContent = p.title;

        const delBtn = document.getElementById('btnReadDeleteAi');
        if (delBtn) delBtn.classList.toggle('hidden', !p.isAi);

        const doneBtn = document.getElementById('btnReadMarkDone');
        doneBtn.textContent = isRead ? '✅ 本篇已读' : '✅ 标为已读';
        doneBtn.className = isRead ? 'btn btn-sm' : 'btn btn-success btn-sm';

        const zhBtn = document.getElementById('btnReadToggleZh');
        zhBtn.textContent = readingShowZh ? '🙈 收起全篇译文' : '🈶 逐句译文';
        zhBtn.classList.toggle('is-on', readingShowZh);

        const peekWasOpen = activePeekSentIdx >= 0 && !document.getElementById('readingPeekCard').classList.contains('hidden');
        parkReadingPeekCard();

        const sentSpans = splitBodyIntoSentenceSpans(p.body);
        const zhLines = alignZhToEnSentences(p, sentSpans.length);
        currentRenderedSentencePlainTexts = sentSpans.map(sp => sp.plainText);
        currentRenderedSentenceZhTexts = zhLines;

        const paraGroups = [];
        sentSpans.forEach((sp, sIdx) => {
          const pKey = Number.isFinite(sp.paraIdx) ? sp.paraIdx : 0;
          let grp = paraGroups.length && paraGroups[paraGroups.length - 1].pKey === pKey
            ? paraGroups[paraGroups.length - 1]
            : null;
          if (!grp) {
            grp = { pKey, items: [] };
            paraGroups.push(grp);
          }
          grp.items.push({ sp, sIdx });
        });

        document.getElementById('readingBody').innerHTML = paraGroups.map((grp, gIdx) => {
          const tagHtml = paraGroups.length > 1
            ? '<span class="rd-para-tag" aria-hidden="true">' + String.fromCharCode(65 + gIdx) + '</span>'
            : '';
          const sentHtml = grp.items.map(({ sp, sIdx }) => {
            const enHtml = renderSentenceBodyHtml(sp, sIdx);
            const zhText = zhLines[sIdx] || '';
            const zhOpen = readingShowZh || expandedSentZh.has(sIdx);
            const tailBtn = zhText
              ? '<button type="button" class="rd-sent-zh-btn' + (zhOpen ? ' is-open' : '') + '" data-sztoggle="' + sIdx + '" title="展开/收起本句译文">译</button>'
              : '';
            return '<span class="rd-sent-block" data-sent-block="' + sIdx + '">' +
              '<span class="rd-sent-en">' +
                glueSentenceTailWithBtn(enHtml, tailBtn) +
              '</span>' +
              (zhOpen && zhText ? '<span class="rd-sent-zh">' + esc(zhText) + '</span>' : '') +
            '</span>';
          }).join(' ');
          return '<div class="rd-para">' + tagHtml + sentHtml + '</div>';
        }).join('');

        if (peekWasOpen) {
          mountReadingPeekCardAtSentence(activePeekSentIdx);
        }

        const qBox = document.getElementById('readingQuestionsBox');
        qBox.innerHTML = (p.questions || []).map((q, qIdx) => {
          const chosen = readingQuestionAnswers[qIdx];
          const answered = typeof chosen === 'number';
          return '<div class="rd-q-item">' +
            '<div class="rd-q-title">Q' + (qIdx + 1) + '. ' + esc(q.q) + '</div>' +
            '<div class="rd-q-opts">' +
              q.options.map((opt, oIdx) => {
                let cls = 'rd-q-opt';
                if (answered) {
                  if (oIdx === q.answer) cls += ' is-ok';
                  else if (oIdx === chosen) cls += ' is-err';
                }
                return '<button type="button" class="' + cls + '" data-rq="' + qIdx + '" data-ropt="' + oIdx + '">' + esc(opt) + '</button>';
              }).join('') +
            '</div>' +
            (answered ? '<div style="margin-top:6px;font-size:12.5px;color:var(--ink-2);font-weight:700;">💡 ' + esc(q.explain) + '</div>' : '') +
          '</div>';
        }).join('');

        renderBackTransBox();
        renderBtUpgradeDrawer();
      }

      function parkReadingPeekCard() {
        const card = document.getElementById('readingPeekCard');
        const home = document.getElementById('readingPeekHome');
        if (card) card.classList.remove('is-inline');
        if (card && home && card.parentNode !== home) {
          home.appendChild(card);
        }
      }

      function mountReadingPeekCardAtSentence(sentIdx) {
        const card = document.getElementById('readingPeekCard');
        const block = Number.isFinite(sentIdx)
          ? document.querySelector('#readingBody [data-sent-block="' + sentIdx + '"]')
          : null;
        if (card && block) {
          card.classList.add('is-inline');
          block.appendChild(card);
          activePeekSentIdx = sentIdx;
        } else {
          parkReadingPeekCard();
          activePeekSentIdx = -1;
        }
      }

      function closeReadingPeekCard() {
        const card = document.getElementById('readingPeekCard');
        if (card) card.classList.add('hidden');
        document.querySelectorAll('#readingBody .rd-word').forEach(x => x.classList.remove('is-active'));
        activePeekSentIdx = -1;
        parkReadingPeekCard();
      }

      function renderExternalPeekCard(displayWord, info, sentIdx) {
        const card = document.getElementById('readingPeekCard');
        if (!card) return;
        const saveWord = String((info && info.lemma) || displayWord || '').trim();
        const canBookmark = Boolean(!info.loading && !info.isError && info.meaning && saveWord);
        const nbOn = canBookmark && (isInCustomNotebook(saveWord) || isInCustomNotebook(displayWord));
        const lemmaNote = (info.lemma && info.lemma.toLowerCase() !== displayWord.toLowerCase())
          ? ('<span style="font-size:12px;color:var(--muted);">（原形：' + esc(info.lemma) + '）</span>')
          : '';
        const qWord = encodeURIComponent(saveWord.toLowerCase());
        const qSlug = encodeURIComponent(saveWord.toLowerCase().replace(/\\s+/g, '-'));
        const collinsUrl = 'https://www.collinsdictionary.com/dictionary/english/' + qSlug;
        const oxfordUrl = 'https://www.oxfordlearnersdictionaries.com/definition/english/' + qSlug;
        const cambridgeUrl = 'https://dictionary.cambridge.org/dictionary/english-chinese-simplified/' + qSlug;
        const youdaoUrl = 'https://dict.youdao.com/result?word=' + qWord + '&lang=en';
        const eudicUrl = 'https://dict.eudic.net/dicts/en/' + qWord;
        card.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
            '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
              '<strong style="font-family:var(--font-serif);font-size:19px;color:var(--ink);">' + esc(displayWord) + '</strong>' +
              lemmaNote +
              (info.ipa ? '<span style="font-family:var(--font-mono);font-size:12.5px;color:var(--muted);">' + esc(info.ipa) + '</span>' : '') +
              '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(displayWord) + '" style="min-height:28px;padding:2px 8px;font-size:12px;">🔊</button>' +
            '</div>' +
            '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">' +
              '<span style="font-size:11.5px;color:var(--muted);font-weight:700;">' + esc(info.source || '全文点词即查') + '</span>' +
              (!info.loading ? '<button type="button" class="rd-act-btn" id="btnExtPeekRetry" title="清除缓存并重新用 AI 精查该词">🔄 重查</button>' : '') +
              (canBookmark ? '<button type="button" class="qs-btn' + (nbOn ? ' active-nb' : '') + '" id="btnExtPeekNb">' + (nbOn ? '📗 已在阅读生词本' : '📗 加阅读生词本') + '</button>' : '') +
              '<button type="button" class="rd-act-btn" id="btnPeekClose" title="关闭词卡">×</button>' +
            '</div>' +
          '</div>' +
          (info.loading
            ? '<div style="font-size:14px;color:var(--muted);">⏳ 正在结合本句语境查词（自动缓存，下次秒开）...</div>'
            : (
              '<div style="font-size:15.5px;font-weight:800;color:' + (info.isError ? 'var(--crimson)' : 'var(--ink)') + ';margin-bottom:5px;">' + (info.pos && info.meaning && !/^(?:v|n|adj|adv|prep|conj|pron|phr)\./i.test(String(info.meaning).trim()) ? ('<span class="pos-inline-tag">' + esc(info.pos) + '</span> ') : '') + esc(info.meaning || '（暂无中文释义）') + '</div>' +
              (info.dictNote ? '<div style="font-size:13px;line-height:1.55;color:#1d1d1f;background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:7px 10px;margin:6px 0 7px;"><strong style="color:var(--ink);">📖 柯林斯 / 牛津释义：</strong>' + esc(info.dictNote) + '</div>' : '') +
              (info.contextExplain ? '<div style="font-size:13px;line-height:1.55;color:#1d1d1f;background:var(--cobalt-soft);border:1px solid var(--cobalt-bd);border-radius:10px;padding:7px 10px;margin:6px 0 7px;"><strong style="color:var(--cobalt);">📍 在本句中：</strong>' + esc(info.contextExplain) + '</div>' : '') +
              (info.commonMeanings ? '<div style="font-size:13px;color:var(--ink-2);margin-bottom:4px;">📚 <strong>其他常见义项：</strong>' + esc(info.commonMeanings) + '</div>' : '') +
              (info.collocation ? '<div style="font-size:13px;color:var(--cobalt);font-weight:700;margin-bottom:4px;">🔗 <strong>雅思搭配：</strong>' + esc(info.collocation) + '</div>' : '') +
              (info.memoryTip ? '<div style="font-size:12.5px;color:var(--ink-2);margin-bottom:5px;">💡 ' + esc(info.memoryTip) + '</div>' : '') +
              '<div style="margin-top:6px;display:flex;gap:12px;flex-wrap:wrap;font-size:12px;font-weight:700;">' +
                '<a href="' + collinsUrl + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">柯林斯词典 ↗</a>' +
                '<a href="' + oxfordUrl + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">牛津词典 ↗</a>' +
                '<a href="' + cambridgeUrl + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">剑桥词典 ↗</a>' +
                '<a href="' + youdaoUrl + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">有道词典 ↗</a>' +
                '<a href="' + eudicUrl + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">欧路词典 ↗</a>' +
              '</div>'
            )
          );
        card.classList.remove('hidden');
        const retryBtn = document.getElementById('btnExtPeekRetry');
        if (retryBtn) {
          retryBtn.addEventListener('click', () => {
            const sentEn = Number.isFinite(sentIdx) ? (currentRenderedSentencePlainTexts[sentIdx] || '') : '';
            delete extDictCache[makeExtDictCacheKey(displayWord, sentEn)];
            saveExtDictCache();
            showReadingPeekCard(displayWord, '', sentEn, sentIdx, { forceRefresh: true });
          });
        }
        const nbBtn = document.getElementById('btnExtPeekNb');
        if (nbBtn) {
          nbBtn.addEventListener('click', () => {
            const sentEn = Number.isFinite(sentIdx) ? (currentRenderedSentencePlainTexts[sentIdx] || '') : '';
            const sentZh = Number.isFinite(sentIdx) ? (currentRenderedSentenceZhTexts[sentIdx] || '') : '';
            const added = toggleReadingVocabWord({
              word: saveWord,
              ipa: info.ipa || '',
              pos: info.pos || '',
              meaning: info.meaning || '',
              source: '微短文阅读',
              contextExplain: info.contextExplain || '',
              collocation: info.collocation || '',
              example_en: sentEn,
              example_zh: sentZh
            });
            renderExternalPeekCard(displayWord, info, sentIdx);
            showToast(added ? '📗 已加入独立阅读生词本（不混入核心词库）' : '已移出阅读生词本');
          });
        }
        const closeBtn = document.getElementById('btnPeekClose');
        if (closeBtn) closeBtn.addEventListener('click', closeReadingPeekCard);
      }

      async function lookupExternalWordOnline(word, sentenceText) {
        const cleanWord = String(word || '').trim();
        const cfg = loadAiCfg();

        if (!cfg || !cfg.apiKey) {
          return {
            isError: true,
            lemma: cleanWord,
            meaning: '尚未填写云影 API Key，点上方「✨ AI 生成 → ⚙️ 接口设置」保存后即可显示丰富语境精解（也可点下方有道/欧路词典直查）',
            source: '未配置 AI'
          };
        }

        try {
          const pObj = getCurrentPassage();
          const pTitle = (pObj && pObj.title) ? String(pObj.title).trim() : '';
          const raw = await callAiChatCompletions(
            cfg,
            {
              model: cfg.model,
              temperature: 0.2,
              max_tokens: 1600,
              messages: [
                {
                  role: 'system',
                  content: 'You are an authoritative bilingual dictionary combining 《柯林斯高阶英汉双解词典 (Collins COBUILD)》 and 《牛津高阶英汉双解词典 (Oxford Learner\'s)》 for IELTS reading. Return ONLY valid JSON with these keys: {"lemma":"dictionary base form","ipa":"/uk_ipa/","pos":"part of speech in this sentence (e.g. n./v./adj./adv./prep./conj.)","meaning":"严格参照《柯林斯》《牛津》给出该词本身在当前词性下的精准简明中文释义（只译这个词本身，严禁把相邻的形容词或名词吞进来一起翻译，例如 in environmental footprint 中 footprint 应译为“足迹；影响范围”，而不是“环境足迹”）","dictNote":"柯林斯/牛津权威双解核心定义与典型语法用法（35字内）","contextExplain":"用1句自然地道的中文解释该词在这篇短文当前句子中的具体含义、语法形式（如所有格/过去分词/固定搭配的一部分）及所指对象","commonMeanings":"按《柯林斯》《牛津》词典列出该词其他2-3个高频义项（附词性，如：n. 脚印；n. 占地范围）","collocation":"2个柯林斯/牛津高频实用搭配（含中文）","memoryTip":"1句简洁词根/用法/同义提示"}.'
                },
                {
                  role: 'user',
                  content: (pTitle ? 'Passage title: "' + pTitle + '"\n' : '') + 'Word: "' + cleanWord + '"\nSentence context: "' + (sentenceText || '') + '"'
                }
              ]
            },
            { stream: true, timeoutMs: 30000 }
          );
          const parsed = extractJsonObject(raw);
          if (!parsed || !parsed.meaning) throw new Error('模型未返回释义字段');
          return {
            lemma: String(parsed.lemma || cleanWord).trim(),
            ipa: String(parsed.ipa || '').trim(),
            pos: String(parsed.pos || '').trim(),
            meaning: String(parsed.meaning || '').trim(),
            dictNote: String(parsed.dictNote || '').trim(),
            contextExplain: String(parsed.contextExplain || '').trim(),
            commonMeanings: String(parsed.commonMeanings || '').trim(),
            collocation: String(parsed.collocation || '').trim(),
            memoryTip: String(parsed.memoryTip || '').trim(),
            source: '✨ 柯林斯/牛津精解'
          };
        } catch (err) {
          const msg = err.name === 'AbortError' ? '请求超时（30s）' : (err.message || '网络异常');
          return {
            isError: true,
            lemma: cleanWord,
            meaning: 'AI 查词失败（' + msg + '），可点右上方「🔄 重查」或下方有道/欧路词典',
            source: '查询失败'
          };
        }
      }

      async function showReadingPeekCard(rawWord, canonHint, sentenceText, sentIdx, opts = {}) {
        const mySeq = ++peekReqSeq;
        const forceRefresh = Boolean(opts && opts.forceRefresh);
        const w = forceRefresh ? null : resolveVocabWord(rawWord, canonHint);
        const card = document.getElementById('readingPeekCard');
        if (!card) return;
        const cleanWord = String(rawWord || '').trim();
        const cacheKey = makeExtDictCacheKey(cleanWord || (w && w.word) || '', sentenceText);

        if (w) {
          const st = getWordStatus(w);
          const nbOn = isInNotebook(w.id);
          const cachedCtx = extDictCache[cacheKey];
          const cachedCtxText = cachedCtx && (cachedCtx.contextExplain || cachedCtx.meaning) ? (cachedCtx.contextExplain || cachedCtx.meaning) : '';
          card.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
                '<strong style="font-family:var(--font-serif);font-size:19px;color:var(--ink);">' + esc(w.word) + '</strong>' +
                '<span style="font-family:var(--font-mono);font-size:12.5px;color:var(--muted);">' + esc(w.ipa) + '</span>' +
                '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(w.speechText) + '" style="min-height:28px;padding:2px 8px;font-size:12px;">🔊</button>' +
              '</div>' +
              '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">' +
                '<button type="button" class="rd-act-btn" id="btnPeekAiCtx" title="用 AI 解析该词在当前句子中的语境含义">✨ 本句语境精解</button>' +
                '<button type="button" class="qs-btn' + (nbOn ? ' active-nb' : '') + '" id="btnPeekNb">' + (nbOn ? '📌 已在生词本' : '📌 加生词本') + '</button>' +
                '<button type="button" class="qs-btn' + (st === 'forgotten' || st === 'starred' ? ' active-forg' : '') + '" id="btnPeekWeak">🔴 仍不熟标红</button>' +
                '<button type="button" class="rd-act-btn" id="btnPeekClose" title="关闭词卡">×</button>' +
              '</div>' +
            '</div>' +
            '<div style="font-size:15px;font-weight:800;color:var(--ink);margin-bottom:4px;">' + formatMeaningHtml(esc(w.meaning)) + '</div>' +
            '<div id="peekLocalAiCtx">' +
              (cachedCtxText
                ? '<div style="font-size:13px;line-height:1.55;color:#1d1d1f;background:var(--cobalt-soft);border:1px solid var(--cobalt-bd);border-radius:10px;padding:7px 10px;margin:6px 0 7px;"><strong style="color:var(--cobalt);">📍 在本句中：</strong>' + esc(cachedCtxText) + '</div>'
                : '') +
            '</div>' +
            (w.collocation ? '<div style="font-size:13px;color:var(--cobalt);font-weight:700;">🔗 迷你词伙：' + esc(w.collocation) + (w.collocationTrans ? '（' + esc(w.collocationTrans) + '）' : '') + '</div>' : '') +
            (w.mnemonic ? '<div style="font-size:12.5px;color:var(--ink-2);margin-top:3px;">💡 记忆法：' + esc(w.mnemonic) + '</div>' : '');
          card.classList.remove('hidden');
          speak(w.speechText);

          const aiCtxBtn = document.getElementById('btnPeekAiCtx');
          if (aiCtxBtn) {
            aiCtxBtn.addEventListener('click', async () => {
              const box = document.getElementById('peekLocalAiCtx');
              if (box) {
                box.innerHTML = '<div style="font-size:12.5px;color:var(--muted);margin:5px 0;">⏳ 正在结合本句生成语境精解...</div>';
              }
              const res = await lookupExternalWordOnline(cleanWord || w.word, sentenceText);
              if (mySeq !== peekReqSeq) return;
              const liveBox = document.getElementById('peekLocalAiCtx');
              if (!liveBox) return;
              if (res && !res.isError && (res.contextExplain || res.meaning)) {
                extDictCache[cacheKey] = res;
                saveExtDictCache();
                const txt = res.contextExplain || res.meaning;
                liveBox.innerHTML = '<div style="font-size:13px;line-height:1.55;color:#1d1d1f;background:var(--cobalt-soft);border:1px solid var(--cobalt-bd);border-radius:10px;padding:7px 10px;margin:6px 0 7px;"><strong style="color:var(--cobalt);">📍 在本句中：</strong>' + esc(txt) + '</div>';
              } else {
                liveBox.innerHTML = '<div style="font-size:12.5px;color:var(--crimson);margin:5px 0;">' + esc((res && res.meaning) || '语境精解获取失败') + '</div>';
              }
            });
          }
          document.getElementById('btnPeekNb').addEventListener('click', () => {
            const added = toggleNotebookWord(w.id);
            showReadingPeekCard(w.word, w.word.toLowerCase(), sentenceText, sentIdx);
            showToast(added ? '📌 已加入生词本' : '已移出生词本');
          });
          document.getElementById('btnPeekWeak').addEventListener('click', () => {
            setWordStatus(w, 'forgotten', { resetStat: true });
            addWordToNotebook(w.id);
            showReadingPeekCard(w.word, w.word.toLowerCase(), sentenceText, sentIdx);
            showToast('🔴 已标红并加入生词本');
          });
          document.getElementById('btnPeekClose').addEventListener('click', closeReadingPeekCard);
          return;
        }

        if (!cleanWord) return;
        const low = cleanWord.toLowerCase();
        speak(cleanWord);

        const aiCfg = loadAiCfg();
        const hasAi = Boolean(aiCfg && aiCfg.apiKey);

        if (!forceRefresh) {
          if (extDictCache[cacheKey] && extDictCache[cacheKey].meaning && !extDictCache[cacheKey].isError) {
            renderExternalPeekCard(cleanWord, extDictCache[cacheKey], sentIdx);
            return;
          }

          if (!hasAi) {
            const customHit = (appState.readingVocab || []).find(x => String(x.word || '').toLowerCase() === low);
            if (customHit) {
              renderExternalPeekCard(cleanWord, {
                lemma: customHit.word,
                ipa: customHit.ipa,
                pos: customHit.pos,
                meaning: customHit.meaning,
                contextExplain: customHit.contextExplain,
                collocation: customHit.collocation,
                source: '📗 我的阅读生词本'
              }, sentIdx);
              return;
            }

            const extHint = EXTERNAL_SYNONYM_HINTS[low];
            if (extHint) {
              renderExternalPeekCard(cleanWord, {
                pos: extHint.pos || '',
                meaning: extHint.meaning || '',
                collocation: extHint.collocation || '',
                source: '核心同替词库'
              }, sentIdx);
              return;
            }
          }
        }

        renderExternalPeekCard(cleanWord, { loading: true }, sentIdx);
        const result = await lookupExternalWordOnline(cleanWord, sentenceText);
        if (mySeq !== peekReqSeq) return;
        if (result && result.meaning && !result.isError) {
          extDictCache[cacheKey] = result;
          saveExtDictCache();
        }
        renderExternalPeekCard(cleanWord, result, sentIdx);
      }

      document.getElementById('readingPassageSelect').addEventListener('change', e => {
        switchToPassage(Number(e.target.value) || 0);
      });
      document.getElementById('btnReadPrev').addEventListener('click', () => {
        switchToPassage(currentPassageIdx - 1);
      });
      document.getElementById('btnReadNext').addEventListener('click', () => {
        switchToPassage(currentPassageIdx + 1);
      });

      document.getElementById('btnReadRandom').addEventListener('click', () => {
        const all = getAllReadingPassages();
        if (!all.length) return;
        const readSet = new Set((appState.readingStats && appState.readingStats.readIds) || []);
        const unreadIdxs = [];
        const otherIdxs = [];
        for (let i = 0; i < all.length; i++) {
          if (i === currentPassageIdx && all.length > 1) continue;
          if (!readSet.has(all[i].id)) unreadIdxs.push(i);
          otherIdxs.push(i);
        }
        const pickFrom = unreadIdxs.length ? unreadIdxs : otherIdxs;
        if (pickFrom.length) {
          switchToPassage(pickFrom[Math.floor(Math.random() * pickFrom.length)]);
        }
        showToast(unreadIdxs.length ? '🎲 已随机抽取一篇未读微短文' : '🎲 已全部读完，随机抽一篇重温');
      });

      document.getElementById('btnReadDeleteAi').addEventListener('click', () => {
        const p = getCurrentPassage();
        if (!p || !p.isAi) return;
        if (appState.readingStats && Array.isArray(appState.readingStats.savedPassages)) {
          appState.readingStats.savedPassages = appState.readingStats.savedPassages.filter(x => x.id !== p.id);
          appState.readingStats.readIds = (appState.readingStats.readIds || []).filter(id => id !== p.id);
        }
        currentPassageIdx = 0;
        resetPassageSessionState();
        markDirtyAndSync();
        renderReadingNav();
        renderReadingPassage();
        showToast('🗑️ 已删除该 AI 生成短文');
      });

      document.getElementById('btnReadToggleZh').addEventListener('click', () => {
        readingShowZh = !readingShowZh;
        if (!readingShowZh) expandedSentZh.clear();
        renderReadingPassage();
      });
      document.getElementById('btnToggleBackTrans').addEventListener('click', () => {
        btOpen = !btOpen;
        renderBackTransBox();
        if (btOpen) {
          const box = document.getElementById('readingBackTransBox');
          if (box) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
      document.getElementById('btnReadSpeakAll').addEventListener('click', e => {
        const p = getCurrentPassage();
        if (!p) return;
        const cleanText = p.body.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2');
        playEnglishAudio(cleanText, { btn: e.currentTarget, repeat: 1 });
      });
      document.getElementById('btnReadMarkDone').addEventListener('click', () => {
        const p = getCurrentPassage();
        if (!p) return;
        if (!appState.readingStats) appState.readingStats = { readIds: [], savedPassages: [] };
        const arr = appState.readingStats.readIds;
        const idx = arr.indexOf(p.id);
        if (idx >= 0) arr.splice(idx, 1);
        else arr.push(p.id);
        markDirtyAndSync();
        renderReadingNav();
        renderReadingPassage();
      });

      document.getElementById('readingBody').addEventListener('click', e => {
        if (e.target.closest('#readingPeekCard')) return;
        const szBtn = e.target.closest('[data-sztoggle]');
        if (szBtn) {
          const sIdx = Number(szBtn.getAttribute('data-sztoggle'));
          if (readingShowZh) {
            readingShowZh = false;
            expandedSentZh = new Set(
              currentRenderedSentencePlainTexts.map((_, i) => i).filter(i => i !== sIdx)
            );
          } else if (expandedSentZh.has(sIdx)) {
            expandedSentZh.delete(sIdx);
          } else {
            expandedSentZh.add(sIdx);
          }
          renderReadingPassage();
          return;
        }
        const tok = e.target.closest('.rd-word');
        if (tok) {
          const peekCardEl = document.getElementById('readingPeekCard');
          const alreadyActive = tok.classList.contains('is-active') && peekCardEl && !peekCardEl.classList.contains('hidden');
          if (alreadyActive) {
            closeReadingPeekCard();
            return;
          }
          document.querySelectorAll('#readingBody .rd-word').forEach(x => x.classList.remove('is-active'));
          tok.classList.add('is-active');
          const sIdx = Number(tok.getAttribute('data-sent'));
          mountReadingPeekCardAtSentence(sIdx);
          const sentText = Number.isFinite(sIdx) ? (currentRenderedSentencePlainTexts[sIdx] || '') : '';
          showReadingPeekCard(tok.getAttribute('data-raw') || tok.getAttribute('data-word'), tok.getAttribute('data-canon') || '', sentText, sIdx);
          return;
        }
        closeReadingPeekCard();
      });

      const btUpgradeDrawer = document.getElementById('btUpgradeDrawer');
      if (btUpgradeDrawer) {
        btUpgradeDrawer.addEventListener('toggle', e => {
          if (e.target.open) renderBtUpgradeDrawer();
        });
      }
      document.getElementById('btnCopyBtUpgrades').addEventListener('click', () => {
        const items = getSavedBtUpgradesList().filter(it => it.upgraded);
        if (!items.length) { showToast('暂无已保存的 7.5+ 升级句'); return; }
        const text = items.map((it, i) =>
          (i + 1) + '. [' + it.title + ']\n中文：' + it.zh + '\n⭐ 7.5+：' + it.upgraded
        ).join('\n\n');
        copyTextSafely(text, '⭐ 雅思 7.5+ 升级句库');
      });
      document.getElementById('btUpgradeList').addEventListener('click', e => {
        const delBtn = e.target.closest('[data-btdel-pid]');
        if (!delBtn) return;
        const pid = delBtn.getAttribute('data-btdel-pid');
        const sIdx = delBtn.getAttribute('data-btdel-sidx');
        const recs = appState.readingStats && appState.readingStats.backTransRecords;
        if (recs && recs[pid] && recs[pid].reviews) {
          delete recs[pid].reviews[sIdx];
          if (getCurrentPassage().id === pid) {
            delete btAiReviews[Number(sIdx)];
            renderBackTransBox();
          }
          markDirtyAndSync();
          renderBtUpgradeDrawer();
          showToast('已删除该条升级句记录');
        }
      });

      document.getElementById('readingQuestionsBox').addEventListener('click', e => {
        const optBtn = e.target.closest('[data-rq]');
        if (!optBtn) return;
        const qi = Number(optBtn.getAttribute('data-rq'));
        const oi = Number(optBtn.getAttribute('data-ropt'));
        readingQuestionAnswers[qi] = oi;
        renderReadingPassage();
      });

      // ================================================================
      // AI RANDOM-WORD MICRO-PASSAGE GENERATOR (CLOUD/YUNYING VPN-FREE)
      // ================================================================
      let aiSamplePool = 'mastered';

      function syncAiCfgInputs() {
        const cfg = loadAiCfg();
        const u = document.getElementById('aiBaseUrlInput');
        const k = document.getElementById('aiApiKeyInput');
        const m = document.getElementById('aiModelInput');
        if (u) u.value = cfg.baseUrl;
        if (k) k.value = cfg.apiKey;
        if (m) m.value = cfg.model;
      }

      function readAiCfgFromInputs() {
        const u = document.getElementById('aiBaseUrlInput');
        const k = document.getElementById('aiApiKeyInput');
        const m = document.getElementById('aiModelInput');
        return {
          baseUrl: (u ? u.value : 'https://www.yyapi.cloud/v1').trim() || 'https://www.yyapi.cloud/v1',
          apiKey: (k ? k.value : '').trim(),
          model: (m ? m.value : 'deepseek-v4.1-flash').trim() || 'deepseek-v4.1-flash'
        };
      }

      function setAiStatus(msg, level = '') {
        const el = document.getElementById('aiGenStatus');
        if (!el) return;
        el.textContent = msg;
        el.className = 'ai-status-line' + (level ? ' ' + level : '');
      }

      function sampleWordsForAiPassage(poolType, count) {
        const cleanSingle = VOCAB_DATA.filter(w => {
          const low = w.word.toLowerCase();
          return !low.includes('...') && !low.includes('doing') && /^[a-z][a-z\s-]{1,28}$/i.test(w.word);
        });
        if (poolType === 'mastered') {
          const masteredPool = cleanSingle.filter(w => getWordStatus(w) === 'mastered');
          if (!masteredPool.length) return [];
          return shuffleArrayCopy(masteredPool).slice(0, Math.min(count, masteredPool.length));
        }
        let primary = [];
        if (poolType === 'weak') {
          const nbSet = new Set(appState.notebookIds || []);
          const coreWeak = cleanSingle.filter(w => {
            const st = getWordStatus(w);
            return nbSet.has(w.id) || st === 'starred' || st === 'forgotten';
          });
          const customWeak = (appState.customNotebook || [])
            .filter(c => c && /^[a-z][a-z\s-]{1,28}$/i.test(c.word || ''))
            .map(c => ({
              id: 'custom-' + String(c.word).toLowerCase(),
              word: c.word,
              pos: c.pos || 'word',
              meaning: c.meaning || ''
            }));
          const customPick = shuffleArrayCopy(customWeak).slice(0, Math.min(4, Math.ceil(count / 3)));
          primary = [...customPick, ...shuffleArrayCopy(coreWeak)];
        } else {
          primary = cleanSingle;
        }
        const picked = shuffleArrayCopy(primary).slice(0, count);
        if (picked.length < count) {
          const pickedIds = new Set(picked.map(w => w.id));
          const rest = shuffleArrayCopy(cleanSingle.filter(w => !pickedIds.has(w.id)));
          while (picked.length < count && rest.length) picked.push(rest.shift());
        }
        return picked;
      }

      function extractJsonObject(rawText) {
        const s = String(rawText || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
        const first = s.indexOf('{');
        const last = s.lastIndexOf('}');
        if (first === -1 || last === -1 || last <= first) {
          throw new Error('模型未返回有效 JSON 格式');
        }
        return JSON.parse(s.slice(first, last + 1));
      }

      function autoAnnotateTargetWords(rawBody, sampledWords) {
        // Normalize existing [[word|display]] first so canonical keys match sampledWords
        const canonMap = new Map(sampledWords.map(w => [w.word.toLowerCase(), w.word.toLowerCase()]));
        const parts = String(rawBody || '').split(/(\[\[[^|\]]+\|[^\]]+\]\])/g);
        const foundCanons = new Set();
        const outParts = [];

        // Build fallback regexes for words missing [[...]] markup
        const wordPatterns = sampledWords.map(w => {
          const base = w.word.toLowerCase();
          const forms = new Set([base]);
          if (IRREGULAR_FORMS[base]) {
            for (const f of IRREGULAR_FORMS[base]) forms.add(f);
          } else if (!base.includes(' ')) {
            forms.add(base + 's');
            forms.add(base + 'es');
            forms.add(base + 'ed');
            forms.add(base + 'd');
            forms.add(base + 'ing');
            if (base.endsWith('e') && base.length > 3) {
              forms.add(base.slice(0, -1) + 'ing');
              forms.add(base.slice(0, -1) + 'ed');
            }
            if (base.endsWith('y') && base.length > 3) {
              forms.add(base.slice(0, -1) + 'ies');
              forms.add(base.slice(0, -1) + 'ied');
            }
          }
          const escForms = [...forms].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^{}()|[\]\\$]/g, '\\$&'));
          return { canon: base, rx: new RegExp('\\b(' + escForms.join('|') + ')\\b', 'i') };
        });

        for (const seg of parts) {
          const bm = /^\[\[([^|\]]+)\|([^\]]+)\]\]$/.exec(seg);
          if (bm) {
            const c = bm[1].toLowerCase().trim();
            if (wordByLower.has(c)) {
              foundCanons.add(c);
              outParts.push('[[' + c + '|' + bm[2] + ']]');
            } else {
              outParts.push(bm[2]);
            }
          } else {
            outParts.push(seg);
          }
        }

        let bodyStr = outParts.join('');
        for (const wp of wordPatterns) {
          if (foundCanons.has(wp.canon)) continue;
          const segs = bodyStr.split(/(\[\[[^|\]]+\|[^\]]+\]\])/g);
          let replaced = false;
          for (let i = 0; i < segs.length; i++) {
            if (segs[i].startsWith('[[')) continue;
            const m = wp.rx.exec(segs[i]);
            if (m) {
              segs[i] = segs[i].slice(0, m.index) + '[[' + wp.canon + '|' + m[1] + ']]' + segs[i].slice(m.index + m[0].length);
              foundCanons.add(wp.canon);
              replaced = true;
              break;
            }
          }
          if (replaced) bodyStr = segs.join('');
        }
        return { body: bodyStr, foundCanons: [...foundCanons] };
      }

      document.getElementById('btnToggleAiGen').addEventListener('click', () => {
        const panel = document.getElementById('aiGenPanel');
        const isHidden = panel.classList.contains('hidden');
        panel.classList.toggle('hidden', !isHidden);
        document.getElementById('btnToggleAiGen').setAttribute('aria-expanded', isHidden ? 'true' : 'false');
        if (isHidden) syncAiCfgInputs();
      });

      document.getElementById('btnToggleAiCfg').addEventListener('click', () => {
        const box = document.getElementById('aiCfgBox');
        const isHidden = box.classList.contains('hidden');
        box.classList.toggle('hidden', !isHidden);
        document.getElementById('btnToggleAiCfg').setAttribute('aria-expanded', isHidden ? 'true' : 'false');
        if (isHidden) syncAiCfgInputs();
      });

      document.getElementById('btnToggleKeyVis').addEventListener('click', () => {
        const inp = document.getElementById('aiApiKeyInput');
        inp.type = inp.type === 'password' ? 'text' : 'password';
      });

      document.getElementById('aiPoolRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-aipool]');
        if (!btn) return;
        aiSamplePool = btn.getAttribute('data-aipool');
        document.querySelectorAll('#aiPoolRow [data-aipool]').forEach(b => b.classList.toggle('active', b === btn));
      });

      document.getElementById('aiPresetRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-aipreset]');
        if (!btn) return;
        const p = btn.getAttribute('data-aipreset');
        const urlEl = document.getElementById('aiBaseUrlInput');
        const modEl = document.getElementById('aiModelInput');
        if (p === 'yyapi') {
          urlEl.value = 'https://www.yyapi.cloud/v1';
          if (!modEl.value.trim()) modEl.value = 'deepseek-v4.1-flash';
        } else if (p === 'deepseek') {
          urlEl.value = 'https://api.deepseek.com/v1';
          modEl.value = 'deepseek-chat';
        } else if (p === 'siliconflow') {
          urlEl.value = 'https://api.siliconflow.cn/v1';
          modEl.value = 'Qwen/Qwen2.5-7B-Instruct';
        }
        saveAiCfg(readAiCfgFromInputs());
        setAiStatus('已切换预设接口，记得填好并保存你的 API Key', '');
      });

      document.getElementById('aiQuickModelRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-aimodel]');
        if (!btn) return;
        document.getElementById('aiModelInput').value = btn.getAttribute('data-aimodel');
        saveAiCfg(readAiCfgFromInputs());
      });

      document.getElementById('aiModelSelect').addEventListener('change', e => {
        if (e.target.value) {
          document.getElementById('aiModelInput').value = e.target.value;
          saveAiCfg(readAiCfgFromInputs());
        }
      });

      document.getElementById('btnAiSaveCfg').addEventListener('click', () => {
        const cfg = readAiCfgFromInputs();
        saveAiCfg(cfg);
        if (getActiveSyncKey()) {
          pushCloudProgress(false);
          setAiStatus('✅ 已保存并同步至云端（台式机 / 笔记本 / 手机同口令自动生效）', 'ok');
          showToast('☁️ API 配置已保存并同步到云端');
        } else {
          setAiStatus('✅ 已保存到本机浏览器（在右上角绑定私人口令后可三端同步）', 'ok');
          showToast('🔒 API 配置已保存到本机');
        }
      });

      document.getElementById('btnAiFetchModels').addEventListener('click', async () => {
        const cfg = readAiCfgFromInputs();
        if (!cfg.apiKey) {
          setAiStatus('⚠️ 请先输入 API Key 再拉取模型列表', 'err');
          document.getElementById('aiApiKeyInput').focus();
          return;
        }
        saveAiCfg(cfg);
        setAiStatus('⏳ 正在拉取可用模型列表...', '');
        try {
          const res = await fetch(cfg.baseUrl.replace(/\/+$/, '') + '/models', {
            headers: { Authorization: 'Bearer ' + cfg.apiKey }
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          const ids = (Array.isArray(data.data) ? data.data : []).map(x => x.id).filter(Boolean).slice(0, 60);
          if (!ids.length) throw new Error('接口未返回模型列表');
          let activeModel = cfg.model;
          let autoSwitched = false;
          if (!ids.includes(activeModel)) {
            activeModel = ids[0];
            autoSwitched = true;
            document.getElementById('aiModelInput').value = activeModel;
            saveAiCfg(readAiCfgFromInputs());
          }
          const sel = document.getElementById('aiModelSelect');
          sel.innerHTML = ids.map(id => '<option value="' + esc(id) + '"' + (id === activeModel ? ' selected' : '') + '>' + esc(id) + '</option>').join('');
          sel.value = activeModel;
          sel.classList.remove('hidden');
          setAiStatus(
            autoSwitched
              ? ('✅ 已拉取 ' + ids.length + ' 个模型，原模型无权限已自动切换为：' + activeModel)
              : ('✅ 已拉取 ' + ids.length + ' 个可用模型，可在下拉框中切换'),
            'ok'
          );
        } catch (err) {
          setAiStatus('❌ 拉取模型失败：' + err.message, 'err');
        }
      });

      document.getElementById('btnAiTestConn').addEventListener('click', async () => {
        const cfg = readAiCfgFromInputs();
        if (!cfg.apiKey) {
          setAiStatus('⚠️ 请先粘贴 API Key 再测试连接', 'err');
          document.getElementById('aiApiKeyInput').focus();
          return;
        }
        saveAiCfg(cfg);
        setAiStatus('⏳ 正在测试接口与模型连通性...', '');
        const t0 = Date.now();
        try {
          const res = await fetch(cfg.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + cfg.apiKey
            },
            body: JSON.stringify({
              model: cfg.model,
              messages: [{ role: 'user', content: 'Reply with OK only.' }],
              max_tokens: 16
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error((data.error && data.error.message) || ('HTTP ' + res.status));
          const ms = Date.now() - t0;
          setAiStatus('✅ 连接成功！模型 ' + cfg.model + ' 响应正常（' + ms + 'ms）', 'ok');
          showToast('✅ 云影/API 测试连通成功');
        } catch (err) {
          setAiStatus('❌ 连接失败：' + err.message, 'err');
        }
      });

      document.getElementById('btnAiGenerate').addEventListener('click', async () => {
        const cfg = readAiCfgFromInputs();
        if (!cfg.apiKey) {
          document.getElementById('aiCfgBox').classList.remove('hidden');
          document.getElementById('btnToggleAiCfg').setAttribute('aria-expanded', 'true');
          document.getElementById('aiApiKeyInput').focus();
          setAiStatus('⚠️ 请先粘贴 API Key 并点“保存并同步云端”（只需填一次，三端共享）', 'err');
          showToast('请先填写 API Key');
          return;
        }
        saveAiCfg(cfg);

        const count = Number(document.getElementById('aiWordCountSelect').value) || 12;
        const topic = document.getElementById('aiTopicSelect').value || '随机雅思高频话题';
        const sampled = sampleWordsForAiPassage(aiSamplePool, count);
        if (!sampled.length) {
          setAiStatus('⚠️ 暂无「已掌握」单词，请先在「🎯 20词分组学新词」完成 1 组（或切换为「全库随机抽词」）', 'err');
          showToast('暂无已掌握单词，请先完成 1 组学新词或切为全库随机');
          return;
        }
        const wordSpec = sampled.map(w => w.word + ' (' + formatPosMeaning(w.pos, w.meaning) + ')').join('；');

        const genBtn = document.getElementById('btnAiGenerate');
        genBtn.disabled = true;
        const prevBtnTxt = genBtn.textContent;
        const startedAt = Date.now();
        let recvChars = 0;
        let thinkingChars = 0;
        const updateGenProgress = () => {
          const sec = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
          const tail = recvChars > 0
            ? ('已收 ' + recvChars + ' 字')
            : (thinkingChars > 0 ? '模型推理中' : '等待首字');
          genBtn.textContent = '⏳ 生成中 ' + sec + 's（' + tail + '）';
          setAiStatus('🎲 已抽取 ' + sampled.length + ' 词 · ' + cfg.model + ' 已耗时 ' + sec + 's（' + tail + '）...', '');
        };
        genBtn.textContent = '⏳ 正在抽词并连接模型...';
        setAiStatus('🎲 已抽取 ' + sampled.length + ' 词，正在请求 ' + cfg.model + ' 编写雅思短文...', '');
        const progTimer = setInterval(updateGenProgress, 1000);

        const actualCount = sampled.length;
        const minWords = Math.max(180, Math.round(actualCount * 20));
        const maxWords = Math.max(240, Math.round(actualCount * 24 + 20));
        const paraTarget = actualCount <= 10 ? 2 : 3;
        const isRandomTopic = topic.includes('随机');

        const sysPrompt =
          'You are a senior Cambridge IELTS Academic Reading test writer crafting an authentic excerpt in the editorial style of The Economist, New Scientist, and Cambridge IELTS 18-20. ' +
          'Write ONE cohesive ' + minWords + '-' + maxWords + ' word passage across ' + paraTarget + ' well-structured paragraphs (separated by \\n\\n in body) that weaves ALL target words naturally without sounding stitched together. ' +
          'Return ONLY valid JSON with exact keys: {"logicOutline":["Paragraph 1 single-thread arc","Paragraph 2 arc"...],"title":"...","topic":"...","body":"plain English passage with \\n\\n between paragraphs and no special brackets","zhSentences":["第1句中文译文","第2句中文译文"],"questions":[{"q":"...","options":["TRUE","FALSE","NOT GIVEN"],"answer":0,"explain":"..."},{"q":"...","options":["...","...","..."],"answer":1,"explain":"..."},{"q":"...","options":["...","...","..."],"answer":2,"explain":"..."}]}.';
        const userPrompt =
          (isRandomTopic
            ? 'Topic selection: FIRST inspect ALL target words below and choose ONE realistic real-world case study, research finding, or industry phenomenon where EVERY word fits organically together.\n'
            : 'Topic focus: ' + topic + ' — anchor the entire passage in ONE concrete real-world case study, research study, or historical development within this topic.\n') +
          'Target words to weave naturally (use EVERY word with accurate POS and idiomatic collocations):\n' + wordSpec + '\n\n' +
          'Strict quality rules:\n' +
          '1. Plan logicOutline first (' + paraTarget + ' concise steps showing cause-effect, contrast, evidence, and grounded implication) BEFORE writing body.\n' +
          '2. Single continuous narrative thread across all ' + paraTarget + ' paragraphs: NEVER jump to unrelated subtopics just to force a vocabulary word. Connect sentences via clear logic and natural reference links (this shift, such measures, the researchers, the resulting shortfall).\n' +
          '3. Spread target words evenly across sentences (at most 1-2 target words per sentence) inside ' + minWords + '-' + maxWords + ' words total.\n' +
          '4. STRICTLY FORBIDDEN AI clichés: do NOT use "In conclusion", "One notable tendency", "took a positive twist", "It is worth noting", "In today\'s fast-paced world", "plays a vital role", or "delve into". End with a nuanced, realistic implication rather than a forced moral.\n' +
          '5. zhSentences must be an array of natural Chinese translations matching EVERY English sentence in body 1-to-1 in exact order.\n' +
          '6. questions must have 3 IELTS-style questions (1 TRUE/FALSE/NOT GIVEN + 2 paraphrase-based multiple-choice questions), answer is 0-based index, explain is concise Chinese.';

        try {
          const rawContent = await callAiChatCompletions(
            cfg,
            {
              model: cfg.model,
              temperature: 0.65,
              messages: [
                { role: 'system', content: sysPrompt },
                { role: 'user', content: userPrompt }
              ]
            },
            {
              stream: true,
              timeoutMs: 110000,
              onProgress: (cLen, rLen) => {
                recvChars = cLen;
                thinkingChars = rLen;
              }
            }
          );
          const parsed = extractJsonObject(rawContent);
          if (!parsed.body || !parsed.title) throw new Error('返回 JSON 缺少 title 或 body');

          const annotated = autoAnnotateTargetWords(parsed.body, sampled);
          const clozeList = annotated.foundCanons.slice(0, 6);
          const cleanQs = Array.isArray(parsed.questions)
            ? parsed.questions.slice(0, 3).map(q => ({
                q: String(q.q || ''),
                options: Array.isArray(q.options) && q.options.length ? q.options.map(String) : ['TRUE', 'FALSE', 'NOT GIVEN'],
                answer: Number(q.answer) || 0,
                explain: String(q.explain || '')
              }))
            : [];

          const cleanZhSents = Array.isArray(parsed.zhSentences)
            ? parsed.zhSentences.map(x => String(x || '').trim()).filter(Boolean)
            : [];
          const cleanOutline = Array.isArray(parsed.logicOutline)
            ? parsed.logicOutline.map(x => String(x || '').trim()).filter(Boolean)
            : [];
          const newPassage = {
            id: 'ai-' + Date.now(),
            isAi: true,
            badge: '✨ AI 抽词生成 · ' + (aiSamplePool === 'mastered' ? '已掌握词库' : (aiSamplePool === 'weak' ? '错词优先' : '全库随机')),
            topic: String(parsed.topic || topic.replace(/^随机/, '')).slice(0, 12),
            title: String(parsed.title),
            ...(cleanOutline.length ? { logicOutline: cleanOutline } : {}),
            targetWords: annotated.foundCanons.length ? annotated.foundCanons : sampled.map(w => w.word.toLowerCase()),
            clozeWords: clozeList,
            body: annotated.body,
            zh: String(parsed.zh || (cleanZhSents.length ? cleanZhSents.join('') : '（暂无译文）')),
            zhSentences: cleanZhSents.length ? cleanZhSents : undefined,
            questions: cleanQs
          };

          if (!appState.readingStats) appState.readingStats = { readIds: [], savedPassages: [], backTransRecords: {} };
          if (!Array.isArray(appState.readingStats.savedPassages)) appState.readingStats.savedPassages = [];
          appState.readingStats.savedPassages.unshift(newPassage);
          if (appState.readingStats.savedPassages.length > 30) {
            appState.readingStats.savedPassages = appState.readingStats.savedPassages.slice(0, 30);
          }

          currentPassageIdx = 0;
          resetPassageSessionState();
          document.getElementById('aiGenPanel').classList.add('hidden');
          document.getElementById('btnToggleAiGen').setAttribute('aria-expanded', 'false');
          markDirtyAndSync();
          renderReadingNav();
          renderReadingPassage();
          setAiStatus('✅ 已生成并保存！命中 ' + annotated.foundCanons.length + '/' + sampled.length + ' 个抽取词（已随云端同步）', 'ok');
          showToast('✨ 新短文已生成并保存（命中 ' + annotated.foundCanons.length + '/' + sampled.length + ' 词）');
        } catch (err) {
          const msg = err.name === 'AbortError' ? '请求超时（90s），建议切换 deepseek-v4.1-flash 或重试' : err.message;
          setAiStatus('❌ 生成失败：' + msg, 'err');
          showToast('❌ 生成失败，请检查接口/模型设置');
        } finally {
          clearInterval(progTimer);
          genBtn.disabled = false;
          genBtn.textContent = prevBtnTxt;
        }
      });

      function getFeedWords() {
        if (feedSource === 'notebook') {
          const ids = new Set(appState.notebookIds || []);
          const customItems = (appState.customNotebook || []).map(cw => ({
            isCustom: true,
            word: cw.word,
            pos: cw.pos || '',
            meaning: cw.meaning || '',
            collocation: cw.collocation || '',
            example_en: cw.example_en || cw.word,
            example_zh: cw.example_zh || ''
          }));
          return [...customItems, ...VOCAB_DATA.filter(w => ids.has(w.id))];
        }
        if (feedSource === 'weak') {
          return VOCAB_DATA.filter(w => {
            const st = getWordStatus(w);
            return st === 'starred' || st === 'forgotten';
          }).slice(0, 24);
        }
        return VOCAB_DATA.filter(w => getWordStatus(w) === 'mastered').slice(0, 24);
      }

      function renderReadingFeed() {
        const listEl = document.getElementById('readingFeedList');
        if (!listEl) return;
        const words = getFeedWords();
        document.getElementById('btnFeedToggleZh').textContent = feedHideZh ? '🈶 显示中文译文' : '🙈 隐藏中文译文';
        if (!words.length) {
          listEl.innerHTML = '<div class="train-card" style="text-align:center;color:var(--muted);">当前分组暂无词条，可切换上方来源或在刷词/阅读时把卡壳词加入 📌 生词本。</div>';
          return;
        }
        listEl.innerHTML = words.map((w, idx) => {
          if (w.isCustom) {
            return '<div class="rd-sentence-item">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">' +
                '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                  '<span style="font-size:12px;font-weight:800;color:var(--muted);">' + String(idx + 1).padStart(2, '0') + '</span>' +
                  '<strong style="font-size:15px;color:var(--ink);">' + esc(w.word) + '</strong>' +
                  '<span class="date-badge">📖 阅读摘录</span>' +
                  (w.collocation ? '<span class="date-badge">🔗 ' + esc(w.collocation) + '</span>' : '') +
                '</div>' +
                '<div style="display:flex;gap:5px;">' +
                  '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(w.example_en || w.word) + '" style="min-height:28px;padding:2px 8px;font-size:12px;">🔊 朗读</button>' +
                  '<button type="button" class="btn btn-sm" data-feedcustomdel="' + esc(w.word) + '">✓ 熟了</button>' +
                '</div>' +
              '</div>' +
              '<div style="font-family:var(--font-serif);font-size:16px;line-height:1.65;color:var(--ink);">' + highlightExampleTarget(w.example_en || w.word, w.word) + '</div>' +
              '<div class="' + (feedHideZh ? 'hidden' : '') + '" style="margin-top:4px;font-size:13px;color:var(--ink-2);">' + (w.example_zh ? esc(w.example_zh) + ' ' : '') + '<span style="color:var(--muted);">（' + esc(w.word) + ': ' + esc(w.meaning) + '）</span></div>' +
            '</div>';
          }
          const st = getWordStatus(w);
          const isWeak = st === 'starred' || st === 'forgotten';
          return '<div class="rd-sentence-item' + (isWeak ? ' is-weak-sent' : '') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<span style="font-size:12px;font-weight:800;color:var(--muted);">' + String(idx + 1).padStart(2, '0') + '</span>' +
                '<strong style="font-size:15px;color:var(--ink);">' + esc(w.word) + '</strong>' +
                '<span class="status-badge st-' + st + '">' + STATUS_LABELS[st] + '</span>' +
                (w.collocation ? '<span class="date-badge">🔗 ' + esc(w.collocation) + '</span>' : '') +
              '</div>' +
              '<div style="display:flex;gap:5px;">' +
                '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(w.example_en) + '" style="min-height:28px;padding:2px 8px;font-size:12px;">🔊 朗读例句</button>' +
                '<button type="button" class="btn btn-sm" data-feeddel="' + w.id + '">✓ 熟了</button>' +
              '</div>' +
            '</div>' +
            '<div style="font-family:var(--font-serif);font-size:16px;line-height:1.65;color:var(--ink);">' + highlightExampleTarget(w.example_en, w.word) + '</div>' +
            '<div class="' + (feedHideZh ? 'hidden' : '') + '" style="margin-top:4px;font-size:13px;color:var(--ink-2);">' + esc(w.example_zh) + ' <span style="color:var(--muted);">（' + esc(w.word) + ': ' + esc(w.meaning) + '）</span></div>' +
          '</div>';
        }).join('');
        refreshAllFilterSummaries();
      }

      document.getElementById('feedSourceRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-fsrc]');
        if (!btn) return;
        feedSource = btn.getAttribute('data-fsrc');
        document.querySelectorAll('#feedSourceRow [data-fsrc]').forEach(b => {
          b.classList.toggle('active', b === btn);
        });
        renderReadingFeed();
      });
      document.getElementById('btnFeedToggleZh').addEventListener('click', () => {
        feedHideZh = !feedHideZh;
        renderReadingFeed();
      });
      document.getElementById('btnFeedAiPrompt').addEventListener('click', () => {
        const words = getFeedWords().slice(0, 14);
        if (!words.length) { showToast('当前没有可用于生成短文的生词'); return; }
        const listStr = words.map(w => w.word + ' (' + formatPosMeaning(w.pos, w.meaning) + ')').join('、');
        const prompt = [
          '请用下面这组雅思核心词汇，帮我创作一篇 120–150 词左右的 Band 7.5 雅思阅读风格短文（可围绕科技、城市规划、教育或环境话题），把所有目标词自然融入故事语境并加粗标出：',
          '',
          listStr,
          '',
          '要求：① 特别注意词性精准（例如如果标注了 v. 要当动词用）；② 附带全文中文翻译；③ 出 2 道雅思阅读 TRUE/FALSE/NOT GIVEN 小题供我检验是否真正读懂。'
        ].join('\n');
        copyTextSafely(prompt, '🤖 AI 定制语境短文指令');
      });
      document.getElementById('readingFeedList').addEventListener('click', e => {
        const cBtn = e.target.closest('[data-feedcustomdel]');
        if (cBtn) {
          toggleCustomNotebookWord({ word: cBtn.getAttribute('data-feedcustomdel') });
          renderReadingFeed();
          showToast('👍 已移出生词本');
          return;
        }
        const btn = e.target.closest('[data-feeddel]');
        if (!btn) return;
        const w = wordById.get(btn.getAttribute('data-feeddel'));
        if (!w) return;
        if (feedSource === 'notebook') {
          toggleNotebookWord(w.id);
        } else {
          setWordStatus(w, 'mastered', { resetStat: true });
        }
        renderReadingFeed();
        showToast('👍 已标记熟悉（移出当前清单 / 标为已掌握）');
      });

      // ================================================================
      // INDEPENDENT READING VOCAB BOOK (看词知意 · 不考拼写)
      // ================================================================
      let rvStatusFilter = 'all';
      let rvSourceFilter = 'all';
      let rvSearchQuery = '';
      let rvMaskZh = false;
      let rvFlashOpen = false;
      let rvFlashReveal = false;
      let rvFlashIdx = 0;

      function getFilteredReadingVocab() {
        const list = Array.isArray(appState.readingVocab) ? appState.readingVocab : [];
        const q = rvSearchQuery.trim().toLowerCase();
        return list.filter(it => {
          if (!it || !it.word) return false;
          if (rvStatusFilter === 'todo' && it.known) return false;
          if (rvStatusFilter === 'known' && !it.known) return false;
          if (rvSourceFilter !== 'all' && String(it.source || '未分组') !== rvSourceFilter) return false;
          if (q) {
            const hay = (it.word + ' ' + (it.meaning || '') + ' ' + (it.source || '') + ' ' + (it.collocation || '')).toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
      }

      function refreshReadingVocabUi() {
        const list = Array.isArray(appState.readingVocab) ? appState.readingVocab : [];
        const tabCnt = document.getElementById('rvocabTabCount');
        if (tabCnt) tabCnt.textContent = list.length;
        if (readingSubMode === 'rvocab') renderReadingVocabPane();
      }

      function renderRvFlashCard(pool) {
        const stage = document.getElementById('rvFlashStage');
        if (!stage) return;
        if (!rvFlashOpen) {
          stage.classList.add('hidden');
          stage.innerHTML = '';
          return;
        }
        stage.classList.remove('hidden');
        const todoPool = pool.filter(x => !x.known);
        const activePool = todoPool.length ? todoPool : pool;
        if (!activePool.length) {
          stage.innerHTML = '<div class="rv-flash-card"><div style="color:var(--muted);font-size:14px;">当前筛选下暂无阅读生词可速刷</div></div>';
          return;
        }
        if (rvFlashIdx >= activePool.length) rvFlashIdx = 0;
        const cur = activePool[rvFlashIdx];
        stage.innerHTML =
          '<div class="rv-flash-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted);margin-bottom:8px;">' +
              '<span>⚡ 看词知意速刷（' + (rvFlashIdx + 1) + ' / ' + activePool.length + '）</span>' +
              '<span class="date-badge">' + esc(cur.source || '阅读生词') + '</span>' +
            '</div>' +
            '<div class="rv-flash-word">' + esc(cur.word) + '</div>' +
            '<div style="display:flex;justify-content:center;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' +
              (cur.ipa ? '<span style="font-family:var(--font-mono);font-size:13px;color:var(--muted);">' + esc(cur.ipa) + '</span>' : '') +
              (!rvFlashReveal && cur.pos ? '<span class="prompt-pos" style="margin:0;">' + esc(cur.pos) + '</span>' : '') +
              '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(cur.word) + '" style="min-height:28px;padding:2px 9px;font-size:12px;">🔊 朗读</button>' +
            '</div>' +
            '<div class="rv-flash-reveal" id="rvFlashRevealBox">' +
              (rvFlashReveal
                ? '<div style="font-size:16px;font-weight:800;color:var(--ink);margin-bottom:4px;">' + (cur.pos && cur.meaning && !/^(?:v|n|adj|adv|prep|conj|pron|phr)\./i.test(String(cur.meaning).trim()) ? ('<span class="pos-inline-tag">' + esc(cur.pos) + '</span> ') : '') + esc(cur.meaning || '（暂无释义）') + '</div>' +
                  (cur.contextExplain ? '<div style="font-size:13px;color:var(--cobalt);margin-bottom:4px;">📍 ' + esc(cur.contextExplain) + '</div>' : '') +
                  (cur.collocation ? '<div style="font-size:12.5px;color:var(--ink-2);margin-bottom:3px;">🔗 ' + esc(cur.collocation) + '</div>' : '') +
                  (cur.example_en ? '<div style="font-size:12.5px;color:var(--muted);">📖 ' + esc(cur.example_en) + '</div>' : '')
                : '<div style="text-align:center;color:var(--cobalt);font-weight:700;font-size:13.5px;">👀 点击此处揭晓中文释义（无需拼写）</div>'
              ) +
            '</div>' +
            '<div style="display:flex;justify-content:center;gap:10px;margin-top:12px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-success btn-sm" id="btnRvFlashKnown">✓ 认识（标为已眼熟）</button>' +
              '<button type="button" class="btn btn-sm" id="btnRvFlashBlur">↻ 仍模糊（下一词）</button>' +
            '</div>' +
          '</div>';
        const revBox = document.getElementById('rvFlashRevealBox');
        if (revBox) revBox.addEventListener('click', () => { rvFlashReveal = !rvFlashReveal; renderRvFlashCard(pool); });
        const kBtn = document.getElementById('btnRvFlashKnown');
        if (kBtn) kBtn.addEventListener('click', () => {
          rvFlashReveal = false;
          toggleReadingVocabKnown(cur.word, true);
        });
        const bBtn = document.getElementById('btnRvFlashBlur');
        if (bBtn) bBtn.addEventListener('click', () => {
          rvFlashReveal = false;
          rvFlashIdx = (rvFlashIdx + 1) % activePool.length;
          renderRvFlashCard(pool);
        });
      }

      function renderReadingVocabPane() {
        const list = Array.isArray(appState.readingVocab) ? appState.readingVocab : [];
        const tabCnt = document.getElementById('rvocabTabCount');
        if (tabCnt) tabCnt.textContent = list.length;
        const knownCnt = list.filter(x => x && x.known).length;
        const todoCnt = list.length - knownCnt;
        const cAll = document.getElementById('rvCntAll');
        const cTodo = document.getElementById('rvCntTodo');
        const cKnown = document.getElementById('rvCntKnown');
        const cStats = document.getElementById('rvCountStats');
        if (cAll) cAll.textContent = list.length;
        if (cTodo) cTodo.textContent = todoCnt;
        if (cKnown) cKnown.textContent = knownCnt;
        if (cStats) cStats.textContent = '共 ' + list.length + ' 词 · 待眼熟 ' + todoCnt;

        const sel = document.getElementById('rvSourceSelect');
        if (sel) {
          const sources = [...new Set(list.map(x => String((x && x.source) || '未分组')).filter(Boolean))];
          sel.innerHTML = '<option value="all">全部来源 (' + list.length + ')</option>' +
            sources.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
          sel.value = sources.includes(rvSourceFilter) ? rvSourceFilter : 'all';
          rvSourceFilter = sel.value;
        }

        const maskBtn = document.getElementById('btnRvMaskToggle');
        if (maskBtn) {
          maskBtn.classList.toggle('btn-primary', rvMaskZh);
          maskBtn.textContent = rvMaskZh ? '👁️ 退出遮中文' : '🙈 遮中文自测';
        }
        const flashBtn = document.getElementById('btnRvFlashToggle');
        if (flashBtn) flashBtn.textContent = rvFlashOpen ? '✕ 关闭速刷' : '⚡ 看词知意速刷';

        const filtered = getFilteredReadingVocab();
        renderRvFlashCard(filtered);

        const listEl = document.getElementById('readingVocabList');
        if (!listEl) return;
        if (!filtered.length) {
          listEl.innerHTML = '<div class="train-card" style="text-align:center;color:var(--muted);">暂无符合条件的阅读生词；在微短文或「阅读1精读网页」收录的生词会集中展示在这里。</div>';
          return;
        }
        listEl.innerHTML = filtered.map((it, idx) => {
          return '<div class="rv-item' + (it.known ? ' is-known' : '') + (rvMaskZh ? ' is-masked' : '') + '">' +
            '<div style="min-width:0;flex:1;">' +
              '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:4px;">' +
                '<span style="font-size:12px;font-weight:800;color:var(--muted);">' + String(idx + 1).padStart(2, '0') + '</span>' +
                '<strong style="font-family:var(--font-serif);font-size:17px;color:var(--ink);">' + esc(it.word) + '</strong>' +
                (it.ipa ? '<span style="font-family:var(--font-mono);font-size:12px;color:var(--muted);">' + esc(it.ipa) + '</span>' : '') +
                '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(it.word) + '" style="min-height:26px;padding:1px 8px;font-size:12px;">🔊</button>' +
                (it.source ? '<span class="date-badge">' + esc(it.source) + '</span>' : '') +
              '</div>' +
              (rvMaskZh ? '<span class="rv-meaning-mask" data-rvmask>🙈 点击看中文意思</span>' : '') +
              '<div class="rv-meaning-body">' +
                '<div style="font-size:14px;font-weight:700;color:var(--ink-2);">' + (it.pos && it.meaning && !/^(?:v|n|adj|adv|prep|conj|pron|phr)\./i.test(String(it.meaning).trim()) ? ('<span class="pos-inline-tag">' + esc(it.pos) + '</span> ') : '') + esc(it.meaning || '（暂无释义）') + '</div>' +
                (it.contextExplain ? '<div style="font-size:12.5px;color:var(--cobalt);margin-top:2px;">📍 ' + esc(it.contextExplain) + '</div>' : '') +
                (it.collocation ? '<div style="font-size:12.5px;color:var(--muted);margin-top:2px;">🔗 ' + esc(it.collocation) + '</div>' : '') +
                (it.example_en ? '<div style="font-size:12.5px;color:var(--muted);margin-top:2px;">📖 ' + esc(it.example_en) + '</div>' : '') +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:5px;align-items:center;flex-shrink:0;">' +
              '<button type="button" class="btn btn-sm' + (it.known ? ' btn-success' : '') + '" data-rvknown="' + esc(it.word) + '">' + (it.known ? '🟢 已眼熟' : '🟡 标为眼熟') + '</button>' +
              '<button type="button" class="btn btn-sm" data-rvdel="' + esc(it.word) + '" title="从阅读生词本删除">✕</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }

      const rvFilterRowEl = document.getElementById('rvFilterRow');
      if (rvFilterRowEl) {
        rvFilterRowEl.addEventListener('click', e => {
          const btn = e.target.closest('[data-rvstatus]');
          if (!btn) return;
          rvStatusFilter = btn.getAttribute('data-rvstatus');
          rvFilterRowEl.querySelectorAll('[data-rvstatus]').forEach(b => b.classList.toggle('active', b === btn));
          rvFlashIdx = 0;
          rvFlashReveal = false;
          renderReadingVocabPane();
        });
      }
      const rvSourceSel = document.getElementById('rvSourceSelect');
      if (rvSourceSel) rvSourceSel.addEventListener('change', e => { rvSourceFilter = e.target.value; rvFlashIdx = 0; renderReadingVocabPane(); });
      const rvSearchEl = document.getElementById('rvSearchInput');
      if (rvSearchEl) rvSearchEl.addEventListener('input', e => { rvSearchQuery = e.target.value; rvFlashIdx = 0; renderReadingVocabPane(); });
      const rvMaskBtnEl = document.getElementById('btnRvMaskToggle');
      if (rvMaskBtnEl) rvMaskBtnEl.addEventListener('click', () => { rvMaskZh = !rvMaskZh; renderReadingVocabPane(); });
      const rvFlashBtnEl = document.getElementById('btnRvFlashToggle');
      if (rvFlashBtnEl) rvFlashBtnEl.addEventListener('click', () => { rvFlashOpen = !rvFlashOpen; rvFlashReveal = false; renderReadingVocabPane(); });
      const rvCopyBtnEl = document.getElementById('btnRvCopyList');
      if (rvCopyBtnEl) rvCopyBtnEl.addEventListener('click', () => {
        const list = getFilteredReadingVocab();
        if (!list.length) { showToast('当前阅读生词本为空'); return; }
        const txt = list.map((it, i) => (i + 1) + '. ' + it.word + (it.ipa ? ' ' + it.ipa : '') + (it.pos ? ' ' + it.pos : '') + ' — ' + it.meaning + (it.source ? ' [' + it.source + ']' : '')).join('\n');
        copyTextSafely(txt, '📗 阅读生词本词表');
      });
      const rvListEl = document.getElementById('readingVocabList');
      if (rvListEl) {
        rvListEl.addEventListener('click', e => {
          const kBtn = e.target.closest('[data-rvknown]');
          if (kBtn) {
            const k = toggleReadingVocabKnown(kBtn.getAttribute('data-rvknown'));
            showToast(k ? '🟢 已标为眼熟' : '🟡 已切回待眼熟');
            return;
          }
          const dBtn = e.target.closest('[data-rvdel]');
          if (dBtn) {
            removeReadingVocabWord(dBtn.getAttribute('data-rvdel'));
            showToast('已从阅读生词本移出');
            return;
          }
          const row = e.target.closest('.rv-item');
          if (row && rvMaskZh) row.classList.toggle('is-revealed');
        });
      }

      // ================================================================
      // MODULE 1B: LISTENING DICTATION & WEAK-FORM LINKING DRILLS
      // ================================================================
      let listenCat = 'all';
      let listenSource = 'all';
      let listenMode = 'dictate'; // 'dictate' | 'flash'
      let listenSpeed = 1.0;
      let listenShowContext = true;
      let currentListenItem = null;
      let currentListenIsRetry = false;
      let listenStep = 0;
      let listenSubmitted = false;
      let listenRetryQueue = [];
      let listenRecentIds = [];
      let listenHintLevel = 0;

      function getListenStats() {
        if (!appState.listeningStats) appState.listeningStats = { done: 0, right: 0, masteredIds: [] };
        if (!Array.isArray(appState.listeningStats.masteredIds)) appState.listeningStats.masteredIds = [];
        return appState.listeningStats;
      }

      function normListen(str) {
        return String(str || '')
          .toLowerCase()
          .replace(/[’‘]/g, "'")
          .replace(/[,?.!;:—–\-]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }

      function getFilteredListenPool() {
        return LISTENING_DRILLS.filter(d => {
          if (listenCat !== 'all' && d.category !== listenCat) return false;
          if (listenSource !== 'all' && d.source !== listenSource) return false;
          return true;
        });
      }

      function updateListenHeader() {
        const ls = getListenStats();
        const masterEl = document.getElementById('listenMasteredInfo');
        if (masterEl) {
          masterEl.textContent = '已攻克 ' + ls.masteredIds.length + ' / ' + LISTENING_DRILLS.length + ' 句';
        }
        const stepEl = document.getElementById('listenStepInfo');
        if (stepEl) {
          const acc = ls.done ? Math.round((ls.right / ls.done) * 100) : 0;
          stepEl.textContent = '第 ' + Math.max(1, listenStep) + ' 句 · 精准度 ' + acc + '%';
        }
        refreshAllFilterSummaries();
      }

      function renderListenMaskedHtml(item) {
        const safe = esc(item.maskedEn || '');
        return safe.replace(/\[___\]/g, '<span class="listen-blank">[ ___ ]</span>');
      }

      function renderListenFullHighlightHtml(item) {
        const full = String(item.fullEn || '');
        const target = String(item.target || '');
        const idx = full.toLowerCase().indexOf(target.toLowerCase());
        if (idx === -1) return esc(full);
        return (
          esc(full.slice(0, idx)) +
          '<span class="listen-target-hl">' + esc(full.slice(idx, idx + target.length)) + '</span>' +
          esc(full.slice(idx + target.length))
        );
      }

      function pickNextListening(autoSpeak = false) {
        stopEnglishAudio();
        const pool = getFilteredListenPool();
        if (!pool.length) return;
        listenStep++;
        listenSubmitted = false;
        listenHintLevel = 0;
        currentListenIsRetry = false;
        listenShowContext = listenMode === 'dictate';

        const dueIdx = listenRetryQueue.findIndex(r => listenStep >= r.dueAt);
        if (dueIdx !== -1) {
          const due = listenRetryQueue.splice(dueIdx, 1)[0];
          const found = pool.find(d => d.id === due.id);
          if (found) {
            currentListenItem = found;
            currentListenIsRetry = true;
          }
        }

        if (!currentListenIsRetry) {
          const ls = getListenStats();
          const unmastered = pool.filter(d => !ls.masteredIds.includes(d.id) && !listenRecentIds.includes(d.id));
          const notRecent = pool.filter(d => !listenRecentIds.includes(d.id));
          const cand = unmastered.length ? unmastered : (notRecent.length ? notRecent : pool);
          currentListenItem = cand[Math.floor(Math.random() * cand.length)];
        }

        listenRecentIds.push(currentListenItem.id);
        if (listenRecentIds.length > 6) listenRecentIds.shift();
        renderListenCard(autoSpeak);
      }

      function renderListenCard(autoSpeak = false) {
        const item = currentListenItem;
        if (!item) return;
        updateListenHeader();

        document.getElementById('listenSourceBadge').textContent = item.source + ' · ' + item.date.slice(5);
        document.getElementById('listenCatBadge').textContent = item.category;
        document.getElementById('listenRetryBadge').classList.toggle('hidden', !currentListenIsRetry);

        const ls = getListenStats();
        const isMastered = ls.masteredIds.includes(item.id);
        const speedTag = listenSpeed + 'x';
        const contextHtml = listenShowContext
          ? '<div class="listen-context-box">' + renderListenMaskedHtml(item) + '</div>'
          : '<div class="listen-context-box" style="color:var(--muted);font-family:var(--font-sans);font-size:14px;text-align:center;">🙈 盲听模式已隐藏文本，先听音再点击下方「揭晓完整原句」或点右上角显示挖空</div>';

        document.getElementById('listenPromptStage').innerHTML =
          '<div class="btn-row" style="justify-content:center;gap:8px;">' +
            '<button type="button" class="btn btn-primary" id="btnListenPlayFull">🔊 播放整句 (' + esc(speedTag) + ')</button>' +
            '<button type="button" class="btn btn-violet" id="btnListenPlayTarget">🎯 只听难点词块</button>' +
            '<button type="button" class="btn btn-sm" id="btnListenToggleCtx">' + (listenShowContext ? '🙈 隐藏挖空句' : '👀 显示挖空句') + '</button>' +
          '</div>' +
          '<div style="margin-top:8px;font-size:12.5px;color:var(--muted);text-align:center;">' +
            (isMastered ? '✅ 本句已标记攻克 · 可继续强化速度' : '📌 目标：听清连读/弱读空缺并还原标准英文') +
          '</div>' +
          contextHtml;

        document.getElementById('btnListenPlayFull').addEventListener('click', function () {
          speak(item.fullEn, { btn: this, rate: listenSpeed });
        });
        document.getElementById('btnListenPlayTarget').addEventListener('click', function () {
          speak(item.target, { btn: this, rate: Math.max(0.85, listenSpeed - 0.1) });
        });
        document.getElementById('btnListenToggleCtx').addEventListener('click', () => {
          listenShowContext = !listenShowContext;
          renderListenCard(false);
        });

        const dictateForm = document.getElementById('listenDictateForm');
        const flashZone = document.getElementById('listenFlashZone');
        const resBox = document.getElementById('listenResultBox');
        resBox.classList.add('hidden');
        resBox.innerHTML = '';

        if (listenMode === 'dictate') {
          dictateForm.classList.remove('hidden');
          flashZone.classList.add('hidden');
          const inp = document.getElementById('listenInput');
          inp.value = '';
          inp.disabled = false;
          document.getElementById('listenHintSlot').innerHTML = '';
          setTimeout(() => { try { inp.focus(); } catch (e) {} }, 40);
        } else {
          dictateForm.classList.add('hidden');
          flashZone.classList.remove('hidden');
          document.getElementById('listenFlashPreRow').classList.remove('hidden');
          document.getElementById('listenFlashJudgeRow').classList.add('hidden');
        }

        preloadEnglishAudio(item.fullEn, 'en-GB');
        preloadEnglishAudio(item.target, 'en-GB');

        if (autoSpeak) {
          playEnglishAudio(item.fullEn, { rate: listenSpeed, isAuto: true });
        }
      }

      function renderListenResultBox(item, verdictHtml) {
        const resBox = document.getElementById('listenResultBox');
        resBox.innerHTML =
          verdictHtml +
          '<div class="listen-context-box" style="margin-top:8px;">' +
            '<div>' + renderListenFullHighlightHtml(item) + '</div>' +
            '<div style="font-family:var(--font-sans);font-size:13.5px;color:var(--muted);margin-top:6px;">' + esc(item.zh) + '</div>' +
          '</div>' +
          '<div class="listen-tip-box"><strong>🎧 连读与弱读拆解：</strong>' + esc(item.phoneticTip) + '</div>' +
          '<div class="btn-row" style="margin-top:10px;">' +
            '<button type="button" class="btn btn-sm" id="btnListenReplayNorm">🔊 1.0x 跟读</button>' +
            '<button type="button" class="btn btn-sm" id="btnListenReplayFast">⚡ 1.2x 闪听</button>' +
            '<button type="button" class="btn btn-primary" id="btnListenNext" style="margin-left:auto;">下一句 (Enter)</button>' +
          '</div>';
        resBox.classList.remove('hidden');
        document.getElementById('btnListenReplayNorm').addEventListener('click', function () {
          speak(item.fullEn, { btn: this, rate: 1.0 });
        });
        document.getElementById('btnListenReplayFast').addEventListener('click', function () {
          speak(item.fullEn, { btn: this, rate: 1.2 });
        });
        document.getElementById('btnListenNext').addEventListener('click', () => pickNextListening(true));
      }

      function recordListenOutcome(item, isCorrect) {
        const ls = getListenStats();
        ls.done = (ls.done || 0) + 1;
        if (isCorrect) {
          ls.right = (ls.right || 0) + 1;
          if (!ls.masteredIds.includes(item.id)) ls.masteredIds.push(item.id);
        } else {
          ls.masteredIds = ls.masteredIds.filter(id => id !== item.id);
          if (!listenRetryQueue.some(r => r.id === item.id)) {
            listenRetryQueue.push({ id: item.id, dueAt: listenStep + 3 });
          }
        }
        updateListenHeader();
        renderListenDrawer();
        markDirtyAndSync();
      }

      function renderListenDrawer() {
        const box = document.getElementById('listenDrillList');
        if (!box) return;
        const ls = getListenStats();
        box.innerHTML = LISTENING_DRILLS.map(d => {
          const mastered = ls.masteredIds.includes(d.id);
          return (
            '<div class="mini-item" style="align-items:flex-start;gap:10px;">' +
              '<div style="flex:1;min-width:0;">' +
                '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:4px;">' +
                  '<span class="status-badge ' + (mastered ? 'st-mastered' : 'st-new') + '">' + (mastered ? '✅ 已攻克' : '🟡 待强化') + '</span>' +
                  '<span class="date-badge">' + esc(d.source) + '</span>' +
                  '<span class="qtype-badge qt-listen">' + esc(d.category) + '</span>' +
                '</div>' +
                '<div style="font-family:var(--font-serif);font-size:14.5px;color:var(--ink);">' + renderListenFullHighlightHtml(d) + '</div>' +
                '<div style="font-size:12.5px;color:var(--muted);margin-top:2px;">' + esc(d.zh) + '</div>' +
                '<div style="font-size:12px;color:var(--cobalt);margin-top:3px;">💡 ' + esc(d.phoneticTip) + '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-sm listen-drawer-play" data-lid="' + esc(d.id) + '" title="播放跟读">🔊</button>' +
            '</div>'
          );
        }).join('');

        box.querySelectorAll('.listen-drawer-play').forEach(btn => {
          btn.addEventListener('click', () => {
            const found = LISTENING_DRILLS.find(x => x.id === btn.getAttribute('data-lid'));
            if (found) speak(found.fullEn, { btn, rate: listenSpeed });
          });
        });
      }

      document.getElementById('listenCatRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-lcat]');
        if (!btn) return;
        listenCat = btn.getAttribute('data-lcat');
        document.querySelectorAll('#listenCatRow [data-lcat]').forEach(b => b.classList.toggle('active', b === btn));
        listenRetryQueue = [];
        pickNextListening(false);
      });

      const _listenSourceRow = document.getElementById('listenSourceRow');
      if (_listenSourceRow) {
        _listenSourceRow.addEventListener('click', e => {
          const btn = e.target.closest('[data-lsource]');
          if (!btn) return;
          listenSource = btn.getAttribute('data-lsource');
          document.querySelectorAll('#listenSourceRow [data-lsource]').forEach(b => b.classList.toggle('active', b === btn));
          listenRetryQueue = [];
          pickNextListening(false);
        });
      }

      document.getElementById('listenModeRow').addEventListener('click', e => {
        const mBtn = e.target.closest('[data-lmode]');
        if (mBtn) {
          listenMode = mBtn.getAttribute('data-lmode');
          document.querySelectorAll('#listenModeRow [data-lmode]').forEach(b => b.classList.toggle('active', b === mBtn));
          renderListenCard(false);
          refreshAllFilterSummaries();
          return;
        }
        const sBtn = e.target.closest('[data-lspeed]');
        if (sBtn) {
          listenSpeed = Number(sBtn.getAttribute('data-lspeed')) || 1.0;
          document.querySelectorAll('#listenModeRow [data-lspeed]').forEach(b => b.classList.toggle('active', b === sBtn));
          const playBtn = document.getElementById('btnListenPlayFull');
          if (playBtn) playBtn.textContent = '🔊 播放整句 (' + listenSpeed + 'x)';
          refreshAllFilterSummaries();
        }
      });

      document.getElementById('btnListenHint').addEventListener('click', () => {
        if (!currentListenItem) return;
        listenHintLevel = Math.min(2, listenHintLevel + 1);
        document.getElementById('listenHintSlot').innerHTML =
          '<div class="hint-box" style="margin-top:8px;">' + esc(buildWordHint(currentListenItem.target, listenHintLevel)) + '</div>';
      });

      document.getElementById('btnListenSkip').addEventListener('click', () => {
        if (!currentListenItem || listenSubmitted) return;
        listenSubmitted = true;
        document.getElementById('listenInput').disabled = true;
        recordListenOutcome(currentListenItem, false);
        renderListenResultBox(
          currentListenItem,
          '<div class="verdict-banner verdict-err"><span>👀 已揭晓标准连读词块（3 句后自动重测）</span><span>目标：' + esc(currentListenItem.target) + '</span></div>'
        );
        speak(currentListenItem.fullEn, { rate: 1.0 });
      });

      document.getElementById('listenDictateForm').addEventListener('submit', e => {
        e.preventDefault();
        if (!currentListenItem) return;
        if (listenSubmitted) { pickNextListening(true); return; }
        const inp = document.getElementById('listenInput');
        const raw = inp.value;
        if (!raw.trim()) {
          document.getElementById('btnListenSkip').click();
          return;
        }
        listenSubmitted = true;
        inp.disabled = true;
        const userNorm = normListen(raw);
        const acceptedList = (currentListenItem.accepted || [currentListenItem.target]).map(normListen);
        if (!acceptedList.includes(normListen(currentListenItem.target))) {
          acceptedList.push(normListen(currentListenItem.target));
        }
        const ok = acceptedList.includes(userNorm);
        recordListenOutcome(currentListenItem, ok);
        renderListenResultBox(
          currentListenItem,
          ok
            ? '<div class="verdict-banner verdict-ok"><span>✅ 听写完全准确！已征服该连读弱读点</span><span>' + esc(currentListenItem.target) + '</span></div>'
            : '<div class="verdict-banner verdict-err"><span>❌ 听写偏差：你写了「' + esc(raw.trim()) + '」，3 句后自动重测</span><span>标准答案：' + esc(currentListenItem.target) + '</span></div>'
        );
        if (ok) speak(currentListenItem.fullEn, { rate: 1.0 });
      });

      document.getElementById('btnListenFlashReveal').addEventListener('click', () => {
        if (!currentListenItem) return;
        document.getElementById('listenFlashPreRow').classList.add('hidden');
        document.getElementById('listenFlashJudgeRow').classList.remove('hidden');
        const resBox = document.getElementById('listenResultBox');
        resBox.innerHTML =
          '<div class="listen-context-box">' +
            '<div>' + renderListenFullHighlightHtml(currentListenItem) + '</div>' +
            '<div style="font-family:var(--font-sans);font-size:13.5px;color:var(--muted);margin-top:6px;">' + esc(currentListenItem.zh) + '</div>' +
          '</div>' +
          '<div class="listen-tip-box"><strong>🎧 连读与弱读拆解：</strong>' + esc(currentListenItem.phoneticTip) + '</div>';
        resBox.classList.remove('hidden');
      });

      document.getElementById('btnListenFlashRight').addEventListener('click', () => {
        if (!currentListenItem) return;
        recordListenOutcome(currentListenItem, true);
        pickNextListening(true);
      });

      document.getElementById('btnListenFlashWrong').addEventListener('click', () => {
        if (!currentListenItem) return;
        recordListenOutcome(currentListenItem, false);
        pickNextListening(true);
      });

      document.getElementById('btnListenResetProgress').addEventListener('click', () => {
        appState.listeningStats = { done: 0, right: 0, masteredIds: [] };
        listenRetryQueue = [];
        updateListenHeader();
        renderListenDrawer();
        if (currentListenItem) renderListenCard(false);
        markDirtyAndSync();
        showToast('↺ 已重置精听连读攻克进度');
      });

      document.addEventListener('keydown', e => {
        if (activeTab !== 'listening' || listenSubMode !== 'drills' || !listenSubmitted) return;
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (e.key === 'Enter' && tag !== 'BUTTON' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          pickNextListening(true);
        }
      });

      // ================================================================
      // MODULE 1B-2: MASTERED WORD SENTENCE WORD-BY-WORD DICTATION
      // ================================================================
      let listenSubMode = 'drills'; // 'drills' | 'sentences'
      let sdCurrentWordId = '';
      let sdCurrentTokens = [];
      let sdSolved = false;
      let sdAttempts = 0;
      let sdLastPassedText = '';
      let sdFocusMode = false;
      let sdHintedIdx = -1;
      let sdCtrlTapValid = false;

      function getSentDictState() {
        if (!appState.sentDictation || typeof appState.sentDictation !== 'object') {
          appState.sentDictation = {
            done: 0, right: 0, masteredIds: [], starredIds: [],
            pool: 'mastered', diff: 'full', showZh: false, blindDefaultV1: true, speed: 1.0, lastWordId: ''
          };
        }
        if (!['cloze', 'guided', 'full'].includes(appState.sentDictation.diff)) {
          appState.sentDictation.diff = 'full';
        }
        if (typeof appState.sentDictation.showZh !== 'boolean') {
          appState.sentDictation.showZh = false;
        }
        return appState.sentDictation;
      }

      function getSentDictContent(w) {
        if (!w) return { en: '', zh: '', target: '' };
        return {
          en: w.dictation_en || w.example_en || '',
          zh: w.dictation_zh || w.example_zh || w.meaning || '',
          target: w.dictation_target || w.word || ''
        };
      }

      function getSentDictPoolWords(poolOverride) {
        const sd = getSentDictState();
        const pool = poolOverride || sd.pool || 'mastered';
        let list;
        if (pool === 'mastered') {
          list = VOCAB_DATA.filter(w => getWordStatus(w) === 'mastered' && getSentDictContent(w).en);
        } else if (pool === 'starred') {
          const starSet = new Set(sd.starredIds || []);
          list = VOCAB_DATA.filter(w => starSet.has(w.id) && getSentDictContent(w).en);
        } else {
          list = VOCAB_DATA.filter(w => Boolean(getSentDictContent(w).en));
        }
        return list
          .map((w, origIdx) => ({
            w,
            origIdx,
            wc: getSentDictContent(w).en.trim().split(/\s+/).filter(Boolean).length
          }))
          .sort((a, b) => (a.wc - b.wc) || (a.origIdx - b.origIdx))
          .map(x => x.w);
      }

      function renderSentDictBadge() {
        const sd = getSentDictState();
        const masteredWords = VOCAB_DATA.filter(w => getWordStatus(w) === 'mastered' && getSentDictContent(w).en);
        const badge = document.getElementById('sentDictSubBadge');
        if (badge) badge.textContent = masteredWords.length + '句';
        const mCnt = document.getElementById('sdPoolMasteredCnt');
        if (mCnt) mCnt.textContent = masteredWords.length;
        const sCnt = document.getElementById('sdPoolStarredCnt');
        if (sCnt) sCnt.textContent = (sd.starredIds || []).length;
      }

      function findTargetTokenIndices(tokens, targetStr) {
        const inputTokens = [];
        tokens.forEach((tok, idx) => {
          if (tok.isInput) inputTokens.push({ idx, norm: tok.norm });
        });
        const targetParts = String(targetStr || '')
          .trim()
          .split(/\s+/)
          .map(normalizeSentWord)
          .filter(Boolean);
        if (targetParts.length && inputTokens.length >= targetParts.length) {
          for (let i = 0; i <= inputTokens.length - targetParts.length; i++) {
            let allMatch = true;
            for (let j = 0; j < targetParts.length; j++) {
              if (inputTokens[i + j].norm !== targetParts[j]) {
                allMatch = false;
                break;
              }
            }
            if (allMatch) {
              return new Set(inputTokens.slice(i, i + targetParts.length).map(x => x.idx));
            }
          }
        }
        const partSet = new Set(targetParts);
        const matched = new Set();
        for (const it of inputTokens) {
          if (partSet.has(it.norm)) matched.add(it.idx);
        }
        if (!matched.size && inputTokens.length) {
          matched.add(inputTokens[Math.floor(inputTokens.length / 2)].idx);
        }
        return matched;
      }

      function normalizeSentWord(str) {
        return String(str || '')
          .trim()
          .toLowerCase()
          .replace(/[’‘\x60]/g, "'")
          .replace(/[–—]/g, '-')
          .replace(/^[^a-z0-9'-]+|[^a-z0-9'-]+$/g, '');
      }

      function tokenizeSentenceForDictation(en) {
        const rawTokens = String(en || '').trim().split(/\s+/).filter(Boolean);
        return rawTokens.map(raw => {
          const leadMatch = raw.match(/^([^A-Za-z0-9]+)(.*)$/);
          const leadPunct = leadMatch ? leadMatch[1] : '';
          const afterLead = leadMatch ? leadMatch[2] : raw;
          const trailMatch = afterLead.match(/^(.*?)([^A-Za-z0-9]+)$/);
          const word = trailMatch ? trailMatch[1] : afterLead;
          const trailPunct = trailMatch ? trailMatch[2] : '';
          return {
            raw,
            leadPunct,
            word,
            trailPunct,
            norm: normalizeSentWord(word),
            isInput: /[A-Za-z0-9]/.test(word)
          };
        });
      }

      function getSdInputs() {
        const wrap = document.getElementById('sdSlotsWrap');
        return wrap ? Array.from(wrap.querySelectorAll('.sd-word-input')) : [];
      }

      function focusSdInput(idx) {
        const inputs = getSdInputs();
        if (idx >= 0 && idx < inputs.length) {
          inputs[idx].focus();
          return true;
        }
        return false;
      }

      function findNextUnlockedSdIndex(fromIdx, dir = 1) {
        const inputs = getSdInputs();
        let i = fromIdx + dir;
        while (i >= 0 && i < inputs.length) {
          if (!inputs[i].readOnly) return i;
          i += dir;
        }
        return -1;
      }

      function setSdFilterOpen(open) {
        const panel = document.getElementById('sdFilterPanel');
        const btn = document.getElementById('btnToggleSdFilter');
        if (!panel || !btn) return;
        panel.classList.toggle('hidden', !open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.textContent = open ? '收起 ▴' : '设置 ▾';
      }

      function updateSdControlsUi() {
        const sd = getSentDictState();
        const curDiff = sd.diff || 'full';
        document.querySelectorAll('#sdPoolRow [data-sdpool]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-sdpool') === sd.pool);
        });
        document.querySelectorAll('#sdDiffRow [data-sddiff]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-sddiff') === curDiff);
        });
        const zhBtn = document.getElementById('btnSdToggleZh');
        if (zhBtn) {
          zhBtn.classList.toggle('active', sd.showZh);
          zhBtn.textContent = sd.showZh ? '🇨🇳 中文提示：开' : '🙈 中文提示：关';
        }
        const qZhBtn = document.getElementById('btnSdQuickZh');
        if (qZhBtn) {
          qZhBtn.classList.toggle('active', sd.showZh);
          qZhBtn.textContent = sd.showZh ? '🇨🇳 中文' : '🙈 盲听';
        }
        const spBtn = document.getElementById('btnSdSpeed');
        if (spBtn) {
          spBtn.textContent = (sd.speed < 1 ? '🐢 ' : '🔊 ') + '语速：' + sd.speed + 'x';
        }
        const qSpBtn = document.getElementById('btnSdQuickSpeed');
        if (qSpBtn) {
          qSpBtn.textContent = sd.speed + 'x';
        }
        const sumEl = document.getElementById('sdFilterSummary');
        if (sumEl) {
          const mastCnt = (document.getElementById('sdPoolMasteredCnt') || {}).textContent || '0';
          const starCnt = (document.getElementById('sdPoolStarredCnt') || {}).textContent || '0';
          const poolLbl = sd.pool === 'starred'
            ? ('⭐ 收藏(' + starCnt + ')')
            : (sd.pool === 'all' ? ('📚 全库(' + VOCAB_DATA.length + ')') : ('🟢 已掌握(' + mastCnt + ')'));
          const diffLbl = curDiff === 'cloze' ? '🟢 挖空' : (curDiff === 'guided' ? '🔵 半盲听' : '🟣 全句盲听');
          const zhLbl = sd.showZh ? '🇨🇳 有中文' : '🙈 纯盲听';
          sumEl.textContent = poolLbl + ' · ' + diffLbl + ' · ' + zhLbl + ' · ' + sd.speed + 'x';
        }
        const focusBtn = document.getElementById('btnSdFocus');
        if (focusBtn) {
          focusBtn.classList.toggle('active', sdFocusMode);
          focusBtn.textContent = sdFocusMode ? '✕ 退出专注' : '⛶ 专注全屏';
        }
        const card = document.getElementById('sdMainCard');
        const exitBtn = document.getElementById('btnSdExitFocus');
        if (card) card.classList.toggle('is-focus', sdFocusMode);
        if (exitBtn) exitBtn.classList.toggle('hidden', !sdFocusMode);
      }

      function updateSdStatsUi(poolLen, curIdx) {
        const sd = getSentDictState();
        const progEl = document.getElementById('sdProgressText');
        const pct = poolLen ? Math.round(((curIdx + 1) / poolLen) * 100) : 0;
        if (progEl) progEl.textContent = '第 ' + (poolLen ? curIdx + 1 : 0) + ' / ' + poolLen + ' 句 · ' + pct + '%';
        const rEl = document.getElementById('sdStatRight');
        if (rEl) rEl.textContent = sd.right;
        const mEl = document.getElementById('sdStatMastered');
        if (mEl) mEl.textContent = (sd.masteredIds || []).length;
        const aEl = document.getElementById('sdStatAcc');
        if (aEl) aEl.textContent = (sd.done ? Math.round((sd.right / sd.done) * 100) : 0) + '%';
      }

      function setSdFeedback(msg, tone = '') {
        const el = document.getElementById('sdFeedbackLine');
        if (!el) return;
        el.textContent = msg;
        el.className = 'sd-feedback' + (tone === 'err' ? ' is-err' : (tone === 'ok' ? ' is-ok' : ''));
      }

      function renderSentDictCard(autoSpeak = false) {
        renderSentDictBadge();
        updateSdControlsUi();
        const sd = getSentDictState();
        const pool = getSentDictPoolWords();
        const emptyBox = document.getElementById('sdEmptyBox');
        const mainCard = document.getElementById('sdMainCard');
        if (!pool.length) {
          if (emptyBox) {
            emptyBox.classList.remove('hidden');
            const tEl = document.getElementById('sdEmptyTitle');
            const dEl = document.getElementById('sdEmptyDesc');
            if (sd.pool === 'starred') {
              if (tEl) tEl.textContent = '⭐ 暂无收藏的听写句子';
              if (dEl) dEl.textContent = '在听写时点击「☆ 收藏」即可把重点句子收入这里反复听写。';
            } else {
              if (tEl) tEl.textContent = '🟢 暂无「已掌握」单词例句';
              if (dEl) dEl.textContent = '先在「🧠 刷词」里把熟悉的词刷入「已掌握」，或点击下方直接用全库 483 句体验整句听写。';
            }
          }
          if (mainCard) mainCard.classList.add('hidden');
          sdFocusMode = false;
          updateSdControlsUi();
          return;
        }
        if (emptyBox) emptyBox.classList.add('hidden');
        if (mainCard) mainCard.classList.remove('hidden');

        let idx = pool.findIndex(w => w.id === (sdCurrentWordId || sd.lastWordId));
        if (idx === -1) {
          const mastSet = new Set(sd.masteredIds || []);
          idx = pool.findIndex(w => !mastSet.has(w.id));
          if (idx === -1) idx = 0;
        }
        const w = pool[idx];
        sdCurrentWordId = w.id;
        sd.lastWordId = w.id;
        sdSolved = false;
        sdAttempts = 0;
        sdHintedIdx = -1;

        const content = getSentDictContent(w);
        const sentEn = content.en;
        const sentZh = content.zh;
        const sentTarget = content.target;
        const diffMode = sd.diff || 'full';

        const prevEl = document.getElementById('sdPrevLine');
        if (prevEl) {
          if (sdLastPassedText) {
            prevEl.innerHTML = '上一句：<span style="color:var(--ink);">' + esc(sdLastPassedText) + '</span><span class="sd-prev-ok">✓</span>';
            prevEl.classList.remove('hidden');
          } else {
            prevEl.textContent = '';
            prevEl.classList.add('hidden');
          }
        }

        const zhEl = document.getElementById('sdZhPrompt');
        if (zhEl) {
          zhEl.textContent = sd.showZh ? sentZh : '';
          zhEl.classList.toggle('is-hidden', !sd.showZh);
        }

        sdCurrentTokens = tokenizeSentenceForDictation(sentEn);
        const targetIdxSet = findTargetTokenIndices(sdCurrentTokens, sentTarget);
        const wrap = document.getElementById('sdSlotsWrap');
        if (wrap) {
          let inputSeq = 0;
          wrap.innerHTML = sdCurrentTokens.map((tok, tIdx) => {
            if (!tok.isInput) {
              return '<span class="sd-punct">' + esc(tok.raw) + '</span>';
            }
            const isTarget = targetIdxSet.has(tIdx);
            if (diffMode === 'cloze' && !isTarget) {
              return '<span class="sd-plain-word">' + esc(tok.raw) + '</span>';
            }
            const curSeq = inputSeq++;
            const chWidth = Math.max(diffMode === 'guided' ? 3.8 : 3.2, tok.word.length + 1.5);
            const guidedPh = diffMode === 'guided'
              ? (tok.word.length <= 1 ? tok.word : (tok.word.charAt(0) + '·'.repeat(Math.min(5, tok.word.length - 1))))
              : '';
            return '<span class="sd-token">' +
              (tok.leadPunct ? '<span class="sd-punct">' + esc(tok.leadPunct) + '</span>' : '') +
              '<input type="text" class="sd-word-input' + (isTarget && diffMode === 'cloze' ? ' is-target-blank' : '') + '" data-sd-idx="' + curSeq + '" data-sd-target="' + esc(tok.norm) + '" data-sd-raw="' + esc(tok.word) + '"' + (guidedPh ? ' placeholder="' + esc(guidedPh) + '"' : '') + ' style="width:' + chWidth + 'ch;" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="第 ' + (curSeq + 1) + ' 个单词" />' +
              (tok.trailPunct ? '<span class="sd-punct">' + esc(tok.trailPunct) + '</span>' : '') +
            '</span>';
          }).join(' ');
        }

        const revEl = document.getElementById('sdRevealCard');
        if (revEl) {
          revEl.classList.add('hidden');
          revEl.innerHTML = '';
        }
        const subBtn = document.getElementById('btnSdSubmit');
        if (subBtn) {
          subBtn.innerHTML = '提交 <span class="sd-kbd">Enter</span>';
        }
        const starBtn = document.getElementById('btnSdStar');
        if (starBtn) {
          const isStar = (sd.starredIds || []).includes(w.id);
          starBtn.textContent = isStar ? '★ 已收藏' : '☆ 收藏';
          starBtn.classList.toggle('btn-primary', isStar);
        }

        setSdFeedback(diffMode === 'cloze'
          ? '听生活短句，填入空缺词汇（Enter 提交）'
          : '听音逐词拼写，空格跳格 · 回车核对');
        updateSdStatsUi(pool.length, idx);

        const nextW = pool[(idx + 1) % pool.length];
        if (nextW && nextW.id !== w.id) preloadEnglishAudio(getSentDictContent(nextW).en);

        if (autoSpeak) {
          playEnglishAudio(sentEn, { rate: sd.speed, btn: document.getElementById('btnSdPlay'), skipLabelSwap: true });
        }
        setTimeout(() => { focusSdInput(0); }, 40);
      }

      function stepSentDict(delta) {
        const pool = getSentDictPoolWords();
        if (!pool.length) return;
        let idx = pool.findIndex(w => w.id === sdCurrentWordId);
        if (idx === -1) idx = 0;
        const nextIdx = (idx + delta + pool.length) % pool.length;
        sdCurrentWordId = pool[nextIdx].id;
        getSentDictState().lastWordId = sdCurrentWordId;
        saveState();
        renderSentDictCard(true);
      }

      function submitSentDict() {
        if (sdSolved) {
          stepSentDict(1);
          return;
        }
        const pool = getSentDictPoolWords();
        const w = wordById.get(sdCurrentWordId);
        const inputs = getSdInputs();
        if (!w || !inputs.length) return;

        const sd = getSentDictState();
        let wrongCount = 0;
        let firstWrongIdx = -1;
        let newlyChecked = 0;
        let newlyRight = 0;

        inputs.forEach((inp, i) => {
          if (inp.readOnly) return;
          newlyChecked++;
          const target = inp.getAttribute('data-sd-target') || '';
          const rawWord = inp.getAttribute('data-sd-raw') || '';
          const userNorm = normalizeSentWord(inp.value);
          if (userNorm && userNorm === target) {
            inp.value = rawWord;
            inp.readOnly = true;
            inp.classList.remove('is-wrong');
            inp.classList.add('is-ok');
            newlyRight++;
          } else {
            wrongCount++;
            if (firstWrongIdx === -1) firstWrongIdx = i;
            inp.classList.remove('is-ok');
            inp.classList.add('is-wrong');
          }
        });

        if (newlyChecked > 0) {
          sd.done += newlyChecked;
          sd.right += newlyRight;
        }

        if (wrongCount > 0) {
          sdAttempts++;
          const idx = pool.findIndex(x => x.id === w.id);
          updateSdStatsUi(pool.length, Math.max(0, idx));
          setSdFeedback('还有 ' + wrongCount + ' 处单词需要修正，再听一次后重新输入，已尝试 ' + sdAttempts + ' 次。', 'err');
          focusSdInput(firstWrongIdx);
          playEnglishAudio(getSentDictContent(w).en, { rate: sd.speed, btn: document.getElementById('btnSdPlay'), skipLabelSwap: true });
          markDirtyAndSync();
          return;
        }

        const sentContent = getSentDictContent(w);
        sdSolved = true;
        sdLastPassedText = sentContent.en;
        if (!Array.isArray(sd.masteredIds)) sd.masteredIds = [];
        if (!sd.masteredIds.includes(w.id)) sd.masteredIds.push(w.id);

        const idx = pool.findIndex(x => x.id === w.id);
        updateSdStatsUi(pool.length, Math.max(0, idx));
        setSdFeedback('🎉 拼写全对！按 Enter 进入下一句', 'ok');

        const subBtn = document.getElementById('btnSdSubmit');
        if (subBtn) subBtn.innerHTML = '下一句 → <span class="sd-kbd">Enter</span>';

        const revEl = document.getElementById('sdRevealCard');
        if (revEl) {
          revEl.innerHTML =
            '<div class="sd-word-reveal-head"><strong>' + esc(w.word) + '</strong>' +
            (w.ipa ? '<span class="ipa">' + esc(w.ipa) + '</span>' : '') +
            '<span class="pos-tag">' + esc(w.pos) + '</span></div>' +
            '<div style="color:var(--ink-2);margin-bottom:4px;">' + formatMeaningHtml(esc(w.meaning)) + '</div>' +
            '<div style="font-family:var(--font-serif);font-size:14.5px;color:var(--ink);">' + highlightExampleTarget(sentContent.en, sentContent.target || w.word) + '</div>' +
            '<div style="font-size:12.5px;color:var(--muted);margin-top:2px;">' + esc(sentContent.zh) + '</div>';
          revEl.classList.remove('hidden');
        }
        markDirtyAndSync();
      }

      function hintCurrentSentWord() {
        const inputs = getSdInputs();
        if (!inputs.length) return;
        const active = document.activeElement;
        let idx = inputs.indexOf(active);
        if (idx === -1 || inputs[idx].readOnly) {
          idx = inputs.findIndex(inp => !inp.readOnly);
        }
        if (idx === -1) return;
        const inp = inputs[idx];
        const rawWord = inp.getAttribute('data-sd-raw') || '';
        const target = inp.getAttribute('data-sd-target') || '';
        if (!rawWord) return;

        if (sdHintedIdx === idx) {
          inp.value = rawWord;
          inp.classList.remove('is-wrong');
          sdHintedIdx = -1;
          const nextIdx = findNextUnlockedSdIndex(idx, 1);
          if (nextIdx !== -1) focusSdInput(nextIdx);
          else inp.focus();
          setSdFeedback('已填入提示词「' + rawWord + '」，可继续完成整句');
        } else {
          sdHintedIdx = idx;
          const keepLen = rawWord.length <= 3 ? 1 : 2;
          const preview = rawWord.slice(0, keepLen) + '… (' + target.length + '字母)';
          inp.placeholder = preview;
          inp.focus();
          setSdFeedback('💡 提示第 ' + (idx + 1) + ' 词：' + preview + '（再按一次提示可直接填入）');
        }
      }

      function setListenSubMode(mode) {
        listenSubMode = mode === 'sentences' ? 'sentences' : 'drills';
        document.querySelectorAll('#listenSubBar [data-lsub]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-lsub') === listenSubMode);
        });
        const drillsPane = document.getElementById('listenDrillsPane');
        const sentPane = document.getElementById('listenSentDictPane');
        if (drillsPane) drillsPane.classList.toggle('hidden', listenSubMode !== 'drills');
        if (sentPane) sentPane.classList.toggle('hidden', listenSubMode !== 'sentences');
        if (listenSubMode === 'sentences') {
          renderSentDictCard(false);
        } else if (!currentListenItem) {
          pickNextListening(false);
          renderListenDrawer();
        }
      }

      document.getElementById('listenSubBar').addEventListener('click', e => {
        const btn = e.target.closest('[data-lsub]');
        if (!btn) return;
        stopEnglishAudio();
        setListenSubMode(btn.getAttribute('data-lsub'));
      });

      const sdSlotsWrap = document.getElementById('sdSlotsWrap');
      if (sdSlotsWrap) {
        sdSlotsWrap.addEventListener('input', e => {
          const inp = e.target.closest('.sd-word-input');
          if (!inp || inp.readOnly) return;
          inp.classList.remove('is-wrong');
          const val = inp.value;
          if (/\s$/.test(val)) {
            inp.value = val.trim();
            const idx = Number(inp.getAttribute('data-sd-idx'));
            const nextIdx = findNextUnlockedSdIndex(idx, 1);
            if (nextIdx !== -1) focusSdInput(nextIdx);
          }
        });

        sdSlotsWrap.addEventListener('keydown', e => {
          const inp = e.target.closest('.sd-word-input');
          if (!inp) return;
          const idx = Number(inp.getAttribute('data-sd-idx'));
          if (e.key === ' ') {
            e.preventDefault();
            inp.value = inp.value.trim();
            const nextIdx = findNextUnlockedSdIndex(idx, 1);
            if (nextIdx !== -1) focusSdInput(nextIdx);
          } else if (e.key === 'Backspace' && !inp.value) {
            const prevIdx = findNextUnlockedSdIndex(idx, -1);
            if (prevIdx !== -1) {
              e.preventDefault();
              focusSdInput(prevIdx);
            }
          } else if (e.key === 'ArrowLeft' && inp.selectionStart === 0 && inp.selectionEnd === 0) {
            const prevIdx = findNextUnlockedSdIndex(idx, -1);
            if (prevIdx !== -1) {
              e.preventDefault();
              focusSdInput(prevIdx);
            }
          } else if (e.key === 'ArrowRight' && inp.selectionStart === inp.value.length) {
            const nextIdx = findNextUnlockedSdIndex(idx, 1);
            if (nextIdx !== -1) {
              e.preventDefault();
              focusSdInput(nextIdx);
            }
          }
        });

        sdSlotsWrap.addEventListener('paste', e => {
          const inp = e.target.closest('.sd-word-input');
          if (!inp || inp.readOnly) return;
          const text = (e.clipboardData || window.clipboardData).getData('text') || '';
          const parts = text.trim().split(/\s+/).filter(Boolean);
          if (parts.length <= 1) return;
          e.preventDefault();
          const inputs = getSdInputs();
          let cursor = Number(inp.getAttribute('data-sd-idx'));
          for (const part of parts) {
            while (cursor < inputs.length && inputs[cursor].readOnly) cursor++;
            if (cursor >= inputs.length) break;
            inputs[cursor].value = part.replace(/^[^A-Za-z0-9'-]+|[^A-Za-z0-9'-]+$/g, '');
            inputs[cursor].classList.remove('is-wrong');
            cursor++;
          }
          while (cursor < inputs.length && inputs[cursor].readOnly) cursor++;
          if (cursor < inputs.length) focusSdInput(cursor);
        });
      }

      document.getElementById('sdPoolRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-sdpool]');
        if (!btn) return;
        const sd = getSentDictState();
        sd.pool = btn.getAttribute('data-sdpool');
        sdCurrentWordId = '';
        sd.lastWordId = '';
        markDirtyAndSync();
        renderSentDictCard(false);
      });

      const _sdDiffRow = document.getElementById('sdDiffRow');
      if (_sdDiffRow) {
        _sdDiffRow.addEventListener('click', e => {
          const btn = e.target.closest('[data-sddiff]');
          if (!btn) return;
          const sd = getSentDictState();
          sd.diff = btn.getAttribute('data-sddiff');
          markDirtyAndSync();
          renderSentDictCard(false);
        });
      }

      const sdFilterToggleBtn = document.getElementById('btnToggleSdFilter');
      if (sdFilterToggleBtn) {
        sdFilterToggleBtn.addEventListener('click', () => {
          const panel = document.getElementById('sdFilterPanel');
          setSdFilterOpen(panel ? panel.classList.contains('hidden') : false);
        });
      }

      function toggleSdZhPrompt() {
        const sd = getSentDictState();
        sd.showZh = !sd.showZh;
        markDirtyAndSync();
        updateSdControlsUi();
        const w = wordById.get(sdCurrentWordId);
        const zhEl = document.getElementById('sdZhPrompt');
        if (zhEl && w) {
          zhEl.textContent = sd.showZh ? getSentDictContent(w).zh : '';
          zhEl.classList.toggle('is-hidden', !sd.showZh);
        }
      }

      function cycleSdSpeed() {
        const sd = getSentDictState();
        const speeds = [1.0, 0.85, 0.75, 1.15];
        const nextIdx = (speeds.indexOf(sd.speed) + 1) % speeds.length;
        sd.speed = speeds[nextIdx];
        markDirtyAndSync();
        updateSdControlsUi();
        const w = wordById.get(sdCurrentWordId);
        if (w) playEnglishAudio(getSentDictContent(w).en, { rate: sd.speed, btn: document.getElementById('btnSdPlay'), skipLabelSwap: true });
      }

      document.getElementById('btnSdToggleZh').addEventListener('click', toggleSdZhPrompt);
      const qZhEl = document.getElementById('btnSdQuickZh');
      if (qZhEl) qZhEl.addEventListener('click', toggleSdZhPrompt);

      document.getElementById('btnSdSpeed').addEventListener('click', cycleSdSpeed);
      const qSpEl = document.getElementById('btnSdQuickSpeed');
      if (qSpEl) qSpEl.addEventListener('click', cycleSdSpeed);

      document.getElementById('btnSdFocus').addEventListener('click', () => {
        sdFocusMode = !sdFocusMode;
        updateSdControlsUi();
        focusSdInput(0);
      });
      document.getElementById('btnSdExitFocus').addEventListener('click', () => {
        sdFocusMode = false;
        updateSdControlsUi();
      });

      document.getElementById('btnSdReset').addEventListener('click', () => {
        const sd = getSentDictState();
        sd.done = 0;
        sd.right = 0;
        sd.masteredIds = [];
        sdLastPassedText = '';
        markDirtyAndSync();
        renderSentDictCard(false);
        showToast('↺ 已重置整句听写进度');
      });

      document.getElementById('btnSdGoVocab').addEventListener('click', () => {
        const vTab = document.querySelector('.mode-tab[data-tab="vocab"]');
        if (vTab) vTab.click();
      });
      document.getElementById('btnSdSwitchAll').addEventListener('click', () => {
        const sd = getSentDictState();
        sd.pool = 'all';
        sdCurrentWordId = '';
        sd.lastWordId = '';
        markDirtyAndSync();
        renderSentDictCard(false);
      });

      document.getElementById('btnSdPrev').addEventListener('click', () => stepSentDict(-1));
      document.getElementById('btnSdNext').addEventListener('click', () => stepSentDict(1));
      document.getElementById('btnSdPlay').addEventListener('click', () => {
        const w = wordById.get(sdCurrentWordId);
        if (w) playEnglishAudio(getSentDictContent(w).en, { rate: getSentDictState().speed, btn: document.getElementById('btnSdPlay'), skipLabelSwap: true });
      });
      document.getElementById('btnSdHint').addEventListener('click', () => hintCurrentSentWord());
      document.getElementById('btnSdSubmit').addEventListener('click', () => submitSentDict());
      document.getElementById('btnSdStar').addEventListener('click', () => {
        const w = wordById.get(sdCurrentWordId);
        if (!w) return;
        const sd = getSentDictState();
        if (!Array.isArray(sd.starredIds)) sd.starredIds = [];
        const i = sd.starredIds.indexOf(w.id);
        if (i === -1) {
          sd.starredIds.push(w.id);
          showToast('⭐ 已收藏该例句');
        } else {
          sd.starredIds.splice(i, 1);
          showToast('已取消收藏');
        }
        markDirtyAndSync();
        renderSentDictBadge();
        const starBtn = document.getElementById('btnSdStar');
        if (starBtn) {
          const isStar = sd.starredIds.includes(w.id);
          starBtn.textContent = isStar ? '★ 已收藏' : '☆ 收藏';
          starBtn.classList.toggle('btn-primary', isStar);
        }
      });

      document.addEventListener('keydown', e => {
        if (activeTab !== 'listening' || listenSubMode !== 'sentences') return;
        if (e.key === 'Control') {
          if (!e.repeat) sdCtrlTapValid = true;
          return;
        }
        if (e.ctrlKey || e.metaKey) sdCtrlTapValid = false;

        if (e.key === 'Escape' && sdFocusMode) {
          e.preventDefault();
          sdFocusMode = false;
          updateSdControlsUi();
        } else if (e.key === 'Enter') {
          const ae = document.activeElement;
          const inCard = ae && ae.closest && ae.closest('#listenSentDictPane');
          const isWordInput = ae && ae.classList && ae.classList.contains('sd-word-input');
          if (isWordInput || !ae || ae === document.body || (inCard && ae.tagName !== 'BUTTON')) {
            e.preventDefault();
            submitSentDict();
          }
        } else if (e.shiftKey && e.key === 'ArrowLeft') {
          e.preventDefault();
          stepSentDict(-1);
        } else if (e.shiftKey && e.key === 'ArrowRight') {
          e.preventDefault();
          stepSentDict(1);
        } else if (e.altKey && (e.key === 's' || e.key === 'S')) {
          e.preventDefault();
          const w = wordById.get(sdCurrentWordId);
          if (w) playEnglishAudio(getSentDictContent(w).en, { rate: getSentDictState().speed, btn: document.getElementById('btnSdPlay'), skipLabelSwap: true });
        }
      });

      document.addEventListener('keyup', e => {
        if (activeTab !== 'listening' || listenSubMode !== 'sentences') return;
        if (e.key === 'Control' && sdCtrlTapValid) {
          sdCtrlTapValid = false;
          hintCurrentSentWord();
        }
      });

      // ================================================================
      // MODULE 2: PARAPHRASE TRAINER (READING & LISTENING)
      // ================================================================
      let paraCat = 'all';
      let paraMode = 'choice'; // 'choice' | 'type'
      let currentParaItem = null;
      let currentParaIsRetry = false;
      let paraStep = 0;
      let paraSubmitted = false;
      let paraRetryQueue = [];
      let paraRecentIds = [];
      let paraHintLevel = 0;

      function getParaStats() {
        if (!appState.paraphraseStats) appState.paraphraseStats = { done: 0, right: 0, masteredIds: [] };
        if (!Array.isArray(appState.paraphraseStats.masteredIds)) appState.paraphraseStats.masteredIds = [];
        const validIds = new Set(PARAPHRASE_BANK.map(p => p.id));
        appState.paraphraseStats.masteredIds = appState.paraphraseStats.masteredIds.filter(id => validIds.has(id));
        return appState.paraphraseStats;
      }

      function renderParaGlossaryDrawer() {
        const body = document.getElementById('paraGlossaryBody');
        if (!body) return;
        const groups = new Map();
        for (const p of PARAPHRASE_BANK) {
          if (!groups.has(p.cat)) groups.set(p.cat, []);
          groups.get(p.cat).push(p);
        }
        body.innerHTML = Array.from(groups.entries()).map(([cat, items]) => {
          return '<div class="para-glossary-col">' +
            '<h4>' + esc(cat) + '（' + items.length + ' 词）</h4>' +
            '<div>' + items.map(it => {
              const label = it.targets[0];
              return '<button type="button" class="para-glossary-chip" data-speak="' + esc(label) + '" title="' + esc(it.meaning) + '">' + esc(label) + ' <span style="color:var(--muted);font-weight:500;">' + esc(it.meaning.split(/[；;]/)[0]) + '</span></button>';
            }).join('') + '</div>' +
          '</div>';
        }).join('');
      }

      function renderBoldStem(str) {
        return esc(str).replace(/\*\*([^*]+)\*\*/g, '<strong class="stem-hl">$1</strong>');
      }

      function updateParaHeader() {
        const ps = getParaStats();
        document.getElementById('paraMasteredInfo').textContent = '已攻克 ' + ps.masteredIds.length + ' / ' + PARAPHRASE_BANK.length + ' 组';
        const acc = ps.done ? Math.round((ps.right / ps.done) * 100) : 0;
        document.getElementById('paraStepInfo').textContent = '第 ' + Math.max(1, paraStep) + ' 组 · 精准度 ' + acc + '%';
        refreshAllFilterSummaries();
      }

      function pickNextParaphrase(autoSpeak = false) {
        stopEnglishAudio();
        paraStep++;
        paraSubmitted = false;
        paraHintLevel = 0;
        currentParaIsRetry = false;

        const dueIdx = paraRetryQueue.findIndex(r => paraStep >= r.dueAt);
        if (dueIdx !== -1) {
          const due = paraRetryQueue.splice(dueIdx, 1)[0];
          const found = PARAPHRASE_BANK.find(p => p.id === due.id);
          if (found) {
            currentParaItem = found;
            currentParaIsRetry = true;
          }
        }

        if (!currentParaIsRetry) {
          const ps = getParaStats();
          const pool = paraCat === 'all' ? PARAPHRASE_BANK : PARAPHRASE_BANK.filter(p => p.cat === paraCat);
          const unmastered = pool.filter(p => !ps.masteredIds.includes(p.id) && !paraRecentIds.includes(p.id));
          const notRecent = pool.filter(p => !paraRecentIds.includes(p.id));
          const cand = unmastered.length ? unmastered : (notRecent.length ? notRecent : pool);
          currentParaItem = cand[Math.floor(Math.random() * cand.length)];
        }

        paraRecentIds.push(currentParaItem.id);
        if (paraRecentIds.length > 8) paraRecentIds.shift();
        renderParaCard(autoSpeak);
      }

      function buildParaOptions(item) {
        const correct = item.targets[0];
        const distractors = [];
        const targetSet = new Set(item.targets.map(t => t.toLowerCase()));
        let pool = PARAPHRASE_BANK.filter(p => p.cat !== item.cat);
        if (pool.length < 3) pool = PARAPHRASE_BANK.filter(p => p.id !== item.id);
        while (distractors.length < 3 && pool.length) {
          const idx = Math.floor(Math.random() * pool.length);
          const pick = pool.splice(idx, 1)[0].targets[0];
          if (pick !== correct && !targetSet.has(pick.toLowerCase()) && !distractors.includes(pick)) {
            distractors.push(pick);
          }
        }
        const all = [correct, ...distractors];
        for (let i = all.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [all[i], all[j]] = [all[j], all[i]];
        }
        return all;
      }

      function renderParaCard(autoSpeak = false) {
        const item = currentParaItem;
        updateParaHeader();
        document.getElementById('paraCatBadge').textContent = item.cat + ' · 同义替换';
        document.getElementById('paraRetryBadge').classList.toggle('hidden', !currentParaIsRetry);

        const stage = document.getElementById('paraPromptStage');
        const stemClean = item.stemEn.replace(/\*\*/g, '');
        stage.innerHTML =
          '<div style="font-size:12px;font-weight:800;color:var(--muted);margin-bottom:6px;">题干定位词：<strong style="color:var(--amber);">' + esc(item.stemWord) + '</strong>' + (paraMode === 'type' ? '（中文：' + esc(item.meaning) + '）' : '') + '</div>' +
          '<div style="font-size:17px;font-weight:700;color:var(--ink);line-height:1.6;">' + renderBoldStem(item.stemEn) + '</div>' +
          '<div class="audio-row" style="justify-content:flex-start;margin-top:10px;">' +
            '<button type="button" class="audio-btn btn-sm" id="btnParaSpeakStem" data-speak="' + esc(stemClean) + '">🔊 听题干（练听力同替）</button>' +
          '</div>' +
          '<div id="paraHintSlot"></div>';

        const choiceZone = document.getElementById('paraChoiceZone');
        const typeForm = document.getElementById('paraTypeForm');
        document.getElementById('paraResultBox').classList.add('hidden');
        document.getElementById('paraResultBox').innerHTML = '';

        if (paraMode === 'choice') {
          choiceZone.classList.remove('hidden');
          typeForm.classList.add('hidden');
          const opts = buildParaOptions(item);
          choiceZone.innerHTML = opts.map(o =>
            '<button type="button" class="choice-btn" data-pchoice="' + esc(o) + '">' + esc(o) + '</button>'
          ).join('');
        } else {
          choiceZone.classList.add('hidden');
          typeForm.classList.remove('hidden');
          const inp = document.getElementById('paraTypeInput');
          inp.value = '';
          inp.disabled = false;
        }

        if (item.targets && item.targets[0]) preloadEnglishAudio(item.targets[0]);
        if (autoSpeak) playEnglishAudio(stemClean, { isAuto: true });
      }

      function revealParaResult({ isCorrect, verdictHtml, explainHtml = '', diffHtml = '' }) {
        const item = currentParaItem;
        const ps = getParaStats();
        ps.done++;
        if (isCorrect) {
          ps.right++;
          if (!ps.masteredIds.includes(item.id)) ps.masteredIds.push(item.id);
        } else {
          ps.masteredIds = ps.masteredIds.filter(id => id !== item.id);
          if (!paraRetryQueue.some(r => r.id === item.id)) {
            paraRetryQueue.push({ id: item.id, dueAt: paraStep + 4 + Math.floor(Math.random() * 6) });
          }
        }
        markDirtyAndSync();
        updateParaHeader();

        const box = document.getElementById('paraResultBox');
        box.innerHTML =
          verdictHtml +
          explainHtml +
          diffHtml +
          '<div class="detail-card">' +
            '<div class="det-line"><span class="det-tag tag-col">🎯 原文常见替换词</span><strong>' + esc(item.targets.join(' / ')) + '</strong><span>（' + esc(item.meaning) + '）</span></div>' +
            '<div class="det-line"><span class="det-tag tag-ex">📖 真题语境句</span><div><div>' + esc(item.passageEn) + ' <button type="button" class="audio-btn btn-sm" id="btnParaPassSpeak" data-speak="' + esc(item.passageEn) + '" style="min-height:28px;padding:2px 8px;font-size:12px;">🔊</button></div><div style="color:var(--muted);font-size:13px;">' + esc(item.zh) + '</div></div></div>' +
            '<div class="det-line"><span class="det-tag tag-mem">💡 考场速记</span><span>' + esc(item.tip) + '</span></div>' +
          '</div>' +
          '<div class="btn-row"><button type="button" class="btn btn-primary" id="btnParaNext">下一组同义替换 →</button></div>';
        box.classList.remove('hidden');
        bindExplainCardHandlers(box);
        document.getElementById('btnParaNext').addEventListener('click', () => pickNextParaphrase(false));
      }

      document.getElementById('paraCatRow').addEventListener('click', e => {
        const btn = e.target.closest('[data-pcat]');
        if (!btn) return;
        paraCat = btn.getAttribute('data-pcat');
        document.querySelectorAll('#paraCatRow [data-pcat]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        pickNextParaphrase(false);
      });

      // ---- Synonym Packs Controller (真经538 / 羊驼 / 我的词库分批闯关) ----
      const SYN_BATCH_SIZE = 20;
      let synPacksData = null;
      let synPackLoading = false;
      let activeSynPack = 'featured';
      let activeSynBatch = 0;
      let synPackStep = 0;
      let synPackRetry = [];
      let currentSynPackItem = null;
      let synPackSubmitted = false;

      function ensureSynPackMastered(packKey) {
        if (!appState.synPackMastered || typeof appState.synPackMastered !== 'object') {
          appState.synPackMastered = {};
        }
        if (!Array.isArray(appState.synPackMastered[packKey])) {
          appState.synPackMastered[packKey] = [];
        }
        return appState.synPackMastered[packKey];
      }

      async function loadSynPacksData() {
        if (synPacksData) return synPacksData;
        if (synPackLoading) return null;
        synPackLoading = true;
        try {
          const res = await fetch('./data/synonym-packs.json');
          if (res.ok) synPacksData = await res.json();
        } catch (e) {
          synPacksData = null;
        } finally {
          synPackLoading = false;
        }
        return synPacksData;
      }

      function getSynPackItems(packKey) {
        if (packKey === 'myvocab') {
          return VOCAB_DATA.map(w => {
            const syns = extractWordSynonyms(w);
            if (!syns.length) return null;
            return { id: 'mv-' + w.id, word: w.word, meaning: w.meaning, synonyms: syns, cat: w.pos };
          }).filter(Boolean);
        }
        if (!synPacksData) return [];
        if (packKey === 'zhenjing538') return Array.isArray(synPacksData.zhenjing538) ? synPacksData.zhenjing538 : [];
        if (packKey === 'yangtuo') {
          const list = Array.isArray(synPacksData.yangtuo) ? synPacksData.yangtuo : [];
          return list.map(f => ({
            id: f.id,
            word: f.words[0],
            meaning: f.meaning,
            synonyms: f.words.slice(1),
            cat: '羊驼家族'
          })).filter(it => it.word && it.synonyms.length);
        }
        return [];
      }

      function renderSynPackBatchRow(packKey, allItems) {
        const row = document.getElementById('paraSynBatchRow');
        if (!row) return;
        const mastered = new Set(ensureSynPackMastered(packKey));
        const totalBatches = Math.max(1, Math.ceil(allItems.length / SYN_BATCH_SIZE));
        if (activeSynBatch >= totalBatches) activeSynBatch = 0;
        let html = '<span class="ctrl-label">分批解锁</span>';
        for (let bi = 0; bi < totalBatches; bi++) {
          const slice = allItems.slice(bi * SYN_BATCH_SIZE, (bi + 1) * SYN_BATCH_SIZE);
          const done = slice.filter(it => mastered.has(it.id)).length;
          html += '<button type="button" class="chip-btn' + (bi === activeSynBatch ? ' active' : '') + '" data-synbatch="' + bi + '">第 ' + (bi + 1) + ' 组 (' + done + '/' + slice.length + ')</button>';
        }
        row.innerHTML = html;
      }

      function pickNextSynPackItem() {
        const stage = document.getElementById('paraSynPromptStage');
        const choicesEl = document.getElementById('paraSynChoices');
        const fbEl = document.getElementById('paraSynFeedback');
        const progEl = document.getElementById('paraSynProgress');
        const retryBadge = document.getElementById('paraSynRetryBadge');
        if (!stage || !choicesEl || !fbEl) return;

        const allItems = getSynPackItems(activeSynPack);
        if (!allItems.length) {
          stage.innerHTML = '<div style="color:var(--muted);font-size:14px;">当前环境未能加载同义替换词包（如使用本地 file:// 打开，可切换至「📚 我的词库同替」或「✨ 精选例句」离线练习）。</div>';
          choicesEl.innerHTML = '';
          fbEl.classList.add('hidden');
          return;
        }
        renderSynPackBatchRow(activeSynPack, allItems);
        const batch = allItems.slice(activeSynBatch * SYN_BATCH_SIZE, (activeSynBatch + 1) * SYN_BATCH_SIZE);
        const mastered = new Set(ensureSynPackMastered(activeSynPack));
        const doneCnt = batch.filter(it => mastered.has(it.id)).length;
        if (progEl) progEl.textContent = '本组已掌握 ' + doneCnt + ' / ' + batch.length + '（全包 ' + allItems.length + '）';

        synPackStep++;
        synPackSubmitted = false;
        fbEl.classList.add('hidden');
        fbEl.innerHTML = '';

        let isRetry = false;
        const dueIdx = synPackRetry.findIndex(r => synPackStep >= r.dueAt && batch.some(b => b.id === r.id));
        if (dueIdx !== -1) {
          const d = synPackRetry.splice(dueIdx, 1)[0];
          currentSynPackItem = batch.find(b => b.id === d.id) || null;
          isRetry = Boolean(currentSynPackItem);
        }
        if (!currentSynPackItem) {
          const unm = batch.filter(it => !mastered.has(it.id));
          const pool = unm.length ? unm : batch;
          currentSynPackItem = pool[Math.floor(Math.random() * pool.length)];
        }
        if (retryBadge) retryBadge.classList.toggle('hidden', !isRetry);

        const item = currentSynPackItem;
        const correct = item.synonyms[Math.floor(Math.random() * Math.min(item.synonyms.length, 4))];
        const exclude = new Set([item.word.toLowerCase(), ...item.synonyms.map(s => s.toLowerCase())]);
        const distractorPool = [];
        for (const other of allItems) {
          if (other.id === item.id) continue;
          const cand = other.word;
          if (cand && !exclude.has(cand.toLowerCase())) distractorPool.push(cand);
        }
        const distractors = [];
        let guard = 0;
        while (distractors.length < 3 && distractorPool.length && guard < 80) {
          guard++;
          const c = distractorPool[Math.floor(Math.random() * distractorPool.length)];
          if (!exclude.has(c.toLowerCase()) && !distractors.includes(c)) distractors.push(c);
        }
        const opts = [correct, ...distractors];
        for (let i = opts.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [opts[i], opts[j]] = [opts[j], opts[i]];
        }
        item._correct = correct;
        document.getElementById('paraSynBadge').textContent = (activeSynPack === 'zhenjing538' ? '真经538' : (activeSynPack === 'yangtuo' ? '羊驼同替' : '我的词库')) + ' · ' + (item.cat || '高频');
        stage.innerHTML =
          '<div style="font-size:26px;font-weight:900;color:var(--ink);">' + esc(item.word) + '</div>' +
          '<div class="audio-row" style="justify-content:flex-start;margin-top:8px;">' +
            '<button type="button" class="audio-btn btn-sm" data-speak="' + esc(item.word) + '">🔊 朗读</button>' +
          '</div>';
        choicesEl.innerHTML = opts.map(o => '<button type="button" class="choice-btn" data-synpchoice="' + esc(o) + '">' + esc(o) + '</button>').join('');
      }

      const _paraPackBar = document.getElementById('paraPackBar');
      if (_paraPackBar) {
        _paraPackBar.addEventListener('click', async e => {
          const btn = e.target.closest('[data-synpack]');
          if (!btn) return;
          activeSynPack = btn.getAttribute('data-synpack');
          activeSynBatch = 0;
          synPackRetry = [];
          currentSynPackItem = null;
          _paraPackBar.querySelectorAll('[data-synpack]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const packZone = document.getElementById('paraSynPackZone');
          const paraCard = document.getElementById('paraCard');
          const paraFilter = document.getElementById('paraFilterPanel');
          const glossary = document.getElementById('paraGlossaryDrawer');
          if (activeSynPack === 'featured') {
            if (packZone) packZone.classList.add('hidden');
            if (paraCard) paraCard.classList.remove('hidden');
            if (glossary) glossary.classList.remove('hidden');
            return;
          }
          if (paraCard) paraCard.classList.add('hidden');
          if (paraFilter) paraFilter.classList.add('hidden');
          if (glossary) glossary.classList.add('hidden');
          if (packZone) packZone.classList.remove('hidden');
          if (activeSynPack !== 'myvocab') await loadSynPacksData();
          pickNextSynPackItem();
        });
      }

      const _paraSynBatchRow = document.getElementById('paraSynBatchRow');
      if (_paraSynBatchRow) {
        _paraSynBatchRow.addEventListener('click', e => {
          const btn = e.target.closest('[data-synbatch]');
          if (!btn) return;
          activeSynBatch = Number(btn.getAttribute('data-synbatch') || 0);
          synPackRetry = [];
          currentSynPackItem = null;
          pickNextSynPackItem();
        });
      }

      const _paraSynChoices = document.getElementById('paraSynChoices');
      if (_paraSynChoices) {
        _paraSynChoices.addEventListener('click', e => {
          const btn = e.target.closest('[data-synpchoice]');
          if (!btn || synPackSubmitted || !currentSynPackItem) return;
          synPackSubmitted = true;
          const item = currentSynPackItem;
          const picked = btn.getAttribute('data-synpchoice');
          const isOk = picked.toLowerCase() === String(item._correct || '').toLowerCase();
          _paraSynChoices.querySelectorAll('.choice-btn').forEach(b => {
            const val = String(b.getAttribute('data-synpchoice') || '').toLowerCase();
            b.disabled = true;
            if (val === String(item._correct || '').toLowerCase()) b.classList.add('is-right');
            else if (b === btn && !isOk) b.classList.add('is-wrong');
          });
          const list = ensureSynPackMastered(activeSynPack);
          if (isOk) {
            if (!list.includes(item.id)) list.push(item.id);
          } else {
            const idx = list.indexOf(item.id);
            if (idx !== -1) list.splice(idx, 1);
            if (!synPackRetry.some(r => r.id === item.id)) {
              synPackRetry.push({ id: item.id, dueAt: synPackStep + 4 + Math.floor(Math.random() * 6) });
            }
          }
          markDirtyAndSync();
          const fbEl = document.getElementById('paraSynFeedback');
          if (fbEl) {
            fbEl.innerHTML =
              buildCompactStatusBanner({
                tone: isOk ? 'ok' : 'bad',
                lead: isOk ? ('✅ 命中！' + item.word + ' ≈ ' + item._correct) : ('❌ 选错了（你选了 ' + picked + '）· 正确：' + item._correct),
                rightText: isOk ? '已记入本组已掌握' : '已加入随机回炉'
              }) +
              '<div class="detail-card" style="margin-top:8px;">' +
                '<div class="det-line"><span class="det-tag tag-col">中文</span><span>' + esc(item.meaning) + '</span></div>' +
                '<div class="det-line"><span class="det-tag tag-rel">全部同替</span><strong>' + esc(item.synonyms.join(' / ')) + '</strong></div>' +
              '</div>' +
              '<div class="btn-row"><button type="button" class="btn btn-primary" id="btnSynPackNext">下一题 →</button></div>';
            fbEl.classList.remove('hidden');
            const nextBtn = document.getElementById('btnSynPackNext');
            if (nextBtn) nextBtn.addEventListener('click', () => { currentSynPackItem = null; pickNextSynPackItem(); });
          }
        });
      }

      document.querySelectorAll('[data-pmode]').forEach(btn => {
        btn.addEventListener('click', () => {
          paraMode = btn.getAttribute('data-pmode');
          document.querySelectorAll('[data-pmode]').forEach(b => b.classList.toggle('active', b === btn));
          renderParaCard(false);
          refreshAllFilterSummaries();
        });
      });

      document.getElementById('paraChoiceZone').addEventListener('click', e => {
        if (paraSubmitted) return;
        const btn = e.target.closest('[data-pchoice]');
        if (!btn) return;
        paraSubmitted = true;
        const chosen = btn.getAttribute('data-pchoice');
        const ok = currentParaItem.targets.includes(chosen);
        document.querySelectorAll('#paraChoiceZone .choice-btn').forEach(b => {
          const val = b.getAttribute('data-pchoice');
          if (currentParaItem.targets.includes(val)) b.classList.add('is-correct');
          else if (b === btn) b.classList.add('is-wrong');
          b.disabled = true;
        });
        revealParaResult({
          isCorrect: ok,
          verdictHtml: ok
            ? '<div class="verdict-banner verdict-ok"><span>✅ 秒速定位成功！</span><span>' + esc(currentParaItem.stemWord) + ' ↔ ' + esc(chosen) + '</span></div>'
            : '<div class="verdict-banner verdict-err"><span>❌ 未选对替换词，3 组后自动重测</span><span>正确答案：' + esc(currentParaItem.targets[0]) + '</span></div>'
        });
      });

      document.getElementById('btnParaHint').addEventListener('click', () => {
        paraHintLevel = Math.min(2, paraHintLevel + 1);
        document.getElementById('paraHintSlot').innerHTML =
          '<div class="hint-box" style="margin-top:8px;">' + esc(buildWordHint(currentParaItem.targets[0], paraHintLevel)) + '</div>';
      });

      document.getElementById('paraTypeForm').addEventListener('submit', e => {
        e.preventDefault();
        if (paraSubmitted) { pickNextParaphrase(false); return; }
        paraSubmitted = true;
        const inp = document.getElementById('paraTypeInput');
        const val = inp.value;
        inp.disabled = true;
        if (!val.trim()) {
          revealParaResult({
            isCorrect: false,
            verdictHtml: '<div class="verdict-banner verdict-err"><span>👀 已揭晓答案，3 组后重测</span></div>'
          });
          return;
        }
        const diffRes = renderCharDiffHtml(val, currentParaItem.targets, currentParaItem.targets[0]);
        if (diffRes.isExact) {
          revealParaResult({
            isCorrect: true,
            verdictHtml: '<div class="verdict-banner verdict-ok"><span>✅ 替换词拼写完全正确！</span><span>' + esc(diffRes.bestTarget) + '</span></div>',
            diffHtml: '<div class="diff-panel"><div class="diff-label">逐字母对比</div><div class="diff-stream">' + diffRes.html + '</div></div>'
          });
          speak(currentParaItem.targets[0]);
          return;
        }

        const primaryWord = currentParaItem.targets[0];
        const cleanTyped = val.trim().toLowerCase().replace(/\s+/g, ' ');
        const stemLower = String(currentParaItem.stemWord || '').toLowerCase().trim();
        const targetObj = wordByLower.get(primaryWord.toLowerCase()) || {
          word: primaryWord,
          ipa: '',
          pos: '',
          meaning: currentParaItem.meaning,
          collocation: '',
          collocationTrans: '',
          mnemonic: currentParaItem.tip || '',
          speechText: primaryWord,
          accepted: currentParaItem.targets,
          relations: { synonyms: currentParaItem.targets.slice(1).map(t => t.toLowerCase()) }
        };

        let paraDiag;
        if (cleanTyped && stemLower && (cleanTyped === stemLower || stemLower.includes(cleanTyped) && cleanTyped.length >= 4)) {
          paraDiag = {
            kind: 'wrong_vocab_word',
            diffRes,
            cleanUser: cleanTyped,
            rawUser: val.trim(),
            typedMeta: lookupKnownWordMeta(cleanTyped) || { word: val.trim(), ipa: '', pos: '', meaning: currentParaItem.meaning + '（题干原词）', collocation: '', speechText: val.trim() },
            curated: null,
            showCharDiff: false,
            stemTrapMsg: '你填的是题干定位原词「' + currentParaItem.stemWord + '」，考场原文通常会同义改写为「' + currentParaItem.targets.join(' / ') + '」。'
          };
        } else {
          paraDiag = diagnoseSpellingAttempt(val, targetObj, 'zh2en');
        }

        revealParaResult({
          isCorrect: false,
          verdictHtml: paraDiag.kind === 'typo'
            ? '<div class="verdict-banner verdict-err"><span>❌ 拼写偏差，3 组后重测</span></div>'
            : '<div class="verdict-banner verdict-err"><span>💡 未命中目标替换词「' + esc(primaryWord) + '」，已生成辨析讲解（3 组后重测）</span></div>',
          explainHtml: renderDiagnosisExplainCard(paraDiag, targetObj, 'zh2en'),
          diffHtml: paraDiag.showCharDiff
            ? '<div class="diff-panel"><div class="diff-label">逐字母对比</div><div class="diff-stream">' + diffRes.html + '</div></div>'
            : ''
        });
        speak(primaryWord);
      });

      document.getElementById('btnParaSkip').addEventListener('click', () => {
        if (paraSubmitted) return;
        paraSubmitted = true;
        document.getElementById('paraTypeInput').disabled = true;
        revealParaResult({
          isCorrect: false,
          verdictHtml: '<div class="verdict-banner verdict-err"><span>👀 已揭晓替换词，3 组后重测</span></div>'
        });
      });

      // ================================================================
      // MODULE 3B: PEEL PARAGRAPH MICRO-WRITING
      // ================================================================
      let currentPwTask = PARAGRAPH_TASKS[0];
      let currentPwBound = [];

      function validateParagraph(text, task, boundWords) {
        const checks = [];
        const trimmed = text.trim();
        const words = trimmed.split(/\s+/).filter(Boolean);
        const wc = words.length;
        const [minW, maxW] = task.targetWordsRange || [55, 125];

        // 1. Word count
        if (wc < minW) {
          checks.push({ level: 'warn', msg: '⚠️ 篇幅偏短（' + wc + ' 词），建议扩展至 ' + minW + '–' + maxW + ' 词以充分展开 TR 论证链。' });
        } else if (wc > maxW + 25) {
          checks.push({ level: 'warn', msg: '⚠️ 篇幅较长（' + wc + ' 词），考场建议精炼控制在 70–115 词以免挤压审校时间。' });
        } else {
          checks.push({ level: 'ok', msg: '✅ 段落字数理想（' + wc + ' 词），符合雅思高分主体段体量。' });
        }

        // 2. Bound vocabulary check
        let hitCount = 0;
        for (const bw of boundWords) {
          const used = containsBoundWord(trimmed, bw);
          if (used) hitCount++;
          checks.push({
            level: used ? 'ok' : 'warn',
            msg: (used ? '✅ 已融入绑定词：' : '⚠️ 尚未检测到绑定词：') + bw.word
          });
        }
        if (boundWords.length && hitCount === 0) {
          checks.push({ level: 'err', msg: '❌ 尚未用上任何本题绑定词库单词，建议至少融入 1–2 个提升 LR 词汇多样性。' });
        }

        // 3. Cohesion & Academic connectors (CC)
        const connectors = trimmed.match(/\b(however|whereas|although|even\s+though|while|consequently|therefore|thereby|moreover|furthermore|without|for\s+instance|for\s+example|ultimately|in\s+contrast|by\s+contrast|yet|as\s+a\s+result|so\s+that|in\s+order\s+to|despite|instead|unless|because|since)\b/gi) || [];
        const uniqConn = new Set(connectors.map(c => c.toLowerCase()));
        checks.push({
          level: uniqConn.size >= 2 ? 'ok' : 'warn',
          msg: uniqConn.size >= 2
            ? '✅ 逻辑衔接丰富（检测到 ' + [...uniqConn].join(', ') + '），利于 CC 连贯分。'
            : '⚠️ 建议加入 2 个以上逻辑纽带（如 whereas / consequently / thereby / without / ultimately）。'
        });

        // 4. Fatal IELTS grammar redlines (GRA)
        if (/\b(although|even though|though)\b[^.?!]*\bbut\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：句中误叠用了 Although ... but ...，请删去 but。' });
        }
        if (/\bbecause\b[^.?!]*\bso\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：句中误叠用了 Because ... so ...，请删去 so。' });
        }
        if (/,\s*that\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：逗号后非限制性定语从句禁写 , that，请改为 , which 或 , who。' });
        }
        if (/\b(a|an|many|several)\s+(feedback|advice|information|evidence|progress|research|damage)s?\b/i.test(trimmed) ||
            /\b(feedbacks|advices|informations|evidences|damages)\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：不可数名词（feedback / evidence / damage 等）不可加 a/an 或复数 -s。' });
        }
        if (/\b(is|are|was|were|been)\s+(occurred|happened|emerged|declined|shrank|risen)\b/i.test(trimmed)) {
          checks.push({ level: 'err', msg: '❌ 触发红线：occur / happen / emerge / decline / rise 禁止使用被动语态。' });
        }

        return checks;
      }

      function renderParagraphTask(keepWords = false) {
        if (!keepWords || !currentPwBound.length) {
          currentPwBound = pickBoundWords(3);
        }
        const t = currentPwTask;
        document.getElementById('pwTagPill').textContent = t.tag;
        document.getElementById('pwTitle').textContent = t.title;
        document.getElementById('pwPrompt').innerHTML = '<strong>英文题目要求：</strong>' + esc(t.prompt);
        document.getElementById('pwScaffold').innerHTML = t.scaffold.map(s => '<li>' + esc(s) + '</li>').join('');
        document.getElementById('pwBoundChips').innerHTML = currentPwBound.map(w =>
          '<button type="button" class="bound-chip" data-pwid="' + w.id + '">' +
            '<strong>' + esc(w.word) + '</strong> <span style="font-size:11.5px;color:var(--cobalt);">' + esc(w.pos) + '</span>' +
            '<small>' + esc(w.meaning) + '</small>' +
          '</button>'
        ).join('');
        document.getElementById('pwBoundTip').classList.add('hidden');
        document.getElementById('pwResultBox').classList.add('hidden');
        document.querySelectorAll('#paraTaskChipRow [data-pwtid]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-pwtid') === t.id);
        });
        refreshAllFilterSummaries();
      }

      const pwChipRow = document.getElementById('paraTaskChipRow');
      pwChipRow.innerHTML += PARAGRAPH_TASKS.map((t, i) =>
        '<button type="button" class="chip-btn violet' + (i === 0 ? ' active' : '') + '" data-pwtid="' + t.id + '">' + esc(t.tag) + '</button>'
      ).join('');

      pwChipRow.addEventListener('click', e => {
        const btn = e.target.closest('[data-pwtid]');
        if (!btn) return;
        const found = PARAGRAPH_TASKS.find(t => t.id === btn.getAttribute('data-pwtid'));
        if (found) {
          currentPwTask = found;
          document.getElementById('pwInput').value = '';
          document.getElementById('pwWordCount').textContent = '当前 0 词 · 建议 60–110 词';
          renderParagraphTask(false);
        }
      });

      document.querySelectorAll('[data-wsub]').forEach(btn => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-wsub');
          document.querySelectorAll('[data-wsub]').forEach(b => b.classList.toggle('active', b === btn));
          document.getElementById('sentenceSubPane').classList.toggle('hidden', mode !== 'sentence');
          document.getElementById('paragraphSubPane').classList.toggle('hidden', mode !== 'paragraph');
          if (mode === 'paragraph') renderParagraphTask(true);
        });
      });

      document.getElementById('btnPwRebind').addEventListener('click', () => {
        currentPwBound = pickBoundWords(3);
        renderParagraphTask(true);
      });
      document.getElementById('btnPwNext').addEventListener('click', () => {
        const idx = PARAGRAPH_TASKS.findIndex(t => t.id === currentPwTask.id);
        currentPwTask = PARAGRAPH_TASKS[(idx + 1) % PARAGRAPH_TASKS.length];
        document.getElementById('pwInput').value = '';
        document.getElementById('pwWordCount').textContent = '当前 0 词 · 建议 60–110 词';
        renderParagraphTask(false);
      });

      document.getElementById('pwBoundChips').addEventListener('click', e => {
        const chip = e.target.closest('[data-pwid]');
        if (!chip) return;
        const w = wordById.get(chip.getAttribute('data-pwid'));
        if (!w) return;
        speak(w.speechText, { btn: chip, skipLabelSwap: true });
        const tip = document.getElementById('pwBoundTip');
        tip.innerHTML = '<span class="det-tag tag-col">搭配参考</span> <strong>' + esc(w.collocation) + '</strong>' + (w.collocationTrans ? '（' + esc(w.collocationTrans) + '）' : '') + ' · 例：' + esc(w.example_en);
        tip.classList.remove('hidden');
      });

      document.getElementById('pwInput').addEventListener('input', e => {
        const wc = e.target.value.trim().split(/\s+/).filter(Boolean).length;
        document.getElementById('pwWordCount').textContent = '当前 ' + wc + ' 词 · 建议 60–110 词';
      });

      document.getElementById('btnCheckPw').addEventListener('click', () => {
        const text = document.getElementById('pwInput').value.trim();
        if (!text) {
          showToast('请先输入主体段内容再体检');
          document.getElementById('pwInput').focus();
          return;
        }
        const checks = validateParagraph(text, currentPwTask, currentPwBound);
        const resBox = document.getElementById('pwResultBox');
        resBox.innerHTML =
          '<ul class="check-list">' +
            checks.map(c => '<li class="check-item ci-' + c.level + '">' + esc(c.msg) + '</li>').join('') +
          '</ul>' +
          '<div class="detail-card">' +
            '<div class="det-line"><span class="det-tag tag-ex">🌟 Band 7.5+ 高分示范段</span> <button type="button" class="audio-btn btn-sm" id="btnPwModelSpeak" data-speak="' + esc(currentPwTask.modelEn) + '">🔊 朗读范文</button></div>' +
            '<div style="font-size:14.5px;line-height:1.65;color:var(--ink);">' + esc(currentPwTask.modelEn) + '</div>' +
            '<div style="font-size:13px;color:var(--muted);">' + esc(currentPwTask.modelZh) + '</div>' +
          '</div>';
        resBox.classList.remove('hidden');

        const hist = appState.sentenceHistory || [];
        if (!hist.length || hist[0].sentence !== text) {
          hist.unshift({
            time: new Date().toISOString(),
            topicNum: currentPwTask.tag,
            ruleTitle: currentPwTask.title,
            bound: currentPwBound.map(w => w.word).join(', '),
            sentence: text
          });
          appState.sentenceHistory = hist.slice(0, 60);
          markDirtyAndSync();
          renderSentenceHistory();
        }
      });

      document.getElementById('btnCopyPwPrompt').addEventListener('click', () => {
        const text = document.getElementById('pwInput').value.trim() || '（尚未输入，请示范并解析）';
        const boundList = currentPwBound.map(w => w.word + ' (' + w.meaning + ')').join('、');
        const prompt = [
          '请作为雅思写作 8.5 分考官，按官方四项评分标准（TR / CC / LR / GRA）对我的主体段进行精批与 Band 7.5+ 改写：',
          '',
          '- **题目要求**：' + currentPwTask.prompt,
          '- **建议融入词汇**：' + boundList,
          '- **我的段落**：' + text,
          '',
          '请输出：① 当前分段预估（TR/CC/LR/GRA）；② 逐句语法/搭配/逻辑硬伤诊断；③ 保留我原有思路的 Band 7.5+ 润色版；④ 中文译文与 1 条最致命的提分建议。'
        ].join('\n');
        copyTextSafely(prompt, '🤖 AI 考官段落精批指令');
      });

      // ================================================================
      // MODULE 4: SPEAKING PART 2 & 3 WORKSTATION
      // ================================================================
      let currentSpeakingCard = SPEAKING_CARDS[0];
      let spUsedVocab = new Set();
      let spTimerInterval = null;
      let spRemainingSec = 120;
      let spTotalSec = 120;

      const spCardRow = document.getElementById('speakingCardRow');
      spCardRow.innerHTML += SPEAKING_CARDS.map((c, i) =>
        '<button type="button" class="chip-btn' + (i === 0 ? ' active' : '') + '" data-scid="' + c.id + '">' + esc(c.cat) + '</button>'
      ).join('');

      function formatTimer(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      }

      function stopSpeakingTimer(resetTo = 120, label = '考场计时器（未启动）') {
        clearInterval(spTimerInterval);
        spTimerInterval = null;
        spTotalSec = resetTo;
        spRemainingSec = resetTo;
        const ro = document.getElementById('spTimerReadout');
        const fill = document.getElementById('spTimerFill');
        document.getElementById('spTimerLabel').textContent = label;
        ro.textContent = formatTimer(spRemainingSec);
        ro.classList.remove('is-warn');
        fill.style.width = '0%';
        fill.classList.remove('is-warn');
      }

      function startSpeakingTimer(seconds, label) {
        stopSpeakingTimer(seconds, label);
        const ro = document.getElementById('spTimerReadout');
        const fill = document.getElementById('spTimerFill');
        spTimerInterval = setInterval(() => {
          spRemainingSec = Math.max(0, spRemainingSec - 1);
          ro.textContent = formatTimer(spRemainingSec);
          const pct = Math.round(((spTotalSec - spRemainingSec) / spTotalSec) * 100);
          fill.style.width = pct + '%';
          if (spRemainingSec <= 15) {
            ro.classList.add('is-warn');
            fill.classList.add('is-warn');
          }
          if (spRemainingSec === 0) {
            clearInterval(spTimerInterval);
            spTimerInterval = null;
            showToast('⏰ 时间到！');
          }
        }, 1000);
      }

      function renderSpeakingCard() {
        const c = currentSpeakingCard;
        spUsedVocab = new Set();
        document.querySelectorAll('#speakingCardRow [data-scid]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-scid') === c.id);
        });
        document.getElementById('spCatPill').textContent = c.cat + ' · 万能串题素材';
        document.getElementById('spTitle').textContent = c.title;
        document.getElementById('spCoversRow').innerHTML =
          '<span class="ctrl-label">可套用真题：</span>' +
          c.covers.map(cv => '<span class="qtype-badge qt-en2zh">' + esc(cv) + '</span>').join('');
        document.getElementById('spCueList').innerHTML = c.cuePoints.map((pt, i) =>
          '<li><strong>' + (i + 1) + '.</strong> ' + esc(pt) + '</li>'
        ).join('');
        document.getElementById('spTenseTip').innerHTML = '<strong>⏱️ 时态防丢分提醒：</strong>' + esc(c.tenseTip);

        const chipsEl = document.getElementById('spVocabChips');
        chipsEl.innerHTML = c.vocabWords.map(wordStr => {
          const match = VOCAB_DATA.find(w => w.word.toLowerCase() === wordStr.toLowerCase());
          const ipa = match ? match.ipa : '';
          const zh = match ? match.meaning : '';
          return '<button type="button" class="vocab-check-chip" data-spword="' + esc(wordStr) + '">' +
            '<strong>' + esc(wordStr) + '</strong> <span style="font-size:11.5px;color:var(--cobalt);">' + esc(ipa) + '</span>' +
            '<small>' + esc(zh) + '</small>' +
          '</button>';
        }).join('');

        document.getElementById('spNoteInput').value = (appState.speakingNotes && appState.speakingNotes[c.id]) || '';
        document.getElementById('spSampleEn').textContent = c.sampleEn;
        document.getElementById('spSampleZh').textContent = c.sampleZh;
        const spSampleSpeakBtn = document.getElementById('btnSpSampleSpeak');
        const spSampleSlowBtn = document.getElementById('btnSpSampleSlow');
        if (spSampleSpeakBtn) spSampleSpeakBtn.setAttribute('data-speak', c.sampleEn || '');
        if (spSampleSlowBtn) spSampleSlowBtn.setAttribute('data-speak', c.sampleEn || '');

        document.getElementById('spPart3List').innerHTML = c.part3.map((p3, idx) =>
          '<div class="part3-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">' +
              '<div style="font-weight:800;font-size:14.5px;color:var(--ink);">Q' + (idx + 1) + ': ' + esc(p3.qEn) + '</div>' +
              '<button type="button" class="audio-btn btn-sm" data-p3speak="' + esc(p3.qEn) + '" data-speak="' + esc(p3.qEn) + '" style="min-height:32px;padding:3px 10px;font-size:12px;">🔊 提问</button>' +
            '</div>' +
            '<div style="font-size:12.5px;color:var(--muted);margin-top:3px;">' + esc(p3.qZh) + '</div>' +
            '<div style="font-size:13px;color:var(--cobalt);margin-top:5px;"><strong>破题思路：</strong>' + esc(p3.idea) + '</div>' +
          '</div>'
        ).join('');
        refreshAllFilterSummaries();
      }

      spCardRow.addEventListener('click', e => {
        const btn = e.target.closest('[data-scid]');
        if (!btn) return;
        const found = SPEAKING_CARDS.find(c => c.id === btn.getAttribute('data-scid'));
        if (found) {
          currentSpeakingCard = found;
          stopSpeakingTimer(120);
          renderSpeakingCard();
        }
      });

      document.getElementById('btnSpPrep').addEventListener('click', () => startSpeakingTimer(60, '⏱️ Part 2 审题记笔记倒计时'));
      document.getElementById('btnSpTalk').addEventListener('click', () => startSpeakingTimer(120, '🎙️ Part 2 连续作答倒计时'));
      document.getElementById('btnSpReset').addEventListener('click', () => stopSpeakingTimer(120));

      document.getElementById('spVocabChips').addEventListener('click', e => {
        const chip = e.target.closest('[data-spword]');
        if (!chip) return;
        const w = chip.getAttribute('data-spword');
        speak(w, { btn: chip, skipLabelSwap: true });
        if (spUsedVocab.has(w)) {
          spUsedVocab.delete(w);
          chip.classList.remove('used');
        } else {
          spUsedVocab.add(w);
          chip.classList.add('used');
        }
      });

      let spNoteTimer = null;
      document.getElementById('spNoteInput').addEventListener('input', e => {
        if (!appState.speakingNotes) appState.speakingNotes = {};
        appState.speakingNotes[currentSpeakingCard.id] = e.target.value;
        clearTimeout(spNoteTimer);
        spNoteTimer = setTimeout(() => { markDirtyAndSync(); }, 500);
      });

      document.getElementById('btnSpToggleZh').addEventListener('click', () => {
        document.getElementById('spSampleZh').classList.toggle('hidden');
      });

      document.getElementById('btnCopySpPrompt').addEventListener('click', () => {
        const c = currentSpeakingCard;
        const notes = document.getElementById('spNoteInput').value.trim() || '（尚未写提纲，请结合建议词汇帮我打磨口语提纲与自然表达）';
        const prompt = [
          '请作为雅思口语 8.5 分考官，按 FC / LR / GRA / PR 四项标准帮我打磨 Part 2 串题表达：',
          '',
          '- **题目**：' + c.title,
          '- **可串题方向**：' + c.covers.join(' / '),
          '- **计划融入词库词**：' + c.vocabWords.join(', '),
          '- **我的提纲/口述草稿**：' + notes,
          '',
          '请提供：① 时态与口语自然度修正（去掉书面僵硬词，保留高级搭配）；② 一版自然流利、带停顿与连词的 1分45秒地道参考口述；③ 1 个配套 Part 3 高分延伸回答思路。'
        ].join('\n');
        copyTextSafely(prompt, '🤖 AI 口语考官四维点评指令');
      });

      // Supabase REST Cloud Sync Engine (Zero External SDK)
      function applyHydratedUi() {
        document.querySelectorAll('#scopeRow [data-scope]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-scope') === appState.scope);
        });
        document.querySelectorAll('[data-qtype]').forEach(b => {
          const qt = b.getAttribute('data-qtype');
          const on = Boolean(appState.enabledTypes && appState.enabledTypes[qt]);
          b.classList.toggle('on', on);
          b.textContent = (on ? '☑ ' : '☐ ') + b.textContent.replace(/^[☑☐]\s*/, '');
        });
        document.querySelectorAll('#grammarFilterRow [data-gfilter]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-gfilter') === appState.grammarFilter);
        });
        updateDateFilterUI();
        refreshAccentBtn();
        refreshRetypeBtn();
        updateKPIs();
        updateScopeCounts();
        renderNotebookDrawer();
        if (typeof refreshSwFlashUi === 'function') refreshSwFlashUi();
        renderConfusedPairsDrawer();
        renderSentenceHistory();
        renderBtUpgradeDrawer();
        refreshReadingVocabUi();
        renderParaGlossaryDrawer();
        if (typeof refreshCamBlankAfterSync === 'function') refreshCamBlankAfterSync();
        if (typeof refreshReadingMistakeAfterSync === 'function') refreshReadingMistakeAfterSync();
        syncAiCfgInputs();
        if (appState.aiConfig && appState.aiConfig.apiKey) {
          setAiStatus('☁️ 已同步 API 配置（模型：' + appState.aiConfig.model + '），可直接随机抽词生成', 'ok');
        }
        const inActiveVocabCard = Boolean(
          currentCard &&
          activeTab === 'vocab' &&
          (cardSubmitted || vocabSubMode === 'drill' || isGroupQuizActive() || isCheckpointTestActive() || isTodayReviewActive() || isDueReviewActive())
        );
        renderDailyPlanBar();
        renderDueSubBadge();
        renderCheckpointSubBadge();
        renderTodayReviewSubBadge();
        if (!inActiveVocabCard) {
          if (vocabSubMode === 'due') renderDueReviewUi();
          if (vocabSubMode === 'checkpoint') renderCheckpointUi();
          if (vocabSubMode === 'today') renderTodayReviewUi();
          renderGroupSprintUi();
        }
        loadPassageBtRecord((getCurrentPassage() || {}).id);
        if (activeTab === 'reading') {
          renderReadingNav();
          renderReadingPassage();
          if (readingSubMode === 'myfeed') renderReadingFeed();
        }
        if (currentListenItem) updateListenHeader();
        renderListenDrawer();
        if (typeof renderSentDictBadge === 'function') renderSentDictBadge();
        if (activeTab === 'listening' && listenSubMode === 'sentences') renderSentDictCard(false);
        if (currentGrammarTask) renderGrammarTask(false);
        if (currentParaItem) updateParaHeader();
        if (currentSpeakingCard) renderSpeakingCard();
      }

      function applyMergedRemoteState(merged) {
        const prevDfJson = JSON.stringify(appState.dateFilter);
        const wasInDueQuiz = vocabSubMode === 'due' && appState.dueReview && appState.dueReview.stage === 'quiz' && Array.isArray(appState.dueReview.queue) && appState.dueReview.queue.length > 0;
        const prevDueCopy = wasInDueQuiz ? JSON.parse(JSON.stringify(appState.dueReview)) : null;
        const wasInGroupQuiz = vocabSubMode === 'group' && appState.groupSprint && appState.groupSprint.stage === 'quiz';
        const prevGroupCopy = wasInGroupQuiz ? JSON.parse(JSON.stringify(appState.groupSprint)) : null;
        const normalized = { ...defaultState(), ...merged };
        normalized.cleanSlateV2 = Boolean(merged.cleanSlateV2 || true);
        normalized.reviewPrefsV2 = Boolean(merged.reviewPrefsV2);
        if (typeof normalized.retypeOnMiss !== 'boolean') normalized.retypeOnMiss = true;
        if (!normalized.confusedPairs || typeof normalized.confusedPairs !== 'object') normalized.confusedPairs = {};
        normalized.dateFilter = normalizeClientDateFilter(normalized.dateFilter);
        normalizeNotebookAndReading(normalized);
        normalizeGroupSprint(normalized);
        normalizeDueReview(normalized);
        if (!normalized.todayWordOutcomes || typeof normalized.todayWordOutcomes !== 'object') normalized.todayWordOutcomes = {};
        if (!Array.isArray(normalized.todayNewIds)) normalized.todayNewIds = [];
        if (!Array.isArray(normalized.todayReviewIds)) normalized.todayReviewIds = [];
        if (![1, 2, 3].includes(Number(normalized.dailyReviewRatio))) normalized.dailyReviewRatio = 3;
        normalized.dailyNewGoal = Math.max(10, Number(normalized.dailyNewGoal || 20));
        if (normalized.todayDate !== getTodayKey()) {
          normalized.todayDate = getTodayKey();
          normalized.todayDone = 0;
          normalized.todayRight = 0;
          normalized.todayWordOutcomes = {};
          normalized.todayNewIds = [];
          normalized.todayReviewIds = [];
        }
        applyReviewPrefsV2(normalized);
        if (wasInDueQuiz && prevDueCopy) {
          const localDueTs = Number(prevDueCopy.updatedAt || 0);
          const remoteDueTs = Number((normalized.dueReview && normalized.dueReview.updatedAt) || 0);
          if (localDueTs > remoteDueTs) {
            normalized.dueReview = prevDueCopy;
          } else if (normalized.dueReview) {
            if (normalized.dueReview.stage === 'overview' && Array.isArray(prevDueCopy.queue) && prevDueCopy.queue.length > 0) {
              normalized.dueReview.stage = 'quiz';
              if (!Array.isArray(normalized.dueReview.queue) || normalized.dueReview.queue.length === 0) {
                normalized.dueReview.queue = prevDueCopy.queue;
              }
            }
            if (remoteDueTs > localDueTs && !cardSubmitted && currentCard && Array.isArray(normalized.dueReview.queue) && !normalized.dueReview.queue.includes(currentCard.id)) {
              currentCard = null;
              cardSubmitted = false;
            }
          }
        }
        if (wasInGroupQuiz && prevGroupCopy) {
          const localGsTs = Number(prevGroupCopy.updatedAt || 0);
          const remoteGsTs = Number((normalized.groupSprint && normalized.groupSprint.updatedAt) || 0);
          if (localGsTs > remoteGsTs) {
            normalized.groupSprint = prevGroupCopy;
          }
        }
        normalizeDueReview(normalized);
        normalizeTodayReview(normalized);
        appState = normalized;
        localWasAutoMigratedV2 = false;
        ensureValidDateFilterDefaults();
        saveState();
        if (JSON.stringify(appState.dateFilter) !== prevDfJson) {
          syncDateRoundWithFilter(false);
        }
        applyHydratedUi();
      }

      async function pushCloudProgress(immediate = false, opts = {}) {
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
        const syncKey = getActiveSyncKey();
        if (!syncKey) {
          setCloudStatusUI('local', '🔒 仅本地保存');
          if (immediate) showToast('⚠️ 请先输入或生成私人口令，再推送到云端');
          return;
        }
        if (cloudSyncPromise && !immediate && !opts.keepalive) {
          pendingCloudPush = true;
          return cloudSyncPromise;
        }
        const run = (async () => {
          setCloudStatusUI('syncing', '⏳ 同步中...');
          const syncApi = window.__IELTS_SYNC__;
          try {
            const ts = appState.updatedAt || Date.now();
            appState.updatedAt = ts;
            appState.vocabUpdatedAt = Number(appState.vocabUpdatedAt || ts);
            saveState();

            if (!opts.forceOverwrite && syncApi && (!hasPulledCloudOnce || immediate || Date.now() - lastCloudSyncAt > 10000)) {
              const pullRes = await syncApi.fetchCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey);
              if (pullRes.ok) {
                hasPulledCloudOnce = true;
                if (pullRes.found && pullRes.remote) {
                  const merged = syncApi.mergeStates(appState, pullRes.remote);
                  if (syncApi.statesDiffer(appState, merged)) {
                    applyMergedRemoteState(merged);
                  }
                }
              }
            }

            const pushTs = appState.updatedAt || Date.now();
            const up = syncApi
              ? await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, appState, pushTs, { keepalive: Boolean(opts.keepalive) })
              : { ok: false, error: 'Sync client unavailable' };
            if (!up.ok) throw new Error(up.error || ('HTTP ' + up.status));

            pendingCloudPush = false;
            hasPulledCloudOnce = true;
            lastCloudSyncAt = Date.now();
            if (syncKey === LEGACY_PUBLIC_SYNC_KEY) {
              setCloudStatusUI('offline', '⚠️ 建议更换旧口令');
            } else {
              setCloudStatusUI('synced', '☁️ 云端已同步');
            }
            if (immediate) showToast('☁️ 已成功同步最新进度到云端');
          } catch (err) {
            pendingCloudPush = true;
            setCloudStatusUI('offline', '⚠️ 待重传（离线保留）');
            if (immediate) showToast('⚠️ 推送失败，已安全保留在本地并将在联网后自动重传');
          }
        })();
        cloudSyncPromise = run;
        try { return await run; } finally { if (cloudSyncPromise === run) cloudSyncPromise = null; }
      }

      async function pullCloudProgress(opts = {}) {
        const silent = opts.silent !== false;
        const force = Boolean(opts.force);
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
          setCloudStatusUI('offline', '⚠️ 离线本地模式');
          return;
        }
        const syncKey = getActiveSyncKey();
        if (!syncKey) {
          setCloudStatusUI('local', '🔒 仅本地保存');
          if (!silent) showToast('🔒 当前为纯本地模式（未绑定云同步口令）');
          return;
        }
        if (cloudSyncPromise && !force) return cloudSyncPromise;
        const run = (async () => {
          setCloudStatusUI('syncing', '⏳ 同步中...');
          const syncApi = window.__IELTS_SYNC__;
          try {
            const res = await syncApi.fetchCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey);
            if (!res.ok) throw new Error(res.error || ('HTTP ' + res.status));
            hasPulledCloudOnce = true;

            if (res.found && res.remote) {
              const remote = res.remote;
              const remoteWasPreV2 = !remote.cleanSlateV2;
              let merged;
              if (force) {
                merged = { ...defaultState(), ...remote, syncKey, updatedAt: res.remoteTs };
                merged.cleanSlateV2 = Boolean(remote.cleanSlateV2);
                if ((!merged.aiConfig || !merged.aiConfig.apiKey) && appState.aiConfig && appState.aiConfig.apiKey) {
                  merged.aiConfig = { ...appState.aiConfig };
                }
                if (!merged.dailyCheckin && appState.dailyCheckin) {
                  merged.dailyCheckin = appState.dailyCheckin;
                }
              } else {
                merged = syncApi.mergeStates(appState, remote);
              }

              const localChanged = syncApi.statesDiffer(appState, merged) || localWasAutoMigratedV2;
              const remoteNeedsPush = !force && (pendingCloudPush || remoteWasPreV2 || syncApi.statesDiffer(remote, merged));

              if (localChanged) {
                applyMergedRemoteState(merged);
                if (!silent || syncApi.statesDiffer(appState, remote)) {
                  showToast('☁️ 已同步最新进度');
                }
              }

              if (remoteNeedsPush) {
                const up = await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, appState, appState.updatedAt || Date.now(), { keepalive: false });
                if (!up.ok) {
                  pendingCloudPush = true;
                  throw new Error(up.error || ('HTTP ' + up.status));
                }
                pendingCloudPush = false;
              }
            } else if (pendingCloudPush || Number(appState.updatedAt || 0) > 0 || Object.keys(appState.statuses || {}).length > 0 || (appState.aiConfig && appState.aiConfig.apiKey)) {
              const up = await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, appState, appState.updatedAt || Date.now(), { keepalive: false });
              if (!up.ok) {
                pendingCloudPush = true;
                throw new Error(up.error || ('HTTP ' + up.status));
              }
              pendingCloudPush = false;
            }

            lastCloudSyncAt = Date.now();
            if (syncKey === LEGACY_PUBLIC_SYNC_KEY) {
              setCloudStatusUI('offline', '⚠️ 建议更换旧口令');
            } else {
              setCloudStatusUI('synced', '☁️ 云端已同步');
            }
            if (!silent && !res.found) showToast('☁️ 已同步至云端');
            else if (!silent) showToast('☁️ 云端已同步最新进度');
          } catch (err) {
            setCloudStatusUI('offline', pendingCloudPush ? '⚠️ 待重传（离线保留）' : '⚠️ 离线本地模式');
            if (!silent) showToast('⚠️ 无法连接云端，已切换离线本地模式');
          }
        })();
        cloudSyncPromise = run;
        try { return await run; } finally { if (cloudSyncPromise === run) cloudSyncPromise = null; }
      }

      const cloudModal = document.getElementById('cloudModal');
      function maskSyncKey(k) {
        if (!k) return '未设置（纯本地）';
        if (k.length <= 6) return k.slice(0, 2) + '***';
        return k.slice(0, 4) + '••••' + k.slice(-3);
      }

      function updateCloudMetaDisplay() {
        const metaEl = document.getElementById('cloudMetaInfo');
        const legacyWarnEl = document.getElementById('cloudLegacyWarn');
        const activeKey = getActiveSyncKey();
        if (legacyWarnEl) {
          legacyWarnEl.hidden = (activeKey !== LEGACY_PUBLIC_SYNC_KEY);
        }
        const localTime = appState.updatedAt ? new Date(appState.updatedAt).toLocaleString() : '尚未产生变更';
        const syncTime = lastCloudSyncAt ? new Date(lastCloudSyncAt).toLocaleTimeString() : '等待连接';
        const stateText = cloudMode === 'local'
          ? '🔒 仅本地保存（未绑定云同步口令，他人无法访问）'
          : (cloudMode === 'synced'
            ? '☁️ 云端已连接同步'
            : (cloudMode === 'offline' ? '⚠️ 离线本地模式 / 待更换口令' : '⏳ 同步中'));
        metaEl.innerHTML =
          '<div><strong>当前状态：</strong>' + esc(stateText) + '</div>' +
          '<div><strong>当前口令：</strong>' + esc(maskSyncKey(activeKey)) + '</div>' +
          '<div><strong>本地最新变更：</strong>' + esc(localTime) + '</div>' +
          '<div><strong>最近云端同步：</strong>' + esc(syncTime) + '</div>';
      }

      function generatePrivateSyncKey() {
        const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
        let out = 'ielts-';
        if (window.crypto && window.crypto.getRandomValues) {
          const arr = new Uint8Array(14);
          window.crypto.getRandomValues(arr);
          for (let i = 0; i < arr.length; i++) out += chars[arr[i] % chars.length];
        } else {
          for (let i = 0; i < 14; i++) out += chars[Math.floor(Math.random() * chars.length)];
        }
        return out;
      }

      document.getElementById('btnCloudSync').addEventListener('click', () => {
        const inp = document.getElementById('cloudSyncKeyInput');
        const toggleBtn = document.getElementById('btnCloudToggleKey');
        inp.value = getActiveSyncKey();
        inp.type = 'password';
        if (toggleBtn) toggleBtn.textContent = '👁 显示';
        updateCloudMetaDisplay();
        cloudModal.hidden = false;
      });
      document.getElementById('btnCloudModalClose').addEventListener('click', () => { cloudModal.hidden = true; });
      cloudModal.addEventListener('click', e => { if (e.target === cloudModal) cloudModal.hidden = true; });

      document.getElementById('btnCloudToggleKey').addEventListener('click', () => {
        const inp = document.getElementById('cloudSyncKeyInput');
        const toggleBtn = document.getElementById('btnCloudToggleKey');
        const showing = inp.type === 'text';
        inp.type = showing ? 'password' : 'text';
        toggleBtn.textContent = showing ? '👁 显示' : '🙈 隐藏';
      });

      document.getElementById('btnCloudGenKey').addEventListener('click', () => {
        const inp = document.getElementById('cloudSyncKeyInput');
        const toggleBtn = document.getElementById('btnCloudToggleKey');
        inp.value = generatePrivateSyncKey();
        inp.type = 'text';
        if (toggleBtn) toggleBtn.textContent = '🙈 隐藏';
        showToast('🎲 已生成高强度私人口令！点「⬆️ 立即推送到云端」即可迁移进度');
      });

      document.getElementById('btnCloudCopyLink').addEventListener('click', () => {
        const k = (document.getElementById('cloudSyncKeyInput').value.trim() || getActiveSyncKey());
        if (!k) {
          showToast('⚠️ 请先输入或生成私人口令');
          return;
        }
        if (location.protocol === 'http:' || location.protocol === 'https:') {
          const url = location.origin + location.pathname + '#sync=' + encodeURIComponent(k);
          copyTextSafely(url, '🔗 三端一键绑定链接');
        } else {
          copyTextSafely(k, '🔑 私人口令');
        }
      });

      document.getElementById('btnCloudDisconnect').addEventListener('click', () => {
        appState.syncKey = '';
        saveState();
        document.getElementById('cloudSyncKeyInput').value = '';
        setCloudStatusUI('local', '🔒 仅本地保存');
        updateCloudMetaDisplay();
        showToast('🔒 已切换为纯本地保存模式');
      });

      document.getElementById('btnCloudSavePull').addEventListener('click', async () => {
        const nextKey = document.getElementById('cloudSyncKeyInput').value.trim();
        if (!nextKey) {
          appState.syncKey = '';
          saveState();
          setCloudStatusUI('local', '🔒 仅本地保存');
          updateCloudMetaDisplay();
          showToast('🔒 口令已清空，当前仅本地保存');
          return;
        }
        appState.syncKey = nextKey;
        saveState();
        await pullCloudProgress({ silent: false, force: true });
        updateCloudMetaDisplay();
      });

      document.getElementById('btnCloudForcePush').addEventListener('click', async () => {
        const nextKey = document.getElementById('cloudSyncKeyInput').value.trim();
        if (!nextKey) {
          showToast('⚠️ 请先输入或生成私人口令，再推送到云端');
          document.getElementById('cloudSyncKeyInput').focus();
          return;
        }
        appState.syncKey = nextKey;
        const nowFp = Date.now();
        appState.updatedAt = nowFp;
        appState.vocabUpdatedAt = nowFp;
        pendingCloudPush = true;
        saveState();
        await pushCloudProgress(true, { forceOverwrite: true });
        updateCloudMetaDisplay();
      });

      function syncFromLocalStorageIfNewer() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object') return;
          const incomingTs = Number(parsed.updatedAt || 0);
          if (incomingTs <= Number(appState.updatedAt || 0)) return;

          const syncApi = window.__IELTS_SYNC__;
          if (syncApi) {
            const merged = syncApi.mergeStates(appState, parsed);
            applyMergedRemoteState(merged);
          } else {
            if (parsed.statuses && typeof parsed.statuses === 'object') appState.statuses = parsed.statuses;
            if (parsed.wordStats && typeof parsed.wordStats === 'object') appState.wordStats = parsed.wordStats;
            if (parsed.dailyCheckin && typeof parsed.dailyCheckin === 'object') appState.dailyCheckin = parsed.dailyCheckin;
            if (typeof parsed.syncKey === 'string') appState.syncKey = parsed.syncKey.trim();
            appState.cleanSlateV2 = true;
            localWasAutoMigratedV2 = false;
            appState.updatedAt = incomingTs;
            applyHydratedUi();
          }
          if (!getActiveSyncKey()) {
            setCloudStatusUI('local', '🔒 仅本地保存');
          }
        } catch (e) {}
      }

      function triggerForegroundSync() {
        syncFromLocalStorageIfNewer();
        if (!getActiveSyncKey()) return;
        if (pendingCloudPush) {
          pushCloudProgress(false);
        } else if (Date.now() - lastCloudSyncAt > 4000) {
          pullCloudProgress({ silent: true });
        }
      }

      window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEY) syncFromLocalStorageIfNewer();
      });
      window.addEventListener('pageshow', triggerForegroundSync);
      window.addEventListener('focus', triggerForegroundSync);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (pendingCloudPush && getActiveSyncKey()) {
            clearTimeout(cloudPushTimer);
            pushCloudProgress(false, { keepalive: true });
          }
        } else {
          triggerForegroundSync();
        }
      });
      window.addEventListener('pagehide', () => {
        if (pendingCloudPush && getActiveSyncKey()) {
          clearTimeout(cloudPushTimer);
          pushCloudProgress(false, { keepalive: true });
        }
      });
      window.addEventListener('online', () => {
        if (!getActiveSyncKey()) return;
        if (pendingCloudPush) pushCloudProgress(false);
        else pullCloudProgress({ silent: true });
      });
      setInterval(() => {
        if (document.hidden || !getActiveSyncKey()) return;
        if (pendingCloudPush) pushCloudProgress(false);
        else if (Date.now() - lastCloudSyncAt > 20000) pullCloudProgress({ silent: true });
      }, 25000);

      function initDesktopRightRail() {
        const rail = document.getElementById('appleRightRail');
        const railBody = document.getElementById('appleRightRailBody');
        const drawersHome = document.getElementById('vocabDrawersHome');
        const toggleBtn = document.getElementById('btnRightRailToggle');
        const tabBtns = Array.from(document.querySelectorAll('#appleRightRailTabs .rr-tab-btn'));
        const drawerOrder = ['notebookDrawer', 'confusedPairsDrawer'];
        const drawers = drawerOrder.map(id => document.getElementById(id)).filter(Boolean);
        if (!rail || !railBody || !drawersHome || !drawers.length) return;

        document.body.classList.add('has-right-rail');
        let activeTab = 'notebookDrawer';
        try {
          const saved = localStorage.getItem('ielts_right_rail_tab_v1');
          if (saved && drawerOrder.includes(saved)) activeTab = saved;
        } catch (e) {}

        function syncToggleUi() {
          if (!toggleBtn) return;
          const collapsed = document.documentElement.classList.contains('alg-right-collapsed');
          toggleBtn.textContent = collapsed ? '◀' : '▶';
          toggleBtn.title = collapsed ? '展开学习副栏' : '收起学习副栏';
        }

        const mq = window.matchMedia('(min-width: 1720px)');
        function syncRailDocking() {
          if (mq.matches) {
            drawers.forEach(d => {
              if (d.parentNode !== railBody) railBody.appendChild(d);
              const isActive = d.id === activeTab;
              d.classList.toggle('rr-active-drawer', isActive);
              if (isActive) d.open = true;
            });
            tabBtns.forEach(btn => {
              btn.classList.toggle('active', btn.getAttribute('data-rr') === activeTab);
            });
            if (activeTab === 'vocabLookupDrawer') renderLookupList();
            else if (activeTab === 'notebookDrawer') renderNotebookDrawer();
            else if (activeTab === 'swFlashDrawer') ensureSwFlashLoaded();
            else if (activeTab === 'confusedPairsDrawer') renderConfusedPairsDrawer();
          } else {
            drawers.forEach(d => {
              d.classList.remove('rr-active-drawer');
              d.open = false;
              if (d.parentNode !== drawersHome) drawersHome.appendChild(d);
            });
          }
        }

        tabBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-rr');
            if (!target) return;
            activeTab = target;
            try { localStorage.setItem('ielts_right_rail_tab_v1', activeTab); } catch (e) {}
            syncRailDocking();
          });
        });

        if (toggleBtn) {
          toggleBtn.addEventListener('click', () => {
            const collapsed = document.documentElement.classList.toggle('alg-right-collapsed');
            try {
              localStorage.setItem('ielts_right_rail_collapsed_v1', collapsed ? '1' : '0');
            } catch (e) {}
            syncToggleUi();
          });
        }

        syncToggleUi();
        syncRailDocking();
        if (typeof mq.addEventListener === 'function') mq.addEventListener('change', syncRailDocking);
        else if (typeof mq.addListener === 'function') mq.addListener(syncRailDocking);
      }

      function bindFilterToggle(btnId, panelId, closedLabel, openLabel) {
        const btn = document.getElementById(btnId);
        const panel = document.getElementById(panelId);
        if (!btn || !panel) return;
        btn.addEventListener('click', () => {
          const willOpen = panel.classList.contains('hidden');
          panel.classList.toggle('hidden', !willOpen);
          btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          btn.textContent = willOpen ? openLabel : closedLabel;
        });
      }

      function refreshAllFilterSummaries() {
        const feedEl = document.getElementById('feedFilterSummary');
        if (feedEl) {
          const fLbl = feedSource === 'weak' ? '🔴 重灾+遗忘' : (feedSource === 'mastered' ? '🟢 已掌握词' : '📌 我的生词本');
          feedEl.textContent = '句库：' + fLbl + (feedHideZh ? ' · 🙈 隐中文' : '');
        }
        const listenEl = document.getElementById('listenFilterSummary');
        if (listenEl) {
          const ls = getListenStats();
          const catLbl = listenCat === 'all' ? '全部 4 类' : listenCat;
          const mLbl = listenMode === 'flash' ? '⚡ 闪听自检' : '⌨️ 盲听挖空';
          listenEl.textContent = '🎧 ' + catLbl + ' · ' + mLbl + ' · ' + listenSpeed + 'x · 已攻克 ' + ls.masteredIds.length + '/' + LISTENING_DRILLS.length;
        }
        const paraEl = document.getElementById('paraFilterSummary');
        if (paraEl) {
          const ps = getParaStats();
          const pCatLbl = paraCat === 'all' ? '全部 3 组' : paraCat;
          const pModeLbl = paraMode === 'type' ? '⌨️ 默写替换词' : '🎯 四选一';
          paraEl.textContent = '🔀 ' + pCatLbl + ' · ' + pModeLbl + ' · 已攻克 ' + ps.masteredIds.length + '/' + PARAPHRASE_BANK.length;
        }
        const gEl = document.getElementById('grammarFilterSummary');
        if (gEl) {
          const activeG = document.querySelector('#grammarFilterRow [data-gfilter].active');
          gEl.textContent = '📐 专题：' + (activeG ? activeG.textContent.trim() : '全部专题');
        }
        const pwEl = document.getElementById('pwFilterSummary');
        if (pwEl && currentPwTask) {
          pwEl.textContent = '📝 话题：' + currentPwTask.tag;
        }
        const spEl = document.getElementById('speakingFilterSummary');
        if (spEl && currentSpeakingCard) {
          spEl.textContent = '🎙️ 串题卡：' + currentSpeakingCard.cat + ' · ' + currentSpeakingCard.title;
        }
      }

      bindFilterToggle('btnToggleFeedFilter', 'feedFilterPanel', '筛选 ▾', '收起 ▴');
      bindFilterToggle('btnToggleListenFilter', 'listenFilterPanel', '设置 ▾', '收起 ▴');
      bindFilterToggle('btnToggleParaFilter', 'paraFilterPanel', '设置 ▾', '收起 ▴');
      bindFilterToggle('btnToggleGrammarFilter', 'grammarFilterPanel', '换专题 ▾', '收起 ▴');
      bindFilterToggle('btnTogglePwFilter', 'pwFilterPanel', '换话题 ▾', '收起 ▴');
      bindFilterToggle('btnToggleSpeakingFilter', 'speakingFilterPanel', '换题卡 ▾', '收起 ▴');

      // Hydrate persisted control states & boot
      loadPassageBtRecord((getCurrentPassage() || {}).id);
      applyHydratedUi();
      syncDateRoundWithFilter(false);
      vocabSubMode = (getDailyPlanStats().dueCount > 0 || (getDueSession().queue || []).length > 0) ? 'due' : 'group';
      setVocabSubMode(vocabSubMode);
      renderReadingNav();
      renderGrammarTask(false);
      renderParagraphTask(false);
      renderSpeakingCard();
      refreshAllFilterSummaries();
      initDesktopRightRail();
      if (!readingTopicList && typeof fetch === 'function') {
        fetch('./data/reading-topic-vocab.json')
          .then(r => (r && r.ok ? r.json() : null))
          .then(data => {
            if (!Array.isArray(data) || !data.length) return;
            readingTopicList = data;
            if (seedReadingTopicVocab(appState, readingTopicList)) {
              saveState();
            }
            refreshReadingVocabUi();
          })
          .catch(() => {});
      }
      pullCloudProgress(hashSyncedFromUrl ? { silent: false, force: true } : { silent: true });
    })();
`;

const clientScript = CLIENT_SCRIPT
  .replace('__VOCAB_DATA__', () => safeJsonEmbed(VOCAB_DATA))
  .replace('__GRAMMAR_TASKS__', () => safeJsonEmbed(GRAMMAR_TASKS))
  .replace('__TOPIC_META__', () => safeJsonEmbed(TOPIC_META))
  .replace('__LISTENING_DRILLS__', () => safeJsonEmbed(LISTENING_DRILLS))
  .replace('__PARAPHRASE_BANK__', () => safeJsonEmbed(PARAPHRASE_BANK))
  .replace('__PARAGRAPH_TASKS__', () => safeJsonEmbed(PARAGRAPH_TASKS))
  .replace('__SPEAKING_CARDS__', () => safeJsonEmbed(SPEAKING_CARDS))
  .replace('__PAIR_EXPLANATIONS__', () => safeJsonEmbed(PAIR_EXPLANATIONS))
  .replace('__EXTERNAL_SYNONYM_HINTS__', () => safeJsonEmbed(EXTERNAL_SYNONYM_HINTS))
  .replace('__READING_PASSAGES__', () => safeJsonEmbed(READING_PASSAGES))
  .replace('__READING_TOPIC_VOCAB__', () => safeJsonEmbed(READING_TOPIC_VOCAB));

const html = htmlTemplate
  .replace('__SHARED_SYNC_CLIENT__', () => createSharedSyncMergeScript())
  .replace('__CLIENT_SCRIPT__', () => clientScript);

fs.mkdirSync(path.dirname(DIST_OUT), { recursive: true });
fs.writeFileSync(DIST_OUT, html, 'utf-8');
fs.writeFileSync(ROOT_OUT, html, 'utf-8');

const dateDist = {};
for (const w of VOCAB_DATA) {
  for (const d of w.dates) dateDist[d] = (dateDist[d] || 0) + 1;
}
console.log(`✔ Built 03_雅思综合实战训练台.html`);
console.log(`  Standalone Words: ${counts.total} (☆Starred: ${counts.starred} | 🔴Forgotten: ${counts.forgotten} | 🟡New: ${counts.new} | 🟢Mastered: ${counts.mastered})`);
console.log(`  Dates Cataloged:`, Object.entries(dateDist).sort((a, b) => a[0] === '筑基档案' ? 1 : (b[0] === '筑基档案' ? -1 : b[0].localeCompare(a[0]))).map(([d, n]) => `${d}(${n})`).join(', '));
console.log(`  Grammar Tasks: ${GRAMMAR_TASKS.length} across ${TOPIC_META.length} topics`);
console.log(`  Listening Drills: ${LISTENING_DRILLS.length} (C21-T1-S1 etc.)`);
console.log(`  Outputs:\n   - ${ROOT_OUT}\n   - ${DIST_OUT}`);
