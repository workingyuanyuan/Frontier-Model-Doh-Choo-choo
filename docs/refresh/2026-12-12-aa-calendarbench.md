# 2026-12-12 資料刷新報告：收錄 AA-CalendarBench

完整 release 通過，**沒有需要停下來審核的重大變更**。今天的[聯網查核](../research/2026-12-12-benchmark-update-check.md)列出 AA-CalendarBench v0.1 這個待決線索，使用者同日指示「採用 AA-CalendarBench v0.1」。

- **新 benchmark `aa-calendarbench`**：來源是 Artificial Analysis 的獨立評測，主維度為代理（Agentic），次維度為語言與推理，與 AutomationBench 1.5 相同。
- **預設集合 `aa-top-10` 沒有改變**：模型、名次、分數與 8 項共同測試都相同。前十名中 GPT-6.3 Astra、Gemini 4 Carbon、GPT-6 Astra、GPT-6.1 Sol 沒有 CalendarBench 成績，所以它不會成為共同測試。
- **只有 `coverage-2` 改變**：共同測試由 57 項增為 58 項，多了 `aa-calendarbench`。模型（Claude Opus 5.5 Max、Claude Sonnet 5.5 Max）與名次不變。

## 版本與來源基準

- **起始點**：分支 `feat/adopt-aa-calendarbench`，從 `03fc068`（今天的每日刷新，PR #115）開始。
- **版本**：`sha256:c25cb3d29e7741c6c12dcc1e3a01ecfa9d14e0591dfdd99aa5ae91728faf606d` → `sha256:8a4b7c254531e766eca164190bf0d984f41fffaa0a8c25fb419e31dc898fab68`
- **Release**：`2026-12-12T05-10-18-148Z`，退出碼 0，`receipt.status` 為 `complete`，八個步驟的退出碼都是 0。[Receipt](2026-12-12-aa-calendarbench-receipt.json)
- **AA 重新擷取**：
  - 新增 `/evaluations/aa-calendarbench` 一頁。
  - 畫面 profile 數為 799，以 Playwright 量了兩次都是「30 of 799」，所以傳 `--visual-profile-count=799`；上午是 800。
  - AA API 交叉核對回 HTTP 410，依 SPEC 只是警告。
  - 只重跑 AA 與 `materialize:effort-reports`，其他來源的快照都沒動。

| 項目     |    舊 |    新 | 增減 |
| -------- | ----: | ----: | ---: |
| profiles |   383 |   383 |    0 |
| evidence | 12885 | 12930 |  +45 |
| costs    |  1357 |  1357 |    0 |
| presets  |    28 |    28 |    0 |

## AA-CalendarBench

- **官方說明**：以下引自 [AA methodology](https://artificialanalysis.ai/methodology/intelligence-benchmarking) 的 AA-CalendarBench 段落。
  - 「Status: Standalone evaluation (not part of Artificial Analysis Intelligence Index v5.0.2)」
  - 「13 private scenarios, each a working day in a different role. Each scenario has between 24 and 49 checks and hard fails … Each model makes 5 runs per scenario.」
  - 「We run models as agents using our open-source Stirrup harness, with up to 100 turns per run.」行事曆與郵件工具仿照 Google Calendar 與 Gmail 的 MCP server，共 70 個工具。
  - 「A run passes when it scores at least 90% of the scenario's points with no hard fail.」
  - 「pass^5 is the headline metric: the share of scenarios where all 5 runs pass.」
  - 首發文章是「Can a model run a calendar consistently: Announcing AA-CalendarBench v0.1」，2026-12-10。
- **保存的頁面**（`artifacts/research/2026-12-12-benchmark-check/calendarbench/live/`）：
  - 評測頁 `0f85cea4ace75418a33a51542d9df5b3b95558bad0d8580359c4d61eb7e37791`
  - methodology `60c13919ba78eed435a3572222e63eefd18f207242c8a1ce01cdc9b176194cf1`
- **對應**：
  - 欄位 `calendarbench` → `aa-calendarbench`，指標 `pass-hat-5`（pass^5），與 Zapier AutomationBench 1.5 用同一個指標 ID。
  - 原始值是 0–1 的情境比例（0.846 = 11/13），乘以 100 存為百分比。0 是真實成績。
  - profile 設定為 harness `Artificial Analysis Stirrup`、`attempts` 5、`tools` true，`INDEPENDENT`。
  - Mean Score、Hard Fail Rate 與 run-to-run SD 不存入。
- **版本記為 null**：評測頁本身沒有寫版本，「v0.1」只出現在文章標題。這和 FrontierPhysics 的做法相同，以免日後改版仍沿用同一個欄位時標錯版本。
- **列數**：45 列，全部 `INCLUDED`，其中 44 列對應到模型。
  - 數字與畫面「23 of 45 models」一致：評測頁列出 23 個預設檔位；另外 22 個較低檔位只出現在各模型頁，和其他 AA 欄位取值方式相同。
  - 唯一沒對應到的是 MiMo-V2.6-Pro。它的所有 AA 列在這次之前就沒有對應，不是新問題。
  - GPT-6.3 Astra 在任何頁面都還沒有 CalendarBench 成績，所以 Persistent 的排除規則這次用不到。
- **評測頁只讀自己的欄位**：評測頁的列只用通用的 `score` 欄位，旁邊還有 Intelligence Index 與成本、token 等其他數值。因此它比照 FrontierPhysics 列為 own-field 頁（優先度 200），分數只取各模型頁的具名欄位 `calendarbench`。評測頁 23 列的 `score` 與模型頁的 `calendarbench` 完全一致。
- **前十名的 CalendarBench 成績**（代表檔位；括號內為其他有成績的檔位）：

| 名次 | 模型              | 代表檔位 | pass^5 | 其他檔位                                     |
| ---: | ----------------- | -------- | -----: | -------------------------------------------- |
|    1 | Claude Fable 5.2  | max      |   84.6 | high 84.6                                    |
|    2 | GPT-6.3 Astra     | max      |      — |                                              |
|    3 | GPT-6.2 Astra     | max      |   84.6 | medium 69.2                                  |
|    4 | Claude Opus 5.5   | max      |   84.6 | medium 38.5                                  |
|    5 | Gemini 4 Neon     | xhigh    |   76.9 | high 76.9                                    |
|    6 | Gemini 4 Carbon   | high     |      — |                                              |
|    7 | GPT-6 Astra       | max      |      — |                                              |
|    8 | GPT-6.2 Sol       | max      |   76.9 | xhigh 76.9、high 76.9、medium 69.2、low 23.1 |
|    9 | GPT-6.1 Sol       | max      |      — |                                              |
|   10 | Claude Sonnet 5.5 | max      |   84.6 | xhigh 46.2、high 7.7、medium 0、low 0        |

全部 45 列見 `artifacts/research/2026-12-12-benchmark-check/calendarbench/rows.json`。

## 連帶的程式修正：AA-Briefcase 的 join

- **問題**：AA-Briefcase 排行榜沒有 slug，要用名稱對回 profile，取頁面順序中第一個同名列。新評測頁的列沒有 context window，又排在前面，第一次重跑時 Grok 4.7 High、Muse Ember Xhigh、Step 5 的 `aa-briefcase` 列 `contextWindowTokens` 變成 null。
- **修正**：join 優先採用 own-field 頁以外的列（`isOwnFieldObservation`），並補了合成測試。
- **結果**：上述 3 列回到原值。另外 `aa-briefcase:muse-ember` 的 `contextWindowTokens` 由 null 變為 1048576；它先前取到的是 FrontierPhysics 頁上沒有 context window 的列，所以這是修正舊錯誤。分數沒有變。

## 其他 AA 列與基準的比對

依 ID 與 HEAD 比對：

- **候選列 4019 → 4064**：新增 45 列都是 `aa-calendarbench`，沒有移除。
  - 原有列的分數、inclusion 與版本都沒變，除了上述 muse-ember 的 context window。
  - 3969 列只有 `provenance`、`evidenceIds`、`observedAt` 隨重新擷取更新。
  - 8 列 `sourceUrl` 改指向 AA 新開的檔位專頁，例如 `/models/gpt-6-3-astra` → `/models/gpt-6-3-astra-high`。這 8 列是 GPT-6.3 Astra 5 列（含不計分的 Persistent 列）與 Qwen4 35B A3B 3 列，分數都沒變。
- **成本 451 → 451**：只有 provenance 類欄位更新。

## 檔位推測揭露表（強制）

- 共 **1528 筆**：跨來源推測 936 筆，採用 `default` 592 筆。比上午的 [1525 筆](2026-12-12-effort-inferences.md) 多 3 筆，都是 CalendarBench 列：
  - Inkling 2 Small → `xhigh`（ARC Prize 依據）
  - Beam 1.0 → `max`（FrontierCode 依據）
  - Step 5 → `default`
- 這 3 個模型其他 AA 列採用的檔位與此相同。
- **預設集合採用推測檔位**：0 筆。release 報告列出的「Effort inferences reaching the default preset」與上午相同，都是 GPT-6.3 Astra (Persistent) 的 `EXCLUDED` 列。

逐列明細見 [檔位表](2026-12-12-aa-calendarbench-effort-inferences.md) 與 [JSON](2026-12-12-aa-calendarbench-effort-inferences.json)。

## 獨立抽查

- **執行者**：另一個 Opus 子代理，沒有參與實作與匯入。
- **樣本**：8 筆 CalendarBench 列。
  - 3 筆是前十名模型（Claude Fable 5.2 Max 與 High、Gemini 4 Neon Xhigh）。
  - 5 筆以固定 seed 隨機抽，其中 3 筆是只出現在模型頁的較低檔位，含一筆 0 分。
- **方法**：即時抓取各模型頁，從 RSC payload 讀 `calendarbench`；評測頁有列的樣本再與其 `score` 交叉核對。9 個頁面都回 HTTP 200，沒有改用存檔。
- **結果**：**8/8 相符**，0 筆不符、0 筆無法核對。評測頁有列的 4 筆，`score` 也都相同。
- 主代理另外重算 manifest 中 9 個檔案的 SHA-256，全部一致。
- 結果見 `artifacts/research/2026-12-12-benchmark-check/calendarbench/spot-check/REPORT.md`。

## 重大變更判斷

沒有重大變更，依據如下：

- 預設集合與其他 26 個 preset 都沒變。只有 `coverage-2` 多了一項共同測試，模型與名次不變。
- 新 benchmark 的採用、維度與來源都依使用者今天的決定執行。維度沿用同類的 AutomationBench 1.5，指標 ID 沿用既有的 pass^5。
- 除 CalendarBench 以外，AA 原有的分數與成本都沒變。

## 驗證

- `pnpm --filter @llm-bench/acquisition test`：677 個測試通過。
- `pnpm typecheck`、`pnpm lint` 都通過。
- Prettier 檢查所有 git 追蹤的檔案通過；只有其他 session 的 `.claude/worktrees/` 有格式問題，那些不屬於這個專案的提交範圍。
- `pnpm data:release` 為 `complete`，其中包含 `data:verify-fresh`、單元測試、靜態網頁建置與 e2e。
