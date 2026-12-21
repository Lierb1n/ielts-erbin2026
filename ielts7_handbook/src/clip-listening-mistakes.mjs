import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE = path.resolve(ROOT, '..');
const DATA_PATH = path.join(ROOT, 'data', 'listening-mistake-drills.json');
const CLIPS_DIR = path.join(ROOT, 'data', 'audio-clips');
const PYTHON_EXE = 'D:\\Antigravity\\Tools\\audio-align\\.venv\\Scripts\\python.exe';
const ALIGN_SCRIPT = path.join(ROOT, 'src', 'align-clip.py');

const SOURCE_MAP = {
  'C21T1P1.1': path.join(WORKSPACE, 'information', '真题', '剑雅21（真题+音频+解析）', 'audio', 'C21T1P1.1.mp3'),
  'C21T1P1.2': path.join(WORKSPACE, 'information', '真题', '剑雅21（真题+音频+解析）', 'audio', 'C21T1P1.2.mp3'),
  'C13T1P1': path.join(WORKSPACE, 'information', '真题', '剑雅真题【4-19】', '[音频]4-19', '剑13', 'Test1.Section1.mp3'),
  'C9T2P1': path.join(WORKSPACE, 'information', '真题', '剑雅真题【4-19】', '[音频]4-19', '剑9', 'Test2', 'Test2.Section1.mp3')
};

const force = process.argv.includes('--force');
const dataset = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
fs.mkdirSync(CLIPS_DIR, { recursive: true });

const manifest = [];
for (const item of dataset.items || []) {
  const outMp3 = path.join(CLIPS_DIR, `${item.id}.mp3`);
  if (!force && fs.existsSync(outMp3) && fs.statSync(outMp3).size > 2048) {
    continue;
  }
  const srcKey = item.audioKey || item.source.replace(/-/g, '');
  const srcMp3 = SOURCE_MAP[srcKey];
  if (!srcMp3 || !fs.existsSync(srcMp3)) {
    console.error(`Missing source MP3 for ${item.id} (${srcKey}): ${srcMp3}`);
    continue;
  }
  manifest.push({
    id: item.id,
    source: item.source,
    sourceMp3: srcMp3,
    sentence: item.sentence,
    outMp3
  });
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
    env: {
      ...process.env,
      HF_HOME: 'D:\\Antigravity\\Tools\\audio-align\\hf_cache'
    }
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
