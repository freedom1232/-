# ADR-011: 工作台前提提要 & 首页入口切换节奏

- **Status**: Accepted (2026-12-21)
- **关联**: ADR-008、`src/components/WorkbenchPreface.tsx`、`src/components/Home.tsx`、`src/styles/home.css`

## Background

工作台以前直接从「四周复盘 / 五件值得再看一眼的事」开始。第一次来的人能看到结论和指标，却不知道：为什么现在在做这件事？我是谁？这一页要我做什么？这个网站能帮到哪一步？

另一个问题是首页「用样例数据开始」的切换：旧实现只有 320ms 的 lime gate（40ms 延迟 + 280ms 展开），展开完立即换路由，看起来像闪了一下，用户容易认为没点到或页面出 Bug。

## Decision

### 1. 工作台前提提要（`WorkbenchPreface`）

- 位置：WorkspaceBar 与 StorageNotice 之后、主发现区之前；桌面与手机都先出现。
- 视觉：一张低矮玻璃纸卡；标题为「前提提要 · 你正在做一次有证据的内容复盘。」不是第二个 hero，不抢「五件值得再看一眼的事」的主标题。
- 三栏：
  1. **此刻的背景**：周会前；`analysis.meta.weeks` 周、`analysis.meta.rows` 行；当前对比窗口为 `analysis.window.label`。
  2. **你是谁，要做什么**：你是内容增长复盘的业务负责人；读 `allInsights.length` 条候选发现，决定哪些写进决策简报；采用前核对证据与边界。
  3. **这个网站能帮你**：算清（趋势、拆分、异常、成本）；核实（数字、口径、不能证明什么）；交付（决策简报 → AI 功能 PRD → 评测与反馈）。
- 底部边界：不替你拍板；数据留在浏览器；没有模型 Key 也仍可用本地规则完成分析与评测。
- 适配：≥980px 三栏；≤640px 纵向堆叠。动态数字和窗口来自当前 analysis，不写死。
- 不添加 h2 抢在 h1 前；使用 section aria-label 与视觉标题句保持语义。

### 2. 首页三个入口共用的可见过渡（App 持有，跨路由存活）

- 过渡状态从 Home 提升到 App，由 `EntryTransitionKind` 与 phase `covering | holding | revealing` 表示；Home 只接收 `entryTransitionKind` 用于按钮文字和 disabled。这样路由在 gate 下切换、Home 卸载后，gate 与 reveal 仍继续。
- 时序常量为 `ENTRY_TRANSITION = { coverMs: 300, holdMs: 360, revealMs: 340 }`：
  - 点击立刻改变按钮文案（如「正在打开样例工作台…」），禁用按钮和重复点击，root 设 `aria-busy` 与 `data-leaving-kind`；
  - 300ms lime gate 从屏幕中央展开，覆盖全屏（`home-gate-open`），phase 变为 `holding` 后调用原入口动作；目标页在 gate 之下挂载；
  - 过渡层 `role=status aria-live=polite` 显示标题和详情：
    - sample：`正在打开样例工作台…` + `样例数据已准备好 · 12 周 · 768 行 · 5 条候选发现`
    - prefilled：`正在打开决策简报…` + `样例已载入 · 5 条发现已写入`
    - upload：`正在打开数据配置…` + `下一步：上传 CSV 或核对所需字段`
  - 停留 360ms 后 phase 变为 `revealing`：青柠层用 `home-gate-close` 从 `inset(0)` 向 `inset(50% 50% 50% 50%)` 收拢，露出已经挂载好的工作台 / 决策简报 / 配置页，而不是先消失再突然切页；
  - reveal 完成才清除 gate 与 timers。实际总时长约 1.1–1.4 秒，其中包含 `startSample` 清理旧会话的异步时间。
- `prefersReducedMotion()` 为真时完全不播放全屏层，立即调用动作。
- 卸载时清理 timer；组件卸载/路由变化不留下悬挂 timer。
- 过渡文字直接使用现有 `--color-fg-on-accent`（深墨）落在 lime 上；不使用粉紫/阴影动效。
- 因为 overlay 现在渲染在 App 根部而非 `.home` 子树内，`--home-ease` 在 `.home-transition` 上重新声明，避免 CSS 变量继承丢失导致 `animation: none`。

### 2b. 次要入口按钮强化

- `.home-secondary .entry` 使用 94% 纸白底、20% 墨色边线、内高光与更实阴影；标签 600 字重、图标用 `--color-accent-ink`。“上传自己的数据”不再看起来像淡色元信息行，hover 仍保持名称/提示切换。

### 3. 验证

- QA 第 27 段：
  - 点击样例 80ms 时：仍在首页、phase=covering、transition 存在、按钮和全屏均显示样例文案、按钮 disabled、副本 opacity 1、动画 `home-gate-open` 0.3s；
  - holding 时：路由已到 `#/workbench`，`.wb-main` 与 preface 已挂载，但 gate 仍为 `inset(0)` 全屏；标题仍显示；
  - revealing 时：目标页仍在 DOM 中，gate 的 `animationName=home-gate-close`、clip-path 已开始向中心收拢（测试读到百分比在 5–50 之间），pointer-events 为 none，最后 gate 才 detached；
  - preface 位于 `.wb-lead` 之前，三栏，包含 12 周 / 768 行 / 5 条候选发现 / 动态窗口 / 角色 / 算清 / 核实 / 交付 / 不替你拍板 / 数据留浏览器；
  - 预填和上传入口同样有过渡与各自文案并到达正确路由；
  - reduced-motion 立即到达且没有 `.home-transition`；
  - 390 下 preface 与 transition 都不横向溢出。

## Consequences

- 正面：第一次访问者知道自己在什么场景、是什么角色、该做什么、网站能帮到哪一步；入口切换从 0.32s 的“闪一下”变成可读的 1s 交接；三个入口反馈一致。
- 正面：gate 在目标页已挂载后向内收拢，视觉上是从旧画面到新画面的覆盖-揭示，而不是动画后突然切页；次要入口（含上传自己的数据）有了明确按钮感。
- 代价：每次从首页进入多等约 1 秒；这是有意换取理解成本降低。如果用户频繁切换首页→工作台，可能觉得略慢；如后续出现抱怨，可在返回用户时缩短或只展示一次。当前保持每次都展示同样的引导。
- 前提提要占用首屏高度（手机约 450px 高）；桌面在 1000px 高视口下仍能看到 KPI 卡与发现标题。
