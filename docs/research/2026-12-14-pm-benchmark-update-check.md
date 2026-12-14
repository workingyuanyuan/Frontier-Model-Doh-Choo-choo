# 2026-12-14 benchmark 聯網查核（第二輪）

距上午的查核（00:26 UTC）約 13 小時，於 13:27 UTC 重新抓取全部頁面與 32 個來源。上午的結果見 [2026-12-14 查核](2026-12-14-benchmark-update-check.md)。主要變化：

- **AA 補上 GPT-6.3 Astra 的 max 成績**：FrontierPhysics max 35.2%、xhigh 29.1%，以及第一筆 MKA（max 55.8）。AA 同時新增其他 7 個模型共 14 筆 FrontierPhysics 成績，並重算 11 筆 GDPval-AA。
- **`aa-top-2`～`aa-top-7` 的共同測試加入 FrontierPhysics（`aa-top-7` 以外另加 MKA）**，Overall 普遍下降 3～6 分，`aa-top-6`、`aa-top-7` 各有一組相鄰名次對調。預設集合 `aa-top-10` 不變。詳見[刷新報告](../refresh/2026-12-14-pm.md)。
- **DeepSeek 正式推出 `DeepSeek-V4.1-Flash-1214`**，取代 1017 成為 `deepseek-flash` 的服務版本。目前沒有任何採用的來源列出它，所以還沒登記。
- **GPT-6.3 Astra 在 Fireworks SII 有 4 筆新成績**（DeepSWE v1.1 76.11 等）。Fireworks 不是採用的來源，DeepSWE 主辦方的榜單沒有變。
- **`Ergo 1.0 (12/11/26)`（Vals）仍沒有 Amazon 官方證據**，繼續不對應。

## 範圍與基準

- **起始狀態**：main `edda233`（上午的刷新已合併），產品 `sha256:36aba8c225d5931224725ff907a108999713116bd00ebc7e9d904bb6cc6bffc8`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-14-pm` 上作業。本次在 aruru-x3d 上執行，工作目錄是 `artifacts/research/2026-12-14b-benchmark-check/`。
- **擷取方式**：沿用上午的 `fetch_all.py`（含 LiveBench 與 MiniMax 的網址修正），廠商頁 62 個、benchmark 主辦方與線索頁 57 個，與上午的原始檔比對。
  - 65 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理完成。
- **無法取得的頁面**：與上午相同的三頁。`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，DeepSeek 的 `news1106` 回 404。
- **工作分配**：Opus 子代理分別負責頁面差異比對與全部來源的刷新；另一個 Opus 子代理做獨立抽查。

## GPT-6.3 Astra

### 今天下午新出現的成績（都來自 AA）

| Benchmark        | 檔位  | 成績   | 狀態       |
| ---------------- | ----- | ------ | ---------- |
| FrontierPhysics  | max   | 35.18% | `INCLUDED` |
| FrontierPhysics  | xhigh | 29.07% | `INCLUDED` |
| MKA（Climb WSR） | max   | 55.82  | `INCLUDED` |

- FrontierPhysics 現在五個檔位都有成績；上午的 high／medium／low 沒有變。
- max 的兩筆屬於它的代表 profile，所以 FrontierPhysics 與 MKA 進入了前幾名集合的共同測試（見刷新報告）。
- 其他來源的 Astra 成績都沒有變；仍未收錄的來源與上午相同。

### 其他

- **Fireworks SII**（第三方，未採用）：`last_updated` 改為 2026-12-13，新增 4 筆 GPT-6.3 Astra：DeepSWE v1.1 76.11（25 個模型中第 1）、τ³-Banking 53.61、HealthBench Professional 62.88、SapienBench 63.3。這些是 Fireworks 自己跑的結果；DeepSWE 主辦方的匯出檔沒有變，也沒有 Astra。
- **OpenAI 官方頁**：只有 Persistent reasoning 指南多了 SDK 最低版本的說明，沒有新成績或價格變動。

## 其他模型

- **`DeepSeek-V4.1-Flash-1214`（DeepSeek，2026-12-14）**：
  - 官方 change log：「DeepSeek V4.1 Flash … has been updated to the latest version DeepSeek-V4.1-Flash-1214. The new model is now live across Web, App & API.」呼叫方式與價格不變。
  - 價格頁的 `MODEL VERSION` 由 `DeepSeek-V4.1-Flash-1017` 改為 `DeepSeek-V4.1-Flash-1214`。HF 有 `deepseek-ai/DeepSeek-V4.1-Flash-1214`（建立於 12-12）。
  - 廠商自報 Terminal Bench 4.1 61.1、Terminal Bench Science 0.1 46.5 等。DeepSeek 的發布頁不是採用的來源，不匯入。
  - `models.json` 只有 `deepseek-deepseek-v4-1-flash-1017`。1214 是官方公告的新 checkpoint，等有採用的來源列出它時，依這些官方證據登記為獨立身分，不併入 1017。目前沒有來源列出它。
  - 官方頁存進 evidence。
- **`MiniMax-M4-Highspeed`**：MiniMax 價格表新增的一列。官方介紹是「MiniMax-M4 高速版，同等效果」，屬於 M4 的服務方案，不是新模型。
- **`Ergo 1.0 (12/11/26)`（Vals）**：Bedrock model card、文件更新紀錄、支援模型頁、AWS What's New、HF `Amazon-FMR` 都與上午相同，只描述 12-01 上市的 `amazon.ergo-1.0`。繼續不對應。
- 其他廠商沒有新的前沿級文字模型。

## 現役來源

| 來源           | 畫面列數（上午） | 變化                                                                                                                                                                                                |
| -------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AA             | 800（800）       | 新增 17 列：FrontierPhysics 16 列、MKA 1 列（GPT-6.3 Astra max）。GDPval-AA 有 11 列改值，最多 0.12 個百分點；這 11 列正是新增 FrontierPhysics 的那些 profile，看來是 AA 重新校準。沒有刪除任何列。 |
| Epoch          | —                | 只有列序改變，整個目錄還原到 HEAD。                                                                                                                                                                 |
| FrontierCode   | 37／149          | 只有 manifest 註記裡的時間戳改變。                                                                                                                                                                  |
| 其他 29 個來源 | 與上午相同       | 成績列都沒有變。                                                                                                                                                                                    |

- 32 個匯入步驟第一次就全部成功，畫面列數都在匯入前以瀏覽器實測，全部與上午相同。
- AA 新增的 17 列全部解析到既有模型；AA 無法解析的名稱數維持 565。沒有新的未對應模型。
- 來源監測只有時間戳改變，沒有新的待審項目。AA 的 benchmark 目錄沒有增減。

### AA 新增的 FrontierPhysics 列

| 模型             | 檔位                                    | 成績                               |
| ---------------- | --------------------------------------- | ---------------------------------- |
| GPT-6.3 Astra    | max／xhigh                              | 35.18%／29.07%                     |
| Claude Fable 5.2 | xhigh（AA 標示「Default Fallback」）    | 32.00%                             |
| Gemini 4 Carbon  | low                                     | 12.00%                             |
| GPT-6.1 Terra    | xhigh／high／medium／low／non-reasoning | 10.22%／7.56%／6.13%／2.55%／3.67% |
| Grok 4.7         | high／low                               | 6.51%／3.18%                       |
| MiniMax-M4       | max                                     | 4.63%                              |
| Claude Haiku 5.5 | xhigh                                   | 2.94%                              |
| GPT-6 Luna       | medium／low                             | 1.85%／0%                          |
| GLM-5.4          | low                                     | 1.32%                              |

## 新 benchmark／版本與待查線索

| 線索                   | 內容                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------- |
| Terminal-Bench-Science | GitHub README 的任務數 112 → 113，版本號沒變。                                     |
| Fireworks SII          | 第三方彙整，GPT-6.3 Astra 的 DeepSWE v1.1 76.11。只作線索；等 DeepSWE 主辦方公布。 |
| AA `/evaluations` 頁   | 頁面改版，伺服器輸出的 HTML 由 465 KB 縮為 267 KB，解析出的 benchmark 目錄不變。   |

沒有新的 benchmark 或版本要使用者決定。

## 證據與覆蓋限制

- 「沒有變化」的判斷，以抓取頁面的內容差異與來源快照為準；擷取清單之外只查了 OpenAI 的七個 Astra 頁、Amazon 的五個頁面（Bedrock 三頁、AWS What's New、HF `Amazon-FMR`）、DeepSeek change log 與 HF。
- 新存的官方頁與 SHA-256 在 `artifacts/research/2026-12-14b-benchmark-check/web/evidence/SHA256SUMS`，我重新計算過，六個都相符。
- 獨立抽查結果見刷新報告。
