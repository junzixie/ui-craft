# 20 款高频交互动效与活组件配方（MotionCraft + Living Stage）

适用场景：为落地页、作品集或产品工作台挑选高辨识度交互手感与活微缩舞台。每页**严控只挑 2–3 款核心动效做精**，切忌一页堆砌十几种效果导致眩晕与廉价感。

---

## 一、四档物理弹簧与原生缓动 Token

- **Swift / 咔嗒（按钮、开关、图标切换）**：CSS `140–180ms cubic-bezier(0.22, 1, 0.36, 1)` ｜ Framer Motion `{ type: 'spring', stiffness: 420, damping: 28 }`
- **Apple Calm / 苹果克制（Tab 滑块、弹窗、抽屉，无回弹）**：CSS `220–280ms cubic-bezier(0.22, 1, 0.36, 1)` ｜ Framer Motion `{ type: 'spring', stiffness: 320, damping: 32 }`
- **Tactile / 灵动回弹（磁吸按钮、灵动岛、徽章）**：Framer Motion `{ type: 'spring', stiffness: 260, damping: 18 }`
- **Editorial / 沉稳叙事（切幕转场、吸顶分屏、大标题出场）**：CSS `380–520ms cubic-bezier(0.22, 1, 0.36, 1)` ｜ Framer Motion `{ type: 'spring', stiffness: 220, damping: 28 }`

---

## 二、20 款高频动效速查表（按使用场景分组）

### A. 首屏吸睛与氛围（每页最多选 1–2 款）
| 动效名称 | 适用位置 | 核心参数与实现要点 | 克制提醒 |
| :--- | :--- | :--- | :--- |
| **1. 磁吸按钮（Magnetic Button）** | 首屏唯一主 CTA | 鼠标偏移系数 `25%–35%`（最大偏移 `<=16px`），离开按 `stiffness: 220, damping: 16` 回弹；触屏端自动禁用 | 全屏最多 1–2 个核心按钮，禁全场按钮磁吸 |
| **2. 标题逐词浮现（Staggered Text Reveal）** | 落地页主标题 | 按词组/短语间隔 `55–65ms`、`translateY(14px -> 0)` + `opacity(0 -> 1)`，仅首次播放（首屏务必立即可见不卡死 `opacity: 0`） | 仅用于首屏主标题（≤16 字），正文严禁逐词动画 |
| **3. 关键词翻转轮换（Flip Words）** | 首屏动态卖点词 | 主标题固定，仅核心 1 词每 `2.2–2.8s` 向上弹性翻转切换，定宽防整行跳动 | 词库控制在 3–4 个等长短词 |
| **4. 光标聚光灯卡（Spotlight Glow Card）** | 暗色界面功能卡 | `mousemove` 更新 `--mx/--my`，`radial-gradient(220px circle at var(--mx) var(--my), ...)` 柔和照亮边缘 | 仅限暗色画布，光晕透明度 `<= 22%` |
| **5. 高折射磨砂玻璃（Liquid Glass）** | 极地/光学风浮层 | `backdrop-filter: blur(16px) saturate(160%)` + 顶部 `1px` 半透明白亮边 + 克制阴影 | 确保玻璃上文字对比度 `>= 4.5:1` |
| **6. 环形旋转印章（Circular Badge）** | 展览/品牌角标 | SVG `<textPath>` 匀速旋转 `16–20s/圈`，`hover` 停顿 | 单页最多 1 枚，直径 `<= 96px` |

### B. 滚动叙事与页面转场（落地页王牌）
| 动效名称 | 适用位置 | 核心参数与实现要点 | 克制提醒 |
| :--- | :--- | :--- | :--- |
| **7. 吸顶分屏叙事（Sticky Pin）** | 落地页 3–4 步核心拆解 | 桌面左列 `position: sticky; top: 96px` 固定并同步高亮当前步骤，右列活舞台随滚动切换 | 窄屏 `<960px` 必须退化为普通垂直流 |
| **8. 滚动逐词点亮（Scroll Text Scrub）** | 品牌理念长宣言段 | 根据滚动进度 `0..1` 将词段 `opacity` 从 `0.22` 平滑推进至 `1` | 段落控制在 40–80 字以内 |
| **9. 滚动微视差（Scroll Parallax）** | 落地页主视觉与配图 | 随滚动线性位移，严守总行程 `<= ±36px`、倾角 `<= 5°` | `prefers-reduced-motion` 下位移归零 |
| **10. 前后拖拽对比（Before/After Split）** | 存量翻新/画质对比 | `clip-path: inset(0 calc(100% - var(--pos)) 0 0)` 无损裁切，支持鼠标拖拽与键盘左右方向键 | 初始默认停在 `50%`，附带清晰左右标签 |
| **11. 切幕页面转场（Curtain Transition）** | 作品集/展示站路由切换 | 深墨幕布 `500ms` 掠过覆盖旧屏并揭开新屏，消除白屏闪跳 | 高频业务后台严禁使用全屏切幕 |

### C. 微交互与布局手感（产品 UI 通用）
| 动效名称 | 适用位置 | 核心参数与实现要点 | 克制提醒 |
| :--- | :--- | :--- | :--- |
| **12. 共享元素滑块（Shared Element Tabs）** | 分段控件 / 导航 Tab | 激活胶囊用 `transform: translateX(...)` 或 Framer Motion `layoutId` 连续滑行（`200ms`） | 滑块高度锁定，不改变文字字重防抖宽 |
| **13. 物理按压反馈（Tactile Press）** | 所有主次按钮 | `:active { transform: scale(0.97); }`（`110ms`），松手回弹 | 仅作用于可点击控件 |
| **14. 图标形变确认（Icon Morph）** | 一键复制 / 收藏 / 展开 | 点击后复制图标与对勾做 `200ms` 交叉淡入淡出，1.5s 后复位 | 配合 `aria-live` 轻提示 |
| **15. 数字老虎机滚动（Number Roll）** | 定价切换、关键 KPI | 等宽字体 + `font-variant-numeric: tabular-nums`，平滑计数到位（`450–600ms`） | 仅在数值变化或首次入屏时触发 |
| **16. FLIP 布局重排（Layout Flip）** | 筛选画廊 / 排序列表 | 筛选卡片增删时周围元素自动平滑让位（`stiffness: 300, damping: 28`） | 单屏条目 >40 时直接切状态 |
| **17. 弹性开关（Spring Switch）** | 设置项、主题切换 | 切换瞬间滑块微幅拉伸（`scaleX(1.12)`）后落位恢复正圆（`160ms`） | 轨道色与滑块高对比度 |

### D. AI 产品与现代应用区块
| 动效名称 | 适用位置 | 核心参数与实现要点 | 克制提醒 |
| :--- | :--- | :--- | :--- |
| **18. 灵动岛多态胶囊（Dynamic Island）** | 顶部状态条 / 后台任务进度 | 在“精简提示 → 运行计时 → 详情展开”三态间平滑变宽变高（`stiffness: 360, damping: 24`） | 展开后不得遮挡主导航或主按钮 |
| **19. Agent 实时执行流（Agent Activity Stream）** | AI 工具运行过程展示 | 逐行显示步骤、等宽耗时与完成态，先折叠思考耗时，再流式输出结论 | 用克制文字和细线表示状态，禁霓虹转圈 |
| **20. ⌘K 快捷命令面板（Command Palette）** | 开发者工具 / 知识库检索 | `Cmd/Ctrl + K` 唤起，输入实时过滤，上下方向键选中条跟随滑动，`Esc` 归还焦点 | 始终在顶栏提供显式按钮入口 |

---

## 三、活产品微缩舞台（Live Mini-Mockup）零依赖核心代码速抄

### 1. 轻量磁吸按钮（自动尊重 reduced-motion 与触屏降级）
```js
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = Math.max(-14, Math.min(14, (e.clientX - r.left - r.width / 2) * 0.3));
      const y = Math.max(-14, Math.min(14, (e.clientY - r.top - r.height / 2) * 0.3));
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = 'translate3d(0, 0, 0)';
      setTimeout(() => { el.style.transition = ''; }, 280);
    });
  });
}
```

### 2. 活功能卡微剧本控制器（打字机 + 自动模拟点击 + 离屏自动暂停）
```js
// 仅在卡片进入视口且用户未开启减少动态效果时温和循环，离开视口自动暂停省电
function mountLiveScript(container, { text, onType, onTrigger, onReset, cycleMs = 5600 }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) { onType(text); onTrigger(true); return; }
  let active = false, timer = null;
  const runCycle = () => {
    if (!active) return;
    onReset();
    let i = 0;
    const step = () => {
      if (!active) return;
      i += 2;
      onType(text.slice(0, i));
      if (i < text.length) { timer = setTimeout(step, 42); }
      else {
        timer = setTimeout(() => {
          if (!active) return;
          onTrigger(true);
          timer = setTimeout(runCycle, Math.max(1800, cycleMs - text.length * 24));
        }, 420);
      }
    };
    step();
  };
  const io = new IntersectionObserver((entries) => {
    active = entries[0]?.isIntersecting && !document.hidden;
    clearTimeout(timer);
    if (active) runCycle();
  }, { threshold: 0.25 });
  io.observe(container);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { active = false; clearTimeout(timer); }
  });
}
```

### 3. 轻量化 Canvas / WebGL2 背景层性能红线
- 画布分辨率严格锁死 `const dpr = Math.min(window.devicePixelRatio || 1, 2)`；
- 绑定 `IntersectionObserver` + `document.visibilitychange`，首屏划出视口或切换浏览器标签页时立刻停止 `requestAnimationFrame`；
- `prefers-reduced-motion: reduce` 下只渲染 1 帧静态高质感画面，不持续消耗 GPU。

---

## 五、触觉物理微交互引擎（零外部依赖原生 5 大范式 · 填补静态 PRO 与全屏 3D 中段）

适用于想让页面“不靠大动效也能一上手就觉得做工贵极了”的 PRO 高定工作台、硬件页与强视觉展台。**全部零外部库依赖**，原生 JS/React/Vue 均可直接落地：

### 1. 二阶阻尼弹簧积分器（240Hz 子步进 · 表针/滑杆/机械键帽通用）
告别僵硬的 `linear` / `ease-in-out`，用真实质量-弹簧-阻尼方程驱动指针扫动、键帽回弹与卡片跟随：
```js
// zeta ∈ [0.18, 1.0] (1 - bounce), omega = 4 / (zeta * settleSec)
function stepSpring(state, goal, dt, { settleSec = 1.1, bounce = 0.28 } = {}) {
  const zeta = Math.min(1, Math.max(0.18, 1 - bounce));
  const omega = 4 / (zeta * Math.max(0.2, settleSec));
  let rem = Math.min(0.05, dt);
  while (rem > 0) {
    const h = Math.min(rem, 1 / 240);
    const acc = -omega * omega * (state.x - goal) - 2 * zeta * omega * state.v;
    state.v += acc * h;
    state.x += state.v * h;
    rem -= h;
  }
  return Math.abs(state.x - goal) > 0.0002 || Math.abs(state.v) > 0.0005;
}
```
- **配合机械刻度盘（Instrument Dial）**：用 `tabular-nums` 同步更新数字与细线刻度高亮；进入视口时由 `IntersectionObserver` 首次触发扫动，点击可重播，`prefers-reduced-motion` 直接落定终值。

### 2. 父背景真实亮度像素探针（`readBackdrop` · 组件自适应深浅墨色）
当独立微组件（表盘、徽章、票根、控制台切片）嵌入不同主题页面时，不靠猜 `.dark` 类名，直接沿父链回溯真实渲染的 `backgroundColor` 并按 WCAG 相对亮度（`< 0.35` 判暗底）自动切墨色：
```js
function detectDarkBackdrop(el) {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  let node = el.parentElement;
  while (node && probe) {
    const bg = getComputedStyle(node).backgroundColor;
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = bg;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    if (a >= 128) {
      const lin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) < 0.35;
    }
    node = node.parentElement;
  }
  return matchMedia('(prefers-color-scheme: dark)').matches;
}
```

### 3. SVG 穿孔纸纤维撕裂力学（票根 / 凭条 / 券码核销）
- 把票体与副券按半圆齿孔生成两条严丝合缝的 SVG `clip-path`，在每个穿孔桥段放一对动态贝塞尔纸纤维 `<path>`；
- 拖拽副券绕远离指针一端的铰链旋转，计算每根纸桥的拉伸距离 `2 * d * sin(theta / 2)`；超过阈值 `stretch` 逐根拉断（给主体施加反向微震动冲量 `bv -= impulse`，已断纤维按 `0.17s` 二次方回缩消失）；
- 全断后副券自由跟随指针，松手带切向速度和重力加速度 `g = 2400px/s²` 旋转淡出，主体优雅居中回正；
- **无障碍硬底线**：必须同时支持键盘 `Enter / Space` 一键核销与 `prefers-reduced-motion` 直接切换已核销态。

### 4. 惯性转盘与 X/Y 异步双轨抛物线飞入
- **惯性转盘**：指针拖拽更新角速度 `vel = vel * 0.4 + (da / dt) * 0.6`，松手按 `vel *= Math.exp(-2.6 * dt)` 衰减；最后一次交互静止 `2600ms` 后再花 `900ms` 斜坡平滑恢复自转，绝不生硬跳回；
- **抛物线飞入购物车/收藏夹**：拆成外层 X 轴位移与内层 Y 轴位移两套异步曲线（前 `30%` 原地微缩上扬 `-4%`，后 `70%` 沿弧线冲向目标图标），落地瞬间目标徽章触发 `1 -> 1.28 -> 1` 弹跳确认。

### 5. AI / Agent 原生控制台微交互范式（补齐 2026 Agent UI 赛道）
- **实时步骤流（Agent Activity）**：步骤项展示 `运行中 / 已完成 / 待审批` 精确状态，点击可展开折叠工具入参/返回摘要，拒绝假进度条；
- **高危动作行内审批（Inline Approval）**：涉及写入数据库、发外部请求或扣费的步骤，直接行内弹出带清晰影响范围与 `批准执行 / 驳回` 按钮的审批卡，操作后立刻联动重写下方统计表盘与预算余额；
- **可搓动消耗趋势（Scrubbable Sparkline）**：指针滑过折线图任意时段即显示精确 Token / 成本 / 延迟读数与垂直参考发丝线，零重型图表库即可实现原生桌面级质感。
