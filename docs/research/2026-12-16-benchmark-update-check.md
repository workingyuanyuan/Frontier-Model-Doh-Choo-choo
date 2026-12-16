# 2026-12-16 benchmark 聯網查核

距 12-15 查核（02:19 UTC）約 29 小時，於 07:42 UTC 重新抓取全部頁面與 32 個來源。前一次結果見 [2026-12-15 查核](2026-12-15-benchmark-update-check.md)。主要變化：

- **AA 與 Vals 首次收錄 `DeepSeek-V4.1-Flash-1214`**：AA Intelligence Index 40.64，Vals Index 61.46%（35 個模型中第 14）。全部解析到 12-15 登記的 1214。
- **AA Intelligence Index 出現 `Gemma 4 12B (Reasoning)`**：依 Google 官方模型卡與發布文登記為 `google-gemma-4-12b`。
- **集合都沒有變**：新成績的模型都不在前幾名，預設集合 `aa-top-8` 的名次與分數不變。詳見[刷新報告](../refresh/2026-12-16.md)。
- **Google 推出 Gemini Decision 2**（決策模型）：使用者當天決定追蹤決策模型，另開 Decision 集合，見[決策模型刷新報告](../refresh/2026-12-16-decision-models.md)。
- **ATLAS-Finance-AA 沒有變化**；**`Ergo 1.0 (12/11/26)` 仍沒有 Amazon 官方證據**。

## 範圍與基準

- **起始狀態**：main `465e570`（PR #122 的資料與 PR #123 的 ATLAS-Finance-AA 整合都已合併），產品 `sha256:4feb6fcfb6ebcc4566881566550c800968a96a79ce82d58c811902a2d46d7ab0`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-16` 上作業。本次在 aruru-x3d 上執行，工作目錄是 `artifacts/research/2026-12-16-benchmark-check/`。
- **擷取方式**：沿用前一次的 `fetch_all.py`，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，與前一次的原始檔比對。
  - 95 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理完成。
  - 新增一項處理：DeepMind 頁面有時以 gzip 傳回，比對前先解壓。
- **無法取得的頁面**：`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，DeepSeek 的 `news1106` 回 404，與前一次相同。清單上的 LiveBench bundle `main.cc7b26fc.js` 仍是 404，改用首頁載入的 `main.e1431949.js`，內容與 12-15 另存的檔案相同。
- **工作分配**：Opus 子代理分別負責頁面差異比對與全部來源的刷新；另一個 Opus 子代理做獨立抽查。

## DeepSeek-V4.1-Flash-1214

- **AA**（採用的來源）：12-15 的 changelog 寫「New language model evaluation results available / DeepSeek V4.1 Flash 1214 (Max) / Intelligence Index: 41」。
  - 匯入 10 筆成績：CritPt v2 66.29%、Terminal-Bench 4.1 53.03%、HLE Diamond 33.1%、AA-Briefcase 52.53% 等；Intelligence Index 40.64（`EXCLUDED`）。每個 Index 任務成本 $0.8575。
  - AA 把 1214 放在原本的 `/models/deepseek-v4-1-flash` 網址，`-1214` 網址是 404。原本不帶版本的「DeepSeek V4.1 Flash (Max)」移到新網址 `deepseek-v4-1-flash-0910`，名稱不變，仍不對應。1017 的列在 AA 標為 deprecated，數值照舊。
  - ATLAS-Finance-AA 的 1214 欄是空值，沒有成績。
- **Vals**（採用的來源）：新增模型頁「DeepSeek V4.1 Flash 1214 is an open-weight model from DeepSeek, released December 14, 2026. It ranks #14 of 35 models on the Vals Index with 61.46%」。10 個 benchmark 中計分的有 HLAB 15.83%、Legal Research 44.23%、Terminal-Bench 4.1 44.95%、Vibe Code Bench 72.93%。
- **LiveBench**：與 12-15 相同。
- 我逐一檢查 AA、Vals、LiveBench、Epoch：1214 只出現在明確標示 1214 的列，沒有列被誤解析到 1017；不帶版本的名稱仍不對應。
- **OpenRouter**（不是來源）：1214 價格由 $0.10／$0.40 調為 $0.30／$1.20 每百萬 token，與 DeepSeek 官方價格一致；另有 batch 版本。

## GPT-6.3 Astra

- **OpenAI 官方頁**：沒有新的成績、價格或 system card 更新。
- **Epoch**（採用的來源）：新增 ECI 174.91（綜合指數，`EXCLUDED`），以及 SpireClimb（Slay the Spire）0.683；SpireClimb 不是已計分的 benchmark，沒有匯入。
- **Scale Cooperation Bench**（未採用）：48.00，排第 1。
- **Fireworks SII**（未採用）：BioBench refusal 34.4。
- AA、Vals、Surge、ATLAS-Finance-AA 的 Astra 成績都沒有變。

## 其他模型

- **Gemma 4 12B（Google，2026-06-03）**：
  - AA 有「Gemma 4 12B (Reasoning)」與「(Non-reasoning)」的成績，今天第一次出現在 Intelligence Index（3.43）。AGENTS.md 要求 Index 上的名稱都要登記或記錄決定。
  - 官方證據：Google 官方 HF 模型卡 `google/gemma-4-12B-it`（Gemma 4 有 E2B、E4B、12B、26B A4B、31B 五種尺寸），以及 Google 部落格〈Introducing Gemma 4 12B〉（`datePublished` 2026-06-03）。已存到 `web/evidence/`。
  - 已在 `models.json` 新增 `google-gemma-4-12b`，AA 45 列因此解析到它。它不在前幾名，不影響集合。
- **Gemini Decision 2（Google，2026-12-15）**：Google 部落格「Today, we're releasing Gemini Decision 2, our latest decision model」，在 AA Decision Index 79 分並列第一，輸入每百萬 token $0.10、輸出不收費。這是決策（分類型）模型，同類的 Gemini Decision 1、Clef 2 都沒有追蹤，早上沒有登記；使用者同日決定追蹤，見[決策模型刷新報告](../refresh/2026-12-16-decision-models.md)。官方頁已存到 `web/evidence/`。
- **`Ergo 1.0 (12/11/26)`（Vals）**：Bedrock model card 仍寫「Model launch date: December 1, 2026」，只新增固定推理檔位的說明；AWS What's New 已沒有 Ergo 的項目；HF `Amazon-FMR` 沒有更新。繼續不對應。
- **不是新的追蹤對象**：Lyria 4（Google 音樂模型）、Nemotron 3.5 Decision（NVIDIA 決策模型）、Drex Max v2（Nace.AI，Vals ClaimBench）。Qwen3.8 Flash Next 今天上 OpenRouter，但早已登記。Muse Ember 1.1、Muse Spark Open 是既有模型，今天新出現在 Vals Index。

## 現役來源

| 來源              | 畫面列數（前一次） | 變化                                                                                                                                                                       |
| ----------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AA                | 801（800）         | 1214 的 10 筆成績與 2 筆成本；不帶版本的 DeepSeek V4.1 Flash 改用 `-0910` 網址；GDPval-AA 重新校準 116 列（最多 0.078 個百分點）；FrontierPhysics 新增 3 列；Gemma 4 12B。 |
| Vals              | —                  | 新增 17 列：1214 的 10 個 benchmark、Muse Ember 1.1 與 Muse Spark Open 各 3 列、ClaimBench `decision/drex-max-v2`（`EXCLUDED`、不對應）。既有列沒有改值。                  |
| Epoch             | —                  | 依模型、benchmark 與檔位比對：新增 3 列（1017 (max) Furniture Assembly 36.67%，GPT-6.3 Astra 與 Tencent Hy4 的 ECI）；ECI 重算 254 列（−0.31～+1.49，`EXCLUDED`）。        |
| Surge（2 個來源） | 與前一次相同       | Hy Hy4 (High reasoning) ComplexConstraints 66.8 → 68.1、GDP.xlsx 17.7 → 18.3。這個名稱本來就不對應。                                                                       |
| LiveBench         | 48（48）           | 成績與成本都沒有變。                                                                                                                                                       |
| 其他 26 個來源    | 與前一次相同       | 成績列都沒有變；SWE Atlas、FrontierCode、Zapier 只有中繼資料改變。                                                                                                         |

- 32 個匯入步驟第一次就全部成功，畫面列數都在匯入前以瀏覽器實測，只有 AA `/models` 由 800 變 801。
- 登記 Gemma 4 12B 後我依 OPERATIONS §3 離線重建來源；`biobasicsbench` 只有列序改變，整個目錄還原成 HEAD。
- Intelligence Index 上其他 4 個未對應名稱（GLM-5.3 Low/Max、MiMo-V2.6-Pro、Step 5 Preview）沒有變，已由 `frontier-identities.json` 處理。

## 新 benchmark／版本與待查線索

| 線索                    | 內容                                                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| AA ATLAS-Finance-AA     | 17 個模型與分數都沒有變。GPT-6.2 Astra、Gemini 4 Carbon、GPT-6 Astra 仍未列入；1017 (Max) 標為 deprecated。 |
| AA `-0910` 網址         | AA 似乎把不帶版本的 DeepSeek V4.1 Flash 視為 0910 checkpoint。沒有官方證據，維持不對應。                    |
| Epoch SpireClimb        | Epoch 新的遊戲類測試，GPT-6.3 Astra 0.683。不是已計分的 benchmark。                                         |
| Scale Cooperation Bench | 75 個職場協作任務，GPT-6.3 Astra 48.00 第一。不是採用的來源，只作線索。                                     |

## 證據與覆蓋限制

- 「沒有變化」的判斷，以抓取頁面的內容差異與來源快照為準；擷取清單之外只查了 AA 的模型索引、1214 模型頁與 ATLAS-Finance-AA 頁、LiveBench 資料檔、OpenRouter 模型清單、Vals 的 1214 模型頁、Gemma 4 12B 的 HF 模型卡與發布文，並做了兩次網路搜尋。
- 新存的官方頁與 SHA-256 在 `artifacts/research/2026-12-16-benchmark-check/web/evidence/SHA256SUMS`，我重新計算過，五個都相符；`extra/` 的檔案也都相符。
- 獨立抽查結果見刷新報告。
