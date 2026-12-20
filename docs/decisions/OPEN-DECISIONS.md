# OPEN-DECISIONS · 悬而未决登记册

> 只追加 + 就地关闭（OPEN → RESOLVED，补 Resolution）。每次开始新一轮迭代前先看这里。

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|------|--------|-----------|---------------------|-----------------|------------|---------------|--------|
| 2026-12-20 | Phase 0 · v0.2 | 下一版先 A 打磨还是直接上 Agent 能力 | 演示必须离线可用、确定性可复现 | 用户已定：先 0.2.0 打磨版，再 0.3.0 Agent 版 | — | 已由用户拍板 | RESOLVED (2026-12-20 → 路线：A → B) |
| 2026-12-20 | Phase 0 · v0.2 | 新版发布是否覆盖 0.1.0 线上链接 | 评审需要稳定可回退的旧版 | 保留 0.1.0 链接，新版以独立发布目录另建应用（domainPrefix `corollary-mingxi-v02`） | — | 2026-12-20 已发布 | RESOLVED → 0.1.0 链接保留，0.2.0 新链接见 README |
| 2026-12-20 | Phase 0 · v0.3 | 0.3.0 Agent 版是否接真实 LLM、接哪家、Key 怎么给 | 无 Key/断网时演示不能失效 | 原生 fetch 直连 OpenAI 兼容端点；无 Key 自动回退现有确定性引擎；同时评估 MCP server 包装 | — | 用户拍板：1A 抽屉（不开新路由）、2A 只读、3A 覆盖 0.2.0 链接 | RESOLVED (2026-12-20) → 通用 OpenAI 兼容 `/chat/completions` + function calling；预设智谱 GLM-4-Flash 等 6 项；无 Key / 失败自动回退确定性规则模式；Key 仅存本机 localStorage；MCP stdio server 留 0.3.1；见 ADR-003 |
| 2026-12-20 | Phase 0 · v0.2 | 异常判定是否增加「灵敏度」档位、默认档是否改变现有口径 | 现有 QA 断言与 0.1.0 输出需可对照 | 三档单调门槛：标准 5pp / 严格 10pp / 只看重大 20pp；默认标准档带显式 5pp 门槛 | — | 0.2.0 已实现并过门禁 | RESOLVED → 见 ADR-002；样例输出与 0.1.0 一致，偏离 <5pp 的上传表不再误报 |
| 2026-12-20 | Phase 0 · v0.3 | react-bits 是否引入、以何形式（npm 包 / 源码移植 / B 档或全量） | 不新增 npm 依赖；Token 化、无 emoji、reduce-motion 与打印降级 | 用户已选 B 档 9 组件；源码移植到 `src/components/bits/`，去 motion/@gsap/react/@hugeicons，颜色走 Token | — | 用户拍板并入 0.3.0 同一次发布 | RESOLVED (2026-12-20) → 引入 B 档 9 组件（BlurText / SplitText / CountUp / SpotlightCard / AnimatedList / ScrollReveal / Magnet / GlassSurface / RotatingText），源码移植、未新增 npm 依赖；GlassSurface 仅保留 SVG 引擎（reduce 回落 `.glass`），AnimatedList 仅用入场引擎包住现有列表；见 ADR-004 |
