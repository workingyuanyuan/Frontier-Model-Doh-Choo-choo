# 2026-12-10 資料刷新報告：SalesBench 的 `max` 歸入各模型最高檔

完整 release 通過；推測檔位由未參與推測的代理獨立核對（結果見下方「驗證」），**沒有需要停下來審核的重大變更**。

[前一次刷新](2026-12-10-ai4sci-salesbench.md)採用 Vals SalesBench 時，照原樣保存了 Vals 對 28 個模型一律標示的 `reasoning_effort: max`。Gemini 4 Neon、Gemini 4 Hydrogen、Grok 4.7 在 Vals 其他頁標為 `xhigh`，Gemini 4 Carbon 標為 `high`，因此多出 4 個只有 SalesBench 成績的 `-max` profile。使用者 2026-12-10 決定：**SalesBench 的 `max` 合併到各模型的最高檔**。

## 規則與實作

- **新規則 [SPEC §4.4 規則 1a](../SPEC.md#44-思考強度檔位)**：在 `data/mappings/profile-policy.json` 的 `modelHighestTierLabels` 列出的「來源＋benchmark＋標記」，不當作字面檔位。產品改用同一模型其他 `INCLUDED` 列直接標明的最高具名檔位。
  - 來源可以是其他來源，也可以是同來源的其他 benchmark。
  - 不算的列：同一規則下的列，以及 `non-reasoning`、推測結果或 `default`。
  - 找不到任何依據時，維持來源標記。
  - 目前只有一條：`vals-ai`／`salesbench`／`max`。
- **程式**：
  - `packages/benchmark-data/src/index.ts`：`ProfilePolicySchema` 新增選填的 `modelHighestTierLabels`。`decideProductEffort` 新增依據 `MODEL_HIGHEST`，排在直接採用來源欄位之前；分數與成本的產品 profile 都套用同一決定。
  - `packages/acquisition/src/effort-inference-report.ts`：validation report 的 C6 區段新增「Source labels mapped to each model's highest tier (user decision)」表，逐筆列出依據來源與依據列。release 報告的推測彙整會一併讀到這張表。
- **測試**：`profile-policy.test.ts` 新增 3 個合成資料案例，涵蓋以下情況：
  - 取最高具名檔位；同來源其他 benchmark 可作依據；EXCLUDED 列、同規則的列、`non-reasoning` 與其他模型不算。
  - 沒有依據時維持標記；不在規則內的來源／benchmark 不受影響；不帶規則時行為與原本相同。
  - 經 `applyProductProfilePolicy` 套用。

## 對應結果

25 個有模型身分的 SalesBench 列中，21 列在其他列已有 `max` 依據，維持 `max`。以下 4 列改變：

| 模型              | SalesBench | 產品檔位 | 依據列（validation report C6）                                                            |
| ----------------- | ---------: | -------- | ----------------------------------------------------------------------------------------- |
| Gemini 4 Carbon   |     37.984 | `high`   | `agents-last-exam:agents-last-exam:ale-claw-gemini-4-carbon-reasoning-high:1-1`           |
| Gemini 4 Hydrogen |     36.802 | `xhigh`  | `agents-last-exam:agents-last-exam:antigravity-cli-gemini-4-hydrogen-reasoning-xhigh:1-1` |
| Gemini 4 Neon     |     40.904 | `xhigh`  | `arc-prize:arc-agi-2:google-gemini-4-neon-xhigh:arc-agi-2-v2-semi-private`                |
| Grok 4.7          |     43.886 | `xhigh`  | `arc-prize:arc-agi-2:xai-grok-4-7-xhigh:arc-agi-2-v2-semi-private`                        |

另外 3 列（`anthropic/claude-opus-4-6-thinking`、`zai/glm-5.3`、`azure/mai-thinking-1`）沒有模型身分，不受影響。來源資料（`profile.effort` 仍為 `max`）與分數都沒有改動，只改產品歸檔。

## 版本與 release

- 起始 commit：`e162faeefea9096f49836d3280ff2075bf7044c0`（main，[PR #113](https://github.com/workingyuanyuan/Frontier-Model-Doh-Choo-choo/pull/113) 合併後），分支 `feat/salesbench-max-top-tier`。
- 舊版本：`sha256:b6dcf640569bccca21d6225578166d9f1535cc9a452aee46dffbcf41b7802115`
- 新版本：`sha256:a529449a36bf5996d676923ba40d7ef4dc077ba0a7d84c5c24a34f2a3433baab`
- Release `2026-12-10T03-11-55-621Z` 退出碼為 0，`receipt.status` 為 `complete`。八個步驟都通過。[Receipt](2026-12-10-salesbench-max-receipt.json)
- 沒有刷新任何來源。`materialize:effort-reports` 只改動 `data/sources/vals-ai/validation-report.md` 的 C6 區段。

| 項目     |    舊 |    新 | 增減 |
| -------- | ----: | ----: | ---: |
| frontier |    20 |    20 |    0 |
| profiles |   379 |   375 |   −4 |
| evidence | 12659 | 12659 |    0 |
| costs    |  1348 |  1348 |    0 |
| presets  |    28 |    28 |    0 |

移除的 profile：`google-gemini-4-carbon-max`、`google-gemini-4-hydrogen-max`、`google-gemini-4-neon-max`、`xai-grok-4-7-max`。

## 集合影響

SalesBench 成為 `aa-top-3`～`aa-top-6` 的共同測試。預設 `aa-top-9`、`aa-top-2`、`aa-top-7`～`aa-top-10` 與全部 coverage 集合不變。

| 集合       | Benchmark | 變化                                                                                                                                                                                                         |
| ---------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `aa-top-3` | 22 → 23   | Fable 5.2 −0.73、GPT-6.2 Astra −0.28、Gemini 4 Neon −0.86；名次不變                                                                                                                                          |
| `aa-top-4` | 22 → 23   | 同上，另 Gemini 4 Carbon −0.93；名次不變                                                                                                                                                                     |
| `aa-top-5` | 21 → 22   | Fable 5.2 −0.73、GPT-6.2 Astra −0.28、Gemini 4 Neon −0.86、Opus 5.5 −0.26、Gemini 4 Carbon −0.93；名次不變                                                                                                   |
| `aa-top-6` | 20 → 21   | **第 5、6 名互換**：GPT-6.2 Sol 62.25 → 62.18 升到第 5，Gemini 4 Carbon 62.89 → 61.96 降到第 6。原因是兩者原本只差 0.64，而 SalesBench 上 GPT-6.2 Sol 54.07、Gemini 4 Carbon 37.98，在這組中分別是最高與最低 |

`aa-top-6` 的互換來自使用者決定採用的新測試，不是計分口徑改變。依 AGENTS.md，預設集合以外的重排直接套用並告知使用者。

## 驗證

- `pnpm --filter @llm-bench/benchmark-data typecheck`、`build` 通過；`profile-policy.test.ts` 8 個測試通過；acquisition 672 個測試、`pnpm lint` 通過；改動檔案 `prettier --check` 通過。
- Release 的 `fresh`、`tests`、`site`、`e2e` 步驟全部通過。
- **推測檔位的獨立核對**（SPEC §4.5 要求由未參與推測的代理放行）：原定交給 agy `gemini-4-neon-medium`，但它回報 429 配額用盡（約 95 小時後重置），改由全新的 Opus 子代理執行同一份任務說明。它自己寫腳本重算每個模型的最高具名檔位，不採用 C6 表的結論。結果見 `artifacts/research/2026-12-10-benchmark-check/salesbench-max-check/REPORT.md`，結果如下。
  - 讀入 32 個白名單來源，共 12,659 列。
  - 4 筆對應全部 confirmed，沒有比對應結果更高的檔位：Gemini 4 Carbon 只有 low／medium／high；Gemini 4 Hydrogen、Gemini 4 Neon、Grok 4.7 最高都是 xhigh。
  - 其餘 21 個模型在其他列都有 INCLUDED 的 `max`，維持 `max` 正確。
  - 沒有找不到依據的列。

## 判定

沒有重大變更：

- 規則由使用者決定，只影響 SalesBench 4 列的產品檔位。
- 預設集合不變，`aa-top-6` 的互換可以由新測試的分數直接解釋。
- 沒有無法解釋的數值變化。

依 AGENTS.md 直接提交並開 PR 自動合併。
