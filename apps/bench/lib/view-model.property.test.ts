// Regression properties for the dashboard view model. Each property names the
// fix commit it guards; docs/testing/regression-properties.md maps every fix.
import { DIMENSION_IDS } from '@llm-bench/benchmark-data';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { productFixture } from '../test/fixture';
import {
  buildWeightedCostCurve,
  getDeveloperModelRows,
  resolveSelectedProfileId,
  type LeaderboardRow,
  type PresetProductVersion,
} from './view-model';

type Product = PresetProductVersion;
type Profile = Product['profiles'][number];
type Evidence = Product['evidence'][number];
type Cost = Product['costs'][number];

const MODELS = ['m1', 'm2', 'm3', 'm4'] as const;
const EFFORTS = ['low', 'medium', 'high', 'max'] as const;
const BENCHMARKS = ['b1', 'b2', 'b3', 'b4'] as const;

const profileTemplate = productFixture.profiles[0]!;
const evidenceTemplate = productFixture.evidence[0]!;
const costTemplate = productFixture.costs.find(
  ({ costType }) => costType === 'MEASURED_TASK',
)!;

const makeProfile = (modelId: string, effort: string): Profile => ({
  ...profileTemplate,
  id: `${modelId}-${effort}`,
  modelId,
  providerId: `provider-${modelId}`,
  displayName: `Model ${modelId} · ${effort}`,
  baseModelName: `Model ${modelId}`,
  attributes: { ...profileTemplate.attributes, effort },
});

const makeRow = (
  modelId: string,
  profileId: string,
  overallScore: number | null,
  completeDimensions = true,
): LeaderboardRow => ({
  modelId,
  profileId,
  rank: null,
  overallScore,
  dimensions: DIMENSION_IDS.map((dimension, index) => ({
    dimension,
    score: completeDimensions || index > 0 ? 50 : null,
    componentCount: 1,
  })),
  evidenceResultIds: [],
});

const makeEvidence = (
  id: string,
  profileId: string,
  benchmarkId: string,
  inclusion: 'INCLUDED' | 'EXCLUDED',
  normalizedScore: number | null,
): Evidence => ({
  ...evidenceTemplate,
  id,
  benchmarkId,
  inclusion,
  normalizedScore,
  model: {
    ...evidenceTemplate.model,
    profileId,
    canonicalModelId: profileId.split('-')[0]!,
  },
});

const product = (parts: Partial<Product>): Product => ({
  ...productFixture,
  frontier: [],
  costs: [],
  evidence: [],
  ...parts,
});

/** Profiles of a model: a non-empty subset of the efforts, in random order. */
const profilesArb = fc
  .tuple(
    ...MODELS.map((modelId) =>
      fc
        .subarray([...EFFORTS])
        .map((efforts) =>
          efforts.map((effort) => makeProfile(modelId, effort)),
        ),
    ),
  )
  .map((lists) => lists.flat());

const overallArb = fc.option(fc.double({ min: 1, max: 100, noNaN: true }), {
  nil: null,
});

const shuffled = <T>(items: readonly T[], seed: readonly number[]): T[] =>
  items
    .map((item, index) => ({
      item,
      key: seed[index % Math.max(seed.length, 1)] ?? 0,
      index,
    }))
    .sort((a, b) => a.key - b.key || a.index - b.index)
    .map(({ item }) => item);

describe('selected profile fallback', () => {
  it('keeps a requested effort only while the product still has it for that model, and otherwise falls back to the representative (fix 81ea945-a)', () => {
    fc.assert(
      fc.property(
        profilesArb,
        fc.constantFrom(...MODELS),
        fc.oneof(
          fc.constant(undefined),
          fc
            .constantFrom(...MODELS)
            .chain((modelId) =>
              fc
                .constantFrom(...EFFORTS)
                .map((effort) => `${modelId}-${effort}`),
            ),
          fc.string({ maxLength: 6 }),
        ),
        fc.constantFrom(...EFFORTS),
        (profiles, modelId, requested, representativeEffort) => {
          const representative = `${modelId}-${representativeEffort}`;
          const resolved = resolveSelectedProfileId(
            product({ profiles }),
            modelId,
            requested,
            representative,
          );
          const offered = profiles.some(
            (profile) =>
              profile.id === requested && profile.modelId === modelId,
          );
          expect(resolved).toBe(offered ? requested : representative);
        },
      ),
      {
        examples: [
          // A preset dropped m1-high while the user had it selected.
          [[makeProfile('m1', 'max')], 'm1', 'm1-high', 'max'],
        ],
      },
    );
  });
});

interface DeveloperCase {
  profiles: Profile[];
  /** Leaderboard rows, including rows for profiles the product lacks. */
  rows: LeaderboardRow[];
  evidence: Evidence[];
  frontierModels: string[];
  displaySet: { benchmarkIds: string[] } | null;
  order: number[];
}

const developerCaseArb: fc.Arbitrary<DeveloperCase> = profilesArb.chain(
  (profiles) => {
    const known = profiles.map(({ id }) => id);
    const phantoms = MODELS.map((modelId) => `${modelId}-ghost`);
    const ids = [...known, ...phantoms];
    return fc.record({
      profiles: fc.constant(profiles),
      rows: fc
        .uniqueArray(fc.constantFrom(...ids), { maxLength: ids.length })
        .chain((rowIds) =>
          fc.tuple(
            ...rowIds.map((id) =>
              fc
                .tuple(overallArb, fc.boolean())
                .map(([overall, complete]) =>
                  makeRow(id.split('-')[0]!, id, overall, complete),
                ),
            ),
          ),
        ),
      evidence: fc
        .array(
          fc.record({
            profileId: fc.constantFrom(...ids),
            benchmarkId: fc.constantFrom(...BENCHMARKS),
            inclusion: fc.constantFrom(
              'INCLUDED' as const,
              'EXCLUDED' as const,
            ),
            score: fc.option(fc.integer({ min: 0, max: 100 }), { nil: null }),
          }),
          { maxLength: 24 },
        )
        .map((rows) =>
          rows.map(({ profileId, benchmarkId, inclusion, score }, index) =>
            makeEvidence(`e${index}`, profileId, benchmarkId, inclusion, score),
          ),
        ),
      frontierModels: fc.subarray([...MODELS, 'phantom-model']),
      displaySet: fc.option(
        fc.subarray([...BENCHMARKS] as string[]).map((benchmarkIds) => ({
          benchmarkIds,
        })),
        { nil: null },
      ),
      order: fc.array(fc.nat(), { minLength: 1, maxLength: 8 }),
    });
  },
);

const developerProduct = (input: DeveloperCase, order?: number[]): Product => {
  const arrange = <T>(items: T[]) => (order ? shuffled(items, order) : items);
  return product({
    profiles: arrange(input.profiles),
    leaderboard: arrange(input.rows),
    evidence: arrange(input.evidence),
    frontier: input.frontierModels.map((modelId) => ({
      modelId,
      reasons: ['window'],
      externalCompositeScores: {},
    })),
  });
};

describe('developer mode rows', () => {
  it('gives every excluded model with a profile one row, on its own best-covered profile, and nothing else (fix 484b938, f2a9c7d)', () => {
    fc.assert(
      fc.property(developerCaseArb, (input) => {
        const { profiles, rows, evidence, displaySet } = input;
        const subject = developerProduct(input);
        const result = getDeveloperModelRows(subject, displaySet);

        // Independent reading of the inputs: what each profile lacks.
        const missing = (profileId: string) =>
          (displaySet?.benchmarkIds ?? []).filter(
            (benchmarkId) =>
              !evidence.some(
                (row) =>
                  row.model.profileId === profileId &&
                  row.benchmarkId === benchmarkId &&
                  row.inclusion === 'INCLUDED' &&
                  row.normalizedScore !== null,
              ),
          );
        const overall = (profileId: string) =>
          rows.find((row) => row.profileId === profileId)?.overallScore ?? null;
        const eligible = new Set(
          rows
            .filter(
              (row) =>
                displaySet !== null &&
                missing(row.profileId).length === 0 &&
                row.overallScore !== null &&
                row.dimensions.every(({ score }) => score !== null),
            )
            .map(({ modelId }) => modelId),
        );
        const expectedModels = [
          ...new Set(profiles.map(({ modelId }) => modelId)),
        ].filter((modelId) => !eligible.has(modelId));

        expect(result.map(({ modelId }) => modelId).toSorted()).toEqual(
          expectedModels.toSorted(),
        );
        result.forEach((row) => {
          expect(Object.keys(row).toSorted()).toEqual([
            'displayName',
            'missingBenchmarkIds',
            'modelId',
            'profileId',
          ]);
          // The row's profile exists and belongs to the row's model.
          const own = profiles.filter(({ modelId }) => modelId === row.modelId);
          expect(own.map(({ id }) => id)).toContain(row.profileId);
          expect(row.missingBenchmarkIds).toEqual(missing(row.profileId));
          // No other effort of the model covers more of the display set;
          // ties go to the higher Overall (null lowest), then the profile id.
          own.forEach(({ id }) => {
            const gap = missing(id).length - row.missingBenchmarkIds.length;
            expect(gap).toBeGreaterThanOrEqual(0);
            if (gap > 0 || id === row.profileId) return;
            const mine = overall(row.profileId) ?? Number.NEGATIVE_INFINITY;
            const theirs = overall(id) ?? Number.NEGATIVE_INFINITY;
            expect(mine).toBeGreaterThanOrEqual(theirs);
            if (mine === theirs)
              expect(row.profileId.localeCompare(id)).toBeLessThan(0);
          });
        });
        // The input order of profiles, rows and evidence does not matter.
        expect(
          getDeveloperModelRows(
            developerProduct(input, input.order),
            displaySet,
          ),
        ).toEqual(result);
      }),
      {
        examples: [
          [
            {
              // 484b938: a leaderboard row whose profile the product lacks.
              // f2a9c7d: m1-high has the higher Overall, m1-max covers more.
              profiles: [makeProfile('m1', 'high'), makeProfile('m1', 'max')],
              rows: [
                makeRow('m1', 'm1-high', 90, false),
                makeRow('m1', 'm1-max', 80, false),
                makeRow('m2', 'm2-ghost', 70, false),
              ],
              evidence: [
                makeEvidence('e1', 'm1-max', 'b1', 'INCLUDED', 50),
                makeEvidence('e2', 'm1-max', 'b2', 'INCLUDED', 50),
                makeEvidence('e3', 'm1-high', 'b1', 'INCLUDED', 50),
              ],
              frontierModels: ['m1', 'phantom-model'],
              displaySet: { benchmarkIds: ['b1', 'b2', 'b3'] },
              order: [0],
            },
          ],
        ],
      },
    );
  });
});

const COST_WEIGHTS = { livebench: 1 / 3, deepswe: 1 / 3, 'arc-prize': 1 / 3 };
const COST_SOURCES = Object.keys(COST_WEIGHTS);

const makeCost = (
  profileId: string,
  sourceId: string,
  cost: number,
  performance: number | null,
): Cost => ({
  ...costTemplate,
  modelId: profileId.split('-')[0]!,
  profileId,
  sourceId,
  cost,
  performance,
  benchmarkId: sourceId,
  benchmarkVersion: null,
  metricId: `${sourceId}-task-cost`,
  sourceUrl: `https://example.com/${sourceId}`,
});

interface CostCase {
  profiles: Profile[];
  rows: LeaderboardRow[];
  costs: Cost[];
  performances: (number | null)[];
}

const costCaseArb: fc.Arbitrary<CostCase> = profilesArb.chain((profiles) => {
  const ids = profiles.map(({ id }) => id);
  return fc.record({
    profiles: fc.constant(profiles),
    // Some profiles are unranked; ranked ones may lack an Overall.
    rows: fc
      .subarray(ids)
      .chain((ranked) =>
        fc.tuple(
          ...ranked.map((id) =>
            overallArb.map((overall) =>
              makeRow(id.split('-')[0]!, id, overall),
            ),
          ),
        ),
      ),
    costs: fc
      .array(
        fc.record({
          profileId: ids.length
            ? fc.constantFrom(...ids)
            : fc.constant('m1-max'),
          sourceId: fc.constantFrom(...COST_SOURCES),
          cost: fc.double({ min: 0.01, max: 50, noNaN: true }),
          performance: fc.option(fc.integer({ min: 0, max: 100 }), {
            nil: null,
          }),
        }),
        { maxLength: 16 },
      )
      .map((rows) =>
        rows.map(({ profileId, sourceId, cost, performance }) =>
          makeCost(profileId, sourceId, cost, performance),
        ),
      ),
    performances: fc.array(
      fc.option(fc.integer({ min: 0, max: 100 }), { nil: null }),
      { minLength: 16, maxLength: 16 },
    ),
  });
});

describe('weighted cost curve', () => {
  it('plots a model at its representative Overall, never at 0 for a missing Overall, whatever the cost records claim (fix 330e0c4-b)', () => {
    fc.assert(
      fc.property(costCaseArb, ({ profiles, rows, costs, performances }) => {
        const subject = product({ profiles, leaderboard: rows, costs });
        const curve = buildWeightedCostCurve(subject, COST_WEIGHTS);

        const bestOverall = (modelId: string) =>
          Math.max(
            Number.NEGATIVE_INFINITY,
            ...rows
              .filter(
                (row) => row.modelId === modelId && row.overallScore !== null,
              )
              .map((row) => row.overallScore!),
          );
        const expectedModels = MODELS.filter(
          (modelId) =>
            Number.isFinite(bestOverall(modelId)) &&
            costs.some((cost) =>
              rows.some(
                (row) =>
                  row.profileId === cost.profileId &&
                  row.modelId === modelId &&
                  row.overallScore !== null,
              ),
            ),
        );
        expect(curve.map(({ modelId }) => modelId).toSorted()).toEqual(
          [...expectedModels].toSorted(),
        );
        curve.forEach((point) => {
          expect(Number.isFinite(point.performance)).toBe(true);
          expect(point.performance).toBe(bestOverall(point.modelId));
        });
        // The Overall stored on a cost record never moves a point.
        const restated = costs.map((cost, index) => ({
          ...cost,
          performance: performances[index] ?? null,
        }));
        expect(
          buildWeightedCostCurve(
            product({ profiles, leaderboard: rows, costs: restated }),
            COST_WEIGHTS,
          ),
        ).toEqual(curve);
      }),
      {
        examples: [
          [
            {
              // m1 is ranked without an Overall: it used to be plotted at 0.
              profiles: [makeProfile('m1', 'max'), makeProfile('m2', 'max')],
              rows: [
                makeRow('m1', 'm1-max', null),
                makeRow('m2', 'm2-max', 80),
              ],
              costs: [
                makeCost('m1-max', 'deepswe', 2, null),
                makeCost('m2-max', 'deepswe', 4, 80),
              ],
              performances: Array.from({ length: 16 }, () => 0),
            },
          ],
        ],
      },
    );
  });
});
