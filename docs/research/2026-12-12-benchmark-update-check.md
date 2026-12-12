# 2026-12-12 benchmark 聯網查核

距上次查核（12-10）兩天。重新抓取全部來源並匯入，主要變化：

- **OpenAI 發布 GPT-6.3 Astra（2026-12-11），已登記為 `openai-gpt-6-3-astra`**。AA 指數 64.03，排在前沿第 2 名，僅次於 Claude Fable 5.2（64.77）。AA、FrontierCode 2.0、LiveBench、Vals 與 Zapier 1.5 已經有它的成績。
- **AA 另列一個 `GPT-6.3 Astra (Persistent)`**。依 OpenAI 文件，persistent mode 取代 reasoning effort，每題最多跑 24 小時，不是檔位。使用者今天決定：這些列保留為證據，但不計分。
- **Vals 兩個已採用 benchmark 改版**：Legal Research Bench v1 → v2 依「benchmark 改版時跟隨新版」處理。Terminal-Bench 4.0 → 4.1 等於替 TB 4.1 多一個來源，由使用者今天決定採用。
- **新 benchmark 線索**：AA-CalendarBench v0.1。使用者同日決定採用，整合見 [刷新報告](../refresh/2026-12-12-aa-calendarbench.md)。

結果已匯入，並以 `pnpm data:release` 重建產品，詳見 [刷新報告](../refresh/2026-12-12.md)。

## 範圍與基準

- **起始狀態**：main `fe5d03e`（含 PR #114，SalesBench 的 `max` 歸入各模型最高檔）。產品 `sha256:a529449a36bf5996d676923ba40d7ef4dc077ba0a7d84c5c24a34f2a3433baab`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-12-daily` 上作業，沒有另開 worktree；使用主目錄的證據庫（schema v3）。
- **擷取方式**：沿用固定 URL 清單，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，擷取時間 2026-12-12 02:55 UTC，每頁存 SHA-256。
  - 和 12-10 比，內容雜湊改變的有廠商頁 58 個、主辦方頁 37 個。
  - 原始檔與清單在 `artifacts/research/2026-12-12-benchmark-check/web/{V,L}/`。
  - 逐頁差異在 `web/discovery-notes.md`，95 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理離線完成；下文引用的新模型與新列，都已用來源快照或官方頁重新核對。
- **無法取得的頁面**：與上次相同的四頁。`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，LiveBench 舊 bundle 與 DeepSeek 的 `news1106` 回 404。LiveBench 首頁現在引用 `main.cc7b26fc.js`。
- **工作分配**：Opus 子代理負責頁面差異比對與全部來源的刷新；Persistent 排除、Vals 改版的程式與文件由我處理；另一個 Opus 子代理做獨立抽查。Gemini（`agy`）的額度 12-10 用完，約 12-14 才重置，所以今天的抽查也由 Opus 子代理做。

## 各廠商新模型

- **GPT-6.3 Astra（OpenAI，2026-12-11）：已登記為 `openai-gpt-6-3-astra`。**
  - 官方公告 `openai.com/index/introducing-gpt-6-3-astra/`：「We’re introducing GPT‑6.3 Astra, our new flagship model for your hardest work.」新聞列表標示「Introducing GPT‑6.3 Astra Product Dec 11, 2026」。
  - API 模型頁 `developers.openai.com/api/docs/models/gpt-6.3-astra`：「Model IDs gpt-6.3-astra」「For a fixed reasoning effort , choose low , medium , high , xhigh , or max . Omit reasoning effort when you use persistent reasoning.」
  - 與 GPT-6.2 Astra 分開登記：不同 model ID、不同發布日。
  - alias：`GPT 6.3 Astra`、`gpt-6.3-astra`、`gpt-6-3-astra`、`openai/gpt-6.3-astra`（Vals 的模型鍵），格式與 GPT-6.2 Astra 相同。
  - 對應到 AA 55 列（含 Persistent 9 列）、FrontierCode 2.0 5 列、LiveBench 7 列、Vals 29 列、Zapier 1.5 5 列。
- **Persistent mode**：
  - OpenAI 文件 `developers.openai.com/api/docs/guides/persistent-reasoning`：「You can use a fixed reasoning effort or persistent reasoning, but not both in the same request.」「Include the hosted clock tool and leave reasoning effort unset.」「Astra can work for up to 24 hours」。
  - AA 列出 `GPT-6.3 Astra (Persistent)`，指數 62.96（Max 64.03、Xhigh 62）。
  - 處理：使用者決定保留但不計分（見刷新報告）。
- **AA changelog 上的其他名稱**：`Nex N3-Flash-Preview (max)`（指數 29）、`Beam 2.0 (Pre-RL Checkpoint)`（31）、`MAI Code 2.1 (Max)`。今天擷取的 AA 資料都沒有這三個名稱，0 列，不登記；上架後再依官方證據處理。
- **未登記，維持 null**：Vals `harness-benchmark` 的 9 個帶 harness 名稱的鍵（如 `openai/gpt-6.2-sol-medium-codex`），該頁不採用。
- **其他廠商**：沒有新的前沿級文字模型。MiniMax 價格頁多了一列「MiniMax-Internal-Model」（價格與 MiniMax-M4 相同），是否公開不明，未登記。Hugging Face 新 repo 是基礎 checkpoint（`Inkling-2-Mini-Base`）或影片模型（`facebook/surround`）；Gemini Transcribe 1／Live 1 是語音模型；Claude Duet 是產品。

## 現役來源

- **AA**：
  - 目錄「30 of 800」（12-10 為 787）。候選 +82，成本 +18。
  - 新增 GPT-6.3 Astra 六個 profile（Low 43、Medium 57、High 61、Xhigh 62、Max 64、Persistent 63）與 Qwen4 35B A3B 三個檔位（已登記的模型）。
  - 40 列 GDPval-AA 數值重新正規化，最大變化是 Kimi K3 (Max) 52.29 → 51.06，其餘都小於 0.2。
  - CritPt v2：今天公布 31 列、保留 50 列，共 81 列（12-10 為 31＋49）。
  - 符合資格的 profile 326（基準 317）：GPT-6.3 Astra 6 個、Qwen4 35B A3B 3 個，沒有覆蓋流失。
  - AA 新增獨立評測 AA-CalendarBench v0.1（13 個私有情境的 pass^5，不在 Index v5.0.2 內），未整合。
- **Vals**：
  - **Terminal-Bench 4.1**：Vals 把 4.0 頁封存、改測 4.1（42 個模型，GPT-6.3 Astra 71.72% 第 1）。
  - **Legal Research Bench v2**：`legal_research` 頁改成 v2（42 個模型，「Updated: 12/10/2026」），v1 移到 `legal_research_v1`（106 列）。匯入程式把 `legal-research` 的版本由 1 改成 2；v1 頁成為未核准的 `legal-research-v1`，不計分。INCLUDED 列由 105 減為 42。
  - **Vals Index 2.2 → 2.3**（綜合指數，不計分）。
  - **新頁**：`harness-benchmark`（9 個 harness 比較，非模型比較，不採用）。
  - **GPT-6.3 Astra**：29 列，Vals 一律標 `max`。
- **FrontierCode 2.0**：新增 GPT-6.3 Astra 五個檔位：low 18.29、medium 35.3、high 39.34、xhigh 43.9、max 44.12。畫面列數 Best 37、All 149。1.1 export 仍回 404，已存的列照常保留。
- **Zapier**：1.5 版「All 123」（12-10 為 118），1.0 封存 151 列。
  - 新增 GPT-6.3 Astra：Low 12、Medium 31、High 40、XHigh 45、Max 45（pass^5，%），沒有 Persistent。
  - 版本仍標 1.5.3，但 26 列 pass^5 又改變，例如 Gemini 4 Neon (XHigh) 67 → 71、(High) 52 → 55，Claude Fable 5.2 (Max) 43 → 45，其餘 ±1。12-10 的變化有一部分被反轉。依規則跟隨來源最新值。
- **LiveBench**：2.0 畫面 47 個模型（12-10 為 46），新增 `gpt-6.3-astra`（`max`）7 個 category。
- **Epoch**：按模型、benchmark 與檔位比對，新增 35 列、移除 2 列，沒有數值變化。新增的都屬已登記模型：Muse Ember 1.1、Tencent Hy4 (FP8)、Qwen4-35B-A3B、Gemma 4 31B（self-hosted），以及 5 列不計分的 Epoch Capabilities Index。`Claude Opus 4.5 (64k thinking)` 改名為 `(60k thinking)`，值相同；移除未對應的 `claude-haiku-4-5-20251001` SimpleQA。
- **Scale AI4Sci-Bench**（12-10 新採用）：10 列，只有 locator 改變；還沒有 GPT-6.3 Astra。補進每日刷新腳本 `run_all.sh`。
- **其他來源**：DeepSWE、MaxxBench、SWE Atlas、BioBasicsBench、FrontierSWE、ALE、ARC、CWE-bench、Terminal-Bench、GBENCH、RSI Bench、全部 Surge 榜與廠商發布頁，成績都沒有變。

## 新 benchmark／版本與待查線索

| 線索                                       | 內容                                                                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| AA-CalendarBench v0.1（新）                | AA 的獨立評測，13 個私有行事曆情境、pass^5，不計入 Intelligence Index。使用者同日決定採用（`aa-calendarbench`）。                    |
| Vals Terminal-Bench 4.1、Legal Research v2 | Legal Research v2 依規則跟隨新版；TB 4.1 由使用者決定採用 Vals 為另一個來源。處理方式見刷新報告。                                    |
| Vals Harness Benchmark（新）               | 固定模型、比較 9 個 harness，不是模型能力比較，不列為採用候選。                                                                      |
| Terminal-Bench-Science                     | AA 頁面題數 97 → 100，版本號仍是 0.1。                                                                                               |
| Surge Newtonometry（未採用）               | 新增 GLM 5.4 (Max) 2.4。Surge 顯示名稱 `Qwen 4 Max` 改成 `Qwen 4 Max (xHigh)`，匯入程式讀的次要標籤沒變，今天匯入結果與 12-10 相同。 |
| MiniMax-Internal-Model                     | MiniMax 價格頁新增一列，連到 `minimax.cn/news/mim`，是否為公開模型不明。                                                             |
| LiveBench                                  | 首頁改引用 `main.cc7b26fc.js`；擷取清單裡的 `main.8a7822ea.js` 是舊網址。                                                            |

## 證據與覆蓋限制

- GPT-6.3 Astra 的官方頁原始檔與 SHA-256 記在 `artifacts/research/2026-12-12-benchmark-check/web/evidence/` 與 [查核 JSON](2026-12-12-benchmark-update-check.json) 的 `officialEvidence`。
- 「沒有變化」的判斷，以抓取頁面的內容差異與來源快照為準；`scope` 之外的上游頁面沒有掃描。
- GPT-6.3 Astra 在 AA 各 benchmark 的分數，來自匯入程式讀到的 AA 評測頁資料；changelog 只有指數。
- 獨立抽查結果見刷新報告。
