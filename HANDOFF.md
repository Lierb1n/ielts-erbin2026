# 项目交接摘要（HANDOFF · 15行内速览）

- **在线站点**：`https://lierb1n.github.io/ielts-erbin2026/`（`main`：`0d77355` / `workspace`：`62be631`）
- **核心词库规模**：791 词（含 `2026-12-15` `C8T1P1` 转入 87 词、`2026-12-14` 140 词、`2026-12-13` 19 词、`2026-12-12` 49 词）
- **最近完成**：
  1. 从阅读生词本（`C8T1P1`）转入 87 个雅思与日常核心词至主生词本未学（`data/vocab-2026-12-15.js`），并从云端 `readingVocab` 移出防重复。
  2. 打通飞书团队官方 API（`ielts7_handbook/src/feishu-api.mjs` + `--pull-new` 自动抓取 `words` 与 `listening` 紫色生词），并完成全套知识库原生排版与手机端重构。
- **常用命令（先读本文件，不用全仓扫描）**：
  - 本地自检：`node ielts7_handbook\src\verify-web.mjs`
  - 发版上线：`ielts7_handbook\deploy-web.ps1`
  - 双电脑同步：`node ielts7_handbook\src\sync-workspace.mjs --push "<说明>"`
