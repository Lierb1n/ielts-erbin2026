import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE_ROOT = path.resolve(ROOT, '..');
const TRAINER_HTML = path.join(WORKSPACE_ROOT, '03_雅思综合实战训练台.html');
const CHECKIN_JSON = path.join(ROOT, 'data', 'checkin-materials.json');
const READING_TOPIC_JSON = path.join(ROOT, 'data', 'reading-topic-vocab.json');
const HOMEWORK_JSON = path.join(ROOT, 'data', 'homework-assignments.json');
const AUDIO_DIR = path.join(ROOT, 'site', 'audio');
const STAGE_CACHE_DIR = path.join(os.homedir(), '.ielts-audio-cache');
const MANIFEST_PATH = path.join(AUDIO_DIR, 'audio-manifest.json');
const CHECKIN_MANIFEST_PATH = path.join(AUDIO_DIR, 'checkin-audio-manifest.json');
const SYNTH_SCRIPT = path.join(ROOT, 'src', 'edge-synth.py');

const VOICES = {
  uk: 'en-GB-SoniaNeural',
  us: 'en-US-JennyNeural'
};
const DRILL_VOICES = ['en-GB-LibbyNeural', 'en-GB-RyanNeural'];
const SENT_VOICES = ['en-GB-LibbyNeural', 'en-GB-RyanNeural'];
const CHECKIN_VOICES = ['en-GB-LibbyNeural', 'en-GB-RyanNeural'];
const DRILLS_VOICE_TAG = 'libby-ryan-v2';
const SENT_VOICE_TAG = 'libby-ryan-sent-v2';
const CHECKIN_VOICE_TAG = 'checkin-libby-ryan-v1';
const NUM_BUCKETS = 8;
const CHECKIN_BUCKETS = 16;

function cleanSpeechText(raw) {
  return String(raw || '')
    .replace(/\*\*/g, '')
    .replace(/^\s*Q\d+\s*[:：.)\-]?\s*/i, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeAudioKey(raw) {
  return cleanSpeechText(raw).toLowerCase();
}

function bucketIndex(normKey, numBuckets = NUM_BUCKETS) {
  const digest = crypto.createHash('sha256').update(normKey, 'utf8').digest();
  return digest[0] % numBuckets;
}

function stageCachePathFor(voice, normKey) {
  const h = crypto.createHash('sha1').update(`${voice}|${normKey}`, 'utf8').digest('hex');
  return path.join(STAGE_CACHE_DIR, `${h}.mp3`);
}

function extractEmbeddedJsonArray(html, constName) {
  const marker = `const ${constName} = `;
  const start = html.indexOf(marker);
  if (start === -1) throw new Error(`Missing ${constName} in ${TRAINER_HTML}`);
  const arrStart = start + marker.length;
  const tail = html.slice(arrStart);
  const m = tail.match(/;\r?\n/);
  if (!m) throw new Error(`Missing terminating semicolon for ${constName}`);
  return JSON.parse(tail.slice(0, m.index));
}

function loadExistingAudioSlices() {
  const existing = new Map();
  if (!fs.existsSync(MANIFEST_PATH)) return existing;

  let prevManifest;
  try {
    prevManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch {
    return existing;
  }

  const packsList = prevManifest.packs || [];
  const packBuffers = new Map();
  for (let i = 0; i < packsList.length; i++) {
    const pName = packsList[i];
    const pPath = path.join(AUDIO_DIR, pName);
    if (fs.existsSync(pPath)) {
      packBuffers.set(i, fs.readFileSync(pPath));
    }
  }

  const drillsFresh = prevManifest.drillsVoiceTag === DRILLS_VOICE_TAG;
  const sentFresh = prevManifest.sentVoiceTag === SENT_VOICE_TAG;

  for (const accent of ['uk', 'us']) {
    const mapObj = prevManifest[accent] || {};
    for (const [normKey, ref] of Object.entries(mapObj)) {
      if (!Array.isArray(ref) || ref.length < 3) continue;
      const [packIdx, offset, len] = ref;
      const packName = packsList[packIdx] || '';
      const packBuf = packBuffers.get(packIdx);
      if (!packBuf || len <= 0 || offset + len > packBuf.length) continue;

      if (packName === 'drills.bin') {
        if (drillsFresh) existing.set(`drill|${normKey}`, packBuf.subarray(offset, offset + len));
      } else if (packName.startsWith('sent-')) {
        if (sentFresh) existing.set(`sent|${normKey}`, packBuf.subarray(offset, offset + len));
      } else {
        existing.set(`${accent}|${normKey}`, packBuf.subarray(offset, offset + len));
      }
    }
  }
  return existing;
}

function loadExistingCheckinSlices() {
  const existing = new Map();
  if (!fs.existsSync(CHECKIN_MANIFEST_PATH)) return existing;

  let prevManifest;
  try {
    prevManifest = JSON.parse(fs.readFileSync(CHECKIN_MANIFEST_PATH, 'utf8'));
  } catch {
    return existing;
  }

  if (prevManifest.voiceTag !== CHECKIN_VOICE_TAG) return existing;

  const packsList = prevManifest.packs || [];
  const packBuffers = new Map();
  for (let i = 0; i < packsList.length; i++) {
    const pPath = path.join(AUDIO_DIR, packsList[i]);
    if (fs.existsSync(pPath)) {
      packBuffers.set(i, fs.readFileSync(pPath));
    }
  }

  const ukMap = prevManifest.uk || {};
  for (const [normKey, ref] of Object.entries(ukMap)) {
    if (!Array.isArray(ref) || ref.length < 3) continue;
    const [packIdx, offset, len] = ref;
    const packBuf = packBuffers.get(packIdx);
    if (!packBuf || len <= 0 || offset + len > packBuf.length) continue;
    existing.set(normKey, packBuf.subarray(offset, offset + len));
  }
  return existing;
}

function runEdgeSynth(tasks) {
  if (!tasks.length) return;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ielts-audio-tasks-'));
  try {
    const tasksFile = path.join(tmpDir, 'tasks.json');
    fs.writeFileSync(tasksFile, JSON.stringify(tasks), 'utf8');
    const pyBin = process.platform === 'win32' ? 'python' : 'python3';
    const res = spawnSync(pyBin, [SYNTH_SCRIPT, tasksFile], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: 'inherit'
    });
    if (res.status !== 0) {
      throw new Error(`edge-synth.py exited with status ${res.status}`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (!fs.existsSync(TRAINER_HTML)) {
  console.error(`Missing built trainer HTML at ${TRAINER_HTML}. Run build-trainer-html.mjs first.`);
  process.exit(1);
}

const trainerHtml = fs.readFileSync(TRAINER_HTML, 'utf8');
const vocabData = extractEmbeddedJsonArray(trainerHtml, 'VOCAB_DATA');
const listeningDrills = extractEmbeddedJsonArray(trainerHtml, 'LISTENING_DRILLS');

// ============================================================================
// PART 1: Trainer & Vocab Audio Pack (audio-manifest.json + uk/us/drills/sent)
// ============================================================================
const desired = new Map();

for (const w of vocabData) {
  const text = cleanSpeechText(w.speechText || w.word);
  const normKey = normalizeAudioKey(text);
  if (!normKey) continue;
  for (const accent of ['uk', 'us']) {
    const id = `${accent}|${normKey}`;
    if (!desired.has(id)) {
      desired.set(id, { id, kind: 'word', accent, normKey, text, voice: VOICES[accent] });
    }
  }
}

if (fs.existsSync(READING_TOPIC_JSON)) {
  const topicWords = JSON.parse(fs.readFileSync(READING_TOPIC_JSON, 'utf8'));
  for (const w of topicWords) {
    const text = cleanSpeechText(w.word || '');
    const normKey = normalizeAudioKey(text);
    if (!normKey) continue;
    for (const accent of ['uk', 'us']) {
      const id = `${accent}|${normKey}`;
      if (!desired.has(id)) {
        desired.set(id, { id, kind: 'word', accent, normKey, text, voice: VOICES[accent] });
      }
    }
  }
}

for (let dIdx = 0; dIdx < listeningDrills.length; dIdx++) {
  const d = listeningDrills[dIdx];
  const voice = DRILL_VOICES[dIdx % DRILL_VOICES.length];
  for (const rawField of [d.fullEn, d.target]) {
    const text = cleanSpeechText(rawField);
    const normKey = normalizeAudioKey(text);
    if (!normKey) continue;
    const id = `drill|${normKey}`;
    if (!desired.has(id)) {
      desired.set(id, { id, kind: 'drill', accent: 'uk', normKey, text, voice });
    }
  }
}

for (let wIdx = 0; wIdx < vocabData.length; wIdx++) {
  const w = vocabData[wIdx];
  const text = cleanSpeechText(w.dictation_en || '');
  const normKey = normalizeAudioKey(text);
  if (!normKey) continue;
  const voice = SENT_VOICES[wIdx % SENT_VOICES.length];
  const id = `sent|${normKey}`;
  if (!desired.has(id)) {
    desired.set(id, { id, kind: 'sent', accent: 'both', normKey, text, voice });
  }
}

const existingSlices = loadExistingAudioSlices();
fs.mkdirSync(STAGE_CACHE_DIR, { recursive: true });
const missingTasks = [];

for (const item of desired.values()) {
  if (!existingSlices.has(item.id)) {
    const outPath = stageCachePathFor(item.voice, item.normKey);
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 256) {
      existingSlices.set(item.id, fs.readFileSync(outPath));
    } else {
      missingTasks.push({ key: item.id, text: item.text, voice: item.voice, outPath });
    }
  }
}

console.log(`Audio inventory (Trainer): ${desired.size} unique clips (${existingSlices.size} cached, ${missingTasks.length} new to synthesize)`);
if (missingTasks.length > 0) {
  runEdgeSynth(missingTasks);
  for (const task of missingTasks) {
    existingSlices.set(task.key, fs.readFileSync(task.outPath));
  }
}

fs.mkdirSync(AUDIO_DIR, { recursive: true });
const packBuckets = new Map();
for (let i = 0; i < NUM_BUCKETS; i++) {
  packBuckets.set(`uk-${i}.bin`, []);
  packBuckets.set(`us-${i}.bin`, []);
  packBuckets.set(`sent-${i}.bin`, []);
}
packBuckets.set('drills.bin', []);

for (const item of desired.values()) {
  const buf = existingSlices.get(item.id);
  if (!buf || buf.length === 0) {
    throw new Error(`Missing synthesized buffer for ${item.id}`);
  }
  const packName = item.kind === 'drill'
    ? 'drills.bin'
    : (item.kind === 'sent'
        ? `sent-${bucketIndex(item.normKey, NUM_BUCKETS)}.bin`
        : `${item.accent}-${bucketIndex(item.normKey, NUM_BUCKETS)}.bin`);
  packBuckets.get(packName).push({ ...item, buf });
}

const packNames = [...packBuckets.keys()].sort();
const manifest = {
  version: '',
  drillsVoiceTag: DRILLS_VOICE_TAG,
  sentVoiceTag: SENT_VOICE_TAG,
  packs: packNames,
  uk: {},
  us: {}
};

const versionHasher = crypto.createHash('sha256');
let totalBytes = 0;

for (let packIdx = 0; packIdx < packNames.length; packIdx++) {
  const packName = packNames[packIdx];
  const items = packBuckets.get(packName).sort((a, b) => (a.normKey < b.normKey ? -1 : (a.normKey > b.normKey ? 1 : 0)));
  const parts = [];
  let offset = 0;
  for (const it of items) {
    parts.push(it.buf);
    const ref = [packIdx, offset, it.buf.length];
    if (it.kind === 'sent' || it.kind === 'drill') {
      manifest.uk[it.normKey] = ref;
      manifest.us[it.normKey] = ref;
    } else {
      manifest[it.accent][it.normKey] = ref;
    }
    offset += it.buf.length;
  }
  const packBuffer = Buffer.concat(parts);
  totalBytes += packBuffer.length;
  versionHasher.update(packName);
  versionHasher.update(packBuffer);
  const outPath = path.join(AUDIO_DIR, packName);
  if (!fs.existsSync(outPath) || !fs.readFileSync(outPath).equals(packBuffer)) {
    fs.writeFileSync(outPath, packBuffer);
  }
}

manifest.version = versionHasher.digest('hex').slice(0, 12);
fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest), 'utf8');
console.log(`✔ Packed ${desired.size} Trainer clips into ${packNames.length} bundles (${(totalBytes / 1024 / 1024).toFixed(2)} MB total, version ${manifest.version})`);

// ============================================================================
// PART 2: Check-in Materials Audio Pack (checkin-audio-manifest.json + checkin-0..15.bin)
// ============================================================================
if (fs.existsSync(CHECKIN_JSON)) {
  const materials = JSON.parse(fs.readFileSync(CHECKIN_JSON, 'utf8'));
  const rawCheckinTexts = [];

  for (const x of (materials.speaking900 || [])) if (x.en) rawCheckinTexts.push(x.en);
  for (const x of (materials.readingCore538 || [])) if (x.word) rawCheckinTexts.push(x.word);
  for (const x of (materials.readingSynonyms || [])) if (x.words) rawCheckinTexts.push(x.words);
  for (const x of (materials.readingLong50 || [])) if (x.en) rawCheckinTexts.push(x.en);
  for (const x of (materials.writingTrans100 || [])) {
    if (x.correct) rawCheckinTexts.push(x.correct);
    if (x.expanded) rawCheckinTexts.push(x.expanded);
  }
  for (const x of (materials.simonTask2 || [])) if (x.essay) rawCheckinTexts.push(x.essay);
  for (const x of (materials.simonTask1 || [])) if (x.essay) rawCheckinTexts.push(x.essay);

  if (fs.existsSync(HOMEWORK_JSON)) {
    const hwData = JSON.parse(fs.readFileSync(HOMEWORK_JSON, 'utf8'));
    for (const hw of (hwData.assignments || [])) {
      for (const psg of (hw.passages || [])) {
        for (const para of (psg.paragraphs || [])) {
          for (const s of (para.sentences || [])) {
            if (s.en) rawCheckinTexts.push(s.en);
            for (const v of (s.vocab || [])) {
              if (v && v.word) rawCheckinTexts.push(v.word);
            }
          }
        }
      }
      for (const q of (hw.questions || [])) {
        if (q.en) rawCheckinTexts.push(q.en);
        if (q.sampleEn) rawCheckinTexts.push(q.sampleEn);
        for (const c of (q.usefulChunks || [])) {
          if (c && c.en) rawCheckinTexts.push(c.en);
        }
      }
      for (const m of (hw.matching || [])) if (m.fullEn) rawCheckinTexts.push(m.fullEn);
      for (const f of (hw.fillBlanks || [])) if (f.fullEn) rawCheckinTexts.push(f.fullEn);
      for (const t of (hw.translations || [])) {
        if (t.sampleEn) rawCheckinTexts.push(t.sampleEn);
        for (const c of (t.chunks || [])) {
          if (c && c.en) rawCheckinTexts.push(c.en);
        }
      }
    }
    for (const log of (hwData.speakingDailyLogs || [])) {
      for (const sec of (log.sections || [])) {
        for (const it of (sec.items || [])) {
          if (it.en) rawCheckinTexts.push(it.en);
          for (const v of (it.vocab || [])) {
            if (v && v.word) rawCheckinTexts.push(v.word);
          }
        }
      }
      if (log.personal) {
        if (log.personal.question) rawCheckinTexts.push(log.personal.question);
        if (log.personal.answer) rawCheckinTexts.push(log.personal.answer);
      }
    }
  }

  const desiredCheckin = new Map();
  let cIdx = 0;
  for (const raw of rawCheckinTexts) {
    const text = cleanSpeechText(raw);
    const normKey = normalizeAudioKey(text);
    if (!normKey) continue;
    // Skip if already served identically by main Trainer UK manifest (saves space & synthesis!)
    if (manifest.uk[normKey]) continue;
    if (!desiredCheckin.has(normKey)) {
      const voice = CHECKIN_VOICES[cIdx++ % CHECKIN_VOICES.length];
      desiredCheckin.set(normKey, { normKey, text, voice });
    }
  }

  const checkinSlices = loadExistingCheckinSlices();
  const missingCheckin = [];

  for (const item of desiredCheckin.values()) {
    if (!checkinSlices.has(item.normKey)) {
      const outPath = stageCachePathFor(item.voice, item.normKey);
      if (fs.existsSync(outPath) && fs.statSync(outPath).size > 256) {
        checkinSlices.set(item.normKey, fs.readFileSync(outPath));
      } else {
        missingCheckin.push({ key: item.normKey, text: item.text, voice: item.voice, outPath });
      }
    }
  }

  console.log(`Audio inventory (Check-in): ${desiredCheckin.size} unique clips (${checkinSlices.size} cached, ${missingCheckin.length} new to synthesize)`);
  if (missingCheckin.length > 0) {
    runEdgeSynth(missingCheckin);
    for (const task of missingCheckin) {
      checkinSlices.set(task.key, fs.readFileSync(task.outPath));
    }
  }

  const ckBuckets = new Map();
  for (let i = 0; i < CHECKIN_BUCKETS; i++) {
    ckBuckets.set(`checkin-${i}.bin`, []);
  }
  for (const item of desiredCheckin.values()) {
    const buf = checkinSlices.get(item.normKey);
    if (!buf || buf.length === 0) {
      throw new Error(`Missing synthesized check-in buffer for ${item.normKey}`);
    }
    ckBuckets.get(`checkin-${bucketIndex(item.normKey, CHECKIN_BUCKETS)}.bin`).push({ ...item, buf });
  }

  const ckPackNames = [...ckBuckets.keys()].sort((a, b) => {
    const na = Number(a.match(/\d+/)[0]);
    const nb = Number(b.match(/\d+/)[0]);
    return na - nb;
  });

  const ckManifest = {
    version: '',
    voiceTag: CHECKIN_VOICE_TAG,
    packs: ckPackNames,
    uk: {}
  };

  const ckHasher = crypto.createHash('sha256');
  let ckBytes = 0;

  for (let packIdx = 0; packIdx < ckPackNames.length; packIdx++) {
    const packName = ckPackNames[packIdx];
    const items = ckBuckets.get(packName).sort((a, b) => (a.normKey < b.normKey ? -1 : (a.normKey > b.normKey ? 1 : 0)));
    const parts = [];
    let offset = 0;
    for (const it of items) {
      parts.push(it.buf);
      ckManifest.uk[it.normKey] = [packIdx, offset, it.buf.length];
      offset += it.buf.length;
    }
    const packBuffer = Buffer.concat(parts);
    ckBytes += packBuffer.length;
    ckHasher.update(packName);
    ckHasher.update(packBuffer);
    const outPath = path.join(AUDIO_DIR, packName);
    if (!fs.existsSync(outPath) || !fs.readFileSync(outPath).equals(packBuffer)) {
      fs.writeFileSync(outPath, packBuffer);
    }
  }

  ckManifest.version = ckHasher.digest('hex').slice(0, 12);
  fs.writeFileSync(CHECKIN_MANIFEST_PATH, JSON.stringify(ckManifest), 'utf8');
  console.log(`✔ Packed ${desiredCheckin.size} Check-in clips into ${ckPackNames.length} bundles (${(ckBytes / 1024 / 1024).toFixed(2)} MB total, version ${ckManifest.version})`);
}
