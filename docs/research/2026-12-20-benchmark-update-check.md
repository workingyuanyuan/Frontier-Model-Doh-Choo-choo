# 2026-12-20 benchmark 聯網查核

距 12-19 查核（04:54 UTC）約 30 小時，於 11:25 UTC 重新抓取全部頁面與 32 個來源。前一次結果見 [2026-12-19 查核](2026-12-19-benchmark-update-check.md)。今天變化很少：

- **Terminal-Bench 新增 Gemini Helium**：`Gemini Helium`、Antigravity CLI、xhigh，解題率 60.61%（330 次試跑成功 200 次），在 74 個組態中排第 11。這是今天唯一新增、會計分的成績列。
- **追蹤中的廠商都沒有發布新模型**，AA 自 12-18 起也沒有新公告或 changelog。
- **AA Intelligence Index v5.1 仍是 94 列**，與 12-19 相同，評測頁仍寫「29 of 96 models」。
- 不在固定清單上的 NVIDIA **Nemotron-Labs Cascade-3-30B-A3B**（12-18 發布，30B MoE 開放權重）沒有出現在任何現役來源，不登記。

## 範圍與基準

- **起始狀態**：main `d112dc2`（PR #131，12-19 刷新與 Gemini Hydrogen 別名已合併），產品 `sha256:e6f9556d37b35f3737cbcaad43a050e5aea1961dcc37fb1fc4984600a33b55df`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-20` 上作業。工作目錄是 `artifacts/research/2026-12-20-benchmark-check/`，匯入基準同時保存了 `data/sources` 與 `data/source-monitoring`。
- **擷取方式**：沿用前一次的 `fetch_all.py`，廠商頁 67 個、benchmark 主辦方與線索頁 57 個，與 12-19 的原始檔比對。
  - 76 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。
  - Moonshot 價格頁在記錄的那次擷取中讀取逾時，只對這一頁以 90 秒逾時重抓，內容與 12-19 只差建置雜湊。
  - DeepMind 三個頁面這次的傳輸壓縮方式與前一次不同，解壓後與 12-19 逐位元組相同。
- **無法取得的頁面**：`ai.meta.com/blog/` 回 400，DeepSeek 的 `news1106` 回 404，Perplexity WANDR 回 403，與前一次相同。
- **沒有查的頁面**：Arena 沒有抓；Scale RSI-Bench 沒有在比對中渲染（刷新時實測仍是 13 列）。
- **工作分配**：Opus 子代理分別負責頁面差異比對與全部來源的刷新，另一個 Opus 子代理做獨立抽查。

## Gemini Helium 的第三方成績

| 來源                                                                       | 12-20 狀態                      |
| -------------------------------------------------------------------------- | ------------------------------- |
| Terminal-Bench                                                             | **新增**：xhigh 60.61%          |
| AA、LiveBench、Vals、Surge、FrontierCode、FrontierSWE、Zapier              | 12-19 已有，數值不變            |
| Epoch                                                                      | 沒有（CSV 2,142 列中 0 次出現） |
| ARC Prize、SWE Atlas、AI4Sci、ALE、DeepSWE、GertLabs、MaxxBench、CWE-bench | 沒有                            |

Epoch 還沒有 Helium 的成績，所以預設集合 `aa-top-10` 的共同測試仍只有 AA 的 9 項（見 12-19 報告的「已知未解」）。

## Google 顯示名稱改名

Google 的 API 文件已改稱「Gemini Hydrogen／Carbon／Neon」。以 `\bGemini (Hydrogen|Carbon|Neon)\b`（不含「4」）搜尋所有線索頁與補充頁原始檔，**0 筆**；刷新後所有來源的 rawName 也沒有這些名稱。第三方來源仍用「Gemini 4 …」，不需要新增別名。

## AA

- Intelligence Index v5.1：94 列可用（另有 `Gemini Helium (Minimal)` 一列依 Minimal／Low 規則排除），42 個模型，與 12-19 相同。32 個 benchmark 的列數全部不變。
- 沒有名為 `Command A`（不帶加號）的模型，12-19 記下的 ID 相撞風險沒有發生。
- Command A+、Mistral 5 Nano、Tencent Hy4 Flash 今天從一般清單就抓得到，`releases` 清單補抓 0 頁。
- AutomationBench-AA 的標示由「1.5」改為「v1.5」，同一版本，仍不物化。
- Helium 4 個檔位的 Index 列，`sourceUrl` 改指向各檔位的模型頁，數值不變。

## 其他觀察

- **Epoch**：CSV 由 2,122 列增為 2,142 列，新增 19 列 Precision Chess 與 1 列 MirrorCode（`hy4-fp8-modal_high`），兩者都不是本站計分的 benchmark；既有列沒有改值。計分資料只有列序改變，整個目錄還原成 HEAD。
- **Vals**：目錄頁仍沒有連到 SalesBench；12-19 的修正讓它照常擷取，28 列都在。
- **Scale AI4Sci-Bench**：頁面 10 列、主辦方 GitHub 圖 12 列，兩者都與 12-19 逐位元組相同，第三天匯入失敗，沿用 12-16 快照。
- **Terminal-Bench-Science**：README 的題數由 123 增為 129，沒有新成績。
- **Terminal-Bench**：Muse Spark 1.3 多了成本 $2.0k，分數 14.85 不變。

## 新模型候選（未登記）

| 名稱                            | 廠商   | 官方來源                                                                                                             | 發布日     | 判定                                                     |
| ------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------- |
| Nemotron-Labs Cascade-3-30B-A3B | NVIDIA | [研究頁](https://research.nvidia.com/labs/nemotron/nemotron-cascade-3/)、HF `nvidia/Nemotron-Labs-Cascade-3-30B-A3B` | 2026-12-18 | 沒有任何現役來源的成績，不登記；證據存於 `web/evidence/` |
| Chronos-3-synth（5 個尺寸）     | Amazon | 只有 HF 列表                                                                                                         | 不明       | 時間序列預測模型，不是 LLM                               |

BenchLM 的發布清單在 12-18 之後只有 Gemini Helium、Muse Glimmer 1.5 與 GPT-Live-1.2，前兩者已登記，GPT-Live-1.2 沒有出現在任何現役來源。

## 結論

現役來源只有 Terminal-Bench 新增一列，已匯入並完成 `pnpm data:release`，結果見[刷新報告](../refresh/2026-12-20.md)。原始擷取、SHA-256 與逐頁結論見同名 [JSON](2026-12-20-benchmark-update-check.json) 與 `artifacts/research/2026-12-20-benchmark-check/`。
