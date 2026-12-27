import type {
  BenchmarkQualityPolicy,
  DimensionId,
} from '@llm-bench/benchmark-data';
import type { DashboardEvidence, DashboardProduct } from './dashboard-data';
import type { LeaderboardRow } from './view-model';

export type Dimensions = Readonly<Record<string, DimensionId>>;
export type Member = Pick<LeaderboardRow, 'modelId' | 'profileId'>;
export type Quality = Pick<
  BenchmarkQualityPolicy,
  | 'excludedBenchmarkIds'
  | 'limitedBenchmarkIds'
  | 'minOtherBenchmarksPerLimited'
>;

interface Cell {
  score: number;
  signature: string;
  evidence: DashboardEvidence[];
}

export type Grid = Map<string, Map<string, Cell>>;

const sum = (scores: number[]) => scores.reduce((a, b) => a + b, 0);

// The product retains losing measurements for audit. Only the published
// selection is authoritative: timestamps needed to choose again are gone.
export function evidenceGrid(
  product: Pick<DashboardProduct, 'comparisonEvidenceIds' | 'evidence'>,
  {
    profiles,
    manual = false,
  }: {
    profiles?: ReadonlySet<string>;
    manual?: boolean;
  } = {},
): Grid {
  const winners = new Set(product.comparisonEvidenceIds);
  const grid: Grid = new Map();
  const seen = new Set<string>();
  const selected = product.evidence.filter(
    (e) =>
      winners.has(e.id) &&
      (!profiles || (e.model.profileId && profiles.has(e.model.profileId))),
  );
  // Presets sum in result-identity order. Manual comparisons keep the product's
  // evidence order. Match both even for ties decided at floating-point precision.
  const key = (e: DashboardEvidence) =>
    [e.benchmarkId, e.model.profileId, e.metric.id].join('\u001f');
  if (!manual) selected.sort((a, b) => key(a).localeCompare(key(b)));
  for (const row of selected) {
    const { profileId } = row.model;
    const score = row.normalizedScore;
    if (
      !profileId ||
      row.inclusion !== 'INCLUDED' ||
      score === null ||
      !Number.isFinite(score) ||
      score < 0 ||
      score > 100
    )
      throw new Error(`Invalid selected result ${row.id}`);
    if (seen.has(row.id)) throw new Error(`Duplicate result ${row.id}`);
    seen.add(row.id);
    const cells = grid.get(profileId) ?? new Map<string, Cell>();
    const cell = cells.get(row.benchmarkId) ?? {
      score: 0,
      signature: '',
      evidence: [],
    };
    if (cell.evidence.some((e) => e.metric.id === row.metric.id))
      throw new Error(
        `Duplicate selected metric for ${profileId}/${row.benchmarkId}`,
      );
    cell.evidence.push(row);
    cells.set(row.benchmarkId, cell);
    grid.set(profileId, cells);
  }
  if (
    !profiles &&
    (seen.size !== winners.size ||
      seen.size !== product.comparisonEvidenceIds?.length)
  )
    throw new Error('Missing or duplicate selected result ID');
  for (const cells of grid.values()) {
    for (const cell of cells.values()) {
      cell.score =
        sum(cell.evidence.map((row) => row.normalizedScore!)) /
        cell.evidence.length;
      cell.signature = JSON.stringify(
        cell.evidence
          .map(({ metric: m }) =>
            JSON.stringify([m.id, m.unit, m.higherIsBetter]),
          )
          .sort(),
      );
    }
  }
  return grid;
}

export function commonTests(
  grid: Grid,
  members: readonly Member[],
  dimensions: Dimensions,
  comparisonOnly: ReadonlySet<string>,
) {
  const profiles = members.map(({ profileId }) => grid.get(profileId));
  const first = profiles[0];
  if (!first) return [];
  return [...first.keys()]
    .filter(
      (id) =>
        Object.hasOwn(dimensions, id) &&
        !comparisonOnly.has(id) &&
        profiles.every(
          (profile) => profile?.get(id)?.signature === first.get(id)!.signature,
        ),
    )
    .sort();
}

// Always apply this *after* intersection or deletion. A regular test can
// support a limited one, and a different limited test can take a vacant slot.
export function applyQuality(
  ids: readonly string[],
  dimensions: Dimensions,
  quality?: Quality,
): string[] {
  if (!quality) return [...ids].sort();
  const allowed = ids.filter(
    (id) => !quality.excludedBenchmarkIds.includes(id),
  );
  const limited = new Set(quality.limitedBenchmarkIds);
  const regular = allowed.filter((id) => !limited.has(id));
  const counts = new Map<DimensionId, number>();
  for (const id of regular) {
    const dimension = dimensions[id]!;
    counts.set(dimension, (counts.get(dimension) ?? 0) + 1);
  }
  for (const id of allowed.filter((id) => limited.has(id)).sort()) {
    const dimension = dimensions[id]!;
    const slots = counts.get(dimension) ?? 0;
    if (slots < quality.minOtherBenchmarksPerLimited) continue;
    counts.set(dimension, slots - quality.minOtherBenchmarksPerLimited);
    regular.push(id);
  }
  return regular.sort();
}

interface TestWeight {
  benchmarkId: string;
  dimension: DimensionId;
  dimensionWeight: number;
  componentCount: number;
  share: number;
}

export interface TraceRow extends Member {
  rank: number | null;
  overallScore: number | null;
  dimensions: LeaderboardRow['dimensions'];
  cells: {
    benchmarkId: string;
    score: number;
    points: number;
    resultIds: string[];
  }[];
}

export interface ScoreTrace {
  totalWeight: number;
  tests: TestWeight[];
  rows: TraceRow[];
}

/** Read-only audit calculation. A missing cell is never scored as zero. */
export function scoreTrace(
  grid: Grid,
  members: readonly Member[],
  ids: readonly string[],
  dimensions: Dimensions,
  order: readonly DimensionId[],
): ScoreTrace {
  const groups = order.flatMap((dimension) => {
    const tests = ids.filter((id) => dimensions[id] === dimension);
    return tests.length
      ? [{ dimension, tests, weight: tests.length === 1 ? 0.5 : 1 }]
      : [];
  });
  const totalWeight = sum(groups.map((g) => g.weight));
  const tests = groups.flatMap(({ dimension, tests, weight }) =>
    tests.map((benchmarkId) => ({
      benchmarkId,
      dimension,
      dimensionWeight: weight,
      componentCount: tests.length,
      share: weight / (totalWeight * tests.length),
    })),
  );
  if (tests.length !== ids.length || new Set(ids).size !== ids.length)
    throw new Error('Unmapped or duplicate benchmark in scoring basis');
  const rows = members.map(({ modelId, profileId }): TraceRow => {
    const evidence = grid.get(profileId);
    const cells = tests.map(({ benchmarkId, share }) => {
      const cell = evidence?.get(benchmarkId);
      if (
        !cell ||
        cell.evidence.some((e) => e.model.canonicalModelId !== modelId)
      )
        throw new Error(
          `Missing or mismatched evidence for ${profileId}/${benchmarkId}`,
        );
      return {
        benchmarkId,
        score: cell.score,
        points: cell.score * share,
        resultIds: cell.evidence.map((e) => e.id),
      };
    });
    const scores = groups.map(({ dimension, tests }) => ({
      dimension,
      score:
        sum(
          [...evidence!.keys()]
            .filter((id) => tests.includes(id))
            .map((id) => evidence!.get(id)!.score),
        ) / tests.length,
      componentCount: tests.length,
    }));
    return {
      modelId,
      profileId,
      rank: null,
      overallScore: totalWeight
        ? sum(scores.map((d, i) => d.score * groups[i]!.weight)) / totalWeight
        : null,
      dimensions: scores,
      cells,
    };
  });
  rows.sort(
    (a, b) =>
      (b.overallScore ?? -Infinity) - (a.overallScore ?? -Infinity) ||
      a.profileId.localeCompare(b.profileId),
  );
  rows.forEach((row, i) => {
    if (row.overallScore !== null) row.rank = i + 1;
  });
  return { totalWeight, tests, rows };
}

export const sameIds = (left: readonly string[], right: readonly string[]) =>
  JSON.stringify(left.toSorted()) === JSON.stringify(right.toSorted());

// Tolerance is only for arithmetic checks. Winners and ranks are never rounded.
export function checkScore(
  actual: number | null,
  expected: number | null,
  label: string,
) {
  if (actual === expected) return;
  if (
    actual !== null &&
    expected !== null &&
    Math.abs(actual - expected) <= 1e-10
  )
    return;
  throw new Error(`${label}: recalculated ${actual}, expected ${expected}`);
}

export function verifyTrace(
  trace: ScoreTrace,
  rows: readonly LeaderboardRow[],
) {
  const expected = new Map(rows.map((row) => [row.profileId, row]));
  if (expected.size !== rows.length || trace.rows.length !== rows.length)
    throw new Error('Invalid profile set');
  for (const row of trace.rows) {
    const original = expected.get(row.profileId);
    if (
      !original ||
      row.modelId !== original.modelId ||
      row.rank !== original.rank
    )
      throw new Error(`Profile or rank mismatch for ${row.profileId}`);
    if (
      !sameIds(
        row.cells.flatMap((c) => c.resultIds),
        original.evidenceResultIds,
      )
    )
      throw new Error(`Contributing results disagree for ${row.profileId}`);
    checkScore(row.overallScore, original.overallScore, row.profileId);
    if (row.cells.length)
      checkScore(
        sum(row.cells.map((c) => c.points)),
        row.overallScore,
        `${row.profileId} points`,
      );
    if (row.dimensions.length !== original.dimensions.length)
      throw new Error(`Dimension count mismatch for ${row.profileId}`);
    for (const { dimension, componentCount, score } of row.dimensions) {
      const target = original.dimensions.find((d) => d.dimension === dimension);
      if (!target || target.componentCount !== componentCount)
        throw new Error(
          `Mismatched components for ${row.profileId}/${dimension}`,
        );
      checkScore(score, target.score, `${row.profileId}/${dimension}`);
    }
  }
}
