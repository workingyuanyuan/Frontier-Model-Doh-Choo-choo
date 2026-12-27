# 計分方法

## 能力分類

| 維度          | UI 縮寫 | 定義               |
| ------------- | ------- | ------------------ |
| Agentic       | AGT     | 操作環境完成目標   |
| Coding        | COD     | 產出符合要求的程式 |
| Reasoning     | RSN     | 由已知條件推導答案 |
| Knowledge     | KNG     | 運用既有領域知識   |
| Comprehension | CMP     | 解讀輸入材料       |
| Language      | LNG     | 按要求表達文字     |

主要分類由 `data/mappings/benchmarks-v2.json` 決定，每項 benchmark 只投入一個維度。
次要分類僅供描述。歸類理由見 [Benchmark 維度映射](BENCHMARK_DIMENSION_MAPPING.md)。

## 預設模型

依 [前沿政策](FRONTIER_POLICY.md) 使用 Artificial Analysis Intelligence Index 的明顯分差決定前沿模型。
同一模型採代表 profile：合格 effort 中持有可計分 benchmark 最多者（見[前沿政策](FRONTIER_POLICY.md#模型資格)）。`pnpm data:build-current` 會重新產生前沿集合，
排名資料驗證失敗時停止建置。拉桿提供合格前沿模型（AA 排名且有至少 2 個獨立組織的成績）的組合，分兩組：前沿集合 `aa-top-N`（N = 2～10）取 AA 前 N 名；測試覆蓋最佳化集合 `coverage-N`（N = 2～窗口大小，窗口最多 20 個）從最多前二十個合格模型的窗口中，取共同合格測試最多的 N 個模型，並可為此改用模型的其他合格 effort（見[前沿政策](FRONTIER_POLICY.md#測試覆蓋最佳化集合)）。另有 Decision 集合 `decision-N`（使用者 2026-12-16 裁決）：依同一 AA 快照的 Decision Index 取前 N 名已登記且有 AA decision 成績的模型，decision model 與語言模型一起排名，不要求 2 個獨立組織；指數只排名、不計分（見[前沿政策](FRONTIER_POLICY.md#decision-集合)）。預設從前沿集合前 8 名（`aa-top-8`）開始，共同測試數相同時延伸到更多模型。每組分別計算共同合格測試，分數只在同一組內可比較。

## 共同測試

每次勾選、取消勾選或切換 effort，重新計算所有選定 profiles 共同持有的有效 benchmark。
清空後沒有計分列；只選一個 profile 時使用它本身的合格測試。固定比較的其他 effort 也參與交集。
不同 effort 的結果不能合併成一個 profile；同一測試的 metric、單位及分數方向須一致。

結果須為 `INCLUDED` 且具有有限的 0–100 normalized score。AA 等外部綜合指標不投入能力計分。
`comparisonOnly` 項目限手動 profile 比較使用，不投入預設集合。缺失資料不當成零。

先求共同測試，再套用 `benchmark-quality-v2.json`：

- AIME、ProgramBench、ProofBench、LiveBench Mathematics、IOI 排除計分；適用預設、其他模型數集合與自選 profiles。
- 每項受限測試須在同一主要維度搭配至少兩項無限制測試。
- 保留全部無限制測試，按 benchmark ID 排序保留可容許的受限測試數量。

### AA-3D v2

2026-12-22 使用者核准 `aa-3d-v2` 為程式受限測試，預設與自選集合都先取共同測試，再按上述門檻篩選。不同模型檔位不互補。每組只有一項無限制程式測試時，AA-3D 不會讓程式維度從半權變成滿權。

[AA 官方方法](https://artificialanalysis.ai/methodology/aa-3d#quality-elo)採 Bradley–Terry 模型，固定 GPT-6 Luna (Max) 為 1000 Elo。本站以 `100 / (1 + 10 ** ((1000 - Elo) / 400))` 估算與該基準比較時受偏好的機率，換成百分制後參與平均。400 分差對應 10 比 1 勝算是本站假設，AA 未為這項評測公布此參數。1000 Elo 對應 50 分，1400 Elo 約為 90.91 分。以未取整的原始 Elo 換算，只在顯示時四捨五入。頁面標為「site estimate」。這個分數不代表通過任務的比例。名次、名次區間和信賴區間不計分。

## 維度及總分

同一 benchmark 有多個相容 metric 時，先取其算術平均；同一維度再對不同 benchmark 的分數取算術平均。
以獨立 benchmark ID 計算測試數，不能用同一 benchmark 的多個 metric 增加權重。

- 維度有一項合格 benchmark：權重為 ½。
- 維度有至少兩項合格 benchmark：權重為 1。
- 維度沒有合格 benchmark：不參與計分，也不顯示欄位或雷達軸。

總分為有效維度的加權平均：`Σ(維度分數 × 權重) / Σ權重`。
沒有共同合格測試時總分為 null，不給名次。其餘列依總分排序，profile ID 作為穩定的平手次序。

Leaderboard、Markdown 匯出及雷達圖使用相同的有效維度順序。
語言測試納入共同集合時自然增加 LNG 欄位及雷達軸。

## 分差與單項移除

選擇 A、B 只決定讀哪兩列。保留整榜的共同合格測試與原本採用的結果。設某測試的兩列正規化平均為 `a`、`b`，其主要維度有 `n` 項測試、權重為 `w`，有效維度的權重和為 `W`。該測試對 A 的總分貢獻為 `a × w / (n × W)`，對兩列分差的貢獻為 `(a − b) × w / (n × W)`。逐項加總可核對 A 的 Overall 及 A − B。只在顯示時取位。

逐一檢查每項已計分測試。每次從原始整榜交集移除一項，固定所有模型與推理強度，重套品質政策、重算有效維度與權重，再排整榜。移除無限制測試可能使受限測試一起退出，移除受限測試也可能讓另一項遞補。因此移除後的分差可能與直接扣掉該項貢獻不同。

只有兩次未取整的分差一正一負才算翻盤。平手時仍按 profile ID 排名。若無測試可計分則沒有分差或名次。這項檢查描述當前集合對單項移除的敏感度，無法估計統計顯著性。

## 有效結果及衝突

同一 benchmark、模型、effort、metric 及歸屬 profile 只保留一筆有效結果。
`benchmarkVersion` 保存來源版本證據；不可比較的不同測驗需使用不同 benchmark ID。

1. 套用來源角色優先級。
2. `FULL` 優先於 `PARTIAL_SOURCE`。
3. 地位相同的跨來源重複量測取可比較分數較高者；完整新快照替換該站舊快照，其他條件相同再以公開／觀測時間裁決。
4. Harness 可比較且前述條件相同時取較高分，不建立 Harness Profile。
5. 未採用結果保留在 evidence 稽核軌跡。

## 成本及可重現性

成本不回饋能力總分。Quality vs. Cost 的來源分數、成本正規化及 Pareto 計算見
[資料方法](DATA_METHODOLOGY.md)。

來源、profiles、evidence 及計分結果按固定次序序列化。固定輸入和 `generatedAt`
產生相同 canonical JSON 及 SHA-256 `versionId`。
