import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const HANDBOOK_ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')),
  '..'
);
const WORKSPACE_ROOT = path.resolve(HANDBOOK_ROOT, '..');
const STATE_FILE = path.join(HANDBOOK_ROOT, '.sync-state.json');

const OWNER = (process.env.GITHUB_OWNER || 'Lierb1n').trim();
const REPO = (process.env.GITHUB_REPO || 'ielts-erbin2026').trim();
const BRANCH = (process.env.GITHUB_WORKSPACE_BRANCH || 'workspace').trim();
const MAIN_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();
const MAX_FILE_BYTES = 25 * 1024 * 1024;

const TOKEN_CANDIDATES = [
  path.join(os.homedir(), '.ielts_gh_token'),
  path.join(WORKSPACE_ROOT, '.ielts_gh_token')
];

const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.git',
  '.wrangler',
  'dist',
  'site',
  'backups',
  'information',
  '.agents'
]);

const EXACT_SECRET_NAMES = new Set([
  '.ielts_gh_token',
  '.ielts_cf_token',
  '.ielts_netlify_token',
  '.sync-state.json'
]);

const SECRET_NAME_PATTERNS = [
  /^\.env/i,
  /token/i,
  /secret/i,
  /credential/i,
  /\.(key|pem|p12)$/i
];

const ICLOUD_ARTIFACT_PATTERNS = [
  / \d+\.[^.]+$/,
  /\(\d+\)\.[^.]+$/,
  /\.(icloud|bak|tmp|old|orig)$/i,
  /^~\$/
];

const TRACKED_ROOT_FILES = ['AGENTS.md', 'HANDOFF.md'];
const TRACKED_HANDBOOK_FILES = ['package.json', 'package-lock.json', 'deploy-web.ps1', 'sync-all.ps1'];
const TRACKED_DIRS = ['ielts7_handbook/src', 'ielts7_handbook/data', 'homework'];

function readFirstExisting(candidates) {
  for (const cand of candidates) {
    if (fs.existsSync(cand)) {
      const val = fs.readFileSync(cand, 'utf8').trim();
      if (val) return { file: cand, value: val };
    }
  }
  return null;
}

function resolveToken() {
  let token = (process.env.GITHUB_TOKEN || '').trim();
  if (token) return { token, source: 'env:GITHUB_TOKEN' };
  const found = readFirstExisting(TOKEN_CANDIDATES);
  if (found) return { token: found.value, source: found.file };
  return { token: '', source: '' };
}

function requireToken(tokenInfo) {
  if (tokenInfo.token) return tokenInfo.token;
  console.error([
    '',
    '⚠️ 未检测到 GitHub Token，无法执行推送或创建远端分支：',
    '  请先在以下任一路径保存 Fine-grained Token：',
    ...TOKEN_CANDIDATES.map((p) => `   - ${p}`),
    ''
  ].join('\n'));
  process.exit(2);
}

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function isBlockedRelativePath(relPosix) {
  const parts = relPosix.split('/').filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (i < parts.length - 1 && EXCLUDED_DIRS.has(part)) return true;
  }
  const base = parts[parts.length - 1] || '';
  if (!base) return true;
  if (EXACT_SECRET_NAMES.has(base)) return true;
  if (SECRET_NAME_PATTERNS.some((re) => re.test(base))) return true;
  if (ICLOUD_ARTIFACT_PATTERNS.some((re) => re.test(base))) return true;
  return false;
}

function computeGitBlobSha(buf) {
  const header = Buffer.from(`blob ${buf.length}\0`, 'utf8');
  return crypto.createHash('sha1').update(header).update(buf).digest('hex');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function gh(endpoint, token, options = {}) {
  const url = `https://api.github.com${endpoint}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'ielts7-workspace-sync',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.body ? { 'Content-Type': 'application/json' } : {})
  };
  const bodyStr = options.body ? JSON.stringify(options.body) : undefined;

  let res = null;
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      res = await fetch(url, {
        method: options.method || 'GET',
        headers,
        body: bodyStr
      });
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      const reason = err?.cause?.code || err?.message || 'network error';
      if (attempt < 3) {
        const waitMs = attempt * 1500;
        console.warn(`⚠️ [GitHub ${endpoint}] attempt ${attempt}/3 failed (${reason}); retrying in ${waitMs}ms...`);
        await sleep(waitMs);
      }
    }
  }
  if (lastErr) throw lastErr;

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { ok: res.ok, status: res.status, data: json };
}

function assertOk(res, step) {
  if (!res.ok) {
    const msg = res.data?.message || JSON.stringify(res.data);
    throw new Error(`[GitHub ${step}] HTTP ${res.status}: ${msg}`);
  }
  return res.data;
}

function collectTrackedFiles() {
  const seen = new Map();

  function addFile(absPath) {
    if (!fs.existsSync(absPath)) return;
    const stat = fs.statSync(absPath);
    if (!stat.isFile()) return;
    const relPosix = toPosix(path.relative(WORKSPACE_ROOT, absPath));
    if (isBlockedRelativePath(relPosix)) return;
    if (stat.size > MAX_FILE_BYTES) {
      console.warn(`⚠️ Skipping oversized file (>25 MB): ${relPosix} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
      return;
    }
    const buf = fs.readFileSync(absPath);
    seen.set(relPosix, {
      path: relPosix,
      absPath,
      buf,
      sha: computeGitBlobSha(buf)
    });
  }

  function walkDir(absDir) {
    if (!fs.existsSync(absDir)) return;
    const entries = fs.readdirSync(absDir, { withFileTypes: true });
    for (const d of entries) {
      if (d.isDirectory()) {
        if (EXCLUDED_DIRS.has(d.name)) continue;
        walkDir(path.join(absDir, d.name));
      } else if (d.isFile()) {
        addFile(path.join(absDir, d.name));
      }
    }
  }

  for (const rel of TRACKED_ROOT_FILES) {
    addFile(path.join(WORKSPACE_ROOT, rel));
  }
  for (const name of TRACKED_HANDBOOK_FILES) {
    addFile(path.join(HANDBOOK_ROOT, name));
  }
  for (const dirRel of TRACKED_DIRS) {
    walkDir(path.join(WORKSPACE_ROOT, ...dirRel.split('/')));
  }

  return Array.from(seen.values()).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

function loadSyncState() {
  if (!fs.existsSync(STATE_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function saveSyncState(commitSha, fileRecords) {
  const files = {};
  for (const f of fileRecords) {
    files[f.path] = f.sha;
  }
  const payload = {
    owner: OWNER,
    repo: REPO,
    branch: BRANCH,
    lastCommitSha: commitSha,
    syncedAt: new Date().toISOString(),
    files
  };
  fs.writeFileSync(STATE_FILE, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

async function fetchRemoteBranchState(token) {
  const refRes = await gh(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`, token);
  if (refRes.status === 404 || refRes.status === 409) {
    return { exists: false, headSha: null, commitDate: null, commitMessage: null, blobs: new Map() };
  }
  const refData = assertOk(refRes, `get ref heads/${BRANCH}`);
  const headSha = refData.object.sha;

  const commitRes = await gh(`/repos/${OWNER}/${REPO}/git/commits/${headSha}`, token);
  const commitData = assertOk(commitRes, `get commit ${headSha.slice(0, 7)}`);
  const treeSha = commitData.tree?.sha;
  const blobs = new Map();
  if (treeSha) {
    const treeRes = await gh(`/repos/${OWNER}/${REPO}/git/trees/${treeSha}?recursive=1`, token);
    const treeData = assertOk(treeRes, `get tree ${treeSha.slice(0, 7)}`);
    if (treeData.truncated) {
      console.warn('⚠️ Remote tree response was truncated by GitHub API.');
    }
    for (const item of treeData.tree || []) {
      if (item.type === 'blob' && item.path && item.sha) {
        blobs.set(item.path, item.sha);
      }
    }
  }
  return {
    exists: true,
    headSha,
    commitDate: commitData.committer?.date || commitData.author?.date || null,
    commitMessage: (commitData.message || '').split('\n')[0],
    blobs
  };
}

async function checkMainSwMatch(token) {
  const localSwPath = path.join(HANDBOOK_ROOT, 'site', 'sw.js');
  if (!fs.existsSync(localSwPath)) return null;
  const localRaw = fs.readFileSync(localSwPath, 'utf8');
  const localMatch = localRaw.match(/CACHE_NAME\s*=\s*'([^']+)'/);
  const localVer = localMatch ? localMatch[1] : 'unknown';

  const remoteRes = await gh(`/repos/${OWNER}/${REPO}/contents/sw.js?ref=${encodeURIComponent(MAIN_BRANCH)}`, token);
  if (!remoteRes.ok || !remoteRes.data?.content) {
    return { localVer, remoteVer: 'unavailable', match: null };
  }
  const remoteRaw = Buffer.from(remoteRes.data.content, 'base64').toString('utf8');
  const remoteMatch = remoteRaw.match(/CACHE_NAME\s*=\s*'([^']+)'/);
  const remoteVer = remoteMatch ? remoteMatch[1] : 'unknown';
  return { localVer, remoteVer, match: localVer === remoteVer };
}

function diffWorkspace(localFiles, remoteBlobs) {
  const localMap = new Map(localFiles.map((f) => [f.path, f]));
  const localOnly = [];
  const modified = [];
  const unchanged = [];
  const remoteOnly = [];

  for (const f of localFiles) {
    const remoteSha = remoteBlobs.get(f.path);
    if (!remoteSha) {
      localOnly.push(f.path);
    } else if (remoteSha !== f.sha) {
      modified.push(f.path);
    } else {
      unchanged.push(f.path);
    }
  }
  for (const remotePath of remoteBlobs.keys()) {
    if (!localMap.has(remotePath)) {
      remoteOnly.push(remotePath);
    }
  }
  return { localOnly, modified, unchanged, remoteOnly };
}

async function runStatus(tokenInfo) {
  const localFiles = collectTrackedFiles();
  const remote = await fetchRemoteBranchState(tokenInfo.token);

  console.log(`Repo: ${OWNER}/${REPO}@${BRANCH} | Tracked local files: ${localFiles.length}`);
  if (!remote.exists) {
    console.log(`Remote branch "${BRANCH}" not initialized yet. Run with --push to bootstrap.`);
  } else {
    const localTime = remote.commitDate ? new Date(remote.commitDate).toLocaleString() : 'unknown';
    console.log(`Remote HEAD: ${remote.headSha.slice(0, 7)} (${localTime}) — ${remote.commitMessage}`);
    const diff = diffWorkspace(localFiles, remote.blobs);
    console.log(
      `Diff: ${diff.unchanged.length} unchanged, ${diff.modified.length} modified, ${diff.localOnly.length} local-only, ${diff.remoteOnly.length} remote-only`
    );
    const preview = (label, items) => {
      if (!items.length) return;
      const head = items.slice(0, 10).join(', ');
      const tail = items.length > 10 ? ` ... (+${items.length - 10} more)` : '';
      console.log(`  ${label}: ${head}${tail}`);
    };
    preview('Modified', diff.modified);
    preview('Local-only', diff.localOnly);
    preview('Remote-only', diff.remoteOnly);
  }

  const swInfo = await checkMainSwMatch(tokenInfo.token);
  if (swInfo) {
    const tag = swInfo.match === true ? '✔ match' : swInfo.match === false ? '⚠️ MISMATCH' : '? unknown';
    console.log(`Web PWA (${MAIN_BRANCH}/sw.js): local=${swInfo.localVer} | remote=${swInfo.remoteVer} (${tag})`);
  }
}

async function runPull(tokenInfo, force) {
  const remote = await fetchRemoteBranchState(tokenInfo.token);
  if (!remote.exists) {
    console.log(`Remote branch ${BRANCH} not initialized yet; run --push first.`);
    return;
  }

  const localFiles = collectTrackedFiles();
  const localMap = new Map(localFiles.map((f) => [f.path, f]));
  const lastState = loadSyncState();
  const lastFiles = lastState?.files || {};

  const conflicts = [];
  const toDownload = [];
  for (const [remotePath, remoteSha] of remote.blobs.entries()) {
    if (isBlockedRelativePath(remotePath)) continue;
    const localRec = localMap.get(remotePath);
    if (!localRec) {
      toDownload.push({ path: remotePath, sha: remoteSha });
      continue;
    }
    if (localRec.sha === remoteSha) continue;

    const baseSha = lastFiles[remotePath];
    if (!force && baseSha && localRec.sha !== baseSha) {
      conflicts.push(remotePath);
    } else {
      toDownload.push({ path: remotePath, sha: remoteSha });
    }
  }

  if (conflicts.length > 0) {
    console.error(`❌ Pull aborted due to ${conflicts.length} local conflict(s) (both local and remote changed):`);
    for (const c of conflicts) console.error(`   - ${c}`);
    console.error('   Review local changes or re-run with --pull --force to overwrite local copies.');
    process.exit(1);
  }

  let deletedCount = 0;
  const preservedLocalDeletes = [];
  for (const [prevPath, prevSha] of Object.entries(lastFiles)) {
    if (remote.blobs.has(prevPath) || isBlockedRelativePath(prevPath)) continue;
    const localRec = localMap.get(prevPath);
    if (!localRec) continue;
    if (localRec.sha === prevSha || force) {
      fs.unlinkSync(localRec.absPath);
      deletedCount++;
    } else {
      preservedLocalDeletes.push(prevPath);
    }
  }

  if (preservedLocalDeletes.length > 0) {
    console.warn(`⚠️ Preserved ${preservedLocalDeletes.length} locally modified file(s) deleted on remote:`);
    for (const p of preservedLocalDeletes) console.warn(`   - ${p}`);
  }

  if (toDownload.length > 0) {
    let cursor = 0;
    const workers = Math.min(4, toDownload.length);
    await Promise.all(
      Array.from({ length: workers }, async () => {
        while (cursor < toDownload.length) {
          const item = toDownload[cursor++];
          const blobRes = await gh(`/repos/${OWNER}/${REPO}/git/blobs/${item.sha}`, tokenInfo.token);
          const blobData = assertOk(blobRes, `get blob ${item.path}`);
          const buf = Buffer.from(blobData.content || '', 'base64');
          const destPath = path.join(WORKSPACE_ROOT, ...item.path.split('/'));
          fs.mkdirSync(path.dirname(destPath), { recursive: true });
          fs.writeFileSync(destPath, buf);
        }
      })
    );
  }

  const updatedLocalFiles = collectTrackedFiles();
  saveSyncState(remote.headSha, updatedLocalFiles);

  if (toDownload.length === 0 && deletedCount === 0) {
    console.log(`✔ Workspace already up to date (${OWNER}/${REPO}@${BRANCH} ${remote.headSha.slice(0, 7)})`);
  } else {
    console.log(
      `✔ Pulled ${toDownload.length} updated/new, ${deletedCount} deleted from ${OWNER}/${REPO}@${BRANCH} (${remote.headSha.slice(0, 7)})`
    );
  }
}

async function runPush(tokenInfo, message, force) {
  const token = requireToken(tokenInfo);
  if (tokenInfo.source) {
    console.log(`Using GitHub token from: ${tokenInfo.source}`);
  }

  const localFiles = collectTrackedFiles();
  const remote = await fetchRemoteBranchState(token);
  const lastState = loadSyncState();

  if (
    remote.exists &&
    !force &&
    lastState?.lastCommitSha &&
    lastState.lastCommitSha !== remote.headSha
  ) {
    console.error(
      `❌ Push aborted: remote ${BRANCH} (${remote.headSha.slice(0, 7)}) is ahead of local last sync (${lastState.lastCommitSha.slice(0, 7)}).`
    );
    console.error('   Run --pull first to merge/sync newer changes from your other computer (or pass --force).');
    process.exit(1);
  }

  const toUpload = localFiles.filter((f) => remote.blobs.get(f.path) !== f.sha);
  const unchangedCount = localFiles.length - toUpload.length;
  const remoteDeleteCount = Array.from(remote.blobs.keys()).filter(
    (p) => !localFiles.some((f) => f.path === p)
  ).length;

  if (remote.exists && toUpload.length === 0 && remoteDeleteCount === 0) {
    saveSyncState(remote.headSha, localFiles);
    console.log(`✔ Remote workspace is already up to date (${unchangedCount} files unchanged, ${remote.headSha.slice(0, 7)}).`);
    return;
  }

  const previewNames = toUpload.slice(0, 5).map((f) => f.path).join(', ');
  const moreSuffix = toUpload.length > 5 ? ` ... (+${toUpload.length - 5} more)` : '';
  console.log(
    `Syncing to ${OWNER}/${REPO}@${BRANCH}: ${unchangedCount} unchanged, ${toUpload.length} upload${toUpload.length ? ` (${previewNames}${moreSuffix})` : ''}, ${remoteDeleteCount} deleted...`
  );

  const uploadedShas = new Map();
  if (toUpload.length > 0) {
    let cursor = 0;
    const workers = Math.min(4, toUpload.length);
    await Promise.all(
      Array.from({ length: workers }, async () => {
        while (cursor < toUpload.length) {
          const f = toUpload[cursor++];
          const blobRes = await gh(`/repos/${OWNER}/${REPO}/git/blobs`, token, {
            method: 'POST',
            body: {
              content: f.buf.toString('base64'),
              encoding: 'base64'
            }
          });
          const blob = assertOk(blobRes, `create blob ${f.path}`);
          uploadedShas.set(f.path, blob.sha);
        }
      })
    );
  }

  const treeItems = localFiles.map((f) => ({
    path: f.path,
    mode: '100644',
    type: 'blob',
    sha: uploadedShas.get(f.path) || f.sha
  }));

  const treeRes = await gh(`/repos/${OWNER}/${REPO}/git/trees`, token, {
    method: 'POST',
    body: { tree: treeItems }
  });
  const tree = assertOk(treeRes, 'create tree');

  const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const commitMsg = (message || '').trim() || `sync: workspace (${timestamp} UTC)`;

  const commitRes = await gh(`/repos/${OWNER}/${REPO}/git/commits`, token, {
    method: 'POST',
    body: {
      message: commitMsg,
      tree: tree.sha,
      parents: remote.exists ? [remote.headSha] : []
    }
  });
  const commit = assertOk(commitRes, 'create commit');

  if (!remote.exists) {
    const createRef = await gh(`/repos/${OWNER}/${REPO}/git/refs`, token, {
      method: 'POST',
      body: {
        ref: `refs/heads/${BRANCH}`,
        sha: commit.sha
      }
    });
    assertOk(createRef, `create ref refs/heads/${BRANCH}`);
  } else {
    const updateRef = await gh(`/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`, token, {
      method: 'PATCH',
      body: { sha: commit.sha, force: Boolean(force) }
    });
    assertOk(updateRef, `update ref heads/${BRANCH}`);
  }

  saveSyncState(commit.sha, localFiles);
  console.log(`✔ Pushed commit ${commit.sha.slice(0, 7)} to ${OWNER}/${REPO}@${BRANCH} (${localFiles.length} files tracked)`);
}

function parseArgs(argv) {
  let mode = 'status';
  let force = false;
  const extra = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--status') mode = 'status';
    else if (a === '--pull') mode = 'pull';
    else if (a === '--push') mode = 'push';
    else if (a === '--force') force = true;
    else if (a === '-h' || a === '--help') mode = 'help';
    else extra.push(a);
  }
  return { mode, force, message: extra.join(' ') };
}

async function main() {
  const { mode, force, message } = parseArgs(process.argv.slice(2));
  if (mode === 'help') {
    console.log([
      'Usage:',
      '  node ielts7_handbook/src/sync-workspace.mjs --status',
      '  node ielts7_handbook/src/sync-workspace.mjs --pull [--force]',
      '  node ielts7_handbook/src/sync-workspace.mjs --push ["commit message"] [--force]'
    ].join('\n'));
    return;
  }

  const tokenInfo = resolveToken();
  if (mode === 'status') {
    await runStatus(tokenInfo);
  } else if (mode === 'pull') {
    await runPull(tokenInfo, force);
  } else if (mode === 'push') {
    await runPush(tokenInfo, message, force);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
