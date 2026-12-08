import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE_ROOT = path.resolve(ROOT, '..');
const BACKUPS_DIR = path.join(ROOT, 'backups');
const PREV_DIR = path.join(BACKUPS_DIR, 'prev');
const META_PATH = path.join(PREV_DIR, 'meta.json');

const ROOT_HTML_FILES = [
  '01_雅思语法体系手册.html',
  '02_雅思动态词汇本.html',
  '03_雅思综合实战训练台.html'
];

function copyDirContents(srcDir, destDir, stats) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'backups' || entry.name === '.git') continue;
      copyDirContents(srcPath, destPath, stats);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      stats.fileCount++;
      stats.totalBytes += fs.statSync(srcPath).size;
    }
  }
}

function showInfo() {
  if (!fs.existsSync(META_PATH)) {
    console.log('ℹ️ 当前尚无上一版本备份（backups/prev/ 尚未创建）。');
    return;
  }
  const meta = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
  const mb = (Number(meta.totalBytes || 0) / 1024 / 1024).toFixed(2);
  console.log(`📦 上一版本备份（backups/prev/）：`);
  console.log(`   保存时间：${meta.savedAt}`);
  console.log(`   来源电脑：${meta.hostname}`);
  console.log(`   备份说明：${meta.reason || '（无）'}`);
  console.log(`   文件统计：${meta.fileCount} 个文件（${mb} MB）`);
}

function saveSnapshot(reason = '') {
  // Strictly keep ONLY 1 previous snapshot: wipe any existing folders under backups/ first
  if (fs.existsSync(BACKUPS_DIR)) {
    for (const entry of fs.readdirSync(BACKUPS_DIR, { withFileTypes: true })) {
      const target = path.join(BACKUPS_DIR, entry.name);
      fs.rmSync(target, { recursive: true, force: true });
    }
  }

  fs.mkdirSync(PREV_DIR, { recursive: true });
  const stats = { fileCount: 0, totalBytes: 0 };

  copyDirContents(path.join(ROOT, 'src'), path.join(PREV_DIR, 'src'), stats);
  copyDirContents(path.join(ROOT, 'data'), path.join(PREV_DIR, 'data'), stats);

  const htmlBackupDir = path.join(PREV_DIR, 'html');
  fs.mkdirSync(htmlBackupDir, { recursive: true });
  for (const name of ROOT_HTML_FILES) {
    const srcHtml = path.join(WORKSPACE_ROOT, name);
    if (fs.existsSync(srcHtml)) {
      fs.copyFileSync(srcHtml, path.join(htmlBackupDir, name));
      stats.fileCount++;
      stats.totalBytes += fs.statSync(srcHtml).size;
    }
  }

  const meta = {
    savedAt: new Date().toISOString(),
    hostname: os.hostname(),
    reason: String(reason || '').trim() || '修改前自动滚动备份',
    fileCount: stats.fileCount,
    totalBytes: stats.totalBytes
  };
  fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2), 'utf8');

  const mb = (stats.totalBytes / 1024 / 1024).toFixed(2);
  console.log(`✔ Saved previous snapshot to ${PREV_DIR}`);
  console.log(`  Files: ${stats.fileCount} (${mb} MB) | Reason: ${meta.reason}`);
}

function restoreSnapshot() {
  if (!fs.existsSync(META_PATH)) {
    console.error('❌ 未找到可恢复的上一版本备份（ielts7_handbook/backups/prev/meta.json 不存在）。');
    process.exit(1);
  }
  const meta = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
  const stats = { fileCount: 0, totalBytes: 0 };

  copyDirContents(path.join(PREV_DIR, 'src'), path.join(ROOT, 'src'), stats);
  copyDirContents(path.join(PREV_DIR, 'data'), path.join(ROOT, 'data'), stats);

  const htmlBackupDir = path.join(PREV_DIR, 'html');
  if (fs.existsSync(htmlBackupDir)) {
    for (const name of ROOT_HTML_FILES) {
      const srcHtml = path.join(htmlBackupDir, name);
      if (fs.existsSync(srcHtml)) {
        fs.copyFileSync(srcHtml, path.join(WORKSPACE_ROOT, name));
        stats.fileCount++;
        stats.totalBytes += fs.statSync(srcHtml).size;
      }
    }
  }

  console.log(`✔ Restored previous snapshot (${meta.savedAt} | ${meta.reason})`);
  console.log(`  Restored files: ${stats.fileCount}`);
  console.log(`  提示：如需同步线上网页，请继续运行 powershell -ExecutionPolicy Bypass -File ielts7_handbook\\deploy-web.ps1`);
}

const args = process.argv.slice(2);
if (args.includes('--info')) {
  showInfo();
} else if (args.includes('--restore')) {
  restoreSnapshot();
} else {
  saveSnapshot(args.join(' '));
}
