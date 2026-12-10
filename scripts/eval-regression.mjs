#!/usr/bin/env node
/**
 * ui-craft v4.5 — Two-Sided Calibration & Regression Suite (12 cases)
 * Verifies:
 *   1. Recall (Known-Bad AI slop & v4.0 engineering defect pages fail CI gate & trigger expected rules)
 *   2. Whitelist precision (--allow-brand-purple / --config .ui-craftrc.json suppresses targeted rules cleanly)
 *   3. Precision (Known-Good renovated pages, Token Lab & clean v4.0 craft page pass at 100/S with zero false positives)
 *   4. Interactive post-click state audit (--click "#btn-wizard" audits live opened modal cleanly)
 *   5. Reference sampler sanity check (sample-reference.mjs extracts palette & type scale cleanly)
 */
import fs from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LINT_BIN = path.join(__dirname, 'ui-lint.mjs');
const SAMPLE_BIN = path.join(__dirname, 'sample-reference.mjs');

const GALLERY_ROOT = [
  path.resolve(__dirname, '..'),
  path.resolve(__dirname, '../../ui-craft-gallery'),
  path.resolve(__dirname, '../../ui-craft-public'),
].find((d) => existsSync(path.join(d, 'benchmarks', 'landing-before.html')));

function runLintAbs(targetAbs, outDir, extraArgs = []) {
  const r = spawnSync(process.execPath, [LINT_BIN, targetAbs, '--out', outDir, ...extraArgs], {
    encoding: 'utf8',
    timeout: 60000,
  });
  let report = null;
  const repPath = path.join(outDir, 'report.json');
  if (existsSync(repPath)) {
    report = JSON.parse(readFileSync(repPath, 'utf8'));
  }
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '', report };
}

function allRuleIds(report) {
  const set = new Set();
  for (const vp of Object.values(report?.viewports || {})) {
    for (const iss of vp.issues || []) set.add(iss.rule);
  }
  return set;
}

const SYNTHETIC_V4_BAD_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>v4 Defect Fixture</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; color: #111827; background: #ffffff; padding: 24px; line-height: 1.65; }
  button:focus, a:focus { outline: none; }
  .tiny-btn { width: 22px; height: 22px; padding: 0; border: 1px solid #111827; background: #ffffff; color: #111827; }
</style>
</head>
<body>
  <main>
    <p>这是一个用于校准 v4.0 新增 4 项工程体验规则的合成缺陷页面，涵盖破图、缺失无障碍标签、手机端过小触控按钮以及全局暴力移除键盘焦点轮廓。</p>
    <img src="./does-not-exist-404.png" width="240" height="140">
    <div style="display:flex;gap:8px;margin-top:12px;">
      <button class="tiny-btn"><svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="currentColor"/></svg></button>
      <button class="tiny-btn"><svg width="14" height="14" viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" fill="currentColor"/></svg></button>
    </div>
  </main>
</body>
</html>`;

const SYNTHETIC_V4_GOOD_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>v4 Clean Fixture</title>
<style>
  :root { --bg: #f6f4ef; --ink: #171614; --muted: #57534e; --accent: #b83823; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; background: var(--bg); color: var(--ink); line-height: 1.65; }
  main { max-width: 960px; margin: 0 auto; padding: 48px 24px; }
  h1 { margin: 0 0 16px; font-size: 48px; font-weight: 500; line-height: 1.1; }
  p { margin: 0 0 24px; max-width: 60ch; color: var(--muted); font-size: 16px; }
  .cta { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; background: var(--accent); color: #ffffff; border: 0; border-radius: 6px; font-size: 15px; cursor: pointer; }
  .cta:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
  .icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin-left: 12px; background: transparent; color: var(--ink); border: 1px solid #d6d3cd; border-radius: 6px; cursor: pointer; }
  .icon-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  img { display: block; margin-top: 28px; width: 240px; height: 150px; object-fit: cover; }
</style>
</head>
<body>
  <main>
    <h1>克制秩序与真实触控验证页</h1>
    <p>本页面用于验证新版 18 项体检规则对规范实现的零误杀表现：具备唯一主标题、合法图片替代文本、44 像素触控热区以及清晰的键盘焦点轮廓。</p>
    <div>
      <button class="cta" type="button">运行验证</button>
      <button class="icon-btn" type="button" aria-label="展开设置">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
      </button>
    </div>
    <img alt="示例几何构图" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='150'%3E%3Crect width='240' height='150' fill='%23171614'/%3E%3Ccircle cx='120' cy='75' r='36' fill='%23b83823'/%3E%3C/svg%3E">
  </main>
</body>
</html>`;

const SYNTHETIC_V45_HARMONIZATION_BAD_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>v4.5 Harmonization Defect Fixture</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "PingFang SC", system-ui, sans-serif; background: #ffffff; color: #141416; line-height: 1.65; }
  main { max-width: 1120px; margin: 0 auto; padding: 40px 24px; }
  h1 { font-size: 36px; font-weight: 500; margin: 0 0 16px; }
  h2.giant-sub { font-size: 56px; font-weight: 500; margin: 28px 0 16px; }
  .row { display: flex; gap: 14px; flex-wrap: wrap; }
  .box { width: 140px; height: 90px; padding: 12px; background: #f3f2ee; border: 1px solid #d4d3ce; }
  .r1 { border-radius: 3px; }
  .r2 { border-radius: 8px; }
  .r3 { border-radius: 13px; }
  .r4 { border-radius: 20px; }
  .r5 { border-radius: 28px; }
</style>
</head>
<body>
  <main>
    <h1>首屏正常大小主标题</h1>
    <p>本页面故意模拟多区块未统一洗皮导致的字阶倒挂（二级标题远大于主标题）与 5 种圆角混用缺陷。</p>
    <h2 class="giant-sub">折下二级标题倒挂比主标题还大</h2>
    <div class="row">
      <div class="box r1">圆角 3px</div>
      <div class="box r2">圆角 8px</div>
      <div class="box r3">圆角 13px</div>
      <div class="box r4">圆角 20px</div>
      <div class="box r5">圆角 28px</div>
    </div>
  </main>
</body>
</html>`;

async function main() {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ui-craft-eval-'));
  const results = [];

  try {
    const badFixturePath = path.join(tmpRoot, 'v4-bad.html');
    const goodFixturePath = path.join(tmpRoot, 'v4-good.html');
    const harmBadPath = path.join(tmpRoot, 'v45-harm-bad.html');
    await fs.writeFile(badFixturePath, SYNTHETIC_V4_BAD_HTML, 'utf8');
    await fs.writeFile(goodFixturePath, SYNTHETIC_V4_GOOD_HTML, 'utf8');
    await fs.writeFile(harmBadPath, SYNTHETIC_V45_HARMONIZATION_BAD_HTML, 'utf8');

    const cases = [];
    if (GALLERY_ROOT) {
      cases.push(
        {
          name: 'Recall-1: landing-before (AI slop + CI gate)',
          targetAbs: path.join(GALLERY_ROOT, 'benchmarks/landing-before.html'),
          args: ['--sizes', 'desktop', '--min-score', '80'],
          check: (res) => {
            const rules = allRuleIds(res.report);
            const ok = res.status === 2 && res.report.craftScore <= 50 && rules.has('aiPurpleGlow') && rules.has('aiStatusSlop');
            return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore}, rules=[${[...rules].join(',')}]` };
          },
        },
        {
          name: 'Recall-2: saas-before (purple banner + heavy KPI)',
          targetAbs: path.join(GALLERY_ROOT, 'benchmarks/saas-before.html'),
          args: ['--sizes', 'desktop', '--min-score', '80'],
          check: (res) => {
            const rules = allRuleIds(res.report);
            const ok = res.status === 2 && res.report.craftScore <= 60 && rules.has('aiPurpleGlow') && rules.has('heavyDisplayNum');
            return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore} (${res.report?.craftGrade}), rules=[${[...rules].join(',')}]` };
          },
        },
        {
          name: 'Recall-3: docs-before (lowContrast + nested borders)',
          targetAbs: path.join(GALLERY_ROOT, 'benchmarks/docs-before.html'),
          args: ['--sizes', 'desktop', '--min-score', '80'],
          check: (res) => {
            const rules = allRuleIds(res.report);
            const ok = res.status === 2 && res.report.craftScore <= 60 && rules.has('lowContrast') && rules.has('excessiveBordersOrShadows');
            return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore}, rules=[${[...rules].join(',')}]` };
          },
        },
        {
          name: 'Whitelist-4: --allow-brand-purple exempts aiPurpleGlow only',
          targetAbs: path.join(GALLERY_ROOT, 'benchmarks/landing-before.html'),
          args: ['--sizes', 'desktop', '--allow-brand-purple'],
          check: (res) => {
            const rules = allRuleIds(res.report);
            const ok = res.status === 0 && !rules.has('aiPurpleGlow') && res.report.totalIgnoredIssues >= 1 && rules.has('aiStatusSlop');
            return { ok, detail: `exit=${res.status}, ignored=${res.report?.totalIgnoredIssues}, remaining=[${[...rules].join(',')}]` };
          },
        },
        {
          name: 'ConfigRC-5: --config .ui-craftrc.json applies ignore + minScore',
          targetAbs: path.join(GALLERY_ROOT, 'benchmarks/landing-before.html'),
          setupConfig: { ignore: ['aiPurpleGlow', 'bilingualLeakage'], minScore: 90 },
          args: ['--sizes', 'desktop'],
          check: (res) => {
            const rules = allRuleIds(res.report);
            const ok = res.status === 2 && !rules.has('aiPurpleGlow') && !rules.has('bilingualLeakage') && res.report.totalIgnoredIssues >= 2;
            return { ok, detail: `exit=${res.status}, ignored=${res.report?.totalIgnoredIssues}, score=${res.report?.craftScore}` };
          },
        },
        {
          name: 'Precision-6: landing-after (100/S, 0 false positives)',
          targetAbs: path.join(GALLERY_ROOT, 'benchmarks/landing-after.html'),
          args: ['--min-score', '95', '--fail-on-error'],
          check: (res) => {
            const ok = res.status === 0 && res.report.craftScore === 100 && res.report.totalLintIssues === 0 && res.report.totalRuntimeErrors === 0;
            return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore} (${res.report?.craftGrade}), issues=${res.report?.totalLintIssues}` };
          },
        },
        {
          name: 'Precision-7: tokens.html (8-Worldview Lab 100/S)',
          targetAbs: path.join(GALLERY_ROOT, 'tokens.html'),
          args: ['--min-score', '95', '--fail-on-error'],
          check: (res) => {
            const ok = res.status === 0 && res.report.craftScore === 100 && res.report.totalLintIssues === 0 && res.report.totalRuntimeErrors === 0;
            return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore} (${res.report?.craftGrade}), issues=${res.report?.totalLintIssues}` };
          },
        },
        {
          name: 'Interactive-8: index.html --click "#btn-wizard" modal audit',
          targetAbs: path.join(GALLERY_ROOT, 'index.html'),
          args: ['--sizes', 'desktop', '--click', '#btn-wizard', '--min-score', '95', '--fail-on-error'],
          check: (res) => {
            const inter = res.report?.viewports?.desktop?.interactions || [];
            const clicked = inter.length === 1 && inter[0].found === true;
            const ok = res.status === 0 && clicked && res.report.craftScore >= 95 && res.report.totalRuntimeErrors === 0;
            return { ok, detail: `exit=${res.status}, clicked=${clicked}, score=${res.report?.craftScore} (${res.report?.craftGrade}), issues=${res.report?.totalLintIssues}` };
          },
        },
      );
    }

    cases.push(
      {
        name: 'Recall-9 (v4.0): synthetic defects trigger brokenMedia + smallTouchTarget + a11yBasics + missingFocusRing',
        targetAbs: badFixturePath,
        args: ['--sizes', 'mobile', '--min-score', '80'],
        check: (res) => {
          const rules = allRuleIds(res.report);
          const expected = ['brokenMedia', 'smallTouchTarget', 'a11yBasics', 'missingFocusRing'];
          const allHit = expected.every((r) => rules.has(r));
          const ok = res.status === 2 && allHit;
          return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore}, rules=[${[...rules].join(',')}]` };
        },
      },
      {
        name: 'Precision-10 (v4.5): clean synthetic page passes all 20 rules at 100/S',
        targetAbs: goodFixturePath,
        args: ['--min-score', '100', '--fail-on-error'],
        check: (res) => {
          const ok = res.status === 0 && res.report.craftScore === 100 && res.report.totalLintIssues === 0 && res.report.totalRuntimeErrors === 0;
          return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore} (${res.report?.craftGrade}), issues=${res.report?.totalLintIssues}` };
        },
      },
      {
        name: 'Recall-12 (v4.5): Harmonization defects trigger headingHierarchyInversion + radiusChaos',
        targetAbs: harmBadPath,
        args: ['--sizes', 'desktop', '--min-score', '95'],
        check: (res) => {
          const rules = allRuleIds(res.report);
          const ok = res.status === 2 && rules.has('headingHierarchyInversion') && rules.has('radiusChaos');
          return { ok, detail: `exit=${res.status}, score=${res.report?.craftScore}, rules=[${[...rules].join(',')}]` };
        },
      },
    );

    console.log(`=== ui-craft v4.5 Calibration Regression Suite (${cases.length + 1} cases) ===\n`);
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i];
      const outDir = path.join(tmpRoot, `case-${i + 1}`);
      const extra = [...c.args];
      if (c.setupConfig) {
        const rcPath = path.join(tmpRoot, `rc-${i + 1}.json`);
        await fs.writeFile(rcPath, JSON.stringify(c.setupConfig, null, 2), 'utf8');
        extra.push('--config', rcPath);
      }
      const res = runLintAbs(c.targetAbs, outDir, extra);
      const verdict = c.check(res);
      results.push({ name: c.name, ...verdict });
      console.log(`${verdict.ok ? 'PASS' : 'FAIL'} | ${c.name}`);
      console.log(`       ${verdict.detail}`);
    }

    // Case 11: Reference sampler check
    const refOut = path.join(tmpRoot, 'ref-sample');
    const sr = spawnSync(process.execPath, [SAMPLE_BIN, goodFixturePath, '--out', refOut, '--wait', '150'], {
      encoding: 'utf8',
      timeout: 60000,
    });
    const profPath = path.join(refOut, 'reference-profile.json');
    let srOk = false;
    let srDetail = `exit=${sr.status}`;
    if (sr.status === 0 && existsSync(profPath)) {
      const prof = JSON.parse(readFileSync(profPath, 'utf8'));
      srOk = prof.mode === 'web'
        && prof.palette?.canvasBg === '#f6f4ef'
        && prof.typography?.h1?.fontSizePx === 48
        && prof.typography?.h1ToBodyRatio === 3;
      srDetail = `exit=0, bg=${prof.palette?.canvasBg}, h1=${prof.typography?.h1?.fontSizePx}px, ratio=${prof.typography?.h1ToBodyRatio}x`;
    }
    results.push({ name: 'Sampler-11 (v4.0): sample-reference.mjs extracts exact canvas & type scale', ok: srOk, detail: srDetail });
    console.log(`${srOk ? 'PASS' : 'FAIL'} | Sampler-11 (v4.0): sample-reference.mjs extracts exact canvas & type scale`);
    console.log(`       ${srDetail}`);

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
