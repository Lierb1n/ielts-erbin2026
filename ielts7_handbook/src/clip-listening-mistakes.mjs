import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { getTenantAccessToken, listWikiChildren, listAllBlocks } from './feishu-api.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE = path.resolve(ROOT, '..');
const TRUE_DIR = path.join(WORKSPACE, 'information', '真题');
const C21_ZIP = path.join(TRUE_DIR, '剑雅21（真题+音频+解析）', 'C21音频.zip');
const C21_AUDIO_DIR = path.join(TRUE_DIR, '剑雅21（真题+音频+解析）', 'audio');
const DATA_PATH = path.join(ROOT, 'data', 'listening-mistake-drills.json');
const CLIPS_DIR = path.join(ROOT, 'data', 'audio-clips');
const PYTHON_EXE = 'D:\\Antigravity\\Tools\\audio-align\\.venv\\Scripts\\python.exe';
const ALIGN_SCRIPT = path.join(ROOT, 'src', 'align-clip.py');

let _mp3IndexCache = null;

function walkMp3s(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, d.name);
    if (d.isDirectory()) walkMp3s(full, out);
    else if (d.isFile() && d.name.toLowerCase().endsWith('.mp3') && !d.name.startsWith('._')) {
      out.push(full);
    }
  }
  return out;
}

function getMp3Index() {
  if (!_mp3IndexCache) _mp3IndexCache = walkMp3s(TRUE_DIR);
  return _mp3IndexCache;
}

function parseCode(raw) {
  const m = String(raw || '').trim().match(/C\s*(\d+)\s*[-_]?\s*T\s*(\d+)\s*[-_]?\s*[PS]\s*(\d+)(?:\.(\d+))?/i);
  if (!m) return null;
  return {
    book: Number(m[1]),
    test: Number(m[2]),
    part: Number(m[3]),
    sub: m[4] ? Number(m[4]) : null
  };
}

function extractC21FromZip(test, part, sub) {
  if (!fs.existsSync(C21_ZIP)) return null;
  const targetPrefix = `C21T${test}P${part}${sub ? '.' + sub : ''}`;
  const py = `
import os, sys, zipfile
zpath, outdir, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(outdir, exist_ok=True)
with zipfile.ZipFile(zpath) as z:
    hits = [n for n in z.namelist() if not n.startswith('__MACOSX') and n.lower().endswith('.mp3') and os.path.basename(n).startswith(prefix)]
    for h in hits:
        z.extract(h, outdir)
    print('\\n'.join(os.path.join(outdir, h) for h in hits))
`;
  const out = execFileSync(PYTHON_EXE, ['-c', py, C21_ZIP, C21_AUDIO_DIR, targetPrefix], { encoding: 'utf8' }).trim();
  if (!out) return null;
  _mp3IndexCache = null; // refresh cache
  return out.split(/\r?\n/)[0].trim();
}

export function resolveCambridgeMp3(audioKey) {
  const parsed = parseCode(audioKey);
  if (!parsed) return null;
  const { book, test, part, sub } = parsed;
  const index = getMp3Index();

  const bookRe = new RegExp(`(?:剑\\s*${book}(?!\\d)|IELTS\\s*${book}(?!\\d)|Cambridge\\s*${book}(?!\\d)|(?:^|[^a-zA-Z0-9])C${book}(?!\\d))`, 'i');
  const testRe = new RegExp(`(?:Test\\s*${test}(?!\\d)|T${test}(?!\\d))`, 'i');
  const partRe = sub != null
    ? new RegExp(`(?:Part\\s*${part}|Section\\s*${part}|[PS]${part})\\.${sub}(?!\\d)`, 'i')
    : new RegExp(`(?:Part\\s*${part}(?!\\d)|Section\\s*${part}(?!\\d)|[PS]${part}(?!\\d))`, 'i');

  const hit = index.find(p => {
    const rel = path.relative(TRUE_DIR, p);
    const name = path.basename(p);
    return bookRe.test(rel) && testRe.test(rel) && (partRe.test(name) || partRe.test(rel));
  });
  if (hit) return hit;

  if (book === 21) {
    return extractC21FromZip(test, part, sub);
  }
  return null;
}

async function checkFeishuNewChapters(dataset) {
  const credPath = path.join(os.homedir(), '.ielts_feishu_cred.json');
  if (!fs.existsSync(credPath)) {
    throw new Error(`Missing Feishu credentials at ${credPath}`);
  }
  const cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  const token = await getTenantAccessToken();
  const subs = await listWikiChildren(token, cred.wikiSpaceId, cred.nodes.listening);
  const doneSet = new Set((dataset.completedChapters || []).map(c => c.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()));

  const synced = [];
  const added = [];
  for (const s of subs) {
    const norm = String(s.title || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const isSynced = doneSet.has(norm);
    const blocks = await listAllBlocks(token, s.obj_token);
    const mistakes = blocks.filter(b => (b.block_type === 12 || b.block_type === 13) && (b.children || []).length > 0).length;
    if (isSynced) synced.push({ title: s.title, mistakes });
    else added.push({ title: s.title, mistakes, objToken: s.obj_token });
  }
  console.log(`Feishu listening subpages: ${subs.length} total (${synced.length} synced, ${added.length} new)`);
  if (synced.length) console.log('  Synced:', synced.map(x => `${x.title}(${x.mistakes})`).join(', '));
  if (added.length) console.log('  NEW chapters to sync:', added.map(x => `${x.title}(${x.mistakes})`).join(', '));
  else console.log('  ✔ No new un-synced chapters in Feishu.');
}

async function main() {
  const dataset = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

  if (process.argv.includes('--test-resolve')) {
    const samples = ['C9T2P1', 'C13T1P1', 'C17T1P1', 'C18T2P4', 'C20T1P1', 'C21T1P1.1', 'C21T1P1.2'];
    let ok = 0;
    for (const s of samples) {
      const p = resolveCambridgeMp3(s);
      if (p) { ok++; console.log(`OK   ${s} -> ${path.relative(TRUE_DIR, p)}`); }
      else { console.log(`MISS ${s}`); }
    }
    console.log(`Resolved ${ok}/${samples.length}`);
    process.exit(ok === samples.length ? 0 : 1);
  }

  if (process.argv.includes('--check-feishu')) {
    await checkFeishuNewChapters(dataset);
    process.exit(0);
  }

  const force = process.argv.includes('--force');
  fs.mkdirSync(CLIPS_DIR, { recursive: true });

  const manifest = [];
  for (const item of dataset.items || []) {
    const outMp3 = path.join(CLIPS_DIR, `${item.id}.mp3`);
    if (!force && fs.existsSync(outMp3) && fs.statSync(outMp3).size > 2048) {
      continue;
    }
    const srcKey = item.audioKey || item.source.replace(/-/g, '');
    const srcMp3 = resolveCambridgeMp3(srcKey);
    if (!srcMp3 || !fs.existsSync(srcMp3)) {
      console.error(`Missing source MP3 for ${item.id} (${srcKey})`);
      continue;
    }
    manifest.push({ id: item.id, source: item.source, sourceMp3: srcMp3, sentence: item.sentence, outMp3 });
  }

  if (!manifest.length) {
    console.log(`✔ All ${(dataset.items || []).length} clips already exist in ${CLIPS_DIR}`);
    process.exit(0);
  }

  const tmpManifest = path.join(os.tmpdir(), `ielts_align_${Date.now()}.json`);
  fs.writeFileSync(tmpManifest, JSON.stringify(manifest, null, 2), 'utf8');
  try {
    execFileSync(PYTHON_EXE, [ALIGN_SCRIPT, tmpManifest], {
      stdio: 'inherit',
      env: { ...process.env, HF_HOME: 'D:\\Antigravity\\Tools\\audio-align\\hf_cache' }
    });
  } finally {
    fs.rmSync(tmpManifest, { force: true });
  }

  const missing = (dataset.items || []).filter(it => {
    const p = path.join(CLIPS_DIR, `${it.id}.mp3`);
    return !fs.existsSync(p) || fs.statSync(p).size < 2048;
  });
  if (missing.length) {
    console.error(`⚠️ Missing ${missing.length} clip(s):`, missing.map(m => m.id).join(', '));
    process.exit(1);
  }
  console.log(`✔ Verified all ${(dataset.items || []).length} Cambridge real-audio clips in ${CLIPS_DIR}`);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
