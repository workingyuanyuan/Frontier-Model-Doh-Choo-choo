# 資料方法

## 原則

資料先成為可追溯 Candidate，再經身份、Profile、映射與衝突規則產生 deterministic ProductVersion。來源刷新與目前版本建立是分離步驟；任何擷取結果都不能直接改變已部署網站。

## 來源角色

| 角色          | 定義                         | 使用方式                                 |
| ------------- | ---------------------------- | ---------------------------------------- |
| `ORGANIZER`   | Benchmark 主辦方或官方排行榜 | 可直接採用其執行或正式收錄的結果         |
| `INDEPENDENT` | 自行執行測試的獨立評測者     | 保留其版本、模型配置與執行環境           |
| `VENDOR`      | 受測模型廠商自報             | 保留來源角色與出處，仍須通過顯示清單門檻 |
| `AGGREGATOR`  | 混合來源索引                 | 只用於發現與選模，不直接投入五維計分     |

BioBasicsBench 由 OpenAI 和 Ligo 共同主辦，目前發布的 OpenAI 自家模型測試以 VENDOR 角色保存，不計為獨立評測組織；保留平均 rubric 得分、實際模型與 effort，不以 output tokens 推估美元成本。MaxxBench 保留其官方可見榜單的每次 attempt 平均成本與分數；它的題目源自修改過的 DeepSWE，兩者各有 benchmark 身分。兩項採用與維度配置的審核依據見 [2026-11-09 刷新報告](refresh/2026-11-09.md)。

成本紀錄的 canonical identity 缺失時，只有同一來源、完全相同的原始名稱、benchmark 與原始 effort 所對應的候選列具有唯一 canonical identity，才沿用該身分；若候選身分衝突即停止。既有 canonical identity 與所有原始設定、證據及成本數值均保持原樣。

同一 Benchmark ID、模型、effort 與 metric 的跨來源可比較結果，先依來源角色；角色相同時取較高可比較分數，`FULL`／發布時間只在同分時破平手。`benchmarkVersion` 保留在 Evidence，但不進重複量測鍵，避免同一 benchmark 因各站版本字串格式不同而重複計分。同一來源內的重複列仍依完整度、發布時間與 harness 選現行量測。每筆 Evidence 最多只貢獻一次。

來源網站、角色、Benchmark 與最近更新狀態由 [可採用成績來源](BENCHMARK_SCORE_SOURCES.md) 維護。

### 模型發布頁補充分數

`openai-releases` 與 `anthropic-releases` 採逐圖表審核：先核對 benchmark 版本、資料切分、指標、模型與明示 effort，再比對主辦方的重疊列。容許差距只能來自公開的小數位精度。通過核對的評測可補入官方快照尚缺的模型／檔位，這些新列仍標為 `VENDOR`、`PARTIAL_SOURCE`，不能宣稱該列已被獨立驗證。

發布頁的競品引用也保留 `VENDOR` 作為保守的證據優先級；實際執行者與交叉核對網址另存在來源報告及 `cross-checks.json`。這個角色表示本專案取得證據的管道，不表示該廠商親自執行了每一列。只有直接取得主辦方正式收錄的結果，才使用 `ORGANIZER`。跨站數字相同不能單獨證明測試環境或執行者相同。

已知的版本、資料集、tools、fallback 與 metric 差異必須先裁決；不能只因名稱相近就共用 benchmark ID。混合多模型的 fallback 列、未解的數值衝突保留為 `EXCLUDED`。廠商較高分也不能越過主辦方／獨立來源的角色優先級；harness 差異只有在來源角色與完整性相同時才比較分數。逐項研究與採用範圍見 [發布頁研究](refresh/2026-10-02-vendor-releases.md)。

## 來源資料單位

每個 `data/sources/<source>/` 目錄包含：

- `manifest.json`：來源角色、URL、快照狀態、取得方法與驗證時間。
- `evidence-index.json`：artifact hash、byte length、locator、方法與來源 URL。
- `candidates.json`：原始值、標準化值、Profile、Included／Excluded 與欄位級 provenance。
- `costs.json`：來源有公開成本資料時保存獨立 CostRecord。
- `validation-report.md`：母體列數、取得列數、分頁、衝突及已知限制。

原始 bytes 寫入根目錄 `artifacts/sha256/...`。Git 只保存可審查 metadata 與產品輸出；原始大檔不進 Git。

## 擷取與刷新

可混合使用下列方法，不假設每站都有相同資料入口：

1. 官方 API、CSV／JSON／ZIP 或表格匯出。
2. 網站內嵌 JSON 或實際 API response。
3. Next/RSC payload。
4. semantic DOM 與表格。
5. PDF。
6. 視覺讀取與人工轉錄。

優先選擇可完整重現的結構化資料，但畫面與結構化 payload 都必須納入列數對照。兩者衝突時不得靜默取值，需在 validation report 保留差異；公開證據無法裁決時才交給人工。

支援來源的刷新命令（每個命令都必須先核對渲染後頁面的可見母體數，並把實測值傳入）：

```bash
pnpm --filter @llm-bench/acquisition materialize:artificial-analysis -- --visual-profile-count=<count>
pnpm --filter @llm-bench/acquisition materialize:livebench -- --visual-profile-count=<count>
pnpm --filter @llm-bench/acquisition materialize:deepswe -- --visual-model-count=<count>
pnpm --filter @llm-bench/acquisition materialize:frontier-code -- --v2-visual-row-count=<Best rows> --v2-visual-all-row-count=<All rows> --v2-visual-top-ten-matched [--v2-hidden-model=<name> ...] [--v1-1-accept-value-changes]
pnpm --filter @llm-bench/acquisition materialize:effort-reports
```

Artificial Analysis 以 evaluation 頁面 RSC 為主資料源，合併 `/models` 與現役
`/models/<slug>` detail 頁面補齊任務成本與 token 單價；detail 頁內嵌的 `releases` 清單中有 Intelligence Index 的模型也一併抓取（[OPERATIONS §2](OPERATIONS.md#2-刷新來源)）。`null` 與字串
`$undefined` 都表示缺值；API 只做交叉驗證，失效時保留 warning 並繼續使用頁面管道。

AA 刷新也會重新擷取前次已發現的模型 detail URL，避免首頁圖表更換選取模型時漏掉既有成績；是否現役仍以本次 payload 的 deprecated 與 release date 判定。解析器保留完整指數版本（含 v4.3.2）、Briefcase 與 GDPval 的明示版本，並支援新版 `omniscienceAccuracy`、`terminalBench21` 欄位；Terminal-Bench 4.0 不會混入 2.1。2026-10 起 AA 不再於比較列提供 `gdpvalNormalized`，但仍公開 GDPval-AA Elo（`gdpval`）與方法論頁的換算式 `clamp((Elo − 500) / 2000)`；欄位缺少時依此式由 Elo 換算，locator 標明換算來源。此式重現了 2026-10-04 擷取中全部 282 組 Elo／正規化值。

2026-11-14 起 AA 的 model detail payload 不再提供 AA-Briefcase `rubricPassRate`（只剩 Elo）。rubric 改從 evaluation 頁讀取：profile 列有值就用 profile 列，否則用同頁排行榜中顯示名稱完全相同、發布日一致且只對到一個 profile 的列（不做模糊比對）。兩者都沒有值時，依來源移除欄位時保留既有資料的原則，仍為現役 profile、但本次沒有 rubric 值的 `aa-briefcase` 列沿用前一份快照的原分數、觀測時間與 Evidence，不視為本次重新觀測；本次有值即取代，AA 已不列出的 profile 不保留。Elo 仍不換算成 rubric。2026-12-10 起 CritPt v2 Full Set 也以相同規則保留：先前多個 evaluation 頁會為額外的 profile 附上具名欄位 `critptAgentic`，改版後每個 evaluation 頁只為自己的 benchmark 提供通用的 `score`，只有 CritPt 頁本身的清單（`slug=critpt-v2`）仍有 Full Set 成績，不在該清單上的 profile 因此不再有新值；仍為現役 profile 的 `critpt-v2` 列沿用前一份快照，本次清單有值即取代。規則細節與基準目錄選項見 [OPERATIONS §2](OPERATIONS.md#2-刷新來源)。

2026-10-28 起依使用者裁決納入 Intelligence Index v5 新增或升級的評測：`hleDiamond`（`hle-diamond`）、`terminalBenchScience`（`terminal-bench-science`，v0.1）、`critptAgentic`（`critpt-v2`，Full Set）與 `frontierCode20`（`frontier-code-2-0`）。既有的 `humanitys-last-exam`、`critpt` 不變；CritPt v2 Hard Subset、AA 的 FrontierCode 1.1、AutomationBench-AA 與 Terminal-Bench 4.0 不物化。AA 的 FrontierCode 2.0 與 Cognition 主辦方共用 benchmark ID 與指標，依上方的來源角色規則，重疊的模型 × effort 一律採主辦方列，AA 只補主辦方未測的 profile；AA 列保留 Stirrup harness 與三次嘗試。2026-11-26 起依使用者決定再納入兩項：AA 的 Terminal-Bench 4.1（`terminalBench41`）作為 `terminal-bench-4-1` 的第二來源，與主辦方共用 ID 與指標，規則同 FrontierCode 2.0；以及獨立評測 FrontierPhysics（`frontierphysics`）。2026-12-12 起依使用者決定再納入 AA 的獨立評測 AA-CalendarBench（`calendarbench` → `aa-calendarbench`，pass^5，Agentic 主維度），Mean Score、Hard Fail Rate 與 Run-to-Run SD 不物化。2026-12-15 起依使用者決定再納入獨立評測 ATLAS-Finance-AA（`atlasFinance` → `atlas-finance-aa`，Pass Rate，Agentic 主維度），Rubric Score 不計分、不物化。逐欄對應見 [SPEC §9.3](SPEC.md#93-artificial-analysis)，維度見 [BENCHMARK_DIMENSION_MAPPING](BENCHMARK_DIMENSION_MAPPING.md#artificial-analysis-intelligence-index-v5-evaluations)。2026-12-16 起依使用者決定納入 AA Decision Index v2.1 的六項組成評測（`aa-paperclip`、`evalsafe-onet-aa`、`when2call`、`aa-omniscience-decision`、`hle-multichoice`、`aa-symmetry`），各取該評測頁的 headline 成績；Decision Index 本身（`artificial-analysis-decision-index`）只為 Decision 集合排名，不計分。decision model 的身分只做名稱完全相同的對應、不帶 effort，未解析者由使用者以官方證據登記（見 [SPEC §9.3](SPEC.md#93-artificial-analysis)、[維度映射](BENCHMARK_DIMENSION_MAPPING.md#2026-12-16-decision-benchmarks)）。

Zapier AutomationBench 的 § 標在模型名稱後時，表示來源註明的首發版暫定成績（將於重測後更新）；成績照常採用，並在 rawScore locator 與 validation report 保留註腳原文。§ 標在成本後時仍代表 fallback 成本不可比較。

模型詳細頁的 `currentModel` 物件亦納入解析；來源未提供 `model_creator_id`，或該檔位未出現在 `initialModels` 圖表選取陣列時，仍以詳細頁明示的模型資料建立候選。擷取後按來源 slug 去重，沿用現役篩選與缺值規則。

AA 只有具已審核日期版本 alias 的模型才使用最新 build 日期篩選；同一發行版本的各 effort 日期不同，不構成淘汰理由。模型 detail 頁公開的 effort 選單連結也會額外擷取一層，補齊未出現在預設圖表選取中的檔位。連結必須來自來源明示的 label 與 href，不以模型名稱猜測網址。

LiveBench 主表會將來源 bundle 明示的 variants 合併成一列。母體核對先扣除既有的兩個過期 DeepSeek bare slugs，再計算同組實際出現在 CSV 的檔位；所有匯出檔位仍保存。成本匯入沿用已核准的精確對應，並以分數相同的 catalog resolver 支援新模型，保留原始 effort 與成本證據。

Vals 僅將檔名為 `BenchmarkView` 的 Astro 元件當作一般評測表；`RsiBenchmarkView` 採另一種 schema，會記錄為尚未解析的頁面。

Vals 的 `BenchmarkViewLoader` 頁面依來源明示的 `benchmarkViewUrl` 取得同站 `/_astro/benchmark_view_*.json`。HTML 與 JSON 各自保存原始 artifact，成績及成本的 Evidence 指向 JSON 的實際欄位；離線重建沿用這組已保存資料。每頁仍核對 `metadata.total_models` 與 `tasks.overall` 筆數；刷新為空或原有成績頁無法解析時停止寫入快照。

Frontier Code 有兩個互不取代的 benchmark。FrontierCode 2.0（`frontier-code-2-0`）
取自主頁使用的 2.0 靜態 JSON，以渲染後兩種檢視的列數與 JSON-LD Top 10 核對；
頁面隱藏的模型不物化（含其成本）。FrontierCode 1.1
（`frontier-code-1-1`）取自舊靜態 JSON 的 `v1_1` Main，主頁已不渲染，改以前一份
快照核對，上游移除的列保留。兩者都保存全部模型 × effort 的 `new_score` 與平均
rollout `cost`。2026-10-28 使用者裁決由 2.0 取代 1.1 成本圖：2.0 成本為 `INCLUDED`，
1.1 成本保留原 ID 但標為 `EXCLUDED`（已由 2.0 取代），兩版成本不混合。Extended 只保留在原始 artifact，不混入 Main；來源 effort
`none` 只有在同一模型、同一 benchmark 版本提供多個不同 effort 選項時對應 `non-reasoning`；只有單一 `none` 選項、`na`、缺值與未解析 identity 都保持 null。原始 effort key 保留在列 ID 與 Evidence locator，分數及成本共用相同判定，不跨版本合併選項。

正常排程採統一頻率。新模型推出時，人工可額外觸發一次相同資料收集流程；不建立永久的「自動發現模型」旁路。

Surge ComplexConstraints 與 Riemann-bench 的版本取自官方頁首的版本標籤，包含來源以 inline JavaScript 插入的標籤；v1.1 分別調整 10 題的 rubric 及修正 4 題的答案。當期榜單有列出的模型／effort 跟隨新版成績，原榜單移除的列保留原分數、版本、觀測時間與 Evidence。原先未公開版本的列仍為 null，不標成新版重測。已精確對應 canonical model 與明示 effort 的同一列改名時，由當期列取代；無法確認身分或 effort 的列不合併。刷新報告須揭露各版本與保留列對集合及排名的影響。

## 完整性與缺失值

- `FULL`：官方結構化母體、可見列與分頁已對齊。
- `PARTIAL_SOURCE`：候選列可驗證，但來源快照有界或未完整取得。
- `PARTIAL_SOURCE` 不設期限；只要該列本身是 INCLUDED 且有非 null normalized score，仍可作為來源證據。
- 來源未測、canonical identity 未解析或缺乏該維 Benchmark 都保留為 N/A；不填零、不模糊猜測。
- Composite index、無核准正規化或來源衝突列可保存為 `EXCLUDED`，但不投入分數。

## Model identity 與 Product Profile

基礎模型使用 provider-prefixed canonical ID；來源 raw name 與 alias 留在 Evidence。無法精確映射的 Candidate 不投入 ProductVersion，但原始分數和來源配置不得刪除。

Product Profile 只按 reasoning effort 分離；推理強度階梯為
`non-reasoning < low < medium < high < xhigh < max < persistent`，`default` 位於階梯之外：

- 來源明示 effort 優先；名稱明示的 `(Non-reasoning)` 對應 `non-reasoning`，`(minimal)` 對應 `low`。 OpenAI 發布圖表明示的 `none` 對應產品 `non-reasoning`，來源原始值與 provenance 保留；分數及成本使用同一來源語義歸檔。
- 來源未標 effort 時，才可從其他來源對同一 canonical model 的明示／名稱可判定 effort 推測，且不得覆寫來源或名稱明示值。推測規則見 [重構規格 §4.5](SPEC.md)：**每個其他來源對它實際發布過的每一個具名檔位各投一票；得票來源數最多的檔位勝出，平手時取較高檔**。單一來源掃過完整階梯時，對每檔也至多一票，不會壓過其他來源。只有 `INCLUDED` 列可投票；`EXCLUDED` 列不得間接影響計分。`non-reasoning` 永遠不會是推測結果。
- 其他來源也沒有可用依據時使用 `default`；不再把缺值歸入 `max`。
- 每次跨來源推測都列入各來源 validation report，保持 `PENDING USER REVIEW`，並記錄 target row 與 basis source/row。
- UI 和產品計分不建立 `unspecified` effort。
- Harness／No Harness、tools、attempt、thinking、context、quantization 等均不建立 Product Profile。
- 原始 Harness 名稱與配置仍保留在 Candidate／Evidence provenance。

`data/mappings/models.json` 與 `profile-policy.json` 是可修改設定；變更後必須重新生成 `data/product/current.json`，不能在未審核下提交資料。

## Frontier 模型

Frontier 模型清單依 [前沿政策](FRONTIER_POLICY.md) 由已保存的來源快照生成：依同版 Artificial Analysis Intelligence Index 排名，取最多前二十個具備至少 2 個獨立組織成績的合格模型；前沿集合用其中前十個，測試覆蓋最佳化集合用全部。結果與逐列依據寫入 `data/derived/frontier-set.json` 及 `frontier-selection-audit.json`，不手動編輯。

模型能否入選由來源快照裡的證據決定：AA 排名，以及是否有至少 2 個獨立組織的成績。來源刷新帶來新成績時，資格會跟著改變。若模型有成績卻因名稱未對應而無法入選，修正的是 `data/mappings/models.json` 的模型身分或 `frontier-identities.json` 的來源名稱對應；AA Intelligence Index 上每個未對應的名稱，都必須登記身分，或在 `identity-review.json` 記錄暫列或不追蹤的決定（見 [OPERATIONS §3](OPERATIONS.md#停止條件與保存)）；不要為了調整成員而手動修改 `data/sources/` 底下的快照。以 `frontier.json` 的 `manualModels` 手動指定成員、以及更早的 `compositeSources` 動態 Top-20 選模，都已移除。

外部指標（如 Artificial Analysis Intelligence Index、Epoch Capabilities Index、Vals Index 等）只用於選模參考與外部指標展示，不投入五維 Overall，避免底層 Benchmark 被重複計分。

## 成本資料與性價比圖表

成本必須是帶 Evidence 的 CostRecord，不得只手工塞入模型 catalog。**ProductVersion 內每一筆成本的 `evidenceIds` 皆非空**；model catalog 的手工定價不會投影進產品（G3，2026-08-21 起）：

- Artificial Analysis：來源定義的 Intelligence Index task cost。
  Decision Index 頁的 `costPerTaskUsd`（六項 decision 評測的平均每題成本）不匯入（2026-12-16）：單位與現有任何成本群組都不同，性價比圖依 benchmark 配對分數與成本，沒有 decision 群組；併入 AA 群組會把不同單位的成本混在一起。這些模型的成本保持缺值，不補零。
- LiveBench：token pricing 與 `cost_per_successful_task` 分開保存。
- DeepSWE：`mean_cost_usd` 保存為 `AGENT_TASK`，來源 Harness 留在 provenance。
- Frontier Code：Main 的 `cost` 是平均 rollout 美元成本（以公開牌價含公開折扣計），保存為 `AGENT_TASK`；2026-10-28 起只有 2.0 成本 `INCLUDED`，1.1 成本 `EXCLUDED`；raw `none` 依同模型、同版本的 effort 選項判定：多選項中的 `none` 對應 `non-reasoning`；單一 `none` 與 `na` 保持 null，才可依上述跨來源規則處理。成本與分數共用判定，原始 key 保留在 ID 與 provenance locator。
- ARC Prize：`costPerTask` 保存為 `AGENT_TASK`，只使用有成本的 v2 Semi-Private 列。
- Vals AI：每頁成本照常保存，但預設成本圖只使用 `vals_index` 的 `cost_per_test`。

### 預設圖（跨來源加權 Quality vs. Cost）

主 Quality vs. Cost 預設圖排除語義不同的 API standardized series，只合併已物化的任務成本。各來源先對 cost 取自然對數，再在來源內 min-max 正規化至 0–100；0 為該站較低成本，100 為較高成本。

權重為九個 benchmark 群組各 1/9（Artificial Analysis、LiveBench、DeepSWE、Frontier Code、ARC Prize、Vals AI、Zapier AutomationBench、CursorBench、Agents' Last Exam）；Epoch 沒有成本。採用等權的理由：

1. 九個群組皆提供單次 task／test 的美元成本。
2. min-max 正規化後混合的是各模型在各來源內的相對位置。
3. 缺站時只在可用來源上重新正規化權重，不把缺值當零。

X 軸為九群組加權正規化任務成本，Y 軸為五維 Overall Score。每個模型在各來源取最佳表現的一筆成本。

圖中的 frontier 是非支配集合（Pareto frontier）：成本由低至高掃描，只保留 Overall 高於所有更便宜 Profile 的點。此指標是比較輔助，不是美元估計或新 Benchmark 分數。

### 進階圖（多來源聚合的多思考強度性價比曲線）

透過開關開啟，顯示各模型不同思考強度（`non-reasoning < low < medium < high < xhigh < max < persistent`，`default` 單獨標示）的來源聚合分數與成本軌跡，同一模型的各強度點連成折線。來源母體為 Artificial Analysis、Frontier Code、ARC Prize、Zapier AutomationBench、DeepSWE、CursorBench 與 Agents' Last Exam。前四項預設開啟；DeepSWE（2026-11-18 起前沿模型多已不測，改為預設關閉）、CursorBench 與 Agents' Last Exam 預設關閉、可個別開啟。

進階圖設計原則：

- **先在來源內配對，再跨來源聚合**：目前啟用的來源各自以同一 profile 的分數配同來源成本；全部成立後，X 軸取各來源 log min-max 成本指數等權平均，Y 軸取各來源原始分數等權平均。例如四來源時各 1/4，關閉一個後三來源各 1/3。不得拿跨來源 Overall 配單一來源成本。
- **Artificial Analysis**：Y 軸使用 AA 發布的 Intelligence Index 值本身（維持 `inclusion: EXCLUDED`，不投入五維 Overall）。
- **其他來源**：Y 軸使用 `deepswe-1-1`、`frontier-code-2-0`（2026-10-28 起取代 `frontier-code-1-1`）、`arc-agi-2`、`automationbench`、`cursorbench-4`、`agents-last-exam` 的 normalized 分數。
- **排除 LiveBench 的三個理由**：
  1. LiveBench 的成本資料沒有思考強度維度：成本 CSV 每個模型只有一列，實測 0 個模型具備兩個以上 effort 的成本，因此連不出曲線。（LiveBench 的**分數**是有 effort 的，實測值包含 `medium`、`high`、`xhigh`、`max`，那些 effort 照常參與檔位階梯與顯示門檻；缺的只是成本側。）
  2. LiveBench 的 `cost_per_successful_task` 其分母是成功次數，已將效能內含於成本定義中。
  3. LiveBench 的成本掛在整站 `livebench` benchmarkId，但分數拆成四個維度，無法一對一配對。
- **逐 profile 要求啟用來源齊全**：缺任一啟用來源的該強度不出點；模型仍可用其他齊全的強度出現。關閉來源後資格、等權聚合與軸域即時重算；每個來源的 log min-max 母體仍是產品檔內該來源的全部任務成本。Vals 與 LiveBench 不在進階圖的來源母體。
- **來源與 effort 控制**：來源按鈕決定聚合交集。Models 清單以 checkbox 控制模型的全部 effort，並以個別按鈕控制單一 effort；列上保留完整 ProductVersion effort 母體，未通過目前來源交集的 effort 顯示為不可用。

## ProductVersion 與可重現性

建置流程驗證所有來源 schema、Evidence 引用、Included mapping 與 identity 後，產生排序固定的 canonical JSON。移除 `versionId` 欄位後計算 SHA-256，形成 `ProductVersion.versionId`。

`data/sources/` 中的 Candidate 是 acquisition input；其欄位級記錄不直接進入產品檔。`product-version-v3` 會把每筆分數收斂成一個嚴格的 `provenance` 物件，只含 `sourceUrl`、`locator`、`method`、`retrievedAt`、`evidenceId`。其中 `evidenceId` 持續指向 `artifacts` 的內容定址 bytes。

```text
固定來源 bytes + mapping + generatedAt
  → 相同 deterministic JSON
  → 相同 versionId
```

`data/product/current.json` 是唯一產品輸出；其內容可由新的 verified sources 重建，Git 資料 commit 保存已部署版本。

## Dashboard 資料邊界

產品視圖由產品內各集合（`presets`）的 benchmark ID 驅動，集合由前沿政策生成。模型的可選 Profile 必須在所選集合每一項都有 INCLUDED、非 null normalized score；此外五個渲染維度都必須非 null，主畫面才顯示該模型。缺少任一格的模型進入 Developer mode 的缺格清單；該清單不計算 Overall 或維度聚合，也不修改 ProductVersion、原始分數或 Evidence。

## 模型發布頁的 Quality vs. Cost 資料

OpenAI 與 Anthropic 發布頁中通過交叉核對的圖表，同列成本寫入 `CostRecord`，單位為 `USD_PER_TASK`。成本沿用分數的模型、明確 effort、benchmark 版本、納入狀態及 Evidence；已排除的混合模型 fallback 與分數衝突列，其成本也排除。

圖表按 benchmark 群組配對：OpenAI 的 DeepSWE 1.1；Anthropic 的 CursorBench 4.0。OpenAI 的 AutomationBench 1.0.6 配對仍保存，但 2026-12-09 起 Zapier 群組改配 AutomationBench 1.5，1.0.6 配對不再進入成本圖。Anthropic 的 FrontierCode 1.1 Main 配對仍保存，但 2026-10-28 起 Frontier Code 群組改配 FrontierCode 2.0，1.1 配對不再進入成本圖。每個 profile 優先使用官方分數／成本配對，供應商配對補充缺漏。每個群組只計算一次權重，UI 保留供應商名稱與連結。預設成本圖有九個等權群組（2026-11-18 加入 Agents' Last Exam）；進階圖初始啟用 AA、Frontier Code、ARC Prize 與 Zapier AutomationBench，DeepSWE、CursorBench 與 Agents' Last Exam 可單獨啟用。

離線 snapshot materialization（`pnpm data:materialize-snapshots`）與 vendor refresh 都可重建成本；供應商與官方分數交叉核對失敗時，供應商成本不發布。
