# 2026-12-10 benchmark 聯網查核

距上次查核（12-08）兩天。重新抓取全部來源並匯入，主要變化：

- **新登記三個模型**（官方文件可證）：Meta Muse Ember 1.1、Upstage Solar Mini 4.5、Nanbeige4.3-3B。
- **AA 評測頁改版，CritPt v2 少了 49 列**：AA 各評測頁現在只給該頁自己 benchmark 的通用 `score`，其他頁不再附帶 CritPt 的值。依「來源移除欄位時保留既有資料」的規則，比照 AA-Briefcase 保留這 49 列，分數與 Evidence 不變。
- **Zapier AutomationBench 1.5 在同一版本 1.5.3 內重算**：25 列 pass^5 改變（多數下修 1–4 分），另新增 Gemini 4 Hydrogen 三個檔位。依規則跟隨來源最新值。
- **ARC Prize**：新增 Gemini 4 Neon (XHigh)，ARC-AGI-2 93.75%；Gemini 4 Neon (High) 由 90.83% 修正為 93.33%。
- **沒有新的前沿級模型**，也沒有需要使用者決定的新 benchmark。

結果已匯入，並以 `pnpm data:release` 重建產品，詳見 [刷新報告](../refresh/2026-12-10.md)。

## 範圍與基準

- **起始狀態**：main `d5ecbed`（含 PR #111，成本圖的 Zapier 組改用 AutomationBench 1.5）。產品 `sha256:0363cdc293aa23c293cb4f4d5d3e3631df2983bbf330df0cb12caadab71a99f0`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-10-daily` 上作業，沒有另開 worktree；使用主目錄的證據庫（schema v3）。
- **擷取方式**：沿用固定 URL 清單，廠商頁 62 個、benchmark 主辦方與線索頁 57 個，擷取時間 2026-12-10 00:48 UTC，每頁存 SHA-256。
  - 和 12-08 比，內容雜湊改變的有廠商頁 57 個、主辦方頁 38 個。
  - 原始檔與清單在 `artifacts/research/2026-12-10-benchmark-check/web/{V,L}/`。
  - 逐頁差異在 `web/discovery-notes.md`，95 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。比對由 Opus 子代理離線完成；下文引用的新模型與新列，都已用來源快照或官方頁重新核對。
  - 12-08 有三個 DeepMind 頁存成 gzip 原始位元組，雜湊改變多半來自這點，比對時先解壓。
- **無法取得的頁面**：與上次相同的四頁。`ai.meta.com/blog/` 回 400，Perplexity WANDR 回 403，LiveBench 舊 bundle 與 DeepSeek 的 `news1106` 回 404。LiveBench 首頁現在引用新 bundle `main.38e8e20d.js`（原為 `main.c4466d1c.js`）。
- **工作分配**：Opus 子代理負責頁面差異比對、全部來源的刷新，以及 CritPt 保留的實作；Gemini 4 Neon（`agy`）獨立抽查。

## 各廠商新模型

- **Muse Ember 1.1（Meta，2026-12-08）：已登記為 `meta-muse-ember-1-1`。**
  - Meta 開發者文件（`dev.meta.ai/docs/muse-ember`）：「Standard mode model IDs muse-ember-1.1 , muse-ember-1.0」，以及「Muse Ember 1.1 ( muse-ember-1.1 ): the latest version, with improved agentic task completion…」。
  - 官方部落格 `research.meta.ai/blog/muse-ember-1-1`「Muse Ember 1.1: Pushing the Intelligence-Efficiency Frontier」，日期 December 8, 2026。
  - 與既有的 `meta-muse-ember`（1.0）分開登記：Meta 把兩者列為不同版本、不同 model ID 與價格。
  - alias：`Muse Ember 1.1`、`muse-ember-1.1`、`meta/muse-ember-1-1`（Vals 的模型鍵）。對應到 AA 10 列（指數 41）、LiveBench 7 列、Vals 10 列、Terminal-Bench 1 列。
- **Solar Mini 4.5（Upstage，2026-12-03）：已登記為 `upstage-solar-mini-4-5`。**
  - Upstage 模型文件歷史頁：「solar-mini-4-5-261203 Solar Mini 4.5 is the official release of Upstage's cost-efficient, compact language model…」「Release date 2026-12-03 Parameters 34B / 3B active」。
  - alias：`Solar Mini 4.5`、`solar-mini-4-5`、`solar-mini-4-5-261203`。文件寫明舊的 `solar-mini-4` alias 會轉到這個版本，但那是 API 路由，不加為 alias。
  - 對應到 AA 10 列（指數 24）。
- **Nanbeige4.3-3B（Nanbeige，2026-12-08）：已登記為 `nanbeige-nanbeige4-3-3b`。**
  - 官方 Hugging Face repo `Nanbeige/Nanbeige4.3-3B`（建立於 2026-12-08T01:40Z，Apache-2.0，text-generation）。
  - AA changelog 12-09 列出「Nanbeige4.3-3B — Intelligence Index: 15」，但今天擷取的 AA 資料還沒有這個模型，目前 0 列。先登記，避免 AA 上架後擋住 release。
- **既有模型的新檔位**：AA 新增 MiniMax-M4 的 Xhigh（42）、High（40）、Medium（41）、Low（40），屬於已登記的 `minimax-minimax-m4`。
- **未登記，維持 null**：
  - Epoch 的 `Flint` 與 `Flint (Q4_1 GGUF)`（Recursive，開放權重，GPQA 0.74）：不在 AA 指數母體內，也不是前沿級。
  - Vals 的 `alibaba/qwen3.8-max-0902`（原 `qwen3.8-max-internal`）與 `ant/ling-3.0-flash-fin`：只是改名，改名前也沒有對應；名稱帶 checkpoint，不做模糊比對。
  - ARC 的 `o1-preview` 與 24 個改了顯示名稱的舊列：改名前就沒有對應。
- **沒有新的前沿級模型**：OpenAI、Anthropic、Google、xAI、DeepSeek、Moonshot、Mistral、MiniMax、Zhipu、Thinking Machines、LG、Agnes 都沒有宣布新的文字模型。Hugging Face 新 repo 都不是文字 LLM（magenta-realtime-3 是音樂、universal-brain-* 是腦訊號解碼、grog3d 是 3D），Mistral 的 Crashtral 是碰撞物理模型。

## 現役來源

- **AA**：
  - 評測頁改版：每頁的 `initialModels` 只剩該頁 benchmark 的通用 `score`，以列表的 `slug` 區分（CritPt 頁的 `critpt-v2` 是 Full Set 預設分頁，`critpt-v2-hard` 是 Hard Subset）。原本的具名欄位 `critptAgentic` 消失。
  - 第一次刷新退出 0，但把 78 列 CritPt v2 全部漏掉。修正 parser 後讀取 `slug=critpt-v2` 列表，今天公布 31 列（29 列與 12-08 完全相同，另加 Muse Ember 1.1 68.0 與 Solar Mini 4.5 43.4）。
  - 其餘 49 列（含 GPT-6 Astra、Gemini 4 Neon、Claude Fable 5.1 等前沿 profile）只出現在其他評測頁的舊欄位，現在已不再公布。依規則比照 AA-Briefcase 保留，共 80 列。保留條件與 Briefcase 相同：profile 仍在 AA 名單上、今天沒有同模型同檔位的新值。
  - 新增 Muse Ember 1.1 (Max)、Solar Mini 4.5、MiniMax-M4 四個檔位，候選 +57，成本 +12；GLM-5.4 (Max) 新增 FrontierPhysics 2.21。
  - 3 列沒有身分的 MMLU-Pro（DeepSeek V3.2 Reasoning、Gemini 3 Flash Preview Reasoning、Nova 2.0 Pro Preview Low）上游消失，不影響產品。
  - 符合資格的 profile 317（基準 311），沒有覆蓋流失。532 列補上 `contextWindowTokens`。
- **Zapier**：1.5 版 118 列（畫面「All 118」），1.0 封存 151 列，都和解析列數相同。
  - 新增 Gemini 4 Hydrogen：High 44、Medium 36、Low 20（pass^5，%）。
  - 版本仍標 1.5.3，但 25 列 pass^5 改變，例如 Gemini 4 Neon (XHigh) 71 → 67、Claude Fable 5.2 (Max) 45 → 43、Gemini 4 Carbon (High) 45 → 43、GPT-6.1 Terra (Max) 24 → 25。頁面與 12-07 的研究文都沒有說明；研究文稱 1.5 是「continuous benchmark」。成本沒有變。
- **ARC Prize**：新增 Gemini 4 Neon (XHigh)（ARC-AGI-2 93.75%、ARC-AGI-1 98.5%）與 o1-preview；Gemini 4 Neon (High) 的 ARC-AGI-2 由 90.83% 修正為 93.33%。31 個顯示名稱改寫，其中 8 列（Claude Opus 4.7、4.5）因此精確對應到既有身分。
- **Surge DAYJOB**：GLM 5.4 (Max) 加入 Finance（8.8）、Healthcare（4.0）、Law（3.7）、Accounting（3.2），Amazon Ergo 1.0 (Max) 加入 Accounting（5.6）。Reflection Beam 1.0 與 Inkling 2 Small 有數值修正，例如 Healthcare 的 Inkling 2 Small 11.2 → 15.3、Tax 1.6 → 0.7。
- **Epoch**：新增 Flint 兩個版本 8 列（未對應）；Inkling 2 Mini 在 3 個 benchmark 重跑。
- **Vals**：72 列從內部代號換成公開名稱，數值不變，例如 `google/cobalt-c-high-1p00` → `google/gemini-4-neon`、`thinkingmachines/inkling-mini-1117` → `inkling-2-mini`，對應的身分也相同。新增 GLM-5.4 12 列、Muse Ember 1.1 10 列。
- **LiveBench**：新增 `muse-ember-1.1` 7 列（11-06 版）。**Terminal-Bench**：新增 Muse Ember 1.1 47.27。
- **其他來源**：DeepSWE、MaxxBench、SWE Atlas、BioBasicsBench、FrontierCode、FrontierSWE、ALE、CWE-bench、GBENCH、RSI Bench、其餘 Surge 榜與廠商發布頁，成績都沒有變。GBENCH 的 112 個模型、前 10 名與 GScore 都相同。FrontierCode 1.1 export 仍回 404，已存的列照常保留。

## 新 benchmark／版本與待查線索

| 線索                                    | 內容                                                                                                                                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Scale AI4Sci-Bench、Vals SalesBench     | 12-08 的線索。今天唯一的新消息：Fireworks 把 SalesBench 連到 `research.actively.ai/salesbench`。使用者同日決定採用，整合見 [refresh/2026-12-10-ai4sci-salesbench.md](../refresh/2026-12-10-ai4sci-salesbench.md)。 |
| Vals Audio Deepfake Detection（新）     | Voice 類、社群 benchmark，10 個模型，測的是音訊分類器，不是 LLM 能力，不列為採用候選。                                                                                                                             |
| Fireworks SII FrontierPhysics（非現役） | 新增「Feynman-0 Flash」（BenchFlow）7.1，模型不明。                                                                                                                                                                |
| Epoch                                   | GPT-6.2 Sol (max) 的 FrontierMath-Erdos 0.118、Fable 5.2 (max) 的 MirrorCode 0.989；兩個 task 都不在本站的 benchmark 清單，不影響資料。                                                                            |
| LiveBench                               | 首頁改引用 `main.38e8e20d.js`；擷取清單裡的 `main.8a7822ea.js` 是舊網址。                                                                                                                                          |

## 證據與覆蓋限制

- 新模型的官方頁原始檔與 SHA-256 記在 `artifacts/research/2026-12-10-benchmark-check/web/evidence/` 與 [查核 JSON](2026-12-10-benchmark-update-check.json) 的 `officialEvidence`。
- 「沒有變化」的判斷，以抓取頁面的內容差異與來源快照為準；`scope` 之外的上游頁面沒有掃描。
- Zapier 的靜態頁只含前 10 列，頁面差異比對只看得到這 10 列；完整的列由匯入程式從路由模組取得。
- 獨立抽查結果見刷新報告。
