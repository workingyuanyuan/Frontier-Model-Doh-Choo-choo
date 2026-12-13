# 2026-12-13 benchmark 聯網查核

距上次查核（12-12）一天，重點是 GPT-6.3 Astra（12-11 發布、12-12 已登記為 `openai-gpt-6-3-astra`）在其他來源的進度。重新抓取全部來源並匯入，主要變化：

- **GPT-6.3 Astra 新增 11 筆成績**：Surge 9 個已採用的榜（CoreCraft 除外）、CWE-bench v2，以及 Terminal-Bench 主辦方的 TB 4.1。
- **Terminal-Bench 改版造成匯入失敗，已修正 parser**：tbench.ai 改成串流載入榜單資料，修正後照常匯入。
- **OpenAI 自 12-11 起沒有新的 benchmark、system card 或價格更新**；API changelog 多一個 `gpt-6.3-astra-healthcare` 模型設定，不另外登記。
- **Vals 出現 `Ergo 1.0 (12/11/26)`**：找不到 Amazon 的官方說明，不併入 `amazon-ergo-1-0`，成績保持 null。

結果已匯入，並以 `pnpm data:release` 重建產品，詳見 [刷新報告](../refresh/2026-12-13.md)。

## 範圍與基準

- **起始狀態**：main `a6bbe02`。產品 `sha256:8a4b7c254531e766eca164190bf0d984f41fffaa0a8c25fb419e31dc898fab68`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-13-daily` 上作業，沒有另開 worktree。本次在 aruru-x3d 上執行。
- **擷取方式**：沿用固定 URL 清單，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，擷取時間 2026-12-13 09:06 UTC，每頁存 SHA-256。
  - 和 12-12 比，內容雜湊改變的有廠商頁 51 個、主辦方頁 28 個。
  - 原始檔與清單在 `artifacts/research/2026-12-13-benchmark-check/web/{V,L}/`。
  - 逐頁差異在 `web/discovery-notes.md`，79 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理離線完成；下文的新列都已用來源快照重新核對。
- **無法取得的頁面**：與上次相同的四頁。`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，LiveBench 舊 bundle 與 DeepSeek 的 `news1106` 回 404。
- **擷取清單要更新的兩處**：
  - LiveBench 首頁引用的是 `main.cc7b26fc.js`，清單仍抓舊檔，所以頁面比對看不到 LiveBench 的內容。來源刷新另外讀取 LiveBench 的 CSV，今天沒有變化。
  - MiniMax 的價格頁網址現在轉到「概覽」頁，抓不到價格表。
- **工作分配**：Opus 子代理分別負責頁面差異比對與全部來源的刷新；Terminal-Bench parser 由我修正；另一個 Opus 子代理做獨立抽查。

## GPT-6.3 Astra

### 今天新增的成績

| 來源                     | Benchmark               | 檔位                    | 分數  |
| ------------------------ | ----------------------- | ----------------------- | ----- |
| Terminal-Bench（主辦方） | Terminal-Bench 4.1      | max（Codex）            | 68.18 |
| CWE-bench                | CWE-bench v2            | high（Codex，4 次嘗試） | 72.3  |
| Surge                    | Chartography            | max                     | 92.3  |
| Surge                    | ComplexConstraints v1.1 | max                     | 77.9  |
| Surge                    | Riemann-bench v1.1      | max                     | 76    |
| Surge                    | DAYJOB: Finance         | max                     | 48.3  |
| Surge                    | DAYJOB: Healthcare      | max                     | 43.3  |
| Surge                    | DAYJOB: Tax             | max                     | 20.7  |
| Surge                    | DAYJOB: Law             | max                     | 52.6  |
| Surge                    | DAYJOB: Accounting      | max                     | 32    |
| Surge                    | GDP.xlsx                | max                     | 34.1  |

- Surge 的名稱是 `GPT 6.3 Astra (Max reasoning)`，這些榜沒有成本。
- 全部解析到 `openai-gpt-6-3-astra`，狀態都是 `INCLUDED`。
- Surge 未採用的榜（Newtonometry 40.7、sudo L7 39.4、Tuesday@Work 73.6）也有它，不匯入。

### 沒有變化或仍未收錄

- **沒有變化**：AA（Max 64.03、Persistent 62.96 等六個 profile）、FrontierCode 2.0、LiveBench、Vals（29 列，其中 13 列 `INCLUDED`；12-12 的匯入摘要寫成 12 列，是計數錯誤，資料本身沒變）、Zapier 1.5。
- **仍未收錄**：Surge CoreCraft、DeepSWE、MaxxBench、SWE Atlas、RSI Bench、AI4Sci-Bench、GBENCH、Epoch、ARC、ALE、BioBasicsBench、FrontierSWE。

### OpenAI 官方頁

- 公告頁、system card 與 API 模型頁的可見文字和 12-12 相同，只有 build id 改變。沒有新的 benchmark 表，也沒有價格變動（仍是 $8／$40，1.05M context）。
- 公告頁的圖表 `linkId` 是 `aa-index`、`aa-frontiercode`、`aa-terminal-bench`，轉引 AA 的資料，不是新的成績來源，所以沒有接入 `openai-releases`。
- **Persistent reasoning 指南**在 12-12 之後有修改，新增 MCP 授權與當機復原的說明，屬於整合文件，沒有新模式、價格或 benchmark。
- **第一次存證的頁面**，都標 2026-12-11：
  - `learn.chatgpt.com/docs/whats-new/gpt-63-astra`：「In the Responses API, persistent reasoning is available in beta and gives Astra up to 24 hours to work on a request」。
  - `developers.openai.com/api/docs/guides/latest-model`（Using GPT-6.3）：「Context window 1.05M tokens | Max output 128K tokens | Input price $8 / 1M tokens | Output price $40 / 1M tokens」。
  - API changelog：「Eligible customers can now use Healthcare model configurations for GPT-6.3 Astra, GPT-6.1 Terra, and GPT-6 Luna in the Responses API.」
- **`gpt-6.3-astra-healthcare`**：廠商的模型設定（base 模型加醫療搜尋索引），依既有做法不登記。目前沒有任何來源列出它。
- 檔案與 SHA-256 在 `artifacts/research/2026-12-13-benchmark-check/web/evidence/SHA256SUMS`。
- ChatGPT release notes 只讀了前 100,000 字元，這段沒有 12-12、12-13 的條目，後段沒有讀。

## 其他模型

- **`Ergo 1.0 (12/11/26)`（Vals）**：
  - Vals 說明「Ergo 1.0 (12/11/26) is an open-weight model from Amazon, released December 11, 2026. It ranks #17 of 32 models on the Vals Index with 57.48%.」原本的 `Ergo 1.0`（12-01）仍另列一行，兩者分數不同。
  - 鍵為 `amazon/ergo-1.0-2026-12-11`，15 列，其中 4 列 `INCLUDED`：HLAB 12.5、Legal Research v2 38.942、TB 4.1 48.99、Vibe Code Bench v1.1.1 68.509。
  - 找不到 Amazon 的官方說明：搜尋結果只有第三方文章，HF `Amazon-FMR/Ergo` 最後更新是 12-04。
  - 處理：依「新增模型身分必須有官方證據」，不併入 `amazon-ergo-1-0`，也不新增身分，成績保持 null。它不在 AA 上，不需要 identity-review 紀錄。等 Amazon 公告後再處理。
- **GLM 5.4 (Max)**：新進 Surge GDP.xlsx（19.1）、Riemann-bench（21.6）與 CWE-bench（high，49.6）。這個模型已經登記。
- **AA**：`Nex N3-Flash-Preview` 的開發者改為 Shanghai Innovation Institute，指數 29 → 30；AA 的資料仍沒有它的成績列。導覽清單多了 `GLiDE v1.3`，列在 decision models，不是語言模型評測。
- 其他廠商沒有新的前沿級文字模型。

## 現役來源

| 來源           | 畫面列數（12-12） | 變化                                                                                                                                                                                                                   |
| -------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AA             | 800（800）        | 成績列沒有變；只有 evidence index metadata 改變。符合資格的 profile 326。                                                                                                                                              |
| Terminal-Bench | 59（58）          | **parser 修正後匯入**（見下節）。新增 GPT-6.3 Astra max 68.18，既有 71 列沒有變。                                                                                                                                      |
| CWE-bench      | 25（23）          | 新增 GPT-6.3 Astra high 72.3、GLM-5.4 high 49.6。其餘列只有 locator 與發布日期改變。                                                                                                                                   |
| Surge 九個榜   | 各 +1～2          | 各新增 GPT-6.3 Astra；Riemann、GDP.xlsx 另加 GLM 5.4。CoreCraft 63 列沒有變。既有列只有名次 locator 改變。                                                                                                             |
| Vals           | SalesBench 28     | 新增 `Ergo 1.0 (12/11/26)` 15 列（未對應）。其餘列只有發布日期 12-09 → 12-12，數值沒變。第一次匯入因單一請求超過 120 秒失敗，單獨重跑成功。                                                                            |
| Epoch          | —                 | 只有列序改變，整個目錄還原到 HEAD。                                                                                                                                                                                    |
| 其他           | 與 12-12 相同     | LiveBench（47／65）、DeepSWE（28）、MaxxBench（21）、SWE Atlas（34）、FrontierCode（37／149）、Zapier（123／151）、GBENCH（100）、RSI（13）、AI4Sci（10）、BioBasicsBench、FrontierSWE、ARC、ALE、廠商發布頁都沒有變。 |

### Terminal-Bench 改版

- `tbench.ai/leaderboard` 現在轉到首頁。榜單查詢在頁面上標為 `pending`，資料不再內嵌，而是由 `"promise":"$@28"` 指到 Next flight 的另一行 `28:{"leaderboard":…}`。
- 原 parser 找不到內嵌資料，回報「Expected exactly one Terminal-Bench leaderboard query」。
- 修正（`packages/acquisition/src/terminal-bench-materializer.ts`）：內嵌資料剛好一份時照舊讀取；沒有內嵌時，只接受一個 `pending` 的 terminal-bench 查詢，並讀取它的 promise 指向的那一行。leaderboard 身分、版本、列數與畫面列數的核對都不變。另補一個合成資料的單元測試。
- 匯入結果：72 個組態、59 個模型，等於畫面列數。榜單 `updated_at` 是 2026-12-12T05:30Z。

## 新 benchmark／版本與待查線索

| 線索                   | 內容                                                                       |
| ---------------------- | -------------------------------------------------------------------------- |
| Terminal-Bench-Science | AA 頁面題數 100 → 108，版本號仍是 0.1。                                    |
| GBENCH                 | 只有 decision_making 子區塊變動，Agentic Coding 總分與名次不變。           |
| Surge 未採用榜         | Newtonometry、sudo L7、Tuesday@Work 都新增 GPT-6.3 Astra，未採用，不匯入。 |
| BenchLM（彙整站）      | GPT-6.3 Astra 改為排名第 2（Estimated，4 sources）。不是來源，只作線索。   |

沒有新的 benchmark 或版本要使用者決定。

## 證據與覆蓋限制

- 「沒有變化」的判斷，以抓取頁面的內容差異與來源快照為準；`scope` 之外的上游頁面沒有掃描。
- Surge 的 Law 與 Accounting 在擷取清單沒有獨立頁面，頁面比對的分數取自其他 Surge 頁的小工具；匯入以來源刷新為準，畫面列數由瀏覽器實測（31、26）。
- 獨立抽查結果見刷新報告。
