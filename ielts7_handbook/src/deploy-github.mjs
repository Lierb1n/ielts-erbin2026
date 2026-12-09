import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SITE_DIR = path.join(ROOT, 'site');

const OWNER = (process.env.GITHUB_OWNER || 'Lierb1n').trim();
const REPO = (process.env.GITHUB_REPO || 'ielts-erbin2026').trim();
const BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();

const TOKEN_CANDIDATES = [
  path.join(os.homedir(), '.ielts_gh_token'),
  path.resolve(ROOT, '..', '.ielts_gh_token')
];

function readFirstExisting(candidates) {
  for (const cand of candidates) {
    if (fs.existsSync(cand)) {
      const val = fs.readFileSync(cand, 'utf8').trim();
      if (val) return { file: cand, value: val };
    }
  }
  return null;
}

if (!fs.existsSync(SITE_DIR)) {
  console.error(`Missing static site folder at ${SITE_DIR}. Run build-site.mjs first.`);
  process.exit(1);
}

let token = (process.env.GITHUB_TOKEN || '').trim();
if (!token) {
  const found = readFirstExisting(TOKEN_CANDIDATES);
  if (found) {
    token = found.value;
    console.log(`Using GitHub token from: ${found.file}`);
  }
}

if (!token) {
  console.error([
    '',
    '⚠️ 未检测到 GitHub Fine-grained Token，请完成一次性授权（30 秒）：',
    '  1. 打开 https://github.com/settings/personal-access-tokens/new',
    `  2. Repository access 选择 "Only select repositories" → 勾选 ${OWNER}/${REPO}`,
    '  3. Repository permissions 将 Contents 与 Pages 设为 "Read and write" 并生成 Token',
    '  4. 将 Token 文本保存到以下任意路径（建议存到 iCloud 镜像目录实现双电脑自动同步）：',
    ...TOKEN_CANDIDATES.map(p => `     - ${p}`),
    ''
  ].join('\n'));
  process.exit(2);
}

function computeGitBlobSha(buf) {
  const header = Buffer.from(`blob ${buf.length}\0`, 'utf8');
  return crypto.createHash('sha1').update(header).update(buf).digest('hex');
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function gh(endpoint, options = {}) {
  const url = `https://api.github.com${endpoint}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'ielts7-handbook-deployer',
    ...(options.body ? { 'Content-Type': 'application/json' } : {})
  };
  const bodyStr = options.body ? JSON.stringify(options.body) : undefined;

  let res = null;
  let lastErr = null;
  let text = '';
  let json = null;
  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      res = await fetch(url, {
        method: options.method || 'GET',
        headers,
        body: bodyStr
      });
      text = await res.text();
      json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = { raw: text };
      }
      const isTransientStatus =
        res.status === 429 ||
        (res.status >= 500 && res.status <= 504) ||
        (res.status === 401 && bodyStr && bodyStr.length > 100000 && attempt <= 3);
      if (isTransientStatus && attempt < maxAttempts) {
        const waitMs = Math.min(attempt * 1500, 6000);
        console.warn(`⚠️ [GitHub ${endpoint}] HTTP ${res.status} on attempt ${attempt}/${maxAttempts}; retrying in ${waitMs}ms...`);
        await sleep(waitMs);
        continue;
      }
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      const reason = err?.cause?.code || err?.message || 'network error';
      if (attempt < maxAttempts) {
        const waitMs = Math.min(attempt * 1500, 6000);
        console.warn(`⚠️ [GitHub ${endpoint}] attempt ${attempt}/${maxAttempts} failed (${reason}); retrying in ${waitMs}ms...`);
        await sleep(waitMs);
      }
    }
  }
  if (lastErr) throw lastErr;

  return { ok: res.ok, status: res.status, data: json };
}

function assertOk(res, step) {
  if (!res.ok) {
    const msg = res.data?.message || JSON.stringify(res.data);
    throw new Error(`[GitHub ${step}] HTTP ${res.status}: ${msg}`);
  }
  return res.data;
}

async function ensureRepo() {
  const check = await gh(`/repos/${OWNER}/${REPO}`);
  if (check.ok) return check.data;
  if (check.status !== 404) {
    assertOk(check, `check repo ${OWNER}/${REPO}`);
  }
  console.log(`Repository ${OWNER}/${REPO} not found; creating public repository...`);
  const created = await gh('/user/repos', {
    method: 'POST',
    body: {
      name: REPO,
      description: 'IELTS 7.0 Sprint Web Console (Static PWA)',
      private: false,
      auto_init: true
    }
  });
  if (!created.ok) {
    console.error(`Failed to auto-create ${OWNER}/${REPO} (HTTP ${created.status}): ${created.data?.message || ''}`);
    console.error(`Please create public repository ${OWNER}/${REPO} manually at https://github.com/new (with README checked), then re-run.`);
    process.exit(1);
  }
  return created.data;
}

async function getHeadCommitSha() {
  let ref = await gh(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`);
  if (ref.status === 404 || ref.status === 409) {
    console.log(`Branch "${BRANCH}" not initialized yet; bootstrapping .nojekyll...`);
    const initRes = await gh(`/repos/${OWNER}/${REPO}/contents/.nojekyll`, {
      method: 'PUT',
      body: {
        message: 'chore: init GitHub Pages',
        content: '',
        branch: BRANCH
      }
    });
    assertOk(initRes, 'bootstrap branch');
    ref = await gh(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`);
  }
  const refData = assertOk(ref, `get ref heads/${BRANCH}`);
  return refData.object.sha;
}

function walkSiteFiles(dir, prefix = '') {
  const out = [];
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${d.name}` : d.name;
    const full = path.join(dir, d.name);
    if (d.isDirectory()) {
      out.push(...walkSiteFiles(full, rel));
    } else if (d.isFile()) {
      out.push({ name: rel, fullPath: full });
    }
  }
  return out.sort((a, b) => (a.name < b.name ? -1 : (a.name > b.name ? 1 : 0)));
}

async function deploy() {
  await ensureRepo();
  const parentSha = await getHeadCommitSha();

  const entries = walkSiteFiles(SITE_DIR);

  const existingBlobs = new Map();
  const headCommitRes = await gh(`/repos/${OWNER}/${REPO}/git/commits/${parentSha}`);
  if (headCommitRes.ok && headCommitRes.data?.tree?.sha) {
    const headTreeRes = await gh(`/repos/${OWNER}/${REPO}/git/trees/${headCommitRes.data.tree.sha}?recursive=1`);
    if (headTreeRes.ok && Array.isArray(headTreeRes.data?.tree)) {
      for (const item of headTreeRes.data.tree) {
        if (item.type === 'blob' && item.path && item.sha) {
          existingBlobs.set(item.path, item.sha);
        }
      }
    }
  }

  const fileRecords = entries.map(({ name, fullPath }) => {
    const buf = fs.readFileSync(fullPath);
    const localSha = computeGitBlobSha(buf);
    return { name, buf, localSha, unchanged: existingBlobs.get(name) === localSha };
  });

  const toUpload = fileRecords.filter(f => !f.unchanged);
  const reusedCount = fileRecords.length - toUpload.length;

  if (toUpload.length === 0 && existingBlobs.size === entries.length) {
    const liveUrl = `https://${OWNER.toLowerCase()}.github.io/${REPO}/`;
    console.log(`✔ Remote site is already up to date (${reusedCount} files unchanged).`);
    console.log(`✔ GitHub Pages deploy READY: ${liveUrl}`);
    return;
  }

  const uploadPreview = toUpload.length <= 6
    ? toUpload.map(f => f.name).join(', ')
    : `${toUpload.slice(0, 4).map(f => f.name).join(', ')} ... (+${toUpload.length - 4} more)`;
  console.log(`Reusing ${reusedCount} unchanged blobs; uploading ${toUpload.length} modified files (${uploadPreview}) to ${OWNER}/${REPO}@${BRANCH}...`);

  const uploadedShas = new Map();
  let uploadedCount = 0;
  const smallFiles = toUpload.filter(f => f.buf.length <= 512 * 1024);
  const largeFiles = toUpload.filter(f => f.buf.length > 512 * 1024);

  const uploadOneBlob = async (f) => {
    const blobRes = await gh(`/repos/${OWNER}/${REPO}/git/blobs`, {
      method: 'POST',
      body: {
        content: f.buf.toString('base64'),
        encoding: 'base64'
      }
    });
    const blob = assertOk(blobRes, `create blob ${f.name}`);
    uploadedShas.set(f.name, blob.sha);
    uploadedCount++;
    if (f.buf.length > 512 * 1024 || uploadedCount === toUpload.length) {
      console.log(`  [${uploadedCount}/${toUpload.length}] Uploaded ${f.name} (${Math.round(f.buf.length / 1024)} KB)`);
    }
  };

  if (smallFiles.length) {
    let cursor = 0;
    const workerCount = Math.min(2, smallFiles.length);
    await Promise.all(Array.from({ length: workerCount }, async () => {
      while (cursor < smallFiles.length) {
        await uploadOneBlob(smallFiles[cursor++]);
      }
    }));
  }
  for (const lf of largeFiles) {
    await uploadOneBlob(lf);
  }

  const treeItems = fileRecords.map(f => ({
    path: f.name,
    mode: '100644',
    type: 'blob',
    sha: f.unchanged ? f.localSha : uploadedShas.get(f.name)
  }));

  const treeRes = await gh(`/repos/${OWNER}/${REPO}/git/trees`, {
    method: 'POST',
    body: { tree: treeItems }
  });
  const tree = assertOk(treeRes, 'create tree');

  const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const commitRes = await gh(`/repos/${OWNER}/${REPO}/git/commits`, {
    method: 'POST',
    body: {
      message: `deploy: IELTS 7.0 web console (${timestamp} UTC)`,
      tree: tree.sha,
      parents: [parentSha]
    }
  });
  const commit = assertOk(commitRes, 'create commit');

  const updateRef = await gh(`/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`, {
    method: 'PATCH',
    body: { sha: commit.sha, force: false }
  });
  assertOk(updateRef, `update ref heads/${BRANCH}`);
  console.log(`✔ Pushed commit ${commit.sha.slice(0, 7)} to ${OWNER}/${REPO}@${BRANCH}`);

  try {
    const pagesCheck = await gh(`/repos/${OWNER}/${REPO}/pages`);
    if (pagesCheck.status === 404) {
      console.log(`Enabling GitHub Pages on ${OWNER}/${REPO} (${BRANCH} /)...`);
      const pagesCreate = await gh(`/repos/${OWNER}/${REPO}/pages`, {
        method: 'POST',
        body: { source: { branch: BRANCH, path: '/' } }
      });
      if (!pagesCreate.ok && pagesCreate.status !== 409) {
        console.warn(`⚠️ Could not auto-enable GitHub Pages (HTTP ${pagesCreate.status}): ${pagesCreate.data?.message || ''}`);
        console.warn(`   Please enable Pages once at: https://github.com/${OWNER}/${REPO}/settings/pages (Source: Deploy from branch -> ${BRANCH} / root)`);
      } else {
        console.log('✔ GitHub Pages enabled.');
      }
    } else if (!pagesCheck.ok) {
      console.warn(`⚠️ Could not check GitHub Pages status (HTTP ${pagesCheck.status}). Verify at https://github.com/${OWNER}/${REPO}/settings/pages`);
    }
  } catch (err) {
    console.warn(`⚠️ Non-fatal GitHub Pages check warning: ${err.message}`);
  }

  const liveUrl = `https://${OWNER.toLowerCase()}.github.io/${REPO}/`;
  console.log(`✔ GitHub Pages deploy READY: ${liveUrl}`);
  console.log('  (GitHub Pages CDN typically finishes publishing within 30–60 seconds.)');
}

deploy().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
