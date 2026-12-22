# 2026-12-22 SemiAnalysis GDPx 採用與 Persistent 檔位報告

依使用者決定，本次做兩件事：新增來源 `semianalysis-gdpx`，把 GDPx 總分作為 `gdpx` 計分；並把 `Persistent` 改為正式的思考強度檔位，排在 `max` 之上。結果如下：

- **GDPx 匯入 33 列成績、31 列成本**，其中 32 列成績進入比較（GLM 5.3 沒有登記身分）。
- **GPT-6.3 Astra 多了 `persistent` 檔位**：AA 的 7 項與 GDPx 共 8 項成績。排行榜可切換到這一檔，代表檔位仍是 `max`。
- **預設集合 `aa-top-10` 完全不變**。37 個集合中有 3 個改變，都來自 GDPx：`coverage-2`、`coverage-3` 各多一項共同測試，`coverage-6` 換了 3 個成員。
- **GPT-Ada 的 GDPx 33.6% 已計分**，檔位是 `persistent`。它還沒有 AA Intelligence Index，不在前沿 20 名內，所以看板上還看不到。
- **另外登記 Claude Opus 5.6 與 Claude Sonnet 5.6**，兩者已在 GDPx 上榜。

最後一次 release `2026-12-22T01-37-01-300Z` 為 `complete`。

## 版本與來源基準

起始 commit 為 main `e7fd6b3`（PR #134），在分支 `feat/gdpx` 上作業。本次只匯入 GDPx；其他來源沿用 12-21 的快照，AA 以同一批原始檔離線重算，只有 Persistent 列改變。匯入前的資料存在 `artifacts/research/2026-12-22-gdpx/import-baseline/`。

- **舊版本**：`sha256:03011a4dfb6c22695ebd8e5853679c29160ae8d3dcf3f53851d84c95b8aaa651`
- **新版本**：`sha256:e42ff48930685464db7b24cbb4f2a093a014375c2e52ca3e70bdcb8b8a3bd33f`
- **Release**：退出碼 0，`receipt.status` 為 `complete`，八個步驟都是 0，e2e 292 項通過、略過 2 項。[Receipt](2026-12-22-gdpx-adoption-receipt.json)。先前兩次（`2026-12-22T00-48-51-326Z`、`2026-12-22T00-56-48-310Z`）也是 `complete`，當時 Persistent 仍標為 `EXCLUDED`。

| 項目               |    舊 |    新 | 增減 |
| ------------------ | ----: | ----: | ---: |
| frontier           |    20 |    20 |    0 |
| profiles           |   441 |   445 |   +4 |
| evidence           | 13272 | 13305 |  +33 |
| 比較用 evidence    |  6209 |  6248 |  +39 |
| costs              |  1302 |  1332 |  +30 |
| presets            |    37 |    37 |    0 |
| 預設集合排行榜列數 |    10 |    10 |    0 |

新增 profile：`anthropic-claude-opus-5-6-max`、`anthropic-claude-sonnet-5-6-max`、`openai-gpt-6-3-astra-persistent`、`openai-gpt-ada-persistent`。沒有移除。

## Persistent 改為檔位

使用者於 2026-12-22 裁決 Persistent 算 effort，取代 2026-12-12「不是檔位、標為 `EXCLUDED`」的裁決。

- **位置**：排在 `max` 之上。AA 自己的 `effort` 欄位也這樣排：`max` 的 level 是 60，`persistent` 是 70。
- **納入的列**：AA 的 7 項 GPT-6.3 Astra 成績與 token 價格、GDPx 的 GPT-6.3 Astra 與 GPT-Ada 成績，以及 GPT-6.3 Astra 的 GDPx 成本。AA-Omniscience 的指數列和其他模型一樣，只供顯示、不計分。
- **推測**：`persistent` 和其他具名檔位一樣可以投票。目前沒有任何一列被推測為 `persistent`。
- **代表檔位不變**：前沿排名用 AA Intelligence Index，AA 沒有替 Persistent 公布這項指數，所以 GPT-6.3 Astra 仍以 `max` 參與所有集合。

Persistent 花費較高，但在 AA 上不一定比 `max` 高分：

| 測試（AA）             | `max` | `persistent` |
| ---------------------- | ----: | -----------: |
| AA-Briefcase           |  65.1 |         62.6 |
| AA-Omniscience         |  65.4 |         66.2 |
| Frontier Code 2.0      |  48.4 |         48.1 |
| GDP.pdf                |  47.6 |         47.8 |
| HLE Diamond            |  73.9 |         74.6 |
| Terminal-Bench 4.1     |  66.2 |         63.6 |
| Terminal-Bench Science |  82.9 |         79.0 |

## GDPx 是什麼、採用什麼

- **內容**：[GDPx](https://gdpx.semianalysis.com/) v1.0 有 206 題，來自 14 個題組夥伴，涵蓋 11 個專業領域，每題三次嘗試。SemiAnalysis 自行執行所有模型，優先使用各廠商自己的 harness，所以角色記為 ORGANIZER。
- **只採總分**：各領域等權，領域內各夥伴等權。來源只公布夥伴題組的分數，總分由擷取器依頁面說明的權重重算。頁面渲染的 15 列都與重算值相符。
- **不採的部分**：領域分數、Partial 分數，以及 5 個只測資安的 specialist 模型。原始檔仍有保存。
- **維度（代理提案，使用者已同意）**：Agentic 為主，Reasoning、Knowledge、Coding 為次，與 GDPval 相同。
- **檔位**：來源逐列標示 reasoning。
  - `Max`、`High`、`xHigh`、`Persistent`（GPT-Ada、GPT-6.3 Astra）直接採用。
  - `Highest`（8 個模型）沒有指明檔位，effort 保持 null，依既有的跨來源投票推測。
- **成本**：採頁面的「Avg cost per task」。GPT-Ada 與 Muse Wonder Full 沒有公開價格，保持缺值。
- **未計分的 GLM 5.3**：這個模型在其他來源也一直沒有登記身分，本次沿用現狀，不對應。

## GPT-Ada 的 effort

- **GPT-Ada 現在有一個具名檔位的計分列**：GDPx 的 `persistent`。changelog 寫「Added GPT-Ada (Codex, Persistent): it reasons on each task until the task's deadline.」。
- **之後的影響**：若有採用中的來源收錄 GPT-Ada 卻沒標檔位，在其他來源標出別的檔位之前，會依投票推測為 `persistent`。這類列應在當次刷新時核對。
- **OpenAI 公布的 GPQA Diamond 96.97% 仍不採用**：system card 表 2 的說明是「best observed result across the production reasoning effort settings tested」，沒有說是哪一檔，也沒有說是否包含 Persistent。
- **Vals RSI Index 的「GPT-Ada (Max)」**沒有採用，不參與投票。

## 主畫面的進出

預設集合仍是 `aa-top-10`，共同測試仍是 9 項，成員、名次與 Overall 全部不變。

## 集合影響

| 集合         | 共同測試 | 變化                                                                                                                     |
| ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| `coverage-2` | 59 → 60  | 加入 GDPx。Claude Opus 5.5 67.73 → 67.39、Claude Sonnet 5.5 63.12 → 62.76，名次不變。                                    |
| `coverage-3` | 47 → 48  | 加入 GDPx。Claude Opus 5.5 67.52 → 67.12、Claude Sonnet 5.5 62.59 → 62.17、Muse Wonder 58.60 → 58.22，名次不變。         |
| `coverage-6` | 35 → 36  | 換成另一組六個模型：Claude Sonnet 5.5、Muse Wonder、Kimi K3.1 Pro 進入，GPT-6.3 Astra、Gemini 4 Hydrogen、GLM-5.4 退出。 |
| 其他 34 個   | 不變     | 成員、名次、共同測試都不變。                                                                                             |

`coverage-N` 選共同測試最多的 N 個模型。新的六個模型都有 GDPx 計分成績，共同測試因此多一項，超過原本那組的 35 項。退出的三個，代表檔位都沒有 GDPx 成績：GPT-6.3 Astra 在 GDPx 只測了 `persistent`，集合採用的是 `max`；另外兩個不在榜上。

前沿排名的 20 個模型與 AA 分數不變；有 GDPx 成績的模型，「獨立組織數」加 1。

## 身分登記

| 模型                          | 官方證據                                                                                                                                                                                                           | 發布日     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| `anthropic-claude-opus-5-6`   | [Anthropic 公告](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)「Published Dec 21, 2026」；[模型總覽](https://platform.claude.com/docs/en/about-claude/models/overview.md)列出 API ID `claude-opus-5-6` | 2026-12-21 |
| `anthropic-claude-sonnet-5-6` | 同上，API ID `claude-sonnet-5-6`                                                                                                                                                                                   | 2026-12-21 |

另為 DeepSeek-V4.1-Flash-1017 與 -1214 加上 GDPx 使用的寫法 `DeepSeek 4.1 Flash 1017`、`DeepSeek 4.1 Flash 1214`。

## 程式變更

- `persistent` 加入 `profile-policy.json` 的檔位階梯、來源標籤正規化、產品計分與成本圖的排序；移除 AA 的 `EXCLUDED_RUN_MODES` 排除規則，並讓 AA 的檔位連結擷取認得這一檔。
- 新增 `gdpx-materializer.ts`、`refresh-gdpx.ts` 與 6 項測試，並接上離線重建。
- 來源的版本、權重說明、夥伴清單或 reasoning 標籤改變時，擷取器會停止，不會默默改變計分。

## 檔位推測揭露表（強制）

本次共 **1825 筆**未在來源明示檔位的紀錄，總數與 12-21 相同：新增 8 筆、移除 8 筆。

- **跨來源推測**：**930 筆**。新增的 8 筆是 GDPx 的 `Highest` 列，推測為 `max`，但 Qwen3.8 Max 與 Muse Spark Open 為 `xhigh`。移除的 8 筆是 AA 的 GPT-6.3 Astra Persistent 列，現在是來源明示的檔位。
- **採用 `default`（無跨來源依據）**：**895 筆**，不變。
- **預設集合 `aa-top-10` 採用推測檔位**：**0 筆**。
- **本次改變的集合**：`coverage-3` 與 `coverage-6` 用到 Muse Wonder 的 GDPx 列，檔位由 `Highest` 推測為 `max`；兩者與 `coverage-2` 原本就使用的 GBENCH 列也是推測檔位。

逐列明細見 [檔位表](2026-12-22-gdpx-adoption-effort-inferences.md) 與 [JSON](2026-12-22-gdpx-adoption-effort-inferences.json)。

## 獨立抽查

兩次抽查都由沒有參與匯入的 Opus 子代理執行，全部相符。

**GDPx 匯入（2026-12-22T00:53:03Z）**

- 以瀏覽器選取全部 33 個模型並顯示 harness，直接讀[渲染後的榜單](https://gdpx.semianalysis.com/)。分數、每題成本、檔位標籤與 harness 共 132 個比對，沒有不符。
- 頁面說明與擷取器一致：v1.0、11 個領域、14 個夥伴、206 題、三次嘗試與權重。
- Claude Opus 5.6、Sonnet 5.6 的名稱、API ID 與發布日都由 Anthropic 官方頁面證實。兩個 DeepSeek 別名有依據：廠商相同，1017 與 1214 對應 DeepSeek 的 10-17 與 12-14 版本。
- 沒有查的項目：各領域分數與 output tokens（兩者都沒有採用）。
- 逐筆紀錄：`artifacts/research/2026-12-22-gdpx/spot-check/`。

**Persistent 改為檔位之後**

- 12 列帶有 Persistent 標籤，檔位都是 `persistent`；11 列為 `INCLUDED`，AA-Omniscience 指數列維持 `EXCLUDED`。14 個數值與快照、原始檔及網頁都相符。
- GPT-6.3 Astra `max` 的 73 列 evidence 與 8 列成本和匯入前完全相同。沒有任何未標檔位的列被推測為 `persistent`。
- 限制：AA 的 Omniscience、Frontier Code、GDP.pdf、Terminal-Bench 4.1 評測頁沒有列出 Persistent，這四項只在模型頁核對。AA-Briefcase、Omniscience 指數與 token 價格是對頁面資料，不是對畫面。
- 逐筆紀錄：`artifacts/research/2026-12-22-gdpx/spot-check-persistent/`。

## 已知未解

- **Claude Opus 5.6 與 Sonnet 5.6 目前只有 GDPx 一項成績**：其他來源這次沒有重新匯入，留待當日的例行刷新。
- **GDPx 部分題組沒有全數計分**（例如 GPT 6.1 Terra 的 Alignment 為 15/18 題），總分照來源公布值採用，明細在 validation report。
- **SemiAnalysis 方法文章部分需付費**：只讀到公開段落，權重、嘗試次數與 harness 都有公開文字支持。

## 重大變更判斷

本次有兩項需要使用者決定的政策：新 benchmark 的計分維度，以及 Persistent 的檔位定位。使用者於 2026-12-22 同意維度提案、裁決 Persistent 算 effort，並明確指示提交、開 PR 與合併。預設集合沒有改變。
