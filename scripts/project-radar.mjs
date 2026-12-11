#!/usr/bin/env node
/**
 * ui-craft v4.6.0 / ui-craft-pro v3.5.0 / ui-craft-motion v2.6.0
 * Project Radar & Adaptive Scenario Router (zero-dependency Node.js 18+)
 * Scans a target workspace before editing, detects stack/UI kits/design debt/media key readiness,
 * and outputs a structured routing & renovation plan so the AI picks the exact right approach.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const IGNORE_DIRS = new Set([
  'node_modules', '.git', '.next', '.nuxt', 'dist', 'build', 'out',
  '.venv', 'venv', '.ui-craft', '.cache', 'coverage', '.turbo', 'vendor',
]);
const CODE_EXTS = new Set(['.tsx', '.jsx', '.ts', '.js', '.vue', '.svelte', '.html', '.htm', '.css', '.scss']);

function printHelp() {
  console.log(`Usage: node project-radar.mjs [target-dir] [options]
Options:
  --intent "<text>"          User request / goal in Chinese or English
  --tier <base|pro|motion>   Installed skill tier (auto-inferred from script folder if omitted)
  --gen-theme-patch          Generate zero-destruction PR-grade theme renovation patch (read-only unless --patch-out is passed)
  --theme <worldview-id>     Physical worldview ID (editorial-paper, swiss-slate, obsidian-titanium, celadon-kiln, cobalt-lab, warm-sand, silver-halide, deep-marine, moss-conservatory, graphite-studio)
  --patch-out <dir>          Optional output directory to write minimal override patch files (never mutates business source files)
  --json                     Output machine-readable JSON only
  --help                     Show this help`);
}

function parseArgs(argv) {
  const args = {
    dir: process.cwd(),
    intent: '',
    tier: '',
    json: false,
    genThemePatch: false,
    theme: '',
    patchOut: '',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { printHelp(); process.exit(0); }
    else if (a === '--intent' && argv[i + 1]) args.intent = argv[++i];
    else if (a === '--tier' && argv[i + 1]) args.tier = argv[++i].toLowerCase();
    else if (a === '--gen-theme-patch') args.genThemePatch = true;
    else if (a === '--theme' && argv[i + 1]) args.theme = argv[++i].trim().toLowerCase();
    else if (a === '--patch-out' && argv[i + 1]) args.patchOut = path.resolve(argv[++i]);
    else if (a === '--json') args.json = true;
    else if (!a.startsWith('-')) args.dir = path.resolve(argv[i]);
  }
  if (!args.tier) {
    const scriptPath = decodeURIComponent(new URL(import.meta.url).pathname).toLowerCase();
    if (scriptPath.includes('ui-craft-motion')) args.tier = 'motion';
    else if (scriptPath.includes('ui-craft-pro')) args.tier = 'pro';
    else args.tier = 'base';
  }
  return args;
}

const FONT_SERIF_STACK = '"Instrument Serif", "Noto Serif SC", "Songti SC", Georgia, serif';
const FONT_SANS_STACK = '"Plus Jakarta Sans", "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", sans-serif';
const FONT_MONO_STACK = '"JetBrains Mono", "Cascadia Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const WORLDVIEW_THEMES = [
  {
    id: 'editorial-paper',
    name: '宣纸版画',
    en: 'Editorial Paper',
    defaultMode: 'light',
    radiusPx: 6,
    note: '暖白宣纸底、1px 墨线发丝边与朱砂印泥点睛，适合中文出版、知识库、设计室与高级 SaaS。',
    light: { bg: '#FAF7F0', surface: '#FFFFFF', mutedBg: '#F1ECE1', ink: '#1C1917', muted: '#57534E', border: '#DDD6C7', accent: '#B83823' },
    dark: { bg: '#161311', surface: '#1F1B18', mutedBg: '#2A2420', ink: '#F5EFE6', muted: '#C2B6AA', border: '#362F2A', accent: '#E05A3F' },
  },
  {
    id: 'swiss-slate',
    name: '瑞士石板',
    en: 'Swiss Slate',
    defaultMode: 'light',
    radiusPx: 6,
    note: '严苛网格、极简微灰底与克莱因蓝，适合开发者工具、企业后台、ERP 与数据报告。',
    light: { bg: '#F5F6F8', surface: '#FFFFFF', mutedBg: '#ECEFF4', ink: '#0F1115', muted: '#4B5563', border: '#DCE1E9', accent: '#1D4ED8' },
    dark: { bg: '#0F1218', surface: '#171C26', mutedBg: '#202735', ink: '#F1F5F9', muted: '#A3B1C6', border: '#2A3446', accent: '#60A5FA' },
  },
  {
    id: 'obsidian-titanium',
    name: '黑曜钛金',
    en: 'Obsidian Titanium',
    defaultMode: 'dark',
    radiusPx: 6,
    note: '哑光阳极氧化铝暗面配仪器信号琥珀，适合性能监控、CLI、声卡与硬核工程控制台。',
    light: { bg: '#F4F4F5', surface: '#FFFFFF', mutedBg: '#E8E8EC', ink: '#141518', muted: '#52525B', border: '#D4D4D8', accent: '#B45309' },
    dark: { bg: '#101113', surface: '#181A1E', mutedBg: '#22252B', ink: '#F4F4F5', muted: '#A1A1AA', border: '#2D3139', accent: '#F59E0B' },
  },
  {
    id: 'celadon-kiln',
    name: '青瓷窑变',
    en: 'Celadon Kiln',
    defaultMode: 'light',
    radiusPx: 8,
    note: '柔和青白瓷釉底搭配窑变深翠，适合医疗健康、政企办公、知识协作与自然生活方式产品。',
    light: { bg: '#F3F6F3', surface: '#FFFFFF', mutedBg: '#E6ECE7', ink: '#16231C', muted: '#46594E', border: '#CFDAD2', accent: '#245944' },
    dark: { bg: '#101714', surface: '#18221D', mutedBg: '#212E28', ink: '#ECF3EE', muted: '#A8BCB0', border: '#2D3D35', accent: '#4ADE80' },
  },
  {
    id: 'cobalt-lab',
    name: '钴蓝实验室',
    en: 'Cobalt Lab',
    defaultMode: 'light',
    radiusPx: 6,
    note: '冰川冷白画布搭配深青钴蓝，适合空间计算、科研分析、金融风控与高频 B 端工作台。',
    light: { bg: '#F2F6FA', surface: '#FFFFFF', mutedBg: '#E4EDF5', ink: '#0B1320', muted: '#475569', border: '#D1DEE9', accent: '#0369A1' },
    dark: { bg: '#0B121D', surface: '#121C2C', mutedBg: '#1B283D', ink: '#ECF4FF', muted: '#9FB4CE', border: '#263751', accent: '#38BDF8' },
  },
  {
    id: 'warm-sand',
    name: '棉纸暖砂',
    en: 'Warm Sand',
    defaultMode: 'light',
    radiusPx: 8,
    note: '温润棉纸底与焦糖棕压痕边界，适合精品课程、法务咨询、创作者经济与高端品牌站。',
    light: { bg: '#F7F4EE', surface: '#FFFFFF', mutedBg: '#EDE7DC', ink: '#23201C', muted: '#5C554C', border: '#DCD4C6', accent: '#8C5332' },
    dark: { bg: '#171411', surface: '#211D18', mutedBg: '#2C2620', ink: '#F5EFE6', muted: '#C2B7A8', border: '#3A322A', accent: '#D98A54' },
  },
  {
    id: 'silver-halide',
    name: '赤陶暗房',
    en: 'Silver Halide',
    defaultMode: 'dark',
    radiusPx: 6,
    note: '暗房安全灯光晕、哑光暗底与高对比赤橙点睛，适合剪辑软件、影像工作室与硬件发布页。',
    light: { bg: '#F6F2EE', surface: '#FFFFFF', mutedBg: '#EBE3DC', ink: '#1D1715', muted: '#5D504B', border: '#DCD1C8', accent: '#B83818' },
    dark: { bg: '#0E0C0B', surface: '#181412', mutedBg: '#241E1B', ink: '#F4EDE6', muted: '#C2B6AC', border: '#332B26', accent: '#E0522D' },
  },
  {
    id: 'deep-marine',
    name: '深海透视',
    en: 'Deep Marine',
    defaultMode: 'dark',
    radiusPx: 4,
    note: '深靛蓝黑底配冷冽透视青蓝，适合架构引擎、云原生监控、安全雷达与底层基础设施。',
    light: { bg: '#F0F5F9', surface: '#FFFFFF', mutedBg: '#E1ECF4', ink: '#0B1622', muted: '#44586E', border: '#CBDCE8', accent: '#0F5A8A' },
    dark: { bg: '#090D14', surface: '#101723', mutedBg: '#182233', ink: '#E6F1FF', muted: '#98AEC9', border: '#243248', accent: '#38BDF8' },
  },
  {
    id: 'moss-conservatory',
    name: '苔藓温室',
    en: 'Moss Conservatory',
    defaultMode: 'light',
    radiusPx: 8,
    note: '自然日光纸感与深苔绿，适合慢内容社区、茶饮咖啡、可持续能源与知识花园产品。',
    light: { bg: '#F4F2EC', surface: '#FAF9F5', mutedBg: '#E8E5DB', ink: '#1C241E', muted: '#4A584E', border: '#D4D0C4', accent: '#2E5A3C' },
    dark: { bg: '#111612', surface: '#19201B', mutedBg: '#232C25', ink: '#EFF3EE', muted: '#ADBBA9', border: '#2F3A31', accent: '#52B788' },
  },
  {
    id: 'graphite-studio',
    name: '石墨精工',
    en: 'Graphite Studio',
    defaultMode: 'dark',
    radiusPx: 6,
    note: '中性石墨暗面与冷碧青点缀，适合 AI IDE、协同白板、音频宿主与精密工业工具。',
    light: { bg: '#F3F4F6', surface: '#FFFFFF', mutedBg: '#E5E7EB', ink: '#111317', muted: '#4B5563', border: '#D1D5DB', accent: '#0F766E' },
    dark: { bg: '#111214', surface: '#191B1F', mutedBg: '#23262C', ink: '#F3F4F6', muted: '#A3AAB5', border: '#2E323A', accent: '#2DD4BF' },
  },
];

const THEME_ALIASES = {
  ink: 'editorial-paper',
  swiss: 'swiss-slate',
  instrument: 'obsidian-titanium',
  glacier: 'cobalt-lab',
  cotton: 'warm-sand',
  darkroom: 'silver-halide',
  xray: 'deep-marine',
  moss: 'moss-conservatory',
  celadon: 'celadon-kiln',
  graphite: 'graphite-studio',
};

function parseHexRgb(hex) {
  const clean = String(hex || '#000000').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function rgbToHex(r, g, b) {
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${ch(r)}${ch(g)}${ch(b)}`.toUpperCase();
}

function mixHex(hexA, hexB, ratioB) {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const t = Math.max(0, Math.min(1, ratioB));
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function relLuminance(hex) {
  const [r, g, b] = parseHexRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatioHex(hexA, hexB) {
  const l1 = relLuminance(hexA);
  const l2 = relLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function bestTextOnHex(bgHex) {
  const darkInk = '#0F1115';
  const lightInk = '#FFFFFF';
  return contrastRatioHex(bgHex, lightInk) >= contrastRatioHex(bgHex, darkInk) ? lightInk : darkInk;
}

function hexToOklch(hex) {
  const [r8, g8, b8] = parseHexRgb(hex);
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = lin(r8), g = lin(g8), b = lin(b8);
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s);
  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const b_ = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
  const C = Math.hypot(a, b_);
  let H = Math.atan2(b_, a) * (180 / Math.PI);
  if (H < 0) H += 360;
  const lStr = Math.max(0, Math.min(1, L)).toFixed(4);
  const cStr = Math.max(0, C).toFixed(4);
  const hStr = C < 0.0005 ? '0' : H.toFixed(2);
  return `oklch(${lStr} ${cStr} ${hStr})`;
}

function selectWorldviewTheme(explicitId, intent, stack, darkSignal) {
  if (explicitId) {
    const resolvedId = THEME_ALIASES[explicitId] || explicitId;
    const found = WORLDVIEW_THEMES.find((t) => t.id === resolvedId);
    if (!found) {
      const validIds = WORLDVIEW_THEMES.map((t) => t.id).join(', ');
      throw new Error(`Unknown --theme "${explicitId}". Supported worldviews: ${validIds}`);
    }
    return { theme: found, reason: `用户显式指定 --theme ${found.id}` };
  }
  const q = (intent || '').toLowerCase();
  if (/(影像|剪辑|摄影|电影|相机|暗房|硬件发布|audio|camera|film|video)/i.test(q)) {
    return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'silver-halide'), reason: '根据影像/硬件语义自动匹配赤陶暗房（silver-halide）' };
  }
  if (/(安全|监控|基础设施|架构|云原生|深空|航天|infra|security|radar|cloud)/i.test(q)) {
    return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'deep-marine'), reason: '根据基础设施/监控语义自动匹配深海透视（deep-marine）' };
  }
  if (/(医疗|健康|茶|咖啡|绿|自然|环保|温室|慢内容|health|tea|eco|garden)/i.test(q)) {
    return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'celadon-kiln'), reason: '根据自然/健康语义自动匹配青瓷窑变（celadon-kiln）' };
  }
  if (/(课程|咨询|法务|创作者|书店|画册|博客|出版|editorial|course|studio|legal)/i.test(q)) {
    return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'warm-sand'), reason: '根据内容/咨询语义自动匹配棉纸暖砂（warm-sand）' };
  }
  if (/(暗黑|深色|黑曜|终端|cli|ide|性能|dark|terminal|console)/i.test(q) || darkSignal) {
    return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'obsidian-titanium'), reason: '检测到深色工程/控制台特征，自动匹配黑曜钛金（obsidian-titanium）' };
  }
  if (stack.uiKits.includes('Ant Design')) {
    return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'cobalt-lab'), reason: '检测到 Ant Design 企业中后台，自动匹配高对比钴蓝实验室（cobalt-lab）' };
  }
  if (stack.uiKits.includes('Element Plus')) {
    return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'swiss-slate'), reason: '检测到 Element Plus 工程后台，自动匹配精密瑞士石板（swiss-slate）' };
  }
  if (stack.uiKits.includes('shadcn/ui')) {
    return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'editorial-paper'), reason: '检测到 shadcn/ui + Tailwind 现代工程，自动匹配温润宣纸版画（editorial-paper）' };
  }
  return { theme: WORLDVIEW_THEMES.find((t) => t.id === 'swiss-slate'), reason: '默认匹配高普适度瑞士石板（swiss-slate）' };
}

function buildShadcnOklchCss(theme) {
  const L = theme.light;
  const D = theme.dark;
  const lPrimaryFg = bestTextOnHex(L.accent);
  const dPrimaryFg = bestTextOnHex(D.accent);
  const radiusRem = (theme.radiusPx / 16).toFixed(3).replace(/\.?0+$/, '');
  return `/* ui-craft v4.6.0 · Zero-Destruction shadcn/ui + Tailwind OKLCH Theme Patch
 * Worldview: ${theme.id} (${theme.name} / ${theme.en})
 * Integration: Import this file AFTER tailwind/globals.css — zero edits to business TSX/JSX.
 */
:root {
  --font-serif: ${FONT_SERIF_STACK};
  --font-sans: ${FONT_SANS_STACK};
  --font-mono: ${FONT_MONO_STACK};

  --background: ${hexToOklch(L.bg)};
  --foreground: ${hexToOklch(L.ink)};
  --card: ${hexToOklch(L.surface)};
  --card-foreground: ${hexToOklch(L.ink)};
  --popover: ${hexToOklch(L.surface)};
  --popover-foreground: ${hexToOklch(L.ink)};
  --primary: ${hexToOklch(L.accent)};
  --primary-foreground: ${hexToOklch(lPrimaryFg)};
  --secondary: ${hexToOklch(L.mutedBg)};
  --secondary-foreground: ${hexToOklch(L.ink)};
  --muted: ${hexToOklch(L.mutedBg)};
  --muted-foreground: ${hexToOklch(L.muted)};
  --accent: ${hexToOklch(L.mutedBg)};
  --accent-foreground: ${hexToOklch(L.ink)};
  --destructive: oklch(0.5770 0.2450 27.33);
  --destructive-foreground: oklch(0.9850 0.0000 0);
  --border: ${hexToOklch(L.border)};
  --input: ${hexToOklch(L.border)};
  --ring: ${hexToOklch(L.accent)};
  --radius: ${radiusRem}rem;
}

.dark {
  --background: ${hexToOklch(D.bg)};
  --foreground: ${hexToOklch(D.ink)};
  --card: ${hexToOklch(D.surface)};
  --card-foreground: ${hexToOklch(D.ink)};
  --popover: ${hexToOklch(D.surface)};
  --popover-foreground: ${hexToOklch(D.ink)};
  --primary: ${hexToOklch(D.accent)};
  --primary-foreground: ${hexToOklch(dPrimaryFg)};
  --secondary: ${hexToOklch(D.mutedBg)};
  --secondary-foreground: ${hexToOklch(D.ink)};
  --muted: ${hexToOklch(D.mutedBg)};
  --muted-foreground: ${hexToOklch(D.muted)};
  --accent: ${hexToOklch(D.mutedBg)};
  --accent-foreground: ${hexToOklch(D.ink)};
  --destructive: oklch(0.6370 0.2080 25.33);
  --destructive-foreground: oklch(0.9850 0.0000 0);
  --border: ${hexToOklch(D.border)};
  --input: ${hexToOklch(D.border)};
  --ring: ${hexToOklch(D.accent)};
}

body {
  font-family: var(--font-sans);
  background-color: var(--background);
  color: var(--foreground);
}
`;
}

function buildVanillaTokenCss(theme) {
  const L = theme.light;
  const D = theme.dark;
  const lFg = bestTextOnHex(L.accent);
  const dFg = bestTextOnHex(D.accent);
  return `/* ui-craft v4.6.0 · Zero-Destruction Design Token Patch
 * Worldview: ${theme.id} (${theme.name} / ${theme.en})
 * Integration: Import once in your root entry CSS — zero business component rewrites.
 */
:root {
  --font-serif: ${FONT_SERIF_STACK};
  --font-sans: ${FONT_SANS_STACK};
  --font-mono: ${FONT_MONO_STACK};

  --bg: ${L.bg};
  --surface: ${L.surface};
  --surface-muted: ${L.mutedBg};
  --ink: ${L.ink};
  --muted: ${L.muted};
  --border: ${L.border};
  --accent: ${L.accent};
  --accent-fg: ${lFg};

  --bg-oklch: ${hexToOklch(L.bg)};
  --surface-oklch: ${hexToOklch(L.surface)};
  --ink-oklch: ${hexToOklch(L.ink)};
  --accent-oklch: ${hexToOklch(L.accent)};

  --radius-panel: ${theme.radiusPx}px;
  --radius-control: ${Math.max(4, theme.radiusPx - 2)}px;
  --ease-ui: cubic-bezier(0.22, 1, 0.36, 1);
}

.dark,
[data-theme="dark"] {
  --bg: ${D.bg};
  --surface: ${D.surface};
  --surface-muted: ${D.mutedBg};
  --ink: ${D.ink};
  --muted: ${D.muted};
  --border: ${D.border};
  --accent: ${D.accent};
  --accent-fg: ${dFg};

  --bg-oklch: ${hexToOklch(D.bg)};
  --surface-oklch: ${hexToOklch(D.surface)};
  --ink-oklch: ${hexToOklch(D.ink)};
  --accent-oklch: ${hexToOklch(D.accent)};
}

body {
  font-family: var(--font-sans);
  background: var(--bg);
  color: var(--ink);
  line-height: 1.65;
}
`;
}

function buildAntdOverrideTs(theme) {
  const L = theme.light;
  const D = theme.dark;
  return `/**
 * ui-craft v4.6.0 · Zero-Destruction Ant Design v5 ConfigProvider Override
 * Worldview: ${theme.id} (${theme.name} / ${theme.en})
 * Usage: Wrap root <App /> with <ConfigProvider theme={uiCraftAntdTheme}> — zero JSX rewrites in business pages.
 */
import type { ThemeConfig } from 'antd';

export const uiCraftAntdTheme: ThemeConfig = {
  token: {
    colorBgLayout: '${L.bg}',
    colorBgContainer: '${L.surface}',
    colorBgElevated: '${L.surface}',
    colorFillAlter: '${L.mutedBg}',
    colorText: '${L.ink}',
    colorTextSecondary: '${L.muted}',
    colorPrimary: '${L.accent}',
    colorBorder: '${L.border}',
    colorBorderSecondary: '${L.border}',
    borderRadius: ${theme.radiusPx},
    borderRadiusLG: ${theme.radiusPx + 2},
    fontFamily: '${FONT_SANS_STACK}',
    fontFamilyCode: '${FONT_MONO_STACK}',
    boxShadowSecondary: '0 8px 24px rgba(15, 17, 21, 0.06)',
  },
  components: {
    Card: {
      paddingLG: 20,
      headerFontSize: 15,
      colorBorderSecondary: '${L.border}',
    },
    Table: {
      headerBg: '${L.mutedBg}',
      headerColor: '${L.muted}',
      borderColor: '${L.border}',
      cellPaddingBlock: 12,
    },
    Button: {
      controlHeight: 38,
      primaryShadow: 'none',
      defaultShadow: 'none',
    },
    Input: {
      controlHeight: 38,
    },
  },
};

export const uiCraftAntdDarkTheme: ThemeConfig = {
  token: {
    colorBgLayout: '${D.bg}',
    colorBgContainer: '${D.surface}',
    colorBgElevated: '${D.mutedBg}',
    colorFillAlter: '${D.mutedBg}',
    colorText: '${D.ink}',
    colorTextSecondary: '${D.muted}',
    colorPrimary: '${D.accent}',
    colorBorder: '${D.border}',
    colorBorderSecondary: '${D.border}',
    borderRadius: ${theme.radiusPx},
    borderRadiusLG: ${theme.radiusPx + 2},
    fontFamily: '${FONT_SANS_STACK}',
    fontFamilyCode: '${FONT_MONO_STACK}',
  },
  components: {
    Table: {
      headerBg: '${D.mutedBg}',
      headerColor: '${D.muted}',
      borderColor: '${D.border}',
    },
    Button: {
      controlHeight: 38,
      primaryShadow: 'none',
    },
  },
};
`;
}

function buildElementPlusOverrideCss(theme) {
  const L = theme.light;
  const D = theme.dark;
  return `/* ui-craft v4.6.0 · Zero-Destruction Element Plus CSS Variables Override
 * Worldview: ${theme.id} (${theme.name} / ${theme.en})
 * Integration: Import AFTER 'element-plus/dist/index.css' in main.ts — zero edits to Vue business SFCs.
 */
:root {
  --el-color-primary: ${L.accent};
  --el-color-primary-light-3: ${mixHex(L.accent, '#FFFFFF', 0.3)};
  --el-color-primary-light-5: ${mixHex(L.accent, '#FFFFFF', 0.5)};
  --el-color-primary-light-7: ${mixHex(L.accent, '#FFFFFF', 0.7)};
  --el-color-primary-light-8: ${mixHex(L.accent, '#FFFFFF', 0.8)};
  --el-color-primary-light-9: ${mixHex(L.accent, '#FFFFFF', 0.9)};
  --el-color-primary-dark-2: ${mixHex(L.accent, '#000000', 0.2)};
  --el-bg-color-page: ${L.bg};
  --el-bg-color: ${L.surface};
  --el-bg-color-overlay: ${L.surface};
  --el-fill-color-light: ${L.mutedBg};
  --el-text-color-primary: ${L.ink};
  --el-text-color-regular: ${L.muted};
  --el-border-color: ${L.border};
  --el-border-color-light: ${L.border};
  --el-border-color-lighter: ${L.border};
  --el-border-radius-base: ${theme.radiusPx}px;
  --el-border-radius-small: ${Math.max(2, theme.radiusPx - 2)}px;
  --el-font-family: ${FONT_SANS_STACK};
  --el-box-shadow-light: 0 6px 18px rgba(15, 17, 21, 0.05);
}

html.dark {
  --el-color-primary: ${D.accent};
  --el-color-primary-light-3: ${mixHex(D.accent, D.bg, 0.3)};
  --el-color-primary-light-5: ${mixHex(D.accent, D.bg, 0.5)};
  --el-color-primary-light-7: ${mixHex(D.accent, D.bg, 0.7)};
  --el-color-primary-light-9: ${mixHex(D.accent, D.bg, 0.88)};
  --el-color-primary-dark-2: ${mixHex(D.accent, '#FFFFFF', 0.2)};
  --el-bg-color-page: ${D.bg};
  --el-bg-color: ${D.surface};
  --el-bg-color-overlay: ${D.mutedBg};
  --el-fill-color-light: ${D.mutedBg};
  --el-text-color-primary: ${D.ink};
  --el-text-color-regular: ${D.muted};
  --el-border-color: ${D.border};
  --el-border-color-light: ${D.border};
  --el-border-color-lighter: ${D.border};
}
`;
}

function buildThemePatchBundle({ theme, themeReason, stack, targetDir, files }) {
  const isTokenConfigFile = (f) => {
    const base = path.basename(f).toLowerCase();
    return (
      base === 'package.json' ||
      base === 'components.json' ||
      base.startsWith('tailwind.config') ||
      /(globals|tokens|theme|variables|index)\.css$/.test(base)
    );
  };
  const protectedBusinessFiles = files
    .filter((f) => !isTokenConfigFile(f))
    .map((f) => path.relative(targetDir, f))
    .sort();

  const hasShadcn = stack.uiKits.includes('shadcn/ui');
  const hasTailwind = stack.styling.includes('Tailwind CSS');
  const hasAntd = stack.uiKits.includes('Ant Design');
  const hasElementPlus = stack.uiKits.includes('Element Plus');

  const filesMap = {};
  const integrationSteps = [];
  const shadcnAddHint = (hasShadcn || hasTailwind)
    ? `npx shadcn@latest add button card table input dialog badge`
    : null;

  if (hasShadcn || hasTailwind) {
    filesMap['ui-craft-theme.patch.css'] = buildShadcnOklchCss(theme);
    integrationSteps.push('在入口样式文件（如 src/app/globals.css 或 src/index.css）末尾引入 `./ui-craft-theme.patch.css`，自动接管亮/暗双模 OKLCH 变量。');
    if (shadcnAddHint) {
      integrationSteps.push(`如需补充标准无障碍组件，可按需运行：\`${shadcnAddHint}\`（全部自动继承上述 OKLCH Token）。`);
    }
  } else {
    filesMap['ui-craft-theme.patch.css'] = buildVanillaTokenCss(theme);
    integrationSteps.push('在全局入口 CSS 顶部引入 `./ui-craft-theme.patch.css`，通过 `:root` 与 `.dark` 统一全站颜色、圆角与中文字体栈。');
  }

  if (hasAntd) {
    filesMap['antd-theme.override.ts'] = buildAntdOverrideTs(theme);
    integrationSteps.push('在应用根组件使用 `<ConfigProvider theme={uiCraftAntdTheme}>` 包裹，无需改动任何业务页面 JSX。');
  }

  if (hasElementPlus) {
    filesMap['element-plus.override.css'] = buildElementPlusOverrideCss(theme);
    integrationSteps.push('在 `src/main.ts` 中于 `element-plus/dist/index.css` 之后引入 `./element-plus.override.css`，无需修改任何 Vue 业务组件。');
  }

  const planMd = [
    `# UI-Craft v4.6.0 零破坏增量洗皮补丁方案（THEME-RENOVATION-PLAN）`,
    '',
    `- **目标工程**：\`${targetDir}\``,
    `- **识别技术栈**：${stack.framework} | 样式：${stack.styling.join(', ')}${stack.uiKits.length ? ` | 组件库：${stack.uiKits.join(', ')}` : ''}`,
    `- **选定物理世界观**：\`${theme.id}\` — ${theme.name}（${theme.en} · 默认 ${theme.defaultMode} 模式）`,
    `- **自动选型依据**：${themeReason}`,
    `- **核心色值（亮 / 暗 OKLCH）**：主强调 \`${theme.light.accent}\` (\`${hexToOklch(theme.light.accent)}\`) / \`${theme.dark.accent}\` (\`${hexToOklch(theme.dark.accent)}\`)`,
    '',
    `## 零破坏边界声明（受保护业务文件）`,
    `本次增量洗皮仅通过独立 Token / ConfigProvider 覆写文件生效，**严禁触碰任何业务组件、路由、API 调用、状态管理与表单校验逻辑**。`,
    protectedBusinessFiles.length
      ? protectedBusinessFiles.map((f) => `- [PROTECTED] \`${f}\``).join('\n')
      : '- （当前目录未扫描到独立业务组件文件，仍严格遵守零破坏业务源码边界）',
    '',
    `## 产出最小补丁文件`,
    ...Object.keys(filesMap).map((k) => `- \`${k}\``),
    '',
    `## PR 级接入步骤`,
    ...integrationSteps.map((s, idx) => `${idx + 1}. ${s}`),
    '',
    `## 洗皮后必跑实机回归验收`,
    '```bash',
    'node "<skill>/scripts/ui-lint.mjs" <运行中页面URL或HTML> --out .ui-craft/lint-after --diff .ui-craft/baseline/report.json --fix-plan --min-score 100 --fail-on-error',
    '```',
    '',
  ].join('\n');

  filesMap['THEME-RENOVATION-PLAN.md'] = planMd;

  return {
    themeId: theme.id,
    themeName: theme.name,
    themeEn: theme.en,
    defaultMode: theme.defaultMode,
    selectionReason: themeReason,
    supportedThemes: WORLDVIEW_THEMES.map((t) => t.id),
    detectedTargets: {
      shadcnTailwind: hasShadcn || hasTailwind,
      antd: hasAntd,
      elementPlus: hasElementPlus,
      vanillaCss: !hasShadcn && !hasTailwind && !hasAntd && !hasElementPlus,
    },
    ...(shadcnAddHint ? { shadcnAddHint } : {}),
    protectedPolicy: '本次增量洗皮零触碰业务组件、路由、API 与表单逻辑，仅通过外置最小 Token / ConfigProvider 补丁生效。',
    protectedBusinessFiles,
    integrationSteps,
    patches: filesMap,
    writtenFiles: [],
  };
}

async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

async function walkFiles(rootDir, maxFiles = 240, maxDepth = 5) {
  const files = [];
  async function visit(dir, depth) {
    if (depth > maxDepth || files.length >= maxFiles) return;
    let entries;
    try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      if (files.length >= maxFiles) break;
      if (ent.isDirectory()) {
        if (!IGNORE_DIRS.has(ent.name) && !ent.name.startsWith('.')) {
          await visit(path.join(dir, ent.name), depth + 1);
        }
      } else if (ent.isFile()) {
        const ext = path.extname(ent.name).toLowerCase();
        if (CODE_EXTS.has(ext) || ent.name === 'package.json' || ent.name === 'components.json' || ent.name.startsWith('tailwind.config')) {
          files.push(path.join(dir, ent.name));
        }
      }
    }
  }
  await visit(rootDir, 0);
  return files;
}

async function checkMediaKeyReady(targetDir) {
  if (
    process.env.UI_CRAFT_IMAGE_KEY ||
    process.env.KAIYUAN_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.ARK_API_KEY ||
    process.env.FAL_KEY ||
    process.env.UI_CRAFT_MEDIA_KEY
  ) return true;
  const envPaths = [path.join(os.homedir(), '.ui-craft-pro.env'), path.join(targetDir, '.env')];
  for (const p of envPaths) {
    try {
      const txt = await fs.readFile(p, 'utf8');
      if (/(?:UI_CRAFT_IMAGE_KEY|KAIYUAN_API_KEY|OPENAI_API_KEY|ARK_API_KEY|FAL_KEY|UI_CRAFT_MEDIA_KEY|API_KEY)\s*=\s*["']?\S{8,}/i.test(txt)) return true;
    } catch {}
  }
  return false;
}

function classifyIntent(intent, isGreenfield, tier) {
  const q = (intent || '').toLowerCase();
  const isMicro = /(改文案|改颜色|换按钮|修\s*bug|修错|对齐|调间距|改字号|fix\s+bug|rename|typo)/i.test(q);
  const isNoMotion = /(不要动效|无动效|静态|不要\s*3d|轻快|简洁稳定)/i.test(q);
  const isMotion = /(3d|webgl|粒子|黑洞|流体|光栅|折射|大片|强视觉|炫酷|震撼|视差|动效|three\.?js|shader|cinema)/i.test(q);
  const isWorkbench = /(后台|工作台|仪表盘|看板|办公|okr|crm|erp|saas|表格|审批|合同|法务|财务|监控|日历|工具|dashboard|admin|console|workbench|docs|status)/i.test(q);
  const isBrand = /(官网|首页|发布页|品牌|作品集|画册|介绍页|落地页|landing|homepage|portfolio|studio|launch)/i.test(q);
  const isScifi = /(科幻|航天|深空|宇宙|太空|ai\s*算力|量子|神经|黑洞|星轨|sci-?fi|space|orbital)/i.test(q);
  const isRef = /(参考|对标|复刻|仿照|做成.{1,16}(?:那样|风格)|https?:\/\/)/i.test(q);
  const isAuditOnly = /(只看问题|只诊断|不要改|评估一下|audit\s+only)/i.test(q);

  if (isAuditOnly) return { scenario: 'readonly-audit', mode: 'audit', allowHeavyMotion: false };
  if (isMicro && !isGreenfield) return { scenario: 'micro-tweak', mode: 'L0-direct', allowHeavyMotion: false };
  if (isRef) return { scenario: 'reference-benchmark', mode: isGreenfield ? '0->1-ref' : 'L2-ref', allowHeavyMotion: tier === 'motion' && isMotion && !isNoMotion };

  if (!isGreenfield) {
    const isMajor = /(重塑|重构|大改|焕然一新|推翻重来|redesign)/i.test(q);
    const isLight = /(微调|抛光|轻改|polish)/i.test(q);
    const level = isMajor ? 'L3-restructure' : (isLight ? 'L1-polish' : 'L2-source-renovation');
    return {
      scenario: isWorkbench ? 'renovation-workbench' : 'renovation-site',
      mode: level,
      allowHeavyMotion: tier === 'motion' && isMotion && !isNoMotion && !isWorkbench,
    };
  }

  // Greenfield 0->1
  if (isWorkbench && !isMotion) {
    return { scenario: 'greenfield-workbench', mode: '0->1-3cards-pro-workbench', allowHeavyMotion: false };
  }
  if (tier === 'motion' && !isNoMotion && (isMotion || (isScifi && !isWorkbench))) {
    return {
      scenario: isBrand ? 'greenfield-fusion-flagship' : 'greenfield-motion-piece',
      mode: isBrand ? '0->1-3cards-fusion' : '0->1-3cards-motion',
      allowHeavyMotion: true,
    };
  }
  if (isBrand || isScifi) {
    return {
      scenario: 'greenfield-brand-landing',
      mode: tier === 'motion' && !isNoMotion ? '0->1-3cards-fusion' : '0->1-3cards-pro',
      allowHeavyMotion: tier === 'motion' && !isNoMotion,
    };
  }
  return {
    scenario: 'greenfield-general',
    mode: '0->1-3cards-balanced',
    allowHeavyMotion: tier === 'motion' && !isNoMotion,
  };
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const targetDir = args.dir;
  const dirExists = await exists(targetDir);
  const files = dirExists ? await walkFiles(targetDir) : [];

  // Package & stack inspection
  const stack = {
    framework: 'Static HTML/CSS/JS',
    styling: [],
    uiKits: [],
    motionLibs: [],
    tokenEntryFiles: [],
  };

  const pkgPath = path.join(targetDir, 'package.json');
  let deps = {};
  if (await exists(pkgPath)) {
    try {
      const pkg = JSON.parse((await fs.readFile(pkgPath, 'utf8')).replace(/^\uFEFF/, ''));
      deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    } catch {}
  }

  if (deps.next) {
    const hasApp = (await exists(path.join(targetDir, 'app'))) || (await exists(path.join(targetDir, 'src', 'app')));
    stack.framework = hasApp ? 'Next.js (App Router)' : 'Next.js (Pages Router)';
  } else if (deps.nuxt) {
    stack.framework = 'Nuxt 3 (Vue)';
  } else if (deps.vue) {
    stack.framework = deps.vite ? 'Vue 3 + Vite' : 'Vue';
  } else if (deps['@sveltejs/kit'] || deps.svelte) {
    stack.framework = 'Svelte / SvelteKit';
  } else if (deps.react) {
    stack.framework = deps.vite ? 'React + Vite' : 'React';
  }

  if (deps.tailwindcss || files.some((f) => path.basename(f).startsWith('tailwind.config'))) stack.styling.push('Tailwind CSS');
  if (files.some((f) => path.basename(f) === 'components.json') || Object.keys(deps).some((k) => k.startsWith('@radix-ui/'))) stack.uiKits.push('shadcn/ui');
  if (deps.antd) stack.uiKits.push('Ant Design');
  if (deps['element-plus']) stack.uiKits.push('Element Plus');
  if (deps['@mui/material']) stack.uiKits.push('MUI');
  if (deps.three) stack.motionLibs.push('Three.js');
  if (deps.gsap) stack.motionLibs.push('GSAP');
  if (deps['framer-motion'] || deps.motion) stack.motionLibs.push('Motion / Framer Motion');
  if (stack.styling.length === 0) stack.styling.push('Vanilla CSS / Custom Properties');

  // Scan UI source files for design debt
  const uiFiles = files.filter((f) => {
    const ext = path.extname(f).toLowerCase();
    return ['.tsx', '.jsx', '.vue', '.svelte', '.html', '.htm', '.css', '.scss'].includes(ext);
  });
  const isGreenfield = uiFiles.length === 0;

  const debt = {
    scannedFiles: 0,
    aiPurpleSlopHits: 0,
    defaultCnFontHits: 0,
    importantHits: 0,
    heavyShadowHits: 0,
    rawFileWebglRiskFiles: [],
    hasCssTokens: false,
  };
  let darkSignalHits = 0;

  for (const f of uiFiles.slice(0, 80)) {
    let text;
    try { text = await fs.readFile(f, 'utf8'); } catch { continue; }
    debt.scannedFiles++;
    const base = path.basename(f).toLowerCase();
    if (/(globals|tokens|theme|variables|index)\.css$/.test(base) || base.startsWith('tailwind.config')) {
      stack.tokenEntryFiles.push(path.relative(targetDir, f));
    }
    if (/:root\s*\{[\s\S]*?--[a-z]/i.test(text)) debt.hasCssTokens = true;
    if (/(?:bg-(?:slate|zinc|neutral|gray)-9[05]0|background(?:-color)?\s*:\s*#0[0-9a-f]{5}|class=["'][^"']*\bdark\b)/i.test(text)) {
      darkSignalHits++;
    }
    const purpleMatches = text.match(/(?:from|via|to)-(?:purple|indigo|violet|fuchsia|pink)-[4-7]00|#(7c3aed|8b5cf6|a855f7|6366f1)/gi);
    if (purpleMatches) debt.aiPurpleSlopHits += purpleMatches.length;
    const fontMatches = text.match(/font-family\s*:\s*[^;\n]*(?:Microsoft YaHei|微软雅黑|SimSun|宋体)/gi);
    if (fontMatches) {
      for (const fm of fontMatches) {
        if (!/(Noto Sans SC|Noto Serif SC|Instrument Serif|Plus Jakarta Sans)/i.test(fm)) debt.defaultCnFontHits++;
      }
    }
    const imp = text.match(/!important/g);
    if (imp) debt.importantHits += imp.length;
    const sh = text.match(/shadow-xl|shadow-2xl|box-shadow:\s*0\s+[1-9]\d*px\s+[2-9]\d*px/gi);
    if (sh) debt.heavyShadowHits += sh.length;
    if (/texImage2D\s*\(/.test(text) && !/(textures\.js|earth-textures\.js|data:image\/)/i.test(text)) {
      debt.rawFileWebglRiskFiles.push(path.relative(targetDir, f));
    }
  }

  const mediaKeyReady = await checkMediaKeyReady(targetDir);
  const routing = classifyIntent(args.intent, isGreenfield, args.tier);

  // Build tailored reading list & guardrails
  const manuals = [];
  const guardrails = [
    '严禁 Canvas 2D/SVG 简笔画假器物、严禁荧光卡通粗黑阴影框、严禁无贴图纯色低模 3D 方块',
    '中文展示标题与正文强制把 Instrument Serif / Noto Serif SC / Plus Jakarta Sans / Noto Sans SC 排在微软雅黑与宋体之前',
  ];

  if (routing.mode === 'L0-direct') {
    manuals.push('无需通读手册：直接精准修改目标元素并目视核对即可');
  } else if (routing.mode === 'audit') {
    manuals.push('references/blind-reviewer.md（只读诊断，不改源码）');
  } else if (!isGreenfield) {
    manuals.push('references/renovation-sop.md', 'references/framework-recipes.md');
    guardrails.push('存量项目绝对不破坏现有 API、路由、表单校验与状态逻辑；优先改全局 Token 与共享组件，少堆页面补丁');
    if (stack.uiKits.length) guardrails.push(`检测到已有组件库（${stack.uiKits.join(' / ')}），严禁混装第二套 UI 库，请走 Token 覆写洗皮`);
  } else {
    manuals.push('references/direction-and-explore.md');
    if (routing.scenario.includes('workbench')) {
      manuals.push('references/usability-and-cards.md');
      guardrails.push('工具/办公工作台首屏直接进工作区，严禁加营销口号横幅或强塞 3D 大动效');
    } else if (routing.allowHeavyMotion) {
      manuals.push('references/shader-recipes.md', 'references/3d-and-micro-stage.md');
      guardrails.push('强视觉页必须跑 ui-lint.mjs --check-file --check-motion 验证 file:// 零黑屏且首屏真在动；若含本地 WebGL 图片必须打包 assets/textures.js');
    } else {
      manuals.push('references/art-landing-anchors.md');
    }
  }

  const nextCommands = [];
  const queryHint = args.intent || (isGreenfield ? '现代高定官网' : '现代办公后台');
  nextCommands.push(`node "<skill>/scripts/match-recipe.mjs" "${queryHint.replace(/"/g, '')}" --tier ${args.tier}`);
  if (!isGreenfield) {
    nextCommands.push('node "<skill>/scripts/ui-lint.mjs" <当前页面URL或HTML> --out .ui-craft/baseline');
  }
  if (routing.allowHeavyMotion) {
    nextCommands.push('node "<skill>/scripts/ui-lint.mjs" <成品HTML> --out .ui-craft/lint --full --check-file --check-motion --min-score 100 --fail-on-error');
  } else {
    nextCommands.push('node "<skill>/scripts/ui-lint.mjs" <成品URL或HTML> --out .ui-craft/lint --full --min-score 100 --fail-on-error');
  }

  let themePatch = null;
  if (args.genThemePatch) {
    const { theme, reason } = selectWorldviewTheme(args.theme, args.intent, stack, darkSignalHits >= 2);
    themePatch = buildThemePatchBundle({
      theme,
      themeReason: reason,
      stack,
      targetDir,
      files,
    });
    if (args.patchOut) {
      await fs.mkdir(args.patchOut, { recursive: true });
      for (const [fname, content] of Object.entries(themePatch.patches)) {
        const dest = path.join(args.patchOut, fname);
        await fs.writeFile(dest, content, 'utf8');
        themePatch.writtenFiles.push(dest);
      }
    }
  }

  const result = {
    targetDir,
    tier: args.tier,
    projectType: isGreenfield ? 'greenfield (0->1 新建)' : `renovation (存量项目，共 ${uiFiles.length} 个前端文件)`,
    stack,
    mediaKeyReady,
    designDebt: debt,
    routing,
    recommendedManuals: manuals,
    guardrails,
    nextCommands,
    ...(themePatch ? { themePatch } : {}),
  };

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log('=== UI-Craft 项目雷达与自适应路由报告 ===');
  console.log(`目标目录: ${result.targetDir}`);
  console.log(`当前档位: ${result.tier.toUpperCase()} | 项目形态: ${result.projectType}`);
  console.log(`技术栈:   ${stack.framework} | 样式: ${stack.styling.join(', ')}${stack.uiKits.length ? ' | 组件库: ' + stack.uiKits.join(', ') : ''}${stack.motionLibs.length ? ' | 动效库: ' + stack.motionLibs.join(', ') : ''}`);
  console.log(`生图 Key: ${mediaKeyReady ? '已就绪 (doubao-seedream-5-5 可用)' : '未配置 (自动走 0 图排印或免费开源实拍 curate-media.mjs)'}`);
  if (!isGreenfield) {
    console.log(`设计债扫描 (${debt.scannedFiles} 文件): 紫蓝AI味=${debt.aiPurpleSlopHits} | 默认微软雅黑/宋体=${debt.defaultCnFontHits} | !important=${debt.importantHits} | 重阴影=${debt.heavyShadowHits} | Token=${debt.hasCssTokens ? '有' : '缺'}`);
    if (debt.rawFileWebglRiskFiles.length) {
      console.log(`⚠️ 检测到潜在 file:// WebGL 跨域黑屏风险: ${debt.rawFileWebglRiskFiles.join(', ')}`);
    }
  }
  console.log(`推荐施工路线: [${routing.mode}] (${routing.scenario}) | 重型 3D/WebGL2: ${routing.allowHeavyMotion ? '按需允许' : '自动静默禁用'}`);
  console.log(`必读手册 (只读这几份): ${manuals.join(' + ')}`);
  console.log('核心护栏:');
  for (const g of guardrails) console.log(`  - ${g}`);
  console.log('下一步命令:');
  for (const c of nextCommands) console.log(`  $ ${c}`);

  if (themePatch) {
    console.log('\n=== 零破坏增量洗皮补丁 (--gen-theme-patch) ===');
    console.log(`选定世界观: ${themePatch.themeId} (${themePatch.themeName} / ${themePatch.themeEn}) — ${themePatch.selectionReason}`);
    console.log(`受保护业务文件 (${themePatch.protectedBusinessFiles.length} 个，零触碰): ${themePatch.protectedBusinessFiles.slice(0, 8).join(', ') || '无'}${themePatch.protectedBusinessFiles.length > 8 ? ' ...' : ''}`);
    if (themePatch.shadcnAddHint) {
      console.log(`shadcn 组件提示: ${themePatch.shadcnAddHint}`);
    }
    if (themePatch.writtenFiles.length) {
      console.log('已写入最小补丁文件 (--patch-out):');
      for (const wf of themePatch.writtenFiles) console.log(`  - ${wf}`);
    } else {
      console.log('只读预览模式（未传 --patch-out，未修改磁盘文件）：');
      for (const [fname, content] of Object.entries(themePatch.patches)) {
        console.log(`\n--- ${fname} ---\n${content}`);
      }
    }
  }
}

run().catch((err) => {
  console.error('project-radar failed:', err.message);
  process.exit(1);
});
