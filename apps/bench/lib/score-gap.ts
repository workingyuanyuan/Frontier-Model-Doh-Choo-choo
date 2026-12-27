import type { DimensionId } from '@llm-bench/benchmark-data';
import mapping from '../../../data/mappings/benchmarks-v2.json';
import type { DashboardEvidence } from './dashboard-data';
import type { LeaderboardRow, PresetProductVersion } from './view-model';
import {
  applyQuality,
  checkScore,
  commonTests,
  evidenceGrid,
  sameIds,
  scoreTrace,
  verifyTrace,
} from './score-trace';

export interface WithoutTest {
  leftScore: number | null;
  rightScore: number | null;
  leftRank: number | null;
  rightRank: number | null;
  gap: number | null;
  flips: boolean;
  added: TestPair[];
  dropped: string[];
  benchmarkCount: number;
  dimensionWeight: number;
  totalWeight: number;
}

interface TestPair {
  benchmarkId: string;
  share: number;
  leftScore: number;
  rightScore: number;
  leftEvidence: DashboardEvidence[];
  rightEvidence: DashboardEvidence[];
  contribution: number;
}

export interface GapTest extends TestPair {
  dimension: DimensionId;
  dimensionWeight: number;
  componentCount: number;
  without: WithoutTest;
}

export interface GapExplanation {
  left: LeaderboardRow;
  right: LeaderboardRow;
  gap: number;
  totalWeight: number;
  tests: GapTest[];
}

const manualOnly = new Set(
  mapping.benchmarks.filter((b) => b.comparisonOnly).map((b) => b.id),
);

/** The pair only chooses which rows to read. It never defines the intersection. */
export function explainGap(
  product: PresetProductVersion,
  rows: readonly LeaderboardRow[],
  dimensions: Record<string, DimensionId>,
  leftId: string,
  rightId: string,
): GapExplanation {
  const left = rows.find((r) => r.profileId === leftId);
  const right = rows.find((r) => r.profileId === rightId);
  if (
    !left ||
    !right ||
    left === right ||
    left.overallScore === null ||
    right.overallScore === null
  )
    throw new Error('Choose two different scored profiles on this board.');

  const { activePreset, benchmarkQuality } = product;
  const manual = activePreset.id === 'common-benchmarks';
  const grid = evidenceGrid(product, {
    profiles: new Set(rows.map((row) => row.profileId)),
    manual,
  });
  const pool = commonTests(
    grid,
    rows,
    dimensions,
    manual ? new Set() : manualOnly,
  );
  const ids = applyQuality(pool, dimensions, benchmarkQuality);
  if (!ids.length || !sameIds(ids, activePreset.benchmarkIds))
    throw new Error('Common tests do not match this board.');
  // Preserve the displayed summation order even on a custom comparison.
  const order = left.dimensions.map((d) => d.dimension);
  const score = (basis: string[]) =>
    scoreTrace(grid, rows, basis, dimensions, order);
  const baseline = score(ids);
  verifyTrace(baseline, rows);

  const gap = left.overallScore - right.overallScore;
  const pair = ({
    benchmarkId,
    share,
  }: Pick<TestPair, 'benchmarkId' | 'share'>): TestPair => {
    const a = grid.get(leftId)!.get(benchmarkId)!;
    const b = grid.get(rightId)!.get(benchmarkId)!;
    return {
      benchmarkId,
      share,
      leftScore: a.score,
      rightScore: b.score,
      leftEvidence: a.evidence,
      rightEvidence: b.evidence,
      contribution: (a.score - b.score) * share,
    };
  };
  const tests = baseline.tests.map((test): GapTest => {
    const { benchmarkId, dimension } = test;
    const remaining = applyQuality(
      pool.filter((id) => id !== benchmarkId),
      dimensions,
      benchmarkQuality,
    );
    const after = score(remaining);
    const l = after.rows.find((row) => row.profileId === leftId)!;
    const r = after.rows.find((row) => row.profileId === rightId)!;
    const next =
      l.overallScore === null || r.overallScore === null
        ? null
        : l.overallScore - r.overallScore;
    return {
      ...test,
      ...pair(test),
      without: {
        leftScore: l.overallScore,
        rightScore: r.overallScore,
        leftRank: l.rank,
        rightRank: r.rank,
        gap: next,
        flips:
          next !== null && ((gap > 0 && next < 0) || (gap < 0 && next > 0)),
        added: after.tests
          .filter((t) => !ids.includes(t.benchmarkId))
          .map(pair),
        dropped: ids.filter(
          (id) => id !== benchmarkId && !remaining.includes(id),
        ),
        benchmarkCount: remaining.length,
        dimensionWeight:
          after.tests.find((t) => t.dimension === dimension)?.dimensionWeight ??
          0,
        totalWeight: after.totalWeight,
      },
    };
  });
  checkScore(
    tests.reduce((total, t) => total + t.contribution, 0),
    gap,
    'Overall gap',
  );
  return { left, right, gap, totalWeight: baseline.totalWeight, tests };
}
