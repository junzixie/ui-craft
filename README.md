# ui-craft (`v3.1.0`)

**简体中文** | [English](./README.en.md)

**不止是一篇提示词——这是一套带 14 项真实浏览器体检、100 分制离线可视化 HTML 报告、8 套视觉世界观实时 Token 实验室与 44 款物理交互动效台的前端去 AI 味旗舰工具链（零 npm 依赖 · Node.js 18+ 开箱即用）。**

兼容 **Antigravity、Claude Code、Cursor、Codex、Windsurf、Cline、OpenCode** 及任何支持 `SKILL.md` 规范的 AI 编程助手。

> **在线展厅与兄弟开源项目**：
> - **8 套实机画廊 & 可视化口令生成器**：https://junzixie.github.io/ui-craft/
> - **8 套视觉世界观 × 实时 Design Token 实验室（导出 CSS / Tailwind v4 / DESIGN.md）**：https://junzixie.github.io/ui-craft/tokens.html
> - **无 Skill vs ui-craft 实证对比榜**：https://junzixie.github.io/ui-craft/benchmark.html
> - **MotionCraft 44 款物理交互动效台（0 告警版）**：https://junzixie.github.io/ui-craft/motioncraft/
> - **兄弟项目 · Agares Motion Studio v5.0（36 款动效 + 电影级 WebAudio 拟音 + 离线 H.264 MP4）**：https://github.com/junzixie/agares-motion-skill

---

## 一、真机实拍预览

### 1. 8 套视觉世界观 × 实时 Design Token 实验室（`tokens.html` · 实测 `100/S`）
告别“给我做个高级感页面”的玄学抽卡——点击 8 套物理世界观（赤陶暗房 / 极地折射 / 潮湿苔藓温室 / 宣纸版画 / 瑞士印刷海报 / 工业仪器台 / 光学暗箱 / 棉纸活版），在真实产品界面上即时换肤并微调圆角、密度与强调色，一键复制或下载 `tokens.css`、Tailwind v4 `@theme` 或完整 `DESIGN.md`：

![ui-craft v3.0 实时 Design Token 实验室](./docs/tokens-lab.png)

### 2. 14 项真实浏览器体检 + 100 分制离线可视化 HTML 报告（`audit-report.html`）
每次跑完 `scripts/ui-lint.mjs`，不仅在终端给出逐条 CSS 修改建议，还会**自动生成单文件离线 `audit-report.html`**（内嵌 1440×900 桌面图、390×844 手机图、480×300 三秒一眼缩略图与 `--diff` 前后分数跃升卡，双击即看，可直接发客户或挂进 PR）：

![ui-craft v3.0 14项体检离线 HTML 报告](./docs/audit-report.png)

### 3. 无 Skill vs `ui-craft` 真实机器体检对比（14 项实测清零）
在真实无头 Chromium（桌面 `1440×900` + 手机 `390×844`）下实跑 `--diff`，连 AI 最典型的紫蓝渐变光晕（`aiPurpleGlow`）与空洞口号（`aiClicheCopy`）一并抓出清零：

| 对比场景 | 无 Skill 基线得分 / 告警 | 经 `ui-craft` 改造后 | 运行时报错 |
| :--- | :---: | :---: | :---: |
| **01 · SaaS 营销落地页（去紫渐变 / 假数据 / 满屏胶囊）** | `0 分 (D)` · 14 项 | **`100 分 (S)` · 0 项** | **0 个** |
| **02 · 数据运营工作台（去套娃框 / 紫渐变横幅 / 粗重数字）** | `0 分 (D)` · 13+ 项 | **`100 分 (S)` · 0 项** | **0 个** |
| **03 · 产品发布与技术文档页（去堆砌卡片 / 修正对比度与行高）** | `0 分 (D)` · 13 项 | **`100 分 (S)` · 0 项** | **0 个** |

![无 Skill vs ui-craft 实证对比榜](./docs/benchmark-compare.png)

### 4. 8 套实机作品画廊（含可视化口令生成器）& MotionCraft 44 款动效台
![ui-craft 实机作品画廊与可视化口令生成器](./docs/gallery-overview.png)
![MotionCraft 44 款物理交互动效调参台](./docs/motioncraft-studio.png)

---

## 二、30 秒安装与开箱实测

### 1. 一键安装（支持全平台自动识别 IDE）
```bash
# 方式 A：通过 skills CLI 一键安装
npx skills add junzixie/ui-craft

# 方式 B：克隆后运行零依赖跨 IDE 自动安装器（自动识别 Antigravity / Claude Code / Cursor / Codex / Windsurf）
git clone https://github.com/junzixie/ui-craft.git
cd ui-craft
node scripts/setup.mjs --check   # 先做只读环境体检（Node 18+ 与本地 Chrome/Edge）
node scripts/setup.mjs           # 一键安装到本机已装的 AI 编程助手
```

### 2. 直接运行 14 项真实浏览器体检（零 npm 依赖，自动出 `audit-report.html`）
```bash
# 对本地服务或静态 HTML 跑全量 14 项体检 + 100 分评级
node scripts/ui-lint.mjs http://localhost:5173 --out .ui-craft/lint

# 改造后对比基线，生成「改造前 D → 改造后 S」可视化 HTML 成绩单
node scripts/ui-lint.mjs ./index.html --out .ui-craft/after --diff .ui-craft/baseline/report.json

# 真实商业项目工程选项：规则白名单（兼容 .ui-craftrc.json）、点击交互态体检与 CI 质量门禁
node scripts/ui-lint.mjs http://localhost:5173 --allow-brand-purple --click "#open-modal" --min-score 90 --fail-on-error

# 运行双向精度/召回回归校准集（防误杀 + 防规则退化）
node scripts/eval-regression.mjs
```

### 3. 直接发给 AI 的常用口令
- **存量老项目去 AI 味（推荐 L2）**：
  > 用 `ui-craft` 按 L2 级别翻新这个页面：先跑基线截图，从 Design Token 和共享组件源头去掉 AI 味，别动业务逻辑，改完跑 14 项 `ui-lint.mjs --diff` 达到 S 级并派独立盲审。
- **0→1 艺术落地页**：
  > 用 `ui-craft` 的艺术落地页模式，为【你的产品名】设计发布页，锁定 1 套物理视觉世界观锚点、先写动手前 6 行给我确认，再实现并跑 14 项体检。
- **3 方向防换皮对比**：
  > 用 `ui-craft` 为【你的产品名】出 3 套骨架和调性完全不同的首屏方向，生成离线 `compare.html` 同屏对比页让我选。

---

## 三、仓库结构

```text
ui-craft/
├── SKILL.md                              # Agent Skill 总控入口与渐进式任务路由（v3.0.0）
├── references/                           # 按需加载的 8 份专业设计/工程手册
│   ├── renovation-sop.md                 # 存量老项目 L1/L2/L3 源头翻新 SOP
│   ├── art-landing-anchors.md            # 8 套艺术落地页世界观锚点 + 滚动叙事规范
│   ├── direction-and-explore.md          # 0→1 动手前 6 行、8 种骨架与 3 方向防换皮
│   ├── aesthetic-constitution.md         # 审美宪法（色板/中英排版/真实数据/模糊词翻译）
│   ├── usability-and-cards.md            # 四态矩阵、表单浮层、工作台布局与 12 种反套娃卡片
│   ├── motion-recipes.md                 # 原生 CSS 动效原则与 6 条工程避坑配方
│   ├── interaction-motion-pack.md        # 20 款高频网页交互动效参数与零依赖代码
│   └── blind-reviewer.md                 # 仅限独立盲审子 Agent 读取的评分细则
├── scripts/
│   ├── ui-lint.mjs                       # 零依赖 14 项体检 + 白名单 + --click 交互态 + CI 门禁 + HTML 报告
│   ├── eval-regression.mjs               # 双向精度/召回回归校准套件（防误杀 + 防退化）
│   ├── setup.mjs                         # 跨 IDE 一键安装器与环境自检脚本
│   ├── build-compare.mjs                 # 3 方向离线同屏灰度对比页生成器
│   └── add-work.mjs                      # 新作品实机截图 + 自动体检收录脚本
├── index.html                            # 8 套实机作品画廊 + 可视化口令生成器
├── tokens.html                           # 8 套世界观实时 Design Token 实验室（CSS / Tailwind v4 / DESIGN.md）
├── benchmark.html                        # 无 Skill vs ui-craft 前后实证对比榜
├── motioncraft/                          # MotionCraft 44 款交互动效台静态构建版（0 告警）
├── works/                                # 8 套实机入库作品（均通过 0 告警体检）
├── benchmarks/                           # 3 组可点击打开的前后对比原始 HTML
├── docs/                                 # 16:10 真机实拍图
├── LICENSE                               # MIT License
└── NOTICE                                # 开源归属与灵感致谢声明
```

---

## 四、开源协议与致谢

本项目采用 [MIT License](LICENSE) 开源（`Copyright (c) 2026 junzixie`），第三方思路致谢见 [NOTICE](NOTICE)。
如果你也在做短视频 / 科技评测 / 动态图形自动成片，欢迎使用姐妹开源项目：[junzixie/agares-motion-skill](https://github.com/junzixie/agares-motion-skill)。
