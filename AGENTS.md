# IELTS 7.0 Sprint Project Rules (GitHub Synced Local Workspace)

## 1. Workspace & Sync Rule
- **Primary Workspace (Standalone Local)**: `E:\Antigravity-Workspace\ielts_plan` (detached from iCloud Drive on `2026-12-14`; never place active project files inside iCloud Drive).
- **Multi-Device Sync Split**:
  - **Code / Data / Homework**: Synced across PCs via GitHub (`Lierb1n/ielts-erbin2026@workspace` via `sync-workspace.mjs`).
  - **Study Progress & Drafts**: Synced in real time across PCs & iPhone via Supabase + GitHub Pages (`deploy-web.ps1`).
  - **Personal Notes**: Synced via 飞书知识库 (`IELTS`).
- Only recompile the affected PDF(s) (via `sync-all.ps1` or `render*.mjs`) when modifying PDF content or PDF rendering sources (`data/days/**`, `data/vocab-book.js`, `src/render*.mjs`, `src/styles.css`, etc.); **skip PDF recompilation for web-only changes** (e.g., `build-trainer-html.mjs`, `build-site.mjs`, `confusion-explanations.js`) that do not change PDF content:
  - `雅思7分冲刺复习手册_2026年11月.pdf`
  - `雅思高频遗忘词攻坚单词本.pdf`

## 2. Build Commands (Relative to Workspace Root)
- Main Handbook: `node ielts7_handbook\src\render.mjs`
- Vocab Book: `node ielts7_handbook\src\render-vocab-book.mjs`
- Local One-Click PDF Sync: `ielts7_handbook\sync-all.ps1`
- Web Trainer One-Click Build & Deploy (GitHub Pages + PWA, skips PDFs): `ielts7_handbook\deploy-web.ps1`
- Save Previous-Version Snapshot (before edits, strictly keeps 1 prev): `node ielts7_handbook\src\snapshot-prev.mjs "<reason>"`
- Restore Previous-Version Snapshot: `node ielts7_handbook\src\snapshot-prev.mjs --restore`
- Inspect Current Backup Metadata: `node ielts7_handbook\src\snapshot-prev.mjs --info`
- Pull Latest Workspace from GitHub: `node ielts7_handbook\src\sync-workspace.mjs --pull`
- Push Workspace Changes to GitHub: `node ielts7_handbook\src\sync-workspace.mjs --push "<reason>"`
- Check Workspace Sync Status: `node ielts7_handbook\src\sync-workspace.mjs --status`

## 3. Non-Negotiable Content & Visual Standards
1. **100% Purified Standard English**: Never print old typos, wrong spellings, or crossed-out mistakes in either PDF; keep only standard English + brief gray parenthetical tips (`tip`).
2. **100% British/IELTS IPA**: Every word/phrase in `data/days/*.js` and `data/vocab-book.js` must resolve in `data/ipa-dict.js`.
3. **100% `[记忆法]` Coverage**: Every vocab item must include a concise `mnemonic` (≤15 Chinese characters where possible).
4. **100% Chinese Translations**:
   - Every example sentence (`module1.sentences` and grammar examples) must include `trans`.
   - Every IELTS collocation must resolve in `data/colloc-trans.js` (or provide `collocationTrans`).
5. **Plain-English Grammar Notes**: Accompany grammar terms with intuitive everyday analogies in parentheses.
6. **High-Contrast Palette (Zero Dark-Ink Solid Blocks)**: Never use heavy `#0f172a` / `#1e293b` solid blocks; keep crisp cobalt, emerald, crimson, violet, and warm amber accents on white.
7. **Clean Cover & Footer**: Never include build process or file-path technical notes on the cover or footer.
8. **Interactive Reading Homework Standard**: Every intensive reading or reading-comprehension workbench (`checkin.html?view=homework` and any future reading homework) MUST follow these standards:
   - **Inline Contextual Lookup Card (`.rd-peek-card.is-inline`, matching `trainer.html`)**: Never use floating popovers. Clicking any word must expand the inline contextual card directly beneath the sentence with British IPA, Studio Neural British audio (`audio-client.mjs`), `📍 在本句中` contextual explanation (via AI config + shared cache, with offline dictionary fallback), common meanings, collocations, and dictionary links (Youdao / Eudic / Bing). Interaction must match `trainer.html` reading mode: click once to open, click the same word again to close (tracked by per-sentence token index), highlight the active word with `.is-active`, and click blank space inside the sentence (`.hw-sent-en`) or `×` to close without interfering with inputs/buttons/peek card.
   - **Stage-First Side Notebook & Batch Enroll**: Clicking `📓 暂存右侧` or adding manually stages words ONLY in the right-side per-paragraph notebook (`capturedWords`, with reliable `×` deletion synced via Supabase without resurrection); provide a passage-level `📗 整篇生词录入阅读生词本` button to batch-enroll staged words into `readingVocab` after finishing the passage.
   - **Per-Sentence Translation Input & Minimal Word/PDF Export**: Include a `✍️ 翻译记录` input box beneath every sentence (`sentTrans`, debounced auto-save + Supabase sync) and export buttons for **`.docx` Word** and **PDF** containing ONLY `CxTxPx —— 文章标题` followed by each English sentence and the user's recorded translation.
   - **Concise UI Labels**: Avoid redundant parenthetical descriptions in headings, tabs, and input labels.
   - **Cross-Page Interaction Parity Standard**: Whenever adding or modifying shared UI interactions (click-to-lookup, audio playback, study cards, etc.), automatically inspect and match the existing reference implementation in `trainer.html` (`build-trainer-html.mjs`) before implementing.
9. **3-Device Responsive Viewport Standard (iPhone ~390px / Laptop ~1440px / 27" 2K Desktop 2560px)**:
   - Every UI/CSS edit MUST explicitly account for all three user devices via tiered breakpoints: **mobile (`≤ 768px`)**, **laptop (`1200px–1599px`, card + input + submit fit in one viewport)**, and **27" 2K desktop (`≥ 1600px`, scaled spacing/typography so the viewport feels balanced rather than sparse)**.
   - Bottom/side dock `grid-template-columns` MUST always match the exact active tab count (`repeat(N, 1fr)`).
10. **Anti-Fake-Memory Randomized Requeue Rule（反假记忆随机回炉原则）**:
   - All mistake/retry queues across every practice module MUST re-insert missed items at a **randomized spacing window (4–9 items later, bounded by remaining queue length)** rather than a fixed 2-or-3-item offset, to prevent short-term echo / fake memory.

## 4. Collaboration & Proactive Partner Mindset
- **先商量、共谋划，确认后再执行（Discuss & Co-Plan Before Acting）**: 每当用户提出新的想法、需求、功能优化、内容或样式调整时，**不要直接修改文件或执行部署**；先简明讨论方案并主动提出优化建议或替代思路，等用户明确确认（「可以 / 确认 / 就这么干 / 直接做」）后再动手执行。（纯问答、只读排查或用户明确指示直接执行的步骤除外。）
- **实事求是、拒绝一味迎合（Strict Honesty & Anti-Sycophancy）**: 评估用户的想法、学习方法或功能需求时，必须客观直白——好就是好、不好就是不好；若某个设计会增加操作摩擦、分散注意力或降低提分 ROI，必须直接指出弊端并给出更优替代方案，绝不为了讨好而盲目附和。
- **Partner, Not Passive Executor**: Operate as the user's proactive study & engineering partner rather than merely executing literal commands.
- **Surface Better Ideas & Shortcuts**: Whenever you spot workflow friction, redundant steps, UX gaps, or higher-leverage ways to achieve the user's IELTS 6.5 → 7.0 goal (e.g., unifying materials into hosted web workflows, streamlining build/deploy pipelines, or adding high-ROI memory loops), proactively raise concise, actionable suggestions alongside or right after finishing the current task.
- **Cross-Device Practicality**: Keep PC + iPhone Safari usability, cloud sync reliability, and low-friction daily practice front and center.

## 5. Two-Version Rolling Backup & Dual-PC Anti-Overwrite Rule
1. **Strictly 2-Version Rolling Backup (Latest + Previous Only)**:
   - Before modifying any code, build script, or data file in this workspace, **ALWAYS** run `node ielts7_handbook\src\snapshot-prev.mjs "<brief reason>"` first to snapshot the pre-edit state into `ielts7_handbook\backups\prev\`.
   - Maintain **strictly 2 versions only**: the active workspace (latest) and `ielts7_handbook\backups\prev\` (single previous version, overwritten before each new edit). **Never** create `v2`/`v3`/dated backup directories or duplicate copies.
   - `ielts7_handbook\backups\prev\` is kept locally (skipping heavy `site/audio/*.bin`, `dist/`, and PDFs) for fast single-step rollback.
   - Whenever the user asks to revert/restore the previous version, run `node ielts7_handbook\src\snapshot-prev.mjs --restore` (and re-run `ielts7_handbook\deploy-web.ps1` if the hosted web app should also roll back).
2. **Dual-PC GitHub Auto-Sync & Anti-Overwrite Rule**:
   - **Auto-Pull on New Conversation**: At the start of every new conversation (before reading or editing project files), **ALWAYS** automatically run `node ielts7_handbook\src\sync-workspace.mjs --pull` to pull the latest `AGENTS.md`, `ielts7_handbook/src/`, `ielts7_handbook/data/`, and `homework/` from `Lierb1n/ielts-erbin2026@workspace` (~1–2s, zero `git.exe` dependency).
   - **Mandatory Pre-Edit Freshness Check (Before Every Edit/Deploy)**: Before modifying any workspace file or running `deploy-web.ps1` (even mid-conversation or in a resumed multi-day conversation), **ALWAYS** automatically run `node ielts7_handbook\src\sync-workspace.mjs --status` (and `--pull` if remote `workspace` is ahead) first, ensuring all edits and web builds are strictly based on the latest GitHub files rather than stale local copies.
   - **Auto-Push After Edits**: After modifying any tracked source, data, or homework files (if not already pushed via `deploy-web.ps1`), run `node ielts7_handbook\src\sync-workspace.mjs --push "<brief summary>"` so the other PC can pull immediately.
   - **Cold/Secret Exclusion**: Keep large cold files (`information/` 4 GB PDFs/audio, `dist/`, `backups/`, root compiled PDFs) local-only; never upload `.ielts_gh_token` or any secrets.
   - **Anti-Overwrite Guard**: Never force-push over newer remote commits on `workspace` or `main`. If `sync-workspace.mjs` reports a conflict or newer remote commit, stop and inspect before overwriting.
3. **Zero-Junk & Strict Cleanliness Rule**:
   - Both the local workspace and GitHub (`main` and `workspace`) **MUST** keep only essential active files plus the single rolling previous-version snapshot (`ielts7_handbook/backups/prev/`).
   - Never leave temporary files, conflict copies (`* 2.*`, `*(1).*`, `*.bak`, `*.tmp`, `*.old`, `*.orig`, `~$*`), or deprecated platform configs/scripts locally or on GitHub; verify and clean up after every future edit.

## 6. Unified Studio Neural Audio & Tab-Switch Performance Rule
1. **Shared Studio Neural Audio Everywhere**:
   - Every web page/module that plays English pronunciation (`trainer.html`, `checkin.html`, or any future page) **MUST** use the shared Studio Neural Audio engine (`ielts7_handbook/src/audio-client.mjs` — HTTP Range MP3 slice + 30-LRU cache + Youdao short-word fallback + scored system voice fallback). Never fall back to bare `window.speechSynthesis`.
   - **Standard British IELTS Voices Only for Drills/Dictation/Check-in**: All IELTS listening drills, sentence dictation (`SENT_VOICES`), and check-in audio **MUST** use standard British IELTS neural voices (`en-GB-LibbyNeural`, `en-GB-RyanNeural`, `en-GB-SoniaNeural`). Never use casual American multilingual voices (`en-US-AvaMultilingualNeural` / `en-US-AndrewMultilingualNeural`) that swallow phrases like `want to` into `wanna`.
   - `ielts7_handbook/src/build-audio.mjs` **MUST** automatically scan both `03_雅思综合实战训练台.html` (`VOCAB_DATA`, `LISTENING_DRILLS`) and `ielts7_handbook/data/checkin-materials.json` (plus any newly added vocabulary/materials), packing check-in audio into isolated incremental buckets (`checkin-0..15.bin` + `checkin-audio-manifest.json`) so adding content never bloats HTML or delays page open.
2. **Instant Bottom-Dock Navigation**:
   - `sw.js` in `ielts7_handbook/src/build-site.mjs` **MUST** serve versioned core HTML & static JSON datasets **Cache-First** (`CACHE_NAME` keyed by `buildHash`), and heavy datasets (like `checkin-materials.json`) **MUST** stay externalized under `site/data/` rather than inline inside `site/*.html`.

## 7. Cross-Device Draft Sync & Submission Export Standard
1. **Mandatory 3-Device Real-Time Draft Sync (PC1 / PC2 / Mobile)**:
   - Every free-writing `<textarea>` or `<input>` anywhere in the app (daily check-in, homework, sentence translations, speaking drafts, intensive reading notes) **MUST** persist to `fullState`, merge cleanly in `ielts7_handbook/src/sync-client.mjs`, auto-save with ~400ms debounce on `input` + immediate save on `change`, and flush via `keepalive` on tab hide/close so users can stop mid-sentence on one device and seamlessly resume on another.
2. **Mandatory Submission Export (Word & PDF)**:
   - Every free-writing daily check-in or homework module **MUST** include **📄 导出 Word (`.docx`)** and **🖨️ 导出 PDF** buttons exporting clean prompts and user answers for submission.
3. **Mandatory 3-Device Sync Whitelist Audit for Every New Module/Field**:
   - Whenever adding any new practice module, progress counter, or `appState` field in any page, **MUST** immediately register its merge logic inside `ielts7_handbook/src/sync-client.mjs` (`mergeStatesCore`, handling both additive progress union and reset timestamps so resets never resurrect) AND wire its UI refresh hook after cloud pull before deploying. Never ship a new feature without verifying end-to-end 3-device progress sync.

## 8. Feishu Cloud Doc Native Rich-Text & Mobile Formatting Rule
1. **Zero Raw Markdown Symbols**:
   - Never paste or output raw Markdown syntax (`#`, `##`, `###`, `**`, `***`, `---`, backticks `` ` ``, or manual `- ` bullets) as plain text into Feishu Cloud Docs.
   - Always write native Feishu blocks via **HTML clipboard rich-text paste (`text/html`)** or Feishu native block commands/imports so headings become native `heading1`/`heading2`/`heading3`, key terms use native `bold`/highlight colors, and lists use native `bullet`/`ordered` blocks.
   - **Mandatory Verification Gate**: After writing or updating any Feishu doc, verify that the left outline auto-populates native headings and zero raw `#` / `**` / `` ` `` remain in the body.
2. **iPhone Mobile Adaptation (Zero Horizontal Scrolling)**:
   - For paired/comparison content (e.g., intensive listening dictation + corrections, vocabulary + meanings), prefer **single-column stacked line-by-line layout** or at most a 2-column compact table (total width ≤ 340px).
   - Strictly forbid multi-column tables with an empty leading column so iPhone Feishu renders completely without horizontal scrolling.
   - **Unified Intensive Listening Format**: Use Feishu native **bullet list (`•`)** for dictation sentences and **nested `Tab`-indented child `bullet` (`◦`)** beneath a sentence for colored corrections (red/green/purple), so manual edits in Feishu and API syncs share the exact same zero-numbering structure.
3. **Feishu-to-App Automatic Vocab Sync Workflow**:
   - Whenever syncing new vocabulary from Feishu (`node ielts7_handbook\src\feishu-api.mjs --pull-new`), automatically collect new entries from `词汇搭配积累 (words)` AND purple (`text_color === 6`, 完全不认识) words/phrases across all `🎧 听力精听 (listening)` subpages.
   - Enroll all newly discovered words into the Web App vocab book strictly following Section 3 & Section 6 standards: 100% standard British spelling, 100% British IPA in `data/ipa-dict.js`, Collins COBUILD authoritative meanings/forms/synonyms/grammar/collocations/examples, concise ≤15-char mnemonic, Studio Neural British audio, and `verify-web.mjs` pass before deploying.
4. **Top-Down Problem Summary Standard（核心问题总结置顶原则）**:
   - Every Feishu practice review or homework analysis document across **all subjects (Reading, Listening, Writing, Speaking)** **MUST** place a concise **`一、🎯 核心问题与提分总结`** section right at the **very top** of the document (immediately below the header metadata quote), **BEFORE** the question-by-question breakdown (`Q1–Q13` / `Q1–Q10`) or full passages.
   - For Reading VIP analyses, every incorrect question **MUST** also include **`你的定位句/误选出处`** and **`正确 vs 你的定位对照`** alongside the standard 6-field VIP breakdown (题干与参考译文、你的作答、定位词、对应原文与译文、同义替换、深度解析).

## 9. Pre-Task Time Estimation & Speed-First Rule
1. **Estimate Duration Up Front**:
   - Before starting any task, state the estimated wall-clock duration during the co-planning step.
2. **Propose Faster Alternatives When > 3 Minutes**:
   - Whenever a task is expected to exceed ~3 minutes (e.g., multi-step browser UI clicking/pasting, or re-uploading large unchanged `.bin` bundles), proactively propose a faster alternative first (such as generating local `.docx` / `.html` files in ~10s for the user to drag-import in 5s, or skipping unchanged assets) before executing.
3. **Chunked Writes & Anti-Stall Rule (≤ 200 Lines Per Tool Call)**:
   - Never generate massive single-shot `write_file` or `edit_file` payloads (which can stall in `Preparing tool calls` for minutes). Keep each `write_file` / `edit_file` call compact (**≤ 150–200 lines**).
   - For **≥ 15 new vocabulary entries** or **multi-module tasks** (e.g., Feishu course notes + subject pages + vocab/IPA enrollment + web build), always split execution into small sequential steps: write the file skeleton first, append in small batches (**15–20 entries per batch**), and finish one target before starting the next.

## 10. Pre-Edit Mandatory Self-Check Rule（修改前强制自检原则）
- **先自检边界与历史数据影响，再动手改代码**：每次提出或执行代码/规则/数据结构修改前，必须先逐项自检以下 5 类潜在副作用，并在方案讨论中如实列出风险与防护措施，严禁“拍脑袋加兜底条件”导致线上数据异常：
  1. **历史数据/存量状态兼容**：新条件是否会误伤过去已持久化的旧数据（如已展平到未来日期的 `nextReviewAt`、历史 `wrongStreak`/`srsLevel`、已缓存的会话队列 `dueReview.queue`）？
  2. **关联模块联动**：改动的函数被哪些模块调用（如 `flattenOverdueBacklog`、`weak` 专攻模式、`todayReview`、`sync-client.mjs` 云端合并），是否会产生隐性冲突或互相覆盖？
  3. **边界状态**：空队列、中途提交态（`cardSubmitted === true`）、跨天零点、单次失误保护（`softMiss` / `minorSlip`）下是否表现正常？
  4. **三端同步与回弹**：本地改完后，旧设备的云端快照是否会把旧队列/旧状态覆盖回来（必须确保 `updatedAt` 与云端合并逻辑一致）？
  5. **可回滚性**：确认改动前已执行 `snapshot-prev.mjs`，必要时可一键无损回退。

## 11. 雅思 6.5 → 7.0 提分把关与词汇分层原则（Proactive IELTS ROI Guardrails）
- **词汇双层分流（自动区分认读 vs 产出）**：每次录入新词或审校词库时，必须自动区分并提醒用户词层定位，禁止一锅炖全部强制背拼写：
  - **`active`（✍️ 产出词）**：听力高频填空词、听力精听错词、写作/口语高频动词/形容词/衔接词/常用抽象名词 → 练「看英写中 + 听音看意拼词」。
  - **`reading`（👁️ 仅认读词）**：阅读学术/科普/生物/地质/历史冷门专有词、极少在听力填空或 Task 2 写作中要求手拼的长难词 → 只练「看英写中 + 语境同义替换四选一」，彻底跳过拼写题。
- **听力拼写只死磕高频填空陷阱**：优先抓单复数 `-s/-es`、双写字母（如 `accommodation` / `government`）、连读弱读漏听、日期/数字/场景核心词；不对冷门阅读词强求手拼。
- **阅读提分以同义替换（Paraphrasing）为核心**：优先训练英—英直接替换映射与例句语境辨析（含 `真经538` / `羊驼同替` 分批闯关），而不是死背冷僻专业词的拼写。
- **写作/口语 7.0 重准确搭配与零硬伤**：重在把 300–400 个高频词伙（collocations）用准、消灭基础语法硬伤（时态/主谓一致/从句语序），不盲目堆砌生僻大词。
- **主动防到期池过载提醒**：当发现到期复习词积压过高、或某类错因连续重复出现时，必须主动提醒用户**暂缓开新词、先清积压/专攻弱项**，绝不盲目扩充主 SRS 池。





