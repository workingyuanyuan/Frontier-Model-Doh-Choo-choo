# 2026-12-15 benchmark 聯網查核

距 12-14 第二輪查核（13:27 UTC）約 13 小時，於 02:19 UTC 重新抓取全部頁面與 32 個來源。前一次結果見 [2026-12-14 第二輪查核](2026-12-14-pm-benchmark-update-check.md)。主要變化：

- **Epoch 首次收錄 GPT-6.3 Astra**：max 檔位 9 項成績，包括 GPQA Diamond 96.5%、FrontierMath Tiers 1-3 94.4%、Tier 4 100%、AIME 100%。這些測試因此進入前幾名集合的共同測試，**預設集合由 `aa-top-10` 縮為 `aa-top-8`**，名次也有變動。詳見[刷新報告](../refresh/2026-12-15.md)。
- **LiveBench 2.0 收錄 `DeepSeek-V4.1-Flash-1214`**，7 個子項都有成績。依 12-14 起的官方證據把它登記為獨立模型，不併入 1017。
- **AA 推出新 benchmark ATLAS-Finance-AA**（12-14，不在 Intelligence Index 內）。早上的刷新沒有匯入；使用者同日決定採用，整合見[ATLAS-Finance-AA 刷新報告](../refresh/2026-12-15-aa-atlas-finance.md)。
- **AA 另有 17 筆 FrontierPhysics 新成績與 16 筆 GDPval-AA 小幅修訂**，都不是 GPT-6.3 Astra。
- **`Ergo 1.0 (12/11/26)`（Vals）仍沒有 Amazon 官方證據**，繼續不對應。

## 範圍與基準

- **起始狀態**：main `23a57fb`（PR #120 的資料與 PR #121 的文件修正都已合併），產品 `sha256:0986855d8a1a18dab744959a85788d5b02b05204be2e5609f682b1c18b57d398`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-15` 上作業。本次在 aruru-x3d 上執行，工作目錄是 `artifacts/research/2026-12-15-benchmark-check/`。
- **擷取方式**：沿用前一次的 `fetch_all.py`，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，與前一次的原始檔比對。
  - 87 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理完成。
  - 比對方法比前一次多納入 HTML 屬性文字（`headline`、`aria-label` 等）；不納入就看不到 Google 部落格新卡片的標題。
- **無法取得的頁面**：`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，DeepSeek 的 `news1106` 回 404，與前一次相同。另外 LiveBench 的 bundle 網址 `main.cc7b26fc.js` 改回 404：首頁改載入 `main.e1431949.js`，子代理另行抓取比對，我已把下次用的網址改好。
- **工作分配**：Opus 子代理分別負責頁面差異比對與全部來源的刷新；另一個 Opus 子代理做獨立抽查。

## GPT-6.3 Astra

### Epoch 的新成績（採用的來源）

Epoch 的 `benchmarks.csv` 新增 11 列「GPT-6.3 Astra (max)」，版本日期 2026-12-11。其中 9 列屬於已計分的 benchmark，以 `INCLUDED` 匯入：

| Benchmark                    | 成績   |
| ---------------------------- | ------ |
| GPQA Diamond                 | 96.53% |
| AIME                         | 100%   |
| FrontierMath Tiers 1-3 v2    | 94.39% |
| FrontierMath Tier 4 v2       | 100%   |
| SimpleQA Verified            | 76.4%  |
| Chess Puzzles                | 85%    |
| Mystery Game Puzzles         | 97%    |
| Furniture Assembly           | 89.17% |
| EBR-Bench（before practice） | 99.05% |

- 另兩列 FrontierMath-Erdos 30.9% 與 EBR-bench 100% 不屬於已計分的 benchmark，沒有匯入。
- 兩項 100% 看起來偏高，但同一張表裡 Claude Fable 5.2、GPT-6.2 Astra、GPT-6.1 Sol 的 Tier 4 也是 100%，屬於這個測試目前的上限。抽查者對照 Epoch 的即時資料確認數值相符（見刷新報告）。
- 這 9 列都是 Astra 代表 profile（max）的明示檔位，因此進入前幾名集合的共同測試。

### 其他

- **AA ATLAS-Finance-AA**（新 benchmark，12-15 決定採用）：GPT-6.3 Astra (Max) Pass Rate 29.3%、Rubric Score 73.6%，17 個模型中第 1。
- **Vals 研究文章**（12-11 發表，今天首次從新的網站導覽連到）：Astra 在 Vals Index 的成績依檔位為 Low 56.3%、Medium 66.1%、High 68.0%、Extra High 69.2%、Max 71.7%。Max 值與 Vals 榜單上已收錄的相同；其他檔位文章說明不在榜單上，不匯入。
- **Fireworks SII**（第三方，未採用）：新增 4 筆 Astra 成績（DeepFinance 64.7 等），只作線索。
- **OpenAI 官方頁**：沒有新的成績、價格或 system card 更新。
- AA 等其他來源的 Astra 成績都沒有變。

## 其他模型

- **`DeepSeek-V4.1-Flash-1214`（DeepSeek，2026-12-14）**：
  - LiveBench 2.0 的 2026-11-06 版榜單新增一列 `deepseek-v4.1-flash-1214`：reasoning 91.1、research 82.4、coding 81.1、data-analysis 79.4、design 77.4、browser 70.8、long-agentic 45.8。網站另顯示 Overall 72.6、每題成本 $0.151。
  - 官方證據：DeepSeek 12-14 的發布文 [`news261214`](https://api-docs.deepseek.com/news/news261214)「DeepSeek-V4.1-Flash-1214: More Autonomy, Less Effort」、change log、價格頁的 `MODEL VERSION`，以及 HF `deepseek-ai/DeepSeek-V4.1-Flash-1214`。
  - 已依這些證據在 `models.json` 新增 `deepseek-deepseek-v4-1-flash-1214`（發布日 2026-12-14），只放精確的名稱 alias，沒有併入 1017。
  - 其他來源都還沒有 1214：AA 的模型頁 404，Vals、Epoch 也沒有。各來源原有的不帶版本「DeepSeek V4.1 Flash」仍不對應，沒有改動。
  - OpenRouter 也上架了它（$0.10／$0.40 每百萬 token），不是採用的來源。
- **`Ergo 1.0 (12/11/26)`（Vals）**：AWS What's New、Bedrock model card、HF `Amazon-FMR` 都沒有變，只描述 12-01 上市的 `amazon.ergo-1.0`。繼續不對應。
- **不是新模型**：OpenAI Skydive 與 Google 的 Gemini agent 是產品；Gemini 4 Live 從 12-02 起就在 Google 的模型頁上。
- 其他廠商沒有新的前沿級文字模型。

## 現役來源

| 來源               | 畫面列數（前一次） | 變化                                                                                                                                                      |
| ------------------ | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AA                 | 800（800）         | 新增 17 列 FrontierPhysics；GDPval-AA 有 16 列改值，最多 0.06 個百分點。沒有刪除任何列，也沒有 Astra 的列改變。                                           |
| Epoch              | —                  | 依模型、benchmark 與檔位比對：新增 10 列（GPT-6.3 Astra 9 列，Muse Wonder 的 Chess Puzzles 52%），沒有改值或刪除。ID 內含列號，所以按 ID 看起來大量增減。 |
| LiveBench 2.0      | 48（47）           | 新增 `deepseek-v4.1-flash-1214` 7 列與 2 筆成本；其餘只有網址的快取參數改變。                                                                             |
| Surge Chartography | 46（46）           | Hy Hy4 (High reasoning) 49.2 → 56.6。這個名稱本來就不對應，不影響產品。                                                                                   |
| Vals               | —                  | 新增 ClaimBench `decision/clef-2`（`EXCLUDED`、不對應）；ClaimBench 頁日期改為 12-14；legal-research 4 筆未採用的成本改值。成績列沒有變。                 |
| SWE Atlas          | 34（34）           | 只有 provenance 定位字串改變。                                                                                                                            |
| Terminal-Bench     | 59（59）           | Copilot Fusion 的發布時間改變，數值不變。                                                                                                                 |
| 其他 25 個來源     | 與前一次相同       | 成績列都沒有變。                                                                                                                                          |

- 32 個匯入步驟第一次就全部成功，畫面列數都在匯入前以瀏覽器實測，只有 LiveBench 2.0 由 47 變 48。
- 登記 1214 後我依 OPERATIONS §3 離線重建來源；`biobasicsbench` 只有列序改變，整個目錄還原成 HEAD。重建後的差異和子代理的結果一致，只多了 LiveBench 1214 的 2 筆成本。
- AA 新增的 17 列全部解析到既有模型；AA 無法解析的名稱數維持 565，Intelligence Index 沒有新的未對應名稱。

### AA 新增的 FrontierPhysics 列

| 模型              | 檔位                                             | 成績                          |
| ----------------- | ------------------------------------------------ | ----------------------------- |
| Claude Fable 5.2  | medium／low（AA 標示「Default Fallback」）       | 28.06%／22.84%                |
| Claude Opus 5.5   | xhigh／high／medium／low（「Default Fallback」） | 22.74%／17.71%／15.54%／5.56% |
| Claude Sonnet 5.5 | xhigh／high／medium／low（「Default Fallback」） | 18.40%／13.45%／4.73%／1.26%  |
| Gemini 4 Carbon   | medium                                           | 15.58%                        |
| Muse Ember 1.1    | max                                              | 7.04%                         |
| GPT-6 Luna        | high                                             | 2.71%                         |
| MiniMax-M4        | low                                              | 2.58%                         |
| Muse Ember        | xhigh                                            | 2.06%                         |
| Claude Haiku 5.5  | low／medium                                      | 2.09%／1.93%                  |

這 17 列都沒有被任何集合採用；GDPval-AA 改值的 16 列也一樣。

## 新 benchmark／版本與待查線索

| 線索                    | 內容                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AA ATLAS-Finance-AA** | AA 對 Handshake AI 的 ATLAS-Finance 的實作，12-14 推出：100 題（50 題公開、50 題保留），每題 3 次，主指標 Pass Rate，Stirrup harness，評審模型 Claude Sonnet 5.5。17 個模型，前幾名 GPT-6.3 Astra 29.3、Claude Fable 5.2 24.7、Claude Opus 5.5 24.0。不在 Intelligence Index 內。**使用者 12-15 決定採用**，整合見[刷新報告](../refresh/2026-12-15-aa-atlas-finance.md)。 |
| Vals 社群 benchmark     | 三個標題改名（SalesBench → SalesBench Finance 等），從目錄頁消失但個別頁面仍在。都是未計分的社群 benchmark。                                                                                                                                                                                                                                                              |
| Fireworks SII           | 第三方彙整，GPT-6.3 Astra 的 DeepFinance 64.7 等。只作線索。                                                                                                                                                                                                                                                                                                              |

## 證據與覆蓋限制

- 「沒有變化」的判斷，以抓取頁面的內容差異與來源快照為準；擷取清單之外只查了 LiveBench 新 bundle 與資料檔、AA 的 ATLAS-Finance-AA 頁、Vals 的 Astra 研究文章、Surge DayJob Accounting、OpenRouter 模型清單、HF 搜尋、Amazon 的三個頁面，並做了三次網路搜尋。
- 新存的官方頁與 SHA-256 在 `artifacts/research/2026-12-15-benchmark-check/web/evidence/SHA256SUMS`，我重新計算過，三個都相符；`extra/` 的檔案也都相符。
- 獨立抽查結果見刷新報告。
