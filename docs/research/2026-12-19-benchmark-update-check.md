# 2026-12-19 benchmark 聯網查核

距 12-18 查核（13:31 UTC）約 15 小時，於 04:50 UTC 重新抓取全部頁面與 32 個來源。前一次結果見 [2026-12-18 查核](2026-12-18-benchmark-update-check.md)。主要變化：

- **Google 發布 Gemini Helium**（12-18）：官方名稱是「Gemini Helium」，不是「Gemini 4 Helium」，API ID `gemini-helium`，定位是 Gemini 4 Hydrogen 的後繼。它已出現在 9 個現役來源，AA Intelligence Index v5.1（Xhigh）54.76，排進前沿第 6 名。依官方公告登記為 `google-gemini-helium`。
- **Vals 目錄頁不再連到 SalesBench**：連結換成新的社群 benchmark RecruiterBench，SalesBench 頁面本身仍在。匯入程式只擷取目錄頁上的連結，第一次匯入時 28 列已採用的 SalesBench 成績全部消失。已修正程式並重新匯入，28 列都保留。
- **AA 有 3 個模型有 Intelligence Index 卻一列都沒抓到**：Command A+、Mistral 5 Nano (Max)、Tencent Hy4 Flash 只出現在模型頁內嵌的 `releases` 清單，匯入程式沒有讀這份清單。已修正，並依官方證據登記 Command A+ 與 Tencent Hy4 Flash。
- **AA 同時公布 Gemini Helium 的 `(Minimal)` 與 `(Low)`**：依 2026-08-22 的使用者決定，同一來源對同一模型同時公布兩者時，`minimal` 列標為 `EXCLUDED`。這條規則原本只實作在 ARC Prize，已補到 AA。
- **Meta 發布 Muse Glimmer 1.5**（12-18，30B 開放權重）：出現在 AA Intelligence Index，依官方公告登記。
- AA v5.1 的涵蓋範圍擴大：Index 頁由「28 of 88 models」變為「29 of 96 models」，`/leaderboards/models` 有 Index 的列由 87 增為 94，原有的值都沒變。

## 範圍與基準

- **起始狀態**：main `2c7c46f`（PR #128，12-18 刷新已合併），產品 `sha256:1705bc182bd8ba694d96a1a161b9ef863e6b401ee8bb68944fa203a7865258f7`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-19` 上作業。本次在 aruru-x3d 上執行，工作目錄是 `artifacts/research/2026-12-19-benchmark-check/`。
- **擷取方式**：沿用前一次的 `fetch_all.py`，廠商頁 67 個（新增 Gemini Helium 官方頁 5 個）、benchmark 主辦方與線索頁 57 個，與 12-18 的原始檔比對。
  - 96 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理完成。
- **無法取得的頁面**：`ai.meta.com/blog/` 回 400，DeepSeek 的 `news1106` 回 404，Perplexity WANDR 回 403，與前一次相同。
  - LiveBench bundle `main.384a6c5b.js` 改名為 `main.40fb2f5f.js`，已加進 `URL_FIXES`。
- **工作分配**：
  - Opus 子代理分別負責頁面差異比對、全部來源的刷新，以及 AA 匯入程式的兩項修正。
  - 另一個 Opus 子代理做獨立抽查。
  - `gpt-6.2-sol` 審查 Vals 與 AA 的程式修正。

## Gemini Helium

- **官方證據**（都存在 `web/evidence/`）：
  - [Google 部落格](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/)，2026-12-18：「Today, we’re introducing Gemini Helium — bringing best-in-class intelligence with speed and efficiency for high-volume workloads, parallel subagents, and complex everyday tasks.」價格每百萬 token 輸入 $1.50、輸出 $7.50，context 1M。
  - [API 文件](https://ai.google.dev/gemini-api/docs/models/gemini-helium)：「Stable: `gemini-helium`」，思考等級 minimal、low、medium、high（預設）、xhigh。
  - [Model card](https://deepmind.google/models/model-cards/gemini-helium/)：「Gemini Helium is adapted from Gemini 4 Hydrogen (“Gemini Hydrogen”)」，與 Hydrogen 是不同的模型。
- **Google 同時改了顯示名稱**：API 文件把「Gemini 4 Hydrogen／Carbon／Neon」寫成「Gemini Hydrogen／Carbon／Neon」，model code 不變。目前所有來源仍用舊名，沒有造成解析失敗；日後來源改用新名時要加 alias。
- **Google 公布的成績**（「Gemini Helium results as of December, 2026」，取各 benchmark 最高的思考等級）：AA Index v5.1 55（Hydrogen 50）、Terminal-Bench 4.1 60.0%、Agents' Last Exam v1.1 74.3%、AutomationBench v1.5 52.0%、HLE-Diamond 64.7%、Terminal-Bench Science 61.0%。其中 AutomationBench、HLE-Diamond 註明取自 Zapier 與 AA。廠商發布頁不是現役來源，這些數字只作核對參考。
- **第三方來源**（都已解析到 `google-gemini-helium`）：

| 來源                 | 名稱                                            | 成績                                                                                                              |
| -------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| AA                   | `Gemini Helium (Xhigh/High/Medium/Low/Minimal)` | Index 54.76／49.81／39.92／25.11／20.88；Xhigh 的 FrontierCode 2.0 40.2%、Terminal-Bench 4.1 61.6%、GDP.pdf 37.4% |
| FrontierCode（主辦） | `Gemini Helium`（Antigravity CLI）              | xhigh 36.96、high 32.89、medium 22.27、low 7.91                                                                   |
| FrontierSWE          | `Gemini Helium`                                 | 55.25                                                                                                             |
| LiveBench 2.0        | `gemini-helium`（xhigh）                        | Browser 96.1、Coding 73.8、Reasoning 90.2 等 7 項                                                                 |
| Surge（9 個榜）      | `Gemini Helium (xHigh reasoning)`               | GDP.xlsx 56.2（第 1）、DayJob Healthcare 48.7（第 1）、Riemann 78.7 等                                            |
| Vals                 | `google/gemini-helium`（high）                  | Terminal-Bench 4.1 46.97、Vibe Code Bench 74.88 等 4 列採用；Vals Index 63.55 等 6 列不計分                       |
| Zapier               | `Gemini Helium (High)`／`(XHigh)`               | AutomationBench 1.5：48／52                                                                                       |

- **還沒有它的來源**：Epoch、ARC Prize、Agents' Last Exam、Terminal-Bench、CWE-bench、GBENCH、Scale、DeepSWE、MaxxBench。
- **Minimal 與 Low**：AA 對 Helium 同時公布 `(Minimal)` 與 `(Low)`，兩者原本都歸為 `low`。依 [SPEC §4.4](../SPEC.md#44-思考強度檔位) 的例外規則，`(Minimal)` 的 8 列成績與 2 列成本改標 `EXCLUDED`。

## Vals SalesBench

- Vals 目錄頁（<https://www.vals.ai/benchmarks>）原本連到 `community/salesbench`，12-19 改連 `community/recruiterbench`（新社群 benchmark，2 列，未採用）。SalesBench 頁面仍在，表格標題仍是「Systems (28)」。
- 匯入程式只擷取目錄頁上的連結，所以第一次匯入的退出碼是 0，SalesBench 的 28 列成績與 28 列成本卻全部消失。來源監測報出 `benchmark-disappeared salesbench`。
- **修正**：已核可、且前一份快照有成績的頁面，即使目錄頁不再連到它，仍以頁面網址照常擷取；validation report 新增「Approved pages no longer linked from the index」一節。頁面真的下架時擷取會失敗，不會讓成績無聲消失。離線重建（`rematerialize:vals`）用同一套規則。
- 重新匯入後 SalesBench 28 列都在，數值與 HEAD 相同。

## AA 漏抓的模型

- **原因**：匯入程式只從圖表選單與各 evaluation 頁的清單找出要抓的模型頁。Command A+（`command-a-plus`）、Mistral 5 Nano (Max)（`mistral-5-0-nano`）、Tencent Hy4 Flash（`tencent-hy4-flash`）只出現在每個 `/models/<slug>` 頁內嵌的 `releases` 清單。這份清單有 214 個模型，其中 41 個有 Index，只有這 3 個沒有被抓到。沒有任何文件規定要排除它們。
- **修正**：`releases` 清單中有 Intelligence Index、未刪除、發布日不早於 2025-08-17 的模型也抓取模型頁。今天正好多抓這 3 個模型頁，各新增 10～20 列。
- **身分**：
  - **Command A+**（Cohere）：[官方部落格](https://cohere.com/blog/command-a-plus)，2026-05-20：「Today, we’re releasing Command A+ open-source.」文件的 model ID 是 `command-a-plus-05-2026`。登記為 `cohere-command-a-plus`。
  - **Tencent Hy4 Flash**：Tencent 官方 Hugging Face [模型頁](https://huggingface.co/tencent/Hy4-flash)：「Hy4 flash is our most cost-effective Hy model to date」，220B 總參數、12B active，與既有的 Hy4 不同。沒有找到標明日期的公告，發布日記為 null。登記為 `tencent-hy4-flash`。
  - **Mistral 5 Nano**：12-18 已登記，今天開始有 AA 成績。

## 其他新模型

- **Muse Glimmer 1.5**（Meta）：[官方部落格](https://research.meta.ai/blog/muse-glimmer-1-5)，2026-12-18：「Today, we’re introducing Muse Glimmer 1.5, a 30-billion-parameter dense multimodal language model」。AA「Muse Glimmer 1.5 (Xhigh)」Index 30.96。登記為 `meta-muse-glimmer-1-5`，與 2026-08 的 Muse Glimmer 分開。
- **Ling 3.2 Flash**（InclusionAI）：已登記，今天新增 AA Index 29.47。
- **GPT-Live-1.2**（OpenAI，12-18）：即時語音與視訊模型，不是追蹤對象。
- Meta 的語音模型 `facebook/gslm2-*`、`spidr-2.0`：不是 LLM benchmark 對象。

## 新 benchmark（未採用）

- **TinkerBench-AA**：AA 的獨立評測（Thinking Machines TinkerBench v1.2，20 題，不計入 Index v5.1），GPT-6.3 Astra (max) 30.5 領先。來源監測報出 `catalog-added`、`unintegrated`。
- **RecruiterBench**：Vals 社群 benchmark，2 列，維持 `EXCLUDED`。
- Google 引用的 SWE-sweep、Video-MME-v2、TrustyWebBench v1.8（內部）、Gray Swan IPI 2.0 都不是現役來源。

## 關注的模型

- **GPT-6.3 Astra**：現役來源沒有新列。Epoch 的 Precision Chess `mean_score` 欄由 0.4325 改為 61.0（換了尺度），best score 沒變，這項不是計分的 benchmark。
- **DeepSeek V4.1 Flash 1214**：
  - ARC-AGI-2 新增 Max 80.83%、High 78.89%、Low 73.19%、None 1.67%（歸為 `non-reasoning`），附成本。
  - Surge 6 個榜新增 (Max) 列：ComplexConstraints 57.8、DayJob Finance 20.4、Healthcare 7.3、Law 3.8、Tax 2.7、Accounting 6.0。
  - 全部解析到 1214，沒有誤對到 1017。

## 現役來源

| 來源               | 畫面列數（前一次）            | 變化                                                                                                                                                             |
| ------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AA                 | 812（806）；Decision 35       | Index v5.1 85 → 96 列；新增 Helium 5 個 profile、Muse Glimmer 1.5、Ling 3.2 Flash，以及補抓的 3 個模型；GDP.pdf v1.1 92 → 99 列；FrontierCode 2.0 174 → 180 列。 |
| LiveBench          | 2.0：34（33）                 | 新增 `gemini-helium` 7 項；其餘列只有網址的快取參數改變。                                                                                                        |
| FrontierCode       | Best 38（37）、All 153（149） | 新增 Helium 4 列與成本。                                                                                                                                         |
| FrontierSWE        | 10（10）                      | 新增 Helium 55.25。                                                                                                                                              |
| Surge（10 個榜）   | 各增 1～2 列                  | Helium 9 列、1214 6 列、Gemini 4 Hydrogen Riemann 76、Ergo 1.0 CoreCraft 47.2；既有列沒有改值。                                                                  |
| ARC Prize          | —                             | 1214 新增 4 列；ARC 改為公布完整精度（92 個分數、73 個成本只有小數差異）；DeepSeek V4 Flash 0731 (High) 55.97 → 57.22；Gemini 3.6 Flash 四個檔位成本減半。       |
| Epoch              | —                             | 依模型、benchmark、檔位比對：新增 Mistral 5 Flash Preview 的 ECI 一列（不計分），沒有改值。                                                                      |
| Zapier             | 1.5「All 125」（123）         | 新增 Helium 2 列。                                                                                                                                               |
| Vals               | 目錄 48（48）                 | 新增 Helium 10 列、RecruiterBench 2 列；SalesBench 修正後保留（見上）；既有列沒有改值。                                                                          |
| Scale AI4Sci-Bench | 10（10）                      | 匯入失敗，原因同 12-18：頁面 10 列，主辦方 GitHub 圖 12 列，圖與 12-18 逐位元組相同。沿用 12-16 快照。                                                           |
| 其他 20 個來源     | 與前一次相同                  | 成績列沒有變；SWE Atlas、RSI Bench、Terminal-Bench 只有定位資訊改變。                                                                                            |

## 程式修正

- Vals：已核可的頁面在目錄頁失去連結時照常擷取（見上）。
- AA：從 `releases` 清單補抓有 Index 的模型；同一模型同時有 `(Minimal)` 與 `(Low)` 時排除 `minimal`。
- `pnpm source:rerun` 先前只還原來源快照，沒有還原來源監測狀態，第二次重跑會把第一次的結果當基準，隱藏 TinkerBench-AA 這類新增項目。現在一併還原 `data/source-monitoring/state/<id>.json`。

## 結論

現役來源有變，已匯入並完成 `pnpm data:release`，結果見[刷新報告](../refresh/2026-12-19.md)。原始擷取、SHA-256 與逐欄差異見同名 [JSON](2026-12-19-benchmark-update-check.json) 與 `artifacts/research/2026-12-19-benchmark-check/`。
