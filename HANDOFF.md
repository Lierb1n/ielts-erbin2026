# 项目交接摘要（HANDOFF · 15行内速览）

- **在线站点**：`https://lierb1n.github.io/ielts-erbin2026/`（`main` / `workspace` 待 deploy-web 更新）
- **核心词库规模**：932 词（含 `2026-12-19` 阅读 L2 37 词、`2026-12-18` 口语 L2 48 词、`2026-12-16` 38 词、`2026-12-15` 101 词、`2026-12-14` 140 词）
- **最近完成**：
  1. 飞书写入 `阅读 L2：高频逻辑关系讲解`（原生双列四宫格 + 手写/电子笔记速记 + 四大逻辑精选真题），并同步更新 `📖 阅读（Reading）` 主页重中之重。
  2. 录入阅读 L2 核心词汇与短语 37 条（`data/vocab-2026-12-19.js` + `data/ipa-dict.js`），并准备合成增量音频部署上线。
- **常用命令（先读本文件，不用全仓扫描）**：
  - 本地自检：`node ielts7_handbook\src\verify-web.mjs`
  - 发版上线：`ielts7_handbook\deploy-web.ps1`
  - 双电脑同步：`node ielts7_handbook\src\sync-workspace.mjs --push "<说明>"`
