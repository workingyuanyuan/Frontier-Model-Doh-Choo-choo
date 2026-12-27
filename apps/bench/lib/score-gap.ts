import type { DimensionId } from '@llm-bench/benchmark-data';
import mapping from '../../../data/mappings/benchmarks-v2.json';
import type { DashboardEvidence, DashboardProduct } from './dashboard-data';
import type { LeaderboardRow, PresetProductVersion } from './view-model';
import {
  applyQuality,
  checkScore,
  evidenceGrid,
  scoreTrace,
  verifyBoard,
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

// At static export, share a single evidence index across every preset.
export function verifyPublishedBoards(
  product: DashboardProduct,
  dimensions: Record<string, DimensionId>,
) {
  const grid = evidenceGrid(product);
  for (const preset of product.presets) {
    verifyBoard(
      grid,
      preset.leaderboard,
      preset,
      dimensions,
      manualOnly,
      product.benchmarkQuality,
      preset.leaderboard[0]?.dimensions.map((d) => d.dimension) ?? [],
    );
  }
}

// Reuse one analysis for every choice of A and B on this board. Keep only
// score/rank pairs per removal, not a full copy of every row's evidence.
export function prepareGap(
  product: PresetProductVersion,
  rows: readonly LeaderboardRow[],
  dimensions: Record<string, DimensionId>,
) {
  const { activePreset, benchmarkQuality } = product;
  const manual = activePreset.id === 'common-benchmarks';
  const grid = evidenceGrid(product, {
    profiles: new Set(rows.map((row) => row.profileId)),
    manual,
  });
  // Manual comparisons use a different summation order from presets.
  const order = rows[0]?.dimensions.map((d) => d.dimension) ?? [];
  const {
    pool,
    ids,
    trace: baseline,
  } = verifyBoard(
    grid,
    rows,
    activePreset,
    dimensions,
    manual ? new Set() : manualOnly,
    benchmarkQuality,
    order,
  );

  const removals = baseline.tests.map((test) => {
    const { benchmarkId, dimension } = test;
    const remaining = applyQuality(
      pool.filter((id) => id !== benchmarkId),
      dimensions,
      benchmarkQuality,
    );
    const after = scoreTrace(grid, rows, remaining, dimensions, order);
    return {
      test,
      scores: new Map(
        after.rows.map(({ profileId, overallScore, rank }) => [
          profileId,
          { overallScore, rank },
        ]),
      ),
      added: after.tests.filter((t) => !ids.includes(t.benchmarkId)),
      dropped: ids.filter(
        (id) => id !== benchmarkId && !remaining.includes(id),
      ),
      benchmarkCount: remaining.length,
      dimensionWeight:
        after.tests.find((t) => t.dimension === dimension)?.dimensionWeight ??
        0,
      totalWeight: after.totalWeight,
    };
  });

  return (leftId: string, rightId: string): GapExplanation => {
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
    const tests = removals.map(
      ({
        test,
        scores,
        added,
        dropped,
        benchmarkCount,
        dimensionWeight,
        totalWeight,
      }): GapTest => {
        const l = scores.get(leftId)!;
        const r = scores.get(rightId)!;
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
            added: added.map(pair),
            dropped,
            benchmarkCount,
            dimensionWeight,
            totalWeight,
          },
        };
      },
    );
    checkScore(
      tests.reduce((total, t) => total + t.contribution, 0),
      gap,
      'Overall gap',
    );
    return { left, right, gap, totalWeight: baseline.totalWeight, tests };
  };
}

export function explainGap(
  product: PresetProductVersion,
  rows: readonly LeaderboardRow[],
  dimensions: Record<string, DimensionId>,
  leftId: string,
  rightId: string,
): GapExplanation {
  return prepareGap(product, rows, dimensions)(leftId, rightId);
}
