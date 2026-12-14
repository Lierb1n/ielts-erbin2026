# 项目交接摘要（HANDOFF · 15行内速览）

- **在线站点**：`https://lierb1n.github.io/ielts-erbin2026/`（`main`：`0d77355` / `workspace`：`62be631`）
- **核心词库规模**：704 词（含 `2026-12-14` `12.14 NEW WORDS` 99 词 + 写作连接词 28 词 + `C13T1P1` 紫色词 13 词）
- **最近完成**：
  1. 新增 `2026-12-14` 词库（`data/vocab-2026-12-14.js`，共 140 词）并补齐 `ipa-dict.js`、`vocab-meaning-enrich.js` 及英式 Studio Neural 语音。
  2. 打通飞书团队官方 API（`ielts7_handbook/src/feishu-api.mjs` + `--pull-new` 自动抓取 `words` 与 `listening` 紫色生词），并完成全套知识库原生排版与手机端重构。
- **常用命令（先读本文件，不用全仓扫描）**：
  - 本地自检：`node ielts7_handbook\src\verify-web.mjs`
  - 发版上线：`ielts7_handbook\deploy-web.ps1`
  - 双电脑同步：`node ielts7_handbook\src\sync-workspace.mjs --push "<说明>"`
