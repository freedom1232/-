# Changelog

本文件记录 Corollary / 明析 每个发布版本的变更。版本号遵循 `MAJOR.MINOR.PATCH`：
演示版以 `0.x` 迭代，每个 `0.x.0` 只有一个主题，补丁只修缺陷不扩范围。

## [0.2.0] — 打磨版（进行中）

主题：不扩产品形态，只补可靠性与口径。范围在 0.2.0 盘点后锁定。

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
