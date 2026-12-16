# 2026-12-16 資料刷新報告：追蹤決策模型（Decision 集合）

當天[聯網查核](../research/2026-12-16-benchmark-update-check.md)發現 Google 發布 Gemini Decision 2。決策模型對固定答案集的每個選項回傳機率，不產生文字。使用者同日指示「追蹤」，並選定三點：

- 另開第三組集合 Decision；
- AA Decision Index 的 6 項組成測試與 Vals 的 2 項全部計分；
- 有官方證據的決策模型全部登記。

最後一次 release `2026-12-16T14-26-17-756Z` 為 `complete`，獨立抽查 31 筆成績與 8 個模型身分全部相符。**預設集合 `aa-top-8` 與所有 `aa-top-N` 完全不變。**

這次先**停在審核階段**，原因有三，詳見文末：

- 新增了一組產品集合；
- `coverage-3` 換了一個成員；
- 8 項 benchmark 的維度對應是代理提出的，依 AGENTS.md 屬於使用者決定的計分政策。

使用者看過後於同日核准：照目前內容上線，ClaimBench 照常計分。

## 使用者決定與代理決定

**使用者決定（2026-12-16）：**

1. 以第三組集合 Decision（`decision-N`）追蹤決策模型。
2. 計分 8 項 benchmark：
   - AA Decision Index v2.1 的 6 項組成：AA-Paperclip、EvalSafe-O\*NET-AA、When2Call、AA-Omniscience-Decision v1.1、HLE-MultiChoice v1.1、AA-Symmetry v1.1。
   - Vals 的 ClaimBench 與 RollerCoasterTycoonBench（`rctbench`）。
   - 綜合指數本身不計分，依專案規則只用來排名。
3. 有官方證據的決策模型全部登記。

**代理提出、使用者同日核准的標 ★：**

- ★ **維度對應**：見 [BENCHMARK_DIMENSION_MAPPING.md](../BENCHMARK_DIMENSION_MAPPING.md#2026-12-16-decision-benchmarks)。
  - AA-Paperclip、EvalSafe-O\*NET-AA、AA-Symmetry、ClaimBench：主 Comprehension。
  - When2Call、rctbench：主 Agentic。
  - AA-Omniscience-Decision、HLE-MultiChoice：主 Knowledge，比照 `aa-omniscience` 與 HLE。
  - `source-monitoring.json` 的註記寫明「dimensions proposed by the agent and approved by the user the same day」。
- **指標**：AA 每項評測自己的主指標 Decision Score，也就是正確率扣掉所選答案機率的 Brier 分數（0–100）；AA-Symmetry 用 Symmetry Score。Vals 用 accuracy。正確率、Brier、拒答率等次要指標不物化。
- ★ **集合規則**，見 [FRONTIER_POLICY.md](../FRONTIER_POLICY.md)：
  - 排名依同一份 AA 快照的 Decision Index，決策模型與語言模型一起排，每個模型取名次最好的 profile。
  - 窗口取前 10 個合格模型，N = 2～10。
  - **不要求兩個獨立組織的成績**，因為 Vals 只涵蓋一部分決策模型，例如 Gemini Decision 2、GLiDE v1.3 都還沒有 Vals 成績。
  - 預設集合仍是前沿集合；切換集合時保留模型數。
- **成本**：AA 的 Decision 每題成本是六項評測的平均，單位與現有任何成本群組都不同，所以不匯入，保持 null。決策模型的 ECO 欄因此顯示 N/A；同一表上的語言模型（Haiku 5.5、GPT-6 Luna）仍顯示它們一般 LLM 任務成本算出的 ECO。

## 模型身分

另一個 Opus 子代理找廠商官方證據。我抽驗了 6 個，獨立抽查代理另驗了 8 個。結果：新增 **41 個模型**，涵蓋 16 家廠商。

- AA 的 34 個決策模型中登記了 33 個，另外 8 個只出現在 Vals。
- 新 provider：`baselabs`、`celeris`、`cloudflare`、`fastino`、`inception`、`liquid`、`microsoft`、`nace`、`perplexity`、`scaledown`、`sciforium`、`subquadratic`、`typesafe`。沿用的 provider 是 `google`、`nvidia`、`upstage`。
- 證據放在 `artifacts/research/2026-12-16-decision-models/evidence/`，共 97 個檔案，附 `SHA256SUMS`。`check.py` 驗證每段引文、雜湊與 alias 碰撞，結果 PASS。
- **AA 與 Vals 名稱的對應都有官方文字**：Base Labs 寫明 bison-1、mammoth-1、elephant-1 分別是 31B、27B、9B，並引用自家模型的 AA 分數，因此對應到 AA 的「Bison 31B」等名稱。這屬於間接推論，抽查代理特別註明。`clef-2` 是不同 backbone 的新模型，不與 Clef 合併。
- **發布日期**：官方沒有寫日期的保持 null，共 13 個，例如 GLiDE v1.3、d1.3-ultra、Perplexity Decider 系列。Microsoft-Decision-1.1 的 2026-11-17 只出現在 Foundry 官方頁的內嵌模型卡資料。
- **證據較弱、仍登記的兩個**：
  - `fastino-glide-v1-3`：只有 Fastino 家族文章的一行更新，寫明它是決策模型並引用 AA 名次。
  - `scaledown-classify-1`：官方自稱「constrained decoding models」。

**沒有登記的 7 個名稱：**

| 名稱                                                    | 原因                                                                                                                                                                                                                        |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AA `GPT-6 Luna (Decisions)`、Vals `decision/gpt-6-luna` | OpenAI 官方文件說 Decisions API 目前只支援 `gpt-6-luna`，所以它是 GPT-6 Luna 的另一種服務方式，不是另一個模型。但 profile 只依 effort 區分，沒有「服務方式」這個維度；併入會把決策成績算到 LLM 的 profile，所以保持不對應。 |
| Vals `decision/drex-max`、`drex-v2.0`、`drex-v1.5`      | Nace 已停用這些 API id，改轉給後繼模型；Vals 在停用之後才公布，實際測到的可能是後繼模型。                                                                                                                                   |
| Vals `decision/decider-v1.1-27b`                        | Perplexity 的 HF 卡與 API 文件說法互相矛盾。                                                                                                                                                                                |
| Vals `decision/qwen-decision-model`                     | Alibaba 有 `decision-model`，但沒有官方文字使用這個名稱。                                                                                                                                                                   |
| Vals `decision/tev1-4b-experimental`                    | Together 官方寫它只回一個答案（「one answer out」），不符合「每個選項回傳機率」的定義。                                                                                                                                     |

這些都不在 AA Intelligence Index 上，不受 `identity-review.json` 的規則約束。

## 程式變更

由 Opus 子代理實作，另一個 Opus 子代理做唯讀審查。我讀過關鍵差異，並修正了審查指出的問題。

- **擷取**：
  - `packages/acquisition/src/artificial-analysis-decision.ts`（新增）：解析 Decision Index 與 6 個評測頁 RSC payload 裡的 `contestants`。每項分數從該評測頁讀主指標，再與 Index 頁逐值比對（6 × 38 全部相同）。
  - AA 刷新新增必填參數 `--visual-decision-model-count`，與畫面上「of N models」的數字核對。
  - 語言模型從名稱讀 effort，決策模型只以完整名稱解析，`GPT-6 Luna (Decisions)` 因此不會落到 GPT-6 Luna。
- **Vals**：`vals-materializer.ts` 核准 `claimbench`、`rctbench`，角色 `ORGANIZER`。
- **建置**：`generate-frontier-set.ts` 新增 Decision 窗口與 `decision-N` cohort。audit 新增 `decision` 段，列出 skipped 與 unresolved。產品新增選填欄位 `decisionWindow`。
- **UI 與 agent 頁面**：排行榜切換多了 Decision；preset 頁與 Markdown/JSON 多了「Decision #」欄位（`decisionWindowRank`，Decision Index 窗口內的名次），其他集合仍是「Frontier #」。
- **依審查修正的兩處**（我自己改的）：
  - 原本 Decision preset 的「Frontier #」欄位對決策模型一律顯示 N/A，已改成顯示 Decision Index 窗口名次。
  - 集合規則文字原本寫「registered」，改為「eligible」：不合格的模型會被略過。
  - 另外更正 `GPT-6 Luna (Decisions)` 的程式註解，與上面的官方證據一致。
- **測試**（全部使用合成資料，沒有寫死資料數值）：
  - `artificial-analysis-decision.test.ts` 7 個。
  - `decision-group.test.ts` 5 個。
  - `preset-family.test.ts`。
  - e2e 新增「切換到 Decision」：如果產品沒有 Decision 集合就跳過。
  - `agent-surfaces.spec.ts` 的跨表面比對改讀各集合自己的名次欄。
- **檢查**：typecheck、lint、單元測試（acquisition 691、benchmark-data 164、bench 206）都通過。prettier 對所有改動檔案通過；`.claude/worktrees/` 太大，無法在本機跑完整的 `pnpm format`。
- **審查列出、這次沒改的潛在風險**：
  - 前沿模型的代表 effort 取「可計分 benchmark 最多」的 profile。AA 只用 Max/Low 跑語言模型的決策測試，未來可能因此翻轉代表 effort。這次沒有發生。
  - Decision 頁的任何異常（分數超出 0–100、slug 重複）會讓整個 AA 物化失敗。

## 版本與來源基準

- **起始點**：分支 `feat/decision-models`，由 main `bb269ba` 開始（PR #124 的資料加上 PR #125 的 e2e 修正）。
- **舊版本**：`sha256:1f926770eff1cc0c09702105e55d889e0a721cb34e53e3f68ed7808b22d31a4b`
- **新版本**：`sha256:9a2c4a1f8e9b60314ba991d514d561cfe0b9fc931bab597af84873f2116bc424`
- **AA 重新擷取**：
  - 畫面計數：`/models` 801 個 profile，Decision Index 34 個決策模型（預設只顯示 21 個）。
  - `data:refresh-diff`：AA +266 列，沒有刪除或改值，也就是只有決策資料。
- **登記模型後依 OPERATIONS §3 離線重建**：
  - AA 有 231 列改為解析到新模型（33 個模型，每個 7 列）。
  - Vals 有 43 列改為解析到新模型。
  - 沒有其他列改變。`biobasicsbench` 只有列序改變，已還原成 HEAD。
- **Release**：
  - `2026-12-16T13-58-51-020Z`：complete。
  - `14-10-45-983Z`：UI 修正後跑，e2e 失敗 18 個，原因是跨表面比對還讀舊欄位，已修正。
  - 最終 `2026-12-16T14-26-17-756Z`：退出碼 0，complete，八個步驟都是 0。[Receipt](2026-12-16-decision-models-receipt.json)。
- **Stop gate**：沒有輸出。

| 項目                |    舊 |    新 | 增減 |
| ------------------- | ----: | ----: | ---: |
| frontier            |    20 |    20 |    0 |
| profiles            |   386 |   427 |  +41 |
| evidence            | 13069 | 13335 | +266 |
| comparison evidence |  5978 |  6248 | +270 |
| costs               |  1363 |  1363 |    0 |
| presets             |    28 |    37 |   +9 |

## 產品差異

- **新增 evidence 266 筆，都是 AA**：
  - 6 項組成各 38 筆，`INCLUDED`。
  - Decision Index 38 筆，`EXCLUDED`，只用來排名。
  - 38 個參賽者中：33 個是新登記的決策模型；4 個是既有語言模型的 profile（Claude Haiku 5.5 Max/Low、GPT-6 Luna Max/Low）；1 個不對應（`GPT-6 Luna (Decisions)`）。
- **Vals**：ClaimBench 40 列、rctbench 20 列由 `EXCLUDED` 改為 `INCLUDED`，數值沒有變。其中 43 列解析到新模型，5 列是既有 LLM（Claude Opus/Sonnet/Haiku 5.5、GPT-6 Luna、GPT-6.1 Sol）。
- **新集合 `decision-2`～`decision-10`**：共同測試都是 6 項 AA 組成。ClaimBench/rctbench 不在其中，因為窗口內的 Gemini Decision 2、GLiDE v1.3 等沒有 Vals 成績。`decision-10` 的排名：

| 名次 | 模型 (profile)         | Overall | Decision Index |
| ---: | ---------------------- | ------: | -------------: |
|    1 | Gemini Decision 2      |   78.30 |          78.63 |
|    2 | GLiDE v1.3             |   76.71 |          79.14 |
|    3 | SubQ Snap 1.3          |   76.22 |          76.95 |
|    4 | d1.3-ultra             |   76.06 |          76.43 |
|    5 | bison-1                |   76.00 |          75.88 |
|    6 | Drex Max v2            |   75.79 |          76.89 |
|    7 | Claude Haiku 5.5 (max) |   74.96 |          76.49 |
|    8 | d1.2-ultra             |   74.29 |          74.85 |
|    9 | Drex Max v1.2          |   74.28 |          75.11 |
|   10 | GPT-6 Luna (max)       |   72.25 |          75.67 |

Overall 是本站六維加權後的分數，與 AA 的指數加權不同，所以名次略有差異。`decision-N` 取 Decision Index 前 N 名，例如 `decision-8` 不含 d1.2-ultra 與 Drex Max v1.2。

- **既有集合**：
  - `aa-top-2`～`aa-top-10` 與預設 `aa-top-8`：模型、測試、分數完全不變。
  - `coverage-2`：共同測試 58 → 59（多了 ClaimBench），成員與名次不變。Opus 5.5 66.81 → 67.56，Sonnet 5.5 61.96 → 62.81。
  - **`coverage-3` 換了一個成員**：GPT-6 Astra (max) 移出，Claude Sonnet 5.5 (max) 加入。共同測試 54 → 55：多了 a2j、ClaimBench、FrontierPhysics、Public Benefits Bench，少了 ARC-AGI-2、DAYJOB Accounting、EBR-bench。原因是 ClaimBench 讓 Opus/Sonnet 5.5 與 GPT-6.1 Sol 多了一項共同測試。
  - `coverage-4`～`coverage-20` 不變。
- **ClaimBench 接近飽和**：5 個語言模型 profile 是 100 分，決策模型大多在 95～100。使用者核准照常計分，不列入品質政策限制；維度文件的 Limits 註明飽和。

## 獨立抽查

由另一個 Opus 子代理完成，結果在 `artifacts/research/2026-12-16-decision-models/spot-check/REPORT.md`。

- **成績 31 筆全部相符**：
  - 分布：6 項 AA 組成各 3～4 筆（包含 Gemini Decision 2 的 HLE-MultiChoice、When2Call，以及 Haiku 5.5、GPT-6 Luna 的列）、Decision Index 3 筆、ClaimBench 4 筆、rctbench 4 筆。
  - 每筆都比了兩次：今天抓的資料用完整精度比，瀏覽器實際顯示的值用網站精度比（AA 整數、Vals 兩位小數）。名稱逐字相符，包含「(Max)」「(Low)」。
  - AA 評測頁預設只列 21～23 個模型，需要打開「Include language models」並按「Select all」才會全部出現。
  - 3 筆 Decision Index 依頁面列出的權重，由六項分數重算，誤差小於 1.5e-14。
  - 9 個存檔的 SHA-256 全部相符。
- **模型身分 8 個全部相符**：
  - 抽查的是 Gemini Decision 2、bison-1、GLiDE v1.3、Microsoft-Decision-1.1、Clef 2、Drex Max v2、d1.3-ultra、Solar Decide。
  - 23 段引文今天都在廠商自己網域的頁面上找到，14 個證據檔與 `SHA256SUMS` 一致。

## 審核與核准

依 AGENTS.md，以下屬於需要使用者確認的變更，使用者已於同日核准上線：

1. **新的產品集合 Decision**：使用者已同意方向，但窗口 10、不要求兩個組織、混排語言模型、成本保持 null 等規則是代理決定的。
2. **維度對應 ★**：新 benchmark 的計分政策由使用者決定。
3. **`coverage-3` 成員改變**：原因可以解釋（新增 ClaimBench），但仍是可見的重排。

預設集合沒有變。數值抽查全部相符，沒有無法解釋的變化。
