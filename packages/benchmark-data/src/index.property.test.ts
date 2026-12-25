// Regression properties for scoring, selection and product assembly in
// index.ts. Each property names the fix commit it guards;
// docs/REGRESSION_PROPERTIES.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  applyProductProfilePolicy,
  applyProductProfilePolicyToCosts,
  buildFrontierSet,
  buildProduct,
  buildProductVersion,
  decideProductEffort,
  deriveModelProfiles,
  isModelQualified,
  isReleaseDateQualified,
  normalizeProductEffort,
  ProductCostSchema,
  selectCurrentResults,
  verifyProductVersion,
  type CandidateResult,
  type CostRecord,
  type EffortResolutionInput,
  type ModelCatalog,
  type ModelHighestTierLabel,
  type Pricing,
  type ProductVersion,
  type ProfilePolicy,
} from './index.js';

/** Picks the first value `weight` times as often as each of the others. */
const mostly = <T>(weight: number, first: T, ...rest: T[]) =>
  fc.oneof(
    { arbitrary: fc.constant(first), weight },
    ...rest.map((value) => ({ arbitrary: fc.constant(value), weight: 1 })),
  );
/** True `trueWeight` times for every `falseWeight` times false. */
const weighted = (trueWeight: number, falseWeight = 1) =>
  mostly(trueWeight, true, ...Array<boolean>(falseWeight).fill(false));

/** Named tiers in canonical rank order; `non-reasoning` declares a mode. */
const TIER_RANK = [
  'non-reasoning',
  'low',
  'medium',
  'high',
  'xhigh',
  'max',
  'persistent',
];
const INFERABLE = new Set(TIER_RANK.slice(1));

/**
 * How a source can state (or fail to state) a row's effort, and the tier that
 * statement declares. A present but invalid field leaves the row unlabelled
 * even when the display name carries a tier.
 */
const EFFORT_SPELLINGS = [
  { field: 'low', name: '', tier: 'low' },
  { field: 'minimal', name: '', tier: 'low' },
  { field: 'Medium', name: '', tier: 'medium' },
  { field: 'high', name: '', tier: 'high' },
  { field: 'xhigh', name: '', tier: 'xhigh' },
  { field: 'max', name: '', tier: 'max' },
  { field: 'persistent', name: '', tier: 'persistent' },
  { field: 'non-reasoning', name: '', tier: 'non-reasoning' },
  { field: null, name: ' (high)', tier: 'high' },
  { field: null, name: ' (Max)', tier: 'max' },
  { field: null, name: ' (minimal)', tier: 'low' },
  { field: null, name: ' (Non-reasoning)', tier: 'non-reasoning' },
  { field: null, name: '', tier: null },
  { field: '0.99', name: ' (max)', tier: null },
] as const;
type Spelling = (typeof EFFORT_SPELLINGS)[number];
const UNLABELLED = EFFORT_SPELLINGS.filter(({ tier }) => tier === null);

const modeHeavy = fc.oneof(
  {
    arbitrary: fc.constantFrom(
      ...EFFORT_SPELLINGS.filter(
        ({ tier }) => tier === null || tier === 'non-reasoning',
      ),
    ),
    weight: 3,
  },
  { arbitrary: fc.constantFrom(...EFFORT_SPELLINGS), weight: 1 },
);

interface RowSpec {
  source: string;
  spelling: Spelling;
  /** Rows of another model never vote. */
  otherModel: boolean;
  excluded: boolean;
}

const sourceIds = ['aa', 'deepswe', 'epoch', 'fc', 'livebench'] as const;
const rowSpec = (
  spelling: fc.Arbitrary<Spelling> = fc.constantFrom(...EFFORT_SPELLINGS),
) =>
  fc.record({
    source: fc.constantFrom(...sourceIds),
    spelling,
    otherModel: weighted(1, 3),
    excluded: weighted(1, 3),
  });

const toRow = (spec: RowSpec, id: string): EffortResolutionInput => ({
  id,
  sourceId: spec.source,
  benchmarkId: 'bench',
  inclusion: spec.excluded ? 'EXCLUDED' : 'INCLUDED',
  model: {
    rawName: `Model${spec.spelling.name}`,
    canonicalModelId: spec.otherModel ? 'other-model' : 'vendor-model',
  },
  profile: { effort: spec.spelling.field },
});

const rowsOf = (specs: readonly RowSpec[]) =>
  specs.map((spec, index) => toRow(spec, `r${String(index).padStart(2, '0')}`));

/** A random order of `items`, driven by one generated sort key per item. */
const permute = <T>(items: readonly T[], keys: readonly number[]): T[] =>
  items
    .map((item, index) => ({ item, key: keys[index] ?? 0, index }))
    .sort((left, right) => left.key - right.key || left.index - right.index)
    .map(({ item }) => item);

describe('decideProductEffort properties', () => {
  /**
   * Spec 4.5: every other source of the same model casts one vote for each
   * named tier it published; the tier with the most sources wins, ties go to
   * the higher tier, and the basis is the first such row by source and id.
   */
  const expectedVote = (
    target: EffortResolutionInput,
    rows: readonly EffortResolutionInput[],
    specs: readonly RowSpec[],
  ) => {
    const voters = rows.flatMap((row, index) => {
      const spec = specs[index]!;
      return row.sourceId !== target.sourceId &&
        !spec.excluded &&
        !spec.otherModel &&
        spec.spelling.tier !== null &&
        INFERABLE.has(spec.spelling.tier)
        ? [{ row, tier: spec.spelling.tier as string }]
        : [];
    });
    if (voters.length === 0)
      return {
        effort: 'default',
        basis: 'DEFAULT',
        basisSourceId: null,
        basisCandidateId: null,
      };
    const sourcesByTier = new Map<string, Set<string>>();
    for (const { row, tier } of voters)
      sourcesByTier.set(
        tier,
        (sourcesByTier.get(tier) ?? new Set()).add(row.sourceId),
      );
    const [winner] = [...sourcesByTier].reduce((best, entry) =>
      entry[1].size > best[1].size ||
      (entry[1].size === best[1].size &&
        TIER_RANK.indexOf(entry[0]) > TIER_RANK.indexOf(best[0]))
        ? entry
        : best,
    );
    const basis = voters
      .filter(({ tier }) => tier === winner)
      .map(({ row }) => row)
      .sort(
        (left, right) =>
          left.sourceId.localeCompare(right.sourceId) ||
          left.id.localeCompare(right.id),
      )[0]!;
    return {
      effort: winner,
      basis: 'CROSS_SOURCE',
      basisSourceId: basis.sourceId,
      basisCandidateId: basis.id,
    };
  };

  it('gives an unlabelled row the tier most other sources published, one vote per source and tier, ties to the higher tier (fix 3b8b8ff-b)', () => {
    fc.assert(
      fc.property(
        fc.array(rowSpec(), { maxLength: 14 }),
        rowSpec(fc.constantFrom(...UNLABELLED)),
        fc.array(fc.integer(), { minLength: 15, maxLength: 15 }),
        fc.nat({ max: 13 }),
        (specs, targetSpec, order, duplicated) => {
          const target = toRow(
            { ...targetSpec, otherModel: false, excluded: false },
            'target',
          );
          const rows = rowsOf(specs);
          const all = [target, ...rows];
          const decision = decideProductEffort(target, all);
          expect(decision).toEqual(expectedVote(target, rows, specs));
          // The vote is a function of the evidence set, not its order or how
          // many rows a source repeats a tier in.
          expect(decideProductEffort(target, permute(all, order))).toEqual(
            decision,
          );
          if (rows.length > 0) {
            const copy = rows[duplicated % rows.length]!;
            expect(
              decideProductEffort(target, [
                ...all,
                { ...copy, id: `${copy.id}-again` },
              ]).effort,
            ).toBe(decision.effort);
          }
        },
      ),
      {
        examples: [
          // Grok 4.6: DeepSWE swept low..xhigh and Epoch ran high and xhigh,
          // while AA and Frontier Code ran only high. The single highest tier
          // gave xhigh; one vote per source's highest tier tied 2-2 to xhigh.
          [
            [
              ...['low', 'medium', 'high', 'xhigh'].map((field) => ({
                source: 'deepswe' as const,
                spelling: EFFORT_SPELLINGS.find((s) => s.tier === field)!,
                otherModel: false,
                excluded: false,
              })),
              ...(['aa', 'fc', 'epoch'] as const).map((source) => ({
                source,
                spelling: EFFORT_SPELLINGS[3],
                otherModel: false,
                excluded: false,
              })),
              {
                source: 'epoch' as const,
                spelling: EFFORT_SPELLINGS[4],
                otherModel: false,
                excluded: false,
              },
            ],
            {
              source: 'livebench' as const,
              spelling: UNLABELLED[0]!,
              otherModel: false,
              excluded: false,
            },
            Array.from({ length: 15 }, (_, i) => -i),
            0,
          ],
        ],
      },
    );
  });

  it('files a row as non-reasoning only when that row itself says so, never by inference from another source or label (fix b19b1fc)', () => {
    fc.assert(
      fc.property(
        // Mostly rows that name no tier or only the mode, so that a
        // non-reasoning row is often the only named evidence.
        fc.array(rowSpec(modeHeavy), { maxLength: 8 }),
        rowSpec(modeHeavy),
        fc.boolean(),
        (specs, targetSpec, highestTierLabel) => {
          const target = toRow(
            { ...targetSpec, otherModel: false, excluded: false },
            'target',
          );
          const all = [target, ...rowsOf(specs)];
          // A highest-tier label on the target's own literal field (Vals
          // SalesBench publishes `max` for every model).
          const labels: ModelHighestTierLabel[] =
            highestTierLabel && target.profile.effort !== null
              ? [
                  {
                    sourceId: target.sourceId,
                    benchmarkId: 'bench',
                    label: target.profile.effort,
                  } as ModelHighestTierLabel,
                ]
              : [];
          const decision = decideProductEffort(target, all, labels);
          const declared = targetSpec.spelling.tier;
          if (declared === 'non-reasoning' && labels.length === 0) {
            expect(decision).toMatchObject({
              effort: 'non-reasoning',
              basisSourceId: target.sourceId,
              basisCandidateId: 'target',
            });
            expect(['SOURCE_FIELD', 'NAME_DERIVED']).toContain(decision.basis);
          } else if (declared !== 'non-reasoning') {
            expect(decision.effort).not.toBe('non-reasoning');
          }
          // Non-reasoning rows elsewhere are not evidence at all.
          const withoutModeRows = all.filter(
            (row, index) =>
              index === 0 ||
              specs[index - 1]!.spelling.tier !== 'non-reasoning',
          );
          if (decision.basisCandidateId !== 'target')
            expect(
              decideProductEffort(target, withoutModeRows, labels),
            ).toEqual(decision);
        },
      ),
      {
        examples: [
          // Qwen3.6 27B: AA's reasoning row names no tier, so its
          // `(Non-reasoning)` row was the only named tier left and LiveBench's
          // plain row was filed as reasoning-off.
          [
            [
              {
                source: 'aa' as const,
                spelling: UNLABELLED[0]!,
                otherModel: false,
                excluded: false,
              },
              {
                source: 'aa' as const,
                spelling: EFFORT_SPELLINGS[10],
                otherModel: false,
                excluded: false,
              },
            ],
            {
              source: 'livebench' as const,
              spelling: UNLABELLED[0]!,
              otherModel: false,
              excluded: false,
            },
            false,
          ],
        ],
      },
    );
  });
});

const day = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);
/** Reference instants in 2025-2027 and release dates up to three years before or one after. */
const referenceDate = fc
  .integer({ min: Date.UTC(2025, 0, 1), max: Date.UTC(2027, 11, 31) })
  .map((time) => new Date(time).toISOString());
const releaseOffsetDays = fc.integer({ min: -3 * 366, max: 366 });
const catalogModel = fc.record({
  modelId: fc.constantFrom('m-a', 'm-b', 'm-c', 'm-d', 'm-e', 'm-f'),
  releaseOffset: fc.option(releaseOffsetDays, { nil: null }),
  deprecated: fc.option(fc.boolean(), { nil: undefined }),
});
type CatalogModelSpec = {
  modelId: string;
  releaseOffset: number | null;
  deprecated: boolean | undefined;
};
const catalogFrom = (
  specs: readonly CatalogModelSpec[],
  reference: string,
): ModelCatalog => ({
  schemaVersion: 'model-catalog-v1',
  // The catalog is keyed by model id; later duplicates are dropped.
  models: specs
    .filter(
      (spec, index) =>
        specs.findIndex(({ modelId }) => modelId === spec.modelId) === index,
    )
    .map((spec) => ({
      modelId: spec.modelId,
      providerId: 'provider',
      displayName: spec.modelId,
      releaseDate:
        spec.releaseOffset === null
          ? null
          : isoDay(Date.parse(reference) + spec.releaseOffset * day),
      ...(spec.deprecated === undefined ? {} : { deprecated: spec.deprecated }),
      pricing: [],
      profilePricing: {},
    })),
});

describe('model qualification and frontier set properties', () => {
  it('lets the release-date window remove only models known to be old: no date never disqualifies, deprecation always does (fix 5dede77-b)', () => {
    fc.assert(
      fc.property(
        catalogModel,
        referenceDate,
        fc.integer({ min: 1, max: 24 }),
        (spec, reference, windowMonths) => {
          const [model] = catalogFrom([spec], reference).models;
          const qualified = isModelQualified(model!, reference, windowMonths);
          if (model!.deprecated) expect(qualified).toBe(false);
          else if (model!.releaseDate === null) expect(qualified).toBe(true);
          else
            expect(qualified).toBe(
              isReleaseDateQualified(
                model!.releaseDate,
                reference,
                windowMonths,
              ),
            );
          // Forgetting a date can only keep a model in, never push it out.
          if (qualified)
            expect(
              isModelQualified(
                { ...model!, releaseDate: null },
                reference,
                windowMonths,
              ),
            ).toBe(true);
        },
      ),
      {
        // 33 of 38 catalog models had no date and all of them were dropped.
        examples: [
          [
            { modelId: 'm-a', releaseOffset: null, deprecated: false },
            '2026-08-17T00:00:00.000Z',
            12,
          ],
        ],
      },
    );
  });

  it('builds the frontier from exactly the qualified catalog models and the manual models, with no profile id invented (fixes 5dede77-b, fbad060)', () => {
    fc.assert(
      fc.property(
        fc.array(catalogModel, { maxLength: 6 }),
        fc.array(
          fc.record({
            modelId: fc.constantFrom('m-a', 'm-c', 'm-x', 'm-y'),
            reason: fc.constantFrom('Manual inclusion', 'Early preview'),
          }),
          { maxLength: 3 },
        ),
        referenceDate,
        fc.integer({ min: 1, max: 24 }),
        (specs, manualModels, reference, windowMonths) => {
          const catalog = catalogFrom(specs, reference);
          const frontier = buildFrontierSet({
            catalog,
            manualModels,
            referenceDate: reference,
            qualificationWindowMonths: windowMonths,
          });
          const expected = new Set([
            ...catalog.models
              .filter((model) =>
                isModelQualified(model, reference, windowMonths),
              )
              .map(({ modelId }) => modelId),
            ...manualModels.map(({ modelId }) => modelId),
          ]);
          const ids = frontier.map(({ modelId }) => modelId);
          expect(ids).toEqual([...expected].sort());
          for (const model of catalog.models)
            if (!model.deprecated && model.releaseDate === null)
              expect(ids).toContain(model.modelId);
          // A frontier row is a model, not a profile: a placeholder profile id
          // such as `<model>-unspecified` resolved to nothing.
          for (const entry of frontier) {
            expect(Object.keys(entry).sort()).toEqual([
              'externalCompositeScores',
              'modelId',
              'reasons',
            ]);
            expect(JSON.stringify(entry)).not.toContain('unspecified');
            expect(entry.reasons.length).toBeGreaterThan(0);
          }
        },
      ),
      {
        examples: [
          [
            [{ modelId: 'm-a', releaseOffset: -30, deprecated: undefined }],
            [{ modelId: 'm-x', reason: 'Manual inclusion' }],
            '2026-08-21T00:00:00.000Z',
            12,
          ],
        ],
      },
    );
  });
});

const EVIDENCE_ID = `sha256:${'a'.repeat(64)}` as const;

/** A schema-valid candidate; tests override only what they vary. */
const candidate = (
  overrides: Partial<CandidateResult> = {},
): CandidateResult => ({
  schemaVersion: 'candidate-result-v1',
  id: 'row',
  sourceId: 'source',
  sourceRole: 'INDEPENDENT',
  benchmarkId: 'bench',
  benchmarkVersion: null,
  model: {
    rawName: 'Model',
    canonicalModelId: 'vendor-model',
    profileId: 'vendor-model-high',
  },
  profile: {
    effort: 'high',
    thinking: null,
    tools: null,
    harness: null,
    contextWindowTokens: null,
    quantization: null,
    attempts: null,
  },
  metric: { id: 'score', name: 'Score', unit: 'percent', higherIsBetter: true },
  rawScore: 50,
  normalizedScore: 50,
  acquisitionStatus: 'FULL',
  inclusion: 'INCLUDED',
  exclusionReason: null,
  sourceUrl: 'https://example.test/result',
  observedAt: '2026-08-01T00:00:00.000Z',
  sourcePublishedAt: null,
  evidenceIds: [EVIDENCE_ID],
  provenance: {
    rawScore: { evidenceId: EVIDENCE_ID, method: 'DOM', locator: '$' },
  },
  ...overrides,
});

const ROLE_WEIGHT = { ORGANIZER: 4, INDEPENDENT: 3, VENDOR: 2, AGGREGATOR: 1 };
const resultKey = (row: CandidateResult) =>
  [row.benchmarkId, row.model.profileId ?? '', row.metric.id].join('\u001f');
/** Lexicographic standing: source role first, then a full snapshot. */
const standing = (row: CandidateResult) =>
  ROLE_WEIGHT[row.sourceRole] * 2 + Number(row.acquisitionStatus === 'FULL');

// Measurements crowd onto few keys and one role so duplicates of equal role
// and different completeness are common.
const measurement = fc
  .record({
    benchmarkId: mostly(4, 'bench-a', 'bench-b'),
    profile: mostly(6, 'high' as string | null, 'max', null),
    metricId: mostly(4, 'score', 'pass-rate'),
    resolved: weighted(6),
    included: weighted(6),
    sourceRole: mostly(3, 'INDEPENDENT', 'ORGANIZER', 'VENDOR', 'AGGREGATOR'),
    acquisitionStatus: fc.constantFrom('FULL', 'PARTIAL_SOURCE'),
    sourceId: fc.constantFrom('aa', 'epoch', 'vals'),
    harness: fc.constantFrom(null, 'terminus', ' Terminus '),
    rawScore: fc.integer({ min: 0, max: 100 }),
    normalized: weighted(3),
    published: fc.constantFrom(
      null,
      '2026-07-01T00:00:00.000Z',
      '2026-07-15T00:00:00.000Z',
    ),
  })
  .map((spec) => ({ ...spec, higherIsBetter: spec.metricId === 'score' }));
/** Rows of one measurement key from sources of at most two roles. */
const duplicateMeasurement = measurement.chain((spec) =>
  fc.constantFrom('INDEPENDENT', 'VENDOR').map((sourceRole) => ({
    ...spec,
    benchmarkId: 'bench-a',
    profile: 'high',
    metricId: 'score',
    higherIsBetter: true,
    resolved: true,
    included: true,
    sourceRole,
  })),
);
/** Rows of one key and one standing; scores crowd onto two values. */
const tiedMeasurement = fc
  .tuple(duplicateMeasurement, fc.constantFrom(50, 60))
  .map(([spec, rawScore]) => ({
    ...spec,
    sourceRole: 'INDEPENDENT',
    acquisitionStatus: 'FULL' as const,
    rawScore,
  }));
type MeasurementSpec =
  typeof measurement extends fc.Arbitrary<infer T> ? T : never;
const measurementRows = (specs: readonly MeasurementSpec[]) =>
  specs.map((spec, index) =>
    candidate({
      id: `row-${String(index).padStart(2, '0')}`,
      sourceId: spec.sourceId,
      sourceRole: spec.sourceRole as CandidateResult['sourceRole'],
      benchmarkId: spec.benchmarkId,
      model: {
        rawName: 'Model',
        canonicalModelId: spec.resolved ? 'vendor-model' : null,
        profileId: spec.profile && `vendor-model-${spec.profile}`,
      },
      profile: { ...candidate().profile, harness: spec.harness },
      metric: {
        id: spec.metricId,
        name: spec.metricId,
        unit: 'percent',
        higherIsBetter: spec.higherIsBetter,
      },
      rawScore: spec.rawScore,
      normalizedScore: spec.normalized ? spec.rawScore : null,
      acquisitionStatus:
        spec.acquisitionStatus as CandidateResult['acquisitionStatus'],
      inclusion: spec.included ? 'INCLUDED' : 'EXCLUDED',
      exclusionReason: spec.included ? null : 'Not comparable',
      sourcePublishedAt: spec.published,
    }),
  );
/** Distinct measurements come from another source or another harness. */
const measurementOrigin = (row: CandidateResult) =>
  JSON.stringify([
    row.sourceId,
    (row.profile.harness ?? '').trim().toLowerCase(),
  ]);
/** The higher score wins, read from the normalized score when published. */
const comparable = (row: CandidateResult) =>
  row.normalizedScore ??
  (row.metric.higherIsBetter ? row.rawScore : -row.rawScore);
const publishedOrObserved = (row: CandidateResult) =>
  row.sourcePublishedAt ?? row.observedAt;
const latest = (rows: readonly CandidateResult[]) =>
  rows.map(publishedOrObserved).toSorted().at(-1);
/**
 * Among rows of equal standing, distinct measurements go to the higher score
 * and then the later publication; rows of one measurement go to the later
 * publication. (A mix of both kinds has no order-free answer, so it is left
 * to the standing check.)
 */
const expectTieBreak = (
  winner: CandidateResult,
  tied: readonly CandidateResult[],
) => {
  const origins = new Set(tied.map(measurementOrigin));
  if (origins.size === tied.length) {
    const top = Math.max(...tied.map(comparable));
    expect(comparable(winner)).toBe(top);
    expect(publishedOrObserved(winner)).toBe(
      latest(tied.filter((row) => comparable(row) === top)),
    );
  } else if (origins.size === 1) {
    expect(publishedOrObserved(winner)).toBe(latest(tied));
  }
};
const eligibleForSelection = (row: CandidateResult) =>
  row.inclusion === 'INCLUDED' &&
  row.model.canonicalModelId !== null &&
  row.model.profileId !== null;

describe('selectCurrentResults properties', () => {
  it('keeps one row per measurement key, sorted by key, from the best source role and a full snapshot before a partial one, in any input order (fixes 2ebdf29, dacae82-b)', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.array(measurement, { maxLength: 14 }),
          fc.array(duplicateMeasurement, { maxLength: 6 }),
          // Equal standing, so only the tie-break decides: one source's
          // rows, or distinct measurements that often share a score.
          fc.array(
            tiedMeasurement.map((spec) => ({
              ...spec,
              sourceId: 'epoch' as const,
              harness: null,
            })),
            { minLength: 2, maxLength: 4 },
          ),
          fc.uniqueArray(tiedMeasurement, {
            minLength: 2,
            maxLength: 4,
            selector: ({ sourceId, harness }) =>
              `${sourceId}|${(harness ?? '').trim().toLowerCase()}`,
          }),
        ),
        fc.array(fc.integer(), { minLength: 14, maxLength: 14 }),
        (specs, order) => {
          const rows = measurementRows(specs);
          const selected = selectCurrentResults(rows);
          const eligible = rows.filter(eligibleForSelection);
          const keys = selected.map(resultKey);
          expect(keys).toEqual(
            [...new Set(eligible.map(resultKey))].sort((left, right) =>
              left.localeCompare(right),
            ),
          );
          for (const row of selected) {
            expect(eligible).toContain(row);
            const best = Math.max(
              ...eligible
                .filter((other) => resultKey(other) === resultKey(row))
                .map(standing),
            );
            expect(standing(row)).toBe(best);
            expectTieBreak(
              row,
              eligible.filter(
                (other) =>
                  resultKey(other) === resultKey(row) &&
                  standing(other) === best,
              ),
            );
          }
          const reordered = selectCurrentResults(permute(rows, order));
          expect(reordered.map(resultKey)).toEqual(keys);
          expect(reordered.map(standing)).toEqual(selected.map(standing));
        },
      ),
      {
        examples: [
          // Two INDEPENDENT GPQA rows: AA (PARTIAL_SOURCE) scores higher than
          // Epoch (FULL) and won the duplicate on score.
          [
            [
              {
                benchmarkId: 'bench-a',
                profile: 'high',
                metricId: 'score',
                resolved: true,
                included: true,
                sourceRole: 'INDEPENDENT',
                acquisitionStatus: 'FULL',
                sourceId: 'epoch',
                harness: null,
                rawScore: 93,
                normalized: true,
                published: null,
                higherIsBetter: true,
              },
              {
                benchmarkId: 'bench-a',
                profile: 'high',
                metricId: 'score',
                resolved: true,
                included: true,
                sourceRole: 'INDEPENDENT',
                acquisitionStatus: 'PARTIAL_SOURCE',
                sourceId: 'aa',
                harness: null,
                rawScore: 95,
                normalized: true,
                published: null,
                higherIsBetter: true,
              },
            ],
            Array.from({ length: 14 }, () => 0),
          ],
        ],
      },
    );
  });
});

/** How a row of the `low` profile came by its tier. */
const TIER_LABELS = {
  stated: { effort: 'low', rawName: 'Model' },
  named: { effort: null, rawName: 'Model (Low)' },
  inferred: { effort: null, rawName: 'Model' },
  minimal: { effort: 'minimal', rawName: 'Model' },
  'named minimal': { effort: null, rawName: 'Model (Minimal)' },
  'minimal stored as low': { effort: 'low', rawName: 'Model (Minimal)' },
  'qualified minimal stored as low': {
    effort: 'low',
    rawName: 'Model (Preview, Minimal_Effort)',
  },
  'stated beside another minimal': {
    effort: 'low',
    rawName: 'Model (Low, Minimal fallback)',
  },
};
type TierLabel = keyof typeof TIER_LABELS;
const isStated = (label: TierLabel) =>
  ['stated', 'named', 'stated beside another minimal'].includes(label);
const tierLabel = fc.constantFrom(...(Object.keys(TIER_LABELS) as TierLabel[]));

describe('stated tier properties', () => {
  it('never lets a row whose tier is inferred, or a minimal read as low, stand in for the row of the same source that states the tier (fix be8d992)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            label: tierLabel,
            sourceId: fc.constantFrom('aa', 'epoch'),
            harness: fc.constantFrom(null, 'terminus'),
            status: fc.constantFrom('FULL' as const, 'PARTIAL_SOURCE' as const),
            rawScore: fc.integer({ min: 0, max: 100 }),
            published: fc.constantFrom(
              null,
              '2026-07-01T00:00:00.000Z',
              '2026-08-15T00:00:00.000Z',
            ),
          }),
          { minLength: 1, maxLength: 6 },
        ),
        fc.array(fc.integer(), { minLength: 6, maxLength: 6 }),
        (specs, order) => {
          const rows = specs.map((spec, index) =>
            candidate({
              id: `row-${index}`,
              sourceId: spec.sourceId,
              model: {
                rawName: TIER_LABELS[spec.label].rawName,
                canonicalModelId: 'vendor-model',
                profileId: 'vendor-model-low',
              },
              profile: {
                ...candidate().profile,
                effort: TIER_LABELS[spec.label].effort,
                harness: spec.harness,
              },
              rawScore: spec.rawScore,
              normalizedScore: spec.rawScore,
              acquisitionStatus: spec.status,
              sourcePublishedAt: spec.published,
            }),
          );
          const superseded = rows.filter(
            (_, index) =>
              !isStated(specs[index]!.label) &&
              specs.some(
                (other) =>
                  isStated(other.label) &&
                  other.sourceId === specs[index]!.sourceId &&
                  other.harness === specs[index]!.harness,
              ),
          );
          const [winner] = selectCurrentResults(permute(rows, order));
          expect(superseded).not.toContain(winner);
          // They do not decide between the remaining rows either.
          expect(
            selectCurrentResults(
              permute(rows, order).filter((row) => !superseded.includes(row)),
            ),
          ).toEqual([winner]);
        },
      ),
      {
        examples: [
          // Zapier GPT-5.5 xhigh showed the unlabelled 1.07, not 16.59.
          [
            [
              {
                label: 'inferred',
                sourceId: 'aa',
                harness: null,
                status: 'FULL',
                rawScore: 1,
                published: null,
              },
              {
                label: 'stated',
                sourceId: 'aa',
                harness: null,
                status: 'FULL',
                rawScore: 17,
                published: null,
              },
            ],
            [0, 0, 0, 0, 0, 0],
          ],
        ],
      },
    );
  });
});

const cost = (overrides: Partial<CostRecord> = {}): CostRecord => ({
  schemaVersion: 'cost-record-v1',
  id: 'cost',
  sourceId: 'source',
  model: {
    rawName: 'Model',
    canonicalModelId: 'vendor-model',
    profileId: 'vendor-model-high',
  },
  profile: { ...candidate().profile, effort: null },
  costType: 'AGENT_TASK',
  metricId: 'mean-cost',
  metricName: 'Mean cost',
  unit: 'USD_PER_TASK',
  inputPerMillionTokens: null,
  outputPerMillionTokens: null,
  cost: 1,
  assumptionId: null,
  benchmarkId: 'bench-a',
  benchmarkVersion: null,
  inclusion: 'INCLUDED',
  exclusionReason: null,
  sourceUrl: 'https://example.test/cost',
  observedAt: '2026-08-01T00:00:00.000Z',
  sourcePublishedAt: null,
  evidenceIds: [EVIDENCE_ID],
  provenance: {
    cost: { evidenceId: EVIDENCE_ID, method: 'MANUAL', locator: '$.cost' },
  },
  ...overrides,
});

const EMPTY_CATALOG: ModelCatalog = {
  schemaVersion: 'model-catalog-v1',
  models: [],
};
const PROFILE_POLICY: ProfilePolicy = {
  schemaVersion: 'profile-policy-v2',
  effortOrder: TIER_RANK,
  defaultEffort: 'default',
};

/**
 * Rows of a source, model, raw name and setting over a small, skewed alphabet,
 * so several candidates share a cost's source, model and raw name.
 */
const pairedRow = fc.record({
  sourceId: mostly(3, 'aa', 'fc'),
  canonicalModelId: mostly(4, 'model-a' as string | null, 'model-b', null),
  rawName: mostly(2, 'Model A', 'Model A (high)', 'Model B'),
  benchmarkId: fc.constantFrom('bench-a', 'bench-b', 'cmp-only'),
  effort: fc.constantFrom(null, 'high', 'max', 'minimal', '0.99'),
  included: weighted(4),
});
type PairedRow = typeof pairedRow extends fc.Arbitrary<infer T> ? T : never;
const COMPARISON_ONLY = new Set(['cmp-only']);

describe('applyProductProfilePolicyToCosts properties', () => {
  /**
   * Unindexed reference: scan every candidate for each cost. A cost takes the
   * product profile of the first candidate (by id) from its own source, model
   * and raw name with the same effort, else the first of them, else its own
   * decision. A cost with no canonical id borrows the one identity that
   * candidates of the identical published setting carry.
   */
  const expectedCosts = (
    costs: readonly CostRecord[],
    candidates: readonly CandidateResult[],
  ): CostRecord[] | 'throws' => {
    const profileOf = new Map(
      applyProductProfilePolicy(
        [...candidates],
        EMPTY_CATALOG,
        PROFILE_POLICY,
        COMPARISON_ONLY,
      ).map((row) => [row.id, row.model.profileId]),
    );
    const expected: CostRecord[] = [];
    for (const row of costs) {
      const identities = new Set(
        candidates
          .filter(
            (other) =>
              other.model.canonicalModelId !== null &&
              other.sourceId === row.sourceId &&
              other.model.rawName === row.model.rawName &&
              other.benchmarkId === row.benchmarkId &&
              other.profile.effort === row.profile.effort,
          )
          .map((other) => other.model.canonicalModelId),
      );
      if (row.model.canonicalModelId === null && identities.size > 1)
        return 'throws';
      const modelId = row.model.canonicalModelId ?? [...identities][0] ?? null;
      if (modelId === null) {
        expected.push(row);
        continue;
      }
      const matching = candidates
        .filter(
          (other) =>
            other.sourceId === row.sourceId &&
            other.model.canonicalModelId === modelId &&
            other.model.rawName === row.model.rawName,
        )
        .toSorted((left, right) => left.id.localeCompare(right.id));
      const effort = (value: CandidateResult | CostRecord) =>
        normalizeProductEffort(value.profile.effort, value.sourceId);
      const chosen =
        matching.find((other) => effort(other) === effort(row)) ?? matching[0];
      const own = decideProductEffort(
        row,
        candidates.filter(
          (other) =>
            other.model.canonicalModelId === modelId &&
            !COMPARISON_ONLY.has(other.benchmarkId),
        ),
      ).effort;
      expected.push({
        ...row,
        model: {
          ...row.model,
          canonicalModelId: modelId,
          profileId: chosen ? profileOf.get(chosen.id)! : `${modelId}-${own}`,
        },
      });
    }
    return expected;
  };

  it('aligns every cost exactly as a scan over all candidates would, whatever the order of candidates or costs (fix dacae82-a)', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.tuple(fc.integer({ min: 0, max: 99 }), pairedRow), {
          maxLength: 12,
          selector: ([id]) => id,
        }),
        fc.array(pairedRow, { maxLength: 6 }),
        fc.array(fc.integer(), { minLength: 12, maxLength: 12 }),
        fc.array(fc.integer(), { minLength: 6, maxLength: 6 }),
        (candidateSpecs, costSpecs, candidateOrder, costOrder) => {
          const candidates = candidateSpecs.map(
            ([id, spec]: [number, PairedRow]) =>
              candidate({
                // Ids sort differently from generation order.
                id: `c${String(id).padStart(2, '0')}`,
                sourceId: spec.sourceId,
                benchmarkId: spec.benchmarkId,
                model: {
                  rawName: spec.rawName,
                  canonicalModelId: spec.canonicalModelId,
                  profileId: null,
                },
                profile: { ...candidate().profile, effort: spec.effort },
                inclusion: spec.included ? 'INCLUDED' : 'EXCLUDED',
                exclusionReason: spec.included ? null : 'Not comparable',
              }),
          );
          const costs = costSpecs.map((spec, index) =>
            cost({
              id: `cost-${index}`,
              sourceId: spec.sourceId,
              benchmarkId: spec.benchmarkId,
              model: {
                rawName: spec.rawName,
                canonicalModelId: spec.canonicalModelId,
                profileId: null,
              },
              profile: { ...cost().profile, effort: spec.effort },
            }),
          );
          const align = (
            costRows: CostRecord[],
            candidateRows: CandidateResult[],
          ) =>
            applyProductProfilePolicyToCosts(
              costRows,
              candidateRows,
              EMPTY_CATALOG,
              PROFILE_POLICY,
              COMPARISON_ONLY,
            );
          const expected = expectedCosts(costs, candidates);
          if (expected === 'throws') {
            expect(() => align(costs, candidates)).toThrow(
              'Conflicting candidate identities',
            );
            return;
          }
          expect(align(costs, candidates)).toEqual(expected);
          expect(align(costs, permute(candidates, candidateOrder))).toEqual(
            expected,
          );
          expect(align(permute(costs, costOrder), candidates)).toEqual(
            permute(expected, costOrder),
          );
        },
      ),
    );
  });
});

const hash = (seed: number) =>
  `sha256:${seed.toString(16).padStart(64, '0')}` as const;
const malformedHash = fc.constantFrom(
  '',
  `sha256:${'a'.repeat(63)}`,
  `sha256:${'A'.repeat(64)}`,
  'a'.repeat(64),
  `sha1:${'a'.repeat(40)}`,
);

describe('product cost provenance properties', () => {
  const productCost = {
    modelId: 'vendor-model',
    profileId: 'vendor-model-high',
    costType: 'MEASURED_TASK',
    cost: 0.85,
    assumptionId: null,
    sourceUrl: 'https://example.test/models',
    sourceId: 'artificial-analysis',
    metricId: 'cost-per-task',
    metricName: 'Cost per task',
    unit: 'USD_PER_TASK',
    benchmarkId: null,
    benchmarkVersion: null,
  } as const;

  it('accepts a product cost row only with at least one well-formed evidence id, and with or without a performance score (fixes 4878f8c, 330e0c4-a)', () => {
    fc.assert(
      fc.property(
        fc.array(fc.oneof(fc.nat().map(hash), malformedHash), { maxLength: 3 }),
        fc.option(fc.double({ min: -10, max: 110, noNaN: true }), {
          nil: null,
        }),
        (evidenceIds, performance) => {
          const valid =
            evidenceIds.length > 0 &&
            evidenceIds.every((id) => /^sha256:[0-9a-f]{64}$/u.test(id)) &&
            (performance === null || (performance >= 0 && performance <= 100));
          expect(
            ProductCostSchema.safeParse({
              ...productCost,
              evidenceIds,
              performance,
            }).success,
          ).toBe(valid);
        },
      ),
      {
        examples: [
          [[], null],
          [[hash(1)], null],
        ],
      },
    );
  });

  const PROFILES = [
    'model-a-high',
    'model-a-max',
    'model-b-high',
    'model-b-max',
  ] as const;
  const pricing = fc.record({
    type: fc.constantFrom('API_STANDARDIZED', 'MEASURED_TASK'),
    currency: fc.constant('USD'),
    inputPerMillionTokens: fc.option(fc.integer({ min: 0, max: 20 }), {
      nil: null,
    }),
    outputPerMillionTokens: fc.option(fc.integer({ min: 0, max: 60 }), {
      nil: null,
    }),
    costPerTask: fc.option(fc.integer({ min: 0, max: 5 }), { nil: null }),
    assumptionId: fc.option(fc.constant('api-blend-3-to-1'), { nil: null }),
    sourceUrl: fc.constant('https://example.test/pricing'),
  }) as fc.Arbitrary<Pricing>;
  const costRecordSpec = fc.record({
    profile: fc.constantFrom(...PROFILES, 'model-c-high', null),
    resolved: weighted(5),
    included: weighted(5),
    cost: fc.option(fc.integer({ min: 0, max: 50 }), { nil: null }),
    input: fc.option(fc.integer({ min: 0, max: 20 }), { nil: null }),
    output: fc.option(fc.integer({ min: 0, max: 60 }), { nil: null }),
    assumption: fc.boolean(),
  });

  it('publishes exactly one cost row per included, resolved, computable cost record, carrying its evidence and its profile default-preset Overall or null, and none from catalog pricing (fixes a9bafa7, 330e0c4-a)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            profile: fc.constantFrom(...PROFILES),
            benchmarkId: fc.constantFrom('bench-a', 'bench-b'),
            score: fc.option(fc.integer({ min: 0, max: 100 }), { nil: null }),
          }),
          { maxLength: 6 },
        ),
        fc.array(pricing, { maxLength: 2 }),
        fc.array(costRecordSpec, { maxLength: 6 }),
        (scoreSpecs, catalogPricing, costSpecs) => {
          const candidates = scoreSpecs.map((spec, index) =>
            candidate({
              id: `score-${index}`,
              benchmarkId: spec.benchmarkId,
              model: {
                rawName: spec.profile,
                canonicalModelId: spec.profile.replace(/-(high|max)$/u, ''),
                profileId: spec.profile,
              },
              rawScore: spec.score ?? 0,
              normalizedScore: spec.score,
            }),
          );
          const catalog: ModelCatalog = {
            schemaVersion: 'model-catalog-v1',
            models: ['model-a', 'model-b'].map((modelId) => ({
              modelId,
              providerId: 'vendor',
              displayName: modelId,
              releaseDate: null,
              pricing: catalogPricing,
              profilePricing: { [`${modelId}-high`]: catalogPricing },
            })),
          };
          const records = costSpecs.map((spec, index) =>
            cost({
              id: `cost-${index}`,
              sourceId: 'cost-source',
              model: {
                rawName: 'Model',
                canonicalModelId: spec.resolved
                  ? (spec.profile?.replace(/-(high|max)$/u, '') ?? 'model-a')
                  : null,
                profileId: spec.profile,
              },
              cost: spec.cost,
              inputPerMillionTokens: spec.input,
              outputPerMillionTokens: spec.output,
              assumptionId: spec.assumption ? 'api-blend-3-to-1' : null,
              inclusion: spec.included ? 'INCLUDED' : 'EXCLUDED',
              exclusionReason: spec.included ? null : 'Not comparable',
              evidenceIds: [hash(index + 1)],
            }),
          );
          const product = buildProduct({
            generatedAt: '2026-08-21T00:00:00.000Z',
            sourceSnapshotIds: [],
            candidates,
            profiles: deriveModelProfiles(candidates, catalog),
            catalog,
            manualModels: [],
            benchmarkDimensions: new Map([
              ['bench-a', 'coding' as const],
              ['bench-b', 'reasoning' as const],
            ]),
            displaySet: {
              schemaVersion: 'display-set-v2',
              defaultPresetId: 'default-preset',
              presets: [
                {
                  id: 'other-preset',
                  targetModelCount: 2,
                  family: 'coverage',
                  benchmarkIds: ['bench-b'],
                },
                {
                  id: 'default-preset',
                  targetModelCount: 2,
                  family: 'aa-frontier',
                  benchmarkIds: ['bench-a'],
                },
              ],
            },
            costRecords: records,
          });
          const overall = new Map(
            product.presets
              .find(({ id }) => id === 'default-preset')!
              .leaderboard.map((entry) => [
                entry.profileId,
                entry.overallScore,
              ]),
          );
          const expected = records.flatMap((record) => {
            const blended =
              record.inputPerMillionTokens !== null &&
              record.outputPerMillionTokens !== null &&
              record.assumptionId !== null
                ? (3 * record.inputPerMillionTokens +
                    record.outputPerMillionTokens) /
                  4
                : null;
            const value = record.cost ?? blended;
            return record.inclusion === 'INCLUDED' &&
              record.model.canonicalModelId !== null &&
              record.model.profileId !== null &&
              value !== null
              ? [
                  {
                    evidenceIds: record.evidenceIds,
                    modelId: record.model.canonicalModelId,
                    profileId: record.model.profileId,
                    cost: value,
                    performance: overall.get(record.model.profileId) ?? null,
                  },
                ]
              : [];
          });
          for (const row of product.costs) {
            expect(row.evidenceIds.length).toBeGreaterThan(0);
            expect(row.sourceId).not.toBe('model-catalog');
          }
          const published = product.costs.map((row) => ({
            evidenceIds: row.evidenceIds,
            modelId: row.modelId,
            profileId: row.profileId,
            cost: row.cost,
            performance: row.performance,
          }));
          const byEvidence = (
            left: { evidenceIds: string[] },
            right: { evidenceIds: string[] },
          ) => left.evidenceIds[0]!.localeCompare(right.evidenceIds[0]!);
          expect(published.toSorted(byEvidence)).toEqual(
            expected.toSorted(byEvidence),
          );
        },
      ),
      {
        examples: [
          // Catalog pricing became 21 evidence-free rows; a cost whose
          // profile had no Overall was dropped.
          [
            [{ profile: 'model-a-high', benchmarkId: 'bench-b', score: 70 }],
            [
              {
                type: 'API_STANDARDIZED',
                currency: 'USD',
                inputPerMillionTokens: 5,
                outputPerMillionTokens: 30,
                costPerTask: null,
                assumptionId: 'api-blend-3-to-1',
                sourceUrl: 'https://example.test/pricing',
              },
            ],
            [
              {
                profile: 'model-a-high',
                resolved: true,
                included: true,
                cost: 1,
                input: null,
                output: null,
                assumption: false,
              },
            ],
          ],
        ],
      },
    );
  });

  it('publishes no cost whose tier is inferred, or a minimal read as low, beside the cost the same source published for that tier (fix be8d992)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            label: tierLabel,
            sourceId: fc.constantFrom('cost-a', 'cost-b'),
            version: fc.constantFrom(null, '1.0'),
          }),
          { maxLength: 6 },
        ),
        (specs) => {
          const records = specs.map((spec, index) =>
            cost({
              id: `cost-${index}`,
              sourceId: spec.sourceId,
              benchmarkVersion: spec.version,
              model: {
                rawName: TIER_LABELS[spec.label].rawName,
                canonicalModelId: 'model-a',
                profileId: 'model-a-low',
              },
              profile: {
                ...candidate().profile,
                effort: TIER_LABELS[spec.label].effort,
              },
              evidenceIds: [hash(index + 1)],
            }),
          );
          const candidates = [
            candidate({
              benchmarkId: 'bench-a',
              model: {
                rawName: 'Model',
                canonicalModelId: 'model-a',
                profileId: 'model-a-low',
              },
            }),
          ];
          const product = buildProduct({
            generatedAt: '2026-12-25T00:00:00.000Z',
            sourceSnapshotIds: [],
            candidates,
            profiles: deriveModelProfiles(candidates, EMPTY_CATALOG),
            catalog: EMPTY_CATALOG,
            manualModels: [{ modelId: 'model-a', reason: 'Synthetic' }],
            benchmarkDimensions: new Map([['bench-a', 'coding' as const]]),
            displaySet: {
              schemaVersion: 'display-set-v2',
              defaultPresetId: 'default-preset',
              presets: [
                {
                  id: 'default-preset',
                  targetModelCount: 2,
                  family: 'aa-frontier',
                  benchmarkIds: ['bench-a'],
                },
              ],
            },
            costRecords: records,
          });
          const kept = records.filter(
            (_, index) =>
              isStated(specs[index]!.label) ||
              !specs.some(
                (other) =>
                  isStated(other.label) &&
                  other.sourceId === specs[index]!.sourceId &&
                  other.version === specs[index]!.version,
              ),
          );
          expect(
            product.costs.map(({ evidenceIds }) => evidenceIds[0]).toSorted(),
          ).toEqual(kept.map(({ evidenceIds }) => evidenceIds[0]).toSorted());
        },
      ),
      {
        // The chart showed GPT-5.2 xhigh at $0.96, the median of $0.08 and
        // $1.83, a cost neither run had.
        examples: [
          [
            [
              { label: 'inferred', sourceId: 'cost-a', version: null },
              { label: 'stated', sourceId: 'cost-a', version: null },
            ],
          ],
        ],
      },
    );
  });
});

/** Rebuilds every object with its keys in a generated order. */
const shuffleKeys = (value: unknown, seed: number): unknown => {
  let state = seed >>> 0 || 1;
  const next = () => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
    return state;
  };
  const visit = (item: unknown): unknown => {
    if (Array.isArray(item)) return item.map(visit);
    if (item === null || typeof item !== 'object') return item;
    const entries = Object.entries(item)
      .map((entry) => ({ entry, key: next() }))
      .sort((left, right) => left.key - right.key)
      .map(({ entry: [key, nested] }) => [key, visit(nested)]);
    return Object.fromEntries(entries);
  };
  return visit(value);
};

type VersionInput = Parameters<typeof buildProductVersion>[0];
const slug = fc.stringMatching(/^[a-z][a-z0-9]{0,5}(-[a-z0-9]{1,4})?$/u);
const versionInput: fc.Arbitrary<VersionInput> = fc
  .record({
    generatedAt: fc
      .integer({ min: Date.UTC(2026, 0, 1), max: Date.UTC(2027, 0, 1) })
      .map((time) => new Date(time).toISOString()),
    sourceSnapshotIds: fc.array(fc.string({ minLength: 1, maxLength: 8 }), {
      maxLength: 3,
    }),
    frontier: fc.array(
      fc.record({
        modelId: slug,
        reasons: fc.array(fc.string({ minLength: 1, maxLength: 8 }), {
          minLength: 1,
          maxLength: 2,
        }),
        externalCompositeScores: fc.dictionary(slug, fc.integer(), {
          maxKeys: 2,
        }),
      }),
      { maxLength: 3 },
    ),
    presetId: slug,
    targetModelCount: fc.integer({ min: 1, max: 20 }),
    benchmarkIds: fc.array(slug, { minLength: 1, maxLength: 3 }),
  })
  .map(({ presetId, targetModelCount, benchmarkIds, ...rest }) => ({
    ...rest,
    profiles: [],
    defaultPresetId: presetId,
    presets: [
      {
        id: presetId,
        targetModelCount,
        family: 'aa-frontier' as const,
        benchmarkIds,
        leaderboard: [],
      },
    ],
    costs: [],
    evidence: [],
  }));

describe('product version hash properties', () => {
  it('identifies a version by its content alone: it verifies, ignores key order, and changes with any content (fix 1b7176e)', () => {
    fc.assert(
      fc.property(
        versionInput,
        fc.integer(),
        fc.constantFrom('generatedAt', 'snapshot', 'count'),
        (input, seed, change) => {
          const version = buildProductVersion(input);
          expect(verifyProductVersion(version)).toEqual(version);
          // Nothing outside the hashed content, such as a publication state.
          expect(Object.keys(version).sort()).toEqual(
            [...Object.keys(input), 'schemaVersion', 'versionId'].sort(),
          );
          expect(
            buildProductVersion(shuffleKeys(input, seed) as VersionInput)
              .versionId,
          ).toBe(version.versionId);
          const changed: VersionInput =
            change === 'generatedAt'
              ? {
                  ...input,
                  generatedAt: new Date(
                    Date.parse(input.generatedAt) + 1000,
                  ).toISOString(),
                }
              : change === 'snapshot'
                ? {
                    ...input,
                    sourceSnapshotIds: [...input.sourceSnapshotIds, 'added'],
                  }
                : {
                    ...input,
                    presets: input.presets.map((preset) => ({
                      ...preset,
                      targetModelCount: preset.targetModelCount + 1,
                    })),
                  };
          expect(buildProductVersion(changed).versionId).not.toBe(
            version.versionId,
          );
          const tampered: ProductVersion = {
            ...version,
            generatedAt: changed.generatedAt,
          };
          if (tampered.generatedAt !== version.generatedAt)
            expect(() => verifyProductVersion(tampered)).toThrow(
              'does not match its versionId',
            );
        },
      ),
    );
  });
});
