# 2026-12-23 採用 FrontierCS 2、MLCR-AA 與 Vals 三項新版

- **預設集合仍是同樣 8 個模型，名次不變**。共同測試由 14 項增為 15 項，多了 MLCR-AA。
- **Overall 下降 0.3～2.1 分**，因為 MLCR-AA 很難（前 8 名只有 19～59%），不代表模型變弱。
- **FrontierCS 2 已收錄 31 個模型**，但只有 Fable 5.2、Opus 5.5、Gemini 4 Carbon 與預設集合的檔位相同，還進不了預設比較。
- **Code Migration、Finance Agent、EMB 改用新版計分**，舊版保留為證據。預設集合原本就沒有這三項，不受影響。

Release `2026-12-23T08-42-07-167Z` 為 `complete`，獨立抽查沒有分數不符。

## 決定與依據

使用者於 2026-12-23 同意代理的兩項建議：採用 FrontierCS 2（Coding）與 MLCR-AA（Comprehension），以及三項 Vals 測試在確認是改版後改用新版。

| 項目                          | 主／次維度                            | 採用的成績                                                                                                            |
| ----------------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `frontiercs-2`（新來源）      | Coding／Agentic、Reasoning            | [FrontierCS 2](https://frontier-cs.org/) 的 Pass rate，48 題各一次                                                    |
| `mlcr-aa`（AA）               | Comprehension／Reasoning              | [MLCR-AA](https://artificialanalysis.ai/evaluations/mlcr-aa) 的 Pass rate，60 題各三次                                |
| `code-migration-v1-1`（Vals） | Coding／Agentic、Reasoning            | 題目相同，改用 Pi harness 並修訂隱藏測試。[舊版頁面](https://www.vals.ai/benchmarks/code-migration)標示封存並指向新版 |
| `finance-agent-v2-1`（Vals）  | Agentic／Knowledge、Coding、Reasoning | 更換評審、更新評分提示並修正題目與 rubric。[舊版頁面](https://www.vals.ai/benchmarks/fabv2)標示封存、不再測新模型     |
| `emb-v1-1`（Vals）            | Agentic／Reasoning、Language          | 更換 rubric 評審，並小幅修正儲存格比對。[舊版頁面](https://www.vals.ai/benchmarks/emb)標示封存並指向新版              |

次要維度不加權。三項 Vals 新版沿用舊版維度；Vals 都寫明新舊版分數不能直接比較，因此各用新的 ID，見[審核紀錄](../analysis/2026-12-23-vals-revisions-supersession.json)。

## 版本與範圍

起始 commit 為 main `a479a96`，分支 `data/frontiercs-mlcr-vals-revisions`。匯入前的資料存在 `artifacts/research/2026-12-23-adoption/import-baseline/`。

- **舊版本**：`sha256:1f2957cca5f3a4df9db8a0b8647f46992ff7f61ba0984e7e5d27abc12c0c3dcc`
- **新版本**：`sha256:5a8d8023a07dd2bfcfb7a2244c4335101f8291d504635c6f1400d4561204978a`
- **重新擷取**：FrontierCS（08:07 UTC）與 AA（08:09 UTC）。AA 除了新增 195 筆 MLCR-AA，既有 4512 筆分數與 426 筆成本都沒有改變。
- **離線重新物化**：Vals，使用當日例行刷新的擷取。4191 筆分數都沒有改變，只改變三項新版的 ID 與計分狀態。
- **其他來源**：沿用[當日例行刷新](2026-12-23.md)的快照。
- [Receipt](2026-12-23-benchmark-adoption-receipt.json)。第一次 release（`2026-12-23T08-13-51-625Z`）在單元測試失敗：同一台機器正在跑另一個專案的測試，`frontier-comparison.test.ts` 超過 5 秒上限，沒有斷言失敗；單獨執行約 1 秒。第二次（`2026-12-23T08-20-48-141Z`）只有一個 e2e 測試失敗：`common-benchmarks.spec.ts` 的手機版 effort 切換超過 30 秒，結束時機器負載為 75；同一測試單獨連跑 5 次都通過，每次 12–15 秒。兩次都沒有修改測試，負載下降後重跑。

| 項目            |    舊 |    新 | 增減 |
| --------------- | ----: | ----: | ---: |
| frontier        |    20 |    20 |    0 |
| profiles        |   457 |   458 |   +1 |
| evidence        | 13694 | 13920 | +226 |
| 比較用 evidence |  6520 |  6693 | +173 |
| costs           |  1387 |  1387 |    0 |
| presets         |    37 |    37 |    0 |

- **Profile**：新增 `stepfun-step-5-max` 與 `alibaba-qwen3-8-max-high`，移除 `stepfun-step-5-default`。FrontierCS 是第一個標明 Step 5 檔位的來源，其他來源未標檔位的 Step 5 因此由 `default` 推測為 `max`。

## 主畫面

| 名次 | 模型              | 檔位  |       Overall | 分差  | Comprehension | MLCR-AA |
| ---: | ----------------- | ----- | ------------: | ----- | ------------: | ------: |
|    1 | Claude Opus 5.6   | max   | 68.03 → 67.72 | −0.31 | 64.56 → 63.14 |    58.9 |
|    2 | Claude Fable 5.2  | max   | 66.79 → 65.71 | −1.08 | 63.39 → 58.51 |    43.9 |
|    3 | GPT-6.3 Astra     | max   | 64.77 → 63.49 | −1.28 | 64.20 → 58.42 |    41.1 |
|    4 | Gemini 4 Neon     | xhigh | 62.52 → 60.83 | −1.69 | 62.22 → 54.58 |    31.7 |
|    5 | Claude Sonnet 5.6 | max   | 60.55 → 59.87 | −0.68 | 60.07 → 57.00 |    47.8 |
|    6 | Gemini 4 Carbon   | high  | 58.68 → 56.55 | −2.12 | 57.68 → 48.12 |    19.4 |
|    7 | Claude Opus 5.5   | max   | 58.13 → 56.42 | −1.71 | 58.58 → 50.88 |    27.8 |
|    8 | Gemini Helium     | xhigh | 56.70 → 55.57 | −1.13 | 55.96 → 50.86 |    35.6 |

只有 Comprehension 改變（3 項測試增為 4 項），其他維度完全不變。

## 集合影響

| 集合                              | 共同測試     | 變化                                                                                                         |
| --------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------ |
| `aa-top-2`～`10`                  | 各多 MLCR-AA | 成員不變。`5`、`6`、`9`、`10` 的 Claude Sonnet 5.6 與 Gemini 4 Neon 互換第 4、5 名。                         |
| `coverage-2`                      | 61 → 63      | 三項 Vals 換成新版，另加 FrontierCS 2 與 MLCR-AA，名次不變。                                                 |
| `coverage-3`                      | 48 → 50      | 換成 Gemini 4 Carbon、Claude Opus 5.5、GPT-6.2 Sol；Claude Sonnet 5.5 與 Muse Wonder 退出。                  |
| `coverage-4`～`13`                | 各多 3 項    | 加入 EMB v1.1、Finance Agent v2.1、MLCR-AA。成員不變，`6`～`9` 與 `11`～`13` 名次小幅變動，最多移動 2 名。   |
| `coverage-14`                     | 20 → 22      | MiniMax M4、Muse Wonder、DeepSeek V4.1 Flash 1214 進入，Claude Opus 5.6、Claude Sonnet 5.6、Qwen4 Max 退出。 |
| `coverage-15`                     | 19 → 21      | 進入的三個模型同上，Claude Opus 5.6、Claude Sonnet 5.6、Gemini Helium 退出。                                 |
| `coverage-16`～`18`               | 各多 MLCR-AA | 成員不變，名次最多移動 2 名。                                                                                |
| `coverage-20`                     | 10 → 12      | 加入 EMB v1.1 與 Finance Agent v2.1，GPT-6.2 Sol 與 Claude Sonnet 5.6 互換第 6、7 名。                       |
| `coverage-19`、`decision-2`～`10` | 不變         | 不變                                                                                                         |

`coverage-N` 選的是共同測試最多的 N 個模型。Claude Opus 5.6 與 Sonnet 5.6 退出 `coverage-14`、`15`，是因為 Vals 只以 `high` 測它們，兩項 Vals 新版沒有它們代表檔位 `max` 的成績。

前沿 20 名的成員與 AA 分數不變；有 FrontierCS 成績的模型，獨立組織數會增加。

## FrontierCS 2 的檔位

頁面沒有標示檔位。直接套用跨來源推測會出錯：GPT 系列在這裡跑 `xhigh`，Gemini 系列跑 `high`，都不是它們的代表檔位。因此逐一查證：

- [論文](https://arxiv.org/abs/2610.29932)表 4 列出最早一批模型的檔位。
- 其餘取自[官方執行資料集](https://huggingface.co/datasets/FrontierCS2/FrontierCS-2-runs)的說明、模型名稱，或公開 trace 中主代理實際送出的檔位（每個模型兩份）。
- 逐模型依據見[檔位審核紀錄](../analysis/2026-12-23-frontiercs-2-efforts.json)。之後新增的模型在查明檔位前不計分。

照來源公布值計分，並揭露下列情形：

- **Gemini 4 Neon**：48 題中有 22 題採用 Pi 的執行結果，因為 Antigravity 中途被截斷。
- **Claude Opus 5.5、Claude Fable 5.1**：各有 1 題因拒答，後段由 Claude Opus 4.8 完成。
- **沒有身分的三列**：GLM 5.3、DeepSeek V4.1 Flash（未標日期）、Step 5 Preview 沒有登記身分，保留為證據，不進入比較。
- **成本**：頁面的每次執行成本是估計值，只保存在原始證據，不進入 ECO。

## 程式變更

- 新增 `frontiercs-materializer.ts`、`refresh-frontiercs.ts` 與測試，並接上離線重建。每個通過率都要等於 48 題逐題結果的加總，方法說明、題數或格式改變時停止。
- AA 擷取器加入 `mlcrOverall`，並以評測頁的 30 列交叉核對，全部相符。
- Vals 核可清單加入三項新版，品質政策排除三項舊版。

## 檔位推測揭露表（強制）

本次共 **1810 筆**未在來源明示檔位的紀錄，比當日例行刷新多 21 筆，都是 MLCR-AA。

- **新增的 21 筆**：10 筆由跨來源推測，11 筆沒有依據而採用 `default`。
- **改變的 12 筆**：AA 的 Step 5 由 `default` 改為 `max`，依據是 FrontierCS 的明示檔位。
- **預設集合採用推測檔位**：**0 筆**。

逐列明細見 [檔位表](2026-12-23-benchmark-adoption-effort-inferences.md) 與 [JSON](2026-12-23-benchmark-adoption-effort-inferences.json)。

## 獨立抽查

由沒有參與匯入的 Opus 子代理直接讀取來源網站，沒有分數、名稱、harness 或版本不符。

| 範圍                                  | 比對 | 相符 |
| ------------------------------------- | ---: | ---: |
| FrontierCS 2 全部列                   |   31 |   31 |
| FrontierCS 檔位（8 個模型，另選兩題） |   16 |   16 |
| MLCR-AA（含預設集合全部 8 個模型）    |   57 |   57 |
| Vals 三項新版的分數                   |  157 |  157 |
| 產品檢查（舊版不計分、檔位一致等）    |    3 |    3 |

- **Vals 檔位**：157 筆中 146 筆相同，其餘 11 筆是 Inkling 系列，網站寫 `0.99`，依 [SPEC](../SPEC.md) 規則保存為空值。三個舊版頁面都標示封存並指向新版。
- **沒有查的項目**：其他 23 個 FrontierCS 模型的 trace、Gemini 4 Neon 在 Pi 執行的檔位（匯入時查過兩題，都是 `high`）、其餘 138 筆 MLCR-AA、成本與身分對應。
- 逐筆紀錄保存在本機的委派紀錄。

## 已知未解

- **FrontierCS 2 還沒有 Claude Opus 5.6 與 Sonnet 5.6**，GPT-6.3 Astra 與兩個 Gemini 模型的檔位也和預設集合不同，短期內不會進入預設比較。
- **三項 Vals 新版的檔位也不齊**：Claude Fable 5.2、Opus 5.6、Sonnet 5.6 與 Gemini Helium 只有 `high` 或沒有成績。
- **異機種子包未匯出**：Google Drive 沒有掛載，待恢復後重跑 `pnpm evidence seed-export`。

## 重大變更判斷

計分項目的增減都是使用者當日決定的內容。預設集合的成員與名次不變，其他集合的變動都能由共同測試的增減解釋，沒有來源改值或無法解釋的變化，因此判定沒有需要停下審核的重大變更。
