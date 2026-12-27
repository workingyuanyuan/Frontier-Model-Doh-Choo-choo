import {
  checkScore,
  type ScoreTrace,
  type TraceRow,
} from '../../apps/bench/lib/score-trace';
import { byModel, controls, difference, measurementChanges } from './controls';
import type { Board, Snapshot } from './snapshot';
import { movement } from './selection';

const delta = (from: TraceRow, to: TraceRow) => ({
  score: to.overallScore! - from.overallScore!,
  rank: to.rank! - from.rank!,
});

const isMeasurementChange = ({ attribution }: { attribution: string }) =>
  attribution !== 'id-only' && attribution !== 'provenance-only';

const subset = (board: Board, ids: ReadonlySet<string>) =>
  byModel(
    board.rows
      .filter((row) => ids.has(row.modelId))
      .map((row, i) => ({ ...row, rank: i + 1 })),
  );

// A change in basis also moves the weights of tests that stayed. Keep their
// point deltas separate from the direct loss or gain of a whole test.
function basisEffects(from: TraceRow, to: TraceRow) {
  const left = new Map(from.cells.map((c) => [c.benchmarkId, c.points]));
  const right = new Map(to.cells.map((c) => [c.benchmarkId, c.points]));
  const changes = [...new Set([...left.keys(), ...right.keys()])].flatMap(
    (benchmarkId) => {
      const old = left.get(benchmarkId),
        now = right.get(benchmarkId);
      if (old === now) return [];
      const kind =
        old === undefined
          ? 'added'
          : now === undefined
            ? 'removed'
            : 'reweighted';
      return [{ benchmarkId, kind, points: (now ?? 0) - (old ?? 0) }];
    },
  );
  checkScore(
    changes.reduce((sum, c) => sum + c.points, 0),
    delta(from, to).score,
    'Test contributions',
  );
  return changes;
}

function comparePreset(a: Snapshot, b: Snapshot, oldId: string, newId = oldId) {
  const before = a.board(oldId),
    after = b.board(newId);
  const previous = byModel(before?.rows ?? []),
    next = byModel(after?.rows ?? []);
  const entered =
    after?.rows
      .filter((r) => !previous.has(r.modelId))
      .map((r) => movement(r, after, a, before)) ?? [];
  const exited =
    before?.rows
      .filter((r) => !next.has(r.modelId))
      .map((r) => movement(r, before, b, after)) ?? [];
  const shared = new Set(
    [...previous.keys()].filter((modelId) => next.has(modelId)),
  );
  const ranksBefore = before && subset(before, shared);
  const ranksAfter = after && subset(after, shared);
  const comparison = before && after ? controls(a, b, before, after) : null;
  const fixed = comparison?.fixed;
  const old = byModel(fixed?.before.rows ?? []);
  const fresh = byModel(fixed?.after.rows ?? []);
  const switched = byModel(fixed?.afterEffort.rows ?? []);
  const matched = new Set(old.keys());
  const start = before && subset(before, matched);
  const end = after && subset(after, matched);

  const continuing = [...shared].map((modelId) => {
    const left = previous.get(modelId)!,
      right = next.get(modelId)!;
    const change = delta(left, right);
    const rank = {
      exits: ranksBefore!.get(modelId)!.rank - left.rank!,
      relative:
        ranksAfter!.get(modelId)!.rank - ranksBefore!.get(modelId)!.rank,
      entrants: right.rank! - ranksAfter!.get(modelId)!.rank,
    };
    const base = old.get(modelId),
      updated = fresh.get(modelId),
      final = switched.get(modelId);
    // The first and last ranks here are within the matched incumbents. Exits
    // and entrants affect position only; their effect on the test pool is
    // already measured by the two changes in basis.
    const steps =
      base && updated && final
        ? {
            restrict: delta(start!.get(modelId)!, base),
            revise: delta(base, updated),
            effort: delta(updated, final),
            expand: delta(final, end!.get(modelId)!),
          }
        : null;
    const changes =
      base && updated ? measurementChanges(a, b, base, updated) : null;
    const revisions = changes?.filter(isMeasurementChange) ?? null;
    // An ID replacement can also update the underlying artifact or locator.
    // Count each cell once, while keeping all provenance flags in the JSON.
    const references = changes?.filter((item) => !isMeasurementChange(item));
    const resultIdChanges =
      references?.filter((item) => item.flags.includes('result')) ?? null;
    const provenanceChanges =
      references?.filter((item) => !item.flags.includes('result')) ?? null;
    const effortChanges =
      updated && final && updated.profileId !== final.profileId
        ? measurementChanges(b, b, updated, final).filter(isMeasurementChange)
        : [];
    const unresolved = {
      score: steps ? 0 : change.score,
      rank:
        rank.relative -
        Object.values(steps ?? {}).reduce((n, step) => n + step.rank, 0),
    };
    if (steps) {
      checkScore(
        revisions!.reduce((n, r) => n + r.points, 0),
        steps.revise.score,
        'Revision contributions',
      );
      checkScore(
        effortChanges.reduce((n, r) => n + r.points, 0),
        steps.effort.score,
        'Effort contributions',
      );
      checkScore(
        Object.values(steps).reduce((n, d) => n + d.score, 0),
        change.score,
        'Overall change',
      );
    }
    checkScore(
      rank.entrants + rank.exits + rank.relative,
      change.rank,
      'Rank change',
    );
    const passed = [...shared].filter(
      (peer) =>
        previous.get(peer)!.rank! < left.rank! &&
        next.get(peer)!.rank! > right.rank!,
    );
    const passedBy = [...shared].filter(
      (peer) =>
        previous.get(peer)!.rank! > left.rank! &&
        next.get(peer)!.rank! < right.rank!,
    );
    checkScore(passedBy.length - passed.length, rank.relative, 'Peer order');
    return {
      modelId,
      oldProfileId: left.profileId,
      newProfileId: right.profileId,
      oldEffort: a.profiles.get(left.profileId)!.attributes.effort,
      newEffort: b.profiles.get(right.profileId)!.attributes.effort,
      change,
      rank,
      passed,
      passedBy,
      steps,
      basisEffects:
        base && final
          ? {
              restrict: basisEffects(left, base),
              expand: basisEffects(final, right),
            }
          : null,
      revisions,
      resultIdChanges,
      provenanceChanges,
      effortChanges,
      unresolved,
    };
  });
  const sources = (v: Snapshot, board: Board | null) =>
    board?.rows.flatMap((r) =>
      r.cells.flatMap((c) =>
        c.resultIds.map((result) => v.evidence.get(result)!.sourceId),
      ),
    ) ?? [];
  return {
    id: oldId === newId ? oldId : `${oldId} → ${newId}`,
    before,
    after,
    benchmarks: difference(
      before?.benchmarkIds ?? [],
      after?.benchmarkIds ?? [],
    ),
    sources: difference(sources(a, before), sources(b, after)),
    entered,
    exited,
    comparison,
    continuing,
  };
}

export type PresetReview = ReturnType<typeof comparePreset>;

// Each trace cites result IDs in its own revision. Store the evidence once,
// even when a cell appears in many presets or counterfactual steps.
function references(v: Snapshot, traces: (ScoreTrace | null | undefined)[]) {
  const profiles = new Set<string>(),
    results = new Set<string>();
  for (const entry of Object.values(v.info.windows).flat())
    for (const id of entry.resultIds) results.add(id);
  for (const trace of traces)
    for (const row of trace?.rows ?? []) {
      profiles.add(row.profileId);
      for (const cell of row.cells)
        for (const id of cell.resultIds) results.add(id);
    }
  return {
    ...v.info,
    profiles: Object.fromEntries(
      [...profiles].sort().map((id) => [id, v.profiles.get(id)!]),
    ),
    evidence: Object.fromEntries(
      [...results].sort().map((id) => [id, v.evidence.get(id)!]),
    ),
  };
}

export function review(a: Snapshot, b: Snapshot, presetId?: string) {
  const ids = new Set([...a.presets.keys(), ...b.presets.keys()]);
  if (presetId && !ids.has(presetId))
    throw new Error(`Unknown preset ${presetId}`);
  const presets = [...ids]
    .filter((id) => !presetId || id === presetId)
    .map((id) => comparePreset(a, b, id));
  const defaultTransition =
    !presetId && a.info.defaultPresetId !== b.info.defaultPresetId
      ? comparePreset(a, b, a.info.defaultPresetId, b.info.defaultPresetId)
      : null;
  const all = defaultTransition ? [...presets, defaultTransition] : presets;
  return {
    schemaVersion: 'ranking-review-v1',
    before: references(
      a,
      all.flatMap((p) => [p.before, p.comparison?.fixed?.before]),
    ),
    after: references(
      b,
      all.flatMap((p) => [
        p.after,
        p.comparison?.fixed?.after,
        p.comparison?.fixed?.afterEffort,
      ]),
    ),
    presets,
    defaultTransition,
  };
}
export type Review = ReturnType<typeof review>;
