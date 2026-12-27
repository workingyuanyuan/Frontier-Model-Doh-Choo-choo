# Frontier Model Doh Choo-choo (FM-DCC)

前沿大語言模型（Frontier LLMs）綜合能力與性價比評測看板。

🌐 **線上看板**：[https://yuanaruru.com/Frontier-Model-Doh-Choo-choo/](https://yuanaruru.com/Frontier-Model-Doh-Choo-choo/)

本專案整合公開評測快照，依智慧體、程式設計、推理、知識、理解與語言六類能力整理成績。看板只顯示目前比較中有分數的能力維度，並可切換推理強度。看板使用建置時的資料版本；評測結果可追溯至來源與採集紀錄。

---

## 看板功能導覽

| 視圖                                    | 功能說明                                                                                                   |
| :-------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| **綜合天梯榜 (Leaderboard)**            | 比較綜合評分、各項能力與成本。可切換 Frontier、Coverage、Decision 集合，選取模型、排序或展開各列查看證據。 |
| **成本與效能分佈圖 (Quality vs. Cost)** | 比較分數與正規化任務成本指標；進階模式可選來源並比較推理強度曲線。來源美元成本可在明細查看。               |
| **能力雷達圖 (Capability Profile)**     | 疊加多個模型的能力分數。有成本資料時另顯示 Economy（ECO），分數愈高代表成本愈低，不計入綜合評分。          |
| **開發者檢視模式 (Developer Mode)**     | 開啟後可查看因測試項目未齊全而未列入主榜的模型與缺少的評測項目，以及只缺單一維度的 Profile 清單。          |

想知道兩列為何有差距，在預設或自選榜單按 **Explain gap**，選擇 A 和 B。展開測試即可核對配分、原始成績與來源。按 **Only flips** 可只看[移除後會翻盤的測試](docs/SCORING_METHODOLOGY.md#分差與單項移除)。比較同一模型的不同推理強度時，先在模型列釘選另一個檔位。

---

## 快速上手

### 系統需求

- Node.js >= 24.0.0
- pnpm >= 11.0.0

### 安裝與啟動

```bash
# 複製專案庫
git clone https://github.com/workingyuanyuan/Frontier-Model-Doh-Choo-choo.git
cd Frontier-Model-Doh-Choo-choo

# 安裝依賴套件
pnpm install --frozen-lockfile

# 編譯看板使用的共用套件
pnpm --filter @llm-bench/benchmark-data build

# 啟動開發伺服器
pnpm dev
```

啟動後，在瀏覽器打開 `http://localhost:3000` 即可檢視看板。

### 在本機預覽靜態建置

安裝依賴後，先按 `Ctrl+C` 停止開發伺服器，讓出 3000 埠，再從專案根目錄執行以下命令。

```bash
pnpm --filter @llm-bench/bench build
pnpm --filter @llm-bench/bench start
```

在瀏覽器開啟 `http://127.0.0.1:3000`。預覽伺服器會讀取 `apps/bench/out`，修改程式或資料後需重新建置。

### 本地審查啟動腳本

Linux／WSL Ubuntu 在專案根目錄執行：

```bash
./start-bench-review.sh
```

腳本會安裝鎖定版本的依賴、編譯共用套件，並在 `http://localhost:4000` 啟動開發伺服器。看到 Ready 後，在瀏覽器開啟該網址；WSL 使用者可直接使用 Windows 瀏覽器。保持終端機開啟，按 `Ctrl+C` 停止服務。可用 `./start-bench-review.sh 4001` 指定其他 port；執行前先停止同一份專案已啟動的開發伺服器。

腳本會依自身位置定位專案，可從其他工作目錄呼叫。Linux 環境需求與資料搬移注意事項見[操作手冊](docs/OPERATIONS.md#1-安裝)。

Windows 使用者直接執行專案根目錄的 `start-bench-review.cmd`。腳本會安裝鎖定版本的依賴、編譯共用套件，在 4000 埠啟動開發伺服器，並在服務就緒後自動開啟瀏覽器：

```text
http://localhost:4000
```

若看板已在 4000 埠執行，腳本會沿用該服務，直接開啟瀏覽器。要停止伺服器，請切換至該命令提示字元或 PowerShell 視窗按下 `Ctrl+C`。

---

## 專案結構

本專案採用 Turborepo 與 pnpm workspace 管理：

```text
├── apps/
│   └── bench/                  # Next.js 靜態前端看板應用
├── packages/
│   ├── benchmark-data/         # 核心資料處理：資料格式定義、評分演算法與產品建置
│   └── acquisition/            # 資料擷取工具：來源資料抓取、成本計算與快照驗證
├── data/
│   ├── mappings/               # 模型設定、維度映射與顯示門檻設定
│   ├── derived/                # 生成的前沿集合與 audit
│   ├── sources/                # 來源快照清單、驗證紀錄與原始數據
│   └── product/current.json    # 發布用最新整合資料檔
├── artifacts/                  # 原始快照內容儲存目錄（SHA-256 尋址）
└── docs/                       # 設計規格、資料方法論與操作文件
```

---

## 資料更新流程

審查已提交的更新可離線執行 `pnpm --silent report:rankings <舊版> <新版>`，產生可貼入 PR 的榜單異動摘要。單一組合、逐項證據與歸因限制見[操作手冊 §5](docs/OPERATIONS.md#離線審查排行榜)。

一般資料更新先匯入或重新物化來源快照，接著執行 `pnpm data:release`。該命令會自動完成來源與證據核對、前沿集合重產、產品重建、可重現性檢查、靜態網站建置與 e2e 測試，並於 `artifacts/releases/<run-id>/` 產出執行憑證（`receipt.json`）與差異報告（`report.md`）。機械檢查通過（`complete`）後，仍須撰寫刷新審核報告並由另一個代理抽查。抽查相符且沒有重大變更時可提交並開 PR；有重大變更時須先取得使用者核准。完整命令、完成標準與提交部署程序見 [操作手冊](docs/OPERATIONS.md)，架構、設計、開發與代理工作的共用入口見 [文件索引](docs/README.md)。

---

## 驗證

驗證命令與執行順序見 [操作手冊 §7](docs/OPERATIONS.md#7-驗證與報告命令)。

---

## 資料來源與聲明

- 外部評測基準成績之智慧財產權與數據歸屬於各原發布機構。
- 本專案記錄原始出處網址、採集時間與原始快照內容，以便追溯。
- 本專案不繞過任何登入驗證、付費機制或存取限制。
