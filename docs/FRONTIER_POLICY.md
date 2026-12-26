# 前沿模型集合政策

核定日期：2026-10-04。此政策取代以測試覆蓋最佳化決定預設前沿模型的規則。

## 模型資格

排名依據為 Artificial Analysis Intelligence Index。同一次排名只使用一個指標版本。
同一模型的不同 effort 取最高 AA 分數，該筆的 profile 稱為 AA 勝出 profile。

前沿模型另須有跨來源資料（使用者 2026-10-24 裁決）：代表 profile 至少要在 **2 個獨立組織**的可計分測試中有成績。

代表 profile（使用者 2026-11-21 裁決，取代 2026-10-28「組織數最多」的規則）：在該模型符合上述條件的 AA effort 中，取持有**可計分 benchmark 最多**者；同數時取獨立組織數較多者，再同數取 AA 分數較高者，最後依 profile ID。每次建置都重算，所以日後其他 effort 的 benchmark 變多時，代表 profile 自動改變；現有與日後新增的模型一體適用。模型的 AA 名次仍依 AA 勝出 profile 的分數；代表 profile 與 AA 勝出 profile 不同時，audit 記錄兩者，前沿理由列出各自的 benchmark 數。

- benchmark 數的算法與集合交集一致：跨來源選取現行結果後，每個 benchmark 只算一次；AA 的子測試（如 `aa-briefcase`、`hle-diamond`）照算，AA Intelligence Index 本身不算。
- 受限測試照算，因為它能否保留取決於集合；`comparisonOnly`、被品質政策排除與未分類的測試不算。
- audit 的 `eligibility.leaders[].candidateProfiles` 列出每個合格 effort 的 benchmark 數、組織數與 AA 分數。

- 可計分：有正規化分數、已分類、不是 `comparisonOnly`，也沒被品質政策排除。
- AA 不計入，因為它是排名依據。
- 廠商發布頁（`VENDOR` 角色）是自報成績，不計入。
- Surge 與 Scale 各自旗下的排行榜分別合併計為一個組織。AA 評測的 DeepRSI 與其他 AA 榜單一樣，不計入獨立組織數。

依 AA 名次逐一檢查，取最多前二十個有合格 effort 的模型作為前沿窗口（`COVERAGE_WINDOW_MODELS`，使用者 2026-11-22 裁決）。前沿集合只用其中前十個，測試覆蓋最佳化集合用整個窗口。不合格的模型記錄在 audit 的 `eligibility.skipped`，連同其 AA 名次與已有的組織；它們仍可用 Search Models 選取，只是不進拉桿與預設集合。
若有未解析身分的 AA 分數不低於窗口最後一個合格模型，或合格模型不足十個，停止產品建置。合格模型介於十到二十個時，窗口就是全部合格模型。
前沿集合的 Models 拉桿可選擇合格前沿模型的前 2～10 名，每個位置都有自己的共同合格測試及分數。
preset ID 依模型數固定為 `aa-top-N`（使用者 2026-11-18 裁決：前 8 名原稱 `aa-frontier`，改為 `aa-top-8`，與其他集合一致）。
預設集合從前 8 名開始；若前 9 名的共同合格測試數與前 8 名相同，改用前 9 名，再依同一條件延伸到前 10 名。遇到測試數較少的集合即停止（使用者 2026-10-23 裁決：測試數相同時採用模型數較多的集合）。產品的 `defaultPresetId` 記錄實際採用的集合，刷新報告列出各模型數的共同測試數供使用者調整。
斷層計算保留供稽核參考，不決定首頁數量。

## 測試覆蓋最佳化集合

使用者 2026-11-21 裁決新增第二組集合，與前沿集合並列，排行榜以 Frontier／Coverage 切換。

- **模型範圍**：前沿窗口（AA 排名最多前二十個合格模型；使用者 2026-11-22 裁決由前十個放寬為二十個），不從更大的型錄挑選，避免 [SPEC §5.3](SPEC.md#53-coverage-matrix-報告指令) 記錄的「最佳化選中舊模型」問題。
- **選法**：每個 N（2～窗口大小）精確搜尋窗口中所有 N 個模型的組合，以及每個模型的每個合格 effort（即代表 profile 的候選，見上節），取套用品質政策後共同合格測試最多者。同數時依序取：有效維度較多者、非代表 effort 較少者、窗口名次較前的組合（依名次排序後逐位比較）、代表順序較前的 effort。不設維度硬限制（使用者 2026-11-21 裁決）。搜尋依名次深度優先展開，組合前綴的原始交集已少於目前最佳者的品質後測試數時整支剪掉；品質上限只取決於共同測試，因此搜尋時直接由交集計算，只對勝出的組合建立完整 cohort。
- **profile**：可改用其他合格 effort，條件是共同測試更多，或測試數相同但有效維度更多（使用者 2026-11-21 裁決，只適用測試覆蓋最佳化集合；前沿集合固定用代表 profile）。同數時優先保留代表 profile。畫面與 agent 頁面逐一列出改用的 effort 及原代表 effort，`coverageCohorts` 另存 `representativeProfileIds` 供比對。
- **ID 與範圍**：`coverage-N`，N = 2～窗口大小全部提供（使用者 2026-11-21 裁決；2026-11-22 起上限隨窗口放寬為 20）。N 等於窗口大小時包含所有窗口模型，但 effort 可能不同；N ≤ 10 時可能與 `aa-top-N` 選到相同模型。畫面與 agent 頁面標示「與前沿集合相同模型」，並列出未納入的 AA 前十名模型及名次；JSON 的 `omittedFrontierModels` 列出所有未納入的窗口模型。
- **預設**：網站預設仍是前沿集合（`defaultPresetId` 依上節規則）；切換集合時保留模型數；另一組沒有該模型數時（例如從 `coverage-20` 切到前沿集合），改用最接近的模型數，同距時取較大者。
- 產物：`frontier-set.json` 的 `coverageCohorts`，每組保存模型、實際使用的 profiles、各模型的代表 profiles、benchmark 與逐列 evidence。

## Decision 集合

使用者 2026-12-16 裁決新增第三組集合，追蹤 decision model（對固定答案集的每個選項回傳機率、不寫文字的模型），排行榜以 Frontier／Coverage／Decision 切換。

- **排名依據**：同一次 AA 快照的 Artificial Analysis Decision Index（目前 v2.1），所有參賽者一起排名，decision model 與語言模型都算。同一模型取 Decision Index 最高的 profile（最佳名次的 profile）。指數只用來排名，不計分；計分用它的六項組成測試（見 [BENCHMARK_DIMENSION_MAPPING.md](BENCHMARK_DIMENSION_MAPPING.md#2026-12-16-decision-benchmarks)）。
- **資格**：名稱解析到已登記的模型身分，且該 profile 至少有一項可計分的 AA decision 組成成績。**不**套用前沿集合的「2 個獨立組織」條件。未解析身分的名稱記錄在 audit 的 `decision.unresolved`（連同指數分數），不合格的已解析模型記錄在 `decision.skipped`；兩者都不停止建置，因為 decision model 的身分由使用者另行登記。
- **窗口與 ID**：依指數名次取最多前 10 個合格模型。`decision-N`，N 從 2 起逐一建立，每個 N 是窗口前 N 名，各有自己的共同合格測試（包括六項 decision 測試以外、所有成員共有的測試）。遇到第一個沒有共同合格測試的 N 即停止，之後的 N 不建立；合格模型少於 2 個時不建立 Decision 集合，畫面不出現 Decision 切換。
- **預設與切換**：網站預設不變（前沿集合，`defaultPresetId` 依「模型資格」規則）。切換集合沿用最接近模型數的規則；Decision 集合不標示「與前沿集合相同模型」。
- 產物：`frontier-set.json` 的 `decision`（窗口、略過與未解析）與 `decisionCohorts`；audit 的 `decision` 另記各 cohort 的模型數及停止原因；產品的 `decisionWindow` 保存窗口中已有集合的模型及指數分數。

資料缺少可比較版本、前十名身分未解析或樣本不足時，停止產品建置。
AA 綜合指標用於選模，不作為能力維度的計分測試。預設 profile 採該模型的代表 profile；
不同來源的成績經既有 profile 政策對齊，每個 profile 必須自身持有全部共同測試。

拉桿切換會重新選取該組 profiles，清除手動 effort 及保留比較設定，並更新網址。
Search Models 可自由選取模型，包括排除第九名並加入第十名；Default 恢復預設集合。

## 測試分類

| ID            | 名稱 | 核心概念           |
| ------------- | ---- | ------------------ |
| reasoning     | 推理 | 由已知條件推導答案 |
| knowledge     | 知識 | 運用既有領域知識   |
| comprehension | 理解 | 解讀輸入材料       |
| coding        | 程式 | 產出符合要求的程式 |
| agentic       | 代理 | 操作環境完成目標   |
| language      | 語言 | 按要求表達文字     |

分類資料：[benchmarks-v2.json](../data/mappings/benchmarks-v2.json)。每項測試只有一個主要分類。
次要分類供描述用途，不重複計分。完整歸類理由見 [BENCHMARK_DIMENSION_MAPPING.md](BENCHMARK_DIMENSION_MAPPING.md)。

## 品質政策

品質資料：[benchmark-quality-v2.json](../data/mappings/benchmark-quality-v2.json)。
AIME、ProgramBench、ProofBench、LiveBench Mathematics、IOI 排除計分。
2026-10-16 使用者核准新增排除 LiveBench Mathematics 與 IOI，適用所有前沿集合與自選 profiles；
核准紀錄、固定 profiles 分數及來源依據見 [品質審查](analysis/2026-10-16-benchmark-exclusions.json)；2026-10-28 起 HLE-Diamond 取代 HLE、CritPt v2 取代 CritPt，見 [取代紀錄](analysis/2026-10-28-benchmark-supersessions.json)。
ProofBench 在核准時六個前沿模型的分數為 99–100，
停止計分的依據保存在 [品質稽核](analysis/2026-10-03-proofbench-quality-review.json)。

有限制的測試仍須在同一主要維度中，每項至少搭配兩項無限制測試。
先求共同測試，再排除不合品質政策的項目。若限制比例超標，保留全部無限制測試，
依 benchmark ID 排序保留最多可容許的限制測試，確保重建結果穩定。
`comparisonOnly` 測試不納入預設計分核心。

## 執行階段

1. **Phase 1：政策資料。** 選出前沿模型、套用六類分類、產生共同合格測試。
2. **Phase 2：動態計分及呈現。** 依勾選 profiles 重算共同測試；有測試才顯示維度；
   單項測試的維度權重為 ½，至少兩個獨立測試設計為 1，正規化後計算總分。
   表格及雷達圖共用有效維度。Clear all 清空選取，重新勾選後重新計算。
3. **Phase 3：互動驗證。** 驗證預設、清空、單選、多選及五軸／六軸切換。

Phase 1 產物為 `data/derived/frontier-set.json`，由以下指令重建：

```sh
pnpm data:generate-frontier-set
```

指令讀取已儲存的來源快照，先套用精確身分對應及產品 profile 政策，再進行 AA 判定。
`frontier-selection-audit.json` 保留 AA 原始前十名、原始分數、來源證據、指標版本、斷層計算，以及 `eligibility`（窗口內的合格模型與被略過的模型、各自計入的組織）。
排名資料驗證失敗時回傳非零狀態，不覆寫成功的集合。

`pnpm data:build-current` 重新產生前沿集合，使用 v2 分類及品質政策建立前沿集合九組（2～10 個模型）與測試覆蓋最佳化集合（2～窗口大小，窗口最多 20 個模型），預設集合依上述「模型資格」的延伸規則決定。
產品保存可供自選模型計分的有效 evidence 及品質政策；網頁於每次模型或 effort 選取變更後，
重新求交集、套用品質限制、計算有效維度及加權總分。實作計分規則見 [計分方法](SCORING_METHODOLOGY.md)。
