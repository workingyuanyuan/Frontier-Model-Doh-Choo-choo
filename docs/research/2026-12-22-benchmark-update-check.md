# 2026-12-22 benchmark 聯網查核

距 12-21 查核（12:34 UTC）約 13.5 小時，於 02:02～02:13 UTC 重新抓取固定頁面，並刷新全部 33 個來源。前一次結果見 [2026-12-21 查核](2026-12-21-benchmark-update-check.md)。

- **Claude Opus 5.6 與 Sonnet 5.6 已有七個來源收錄**：AA、Epoch、Vals、ARC Prize、Zapier、FrontierCode、GDPx。
- **SubQ Savant 1.5 進入 AA Intelligence Index**（37.42），已登記。
- **GPT-Ada 新增 Epoch 成績**，官方仍沒有公布 API ID 與價格。
- **另有兩個新模型，目前沒有現役來源收錄**：Kimi K3.2 Flash、GPT-6.2 Cyber。

## 範圍與基準

- **起始狀態**：main `31f2392`（PR #135），產品 `sha256:e42ff48930685464db7b24cbb4f2a093a014375c2e52ca3e70bdcb8b8a3bd33f`。
- **擷取**：廠商頁 67 個、benchmark 主辦方與線索頁 57 個，與 12-21 的原始檔比對。86 個有變動的檔案都有結論，沒有缺漏。
- **網址修正**：18 個已搬家的網址改指向新位置。`ai.meta.com/blog`（400）與 DeepSeek `news1106`（404）已失效，換成新網址，因此今天沒有可比對的舊檔。
- **無法取得**：Perplexity WANDR 仍回 403。
- **沒有查的內容**：Anthropic system card 中以圖片呈現的圖。Qwen 與 Tencent 的新聞頁沒有日期，只檢查了它們的 Hugging Face 列表。
- **工作分配**：Opus 子代理分別負責頁面比對與來源刷新，另一個 Opus 子代理做獨立抽查。SubQ 與 Mistral 的身分證據由我核對。

## Claude Opus 5.6 與 Sonnet 5.6

官方證據為 [Anthropic 公告](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)（2026-12-21）與[模型總覽](https://platform.claude.com/docs/en/about-claude/models/overview.md)。

|                                  | Opus 5.6                   | Sonnet 5.6                 |
| -------------------------------- | -------------------------- | -------------------------- |
| API ID                           | `claude-opus-5-6`          | `claude-sonnet-5-6`        |
| 價格（每百萬 token，輸入／輸出） | $4／$20                    | $2／$10                    |
| 檔位                             | low～max 五檔，預設 medium | low～max 五檔，預設 medium |

### AA Intelligence Index v5.1

| 檔位   | Opus 5.6 | 每題成本 | Sonnet 5.6 | 每題成本 |
| ------ | -------: | -------: | ---------: | -------: |
| max    |    64.82 |   $11.56 |      59.14 |    $7.89 |
| xhigh  |    61.99 |    $3.48 |      57.40 |    $2.83 |
| high   |    61.20 |    $2.20 |      54.25 |    $1.42 |
| medium |    58.91 |    $1.62 |      49.07 |    $0.74 |
| low    |    58.71 |    $1.44 |      45.92 |    $0.56 |

### 廠商公布的成績

公告與 system card 中與追蹤項目重疊的測試有 FrontierCode 2.0、Terminal-Bench 4.1、Terminal-Bench-Science、AutomationBench 1.5、HLE-Diamond、GDPval-AA、AA-Briefcase、Chartography。

- **前七項已有主辦方或 AA 的成績**，不需要改用廠商數字。
- **Chartography 只有 Anthropic 自測**（Opus 5.6 不用工具 77.8%），不採用，等 Surge 收錄。
- **AA 圖表的成本是 Anthropic 的估計**，與 AA 公布的不同，產品採 AA 的數字。
- **CursorBench**：system card 列的是 4.1 版，與追蹤的 4.0 版本不同，沒有採用。`anthropic-releases` 維持原本審核過的舊發布頁範圍。

### Vals RSI Index

Opus 5.6 以 43.42 排第 1，但其中兩個項目因安全機制拒答，Vals 改用 Opus 5.5 的分數；若以零分計算則為 18.5%。這個綜合指數本來就不擷取。

## 其他新模型

| 模型             | 官方頁面                                                                                 | 狀態                                                               | 處理               |
| ---------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------ |
| SubQ Savant 1.5  | [公告](https://subq.ai/subq-savant-1-5)，2026-12-21，`subq-savant-1.5`                   | AA Index 37.42                                                     | 已登記             |
| Kimi K3.2 Flash  | [公告](https://www.kimi.com/en/blog/kimi-k3-2-flash)，2026-12-21                         | API 與權重「in the coming weeks」，API ID 未公布，沒有現役來源收錄 | 有來源收錄時再登記 |
| GPT-6.2 Cyber    | [公告](https://openai.com/index/introducing-gpt-6-2-cyber/)，2026-12-21，`gpt-6.2-cyber` | 限制存取的資安模型，沒有現役來源收錄                               | 有來源收錄時再登記 |
| Voxtral 3.1 系列 | Mistral 文件的模型頁，2026-12-21                                                         | 語音模型                                                           | 不在追蹤範圍       |

「Mistral 5 Nano Preview」是既有模型的官方名稱，已加為別名。

## 其他觀察

- **GPT-Ada**：Epoch 新增 13 項測試，其中 9 列屬於計分項目。GDPx 與 Vals RSI Index 都由第 1 名變為第 2 名，前面是 Opus 5.6。
- **Gemini Helium**：Epoch 仍未收錄。
- **AA**：排行榜頁拿掉 Opus 5.5 與 Sonnet 5.5，模型頁仍有資料。Decision Index 沒有變化。
- **Scale AI4Sci-Bench**：頁面 10 列、主辦方圖 12 列，雙方都沒有更新，匯入仍失敗。
- **Terminal-Bench-Science**：README 題數 132 → 133，版本不變。
- **LiveBench**：最新版仍是 12-16。

## 結論

現役來源有變，已匯入並完成 `pnpm data:release`，結果見[刷新報告](../refresh/2026-12-22.md)。原始擷取、SHA-256 與逐頁結論見同名 [JSON](2026-12-22-benchmark-update-check.json) 與 `artifacts/research/2026-12-22-benchmark-check/`。
