import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SITE_DIR = path.join(ROOT, 'site');
const PROJECT_NAME = (process.env.CF_PAGES_PROJECT || 'ielts-erbin2026').trim();

const TOKEN_CANDIDATES = [
  path.join(os.homedir(), '.ielts_cf_token'),
  path.resolve(ROOT, '..', '.ielts_cf_token'),
  path.resolve(ROOT, '..', '..', '..', 'ielts_plan', '.ielts_cf_token')
];

const ACCOUNT_CANDIDATES = [
  path.join(os.homedir(), '.ielts_cf_account_id'),
  path.resolve(ROOT, '..', '.ielts_cf_account_id'),
  path.resolve(ROOT, '..', '..', '..', 'ielts_plan', '.ielts_cf_account_id')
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

function hasWranglerOauthConfig() {
  const candidates = [
    path.join(os.homedir(), '.wrangler', 'config', 'default.toml'),
    path.join(process.env.APPDATA || '', 'xdg.config', '.wrangler', 'config', 'default.toml'),
    path.join(os.homedir(), '.config', '.wrangler', 'config', 'default.toml')
  ];
  return candidates.some(p => p && fs.existsSync(p));
}

if (!fs.existsSync(SITE_DIR)) {
  console.error(`Missing static site folder at ${SITE_DIR}. Run build-site.mjs first.`);
  process.exit(1);
}

const childEnv = { ...process.env };
if (!(childEnv.CLOUDFLARE_API_TOKEN || '').trim()) {
  const found = readFirstExisting(TOKEN_CANDIDATES);
  if (found) {
    childEnv.CLOUDFLARE_API_TOKEN = found.value;
    console.log(`Using Cloudflare API token from: ${found.file}`);
  }
}
if (!(childEnv.CLOUDFLARE_ACCOUNT_ID || '').trim()) {
  const foundAcc = readFirstExisting(ACCOUNT_CANDIDATES);
  if (foundAcc) {
    childEnv.CLOUDFLARE_ACCOUNT_ID = foundAcc.value;
  }
}

const hasToken = Boolean((childEnv.CLOUDFLARE_API_TOKEN || '').trim());
const hasOauth = hasWranglerOauthConfig();

if (!hasToken && !hasOauth) {
  console.error([
    '',
    '⚠️ 未检测到 Cloudflare 登录凭证，请任选其一完成一次性授权：',
    '  方式 1（推荐）：在终端运行 npx.cmd wrangler login 并在浏览器点击授权',
    '  方式 2：将 Cloudflare Pages API Token 保存到以下任意路径：',
    ...TOKEN_CANDIDATES.map(p => `    - ${p}`),
    ''
  ].join('\n'));
  process.exit(2);
}

const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const baseArgs = ['--yes', 'wrangler@latest'];

function runWrangler(args) {
  return spawnSync(npxBin, [...baseArgs, ...args], {
    cwd: ROOT,
    env: childEnv,
    encoding: 'utf8',
    shell: process.platform === 'win32'
  });
}

const deployArgs = ['deploy'];
if ((process.env.CF_PAGES_PROJECT || '').trim()) {
  deployArgs.push('--name', PROJECT_NAME);
}

console.log(`Deploying ${SITE_DIR} via Cloudflare Wrangler (Workers Static Assets / latest Pages)...`);
const res = runWrangler(deployArgs);

if (res.stdout) process.stdout.write(res.stdout);
if (res.stderr) process.stderr.write(res.stderr);

if (res.status !== 0) {
  process.exit(res.status || 1);
}

const finalOut = `${res.stdout || ''}\n${res.stderr || ''}`;
const urlMatch = finalOut.match(/https:\/\/[a-z0-9.-]+\.(?:workers|pages)\.dev/i);
console.log(`✔ Cloudflare deploy READY: ${urlMatch ? urlMatch[0] : `https://${PROJECT_NAME}.ielts7-handbook.workers.dev`}`);
