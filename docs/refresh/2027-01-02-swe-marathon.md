# 2027-01-02 收錄 SWE-Marathon v1.2

**19 個模型的成績已匯入，release 為 `complete`，抽查全部相符。預設排行榜明顯重排，使用者於 2027-01-02 審核後同意採用並上線。**

- **Grok 5 Beta 進入預設組合**：SWE-Marathon 是第二個測過它 Max 檔位的獨立組織，達到[前沿政策](../FRONTIER_POLICY.md#模型資格)的門檻。
- **預設組合由 8 個模型、16 項共同測試變成 10 個模型、9 項共同測試**。Grok 5 Beta 剛發布，成績少，共同測試因此減少，剩下的 9 項全由 AA 執行。
- **SWE-Marathon 本身不在預設比較中**：榜單還沒有 Claude Opus 5.6、Claude Sonnet 5.6 與 Gemini Helium。

## 採用內容

使用者於 2027-01-02 要求收錄 [SWE-Marathon](https://www.swe-marathon.org/#leaderboard)。以下由代理提出，使用者審核後同意上線：

| 項目      | 內容                                                                            |
| --------- | ------------------------------------------------------------------------------- |
| Benchmark | `swe-marathon-1-2`，來源 `swe-marathon`，角色 ORGANIZER                         |
| 維度      | 主維度 Coding，次要關聯 Agentic、Reasoning                                      |
| 成績      | pass@1：20 題各跑六次，取各題通過率的平均。通過整套驗證才算通過                 |
| 不採用    | 已封存的 v1.0、v1.1，未校準的 partial score，廠商發布頁自報的 SWE-Marathon 分數 |

「Baidu Ernie 5.5 Flash Preview」以精確 alias 對應既有模型。「DeepSeek V4.1 Flash」沒有標示日期版本，依既有做法不對應身分，只保留為證據。

## 使用者的決定

**採用 Grok 5 Beta 的 85.0%（使用者 2027-01-02 決定）。** 榜單註明「All evals were conducted by Abundant」，列出 120 次試跑，xAI [公告](https://x.ai/news/grok-5)的 v1.2 分數也是 85.0%。但網站沒有公布這一列的逐題結果，xAI 也沒有說明由誰執行，所以無法獨立重算。

另一個選項是等主辦方公布逐題結果再計分，預設組合暫時維持原樣，使用者沒有選用。

## 預設組合

前版為 `aa-top-8`，新版為 `aa-top-10`。第 8、9、10 名的共同測試數同為 9 項，依政策延伸到 10 個模型。

| 名次 | 模型              | 新版 Overall | 前版名次 | 前版 Overall |
| ---: | ----------------- | -----------: | -------: | -----------: |
|    1 | Claude Opus 5.6   |        60.32 |        1 |        69.75 |
|    2 | Claude Fable 5.2  |        58.21 |        2 |        65.98 |
|    3 | GPT-6.3 Astra     |        56.42 |        3 |        65.21 |
|    4 | Claude Sonnet 5.6 |        54.44 |        5 |        59.94 |
|    5 | Grok 5 Beta       |        50.69 |   新進入 |            — |
|    6 | Gemini 4 Neon     |        50.49 |        4 |        61.63 |
|    7 | Claude Opus 5.5   |        49.48 |        6 |        56.55 |
|    8 | GPT-6.2 Sol       |        49.31 |   新進入 |            — |
|    9 | Gemini Helium     |        46.59 |        8 |        55.05 |
|   10 | Gemini 4 Carbon   |        46.42 |        7 |        56.36 |

分數下降是因為少了 7 項測試：`automationbench-1-5`、`chess-puzzles`、`critpt-v2`、`ebr-bench-before-practice`、`furniture-assembly`、`mka`、`simpleqa-verified`。既有模型的單項成績都沒有改變。

## 其他組合

- `aa-top-2`、`aa-top-3` 與全部 `decision-N` 不變。
- `aa-top-4`～`aa-top-10` 都加入 Grok 5 Beta，共同測試都變成 9 項。
- `coverage-2`～`coverage-7` 成員不變，各多 SWE-Marathon 一項。`coverage-8` 由 Muse Wonder 取代 Qwen4 Max，也含 SWE-Marathon。`coverage-9`、`coverage-10` 不變。
- `coverage-11`～`coverage-20` 的成員或檔位改變：Grok 5 Beta 進入前二十名窗口，Muse Ember 1.1 退出。共同測試數 `coverage-13`、`16` 不變，其餘減少 1～5 項。

## 版本與驗證

起始 commit `c0617afc`，分支 `data/swe-marathon`。只擷取新來源，其他來源沿用 [2027-01-01](2027-01-01.md) 的快照。

- 前版 `sha256:93c2138a6c6ad029007f000e2229d49d5ad48586638fe6b8ca2a7209f7dff7a0`
- 新版 `sha256:ee17fe0f7c0ef4bc71cfa51767c4b0b5af5fcf45d67081f1f351841d1adaf5c5`
- [Receipt](2027-01-02-swe-marathon-receipt.json)：release `2027-01-02T10-40-34-034Z`。第一次（`10-32-29-012Z`）在 `sources` 失敗，因為這台機器缺少其他來源的原始檔；從 Google Drive 種子包匯入後重跑通過。新的種子包已匯出。

| 項目       |  前版 |  新版 |
| ---------- | ----: | ----: |
| 可選檔位   |   474 |   474 |
| 排行榜組合 |    37 |    37 |
| 證據列     | 14214 | 14233 |
| 成本列     |  1426 |  1426 |

程式審查由另一個代理執行，指出網站改版時可能漏讀或讀錯資料，已改為停止匯入。修正後重新解析同一份擷取，19 列結果不變。

## 檔位推測揭露表（強制）

本次新增的 19 列都由來源明示檔位，**推測 0 筆**。既有 14,214 筆證據（含檔位）與前版完全相同，推測清單沿用 [2027-01-01](2027-01-01-effort-inferences.json)。預設組合採用推測檔位 **0 筆**。

## 獨立抽查

由沒有參與匯入的 Opus 代理，於 2027-01-02 10:33 UTC 以瀏覽器開啟[榜單](https://www.swe-marathon.org/#leaderboard)（v1.2 Leaderboard，欄位 Resolution rate (pass@1)），逐列比對名稱、檔位、harness 與分數。

| 網站顯示名稱                  | 檔位  | 期望值 | 觀察值 | 結果 |
| ----------------------------- | ----- | -----: | -----: | ---- |
| Grok 5 Beta                   | max   |  85.0% |  85.0% | 相符 |
| GPT-6.3 Astra                 | max   |  81.7% |  81.7% | 相符 |
| GPT-6.2 Astra                 | max   |  80.8% |  80.8% | 相符 |
| Claude Fable 5.2              | max   |  73.3% |  73.3% | 相符 |
| Claude Opus 5.5               | max   |  72.5% |  72.5% | 相符 |
| GPT-6.2 Sol                   | max   |  69.2% |  69.2% | 相符 |
| Claude Sonnet 5.5             | max   |  62.5% |  62.5% | 相符 |
| Gemini 4 Neon                 | xhigh |  58.3% |  58.3% | 相符 |
| GPT-6 Astra                   | max   |  57.5% |  57.5% | 相符 |
| GPT-6.1 Sol                   | max   |  56.7% |  56.7% | 相符 |
| Gemini 4 Carbon               | high  |  55.8% |  55.8% | 相符 |
| Gemini 4 Argon                | high  |  48.3% |  48.3% | 相符 |
| Gemini 4 Hydrogen             | xhigh |  46.7% |  46.7% | 相符 |
| MiniMax M4                    | max   |  44.0% |  44.0% | 相符 |
| Claude Haiku 5.5              | max   |  43.3% |  43.3% | 相符 |
| Kimi K3.1 Pro                 | max   |  39.2% |  39.2% | 相符 |
| Muse Wonder                   | max   |  30.0% |  30.0% | 相符 |
| DeepSeek V4.1 Flash           | max   |  29.2% |  29.2% | 相符 |
| Baidu Ernie 5.5 Flash Preview | high  |  25.0% |  25.0% | 相符 |

## 已知未解

- **三列沒有逐題紀錄**：Grok 5 Beta、MiniMax M4、Baidu Ernie 5.5 Flash Preview 照公布值保存。MiniMax M4 的 44% 不是 120 次試跑能得出的精確值，可能經過四捨五入，網站也沒有列出試跑次數。其餘 16 列都等於逐題結果重算的值。
- **Gemini 4 Hydrogen** 有一次試跑 6 秒就失敗，主辦方算未通過，照公布值採用。
- 其他來源今天沒有重新擷取。

## 重大變更判斷

**有重大變更**：新 benchmark 的計分政策需使用者決定，而且預設組合的重排取決於一列無法獨立重算的成績。已停下審核，使用者同意後才提交。
