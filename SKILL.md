---
name: ui-craft
description: "Frontend optimization, UI/UX design & art-directed landing page skill (v3.0): handles existing codebase UI renovation (L1/L2/L3 de-AI-slop, Design Token source refactor without breaking business logic), 0-to-1 product UI & art-directed landing pages (8 physical worldview anchors + live Design Token generator exporting CSS/Tailwind v4/DESIGN.md, scroll-linked storytelling, 20 interaction motion recipes, usability & anti-slop card patterns, optional 3-direction side-by-side HTML comparison), backed by zero-dependency real-browser 14-rule DOM lint with 100-point S-D scoring, self-contained HTML audit report, cross-IDE setup script, and isolated blind review. 前端优化、界面设计与艺术落地页旗舰 Skill（v3.0）：覆盖存量老项目去 AI 味翻新（L1/L2/L3 分级、从 Design Token 与共享组件源头改造且不破业务逻辑）、0→1 产品后台与艺术落地页设计（8 套具象物理世界观 + 实时 Token 代码导出、滚动叙事节拍、20 款高频物理交互动效、表单浮层状态矩阵与反套娃卡片骨架、按需 3 方向离线同屏对比页），内置零依赖真实浏览器 14 项反 AI 味体检（100 分 S-D 评级 + 离线可视化 HTML 报告）、全平台一键安装自检脚本与独立子 Agent 盲审。不用于纯后端接口、纯业务逻辑改动，或改法已完全明确的日常微小改动（如仅改指定文案、调单一已知间距）。"
metadata:
  version: "3.1.0"
  compatibility: "Host-neutral workflow (Antigravity, Claude Code, Cursor, Codex, Windsurf, Cline, OpenCode) with native subagent & Chromium/Edge CDP support. Scripts require Node.js 18+ and local Chrome/Chromium/Edge; zero npm dependencies."
---

# ui-craft (`v3.1.0`)

**核心理念：编辑级精度 × 功能克制 × 艺术级辨识度（Editorial Precision × Functional Calm × Art-Directed Identity）。**
先做减法，再定秩序；不凭“高级/精致/科技感”等空洞形容词做设计，所有判断落到可观测的骨架、世界观材质、字阶、色温与交互闭环上；先过机器 14 项反 AI 味体检（100 分制 + 离线 HTML 报告），再交独立盲审把关。

> **本地路径约定**：下文中 `<skill>` 指本 `SKILL.md` 所在的绝对目录（例如 `~/.agents/skills/ui-craft`、`~/.gemini/config/skills/ui-craft` 或 `~/.claude/skills/ui-craft`）。

## 1. 渐进式任务路由（读得少，打得准）

收到任务后先判别范围，**默认只读本文件 + 对应路径的 1 份主手册**，其余参考按需翻阅，不预读无关文档：

| 任务类型 | 判定信号 | 默认动作与必读手册 |
| --- | --- | --- |
| **日常微调（直出）** | 点名改具体元素与改法（如“改这段文案”“把保存按钮换绿色”） | 直接改完交付，不建方向卡、不派盲审；涉及样式时看一眼目标视口即可 |
| **存量老项目翻新** | 已有 React/Vue/HTML/Tailwind 页面“不好看 / AI 味重 / 杂乱 / 需要优化 UI” | 读 [存量翻新 SOP](references/renovation-sop.md)：先留基线截图并盘点 Token/组件，推荐 **L2 源头升级**（或 L1 轻抛光 / L3 重塑），绝不破坏业务逻辑 |
| **艺术落地页 / 品牌发布页** | 做官网首页、产品发布页、独立软件/硬件落地页、作品集展页，追求一眼记住的艺术质感与滚动叙事 | 读 [艺术落地页与视觉世界观锚点](references/art-landing-anchors.md)：先锁定 1 套具象视觉世界观（或按产品派生）+ 滚动叙事节拍 + 首屏前景/主角构图，确认“动手前 6 行”后实现 |
| **0→1 工具 / 后台 / 产品界面** | 从零做 SaaS 工作台、看板、表单流、效率工具或独立交互模块 | 读 [方向与探索](references/direction-and-explore.md)：首屏直接进工作区或第一排真实内容（禁放营销口号横幅），写完“动手前 6 行”确认一次后直接实现 |
| **多方向比较 / 拿不准风格** | 用户说“给几个方向挑”“先出 3 套对比”“做个对比页” | 读 [方向与探索](references/direction-and-explore.md)：先出 3 套**骨架、主视觉与控件语法真差异**的文字方向卡（严禁换皮）；用户要看画面时再生成 3 个首屏 HTML 并运行 `build-compare.mjs` 生成 `compare.html` |
| **纯只读 UI/UX 诊断** | 用户要求“只看问题、先别改代码” | 运行 `ui-lint.mjs` + 派发盲审子 Agent（参考 [盲审手册](references/blind-reviewer.md)），输出带编号整改清单后停止 |

## 2. 按需查阅手册（出现对应场景再读）

| 遇到什么场景 | 读取手册 |
| --- | --- |
| 排版、中文断行、色板纪律、真实数据写法、把“高级/大气”翻译成像素 | [审美宪法](references/aesthetic-constitution.md) |
| 落地页视觉锚点、光影材质（暗房/冰川/宣纸/光学折射）、滚动叙事（Sticky Pin / 视差 / 逐词点亮） | [艺术落地页与视觉世界观锚点](references/art-landing-anchors.md) |
| 表单、弹窗/抽屉、空/加载/失败/成功四态、后台布局选型、`DESIGN.md` 合并、原型转代码、12 种反套娃卡片 | [工程可用性、表单浮层与反 AI 卡片库](references/usability-and-cards.md) |
| 按钮手感、状态切换、跨纵横比过渡、无障碍降级与 6 条工程避坑 | [动效配方](references/motion-recipes.md) |
| 需要磁吸按钮、聚光灯、灵动岛、切幕转场、滚动逐词点亮、毛玻璃等具体组件级动效参数与代码 | [20 款高频交互动效配方](references/interaction-motion-pack.md) |
| 仅限独立盲审子 Agent 读取（**主 Agent 制作期间禁止读取**） | [盲审手册](references/blind-reviewer.md) |

## 3. 机器体检 + 视觉核查（交付底线）

完成一批改动后，用零依赖脚本一次性截取桌面（`1440×900`）、手机（`390×844`）、3 秒测试缩略图（`480×300`）并执行 **14 项反 AI 味 DOM/CSS 自动体检**（自动输出 100 分制 S/A/B/C/D 评级、`report.json` 与单文件离线可视化报告 `audit-report.html`）：

```bash
node "<skill>/scripts/ui-lint.mjs" <URL或本地HTML路径> --out <临时输出目录>
# 改造后对比基线并生成前后分数跃升成绩单：
node "<skill>/scripts/ui-lint.mjs" <改造后URL或HTML> --out <临时输出目录> --diff <基线目录>/report.json
# 真实复杂项目：支持品牌色白名单、交互态点击后体检、CI 门禁：
node "<skill>/scripts/ui-lint.mjs" http://localhost:5173 --allow-brand-purple --click "#open-modal" --min-score 90 --fail-on-error
# 首次环境自检 / 双向回归校准：
node "<skill>/scripts/setup.mjs" --check
node "<skill>/scripts/eval-regression.mjs"
```

1. **先清零 `report.json` 里的 `issues`（目标 100 / S）**：涵盖横向溢出、低对比度、`<11px` 小字、中文行高过紧、手机输入框 `<16px`、首屏透明卡死、过度加框/阴影、彩底小图标圆圈堆砌、状态圆点胶囊堆砌、大数字全粗体、正文粗重字重滥用、中文页混入无意义英文整句、**AI 空洞口号与虚假背书（`aiClicheCopy`）**、**AI 紫蓝粉紫渐变光晕（`aiPurpleGlow`）**。确因业务需要保留某项时，在交付说明里写明一句理由。
2. **必须亲眼看图**：用看图能力检查生成的 `desktop.png`、`mobile.png` 与 `thumb-480.png`，重点看机器测不出的东西——3 秒内主角是否清楚、构图呼吸感、中英基线与断行孤字、窄屏操作是否被裁切。
3. **测试产物隔离**：截图与 `report.json` 放系统临时目录或 `.ui-craft/` 下（不要遗留在项目正式源码或 Skill 安装目录里）。

## 4. 独立盲审交接协议（Antigravity / 多 Agent 宿主）

凡是 **0→1 新页面（含艺术落地页）** 或 **L2/L3 存量翻新**，自查过截图后，若当前宿主支持子 Agent，必须调用 `invoke_subagent` 派发一位**全新上下文的盲审子 Agent**（小改动、L1 微调或方向探索对比页阶段不派）：

- **必须交接**：
  1. [盲审手册](references/blind-reviewer.md) 的绝对路径（仅让子 Agent 读）
  2. 当前生成的截图：`desktop.png`、`mobile.png`、`thumb-480.png`（及 `report.json` 摘要）
  3. 用户原始目标、主视口与设计约束（如品牌色、不可动区域；存量项目附现有 Token 规范）
  4. 评审模式：`新建/艺术落地页/L3重塑（10分制 + 4项否决）` 或 `存量L2翻新（只对齐规范，不打分）`
- **严禁交接**：源代码、为自己辩护的解释、上一轮打过的分数。
- **处理反馈**：
  - 若第一条是“重做”，退回方向/骨架重立，不在坏骨架上修补；
  - 否则按清单从高到低改完，护住评审点名“保留”的辨识度亮点，改完复截核对（深度打磨上限 3 轮收敛）。
- **无子 Agent / 无法看图环境**：由主 Agent 对照实际状态自查，并在交付说明中诚实注明“未执行独立盲审”或“未验证实际视觉”。

## 5. 交付说明（固定 4 项）

1. **方向 / 世界观与改造级别**：选定的视觉世界观锚点或北极星（或 L1/L2/L3 级别）及关键减法/结构调整；
2. **改动与源头治理**：改了哪些 Token、共享组件或页面文件，未动哪些业务边界；
3. **体检与盲审结果**：`ui-lint.mjs` 跑通情况、盲审得分/核心修改项，以及证据图路径；
4. **下一步建议**：给 1–3 条切实可继续做的选项（首条标推荐，写清收益与成本）。
