# ADR-004: React Bits B 档 9 组件的源码移植与整合

- **Status**: Accepted (2026-12-20)
- **关联**: ADR-001、ADR-003、CHANGELOG 0.3.0、`src/components/bits/`、`scripts/qa.mjs` 第 14 / 14b 段、`docs/decisions/OPEN-DECISIONS.md`

## Background

用户选定 React Bits B 档（9 个组件）做界面动效升级，并与 0.3.0 同一次发布。约束：

- **不新增任何 npm 依赖**。项目已有 gsap 3.15.1（含 `gsap/SplitText`、`gsap/ScrollTrigger`）、`@phosphor-icons/react`、three、lenis、React 19；React Bits 原版依赖的 `motion`（motion/react）、`@gsap/react`、`@hugeicons/*` 一律不引入。
- **统一落点** `src/components/bits/<Name>.tsx` + `<Name>.css`，顶部注释标明 `Adapted from DavidHDev/react-bits · <Name> (MIT + Commons Clause)` 与改动摘要。
- **Token 化**：颜色、圆角、阴影全部走 `src/styles/global.css :root` 变量；组件文件内不写 `hex` / `rgba()`；原版 `SpotlightCard` 的 `THEMES` hex 调色板、`GlassSurface.css` 的 `light-dark(...)` 与 rgba 全部替换为 Token / `color-mix()`。
- **可访问性与降级**：无 emoji 图标、无紫粉渐变；`prefers-reduced-motion: reduce` 下所有 bits 直接渲染**静态最终态**（不隐藏、不位移、不模糊）；`@media print` 下报告内 bits 还原（`transform / filter / opacity` 归位、文本完整）；离线运行，无外部请求，console errors 为 0。

## Decision

### 0. 来源与许可

- 原始实现读自 `react-bits/src/`（DavidHDev/react-bits 的 11 个 `-TS-CSS` 变体），按 B 档 9 个逐文件移植，不复制原仓库的其余示例与依赖。
- 许可为 **MIT + Commons Clause**：可用于本项目（内部/演示原型），不得将 React Bits 本身作为商品转售。每个移植文件顶部保留署名与许可说明。
- **未新增 npm 依赖**：`package.json` / lockfile 未变。`motion/react` → CSS keyframes + rAF / IntersectionObserver（BlurText、CountUp、SpotlightCard、Magnet、RotatingText）；`@gsap/react` → 原生 `useLayoutEffect` + `gsap.context()`（SplitText、ScrollReveal）；`@hugeicons/*` → 删除（AnimatedList 不渲染自带 demo）。

### 1. 公共辅助（`src/components/bits/`）

- `env.ts`：`prefersReducedMotion()`、`prefersCoarsePointer()`（`matchMedia` 探测，按需调用）。
- `split.ts`：`splitPieces(text, 'words' | 'chars')`；words 模式给非末词补尾随空格，保证「片段 textContent 拼接 === 原文」。
- `gsap.ts`：单点 `gsap.registerPlugin(ScrollTrigger, GSAPSplitText)` 并统一导出。

### 2. 九个组件逐个

| # | 原名 | 落点 | 改动 / 删减 | 降级策略 |
|---|------|------|-------------|----------|
| 1 | **BlurText** | Home `<h1 className="home-claim">` | 去 `motion/react` → CSS keyframes（`bit-blur-in`）+ IntersectionObserver（`trigger='view' \| 'load'`）；仅保留 `effect='blur' \| 'zoom'`；中文按字符、英文按词（`animateBy`）；片段 `aria-hidden`，根 `aria-label` 为整句；不渲染 sr-only 副本 | reduced → 直接 `phase='done'` 静态整句；print 强制 `opacity:1 / filter:none / transform:none` |
| 2 | **SplitText** | Report 封面 `<h1 className="paper-title">`（仅 `!editing`） | 保留 `gsap` + `gsap/SplitText` + `gsap/ScrollTrigger`，**不用** `@gsap/react`：`useLayoutEffect` + `gsap.context()`，`onSplit` 内建 timeline、结束 `clearProps`；去 `loop / hoverEffect / accentColor / mask`；仅 `effect='rise' \| 'fade' \| 'blur'`；根节点不隐藏（无 JS 也能读）；`key={text}` 按 `draftTitle` 重建；`editing` 时整体销毁换 `<textarea>`，完成后重建 | reduced → 直接结束态并 return；print 下 `.bit-split` 及 `split-char/word/line` 强制 `transform:none; opacity:1; filter:none`，文本完整 |
| 3 | **CountUp** | Home `.reading-value` 的 `32.7%`；Workbench `.kpi-value` | 去 `motion/react` 与 roll/mode/format/replayOnHover → rAF + easeOut 缓动 + IntersectionObserver（`trigger='view' \| 'load'`）；`duration ≤ 1.1s`；`decimals / prefix / suffix / separator`；导出 `formatCount()` 给数字格式化；KPI 由 `splitKpiValue()` 把原格式化串拆成前后缀与数值（终态文本与原输出逐字符一致） | reduced 或 `duration<=0` → 直接终值；根 `data-countup-done="true"` 标记结束；根 `aria-label` 为终值文本，内部数字 `aria-hidden` |
| 4 | **SpotlightCard** | Home 三个 `.entry` 入口卡（包住原 `<button>`） | 去 `THEMES` hex 调色板与 grain；`spotlightColor` 传 Token（主入口 `var(--color-neutral-3)`，其余 `var(--color-accent-base)`）；`--spotlight-card-surface/border/shadow/radius` 由 `home.css` 覆盖为 Token；pointer 事件全部 `pointer-events:none` 不挡点击；rAF 指数插值写入 `--bit-spot-x/y` 与光层 opacity | reduced 或 coarse pointer → `data-spotlight="off"` 不挂监听（CSS 隐藏光层）；print 隐藏光层 |
| 5 | **AnimatedList** | Workbench `.insight-list` | **最终处理：用其入场引擎包住现有列表**。删 `@hugeicons/*`、自带 demo 条目、listbox/选中环/键盘导航/内部滚动容器/主题；`renderItem` 复用 `InsightEntry`（全部 `data-*` / `aria-pressed` / audit 原样）；仅 CSS 入场（slide 用纵向位移、pop 用 12px+scale、fade）+ 错位 + 未见项淡出；`stagger 0.07s`、`animateOnce`；原 `showGradients / displayScrollbar / frame / selectOnHover / enableArrowNavigation` 因特性已删不再保留入参 | reduced 或 `animation='none'` → 全部 `data-state='in'` 静态；slide 隐藏态不带 scale（防止 44px 命中区在入场前缩水）；print 强制静态 |
| 6 | **ScrollReveal** | Home `<p className="home-claim-support">` | 保留 `gsap` + `ScrollTrigger`（`once:true`、`start='top 88%'`、`useLayoutEffect` + `gsap.context()` 清理）；仅 `effect='rise' \| 'fade'`、`splitBy='words'`（中文整句不拆字，避免标点落行首）；去旋转/scrub/循环；`highlightColor` 可传 Token 名，运行时读 `getComputedStyle` 解析后交给 gsap；`enableBlur=false`、`baseOpacity 0.25`；Home 同时去掉父级 `.home-brief.reveal` 的二次淡入 | reduced → 直接渲染整句静态文本；print 强制 `opacity:1 / transform:none / filter:none`、颜色继承 |
| 7 | **Magnet** | Home `.entry--primary` 主按钮外包 | 去 registry / 弹簧物理 → window `pointermove` + rAF 指数插值 `translate3d`，`magnetStrength 0.25`、`maxOffset 8px`、`padding 24`、`scale 1`、无 tilt；外层 `div.magnet` 不加 `tabIndex`，不拦截键盘焦点顺序，不改按钮 `primaryTag/primaryText` 与 44px 触达 | disabled 或 reduced 或 coarse pointer → 不挂监听、清 transform；`blur` / `pointerleave` / `scroll` 释放归位；print 无 transform |
| 8 | **GlassSurface** | Home `.reading.glass` 读数卡 | **最终处理：只保留 SVG 折射引擎（简化移植）**。删 webgl renderer、mirror/shape/MutationObserver；`renderer` 固定 `svg`；`useId()` 生成 filter id，ResizeObserver 读宽高与计算圆角，`buildDisplacementMap()` 生成内联 data-URI 贴图（3 路 `feDisplacementMap` + 通道分离 + `feBlend screen` + 少量高斯模糊）；`blur=10`、`borderWidth=0.06`、`distortionScale=-140`、`displace` 入参保留但不消费；`reading-surface` 由 `home.css` 覆盖 `--glass-frost / --glass-saturation` 为 Token；内部文字结构不变 | reduced → **不挂 GlassSurface**，回落到原 `<article className="reading glass">`；print 去 `backdrop-filter` / 背景 / 阴影并隐藏装饰层；纯前端 + data-URI，无外部请求，失败也不会报 console error |
| 9 | **RotatingText** | AgentDrawer 空态：标题/说明下方、4 个 `.agent-chip` 之前 | 去 `motion/react` + `AnimatePresence` → CSS keyframes（`bit-rotate-slide`）按 `key` 重挂载；`texts={suggestedQuestions(lang)}`、`rotationInterval=2800ms`、`highlight` 用 `--radius-chip` + `--color-accent-soft/ink`；仅 `effect='slide' \| 'fade'`；hover / focus 暂停；语言切换（texts 变化）重置到第一条 | `auto=false` 或 reduced 或只有 1 条 → 不启定时器、`data-bit-rotate-state="static"` 显示第一条；保留现有 4 个 `.agent-chip` 不变 |

### 3. 降级与清理策略总则

- 所有 bits 的「静态最终态」由两条路径共同保证：① 组件初始化时检测 `prefers-reduced-motion` 直接走静态分支；② CSS `@media (prefers-reduced-motion: reduce)` 与 `@media print` 双重兜底把 `opacity / transform / filter / animation` 归位。
- 所有监听（IntersectionObserver、rAF、pointermove、ResizeObserver、gsap timeline、ScrollTrigger、setInterval）都在 effect cleanup 中释放；严格模式下重复挂载安全。
- 未成功 / 不稳定的原版能力（webgl renderer、滚动容器版 AnimatedList、motion 的 spring/roll）按「宁删不糊」原则裁剪，不做半成品兼容层。

### 4. 测试与产物

- `scripts/qa.mjs` 新增 **第 14 段**（桌面 1440×900）：首页 claim/support 文本完整、BlurText 结束态、CountUp `[data-countup-done="true"]`、读数卡挂载与 `backdrop-filter` 含 `url(`、3 个 spotlight 包装（光层 `pointer-events:none`）、Magnet 包装（含主按钮、无 tabindex）、hover 后 spotlight 点亮；工作台 4 个 KPI 计数结束且值正确、5 条发现仍可展开 audit 与 adopt（`.wb-report-count` 减 1）、首项 `data-state='in'`；报告 SplitText 标题文本与 `.report-peek-title` 一致、`split-char` 末位 `opacity:1 / transform:none`、编辑切换销毁并重建；抽屉空态 RotatingText 在、首条为 `哪一周最异常？`、5s 内轮播到下一句、chips 仍为 4。
- **第 14b 段**（`emulateMedia({ reducedMotion: 'reduce' })`）：首页无 `[data-bit-glass]`、读数卡回落 `.reading.glass` 且文本完整；工作台全部项 `state='in'`、`opacity 1`、`transform none`、KPI 终值；抽屉 RotatingText `state='static'` 且 3.1s 后文本不变。
- 既有断言未删；第 6 段在读取 KPI 前等待 countup 结束；第 8 段打印断言补标题文本完整与 `opacity:1 / transform:none`。
- `scripts/shoot-redesign.mjs`：01-home / 02-workbench 等入场与计数收敛后截图，新增 `10-home-bits.png`（桌面首页完整视口、主入口 hover）。

## Consequences

- 包体：`dist/index.html` **2,260.61 kB → 2,295.63 kB**（gzip **946.35 kB → 958.59 kB**，+1.3%），全部来自移植的 9 组件与样式，无新依赖。
- 正面：动效与可读性提升；设计系统仍单一事实源（Token）；默认流程仍完全离线、零外部请求；组件文件可独立删除回退。
- 代价：9 个组件为 fork 后的维护分支，与原仓库同步需手动；`SplitText` 依赖 gsap 商业许可（项目已在使用 gsap，沿用既有授权）。
- 未验证：真机触摸设备（coarse pointer）上 Magnet / SpotlightCard 的关闭行为仅通过 `matchMedia` 模拟逻辑核对，未在实体手机验证；打印到真实纸张/PDF 的 GlassSurface 折射层与 Spotlight 光层表现未做实体打印验证（仅 CSS `@media print` 断言）；150% 缩放下中文标题的折行未纳入自动化断言。
