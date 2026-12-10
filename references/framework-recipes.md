# 真实生产框架高定改造实战手册（React / Next.js / Vue / Tailwind / 组件库）

> 适用场景：`project-radar.mjs` 检测到目标目录属于 React / Next.js / Vue / Svelte / Tailwind / Ant Design / Element Plus / shadcn/ui 等真实前端工程。核心铁律：**不换框架、不破坏业务逻辑、从 Token 与组件源头洗掉“AI 套壳味”和“组件库默认廉价皮”。**

---

## 一、Tailwind CSS 反 AI 味类名一键替换表

| 常见 AI 味 / 廉价套壳写法 | 替换为高定克制写法 | 视觉收益 |
| :--- | :--- | :--- |
| `bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500` | `bg-[#141518] text-white hover:bg-[#1d4ed8]`（或单一实体色） | 瞬间摆脱廉价 AI 霓虹套壳 |
| `bg-white border border-gray-200 shadow-xl rounded-2xl p-6`（每张卡都套厚边重影） | 画布 `bg-[#faf9f6]` + 卡片 `bg-white rounded-lg p-6`（**无边框无重影，靠明度分层**） | 桌面端高级留白与微色调层次 |
| `font-bold text-4xl`（中文字体厚重挤压） | `font-serif font-light text-[clamp(30px,3vw,42px)] tracking-[-0.02em] leading-[1.15]` | 轻盈编辑级中文展示排印 |
| `text-xs px-3 py-1 rounded-full bg-green-500 text-white`（满屏亮色药丸） | `font-mono text-[11px] px-2 py-0.5 rounded bg-[#e6f4ec] text-[#166534]` | 低饱和状态标签，不抢业务数字 |
| `grid-cols-4 gap-4` 塞 4 个带大圆图标的指标盒 | `grid-cols-2 md:grid-cols-4 gap-6 border-t border-b border-black/10 py-6` + `tabular-nums` | 零边框发丝线专业指标条 |
| 表格数字直接输出 `text-sm` | `font-mono text-sm tabular-nums text-right` | 财务/监控数字竖向精准对齐 |

### Tailwind 全局字体栈源头配置（放 `globals.css` 或 `tailwind.config`）
```css
:root {
  --font-serif: "Instrument Serif", "Noto Serif SC", "Songti SC", Georgia, serif;
  --font-sans: "Plus Jakarta Sans", "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Mono", Consolas, ui-monospace, monospace;
}
```

---

## 二、主流组件库「去默认皮」源头 Token 覆写（零破坏业务）

### 1. shadcn/ui（改 `globals.css` 的 CSS Variables，不改业务 TSX）
```css
:root {
  --background: 40 20% 97%;      /* 温润宣纸 #faf9f6，取代刺眼纯白 */
  --foreground: 225 12% 9%;      /* 深炭墨 #15161a */
  --card: 0 0% 100%;             /* 微色调抬升，不依赖重边框 */
  --muted: 43 16% 93%;           /* 侧栏柔灰 #f2f1ec */
  --muted-foreground: 225 6% 39%;/* 严格保证 >= 4.5:1 WCAG 对比度 */
  --border: 225 12% 9% / 0.09;   /* 发丝级 9% 细线 */
  --primary: 224 76% 48%;        /* 单一克制主强调色 */
  --radius: 0.375rem;            /* 6px 精密圆角，拒绝廉价大圆枕 */
}
```

### 2. Ant Design v5（用根部 `<ConfigProvider theme={...}>` 一处全局洗皮）
```tsx
<ConfigProvider
  theme={{
    token: {
      colorBgLayout: '#faf9f6',
      colorBgContainer: '#ffffff',
      colorText: '#15161a',
      colorTextSecondary: '#4b4e57',
      colorPrimary: '#1d4ed8',
      colorBorderSecondary: 'rgba(21, 22, 26, 0.09)',
      borderRadius: 6,
      fontFamily: '"Plus Jakarta Sans", "Noto Sans SC", "PingFang SC", sans-serif',
      boxShadowSecondary: '0 8px 24px rgba(21, 22, 26, 0.06)',
    },
    components: {
      Card: { paddingLG: 20, headerFontSize: 15 },
      Table: { headerBg: '#f2f1ec', headerColor: '#4b4e57', cellPaddingBlock: 12 },
      Button: { controlHeight: 38, primaryShadow: 'none' },
    },
  }}
>
```

### 3. Element Plus（Vue 3 全局覆写 CSS Variables）
```css
:root {
  --el-bg-color-page: #faf9f6;
  --el-bg-color: #ffffff;
  --el-text-color-primary: #15161a;
  --el-text-color-regular: #4b4e57;
  --el-border-color-lighter: rgba(21, 22, 26, 0.09);
  --el-color-primary: #1d4ed8;
  --el-border-radius-base: 6px;
  --el-font-family: "Plus Jakarta Sans", "Noto Sans SC", "PingFang SC", sans-serif;
}
```

---

## 三、React / Next.js / Vue 安全挂载 WebGL2 与 Three.js 强视觉标准范式

在生产工程里接 `ui-craft-motion` 的 WebGL2 / Three.js 首屏（如《算枢》《视界》《极光风洞》），必须严守 5 条防线上事故铁律：

1. **Next.js App Router 强制隔离客户端**：画布组件顶行写 `'use client'`，在 `useEffect` 内初始化 `canvas.getContext('webgl2')` 或 `new THREE.WebGLRenderer()`，绝不在渲染函数体直接访问 `window` / `document`，杜绝 SSR 水合报错。
2. **React 18 StrictMode 双挂载防显存泄漏**：`useEffect` 的 cleanup 必须完整释放资源：
   ```tsx
   return () => {
     cancelAnimationFrame(rafId);
     ro.disconnect();
     io.disconnect();
     // WebGL2: gl.deleteProgram(prog); gl.deleteBuffer(buf); gl.deleteTexture(tex);
     // Three.js: renderer.dispose(); scene.traverse(o => { o.geometry?.dispose(); });
   };
   ```
3. **离屏停帧 + 标签页静默**：绑定 `IntersectionObserver`（滚出首屏立即暂停 `rAF` 渲染）+ `document.visibilitychange`，确保下方 PRO 业务表单与表格 100% 满帧不发热。
4. **绝不劫持页面滚轮**：Three.js / WebGL2 交互只监听 `pointerdown` / `pointermove`，**禁止** `canvas.addEventListener('wheel', e => e.preventDefault())`，否则用户无法向下滚入正文区。
5. **同色温接缝 + 无障碍降级**：检测 `window.matchMedia('(prefers-reduced-motion: reduce)').matches` 时只渲染首帧静态高定画面；首屏画布底部用 18% 线性渐变自然融入折下同一色温的 PRO 区域。
