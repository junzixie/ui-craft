# ui-craft (`v4.5.0`)

[简体中文](./README.md) | **English**

**More than a prompt — a zero-dependency frontend craft toolchain that helps anyone turn vague ideas into memorable, production-grade websites and renovated UIs.** Includes automatic `project-radar.mjs` stack sensing, `match-recipe.mjs` 39-recipe DNA selection, 3-question onboarding & 1–10 style dials (`Variance / Motion / Density`), Living Mini-Mockup & tactile physics formulas, a zero-dependency reference URL/image sampler (`sample-reference.mjs`), plain-language revision & 5 micro-commands (`bolder / quieter / distill / harden / extract`), a **20-rule real-browser Harmonization DOM linter** (`--check-file` + `--check-motion`) with 100-point `S–D` scoring & offline HTML reports, and dual-track blind visual + UX review.

Compatible with **Antigravity, Claude Code, Cursor, Codex, Windsurf, Cline, OpenCode**, and any `SKILL.md`-compatible coding agent. Requires only **Node.js 18+** and local Chrome/Chromium/Edge (zero npm dependencies, zero Python dependencies).

> **Live Gallery & Companion Tools**:
> - **Live Showcase & Prompt Wizard**: https://junzixie.github.io/ui-craft/
> - **8-Worldview Live Design Token Lab (CSS / Tailwind v4 / DESIGN.md)**: https://junzixie.github.io/ui-craft/tokens.html
> - **No-Skill vs ui-craft Benchmark**: https://junzixie.github.io/ui-craft/benchmark.html
> - **MotionCraft 44-Effect Studio (Zero-Lint Build)**: https://junzixie.github.io/ui-craft/motioncraft/

---

## What's New in `v4.5.0`

0. **Project Radar & 39-Recipe DNA Matcher (`scripts/project-radar.mjs` & `scripts/match-recipe.mjs`)**: Automatically detects 0-to-1 vs brownfield React/Next/Vue/Tailwind/AntD/shadcn stacks and proposes 3 genuinely distinct A/B/C layout directions in 0.5s.

1. **Beginner-Friendly Onboarding & 3 Visual Dials**: 3 quick questions + explicit `1–10` dials (`Design Variance`, `Motion Intensity`, `Visual Density`) + 8 industry presets so non-designers immediately hit the right layout skeleton and tone.
2. **Living Visual Heroes (`references/visual-assets-and-stage.md`)**: Replaces generic icon cards and AI purple orbs with a 4-path visual-hero decision tree — **Living Mini-Mockup stages**, **6-part seamless-backdrop image prompting**, **lightweight Canvas/WebGL/SVG atmospheric layers** (`DPR <= 2`, offscreen pause), and **high-contrast editorial typography**.
3. **Zero-Dependency Reference Sampler (`scripts/sample-reference.mjs`)**: Pass any reference URL or local image to extract real dominant colors, font families, H1/H2/body type scale, and hero metrics into `reference-profile.json` before designing.
4. **Multi-Page Governance & 5 Micro-Commands (`references/site-and-iteration.md`)**: Persistent `PRODUCT.md` + `DESIGN.md`, cross-page freeze checklist, plain-language feedback translator, and direct verbs (`bolder`, `quieter`, `distill`, `harden`, `extract`).
5. **20-Rule Harmonization Linter + `file:///` & Motion Gates**: Expands `ui-lint.mjs` to **20+ rules** (adding `headingHierarchyInversion`, `radiusChaos`, `headerVerticalClip`, `--check-file`, and `--check-motion`) alongside isolated visual + UX walkthroughs.

---

## Quick Start

```bash
# Install via skills CLI
npx skills add junzixie/ui-craft

# Or clone and run the zero-dependency cross-IDE installer
git clone https://github.com/junzixie/ui-craft.git
cd ui-craft
node scripts/setup.mjs --check
node scripts/setup.mjs
```

### Core CLI Commands

```bash
# Sample colors, fonts, and type scale from a reference URL or image
node scripts/sample-reference.mjs https://example.com --out .ui-craft/ref

# Run 18-rule real-browser audit + generate offline audit-report.html
node scripts/ui-lint.mjs http://localhost:5173 --out .ui-craft/lint

# Compare before/after scores with CI gate and interactive click state
node scripts/ui-lint.mjs http://localhost:5173 --diff .ui-craft/baseline/report.json --click "#open-modal" --min-score 90 --fail-on-error

# Run the two-sided calibration regression suite
node scripts/eval-regression.mjs
```

---

## Two-Track Ecosystem: UI Systems (`ui-craft` / `ui-craft-pro`) + Kinetic Spectacle (`ui-craft-motion`)

To prevent calm editorial rigor and high-energy WebGL/3D spectacle from polluting each other in a single prompt, the ecosystem splits cleanly into two zero-AI-image-gen tracks:

| Capability | `ui-craft` (Open Source · MIT) | `ui-craft-pro` (Oil-style Pro) | `ui-craft-motion` (Kinetic Web) |
| :--- | :---: | :---: | :---: |
| 3-question onboarding, 1–10 dials, 8 presets, 3-direction compare | ✓ | ✓ (12 desktop/mobile worldviews) | 4-path kinetic engine router |
| 18-rule real-browser linter (`ui-lint.mjs`) + reference sampler | ✓ | ✓ + 7-point risk probe | ✓ (anti-purple-slop & shader QA) |
| Free CC0 open media curator (`curate-media.mjs` + `prep-layer.mjs`) | — | **✓ Pro Exclusive** | Zero-image pure-code optics |
| 19 anti-slop cards/containers + L1/L2/L3 renovation + `DESIGN.md` freeze | Basics | **✓ Full Pro** | Composable with base system |
| 4 WebGL2/GLSL shaders + Three.js 3D stages + pinned scroll reel | — | Delegates to `ui-craft-motion` | **✓ Dedicated Specialist** |
| Independent blind review loop | 1-round visual review | **✓ Up to 3-round 9/10 + live UX** | **✓ Motion QA + blind visual review** |

---

## License & Attribution

Released under the [MIT License](LICENSE) (`Copyright (c) 2026 junzixie`). See [NOTICE](NOTICE) for open-source methodology acknowledgments.
