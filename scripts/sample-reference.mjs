#!/usr/bin/env node
/**
 * ui-craft v4.0: Zero-dependency reference URL / HTML / Image design-system sampler.
 * Extracts real dominant palette, font families, H1/H2/body type scale, and hero metrics
 * into reference-profile.json (plus ref-desktop.png for URL/HTML targets) using local Chrome/Edge.
 * Zero npm dependencies, zero Python dependencies; requires Node.js 18+.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.avif']);
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function printHelp() {
  console.log(`Usage: node sample-reference.mjs <url-or-local-html-or-image> [options]
Options:
  --out <dir>       Output directory (default: .ui-craft/ref)
  --width <px>      Desktop viewport width for URL/HTML (default: 1440)
  --height <px>     Desktop viewport height for URL/HTML (default: 900)
  --wait <ms>       Extra settle delay after load (default: 800)
  --chrome <path>   Explicit Chrome/Edge executable path
  --help            Show this help`);
}

function parseArgs(argv) {
  const args = {
    target: '',
    out: path.resolve('.ui-craft/ref'),
    width: 1440,
    height: 900,
    waitMs: 800,
    chrome: '',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    } else if (a === '--out' && argv[i + 1]) {
      args.out = path.resolve(argv[++i]);
    } else if (a === '--width' && argv[i + 1]) {
      args.width = Math.max(320, Number(argv[++i]) || 1440);
    } else if (a === '--height' && argv[i + 1]) {
      args.height = Math.max(400, Number(argv[++i]) || 900);
    } else if (a === '--wait' && argv[i + 1]) {
      args.waitMs = Math.max(0, Number(argv[++i]) || 800);
    } else if (a === '--chrome' && argv[i + 1]) {
      args.chrome = argv[++i];
    } else if (!a.startsWith('-') && !args.target) {
      args.target = a;
    }
  }
  if (!args.target) {
    printHelp();
    process.exit(1);
  }
  return args;
}

async function findBrowser(explicitPath) {
  const candidates = [];
  if (explicitPath) candidates.push(explicitPath);
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);
  if (process.platform === 'win32') {
    const localApp = process.env.LOCALAPPDATA || '';
    candidates.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      path.join(localApp, 'Google\\Chrome\\Application\\chrome.exe'),
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/microsoft-edge',
    );
  }
  for (const c of candidates) {
    if (!c) continue;
    try {
      await fs.access(c);
      return c;
    } catch {}
  }
  throw new Error('No Chrome/Edge executable found. Pass --chrome <path> or set CHROME_PATH.');
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

class MinimalWS {
  constructor(wsUrl) {
    this._listeners = { open: [], message: [], error: [], close: [] };
    this._buf = Buffer.alloc(0);
    this._upgraded = false;
    this._fragChunks = [];
    const u = new URL(wsUrl);
    const port = Number(u.port) || 80;
    const key = crypto.randomBytes(16).toString('base64');
    this._socket = net.createConnection({ host: u.hostname, port }, () => {
      this._socket.write([
        `GET ${u.pathname}${u.search} HTTP/1.1`,
        `Host: ${u.host}`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Key: ${key}`,
        'Sec-WebSocket-Version: 13',
        '',
        '',
      ].join('\r\n'));
    });
    this._socket.on('data', (chunk) => this._onData(chunk));
    this._socket.on('error', (err) => this._emit('error', err));
    this._socket.on('close', () => this._emit('close', {}));
  }
  addEventListener(type, fn, opts) {
    const wrap = opts?.once
      ? (ev) => {
          this._listeners[type] = this._listeners[type].filter((f) => f !== wrap);
          fn(ev);
        }
      : fn;
    this._listeners[type]?.push(wrap);
  }
  _emit(type, ev) {
    for (const fn of [...(this._listeners[type] || [])]) fn(ev);
  }
  _onData(chunk) {
    this._buf = Buffer.concat([this._buf, chunk]);
    if (!this._upgraded) {
      const idx = this._buf.indexOf('\r\n\r\n');
      if (idx === -1) return;
      const head = this._buf.subarray(0, idx).toString('utf8');
      this._buf = this._buf.subarray(idx + 4);
      if (!head.includes(' 101 ')) {
        this._emit('error', new Error(`WebSocket upgrade failed: ${head.split('\r\n')[0]}`));
        this.close();
        return;
      }
      this._upgraded = true;
      this._emit('open', {});
    }
    while (this._buf.length >= 2) {
      const b0 = this._buf[0];
      const b1 = this._buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (this._buf.length < 4) return;
        len = this._buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (this._buf.length < 10) return;
        len = Number(this._buf.readBigUInt64BE(2));
        off = 10;
      }
      const maskLen = masked ? 4 : 0;
      if (this._buf.length < off + maskLen + len) return;
      let payload = this._buf.subarray(off + maskLen, off + maskLen + len);
      if (masked) {
        const mask = this._buf.subarray(off, off + 4);
        payload = Buffer.from(payload);
        for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      }
      this._buf = this._buf.subarray(off + maskLen + len);
      if (opcode === 8) { this.close(); return; }
      if (opcode === 9) { this._sendFrame(0x0a, payload); continue; }
      if (opcode === 10) continue;
      if (opcode === 1 || opcode === 2) this._fragChunks = [payload];
      else if (opcode === 0) this._fragChunks.push(payload);
      if (fin && this._fragChunks.length) {
        const full = Buffer.concat(this._fragChunks);
        this._fragChunks = [];
        this._emit('message', { data: full.toString('utf8') });
      }
    }
  }
  _sendFrame(opcode, payloadBuf) {
    const len = payloadBuf.length;
    const mask = crypto.randomBytes(4);
    let header;
    if (len < 126) {
      header = Buffer.alloc(6);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | len;
      mask.copy(header, 2);
    } else if (len < 65536) {
      header = Buffer.alloc(8);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(len, 2);
      mask.copy(header, 4);
    } else {
      header = Buffer.alloc(14);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(len), 2);
      mask.copy(header, 10);
    }
    const masked = Buffer.alloc(len);
    for (let i = 0; i < len; i++) masked[i] = payloadBuf[i] ^ mask[i & 3];
    this._socket.write(Buffer.concat([header, masked]));
  }
  send(str) { this._sendFrame(0x01, Buffer.from(str, 'utf8')); }
  close() { try { this._socket.end(); } catch {} }
}

async function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function connectCDP(port) {
  let wsUrl = null;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const list = await fetchJson(`http://127.0.0.1:${port}/json/list`);
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 180));
  }
  if (!wsUrl) throw new Error('Timed out waiting for Chrome/Edge CDP websocket.');
  const WSClass = typeof globalThis.WebSocket === 'function' ? globalThis.WebSocket : MinimalWS;
  const ws = new WSClass(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', (e) => reject(e instanceof Error ? e : new Error('CDP WebSocket error')), { once: true });
  });
  let idSeq = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString('utf8'));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
    } else if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method)) fn(msg.params);
    }
  });
  return {
    send(method, params = {}) {
      const id = ++idSeq;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    on(method, fn) {
      if (!listeners.has(method)) listeners.set(method, []);
      listeners.get(method).push(fn);
    },
    close() { ws.close(); },
  };
}

async function startLocalServer(filePath) {
  const absFile = path.resolve(filePath);
  const stat = await fs.stat(absFile);
  const rootDir = stat.isDirectory() ? absFile : path.dirname(absFile);
  const entryName = stat.isDirectory() ? 'index.html' : path.basename(absFile);
  const server = http.createServer(async (req, res) => {
    try {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = decodeURIComponent(cleanUrl).replace(/^\/+/, '');
      const fp = path.resolve(rootDir, rel || entryName);
      if (!fp.startsWith(rootDir)) { res.writeHead(403).end('Forbidden'); return; }
      const data = await fs.readFile(fp);
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  return { url: `http://127.0.0.1:${port}/${encodeURIComponent(entryName)}`, server };
}

function buildDomSamplerExpr() {
  return `(() => {
    const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
    const parseColor = (str) => {
      if (!str || str === 'transparent') return null;
      const m = str.match(/rgba?\\(\\s*(\\d+(?:\\.\\d+)?)\\s*,\\s*(\\d+(?:\\.\\d+)?)\\s*,\\s*(\\d+(?:\\.\\d+)?)(?:\\s*,\\s*(\\d+(?:\\.\\d+)?))?\\s*\\)/);
      if (!m) return null;
      const a = m[4] === undefined ? 1 : parseFloat(m[4]);
      if (a <= 0.05) return null;
      return { r: parseFloat(m[1]), g: parseFloat(m[2]), b: parseFloat(m[3]), a };
    };
    const quantKey = (c) => [Math.round(c.r / 12) * 12, Math.round(c.g / 12) * 12, Math.round(c.b / 12) * 12].join(',');
    const isVisible = (el) => {
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };

    const bodyStyle = getComputedStyle(document.body);
    const htmlStyle = getComputedStyle(document.documentElement);
    const bgParsed = parseColor(bodyStyle.backgroundColor) || parseColor(htmlStyle.backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    const inkParsed = parseColor(bodyStyle.color) || { r: 17, g: 17, b: 17, a: 1 };
    const bgLum = (0.2126 * bgParsed.r + 0.7152 * bgParsed.g + 0.0722 * bgParsed.b) / 255;

    const bgBuckets = new Map();
    const accentBuckets = new Map();
    for (const el of document.querySelectorAll('body *')) {
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      const area = Math.min(r.width * r.height, window.innerWidth * window.innerHeight);
      const st = getComputedStyle(el);
      const bg = parseColor(st.backgroundColor);
      if (bg) {
        const k = quantKey(bg);
        const cur = bgBuckets.get(k) || { r: bg.r, g: bg.g, b: bg.b, weight: 0 };
        cur.weight += area;
        bgBuckets.set(k, cur);
        const sat = Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b);
        if (sat >= 42) {
          const ac = accentBuckets.get(k) || { r: bg.r, g: bg.g, b: bg.b, weight: 0 };
          ac.weight += Math.max(area, 400);
          accentBuckets.set(k, ac);
        }
      }
      const fg = parseColor(st.color);
      if (fg) {
        const sat = Math.max(fg.r, fg.g, fg.b) - Math.min(fg.r, fg.g, fg.b);
        if (sat >= 48) {
          const k = quantKey(fg);
          const ac = accentBuckets.get(k) || { r: fg.r, g: fg.g, b: fg.b, weight: 0 };
          ac.weight += Math.min(area, 8000);
          accentBuckets.set(k, ac);
        }
      }
    }

    const totalBgWeight = Array.from(bgBuckets.values()).reduce((s, x) => s + x.weight, 0) || 1;
    const dominantSurfaces = Array.from(bgBuckets.values())
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 6)
      .map((c) => ({ hex: toHex(c.r, c.g, c.b), sharePct: Math.round((c.weight / totalBgWeight) * 1000) / 10 }));
    const accentCandidates = Array.from(accentBuckets.values())
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 4)
      .map((c) => toHex(c.r, c.g, c.b));

    const sampleType = (sel) => {
      const el = Array.from(document.querySelectorAll(sel)).find((n) => isVisible(n) && (n.textContent || '').trim().length > 0);
      if (!el) return null;
      const st = getComputedStyle(el);
      const fs = parseFloat(st.fontSize) || 16;
      const lh = st.lineHeight === 'normal' ? 1.2 : Math.round((parseFloat(st.lineHeight) / fs) * 100) / 100;
      return {
        fontFamily: st.fontFamily.split(',').slice(0, 3).map((s) => s.trim().replace(/^["']|["']$/g, '')).join(', '),
        fontSizePx: Math.round(fs * 10) / 10,
        fontWeight: parseInt(st.fontWeight, 10) || 400,
        lineHeight: lh,
        letterSpacing: st.letterSpacing,
        sample: (el.textContent || '').trim().slice(0, 40),
      };
    };

    const h1 = sampleType('h1');
    const h2 = sampleType('h2');
    const body = sampleType('main p, article p, p') || {
      fontFamily: bodyStyle.fontFamily.split(',').slice(0, 3).map((s) => s.trim()).join(', '),
      fontSizePx: Math.round((parseFloat(bodyStyle.fontSize) || 16) * 10) / 10,
      fontWeight: parseInt(bodyStyle.fontWeight, 10) || 400,
      lineHeight: bodyStyle.lineHeight === 'normal' ? 1.4 : Math.round((parseFloat(bodyStyle.lineHeight) / (parseFloat(bodyStyle.fontSize) || 16)) * 100) / 100,
    };
    const mono = sampleType('code, pre, kbd');

    const headerEl = document.querySelector('header, nav');
    const headerHeightPx = headerEl && isVisible(headerEl) ? Math.round(headerEl.getBoundingClientRect().height) : null;
    const mainEl = document.querySelector('main, .container, .wrap') || document.body;
    const mainWidthPx = Math.round(mainEl.getBoundingClientRect().width);
    const docHeightPx = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);

    const heroMedia = [];
    for (const m of document.querySelectorAll('img, svg, canvas, video')) {
      if (!isVisible(m)) continue;
      const r = m.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0 && r.width >= 160 && r.height >= 120) {
        heroMedia.push({ tag: m.tagName.toLowerCase(), width: Math.round(r.width), height: Math.round(r.height) });
      }
    }

    return {
      mode: 'web',
      title: document.title || '',
      themeTone: bgLum < 0.45 ? 'dark' : 'light',
      palette: {
        canvasBg: toHex(bgParsed.r, bgParsed.g, bgParsed.b),
        primaryInk: toHex(inkParsed.r, inkParsed.g, inkParsed.b),
        dominantSurfaces,
        accentCandidates,
      },
      typography: {
        h1,
        h2,
        body,
        mono,
        h1ToBodyRatio: h1 && body?.fontSizePx ? Math.round((h1.fontSizePx / body.fontSizePx) * 100) / 100 : null,
      },
      layout: {
        viewport: { width: window.innerWidth, height: window.innerHeight },
        headerHeightPx,
        mainWidthPx,
        docHeightPx,
        approxScreens: Math.round((docHeightPx / window.innerHeight) * 10) / 10,
        heroVisualAssets: heroMedia.slice(0, 6),
      },
    };
  })()`;
}

function buildImageSamplerExpr(dataUrl) {
  return `(async () => {
    const img = new Image();
    img.src = ${JSON.stringify(dataUrl)};
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Image decode failed')); });
    const natW = img.naturalWidth, natH = img.naturalHeight;
    const scale = Math.min(1, 180 / Math.max(natW, natH));
    const sw = Math.max(16, Math.round(natW * scale));
    const sh = Math.max(16, Math.round(natH * scale));
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, sw, sh);
    const { data } = ctx.getImageData(0, 0, sw, sh);

    const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
    const samplePx = (x, y) => {
      const idx = (Math.min(sh - 1, Math.max(0, y)) * sw + Math.min(sw - 1, Math.max(0, x))) * 4;
      return { r: data[idx], g: data[idx + 1], b: data[idx + 2], a: data[idx + 3] };
    };
    const corners = [samplePx(2, 2), samplePx(sw - 3, 2), samplePx(2, sh - 3), samplePx(sw - 3, sh - 3)];
    const cornerAvg = {
      r: corners.reduce((s, p) => s + p.r, 0) / 4,
      g: corners.reduce((s, p) => s + p.g, 0) / 4,
      b: corners.reduce((s, p) => s + p.b, 0) / 4,
    };

    const buckets = new Map();
    const accentBuckets = new Map();
    let lumSum = 0, totalPx = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      totalPx++;
      lumSum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const qr = Math.round(r / 16) * 16;
      const qg = Math.round(g / 16) * 16;
      const qb = Math.round(b / 16) * 16;
      const k = qr + ',' + qg + ',' + qb;
      const cur = buckets.get(k) || { r: 0, g: 0, b: 0, n: 0 };
      cur.r += r; cur.g += g; cur.b += b; cur.n++;
      buckets.set(k, cur);
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (sat >= 48) {
        const ac = accentBuckets.get(k) || { r: 0, g: 0, b: 0, n: 0 };
        ac.r += r; ac.g += g; ac.b += b; ac.n++;
        accentBuckets.set(k, ac);
      }
    }
    const dominantColors = Array.from(buckets.values())
      .sort((a, b) => b.n - a.n)
      .slice(0, 6)
      .map((x) => ({ hex: toHex(x.r / x.n, x.g / x.n, x.b / x.n), sharePct: Math.round((x.n / (totalPx || 1)) * 1000) / 10 }));
    const accentCandidates = Array.from(accentBuckets.values())
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
      .map((x) => toHex(x.r / x.n, x.g / x.n, x.b / x.n));

    const avgLum = lumSum / (totalPx || 1);
    return {
      mode: 'image',
      dimensions: { width: natW, height: natH, aspectRatio: Math.round((natW / natH) * 100) / 100 },
      themeTone: avgLum < 0.45 ? 'dark' : 'light',
      palette: {
        estimatedEdgeBg: toHex(cornerAvg.r, cornerAvg.g, cornerAvg.b),
        dominantColors,
        accentCandidates,
      },
      guidance: [
        'Use estimatedEdgeBg as seamless backdrop hex if integrating this visual without a card frame.',
        'Reserve accentCandidates to <= 10% of viewport area (primary CTA or peak metric only).',
      ],
    };
  })()`;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  await fs.mkdir(args.out, { recursive: true });
  const isRemote = /^https?:\/\//i.test(args.target);
  const ext = isRemote ? '' : path.extname(args.target).toLowerCase();
  const isImage = !isRemote && IMAGE_EXTS.has(ext);

  const browserPath = await findBrowser(args.chrome);
  const port = await getFreePort();
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ui-craft-ref-'));
  let server = null;
  let proc = null;
  let cdp = null;

  try {
    proc = spawn(browserPath, [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--hide-scrollbars',
      '--mute-audio',
      'about:blank',
    ], { stdio: 'ignore' });

    cdp = await connectCDP(port);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    let profile;
    let shotPath = null;

    if (isImage) {
      const absImg = path.resolve(args.target);
      const buf = await fs.readFile(absImg);
      const mime = MIME_TYPES[ext] || 'image/png';
      const dataUrl = `data:${mime};base64,${buf.toString('base64')}`;
      const res = await cdp.send('Runtime.evaluate', {
        expression: buildImageSamplerExpr(dataUrl),
        awaitPromise: true,
        returnByValue: true,
      });
      if (res.exceptionDetails) {
        throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
      }
      profile = {
        target: absImg,
        sampledAt: new Date().toISOString(),
        ...res.result.value,
      };
    } else {
      let targetUrl = args.target;
      if (!isRemote && !/^file:\/\//i.test(args.target)) {
        const srv = await startLocalServer(args.target);
        targetUrl = srv.url;
        server = srv.server;
      }
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: args.width,
        height: args.height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      const loadDone = new Promise((resolve) => cdp.on('Page.loadEventFired', resolve));
      await cdp.send('Page.navigate', { url: targetUrl });
      await Promise.race([loadDone, new Promise((r) => setTimeout(r, 12000))]);
      await cdp.send('Runtime.evaluate', {
        expression: `(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; })()`,
        awaitPromise: true,
      });
      if (args.waitMs > 0) await new Promise((r) => setTimeout(r, args.waitMs));

      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      shotPath = path.join(args.out, 'ref-desktop.png');
      await fs.writeFile(shotPath, Buffer.from(shot.data, 'base64'));

      const res = await cdp.send('Runtime.evaluate', {
        expression: buildDomSamplerExpr(),
        returnByValue: true,
      });
      if (res.exceptionDetails) {
        throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
      }
      profile = {
        target: args.target,
        sampledAt: new Date().toISOString(),
        screenshot: shotPath,
        ...res.result.value,
      };
    }

    const outJson = path.join(args.out, 'reference-profile.json');
    await fs.writeFile(outJson, JSON.stringify(profile, null, 2), 'utf8');

    console.log(`sample-reference completed (${profile.mode} | ${profile.themeTone})`);
    if (profile.mode === 'web') {
      console.log(`  Canvas: ${profile.palette.canvasBg} | Ink: ${profile.palette.primaryInk} | Accents: ${profile.palette.accentCandidates.join(', ') || 'none'}`);
      console.log(`  Type: H1=${profile.typography.h1?.fontSizePx ?? '—'}px (${profile.typography.h1?.fontFamily ?? '—'}) / Body=${profile.typography.body?.fontSizePx ?? '—'}px | Ratio=${profile.typography.h1ToBodyRatio ?? '—'}x`);
      console.log(`  Layout: header=${profile.layout.headerHeightPx ?? '—'}px, main=${profile.layout.mainWidthPx}px, ~${profile.layout.approxScreens} screens`);
      if (shotPath) console.log(`  Screenshot: ${shotPath}`);
    } else {
      console.log(`  Image: ${profile.dimensions.width}x${profile.dimensions.height} (ratio ${profile.dimensions.aspectRatio}) | EdgeBg=${profile.palette.estimatedEdgeBg}`);
      console.log(`  Top colors: ${profile.palette.dominantColors.map((c) => `${c.hex}(${c.sharePct}%)`).join(', ')}`);
      console.log(`  Accents: ${profile.palette.accentCandidates.join(', ') || 'none'}`);
    }
    console.log(`  Profile JSON: ${outJson}`);
  } finally {
    if (cdp) cdp.close();
    if (proc) { try { proc.kill('SIGKILL'); } catch {} }
    if (server) server.close();
    await fs.rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

run().catch((err) => {
  console.error('sample-reference failed:', err.message);
  process.exit(1);
});
