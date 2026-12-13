# 代理入口

本專案是由 `data/product/current.json` 建置的靜態看板。文件總覽見 [docs/README.md](docs/README.md)，`apps/bench/AGENTS.md` 只涵蓋 Next.js 的程式細節。

## 資料變更的完成條件

只要改動以下任一項，就必須在同一次任務內執行 `pnpm data:release`：

- `data/sources/<來源>/` 的快照（`manifest`、`candidates`、`costs`、`evidence-index`）
- `data/mappings/` 中會被讀取的 mapping（模型、benchmark、品質政策、前沿身分、來源白名單）
- `packages/benchmark-data/src/` 的計分或建置程式

這個命令會依序完成：核對來源與 artifact → 驗證證據庫 → 產生前沿集合並檢查 audit → 重建 `current.json` → 確認產品可由輸入重現 → 單元測試 → 建置靜態網頁 → 執行 e2e，完成後把原始檔種子包匯出到異機目的地（失敗只警告，見 [OPERATIONS §8](docs/OPERATIONS.md#異機種子包)）。結果寫入 `artifacts/releases/<run-id>/`，包含 `receipt.json`、`report.md` 與各步驟的 log。

- **完成**：命令退出碼為 0，且 receipt 的 `status` 為 `complete`。接著依 `report.md` 撰寫 `docs/refresh/<日期>.md`（格式見 [OPERATIONS §6](docs/OPERATIONS.md#6-提交與部署)），附上由另一個代理完成的抽查結果。抽查不交給使用者；沒有重大變更時由代理直接提交並推上 GitHub，有重大變更才請使用者審核（見下節）。
- **失敗**：修正原因後重跑；無法修正時，把 receipt、失敗步驟與錯誤訊息交給使用者，不可宣稱已完成。
- 只靠單元測試、parser 修正或建置舊產品，都不算完成資料更新。

每日查核另寫 `docs/research/<日期>-benchmark-update-check.md`，與資料更新報告的分工見 [OPERATIONS](docs/OPERATIONS.md#每日-benchmark-查核的兩份文件)。匯入來源的命令與畫面列數核對見 [OPERATIONS §2](docs/OPERATIONS.md#2-刷新來源)。新增模型身分必須有官方證據，不可模糊比對。AA Intelligence Index 上解析不到模型身分的名稱，每一個都要先登記進 `models.json`（並從帳上刪除），或在 `data/mappings/identity-review.json` 記錄決定（`awaiting-evidence` 最多 14 天、不可改日期延期，或附理由的 `not-tracked`），否則 release 失敗；處理方式見 [OPERATIONS §3](docs/OPERATIONS.md#停止條件與保存)。

## 測試的範圍

測試只保護程式行為與政策規則，資料數值由 release、`data:verify-fresh` 與代理抽查負責。純資料刷新不新增也不修改測試；若測試只因資料變動而失敗，代表它寫死了當期資料，應改成不變量或合成資料，而不是更新數值。改動 parser、計分或建置邏輯時，只為新行為補最小必要的案例。細則見 [OPERATIONS 測試原則](docs/OPERATIONS.md#測試原則)。

## 何時提交、何時停下來審核

- `complete` 只代表機械檢查通過；還要代理抽查全部相符，才可提交。
- **沒有重大變更**：代理開分支提交 `data/product/current.json` 與刷新報告，推上 GitHub 開 PR 並設定自動合併（`gh pr merge <PR> --auto --merge`），CI 通過即合併到 `main` 並部署。報告須寫明判定沒有重大變更的依據。
- **有重大變更**：計分口徑改變造成明顯重排、出現無法解釋的變化，或有下方需使用者決定的事項時，同樣要跑完整個流程，然後停在審核階段（[OPERATIONS §5](docs/OPERATIONS.md#5-代理驗證與異動判斷)），經使用者明確指示後才可提交、push 或部署。
- 以下由代理依證據自行決定，並在刷新報告寫明依據：官方公告支持的模型身分拆分；來源欄位或 benchmark 被移除時保留既有資料、benchmark 改版時跟隨新版；來源標示為暫定的成績照常採用並揭露。
- 來源大幅改版的整合方向、新 benchmark 的計分政策與來源採用規則，由使用者決定。預設集合的明顯重排不必等使用者決定：直接套用，並在輸出與刷新報告中告知使用者變更內容。

## 不可跨越的邊界

- 只維護 `apps/bench`、`packages/benchmark-data`、`packages/acquisition` 三個 workspace 與靜態資料流程；不得恢復 DB、Docker、Worker 或舊 Web（[REFACTOR_DISCARD_LIST.md](docs/REFACTOR_DISCARD_LIST.md)）。
- 缺少的成績保持 null，不補零，也不用綜合指數代替。
- 保留使用者既有的變更；提交時逐一加入檔案，不使用 `git add -A`。

## 檢查機制

- Claude Code 的 Stop hook（`.claude/settings.json`）會在上述檔案有變更、卻沒有對應的 release receipt 時阻止結束。
- CI 會執行 `pnpm data:verify-fresh`，以目前的輸入重算產品，結果與已提交的 `current.json` 不符就失敗。
