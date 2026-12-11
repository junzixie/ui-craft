# ui-craft (`v4.6.0`)

**简体中文** | [English](./README.en.md)

**让普通人也能用 AI 做出一眼惊艳的好网页——一套集「项目雷达 `project-radar.mjs` + 39 套高定基因库 `match-recipe.mjs`」「原生触觉物理微交互与活产品微缩舞台」「零依赖参考站/图实测采样器」「20 项真实浏览器和谐度体检与双协议门禁（`--check-file` / `--check-motion`）」「大白话改稿与五大微调控」于一体的前端全栈 Skill 工具链（Node.js 18+ · 零 npm / 零 Python 依赖）。**

兼容 **Antigravity、Claude Code、Cursor、Codex、Windsurf、Cline、OpenCode** 及任何支持 `SKILL.md` 规范的 AI 编程助手。

> **在线展厅、免费直下与商业高定版（Pro + 附赠强视觉）**：
> - **开源免费版在线画廊 & 口令生成器**：https://junzixie.github.io/ui-craft/
> - **免费版离线下包（GitHub Release ZIP）**：https://github.com/junzixie/ui-craft/releases/latest
> - **8 套视觉世界观 × 实时 Design Token 实验室（CSS / Tailwind v4 / DESIGN.md）**：https://junzixie.github.io/ui-craft/tokens.html
> - **无 Skill vs ui-craft 实证对比榜**：https://junzixie.github.io/ui-craft/benchmark.html
> - **MotionCraft 44 款物理交互动效台**：https://junzixie.github.io/ui-craft/motioncraft/
> - **商业高定版 `ui-craft-pro` + 附赠强视觉旗舰 `ui-craft-motion`（39 套实样画廊 & 卡密激活）**：https://agares.online/ui-craft/
> - **兄弟开源项目 · Agares Motion Studio（短视频动效工作台）**：https://github.com/junzixie/agares-motion-skill

### 免费开源版 vs 商业高定 Pro（买 Pro 免费附赠强视觉 `ui-craft-motion`）

免费版 **`ui-craft`（MIT 开源）** 已经把「0→1 做新页面 + 项目雷达 + 39 套设计基因选型 + 20 项真浏览器体检」完整公开，可直接 `npx skills add junzixie/ui-craft` 或去 [Releases](https://github.com/junzixie/ui-craft/releases/latest) 直接下载。  
如果你需要**存量商业项目 L1/L2/L3 翻新、整站 `DESIGN.md` 冲突治理、3 轮冲 9 分视觉/UX 双轨盲审、19 套反套娃卡片源码**，以及**纯代码 Three.js 3D / WebGL2 强视觉滚动大片（`ui-craft-motion`）**，付费版与强视觉包均采用独立服务端卡密签发保护（未开源）：

- 预览 39 件原创实样与分档对比：**https://agares.online/ui-craft/**
- 购卡后永久激活与 ZIP / CLI 下载中心：**https://agares.online/ui-craft/activate.html**
- ⚠️ 已安装 `ui-craft-pro` 时无需同时安装免费版，避免两套同职责 Skill 抢占触发。

---

## 一、`v4.6.0` 核心升级：为什么别人装上就能整出好网页？

0. **项目雷达自动感知 + 39 套高定基因选型（`v4.5+` 新增）**：
   动手前 0.5 秒用 `project-radar.mjs` 自动识别 0→1 新建或存量 React/Next/Vue/Tailwind/AntD/shadcn 设计债，并用 `match-recipe.mjs` 从 39 套行业骨架配方里自动挑出 3 套真差异 A / B / C 方向卡。

1. **小白零门槛起手（3 问 + 3 维旋钮 + 8 大行业预设）**：
   不需要会说设计黑话，直接选「克制工具 / 现代产品发布 / 艺术大片」三档，或报出 **`构图张力 / 动效强度 / 信息密度`（1–10）** 三个旋钮，按 8 大高频行业自动匹配骨架、主角与避坑清单。
2. **补齐“压得住场”的视觉主角与活产品舞台**：
   新增 [视觉主角、素材与活舞台手册](references/visual-assets-and-stage.md)：教 AI 用**活产品微缩演示舞台（Live Mini-Mockup）**替代死板的“小图标 + 两行字”，并提供 **6 段融底生图公式**、**4 款轻量低功耗材质层**（细微胶片颗粒 / 建筑基准线 / 实时半色调点阵 / 有机光场）以及 **GSAP + ScrollTrigger + Lenis 滚动分镜蓝图**。
3. **零依赖参考站 & 参考图实测采样器（`scripts/sample-reference.mjs`）**：
   丢给 AI 一个喜欢的网页 URL 或本地截图，一行命令实测提取真实色板、字体族、H1/H2/正文真实字阶与首屏比例，告别“凭印象抄个大概”。
4. **整站扩页不跑偏 + 大白话改稿 + 五大微调控**：
   新增 [整站扩页与改稿微调控手册](references/site-and-iteration.md)：支持 `PRODUCT.md` + `DESIGN.md` 持久化冻结共享件；把“再高级一点 / 有点土 / 太挤”翻译成可执行像素改动，并支持一句话直达 **`bolder` / `quieter` / `distill` / `harden` / `extract`** 五大微调控。
5. **20 项真实浏览器和谐度体检（`ui-lint.mjs`）+ 双协议门禁 + 视觉/UX 双轨盲审**：
   在原有 18 项反 AI 味与无障碍体检基础上，新增 **字阶倒挂检测（`headingHierarchyInversion`）**、**圆角体系失控（`radiusChaos`）**、**顶栏纵向削字裁切（`headerVerticalClip`）** 以及 **`--check-file` 双击直开门禁 / `--check-motion` 动效帧差检测**。

---

## 二、30 秒安装与开箱实测

### 1. 一键安装（支持全平台自动识别 IDE）
```bash
# 方式 A：通过 skills CLI 一键安装
npx skills add junzixie/ui-craft

# 方式 B：克隆后运行零依赖跨 IDE 自动安装器
git clone https://github.com/junzixie/ui-craft.git
cd ui-craft
node scripts/setup.mjs --check   # 只读环境体检（Node 18+ 与本地 Chrome/Edge）
node scripts/setup.mjs           # 一键安装到本机已装的 AI 编程助手
```

### 2. 核心脚本速查（全栈零 npm / 零 Python 依赖）
```bash
# 0) 项目雷达与 39 套设计基因选型
node scripts/project-radar.mjs . --intent "优化我的管理后台"
node scripts/match-recipe.mjs "现代办公 后台" --tier base

# 1) 采样参考网站或参考图片（提取真实色板、字体、字阶与参考截图）
node scripts/sample-reference.mjs https://example.com --out .ui-craft/ref
node scripts/sample-reference.mjs ./inspiration.png --out .ui-craft/ref

# 2) 运行 20 项真实浏览器体检 + file:/// 双击核验 + 100 分制离线 HTML 报告
node scripts/ui-lint.mjs http://localhost:5173 --check-file --out .ui-craft/lint

# 3) 改造后对比基线，生成「改造前 D → 改造后 S」跃升成绩单
node scripts/ui-lint.mjs ./index.html --out .ui-craft/after --diff .ui-craft/baseline/report.json

# 4) 真实商业项目：规则白名单 + 点击交互态体检 + CI 质量门禁
node scripts/ui-lint.mjs http://localhost:5173 --allow-brand-purple --click "#open-modal" --min-score 90 --fail-on-error

# 5) 双向精度/召回回归校准集（12 用例覆盖 20 项规则防误杀与防退化）
node scripts/eval-regression.mjs
```

### 3. 直接发给 AI 的常用口令
- **小白从零做官网（活产品舞台 + 旋钮）**：
  > 用 `ui-craft` 帮我给【你的产品名】做一个官网，按现代产品发布档（张力 7 / 动效 7 / 密度 4），首屏和核心功能卡用活产品微缩演示舞台，先出蓝图确认再实现，跑完 20 项体检 100/S 并做独立盲审。
- **丢参考站/参考图拆标杆**：
  > 用 `ui-craft` 先用 `sample-reference.mjs` 采样这个参考页（或这张参考图），取它的排版秩序和呼吸感但别撞脸，给我的【产品】做一套新网页。
- **存量老项目去 AI 味（推荐 L2）**：
  > 用 `ui-craft` 按 L2 级别翻新这个页面：先跑基线截图，从 Design Token 和共享组件源头去掉 AI 味，别动业务逻辑，改完跑 20 项 `ui-lint.mjs --diff` 达到 S 级。
- **一句话精准改稿**：
  > 用 `ui-craft` 对当前页面执行 `bolder`（把展示字阶和视觉主角放大，不要加花哨渐变） / `quieter` / `distill` / `harden` / `extract`。

---

## 三、仓库结构

```text
ui-craft/
├── SKILL.md                              # Agent Skill 总控入口、项目雷达、39 套基因选型与渐进式路由（v4.6.0）
├── references/                           # 按需加载的 12 份设计/工程手册与 39 套基因库
│   ├── visual-assets-and-stage.md        # 视觉主角 4 选 1、活产品微缩舞台、6 段融底生图与轻量材质
│   ├── site-and-iteration.md             # 整站页面地图、DESIGN.md 沉淀、大白话改稿与 5 微调控
│   ├── direction-and-explore.md          # 3 维旋钮、5 维调性、8 大行业配方、拆标杆与 3 方向防换皮
│   ├── art-landing-anchors.md            # 8 套物理世界观、落地页精确分镜 Blueprint 与 GSAP/Lenis 滚动叙事
│   ├── renovation-sop.md                 # 存量老项目 L1/L2/L3 源头翻新 SOP
│   ├── framework-recipes.md              # 真实生产框架改造实战（React/Next/Vue/Tailwind/组件库洗皮）
│   ├── aesthetic-constitution.md         # 审美宪法（色板/中英排版/真实数据/模糊词翻译）
│   ├── usability-and-cards.md            # 四态矩阵、表单浮层、工作台布局与 12 种反套娃卡片
│   ├── motion-recipes.md                 # 原生 CSS 动效原则与 6 条工程避坑配方
│   ├── interaction-motion-pack.md        # 20 款高频动效 + 触觉物理微交互零依赖代码范式
│   ├── recipe-catalog.json               # 39 套高定设计基因库
│   └── blind-reviewer.md                 # 仅限隔离评审子 Agent 读取的视觉盲审 + 轻量 UX 走查手册
├── scripts/
│   ├── project-radar.mjs                 # 零依赖项目雷达与设计债扫描器
│   ├── match-recipe.mjs                  # 39 套高定设计基因自动选型器（生成 A/B/C 真差异方向卡）
│   ├── ui-lint.mjs                       # 零依赖 20 项真实浏览器体检 + --fix-plan + 白名单 + --click + CI 门禁 + HTML 报告
│   ├── sample-reference.mjs              # 零依赖参考站 URL / 本地图片真实色板、字体与字阶采样器
│   ├── eval-regression.mjs               # 双向精度/召回回归校准套件（12 用例覆盖 20 项规则）
│   ├── setup.mjs                         # 跨 IDE 一键安装器与环境自检脚本
│   └── build-compare.mjs                 # 3 方向离线同屏对比页生成器
├── LICENSE                               # MIT License
└── NOTICE                                # 开源归属与方法论致谢声明
```

---

## 四、双块分工矩阵：界面底座（开源 + Pro）vs 独立炫酷动效（`ui-craft-motion`）

为了防止“极度克制的高定秩序”与“极度绚丽的 WebGL/3D 电影大片”在同一套提示词里左右脑打架，整套体系清晰拆分为两块独立搭档（全部不依赖 AI 生图）：

| 能力维度 | 开源版 `ui-craft`（MIT） | 旗舰版 `ui-craft-pro`（类 Oil UI） | 独立兄弟 `ui-craft-motion`（炫酷网页） |
| :--- | :---: | :---: | :---: |
| **核心定位** | 单页去 AI 味 + 20 项实机体检 | 极度克制高定界面、工作台与商业整站 | 纯开源代码炫酷大片与实时 3D/着色器 |
| 小白 3 问、3 维旋钮、8 大行业预设、3 方向对比页 | ✓ | ✓（12 套桌面/移动世界观） | 9 大物理级视觉引擎起手式 |
| 20 项真实浏览器体检（`ui-lint.mjs`）+ 参考站采样 | ✓ | ✓ + 自主风险探针与 `--fix-plan` | ✓（防 AI 紫蓝俗气光球与 WebGL 黑屏） |
| 免费 CC0 公共素材策展（`curate-media.mjs` + `prep-layer.mjs`） | — | **✓ Pro 独享** | 零图片依赖，纯代码生成光影 |
| 19 套反套娃卡片与空间容器 + 存量三路翻新 + 整站 `DESIGN.md` | 基础 | **✓ Pro 完整独享** | 可与底座自由组合联用 |
| 4 套 WebGL2/GLSL 实时着色器 + Three.js 3D 雕塑 + 滚动一镜到底 | — | 委派 `ui-craft-motion` | **✓ 专精独享** |
| 独立评审闭环 | 1 轮视觉盲审 | **✓ 3 轮冲 9 分视觉/UX 双轨盲审** | **✓ 炫酷页专项体检 + 独立盲审** |
| **获取方式** | **MIT 公开开源（本仓库 / Release 免费直下）** | **一次买断 · 永久更新（卡密服务端签发）** | **买 Pro 免费附赠（随 Pro 授权解锁）** |

> **如何升级 Pro 与强视觉包**：前往 **[Agares UI-Craft 39 件画廊与购买入口](https://agares.online/ui-craft/)** 查看三档完整效果，或在 **[卡密激活与下载中心](https://agares.online/ui-craft/activate.html)** 兑换激活码后通过网页 ZIP 或 CLI 一键装齐（所有付费包源码均由服务端鉴权签发，绝不暴露于公开仓库）。

---

## 五、开源协议与致谢

本项目采用 [MIT License](LICENSE) 开源（`Copyright (c) 2026 junzixie`），第三方开源思路致谢见 [NOTICE](NOTICE)。
如果你也在做短视频 / 科技评测 / 动态图形自动成片，欢迎使用姐妹开源项目：[junzixie/agares-motion-skill](https://github.com/junzixie/agares-motion-skill)。
