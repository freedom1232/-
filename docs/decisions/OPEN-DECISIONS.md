# OPEN-DECISIONS · 悬而未决登记册

> 只追加 + 就地关闭（OPEN → RESOLVED，补 Resolution）。每次开始新一轮迭代前先看这里。

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status |
|------|--------|-----------|---------------------|-----------------|------------|---------------|--------|
| 2026-12-20 | Phase 0 · v0.2 | 下一版先 A 打磨还是直接上 Agent 能力 | 演示必须离线可用、确定性可复现 | 用户已定：先 0.2.0 打磨版，再 0.3.0 Agent 版 | — | 已由用户拍板 | RESOLVED (2026-12-20 → 路线：A → B) |
| 2026-12-20 | Phase 0 · v0.2 | 新版发布是否覆盖 0.1.0 线上链接 | 面试演示需要稳定可回退的旧版 | 保留 0.1.0 链接，另发新版链接 | 部署时确定新 domainPrefix | 0.2.0 发布时 | OPEN (waiting-on-external-condition) |
| 2026-12-20 | Phase 0 · v0.3 | 0.3.0 Agent 版是否接真实 LLM、接哪家、Key 怎么给 | 无 Key/断网时演示不能失效 | 原生 fetch 直连 OpenAI 兼容端点；无 Key 自动回退现有确定性引擎；同时评估 MCP server 包装 | 用户确认 provider 与 Key 策略 | 0.2.0 交付后立项时 | OPEN (design-decision-to-evaluate) |
| 2026-12-20 | Phase 0 · v0.2 | 异常判定是否增加「灵敏度」档位、默认档是否改变现有口径 | 现有 QA 断言与 0.1.0 输出需可对照 | 默认档 = 现状行为；只在新增档位里加阈值过滤 | 0.2.0 盘点结论 | 0.2.0 范围锁定时 | OPEN (design-decision-to-evaluate) |
