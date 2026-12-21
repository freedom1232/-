# ADR-010: 差评 → 人工确认预期 → 可执行回归用例

- **Status**: Accepted (2026-12-21)
- **关联**: ADR-007、ADR-009、`src/lib/eval-lab.ts`、`src/components/EvaluationLab.tsx`

## Background

ADR-009 把差评接入了 AI 质量页的待复核队列，但复核只到「标记已复核」为止。用户要的是把差评真正转成下一轮评测的回归用例。

一个负向评分只代表“用户对结果不满意”，不代表“正确答案是什么”。如果直接把差评原样变成断言，最容易得到两条坏用例：断言只描述坏答案、或没有任何明确预期而永远通过。因此必须先经人工确认，再进入可执行评测。

## Decision

### 1. 人工确认的回归编辑器

- 差评列表中的负向 rating（insufficient / vague / irrelevant）有「转为回归用例」。已关联的差评显示「已转回归」，并保留原「标记已复核」。
- 打开编辑器时带入模式、原评分、回答摘要；如果评分事件记录了 `sourcePrompt`（助手当时的用户问题或结构化模式指令），也一并带入。
- 必填/可编辑项：
  - 标题（必填）
  - 要重放的输入/指令（ask 与 report 模式必须填写；suggest / review / plan 可留空，代表默认运行）
  - 期望工具（六个只读工具复选）
  - 必须包含的事实/关键数字（逗号分隔，可空）
  - suggest / review / plan 的最少/最多卡片数
  - review 的 verdict 要求
  - report 的要求改动类型（title / standfirst / add / remove）
- 保存前至少需要一条明确预期（工具、事实、卡片范围、verdict 或改动类型），否则报错并不保存。数字必须为正整数，min 不得大于 max。
- 保存后把来源差评标为已复核；状态和关联不写回差评体，而从自定义用例的 `sourceFeedbackId` 派生，所以删除用例后仍未关联的差评可重新转换。

### 2. 数据模型与存储

- `EvalCustomCase`：id、title、mode、prompt、expectTools、mustContain、mustNotContain、minCards、maxCards、requireVerdict、requireChangeKind、sourceFeedbackId、sourceRating、sourceDetail、createdAt、enabled。
- 保存在 `localStorage['corollary:eval-custom-cases']`，最多 40 条；加载时校验模式、工具名和字段类型，损坏条目忽略。
- CRUD：`createCustomEvalCase`、`setCustomEvalCaseEnabled`、`deleteCustomEvalCase`、`loadCustomEvalCases`、`exportCustomEvalCases`、`customCaseToEvalCase`。
- 不自动改提示词、不改 PRD、不改数据、不改模型；只改变下一轮评测运行什么任务。

### 3. 与现有黄金任务同一套运行/评分

- `runEvalSuite` 增加 `extraCases`；顺序是内置 8 题在前，启用的自定义回归在后。
- 自定义用例经 `customCaseToEvalCase` 转成普通 `EvalCase`，复用所有现有检查：工具、schema/cards/verdict、mustContain、report change kind、模型 channel 与实际回退。
- `EvalCaseResult` 增加可选 `sourceFeedbackId`；页面的结果行显示「来自差评回归」徽标，运行 JSON 带来源；运行总数、通过率、进度动态变化。
- QA 实测：一条来自 `suggest · 证据不足` 的用例，期望 `list_findings` 且至少 2 张卡，下一次规则基线运行显示 9 题、9/9；停用后下一次 8 题、8/8；删除后回归列表清空、反馈重新显示「转为回归用例」。

### 4. 验证与边界

- 当前自定义用例固定在内置合成黄金样本上重跑（与内置 8 题同一份数据/窗口），这样不依赖用户上传数据、结果可重复；编辑器内明确说明。
- 第一轮可能通过也可能失败，不强制判失败；通过表示当前规则/模型满足人工预期，失败是真实回归信号。
- 未实现：对话式改写用例、多步骤脚本断言、自动产生期望、把失败自动写入代码。它们超出本次“差评转回归用例”的最小闭环。
- QA 覆盖：编辑器预填、无预期拒绝保存、保存并关联、刷新持久化、规则基线与模型评测都可跑（模型路径共用 runEvalSuite）、启用/停用、删除、导出、手机宽度无横向溢出。
