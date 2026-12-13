import fs from 'node:fs';
import path from 'node:path';
import { buildUnifiedVocabEntries } from './vocab-dataset.mjs';
import { MEANING_OVERRIDES } from '../data/vocab-meaning-enrich.js';

const SRC_DIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const ENRICH_FILE = path.resolve(SRC_DIR, '..', 'data', 'vocab-meaning-enrich.js');

function parseArgs(argv) {
  const opts = {
    key: (process.env.YYAPI_KEY || '').trim(),
    baseUrl: (process.env.YYAPI_BASE_URL || 'https://www.yyapi.cloud/v1').trim().replace(/\/+$/, ''),
    model: (process.env.YYAPI_MODEL || 'deepseek-v4.1-flash').trim(),
    all: false,
    batchSize: 20
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') opts.all = true;
    else if (a === '--key' && argv[i + 1]) opts.key = argv[++i].trim();
    else if (a === '--base-url' && argv[i + 1]) opts.baseUrl = argv[++i].trim().replace(/\/+$/, '');
    else if (a === '--model' && argv[i + 1]) opts.model = argv[++i].trim();
  }
  return opts;
}

function sanitizeMeaning(raw) {
  let s = String(raw || '').replace(/\s+/g, ' ').trim();
  // Enforce vocab-meaning-enrich.js rule: never nest (...) inside （...）
  s = s.replace(/\(([^()]*)\)/g, '$1');
  return s;
}

async function fetchCollinsBatch(batchWords, opts) {
  const url = /\/chat\/completions$/i.test(opts.baseUrl)
    ? opts.baseUrl
    : `${opts.baseUrl}/chat/completions`;

  const payloadList = batchWords.map(w => `${w.word} (${w.pos || ''})`).join('\n');
  const sysPrompt =
    '你是权威英汉词典编辑，请严格参照《柯林斯高阶英汉双解词典 (Collins COBUILD)》为给定英文单词提供简洁、地道、权威的中文释义。\n' +
    '必须返回纯 JSON 对象：{"word_lowercase":"词性. 权威中文释义（核心用法简注）"}\n' +
    '格式规则：\n' +
    '1. 键必须是小写原词（与输入完全一致）；\n' +
    '2. 值必须以标准词性开头（如 n. / v. / adj. / adv. / prep. / conj. / phr.，多词性用“；”分隔，例如：v. 推荐，建议；n. 推荐物）；\n' +
    '3. 每个词性保留柯林斯前 2-3 个最核心高频义项，禁止口水话，禁止在全角括号“（）”内嵌套半角括号“()”。';

  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 35000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${opts.key}`
        },
        body: JSON.stringify({
          model: opts.model,
          temperature: 0.1,
          max_tokens: 2400,
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: `请返回以下单词的柯林斯词典标准释义 JSON：\n${payloadList}` }
          ]
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const raw = String(data?.choices?.[0]?.message?.content || '')
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .trim();
      const m = raw.match(/\{[\s\S]*\}/);
      if (!m) throw new Error('JSON not found in response');
      return JSON.parse(m[0]);
    } catch (err) {
      if (attempt === 1) throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  return {};
}

function writeEnrichFile(mergedMap) {
  const lines = [
    '// Curated POS & Collins COBUILD / IELTS usage-pattern overrides',
    '// Rule: NEVER put nested parentheses (...) inside （...） so Chinese answer matching strips trailing notes cleanly.',
    '',
    'export const MEANING_OVERRIDES = {'
  ];
  const entries = Object.entries(mergedMap);
  entries.forEach(([k, v], idx) => {
    const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
    const safeVal = JSON.stringify(String(v));
    const comma = idx < entries.length - 1 ? ',' : '';
    lines.push(`  ${safeKey}: ${safeVal}${comma}`);
  });
  lines.push('};', '');
  fs.writeFileSync(ENRICH_FILE, lines.join('\n'), 'utf8');
}

const opts = parseArgs(process.argv.slice(2));
if (!opts.key) {
  console.error('❌ 缺少云影 API Key。请先在 PowerShell 运行：');
  console.error('   $env:YYAPI_KEY="你的云影API_Key"');
  console.error('   node ielts7_handbook\\src\\enrich-collins.mjs');
  process.exit(1);
}

const allEntries = await buildUnifiedVocabEntries();
const merged = { ...MEANING_OVERRIDES };
const targets = allEntries.filter(e => {
  const k = String(e.word || '').toLowerCase().trim();
  if (!k) return false;
  if (!opts.all && merged[k]) return false;
  return true;
});

console.log(`📚 词库总计 ${allEntries.length} 词，待按柯林斯标准校准：${targets.length} 词（模型：${opts.model}）`);

let updatedCount = 0;
for (let i = 0; i < targets.length; i += opts.batchSize) {
  const batch = targets.slice(i, i + opts.batchSize);
  const batchIdx = Math.floor(i / opts.batchSize) + 1;
  const totalBatches = Math.ceil(targets.length / opts.batchSize);
  try {
    const resObj = await fetchCollinsBatch(batch, opts);
    let hit = 0;
    for (const item of batch) {
      const k = String(item.word).toLowerCase().trim();
      const val = resObj[k] || resObj[item.word];
      if (val && typeof val === 'string') {
        merged[k] = sanitizeMeaning(val);
        hit++;
        updatedCount++;
      }
    }
    writeEnrichFile(merged);
    console.log(`✔ [${batchIdx}/${totalBatches}] 已写入 ${hit}/${batch.length} 词（累计 ${updatedCount}）`);
  } catch (err) {
    console.error(`⚠️ [${batchIdx}/${totalBatches}] 失败：${err.message}（已保存已完成进度）`);
  }
}

console.log(`\n✅ 完成！共校准 ${updatedCount} 词并保存至 ielts7_handbook/data/vocab-meaning-enrich.js`);
console.log('下一步请运行重建与自检：');
console.log('  node ielts7_handbook\\src\\build-trainer-html.mjs; node ielts7_handbook\\src\\build-vocab-html.mjs; node ielts7_handbook\\src\\verify-web.mjs');
