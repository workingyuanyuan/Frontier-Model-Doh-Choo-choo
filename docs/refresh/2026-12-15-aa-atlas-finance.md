# 2026-12-15 資料刷新報告：收錄 AA 的 ATLAS-Finance-AA

當天早上的[聯網查核](../research/2026-12-15-benchmark-update-check.md#新-benchmark版本與待查線索)列出 AA 新推出的 ATLAS-Finance-AA，使用者同日指示「ATLAS-Finance-AA 採用」。完整 release 一次通過，獨立抽查 19 筆全部相符（結果見「獨立抽查」）。**預設集合 `aa-top-8` 完全不變**；唯一受影響的集合是 `aa-top-2`。判定為沒有需要停下審核的重大變更，依據見文末。

## 計分口徑

使用者決定採用；以下細節由代理比照既有的同類 benchmark 決定：

- **benchmark ID**：`atlas-finance-aa`，AA 對 Handshake AI ATLAS-Finance 的獨立實作。100 題投資銀行財務建模任務（50 題公開、50 題保留），每題在 Stirrup harness 跑 3 次。不屬於 Intelligence Index，頁面沒有標版本，版本保持 null。
- **指標**：AA 的主指標 **Pass Rate**（`pass-rate`）：通過所有 critical check 且沒有觸發 penalty 的嘗試比例。Rubric Score（部分給分）與各分類分數不計分、不物化。
- **維度**：主維度 Agentic，次維度 Knowledge、Reasoning，與同為金融工作任務的 `dayjob-finance` 相同。
- **品質政策**：不列入 limited 或 excluded。
- **來源角色**：`INDEPENDENT`，AA 是唯一來源。

## 程式變更

由 Opus 子代理實作，我逐行檢查過差異。

- `packages/acquisition/src/artificial-analysis-rsc.ts`：
  - 新增 evaluation slug `atlas-finance-aa`，並登記為 own-field 頁。評測頁 `initialModels` 只把 Pass Rate 放在通用的 `score` 欄位，旁邊還有 `rubricScore`、成本與各類細分；比照 AA-CalendarBench，評測頁只提供身分欄位，數值從 model 頁的 `atlasFinance`（0–1）讀取。
  - validation report 新增 ATLAS-Finance-AA 段落，逐列比對評測頁的 `score` 與候選列，避免只出現在評測頁的 profile 被默默漏掉。這次 17／17 相同。
- `artificial-analysis-rsc.test.ts`：新增一個以合成資料寫的案例，沒有寫死實際數值。
- `apps/bench/components/model-detail-panel.tsx`：新增顯示名稱「ATLAS-Finance-AA」。
- `data/mappings/benchmarks-v2.json`：新增維度對應。
- `data/mappings/source-monitoring.json`：新增 `integrated` 註記；監測現在把這一項標為 `scored`。
- 文件：`docs/SPEC.md` §9.3、`docs/DATA_METHODOLOGY.md`、`docs/BENCHMARK_DIMENSION_MAPPING.md`。
- **檢查**：
  - build 退出碼 0。
  - acquisition 測試 52 個檔案、684 個全過，含新增的 1 個；benchmark-data 測試 159 個全過。
  - typecheck、eslint、prettier 通過。

## 版本與來源基準

- **起始點**：分支 `feat/aa-atlas-finance` 由 main `56fc6f4`（當天早上的刷新，PR #122）開始。
- **舊版本**：`sha256:145f7acc81b44200dd3a80d1de507c99697107adc9a0896d5c8d6cb75cd93521`
- **新版本**：`sha256:4feb6fcfb6ebcc4566881566550c800968a96a79ce82d58c811902a2d46d7ab0`
- **AA 重新擷取**：只刷新 AA，參數與早上相同。
  - 擷取前重新渲染計數：`/models` 仍是 800 個 profile，ATLAS 頁是「17 of 17 models」。
  - 刷新後重跑 `materialize:effort-reports`，再用 `pnpm data:refresh-diff` 確認只有 AA 改變。
  - AA API 交叉核對照常回 HTTP 410，頁面擷取不受影響。
- **Release** `2026-12-15T02-55-36-283Z`：退出碼 0，`receipt.status` 為 `complete`，八個步驟都是 0。[Receipt](2026-12-15-aa-atlas-finance-receipt.json)。
- **異機種子包**：匯出 419 個檔案（新增 188 個）。
- `pnpm data:verify-fresh` 通過。

| 項目     |    舊 |    新 | 增減 |
| -------- | ----: | ----: | ---: |
| frontier |    20 |    20 |    0 |
| profiles |   384 |   384 |    0 |
| evidence | 13015 | 13034 |  +19 |
| costs    |  1359 |  1359 |    0 |
| presets  |    28 |    28 |    0 |

## 產品差異

- **新增 evidence 19 筆**，都是 AA 的 `INCLUDED` 列：
  - **ATLAS-Finance-AA 17 筆**。16 筆在來源層解析到模型；MiMo-V2.6-Pro 在 AA 的每一列都是這樣，產品層原本就由 `frontier-identities.json` 對應。17 筆都加進比較用的 evidence 清單。
  - **FrontierPhysics 2 筆**：Claude Haiku 5.5 (High) 1.71%、GPT-6 Luna (Non-reasoning) 0%。這是 AA 在早上 02:22 UTC 擷取之後新公布的值（早上兩者都是 null），與這次改動無關。
- 其他 evidence、成本、`frontier` 都沒有變。

### ATLAS-Finance-AA 的成績

| 模型（AA 顯示名稱）                      | 檔位  | Pass Rate |
| ---------------------------------------- | ----- | --------: |
| GPT-6.3 Astra (Max)                      | max   |     29.3% |
| Claude Fable 5.2 (Max, Default Fallback) | max   |     24.7% |
| Claude Opus 5.5 (Max, Default Fallback)  | max   |     24.0% |
| Gemini 4 Neon (Xhigh)                    | xhigh |     23.3% |
| GPT-6.2 Sol (Max)                        | max   |     19.7% |
| Gemini 4 Hydrogen (Xhigh)                | xhigh |     16.7% |
| Muse Wonder Full (Max)                   | max   |     13.7% |
| Muse Ember 1.1 (Max)                     | max   |     10.0% |
| Grok 4.7 (Xhigh)                         | xhigh |      9.7% |
| Muse Wonder (Max)                        | max   |      8.7% |
| Claude Haiku 5.5 (Max)                   | max   |      6.0% |
| Qwen4 Max                                | xhigh |      5.3% |
| Kimi K3.1 Pro                            | max   |      4.7% |
| GPT-6 Luna (Max)                         | max   |      4.3% |
| GLM-5.4 (Max)                            | max   |      3.0% |
| MiMo-V2.6-Pro                            | —     |      2.7% |
| DeepSeek V4.1 Flash 1017 (Max)           | max   |      2.3% |

Qwen4 Max 與 Kimi K3.1 Pro 的名稱沒有標檔位，檔位取自 AA 列上的 effort 欄位；MiMo-V2.6-Pro 沒有標，保持 null。

## 集合與逐模型影響

### 預設集合 `aa-top-8`（不變）

成員、名次、16 項共同測試與 Overall 都沒有變。AA 還沒有測 GPT-6.2 Astra、Gemini 4 Carbon、GPT-6 Astra，所以 ATLAS-Finance-AA 進不了 `aa-top-3` 以上的共同測試。

### `aa-top-2`

共同測試 28 → 29，加入 `atlas-finance-aa`。名次不變：

| 模型             | ATLAS Pass Rate | Agentic 維度  | Overall       |
| ---------------- | --------------: | ------------- | ------------- |
| GPT-6.3 Astra    |           29.3% | 50.89 → 48.73 | 65.92 → 65.49 |
| Claude Fable 5.2 |           24.7% | 45.41 → 43.33 | 64.84 → 64.43 |

### 其他集合

`aa-top-3`～`aa-top-10` 與 `coverage-2`～`coverage-20` 的成員、共同測試、名次與 Overall 全部不變。

## 檔位推測揭露表（強制）

本次共 **1528 筆**未在來源明示檔位的紀錄，與早上相同：

- **跨來源推測**：**936 筆**。
- **採用 `default`（無跨來源依據）**：**592 筆**。
- **預設集合 `aa-top-8` 採用推測檔位**：**0 筆**，與早上相同。

逐列明細見 [檔位表](2026-12-15-aa-atlas-finance-effort-inferences.md) 與 [JSON](2026-12-15-aa-atlas-finance-effort-inferences.json)。與早上的 [推測表](2026-12-15-effort-inferences.md) 相比：新增 0、移除 0。新增的 19 列都有明示檔位或來源的 effort 欄位，MiMo-V2.6-Pro 除外（保持 null，不推測）。

## 獨立抽查

- **執行者**：Opus 子代理，沒有參與實作與匯入。
- **樣本**：`add_extras.py` 以腳本列出這次 AA 新增的全部 19 列（ATLAS-Finance-AA 17、FrontierPhysics 2）。其他來源這次沒有變，早上已抽查過（[早上的報告](2026-12-15.md#獨立抽查)）。
- **結果**：**19 筆全部相符**，全部對照 03:0x UTC 即時擷取的頁面。
  - ATLAS 的 17 筆同時對照三處：評測頁 `initialModels` 的 `score`（全精度）、畫面上的 Pass Rate（一位小數），以及 model 頁的 `atlasFinance`。
  - 確認存的是 Pass Rate：每筆的 `rubricScore`（0.366～0.736）都和儲存值（0.023～0.293）不同。
  - 評測頁顯示「17 of 17 models」，17 個模型和樣本完全相同，沒有漏掉的模型。
  - FrontierPhysics 的兩筆只出現在 model 頁（評測頁只列各模型的預設檔位），以 model 頁與存檔佐證。GPT-6 Luna (Non-reasoning) 是官網公布的 0，不是 null。
- **我的複核**：`results.json` 19 筆與樣本一一對應，全部相符；19 個樣本的已存原始檔與抽查存下的 38 個原始檔，我重新計算 SHA-256，都相符。
- **逐筆紀錄**：`artifacts/research/2026-12-15-atlas-finance/spot-check/results.json` 與 `REPORT.md`。

## 重大變更判斷

依 [OPERATIONS §5](../OPERATIONS.md#5-代理驗證與異動判斷) 判斷：

- **新 benchmark 的採用**：由使用者決定（2026-12-15「ATLAS-Finance-AA 採用」）。指標、維度與品質政策比照既有的 AA 獨立評測（AA-CalendarBench、FrontierPhysics）與 `dayjob-finance`，已在上方寫明，使用者可以再調整。
- **預設集合**：完全不變。
- **其他集合**：只有 `aa-top-2` 多一項共同測試，名次不變，Overall 各降約 0.4 分。
- **成績**：19 筆新增都可直接對照 AA；另外沒有改值或刪除。

因此判定為 **沒有需要停下審核的重大變更**。
