#!/usr/bin/env node
/**
 * ui-craft: zero-dependency offline 3-direction HTML comparison hub generator.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

function printHelp() {
  console.log(`Usage: node build-compare.mjs (--manifest <manifest.json> | --dir <dir>) [--out <compare.html>]`);
}

function parseArgs(argv) {
  const args = { manifest: '', dir: '', out: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    } else if (a === '--manifest' && argv[i + 1]) {
      args.manifest = path.resolve(argv[++i]);
    } else if (a === '--dir' && argv[i + 1]) {
      args.dir = path.resolve(argv[++i]);
    } else if (a === '--out' && argv[i + 1]) {
      args.out = path.resolve(argv[++i]);
    }
  }
  if (!args.manifest && !args.dir) {
    printHelp();
    process.exit(1);
  }
  return args;
}

function escAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function loadEntries(args) {
  let baseDir = args.dir;
  let items = null;

  if (args.manifest) {
    baseDir = path.dirname(args.manifest);
    items = JSON.parse(await fs.readFile(args.manifest, 'utf8'));
  } else {
    const maybeManifest = path.join(baseDir, 'manifest.json');
    try {
      items = JSON.parse(await fs.readFile(maybeManifest, 'utf8'));
    } catch {
      const files = (await fs.readdir(baseDir)).filter((f) => /^dir-\d+\.html$/i.test(f)).sort();
      items = files.map((f, idx) => ({
        id: path.basename(f, '.html'),
        title: `方向 ${idx + 1}`,
        northStar: '待补充设计北极星',
        skeleton: '自定义骨架',
        fonts: '默认字体',
        palette: [],
        file: f,
        recommended: idx === 0,
      }));
    }
  }

  const enriched = [];
  for (const item of items) {
    const htmlPath = path.resolve(baseDir, item.file);
    const html = await fs.readFile(htmlPath, 'utf8');
    enriched.push({ ...item, html });
  }
  return { baseDir, enriched };
}

function buildCompareHtml(entries) {
  const cardsHtml = entries.map((e, idx) => {
    const swatches = (e.palette || []).map((hex) =>
      `<span class="swatch" title="${escAttr(hex)}" style="background:${escAttr(hex)}"></span>`
    ).join('');
    const badge = e.recommended ? `<span class="rec-badge">主推</span>` : '';
    return `
      <article class="card" data-idx="${idx}">
        <header class="card-head">
          <div class="card-title-row">
            <h2>${escHtml(e.title || e.id)}</h2>
            ${badge}
          </div>
          <p class="north-star">${escHtml(e.northStar || '')}</p>
          <div class="meta-row">
            <span class="meta-chip">骨架：${escHtml(e.skeleton || '未标注')}</span>
            <span class="meta-chip">字体：${escHtml(e.fonts || '未标注')}</span>
            <span class="swatches">${swatches}</span>
          </div>
        </header>
        <div class="stage-wrap">
          <div class="frame-box" data-mode="desktop">
            <iframe title="${escAttr(e.title || e.id)}" sandbox="allow-scripts allow-same-origin" srcdoc="${escAttr(e.html)}"></iframe>
          </div>
        </div>
      </article>`;
  }).join('\n');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ui-craft 方向同屏对比台</title>
<style>
  :root {
    --bg: #0f1012;
    --surface: #181a1f;
    --border: rgba(255,255,255,0.09);
    --text: #f3f4f6;
    --muted: #9ca3af;
    --accent: #1d4ed8;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    line-height: 1.5;
  }
  .topbar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 24px;
    background: rgba(15,16,18,0.92);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
  }
  .brand { font-size: 14px; font-weight: 600; letter-spacing: 0.02em; }
  .brand span { color: var(--muted); font-weight: 400; margin-left: 8px; }
  .controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .btn {
    appearance: none;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 13px;
    cursor: pointer;
    transition: background 150ms cubic-bezier(0.22,1,0.36,1), border-color 150ms;
  }
  .btn:hover { background: #23262d; }
  .btn.active { background: var(--accent); border-color: var(--accent); color: #fff; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
    gap: 20px;
    padding: 20px 24px 40px;
  }
  .grid.focus-mode { grid-template-columns: 1fr; max-width: 1488px; margin: 0 auto; }
  .card {
    background: var(--surface);
    border-radius: 10px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .card-head { padding: 14px 16px; border-bottom: 1px solid var(--border); }
  .card-title-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .card-title-row h2 { margin: 0; font-size: 16px; font-weight: 600; }
  .rec-badge {
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(59,130,246,0.18);
    color: #93c5fd;
    font-weight: 500;
  }
  .north-star { margin: 6px 0 10px; font-size: 13px; color: var(--muted); }
  .meta-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 12px; color: #d1d5db; }
  .meta-chip { background: rgba(255,255,255,0.05); padding: 2px 8px; border-radius: 4px; }
  .swatches { display: inline-flex; gap: 4px; align-items: center; }
  .swatch { width: 14px; height: 14px; border-radius: 3px; border: 1px solid rgba(255,255,255,0.2); display: inline-block; }
  .stage-wrap {
    padding: 16px;
    background: #090a0b;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    overflow: hidden;
  }
  .frame-box {
    position: relative;
    overflow: hidden;
    border-radius: 6px;
    background: #fff;
    transition: filter 160ms ease;
  }
  .frame-box iframe {
    border: 0;
    display: block;
    transform-origin: top left;
  }
  body.grayscale-mode .frame-box {
    filter: grayscale(1) contrast(1.08);
  }
</style>
</head>
<body>
  <header class="topbar">
    <div class="brand">ui-craft 方向对比台 <span>先开灰度比骨架，再看细节</span></div>
    <div class="controls">
      <button class="btn active" data-vp="desktop">桌面 1440×900</button>
      <button class="btn" data-vp="mobile">手机 390×844</button>
      <button class="btn" data-vp="thumb">480px 3秒缩略图</button>
      <button class="btn" id="btn-gray">灰度线框检视</button>
      <button class="btn" id="btn-layout">单列大图</button>
    </div>
  </header>
  <main class="grid" id="grid">
    ${cardsHtml}
  </main>
  <script>
    let currentVp = 'desktop';
    const DIMS = {
      desktop: { w: 1440, h: 900 },
      mobile: { w: 390, h: 844 },
      thumb: { w: 1440, h: 900, fixedWidth: 480 }
    };
    function layoutFrames() {
      const cfg = DIMS[currentVp];
      document.querySelectorAll('.stage-wrap').forEach((wrap) => {
        const box = wrap.querySelector('.frame-box');
        const iframe = box.querySelector('iframe');
        const avail = Math.max(240, wrap.clientWidth - 32);
        const targetW = cfg.fixedWidth ? Math.min(avail, cfg.fixedWidth) : Math.min(avail, cfg.w);
        const scale = targetW / cfg.w;
        iframe.style.width = cfg.w + 'px';
        iframe.style.height = cfg.h + 'px';
        iframe.style.transform = 'scale(' + scale + ')';
        box.style.width = Math.round(cfg.w * scale) + 'px';
        box.style.height = Math.round(cfg.h * scale) + 'px';
      });
    }
    document.querySelectorAll('[data-vp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentVp = btn.dataset.vp;
        document.querySelectorAll('[data-vp]').forEach((b) => b.classList.toggle('active', b === btn));
        layoutFrames();
      });
    });
    document.getElementById('btn-gray').addEventListener('click', (e) => {
      document.body.classList.toggle('grayscale-mode');
      e.currentTarget.classList.toggle('active');
    });
    document.getElementById('btn-layout').addEventListener('click', (e) => {
      document.getElementById('grid').classList.toggle('focus-mode');
      e.currentTarget.classList.toggle('active');
      requestAnimationFrame(layoutFrames);
    });
    window.addEventListener('resize', layoutFrames);
    layoutFrames();
  </script>
</body>
</html>`;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const { baseDir, enriched } = await loadEntries(args);
  const outPath = args.out || path.join(baseDir, 'compare.html');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  const html = buildCompareHtml(enriched);
  await fs.writeFile(outPath, html, 'utf8');
  console.log(`Generated comparison hub (${enriched.length} directions): ${outPath}`);
}

run().catch((err) => {
  console.error('build-compare failed:', err.message);
  process.exit(1);
});
