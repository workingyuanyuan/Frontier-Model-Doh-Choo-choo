import { byModel } from './controls';
import type { PresetReview, Review } from './review';
import type { TraceRow } from '../../apps/bench/lib/score-trace';

const code = (s: string) => '`' + s.replace(/[\r\n`|]/gu, ' ') + '`';
const list = (ids: string[]) => ids.map(code).join('、') || '—';
const signed = (n: number) =>
  (n > 0 ? '+' : '') +
  (Number.isInteger(n)
    ? String(n)
    : Math.abs(n) < 0.0005
      ? n.toExponential(2)
      : n.toFixed(3));
const mark = (row: TraceRow | undefined) =>
  row ? `#${row.rank} (${row.overallScore!.toFixed(3)})` : '—';
const profile = (row: TraceRow | undefined) =>
  row ? code(row.profileId) : '—';

function cite(version: Review['before'], ids: string[]) {
  return ids
    .map((id) => {
      const e = version.evidence[id]!;
      return `[${code(id)}](<${new URL(e.provenance.sourceUrl).href}>) ${code(e.benchmarkVersion ?? '版本未註明')}`;
    })
    .join('、');
}

type Change = PresetReview['continuing'][number];
const countChanges = (p: PresetReview) =>
  p.continuing.reduce((n, r) => n + (r.revisions?.length ?? 0), 0);
const changedEffort = (r: Change) => r.oldEffort !== r.newEffort;
const mostMoved = (rows: Change[]) =>
  rows.toSorted(
    (l, r) =>
      Math.abs(r.change.rank) - Math.abs(l.change.rank) ||
      Math.abs(r.change.score) - Math.abs(l.change.score),
  )[0];

function overview(p: PresetReview) {
  const { before, after, comparison, continuing } = p;
  const core = comparison?.fixed?.before;
  const changes = continuing.flatMap((r) => r.revisions ?? []);
  const unresolved = !comparison
    ? before
      ? '移除組合'
      : '新增組合'
    : comparison.reason
      ? `無法歸因（${comparison.reason}）`
      : [
          comparison.excludedProfiles.length ? '缺原檔位' : '',
          comparison.excludedTests.length ? '口徑或覆蓋不同' : '',
          changes.some((r) => r.attribution === 'conditions-changed')
            ? '量測條件異動'
            : '',
          changes.some((r) => r.attribution === 'version-unreported')
            ? '修訂未標版本'
            : '',
          continuing.length === 1 ? '僅 1 列留榜' : '',
        ]
          .filter(Boolean)
          .join('、') || '—';
  const moved = mostMoved(continuing);
  const leader = after?.rows[0];
  const highlight =
    leader && before?.rows[0]?.modelId !== leader.modelId
      ? `新榜首 ${profile(leader)}`
      : moved && (moved.change.rank || moved.change.score)
        ? `${code(moved.modelId)} ${signed(moved.change.score)} 分，名次 ${signed(moved.change.rank)}`
        : '—';
  return [
    code(p.id),
    core ? `${core.rows.length} × ${core.tests.length}` : '—',
    `${changes.length} / ${continuing.filter(changedEffort).length}`,
    `${before?.tests.length ?? '—'} → ${after?.tests.length ?? '—'} (+${p.benchmarks.added.length}/−${p.benchmarks.removed.length})`,
    `+${p.entered.length}/−${p.exited.length}`,
    continuing.reduce((n, r) => n + r.passed.length, 0),
    highlight,
    unresolved,
  ].join(' | ');
}

function membership(report: Review, p: PresetReview) {
  if (!p.before || !p.after || (!p.entered.length && !p.exited.length))
    return [];
  const describe = (
    v: Review['before'],
    board: NonNullable<PresetReview['before']>,
    modelId: string,
  ) => {
    const decision = board.family === 'decision';
    const window = decision ? v.windows.decision : v.windows.frontier;
    const entry = window.find((r) => r.modelId === modelId);
    if (!entry) return '窗口外或無紀錄';
    const ref =
      entry.resultIds.length === 1
        ? cite(v, entry.resultIds)
        : '無法唯一核對指數證據';
    return `${decision ? 'Decision' : 'Intelligence'} 窗口 #${entry.windowRank}（${entry.score?.toFixed(3) ?? '無指數'}）${ref}`;
  };
  const out = [
    '',
    '<details><summary>進出依據 · AA 指數與另一版的覆蓋缺口</summary>',
    '',
    '窗口名次指產品候選集合中的位置。缺格只檢查該檔位在另一版的實際測試，無法單憑缺格判定落選原因。',
    '',
  ];
  for (const r of [...p.entered, ...p.exited]) {
    const gaps =
      (r.missingOnOtherBoard?.length ?? 0) +
      (r.incompatibleOnOtherBoard?.length ?? 0);
    const note = !r.otherProfilePresent
      ? '另一版沒有此檔位'
      : `另一版缺格或量尺不合 ${gaps} 項`;
    out.push(
      `- ${p.entered.includes(r) ? '進榜' : '退出'} ${code(r.profileId)} #${r.rank}（${r.overallScore!.toFixed(3)} 分）。${describe(report.before, p.before, r.modelId)} → ${describe(report.after, p.after, r.modelId)}。${note}。`,
    );
  }
  return [...out, '', '</details>', ''];
}

function basisExample(report: Review, p: PresetReview) {
  const changed = p.continuing.filter(
    (r) =>
      r.basisEffects &&
      (r.basisEffects.restrict.length || r.basisEffects.expand.length),
  );
  const row = mostMoved(changed);
  if (!row?.basisEffects) return [];
  const out: string[] = [];
  for (const step of ['restrict', 'expand'] as const) {
    const effects = row.basisEffects[step];
    if (!effects.length) continue;
    const removing = step === 'restrict';
    const version = removing ? report.before : report.after;
    const endpoint = removing ? p.before : p.after;
    const direct = effects.filter((e) => e.kind !== 'reweighted');
    const biggest = direct.sort(
      (a, b) => Math.abs(b.points) - Math.abs(a.points),
    )[0]!;
    const scored = endpoint!.rows.find((r) => r.modelId === row.modelId)!;
    const cell = scored.cells.find(
      (c) => c.benchmarkId === biggest.benchmarkId,
    )!;
    const points = direct.reduce((n, r) => n + r.points, 0);
    const reweighted = effects
      .filter((e) => e.kind === 'reweighted')
      .reduce((n, r) => n + r.points, 0);
    out.push(
      `- ${code(row.modelId)} ${removing ? '縮至共同' : '擴至新版'}。${removing ? '暫移出' : '納入'} ${direct.length} 項共 ${signed(points)} 分，保留項目重新配權 ${signed(reweighted)} 分，合計 ${signed(row.steps![step].score)} 分。例 ${code(cell.benchmarkId)} 測試分數 ${cell.score.toFixed(3)}，配分變化 ${signed(biggest.points)}。${cite(version, cell.resultIds)}`,
    );
  }
  return [...out, ''];
}

function details(report: Review, p: PresetReview) {
  const old = byModel(p.before?.rows ?? []),
    now = byModel(p.after?.rows ?? []);
  const fixed = p.comparison?.fixed;
  const out = [
    `### ${code(p.id)}`,
    '',
    `- 新增測試 ${list(p.benchmarks.added)}。移除測試 ${list(p.benchmarks.removed)}。`,
    `- 新增計分來源 ${list(p.sources.added)}。移除計分來源 ${list(p.sources.removed)}。`,
    `- 進榜 ${list(p.entered.map((row) => row.profileId))}。退出 ${list(p.exited.map((row) => row.profileId))}。`,
    ...membership(report, p),
  ];
  if (!p.comparison)
    return [...out, '', '這個組合只在一版出現，無法做同條件歸因。', ''];
  if (fixed)
    out.push(
      `- 固定 ${fixed.before.rows.length} 列與 ${fixed.before.tests.length} 項共同測試。原檔位重算後，再用新版實際檔位重算。`,
    );
  if (p.comparison.reason) out.push(`- **無法歸因** ${p.comparison.reason}。`);
  if (p.comparison.excludedProfiles.length)
    out.push(
      `- 原檔位無法核對，保留未歸因差額 ${list(p.comparison.excludedProfiles)}。`,
    );
  for (const item of p.comparison.excludedTests)
    out.push(
      `- 未納入同條件比較 ${code(item.benchmarkId)}（${item.reason}）。`,
    );
  if (p.continuing.length === 1)
    out.push('- 只有一個留榜模型，無法判斷留榜者相對次序。');
  if (!p.continuing.length) return [...out, ''];

  const moved = mostMoved(p.continuing)!;
  if (moved.change.rank) {
    const causes = [
      moved.rank.exits ? `排在前面的 ${-moved.rank.exits} 個模型退榜` : '',
      moved.passed.length ? `超過 ${list(moved.passed)}` : '',
      moved.passedBy.length ? `被 ${list(moved.passedBy)} 超過` : '',
      moved.rank.entrants ? `${moved.rank.entrants} 個新進模型排在前面` : '',
    ].filter(Boolean);
    out.push(
      `- ${code(moved.modelId)} 從 #${old.get(moved.modelId)!.rank} 到 #${now.get(moved.modelId)!.rank}。${causes.join('，')}。`,
    );
  }
  const revisions = p.continuing.flatMap((r) => r.revisions ?? []);
  const mixed = revisions.filter((r) => r.attribution === 'conditions-changed');
  const unknown = revisions.filter(
    (r) => r.attribution === 'version-unreported',
  );
  if (mixed.length || unknown.length)
    out.push(
      `- 「成績」包含 ${mixed.length} 格量測條件異動、${unknown.length} 格來源未標版本的變動，無法全數歸為同條件修訂。`,
    );
  out.push(
    '',
    '| 留榜模型（舊 → 新強度） | 舊 → 新名次（總分） | Δ 分 | 縮至共同 | 成績 | 強度 | 擴至新版 | 名次差（退榜 / 留榜 / 進榜） |',
    '|---|---|---:|---:|---:|---:|---:|---|',
  );
  for (const r of p.continuing) {
    const effort =
      code(r.oldEffort ?? 'default') +
      (changedEffort(r)
        ? ' → ' + code(r.newEffort ?? 'default')
        : r.oldProfileId !== r.newProfileId
          ? '（profile ID 改變）'
          : '');
    const part = (s?: { score: number; rank: number }) =>
      s ? `${signed(s.score)} (${signed(s.rank)})` : '未歸因';
    const row = [
      `${code(r.modelId)} ${effort}`,
      `${mark(old.get(r.modelId))} → ${mark(now.get(r.modelId))}`,
      signed(r.change.score),
      part(r.steps?.restrict),
      part(r.steps?.revise),
      part(r.steps?.effort),
      part(r.steps?.expand),
      `${signed(r.change.rank)} (${[r.rank.exits, r.rank.relative, r.rank.entrants].map(signed).join(' / ')})`,
    ];
    out.push(`| ${row.join(' | ')} |`);
  }
  out.push(
    '',
    '四步各列「分差（配對者內名次差）」。名次差為新減舊，正數表示退後。若有未配對者，留榜名次差還包含與這些模型的相對移動。',
    '',
    ...p.continuing
      .filter((r) => !r.steps || r.unresolved.rank)
      .map(
        (r) =>
          `- ${code(r.modelId)} 未歸因差額 ${signed(r.unresolved.score)} 分，留榜名次差 ${signed(r.unresolved.rank)}。`,
      ),
    ...basisExample(report, p),
  );
  if (out.at(-1)) out.push('');
  const measurements = p.continuing
    .flatMap((r) => [
      ...(r.revisions ?? []).map((item) => ({
        item,
        model: r.modelId,
        effort: false,
      })),
      ...r.effortChanges.map((item) => ({
        item,
        model: r.modelId,
        effort: true,
      })),
    ])
    .sort((l, r) => Math.abs(r.item.points) - Math.abs(l.item.points));
  if (measurements.length) {
    out.push(
      `**逐項核對**（依總分影響絕對值列前 ${Math.min(measurements.length, 5)} / ${measurements.length} 項）`,
      '',
    );
    for (const { item, model, effort } of measurements.slice(0, 5)) {
      const qualifier = effort
        ? '新版檔位對照'
        : item.attribution === 'conditions-changed'
          ? `量測條件改變，無法歸為純數值修訂（異動欄位 ${item.flags.join('、')}）`
          : item.attribution === 'version-unreported'
            ? '數值變更，來源未註明版本'
            : '成績修訂';
      out.push(
        `- ${code(model)} · ${code(item.benchmarkId)} · ${qualifier}。${item.oldScore.toFixed(3)} → ${item.newScore.toFixed(3)}，折合 ${signed(item.points)} 分。${cite(effort ? report.after : report.before, item.before)} → ${cite(report.after, item.after)}`,
      );
    }
    out.push('');
  }
  return out;
}

export function markdown(report: Review) {
  const { before, after, presets } = report;
  const header = (v: typeof before) =>
    `${code(v.commit)}（${v.generatedAt}）· ${code(v.versionId)} · 預設 ${code(v.defaultPresetId)}`;
  const indexVersions = (v: typeof before, key: keyof typeof v.windows) =>
    list([
      ...new Set(v.windows[key].map((entry) => entry.version ?? '無法確認')),
    ]);
  const idChanges = presets
    .flatMap((p) => p.continuing)
    .reduce((n, r) => n + (r.resultIdChanges?.length ?? 0), 0);
  const provenanceChanges = presets
    .flatMap((p) => p.continuing)
    .reduce((n, r) => n + (r.provenanceChanges?.length ?? 0), 0);
  const lines = [
    '## 排行榜更新審查',
    '',
    `- 舊版 ${header(before)}`,
    `- 新版 ${header(after)}`,
    `- 選模指數（不計分）。AA Intelligence ${indexVersions(before, 'frontier')} → ${indexVersions(after, 'frontier')}。AA Decision ${indexVersions(before, 'decision')} → ${indexVersions(after, 'decision')}。`,
    `- 共 ${presets.length} 組。固定測試與原檔位後，${presets.filter((p) => countChanges(p)).length} 組有量測異動。${presets.filter((p) => p.continuing.some((r) => r.passed.length)).length} 組有留榜模型互換次序。`,
    ...(idChanges
      ? [
          `- 另有 ${idChanges} 格更新結果 ID，量測條件及分數相同。各組分開計數，可在 JSON 核對。`,
        ]
      : []),
    ...(provenanceChanges
      ? [
          `- 另有 ${provenanceChanges} 格僅證據參照更新。各組分開計數，完整出處可在 JSON 核對。`,
        ]
      : []),
    '',
    '固定舊模型與推理強度，用兩版都合格的相同測試各自重算。量測數按模型與測試計，包含來源、版本或設定替換。換檔數按模型計。互換計算相對順序反轉的模型對，含依 profile ID 排序的同分列。',
    '',
    ...(presets.length > 1
      ? [`<details><summary>展開全部 ${presets.length} 組對照表</summary>`, '']
      : []),
    '| 組合 | 固定列 × 測試 | 量測異動 / 換檔 | 測試（增 / 減） | 模型進出 | 互換 | 新榜首或名次變動最大者 | 歸因限制 |',
    '|---|---:|---:|---|---:|---:|---|---|',
    ...presets.map((p) => `| ${overview(p)} |`),
    '',
    ...(presets.length > 1 ? ['</details>', ''] : []),
  ];
  const focus =
    report.defaultTransition ??
    (presets.length === 1
      ? presets[0]!
      : presets.find((p) => p.id === after.defaultPresetId)!);
  lines.push(...details(report, focus));
  const command = `pnpm --silent report:rankings ${before.commit} ${after.commit}`;
  lines.push(
    '### 核對方式',
    '',
    '每版先由採用的證據重建測試集合、有效維度、總分及名次。各步影響會隨拆分順序改變。測試更替包含保留測試重新配權的影響，強度差也可能包含不同來源或執行設定。來源未註明版本時，無法另行確認是否換版。外部指數僅用於選模。',
    '',
    `${code(command + ' --json')} 輸出完整精度的分數、各步名次、每項測試配分與證據。加 ${code('--preset <id>')} 可單查一組。`,
    '',
  );
  return lines.join('\n');
}
