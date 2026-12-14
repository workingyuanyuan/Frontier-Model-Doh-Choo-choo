# 2026-12-14 benchmark 聯網查核

距上次查核（12-13）一天。重新抓取全部頁面與 32 個來源，變化很小：

- **只有 AA 有新成績**：FrontierPhysics 新增 GPT-6.3 Astra 的 high 27.7%、medium 25.0%、low 9.3%，以及 GPT-6 Luna xhigh 3.0%；GDPval-AA 的 GPT-6 Luna xhigh 由 43.8935% 改為 43.8975%。其餘 31 個來源的成績列都沒有變。
- **GPT-6.3 Astra 沒有官方新消息**：OpenAI 七個官方頁的可見內容與 12-13 相同，API changelog 在 12-11 之後沒有新條目。AWS 的「GPT-6.3 Astra 在 Bedrock 正式提供」公告日期是 12-11，只講上架。
- **`Ergo 1.0 (12/11/26)`（Vals）仍沒有 Amazon 官方證據**，繼續不對應，成績保持 null。
- **沒有新模型、新 benchmark 或新版本**要使用者決定。

## 範圍與基準

- **起始狀態**：main `5275932755e60987cbeeeb7fddb26dfad42a019f`，產品 `sha256:a8d8aed7823ba1d635db18956ed15fad4e5937d91022d88939ec1778aeb46fe3`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-14-daily` 上作業，沒有另開 worktree。本次在 aruru-x3d 上執行。
- **擷取方式**：沿用固定 URL 清單，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，擷取時間 2026-12-14 00:26 UTC，每頁存 SHA-256。
  - 原始檔與清單在 `artifacts/research/2026-12-14-benchmark-check/web/{V,L}/`。
  - 逐頁差異在 `web/discovery-notes.md`：60 個有變動的檔案都有結論，交叉核對腳本沒有缺漏，我重跑一次也是 60/60。比對由 Opus 子代理完成。
- **擷取清單修正兩處**（12-13 記下的待辦）：
  - LiveBench 改抓首頁現行的 `main.cc7b26fc.js`（HTTP 200）。
  - MiniMax 價格頁改抓 `https://platform.minimax.cn/docs/pricing/overview`（`定价概览`）。
  - 兩者是新網址，今天作為新基準，不算變動。修正寫在今天這份 `fetch_all.py` 的 `URL_FIXES`。
- **無法取得的頁面**：與前兩天相同的三頁。`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，DeepSeek 的 `news1106` 回 404。
- **工作分配**：Opus 子代理分別負責頁面差異比對與全部來源的刷新；另一個 Opus 子代理做獨立抽查。

## GPT-6.3 Astra

### 今天新出現的成績

| 來源 | Benchmark       | 檔位   | 成績   | 狀態       |
| ---- | --------------- | ------ | ------ | ---------- |
| AA   | FrontierPhysics | high   | 27.68% | `INCLUDED` |
| AA   | FrontierPhysics | medium | 25.00% | `INCLUDED` |
| AA   | FrontierPhysics | low    | 9.35%  | `INCLUDED` |

- AA 還沒有它 xhigh 與 max 的 FrontierPhysics 成績。
- 這三列都不是任何集合採用的 profile（它的代表 profile 是 `max`），排行榜沒有變。

### 其他

- **既有成績都沒有變**：AA、FrontierCode 2.0、LiveBench、Vals、Zapier 1.5、Surge 9 個榜、CWE-bench、Terminal-Bench。
- **仍未收錄**：Surge CoreCraft、DeepSWE、MaxxBench、SWE Atlas、RSI Bench、AI4Sci-Bench、GBENCH、Epoch、ARC、ALE、BioBasicsBench、FrontierSWE。AA VIALS 也還沒有它。
- **官方頁**：公告頁、system card、API 模型頁、「Using GPT-6.3」、Persistent reasoning 指南、API changelog、ChatGPT 的 what's new，可見文字都與 12-13 相同，只有 build id 改變。
- **AWS 公告**：「OpenAI GPT-6.3 Astra is generally available on Amazon Bedrock」（Posted on Dec 11, 2026），沒有價格或分數，存進 evidence。
- **LiveBench**：今天第一次抓到可讀的 bundle，其中 `gpt-6.3-astra` 標為 `effort:"max"`，20261106 版的表也有它。這兩項在 12-13 的 LiveBench 快照已經有，產品不受影響。
- **Surge Tuesday@Work Index**（未採用）重新計算，Astra 73.6 → 73.1，仍第 1。

## 其他模型

- **`Ergo 1.0 (12/11/26)`（Vals）**：仍沒有 Amazon 官方頁提到 12-11 的版本。
  - Bedrock model card 只描述 `amazon.ergo-1.0`，寫「Model launch date: December 1, 2026」。
  - Bedrock 文件更新紀錄只有 12-01 的「New model: Amazon Ergo-1.0」。12-07～12-11 的條目都沒提到 Ergo。
  - AWS What's New 的 feed（最新到 12-14）中，Ergo 只有兩則 12-01 的消息。
  - HF `Amazon-FMR` 四個 repo 最後更新是 12-04。
  - Vals 頁面自 12-13 起沒有變。繼續不對應，不併入 `amazon-ergo-1-0`。Bedrock card、更新紀錄與 feed 都存進 evidence。
- **GPT-6 Luna**：AA FrontierPhysics 新增 xhigh 3.0%，GDPval-AA xhigh 小幅修訂（+0.004 個百分點）。這個模型已經登記。
- **AA 導覽**：多了 decision model `Drex Max v1.2`，不是語言模型評測，不處理。
- **MiniMax**：價格頁橫幅寫「全新旗舰模型 MiniMax M4 发布！」，`minimax-minimax-m4` 已經登記。
- 其他廠商沒有新的前沿級文字模型。

## 現役來源

| 來源           | 畫面列數（12-13） | 變化                                                                                                                                                                                                                                                                                                                                        |
| -------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AA             | 800（800）        | 新增 4 列 FrontierPhysics（見上）；GDPval-AA 的 GPT-6 Luna xhigh 43.8935 → 43.8975。其餘列沒有變。                                                                                                                                                                                                                                          |
| Epoch          | —                 | 只有列序改變，整個目錄還原到 HEAD。                                                                                                                                                                                                                                                                                                         |
| FrontierCode   | 37／149           | 只有 manifest 註記裡的時間戳改變。                                                                                                                                                                                                                                                                                                          |
| 其他 29 個來源 | 與 12-13 相同     | LiveBench（47／65）、DeepSWE（28）、MaxxBench（21）、SWE Atlas（34）、Surge 10 個榜（46／30／63／31／53／53／31／39／31／26）、Zapier（123／151）、ALE（20）、Vals（SalesBench 28）、CWE-bench（25）、Terminal-Bench（59）、GBENCH（100）、RSI（13）、AI4Sci（10）、BioBasicsBench（37／7）、FrontierSWE、ARC、廠商發布頁，成績列都沒有變。 |

- 32 個匯入步驟第一次就全部成功，畫面列數都以今天的瀏覽器渲染結果填入。
- 沒有新的未對應模型；AA 無法解析的名稱數維持 565，都已有紀錄。
- 來源監測只有時間戳改變，沒有新的待審項目。

## 新 benchmark／版本與待查線索

| 線索                               | 內容                                                             |
| ---------------------------------- | ---------------------------------------------------------------- |
| Terminal-Bench-Science             | GitHub README 的任務數 108 → 112（12-12 是 100），版本號沒變。   |
| GBENCH                             | 只有 decision_making 子區塊變動，Agentic Coding 總分與名次不變。 |
| Surge Tuesday@Work Index（未採用） | 重新計算，Astra 73.6 → 73.1。                                    |

沒有新的 benchmark 或版本要使用者決定。

## 證據與覆蓋限制

- 「沒有變化」的判斷，以抓取頁面的內容差異與來源快照為準；擷取清單之外的上游頁面只查了 OpenAI 的七個 Astra 頁、AWS 的四頁與兩次網頁搜尋。
- 兩個 Google 頁面（各一天）存成 gzip 編碼，解壓後與另一天的內容相同，比對前已處理。
- 新存的官方頁與 SHA-256 在 `artifacts/research/2026-12-14-benchmark-check/web/evidence/SHA256SUMS`，我重新計算過，四個都相符。
- 獨立抽查結果見刷新報告。
