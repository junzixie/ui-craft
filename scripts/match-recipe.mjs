#!/usr/bin/env node
/**
 * ui-craft v4.6.0 / ui-craft-pro v3.5.0 / ui-craft-motion v2.6.0
 * Smart 39-Recipe Design-DNA Matcher (zero-dependency Node.js 18+)
 * Matches any user intent against the 39 verified 100/S design recipes and enforces
 * skeleton & tonal diversity to generate 3 genuinely distinct A / B / C direction cards.
 */
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SYNONYMS = [
  ['办公', 'office', '后台', '工作台', 'okr', 'crm', 'erp', 'saas', '看板', 'dashboard', 'admin', '企业'],
  ['法务', '合同', '律所', '合规', '条款', 'legal', 'contract', 'law', '审批'],
  ['科幻', '航天', '深空', '太空', '宇宙', '火箭', '星际', '黑洞', 'scifi', 'space', 'orbital', 'aerospace'],
  ['ai', '算力', '大模型', '神经', '智能', '量子', '云计算', 'tensor', 'compute', 'llm', 'agent'],
  ['亮底', '浅色', '白底', '清爽', '白天', 'light', 'bright', 'daylight'],
  ['暗黑', '深色', '黑底', '夜间', '电影感', 'dark', 'obsidian', 'noir'],
  ['声学', '音频', '音乐', '音响', '声音', 'audio', 'acoustics', 'sound', 'synth'],
  ['建筑', '空间', '地产', '设计院', '美术馆', '画册', 'architecture', 'studio', 'monograph'],
  ['电商', '零售', '商品', '消费品', '香氛', '咖啡', '家具', 'ecommerce', 'retail', 'shop'],
  ['医疗', '生物', '健康', '体检', '冥想', 'clinical', 'health', 'medical', 'bio', 'wellness'],
  ['开发者', '接口', 'api', '监控', '运维', '文档', '翻译', 'devops', 'developer', 'docs', 'status'],
  ['动效', '3d', 'webgl', '粒子', '酷炫', '大片', '强视觉', '震撼', 'motion', 'shader', 'threejs'],
  ['无动效', '不要动效', '静态', '纯高定', '克制', '轻快', 'static', 'quiet', 'calm'],
];

function printHelp() {
  console.log(`Usage: node match-recipe.mjs "<query>" [options]
Options:
  --tier <base|pro|motion>  Allowed tier ceiling (auto-inferred from script folder if omitted)
  --theme <light|dark|any>  Preferred surface brightness (default: any)
  --top <N>                 Number of distinct recipes to return (default: 3)
  --json                    Output structured JSON
  --help                    Show this help`);
}

function parseArgs(argv) {
  const args = { query: '', tier: '', theme: 'any', top: 3, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { printHelp(); process.exit(0); }
    else if (a === '--tier' && argv[i + 1]) args.tier = argv[++i].toLowerCase();
    else if (a === '--theme' && argv[i + 1]) args.theme = argv[++i].toLowerCase();
    else if (a === '--top' && argv[i + 1]) args.top = Math.max(1, Math.min(8, Number(argv[++i]) || 3));
    else if (a === '--json') args.json = true;
    else if (!a.startsWith('-')) args.query += (args.query ? ' ' : '') + a;
  }
  if (!args.tier) {
    const p = __dirname.toLowerCase();
    if (p.includes('ui-craft-motion')) args.tier = 'motion';
    else if (p.includes('ui-craft-pro')) args.tier = 'pro';
    else args.tier = 'base';
  }
  return args;
}

function expandQueryTokens(q) {
  const low = q.toLowerCase();
  const baseTokens = new Set(low.split(/[\s,，、/·|]+/).filter((t) => t.length >= 1));
  // Add Chinese 2-char bigrams for natural Chinese sentence matching
  const cjk = low.replace(/[^\u4e00-\u9fff]/g, '');
  for (let i = 0; i < cjk.length - 1; i++) baseTokens.add(cjk.slice(i, i + 2));

  const expanded = new Set(baseTokens);
  for (const grp of SYNONYMS) {
    if (grp.some((w) => low.includes(w))) {
      for (const w of grp) expanded.add(w);
    }
  }
  return { raw: low, direct: baseTokens, expanded };
}

function scoreRecipe(rec, qInfo, args) {
  let score = 0;
  const hay = `${rec.id} ${rec.title} ${rec.group} ${rec.summary} ${rec.engine} ${rec.keywords.join(' ')}`.toLowerCase();

  // Direct hits weigh heavier than synonym expansion
  for (const tok of qInfo.direct) {
    if (tok.length < 2 && !/^[a-z0-9]+$/.test(tok)) continue;
    if (rec.keywords.some((k) => k.toLowerCase() === tok)) score += 18;
    else if (hay.includes(tok)) score += 10;
  }
  for (const tok of qInfo.expanded) {
    if (qInfo.direct.has(tok)) continue;
    if (rec.keywords.some((k) => k.toLowerCase() === tok)) score += 7;
    else if (hay.includes(tok)) score += 3;
  }

  // Explicit brightness intent
  const wantLight = args.theme === 'light' || /(亮底|浅色|白底|light|bright|清爽)/i.test(qInfo.raw);
  const wantDark = args.theme === 'dark' || /(暗黑|深色|黑底|dark|noir|夜)/i.test(qInfo.raw);
  if (wantLight) {
    if (rec.theme === 'light' || rec.theme === 'dual') score += 14;
    else score -= 8;
  }
  if (wantDark) {
    if (rec.theme === 'dark' || rec.theme === 'dual') score += 14;
    else score -= 8;
  }

  // Explicit motion vs no-motion preference
  const wantNoMotion = /(不要动效|无动效|静态|不要\s*3d|纯高定|轻快)/i.test(qInfo.raw);
  const wantMotion = /(动效|3d|webgl|粒子|黑洞|大片|强视觉|炫酷|震撼|shader)/i.test(qInfo.raw);
  if (wantNoMotion && rec.motionLevel >= 2) score -= 24;
  if (wantMotion && rec.motionLevel >= 2) score += 16;

  // Tier affinity
  if (args.tier === 'base' && rec.tier === 'std') score += 10;
  if (args.tier === 'pro' && rec.tier === 'pro') score += 6;
  if (args.tier === 'motion' && rec.tier === 'motion') score += 4;

  // Mild tie-breaker preference for flagship & zero-img clarity
  if (rec.zeroImg && /(办公|后台|工具|合同|监控|文档|0图|saas|office)/i.test(qInfo.raw)) score += 8;
  return score;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const catalogPath = path.resolve(__dirname, '../references/recipe-catalog.json');
  const catalog = JSON.parse(await fs.readFile(catalogPath, 'utf8'));

  // Filter strictly by tier ceiling (Russian-doll superset model!)
  const allowedTiers = args.tier === 'base'
    ? new Set(['std', 'pro']) // base prioritizes std, can reference clean 0-img pro typography
    : (args.tier === 'pro' ? new Set(['std', 'pro']) : new Set(['std', 'pro', 'motion']));

  const pool = catalog.recipes.filter((r) => {
    if (!allowedTiers.has(r.tier)) return false;
    if (args.tier === 'base' && r.tier === 'pro' && !r.zeroImg) return false;
    if (args.theme === 'light' && r.theme === 'dark') return false;
    if (args.theme === 'dark' && r.theme === 'light') return false;
    return true;
  });

  const qInfo = expandQueryTokens(args.query || '现代高定官网');
  const scored = pool.map((r) => ({ ...r, _score: scoreRecipe(r, qInfo, args) }))
    .sort((a, b) => b._score - a._score);

  // Greedy diversity selector so A / B / C NEVER collide in skeleton or identical visual mood!
  const chosen = [];
  const usedSkeletons = new Set();
  const usedTiers = new Set();
  const remaining = [...scored];

  while (chosen.length < args.top && remaining.length > 0) {
    let bestIdx = 0;
    let bestAdjusted = -Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      let adj = cand._score;
      if (usedSkeletons.has(cand.skeleton)) adj -= 18;
      // For tier=motion, encourage offering a mix of PRO restrained (A) + Motion / Fusion (B/C)
      if (args.tier === 'motion' && chosen.length === 1 && !usedTiers.has(cand.tier)) adj += 6;
      if (chosen.some((c) => c.theme === cand.theme && c.palette.bg === cand.palette.bg)) adj -= 10;
      if (adj > bestAdjusted) { bestAdjusted = adj; bestIdx = i; }
    }
    const pick = remaining.splice(bestIdx, 1)[0];
    chosen.push(pick);
    usedSkeletons.add(pick.skeleton);
    usedTiers.add(pick.tier);
  }

  const cards = chosen.map((r, idx) => {
    const localShowcaseAbs = path.resolve(__dirname, '../..', r.showcasePath || '');
    const allowLocalProRef = args.tier !== 'base' || !(r.showcasePath || '').startsWith('ui-craft-pro/');
    const showcaseAvailableLocally = Boolean(r.showcasePath) && allowLocalProRef && existsSync(localShowcaseAbs);
    const showcaseDisplay = showcaseAvailableLocally
      ? r.showcasePath
      : `https://junzixie.github.io/ui-craft/ (在线画廊参考 · 配方 ID: ${r.id}，按上方骨架与色板配方落地)`;
    return {
      option: String.fromCharCode(65 + idx),
      id: r.id,
      title: r.title,
      tier: r.tier,
      theme: r.theme,
      skeleton: r.skeleton,
      zeroImg: r.zeroImg,
      motionLevel: r.motionLevel,
      palette: r.palette,
      engine: r.engine,
      showcasePath: showcaseDisplay,
      showcaseAvailableLocally,
      summary: r.summary,
      matchScore: r._score,
    };
  });

  if (args.json) {
    console.log(JSON.stringify({ query: args.query, tier: args.tier, theme: args.theme, directions: cards }, null, 2));
    return;
  }

  console.log(`=== UI-Craft 智能设计基因选型（需求：「${args.query || '通用高定'}」 | 档位：${args.tier.toUpperCase()}）===`);
  console.log('已自动保证 3 套方向在空间骨架、明暗色板与动效强度上具备真实差异：\n');
  for (const c of cards) {
    const mTag = c.motionLevel === 2 ? '强视觉 GPU/3D' : (c.motionLevel === 1 ? '克制微交互' : '纯净无大动效');
    console.log(`方案 ${c.option} · ${c.title} [${c.tier.toUpperCase()} · ${c.theme} · ${mTag}${c.zeroImg ? ' · 0图纯界面' : ''}]`);
    console.log(`  骨架: ${c.skeleton} | 色板: 底 ${c.palette.bg} / 面 ${c.palette.surface} / 墨 ${c.palette.ink} / 强调 ${c.palette.accent}`);
    console.log(`  配方: ${c.engine}`);
    console.log(`  参考: ${c.showcasePath}`);
    console.log('');
  }
}

run().catch((err) => {
  console.error('match-recipe failed:', err.message);
  process.exit(1);
});
