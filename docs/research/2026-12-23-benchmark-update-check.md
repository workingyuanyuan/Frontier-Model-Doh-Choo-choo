# 2026-12-23 benchmark 聯網查核

距 12-22 查核（02:06 UTC）約 29 小時，於 06:48～06:57 UTC 重新抓取固定頁面，並刷新全部來源。前一次結果見 [2026-12-22 查核](2026-12-22-benchmark-update-check.md)。

- **Claude Opus 5.6 與 Sonnet 5.6 新登上 LiveBench 與 Terminal-Bench 官方榜**；Opus 5.6 另有 Surge 九個榜。
- **Kimi K3.2 Flash 進入 AA Intelligence Index**（42.86），已登記。
- **GBench 改版為 2.0，舊榜已下架**，使用者決定凍結舊成績、觀察 2.0。
- **Gemini Helium 首次有 Epoch 成績**。

## 範圍與基準

- **起始狀態**：main `f05cec2`（PR #138），產品 `sha256:2d6cfe1a3ad481cfed2591eccf5eab4c98fb000f00350fa6e4835414b313f2d0`。
- **擷取**：廠商頁 68 個、benchmark 主辦方與線索頁 58 個，與 12-22 的原始檔比對。92 個有變動的檔案都有結論，沒有缺漏。今天新增 SubQ 首頁與 AA-3D v2 兩個固定頁面。
- **網址修正**：LiveBench 的程式檔網址改變，已換成新檔並比對。GBench 舊模式失效，改抓 composite，因此今天沒有可比對的舊檔。
- **無法取得**：Perplexity WANDR 仍回 403。
- **工作分配**：Opus 子代理分別負責頁面比對與來源刷新，另一個 Opus 子代理做獨立抽查。Kimi 與 Mistral 的身分證據由我核對。

## Claude 5.6 在各榜的狀態

| 榜單                      | Opus 5.6                         | Sonnet 5.6           |
| ------------------------- | -------------------------------- | -------------------- |
| LiveBench（max）          | 87.4，第 1                       | 82.8，第 5           |
| Terminal-Bench 4.1（max） | 70.3，第 2                       | 69.4，第 3           |
| Surge                     | 九個榜，DAYJOB Finance 51.2 第 1 | 未收錄               |
| GBench 2.0 綜合（high）   | 59.6，第 4（未匯入）             | 49.6，第 6（未匯入） |

**仍未收錄兩者**：Scale 三個榜、FrontierSWE、DeepSWE、MaxxBench、CWE-bench、Agents' Last Exam、AA Decision Index、AA-3D v2。LiveBench 註明，安全機制拒答的步驟由較早的模型代答。

## 模型

| 模型                            | 狀態                                                                                                                                            | 處理               |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Kimi K3.2 Flash                 | [官方公告](https://www.kimi.com/en/blog/kimi-k3-2-flash)日期 2026-12-22（昨天擷取時顯示 12-21）。API ID `kimi-k3.2-flash`，API 與權重尚未開放。 | 已登記             |
| GPT-6.2 Cyber                   | 沒有任何榜單收錄                                                                                                                                | 有來源收錄時再登記 |
| GPT-Ada                         | 官方仍沒有公布 API ID 與價格，沒有新成績                                                                                                        | 已登記，無變化     |
| NVIDIA-Nemotron-Labs-Dory2.0-4B | [模型卡](https://huggingface.co/nvidia/NVIDIA-Nemotron-Labs-Dory2.0-4B-BF16)，2026-12-22，4B 開放權重，沒有榜單收錄                             | 有來源收錄時再登記 |

其他追蹤廠商在這段期間沒有發現新的語言模型。

## 新 benchmark 與改版

| 項目                                                                          | 內容                                                                                             | 狀態                                                                           |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| [GBench 2.0](https://gertlabs.com/rankings)                                   | 35 個模型，分 Coding、電機工程、化學，全部以 `high` 檔執行。沒有找到方法文件。                   | 使用者決定列入觀察，見[刷新報告](../refresh/2026-12-23.md#使用者決定gbench-20) |
| VIALS-AA v2                                                                   | 題數由 161 增為 211，新增 50 題不公開                                                            | 未採用的測試，記錄改版                                                         |
| [AA-InboxBench](https://artificialanalysis.ai/evaluations/aa-inboxbench)      | 新測試，15 個不公開情境、27 個模型。GPT-6.3 Astra 60.0、Opus 5.6 53.3。每題佔 6.7 分，解析度低。 | 候選，採用需使用者決定                                                         |
| [Enterprise Atlas: Agentic Co](https://labs.scale.com/leaderboard/agentic-co) | Scale 新榜，55 題、14 個模型。Gemini 4 Neon 23.6 居首，誤差 ±8.8。                               | 候選，採用需使用者決定                                                         |
| [CWE-sweep v0](https://cwe-sweep.collinear.ai/)                               | 只有 7 個模型                                                                                    | 觀察                                                                           |

## 其他觀察

- **Gemini Helium**：Epoch 收錄 9 項，其中 8 項計分。
- **Scale AI4Sci-Bench**：頁面 10 列、主辦方圖 12 列，雙方都沒有更新，匯入仍失敗。
- **LiveBench**：最新版仍是 12-16，只在同一版加入三個模型。

## 結論

現役來源有變，已匯入並完成 `pnpm data:release`，結果見[刷新報告](../refresh/2026-12-23.md)。原始擷取、SHA-256 與逐頁結論見同名 [JSON](2026-12-23-benchmark-update-check.json) 與 `artifacts/research/2026-12-23-benchmark-check/`。
