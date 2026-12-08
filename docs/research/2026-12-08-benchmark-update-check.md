# 2026-12-08 benchmark 聯網查核

距上次查核（12-05）三天。今天依使用者決定採用四個新 benchmark，並重新抓取、匯入全部來源。主要變化：

- **採用四個新 benchmark**（使用者 12-08 決定）：
  - Scale RSI Bench，新來源 `scale-rsi-bench`。
  - Surge DAYJOB: Accounting，新來源 `surge-dayjob-accounting`。
  - Vals CUA-bench Work。
  - Epoch EBR-bench (before practice)。
- **Zapier AutomationBench 改版為 1.5**：題組換成 100 個新任務，主指標改為 pass^5。依「benchmark 改版時跟隨新版」的規則，1.5 另立 `automationbench-1-5`，1.0.6 的成績照舊保留在 `automationbench`。
- **新登記一個模型**：InclusionAI Ling-3.2-flash（AA 指數 33），官方模型卡可證。
- **新 benchmark 線索**（是否採用由使用者決定）：Scale AI4Sci-Bench、Vals SalesBench。

結果已匯入，並以 `pnpm data:release` 重建產品，詳見 [刷新報告](../refresh/2026-12-08.md)。

## 範圍與基準

- **起始狀態**：main `6b47fb9`（含 PR #107 的證據庫並行寫入修正、#108 的死碼清除）。產品 `sha256:7c9fd9611a4c1ab59a4e88d8fdcb5ec77b7bed58914b229bc39c7a58a4f63be5`。
- **工作位置**：主目錄有另一個工作階段（`perf/release-speedups`）的未提交改動，所以今天在 worktree `.claude/worktrees/data-2026-12-08`、分支 `data/2026-12-08-daily` 上作業。
  - 該工作階段已用未提交的程式把主目錄的證據庫升到 schema v3。
  - 本 worktree 使用證據庫的獨立副本：移除 v3 新增的計數表與 trigger，降回 main 程式支援的 v2。
  - 隨後執行 `pnpm evidence init`，驗證結果 `ok`，0 個問題。
- **擷取方式**：沿用固定 URL 清單，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，擷取時間 2026-12-08 14:05 UTC，每頁存 SHA-256。
  - 和 12-05 比，內容雜湊改變的有廠商頁 58 個、主辦方頁 35 個。
  - 原始檔與清單在 `artifacts/research/2026-12-08-benchmark-check/web/{V,L}/`。
  - 逐頁差異在 `web/discovery-notes.md`，93 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理離線完成；下文引用的新模型與新列，都已用來源快照或官方頁重新核對。
- **無法取得的頁面**：與上次相同的四頁。`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，LiveBench 舊 bundle 與 DeepSeek 的 `news1106` 回 404。LiveBench 首頁仍引用 `main.c4466d1c.js`，沒有新 bundle。
- **工作分配**：使用者表示 Codex 暫時無法登入，今天改用 `/delegate`（Opus、Fable）與 `/delegate-agy`（Gemini）的名單。
  - Opus 子代理負責：新 benchmark 的實作、Zapier 1.5、Epoch 保留修正、刷新、頁面差異比對。
  - Fable 唯讀審查新 benchmark 的程式。
  - Gemini 4 Neon 獨立抽查。

## 各廠商新模型

- **Ling-3.2-flash（InclusionAI，2026-12-07）：已登記為 `inclusionai-ling-3-2-flash`。**
  - AA 12-05 上架「Ling 3.2 Flash」，Intelligence Index 33。
  - 官方 Hugging Face 模型卡 `inclusionAI/Ling-3.2-flash`（repo 建立於 2026-12-07T02:55Z，MIT 授權）寫：「We introduce **Ling-3.2-flash**, a native multimodal mixture-of-experts model with 560B total parameters and 25B active per token」，並寫「Its overall **Artificial Analysis Intelligence Index v5.0.2** score rises from 30 to **33**」，與 AA 一致。
  - 只登記精確 alias：`Ling-3.2-flash`、`inclusionAI/Ling-3.2-flash`。AA 的「Ling 3.2 Flash」經 slug 正規化後與 `Ling-3.2-flash` 相同。
  - 證據：`web/evidence/hf-ling-3.2-flash-README.md`（SHA-256 `17f1c36d…`）與 `hf-ling-3.2-flash-api.json`（`5fec2ed9…`）。
- **GLM-5.4**：AA 新增 High（36）與 Low（31）兩個檔位，屬於已登記的 `zai-glm-5-4`。MiniMax 在 AA 的原始標籤改為「MiniMax-M4 (Max)」，仍對應 `minimax-minimax-m4`。
- **既有模型補 alias**：RSI Bench 列出「Qwen3.8-Max」，是已登記的 `alibaba-qwen3-8-max`（API ID `qwen3.8-max`）的官方拼法。Scale 的解析器只做大小寫一致的精確比對，所以補上 alias `Qwen3.8-Max`。
- **未登記，維持 null**：
  - `DeepSeek V4.1 Flash`（RSI Bench、Zapier 1.5）：本站只有 DeepSeek V4.1 Flash 1017，名稱沒標 checkpoint，不能確定是哪一版。
  - `GLM-5.3`（RSI Bench）：本站只有 GLM-5.3-Flash，沒有官方證據可對應。
  - `Hy Hy4 (High reasoning)`（DAYJOB: Accounting）：Surge 各榜既有的名稱問題，與 12-05 相同。
- **沒有新的前沿級模型**：抓取的廠商頁沒有宣布新模型，Hugging Face 清單沒有新的文字 LLM repo（Meta 新增的 `facebook/memor`、`facebook/loopmap` 是 3D 視覺模型）。

## 現役來源

- **AA**：新增 Ling 3.2 Flash、GLM-5.4 (High)、GLM-5.4 (Low) 三個 profile，候選 +29、成本 +6；Amazon Ergo 新增 FrontierPhysics 一列。符合資格的 profile 311（基準 308），沒有覆蓋流失。worktree 沒有 `.env.local`，AA API 交叉驗證這次略過（只是 warning）。
- **Surge**：GLM 5.4 (Max) 與 Beam 1.0 (Max) 加入 Chartography（GLM 74.3）、ComplexConstraints（53.1）與 DAYJOB: Tax（兩者都是 0%）。
- **Epoch**：新增 GLM-5.4 (max) 的 Chess Puzzles 0.39，以及今天採用的 EBR-bench (before practice) 25 列。
  - refresh-diff 依 ID 比對顯示 +193／−167。這是 ID 位移：Chess Puzzles 的 ID 含列號，新列插在前面，後面全部錯開。
  - 依模型、benchmark、檔位比對，實際只有 +26 列，沒有移除。
- **Vals**：
  - MiniMax-M4 加入 16 個榜。
  - `cua_work` 依今天的採用改名為 `cua-bench-work` 並計分，共 7 列，模型與數值不變。
  - 約 1,400 列只是 `sourcePublishedAt` 由 11-10 改為 12-03。
- **Zapier**：1.5 版 115 列（24 個模型），1.0 封存 151 列；瀏覽器畫面的「All 115」與「holds 151 results」都和解析結果相同。
- **其他來源**：LiveBench、DeepSWE、MaxxBench、SWE Atlas、BioBasicsBench、FrontierCode、FrontierSWE、ARC Prize、ALE、CWE-bench、Terminal-Bench、GBENCH、其餘 Surge 榜與廠商發布頁，成績都沒有變。FrontierCode 1.1 export 仍回 404，已存的 141 列照常保留。

## 新 benchmark 的採用

四個 benchmark 依使用者決定採用，計分方式比照最接近的既有 benchmark，細節見 [BENCHMARK_DIMENSION_MAPPING](../BENCHMARK_DIMENSION_MAPPING.md)。

| Benchmark                                                  | 來源                                                                                             | 指標                                                                      | 維度（主／次）                | 今天列數              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ----------------------------- | --------------------- |
| RSI Bench（`rsi-bench`）                                   | Scale，新來源 `scale-rsi-bench`，[頁面](https://labs.scale.com/leaderboard/rsi-bench)            | 45 個 LLM 研發任務，平均縮小與理論最佳值差距的比例（%），3 次嘗試；無版本 | coding／agentic、reasoning    | 13（11 列對應到模型） |
| DAYJOB: Accounting（`dayjob-accounting`）                  | Surge，新來源 `surge-dayjob-accounting`，[頁面](https://surgehq.ai/benchmarks/dayjob-accounting) | 50 個會計任務，95% rubric 門檻的 Pass@1，5 次嘗試                         | agentic／reasoning、knowledge | 23                    |
| CUA-bench Work（`cua-bench-work`）                         | Vals `cua_work`，[頁面](https://www.vals.ai/benchmarks/cua_work)                                 | 40 個桌面應用任務的通過率，1 次嘗試；v1                                   | agentic／reasoning            | 7                     |
| EBR-bench (before practice)（`ebr-bench-before-practice`） | Epoch 即時 `benchmarks.csv` 的 task                                                              | 兩次計分遊玩中較佳者達成的 21 個目標比例，Epoch 取多次 sample 的平均      | reasoning／agentic            | 25                    |

- **不採用**：CUA-bench Game（原 CUA-bench 改名）、含練習的 EBR-bench（`ebr_bench.csv`），以及使用者沒有表態的 Scale Cooperation Bench、Surge Newtonometry。
- **EBR-bench 兩個版本的差別**：都用同一個遊戲與計分。含練習的版本是 8 次學習遊玩加 2 次計分，測的是邊做邊學；before practice 只有 2 次計分遊玩。[Epoch 方法頁](https://epoch.ai/benchmarks/ebr-bench)：「the topline score for each model is the better of their two scored playthroughs」、「Each model's topline score is sampled 5 times (10 for older runs)」。
- **審查**：Fable 唯讀審查實作，沒有阻擋性問題。採用的修正（commit `e3ca7b3`）有兩項：
  - EBR (before practice) 這個 task 從上游消失時，保留既有列，不再讓整個 Epoch 刷新中止。
  - validation report 列出每個 live task 與前次快照的列數差。

## Zapier AutomationBench 1.5

- **頁面內容**：「Leaderboard 1.5.3 · 100 tasks × 5 trials」；主指標「Reliability (pass^5) | 100 reviewed tasks run 5 times each. A task only counts when a model solves all five.」
- **與 1.0 的關係**：Zapier 寫明 1.5 是「a new set of private held-out tasks」，並說「Because the tasks changed, its scores are reported separately from version 1.0」。1.0 移到同頁的「1.0 archive」分頁，仍持續加入新模型（「New models are still scored on it while 1.5 fills in」）。
- **處理方式**：題組不同，所以比照 FrontierCode 1.1／2.0，新版另立 `automationbench-1-5`（agentic／language、reasoning，與 1.0 相同），兩者都計分。
  - Terminal-Bench 4.1 等改版是重評同一批題目，所以舊 ID 退役；這裡是新題組，不適用。
  - 1.0 的列 ID 與數值不變。
- **成本圖**：Zapier 組維持 1.0。是否改用 1.5 屬於圖表口徑，由使用者決定。

## 新 benchmark／版本與待查線索

| 線索                                        | 內容                                                                                                                                                                                                                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scale AI4Sci-Bench（新）                    | 「100 end-to-end scientific analysis tasks that tests whether AI agents can take raw lab data and reach results that experts accept」，6 列：GPT-6.2 Astra 24.3（同名兩列，原因未明）、Fable-5.2 20.3 與 16.7、Gemini-4 Neon 14.3、Gemini-4 Carbon 11.7。是否採用由使用者決定。 |
| Vals SalesBench（新，community）            | 「Evaluating agents on core sales tasks … Built by Actively AI」，28 個模型。屬於社群 benchmark，是否採用由使用者決定。                                                                                                                                                         |
| Surge Newtonometry、Scale Cooperation Bench | 12-02 起的線索，使用者尚未表態，不採用。                                                                                                                                                                                                                                        |
| Vals Code Migration v1.1                    | 10-23 起就在 Vals 目錄，以 `code-migration-v1-1` 擷取但不計分；本站計分的仍是 `code-migration`（v1）。既有狀態，今天沒有變化。                                                                                                                                                  |
| Fireworks SII（非現役）                     | FrontierMemory v1.1 → v1.2，分數重算；出現未登記名稱 SubQ Savant 1.4。仍不採用。                                                                                                                                                                                                |
| Epoch EBR-bench 練習分析                    | Gemini 4 Neon、Gemini 4 Carbon、Fable 5.2 在 10 次遊玩中進步。只是文章，不影響資料。                                                                                                                                                                                            |
| AA 文章                                     | 「Browser-based office work for AI agents is solved」：頂尖代理在 52 個網頁版 Office 任務上得 98%，benchmark 名稱未明。                                                                                                                                                         |
| 其他                                        | Terminal-Bench-Science 任務 96 → 97；Anthropic 研究文章「Measuring model capabilities for pacing the frontier」；Agnes Video 3.0 Preview（影片模型，不在範圍內）。                                                                                                              |

## 證據與覆蓋限制

- 新模型只有 Ling-3.2-flash，證據已存檔並記錄 SHA-256。
- 「沒有變化」的判斷，以抓取頁面的內容差異與來源快照為準；`scope` 之外的上游頁面沒有掃描。
- 獨立抽查 42 筆全部相符，見刷新報告。
