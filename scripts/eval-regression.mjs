#!/usr/bin/env node
/**
 * ui-craft v3.1 — Two-Sided Calibration & Regression Suite
 * Verifies:
 *   1. Recall (Known-Bad AI slop pages fail CI gate & trigger expected anti-slop rules)
 *   2. Whitelist precision (--allow-brand-purple / --ignore suppresses targeted rule transparently)
 *   3. Precision (Known-Good renovated pages & Token Lab pass at 100/S with zero false positives)
 *   4. Interactive post-click state audit (--click "#btn-wizard" audits live opened modal cleanly)
 */
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LINT_BIN = path.join(__dirname, 'ui-lint.mjs');

const GALLERY_ROOT = [
  path.resolve(__dirname, '..'),
  path.resolve(__dirname, '../../ui-craft-gallery'),
].find((d) => existsSync(path.join(d, 'benchmarks', 'landing-before.html')));

if (!GALLERY_ROOT) {
  console.error('Could not locate benchmarks/ directory for eval-regression.');
  process.exit(1);
}

function runLint(targetRel, outDir, extraArgs = []) {
  const target = path.join(GALLERY_ROOT, targetRel);
  const r = spawnSync(process.execPath, [LINT_BIN, target, '--out', outDir, ...extraArgs], {
    encoding: 'utf8',
    timeout: 60000,
  });
  let report = null;
  const repPath = path.join(outDir, 'report.json');
  if (existsSync(repPath)) {
    report = JSON.parse(requireSyncRead(repPath));
  }
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '', report };
}

import { readFileSync } from 'node:fs';
function requireSyncRead(p) {
  return readFileSync(p, 'utf8');
}

function allRuleIds(report) {
  const set = new Set();
  for (const vp of Object.values(report?.viewports || {})) {
    for (const iss of vp.issues || []) set.add(iss.rule);
  }
  return set;
}

async function main() {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ui-craft-eval-'));
  const results = [];

  try {
    const cases = [
      {
        name: 'Recall-1: landing-before (AI slop + CI gate)',
        target: 'benchmarks/landing-before.html',
        args: ['--sizes', 'desktop', '--min-score', '80'],
        check: (res) => {
          const rules = allRuleIds(res.report);
          const ok = res.status === 2 && res.report.craftScore <= 50 && rules.has('aiPurpleGlow') && rules.has('aiStatusSlop');
          return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore}, rules=[${[...rules].join(',')}]` };
        },
      },
      {
        name: 'Recall-2: saas-before (purple banner + heavy KPI)',
        target: 'benchmarks/saas-before.html',
        args: ['--sizes', 'desktop', '--min-score', '80'],
        check: (res) => {
          const rules = allRuleIds(res.report);
          const ok = res.status === 2 && res.report.craftScore <= 60 && rules.has('aiPurpleGlow') && rules.has('heavyDisplayNum');
          return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore} (${res.report?.craftGrade}), rules=[${[...rules].join(',')}]` };
        },
      },
      {
        name: 'Recall-3: docs-before (lowContrast + nested borders)',
        target: 'benchmarks/docs-before.html',
        args: ['--sizes', 'desktop', '--min-score', '80'],
        check: (res) => {
          const rules = allRuleIds(res.report);
          const ok = res.status === 2 && res.report.craftScore <= 60 && rules.has('lowContrast') && rules.has('excessiveBordersOrShadows');
          return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore}, rules=[${[...rules].join(',')}]` };
        },
      },
      {
        name: 'Whitelist-4: --allow-brand-purple exempts aiPurpleGlow only',
        target: 'benchmarks/landing-before.html',
        args: ['--sizes', 'desktop', '--allow-brand-purple'],
        check: (res) => {
          const rules = allRuleIds(res.report);
          const ok = res.status === 0 && !rules.has('aiPurpleGlow') && res.report.totalIgnoredIssues >= 1 && rules.has('aiStatusSlop');
          return { ok, detail: `exit=${res.status}, ignored=${res.report?.totalIgnoredIssues}, remaining=[${[...rules].join(',')}]` };
        },
      },
      {
        name: 'ConfigRC-5: --config .ui-craftrc.json applies ignore + minScore',
        target: 'benchmarks/landing-before.html',
        setupConfig: { ignore: ['aiPurpleGlow', 'bilingualLeakage'], minScore: 90 },
        args: ['--sizes', 'desktop'],
        check: (res) => {
          const rules = allRuleIds(res.report);
          const ok = res.status === 2 && !rules.has('aiPurpleGlow') && !rules.has('bilingualLeakage') && res.report.totalIgnoredIssues >= 2;
          return { ok, detail: `exit=${res.status}, ignored=${res.report?.totalIgnoredIssues}, score=${res.report?.craftScore}` };
        },
      },
      {
        name: 'Precision-5: landing-after (100/S, 0 false positives)',
        target: 'benchmarks/landing-after.html',
        args: ['--min-score', '95', '--fail-on-error'],
        check: (res) => {
          const ok = res.status === 0 && res.report.craftScore === 100 && res.report.totalLintIssues === 0 && res.report.totalRuntimeErrors === 0;
          return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore} (${res.report?.craftGrade}), issues=${res.report?.totalLintIssues}` };
        },
      },
      {
        name: 'Precision-6: tokens.html (8-Worldview Lab 100/S)',
        target: 'tokens.html',
        args: ['--min-score', '95', '--fail-on-error'],
        check: (res) => {
          const ok = res.status === 0 && res.report.craftScore === 100 && res.report.totalLintIssues === 0 && res.report.totalRuntimeErrors === 0;
          return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore} (${res.report?.craftGrade}), issues=${res.report?.totalLintIssues}` };
        },
      },
      {
        name: 'Interactive-7: index.html --click "#btn-wizard" modal audit',
        target: 'index.html',
        args: ['--sizes', 'desktop', '--click', '#btn-wizard', '--min-score', '95', '--fail-on-error'],
        check: (res) => {
          const inter = res.report?.viewports?.desktop?.interactions || [];
          const clicked = inter.length === 1 && inter[0].found === true;
          const ok = res.status === 0 && clicked && res.report.craftScore >= 95 && res.report.totalRuntimeErrors === 0;
          return { ok, detail: `exit=${res.status}, clicked=${clicked}, score=${res.report?.craftScore} (${res.report?.craftGrade}), issues=${res.report?.totalLintIssues}` };
        },
      },
    ];

    console.log(`=== ui-craft v3.1 Calibration Regression Suite (${cases.length} cases) ===\n`);
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i];
      const outDir = path.join(tmpRoot, `case-${i + 1}`);
      const extra = [...c.args];
      if (c.setupConfig) {
        const rcPath = path.join(tmpRoot, `rc-${i + 1}.json`);
        await fs.writeFile(rcPath, JSON.stringify(c.setupConfig, null, 2), 'utf8');
        extra.push('--config', rcPath);
      }
      const res = runLint(c.target, outDir, extra);
      const verdict = c.check(res);
      results.push({ name: c.name, ...verdict });
      console.log(`${verdict.ok ? 'PASS' : 'FAIL'} | ${c.name}`);
      console.log(`       ${verdict.detail}`);
    }

    const passed = results.filter((r) => r.ok).length;
    console.log(`\nCalibration Summary: ${passed}/${results.length} passed.`);
    if (passed !== results.length) process.exitCode = 1;
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error('eval-regression failed:', err.message);
  process.exit(1);
});
