import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getIpa } from '../data/ipa-dict.js';
import { getCollocTrans } from '../data/colloc-trans.js';
import { semanticFamilies } from '../data/vocab-book.js';
import { SPLIT_WORD_DATA, SHORT_EXAMPLES } from '../data/vocab-splits-and-examples.js';
import {
  EXTRA_IPA,
  EXTRA_COLLOC_TRANS,
  PAIR_SPLIT_DATA,
  EXTRA_EXAMPLES
} from '../data/trainer-data.js';
import { MEANING_OVERRIDES } from '../data/vocab-meaning-enrich.js';
import { RELATED_OVERRIDES } from '../data/vocab-related-enrich.js';
import { SIMPLE_DICTATION_SENTENCES } from '../data/simple-dictation-sentences.js';
import { getDefaultWordTier } from '../data/vocab-tiers.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DATA_DIR = path.join(ROOT, 'data');
const DAYS_DIR = path.join(DATA_DIR, 'days');

export const UK_US_VARIANTS = {
  organise: ['organize'],
  organize: ['organise'],
  recognize: ['recognise'],
  recognise: ['recognize'],
  realize: ['realise'],
  realise: ['realize'],
  analyze: ['analyse'],
  analyse: ['analyze'],
  judgment: ['judgement'],
  judgement: ['judgment'],
  behavior: ['behaviour'],
  behaviour: ['behavior'],
  practise: ['practice'],
  practice: ['practise'],
  civilisation: ['civilization'],
  civilization: ['civilisation'],
  canceled: ['cancelled'],
  cancelled: ['canceled'],
  calibre: ['caliber'],
  caliber: ['calibre'],
  fibre: ['fiber'],
  fiber: ['fibre'],
  artifact: ['artefact'],
  artefact: ['artifact'],
  harbour: ['harbor'],
  harbor: ['harbour'],
  theatre: ['theater'],
  theater: ['theatre']
};

export function resolveIpaSafe(wordStr) {
  if (EXTRA_IPA[wordStr]) return EXTRA_IPA[wordStr];
  if (EXTRA_IPA[wordStr.toLowerCase()]) return EXTRA_IPA[wordStr.toLowerCase()];
  try {
    return getIpa(wordStr);
  } catch {
    return getIpa(wordStr.toLowerCase());
  }
}

export function resolveCollocTransSafe(colloc = '', explicit = '') {
  if (explicit) return explicit;
  if (!colloc) return '';
  if (EXTRA_COLLOC_TRANS[colloc]) return EXTRA_COLLOC_TRANS[colloc];
  try {
    return getCollocTrans(colloc);
  } catch {
    return '';
  }
}

export function makeSlugId(word) {
  return 'w-' + word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function buildAccepted(word) {
  const lower = word.toLowerCase().trim();
  const out = new Set([lower]);
  if (UK_US_VARIANTS[lower]) {
    for (const v of UK_US_VARIANTS[lower]) out.add(v);
  }
  if (lower === "it's no use doing" || lower === 'it’s no use doing') {
    out.add("it's no use doing");
    out.add('its no use doing');
    out.add("it's no good doing");
    out.add('its no good doing');
    out.add('no use doing');
  }
  if (lower === 'devote ... to doing') {
    out.add('devote ... to doing');
    out.add('devote to doing');
    out.add('devote sth to doing');
    out.add('devote');
  }
  return [...out];
}

export function getSpeechText(word) {
  if (word === 'devote ... to doing') return 'devote something to doing';
  return word.replace(/[’']/g, "'").replace(/\.\.\./g, 'something');
}

export function normalizeDateTag(rawDate = '', fileName = '') {
  const s = String(rawDate || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const fMatch = String(fileName || '').match(/(\d{4}-\d{2}-\d{2})\.js$/);
  if (fMatch) return fMatch[1];
  const cnMatch = s.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (cnMatch) {
    return `${cnMatch[1]}-${cnMatch[2].padStart(2, '0')}-${cnMatch[3].padStart(2, '0')}`;
  }
  return '筑基档案';
}

const POS_START_RX = /^(?:(?:v|n|adj|adv|prep|conj|pron|vt|vi|phr)\.(?:\s*phr\.)?(?:\s*\/\s*(?:v|n|adj|adv|prep|conj|pron|vt|vi|phr)\.(?:\s*phr\.)?)*|句型)\s*/i;

export function normalizeMeaningWithPos(word, pos = '', rawMeaning = '') {
  const lower = String(word || '').trim().toLowerCase();
  if (MEANING_OVERRIDES[lower]) return MEANING_OVERRIDES[lower];

  let m = String(rawMeaning || '')
    .trim()
    .replace(/;\s*(?=(?:v|n|adj|adv|prep|conj|pron|vt|vi|phr)\.)/gi, '；');
  if (!m) return '';
  if (POS_START_RX.test(m)) return m;

  const p = String(pos || '').trim();
  if (!p) return m;

  let prefix = p;
  if (p === 'phrase') prefix = 'phr.';
  else if (p === 'v. (pt./pp.)') prefix = 'v.';
  else if (p === '形式主语结构') prefix = '句型';
  else if (p === 'v. + doing') prefix = 'v.';
  else if (p === 'v. phr. + doing') prefix = 'v. phr.';
  else if (p === 'adj. + doing') prefix = 'adj. phr.';
  else if (p === 'prep. to + doing') prefix = 'v. phr.';
  else if (p.includes('/') && /[;；]\s*(?:v|n|adj|adv|prep|conj|pron)\./i.test(m)) {
    prefix = p.split('/')[0].trim();
  }

  return `${prefix} ${m}`;
}

export async function buildUnifiedVocabEntries() {
  const entries = [];
  const byLowerWord = new Map();
  const wordDatesMap = new Map();
  const fallbackDateMap = new Map();

  function recordWordDate(wordStr, dateTag = '', fallbackDateTag = '') {
    const key = String(wordStr || '').trim().toLowerCase();
    if (!key) return;
    if (dateTag) {
      if (!wordDatesMap.has(key)) wordDatesMap.set(key, new Set());
      wordDatesMap.get(key).add(dateTag);
    } else if (fallbackDateTag) {
      if (!fallbackDateMap.has(key)) fallbackDateMap.set(key, new Set());
      fallbackDateMap.get(key).add(fallbackDateTag);
    }
  }

  // Dynamically discover all data/vocab-YYYY-MM-DD.js modules (sorted newest first)
  const vocabDateFiles = fs.readdirSync(DATA_DIR)
    .map(f => {
      const m = f.match(/^vocab-(\d{4}-\d{2}-\d{2})\.js$/);
      return m ? { file: f, fileDate: m[1] } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.fileDate.localeCompare(a.fileDate));

  const forgottenLists = [];
  const newLists = [];
  for (const { file, fileDate } of vocabDateFiles) {
    const mod = await import(pathToFileURL(path.join(DATA_DIR, file)).href);
    for (const [expName, expVal] of Object.entries(mod)) {
      if (!Array.isArray(expVal)) continue;
      if (/FORGOTTEN/i.test(expName)) {
        forgottenLists.push({ file, fileDate, items: expVal });
      } else {
        newLists.push({ file, fileDate, items: expVal });
      }
    }
  }

  // Load all day files & clean example pool
  const dayFiles = fs.readdirSync(DAYS_DIR)
    .filter(f => f.endsWith('.js') && !f.startsWith('_'))
    .sort();
  const days = [];
  const cleanSentences = [];

  for (const file of dayFiles) {
    const mod = await import(pathToFileURL(path.join(DAYS_DIR, file)).href);
    const day = mod.default;
    if (day.isGrammarMap) continue;
    day._fileName = file;
    days.push(day);
    for (const s of (day.module1?.sentences || [])) {
      const enParts = String(s.text || '').split(/\s+\/\s+|\s+｜\s+/).map(x => x.trim()).filter(Boolean);
      const zhParts = String(s.trans || '').split(/\s+\/\s+|\s+｜\s+/).map(x => x.trim()).filter(Boolean);
      enParts.forEach((enPart, i) => {
        const cleanEn = enPart.replace(/^(一般主动|一般被动|完成主动|完成被动|感官动词|使役动词)：/, '').trim();
        const wc = cleanEn.split(/\s+/).length;
        if (wc >= 5 && wc <= 28) {
          cleanSentences.push({
            en: cleanEn,
            zh: (zhParts[i] || zhParts[0] || '').trim()
          });
        }
      });
    }
  }

  function pickExample(word, explicitEn = '', explicitZh = '') {
    const lower = word.toLowerCase().trim();
    if (EXTRA_EXAMPLES[word]) return EXTRA_EXAMPLES[word];
    if (EXTRA_EXAMPLES[lower]) return EXTRA_EXAMPLES[lower];
    if (SHORT_EXAMPLES[word]) return SHORT_EXAMPLES[word];
    if (SHORT_EXAMPLES[lower]) return SHORT_EXAMPLES[lower];
    if (explicitEn && explicitEn.trim().split(/\s+/).length <= 28 && explicitZh) {
      return { en: explicitEn.trim(), zh: explicitZh.trim() };
    }
    const head = lower.split(' ')[0];
    if (head.length >= 3) {
      const rx = new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
      const hit = cleanSentences.find(s => rx.test(s.en));
      if (hit && hit.zh) return hit;
    }
    return { en: '', zh: '' };
  }

  // Standalone metadata lookup from semanticFamilies + days
  const standaloneIndex = new Map();
  for (const fam of semanticFamilies) {
    for (const it of fam.items) {
      if (!it.word.includes('/') && !it.word.includes('—')) {
        standaloneIndex.set(it.word.toLowerCase().trim(), it);
      }
    }
  }
  for (const d of days) {
    for (const vg of (d.module1?.vocabGroups || [])) {
      for (const it of vg.items) {
        if (!it.word.includes('/') && !it.word.includes('—')) {
          standaloneIndex.set(it.word.toLowerCase().trim(), it);
        }
      }
    }
  }

  function addSingleWord(rawData) {
    let word = String(rawData.word).trim();
    // Normalize special forms
    if (word === 'It’s no use / good doing') word = "It's no use doing";
    if (word === 'sink — sank — sunk') word = 'sink';

    const key = word.toLowerCase();
    recordWordDate(key, rawData.dateTag || '', rawData.fallbackDateTag || '');
    if (byLowerWord.has(key)) return;

    const ex = pickExample(word, rawData.example || '', rawData.exampleTrans || '');
    const status = 'new';
    const colloc = rawData.collocation || '';
    const collocTrans = resolveCollocTransSafe(colloc, rawData.collocationTrans || '');

    const item = {
      id: makeSlugId(word),
      word,
      ipa: resolveIpaSafe(word),
      pos: rawData.pos || '',
      meaning: normalizeMeaningWithPos(word, rawData.pos || '', rawData.meaning || ''),
      status,
      defaultStatus: status,
      related: RELATED_OVERRIDES[key] || rawData.related || '',
      mnemonic: rawData.mnemonic || '',
      collocation: colloc,
      collocationTrans: collocTrans,
      example_en: ex.en,
      example_zh: ex.zh,
      note: rawData.note || '',
      origin: rawData.origin || '',
      accepted: buildAccepted(word),
      speechText: getSpeechText(word)
    };

    byLowerWord.set(key, item);
    entries.push(item);
  }

  function ingestItem(item, defaultStatus, defaultStarred, originLabel, defaultRelated, dateTag = '', fallbackDateTag = '') {
    const rawWord = String(item.word).trim();

    // Special idiom/verb normalizations
    if (rawWord === 'It’s no use / good doing') {
      addSingleWord({
        word: "It's no use doing",
        pos: item.pos,
        meaning: '做……没用 / 没好处（亦作 It’s no good doing）',
        status: defaultStatus,
        starred: defaultStarred,
        related: '常见变体：It’s no good doing',
        mnemonic: item.mnemonic,
        collocation: item.collocation,
        collocationTrans: item.collocationTrans,
        note: item.tip || '',
        origin: originLabel,
        dateTag,
        fallbackDateTag
      });
      return;
    }

    if (rawWord === 'sink — sank — sunk') {
      const meta = PAIR_SPLIT_DATA.sink;
      addSingleWord({
        word: 'sink',
        pos: meta.pos,
        meaning: meta.meaning,
        status: defaultStatus,
        starred: defaultStarred,
        related: meta.related,
        mnemonic: meta.mnemonic,
        collocation: meta.collocation,
        collocationTrans: meta.collocationTrans,
        example: meta.example,
        exampleTrans: meta.exampleTrans,
        note: item.tip || '',
        origin: originLabel,
        dateTag,
        fallbackDateTag
      });
      return;
    }

    if (rawWord === 'driven / drive') {
      const meta = PAIR_SPLIT_DATA.drive;
      addSingleWord({
        word: 'drive',
        pos: meta.pos,
        meaning: meta.meaning,
        status: defaultStatus,
        starred: defaultStarred,
        related: meta.related,
        mnemonic: meta.mnemonic,
        collocation: meta.collocation,
        collocationTrans: meta.collocationTrans,
        example: meta.example,
        exampleTrans: meta.exampleTrans,
        origin: originLabel,
        dateTag,
        fallbackDateTag
      });
      return;
    }

    if (rawWord === 'laid / lay') {
      const meta = PAIR_SPLIT_DATA.lay;
      addSingleWord({
        word: 'lay',
        pos: meta.pos,
        meaning: meta.meaning,
        status: defaultStatus,
        starred: defaultStarred,
        related: meta.related,
        mnemonic: meta.mnemonic,
        collocation: meta.collocation,
        collocationTrans: meta.collocationTrans,
        example: meta.example,
        exampleTrans: meta.exampleTrans,
        origin: originLabel,
        dateTag,
        fallbackDateTag
      });
      return;
    }

    if (rawWord === 'manage / managed to') {
      recordWordDate('manage to', dateTag, fallbackDateTag);
      const existing = byLowerWord.get('manage to');
      if (existing) {
        if (!existing.related.includes('managed to')) {
          existing.related = existing.related
            ? existing.related + '；过去式：managed to'
            : '过去式：managed to';
        }
      } else {
        const meta = SPLIT_WORD_DATA['manage to'];
        addSingleWord({
          word: 'manage to',
          pos: meta.pos,
          meaning: meta.meaning,
          status: defaultStatus,
          starred: defaultStarred,
          related: (meta.related ? meta.related + '；' : '') + '过去式：managed to',
          mnemonic: meta.mnemonic,
          collocation: meta.collocation,
          collocationTrans: meta.collocationTrans,
          example: meta.example,
          exampleTrans: meta.exampleTrans,
          note: meta.tip || '',
          origin: originLabel,
          dateTag,
          fallbackDateTag
        });
      }
      return;
    }

    // Split EVERY '/' bundle into single words!
    if (rawWord.includes('/')) {
      const parts = rawWord.split('/').map(s => s.trim()).filter(Boolean);
      for (const part of parts) {
        const keyLower = part.toLowerCase();
        recordWordDate(keyLower, dateTag, fallbackDateTag);
        if (byLowerWord.has(keyLower)) continue;
        const meta =
          PAIR_SPLIT_DATA[part] ||
          PAIR_SPLIT_DATA[keyLower] ||
          SPLIT_WORD_DATA[part] ||
          SPLIT_WORD_DATA[keyLower] ||
          standaloneIndex.get(keyLower);
        if (!meta) {
          throw new Error(`Missing split metadata for "${part}" (from "${rawWord}")`);
        }
        addSingleWord({
          word: part,
          pos: meta.pos,
          meaning: meta.meaning,
          status: defaultStatus,
          starred: defaultStarred,
          related: meta.related || defaultRelated || '',
          mnemonic: meta.mnemonic || item.mnemonic || '',
          collocation: meta.collocation || '',
          collocationTrans: meta.collocationTrans || '',
          example: meta.example || '',
          exampleTrans: meta.exampleTrans || '',
          note: meta.tip || item.note || '',
          origin: originLabel,
          dateTag,
          fallbackDateTag
        });
      }
      return;
    }

    // Single word
    addSingleWord({
      word: rawWord,
      pos: item.pos,
      meaning: item.meaning,
      status: defaultStatus,
      starred: defaultStarred,
      related: item.related || defaultRelated || '',
      mnemonic: item.mnemonic || '',
      collocation: item.collocation || '',
      collocationTrans: item.collocationTrans || '',
      example: item.example || '',
      exampleTrans: item.exampleTrans || '',
      note: item.note || item.tip || '',
      origin: originLabel,
      dateTag,
      fallbackDateTag
    });
  }

  // 1. Dynamic Forgotten / Review Lists from data/vocab-YYYY-MM-DD.js (preserve original days/*.js date if present)
  for (const grp of forgottenLists) {
    const mmdd = grp.fileDate.slice(5).replace('-', '.');
    for (const item of grp.items) {
      const itemDate = item.date ? normalizeDateTag(item.date, grp.file) : '';
      ingestItem(
        item,
        'forgotten',
        Boolean(item.starred),
        item.starred ? `${mmdd} 模块A · ☆重灾区` : `${mmdd} 模块A · 高频遗忘`,
        item.related || '',
        itemDate,
        grp.fileDate
      );
    }
  }

  // 2. Dynamic New Word Lists from data/vocab-YYYY-MM-DD.js (newest first)
  for (const grp of newLists) {
    const mmdd = grp.fileDate.slice(5).replace('-', '.');
    for (const item of grp.items) {
      const itemDate = normalizeDateTag(item.date || grp.fileDate, grp.file);
      ingestItem(item, 'new', false, `${mmdd} 新词待背`, item.related || '', itemDate, '');
    }
  }

  // 3. Historical Vocab Book (fallback to 筑基档案 if not already tagged by a dated file)
  for (const fam of semanticFamilies) {
    const famLabel = fam.title.replace(/（.*）/, '');
    for (const it of fam.items) {
      const isHistForgotten = it.repeatForget || it.sourceTag === '高频遗忘词';
      const itemDate = it.date ? normalizeDateTag(it.date, '') : '';
      ingestItem(
        it,
        isHistForgotten ? 'forgotten' : 'mastered',
        Boolean(it.repeatForget),
        isHistForgotten ? `历史遗忘词 · ${fam.num}` : `核心词库 · ${fam.num}`,
        famLabel,
        itemDate,
        '筑基档案'
      );
    }
  }

  // 4. All Remaining Historical Core Words across days/*.js
  for (const d of days) {
    const dayDate = normalizeDateTag(d.id || d.dateFull, d._fileName);
    for (const vg of (d.module1?.vocabGroups || [])) {
      for (const item of vg.items) {
        const itemDate = item.date ? normalizeDateTag(item.date, d._fileName) : dayDate;
        ingestItem(
          item,
          'mastered',
          false,
          `${d.dayNum === '00' ? 'Mod 00' : d.dayNum} 核心词`,
          d.dateFull,
          itemDate,
          ''
        );
      }
    }
  }

  // Tag 2026-12-15 Feishu red-highlighted existing word(s)
  recordWordDate('figure', '2026-12-15');

  // Finalize normalized date & dates array on every entry (YYYY-MM-DD desc first, 筑基档案 last)
  for (const e of entries) {
    const lk = e.word.toLowerCase();
    const rawSet = wordDatesMap.get(lk)?.size ? wordDatesMap.get(lk) : fallbackDateMap.get(lk);
    const arr = rawSet && rawSet.size ? [...rawSet] : ['筑基档案'];
    arr.sort((a, b) => {
      if (a === b) return 0;
      if (a === '筑基档案') return 1;
      if (b === '筑基档案') return -1;
      return b.localeCompare(a);
    });
    e.dates = arr;
    e.date = arr[0];
    const sd = SIMPLE_DICTATION_SENTENCES[e.id];
    e.dictation_en = (sd && sd.en) || e.example_en;
    e.dictation_zh = (sd && sd.zh) || e.example_zh;
    e.dictation_target = (sd && sd.target) || e.word;
    e.tier = getDefaultWordTier(e.word);
  }

  // Sort: starred -> forgotten -> new -> mastered
  const rank = { starred: 0, forgotten: 1, new: 2, mastered: 3 };
  entries.sort((a, b) => rank[a.status] - rank[b.status]);

  // Build-time strict validation
  const seenCheck = new Set();
  for (const e of entries) {
    if (e.word.includes('/')) throw new Error(`Word still contains '/': ${e.word}`);
    const lk = e.word.toLowerCase();
    if (seenCheck.has(lk)) throw new Error(`Duplicate word: ${e.word}`);
    seenCheck.add(lk);
    if (!e.ipa) throw new Error(`Missing IPA for ${e.word}`);
    if (!e.meaning) throw new Error(`Missing meaning for ${e.word}`);
    if (!POS_START_RX.test(e.meaning)) {
      throw new Error(`Missing explicit POS prefix in meaning for "${e.word}": ${e.meaning}`);
    }
    if (/[（(][^）)]*[（(]/.test(e.meaning)) {
      throw new Error(`Nested parentheses found in meaning for "${e.word}": ${e.meaning}`);
    }
    if (/^(v\.|n\.|adj\.|adv\.|prep\.|conj\.|pron\.)\s+\1/i.test(e.meaning)) {
      throw new Error(`Duplicated POS prefix in meaning for "${e.word}": ${e.meaning}`);
    }
    if (!e.mnemonic) throw new Error(`Missing mnemonic for ${e.word}`);
    if (!e.example_en || !e.example_zh) throw new Error(`Missing example for ${e.word}`);
    if (!/^(\d{4}-\d{2}-\d{2}|筑基档案)$/.test(e.date) || !Array.isArray(e.dates) || !e.dates.length) {
      throw new Error(`Invalid date tag on "${e.word}": ${e.date}`);
    }
  }

  return entries;
}
