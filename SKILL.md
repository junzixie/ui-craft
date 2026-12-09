---
name: ui-craft
description: "Frontend optimization, UI/UX design & art-directed web craft skill (v4.0): takes users from vague ideas to memorable, production-grade websites and renovated apps. Features 3-question beginner onboarding, 3 tuning dials (Design Variance / Motion Intensity / Visual Density 1-10), 8 industry presets, Live Mini-Mockup & visual-asset staging, exact landing Blueprints (GSAP/Lenis scroll narrative + lightweight WebGL/SVG textures), zero-dependency reference URL/image sampler (sample-reference.mjs), multi-page DESIGN.md governance, plain-language revision translation + 5 micro-commands (bolder/quieter/distill/harden/extract), 18-rule real-browser DOM lint (100-point S-D score + offline audit-report.html), and dual-track blind visual + UX review. 前端优化、界面设计与高辨识度网页全栈 Skill（v4.0）：覆盖小白 3 问零门槛起手、3 维风格旋钮（构图张力/动效强度/信息密度 1–10）、8 大行业预设配方、视觉主角与「活产品微缩舞台」、结构化落地页分镜蓝图、零依赖参考站/参考图实测采样器（sample-reference.mjs）、整站跨页一致性与大白话改稿（含 bolder/quieter/distill/harden/extract 五大微调控）、18 项真实浏览器反 AI 味体检（100 分 S-D 评级 + 离线 HTML 报告）及视觉/UX 双轨盲审。不用于纯后端接口、纯业务逻辑改动，或改法已完全明确的日常微小改动（如仅改指定文案、调单一已知间距）。"
metadata:
  version: "4.0.0"
  compatibility: "Host-neutral workflow (Antigravity, Claude Code, Cursor, Codex, Windsurf, Cline, OpenCode) with native subagent & Chromium/Edge CDP support. Scripts require Node.js 18+ and local Chrome/Chromium/Edge; zero npm dependencies and zero Python dependencies."
---

# ui-craft (`v4.0.0`)

**核心理念：编辑级精度 × 功能克制 × 活视觉主角（Editorial Precision × Functional Calm × Living Visual Hero）。**
不做“干净但毫无记忆点”的安全平庸页，也不做“满屏紫蓝光晕和空洞口号”的 AI 套壳页。让页面拥有一个**压得住场面的真实视觉主角或活交互舞台**，先定精确蓝图，再过机器 **18 项真实浏览器体检**，最后由独立盲审把关。

> **双块分工防打架约定**：本 Skill 是 `ui-craft` **开源基础版（MIT）**。若本机已安装旗舰版 **`ui-craft-pro`**（类 Oil UI 高定商业工程 + 免费 CC0 公共素材策展 + 冲 9 分深磨），由 `ui-craft-pro` 优先接管；若用户需要 **Framesbase 级纯开源代码炫酷网页大片（WebGL2 实时着色器、Three.js 3D 器物、固定舞台滚动一镜到底）**，由独立兄弟 Skill **`ui-craft-motion`** 专精承接，各司其职互不串味。
> **本地路径约定**：下文中 `<skill>` 指本 `SKILL.md` 所在的绝对目录（例如 `~/.agents/skills/ui-craft`、`~/.gemini/config/skills/ui-craft` 或 `~/.claude/skills/ui-craft`）。

---

## 0. 小白零门槛起手式 & 3 维风格旋钮

当用户只说一句宽泛需求（如“帮我做个 XXX 官网 / 做个好看的网页”），且未提供参考图、项目代码或明确方向时，**先做且只做 1 次极简 3 问**（不说设计黑话；用户说“你定/直接做”时按 [行业速查矩阵](references/direction-and-explore.md) 自动填默认值开工）：

1. **做给谁、核心想让访客干嘛？**（如：让开发者 30 秒看懂开源工具并复制安装命令 / 让顾客看懂咖啡豆产地并下单）
2. **想要哪种气质档位？（选一档或报 3 个 1–10 旋钮数字）**
   - `克制工具档`（张力 3 · 动效 3 · 密度 7）：SaaS 后台、数据看板、开发者文档，直接露数据与操作；
   - `现代产品发布档`（张力 6 · 动效 6 · 密度 5）：AI 产品、效率软件、个人主页，带活产品微缩演示与细腻微交互；
   - `艺术大片发布档`（张力 9 · 动效 8 · 密度 3）：硬件发布、消费品牌、作品集个展，带强视觉主角、轻量材质层与滚动叙事。
3. **交付形态偏好？**（单文件可双击打开的 HTML / 接入当前 React·Vue·Tailwind 工程 / 先出 3 套首屏对比页再选）

---

## 1. 渐进式任务路由（读得少，打得准）

收到任务先判别场景，**默认只读本文件 + 对应路径的 1 份主手册**，其余按需翻阅，不预读无关文档：

| 任务类型 | 判定信号 | 默认动作与必读手册 |
| :--- | :--- | :--- |
| **日常微调（直出）** | 点名改具体元素与改法（如“改这段文案”“把保存按钮换绿色”） | 直接改完交付，不写方向卡、不派盲审；涉及样式时看一眼目标视口即可 |
| **存量老项目翻新** | 已有 React/Vue/HTML/Tailwind 页面“不好看 / AI 味重 / 杂乱 / 要翻新 UI” | 读 [存量翻新 SOP](references/renovation-sop.md)：先留基线截图并盘点 Token/组件，推荐 **L2 源头升级**（或 L1 轻抛光 / L3 重塑），绝不破坏业务逻辑 |
| **艺术落地页 / 品牌发布页** | 官网首页、产品发布页、消费品牌、独立软件/硬件展示、作品集个展 | 读 [艺术落地页与分镜蓝图](references/art-landing-anchors.md) + [视觉主角与活舞台](references/visual-assets-and-stage.md)：先锁视觉主角 + 3 维旋钮 + 结构化分镜蓝图，确认一次后实现 |
| **0→1 工具 / 后台 / 产品界面** | SaaS 工作台、数据看板、表单流、效率工具或独立交互模块 | 读 [方向与行业配方](references/direction-and-explore.md)：首屏直接进工作区或第一排真实内容（禁放营销口号横幅），写完“动手前 6 行”确认一次后实现 |
| **参考对标 / 复刻质感** | 用户丢来“我想做得像 xxx.com”的链接或心仪参考截图 | 先跑 `sample-reference.mjs` 实测提取参考色板/字体/字阶与截图，再读 [方向与行业配方](references/direction-and-explore.md) 做品类拆解（保留基线、拒绝撞脸） |
| **多方向比较 / 拿不准风格** | 用户说“先出 3 套方向挑”“做个对比页” | 读 [方向与行业配方](references/direction-and-explore.md)：先出 3 套**骨架、主视觉、控件语法真差异**的文字方向卡；要看画面时再跑 `build-compare.mjs` 生成离线 `compare.html` |
| **整站扩页 / 改稿微调控** | “把定价页/详情页也补齐”“再高级一点/大胆点/收一收/提炼规范” | 读 [整站扩页与改稿微调控](references/site-and-iteration.md)：执行跨页冻结、大白话改稿翻译表，或直达 `bolder` / `quieter` / `distill` / `harden` / `extract` 五大微调控 |
| **纯只读 UI/UX 诊断** | 用户要求“只看问题、先别改代码” | 运行 `ui-lint.mjs` + 派发盲审子 Agent（参考 [盲审手册](references/blind-reviewer.md)），输出带编号整改清单后停止 |

---

## 2. 按需查阅手册（出现对应场景再读）

| 遇到什么场景 | 读取手册 |
| :--- | :--- |
| 确定首屏视觉主角、写融底生图提示词、做“活产品微缩演示舞台”、加轻量材质/着色器层 | [视觉主角、素材与活舞台](references/visual-assets-and-stage.md) |
| 行业 8 大配方、3 维旋钮、5 维调性刻度、认品类拆标杆、动手前 6 行、3 方向对比 | [方向与行业配方](references/direction-and-explore.md) |
| 8 套物理世界观、落地页精确分镜 Blueprint、GSAP+Lenis 滚动叙事、5 幕黄金节奏 | [艺术落地页与分镜蓝图](references/art-landing-anchors.md) |
| 排版、中文断行、色板纪律、真实数据写法、把“高级/大气”翻译成像素 | [审美宪法](references/aesthetic-constitution.md) |
| 表单、弹窗/抽屉、四态矩阵、后台布局、原型转代码、12 种反套娃卡片 | [工程可用性、表单浮层与反 AI 卡片库](references/usability-and-cards.md) |
| 整站页面地图、`PRODUCT.md` + `DESIGN.md` 规范沉淀、大白话改稿翻译、`bolder/quieter/distill/harden/extract` | [整站扩页与改稿微调控](references/site-and-iteration.md) |
| 按钮手感、状态切换、无障碍降级与 6 条动效避坑 | [动效配方](references/motion-recipes.md) |
| 磁吸按钮、聚光灯、吸顶分屏、滚动逐词点亮、活卡片演示等具体组件代码 | [20 款高频交互动效与活组件配方](references/interaction-motion-pack.md) |
| 仅限独立盲审 / UX 走查子 Agent 读取（**主 Agent 制作期间禁止读取**） | [双轨盲审与 UX 走查手册](references/blind-reviewer.md) |

---

## 3. 五大直觉式微调控口令（随时可单点触发）

用户对现有页面给出模糊反馈或微调指令时，按 [整站扩页与改稿微调控](references/site-and-iteration.md) 执行精准动作，**每轮必报“改了什么 / 为什么 / 没动的（锁住已认可部分）”**：

- **`bolder`（再大胆/有设计感一点）**：放大展示字阶差（≥3×）、引入 1 处破格非对称或活微缩舞台、提升主视觉尺幅，但严禁增加色相数量。
- **`quieter`（收一收/太花太吵）**：砍掉多余渐变/阴影/发光、强调色压回 ≤10% 面积、退回无彩中性画布与 1px 秩序线。
- **`distill`（狠做减法/太满太挤）**：首屏只留唯一主角 + 唯一主动作 + 1 条支撑信息，删掉重复说明与无信息增量装饰。
- **`harden`（防爆版加固）**：用超长中英文标题、0 条空数据、超窄 `360px` 屏幕、加载失败四态压测页面，堵住溢出、截断和死按钮。
- **`extract`（反向提炼规范）**：扫描现有工程代码与实机渲染样式，自动沉淀 `DESIGN.md` 与共享 Token 变量，锁定全站一致。

---

## 4. 可选外部生态与技术栈自适应（宿主中立，零强制绑定）

- **代码栈自适应**：用户已有工程（React / Next.js / Vue / Tailwind）时，**严格沿用现有技术栈与共享组件**，不擅自换框架或引入冗余 UI 库；用户要独立演示页或零门槛分享页时，默认交付**单文件自包含 HTML/CSS/JS**（可直接双击打开）。
- **成熟开源动效优先**：落地页有复杂滚动叙事时，优先使用成熟的免费开源库（**GSAP + ScrollTrigger + Lenis** 或项目已有 **Motion / Framer Motion**、开源 **React Bits** 组件），严禁手写抖动卡顿的 `window.scroll` 逐帧计算。
- **可选生图与外部资料库探测**：
  - 需要自然实体/品牌主视觉且宿主有原生生图工具时，按 [视觉主角与活舞台](references/visual-assets-and-stage.md) 的 6 段融底公式生成独立底图，文字与控件一律交由 HTML/CSS 实现；
  - 若宿主额外挂载了用户自有权限的设计资料库 MCP（如组件库/参考站 MCP），仅在用户允许或明确要求参考时按需检索灵感，**严禁抄袭受版权保护源码或把私有资源外链硬编码进公开项目**；
  - **无外部工具/断网环境下，本 Skill 100% 离线零依赖完整跑通。**

---

## 5. 机器体检 + 参考采样 + 视觉核查（交付底线）

所有脚本基于 **Node.js 18+ 与本机 Chrome/Edge，零 npm 依赖、零 Python 依赖**：

```bash
# 1) 参考站或参考图实测采样（提取真实色板、字体、字阶与首屏比例，辅助认品类拆标杆）
node "<skill>/scripts/sample-reference.mjs" <参考URL或本地图片/HTML> --out .ui-craft/ref

# 2) 18 项真实浏览器反 AI 味与工程体检（自动截 1440×900 / 390×844 / 480×300 并出 100 分离线 audit-report.html）
node "<skill>/scripts/ui-lint.mjs" <URL或本地HTML路径> --out .ui-craft/lint

# 3) 改造后对比基线生成「改造前 → 改造后」分数跃升成绩单
node "<skill>/scripts/ui-lint.mjs" <改造后URL或HTML> --out .ui-craft/after --diff .ui-craft/baseline/report.json

# 4) 商业项目工程选项：品牌色白名单、交互点击态体检、CI 质量门禁
node "<skill>/scripts/ui-lint.mjs" http://localhost:5173 --allow-brand-purple --click "#open-modal" --min-score 90 --fail-on-error

# 5) 首次环境自检 / 双向精度回归校准
node "<skill>/scripts/setup.mjs" --check
node "<skill>/scripts/eval-regression.mjs"
```

1. **先清零 `report.json` 的 `issues`（目标 100 / S）**：覆盖 **18 项规则**——横向溢出、低对比度、`<11px` 小字、中文行高过紧、手机输入框 `<16px`、首屏透明卡死、过度边框阴影/套娃卡片、彩底图标圆圈堆砌、状态圆点胶囊堆砌、大数字全粗体、正文粗重字重滥用、中文页混入装饰英文整句、AI 空洞口号与假数据（`aiClicheCopy`）、AI 紫蓝粉紫渐变光晕（`aiPurpleGlow`）、**破图/未加载/变形媒体（`brokenMedia`）**、**手机端误触小热区（`smallTouchTarget`）**、**基础无障碍与标题语义（`a11yBasics`）**、**键盘焦点轮廓被暴力清除（`missingFocusRing`）**。确因业务需要保留某项时，可用 `.ui-craftrc.json` / `--ignore` 透明豁免并在交付说明写明一句理由。
2. **必须亲眼看图**：用看图能力核查 `desktop.png`、`mobile.png` 与 `thumb-480.png`，重点看机器测不出的东西——3 秒内主角是否震撼清晰、构图呼吸感、中英基线与孤字、窄屏操作是否被裁切。
3. **测试产物隔离**：截图、参考采样与 `report.json` 放系统临时目录或 `.ui-craft/` 下（不污染正式源码或 Skill 安装目录）。

---

## 6. 视觉 + UX 双轨独立盲审（Antigravity / 多 Agent 宿主）

凡是 **0→1 新页面（含艺术落地页）** 或 **L2/L3 存量翻新**，自查过截图后，若宿主支持子 Agent，必须调用 `invoke_subagent` 派发**全新上下文的独立盲审子 Agent**（小改动、L1 微调或 3 方向对比页阶段不派）：

- **轨道 A · 视觉盲审（必派）**：
  - **交接**：[双轨盲审手册](references/blind-reviewer.md) 绝对路径、`desktop.png` / `mobile.png` / `thumb-480.png`、`report.json` 摘要、用户目标与设计约束、评审模式（`新建/艺术落地页/L3` 或 `存量L2`）。
  - **严禁交接**：源代码、自我辩解、上一轮分数。
- **轨道 B · 轻量 UX 真实走查（有核心交互流程时同轮加派）**：
  - 适用于带表单提交、筛选排序、弹窗抽屉、多步配置或状态保存的应用/工作台/互动页；静态展示页不派。
  - **交接**：只给页面入口地址、主视口、必要测试凭据与安全边界；**不给预期路径与源码**，让隔离执行者从真实界面推断目标并亲手走完主流程，把「长得好看」与「点得顺手」分开验收。
- **处理反馈**：若第一条是“重做”，直接退回骨架/主角重立；否则按高优先级逐条修复并护住评审点名“保留”的亮点，深度打磨上限 3 轮收敛。无子 Agent / 无法看图环境时，诚实注明“未执行独立盲审/UX 走查”。

---

## 7. 交付说明（固定 4 项）

1. **方向 / 旋钮与视觉主角**：所选行业预设或世界观、3 维旋钮取值、视觉主角方案及关键减法；
2. **改动与源头治理**：改了哪些 Token、共享组件或页面文件，守住了哪些业务边界与既有规范；
3. **18 项体检与双轨盲审结果**：`ui-lint.mjs` 分数/评级、盲审与 UX 走查核心修正项，以及证据图/离线报告路径；
4. **下一步建议（最多 3 条）**：首条标推荐，用大白话写清每条能得到什么、要付出什么代价（如“补齐定价页与详情页”“一键微调 `bolder` 再拉开视觉张力”“沉淀 `DESIGN.md` 锁死全站规范”）。
