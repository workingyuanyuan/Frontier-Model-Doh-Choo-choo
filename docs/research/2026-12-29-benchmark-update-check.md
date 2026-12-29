# 2026-12-29 模型與 benchmark 查核

與[昨日查核](2026-12-28-benchmark-update-check.md)及同日更新的 [AI4Sci 正式榜](../refresh/2026-12-28-ai4sci.md)比較，**AA 新增兩個既有模型的六組測試設定，37 組排行榜均未變動。** 詳見[刷新報告與抽查](../refresh/2026-12-29.md)及[逐欄差異與網頁索引](2026-12-29-benchmark-update-check.json)。

## 現役來源

[Artificial Analysis 12 月 28 日更新](https://artificialanalysis.ai/changelog)新增下列結果。Index 為 v5.1.1，成本為每題美元，兩者都不納入看板總分。Kimi 的 xHigh 指數較高，但 High 在 Terminal-Bench 4.1 和 GDP.pdf 都略勝。

| 模型                                                                                               | 檔位   | Index | 每題成本 | Terminal-Bench 4.1 | GDP.pdf |
| -------------------------------------------------------------------------------------------------- | ------ | ----: | -------: | -----------------: | ------: |
| [Kimi K3.2 Flash](https://artificialanalysis.ai/models/kimi-k3-2-flash)                            | Low    | 27.87 |    0.348 |             35.86% |   38.4% |
| Kimi K3.2 Flash                                                                                    | Medium | 33.11 |    0.585 |             46.97% |   43.8% |
| Kimi K3.2 Flash                                                                                    | High   | 39.47 |    0.800 |             54.55% |   50.4% |
| Kimi K3.2 Flash                                                                                    | xHigh  | 40.68 |    0.964 |             52.53% |   49.4% |
| [DeepSeek V4.1 Flash 1214](https://artificialanalysis.ai/models/deepseek-v4-1-flash-non-reasoning) | 非推理 | 25.32 |    0.722 |             28.79% |   18.4% |
| DeepSeek V4.1 Flash 1214                                                                           | Low    | 35.37 |    0.771 |             45.96% |   37.8% |

- AA 原先的非推理版網址改指 1214。以 AA 內部識別碼和發布日核對，[9 月 10 日版](https://artificialanalysis.ai/models/deepseek-v4-1-flash-0910-non-reasoning)原有十筆成績全數保留。兩版在 Terminal-Bench 4.1 的 5.56% 和 28.79% 不可當成同一模型的修分。
- [Epoch](https://epoch.ai/eci) 更新 262 筆 ECI，移除 GPT-3.5 Turbo（Jan 2024）的指數列，個別測試成績不變。[Scale AI4Sci](https://labs.scale.com/leaderboard/ai4sci) 九列均與昨晚更新後一致。
- [GBench 2.0](https://gertlabs.com/rankings) 的 35 列仍全為 High，頁面只列三段方法摘要，未找到獨立方法文件。舊榜繼續凍結。
- Mercor 的 [APEX-Agents Pro](https://www.mercor.com/apex/apex-agents-pro-leaderboard/)、[CoworkerBench](https://www.mercor.com/apex/coworker-bench-leaderboard/) 和 [OpenWorldEngineer](https://www.mercor.com/apex/open-world-engineer-leaderboard/) 均回傳 HTTP 403，繼續暫緩。昨日 APEX-Agents Pro 引述的是 100 題公開子集，不能代表全 200 題。

## 模型與服務

查核主要廠商公告、Hugging Face 官方帳號及 OpenRouter 目錄後，未找到昨日查核後新發布的主要通用或程式模型。

- [Arena WebDev](https://arena.ai/leaderboard/code/webdev/models/seed-2.2-turbo-6dve) 的 12 月 28 日總榜已有 Seed 2.2 Turbo，1,671 ± 13 分，在 179 個模型排第 28。直接讀取回傳 403，數字依官方頁搜尋索引和 [BenchLeader](https://www.benchleader.com/models/seed-2-2-turbo) 交叉核對。未找到 Coze 2.2 Turbo 的正式榜單。
- [Inception](https://docs.inceptionlabs.ai/support/wind-down) 公告 Mercury API 於 12 月 28 日後停止服務，保留歷史成績。[Upstage](https://console.upstage.ai/docs/models/history) 的 Solar Mini 4 舊別名已於 12 月 3 日改指 4.5，固定版將於韓國時間 12 月 30 日停用。後續新成績須核對版本。
- [LLaDA3.0-Live](https://huggingface.co/inclusionAI/LLaDA3.0-Live) 於 12 月 28 日公開權重。這款中英雙工語音模型自報 Conversational Dynamics 94.3/100、Full-Duplex-Bench v3 Pass@1 53.0%。同日公開的 [MAGI-2](https://huggingface.co/sand-ai/MAGI-2) 用於影音生成。兩者都不列入通用模型排名。

## 其他評測

[Fireworks](https://fireworks.ai/specialized-intelligence-index/api/index.json) 為 Claude Sonnet 5.6 增加五項成績，其中 [HealthBench Professional](https://fireworks.ai/specialized-intelligence-index/benchmarks/healthcare/healthbench-professional) 八次平均 72.76%，超過 GPT-6.2 Astra 的 67.08%。另四項為 CorporateBench、Redline、τ³ Banking 和 DeepSWE v1.1。這些是 Fireworks 的評測。[Terminal-Bench-Science](https://github.com/harbor-framework/terminal-bench-science) 主分支題數由 135 增至 137，AA 仍使用 0.1 版。

以下為 12 月 29 日 arXiv 清單中值得追蹤的候選。日期為提交日，尚未納入計分。

| 評測                                                         | 結果與限制                                                                                                                                                 |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [AgentEDA-Bench](https://arxiv.org/html/2612.44003v1)，12/27 | 140 項硬體設計任務，Opus 5.6 通過 117 項，GPT-6.3 Astra 通過 113 項。兩者在共用 Harbor 的 98 題均通過 90 題。100 題曾依先前結果篩選難度。                  |
| [LiveTrainBench](https://arxiv.org/html/2612.44999v1)，12/28 | 8 種神經網路訓練工作，依觀察到的上限正規化後，Gemini 4 Neon High 69.9%、GPT-6.2 Astra xHigh 66.1%、GPT-6.3 Astra xHigh 64.9%。結果受基準點和執行環境影響。 |
| [MT-Marathon](https://arxiv.org/html/2612.44844v1)，12/28    | 17 個模型處理 60 項中英翻譯委託。GPT-6 Astra 通過 55.7% 的交付件，整項委託通過率僅 10.8%。題目限定為 GPT-6.1 Sol 在兩套環境都失敗的案例。                  |
| [HistRA-Bench](https://arxiv.org/html/2612.43716v1)，12/27   | 1,319 道中國史選擇題。Gemini 4 Neon 閉卷 88.5%、開卷 96.7%，GPT-6.3 Astra 為 86.0%、95.0%。開卷每題最多搜尋五次及查閱五個頁面。                            |
| [Tangram Arena](https://arxiv.org/html/2612.42529v1)，12/26  | 12 個代理解 300 題。GPT-6.3 Astra 辨識率 83.1%、設計分 6.49/10。三個模型評審也參賽，論文另查自評偏差。                                                     |
| [CineCodeBench](https://arxiv.org/html/2612.44383v1)，12/28  | 七個代理重製或改編影片，共 411 項任務。嚴格評分下 GPT-6.2 Sol 得 59.1 分，Gemini 4 Neon 得 50.3 分，兩者的執行環境不同。                                   |

## 查核範圍

重查昨日固定清單 245 頁及額外 358 頁，分別有 229 和 358 頁回傳 200。其餘為受限頁面、舊連結或停用的查詢，狀態逐頁列在 JSON。另由兩位代理分別檢索廠商與新評測，涵蓋 arXiv 的 AI、CL、CV、LG、SE 五類，當日列目去重後 1,248 筆。原始擷取及雜湊保存在 `artifacts/research/2026-12-29-benchmark-check/web/`。可抓取的頁面仍可能只提供部分內容。
