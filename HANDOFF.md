# 项目交接摘要（HANDOFF · 15行内速览）

- **在线站点**：`https://lierb1n.github.io/ielts-erbin2026/`（`main` / `workspace` 待 deploy-web 更新）
- **核心词库规模**：895 词（含 `2026-12-18` 口语 L2 48 词、`2026-12-16` 38 词、`2026-12-15` 101 词、`2026-12-14` 140 词）
- **最近完成**：
  1. 修复训练台四大体验问题（`build-trainer-html.mjs`）：后台云同步锁定活跃答题批次与详解卡防踢出/防偷跳；揭晓后按 `Enter` 无视残留按钮/禁用框焦点直接切题；切词播音增加 Web Audio 静音预热与 `loadeddata` 归零防吃开头并预加载下一词；隐藏答题顶部大进度栏并将 `⚙️/📋` 移入卡片右上角。
  2. 飞书 `口语 L2` 三张 2×2 四宫格升级为原生双列分栏卡片（PC 满宽四宫格、iPhone 竖屏零横滑）。
- **常用命令（先读本文件，不用全仓扫描）**：
  - 本地自检：`node ielts7_handbook\src\verify-web.mjs`
  - 发版上线：`ielts7_handbook\deploy-web.ps1`
  - 双电脑同步：`node ielts7_handbook\src\sync-workspace.mjs --push "<说明>"`
