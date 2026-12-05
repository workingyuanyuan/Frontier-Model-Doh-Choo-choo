# 2026-12-02 資料刷新報告：FrontierCode 1.1 匯出已下架

完整 release 通過，抽查 15 筆全部相符，**沒有需要停下來審核的重大變更**。

Cognition 移除了 FrontierCode 1.1 的靜態匯出 `https://cognition.com/data/frontiercode-leaderboard/data.json`（HTTP 404），`materialize:frontier-code` 因此以 `Error: … returned HTTP 404` 結束，FrontierCode 2.0 也跟著無法刷新。2.0 匯出 `https://cognition.com/data/frontier-code-2.0/data.json` 仍回 200。

依 AGENTS.md「來源移除欄位或 benchmark 時保留既有資料」，本次修改擷取器：1.1 匯出**只有在回 404 或 410 時**，改用證據庫中最近一次保存的 1.1 擷取（核對 SHA-256），1.1 的分數列與成本列保留原本的 `observedAt` 與 Evidence；2.0 照常刷新。其他錯誤（5xx、網路錯誤、預算限制）仍然中止刷新，其他檢查都沒有放寬。

結果：產品的分數、名次與 28 個集合完全不變。差異只有 2.0 的 144 筆 evidence 擷取時間、來源快照 ID、`generatedAt` 與 `versionId`。

## 版本與來源基準

- 起始 commit：`f7f4a186fd92ae478143b7b1624f80d7554092e3`（main）。主檢出目錄有另一個進行中的 2026-12-02 刷新（未提交），所以本次在獨立 worktree 進行，證據庫使用獨立的 `store.sqlite` 複本，並先執行 `pnpm evidence init` 登記這個 checkout 的快照。
- 舊版本：`sha256:aa9cd7c42bd620aad080a85ff843a6578a9c4f55e7e2137375c4a97b51f4595c`
- 新版本：`sha256:e5f5442e48e8fb7a49353fa3700b57d76fc645a10ab03fe8013781f2739719cb`
- Release `2026-12-02T12-41-21-406Z` 退出碼為 0，`receipt.status` 為 `complete`，八個步驟（`sources`、`evidence`、`frontier`、`product`、`fresh`、`tests`、`site`、`e2e`）的退出碼都是 0。[Receipt](2026-12-02-frontier-code-1-1-gone-receipt.json)
- 範圍：只刷新 FrontierCode。其餘 28 個來源的快照與 HEAD 相同（2026-11-30）。
- 命令：`pnpm --filter @llm-bench/acquisition materialize:frontier-code -- --v2-visual-row-count=36 --v2-visual-all-row-count=144 --v2-visual-top-ten-matched`（畫面列數與 Top 10 由使用者於 2026-12-02 核對），接著 `materialize:effort-reports` 補回刷新時被覆寫的 C6 區段。

| 項目     |    舊 |    新 | 增減 |
| -------- | ----: | ----: | ---: |
| frontier |    20 |    20 |    0 |
| profiles |   355 |   355 |    0 |
| evidence | 12018 | 12018 |    0 |
| costs    |  1196 |  1196 |    0 |
| presets  |    28 |    28 |    0 |

## 擷取結果

| 項目                  | 結果                                                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1 匯出              | HTTP 404（失敗已記入證據庫）。沿用 `sha256:9306c93c1029981c8e5bd3e1cf6d18d4d669690622e92b88f23d939e9abb8070`（2026-11-30T00:03:05.697Z 擷取），重新計算 SHA-256 相符         |
| 1.1 列                | 141 列與 141 筆成本（其中 7 列是先前已保留的 GPT-6.1 Terra、Mistral Large 4 (Preview)），與 HEAD 逐位元組相同；分數與成本變動 0 筆，`assertFrontierCode11Unchanged` 照常執行 |
| 2.0 匯出              | HTTP 200，SHA-256 仍是 `sha256:feda9f00…`，與 2026-11-30 的擷取逐位元組相同                                                                                                  |
| 2.0 頁面              | 新擷取 `sha256:e4ed2352…`（HTML 位元組改變），JSON-LD Top 10 與匯出 10/10 相符；36 個可見模型、144 個組態，與畫面 Best 36／All 144 列一致，沒有隱藏模型                      |
| 2.0 列                | 144 列與 144 筆成本：分數、成本、身分都不變，只有 `observedAt` 與頁面 evidence ID 更新                                                                                       |
| manifest              | `notes` 新增一則：1.1 匯出在 2026-12-02T12:40:28.911Z 回 HTTP 404，沿用的擷取與保留列數。`targetUrls` 仍保留 1.1 網址，上游若恢復，下次刷新會照常匯入                        |
| validation-report     | 1.1 段落新增「匯出已下架、沿用最近擷取」一行；C6 區段與 HEAD 位元組相同                                                                                                      |
| 來源監測（REPORT.md） | `retained-rows-increased`：frontier-code-1-1 的保留列 7 → 141（本次擷取觀察到 0 列）。這正是預期結果，標示 1.1 全部改為保留列                                                |

### `pnpm data:refresh-diff`

只有 `frontier-code` 有差異：

| 檔案                  | 回報        | 說明                                                                                                                                                                                                                   |
| --------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `candidates.json`     | 134 changed | 這 134 列在 HEAD 屬於「最近一次擷取」（`observedAt` = 舊 `lastVerifiedAt`），現在變成保留列，所以工具依設計算作變化（擷取群組改變）。逐列比對：141 列 1.1 與 HEAD 逐位元組相同，2.0 列只差 `observedAt` 與 evidence ID |
| `costs.json`          | 134 changed | 同上；141 筆 1.1 成本與 HEAD 逐位元組相同                                                                                                                                                                              |
| `evidence-index.json` | 1 changed   | 1.1 的 `9306c93c…` 紀錄本身未改，但不再屬於本次擷取群組；頁面紀錄 `d860b7ca…` 換成 `e4ed2352…`                                                                                                                         |
| `manifest.json`       | 1 changed   | 新增上述 1.1 下架說明                                                                                                                                                                                                  |

分數或成本數值沒有任何一筆改變。工具的比對規則沒有修改（不放寬其他檢查）。

## 程式變更

- `packages/acquisition/src/source-processing.ts`：`acquireEvidenceResponse` 遇到非 2xx 時改丟 `HttpStatusError`（訊息不變，多帶 `status`），其他呼叫端行為不變。
- `packages/acquisition/src/frontier-code-materializer.ts`
  - 新增 `acquireFrontierCode11Export`：只有 404／410 才改用 evidence index 中 1.1 網址最近一次的擷取，讀取後核對 SHA-256；其他錯誤照常丟出，沒有已保存擷取時也失敗。
  - 離線重建（`materialize:snapshots`、`data:verify-fresh`）原本就以最近一次 1.1 擷取與其擷取時間重建，因此產生相同的列。驗證報告依「最近的頁面擷取晚於最近的 1.1 擷取」判斷為保留，與線上刷新寫出同一行說明；正常刷新兩者擷取時間相同，不會誤判。
- `packages/acquisition/src/refresh-frontier-code.ts`：1.1 沿用擷取時，列的 `observedAt` 用該擷取的時間，Evidence 紀錄原樣保留（不改寫 metadata），manifest 與驗證報告記錄 HTTP 狀態與沿用的擷取。
- 測試：`frontier-code-materializer.test.ts` 新增一個合成測試：404 與 410 取用最近的已保存擷取；500 照常失敗；沒有已保存擷取或 SHA-256 不符時失敗。沒有使用當期資料。
- 計分與建置程式（`packages/benchmark-data/src/`）沒有改動。

## 集合與逐模型影響

- **前沿前 20 名**：成員、順序與 AA 指數完全不變。
- **預設集合 `aa-top-9`**：模型、名次、總分與 10 項共同測試都不變。
- **其他 27 個集合**：release 報告逐集合比較表中所有列的增減都是 0，共同測試數全部不變。
- 產品 JSON 逐欄比對：只有 144 筆 frontier-code-2-0 evidence 的 `provenance.retrievedAt`（2026-11-30T00:03:05.697Z → 2026-12-02T12:40:28.911Z）、`sourceSnapshotIds` 中的 frontier-code 快照、`generatedAt` 與 `versionId` 改變。`data/derived/frontier-set.json` 只有頁面 evidence ID 改變。

### 主畫面（預設集合 `aa-top-9`）的進出

無。

## 檔位推測揭露表（強制）

與 [2026-11-30 AA effort 邊界案例報告](2026-11-30-aa-effort-edge-cases.md#檔位推測揭露表強制)相同，新增、移除、改依據都是 0 筆。依據：所有來源 `validation-report.md` 的 C6 區段在 `materialize:effort-reports` 後與 HEAD 位元組相同（本次只有 frontier-code 的報告改動，其 C6 區段已逐位元組比對）。

進入預設集合的推測仍只有一筆：Claude Sonnet 5.5 的 Zapier AutomationBench `max`，依據 `anthropic-releases:sonnet-5-5:cursorbench-4:sonnet55-max`。

## 依證據自行決定的事項

- **保留 1.1 的全部列**：依 AGENTS.md「來源欄位或 benchmark 被移除時保留既有資料」。1.1 的網頁早在 2026-10-27 就不再顯示，1.1 成本自 2026-10-28 起即為 `EXCLUDED`；保留後產品數值與前一版完全相同。

## 已知未解

- 1.1 匯出已下架：之後不會再有新的 1.1 成績；若 Cognition 改到新網址發布 1.1，需人工找到新網址。
- 刷新時的 HTTP 404 只記錄在證據庫的擷取失敗紀錄與 manifest 說明中；離線重建的驗證報告以擷取時間推斷「沿用」，寫的是 404／410 而非實際狀態碼。

## 獨立抽查

由未參與本次匯入的 Codex（gpt-6.2-sol，medium）在 2026-12-02 12:42–12:44Z 直接以 HTTP 讀取 Cognition 的匯出與頁面；1.1 的值因上游已下架，改與 SHA-256 核對過的保存 artifact 比對。樣本由腳本自 `data/sources/frontier-code` 產生：2.0 分數最高的三筆、中位一筆、最低一筆，兩筆 2.0 成本，三筆 1.1 保留列（含一筆 2026-10-27 起保留的 GPT-6.1 Terra）。

| 網址／artifact                                                  | 頁面位置與模型字串                                          | 欄位             | 期望值                   | 觀察值（UTC）                       | 結果 |
| --------------------------------------------------------------- | ----------------------------------------------------------- | ---------------- | ------------------------ | ----------------------------------- | ---- |
| <https://cognition.com/data/frontiercode-leaderboard/data.json> | FrontierCode 1.1 匯出                                       | HTTP 狀態        | 404                      | 404（12:42:32）                     | 相符 |
| <https://cognition.com/data/frontier-code-2.0/data.json>        | FrontierCode 2.0 匯出                                       | 狀態與 SHA-256   | 200／`sha256:feda9f00…`  | 200／`sha256:feda9f00…`（12:42:32） | 相符 |
| <https://cognition.com/data/frontier-code-2.0/data.json>        | `data["Claude Fable 5.2"]["xhigh"]`                         | `main.new_score` | 0.5018（50.2%）          | 0.5018（50.2%）                     | 相符 |
| <https://cognition.com/data/frontier-code-2.0/data.json>        | `data["Claude Fable 5.2"]["max"]`                           | `main.new_score` | 0.4823（48.2%）          | 0.4823（48.2%）                     | 相符 |
| <https://cognition.com/data/frontier-code-2.0/data.json>        | `data["Claude Opus 5.5"]["max"]`                            | `main.new_score` | 0.4734（47.3%）          | 0.4734（47.3%）                     | 相符 |
| <https://cognition.com/data/frontier-code-2.0/data.json>        | `data["Claude Sonnet 5.5"]["high"]`                         | `main.new_score` | 0.2295（22.9%）          | 0.2295（22.9%）                     | 相符 |
| <https://cognition.com/data/frontier-code-2.0/data.json>        | `data["Beam 1.0"]["minimal"]`                               | `main.new_score` | 0（0.0%）                | 0（0.0%）                           | 相符 |
| <https://cognition.com/data/frontier-code-2.0/data.json>        | `data["Beam 1.0"]["high"]`                                  | `main.cost`      | 0.612                    | 0.612                               | 相符 |
| <https://cognition.com/data/frontier-code-2.0/data.json>        | `data["GPT-6.1 Sol"]["xhigh"]`                              | `main.cost`      | 0.695                    | 0.695                               | 相符 |
| <https://cognition.com/frontiercode>                            | JSON-LD「FrontierCode 2.0 Leaderboard」#1 Claude Fable 5.2  | 名稱與分數       | Claude Fable 5.2／50.2%  | Claude Fable 5.2／50.2%             | 相符 |
| <https://cognition.com/frontiercode>                            | JSON-LD「FrontierCode 2.0 Leaderboard」#2 Claude Opus 5.5   | 名稱與分數       | Claude Opus 5.5／47.3%   | Claude Opus 5.5／47.3%              | 相符 |
| <https://cognition.com/frontiercode>                            | JSON-LD「FrontierCode 2.0 Leaderboard」#8 Claude Sonnet 5.5 | 名稱與分數       | Claude Sonnet 5.5／42.2% | Claude Sonnet 5.5／42.2%            | 相符 |
| `artifacts/sha256/93/9306c93c….json`（保留）                    | `v1_1.data["Claude Fable 5.1"]["high"]`                     | `main.new_score` | 0.5034                   | 0.5034                              | 相符 |
| `artifacts/sha256/93/9306c93c….json`（保留）                    | `v1_1.data["GLM 5.3"]["max"]`                               | `main.new_score` | 0.4014                   | 0.4014                              | 相符 |
| `artifacts/sha256/ae/ae50b70d….json`（保留）                    | `v1_1.data["GPT-6.1 Terra"]["high"]`                        | `main.new_score` | 0.4633                   | 0.4633                              | 相符 |

- 15/15 相符。兩個保留 artifact 的 SHA-256 與檔名相符；抽查代理保存的原始檔（`v20-data.json`、`frontiercode.html`）由我以 `sha256sum -c` 重新核對通過。
- 頁面以 `(100 * rawScore).toFixed(1)` 顯示百分比，所以 0.2295 顯示為 22.9%。

抽查結果與原檔（含 SHA-256 清單）：`artifacts/research/2026-12-02-frontier-code-1-1-gone/`。

## 程式審查

Codex（gpt-6.2-sol，medium）唯讀審查本次 diff，確認 141 列 1.1 分數、141 筆成本與三筆 1.1 evidence 與 HEAD 逐位元組相同。提出三點，皆未採納：

- **（P2）保留列會跟著目前的模型目錄重新解析身分**：日後替未解析的 1.1 模型登記 alias 時，保留列的身分欄位會改變。未採納：這是既有保留列（`withCurrentIdentity`）與離線重建本來的規則，AGENTS.md 也要求新登記的身分套用到既有列；若原樣搬運，刷新與 `data:verify-fresh` 的重建結果會不一致。分數與成本仍受 `assertFrontierCode11Unchanged` 把關。
- **（P3）離線報告以擷取時間推斷「下架」**：若頁面與 1.1 匯出分開擷取，可能誤報。未採納：刷新程式一律以同一個 `retrievedAt` 擷取兩者，1.1 擷取較舊只會發生在 404／410 路徑（其他失敗會中止刷新），審查者也沒有在已提交的 evidence index 找到反例。此行只影響說明文字，replay 檢查不比對報告。已寫入「已知未解」。
- **（P3）沒有限制讀取路徑在 `artifacts/sha256/` 內**：未採納：讀取後以 evidence 紀錄的 SHA-256 核對內容，雜湊相符即為同一份位元組；evidence index 的 artifact 路徑另由 release 的 `sources` 步驟核對。

審查者因唯讀沙箱無法執行 vitest；測試由我執行：`frontier-code-materializer.test.ts` 16 個測試通過，`pnpm typecheck` 通過，release 的 `tests` 步驟通過。Release 之後 `pnpm lint` 要求 SHA-256 不符的錯誤也附上 `cause`，只補了這個錯誤選項；行為與輸出不變，`pnpm lint`、`prettier --check .`、上述測試與 stop gate 皆再次通過。

## 重大變更判斷

**沒有需要停下來審核的重大變更**，依據如下：

1. **產品數值完全不變**：分數、成本、名次、前沿集合與 28 個集合都和舊版相同；差異只有 2.0 evidence 的擷取時間、快照 ID、`generatedAt` 與 `versionId`。
2. **計分口徑沒有改變**：`packages/benchmark-data/src/` 沒有改動，推測表不變。
3. **保留 1.1 資料屬於代理可依證據決定的事項**（AGENTS.md：來源移除 benchmark 時保留既有資料），保留的列與 HEAD 逐位元組相同。
4. **沒有無法解釋的變化**：refresh-diff 回報的 134 列是「本次擷取 → 保留」的群組變化，逐列內容已確認相同；抽查 15/15 相符。
