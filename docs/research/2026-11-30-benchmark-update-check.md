# 2026-11-30 benchmark 聯網查核

距上次查核（11-26）四天。主要變化是 AA 新增了幾個模型，三個已依官方證據登記：

- **新登記三個模型**：ERNIE 5.5 Flash Preview（百度）、Quasar 1.2 358B（Multiverse Computing）、Gemma 4 26B A4B（Google）。三者都出現在 AA 指數上，依審核帳規則必須登記或記錄決定；三者也都有官方證據，所以登記。
- **AA 下架 A.X-K2 的成績**：AA 的比較資料仍列出 SK Telecom 的 A.X-K2，但已不再提供帶分數的 profile，18 列隨之移除。
- **Epoch 首次收錄 Inkling 2 Mini (xhigh)**，本站追蹤的 4 個 benchmark 都有它的成績。
- **沒有新 benchmark 或版本變更**：AA、Vals、Surge 的目錄沒有新項目，AA 指數仍是 v5.0.2。

結果已匯入並依 `pnpm data:release` 重建產品，資料更新見 [刷新報告](../refresh/2026-11-30.md)。

## 範圍與基準

- **起始狀態**：起始 commit `b350a82001615808965a39df8f4df89c7e455f90`（main，已含 AA Terminal-Bench 4.1 與 FrontierPhysics 的收錄），工作區乾淨。
- **比較基準**：比較對象是 11-26 的擷取與 `data/product/current.json`（`sha256:c206a7c81be5a63ba70b67140c148eab56ba8bc31f388a2adafc2018d94bfd04`）。
- **擷取方式**：沿用 11-26 的 URL 清單：廠商頁 62 個，benchmark 主辦方與線索頁 57 個。擷取時間為 2026-11-29 23:58 UTC，每頁存 SHA-256。內容雜湊改變的有廠商頁 55 個、主辦方頁 24 個。
  - 原始檔與清單：`artifacts/research/2026-11-30-benchmark-check/web/{V,L}/`。
  - 逐頁差異：由 agy（Gemini 4 Hydrogen High）比對 11-26 與今天的可見文字與內嵌資料，結果在 `web/discovery-notes.md`，79 個有變動的檔案都有結論。下文引用的新模型與新列，都已用原始檔或來源快照重新核對。
  - 新模型的官方頁：先由 agy 搜尋並存檔（`web/evidence/NOTES.md`），我再對照原始檔核對引文、重新計算 SHA-256（記在 [JSON](2026-11-30-benchmark-update-check.json) 的 `officialEvidence`）。Gemma 4 的證據由我直接擷取。
- **無法取得的頁面**：`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，LiveBench 舊 bundle 與 DeepSeek 的 `news1106` 回 404，四頁 11-26 也取不到。LiveBench 首頁現在引用的是 `main.099aad9b.js`；LiveBench 的資料由現役 materializer 直接取得，不受影響。
- **只換建置雜湊的頁面**：其餘頁面只有建置雜湊、nonce、存取日期、按讚數或下載數改變。

## 各廠商新模型

- **ERNIE 5.5 Flash Preview（百度，11-11）：已登記**。
  - 官方發布頁 [ERNIE 5.5 Flash Preview](https://ernie.baidu.com/release/ernie-5-5-flash-preview/)：「Product updates / November 11, 2026」「Today we are releasing ERNIE 5.5 Flash Preview, the first post-trained model built on the ERNIE 5.5 Flash Base」「The API is now available on the Qianfan platform」。280B 總參數、14B 活躍。
  - Hugging Face 官方 repo `baidu/ERNIE-5.5-Flash-Preview`（Apache 2.0，11-23 建立）；千帆的模型代碼為 `ernie-5.5-flash-preview`。
  - 百度目前只有這個 Preview 與 Base，沒有正式版 ERNIE 5.5 Flash，所以不適用「已被正式版取代的 preview」。AA 指數 31.29，登記為 `baidu-ernie-5-5-flash-preview`。
- **Quasar 1.2 358B（Multiverse Computing，10-07）：已登記**。
  - CompactifAI API 的 [變更紀錄](https://docs.compactif.ai/changelog/) 2026-10-07：「quasar-1-2-358b – Quasar 1.2 358B chat model」。[模型頁](https://docs.compactif.ai/models/quasar_1_2_358b/) 寫明推理檔位「high, max (default)」。
  - Multiverse 10-29 的文章稱它為「an optimized version of GLM 5.3 shaped with CompactifAI」：以張量網路壓縮 GLM-5.3 再重新訓練。同一目錄另外提供原版 GLM 5.3（`glm-5-3`），價格不同，所以它是有自己 API ID 的獨立模型，不是 GLM-5.3 的設定。
  - AA 標籤「Quasar 1.2 358B (Max, Based on GLM-5.3)」的 `Max` 是來源明示的檔位，也是這個模型的預設檔位。AA 指數 23.08，登記為 `multiverse-quasar-1-2-358b`。
- **Gemma 4 26B A4B（Google，04-02）：已登記**。
  - Google 部落格 [Gemma 4](https://blog.google/innovation-and-ai/technology/developers-tools/gemma-4/)（Apr 02, 2026）發布 E2B、E4B、26B MoE、31B 四種大小；官方 repo 為 `google/gemma-4-26B-A4B-it`。
  - 同家族的 31B 與 E4B 在 11-24 已登記；26B A4B 今天首次出現在 AA（「Gemma 4 26B A4B (Reasoning)」，指數 3.97），Epoch 也早有它的列。登記為 `google-gemma-4-26b-a4b`。
- **Mi:dm K 3.0 Pro（KT，10-30）：今天不登記**。
  - KT Token Factory 的 [模型頁](https://tokenfactory.kt.com/models/kt/midm-k-3.0-pro) 寫「Mi:dm K 3.0 Pro(Preview)」、출시일（上市日）2026-10-30，API ID `kt/midm-k-3.0-pro`。
  - AA 11-29 的變更紀錄新增它（指數 10.58），但今天的 AA 快照裡沒有它的成績列：AA 快照只收評測頁或模型詳細頁上帶分數的 profile，它還不在其中。它因此不在 AA 指數母體內，不觸發審核帳，等出現成績列再處理。
- **GLM-5.4（Z.ai）**：今天的擷取仍沒有 API、HF 權重或任何來源的列，維持不登記。
- **其他**：
  - **Liquid AI d1.3-ultra**：只出現在 BenchLM（綜合排名網站）的發布清單，現役來源沒有它的列。
  - **Fireworks SII（非現役）**：Inkling 2 Small 在 APEX Agents: Corporate Law 排第 1，Gemini 4 Neon 在 TaxCalcBench 排第 1，Hy4 Flash 新增到多個榜。
  - **廠商頁的非模型變化**：Gemini 4 Hydrogen 的模型卡移除安全報告的「(coming soon)」；xAI 文件更新圖片輸入限制；Mistral 的淘汰表只改日期顯示。

## 現役來源

詳細列數與差異見 [刷新報告](../refresh/2026-11-30.md#來源變化)。

- **有數值變化**：
  - **AA**：新增上述三個模型 41 列、移除 A.X-K2 18 列。GDPval-AA 21 筆因 Elo 重算微調（最大 0.14 分）。16 筆指數任務成本更新。目錄總數 766 → 769。
  - **Epoch**：`benchmarks.csv` 由 1,964 列增為 1,970 列。新增 Inkling 2 Mini (xhigh) 的 GPQA Diamond、OTIS Mock AIME、Chess Puzzles、SimpleQA Verified，以及 GPT-6.1 Terra (max) 的 Chess Puzzles。Muse Ember 的 MirrorCode 不在追蹤範圍。另有 239 筆 Epoch Capabilities Index 重新計算，這些列原本就不計分。
  - **Vals**：GPT-6.2 Astra 的 Finance、Legal、Tax Agent Bench 與 Vals Index 四個指數更新，四項都是 `EXCLUDED`；另有四個 benchmark 的發布日期更新。
- **只有中繼資料變化**：Terminal-Bench（Muse Spark 1.3 xhigh 的提交時間）。
- **沒有變化**：LiveBench、DeepSWE、MaxxBench、Scale SWE Atlas、BioBasicsBench、FrontierCode、FrontierSWE、Surge 九榜、ARC Prize、Zapier、ALE、CWE-bench、GBENCH 與四個廠商發布來源。
  - GBENCH 的 112 個模型，Agentic Coding 名次與分數都沒有變，只有即時的 decision-making 分數變動。
  - BioBasicsBench 頁面日期仍是 11-24，圖表 37 組設定與 7 列數值與已審核擷取相同，沿用原擷取。

## 新 benchmark／版本與待查線索

| 線索                         | 今天的狀態                                                                                                                                                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Epoch AA-Omniscience 與 GDPX | Epoch 的 benchmark 數由 100 增為 102，新增 `aa-omniscience`（審查結論 verified）與 `gdpx`。AA-Omniscience 本站已從 AA 直接取得，只列為線索。                                                                                                           |
| AA「LLM Grading」用語        | AA 方法論頁新增 LLM Grading 一節（answer matcher、rubric judge、pairwise judge），並把「Equality Checker」改名為「Answer Matcher」。只是用語，權重與 benchmark 都沒變。                                                                                |
| Fireworks SII（非現役）      | 見上文；它彙整的是其他主辦方的 benchmark，仍不採用。                                                                                                                                                                                                   |
| BenchLM                      | 11-27 快照新增 d1.3-ultra；它是綜合排名網站，不採用。                                                                                                                                                                                                  |
| 先前的線索                   | AA-Robotics-Sim、Vals Swarm Speed、Enterprise Drift Bench、SpireClimb、EBR-bench、MedChemBench、RollerCoasterTycoonBench、SEC-bench Pro、CursorBench 4.1：沒有變化，見 [11-26 查核](2026-11-26-benchmark-update-check.md#新-benchmark版本與待查線索)。 |

## 證據與覆蓋限制

- 原始擷取、清單與差異筆記：`artifacts/research/2026-11-30-benchmark-check/web/`；新模型的官方頁：`web/evidence/`。
- 廠商頁清單沿用固定 URL；不在清單上的廠商公告，只能從現役來源出現的新名稱回頭查找。今天現役來源出現的新名稱都已處理或記錄在上文。
