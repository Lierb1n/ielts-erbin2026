import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE_ROOT = path.resolve(ROOT, '..');
const SITE_DIR = path.join(ROOT, 'site');
const ZIP_OUT = path.join(ROOT, 'dist', 'ielts-site.zip');

// =========================================================================
// 1. Pure Node CRC32 + Multi-Size Apple-Style "IELTS" PNG Icon Generator
// =========================================================================
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.max(x0 + r, Math.min(x1 - r, x));
  const cy = Math.max(y0 + r, Math.min(y1 - r, y));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function generateAppIconPng(size, { maskable = false } = {}) {
  const W = size;
  const H = size;
  const raw = Buffer.alloc(H * (1 + W * 4));
  const scale = maskable ? 0.76 : 1.0;

  // 2x2 subpixel supersampling for crisp anti-aliased edges at every size
  const subOffsets = [0.25, 0.75];

  function samplePixel(sx, sy) {
    // Rich Apple System Blue gradient (#0a84ff -> #0071e3 -> #004ec2)
    const gradT = 0.75 * sy + 0.25 * sx;
    let r = 10 - gradT * 10;
    let g = 132 - gradT * 54;
    let b = 255 - gradT * 61;

    // Soft top-left specular glass arc highlight
    const glowDx = sx - 0.24;
    const glowDy = sy - 0.14;
    const glowDist = Math.sqrt(glowDx * glowDx + glowDy * glowDy);
    const glow = Math.max(0, 1 - glowDist / 0.78);
    const glowAlpha = glow * glow * 0.24;
    r = r * (1 - glowAlpha) + 255 * glowAlpha;
    g = g * (1 - glowAlpha) + 255 * glowAlpha;
    b = b * (1 - glowAlpha) + 255 * glowAlpha;

    // Subtle upper liquid-glass dome sheen
    if (sy < 0.44) {
      const dome = Math.max(0, 1 - sy / 0.44) * 0.08;
      r = r * (1 - dome) + 255 * dome;
      g = g * (1 - dome) + 255 * dome;
      b = b * (1 - dome) + 255 * dome;
    }

    // Map into artwork coordinates (safe zone centered when maskable)
    const u = (sx - 0.5) / scale + 0.5;
    const v = (sy - 0.5) / scale + 0.5;

    // Crisp inner translucent glass frame
    const inOuterFrame = inRoundedRect(u, v, 0.09, 0.09, 0.91, 0.91, 0.18);
    const inInnerFrame = inRoundedRect(u, v, 0.108, 0.108, 0.892, 0.892, 0.162);
    if (inOuterFrame && !inInnerFrame) {
      const frameAlpha = 0.42 + (1 - v) * 0.22;
      r = r * (1 - frameAlpha) + 255 * frameAlpha;
      g = g * (1 - frameAlpha) + 255 * frameAlpha;
      b = b * (1 - frameAlpha) + 255 * frameAlpha;
    }

    // Bold geometric "IELTS" in crisp white
    const inI = inRoundedRect(u, v, 0.155, 0.365, 0.193, 0.615, 0.012);
    const inE =
      inRoundedRect(u, v, 0.230, 0.365, 0.266, 0.615, 0.012) ||
      inRoundedRect(u, v, 0.230, 0.365, 0.355, 0.401, 0.012) ||
      inRoundedRect(u, v, 0.230, 0.472, 0.338, 0.508, 0.012) ||
      inRoundedRect(u, v, 0.230, 0.579, 0.355, 0.615, 0.012);
    const inL =
      inRoundedRect(u, v, 0.390, 0.365, 0.426, 0.615, 0.012) ||
      inRoundedRect(u, v, 0.390, 0.579, 0.505, 0.615, 0.012);
    const inT =
      inRoundedRect(u, v, 0.530, 0.365, 0.666, 0.401, 0.012) ||
      inRoundedRect(u, v, 0.580, 0.365, 0.616, 0.615, 0.012);
    const inS =
      inRoundedRect(u, v, 0.700, 0.365, 0.844, 0.401, 0.016) ||
      inRoundedRect(u, v, 0.698, 0.365, 0.734, 0.506, 0.016) ||
      inRoundedRect(u, v, 0.698, 0.470, 0.846, 0.506, 0.016) ||
      inRoundedRect(u, v, 0.810, 0.470, 0.846, 0.615, 0.016) ||
      inRoundedRect(u, v, 0.700, 0.579, 0.846, 0.615, 0.016);

    if (inI || inE || inL || inT || inS) {
      return [255, 255, 255];
    }

    // Warm Apple Gold accent pill below "IELTS" (#ffd60a)
    if (inRoundedRect(u, v, 0.30, 0.695, 0.70, 0.732, 0.018)) {
      return [255, 214, 10];
    }

    return [r, g, b];
  }

  for (let y = 0; y < H; y++) {
    const rowStart = y * (1 + W * 4);
    raw[rowStart] = 0; // PNG filter none
    for (let x = 0; x < W; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (const oy of subOffsets) {
        const sy = (y + oy) / H;
        for (const ox of subOffsets) {
          const sx = (x + ox) / W;
          const [pr, pg, pb] = samplePixel(sx, sy);
          sr += pr;
          sg += pg;
          sb += pb;
        }
      }
      const idx = rowStart + 1 + x * 4;
      raw[idx] = Math.min(255, Math.max(0, Math.round(sr * 0.25)));
      raw[idx + 1] = Math.min(255, Math.max(0, Math.round(sg * 0.25)));
      raw[idx + 2] = Math.min(255, Math.max(0, Math.round(sb * 0.25)));
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

// =========================================================================
// 2. Pure Node Root-Level ZIP Builder (Zero Subfolder Nesting)
// =========================================================================
function buildZipBuffer(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, data } of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const compressed = zlib.deflateRawSync(data, { level: 9 });

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const localRecord = Buffer.concat([localHeader, nameBuf, compressed]);
    localParts.push(localRecord);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(Buffer.concat([centralHeader, nameBuf]));
    offset += localRecord.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

// =========================================================================
// 3. Apple Design System + Liquid Glass Left Directory Sidebar & Mobile Dock
// =========================================================================
const PWA_HEAD_TAGS = `
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="IELTS" />
  <meta name="theme-color" content="#f5f5f7" />
  <link rel="icon" type="image/png" sizes="32x32" href="favicon.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png" />
  <link rel="manifest" href="manifest.json" />
`;

const APPLE_LIQUID_GLASS_STYLE = `
  <style id="appleLiquidGlassTheme">
    :root {
      --bg: #f5f5f7;
      --paper: #ffffff;
      --surface: #f5f5f7;
      --ink: #1d1d1f;
      --ink-2: #424245;
      --muted: #6e6e73;
      --border: rgba(0, 0, 0, 0.08);
      --cobalt: #0071e3;
      --cobalt-soft: #eef6ff;
      --cobalt-bd: #c6e0ff;
      --indigo: #0071e3;
      --indigo-soft: #eef6ff;
      --indigo-bd: #c6e0ff;
      --crimson: #d70015;
      --crimson-soft: #fff2f3;
      --crimson-bd: #ffd1d6;
      --red: #d70015;
      --red-soft: #fff2f3;
      --red-bd: #ffd1d6;
      --burgundy: #d70015;
      --burgundy-soft: #fff2f3;
      --burgundy-bd: #ffd1d6;
      --emerald: #1d8348;
      --emerald-soft: #effbf3;
      --emerald-bd: #c5efd2;
      --green: #1d8348;
      --green-soft: #effbf3;
      --green-bd: #c5efd2;
      --forest: #1d8348;
      --forest-soft: #effbf3;
      --forest-bd: #c5efd2;
      --amber: #b25000;
      --amber-soft: #fff7eb;
      --amber-bd: #ffdfb0;
      --violet: #7c3aed;
      --violet-soft: #f6f1ff;
      --violet-bd: #e3d4ff;
      --plum: #7c3aed;
      --plum-soft: #f6f1ff;
      --plum-bd: #e3d4ff;
      --radius: 18px;
      --shadow: 0 4px 20px rgba(0, 0, 0, 0.045), 0 1px 3px rgba(0, 0, 0, 0.03);
      --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", sans-serif;
    }

    body {
      background-color: #f5f5f7 !important;
      background-image:
        radial-gradient(ellipse 85% 45% at 12% 0%, rgba(0, 113, 227, 0.06), transparent 65%),
        radial-gradient(ellipse 70% 45% at 88% 4%, rgba(124, 58, 237, 0.045), transparent 65%) !important;
      background-attachment: fixed !important;
      color: var(--ink) !important;
      font-family: var(--font-sans) !important;
    }

    h1, h2, .card-title {
      letter-spacing: -0.02em;
    }

    .topbar, .hero, .card, .word-card, .grammar-card, .output-card, .mistake-card, .panel-card {
      border-color: rgba(0, 0, 0, 0.08);
      border-radius: 18px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.025);
    }

    .topbar, .hero {
      border-top-width: 3px;
    }

    /* Multi-Layer Liquid Glass Floating Directory Sidebar (Desktop) & Bottom Dock (Mobile) */
    #appleAppDock {
      position: fixed;
      z-index: 70;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.76) 0%, rgba(255, 255, 255, 0.56) 100%);
      -webkit-backdrop-filter: blur(26px) saturate(210%) brightness(1.06);
      backdrop-filter: blur(26px) saturate(210%) brightness(1.06);
      border: 1px solid rgba(255, 255, 255, 0.82);
      box-shadow:
        inset 0 1.5px 0 rgba(255, 255, 255, 0.96),
        inset 0 -1px 0 rgba(255, 255, 255, 0.36),
        0 12px 34px rgba(15, 23, 42, 0.10),
        0 2px 8px rgba(0, 113, 227, 0.05);
      user-select: none;
      -webkit-user-select: none;
    }

    #appleAppDock .alg-tab {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      color: #424245;
      font-weight: 600;
      border-radius: 13px;
      transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
      -webkit-tap-highlight-color: transparent;
      touch-action: manipulation;
    }

    #appleAppDock .alg-tab:hover {
      color: #1d1d1f;
      background: rgba(255, 255, 255, 0.52);
    }

    #appleAppDock .alg-tab:active {
      transform: scale(0.95);
    }

    #appleAppDock .alg-tab.active {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(238, 246, 255, 0.90) 100%);
      color: #0071e3;
      font-weight: 700;
      box-shadow:
        inset 0 1px 0 #ffffff,
        0 3px 12px rgba(0, 113, 227, 0.15),
        0 1px 2px rgba(0, 0, 0, 0.06);
    }

    #appleAppDock .alg-tab svg {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      stroke: currentColor;
      fill: none;
      stroke-width: 1.85;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    #appleAppDock .alg-brand {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 28px;
      padding: 0 9px;
      border-radius: 9px;
      background: linear-gradient(145deg, #0a84ff 0%, #0071e3 65%, #004ec2 100%);
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.04em;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 2px 6px rgba(0, 113, 227, 0.28);
      flex-shrink: 0;
    }

    #appleAppDock .alg-install-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      width: 100%;
      height: 36px;
      padding: 0 12px;
      border: 1px solid rgba(255, 255, 255, 0.52);
      border-radius: 12px;
      background: linear-gradient(180deg, rgba(10, 132, 255, 0.94) 0%, rgba(0, 113, 227, 0.96) 100%);
      color: #ffffff;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 4px 12px rgba(0, 113, 227, 0.26);
      transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.16s ease;
    }

    #appleAppDock .alg-install-btn:hover {
      filter: brightness(1.06);
    }

    #appleAppDock .alg-install-btn:active {
      transform: scale(0.95);
    }

    #appleAppDock .alg-toggle-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      width: 100%;
      height: 30px;
      padding: 0 8px;
      border: 1px solid rgba(0, 0, 0, 0.07);
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.58);
      color: #6e6e73;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.16s ease, color 0.16s ease, transform 0.2s ease;
    }

    #appleAppDock .alg-toggle-btn:hover {
      background: rgba(255, 255, 255, 0.88);
      color: #1d1d1f;
    }

    #appleAppDock .alg-install-btn[hidden],
    #installCard[hidden],
    #hubInstallWrap[hidden],
    #hubInstallStatus[hidden] {
      display: none !important;
    }

    .alg-goal-card {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.78) 0%, rgba(238, 246, 255, 0.72) 100%);
      border: 1px solid rgba(198, 224, 255, 0.85);
      border-radius: 14px;
      padding: 9px 10px;
      font-size: 11.5px;
      line-height: 1.4;
      color: #424245;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
    }

    .alg-goal-title {
      font-weight: 800;
      color: #0071e3;
      margin-bottom: 2px;
      white-space: nowrap;
    }

    .alg-goal-sub {
      font-size: 11px;
      color: #6e6e73;
      font-weight: 600;
      white-space: nowrap;
    }

    /* Right Collapsible Liquid Glass Companion Panel (Trainer >=1720px) */
    #appleRightRail {
      display: none;
    }

    @media (min-width: 1720px) {
      body.has-right-rail {
        padding-right: 360px !important;
      }

      #appleRightRail {
        position: fixed;
        right: 16px;
        top: 16px;
        bottom: 16px;
        width: 328px;
        z-index: 68;
        display: flex;
        flex-direction: column;
        gap: 10px;
        border-radius: 24px;
        padding: 12px;
        background: linear-gradient(180deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.58) 100%);
        -webkit-backdrop-filter: blur(26px) saturate(210%) brightness(1.06);
        backdrop-filter: blur(26px) saturate(210%) brightness(1.06);
        border: 1px solid rgba(255, 255, 255, 0.82);
        box-shadow:
          inset 0 1.5px 0 rgba(255, 255, 255, 0.96),
          inset 0 -1px 0 rgba(255, 255, 255, 0.36),
          0 12px 34px rgba(15, 23, 42, 0.10);
        overflow: hidden;
        transition: width 0.22s cubic-bezier(0.22, 1, 0.36, 1), padding 0.22s ease;
      }

      html.alg-right-collapsed body.has-right-rail {
        padding-right: 60px !important;
      }

      html.alg-right-collapsed #appleRightRail {
        width: 44px;
        top: 16px;
        bottom: auto;
        padding: 8px 6px;
        border-radius: 16px;
        gap: 0;
      }

      html.alg-right-collapsed #appleRightRail .rr-tabs,
      html.alg-right-collapsed #appleRightRail .rr-body {
        display: none !important;
      }
    }

    @media (max-width: 1719px) {
      #appleRightRail {
        display: none !important;
      }
      body.has-right-rail {
        padding-right: 0 !important;
      }
    }

    /* Desktop Left Floating Liquid Glass Directory Sidebar */
    @media (min-width: 769px) {
      #appleAppDock .alg-head {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 2px 4px 10px;
        margin-bottom: 2px;
        border-bottom: 1px solid rgba(0, 0, 0, 0.06);
      }

      #appleAppDock .alg-brand-sub {
        font-size: 12px;
        font-weight: 700;
        color: #424245;
        letter-spacing: -0.01em;
        white-space: nowrap;
      }

      #appleAppDock .alg-nav {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      #appleAppDock .alg-foot {
        margin-top: 4px;
        padding-top: 8px;
        border-top: 1px solid rgba(0, 0, 0, 0.06);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .toolbar, .sticky-nav {
        top: 10px !important;
        background: rgba(255, 255, 255, 0.80) !important;
        -webkit-backdrop-filter: blur(22px) saturate(190%) !important;
        backdrop-filter: blur(22px) saturate(190%) !important;
        border: 1px solid rgba(255, 255, 255, 0.82) !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 8px 24px rgba(15, 23, 42, 0.07) !important;
        border-radius: 18px !important;
      }
    }

    @media (min-width: 1200px) {
      body {
        padding-top: 0 !important;
        padding-left: 204px !important;
        transition: padding-left 0.22s cubic-bezier(0.22, 1, 0.36, 1), padding-right 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }

      #appleAppDock {
        left: 16px;
        top: 16px;
        bottom: 16px;
        width: 172px;
        padding: 14px 11px;
        border-radius: 24px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        transition: width 0.22s cubic-bezier(0.22, 1, 0.36, 1), padding 0.22s ease;
      }

      #appleAppDock .alg-foot {
        margin-top: auto;
        padding-top: 10px;
        border-top: 1px solid rgba(0, 0, 0, 0.06);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      #appleAppDock .alg-tab {
        justify-content: flex-start;
        gap: 10px;
        height: 40px;
        padding: 0 12px;
        font-size: 13.5px;
      }

      html.alg-dock-collapsed body {
        padding-left: 90px !important;
      }

      html.alg-dock-collapsed #appleAppDock {
        left: 12px;
        top: 16px;
        bottom: 16px;
        width: 66px;
        padding: 12px 7px;
        border-radius: 22px;
      }

      html.alg-dock-collapsed #appleAppDock .alg-brand-sub,
      html.alg-dock-collapsed #appleAppDock .alg-goal-card {
        display: none !important;
      }

      html.alg-dock-collapsed #appleAppDock .alg-head {
        justify-content: center;
        padding: 2px 0 8px;
      }

      html.alg-dock-collapsed #appleAppDock .alg-brand {
        padding: 0 6px;
        font-size: 9.5px;
        height: 24px;
      }

      html.alg-dock-collapsed #appleAppDock .alg-tab {
        flex-direction: column;
        justify-content: center;
        gap: 2px;
        height: 48px;
        padding: 4px 2px;
        font-size: 10.5px;
        line-height: 1.1;
      }

      html.alg-dock-collapsed #appleAppDock .alg-install-btn {
        padding: 0;
      }

      html.alg-dock-collapsed #appleAppDock .alg-install-btn span,
      html.alg-dock-collapsed #appleAppDock .alg-upd-txt {
        display: none;
      }
    }

    @media (min-width: 1280px) {
      .app-shell {
        max-width: 1180px !important;
        padding-left: 20px;
        padding-right: 20px;
      }

      .shell {
        max-width: 1180px !important;
      }

      body.alg-hub-page .shell {
        max-width: 1080px !important;
      }
    }

    @media (min-width: 1600px) {
      .app-shell,
      .shell {
        max-width: 1520px !important;
        padding-top: 18px;
      }
    }

    @media (min-width: 1400px) {
      .gs-preview-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
      }
    }

    @media (min-width: 769px) and (max-width: 1199px) {
      body {
        padding-top: 0 !important;
        padding-left: 90px !important;
      }

      #appleAppDock {
        left: 12px;
        top: 16px;
        bottom: 16px;
        width: 66px;
        padding: 12px 7px;
        border-radius: 22px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      #appleAppDock .alg-foot {
        margin-top: auto;
      }

      #appleAppDock .alg-brand-sub,
      #appleAppDock .alg-goal-card {
        display: none !important;
      }

      #appleAppDock .alg-head {
        justify-content: center;
        padding: 2px 0 8px;
      }

      #appleAppDock .alg-brand {
        padding: 0 6px;
        font-size: 9.5px;
        height: 24px;
      }

      #appleAppDock .alg-tab {
        flex-direction: column;
        justify-content: center;
        gap: 2px;
        height: 48px;
        padding: 4px 2px;
        font-size: 10.5px;
        line-height: 1.1;
      }

      #appleAppDock .alg-install-btn {
        padding: 0;
      }

      #appleAppDock .alg-install-btn span,
      #appleAppDock .alg-upd-txt {
        display: none;
      }

      #appleAppDock .alg-toggle-btn {
        display: none !important;
      }
      #appleAppDock .alg-update-btn {
        display: inline-flex !important;
      }
    }

    /* Mobile / iPhone Bottom Floating iOS 26 Liquid Glass Capsule Dock */
    @media (max-width: 768px) {
      body {
        padding-left: 0 !important;
        padding-right: 0 !important;
        padding-top: env(safe-area-inset-top) !important;
        padding-bottom: calc(98px + env(safe-area-inset-bottom)) !important;
      }

      #appleAppDock {
        bottom: calc(12px + env(safe-area-inset-bottom));
        left: 50%;
        transform: translateX(-50%);
        width: min(calc(100% - 20px), 440px);
        height: 62px;
        padding: 5px;
        border-radius: 999px;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 3px;
        align-items: center;
        will-change: transform;
      }

      #appleAppDock .alg-head,
      #appleAppDock .alg-foot {
        display: none !important;
      }

      #appleAppDock .alg-nav {
        display: contents;
      }

      #appleAppDock .alg-tab {
        flex-direction: column;
        gap: 2px;
        height: 50px;
        min-width: 40px;
        min-height: 44px;
        padding: 4px 1px;
        border-radius: 999px;
        font-size: 10.5px;
        line-height: 1.1;
      }

      .toolbar, .sticky-nav {
        background: rgba(255, 255, 255, 0.80) !important;
        -webkit-backdrop-filter: blur(20px) saturate(185%) !important;
        backdrop-filter: blur(20px) saturate(185%) !important;
        border: 1px solid rgba(255, 255, 255, 0.82) !important;
        border-radius: 16px !important;
      }

      .toast {
        bottom: calc(86px + env(safe-area-inset-bottom)) !important;
        background: rgba(255, 255, 255, 0.82) !important;
        color: #1d1d1f !important;
        -webkit-backdrop-filter: blur(22px) saturate(200%) !important;
        backdrop-filter: blur(22px) saturate(200%) !important;
        border: 1px solid rgba(255, 255, 255, 0.85) !important;
        box-shadow: inset 0 1px 0 #ffffff, 0 10px 28px rgba(15, 23, 42, 0.14) !important;
      }

      .fab-group {
        bottom: calc(84px + env(safe-area-inset-bottom)) !important;
      }

      #pwaUpdateBanner {
        bottom: calc(86px + env(safe-area-inset-bottom)) !important;
      }
    }

    @media print {
      #appleAppDock, #appleRightRail, #pwaUpdateBanner {
        display: none !important;
      }
      body, body.has-right-rail {
        padding-left: 0 !important;
        padding-right: 0 !important;
        padding-top: 0 !important;
        padding-bottom: 0 !important;
        background: #ffffff !important;
      }
    }
  </style>
  <script>
    (function () {
      try {
        if (localStorage.getItem('ielts_dock_collapsed_v1') === '1') {
          document.documentElement.classList.add('alg-dock-collapsed');
        }
        if (localStorage.getItem('ielts_right_rail_collapsed_v1') === '1') {
          document.documentElement.classList.add('alg-right-collapsed');
        }
      } catch (e) {}
    })();
  </script>
`;

const DOCK_TABS = [
  {
    key: 'trainer',
    label: '刷词',
    href: './trainer.html#vocab',
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.75l2.25 5.5 5.5 2.25-5.5 2.25L12 18.25l-2.25-5.5-5.5-2.25 5.5-2.25L12 2.75z"/><path d="M19 16.5l1 2.25 2.25 1-2.25 1L19 23l-1-2.25-2.25-1 2.25-1L19 16.5z"/></svg>'
  },
  {
    key: 'listening',
    label: '错句',
    href: './trainer.html#listening',
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>'
  },
  {
    key: 'reading',
    label: '阅读',
    href: './trainer.html#reading',
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2.5V5.5z"/></svg>'
  }
];

function buildAppDock(activeKey) {
  const tabsHtml = DOCK_TABS.map(tab => {
    const cls = tab.key === activeKey ? 'alg-tab active' : 'alg-tab';
    const cur = tab.key === activeKey ? ' aria-current="page"' : '';
    return `<a class="${cls}" href="${tab.href}" title="${tab.label}"${cur}>${tab.icon}<span>${tab.label}</span></a>`;
  }).join('');

  return `
  <nav id="appleAppDock" aria-label="主导航">
    <div class="alg-head">
      <span class="alg-brand" aria-hidden="true">IELTS</span>
      <span class="alg-brand-sub">冲刺工作台</span>
    </div>
    <div class="alg-nav">${tabsHtml}</div>
    <div class="alg-foot">
      <div class="alg-goal-card">
        <div class="alg-goal-title">🎯 Band 6.5 → 7.0</div>
        <div class="alg-goal-sub">三端云同步就绪</div>
      </div>
      <button type="button" id="appleInstallBtn" class="alg-install-btn" title="安装到本机桌面" hidden>
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style="stroke:currentColor;fill:none;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round;"><path d="M12 3v12"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/></svg>
        <span>安装 App</span>
      </button>
      <button type="button" id="appleCheckUpdateBtn" class="alg-toggle-btn alg-update-btn" title="检查应用是否有新版本">
        <span class="alg-upd-ico" aria-hidden="true">🔄</span><span class="alg-upd-txt">检查更新</span>
      </button>
      <button type="button" id="appleDockToggle" class="alg-toggle-btn" title="收起或展开左侧目录">◀ 收起</button>
    </div>
  </nav>
`;
}

const NOSCRIPT_BANNER = `
  <noscript>
    <div style="max-width:640px;margin:20px auto;padding:16px 18px;background:#fffbeb;border:2px solid #f59e0b;border-radius:16px;color:#92400e;font-family:-apple-system,BlinkMacSystemFont,sans-serif;line-height:1.6;">
      <strong>⚠️ 当前预览环境未启用 JavaScript（例如 iPhone 自带「文件」App）</strong><br/>
      请改用 <strong>Safari 浏览器</strong> 打开在线网址，或使用 iPhone <strong>Documents App</strong> 打开。
    </div>
  </noscript>
`;

const SW_REGISTER_SNIPPET = `
  <script>
    (function () {
      var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
      var installCard = document.getElementById('installCard');
      var dockInstallBtn = document.getElementById('appleInstallBtn');
      var hubInstallWrap = document.getElementById('hubInstallWrap');
      var hubInstallStatus = document.getElementById('hubInstallStatus');
      var hubInstallBtn = document.getElementById('hubInstallBtn');
      var dockToggleBtn = document.getElementById('appleDockToggle');
      var deferredPrompt = null;

      function syncDockToggleText() {
        if (!dockToggleBtn) return;
        var collapsed = document.documentElement.classList.contains('alg-dock-collapsed');
        dockToggleBtn.textContent = collapsed ? '▶' : '◀ 收起';
        dockToggleBtn.title = collapsed ? '展开左侧目录' : '收起左侧目录';
      }
      syncDockToggleText();
      if (dockToggleBtn) {
        dockToggleBtn.addEventListener('click', function () {
          var collapsed = document.documentElement.classList.toggle('alg-dock-collapsed');
          try {
            localStorage.setItem('ielts_dock_collapsed_v1', collapsed ? '1' : '0');
          } catch (e) {}
          syncDockToggleText();
        });
      }

      var dockNav = document.getElementById('appleAppDock');
      if (dockNav) {
        dockNav.addEventListener('click', function (e) {
          var tab = e.target && e.target.closest ? e.target.closest('a.alg-tab') : null;
          if (!tab) return;
          if (tab.classList.contains('active')) {
            e.preventDefault();
            return;
          }
          dockNav.querySelectorAll('a.alg-tab.active').forEach(function (a) { a.classList.remove('active'); });
          tab.classList.add('active');
        });
      }

      if (isStandalone && installCard) {
        installCard.hidden = true;
      }

      function syncInstallButtons(visible) {
        var show = Boolean(visible) && !isStandalone;
        if (dockInstallBtn) dockInstallBtn.hidden = !show;
        if (hubInstallWrap) hubInstallWrap.hidden = !show;
        if (hubInstallStatus) hubInstallStatus.hidden = show || isStandalone;
      }
      syncInstallButtons(false);

      function triggerInstall() {
        if (!deferredPrompt) return;
        var promptEvent = deferredPrompt;
        deferredPrompt = null;
        promptEvent.prompt();
        if (promptEvent.userChoice && typeof promptEvent.userChoice.then === 'function') {
          promptEvent.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') {
              syncInstallButtons(false);
              if (installCard) installCard.hidden = true;
            }
          }).catch(function () {});
        }
      }

      if (dockInstallBtn) dockInstallBtn.addEventListener('click', triggerInstall);
      if (hubInstallBtn) hubInstallBtn.addEventListener('click', triggerInstall);

      window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferredPrompt = e;
        syncInstallButtons(true);
      });

      window.addEventListener('appinstalled', function () {
        deferredPrompt = null;
        isStandalone = true;
        syncInstallButtons(false);
        if (installCard) installCard.hidden = true;
      });

      var dockCheckBtn = document.getElementById('appleCheckUpdateBtn');
      var hubCheckBtn = document.getElementById('hubCheckUpdateBtn');
      var swReg = null;
      var lastCheckAt = 0;
      var updateBannerShown = false;
      var foundUpdateThisCheck = false;
      var isOnlineOrigin = ('serviceWorker' in navigator) && (location.protocol === 'https:' || location.hostname === 'localhost');
      var hadController = isOnlineOrigin ? Boolean(navigator.serviceWorker.controller) : false;

      function setUpdateBtnsLabel(shortText, fullText) {
        if (dockCheckBtn) {
          var txtEl = dockCheckBtn.querySelector('.alg-upd-txt');
          var icoEl = dockCheckBtn.querySelector('.alg-upd-ico');
          if (txtEl) txtEl.textContent = shortText;
          if (icoEl) icoEl.textContent = shortText.indexOf('✓') === 0 ? '✅' : (shortText.indexOf('发现') >= 0 ? '✨' : '🔄');
        }
        if (hubCheckBtn) hubCheckBtn.textContent = fullText;
      }

      function showUpdateBanner() {
        updateBannerShown = true;
        if (document.getElementById('pwaUpdateBanner')) return;
        var bar = document.createElement('div');
        bar.id = 'pwaUpdateBanner';
        bar.style.cssText = 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;background:linear-gradient(180deg,rgba(10,132,255,0.90) 0%,rgba(0,113,227,0.94) 100%);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);border:1px solid rgba(255,255,255,0.48);color:#ffffff;font-size:12.5px;font-weight:700;box-shadow:inset 0 1px 0 rgba(255,255,255,0.5),0 10px 28px rgba(0,113,227,0.30);cursor:pointer;white-space:nowrap;';
        bar.innerHTML = '<span>✨ 应用已更新 · 点此加载新版</span><span id="pwaUpdateClose" style="opacity:0.85;padding:0 4px;">×</span>';
        bar.addEventListener('click', function (e) {
          if (e.target && e.target.id === 'pwaUpdateClose') { bar.remove(); return; }
          location.reload();
        });
        document.body.appendChild(bar);
      }

      function checkForSwUpdate(manual) {
        if (!isOnlineOrigin || !swReg) {
          if (manual) {
            setUpdateBtnsLabel('仅在线版', '⚠️ 仅在线网址支持');
            setTimeout(function () { setUpdateBtnsLabel('检查更新', '🔄 检查更新'); }, 2200);
          }
          return;
        }
        var now = Date.now();
        if (!manual && now - lastCheckAt < 20000) return;
        lastCheckAt = now;
        if (manual) {
          foundUpdateThisCheck = false;
          setUpdateBtnsLabel('检查中...', '⏳ 检查中...');
        }
        swReg.update().then(function () {
          if (!manual) return;
          setTimeout(function () {
            if (foundUpdateThisCheck || (swReg && (swReg.installing || swReg.waiting)) || updateBannerShown) {
              setUpdateBtnsLabel('发现新版', '✨ 发现新版，请点底部加载');
              if (swReg && swReg.waiting) showUpdateBanner();
            } else {
              setUpdateBtnsLabel('已是最新', '✅ 已是最新版本');
            }
            setTimeout(function () { setUpdateBtnsLabel('检查更新', '🔄 检查更新'); }, 2500);
          }, 600);
        }).catch(function () {
          if (manual) {
            setUpdateBtnsLabel('检查失败', '⚠️ 检查失败，请重试');
            setTimeout(function () { setUpdateBtnsLabel('检查更新', '🔄 检查更新'); }, 2200);
          }
        });
      }

      if (dockCheckBtn) dockCheckBtn.addEventListener('click', function () { checkForSwUpdate(true); });
      if (hubCheckBtn) hubCheckBtn.addEventListener('click', function () { checkForSwUpdate(true); });

      if (!isOnlineOrigin) return;
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(function (reg) {
          swReg = reg;
          if (reg.waiting && hadController) showUpdateBanner();
          reg.addEventListener('updatefound', function () {
            foundUpdateThisCheck = true;
            var nw = reg.installing;
            if (nw) {
              nw.addEventListener('statechange', function () {
                if (nw.state === 'installed' && hadController) {
                  showUpdateBanner();
                }
              });
            }
          });
          setTimeout(function () { checkForSwUpdate(false); }, 1500);
        }).catch(function () {});
      });
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController) return;
        showUpdateBanner();
      });
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) checkForSwUpdate(false);
      });
      window.addEventListener('focus', function () {
        checkForSwUpdate(false);
      });
      window.addEventListener('online', function () {
        checkForSwUpdate(false);
      });
      setInterval(function () {
        if (!document.hidden) checkForSwUpdate(false);
      }, 90000);
    })();
  </script>
`;

function decoratePage(sourceFileName, activeKey) {
  let html = fs.readFileSync(path.join(WORKSPACE_ROOT, sourceFileName), 'utf8');
  html = html.replace('</head>', `${PWA_HEAD_TAGS}${APPLE_LIQUID_GLASS_STYLE}</head>`);
  const dockHtml = buildAppDock(activeKey);
  if (!html.includes('<noscript>')) {
    html = html.replace('<body>', `<body>\n${NOSCRIPT_BANNER}\n${dockHtml}`);
  } else {
    html = html.replace('<body>', `<body>\n${dockHtml}`);
  }
  html = html.replace('</body>', `${SW_REGISTER_SNIPPET}</body>`);
  return html;
}

// =========================================================================
// 4. Apple-Design Overview & Install Hub (index.html) + Manifest + SW
// =========================================================================
const INDEX_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>IELTS 冲刺应用</title>
  ${PWA_HEAD_TAGS}
  ${APPLE_LIQUID_GLASS_STYLE}
  <style>
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    button, a, [role="button"] {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    body {
      margin: 0;
      color: var(--ink);
      font-family: var(--font-sans);
      line-height: 1.55;
      padding: 16px 14px calc(36px + env(safe-area-inset-bottom));
      -webkit-font-smoothing: antialiased;
    }
    .shell { max-width: 820px; margin: 0 auto; padding: 18px 14px 48px; }
    .hero {
      background: rgba(255, 255, 255, 0.88);
      -webkit-backdrop-filter: blur(18px) saturate(180%);
      backdrop-filter: blur(18px) saturate(180%);
      border: 1px solid rgba(255, 255, 255, 0.9);
      border-radius: 22px;
      padding: 22px 20px;
      box-shadow: inset 0 1px 0 #ffffff, 0 8px 28px rgba(0, 0, 0, 0.045);
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .hero-icon {
      width: 64px;
      height: 64px;
      border-radius: 16px;
      box-shadow: 0 8px 20px rgba(0, 113, 227, 0.24);
      flex-shrink: 0;
    }
    .eyebrow {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: #0071e3;
      background: #eef6ff;
      border: 1px solid #c6e0ff;
      border-radius: 999px;
      padding: 2px 10px;
    }
    .hero-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-bottom: 6px;
    }
    .hub-upd-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 700;
      color: #424245;
      background: rgba(255, 255, 255, 0.9);
      border: 1px solid rgba(0, 0, 0, 0.10);
      border-radius: 999px;
      padding: 2px 10px;
      cursor: pointer;
    }
    .hub-upd-btn:hover {
      border-color: #0071e3;
      color: #0071e3;
    }
    h1 {
      margin: 0 0 4px;
      font-size: 23px;
      font-weight: 800;
      line-height: 1.22;
      color: #1d1d1f;
    }
    .sub { margin: 0; color: #6e6e73; font-size: 13.5px; }

    .install-card {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(246, 250, 255, 0.82) 100%);
      -webkit-backdrop-filter: blur(20px) saturate(190%);
      backdrop-filter: blur(20px) saturate(190%);
      border: 1px solid rgba(198, 224, 255, 0.9);
      border-radius: 20px;
      padding: 16px 18px;
      box-shadow: inset 0 1px 0 #ffffff, 0 6px 22px rgba(0, 113, 227, 0.06);
      margin-bottom: 14px;
    }
    .install-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 10px;
    }
    .install-head h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: #1d1d1f;
    }
    .hub-install-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 38px;
      padding: 0 16px;
      border: 1px solid rgba(255, 255, 255, 0.45);
      border-radius: 999px;
      background: linear-gradient(180deg, #0a84ff 0%, #0071e3 100%);
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 6px 16px rgba(0, 113, 227, 0.28);
      transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .hub-install-btn:active { transform: scale(0.96); }
    .install-cols {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .install-box {
      background: rgba(255, 255, 255, 0.85);
      border: 1px solid rgba(0, 0, 0, 0.06);
      border-radius: 14px;
      padding: 12px 13px;
      font-size: 13px;
      color: #424245;
    }
    .install-box h3 {
      margin: 0 0 6px;
      font-size: 13.5px;
      font-weight: 700;
      color: #1d1d1f;
    }
    .install-box ol { margin: 0; padding-left: 17px; }
    .install-box li + li { margin-top: 3px; }
    .tip-note {
      margin: 8px 0 0;
      font-size: 12px;
      color: #0071e3;
      font-weight: 600;
    }

    .grid { display: flex; flex-direction: column; gap: 10px; }
    .nav-card {
      display: flex;
      align-items: center;
      gap: 14px;
      text-decoration: none;
      background: #ffffff;
      border: 1px solid rgba(0, 0, 0, 0.08);
      border-radius: 20px;
      padding: 16px 18px;
      color: var(--ink);
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.04);
      transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .nav-card:hover {
      border-color: #c6e0ff;
      transform: translateY(-1px);
      box-shadow: 0 8px 24px rgba(0, 113, 227, 0.08);
    }
    .nav-card:active { transform: scale(0.985); }
    .nav-card.featured {
      border-color: #c6e0ff;
      background: linear-gradient(180deg, #ffffff 0%, #f7fbff 100%);
    }
    .squircle {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .squircle svg {
      width: 22px;
      height: 22px;
      stroke: currentColor;
      fill: none;
      stroke-width: 1.9;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .sq-blue { background: #eef6ff; color: #0071e3; border: 1px solid #c6e0ff; }
    .sq-red { background: #fff2f3; color: #d70015; border: 1px solid #ffd1d6; }
    .sq-green { background: #effbf3; color: #1d8348; border: 1px solid #c5efd2; }
    .card-body { flex: 1 1 auto; min-width: 0; }
    .card-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      margin-bottom: 4px;
    }
    .card-title { font-size: 17px; font-weight: 700; color: #1d1d1f; }
    .pill {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 9px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .pill-blue { background: #eef6ff; color: #0071e3; border: 1px solid #c6e0ff; }
    .pill-red { background: #fff2f3; color: #d70015; border: 1px solid #ffd1d6; }
    .pill-green { background: #effbf3; color: #1d8348; border: 1px solid #c5efd2; }
    .card-desc { margin: 0; font-size: 13px; color: #424245; }
    .chevron {
      color: #aeaeb2;
      font-size: 20px;
      font-weight: 600;
      flex-shrink: 0;
      line-height: 1;
    }

    @media (max-width: 640px) {
      .shell { padding: 10px 10px calc(68px + env(safe-area-inset-bottom)); }
      .hero { padding: 12px; gap: 10px; margin-bottom: 10px; }
      .hero-icon { width: 44px; height: 44px; border-radius: 12px; }
      h1 { font-size: 18px; }
      .sub { font-size: 12px; line-height: 1.4; }
      .install-card { padding: 12px; margin-bottom: 10px; }
      .install-cols { grid-template-columns: 1fr; }
      .nav-card { padding: 11px 12px; gap: 10px; }
    }
  </style>
</head>
<body class="alg-hub-page">
${buildAppDock('index')}
  <main class="shell">
    <header class="hero">
      <img class="hero-icon" src="./apple-touch-icon.png" alt="IELTS" />
      <div>
        <div class="hero-badges">
          <span class="eyebrow">IELTS 6.5 → 7.0 · 三端实时同步 App</span>
          <button type="button" id="hubCheckUpdateBtn" class="hub-upd-btn" title="立即检查新版本">🔄 检查更新</button>
        </div>
        <h1>IELTS 冲刺应用</h1>
        <p class="sub">台式电脑 · 笔记本电脑 · iPhone 三端独立窗口运行，支持私人口令实时云端同步</p>
      </div>
    </header>

    <section class="install-card" id="installCard">
      <div class="install-head">
        <h2>📲 安装到台式机 / 笔记本 / iPhone（30 秒搞定）</h2>
        <div id="hubInstallWrap" hidden>
          <button type="button" id="hubInstallBtn" class="hub-install-btn">💻 一键安装到本机桌面</button>
        </div>
        <span id="hubInstallStatus" class="pill pill-blue">✅ 可从浏览器地址栏直接安装或打开</span>
      </div>
      <div class="install-cols">
        <div class="install-box">
          <h3>🖥️ Windows 台式机 & 笔记本（Edge / Chrome）</h3>
          <ol>
            <li>点击上方蓝色按钮（若本机已装过旧版，请先在 <code>edge://apps</code> 卸载后强刷再装），或点击浏览器地址栏右侧的<strong>「安装应用」图标</strong>。</li>
            <li>勾选固定到任务栏/桌面，以后双击桌面图标即可<strong>无地址栏独立窗口直进训练台</strong>。</li>
          </ol>
        </div>
        <div class="install-box">
          <h3>📱 iPhone（Safari 浏览器）</h3>
          <ol>
            <li>先点击下方底部栏切换到<strong>「训练台」</strong>页（或直接点下面第一张卡片进入）。</li>
            <li>点底部<strong>「分享」→「添加到主屏幕」</strong>，桌面点开图标即可全屏直进训练台！</li>
          </ol>
          <p class="tip-note">💡 提示：iPhone 会记住添加时的当前页面，在训练台页面添加体验最好。</p>
        </div>
      </div>
    </section>

    <section class="grid">
      <a class="nav-card featured" href="./trainer.html">
        <div class="squircle sq-blue" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 2.75l2.25 5.5 5.5 2.25-5.5 2.25L12 18.25l-2.25-5.5-5.5-2.25 5.5-2.25L12 2.75z"/><path d="M19 16.5l1 2.25 2.25 1-2.25 1L19 23l-1-2.25-2.25-1 2.25-1L19 16.5z"/></svg>
        </div>
        <div class="card-body">
          <div class="card-top">
            <span class="card-title">03 · 雅思听说读写综合实战训练台</span>
            <span class="pill pill-blue">默认主页 · 听说读写主力</span>
          </div>
          <p class="card-desc">483 独立词汇 20 词分组刷词 + 已掌握随机抽查（柔性容错 · 与 02 词汇本双向同步）· 16 篇微阅读 + AI 随机短文 · 36 句精听 · 56 组同义替换 · 34 道语法造句 + 6 组 PEEL 微写作。</p>
        </div>
        <span class="chevron" aria-hidden="true">›</span>
      </a>

      <a class="nav-card" href="./checkin.html">
        <div class="squircle sq-blue" aria-hidden="true">
          <svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="16" rx="3"/><line x1="3.5" y1="9.5" x2="20.5" y2="9.5"/><line x1="8" y1="2.5" x2="8" y2="6.5"/><line x1="16" y1="2.5" x2="16" y2="6.5"/><path d="M8.5 14.5l2.5 2.5 4.5-4.5"/></svg>
        </div>
        <div class="card-body">
          <div class="card-top">
            <span class="card-title">04 · 每日打卡与 13 周课表</span>
            <span class="pill pill-blue">课表驱动 · 全科打卡资料</span>
          </div>
          <p class="card-desc">内置 12/7–3/7 共 13 周完整直播课表，自动推送每日打卡清单、王陆语料库通关控制台、口语 900 句、阅读同义替换/538/长难句与写作 5 件套。</p>
        </div>
        <span class="chevron" aria-hidden="true">›</span>
      </a>

      <a class="nav-card" href="./checkin.html?view=homework">
        <div class="squircle sq-blue" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><polyline points="14 4 14 9 19 9"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>
        </div>
        <div class="card-body">
          <div class="card-top">
            <span class="card-title">📝 课后作业与整篇精读台</span>
            <span class="pill pill-blue">按段选做 · 点字查意</span>
          </div>
          <p class="card-desc">直连羊驼直播课后作业（当前：阅读 1 · 剑雅 8-1-1 & 16-2-1），支持选段精读、逐句英音朗读、点击查意并同步阅读生词本。</p>
        </div>
        <span class="chevron" aria-hidden="true">›</span>
      </a>

      <a class="nav-card" href="./vocab.html">
        <div class="squircle sq-red" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2.5V5.5z"/></svg>
        </div>
        <div class="card-body">
          <div class="card-top">
            <span class="card-title">02 · 雅思动态词汇本</span>
            <span class="pill pill-red">检索 & 三态自测</span>
          </div>
          <p class="card-desc">按 ☆重灾区 / 高频遗忘 / 新词待背 / 已掌握分组查阅（共 483 独立词条 · 与实训台实时双向同步），支持遮中文/遮英文自测与英音朗读。</p>
        </div>
        <span class="chevron" aria-hidden="true">›</span>
      </a>

      <a class="nav-card" href="./grammar.html">
        <div class="squircle sq-green" aria-hidden="true">
          <svg viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2" fill="#effbf3"/><circle cx="15" cy="12" r="2" fill="#effbf3"/><circle cx="10" cy="18" r="2" fill="#effbf3"/></svg>
        </div>
        <div class="card-body">
          <div class="card-top">
            <span class="card-title">01 · 雅思语法体系手册</span>
            <span class="pill pill-green">11 大语法专题</span>
          </div>
          <p class="card-desc">Topic 01–11（强调句、六大常见错误排雷、倒装句、虚拟语气、非谓语、三大从句），支持填空自测与 Band 7.5+ 高分骨架。</p>
        </div>
        <span class="chevron" aria-hidden="true">›</span>
      </a>
    </section>
  </main>
${SW_REGISTER_SNIPPET}
</body>
</html>
`;

const MANIFEST_JSON = JSON.stringify({
  id: './',
  name: 'IELTS 冲刺训练台',
  short_name: 'IELTS',
  description: '雅思 6.5→7.0 听说读写综合实战训练台、动态词汇本与语法体系手册（三端实时同步）',
  start_url: './trainer.html#vocab',
  scope: './',
  display: 'standalone',
  display_override: ['standalone', 'minimal-ui'],
  background_color: '#f5f5f7',
  theme_color: '#f5f5f7',
  icons: [
    {
      src: 'icon-192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any'
    },
    {
      src: 'icon-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any'
    },
    {
      src: 'icon-512-maskable.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable'
    }
  ],
  shortcuts: [
    {
      name: '实战训练台',
      short_name: '训练台',
      url: './trainer.html',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
    },
    {
      name: '每日打卡与课表',
      short_name: '打卡',
      url: './checkin.html',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
    },
    {
      name: '动态词汇本',
      short_name: '词汇本',
      url: './vocab.html',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
    },
    {
      name: '语法体系手册',
      short_name: '语法',
      url: './grammar.html',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
    },
    {
      name: '总览与安装',
      short_name: '总览',
      url: './index.html',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }]
    }
  ]
}, null, 2);

function buildServiceWorkerJs(buildHash) {
  return `const CACHE_NAME = 'ielts7-pwa-${buildHash}';
const CORE_ASSETS = [
  './',
  './index.html',
  './trainer.html',
  './checkin.html',
  './vocab.html',
  './grammar.html',
  './data/checkin-materials.json',
  './data/homework-assignments.json',
  './data/homework-word-dict.json',
  './data/reading-topic-vocab.json',
  './data/synonym-packs.json',
  './data/synonym-dict.json',
  './data/simon-intensive.json',
  './data/cam-listening.json',
  './data/sw-flashcards.json',
  './data/usage-examples.json',
  './manifest.json',
  './favicon.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((asset) =>
          fetch(asset, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
            if (!res || !res.ok) throw new Error('Pre-cache failed: ' + asset);
            return cache.put(asset, res);
          })
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('ielts7-pwa-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.headers.has('range')) return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname.includes('/audio/') || url.pathname.endsWith('/listening-mistake-drills.json') || url.pathname.endsWith('/reading-mistake-drills.json')) return;

  const isHtmlRequest =
    event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html');

  if (isHtmlRequest) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(event.request, { ignoreSearch: true }).then((cached) => {
          if (cached) {
            return cached;
          }
          return fetch(event.request.url, { cache: 'no-cache', credentials: 'same-origin' })
            .then((res) => {
              if (res && res.ok && res.type === 'basic') {
                cache.put(event.request, res.clone());
                return res;
              }
              return res;
            })
            .catch(() => (event.request.mode === 'navigate' ? cache.match('./trainer.html') : Response.error()));
        })
      )
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkFetch.catch(() => {}));
        return cached;
      }

      return networkFetch.then((res) => res || Response.error());
    })
  );
});
`;
}

fs.mkdirSync(SITE_DIR, { recursive: true });
fs.mkdirSync(path.dirname(ZIP_OUT), { recursive: true });

const faviconPng = generateAppIconPng(32, { maskable: false });
const appleTouchIconPng = generateAppIconPng(180, { maskable: false });
const icon192Png = generateAppIconPng(192, { maskable: false });
const icon512Png = generateAppIconPng(512, { maskable: false });
const icon512MaskablePng = generateAppIconPng(512, { maskable: true });

const checkinHtmlExternalized = decoratePage('04_雅思每日打卡与课表.html', 'checkin')
  .replace(/\/\*__MATERIALS_START__\*\/[\s\S]*?\/\*__MATERIALS_END__\*\//, 'null')
  .replace(/\/\*__HOMEWORK_START__\*\/[\s\S]*?\/\*__HOMEWORK_END__\*\//, 'null')
  .replace(/\/\*__HWDICT_START__\*\/[\s\S]*?\/\*__HWDICT_END__\*\//, 'null')
  .replace(/\/\*__SIMON_INT_START__\*\/[\s\S]*?\/\*__SIMON_INT_END__\*\//, 'null')
  .replace(/\/\*__CAM_LISTEN_START__\*\/[\s\S]*?\/\*__CAM_LISTEN_END__\*\//, 'null');
const trainerHtmlExternalized = decoratePage('03_雅思综合实战训练台.html', 'trainer')
  .replace(/\/\*__RTVOCAB_START__\*\/[\s\S]*?\/\*__RTVOCAB_END__\*\//, 'null');
const vocabHtmlExternalized = decoratePage('02_雅思动态词汇本.html', 'vocab')
  .replace(/\/\*__RTVOCAB_START__\*\/[\s\S]*?\/\*__RTVOCAB_END__\*\//, 'null');

const checkinMaterialsBuf = fs.readFileSync(path.join(ROOT, 'data', 'checkin-materials.json'));
const homeworkAssignmentsBuf = fs.readFileSync(path.join(ROOT, 'data', 'homework-assignments.json'));
const homeworkWordDictBuf = fs.readFileSync(path.join(ROOT, 'data', 'homework-word-dict.json'));
const readingTopicVocabBuf = fs.readFileSync(path.join(ROOT, 'data', 'reading-topic-vocab.json'));
const synonymPacksBuf = fs.readFileSync(path.join(ROOT, 'data', 'synonym-packs.json'));
const synonymDictBuf = fs.readFileSync(path.join(ROOT, 'data', 'synonym-dict.json'));
const simonIntensiveBuf = fs.readFileSync(path.join(ROOT, 'data', 'simon-intensive.json'));
const camListeningBuf = fs.readFileSync(path.join(ROOT, 'data', 'cam-listening.json'));
const swFlashcardsBuf = fs.readFileSync(path.join(ROOT, 'data', 'sw-flashcards.json'));
const usageExamplesPath = path.join(ROOT, 'data', 'usage-examples.json');
const usageExamplesBuf = fs.existsSync(usageExamplesPath)
  ? fs.readFileSync(usageExamplesPath)
  : Buffer.from('{}', 'utf8');
const listeningMistakesPath = path.join(ROOT, 'data', 'listening-mistake-drills.json');
const listeningMistakesBuf = fs.existsSync(listeningMistakesPath)
  ? fs.readFileSync(listeningMistakesPath)
  : Buffer.from('{"version":1,"completedChapters":[],"items":[]}', 'utf8');
const readingMistakesPath = path.join(ROOT, 'data', 'reading-mistake-drills.json');
const readingMistakesBuf = fs.existsSync(readingMistakesPath)
  ? fs.readFileSync(readingMistakesPath)
  : Buffer.from('{"version":1,"completedPassages":[],"items":[]}', 'utf8');

const coreFiles = [
  { name: 'index.html', data: Buffer.from(INDEX_HTML, 'utf8') },
  { name: 'trainer.html', data: Buffer.from(trainerHtmlExternalized, 'utf8') },
  { name: 'checkin.html', data: Buffer.from(checkinHtmlExternalized, 'utf8') },
  { name: 'vocab.html', data: Buffer.from(vocabHtmlExternalized, 'utf8') },
  { name: 'grammar.html', data: Buffer.from(decoratePage('01_雅思语法体系手册.html', 'grammar'), 'utf8') },
  { name: 'data/checkin-materials.json', data: checkinMaterialsBuf },
  { name: 'data/homework-assignments.json', data: homeworkAssignmentsBuf },
  { name: 'data/homework-word-dict.json', data: homeworkWordDictBuf },
  { name: 'data/reading-topic-vocab.json', data: readingTopicVocabBuf },
  { name: 'data/synonym-packs.json', data: synonymPacksBuf },
  { name: 'data/synonym-dict.json', data: synonymDictBuf },
  { name: 'data/simon-intensive.json', data: simonIntensiveBuf },
  { name: 'data/cam-listening.json', data: camListeningBuf },
  { name: 'data/sw-flashcards.json', data: swFlashcardsBuf },
  { name: 'data/usage-examples.json', data: usageExamplesBuf },
  { name: 'data/listening-mistake-drills.json', data: listeningMistakesBuf },
  { name: 'data/reading-mistake-drills.json', data: readingMistakesBuf },
  { name: 'manifest.json', data: Buffer.from(MANIFEST_JSON, 'utf8') },
  { name: 'favicon.png', data: faviconPng },
  { name: 'apple-touch-icon.png', data: appleTouchIconPng },
  { name: 'icon-192.png', data: icon192Png },
  { name: 'icon-512.png', data: icon512Png },
  { name: 'icon-512-maskable.png', data: icon512MaskablePng }
];

const hash = crypto.createHash('sha256');
for (const f of coreFiles) {
  hash.update(f.name);
  hash.update(f.data);
}
const buildHash = hash.digest('hex').slice(0, 12);

const siteFiles = [
  ...coreFiles,
  { name: 'sw.js', data: Buffer.from(buildServiceWorkerJs(buildHash), 'utf8') },
  { name: '.nojekyll', data: Buffer.alloc(0) }
];

for (const f of siteFiles) {
  const outPath = path.join(SITE_DIR, f.name);
  if (f.name === '.nojekyll' && fs.existsSync(outPath) && fs.statSync(outPath).size === 0) {
    continue;
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, f.data);
}

// Prune stray/conflict files inside site/data/ not in the active manifest
const siteDataDir = path.join(SITE_DIR, 'data');
if (fs.existsSync(siteDataDir)) {
  const expectedDataFiles = new Set(
    siteFiles.filter(f => f.name.startsWith('data/')).map(f => path.basename(f.name))
  );
  for (const entry of fs.readdirSync(siteDataDir, { withFileTypes: true })) {
    if (!expectedDataFiles.has(entry.name)) {
      const strayPath = path.join(siteDataDir, entry.name);
      fs.rmSync(strayPath, { recursive: true, force: true });
      console.log(`✔ Pruned stray file from site/data: ${entry.name}`);
    }
  }
}

// Copy persistent Cambridge real-audio clips to site/audio/clips/
const srcClipsDir = path.join(ROOT, 'data', 'audio-clips');
const dstClipsDir = path.join(SITE_DIR, 'audio', 'clips');
if (fs.existsSync(srcClipsDir)) {
  fs.mkdirSync(dstClipsDir, { recursive: true });
  const clipFiles = fs.readdirSync(srcClipsDir).filter(f => f.endsWith('.mp3'));
  for (const cf of clipFiles) {
    fs.copyFileSync(path.join(srcClipsDir, cf), path.join(dstClipsDir, cf));
  }
  console.log(`✔ Copied ${clipFiles.length} Cambridge real-audio clips to site/audio/clips`);
}

const zipBuffer = buildZipBuffer(siteFiles);
fs.writeFileSync(ZIP_OUT, zipBuffer);

console.log(`✔ Built static site in ${SITE_DIR}`);
console.log(`✔ Built ZIP bundle (${zipBuffer.length} bytes) at ${ZIP_OUT}`);
for (const f of siteFiles) {
  console.log(`  - ${f.name} (${f.data.length} bytes)`);
}
