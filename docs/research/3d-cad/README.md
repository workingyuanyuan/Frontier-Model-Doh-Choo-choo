# 3D 與 CAD 研究紀錄 · 2026-12-22

AA-3D v2、Arena WebDev 3D 和 BenchCAD 2.1 都收在[研究快照](snapshot.json)，依序看 `aa.rows`、`arena.rows` 和 `cad.byHarness`，另有 `vendor.percentRaw` 可核對 Anthropic 發布表。

2026-12-22 已確認[能力分類](../../BENCHMARK_DIMENSION_MAPPING.md#2026-12-22-3d-and-cad)。AA-3D v2 與 Arena WebDev 3D 歸程式，BenchCAD 2.1 Core 歸推理。AA-3D v2 後續已核准[預設與自選受限計分](../../SCORING_METHODOLOGY.md#aa-3d-v2)。Arena 與 BenchCAD 維持研究用途。

## 同一條件下能比較的模型

- [AA-3D v2](https://artificialanalysis.ai/evaluations/aa-3d/) 的 GPT-6.3 Astra (Max) 為 1360.2591 Elo，Gemini 4 Neon (Xhigh) 為 1219.0756 Elo。兩者均由 Artificial Analysis 以 Stirrup、GPU 沙箱執行 three.js 任務，再由盲評配對投票。20 筆按畫面名次排列，名次區間與 Elo 分開。GPT-6 Luna (Max) 固定為 1000 分，是量尺基準。各列保留模型 ID、原名、effort 和 95% 區間。名稱中的 Default Fallback 也保留，模型發布日不能當評測日。
- [Code Arena WebDev 的 3D 分類](https://arena.ai/leaderboard/code/3d) 中，GPT-6.3 Astra (Max) 的 Arena Score 為 2063，Claude Opus 5.5 (Max) 為 1890。2026-12-21 榜面列出 134,330 票、107 個模型，於 2026-12-22 04:43:25 UTC 擷取，票數和分數會浮動。未取得執行 harness 或固定版本。
- [BenchCAD 2.1 Core](https://benchcad.com/leaderboard#v21) 的 Claude Opus 5.6 與 Sonnet 5.6 都有 max 成績。標準 harness 各為 0.895、0.645，Claude Code 各為 0.914、0.820。限同一列內比較。

| BenchCAD 2.1 Core 執行條件                                 | Opus 5.6 max | Sonnet 5.6 max | Fable 5.2 max |
| ---------------------------------------------------------- | -----------: | -------------: | ------------: |
| 標準 2.1，100 案例、5 次，最多 60 輪、每例 50 萬輸出 token |        0.895 |          0.645 |         0.754 |
| Claude Code，100 案例，工具可用                            |        0.914 |          0.820 |         0.835 |
| Anthropic 發布表 with tools，對照上一列                    |        91.4% |          82.0% |         83.5% |

## 證據範圍與限制

- Arena 直接下載回傳 HTTP 403。透過網頁讀取取得[官方可見欄位摘錄](arena.txt)，只見 Model Ranking 前 15 名及 On the frontier 的 10 組分數與費用，名稱含檔位完全相同的 6 組合併，共 19 組。後者的清單序號不作排名。Fable 5.2 (xHigh) 排第二，摘錄沒有直接列分，保持 null。其餘 88 組沒收錄。不得拿榜首分差反推、拿 Overall 補分或把 Arena Score 換成 AA Elo。
- BenchCAD 主辦方刊載的標準榜 35 筆均註明來自 Anthropic。自訂榜 56 筆分為 Claude Code 35 筆、Codex 20 筆及 Codex 舊 2.0 評分器 1 筆。最後一筆為未公開內部模型，只留存查。`boardRank` 沿用原榜名次，不能解讀為分組後的排名。跨 harness 不比較、不求增益。
- Opus 5.6、Sonnet 5.6、Fable 5.2 的 max 分數取自系統卡文字，其餘檔位由主辦方讀圖，兩個榜各 12 筆帶 ≈，保留原字串。這三個模型的成本也是估值，未列數字的誤差棒留空。估值與暫定狀態分開，`provisional: null` 表示未確認，不能當作正式定稿。逐列執行日期未確認，擷取時間見各來源 `retrievedUTC`。
- [Anthropic 2026-12-21 發布頁](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) 三表合併去重後有 6 個百分比，與工具榜對應 max 列逐一核對，包含 Codex 的 GPT-6.2 Sol 73.1%。執行工具與檔位依 BenchCAD 註記。發布表的 GPT-6.3 Astra、Gemini 4 Neon、Gemini Helium 均為空白。百分比僅核對量尺，不追加成績。

## 初次研究快照相對 main f632279 的差異與待決策

新增研究紀錄、摘錄、擷取與測試腳本和快照，從[文件入口](../../README.md)可達。沿用現有產品，未改來源白名單、模型映射、計分、維度權重、來源優先、Frontier、Overall 或網站。AA 既有採用範圍未擴大。

可維持研究快照，或另核准三項進入非計分展示，依版本、日期、harness 和原生單位分表。若要計分，建議先單獨審議是否接受 BenchCAD 主辦榜的廠商自報、是否只用標準版精確值。Arena 的固定快照、覆蓋門檻及尺度處理尚未決定。上述方案均未啟用。

## AA-3D v2 計分決定與換算查核 · 2026-12-22

已核准採用本站自訂換算，將 AA-3D v2 納入預設可選的程式受限測試。依[計分方法](../../SCORING_METHODOLOGY.md)，必須全組模型與檔位都有相容成績，且同維度每一項受限測試須搭配至少兩項無限制測試。

[AA-3D v2 方法](https://artificialanalysis.ai/methodology/aa-3d#quality-elo)明列 Bradley–Terry 最大概似估計與 GPT-6 Luna (Max) 固定 1000 分。[榜單](https://artificialanalysis.ai/evaluations/aa-3d/)的 20 筆模型 ID 與 Elo 重抓一致。官方未列分差對應的勝算或可重算的配對票數。[AA-PersonalityBench](https://artificialanalysis.ai/methodology/aa-personalitybench)明列 400 分差對應 10 比 1 勝算，僅能作為另一項評測的先例。

核准的換算為 `100 / (1 + 10 ** ((1000 - Elo) / 400))`。在此假設下，1000 分對應 50，1400 分對應 90.91。若除數改成 500，1000 分仍對應 50，1400 分則對應 86.32。單憑基準點無法確定除數。因此標為本站估算，保留 AA 的原始 Elo 供核對。

目前產品的 `aa-top-8` 只有一項共同程式測試。快照也缺 Claude Opus 5.6、Claude Sonnet 5.6、Gemini Helium，因此這期不會通過共同測試與受限門檻。

## 重跑與驗收

從專案根目錄使用 Python 3.10+ 與 curl。首次擷取的三份 HTML 在本工作區的 `artifacts/3d/{aa,cad,vendor}`，不隨文件提交。離線重播以原檔修改時間作為下載時間，搬移時保留時間戳。

```sh
d=docs/research/3d-cad
python3 -B "$d/test_collect.py"
python3 "$d/collect.py" artifacts/3d | diff -u "$d/snapshot.json" -
run=artifacts/3d-$(date -u +%Y%m%dT%H%M%SZ)
python3 "$d/collect.py" "$run" --fetch > "$run.json" && diff -u "$d/snapshot.json" "$run.json"
```

最後一步使用新目錄，時間戳會產生差異。預設重用 Arena 摘錄。更新 Arena 時，在官方頁確認 WebDev 與 3D 標記，同一次讀取依 arena.txt 的格式保存網址、UTC 時點、榜面日期、票數、模型數和兩段清單。以方括號包住完整模型名，保留大小寫、檔位和美元符號。將新檔放在 artifacts 下，重跑時加 `--arena artifacts/arena-new.txt`。摘錄雜湊只涵蓋文字，無法驗證原始 HTML。

初次研究快照驗收通過三組合成測試、離線逐位元組重播及三頁重新下載比對，重抓的擷取時間及一次 Anthropic HTML 雜湊不同，解析出的所有欄位一致。獨立代理抽查 AA、BenchCAD 的分數與分組、發布表缺值和 Arena 摘錄，未能獨立讀取 Arena 原始 HTML。沒有變更 release 納管輸入，未跑 data:release 或網站 e2e。研究快照已推送至分支，未部署。
