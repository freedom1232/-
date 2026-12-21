# ADR-009: 真实模型评测、质量回流、叙事统一与决策简报命名

- **Status**: Accepted (2026-12-21)
- **关联**: ADR-007、ADR-008、`docs/eval/2026-12-21-zhipu-glm-4-flash.md`

## Background

评测中心、PRD 工作区、质量反馈和统一工作流已经存在，但真实模型的路径只用模拟响应验证过。用户提供了自己的智谱 API Key 并要求在浏览器中真实运行。这次真实运行暴露了两个只有真实环境才会发现的问题：

1. **CORS**：智谱 `/chat/completions` 没有返回允许本地页面的 CORS 头，浏览器直连会被拦截。
2. **假通过**：旧评分只看每个任务自身的检查；`runAgentTask` 失败后回退规则，规则答案通过检查，于是 8 个 `fallbackReason: error` 被统计成模型 `8/8`。

## Decision

### 1. 本地同源模型桥接

- `scripts/local-server.mjs` 用 Node 标准库提供 `dist` 静态预览，并把同源 `/zhipu-api/chat/completions` 转发到 `https://open.bigmodel.cn/api/paas/v4/chat/completions`。
- `vite.config.ts` 的 `server.proxy` 与 `preview.proxy` 使用同样的 `/zhipu-api` 路径。
- `agent.ts` 的 `requestBaseUrl` 仅在用户选择了智谱默认官方 base URL 时改用 `/zhipu-api`；用户自定义的其他 base URL 行为不变。Key 依然只从浏览器发出，经同源本机代理到官方端点；没有第三方 CORS 代理。
- `pnpm preview:local`（默认 8788）替代旧 Python 静态预览；`pnpm dev` / `pnpm preview` 也能用同一代理。`pnpm build` 的静态离线文件不包含代理，规则基线仍离线可用。
- 不记录请求头或 Key，不将 Key 写入仓库、日志或导出 JSON。

### 2. 模型通道不得假通过

- `EvalCheck` 增加 `channel` 检查。
- 只要请求的是 `model` 通道，而 `actualChannel !== 'model'` 或存在 `fallbackReason`，该题追加 `{ id: 'channel', passed: false }` 并说明回退原因，答题整体失败。
- 该检查在 UI 中显示为「模型通道」；回退次数统计不变，仍是 `fallbackReason` 的数量。
- 这修复的是「模型评测」的整体通过计数，不改变规则基线：规则基线不产生 channel 检查，不要求模型。

### 3. 真实运行保留失败，再按证据修正

- 第一轮（7/8）的唯一失败 `ask-overview` 是黄金规则过严：`get_dataset_summary` 已返回日期范围、行数、周数和所有维度值，强制要求 `get_period_totals` 导致假阴性。已修正该条 expectTools。
- 原始 7/8 和复测 8/8 的 JSON 均保存在 `docs/eval/`，报告记录 ID、UTC 时间、耗时、工具、逐题检查、回答预览、根因与限制。没有删除原始失败来制造干净成绩。
- 真实运行用 Edge 浏览器 app 页面完成；导出来自 Edge 的下载。真实模型为 `glm-4-flash`，两轮均 0 次回退、30 秒左右。

### 4. 助手内嵌质量与差评回流

- `AgentDrawer` 的模式页签下方显示一条 `agent-quality`：最新规则运行通过数、最新模型运行通过数、待复核差评数，点击打开 `#/eval` 并关闭抽屉。
- `AgentFeedbackEvent` 增加 `reviewed?: boolean`；负向 `rating`（insufficient / vague / irrelevant）进入待复核统计，不阻塞使用。
- 助手结果评价后，负向评分显示「去 AI 质量复核 →」；`EvaluationLab` 显示「待复核差评 N」并在最近记录中提供「标记已复核 / 已复核」切换（`setAgentFeedbackReviewed`）。
- 差评复核状态随 `corollary:agent-feedback` 与 JSON 导出保留；不上传。当前是本地复核队列，不自动编写新的黄金断言。

### 5. 叙事与命名统一

- 首页主文案改为 `从证据到 AI 功能，一条工作流做完`，新增四阶段工作流区（同一项目证据袋、下一步、回到发现），页脚流程改为 4 阶段 + 指南 + 案例。
- 指南从 7 步扩为 9 步，新增「写 AI 功能 PRD」「看 AI 质量，再回到下一轮」，顶部导航包含 PRD 与 AI 质量。
- 案例页核心流程改为 6 步统一工作流，新增真实 AI 评测章节（7/8 → 规则修正 → 8/8、CORS、限制）；FAQ 增加「AI 评测真的调用模型吗」，已知限制补充真实运行范围。
- 阶段、决策简报页顶栏、指南导航、工作台提示、移动端简报入口统一称「决策简报」；助手报告模式标签改为「简报协作」。
- 删除工作台顶栏重复的「报告 N」链接、决策简报页返回工作台链接、评测/PRD 顶栏的重复工作台跳转；证据袋计数保留在共享工作流栏，`#/report` 路由不变。

## Verification

- 真实模型：Zhipu `glm-4-flash`，第一轮 7/8（保留失败），规则修正后复测 8/8；原始 JSON 在 `docs/eval/`。
- 模型通道防护：QA 用模拟网络失败跑模型评测，结果为 0/8、8 个 `fallbackReason:error`、每题 channel 检查失败；导出 JSON 不含 Key。
- 助手质量条、负向评分、跳转、待复核计数与复核状态由 QA 第 23 段覆盖。
- 首页/指南/案例叙事由 QA 第 24 段覆盖（1440 与 390 的首页无横向溢出）。
- 原有离线 QA 全部继续运行；外部请求仍为 0（真实模型在独立 Edge 浏览器运行，不参与离线 QA）。

## Consequences

- 正面：模型成绩现在可以区分「真实完成」「规则回退」「请求失败」；真实失败和修正过程可作为 AI 产品经理的评测证据；质量状态出现在助手日常路径。
- 代价：智谱真实模型调用需要本地预览服务器或 Vite 代理；`pnpm build` 的单个离线文件直接打开时智谱直连仍会被 CORS 拦截，规则基线不受影响。本次只验证了一个中文、小型合成数据集上的 `glm-4-flash`，未记录 Token 用量，也未做重复运行或其他 Provider 的真实对比。
