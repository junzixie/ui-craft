#!/usr/bin/env node
/**
 * ui-craft-gallery: Ingest a completed website into works/manifest.json & manifest.js,
 * capture desktop/mobile covers, and record real 12-rule ui-lint verification results.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GALLERY_ROOT = path.resolve(__dirname, '..');
const WORKS_DIR = path.join(GALLERY_ROOT, 'works');
const MANIFEST_JSON = path.join(WORKS_DIR, 'manifest.json');
const MANIFEST_JS = path.join(WORKS_DIR, 'manifest.js');

function printHelp() {
  console.log(`Usage: node scripts/add-work.mjs <work-dir-or-html> [options]
Options:
  --slug <id>          Folder slug under works/ (default: directory name)
  --title <text>       Work display title
  --category <text>    Category (e.g. 官网, 工作台, 模块)
  --archetype <text>   Aesthetic archetype (e.g. 瑞士编辑精度)
  --skeleton <text>    Hero skeleton name
  --north-star <text>  One-sentence design north star
  --prompt <text>      Generation prompt shown in gallery sidebar
  --rounds <n>         Polish rounds count (default: 1)
  --help               Show help`);
}

function parseArgs(argv) {
  const args = {
    target: '',
    slug: '',
    title: '',
    category: '官网',
    archetype: '瑞士编辑精度',
    skeleton: '通栏堆叠',
    northStar: '',
    prompt: '',
    rounds: 1,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    } else if (a === '--slug' && argv[i + 1]) args.slug = argv[++i];
    else if (a === '--title' && argv[i + 1]) args.title = argv[++i];
    else if (a === '--category' && argv[i + 1]) args.category = argv[++i];
    else if (a === '--archetype' && argv[i + 1]) args.archetype = argv[++i];
    else if (a === '--skeleton' && argv[i + 1]) args.skeleton = argv[++i];
    else if (a === '--north-star' && argv[i + 1]) args.northStar = argv[++i];
    else if (a === '--prompt' && argv[i + 1]) args.prompt = argv[++i];
    else if (a === '--rounds' && argv[i + 1]) args.rounds = Math.max(1, Number(argv[++i]) || 1);
    else if (!a.startsWith('-') && !args.target) args.target = a;
  }
  if (!args.target) {
    printHelp();
    process.exit(1);
  }
  return args;
}

async function findLintScript() {
  const candidates = [
    path.join(__dirname, 'ui-lint.mjs'),
    path.join(os.homedir(), '.gemini', 'config', 'skills', 'ui-craft', 'scripts', 'ui-lint.mjs'),
  ];
  for (const p of candidates) {
    try {
      await fs.access(p);
      return p;
    } catch {}
  }
  throw new Error('Could not locate ui-lint.mjs in workspace or global skills.');
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const resolvedTarget = path.resolve(args.target);
  const stat = await fs.stat(resolvedTarget);
  const sourceDir = stat.isDirectory() ? resolvedTarget : path.dirname(resolvedTarget);
  const entryFile = stat.isDirectory() ? path.join(sourceDir, 'index.html') : resolvedTarget;
  await fs.access(entryFile);

  const slug = args.slug || path.basename(sourceDir);
  const workDestDir = path.join(WORKS_DIR, slug);
  await fs.mkdir(workDestDir, { recursive: true });

  // Copy entry files if target came from outside works/<slug>
  const sameDir = path.resolve(sourceDir) === path.resolve(workDestDir);
  if (!sameDir) {
    await fs.cp(sourceDir, workDestDir, { recursive: true, force: true });
  }

  const lintScript = await findLintScript();
  const tmpOut = await fs.mkdtemp(path.join(os.tmpdir(), 'ui-craft-add-'));

  try {
    const destEntry = path.join(workDestDir, path.basename(entryFile));
    const { stdout, stderr } = await execFileAsync('node', [lintScript, destEntry, '--out', tmpOut], {
      maxBuffer: 4 * 1024 * 1024,
    });
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);

    const report = JSON.parse(await fs.readFile(path.join(tmpOut, 'report.json'), 'utf8'));
    await fs.copyFile(path.join(tmpOut, 'desktop.png'), path.join(workDestDir, 'cover.png'));
    if (report.viewports?.mobile?.screenshot) {
      await fs.copyFile(path.join(tmpOut, 'mobile.png'), path.join(workDestDir, 'mobile.png'));
    }

    let manifest = [];
    try {
      manifest = JSON.parse(await fs.readFile(MANIFEST_JSON, 'utf8'));
    } catch {}

    const entry = {
      slug,
      title: args.title || slug,
      category: args.category,
      archetype: args.archetype,
      skeleton: args.skeleton,
      northStar: args.northStar || `${args.archetype} · ${args.skeleton}`,
      prompt: args.prompt || `用 ui-craft 设计并实现「${args.title || slug}」`,
      rounds: args.rounds,
      lintIssues: report.totalLintIssues ?? 0,
      runtimeErrors: report.totalRuntimeErrors ?? 0,
      lintPassed: (report.totalLintIssues ?? 0) === 0 && (report.totalRuntimeErrors ?? 0) === 0,
      entry: `works/${slug}/${path.basename(entryFile)}`,
      cover: `works/${slug}/cover.png`,
      mobileCover: `works/${slug}/mobile.png`,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    const existingIdx = manifest.findIndex((item) => item.slug === slug);
    if (existingIdx >= 0) manifest[existingIdx] = entry;
    else manifest.push(entry);

    await fs.mkdir(WORKS_DIR, { recursive: true });
    await fs.writeFile(MANIFEST_JSON, JSON.stringify(manifest, null, 2), 'utf8');
    await fs.writeFile(MANIFEST_JS, `window.UI_CRAFT_WORKS = ${JSON.stringify(manifest, null, 2)};\n`, 'utf8');

    console.log(`Updated manifest (${manifest.length} works). [${slug}] lintPassed=${entry.lintPassed} (issues=${entry.lintIssues}, errors=${entry.runtimeErrors})`);
  } finally {
    await fs.rm(tmpOut, { recursive: true, force: true }).catch(() => {});
  }
}

run().catch((err) => {
  console.error('add-work failed:', err.message);
  process.exit(1);
});
