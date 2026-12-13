# 项目交接摘要（HANDOFF · 15行内速览）

- **在线站点**：`https://lierb1n.github.io/ielts-erbin2026/`（`main`：`5acb5b4` / `workspace`：`7c67579`）
- **核心词库规模**：565 词（含 `2026-12-12` words.docx 49 词、`2026-12-13` 星期与月份 19 词）
- **最近完成**：
  1. 修复写作「100句翻译」AI 检查：提高 `max_tokens`（2048→2800 自动重试）、改「检查本批」为顺序请求 + 35s 超时 + 清理旧报错。
  2. 优化训练台「快速认词」卡片：展开后直接显示 `🔄 反义词`（含音标/释义/`🔊` 朗读）及 `🔀 关联对比`。
  3. 新增 `ielts7_handbook/src/verify-web.mjs` 本地自检脚本与 `.agents/skills/ielts-safe-deploy/SKILL.md`（含全局同类审查规则）。
  4. 全词库 565 词已完成柯林斯高阶标准释义校准（`vocab-meaning-enrich.js`），短文/作业点词即查已切柯林斯风格并附柯林斯/剑桥外链。
- **常用命令（先读本文件，不用全仓扫描）**：
  - 本地自检：`node ielts7_handbook\src\verify-web.mjs`
  - 发版上线：`ielts7_handbook\deploy-web.ps1`
  - 双电脑同步：`node ielts7_handbook\src\sync-workspace.mjs --pull` / `--push "<说明>"`
