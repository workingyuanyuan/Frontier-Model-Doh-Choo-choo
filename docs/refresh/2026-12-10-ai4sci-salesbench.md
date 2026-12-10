# 2026-12-10 資料刷新報告：採用 Scale AI4Sci-Bench 與 Vals SalesBench

完整 release 通過，獨立抽查 8 筆全部相符，**沒有需要停下來審核的重大變更**。

使用者 2026-12-10 決定採用 12-08 查核發現的兩個新 benchmark（[查核紀錄](../research/2026-12-08-benchmark-update-check.md)）：

- Scale AI4Sci-Bench：新增來源 `scale-ai4sci-bench`，benchmark `ai4sci-bench`。
- Vals SalesBench：在既有來源 `vals-ai` 中核准，benchmark `salesbench`。

預設集合 `aa-top-9` 的成員、benchmark、分數與名次完全不變。`aa-top-2`～`aa-top-4` 多了新測試，總分下降 0.87～1.32，名次不變。`coverage-2` 依既有平手規則換了一個成員。

## 版本與來源基準

- 起始 commit：`9727b1585ae21872a4bde558f04b3f333f674f83`（main，12-10 每日刷新合併後），分支 `feat/adopt-ai4sci-salesbench`。
- 舊版本：`sha256:fc903bd48c626a29434c71cfe82a68e872beaccdf517ae46f6c71e71fb7260b5`
- 新版本：`sha256:b6dcf640569bccca21d6225578166d9f1535cc9a452aee46dffbcf41b7802115`
- Release `2026-12-10T02-56-25-521Z` 退出碼為 0，`receipt.status` 為 `complete`。八個步驟（`sources`、`evidence`、`frontier`、`product`、`fresh`、`tests`、`site`、`e2e`）的退出碼都是 0。[Receipt](2026-12-10-ai4sci-salesbench-receipt.json)
- 範圍：只刷新兩個來源，其餘來源的快照與 HEAD 相同。
  - 新來源 `scale-ai4sci-bench`：`materialize:scale-ai4sci-bench`。
  - `vals-ai` 線上刷新。
- `materialize:snapshots` 讓 biobasicsbench 的列順序改變，已還原成 HEAD；epoch-ai／gbench 驗證報告的 effort 段落以 `materialize:effort-reports` 恢復成 HEAD。

| 項目     |    舊 |    新 | 增減 |
| -------- | ----: | ----: | ---: |
| frontier |    20 |    20 |    0 |
| profiles |   375 |   379 |   +4 |
| evidence | 12594 | 12659 |  +65 |
| costs    |  1348 |  1348 |    0 |
| presets  |    28 |    28 |    0 |

新增的 4 個 profile：`google-gemini-4-carbon-max`、`google-gemini-4-hydrogen-max`、`google-gemini-4-neon-max`、`xai-grok-4-7-max`。來源見下方 SalesBench 的 effort 說明。

## 政策決定（代理依證據決定，使用者可調整）

| Benchmark      | 主維度    | 次維度              | 依據                                                                                                                       |
| -------------- | --------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `ai4sci-bench` | reasoning | agentic、coding     | 與 FrontierPhysics、CritPt v2 相同：代理在沙盒內寫程式分析原始實驗資料。官方失敗分析指出多數失敗出在科學推理（決策與結果） |
| `salesbench`   | agentic   | language、reasoning | 使用工具完成業務流程（交易審查、寫給買方的郵件、內外部文件）；寫作品質與判斷是主要評分對象                                 |

- **AI4Sci-Bench 角色**為 `ORGANIZER`（Scale 自行出題與評測）。指標 Pass@1：100 題、每題 3 次嘗試，單次嘗試通過的比例（0–100）。官方未公布版本號，`benchmarkVersion` 保持 null；信賴區間只保存在 provenance，不計分。
- **SalesBench 角色**為 `ORGANIZER`（Actively AI 建立，Vals 以 Community benchmark 發布）。指標是 Vals 的 accuracy，版本 2.3 取自頁面 `version` 欄位。成本不採用：Vals 只核准 `vals_index` 的成本。
- **核准鍵** `community/salesbench`：Vals index 上的連結是 `/community/salesbench`，加上目錄前綴可避免和 `/benchmarks/` 底下的同名頁衝突。其他 community 頁（`collaborative_intelligence`、`audio_deepfake_detection`）照常擷取但維持未核准（EXCLUDED）。

## 擷取結果

### Scale AI4Sci-Bench（新來源）

- 頁面 `https://labs.scale.com/leaderboard/ai4sci`：Next RSC 內嵌 10 列，畫面列數 10。
- 頁面只列模型名稱，不標 effort。官方方法說明寫「Seven frontier models ... Three also ran at a higher reasoning effort, giving ten arms」，因此同名列各代表一個 effort。
- effort 與 harness 取自主辦方公開 repo 的榜單圖 `scaleapi/ai4sci-benchmark-public/assets/charts/leaderboard_light.svg`，此圖也存為 evidence。
  - 對應方式：每列以「模型名稱＋分數取到小數一位」對上圖中尚未使用的組別。
  - 以下情況會停止：頁面列數與圖中組別數不同、有列對不上、有組別沒用到、題數標記不是 100，或頁面開始發布 variants。
- GPT-6.2 Astra 的 high 與 max 都是 24.3，因此依列出順序配對；兩種配對的分數都相同，validation report 有記錄。兩列的信賴區間（7.2／7.5）各屬於哪個 effort 無法判斷，但信賴區間不計分。

| 模型            | Profile                           | Harness         | Pass@1 |
| --------------- | --------------------------------- | --------------- | -----: |
| GPT-6.2 Astra   | `openai-gpt-6-2-astra-high`       | Codex           |   24.3 |
| GPT-6.2 Astra   | `openai-gpt-6-2-astra-max`        | Codex           |   24.3 |
| Fable-5.2       | `anthropic-claude-fable-5-2-max`  | Claude Code     |   20.3 |
| Fable-5.2       | `anthropic-claude-fable-5-2-high` | Claude Code     |   16.7 |
| Gemini-4 Neon   | `google-gemini-4-neon-xhigh`      | Gemini CLI      |   14.3 |
| Gemini-4 Carbon | `google-gemini-4-carbon-high`     | Antigravity CLI |   11.7 |
| Gemini-4 Neon   | `google-gemini-4-neon-high`       | Gemini CLI      |   11.7 |
| Opus-5.5        | `anthropic-claude-opus-5-5-high`  | Claude Code     |    7.3 |
| GPT-6 Astra     | `openai-gpt-6-astra-high`         | Codex           |    5.7 |
| Fable-5.1       | `anthropic-claude-fable-5-1-high` | Claude Code     |    3.7 |

**新增 5 個精確別名**（沒有新增模型）：`Fable-5.1`、`Fable-5.2`、`Opus-5.5`、`Gemini-4 Neon`、`Gemini-4 Carbon`。

- 依據：Scale 頁面的公司欄位，以及官方 repo 的執行指令（例如 `-m claude-opus-5-5`）。
- 這些字串不出現在其他來源，不影響其他來源的比對。

### Vals SalesBench

- `refresh-vals.ts` 原本只列舉 index 上的 `/benchmarks/<slug>` 連結，現在也列舉 `/community/<slug>`。既有 `/benchmarks/` 頁面的網址與 evidence 不變。
- 離線重建 `rematerialize-vals.ts` 與目錄監測也改用同一套列舉。
- 頁面 `https://www.vals.ai/community/salesbench`：28 列，表頭「Systems (28)」與 `metadata.total_models` 相符，全部 INCLUDED。
- 3 個名稱沒有模型身分，以 null 保存，不進產品：
  - `anthropic/claude-opus-4-6-thinking`、`zai/glm-5.3`：在 Vals 其他頁原本就對不到。
  - `azure/mai-thinking-1`：新出現於 Vals，不在 AA Intelligence Index 上，因此不需要登記。
- **Effort**：Vals 頁面把 28 個模型的 `reasoning_effort` 都標為 `max`，照原樣保存。
  - Gemini 4 Neon／Hydrogen、Grok 4.7 在 Vals 其他頁標的是 `xhigh`，Gemini 4 Carbon 是 `high`。沒有證據顯示 SalesBench 的 `max` 就是這些檔位，因此不合併，產生 4 個只有 SalesBench 成績的 `-max` profile。
  - 結果：這些模型的 SalesBench 成績不會進入以其代表 profile 計算的集合。
- 其他 Vals 變動：以 benchmark＋模型＋effort＋版本比對，HEAD 之後新增 55 列：SalesBench 28 列，加上兩個未核准 community 頁共 27 列（EXCLUDED）。沒有刪除或數值變動；既有列只有 `observedAt` 與 evidence 更新。
- 來源監測：vals-ai 與同日上午的快照相比，沒有差異。

## 集合影響

Frontier 前 20 名與 AA 分數不變。所有集合的名次都不變。

| 集合                    | Benchmark            | 變化                                                                                                                                                                                                                                               |
| ----------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aa-top-2`              | 35 → 37，加入兩項    | Fable 5.2 66.95 → 65.85（−1.11）；GPT-6.2 Astra 64.34 → 63.47（−0.87）                                                                                                                                                                             |
| `aa-top-3`              | 21 → 22，加入 AI4Sci | Fable 5.2 −1.24、GPT-6.2 Astra −1.19、Gemini 4 Neon −1.32                                                                                                                                                                                          |
| `aa-top-4`              | 21 → 22，加入 AI4Sci | 同上，另 Gemini 4 Carbon −1.26                                                                                                                                                                                                                     |
| `aa-top-5`～`aa-top-10` | 不變                 | Claude Opus 5.5 的代表 profile 是 `max`，但 AI4Sci 只有 `high`，所以從 `aa-top-5` 起 AI4Sci 不是共同測試                                                                                                                                           |
| `coverage-2`            | 57 → 57              | 成員由 Opus 5.5＋GPT-6.1 Sol 改為 Opus 5.5＋Sonnet 5.5。兩組都是 57 個共同測試；依 [FRONTIER_POLICY](../FRONTIER_POLICY.md#測試覆蓋最佳化集合) 的平手順序，取窗口名次較前的組合（Sonnet 5.5 第 8 名、GPT-6.1 Sol 第 9 名）。Opus 5.5 66.17 → 66.52 |
| `coverage-3`～`-20`     | 不變                 | —                                                                                                                                                                                                                                                  |

總分下降是因為新測試的分數普遍較低（AI4Sci 最高 24.3），屬於加入新測試的預期效果，不是計分口徑改變。

## 驗證

- `pnpm --filter @llm-bench/acquisition test`：672 個測試通過（新增合成資料測試：AI4Sci 的 effort 對應、同分配對與各停止條件；Vals 的 community 連結列舉與網址組成）。`pnpm lint` 通過，改動檔案逐一 `prettier --check` 通過，`check:replay` 通過。
- Release 的 `fresh`、`tests`、`site`、`e2e` 步驟全部通過。
- **獨立抽查**（agy `gemini-4-neon-medium`，未參與匯入）：8 筆全部 live 相符，包含 AI4Sci 5 筆（GPT-6.2 Astra high／max、Fable-5.2 high／max、Gemini-4 Carbon），每筆同時核對頁面分數與 GitHub 圖的 effort／harness；以及 SalesBench 3 筆（最高、中段、最低，含版本與 effort）。我重算了 3 個原始檔的 SHA-256，並在原始檔中找到全部抽查值。結果在 `artifacts/research/2026-12-10-benchmark-check/adoption-spot-check/`。

## 判定

沒有重大變更：

- 新 benchmark 由使用者決定採用，維度依既有同類 benchmark 配置。
- 預設集合完全不變，其他集合的名次都不變。
- `coverage-2` 的成員更換可由既有平手規則解釋。
- 沒有無法解釋的數值變化。

依 AGENTS.md 直接提交並開 PR 自動合併。
