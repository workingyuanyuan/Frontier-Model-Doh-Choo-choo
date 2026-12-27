import { applyQuality, type TraceRow } from '../../apps/bench/lib/score-trace';
import type { ProductEvidence } from '../../packages/benchmark-data/src/index';
import type { Board, Snapshot } from './snapshot';

export const byModel = <T extends { modelId: string }>(rows: readonly T[]) =>
  new Map(rows.map((row) => [row.modelId, row]));

export function difference(before: string[], after: string[]) {
  const a = new Set(before),
    b = new Set(after);
  return {
    removed: [...a].filter((id) => !b.has(id)).sort(),
    added: [...b].filter((id) => !a.has(id)).sort(),
  };
}

// An old profile may have disappeared or been reassigned. Never substitute a
// similarly named model, a different effort, or a zero for that observation.
export function controls(a: Snapshot, b: Snapshot, old: Board, now: Board) {
  const next = byModel(now.rows);
  const excludedProfiles: string[] = [];
  const excludedTests: { benchmarkId: string; reason: string }[] = [];
  const intersection = old.benchmarkIds.filter((id) =>
    now.benchmarkIds.includes(id),
  );
  const metric = (id: string) =>
    a.grid.get(old.rows[0]!.profileId)!.get(id)!.signature;
  // Each endpoint has already passed a whole-board coverage check. Check
  // cross-revision compatibility before bringing in counterfactual profiles.
  const compatible = intersection.filter((id) => {
    let reason: string | undefined;
    if (a.dimensions[id] !== b.dimensions[id]) reason = 'dimension changed';
    else if (
      b.grid.get(now.rows[0]!.profileId)!.get(id)!.signature !== metric(id)
    )
      reason = 'incompatible metric, unit or direction';
    if (reason) excludedTests.push({ benchmarkId: id, reason });
    return !reason;
  });
  const previous = old.rows.filter(({ modelId, profileId }) => {
    if (!next.has(modelId)) return false;
    const profile = b.profiles.get(profileId);
    if (
      profile?.modelId === modelId &&
      profile.attributes.effort ===
        a.profiles.get(profileId)!.attributes.effort &&
      b.grid.has(profileId) &&
      (!compatible.length ||
        compatible.some(
          (id) => b.grid.get(profileId)?.get(id)?.signature === metric(id),
        ))
    )
      return true;
    excludedProfiles.push(profileId);
    return false;
  });
  const current = previous.map((row) => next.get(row.modelId)!);

  let tests = compatible.filter((benchmarkId) => {
    const mismatch = previous.find(
      (row) =>
        b.grid.get(row.profileId)?.get(benchmarkId)?.signature !==
        metric(benchmarkId),
    );
    if (mismatch)
      excludedTests.push({
        benchmarkId,
        reason: `missing or incompatible metric, unit or direction for ${mismatch.profileId}`,
      });
    return !mismatch;
  });
  // Removing an incompatible test can lower a cap in either policy. Keep
  // pruning until the remaining basis satisfies both simultaneously.
  for (;;) {
    const left = applyQuality(tests, a.dimensions, a.info.quality);
    const right = applyQuality(tests, b.dimensions, b.info.quality);
    const removed = tests.filter(
      (id) => !left.includes(id) || !right.includes(id),
    );
    if (!removed.length) break;
    excludedTests.push(
      ...removed.map((benchmarkId) => ({
        benchmarkId,
        reason: 'quality limit',
      })),
    );
    tests = tests.filter((id) => !removed.includes(id));
  }

  const reason =
    old.family !== now.family
      ? 'preset family changed'
      : !previous.length
        ? 'no continuing profiles with a verifiable fixed effort'
        : !tests.length
          ? 'no eligible common tests'
          : null;
  const fixed = reason
    ? null
    : {
        before: a.score(previous, tests),
        after: b.score(previous, tests),
        afterEffort: b.score(current, tests),
      };
  return { excludedProfiles, excludedTests, reason, fixed };
}

function metricRows(v: Snapshot, ids: string[]) {
  return ids
    .map((id) => v.evidence.get(id)!)
    .sort((l, r) => l.metric.id.localeCompare(r.metric.id));
}

function measurementUrl(result: ProductEvidence) {
  const { sourceUrl } = result.provenance;
  if (result.sourceId !== 'livebench') return sourceUrl;
  // The release is encoded in the CSV path. LiveBench's JS bundle supplies
  // the numeric v parameter, which can rotate for the same score export.
  return sourceUrl.replace(
    /^(https:\/\/livebench\.ai\/(?:data\/\d{8}\/table\.csv|(?:v1\/)?table_\d{4}_\d{2}_\d{2}\.csv))\?v=\d+(?=#|$)/u,
    '$1',
  );
}

/** Compare the measurement separately from the evidence used to document it. */
export function measurementChanges(
  a: Snapshot,
  b: Snapshot,
  left: TraceRow,
  right: TraceRow,
) {
  const next = new Map(right.cells.map((c) => [c.benchmarkId, c]));
  return left.cells.flatMap((cell) => {
    const after = next.get(cell.benchmarkId)!;
    const beforeResults = metricRows(a, cell.resultIds);
    const afterResults = metricRows(b, after.resultIds);
    const flags = new Set<string>();
    const provenance = new Set<string>();
    for (const [j, l] of beforeResults.entries()) {
      const r = afterResults[j]!;
      if (l.sourceId !== r.sourceId) flags.add('source');
      if (l.model.rawName !== r.model.rawName) flags.add('label');
      if (l.provenance.sourceUrl !== r.provenance.sourceUrl) {
        if (measurementUrl(l) !== measurementUrl(r)) flags.add('url');
        else provenance.add('url');
      }
      if (
        l.acquisitionStatus !== r.acquisitionStatus ||
        l.sourceRole !== r.sourceRole
      )
        flags.add('standing');
      if (l.benchmarkVersion !== r.benchmarkVersion) flags.add('version');
      if (
        JSON.stringify(l.profile) !== JSON.stringify(r.profile) ||
        JSON.stringify(l.productProfile) !== JSON.stringify(r.productProfile)
      )
        flags.add('configuration');
      if (l.id !== r.id) provenance.add('result');
      if (l.provenance.evidenceId !== r.provenance.evidenceId)
        provenance.add('evidenceId');
      if (l.provenance.locator !== r.provenance.locator)
        provenance.add('locator');
      if (l.provenance.method !== r.provenance.method) provenance.add('method');
      if (l.rawScore !== r.rawScore) flags.add('raw');
      if (l.normalizedScore !== r.normalizedScore) flags.add('normalized');
    }
    if (!flags.size && !provenance.size) return [];
    const changedConditions = [...flags].some(
      (f) => f !== 'raw' && f !== 'normalized',
    );
    return [
      {
        benchmarkId: cell.benchmarkId,
        flags: [...new Set([...flags, ...provenance])],
        attribution: !flags.size
          ? provenance.size === 1 && provenance.has('result')
            ? 'id-only'
            : 'provenance-only'
          : changedConditions
            ? 'conditions-changed'
            : beforeResults.some((r) => !r.benchmarkVersion)
              ? 'version-unreported'
              : 'like-for-like',
        before: cell.resultIds,
        after: after.resultIds,
        oldScore: cell.score,
        newScore: after.score,
        points: after.points - cell.points,
      },
    ];
  });
}
