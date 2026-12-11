#!/usr/bin/env node
/**
 * ui-craft v4.6.0 — Zero-Dependency Cross-IDE Skill Installer & Environment Checker
 * Supports Antigravity, Claude Code, Cursor, Codex, Windsurf, Cline, OpenCode.
 *
 * Usage:
 *   node scripts/setup.mjs --check               # Read-only check (Node, Chrome/Edge, detected IDEs)
 *   node scripts/setup.mjs                       # Install to all detected IDE skill directories
 *   node scripts/setup.mjs --target antigravity  # Install to Antigravity (~/.gemini/config/skills/ui-craft)
 *   node scripts/setup.mjs --target claude       # Install to Claude Code (~/.claude/skills/ui-craft)
 *   node scripts/setup.mjs --target agents       # Install to ~/.agents/skills/ui-craft (Cursor/Codex/Windsurf)
 *   node scripts/setup.mjs --dir <path>          # Install to a custom skill directory
 */
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = { check: false, target: 'auto', dir: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--check' || a === '-c') args.check = true;
    else if (a === '--target' && argv[i + 1]) args.target = argv[++i].toLowerCase();
    else if (a === '--dir' && argv[i + 1]) args.dir = argv[++i];
    else if (a === '--help' || a === '-h') {
      console.log(`ui-craft v4.6.0 setup\n\nOptions:\n  --check                 Read-only check (Node.js 18+, Chrome/Edge, detected agent skill dirs)\n  --target <mode>         auto | all | antigravity | claude | agents\n  --dir <custom-path>     Install directly into <custom-path>/ui-craft\n`);
      process.exit(0);
    }
  }
  return args;
}

function findLocalBrowser() {
  const candidates = process.platform === 'win32'
    ? [
        process.env.CHROME_PATH,
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      ]
    : process.platform === 'darwin'
      ? [
          process.env.CHROME_PATH,
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
        ]
      : [
          process.env.CHROME_PATH,
          '/usr/bin/google-chrome',
          '/usr/bin/chromium',
          '/usr/bin/chromium-browser',
          '/usr/bin/microsoft-edge',
        ];
  for (const c of candidates) {
    if (c && existsSync(c)) return c;
  }
  return '';
}

function getAgentRoots() {
  const home = os.homedir();
  return [
    {
      id: 'antigravity',
      label: 'Antigravity',
      probe: path.join(home, '.gemini'),
      skillsDir: path.join(home, '.gemini', 'config', 'skills'),
    },
    {
      id: 'claude',
      label: 'Claude Code',
      probe: path.join(home, '.claude'),
      skillsDir: path.join(home, '.claude', 'skills'),
    },
    {
      id: 'agents',
      label: 'Universal Agents (Cursor / Codex / Windsurf / Cline)',
      probe: path.join(home, '.agents'),
      skillsDir: path.join(home, '.agents', 'skills'),
    },
  ];
}

async function copyRecursive(src, dst) {
  const stat = await fs.stat(src);
  if (stat.isDirectory()) {
    await fs.mkdir(dst, { recursive: true });
    const entries = await fs.readdir(src);
    for (const entry of entries) {
      await copyRecursive(path.join(src, entry), path.join(dst, entry));
    }
  } else {
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.copyFile(src, dst);
  }
}

async function installTo(destSkillDir) {
  const files = ['SKILL.md', 'README.md', 'README.en.md', 'LICENSE', 'NOTICE'];
  const dirs = ['references', 'scripts'];
  await fs.mkdir(destSkillDir, { recursive: true });

  for (const f of files) {
    const src = path.join(SKILL_ROOT, f);
    if (!existsSync(src)) continue;
    if (f === 'SKILL.md') {
      let text = await fs.readFile(src, 'utf8');
      text = text.replace(
        /^> (?:- )?\*\*本地路径约定[^*]*\*\*：.*$/m,
        '> **本地路径约定**：下文中 `<skill>` 指本 `SKILL.md` 所在的绝对目录（例如 `~/.agents/skills/ui-craft`、`~/.gemini/config/skills/ui-craft` 或 `~/.claude/skills/ui-craft`）。'
      );
      await fs.writeFile(path.join(destSkillDir, f), text, 'utf8');
    } else {
      await fs.copyFile(src, path.join(destSkillDir, f));
    }
  }

  for (const d of dirs) {
    const src = path.join(SKILL_ROOT, d);
    if (existsSync(src)) {
      await copyRecursive(src, path.join(destSkillDir, d));
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const major = Number(process.versions.node.split('.')[0]);
  const nodeOk = major >= 18;
  const browser = findLocalBrowser();
  const roots = getAgentRoots();

  console.log('=== ui-craft v4.6.0 Environment & Skill Setup ===');
  console.log(`${nodeOk ? '✓' : '✗'} Node.js: v${process.versions.node} ${nodeOk ? '(OK >= 18)' : '(Requires Node.js 18+)'}`);
  console.log(`${browser ? '✓' : '✗'} Headless Browser (Chrome/Edge): ${browser || 'Not found (set CHROME_PATH or install Chrome/Edge)'}`);
  console.log(`${existsSync(path.join(SKILL_ROOT, 'SKILL.md')) ? '✓' : '✗'} Skill Source: ${SKILL_ROOT}`);

  console.log('\nDetected Coding Agent Skill Homes:');
  for (const r of roots) {
    const detected = existsSync(r.probe);
    const installed = existsSync(path.join(r.skillsDir, 'ui-craft', 'SKILL.md'));
    console.log(`  ${detected ? '●' : '○'} [${r.id}] ${r.label} -> ${r.skillsDir}${installed ? ' (already installed)' : ''}`);
  }

  if (args.check) {
    console.log('\nRead-only check complete. Run `node scripts/setup.mjs` to install ui-craft.');
    process.exit(nodeOk && Boolean(browser) ? 0 : 1);
  }

  let targets = [];
  if (args.dir) {
    targets = [{ label: 'Custom', dest: path.resolve(args.dir, 'ui-craft') }];
  } else if (args.target === 'all') {
    targets = roots.map((r) => ({ label: r.label, dest: path.join(r.skillsDir, 'ui-craft') }));
  } else if (args.target === 'auto') {
    const detected = roots.filter((r) => existsSync(r.probe));
    const chosen = detected.length ? detected : [roots[2]]; // default ~/.agents/skills
    targets = chosen.map((r) => ({ label: r.label, dest: path.join(r.skillsDir, 'ui-craft') }));
  } else {
    const match = roots.find((r) => r.id === args.target);
    if (!match) {
      console.error(`Unknown --target "${args.target}". Use: auto | all | antigravity | claude | agents`);
      process.exit(1);
    }
    targets = [{ label: match.label, dest: path.join(match.skillsDir, 'ui-craft') }];
  }

  console.log('');
  for (const t of targets) {
    await installTo(t.dest);
    console.log(`✓ Installed ui-craft -> ${t.dest} (${t.label})`);
  }
  console.log('\nDone! Restart or refresh your AI coding assistant, then say:\n  "用 ui-craft 按 L2 翻新这个页面，先留基线截图并跑 20 项 ui-lint 体检。"');
}

main().catch((err) => {
  console.error('setup failed:', err.message);
  process.exit(1);
});
