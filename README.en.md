# ui-craft (`v2.0.0`)

[简体中文](./README.md) | **English**

**A flagship Agent Skill for de-AI-slop frontend renovation, product UI engineering, and art-directed landing pages — zero npm dependencies, built-in 12-rule real-browser DOM lint, visual Prompt Wizard, and 44 interactive physics motion recipes.**

Works with **Antigravity, Claude Code, Cursor, Codex, Windsurf, Cline, OpenCode**, and any coding agent that supports the `SKILL.md` standard.

> **Live Showcases & Sister Project**:
> - **Interactive Gallery & Visual Prompt Wizard**: https://junzixie.github.io/ui-craft/
> - **Before / After Real-Browser Benchmark**: https://junzixie.github.io/ui-craft/benchmark.html
> - **MotionCraft (44 Interactive Physics Motion Studio)**: https://junzixie.github.io/ui-craft/motioncraft/
> - **Sister Repo · Agares Motion Studio (36 Motion Graphics Components + Offline H.264 MP4 Studio)**: https://github.com/junzixie/agares-motion-skill

---

## 1. Visual Previews (Real Headless Browser Captures)

### Live Gallery & Visual Prompt Wizard (8 Distinct Skeletons · `0` Lint Issues on Desktop & Mobile)
Click **Visual Prompt Wizard** in the top bar to pick a task mode, one of 8 physical visual worldviews, and a hero skeleton — generating a crisp, ready-to-paste `ui-craft v2.0` prompt in one click:

![ui-craft Live Gallery and Prompt Wizard](./docs/gallery-overview.png)

### Real-Browser Benchmark: Vanilla AI Output vs `ui-craft` (`17 → 0` Issues)
Three common web product scenarios audited by the same zero-dependency `scripts/ui-lint.mjs` in headless Chromium (`1440×900` & `390×844`) using `--diff`:

| Scenario | Baseline (No Skill) | After `ui-craft` | Runtime Errors |
| :--- | :---: | :---: | :---: |
| **01 · SaaS Marketing Landing Page** (purple gradient, fake metrics, pill clutter) | 6 issues | **0 issues** | **0** |
| **02 · Operations Dashboard** (nested border boxes, low contrast, visual noise) | 6 issues | **0 issues** | **0** |
| **03 · Product Launch & Pricing Page** (stacked card boxes, weak typographic scale) | 5 issues | **0 issues** | **0** |
| **Total (3 Real Pairs)** | **17 issues** | **0 issues (-17)** | **0** |

![Before vs After Benchmark](./docs/benchmark-compare.png)

### Companion MotionCraft Studio (44 Interactive Physics Motion Effects · `0` Lint Issues)
Tune live spring stiffness, damping, and magnetic strength, compare linear CSS vs physics springs side-by-side, and copy prompts straight into `ui-craft`:

![MotionCraft 44 Effects Studio](./docs/motioncraft-studio.png)

---

## 2. What Makes `ui-craft` Different

1. **L1 / L2 / L3 Safe Legacy Renovation**: Captures a baseline screenshot & JSON report first, then eliminates generic AI slop (purple gradients, nested 4-side borders, decorative status dots, over-bold CJK headings) at the Design Token & shared component root — **never breaking existing business logic or API contracts**.
2. **8 Physical Visual Worldviews for Art-Directed Landings**: Instead of vague adjectives like "modern & premium", anchor the entire page to a concrete material world — **Darkroom Film, Optical Glacier, Sunlit Conservatory, Ink & Vermilion, Swiss Editorial Grid, Precision Instrument, X-Ray Blueprint, or Cotton Letterpress** — paired with a 5-act narrative rhythm and safe scroll-motion ceilings (`±40px` parallax, `< 8°` tilt, `opacity: 1` initial hero).
3. **Anti-Reskin 3-Direction Exploration**: When exploring styles, enforces that any two directions share at most 1 of (hero skeleton, primary visual type, control grammar) — and compiles an offline side-by-side grayscale-toggle `compare.html` via `scripts/build-compare.mjs`.
4. **20 Curated Motion Recipes + Full Usability Matrix**: Four-tier spring/CSS easing tokens, empty/loading/error/success states, accessible form/dialog ergonomics, and 12 non-nested card patterns.
5. **Zero-Dependency 12-Rule Real-Browser Lint (Node.js 18+)**: Runs directly against local Chrome or Edge via an embedded RFC6455 WebSocket client (`scripts/ui-lint.mjs`), capturing desktop (`1440×900`), mobile (`390×844`), and 3-second glance thumbnails (`480×300`) with actionable CSS fix hints and `--diff` scoring.

---

## 3. Quick Start

### Install
```bash
npx skills add junzixie/ui-craft
```
Or copy the `ui-craft/` folder directly into your agent's skill directory (`~/.gemini/config/skills/ui-craft/` for Antigravity, or `~/.agents/skills/ui-craft/` for Claude Code / Cursor / Codex / Windsurf).

### Standalone 12-Rule Browser Lint (No `npm install` Needed)
```bash
# Audit any local dev server or static HTML file
node scripts/ui-lint.mjs http://localhost:5173 --out .ui-craft/lint

# Compare renovated output against a saved baseline
node scripts/ui-lint.mjs ./index.html --out .ui-craft/after --diff .ui-craft/baseline/report.json
```

---

## 4. License & Attribution

Released under the [MIT License](LICENSE) (`Copyright (c) 2026 junzixie`). See [NOTICE](NOTICE) for open-source attributions (including MIT `oil-ui` design workflow inspiration).

Also check out our sister project for motion-graphics video automation: [junzixie/agares-motion-skill](https://github.com/junzixie/agares-motion-skill).
