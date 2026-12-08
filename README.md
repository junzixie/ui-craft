# ui-craft (`v2.0.0`)

**前端去 AI 味优化、产品 UI 设计与艺术落地页旗舰 Agent Skill（零 npm 依赖 · 自带 12 项真实浏览器体检与独立盲审）**

兼容 **Antigravity、Claude Code、Cursor、Codex、Windsurf、Cline、OpenCode** 及任何支持 `SKILL.md` 的 AI 编程助手。

---

## 一、它解决什么问题？

1. **存量老项目去 AI 味翻新（L1 / L2 / L3 分级）**：接手已有 React / Vue / Next / Tailwind / 原生 HTML 页面时，先留基线截图，再从 Design Token 与共享组件源头治理“紫蓝渐变、卡片套娃、满屏彩色胶囊、中文字重全粗体”等 AI 味通病，**100% 保护原有业务逻辑不坏**。
2. **艺术落地页与品牌发布页（v2.0 新增）**：内置 **8 套具象视觉世界观锚点**（赤陶暗房、极地折射、潮湿苔藓温室、宣纸版画、瑞士印刷海报、工业仪器台、光学暗箱、棉纸活版）+ **5 幕落地页叙事节拍** + **滚动叙事安全上限**，做出第一眼就有记忆点的网页。
3. **3 方向防换皮对比页**：需要挑风格时，强制任意两套方案在首屏骨架、主视觉类型、控件语法上最多只有 1 项相同，并一键用 `scripts/build-compare.mjs` 生成可离线打开的同屏对比页 `compare.html`。
4. **20 款物理交互动效 + 工程可用性规范**：内置四档弹簧/原生 CSS 缓动 Token、20 款精选微交互与滚动叙事配方、空/加载/失败/成功四态矩阵、表单浮层无障碍闭环与 12 种反套娃卡片骨架。
5. **零依赖真实浏览器 12 项自动体检 + 独立盲审**：无需 `npm install`，仅靠 **Node.js 18+** 和本机 Chrome/Edge 运行 `scripts/ui-lint.mjs`，一次性拍下桌面（`1440×900`）、手机（`390×844`）与 3 秒缩略图（`480×300`），输出 12 类 AI 味问题与可执行 CSS 修复建议，并支持 `--diff` 对比改造前后成绩单。

---

## 二、快速安装与使用

### 1. 安装方式
**一键安装（推荐）**：
```bash
npx skills add junzixie/ui-craft
```
或直接把 `ui-craft/` 目录复制到你的 Agent Skill 目录（Antigravity：`~/.gemini/config/skills/ui-craft/`；Claude Code / Cursor / Codex：`~/.agents/skills/ui-craft/`）。

- **在线实机画廊与实证对比**：https://junzixie.github.io/ui-craft/
- **44 款物理交互动效调参台（MotionCraft）**：https://junzixie.github.io/ui-craft/motioncraft/

### 2. 直接发给 AI 的常用口令
- **存量项目去 AI 味（推荐 L2）**：
  > 用 `ui-craft` 按 L2 级别翻新这个页面：先跑基线截图，从 Design Token 和共享组件源头去掉 AI 味，别动业务逻辑，改完过 12 项体检并派盲审。
- **做高审美艺术落地页**：
  > 用 `ui-craft` 的艺术落地页模式，为【你的产品名】设计一款发布页，先挑 1 套视觉世界观锚点、写动手前 6 行给我确认，再实现并过 12 项体检。
- **先看 3 套不同风格对比再定**：
  > 用 `ui-craft` 为【你的产品名】出 3 套骨架和调性完全不同的首屏方向，生成离线 `compare.html` 同屏对比页让我选。

### 3. 单独运行 12 项浏览器体检脚本（支持 Node.js 18+）
```bash
node "<skill>/scripts/ui-lint.mjs" http://localhost:5173 --out .ui-craft/lint
# 存量翻新后对比基线输出清零成绩单：
node "<skill>/scripts/ui-lint.mjs" ./index.html --out .ui-craft/after --diff .ui-craft/baseline/report.json
```

---

## 三、目录结构

```text
ui-craft/
├── SKILL.md                              # 总控入口与渐进式任务路由 (v2.0.0)
├── README.md                             # 本说明文档
├── LICENSE                               # MIT License
├── NOTICE                                # 开源归属与灵感致谢声明
├── references/                           # 按需加载手册（默认只读命中的 1 份）
│   ├── renovation-sop.md                 # 存量老项目 L1/L2/L3 源头翻新 SOP
│   ├── art-landing-anchors.md            # 8 套艺术落地页世界观锚点 + 滚动叙事规范
│   ├── direction-and-explore.md          # 0→1 动手前 6 行、8 种骨架与 3 方向防换皮
│   ├── aesthetic-constitution.md         # 审美宪法（色板/中英排版/真实数据/模糊词翻译）
│   ├── usability-and-cards.md            # 四态矩阵、表单浮层、工作台布局与 12 种反套娃卡片
│   ├── motion-recipes.md                 # 原生 CSS 动效原则与 6 条工程避坑配方
│   ├── interaction-motion-pack.md        # 20 款高频网页交互动效参数与零依赖代码
│   └── blind-reviewer.md                 # 仅限独立盲审子 Agent 读取的评分细则
└── scripts/                              # 零依赖 Node.js 18+ 实测工具
    ├── ui-lint.mjs                       # 无头浏览器截图 + 12 项体检 + --diff 对比成绩单
    └── build-compare.mjs                 # 3 方向离线同屏对比页生成器
```

---

## 四、开源协议与致谢

本项目采用 [MIT License](LICENSE) 开源（`Copyright (c) 2026 junzixie`），第三方思路致谢见 [NOTICE](NOTICE)。
