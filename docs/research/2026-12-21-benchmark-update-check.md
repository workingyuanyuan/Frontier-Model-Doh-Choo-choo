# 2026-12-21 benchmark 聯網查核

距 12-20 查核（11:25 UTC）約 25 小時，於 12:34 UTC 重新抓取全部頁面與 32 個來源。前一次結果見 [2026-12-20 查核](2026-12-20-benchmark-update-check.md)。追蹤中的廠商沒有發布新的語言模型，變化都來自既有來源：

- **AA Decision Index 新增兩個決策模型**：Liquid AI 的 `d1.3` 與 TypeSafe 的 `Jev 1.16`，畫面由「22 of 35 models」變為「22 of 37 models」。兩者都有官方文件，已登記。分別排第 12、14 名，都不在 Decision 集合的前 10 名內。
- **Muse Glimmer 1.5 出現在 Epoch 與 Vals**：
  - Epoch 新增 17 列：9 列是 `Muse Glimmer 1.5`，8 列是官方量化版 `Muse Glimmer 1.5 INT4`。
  - Vals 新增 `meta/muse-glimmer-1.5-30b` 13 列，Vals Index 排第 22（56.78%）。
- **Gemini Helium 仍沒有 Epoch 的成績**，預設集合 `aa-top-10` 維持 AA 的 9 項共同測試；使用者 12-20 決定維持現行規則。
- **AA Intelligence Index v5.1 仍是 94 列**，沒有改值。

## 範圍與基準

- **起始狀態**：main `65df440`（PR #132，12-20 刷新已合併），產品 `sha256:ed6546db53f7a55912de11723f5135b7436cb957d9769b8416db4dc4e3e78b7c`。
- **工作位置**：主目錄乾淨，直接在分支 `data/2026-12-21` 上作業。工作目錄是 `artifacts/research/2026-12-21-benchmark-check/`，匯入基準同時保存了 `data/sources` 與 `data/source-monitoring`。
- **擷取方式**：沿用前一次的 `fetch_all.py`，廠商頁 67 個、benchmark 主辦方與線索頁 57 個，與 12-20 的原始檔比對。77 個有變動的檔案都有結論，交叉核對腳本沒有缺漏。只擷取一次，沒有逾時，網址都沒有輪換。
- **無法取得的頁面**：`ai.meta.com/blog/` 回 400，DeepSeek 的 `news1106` 回 404，Perplexity WANDR 回 403，與前一次相同；固定清單外的 Amazon 新聞頁回 404。
- **沒有查的頁面**：Arena 沒有抓。Qwen、DeepSeek、Tencent 的新聞頁沒有日期，只檢查了它們在 Hugging Face 的模型列表。
- **工作分配**：Opus 子代理分別負責頁面差異比對與全部來源的刷新，另一個 Opus 子代理做獨立抽查。官方身分證據由我直接抓取。

## 新登記的模型

| 模型 ID             | 來源名稱       | 官方證據                                                                                                                                                                                 | 發布日       |
| ------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `liquid-d1-3`       | AA「d1.3」     | [Liquid API models](https://docs.liquid.ai/api/models.md)：「`d1.3` \| Text, images, audio \| 65,536 \| Default for faster, lower cost decisions.」與 `d1.3-ultra` 分列                  | 不明（null） |
| `typesafe-jev-1-16` | AA「Jev 1.16」 | [TypeSafe models](https://docs.typesafe.ai/models.md)：「**Jev 1.16** (`jev-1.16.0`) is our first **LTSafe** model. We guarantee a 24-month lifespan from its December 16, 2026 launch」 | 2026-12-16   |

- `d1.3` 與 12-16 登記的 `d1.3-ultra` 是同系列的兩個 API 模型。12-16 保存的 Liquid 文件已寫「Use d1.3-ultra, d1.3, d1.2, and d1.2-ultra via the Liquid API」，但當時 AA 還沒有 `d1.3`。Liquid 沒有 `d1.3` 的發布文（`/blog/d1-3` 回 404），發布日保持 null。
- 官方頁的原始檔與 SHA-256 存在 `artifacts/research/2026-12-21-benchmark-check/web/evidence/`。

## 別名與不對應的名稱

- **Vals `meta/muse-glimmer-1.5-30b` → `meta-muse-glimmer-1-5`（新增別名）**：Meta 的 [Muse Glimmer 1.5 文章](https://research.meta.ai/blog/muse-glimmer-1-5)只有一個模型卡 `meta-models/Muse-Glimmer-1.5-30B`，30B 是唯一尺寸；Vals 頁面顯示「Muse Glimmer 1.5 30B」。
- **Epoch `Muse Glimmer 1.5 INT4` 不對應**：Meta 同一篇文章寫「We're releasing two quantized checkpoints (INT4 and NVFP4)」，INT4 是同一模型的官方量化版。產品不為量化建立 profile（[DATA_METHODOLOGY](../DATA_METHODOLOGY.md)），對應到 `meta-muse-glimmer-1-5` 會讓量化版成績與全精度成績落在同一個 `xhigh`／`high` profile。Epoch 也把兩者分列。依 `Llama 4 Maverick (FP8)` 的前例維持不對應。
- **AA 上仍未解析的名稱**：Intelligence Index 的 `MiMo-V2.6-Pro`（由 `frontier-identities.json` 涵蓋）、Decision Index 的 `GPT-6 Luna (Decisions)`，與前一次相同。

## Gemini Helium 的第三方成績

| 來源                                                                                  | 12-21 狀態                                           |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| AA、LiveBench、Vals、Surge、FrontierCode、FrontierSWE、Zapier、Terminal-Bench         | 已有，數值不變；Vals Index 名次寫法改為「#10 of 37」 |
| Epoch                                                                                 | 沒有（CSV 2,160 列中 0 次出現）                      |
| ARC Prize、SWE Atlas、AI4Sci、RSI-Bench、ALE、DeepSWE、GertLabs、MaxxBench、CWE-bench | 沒有                                                 |

Google 的 Helium 模型卡把「Terminal-Bench Science」改標為「Terminal-Bench Science 0.1」，數值沒變。

## 其他觀察

- **Google 顯示名稱改名**：第三方來源仍沒有不含「4」的「Gemini Hydrogen／Carbon／Neon」。
- **AA**：沒有名為 `Command A` 的模型；Mistral 5 Nano (Max) 每個 Intelligence Index 任務的成本 0.5623 → 0.5769。
- **Epoch**：另有一列 Gemini 4 Hydrogen (xhigh) 的 MirrorCode，不是計分的 benchmark。
- **Vals**：目錄頁仍沒有連到 SalesBench，28 列照常擷取。
- **Scale AI4Sci-Bench**：頁面 10 列、主辦方 GitHub 圖 12 列，圖與 12-20 逐位元組相同，第四天匯入失敗，沿用 12-16 快照。
- **Terminal-Bench-Science**：README 題數 129 → 132，沒有新成績。
- **NVIDIA Nemotron-Labs Cascade-3**：仍沒有第三方排行榜列出。

## 結論

現役來源有變，已登記兩個決策模型、加一個別名，並完成 `pnpm data:release`，結果見[刷新報告](../refresh/2026-12-21.md)。原始擷取、SHA-256 與逐頁結論見同名 [JSON](2026-12-21-benchmark-update-check.json) 與 `artifacts/research/2026-12-21-benchmark-check/`。
