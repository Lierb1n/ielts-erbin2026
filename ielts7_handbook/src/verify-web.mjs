import fs from 'node:fs';
import path from 'node:path';
import { buildUnifiedVocabEntries } from './vocab-dataset.mjs';

const SRC_DIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const HANDBOOK_ROOT = path.resolve(SRC_DIR, '..');
const WORKSPACE_ROOT = path.resolve(HANDBOOK_ROOT, '..');
const DATA_DIR = path.join(HANDBOOK_ROOT, 'data');

let failures = 0;
function ok(msg) {
  console.log('✔ ' + msg);
}
function fail(msg) {
  failures++;
  console.error('✖ ' + msg);
}

// 1. Validate all JSON files in data/
const jsonFiles = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json')).sort();
for (const file of jsonFiles) {
  try {
    const raw = fs.readFileSync(path.join(DATA_DIR, file), 'utf8');
    JSON.parse(raw);
    ok(`JSON valid: data/${file}`);
  } catch (err) {
    fail(`JSON parse failed: data/${file} -> ${err.message}`);
  }
}

// 2. Validate unified vocab dataset & IPA coverage
try {
  const entries = await buildUnifiedVocabEntries();
  if (!Array.isArray(entries) || entries.length === 0) {
    fail('Vocab dataset is empty');
  } else {
    const seenIds = new Set();
    const missingIpa = [];
    const emptyWords = [];
    const dupIds = [];
    for (const e of entries) {
      if (!e.word || !String(e.word).trim()) emptyWords.push(e.id || '(unknown)');
      if (!e.ipa || !String(e.ipa).trim()) missingIpa.push(e.word || e.id);
      if (seenIds.has(e.id)) dupIds.push(e.id);
      seenIds.add(e.id);
    }
    if (emptyWords.length) fail(`Empty vocab words: ${emptyWords.join(', ')}`);
    if (missingIpa.length) fail(`Missing IPA (${missingIpa.length}): ${missingIpa.slice(0, 8).join(', ')}`);
    if (dupIds.length) fail(`Duplicate vocab IDs: ${dupIds.join(', ')}`);
    if (!emptyWords.length && !missingIpa.length && !dupIds.length) {
      ok(`Vocab dataset valid: ${entries.length} entries, 100% IPA & unique IDs`);
    }
  }
} catch (err) {
  fail(`Vocab dataset build error: ${err.message}`);
}

// 3. Validate built HTML files, inline JS syntax, and critical anchors
const HTML_CHECKS = [
  { file: '01_雅思语法体系手册.html', anchors: [] },
  { file: '02_雅思动态词汇本.html', anchors: ['vocab-row'] },
  { file: '03_雅思综合实战训练台.html', anchors: ['VOCAB_DATA', 'renderGroupRecognizePane', 'renderGroupSprintUi'] },
  { file: '04_雅思每日打卡与课表.html', anchors: ['MATERIALS', 'HOMEWORK_DATA', 'checkWTransWithAi', 'checkWTransBatch'] }
];

for (const spec of HTML_CHECKS) {
  const fullPath = path.join(WORKSPACE_ROOT, spec.file);
  if (!fs.existsSync(fullPath)) {
    fail(`Missing built HTML: ${spec.file}`);
    continue;
  }
  const html = fs.readFileSync(fullPath, 'utf8');
  const scripts = [...html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/gi)].filter(m => !/src=/i.test(m[0]));
  let scriptErr = false;
  scripts.forEach((m, idx) => {
    try {
      new Function(m[1]);
    } catch (err) {
      scriptErr = true;
      fail(`JS syntax error in ${spec.file} (script #${idx + 1}): ${err.message}`);
    }
  });
  for (const anchor of spec.anchors) {
    if (!html.includes(anchor)) {
      scriptErr = true;
      fail(`Missing critical anchor "${anchor}" in ${spec.file}`);
    }
  }
  if (!scriptErr) {
    ok(`HTML & JS valid: ${spec.file} (${scripts.length} inline scripts)`);
  }
}

if (failures > 0) {
  console.error(`\n❌ Verification failed with ${failures} error(s). Do NOT deploy until fixed.`);
  process.exit(1);
}
console.log('\n✅ All local web checks passed. Safe to deploy.');
