# 2026-12-05 benchmark 聯網查核

距上次完成的查核（11-30）已過五天。12-02 曾開始一次查核，但沒有完成或提交；今天以 12-02 存下的擷取作比較基準，重新抓取並匯入全部來源。主要變化如下：

- **新登記五個模型**，都有官方證據，也都出現在 AA 指數上：
  - Amazon Ergo 1.0（Amazon，12-01，AA 指數 38.02）。
  - Step 5（StepFun，11-30，40.40）。
  - MiniMax M4（MiniMax，12-04，46.70）：進入前沿第 15 名。
  - GLM-5.4（Z.ai，11-23，41.68）：12-02 起開放公開 API。
  - Qwen4-35B-A3B（Alibaba Qwen，12 月，24.71）。
- **AA 的 `step-5` slug 改指正式版**：Step 5 Preview 的成績移到 `step-5-preview`，`step-5` 現在是正式版 Step 5，兩者分開對應。
- **Vals 兩處頁面改版，已修 parser**：robo_bench 改用 `chart_view_*` 資料檔；Vibe Code Bench v1.1 的封存頁換到新網址。
- **AA 覆蓋修正**：AA 的比較圖表會輪替，12-02 的第一次刷新因此少抓了 34 個 profile。已改為每次都重抓上一份快照有成績的 profile 詳細頁，今天 eligible profile 為 308（基準 297）。
- **新 benchmark 線索**（是否採用由使用者決定）：Scale RSI Bench、Surge DAYJOB: Accounting、Vals CUA-bench Work、Epoch EBR-bench (before practice)，以及 12-02 已見的 Surge Newtonometry、Scale Cooperation Bench。

結果已匯入，並以 `pnpm data:release` 重建產品，詳見 [刷新報告](../refresh/2026-12-05.md)。

## 範圍與基準

- **起始狀態**：commit `f7f4a186fd92ae478143b7b1624f80d7554092e3`（main，含 PR #102/#103 的 AA 檔位欄位修正）。產品 `sha256:aa9cd7c42bd620aad080a85ff843a6578a9c4f55e7e2137375c4a97b51f4595c`。
- **12-02 未完成的查核**：
  - 當時的未提交資料改動存成 `artifacts/research/2026-12-02-benchmark-check/uncommitted-data-12-02.patch`，之後把 `data/` 還原成 HEAD，再從頭刷新。
  - 保留的只有兩樣：AA 的程式修正，以及 12-02 抓到的 Amazon Ergo 與 Step 5 官方證據。今天重新計算了證據的 SHA-256，21 個檔案全部相符，關鍵引文也重新 grep 確認。
- **擷取方式**：沿用固定 URL 清單，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，擷取時間 2026-12-05 10:05 UTC，每頁存 SHA-256。和 12-02 比，內容雜湊改變的有廠商頁 58 個、主辦方頁 40 個。
  - 原始檔與清單在 `artifacts/research/2026-12-05-benchmark-check/web/{V,L}/`。
  - 逐頁差異在 `web/discovery-notes.md`，98 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理完成，原因是 Codex 的登入憑證過期。下文引用的新模型與新列，都已用來源快照重新核對。
- **新模型的官方頁**：
  - Opus 子代理搜尋並存檔，放在 `web/evidence/`，筆記是 `NOTES.md`。
  - 我重跑了 `sha256sum -c`（31 個檔案全部相符）和引文驗證腳本（42 段，0 段缺漏）。
  - Amazon Ergo 與 Step 5 的證據在 `artifacts/research/2026-12-02-benchmark-check/web/evidence/`。
  - 所有證據的 SHA-256 記在 [JSON](2026-12-05-benchmark-update-check.json) 的 `officialEvidence`。
- **無法取得的頁面**：與上次相同的四頁。`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，LiveBench 舊 bundle 與 DeepSeek 的 `news1106` 回 404。
  - LiveBench 首頁現在引用 `main.c4466d1c.js`；LiveBench 的資料由現役 materializer 直接取得，不受影響。
  - Google DeepMind 有兩頁存成 gzip 壓縮檔，比對時先解壓。抓取腳本沒有自動解壓，下次應改。

## 各廠商新模型

五個新模型都只用精確 alias 登記，沒有模糊比對。

- **Amazon Ergo 1.0（Amazon，12-01）：已登記為 `amazon-ergo-1-0`**。
  - AWS [模型卡](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html)：名稱「Amazon Ergo-1.0」，上市日期「December 1, 2026」。Bedrock ID `amazon.ergo-1.0`，推理檔位 `low | medium | high | xhigh | max ("none" returns 400)`。
  - AWS 部落格寫「now generally available」；HF `Amazon-FMR/Ergo` 提供權重。
  - Bedrock 模型索引把 Ergo 與 Nova 列在不同標題下，所以是獨立家族。
  - LiveBench 註冊表的 `ergo-1.0` 寫 `displayName:"Ergo 1.0",organization:"Amazon"`，並直接連到 AWS 模型卡與 `Amazon-FMR/Ergo`，所以 LiveBench、Vals（`amazon/ergo-1.0`）、Surge、CWE-bench、Terminal-Bench、SWE Atlas 與 Epoch 的 Ergo 列都是同一個模型。Amazon 目前只有這一個 Ergo 版本。
  - AA 標籤「Amazon Ergo」沒有檔位；它的 AA profile 依既有規則以跨來源推測取得 `max`，揭露在 [檔位表](../refresh/2026-12-05-effort-inferences.md)。
- **Step 5（StepFun，11-30）：已登記為 `stepfun-step-5`**。
  - StepFun 開發者文件：Model ID `step-5`。Step 5 Preview 另有自己的 ID `step-5-preview`，兩者都還在模型總覽上。
  - 官網公告寫「Today, we're releasing Step 5」「an upgraded version of our flagship model for agentic work」「Step 5 is available today through the StepFun API.」
  - StepFun 在 X 上 2026-11-30T17:02:37Z 宣布 Command Code 上線，2026-12-01T02:40:44Z 正式發布，並寫「outperforms Step 5 Preview」。權重標示「coming」。
  - AA 的 Preview 頁標示「This model is deprecated.」，並建議改用 Step 5。
  - 本站的 Step 5 Preview 是既有的 AA 身分（`stepfun-step-5-preview`，由 frontier-identities 對應），不受影響。
- **MiniMax M4（MiniMax，12-04）：已登記為 `minimax-minimax-m4`**。
  - MiniMax 部落格「Allow us to introduce MiniMax M4」，結構化資料 `datePublished` 為 2026-12-04T12:00Z；Vals 寫 12-03，本站採用廠商日期。
  - 國際站與中國站的 API 文件與價目表都列出 `MiniMax-M4`（國際站每百萬 token 輸入 $0.80、輸出 $3.10）。
  - HF 上還沒有權重，部落格說會在安全評估後開源。
  - AA 指數 46.70，進入前沿第 15 名。AA 標籤「MiniMax-M4」沒有檔位，AA 結構化欄位標示 `max`。
- **GLM-5.4（Z.ai，11-23）：已登記為 `zai-glm-5-4`**。
  - Z.ai 部落格（2026-11-23）發表時只開放 Coding Plan，當時 API 標示「Coming Soon」。
  - 智谱更新日誌記載「2026-12-02 GLM-5.4 模型 API 上线」。docs.z.ai 的模型頁寫 Model Code `glm-5.4`，價目表列出美元價格；Mistral Cloud 也在 12-02 上架。
  - 11-30 不登記的理由是沒有 API，現在已經不成立。發布日期採 Coding Plan 上線的 11-23。
  - AA「GLM-5.4 (Max)」、Epoch「GLM-5.4 (max)」、LiveBench「glm-5.4」與 Terminal-Bench「GLM 5.4」都是這個模型，括號裡是推理檔位。HF `zai-org` 仍沒有權重。
- **Qwen4-35B-A3B（Alibaba Qwen，12 月）：已登記為 `alibaba-qwen4-35b-a3b`**。
  - HF 官方 repo `Qwen/Qwen4-35B-A3B`（另有 `-FP8`），Apache-2.0、公開不需申請。模型卡寫「is served under the model name `qwen4-35b-a3b`」，Qwen Cloud 也有同名 API。
  - 官方只寫「released in December 2026」，沒有確切日期。本站採 HF repo 的建立日 12-03，這是 repo 時間戳，不是公告日期。
  - AA 指數 24.71，不在前沿窗口內。
- **今天不登記**：
  - Epoch 的 Doubao Seed 1.8 (high)：模型 ID `doubao-seed-1-8-251228`，2025-12-18 發布。它不在 AA 指數上，不觸發審核帳。
  - Surge 的「Hy Hy4 (High reasoning)」：頁面資料把擁有者標為 Tencent，但要對上本站的 `tencent-hy4` 只能靠名稱加擁有者欄位，所以先記為線索。同頁另有一列「Hy4 Preview」，必須分開。
  - ARC Prize 的 Kaggle 2026 冠軍（「Yi-Chia Chen @ Fields Model」「Tufa Labs」）：是競賽條目，ARC 標為不列入排名。
  - Vals 的 `decision/*` 兩列：已在 12-02 列為線索。
  - AA 其他 benchmark 上的 Gemma 4 12B、Nemotron 3 Nano 30B A3B、Nemotron Nano 9B V2、Qwen3.5 4B（Reasoning 版）：不在 AA 指數母體內。
- **其他廠商消息**：
  - **Google 宣布 Gemini 4 Argon 棄用**：2026-12-15 起，請求自動轉到 Gemini 4 Carbon。Argon 目前在前沿第 12 名，資料照常保留。之後若 AA 移除它的成績，依既有做法處理。
  - Google 發布即時音訊模型 Gemini 4 Live 與 Live Translate，不在本站範圍。
  - Anthropic 在 API 上淘汰 Claude Sonnet 4.5（12-02 已見）。
  - Mistral Crash Dynamics 是物理基礎模型，不是 LLM。
  - Google MedGemma 2 是醫療領域模型。
  - OpenAI 發表〈How we measure alignment〉，內容沒有擷取到。

## 現役來源

詳細列數與差異見 [刷新報告](../refresh/2026-12-05.md#來源變化)。

- **有數值變化**：
  - **AA**：目錄 769 → 777 個模型。新增上述五個模型與 Step 5 Preview 新 slug 的列；Gemma 4 26B A4B 與 E4B 的非推理版新增成績；GPT-6.2 Astra/Sol (Max) 新增 GDPval-AA；182 列 GDPval-AA 隨 Elo 重算微調。AA API 仍回 410，照常使用頁面資料。
  - **Epoch**：`benchmarks.csv` 新增 46 次評測。本站追蹤的新列有：
    - GPT-6.2 Sol (max) 8 個 benchmark。
    - Amazon Ergo、GLM-5.4 (max) 各 7 個。
    - Qwen3.8 27B (xhigh) 6 個。
    - Inkling 2 Mini 與 Muse Ember 的 FrontierMath v2。
    - Doubao Seed 1.8 (high)（沒有身分）。
  - **Vals**：新增 Ergo 與 MiniMax M4 的列；Science Index 與 Terminal-Bench Science 分數更新；robo_bench 改版後重新取得（未核准，不計分）。
  - **LiveBench**：新增 Ergo、GLM-5.4、MiniMax M4、Qwen4-35B-A3B 各 7 類。
  - **Surge**：Ergo 加入七個榜；DAYJOB: Law 另新增 Beam 1.0、Muse Ember 與 Hy4。
  - **Terminal-Bench**：新增 Ergo、GLM-5.4 與 Qwen4 Max。
  - **CWE-bench、Scale SWE Atlas**：各新增一列 Ergo。
  - **ARC Prize**：新增 Kaggle 冠軍列。GPT-6.2 Astra/Sol 的 ARC-AGI-3 成本全部上修；部分舊模型分數重算，例如 GPT-5.6 Luna max 的 ARC-AGI-2 0.5954 → 0.5806。
- **沒有變化**：DeepSWE、MaxxBench、BioBasicsBench、FrontierSWE、Surge CoreCraft、ALE、GBENCH（112 個模型與前 10 名都不變）與四個廠商發布來源。Zapier 只有發布日期改變。
- **FrontierCode**：1.1 的 export 仍回 HTTP 404，所以 materializer 停在原快照；2.0 照常核對通過。保留 1.1 資料的修正在 [workingyuanyuan/Frontier-Model-Doh-Choo-choo#104](https://github.com/workingyuanyuan/Frontier-Model-Doh-Choo-choo/pull/104)，目前因 CI 的 `pnpm audit` 失敗而卡住，另由 [workingyuanyuan/Frontier-Model-Doh-Choo-choo#105](https://github.com/workingyuanyuan/Frontier-Model-Doh-Choo-choo/pull/105) 處理。

## 新 benchmark／版本與待查線索

| 線索                                  | 今天的狀態                                                                                                                                                                                                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scale RSI Bench（新）                 | 「45 real LLM R&D tasks」，以縮小與理論最佳值差距的比例計分。前三名：GPT-6.2 Astra (codex) max 29.70、Claude Fable 5.2 (claude-code) max 27.40、Claude Opus 5.5 (claude-code) max 26.40。Scale 是現役來源（SWE Atlas），新榜是否採用由使用者決定。 |
| Surge DAYJOB: Accounting（新）        | 50 個會計任務、1,302 個檔案。Gemini 4 Neon (High) 33.6% 第一。Surge 的 Tuesday@Work Index 數值全部重算，看起來是把它納入了，但頁面沒有明講。Surge 是現役來源，是否採用由使用者決定。                                                               |
| Surge Newtonometry（12-02）           | 新榜，30 列，仍未採用。                                                                                                                                                                                                                            |
| Scale Cooperation Bench（12-02）      | 今天的卡片開始顯示檔位，例如 GPT-6.2 Astra (Codex) max 38.67。                                                                                                                                                                                     |
| Vals CUA-bench Work（新）             | 桌面應用的電腦操作任務，已測 7 個模型；原本的 CUA-bench 改名 CUA-bench Game。                                                                                                                                                                      |
| Epoch EBR-bench (before practice)     | 新任務，25 列，GPT-6.2 Astra (max) 0.876 最高；原有的 EBR-bench 不變。                                                                                                                                                                             |
| Fireworks SII（非現役）               | 大幅擴充：benchmark 70 → 134、領域 14 → 20。彙整的是其他主辦方的 benchmark，仍不採用。                                                                                                                                                             |
| BenchLM（綜合網站）                   | 收錄 MiniMax M4、Qwen4-35B-A3B；Step 5 以估計值 72.4 進入前 25。不採用。                                                                                                                                                                           |
| Vals Collaborative Intelligence       | 12-02 已見，沒有新變化。                                                                                                                                                                                                                           |
| AA Safety Index、Epoch benchmark 審查 | 12-02 已見的文章，沒有影響 AA 指數 v5.0.2 的權重。                                                                                                                                                                                                 |

## 證據與覆蓋限制

- 原始擷取、清單與差異筆記：`artifacts/research/2026-12-05-benchmark-check/web/`。新模型的官方頁：`web/evidence/`，以及 `artifacts/research/2026-12-02-benchmark-check/web/evidence/`。
- 廠商頁清單是固定 URL，不在清單上的廠商公告只能從現役來源出現的新名稱回頭查找。今天現役來源出現的新名稱，都已登記或在上文記錄理由。
- MiniMax、Z.ai 與 Amazon 的推理檔位如何對應實際計算量，官方沒有說明，記為未知。
