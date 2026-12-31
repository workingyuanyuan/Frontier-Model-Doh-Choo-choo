# 2026-12-31 模型與 benchmark 查核

與[12 月 29 日查核](2026-12-29-benchmark-update-check.md)比較，**Agents' Last Exam 改版為 v1.5，AA 新增 Xing4.1-flash，Kimi K3.2 Flash 在三個來源補上成績。** 12 月 30 日沒有另做查核，本次涵蓋兩天。詳見[刷新報告與抽查](../refresh/2026-12-31.md)及[逐欄差異與網頁索引](2026-12-31-benchmark-update-check.json)。

## 現役來源

### Agents' Last Exam v1.5

主辦方於 12 月 30 日[發布 v1.5](https://github.com/rdi-berkeley/agents-last-exam#whats-new-in-v15)，共 113 題，其中 94 題全新，19 題由 v1.1 重建環境與評分器。主辦方明示兩版分數不可比較。[主榜](https://agents-last-exam.org/leaderboard)有 17 組成績，下表列各模型的最高檔位。

| 模型                     | Harness     | 檔位 | 平均分數 | Pass（≥0.9） | 每題成本（美元） |
| ------------------------ | ----------- | ---- | -------: | -----------: | ---------------: |
| GPT-6.3 Astra            | Codex       | Max  |    63.8% |        30.1% |            16.29 |
| Claude Opus 5.6          | Claude Code | Max  |    61.8% |        31.9% |            28.66 |
| GPT-6.2 Sol              | Codex       | Max  |    49.4% |        13.3% |             5.29 |
| Muse Wonder Full         | Muse Code   | High |    28.8% |         3.5% |           未公布 |
| Kimi K3.1 Pro            | Kimi Code   | High |    28.4% |         4.4% |             9.23 |
| MiniMax M4               | Claude Code | Max  |    25.1% |         4.4% |             3.57 |
| GLM-5.3                  | Codex       | High |    20.0% |         1.8% |             5.46 |
| DeepSeek V4.1 Flash 1214 | Codex       | High |    19.8% |         3.5% |             0.86 |

- 領先者依指標而異。Opus 5.6 的通過題數只比 Astra 多兩題（36 比 34），Astra 的平均分數較高。每題執行次數和執行者未公布，各廠商使用的 harness 也不同。
- Gemini 4 Neon、Claude Sonnet 5.6、Qwen4-Max、Hy4.1 flash 標為 TBD，尚無分數。
- v1.1 移至[舊榜](https://agents-last-exam.org/leaderboard/v1.1)，46 列均未變動。

### 其他來源

- [AA](https://artificialanalysis.ai/changelog) 新增 [Xing4.1-flash](https://artificialanalysis.ai/models/xing4-1-flash)，Index 32.63，Terminal-Bench 4.1 為 50.0%，GDP.pdf 為 23.6%。[Ling 3.3 Flash](https://artificialanalysis.ai/models/ling-3-3-flash) 補上 MLCR-AA 26.7%。GDPval-AA 有八個模型小幅上修，最多 0.84 分。
- [LiveBench 2.0](https://livebench.ai/) 新增 Kimi K3.2 Flash Max 七項成績。[Epoch](https://epoch.ai/eci) 新增同模型的 GPQA Diamond 92.1%、Chess Puzzles 45.0%、SimpleQA Verified 34.8%，並重算 ECI。
- [Vals](https://www.vals.ai/benchmarks/rctbench) 把 RollerCoasterTycoonBench 改為 v1.1，規則和亂數種子都有調整。這項測試只測決策模型。另新增 Qwen4-Max 的 [Legal Research](https://www.vals.ai/benchmarks/legal_research) 59.6%。
- 重新擷取並逐列比對後，DeepSWE、FrontierCode、ARC Prize、Zapier、Terminal-Bench、Surge 十個榜、Scale 四個榜等其餘來源，成績均未變動。
- [GBench 2.0](https://gertlabs.com/rankings) 增至 36 列，仍全為 High，也沒有獨立方法文件，舊榜繼續凍結。Mercor 三頁仍回傳 HTTP 403，繼續暫緩。

## 模型與服務

- [Xing4.1-Flash](https://huggingface.co/XingChen-AGI/Xing4.1-Flash)：中國電信於 12 月 30 日公開權重，Apache 2.0，總參數 285B、每 token 啟用 17B。推理只有開關，沒有分檔。模型卡自報 DeepSWE v1.1 73.5 分，未納入。
- [Agnes 3.1 Pro](https://huggingface.co/Agnes-AI/Agnes-3.1-Pro) 與 [Flash](https://huggingface.co/Agnes-AI/Agnes-3.1-Flash)：12 月 31 日公開權重。自報 DeepSWE 1.1 分別為 79.6、73.45，尚無獨立成績。
- [LLaDA3.0-Air-Preview](https://huggingface.co/inclusionAI/LLaDA3.0-Air-Preview)：12 月 30 日公開權重，自報成績多用舊版測試。
- [Gemini 3.8 Flash](https://ai.google.dev/gemini-api/docs/pricing) 的優惠價於 12 月 31 日結束，1 月 1 日起每百萬 token 輸入由 0.75 調為 1.50 美元，輸出由 3.75 調為 7.50 美元。
- OpenAI、Anthropic、Google、xAI、Meta、DeepSeek、Moonshot、Z.ai、MiniMax 等主要廠商，這兩天未找到新的通用或程式模型。

## 其他評測

- [Fireworks](https://fireworks.ai/specialized-intelligence-index/api/index.json) 的 SapienBench 由 30 題增至 67 題，新舊分數不可混用。Claude Opus 5.6 與 Gemini 4 Neon 同為 68.7%。其他新增多為 Kimi K3.2 Flash 和 GLM 5.4 的成績。
- [Scale HiL-Bench](https://labs.scale.com/leaderboard) 新增 Claude Opus 5.6，79.00 ± 4.23，排第二。
- Epoch 的成績檔新增 Mystery Forecasting Game，共 16 筆，未含 GPT-6 系列或 Claude Opus 5.6，也未找到方法頁。
- [Terminal-Bench-Science](https://github.com/harbor-framework/terminal-bench-science) 主分支題數由 137 增至 144，AA 仍使用 0.1 版。

以下為 12 月 30 日與 31 日 arXiv 清單中值得追蹤的候選。日期為提交日，尚未納入計分。

| 評測                                                          | 結果與限制                                                                                                                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [OmniALE](https://arxiv.org/abs/2612.48994)，12/30            | 88 項影音專業任務，作者與 ALE 不同。Claude Opus 5.6 Max 62.34、GPT-6.3 Astra Max 59.30、GPT-6.2 Astra Max 55.30。接近滿分的題目已先剔除，感知類由 Gemini Helium 評審。 |
| [RealCodeBench](https://arxiv.org/abs/2612.46964)，12/29      | 100 個多輪程式情境，全在 Claude Code 執行。全部需求達成率為 GPT-6.2 Sol High 22%、Gemini 4 Neon High 17%、Kimi K3.2 Flash Max 12%。未測 Astra 與 Claude。              |
| [ChemScientistBench](https://arxiv.org/abs/2612.48285)，12/30 | 40 題計算化學。Medium 檔位為 Claude Opus 5.5 64.67、GPT-6 Astra 62.29。Astra 改用 High 後升至 80.63。三個模型評審也參賽。                                              |
| [DrugArc](https://arxiv.org/abs/2612.46573)，12/29            | 95 項藥物研發任務。GPT-6.3 Astra 81.4、GPT-6.2 Astra 76.6、Gemini 4 Neon 67.5。部分輸出由 Astra 系列評分，未測 Claude。                                                |
| [AI-Esport Bench](https://arxiv.org/abs/2612.49047)，12/30    | 代理撰寫遊戲機器人後對戰。GPT-6.3 Astra 在參加的七款遊戲均居首。每個參賽者只執行一次，檔位不一致。                                                                     |
| [SPOF-Bench](https://arxiv.org/abs/2612.46406)，12/29         | 64 個供應商風險模擬情境。Gemini 4 Neon Medium 的淨收益最高，為 52.5 萬美元。每個模型只執行一次，約 12.3 萬美元以內的差距不可靠。                                       |

## 查核範圍

重查固定清單 750 頁，首輪有 151 頁因本機網路短暫中斷而失敗，重抓後只剩一頁逾時。逐頁狀態列在 JSON。另由兩位代理分別檢索廠商與新評測，涵蓋 arXiv 的 AI、CL、CV、LG、SE 五類，兩個公布日去重後共 1,109 筆，先依標題篩選，再開啟 28 篇。原始擷取及雜湊保存在 `artifacts/research/2026-12-31-benchmark-check/web/`。Arena WebDev 等受限頁面未能讀取。
