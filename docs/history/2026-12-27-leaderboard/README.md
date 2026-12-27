# 解釋排行榜操作與驗證紀錄

本頁記錄 2026-12-27 的驗證。使用上游 `ea53dad5` 提交的 2026-12-26 公開產品 `sha256:114f3d795a591e1786cffecef494270885be9028e275d44da7e8cae6864a257a`。下列數字只適用於所列版本。現行規則見[計分方法](../../SCORING_METHODOLOGY.md#分差與單項移除)，審查命令見[操作手冊](../../OPERATIONS.md#離線審查排行榜)。

## 桌機上的勝負翻轉

啟動看板後選 **Coverage**，將模型數調成 3，或在看板網址後加 `?preset=coverage-3`。按 **Explain gap**，選 Gemini 4 Carbon · high 和 Claude Opus 5.5 · max。按 **Only flips** 後展開 **GDP.xlsx**。

- 整榜三列共用 51 項測試。兩列 Overall 為 66.599 與 66.126，A 領先 0.473 分。三項測試各自移除都能翻轉勝負。
- GDP.xlsx 在 Comprehension 的 6 項測試中占一項。權重和為 5.5，故它貢獻 `(48.1 − 29.8) / (6 × 5.5) ≈ +0.555`。兩列分別可在 Profile evidence (JSON) 查到 `surge-gdp-xlsx:gdp-xlsx:gemini-4-carbon-high-reasoning` 與 `surge-gdp-xlsx:gdp-xlsx:claude-opus-5-5-adaptive-max`。
- 移除後另 5 項共享整個維度的權重。A 得 67.021 分、排第 3，B 得 67.164 分、排第 1。分差變成 −0.143。交換 A、B 後分差反號，原榜與網址不變。

![桌機展開 GDP.xlsx，可核對權重、移除後名次、雙方分數和證據](desktop.png)

## 手機比較同模型兩個檔位

在 **Search Models** 只選 GPT-5.4 nano，選 medium。點模型名稱展開列，按 **Compare another effort** 保留 medium，將另一列改為 high。也可用 `?models=openai-gpt-5-4-nano&efforts=openai-gpt-5-4-nano-high&pins=openai-gpt-5-4-nano-medium` 重現。

按 **Explain gap**，再展開 **ARC-AGI 2**。原本 high 領先 1.026 分。移除後無限制推理測試只剩一項，受限的 GPQA Diamond 也退出。剩下 Mystery Game Puzzles 的 5 分與 6 分，medium 反超 1 分。

![手機深色介面分開列出釘選檔位，只有移除 ARC-AGI 2 會翻盤](mobile.png)

## 用 Git 版本重現更新審查

執行 `pnpm --silent report:rankings <舊版> <新版> --preset <組合>`。不加 `--preset` 可讀全部組合及兩版首頁。加 `--json` 可逐一核對證據。

| 舊版 → 新版             | 組合          | 可核對的變化                                                                                                                               |
| ----------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `52172a8a` → `fd50b218` | `aa-top-2`    | LiveBench Reasoning 同 ID 改 metric，剔除後 GPQA Diamond 也受限。兩端 27 與 36 項，固定 25 項。                                            |
| `0967af52` → `7c62a756` | `decision-4`  | 只在新版出現，只報端點，沒有同條件差額。                                                                                                   |
| `d112dc20` → `65df440a` | `aa-top-8`    | Helium 的 Terminal-Bench 4.1 從 AA 換成 Terminal-Bench 來源，折合 −0.084 分。版本標示與設定也變動，無法當成純成績修訂。                    |
| `65df440a` → `2e5493cd` | 全部          | 678 格只換結果 ID。37 組均無固定條件下的量測異動。                                                                                         |
| `31f23925` → `46ebc562` | `coverage-8`  | 前後都是 32 項。Furniture Assembly 取代 ComplexConstraints，Kimi K3.1 Pro 進榜、Amazon Ergo 退出。首頁同時從 `aa-top-10` 換為 `aa-top-8`。 |
| `31f23925` → `46ebc562` | `coverage-18` | Helium 從第 6 到第 11。縮至共同 −15.712 分、成績差 0、xhigh 換 high −6.096、擴至新版 +3.121。兩名留榜者超過它，另有三個新進模型排在前面。  |
| `01f43e6d` → `ea53dad5` | `aa-top-8`    | Carbon 固定條件重算 +0.053 分，加入測試並重新配權 −0.241 分，被 Opus 5.5 超過。                                                            |
| `01f43e6d` → `ea53dad5` | `aa-top-4`    | AA Intelligence Index v5.1 → v5.1.1，Neon 與 Sonnet 5.6 交換窗口第 4、5 位。指數沒有計入 Overall。                                         |

## 重跑檢查

依[操作手冊 §7](../../OPERATIONS.md#7-驗證與報告命令)安裝依賴、型別檢查、測試及建置，然後跑 `pnpm e2e score-gap.spec.ts --trace on`。建置與測試應使用相同 `NEXT_PUBLIC_BASE_PATH`。下列額外掃描從本機完整 Git 歷史讀產品，第一段使用工作樹的公開資料。更新資料後，檢查的數量會隨之改變。

- 這版 37 組共 1,660 個列對，31,187 次「列對 × 移除一項」重算中有 541 次嚴格勝負翻轉。其中 20 次由原榜首的對手取得第 1。
- 從 `c3bbcc08` 至 `ea53dad5` 取第一父系中產品有變的 85 份快照，共 1,698 組、13,988 列。84 次相鄰更新共比較 1,660 組同 ID 榜單、13,270 筆留榜模型，其中 35 筆變更推理強度。每次比較都會核對兩端及分解後的合計。

<details>
<summary>在專案根目錄用 Bash 重跑上述統計</summary>

```bash
node --import tsx --input-type=commonjs <<'NODE'
// Run from the repository root after pnpm install and pnpm typecheck.
const { execFileSync } = require('node:child_process');
const { readSnapshot } = require('./scripts/rankings/snapshot.ts');
const { review } = require('./scripts/rankings/review.ts');
const { explainGap } = require('./apps/bench/lib/score-gap.ts');
const { loadProductVersion } = require('./apps/bench/lib/load-product-version.ts');
const { withActivePreset } = require('./apps/bench/lib/view-model.ts');

const { product, benchmarkDimensions } = loadProductVersion();
let pairs = 0, removals = 0, flips = 0, leaders = 0;
for (const preset of product.presets) {
  const rows = preset.leaderboard;
  const board = withActivePreset(product, preset.id);
  for (const [i, a] of rows.entries()) {
    for (const b of rows.slice(i + 1)) {
      const result = explainGap(board, rows, benchmarkDimensions, a.profileId, b.profileId);
      pairs++;
      for (const { without } of result.tests) {
        removals++;
        if (!without.flips) continue;
        flips++;
        if (a.rank === 1 && without.rightRank === 1) leaders++;
      }
    }
  }
}
console.log({ versionId: product.versionId, pairs, removals, flips, leaders });

const commits = execFileSync('git', [
  'log', '--first-parent', '--reverse', '--format=%H',
  'c3bbcc08^..ea53dad5', '--', 'data/product/current.json',
], { encoding: 'utf8' }).trim().split('\n');
let previous, boards = 0, rows = 0, matched = 0, retained = 0, effort = 0;
for (const commit of commits) {
  const current = readSnapshot(commit);
  boards += current.presets.size;
  for (const preset of current.presets.values()) rows += preset.leaderboard.length;
  if (previous) {
    for (const preset of review(previous, current).presets) {
      if (preset.comparison) matched++;
      retained += preset.continuing.length;
      effort += preset.continuing.filter((row) => row.oldEffort !== row.newEffort).length;
    }
  }
  previous = current;
}
console.log({ versions: commits.length, boards, rows, matched, retained, effort });
NODE
```

</details>
