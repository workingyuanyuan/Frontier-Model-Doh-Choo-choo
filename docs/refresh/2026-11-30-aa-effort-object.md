# 2026-11-30 資料刷新報告：AA 列的 effort 物件

完整 release 通過，**沒有需要停下來審核的重大變更**。

Artificial Analysis（AA）頁面 payload 的每個 profile 列帶有 `effort` 物件，例如 `"effort":{"slug":"high","label":"high","level":40}`。擷取器原本只接受字串，遇到物件就退回解析顯示名稱的括號；名稱沒有檔位的列（例如「ERNIE 5.5 Flash Preview」）因此 effort 為 null，產品端落到 `default` 或跨來源推測，但 AA 其實已經標示了檔位。本次修正擷取器，名稱沒有檔位時改用 `effort.slug`，並從已保存的 artifact 離線重建 AA 快照。

結果：12 個模型的 192 列 AA 成績改為來源明示檔位。其中 8 個已解析的模型原本由跨來源推測得到的檔位，與 AA 標示完全相同；2 個模型由 `default` 改為 `high`（ERNIE 5.5 Flash Preview、K2 Horizon 375B A23B），產品中只是 profile 改名；2 個模型尚未登記身分，不影響產品。28 個集合（含預設集合 `aa-top-9`）與前沿集合都完全不變。

## 版本與來源基準

- 起始 commit：`dfc28ead733b3b497f86f11a86b32701d5f91e1e`（main，今天稍早的 [2026-11-30 刷新](2026-11-30.md)）。
- 舊版本：`sha256:e172853cbe89fd4f42720dea61e6ac2b3700613021287176b7743fbe8e3026d6`
- 新版本：`sha256:8a0207809e0fe1d7c832cf7601560ad3ba8b08167b890a43633a9d39bb1f73c6`
- Release `2026-11-30T00-52-36-264Z` 退出碼為 0，`receipt.status` 為 `complete`，八個步驟的退出碼都是 0。[Receipt](2026-11-30-aa-effort-object-receipt.json)
- 第一次 release `2026-11-30T00-48-04-450Z` 也是 `complete`，但核對時發現 K2 Horizon 375B A23B 還有一列 Terminal-Bench 4.1 是 null（見下方「第二處修正」）。修正後從匯入前保存的 AA 快照重新物化，再跑第二次 release。
- 沒有連網重新匯入。`pnpm data:materialize-snapshots` 以已保存的 artifact 重建（AA 擷取時間仍是 2026-11-30T00:01:46Z），接著執行 `materialize:effort-reports`。`pnpm data:refresh-diff` 中 `biobasicsbench/candidates.json` 只有列順序改變，已還原成 HEAD。其他來源快照不變。

| 項目     |    舊 |    新 | 增減 |
| -------- | ----: | ----: | ---: |
| profiles |   355 |   355 |    0 |
| evidence | 12018 | 12018 |    0 |
| costs    |  1196 |  1196 |    0 |
| presets  |    28 |    28 |    0 |

## AA 的 effort 物件與名稱檔位是否一致

以擷取器自己的列解析，掃過 AA evidence index 中所有 HTML artifact（評測頁、`/models` 與各模型頁）。2026-11-30 擷取共 4098 列，2992 列帶 `effort` 物件，1106 列沒有 `effort` 欄位，沒有字串形式。依（slug、顯示名稱、effort）去重後共 197 組：

| 情況                     | 組數 | 說明                                                                                                                                                                                                       |
| ------------------------ | ---: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 名稱與物件一致           |  181 | 例如 `GPT-6 Sol (Max)` 與 slug `max`                                                                                                                                                                       |
| 名稱為 Non-reasoning     |    3 | `Claude Opus 4.6 (Non-reasoning, High)`、`Claude Opus 4.7 (Non-reasoning, High)` 的 slug 是 `high`，`Claude Sonnet 4.6 (Non-reasoning, Low)` 是 `low`。依 SPEC §4.4 單軸規則歸 `non-reasoning`，以名稱為準 |
| 名稱為 Minimal           |    1 | `Gemini 3.5 Flash (Minimal)` 的 slug 是 `minimal`；依 SPEC §4.4 歸 `low`，兩種讀法結果相同                                                                                                                 |
| 名稱沒有檔位、物件有檔位 |   12 | 本次修正的對象（見下表）                                                                                                                                                                                   |

2026-11-26 的擷取結果相同（196 組：181 一致、4 組同上、11 組名稱沒有檔位；ERNIE 5.5 Flash Preview 當時尚未出現）。所以只有 Non-reasoning 與 Minimal 兩種「衝突」，而且都是 SPEC 已規定名稱優先的情況，沒有一般的檔位不一致。

另外，同一列的 `release.defaultEffort`（模型頁「Default effort」）是廠商的預設檔位，與 AA 測試時的檔位不一定相同：Gemini 3.5 Flash-Lite 的 `effort` 是 `high`，`defaultEffort` 是 `minimal`。我們只採用 `effort`。

## 程式與文件變更

- `packages/acquisition/src/artificial-analysis-rsc.ts`
  - `modelIdentity`：effort 改為 `parseEffort(rawName) ?? rowFieldEffort(row)`。名稱括號有檔位時以名稱為準；沒有時讀 `effort` 欄位（字串，或物件的 `slug`），一律經 `normalizeSourceEffort`。原本字串欄位優先於名稱，但目前所有擷取都沒有字串形式，對資料沒有影響。
  - **第二處修正**：Terminal-Bench 4.1 與 FrontierPhysics 是「只採自身欄位」的頁面，擷取器會丟掉這兩頁列上所有物件型欄位，`effort` 物件也被丟掉。K2 Horizon 375B A23B 的 Terminal-Bench 4.1 成績只能從這頁取得，所以仍是 null。現在 `effort` 和 context window 一樣保留為身分欄位。
- `packages/acquisition/src/artificial-analysis-rsc.test.ts`：新增一個合成測試，分別在一般評測頁與 Terminal-Bench 4.1 頁上執行。名稱沒有檔位的列採用物件 slug（`high`）；`(Non-reasoning, High)` 仍是 `non-reasoning`；`(High)` 搭配字串 `medium` 仍是 `high`。沒有使用當期資料。
- [SPEC §4.4](../SPEC.md#44-思考強度檔位) 規則 1 下補充 AA `effort` 欄位的優先順序與 `release.defaultEffort` 不採用。
- 計分與建置程式（`packages/benchmark-data/src/`）沒有改動。

### 來源差異（`pnpm data:refresh-diff`）

只有 `artificial-analysis` 變動：

| 檔案               | 變動 | 內容                                                                                                                                            |
| ------------------ | ---: | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `candidates.json`  |  192 | 逐列比對只有 `profile.effort` 由 null 改為 AA 標示的檔位；ID、分數、模型、來源 profileId 都不變                                                 |
| `costs.json`       |   21 | 同一批模型的成本列 effort 改為 AA 標示，正規化 profileId 隨之帶上檔位                                                                           |
| validation reports |    — | AA 的 C6 區段移除這 12 個模型的推測列；epoch-ai、frontier-swe、gbench、livebench、vals-ai 的推測列只有依據來源改為 AA（推測檔位不變，見推測表） |

| 模型                        | AA slug                         | 列數 | 舊（產品端）                 | 新（AA 標示） | 產品影響                                                                   |
| --------------------------- | ------------------------------- | ---: | ---------------------------- | ------------- | -------------------------------------------------------------------------- |
| ERNIE 5.5 Flash Preview     | `ernie-5-5-flash`               |   12 | `default`（沒有跨來源依據）  | `high`        | `baidu-ernie-5-5-flash-preview-default` → `-high`                          |
| K2 Horizon 375B A23B        | `k2-horizon-375b-a23b`          |   19 | `default`（沒有跨來源依據）  | `high`        | `ifm-k2-horizon-375b-a23b-default` → `-high`                               |
| Kimi K3.1 Pro               | `kimi-k3-1-pro`                 |   18 | `max`（推測，依據 epoch-ai） | `max`         | 無                                                                         |
| Qwen4 Max                   | `qwen4-max`                     |   14 | `xhigh`（推測，epoch-ai）    | `xhigh`       | 無                                                                         |
| Qwen3.8 Max (0902)          | `qwen3-8-max`                   |   21 | `xhigh`（推測，deepswe）     | `xhigh`       | 無                                                                         |
| Gemini 3.1 Flash-Lite       | `gemini-3-1-flash-lite-preview` |   21 | `high`（推測，epoch-ai）     | `high`        | 無                                                                         |
| Gemini 3.5 Flash-Lite       | `gemini-3-5-flash-lite`         |   19 | `high`（推測，arc-prize）    | `high`        | 無                                                                         |
| MiniMax-M3.1-Flash          | `minimax-m3-1-flash`            |   17 | `max`（推測，livebench）     | `max`         | 無                                                                         |
| Mistral Medium 3.5          | `mistral-medium-3-5`            |   19 | `high`（推測，vals-ai）      | `high`        | 無                                                                         |
| Nemotron 3.5 Super VL       | `nemotron-3-5-super-vl`         |   17 | `high`（推測，arc-prize）    | `high`        | 無                                                                         |
| Step 3.7 Flash              | `step-3-7-flash`                |   10 | 身分未解析                   | `high`        | 無（未登記；沒有 AA Intelligence Index 列，不在 identity-review 檢查範圍） |
| Solar Open 100B (Reasoning) | `solar-open-100b-reasoning`     |    5 | 身分未解析                   | `high`        | 無（同上）                                                                 |

## 集合與逐模型影響

- **28 個集合（`aa-top-2`～`aa-top-10`、`coverage-2`～`coverage-20`）完全不變**：產品的 `presets` 與 `frontier` 物件和舊版逐位元組相同，預設集合仍是 `aa-top-9`，共同測試數、模型、名次與分數都不變。
- 產品的差異只有：兩個 profile 改名（`baidu-ernie-5-5-flash-preview-default` → `baidu-ernie-5-5-flash-preview-high`、`ifm-k2-horizon-375b-a23b-default` → `ifm-k2-horizon-375b-a23b-high`），對應的 evidence 列與 2 筆成本列的 profileId 跟著改，以及 `versionId` 與 `generatedAt`。
- 兩個模型都不在 AA 前沿窗口（前 20 名）內，也不在任何集合中。

### 主畫面（預設集合 `aa-top-9`）的進出

無。

## 依證據自行決定的事項

- **名稱檔位優先於 `effort` 欄位**：依據是 SPEC §4.4 的單軸規則（Non-reasoning 是模式宣告）與 `(Minimal)` → `low`，以及上方的全量比對：除這兩種情況外沒有任何不一致。
- **採用 `effort`，不採用 `release.defaultEffort`**：前者是 AA 測試該 profile 的檔位，後者是廠商預設；抽查時確認 Gemini 3.5 Flash-Lite 兩者不同。

## 已知未解

程式審查指出三個目前資料中**沒有發生**的邊界情況，留待後續處理：

- AA Intelligence Index 列的 candidate ID 由名稱解析出的來源 profileId 組成，不含 `effort` 欄位的檔位。若 AA 日後對同一個裸名稱發布兩個 slug、檔位不同，兩列會得到同一個 ID，去重時只留一列。今天的擷取中沒有共用顯示名稱的多個 slug。
- 若同一 slug 的某一頁列沒有 `effort`、另一頁有，分數與成本可能落到不同 profile。今天所有已解析模型的 AA 分數列與成本列，effort 全部一致，沒有同一名稱同時有 null 與非 null 的情況。
- AA-Briefcase 保留列沿用舊快照的 effort。若 AA 換 slug、舊 slug 仍在榜上，舊的 null-effort 保留列可能和新列並存。今天保留列為 0 列。

## 檔位推測揭露表（強制）

以 C6 區段重算，共 1422 筆（跨來源 862、default 560）。與今天稍早的 [2026-11-30 推測表](2026-11-30-effort-inferences.md)（1599 筆）按列 ID 比對：新增 0 筆、移除 177 筆，另有 54 筆只改了依據來源。明細見 [AA effort 物件推測表](2026-11-30-aa-effort-object-effort-inferences.md)。

- **移除的 177 筆**全部是 AA 列：Gemini 3.1 Flash-Lite 21、Qwen3.8 Max (0902) 21、Gemini 3.5 Flash-Lite 19、Mistral Medium 3.5 19、K2 Horizon 375B A23B 19（原為 default）、Kimi K3.1 Pro 18、MiniMax-M3.1-Flash 17、Nemotron 3.5 Super VL 17、Qwen4 Max 14、ERNIE 5.5 Flash Preview 12（原為 default）。這些列現在由 AA 明示，不再是推測。
- **改依據的 54 筆**是其他來源的列，推測檔位全部不變，依據改為 AA 的明示列：vals-ai 38（Qwen3.8 Max 36、Gemini 3.1 Flash-Lite 2）、epoch-ai 6、gbench 5、livebench 4、frontier-swe 1。

本次沒有新的推測進入預設集合；預設集合的推測列與今天稍早相同（Claude Sonnet 5.5 的 Zapier AutomationBench `max`，依據 anthropic-releases）。

## 獨立抽查

由未參與本次變更的 Codex（gpt-6.2-sol，medium）在 2026-11-30 01:01–01:02Z 以 HTTP 直接下載 AA 的模型頁與評測頁，讀取頁面內嵌的 RSC 列與可見的技術規格表，逐筆比對。樣本是全部 12 個受影響的模型，另加兩個改名 profile 的三筆分數（成績列來自 AA 單一來源）。

| 網址                                                          | 模型字串                    | 欄位                                    | 期望值           | 觀察值                                   | 結果 |
| ------------------------------------------------------------- | --------------------------- | --------------------------------------- | ---------------- | ---------------------------------------- | ---- |
| <https://artificialanalysis.ai/models/ernie-5-5-flash>        | ERNIE 5.5 Flash Preview     | `effort.label`／「Default effort」      | high             | high／high                               | 相符 |
| <https://artificialanalysis.ai/models/kimi-k3-1-pro>          | Kimi K3.1 Pro               | `effort.label`／「Default effort」      | max              | max／max                                 | 相符 |
| <https://artificialanalysis.ai/models/qwen4-max>              | Qwen4 Max                   | `effort.label`／「Default effort」      | xhigh            | xhigh／xhigh                             | 相符 |
| <https://artificialanalysis.ai/models/qwen3-8-max>            | Qwen3.8 Max (0902)          | `effort.label`／「Default effort」      | xhigh            | xhigh／xhigh                             | 相符 |
| <https://artificialanalysis.ai/models/k2-horizon-375b-a23b>   | K2 Horizon 375B A23B        | `effort.label`／「Default effort」      | high             | high／high                               | 相符 |
| <https://artificialanalysis.ai/models/nemotron-3-5-super-vl>  | Nemotron 3.5 Super VL       | `effort.label`／「Default effort」      | high             | high／high                               | 相符 |
| <https://artificialanalysis.ai/models/step-3-7-flash>         | Step 3.7 Flash              | `effort.label`                          | high             | high（頁面只顯示「Reasoning: Yes」）     | 相符 |
| <https://artificialanalysis.ai/models/gemini-3-5-flash-lite>  | Gemini 3.5 Flash-Lite       | `effort.label`                          | high             | high（「Default effort」為 minimal）     | 相符 |
| <https://artificialanalysis.ai/models/gemini-3-1-flash-lite>  | Gemini 3.1 Flash-Lite       | `effort.label`                          | high             | high（頁面只顯示「Reasoning: Yes」）     | 相符 |
| <https://artificialanalysis.ai/models/minimax-m3-1-flash>     | MiniMax-M3.1-Flash          | `effort.label`／「Default effort」      | max              | max／max                                 | 相符 |
| <https://artificialanalysis.ai/models/mistral-medium-3-5>     | Mistral Medium 3.5          | `effort.label`                          | high             | high（頁面只顯示「Reasoning: Yes」）     | 相符 |
| <https://artificialanalysis.ai/models/solar-open-100b>        | Solar Open 100B (Reasoning) | `effort.label`／「Default effort」      | high             | high／high                               | 相符 |
| <https://artificialanalysis.ai/models/ernie-5-5-flash>        | ERNIE 5.5 Flash Preview     | Terminal-Bench 4.1（`terminalBench41`） | 30.30%（`high`） | 30.30%（`high`）                         | 相符 |
| <https://artificialanalysis.ai/evaluations/gpqa-diamond>      | K2 Horizon 375B A23B        | GPQA Diamond（`gpqa`）                  | 87.27%（`high`） | 87.27%（`high`），模型頁與評測頁圖表皆同 | 相符 |
| <https://artificialanalysis.ai/evaluations/terminalbench-4-1> | K2 Horizon 375B A23B        | Terminal-Bench 4.1（`terminalBench41`） | 1.52%（`high`）  | 1.52%（`high`），模型頁與評測頁圖表皆同  | 相符 |

- 15/15 相符。Gemini 3.1 Flash-Lite 與 Solar Open 100B 的樣本網址重新導向到正式模型頁，內嵌列仍是原 slug。
- Gemini 3.5 Flash-Lite 的「Default effort」顯示 `minimal`，是 `release.defaultEffort`；profile 列的 `effort` 是 `high`，與我們採用的欄位一致（見上方「AA 的 effort 物件與名稱檔位是否一致」）。
- ERNIE 的 Terminal-Bench 4.1 評測頁只有它的目錄項目、沒有圖表列，所以只在模型頁核對。

抽查結果與原檔（含 SHA-256 清單）：`artifacts/research/2026-11-30-aa-effort-object/`。

## 程式審查

Codex（gpt-6.2-sol，medium）唯讀審查本次 diff，沒有發現 `effort` 洩漏分數的問題，也確認 `(Minimal)` 與 `(Non-reasoning, High)` 分別解析為 `low` 與 `non-reasoning`。提出四點：

- **已採納**（低）：字串欄位與名稱衝突沒有測試。測試新增 `(High)` 搭配字串 `medium` 的列（結果 `high`），並在 SPEC §4.4 寫明優先順序。審查者認為 SPEC 規則 1（來源明示）應先於名稱；但名稱本身也是來源明示，而且 Non-reasoning 列若改由欄位優先會變成 `high`，違反單軸規則，所以維持名稱優先。
- **未修正，列入已知未解**（中、中、低）：Index candidate ID 碰撞、跨頁 effort 不一致、AA-Briefcase 保留列。三者在今天的資料中都沒有發生（已用資料驗證），修正需要改動來源 profileId 與保留邏輯，超出本次範圍。
- AA 測試 60/60 通過；`pnpm data:release` 全部步驟通過。測試檔與 SPEC 不在 release 的 implementation digest 內，所以補測試後不必重跑 release。

## 重大變更判斷

**沒有需要停下來審核的重大變更**，依據如下：

1. **集合完全不變**：預設集合、前沿集合與全部 28 個集合的模型、共同測試、名次與分數都和舊版相同。
2. **產品差異只有兩個 profile 改名**，兩個模型都不在任何集合中。另外 8 個模型的檔位本來就由推測得到，與 AA 標示相同，所以沒有實際改變。
3. **計分口徑沒有改變**：`packages/benchmark-data/src/` 沒有改動；本次只是讓擷取器讀到 AA 已明示的檔位（SPEC §4.4 規則 1），推測列減少 177 筆。
4. **沒有無法解釋的變化**：來源差異逐列只有 `profile.effort`，每一列都對應到 AA 頁面的 `effort` 物件，抽查 15/15 相符。
