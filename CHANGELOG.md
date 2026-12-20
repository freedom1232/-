# Changelog

本文件记录 Corollary / 明析 每个发布版本的变更。版本号遵循 `MAJOR.MINOR.PATCH`：
演示版以 `0.x` 迭代，每个 `0.x.0` 只有一个主题，补丁只修缺陷不扩范围。

## [0.3.0] — Agent 版 · 页面内工具层（2026-12-20）

主题：在页面内加一层只读的分析工具与助手抽屉，并把界面动效换成 React Bits B 档 9 个组件（源码移植、Token 化）。默认流程（不配置 Key）仍完全离线、确定性、零外部请求。

### 新增

- 页面内助手「问一句 / Ask」：工作台与报告页头部 44px 按钮打开右侧抽屉（不新增路由）；回答下方「依据 · N 条」可展开，逐条列出工具名、参数与摘要
- 只读工具层 6 个工具：`get_dataset_summary` / `get_period_totals` / `breakdown_by` / `find_anomaly` / `list_findings` / `explain_metric`；数字直接取自现有 `Analysis`，schema 为 JSON Schema 子集（MCP 兼容，可直接作 OpenAI function calling 的 parameters）
- 规则模式：无 Key、离线或调用失败时用确定性意图路由作答（同问题同答案），覆盖概况/异常/拆分/发现/指标五类意图，并给出示例问题（中英）
- 模型模式（可选）：OpenAI 兼容 `POST {baseUrl}/chat/completions` + function calling；预设 智谱 GLM-4-Flash、Google Gemini、Groq、OpenRouter、Ollama（本地）、自定义；Base URL 与模型可编辑；最多 4 轮工具调用、25s 超时
- 设置：服务商 / Base URL / 模型 / API Key；Key 只存本机 `localStorage`（`corollary:agent-settings`），可保存与清除；徽标显示「模型 · 模型名」或「规则模式 · 未配置 Key」

### 边界

- 只读：不写数据、不改采纳、不改报告、不触发保存
- 回答只用工具返回的数据；调用失败（无 Key / HTTP / 网络 / 超时 / 响应异常）一律回落规则模式并标注原因
- 会话只在内存，刷新即清；发给模型的历史只带最近 6 条文本
- 浏览器直连受服务商 CORS 约束；默认流程零外部请求

### 界面：React Bits B 档组件

9 个组件全部落地，源码移植到 `src/components/bits/`（MIT + Commons Clause，文件头保留署名），**未新增 npm 依赖**（去 `motion/react` → CSS keyframes / rAF / IntersectionObserver；去 `@gsap/react` → `useLayoutEffect` + `gsap.context()`；去 `@hugeicons/*`）。

- **BlurText** → 首页主标题 `h1.home-claim`（按字符/词模糊入场，view 触发；根 `aria-label` 整句）
- **ScrollReveal** → 首页副标题 `p.home-claim-support`（gsap + ScrollTrigger，按词上升，去掉父级二次淡入）
- **CountUp** → 首页读数 `32.7%` 与工作台 4 个 KPI（rAF + easeOut，≤1.1s，结束态文本与原格式化结果一致）
- **SpotlightCard** → 首页三个入口卡（Token 化光斑，intensity ≤0.12 / borderGlow ≤0.3，光层不吃指针）
- **Magnet** → 首页主入口外包（位移 ≤8px，不拦截点击与键盘焦点）
- **GlassSurface** → 首页读数卡（仅 SVG 折射引擎简化移植；reduce-motion 回落普通 `.glass`）
- **AnimatedList** → 工作台洞察列表（用其入场引擎包住现有 `InsightEntry`，保留 audit 展开与采纳按钮）
- **SplitText** → 报告封面标题（gsap SplitText + ScrollTrigger，按 `draftTitle` 重建，编辑时销毁/完成时重建）
- **RotatingText** → 助手抽屉空态「可以问我」轮播引导句（2.8s，hover/focus 暂停，4 个示例 chips 保留）
- 降级：`prefers-reduced-motion` 下全部 bits 静态最终态（文本完整、无位移/模糊）；`@media print` 下报告标题与页面 bits 还原 `transform / filter / opacity`
- 配色：颜色 / 圆角 / 阴影全部走 `:root` Token 与 `color-mix()`，组件文件无 hex / rgba；无 emoji 图标、无紫粉渐变
- QA：`qa.mjs` 新增第 14 段（九组件挂载、文本完整、计数结束、spotlight/magnet、audit 与 adopt 仍可用、SplitText 重建、RotatingText 轮播、chips 4）与第 14b 段（reduced-motion 静态）；第 6 段读取 KPI 前等待计数结束；第 8 段打印补标题完整断言；`shoot-redesign.mjs` 新增 `10-home-bits.png`

### 工程

- 新增 `src/lib/tools.ts`、`src/lib/rule-agent.ts`、`src/lib/agent.ts`、`src/components/AgentDrawer.tsx`、`src/styles/agent.css`
- `analysis.ts` 仅导出 `MetricKey` / `Dimension` 并新增 `buildBreakdown`（复用现有 `groupTotals`，不改算法、不改现有输出）
- 抽屉 `role=dialog aria-modal`、打开焦点入内、Esc / 遮罩关闭、焦点归还触发按钮、背景 `.app-shell` `inert`；`prefers-reduced-motion` 关闭滑入与淡入；≤60rem 全宽
- `qa.mjs` 新增第 13 段（抽屉语义、规则问答与依据展开、设置保存/清除、报告页入口、遮罩关闭）；`shoot-redesign.mjs` 新增 `08-agent-drawer.png`、`09-agent-settings.png`；无新增 npm 依赖
- 新增 `src/components/bits/`（9 组件 + `env.ts` / `split.ts` / `gsap.ts`）；包体 `dist/index.html` 2,260.61 kB → 2,295.63 kB（gzip 946.35 kB → 958.59 kB），无新增依赖；决策见 ADR-004

### 未做（留 0.3.1）

- MCP stdio server、流式输出、长期记忆、自动改写报告、后端代理
- React Bits 原版的 webgl GlassSurface、滚动容器版 AnimatedList、motion 弹簧/roll 未移植（按设计裁剪）

## [0.2.0] — 打磨版（2026-12-20）

主题：不扩产品形态，只补可靠性与口径。默认档（标准）在样例数据上的输出与 0.1.0 完全一致。

### 修复

- 打印：报告页深态黑读数块打印时改为白底深字（此前不打印背景会整块消失）；打印隐藏环境画布与深态块的流动光边
- 口径：异常判定默认档改为显式门槛「偏离中位数 ≥ 5 个百分点才算异常周」（0.1.0 无门槛，偏离 <5pp 的上传表也会被标成「最明显异常周」）
- 导入：必需数字列（曝光量/阅读量/咨询量/花费）为空不再静默当 0，改为报错并禁用应用
- 导入：问题总数不再被 12 条封顶（200 个坏行此前只报「还有 6 个」）

### 新增

- 异常判定门槛三档：标准 5pp / 严格 10pp / 只看重大 20pp；未达门槛时洞察给出「没有超过阈值的异常周」并列出最大偏离；随请求持久化，老会话缺字段自动回落标准
- 导入问题清单：真实总数、展开全部/收起（最多 200 条）、点击问题定位到对应映射字段、原始行摘录
- 存储不可用提示；工作台 / 报告页补上传丢失提示
- 导出 `.md`：已选 n/m 计数、报告样式、示例预选提示、手改标记；`memo / brief / full` 结构可辨
- 路由切换焦点归位 `#main-content`；12 处小控件触达 44px；配置完成加载层 `inert` 隔离

### 工程

- 包体：`dist/index.html` 3,254.66 kB → 2,202.16 kB（gzip 1,628.78 kB → 931.24 kB，−42.8%）：删除未引用的 Noto Serif SC 子集、Manrope 仅留 woff2、6 张指南图重压（777 KB → 281 KB）
- 清理：删除旧皮肤死文件与 `public/savarra` 约 18 MB 素材；`theme-color` 改暖白；meta / og 描述对齐当前定位
- 门禁：`qa.mjs` 扩展至打印、导入问题、存储不可用、焦点与触达、导出元信息、灵敏度联动与持久化等段落；`qa-p0.mjs` 通过
- 发布：v0.1.0 链接保留，0.2.0 另发新链接（见 README）

## [0.1.0] — 演示基线（2026-12-20，已冻结）

首个可演示版本：纯前端、确定性、离线可用。

### 功能

- 六路由：首页 `#/`、配置分析 `#/configure`、工作台 `#/workbench`、报告 `#/report`、使用指南 `#/guide`、产品案例 `#/case-study`
- 四步配置：对比时间 → 分析问题 → 证据详略 → 报告样式；完成后 2.4s 分步加载动效进入工作台
- 确定性分析引擎（`src/lib/analysis.ts`）：趋势、驱动、异常、结构、效率五类洞察 + 成稿总结，全部数字由输入表推导，无随机
- CSV 导入（`DataImportDialog`）：本浏览器解析，列映射自动推断 + 手动改，问题清单，模板下载；支持逗号/分号/制表符/竖线
- 本地持久化（`localStorage`）：保存数据集、请求与已采纳发现；可一键切回样例
- 报告：逐条采纳/取消、复制周会摘要、导出 `.md`、打印样式
- 中英双语（`src/lib/i18n.tsx`），本地字体 + 中文子集
- 设计系统：macOS 浅色水玻璃 Token（暖白画布、玻璃面板、深态黑锚点、青柠/森林绿/暗红 20% 色场）；环境画布（色场 + 点阵 + 漂移色球）
- 动效：开场路径、多层视差、滚动柔焦、吸顶磨砂导航、粒子思考球（Three.js 动态导入，CSS 回退，`prefers-reduced-motion` 降级）
- 离线：singlefile 构建，单文件 `dist/index.html` 可直接双击打开

### 工程

- 验证脚本：`scripts/qa.mjs`、`scripts/qa-p0.mjs`、`scripts/qa-reanalysis.mjs`、`scripts/shoot-redesign.mjs`
- 设计源文件：`docs/design/design-tokens.{css,json}`、`docs/design/aqua-glass-design.md`
- 部署：静态发布（线上 0.1.0 链接保留）
