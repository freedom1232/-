# ADR-002: 异常判定门槛三档（标准 5pp / 严格 10pp / 只看重大 20pp）

- **Status**: Accepted (2026-12-20)
- **关联**: ADR-001、CHANGELOG 0.2.0、`docs/decisions/OPEN-DECISIONS.md`

## Background

0.1.0 的异常洞察只取「偏离 12 周中位数最大的那一周」，没有任何门槛：哪怕最大偏离只有 0.3 个百分点，也会被标成「有一周打破了规律」。这既误导用户，也让「异常」这个口径不可解释。0.2.0 需要把门槛显式化、可调、可复现，并写进报告方法段与审计面板。

## Decision

- 类型 `AnomalySensitivity = 'standard' | 'strict' | 'major'`，门槛单调递增：
  - `standard` 5pp（默认）
  - `strict` 10pp
  - `major` 20pp
- 判定：`|该周阅读率 − 完整历史周阅读率中位数| ≥ thresholdPp` 才算异常周。
- 未达门槛时异常洞察仍返回「最接近的一周 + 最大偏离 + 门槛」，标题改为「按「X」门槛，没有一周打破规律」，不隐藏数据。
- 默认档带显式 5pp 门槛：样例表最大偏离 17.3pp，五类洞察输出与 0.1.0 完全一致；偏离 <5pp 的上传表不再误报异常周。
- 样本 + 默认窗口 + 全选时的 canonical 短路（`generateInsights` / `buildAnalysis` / `buildReportCopyWithAdopted`）只在 `anomalySensitivity === 'standard'` 时生效，避免绕过门槛。
- 持久化：`SavedSession` 版本不变；旧会话缺 `anomalySensitivity` 时回落 `'standard'`，非法值整条请求判无效。

## Consequences

- 正面：口径可解释、可调、可复现；门槛在 UI、审计面板、工作台、报告方法段全部可见。
- 负面：`Analysis` / `AnalysisRequest` 各多一个字段；3 处 canonical 短路需要档位判断；后续新增洞察若想走 canonical 路径需沿用同一约定。
