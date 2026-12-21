import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DATA_JSON = path.join(ROOT, 'data', 'listening-mistake-drills.json');
const SITE_JSON = path.join(ROOT, 'site', 'data', 'listening-mistake-drills.json');
const SRC_CLIPS = path.join(ROOT, 'data', 'audio-clips');
const DST_CLIPS = path.join(ROOT, 'site', 'audio', 'clips');

console.log('1/4 Aligning & clipping any new/missing Cambridge real-audio clips...');
execFileSync('node', [path.join(ROOT, 'src', 'clip-listening-mistakes.mjs')], { stdio: 'inherit' });

console.log('2/4 Copying listening-mistake-drills.json & MP3 clips to site/...');
fs.mkdirSync(path.dirname(SITE_JSON), { recursive: true });
fs.copyFileSync(DATA_JSON, SITE_JSON);

fs.mkdirSync(DST_CLIPS, { recursive: true });
let copied = 0;
if (fs.existsSync(SRC_CLIPS)) {
  for (const f of fs.readdirSync(SRC_CLIPS).filter(n => n.endsWith('.mp3'))) {
    const sp = path.join(SRC_CLIPS, f);
    const dp = path.join(DST_CLIPS, f);
    if (!fs.existsSync(dp) || fs.statSync(dp).size !== fs.statSync(sp).size) {
      fs.copyFileSync(sp, dp);
      copied++;
    }
  }
}
console.log(`✔ Synced JSON + ${copied} new/updated clip(s) (skipped HTML rebuild & 5400-clip TTS scan)`);

console.log('3/4 Deploying changed blobs to GitHub Pages...');
execFileSync('node', [path.join(ROOT, 'src', 'deploy-github.mjs')], { stdio: 'inherit' });

console.log('4/4 Pushing workspace sources to GitHub (workspace branch)...');
execFileSync('node', [path.join(ROOT, 'src', 'sync-workspace.mjs'), '--push', 'fast sync listening mistake clips'], { stdio: 'inherit' });

console.log('✔ Fast listening deploy complete!');
