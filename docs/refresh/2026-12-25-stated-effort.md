# 2026-12-25 修正自訂比較用錯檔位的成績

- **預設排行榜沒有變動**：37 組預設集合的模型、名次與分數和修正前完全相同。
- **自訂比較更正 13 個數值，另有 3 個改列到正確的檔位**，見下表。
- **成本圖更正 2 個模型**：GPT-5.2 xhigh 與 Beam 1.0 low。
- 沒有重新擷取來源。資料是以 2026-12-23 的原始檔重新物化。

## 原因

1. ARC Prize 有一筆關閉推理的執行只命名為 `GPT-5.2`，`none` 只寫在 model ID，所以被推測成 xhigh。
2. Epoch 的 Claude 關閉推理時，model version 沒有後綴，只有顯示名稱寫 `(no thinking)`，所以被推測成 max。
3. 同一來源同時有標明檔位與未標檔位（或 `minimal`）的列時，選取規則只看日期與 ID，未標的列可能取代標明的列。

規則寫在 [SPEC §4.3.1 與 §4.4](../SPEC.md)。

## 自訂比較的數值

| Benchmark            | 模型與檔位                | 修正前 | 修正後 | 來源         |
| -------------------- | ------------------------- | -----: | -----: | ------------ |
| ARC-AGI-2            | GPT-5.2 xhigh             |   0.83 |  52.92 | ARC Prize    |
| Mystery Game Puzzles | Claude Opus 5 max         |  37.00 |  59.00 | Epoch        |
| Mystery Game Puzzles | Claude Sonnet 5 max       |  16.00 |  35.00 | Epoch        |
| Mystery Game Puzzles | Claude Opus 4.7 max       |  13.00 |  28.00 | Epoch        |
| Mystery Game Puzzles | Claude Opus 4.6 max       |  15.00 |  25.00 | Epoch        |
| Mystery Game Puzzles | Gemini 3.5 Flash-Lite low |  12.00 |  19.00 | Epoch        |
| Mystery Game Puzzles | Gemini 3.6 Flash low      |  25.00 |  23.00 | Epoch        |
| GPQA Diamond         | Claude Opus 5 max         |  93.43 |  93.88 | Vals → Epoch |
| GPQA Diamond         | Gemini 3.1 Flash-Lite low |  73.74 |  74.24 | Epoch        |
| GPQA Diamond         | Gemini 3.6 Flash low      |  85.86 |  86.36 | Epoch        |
| AutomationBench 1.0  | GPT-5.5 xhigh             |   1.07 |  16.59 | Zapier       |
| AutomationBench 1.0  | GPT-5.4 xhigh             |   0.15 |  11.57 | Zapier       |
| Terminal-Bench 2.1   | DeepSeek V4 Pro max       |  50.19 |  54.68 | Vals         |

Claude Opus 5 的 GPQA 原本由 Vals 的 93.43 代表：Epoch 自己的 max 列（93.88）先被未標檔位的 92.93 取代，才輸給 Vals。

下列三筆原本列為 max，其實是關閉推理的執行，改列到 `non-reasoning`；來源沒有它們的 max 成績，所以 max 欄現在是空的：Claude Opus 4.6 的 SWE-bench 78.72、Claude Opus 4.5 的 SWE-bench 76.65、Claude Sonnet 4.6 的 Mystery Game Puzzles 14.00。

`non-reasoning` 欄因此共多出 10 筆：上面 3 筆，以及原本被當成別檔的 7 筆。

| Benchmark            | 模型（non-reasoning） |  成績 | 來源      |
| -------------------- | --------------------- | ----: | --------- |
| ARC-AGI-2            | GPT-5.2               |  0.83 | ARC Prize |
| Chess Puzzles        | Claude Opus 4.5       |  5.00 | Epoch     |
| GPQA Diamond         | Claude Opus 4.5       | 80.68 | Epoch     |
| Mystery Game Puzzles | Claude Opus 4.6       | 15.00 | Epoch     |
| Mystery Game Puzzles | Claude Opus 4.7       | 13.00 | Epoch     |
| Mystery Game Puzzles | Claude Sonnet 5       | 16.00 | Epoch     |
| SWE-bench            | Claude Sonnet 4.6     | 75.21 | Epoch     |

## 成本

| 來源             | 模型與檔位    |                 修正前（中位數） | 修正後 |
| ---------------- | ------------- | -------------------------------: | -----: |
| ARC Prize        | GPT-5.2 xhigh | $0.96（$0.08 與 $1.83 的中位數） |  $1.83 |
| FrontierCode 2.0 | Beam 1.0 low  | $0.10（$0.06 與 $0.14 的中位數） |  $0.14 |

AutomationBench 1.0 另有五筆未標檔位的成本不再發布（GPT-5.6 Sol／Terra／Luna 的 max、GPT-5.5 與 GPT-5.4 的 xhigh 各一筆，都另有標明檔位的成本）；成本圖用的是 1.5，不受影響。ARC Prize 的 GPT-5.2 $0.08 改列在 `non-reasoning`。

## 驗證

- 修正前的程式以 12-23 的原始檔重跑 ARC Prize 與 Epoch，每一列都和已提交的快照相同；換成修正後的程式，只有 Epoch 22 列、ARC 一筆分數與一筆成本的檔位改變。
- 上表 13 個修正後的數值都對回來源原始檔（SHA-256 與 Evidence 紀錄相符）：ARC 的 `evaluations.json`／`models.json`、Epoch 的 `benchmark_data.zip`、Zapier 的路由模組、Vals 的頁面資料。Epoch 匯出中轉載的 ARC 成績也記 GPT-5.2 xhigh 為 0.5291、未標檔位的那筆為 0.0083。
- `pnpm data:verify-fresh`、單元測試、型別、lint、格式與靜態網站建置通過。

- 合併前在有原始檔的機器上執行 `pnpm data:release`：全部步驟通過，receipt 為 `complete`（run `2026-12-25T04-39-43-046Z`，產品 `33e9d2a56af1`），包括瀏覽器與無障礙測試。
- 兩個沒有參與撰寫的模型各自逐筆核對：13 個更正值都對得上來源快照的列，37 組預設集合完全相同。
