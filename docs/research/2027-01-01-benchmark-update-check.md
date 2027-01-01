# 2027-01-01 模型與 benchmark 查核

與[12 月 31 日查核](2026-12-31-benchmark-update-check.md)比較，**Grok 5 Beta 推出，已有 AA、GDPx、FrontierSWE 三家收錄成績；Agents' Last Exam 1.5 移除一題並重算全榜；Vals 補上 Kimi K3.2 Flash。** 詳見[刷新報告與抽查](../refresh/2027-01-01.md)及[逐欄差異與網頁索引](2027-01-01-benchmark-update-check.json)。

## Grok 5 Beta

[官方公告](https://x.ai/news/grok-5)於 12 月 31 日發布，仍為申請制 Beta，[API](https://docs.x.ai/developers/models/grok-5-beta) 只開放部分企業團隊。檔位為 low、medium、high、max，預設 medium。每百萬 token 牌價為輸入 2 美元、輸出 6 美元，Beta 期間半價；提示達 256k 起加倍。Model card 尚未發布。

[AA](https://artificialanalysis.ai/models/grok-5) 四個檔位的獨立成績：

| 項目                   |   Max |  High | Medium |   Low |
| ---------------------- | ----: | ----: | -----: | ----: |
| Intelligence Index     | 59.64 | 59.78 |  56.77 | 47.72 |
| Terminal-Bench 4.1     | 67.7% | 68.2% |  63.6% | 48.0% |
| FrontierCode 2.0       | 44.7% | 47.8% |  45.2% | 40.9% |
| HLE-Diamond            | 60.2% | 59.4% |  55.2% | 35.1% |
| Terminal-Bench-Science | 78.6% | 75.7% |  72.9% | 58.6% |
| GDP.pdf                | 46.0% | 47.8% |  47.8% | 43.8% |
| Index 每題成本（美元） |  6.97 |  2.98 |   1.76 |  0.47 |

- Max 並未勝過 High，成本卻是 2.3 倍。依最高檔位計，AA 指數排第四，次於 Claude Opus 5.6（65.23）、Claude Fable 5.2（61.89）、GPT-6.3 Astra（61.46）。
- [GDPx](https://gdpx.semianalysis.com/)：29.9%，每題 51.28 美元，Max，使用 Grok Build，[12 月 31 日加入](https://gdpx.semianalysis.com/changelog)。
- [FrontierSWE V2](https://www.frontierswe.com/)：71.9%，目前第一。該列未標檔位，主辦方方法說明為一律採最高檔。
- [FrontierRSI v1.2](https://frontier-rsi.org/) 也已收錄，Max 83.44，高於 GPT-6.3 Astra Max 80.41。此榜不是現役來源。
- [CodeBench 4.1](https://cursor.com/evals)：Max 67.5%（8.25 美元）、High 66.1%（4.27 美元），次於 GPT-6.3 Astra Max 67.7%。主辦方 Cursor 已[併入 SpaceX](https://cursor.com/blog/joining-spacex)，對 Grok 不算獨立評測。官方公告的成本比較採用 High 的 4.27 美元，分數表則列 Max 的 67.5%，兩者不是同一檔位。
- Terminal-Bench 官網、LiveBench、ARC Prize、Epoch、FrontierCode、Zapier、Scale、Surge、Vals、Agents' Last Exam 尚未收錄。DeepSWE 和 MaxxBench 近期沒有更新。
- 公告中的 DayJob Finance 51.7%、TeslaBench、SWE-Marathon 等為廠商自報，未匯入。

## 其他現役來源

- [Agents' Last Exam 1.5](https://github.com/rdi-berkeley/agents-last-exam) 於 1 月 1 日[移除一題](https://github.com/rdi-berkeley/agents-last-exam/pull/163)，由 113 題減為 112 題，版本號不變，17 列全部重算。多數上升不到 0.6 分，MiniMax M4 由 25.1% 升至 29.8%，超過題數變動能解釋的幅度，主辦方未說明原因。新增 Claude Sonnet 5.6 Max 54.7%、High 49.4%，以及 Hy4.1 flash High 18.9%。
- [Vals](https://www.vals.ai/benchmarks) 新增 Kimi K3.2 Flash 17 列，包括 Terminal-Bench 4.1 54.0%、Finance Agent 2.1 68.5%、Legal Research 63.5%。
- AA 新增 [Solar Mini 4](https://artificialanalysis.ai/models/solar-mini4) 的成績，沒有 Intelligence Index。官方已於 12 月把此名稱改指 Solar Mini 4.5。
- [Scale Agentic Co](https://labs.scale.com/leaderboard/agentic-co) 新增 Mistral 5 Flash 2.42、Mistral 5 Nano 0.61。
- 其餘來源成績未變。GBench 2.0 仍全為 High。Mercor 三頁仍回傳 HTTP 403，繼續暫緩。

## 其他模型與評測

- [River-1-Base](https://huggingface.co/riverai-org/River-1-Base)：12 月 31 日公開權重的基礎模型，總參數 2.66T、啟用 52.8B，尚無獨立成績。
- [Fireworks](https://fireworks.ai/specialized-intelligence-index/api/index.json) 新增 Claude Sonnet 5.6 的 CyberGym 77.0%，以及 Kimi K3.1 Pro 的 DeepSWE v1.1 78.9%。
- 其他主要廠商未找到新的通用或程式模型。
- arXiv 因元旦休刊，最新清單仍是已查過的 12 月 31 日。

## 查核範圍

重查固定清單 979 頁，首輪 25 頁連線失敗，重抓後全部取得回應。另由一位代理檢索廠商、Grok 5 收錄情況與新評測。原始擷取及雜湊保存在 `artifacts/research/2027-01-01-benchmark-check/web/`。
