# 2026-12-27 模型與 benchmark 查核

與 [12 月 26 日](2026-12-26-benchmark-update-check.md) 和 main `8aa03332` 比較，現役來源沒有新增或移除成績，成本也沒有改變。37 組排名全部相同。詳見[刷新與抽查](../refresh/2026-12-27-benchmark.md)和[逐頁查核紀錄](2026-12-27-benchmark-update-check.json)。原始擷取保存在 `artifacts/research/2026-12-27-benchmark-check/`。

## 模型

- [inclusionAI Uni-Merge Qwen4 35B A3B General 10in1](https://huggingface.co/inclusionAI/Uni-Merge-Qwen4-35B-A3B-General-10in1) 於 12 月 27 日公開。官方模型卡的 19 項平均由基底的 75.13% 升至 77.64%。尚未找到可對應的獨立榜單成績，未納入排名。
- [AA 更新紀錄](https://artificialanalysis.ai/changelog)新增 Modal 提供 MiniMax-M4 Max 的推論效能資料。Mistral 5 Nano 的舊公告已不在擷取範圍，模型仍有 10 筆成績。AA 本次讀取 355 個模型詳情，Ling 3.3 Flash 已在一般清單內。

## 值得追蹤的評測

兩篇 12 月 24 日提交的論文在本次查核首次記錄。以下評測均未新增計分規則。

- [3DGameAgentBench](https://3dgameagentbench.github.io/) 比較 25 組模型與工具，在 65 款遊戲依序處理 529 次需求變更。評測也檢查先前仍有效的要求。[論文](https://arxiv.org/abs/2612.41291)區分模型估計分與逐項通過率，榜首 GPT-6.3 Astra 搭配 Codex CLI 的 68.27 是前者。
- [RSIBench](https://arxiv.org/abs/2612.41450) 固定七個模型的權重，讓代理修改 Pi 執行框架。四個領域共 100 題，訓練和保留測試各半。與 AA DeepRSI、Scale RSI 分開追蹤。
- [LevelBench v5.2.0](https://huggingface.co/datasets/LevelCFO/levelbench-100) 比較 15 個模型完成企業月結的能力。Claude Fable 5.2 通過 105 件中的 45 件，居首，通過率 42.9%。測試個案未公開。

## 查核限制

[Scale AI4Sci](https://labs.scale.com/leaderboard/ai4sci) 仍有 9 列與官方圖表 12 列的落差。[GBench](https://gertlabs.com/rankings) 舊模式仍回傳 HTTP 400。兩者保留原快照。[FrontierCode](https://cognition.com/frontiercode) 1.1 匯出仍回傳 404，沿用 141 筆，2.0 的 41 個模型共 166 組設定未變。AA API 回傳 410，採用網頁資料。WANDR 公告、舊 DeepSeek 文章等頁面未能讀取，逐頁狀態與查核範圍列在 JSON。
