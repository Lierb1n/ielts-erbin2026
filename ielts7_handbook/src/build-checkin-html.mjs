import fs from 'node:fs';
import path from 'node:path';
import { createSharedAudioClientScript } from './audio-client.mjs';
import { createSharedSyncMergeScript } from './sync-client.mjs';
import { buildUnifiedVocabEntries } from './vocab-dataset.mjs';
import { COURSE_SCHEDULE, SUBJECT_META, WANGLU_CHAPTERS } from '../data/course-schedule.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE_ROOT = path.resolve(ROOT, '..');
const DATA_JSON = path.join(ROOT, 'data', 'checkin-materials.json');
const HOMEWORK_JSON = path.join(ROOT, 'data', 'homework-assignments.json');
const HOMEWORK_DICT_JSON = path.join(ROOT, 'data', 'homework-word-dict.json');
const DIST_OUT = path.join(ROOT, 'dist', '04_雅思每日打卡与课表.html');
const ROOT_OUT = path.join(WORKSPACE_ROOT, '04_雅思每日打卡与课表.html');

if (!fs.existsSync(DATA_JSON)) {
  console.error(`Missing ${DATA_JSON}. Run extract-checkin-data.py first.`);
  process.exit(1);
}

const MATERIALS = JSON.parse(fs.readFileSync(DATA_JSON, 'utf8'));
const HOMEWORK_DATA = fs.existsSync(HOMEWORK_JSON)
  ? JSON.parse(fs.readFileSync(HOMEWORK_JSON, 'utf8'))
  : { version: 1, defaultActiveId: '', assignments: [] };
const HOMEWORK_WORD_DICT = fs.existsSync(HOMEWORK_DICT_JSON)
  ? JSON.parse(fs.readFileSync(HOMEWORK_DICT_JSON, 'utf8'))
  : {};
const VOCAB_ENTRIES = await buildUnifiedVocabEntries();
const VOCAB_WORD_IDS = VOCAB_ENTRIES.map(e => e.id);

function safeJsonEmbed(obj) {
  return JSON.stringify(obj).replace(/<\//g, '<\\/');
}

const htmlTemplate = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>雅思 7 分直播畅学班 · 每日打卡与课表</title>
  <style>
    :root {
      --bg: #f5f5f7;
      --paper: #ffffff;
      --surface: #f5f5f7;
      --ink: #1d1d1f;
      --ink-2: #424245;
      --muted: #6e6e73;
      --border: #d2d2d7;
      --cobalt: #0071e3;
      --cobalt-soft: #eef6ff;
      --cobalt-bd: #b6d7ff;
      --emerald: #15803d;
      --emerald-soft: #ecfdf3;
      --emerald-bd: #86efac;
      --crimson: #dc2626;
      --crimson-soft: #fef2f2;
      --crimson-bd: #fca5a5;
      --amber: #b45309;
      --amber-soft: #fffbeb;
      --amber-bd: #fcd34d;
      --violet: #6d28d9;
      --violet-soft: #f5f3ff;
      --violet-bd: #c4b5fd;
      --radius: 16px;
      --shadow: 0 2px 10px rgba(0, 0, 0, 0.045);
      --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Microsoft YaHei", sans-serif;
      --font-serif: Georgia, "Times New Roman", serif;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    button, a, select, input, textarea { touch-action: manipulation; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-sans);
      line-height: 1.55;
      padding: 14px 14px 44px;
      -webkit-font-smoothing: antialiased;
    }
    .app-shell {
      max-width: 980px;
      margin: 0 auto;
    }
    .hidden { display: none !important; }

    /* Header */
    .top-bar {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 12px 16px;
      box-shadow: var(--shadow);
      margin-bottom: 12px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .brand-title {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.01em;
      color: var(--ink);
    }
    .brand-sub {
      font-size: 12px;
      color: var(--muted);
      margin-top: 2px;
    }
    .top-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .cloud-pill {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 999px;
      padding: 5px 11px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .cloud-pill.synced { background: var(--emerald-soft); border-color: var(--emerald-bd); color: var(--emerald); }
    .cloud-pill.offline { background: var(--amber-soft); border-color: var(--amber-bd); color: var(--amber); }

    /* Top View Switcher */
    .view-tabs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }
    .view-tab {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--paper);
      color: var(--ink-2);
      border-radius: 12px;
      padding: 10px 8px;
      font-size: 13.5px;
      font-weight: 800;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .view-tab.active {
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(0, 113, 227, 0.22);
    }

    /* Date Navigator & Banner */
    .card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 15px 16px;
      box-shadow: var(--shadow);
      margin-bottom: 12px;
    }
    .date-nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }
    .date-center {
      text-align: center;
      flex: 1 1 auto;
    }
    .date-main {
      font-size: 16px;
      font-weight: 800;
      color: var(--ink);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .date-meta {
      font-size: 12px;
      color: var(--muted);
      margin-top: 2px;
    }
    .class-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 11px 13px;
      border-radius: 12px;
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
    }
    .class-banner.subj-speaking { background: var(--crimson-soft); border-color: var(--crimson-bd); }
    .class-banner.subj-reading { background: var(--emerald-soft); border-color: var(--emerald-bd); }
    .class-banner.subj-writing { background: var(--amber-soft); border-color: var(--amber-bd); }
    .class-banner.subj-review { background: var(--violet-soft); border-color: var(--violet-bd); }
    .class-banner.subj-holiday { background: var(--surface); border-color: var(--border); }
    .class-banner-title {
      font-size: 14.5px;
      font-weight: 800;
      color: var(--ink);
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 800;
      border: 1px solid var(--border);
      background: #ffffff;
      color: var(--ink-2);
    }
    .pill-cobalt { background: var(--cobalt-soft); border-color: var(--cobalt-bd); color: var(--cobalt); }
    .pill-emerald { background: var(--emerald-soft); border-color: var(--emerald-bd); color: var(--emerald); }
    .pill-crimson { background: var(--crimson-soft); border-color: var(--crimson-bd); color: var(--crimson); }
    .pill-amber { background: var(--amber-soft); border-color: var(--amber-bd); color: var(--amber); }
    .pill-violet { background: var(--violet-soft); border-color: var(--violet-bd); color: var(--violet); }

    /* Buttons */
    .btn {
      appearance: none;
      border: 1px solid var(--border);
      background: #ffffff;
      color: var(--ink);
      border-radius: 10px;
      padding: 7px 12px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      text-decoration: none;
      transition: all 0.14s ease;
    }
    .btn:hover { border-color: var(--cobalt-bd); color: var(--cobalt); }
    .btn-sm { padding: 5px 10px; font-size: 12px; border-radius: 8px; }
    .btn-primary { background: var(--cobalt); border-color: var(--cobalt); color: #ffffff; }
    .btn-primary:hover { background: #0062c4; color: #ffffff; }
    .btn-emerald { background: var(--emerald); border-color: var(--emerald); color: #ffffff; }
    .btn-emerald:hover { opacity: 0.92; color: #ffffff; }
    .btn-violet { background: var(--violet-soft); border-color: var(--violet-bd); color: var(--violet); }
    .chip {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 999px;
      padding: 5px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .chip.active {
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
    }

    /* Checklist */
    .sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .sec-title {
      margin: 0;
      font-size: 15.5px;
      font-weight: 800;
      color: var(--ink);
    }
    .check-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .check-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: #fafafa;
      transition: all 0.14s ease;
    }
    .check-item.is-done {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
    }
    .check-box {
      width: 22px;
      height: 22px;
      border-radius: 7px;
      border: 2px solid var(--border);
      background: #ffffff;
      color: #ffffff;
      font-size: 13px;
      font-weight: 900;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
      cursor: pointer;
    }
    .check-item.is-done .check-box {
      background: var(--emerald);
      border-color: var(--emerald);
    }
    .check-body { flex: 1 1 auto; min-width: 0; }
    .check-title {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--ink);
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .check-desc {
      font-size: 12px;
      color: var(--muted);
      margin-top: 3px;
    }
    .prog-track {
      height: 7px;
      border-radius: 999px;
      background: #e5e7eb;
      overflow: hidden;
      margin-top: 6px;
    }
    .prog-fill {
      height: 100%;
      background: linear-gradient(90deg, #0a84ff, #15803d);
      border-radius: 999px;
      transition: width 0.25s ease;
    }

    /* Subject picker on review/holiday days */
    .subj-picker {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }

    /* Workbench items */
    .sub-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }
    .toolbar-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 9px 11px;
      border-radius: 11px;
      background: var(--surface);
      border: 1px solid var(--border);
      margin-bottom: 10px;
      font-size: 12.5px;
    }
    .item-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .btn.loading { opacity: 0.72; }
    .btn.speaking { background: var(--cobalt-soft); border-color: var(--cobalt-bd); color: var(--cobalt); }
    .study-item {
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 11px 13px;
      background: #ffffff;
      content-visibility: auto;
      contain-intrinsic-size: auto 92px;
    }
    .study-item-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .study-en {
      font-family: var(--font-serif);
      font-size: 15.5px;
      font-weight: 700;
      color: var(--ink);
      line-height: 1.5;
    }
    .study-zh {
      font-size: 13px;
      color: var(--ink-2);
      margin-top: 4px;
      line-height: 1.5;
    }
    .is-masked .study-en,
    .is-masked .maskable {
      filter: blur(5px);
      user-select: none;
      cursor: pointer;
    }
    .study-item.revealed .study-en,
    .study-item.revealed .maskable {
      filter: none;
    }
    .input-sm {
      width: 100%;
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 7px 10px;
      font-size: 14px;
      font-family: inherit;
      color: var(--ink);
      background: #ffffff;
      outline: none;
    }
    .input-sm:focus { border-color: var(--cobalt); }

    /* Writing 3-col paraphrase */
    .para-row {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-top: 6px;
    }
    .para-col {
      padding: 6px 8px;
      border-radius: 8px;
      background: var(--surface);
      font-size: 12.5px;
    }
    .para-col.adv { background: var(--emerald-soft); border: 1px solid var(--emerald-bd); }
    .para-lbl { font-size: 10.5px; font-weight: 800; color: var(--muted); display: block; margin-bottom: 2px; }

    /* Minimalist Wanglu Focus UI */
    .wl-stage-bar {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      margin-bottom: 10px;
    }
    .wl-stage-btn {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 11px;
      padding: 8px 6px;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .wl-stage-btn.active {
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
      box-shadow: 0 3px 10px rgba(0, 113, 227, 0.2);
    }
    .wl-focus-card {
      border: 1px solid var(--cobalt-bd);
      background: #fbfdff;
      border-radius: 14px;
      padding: 12px;
      margin-bottom: 12px;
    }
    .wl-focus-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 9px 10px;
      border-radius: 10px;
      background: #ffffff;
      border: 1px solid var(--border);
      margin-top: 7px;
      flex-wrap: wrap;
    }
    .wl-focus-row.is-pass {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
    }
    .wl-focus-actions {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
    }
    .wl-inline-edit {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 6px;
      padding-top: 7px;
      margin-top: 5px;
      border-top: 1px dashed var(--border);
    }
    .wl-tile-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      padding: 8px 12px 10px;
    }
    .wl-tile {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 8px;
      min-width: 44px;
      height: 30px;
      padding: 0 7px;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .wl-tile.is-pass { background: var(--emerald-soft); border-color: var(--emerald-bd); color: var(--emerald); }
    .wl-tile.is-try { background: var(--amber-soft); border-color: var(--amber-bd); color: var(--amber); }
    .wl-tile.is-sel { outline: 2px solid var(--cobalt); }
    .wl-chapter {
      border: 1px solid var(--border);
      border-radius: 11px;
      margin-bottom: 8px;
      overflow: hidden;
      background: #ffffff;
    }
    .wl-chapter > summary {
      padding: 8px 12px;
      font-weight: 800;
      font-size: 13px;
      cursor: pointer;
      background: var(--surface);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      list-style: none;
    }
    .wl-mistake-tag {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 9px;
      border-radius: 999px;
      border: 1px solid var(--crimson-bd);
      background: var(--crimson-soft);
      color: var(--crimson);
      font-size: 12px;
      font-weight: 700;
    }
    .wl-mistake-tag.ok {
      border-color: var(--emerald-bd);
      background: var(--emerald-soft);
      color: var(--emerald);
    }

    /* Schedule Grid */
    .week-card {
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
      background: var(--paper);
      margin-bottom: 10px;
    }
    .week-title {
      font-size: 13.5px;
      font-weight: 800;
      margin: 0 0 8px;
      color: var(--ink);
      display: flex;
      justify-content: space-between;
    }
    .week-grid {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 6px;
    }
    .day-cell {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 7px 6px;
      background: #ffffff;
      cursor: pointer;
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-height: 76px;
      transition: all 0.14s ease;
    }
    .day-cell:hover { border-color: var(--cobalt); transform: translateY(-1px); }
    .day-cell.is-today { border: 2px solid var(--cobalt); background: var(--cobalt-soft); }
    .day-cell.is-checked { border-color: var(--emerald-bd); background: var(--emerald-soft); }
    .day-cell-date { font-size: 11px; font-weight: 800; color: var(--muted); display: flex; justify-content: space-between; }
    .day-cell-title { font-size: 11px; font-weight: 700; color: var(--ink); line-height: 1.3; }

    .essay-box {
      font-family: var(--font-serif);
      font-size: 14.5px;
      line-height: 1.75;
      color: var(--ink);
      white-space: pre-wrap;
      background: #fafafa;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 13px 14px;
      margin-top: 8px;
    }

    .toast {
      position: fixed;
      left: 50%;
      bottom: calc(82px + env(safe-area-inset-bottom));
      transform: translateX(-50%);
      background: rgba(255, 255, 255, 0.96);
      border: 1px solid var(--cobalt-bd);
      color: var(--ink);
      padding: 8px 15px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 700;
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.12);
      z-index: 2000;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      white-space: nowrap;
      pointer-events: auto;
    }
    .toast-undo-btn {
      appearance: none;
      border: 1px solid var(--cobalt-bd);
      background: var(--cobalt-soft);
      color: var(--cobalt);
      border-radius: 999px;
      padding: 2px 9px;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
    }

    /* Homework Workbench */
    .hw-lock-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--amber-bd);
      background: var(--amber-soft);
      margin-top: 10px;
    }
    .hw-lock-bar.unlocked {
      border-color: var(--emerald-bd);
      background: var(--emerald-soft);
    }
    .hw-select {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--paper);
      color: var(--ink);
      border-radius: 10px;
      padding: 6px 10px;
      font-size: 12.5px;
      font-weight: 700;
      max-width: 100%;
    }
    .hw-select:disabled {
      opacity: 0.65;
      cursor: not-allowed;
      background: var(--surface);
    }
    .hw-prog-track {
      height: 7px;
      background: var(--surface);
      border-radius: 999px;
      overflow: hidden;
      border: 1px solid var(--border);
      margin-top: 8px;
    }
    .hw-prog-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--cobalt), #10b981);
      border-radius: 999px;
      transition: width 0.2s ease;
    }
    .hw-para-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
      margin-top: 10px;
    }
    .hw-para-chip {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--paper);
      color: var(--ink-2);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .hw-para-chip.active {
      background: var(--cobalt-soft);
      border-color: var(--cobalt);
      color: var(--cobalt);
    }
    .hw-para-chip.done {
      border-color: var(--emerald-bd);
      background: var(--emerald-soft);
      color: var(--emerald);
    }
    .hw-para-chip.active.done {
      box-shadow: 0 0 0 2px rgba(0, 113, 227, 0.22);
    }
    .hw-para-card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px 16px;
      box-shadow: var(--shadow);
      margin-bottom: 12px;
    }
    .hw-para-card.is-done {
      border-color: var(--emerald-bd);
    }
    .hw-para-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.75fr) minmax(240px, 1fr);
      gap: 14px;
      align-items: start;
      margin-top: 10px;
    }
    .hw-sent-card {
      border: 1px solid var(--border);
      background: #fcfcfd;
      border-radius: 12px;
      padding: 11px 13px;
      margin-bottom: 9px;
    }
    .hw-sent-card.is-done {
      border-color: var(--emerald-bd);
      background: #f7fdf9;
    }
    .hw-sent-en {
      font-family: var(--font-serif);
      font-size: 16px;
      line-height: 1.7;
      color: var(--ink);
      margin-top: 6px;
    }
    .hw-word {
      cursor: pointer;
      border-bottom: 1px dotted transparent;
      border-radius: 3px;
      padding: 0 1px;
      transition: background 0.12s, border-color 0.12s;
    }
    .hw-word:hover {
      background: var(--cobalt-soft);
      border-bottom-color: var(--cobalt);
    }
    .s-main {
      background: #e0f2fe;
      color: #0c4a6e;
      border-radius: 4px;
      padding: 0 3px;
      font-weight: 700;
    }
    .s-mod {
      background: #f3e8ff;
      color: #581c87;
      border-radius: 4px;
      padding: 0 3px;
    }
    .hw-syntax-plain {
      margin-top: 7px;
      font-size: 12.5px;
      color: var(--cobalt);
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      border-radius: 8px;
      padding: 6px 9px;
    }
    .hw-grammar-note {
      margin-top: 6px;
      font-size: 12.5px;
      color: var(--violet);
      background: var(--violet-soft);
      border: 1px solid var(--violet-bd);
      border-radius: 8px;
      padding: 6px 9px;
    }
    .hw-oral-tip {
      margin-top: 6px;
      font-size: 12.5px;
      color: var(--amber);
      background: var(--amber-soft);
      border: 1px solid var(--amber-bd);
      border-radius: 8px;
      padding: 6px 9px;
    }
    .hw-zh-box {
      margin-top: 7px;
      font-size: 13.5px;
      color: var(--ink);
      background: var(--emerald-soft);
      border: 1px solid var(--emerald-bd);
      border-radius: 8px;
      padding: 7px 10px;
    }
    .hw-zh-toggle {
      margin-top: 7px;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--cobalt);
      background: var(--cobalt-soft);
      border: 1px dashed var(--cobalt-bd);
      border-radius: 8px;
      padding: 6px 10px;
      cursor: pointer;
      display: inline-block;
    }
    .hw-side-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 11px 12px;
      position: sticky;
      top: 12px;
    }
    .hw-cap-item {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 6px;
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 8px;
      font-size: 12.5px;
      margin-bottom: 5px;
    }
    .hw-textarea {
      width: 100%;
      min-height: 74px;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 7px 9px;
      font-family: var(--font-sans);
      font-size: 12.5px;
      color: var(--ink);
      background: var(--paper);
      resize: vertical;
    }
    .hw-sent-trans {
      min-height: 56px;
      font-size: 13px;
      line-height: 1.55;
    }
    .hw-word.is-active {
      background: #dbeafe;
      border-bottom-color: var(--cobalt);
      color: #1e40af;
      font-weight: 700;
    }
    .rd-peek-card {
      background: var(--paper);
      border: 1.5px solid var(--cobalt-bd);
      border-left: 4px solid var(--cobalt);
      border-radius: 12px;
      padding: 12px 14px;
      margin: 9px 0 10px;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.08);
    }
    .rd-act-btn {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 999px;
      padding: 3px 9px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .qs-btn {
      appearance: none;
      border: 1px solid var(--emerald-bd);
      background: var(--emerald-soft);
      color: var(--emerald);
      border-radius: 999px;
      padding: 3px 10px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .qs-btn.active-nb {
      background: var(--emerald);
      border-color: var(--emerald);
      color: #ffffff;
    }

    @media (max-width: 860px) {
      .hw-para-grid { grid-template-columns: 1fr; }
      .hw-side-box { position: static; }
    }

    @media (max-width: 720px) {
      body { padding: 10px 10px 32px; }
      .card { padding: 12px; }
      .week-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .para-row { grid-template-columns: 1fr; }
      .wl-test-row { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="app-shell">
    <header class="top-bar">
      <div>
        <h1 class="brand-title">📅 雅思 7 分冲刺 · 每日打卡与课表</h1>
        <div class="brand-sub">羊驼 7 分直播畅学班 (12/7–3/7) · 配套资料已直连，零翻 PDF 打卡</div>
      </div>
      <div class="top-actions">
        <button type="button" class="cloud-pill" id="btnCloudStatus">🔒 仅本地保存</button>
        <a class="btn btn-sm btn-primary" href="./trainer.html">🧠 去刷词</a>
      </div>
    </header>

    <div class="view-tabs" role="tablist">
      <button type="button" class="view-tab active" data-view="today">✅ 今日打卡</button>
      <button type="button" class="view-tab" data-view="homework">📝 课后作业</button>
      <button type="button" class="view-tab" data-view="schedule">🗓️ 13周课表</button>
      <button type="button" class="view-tab" data-view="library">📚 全科资料库</button>
    </div>

    <!-- VIEW 1: TODAY CHECK-IN -->
    <section id="viewToday">
      <div class="card">
        <div class="date-nav">
          <button type="button" class="btn btn-sm" id="btnPrevDay">◀ 前一天</button>
          <div class="date-center">
            <div class="date-main" id="dateMainTitle">2026-12-07</div>
            <div class="date-meta" id="dateSubMeta">Week 1 · 周一</div>
          </div>
          <div style="display:flex;gap:5px;">
            <button type="button" class="btn btn-sm hidden" id="btnBackToday">回今天</button>
            <button type="button" class="btn btn-sm" id="btnNextDay">后一天 ▶</button>
          </div>
        </div>
        <div class="class-banner" id="classBanner">
          <div>
            <div style="font-size:11.5px;font-weight:800;color:var(--muted);" id="bannerKicker">今日课程</div>
            <div class="class-banner-title" id="bannerTitle">听说读写概况</div>
          </div>
          <span class="pill pill-cobalt" id="bannerBadge">开班概况</span>
        </div>
        <div id="extraSubjPickerWrap" class="hidden">
          <div style="font-size:12px;font-weight:700;color:var(--muted);margin-top:10px;">
            💡 无课巩固日：除每日 30 词外，请至少选 1 科完成课外积累：
          </div>
          <div class="subj-picker" id="extraSubjPicker">
            <button type="button" class="chip" data-subj="listening">🎧 听力 · 王陆语料库</button>
            <button type="button" class="chip" data-subj="speaking">🎙️ 口语 · 900句+机经</button>
            <button type="button" class="chip" data-subj="reading">📖 阅读 · 同义替换+538</button>
            <button type="button" class="chip" data-subj="writing">✍️ 写作 · 翻译+表达+范文</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="sec-head">
          <h2 class="sec-title">📋 今日打卡清单</h2>
          <span class="pill" id="todayCheckProgress">0 / 0 项</span>
        </div>
        <div class="check-list" id="checklistContainer"></div>
      </div>

      <div class="card" id="workbenchCard">
        <div class="sec-head">
          <h2 class="sec-title" id="workbenchTitle">🎯 今日定量学习台</h2>
          <span class="pill pill-cobalt" id="workbenchBadge">自动按课表推送</span>
        </div>
        <div id="workbenchBody"></div>
      </div>
    </section>

    <!-- VIEW 2: 13-WEEK SCHEDULE -->
    <section id="viewSchedule" class="hidden">
      <div class="card">
        <div class="sec-head">
          <h2 class="sec-title">🗓️ 7分直播畅学班 13 周总课表</h2>
          <span class="pill pill-emerald" id="schedDoneCount">已打卡 0 天</span>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:10px;">点击任意日期卡片即可直达该日打卡与对应学习资料。</div>
        <div id="scheduleWeeksWrap"></div>
      </div>
    </section>

    <!-- VIEW 3: FULL RESOURCE LIBRARY -->
    <section id="viewLibrary" class="hidden">
      <div class="card">
        <div class="sec-head">
          <h2 class="sec-title">📚 全科打卡资料库</h2>
        </div>
        <div class="sub-tabs" id="libSubjTabs">
          <button type="button" class="chip active" data-libsubj="speaking">🎙️ 口语 900句 / 连接词</button>
          <button type="button" class="chip" data-libsubj="reading">📖 阅读同义 / 538 / 长难句</button>
          <button type="button" class="chip" data-libsubj="writing">✍️ 写作 5 件套</button>
          <button type="button" class="chip" data-libsubj="listening">🎧 王陆语料库 / 听力同义</button>
        </div>
        <div id="libraryBody"></div>
      </div>
    </section>

    <!-- VIEW 4: HOMEWORK WORKBENCH -->
    <section id="viewHomework" class="hidden">
      <div id="homeworkBody"></div>
    </section>
  </div>

  <div id="toastEl" class="toast hidden"></div>

  <script>__SHARED_AUDIO_CLIENT__</script>
  <script>__SHARED_SYNC_CLIENT__</script>
  <script>
    (function () {
      const STORAGE_KEY = 'ielts_trainer_v1_state';
      const SUPABASE_URL = 'https://snrbyxobrwalngkhhklo.supabase.co';
      const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNucmJ5eG9icndhbG5na2hoa2xvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NjY5ODMsImV4cCI6MjExMTQ0Mjk4M30.t0UtJj5PLU5295TjF-OgLkenLTBuEHrLuCcmpUiQvh0';

      const SCHEDULE = __COURSE_SCHEDULE__;
      const SUBJECT_META = __SUBJECT_META__;
      const WANGLU_CHAPTERS = __WANGLU_CHAPTERS__;
      const MATERIALS_INLINE = /*__MATERIALS_START__*/__MATERIALS__/*__MATERIALS_END__*/;
      let MATERIALS = MATERIALS_INLINE || {
        speaking900: [], speakingConnectors: [], readingSynonyms: [], readingCore538: [],
        readingLong50: [], writingTrans100: [], writingTask2Expr: [], writingTask1Expr: [],
        writingParaphrase: [], simonTask2: [], simonTask1: [], listeningSynonyms: []
      };
      let materialsLoaded = Boolean(MATERIALS_INLINE);
      const HOMEWORK_INLINE = /*__HOMEWORK_START__*/__HOMEWORK__/*__HOMEWORK_END__*/;
      let HOMEWORK_DATA = HOMEWORK_INLINE || { version: 1, defaultActiveId: '', assignments: [] };
      let homeworkLoaded = Boolean(HOMEWORK_INLINE);
      const HOMEWORK_DICT_INLINE = /*__HWDICT_START__*/__HWDICT__/*__HWDICT_END__*/;
      let HOMEWORK_DICT = HOMEWORK_DICT_INLINE || {};
      let hwDictLoaded = Boolean(HOMEWORK_DICT_INLINE);
      const VOCAB_WORD_IDS = __VOCAB_WORD_IDS__;
      const VOCAB_WORD_ID_SET = new Set(VOCAB_WORD_IDS);

      const schedByDate = new Map(SCHEDULE.map(d => [d.date, d]));

      function getTodayKey() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return y + '-' + m + '-' + day;
      }

      function esc(s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      let toastTimer = null;
      let toastUndoFn = null;
      function showToast(msg, onUndo) {
        const el = document.getElementById('toastEl');
        if (!el) return;
        toastUndoFn = typeof onUndo === 'function' ? onUndo : null;
        el.innerHTML = '<span>' + esc(msg) + '</span>' +
          (toastUndoFn ? '<button type="button" class="toast-undo-btn" id="btnToastUndo">↩ 撤销</button>' : '');
        el.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          el.classList.add('hidden');
          toastUndoFn = null;
        }, toastUndoFn ? 5000 : 2200);
      }

      // Unified Studio Neural Audio (via shared audio-client.mjs)
      function speakEn(text, rate = 1.0, btn = null) {
        if (window.IeltsAudio && typeof window.IeltsAudio.play === 'function') {
          window.IeltsAudio.play(text, { rate, btn, accent: 'en-GB', onNotify: showToast });
        }
      }

      function defaultCheckinState() {
        return {
          logs: {},
          cursors: {
            speaking900: 0,
            readingSyn: 0,
            reading538: 0,
            readingLong50: 0,
            writingTrans: 0,
            writingT2: 0,
            writingT1: 0,
            writingPara: 0,
            simonT2: 0,
            simonT1: 0,
            listenSyn: 0
          },
          speakingBatchSize: 25,
          reading538Tier: '1',
          writingTab: 'trans',
          simonKind: 't2',
          wangluStage: '1.0',
          wanglu: {},
          wangluMistakes: [],
          homework: {
            activeHomeworkId: '',
            doneParas: {},
            doneSents: {},
            completedHomeworks: {},
            notes: {},
            sentTrans: {},
            capturedWords: {}
          }
        };
      }

      function normalizeHomeworkObj(rawHw) {
        const hw = (rawHw && typeof rawHw === 'object') ? rawHw : {};
        return {
          activeHomeworkId: String(hw.activeHomeworkId || ''),
          doneParas: (hw.doneParas && typeof hw.doneParas === 'object') ? hw.doneParas : {},
          doneSents: (hw.doneSents && typeof hw.doneSents === 'object') ? hw.doneSents : {},
          completedHomeworks: (hw.completedHomeworks && typeof hw.completedHomeworks === 'object') ? hw.completedHomeworks : {},
          notes: (hw.notes && typeof hw.notes === 'object') ? hw.notes : {},
          sentTrans: (hw.sentTrans && typeof hw.sentTrans === 'object') ? hw.sentTrans : {},
          capturedWords: (hw.capturedWords && typeof hw.capturedWords === 'object') ? hw.capturedWords : {}
        };
      }

      function loadFullState() {
        let st = {};
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) st = JSON.parse(raw) || {};
        } catch (e) {}
        if (!st || typeof st !== 'object') st = {};
        if (!st.statuses || typeof st.statuses !== 'object') st.statuses = {};
        if (!st.dailyCheckin || typeof st.dailyCheckin !== 'object') {
          st.dailyCheckin = defaultCheckinState();
        } else {
          const def = defaultCheckinState();
          st.dailyCheckin = {
            ...def,
            ...st.dailyCheckin,
            cursors: { ...def.cursors, ...(st.dailyCheckin.cursors || {}) },
            logs: st.dailyCheckin.logs && typeof st.dailyCheckin.logs === 'object' ? st.dailyCheckin.logs : {},
            wanglu: st.dailyCheckin.wanglu && typeof st.dailyCheckin.wanglu === 'object' ? st.dailyCheckin.wanglu : {},
            wangluMistakes: Array.isArray(st.dailyCheckin.wangluMistakes) ? st.dailyCheckin.wangluMistakes : [],
            homework: normalizeHomeworkObj(st.dailyCheckin.homework)
          };
        }
        return st;
      }

      let fullState = loadFullState();
      let cloudPushTimer = null;
      let lastCloudSyncAt = 0;
      let pendingCloudPush = false;
      let hasPulledCloudOnce = false;
      let cloudSyncPromise = null;

      function updateCloudPill(mode, text) {
        const el = document.getElementById('btnCloudStatus');
        if (!el) return;
        el.className = 'cloud-pill' + (mode === 'synced' ? ' synced' : (mode === 'offline' ? ' offline' : ''));
        el.textContent = text;
      }

      function normalizeCheckinShape(st) {
        if (!st || typeof st !== 'object') st = {};
        if (!st.statuses || typeof st.statuses !== 'object') st.statuses = {};
        if (!st.statusMeta || typeof st.statusMeta !== 'object') st.statusMeta = {};
        const def = defaultCheckinState();
        const dc = (st.dailyCheckin && typeof st.dailyCheckin === 'object') ? st.dailyCheckin : {};
        st.dailyCheckin = {
          ...def,
          ...dc,
          cursors: { ...def.cursors, ...(dc.cursors || {}) },
          logs: dc.logs && typeof dc.logs === 'object' ? dc.logs : {},
          wanglu: dc.wanglu && typeof dc.wanglu === 'object' ? dc.wanglu : {},
          wangluMistakes: Array.isArray(dc.wangluMistakes) ? dc.wangluMistakes : [],
          homework: normalizeHomeworkObj(dc.homework)
        };
        return st;
      }

      function mergeWithLocalStorage() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return false;
          const disk = JSON.parse(raw);
          if (!disk || typeof disk !== 'object') return false;
          if (Number(disk.updatedAt || 0) <= Number(fullState.updatedAt || 0)) return false;
          const syncApi = window.__IELTS_SYNC__;
          if (syncApi && syncApi.statesDiffer(fullState, disk)) {
            const merged = normalizeCheckinShape(syncApi.mergeStates(fullState, disk));
            const changed = syncApi.statesDiffer(fullState, merged);
            fullState = merged;
            return changed;
          }
        } catch (e) {}
        return false;
      }

      function saveAndSync(opts = {}) {
        const now = Date.now();
        mergeWithLocalStorage();
        fullState.updatedAt = now;
        fullState.checkinUpdatedAt = now;
        if (opts.vocab) fullState.vocabUpdatedAt = now;
        if (opts.readingVocab) fullState.readingVocabUpdatedAt = now;
        pendingCloudPush = true;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(fullState));
        } catch (e) {}
        const syncKey = String(fullState.syncKey || '').trim();
        if (!syncKey) {
          updateCloudPill('local', '🔒 仅本地保存');
          return;
        }
        clearTimeout(cloudPushTimer);
        cloudPushTimer = setTimeout(() => pushCloud(false), 600);
      }

      async function pushCloud(manual, opts = {}) {
        const syncKey = String(fullState.syncKey || '').trim();
        if (!syncKey) {
          updateCloudPill('local', '🔒 仅本地保存');
          if (manual) showToast('请先在「训练台」右上角绑定云同步口令');
          return;
        }
        if (cloudSyncPromise && !manual && !opts.keepalive) {
          pendingCloudPush = true;
          return cloudSyncPromise;
        }
        const run = (async () => {
          const syncApi = window.__IELTS_SYNC__;
          try {
            updateCloudPill('busy', '⏳ 同步中...');
            mergeWithLocalStorage();

            if (syncApi && (!hasPulledCloudOnce || manual || Date.now() - lastCloudSyncAt > 10000)) {
              const pullRes = await syncApi.fetchCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey);
              if (pullRes.ok) {
                hasPulledCloudOnce = true;
                if (pullRes.found && pullRes.remote) {
                  const merged = normalizeCheckinShape(syncApi.mergeStates(fullState, pullRes.remote));
                  if (syncApi.statesDiffer(fullState, merged)) {
                    fullState = merged;
                    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fullState)); } catch (e) {}
                    renderAll();
                  }
                }
              }
            }

            const ts = fullState.updatedAt || Date.now();
            const up = syncApi
              ? await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, fullState, ts, { keepalive: Boolean(opts.keepalive) })
              : { ok: false, error: 'Sync client unavailable' };
            if (!up.ok) throw new Error(up.error || ('HTTP ' + up.status));

            pendingCloudPush = false;
            hasPulledCloudOnce = true;
            lastCloudSyncAt = Date.now();
            updateCloudPill('synced', '☁️ 云端已同步');
            if (manual) showToast('☁️ 打卡与全部进度已实时同步');
          } catch (e) {
            pendingCloudPush = true;
            updateCloudPill('offline', '⚠️ 待重传（离线保留）');
            if (manual) showToast('⚠️ 网络暂不可用，已安全保存本地并将在联网后自动重传');
          }
        })();
        cloudSyncPromise = run;
        try { return await run; } finally { if (cloudSyncPromise === run) cloudSyncPromise = null; }
      }

      async function pullCloud(opts = {}) {
        const manual = Boolean(opts && opts.manual);
        const syncKey = String(fullState.syncKey || '').trim();
        if (!syncKey) {
          updateCloudPill('local', '🔒 仅本地保存');
          if (manual) showToast('请先在「训练台」右上角绑定云同步口令');
          return;
        }
        if (cloudSyncPromise && !manual) return cloudSyncPromise;
        const run = (async () => {
          const syncApi = window.__IELTS_SYNC__;
          try {
            updateCloudPill('busy', '⏳ 同步中...');
            mergeWithLocalStorage();
            const res = await syncApi.fetchCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey);
            if (!res.ok) throw new Error(res.error || ('HTTP ' + res.status));
            hasPulledCloudOnce = true;

            if (res.found && res.remote) {
              const merged = normalizeCheckinShape(syncApi.mergeStates(fullState, res.remote));
              const localChanged = syncApi.statesDiffer(fullState, merged);
              const remoteNeedsPush = pendingCloudPush || syncApi.statesDiffer(res.remote, merged);

              if (localChanged) {
                fullState = merged;
                try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fullState)); } catch (e) {}
                fullState = loadFullState();
                renderAll();
              }

              if (remoteNeedsPush) {
                const up = await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, fullState, fullState.updatedAt || Date.now(), { keepalive: false });
                if (!up.ok) {
                  pendingCloudPush = true;
                  throw new Error(up.error || ('HTTP ' + up.status));
                }
                pendingCloudPush = false;
              }
            } else if (pendingCloudPush || Number(fullState.updatedAt || 0) > 0) {
              const up = await syncApi.upsertCloudRow(SUPABASE_URL, SUPABASE_ANON_KEY, syncKey, fullState, fullState.updatedAt || Date.now(), { keepalive: false });
              if (!up.ok) {
                pendingCloudPush = true;
                throw new Error(up.error || ('HTTP ' + up.status));
              }
              pendingCloudPush = false;
            }

            lastCloudSyncAt = Date.now();
            updateCloudPill('synced', '☁️ 云端已同步');
            if (manual) showToast('☁️ 打卡与全部进度已实时同步');
          } catch (e) {
            updateCloudPill('offline', pendingCloudPush ? '⚠️ 待重传（离线保留）' : '⚠️ 离线本地');
            if (manual) showToast('⚠️ 同步失败，已安全保留在本地');
          }
        })();
        cloudSyncPromise = run;
        try { return await run; } finally { if (cloudSyncPromise === run) cloudSyncPromise = null; }
      }

      function getDayInfo(dateStr) {
        if (schedByDate.has(dateStr)) return schedByDate.get(dateStr);
        const dt = new Date(dateStr + 'T12:00:00');
        const names = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        return {
          date: dateStr,
          week: 0,
          weekday: names[dt.getDay()] || '',
          subject: 'review',
          title: '课外巩固复习日'
        };
      }

      function shiftDate(dateStr, delta) {
        const dt = new Date(dateStr + 'T12:00:00');
        dt.setDate(dt.getDate() + delta);
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const d = String(dt.getDate()).padStart(2, '0');
        return y + '-' + m + '-' + d;
      }

      function getLog(dateStr) {
        const logs = fullState.dailyCheckin.logs;
        if (!logs[dateStr]) {
          logs[dateStr] = {
            vocabDone: false,
            classDone: false,
            hwDone: false,
            extraDone: false,
            chosenSubject: '',
            speakingTopic: '',
            wangluTodayTests: 0
          };
        }
        return logs[dateStr];
      }

      function getActiveSubjectForDate(dateStr) {
        const info = getDayInfo(dateStr);
        if (['listening', 'speaking', 'reading', 'writing'].includes(info.subject)) return info.subject;
        const log = getLog(dateStr);
        if (info.subject === 'mock' && Array.isArray(info.mockSubjects)) {
          return log.chosenSubject && info.mockSubjects.includes(log.chosenSubject) ? log.chosenSubject : info.mockSubjects[0];
        }
        return ['listening', 'speaking', 'reading', 'writing'].includes(log.chosenSubject) ? log.chosenSubject : 'speaking';
      }

      let activeDate = getTodayKey();
      const _urlViewParam = typeof URLSearchParams !== 'undefined' ? new URLSearchParams(location.search).get('view') : '';
      let activeView = ['today', 'homework', 'schedule', 'library'].includes(_urlViewParam) ? _urlViewParam : 'today';
      let hwPassageIdx = 0;
      let hwMode = 'bare'; // 'bare' | 'syntax' | 'full'
      let hwFilterMode = 'all'; // 'all' | 'todo' | 'custom'
      let hwSelectedParas = new Set();
      let hwRevealedZh = new Set();
      let hwPlayingParaKey = '';
      let hwSeqRunId = 0;
      let hwActivePeek = null;
      let hwPeekReqSeq = 0;
      let hwInputTimer = null;
      let activeLibSubj = 'speaking';
      let maskSpeaking = false;
      let maskReading = false;
      let mistakeQuizIdx = 0;
      let mistakeQuizSpeed = 1.0;
      let wlExtraCount = 0;
      let wlEditingTestId = '';
      let wlSelectedTileByCh = {};
      let wlQuizExpanded = false;
      let wlShowAll = false;
      let wlConfirmPassId = '';
      let wlConfirmTimer = null;
      let wlRecentPassed = [];
      let wlMapOpen = false;
      let wlOpenChapters = new Set();
      let wlGuideOpen = false;
      let wlSynOpen = false;

      function renderKeepScroll(fn) {
        const y = window.scrollY;
        if (typeof fn === 'function') fn();
        else renderAll();
        window.scrollTo(0, y);
        requestAnimationFrame(() => window.scrollTo(0, y));
      }

      function stopAudioPlayback() {
        hwSeqRunId++;
        hwPlayingParaKey = '';
        if (window.IeltsAudio && typeof window.IeltsAudio.stop === 'function') {
          window.IeltsAudio.stop();
        }
      }

      function getVocabStats() {
        const todayKey = getTodayKey();
        const todayDone = fullState.todayDate === todayKey ? Number(fullState.todayDone || 0) : 0;
        let mastered = 0;
        const st = fullState.statuses || {};
        for (const id of VOCAB_WORD_IDS) {
          if (st[id] === 'mastered') mastered++;
        }
        return { todayDone, mastered, total: VOCAB_WORD_IDS.length };
      }

      function renderTodayHeader() {
        const today = getTodayKey();
        const info = getDayInfo(activeDate);
        const meta = SUBJECT_META[info.subject] || SUBJECT_META.review;
        document.getElementById('dateMainTitle').innerHTML =
          esc(activeDate) + (activeDate === today ? ' <span class="pill pill-cobalt">今天</span>' : '');
        document.getElementById('dateSubMeta').textContent =
          (info.week ? ('Week ' + info.week + ' · ') : '') + info.weekday;
        document.getElementById('btnBackToday').classList.toggle('hidden', activeDate === today);

        const banner = document.getElementById('classBanner');
        banner.className = 'class-banner subj-' + info.subject;
        document.getElementById('bannerKicker').textContent =
          info.subject === 'review' ? '今日无直播课（巩固复习日）' : (info.subject === 'holiday' ? '假期安排' : '今日直播课表');
        document.getElementById('bannerTitle').textContent = meta.icon + ' ' + info.title;
        const badge = document.getElementById('bannerBadge');
        badge.className = 'pill pill-' + (meta.color === 'slate' ? 'cobalt' : meta.color);
        badge.textContent = meta.badge;

        const needsPicker = !['listening', 'speaking', 'reading', 'writing'].includes(info.subject);
        const pickerWrap = document.getElementById('extraSubjPickerWrap');
        pickerWrap.classList.toggle('hidden', !needsPicker);
        if (needsPicker) {
          const chosen = getActiveSubjectForDate(activeDate);
          pickerWrap.querySelectorAll('[data-subj]').forEach(btn => {
            const s = btn.getAttribute('data-subj');
            const allowed = info.subject === 'mock' && info.mockSubjects ? info.mockSubjects.includes(s) : true;
            btn.classList.toggle('hidden', !allowed);
            btn.classList.toggle('active', s === chosen);
          });
        }
      }

      function renderChecklist() {
        const info = getDayInfo(activeDate);
        const log = getLog(activeDate);
        const subj = getActiveSubjectForDate(activeDate);
        const vStats = getVocabStats();
        const isToday = activeDate === getTodayKey();
        const autoVocabOk = isToday && vStats.todayDone >= 30;
        const vocabChecked = Boolean(log.vocabDone || autoVocabOk);
        const pctPool = vStats.total ? Math.round((vStats.mastered / vStats.total) * 100) : 0;
        const remainPool = Math.max(0, vStats.total - vStats.mastered);

        const hasClass = ['listening', 'speaking', 'reading', 'writing', 'overview', 'mock'].includes(info.subject);
        const extraLabelMap = {
          listening: '王陆语料库（5-10 个 Test，达 90% 提速）',
          speaking: '雅思口语必备 900 句（20-30 句）+ 羊驼 APP 机经 1 话题',
          reading: '阅读同义替换 20 个 + 阅读考点词真经一类 20 个',
          writing: '100句翻译 5句 + 大作文10 + 小作文10 + 范文精读1篇 + 词汇替换10个'
        };

        const rows = [
          {
            key: 'vocabDone',
            done: vocabChecked,
            title: '1. 背单词：每日至少 30 个雅思单词' + (isToday ? '（今日已刷 ' + vStats.todayDone + ' / 30）' : ''),
            desc: '已有词库进度：已掌握 ' + vStats.mastered + ' / ' + vStats.total + ' 词（剩余 ' + remainPool + ' 词刷完后可从扇贝导入下一批）',
            progress: pctPool
          }
        ];
        if (hasClass) {
          rows.push({
            key: 'classDone',
            done: Boolean(log.classDone),
            title: '2. 完成今日直播课：' + info.title,
            desc: '跟完直播并整理核心笔记'
          });
          rows.push({
            key: 'hwDone',
            done: Boolean(log.hwDone),
            title: '3. 完成课后作业',
            desc: '巩固当日直播课方法论与配套练习'
          });
        }
        rows.push({
          key: 'extraDone',
          done: Boolean(log.extraDone),
          title: (hasClass ? '4. ' : '2. ') + '课外积累打卡：' + (extraLabelMap[subj] || ''),
          desc: '可在下方「今日定量学习台」直接完成并自动推进下一组'
        });

        const doneCnt = rows.filter(r => r.done).length;
        document.getElementById('todayCheckProgress').textContent = doneCnt + ' / ' + rows.length + ' 项';

        document.getElementById('checklistContainer').innerHTML = rows.map(r => (
          '<div class="check-item' + (r.done ? ' is-done' : '') + '">' +
            '<button type="button" class="check-box" data-toggle-log="' + r.key + '" aria-label="切换完成状态">' + (r.done ? '✓' : '') + '</button>' +
            '<div class="check-body">' +
              '<div class="check-title">' + esc(r.title) + '</div>' +
              '<div class="check-desc">' + esc(r.desc) + '</div>' +
              (typeof r.progress === 'number'
                ? '<div class="prog-track"><div class="prog-fill" style="width:' + r.progress + '%"></div></div>'
                : '') +
            '</div>' +
          '</div>'
        )).join('');
      }

      function sliceBatch(arr, cursorKey, size) {
        if (!arr.length) return { items: [], start: 0, end: 0, total: 0 };
        const cursors = fullState.dailyCheckin.cursors;
        let start = Number(cursors[cursorKey] || 0);
        if (start < 0 || start >= arr.length) start = 0;
        const end = Math.min(arr.length, start + size);
        return { items: arr.slice(start, end), start, end, total: arr.length };
      }

      function advanceCursor(cursorKey, step, total, label) {
        const cursors = fullState.dailyCheckin.cursors;
        const prevVal = Number(cursors[cursorKey] || 0);
        let next = prevVal + step;
        if (next >= total) next = 0;
        cursors[cursorKey] = next;
        saveAndSync();
        renderKeepScroll();
        showToast('✅ 已完成本组「' + label + '」，推进下一组', () => {
          fullState.dailyCheckin.cursors[cursorKey] = prevVal;
          saveAndSync();
          renderKeepScroll();
        });
      }

      function stepCursor(cursorKey, delta, total) {
        const cursors = fullState.dailyCheckin.cursors;
        let next = Number(cursors[cursorKey] || 0) + delta;
        if (next < 0) next = Math.max(0, total - Math.abs(delta));
        if (next >= total) next = 0;
        cursors[cursorKey] = next;
        saveAndSync();
        renderKeepScroll();
      }

      function renderSpeakingWorkbench(container, isTodayTab) {
        const ck = fullState.dailyCheckin;
        const batchSize = [20, 25, 30].includes(Number(ck.speakingBatchSize)) ? Number(ck.speakingBatchSize) : 25;
        const s900 = MATERIALS.speaking900 || [];
        const batch = sliceBatch(s900, 'speaking900', batchSize);
        const log = isTodayTab ? getLog(activeDate) : null;

        let html = '';
        if (isTodayTab) {
          html += '<div class="study-item" style="margin-bottom:10px;background:var(--crimson-soft);border-color:var(--crimson-bd);">' +
            '<div style="font-size:13px;font-weight:800;margin-bottom:6px;">🐑 羊驼 APP 口语机经打卡（从 Part 1 必考话题开始，每天完成 1 个话题）</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<input type="text" class="input-sm" id="inpSpeakingTopic" style="flex:1 1 200px;" placeholder="记录今天练的机经话题名（如：Hometown / Work or Study）" value="' + esc(log.speakingTopic || '') + '" />' +
              '<button type="button" class="btn btn-sm btn-emerald" id="btnSaveSpeakingTopic">保存话题</button>' +
            '</div>' +
          '</div>';
        }

        html += '<div class="toolbar-row">' +
          '<div><strong>🗣️ 雅思口语必备 900 句</strong> · 第 ' + (batch.start + 1) + '–' + batch.end + ' / ' + batch.total + ' 句</div>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">' +
            [20, 25, 30].map(n => '<button type="button" class="chip' + (batchSize === n ? ' active' : '') + '" data-spbatch="' + n + '">' + n + '句/次</button>').join('') +
            '<button type="button" class="btn btn-sm" id="btnToggleMaskSp">' + (maskSpeaking ? '👀 显示英文' : '🙈 遮英文背诵') + '</button>' +
          '</div>' +
        '</div>';

        html += '<div class="item-list' + (maskSpeaking ? ' is-masked' : '') + '">';
        for (const item of batch.items) {
          html += '<div class="study-item">' +
            '<div class="study-item-head">' +
              '<div style="flex:1;">' +
                '<div style="font-size:11px;font-weight:800;color:var(--crimson);margin-bottom:2px;">#' + item.id + ' · ' + esc(item.topic) + '</div>' +
                '<div class="study-en" data-reveal-self>' + esc(item.en) + '</div>' +
                '<div class="study-zh">' + esc(item.zh) + '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-sm" data-speak="' + esc(item.en) + '">🔊</button>' +
            '</div>' +
          '</div>';
        }
        html += '</div>';

        html += '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:10px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-sm" data-step="speaking900,-' + batchSize + ',' + batch.total + '">◀ 上一组</button>' +
          '<button type="button" class="btn btn-primary" data-advance="speaking900,' + batchSize + ',' + batch.total + ',口语900句">✅ 完成本组并推进下一组 ▶</button>' +
        '</div>';

        html += '<details data-wldetails="syn"' + (wlSynOpen ? ' open' : '') + ' style="margin-top:12px;border:1px solid var(--border);border-radius:12px;padding:8px 12px;">' +
          '<summary style="cursor:pointer;font-weight:800;font-size:13px;">🔗 口语连接词速查（Common Connective Words）</summary>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin-top:10px;">' +
            (MATERIALS.speakingConnectors || []).map(g => (
              '<div style="padding:8px 10px;background:var(--surface);border-radius:9px;font-size:12px;">' +
                '<strong style="color:var(--cobalt);display:block;margin-bottom:4px;">' + esc(g.category) + '</strong>' +
                esc((g.words || []).join(' · ')) +
              '</div>'
            )).join('') +
          '</div>' +
        '</details>';

        container.innerHTML = html;
      }

      function renderReadingWorkbench(container) {
        const ck = fullState.dailyCheckin;
        const synAll = MATERIALS.readingSynonyms || [];
        const synBatch = sliceBatch(synAll, 'readingSyn', 20);

        const tierFilter = String(ck.reading538Tier || '1');
        const c538Pool = (MATERIALS.readingCore538 || []).filter(x => tierFilter === 'all' || String(x.tier) === tierFilter);
        const c538Batch = sliceBatch(c538Pool, 'reading538', 20);

        const longAll = MATERIALS.readingLong50 || [];
        const longBatch = sliceBatch(longAll, 'readingLong50', 5);

        let html = '';
        // 1. Reading Synonyms (20)
        html += '<div class="toolbar-row">' +
          '<div><strong>🔀 阅读同义替换（20 组/天）</strong> · 第 ' + (synBatch.start + 1) + '–' + synBatch.end + ' / ' + synBatch.total + '</div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="btn btn-sm" id="btnToggleMaskRd">' + (maskReading ? '👀 显示英文' : '🙈 遮英文自检') + '</button>' +
          '</div>' +
        '</div>';
        html += '<div class="item-list' + (maskReading ? ' is-masked' : '') + '" style="margin-bottom:8px;">' +
          synBatch.items.map(it => (
            '<div class="study-item">' +
              '<div class="study-item-head">' +
                '<div><strong>#' + it.id + ' ' + esc(it.zh) + '</strong><div class="study-en maskable" style="font-size:14px;margin-top:3px;" data-reveal-self>' + esc(it.words) + '</div></div>' +
                '<button type="button" class="btn btn-sm" data-speak="' + esc(it.words) + '">🔊</button>' +
              '</div>' +
            '</div>'
          )).join('') +
        '</div>';
        html += '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:14px;">' +
          '<button type="button" class="btn btn-sm" data-step="readingSyn,-20,' + synBatch.total + '">◀ 上20组</button>' +
          '<button type="button" class="btn btn-emerald btn-sm" data-advance="readingSyn,20,' + synBatch.total + ',阅读同义替换">✅ 完成并推进下20组 ▶</button>' +
        '</div>';

        // 2. 538 Core Words (20)
        html += '<div class="toolbar-row">' +
          '<div><strong>🎯 阅读考点词真经 538（20 词/天）</strong> · 第 ' + (c538Batch.start + 1) + '–' + c538Batch.end + ' / ' + c538Batch.total + '</div>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
            [['1', '第1类(必背)'], ['2', '第2类'], ['3', '第3类'], ['all', '全部']].map(([val, lbl]) => (
              '<button type="button" class="chip' + (tierFilter === val ? ' active' : '') + '" data-r538tier="' + val + '">' + lbl + '</button>'
            )).join('') +
          '</div>' +
        '</div>';
        html += '<div class="item-list' + (maskReading ? ' is-masked' : '') + '" style="margin-bottom:8px;">' +
          c538Batch.items.map(it => (
            '<div class="study-item">' +
              '<div class="study-item-head">' +
                '<div>' +
                  '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                    '<span class="pill pill-emerald">第' + it.tier + '类 #' + it.rank + '</span>' +
                    '<strong style="font-family:var(--font-serif);font-size:16px;">' + esc(it.word) + '</strong>' +
                    '<span style="font-size:13px;color:var(--ink-2);">' + esc(it.zh) + '</span>' +
                  '</div>' +
                  '<div class="maskable" style="font-size:13px;color:var(--cobalt);margin-top:4px;font-weight:700;" data-reveal-self>真题替换：' + esc(it.paraphrases) + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-sm" data-speak="' + esc(it.word) + '">🔊</button>' +
              '</div>' +
            '</div>'
          )).join('') +
        '</div>';
        html += '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:14px;">' +
          '<button type="button" class="btn btn-sm" data-step="reading538,-20,' + c538Batch.total + '">◀ 上20词</button>' +
          '<button type="button" class="btn btn-emerald btn-sm" data-advance="reading538,20,' + c538Batch.total + ',阅读考点词">✅ 完成并推进下20词 ▶</button>' +
        '</div>';

        // 3. Optional Long & Complex 50 Sentences
        html += '<details open style="border:1px solid var(--border);border-radius:12px;padding:10px 12px;">' +
          '<summary style="cursor:pointer;font-weight:800;font-size:13.5px;">🧩 可选加餐 · 雅思 50 句长难句分析（第 ' + (longBatch.start + 1) + '–' + longBatch.end + ' / ' + longBatch.total + ' 句）</summary>' +
          '<div class="item-list" style="margin-top:10px;">' +
            longBatch.items.map(it => (
              '<div class="study-item">' +
                '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">' +
                  '<div class="study-en"><span class="pill" style="margin-right:6px;">' + esc(it.day) + ' #' + it.id + '</span>' + esc(it.en) + '</div>' +
                  '<button type="button" class="btn btn-sm" data-speak="' + esc(it.en) + '">🔊</button>' +
                '</div>' +
                '<details style="margin-top:8px;">' +
                  '<summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--cobalt);">展开【单词 · 句法结构 · 中文翻译】</summary>' +
                  '<div style="margin-top:6px;font-size:12.5px;color:var(--ink-2);line-height:1.6;">' +
                    (it.vocab ? '<div><strong>【单词】</strong>' + esc(it.vocab) + '</div>' : '') +
                    (it.structure ? '<div style="margin-top:4px;white-space:pre-line;"><strong>【结构】</strong><br/>' + esc(it.structure) + '</div>' : '') +
                    (it.zh ? '<div style="margin-top:4px;color:var(--emerald);"><strong>【翻译】</strong>' + esc(it.zh) + '</div>' : '') +
                  '</div>' +
                '</details>' +
              '</div>'
            )).join('') +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:10px;">' +
            '<button type="button" class="btn btn-sm" data-step="readingLong50,-5,' + longBatch.total + '">◀ 上5句</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-advance="readingLong50,5,' + longBatch.total + ',长难句">✅ 推进下5句 ▶</button>' +
          '</div>' +
        '</details>';

        container.innerHTML = html;
      }

      function renderWritingWorkbench(container) {
        const ck = fullState.dailyCheckin;
        const tab = ck.writingTab || 'trans';
        const tabs = [
          ['trans', '① 100句翻译 (5句)'],
          ['t2', '② 大作文表达 (10条)'],
          ['t1', '③ 小作文表达 (10句)'],
          ['para', '④ 词汇替换 (10组)'],
          ['simon', '⑤ Simon 9分范文 (1篇)']
        ];
        let html = '<div class="sub-tabs">' +
          tabs.map(([k, lbl]) => '<button type="button" class="chip' + (tab === k ? ' active' : '') + '" data-wtab="' + k + '">' + lbl + '</button>').join('') +
        '</div>';

        if (tab === 'trans') {
          const all = MATERIALS.writingTrans100 || [];
          const b = sliceBatch(all, 'writingTrans', 5);
          html += '<div class="toolbar-row"><div><strong>✍️ 一百句翻译（每次 5 句）</strong> · 第 ' + (b.start + 1) + '–' + b.end + ' / ' + b.total + ' 句</div></div>';
          html += '<div class="item-list">' + b.items.map(it => (
            '<div class="study-item">' +
              '<div style="font-size:14px;font-weight:800;color:var(--ink);">#' + it.id + ' · ' + esc(it.zh) + '</div>' +
              '<textarea class="input-sm" rows="2" style="margin-top:7px;" placeholder="先自己写一遍英文翻译，再点下方核对答案..."></textarea>' +
              '<details style="margin-top:7px;">' +
                '<summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--cobalt);">👀 查看参考答案与7分扩充句</summary>' +
                '<div style="margin-top:6px;font-size:13px;line-height:1.6;">' +
                  (it.correct ? '<div><strong style="color:var(--emerald);">✔ 正确句子：</strong><span style="font-family:var(--font-serif);">' + esc(it.correct) + '</span> <button type="button" class="btn btn-sm" data-speak="' + esc(it.correct) + '">🔊</button></div>' : '') +
                  (it.expanded ? '<div style="margin-top:4px;"><strong style="color:var(--cobalt);">🚀 扩充升级：</strong><span style="font-family:var(--font-serif);">' + esc(it.expanded) + '</span> <button type="button" class="btn btn-sm" data-speak="' + esc(it.expanded) + '">🔊</button></div>' : '') +
                  (it.structure ? '<div style="margin-top:4px;color:var(--ink-2);"><strong>结构：</strong>' + esc(it.structure) + '</div>' : '') +
                  (it.note ? '<div style="margin-top:4px;color:var(--amber);"><strong>注意：</strong>' + esc(it.note) + '</div>' : '') +
                '</div>' +
              '</details>' +
            '</div>'
          )).join('') + '</div>';
          html += '<div style="display:flex;justify-content:space-between;margin-top:10px;">' +
            '<button type="button" class="btn btn-sm" data-step="writingTrans,-5,' + b.total + '">◀ 上5句</button>' +
            '<button type="button" class="btn btn-primary" data-advance="writingTrans,5,' + b.total + ',100句翻译">✅ 完成并推进下5句 ▶</button>' +
          '</div>';
        } else if (tab === 't2') {
          const all = MATERIALS.writingTask2Expr || [];
          const b = sliceBatch(all, 'writingT2', 10);
          html += '<div class="toolbar-row"><div><strong>📝 大作文常用表达（每次 10 条）</strong> · 第 ' + (b.start + 1) + '–' + b.end + ' / ' + b.total + '</div></div>';
          html += '<div class="item-list">' + b.items.map(it => (
            '<div class="study-item">' +
              '<span class="pill pill-amber" style="margin-bottom:4px;">' + esc(it.category) + '</span>' +
              '<div style="font-size:13.5px;color:var(--ink);">' + esc(it.text) + '</div>' +
            '</div>'
          )).join('') + '</div>';
          html += '<div style="display:flex;justify-content:space-between;margin-top:10px;">' +
            '<button type="button" class="btn btn-sm" data-step="writingT2,-10,' + b.total + '">◀ 上10条</button>' +
            '<button type="button" class="btn btn-primary" data-advance="writingT2,10,' + b.total + ',大作文表达">✅ 完成并推进下10条 ▶</button>' +
          '</div>';
        } else if (tab === 't1') {
          const all = MATERIALS.writingTask1Expr || [];
          const b = sliceBatch(all, 'writingT1', 10);
          html += '<div class="toolbar-row"><div><strong>📊 小作文常用表达（每次 10 句）</strong> · 第 ' + (b.start + 1) + '–' + b.end + ' / ' + b.total + '</div></div>';
          html += '<div class="item-list">' + b.items.map(it => (
            '<div class="study-item">' +
              '<span class="pill pill-cobalt" style="margin-bottom:4px;">' + esc(it.category) + '</span>' +
              '<div style="font-size:13.5px;color:var(--ink);">' + esc(it.text) + '</div>' +
            '</div>'
          )).join('') + '</div>';
          html += '<div style="display:flex;justify-content:space-between;margin-top:10px;">' +
            '<button type="button" class="btn btn-sm" data-step="writingT1,-10,' + b.total + '">◀ 上10句</button>' +
            '<button type="button" class="btn btn-primary" data-advance="writingT1,10,' + b.total + ',小作文表达">✅ 完成并推进下10句 ▶</button>' +
          '</div>';
        } else if (tab === 'para') {
          const all = MATERIALS.writingParaphrase || [];
          const b = sliceBatch(all, 'writingPara', 10);
          html += '<div class="toolbar-row"><div><strong>🔄 Task 2 常见词汇替换（每次 10 组）</strong> · 第 ' + (b.start + 1) + '–' + b.end + ' / ' + b.total + '</div></div>';
          html += '<div class="item-list">' + b.items.map(it => (
            '<div class="study-item">' +
              '<div style="font-size:11.5px;font-weight:800;color:var(--violet);">#' + it.id + ' · ' + esc(it.pos) + '</div>' +
              '<div class="para-row">' +
                '<div class="para-col"><span class="para-lbl">5分 Basic</span>' + esc(it.basic || '—') + '</div>' +
                '<div class="para-col"><span class="para-lbl">6分 Intermediate</span>' + esc(it.mid || '—') + '</div>' +
                '<div class="para-col adv"><span class="para-lbl" style="color:var(--emerald);">7分 Advanced</span><strong>' + esc(it.adv || '—') + '</strong></div>' +
              '</div>' +
            '</div>'
          )).join('') + '</div>';
          html += '<div style="display:flex;justify-content:space-between;margin-top:10px;">' +
            '<button type="button" class="btn btn-sm" data-step="writingPara,-10,' + b.total + '">◀ 上10组</button>' +
            '<button type="button" class="btn btn-primary" data-advance="writingPara,10,' + b.total + ',词汇替换">✅ 完成并推进下10组 ▶</button>' +
          '</div>';
        } else {
          const sk = ck.simonKind || 't2';
          const isT2 = sk === 't2';
          const list = isT2 ? (MATERIALS.simonTask2 || []) : (MATERIALS.simonTask1 || []);
          const cKey = isT2 ? 'simonT2' : 'simonT1';
          const b = sliceBatch(list, cKey, 1);
          const item = b.items[0];
          html += '<div class="toolbar-row">' +
            '<div><strong>🌟 Simon 9分范文精读（每次 1 篇）</strong> · 第 ' + (b.start + 1) + ' / ' + b.total + ' 篇</div>' +
            '<div style="display:flex;gap:5px;">' +
              '<button type="button" class="chip' + (isT2 ? ' active' : '') + '" data-simonkind="t2">大作文 (' + (MATERIALS.simonTask2 || []).length + '篇)</button>' +
              '<button type="button" class="chip' + (!isT2 ? ' active' : '') + '" data-simonkind="t1">小作文 (' + (MATERIALS.simonTask1 || []).length + '篇)</button>' +
            '</div>' +
          '</div>';
          if (item) {
            html += '<div class="study-item">' +
              '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">' +
                '<strong style="font-size:15px;">' + esc(item.title) + '</strong>' +
                '<button type="button" class="btn btn-sm" data-speak="' + esc(item.essay) + '">🔊 朗读全文</button>' +
              '</div>' +
              (item.prompt ? '<div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:var(--amber-soft);font-size:13px;"><strong>题目：</strong>' + esc(item.prompt) + '</div>' : '') +
              '<div class="essay-box">' + esc(item.essay) + '</div>' +
            '</div>';
            html += '<div style="display:flex;justify-content:space-between;margin-top:10px;">' +
              '<button type="button" class="btn btn-sm" data-step="' + cKey + ',-1,' + b.total + '">◀ 上一篇</button>' +
              '<button type="button" class="btn btn-primary" data-advance="' + cKey + ',1,' + b.total + ',Simon范文">✅ 精读完成，下一篇 ▶</button>' +
            '</div>';
          }
        }

        container.innerHTML = html;
      }

      function shortTestLabel(t) {
        return String(t.label || '').split('（')[0].trim();
      }

      function shortTileCode(t) {
        const m = String(t.label || '').match(/(?:Test|Section)\s*(\d+)/i);
        if (m) return (String(t.label).includes('纵向') ? '纵' : (String(t.label).includes('横向') ? '横' : '')) + 'T' + m[1];
        if (String(t.label).includes('副词')) return String(t.label).includes('纵向') ? '纵副' : '横副';
        if (String(t.label).includes('钱数')) return '钱数';
        if (String(t.label).includes('常见词汇')) return '词汇';
        if (String(t.label).includes('专业')) return '专业';
        return String(t.label || '').slice(0, 4);
      }

      function renderListeningWorkbench(container) {
        const ck = fullState.dailyCheckin;
        const wl = ck.wanglu || {};
        const stage = ['1.0', '1.2', '1.5'].includes(ck.wangluStage) ? ck.wangluStage : '1.0';
        const mistakes = ck.wangluMistakes || [];

        const stageQueue = [];
        let stagePassed = 0;
        for (const ch of WANGLU_CHAPTERS) {
          if (!ch.allowSpeeds.includes(stage)) continue;
          for (const t of ch.tests) {
            const score = (wl[t.id] || {})[stage];
            const passed = score != null && score !== '' && Number(score) >= 90;
            if (passed) stagePassed++;
            else stageQueue.push({ ch, t, score });
          }
        }
        const stageTotal = stagePassed + stageQueue.length;
        const showLimit = wlShowAll ? stageQueue.length : 5;
        const focusItems = stageQueue.slice(0, showLimit);
        const recentStage = wlRecentPassed.filter(x => x.stage === stage);

        let html = '<div class="wl-stage-bar">' +
          [['1.0', '🟢 1.0x 原速'], ['1.2', '🔵 1.2x 提速'], ['1.5', '🟣 1.5x 冲刺']].map(([sp, lbl]) => (
            '<button type="button" class="wl-stage-btn' + (stage === sp ? ' active' : '') + '" data-wlstage="' + sp + '">' + lbl + '</button>'
          )).join('') +
        '</div>';

        html += '<div class="toolbar-row">' +
          '<div><strong>当前阶段 ' + stage + 'x</strong> · 已过 <strong style="color:var(--emerald);">' + stagePassed + ' / ' + stageTotal + '</strong> 关' +
          (stage !== '1.0' ? ' <span style="color:var(--muted);">（第5章固定1.0x）</span>' : '') + '</div>' +
          '<details data-wldetails="guide"' + (wlGuideOpen ? ' open' : '') + ' style="font-size:12px;"><summary style="cursor:pointer;font-weight:700;color:var(--cobalt);">? 背诵指南</summary>' +
            '<div style="margin-top:6px;line-height:1.55;color:var(--ink-2);">顺序 Ch8→3→4→11→5 · 每天5–10个Test · 盲听整章→改错记拼写→达90%后切1.2x→1.5x（第5章不调倍速）</div>' +
          '</details>' +
        '</div>';

        html += '<div class="wl-focus-card">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
            '<strong style="font-size:14px;">🎯 今日待刷（' + stage + 'x 顺序推进）</strong>' +
            '<span class="pill pill-cobalt">剩 ' + stageQueue.length + ' 关</span>' +
          '</div>';

        if (!focusItems.length) {
          html += '<div style="padding:14px 8px;text-align:center;font-size:13.5px;font-weight:700;color:var(--emerald);">' +
            '🎉 当前 ' + stage + 'x 全部 ' + stageTotal + ' 关已达 90%+！' +
            (stage === '1.0' ? '可以点上方切到「1.2x 提速」继续冲刺了！' : (stage === '1.2' ? '可以切到「1.5x 冲刺」了！' : '王陆语料库全速通关！')) +
          '</div>';
        } else {
          for (const { ch, t, score } of focusItems) {
            const isEditing = wlEditingTestId === t.id;
            const isConfirming = wlConfirmPassId === t.id;
            const hasTry = score != null && score !== '';
            html += '<div class="wl-focus-row">' +
              '<div style="min-width:0;flex:1 1 160px;">' +
                '<span class="pill" style="margin-right:5px;">' + ch.id.toUpperCase() + ' · ' + esc(t.group) + '</span>' +
                '<strong style="font-size:13.5px;">' + esc(shortTestLabel(t)) + '</strong>' +
                (hasTry ? ' <span class="pill pill-amber">上次 ' + esc(score) + '%</span>' : '') +
              '</div>' +
              '<div class="wl-focus-actions">' +
                (isConfirming
                  ? '<button type="button" class="btn btn-sm" style="background:var(--amber-soft);border-color:var(--amber-bd);color:var(--amber);" data-wlpass="' + esc(t.id) + '" data-wllabel="' + esc(ch.id.toUpperCase() + ' · ' + shortTestLabel(t)) + '">确认过关？</button>' +
                    '<button type="button" class="btn btn-sm" data-wlcancelpass>取消</button>'
                  : '<button type="button" class="btn btn-sm btn-emerald" data-wlpass="' + esc(t.id) + '" data-wllabel="' + esc(ch.id.toUpperCase() + ' · ' + shortTestLabel(t)) + '">✅ 达90%</button>' +
                    '<button type="button" class="btn btn-sm" data-wledit="' + esc(t.id) + '">' + (isEditing ? '收起' : '填分') + '</button>') +
              '</div>' +
              (isEditing
                ? '<div class="wl-inline-edit">' +
                    '<input type="number" min="0" max="100" class="input-sm" id="inpWlSingleScore" style="width:90px;" placeholder="0-100" value="' + esc(hasTry ? score : '') + '" />' +
                    '<span style="font-size:12px;color:var(--muted);">%</span>' +
                    '<button type="button" class="btn btn-sm btn-primary" data-wlsave="' + esc(t.id) + '">保存</button>' +
                    '<button type="button" class="btn btn-sm" data-wlclear="' + esc(t.id) + '">清除</button>' +
                  '</div>'
                : '') +
            '</div>';
          }
          if (stageQueue.length > 5) {
            html += '<div style="text-align:center;margin-top:10px;">' +
              '<button type="button" class="btn btn-sm" id="btnWlToggleAll">' +
                (wlShowAll ? '收起回 5 关 ▴' : '展开全部（共 ' + stageQueue.length + ' 关）▾') +
              '</button>' +
            '</div>';
          }
        }
        if (recentStage.length) {
          html += '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--cobalt-bd);display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;">' +
            '<span style="color:var(--muted);font-weight:700;">刚刚过关（点此撤回）：</span>' +
            recentStage.map(r => (
              '<button type="button" class="btn btn-sm" style="padding:3px 9px;font-size:11.5px;" data-wlundo="' + esc(r.id) + '">' + esc(r.label) + ' ↩</button>'
            )).join('') +
          '</div>';
        }
        html += '</div>';

        // Collapsed 5-Chapter Tile Map
        html += '<details data-wldetails="map"' + (wlMapOpen ? ' open' : '') + ' style="border:1px solid var(--border);border-radius:12px;padding:8px 12px;margin-bottom:12px;">' +
          '<summary style="cursor:pointer;font-weight:800;font-size:13px;">📊 全部 5 章通关地图（' + stage + 'x：' + stagePassed + ' / ' + stageTotal + ' 关）▾</summary>' +
          '<div style="margin-top:10px;">';
        for (const ch of WANGLU_CHAPTERS) {
          const supportsStage = ch.allowSpeeds.includes(stage);
          const chPass = supportsStage ? ch.tests.filter(t => Number((wl[t.id] || {})[stage] || 0) >= 90).length : 0;
          const selTid = wlSelectedTileByCh[ch.id] || '';
          const selObj = selTid ? ch.tests.find(t => t.id === selTid) : null;
          const selScore = selObj ? ((wl[selObj.id] || {})[stage]) : '';
          html += '<details class="wl-chapter" data-wldetails="ch:' + ch.id + '"' + (wlOpenChapters.has(ch.id) ? ' open' : '') + '>' +
            '<summary>' +
              '<span>' + esc(ch.title) + '</span>' +
              '<span class="pill">' + (supportsStage ? (chPass + '/' + ch.tests.length) : '仅1.0x') + '</span>' +
            '</summary>';
          if (!supportsStage) {
            html += '<div style="padding:8px 12px;font-size:12px;color:var(--muted);">按指南第 5 章不用调倍速，请切回 1.0x 原速查看。</div>';
          } else {
            html += '<div class="wl-tile-grid">' +
              ch.tests.map(t => {
                const sc = (wl[t.id] || {})[stage];
                const isPass = sc != null && sc !== '' && Number(sc) >= 90;
                const isTry = sc != null && sc !== '' && Number(sc) < 90;
                return '<button type="button" class="wl-tile' + (isPass ? ' is-pass' : (isTry ? ' is-try' : '')) + (selTid === t.id ? ' is-sel' : '') + '" data-wltile="' + ch.id + ',' + esc(t.id) + '" title="' + esc(t.group + ' ' + t.label) + '">' +
                  esc(shortTileCode(t)) +
                '</button>';
              }).join('') +
            '</div>';
            if (selObj) {
              html += '<div style="padding:8px 12px;border-top:1px solid #eceef2;background:#fafafa;display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;">' +
                '<strong>' + esc(selObj.group + ' · ' + shortTestLabel(selObj)) + '</strong>' +
                '<button type="button" class="btn btn-sm btn-emerald" data-wlpass-direct="' + esc(selObj.id) + '" data-wllabel="' + esc(ch.id.toUpperCase() + ' · ' + shortTestLabel(selObj)) + '">✅ 达90%</button>' +
                '<input type="number" min="0" max="100" class="input-sm" id="inpWlTileScore" style="width:74px;padding:4px 7px;font-size:12px;" placeholder="%" value="' + esc(selScore != null ? selScore : '') + '" />' +
                '<button type="button" class="btn btn-sm btn-primary" data-wltilesave="' + esc(selObj.id) + '">保存</button>' +
                '<button type="button" class="btn btn-sm" data-wlclear="' + esc(selObj.id) + '">重置</button>' +
              '</div>';
            }
          }
          html += '</details>';
        }
        html += '</div></details>';

        // Mistake collector + British Neural Dictation Quiz
        const activeMistakes = mistakes.filter(m => !m.mastered);
        html += '<div class="study-item" style="background:var(--amber-soft);border-color:var(--amber-bd);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
            '<span style="font-size:13.5px;font-weight:800;">✍️ 错词收集本 & 英音复测（待攻克 ' + activeMistakes.length + ' 词）</span>' +
            (activeMistakes.length ? '<button type="button" class="btn btn-sm btn-primary" id="btnToggleWlQuiz">' + (wlQuizExpanded ? '收起听写' : '🎧 开始听写') + '</button>' : '') +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<input type="text" class="input-sm" id="inpWlMistakes" style="flex:1 1 200px;" placeholder="听写错的词，逗号或空格隔开加入..." />' +
            '<button type="button" class="btn btn-sm btn-primary" id="btnAddWlMistakes">+ 加入</button>' +
          '</div>';

        if (activeMistakes.length && wlQuizExpanded) {
          if (mistakeQuizIdx >= activeMistakes.length) mistakeQuizIdx = 0;
          const curM = activeMistakes[mistakeQuizIdx];
          html += '<div style="padding:10px;background:#ffffff;border-radius:10px;border:1px solid var(--border);margin-bottom:8px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
              '<span style="font-size:12px;font-weight:800;">第 ' + (mistakeQuizIdx + 1) + ' / ' + activeMistakes.length + ' 词</span>' +
              '<div style="display:flex;gap:4px;">' +
                [1.0, 1.2, 1.5].map(sp => '<button type="button" class="chip' + (mistakeQuizSpeed === sp ? ' active' : '') + '" data-wlqsp="' + sp + '">' + sp + 'x</button>').join('') +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
              '<button type="button" class="btn btn-sm" id="btnPlayWlQuiz">🔊 播报</button>' +
              '<input type="text" class="input-sm" id="inpWlQuizAns" style="flex:1 1 150px;" placeholder="听音拼写 (Enter核对)..." data-target="' + esc(curM.word) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />' +
              '<button type="button" class="btn btn-sm btn-emerald" id="btnCheckWlQuiz">核对</button>' +
              '<button type="button" class="btn btn-sm" id="btnSkipWlQuiz">下一词 →</button>' +
            '</div>' +
          '</div>';
        }

        if (mistakes.length) {
          html += '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
            mistakes.map((m, i) => (
              '<span class="wl-mistake-tag' + (m.mastered ? ' ok' : '') + '">' +
                '<span data-speak="' + esc(m.word) + '" style="cursor:pointer;">🔊 ' + esc(m.word) + '</span>' +
                '<button type="button" data-delmistake="' + i + '" style="border:none;background:none;cursor:pointer;font-weight:900;color:inherit;padding:0 2px;">×</button>' +
              '</span>'
            )).join('') +
          '</div>';
        }
        html += '</div>';

        // Listening synonyms drawer
        const lSyn = MATERIALS.listeningSynonyms || [];
        const lBatch = sliceBatch(lSyn, 'listenSyn', 20);
        html += '<details data-wldetails="syn"' + (wlSynOpen ? ' open' : '') + ' style="margin-top:12px;border:1px solid var(--border);border-radius:12px;padding:8px 12px;">' +
          '<summary style="cursor:pointer;font-weight:800;font-size:13px;">🔀 加餐：雅思听力同义替换汇总（第 ' + (lBatch.start + 1) + '–' + lBatch.end + ' / ' + lBatch.total + '）</summary>' +
          '<div class="item-list" style="margin-top:8px;">' +
            lBatch.items.map(it => (
              '<div class="study-item"><strong>#' + it.id + ' ' + esc(it.zh) + '</strong>：' + esc(it.words) + '</div>'
            )).join('') +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;margin-top:8px;">' +
            '<button type="button" class="btn btn-sm" data-step="listenSyn,-20,' + lBatch.total + '">◀ 上20组</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-advance="listenSyn,20,' + lBatch.total + ',听力同义替换">✅ 推进下20组 ▶</button>' +
          '</div>' +
        '</details>';

        container.innerHTML = html;
      }

      function renderWorkbench(subj, container, isTodayTab) {
        if (!materialsLoaded) {
          container.innerHTML = '<div style="padding:18px;text-align:center;font-size:13px;color:var(--muted);">⏳ 正在加载学习资料...</div>';
          return;
        }
        if (subj === 'speaking') renderSpeakingWorkbench(container, isTodayTab);
        else if (subj === 'reading') renderReadingWorkbench(container);
        else if (subj === 'writing') renderWritingWorkbench(container);
        else renderListeningWorkbench(container);
      }

      function renderTodayWorkbench() {
        const subj = getActiveSubjectForDate(activeDate);
        const meta = SUBJECT_META[subj] || SUBJECT_META.speaking;
        document.getElementById('workbenchTitle').textContent = meta.icon + ' 今日定量学习台 · ' + meta.label;
        document.getElementById('workbenchBadge').textContent = '自动按课表推送';
        renderWorkbench(subj, document.getElementById('workbenchBody'), true);
      }

      function renderScheduleView() {
        const today = getTodayKey();
        const logs = fullState.dailyCheckin.logs || {};
        let checkedDays = 0;
        const weeks = new Map();
        for (const item of SCHEDULE) {
          if (!weeks.has(item.week)) weeks.set(item.week, []);
          weeks.get(item.week).push(item);
          const l = logs[item.date];
          if (l && (l.vocabDone || l.extraDone || l.classDone)) checkedDays++;
        }
        document.getElementById('schedDoneCount').textContent = '已打卡 ' + checkedDays + ' / ' + SCHEDULE.length + ' 天';

        let html = '';
        for (const [wk, days] of weeks.entries()) {
          html += '<div class="week-card">' +
            '<div class="week-title"><span>Week ' + wk + '</span><span style="font-size:12px;color:var(--muted);">' + days[0].date.slice(5) + ' ~ ' + days[days.length - 1].date.slice(5) + '</span></div>' +
            '<div class="week-grid">' +
              days.map(d => {
                const l = logs[d.date];
                const isDone = Boolean(l && (l.vocabDone || l.extraDone || l.classDone));
                const meta = SUBJECT_META[d.subject] || SUBJECT_META.review;
                return '<button type="button" class="day-cell' + (d.date === today ? ' is-today' : '') + (isDone ? ' is-checked' : '') + '" data-jumpdate="' + d.date + '">' +
                  '<div class="day-cell-date"><span>' + d.date.slice(5) + ' ' + d.weekday + '</span><span>' + (isDone ? '✅' : meta.icon) + '</span></div>' +
                  '<div class="day-cell-title">' + esc(d.title) + '</div>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>';
        }
        document.getElementById('scheduleWeeksWrap').innerHTML = html;
      }

      function renderLibraryView() {
        document.querySelectorAll('#libSubjTabs [data-libsubj]').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-libsubj') === activeLibSubj);
        });
        renderWorkbench(activeLibSubj, document.getElementById('libraryBody'), false);
      }

      function getHwState() {
        if (!fullState.dailyCheckin.homework || typeof fullState.dailyCheckin.homework !== 'object') {
          fullState.dailyCheckin.homework = normalizeHomeworkObj({});
        }
        const hwState = fullState.dailyCheckin.homework;
        if (!hwState.activeHomeworkId && HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.assignments) && HOMEWORK_DATA.assignments.length) {
          hwState.activeHomeworkId = HOMEWORK_DATA.defaultActiveId || HOMEWORK_DATA.assignments[0].id || '';
        }
        return hwState;
      }

      function getActiveHomework() {
        const list = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.assignments)) ? HOMEWORK_DATA.assignments : [];
        if (!list.length) return null;
        const hwState = getHwState();
        return list.find(a => a.id === hwState.activeHomeworkId) || list[0];
      }

      function getHomeworkProgress(hw) {
        if (!hw || !Array.isArray(hw.passages)) return { totalParas: 0, doneParas: 0, totalSents: 0, doneSents: 0, isDone: false };
        const hwState = getHwState();
        const doneP = hwState.doneParas[hw.id] || {};
        const doneS = hwState.doneSents[hw.id] || {};
        let totalParas = 0, doneParas = 0, totalSents = 0, doneSents = 0;
        for (const psg of hw.passages) {
          for (const para of (psg.paragraphs || [])) {
            totalParas++;
            const pk = psg.code + '::' + para.para;
            if (doneP[pk]) doneParas++;
            for (const s of (para.sentences || [])) {
              totalSents++;
              if (doneS[s.id]) doneSents++;
            }
          }
        }
        return { totalParas, doneParas, totalSents, doneSents, isDone: totalParas > 0 && doneParas >= totalParas };
      }

      function tokenizeTextNodes(raw, isHtml, activeTokIdx = -1) {
        let tokIdx = 0;
        const wrapText = (txt) => String(txt || '').replace(/(&[a-zA-Z0-9#]+;|[A-Za-z]+(?:[-'][A-Za-z]+)*)/g, (tok) => {
          if (tok.startsWith('&')) return tok;
          const idx = tokIdx++;
          const cls = idx === activeTokIdx ? 'hw-word is-active' : 'hw-word';
          return '<span class="' + cls + '" data-hwword="' + esc(tok) + '" data-hwidx="' + idx + '">' + tok + '</span>';
        });
        if (!isHtml) return wrapText(esc(raw));
        return String(raw || '').split(/(<[^>]+>)/g).map(seg => (seg.startsWith('<') ? seg : wrapText(seg))).join('');
      }

      function lookupHwWord(rawWord, sentVocab) {
        const wClean = String(rawWord || '').trim();
        const lk = wClean.toLowerCase();
        const list = Array.isArray(sentVocab) ? sentVocab : [];
        const localHit = list.find(v => String(v.word || '').toLowerCase().trim() === lk);
        if (localHit) return { word: localHit.word || wClean, ipa: localHit.ipa || '', pos: localHit.pos || '', meaning: localHit.meaning || '', fromSent: true };
        const dictHit = HOMEWORK_DICT && HOMEWORK_DICT[lk];
        if (dictHit) return { word: wClean, ipa: dictHit.ipa || '', pos: dictHit.pos || '', meaning: dictHit.meaning || '', fromSent: false };
        const stems = [];
        if (lk.endsWith('ies') && lk.length > 4) stems.push(lk.slice(0, -3) + 'y');
        if (lk.endsWith('es') && lk.length > 3) stems.push(lk.slice(0, -2));
        if (lk.endsWith('s') && lk.length > 3) stems.push(lk.slice(0, -1));
        if (lk.endsWith('ied') && lk.length > 4) stems.push(lk.slice(0, -3) + 'y');
        if (lk.endsWith('ed') && lk.length > 3) { stems.push(lk.slice(0, -2)); stems.push(lk.slice(0, -1)); }
        if (lk.endsWith('ing') && lk.length > 4) { stems.push(lk.slice(0, -3)); stems.push(lk.slice(0, -3) + 'e'); }
        if (lk.endsWith('ly') && lk.length > 4) stems.push(lk.slice(0, -2));
        for (const st of stems) {
          const hit = HOMEWORK_DICT && HOMEWORK_DICT[st];
          if (hit) return { word: st, ipa: hit.ipa || '', pos: hit.pos || '', meaning: hit.meaning || '', fromSent: false };
        }
        return { word: wClean, ipa: '', pos: '', meaning: '', fromSent: false };
      }

      function addWordToReadingVocabFromHw(entry, sourceLabel) {
        const wText = String((entry && entry.word) || '').trim();
        const lk = wText.toLowerCase();
        if (!lk) return false;
        if (!Array.isArray(fullState.readingVocab)) fullState.readingVocab = [];
        if (!fullState.readingVocabDeleted || typeof fullState.readingVocabDeleted !== 'object') fullState.readingVocabDeleted = {};
        if (fullState.readingVocab.some(x => String(x && x.word || '').toLowerCase().trim() === lk)) {
          return false;
        }
        const now = Date.now();
        delete fullState.readingVocabDeleted[lk];
        const slug = lk.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        fullState.readingVocab.unshift({
          id: 'rv_' + (slug || 'w'),
          word: wText,
          ipa: String(entry.ipa || '').trim(),
          pos: String(entry.pos || '').trim(),
          meaning: String(entry.meaning || '').trim(),
          source: String(sourceLabel || '阅读作业').trim(),
          contextExplain: '',
          collocation: '',
          example_en: '',
          example_zh: '',
          known: false,
          addedAt: now,
          updatedAt: now
        });
        return true;
      }

      function addWordToCoreDeckFromHw(entry, sourceLabel) {
        const wText = String((entry && entry.word) || '').trim();
        const lk = wText.toLowerCase();
        if (!lk) return 'invalid';
        const deckId = 'w-' + lk.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const now = Date.now();
        if (VOCAB_WORD_ID_SET.has(deckId)) {
          const curStatus = fullState.statuses[deckId];
          if (curStatus === 'mastered') {
            fullState.statuses[deckId] = 'forgotten';
            fullState.statusMeta[deckId] = now;
            return 'demoted';
          }
          if (!curStatus) {
            fullState.statuses[deckId] = 'new';
            fullState.statusMeta[deckId] = now;
            return 'marked_new';
          }
          return 'already_active';
        }
        if (!Array.isArray(fullState.customVocab)) fullState.customVocab = [];
        const cvSlug = lk.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        const cvId = 'cv_' + (cvSlug || 'w');
        if (!fullState.customVocab.some(x => String(x && x.word || '').toLowerCase().trim() === lk)) {
          fullState.customVocab.unshift({
            id: cvId,
            word: wText,
            ipa: String(entry.ipa || '').trim(),
            pos: String(entry.pos || '').trim(),
            meaning: String(entry.meaning || '').trim(),
            source: String(sourceLabel || '阅读作业').trim(),
            addedAt: now
          });
          fullState.statuses[cvId] = 'new';
          fullState.statusMeta[cvId] = now;
          return 'added_custom';
        }
        if (fullState.statuses[cvId] === 'mastered') {
          fullState.statuses[cvId] = 'forgotten';
          fullState.statusMeta[cvId] = now;
          return 'demoted';
        }
        return 'already_custom';
      }

      function addWordToParaNotebook(hwId, paraKey, entry) {
        const hwState = getHwState();
        if (!hwState.capturedWords[hwId] || typeof hwState.capturedWords[hwId] !== 'object') hwState.capturedWords[hwId] = {};
        if (!Array.isArray(hwState.capturedWords[hwId][paraKey])) hwState.capturedWords[hwId][paraKey] = [];
        const list = hwState.capturedWords[hwId][paraKey];
        const lk = String(entry.word || '').toLowerCase().trim();
        if (!lk) return false;
        if (!list.some(x => String(x.word || '').toLowerCase().trim() === lk)) {
          list.push({
            word: entry.word,
            ipa: String(entry.ipa || ''),
            pos: String(entry.pos || ''),
            meaning: String(entry.meaning || ''),
            addedAt: Date.now()
          });
          return true;
        }
        return false;
      }

      function closeHwPeek() {
        hwActivePeek = null;
        hwPeekReqSeq++;
        renderKeepScroll(() => renderHomeworkView());
      }

      function getHwAiCfg() {
        const stCfg = (fullState && fullState.aiConfig && fullState.aiConfig.apiKey) ? fullState.aiConfig : null;
        if (stCfg) return stCfg;
        try {
          const raw = localStorage.getItem('ielts_ai_cfg_v1');
          if (raw) {
            const p = JSON.parse(raw);
            if (p && p.apiKey) return { baseUrl: String(p.baseUrl || ''), apiKey: String(p.apiKey).trim(), model: String(p.model || '') };
          }
        } catch (e) {}
        return null;
      }

      function getHwExtCache() {
        try {
          const raw = localStorage.getItem('ielts_ext_dict_cache_v1');
          if (raw) return JSON.parse(raw) || {};
        } catch (e) {}
        return {};
      }

      function setHwExtCache(cacheObj) {
        try { localStorage.setItem('ielts_ext_dict_cache_v1', JSON.stringify(cacheObj)); } catch (e) {}
      }

      function makeHwExtKey(word, sentEn) {
        return String(word || '').toLowerCase().trim() + '::' + String(sentEn || '').trim().slice(0, 80);
      }

      async function fetchHwAiExplain(word, sentEn, psgTitle) {
        const cfg = getHwAiCfg();
        if (!cfg || !cfg.apiKey) return null;
        let url = String(cfg.baseUrl || 'https://api.siliconflow.cn/v1').trim().replace(/\\/+$/, '');
        if (!/\\/chat\\/completions$/i.test(url)) url += '/chat/completions';
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 22000) : null;
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + cfg.apiKey
            },
            signal: ctrl ? ctrl.signal : undefined,
            body: JSON.stringify({
              model: cfg.model || 'deepseek-ai/DeepSeek-V3',
              temperature: 0.2,
              max_tokens: 600,
              messages: [
                {
                  role: 'system',
                  content: 'You are an expert IELTS English-Chinese dictionary tutor. Return ONLY valid JSON: {"lemma":"base form","ipa":"/uk_ipa/","pos":"n./v./adj./adv./prep./conj.","meaning":"该词在当前句词性下的精准中文释义","contextExplain":"1句自然中文解释该词在本句中的具体含义、语法作用与所指","commonMeanings":"其他2-3个常见词义","collocation":"2个雅思高频搭配（含中文）","memoryTip":"1句简洁词根或用法提示"}.'
                },
                {
                  role: 'user',
                  content: (psgTitle ? 'Passage: "' + psgTitle + '"\\n' : '') + 'Word: "' + word + '"\\nSentence: "' + sentEn + '"'
                }
              ]
            })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          const txt = data && data.choices && data.choices[0] && data.choices[0].message ? String(data.choices[0].message.content || '') : '';
          const m = txt.match(/\\{[\\s\\S]*\\}/);
          if (!m) return null;
          const parsed = JSON.parse(m[0]);
          if (!parsed || !parsed.meaning) return null;
          return {
            lemma: String(parsed.lemma || word).trim(),
            ipa: String(parsed.ipa || '').trim(),
            pos: String(parsed.pos || '').trim(),
            meaning: String(parsed.meaning || '').trim(),
            contextExplain: String(parsed.contextExplain || '').trim(),
            commonMeanings: String(parsed.commonMeanings || '').trim(),
            collocation: String(parsed.collocation || '').trim(),
            memoryTip: String(parsed.memoryTip || '').trim(),
            source: '✨ AI 语境精讲'
          };
        } catch (e) {
          return null;
        } finally {
          if (timer) clearTimeout(timer);
        }
      }

      function isWordInParaNotebook(hwId, paraKey, wordStr) {
        const hwState = getHwState();
        const list = (hwState.capturedWords[hwId] && hwState.capturedWords[hwId][paraKey]) || [];
        const lk = String(wordStr || '').toLowerCase().trim();
        return Boolean(lk && list.some(x => String(x.word || '').toLowerCase().trim() === lk));
      }

      function toggleWordInParaNotebook(hwId, paraKey, entry) {
        const hwState = getHwState();
        if (!hwState.capturedWords[hwId] || typeof hwState.capturedWords[hwId] !== 'object') hwState.capturedWords[hwId] = {};
        if (!Array.isArray(hwState.capturedWords[hwId][paraKey])) hwState.capturedWords[hwId][paraKey] = [];
        const list = hwState.capturedWords[hwId][paraKey];
        const lk = String(entry.word || '').toLowerCase().trim();
        if (!lk) return false;
        const idx = list.findIndex(x => String(x.word || '').toLowerCase().trim() === lk);
        if (idx >= 0) {
          list.splice(idx, 1);
          return false;
        }
        list.push({
          word: entry.word,
          ipa: String(entry.ipa || ''),
          pos: String(entry.pos || ''),
          meaning: String(entry.meaning || ''),
          addedAt: Date.now()
        });
        return true;
      }

      function openHwInlinePeek(rawWord, paraKey, sentIdx, opts = {}) {
        const hw = getActiveHomework();
        if (!hw) return;
        const psg = hw.passages[hwPassageIdx] || hw.passages[0];
        if (!psg) return;
        const para = (psg.paragraphs || []).find(p => (psg.code + '::' + p.para) === paraKey);
        const sent = para && para.sentences ? para.sentences[sentIdx] : null;
        if (!sent) return;

        const baseInfo = lookupHwWord(rawWord, sent.vocab || []);
        const cacheKey = makeHwExtKey(rawWord, sent.en);
        const cache = getHwExtCache();
        const cachedAi = (!opts.forceRefresh && cache[cacheKey]) ? cache[cacheKey] : null;
        const mySeq = ++hwPeekReqSeq;
        const aiCfg = getHwAiCfg();
        const canFetchAi = Boolean(aiCfg && aiCfg.apiKey && (!cachedAi || opts.forceRefresh));

        const mergedInfo = cachedAi ? {
          ...baseInfo,
          ...cachedAi,
          ipa: cachedAi.ipa || baseInfo.ipa,
          pos: cachedAi.pos || baseInfo.pos,
          meaning: cachedAi.meaning || baseInfo.meaning
        } : {
          ...baseInfo,
          contextExplain: baseInfo.fromSent ? ('本句语境义：' + baseInfo.meaning) : (sent.zh ? ('参考句意：' + sent.zh) : ''),
          source: baseInfo.fromSent ? '本句核心词' : (baseInfo.meaning ? '离线词库' : '外链速查')
        };

        hwActivePeek = {
          sentId: sent.id,
          paraKey,
          sentIdx,
          tokenIdx: Number.isFinite(opts.tokenIdx) ? opts.tokenIdx : -1,
          displayWord: rawWord,
          info: mergedInfo,
          loadingAi: canFetchAi
        };
        renderKeepScroll(() => renderHomeworkView());

        if (canFetchAi) {
          fetchHwAiExplain(rawWord, sent.en, psg.code + ' ' + psg.title).then(aiRes => {
            if (mySeq !== hwPeekReqSeq || !hwActivePeek || hwActivePeek.sentId !== sent.id) return;
            hwActivePeek.loadingAi = false;
            if (aiRes) {
              const nextCache = getHwExtCache();
              nextCache[cacheKey] = aiRes;
              setHwExtCache(nextCache);
              hwActivePeek.info = {
                ...baseInfo,
                ...aiRes,
                ipa: aiRes.ipa || baseInfo.ipa,
                pos: aiRes.pos || baseInfo.pos
              };
            }
            renderKeepScroll(() => renderHomeworkView());
          });
        }
      }

      function renderHwInlinePeekCard(hwId, paraKey, sent) {
        if (!hwActivePeek || hwActivePeek.sentId !== sent.id) return '';
        const info = hwActivePeek.info || {};
        const saveWord = String(info.lemma || info.word || hwActivePeek.displayWord || '').trim();
        const staged = isWordInParaNotebook(hwId, paraKey, saveWord) || isWordInParaNotebook(hwId, paraKey, hwActivePeek.displayWord);
        const qWord = encodeURIComponent(saveWord.toLowerCase());
        const youdaoUrl = 'https://dict.youdao.com/result?word=' + qWord + '&lang=en';
        const eudicUrl = 'https://dict.eudic.net/dicts/en/' + qWord;
        const bingUrl = 'https://cn.bing.com/dict/search?q=' + qWord;
        const lemmaTag = (info.lemma && info.lemma.toLowerCase() !== hwActivePeek.displayWord.toLowerCase())
          ? ('<span style="font-size:12px;color:var(--muted);">原形 ' + esc(info.lemma) + '</span>')
          : '';

        return '<div class="rd-peek-card is-inline" id="hwInlinePeekCard">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
            '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
              '<strong style="font-family:var(--font-serif);font-size:19px;color:var(--ink);">' + esc(hwActivePeek.displayWord) + '</strong>' +
              lemmaTag +
              (info.ipa ? '<span style="font-size:12.5px;color:var(--muted);">' + esc(info.ipa) + '</span>' : '') +
              (info.pos ? '<span class="pill pill-cobalt" style="padding:1px 7px;font-size:11px;">' + esc(info.pos) + '</span>' : '') +
              '<button type="button" class="btn btn-sm" data-speak="' + esc(hwActivePeek.displayWord) + '" style="min-height:26px;padding:2px 8px;font-size:12px;">🔊</button>' +
            '</div>' +
            '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">' +
              '<span style="font-size:11.5px;color:var(--muted);font-weight:700;">' + esc(hwActivePeek.loadingAi ? '⏳ AI 语境解析中...' : (info.source || '词典释义')) + '</span>' +
              '<button type="button" class="rd-act-btn" id="btnHwPeekRetry">🔄 重查</button>' +
              '<button type="button" class="qs-btn' + (staged ? ' active-nb' : '') + '" id="btnHwPeekStage">' + (staged ? '✓ 已存右侧' : '📓 暂存右侧') + '</button>' +
              '<button type="button" class="rd-act-btn" id="btnHwPeekClose">×</button>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:15px;font-weight:800;color:var(--ink);margin-bottom:5px;">' +
            esc(info.meaning || '暂无离线释义，可点下方词典直查或右侧手动记录') +
          '</div>' +
          (info.contextExplain ? '<div style="font-size:13px;line-height:1.55;color:#1d1d1f;background:var(--cobalt-soft);border:1px solid var(--cobalt-bd);border-radius:10px;padding:7px 10px;margin:6px 0 7px;"><strong style="color:var(--cobalt);">📍 在本句中：</strong>' + esc(info.contextExplain) + '</div>' : '') +
          (info.commonMeanings ? '<div style="font-size:13px;color:var(--ink-2);margin-bottom:4px;">📚 <strong>其他常见义项：</strong>' + esc(info.commonMeanings) + '</div>' : '') +
          (info.collocation ? '<div style="font-size:13px;color:var(--cobalt);font-weight:700;margin-bottom:4px;">🔗 <strong>雅思搭配：</strong>' + esc(info.collocation) + '</div>' : '') +
          (info.memoryTip ? '<div style="font-size:12.5px;color:var(--ink-2);margin-bottom:5px;">💡 ' + esc(info.memoryTip) + '</div>' : '') +
          '<div style="margin-top:6px;display:flex;gap:12px;flex-wrap:wrap;font-size:12px;font-weight:700;">' +
            '<a href="' + youdaoUrl + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">有道词典 ↗</a>' +
            '<a href="' + eudicUrl + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">欧路词典 ↗</a>' +
            '<a href="' + bingUrl + '" target="_blank" rel="noopener" style="color:var(--cobalt);text-decoration:none;">必应词典 ↗</a>' +
          '</div>' +
        '</div>';
      }

      function playHomeworkParagraph(paraKey, sents, btn) {
        if (hwPlayingParaKey === paraKey) {
          stopAudioPlayback();
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        stopAudioPlayback();
        if (!Array.isArray(sents) || !sents.length) return;
        const myRun = ++hwSeqRunId;
        hwPlayingParaKey = paraKey;
        if (btn) btn.textContent = '⏹ 停止本段';

        let idx = 0;
        const playNext = () => {
          if (myRun !== hwSeqRunId || hwPlayingParaKey !== paraKey) return;
          if (idx >= sents.length) {
            hwPlayingParaKey = '';
            renderKeepScroll(() => renderHomeworkView());
            return;
          }
          const txt = sents[idx++].en;
          if (window.IeltsAudio && typeof window.IeltsAudio.play === 'function') {
            window.IeltsAudio.play(txt, {
              rate: 1.0,
              accent: 'en-GB',
              skipLabelSwap: true,
              onNotify: showToast,
              onEnd: () => {
                if (myRun === hwSeqRunId && hwPlayingParaKey === paraKey) {
                  setTimeout(playNext, 260);
                }
              }
            });
          }
        };
        playNext();
      }

      function xmlEsc(s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');
      }

      const ZIP_CRC_TABLE = (() => {
        const t = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
          let c = n;
          for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
          t[n] = c >>> 0;
        }
        return t;
      })();

      function crc32Bytes(u8) {
        let c = 0xffffffff;
        for (let i = 0; i < u8.length; i++) c = ZIP_CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
        return (c ^ 0xffffffff) >>> 0;
      }

      function buildStoreZipBlob(entries, mimeType) {
        const enc = new TextEncoder();
        const locals = [];
        const centrals = [];
        let offset = 0;
        for (const ent of entries) {
          const nameBytes = enc.encode(ent.name);
          const dataBytes = enc.encode(ent.text);
          const crc = crc32Bytes(dataBytes);

          const lf = new Uint8Array(30 + nameBytes.length);
          const lv = new DataView(lf.buffer);
          lv.setUint32(0, 0x04034b50, true);
          lv.setUint16(4, 20, true);
          lv.setUint16(6, 0x0800, true);
          lv.setUint16(8, 0, true);
          lv.setUint32(14, crc, true);
          lv.setUint32(18, dataBytes.length, true);
          lv.setUint32(22, dataBytes.length, true);
          lv.setUint16(26, nameBytes.length, true);
          lf.set(nameBytes, 30);
          locals.push(lf, dataBytes);

          const cf = new Uint8Array(46 + nameBytes.length);
          const cv = new DataView(cf.buffer);
          cv.setUint32(0, 0x02014b50, true);
          cv.setUint16(4, 20, true);
          cv.setUint16(6, 20, true);
          cv.setUint16(8, 0x0800, true);
          cv.setUint16(10, 0, true);
          cv.setUint32(16, crc, true);
          cv.setUint32(20, dataBytes.length, true);
          cv.setUint32(24, dataBytes.length, true);
          cv.setUint16(28, nameBytes.length, true);
          cv.setUint32(42, offset, true);
          cf.set(nameBytes, 46);
          centrals.push(cf);

          offset += lf.length + dataBytes.length;
        }
        const centralSize = centrals.reduce((s, a) => s + a.length, 0);
        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(8, entries.length, true);
        ev.setUint16(10, entries.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);
        return new Blob([...locals, ...centrals, eocd], { type: mimeType });
      }

      function buildPassageDocxBlob(hw, psg) {
        const hwState = getHwState();
        const transMap = (hwState.sentTrans && hwState.sentTrans[hw.id]) ? hwState.sentTrans[hw.id] : {};
        const headerLine = psg.code + '——' + psg.title;
        const parasXml = [];
        parasXml.push(
          '<w:p><w:pPr><w:spacing w:after="240"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t xml:space="preserve">' +
          xmlEsc(headerLine) + '</w:t></w:r></w:p>'
        );
        for (const para of (psg.paragraphs || [])) {
          for (const s of (para.sentences || [])) {
            parasXml.push(
              '<w:p><w:pPr><w:spacing w:before="120" w:after="60"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
              xmlEsc(s.en) + '</w:t></w:r></w:p>'
            );
            const tVal = String(transMap[s.id] || '').trim();
            if (tVal) {
              for (const tLine of tVal.split(/\\r?\\n/)) {
                parasXml.push(
                  '<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
                  xmlEsc(tLine) + '</w:t></w:r></w:p>'
                );
              }
            }
          }
        }
        const docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          parasXml.join('') +
          '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>' +
          '</w:body></w:document>';
        const ctXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
          '</Types>';
        const relsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
          '</Relationships>';
        return buildStoreZipBlob([
          { name: '[Content_Types].xml', text: ctXml },
          { name: '_rels/.rels', text: relsXml },
          { name: 'word/document.xml', text: docXml }
        ], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      }

      function openPassagePdfPrint(hw, psg) {
        const hwState = getHwState();
        const transMap = (hwState.sentTrans && hwState.sentTrans[hw.id]) ? hwState.sentTrans[hw.id] : {};
        const headerLine = psg.code + '——' + psg.title;
        const blocks = [];
        for (const para of (psg.paragraphs || [])) {
          for (const s of (para.sentences || [])) {
            const tVal = String(transMap[s.id] || '').trim();
            blocks.push(
              '<div class="item"><p class="en">' + esc(s.en) + '</p>' +
              (tVal ? '<p class="zh">' + esc(tVal).replace(/\\n/g, '<br/>') + '</p>' : '') +
              '</div>'
            );
          }
        }
        const win = window.open('', '_blank');
        if (!win) { showToast('请允许弹出窗口以导出 PDF'); return; }
        win.document.write(
          '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>' + esc(headerLine) + '<\\/title>' +
          '<style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:760px;margin:28px auto;padding:0 20px;color:#111;line-height:1.65;}' +
          'h1{font-size:20px;margin:0 0 18px;border-bottom:1px solid #ddd;padding-bottom:8px;}' +
          '.item{margin-bottom:14px;page-break-inside:avoid;}' +
          '.en{font-family:Georgia,serif;font-size:14.5px;margin:0 0 4px;}' +
          '.zh{font-size:14px;color:#222;margin:0;}<\\/style><\\/head><body>' +
          '<h1>' + esc(headerLine) + '</h1>' + blocks.join('') + '<\\/body><\\/html>'
        );
        win.document.close();
        setTimeout(() => { win.focus(); win.print(); }, 250);
      }

      function countPassageStagedWords(hw, psg) {
        const hwState = getHwState();
        const caps = hwState.capturedWords[hw.id] || {};
        const seen = new Set();
        for (const para of (psg.paragraphs || [])) {
          const pk = psg.code + '::' + para.para;
          for (const cw of (caps[pk] || [])) {
            const lk = String(cw.word || '').toLowerCase().trim();
            if (lk) seen.add(lk);
          }
        }
        return seen.size;
      }

      function renderHomeworkView() {
        const container = document.getElementById('homeworkBody');
        if (!container) return;
        const list = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.assignments)) ? HOMEWORK_DATA.assignments : [];
        if (!list.length) {
          container.innerHTML = '<div class="card"><div style="color:var(--muted);">正在加载课后作业数据...</div></div>';
          return;
        }
        const hw = getActiveHomework();
        const hwState = getHwState();
        const prog = getHomeworkProgress(hw);
        const isLocked = prog.totalParas > 0 && prog.doneParas < prog.totalParas;
        const pct = prog.totalParas ? Math.round((prog.doneParas / prog.totalParas) * 100) : 0;

        if (hwPassageIdx >= (hw.passages || []).length) hwPassageIdx = 0;
        const psg = hw.passages[hwPassageIdx];
        const donePMap = hwState.doneParas[hw.id] || {};
        const doneSMap = hwState.doneSents[hw.id] || {};
        const notesMap = hwState.notes[hw.id] || {};
        const transMap = hwState.sentTrans[hw.id] || {};
        const capsMap = hwState.capturedWords[hw.id] || {};
        const stagedCnt = countPassageStagedWords(hw, psg);

        let html = '';
        html += '<div class="card">' +
          '<div class="sec-head">' +
            '<div>' +
              '<span class="pill pill-cobalt">' + esc(hw.course) + ' · ' + esc(hw.date) + '</span>' +
              '<h2 class="sec-title" style="margin-top:6px;">' + esc(hw.title) + '</h2>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm" id="btnHwExportDocx">📄 导出 Word</button>' +
              '<button type="button" class="btn btn-sm" id="btnHwExportPdf">🖨️ 导出 PDF</button>' +
            '</div>' +
          '</div>' +
          '<div class="hw-lock-bar' + (isLocked ? '' : ' unlocked') + '">' +
            '<div style="font-size:12.5px;font-weight:800;color:' + (isLocked ? 'var(--amber)' : 'var(--emerald)') + ';">' +
              (isLocked
                ? '🔒 未完成 ' + prog.doneParas + '/' + prog.totalParas + ' 段，完成前不可更换作业'
                : '✅ 本次作业已通关，可切换下一份作业') +
            '</div>' +
            '<select id="hwSelect" class="hw-select"' + (isLocked ? ' disabled' : '') + '>' +
              list.map(a => '<option value="' + esc(a.id) + '"' + (a.id === hw.id ? ' selected' : '') + '>' + esc(a.date + ' · ' + a.course) + '</option>').join('') +
            '</select>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted);margin-top:8px;">' +
            '<span>已完成 ' + prog.doneParas + ' / ' + prog.totalParas + ' 段 · ' + prog.doneSents + ' / ' + prog.totalSents + ' 句</span>' +
            '<strong>' + pct + '%</strong>' +
          '</div>' +
          '<div class="hw-prog-track"><div class="hw-prog-fill" style="width:' + pct + '%;"></div></div>' +
        '</div>';

        // Passage tabs + Paragraph selection + Reading mode + Batch Enroll
        html += '<div class="card">' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;">' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              hw.passages.map((p, idx) => {
                const pDone = (p.paragraphs || []).filter(pr => donePMap[p.code + '::' + pr.para]).length;
                const pTot = (p.paragraphs || []).length;
                return '<button type="button" class="chip' + (idx === hwPassageIdx ? ' active' : '') + '" data-hwpassage="' + idx + '">' +
                  esc(p.code) + ' · ' + esc(p.title) + ' ' + pDone + '/' + pTot + '</button>';
              }).join('') +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
              [
                ['bare', '🎯 裸读口译'],
                ['syntax', '🔬 主干拆解'],
                ['full', '📖 全显对照']
              ].map(([mKey, mLbl]) => '<button type="button" class="chip' + (hwMode === mKey ? ' active' : '') + '" data-hwmode="' + mKey + '">' + mLbl + '</button>').join('') +
              '<button type="button" class="btn btn-sm btn-emerald" id="btnHwBatchEnrollRv">📗 整篇生词录入阅读生词本 ' + stagedCnt + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="hw-para-chips">' +
            '<span style="font-size:12px;font-weight:800;color:var(--muted);">选段：</span>' +
            '<button type="button" class="hw-para-chip' + (hwFilterMode === 'all' ? ' active' : '') + '" data-hwfilter="all">全部</button>' +
            '<button type="button" class="hw-para-chip' + (hwFilterMode === 'todo' ? ' active' : '') + '" data-hwfilter="todo">未完成</button>' +
            psg.paragraphs.map(pr => {
              const pk = psg.code + '::' + pr.para;
              const isD = Boolean(donePMap[pk]);
              const isSel = hwFilterMode === 'custom' && hwSelectedParas.has(pk);
              return '<button type="button" class="hw-para-chip' + (isSel ? ' active' : '') + (isD ? ' done' : '') + '" data-hwparapick="' + esc(pk) + '">' +
                (isD ? '✓ ' : '') + esc(pr.para) + '段</button>';
            }).join('') +
          '</div>' +
        '</div>';

        const visibleParas = (psg.paragraphs || []).filter(pr => {
          const pk = psg.code + '::' + pr.para;
          if (hwFilterMode === 'todo') return !donePMap[pk];
          if (hwFilterMode === 'custom') return hwSelectedParas.has(pk);
          return true;
        });

        if (!visibleParas.length) {
          html += '<div class="card" style="text-align:center;color:var(--emerald);font-weight:700;">🎉 当前筛选段落已全部完成</div>';
        }

        for (const para of visibleParas) {
          const pk = psg.code + '::' + para.para;
          const isParaDone = Boolean(donePMap[pk]);
          const isPlayingThis = hwPlayingParaKey === pk;
          const capList = Array.isArray(capsMap[pk]) ? capsMap[pk] : [];
          const noteVal = String(notesMap[pk] || '');

          html += '<div class="hw-para-card' + (isParaDone ? ' is-done' : '') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-bottom:8px;border-bottom:1px solid var(--border);">' +
              '<div>' +
                '<span class="pill ' + (isParaDone ? 'pill-emerald' : 'pill-cobalt') + '">第 ' + esc(para.para) + ' 段 · ' + (para.sentences || []).length + ' 句</span>' +
                (para.paraSummary ? '<div style="font-size:12.5px;color:var(--muted);margin-top:4px;">' + esc(para.paraSummary) + '</div>' : '') +
              '</div>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button type="button" class="btn btn-sm" data-hwplaypara="' + esc(pk) + '">' + (isPlayingThis ? '⏹ 停止本段' : '🔊 朗读本段') + '</button>' +
                '<button type="button" class="btn btn-sm ' + (isParaDone ? 'btn-emerald' : 'btn-primary') + '" data-hwdonepara="' + esc(pk) + '">' + (isParaDone ? '✅ 本段已通关' : '✓ 标为本段通关') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="hw-para-grid">' +
              '<div>';

          (para.sentences || []).forEach((s, sIdx) => {
            const sDone = Boolean(doneSMap[s.id]);
            const showSyntax = hwMode === 'syntax' || hwMode === 'full';
            const showZh = hwMode === 'full' || hwRevealedZh.has(s.id);
            const sentTransVal = String(transMap[s.id] || '');
            const activeTokIdx = (hwActivePeek && hwActivePeek.sentId === s.id && Number.isFinite(hwActivePeek.tokenIdx))
              ? hwActivePeek.tokenIdx
              : -1;
            const enMarkup = (showSyntax && s.syntaxHtml)
              ? tokenizeTextNodes(s.syntaxHtml, true, activeTokIdx)
              : tokenizeTextNodes(s.en, false, activeTokIdx);

            html += '<div class="hw-sent-card' + (sDone ? ' is-done' : '') + '" data-hwpk="' + esc(pk) + '" data-hwsidx="' + sIdx + '">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<div style="display:flex;gap:5px;align-items:center;">' +
                  '<span class="pill" style="font-size:11px;">' + esc(para.para) + (sIdx + 1) + '</span>' +
                  (s.isHard ? '<span class="pill pill-amber" style="font-size:11px;">长难句</span>' : '') +
                '</div>' +
                '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                  '<button type="button" class="btn btn-sm" data-speak="' + esc(s.en) + '">🔊 朗读</button>' +
                  '<button type="button" class="btn btn-sm" data-hwslow="' + esc(s.en) + '">🐢 0.85x</button>' +
                  '<button type="button" class="btn btn-sm ' + (sDone ? 'btn-emerald' : '') + '" data-hwdonesent="' + esc(s.id) + '">' + (sDone ? '✓ 已口译' : '标为已口译') + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="hw-sent-en">' + enMarkup + '</div>' +
              renderHwInlinePeekCard(hw.id, pk, s);

            if (showSyntax && s.syntaxPlain) {
              html += '<div class="hw-syntax-plain">🔎 ' + esc(s.syntaxPlain) + '</div>';
            }
            if (showSyntax && s.grammarNote) {
              html += '<div class="hw-grammar-note">📐 ' + esc(s.grammarNote) + '</div>';
            }
            if ((showSyntax || hwMode === 'full') && s.oralTip) {
              html += '<div class="hw-oral-tip">🗣️ ' + esc(s.oralTip) + '</div>';
            }

            html += '<div style="margin-top:8px;">' +
              '<div style="font-size:12px;font-weight:700;color:var(--ink-2);margin-bottom:4px;">✍️ 翻译记录</div>' +
              '<textarea class="hw-textarea hw-sent-trans" data-hwsenttrans="' + esc(s.id) + '" placeholder="输入本句翻译...">' + esc(sentTransVal) + '</textarea>' +
            '</div>';

            if (showZh) {
              html += '<div class="hw-zh-box" data-hwzh="' + esc(s.id) + '" style="cursor:pointer;">🇨🇳 ' + esc(s.zh || '') + '</div>';
            } else {
              html += '<button type="button" class="hw-zh-toggle" data-hwzh="' + esc(s.id) + '">👀 核对参考译文</button>';
            }
            html += '</div>';
          });

          html += '</div>' +
            '<aside class="hw-side-box">' +
              '<div style="font-size:13px;font-weight:800;margin-bottom:8px;">📓 ' + esc(para.para) + '段生词</div>' +
              '<div style="display:flex;gap:5px;margin-bottom:8px;">' +
                '<input type="text" class="input-sm" id="hwManWord_' + esc(pk) + '" placeholder="单词" style="flex:1 1 85px;min-width:0;" />' +
                '<input type="text" class="input-sm" id="hwManZh_' + esc(pk) + '" placeholder="中文释义" style="flex:1 1 100px;min-width:0;" />' +
                '<button type="button" class="btn btn-sm btn-primary" data-hwaddman="' + esc(pk) + '">+</button>' +
              '</div>';

          if (capList.length) {
            html += capList.map((cw, ci) => (
              '<div class="hw-cap-item">' +
                '<div style="min-width:0;">' +
                  '<strong>' + esc(cw.word) + '</strong> ' +
                  (cw.ipa ? '<span style="font-size:11px;color:var(--muted);">' + esc(cw.ipa) + '</span> ' : '') +
                  '<button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-speak="' + esc(cw.word) + '">🔊</button>' +
                  '<div style="font-size:12px;color:var(--ink-2);">' + esc(cw.meaning || '') + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-sm" style="padding:2px 6px;" data-hwdelcap="' + esc(pk) + '|' + ci + '">×</button>' +
              '</div>'
            )).join('');
          } else {
            html += '<div style="font-size:12px;color:var(--muted);padding:4px 0;">暂未收录生词</div>';
          }

          html += '<div style="margin-top:8px;">' +
            '<div style="font-size:12px;font-weight:700;margin-bottom:4px;">✍️ 段落备忘</div>' +
            '<textarea class="hw-textarea" data-hwnote="' + esc(pk) + '" placeholder="记录重点或卡壳处...">' + esc(noteVal) + '</textarea>' +
          '</div>' +
          '</aside>' +
          '</div>' +
          '</div>';
        }

        if (stagedCnt > 0) {
          html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<span style="font-size:13px;font-weight:700;color:var(--ink);">本篇已暂存 ' + stagedCnt + ' 个生词</span>' +
            '<button type="button" class="btn btn-emerald" id="btnHwBatchEnrollRvFooter">📗 整篇生词录入阅读生词本</button>' +
          '</div>';
        }

        container.innerHTML = html;
      }

      function renderAll() {
        document.querySelectorAll('.view-tab[data-view]').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-view') === activeView);
        });
        document.getElementById('viewToday').classList.toggle('hidden', activeView !== 'today');
        document.getElementById('viewHomework').classList.toggle('hidden', activeView !== 'homework');
        document.getElementById('viewSchedule').classList.toggle('hidden', activeView !== 'schedule');
        document.getElementById('viewLibrary').classList.toggle('hidden', activeView !== 'library');

        if (activeView === 'today') {
          renderTodayHeader();
          renderChecklist();
          renderTodayWorkbench();
        } else if (activeView === 'homework') {
          renderHomeworkView();
        } else if (activeView === 'schedule') {
          renderScheduleView();
        } else {
          renderLibraryView();
        }
      }

      function applyWlPassWithUndo(tid, label) {
        const sp = fullState.dailyCheckin.wangluStage || '1.0';
        if (!fullState.dailyCheckin.wanglu[tid]) fullState.dailyCheckin.wanglu[tid] = {};
        const prevScore = fullState.dailyCheckin.wanglu[tid][sp];
        fullState.dailyCheckin.wanglu[tid][sp] = 95;
        wlConfirmPassId = '';
        clearTimeout(wlConfirmTimer);
        wlEditingTestId = '';
        wlRecentPassed = [
          { id: tid, label: label || tid, stage: sp, prevScore },
          ...wlRecentPassed.filter(x => !(x.id === tid && x.stage === sp))
        ].slice(0, 6);
        saveAndSync();
        renderKeepScroll();
        showToast('✅ 已标记达 90%+', () => undoWlPass(tid, sp));
      }

      function undoWlPass(tid, stageOverride) {
        const sp = stageOverride || fullState.dailyCheckin.wangluStage || '1.0';
        const rec = wlRecentPassed.find(x => x.id === tid && x.stage === sp);
        if (!fullState.dailyCheckin.wanglu[tid]) fullState.dailyCheckin.wanglu[tid] = {};
        if (rec && rec.prevScore !== undefined && rec.prevScore !== null && rec.prevScore !== '') {
          fullState.dailyCheckin.wanglu[tid][sp] = rec.prevScore;
        } else {
          delete fullState.dailyCheckin.wanglu[tid][sp];
        }
        wlRecentPassed = wlRecentPassed.filter(x => !(x.id === tid && x.stage === sp));
        saveAndSync();
        renderKeepScroll();
      }

      document.addEventListener('toggle', e => {
        const det = e.target;
        if (!det || !det.matches || !det.matches('details[data-wldetails]')) return;
        const key = det.getAttribute('data-wldetails');
        if (key === 'map') wlMapOpen = det.open;
        else if (key === 'guide') wlGuideOpen = det.open;
        else if (key === 'syn') wlSynOpen = det.open;
        else if (key && key.startsWith('ch:')) {
          const chId = key.slice(3);
          if (det.open) wlOpenChapters.add(chId);
          else wlOpenChapters.delete(chId);
        }
      }, true);

      // Event Delegation
      document.addEventListener('click', e => {
        if (e.target.closest('#btnToastUndo')) {
          const fn = toastUndoFn;
          toastUndoFn = null;
          clearTimeout(toastTimer);
          const el = document.getElementById('toastEl');
          if (el) el.classList.add('hidden');
          if (fn) {
            fn();
            showToast('已撤回操作');
          }
          return;
        }
        const viewBtn = e.target.closest('.view-tab[data-view]');
        if (viewBtn) {
          stopAudioPlayback();
          hwActivePeek = null;
          activeView = viewBtn.getAttribute('data-view');
          renderAll();
          return;
        }
        // Homework inline word lookup card & controls
        if (e.target.closest('#btnHwPeekClose')) {
          closeHwPeek();
          return;
        }
        if (e.target.closest('#btnHwPeekRetry')) {
          if (hwActivePeek) {
            openHwInlinePeek(hwActivePeek.displayWord, hwActivePeek.paraKey, hwActivePeek.sentIdx, { forceRefresh: true, tokenIdx: hwActivePeek.tokenIdx });
          }
          return;
        }
        if (e.target.closest('#btnHwPeekStage')) {
          if (!hwActivePeek) return;
          const hw = getActiveHomework();
          if (!hw) return;
          const info = hwActivePeek.info || {};
          const wSave = String(info.lemma || info.word || hwActivePeek.displayWord || '').trim();
          const added = toggleWordInParaNotebook(hw.id, hwActivePeek.paraKey, {
            word: wSave,
            ipa: info.ipa || '',
            pos: info.pos || '',
            meaning: info.meaning || ''
          });
          saveAndSync();
          renderKeepScroll(() => renderHomeworkView());
          showToast(added ? '📓 已暂存到右侧段落生词' : '已从右侧段落生词移除');
          return;
        }
        const hwWordEl = e.target.closest('.hw-word[data-hwword]');
        if (hwWordEl) {
          e.stopPropagation();
          const cardEl = hwWordEl.closest('.hw-sent-card[data-hwpk]');
          if (cardEl) {
            const pk = cardEl.getAttribute('data-hwpk');
            const sIdx = Number(cardEl.getAttribute('data-hwsidx') || 0);
            const tIdx = Number(hwWordEl.getAttribute('data-hwidx'));
            if (hwActivePeek && hwActivePeek.paraKey === pk && hwActivePeek.sentIdx === sIdx && hwActivePeek.tokenIdx === tIdx) {
              closeHwPeek();
              return;
            }
            openHwInlinePeek(
              hwWordEl.getAttribute('data-hwword'),
              pk,
              sIdx,
              { tokenIdx: Number.isFinite(tIdx) ? tIdx : -1 }
            );
          }
          return;
        }
        if (hwActivePeek && e.target.closest('.hw-sent-en')) {
          closeHwPeek();
          return;
        }
        const hwPsgBtn = e.target.closest('[data-hwpassage]');
        if (hwPsgBtn) {
          stopAudioPlayback();
          hwActivePeek = null;
          hwPassageIdx = Number(hwPsgBtn.getAttribute('data-hwpassage') || 0);
          hwFilterMode = 'all';
          hwSelectedParas.clear();
          renderHomeworkView();
          return;
        }
        const hwModeBtn = e.target.closest('[data-hwmode]');
        if (hwModeBtn) {
          hwMode = hwModeBtn.getAttribute('data-hwmode') || 'bare';
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwFilterBtn = e.target.closest('[data-hwfilter]');
        if (hwFilterBtn) {
          hwFilterMode = hwFilterBtn.getAttribute('data-hwfilter') || 'all';
          if (hwFilterMode !== 'custom') hwSelectedParas.clear();
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwParaPickBtn = e.target.closest('[data-hwparapick]');
        if (hwParaPickBtn) {
          const pk = hwParaPickBtn.getAttribute('data-hwparapick');
          if (hwSelectedParas.has(pk)) hwSelectedParas.delete(pk);
          else hwSelectedParas.add(pk);
          hwFilterMode = hwSelectedParas.size > 0 ? 'custom' : 'all';
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwSlowBtn = e.target.closest('[data-hwslow]');
        if (hwSlowBtn) {
          speakEn(hwSlowBtn.getAttribute('data-hwslow'), 0.85, hwSlowBtn);
          return;
        }
        const hwZhBtn = e.target.closest('[data-hwzh]');
        if (hwZhBtn) {
          const sid = hwZhBtn.getAttribute('data-hwzh');
          if (hwRevealedZh.has(sid)) hwRevealedZh.delete(sid);
          else hwRevealedZh.add(sid);
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwDoneSentBtn = e.target.closest('[data-hwdonesent]');
        if (hwDoneSentBtn) {
          const hw = getActiveHomework();
          if (!hw) return;
          const sid = hwDoneSentBtn.getAttribute('data-hwdonesent');
          const hwState = getHwState();
          if (!hwState.doneSents[hw.id]) hwState.doneSents[hw.id] = {};
          hwState.doneSents[hw.id][sid] = !hwState.doneSents[hw.id][sid];
          saveAndSync();
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwDoneParaBtn = e.target.closest('[data-hwdonepara]');
        if (hwDoneParaBtn) {
          const hw = getActiveHomework();
          if (!hw) return;
          const pk = hwDoneParaBtn.getAttribute('data-hwdonepara');
          const hwState = getHwState();
          if (!hwState.doneParas[hw.id]) hwState.doneParas[hw.id] = {};
          hwState.doneParas[hw.id][pk] = !hwState.doneParas[hw.id][pk];
          const prog = getHomeworkProgress(hw);
          if (prog.isDone) {
            hwState.completedHomeworks[hw.id] = true;
            if (hw.date) getLog(hw.date).hwDone = true;
            showToast('🎉 太棒了！全部段落已通关，已自动勾选今日作业打卡并解锁切换');
          }
          saveAndSync();
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwPlayParaBtn = e.target.closest('[data-hwplaypara]');
        if (hwPlayParaBtn) {
          const pk = hwPlayParaBtn.getAttribute('data-hwplaypara');
          const hw = getActiveHomework();
          const psg = hw && hw.passages ? hw.passages[hwPassageIdx] : null;
          const para = psg && psg.paragraphs ? psg.paragraphs.find(p => (psg.code + '::' + p.para) === pk) : null;
          if (para) playHomeworkParagraph(pk, para.sentences || [], hwPlayParaBtn);
          return;
        }
        const hwAddManBtn = e.target.closest('[data-hwaddman]');
        if (hwAddManBtn) {
          const pk = hwAddManBtn.getAttribute('data-hwaddman');
          const hw = getActiveHomework();
          if (!hw) return;
          const wInp = document.getElementById('hwManWord_' + pk);
          const zInp = document.getElementById('hwManZh_' + pk);
          const wVal = wInp ? wInp.value.trim() : '';
          const zVal = zInp ? zInp.value.trim() : '';
          if (!wVal) { showToast('请输入英文单词'); return; }
          const dictInfo = lookupHwWord(wVal, []);
          const entry = {
            word: wVal,
            ipa: dictInfo.ipa || '',
            pos: dictInfo.pos || '',
            meaning: zVal || dictInfo.meaning || ''
          };
          if (!isWordInParaNotebook(hw.id, pk, wVal)) {
            toggleWordInParaNotebook(hw.id, pk, entry);
          }
          saveAndSync();
          renderKeepScroll(() => renderHomeworkView());
          showToast('📓 已暂存「' + wVal + '」到右侧生词');
          return;
        }
        if (e.target.closest('#btnHwBatchEnrollRv') || e.target.closest('#btnHwBatchEnrollRvFooter')) {
          const hw = getActiveHomework();
          const psg = hw && hw.passages ? hw.passages[hwPassageIdx] : null;
          if (!hw || !psg) return;
          const hwState = getHwState();
          const caps = hwState.capturedWords[hw.id] || {};
          let newCnt = 0;
          let totalCnt = 0;
          for (const para of (psg.paragraphs || [])) {
            const pk = psg.code + '::' + para.para;
            for (const cw of (caps[pk] || [])) {
              totalCnt++;
              if (addWordToReadingVocabFromHw(cw, psg.code + ' ' + para.para + '段')) {
                newCnt++;
              }
            }
          }
          if (!totalCnt) {
            showToast('本篇暂未记录生词');
            return;
          }
          saveAndSync({ readingVocab: true });
          showToast(newCnt > 0 ? ('📗 已录入 ' + newCnt + ' 个新词到阅读生词本') : '本篇生词均已在阅读生词本中');
          return;
        }
        const hwDelCapBtn = e.target.closest('[data-hwdelcap]');
        if (hwDelCapBtn) {
          const [pk, idxStr] = hwDelCapBtn.getAttribute('data-hwdelcap').split('|');
          const hw = getActiveHomework();
          const hwState = getHwState();
          const list = hw && hwState.capturedWords[hw.id] && hwState.capturedWords[hw.id][pk];
          if (Array.isArray(list)) {
            list.splice(Number(idxStr), 1);
            saveAndSync();
            renderKeepScroll(() => renderHomeworkView());
            showToast('已删除该生词');
          }
          return;
        }
        if (e.target.closest('#btnHwExportDocx')) {
          const hw = getActiveHomework();
          const psg = hw && hw.passages ? hw.passages[hwPassageIdx] : null;
          if (!hw || !psg) return;
          const blob = buildPassageDocxBlob(hw, psg);
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = psg.code + '——' + psg.title + '.docx';
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
          showToast('📄 已导出 Word');
          return;
        }
        if (e.target.closest('#btnHwExportPdf')) {
          const hw = getActiveHomework();
          const psg = hw && hw.passages ? hw.passages[hwPassageIdx] : null;
          if (!hw || !psg) return;
          openPassagePdfPrint(hw, psg);
          return;
        }
        const libBtn = e.target.closest('[data-libsubj]');
        if (libBtn) {
          stopAudioPlayback();
          activeLibSubj = libBtn.getAttribute('data-libsubj');
          renderLibraryView();
          return;
        }
        const subjBtn = e.target.closest('#extraSubjPicker [data-subj]');
        if (subjBtn) {
          getLog(activeDate).chosenSubject = subjBtn.getAttribute('data-subj');
          saveAndSync();
          renderKeepScroll();
          return;
        }
        const toggleLogBtn = e.target.closest('[data-toggle-log]');
        if (toggleLogBtn) {
          const key = toggleLogBtn.getAttribute('data-toggle-log');
          const log = getLog(activeDate);
          log[key] = !log[key];
          saveAndSync();
          renderChecklist();
          return;
        }
        const speakBtn = e.target.closest('[data-speak]');
        if (speakBtn) {
          speakEn(speakBtn.getAttribute('data-speak'), 1.0, speakBtn);
          return;
        }
        const wlStageBtn = e.target.closest('[data-wlstage]');
        if (wlStageBtn) {
          fullState.dailyCheckin.wangluStage = wlStageBtn.getAttribute('data-wlstage');
          wlEditingTestId = '';
          wlConfirmPassId = '';
          saveAndSync();
          renderKeepScroll();
          return;
        }
        if (e.target.closest('[data-wlcancelpass]')) {
          wlConfirmPassId = '';
          clearTimeout(wlConfirmTimer);
          renderKeepScroll();
          return;
        }
        const wlPassDirectBtn = e.target.closest('[data-wlpass-direct]');
        if (wlPassDirectBtn) {
          applyWlPassWithUndo(
            wlPassDirectBtn.getAttribute('data-wlpass-direct'),
            wlPassDirectBtn.getAttribute('data-wllabel')
          );
          return;
        }
        const wlPassBtn = e.target.closest('[data-wlpass]');
        if (wlPassBtn) {
          const tid = wlPassBtn.getAttribute('data-wlpass');
          const lbl = wlPassBtn.getAttribute('data-wllabel');
          if (wlConfirmPassId !== tid) {
            wlConfirmPassId = tid;
            clearTimeout(wlConfirmTimer);
            wlConfirmTimer = setTimeout(() => {
              if (wlConfirmPassId === tid) {
                wlConfirmPassId = '';
                renderKeepScroll();
              }
            }, 3500);
            renderKeepScroll();
            return;
          }
          applyWlPassWithUndo(tid, lbl);
          return;
        }
        const wlUndoBtn = e.target.closest('[data-wlundo]');
        if (wlUndoBtn) {
          undoWlPass(wlUndoBtn.getAttribute('data-wlundo'));
          showToast('已撤回该关过关状态');
          return;
        }
        const wlEditBtn = e.target.closest('[data-wledit]');
        if (wlEditBtn) {
          const tid = wlEditBtn.getAttribute('data-wledit');
          wlEditingTestId = (wlEditingTestId === tid) ? '' : tid;
          wlConfirmPassId = '';
          renderKeepScroll();
          if (wlEditingTestId) {
            setTimeout(() => {
              const inp = document.getElementById('inpWlSingleScore');
              if (inp) inp.focus();
            }, 20);
          }
          return;
        }
        const wlSaveBtn = e.target.closest('[data-wlsave]');
        if (wlSaveBtn) {
          const tid = wlSaveBtn.getAttribute('data-wlsave');
          const sp = fullState.dailyCheckin.wangluStage || '1.0';
          const inp = document.getElementById('inpWlSingleScore');
          const raw = inp ? inp.value.trim() : '';
          if (!fullState.dailyCheckin.wanglu[tid]) fullState.dailyCheckin.wanglu[tid] = {};
          if (raw === '') delete fullState.dailyCheckin.wanglu[tid][sp];
          else fullState.dailyCheckin.wanglu[tid][sp] = Math.max(0, Math.min(100, Number(raw) || 0));
          wlEditingTestId = '';
          saveAndSync();
          renderKeepScroll();
          return;
        }
        const wlClearBtn = e.target.closest('[data-wlclear]');
        if (wlClearBtn) {
          const tid = wlClearBtn.getAttribute('data-wlclear');
          const sp = fullState.dailyCheckin.wangluStage || '1.0';
          if (fullState.dailyCheckin.wanglu[tid]) delete fullState.dailyCheckin.wanglu[tid][sp];
          wlEditingTestId = '';
          saveAndSync();
          renderKeepScroll();
          showToast('已重置该关进度');
          return;
        }
        const wlTileBtn = e.target.closest('[data-wltile]');
        if (wlTileBtn) {
          const [chId, tid] = wlTileBtn.getAttribute('data-wltile').split(',');
          wlSelectedTileByCh[chId] = wlSelectedTileByCh[chId] === tid ? '' : tid;
          renderKeepScroll();
          return;
        }
        const wlTileSaveBtn = e.target.closest('[data-wltilesave]');
        if (wlTileSaveBtn) {
          const tid = wlTileSaveBtn.getAttribute('data-wltilesave');
          const sp = fullState.dailyCheckin.wangluStage || '1.0';
          const inp = document.getElementById('inpWlTileScore');
          const raw = inp ? inp.value.trim() : '';
          if (!fullState.dailyCheckin.wanglu[tid]) fullState.dailyCheckin.wanglu[tid] = {};
          if (raw === '') delete fullState.dailyCheckin.wanglu[tid][sp];
          else fullState.dailyCheckin.wanglu[tid][sp] = Math.max(0, Math.min(100, Number(raw) || 0));
          saveAndSync();
          renderKeepScroll();
          return;
        }
        if (e.target.closest('#btnWlToggleAll')) {
          wlShowAll = !wlShowAll;
          renderKeepScroll();
          return;
        }
        if (e.target.closest('#btnToggleWlQuiz')) {
          wlQuizExpanded = !wlQuizExpanded;
          renderKeepScroll();
          return;
        }
        const maskEl = e.target.closest('[data-reveal-self]');
        if (maskEl && (maskSpeaking || maskReading)) {
          const card = maskEl.closest('.study-item');
          if (card) card.classList.toggle('revealed');
          return;
        }
        const spBatchBtn = e.target.closest('[data-spbatch]');
        if (spBatchBtn) {
          fullState.dailyCheckin.speakingBatchSize = Number(spBatchBtn.getAttribute('data-spbatch'));
          saveAndSync();
          renderAll();
          return;
        }
        if (e.target.closest('#btnToggleMaskSp')) {
          maskSpeaking = !maskSpeaking;
          renderAll();
          return;
        }
        if (e.target.closest('#btnToggleMaskRd')) {
          maskReading = !maskReading;
          renderAll();
          return;
        }
        const r538Btn = e.target.closest('[data-r538tier]');
        if (r538Btn) {
          fullState.dailyCheckin.reading538Tier = r538Btn.getAttribute('data-r538tier');
          fullState.dailyCheckin.cursors.reading538 = 0;
          saveAndSync();
          renderAll();
          return;
        }
        const wTabBtn = e.target.closest('[data-wtab]');
        if (wTabBtn) {
          fullState.dailyCheckin.writingTab = wTabBtn.getAttribute('data-wtab');
          saveAndSync();
          renderAll();
          return;
        }
        const simonBtn = e.target.closest('[data-simonkind]');
        if (simonBtn) {
          fullState.dailyCheckin.simonKind = simonBtn.getAttribute('data-simonkind');
          saveAndSync();
          renderAll();
          return;
        }
        const advBtn = e.target.closest('[data-advance]');
        if (advBtn) {
          const [key, step, total, label] = advBtn.getAttribute('data-advance').split(',');
          advanceCursor(key, Number(step), Number(total), label);
          return;
        }
        const stepBtn = e.target.closest('[data-step]');
        if (stepBtn) {
          const [key, delta, total] = stepBtn.getAttribute('data-step').split(',');
          stepCursor(key, Number(delta), Number(total));
          return;
        }
        if (e.target.closest('#btnSaveSpeakingTopic')) {
          const inp = document.getElementById('inpSpeakingTopic');
          if (inp) {
            getLog(activeDate).speakingTopic = inp.value.trim();
            saveAndSync();
            showToast('✅ 已保存口语机经话题');
          }
          return;
        }
        if (e.target.closest('#btnAddWlMistakes')) {
          const inp = document.getElementById('inpWlMistakes');
          if (!inp) return;
          const words = inp.value.split(/[,，;；\\s\\n]+/).map(s => s.trim()).filter(Boolean);
          if (!words.length) return;
          const list = fullState.dailyCheckin.wangluMistakes;
          const existing = new Set(list.map(x => x.word.toLowerCase()));
          let added = 0;
          for (const w of words) {
            if (!existing.has(w.toLowerCase())) {
              list.push({ word: w, mastered: false, addedAt: Date.now() });
              existing.add(w.toLowerCase());
              added++;
            }
          }
          inp.value = '';
          saveAndSync();
          renderAll();
          showToast('已加入 ' + added + ' 个错词');
          return;
        }
        const delMis = e.target.closest('[data-delmistake]');
        if (delMis) {
          const idx = Number(delMis.getAttribute('data-delmistake'));
          fullState.dailyCheckin.wangluMistakes.splice(idx, 1);
          saveAndSync();
          renderAll();
          return;
        }
        const wlqSp = e.target.closest('[data-wlqsp]');
        if (wlqSp) {
          mistakeQuizSpeed = Number(wlqSp.getAttribute('data-wlqsp'));
          renderAll();
          const ansEl = document.getElementById('inpWlQuizAns');
          const playBtn = document.getElementById('btnPlayWlQuiz');
          if (ansEl) speakEn(ansEl.getAttribute('data-target'), mistakeQuizSpeed, playBtn);
          return;
        }
        const playQuizBtn = e.target.closest('#btnPlayWlQuiz');
        if (playQuizBtn) {
          const ansEl = document.getElementById('inpWlQuizAns');
          if (ansEl) speakEn(ansEl.getAttribute('data-target'), mistakeQuizSpeed, playQuizBtn);
          return;
        }
        if (e.target.closest('#btnSkipWlQuiz')) {
          mistakeQuizIdx++;
          renderAll();
          return;
        }
        if (e.target.closest('#btnCheckWlQuiz')) {
          const ansEl = document.getElementById('inpWlQuizAns');
          if (!ansEl) return;
          const target = String(ansEl.getAttribute('data-target') || '').trim();
          const user = ansEl.value.trim();
          if (user.toLowerCase() === target.toLowerCase()) {
            const m = fullState.dailyCheckin.wangluMistakes.find(x => !x.mastered && x.word.toLowerCase() === target.toLowerCase());
            if (m) m.mastered = true;
            saveAndSync();
            showToast('✅ 拼写正确！「' + target + '」已攻克');
            renderAll();
          } else {
            showToast('❌ 拼写有误，正确答案：' + target);
            speakEn(target, mistakeQuizSpeed, document.getElementById('btnPlayWlQuiz'));
          }
          return;
        }
        const jumpBtn = e.target.closest('[data-jumpdate]');
        if (jumpBtn) {
          stopAudioPlayback();
          activeDate = jumpBtn.getAttribute('data-jumpdate');
          activeView = 'today';
          renderAll();
          return;
        }
      });

      document.addEventListener('change', e => {
        if (e.target && e.target.id === 'hwSelect') {
          const curHw = getActiveHomework();
          const prog = getHomeworkProgress(curHw);
          if (curHw && prog.totalParas > 0 && prog.doneParas < prog.totalParas) {
            e.target.value = curHw.id;
            showToast('🔒 当前作业未完成，请先完成全部段落再切换');
            return;
          }
          getHwState().activeHomeworkId = e.target.value;
          hwPassageIdx = 0;
          hwFilterMode = 'all';
          hwSelectedParas.clear();
          saveAndSync();
          renderHomeworkView();
          return;
        }
        if (e.target && e.target.matches('textarea[data-hwnote]')) {
          const hw = getActiveHomework();
          if (!hw) return;
          const pk = e.target.getAttribute('data-hwnote');
          const hwState = getHwState();
          if (!hwState.notes[hw.id] || typeof hwState.notes[hw.id] !== 'object') hwState.notes[hw.id] = {};
          hwState.notes[hw.id][pk] = e.target.value;
          saveAndSync();
        }
        if (e.target && e.target.matches('textarea[data-hwsenttrans]')) {
          const hw = getActiveHomework();
          if (!hw) return;
          const sid = e.target.getAttribute('data-hwsenttrans');
          const hwState = getHwState();
          if (!hwState.sentTrans[hw.id] || typeof hwState.sentTrans[hw.id] !== 'object') hwState.sentTrans[hw.id] = {};
          hwState.sentTrans[hw.id][sid] = e.target.value;
          saveAndSync();
        }
      });

      document.addEventListener('input', e => {
        if (e.target && e.target.matches('textarea[data-hwsenttrans]')) {
          const hw = getActiveHomework();
          if (!hw) return;
          const sid = e.target.getAttribute('data-hwsenttrans');
          const hwState = getHwState();
          if (!hwState.sentTrans[hw.id] || typeof hwState.sentTrans[hw.id] !== 'object') hwState.sentTrans[hw.id] = {};
          hwState.sentTrans[hw.id][sid] = e.target.value;
          clearTimeout(hwInputTimer);
          hwInputTimer = setTimeout(() => saveAndSync(), 400);
        } else if (e.target && e.target.matches('textarea[data-hwnote]')) {
          const hw = getActiveHomework();
          if (!hw) return;
          const pk = e.target.getAttribute('data-hwnote');
          const hwState = getHwState();
          if (!hwState.notes[hw.id] || typeof hwState.notes[hw.id] !== 'object') hwState.notes[hw.id] = {};
          hwState.notes[hw.id][pk] = e.target.value;
          clearTimeout(hwInputTimer);
          hwInputTimer = setTimeout(() => saveAndSync(), 400);
        }
      });

      document.addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.target) {
          if (e.target.id === 'inpWlQuizAns') {
            e.preventDefault();
            const btn = document.getElementById('btnCheckWlQuiz');
            if (btn) btn.click();
          } else if (e.target.id === 'inpWlSingleScore') {
            e.preventDefault();
            const btn = document.querySelector('[data-wlsave]');
            if (btn) btn.click();
          } else if (e.target.id === 'inpWlTileScore') {
            e.preventDefault();
            const btn = e.target.parentElement && e.target.parentElement.querySelector('[data-wltilesave]');
            if (btn) btn.click();
          }
        }
      });

      document.getElementById('btnPrevDay').addEventListener('click', () => {
        stopAudioPlayback();
        activeDate = shiftDate(activeDate, -1);
        renderAll();
      });
      document.getElementById('btnNextDay').addEventListener('click', () => {
        stopAudioPlayback();
        activeDate = shiftDate(activeDate, 1);
        renderAll();
      });
      document.getElementById('btnBackToday').addEventListener('click', () => {
        stopAudioPlayback();
        activeDate = getTodayKey();
        renderAll();
      });
      document.getElementById('btnCloudStatus').addEventListener('click', () => {
        if (pendingCloudPush) pushCloud(true);
        else pullCloud({ manual: true });
      });

      function triggerCheckinForegroundSync() {
        if (mergeWithLocalStorage()) renderAll();
        if (!String(fullState.syncKey || '').trim()) return;
        if (pendingCloudPush) pushCloud(false);
        else if (Date.now() - lastCloudSyncAt > 4000) pullCloud();
      }

      window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEY) {
          fullState = loadFullState();
          renderAll();
        }
      });
      window.addEventListener('pageshow', triggerCheckinForegroundSync);
      window.addEventListener('focus', triggerCheckinForegroundSync);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (pendingCloudPush && String(fullState.syncKey || '').trim()) {
            clearTimeout(cloudPushTimer);
            pushCloud(false, { keepalive: true });
          }
        } else {
          triggerCheckinForegroundSync();
        }
      });
      window.addEventListener('pagehide', () => {
        if (pendingCloudPush && String(fullState.syncKey || '').trim()) {
          clearTimeout(cloudPushTimer);
          pushCloud(false, { keepalive: true });
        }
      });
      window.addEventListener('online', () => {
        if (!String(fullState.syncKey || '').trim()) return;
        if (pendingCloudPush) pushCloud(false);
        else pullCloud();
      });
      setInterval(() => {
        if (document.hidden || !String(fullState.syncKey || '').trim()) return;
        if (pendingCloudPush) pushCloud(false);
        else if (Date.now() - lastCloudSyncAt > 20000) pullCloud();
      }, 25000);

      renderAll();
      if (!materialsLoaded) {
        fetch('./data/checkin-materials.json')
          .then(r => (r && r.ok ? r.json() : null))
          .then(json => {
            if (json && typeof json === 'object') {
              MATERIALS = json;
              materialsLoaded = true;
              renderAll();
            }
          })
          .catch(() => {});
      }
      if (!homeworkLoaded) {
        fetch('./data/homework-assignments.json')
          .then(r => (r && r.ok ? r.json() : null))
          .then(json => {
            if (json && Array.isArray(json.assignments)) {
              HOMEWORK_DATA = json;
              homeworkLoaded = true;
              if (activeView === 'homework') renderHomeworkView();
            }
          })
          .catch(() => {});
      }
      if (!hwDictLoaded) {
        fetch('./data/homework-word-dict.json')
          .then(r => (r && r.ok ? r.json() : null))
          .then(json => {
            if (json && typeof json === 'object') {
              HOMEWORK_DICT = json;
              hwDictLoaded = true;
            }
          })
          .catch(() => {});
      }
      pullCloud();
    })();
  </script>
</body>
</html>
`;

const sharedAudioJs = createSharedAudioClientScript({
  manifestUrls: ['./audio/checkin-audio-manifest.json', './audio/audio-manifest.json'],
  defaultAccent: 'en-GB'
});

const html = htmlTemplate
  .replace('__SHARED_AUDIO_CLIENT__', () => sharedAudioJs)
  .replace('__SHARED_SYNC_CLIENT__', () => createSharedSyncMergeScript())
  .replace('__COURSE_SCHEDULE__', () => safeJsonEmbed(COURSE_SCHEDULE))
  .replace('__SUBJECT_META__', () => safeJsonEmbed(SUBJECT_META))
  .replace('__WANGLU_CHAPTERS__', () => safeJsonEmbed(WANGLU_CHAPTERS))
  .replace('__MATERIALS__', () => safeJsonEmbed(MATERIALS))
  .replace('__HOMEWORK__', () => safeJsonEmbed(HOMEWORK_DATA))
  .replace('__HWDICT__', () => safeJsonEmbed(HOMEWORK_WORD_DICT))
  .replace('__VOCAB_WORD_IDS__', () => safeJsonEmbed(VOCAB_WORD_IDS));

fs.mkdirSync(path.dirname(DIST_OUT), { recursive: true });
fs.writeFileSync(DIST_OUT, html, 'utf-8');
fs.writeFileSync(ROOT_OUT, html, 'utf-8');

console.log(`✔ Built 04_雅思每日打卡与课表.html (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`);
console.log(`  Schedule Days: ${COURSE_SCHEDULE.length} | Wanglu Chapters: ${WANGLU_CHAPTERS.length}`);
console.log(`  Outputs:\n   - ${ROOT_OUT}\n   - ${DIST_OUT}`);
