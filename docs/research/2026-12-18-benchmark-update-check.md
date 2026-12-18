# 2026-12-18 benchmark 聯網查核

距 12-16 查核（07:42 UTC）約 54 小時，於 13:31 UTC 重新抓取全部頁面與 32 個來源。前一次結果見 [2026-12-16 查核](2026-12-16-benchmark-update-check.md)。主要變化：

- **Artificial Analysis 改用 Intelligence Index v5.1**（13:35～13:52 UTC 之間上線）：FrontierPhysics 取代 CritPt v2 Hard Subset，AutomationBench-AA 改為 1.5，GDP.pdf 改為 v1.1 並全部重新評分。AA 說明 v5.1 與 v5.0.2 不可直接比較，而且**只為部分模型計算 v5.1**：Index 剩 36 個模型（原本 87 個；deprecated 的模型都沒有計算），GDP.pdf 剩 92 列（原本 250 列）。使用者當天決定**現在就跟隨 v5.1**，詳見[刷新報告](../refresh/2026-12-18.md)。
- **AA 把 `frontierCode20` 欄位改名為 `frontiercode20`**：匯入程式只讀舊名，FrontierCode 2.0 的 172 列在第一次匯入時全部消失。已修正程式並重建，數值與前一次完全相同。
- **Mistral 5 Flash 與 Mistral 5 Nano**（Mistral 與 NVIDIA 合作的開放權重預覽版，12-17）：Flash 出現在 AA Intelligence Index，依官方公告登記兩個模型。
- **Salesforce Koa Decisions** 以「Koa Decisions (Preview)」登上 AA Decision Index 第 1 名。依使用者 12-16「有官方證據的決策模型全部登記」的決定登記。
- **LiveBench 發布 2026-12-16 release**：48 個模型減為 33 個，Coding 重新評分（多數降 8～23 分）。
- **GPT-6.3 Astra** 新增 ARC-AGI-2（5 個檔位，Max 95.83%）與 Agents Last Exam（5 個檔位，Max 79.95）。

## 範圍與基準

- **起始狀態**：main `287c70d`（12-17 的回歸性質測試 PR #127 已合併），產品 `sha256:9a2c4a1f8e9b60314ba991d514d561cfe0b9fc931bab597af84873f2116bc424`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-18` 上作業。本次在 aruru-x3d 上執行，工作目錄是 `artifacts/research/2026-12-18-benchmark-check/`。
- **擷取方式**：沿用前一次的 `fetch_all.py`，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，與 12-16 的原始檔比對。
  - 100 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理完成。
- **無法取得的頁面**：`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，DeepSeek 的 `news1106` 回 404，與前一次相同。
  - 清單上的 LiveBench bundle `main.e1431949.js` 改名為 `main.384a6c5b.js`，已加進 `URL_FIXES`。
  - LiveBench 的分數表也搬到 `/data/<release>/table.csv`。
- **工作分配**：
  - Opus 子代理分別負責頁面差異比對與全部來源的刷新。
  - 另一個 Opus 子代理做兩輪獨立抽查。
  - `gpt-6.2-sol` 審查 AA 欄位改名的程式修正。

## Artificial Analysis：Intelligence Index v5.1

- AA 頁面的 changelog：「Intelligence Index v5.0.2 → v5.1: FrontierPhysics replaces CritPt v2 (Hard Subset) at 10% in the Science category, AutomationBench-AA moves from 1.0.6 to 1.5, and GDP.pdf v1.0 becomes GDP.pdf v1.1. Scores are not directly comparable with v5.0.2.」
- 13:35 的匯入還是 v5.0.2。13:52 的抽查發現 GDP.pdf 頁標題已改為「GDP.pdf v1.1 Benchmark」，模型頁也改標 v5.1，於是 14:05 重新匯入 AA。
- **AA 只為部分模型計算新版分數**：
  - Intelligence Index：v5.1 有 85 列、36 個模型；原本 v5.0.2 有 173 列。
  - GDP.pdf：剩 92 列，全部是新值；原本 250 列。
  - 前沿窗口前 20 名中，GPT-6.2 Astra（原第 3）、GPT-6 Astra、GPT-6.1 Sol、Gemini 4 Argon、Claude Fable 5.1、Claude Opus 5、GPT-6 Sol 沒有 v5.1 Index。其中 6 個（Gemini 4 Argon 以外）在 AA 上早已標為 deprecated，12-16 的擷取裡就是，`intelligenceIndex` 現在是 null，預期不會補回。v5.0.2 有 Index、v5.1 沒有的 88 個 AA 名稱中，48 個標為 deprecated。
  - AA 的發布文章與 changelog 都沒有說會補算其餘模型。14:27 抽查時 AA 已再新增 3 列（`Command A+`、`Mistral 5 Nano (Max)`、`Tencent Hy4 Flash`），留待下次刷新。
- 新舊數值舉例（Index v5.0.2 → v5.1；GDP.pdf v1.0 → v1.1）：

| 模型                   | Index         | GDP.pdf     |
| ---------------------- | ------------- | ----------- |
| GPT-6.3 Astra (Max)    | 64.03 → 61.46 | 31.6 → 47.6 |
| Claude Fable 5.2 (Max) | 64.77 → 61.62 | 24.2 → 43.6 |
| Mistral 5 Flash (Max)  | 40.38 → 36.67 | 27 → 47.8   |
| DeepSeek 1214 (Max)    | 40.64 → 37.67 | 22.8 → 38.8 |

- **處理**：
  - 使用者決定現在就跟隨 v5.1。
  - 程式改為從「GDP.pdf v1.1」標籤讀版本（`3a00a24`），92 列都存為 `v1.1`。
  - AA-3D 改名為「AA-3D v2」，它不是現役 benchmark。

## AA 欄位改名

- AA 在 12-17 把模型資料的 `frontierCode20` 改為 `frontiercode20`，`automationBenchPartialScore` 改為 `automationbenchPartialScore`，數值不變。頁面比對與來源刷新兩個子代理都各自發現。
- 匯入程式只讀舊名，所以第一次匯入時退出碼為 0，FrontierCode 2.0 卻少了全部 172 列。來源監測報出 `benchmark-disappeared frontier-code-2-0`。
- 修正（`3be1753`）讓兩種拼法都能讀。以已存原始檔重建後有 174 列：原本 172 列的 ID、數值與檔位完全相同，另新增 DeepSeek 1214 (High) 與 Mistral 5 Flash (Max) 兩列。AutomationBench-AA 沒有計分，不受影響。

## 新模型與身分

- **Mistral 5 Flash／Mistral 5 Nano（Mistral，2026-12-17）**：
  - 官方公告 <https://mistral.ai/news/mistral-5/>：「We are announcing the preview of the Mistral 5 family of models」；文件頁標示「Open-Weight Public Preview」。Flash 422B（24B active），Nano 95B（約 7B active）。
  - 第三方：AA「Mistral 5 Flash (Max)」Index 40.38（v5.1 為 36.67）；Epoch「Mistral 5 Flash Preview (max)」6 筆，Epoch 的 ID `mistral-5-0-flash_max` 與 AA 的網址代稱相同；LiveBench `mistral-5-flash`、`mistral-5-nano`。
  - 登記為 `mistral-mistral-5-flash`、`mistral-mistral-5-nano`。抽查確認 Mistral 目前每個型號只有一個 v5.0 預覽版，沒有另外的正式版；日後若推出不同 checkpoint 的正式版，要像 Mistral Large 4 Preview 一樣另立身分。
- **Koa Decisions（Salesforce，2026-11-06）**：
  - 官方頁：「Meet Koa Decisions. The new version of Salesforce's decision model handles single-step decisions in milliseconds.」Salesforce 只有一個叫這個名字的模型；「(Preview)」是 AA 加的標示。
  - AA Decision Index 80.64，排第 1。登記為 `salesforce-koa-decisions`。
- **Nemotron 3.5 Decision**：Vals 的 `decision/nemotron-3.5-decision-8b` 加為既有 `nvidia-nemotron-3-5-decision` 的 alias。NVIDIA 只發布 8B（BF16 與 NVFP4）。
- **不登記**：
  - Vals `openai/astra-for-law`：OpenAI 稱它是「a model configuration of GPT‑6.2 Astra」，依 12-16 的規則不對應。
  - Vals `perplexity/hydra-1-flash`、CWE-bench `Gemini Titanium`（只開放給核准的合作夥伴）、Epoch `Gemma 4 31B IT QAT`（量化版）：都不在 AA Index 上，維持不對應。
  - Gemini Live 1／Live Duplex 1、Inkling Interaction、Muse Video 2 等是即時語音或媒體模型，不是追蹤對象。

## GPT-6.3 Astra

- **ARC Prize**（採用的來源）：ARC-AGI-2 Low 86.25%、Medium 89.58%、High 93.33%、XHigh 94.17%、Max 95.83%；ARC-AGI-3 Max 82.96%（不是計分的 benchmark）。ARC-AGI-2 因此進入預設集合。
- **Agents Last Exam**（採用的來源）：Codex 執行，Low 71.37～Max 79.95。
- **Surge Riemann-bench**：76 → 80。
- **LiveBench**：Coding 89.1 → 88.6（新 release）。
- **Epoch**：新任務 Precision Chess 0.433，不是計分的 benchmark。
- **Scale PSI-Bench**（新 benchmark，未採用）：51.76 排第 1。
- OpenAI 官方頁沒有新的成績。

## DeepSeek-V4.1-Flash-1214

- **AA**：新增「DeepSeek V4.1 Flash 1214 (High)」profile。
- **Terminal-Bench**：新增 Claude Code 執行的 max 56.97。
- **LiveBench**：Coding 81.1 → 67.3，是整個 release 的重新評分。
- Fireworks SII（未採用）有 15 列，包括它轉載的 DeepSWE 80.0；DeepSWE 自己的檔案還沒有 1214。
- 沒有任何列被誤解析到 1017。

## 其他

- **`Ergo 1.0 (12/11/26)`（Vals）**：仍沒有 Amazon 官方頁提到它，繼續不對應。基礎的 Ergo 1.0 新增 ARC-AGI-2 55.42%。
- **Google** 發布 Gemini Titanium（資安模型，限核准夥伴）與 Gemini Live 1／Live Duplex 1；價格頁移除 Gemini 4 Argon 段落。
- **Terminal-Bench-Science** 的 README 由 119 題改為 123 題，版本號沒有變。

## 現役來源

| 來源                     | 畫面列數（前一次）                | 變化                                                                                                                                    |
| ------------------------ | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| AA                       | 806（801）；Decision 35（新參數） | Index v5.1 與 GDP.pdf v1.1（見上）；FrontierCode 2.0 欄位改名；新增 1214 (High)、Mistral 5 Flash、Koa Decisions、FrontierPhysics 9 列。 |
| LiveBench                | 33（48）                          | 新 release 2026-12-16：17 個模型移除，新增 Mistral 5 Flash／Nano；Coding 與 Design 重新評分。1.0 不變。                                 |
| ARC Prize                | —                                 | GPT-6.3 Astra 5 個檔位、Ergo 1.0 各新增 ARC-AGI-2；移除一筆人類團隊列。                                                                 |
| Agents Last Exam         | 21（20）                          | 新增 GPT-6.3 Astra 5 列。                                                                                                               |
| Surge GDP.xlsx           | 39（39）                          | 39 列中 36 列改分，多數上升（Gemini 4 Neon 43.1 → 50.9），頁面沒有版本標示。                                                            |
| Surge Riemann-bench      | 31（31）                          | 4 列上升（GPT-6.3 Astra、GPT-6.2 Astra 76 → 80 等）。                                                                                   |
| Epoch                    | —                                 | 依模型、benchmark、檔位比對：新增 22 列、移除 6 列（Gemma 4 31B 改名）、改值 1 列（1017 FrontierMath Tier 4 46.34 → 43.90）。           |
| Vals                     | 目錄 48（47）                     | 新增 46 列、移除 27 列（兩個 Community 頁下架、兩個新頁與 TTS benchmark，都是 `EXCLUDED`）；既有列沒有改值。                            |
| CWE-bench                | 27（25）                          | 新增 Gemini Titanium、MiniMax-M4 (max) 兩列，都不對應。                                                                                 |
| Terminal-Bench           | 60（59）                          | 新增 1214。                                                                                                                             |
| Scale AI4Sci-Bench       | 10（10）                          | 匯入失敗：主辦方 GitHub 圖已加入 GPT-6.3 Astra 兩列（12 列），頁面仍是 10 列。沿用 12-16 快照，頁面與快照相同。                         |
| Surge ComplexConstraints | 30（30）                          | 沒有變。                                                                                                                                |
| 其他 20 個來源           | 與前一次相同                      | 成績列都沒有變。                                                                                                                        |

## 12-17 程式修正的影響

ARC Prize「(Non-reasoning)」、Epoch `pro` 判斷、Vals 空白或 `.` 連結三項修正，今天沒有改變任何一列。ARC、Epoch、Vals 的差異都來自上游。

## 結論

現役來源有變，已匯入並完成 `pnpm data:release`。AA v5.1 造成前沿與預設集合明顯重排，依 AGENTS.md 停在審核階段。原始擷取、SHA-256 與逐欄差異見同名 [JSON](2026-12-18-benchmark-update-check.json) 與 `artifacts/research/2026-12-18-benchmark-check/`。
