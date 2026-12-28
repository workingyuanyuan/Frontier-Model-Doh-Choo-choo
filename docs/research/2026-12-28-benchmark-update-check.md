# 2026-12-28 模型與 benchmark 查核

與 [12 月 27 日](2026-12-27-benchmark-update-check.md) 和 main `1f9d2bd5` 比較，現役來源沒有新增、移除或改變任何成績。Artificial Analysis 重估了 15 個模型設定的每題成本。37 組排名全部相同。詳見[刷新與抽查](../refresh/2026-12-28.md)和[逐頁查核紀錄](2026-12-28-benchmark-update-check.json)。原始擷取保存在 `artifacts/research/2026-12-28-benchmark-check/`。

## 模型

12 月 27 日查核之後，沒有找到主要廠商發布新的通用模型。

- [Kimi K3.2 Flash](https://platform.kimi.com/docs/guide/kimi-k3-2-flash-quickstart.md) 已在官方 API 平台開放，前一天的文件仍寫著尚未上線。每百萬 token 輸入 2 元、輸出 8 元人民幣。模型已登記，目前只有 AA 成績，仍未達兩個獨立組織的前沿資格。
- 騰訊於 12 月 24 日把 API 名稱 `hy4-flash` [改指 Hy4.1 flash](https://cloud.tencent.com/document/product/1729/97765)。現有 Hy4 Flash 成績都在改指之前匯入。之後新增或改變的 Hy4 Flash 列可能是 Hy4.1，採用前要先核對。
- 以下模型在 12 月 18 日至 23 日公開，本次首次記錄，只有自報成績：[INTELLECT-4](https://www.primeintellect.ai/blog/intellect-4)、[Agent-Venus 125B 與 35B](https://huggingface.co/inclusionAI/Agent-Venus-125BA6B)、[Sage-A1.5-27B](https://huggingface.co/InternScience/Sage-A1.5-27B)。均未登記身分。
- 火山引擎的 [12 月發布清單](https://docs.volcengine.com/docs/ark/model-release-announcement?lang=zh)列出 Seed 2.2 Turbo 和 Coze 2.2 Turbo，沒有公布成績。
- [Uni-Merge Qwen4 35B](https://huggingface.co/inclusionAI/Uni-Merge-Qwen4-35B-A3B-General-10in1) 的模型卡刪除了 19 項總平均，前一天報告引用的 75.13% 至 77.64% 已不在頁面上。

## 現役來源的方法與限制

- **Scale AI4Sci 需要決定。** [官方榜](https://labs.scale.com/leaderboard/ai4sci)現在每個模型只列一列，標籤直接寫明 harness 和檔位，共 9 列。[官方圖表](https://github.com/scaleapi/ai4sci-benchmark-public)仍有 12 列，多出四組 high，缺少 Claude Opus 5.6。現行規則要求兩者列數相同，因此等待不會自行解決。榜上的 GPT-6.3 Astra Max 34.0、Claude Opus 5.6 Max 32.7 都不在 12 月 16 日的快照中。另有未合併的[更正](https://github.com/scaleapi/ai4sci-benchmark-public/pull/3)，擬把 Gemini 4 Carbon High 由 11.7 改為 11.0，官方榜目前仍是 11.7。
- [GBench 2.0](https://gertlabs.com/rankings) 的 35 列全部是 high。頁面有三段計分說明，沒有題數、重複次數或檔位規則，也沒有獨立的方法文件。判定兩個重新評估條件都未達成，維持凍結。
- [FrontierCode](https://cognition.com/frontiercode) 1.1 匯出仍是 404，沿用 141 筆。另一個官方檔案只有 8 個模型、36 組設定，其中 35 組與現有分數相同。2.0 沒有變動。
- AA API 仍回傳 410，採用網頁資料。

## 值得追蹤的評測

以下評測首次記錄，均未新增計分規則。

- [APEX-Agents Pro](https://www.mercor.com/apex/apex-agents-pro-leaderboard/)（Mercor，12 月 17 日）有 200 項長程專業工作，每項跑四次。GPT-6.3 Astra Max 73.1%、Claude Opus 5.6 Max 67.6%、GPT-6.2 Astra Max 65.0%。
- [CoworkerBench](https://www.mercor.com/apex/coworker-bench-leaderboard/)（Mercor，12 月 8 日）有 100 項與模擬同事協作的工作，每項跑三次。GPT-6.3 Astra Max 71.3%、Gemini 4 Neon xHigh 62.3%、Claude Opus 5.6 Max 60.7%。
- [OpenWorldEngineer](https://www.mercor.com/apex/open-world-engineer-leaderboard/)（Mercor，發布日未知）有 26 項工程任務，每次 4 至 18 小時，跑八次。GPT-6.3 Astra Max 88.5%、Claude Opus 5.6 Max 74.9%。
- [PreTrainBench](https://pretrainbench.org/)（12 月）讓代理用 16 張 H100 在 24 小時內從頭訓練語言模型，每組跑三次。10 組中 GPT-6.3 Astra 37.3 居首，Gemini 4 Neon 35.6。[Epoch](https://epoch.ai/benchmarks/pre-train-bench/review) 已審查方法，但沒有提供成績資料。
- [SWE-Bench-ProMax V2.0.1](https://swe-bench-promax.github.io/)（12 月 26 日）有 80 項跨檔重構，9 組設定各跑三次。Claude Opus 5.6 xhigh 37.92% 居首，前八組相差 6.25 個百分點。
- [webProgramBench](https://webprogrambench.com/)（12 月 28 日開源）要求重建 40 個網站，只比較 5 個模型。GPT-6.3 Astra 41.02% 居首，沒有一個網站完全通過。
- [Digital Tycho](https://arxiv.org/abs/2612.40894)（12 月 22 日提交）比較 19 組設定推導物理定律的能力。GPT-6.3 Astra Max 87.45 居首，作者說明現有抽樣不足以確立穩定排名。

其餘候選（CADFlow、EvolvingResearch、DogmaBench、WEDex、QuickGameBench）與略過原因見 JSON。

## 查核範圍

重抓前一天的 245 頁並比對文字，另由三位代理分別搜尋廠商、主辦方和新評測，三位未參與搜尋的代理逐項複核，再做一次缺口檢查。ByteDance Seed、LongCat 和 Upstage 的更新頁讀不到內容。arXiv 查核時最新仍是 12 月 25 日的清單，之後公布的論文未涵蓋。
