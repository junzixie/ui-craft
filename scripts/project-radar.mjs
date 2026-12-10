#!/usr/bin/env node
/**
 * ui-craft v4.4 / ui-craft-pro v3.3 / ui-craft-motion v2.4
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
  --intent "<text>"         User request / goal in Chinese or English
  --tier <base|pro|motion>  Installed skill tier (auto-inferred from script folder if omitted)
  --json                    Output machine-readable JSON only
  --help                    Show this help`);
}

function parseArgs(argv) {
  const args = { dir: process.cwd(), intent: '', tier: '', json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { printHelp(); process.exit(0); }
    else if (a === '--intent' && argv[i + 1]) args.intent = argv[++i];
    else if (a === '--tier' && argv[i + 1]) args.tier = argv[++i].toLowerCase();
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
  if (process.env.KAIYUAN_API_KEY || process.env.OPENAI_API_KEY || process.env.UI_CRAFT_MEDIA_KEY) return true;
  const envPaths = [path.join(os.homedir(), '.ui-craft-pro.env'), path.join(targetDir, '.env')];
  for (const p of envPaths) {
    try {
      const txt = await fs.readFile(p, 'utf8');
      if (/(?:KAIYUAN_API_KEY|OPENAI_API_KEY|UI_CRAFT_MEDIA_KEY|API_KEY)\s*=\s*\S{8,}/i.test(txt)) return true;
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

  for (const f of uiFiles.slice(0, 80)) {
    let text;
    try { text = await fs.readFile(f, 'utf8'); } catch { continue; }
    debt.scannedFiles++;
    const base = path.basename(f).toLowerCase();
    if (/(globals|tokens|theme|variables|index)\.css$/.test(base) || base.startsWith('tailwind.config')) {
      stack.tokenEntryFiles.push(path.relative(targetDir, f));
    }
    if (/:root\s*\{[\s\S]*?--[a-z]/i.test(text)) debt.hasCssTokens = true;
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
}

run().catch((err) => {
  console.error('project-radar failed:', err.message);
  process.exit(1);
});
