# 2026-12-26 模型與 benchmark 查核

以 [12 月 23 日查核](2026-12-23-benchmark-update-check.md) 和 main `c9f067cb` 的來源快照為基準。兩位代理分別查核廠商及主辦方。原始頁面存於 `artifacts/research/2026-12-26-benchmark-check/web/`，逐頁網址、時間、雜湊和來源差異見[同名 JSON](2026-12-26-benchmark-update-check.json)。本機未保有上次全部網頁，未宣稱所有頁面都逐位元比過。

## 本次採用

使用者於 12 月 26 日核准下列三項計分。採共同測試規則，缺值維持空白。各組影響見[刷新報告](../refresh/2026-12-26.md)。

- [DeepRSI v1.1](https://artificialanalysis.ai/evaluations/deeprsi) 的 11 組模型各做 13 項研究任務，最長 48 小時。Opus 5.6 Max 使用預設 fallback，1987 Elo 居首。以起始程式碼 1000 Elo 為參照，沿用 AA-3D 的 400 點尺度估計勝率。
- [Scale Enterprise Atlas Agentic Co](https://labs.scale.com/leaderboard/agentic-co) 由 14 增至 17 列。55 項任務各做三次，須通過全部規則且沒有安全違規。Gemini 4 Neon 23.6% 居首。
- [WebsiteBench](https://website-bench.com/) 採 8 個模型的 Overall 隱藏測試通過率。70 個網站中各模型可評測數不同。[論文表 2、10](https://arxiv.org/html/2612.39766v1) 提供成本和執行設定。榜首 Opus 5.5 依官方修訂值 26.1%。

## 模型與方法

- [Ling-3.3-flash 模型卡](https://huggingface.co/inclusionAI/Ling-3.3-flash) 與 [AA](https://artificialanalysis.ai/models/ling-3-3-flash) 支持新增身分。12 月 25 日 Intelligence Index 41.10，另有八項可計分結果。
- [AA 更新紀錄](https://artificialanalysis.ai/changelog) 說明 v5.1.1 改用支援上下文壓縮的 mini-swe-agent 3.1.0，並調整 FrontierPhysics 工具執行逾時的評分。Terminal-Bench 4.1、Science、FrontierPhysics 分別有 31、35、1 個既有分數改變。DeepSeek V4.1 Flash 1214 Max 在 Science 從 30.48% 升至 41.43%。
- Claude 5.6 新增 [AA-3D](https://artificialanalysis.ai/evaluations/aa-3d)、[CWE-bench](https://cwe-bench.com/) 和 [Epoch EBR](https://epoch.ai/data/benchmarks.csv) 成績。[FrontierCode 2.0](https://cognition.com/frontiercode) 新增 DeepSeek V4.1 Flash 1214 三檔。LiveBench 2.0 的 CSV 仍與前次相同。
- [騰訊 Hy4.1 Flash](https://huggingface.co/tencent/Hy4.1-flash) 公開權重，與 Hy4 Flash 分開追蹤。[Thinking Machines](https://thinkingmachines.ai/blog/taming-reward-seeking/) 公布四項對齊評測，Vals 目錄連結其中三項，新增 48 列。目錄另移除三項共 22 列，原頁仍可讀。這些社群榜均未計分。

## 保留與限制

[Scale AI4Sci](https://labs.scale.com/leaderboard/ai4sci) 顯示 9 列，官方 SVG 有 12 列且缺少 Opus 5.6，沿用舊快照。[GBench](https://gertlabs.com/rankings) 舊模式仍失效，依原決定凍結。AA API 回傳 410，網頁管線取得 354 個模型詳情及額外的 Ling 發布頁。Perplexity WANDR 公告回傳 403，Meta 部落格回傳 400，DeepSeek 一篇舊文回傳 404。
