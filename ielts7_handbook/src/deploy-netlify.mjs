import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const ZIP_PATH = path.join(ROOT, 'dist', 'ielts-site.zip');
const SITE_META_PATH = path.join(ROOT, '.netlify-site.json');
const TOKEN_CANDIDATES = [
  path.join(os.homedir(), '.ielts_netlify_token'),
  path.resolve(ROOT, '..', '.ielts_netlify_token'),
  path.resolve(ROOT, '..', '..', '..', 'ielts_plan', '.ielts_netlify_token')
];

let token = (process.env.NETLIFY_AUTH_TOKEN || '').trim();
if (!token) {
  for (const cand of TOKEN_CANDIDATES) {
    if (fs.existsSync(cand)) {
      token = fs.readFileSync(cand, 'utf8').trim();
      if (token) {
        console.log(`Using Netlify token from: ${cand}`);
        break;
      }
    }
  }
}
if (!token) {
  console.error(`Missing Netlify token! Set NETLIFY_AUTH_TOKEN or save token to one of:\n  - ${TOKEN_CANDIDATES.join('\n  - ')}`);
  process.exit(1);
}
if (!fs.existsSync(ZIP_PATH)) {
  console.error(`Missing zip bundle at ${ZIP_PATH}. Run build-site.mjs first.`);
  process.exit(1);
}

const authHeaders = {
  Authorization: `Bearer ${token}`
};

async function apiJson(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      ...authHeaders,
      ...(opts.headers || {})
    }
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { ok: res.ok, status: res.status, data, text };
}

let siteMeta = null;
if (fs.existsSync(SITE_META_PATH)) {
  siteMeta = JSON.parse(fs.readFileSync(SITE_META_PATH, 'utf8'));
  const check = await apiJson(`https://api.netlify.com/api/v1/sites/${siteMeta.siteId}`);
  if (!check.ok) {
    console.warn('Saved Netlify site not reachable, creating a new site...');
    siteMeta = null;
  }
}

if (!siteMeta) {
  const candidates = ['ielts-erbin2026', 'ielts-sprint-erbin2026', 'ielts7-erbin2026', null];
  for (const name of candidates) {
    const payload = name ? { name, sso_login: false } : { sso_login: false };
    const created = await apiJson('https://api.netlify.com/api/v1/sites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (created.ok && created.data?.id) {
      siteMeta = {
        siteId: created.data.id,
        name: created.data.name,
        url: created.data.ssl_url || created.data.url || `https://${created.data.name}.netlify.app`
      };
      break;
    }
  }
  if (!siteMeta) {
    throw new Error('Failed to create Netlify site.');
  }
  await apiJson(`https://api.netlify.com/api/v1/sites/${siteMeta.siteId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sso_login: false, password: null })
  });
  fs.writeFileSync(SITE_META_PATH, JSON.stringify(siteMeta, null, 2));
}

const zipData = fs.readFileSync(ZIP_PATH);
console.log(`Uploading ${zipData.length} bytes to Netlify site "${siteMeta.name}" (${siteMeta.siteId})...`);

const deployRes = await fetch(`https://api.netlify.com/api/v1/sites/${siteMeta.siteId}/deploys`, {
  method: 'POST',
  headers: {
    ...authHeaders,
    'Content-Type': 'application/zip'
  },
  body: zipData
});
const deployJson = await deployRes.json();
if (!deployRes.ok || !deployJson?.id) {
  throw new Error(`Deploy upload failed (${deployRes.status}): ${JSON.stringify(deployJson)}`);
}

const deployId = deployJson.id;
let state = deployJson.state;
console.log(`Deploy ID: ${deployId}, initial state: ${state}`);

for (let i = 0; i < 20 && state !== 'ready' && state !== 'error'; i++) {
  await new Promise(r => setTimeout(r, 2000));
  const poll = await apiJson(`https://api.netlify.com/api/v1/deploys/${deployId}`);
  state = poll.data?.state || state;
  console.log(`  poll ${i + 1}: state=${state}`);
  if (state === 'ready' && poll.data?.ssl_url) {
    siteMeta.url = poll.data.ssl_url;
    fs.writeFileSync(SITE_META_PATH, JSON.stringify(siteMeta, null, 2));
  }
}

if (state !== 'ready') {
  throw new Error(`Deploy did not become ready (state=${state})`);
}

console.log(`✔ Netlify deploy READY: ${siteMeta.url}`);
