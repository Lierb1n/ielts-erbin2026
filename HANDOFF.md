# 项目交接摘要（HANDOFF · 15行内速览）

- **在线站点**：`https://lierb1n.github.io/ielts-erbin2026/`（`main`：`0d77355` / `workspace`：`62be631`）
- **核心词库规模**：691 词（含 `2026-12-14` `12.14 NEW WORDS` 99 词 + 写作连接词/开头词 28 词、`2026-12-13` 19 词、`2026-12-12` 49 词）
- **最近完成**：
  1. 新增 `2026-12-14` 词库（`data/vocab-2026-12-14.js`，共 127 词）并补齐 `ipa-dict.js`、`vocab-meaning-enrich.js` 及 362 条英式 Studio Neural 语音。
  2. 修复写作「100句翻译」AI 检查与训练台「快速认词」卡片展示，新增 `verify-web.mjs` 本地自检脚本。
  3. 更新 `AGENTS.md` 飞书云文档原生富文本与手机端适配规范，并重排飞书写作笔记、`words` 及 `听力精听` 手机端排版。
- **常用命令（先读本文件，不用全仓扫描）**：
  - 本地自检：`node ielts7_handbook\src\verify-web.mjs`
  - 发版上线：`ielts7_handbook\deploy-web.ps1`
  - 双电脑同步：`node ielts7_handbook\src\sync-workspace.mjs --push "<说明>"`
