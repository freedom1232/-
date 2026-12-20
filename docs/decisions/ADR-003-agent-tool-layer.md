# ADR-003: Agent 版 · 页面内只读工具层与助手抽屉

- **Status**: Accepted (2026-12-20)
- **关联**: ADR-001、ADR-002、CHANGELOG 0.3.0、`docs/decisions/OPEN-DECISIONS.md`

## Background

0.3.0 要让用户「直接问一句」。约束有四条：演示必须离线可用、默认流程零外部请求；分析结果必须确定性、可复现；不引入后端与账号；模型可能编数字。用户已拍板三项范围：入口 1A（右侧滑出抽屉，从工作台和报告打开，不开新路由）、能力边界 2A（只读）、发布 3A（覆盖 0.2.0 链接，由 team-lead 执行）。

## Decision

### 1. 只读工具层（`src/lib/tools.ts`）

- 六个工具，全部只读页面已有的分析结果，不写数据、不改 `adopted`、不改报告、不触发保存：
  - `get_dataset_summary`（无参）→ `analysis.meta` 的范围与维度
  - `get_period_totals`（可选 `windowId`）→ `periods.recent / previous` 与 `delta`
  - `breakdown_by`（`dimension` 必填；`metric` 默认 `leads`）→ `by_content / by_channel / by_topic`；`reads` / `impressions` 复用 `analysis.ts` 的 `groupTotals`（新增导出 `buildBreakdown`），同一窗口、同一 `GroupRow` 结构
  - `find_anomaly`（可选 `sensitivity`）→ `analysis.anomaly`（用 `ctx.build({ sensitivity })` 重算）
  - `list_findings`（可选 `skill`）→ `analysis.insights` 现有字段
  - `explain_metric`（`metric` 必填）→ 定义与公式对齐 `InsightAudit.tsx` / `buildMethod` 口径，数值取 `periods` 与 `delta`
- 契约：`ToolDefinition { name, description, inputSchema }`，`inputSchema` 是 JSON Schema 子集（`type: 'object'`、`properties`、`required`、`additionalProperties: false`、`enum`）。它可直接作为 OpenAI Chat Completions 的 `tools[].function.parameters`，也符合 MCP 工具声明的形状；0.3.1 的 MCP stdio server 复用同一 `toolDefinitions` 与 `runTool`，不重写契约。
- `runTool(name, args, ctx)` 永不抛异常：未知工具、未知参数、非法枚举、缺少必填项都返回 `{ ok: false, error, receipt }`；每次调用（成功或失败）都产出 `ToolReceipt { tool, args, summary }`，抽屉的「依据 · N 条」直接展示它。
- `ToolContext.build` 只做纯计算（`buildAnalysis` + `resolveWindowId`），不读写页面状态与存储。

### 2. 规则回退（`src/lib/rule-agent.ts`）

- `answerWithRules(question, ctx)` 是确定性的：中英关键词做意图路由（异常 / 拆分 / 发现 / 指标 / 概况），同问题同输入永远同答案。
- 意图 → 工具：异常 → `find_anomaly`（句中提「严格 / 10」或「只看重大 / 20」时传对应灵敏度）；渠道 / 内容类型 / 话题 / 结构 → `breakdown_by`；结论 / 发现 / 值得写 → `list_findings`；指标名 → `explain_metric`；概况 / 总结 → `get_dataset_summary` + `get_period_totals`；匹配不到 → 概况 + 发现列表，并在结尾列出可问问题。
- `suggestedQuestions(lang)` 提供 4 条中英示例问题，也是抽屉空态的 chips。

### 3. 模型接入（`src/lib/agent.ts`）

- 通用 OpenAI 兼容 `POST {baseUrl}/chat/completions`，原生 `fetch`，不新增依赖，不经任何后端代理。
- 预设 6 个服务商：智谱 `glm-4-flash`、Google Gemini `gemini-2.5-flash`、Groq `llama-3.3-70b-versatile`、OpenRouter `meta-llama/llama-3.3-70b-instruct:free`、Ollama `qwen2.5:7b`（`keyRequired: false`）、自定义。预设只是默认值，Base URL 与模型可编辑；切换服务商只回填这两个字段，不覆盖已填 Key。
- 请求体：`{ model, messages, tools, tool_choice: 'auto', temperature: 0.2 }`；最多 4 轮 tool-call，`runTool` 的结果以 `{ role: 'tool', content: JSON.stringify({ text, data }) }` 回传；最终取 `choices[0].message.content`，为空视为 `bad-response`。历史只带最近 6 条文本；超时 25s（`AbortController`，与外部 `signal` 合并）。
- 失败策略：`keyRequired && !apiKey` 直接走规则模式（`fallbackReason: 'no-key'`）；`http / network / timeout / bad-response` 一律 catch 后回落规则模式（`fallbackReason: 'error'`，附 `fallbackDetail` 供抽屉显示原因）；仅调用方主动取消原样抛 `AgentError('aborted')`。
- System prompt 固定四条：只用工具数据、不编造或估算数字、带单位与门槛、用界面语言回答；并声明只读。

### 4. Key 存储与风险

- Key 只存 `localStorage['corollary:agent-settings']`（`{ provider, baseUrl, model, apiKey }`）；读取时校验字段，非法或缺失回落默认（智谱、无 Key）。不写入 IndexedDB 会话，不进入报告、导出或任何日志；「清除 Key」会把 `apiKey` 置空并回写。
- 已知风险：`localStorage` 是明文，本机共用设备或 XSS 可读取；因此设置区写明「只保存在本机浏览器，不会上传到任何服务器」，建议用限额 Key，并支持随时清除。演示默认无 Key。

### 5. CORS 限制

- 浏览器直连要求服务商开放跨域；智谱、Gemini（OpenAI 兼容层）、Groq、OpenRouter 与本地 Ollama（需允许 `OLLAMA_ORIGINS`）可直连；不开放 CORS 的端点会以 `network` 失败并自动回落规则模式，抽屉在回答下标注原因。企业内网端点需要自备允许 CORS 的网关。

### 6. 范围外（留 0.3.1）

- MCP stdio server、流式输出、长期记忆、自动改写报告、后端代理。

## Consequences

- 正面：默认路径完全离线、零外部请求（QA 断言 `external requests none`）；模型只做编排与措辞，数字必须来自工具返回；工具 schema 可直接包装成 MCP server；`analysis.ts` 算法与既有输出未改变（仅新增导出的 `buildBreakdown`，复用 `groupTotals`）。
- 负面：浏览器直连受 CORS 与 Key 暴露面约束；规则模式只覆盖中英关键词意图，长尾问题会落到「数据概况 + 可问问题」；包体增加约 58 KB（`dist/index.html` 2,202.14 kB → 2,260.6 kB，gzip 931.22 kB → 946.3 kB）。
