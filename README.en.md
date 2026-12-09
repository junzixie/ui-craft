# ui-craft (`v3.1.0`)

[简体中文](./README.md) | **English**

**More than a prompt essay — a complete zero-dependency engineering toolkit for de-AI-slop frontend renovation, art-directed landing pages, real-browser 14-rule DOM linting (100-point S–D score + offline visual HTML report), live 8-worldview Design Token export, and 44 interactive physics motion recipes.**

Works with **Antigravity, Claude Code, Cursor, Codex, Windsurf, Cline, OpenCode**, and any coding agent supporting `SKILL.md`.

> **Live Showcases & Sister Project**:
> - **8-Work Live Gallery & Visual Prompt Wizard**: https://junzixie.github.io/ui-craft/
> - **Live 8-Worldview Design Token Lab (CSS / Tailwind v4 / DESIGN.md)**: https://junzixie.github.io/ui-craft/tokens.html
> - **Before / After Real-Browser Benchmark**: https://junzixie.github.io/ui-craft/benchmark.html
> - **MotionCraft (44 Interactive Physics Motion Studio · 0 Lint Issues)**: https://junzixie.github.io/ui-craft/motioncraft/
> - **Sister Repo · Agares Motion Studio v5.0 (36 Components + Procedural WebAudio Cinema SFX + Offline H.264 MP4)**: https://github.com/junzixie/agares-motion-skill

---

## 1. Visual Previews (Real Headless Browser Captures)

### Live 8-Worldview Design Token Playground (`tokens.html` · `100/S` Self-Verified)
Switch between 8 physical material worldviews live on a real UI slice, tune accent/radius/density, and export production-ready `tokens.css`, Tailwind CSS v4 `@theme`, or `DESIGN.md` in one click:

![ui-craft v3.0 Live Design Token Lab](./docs/tokens-lab.png)

### 14-Rule Real-Browser Lint + Self-Contained Visual HTML Report (`audit-report.html`)
Zero npm dependencies (Node.js 18+ + local Chrome/Edge). Detects 14 anti-AI-slop violations including generic purple/magenta AI gradients (`aiPurpleGlow`) and empty buzzword/vanity clichés (`aiClicheCopy`), calculates an objective 0–100 score (`S/A/B/C/D`), and outputs a shareable offline `audit-report.html` with embedded desktop (`1440×900`), mobile (`390×844`), 3-second glance (`480×300`) screenshots, and `--diff` score delta badges:

![ui-craft v3.0 14-Rule Visual Audit Report](./docs/audit-report.png)

### Real-Browser Before vs After Benchmark & Companion Studios
![Before vs After Benchmark](./docs/benchmark-compare.png)
![ui-craft Live Gallery and Prompt Wizard](./docs/gallery-overview.png)
![MotionCraft 44 Effects Studio](./docs/motioncraft-studio.png)

---

## 2. Quick Start

### Install Across Any AI Coding IDE
```bash
# Option A: skills CLI
npx skills add junzixie/ui-craft

# Option B: Zero-dependency auto-detector (Antigravity / Claude Code / Cursor / Codex / Windsurf)
git clone https://github.com/junzixie/ui-craft.git
cd ui-craft
node scripts/setup.mjs --check
node scripts/setup.mjs
```

### Run Standalone 14-Rule Browser Lint & HTML Report
```bash
# Full audit -> writes report.json + shareable audit-report.html
node scripts/ui-lint.mjs http://localhost:5173 --out .ui-craft/lint

# Compare renovated page against baseline -> shows score jump & resolved rules
node scripts/ui-lint.mjs ./index.html --out .ui-craft/after --diff .ui-craft/baseline/report.json

# Real-world project options: brand whitelist (.ui-craftrc.json), post-click modal audit & CI score gate
node scripts/ui-lint.mjs http://localhost:5173 --allow-brand-purple --click "#open-modal" --min-score 90 --fail-on-error

# Run two-sided precision/recall regression suite
node scripts/eval-regression.mjs
```

---

## 3. License & Attribution

Released under the [MIT License](LICENSE) (`Copyright (c) 2026 junzixie`). See [NOTICE](NOTICE) for open-source attributions.
Sister project for motion-graphics video automation: [junzixie/agares-motion-skill](https://github.com/junzixie/agares-motion-skill).
