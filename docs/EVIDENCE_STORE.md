# 證據儲存與操作

採集與處理紀錄保存於 `artifacts/evidence/store-v4.sqlite`（檔名含 schema 版本），原始 bytes 保存於內容定址 artifact store。資料庫使用 Node.js 24 內建 SQLite，沒有常駐服務。每次成功取得有獨立 capture ID，相同內容共用 blob；失敗取得也留下狀態。Source snapshot 保存一組完整檔案與引用，供明確選取、查詢與匯出。

各 snapshot 的檔案大多相同，所以每份不同的內容只在 `contents` 存一次（以 zstd 壓縮），`snapshot_files` 記錄各 snapshot 的檔名對應哪份內容。JSON 檔引用的雜湊與模型名稱也以內容為單位建索引；引用在檔案中的位置（JSON pointer）不保存，`references` 查詢時從內容重新算出。

共用的代價：一份內容損壞會影響所有使用它的 snapshot。驗證會列出損壞的內容（`corrupt-content`）與每個受影響的 snapshot，但不能修復，只能從備份或另一台主機取回。寫入新 snapshot 時若遇到既有的損壞內容，會直接失敗。

## 首次初始化

```bash
pnpm install --frozen-lockfile
pnpm --filter @llm-bench/benchmark-data build
pnpm evidence init
pnpm evidence init --history
pnpm evidence verify
```

`init` 匯入目前保留的來源快照並盤點 artifacts。重跑以內容與 provenance 識別既有紀錄，不增加重複 capture／snapshot。原始檔沒有取得 metadata 時，只登記內容、大小與路徑；不推測來源或時間。

`--history` 額外掃描目前保留來源的可達 Git 歷史，匯入可由現存原始內容核對的快照；輸出 HEAD、shallow 狀態、涵蓋的 commit 數、匯入與略過筆數。`--history-limit N` 限制最近 N 個相關 commits。查詢歷史的範圍僅限已匯入資料；Git 內沒有保存的取得事件無法由提交時間推算。

新 checkout 可僅靠 Git 資料建立查詢環境，原始 bytes 的可用性由 `verify` 明確回報。

`verify` 預設為增量檢查：資料庫旁的 `store-v4.sqlite.verify-cache.json` 記錄上次通過時每個 blob 的檔案簽章（inode、大小、mtime、ctime）、每個 snapshot 與每份內容的變更計數，以及 SQLite 的 `schema_version`。變更計數由 snapshot 與內容相關資料表上的 trigger 維護：任何 SQL 寫入（包括 sqlite3 CLI 或 Python）都會讓對應的計數加一，計數只能增加、不能刪除或調低，因此增量檢查只解碼有變動的 snapshot 與內容，以及使用了變動內容的 snapshot。快取也記錄資料庫檔案的裝置與 inode，store 被換成另一個檔案（重新 `init`、還原、複製）時一律完整檢查。增量檢查只重算簽章有變的 blob，SQLite 部分跑 `quick_check` 與外鍵檢查。trigger 遺失或被改動時驗證失敗；trigger 被刪後重建、VACUUM 或還原都會改變 `schema_version`，下一次自動改跑完整檢查。繞過 SQL 的位元損壞，以及關閉 trigger（例如 sqlite3 的 `.dbconfig enable_trigger off`）後的寫入，要等完整檢查才會發現。trigger 的 SQL 文字一字不差地受檢查，改動它必須搭配重建 trigger 的 schema 遷移。沒有快取、快取格式或 schema 不符、或上次完整檢查已超過 7 天時，自動改跑完整檢查（`integrity_check`、全部內容與全部 blob）。`pnpm evidence verify --full` 強制完整檢查；`restore` 與 `recover` 一律完整檢查。只有通過的檢查會更新快取。完整採集歷史需要完整備份。靜態網站仍可直接從 Git 資料建置。

## 查詢

所有命令輸出 `schemaVersion: evidence-cli-v1` 的 JSON。成功退出 0；參數或執行錯誤退出 1；完整性驗證失敗退出 2。預設回傳摘要，列表接受 `--offset` 與 `--limit`，每頁最多 1,000 筆。`nextOffset` 用於讀取下一頁。

```bash
# 找模型成績與原始證據：包含候選列定位、來源 URL、hash 與 artifactPath
pnpm evidence find --model anthropic-claude-fable-5 --source deepswe --limit 5

# 查某來源的取得及處理歷史
pnpm evidence captures --source deepswe --from 2026-10-01T00:00:00Z
pnpm evidence failures --source deepswe
pnpm evidence snapshots --source deepswe --limit 10

# 使用上一個命令回傳的兩個 snapshot ID 比較原始內容與結構化資料
pnpm evidence diff --before <snapshot-id> --after <snapshot-id>

# 使用 evidence.sha256 查引用鏈；current 限制到目前選取的快照
pnpm evidence references --hash <sha256:digest> --scope history
pnpm evidence references --hash <sha256:digest> --scope current

# 依需要讀取指定快照檔案片段，或原始 bytes 的 base64 片段
pnpm evidence read --snapshot <snapshot-id> --file candidates.json --start 0 --length 4096
pnpm evidence raw --hash <sha256:digest> --start 0 --length 4096
```

來源查詢使用 source ID，時間區間使用取得時間；無取得時間的歷史資料保持 unknown。引用 JSON pointer 對應所選 snapshot 內的檔案，工作區檔案可能已更新，重現時應使用 snapshot ID 讀取。

## 取得、物化與快取

沿用 [操作手冊](OPERATIONS.md#2-刷新來源) 的來源命令。共同取得介面立即寫入每次取得；來源命令執行前保存基準，成功後將完整輸出保存為 SQLite snapshot，再匯出為 JSON。失敗，或在擷取中按 Ctrl+C 取消時，停止擷取並還原基準；原始取得歷史仍保留。透過 pnpm 執行時，取消後提示字元會先回來，還原在背景約一秒內完成，這段時間不要改 `data/sources`。

```bash
pnpm data:materialize-snapshots
pnpm data:materialize-snapshots -- --force
pnpm data:materialize-costs
```

離線物化以完整 Evidence 輸入集合、解析程式內容版本與 mappings 設定決定快取。Evidence 的 URL、取得時間及 metadata 也是輸入，避免同 bytes 不同脈絡誤用。共用解析器或設定改變時採保守失效策略。快取命中仍核對輸入檔案雜湊；跨來源比對與衍生 effort 報告重新計算。命令回報命中、失效理由、解析來源數與耗時。

離線重播可以先做唯讀檢查：

```bash
pnpm data:check-replay
```

這個命令不開啟證據庫，也不寫入任何檔案。它在記憶體中由已保存的 Evidence 重建每個可重播來源，再與工作區的來源快照比對，輸出 JSON：`replayedSourceIds`、`notReplayableSourceIds`（白名單內但離線路徑不涵蓋的來源），以及逐檔差異。JSON 檔以內容比較，不受排版影響；`candidates.json` 與 `costs.json` 另列出新增、消失與內容改變的列數及範例 ID。只有這兩個檔案有差異時退出碼為 1；驗證報告與 `cross-checks.json` 的差異只列出，不影響退出碼。執行 `pnpm data:materialize-snapshots` 之前先跑它，可以預先知道哪些來源會被改寫。

Artificial Analysis 的 Evidence 索引同時保存本次擷取與保留列引用的舊擷取。重播以最新的擷取時間辨識本次的 Evidence，從評測頁 Evidence 擷取 AA-Briefcase 排行榜列並做相同的名稱比對，再套用與線上刷新相同的 AA-Briefcase 與 CritPt v2 保留規則。Evidence 以內容雜湊為鍵，多個網址回傳相同內容時只留一筆紀錄，索引本身無法還原讀過哪些頁面與順序，而同 ID 成績的取捨取決於這兩者。因此刷新會把本次讀過的頁面清單（種類、slug、網址、Evidence ID，依讀取順序）記在 models 頁 Evidence 的 `metadata.capturedPages`，重播照這份清單進行。沒有這個欄位的舊快照改用固定順序重播：分數與列數相同，但部分列引用的 Evidence 頁面會不同。

`--force` 完整重新解析，可用於比較增量結果。快取內部產出與可發布來源快照分別保存，匯出使用通過來源驗證的完整快照。

## 匯出與 Git 工作流程

```bash
pnpm evidence export --snapshot <snapshot-id>
pnpm data:build-current
```

SQLite 保存取得與處理歷史；Git 保存審查與部署選定的 JSON 投影。匯出需要明確 snapshot ID，不以資料庫最新紀錄自動取代目前分支。切換分支或 Git revert 後，執行 `pnpm evidence init` 將該 checkout 的資料登記為目前選取的快照，再進行來源作業。Git 回復產品版本不刪除本機採集歷史。

同樣輸入與設定經完整／增量物化應產生相同結構化內容；ProductVersion 由既有 deterministic builder 計算。採集及物化不直接發布產品。

## 備份、還原與中斷恢復

```bash
pnpm evidence backup --directory /path/to/new-backup
pnpm evidence restore --root /path/to/new-checkout --directory /path/to/new-backup
pnpm evidence verify --root /path/to/new-checkout
pnpm evidence recover
```

備份包含一致的 SQLite 副本、登記的原始檔與 SHA-256 manifest。還原先核對備份，再寫入指定 root；路徑以專案相對路徑保存。備份目的地使用新目錄，完整還原使用沒有既存資料庫的目錄。還原後可選取 snapshot 匯出。程式碼與人工設定由相應 Git checkout 提供。

只為了在另一台裝置延續作業時，不必搬完整備份，改用種子包：

```bash
pnpm evidence seed-export --directory /path/to/seed
pnpm evidence seed-import --directory /path/to/seed
```

`seed-export` 只複製工作樹來源快照引用的原始檔，`seed-import` 核對後寫入並執行 `init`。目錄結構、自動匯出與接手步驟見 [OPERATIONS §8](OPERATIONS.md#異機種子包) 與 [§1](OPERATIONS.md#在另一台裝置接手)。

SQLite 交易保護紀錄；匯出使用可恢復的寫入紀錄。資料庫 `user_version` 管理 schema 版本，較新且不支援的版本會拒絕開啟。

來源命令的行程若直接消失（強制結束、關機），紀錄會停在「更新中」，由下一個會寫入來源的命令（來源命令、`init`、`export`、`recover` 等）處理：

- `data/sources` 的檔案都是更新前的基準，或是那次更新記錄過的輸出：自動恢復基準、完成待處理的匯出，並在 stderr 列出恢復了哪些來源。
- 有其他內容（中斷後 `git pull`、切換分支、手改，或擷取腳本寫到一半）：命令報錯並列出檔案，不改動任何檔案，等你選擇：

```bash
pnpm evidence recover --keep-files        # 保留現在的檔案，放棄基準
pnpm evidence recover --restore-baseline  # 恢復更新前的檔案；現在的檔案先另存到 artifacts/evidence/replaced/
```

選擇適用於那次更新涵蓋的所有來源。保留檔案後，執行 `pnpm evidence init` 將它們登記為目前的快照，再重跑刷新。`recover` 處理完會完整核對內容與引用。

查詢與備份命令（`find`、`captures`、`read`、`backup` 等）不改動 `data/sources`，只在 stderr 提醒有中斷的更新；`verify` 則以 `interrupted` 問題回報失敗，release 因此停在 `evidence` 步驟。

### 從 schema 3 升級

schema 3 的證據庫是 `artifacts/evidence/store.sqlite`，在每個 snapshot 重複保存整份檔案與引用。現在的程式不會自動升級，只有舊檔時會要求執行：

```bash
pnpm evidence upgrade
```

- **執行前**：關閉所有使用這個證據庫的工作，並先用升級前的程式執行 `pnpm evidence verify --full`。有其他行程開著證據庫，或有中斷的來源操作未復原時，命令會拒絕執行。
- **過程**：全程鎖住舊檔，在旁邊建立新檔，核對每個 snapshot 的 ID、所有紀錄、引用位置與模型都和舊檔一致，才命名為 `store-v4.sqlite`。11.6 GB 的證據庫約需 4 分鐘，另需不到 1 GB 空間。中斷或核對失敗時舊檔的紀錄不受影響，修正原因後重跑即可。若恰好在最後一步中斷，舊檔已標記停用而新檔還沒出現，重跑會拒絕執行：確認從未有過 `store-v4.sqlite` 後，依下方「回復」把舊檔改回 schema 3 再重跑。
- **執行後**：執行 `pnpm evidence verify --full`。舊檔留在原處並標記為停用，新舊程式都會拒絕開啟它。至少保留 14 天，期間的完整檢查都通過後再手動刪除。
- **回復**：移開 `store-v4.sqlite`，用 SQLite 對舊檔執行 `PRAGMA user_version=3`，並改用升級前的程式。升級後新增的紀錄不在舊檔中。
- **其他 checkout**：舊分支的程式無法使用升級後的證據庫，先併入 `main`；刪除舊檔後，舊程式會另建一個空的 `store.sqlite`，不要在舊分支做來源作業。各 worktree 有自己的證據庫，併入後在該處執行同一個命令。
- **舊備份**：schema 3 的備份要用當時的程式還原，再執行 `pnpm evidence upgrade`；現在的 `restore` 會拒絕它。

Linux／WSL 在 Linux 檔案系統執行上述命令。Windows 使用同版本 Node.js 與 pnpm，在 PowerShell 執行相同命令並替換路徑；在目標平台重新安裝依賴。備份與還原透過 CLI 搬移，避免複製使用中的 SQLite WAL 檔案。

## 維護責任

| 資料                                                                    | 類型與權威來源                                     | 寫入入口                                         |
| ----------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------ |
| `data/mappings/` 中模型、alias、benchmark、profile、品質及來源政策      | 人工設定，Git                                      | 依操作手冊審核後編輯                             |
| `data/derived/` 的 `frontier-set.json`、`frontier-selection-audit.json` | 產生結果，Git 投影                                 | 既有集合生成器／產品建置                         |
| `data/sources/*/evidence-index.json`、`candidates.json`、`costs.json`   | 產生結果，SQLite snapshot                          | 共用來源作業、物化、明確 snapshot 匯出           |
| `data/sources/*/manifest.json`、驗證與交叉檢查報告                      | 來源作業輸出，SQLite snapshot；初始描述由 Git 匯入 | 來源 adapter、物化與匯出；描述修訂需明確重新匯入 |
| 其他保留在來源目錄的研究／驗證輸入                                      | 初始化時匯入，後續隨完整 snapshot 保存             | 明確 `init` 與來源作業                           |
| `data/product/current.json`                                             | 產品建置結果，Git                                  | `pnpm data:build-current`                        |
| `data/source-monitoring/`                                               | 來源監測結果，Git                                  | `report:source-changes`／刷新監測                |
| `artifacts/sha256/`                                                     | 不可變原始 bytes                                   | 共用取得介面                                     |
| `artifacts/evidence/store-v4.sqlite`                                    | 取得、快照、依賴與快取權威紀錄                     | EvidenceStore 與統一 CLI                         |

人工設定修訂仍由 Git 管理。來源 JSON 的直接修訂需明確 `init` 匯入才成為資料庫快照，匯出不會反向猜測工作區的意圖。
