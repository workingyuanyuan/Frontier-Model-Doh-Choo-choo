import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { DimensionId } from '@llm-bench/benchmark-data';
import { productFixture } from '../test/fixture';
import { buildCommonComparison } from './common-benchmarks';
import { explainGap, prepareGap, verifyPublishedBoards } from './score-gap';
import { loadProductVersion } from './load-product-version';
import { withActivePreset } from './view-model';

type Scores = [number, number, number];
type Input = [string, DimensionId, Scores, string?];

// A pinned effort has the same model ID as its peer. The third row can
// exclude tests that the two pinned profiles have in common.
function manual(inputs: Input[], remove?: string) {
  const profiles = ['one-high', 'one-low', 'two-high'].map((id) => ({
    ...productFixture.profiles[0]!,
    id,
    modelId: id.split('-')[0]!,
  }));
  const dimensions = Object.fromEntries(inputs.map(([id, d]) => [id, d]));
  const example = productFixture.evidence[0]!;
  const evidence = profiles.flatMap(({ id, modelId }, i) =>
    inputs
      .filter(([b]) => b !== remove)
      .map(([benchmarkId, , scores, metric = 'accuracy']) => ({
        ...example,
        id: `${id}:${benchmarkId}:${metric}`,
        benchmarkId,
        model: { profileId: id, canonicalModelId: modelId, rawName: id },
        metric: {
          ...example.metric,
          id: metric,
          unit: i === 2 && benchmarkId === 'mismatch' ? 'other' : '%',
        },
        normalizedScore: scores[i]!,
        inclusion: 'INCLUDED' as const,
        exclusionReason: null,
      })),
  );
  const selected = evidence.map((e) => e.id);
  if (evidence.length)
    evidence.push({ ...evidence[0]!, id: 'not-current', normalizedScore: 100 });
  const source = {
    ...productFixture,
    profiles,
    evidence,
    comparisonEvidenceIds: selected,
    benchmarkQuality: {
      reviewedAt: '2026-01-01',
      evidencePath: 'fixture',
      excludedBenchmarkIds: ['excluded'],
      limitedBenchmarkIds: ['limit', 'reserve'],
      minOtherBenchmarksPerLimited: 2,
    },
  };
  const { product } = buildCommonComparison(
    source,
    ['one', 'two'],
    { one: 'one-high', two: 'two-high' },
    dimensions,
    [],
    ['one-low'],
  );
  return { product, dimensions, rows: product.leaderboard };
}

function pair({ product, dimensions, rows }: ReturnType<typeof manual>) {
  return explainGap(product, rows, dimensions, 'one-high', 'one-low');
}

describe('explaining Overall', () => {
  it('keeps the entire board, the exact winning metrics, and one weight per design', () => {
    const board = manual([
      ['mismatch', 'language', [100, 0, 50]],
      ['excluded', 'coding', [0, 100, 0]],
      ['a', 'agentic', [0, 45, 70]],
      ['a', 'agentic', [100, 55, 70], 'second'],
      ['b', 'coding', [100, 0, 60]],
      ['c', 'coding', [0, 90, 60]],
      ['d', 'coding', [0, 0, 60]],
    ]);
    const result = pair(board);
    expect(result.tests.map((t) => t.benchmarkId)).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
    expect(result.tests[0]).toMatchObject({
      leftScore: 50,
      rightScore: 50,
      share: 1 / 3,
      contribution: 0,
    });
    expect(result.tests[0]!.leftEvidence.map((e) => e.id)).toEqual([
      'one-high:a:accuracy',
      'one-high:a:second',
    ]);
    expect(result.tests[1]!.contribution).toBeCloseTo(100 / 4.5);
    expect(result.tests[1]!.without).toMatchObject({
      flips: true,
      leftRank: 3,
      rightRank: 2,
    });
    expect(result.gap).toBeCloseTo(10 / 4.5);
    expect(() =>
      explainGap(
        board.product,
        board.rows,
        board.dimensions,
        'one-high',
        'one-high',
      ),
    ).toThrow();
    board.rows[0]!.evidenceResultIds[0] = 'not-current';
    expect(() => pair(board)).toThrow(/results disagree/u);
  });

  it('reapplies the limited share, including collateral removals and replacements', () => {
    const { tests } = pair(
      manual([
        ['reserve', 'coding', [10, 80, 30]],
        ['limit', 'coding', [90, 0, 30]],
        ['a', 'coding', [20, 10, 30]],
        ['b', 'coding', [0, 20, 30]],
      ]),
    );
    expect(tests.find((t) => t.benchmarkId === 'a')!.without).toMatchObject({
      dropped: ['limit'],
      dimensionWeight: 0.5,
      benchmarkCount: 1,
      leftScore: 0,
      rightScore: 20,
      flips: true,
    });
    expect(tests.find((t) => t.benchmarkId === 'limit')!.without).toMatchObject(
      {
        added: [
          {
            benchmarkId: 'reserve',
            leftScore: 10,
            rightScore: 80,
            leftEvidence: [{ id: 'one-high:reserve:accuracy' }],
          },
        ],
        benchmarkCount: 3,
        leftScore: 10,
        rightScore: 110 / 3,
        flips: true,
      },
    );
  });

  it('distinguishes a tie from a flip, an unscored board and a sub-display lead', () => {
    const tie = pair(manual([['a', 'reasoning', [50, 50, 30]]]));
    expect(tie.gap).toBe(0);
    expect(tie.tests[0]!.without).toMatchObject({
      leftScore: null,
      rightRank: null,
      gap: null,
      flips: false,
    });
    const near = pair(
      manual([
        ['a', 'reasoning', [50, 50.0001, 30]],
        ['b', 'reasoning', [30, 30, 50]],
      ]),
    );
    expect(near.gap).toBeLessThan(0);
    expect(near.tests[0]!.without).toMatchObject({ gap: 0, flips: false });
  });

  it('reconciles every deletion with a fresh custom comparison, including ranks and nulls', () => {
    const score = fc.integer({ min: 0, max: 100 });
    fc.assert(
      fc.property(
        fc.array(fc.tuple(score, score, score), { minLength: 1, maxLength: 9 }),
        (scores) => {
          const tests: Input[] = scores.map((s, i) => [
            ['a', 'b', 'limit', 'reserve'][i] ?? `test-${i}`,
            i < 4 ? 'agentic' : 'coding',
            s,
          ]);
          const result = pair(manual(tests));
          expect(
            result.tests.reduce((s, t) => s + t.contribution, 0),
          ).toBeCloseTo(result.gap, 10);
          for (const { benchmarkId, without } of result.tests) {
            const { rows } = manual(tests, benchmarkId);
            const a = rows.find((r) => r.profileId === 'one-high')!,
              b = rows.find((r) => r.profileId === 'one-low')!;
            expect(without).toMatchObject({
              leftScore: a.overallScore,
              rightScore: b.overallScore,
              leftRank: a.rank,
              rightRank: b.rank,
            });
          }
        },
      ),
    );
  });

  it('rejects an incompatible scored metric before export, including non-default presets', () => {
    const { product, dimensions } = manual([['core', 'coding', [80, 70, 50]]]);
    const preset = { ...product.activePreset, id: 'coverage-3' };
    const first = {
      ...preset,
      id: 'coverage-2',
      targetModelCount: 2,
      leaderboard: preset.leaderboard.filter((r) => r.profileId !== 'two-high'),
    };
    const published = {
      ...product,
      defaultPresetId: first.id,
      presets: [first, preset],
    };
    verifyPublishedBoards(published, dimensions);
    published.evidence.find(
      (e) => e.model.profileId === 'two-high',
    )!.metric.unit = 'ratio';
    expect(() => verifyPublishedBoards(published, dimensions)).toThrow(
      /Incompatible metric.*core/,
    );
  });

  it('reuses the full board for swaps and for a different pair', () => {
    const { product, dimensions, rows } = manual([
      ['a', 'coding', [90, 80, 70]],
      ['b', 'coding', [10, 15, 45]],
    ]);
    const read = prepareGap(product, rows, dimensions);
    const ab = read('one-high', 'one-low');
    const ba = read('one-low', 'one-high');
    expect(ba.gap).toBe(-ab.gap);
    expect(ba.tests[0]!.without.leftRank).toBe(ab.tests[0]!.without.rightRank);
    expect(read('two-high', 'one-low')).toEqual(
      explainGap(product, rows, dimensions, 'two-high', 'one-low'),
    );
  });

  it('checks every published basis against the contributing IDs, dimensions and totals', () => {
    const { product, benchmarkDimensions } = loadProductVersion();
    for (const preset of product.presets) {
      const rows = preset.leaderboard;
      if (rows.length < 2) continue;
      const result = explainGap(
        withActivePreset(product, preset.id),
        rows,
        benchmarkDimensions,
        rows[0]!.profileId,
        rows[1]!.profileId,
      );
      expect(result.tests.map((t) => t.benchmarkId).sort()).toEqual(
        preset.benchmarkIds.toSorted(),
      );
      expect(result.tests.reduce((s, t) => s + t.share, 0)).toBeCloseTo(1, 12);
    }
  });
});
