# 2026-11-30 資料刷新報告：AA effort 欄位的三個邊界情況

完整 release 通過，**沒有需要停下來審核的重大變更**。

[AA effort 物件報告](2026-11-30-aa-effort-object.md)的「已知未解」列了程式審查指出的三個邊界情況：Index candidate ID 碰撞、同一 slug 跨頁 effort 不一致、AA-Briefcase 保留列沿用舊 effort。本次先以 2026-11-30 的擷取逐一核對（三者都沒有發生），再修正擷取器並補合成測試，最後從已保存的 artifact 離線重建 AA 快照。

結果：10 個模型的 177 列 AA candidate，**來源 profileId 補上 AA 欄位明示的檔位**（例如 `moonshot-kimi-k3-1-pro-aa-index` → `moonshot-kimi-k3-1-pro-max-aa-index`），與名稱本身帶檔位的列一致；其中 10 列是 Intelligence Index，candidate ID 內含 profileId，所以一併改名。分數、effort、模型、成本都不變。產品的 profiles、presets、frontier 集合、名次與分數全部不變，產品差異只有這 10 筆 evidence ID。

## 版本與來源基準

- 起始 commit：`638d82d7394b944b8b2f202ee0749e9e05ffbabb`（[AA effort 物件](2026-11-30-aa-effort-object.md) PR 的 head；與合併後的 `main` `a439d23` tree 相同）。
- 舊版本：`sha256:8a0207809e0fe1d7c832cf7601560ad3ba8b08167b890a43633a9d39bb1f73c6`
- 新版本：`sha256:aa9cd7c42bd620aad080a85ff843a6578a9c4f55e7e2137375c4a97b51f4595c`（靜態建置 `apps/bench/out/index.html` 顯示同一值）
- Release `2026-11-30T01-33-09-850Z` 退出碼為 0，`receipt.status` 為 `complete`，八個步驟的退出碼都是 0。[Receipt](2026-11-30-aa-effort-edge-cases-receipt.json)
- 程式審查共四輪，前三輪各有採納的修正，每次修正後都從匯入前保存的 AA 快照重新物化並重跑 release（`2026-11-30T01-18-09-919Z`、`2026-11-30T01-24-17-367Z`、`2026-11-30T01-28-53-300Z` 也都是 `complete`）。四次物化的 AA 快照完全相同。
- 沒有連網重新匯入。修改前先把 `data/sources/artificial-analysis` 複製到 `artifacts/research/2026-11-30-aa-effort-edge-cases/import-baseline-artificial-analysis/`，再執行 `pnpm data:materialize-snapshots`（AA 擷取時間仍是 2026-11-30T00:01:46Z）與 `materialize:effort-reports`。`pnpm data:refresh-diff` 中 `biobasicsbench/candidates.json` 只有列順序改變，已還原成 HEAD。其他來源快照與所有 `validation-report.md` 都不變。

| 項目     |    舊 |    新 | 增減 |
| -------- | ----: | ----: | ---: |
| profiles |   355 |   355 |    0 |
| evidence | 12018 | 12018 |    0 |
| costs    |  1196 |  1196 |    0 |
| presets  |    28 |    28 |    0 |

## 三個邊界情況與今天的資料

以擷取器自己的列解析掃過 AA evidence index 中 2026-11-30 擷取的全部 215 頁、403 個 slug：

| 情況                                                   | 今天的資料                                           |
| ------------------------------------------------------ | ---------------------------------------------------- |
| 1. 多個 slug 共用同一個顯示名稱（Index ID 可能碰撞）   | 0 個名稱                                             |
| 2. 同一 slug 有的列帶 `effort`、有的列沒有，或檔位不同 | 0 個 slug；也沒有任何 slug 在不同頁使用不同名稱      |
| 3. AA-Briefcase 保留列（沿用舊快照 effort 的列）       | 0 列（所有 AA 列的 `observedAt` 都等於本次擷取時間） |

所以修正不會讓任何分數或成本改變 profile；唯一的資料變化來自情況 1 修正的副作用：來源 profileId 現在含欄位檔位。

## 程式與文件變更

- `packages/acquisition/src/materializer-utils.ts`：`resolveModel` 多一個可選參數 `fieldEffort`，名稱沒有檔位時把它放進 profileId，alias 與日期版兩條路徑相同；人工審核的精確對應（例如 `Gemini 3.5 Flash`）在來源後綴前插入同一檔位。Epoch 不傳這個參數，行為不變。
- `packages/acquisition/src/artificial-analysis-rsc.ts`
  - **情況 1**：`modelIdentity` 把欄位檔位傳給 `resolveModel`，Index candidate ID 因此含檔位。身分未解析的裸名稱以 `<名稱 slug>--<檔位>` 組 ID；`--` 不可能由 slugify 產生，不會撞到另一個名稱。
  - **情況 2**：一個 slug 的一個 build 是一個 profile，只有一個檔位（名稱檔位，否則 `effort` 欄位；`minimal` 視為 `low`）。build 以發布日區分，因為 AA 會把舊 build 留在新 build 的 slug 下（DeepSeek V4 Pro）；沒有發布日的列與所有列同 build。某頁的列兩者都沒有時，沿用同 build 其他列的檔位，並保留該列的版本 metadata。現役 profile 同一 build 的列若得到不同檔位，視為來源矛盾，擷取停止；已刪除或不在範圍內的 profile 不擋。
  - **情況 3**：`artificialAnalysisIdentity` 改為以 `activeProfileEfforts`（本次擷取每個現役 slug 得到的檔位）建立。名稱沒有檔位的保留列，保留當初存下的檔位（`minimal` 視為 `low`）；只有存成 null 的列採用同 slug 本次的檔位，因此不會再和同 profile 的新列並存。
  - `materialize-snapshots.ts`、`refresh-artificial-analysis.ts` 改用新的 `artificialAnalysisIdentity(result.activeProfileEfforts)`。
- 測試（全部合成資料，沒有當期數值）：`artificial-analysis-rsc.test.ts` 新增 4 個案例：共用裸名稱的兩個 slug 各有 Index 列；跨頁補檔位（含成本、衝突停止、`minimal`＝`low`、名稱檔位優先、裸名稱列繼承有效檔位、舊 build 不補也不擋、不在範圍內的 profile 不擋）；補檔位時保留版本 metadata；保留列的檔位（null 補上、已存檔位保留、`minimal`＝`low`）。`materializer-utils.test.ts` 補 `fieldEffort` 的三個斷言。新案例在舊程式上全部失敗；每輪審查補的斷言也都先確認在上一版失敗。新程式上 acquisition 測試 648/648 通過，`pnpm lint` 通過。
- [SPEC §4.4](../SPEC.md#44-思考強度檔位) 規則 1 補充上述規則。
- 計分與建置程式（`packages/benchmark-data/src/`）沒有改動。

### 來源差異（`pnpm data:refresh-diff`）

只有 `artificial-analysis/candidates.json` 變動（新增 10、移除 10、變更 167）。逐列比對（Index 列以模型名稱與版本配對）：177 列只有 `model.profileId` 改變，其中 10 列 Index 的 ID 跟著改名；沒有其他欄位改變。`costs.json` 不變（成本列原本就以正規化 profileId 帶上檔位）。

| 模型                    | 列數 | 來源 profileId（舊 → 新）                                                                |
| ----------------------- | ---: | ---------------------------------------------------------------------------------------- |
| ERNIE 5.5 Flash Preview |   12 | `baidu-ernie-5-5-flash-preview-aa-index` → `baidu-ernie-5-5-flash-preview-high-aa-index` |
| Gemini 3.1 Flash-Lite   |   21 | `google-gemini-3-1-flash-lite-aa-index` → `google-gemini-3-1-flash-lite-high-aa-index`   |
| Gemini 3.5 Flash-Lite   |   19 | `google-gemini-3-5-flash-lite-aa-index` → `google-gemini-3-5-flash-lite-high-aa-index`   |
| K2 Horizon 375B A23B    |   19 | `ifm-k2-horizon-375b-a23b-aa-index` → `ifm-k2-horizon-375b-a23b-high-aa-index`           |
| Kimi K3.1 Pro           |   18 | `moonshot-kimi-k3-1-pro-aa-index` → `moonshot-kimi-k3-1-pro-max-aa-index`                |
| MiniMax-M3.1-Flash      |   17 | `minimax-minimax-m3-1-flash-aa-index` → `minimax-minimax-m3-1-flash-max-aa-index`        |
| Mistral Medium 3.5      |   19 | `mistral-mistral-medium-3-5-aa-index` → `mistral-mistral-medium-3-5-high-aa-index`       |
| Nemotron 3.5 Super VL   |   17 | `nvidia-nemotron-3-5-super-vl-aa-index` → `nvidia-nemotron-3-5-super-vl-high-aa-index`   |
| Qwen3.8 Max (0902)      |   21 | `alibaba-qwen3-8-max-aa-index` → `alibaba-qwen3-8-max-xhigh-aa-index`                    |
| Qwen4 Max               |   14 | `alibaba-qwen4-max-aa-index` → `alibaba-qwen4-max-xhigh-aa-index`                        |

前一份報告中另外兩個名稱沒有檔位的模型（Step 3.7 Flash、Solar Open 100B (Reasoning)）身分未解析，profileId 是 null，沒有 Index 列，所以不變。

## 集合與逐模型影響

- **28 個集合（`aa-top-2`～`aa-top-10`、`coverage-2`～`coverage-20`）完全不變**：模型、profile、共同測試、名次與 Overall 都和舊版相同，預設集合仍是 `aa-top-9`。
- 產品的 profile ID 由 canonical model 加產品檔位組成，不讀來源 profileId，所以 profiles 不變。產品差異只有 10 筆 AA Index evidence 的 `id`（隨 candidate ID 改名），以及 `versionId` 與 `generatedAt`。
- `data/derived/frontier-set.json` 與 `frontier-selection-audit.json` 只有前沿窗口內 Kimi K3.1 Pro（第 15 名）與 Qwen4 Max（第 19 名）的 `resultId`／`representativeResultId` 改為新 ID；窗口成員、代表 profile 與分數不變。

### 主畫面（預設集合 `aa-top-9`）的進出

無。

## 依證據自行決定的事項

- **欄位檔位寫進來源 profileId**：這是情況 1 的修正本身。名稱帶檔位的列本來就是 `<模型>-<檔位>-aa-index`；只靠欄位得到檔位的列現在採同一格式。產品 profile、集合都不受影響。
- **同一 slug 檔位矛盾時停止**：依 OPERATIONS §2，「母體或列數互相矛盾等公開資料問題」不由擷取器猜測；只限現役 profile，避免已刪除的列擋住整次刷新。今天沒有任何矛盾。
- **保留列以已存的檔位為準**：分數是在當時的檔位下測的；AA 日後改標同一 slug 時不改寫舊分數的檔位。

## 已知未解

無。前一份報告「已知未解」的三項都已修正，並有合成測試保護。

## 檔位推測揭露表（強制）

與 [AA effort 物件推測表](2026-11-30-aa-effort-object-effort-inferences.md)完全相同：共 1422 筆（跨來源 862、default 560），新增、移除、改依據都是 0 筆。依據：

- 各來源 `validation-report.md` 的 C6 區段（推測表的來源）在 `materialize:effort-reports` 後與 HEAD 位元組相同。
- 推測表 1422 筆的目標列與依據列都沒有引用本次改名的 10 個 Index ID（那 10 個模型的檔位由 AA 明示，不是推測）。
- 產品 profiles 與 presets 不變，代表每一列的產品檔位決定都不變。

本次沒有新的推測進入預設集合。

## 獨立抽查

由未參與本次修改的 Codex（gpt-6.2-sol，medium）在 2026-11-30T01:20:33Z 以 HTTP 直接下載 AA 的 10 個模型頁，讀取頁面內嵌 RSC 中同 slug 的列，並對照頁面「Intelligence」摘要卡上可見的指數。樣本是全部 10 個 candidate ID 改名的模型，每個兩筆：`effort`（決定新 profileId 的檔位）與 Intelligence Index（改名的列）。

| 網址                                                                 | 模型字串                | 欄位                                   | 期望值 | 觀察值                     | 結果 |
| -------------------------------------------------------------------- | ----------------------- | -------------------------------------- | ------ | -------------------------- | ---- |
| <https://artificialanalysis.ai/models/qwen3-8-max>                   | Qwen3.8 Max (0902)      | `effort`                               | xhigh  | xhigh                      | 相符 |
| <https://artificialanalysis.ai/models/qwen3-8-max>                   | Qwen3.8 Max (0902)      | Artificial Analysis Intelligence Index | 34     | 34（RSC 33.6861915246676） | 相符 |
| <https://artificialanalysis.ai/models/qwen4-max>                     | Qwen4 Max               | `effort`                               | xhigh  | xhigh                      | 相符 |
| <https://artificialanalysis.ai/models/qwen4-max>                     | Qwen4 Max               | Artificial Analysis Intelligence Index | 43     | 43（RSC 42.7904442277464） | 相符 |
| <https://artificialanalysis.ai/models/ernie-5-5-flash>               | ERNIE 5.5 Flash Preview | `effort`                               | high   | high                       | 相符 |
| <https://artificialanalysis.ai/models/ernie-5-5-flash>               | ERNIE 5.5 Flash Preview | Artificial Analysis Intelligence Index | 31     | 31（RSC 31.2872256906399） | 相符 |
| <https://artificialanalysis.ai/models/gemini-3-1-flash-lite-preview> | Gemini 3.1 Flash-Lite   | `effort`                               | high   | high                       | 相符 |
| <https://artificialanalysis.ai/models/gemini-3-1-flash-lite-preview> | Gemini 3.1 Flash-Lite   | Artificial Analysis Intelligence Index | 6      | 6（RSC 6.15684082814488）  | 相符 |
| <https://artificialanalysis.ai/models/gemini-3-5-flash-lite>         | Gemini 3.5 Flash-Lite   | `effort`                               | high   | high                       | 相符 |
| <https://artificialanalysis.ai/models/gemini-3-5-flash-lite>         | Gemini 3.5 Flash-Lite   | Artificial Analysis Intelligence Index | 12     | 12（RSC 11.6563462044212） | 相符 |
| <https://artificialanalysis.ai/models/k2-horizon-375b-a23b>          | K2 Horizon 375B A23B    | `effort`                               | high   | high                       | 相符 |
| <https://artificialanalysis.ai/models/k2-horizon-375b-a23b>          | K2 Horizon 375B A23B    | Artificial Analysis Intelligence Index | 18     | 18（RSC 17.7898262037058） | 相符 |
| <https://artificialanalysis.ai/models/minimax-m3-1-flash>            | MiniMax-M3.1-Flash      | `effort`                               | max    | max                        | 相符 |
| <https://artificialanalysis.ai/models/minimax-m3-1-flash>            | MiniMax-M3.1-Flash      | Artificial Analysis Intelligence Index | 29     | 29（RSC 29.0595214290458） | 相符 |
| <https://artificialanalysis.ai/models/mistral-medium-3-5>            | Mistral Medium 3.5      | `effort`                               | high   | high                       | 相符 |
| <https://artificialanalysis.ai/models/mistral-medium-3-5>            | Mistral Medium 3.5      | Artificial Analysis Intelligence Index | 5      | 5（RSC 4.64508756526957）  | 相符 |
| <https://artificialanalysis.ai/models/kimi-k3-1-pro>                 | Kimi K3.1 Pro           | `effort`                               | max    | max                        | 相符 |
| <https://artificialanalysis.ai/models/kimi-k3-1-pro>                 | Kimi K3.1 Pro           | Artificial Analysis Intelligence Index | 47     | 47（RSC 46.553633775429）  | 相符 |
| <https://artificialanalysis.ai/models/nemotron-3-5-super-vl>         | Nemotron 3.5 Super VL   | `effort`                               | high   | high                       | 相符 |
| <https://artificialanalysis.ai/models/nemotron-3-5-super-vl>         | Nemotron 3.5 Super VL   | Artificial Analysis Intelligence Index | 14     | 14（RSC 13.6203422723141） | 相符 |

- 20/20 相符。樣本取自第一次物化；之後三次物化的 AA 快照與它完全相同，所以抽查值同樣適用於最終版本。頁面摘要卡的指數顯示到整數；RSC 原值與我們存的完整精度值逐位相同。
- Gemini 3.1 Flash-Lite 的網址重新導向到 `/models/gemini-3-1-flash-lite`，頁面內嵌列仍是原 slug `gemini-3-1-flash-lite-preview`。
- 主代理另以原始檔複核 Kimi K3.1 Pro 一筆：SHA-256 相符，同列的 `effort` 物件為 `{"slug":"max","label":"max","level":60}`，`intelligenceIndex` 為 46.553633775429。

抽查結果與原檔（含 SHA-256 清單）：`artifacts/research/2026-11-30-aa-effort-edge-cases/spot-check/`。

## 程式審查

由 Codex（gpt-6.2-sol，medium）唯讀審查前三輪，第四輪由主代理自行完成：

- **第一輪**（5 點，全部採納並各補測試）：補檔位時複製列會遺失版本 metadata（Index 會變 unversioned）；精確對應的裸名稱沒有套用欄位檔位；`low` 與 `minimal` 這類等價檔位會誤判為衝突，且名稱已有檔位的 slug 不該比對欄位；保留列應採用同 slug 的**有效**檔位（名稱優先），不是原始欄位；未解析名稱的 ID 後綴可能撞到另一個名稱。
- **第二輪**（3 點，全部採納並各補測試）：同 slug 混用裸名稱與帶檔位名稱時，裸名稱列應繼承有效檔位；保留列已存的檔位不應被 AA 日後的改標覆蓋；矛盾檢查應只擋現役 profile。
- **第三輪**（2 點，全部採納並各補測試）：補檔位發生在剔除舊 build 之前，同 slug 下的舊 build 檔位可能補到新 build；舊快照存的 `minimal` 應視為 `low`。
- **第四輪**：Codex 額度用完（執行失敗、沒有輸出），改由主代理自行審查最終 diff，沒有新發現。

這些情況在今天的資料中都沒有發生（見上方「三個邊界情況與今天的資料」），所以三輪修正都沒有改變物化結果。

## 重大變更判斷

**沒有需要停下來審核的重大變更**，依據如下：

1. **集合完全不變**：預設集合、前沿集合與全部 28 個集合的模型、profile、共同測試、名次與分數都和舊版相同。
2. **產品 profile 不變**：產品差異只有 10 筆 evidence ID 改名；frontier 檔案只有兩個 resultId 改名。
3. **來源 profileId 的改變是預期中的修正**：只限前一份報告已列出的 10 個模型，每個只是補上 AA 已明示、抽查 10/10 相符的檔位，與名稱帶檔位的列格式一致；沒有其他欄位或模型改變。
4. **計分口徑沒有改變**：`packages/benchmark-data/src/` 沒有改動，推測表不變。
