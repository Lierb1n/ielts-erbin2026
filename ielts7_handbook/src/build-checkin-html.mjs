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
const SIMON_INTENSIVE_JSON = path.join(ROOT, 'data', 'simon-intensive.json');
const CAM_LISTENING_JSON = path.join(ROOT, 'data', 'cam-listening.json');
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
const SIMON_INTENSIVE_DATA = fs.existsSync(SIMON_INTENSIVE_JSON)
  ? JSON.parse(fs.readFileSync(SIMON_INTENSIVE_JSON, 'utf8'))
  : {};
const CAM_LISTENING_DATA = fs.existsSync(CAM_LISTENING_JSON)
  ? JSON.parse(fs.readFileSync(CAM_LISTENING_JSON, 'utf8'))
  : { version: 1, parts: {} };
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
    .hw-word, .hw-wr-word {
      cursor: pointer;
      border-bottom: 1px dotted transparent;
      border-radius: 3px;
      padding: 0 1px;
      transition: background 0.12s, border-color 0.12s;
    }
    .hw-word:hover, .hw-wr-word:hover {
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
    .hw-phrase-box {
      margin-top: 6px;
      font-size: 12.5px;
      color: var(--ink-2);
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 9px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .hw-phrase-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid var(--cobalt-bd);
      background: #fff;
      color: var(--cobalt);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.14s ease;
    }
    .hw-phrase-chip:hover {
      background: var(--cobalt-soft);
    }
    .hw-phrase-chip.is-staged {
      border-color: var(--emerald-bd);
      background: var(--emerald-soft);
      color: var(--emerald);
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
    .hw-sent-actions {
      display: flex;
      gap: 7px;
      flex-wrap: wrap;
      align-items: center;
      margin-top: 7px;
    }
    .hw-sent-actions .hw-zh-toggle {
      margin-top: 0;
    }
    .hw-zh-toggle.is-active {
      background: var(--cobalt);
      color: #fff;
      border-style: solid;
      border-color: var(--cobalt);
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
    .hw-word.is-active, .hw-wr-word.is-active {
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
    .hw-subj-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-bottom: 12px;
    }
    .hw-subj-tab {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--paper);
      color: var(--ink-2);
      border-radius: 12px;
      padding: 8px 13px;
      font-size: 13.5px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      box-shadow: var(--shadow);
      transition: all 0.14s ease;
    }
    .hw-subj-tab:hover { border-color: var(--cobalt-bd); color: var(--cobalt); }
    .hw-subj-tab.active {
      background: var(--cobalt);
      border-color: var(--cobalt);
      color: #ffffff;
    }
    .hw-subj-badge {
      font-size: 11px;
      font-weight: 800;
      padding: 1px 7px;
      border-radius: 999px;
      background: var(--surface);
      color: var(--ink-2);
    }
    .hw-subj-tab.active .hw-subj-badge {
      background: rgba(255, 255, 255, 0.22);
      color: #ffffff;
    }
    .hw-sub-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 10px;
    }
    .hw-sub-tab {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 999px;
      padding: 6px 13px;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .hw-sub-tab.active {
      background: var(--cobalt-soft);
      border-color: var(--cobalt);
      color: var(--cobalt);
    }
    .hw-peek-slot:empty { display: none; }
    .hw-sp-card {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px 16px;
      box-shadow: var(--shadow);
      margin-bottom: 12px;
    }
    .hw-sp-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 12px;
      color: var(--muted);
      margin-top: 6px;
    }
    .hw-sp-pace {
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--surface);
      color: var(--ink-2);
    }
    .hw-sp-pace.is-sweet {
      background: var(--emerald-soft);
      color: var(--emerald);
      border: 1px solid var(--emerald-bd);
    }
    .hw-sp-daily-row {
      display: grid;
      grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
      gap: 10px;
      padding: 10px 0;
      border-bottom: 1px solid var(--border);
      align-items: start;
    }
    .hw-sp-daily-row:last-child { border-bottom: none; }
    .hw-sp-daily-right {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 10px;
      font-size: 12.5px;
      line-height: 1.55;
    }
    .hw-sp-u {
      color: var(--cobalt);
      font-weight: 800;
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    .hw-sp-mask-blur {
      filter: blur(5px);
      cursor: pointer;
      user-select: none;
      transition: filter .15s;
    }
    .view-tabs { display: none !important; }
    @media (max-width: 720px) {
      .hw-sp-daily-row { grid-template-columns: 1fr; }
    }
    .hw-wr-opt {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-2);
      border-radius: 8px;
      padding: 4px 10px;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .hw-wr-opt.active {
      background: var(--cobalt-soft);
      border-color: var(--cobalt);
      color: var(--cobalt);
    }
    .hw-wr-opt.is-right {
      background: var(--emerald-soft);
      border-color: var(--emerald);
      color: var(--emerald);
    }
    .hw-wr-opt.is-wrong {
      background: var(--crimson-soft);
      border-color: var(--crimson);
      color: var(--crimson);
    }
    .hw-wr-sent {
      font-family: var(--font-serif);
      font-size: 15.5px;
      line-height: 1.75;
      color: var(--ink);
      margin-top: 6px;
    }
    .hw-wr-blank-inp {
      display: inline-block;
      width: 148px;
      max-width: 60vw;
      padding: 2px 8px;
      margin: 0 4px;
      border: 1.5px solid var(--cobalt-bd);
      border-radius: 8px;
      font-family: var(--font-sans);
      font-size: 13.5px;
      font-weight: 700;
      color: var(--cobalt);
      background: var(--paper);
      vertical-align: baseline;
    }
    .hw-wr-blank-inp:focus {
      outline: none;
      border-color: var(--cobalt);
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.12);
    }
    .hw-wr-blank-inp.is-right {
      border-color: var(--emerald);
      background: var(--emerald-soft);
      color: var(--emerald);
    }
    .hw-wr-blank-inp.is-wrong {
      border-color: var(--crimson);
      background: var(--crimson-soft);
      color: var(--crimson);
    }
    .hw-wr-explain {
      margin-top: 7px;
      padding: 7px 10px;
      border-radius: 9px;
      font-size: 12.5px;
      line-height: 1.55;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--ink-2);
    }
    .hw-wr-ai-box {
      margin-top: 8px;
      padding: 9px 11px;
      border-radius: 10px;
      font-size: 13px;
      line-height: 1.6;
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      color: var(--ink);
      white-space: pre-wrap;
    }
    .hw-handout-box {
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      border-radius: 12px;
      padding: 12px 14px;
      margin-top: 10px;
    }
    .hw-syn-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 8px;
      margin-top: 8px;
    }
    .hw-syn-item {
      background: var(--paper);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 10px;
      font-size: 12.5px;
    }
    .hw-compare-item {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 8px;
      background: #fcfcfd;
    }
    .hw-compare-cols {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-top: 6px;
    }
    .hw-compare-box {
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 13px;
      line-height: 1.55;
      border: 1px solid var(--border);
      background: var(--paper);
    }
    .hw-compare-box.is-ref {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
    }
    .hw-compare-box.is-masked {
      filter: blur(5px);
      user-select: none;
      cursor: pointer;
    }

    /* Cambridge Listening Intensive Workbench */
    .cam-nav-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      margin-bottom: 10px;
    }
    .cam-select-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .cam-select {
      border: 1px solid var(--border);
      background: #ffffff;
      color: var(--ink);
      border-radius: 8px;
      padding: 5px 8px;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .cam-tip-banner {
      padding: 9px 12px;
      border-radius: 11px;
      background: var(--cobalt-soft);
      border: 1px solid var(--cobalt-bd);
      color: #1e3a8a;
      font-size: 12.5px;
      line-height: 1.55;
      margin-bottom: 10px;
    }
    .cam-audio-box {
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: #ffffff;
      margin-bottom: 10px;
    }
    .cam-audio-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 8px;
    }
    .cam-material-box {
      border: 1px solid var(--border);
      border-radius: 12px;
      background: #ffffff;
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .cam-material-pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
      font-size: 13.5px;
      line-height: 1.65;
      color: var(--ink);
      max-height: 360px;
      overflow-y: auto;
    }
    .cam-ans-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
      gap: 6px;
    }
    .cam-ans-pill {
      padding: 6px 10px;
      border-radius: 8px;
      background: var(--emerald-soft);
      border: 1px solid var(--emerald-bd);
      color: var(--emerald);
      font-size: 13px;
      font-weight: 700;
    }
    .cam-form-row2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 10px;
    }
    .cam-field-label {
      display: block;
      font-size: 12.5px;
      font-weight: 800;
      color: var(--ink-2);
      margin-bottom: 5px;
    }
    .cam-input, .cam-textarea {
      width: 100%;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 10px;
      font-family: var(--font-sans);
      font-size: 13px;
      line-height: 1.55;
      color: var(--ink);
      background: #ffffff;
    }
    .cam-textarea { resize: vertical; min-height: 76px; }
    .cam-err-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 10px;
    }
    .cam-err-card {
      border-radius: 12px;
      padding: 10px;
      border: 1px solid var(--border);
      background: #ffffff;
    }
    .cam-err-card.is-red {
      background: var(--crimson-soft);
      border-color: var(--crimson-bd);
    }
    .cam-err-card.is-red .cam-field-label { color: var(--crimson); }
    .cam-err-card.is-green {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
    }
    .cam-err-card.is-green .cam-field-label { color: var(--emerald); }
    .cam-err-card.is-purple {
      background: var(--violet-soft);
      border-color: var(--violet-bd);
    }
    .cam-err-card.is-purple .cam-field-label { color: var(--violet); }
    .cam-grid-panel {
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
      background: #fcfcfd;
      margin-bottom: 10px;
    }
    .cam-grid-group-title {
      font-size: 12px;
      font-weight: 800;
      color: var(--muted);
      margin: 8px 0 5px;
    }
    .cam-grid-group-title:first-child { margin-top: 0; }
    .cam-grid-cells {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .cam-cell {
      appearance: none;
      border: 1px solid var(--border);
      background: #ffffff;
      color: var(--ink-2);
      border-radius: 7px;
      padding: 3px 7px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .cam-cell.is-done {
      background: var(--emerald-soft);
      border-color: var(--emerald-bd);
      color: var(--emerald);
    }
    .cam-cell.is-edited {
      background: var(--amber-soft);
      border-color: var(--amber-bd);
      color: var(--amber);
    }
    .cam-cell.is-active {
      border-color: var(--cobalt);
      box-shadow: 0 0 0 2px rgba(0, 113, 227, 0.22);
      color: var(--cobalt);
    }
    .cam-summary-panel {
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px;
      background: #fcfcfd;
      margin-top: 10px;
    }
    .check-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }
    .view-tabs { display: none !important; }
    @media (max-width: 720px) {
      .cam-err-grid { grid-template-columns: 1fr; }
      .cam-form-row2 { grid-template-columns: 1fr; }
    }
    .view-tabs { display: none !important; }
    @media (max-width: 720px) {
      .hw-compare-cols { grid-template-columns: 1fr; }
    }

    @media (max-width: 860px) {
      .hw-para-grid { grid-template-columns: 1fr; }
      .hw-side-box { position: static; }
    }

    .view-tabs { display: none !important; }
    @media (max-width: 720px) {
      body { padding: 8px 8px calc(68px + env(safe-area-inset-bottom)); }
      .top-bar { padding: 8px 10px; gap: 6px; margin-bottom: 8px; }
      .brand-title { font-size: 15px; line-height: 1.25; }
      .brand-sub { display: none; }
      .top-actions { gap: 5px; }
      .view-tabs {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        gap: 5px;
        margin-bottom: 8px;
      }
      .view-tabs::-webkit-scrollbar { display: none; }
      .view-tab {
        flex: 0 0 auto;
        min-height: 34px;
        padding: 5px 10px;
        font-size: 12px;
        white-space: nowrap;
      }
      .sub-tabs, .hw-sub-tabs {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        gap: 5px;
      }
      .sub-tabs::-webkit-scrollbar, .hw-sub-tabs::-webkit-scrollbar { display: none; }
      .sub-tabs > *, .hw-sub-tabs > * { flex: 0 0 auto; white-space: nowrap; }
      .card { padding: 10px; margin-bottom: 8px; }
      .date-nav { gap: 6px; margin-bottom: 8px; }
      .class-banner { padding: 8px 10px; gap: 6px; }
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
      const SIMON_INTENSIVE_INLINE = /*__SIMON_INT_START__*/__SIMON_INT__/*__SIMON_INT_END__*/;
      let SIMON_INTENSIVE = SIMON_INTENSIVE_INLINE || {};
      let simonIntensiveLoaded = Boolean(SIMON_INTENSIVE_INLINE);
      const CAM_LISTENING_INLINE = /*__CAM_LISTEN_START__*/__CAM_LISTENING__/*__CAM_LISTEN_END__*/;
      let CAM_LISTENING = CAM_LISTENING_INLINE || { version: 1, parts: {} };
      let camListeningLoaded = Boolean(CAM_LISTENING_INLINE);
      let simonReadMode = 'full'; // 'bare' | 'syntax' | 'full'
      let simonAiLoadingKey = '';
      let wTransAiFeedback = {};
      let wTransAiLoading = {};
      let wTransBatchChecking = false;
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
          writingTransDrafts: {},
          writingTransAiFeedback: {},
          simonNotes: {},
          simonAiCache: {},
          listeningIntensive: {
            activeCode: 'C13T1P1',
            orderMode: 'part-first',
            records: {}
          },
          homework: {
            activeHomeworkId: '',
            doneParas: {},
            doneSents: {},
            completedHomeworks: {},
            notes: {},
            sentTrans: {},
            capturedWords: {},
            speakingDrafts: {},
            writingAnswers: {},
            speakingChecks: {},
            archivedPassages: {},
            handoutNotes: {}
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
          capturedWords: (hw.capturedWords && typeof hw.capturedWords === 'object') ? hw.capturedWords : {},
          speakingDrafts: (hw.speakingDrafts && typeof hw.speakingDrafts === 'object') ? hw.speakingDrafts : {},
          writingAnswers: (hw.writingAnswers && typeof hw.writingAnswers === 'object') ? hw.writingAnswers : {},
          speakingChecks: (hw.speakingChecks && typeof hw.speakingChecks === 'object') ? hw.speakingChecks : {},
          archivedPassages: (hw.archivedPassages && typeof hw.archivedPassages === 'object') ? hw.archivedPassages : {},
          handoutNotes: (hw.handoutNotes && typeof hw.handoutNotes === 'object') ? hw.handoutNotes : {}
        };
      }

      function normalizeListeningIntensive(rawLi) {
        const li = (rawLi && typeof rawLi === 'object') ? rawLi : {};
        const orderMode = li.orderMode === 'test-first' ? 'test-first' : 'part-first';
        const activeCode = /^C(13|14|16|17|18|19|20)T[1-4]P[1-4]$/.test(String(li.activeCode || ''))
          ? String(li.activeCode)
          : 'C13T1P1';
        const records = (li.records && typeof li.records === 'object') ? li.records : {};
        return { activeCode, orderMode, records };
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
            writingTransDrafts: st.dailyCheckin.writingTransDrafts && typeof st.dailyCheckin.writingTransDrafts === 'object' ? st.dailyCheckin.writingTransDrafts : {},
            writingTransAiFeedback: st.dailyCheckin.writingTransAiFeedback && typeof st.dailyCheckin.writingTransAiFeedback === 'object' ? st.dailyCheckin.writingTransAiFeedback : {},
            simonNotes: st.dailyCheckin.simonNotes && typeof st.dailyCheckin.simonNotes === 'object' ? st.dailyCheckin.simonNotes : {},
            simonAiCache: st.dailyCheckin.simonAiCache && typeof st.dailyCheckin.simonAiCache === 'object' ? st.dailyCheckin.simonAiCache : {},
            listeningIntensive: normalizeListeningIntensive(st.dailyCheckin.listeningIntensive),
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
          writingTransDrafts: dc.writingTransDrafts && typeof dc.writingTransDrafts === 'object' ? dc.writingTransDrafts : {},
          writingTransAiFeedback: dc.writingTransAiFeedback && typeof dc.writingTransAiFeedback === 'object' ? dc.writingTransAiFeedback : {},
          simonNotes: dc.simonNotes && typeof dc.simonNotes === 'object' ? dc.simonNotes : {},
          simonAiCache: dc.simonAiCache && typeof dc.simonAiCache === 'object' ? dc.simonAiCache : {},
          listeningIntensive: normalizeListeningIntensive(dc.listeningIntensive),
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
            listeningDone: false,
            listeningPartCode: '',
            readingMicroDone: false,
            speakingMicroDone: false,
            writingMicroDone: false,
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
      let hwSubjectTab = 'reading'; // 'reading' | 'speaking' | 'writing' | 'listening'
      let hwReadingSubTab = 'active'; // 'active' | 'archive'
      let hwSpeakingSubTab = 'live'; // 'live' | 'daily'
      let hwSpDailyDate = '';
      let hwSpDailyMask = false;
      let hwArchiveKey = '';
      let hwArchiveMaskRef = false;
      let hwPassageIdx = -1;
      let hwMode = 'bare'; // 'bare' | 'syntax' | 'full'
      let hwFilterMode = 'all'; // 'all' | 'todo' | 'custom'
      let hwSelectedParas = new Set();
      let hwRevealedZh = new Set();
      let hwParaSyntaxOpen = new Set();
      let hwParaSyntaxClosed = new Set();
      let hwSentSyntaxOpen = new Set();
      let hwSentSyntaxClosed = new Set();
      let hwPlayingParaKey = '';
      let hwSeqRunId = 0;
      let hwActivePeek = null;
      let hwPeekReqSeq = 0;
      let hwPeekAbortCtrl = null;
      let hwInputTimer = null;
      let hwSpTimerId = null;
      let hwSpTimerQid = '';
      let hwSpTimerLeft = 30;
      let hwWritingChecked = false;
      let hwWritingAiFeedback = {};
      let hwWritingAiLoading = {};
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
      let camMatTab = 'questions';
      let camAudioRate = 1.0;
      let camGridOpen = false;
      let camSummaryOpen = false;
      let camInputTimer = null;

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

        const pickerWrap = document.getElementById('extraSubjPickerWrap');
        if (pickerWrap) pickerWrap.classList.add('hidden');
      }

      function renderChecklist() {
        const info = getDayInfo(activeDate);
        const log = getLog(activeDate);
        const vStats = getVocabStats();
        const isToday = activeDate === getTodayKey();
        const autoVocabOk = isToday && vStats.todayDone >= 100;
        const vocabChecked = Boolean(log.vocabDone || autoVocabOk);
        const pctPool = vStats.total ? Math.round((vStats.mastered / vStats.total) * 100) : 0;
        const remainPool = Math.max(0, vStats.total - vStats.mastered);
        const liState = getListeningState();
        const activeLiCode = liState.activeCode || 'C13T1P1';

        const hasClass = ['listening', 'speaking', 'reading', 'writing', 'overview', 'mock'].includes(info.subject);

        const rows = [
          {
            key: 'vocabDone',
            done: vocabChecked,
            title: '1. 背单词：每日 100 词' + (isToday ? '（今日已刷 ' + vStats.todayDone + ' / 100）' : ''),
            desc: '看-听-跟读-理解例句（建议新词 30 + 复习 70）· 总词库已掌握 ' + vStats.mastered + ' / ' + vStats.total + ' 词（剩余 ' + remainPool + ' 词）',
            progress: pctPool,
            actionsHtml: '<a class="btn btn-sm btn-primary" href="./trainer.html">🧠 去刷词</a>'
          },
          {
            key: 'listeningDone',
            done: Boolean(log.listeningDone),
            title: '2. 剑雅听力精听：每日 1 Part（' + (log.listeningDone && log.listeningPartCode ? ('已完成 ' + log.listeningPartCode) : ('当前目标 ' + activeLiCode)) + '）',
            desc: 'C13–C20（跳 C15/C21）P1 优先：先做题对答案 → 精听标红/绿/紫三色错 → 修复后脱稿盲听复做',
            actionsHtml: '<button type="button" class="btn btn-sm" data-scroll-li="1">🎧 去下方精听台</button>'
          }
        ];
        let stepNo = 3;
        if (hasClass) {
          rows.push({
            key: 'classDone',
            done: Boolean(log.classDone),
            title: (stepNo++) + '. 完成今日直播课：' + info.title,
            desc: '跟完直播并整理核心笔记'
          });
          rows.push({
            key: 'hwDone',
            done: Boolean(log.hwDone),
            title: (stepNo++) + '. 完成课后作业',
            desc: '巩固当日直播课方法论与配套练习'
          });
        }
        rows.push({
          key: 'readingMicroDone',
          done: Boolean(log.readingMicroDone),
          title: (stepNo++) + '. 阅读微任务：1 篇 Passage 做题 + 错题定位段精读 / 同义替换',
          desc: '精读错题定位句与 3 句长难句，随手录入同义替换',
          actionsHtml: '<button type="button" class="btn btn-sm" data-jump-hw="reading">📝 阅读作业</button><button type="button" class="btn btn-sm" data-jump-lib="reading">📚 阅读资料库</button>'
        });
        rows.push({
          key: 'speakingMicroDone',
          done: Boolean(log.speakingMicroDone),
          title: (stepNo++) + '. 口语微任务：每日开口 15 分钟（Part 1 录音 / Part 2 串题）',
          desc: '套用课上答题框架录音复述 1 个话题到不卡壳',
          actionsHtml: '<button type="button" class="btn btn-sm" data-jump-hw="speaking">🎙️ 口语作业</button><button type="button" class="btn btn-sm" data-jump-lib="speaking">📚 口语资料库</button>'
        });
        rows.push({
          key: 'writingMicroDone',
          done: Boolean(log.writingMicroDone),
          title: (stepNo++) + '. 写作微任务：3–5 句中译英 / 拆 1 段范文逻辑',
          desc: '消灭主谓一致/时态/中式表达，与听力英译中形成双向闭环',
          actionsHtml: '<button type="button" class="btn btn-sm" data-jump-lib="writing">✍️ 写作 100 句</button><button type="button" class="btn btn-sm" data-jump-hw="writing">📝 写作作业</button>'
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
              (r.actionsHtml ? '<div class="check-actions">' + r.actionsHtml + '</div>' : '') +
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
          const drafts = (ck.writingTransDrafts && typeof ck.writingTransDrafts === 'object') ? ck.writingTransDrafts : {};
          const aiFeedbackMap = (ck.writingTransAiFeedback && typeof ck.writingTransAiFeedback === 'object') ? ck.writingTransAiFeedback : {};
          html += '<div class="toolbar-row">' +
            '<div><strong>✍️ 一百句翻译（每次 5 句）</strong> · 第 ' + (b.start + 1) + '–' + b.end + ' / ' + b.total + ' 句</div>' +
            '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm btn-primary" id="btnWTransAiBatch"' + (wTransBatchChecking ? ' disabled' : '') + '>' + (wTransBatchChecking ? '⏳ 检查中...' : '✨ 检查本批') + '</button>' +
              '<button type="button" class="btn btn-sm" data-t="details.ai-res-details" data-o="🔼 收起全部检查" data-c="🔽 展开全部检查" onclick="var d=document.querySelectorAll(this.dataset.t);if(!d.length)return;var o=Array.from(d).some(function(x){return x.open});d.forEach(function(x){x.open=!o});this.textContent=o?this.dataset.c:this.dataset.o;">🔼 收起全部检查</button>' + '<button type="button" class="btn btn-sm" id="btnWTransExportBatchDocx">📄 导出本批 Word</button>' +
              '<button type="button" class="btn btn-sm" id="btnWTransExportBatchPdf">🖨️ 导出本批 PDF</button>' +
              '<button type="button" class="btn btn-sm" id="btnWTransExportAllDocx">📦 导出全部已写</button>' +
            '</div>' +
          '</div>';
          html += '<style>details.ai-res-details[open]>summary .ai-lbl-closed{display:none}details.ai-res-details:not([open])>summary .ai-lbl-open{display:none}</style>';
          html += '<div class="item-list">' + b.items.map(it => {
            const idKey = String(it.id);
            const draftVal = String(drafts[idKey] || '');
            const aiBusy = Boolean(wTransAiLoading[idKey]);
            const aiRes = String(aiFeedbackMap[idKey] || wTransAiFeedback[idKey] || '');
            return '<div class="study-item">' +
              '<div style="font-size:14px;font-weight:800;color:var(--ink);">#' + it.id + ' · ' + esc(it.zh) + '</div>' +
              '<textarea class="input-sm" rows="2" style="margin-top:7px;" data-wtransdraft="' + esc(it.id) + '" placeholder="先自己写一遍英文翻译，再点下方核对答案...">' + esc(draftVal) + '</textarea>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:7px;">' +
                '<button type="button" class="btn btn-sm" data-wtransai="' + esc(it.id) + '"' + (aiBusy ? ' disabled' : '') + '>' + (aiBusy ? '⏳ 检查中...' : '✨ AI 检查') + '</button>' +
                (draftVal ? '<button type="button" class="btn btn-sm" data-speak="' + esc(draftVal) + '">🔊</button>' : '') +
              '</div>' +
              (aiRes ? '<details open class="ai-res-details" style="margin-top:7px;"><summary class="btn btn-sm" style="cursor:pointer;user-select:none;display:inline-flex;align-items:center;gap:4px;"><span class="ai-lbl-open">🔼 收起 AI 检查结果</span><span class="ai-lbl-closed">🔽 展开 AI 检查结果</span></summary><div class="hw-wr-ai-box" style="margin-top:6px;">' + esc(aiRes) + '</div></details>' : '') +
              '<details style="margin-top:7px;">' +
                '<summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--cobalt);">👀 查看参考答案与7分扩充句</summary>' +
                '<div style="margin-top:6px;font-size:13px;line-height:1.6;">' +
                  (it.correct ? '<div><strong style="color:var(--emerald);">✔ 正确句子：</strong><span style="font-family:var(--font-serif);">' + esc(it.correct) + '</span> <button type="button" class="btn btn-sm" data-speak="' + esc(it.correct) + '">🔊</button></div>' : '') +
                  (it.expanded ? '<div style="margin-top:4px;"><strong style="color:var(--cobalt);">🚀 扩充升级：</strong><span style="font-family:var(--font-serif);">' + esc(it.expanded) + '</span> <button type="button" class="btn btn-sm" data-speak="' + esc(it.expanded) + '">🔊</button></div>' : '') +
                  (it.structure ? '<div style="margin-top:4px;color:var(--ink-2);"><strong>结构：</strong>' + esc(it.structure) + '</div>' : '') +
                  (it.note ? '<div style="margin-top:4px;color:var(--amber);"><strong>注意：</strong>' + esc(it.note) + '</div>' : '') +
                '</div>' +
              '</details>' +
            '</div>';
          }).join('') + '</div>';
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
            const sKey = sk + '-' + item.id;
            const intData = (SIMON_INTENSIVE && SIMON_INTENSIVE[sKey]) || (ck.simonAiCache && ck.simonAiCache[sKey]) || null;
            const noteVal = String((ck.simonNotes && ck.simonNotes[sKey]) || '');
            const isAiBusy = simonAiLoadingKey === sKey;
            const modes = [
              ['bare', '📄 纯净原文'],
              ['syntax', '🧱 主干拆解'],
              ['full', '🇨🇳 完整精读']
            ];
            let bodyHtml = '';
            if (intData && Array.isArray(intData.paragraphs)) {
              let sCounter = 0;
              bodyHtml = intData.paragraphs.map((para, pIdx) => (
                '<div style="margin-top:10px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);">' +
                  (para.role ? '<div style="margin-bottom:6px;"><span class="pill pill-cobalt" style="font-size:11.5px;">第 ' + (pIdx + 1) + ' 段 · ' + esc(para.role) + '</span></div>' : '') +
                  (para.sentences || []).map(s => {
                    sCounter++;
                    const sid = 'simon-' + sKey + '-' + sCounter;
                    const tok = tokenizeWrText(s.en || '', 0);
                    return '<div style="padding:7px 0;' + (sCounter > 1 ? 'border-top:1px dashed var(--border);' : '') + '">' +
                      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                        '<span class="pill" style="font-size:11px;font-weight:800;">S' + sCounter + '</span>' +
                        '<div style="display:flex;gap:4px;">' +
                          '<button type="button" class="btn btn-sm" data-speak="' + esc(s.en || '') + '">🔊</button>' +
                          '<button type="button" class="btn btn-sm" data-hwslow="' + esc(s.en || '') + '">🐢 0.85x</button>' +
                        '</div>' +
                      '</div>' +
                      '<div class="hw-wr-sent" data-hwwrsid="' + esc(sid) + '" data-hwwrsent="' + esc(s.en || '') + '" data-hwwrtitle="' + esc(item.title || '') + '">' + tok.html + '</div>' +
                      '<div class="hw-peek-slot" data-hwpeekslot="' + esc(sid) + '"></div>' +
                      ((simonReadMode === 'syntax' || simonReadMode === 'full') && s.backbone
                        ? '<div style="margin-top:5px;font-size:12.5px;color:var(--emerald);line-height:1.5;">🧱 <strong>主干：</strong><span style="color:var(--ink-2);">' + esc(s.backbone) + '</span></div>'
                        : '') +
                      (simonReadMode === 'full' && s.zh
                        ? '<div style="margin-top:4px;font-size:13px;color:var(--ink);line-height:1.55;">🇨🇳 ' + esc(s.zh) + '</div>'
                        : '') +
                    '</div>';
                  }).join('') +
                '</div>'
              )).join('');
            } else {
              const rawParas = String(item.essay || '').split(/\\n\\s*\\n/).map(p => p.trim()).filter(Boolean);
              let sCounter = 0;
              bodyHtml = '<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--cobalt-soft);border:1px solid var(--cobalt-bd);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<span style="font-size:12.5px;color:var(--ink-2);">点击句中英文单词即可查意；也可一键用你的 AI Key 生成本篇逐句翻译与主干。</span>' +
                '<button type="button" class="btn btn-sm btn-primary" data-simonai="' + esc(sKey) + '"' + (isAiBusy ? ' disabled' : '') + '>' + (isAiBusy ? '⏳ AI 精读生成中...' : '✨ AI 一键精读本篇') + '</button>' +
              '</div>' +
              rawParas.map((pTxt, pIdx) => {
                const sents = String(pTxt).replace(/([.!?]["'\u2019\u201d)]*)\\s+/g, '$1\\n').split('\\n').map(x => x.trim()).filter(Boolean);
                return '<div style="margin-top:10px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);">' +
                  '<div style="margin-bottom:6px;"><span class="pill" style="font-size:11.5px;">第 ' + (pIdx + 1) + ' 段</span></div>' +
                  sents.map(sentEn => {
                    sCounter++;
                    const sid = 'simon-' + sKey + '-' + sCounter;
                    const tok = tokenizeWrText(sentEn, 0);
                    return '<div style="padding:6px 0;">' +
                      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                        '<span class="pill" style="font-size:11px;">S' + sCounter + '</span>' +
                        '<div style="display:flex;gap:4px;">' +
                          '<button type="button" class="btn btn-sm" data-speak="' + esc(sentEn) + '">🔊</button>' +
                          '<button type="button" class="btn btn-sm" data-hwslow="' + esc(sentEn) + '">🐢 0.85x</button>' +
                        '</div>' +
                      '</div>' +
                      '<div class="hw-wr-sent" data-hwwrsid="' + esc(sid) + '" data-hwwrsent="' + esc(sentEn) + '" data-hwwrtitle="' + esc(item.title || '') + '">' + tok.html + '</div>' +
                      '<div class="hw-peek-slot" data-hwpeekslot="' + esc(sid) + '"></div>' +
                    '</div>';
                  }).join('') +
                '</div>';
              }).join('');
            }
            html += '<div class="study-item">' +
              '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">' +
                '<strong style="font-size:15px;">' + esc(item.title) + '</strong>' +
                '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                  '<button type="button" class="btn btn-sm" data-speak="' + esc(item.essay) + '">🔊 朗读全文</button>' +
                  '<button type="button" class="btn btn-sm" id="btnSimonExportDocx">📄 导出精读 Word</button>' +
                  '<button type="button" class="btn btn-sm" id="btnSimonExportPdf">🖨️ 导出精读 PDF</button>' +
                '</div>' +
              '</div>' +
              (item.prompt ? '<div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:var(--amber-soft);font-size:13px;"><strong>题目：</strong>' + esc(item.prompt) + '</div>' : '') +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
                modes.map(([mk, ml]) => '<button type="button" class="chip' + (simonReadMode === mk ? ' active' : '') + '" data-simonmode="' + mk + '">' + ml + '</button>').join('') +
              '</div>' +
              bodyHtml +
              '<div style="margin-top:10px;">' +
                '<div style="font-size:12px;font-weight:700;color:var(--ink-2);margin-bottom:4px;">✍️ 精读笔记 / 仿写</div>' +
                '<textarea class="input-sm" rows="3" data-simonnote="' + esc(sKey) + '" placeholder="记录本篇好词好句、主干结构或自己仿写 1–2 句...">' + esc(noteVal) + '</textarea>' +
              '</div>' +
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

      const CAM_BOOKS = [13, 14, 16, 17, 18, 19, 20];

      function buildCamSequence(orderMode) {
        const list = [];
        if (orderMode === 'test-first') {
          for (const b of CAM_BOOKS) {
            for (let t = 1; t <= 4; t++) {
              for (let p = 1; p <= 4; p++) list.push('C' + b + 'T' + t + 'P' + p);
            }
          }
        } else {
          for (let p = 1; p <= 4; p++) {
            for (const b of CAM_BOOKS) {
              for (let t = 1; t <= 4; t++) list.push('C' + b + 'T' + t + 'P' + p);
            }
          }
        }
        return list;
      }

      function parseCamCode(code) {
        const m = /^C(\d+)T(\d+)P(\d+)$/.exec(String(code || ''));
        if (!m) return { book: 13, test: 1, part: 1, code: 'C13T1P1' };
        return { book: Number(m[1]), test: Number(m[2]), part: Number(m[3]), code: String(code) };
      }

      function getListeningState() {
        if (!fullState.dailyCheckin.listeningIntensive || typeof fullState.dailyCheckin.listeningIntensive !== 'object') {
          fullState.dailyCheckin.listeningIntensive = { activeCode: 'C13T1P1', orderMode: 'part-first', records: {} };
        }
        const li = fullState.dailyCheckin.listeningIntensive;
        if (!li.records || typeof li.records !== 'object') li.records = {};
        if (!/^C(13|14|16|17|18|19|20)T[1-4]P[1-4]$/.test(String(li.activeCode || ''))) li.activeCode = 'C13T1P1';
        if (li.orderMode !== 'test-first') li.orderMode = 'part-first';
        return li;
      }

      function getListeningRecord(code) {
        const li = getListeningState();
        const r = li.records[code];
        return {
          wrongNums: r && r.wrongNums ? String(r.wrongNums) : '',
          guessedNums: r && r.guessedNums ? String(r.guessedNums) : '',
          dictation: r && r.dictation ? String(r.dictation) : '',
          translation: r && r.translation ? String(r.translation) : '',
          errRed: r && r.errRed ? String(r.errRed) : '',
          errGreen: r && r.errGreen ? String(r.errGreen) : '',
          errPurple: r && r.errPurple ? String(r.errPurple) : '',
          completed: Boolean(r && r.completed),
          completedAt: r && r.completedAt ? String(r.completedAt) : '',
          updatedAt: r ? Number(r.updatedAt || 0) : 0
        };
      }

      function ensureListeningRecord(code) {
        const li = getListeningState();
        if (!li.records[code] || typeof li.records[code] !== 'object') {
          li.records[code] = getListeningRecord(code);
        }
        return li.records[code];
      }

      function hasAnyRecordContent(rec) {
        if (!rec) return false;
        return Boolean(
          String(rec.wrongNums || '').trim() ||
          String(rec.guessedNums || '').trim() ||
          String(rec.dictation || '').trim() ||
          String(rec.translation || '').trim() ||
          String(rec.errRed || '').trim() ||
          String(rec.errGreen || '').trim() ||
          String(rec.errPurple || '').trim()
        );
      }

      function buildListeningDocxBlob(code, rec, partData) {
        const parsed = parseCamCode(code);
        const headerLine = code + (partData && partData.title ? (' —— ' + partData.title) : '') + ' · 听力精听与三色错误修复';
        const parasXml = [
          '<w:p><w:pPr><w:spacing w:after="200"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="30"/></w:rPr><w:t xml:space="preserve">' +
          xmlEsc(headerLine) + '</w:t></w:r></w:p>',
          '<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
          xmlEsc('剑雅 C' + parsed.book + ' Test ' + parsed.test + ' Part ' + parsed.part +
            ' | 错题题号：' + (rec.wrongNums || '未填') +
            ' | 蒙对题号：' + (rec.guessedNums || '未填')) + '</w:t></w:r></w:p>'
        ];
        const sections = [
          ['🔴 红色 · 听错 / 拼错的', rec.errRed],
          ['🟢 绿色 · 漏听的（听不出来，但看见认识）', rec.errGreen],
          ['🟣 紫色 · 完全 / 部分不认识的', rec.errPurple],
          ['🎧 精听听写记录', rec.dictation],
          ['🌏 句子翻译（听力原文关键句）', rec.translation]
        ];
        for (const [label, val] of sections) {
          parasXml.push(
            '<w:p><w:pPr><w:spacing w:before="140" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">' +
            xmlEsc(label) + '</w:t></w:r></w:p>'
          );
          const text = String(val || '').trim() || '（暂无记录）';
          for (const line of text.split(/\\r?\\n/)) {
            parasXml.push(
              '<w:p><w:pPr><w:spacing w:after="40"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
              xmlEsc(line) + '</w:t></w:r></w:p>'
            );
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

      function openListeningPdfPrint(code, rec, partData) {
        const parsed = parseCamCode(code);
        const headerLine = code + (partData && partData.title ? (' —— ' + partData.title) : '') + ' · 听力精听与三色错误修复';
        const sections = [
          ['🔴 红色 · 听错 / 拼错的', rec.errRed, '#dc2626', '#fef2f2'],
          ['🟢 绿色 · 漏听的（听不出来，但看见认识）', rec.errGreen, '#15803d', '#ecfdf3'],
          ['🟣 紫色 · 完全 / 部分不认识的', rec.errPurple, '#6d28d9', '#f5f3ff'],
          ['🎧 精听听写记录', rec.dictation, '#1d1d1f', '#f8fafc'],
          ['🌏 句子翻译（听力原文关键句）', rec.translation, '#1d1d1f', '#f8fafc']
        ];
        const blocksHtml = sections.map(([label, val, fg, bg]) => (
          '<div class="sec" style="border-left:4px solid ' + fg + ';background:' + bg + ';padding:10px 12px;border-radius:8px;margin-bottom:12px;">' +
            '<div style="font-weight:800;color:' + fg + ';margin-bottom:4px;">' + esc(label) + '</div>' +
            '<div style="white-space:pre-wrap;font-size:13.5px;">' + esc(String(val || '').trim() || '（暂无记录）') + '</div>' +
          '</div>'
        )).join('');
        const win = window.open('', '_blank');
        if (!win) { showToast('请允许弹出窗口以导出 PDF'); return; }
        win.document.write(
          '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>' + esc(headerLine) + '<\\/title>' +
          '<style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:760px;margin:28px auto;padding:0 20px;color:#111;line-height:1.6;}' +
          'h1{font-size:19px;margin:0 0 8px;border-bottom:1px solid #ddd;padding-bottom:8px;}' +
          '.meta{font-size:13px;color:#555;margin-bottom:16px;}' +
          '.sec{page-break-inside:avoid;}<\\/style><\\/head><body>' +
          '<h1>' + esc(headerLine) + '</h1>' +
          '<div class="meta">剑雅 C' + parsed.book + ' Test ' + parsed.test + ' Part ' + parsed.part +
          ' · 错题题号：' + esc(rec.wrongNums || '未填') +
          ' · 蒙对题号：' + esc(rec.guessedNums || '未填') + '</div>' +
          blocksHtml + '<\\/body><\\/html>'
        );
        win.document.close();
        setTimeout(() => { win.focus(); win.print(); }, 250);
      }

      function renderListeningIntensiveWorkbench(container) {
        const li = getListeningState();
        const code = li.activeCode || 'C13T1P1';
        const parsed = parseCamCode(code);
        const seq = buildCamSequence(li.orderMode);
        const rec = getListeningRecord(code);
        const partData = (CAM_LISTENING && CAM_LISTENING.parts && CAM_LISTENING.parts[code]) || null;
        const doneTotal = seq.filter(c => Boolean(li.records[c] && li.records[c].completed)).length;

        let html = '<div class="cam-nav-bar">' +
          '<div class="cam-select-group">' +
            '<span class="pill ' + (rec.completed ? 'pill-emerald' : 'pill-cobalt') + '" id="camStatusPill">' +
              (rec.completed ? '✅ 已修复完成' : '🎧 进行中') +
            '</span>' +
            '<select class="cam-select" id="selCamBook" aria-label="选择真题册">' +
              CAM_BOOKS.map(b => '<option value="' + b + '"' + (b === parsed.book ? ' selected' : '') + '>剑雅 C' + b + '</option>').join('') +
            '</select>' +
            '<select class="cam-select" id="selCamTest" aria-label="选择Test">' +
              [1, 2, 3, 4].map(t => '<option value="' + t + '"' + (t === parsed.test ? ' selected' : '') + '>Test ' + t + '</option>').join('') +
            '</select>' +
            '<select class="cam-select" id="selCamPart" aria-label="选择Part">' +
              [1, 2, 3, 4].map(p => '<option value="' + p + '"' + (p === parsed.part ? ' selected' : '') + '>Part ' + p + '</option>').join('') +
            '</select>' +
            (partData && partData.title ? '<span style="font-size:12.5px;font-weight:800;color:var(--ink-2);">· ' + esc(partData.title) + '</span>' : '') +
          '</div>' +
          '<div class="cam-select-group">' +
            '<button type="button" class="btn btn-sm" id="btnCamOrderMode">' + (li.orderMode === 'part-first' ? '🔀 按 Part 优先' : '🔀 按套推进') + '</button>' +
            '<button type="button" class="btn btn-sm" id="btnCamPrev">◀ 上一个</button>' +
            '<button type="button" class="btn btn-sm" id="btnCamNext">下一个 ▶</button>' +
            '<button type="button" class="btn btn-sm" id="btnToggleCamGrid">📊 进度 ' + doneTotal + ' / ' + seq.length + '</button>' +
          '</div>' +
        '</div>';

        if (camGridOpen) {
          html += '<div class="cam-grid-panel">' +
            '<div style="font-size:12px;color:var(--muted);margin-bottom:6px;">已跳过 C15 与 C21；绿色 = 已修复，琥珀 = 有草稿记录，点击任意格直达：</div>';
          for (let p = 1; p <= 4; p++) {
            html += '<div class="cam-grid-group-title">Part ' + p + '（C13–C20 共 28 篇）</div><div class="cam-grid-cells">';
            for (const b of CAM_BOOKS) {
              for (let t = 1; t <= 4; t++) {
                const c = 'C' + b + 'T' + t + 'P' + p;
                const r = li.records[c];
                const isDone = Boolean(r && r.completed);
                const isEdited = !isDone && hasAnyRecordContent(r);
                const isCur = c === code;
                const hasPack = Boolean(CAM_LISTENING && CAM_LISTENING.parts && CAM_LISTENING.parts[c]);
                html += '<button type="button" class="cam-cell' +
                  (isDone ? ' is-done' : (isEdited ? ' is-edited' : '')) +
                  (isCur ? ' is-active' : '') + '" data-camjump="' + c + '">' +
                  (hasPack ? '🎧 ' : '') + 'C' + b + 'T' + t +
                '</button>';
              }
            }
            html += '</div>';
          }
          html += '</div>';
        }

        html += '<div class="cam-tip-banner">' +
          '<strong>💡 精听标准流程：</strong>先做题对答案 → 刚起步可整篇精听、稳定后只听写<strong>错题 &amp; 蒙对题定位句</strong>（每句最多 3 遍，听不出用 <code>--</code> 占位）→ 回原文标<strong>🔴听错/拼错 · 🟢漏听 · 🟣不认识</strong>并修复 → <strong>脱稿盲听复做 1 遍</strong>。' +
        '</div>';

        if (partData) {
          html += '<div class="cam-audio-box">' +
            '<audio id="camAudioPlayer" controls preload="metadata" style="width:100%;" src="' + esc(partData.audioUrl || '') + '"></audio>' +
            '<div class="cam-audio-controls">' +
              '<button type="button" class="btn btn-sm" id="camAudioBack5">⏪ -5s</button>' +
              '<button type="button" class="btn btn-sm" id="camAudioFwd5">⏩ +5s</button>' +
              '<span style="font-size:12px;color:var(--muted);margin-left:4px;">倍速：</span>' +
              [0.75, 0.85, 1.0, 1.25].map(sp => (
                '<button type="button" class="chip' + (camAudioRate === sp ? ' active' : '') + '" data-camrate="' + sp + '">' + sp + 'x</button>'
              )).join('') +
            '</div>' +
          '</div>';

          html += '<div class="cam-material-box">' +
            '<div class="sub-tabs" style="margin-bottom:8px;">' +
              '<button type="button" class="chip' + (camMatTab === 'questions' ? ' active' : '') + '" data-camtab="questions">📝 真题题目</button>' +
              '<button type="button" class="chip' + (camMatTab === 'answers' ? ' active' : '') + '" data-camtab="answers">✅ 参考答案</button>' +
              '<button type="button" class="chip' + (camMatTab === 'transcript' ? ' active' : '') + '" data-camtab="transcript">📜 听力原文</button>' +
            '</div>';
          if (camMatTab === 'questions') {
            html += '<pre class="cam-material-pre">' + esc(partData.questions || '') + '</pre>';
          } else if (camMatTab === 'answers') {
            const ansArr = Array.isArray(partData.answers) ? partData.answers : [];
            html += '<div class="cam-ans-grid">' +
              ansArr.map(a => '<div class="cam-ans-pill">' + esc(a) + '</div>').join('') +
            '</div>';
          } else {
            html += '<pre class="cam-material-pre">' + esc(partData.transcript || '') + '</pre>';
          }
          html += '</div>';
        } else {
          html += '<div class="cam-tip-banner" style="background:var(--amber-soft);border-color:var(--amber-bd);color:var(--amber);">' +
            '📦 当前已内置 <strong>C13 P1 全 4 篇（C13T1P1–C13T4P1）</strong>完整音频、题目、答案与原文；<strong>' + esc(code) + '</strong> 音频与原文尚未打包进 App，你可以配合本地真题完成做题后，直接在下方记录精听与三色错词。' +
          '</div>';
        }

        html += '<div class="cam-form-row2">' +
          '<div>' +
            '<label class="cam-field-label" for="inpCamWrong">❌ 错题题号（如：Q3, Q7）</label>' +
            '<input type="text" class="cam-input" id="inpCamWrong" data-lifield="wrongNums" value="' + esc(rec.wrongNums) + '" placeholder="记录做错的题号，如 Q1, Q4, Q9" />' +
          '</div>' +
          '<div>' +
            '<label class="cam-field-label" for="inpCamGuessed">🎲 蒙对题号（如：Q5）</label>' +
            '<input type="text" class="cam-input" id="inpCamGuessed" data-lifield="guessedNums" value="' + esc(rec.guessedNums) + '" placeholder="记录蒙对的题号，同样纳入精听" />' +
          '</div>' +
        '</div>';

        html += '<div class="cam-err-grid">' +
          '<div class="cam-err-card is-red">' +
            '<label class="cam-field-label" for="txtCamRed">🔴 红色 · 听错 / 拼错的</label>' +
            '<textarea class="cam-textarea" id="txtCamRed" data-lifield="errRed" placeholder="如：snacks 错拼成 snakes；find out 听成 find that">' + esc(rec.errRed) + '</textarea>' +
          '</div>' +
          '<div class="cam-err-card is-green">' +
            '<label class="cam-field-label" for="txtCamGreen">🟢 绿色 · 漏听的（看见认识但没听出）</label>' +
            '<textarea class="cam-textarea" id="txtCamGreen" data-lifield="errGreen" placeholder="连读/吞音/语速快漏听，如：seasonal products / we provide">' + esc(rec.errGreen) + '</textarea>' +
          '</div>' +
          '<div class="cam-err-card is-purple">' +
            '<label class="cam-field-label" for="txtCamPurple">🟣 紫色 · 完全 / 部分不认识的</label>' +
            '<textarea class="cam-textarea" id="txtCamPurple" data-lifield="errPurple" placeholder="生词+释义，如：wetsuits 潜水服 / toiletries 洗漱用品">' + esc(rec.errPurple) + '</textarea>' +
          '</div>' +
        '</div>';

        html += '<div style="margin-bottom:10px;">' +
          '<label class="cam-field-label" for="txtCamDictation">🎧 精听听写记录（整篇或错题定位句，听不出用 -- 占位）</label>' +
          '<textarea class="cam-textarea" id="txtCamDictation" data-lifield="dictation" rows="5" placeholder="每句最多听 3 遍，没听出来的词先用 -- 占位，回原文对照后再按红/绿/紫分类修复...">' + esc(rec.dictation) + '</textarea>' +
        '</div>';

        html += '<div style="margin-bottom:12px;">' +
          '<label class="cam-field-label" for="txtCamTrans">🌏 句子翻译（直接翻译听力原文关键句）</label>' +
          '<textarea class="cam-textarea" id="txtCamTrans" data-lifield="translation" rows="3" placeholder="把听力错题定位句或难句直接英译中，顺带练理解与语法...">' + esc(rec.translation) + '</textarea>' +
        '</div>';

        html += '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
            '<button type="button" class="btn btn-sm" id="btnCamExportDocx">📄 导出 Word</button>' +
            '<button type="button" class="btn btn-sm" id="btnCamExportPdf">🖨️ 导出 PDF</button>' +
            '<button type="button" class="btn btn-sm" id="btnToggleCamSummary">📋 历史三色错词总览</button>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
            (rec.completed
              ? '<button type="button" class="btn btn-sm" id="btnCamUncomplete">↩ 取消已完成</button><button type="button" class="btn btn-primary btn-sm" id="btnCamJumpNextTodo">➡ 跳下一未完成 ▶</button>'
              : '<button type="button" class="btn btn-emerald" id="btnCamCompleteNext">✅ 标记本 Part 已修复并推进 ▶</button>') +
          '</div>' +
        '</div>';

        if (camSummaryOpen) {
          const allRecs = Object.keys(li.records || {}).sort().map(c => ({ code: c, rec: li.records[c] }))
            .filter(x => x.rec && (String(x.rec.errRed || '').trim() || String(x.rec.errGreen || '').trim() || String(x.rec.errPurple || '').trim()));
          html += '<div class="cam-summary-panel">' +
            '<div style="font-size:13px;font-weight:800;margin-bottom:8px;">📋 已记录的红 / 绿 / 紫三色错词汇总（共 ' + allRecs.length + ' 篇）</div>';
          if (!allRecs.length) {
            html += '<div style="font-size:12.5px;color:var(--muted);">暂无三色错词记录，完成精听标错后会自动汇总在这里。</div>';
          } else {
            html += allRecs.map(x => (
              '<div style="border-top:1px solid var(--border);padding:8px 0;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">' +
                  '<strong style="font-size:12.5px;">' + esc(x.code) + '</strong>' +
                  '<button type="button" class="btn btn-sm" data-camjump="' + esc(x.code) + '">打开</button>' +
                '</div>' +
                (String(x.rec.errRed || '').trim() ? '<div style="font-size:12.5px;color:var(--crimson);margin-bottom:2px;">🔴 ' + esc(x.rec.errRed) + '</div>' : '') +
                (String(x.rec.errGreen || '').trim() ? '<div style="font-size:12.5px;color:var(--emerald);margin-bottom:2px;">🟢 ' + esc(x.rec.errGreen) + '</div>' : '') +
                (String(x.rec.errPurple || '').trim() ? '<div style="font-size:12.5px;color:var(--violet);">🟣 ' + esc(x.rec.errPurple) + '</div>' : '') +
              '</div>'
            )).join('');
          }
          html += '</div>';
        }

        container.innerHTML = html;
        const audioEl = document.getElementById('camAudioPlayer');
        if (audioEl) audioEl.playbackRate = camAudioRate;
      }

      function renderTodayWorkbench() {
        const li = getListeningState();
        document.getElementById('workbenchTitle').textContent = '🎧 剑雅听力精听与三色错误修复台';
        document.getElementById('workbenchBadge').textContent = (li.activeCode || 'C13T1P1') + ' · C13–C20（跳 C15/C21）';
        renderListeningIntensiveWorkbench(document.getElementById('workbenchBody'));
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
          if (l && (l.vocabDone || l.listeningDone || l.readingMicroDone || l.speakingMicroDone || l.writingMicroDone || l.extraDone || l.classDone || l.hwDone)) checkedDays++;
        }
        document.getElementById('schedDoneCount').textContent = '已打卡 ' + checkedDays + ' / ' + SCHEDULE.length + ' 天';

        let html = '';
        for (const [wk, days] of weeks.entries()) {
          html += '<div class="week-card">' +
            '<div class="week-title"><span>Week ' + wk + '</span><span style="font-size:12px;color:var(--muted);">' + days[0].date.slice(5) + ' ~ ' + days[days.length - 1].date.slice(5) + '</span></div>' +
            '<div class="week-grid">' +
              days.map(d => {
                const l = logs[d.date];
                const isDone = Boolean(l && (l.vocabDone || l.listeningDone || l.readingMicroDone || l.speakingMicroDone || l.writingMicroDone || l.extraDone || l.classDone || l.hwDone));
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

      function getActiveHomework(subjectOverride) {
        const list = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.assignments)) ? HOMEWORK_DATA.assignments : [];
        if (!list.length) return null;
        const hwState = getHwState();
        const subj = subjectOverride || hwSubjectTab || 'reading';
        const filtered = list.filter(a => (a.subject || 'reading') === subj);
        if (!filtered.length) return null;
        return filtered.find(a => a.id === hwState.activeHomeworkId) || filtered[0];
      }

      function getHwArchiveKey(hw, psg) {
        return String(hw.id || '') + '::' + String(psg.code || '');
      }

      function isPassageArchived(hw, psg, hwState) {
        if (!hw || !psg) return false;
        const st = hwState || getHwState();
        const key = getHwArchiveKey(hw, psg);
        const archMap = st.archivedPassages || {};
        if (archMap[key] && typeof archMap[key] === 'object' && archMap[key].archived !== undefined) {
          return Boolean(archMap[key].archived);
        }
        const doneP = (st.doneParas && st.doneParas[hw.id]) || {};
        const paras = psg.paragraphs || [];
        if (paras.length > 0 && paras.every(pr => Boolean(doneP[psg.code + '::' + pr.para]))) {
          return true;
        }
        return Boolean(psg.defaultArchived);
      }

      function getPassageCompletedDate(hw, psg, hwState) {
        const st = hwState || getHwState();
        const key = getHwArchiveKey(hw, psg);
        const archMap = st.archivedPassages || {};
        if (archMap[key] && archMap[key].completedAt) return String(archMap[key].completedAt);
        return String(psg.defaultCompletedDate || hw.date || '');
      }

      function getHomeworkProgress(hw) {
        if (!hw) return { totalParas: 0, doneParas: 0, totalSents: 0, doneSents: 0, isDone: false };
        const hwState = getHwState();
        if ((hw.subject || 'reading') === 'speaking') {
          const qs = Array.isArray(hw.questions) ? hw.questions : [];
          const drafts = (hwState.speakingDrafts && hwState.speakingDrafts[hw.id]) || {};
          const checks = (hwState.speakingChecks && hwState.speakingChecks[hw.id]) || {};
          const doneQs = qs.filter(q => String(drafts[q.id] || '').trim().length > 0).length;
          const isDone = Boolean(checks.uploadedScreenshot || (hwState.completedHomeworks && hwState.completedHomeworks[hw.id]));
          return { totalParas: qs.length, doneParas: doneQs, totalSents: qs.length, doneSents: doneQs, isDone };
        }
        if ((hw.subject || 'reading') === 'writing') {
          const totalItems = (hw.matching || []).length + (hw.fillBlanks || []).length + (hw.translations || []).length;
          const ansMap = (hwState.writingAnswers && hwState.writingAnswers[hw.id]) || {};
          const doneItems = Object.values(ansMap).filter(v => String(v || '').trim().length > 0).length;
          const isDone = Boolean(hwState.completedHomeworks && hwState.completedHomeworks[hw.id]);
          return { totalParas: totalItems, doneParas: doneItems, totalSents: totalItems, doneSents: doneItems, isDone };
        }
        if (!Array.isArray(hw.passages)) return { totalParas: 0, doneParas: 0, totalSents: 0, doneSents: 0, isDone: false };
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

      function tokenizeWrText(raw, startIdx = 0) {
        let tokIdx = startIdx;
        const html = String(raw || '').split(/([A-Za-z]+(?:[-'\u2019][A-Za-z]+)*)/g).map(seg => {
          if (/^[A-Za-z]+(?:[-'\u2019][A-Za-z]+)*$/.test(seg)) {
            const idx = tokIdx++;
            return '<span class="hw-wr-word" data-hwword="' + esc(seg) + '" data-hwidx="' + idx + '">' + esc(seg) + '</span>';
          }
          return esc(seg);
        }).join('');
        return { html, nextIdx: tokIdx };
      }

      function normalizeWrAns(str) {
        return String(str || '').toLowerCase().trim().replace(/\\s+/g, ' ');
      }

      function tokenizeTextNodes(raw, isHtml, activeTokIdx = -1) {
        let tokIdx = 0;
        const wrapText = (txt) => String(txt || '').replace(/(&[a-zA-Z0-9#]+;|[A-Za-z]+(?:[-'\u2019][A-Za-z]+)*)/g, (tok) => {
          if (tok.startsWith('&')) return tok;
          const idx = tokIdx++;
          const cls = idx === activeTokIdx ? 'hw-word is-active' : 'hw-word';
          return '<span class="' + cls + '" data-hwword="' + esc(tok) + '" data-hwidx="' + idx + '">' + tok + '</span>';
        });
        if (!isHtml) return wrapText(esc(raw));
        return String(raw || '').split(/(<[^>]+>)/g).map(seg => (seg.startsWith('<') ? seg : wrapText(seg))).join('');
      }

      function lookupHwWord(rawWord, sentVocab) {
        const wClean = String(rawWord || '').trim().replace(/\u2019/g, "'");
        const lk = wClean.toLowerCase();
        const list = Array.isArray(sentVocab) ? sentVocab : [];
        const baseCandidates = [lk];
        if (lk.endsWith("'s") && lk.length > 2) baseCandidates.push(lk.slice(0, -2));
        else if (lk.endsWith("s'") && lk.length > 2) baseCandidates.push(lk.slice(0, -1));
        for (const suf of ["n't", "'re", "'ve", "'ll", "'d", "'m"]) {
          if (lk.endsWith(suf) && lk.length > suf.length + 1) baseCandidates.push(lk.slice(0, -suf.length));
        }

        for (const cand of baseCandidates) {
          const localHit = list.find(v => String(v.word || '').toLowerCase().trim() === cand);
          if (localHit) return { word: localHit.word || cand, ipa: localHit.ipa || '', pos: localHit.pos || '', meaning: localHit.meaning || '', fromSent: true };
        }
        for (const cand of baseCandidates) {
          const dictHit = HOMEWORK_DICT && HOMEWORK_DICT[cand];
          if (dictHit) return { word: cand, ipa: dictHit.ipa || '', pos: dictHit.pos || '', meaning: dictHit.meaning || '', fromSent: false };
        }

        const stems = [];
        for (const b of baseCandidates) {
          if (b.endsWith('ies') && b.length > 4) stems.push(b.slice(0, -3) + 'y');
          if (b.endsWith('ves') && b.length > 4) { stems.push(b.slice(0, -3) + 'f'); stems.push(b.slice(0, -3) + 'fe'); }
          if (b.endsWith('es') && b.length > 3) stems.push(b.slice(0, -2));
          if (b.endsWith('s') && b.length > 3) stems.push(b.slice(0, -1));
          if (b.endsWith('ied') && b.length > 4) stems.push(b.slice(0, -3) + 'y');
          if (b.endsWith('ed') && b.length > 3) {
            const stem = b.slice(0, -2);
            stems.push(stem, b.slice(0, -1));
            if (stem.length >= 4 && stem[stem.length - 1] === stem[stem.length - 2]) stems.push(stem.slice(0, -1));
          }
          if (b.endsWith('ing') && b.length > 4) {
            const stem = b.slice(0, -3);
            stems.push(stem, stem + 'e');
            if (stem.length >= 4 && stem[stem.length - 1] === stem[stem.length - 2]) stems.push(stem.slice(0, -1));
          }
          if (b.endsWith('ier') && b.length > 4) stems.push(b.slice(0, -3) + 'y');
          if (b.endsWith('iest') && b.length > 5) stems.push(b.slice(0, -4) + 'y');
          if (b.endsWith('er') && b.length > 3) stems.push(b.slice(0, -2), b.slice(0, -1));
          if (b.endsWith('est') && b.length > 4) stems.push(b.slice(0, -3), b.slice(0, -2));
          if (b.endsWith('ily') && b.length > 4) stems.push(b.slice(0, -3) + 'y');
          if (b.endsWith('ly') && b.length > 4) stems.push(b.slice(0, -2));
          if (b.includes('-')) {
            for (const part of b.split('-')) {
              if (part.length > 2) stems.push(part);
            }
          }
        }
        for (const st of stems) {
          const localStem = list.find(v => String(v.word || '').toLowerCase().trim() === st);
          if (localStem) return { word: localStem.word || st, ipa: localStem.ipa || '', pos: localStem.pos || '', meaning: localStem.meaning || '', fromSent: true };
          const hit = HOMEWORK_DICT && HOMEWORK_DICT[st];
          if (hit) return { word: st, ipa: hit.ipa || '', pos: hit.pos || '', meaning: hit.meaning || '', fromSent: false };
        }
        return { word: baseCandidates[baseCandidates.length - 1] || wClean, ipa: '', pos: '', meaning: '', fromSent: false };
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
        if (hwPeekAbortCtrl) {
          try { hwPeekAbortCtrl.abort(); } catch (e) {}
          hwPeekAbortCtrl = null;
        }
        patchHwPeekDom();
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

      const HW_IRREG_VERBS = {
        taken: 'take', took: 'take', made: 'make', held: 'hold', found: 'find',
        given: 'give', gave: 'give', shown: 'show', showed: 'show', built: 'build',
        led: 'lead', known: 'know', knew: 'know', written: 'write', wrote: 'write',
        begun: 'begin', began: 'begin', became: 'become', came: 'come', done: 'do',
        did: 'do', gone: 'go', went: 'go', seen: 'see', saw: 'see', thought: 'think',
        brought: 'bring', kept: 'keep', left: 'leave', met: 'meet', paid: 'pay',
        said: 'say', sent: 'send', spent: 'spend', stood: 'stand', told: 'tell',
        understood: 'understand', won: 'win', grew: 'grow', grown: 'grow',
        swung: 'swing', struck: 'strike', driven: 'drive', drove: 'drive',
        split: 'split', spread: 'spread', run: 'run', ran: 'run'
      };
      const HW_STOP_TOKENS = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'for', 'by', 'with', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'and', 'or', 'from', 'into', 'it', 'its', 'that', 'this', 'more', 'than']);
      const HW_BUILTIN_PHRASES = [
        { phrase: 'take place', ipa: '/teɪk pleɪs/', meaning: 'v. phr. 发生，进行，存在' },
        { phrase: 'in order to', ipa: '/ɪn ˈɔːdə(r) tuː/', meaning: 'phr. 为了' },
        { phrase: 'according to', ipa: '/əˈkɔːdɪŋ tuː/', meaning: 'prep. 根据，按照' },
        { phrase: 'due to', ipa: '/djuː tuː/', meaning: 'prep. phr. 由于，因为' },
        { phrase: 'carry out', ipa: '/ˈkæri aʊt/', meaning: 'v. phr. 实施，开展' },
        { phrase: 'lead to', ipa: '/liːd tuː/', meaning: 'v. phr. 导致，引起' },
        { phrase: 'consist of', ipa: '/kənˈsɪst ɒv/', meaning: 'v. phr. 由……组成' },
        { phrase: 'date back', ipa: '/deɪt bæk/', meaning: 'v. phr. 追溯到' },
        { phrase: 'in particular', ipa: '/ɪn pəˈtɪkjələ(r)/', meaning: 'adv. phr. 尤其，特别是' },
        { phrase: 'for the most part', ipa: '/fə ðə ˈməʊst pɑːt/', meaning: 'adv. phr. 大体上' }
      ];

      function getHwWordStems(rawWord) {
        const w = String(rawWord || '').toLowerCase().trim().replace(/\\u2019/g, "'");
        const set = new Set();
        if (!w) return set;
        set.add(w);
        if (HW_IRREG_VERBS[w]) set.add(HW_IRREG_VERBS[w]);
        if (w.endsWith('ies') && w.length > 4) set.add(w.slice(0, -3) + 'y');
        if (w.endsWith('es') && w.length > 3) set.add(w.slice(0, -2));
        if (w.endsWith('s') && w.length > 3) set.add(w.slice(0, -1));
        if (w.endsWith('ied') && w.length > 4) set.add(w.slice(0, -3) + 'y');
        if (w.endsWith('ed') && w.length > 3) {
          set.add(w.slice(0, -2));
          set.add(w.slice(0, -1));
        }
        if (w.endsWith('ing') && w.length > 4) {
          set.add(w.slice(0, -3));
          set.add(w.slice(0, -3) + 'e');
        }
        return set;
      }

      function detectSentencePhrase(rawWord, sentEn, sentPhrases) {
        const stems = getHwWordStems(rawWord);
        if (!stems.size) return null;
        const pool = Array.isArray(sentPhrases) && sentPhrases.length ? sentPhrases : [];
        const matchPool = (list, requireInSent) => {
          const sentLow = String(sentEn || '').toLowerCase();
          for (const item of list) {
            const pText = String((item && item.phrase) || '').trim();
            if (!pText) continue;
            const tokens = pText.toLowerCase().split(/[^a-z-]+/).filter(Boolean);
            const hit = tokens.some(tok => !HW_STOP_TOKENS.has(tok) && stems.has(tok));
            if (!hit) continue;
            if (requireInSent) {
              const core = tokens.filter(t => !HW_STOP_TOKENS.has(t));
              if (!core.every(t => sentLow.includes(t.slice(0, Math.max(3, t.length - 1))))) continue;
            }
            return {
              phrase: pText,
              phraseIpa: String((item && item.ipa) || '').trim(),
              phraseMeaning: String((item && item.meaning) || '').trim()
            };
          }
          return null;
        };
        return matchPool(pool, false) || matchPool(HW_BUILTIN_PHRASES, true);
      }

      function extractHwMsgText(data) {
        const choice = data && data.choices && data.choices[0];
        const msg = choice && choice.message;
        if (!msg) return '';
        const raw = Array.isArray(msg.content)
          ? msg.content.map(p => (p && p.text ? String(p.text) : '')).join('')
          : String(msg.content || '');
        return raw.replace(/<think>[\\s\\S]*?<\\/think>/gi, '').trim();
      }

      async function fetchHwAiExplain(word, sentEn, psgTitle) {
        const cfg = getHwAiCfg();
        if (!cfg || !cfg.apiKey) return { ok: false, error: '未配置 AI Key' };
        if (hwPeekAbortCtrl) {
          try { hwPeekAbortCtrl.abort(); } catch (e) {}
        }
        let url = String(cfg.baseUrl || 'https://api.siliconflow.cn/v1').trim().replace(/\\/+$/, '');
        if (!/\\/chat\\/completions$/i.test(url)) url += '/chat/completions';
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        hwPeekAbortCtrl = ctrl;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 30000) : null;
        const budgets = [1600, 2400];
        let lastErr = '模型无响应';
        try {
          for (let attempt = 0; attempt < budgets.length; attempt++) {
            const res = await fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + cfg.apiKey
              },
              signal: ctrl ? ctrl.signal : undefined,
              body: JSON.stringify({
                model: cfg.model || 'deepseek-ai/DeepSeek-V3',
                temperature: 0.15,
                max_tokens: budgets[attempt],
                messages: [
                  {
                    role: 'system',
                    content: 'You are an authoritative bilingual dictionary combining 《柯林斯高阶英汉双解词典 (Collins COBUILD)》 and 《牛津高阶英汉双解词典 (Oxford Learner\\x27s)》. Return ONLY valid compact JSON: {"lemma":"dictionary base form","ipa":"/uk_ipa/","pos":"part of speech in this sentence (e.g. n./v./adj./v. phr.)","meaning":"柯林斯/牛津该词在当前词性下的精准中文释义（只译该词本身，不吞并相邻词）","dictNote":"柯林斯/牛津权威双解核心定义与典型用法（35字内）","contextExplain":"1句点明该词在本句中的具体含义、形式及搭配角色","commonMeanings":"柯林斯/牛津另1-2个高频义项（附词性）","collocation":"1-2个柯林斯/牛津高频搭配（含中文）","memoryTip":"简短词根/用法提示","phrase":"若该词属于句中固定短语/动词短语（如 has taken place -> take place），填短语原形，否则空串","phraseIpa":"短语英式音标","phraseMeaning":"如：v. phr. 发生，进行"}'
                  },
                  {
                    role: 'user',
                    content: (psgTitle ? psgTitle + '\\n' : '') + 'W: ' + word + '\\nS: ' + sentEn
                  }
                ]
              })
            });
            if (!res.ok) {
              lastErr = 'HTTP ' + res.status;
              if (res.status === 401 || res.status === 403 || res.status === 404) break;
              continue;
            }
            const data = await res.json();
            const txt = extractHwMsgText(data);
            const m = txt.match(/\\{[\\s\\S]*\\}/);
            if (!m) {
              lastErr = txt ? '返回非JSON' : '思考耗时耗尽token';
              continue;
            }
            let parsed = null;
            try { parsed = JSON.parse(m[0]); } catch (je) { lastErr = 'JSON解析失败'; continue; }
            if (!parsed || !parsed.meaning) {
              lastErr = '缺少释义字段';
              continue;
            }
            return {
              ok: true,
              data: {
                lemma: String(parsed.lemma || word).trim(),
                ipa: String(parsed.ipa || '').trim(),
                pos: String(parsed.pos || '').trim(),
                meaning: String(parsed.meaning || '').trim(),
                dictNote: String(parsed.dictNote || '').trim(),
                contextExplain: String(parsed.contextExplain || '').trim(),
                commonMeanings: String(parsed.commonMeanings || '').trim(),
                collocation: String(parsed.collocation || '').trim(),
                memoryTip: String(parsed.memoryTip || '').trim(),
                phrase: String(parsed.phrase || '').trim(),
                phraseIpa: String(parsed.phraseIpa || '').trim(),
                phraseMeaning: String(parsed.phraseMeaning || '').trim(),
                source: '✨ 柯林斯/牛津精解'
              }
            };
          }
          return { ok: false, error: lastErr };
        } catch (e) {
          return { ok: false, error: (e && e.name === 'AbortError') ? '请求超时(30s)' : ((e && e.message) || '网络异常') };
        } finally {
          if (timer) clearTimeout(timer);
          if (hwPeekAbortCtrl === ctrl) hwPeekAbortCtrl = null;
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

      function findHwSentenceById(hw, sentId) {
        if (!hw || !Array.isArray(hw.passages)) return null;
        for (const psg of hw.passages) {
          for (const para of (psg.paragraphs || [])) {
            for (const s of (para.sentences || [])) {
              if (s.id === sentId) return { psg, para, sent: s, paraKey: psg.code + '::' + para.para };
            }
          }
        }
        return null;
      }

      function patchHwPeekDom() {
        document.querySelectorAll('.hw-word.is-active, .hw-wr-word.is-active').forEach(el => el.classList.remove('is-active'));
        const activeSentId = hwActivePeek ? hwActivePeek.sentId : '';
        if (hwActivePeek && hwActivePeek.isWriting) {
          document.querySelectorAll('.hw-peek-slot[data-hwpeekslot]').forEach(slot => {
            const sid = slot.getAttribute('data-hwpeekslot');
            if (sid !== activeSentId) {
              if (slot.innerHTML) slot.innerHTML = '';
              return;
            }
            const sentEl = document.querySelector('.hw-wr-sent[data-hwwrsid="' + sid + '"]');
            if (sentEl && Number.isFinite(hwActivePeek.tokenIdx) && hwActivePeek.tokenIdx >= 0) {
              const wEl = sentEl.querySelector('.hw-wr-word[data-hwidx="' + hwActivePeek.tokenIdx + '"]');
              if (wEl) wEl.classList.add('is-active');
            }
            slot.innerHTML = renderHwInlinePeekCard('', '', { id: sid });
          });
          return;
        }
        const body = document.getElementById('homeworkBody');
        if (!body) return;
        const hw = getActiveHomework('reading');
        body.querySelectorAll('.hw-peek-slot[data-hwpeekslot]').forEach(slot => {
          const sid = slot.getAttribute('data-hwpeekslot');
          if (!hwActivePeek || sid !== activeSentId || !hw) {
            if (slot.innerHTML) slot.innerHTML = '';
            return;
          }
          const found = findHwSentenceById(hw, sid);
          if (!found) {
            slot.innerHTML = '';
            return;
          }
          const cardEl = slot.closest('.hw-sent-card');
          if (cardEl && Number.isFinite(hwActivePeek.tokenIdx) && hwActivePeek.tokenIdx >= 0) {
            const wEl = cardEl.querySelector('.hw-word[data-hwidx="' + hwActivePeek.tokenIdx + '"]');
            if (wEl) wEl.classList.add('is-active');
          }
          slot.innerHTML = renderHwInlinePeekCard(hw.id, hwActivePeek.paraKey, found.sent);
        });
      }

      function renderHwParaCapListHtml(paraKey, capList) {
        if (!Array.isArray(capList) || !capList.length) {
          return '<div style="font-size:12px;color:var(--muted);padding:4px 0;">暂未收录生词</div>';
        }
        return capList.map((cw, ci) => (
          '<div class="hw-cap-item">' +
            '<div style="min-width:0;">' +
              '<strong>' + esc(cw.word) + '</strong> ' +
              (cw.ipa ? '<span style="font-size:11px;color:var(--muted);">' + esc(cw.ipa) + '</span> ' : '') +
              '<button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-speak="' + esc(cw.word) + '">🔊</button>' +
              '<div style="font-size:12px;color:var(--ink-2);">' + esc(cw.meaning || '') + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" style="padding:2px 6px;" data-hwdelcap="' + esc(paraKey) + '|' + ci + '">×</button>' +
          '</div>'
        )).join('');
      }

      function patchHwParaSideDom(hwId, paraKey) {
        const hwState = getHwState();
        const capList = (hwState.capturedWords[hwId] && hwState.capturedWords[hwId][paraKey]) || [];
        document.querySelectorAll('.hw-side-cap-list').forEach(el => {
          if (el.getAttribute('data-hwside') === paraKey) {
            el.innerHTML = renderHwParaCapListHtml(paraKey, capList);
          }
        });
        const hw = getActiveHomework('reading');
        const psg = hw && hw.passages ? (hw.passages[hwPassageIdx] || hw.passages[0]) : null;
        if (hw && psg) {
          const cnt = countPassageStagedWords(hw, psg);
          const btnTop = document.getElementById('btnHwBatchEnrollRv');
          if (btnTop) btnTop.textContent = '📗 整篇生词录入阅读生词本 ' + cnt;
          const btnFoot = document.getElementById('btnHwBatchEnrollRvFooter');
          if (btnFoot) btnFoot.textContent = '📗 整篇生词录入阅读生词本 (' + cnt + ')';
        }
        document.querySelectorAll('.hw-phrase-chip[data-hwaddphrase-pk]').forEach(chip => {
          if (chip.getAttribute('data-hwaddphrase-pk') !== paraKey) return;
          const sid = chip.getAttribute('data-hwaddphrase-sid');
          const pIdx = Number(chip.getAttribute('data-hwaddphrase-idx'));
          const found = hw ? findHwSentenceById(hw, sid) : null;
          const phObj = found && found.sent && Array.isArray(found.sent.phrases) ? found.sent.phrases[pIdx] : null;
          if (!phObj) return;
          const on = isWordInParaNotebook(hwId, paraKey, phObj.phrase);
          chip.classList.toggle('is-staged', on);
          const lastSpan = chip.querySelector('span:last-child');
          if (lastSpan) lastSpan.textContent = on ? '✓' : '+';
        });
        if (hwActivePeek && hwActivePeek.paraKey === paraKey && hwActivePeek.info && hwActivePeek.info.phrase) {
          const phBtn = document.getElementById('btnHwPeekStagePhrase');
          if (phBtn) {
            const phOn = isWordInParaNotebook(hwId, paraKey, hwActivePeek.info.phrase);
            phBtn.classList.toggle('active-nb', phOn);
            phBtn.textContent = phOn ? '✓ 短语已存右侧' : '📓 短语存右侧';
          }
        }
      }

      function openHwInlinePeek(rawWord, paraKey, sentIdx, opts = {}) {
        const hw = getActiveHomework('reading');
        if (!hw) return;
        const psg = hw.passages[hwPassageIdx] || hw.passages[0];
        if (!psg) return;
        const para = (psg.paragraphs || []).find(p => (psg.code + '::' + p.para) === paraKey);
        const sent = para && para.sentences ? para.sentences[sentIdx] : null;
        if (!sent) return;

        const baseInfo = lookupHwWord(rawWord, sent.vocab || []);
        const offlinePhrase = detectSentencePhrase(rawWord, sent.en, sent.phrases || []);
        const cacheKey = makeHwExtKey(rawWord, sent.en);
        const cache = getHwExtCache();
        const rawCached = (!opts.forceRefresh && cache[cacheKey]) ? cache[cacheKey] : null;
        const cachedAi = (rawCached && rawCached.meaning && !rawCached.isError) ? rawCached : null;
        const mySeq = ++hwPeekReqSeq;
        const aiCfg = getHwAiCfg();
        const needAi = !cachedAi || opts.forceRefresh;
        const canFetchAi = Boolean(aiCfg && aiCfg.apiKey && needAi);

        const mergedInfo = cachedAi ? {
          ...baseInfo,
          ...cachedAi,
          ipa: cachedAi.ipa || baseInfo.ipa,
          pos: cachedAi.pos || baseInfo.pos,
          meaning: cachedAi.meaning || baseInfo.meaning,
          phrase: cachedAi.phrase || (offlinePhrase ? offlinePhrase.phrase : ''),
          phraseIpa: cachedAi.phraseIpa || (offlinePhrase ? offlinePhrase.phraseIpa : ''),
          phraseMeaning: cachedAi.phraseMeaning || (offlinePhrase ? offlinePhrase.phraseMeaning : ''),
          source: cachedAi.dictNote ? '✨ 柯林斯/牛津精解' : (cachedAi.source || '✨ 柯林斯/牛津精解')
        } : {
          ...baseInfo,
          ...(offlinePhrase || {}),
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
        patchHwPeekDom();

        if (canFetchAi) {
          fetchHwAiExplain(rawWord, sent.en, psg.code + ' ' + psg.title).then(aiResult => {
            if (mySeq !== hwPeekReqSeq || !hwActivePeek || hwActivePeek.sentId !== sent.id) return;
            hwActivePeek.loadingAi = false;
            if (aiResult && aiResult.ok && aiResult.data) {
              const aiRes = aiResult.data;
              const mergedSave = {
                ...aiRes,
                phrase: aiRes.phrase || (offlinePhrase ? offlinePhrase.phrase : ''),
                phraseIpa: aiRes.phraseIpa || (offlinePhrase ? offlinePhrase.phraseIpa : ''),
                phraseMeaning: aiRes.phraseMeaning || (offlinePhrase ? offlinePhrase.phraseMeaning : '')
              };
              const nextCache = getHwExtCache();
              nextCache[cacheKey] = mergedSave;
              setHwExtCache(nextCache);
              hwActivePeek.info = {
                ...baseInfo,
                ...mergedSave,
                ipa: mergedSave.ipa || baseInfo.ipa,
                pos: mergedSave.pos || baseInfo.pos
              };
            } else {
              const errMsg = (aiResult && aiResult.error) ? aiResult.error : '请求失败';
              hwActivePeek.info = {
                ...hwActivePeek.info,
                aiError: errMsg,
                source: '⚠️ AI失败(' + errMsg + ') · ' + (baseInfo.fromSent ? '本句核心词' : (baseInfo.meaning ? '离线词库' : '外链速查'))
              };
            }
            patchHwPeekDom();
          });
        }
      }

      function openHwSimplePeek(rawWord, sentId, sentEn, title, tokenIdx, opts = {}) {
        const baseInfo = lookupHwWord(rawWord, []);
        const offlinePhrase = detectSentencePhrase(rawWord, sentEn, []);
        const cacheKey = makeHwExtKey(rawWord, sentEn);
        const cache = getHwExtCache();
        const rawCached = (!opts.forceRefresh && cache[cacheKey]) ? cache[cacheKey] : null;
        const cachedAi = (rawCached && rawCached.meaning && !rawCached.isError) ? rawCached : null;
        const mySeq = ++hwPeekReqSeq;
        const aiCfg = getHwAiCfg();
        const needAi = !cachedAi || opts.forceRefresh;
        const canFetchAi = Boolean(aiCfg && aiCfg.apiKey && needAi);

        const mergedInfo = cachedAi ? {
          ...baseInfo,
          ...cachedAi,
          ipa: cachedAi.ipa || baseInfo.ipa,
          pos: cachedAi.pos || baseInfo.pos,
          meaning: cachedAi.meaning || baseInfo.meaning,
          phrase: cachedAi.phrase || (offlinePhrase ? offlinePhrase.phrase : ''),
          phraseIpa: cachedAi.phraseIpa || (offlinePhrase ? offlinePhrase.phraseIpa : ''),
          phraseMeaning: cachedAi.phraseMeaning || (offlinePhrase ? offlinePhrase.phraseMeaning : ''),
          source: cachedAi.dictNote ? '✨ 柯林斯/牛津精解' : (cachedAi.source || '✨ 柯林斯/牛津精解')
        } : {
          ...baseInfo,
          ...(offlinePhrase || {}),
          contextExplain: '',
          source: baseInfo.meaning ? '离线词库' : '外链速查'
        };

        hwActivePeek = {
          isWriting: true,
          sentId,
          sentEn,
          title,
          paraKey: '',
          sentIdx: -1,
          tokenIdx: Number.isFinite(tokenIdx) ? tokenIdx : -1,
          displayWord: rawWord,
          info: mergedInfo,
          loadingAi: canFetchAi
        };
        patchHwPeekDom();

        if (canFetchAi) {
          fetchHwAiExplain(rawWord, sentEn, title).then(aiResult => {
            if (mySeq !== hwPeekReqSeq || !hwActivePeek || !hwActivePeek.isWriting || hwActivePeek.sentId !== sentId) return;
            hwActivePeek.loadingAi = false;
            if (aiResult && aiResult.ok && aiResult.data) {
              const aiRes = aiResult.data;
              const mergedSave = {
                ...aiRes,
                phrase: aiRes.phrase || (offlinePhrase ? offlinePhrase.phrase : ''),
                phraseIpa: aiRes.phraseIpa || (offlinePhrase ? offlinePhrase.phraseIpa : ''),
                phraseMeaning: aiRes.phraseMeaning || (offlinePhrase ? offlinePhrase.phraseMeaning : '')
              };
              const nextCache = getHwExtCache();
              nextCache[cacheKey] = mergedSave;
              setHwExtCache(nextCache);
              hwActivePeek.info = {
                ...baseInfo,
                ...mergedSave,
                ipa: mergedSave.ipa || baseInfo.ipa,
                pos: mergedSave.pos || baseInfo.pos
              };
            } else {
              const errMsg = (aiResult && aiResult.error) ? aiResult.error : '请求失败';
              hwActivePeek.info = {
                ...hwActivePeek.info,
                aiError: errMsg,
                source: '⚠️ AI失败(' + errMsg + ') · ' + (baseInfo.meaning ? '离线词库' : '外链速查')
              };
            }
            patchHwPeekDom();
          });
        }
      }

      function renderHwInlinePeekCard(hwId, paraKey, sent) {
        if (!hwActivePeek || hwActivePeek.sentId !== sent.id) return '';
        const info = hwActivePeek.info || {};
        const saveWord = String(info.lemma || info.word || hwActivePeek.displayWord || '').trim();
        const staged = isWordInParaNotebook(hwId, paraKey, saveWord) || isWordInParaNotebook(hwId, paraKey, hwActivePeek.displayWord);
        const phraseText = String(info.phrase || '').trim();
        const showPhraseBar = Boolean(phraseText && phraseText.toLowerCase() !== hwActivePeek.displayWord.toLowerCase());
        const phraseStaged = showPhraseBar && paraKey && isWordInParaNotebook(hwId, paraKey, phraseText);
        const qWord = encodeURIComponent(saveWord.toLowerCase());
        const qSlug = encodeURIComponent(saveWord.toLowerCase().replace(/\\s+/g, '-'));
        const collinsUrl = 'https://www.collinsdictionary.com/dictionary/english/' + qSlug;
        const oxfordUrl = 'https://www.oxfordlearnersdictionaries.com/definition/english/' + qSlug;
        const cambridgeUrl = 'https://dictionary.cambridge.org/dictionary/english-chinese-simplified/' + qSlug;
        const youdaoUrl = 'https://dict.youdao.com/result?word=' + qWord + '&lang=en';
        const eudicUrl = 'https://dict.eudic.net/dicts/en/' + qWord;
        const lemmaTag = (info.lemma && info.lemma.toLowerCase() !== hwActivePeek.displayWord.toLowerCase())
          ? ('<span style="font-size:12px;color:var(--muted);">原形 ' + esc(info.lemma) + '</span>')
          : '';

        return '<div class="rd-peek-card is-inline" id="hwInlinePeekCard">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
            '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
              '<strong style="font-family:var(--font-serif);font-size:19px;color:var(--ink);">' + esc(hwActivePeek.displayWord) + '</strong>' +
              lemmaTag +
              (info.ipa ? '<span style="font-size:12.5px;color:var(--muted);">' + esc(info.ipa) + '</span>' : '') +
              '<button type="button" class="btn btn-sm" data-speak="' + esc(hwActivePeek.displayWord) + '" style="min-height:26px;padding:2px 8px;font-size:12px;">🔊</button>' +
            '</div>' +
            '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">' +
              '<span style="font-size:11.5px;color:' + (info.aiError ? 'var(--crimson)' : 'var(--muted)') + ';font-weight:700;">' + esc(hwActivePeek.loadingAi ? '⏳ 柯林斯/牛津语境解析中...' : (info.source || '词典释义')) + '</span>' +
              '<button type="button" class="rd-act-btn" id="btnHwPeekRetry">🔄 重查</button>' +
              (paraKey ? ('<button type="button" class="qs-btn' + (staged ? ' active-nb' : '') + '" id="btnHwPeekStage">' + (staged ? '✓ 已存右侧' : '📓 暂存右侧') + '</button>') : '') +
              '<button type="button" class="rd-act-btn" id="btnHwPeekClose">×</button>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:15px;font-weight:800;color:var(--ink);margin-bottom:5px;">' +
            (info.pos && info.meaning && !/^(?:v|n|adj|adv|prep|conj|pron|phr)\./i.test(String(info.meaning).trim()) ? ('<span class="pill pill-cobalt" style="padding:1px 6px;font-size:11px;margin-right:5px;">' + esc(info.pos) + '</span>') : '') +
            esc(info.meaning || '暂无离线释义，可点下方词典直查或右侧手动记录') +
          '</div>' +
          (showPhraseBar ? (
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--emerald-soft);border:1px solid var(--emerald-bd);border-radius:10px;padding:6px 10px;margin:6px 0 7px;">' +
              '<div style="font-size:12.5px;color:var(--ink);">' +
                '<strong style="color:var(--emerald);">🧩 句中短语：</strong>' +
                '<strong>' + esc(phraseText) + '</strong> ' +
                (info.phraseIpa ? '<span style="font-size:11.5px;color:var(--muted);">' + esc(info.phraseIpa) + '</span> ' : '') +
                (info.phraseMeaning ? ('<span>— ' + esc(info.phraseMeaning) + '</span>') : '') +
              '</div>' +
              (paraKey ? ('<button type="button" class="qs-btn' + (phraseStaged ? ' active-nb' : '') + '" id="btnHwPeekStagePhrase">' + (phraseStaged ? '✓ 短语已存右侧' : '📓 短语存右侧') + '</button>') : '') +
            '</div>'
          ) : '') +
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

      function countSpWordsAndPace(txt) {
        const words = String(txt || '').trim().split(/\\s+/).filter(Boolean);
        const wc = words.length;
        const sec = wc ? Math.max(1, Math.round(wc / 2.2)) : 0;
        const isSweet = sec >= 22 && sec <= 38;
        return { wc, sec, isSweet };
      }

      function buildSpeakingDocxBlob(hw) {
        const hwState = getHwState();
        const drafts = (hwState.speakingDrafts && hwState.speakingDrafts[hw.id]) || {};
        const headerLine = hw.course + '——' + hw.title;
        const parasXml = [
          '<w:p><w:pPr><w:spacing w:after="240"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t xml:space="preserve">' +
          xmlEsc(headerLine) + '</w:t></w:r></w:p>'
        ];
        (hw.questions || []).forEach((q, idx) => {
          parasXml.push(
            '<w:p><w:pPr><w:spacing w:before="140" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">' +
            xmlEsc((idx + 1) + '. ' + q.en) + '</w:t></w:r></w:p>'
          );
          const ans = String(drafts[q.id] || '').trim() || '（暂未填写口语稿）';
          for (const line of ans.split(/\\r?\\n/)) {
            parasXml.push(
              '<w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
              xmlEsc(line) + '</w:t></w:r></w:p>'
            );
          }
        });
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

      function openSpeakingPdfPrint(hw) {
        const hwState = getHwState();
        const drafts = (hwState.speakingDrafts && hwState.speakingDrafts[hw.id]) || {};
        const headerLine = hw.course + '——' + hw.title;
        const blocks = (hw.questions || []).map((q, idx) => {
          const ans = String(drafts[q.id] || '').trim();
          return '<div class="item"><p class="q">' + esc((idx + 1) + '. ' + q.en) + '</p>' +
            (ans ? '<p class="a">' + esc(ans).replace(/\\n/g, '<br/>') + '</p>' : '<p class="a muted">（暂未填写口语稿）</p>') +
            '</div>';
        }).join('');
        const win = window.open('', '_blank');
        if (!win) { showToast('请允许弹出窗口以导出 PDF'); return; }
        win.document.write(
          '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>' + esc(headerLine) + '<\\/title>' +
          '<style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:760px;margin:28px auto;padding:0 20px;color:#111;line-height:1.65;}' +
          'h1{font-size:19px;margin:0 0 18px;border-bottom:1px solid #ddd;padding-bottom:8px;}' +
          '.item{margin-bottom:16px;page-break-inside:avoid;}' +
          '.q{font-family:Georgia,serif;font-size:15px;font-weight:700;margin:0 0 5px;}' +
          '.a{font-size:14px;color:#222;margin:0;}.muted{color:#888;}<\\/style><\\/head><body>' +
          '<h1>' + esc(headerLine) + '</h1>' + blocks + '<\\/body><\\/html>'
        );
        win.document.close();
        setTimeout(() => { win.focus(); win.print(); }, 250);
      }

      function buildWritingDocxBlob(hw) {
        const hwState = getHwState();
        const ansMap = (hwState.writingAnswers && hwState.writingAnswers[hw.id]) || {};
        const optMap = {};
        for (const o of (hw.matchingOptions || [])) optMap[o.key] = o.text;
        const headerLine = hw.course + '——' + hw.title;
        const parasXml = [
          '<w:p><w:pPr><w:spacing w:after="240"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t xml:space="preserve">' +
          xmlEsc(headerLine) + '</w:t></w:r></w:p>',
          '<w:p><w:pPr><w:spacing w:before="140" w:after="80"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">一、配对练习</w:t></w:r></w:p>'
        ];
        (hw.matching || []).forEach((m, idx) => {
          const picked = String(ansMap[m.id] || '').trim().toUpperCase();
          const conn = picked ? (picked + '. ' + (optMap[picked] || '')) : '______';
          parasXml.push(
            '<w:p><w:pPr><w:spacing w:after="80"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
            xmlEsc((idx + 1) + '. ' + m.main + ' [' + conn + '] ' + m.clause) + '</w:t></w:r></w:p>'
          );
        });
        parasXml.push('<w:p><w:pPr><w:spacing w:before="160" w:after="80"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">二、填空练习</w:t></w:r></w:p>');
        (hw.fillBlanks || []).forEach((f, idx) => {
          const val = String(ansMap[f.id] || '').trim() || '______';
          parasXml.push(
            '<w:p><w:pPr><w:spacing w:after="80"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
            xmlEsc((idx + 1) + '. ' + f.before + '[' + val + ']' + f.after) + '</w:t></w:r></w:p>'
          );
        });
        parasXml.push('<w:p><w:pPr><w:spacing w:before="160" w:after="80"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">三、翻译句子练习</w:t></w:r></w:p>');
        (hw.translations || []).forEach(t => {
          const val = String(ansMap[t.id] || '').trim() || '（暂未作答）';
          parasXml.push(
            '<w:p><w:pPr><w:spacing w:before="80" w:after="40"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
            xmlEsc(t.zh) + '</w:t></w:r></w:p>'
          );
          parasXml.push(
            '<w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
            xmlEsc(val) + '</w:t></w:r></w:p>'
          );
        });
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

      function openWritingPdfPrint(hw) {
        const hwState = getHwState();
        const ansMap = (hwState.writingAnswers && hwState.writingAnswers[hw.id]) || {};
        const optMap = {};
        for (const o of (hw.matchingOptions || [])) optMap[o.key] = o.text;
        const headerLine = hw.course + '——' + hw.title;
        const sec1 = (hw.matching || []).map((m, idx) => {
          const picked = String(ansMap[m.id] || '').trim().toUpperCase();
          const conn = picked ? (picked + '. ' + (optMap[picked] || '')) : '______';
          return '<div class="item"><p class="en">' + esc((idx + 1) + '. ' + m.main + ' [' + conn + '] ' + m.clause) + '</p></div>';
        }).join('');
        const sec2 = (hw.fillBlanks || []).map((f, idx) => {
          const val = String(ansMap[f.id] || '').trim() || '______';
          return '<div class="item"><p class="en">' + esc((idx + 1) + '. ' + f.before + '[' + val + ']' + f.after) + '</p></div>';
        }).join('');
        const sec3 = (hw.translations || []).map(t => {
          const val = String(ansMap[t.id] || '').trim();
          return '<div class="item"><p class="zh">' + esc(t.zh) + '</p><p class="en">' +
            (val ? esc(val) : '<span style="color:#888;">（暂未作答）</span>') + '</p></div>';
        }).join('');
        const win = window.open('', '_blank');
        if (!win) { showToast('请允许弹出窗口以导出 PDF'); return; }
        win.document.write(
          '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>' + esc(headerLine) + '<\\/title>' +
          '<style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:760px;margin:28px auto;padding:0 20px;color:#111;line-height:1.65;}' +
          'h1{font-size:19px;margin:0 0 16px;border-bottom:1px solid #ddd;padding-bottom:8px;}' +
          'h2{font-size:15.5px;margin:18px 0 8px;color:#1d4ed8;}' +
          '.item{margin-bottom:10px;page-break-inside:avoid;}' +
          '.en{font-family:Georgia,serif;font-size:14.5px;margin:2px 0;}' +
          '.zh{font-size:14px;font-weight:700;margin:0 0 3px;}<\\/style><\\/head><body>' +
          '<h1>' + esc(headerLine) + '</h1><h2>一、配对练习</h2>' + sec1 +
          '<h2>二、填空练习</h2>' + sec2 + '<h2>三、翻译句子练习</h2>' + sec3 + '<\\/body><\\/html>'
        );
        win.document.close();
        setTimeout(() => { win.focus(); win.print(); }, 250);
      }

      async function gradeHwWritingTrans(hw, tid) {
        const cfg = getHwAiCfg();
        if (!cfg || !cfg.apiKey) {
          showToast('请先在训练台配置 AI Key，或先对照参考译文自查');
          return;
        }
        const tItem = (hw.translations || []).find(t => t.id === tid);
        if (!tItem) return;
        const hwState = getHwState();
        const ans = String((hwState.writingAnswers && hwState.writingAnswers[hw.id] && hwState.writingAnswers[hw.id][tid]) || '').trim();
        if (!ans) {
          showToast('请先输入你的英文翻译再点击批改');
          return;
        }
        hwWritingAiLoading[tid] = true;
        renderKeepScroll(() => renderHomeworkView());
        let url = String(cfg.baseUrl || 'https://api.siliconflow.cn/v1').trim().replace(/\\/+$/, '');
        if (!/\\/chat\\/completions$/i.test(url)) url += '/chat/completions';
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + cfg.apiKey
            },
            body: JSON.stringify({
              model: cfg.model || 'deepseek-ai/DeepSeek-V3',
              temperature: 0.2,
              max_tokens: 450,
              messages: [
                {
                  role: 'system',
                  content: '你是雅思写作 7.5+ 名师。请用简洁中文分3点批改学生翻译（总字数不超过160字）：1. 逻辑连词与结构点评（特别排查 although...but 等中式语法错误）；2. 语法与用词纠错；3. 给出1句自然地道的 Band 7.5 升级表达。'
                },
                {
                  role: 'user',
                  content: '中文原句：' + tItem.zh + '\\n学生翻译：' + ans + '\\n参考提示：' + (tItem.logicTip || '')
                }
              ]
            })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          const txt = data && data.choices && data.choices[0] && data.choices[0].message ? String(data.choices[0].message.content || '').trim() : '';
          hwWritingAiFeedback[tid] = txt || 'AI 未返回有效内容，请稍后重试。';
        } catch (err) {
          hwWritingAiFeedback[tid] = '⚠️ AI 批改失败：' + (err && err.message ? err.message : '网络异常');
        } finally {
          hwWritingAiLoading[tid] = false;
          renderKeepScroll(() => renderHomeworkView());
        }
      }

      function buildWTransDocxBlob(items, title) {
        const drafts = (fullState.dailyCheckin && fullState.dailyCheckin.writingTransDrafts) || {};
        const aiMap = (fullState.dailyCheckin && fullState.dailyCheckin.writingTransAiFeedback) || {};
        const parasXml = [
          '<w:p><w:pPr><w:spacing w:after="220"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="30"/></w:rPr><w:t xml:space="preserve">' +
          xmlEsc(title) + '</w:t></w:r></w:p>'
        ];
        items.forEach(it => {
          const idKey = String(it.id);
          const ans = String(drafts[idKey] || '').trim() || '（暂未作答）';
          const aiTxt = String(aiMap[idKey] || wTransAiFeedback[idKey] || '').trim();
          parasXml.push(
            '<w:p><w:pPr><w:spacing w:before="140" w:after="50"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' +
            xmlEsc('#' + it.id + ' · ' + it.zh) + '</w:t></w:r></w:p>'
          );
          parasXml.push(
            '<w:p><w:pPr><w:spacing w:after="50"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">我的翻译：</w:t></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">' +
            xmlEsc(ans) + '</w:t></w:r></w:p>'
          );
          if (aiTxt && !aiTxt.startsWith('⚠️')) {
            const lines = aiTxt.split(/\\r?\\n/).filter(Boolean);
            lines.forEach((ln, li) => {
              parasXml.push(
                '<w:p><w:pPr><w:spacing w:after="35"/></w:pPr>' +
                (li === 0 ? '<w:r><w:rPr><w:b/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">AI 批改意见：</w:t></w:r>' : '') +
                '<w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">' + xmlEsc(ln) + '</w:t></w:r></w:p>'
              );
            });
          }
          if (it.correct) {
            parasXml.push(
              '<w:p><w:pPr><w:spacing w:after="45"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">参考答案：</w:t></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">' +
              xmlEsc(it.correct) + '</w:t></w:r></w:p>'
            );
          }
          if (it.expanded) {
            parasXml.push(
              '<w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">7分扩充句：</w:t></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">' +
              xmlEsc(it.expanded) + '</w:t></w:r></w:p>'
            );
          }
        });
        const docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          parasXml.join('') +
          '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>' +
          '</w:body></w:document>';
        const ctXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.relationships+xml"/>' +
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

      function openWTransPdfPrint(items, title) {
        const drafts = (fullState.dailyCheckin && fullState.dailyCheckin.writingTransDrafts) || {};
        const aiMap = (fullState.dailyCheckin && fullState.dailyCheckin.writingTransAiFeedback) || {};
        const blocks = items.map(it => {
          const idKey = String(it.id);
          const ans = String(drafts[idKey] || '').trim();
          const aiTxt = String(aiMap[idKey] || wTransAiFeedback[idKey] || '').trim();
          return '<div class="item">' +
            '<p class="zh">' + esc('#' + it.id + ' · ' + it.zh) + '</p>' +
            '<p class="en"><strong>我的翻译：</strong>' + (ans ? esc(ans) : '<span style="color:#888;">（暂未作答）</span>') + '</p>' +
            (aiTxt && !aiTxt.startsWith('⚠️') ? '<div class="ai"><strong>AI 批改意见：</strong><br/>' + esc(aiTxt).replace(/\\n/g, '<br/>') + '</div>' : '') +
            (it.correct ? '<p class="ref"><strong>参考答案：</strong>' + esc(it.correct) + '</p>' : '') +
            (it.expanded ? '<p class="exp"><strong>7分扩充句：</strong>' + esc(it.expanded) + '</p>' : '') +
          '</div>';
        }).join('');
        const win = window.open('', '_blank');
        if (!win) { showToast('请允许弹出窗口以导出 PDF'); return; }
        win.document.write(
          '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>' + esc(title) + '<\\/title>' +
          '<style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:760px;margin:28px auto;padding:0 20px;color:#111;line-height:1.6;}' +
          'h1{font-size:19px;margin:0 0 16px;border-bottom:1px solid #ddd;padding-bottom:8px;}' +
          '.item{margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #eee;page-break-inside:avoid;}' +
          '.zh{font-size:14px;font-weight:700;margin:0 0 4px;}' +
          '.en,.ref,.exp{font-family:Georgia,"PingFang SC","Microsoft YaHei",serif;font-size:13.5px;margin:3px 0;}' +
          '.ref{color:#15803d;}.exp{color:#1d4ed8;}' +
          '.ai{font-size:12.5px;color:#333;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:6px 9px;margin:5px 0;}<\\/style><\\/head><body>' +
          '<h1>' + esc(title) + '</h1>' + blocks + '<\\/body><\\/html>'
        );
        win.document.close();
        setTimeout(() => { win.focus(); win.print(); }, 250);
      }

      function getCurrentSimonCtx() {
        const ck = fullState.dailyCheckin || {};
        const sk = ck.simonKind || 't2';
        const isT2 = sk === 't2';
        const list = isT2 ? (MATERIALS.simonTask2 || []) : (MATERIALS.simonTask1 || []);
        const cKey = isT2 ? 'simonT2' : 'simonT1';
        const b = sliceBatch(list, cKey, 1);
        const item = b.items[0];
        if (!item) return null;
        const sKey = sk + '-' + item.id;
        const intData = (SIMON_INTENSIVE && SIMON_INTENSIVE[sKey]) || (ck.simonAiCache && ck.simonAiCache[sKey]) || null;
        const note = String((ck.simonNotes && ck.simonNotes[sKey]) || '');
        return { sk, item, sKey, intData, note };
      }

      function buildSimonDocxBlob(ctx) {
        const { item, intData, note } = ctx;
        const parasXml = [
          '<w:p><w:pPr><w:spacing w:after="200"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="30"/></w:rPr><w:t xml:space="preserve">' +
          xmlEsc('Simon 9分范文精读——' + (item.title || '')) + '</w:t></w:r></w:p>'
        ];
        if (item.prompt) {
          parasXml.push('<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' + xmlEsc('题目：' + item.prompt) + '</w:t></w:r></w:p>');
        }
        if (intData && Array.isArray(intData.paragraphs)) {
          intData.paragraphs.forEach((p, idx) => {
            parasXml.push('<w:p><w:pPr><w:spacing w:before="120" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">' + xmlEsc('第 ' + (idx + 1) + ' 段' + (p.role ? ' · ' + p.role : '')) + '</w:t></w:r></w:p>');
            (p.sentences || []).forEach(s => {
              parasXml.push('<w:p><w:pPr><w:spacing w:after="40"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' + xmlEsc(s.en || '') + '</w:t></w:r></w:p>');
              if (s.backbone) parasXml.push('<w:p><w:pPr><w:spacing w:after="30"/></w:pPr><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">' + xmlEsc('主干：' + s.backbone) + '</w:t></w:r></w:p>');
              if (s.zh) parasXml.push('<w:p><w:pPr><w:spacing w:after="80"/></w:pPr><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">' + xmlEsc('译文：' + s.zh) + '</w:t></w:r></w:p>');
            });
          });
        } else {
          parasXml.push('<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' + xmlEsc(item.essay || '') + '</w:t></w:r></w:p>');
        }
        parasXml.push('<w:p><w:pPr><w:spacing w:before="140" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">精读笔记 / 仿写</w:t></w:r></w:p>');
        parasXml.push('<w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' + xmlEsc(note || '（暂未填写笔记）') + '</w:t></w:r></w:p>');

        const docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          parasXml.join('') +
          '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>' +
          '</w:body></w:document>';
        const ctXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.relationships+xml"/>' +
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

      function openSimonPdfPrint(ctx) {
        const { item, intData, note } = ctx;
        const headerLine = 'Simon 9分范文精读——' + (item.title || '');
        let bodyHtml = '';
        if (intData && Array.isArray(intData.paragraphs)) {
          bodyHtml = intData.paragraphs.map((p, idx) => (
            '<div class="para"><h2>第 ' + (idx + 1) + ' 段' + (p.role ? ' · ' + esc(p.role) : '') + '</h2>' +
            (p.sentences || []).map(s => (
              '<div class="sent"><p class="en">' + esc(s.en || '') + '</p>' +
              (s.backbone ? '<p class="bb">主干：' + esc(s.backbone) + '</p>' : '') +
              (s.zh ? '<p class="zh">译文：' + esc(s.zh) + '</p>' : '') +
              '</div>'
            )).join('') + '</div>'
          )).join('');
        } else {
          bodyHtml = '<p class="en" style="white-space:pre-line;">' + esc(item.essay || '') + '</p>';
        }
        const win = window.open('', '_blank');
        if (!win) { showToast('请允许弹出窗口以导出 PDF'); return; }
        win.document.write(
          '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>' + esc(headerLine) + '<\\/title>' +
          '<style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:760px;margin:28px auto;padding:0 20px;color:#111;line-height:1.6;}' +
          'h1{font-size:19px;margin:0 0 14px;border-bottom:1px solid #ddd;padding-bottom:8px;}' +
          'h2{font-size:14.5px;margin:14px 0 6px;color:#1d4ed8;}' +
          '.sent{margin-bottom:8px;page-break-inside:avoid;}' +
          '.en{font-family:Georgia,serif;font-size:14px;margin:0 0 2px;}' +
          '.bb{font-size:12.5px;color:#047857;margin:0 0 2px;}' +
          '.zh{font-size:13px;color:#333;margin:0;}<\\/style><\\/head><body>' +
          '<h1>' + esc(headerLine) + '</h1>' +
          (item.prompt ? '<p><strong>题目：</strong>' + esc(item.prompt) + '</p>' : '') +
          bodyHtml + '<h2>精读笔记 / 仿写</h2><p>' + (note ? esc(note).replace(/\\n/g, '<br/>') : '<span style="color:#888;">（暂未填写笔记）</span>') + '</p><\\/body><\\/html>'
        );
        win.document.close();
        setTimeout(() => { win.focus(); win.print(); }, 250);
      }

      async function analyzeSimonEssayWithAi(sKey, item) {
        const cfg = getHwAiCfg();
        if (!cfg || !cfg.apiKey) {
          showToast('请先在训练台右上角配置 AI Key，再一键生成逐句精读');
          return;
        }
        simonAiLoadingKey = sKey;
        renderKeepScroll();
        let url = String(cfg.baseUrl || 'https://api.siliconflow.cn/v1').trim().replace(/\\/+$/, '');
        if (!/\\/chat\\/completions$/i.test(url)) url += '/chat/completions';
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + cfg.apiKey
            },
            body: JSON.stringify({
              model: cfg.model || 'deepseek-ai/DeepSeek-V3',
              temperature: 0.15,
              max_tokens: 2800,
              messages: [
                {
                  role: 'system',
                  content: 'You are an IELTS 9.0 writing tutor. Return ONLY valid JSON: {"paragraphs":[{"role":"段落功能简述(如引言段/主体段1)","sentences":[{"en":"exact original sentence","backbone":"主 [主] + 谓 [谓] + 宾/表（简短从句说明）","zh":"流畅精准中文翻译"}]}]}. Preserve every original English sentence verbatim across paragraphs.'
                },
                {
                  role: 'user',
                  content: 'Title: ' + (item.title || '') + '\\n' + (item.prompt ? 'Prompt: ' + item.prompt + '\\n' : '') + 'Essay:\\n' + (item.essay || '')
                }
              ]
            })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          const txt = data && data.choices && data.choices[0] && data.choices[0].message ? String(data.choices[0].message.content || '') : '';
          const m = txt.match(/\\{[\\s\\S]*\\}/);
          if (!m) throw new Error('解析 JSON 失败');
          const parsed = JSON.parse(m[0]);
          if (!parsed || !Array.isArray(parsed.paragraphs) || !parsed.paragraphs.length) throw new Error('返回结构为空');
          if (!fullState.dailyCheckin.simonAiCache || typeof fullState.dailyCheckin.simonAiCache !== 'object') {
            fullState.dailyCheckin.simonAiCache = {};
          }
          fullState.dailyCheckin.simonAiCache[sKey] = parsed;
          saveAndSync();
          showToast('✨ 已生成逐句精读并云端缓存');
        } catch (err) {
          showToast('⚠️ 生成失败：' + (err && err.message ? err.message : '网络异常'));
        } finally {
          simonAiLoadingKey = '';
          renderKeepScroll();
        }
      }

      async function checkWTransWithAi(item, opts = {}) {
        const cfg = getHwAiCfg();
        if (!cfg || !cfg.apiKey) {
          if (!opts.silent) showToast('请先在训练台右上角配置 AI Key');
          return;
        }
        const idKey = String(item.id);
        const drafts = (fullState.dailyCheckin && fullState.dailyCheckin.writingTransDrafts) || {};
        const ans = String(drafts[idKey] || '').trim();
        if (!ans) {
          if (!opts.silent) showToast('请先输入英文翻译再检查');
          return;
        }
        if (String(wTransAiFeedback[idKey] || '').startsWith('⚠️')) {
          delete wTransAiFeedback[idKey];
        }
        wTransAiLoading[idKey] = true;
        if (!opts.skipRender) renderKeepScroll();
        let url = String(cfg.baseUrl || 'https://api.siliconflow.cn/v1').trim().replace(/\\/+$/, '');
        if (!/\\/chat\\/completions$/i.test(url)) url += '/chat/completions';
        const modelName = cfg.model || 'deepseek-ai/DeepSeek-V3';
        try {
          let txt = '';
          let lastFinish = '';
          let lastHasReasoning = false;
          const budgets = [2048, 2800];
          for (let attempt = 0; attempt < budgets.length; attempt++) {
            const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timer = ctrl ? setTimeout(() => ctrl.abort(), 35000) : null;
            let res;
            try {
              res = await fetch(url, {
                method: 'POST',
                signal: ctrl ? ctrl.signal : undefined,
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: 'Bearer ' + cfg.apiKey
                },
                body: JSON.stringify({
                  model: modelName,
                  temperature: 0.2,
                  max_tokens: budgets[attempt],
                  messages: [
                    {
                      role: 'system',
                      content: '你是严苛但鼓励型的雅思写作6.5-7.0考官。请用详细清晰的中文按以下3部分批改学生翻译（不要直接照抄给出参考答案全文，但每个错误都必须讲清具体原因）：\\n1. 评级：✅ 达到6.5-7 / ⚠️ 需微调 / ❌ 有语法硬伤\\n2. 逐条纠错（若无错误写“无明显语法硬伤”；若有错误，每个错误单独换行，严格使用格式：• [错误类型] 原文 → 改正 ｜ 具体原因；错误类型从“拼写/主谓一致/冠词/单复数/词性/介词搭配/从句结构/中式表达”中选，原因要讲透）\\n3. 6.5-7分提升建议：给1-2条具体改写思路，并说明为什么这样改更地道。'
                    },
                    {
                      role: 'user',
                      content: '中文：' + item.zh + '\\n学生翻译：' + ans
                    }
                  ]
                })
              });
            } finally {
              if (timer) clearTimeout(timer);
            }
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            const choice = data && data.choices && data.choices[0];
            const msg = choice && choice.message;
            lastFinish = choice && choice.finish_reason ? String(choice.finish_reason) : '';
            lastHasReasoning = Boolean(msg && msg.reasoning_content && String(msg.reasoning_content).trim());
            const raw = msg && Array.isArray(msg.content)
              ? msg.content.map(p => (p && p.text ? String(p.text) : '')).join('')
              : (msg ? String(msg.content || '') : '');
            txt = raw.replace(/<think>[\\s\\S]*?<\\/think>/gi, '').trim();
            if (txt) break;
          }
          if (txt) {
            if (!fullState.dailyCheckin.writingTransAiFeedback || typeof fullState.dailyCheckin.writingTransAiFeedback !== 'object') {
              fullState.dailyCheckin.writingTransAiFeedback = {};
            }
            fullState.dailyCheckin.writingTransAiFeedback[idKey] = txt;
            wTransAiFeedback[idKey] = txt;
            saveAndSync();
          } else {
            wTransAiFeedback[idKey] = '⚠️ AI 未返回有效意见（模型: ' + modelName + '，状态: ' + (lastFinish || 'unknown') + (lastHasReasoning ? '，思考耗尽额度' : '') + '），请重试或切换模型。';
          }
        } catch (err) {
          wTransAiFeedback[idKey] = (err && err.name === 'AbortError')
            ? '⚠️ 请求超时（35s），请点击重试。'
            : ('⚠️ 检查失败：' + (err && err.message ? err.message : '网络异常'));
        } finally {
          wTransAiLoading[idKey] = false;
          if (!opts.skipRender) renderKeepScroll();
        }
      }

      async function checkWTransBatch() {
        const cfg = getHwAiCfg();
        if (!cfg || !cfg.apiKey) {
          showToast('请先在训练台右上角配置 AI Key');
          return;
        }
        const all = MATERIALS.writingTrans100 || [];
        const b = sliceBatch(all, 'writingTrans', 5);
        const drafts = (fullState.dailyCheckin && fullState.dailyCheckin.writingTransDrafts) || {};
        const filled = b.items.filter(it => String(drafts[String(it.id)] || '').trim().length > 0);
        if (!filled.length) {
          showToast('本批暂无已填写的翻译句子');
          return;
        }
        wTransBatchChecking = true;
        renderKeepScroll();
        try {
          for (let i = 0; i < filled.length; i++) {
            await checkWTransWithAi(filled[i], { silent: true });
          }
        } finally {
          wTransBatchChecking = false;
          renderKeepScroll();
        }
      }

      function getArchivedReadingPassages() {
        const list = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.assignments)) ? HOMEWORK_DATA.assignments : [];
        const hwState = getHwState();
        const out = [];
        for (const hw of list) {
          if ((hw.subject || 'reading') !== 'reading') continue;
          for (const psg of (hw.passages || [])) {
            if (isPassageArchived(hw, psg, hwState)) {
              out.push({
                hw,
                psg,
                key: getHwArchiveKey(hw, psg),
                completedAt: getPassageCompletedDate(hw, psg, hwState)
              });
            }
          }
        }
        return out;
      }

      function renderHwSubjectTabsHtml() {
        const list = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.assignments)) ? HOMEWORK_DATA.assignments : [];
        const hwState = getHwState();
        const readingHws = list.filter(a => (a.subject || 'reading') === 'reading');
        let rdTotalP = 0, rdArchP = 0;
        for (const a of readingHws) {
          for (const p of (a.passages || [])) {
            rdTotalP++;
            if (isPassageArchived(a, p, hwState)) rdArchP++;
          }
        }
        const spHw = list.find(a => a.subject === 'speaking');
        const spProg = spHw ? getHomeworkProgress(spHw) : { doneParas: 0, totalParas: 0, isDone: false };
        const wrHw = list.find(a => a.subject === 'writing');
        const wrProg = wrHw ? getHomeworkProgress(wrHw) : { doneParas: 0, totalParas: 0, isDone: false };
        const liCnt = list.filter(a => a.subject === 'listening').length;

        const tabs = [
          { key: 'reading', label: '📖 阅读', badge: rdArchP + '/' + rdTotalP + ' 篇' },
          { key: 'speaking', label: '🎙️ 口语', badge: spHw ? (spProg.isDone ? '✓ 已完成' : (spProg.doneParas + '/' + spProg.totalParas + ' 题')) : '待发布' },
          { key: 'writing', label: '✍️ 写作', badge: wrHw ? (wrProg.isDone ? '✓ 已完成' : (wrProg.doneParas + '/' + wrProg.totalParas + ' 题')) : '12/10 开课' },
          { key: 'listening', label: '🎧 听力', badge: liCnt ? (liCnt + ' 份') : '12/11 开课' }
        ];
        return '<div class="hw-subj-tabs">' +
          tabs.map(t => (
            '<button type="button" class="hw-subj-tab' + (hwSubjectTab === t.key ? ' active' : '') + '" data-hwsubj="' + t.key + '">' +
              '<span>' + t.label + '</span>' +
              '<span class="hw-subj-badge">' + esc(t.badge) + '</span>' +
            '</button>'
          )).join('') +
        '</div>';
      }

      function renderReadingArchiveView(archivedList) {
        if (!archivedList.length) {
          return '<div class="card" style="text-align:center;padding:24px;">' +
            '<div style="font-size:15px;font-weight:800;color:var(--ink);">📚 暂无已读完归档的阅读文章</div>' +
            '<div style="font-size:13px;color:var(--muted);margin-top:6px;">在「📝 精读作业」中完成段落或点击「标为已读完」后，文章会自动沉淀到这里供随时复习。</div>' +
          '</div>';
        }
        let item = archivedList.find(x => x.key === hwArchiveKey) || archivedList[0];
        hwArchiveKey = item.key;
        const { hw, psg, key, completedAt } = item;
        const hwState = getHwState();
        const transMap = hwState.sentTrans[hw.id] || {};
        const capsMap = hwState.capturedWords[hw.id] || {};
        const handoutNote = String((hwState.handoutNotes && hwState.handoutNotes[key]) || '');
        const handout = psg.handout || {};
        const stagedCnt = countPassageStagedWords(hw, psg);

        const hardSents = [];
        const allCaps = [];
        const seenCap = new Set();
        for (const para of (psg.paragraphs || [])) {
          const pk = psg.code + '::' + para.para;
          for (const cw of (capsMap[pk] || [])) {
            const lk = String(cw.word || '').toLowerCase().trim();
            if (lk && !seenCap.has(lk)) {
              seenCap.add(lk);
              allCaps.push({ ...cw, para: para.para });
            }
          }
          (para.sentences || []).forEach((s, idx) => {
            if (s.isHard) hardSents.push({ para: para.para, idx: idx + 1, s });
          });
        }

        let html = '<div class="card">' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
            archivedList.map(x => (
              '<button type="button" class="chip' + (x.key === hwArchiveKey ? ' active' : '') + '" data-hwarchpick="' + esc(x.key) + '">' +
                '✅ ' + esc(x.psg.code + ' · ' + x.psg.title) +
              '</button>'
            )).join('') +
          '</div>' +
          '<div class="sec-head">' +
            '<div>' +
              '<span class="pill pill-emerald">已精读归档 · ' + esc(completedAt || hw.date) + '</span>' +
              '<h2 class="sec-title" style="margin-top:6px;">' + esc(psg.code + ' · ' + psg.title) + '</h2>' +
              (psg.zhTitle ? '<div style="font-size:13px;color:var(--muted);margin-top:2px;">' + esc(psg.zhTitle) + ' · ' + esc(hw.course) + '</div>' : '') +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm" id="btnHwArchExportDocx">📄 导出 Word</button>' +
              '<button type="button" class="btn btn-sm" id="btnHwArchExportPdf">🖨️ 导出 PDF</button>' +
              '<button type="button" class="btn btn-sm" data-hwunarchive="' + esc(key) + '">↩️ 移回待做</button>' +
            '</div>' +
          '</div>' +
        '</div>';

        // 1. Handout & Hard Sentences Review
        html += '<div class="card">' +
          '<div class="sec-head">' +
            '<h3 class="sec-title">📖 课程讲义 & 长难句复盘</h3>' +
            '<span class="pill pill-cobalt">' + hardSents.length + ' 个长难句</span>' +
          '</div>' +
          (handout.summary ? '<div class="hw-handout-box"><div style="font-size:13.5px;line-height:1.65;color:var(--ink);"><strong>📌 核心导读：</strong>' + esc(handout.summary) + '</div></div>' : '') +
          (Array.isArray(handout.keyPoints) && handout.keyPoints.length
            ? '<div style="margin-top:10px;"><div style="font-size:13px;font-weight:800;margin-bottom:6px;">🎯 讲义方法要点</div>' +
              handout.keyPoints.map(kp => '<div style="font-size:13px;line-height:1.6;color:var(--ink-2);padding:4px 0 4px 10px;border-left:3px solid var(--cobalt-bd);margin-bottom:4px;">' + esc(kp) + '</div>').join('') +
              '</div>'
            : '') +
          (Array.isArray(psg.readingStrategy) && psg.readingStrategy.length
            ? '<div style="margin-top:10px;"><div style="font-size:13px;font-weight:800;margin-bottom:6px;">🧭 阅读结构攻略</div>' +
              psg.readingStrategy.map(rs => '<div style="font-size:12.5px;line-height:1.55;color:var(--ink-2);background:var(--surface);border-radius:8px;padding:6px 10px;margin-bottom:5px;">' + esc(rs) + '</div>').join('') +
              '</div>'
            : '') +
          (Array.isArray(handout.synonymPairs) && handout.synonymPairs.length
            ? '<div style="margin-top:10px;"><div style="font-size:13px;font-weight:800;">🔁 高频同义替换</div>' +
              '<div class="hw-syn-grid">' +
                handout.synonymPairs.map(sp => (
                  '<div class="hw-syn-item">' +
                    '<div style="font-weight:800;color:var(--cobalt);">' + esc(sp.en) + ' ⇄ ' + esc(sp.para) + '</div>' +
                    '<div style="color:var(--ink-2);margin-top:2px;">' + esc(sp.zh) + '</div>' +
                  '</div>'
                )).join('') +
              '</div></div>'
            : '') +
          (hardSents.length
            ? '<details style="margin-top:10px;" open><summary style="font-size:13px;font-weight:800;cursor:pointer;color:var(--ink);">🔬 本篇长难句精讲（' + hardSents.length + ' 句）</summary>' +
              '<div style="margin-top:8px;">' +
                hardSents.map(({ para, idx, s }) => (
                  '<div class="hw-compare-item">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                      '<span class="pill pill-amber" style="font-size:11px;">' + esc(para) + idx + '</span>' +
                      '<button type="button" class="btn btn-sm" data-speak="' + esc(s.en) + '">🔊 朗读</button>' +
                    '</div>' +
                    '<div style="font-family:var(--font-serif);font-size:14.5px;line-height:1.65;margin-top:5px;">' + (s.syntaxHtml || esc(s.en)) + '</div>' +
                    (s.syntaxPlain ? '<div class="hw-syntax-plain">🔎 ' + esc(s.syntaxPlain) + '</div>' : '') +
                    (s.grammarNote ? '<div class="hw-grammar-note">📐 ' + esc(s.grammarNote) + '</div>' : '') +
                    (s.oralTip ? '<div class="hw-oral-tip">🗣️ ' + esc(s.oralTip) + '</div>' : '') +
                  '</div>'
                )).join('') +
              '</div></details>'
            : '') +
          '<div style="margin-top:12px;">' +
            '<div style="font-size:12.5px;font-weight:800;margin-bottom:4px;">📝 我的讲义补充笔记（可随时记录课堂心得）</div>' +
            '<textarea class="hw-textarea" data-hwhandoutnote="' + esc(key) + '" placeholder="记录老师讲义重点、易错点或二刷心得...">' + esc(handoutNote) + '</textarea>' +
          '</div>' +
        '</div>';

        // 2. My Translation vs Reference Translation
        html += '<div class="card">' +
          '<div class="sec-head">' +
            '<h3 class="sec-title">🆚 我的译文 vs 参考译文</h3>' +
            '<button type="button" class="btn btn-sm" id="btnHwToggleArchiveMask">' + (hwArchiveMaskRef ? '👀 显示参考译文' : '🙈 遮挡译文（二刷口译）') + '</button>' +
          '</div>';
        for (const para of (psg.paragraphs || [])) {
          html += '<div style="font-size:12.5px;font-weight:800;color:var(--cobalt);margin:10px 0 6px;">第 ' + esc(para.para) + ' 段' + (para.paraSummary ? ' · ' + esc(para.paraSummary) : '') + '</div>';
          (para.sentences || []).forEach((s, idx) => {
            const myT = String(transMap[s.id] || '').trim();
            html += '<div class="hw-compare-item">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                '<span class="pill" style="font-size:11px;">' + esc(para.para) + (idx + 1) + '</span>' +
                '<div style="display:flex;gap:5px;">' +
                  '<button type="button" class="btn btn-sm" data-speak="' + esc(s.en) + '">🔊</button>' +
                  '<button type="button" class="btn btn-sm" data-hwslow="' + esc(s.en) + '">🐢 0.85x</button>' +
                '</div>' +
              '</div>' +
              '<div style="font-family:var(--font-serif);font-size:14.5px;line-height:1.6;margin-top:5px;">' + esc(s.en) + '</div>' +
              '<div class="hw-compare-cols">' +
                '<div class="hw-compare-box"><strong>✍️ 我的译文：</strong>' + (myT ? esc(myT) : '<span style="color:var(--muted);">（未录入文字译文）</span>') + '</div>' +
                '<div class="hw-compare-box is-ref' + (hwArchiveMaskRef ? ' is-masked' : '') + '" data-hwarchreveal="1"><strong>🇨🇳 参考译文：</strong>' + esc(s.zh || '') + '</div>' +
              '</div>' +
            '</div>';
          });
        }
        html += '</div>';

        // 3. Staged Vocab Recap
        html += '<div class="card">' +
          '<div class="sec-head">' +
            '<h3 class="sec-title">📓 本篇生词速览（' + allCaps.length + ' 词）</h3>' +
            (stagedCnt > 0 ? '<button type="button" class="btn btn-sm btn-emerald" id="btnHwArchBatchEnroll">📗 录入阅读生词本 ' + stagedCnt + '</button>' : '') +
          '</div>' +
          (allCaps.length
            ? '<div class="hw-syn-grid">' + allCaps.map(cw => (
                '<div class="hw-syn-item">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                    '<strong>' + esc(cw.word) + '</strong>' +
                    '<button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-speak="' + esc(cw.word) + '">🔊</button>' +
                  '</div>' +
                  (cw.ipa ? '<div style="font-size:11px;color:var(--muted);">' + esc(cw.ipa) + '</div>' : '') +
                  '<div style="font-size:12.5px;color:var(--ink-2);margin-top:2px;">' + esc(cw.meaning || '') + ' <span style="color:var(--muted);font-size:11px;">(' + esc(cw.para) + '段)</span></div>' +
                '</div>'
              )).join('') + '</div>'
            : '<div style="font-size:13px;color:var(--muted);">本篇暂未在右侧生词本记录生词。</div>') +
        '</div>';

        return html;
      }

      function renderReadingHomeworkView(hw) {
        const archivedList = getArchivedReadingPassages();
        let html = '<div class="hw-sub-tabs">' +
          '<button type="button" class="hw-sub-tab' + (hwReadingSubTab === 'active' ? ' active' : '') + '" data-hwrdsub="active">📝 精读作业</button>' +
          '<button type="button" class="hw-sub-tab' + (hwReadingSubTab === 'archive' ? ' active' : '') + '" data-hwrdsub="archive">📚 已读精读库 (' + archivedList.length + ')</button>' +
        '</div>';

        if (hwReadingSubTab === 'archive') {
          return html + renderReadingArchiveView(archivedList);
        }

        if (!hw || !Array.isArray(hw.passages) || !hw.passages.length) {
          return html + '<div class="card"><div style="color:var(--muted);">暂无阅读作业</div></div>';
        }
        const list = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.assignments))
          ? HOMEWORK_DATA.assignments.filter(a => (a.subject || 'reading') === 'reading')
          : [];
        const hwState = getHwState();
        const prog = getHomeworkProgress(hw);
        const isLocked = prog.totalParas > 0 && prog.doneParas < prog.totalParas;
        const pct = prog.totalParas ? Math.round((prog.doneParas / prog.totalParas) * 100) : 0;

        if (hwPassageIdx < 0 || hwPassageIdx >= hw.passages.length) {
          const unarchIdx = hw.passages.findIndex(p => !isPassageArchived(hw, p, hwState));
          hwPassageIdx = unarchIdx >= 0 ? unarchIdx : 0;
        }
        const psg = hw.passages[hwPassageIdx];
        const isPsgArch = isPassageArchived(hw, psg, hwState);
        const donePMap = hwState.doneParas[hw.id] || {};
        const doneSMap = hwState.doneSents[hw.id] || {};
        const notesMap = hwState.notes[hw.id] || {};
        const transMap = hwState.sentTrans[hw.id] || {};
        const capsMap = hwState.capturedWords[hw.id] || {};
        const stagedCnt = countPassageStagedWords(hw, psg);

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
                ? '🔒 未完成 ' + prog.doneParas + '/' + prog.totalParas + ' 段，完成前不可更换阅读作业'
                : '✅ 本次阅读作业已通关，可切换下一份') +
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

        // Passage tabs + Paragraph selection + Reading mode + Archive toggle + Batch Enroll
        html += '<div class="card">' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;">' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              hw.passages.map((p, idx) => {
                const pDone = (p.paragraphs || []).filter(pr => donePMap[p.code + '::' + pr.para]).length;
                const pTot = (p.paragraphs || []).length;
                const pArch = isPassageArchived(hw, p, hwState);
                return '<button type="button" class="chip' + (idx === hwPassageIdx ? ' active' : '') + '" data-hwpassage="' + idx + '">' +
                  (pArch ? '✅ ' : '') + esc(p.code) + ' · ' + esc(p.title) + ' ' + pDone + '/' + pTot + '</button>';
              }).join('') +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
              [
                ['bare', '🎯 裸读口译'],
                ['syntax', '🔬 主干拆解'],
                ['full', '📖 全显对照']
              ].map(([mKey, mLbl]) => '<button type="button" class="chip' + (hwMode === mKey ? ' active' : '') + '" data-hwmode="' + mKey + '">' + mLbl + '</button>').join('') +
              '<button type="button" class="btn btn-sm ' + (isPsgArch ? 'btn-emerald' : '') + '" data-hwtogglearchive="' + esc(getHwArchiveKey(hw, psg)) + '">' +
                (isPsgArch ? '📚 已入复习库' : '📚 标为已读完') +
              '</button>' +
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
          const isParaSyntax = (hwMode === 'syntax' || hwMode === 'full')
            ? !hwParaSyntaxClosed.has(pk)
            : hwParaSyntaxOpen.has(pk);
          const capList = Array.isArray(capsMap[pk]) ? capsMap[pk] : [];
          const noteVal = String(notesMap[pk] || '');

          html += '<div class="hw-para-card' + (isParaDone ? ' is-done' : '') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-bottom:8px;border-bottom:1px solid var(--border);">' +
              '<div>' +
                '<span class="pill ' + (isParaDone ? 'pill-emerald' : 'pill-cobalt') + '">第 ' + esc(para.para) + ' 段 · ' + (para.sentences || []).length + ' 句</span>' +
                (para.paraSummary ? '<div style="font-size:12.5px;color:var(--muted);margin-top:4px;">' + esc(para.paraSummary) + '</div>' : '') +
              '</div>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button type="button" class="btn btn-sm ' + (isParaSyntax ? 'btn-primary' : '') + '" data-hwtogglesyntax="' + esc(pk) + '">' + (isParaSyntax ? '🔍 收起主干' : '🔍 主干拆解') + '</button>' +
                '<button type="button" class="btn btn-sm" data-hwplaypara="' + esc(pk) + '">' + (isPlayingThis ? '⏹ 停止本段' : '🔊 朗读本段') + '</button>' +
                '<button type="button" class="btn btn-sm ' + (isParaDone ? 'btn-emerald' : 'btn-primary') + '" data-hwdonepara="' + esc(pk) + '">' + (isParaDone ? '✅ 本段已通关' : '✓ 标为本段通关') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="hw-para-grid">' +
              '<div>';

          (para.sentences || []).forEach((s, sIdx) => {
            const sDone = Boolean(doneSMap[s.id]);
            const showSyntax = isParaSyntax ? !hwSentSyntaxClosed.has(s.id) : hwSentSyntaxOpen.has(s.id);
            const showZh = hwMode === 'full' || hwRevealedZh.has(s.id);
            const sentTransVal = String(transMap[s.id] || '');
            const activeTokIdx = (hwActivePeek && hwActivePeek.sentId === s.id && Number.isFinite(hwActivePeek.tokenIdx))
              ? hwActivePeek.tokenIdx
              : -1;
            const enMarkup = (showSyntax && s.syntaxHtml)
              ? tokenizeTextNodes(s.syntaxHtml, true, activeTokIdx)
              : tokenizeTextNodes(s.en, false, activeTokIdx);

            // Typing-first order: English sentence -> Typing box -> Peek slot -> Syntax/Phrases/Grammar -> Ref translation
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
              '<div style="margin-top:8px;">' +
                '<div style="font-size:12px;font-weight:700;color:var(--ink-2);margin-bottom:4px;">✍️ 翻译记录</div>' +
                '<textarea class="hw-textarea hw-sent-trans" data-hwsenttrans="' + esc(s.id) + '" placeholder="输入本句翻译...">' + esc(sentTransVal) + '</textarea>' +
              '</div>' +
              '<div class="hw-peek-slot" data-hwpeekslot="' + esc(s.id) + '">' + renderHwInlinePeekCard(hw.id, pk, s) + '</div>';

            if (showSyntax && s.syntaxPlain) {
              html += '<div class="hw-syntax-plain">🔎 ' + esc(s.syntaxPlain) + '</div>';
            }
            if (showSyntax && Array.isArray(s.phrases) && s.phrases.length) {
              html += '<div class="hw-phrase-box"><span>🧩 <strong>句中短语：</strong></span>' +
                s.phrases.map((ph, pIdx) => {
                  const stagedPh = isWordInParaNotebook(hw.id, pk, ph.phrase);
                  return '<button type="button" class="hw-phrase-chip' + (stagedPh ? ' is-staged' : '') + '" data-hwaddphrase-pk="' + esc(pk) + '" data-hwaddphrase-sid="' + esc(s.id) + '" data-hwaddphrase-idx="' + pIdx + '" title="' + esc(ph.meaning || '') + '">' +
                    '<span>' + esc(ph.phrase) + '</span>' +
                    (ph.meaning ? '<span style="font-weight:500;opacity:0.85;">(' + esc(ph.meaning) + ')</span>' : '') +
                    '<span>' + (stagedPh ? '✓' : '+') + '</span>' +
                  '</button>';
                }).join('') +
              '</div>';
            }
            if (showSyntax && s.grammarNote) {
              html += '<div class="hw-grammar-note">📐 ' + esc(s.grammarNote) + '</div>';
            }
            if ((showSyntax || hwMode === 'full') && s.oralTip) {
              html += '<div class="hw-oral-tip">🗣️ ' + esc(s.oralTip) + '</div>';
            }

            html += '<div class="hw-sent-actions">' +
              '<button type="button" class="hw-zh-toggle' + (showZh ? ' is-active' : '') + '" data-hwzh="' + esc(s.id) + '">' + (showZh ? '🙈 收起译文' : '👀 核对参考译文') + '</button>' +
              '<button type="button" class="hw-zh-toggle' + (showSyntax ? ' is-active' : '') + '" data-hwsentsyntax="' + esc(s.id) + '" data-hwsentpk="' + esc(pk) + '">' + (showSyntax ? '🔍 收起主干' : '🔍 主干拆解') + '</button>' +
            '</div>';
            if (showZh) {
              html += '<div class="hw-zh-box" data-hwzh="' + esc(s.id) + '" style="cursor:pointer;">🇨🇳 ' + esc(s.zh || '') + '</div>';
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
              '</div>' +
              '<div class="hw-side-cap-list" data-hwside="' + esc(pk) + '">' +
                renderHwParaCapListHtml(pk, capList) +
              '</div>' +
              '<div style="margin-top:8px;">' +
                '<div style="font-size:12px;font-weight:700;margin-bottom:4px;">✍️ 段落备忘</div>' +
                '<textarea class="hw-textarea" data-hwnote="' + esc(pk) + '" placeholder="记录重点或卡壳处...">' + esc(noteVal) + '</textarea>' +
              '</div>' +
            '</aside>' +
            '</div>' +
          '</div>';
        }

        if (stagedCnt > 0) {
          html += '<div class="card" id="hwBatchFooterBar" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<span style="font-size:13px;font-weight:700;color:var(--ink);">本篇已暂存 ' + stagedCnt + ' 个生词</span>' +
            '<button type="button" class="btn btn-emerald" id="btnHwBatchEnrollRvFooter">📗 整篇生词录入阅读生词本 (' + stagedCnt + ')</button>' +
          '</div>';
        }
        return html;
      }

      function formatSpUnderlined(en, underlines) {
        const set = new Set((Array.isArray(underlines) ? underlines : []).filter(Boolean).map(x => String(x)));
        if (!set.size) return esc(en || '');
        return String(en || '').split(/([A-Za-z]+(?:[-'\u2019][A-Za-z]+)*)/g).map(seg => {
          return set.has(seg) ? ('<span class="hw-sp-u">' + esc(seg) + '</span>') : esc(seg);
        }).join('');
      }

      function renderSpeakingDailyView() {
        const logs = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.speakingDailyLogs)) ? HOMEWORK_DATA.speakingDailyLogs : [];
        if (!logs.length) {
          return '<div class="card"><div style="color:var(--muted);">暂无每日口语精讲记录</div></div>';
        }
        let log = logs.find(x => x.date === hwSpDailyDate) || logs[0];
        hwSpDailyDate = log.date;
        const hwState = getHwState();
        const checks = (hwState.speakingChecks && hwState.speakingChecks[log.id]) || {};
        let totalItems = 0;
        let doneItems = 0;
        for (const sec of (log.sections || [])) {
          for (const it of (sec.items || [])) {
            totalItems++;
            if (checks['s' + it.num]) doneItems++;
          }
        }

        let html = '<div class="card">' +
          '<div class="sec-head">' +
            '<div>' +
              '<span class="pill pill-cobalt">📅 ' + esc(log.date) + '</span>' +
              '<h2 class="sec-title" style="margin-top:6px;">' + esc(log.title || '每日口语精讲') + '</h2>' +
            '</div>' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
              '<span class="pill pill-emerald">' + doneItems + '/' + totalItems + ' 句已背</span>' +
              '<button type="button" class="btn btn-sm' + (hwSpDailyMask ? ' btn-primary' : '') + '" id="btnHwSpDailyMask">' + (hwSpDailyMask ? '👀 显示英文' : '👀 遮罩默背') + '</button>' +
            '</div>' +
          '</div>' +
          (logs.length > 1
            ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
                logs.map(l => '<button type="button" class="chip' + (l.date === log.date ? ' active' : '') + '" data-hwspdate="' + esc(l.date) + '">' + esc(l.date) + '</button>').join('') +
              '</div>'
            : '') +
        '</div>';

        for (const sec of (log.sections || [])) {
          html += '<div class="card">' +
            '<h3 style="margin:0 0 6px;font-size:15px;font-weight:800;color:var(--cobalt);border-bottom:1px solid var(--border);padding-bottom:6px;">' + esc(sec.heading) + '</h3>';
          for (const it of (sec.items || [])) {
            const isDone = Boolean(checks['s' + it.num]);
            const bbHtml = (it.backbone || []).map((pair, idx) => (
              (idx > 0 ? '<span style="color:var(--muted);"> · </span>' : '') +
              '<strong style="color:var(--emerald);">' + esc(pair[0]) + '</strong> ' +
              '<span style="color:var(--ink-2);">' + esc(pair[1]) + '</span>'
            )).join('') + (it.mod ? '<span style="color:var(--muted);">（' + esc(it.mod) + '）</span>' : '');
            const vocabHtml = (it.vocab && it.vocab.length)
              ? '<div style="margin-bottom:4px;">' +
                  it.vocab.map(v => '<strong style="color:var(--crimson);">' + esc(v.word) + '</strong> <span style="color:var(--ink);">' + esc(v.meaning) + '</span>').join('<span style="color:var(--muted);">；</span>') +
                '</div>'
              : '';
            html += '<div class="hw-sp-daily-row">' +
              '<div>' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
                  '<span class="pill" style="font-size:11px;font-weight:800;color:var(--cobalt);">' + it.num + '.</span>' +
                  '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
                    '<button type="button" class="btn btn-sm" data-speak="' + esc(it.en) + '">🔊</button>' +
                    '<button type="button" class="btn btn-sm" data-hwslow="' + esc(it.en) + '">🐢 0.85x</button>' +
                    '<button type="button" class="btn btn-sm ' + (isDone ? 'btn-emerald' : '') + '" data-hwspcheck="' + esc(log.id) + '|s' + it.num + '">' + (isDone ? '✓ 已背' : '标为已背') + '</button>' +
                  '</div>' +
                '</div>' +
                '<div class="' + (hwSpDailyMask ? 'hw-sp-mask-blur' : '') + '"' + (hwSpDailyMask ? ' data-hwspdailyreveal="1"' : '') + ' style="font-family:var(--font-serif);font-size:15.5px;line-height:1.55;color:var(--ink);">' +
                  formatSpUnderlined(it.en, it.underlines) +
                '</div>' +
                '<div style="font-size:12.5px;line-height:1.5;margin-top:4px;">' + bbHtml + '</div>' +
              '</div>' +
              '<div class="hw-sp-daily-right">' +
                vocabHtml +
                '<div><strong style="color:var(--amber);">短语</strong> <span style="color:var(--ink-2);">' + esc(it.phrases || '') + '</span></div>' +
              '</div>' +
            '</div>';
          }
          html += '</div>';
        }

        if (log.personal) {
          const pers = log.personal;
          const pace = countSpWordsAndPace(pers.answer || '');
          html += '<div class="hw-sp-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-bottom:1px solid var(--border);padding-bottom:8px;">' +
              '<h3 style="margin:0;font-size:15px;font-weight:800;color:var(--cobalt);">' + esc(pers.heading || '个人话题与回答') + '</h3>' +
              '<span class="hw-sp-pace' + (pace.isSweet ? ' is-sweet' : '') + '">' + (pace.wc ? ('约 ' + pace.wc + ' 词 · 预计 ' + pace.sec + ' 秒') : '') + '</span>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;">' +
              '<div style="font-family:var(--font-serif);font-size:16px;font-weight:700;color:var(--ink);"><span style="color:var(--cobalt);">Q: </span>' + esc(pers.question || '') + '</div>' +
              '<button type="button" class="btn btn-sm" data-speak="' + esc(pers.question || '') + '">🔊 朗读问题</button>' +
            '</div>' +
            '<div style="margin-top:10px;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
                '<span style="font-size:12px;font-weight:800;color:var(--ink-2);">我的回答</span>' +
                '<div style="display:flex;gap:5px;">' +
                  '<button type="button" class="btn btn-sm" data-speak="' + esc(pers.answer || '') + '">🔊 朗读回答</button>' +
                  '<button type="button" class="btn btn-sm" data-hwslow="' + esc(pers.answer || '') + '">🐢 0.85x</button>' +
                '</div>' +
              '</div>' +
              '<div style="font-family:var(--font-serif);font-size:15.5px;line-height:1.65;color:var(--ink);">' + esc(pers.answer || '') + '</div>' +
            '</div>' +
          '</div>';
        }
        return html;
      }

      function renderSpeakingHomeworkView(hw) {
        const dailyLogs = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.speakingDailyLogs)) ? HOMEWORK_DATA.speakingDailyLogs : [];
        let subTabsHtml = '<div class="hw-sub-tabs">' +
          '<button type="button" class="hw-sub-tab' + (hwSpeakingSubTab === 'live' ? ' active' : '') + '" data-hwspsub="live">🎙️ Part 1 直播批改作业</button>' +
          '<button type="button" class="hw-sub-tab' + (hwSpeakingSubTab === 'daily' ? ' active' : '') + '" data-hwspsub="daily">🗣️ 每日口语精讲 &amp; 个人话题 (' + dailyLogs.length + ')</button>' +
        '</div>';
        if (hwSpeakingSubTab === 'daily') {
          return subTabsHtml + renderSpeakingDailyView();
        }
        if (!hw) {
          return subTabsHtml + '<div class="card"><div style="color:var(--muted);">暂无口语作业</div></div>';
        }
        const hwState = getHwState();
        const drafts = (hwState.speakingDrafts && hwState.speakingDrafts[hw.id]) || {};
        const checks = (hwState.speakingChecks && hwState.speakingChecks[hw.id]) || {};
        const bookedLive = Boolean(checks.bookedLive);
        const uploadedScreenshot = Boolean(checks.uploadedScreenshot);

        let html = subTabsHtml + '<div class="card">' +
          '<div class="sec-head">' +
            '<div>' +
              '<span class="pill pill-crimson">' + esc(hw.course) + ' · ' + esc(hw.date) + '</span>' +
              '<h2 class="sec-title" style="margin-top:6px;">' + esc(hw.title) + '</h2>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm" id="btnHwSpExportDocx">📄 导出 Word</button>' +
              '<button type="button" class="btn btn-sm" id="btnHwSpExportPdf">🖨️ 导出 PDF</button>' +
            '</div>' +
          '</div>' +
          (hw.liveCheckNote ? '<div style="font-size:13px;color:var(--ink-2);background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:9px 12px;margin-top:8px;line-height:1.55;">📌 <strong>网校打卡要求：</strong>' + esc(hw.liveCheckNote) + '</div>' : '') +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">' +
            '<button type="button" class="btn btn-sm ' + (bookedLive ? 'btn-emerald' : '') + '" data-hwspcheck="' + esc(hw.id) + '|bookedLive">' + (bookedLive ? '✅ 已预约直播批改' : '☐ 1. 预约直播口语批改') + '</button>' +
            '<button type="button" class="btn btn-sm ' + (uploadedScreenshot ? 'btn-emerald' : 'btn-primary') + '" data-hwspcheck="' + esc(hw.id) + '|uploadedScreenshot">' + (uploadedScreenshot ? '🎉 已完成并上传截图' : '☐ 2. 已参加并上传截图') + '</button>' +
          '</div>' +
          (Array.isArray(hw.framework) && hw.framework.length
            ? '<details style="margin-top:10px;" open><summary style="font-size:13px;font-weight:800;cursor:pointer;color:var(--cobalt);">🧩 Part 1 通用 3 步答题框架（目标 25–35 秒）</summary>' +
              '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-top:8px;">' +
                hw.framework.map(f => (
                  '<div style="background:var(--cobalt-soft);border:1px solid var(--cobalt-bd);border-radius:10px;padding:8px 10px;">' +
                    '<div style="font-size:12.5px;font-weight:800;color:var(--cobalt);">' + esc(f.step) + '</div>' +
                    '<div style="font-size:12.5px;color:var(--ink-2);margin-top:3px;line-height:1.5;">' + esc(f.desc) + '</div>' +
                  '</div>'
                )).join('') +
              '</div></details>'
            : '') +
        '</div>';

        (hw.questions || []).forEach((q, idx) => {
          const draft = String(drafts[q.id] || '');
          const pace = countSpWordsAndPace(draft);
          const isTiming = hwSpTimerQid === q.id && hwSpTimerId !== null;
          html += '<div class="hw-sp-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="pill pill-crimson">Question ' + (idx + 1) + '</span>' +
              '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                '<button type="button" class="btn btn-sm" data-speak="' + esc(q.en) + '">🔊 考官提问</button>' +
                '<button type="button" class="btn btn-sm" data-hwslow="' + esc(q.en) + '">🐢 0.85x</button>' +
                '<button type="button" class="btn btn-sm ' + (isTiming ? 'btn-primary' : '') + '" data-hwsptimer="' + esc(q.id) + '">' + (isTiming ? ('⏹ ' + hwSpTimerLeft + 's') : '⏱️ 30s 自测') + '</button>' +
              '</div>' +
            '</div>' +
            '<div style="font-family:var(--font-serif);font-size:17px;font-weight:700;color:var(--ink);margin-top:8px;line-height:1.5;">' + esc(q.en) + '</div>' +
            '<div style="font-size:13px;color:var(--muted);margin-top:2px;">' + esc(q.zh || '') + '</div>' +
            '<div style="margin-top:10px;">' +
              '<div style="font-size:12px;font-weight:700;color:var(--ink-2);margin-bottom:4px;">✍️ 我的口语稿 / 关键词</div>' +
              '<textarea class="hw-textarea" style="min-height:84px;font-size:13.5px;" data-hwspdraft="' + esc(q.id) + '" placeholder="写下你的 Part 1 回答要点或完整口语稿（建议 55–75 词，约 25–35 秒）...">' + esc(draft) + '</textarea>' +
              '<div class="hw-sp-meta">' +
                '<span class="hw-sp-pace' + (pace.isSweet ? ' is-sweet' : '') + '" data-hwspmeta="' + esc(q.id) + '">' +
                  (pace.wc ? ('约 ' + pace.wc + ' 词 · 预计 ' + pace.sec + ' 秒' + (pace.isSweet ? '（黄金时长）' : '')) : '建议 55–75 词（25–35 秒）') +
                '</span>' +
                (draft ? '<button type="button" class="btn btn-sm" data-speak="' + esc(draft) + '">🔊 试听我的稿</button>' : '') +
              '</div>' +
            '</div>' +
            '<details style="margin-top:10px;">' +
              '<summary style="font-size:12.5px;font-weight:800;cursor:pointer;color:var(--cobalt);">🧭 答题思路 & 高分词块</summary>' +
              '<div style="margin-top:7px;">' +
                (q.angleTips || []).map(t => '<div style="font-size:12.5px;color:var(--ink-2);margin-bottom:3px;">• ' + esc(t) + '</div>').join('') +
                '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;">' +
                  (q.usefulChunks || []).map(c => (
                    '<button type="button" class="btn btn-sm" data-speak="' + esc(c.en) + '" title="' + esc(c.zh) + '">' +
                      '🔊 ' + esc(c.en) + ' <span style="color:var(--muted);font-weight:400;">' + esc(c.zh) + '</span>' +
                    '</button>'
                  )).join('') +
                '</div>' +
              '</div>' +
            '</details>' +
            '<details style="margin-top:8px;">' +
              '<summary style="font-size:12.5px;font-weight:800;cursor:pointer;color:var(--emerald);">✨ Band 7.0 参考范例</summary>' +
              '<div style="margin-top:7px;background:var(--emerald-soft);border:1px solid var(--emerald-bd);border-radius:10px;padding:9px 11px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;">' +
                  '<span style="font-size:11.5px;font-weight:800;color:var(--emerald);">地道口语表达参考</span>' +
                  '<button type="button" class="btn btn-sm" data-speak="' + esc(q.sampleEn) + '">🔊 朗读范例</button>' +
                '</div>' +
                '<div style="font-family:var(--font-serif);font-size:14px;line-height:1.6;color:var(--ink);">' + esc(q.sampleEn) + '</div>' +
                '<div style="font-size:12.5px;color:var(--ink-2);margin-top:5px;">🇨🇳 ' + esc(q.sampleZh) + '</div>' +
              '</div>' +
            '</details>' +
          '</div>';
        });
        return html;
      }

      function renderUpcomingSubjectView(subj) {
        const meta = subj === 'writing'
          ? { icon: '✍️', name: '写作作业区', date: '2026-12-10 周四', lesson: '写作1：议论文写作基础', tip: '明天写作课后将在这里上线审题拆解、论点拓展与范文改写训练台。' }
          : { icon: '🎧', name: '听力作业区', date: '2026-12-11 周五', lesson: '听力1：考题重难点 + 数字字母基本功', tip: '本周五听力课后将在这里上线精听听写与数字字母速记练习台（也可先在「今日打卡 → 王陆语料库」刷第3章）。' };
        return '<div class="card" style="padding:20px;">' +
          '<span class="pill pill-cobalt">' + meta.icon + ' ' + meta.date + '</span>' +
          '<h2 class="sec-title" style="margin-top:8px;">' + esc(meta.lesson) + '</h2>' +
          '<div style="font-size:13.5px;color:var(--ink-2);line-height:1.65;margin-top:8px;">' + esc(meta.tip) + '</div>' +
        '</div>';
      }

      function renderWritingHomeworkView(hw) {
        if (!hw) {
          return renderUpcomingSubjectView('writing');
        }
        const hwState = getHwState();
        const ansMap = (hwState.writingAnswers && hwState.writingAnswers[hw.id]) || {};
        const prog = getHomeworkProgress(hw);
        const optMap = {};
        for (const o of (hw.matchingOptions || [])) optMap[o.key] = o.text;

        let gradeSummary = '';
        if (hwWritingChecked) {
          const mRight = (hw.matching || []).filter(m => String(ansMap[m.id] || '').trim().toUpperCase() === m.answer).length;
          const fRight = (hw.fillBlanks || []).filter(f => {
            const u = normalizeWrAns(ansMap[f.id] || '');
            return Boolean(u && (f.answers || []).some(a => normalizeWrAns(a) === u));
          }).length;
          const objTotal = (hw.matching || []).length + (hw.fillBlanks || []).length;
          gradeSummary = '<span class="pill pill-emerald">客观题得分 ' + (mRight + fRight) + ' / ' + objTotal + '</span>';
        }

        let html = '<div class="card">' +
          '<div class="sec-head">' +
            '<div>' +
              '<span class="pill pill-cobalt">' + esc(hw.course) + ' · ' + esc(hw.date) + '</span>' +
              '<h2 class="sec-title" style="margin-top:6px;">' + esc(hw.title) + '</h2>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
              '<span class="pill" id="hwWrProgPill">' + prog.doneParas + '/' + prog.totalParas + ' 题已填</span>' +
              gradeSummary +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;">' +
            '<button type="button" class="btn btn-sm btn-primary" id="btnHwWrGrade">' + (hwWritingChecked ? '🔄 重新判分（配对+填空）' : '✅ 一键判分（配对+填空）') + '</button>' +
            '<button type="button" class="btn btn-sm ' + (prog.isDone ? 'btn-emerald' : '') + '" data-hwwrdone="' + esc(hw.id) + '">' + (prog.isDone ? '✅ 已完成打卡' : '🎉 标为已完成') + '</button>' +
            '<button type="button" class="btn btn-sm" id="btnHwWrExportDocx">📄 导出 Word</button>' +
            '<button type="button" class="btn btn-sm" id="btnHwWrExportPdf">🖨️ 导出 PDF</button>' +
          '</div>' +
        '</div>';

        // 1. Matching section
        html += '<div class="card">' +
          '<h3 style="margin:0 0 6px;font-size:15px;font-weight:800;color:var(--cobalt);">一、配对练习（5 题）</h3>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
            (hw.matchingOptions || []).map(o => '<span class="pill" style="font-size:12px;"><strong>' + esc(o.key) + '.</strong> ' + esc(o.text) + '</span>').join('') +
          '</div>';
        (hw.matching || []).forEach((m, idx) => {
          const picked = String(ansMap[m.id] || '').trim().toUpperCase();
          const isCorrect = picked === m.answer;
          const connText = picked ? (picked + '. ' + (optMap[picked] || '')) : '____';
          html += '<div style="padding:10px 0;border-top:1px solid var(--border);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
              '<span class="pill" style="font-size:11px;font-weight:800;">' + (idx + 1) + '</span>' +
              '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">' +
                (hwWritingChecked ? ('<span class="pill ' + (isCorrect ? 'pill-emerald' : 'pill-crimson') + '" style="font-size:11.5px;">' + (isCorrect ? '✓ 正确' : ('✗ 答案：' + m.answer + '. ' + (optMap[m.answer] || ''))) + '</span>') : '') +
                '<button type="button" class="btn btn-sm" data-speak="' + esc(m.fullEn || '') + '">🔊</button>' +
              '</div>' +
            '</div>' +
            '<div class="hw-wr-sent">' +
              esc(m.main) + ' ' +
              '<span style="display:inline-block;padding:1px 8px;border-radius:7px;font-family:var(--font-sans);font-size:13px;font-weight:800;border:1px solid var(--cobalt-bd);background:var(--cobalt-soft);color:var(--cobalt);">' + esc(connText) + '</span> ' +
              esc(m.clause) +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
              (hw.matchingOptions || []).map(o => {
                let cls = 'hw-wr-opt';
                if (picked === o.key) cls += ' active';
                if (hwWritingChecked) {
                  if (o.key === m.answer) cls += ' is-right';
                  else if (picked === o.key) cls += ' is-wrong';
                }
                return '<button type="button" class="' + cls + '" data-hwwrmatch="' + esc(m.id + '|' + o.key) + '">' + esc(o.key + '. ' + o.text) + '</button>';
              }).join('') +
            '</div>' +
            (hwWritingChecked ? '<div class="hw-wr-explain">💡 ' + esc(m.explain || '') + '</div>' : '') +
          '</div>';
        });
        html += '</div>';

        // 2. Fill-in-the-blank section (with click-to-lookup word parity)
        html += '<div class="card">' +
          '<h3 style="margin:0 0 6px;font-size:15px;font-weight:800;color:var(--cobalt);">二、填空练习（7 题 · 点击句中单词可查意）</h3>';
        (hw.fillBlanks || []).forEach((f, idx) => {
          const val = String(ansMap[f.id] || '');
          const normU = normalizeWrAns(val);
          const isCorrect = Boolean(normU && (f.answers || []).some(a => normalizeWrAns(a) === normU));
          const tokBefore = tokenizeWrText(f.before || '', 0);
          const tokAfter = tokenizeWrText(f.after || '', tokBefore.nextIdx);
          const inpCls = 'hw-wr-blank-inp' + (hwWritingChecked ? (isCorrect ? ' is-right' : ' is-wrong') : '');
          html += '<div style="padding:11px 0;border-top:1px solid var(--border);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
              '<span class="pill" style="font-size:11px;font-weight:800;">' + (idx + 1) + '</span>' +
              '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">' +
                (hwWritingChecked ? ('<span class="pill ' + (isCorrect ? 'pill-emerald' : 'pill-crimson') + '" style="font-size:11.5px;">' + (isCorrect ? '✓ 正确' : ('✗ 参考：' + (f.recommended || ''))) + '</span>') : '') +
                '<button type="button" class="btn btn-sm" data-speak="' + esc(f.fullEn || '') + '">🔊</button>' +
              '</div>' +
            '</div>' +
            '<div class="hw-wr-sent" data-hwwrsid="' + esc(f.id) + '" data-hwwrsent="' + esc(f.fullEn || '') + '">' +
              tokBefore.html +
              '<input type="text" class="' + inpCls + '" data-hwwrinput="' + esc(f.id) + '" value="' + esc(val) + '" placeholder="填连词..."/>' +
              tokAfter.html +
            '</div>' +
            '<div class="hw-peek-slot" data-hwpeekslot="' + esc(f.id) + '"></div>' +
            (hwWritingChecked
              ? ('<div class="hw-wr-explain"><strong>参考答案：</strong>' + esc(f.recommended || '') + '<br/>💡 ' + esc(f.explain || '') + '</div>')
              : ('<details style="margin-top:6px;"><summary style="font-size:12px;font-weight:700;color:var(--muted);cursor:pointer;">查看参考答案与解析</summary><div class="hw-wr-explain"><strong>参考答案：</strong>' + esc(f.recommended || '') + '<br/>💡 ' + esc(f.explain || '') + '</div></details>')) +
          '</div>';
        });
        html += '</div>';

        // 3. Sentence translations section
        html += '<div class="card">' +
          '<h3 style="margin:0 0 6px;font-size:15px;font-weight:800;color:var(--cobalt);">三、翻译句子练习（4 题）</h3>';
        (hw.translations || []).forEach(t => {
          const val = String(ansMap[t.id] || '');
          const aiTxt = hwWritingAiFeedback[t.id] || '';
          const isAiLoading = Boolean(hwWritingAiLoading[t.id]);
          html += '<div style="padding:12px 0;border-top:1px solid var(--border);">' +
            '<div style="font-size:15px;font-weight:800;color:var(--ink);line-height:1.6;">' + esc(t.zh) + '</div>' +
            (t.logicTip ? '<div style="font-size:12.5px;color:var(--ink-2);margin-top:4px;">🧭 ' + esc(t.logicTip) + '</div>' : '') +
            ((t.chunks && t.chunks.length)
              ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;">' +
                  t.chunks.map(c => (
                    '<button type="button" class="btn btn-sm" data-speak="' + esc(c.en) + '" title="' + esc(c.zh) + '">🔊 ' + esc(c.en) + ' <span style="color:var(--muted);font-weight:400;">' + esc(c.zh) + '</span></button>'
                  )).join('') +
                '</div>'
              : '') +
            '<textarea class="hw-textarea" style="min-height:74px;font-size:13.5px;margin-top:8px;" data-hwwrinput="' + esc(t.id) + '" placeholder="输入你的英文翻译...">' + esc(val) + '</textarea>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;align-items:center;">' +
              '<button type="button" class="btn btn-sm btn-primary" data-hwwrai="' + esc(t.id) + '"' + (isAiLoading ? ' disabled' : '') + '>' + (isAiLoading ? '⏳ AI 批改中...' : '✨ AI 批改我的翻译') + '</button>' +
              (val ? '<button type="button" class="btn btn-sm" data-speak="' + esc(val) + '">🔊 朗读我的翻译</button>' : '') +
            '</div>' +
            (aiTxt ? '<div class="hw-wr-ai-box">' + esc(aiTxt) + '</div>' : '') +
            '<details style="margin-top:8px;">' +
              '<summary style="font-size:12.5px;font-weight:800;cursor:pointer;color:var(--emerald);">✨ Band 7.0 参考译文</summary>' +
              '<div style="margin-top:6px;background:var(--emerald-soft);border:1px solid var(--emerald-bd);border-radius:10px;padding:9px 11px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
                  '<span style="font-size:11.5px;font-weight:800;color:var(--emerald);">高分参考表达</span>' +
                  '<button type="button" class="btn btn-sm" data-speak="' + esc(t.sampleEn || '') + '">🔊 朗读范句</button>' +
                '</div>' +
                '<div style="font-family:var(--font-serif);font-size:14.5px;line-height:1.6;color:var(--ink);">' + esc(t.sampleEn || '') + '</div>' +
              '</div>' +
            '</details>' +
          '</div>';
        });
        html += '</div>';
        return html;
      }

      function renderHomeworkView() {
        const container = document.getElementById('homeworkBody');
        if (!container) return;
        const list = (HOMEWORK_DATA && Array.isArray(HOMEWORK_DATA.assignments)) ? HOMEWORK_DATA.assignments : [];
        if (!list.length) {
          container.innerHTML = '<div class="card"><div style="color:var(--muted);">正在加载课后作业数据...</div></div>';
          return;
        }
        let html = renderHwSubjectTabsHtml();
        if (hwSubjectTab === 'reading') {
          html += renderReadingHomeworkView(getActiveHomework('reading'));
        } else if (hwSubjectTab === 'speaking') {
          html += renderSpeakingHomeworkView(getActiveHomework('speaking'));
        } else if (hwSubjectTab === 'writing') {
          html += renderWritingHomeworkView(getActiveHomework('writing'));
        } else {
          html += renderUpcomingSubjectView(hwSubjectTab);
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
          if (hwSpTimerId) { clearInterval(hwSpTimerId); hwSpTimerId = null; hwSpTimerQid = ''; }
          hwActivePeek = null;
          activeView = viewBtn.getAttribute('data-view');
          renderAll();
          return;
        }
        const hwSubjBtn = e.target.closest('[data-hwsubj]');
        if (hwSubjBtn) {
          stopAudioPlayback();
          if (hwSpTimerId) { clearInterval(hwSpTimerId); hwSpTimerId = null; hwSpTimerQid = ''; }
          hwActivePeek = null;
          hwSubjectTab = hwSubjBtn.getAttribute('data-hwsubj') || 'reading';
          renderHomeworkView();
          return;
        }
        const hwRdSubBtn = e.target.closest('[data-hwrdsub]');
        if (hwRdSubBtn) {
          stopAudioPlayback();
          hwActivePeek = null;
          hwReadingSubTab = hwRdSubBtn.getAttribute('data-hwrdsub') || 'active';
          renderHomeworkView();
          return;
        }
        const hwSpSubBtn = e.target.closest('[data-hwspsub]');
        if (hwSpSubBtn) {
          stopAudioPlayback();
          if (hwSpTimerId) { clearInterval(hwSpTimerId); hwSpTimerId = null; hwSpTimerQid = ''; }
          hwSpeakingSubTab = hwSpSubBtn.getAttribute('data-hwspsub') || 'live';
          renderHomeworkView();
          return;
        }
        const hwSpDateBtn = e.target.closest('[data-hwspdate]');
        if (hwSpDateBtn) {
          stopAudioPlayback();
          hwSpDailyDate = hwSpDateBtn.getAttribute('data-hwspdate') || '';
          renderHomeworkView();
          return;
        }
        if (e.target.closest('#btnHwSpDailyMask')) {
          hwSpDailyMask = !hwSpDailyMask;
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwSpRevealEl = e.target.closest('[data-hwspdailyreveal]');
        if (hwSpRevealEl && hwSpRevealEl.classList.contains('hw-sp-mask-blur')) {
          hwSpRevealEl.classList.remove('hw-sp-mask-blur');
          return;
        }
        const hwArchPickBtn = e.target.closest('[data-hwarchpick]');
        if (hwArchPickBtn) {
          stopAudioPlayback();
          hwArchiveKey = hwArchPickBtn.getAttribute('data-hwarchpick') || '';
          renderHomeworkView();
          return;
        }
        const hwToggleArchBtn = e.target.closest('[data-hwtogglearchive]') || e.target.closest('[data-hwunarchive]');
        if (hwToggleArchBtn) {
          const key = hwToggleArchBtn.getAttribute('data-hwtogglearchive') || hwToggleArchBtn.getAttribute('data-hwunarchive');
          const hw = getActiveHomework('reading');
          const hwState = getHwState();
          if (hw && key) {
            const code = key.split('::').pop();
            const psg = (hw.passages || []).find(p => p.code === code);
            const cur = psg ? isPassageArchived(hw, psg, hwState) : false;
            if (!hwState.archivedPassages || typeof hwState.archivedPassages !== 'object') hwState.archivedPassages = {};
            hwState.archivedPassages[key] = { archived: !cur, completedAt: !cur ? getTodayKey() : '' };
            saveAndSync();
            renderKeepScroll(() => renderHomeworkView());
            showToast(!cur ? '📚 已移入「已读精读库」供复习' : '↩️ 已移回精读作业');
          }
          return;
        }
        if (e.target.closest('#btnHwToggleArchiveMask')) {
          hwArchiveMaskRef = !hwArchiveMaskRef;
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const archRevEl = e.target.closest('[data-hwarchreveal]');
        if (archRevEl && archRevEl.classList.contains('is-masked')) {
          archRevEl.classList.remove('is-masked');
          return;
        }
        if (e.target.closest('#btnHwArchExportDocx') || e.target.closest('#btnHwArchExportPdf')) {
          const archivedList = getArchivedReadingPassages();
          const item = archivedList.find(x => x.key === hwArchiveKey) || archivedList[0];
          if (!item) return;
          if (e.target.closest('#btnHwArchExportDocx')) {
            const blob = buildPassageDocxBlob(item.hw, item.psg);
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = item.psg.code + '——' + item.psg.title + '.docx';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
            showToast('📄 已导出 Word');
          } else {
            openPassagePdfPrint(item.hw, item.psg);
          }
          return;
        }
        if (e.target.closest('#btnHwArchBatchEnroll')) {
          const archivedList = getArchivedReadingPassages();
          const item = archivedList.find(x => x.key === hwArchiveKey) || archivedList[0];
          if (!item) return;
          const hwState = getHwState();
          const caps = hwState.capturedWords[item.hw.id] || {};
          let newCnt = 0;
          for (const para of (item.psg.paragraphs || [])) {
            const pk = item.psg.code + '::' + para.para;
            for (const cw of (caps[pk] || [])) {
              if (addWordToReadingVocabFromHw(cw, item.psg.code + ' ' + para.para + '段')) newCnt++;
            }
          }
          saveAndSync({ readingVocab: true });
          showToast(newCnt > 0 ? ('📗 已录入 ' + newCnt + ' 个新词到阅读生词本') : '本篇生词均已在阅读生词本中');
          return;
        }
        const hwSpCheckBtn = e.target.closest('[data-hwspcheck]');
        if (hwSpCheckBtn) {
          const [hwId, ck] = hwSpCheckBtn.getAttribute('data-hwspcheck').split('|');
          const hwState = getHwState();
          if (!hwState.speakingChecks || typeof hwState.speakingChecks !== 'object') hwState.speakingChecks = {};
          if (!hwState.speakingChecks[hwId] || typeof hwState.speakingChecks[hwId] !== 'object') hwState.speakingChecks[hwId] = {};
          hwState.speakingChecks[hwId][ck] = !hwState.speakingChecks[hwId][ck];
          if (ck === 'uploadedScreenshot') {
            const hw = getActiveHomework('speaking');
            if (hwState.speakingChecks[hwId][ck]) {
              hwState.completedHomeworks[hwId] = true;
              if (hw && hw.date) getLog(hw.date).hwDone = true;
              showToast('🎉 口语作业已完成并自动勾选今日打卡');
            }
          }
          saveAndSync();
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwSpTimerBtn = e.target.closest('[data-hwsptimer]');
        if (hwSpTimerBtn) {
          const qid = hwSpTimerBtn.getAttribute('data-hwsptimer');
          const wasSame = hwSpTimerId !== null && hwSpTimerQid === qid;
          if (hwSpTimerId) {
            clearInterval(hwSpTimerId);
            hwSpTimerId = null;
          }
          document.querySelectorAll('[data-hwsptimer]').forEach(b => {
            b.classList.remove('btn-primary');
            b.textContent = '⏱️ 30s 自测';
          });
          if (wasSame) {
            hwSpTimerQid = '';
            return;
          }
          hwSpTimerQid = qid;
          hwSpTimerLeft = 30;
          hwSpTimerBtn.classList.add('btn-primary');
          hwSpTimerBtn.textContent = '⏹ 30s';
          hwSpTimerId = setInterval(() => {
            hwSpTimerLeft--;
            const btnNow = document.querySelector('[data-hwsptimer="' + qid + '"]');
            if (hwSpTimerLeft <= 0) {
              clearInterval(hwSpTimerId);
              hwSpTimerId = null;
              hwSpTimerQid = '';
              if (btnNow) {
                btnNow.classList.remove('btn-primary');
                btnNow.textContent = '⏱️ 30s 自测';
              }
              showToast('⏱️ 30 秒答题时间到！');
            } else if (btnNow) {
              btnNow.textContent = '⏹ ' + hwSpTimerLeft + 's';
            }
          }, 1000);
          return;
        }
        if (e.target.closest('#btnHwSpExportDocx')) {
          const hw = getActiveHomework('speaking');
          if (!hw) return;
          const blob = buildSpeakingDocxBlob(hw);
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = hw.course + '——口语稿.docx';
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
          showToast('📄 已导出 Word');
          return;
        }
        if (e.target.closest('#btnHwSpExportPdf')) {
          const hw = getActiveHomework('speaking');
          if (!hw) return;
          openSpeakingPdfPrint(hw);
          return;
        }
        const hwWrMatchBtn = e.target.closest('[data-hwwrmatch]');
        if (hwWrMatchBtn) {
          const hw = getActiveHomework('writing');
          if (!hw) return;
          const [mid, optKey] = hwWrMatchBtn.getAttribute('data-hwwrmatch').split('|');
          const hwState = getHwState();
          if (!hwState.writingAnswers || typeof hwState.writingAnswers !== 'object') hwState.writingAnswers = {};
          if (!hwState.writingAnswers[hw.id] || typeof hwState.writingAnswers[hw.id] !== 'object') hwState.writingAnswers[hw.id] = {};
          hwState.writingAnswers[hw.id][mid] = hwState.writingAnswers[hw.id][mid] === optKey ? '' : optKey;
          saveAndSync();
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        if (e.target.closest('#btnHwWrGrade')) {
          hwWritingChecked = true;
          renderKeepScroll(() => renderHomeworkView());
          showToast('✅ 已完成配对与填空判分');
          return;
        }
        const hwWrDoneBtn = e.target.closest('[data-hwwrdone]');
        if (hwWrDoneBtn) {
          const hwId = hwWrDoneBtn.getAttribute('data-hwwrdone');
          const hw = getActiveHomework('writing');
          const hwState = getHwState();
          const cur = Boolean(hwState.completedHomeworks && hwState.completedHomeworks[hwId]);
          if (!hwState.completedHomeworks || typeof hwState.completedHomeworks !== 'object') hwState.completedHomeworks = {};
          hwState.completedHomeworks[hwId] = !cur;
          if (!cur && hw && hw.date) getLog(hw.date).hwDone = true;
          saveAndSync();
          renderKeepScroll(() => renderHomeworkView());
          showToast(!cur ? '🎉 写作作业已完成并自动勾选今日打卡' : '↩️ 已取消完成状态');
          return;
        }
        if (e.target.closest('#btnHwWrExportDocx')) {
          const hw = getActiveHomework('writing');
          if (!hw) return;
          const blob = buildWritingDocxBlob(hw);
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = hw.course + '——课后作业.docx';
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
          showToast('📄 已导出 Word');
          return;
        }
        if (e.target.closest('#btnHwWrExportPdf')) {
          const hw = getActiveHomework('writing');
          if (!hw) return;
          openWritingPdfPrint(hw);
          return;
        }
        const hwWrAiBtn = e.target.closest('[data-hwwrai]');
        if (hwWrAiBtn) {
          const hw = getActiveHomework('writing');
          if (hw) gradeHwWritingTrans(hw, hwWrAiBtn.getAttribute('data-hwwrai'));
          return;
        }
        // Homework inline word lookup card & controls
        if (e.target.closest('#btnHwPeekClose')) {
          closeHwPeek();
          return;
        }
        if (e.target.closest('#btnHwPeekRetry')) {
          if (hwActivePeek) {
            if (hwActivePeek.isWriting) {
              openHwSimplePeek(hwActivePeek.displayWord, hwActivePeek.sentId, hwActivePeek.sentEn, hwActivePeek.title, hwActivePeek.tokenIdx, { forceRefresh: true });
            } else {
              openHwInlinePeek(hwActivePeek.displayWord, hwActivePeek.paraKey, hwActivePeek.sentIdx, { forceRefresh: true, tokenIdx: hwActivePeek.tokenIdx });
            }
          }
          return;
        }
        if (e.target.closest('#btnHwPeekStagePhrase')) {
          if (!hwActivePeek || !hwActivePeek.paraKey) return;
          const hw = getActiveHomework('reading');
          if (!hw) return;
          const info = hwActivePeek.info || {};
          const phText = String(info.phrase || '').trim();
          if (!phText) return;
          const added = toggleWordInParaNotebook(hw.id, hwActivePeek.paraKey, {
            word: phText,
            ipa: info.phraseIpa || '',
            pos: 'phr.',
            meaning: info.phraseMeaning || info.meaning || ''
          });
          saveAndSync();
          const phBtn = document.getElementById('btnHwPeekStagePhrase');
          if (phBtn) {
            phBtn.classList.toggle('active-nb', added);
            phBtn.textContent = added ? '✓ 短语已存右侧' : '📓 短语存右侧';
          }
          document.querySelectorAll('.hw-phrase-chip[data-hwaddphrase-pk]').forEach(chip => {
            if (chip.getAttribute('data-hwaddphrase-pk') === hwActivePeek.paraKey) {
              const sid = chip.getAttribute('data-hwaddphrase-sid');
              const pIdx = Number(chip.getAttribute('data-hwaddphrase-idx'));
              const found = findHwSentenceById(hw, sid);
              const phObj = found && found.sent && Array.isArray(found.sent.phrases) ? found.sent.phrases[pIdx] : null;
              if (phObj && phObj.phrase.toLowerCase() === phText.toLowerCase()) {
                chip.classList.toggle('is-staged', added);
                const lastSpan = chip.querySelector('span:last-child');
                if (lastSpan) lastSpan.textContent = added ? '✓' : '+';
              }
            }
          });
          patchHwParaSideDom(hw.id, hwActivePeek.paraKey);
          showToast(added ? '📓 已将短语「' + phText + '」存至右侧生词本' : '已从右侧段落生词移除');
          return;
        }
        if (e.target.closest('#btnHwPeekStage')) {
          if (!hwActivePeek) return;
          const hw = getActiveHomework('reading');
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
          const stageBtn = document.getElementById('btnHwPeekStage');
          if (stageBtn) {
            stageBtn.classList.toggle('active-nb', added);
            stageBtn.textContent = added ? '✓ 已存右侧' : '📓 暂存右侧';
          }
          patchHwParaSideDom(hw.id, hwActivePeek.paraKey);
          showToast(added ? '📓 已暂存到右侧段落生词' : '已从右侧段落生词移除');
          return;
        }
        const hwWrWordEl = e.target.closest('.hw-wr-word[data-hwword]');
        if (hwWrWordEl) {
          e.stopPropagation();
          const sentEl = hwWrWordEl.closest('.hw-wr-sent[data-hwwrsid]');
          if (sentEl) {
            const sid = sentEl.getAttribute('data-hwwrsid');
            const sentEn = sentEl.getAttribute('data-hwwrsent') || '';
            const hw = getActiveHomework('writing');
            const title = sentEl.getAttribute('data-hwwrtitle') || (hw ? (hw.course + ' ' + hw.title) : '雅思写作精读');
            const tIdx = Number(hwWrWordEl.getAttribute('data-hwidx'));
            if (hwActivePeek && hwActivePeek.isWriting && hwActivePeek.sentId === sid && hwActivePeek.tokenIdx === tIdx) {
              closeHwPeek();
              return;
            }
            openHwSimplePeek(
              hwWrWordEl.getAttribute('data-hwword'),
              sid,
              sentEn,
              title,
              Number.isFinite(tIdx) ? tIdx : -1
            );
          }
          return;
        }
        if (hwActivePeek && hwActivePeek.isWriting && e.target.closest('.hw-wr-sent') && !e.target.closest('input')) {
          closeHwPeek();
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
          hwParaSyntaxOpen.clear();
          hwParaSyntaxClosed.clear();
          hwSentSyntaxOpen.clear();
          hwSentSyntaxClosed.clear();
          renderHomeworkView();
          return;
        }
        const hwModeBtn = e.target.closest('[data-hwmode]');
        if (hwModeBtn) {
          hwMode = hwModeBtn.getAttribute('data-hwmode') || 'bare';
          hwParaSyntaxOpen.clear();
          hwParaSyntaxClosed.clear();
          hwSentSyntaxOpen.clear();
          hwSentSyntaxClosed.clear();
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwToggleSyntaxBtn = e.target.closest('[data-hwtogglesyntax]');
        if (hwToggleSyntaxBtn) {
          const pk = hwToggleSyntaxBtn.getAttribute('data-hwtogglesyntax');
          if (hwMode === 'syntax' || hwMode === 'full') {
            if (hwParaSyntaxClosed.has(pk)) hwParaSyntaxClosed.delete(pk);
            else hwParaSyntaxClosed.add(pk);
          } else {
            if (hwParaSyntaxOpen.has(pk)) hwParaSyntaxOpen.delete(pk);
            else hwParaSyntaxOpen.add(pk);
          }
          const hw = getActiveHomework('reading');
          const psg = hw && hw.passages ? (hw.passages[hwPassageIdx] || hw.passages[0]) : null;
          const para = psg && psg.paragraphs ? psg.paragraphs.find(p => (psg.code + '::' + p.para) === pk) : null;
          if (para && Array.isArray(para.sentences)) {
            for (const s of para.sentences) {
              hwSentSyntaxOpen.delete(s.id);
              hwSentSyntaxClosed.delete(s.id);
            }
          }
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwSentSyntaxBtn = e.target.closest('[data-hwsentsyntax]');
        if (hwSentSyntaxBtn) {
          const sid = hwSentSyntaxBtn.getAttribute('data-hwsentsyntax');
          const pk = hwSentSyntaxBtn.getAttribute('data-hwsentpk') || '';
          const isParaSyn = (hwMode === 'syntax' || hwMode === 'full')
            ? !hwParaSyntaxClosed.has(pk)
            : hwParaSyntaxOpen.has(pk);
          if (isParaSyn) {
            if (hwSentSyntaxClosed.has(sid)) hwSentSyntaxClosed.delete(sid);
            else hwSentSyntaxClosed.add(sid);
          } else {
            if (hwSentSyntaxOpen.has(sid)) hwSentSyntaxOpen.delete(sid);
            else hwSentSyntaxOpen.add(sid);
          }
          renderKeepScroll(() => renderHomeworkView());
          return;
        }
        const hwAddPhraseBtn = e.target.closest('[data-hwaddphrase-sid]');
        if (hwAddPhraseBtn) {
          const pk = hwAddPhraseBtn.getAttribute('data-hwaddphrase-pk');
          const sid = hwAddPhraseBtn.getAttribute('data-hwaddphrase-sid');
          const pIdx = Number(hwAddPhraseBtn.getAttribute('data-hwaddphrase-idx'));
          const hw = getActiveHomework('reading');
          if (!hw || !pk || !sid) return;
          const found = findHwSentenceById(hw, sid);
          const ph = found && found.sent && Array.isArray(found.sent.phrases) ? found.sent.phrases[pIdx] : null;
          if (!ph || !ph.phrase) return;
          const added = toggleWordInParaNotebook(hw.id, pk, {
            word: ph.phrase,
            ipa: ph.ipa || '',
            pos: 'phr.',
            meaning: ph.meaning || ''
          });
          saveAndSync();
          hwAddPhraseBtn.classList.toggle('is-staged', added);
          const lastSpan = hwAddPhraseBtn.querySelector('span:last-child');
          if (lastSpan) lastSpan.textContent = added ? '✓' : '+';
          const phBtn = document.getElementById('btnHwPeekStagePhrase');
          if (phBtn && hwActivePeek && hwActivePeek.paraKey === pk && String((hwActivePeek.info && hwActivePeek.info.phrase) || '').toLowerCase() === ph.phrase.toLowerCase()) {
            phBtn.classList.toggle('active-nb', added);
            phBtn.textContent = added ? '✓ 短语已存右侧' : '📓 短语存右侧';
          }
          patchHwParaSideDom(hw.id, pk);
          showToast(added ? '📓 已将短语「' + ph.phrase + '」存至右侧生词本' : '已从右侧段落生词移除');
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
          const hw = getActiveHomework('reading');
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
          const hw = getActiveHomework('reading');
          if (!hw) return;
          const pk = hwDoneParaBtn.getAttribute('data-hwdonepara');
          const hwState = getHwState();
          if (!hwState.doneParas[hw.id]) hwState.doneParas[hw.id] = {};
          hwState.doneParas[hw.id][pk] = !hwState.doneParas[hw.id][pk];
          const code = pk.split('::')[0];
          const psg = (hw.passages || []).find(p => p.code === code);
          const allParaDone = psg && (psg.paragraphs || []).length > 0 && (psg.paragraphs || []).every(pr => Boolean(hwState.doneParas[hw.id][psg.code + '::' + pr.para]));
          if (allParaDone && psg) {
            if (!hwState.archivedPassages || typeof hwState.archivedPassages !== 'object') hwState.archivedPassages = {};
            const aKey = getHwArchiveKey(hw, psg);
            hwState.archivedPassages[aKey] = { archived: true, completedAt: getTodayKey() };
            showToast('🎉 本篇已全部完成，已自动归入「📚 已读精读库」');
          }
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
          const hw = getActiveHomework('reading');
          const psg = hw && hw.passages ? hw.passages[hwPassageIdx] : null;
          const para = psg && psg.paragraphs ? psg.paragraphs.find(p => (psg.code + '::' + p.para) === pk) : null;
          if (para) playHomeworkParagraph(pk, para.sentences || [], hwPlayParaBtn);
          return;
        }
        const hwAddManBtn = e.target.closest('[data-hwaddman]');
        if (hwAddManBtn) {
          const pk = hwAddManBtn.getAttribute('data-hwaddman');
          const hw = getActiveHomework('reading');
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
          if (wInp) wInp.value = '';
          if (zInp) zInp.value = '';
          saveAndSync();
          patchHwParaSideDom(hw.id, pk);
          showToast('📓 已暂存「' + wVal + '」到右侧生词');
          return;
        }
        if (e.target.closest('#btnHwBatchEnrollRv') || e.target.closest('#btnHwBatchEnrollRvFooter')) {
          const hw = getActiveHomework('reading');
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
          const hw = getActiveHomework('reading');
          const hwState = getHwState();
          const list = hw && hwState.capturedWords[hw.id] && hwState.capturedWords[hw.id][pk];
          if (Array.isArray(list)) {
            list.splice(Number(idxStr), 1);
            saveAndSync();
            patchHwParaSideDom(hw.id, pk);
            showToast('已删除该生词');
          }
          return;
        }
        if (e.target.closest('#btnHwExportDocx')) {
          const hw = getActiveHomework('reading');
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
          const hw = getActiveHomework('reading');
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
        const simonModeBtn = e.target.closest('[data-simonmode]');
        if (simonModeBtn) {
          simonReadMode = simonModeBtn.getAttribute('data-simonmode') || 'full';
          renderKeepScroll();
          return;
        }
        const simonAiBtn = e.target.closest('[data-simonai]');
        if (simonAiBtn) {
          const sKey = simonAiBtn.getAttribute('data-simonai');
          const ctx = getCurrentSimonCtx();
          if (ctx && ctx.sKey === sKey) analyzeSimonEssayWithAi(sKey, ctx.item);
          return;
        }
        if (e.target.closest('#btnSimonExportDocx') || e.target.closest('#btnSimonExportPdf')) {
          const ctx = getCurrentSimonCtx();
          if (!ctx) return;
          if (e.target.closest('#btnSimonExportDocx')) {
            const blob = buildSimonDocxBlob(ctx);
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'Simon范文精读——' + (ctx.item.title || ctx.sKey) + '.docx';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
            showToast('📄 已导出 Word');
          } else {
            openSimonPdfPrint(ctx);
          }
          return;
        }
        const wTransAiBtn = e.target.closest('[data-wtransai]');
        if (wTransAiBtn) {
          const id = wTransAiBtn.getAttribute('data-wtransai');
          const all = MATERIALS.writingTrans100 || [];
          const item = all.find(x => String(x.id) === String(id));
          if (item) checkWTransWithAi(item);
          return;
        }
        if (e.target.closest('#btnWTransAiBatch')) {
          checkWTransBatch();
          return;
        }
        if (e.target.closest('#btnWTransExportBatchDocx') || e.target.closest('#btnWTransExportBatchPdf') || e.target.closest('#btnWTransExportAllDocx')) {
          const all = MATERIALS.writingTrans100 || [];
          const b = sliceBatch(all, 'writingTrans', 5);
          if (e.target.closest('#btnWTransExportBatchDocx')) {
            const blob = buildWTransDocxBlob(b.items, '100句翻译——第' + (b.start + 1) + '-' + b.end + '句');
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = '100句翻译_第' + (b.start + 1) + '-' + b.end + '句.docx';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
            showToast('📄 已导出本批 Word');
          } else if (e.target.closest('#btnWTransExportBatchPdf')) {
            openWTransPdfPrint(b.items, '100句翻译——第' + (b.start + 1) + '-' + b.end + '句');
          } else {
            const drafts = (fullState.dailyCheckin && fullState.dailyCheckin.writingTransDrafts) || {};
            const written = all.filter(it => String(drafts[String(it.id)] || '').trim().length > 0);
            if (!written.length) { showToast('暂无已填写的翻译句子'); return; }
            const blob = buildWTransDocxBlob(written, '100句翻译——已写汇总（共' + written.length + '句）');
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = '100句翻译_全部已写_' + written.length + '句.docx';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
            showToast('📦 已导出全部已写 ' + written.length + ' 句');
          }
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
        const jumpHwBtn = e.target.closest('[data-jump-hw]');
        if (jumpHwBtn) {
          stopAudioPlayback();
          hwSubjectTab = jumpHwBtn.getAttribute('data-jump-hw') || 'reading';
          activeView = 'homework';
          renderAll();
          return;
        }
        const jumpLibBtn = e.target.closest('[data-jump-lib]');
        if (jumpLibBtn) {
          stopAudioPlayback();
          activeLibSubj = jumpLibBtn.getAttribute('data-jump-lib') || 'speaking';
          activeView = 'library';
          renderAll();
          return;
        }
        if (e.target.closest('[data-scroll-li]')) {
          const wb = document.getElementById('workbenchCard');
          if (wb) wb.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        if (e.target.closest('#btnCamOrderMode')) {
          const li = getListeningState();
          li.orderMode = li.orderMode === 'part-first' ? 'test-first' : 'part-first';
          saveAndSync();
          renderKeepScroll(() => renderTodayWorkbench());
          showToast(li.orderMode === 'part-first' ? '🔀 已切为「按 Part 优先」' : '🔀 已切为「按套推进」');
          return;
        }
        if (e.target.closest('#btnCamPrev') || e.target.closest('#btnCamNext')) {
          const li = getListeningState();
          const seq = buildCamSequence(li.orderMode);
          const idx = Math.max(0, seq.indexOf(li.activeCode));
          const delta = e.target.closest('#btnCamPrev') ? -1 : 1;
          const nextIdx = (idx + delta + seq.length) % seq.length;
          li.activeCode = seq[nextIdx];
          saveAndSync();
          renderKeepScroll(() => { renderChecklist(); renderTodayWorkbench(); });
          return;
        }
        if (e.target.closest('#btnToggleCamGrid')) {
          camGridOpen = !camGridOpen;
          renderKeepScroll(() => renderTodayWorkbench());
          return;
        }
        if (e.target.closest('#btnToggleCamSummary')) {
          camSummaryOpen = !camSummaryOpen;
          renderKeepScroll(() => renderTodayWorkbench());
          return;
        }
        const camJumpBtn = e.target.closest('[data-camjump]');
        if (camJumpBtn) {
          const li = getListeningState();
          li.activeCode = camJumpBtn.getAttribute('data-camjump') || 'C13T1P1';
          saveAndSync();
          renderKeepScroll(() => { renderChecklist(); renderTodayWorkbench(); });
          return;
        }
        const camTabBtn = e.target.closest('[data-camtab]');
        if (camTabBtn) {
          camMatTab = camTabBtn.getAttribute('data-camtab') || 'questions';
          renderKeepScroll(() => renderTodayWorkbench());
          return;
        }
        const camRateBtn = e.target.closest('[data-camrate]');
        if (camRateBtn) {
          camAudioRate = Number(camRateBtn.getAttribute('data-camrate') || 1.0);
          const audioEl = document.getElementById('camAudioPlayer');
          if (audioEl) audioEl.playbackRate = camAudioRate;
          document.querySelectorAll('[data-camrate]').forEach(b => {
            b.classList.toggle('active', Number(b.getAttribute('data-camrate')) === camAudioRate);
          });
          return;
        }
        if (e.target.closest('#camAudioBack5') || e.target.closest('#camAudioFwd5')) {
          const audioEl = document.getElementById('camAudioPlayer');
          if (audioEl) {
            const delta = e.target.closest('#camAudioBack5') ? -5 : 5;
            audioEl.currentTime = Math.max(0, Math.min(audioEl.duration || 9999, (audioEl.currentTime || 0) + delta));
          }
          return;
        }
        if (e.target.closest('#btnCamCompleteNext')) {
          const li = getListeningState();
          const prevCode = li.activeCode || 'C13T1P1';
          const rec = ensureListeningRecord(prevCode);
          const prevCompleted = Boolean(rec.completed);
          const prevCompletedAt = rec.completedAt || '';
          const log = getLog(activeDate);
          const prevLogDone = Boolean(log.listeningDone);
          const prevLogCode = log.listeningPartCode || '';

          rec.completed = true;
          rec.completedAt = activeDate;
          rec.updatedAt = Date.now();
          log.listeningDone = true;
          log.listeningPartCode = prevCode;

          const seq = buildCamSequence(li.orderMode);
          const curIdx = Math.max(0, seq.indexOf(prevCode));
          let nextCode = seq[(curIdx + 1) % seq.length];
          for (let offset = 1; offset <= seq.length; offset++) {
            const cand = seq[(curIdx + offset) % seq.length];
            if (!li.records[cand] || !li.records[cand].completed) {
              nextCode = cand;
              break;
            }
          }
          li.activeCode = nextCode;
          saveAndSync();
          renderKeepScroll(() => { renderChecklist(); renderTodayWorkbench(); });
          showToast('✅ 已完成 ' + prevCode + ' 修复，推进到 ' + nextCode, () => {
            li.activeCode = prevCode;
            rec.completed = prevCompleted;
            rec.completedAt = prevCompletedAt;
            rec.updatedAt = Date.now();
            log.listeningDone = prevLogDone;
            log.listeningPartCode = prevLogCode;
            saveAndSync();
            renderKeepScroll(() => { renderChecklist(); renderTodayWorkbench(); });
          });
          return;
        }
        if (e.target.closest('#btnCamUncomplete')) {
          const li = getListeningState();
          const code = li.activeCode || 'C13T1P1';
          const rec = ensureListeningRecord(code);
          rec.completed = false;
          rec.completedAt = '';
          rec.updatedAt = Date.now();
          saveAndSync();
          renderKeepScroll(() => { renderChecklist(); renderTodayWorkbench(); });
          showToast('↩ 已取消 ' + code + ' 完成状态');
          return;
        }
        if (e.target.closest('#btnCamJumpNextTodo')) {
          const li = getListeningState();
          const seq = buildCamSequence(li.orderMode);
          const curIdx = Math.max(0, seq.indexOf(li.activeCode));
          let nextCode = seq[(curIdx + 1) % seq.length];
          for (let offset = 1; offset <= seq.length; offset++) {
            const cand = seq[(curIdx + offset) % seq.length];
            if (!li.records[cand] || !li.records[cand].completed) {
              nextCode = cand;
              break;
            }
          }
          li.activeCode = nextCode;
          saveAndSync();
          renderKeepScroll(() => { renderChecklist(); renderTodayWorkbench(); });
          return;
        }
        if (e.target.closest('#btnCamExportDocx') || e.target.closest('#btnCamExportPdf')) {
          const li = getListeningState();
          const code = li.activeCode || 'C13T1P1';
          const rec = getListeningRecord(code);
          const partData = (CAM_LISTENING && CAM_LISTENING.parts && CAM_LISTENING.parts[code]) || null;
          if (e.target.closest('#btnCamExportDocx')) {
            const blob = buildListeningDocxBlob(code, rec, partData);
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = code + '_听力精听与三色错误修复.docx';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
            showToast('📄 已导出 Word');
          } else {
            openListeningPdfPrint(code, rec, partData);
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
        if (e.target && (e.target.id === 'selCamBook' || e.target.id === 'selCamTest' || e.target.id === 'selCamPart')) {
          const b = document.getElementById('selCamBook');
          const t = document.getElementById('selCamTest');
          const p = document.getElementById('selCamPart');
          if (b && t && p) {
            const li = getListeningState();
            li.activeCode = 'C' + b.value + 'T' + t.value + 'P' + p.value;
            saveAndSync();
            renderKeepScroll(() => { renderChecklist(); renderTodayWorkbench(); });
          }
          return;
        }
        if (e.target && e.target.matches('[data-lifield]')) {
          const field = e.target.getAttribute('data-lifield');
          const li = getListeningState();
          const rec = ensureListeningRecord(li.activeCode || 'C13T1P1');
          rec[field] = e.target.value;
          rec.updatedAt = Date.now();
          saveAndSync();
          return;
        }
        if (e.target && e.target.id === 'hwSelect') {
          const curHw = getActiveHomework('reading');
          const prog = getHomeworkProgress(curHw);
          if (curHw && prog.totalParas > 0 && prog.doneParas < prog.totalParas) {
            e.target.value = curHw.id;
            showToast('🔒 当前作业未完成，请先完成全部段落再切换');
            return;
          }
          getHwState().activeHomeworkId = e.target.value;
          hwPassageIdx = -1;
          hwFilterMode = 'all';
          hwSelectedParas.clear();
          saveAndSync();
          renderHomeworkView();
          return;
        }
        if (e.target && e.target.matches('textarea[data-hwnote]')) {
          const hw = getActiveHomework('reading');
          if (!hw) return;
          const pk = e.target.getAttribute('data-hwnote');
          const hwState = getHwState();
          if (!hwState.notes[hw.id] || typeof hwState.notes[hw.id] !== 'object') hwState.notes[hw.id] = {};
          hwState.notes[hw.id][pk] = e.target.value;
          saveAndSync();
        }
        if (e.target && e.target.matches('textarea[data-hwsenttrans]')) {
          const hw = getActiveHomework('reading');
          if (!hw) return;
          const sid = e.target.getAttribute('data-hwsenttrans');
          const hwState = getHwState();
          if (!hwState.sentTrans[hw.id] || typeof hwState.sentTrans[hw.id] !== 'object') hwState.sentTrans[hw.id] = {};
          hwState.sentTrans[hw.id][sid] = e.target.value;
          saveAndSync();
        }
        if (e.target && e.target.matches('textarea[data-hwspdraft]')) {
          const hw = getActiveHomework('speaking');
          if (!hw) return;
          const qid = e.target.getAttribute('data-hwspdraft');
          const hwState = getHwState();
          if (!hwState.speakingDrafts || typeof hwState.speakingDrafts !== 'object') hwState.speakingDrafts = {};
          if (!hwState.speakingDrafts[hw.id] || typeof hwState.speakingDrafts[hw.id] !== 'object') hwState.speakingDrafts[hw.id] = {};
          hwState.speakingDrafts[hw.id][qid] = e.target.value;
          saveAndSync();
        }
        if (e.target && e.target.matches('[data-hwwrinput]')) {
          const hw = getActiveHomework('writing');
          if (!hw) return;
          const qid = e.target.getAttribute('data-hwwrinput');
          const hwState = getHwState();
          if (!hwState.writingAnswers || typeof hwState.writingAnswers !== 'object') hwState.writingAnswers = {};
          if (!hwState.writingAnswers[hw.id] || typeof hwState.writingAnswers[hw.id] !== 'object') hwState.writingAnswers[hw.id] = {};
          hwState.writingAnswers[hw.id][qid] = e.target.value;
          saveAndSync();
        }
        if (e.target && e.target.matches('textarea[data-wtransdraft]')) {
          const id = e.target.getAttribute('data-wtransdraft');
          if (!fullState.dailyCheckin.writingTransDrafts || typeof fullState.dailyCheckin.writingTransDrafts !== 'object') {
            fullState.dailyCheckin.writingTransDrafts = {};
          }
          fullState.dailyCheckin.writingTransDrafts[id] = e.target.value;
          saveAndSync();
        }
        if (e.target && e.target.matches('textarea[data-simonnote]')) {
          const sKey = e.target.getAttribute('data-simonnote');
          if (!fullState.dailyCheckin.simonNotes || typeof fullState.dailyCheckin.simonNotes !== 'object') {
            fullState.dailyCheckin.simonNotes = {};
          }
          fullState.dailyCheckin.simonNotes[sKey] = e.target.value;
          saveAndSync();
        }
        if (e.target && e.target.matches('textarea[data-hwhandoutnote]')) {
          const key = e.target.getAttribute('data-hwhandoutnote');
          const hwState = getHwState();
          if (!hwState.handoutNotes || typeof hwState.handoutNotes !== 'object') hwState.handoutNotes = {};
          hwState.handoutNotes[key] = e.target.value;
          saveAndSync();
        }
      });

      document.addEventListener('input', e => {
        if (e.target && e.target.matches('[data-lifield]')) {
          const field = e.target.getAttribute('data-lifield');
          const li = getListeningState();
          const rec = ensureListeningRecord(li.activeCode || 'C13T1P1');
          rec[field] = e.target.value;
          rec.updatedAt = Date.now();
          clearTimeout(camInputTimer);
          camInputTimer = setTimeout(() => saveAndSync(), 400);
          return;
        }
        if (e.target && e.target.matches('textarea[data-hwsenttrans]')) {
          const hw = getActiveHomework('reading');
          if (!hw) return;
          const sid = e.target.getAttribute('data-hwsenttrans');
          const hwState = getHwState();
          if (!hwState.sentTrans[hw.id] || typeof hwState.sentTrans[hw.id] !== 'object') hwState.sentTrans[hw.id] = {};
          hwState.sentTrans[hw.id][sid] = e.target.value;
          clearTimeout(hwInputTimer);
          hwInputTimer = setTimeout(() => saveAndSync(), 400);
        } else if (e.target && e.target.matches('textarea[data-hwnote]')) {
          const hw = getActiveHomework('reading');
          if (!hw) return;
          const pk = e.target.getAttribute('data-hwnote');
          const hwState = getHwState();
          if (!hwState.notes[hw.id] || typeof hwState.notes[hw.id] !== 'object') hwState.notes[hw.id] = {};
          hwState.notes[hw.id][pk] = e.target.value;
          clearTimeout(hwInputTimer);
          hwInputTimer = setTimeout(() => saveAndSync(), 400);
        } else if (e.target && e.target.matches('textarea[data-hwspdraft]')) {
          const hw = getActiveHomework('speaking');
          if (!hw) return;
          const qid = e.target.getAttribute('data-hwspdraft');
          const hwState = getHwState();
          if (!hwState.speakingDrafts || typeof hwState.speakingDrafts !== 'object') hwState.speakingDrafts = {};
          if (!hwState.speakingDrafts[hw.id] || typeof hwState.speakingDrafts[hw.id] !== 'object') hwState.speakingDrafts[hw.id] = {};
          hwState.speakingDrafts[hw.id][qid] = e.target.value;
          const pace = countSpWordsAndPace(e.target.value);
          const metaEl = document.querySelector('[data-hwspmeta="' + qid + '"]');
          if (metaEl) {
            metaEl.className = 'hw-sp-pace' + (pace.isSweet ? ' is-sweet' : '');
            metaEl.textContent = pace.wc
              ? ('约 ' + pace.wc + ' 词 · 预计 ' + pace.sec + ' 秒' + (pace.isSweet ? '（黄金时长）' : ''))
              : '建议 55–75 词（25–35 秒）';
          }
          clearTimeout(hwInputTimer);
          hwInputTimer = setTimeout(() => saveAndSync(), 400);
        } else if (e.target && e.target.matches('[data-hwwrinput]')) {
          const hw = getActiveHomework('writing');
          if (!hw) return;
          const qid = e.target.getAttribute('data-hwwrinput');
          const hwState = getHwState();
          if (!hwState.writingAnswers || typeof hwState.writingAnswers !== 'object') hwState.writingAnswers = {};
          if (!hwState.writingAnswers[hw.id] || typeof hwState.writingAnswers[hw.id] !== 'object') hwState.writingAnswers[hw.id] = {};
          hwState.writingAnswers[hw.id][qid] = e.target.value;
          const pillEl = document.getElementById('hwWrProgPill');
          if (pillEl) {
            const prog = getHomeworkProgress(hw);
            pillEl.textContent = prog.doneParas + '/' + prog.totalParas + ' 题已填';
          }
          clearTimeout(hwInputTimer);
          hwInputTimer = setTimeout(() => saveAndSync(), 400);
        } else if (e.target && e.target.matches('textarea[data-wtransdraft]')) {
          const id = e.target.getAttribute('data-wtransdraft');
          if (!fullState.dailyCheckin.writingTransDrafts || typeof fullState.dailyCheckin.writingTransDrafts !== 'object') {
            fullState.dailyCheckin.writingTransDrafts = {};
          }
          fullState.dailyCheckin.writingTransDrafts[id] = e.target.value;
          clearTimeout(hwInputTimer);
          hwInputTimer = setTimeout(() => saveAndSync(), 400);
        } else if (e.target && e.target.matches('textarea[data-simonnote]')) {
          const sKey = e.target.getAttribute('data-simonnote');
          if (!fullState.dailyCheckin.simonNotes || typeof fullState.dailyCheckin.simonNotes !== 'object') {
            fullState.dailyCheckin.simonNotes = {};
          }
          fullState.dailyCheckin.simonNotes[sKey] = e.target.value;
          clearTimeout(hwInputTimer);
          hwInputTimer = setTimeout(() => saveAndSync(), 400);
        } else if (e.target && e.target.matches('textarea[data-hwhandoutnote]')) {
          const key = e.target.getAttribute('data-hwhandoutnote');
          const hwState = getHwState();
          if (!hwState.handoutNotes || typeof hwState.handoutNotes !== 'object') hwState.handoutNotes = {};
          hwState.handoutNotes[key] = e.target.value;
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
      if (!simonIntensiveLoaded) {
        fetch('./data/simon-intensive.json')
          .then(r => (r && r.ok ? r.json() : null))
          .then(json => {
            if (json && typeof json === 'object') {
              SIMON_INTENSIVE = json;
              simonIntensiveLoaded = true;
              if (activeView === 'today') renderTodayWorkbench();
            }
          })
          .catch(() => {});
      }
      if (!camListeningLoaded) {
        fetch('./data/cam-listening.json')
          .then(r => (r && r.ok ? r.json() : null))
          .then(json => {
            if (json && typeof json === 'object' && json.parts) {
              CAM_LISTENING = json;
              camListeningLoaded = true;
              if (activeView === 'today') renderTodayWorkbench();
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
  .replace('__SIMON_INT__', () => safeJsonEmbed(SIMON_INTENSIVE_DATA))
  .replace('__CAM_LISTENING__', () => safeJsonEmbed(CAM_LISTENING_DATA))
  .replace('__VOCAB_WORD_IDS__', () => safeJsonEmbed(VOCAB_WORD_IDS));

fs.mkdirSync(path.dirname(DIST_OUT), { recursive: true });
fs.writeFileSync(DIST_OUT, html, 'utf-8');
fs.writeFileSync(ROOT_OUT, html, 'utf-8');

console.log(`✔ Built 04_雅思每日打卡与课表.html (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`);
console.log(`  Schedule Days: ${COURSE_SCHEDULE.length} | Wanglu Chapters: ${WANGLU_CHAPTERS.length}`);
console.log(`  Outputs:\n   - ${ROOT_OUT}\n   - ${DIST_OUT}`);
