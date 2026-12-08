# ui-craft (`v2.0.0`)

**简体中文** | [English](./README.en.md)

**前端去 AI 味优化、产品 UI 设计与艺术落地页旗舰 Agent Skill — 零 npm 依赖、自带 12 项真实浏览器体检、可视化口令生成器与 44 款物理交互动效台。**

兼容 **Antigravity、Claude Code、Cursor、Codex、Windsurf、Cline、OpenCode** 及任何支持 `SKILL.md` 规范的 AI 编程助手。

> **配套资源与兄弟开源项目**：
> - **在线实机画廊 & 可视化口令生成器**：https://junzixie.github.io/ui-craft/
> - **无 Skill vs ui-craft 实证对比榜**：https://junzixie.github.io/ui-craft/benchmark.html
> - **MotionCraft 44 款物理交互动效台**：https://junzixie.github.io/ui-craft/motioncraft/
> - **兄弟项目 · Agares Motion Studio（视频动态图形工作台 · 36 组件 + 离线 H.264 MP4）**：https://github.com/junzixie/agares-motion-skill

---

## 一、真机实拍预览

### 1. 实机画廊与可视化口令生成器（8 套不同骨架作品 · 桌面/手机双端 `0` 告警）
点击右上角「可视化口令生成器」，选好任务模式、8 套视觉世界观与 8 种首屏骨架，即可一键复制零废话执行口令：

![ui-craft 实机作品画廊与可视化口令生成器](./docs/gallery-overview.png)

### 2. 无 Skill vs `ui-craft` 真实机器体检对比（`17 → 0` 告警清零）
3 组常见高频业务页，使用同一套零依赖 `scripts/ui-lint.mjs` 在真实无头浏览器（`1440×900` & `390×844`）下实跑 `--diff` 取证：

| 对比场景 | 无 Skill 基线页告警 | 经 `ui-craft` 改造后告警 | 改造后运行时报错 |
| :--- | :---: | :---: | :---: |
| **01 · SaaS 营销落地页（去紫渐变 / 假数据 / 满屏胶囊）** | 6 项 | **0 项** | **0 个** |
| **02 · 数据运营工作台（去套娃框 / 压低视觉噪音）** | 6 项 | **0 项** | **0 个** |
| **03 · 产品发布与价格页（去堆砌卡片 / 修正对比度与字阶）** | 5 项 | **0 项** | **0 个** |
| **合计（3 组实测）** | **17 项** | **0 项（清零 17 项）** | **0 个** |

![无 Skill vs ui-craft 实证对比榜](./docs/benchmark-compare.png)

### 3. 配套 MotionCraft 44 款交互动效词典与物理弹簧调参台（`0` 告警）
支持实时拖拽物理参数（弹簧刚度、阻尼、吸附力度）、同屏对比线性动画与弹簧曲线，一键生成发给 `ui-craft` 的复刻指令：

![MotionCraft 44 款物理交互动效调参台](./docs/motioncraft-studio.png)

---

## 二、核心能力一览

1. **存量老项目去 AI 味翻新（L1 / L2 / L3 分级）**：接手已有 React / Vue / Next / Tailwind / 原生 HTML 页面时，先跑 `ui-lint.mjs` 留存基线截图，再从 Design Token 与共享组件源头治理紫蓝渐变、卡片套娃、状态胶囊堆砌、中文字重全粗体等 AI 味通病，**严守工程边界，不破坏原有业务逻辑**。
2. **艺术落地页与品牌发布页（8 套具象物理世界观）**：内置 **赤陶暗房、极地折射、潮湿苔藓温室、宣纸版画、瑞士印刷海报、工业仪器台、光学暗箱、棉纸活版印刷** 8 套可直接落地的世界观锚点 + **5 幕叙事节拍** + 滚动叙事安全上限（视差 `±40px`、倾角 `< 8°`、首屏永不透明卡死）。
3. **3 方向防换皮对比页**：需要挑风格时，强制任意两套方案在首屏骨架、主视觉类型、控件语法上最多仅允许 1 项相同，并用 `scripts/build-compare.mjs` 一键生成可离线打开的灰度比骨架对比页 `compare.html`。
4. **20 款物理交互动效 + 工程可用性闭环**：内置四档弹簧与原生 CSS 缓动 Token、20 款精选微交互配方、空态/加载态/报错态/成功态四态矩阵、表单浮层无障碍闭环与 12 种反套娃卡片骨架。
5. **零 npm 依赖真实浏览器 12 项体检（Node.js 18+）**：无需 `npm install`，直接通过内置 RFC6455 WebSocket 驱动本机 Chrome / Edge 拍下桌面（`1440×900`）、手机（`390×844`）与 3 秒缩略图（`480×300`），输出可执行修复提示并支持 `--diff` 自动算分。

---

## 三、30 秒安装与上手

### 1. 一键安装
```bash
npx skills add junzixie/ui-craft
```
或直接将本仓库 `ui-craft/` 目录复制到你的 Agent Skill 目录：
- **Antigravity**：`~/.gemini/config/skills/ui-craft/`
- **Claude Code / Cursor / Codex / Windsurf**：`~/.agents/skills/ui-craft/`

### 2. 直接粘贴给 AI 的高频口令
- **存量老项目去 AI 味（推荐 L2）**：
  > 用 `ui-craft` 按 L2 级别翻新这个页面：先跑基线截图，从 Design Token 和共享组件源头去掉 AI 味，别动业务逻辑，改完过 12 项体检并派独立盲审。
- **0→1 艺术落地页**：
  > 用 `ui-craft` 的艺术落地页模式，为【你的产品名】设计发布页，选定 1 套视觉世界观锚点、先写动手前 6 行给我确认，再实现并过 12 项体检。
- **3 方向防换皮对比**：
  > 用 `ui-craft` 为【你的产品名】出 3 套骨架和调性完全不同的首屏方向，生成离线 `compare.html` 同屏对比页让我选。

### 3. 单独运行 12 项真实浏览器体检（零依赖，支持 Node.js 18+）
```bash
# 对本地服务或静态 HTML 跑全量体检
node scripts/ui-lint.mjs http://localhost:5173 --out .ui-craft/lint

# 改造后对比基线，直接打印清零成绩单
node scripts/ui-lint.mjs ./index.html --out .ui-craft/after --diff .ui-craft/baseline/report.json
```

---

## 四、仓库结构

```text
ui-craft/
├── SKILL.md                              # Agent Skill 总控入口与渐进式任务路由（v2.0.0）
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
│   ├── ui-lint.mjs                       # 零依赖无头浏览器 12 项体检 + --diff 对比工具
│   ├── build-compare.mjs                 # 3 方向离线同屏灰度对比页生成器
│   └── add-work.mjs                      # 新作品实机截图 + 自动体检收录脚本
├── index.html                            # 实机作品画廊 + 可视化口令生成器
├── benchmark.html                        # 无 Skill vs ui-craft 前后实证对比榜
├── motioncraft/                          # MotionCraft 44 款交互动效台静态构建版
├── works/                                # 8 套实机入库作品（均通过 0 告警体检）
├── benchmarks/                           # 3 组可点击打开的前后对比原始 HTML
├── docs/                                 # 本 README 所引用的 16:10 真机实拍图
├── LICENSE                               # MIT License
└── NOTICE                                # 开源归属与灵感致谢声明
```

---

## 五、开源协议与致谢

本项目采用 [MIT License](LICENSE) 开源（`Copyright (c) 2026 junzixie`），第三方思路致谢见 [NOTICE](NOTICE)。
如果你也在做短视频 / 科技评测 / 动态图形自动成片，欢迎看看姐妹开源项目：[junzixie/agares-motion-skill](https://github.com/junzixie/agares-motion-skill)。
