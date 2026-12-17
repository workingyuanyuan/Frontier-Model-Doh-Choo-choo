// Regression properties for the frontier cohort searches. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every
// fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  NoCommonTestsError,
  commonQualityBenchmarks,
  createAaCohorts,
  createCoverageCohorts,
} from './generate-frontier-set.js';
import type {
  BenchmarkDimensionMapping,
  BenchmarkQualityPolicy,
  CandidateResult,
} from './index.js';

const EVIDENCE_ID = `sha256:${'a'.repeat(64)}` as const;
const DIMENSIONS = ['reasoning', 'knowledge', 'coding', 'agentic'] as const;
const EFFORTS = ['max', 'xhigh', 'high'] as const;

const row = (
  profileId: string,
  benchmarkId: string,
  options: {
    sourceId?: string;
    metricId?: string;
    score?: number | null;
    included?: boolean;
  } = {},
): CandidateResult => {
  const {
    sourceId = 'org',
    metricId = 'score',
    score = 50,
    included = true,
  } = options;
  const [modelId, effort] = profileId.split('-') as [string, string];
  return {
    schemaVersion: 'candidate-result-v1',
    id: `${sourceId}:${benchmarkId}:${profileId}:${metricId}`,
    sourceId,
    sourceRole: 'INDEPENDENT',
    benchmarkId,
    benchmarkVersion: null,
    model: { rawName: modelId, canonicalModelId: modelId, profileId },
    profile: {
      effort,
      thinking: null,
      tools: null,
      harness: null,
      contextWindowTokens: null,
      quantization: null,
      attempts: null,
    },
    metric: {
      id: metricId,
      name: metricId,
      unit: 'percent',
      higherIsBetter: true,
    },
    rawScore: score ?? 0,
    normalizedScore: score,
    acquisitionStatus: 'FULL',
    inclusion: included ? 'INCLUDED' : 'EXCLUDED',
    exclusionReason: included ? null : 'Not comparable',
    sourceUrl: 'https://example.test/result',
    observedAt: '2026-01-01T00:00:00.000Z',
    sourcePublishedAt: null,
    evidenceIds: [EVIDENCE_ID],
    provenance: {
      rawScore: { evidenceId: EVIDENCE_ID, method: 'DOM', locator: '$' },
    },
  };
};

/**
 * A benchmark alphabet over four dimensions with quality rules: some tests
 * excluded, some limited, plus a comparison-only and an unmapped test that
 * never count. Usually a handful of tests; sometimes more than 32, so held
 * tests span several bitset words.
 */
const benchmarkSetup = fc
  .oneof(
    { arbitrary: fc.integer({ min: 2, max: 7 }), weight: 4 },
    { arbitrary: fc.integer({ min: 33, max: 40 }), weight: 1 },
  )
  .chain((count) => {
    const ids = Array.from(
      { length: count },
      (_, index) => `t${String(index).padStart(2, '0')}`,
    );
    return fc.record({
      ids: fc.constant(ids),
      dimensions: fc.array(fc.constantFrom(...DIMENSIONS), {
        minLength: count,
        maxLength: count,
      }),
      // The first two tests always count, so cohorts often share one.
      excluded: fc.subarray(ids.slice(2), {
        maxLength: Math.min(2, count - 2),
      }),
      limited: fc.subarray(ids.slice(2), {
        maxLength: Math.min(3, count - 2),
      }),
      minOtherBenchmarksPerLimited: fc.integer({ min: 1, max: 3 }),
    });
  })
  .map(
    ({ ids, dimensions, excluded, limited, minOtherBenchmarksPerLimited }) => {
      const mapping = {
        schemaVersion: 'benchmark-dimensions-v2',
        dimensions: [
          'reasoning',
          'knowledge',
          'comprehension',
          'coding',
          'agentic',
          'language',
        ],
        benchmarks: [
          ...ids.map((id, index) => ({
            id,
            primaryDimension: dimensions[index]!,
            secondaryDimensions: [],
          })),
          {
            id: 'cmp-only',
            primaryDimension: 'agentic',
            secondaryDimensions: [],
            comparisonOnly: true,
          },
        ],
      } as unknown as BenchmarkDimensionMapping;
      const quality: BenchmarkQualityPolicy = {
        reviewedAt: '2026-01-01',
        evidencePath: 'fixture',
        excludedBenchmarkIds: excluded,
        limitedBenchmarkIds: limited.filter((id) => !excluded.includes(id)),
        minOtherBenchmarksPerLimited,
      };
      return { ids, mapping, quality };
    },
  );

/** True `trueWeight` times for every false. */
const weighted = (trueWeight: number) =>
  fc.oneof(
    { arbitrary: fc.constant(true), weight: trueWeight },
    { arbitrary: fc.constant(false), weight: 1 },
  );

/** Null `weight` times as often as a value (five to one by default). */
const rarely = <T>(arbitrary: fc.Arbitrary<T>, weight = 5) =>
  fc.oneof({ arbitrary: fc.constant(null), weight }, { arbitrary, weight: 1 });

/** Rows for one profile holding `tests`, with the noise a source adds. */
const profileRows = (
  profileId: string,
  tests: readonly string[],
  noise: { duplicateMetric: string | null; unscored: string | null },
) => [
  ...tests.map((test) => row(profileId, test)),
  // Comparison-only, unmapped and unscored rows never count.
  row(profileId, 'cmp-only'),
  row(profileId, 'unmapped'),
  ...(noise.unscored === null
    ? []
    : [row(profileId, noise.unscored, { sourceId: 'other', score: null })]),
  // A second metric for one held test leaves the profile unusable.
  ...(noise.duplicateMetric === null || !tests.includes(noise.duplicateMetric)
    ? []
    : [row(profileId, noise.duplicateMetric, { metricId: 'second' })]),
];

/**
 * A coverage window of 2-5 models, each with 1-3 efforts in representative
 * order. A later effort often holds a subset of an earlier one (the dominated
 * efforts b30c5d7 prunes) or exactly the same tests.
 */
const coverageInput = benchmarkSetup.chain(({ ids, mapping, quality }) =>
  fc
    .array(
      fc.array(
        fc.record({
          tests: fc.subarray(ids, {
            minLength: Math.ceil((ids.length * 2) / 3),
          }),
          nested: fc.constantFrom('independent', 'subset', 'copy'),
          keep: fc.array(weighted(3), {
            minLength: ids.length,
            maxLength: ids.length,
          }),
          duplicateMetric: rarely(fc.constantFrom(...ids)),
          unscored: rarely(fc.constantFrom(...ids)),
        }),
        { minLength: 1, maxLength: 3 },
      ),
      { minLength: 2, maxLength: 5 },
    )
    .map((models) => {
      const candidates: CandidateResult[] = [];
      const window = models.map((efforts, modelIndex) => {
        const modelId = `m${modelIndex}`;
        const held: string[][] = [];
        const profileIds = efforts.map((effort, effortIndex) => {
          const profileId = `${modelId}-${EFFORTS[effortIndex]}`;
          const earlier = held[0];
          const tests =
            earlier === undefined || effort.nested === 'independent'
              ? effort.tests
              : effort.nested === 'copy'
                ? earlier
                : earlier.filter((test) => effort.keep[ids.indexOf(test)]);
          held.push(tests);
          candidates.push(...profileRows(profileId, tests, effort));
          return profileId;
        });
        return {
          modelId,
          profileId: profileIds[0]!,
          candidateProfiles: profileIds.map((profileId) => ({ profileId })),
        };
      });
      return { candidates, window, mapping, quality };
    }),
);
type CoverageInput =
  typeof coverageInput extends fc.Arbitrary<infer T> ? T : never;

const combinations = (size: number, count: number): number[][] =>
  size === 0
    ? [[]]
    : Array.from({ length: count }, (_, first) => first).flatMap((first) =>
        combinations(size - 1, count - first - 1).map((rest) => [
          first,
          ...rest.map((value) => value + first + 1),
        ]),
      );
const choices = (lengths: readonly number[]): number[][] =>
  lengths.reduce<number[][]>(
    (prefixes, length) =>
      prefixes.flatMap((prefix) =>
        Array.from({ length }, (_, option) => [...prefix, option]),
      ),
    [[]],
  );

/** Scores a set of profiles, or null when no cohort can be built from it. */
const tryCommon = (
  candidates: CandidateResult[],
  profileIds: string[],
  mapping: BenchmarkDimensionMapping,
  quality: BenchmarkQualityPolicy,
) => {
  try {
    return commonQualityBenchmarks(candidates, profileIds, mapping, quality);
  } catch (error) {
    if (
      error instanceof NoCommonTestsError ||
      (error instanceof Error && error.message.startsWith('Multiple current'))
    )
      return null;
    throw error;
  }
};

/**
 * Exhaustive reference for the coverage family: every N-subset of window
 * positions and every effort of each member, unpruned, scored by the public
 * intersection. Visiting subsets and efforts in lexicographic order and keeping
 * only strict improvements on (shared tests, active dimensions, fewer
 * non-representative efforts) applies the remaining two tie-breaks.
 */
const bruteForceCoverage = ({
  candidates,
  window,
  mapping,
  quality,
}: CoverageInput) => {
  const rowsOf = new Map<string, CandidateResult[]>();
  for (const candidate of candidates) {
    const id = candidate.model.profileId!;
    rowsOf.set(id, [...(rowsOf.get(id) ?? []), candidate]);
  }
  const cohorts = [];
  for (let size = 2; size <= window.length; size++) {
    let best:
      | {
          key: number[];
          positions: number[];
          profileIds: string[];
          benchmarkIds: string[];
        }
      | undefined;
    for (const positions of combinations(size, window.length)) {
      const members = positions.map((position) => window[position]!);
      for (const choice of choices(
        members.map(({ candidateProfiles }) => candidateProfiles.length),
      )) {
        const profileIds = choice.map(
          (option, depth) =>
            members[depth]!.candidateProfiles[option]!.profileId,
        );
        const result = tryCommon(
          profileIds.flatMap((id) => rowsOf.get(id) ?? []),
          profileIds,
          mapping,
          quality,
        );
        if (result === null) continue;
        const key = [
          result.benchmarkIds.length,
          result.activeDimensionIds.length,
          -choice.filter((option) => option !== 0).length,
        ];
        const gain = best
          ? (key
              .map((value, index) => value - best!.key[index]!)
              .find((difference) => difference !== 0) ?? 0)
          : 1;
        if (gain > 0)
          best = {
            key,
            positions,
            profileIds,
            benchmarkIds: result.benchmarkIds,
          };
      }
    }
    if (best === undefined) return 'throws' as const;
    cohorts.push({
      modelIds: best.positions.map((position) => window[position]!.modelId),
      profileIds: best.profileIds,
      benchmarkIds: best.benchmarkIds,
    });
  }
  return cohorts;
};

describe('createCoverageCohorts properties', () => {
  it('equals an exhaustive search over every subset and every effort, dominated and duplicate efforts included (fixes bdec2ed, b30c5d7)', () => {
    fc.assert(
      fc.property(coverageInput, (input) => {
        const expected = bruteForceCoverage(input);
        const run = () =>
          createCoverageCohorts(
            input.candidates,
            input.window,
            input.mapping,
            input.quality,
          );
        if (expected === 'throws') {
          expect(run).toThrow('shares a quality-feasible test');
          return;
        }
        expect(
          run().map(({ modelIds, profileIds, benchmarkIds }) => ({
            modelIds,
            profileIds,
            benchmarkIds,
          })),
        ).toEqual(expected);
      }),
    );
  });
});

/**
 * Ten AA leaders (m0 highest), each at its `max` profile, with a sibling
 * `high` profile. Profiles usually hold most tests; a second source may
 * measure the same test again with another score, and rows may be excluded,
 * unscored or carry a second metric.
 */
const leaderInput = benchmarkSetup.chain(({ ids, mapping, quality }) =>
  fc
    .array(
      fc.record({
        max: fc.array(weighted(19), {
          minLength: ids.length,
          maxLength: ids.length,
        }),
        high: fc.array(weighted(2), {
          minLength: ids.length,
          maxLength: ids.length,
        }),
        remeasured: fc.subarray(ids, { maxLength: 2 }),
        otherScore: fc.integer({ min: 0, max: 100 }),
        excluded: rarely(fc.constantFrom(...ids)),
        // Ten profiles: keep the chance that one is unusable moderate.
        duplicateMetric: rarely(fc.constantFrom(...ids), 40),
        unscored: rarely(fc.constantFrom(...ids)),
      }),
      { minLength: 10, maxLength: 10 },
    )
    .map((models) => {
      const candidates = models.flatMap((spec, index) => {
        const max = `m${index}-max`;
        const tests = ids.filter((_, test) => spec.max[test]);
        return [
          ...profileRows(max, tests, spec),
          ...ids
            .filter((_, test) => spec.high[test])
            .map((test) => row(`m${index}-high`, test)),
          ...spec.remeasured.map((test) =>
            row(max, test, { sourceId: 'second-org', score: spec.otherScore }),
          ),
          ...(spec.excluded === null
            ? []
            : [row(max, spec.excluded, { sourceId: 'x', included: false })]),
        ];
      });
      const leaders = models.map((_, index) => ({
        modelId: `m${index}`,
        profileId: `m${index}-max`,
      }));
      return { candidates, leaders, mapping, quality };
    }),
);

describe('createAaCohorts properties', () => {
  it('scores every AA prefix exactly as an independent intersection of its own profiles would (fix dacae82-b)', () => {
    fc.assert(
      fc.property(leaderInput, ({ candidates, leaders, mapping, quality }) => {
        const expected: unknown[] = [];
        let failure: string | undefined;
        for (let size = 2; size <= 10 && failure === undefined; size++) {
          const members = leaders.slice(0, size);
          const profileIds = members.map(({ profileId }) => profileId);
          try {
            expected.push({
              id: `aa-top-${size}`,
              family: 'aa-frontier',
              targetModelCount: size,
              modelIds: members.map(({ modelId }) => modelId),
              profileIds,
              ...commonQualityBenchmarks(
                candidates,
                profileIds,
                mapping,
                quality,
              ),
            });
          } catch (error) {
            failure = (error as Error).message;
          }
        }
        const run = () =>
          createAaCohorts(candidates, leaders, mapping, quality);
        if (failure === undefined) expect(run()).toEqual(expected);
        else expect(run).toThrow(failure);
      }),
    );
  });
});

describe('commonQualityBenchmarks properties', () => {
  it('counts a test as common only when each chosen profile itself holds a current score for it, never pooling another effort of the same model (fix 9fed0c4)', () => {
    fc.assert(
      fc.property(
        leaderInput,
        fc.subarray([...Array.from({ length: 10 }, (_, index) => index)], {
          minLength: 1,
        }),
        fc.array(fc.boolean(), { minLength: 40, maxLength: 40 }),
        ({ candidates, mapping, quality }, chosen, moved) => {
          const profileIds = chosen.map((index) => `m${index}-max`);
          const result = tryCommon(candidates, profileIds, mapping, quality);
          if (result === null) return;
          const holds = (profileId: string, benchmarkId: string) =>
            candidates.some(
              (candidate) =>
                candidate.model.profileId === profileId &&
                candidate.benchmarkId === benchmarkId &&
                candidate.inclusion === 'INCLUDED' &&
                candidate.normalizedScore !== null,
            );
          for (const benchmarkId of result.commonBeforeQuality)
            for (const profileId of profileIds)
              expect(
                holds(profileId, benchmarkId),
                `${profileId}/${benchmarkId}`,
              ).toBe(true);
          for (const { profileId, results } of result.profiles)
            for (const { resultId } of results)
              expect(
                candidates.find(({ id }) => id === resultId)?.model.profileId,
              ).toBe(profileId);
          // Re-filing some of the first profile's results under its sibling
          // effort can only remove those tests from the common set.
          const [first] = profileIds;
          const sibling = first!.replace(/-max$/u, '-high');
          const tests = [
            ...new Set(candidates.map((c) => c.benchmarkId)),
          ].sort();
          const movedTests = new Set(tests.filter((_, index) => moved[index]));
          const split = candidates.map((candidate) =>
            candidate.model.profileId === first &&
            movedTests.has(candidate.benchmarkId)
              ? {
                  ...candidate,
                  id: `${candidate.id}:moved`,
                  model: { ...candidate.model, profileId: sibling },
                }
              : candidate,
          );
          const after = tryCommon(split, profileIds, mapping, quality);
          if (after === null) return;
          for (const benchmarkId of after.commonBeforeQuality) {
            expect(result.commonBeforeQuality).toContain(benchmarkId);
            expect(movedTests.has(benchmarkId)).toBe(false);
          }
        },
      ),
      {
        // The slider promised a model whose efforts only together held every
        // test: m0 scores t00 at max and t01 at high.
        examples: [
          [
            {
              candidates: [
                row('m0-max', 't00'),
                row('m0-high', 't01'),
                row('m1-max', 't00'),
                row('m1-max', 't01'),
              ],
              leaders: [],
              mapping: {
                schemaVersion: 'benchmark-dimensions-v2',
                dimensions: [...DIMENSIONS],
                benchmarks: ['t00', 't01'].map((id) => ({
                  id,
                  primaryDimension: 'reasoning',
                  secondaryDimensions: [],
                })),
              } as unknown as BenchmarkDimensionMapping,
              quality: {
                reviewedAt: '2026-01-01',
                evidencePath: 'fixture',
                excludedBenchmarkIds: [],
                limitedBenchmarkIds: [],
                minOtherBenchmarksPerLimited: 1,
              },
            },
            [0, 1],
            Array.from({ length: 40 }, () => false),
          ],
        ],
      },
    );
  });
});
