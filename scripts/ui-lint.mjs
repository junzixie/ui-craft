#!/usr/bin/env node
/**
 * ui-craft v4.6.0: zero-dependency headless Chromium/Edge screenshot & 20-rule anti-AI-slop + Harmonization linter
 * with .ui-craftrc.json / --ignore whitelists, --click interactive state audit, --min-score CI gate,
 * --fix-plan machine-executable repair checklist, and self-contained offline audit-report.html.
 * Requires Node.js 18+ (uses native WebSocket when available, or built-in RFC6455 fallback) and local Chrome/Edge.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const VIEWPORTS = {
  desktop: { width: 1440, height: 900, mobile: false, dpr: 1 },
  mobile: { width: 390, height: 844, mobile: true, dpr: 1 },
};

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
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function printHelp() {
  console.log(`Usage: node ui-lint.mjs <url-or-local-html> [options]
Options:
  --out <dir>              Output directory (default: .ui-craft/lint)
  --sizes <list>           Comma-separated viewports: desktop,mobile (default: desktop,mobile)
  --wait <ms>              Extra settle delay after load & fonts ready (default: 500)
  --full                   Also capture full-page screenshots (*-full.png)
  --diff <report>          Compare against a baseline report.json and output improvement delta
  --ignore <rules>         Comma-separated rule IDs to exempt (e.g. aiPurpleGlow,heavyDisplayNum)
  --allow-brand-purple     Shorthand for --ignore aiPurpleGlow (for legitimate purple brands)
  --config <path>          Explicit .ui-craftrc.json path (auto-discovered upward if omitted)
  --click <selector>       CSS selector to click before auditing (repeatable for multi-step UI state)
  --wait-after-click <ms>  Settle delay after each --click action (default: 350)
  --min-score <0-100>      CI gate: exit with code 2 if craftScore < N
  --fail-on-error          CI gate: exit with code 2 if any runtime error occurs
  --check-file             Also audit local HTML directly over file:/// protocol (catches WebGL/Canvas CORS black screens)
  --check-motion           Capture a second desktop frame (+1100ms) and assert pixel-diff alive motion
  --motion-gap <ms>        Delay between motion check frames in ms (default: 1100)
  --fix-plan               Emit machine-executable fix-plan.json and fix-plan.md in --out directory
  --chrome <path>          Explicit Chrome/Edge executable path
  --help                   Show this help`);
}

function parseArgs(argv) {
  const args = {
    target: '',
    out: path.resolve('.ui-craft/lint'),
    sizes: ['desktop', 'mobile'],
    waitMs: 500,
    full: false,
    diff: '',
    chrome: '',
    ignore: [],
    config: '',
    clicks: [],
    waitAfterClick: 350,
    minScore: null,
    failOnError: false,
    checkFile: false,
    checkMotion: false,
    motionGapMs: 1100,
    fixPlan: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    } else if (a === '--out' && argv[i + 1]) {
      args.out = path.resolve(argv[++i]);
    } else if (a === '--sizes' && argv[i + 1]) {
      args.sizes = argv[++i].split(',').map((s) => s.trim()).filter((s) => VIEWPORTS[s]);
    } else if (a === '--wait' && argv[i + 1]) {
      args.waitMs = Math.max(0, Number(argv[++i]) || 500);
    } else if (a === '--full') {
      args.full = true;
    } else if (a === '--diff' && argv[i + 1]) {
      args.diff = path.resolve(argv[++i]);
    } else if (a === '--ignore' && argv[i + 1]) {
      args.ignore.push(...argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a === '--allow-brand-purple') {
      args.ignore.push('aiPurpleGlow');
    } else if (a === '--config' && argv[i + 1]) {
      args.config = path.resolve(argv[++i]);
    } else if (a === '--click' && argv[i + 1]) {
      args.clicks.push(argv[++i]);
    } else if (a === '--wait-after-click' && argv[i + 1]) {
      args.waitAfterClick = Math.max(0, Number(argv[++i]) || 350);
    } else if (a === '--min-score' && argv[i + 1]) {
      const n = Number(argv[++i]);
      if (Number.isFinite(n)) args.minScore = Math.max(0, Math.min(100, n));
    } else if (a === '--fail-on-error') {
      args.failOnError = true;
    } else if (a === '--check-file') {
      args.checkFile = true;
    } else if (a === '--check-motion') {
      args.checkMotion = true;
    } else if (a === '--motion-gap' && argv[i + 1]) {
      args.motionGapMs = Math.max(250, Number(argv[++i]) || 1100);
    } else if (a === '--fix-plan') {
      args.fixPlan = true;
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
  if (args.sizes.length === 0) args.sizes = ['desktop', 'mobile'];
  return args;
}

async function loadProjectConfig(args) {
  let cfgPath = args.config;
  if (!cfgPath) {
    const startDir = /^https?:\/\//i.test(args.target)
      ? process.cwd()
      : path.dirname(path.resolve(args.target));
    let cur = startDir;
    for (let depth = 0; depth < 5; depth++) {
      const cand = path.join(cur, '.ui-craftrc.json');
      try {
        await fs.access(cand);
        cfgPath = cand;
        break;
      } catch {}
      const parent = path.dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  if (!cfgPath) return { configPath: null, data: {} };
  const raw = await fs.readFile(cfgPath, 'utf8');
  return { configPath: cfgPath, data: JSON.parse(raw) };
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

async function startStaticServerIfLocal(target) {
  if (/^https?:\/\//i.test(target) || /^file:\/\//i.test(target)) {
    return { url: target, server: null };
  }
  const absFile = path.resolve(target);
  const stat = await fs.stat(absFile);
  const rootDir = stat.isDirectory() ? absFile : path.dirname(absFile);
  const entryName = stat.isDirectory() ? 'index.html' : path.basename(absFile);

  const server = http.createServer(async (req, res) => {
    try {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = decodeURIComponent(cleanUrl).replace(/^\/+/, '');
      const filePath = path.resolve(rootDir, rel || entryName);
      if (!filePath.startsWith(rootDir)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      if (req.url === '/favicon.ico') {
        res.writeHead(204).end();
        return;
      }
      res.writeHead(404).end('Not found');
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}/${encodeURIComponent(entryName)}`,
    server,
  };
}

const RULE_FIX_HINTS = {
  horizontalOverflow: 'Check fixed-width children, negative margins, or unclipped decorative elements; apply max-width: 100% and box-sizing: border-box.',
  headerVerticalClip: 'Replace fixed height (e.g. height: 56px) on header/topbar with min-height + height: auto + flex-wrap: wrap, and add white-space: nowrap to nav links so items do not wrap vertically out of the viewport.',
  lowContrast: 'Darken foreground text or adjust background to achieve WCAG AA contrast >= 4.5:1 (>= 3:1 for large headings).',
  tinyText: 'Raise font-size to >= 11px (prefer 12px for labels/captions, 14-15px for body copy).',
  tightLineHeight: 'Set unitless line-height >= 1.5 for Chinese body copy and >= 1.25 for multiline headings/filter rows.',
  mobileInputZoom: 'Set input/select/textarea font-size >= 16px on mobile viewports to prevent iOS Safari auto-zoom.',
  mobileSmallInput: 'Set input/select/textarea font-size >= 16px on mobile viewports to prevent iOS Safari auto-zoom.',
  stuckInvisible: 'Ensure above-the-fold hero elements render at opacity: 1 initially instead of waiting for IntersectionObserver.',
  excessiveBordersOrShadows: 'Group content with 8px spacing rhythm and subtle surface contrast instead of wrapping every card in borders/shadows.',
  aiIconSlop: 'Replace repetitive colored-circle icon cards with real UI slices, typography hierarchy, or structured spec lists.',
  decoIconCircles: 'Replace repetitive colored-circle icon cards with real UI slices, typography hierarchy, or structured spec lists.',
  aiStatusSlop: 'Remove decorative status dot pills; reserve colored dots strictly for real live system status.',
  kpiWeightOveruse: 'Reduce large KPI number font-weight to 400-500 and rely on font-size + tabular-nums for hierarchy.',
  heavyDisplayNum: 'Reduce large KPI number font-weight to 400-500 and rely on font-size + tabular-nums for hierarchy.',
  heavyWeightOveruse: 'Set body/list font-weight to 400 and secondary headings to 500 instead of 600-700 everywhere.',
  bilingualLeakage: 'Remove decorative filler English sentences on Chinese pages; keep only real product names, technical terms, or code.',
  aiClicheCopy: 'Replace empty AI buzzwords and unverified vanity metrics (e.g. 赋能未来 / 10,000+ 企业信赖 / Lorem ipsum) with concrete product facts and verifiable numbers.',
  aiPurpleGlow: 'Eliminate generic AI indigo/violet/magenta gradient backdrops and blurred neon orbs; anchor the palette to one concrete material worldview.',
  brokenMedia: 'Fix broken <img> URLs (naturalWidth === 0) and apply object-fit: cover/contain to prevent severe aspect-ratio distortion.',
  smallTouchTarget: 'Enlarge interactive mobile buttons/controls beyond WCAG 2.2 minimum (24px) to at least 36x36px (ideally 44x44px) to prevent accidental taps.',
  a11yBasics: 'Add alt attributes to visible <img> elements, aria-label/title to icon-only buttons, and maintain exactly one visible <h1> per page.',
  missingFocusRing: 'Do not strip :focus outlines globally without providing a high-contrast :focus-visible keyboard ring.',
  headingHierarchyInversion: 'Keep the primary hero <h1> as the largest heading on the page; scale section <h2>/<h3> strictly below <h1>.',
  radiusChaos: 'Harmonize border-radius across assembled blocks to at most 2 non-pill radius families (one for panels/cards, one for controls/buttons).',
  staticHeroMotion: 'Ensure the hero WebGL/Canvas/Three.js engine advances continuously from frame 1 without being paused or blocked.',
};

const RULE_FIX_SPECS = {
  horizontalOverflow: {
    title: '横向溢出 (Horizontal Overflow)',
    actions: [
      '为所有容器启用 `*, *::before, *::after { box-sizing: border-box; }`，并给媒体与宽块补齐 `max-width: 100%`。',
      '排查样本元素中的固定像素宽度（`width`/`min-width`）或负 margin，改用 `min(100%, ...)` 或 `minmax(0, 1fr)`。',
      '宽表格外层包裹 `overflow-x: auto`，避免把整页 `html/body` 撑出视口。',
    ],
    threshold: 'document.documentElement.scrollWidth <= window.innerWidth + 2',
  },
  headerVerticalClip: {
    title: '顶栏纵向削字裁切 (Header Vertical Clip)',
    actions: [
      '将顶栏固定 `height` 改为 `min-height` + `height: auto`，允许窄屏 `flex-wrap: wrap`。',
      '为导航项 `a, button` 增加 `white-space: nowrap`，避免单个菜单项纵向折行顶出顶栏边界。',
    ],
    threshold: 'All top header nav/link/button rects within top >= -2px, bottom <= header.bottom + 6px, right <= viewportWidth + 4px',
  },
  lowContrast: {
    title: '文本对比度不足 (Low Contrast)',
    actions: [
      '加深浅底上的正文/辅助文字颜色（如改用 `#4e4c47` / `#141416`），或提亮深底上的辅助文字（如 `#98a3b3` / `#f1f4f8`）。',
      '若文字叠加在背景图或渐变之上，在文字容器后加一层平滑暗化/纯化遮罩确保可读性。',
    ],
    threshold: 'WCAG AA contrast >= 4.5:1 for normal text, >= 3.0:1 for large text (>= 24px or >= 18.66px bold)',
  },
  tinyText: {
    title: '字号过小 (< 11px)',
    actions: [
      '将样本元素的 `font-size` 提升至 `>= 11px`（标签/眉标建议 `12px`，正文建议 `14px–16px`）。',
    ],
    threshold: 'All visible non-sup/sub text nodes font-size >= 11px',
  },
  tightLineHeight: {
    title: '多行行高过紧 (Tight Line-Height)',
    actions: [
      '将多行中文段落的无单位 `line-height` 调整为 `1.5–1.7`，英文长段落调整为 `>= 1.4`。',
    ],
    threshold: 'Multiline blocks line-height >= 1.4 (CJK) / >= 1.3 (non-CJK)',
  },
  mobileInputZoom: {
    title: '手机输入框字号过小 (< 16px)',
    actions: [
      '在移动端视口下将 `input, textarea, select` 的 `font-size` 设为 `>= 16px`，防止 iOS Safari 聚焦自动缩放。',
    ],
    threshold: 'Mobile visible text inputs font-size >= 16px',
  },
  mobileSmallInput: {
    title: '手机输入框字号过小 (< 16px)',
    actions: [
      '在移动端视口下将 `input, textarea, select` 的 `font-size` 设为 `>= 16px`，防止 iOS Safari 聚焦自动缩放。',
    ],
    threshold: 'Mobile visible text inputs font-size >= 16px',
  },
  stuckInvisible: {
    title: '首屏元素透明卡死 (Stuck Invisible)',
    actions: [
      '确保首屏可见元素初始渲染即为 `opacity: 1`，不要依赖滚动后才触发的 `IntersectionObserver` 才显示首屏内容。',
      '若使用入场动画，增加首屏立即激活或 `prefers-reduced-motion` 兜底逻辑。',
    ],
    threshold: '0 above-the-fold meaningful elements remaining at opacity: 0 after load',
  },
  excessiveBordersOrShadows: {
    title: '边框/阴影盒子堆砌与套娃卡片 (Excessive Borders/Shadows)',
    actions: [
      '移除重复卡片外边框与重阴影，改用微妙色面差（如 `#F5F3EE` vs `#FFFFFF`）、1px 单边发丝线或留白网格分组。',
      '禁止边框盒子内再嵌套 >= 2 个带边框/阴影子卡片。',
    ],
    threshold: 'Bordered/shadowed boxes in viewport <= 3 AND nested bordered parent boxes == 0',
  },
  aiIconSlop: {
    title: '彩底圆圈图标堆砌 (Decorative Icon Circles)',
    actions: [
      '删除重复的彩底圆角小图标块，改用真实界面切片、参数表格、排印编号或克制单色发丝线列表。',
    ],
    threshold: 'Decorative colored icon circles in viewport < 3',
  },
  decoIconCircles: {
    title: '彩底圆圈图标堆砌 (Decorative Icon Circles)',
    actions: [
      '删除重复的彩底圆角小图标块，改用真实界面切片、参数表格、排印编号或克制单色发丝线列表。',
    ],
    threshold: 'Decorative colored icon circles in viewport < 3',
  },
  aiStatusSlop: {
    title: '装饰性状态圆点/胶囊堆砌 (AI Status Slop)',
    actions: [
      '移除纯装饰用的彩色圆点与状态胶囊标签（`span`/`div` 圆角胶囊），仅在真实实时系统遥测状态处保留必要标识。',
    ],
    threshold: 'Decorative status dots/pills in viewport < 2',
  },
  kpiWeightOveruse: {
    title: '大号数字字重过重 (Heavy Display Numbers)',
    actions: [
      '将 `>= 24px` 的 KPI 数字 `font-weight` 降至 `400` 或 `500`，并启用 `font-variant-numeric: tabular-nums`。',
    ],
    threshold: 'Visible >= 24px numeric KPIs with font-weight >= 600 count < 3',
  },
  heavyDisplayNum: {
    title: '大号数字字重过重 (Heavy Display Numbers)',
    actions: [
      '将 `>= 24px` 的 KPI 数字 `font-weight` 降至 `400` 或 `500`，并启用 `font-variant-numeric: tabular-nums`。',
    ],
    threshold: 'Visible >= 24px numeric KPIs with font-weight >= 600 count < 3',
  },
  heavyWeightOveruse: {
    title: '正文粗字重滥用 (Heavy Weight Overuse)',
    actions: [
      '将正文与列表项 `font-weight` 统一收敛至 `400`，仅少量次级强调使用 `500`，取消大面积 `600/700` 加粗。',
    ],
    threshold: 'Non-heading text share with font-weight >= 600 < 35% AND >= 500 < 75%',
  },
  bilingualLeakage: {
    title: '中文页夹杂装饰性英文整句 (Bilingual Leakage)',
    actions: [
      '删除中文段落与卡片中的装饰性英文整句，只保留真实产品名、专业术语或代码标识。',
    ],
    threshold: '0 decorative multi-word English filler sentences inside body copy on Chinese pages',
  },
  aiClicheCopy: {
    title: 'AI 空洞口号与虚假背书数字 (AI Cliché Copy)',
    actions: [
      '删掉「赋能未来 / 一站式智能解决方案 / 10,000+ 企业信赖 / Lorem ipsum」等套话，替换为可验证的真实产品功能与客观参数。',
    ],
    threshold: '0 matches against AI cliché & vanity metric patterns',
  },
  aiPurpleGlow: {
    title: 'AI 紫蓝/粉紫渐变光晕 (AI Purple Glow)',
    actions: [
      '移除紫色/蓝紫/粉紫渐变背景与大半径 `blur(>=28px)` 霓虹光球，回归单材质克制色板（若确为紫色品牌色，可在 `.ui-craftrc.json` 显式豁免）。',
    ],
    threshold: '0 generic violet/indigo/magenta gradients or neon blur orbs in viewport',
  },
  brokenMedia: {
    title: '破图或图片严重拉伸变形 (Broken Media)',
    actions: [
      '修复失效图片路径确保 `naturalWidth > 0`，并为定高/定比 `<img>` 补上 `object-fit: cover` 或 `object-fit: contain`。',
    ],
    threshold: '0 visible <img> with naturalWidth === 0 and 0 images with aspect distortion >= 1.6x under object-fit: fill',
  },
  smallTouchTarget: {
    title: '移动端触控热区过小 (Small Touch Target)',
    actions: [
      '将移动端可点击按钮/控件尺寸扩大至 `min-width: 36px; min-height: 36px`（推荐 `44x44px`），避免误触。',
    ],
    threshold: 'Mobile interactive controls >= 24x24px WCAG 2.2 floor (recommended >= 44x44px)',
  },
  a11yBasics: {
    title: '基础无障碍与标题语义缺失 (A11y Basics)',
    actions: [
      '为所有可见非装饰 `<img>` 补全语义化 `alt` 属性（装饰图加 `alt=""` 或 `aria-hidden="true"`）。',
      '为纯图标按钮/链接补充 `aria-label` 或 `title`；确保全页恰好存在 1 个可见主标题 `<h1>`。',
    ],
    threshold: 'All visible non-decorative imgs have alt; all icon-only controls labeled; visible <h1> count === 1',
  },
  missingFocusRing: {
    title: '键盘焦点轮廓被暴力清除 (Missing Focus Ring)',
    actions: [
      '删除全局 `:focus { outline: none }` 或配齐高对比度 `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`。',
    ],
    threshold: 'No blanket :focus outline removal without a :focus-visible replacement rule',
  },
  headingHierarchyInversion: {
    title: '字阶倒挂 (Heading Hierarchy Inversion)',
    actions: [
      '放大首屏主标题 `<h1>` 或调小折下 `<h2>`/`<h3>`，确保任意分区标题不大于 `<h1>` 字号。',
    ],
    threshold: 'All visible desktop h2/h3 font-size <= h1 font-size * 1.05',
  },
  radiusChaos: {
    title: '圆角体系失控 (Radius Chaos)',
    actions: [
      '将全页非胶囊圆角收敛为统一 CSS Token（如 `--radius-panel: 8px; --radius-control: 4px;`），至多保留 2 组圆角家族。',
    ],
    threshold: 'Distinct non-pill border-radius families across visible blocks < 5 (recommended <= 2)',
  },
  staticHeroMotion: {
    title: '首屏动效未运行 (Static Hero Motion)',
    actions: [
      '检查首屏 `requestAnimationFrame` / Three.js / WebGL2 渲染循环是否在第 1 帧即启动且未被阻塞，确保相邻两帧像素存在真实变化。',
    ],
    threshold: 'Desktop screenshot SHA256 at T1 !== SHA256 at T2 (+motionGapMs)',
  },
  runtimeError: {
    title: '页面运行时报错 / 资源 404 (Runtime Error)',
    actions: [
      '修复控制台报错、未捕获异常或缺失本地静态资源路径，确保所有脚本与媒体 200 加载。',
    ],
    threshold: 'totalRuntimeErrors === 0',
  },
  fileProtocolError: {
    title: 'file:/// 本地双击打开报错 (File Protocol Error)',
    actions: [
      '将本地 WebGL/Canvas 纹理图片内联为同目录 `assets/textures.js`（Base64 Data URL），避免 `file:///` 协议下触发 CORS `SecurityError` 或黑屏。',
      '离线化外部 JS 依赖至 `assets/vendor/`，确保无本地 HTTP 服务也可正常渲染与动画。',
    ],
    threshold: 'fileProtocolCheck.ok === true (0 errors and motionAlive !== false)',
  },
};

function buildFixPlan(report) {
  const byRule = new Map();
  const upsert = (rule, severity, viewport, message, samples = []) => {
    const spec = RULE_FIX_SPECS[rule] || {
      title: rule,
      actions: [RULE_FIX_HINTS[rule] || '检查对应 DOM/CSS 属性并按 ui-craft 审美宪法修正。'],
      threshold: '0 triggered issues for this rule',
    };
    if (!byRule.has(rule)) {
      byRule.set(rule, {
        rule,
        title: spec.title,
        severity: severity === 'error' ? 'error' : 'warn',
        priority: severity === 'error' ? 'P0' : 'P1',
        affectedViewports: [],
        observed: [],
        samples: [],
        fixActions: [...spec.actions],
        acceptanceThreshold: spec.threshold,
      });
    }
    const item = byRule.get(rule);
    if (severity === 'error') {
      item.severity = 'error';
      item.priority = 'P0';
    }
    if (viewport && !item.affectedViewports.includes(viewport)) {
      item.affectedViewports.push(viewport);
    }
    if (message && !item.observed.includes(message)) {
      item.observed.push(message);
    }
    for (const s of samples || []) {
      const str = String(s);
      if (str && !item.samples.includes(str) && item.samples.length < 10) {
        item.samples.push(str);
      }
    }
  };

  for (const [vp, info] of Object.entries(report.viewports || {})) {
    for (const iss of info.issues || []) {
      upsert(iss.rule, iss.severity || 'warn', vp, iss.message, iss.samples || []);
    }
    if ((info.runtimeErrors || []).length > 0) {
      const errSamples = info.runtimeErrors.map((e) => `[${e.type}] ${e.text || e.url || JSON.stringify(e)}`);
      upsert('runtimeError', 'error', vp, `${info.runtimeErrors.length} runtime/network error(s) detected on ${vp}`, errSamples);
    }
  }

  if (report.fileProtocolCheck && !report.fileProtocolCheck.ok) {
    const f = report.fileProtocolCheck;
    const fSamples = (f.errors || []).map((e) => `[${e.type}] ${e.text || e.url || JSON.stringify(e)}`);
    if (f.motionAlive === false) fSamples.push('file:/// motionAlive=false');
    upsert('fileProtocolError', 'error', 'fileProtocol', `file:/// check failed (${(f.errors || []).length} error(s))`, fSamples);
  }

  const items = [...byRule.values()].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority.localeCompare(b.priority);
    return a.rule.localeCompare(b.rule);
  });

  return {
    schemaVersion: '1.0',
    generatedAt: report.timestamp,
    target: report.target,
    craftScore: report.craftScore,
    craftGrade: report.craftGrade,
    status: items.length === 0 ? 'clean' : 'needs_fix',
    itemCount: items.length,
    summary: {
      p0Errors: items.filter((i) => i.priority === 'P0').length,
      p1Warnings: items.filter((i) => i.priority === 'P1').length,
      totalLintIssues: report.totalLintIssues,
      totalRuntimeErrors: report.totalRuntimeErrors,
    },
    items,
  };
}

function buildFixPlanMarkdown(plan) {
  const lines = [
    `# UI-Craft 机器可执行修复清单（Fix Plan）`,
    '',
    `- **目标页面**：\`${plan.target}\``,
    `- **体检得分**：\`${plan.craftScore}/100 (${plan.craftGrade})\` · 状态：\`${plan.status}\``,
    `- **待修项统计**：共 \`${plan.itemCount}\` 条（P0 阻断错误 \`${plan.summary.p0Errors}\` 条，P1 告警 \`${plan.summary.p1Warnings}\` 条）`,
    `- **生成时间**：${plan.generatedAt}`,
    '',
  ];
  if (plan.items.length === 0) {
    lines.push('> ✓ 当前页面已达到 0 告警、0 运行报错，无需修复。');
    lines.push('');
    return lines.join('\n');
  }
  lines.push('---', '');
  plan.items.forEach((item, idx) => {
    lines.push(`## ${idx + 1}. [${item.priority} · ${item.severity.toUpperCase()}] \`${item.rule}\` — ${item.title}`);
    lines.push(`- **受影响视口**：${item.affectedViewports.join(', ')}`);
    lines.push(`- **实测问题**：${item.observed.join(' | ')}`);
    if (item.samples.length) {
      lines.push(`- **样本元素 / 观测值**：`);
      for (const s of item.samples) lines.push(`  - \`${s}\``);
    }
    lines.push(`- **精准 CSS / HTML 修复动作**：`);
    for (const act of item.fixActions) lines.push(`  1. ${act}`);
    lines.push(`- **验收阈值**：\`${item.acceptanceThreshold}\``);
    lines.push('');
  });
  return lines.join('\n');
}

function buildFixPromptText(report, plan) {
  const targetStr = String(report.target || '');
  const baselineHint = report.diff?.baselinePath || '.ui-craft/lint/report.json';
  const lines = [
    `请作为资深前端工程与界面高定专家，严格按照以下 ui-craft v4.6.0 实机体检修复清单逐项修改目标页面。`,
    `硬性约束：只修复列出的视觉、排版、无障碍与运行时缺陷，绝不破坏既有业务逻辑、API、表单状态与路由，严禁通过 --ignore 豁免或降低体检阈值敷衍过关。`,
    '',
    `## 体检概览`,
    `- 目标页面：${targetStr}`,
    `- 当前得分：${report.craftScore}/100 (${report.craftGrade})`,
    `- 问题统计：${report.totalLintIssues} 项体检告警 · ${report.totalRuntimeErrors} 个运行报错（P0 阻断 ${plan.summary.p0Errors} 条 / P1 告警 ${plan.summary.p1Warnings} 条）`,
    '',
  ];

  if (plan.items.length === 0) {
    lines.push('## 当前状态');
    lines.push('当前页面已达成 100/100 (S)、0 项体检告警、0 运行报错，无需修复。如需进一步视觉打磨，请先留存当前 report.json 作为 --diff 基线再迭代。');
    lines.push('');
  } else {
    lines.push('## 逐项精准修复指令');
    lines.push('');
    plan.items.forEach((item, idx) => {
      lines.push(`### ${idx + 1}. [${item.priority} · ${item.severity.toUpperCase()}] ${item.rule} — ${item.title}`);
      lines.push(`- 受影响视口：${item.affectedViewports.join(', ')}`);
      lines.push(`- 实测现象：${item.observed.join(' | ')}`);
      if (item.samples.length) {
        lines.push(`- 实测元素 / 样本：`);
        for (const s of item.samples) lines.push(`  - ${s}`);
      }
      lines.push(`- 修复动作：`);
      item.fixActions.forEach((act, aIdx) => {
        lines.push(`  ${aIdx + 1}. ${act}`);
      });
      lines.push(`- 验收阈值：${item.acceptanceThreshold}`);
      lines.push('');
    });
  }

  lines.push('## 修复完成后必跑实机复检命令');
  lines.push(`node ui-lint.mjs "${targetStr}" --out .ui-craft/lint-after --diff "${baselineHint}" --fix-plan --min-score 100 --fail-on-error`);
  lines.push('验收要求：复检必须输出 100/100 (S)、0 项告警、0 运行报错，并在生成的 audit-report.html 中核对改造前后拖拽对比图。');
  return lines.join('\n');
}

function computeCraftScore(rep) {
  let penalty = 0;
  for (const info of Object.values(rep.viewports || {})) {
    for (const iss of info.issues || []) {
      penalty += iss.severity === 'error' ? 14 : 8;
    }
    penalty += (info.runtimeErrors || []).length * 12;
  }
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade = score >= 95 ? 'S' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : 'D';
  return { score, grade };
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildAuditHtml(report, shotBase64Map, baselineShotBase64Map = {}, opts = {}) {
  const gradeColor = {
    S: '#15803d',
    A: '#1d4ed8',
    B: '#b45309',
    C: '#c2410c',
    D: '#b91c1c',
  }[report.craftGrade] || '#111827';

  const fixPlan = opts.fixPlan || buildFixPlan(report);
  const showFixPrompt = Boolean(opts.forceFixPlan) || report.craftScore < 100 || fixPlan.itemCount > 0;
  const fixPromptText = showFixPrompt ? buildFixPromptText(report, fixPlan) : '';
  const baseVpIssues = opts.baselineViewportIssues || {};

  const diffBanner = report.diff ? (() => {
    const d = report.diff;
    const scoreDelta = typeof d.scoreDelta === 'number' ? d.scoreDelta : 0;
    const signScore = scoreDelta >= 0 ? `+${scoreDelta}` : `${scoreDelta}`;
    const signIss = d.issueDelta > 0 ? `+${d.issueDelta}` : `${d.issueDelta}`;
    return `
      <section class="diff-strip" aria-label="改造前后得分对比">
        <div>
          <div class="k">改造前后评分跃升（--diff 实证）</div>
          <div class="v">${d.baselineScore ?? '—'} (${escHtml(d.baselineGrade || '—')}) → <strong style="color:${gradeColor}">${report.craftScore} (${escHtml(report.craftGrade)})</strong> <span class="delta">${signScore} 分</span></div>
        </div>
        <div>
          <div class="k">20 项体检告警变化</div>
          <div class="v">${d.baselineIssues} → ${d.currentIssues} <span class="delta">(${signIss})</span></div>
        </div>
        <div>
          <div class="k">已清零规则（${(d.resolved || []).length}）</div>
          <div class="resolved-list">${(d.resolved || []).length ? escHtml(d.resolved.join(', ')) : '无新增清零项'}</div>
        </div>
      </section>
    `;
  })() : '';

  const fixPromptBanner = showFixPrompt ? `
      <section class="fix-panel ${fixPlan.itemCount === 0 ? 'is-clean' : ''}" aria-label="一键复制完整 AI 修复 Prompt">
        <div class="fix-panel-head">
          <div>
            <div class="k">AI 精准修复工作流 · 可直接粘贴进 Cursor / Claude Code / Antigravity</div>
            <div class="fix-panel-title">${fixPlan.itemCount > 0
              ? `检测到 ${fixPlan.itemCount} 类待修复项（P0 阻断 ${fixPlan.summary.p0Errors} 条 · P1 告警 ${fixPlan.summary.p1Warnings} 条）`
              : '当前页面已达成 100/S 零告警（--fix-plan 复核指令就绪）'}</div>
            ${fixPlan.itemCount > 0 ? `<div class="fix-rule-tags">${fixPlan.items.map((it) => `<code>${escHtml(it.priority)}:${escHtml(it.rule)}</code>`).join('')}</div>` : ''}
          </div>
          <div class="fix-actions">
            <button type="button" class="btn-fix-toggle" id="btn-toggle-fix-prompt" aria-expanded="${fixPlan.itemCount > 0 ? 'false' : 'false'}" aria-controls="fix-prompt-body">展开 Prompt 明细</button>
            <button type="button" class="btn-fix-copy" id="btn-copy-fix-prompt">一键复制完整 AI 修复 Prompt</button>
          </div>
        </div>
        <div class="fix-copy-status" id="copy-fix-status" role="status" aria-live="polite"></div>
        <div class="fix-prompt-body" id="fix-prompt-body" hidden>
          <pre class="fix-prompt-pre" id="fix-prompt-pre">${escHtml(fixPromptText)}</pre>
        </div>
      </section>
  ` : '';

  const vpSections = Object.entries(report.viewports || {}).map(([size, info]) => {
    const b64 = shotBase64Map[size] || '';
    const baseB64 = baselineShotBase64Map[size] || '';
    const thumbB64 = size === 'desktop' ? (shotBase64Map.thumb480 || '') : '';
    const hasCompare = Boolean(report.diff && b64 && baseB64);
    const baseScoreText = report.diff && report.diff.baselineScore !== undefined ? `${report.diff.baselineScore} 分` : '基线';
    const baseVpIssCount = typeof baseVpIssues[size] === 'number' ? ` · ${baseVpIssues[size]} 告警` : '';

    const shotBlock = hasCompare
      ? `<div class="shot-card compare-card">
           <div class="compare-head">
             <span class="k">Before / After 实机拖拽对比（拖动滑块或按 ← / → 键逐像素核查）</span>
             <span class="compare-pct" data-pos-readout>50%</span>
           </div>
           <div class="compare-stage ${size === 'mobile' ? 'is-mobile' : ''}" style="aspect-ratio:${info.width} / ${info.height}" data-pos="50" tabindex="0" role="slider" aria-label="${escHtml(size)} 改造前后实机对比滑块" aria-valuemin="5" aria-valuemax="95" aria-valuenow="50">
             <img class="compare-img" src="data:image/png;base64,${b64}" alt="${escHtml(size)} 改造后实机截图">
             <div class="compare-before-wrap">
               <img class="compare-img" src="data:image/png;base64,${baseB64}" alt="${escHtml(size)} 改造前基线截图">
             </div>
             <span class="stage-label left">改造前（基线 ${escHtml(baseScoreText)}${escHtml(baseVpIssCount)}）</span>
             <span class="stage-label right">改造后（当前 ${report.craftScore} 分 · ${info.issues.length} 告警）</span>
             <div class="split-line"><div class="split-knob" aria-hidden="true">↔</div></div>
           </div>
         </div>`
      : `<div class="shot-card">
           ${b64 ? `<img src="data:image/png;base64,${b64}" alt="${escHtml(size)} 实机截图">` : '<div class="empty">无截图</div>'}
         </div>`;

    const issueHtml = (info.issues || []).length
      ? `<ul class="issue-list">${info.issues.map((iss) => `
          <li class="issue-item">
            <div class="issue-head">
              <span class="sev sev-${escHtml(iss.severity || 'warn')}">${escHtml((iss.severity || 'warn').toUpperCase())}</span>
              <code class="rule-id">${escHtml(iss.rule)}</code>
              <span class="issue-msg">${escHtml(iss.message)}</span>
            </div>
            ${(iss.samples || []).length ? `<div class="issue-samples">${iss.samples.map((s) => `<code>${escHtml(s)}</code>`).join('')}</div>` : ''}
            ${iss.fixHint ? `<div class="issue-fix">修复建议：${escHtml(iss.fixHint)}</div>` : ''}
          </li>`).join('')}</ul>`
      : `<div class="clean-pass">✓ 当前视口 20 项反 AI 味与整页和谐度规则全部 0 告警通过</div>`;

    const errHtml = (info.runtimeErrors || []).length
      ? `<div class="err-box"><strong>运行时报错 (${info.runtimeErrors.length})：</strong>${info.runtimeErrors.map((e) => `<code>${escHtml(e.text || e.url || JSON.stringify(e))}</code>`).join(' ')}</div>`
      : '';

    return `
      <section class="vp-section">
        <div class="vp-head">
          <h2>${size === 'desktop' ? '桌面视口' : '手机视口'} · ${info.width}×${info.height}</h2>
          <span class="vp-stat">${info.issues.length} 项告警 · ${(info.runtimeErrors || []).length} 运行报错</span>
        </div>
        <div class="vp-grid ${thumbB64 ? 'has-thumb' : ''}">
          ${shotBlock}
          ${thumbB64 ? `
          <div class="thumb-card">
            <div class="k">3 秒一眼缩略图（480×300 · 测排版与焦点层级）</div>
            <img src="data:image/png;base64,${thumbB64}" alt="480x300 缩略图">
          </div>` : ''}
        </div>
        ${errHtml}
        ${issueHtml}
      </section>
    `;
  }).join('\n');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ui-craft v4.6.0 实机体检报告 · ${report.craftScore} 分 (${escHtml(report.craftGrade)})</title>
<style>
  :root{--bg:#f6f7f9;--surface:#ffffff;--ink:#111827;--muted:#4b5563;--line:#e5e7eb;--accent:#1d4ed8;--accent-hover:#1e40af;--ok:#15803d;--font:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;--mono:ui-monospace,Menlo,Consolas,monospace}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--font);font-size:14px;line-height:1.65}
  .wrap{max-width:1180px;margin:0 auto;padding:28px 24px 64px}
  .top-bar{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:20px;padding-bottom:20px;border-bottom:2px solid var(--ink)}
  .kicker{font-family:var(--mono);font-size:12px;color:var(--accent);margin:0 0 6px}
  h1{margin:0 0 6px;font-size:26px;font-weight:500;line-height:1.3}
  .meta{font-family:var(--mono);font-size:12px;color:var(--muted);word-break:break-all}
  .score-box{display:flex;align-items:baseline;gap:14px;background:var(--surface);padding:14px 20px;border-top:3px solid ${gradeColor}}
  .score-num{font-family:var(--mono);font-variant-numeric:tabular-nums;font-size:40px;font-weight:500;line-height:1;color:${gradeColor}}
  .score-grade{font-family:var(--mono);font-size:20px;font-weight:600;color:${gradeColor}}
  .score-sub{font-size:12px;color:var(--muted)}
  .diff-strip{margin-top:20px;background:var(--surface);padding:16px 20px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;border-left:3px solid var(--accent)}
  .k{font-size:12px;color:var(--muted);margin-bottom:4px}
  .v{font-family:var(--mono);font-size:16px;font-variant-numeric:tabular-nums}
  .delta{color:var(--accent);font-size:13px}
  .resolved-list{font-family:var(--mono);font-size:12px;color:#15803d;word-break:break-word}
  .fix-panel{margin-top:20px;background:var(--surface);padding:18px 20px;border-left:3px solid #d97706}
  .fix-panel.is-clean{border-left-color:var(--ok)}
  .fix-panel-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px}
  .fix-panel-title{font-size:15px;font-weight:600;color:var(--ink)}
  .fix-rule-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .fix-rule-tags code{font-family:var(--mono);font-size:11px;background:var(--bg);padding:2px 7px;color:var(--ink);border-radius:3px}
  .fix-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
  .btn-fix-copy,.btn-fix-toggle{appearance:none;font-family:inherit;font-size:13px;font-weight:500;min-height:36px;padding:7px 14px;border-radius:4px;cursor:pointer}
  .btn-fix-copy{border:0;background:var(--accent);color:#ffffff}
  .btn-fix-copy:hover{background:var(--accent-hover)}
  .btn-fix-copy.copied{background:var(--ok)}
  .btn-fix-toggle{border:1px solid var(--line);background:var(--surface);color:var(--ink)}
  .btn-fix-toggle:hover{background:var(--bg)}
  .btn-fix-copy:focus-visible,.btn-fix-toggle:focus-visible,.compare-stage:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .fix-copy-status{font-family:var(--mono);font-size:12px;color:var(--ok);margin-top:6px;min-height:18px}
  .fix-prompt-body{margin-top:10px}
  .fix-prompt-pre{margin:0;max-height:360px;overflow:auto;background:#111827;color:#e5e7eb;padding:14px 16px;border-radius:4px;font-family:var(--mono);font-size:12px;line-height:1.6;white-space:pre-wrap;word-break:break-word}
  .vp-section{margin-top:30px;padding-top:24px;border-top:1px solid var(--line)}
  .vp-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:14px}
  .vp-head h2{margin:0;font-size:18px;font-weight:500}
  .vp-stat{font-family:var(--mono);font-size:12px;color:var(--muted)}
  .vp-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;margin-bottom:16px}
  .vp-grid.has-thumb{grid-template-columns:minmax(0,1.6fr) minmax(0,0.9fr);align-items:start}
  .shot-card,.thumb-card{background:var(--surface);padding:12px}
  .shot-card img,.thumb-card img{display:block;width:100%;height:auto;border:1px solid var(--line)}
  .compare-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
  .compare-pct{font-family:var(--mono);font-size:12px;color:var(--accent);font-variant-numeric:tabular-nums}
  .compare-stage{position:relative;width:100%;background:#111827;border-radius:6px;overflow:hidden;user-select:none;touch-action:none;cursor:ew-resize;border:1px solid var(--line)}
  .compare-stage.is-mobile{max-width:410px;margin:0 auto}
  .compare-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top center;display:block;pointer-events:none;border:0 !important}
  .compare-before-wrap{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--pos,50%)) 0 0)}
  .split-line{position:absolute;top:0;bottom:0;left:var(--pos,50%);width:2px;background:#ffffff;box-shadow:0 0 0 1px rgba(17,24,39,0.45);transform:translateX(-1px);pointer-events:none}
  .split-knob{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:40px;height:40px;border-radius:50%;background:#111827;color:#ffffff;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:13px}
  .stage-label{position:absolute;top:12px;padding:4px 10px;border-radius:4px;background:rgba(17,24,39,0.86);color:#ffffff;font-size:12px;pointer-events:none;max-width:46%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .stage-label.left{left:12px}
  .stage-label.right{right:12px}
  .clean-pass{background:var(--surface);padding:12px 16px;color:#15803d;font-weight:500;border-left:3px solid #15803d}
  .err-box{background:#fef2f2;color:#991b1b;padding:12px 16px;margin-bottom:12px;border-left:3px solid #b91c1c;font-size:13px}
  .issue-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
  .issue-item{background:var(--surface);padding:14px 16px;border-left:3px solid #d97706}
  .issue-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px}
  .sev{font-family:var(--mono);font-size:11px;padding:2px 6px;border-radius:3px;font-weight:600}
  .sev-error{background:#fee2e2;color:#991b1b}
  .sev-warn{background:#fef3c7;color:#92400e}
  .rule-id{font-family:var(--mono);font-size:12px;color:var(--ink);font-weight:600}
  .issue-msg{color:var(--ink)}
  .issue-samples{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
  .issue-samples code{font-family:var(--mono);font-size:11px;background:var(--bg);padding:3px 7px;color:var(--ink);word-break:break-all}
  .issue-fix{font-size:13px;color:var(--muted)}
  @media (max-width:840px){.diff-strip,.vp-grid.has-thumb{grid-template-columns:1fr}}
</style>
</head>
<body>
  <main class="wrap">
    <header class="top-bar">
      <div>
        <p class="kicker">UI-CRAFT v4.6.0 · REAL BROWSER 20-RULE HARMONIZATION & CRAFT AUDIT</p>
        <h1>前端反 AI 味实机体检报告</h1>
        <div class="meta">目标：${escHtml(report.target)} · 时间：${escHtml(report.timestamp)}${(report.ignoredRules || []).length ? ` · 已豁免规则：${escHtml(report.ignoredRules.join(', '))}` : ''}${(report.clicks || []).length ? ` · 交互前置点击：${escHtml(report.clicks.join(' -> '))}` : ''}</div>
      </div>
      <div class="score-box">
        <span class="score-num">${report.craftScore}</span>
        <div>
          <div class="score-grade">等级 ${escHtml(report.craftGrade)}</div>
          <div class="score-sub">${report.totalLintIssues} 项告警 · ${report.totalRuntimeErrors} 运行报错</div>
        </div>
      </div>
    </header>
    ${diffBanner}
    ${fixPromptBanner}
    ${vpSections}
  </main>
  <script>
    (() => {
      document.querySelectorAll('.compare-stage').forEach((stage) => {
        let dragging = false;
        const readout = stage.closest('.compare-card')?.querySelector('[data-pos-readout]');
        const setPos = (pct) => {
          const clamped = Math.max(5, Math.min(95, pct));
          const rounded = Math.round(clamped);
          stage.style.setProperty('--pos', clamped + '%');
          stage.dataset.pos = String(rounded);
          stage.setAttribute('aria-valuenow', String(rounded));
          if (readout) readout.textContent = rounded + '%';
        };
        const fromClientX = (cx) => {
          const r = stage.getBoundingClientRect();
          if (r.width > 0) setPos(((cx - r.left) / r.width) * 100);
        };
        stage.addEventListener('pointerdown', (e) => {
          dragging = true;
          try { stage.setPointerCapture(e.pointerId); } catch {}
          fromClientX(e.clientX);
        });
        stage.addEventListener('pointermove', (e) => { if (dragging) fromClientX(e.clientX); });
        stage.addEventListener('pointerup', () => { dragging = false; });
        stage.addEventListener('pointercancel', () => { dragging = false; });
        stage.addEventListener('keydown', (e) => {
          const cur = Number(stage.dataset.pos || 50);
          if (e.key === 'ArrowLeft') { e.preventDefault(); setPos(cur - 5); }
          else if (e.key === 'ArrowRight') { e.preventDefault(); setPos(cur + 5); }
          else if (e.key === 'Home') { e.preventDefault(); setPos(5); }
          else if (e.key === 'End') { e.preventDefault(); setPos(95); }
        });
      });

      const copyBtn = document.getElementById('btn-copy-fix-prompt');
      const toggleBtn = document.getElementById('btn-toggle-fix-prompt');
      const bodyEl = document.getElementById('fix-prompt-body');
      const preEl = document.getElementById('fix-prompt-pre');
      const statusEl = document.getElementById('copy-fix-status');

      if (toggleBtn && bodyEl) {
        toggleBtn.addEventListener('click', () => {
          const willOpen = bodyEl.hasAttribute('hidden');
          if (willOpen) {
            bodyEl.removeAttribute('hidden');
            toggleBtn.textContent = '收起 Prompt 明细';
            toggleBtn.setAttribute('aria-expanded', 'true');
          } else {
            bodyEl.setAttribute('hidden', '');
            toggleBtn.textContent = '展开 Prompt 明细';
            toggleBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      async function copyWithFallback(text) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try {
            await navigator.clipboard.writeText(text);
            return true;
          } catch {}
        }
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          ta.style.top = '0';
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          return ok;
        } catch {
          return false;
        }
      }

      if (copyBtn && preEl) {
        let resetTimer = null;
        copyBtn.addEventListener('click', async () => {
          const ok = await copyWithFallback(preEl.textContent || '');
          if (ok) {
            copyBtn.textContent = '✓ 已复制完整修复 Prompt';
            copyBtn.classList.add('copied');
            if (statusEl) statusEl.textContent = '已复制到剪贴板，可直接粘贴给 Cursor / Claude Code / Antigravity 执行修复。';
            clearTimeout(resetTimer);
            resetTimer = setTimeout(() => {
              copyBtn.textContent = '一键复制完整 AI 修复 Prompt';
              copyBtn.classList.remove('copied');
            }, 2400);
          } else {
            if (bodyEl) bodyEl.removeAttribute('hidden');
            if (statusEl) statusEl.textContent = '当前浏览器限制自动复制，已展开下方文本供手动全选复制。';
          }
        });
      }
    })();
  </script>
</body>
</html>`;
}

/** Zero-dependency minimal RFC6455 client for Node.js 18/20 (where global WebSocket is absent) */
class MinimalWS {
  constructor(wsUrl) {
    this._listeners = { open: [], message: [], error: [], close: [] };
    this._buf = Buffer.alloc(0);
    this._upgraded = false;
    this._fragChunks = [];
    this._fragOpcode = 0;

    const u = new URL(wsUrl);
    const port = Number(u.port) || 80;
    const key = crypto.randomBytes(16).toString('base64');
    this._socket = net.createConnection({ host: u.hostname, port }, () => {
      const req = [
        `GET ${u.pathname}${u.search} HTTP/1.1`,
        `Host: ${u.host}`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Key: ${key}`,
        'Sec-WebSocket-Version: 13',
        '',
        '',
      ].join('\r\n');
      this._socket.write(req);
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
    this._parseFrames();
  }

  _parseFrames() {
    while (this._buf.length >= 2) {
      const b0 = this._buf[0];
      const b1 = this._buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (this._buf.length < 4) return;
        len = this._buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this._buf.length < 10) return;
        len = Number(this._buf.readBigUInt64BE(2));
        offset = 10;
      }
      if (masked) offset += 4;
      if (this._buf.length < offset + len) return;

      let payload = this._buf.subarray(offset, offset + len);
      if (masked) {
        const mask = this._buf.subarray(offset - 4, offset);
        const unmasked = Buffer.alloc(len);
        for (let i = 0; i < len; i++) unmasked[i] = payload[i] ^ mask[i & 3];
        payload = unmasked;
      }
      this._buf = this._buf.subarray(offset + len);

      if (opcode === 0x8) {
        this.close();
        return;
      }
      if (opcode === 0x9) {
        this._sendFrame(0xA, payload);
        continue;
      }
      if (opcode === 0xA) continue;
      if (opcode === 0x1 || opcode === 0x2) {
        this._fragOpcode = opcode;
        this._fragChunks = [payload];
      } else if (opcode === 0x0) {
        this._fragChunks.push(payload);
      }
      if (fin && this._fragChunks.length > 0) {
        const full = Buffer.concat(this._fragChunks);
        const op = this._fragOpcode;
        this._fragChunks = [];
        this._emit('message', { data: op === 0x1 ? full.toString('utf8') : full });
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

  send(str) {
    this._sendFrame(0x1, Buffer.from(str, 'utf8'));
  }

  close() {
    try { this._socket.destroy(); } catch {}
  }
}

function createCompatWebSocket(wsUrl) {
  if (typeof globalThis.WebSocket === 'function' && !process.env.UI_LINT_FORCE_RAW_WS) {
    return new globalThis.WebSocket(wsUrl);
  }
  return new MinimalWS(wsUrl);
}

class CDPClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

async function connectCDP(port) {
  const deadline = Date.now() + 12000;
  let wsUrl = '';
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  if (!wsUrl) throw new Error('Timed out waiting for headless browser DevTools endpoint.');

  const ws = createCompatWebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', (e) => reject(new Error(`WebSocket connection failed: ${e.message || 'error'}`)), { once: true });
  });
  return new CDPClient(ws);
}

/** In-page evaluation script implementing the 12 anti-AI-slop rules */
function buildAuditFn(isMobileVp) {
  return `((IS_MOBILE_VP) => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const root = document.documentElement;
  const body = document.body;
  const findings = [];

  function desc(el) {
    if (!el || !el.tagName) return 'unknown';
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\\s+/).filter(Boolean).slice(0, 2) : [];
    if (cls.length) s += '.' + cls.join('.');
    const txt = (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 28);
    return txt ? s + ' ("' + txt + '")' : s;
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0.5 && r.height > 0.5;
  }

  function parseColor(str) {
    if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    const m = str.match(/rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:[,/\\s]+([\\d.]+%?))?\\s*\\)/i);
    if (!m) return null;
    let a = 1;
    if (m[4] !== undefined) {
      a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    }
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a };
  }

  function blendOver(fg, bg) {
    const a = fg.a;
    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      b: fg.b * a + bg.b * (1 - a),
      a: 1,
    };
  }

  function relLum(c) {
    const ch = [c.r, c.g, c.b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrastRatio(c1, c2) {
    const l1 = relLum(c1);
    const l2 = relLum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function getEffectiveBg(el) {
    const chain = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const st = getComputedStyle(cur);
      if (st.backgroundImage && st.backgroundImage !== 'none') return null;
      const tag = cur.tagName.toLowerCase();
      if (tag === 'img' || tag === 'video' || tag === 'canvas' || tag === 'svg') return null;
      const bg = parseColor(st.backgroundColor);
      if (bg && bg.a > 0) chain.push(bg);
      cur = cur.parentElement;
    }
    let acc = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = chain.length - 1; i >= 0; i--) {
      acc = blendOver(chain[i], acc);
    }
    return acc;
  }

  function hasDirectText(el) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.textContent.trim().length > 0) return true;
    }
    return false;
  }

  // 1. horizontalOverflow
  const rootOverflowX = getComputedStyle(root).overflowX;
  const bodyOverflowX = body ? getComputedStyle(body).overflowX : 'visible';
  if (root.scrollWidth > vw + 2 && rootOverflowX !== 'hidden' && rootOverflowX !== 'clip' && bodyOverflowX !== 'hidden' && bodyOverflowX !== 'clip') {
    const culprits = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 2) {
        culprits.push(desc(el) + ' (+' + Math.round(r.right - vw) + 'px)');
        if (culprits.length >= 3) break;
      }
    }
    findings.push({
      rule: 'horizontalOverflow',
      severity: 'error',
      message: 'Page scrollWidth (' + root.scrollWidth + 'px) exceeds viewport (' + vw + 'px)',
      samples: culprits,
    });
  }

  // 1b. headerVerticalClip — detect fixed-height topbars where flex items wrap vertically and get sliced off above top < -2px or below header bottom
  const topHeaders = Array.from(document.querySelectorAll('header, [class*="topbar"], [class*="header"]')).filter((h) => {
    if (!isVisible(h)) return false;
    const hr = h.getBoundingClientRect();
    return hr.top >= -4 && hr.top <= 24 && hr.height > 0 && hr.height <= 96 && hr.width >= vw * 0.7;
  });
  const clippedNavSamples = [];
  for (const hdr of topHeaders) {
    const hr = hdr.getBoundingClientRect();
    for (const item of hdr.querySelectorAll('a, button, nav')) {
      if (!isVisible(item)) continue;
      const ir = item.getBoundingClientRect();
      if (ir.width === 0 || ir.height === 0) continue;
      if (ir.top < -2 || ir.bottom > hr.bottom + 6 || ir.right > vw + 4) {
        clippedNavSamples.push(desc(item) + ' (rect top=' + Math.round(ir.top) + 'px, bottom=' + Math.round(ir.bottom) + 'px vs header ' + Math.round(hr.bottom) + 'px, right=' + Math.round(ir.right) + 'px)');
        if (clippedNavSamples.length >= 3) break;
      }
    }
    if (clippedNavSamples.length >= 3) break;
  }
  if (clippedNavSamples.length > 0) {
    findings.push({
      rule: 'headerVerticalClip',
      severity: 'error',
      message: 'Top header / navbar items are vertically clipped or overflowing fixed-height bar',
      samples: clippedNavSamples,
    });
  }

  const allEls = Array.from(document.querySelectorAll('body *'));
  const lowContrastSamples = [];
  const tinyTextSamples = [];
  const tightLineSamples = [];
  const mobileInputSamples = [];
  const stuckInvisibleSamples = [];
  const boxedInViewport = [];
  const iconCircles = [];
  const statusPills = [];
  const heavyNumbers = [];

  let totalWeightChars = 0;
  let weight600Chars = 0;
  let weight500Chars = 0;
  let weightNodeCount = 0;
  let pageCjkChars = 0;
  let pageTotalChars = 0;
  const bilingualSamples = [];

  for (const el of allEls) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template') continue;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    const opacity = parseFloat(st.opacity);
    const inViewport = r.top < vh && r.bottom > 0 && r.width > 0.5 && r.height > 0.5;
    const directTxt = hasDirectText(el);
    const trimmedText = (el.textContent || '').trim();

    // 6. stuckInvisible
    if (inViewport && r.width >= 20 && r.height >= 16 && opacity === 0 && !el.closest('[aria-hidden="true"], [hidden]')) {
      const meaningful = trimmedText.length > 0 || el.querySelector('img, svg');
      if (meaningful && !/sr-only|visually-hidden/i.test(el.className || '')) {
        stuckInvisibleSamples.push(desc(el));
      }
    }

    if (r.width <= 0.5 || r.height <= 0.5 || opacity === 0) continue;

    // 5. mobileSmallInput
    if ((IS_MOBILE_VP || vw <= 480) && (tag === 'input' || tag === 'textarea' || tag === 'select')) {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      if (!el.disabled && !['hidden', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'button', 'reset'].includes(type)) {
        const fsPx = parseFloat(st.fontSize);
        if (fsPx < 16) mobileInputSamples.push(desc(el) + ' (' + fsPx.toFixed(1) + 'px)');
      }
    }

    const fsPx = parseFloat(st.fontSize);

    // 2. lowContrast & 3. tinyText
    if (directTxt) {
      const ownText = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      if (ownText.length > 0) {
        const cjkCount = (ownText.match(/[\\u4e00-\\u9fff\\u3400-\\u4dbf]/g) || []).length;
        pageCjkChars += cjkCount;
        pageTotalChars += ownText.replace(/\\s+/g, '').length;

        // 3. tinyText
        if (ownText.length >= 2 && fsPx < 11 && tag !== 'sup' && tag !== 'sub' && !el.closest('svg')) {
          tinyTextSamples.push(desc(el) + ' (' + fsPx.toFixed(1) + 'px)');
        }

        // 2. lowContrast
        if (!el.closest('svg')) {
          const fg = parseColor(st.color);
          const bg = getEffectiveBg(el);
          if (fg && bg && fg.a > 0) {
            const effectiveFg = blendOver({ ...fg, a: fg.a * opacity }, bg);
            const ratio = contrastRatio(effectiveFg, bg);
            const fw = parseInt(st.fontWeight, 10) || 400;
            const isLarge = fsPx >= 24 || (fsPx >= 18.66 && fw >= 700);
            const minRatio = isLarge ? 3.0 : 4.5;
            if (ratio < minRatio && lowContrastSamples.length < 5) {
              lowContrastSamples.push(desc(el) + ' (contrast ' + ratio.toFixed(2) + ':1 < ' + minRatio + ')');
            }
          }
        }

        // 11. heavyWeightOveruse
        const isHeadingOrAction = /^(h[1-6]|dt|legend|summary|button|th|code|pre|kbd)$/.test(tag) || !!el.closest('h1,h2,h3,h4,h5,h6,button,a,[role="button"],th,code,pre');
        if (!isHeadingOrAction) {
          const len = ownText.replace(/\\s+/g, '').length;
          if (len > 0) {
            const fw = parseInt(st.fontWeight, 10) || 400;
            totalWeightChars += len;
            weightNodeCount++;
            if (fw >= 600) weight600Chars += len;
            if (fw >= 500) weight500Chars += len;
          }
        }
      }
    }

    // 4. tightLineHeight
    if (/^(p|li|dd|blockquote|figcaption|div|td)$/.test(tag) && !el.querySelector('p, div, ul, ol, table')) {
      const blockText = trimmedText;
      const cjkCount = (blockText.match(/[\\u4e00-\\u9fff\\u3400-\\u4dbf]/g) || []).length;
      const isLongBlock = cjkCount >= 30 || blockText.length >= 60;
      if (isLongBlock && r.height >= fsPx * 1.8) {
        const lhRaw = st.lineHeight;
        const lhRatio = lhRaw === 'normal' ? 1.2 : (parseFloat(lhRaw) / fsPx);
        const minLh = cjkCount >= 10 ? 1.4 : 1.3;
        if (lhRatio < minLh && tightLineSamples.length < 4) {
          tightLineSamples.push(desc(el) + ' (line-height ' + lhRatio.toFixed(2) + ' < ' + minLh + ')');
        }
      }
    }

    // 7. excessiveBordersOrShadows
    const skipBoxTag = /^(html|body|main|header|footer|nav|form|table|thead|tbody|tr|td|th|button|a|input|select|textarea|img|svg|dialog|hr)$/.test(tag);
    if (inViewport && !skipBoxTag && r.width >= 60 && r.height >= 28) {
      const bTop = parseFloat(st.borderTopWidth) || 0;
      const bBottom = parseFloat(st.borderBottomWidth) || 0;
      const bLeft = parseFloat(st.borderLeftWidth) || 0;
      const bRight = parseFloat(st.borderRightWidth) || 0;
      const bc = parseColor(st.borderTopColor);
      const hasFullBorder = bTop > 0 && bBottom > 0 && bLeft > 0 && bRight > 0 && bc && bc.a > 0.02;
      const hasShadow = st.boxShadow && st.boxShadow !== 'none' && !/^rgba\\([^)]+,\\s*0\\)/.test(st.boxShadow);
      if (hasFullBorder || hasShadow) {
        boxedInViewport.push(el);
      }
    }

    // 8. decoIconCircles
    if (inViewport && !/^(button|a|input|select|img|svg)$/.test(tag) && el.getAttribute('role') !== 'button') {
      if (r.width >= 20 && r.width <= 56 && r.height >= 20 && r.height <= 56 && Math.abs(r.width - r.height) <= 10) {
        const rad = parseFloat(st.borderTopLeftRadius) || 0;
        const bg = parseColor(st.backgroundColor);
        const hasIcon = !!el.querySelector('svg, i');
        if (rad >= 6 && bg && bg.a > 0.08 && hasIcon && trimmedText.length === 0) {
          iconCircles.push(desc(el));
        }
      }
    }

    // 9. aiStatusSlop
    if (inViewport && !/^(button|a|input|select|option)$/.test(tag) && el.getAttribute('role') !== 'button') {
      const rad = parseFloat(st.borderTopLeftRadius) || 0;
      const bg = parseColor(st.backgroundColor);
      // Small status dot
      if (r.width >= 5 && r.width <= 12 && r.height >= 5 && r.height <= 12 && rad >= r.width / 2 - 1 && bg && bg.a > 0.5) {
        const maxCh = Math.max(bg.r, bg.g, bg.b);
        const minCh = Math.min(bg.r, bg.g, bg.b);
        if (maxCh - minCh >= 35) statusPills.push('dot:' + desc(el.parentElement || el));
      }
      // Status badge pill
      if (r.height >= 16 && r.height <= 32 && r.width <= 160 && rad >= 10 && bg && bg.a > 0.06 && trimmedText.length >= 1 && trimmedText.length <= 20) {
        if (/^(span|div|small|em)$/.test(tag) && directTxt) {
          statusPills.push('pill:' + desc(el));
        }
      }
    }

    // 10. heavyDisplayNum
    if (inViewport && !/^(h1|h2|h3|button|a)$/.test(tag) && directTxt && fsPx >= 24) {
      const fw = parseInt(st.fontWeight, 10) || 400;
      if (fw >= 600 && /^[\\s+$\\-¥€£%.,0-9kKmMbBsS万亿+]+$/.test(trimmedText) && /\\d/.test(trimmedText)) {
        heavyNumbers.push(desc(el) + ' (' + fsPx.toFixed(0) + 'px/' + fw + ')');
      }
    }
  }

  if (lowContrastSamples.length) findings.push({ rule: 'lowContrast', severity: 'error', message: 'Low text contrast detected', samples: lowContrastSamples });
  if (tinyTextSamples.length) findings.push({ rule: 'tinyText', severity: 'warn', message: 'Text smaller than 11px detected', samples: tinyTextSamples.slice(0, 5) });
  if (tightLineSamples.length) findings.push({ rule: 'tightLineHeight', severity: 'warn', message: 'Tight multiline line-height detected', samples: tightLineSamples });
  if (mobileInputSamples.length) findings.push({ rule: 'mobileSmallInput', severity: 'warn', message: 'Mobile text input <16px triggers iOS zoom', samples: mobileInputSamples });
  if (stuckInvisibleSamples.length) findings.push({ rule: 'stuckInvisible', severity: 'error', message: 'Above-the-fold element stuck at opacity: 0', samples: stuckInvisibleSamples.slice(0, 5) });

  // Check rule 7 count & nesting
  let nestedCards = 0;
  const boxedSet = new Set(boxedInViewport);
  for (const parent of boxedInViewport) {
    let childCount = 0;
    for (const child of boxedInViewport) {
      if (child !== parent && parent.contains(child)) childCount++;
    }
    if (childCount >= 2) nestedCards++;
  }
  if (boxedInViewport.length > 3 || nestedCards > 0) {
    findings.push({
      rule: 'excessiveBordersOrShadows',
      severity: 'warn',
      message: 'Too many bordered/shadowed boxes in viewport (' + boxedInViewport.length + ' boxes, ' + nestedCards + ' nested parents)',
      samples: boxedInViewport.slice(0, 5).map(desc),
    });
  }

  if (iconCircles.length >= 3) {
    findings.push({ rule: 'decoIconCircles', severity: 'warn', message: 'Repetitive colored icon circles in viewport (' + iconCircles.length + ')', samples: iconCircles.slice(0, 5) });
  }
  if (statusPills.length >= 2) {
    findings.push({ rule: 'aiStatusSlop', severity: 'warn', message: 'Repetitive status dots/pills detected (' + statusPills.length + ')', samples: statusPills.slice(0, 5) });
  }
  if (heavyNumbers.length >= 3) {
    findings.push({ rule: 'heavyDisplayNum', severity: 'warn', message: 'Multiple heavy-weight (>=600) large metric numbers (' + heavyNumbers.length + ')', samples: heavyNumbers.slice(0, 5) });
  }
  if (weightNodeCount >= 8 && totalWeightChars > 0) {
    const r600 = weight600Chars / totalWeightChars;
    const r500 = weight500Chars / totalWeightChars;
    if (r600 >= 0.35 || r500 >= 0.75) {
      findings.push({
        rule: 'heavyWeightOveruse',
        severity: 'warn',
        message: 'Body/list font-weight overuse (>=600: ' + Math.round(r600 * 100) + '%, >=500: ' + Math.round(r500 * 100) + '%)',
        samples: [],
      });
    }
  }

  // 12. bilingualLeakage
  const pageCjkRatio = pageTotalChars > 0 ? pageCjkChars / pageTotalChars : 0;
  if (pageCjkRatio > 0.3) {
    const funcWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'to', 'of', 'and', 'or', 'in', 'on', 'for', 'with', 'by', 'as', 'at', 'from', 'that', 'this', 'your', 'our', 'we', 'you', 'can', 'will']);
    for (const el of document.querySelectorAll('p, li, figcaption, blockquote, td')) {
      if (!isVisible(el) || el.closest('nav, code, pre, kbd, samp, h1, h2, h3, h4, h5, h6')) continue;
      const t = (el.textContent || '').trim();
      const runs = t.match(/[A-Za-z][A-Za-z0-9'\\-]*(?:\\s+[A-Za-z][A-Za-z0-9'\\-]*){3,}/g) || [];
      for (const run of runs) {
        const words = run.split(/\\s+/);
        const hasLower = words.some((w) => /[a-z]/.test(w));
        const funcHits = words.filter((w) => funcWords.has(w.toLowerCase())).length;
        if (hasLower && funcHits >= 2) {
          bilingualSamples.push(desc(el) + ' -> "' + run.slice(0, 48) + '"');
          break;
        }
      }
      if (bilingualSamples.length >= 4) break;
    }
    if (bilingualSamples.length > 0) {
      findings.push({ rule: 'bilingualLeakage', severity: 'warn', message: 'Decorative English sentences embedded in Chinese page', samples: bilingualSamples });
    }
  }

  // 13. aiClicheCopy (AI buzzword & fake vanity metrics detector)
  const clicheRe = /(?:赋能未来|重塑行业|一站式智能解决方案|开启智能新时代|重新定义未来|数智化转型升级|lorem\\s+ipsum|\\bjohn\\s+doe\\b|\\bjane\\s+doe\\b|10,?000\\+\\s*(?:家|企业|用户|客户|teams?|companies)|99\\.99%\\s*(?:满意度|好评|客户)|trusted\\s+by\\s+10,?000\\+|unleash\\s+the\\s+power\\s+of\\s+ai|next-?gen\\s+ai\\s+platform)/i;
  const clicheSamples = [];
  for (const el of document.querySelectorAll('h1, h2, h3, p, span, li, a, button')) {
    if (!isVisible(el) || el.closest('code, pre, kbd, samp') || !hasDirectText(el)) continue;
    const direct = (el.textContent || '').trim();
    if (!direct || direct.length > 180) continue;
    const m = direct.match(clicheRe);
    if (m) {
      clicheSamples.push(desc(el) + ' -> "' + m[0] + '"');
      if (clicheSamples.length >= 4) break;
    }
  }
  if (clicheSamples.length > 0) {
    findings.push({ rule: 'aiClicheCopy', severity: 'warn', message: 'Generic AI cliché copy or unverified vanity metric detected', samples: clicheSamples });
  }

  // 14. aiPurpleGlow (generic AI violet/indigo/magenta gradient backdrops & neon blur orbs)
  const purpleSamples = [];
  function hasPurpleRgb(str) {
    if (!str) return false;
    const matches = str.match(/rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)/g) || [];
    for (const m of matches) {
      const nums = m.match(/\\d+/g).map(Number);
      const [r, g, b] = nums;
      // Distinct violet/indigo/magenta/purple hue: high blue, noticeably above green, plus visible red channel
      if (b >= 175 && r >= 88 && (b - g) >= 55 && (r - g) >= 18) return true;
      // Hot pink/fuchsia neon glow
      if (r >= 200 && b >= 140 && g <= 110) return true;
    }
    return false;
  }
  for (const el of document.querySelectorAll('body, main, header, section, div, article')) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    const inVp = r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
    if (!inVp || r.width < 120 || r.height < 80) continue;
    const st = getComputedStyle(el);
    const bgImg = st.backgroundImage || '';
    const isGrad = /(?:linear|radial|conic)-gradient\\(/i.test(bgImg);
    const blurMatch = (st.filter || '').match(/blur\\(([\\d.]+)px\\)/i);
    const isBigBlurOrb = blurMatch && parseFloat(blurMatch[1]) >= 28;
    if ((isGrad && hasPurpleRgb(bgImg)) || (isBigBlurOrb && (hasPurpleRgb(st.backgroundColor) || hasPurpleRgb(bgImg)))) {
      purpleSamples.push(desc(el) + (isBigBlurOrb ? ' (neon blur orb)' : ' (violet/magenta gradient)'));
      if (purpleSamples.length >= 4) break;
    }
  }
  if (purpleSamples.length > 0) {
    findings.push({ rule: 'aiPurpleGlow', severity: 'warn', message: 'Generic AI purple/magenta gradient or neon glow detected', samples: purpleSamples });
  }

  // 15. brokenMedia (broken <img> or severely stretched aspect ratio without object-fit)
  const brokenMediaSamples = [];
  for (const img of document.querySelectorAll('img')) {
    if (!isVisible(img)) continue;
    const r = img.getBoundingClientRect();
    if (r.width < 12 && r.height < 12 && img.complete && img.naturalWidth > 0) continue;
    if (img.complete && img.naturalWidth === 0) {
      brokenMediaSamples.push(desc(img) + ' (broken: naturalWidth=0)');
    } else if (img.naturalWidth > 0 && img.naturalHeight > 0 && r.width >= 60 && r.height >= 60) {
      const st = getComputedStyle(img);
      const fit = (st.objectFit || 'fill').toLowerCase();
      if (fit === 'fill') {
        const natRatio = img.naturalWidth / img.naturalHeight;
        const renRatio = r.width / r.height;
        const distortion = Math.max(natRatio / renRatio, renRatio / natRatio);
        if (distortion >= 1.6) {
          brokenMediaSamples.push(desc(img) + ' (stretched ' + distortion.toFixed(2) + 'x without object-fit)');
        }
      }
    }
    if (brokenMediaSamples.length >= 4) break;
  }
  if (brokenMediaSamples.length > 0) {
    findings.push({ rule: 'brokenMedia', severity: 'error', message: 'Broken or severely distorted image media detected', samples: brokenMediaSamples });
  }

  // 16. smallTouchTarget (mobile viewport interactive controls violating WCAG 2.2 24px floor or tiny <28x28px boxes)
  if (IS_MOBILE_VP || vw <= 480) {
    const smallTouchSamples = [];
    for (const el of document.querySelectorAll('button, [role="button"], input[type="submit"], input[type="button"], a[href]')) {
      if (!isVisible(el) || el.disabled) continue;
      const tag = el.tagName.toLowerCase();
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      // Exempt standard inline/nav/footer text links with comfortable tap width (>= 56px)
      if (tag === 'a') {
        if (el.closest('p, li, td, footer, blockquote, figcaption')) continue;
        if (r.width >= 56 && r.height >= 20 && (el.textContent || '').trim().length > 0) continue;
      }
      const isTinyBox = r.width < 28 && r.height < 28;
      const isBelowWcagFloor = r.height < 24 || r.width < 24;
      if (isTinyBox || isBelowWcagFloor) {
        smallTouchSamples.push(desc(el) + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + 'px)');
        if (smallTouchSamples.length >= 4) break;
      }
    }
    if (smallTouchSamples.length >= 2 || (smallTouchSamples.length === 1 && /button/.test(smallTouchSamples[0]))) {
      findings.push({ rule: 'smallTouchTarget', severity: 'warn', message: 'Small touch targets (<24px WCAG floor or <28x28px box) on mobile viewport', samples: smallTouchSamples });
    }
  }

  // 17. a11yBasics (missing img alt, unlabeled icon-only buttons, missing/multiple visible h1)
  const a11ySamples = [];
  for (const img of document.querySelectorAll('img')) {
    if (!isVisible(img)) continue;
    if (img.getAttribute('aria-hidden') === 'true' || img.getAttribute('role') === 'presentation') continue;
    if (!img.hasAttribute('alt')) {
      a11ySamples.push(desc(img) + ' (missing alt attribute)');
      if (a11ySamples.length >= 3) break;
    }
  }
  for (const el of document.querySelectorAll('button, a[href], [role="button"]')) {
    if (!isVisible(el)) continue;
    const text = (el.textContent || '').trim();
    const hasGraphic = !!el.querySelector('svg, i, img');
    const hasLabel = !!(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title'));
    if (text.length === 0 && hasGraphic && !hasLabel) {
      a11ySamples.push(desc(el) + ' (icon-only control missing aria-label)');
      if (a11ySamples.length >= 5) break;
    }
  }
  if (pageTotalChars >= 40) {
    const visibleH1s = Array.from(document.querySelectorAll('h1')).filter((h) => isVisible(h) && (h.textContent || '').trim().length > 0);
    if (visibleH1s.length === 0) {
      a11ySamples.push('page (missing visible <h1> landmark)');
    } else if (visibleH1s.length > 1) {
      a11ySamples.push('page (' + visibleH1s.length + ' visible <h1> headings; expected 1)');
    }
  }
  if (a11ySamples.length > 0) {
    findings.push({ rule: 'a11yBasics', severity: 'warn', message: 'Basic accessibility/semantic issue detected', samples: a11ySamples.slice(0, 5) });
  }

  // 18. missingFocusRing (blanket :focus { outline: none/0 } without any :focus-visible fallback)
  let strippedFocusSelectors = [];
  let hasFocusVisibleRule = false;
  for (const sheet of Array.from(document.styleSheets || [])) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    if (!rules) continue;
    const inspectRules = (ruleList) => {
      for (const rule of Array.from(ruleList || [])) {
        const sel = rule.selectorText || '';
        if (sel && rule.style) {
          if (/:focus-visible\\b/i.test(sel)) {
            hasFocusVisibleRule = true;
          } else if (/:focus\\b/i.test(sel) && !/:focus-within\\b/i.test(sel)) {
            const st = rule.style;
            const outlineCleared = st.outlineStyle === 'none' || st.outlineWidth === '0px' || st.outline === 'none' || st.outline === '0';
            const hasAltRing = (st.boxShadow && st.boxShadow !== 'none') || Boolean(st.borderColor);
            if (outlineCleared && !hasAltRing && strippedFocusSelectors.length < 3) {
              strippedFocusSelectors.push(sel.trim());
            }
          }
        }
        if (rule.cssRules && rule.cssRules.length > 0) {
          inspectRules(rule.cssRules);
        }
      }
    };
    inspectRules(rules);
  }
  if (strippedFocusSelectors.length > 0 && !hasFocusVisibleRule) {
    findings.push({
      rule: 'missingFocusRing',
      severity: 'warn',
      message: 'Keyboard focus outline removed without :focus-visible replacement',
      samples: strippedFocusSelectors,
    });
  }

  // 19. headingHierarchyInversion (Harmonization: desktop h2/h3 must not exceed primary hero h1)
  if (!IS_MOBILE_VP && vw >= 900) {
    const visibleH1s = Array.from(document.querySelectorAll('h1')).filter((h) => !h.closest('dialog') && isVisible(h) && (h.textContent || '').trim().length > 0);
    if (visibleH1s.length === 1) {
      const h1Size = parseFloat(getComputedStyle(visibleH1s[0]).fontSize) || 0;
      if (h1Size >= 24) {
        const invSamples = [];
        for (const h of document.querySelectorAll('h2, h3')) {
          if (h.closest('dialog') || !isVisible(h) || !(h.textContent || '').trim()) continue;
          const sz = parseFloat(getComputedStyle(h).fontSize) || 0;
          if (sz > h1Size * 1.05) {
            invSamples.push(desc(h) + ' (' + Math.round(sz) + 'px > h1 ' + Math.round(h1Size) + 'px)');
            if (invSamples.length >= 4) break;
          }
        }
        if (invSamples.length > 0) {
          findings.push({
            rule: 'headingHierarchyInversion',
            severity: 'warn',
            message: 'Section heading (h2/h3) renders larger than primary hero <h1> (Harmonization hierarchy inversion)',
            samples: invSamples,
          });
        }
      }
    }
  }

  // 20. radiusChaos (Harmonization: avoid mixing >= 5 distinct non-pill corner-radius vocabularies on one page)
  if (!IS_MOBILE_VP && vw >= 900) {
    const rawRadii = [];
    for (const el of document.querySelectorAll('section, article, div, aside, button, a, input, select, textarea, figure')) {
      if (el.closest('dialog') || !isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 32 || r.height < 24) continue;
      const st = getComputedStyle(el);
      const rad = Math.round(parseFloat(st.borderTopLeftRadius) || 0);
      if (rad <= 0) continue;
      // Exempt pills and circles
      if (rad >= 999 || rad >= Math.floor(Math.min(r.width, r.height) * 0.45)) continue;
      const bg = st.backgroundColor || '';
      const hasBg = bg && bg !== 'transparent' && !/rgba\\(\\s*\\d+\\s*,\\s*\\d+\\s*,\\s*\\d+\\s*,\\s*0\\s*\\)/i.test(bg);
      const bw = parseFloat(st.borderTopWidth) || 0;
      const bc = st.borderTopColor || '';
      const hasBorder = bw >= 0.75 && bc && bc !== 'transparent' && !/rgba\\(\\s*\\d+\\s*,\\s*\\d+\\s*,\\s*\\d+\\s*,\\s*0\\s*\\)/i.test(bc);
      const hasShadow = st.boxShadow && st.boxShadow !== 'none';
      if (!hasBg && !hasBorder && !hasShadow) continue;
      rawRadii.push(rad);
    }
    const sorted = Array.from(new Set(rawRadii)).sort((a, b) => a - b);
    const clusters = [];
    for (const val of sorted) {
      if (clusters.length === 0 || val - clusters[clusters.length - 1] >= 3) {
        clusters.push(val);
      }
    }
    if (clusters.length >= 5) {
      findings.push({
        rule: 'radiusChaos',
        severity: 'warn',
        message: 'Mixed corner-radius chaos (' + clusters.length + ' distinct non-pill radius families; harmonize to <= 2)',
        samples: clusters.map((c) => c + 'px'),
      });
    }
  }

  return findings;
})(${Boolean(isMobileVp)})`;
}

async function makeThumb480(cdp, desktopPngBase64) {
  const expr = `(async () => {
    const img = new Image();
    img.src = "data:image/png;base64,${desktopPngBase64}";
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 300;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, 480, 300);
    return c.toDataURL('image/png').split(',')[1];
  })()`;
  const res = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  return res.result.value;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const { configPath, data: rc } = await loadProjectConfig(args);
  const ignoreSet = new Set([
    ...(Array.isArray(rc.ignore) ? rc.ignore : []),
    ...(rc.allowBrandPurple ? ['aiPurpleGlow'] : []),
    ...args.ignore,
  ].map((s) => String(s).trim()).filter(Boolean));
  const clicks = [
    ...(typeof rc.click === 'string' ? [rc.click] : (Array.isArray(rc.click) ? rc.click : [])),
    ...args.clicks,
  ].filter(Boolean);
  const waitAfterClick = args.clicks.length ? args.waitAfterClick : (Number(rc.waitAfterClick) || args.waitAfterClick);
  const minScore = args.minScore !== null ? args.minScore : (typeof rc.minScore === 'number' ? rc.minScore : null);
  const failOnError = args.failOnError || Boolean(rc.failOnError);

  await fs.mkdir(args.out, { recursive: true });
  const browserPath = await findBrowser(args.chrome);
  const { url, server } = await startStaticServerIfLocal(args.target);
  const port = await getFreePort();
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ui-craft-cdp-'));

  let proc = null;
  let cdp = null;
  const shotBase64Map = {};
  const report = {
    target: args.target,
    url,
    timestamp: new Date().toISOString(),
    ...(configPath ? { configPath } : {}),
    ignoredRules: [...ignoreSet],
    clicks,
    viewports: {},
    totalLintIssues: 0,
    totalIgnoredIssues: 0,
    totalRuntimeErrors: 0,
    craftScore: 100,
    craftGrade: 'S',
  };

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
      '--disable-background-networking',
      'about:blank',
    ], { stdio: 'ignore' });

    cdp = await connectCDP(port);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    let activeSize = 'init';
    const errorsBySize = {};
    const fontWarningsBySize = {};
    const reqMeta = new Map();
    const FONT_CDN_HOSTS = new Set([
      'fonts.googleapis.com',
      'fonts.gstatic.com',
      'use.typekit.net',
      'fonts.bunny.net',
    ]);
    const isExternalFontCdn = (rawUrl, resourceType) => {
      if (!rawUrl) return false;
      try {
        const host = new URL(rawUrl).hostname.toLowerCase();
        if (!FONT_CDN_HOSTS.has(host)) return false;
        return !resourceType || resourceType === 'Font' || resourceType === 'Stylesheet';
      } catch {
        return false;
      }
    };
    for (const s of args.sizes) {
      errorsBySize[s] = [];
      fontWarningsBySize[s] = [];
    }

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error' && errorsBySize[activeSize]) {
        const text = (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ').trim();
        errorsBySize[activeSize].push({ type: 'console.error', text });
      }
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      if (errorsBySize[activeSize]) {
        errorsBySize[activeSize].push({
          type: 'exception',
          text: p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Uncaught exception',
        });
      }
    });
    cdp.on('Network.requestWillBeSent', (p) => {
      if (p.requestId && p.request?.url) {
        reqMeta.set(p.requestId, { url: p.request.url, resourceType: p.type || '' });
      }
    });
    cdp.on('Network.responseReceived', (p) => {
      if (p.response?.status >= 400 && !String(p.response.url || '').endsWith('/favicon.ico') && errorsBySize[activeSize]) {
        const entry = { type: 'http', status: p.response.status, url: p.response.url, resourceType: p.type || '' };
        if (isExternalFontCdn(p.response.url, p.type)) {
          fontWarningsBySize[activeSize].push(entry);
        } else {
          errorsBySize[activeSize].push(entry);
        }
      }
    });
    cdp.on('Network.loadingFailed', (p) => {
      if (!p.canceled && errorsBySize[activeSize]) {
        const meta = reqMeta.get(p.requestId) || {};
        const urlStr = meta.url || '';
        const resType = p.type || meta.resourceType || '';
        const entry = {
          type: 'network',
          text: p.errorText || 'load failed',
          ...(urlStr ? { url: urlStr } : {}),
          ...(resType ? { resourceType: resType } : {}),
        };
        if (isExternalFontCdn(urlStr, resType)) {
          fontWarningsBySize[activeSize].push(entry);
        } else {
          errorsBySize[activeSize].push(entry);
        }
      }
    });

    for (const size of args.sizes) {
      const vp = VIEWPORTS[size];
      activeSize = size;
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.dpr,
        mobile: vp.mobile,
      });

      const loadDone = new Promise((resolve) => {
        const handler = () => resolve();
        cdp.on('Page.loadEventFired', handler);
      });
      await cdp.send('Page.navigate', { url });
      await Promise.race([loadDone, new Promise((r) => setTimeout(r, 10000))]);
      await cdp.send('Runtime.evaluate', {
        expression: `(async () => { if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]); })()`,
        awaitPromise: true,
      });
      if (args.waitMs > 0) await new Promise((r) => setTimeout(r, args.waitMs));

      const interactions = [];
      for (const sel of clicks) {
        const clickRes = await cdp.send('Runtime.evaluate', {
          returnByValue: true,
          expression: `(() => {
            const el = document.querySelector(${JSON.stringify(sel)});
            if (!el) return { selector: ${JSON.stringify(sel)}, found: false };
            el.click();
            return { selector: ${JSON.stringify(sel)}, found: true, tag: el.tagName.toLowerCase() };
          })()`,
        });
        interactions.push(clickRes.result?.value || { selector: sel, found: false });
        if (waitAfterClick > 0) await new Promise((r) => setTimeout(r, waitAfterClick));
      }

      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      shotBase64Map[size] = shot.data;
      const shotBuf = Buffer.from(shot.data, 'base64');
      const shotPath = path.join(args.out, `${size}.png`);
      await fs.writeFile(shotPath, shotBuf);

      let motionIssue = null;
      if (args.checkMotion && size === 'desktop') {
        await new Promise((r) => setTimeout(r, args.motionGapMs));
        const shot2 = await cdp.send('Page.captureScreenshot', { format: 'png' });
        const shot2Buf = Buffer.from(shot2.data, 'base64');
        const shot2Path = path.join(args.out, 'motion-t2.png');
        await fs.writeFile(shot2Path, shot2Buf);
        const h1 = crypto.createHash('sha256').update(shotBuf).digest('hex').slice(0, 12);
        const h2 = crypto.createHash('sha256').update(shot2Buf).digest('hex').slice(0, 12);
        const alive = h1 !== h2;
        report.motionCheck = { alive, gapMs: args.motionGapMs, hashT1: h1, hashT2: h2, screenshotT2: shot2Path };
        if (!alive) {
          motionIssue = {
            rule: 'staticHeroMotion',
            severity: 'error',
            message: `Desktop hero stayed pixel-identical across ${args.motionGapMs}ms (--check-motion failed)`,
            samples: [`t1=${h1} === t2=${h2}`],
            fixHint: 'Ensure the hero WebGL/Canvas/Three.js engine advances continuously from frame 1 (and is not stalled or blocked).',
          };
        }
      }

      let thumbPath = null;
      if (size === 'desktop') {
        const thumbData = await makeThumb480(cdp, shot.data);
        shotBase64Map.thumb480 = thumbData;
        thumbPath = path.join(args.out, 'thumb-480.png');
        await fs.writeFile(thumbPath, Buffer.from(thumbData, 'base64'));
      }

      let fullPath = null;
      if (args.full) {
        const fullShot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
        fullPath = path.join(args.out, `${size}-full.png`);
        await fs.writeFile(fullPath, Buffer.from(fullShot.data, 'base64'));
      }

      const auditRes = await cdp.send('Runtime.evaluate', {
        expression: buildAuditFn(vp.mobile),
        returnByValue: true,
      });
      if (auditRes.exceptionDetails) {
        throw new Error(`DOM audit script failed on ${size}: ${auditRes.exceptionDetails.exception?.description || auditRes.exceptionDetails.text}`);
      }
      const rawIssues = auditRes.result?.value || [];
      const allIssues = rawIssues.map((iss) => ({
        ...iss,
        fixHint: RULE_FIX_HINTS[iss.rule] || 'Inspect DOM/CSS properties and verify against ui-craft aesthetic rules.',
      }));
      if (motionIssue) allIssues.push(motionIssue);
      const ignoredIssues = allIssues.filter((iss) => ignoreSet.has(iss.rule));
      const issues = allIssues.filter((iss) => !ignoreSet.has(iss.rule));
      const runtimeErrors = errorsBySize[size] || [];
      const externalFontWarnings = fontWarningsBySize[size] || [];

      report.viewports[size] = {
        width: vp.width,
        height: vp.height,
        screenshot: shotPath,
        ...(thumbPath ? { thumb480: thumbPath } : {}),
        ...(fullPath ? { fullScreenshot: fullPath } : {}),
        ...(interactions.length ? { interactions } : {}),
        issues,
        ...(ignoredIssues.length ? { ignoredIssues: ignoredIssues.map((x) => x.rule) } : {}),
        runtimeErrors,
        ...(externalFontWarnings.length ? { externalFontWarnings } : {}),
      };
      report.totalLintIssues += issues.length;
      report.totalIgnoredIssues += ignoredIssues.length;
      report.totalRuntimeErrors += runtimeErrors.length;
    }

    if (args.checkFile && !/^https?:\/\//i.test(args.target)) {
      const absTarget = path.resolve(args.target);
      const fileUrl = `file:///${absTarget.replace(/\\/g, '/')}`;
      activeSize = 'fileProtocol';
      errorsBySize.fileProtocol = [];
      fontWarningsBySize.fileProtocol = [];

      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: VIEWPORTS.desktop.width,
        height: VIEWPORTS.desktop.height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      const fileLoadDone = new Promise((resolve) => {
        const handler = () => resolve();
        cdp.on('Page.loadEventFired', handler);
      });
      await cdp.send('Page.navigate', { url: fileUrl });
      await Promise.race([fileLoadDone, new Promise((r) => setTimeout(r, 8000))]);
      await new Promise((r) => setTimeout(r, Math.max(args.waitMs, 850)));

      const fShot1 = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const fBuf1 = Buffer.from(fShot1.data, 'base64');
      const fShotPath = path.join(args.out, 'file-protocol.png');
      await fs.writeFile(fShotPath, fBuf1);

      let fileMotionAlive = null;
      if (args.checkMotion) {
        await new Promise((r) => setTimeout(r, args.motionGapMs));
        const fShot2 = await cdp.send('Page.captureScreenshot', { format: 'png' });
        const fBuf2 = Buffer.from(fShot2.data, 'base64');
        const fh1 = crypto.createHash('sha256').update(fBuf1).digest('hex').slice(0, 12);
        const fh2 = crypto.createHash('sha256').update(fBuf2).digest('hex').slice(0, 12);
        fileMotionAlive = fh1 !== fh2;
      }

      const fileErrors = errorsBySize.fileProtocol || [];
      report.fileProtocolCheck = {
        url: fileUrl,
        ok: fileErrors.length === 0 && (fileMotionAlive === null || fileMotionAlive === true),
        errors: fileErrors,
        ...(fileMotionAlive !== null ? { motionAlive: fileMotionAlive } : {}),
        screenshot: fShotPath,
      };
      report.totalRuntimeErrors += fileErrors.length;
    }

    const scored = computeCraftScore(report);
    report.craftScore = scored.score;
    report.craftGrade = scored.grade;

    const baselineShotBase64Map = {};
    const baselineViewportIssues = {};
    if (args.diff) {
      const baseline = JSON.parse((await fs.readFile(args.diff, 'utf8')).replace(/^\uFEFF/, ''));
      const baseDir = path.dirname(args.diff);
      for (const sz of args.sizes) {
        const baseVp = baseline.viewports?.[sz];
        if (baseVp) {
          baselineViewportIssues[sz] = (baseVp.issues || []).length;
        }
        const candPaths = [
          path.join(baseDir, `${sz}.png`),
          ...(baseVp?.screenshot ? [path.resolve(baseVp.screenshot)] : []),
        ];
        for (const cp of candPaths) {
          try {
            const buf = await fs.readFile(cp);
            if (buf.length > 0) {
              baselineShotBase64Map[sz] = buf.toString('base64');
              break;
            }
          } catch {}
        }
      }
      const baseScored = typeof baseline.craftScore === 'number'
        ? { score: baseline.craftScore, grade: baseline.craftGrade || computeCraftScore(baseline).grade }
        : computeCraftScore(baseline);
      const collectRules = (rep) => {
        const list = [];
        for (const [sz, info] of Object.entries(rep.viewports || {})) {
          for (const iss of info.issues || []) list.push(`${sz}:${iss.rule}`);
        }
        return list;
      };
      const baseRules = collectRules(baseline);
      const currRules = collectRules(report);
      const currSet = new Set(currRules);
      const baseSet = new Set(baseRules);
      report.diff = {
        baselinePath: args.diff,
        baselineScore: baseScored.score,
        baselineGrade: baseScored.grade,
        currentScore: report.craftScore,
        currentGrade: report.craftGrade,
        scoreDelta: report.craftScore - baseScored.score,
        baselineIssues: baseline.totalLintIssues ?? baseRules.length,
        currentIssues: report.totalLintIssues,
        issueDelta: report.totalLintIssues - (baseline.totalLintIssues ?? baseRules.length),
        baselineRuntimeErrors: baseline.totalRuntimeErrors ?? 0,
        currentRuntimeErrors: report.totalRuntimeErrors,
        errorDelta: report.totalRuntimeErrors - (baseline.totalRuntimeErrors ?? 0),
        resolved: baseRules.filter((r) => !currSet.has(r)),
        added: currRules.filter((r) => !baseSet.has(r)),
      };
    }

    const fixPlan = buildFixPlan(report);
    const reportPath = path.join(args.out, 'report.json');
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf8');
    const htmlReportPath = path.join(args.out, 'audit-report.html');
    await fs.writeFile(
      htmlReportPath,
      buildAuditHtml(report, shotBase64Map, baselineShotBase64Map, {
        fixPlan,
        forceFixPlan: args.fixPlan,
        baselineViewportIssues,
      }),
      'utf8',
    );
    let fixPlanJsonPath = null;
    let fixPlanMdPath = null;
    if (args.fixPlan) {
      fixPlanJsonPath = path.join(args.out, 'fix-plan.json');
      fixPlanMdPath = path.join(args.out, 'fix-plan.md');
      await fs.writeFile(fixPlanJsonPath, JSON.stringify(fixPlan, null, 2) + '\n', 'utf8');
      await fs.writeFile(fixPlanMdPath, buildFixPlanMarkdown(fixPlan), 'utf8');
    }

    console.log(`ui-lint completed: Score ${report.craftScore}/100 (${report.craftGrade}) | ${report.totalLintIssues} lint issue(s), ${report.totalRuntimeErrors} runtime error(s).`);
    if (report.ignoredRules.length) {
      console.log(`Ignored rules (${report.totalIgnoredIssues} suppressed): ${report.ignoredRules.join(', ')}`);
    }
    for (const [size, info] of Object.entries(report.viewports)) {
      console.log(`- [${size}] ${info.screenshot} (${info.issues.length} issues)`);
      if (info.interactions?.length) {
        console.log(`    interactions: ${info.interactions.map((x) => `${x.selector}:${x.found ? 'clicked' : 'NOT_FOUND'}`).join(', ')}`);
      }
      for (const iss of info.issues) {
        console.log(`    * ${iss.rule}: ${iss.message}${iss.samples?.length ? ' -> ' + iss.samples.slice(0, 2).join('; ') : ''}`);
        if (iss.fixHint) console.log(`      Fix: ${iss.fixHint}`);
      }
    }
    if (report.diff) {
      const d = report.diff;
      const sign = d.issueDelta > 0 ? `+${d.issueDelta}` : `${d.issueDelta}`;
      const scoreSign = d.scoreDelta >= 0 ? `+${d.scoreDelta}` : `${d.scoreDelta}`;
      console.log(`Diff vs baseline: Score ${d.baselineScore} (${d.baselineGrade}) -> ${d.currentScore} (${d.currentGrade}) (${scoreSign}) | issues ${d.baselineIssues} -> ${d.currentIssues} (${sign}), runtime errors ${d.baselineRuntimeErrors} -> ${d.currentRuntimeErrors}.`);
      if (d.resolved.length) console.log(`  Resolved (${d.resolved.length}): ${d.resolved.join(', ')}`);
      if (d.added.length) console.log(`  Added (${d.added.length}): ${d.added.join(', ')}`);
    }
    console.log(`Report JSON: ${reportPath}`);
    console.log(`Report HTML: ${htmlReportPath}`);
    if (fixPlanJsonPath && fixPlanMdPath) {
      console.log(`Fix Plan JSON: ${fixPlanJsonPath}`);
      console.log(`Fix Plan MD:   ${fixPlanMdPath}`);
    }
    if (report.motionCheck) {
      const m = report.motionCheck;
      console.log(`Motion check (${m.gapMs}ms): alive=${m.alive} (t1=${m.hashT1} vs t2=${m.hashT2})`);
    }
    if (report.fileProtocolCheck) {
      const f = report.fileProtocolCheck;
      console.log(`File protocol check (file:///): ok=${f.ok} | errors=${f.errors.length}${f.motionAlive !== undefined ? ` | motionAlive=${f.motionAlive}` : ''} | shot=${f.screenshot}`);
      for (const e of f.errors.slice(0, 3)) console.log(`    * [${e.type}] ${e.text || e.url || ''}`);
    }

    const gateFailed = [];
    if (minScore !== null && report.craftScore < minScore) {
      gateFailed.push(`score ${report.craftScore} < --min-score ${minScore}`);
    }
    if (failOnError && report.totalRuntimeErrors > 0) {
      gateFailed.push(`${report.totalRuntimeErrors} runtime error(s) with --fail-on-error`);
    }
    if (report.motionCheck && !report.motionCheck.alive) {
      gateFailed.push('desktop hero motion stalled (--check-motion)');
    }
    if (report.fileProtocolCheck && !report.fileProtocolCheck.ok) {
      gateFailed.push(`file:/// protocol check failed (${report.fileProtocolCheck.errors.length} error(s))`);
    }
    if (gateFailed.length) {
      console.error(`CI GATE FAILED: ${gateFailed.join('; ')}`);
      process.exitCode = 2;
    }
  } finally {
    if (cdp) cdp.close();
    if (proc) {
      try { proc.kill('SIGKILL'); } catch {}
    }
    if (server) server.close();
    await fs.rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

run().catch((err) => {
  console.error('ui-lint failed:', err.message);
  process.exit(1);
});
