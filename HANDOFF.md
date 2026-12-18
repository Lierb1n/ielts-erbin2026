# 项目交接摘要（HANDOFF · 15行内速览）

- **在线站点**：`https://lierb1n.github.io/ielts-erbin2026/`（`main`：`3a83e2e` / `workspace`：`937916f`）
- **核心词库规模**：895 词（含 `2026-12-18` 口语 L2 48 词、`2026-12-16` 38 词、`2026-12-15` 101 词、`2026-12-14` 140 词）
- **最近完成**：
  1. 飞书知识库写入 `口语 L2：自主陈述类问题及串题（Part 2 答题及备考策略）`（顶部放高频词汇与 3 个 2×2 四宫格结构），并补全 `听力 / 口语 / 阅读 / 写作` 4 个科目主页「重中之重」速览。
  2. 将今日口语 L2 核心词与搭配 48 条录入单词本（`data/vocab-2026-12-18.js` + `data/ipa-dict.js`），完成 140 条神经网络发音合成及线上部署。
- **常用命令（先读本文件，不用全仓扫描）**：
  - 本地自检：`node ielts7_handbook\src\verify-web.mjs`
  - 发版上线：`ielts7_handbook\deploy-web.ps1`
  - 双电脑同步：`node ielts7_handbook\src\sync-workspace.mjs --push "<说明>"`
