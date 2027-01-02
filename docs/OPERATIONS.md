# 操作與資料流程

## 前沿集合政策產物

正式產品使用 `pnpm data:build-current` 建置。此指令會重新判定 AA 前沿集合並套用 v2 分類及品質政策，產生三組拉桿集合：前沿 `aa-top-N`（2～10 個模型）、測試覆蓋最佳化 `coverage-N`（2～窗口大小，窗口最多 20 個模型）與 Decision `decision-N`（依 AA Decision Index，2～最多 10 個模型）；預設集合從前沿集合前 8 名（`aa-top-8`）開始，共同測試數相同時延伸，規則見[前沿政策](FRONTIER_POLICY.md#模型資格)。排名資料驗證失敗時停止。

依 [前沿政策](FRONTIER_POLICY.md)，`pnpm data:generate-frontier-set` 會產生 `data/derived/frontier-set.json` 及同目錄的 `frontier-selection-audit.json`。`data/mappings/` 只放人工審核的政策，`data/derived/` 只放生成結果。產品建置在記憶體中重算同一份集合，由本次 cohorts 建立 display set 並算出產品，全部成功後才一起寫入這兩份檔案與 `current.json`。日常資料發布統一透過 `pnpm data:release` 依序執行來源與證據核對、前沿集合產生與 audit 狀態檢查、產品重建、可重現性驗證、靜態網站建置與 e2e 測試；集合與產品差異的人工審閱移至事後的刷新報告。完整輸入、寫入範圍與停止條件見 §3。

本文件負責日常工作流程、完成證據、異動判斷與審核交接。共用文件入口見 [文件索引](README.md)，代理執行守則見 [AGENTS.md](../AGENTS.md)。

## 任務觸發與完成標準

「查核並更新最新 benchmark」、新模型資料更新，以及影響擷取、identity mapping、計分或 schema 的修正，預設完成下列流程：

**查核來源 → 匯入／重新物化快照 → 執行 `pnpm data:release`（退出碼為 0 且 receipt 的 `status` 為 `complete`）→ 依 `report.md` 與 §5–6 撰寫刷新報告交付審核。**

匯入來源前，先記錄任務工作目錄、起始 commit、既有變更，以及更新前 `current.json` 的完整 `versionId`、frontier 集合、selection audit、政策與來源版本。匯入來源**之前**的比較基準仍需自行保存在不會被覆寫的位置（`pnpm data:release` 內建的 `baseline/` 是在匯入之後執行時才保存）；不可把另一個 checkout 的未提交修改當成本任務已具備的輸入。

全站更新以 `data/mappings/sources.json` 的現役來源為範圍；指定來源或離線修正則記錄範圍與其餘快照日期。擷取修正必須以修正後的程式重新物化受影響資料。只要改動了來源快照、會被讀取的 mapping 或 `packages/benchmark-data/src/` 的計分／建置程式，就必須在同一次任務內執行 `pnpm data:release`；只讀來源、改好 parser、通過單元測試或成功建置舊產品，都不足以宣告更新完成。

代理負責完成可由程式、artifact 與公開證據裁決的檢查。完成證據包含各來源快照與驗證結果、`artifacts/releases/<run-id>/` 的 `receipt.json`（`status: "complete"`）與 `report.md`、重產集合、產品 `versionId`、靜態建置與瀏覽器測試結果，以及 §5 的影響判斷和 §6 的刷新報告。若 `pnpm data:release` 失敗且無法在任務內排除，必須把 receipt、失敗步驟與錯誤訊息如實交給使用者，不可宣稱已完成。使用者收到的應是可審核、可部署的結果。

### 每日 benchmark 查核的兩份文件

每日查核會產生兩種紀錄，分工不同：

| 文件                                                                     | 內容                                                                                                                                                                           | 何時產生                   |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| `docs/research/<YYYY-MM-DD>-benchmark-update-check.md`（附同名 `.json`） | 聯網查核：上游新 benchmark、新模型、方法或版本變更，範圍不限於現役來源。原始擷取放在 `artifacts/research/<YYYY-MM-DD>-benchmark-check/`，JSON 保存逐欄差異、來源時間與 SHA-256 | 每次查核                   |
| `docs/refresh/<YYYY-MM-DD>.md`                                           | 資料更新審核：匯入現役來源後 `pnpm data:release` 的結果、產品差異與代理抽查結果（§6）                                                                                          | 有匯入或重新物化現役來源時 |

查核發現現役來源有變，才進入匯入與 `pnpm data:release`；只有非現役來源的消息時，寫查核文件即可。

匯入之後要判斷來源有沒有變，一律用 `pnpm data:refresh-diff`，不自行寫比對腳本。它只讀檔案，把工作區的 `data/sources` 與 HEAD 比對，並排除「內容沒變、只是重新擷取」必然造成的差異：Evidence 引用，以及等於該來源 `lastVerifiedAt` 的擷取時間（視為「本次擷取」；保留列的舊時間照原值比對）。`candidates.json`／`costs.json` 依列 ID 與列順序比對，`manifest.json` 與 Evidence 的網址、方法、metadata 比對內容，人工審核的擷取與研究輸入必須逐位元組相同；每次刷新都會重產的 `validation-report.md` 與 `cross-checks.json` 不列入。輸出各來源有差異的檔案與列數。寧可多報：拿不準的差異一律算有變。

- `changed: true`：照常執行 `pnpm data:release`。
- `changed: false`：執行 `pnpm data:discard-refresh` 放棄這次匯入。它把 `data/sources` 與 `data/source-monitoring` 還原到 HEAD，並執行 `pnpm evidence init --no-scan` 讓證據庫登記的目前快照回到這個 checkout（見[證據儲存](EVIDENCE_STORE.md#匯出與-git-工作流程)）；上述比對有任何差異，或這兩個目錄下有已暫存（staged）或未追蹤的檔案時，會拒絕執行。不要只用 `git checkout` 還原：證據庫會停在已放棄的快照上。

無變動時仍要提交當日的查核文件：開分支、提交 `docs/research/` 的兩個檔案、開 PR，CI 通過後合併。

機械驗證通過與使用者核准是兩件事：`complete` 只代表機械檢查通過；抽查結果與是否有重大變更的判定寫在刷新報告，receipt 不記錄。`complete` 加上代理抽查全部相符、且依 §5 判定沒有重大變更時，代理直接提交資料（含 `data/product/current.json`）並推上 GitHub（§6）；有重大變更時，停在審核階段，等使用者明確指示。來源、模型與計分政策的變更需有使用者裁決。

## 1. 安裝

```bash
pnpm install --frozen-lockfile
```

使用 Node.js 24+ 與 pnpm 11+。採集紀錄使用 Node.js 內建 SQLite；首次初始化、查詢、匯出與備份還原見 [證據儲存與操作](EVIDENCE_STORE.md)。

### Linux／WSL 開發環境

使用 Linux 內安裝的 Node.js 與專案指定的 pnpm 11.7.0。在專案根目錄執行 `./start-bench-review.sh`，腳本會依 lockfile 安裝依賴、編譯 `benchmark-data`，再啟動 `http://localhost:4000`；可傳入 port 作為第一個參數。開啟瀏覽器驗收，按 `Ctrl+C` 停止服務。

跨作業系統搬移時，在目標環境重新安裝依賴與產生建置輸出。WSL 專案建議放在 Linux 檔案系統中。來源作業需要的 `artifacts/` 與 `.env.local` 受 Git 忽略：`artifacts/` 用下節的種子包帶過去，`.env.local` 手動搬移且不可放上雲端硬碟（AA API 金鑰用途見 §2）。

### 在另一台裝置接手

新 clone 沒有來源引用的原始檔與證據庫，`pnpm data:release` 會在第一步 `sources` 失敗。依序執行：

```bash
pnpm install --frozen-lockfile
pnpm --filter './packages/*' build   # pnpm evidence 需要 benchmark-data 的 dist/
pnpm evidence seed-import --directory <種子包目錄>
pnpm exec playwright install --with-deps chromium
pnpm data:release
```

種子包由上一台機器的 release 自動匯出（§8）。`seed-import` 先核對每個檔案的 SHA-256 與大小，全部相符才寫入 `artifacts/sha256/`，再執行 `evidence init`；有缺檔或不符時不寫入任何檔案。結果的 `uncovered` 不為空，表示目前 checkout 比種子包新：回原機執行 `pnpm evidence seed-export --directory <目錄>`，等雲端同步完成再匯入。

種子包只含延續每日作業所需的檔案，不含採集歷史、舊快照與 `artifacts/research/`。兩台裝置不可同時做資料更新：換手前，原機先完成提交與匯出。

### 在 git worktree 作業

worktree 沒有受 Git 忽略的 `artifacts/`。建立 worktree 後，在主目錄執行：

```bash
git worktree add <worktree 路徑> -b <分支> origin/main
pnpm worktree:setup <worktree 路徑>
```

命令先在 worktree 安裝依賴並編譯 packages，再從主目錄把 `artifacts/sha256` 與 `artifacts/research` 以硬連結帶入（缺少時證據庫回報 missing blob；符號連結會被證據庫以 `Path escapes root through a symlink` 拒絕），最後執行 `pnpm evidence init --no-scan`，由 worktree 自己的來源快照建立一個小的證據庫。來源命令與 `pnpm data:release` 只需要這些；第一次離線物化沒有快取，會完整解析一次。worktree 與主目錄須在同一個檔案系統；已設定過或 `artifacts/` 是符號連結時命令會停止並說明原因。

來源作業用不到主目錄證據庫的採集歷史，完整檢查它也要數分鐘，所以預設不帶。要在 worktree 查詢舊的 capture 或 snapshot 時才加 `--with-history`（完整備份 `pnpm evidence backup` 一律在主目錄執行，worktree 的證據庫不含歷史）：命令以 SQLite 備份複製 `artifacts/evidence/store-v4.sqlite`（不可硬連結：兩個 checkout 各自的 WAL 會寫壞同一個檔案）。worktree 的程式與主目錄證據庫的 schema 不同時這個選項會拒絕執行，所以 worktree 要從目前的 main 建立。

Linux 瀏覽器測試首次執行前，安裝 Chromium 與系統函式庫；系統套件安裝可能要求 sudo 密碼：

```bash
pnpm exec playwright install --with-deps chromium
```

之後依 §7 先完成 production build，再執行 `pnpm e2e`。

代理的命令環境不一定載入使用者的 shell 設定。`node`、`pnpm` 或 `gh` 找不到時，先在命令開頭加上 `export PATH="$HOME/.local/bin:$PATH"` 再試一次；確認路徑下真的沒有該程式，才可回報未安裝或略過需要它的步驟（例如開 PR）。

## 2. 刷新來源

### 共用擷取安全政策

新增來源時使用 `refresh-utils.ts` 的 `captureArtifact`；需要自訂請求時使用
`safe-network.ts` 的 `acquisitionClient.get`。每個刷新程序共用
`acquisition-policy.ts` 的預算，所有來源套用相同限制：

| 項目                   | 預設上限        |
| ---------------------- | --------------- |
| 單一回應／整次下載量   | 32 MiB／2 GiB   |
| 請求數（含重新導向）   | 1,024           |
| 探索項目／批次並行數   | 512／6          |
| 單次請求／整次刷新時間 | 120 秒／30 分鐘 |
| 每次請求重新導向       | 5 次            |
| ZIP 輸入／項目數       | 32 MiB／1,024   |
| 單一項目／累計解壓縮量 | 16 MiB／64 MiB  |

目的地必須是公開 IP 的 HTTPS 443；DNS 的所有回覆均須通過檢查，連線固定使用
已驗證的 IP，每次重新導向重新檢查。帶有自訂憑證標頭的請求不得跨 origin
重新導向。HTTP 要求 identity encoding，遇到其他編碼會終止擷取；回應串流
即時計算位元組，即使沒有 Content-Length 仍會套用上限。

讀取連線遭 `ECONNRESET` 重設時，同一次 GET 最多重試兩次（包含重新導向的
整條請求鏈）。每次重試重新驗證公開 DNS 目的地，並計入請求次數；已讀取的
位元組不退回下載額度。重試共用原請求截止時間，不重試 HTTP 錯誤、其他網路
錯誤或安全／預算限制錯誤。

ZIP 使用 `safe-archive.ts` 的 `AcquisitionArchive`，同時檢查宣告大小與實際
解壓縮量。探索頁面使用 `mapAcquisitionItems`，在發送請求前限制項目數，並在
回呼內完成解析，只回傳後續需要的結構化資料。Vals 即採用此方式釋放每頁原始
HTML。ESLint 會攔截 adapter 直接使用 fetch 或底層網路／ZIP 套件。

超過限制會中止操作並回報錯誤。若資料規模需要調整，集中修改共用政策並補上
邊界測試；不要在個別網站 adapter 內另設不受控的下載或解壓縮路徑。

Agentic Co 請在 [Scale 榜單](https://labs.scale.com/leaderboard/agentic-co) 計算實際顯示的模型列，包含新增模型。[WebsiteBench](https://website-bench.com/) 以 Overall 表格為準，另核對論文表 2 的成本和表 10 的設定。

[DeepRSI v1.1](https://artificialanalysis.ai/evaluations/deeprsi#deeprsi-leaderboard) 請選取全部模型，待主圖顯示後，在 Chromium 開發者工具的 Console 執行以下程式，把剪貼簿內容存成 UTF-8 的 `chart.json`。下方命令會另抓原始網頁，逐一比對模型名稱與四捨五入後的 Elo，並保存兩份證據。

```js
{
  const section = document.querySelector('#deeprsi-leaderboard');
  const heading = section.querySelector('h3');
  const chart = section.querySelector('.recharts-wrapper');
  const selection = [...section.querySelectorAll('span')]
    .find((span) => /^\d+ of \d+ models$/.test(span.textContent.trim()))
    .textContent.trim();
  const names = [
    ...chart.querySelectorAll('.recharts-xAxis-tick-labels title'),
  ];
  const labels = [...chart.querySelectorAll('.recharts-label-list text')];
  if (!names.length || names.length !== labels.length)
    throw new Error('Headline chart has missing labels');
  copy(
    JSON.stringify(
      {
        observedAt: new Date().toISOString(),
        title: heading.textContent.trim(),
        subtitle: heading.nextElementSibling.textContent.trim(),
        selection,
        rows: names.map((model, i) => ({
          name: model.textContent.trim(),
          elo: Number(labels[i].textContent.trim()),
        })),
      },
      null,
      2,
    ),
  );
}
```

單獨更新 AA-3D v2 可執行 `pnpm --filter @llm-bench/acquisition materialize:artificial-analysis --aa-3d-only`，不呼叫模型 API。核對榜單表格列數、兩組內嵌資料的模型與 Elo，以及固定基準 GPT-6 Luna (Max) 1000。此命令只替換該測試的候選列和證據，沿用上次 AA 整站查核日期，個別擷取時間見證據與驗證報告。完整 AA 刷新也會讀取此榜單。兩種更新都遵循相同的 release 流程。

來源快照與成本使用相同 materializer：

```bash
pnpm --filter @llm-bench/acquisition materialize:artificial-analysis -- --visual-profile-count=<count> --visual-decision-model-count=<count>
pnpm --filter @llm-bench/acquisition materialize:livebench -- --visual-profile-count=<2.0 rows> --visual-v1-profile-count=<1.0 rows>
pnpm --filter @llm-bench/acquisition materialize:deepswe -- --visual-model-count=<count>
pnpm --filter @llm-bench/acquisition materialize:maxxbench -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:scale-swe-atlas -- --visual-row-count=<Overall count>
pnpm --filter @llm-bench/acquisition materialize:scale-rsi-bench -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:scale-ai4sci-bench -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:gdpx -- --visual-model-count=<Models「N of M」的 M>
pnpm --filter @llm-bench/acquisition materialize:frontiercs
pnpm --filter @llm-bench/acquisition materialize:swe-marathon
pnpm --filter @llm-bench/acquisition materialize:scale-agentic-co -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:websitebench -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:aa-deeprsi -- --rendered-chart=/path/to/chart.json
pnpm --filter @llm-bench/acquisition materialize:biobasicsbench
pnpm --filter @llm-bench/acquisition materialize:frontier-code -- --v2-visual-row-count=<Best rows> --v2-visual-all-row-count=<All rows> --v2-visual-top-ten-matched [--v2-hidden-model=<name> ...] [--v1-1-accept-value-changes]
pnpm --filter @llm-bench/acquisition materialize:frontier-swe
pnpm --filter @llm-bench/acquisition materialize:chartography -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:complex-constraints -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:corecraft -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:riemann -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:dayjob-finance -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:dayjob-healthcare -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:dayjob-tax -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:dayjob-law -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:dayjob-accounting -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:cwe-bench -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:terminal-bench -- --visual-model-count=<count>
pnpm --filter @llm-bench/acquisition materialize:gdp-xlsx -- --visual-row-count=<count>
pnpm --filter @llm-bench/acquisition materialize:epoch
pnpm --filter @llm-bench/acquisition materialize:arc-prize
pnpm --filter @llm-bench/acquisition materialize:zapier
pnpm --filter @llm-bench/acquisition materialize:ale
pnpm --filter @llm-bench/acquisition materialize:vals
pnpm --filter @llm-bench/acquisition materialize:effort-reports
```

ComplexConstraints／Riemann-bench 刷新會保留當期榜單移除的既有列及其原始 Evidence，並將新列的明示版本寫入 `benchmarkVersion`。預設以工作區前一份快照為基準；若本次中途物化已覆蓋前一份快照，可加 `--baseline-directory=artifacts/research/<日期>-benchmark-check/import-baseline/sources/<source-id>` 指向本任務匯入前保存的來源目錄。保留列與當期可見列數分開記錄，保留列不算新版重測；方法見 [資料方法](DATA_METHODOLOGY.md#擷取與刷新)。

Zapier（`materialize:zapier`，無畫面列數旗標）自 2026-12-08 從同一路由模組匯入兩個榜：預設「1.5」分頁的 AutomationBench 1.5（`automationbench-1-5`，pass^5）與「1.0 archive」分頁的 1.0.6（`automationbench`）。各榜以最大 rank 等於解析列數核對，兩榜列數各自不得減少；模組沒有 1.5 榜、1.5 版本不是 `1.5.x` 或試跑數不是 5 時刷新失敗。執行後以瀏覽器核對 1.5 分頁「All」的設定數等於 validation report 的 1.5 列數，archive 分頁註記的結果數等於 1.0 列數。方法見 [SPEC §9.7](SPEC.md#97-zapier-automationbench期三2026-08-22-實測)。

Agents' Last Exam（`materialize:ale`，無畫面列數旗標）自 2026-12-31 匯入兩個榜：主榜 v1.5（`agents-last-exam-1-5`，成績內嵌在頁面 bundle）與舊榜 v1.1（`agents-last-exam`，`/leaderboard/v1.1`）。主榜改成其他版本、題數改變，或 bundle 與渲染表格不符時刷新失敗，審核後再改 `ale-v15-materializer.ts`。方法見 [SPEC §9.7](SPEC.md#97-zapier-automationbench期三2026-08-22-實測) 末段。

CWE-bench 以瀏覽器核對 Combined 檢視的列數後傳入 `--visual-row-count`。Terminal-Bench 的表格每個模型只顯示最佳一列，擷取器讀取 flight data 內完整的榜單查詢（含所有 effort），所以傳入的是畫面列數 `--visual-model-count`，與不重複模型數比對。

MaxxBench 先以瀏覽器核對預設榜單可見列數，再傳入 `--visual-row-count`；擷取器會核對可見列、嵌入資料及每次試跑。2026-11-14 起頁面以 `completionData`（cost、output tokens、agent steps 三條通過試跑累積曲線）取代 `trials`：每條曲線須涵蓋恰好 `passed` 次通過試跑、題數等於 `taskCount`、解題數以 1／重複次數遞增；失敗試跑的成本與題目 ID 不再公開，平均成本只能以「通過試跑成本總和 ≤ 平均成本 × attempts」作下界核對，並須與畫面上的兩位小數成本一致。舊 artifact 含 `trials` 時仍使用完整的逐次核對。BioBasicsBench 使用已審閱的官方頁面瀏覽器 DOM／RSC 圖表摘錄，命令只離線物化該摘錄；更新前需重新擷取並審核完整圖表及官方文字表格，保留實際擷取時間，不能把摘錄當成原始 HTTP bytes。

SWE Atlas 刷新先以瀏覽器核對預設 Overall 榜的可見列數，再傳入 `--visual-row-count`。擷取器以完整 HTML 的 Next RSC `overall` 分頁物化 `swe-atlas` v1.1，保留原始百分比分數；QnA、Test Writing、Refactoring 保存於原始 artifact。信賴區間欄位保存在 Evidence metadata 與 provenance，未公布的 confidence level、缺少的下界及未明示的 effort 保持缺值。2026-11-21 起標籤格式為「模型 (harness) 檔位」（例如 `Claude Opus 5.5 (Claude Code) max`）：完整標籤若已精確對到 catalog 就不拆分，否則拆出模型名稱、harness 與檔位，模型名稱只以 catalog 的精確名稱／alias 對應既有身分。

RSI Bench 刷新先以瀏覽器核對 [榜單](https://labs.scale.com/leaderboard/rsi-bench) 的可見列數，再傳入 `--visual-row-count`。擷取器以 Next RSC 的唯一 `entries` 清單物化 `rsi-bench`，標籤同樣拆成模型、harness 與檔位，`confidenceInterval_upper` 保存在 Evidence metadata 與 provenance。方法說明的任務數不是 45、頁面出現 variants，或任一平均分數落在 0–100 以外時，擷取器會停止；這些都需要先審核方法或計分口徑。

AI4Sci-Bench 刷新先以瀏覽器核對 [榜單](https://labs.scale.com/leaderboard/ai4sci) 的可見列數，再傳入 `--visual-row-count`。官網榜單是唯一來源（使用者 2026-12-28 決定），標籤同樣拆成模型、harness 與檔位，不再讀取主辦方 GitHub repository 的圖。榜單拿掉的列不保留。標籤缺少 harness 或已知檔位、方法說明的題數不是 100、分數超出 0–100 或頁面出現 variants 時，擷取器會停止：先確認 Scale 是否改版，再審核。

Vals 的 index 也列出 Community 頁（`/community/<slug>`），`materialize:vals` 會一併擷取，鍵為 `community/<slug>`。Vals 會輪換 index 上的連結：已核可、前一份快照有成績的頁面即使 index 不再連到它，仍以頁面網址照常擷取（2026-12-19 index 把 `community/salesbench` 換成 `community/recruiterbench`，SalesBench 頁面仍在），validation report 的「Approved pages no longer linked from the index」列出這些頁面；頁面真的下架時擷取失敗，不會讓成績無聲消失。另有已連結的頁面計分同一個 benchmark（改名或改版的 slug）時，不保留舊頁。核可的 SalesBench（`community/salesbench`）刷新後以瀏覽器核對 [頁面](https://www.vals.ai/community/salesbench) 表格標題「Systems (N)」等於 validation report 的列數；散點圖的「Showing all models (N)」可能較少，不作為核對依據。

GBENCH 已於 2026-12-23 由使用者決定凍結，線上擷取命令已移除：舊的 Agentic Coding 榜已下架，API 對 `mode=agentic_coding` 回 HTTP 400 `INVALID_MODE`。`data/sources/gbench/` 保留 2026-12-22 的快照並照常計分，不必再列為「已知未解」。每日查核只看 [GBench 2.0](https://gertlabs.com/rankings) 是否開始測 `max` 檔或公布方法文件；出現任一項才提請使用者評估。

GDPx 刷新先以瀏覽器打開 [榜單](https://gdpx.semianalysis.com/)，把 Models 選單「N of M」的 M 傳入 `--visual-model-count`。擷取器自動核對總分；它因版本、權重、夥伴或 reasoning 標籤改變而停止時，先看 [changelog](https://gdpx.semianalysis.com/changelog)，審核後再改 `gdpx-materializer.ts` 的已審核常數。

SWE-Marathon 刷新不需畫面列數：擷取器以逐題試跑核對分數，沒有逐題紀錄的列寫在 validation report。出現「now publishes」錯誤代表主辦方換版，依「benchmark 改版時跟隨新版」規則用新的 benchmark ID 審核後匯入。

FrontierCS 刷新不需畫面列數：擷取器以逐題結果核對每個通過率。頁面不標檔位，validation report 的「Models kept EXCLUDED until their effort is reviewed」列出尚未查明檔位的新模型；依[檔位審核紀錄](analysis/2026-12-23-frontiercs-2-efforts.json)的方法，從[執行資料集](https://huggingface.co/datasets/FrontierCS2/FrontierCS-2-runs)的 README、`candidate_name` 或公開 trace 中主代理請求的 effort 查明後，補進 `frontiercs-materializer.ts` 的 `FRONTIERCS_EFFORTS` 與審核紀錄。

### 來源變更監測

上述線上刷新命令透過 `refresh-with-audit.ts` 接上共用監測：執行前讀取來源快照，來源刷新成功後比較 benchmark、版本、指標、模型及設定覆蓋。`materialize:effort-reports` 與 `materialize:biobasicsbench` 是離線操作。既有排程沿用這些 package 命令即可執行監測；直接呼叫個別 `refresh-*.ts` 不會經過包裝器。

AA、Vals、Surge 另擷取即時官方 benchmark 目錄，比較新增、移除連結及名稱／版本異動。Vals 既有的動態頁面擷取照常運作。其他現役來源目前比較刷新前後的已物化快照；報告的 `scope` 明確標示此範圍，不能據此宣稱已掃描其上游所有新 benchmark。

```bash
pnpm report:source-changes
pnpm report:source-changes -- --sources=artificial-analysis,vals-ai
pnpm report:source-changes -- --offline
pnpm report:source-changes -- --check
```

獨立命令檢查目錄與現有快照，不刷新模型成績。`--offline` 不存取網路、不推進即時目錄基準；`--check` 在本次檢查有待審閱項目時回傳非零狀態，適合排程要求明確回報。一般模式在待審閱項目存在時仍完成報告；擷取或解析失敗一律回傳非零狀態，保留該來源上次成功的監測基準。

輸出為 `data/source-monitoring/REPORT.md`、`current.json` 及 `state/<source-id>.json`；原始目錄回應保存到內容定址 artifact，每次完整報告另留存於 `artifacts/source-monitoring/`。初次執行建立基準，既有未整合項目列入清單，但不冒稱是本次才新增。子集檢查保留其他來源報告及各自檢查時間。

目錄清單區分是否登記擷取，以及 `scored`、`captured-not-scored`、`supported-no-scores`、`unintegrated`、`reviewed-deferred`。`scored` 指來源已有 INCLUDED 候選列，不保證其模型已通過產品的 identity、前沿資格與共同集合條件。版本只採官方目錄明示值；缺失保持 unknown。模型覆蓋使用 canonical ID；設定覆蓋保留來源名稱、effort、thinking、harness、tools、quantization、attempts 與 context window，總數不變的成員流失也會回報。快照摘要另記 `includedRetainedRows`（`observedAt` 早於來源 `lastVerifiedAt` 的 INCLUDED 列，即刷新沿用而非本次重新觀測的列，例如 Surge、FrontierCode 1.1、AA-Briefcase 與 AA CritPt v2 的保留列；離線來源保留原擷取時間的列也計入）；此數增加時回報 `retained-rows-increased`，因此保留讓 `includedRows` 不變時，來源停止公布數值仍會被看見。

`data/mappings/source-monitoring.json` 的 `deferred` 保存明確的暫緩決定與原因；`integrated` 記錄依使用者決定整合的目錄項目（例如 2026-10-28 的 AA Intelligence Index v5 評測），只作為報告的審閱註記，不改變狀態判定，刷新產生成績前仍列為待處理。新 benchmark 的發現不會自動改變維度、來源優先序或計分政策；依使用者決定完成整合及驗證後再採用。暫緩項目若發生目錄版本變動仍會出現在差異報告中。

### 模型發布頁

已接入的逐頁清單、方法差異與重建步驟見 [2026-10-04 採用查核](research/2026-10-04-release-adoption.md)。OpenAI／Anthropic 的 snapshots 與 costs 會處理各自全部已保存發布頁；Google／xAI 使用各自的離線重建器。

#### 主動尋找補充來源

資料收集代理在來源快照、排行榜或官方公告發現新模型、新 checkpoint／別名改指，或現役模型缺少 benchmark／effort／任務成本時，應在同次研究中主動搜尋模型供應商的官方發布頁。搜尋範圍包含模型目錄與來源新出現的模型；以當期前沿集合、已知缺口和新發布模型安排優先序。

從官方公告查到原始推出文章後，沿文內連結查找 model card、system card、技術報告、評測方法與更新公告。也檢查其他供應商新文章中的同模型比較列。用 canonical model、checkpoint、發布日期核對身分，保存原始 URL、語言版本、觀測日期、benchmark／版本、metric、effort、harness、tools、attempts、fallback 與成本單位；未知設定明確保留缺值。

在本次研究／刷新報告中維護候選清單：模型、官方連結、能補充的項目、現有缺口、已讀證據及後續查核條件。依序標示「已定位」「已讀方法」「已完成逐列核對」「已整合」。搜尋摘要與文章比較圖只作發現依據；逐 benchmark 套用 [發布頁採用方法](DATA_METHODOLOGY.md#模型發布頁補充分數)，並檢查官方主辦方重疊列。分數相同只能證明數值一致；執行者與環境需有方法註腳支持。Quality vs. Cost 所需的任務成本須與同模型、同檔位、同版本的分數一起查找和驗證。

候選探索紀錄見 [2026-10-04 模型發布頁研究](research/2026-10-04-model-release-candidates.md)。此步驟由執行資料收集任務的代理完成；來源變更監測命令的實際探索範圍仍以其輸出 `scope` 為準。

OpenAI 頁面以瀏覽器讀取已載入的 DOM／RSC，擷取 `linkId=deepswe` 與 `linkId=automationbench` 的 Vega `data.values`，同時核對圖說的 1.1 與 1.0.6 版本。保存成 `vendor-chart-capture-v1` JSON；格式見 `data/sources/openai-releases/reviewed-capture.json`。每列保留 `model`、`modelLabel`、`effortLabel`、`order`、`score`、`cost`。這是有界、正規化的瀏覽器擷取摘錄，artifact metadata 明確標示，不冒充完整 HTTP bytes。`reviewed-capture-index.json` 為每頁保存實際 `observedAt`，離線重跑保持原始時間。

```bash
pnpm --filter @llm-bench/acquisition materialize:vendor-releases -- --openai-capture-index ../../data/sources/openai-releases/reviewed-capture-index.json
```

命令使用共用安全擷取器取得 Anthropic 原始 HTML 與 Cursor 官方核對頁；解析 FrontierCode Main 與 CursorBench 的內嵌 CSV，再以現有 DeepSWE、Zapier、FrontierCode 官方快照核對。各來源在寫入前必須完成全部檢查，分數不一致即停止；經研究確認需保留的衝突列明確排除。`cross-checks.json` 保存逐列分數、來源與比較結論。新增圖表、版本或模型需要重新審核解析器與核對依據。

`materialize:snapshots` 可由內容定址 artifact 離線重建兩個來源，使用原取得時間並重新執行交叉檢查。接續執行 effort report、§3 的 frontier 生成及產品建置，交付逐集合影響報告；需要分析覆蓋取捨時另產 coverage report。

上述 AA、LiveBench、DeepSWE、Frontier Code 四個命令必須先核對渲染後頁面的可見母體數，並把實測值傳入。Artificial Analysis 的命令會組合 evaluation RSC、`/models` 與現役 profile 的
`/models/<slug>` detail payload；`ARTIFICIAL_ANALYSIS_API_KEY` 僅從 gitignored
`.env.local` 讀取，官方 API 失效時記錄 warning，不阻斷頁面管道。現役 profile 原本只從圖表選單與 evaluation 清單找出；2026-12-19 發現有些模型只出現在每個 `/models/<slug>` 頁內嵌的 `releases` 清單（例如 Command A+、Mistral 5 Nano、Tencent Hy4 Flash，都有 Intelligence Index 卻一列都沒抓到），因此 `releases` 中有數值 Intelligence Index、未刪除且發布日不早於 2025-08-17 的模型，也會抓取其 detail 頁與各檔位頁。沒有 Index 的模型不抓。模型頁連線失敗時自動重試兩次；網站回 404 或 410 只在 validation report 記警告，其他失敗會中止刷新，避免該模型的成績無聲消失（2027-01-01 曾因逾時漏掉 Claude Opus 4.8 全部 13 列）。

AA Decision Index（2026-12-16 起）：同一命令另擷取 `/evaluations/artificial-analysis-decision-index` 與六個組成評測頁，讀取頁面 payload 的 `contestants` 陣列。`--visual-decision-model-count` 是渲染後 Decision Index 頁 Models 選單「N of M models」中的 M（decision model 總數，語言模型不計入）；腳本比對 index 頁 `kind` 為 `decisionModel` 的 contestants 數，不符即停止。每項組成成績取自該評測自己的頁面，並與 index 頁同一欄位逐值核對，結果寫入 validation report 的「Decision Index and decision evaluations」一節（含未解析身分的名稱）。語言模型依名稱與 effort 後綴解析；decision model 只做名稱完全相同的對應，不帶 effort，例如「GPT-6 Luna (Decisions)」不會對到 GPT-6 Luna。未解析的名稱由使用者以官方證據登記，不阻斷匯入。

AA-Briefcase 排行榜與保留：2026-11-14 起 AA 的 model detail payload 只提供 Briefcase Elo（`briefcaseBreakdown.overall`），不再有 `rubricPassRate`。`/evaluations/aa-briefcase` 的 profile 列只有部分帶 `briefcaseBreakdown.rubricPassRate`，完整 rubric 在同頁的排行榜表（`"models":[{id, name, rubricPassRate, releaseDate…}]`），每列只有內部 UUID、沒有 slug。解析器另外擷取這張表（`extractArtificialAnalysisLeaderboardRows`），profile 列沒有 rubric 時，才以 AA 自己的顯示名稱做**完全相同**比對：恰好對到一個已擷取的 profile slug、且雙方都有發布日時日期相同，才採用排行榜的值，`sourceUrl` 與 Evidence 指向該評測頁；同名多個 slug、同一 slug 被列兩次、日期不符或對不到的列一律不採用，也不推論身分。採用、不一致與未對上的數量寫入 validation report 的「AA-Briefcase leaderboard join」一節。排行榜仍沒有值時，依「來源移除欄位時保留既有資料」，刷新會把前一份快照中的 `aa-briefcase` rubric 列原樣帶入（分數、`observedAt`、Evidence 不變，Evidence 記錄一併留在 evidence index），條件是：本次擷取沒有同 ID 的列、同一 profile slug 本次仍是現役 profile（未刪除、在 release-date 範圍內、通過 newest-build 篩選），且本次沒有其他 rubric 列已涵蓋同一 canonical model 與 effort。本次有值一律採本次；AA 已不列出或已篩除的 profile 不保留。2026-12-10 起 `critpt-v2`（Full Set accuracy）也套用同一規則：AA 改版後每個 evaluation 頁只為自己的 benchmark 提供通用的 `score`，其他頁不再附具名欄位 `critptAgentic`，只有 CritPt 頁的 `initialModels` 清單（`slug=critpt-v2`；`critpt-v2-hard` 為 Hard Subset，不讀）仍有 Full Set 成績，未列在該清單的現役 profile 因此沿用前一份快照的列。只適用 `aa-briefcase` 與 `critpt-v2`，其他 AA benchmark 缺值仍保持缺值。預設以工作區前一份快照為基準；若本任務已先跑過一次 AA 而覆蓋快照，加 `--baseline-directory=<匯入前保存的 data/sources/artificial-analysis 目錄>`。本次觀測與保留列數寫入 manifest notes 與 validation report 的「AA-Briefcase rows retained」「CritPt v2 rows retained」兩節；離線重播（`materialize:snapshots`）套用相同保留並重寫這兩節。

Frontier Code 來源有兩個不同的 benchmark：FrontierCode 2.0（`frontier-code-2-0`）
與 FrontierCode 1.1（`frontier-code-1-1`），兩者互不取代。2026-10-27 起主頁
<https://cognition.com/frontiercode> 只渲染 2.0；1.1 只留在舊靜態 JSON 的 `v1_1`，
1.1 部落格文章僅有發布時的 8 個模型圖表，沒有完整榜單。刷新步驟：

1. 開啟渲染後主頁，數 2.0 榜「Best reasoning mode」與「All reasoning levels」兩種
   檢視的列數，並核對可見 Top 10 與頁面 JSON-LD `FrontierCode 2.0 Leaderboard`。
2. 若 2.0 export（`/data/frontier-code-2.0/data.json`）中有頁面未渲染的模型（頁面
   程式的 `hiddenModels`，2026-10-28 為 `Obsidian 3`），逐一以
   `--v2-hidden-model=<name>` 傳入。這些模型不會物化。
3. 執行上方命令。`--v2-visual-row-count` 必須等於 export 扣除隱藏模型後的模型數，
   `--v2-visual-all-row-count` 必須等於其設定數，JSON-LD Top 10 必須與 export
   10/10 一致；任一不符即停止，不寫入快照。
4. 1.1 無法核對渲染頁，改以 `v1_1` export 對照前一份快照：上游移除的列與成本
   原樣保留（沿用原 Evidence，並留在 evidence index）；既有列分數或成本改變時
   停止，人工確認後才加 `--v1-1-accept-value-changes` 重跑。新增、保留與變動
   皆寫入 validation report。

舊旗標 `--visual-row-count`、`--visual-top-ten-matched` 核對的是已不再渲染的 1.1
榜，傳入時命令會直接拒絕。

成本（2026-10-28 使用者裁決：FrontierCode 2.0 取代 1.1 成本圖）：2.0 可見設定的
`main.cost`（頁面方法論：每次 rollout 的平均美元花費，以公開牌價含公開折扣計）寫入
`costs.json`，`AGENT_TASK`／`USD_PER_TASK`、`INCLUDED`，ID 為
`frontier-code:frontier-code-2-0:mean-rollout-cost:<model>-<effort>`；隱藏模型的成本
不寫入。1.1 成本保留原 ID 與數值但標為 `EXCLUDED`（理由為已由 2.0 取代），步驟 4
的數值變動核對仍涵蓋這些成本。成本圖的 Frontier Code 群組只配對
`frontier-code-2-0` 的分數與成本，1.1 成本（含 Anthropic 發布頁的 FrontierCode 1.1
配對）不進入該群組，兩版不會在同一個中位數裡混合。`materialize:snapshots`
走 `rebuildFrontierCodeFromEvidence` 路徑，結果與線上刷新一致。

本次範圍內各站完成後執行 `materialize:effort-reports`；它只替換 validation report 中
標記過的推測區段，保留每站刷新產生的可見母體核對與前後 delta。

同一任務內要重跑某個已刷新過的線上來源時，使用：

```bash
pnpm source:rerun <source-id> [--baseline=<目錄>] [materializer 參數，例如 --visual-row-count=<count>]
```

命令先以本任務匯入前保存的來源目錄取代 `data/sources/<source-id>`，並還原 `data/source-monitoring/state/<source-id>.json`（基準旁有 `source-monitoring/state/<source-id>.json` 時用它，否則用 HEAD 的版本；HEAD 也沒有時刪除），再執行該來源的 `materialize:*`（含來源變更監測），最後執行 `materialize:effort-reports` 寫回重跑時被拿掉的 C6 區段。直接重跑 materializer 時，監測比較的是第一次與第二次刷新，第一次已遺失的列不會出現在報告中。基準預設取 `artifacts/research/` 下當天最新、含該來源的 `import-baseline/`（`data/sources/<source-id>` 或 `sources/<source-id>`）；不是當天保存的基準要以 `--baseline` 明確指定。一個命令寫入多個來源（例如 `materialize:vendor-releases`）時，這些來源都會還原基準後重跑。

Chartography 先核對主榜的渲染列數，再傳入 `--visual-row-count=<count>`。解析器限定主榜區塊，逐列比對 `data-score` 與文字百分比；相關評測卡片及另一份成本圖資料不屬於該主榜快照。來源 HTML 保存於 artifact store，可由 `materialize:snapshots` 離線重建。

FrontierSWE V2 擷取官方頁面的完整 `entries.abs.mean`，以 coverage matrix 的模型／harness 清單確認母體，並核對伺服器渲染榜單的 mean@5 分數。`frontier-swe-v2` 在 benchmark mapping 設定 `comparisonOnly: true`，僅用於手動 profiles 的共同 benchmark 比較。重產預設集合時會套用此範圍設定。

LiveBench 需核對兩個畫面：`--visual-profile-count` 是 2.0 主榜（`https://livebench.ai/#/`）的渲染列數；`--visual-v1-profile-count` 是 1.0 歷史 release 頁（`#/release/2026-06-25`）啟用 Include finetunes 後的列數。1.0 匯出仍保留兩個已不在畫面的 bare slugs：`deepseek-v4-flash`、`deepseek-v4-pro`；腳本僅精確扣除這兩筆再比對可見數，不能用前綴排除仍可見的 Vision Exp。原始匯出列仍保留。若來源改變此關係，重新查核畫面與匯出，不調整人工數字以繞過檢查。2.0 與 1.0 的處理規則見 [SPEC §9.1](SPEC.md#91-livebench)。

2026-09-23 起亦核對來源 bundle 明示的 variants 分組：同組有多個 CSV 檔位時，主表只顯示一列，核對數量按分組折算，候選成績與成本仍各自保留。

Epoch 同時支援歷史 `epoch_capabilities_index.csv` 與目前 `epoch_capabilities_index/eci_scores.csv`；目前格式必須有 `model_metadata.csv` 對照 direct benchmark run version。family-level ECI 的日期是模型日期，不是檔位或 benchmark 版本；未宣告版本保存 null，綜合指數保持 EXCLUDED。

EBR-bench (before practice) 沒有 export 檔，`materialize:epoch` 直接從同次擷取的 `benchmarks.csv` 物化該 task（`EPOCH_LIVE_TASKS`）。同一 model version 有兩筆時刷新會失敗（錯誤訊息寫出 task 與 model version），要先確認 Epoch 是否重跑。task 沒有任何有分數的列（通常是改名或下架）時不會失敗：依「來源移除 benchmark 時保留既有資料」，前一份快照的該 benchmark 列原樣保留（ID、分數、`observedAt`、Evidence 不變，Evidence 記錄留在 evidence index；只依目前目錄重新解析 canonical model 與 profile ID），其他 Epoch benchmark 照常刷新；validation report 寫出 WARNING、manifest notes 記錄保留列數，需確認 Epoch 是否改名。validation report 的 live-only task 表另列出與前一份快照相比的列數，以及本次不再出現而被移除的 model version（只揭露、不阻擋）。離線重建（`materialize:snapshots`）以已存快照為基準套用同一規則。

刷新完成後逐站檢查：

- artifact 是來源回傳的真實 bytes，SHA-256 與 byte length 相符。
- SourceManifest 的 URL、角色、方法、時間與 `FULL`／`PARTIAL_SOURCE` 正確。
- Evidence locator 可指回原始欄位。
- Candidate／CostRecord 的 evidenceIds 全部存在。
- 官方母體、分頁或人眼可見列數與取得列數已對照。
- 結構化資料與畫面衝突已揭露，沒有模糊 identity 猜測。

來源刷新失敗時，refresh 腳本在通過檢查前不寫入，該來源保留上一份快照；既有 `current.json` 不受影響。依失敗原因處理：

- **上游與 adapter 不符**（版面改版、母體或列數互相矛盾等公開資料問題），且已確認不是本專案程式錯誤：可以沿用該來源的舊快照，繼續其他來源與 `pnpm data:release`。刷新報告的「已知未解」必須寫明失敗命令、錯誤訊息、上游證據與沿用快照的日期。若要放寬 adapter 的採用規則，屬於來源採用規則的變更，交使用者決定。
- **其他失敗**（網路、權限、預算限制、本專案程式錯誤、證據庫驗證失敗）：先排除再繼續，不得以舊快照帶過。

`pnpm data:release` 的 `sources` 步驟會再核對每個現役來源的快照與 artifact 一致，半寫入的快照不會通過。

## 3. 重產集合與建立目前版本

正式流程依 [前沿政策](FRONTIER_POLICY.md) 從已保存快照依同版 AA Intelligence Index 排名，取最多前二十個具備至少 2 個獨立組織成績的合格模型作為窗口，對前 2～10 名各自求共同合格測試，並為每個 N（2～窗口大小）從整個窗口挑出共同合格測試最多的 N 個模型及其合格 effort。每組 cohort 保存模型、所用 profiles、benchmark 與逐列 evidence，另依同一快照的 AA Decision Index 取最多前十個已登記、有 AA decision 成績的模型（不要求 2 個獨立組織），對前 2～N 名各自求共同合格測試，到第一個沒有共同測試的 N 為止（[前沿政策](FRONTIER_POLICY.md#decision-集合)）。產品以這些 cohorts 建立 presets，ID 為 `aa-top-N`、`coverage-N` 與 `decision-N`；實際預設集合記錄在 `defaultPresetId`。

前沿集合的模型數範圍 2～10、測試覆蓋最佳化集合 2～窗口大小（最多 20），以及預設從 8 開始延伸，是目前核准設定；2026-10-04 基準資料的預設集合含 17 項共同測試，是快照與品質政策計算的結果。後續依本次輸入重算，報告實際增減及 evidence，不把 17 當成固定門檻。

### 輸入與命令的寫入範圍

從 repository 根目錄執行下列命令。正式流程讀取 `data/mappings/` 的 `sources.json`、`models.json`、`profile-policy.json`、`frontier-identities.json`、`identity-review.json`、`benchmarks-v2.json`、`benchmark-quality-v2.json`，以及白名單來源目錄中的 `candidates.json`。擷取端的檔位推測報告、Vals 驗證報告與離線物化也使用 `benchmarks-v2.json`。五維舊版的 `benchmarks.json`、`frontier.json`、`display-set-policy.json`、`display-set.json` 與使用它們的覆蓋最佳化分析工具已於 2026-11-15 移除（[已捨棄項目](REFACTOR_DISCARD_LIST.md)）。

| 命令                              | 用途與輸出                                                                                                                                                                                                                                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm data:generate-frontier-set` | 讀取上述快照與 mapping，成功時寫入 `data/derived/frontier-set.json` 及 `frontier-selection-audit.json`。                                                                                                                                                                            |
| `pnpm data:build-current`         | 另讀各來源 `manifest.json`，有 `costs.json` 時讀取成本及 `evidence-index.json` 並檢查成本 evidence 參照。在記憶體中重算 frontier 集合，由 `artifact.cohorts` 建立並驗證 `displaySet`，計算產品並驗證 schema 與內容 hash；全部成功後寫入集合、audit 與 `data/product/current.json`。 |
| `pnpm data:verify-fresh`          | 不寫入任何檔案，以已提交（工作區）`current.json` 的 `generatedAt` 在記憶體中重算 frontier 集合、audit 與產品，三者任何一項與工作區檔案不同即失敗。                                                                                                                                  |
| `pnpm data:release`               | 串聯完整發布驗證管線（`sources` → `evidence` → `frontier` → `product` → `fresh` → `tests` → `site` → `e2e`），將執行紀錄、基線副本與差異報告寫入 `artifacts/releases/<run-id>/`，並更新 `artifacts/releases/latest.json`。                                                          |

`data:build-current` 的 `displaySet` 只存在記憶體中，集合內容保存在產品的 `presets`。它會重新產生 frontier，不能只憑上一次 `selected` audit 宣告本次成功。實作依據為 [frontier 生成器](../packages/benchmark-data/src/generate-frontier-set.ts)、[workspace builder](../packages/benchmark-data/src/workspace.ts)、[產品 CLI](../packages/benchmark-data/src/cli.ts) 與 [資料發布腳本](../scripts/data-release.mjs)。

### 必要操作順序

1. **保存比較基準。** 記錄 `git rev-parse HEAD`、`git status --short`、工作目錄及來源日期。`pnpm data:release` 會在執行開始時將當下的 `current.json`、frontier 集合、audit 與 mapping 自動複製到 `artifacts/releases/<run-id>/baseline/`；但**匯入來源之前的基準仍需在匯入前自行保存**（因為 `data:release` 是在匯入來源之後才執行，若中途重跑或分批匯入，`baseline/` 只會反映該次 `data:release` 啟動前的狀態）。既有未提交輸入也要保存；只記 commit 無法還原它們。
2. **確認輸入。** 完成 §2 的來源快照匯入／重新物化，核對上述 mapping 及核准政策。缺檔、schema 錯誤、identity 未解析或政策不符時先停止，保留現有產品並交付錯誤證據。
3. **執行 `pnpm data:release`。** 由腳本（`scripts/data-release.mjs`）依序自動執行下列步驟，任一步驟失敗即停止：
   - `sources`：核對作用中來源的 `candidates.json`／`costs.json` 引用的 Evidence 都存在，且每個 artifact 檔的 SHA-256 與 `byteLength` 相符。
   - `evidence`：執行 `pnpm evidence verify` 驗證證據庫完整性。只重新檢查上次通過後有變動的 blob 與 snapshot，每 7 天自動完整檢查一次（見 [EVIDENCE_STORE](EVIDENCE_STORE.md)）。
   - `frontier`：執行 `pnpm data:generate-frontier-set`，並要求 `frontier-selection-audit.json` 最外層 `status` 為 `selected`。
   - `product`：執行 `pnpm data:build-current` 重建 `data/product/current.json`，並再次檢查 audit 狀態為 `selected`。
   - `fresh`：執行 `pnpm data:verify-fresh`，確認工作區的 frontier 集合、audit 與 `current.json` 可由目前輸入完全重現。
   - `tests`：執行 `pnpm test`。單元測試與 e2e 不寫死當期資料值，純資料刷新不應需要修改測試；若測試只因資料變動而失敗，視為測試設計缺陷，見[測試原則](#測試原則)。
   - `site`：執行 `pnpm --filter @llm-bench/bench build`，並確認靜態匯出 `apps/bench/out/index.html` 顯示新的 `versionId`。
   - `e2e`：執行 `pnpm e2e`，驗證靜態建置成果。Playwright 每次都自行啟動靜態伺服器、不沿用既有的；23910 埠已被占用時直接失敗。這台主機的 Windows 動態埠範圍是 1024–14999，WSL2 mirrored 網路與 Windows 共用埠，所以 e2e 埠要避開這個範圍與 Linux 的動態埠（32768 起）。

```bash
pnpm data:release
```

每次執行都會寫入 `artifacts/releases/<run-id>/`（且 `artifacts/releases/latest.json` 指向最近一次）：

- `receipt.json`：記錄狀態（`complete`／`failed`）、各步驟退出碼與耗時、新舊 `versionId`、`inputs`／`outputs`／`implementation` 三組摘要與靜態匯出摘要（`exportDigest`）。
- `report.md`：自動產出與 **HEAD 已提交的 `current.json`** 相比的差異（HEAD 沒有該檔時才改用執行前的工作區檔案），所以前一次失敗的 release 即使已改寫工作區產品，也不會讓差異消失。內容包含計數、來源快照、合格前沿模型與被資格規則略過的模型、各集合的 benchmark 增減與模型進出／名次／Overall 變化，以及進入預設集合的 effort 推測。
- `baseline/`：執行前的 `current.json`、frontier、audit 與 mapping 副本。
- `logs/`：各步驟的完整輸出 log。

`tests` 與 `e2e` 有逐項逾時，主機被其他專案占滿時會因此失敗，整個 release 得重跑。所以這兩步開始前，若一分鐘平均負載高於核心數的 1.5 倍，會先等負載下降，最多 15 分鐘，之後照常執行；等待時間記在 receipt 該步驟的 `waitedMs`。

同時只能執行一個 release（有 lock 機制）；執行期間輸入或程式若被改動，release 會直接判定失敗。原本在建置前手動審閱 frontier 的步驟，改由 `data:release` 自動檢查 audit 狀態，人工審閱則集中於事後的刷新報告。

4. **交付審查。** 確認 `pnpm data:release` 退出碼為 0 且 `receipt.json` 的 `status` 為 `complete` 後，依 `report.md` 與 §5–6 撰寫 `docs/refresh/<YYYY-MM-DD>.md` 刷新審核報告，保存來源版本、政策、audit、逐集合差異、驗證證據及代理抽查結果，再依 §6 提交；有重大變更時改交由使用者審核。

### 停止條件與保存

判定是否繼續以 audit 最外層 `status` 為準：`selected` 表示本次排名及共同集合已通過生成器檢查，`needs-review` 表示停止並處理問題。內層 `gapAudit` 僅保存斷層計算供參考，其 `needs-review` 不會單獨阻擋目前固定前 2～10 名的政策。

AA 版本不可比較、前十名或合格前沿窗口內有未解析身分、合格模型不足十個、樣本不足或無法產生共同合格測試時，生成器寫入 `needs-review` audit 並回傳非零狀態（`pnpm data:release` 會在 `frontier` 或 `product` 步驟失敗並寫入 `status: "failed"` 的 receipt），保留原成功的 `frontier-set.json`。較早的讀檔／schema 錯誤可能尚未寫入新 audit，因此既有 `selected` 不能抵銷本次命令失敗。停止產品建立，保存 receipt、命令、退出碼、錯誤及本次 audit，先排除資料／實作問題；仍需政策裁決時交付具體證據。

**未對應身分的審核帳（`data/mappings/identity-review.json`）。** AA Intelligence Index 上每個解析不到 catalog 模型的名稱（套用 `frontier-identities.json` 之後），都必須在這份帳上有一筆以完全相同 `rawName` 記錄的決定，否則生成器寫入 `needs-review`，`frontier` 步驟失敗。這條檢查涵蓋整個 AA Index 母體，不只前沿窗口；沒有 AA Index 列的模型不在範圍內，靠每日查核發現。它與前十名、前沿窗口的未解析身分檢查各自獨立：標為 `not-tracked` 的名稱若分數進入前沿窗口，仍會被後者擋下。模型沒登記就不會出現在網頁的模型清單，即使它在多個來源都有成績（2026-11-24 發現 Claude Haiku 5.5 發布後七週都沒登記，就是這個原因）。處理方式：

- **登記**：有官方證據時，在 `models.json` 新增模型與精確 alias，執行 `pnpm data:materialize-snapshots`、`pnpm --filter @llm-bench/acquisition rematerialize:vals`、`pnpm --filter @llm-bench/acquisition materialize:effort-reports` 離線重建來源，並刪除帳上該名稱的條目（名稱已能解析卻仍留在帳上，會以 `reviewed-name-resolves` 失敗）。重建後用 `pnpm data:refresh-diff` 確認差異只有該模型的列；只有列順序或 manifest 網址順序改變的檔案還原成 HEAD。
- **`awaiting-evidence`**：還沒查到官方證據時暫列，`reviewedOn` 填第一次暫列的日期，之後不可改日期延期。AA 列 `observedAt` 的日期晚於 `reviewedOn` 加 14 天（例如 11-24 暫列，12-08 的擷取仍可通過，12-09 起失敗）就以 `awaiting-evidence-expired` 失敗，到期時只能登記或改為 `not-tracked`；期限以來源擷取時間計算，不看系統時鐘，`data:verify-fresh` 仍可重現。
- **`not-tracked`**：依證據判定不登記，例如廠商的「模型設定」（基礎模型加工具）、已被正式版取代的 preview。`reason` 寫明依據，不會到期。

決定由代理依證據做出並寫進刷新報告，不需等使用者裁決。

`data:build-current` 先完成全部計算再寫檔：產品計算或驗證失敗時，集合、audit 與 `current.json` 都不會被改寫；frontier 需要審核時只寫入 `needs-review` audit。三個檔案仍是依序寫入，寫檔途中遇到 I/O 失敗須比對 `baseline/` 與保存基準確認各檔案狀態。生成命令會覆寫工作區集合／audit；匯入前的獨立基準副本、`artifacts/releases/<run-id>/baseline/` 及 Git 中已保存的歷史版本必須保留，不以新結果覆蓋歷史審核證據。

依政策重算 presets 時，模型數範圍、預設模型數、identity、來源約束、分類、品質及計分規則都須沿用核准設定。不得以放寬門檻讓失敗流程通過。

`current.json` 是單一可變工作區輸出；`receipt.json` 為 `complete` 只代表機械驗證通過，還要完成代理抽查與 §5 判斷才可提交。CLI 使用執行當時的時間作為 `generatedAt`。固定資料、設定與 `generatedAt` 才會產生相同內容與 `versionId`；僅時間戳造成的 hash 改變不代表來源已刷新。

## 4. 開發與建置

```bash
pnpm --filter @llm-bench/bench dev
pnpm --filter @llm-bench/bench build
```

Dashboard 建置固定讀取 `data/product/current.json`，不讀取來源、artifact、網路或資料庫。**頁尾顯示完整 `versionId`**（見 `apps/bench/components/dashboard.tsx`），核對時請以頁尾為準。目前資料沒有預覽通道，也不產生 noindex metadata。

## 5. 代理驗證與異動判斷

Agent 必須先完成所有可由 repository、artifact 或公開來源裁決的審核，不把機械檢查交給人工。

### 版本完整性

- `current.json` 的 schema、deterministic bytes 與內容 hash 一致。
- 重新建立結果的 `versionId` 與審核材料一致。
- ProductVersion 可在無網路、artifact、DB 或 Docker 時建置。

### 資料與計分

- 來源角色、時效、母體列數與 `FULL`／`PARTIAL_SOURCE` 敘述正確。
- canonical identity、alias 與 effort 歸屬可由證據支持。
- Harness、tools、attempt、thinking、context 沒有拆成 Product Profile。
- Included Benchmark 皆有主要維度映射；Excluded 不計分。
- 缺值不是零，Composite index 未重複投入能力維度。
- AA preset 使用該 cohort 的代表 profiles，每個 profile 自身持有全部共同合格 benchmark 的 INCLUDED、非 null 分數。

### UI

- 核對目前選定 profiles 的共同合格測試與有效維度；沒有測試的維度不顯示欄位或雷達軸，沒有共同合格測試時不給 Overall 或排名。
- 切換模型數、模型或 effort 後，依 [計分方法](SCORING_METHODOLOGY.md) 重新求共同測試並套用品質政策，確認表格、雷達與 Evidence 同步；預設、清空及五軸／六軸切換均需驗證。
- Leaderboard／Evidence 排序與 Included／Excluded 出處正確。
- 桌面、行動、鍵盤與無障礙檢查通過。

### 更新前後影響

先在相同 benchmark 集合、相同模型與 effort 下比較新舊資料，再比較本次重產集合的最終展示，將資料變化與集合變化分開說明。比較涵蓋預設集合與其他可選集合；集合 ID 相同也要核對實際 benchmark 組成。

來源 delta 以上一次實際物化結果為基準；讀取上一份差異報告時取 `Refreshed` 欄，不能沿用其 `Previous` 欄。預設畫面比較使用各 cohort 的代表 profiles 及共同合格測試，依有效維度重算分數與名次；手動選取則記錄實際模型及 effort，產品中所有非 null Overall 列不等於當次主榜模型。

- 列出模型新進、退出與缺格原因，並檢查代表 profile／effort 是否改變。
- 列出既有模型的舊／新有效維度與 Overall、分數差、舊／新排名及名次差；區分新模型加入造成的名次平移與既有模型相對順序改變。
- 列出集合的 benchmark／來源增減、模型數選項及預設集合變化。
- 區分來源數值更新、來源 benchmark／指數版本切換、集合組成改變、identity／effort 修正的影響；結論需指回具體證據。
- AA Intelligence Index 不直接投入能力維度 Overall，但可能影響外部指標、進階成本圖或 Frontier 選模。換版時逐一查證實際受影響的視圖及底層 benchmark，不把指數變動直接當成主榜分數變動。

### 離線審查排行榜

安裝依賴後，在專案根目錄指定兩個本機已有的 Git 版本。命令只讀兩個 commit 中的 `data/product/current.json`、`data/mappings/benchmarks-v2.json` 和 `data/mappings/benchmark-quality-v2.json`。工作樹的未提交資料不會進入比較。預設輸出可直接貼到 PR 的 Markdown，使用 `--silent` 可避免 pnpm 訊息混入報告。

```bash
pnpm --silent report:rankings 01f43e6d ea53dad5
pnpm --silent report:rankings 31f23925 46ebc562 --preset coverage-18
pnpm --silent report:rankings 31f23925 46ebc562 --json > ranking-review.json
```

總表逐一對照兩版 preset ID 的聯集，列出新增或消失的組合。預設詳表跟隨兩版實際首頁，即使 `defaultPresetId` 改變也會另外比較。`--preset <id>` 只查該 ID。量測異動以「組合、模型、測試」計數，同一筆證據可用於多組。僅更新證據參照的格子另計。AA 指數的版本、窗口順序與代表檔位供檢查選模，沒有計入 Overall。Coverage 可用非代表檔位，窗口順序本身無法解釋最佳化選擇。

**從證據重算。** 先檢查 canonical JSON、內容 hash、schema 與該版品質政策。用 `comparisonEvidenceIds` 找出採用的公開證據，依各組實際 profiles 重建共同合格測試，逐列核對計分結果 ID、維度、測試數、總分與名次。只認相同 canonical model ID。配對時須能在新版找到舊 profile 的相同模型與檔位。固定測試限兩組實際共同計分且在各步都有相同主要維度、metric、單位與方向者。反覆套用兩版品質上限，直到兩邊都合格。

**讀懂四步差額。** 名次與分數均為後減前，名次差為正表示往後移。每步重算全部配對模型的分數和相對名次。

| 步驟     | 固定條件與改變                           | JSON 欄位  |
| -------- | ---------------------------------------- | ---------- |
| 縮至共同 | 舊資料、舊檔位，從舊榜測試縮至可比交集   | `restrict` |
| 成績     | 固定模型、舊檔位與交集，只換成新版量測   | `revise`   |
| 強度     | 在新版的同一交集換成各模型實際採用的檔位 | `effort`   |
| 擴至新版 | 新資料、新檔位，改用新榜完整測試         | `expand`   |

第一與第四步都包括保留測試重新配權。名次另拆為舊榜移除退榜者、留榜者相對移動、新榜加入進榜者。同分依 profile ID 排序，與讀者介面只計算嚴格勝負翻轉有別。進出榜導致的測試改變已反映在測試步驟，不重複計分。

**核對完整精度。** `--json` 的 `presets[]` 與 `defaultTransition` 包含兩個端點和 `comparison.fixed` 下的 `before`、`after`、`afterEffort`。逐項用 `rows[].cells[].resultIds` 查頂層舊版或新版的 `evidence[id]`，同 ID 在兩版可能有不同的數值。後兩步的量測都查新版。將同測試的 normalized score 取平均，再乘 `tests[].share` 得到 `points`，加總即可核對 Overall。證據包含來源、原值、版本、定位與 evidence ID。`continuing[]` 的 `basisEffects`、`revisions`、`effortChanges` 對應四步配分。`passed`、`passedBy` 記錄相對次序改變的對手。`entered`、`exited` 含另一版的檔位與缺格檢查。

**辨別證據更新。** 固定測試與檔位後，若分數及量測條件相同，結果 ID 改變的格子列在 `resultIdChanges`，僅有其他證據參照變化的格子列在 `provenanceChanges`。證據參照包含證據 ID、定位、擷取方法與 LiveBench 成績 CSV 的數字型 `?v=`。擷取時間可查兩版證據。LiveBench 仍以 CSV 路徑區分發布版本，其他 URL 變化會列為量測條件異動。同一格若也有分數或量測條件異動，`revisions[].flags` 同時保留證據參照的變化。

**歸因限制。** 四步是指定順序下的分解，順序改變時各步數值可能不同。若來源、版本、量尺或設定改變，請一併查 `flags`、`attribution` 和 `excludedTests`。換檔可能同時更換量測環境，來源未標版本時也無法確認量測是否同版。原檔位無法配對或無共同測試時不補值。`unresolved` 保留未拆解的分差與留榜名次差，包含配對者與未配對者的相對移動。差額為零僅表示算術閉合。

支援具備可稽核 profiles、採用結果 ID、品質政策及對應映射的 v5 與後期 v4 AA 產品。缺少 Git 物件、無法辨識的早期格式或端點核對失敗時，以非零狀態結束。產品只足以核對採用結果，無法獨立重做原始來源的衝突裁決、驗證私有原始檔或裁決重大變更。資料刷新仍依發布與抽查程序。

### 繼續與交接

| 判斷                                             | 代理動作                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------ |
| 新模型尚未滿足門檻，或補齊資料後正常進榜         | 完成整個流程，報告展示與缺格結果                                               |
| 正常或輕微、可解釋的分數／排名／集合變化         | 繼續完成，在完成報告提醒並列出差異                                             |
| 計分口徑改變造成既有模型明顯重排，或異動無法解釋 | 完成可驗證的重建、展示驗證與具體差異報告後，停在審核階段，由使用者決定是否接受 |
| 資料驗證失敗，或核准政策無法產生合法產品         | 排除可修復問題；仍失敗時交付阻礙與證據，不把失敗產物宣告為可部署               |

「明顯」由代理結合受影響模型比例、名次位移、領先群相對順序、分差與版本可比性判斷，寫出具體理由；不自行發明固定數值閾值。排名輕微交換、近分模型互換或新模型正常入榜，本身不構成中途中斷理由。

只有以下問題交給人工：公開證據互相衝突且無法由版本或配置裁決；來源未公開必要資訊而無法不靠猜測判定；以及是否接受已揭露的殘餘產品風險。

任何修正都要重新生成新的 ProductVersion，不能直接改寫內容 hash。

任務中斷後接續（模型連線中斷、逾時或換代理接手）時，先確認現況再往下做：`git status --short` 看來源快照是否已匯入一半，`artifacts/releases/latest.json` 看上一次 release 的狀態，並以 `pnpm data:refresh-diff` 重新取得來源差異，不沿用中斷前記得的結論。刷新是被強制結束時，在修改 `data/sources`、`git pull` 或切換分支之前先執行 `pnpm evidence recover`，它會恢復刷新前的檔案；檔案已經改過，或擷取腳本寫到一半時，它會停下並列出檔案，依 [證據儲存](EVIDENCE_STORE.md#備份還原與中斷恢復) 選擇保留或恢復。

## 6. 提交與部署

每次資料更新在完成 §2–5 後，依下列程序交付：

1. 刷新來源、依政策重產集合並執行 `pnpm data:build-current` 後，`data/product/current.json` 會以變更狀態留在工作目錄，完成以下報告與抽查前不得提交。
2. 產出 `docs/refresh/<YYYY-MM-DD>.md` 刷新審核報告（格式參考最近一份報告，例如 [2026-10-23.md](refresh/2026-10-23.md)），內容必須涵蓋：
   - **舊／新 `versionId`**，以及模型數、排行榜列數、evidence 筆數、成本筆數各自的增減。
   - **主畫面的進出**：本次新進、退出主畫面的模型，各附原因（缺哪一格／補上哪一格）。
   - **§5 的完整差異與判斷依據**：主文摘要分數／名次變動最大者，附逐模型、逐集合對照；明確標示需使用者決定的事項。
   - 來源新舊快照與 benchmark／指數版本、資料日期、政策與集合組成；記錄來源查核、集合生成、產品重建及 UI 驗證各步驟結果。
   - **檔位推測揭露表（強制）**：本次有哪些 profile 的 effort 是推測出來的，依規格 §4.5 逐筆列出推測依據來源與依據列。缺這一項的報告不算完成。
   - 已知未解：擷取失敗、來源改版、無法解析的名稱。
   - 代理抽查結果。抽查由**未參與本次匯入的另一個代理**執行，直接打開來源網站，與我們存的值逐筆比對。取樣依風險排序：本次新進主畫面的模型（每個至少一筆）→ 分數變動最大的幾筆 → 檔位為推測而非來源標示的 profile → 每個來源至少一筆。每一筆記錄以下欄位：

     | 欄位     | 要求                                                         |
     | -------- | ------------------------------------------------------------ |
     | 網址     | 可直接點開的頁面，落在該數字所在的那一頁                     |
     | 頁面位置 | 該頁上的區塊或表格名稱，以及**網站上顯示的那個模型名稱字串** |
     | 欄位     | 網站上該欄的顯示名稱                                         |
     | 期望值   | 我們存的值，四捨五入到與網站相同的位數                       |
     | 觀察值   | 抽查代理在網站上看到的值與查看時間                           |
     | 結果     | 相符／不符                                                   |

     任一筆不符時，先查明原因並修正，重跑 `pnpm data:release` 後重新抽查；屬於來源本身更新或無法裁決的差異，寫入「已知未解」並說明。抽查未完成或仍有未解釋的不符，報告不算完成。

   - 驗證畫面的完整 `versionId`，與本次產品及報告一致。
3. 依 §5 判斷有沒有**重大變更**：需停在審核階段的明顯重排或無法解釋的異動、需使用者裁決的來源與計分政策，以及待接受的殘餘風險。報告須寫明判斷結果與依據。
4. **沒有重大變更**：代理開分支，逐一加入 `data/product/current.json` 與相關輸入、報告檔案後提交，推上 GitHub 開 PR，並以 `gh pr merge <PR> --auto --merge` 設定自動合併；CI 通過後由 GitHub 合併到 `main`。不需等使用者審核。
5. **有重大變更**：只向使用者列出需決定的事項，常規分數更新與代理抽查結果只寫在報告中，不要求使用者逐筆核對。使用者明確指示後，才依第 4 步提交、推送與合併。
6. 部署由合併到 `main` 的 Git commit 決定；部署前核對建置顯示的 `versionId` 等於報告記錄的值。

**合併規則與部署**：`main` 有分支保護，PR 必須通過 CI 的 `Static data and Dashboard`，且分支要與 `main` 同步；落後時執行 `gh pr update-branch <PR>`，CI 會重跑，通過後自動合併。管理員仍可直接推送 `main`（前端小修）。合併後，`main` 的 CI 先找該 PR 最後一次通過的 CI run：若那次建置的 Git tree 與合併結果完全相同，就直接部署它已驗證的 Pages artifact，不重跑檢查；直接推送、PR 建置已過保存期（7 天）或 tree 不同時，才跑完整檢查。

若需要 rollback，請對包含資料的 Git commit 執行 `git revert`，再以還原後的工作樹重新建置與部署。不要新增版本切換指令，也不要重抓來源或重算未變更的資料。

## 7. 驗證與報告命令

### 基準驗證清單

**順序不可調換**：`pnpm e2e` 的 `webServer` 以 `scripts/serve-static.mjs` 服務靜態匯出產物 `apps/bench/out`，因此必須排在 production build 之後。乾淨 checkout 下先跑 e2e 會因缺少該目錄而失敗。

Linux 若缺少 Chromium 所需的系統函式庫，請將下方的瀏覽器安裝命令改為 `pnpm exec playwright install --with-deps chromium`，可能需要 sudo 權限。

```bash
pnpm install --frozen-lockfile
pnpm format        # prettier --check，只檢查不自動修改
pnpm lint          # eslint 語法與型別規則檢查
pnpm typecheck     # turbo 跨套件型別檢查
pnpm test          # Node.js 腳本測試與各套件的 Vitest 測試
pnpm data:verify-fresh  # 不寫入檔案，以已提交的 generatedAt 重算 frontier、audit 與產品並比對工作區檔案
pnpm --filter @llm-bench/bench build  # Next.js 靜態生產建置
pnpm exec playwright install chromium  # 首次執行或更新 Playwright 後需要
pnpm e2e           # playwright 端對端測試（必須排在 build 之後）
pnpm audit --audit-level high  # CI 的相依套件公告門檻
```

若 `pnpm format` 回報排版問題，可另行執行 `pnpm format:write`。此命令會改寫檔案，請檢查差異後再提交。

### Release Receipt、Stop Hook 與 CI 檢查分工

資料更新的可重現性與完整性由三層機制共同把關，各自分工如下：

- **Release Receipt（`artifacts/releases/<run-id>/receipt.json` 與 `latest.json`）**：`pnpm data:release` 的本機執行憑證，記錄 `status`（`complete`／`failed`）、各步驟退出碼與耗時、新舊 `versionId`，以及 `inputs`、`outputs`、`implementation` 與靜態匯出的雜湊摘要。若執行期間輸入或程式被改動，release 會直接判定失敗。
- **Claude Code Stop Hook（`.claude/settings.json` → `scripts/agent-stop-gate.mjs`）**：本機代理提醒機制。當工作區改動了產品會讀取的來源快照、mapping、產品輸出或 `packages/benchmark-data/src/`，卻沒有與目前檔案雜湊相符的 receipt 時，會阻止代理結束回合。若 receipt 為 `failed` 則放行，讓代理能如實向使用者交付失敗原因；連續第二次阻擋時也會改為放行並提示使用者，避免無限迴圈。手動檢查可直接執行 `node scripts/agent-stop-gate.mjs`：stdin 是終端機或沒有寫入的 pipe 時不等待輸入，最多約 2 秒後輸出結果（沒有輸出代表放行）。
- **CI 檢查（`pnpm data:verify-fresh`）**：排在 CI 的 `pnpm test` 之後執行，不寫入任何檔案，直接以已提交的 `generatedAt` 重算 frontier 集合、selection audit 與 `current.json`；三者任何一項與工作區（已提交）檔案不同即失敗。Stop hook 只是本機開發階段的防漏提醒，CI 的 `pnpm data:verify-fresh` 才是最終的權威檢查。

### AA 指數分版報告

從已驗證的 ProductVersion 產生逐列可追溯的 JSON 與 Markdown：

```bash
pnpm --filter @llm-bench/benchmark-data report:aa-index ../../data/product/current.json ../../docs/refresh/2026-09-08-aa-index.json ../../docs/refresh/2026-09-08-aa-index.md
```

輸出檔名依本次資料日期設定。比較兩次產品時，分別對保存的新舊 ProductVersion 執行。
AA 指數使用 `rawScore`（index points）；`normalizedScore` 為 null，不能用作報告分數。
排名只涵蓋產品收錄的同版本配置，以完整精度降冪排序，同分並列並跳號；版本未明不排名。
JSON 保留 result ID、Evidence ID、來源 URL 與 locator，缺少有效原始分數時直接拒絕產生報告。

CI 的支援路徑只允許 schema、資料 builder、三個新 workspace、靜態 build、瀏覽器／無障礙與依賴安全檢查；不得啟動 DB service、Docker、舊 Web fixture、Worker 或影片 render。

## 8. Artifact 保存

看板在建置時讀取已整理的 `data/product/current.json` 與 mapping，瀏覽器使用建置產物，因此 `artifacts/` 缺少時，既有產品仍可建置與正常瀏覽。`artifacts/` 保存採集端的原始證據，供核對來源內容、驗證雜湊，以及使用新版解析器離線重新物化快照；只有產品 JSON 無法還原完整原始回應。遷移後若要延續這些作業，須另外搬回原始 artifact store。

本流程的「耐久儲存」包含 SQLite 採集紀錄與本機 artifact store；完整備份與還原見 [證據儲存](EVIDENCE_STORE.md#備份還原與中斷恢復)。原始內容位於：工作目錄下的 `artifacts/sha256/<SHA-256 前兩碼>/<完整 SHA-256><副檔名>`。擷取程序將來源回傳的原始 bytes 依內容 SHA-256 寫入此處，供後續溯源與重新物化；檔案須在程序結束後持續保留，不作為可隨任務清除的暫存。架構依據見 [ARCHITECTURE 的 artifacts 說明](ARCHITECTURE.md#artifacts)，寫入實作見 [`writeContentAddressedArtifact`](../packages/acquisition/src/index.ts) 與 [`captureArtifact`](../packages/acquisition/src/refresh-utils.ts)。

每次成功擷取後，依本次快照 Evidence 的 `artifactPath` 回讀本機原始檔，核對 SHA-256 與 `byteLength`；全部相符才算完成 artifact 保存驗證。`artifacts/` 不進 Git，Evidence metadata 不能取代原始 artifact。若本次快照所需檔案缺失、無法讀寫或完整性不符，新快照不得標為驗證完成；報告須列出具體路徑與失敗證據。

### 異機種子包

`pnpm data:release` 完成（`complete`）後，會把目前來源快照引用的原始檔匯出到 `EVIDENCE_SEED_DIR`，供另一台裝置接手（§1）。目的地每台機器各自設定，放在環境變數或受 Git 忽略的 `.env.local`，不寫進 repo。原始檔不得放進 Git：repo 公開，內容來自上游網站。

種子包目錄：`blobs/<artifactPath>` 存原始檔，`manifests/<時間>.json` 每次匯出一份，最新一份另存 `latest.json`（最後寫入）。保留最近 30 份 manifest 與它們引用的檔案；檔名依內容雜湊，重複匯出只複製新檔。集合由工作樹 `data/sources` 中所有 Evidence 紀錄的 `artifactPath` 決定，與 `evidence init` 登記的範圍相同，不取自本機證據庫。

- 目的地目錄須事先手動建立；命令不會建立它，避免雲端磁碟未掛載時把檔案寫進本機的空掛載點。
- 未設定目的地：略過，不影響 release。
- 匯出失敗（例如雲端磁碟未掛載）：release 狀態不變，receipt 的 `seed` 欄位與 `report.md` 寫明原因。修好後執行 `pnpm evidence seed-export --directory <目錄>`，並在刷新報告註明。
- 來源引用的檔案缺失或雜湊不符時，`seed-export` 拒絕匯出。

種子包不是完整備份：採集歷史、舊快照與 `artifacts/research/` 只在本機，完整備份用 `pnpm evidence backup`（[證據儲存](EVIDENCE_STORE.md#備份還原與中斷恢復)）。沒有設定種子包目的地的環境，本機保存與上述驗證完成即滿足本節要求。

## 9. 已移除命令

任何 `db:*`、Compose、migration、資料庫 seed（不含 §8 的 `evidence seed-export`／`seed-import`）、Edition、LiveBench ingest／score／promote、舊 weekly Worker、舊 Web E2E 或 video render 命令都屬已移除流程。不要在 runbook、CI 或故障排除中恢復；需要新能力時，應在目前三個 workspace 與靜態資料邊界內另行設計。

## 10. 任務與文件維護

開始工作先讀 [文件入口](README.md)，再讀受影響的主題契約。每個任務保持單一目的與可驗證的完成條件；延續既有授權，日常可逆實作與可由證據裁決的問題由代理完成，產品政策與無法裁決的衝突交給使用者。

- 保留使用者既有變更。辨識當前 worktree 與起始 commit；舊 worktree、歷史文件及對話交接不能替代實際輸入。
- 沿用三個 workspace 與靜態資料邊界；詳見 [架構](ARCHITECTURE.md) 與 [移除項目](REFACTOR_DISCARD_LIST.md)。現役來源按刷新流程維護；不得用猜測 identity、補零或綜合指數替代缺失成績。
- 變更架構、產品行為、schema、mapping、計分、來源或操作命令時，同一次任務同步負責的權威文件與必要測試。其他入口使用連結，避免複製流程。

### 測試原則

測試保護程式行為與政策規則；資料數值由 `data:verify-fresh`、audit 與代理抽查負責，不由測試重複鎖定。

- **政策與計分規則**（資格門檻、共同測試交集、品質政策、預設集合延伸等）用測試內建的小型合成資料，不依賴 `data/sources` 的當期內容。
- **對真實資料只驗證不變量**：結構完整、缺值保持 null、每個 profile 的成績數等於共同測試數、集合關係符合政策等。不寫死模型數、測試數、名次、分數或特定模型 ID。
- **e2e** 從 `current.json` 讀出應顯示的值再與畫面比對，不寫死分數。
- **何時新增測試**：新增或改寫 parser／materializer、計分或建置邏輯時，為新行為補最小必要的測試（每個新分支一個案例即可），以合成或精簡的來源片段為輸入。純資料刷新、mapping 新增模型身分、來源改版但 parser 不變時，不新增也不修改測試。
- **修正程式邏輯的 bug 時**：補一條 property test，把原 bug 植回確認它會失敗，並在[回歸性質測試對照表](REGRESSION_PROPERTIES.md)加一列；規則與重現方式見該文件。
- 刷新時若有測試只因資料變動而失敗，不得改斷言數值讓它通過；改為修正測試成不變量或合成資料，並在刷新報告說明。
- 對純文件變更檢查格式、連結、指令／路徑存在性及契約一致性；程式與資料變更按受影響範圍驗證，完整發布驗證依 §7。建置舊資料成功不能取代刷新完成證據。
- 儲存在專案內的文件使用相對於該文件的連結；命令範例使用專案根目錄相對路徑，必要的外部位置使用有說明的佔位符。不得寫入個人電腦的磁碟代號、使用者家目錄或 worktree 絕對路徑。
- 結案前核對任務狀態、使用者審核證據與實際輸出；機械驗證通過與人工接受分別記錄。仍有效的待辦移入現行文件，再將完成計畫或一次性報告標記歷史、移至 `history/` 並修正引用。
- 歷史文件保留當時內容；新增封存說明、來源路徑與結案證據，不把舊數量或舊契約更新成假造的歷史。產出報告標示資料日期與生成依據。
- 已授權提交時，逐一加入本任務檔案、檢視 diff，以單一目的 commit 保存可回復邊界。`current.json` 與刷新審核材料依 §6 的資料審核閘門處理。
- 交付說明具體結果、驗證證據、重要影響與待裁決事項；只有證據完整才宣告完成。
