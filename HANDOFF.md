# 项目交接摘要（HANDOFF · 15行内速览）

- **在线站点**：`https://lierb1n.github.io/ielts-erbin2026/`（`main` / `workspace` 待 deploy-web 更新）
- **核心词库规模**：895 词（含 `2026-12-18` 口语 L2 48 词、`2026-12-16` 38 词、`2026-12-15` 101 词、`2026-12-14` 140 词）
- **最近完成**：
  1. 优化训练台复习体验（`build-trainer-html.mjs` + `sync-client.mjs`，`reviewPrefsV2` 一次性迁移）：答对后默认手动切下一题（`autoNextOnRight: false`）、默认关闭时态/复数变形考核（`inflectEnabled: false`，开启后抽查率降为 20%）、默认新旧比调为 **1:3**（`dailyReviewRatio: 3`），并在到期复习卡片显示遗忘曲线阶梯（`Lv.X → 答对后 Y 天再复习`）。
  2. 飞书写入 `口语 L2`（顶部高频词 + 3 个 2×2 四宫格）及 4 个科目主页「重中之重」，同步 48 词进单词本与音频库。
- **常用命令（先读本文件，不用全仓扫描）**：
  - 本地自检：`node ielts7_handbook\src\verify-web.mjs`
  - 发版上线：`ielts7_handbook\deploy-web.ps1`
  - 双电脑同步：`node ielts7_handbook\src\sync-workspace.mjs --push "<说明>"`
