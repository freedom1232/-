# 明析 Corollary

> **每个结论，都有据可查。**

给内容运营做周报的分析工具：把一张周度数据表对比两个时间段，找出变化集中在哪些内容与渠道，把核对过的发现写进一份可编辑、可导出的报告。

**线上版本**

- 当前版本 v0.3.0（覆盖原 v0.2.0 链接）：<https://corollary-mingxi-v02.app.workbuddy.host/?sharecode=NA6RIQYXZ3>
- 上一版 v0.1.0（保留对照）：<https://corollary-mingxi.app.workbuddy.host/?sharecode=6RENE2CMAE>

> 产品研究原型，内置合成样本。全部计算在浏览器内完成，不依赖后端或账号；默认不发任何外部请求。可选接入 OpenAI 兼容模型（Key 只保存在本机浏览器，请求从浏览器直连你选择的端点），无 Key、离线或调用失败时自动回退本地规则模式。上传的 CSV 只留在本机浏览器。

## 它是什么

一条完整的复盘链路，六个路由：

| 路由 | 做什么 |
|---|---|
| `#/` 首页 | 一句话定位 + 三个入口（用样例开始 / 直接看预填报告 / 上传自己的 CSV） |
| `#/configure` 配置分析 | 四步：对比时间 → 分析问题 → 证据详略 → 报告样式；可调异常判定门槛；右侧实时预览 |
| `#/workbench` 工作台 | 五类洞察（趋势、拆解变化、异常、结构、效率）逐条核对：发现、证据、不能证明什么、下一步查什么；「核对这个数字」展开口径与公式；决定哪些加入报告；右上角打开多模式助手抽屉：问一句、给建议、报告协作、证据审查、调查规划 |
| `#/report` 报告 | 只含已加入的发现；可手改标题与导语并明确标出「已由你改写」；复制周会摘要、导出 `.md`、打印；右上角同样可打开助手，报告协作会先给修改提案，点「应用」后才改，并可撤销 |
| `#/guide` 使用指南 | 七步用法 + 六张带标注的界面截图 + 术语表 |
| `#/case-study` 产品案例 | 目标用户、取舍、验证计划与边界说明 |

## 设计

- **macOS 浅色水玻璃**：暖白画布 + 环境色场（青柠 / 暖沙 / 森林绿径向色晕、28px 点阵、三枚缓慢漂移的色球）；玻璃面板用 `backdrop-filter` + 1px 折光细边；关键读数落在深态黑锚点上，只有顶部 1px 微光边，不发光。
- **20% 色场**：青柠 `#E0F48A` 只给主操作与高亮，森林绿 `#335952` 给正向、暗红给负向。
- **Token 化**：颜色 / 字体 / 间距 / 动效全部来自 `:root` 变量，单一事实源 `docs/design/design-tokens.json` 与 `.css`；组件不写死色值。
- **动效**：React Bits B 档 9 组件源码移植（`src/components/bits/`：BlurText、ScrollReveal、CountUp、SpotlightCard、Magnet、GlassSurface、AnimatedList、SplitText、RotatingText）；另有开场路径、多层视差、吸顶磨砂导航、粒子思考球（Three.js 动态导入 + CSS 回退）；`prefers-reduced-motion` 与打印全部降级为静态最终态。
- **首页证据图册**：墨黑读数封面后方露出两张带页码和类型的下一页签；五张来自样例发现的 SVG 数据图可左右切换（点击页签、箭头、键盘 ← →、触摸滑动和页码），默认页保持 32.7% 阅读率。
- **首页水玻璃与常驻动效**：主入口用青柠茶玻璃、次入口用透明磨砂玻璃；入口后方三团不同相位的水光慢漂，证据轨道有一粒流光，入口与读数封面的玻璃边沿用错峰扫光。入口区离开视口或标签页隐藏时暂停，`prefers-reduced-motion` 下静态。
- **工作台决策台**：首条发现作为带衬线大标题的纸面主卡，后四条为轻量账本行；「这一页怎么用」默认折叠为帮助开关，可按需展开；三栏采用同一套衬线标题与墨色层级。重算时 KPI 数字和走势线重播，核对依据展开为验算纸；悬停 KPI 或证据图会显示读数准星与对应标签，`prefers-reduced-motion` 下全部静态。
- **工作台手动问题**：左侧「回答的问题」现在可点击问题文字，直接把对应发现加入或移出报告；也可手动输入中/英文问题（如「哪个渠道的引流咨询最多？」），按当前对比窗口直接从 CSV 本地聚合出一条「手动 · 本地计算」发现并加入报告。手动问题会随上传数据会话保存，可单独删除。
- **报告页简报**：首条写入报告的发现作为衬线主文展开，其余发现收为「补充观察」的无图紧凑简报；其余发现的证据表与图表移到末尾「证据附录」。每条发现的边界说明不再随卡片重复，而是汇入「这份报告不能证明什么」。「周会前 · 先核对这几件事」改为带编号的动作账本，类型标签与正文同字号、只做结构区分。「这份报告怎么用」默认折叠为帮助开关；工具栏、提示、说明与纸张共用同一条居中阅读列，KPI 改为白纸上的四列读数条（去掉深色仪表盘块）。编辑、复制周会摘要、导出 Markdown 与打印流程保持不变。
- **字体本地化**：Manrope（界面）、Noto Serif SC（中文展示标题）、Anton（英文大数字）、Atkinson Hyperlegible Mono（读数与元信息）、Noto Sans SC 子集，全部随包离线可用。
- **图标**：Phosphor Icons 一套，全站无 emoji 图标。

## Agent 工作台版（本轮新增）

- **一个抽屉，五个模式**：问一句 / 给建议 / 报告协作 / 证据审查 / 调查规划。模式切换、键盘方向键与 `role=tab` 语义可用；每个模式不再弹新窗口。
- **每个模式记住自己的进度**：切到别的模式再回来，会恢复上次的结果、追问和已应用/撤销状态；问一句的历史也会保留。结果带来源快照，关闭重开或数据、采纳集合、报告标题/导语发生变化时，旧结果会被识别为过期并自动重算。
- **给建议**：规则通道从当前已选发现中生成 2–4 条带证据卡，每条包含行动标题、原因、关键数值和可展开的工具回执；卡片带「接着问这个 →」动作，会切回问一句并自动发送一个对应且可复算的追问（如异常 → 哪一周最异常？效率 → 单次咨询成本怎么算？）。模型通道会把候选卡交给模型排序与改写，数字必须在候选中出现过，否则回退规则结果并标注原因。
- **规则模式也能追问**：给建议 / 调查规划输入「只看成本」「只看异常」等关键词会缩小到对应发现；证据审查输入「只看数字」「只看因果」「只看证据」「只看覆盖」会只显示该范围的检查。没有匹配的指令仍返回默认结果，不会假装已筛选。
- **结果工具栏**：每个结构化结果右上角有「重新生成」与「复制结果」。重新生成会沿用最近一次追问（例如「只看成本」），并应用当前数据/报告状态；复制结果是干净的 Markdown 兼容纯文本，包含模式、建议/问题、依据数字和结论，不带按钮与工具参数噪音，可直接贴进周会记录。
- **报告协作（在报告页使用）**：可提出标题、导语、加入或移出发现的修改提案，显示改前／改后。提案在点「应用」前不碰报告；应用后立即生效、写入现有编辑草稿，并可在抽屉内撤销。未配置模型 Key 时仍可给确定性的标题、导语收紧和发现选择提案。
- **证据审查**：检查报告标题、导语和已选发现标题的因果措辞、只出现在报告里的无依据数字、没有证据的发现、未写入的发现覆盖范围；结论分「通过」与「需要核对」，每条问题给出怎么改。
- **调查规划**：把已选发现按执行顺序排成 3–5 步调查计划；每一步带工具依据、关键数字和对应的下一步问题。
- **边界**：问一句仍是只读工具调用；新模式的规则通道只在本地计算；只有用户在提案上点「应用」才会改报告标题、导语或采纳集合，而且可以撤销。不自动改数据、不发送外部消息、不触发保存其他内容。

## v0.3.0 Agent 版做了什么

- 页面内助手「问一句 / Ask」：工作台与报告页头部打开右侧抽屉；回答下方「依据 · N 条」可展开，逐条列出用到的工具名、参数与摘要
- 只读工具层 6 个工具：数据概况、周期总览、按内容类型 / 渠道 / 话题拆分、异常周检查、现有发现、指标口径与公式；数字全部取自页面同一份 `Analysis`，不另写算法
- 规则模式：无 Key、离线或模型调用失败时用确定性意图路由回答（同问题同答案）；中英双语示例问题
- 模型模式（可选）：OpenAI 兼容 `/chat/completions` + function calling；预设智谱 GLM-4-Flash、Google Gemini、Groq、OpenRouter、Ollama（本地）与自定义；Base URL 与模型可编辑；最多 4 轮工具调用、25s 超时；任何失败自动回落规则模式并标注原因
- 只读边界：不写数据、不改采纳、不改报告、不触发保存；会话只在内存，刷新即清
- 界面：React Bits B 档 9 组件源码移植（首页主/副标题模糊与滚动入场、读数与 KPI 计数、入口卡光斑与磁吸、读数卡玻璃折射、工作台列表入场、报告标题拆分入场、助手空态轮播引导句），颜色/圆角/阴影全部 Token 化；无 emoji、无紫粉渐变；reduce-motion 与打印下保持静态完整文本
- 工程：无新增依赖；抽屉 `role=dialog aria-modal`、焦点进入与归还、Esc / 遮罩关闭、背景 `inert`、reduce-motion 降级；`dist/index.html` 2,295.6 kB（gzip 958.6 kB，其中 React Bits 移植约 +33 kB）

Agent 工具层决策见 [docs/decisions/ADR-003-agent-tool-layer.md](docs/decisions/ADR-003-agent-tool-layer.md)，React Bits 组件移植决策见 [docs/decisions/ADR-004-react-bits-components.md](docs/decisions/ADR-004-react-bits-components.md)，五模式与确认式报告协作决策见 [docs/decisions/ADR-005-agent-workbench-modes.md](docs/decisions/ADR-005-agent-workbench-modes.md)。

## v0.2.0 打磨版做了什么

- 修复打印：深态黑读数块打印时白底深字，不再出现「白纸白字」；打印隐藏环境画布与流动光边
- 异常判定口径显式化：门槛三档 标准 5pp / 严格 10pp / 只看重大 20pp；未达门槛给出「没有超过阈值的异常周」；默认档样例输出与 v0.1.0 完全一致，偏离 <5pp 的上传表不再误报
- CSV 导入：问题真实总数、展开全部、点问题定位到映射字段、原始行摘录；必需数字列为空报错
- 存储不可用与上传丢失的显式提示
- 导出 `.md` 补已选计数、报告样式、示例预选提示、手改标记
- 键盘：路由切换焦点归位；12 处小控件触达 44px；加载层键盘隔离
- 工程：单文件包体 `gzip 1,628.78 kB → 931.24 kB`（−42.8%）；清理旧皮肤死文件

完整变更见 [CHANGELOG.md](CHANGELOG.md)，选型与口径决策见 [docs/decisions/](docs/decisions/)。

## 本地运行

```bash
pnpm install
pnpm dev          # http://127.0.0.1:5173
pnpm build        # tsc --noEmit + vite build → dist/index.html（单文件，离线可双击打开）
pnpm preview
```

## 验证

浏览器检查使用 Playwright + 本机 Edge，需先构建 `dist/index.html`。

```bash
./node_modules/.bin/tsc --noEmit
node scripts/qa.mjs               # 离线基线、配置流程、上传与导入问题、存储、焦点触达、导出、灵敏度联动、打印、响应式、助手抽屉、React Bits 组件（含 reduced-motion）
node scripts/qa-p0.mjs            # 首页入口、示例核对、工作台与报告状态
node scripts/shoot-redesign.mjs   # 六页 + 抽屉 + 首页 bits（10-home-bits.png）截图 → shots/redesign/
```

`qa.mjs` 全程断言 console error 为 0、外部请求为 0（单文件离线可用）。

## 目录

```
src/
  components/   页面与功能组件（Home / Configurator / Workbench / Report / Guide / CaseStudy …）
    bits/       React Bits B 档 9 组件源码移植（.tsx + .css，MIT + Commons Clause，可整体删除回退）
  lib/          确定性分析引擎（analysis.ts）、只读工具层（tools.ts）、规则问答（rule-agent.ts）、模型接入（agent.ts）、数据集解析（dataset.ts）、请求模型（configurator.ts）、持久化、i18n
  styles/       Token 与各页面样式（global.css 为 :root 入口，agent.css 为助手抽屉）
  assets/       本地字体与指南图片
docs/
  design/       design-tokens.{json,css}、aqua-glass-design.md、page-prompts.md
  decisions/    ADR-001 架构、ADR-002 异常门槛、ADR-003 Agent 工具层、ADR-004 React Bits 组件、OPEN-DECISIONS
scripts/        qa / qa-p0 / 截图 / 字体与指南图生成脚本
data/           合成样本 CSV 与样例分析
```

## 素材与依赖

- Three.js（粒子球）、GSAP + SplitText + ScrollTrigger（滚动与拆字动效）、React 19 + Vite + TypeScript、Phosphor Icons
- React Bits 组件（DavidHDev/react-bits，MIT + Commons Clause）：9 个组件为源码移植到 `src/components/bits/`，**未新增 npm 依赖**
- 模型接入为原生 `fetch` 直连 OpenAI 兼容端点，无新增 npm 依赖；无 Key 时全部功能离线可用
- 字体：Manrope、Noto Serif SC、Anton、Atkinson Hyperlegible Mono、Noto Sans SC 子集（均本地打包）
- 指南截图来自本项目自身界面；项目不包含个人信息与账号系统
