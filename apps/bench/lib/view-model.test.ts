import { describe, expect, it } from 'vitest';

import {
  ADVANCED_COST_SOURCE_IDS,
  AVAILABLE_ADVANCED_COST_SOURCE_IDS,
  COST_SOURCE_SCORE_BASES,
  COST_SOURCE_WEIGHTS,
  getEvidenceForProfile,
  getProfileDisplayName,
  getProfileIdentity,
  getProfilesForModel,
  getMissingDisplaySetBenchmarks,
  getPartialCoverageRows,
  getRepresentativeRows,
  isMainEligibleRow,
  buildAdvancedCostModelOptions,
  buildAdvancedCostSeries,
  buildProfileCostCurve,
  buildProfileCostIndex,
  buildProfileEconomy,
  buildWeightedCostCurve,
  getCostParetoFrontier,
  getSourceScore,
  type AdvancedCostSourceId,
  type PresetProductVersion,
} from './view-model';
import { productFixture } from '../test/fixture';

/** A fixed multi-source selection, so pairing tests do not track the default. */
const FIVE_SOURCES: readonly AdvancedCostSourceId[] = [
  'artificial-analysis',
  'deepswe',
  'frontier-code',
  'arc-prize',
  'zapier-automationbench',
];

type FixtureLeaderboardRow = (typeof productFixture.leaderboard)[number];

const displaySet = {
  benchmarkIds: ['terminal-bench-2-1', 'frontiermath'],
} as const;

const representativeCandidate = ({
  profileId,
  nonNullDimensions,
  overallScore,
}: {
  profileId: string;
  nonNullDimensions: number;
  overallScore: number | null;
}): FixtureLeaderboardRow => ({
  modelId: 'test-model',
  profileId,
  rank: 1,
  overallScore,
  dimensions: productFixture.leaderboard[0]!.dimensions.map(
    ({ dimension }, index) => ({
      dimension,
      score: index < nonNullDimensions ? 50 + index : null,
      componentCount: index < nonNullDimensions ? 1 : 0,
    }),
  ),
  evidenceResultIds: [],
});

const SOURCE_BENCHMARKS: Record<string, string> = {
  'artificial-analysis': 'artificial-analysis-intelligence-index',
  deepswe: 'deepswe-1-1',
  'frontier-code': 'frontier-code-2-0',
  'arc-prize': 'arc-agi-2',
  'zapier-automationbench': 'automationbench-1-5',
};

/** A score on the source's declared basis; the effort is the profile suffix. */
const sourceEvidence = (
  sourceId: string,
  profileId: string,
  modelId: string,
  score: number,
) => {
  const base = productFixture.evidence[0]!;
  const isAa = sourceId === 'artificial-analysis';
  const effort = profileId.slice(profileId.lastIndexOf('-') + 1);
  return {
    ...base,
    id: `${sourceId}:${profileId}`,
    sourceId,
    benchmarkId: SOURCE_BENCHMARKS[sourceId]!,
    benchmarkVersion: isAa ? null : base.benchmarkVersion,
    inclusion: isAa ? ('EXCLUDED' as const) : ('INCLUDED' as const),
    exclusionReason: isAa
      ? 'External composite is used for display only.'
      : null,
    model: { ...base.model, canonicalModelId: modelId, profileId },
    profile: { ...base.profile, effort: effort === 'default' ? null : effort },
    normalizedScore: isAa ? null : score,
    rawScore: score,
  };
};

const taskCost = (
  sourceId: string,
  profileId: string,
  modelId: string,
  cost: number,
) => ({
  ...productFixture.costs.find(({ costType }) => costType === 'MEASURED_TASK')!,
  sourceId,
  profileId,
  modelId,
  cost,
  costType:
    sourceId === 'deepswe'
      ? ('AGENT_TASK' as const)
      : ('MEASURED_TASK' as const),
  unit: 'USD_PER_TASK' as const,
  benchmarkId: SOURCE_BENCHMARKS[sourceId]!,
});

describe('leaderboard view model', () => {
  it('bounds evidence inspection when many cost measurements share one source and profile', () => {
    const profile = productFixture.profiles[0]!;
    let evidenceSourceReads = 0;
    const evidence = {
      ...productFixture.evidence[0]!,
      id: 'aa-score',
      get sourceId() {
        evidenceSourceReads += 1;
        return 'artificial-analysis';
      },
      benchmarkId: 'artificial-analysis-intelligence-index',
      benchmarkVersion: '5.10',
      inclusion: 'EXCLUDED' as const,
      rawScore: 75,
      normalizedScore: null,
      model: {
        rawName: profile.id,
        canonicalModelId: profile.modelId,
        profileId: profile.id,
      },
    };
    const product = {
      ...productFixture,
      profiles: [profile],
      evidence: [evidence],
      costs: Array.from({ length: 100 }, (_, i) => ({
        ...productFixture.costs[0]!,
        metricId: `cost-${i}`,
        modelId: profile.modelId,
        profileId: profile.id,
        sourceId: 'artificial-analysis',
        benchmarkId: 'artificial-analysis-intelligence-index',
        benchmarkVersion: '5.10',
        costType: 'MEASURED_TASK' as const,
        unit: 'USD_PER_TASK' as const,
        cost: 2,
        performance: 80,
      })),
    };
    expect(
      buildAdvancedCostSeries(product, ['artificial-analysis'])[0]?.points[0]
        ?.score,
    ).toBe(75);
    expect(evidenceSourceReads).toBeLessThan(10);
    evidence.rawScore = 90;
    expect(
      buildAdvancedCostSeries(product, ['artificial-analysis'])[0]?.points[0]
        ?.score,
    ).toBe(90);
    evidenceSourceReads = 0;
    expect(buildAdvancedCostModelOptions(product)).toHaveLength(1);
    expect(evidenceSourceReads).toBeLessThan(20);
    evidenceSourceReads = 0;
    expect(
      buildWeightedCostCurve(product)[0]?.sourceCosts[0]?.sourceScore,
    ).toBe(90);
    expect(evidenceSourceReads).toBeLessThan(10);
  });
  it('renders exactly one highest-ranked representative per base model', () => {
    const rows = getRepresentativeRows({
      ...productFixture,
      leaderboard: productFixture.leaderboard.toReversed(),
    });

    expect(rows.map(({ profileId }) => profileId)).toEqual([
      'openai-gpt-5-6-sol-max',
      'anthropic-claude-fable-5-standard',
      'google-gemini-3-1-pro-high',
    ]);
    expect(rows.map(({ rank }) => rank)).toEqual([1, 2, 3]);
  });

  // The candidate that must represent the model comes second.
  it.each<{ rule: string; candidates: [string, number, number | null][] }>([
    {
      rule: 'the higher Overall over a more complete profile',
      candidates: [
        ['complete', 8, 50],
        ['sparse', 4, 99],
      ],
    },
    {
      rule: 'a measured Overall over a null one',
      candidates: [
        ['complete', 8, null],
        ['sparse', 2, 10],
      ],
    },
    {
      rule: 'the first profileId on equal scores',
      candidates: [
        ['z', 7, 60],
        ['a', 3, 60],
      ],
    },
    {
      rule: 'the first profileId when both are null',
      candidates: [
        ['z', 8, null],
        ['a', 2, null],
      ],
    },
  ])('represents a model by $rule', ({ candidates }) => {
    const leaderboard = candidates.map(
      ([suffix, nonNullDimensions, overallScore]) =>
        representativeCandidate({
          profileId: `test-model-${suffix}`,
          nonNullDimensions,
          overallScore,
        }),
    );
    expect(
      getRepresentativeRows({ ...productFixture, leaderboard })[0]?.profileId,
    ).toBe(leaderboard[1]!.profileId);
  });

  it('keeps the representative profile first and exposes alternatives', () => {
    const profiles = getProfilesForModel(
      productFixture,
      'openai-gpt-5-6-sol',
      'openai-gpt-5-6-sol-max',
    );

    expect(profiles.map(({ id }) => id)).toEqual([
      'openai-gpt-5-6-sol-max',
      'openai-gpt-5-6-sol-high',
    ]);
  });

  it('keeps Included evidence profile-specific and Excluded evidence model-wide', () => {
    const maxRows = getEvidenceForProfile(
      productFixture,
      'openai-gpt-5-6-sol-max',
    );
    const highRows = getEvidenceForProfile(
      productFixture,
      'openai-gpt-5-6-sol-high',
    );

    expect(maxRows.map(({ id }) => id)).toEqual([
      'epoch:max',
      'terminal:max',
      'aggregate:max',
    ]);
    expect(highRows.map(({ id }) => id)).toEqual([
      'terminal:high',
      'aggregate:max',
    ]);
  });

  it('requires every explicit display-set benchmark and a complete rendered row', () => {
    const complete = productFixture.leaderboard[0]!;
    const missingCell = productFixture.leaderboard[2]!;
    const incompleteDimension = productFixture.leaderboard[1]!;

    expect(
      getMissingDisplaySetBenchmarks(
        productFixture,
        complete.profileId,
        displaySet,
      ),
    ).toEqual([]);
    expect(
      getMissingDisplaySetBenchmarks(
        productFixture,
        missingCell.profileId,
        displaySet,
      ),
    ).toEqual(['frontiermath']);
    expect(isMainEligibleRow(productFixture, complete, displaySet)).toBe(true);
    expect(isMainEligibleRow(productFixture, missingCell, displaySet)).toBe(
      false,
    );
    expect(
      isMainEligibleRow(productFixture, incompleteDimension, displaySet),
    ).toBe(false);
  });

  it('formats Product Profile identity from effort only', () => {
    const profile = productFixture.profiles[0]!;

    expect(getProfileIdentity(profile)).toBe('max');
    expect(getProfileDisplayName(profile)).toBe('GPT-5.6 Sol · max');
    expect(
      getProfileIdentity({
        ...profile,
        attributes: { effort: 'xhigh', harness: 'Codex' },
      }),
    ).toBe('xHigh');
    expect(
      getProfileIdentity({
        ...profile,
        attributes: { effort: null, harness: null },
      }),
    ).toBe('default');
  });
});

describe('cost chart view model', () => {
  it('compares AA scores and task costs only within the selected index version', () => {
    const template = productFixture.evidence[0]!;
    const profileId = 'openai-gpt-5-6-sol-max';
    const evidence = ['v4.2', 'v4.3'].map((version, i) => ({
      ...template,
      id: `aa-${version}`,
      sourceId: 'artificial-analysis',
      benchmarkId: 'artificial-analysis-intelligence-index',
      benchmarkVersion: version,
      inclusion: 'EXCLUDED' as const,
      rawScore: i === 0 ? 80 : 50,
      normalizedScore: null,
      model: { ...template.model, profileId },
    }));
    const baseCost = productFixture.costs.find(
      (c) => c.sourceId === 'artificial-analysis' && c.unit === 'USD_PER_TASK',
    )!;
    const product: PresetProductVersion = {
      ...productFixture,
      evidence,
      costs: ['v4.2', 'v4.3'].map((version, i) => ({
        ...baseCost,
        profileId,
        benchmarkVersion: version,
        cost: i === 0 ? 100 : 2,
      })),
    };
    expect(
      getSourceScore(product, 'artificial-analysis', profileId),
    ).toMatchObject({ score: 50, benchmarkVersion: 'v4.3' });
    expect(
      getSourceScore(product, 'artificial-analysis', profileId, 'v4.2'),
    ).toMatchObject({ score: 80, benchmarkVersion: 'v4.2' });
    const point = buildWeightedCostCurve(product)[0];
    expect(point?.sourceCosts[0]).toMatchObject({
      cost: 2,
      sourceScore: 50,
      scoreBenchmarkVersion: 'v4.3',
    });
    expect(
      buildAdvancedCostSeries(product, ['artificial-analysis'])[0]?.points[0]
        ?.sources[0],
    ).toMatchObject({ cost: 2, score: 50, scoreBenchmarkVersion: 'v4.3' });

    // A newer score with only an older/unknown-version cost must not leak in.
    for (const costs of [
      product.costs.slice(0, 1),
      [{ ...baseCost, profileId, benchmarkVersion: null }],
      [],
    ]) {
      const incomplete = { ...product, costs };
      expect(
        buildAdvancedCostSeries(incomplete, ['artificial-analysis']),
      ).toEqual([]);
      expect(buildWeightedCostCurve(incomplete)).toEqual([]);
    }
    // A missing profile score cannot borrow another profile's index.
    const missingScore = {
      ...product,
      evidence: evidence.map((row) => ({
        ...row,
        model: { ...row.model, profileId: 'other-profile' },
      })),
    };
    expect(
      getSourceScore(missingScore, 'artificial-analysis', profileId),
    ).toBeNull();
    expect(
      buildAdvancedCostSeries(missingScore, ['artificial-analysis']),
    ).toEqual([]);
    expect(
      buildWeightedCostCurve(missingScore)[0]?.sourceCosts[0],
    ).toMatchObject({
      cost: 2,
      sourceScore: null,
      scoreBasis: 'NONE',
      scoreBenchmarkId: null,
      scoreBenchmarkVersion: null,
    });
  });

  it('declares one score basis, or an explicit none, for every weighted cost source', () => {
    // A source missing from this table would fall back to whatever the caller
    // did by default; the whole point of N11 is that there is no default.
    expect(
      Object.keys(COST_SOURCE_WEIGHTS).filter(
        (sourceId) => !(sourceId in COST_SOURCE_SCORE_BASES),
      ),
    ).toEqual([]);
    expect(
      AVAILABLE_ADVANCED_COST_SOURCE_IDS.filter(
        (sourceId) => COST_SOURCE_SCORE_BASES[sourceId] == null,
      ),
    ).toEqual([]);
    // LiveBench's cost is per SUCCESSFUL task and is filed site-wide, so no
    // score was measured by the run that produced it. Null is the disclosure.
    expect(COST_SOURCE_SCORE_BASES['livebench']).toBeNull();
  });

  it('starts DeepSWE, CursorBench and ALE unselected but keeps them selectable', () => {
    const optional = ['deepswe', 'cursorbench', 'agents-last-exam'] as const;
    for (const sourceId of optional) {
      expect(ADVANCED_COST_SOURCE_IDS).not.toContain(sourceId);
      expect(AVAILABLE_ADVANCED_COST_SOURCE_IDS).toContain(sourceId);
    }
    expect(COST_SOURCE_SCORE_BASES['agents-last-exam']).toMatchObject({
      benchmarkId: 'agents-last-exam',
      field: 'normalized',
      inclusion: 'INCLUDED',
    });
  });

  it('reads each source score off that source declared benchmark only', () => {
    const template = productFixture.evidence.find(
      ({ benchmarkId }) => benchmarkId === 'terminal-bench-2-1',
    )!;
    const product: PresetProductVersion = {
      ...productFixture,
      evidence: [
        ...productFixture.evidence,
        {
          ...template,
          id: 'aa-index:max',
          benchmarkVersion: null,
          sourceId: 'artificial-analysis',
          benchmarkId: 'artificial-analysis-intelligence-index',
          inclusion: 'EXCLUDED',
          rawScore: 61.2,
          normalizedScore: null,
          model: {
            ...template.model,
            profileId: 'openai-gpt-5-6-sol-max',
            canonicalModelId: 'openai-gpt-5-6-sol',
          },
        },
        {
          ...template,
          id: 'aa-other:max',
          sourceId: 'artificial-analysis',
          benchmarkId: 'aa-briefcase',
          inclusion: 'INCLUDED',
          rawScore: 12,
          normalizedScore: 12,
          model: {
            ...template.model,
            profileId: 'openai-gpt-5-6-sol-max',
            canonicalModelId: 'openai-gpt-5-6-sol',
          },
        },
      ],
    };

    // The second AA row is off-basis and must not move the number, which is
    // exactly what the old "mean of every INCLUDED AA row" did.
    expect(
      getSourceScore(product, 'artificial-analysis', 'openai-gpt-5-6-sol-max'),
    ).toEqual({
      score: 61.2,
      basis: 'AA_INTELLIGENCE_INDEX',
      benchmarkId: 'artificial-analysis-intelligence-index',
      sourceEffort: 'max',
      benchmarkVersion: null,
    });

    const aaSource = buildWeightedCostCurve(product)
      .find(({ profileId }) => profileId === 'openai-gpt-5-6-sol-max')
      ?.sourceCosts.find(({ sourceId }) => sourceId === 'artificial-analysis');
    expect(aaSource?.sourceScore).toBe(61.2);
    expect(aaSource?.scoreBasis).toBe('AA_INTELLIGENCE_INDEX');
    expect(aaSource?.scoreBenchmarkId).toBe(
      'artificial-analysis-intelligence-index',
    );
  });

  it('excludes API prices and combines task costs into one normalized point per profile', () => {
    const points = buildWeightedCostCurve(productFixture);

    expect(points.map(({ profileId }) => profileId)).toEqual([
      'openai-gpt-5-6-sol-max',
      'anthropic-claude-fable-5-standard',
    ]);
    expect(
      points.every(
        ({ normalizedCost }) => Math.abs(normalizedCost - 50) < 1e-10,
      ),
    ).toBe(true);
    expect(points.every(({ sourceCount }) => sourceCount === 1)).toBe(true);
  });

  it('builds a deterministic non-dominated value frontier', () => {
    const points = buildWeightedCostCurve(productFixture);
    const frontier = getCostParetoFrontier(points);

    expect(frontier.map(({ profileId }) => profileId)).toEqual([
      'openai-gpt-5-6-sol-max',
    ]);
  });

  it('selects the same profile ID as getRepresentativeRows for a multi-profile model in the weighted cost curve', () => {
    const productWithMultiProfileCosts = {
      ...productFixture,
      leaderboard: productFixture.leaderboard.map((row) =>
        row.profileId === 'openai-gpt-5-6-sol-high'
          ? {
              ...row,
              overallScore: 99,
              dimensions: row.dimensions.map((dimension, index) =>
                index < 4
                  ? dimension
                  : { ...dimension, score: null, componentCount: 0 },
              ),
            }
          : row,
      ),
      costs: [
        ...productFixture.costs,
        {
          modelId: 'openai-gpt-5-6-sol',
          profileId: 'openai-gpt-5-6-sol-high',
          costType: 'MEASURED_TASK' as const,
          cost: 0.85,
          performance: 84.2,
          assumptionId: null,
          sourceUrl: 'https://artificialanalysis.ai/models',
          sourceId: 'artificial-analysis',
          metricId: 'cost-per-intelligence-index-task',
          metricName: 'Cost per Intelligence Index task',
          unit: 'USD_PER_TASK' as const,
          benchmarkId: 'artificial-analysis-intelligence-index',
          benchmarkVersion: null,
          evidenceIds: [
            'sha256:ccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccd051',
          ],
        },
      ],
    };
    const reps = getRepresentativeRows(productWithMultiProfileCosts);
    const solRep = reps.find((r) => r.modelId === 'openai-gpt-5-6-sol');
    expect(solRep?.profileId).toBe('openai-gpt-5-6-sol-high');

    const points = buildWeightedCostCurve(productWithMultiProfileCosts);
    const solPoints = points.filter((p) => p.modelId === 'openai-gpt-5-6-sol');

    // Emits at most the selected representative profile
    expect(solPoints).toHaveLength(1);
    expect(solPoints[0]?.profileId).toBe(solRep?.profileId);
    expect(solPoints[0]?.performance).toBe(solRep?.overallScore);
    // The representative has a cost of its own, so the point is priced by it.
    expect(solPoints[0]?.selectedProfileIds).toEqual([solRep?.profileId]);
  });

  it('uses the best available profile for a source when the global representative has no cost data', () => {
    const productWithoutRepCost = {
      ...productFixture,
      costs: productFixture.costs
        .filter((c) => c.profileId !== 'openai-gpt-5-6-sol-max')
        .concat([
          {
            modelId: 'openai-gpt-5-6-sol',
            profileId: 'openai-gpt-5-6-sol-high',
            costType: 'MEASURED_TASK' as const,
            cost: 0.85,
            performance: 84.2,
            assumptionId: null,
            sourceUrl: 'https://artificialanalysis.ai/models',
            sourceId: 'artificial-analysis',
            metricId: 'cost-per-intelligence-index-task',
            metricName: 'Cost per Intelligence Index task',
            unit: 'USD_PER_TASK' as const,
            benchmarkId: 'artificial-analysis-intelligence-index',
            benchmarkVersion: null,
            evidenceIds: [
              'sha256:ccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccd052',
            ],
          },
        ]),
    };
    const reps = getRepresentativeRows(productWithoutRepCost);
    const solRep = reps.find((r) => r.modelId === 'openai-gpt-5-6-sol');
    expect(solRep?.profileId).toBe('openai-gpt-5-6-sol-max');

    const points = buildWeightedCostCurve(productWithoutRepCost);
    const solPoints = points.filter((p) => p.modelId === 'openai-gpt-5-6-sol');
    expect(solPoints).toHaveLength(1);
    expect(solPoints[0]?.selectedProfileIds).toEqual([
      'openai-gpt-5-6-sol-high',
    ]);
  });

  it('indexes every ranked profile by its own task costs', () => {
    const oneRowPerModel = {
      ...productFixture,
      leaderboard: getRepresentativeRows(productFixture),
    };
    const index = buildProfileCostIndex(oneRowPerModel);
    // With one ranked profile per model the table and the chart agree.
    const plotted = buildWeightedCostCurve(oneRowPerModel);
    expect(plotted.length).toBeGreaterThan(0);
    plotted.forEach((point) => {
      expect(index.get(point.profileId)).toBeCloseTo(point.normalizedCost, 10);
    });

    // A second effort of a model gets an index of its own, and only ranked
    // profiles set the scale.
    const cheaper = {
      ...productFixture.costs.find(
        (cost) =>
          cost.profileId === 'openai-gpt-5-6-sol-max' &&
          cost.costType === 'MEASURED_TASK',
      )!,
      profileId: 'openai-gpt-5-6-sol-high',
      cost: 0.0001,
      performance: null,
    };
    const withSecondEffort = {
      ...productFixture,
      costs: [...productFixture.costs, cheaper],
    };
    const both = buildProfileCostIndex(withSecondEffort);
    expect(both.get('openai-gpt-5-6-sol-high')).toBeLessThan(
      both.get('openai-gpt-5-6-sol-max')!,
    );
    const maxOnly = buildProfileCostIndex({
      ...withSecondEffort,
      leaderboard: withSecondEffort.leaderboard.filter(
        (row) => row.profileId !== 'openai-gpt-5-6-sol-high',
      ),
    });
    expect(maxOnly.has('openai-gpt-5-6-sol-high')).toBe(false);
    expect(maxOnly.get('openai-gpt-5-6-sol-max')).toBeCloseTo(
      buildProfileCostIndex(oneRowPerModel).get('openai-gpt-5-6-sol-max')!,
      10,
    );

    // The chart of a comparison plots each ranked effort at that index, and
    // Economy is the same index turned around.
    const points = buildProfileCostCurve(withSecondEffort);
    expect(
      points
        .filter((point) => point.modelId === 'openai-gpt-5-6-sol')
        .map((point) => point.profileId)
        .toSorted(),
    ).toEqual(['openai-gpt-5-6-sol-high', 'openai-gpt-5-6-sol-max']);
    const economy = buildProfileEconomy(withSecondEffort);
    points.forEach((point) => {
      expect(point.normalizedCost).toBe(both.get(point.profileId));
      expect(economy.get(point.profileId)).toBe(100 - point.normalizedCost);
      expect(point.performance).toBe(
        withSecondEffort.leaderboard.find(
          (row) => row.profileId === point.profileId,
        )?.overallScore,
      );
    });
  });

  it('uses equal benchmark weights and excludes model-catalog costs', () => {
    const weightedIds = Object.keys(COST_SOURCE_WEIGHTS);
    expect(weightedIds.toSorted()).toEqual(
      [
        'agents-last-exam',
        'arc-prize',
        'artificial-analysis',
        'cursorbench',
        'deepswe',
        'frontier-code',
        'livebench',
        'vals-ai',
        'zapier-automationbench',
      ].toSorted(),
    );
    const equalWeight = 1 / weightedIds.length;
    expect(
      Object.values(COST_SOURCE_WEIGHTS).every(
        (weight) => weight === equalWeight,
      ),
    ).toBe(true);

    const taskTemplate = productFixture.costs.find(
      ({ costType }) => costType === 'MEASURED_TASK',
    )!;
    const product = {
      ...productFixture,
      costs: [
        ...productFixture.costs,
        ...(
          [
            'livebench',
            'frontier-code',
            'arc-prize',
            'vals-ai',
            'model-catalog',
          ] as const
        ).map((sourceId, index) => ({
          ...taskTemplate,
          sourceId,
          cost: 1.5 + index,
          performance: 88.1,
          unit: 'USD_PER_TASK' as const,
          // Frontier Code admits only its 2.0 cost (user decision 2026-10-28).
          ...(sourceId === 'frontier-code'
            ? { benchmarkId: 'frontier-code-2-0', benchmarkVersion: '2.0' }
            : {}),
        })),
      ],
    };

    const points = buildWeightedCostCurve(product);
    const sol = points.find(({ modelId }) => modelId === 'openai-gpt-5-6-sol');
    expect(sol?.sourceCount).toBe(5);
    expect(
      sol?.sourceCosts
        .map(({ sourceId, weight }) => [sourceId, weight] as const)
        .toSorted(([left], [right]) => left.localeCompare(right)),
    ).toEqual([
      ['arc-prize', equalWeight],
      ['artificial-analysis', equalWeight],
      ['frontier-code', equalWeight],
      ['livebench', equalWeight],
      ['vals-ai', equalWeight],
    ]);
    expect(
      sol?.sourceCosts.some(({ sourceId }) => sourceId === 'model-catalog'),
    ).toBe(false);
  });

  it('never admits API-standardized token prices to the advanced chart', () => {
    const profile = productFixture.profiles[0]!;
    const seriesFor = (costType: 'AGENT_TASK' | 'API_STANDARDIZED') =>
      buildAdvancedCostSeries(
        {
          ...productFixture,
          costs: [
            {
              ...taskCost('deepswe', profile.id, profile.modelId, 2),
              costType,
            },
          ],
          evidence: [
            sourceEvidence('deepswe', profile.id, profile.modelId, 75),
          ],
        },
        ['deepswe'],
      );

    expect(seriesFor('AGENT_TASK')).toHaveLength(1);
    expect(seriesFor('API_STANDARDIZED')).toEqual([]);
  });

  it('excludes profiles missing one required source, but keeps one-point model series', () => {
    const profiles = [
      {
        ...productFixture.profiles[0]!,
        id: 'openai-gpt-5-6-sol-low',
        modelId: 'openai-gpt-5-6-sol',
        displayName: 'GPT-5.6 Sol · low',
        attributes: { effort: 'low', harness: null },
      },
      {
        ...productFixture.profiles[0]!,
        id: 'openai-gpt-5-6-sol-max',
        modelId: 'openai-gpt-5-6-sol',
        displayName: 'GPT-5.6 Sol · max',
        attributes: { effort: 'max', harness: null },
      },
      {
        ...productFixture.profiles[0]!,
        id: 'openai-gpt-5-6-sol-default',
        modelId: 'openai-gpt-5-6-sol',
        displayName: 'GPT-5.6 Sol · default',
        attributes: { effort: 'default', harness: null },
      },
      {
        ...productFixture.profiles[0]!,
        id: 'openai-gpt-5-6-sol-incomplete',
        modelId: 'openai-gpt-5-6-sol',
        displayName: 'GPT-5.6 Sol · incomplete',
        attributes: { effort: 'medium', harness: null },
      },
      {
        ...productFixture.profiles[2]!,
        id: 'anthropic-claude-fable-5-low',
        modelId: 'anthropic-claude-fable-5',
        displayName: 'Claude Fable 5 · low',
        attributes: { effort: 'low', harness: null },
      },
      {
        ...productFixture.profiles[2]!,
        id: 'anthropic-claude-fable-5-incomplete',
        modelId: 'anthropic-claude-fable-5',
        displayName: 'Claude Fable 5 · incomplete',
        attributes: { effort: 'high', harness: null },
      },
      {
        ...productFixture.profiles[3]!,
        id: 'google-gemini-3-1-pro-low',
        modelId: 'google-gemini-3-1-pro',
        displayName: 'Gemini 3.1 Pro · low',
        attributes: { effort: 'low', harness: null },
      },
    ];

    const solProfiles = [
      ['openai-gpt-5-6-sol-low', 10],
      ['openai-gpt-5-6-sol-max', 30],
      ['openai-gpt-5-6-sol-default', 20],
    ] as const;

    const solCosts = solProfiles.flatMap(([profileId, cost]) =>
      FIVE_SOURCES.map((sourceId, index) =>
        taskCost(sourceId, profileId, 'openai-gpt-5-6-sol', cost + index),
      ),
    );
    const solEvidence = solProfiles.flatMap(([profileId, score]) =>
      FIVE_SOURCES.map((sourceId, index) =>
        sourceEvidence(
          sourceId,
          profileId,
          'openai-gpt-5-6-sol',
          score + index,
        ),
      ),
    );

    // Incomplete profile for Sol: only two of the five sources.
    const twoSources = ['artificial-analysis', 'deepswe'];
    const solIncompleteCosts = twoSources.map((sourceId, index) =>
      taskCost(
        sourceId,
        'openai-gpt-5-6-sol-incomplete',
        'openai-gpt-5-6-sol',
        15 + index,
      ),
    );
    const solIncompleteEvidence = twoSources.map((sourceId, index) =>
      sourceEvidence(
        sourceId,
        'openai-gpt-5-6-sol-incomplete',
        'openai-gpt-5-6-sol',
        50 + index,
      ),
    );

    // Claude: low has all five sources, incomplete has only one.
    const claude = 'anthropic-claude-fable-5';
    const claudeCosts = [
      ...FIVE_SOURCES.map((sourceId, index) =>
        taskCost(sourceId, `${claude}-low`, claude, 5 + index),
      ),
      taskCost('artificial-analysis', `${claude}-incomplete`, claude, 8),
    ];
    const claudeEvidence = [
      ...FIVE_SOURCES.map((sourceId, index) =>
        sourceEvidence(sourceId, `${claude}-low`, claude, 80 + index),
      ),
      sourceEvidence('artificial-analysis', `${claude}-incomplete`, claude, 85),
    ];

    // Gemini: low has only two sources, so Gemini has no qualifying profile.
    const gemini = 'google-gemini-3-1-pro';
    const geminiCosts = twoSources.map((sourceId, index) =>
      taskCost(sourceId, `${gemini}-low`, gemini, 4 + index),
    );
    const geminiEvidence = twoSources.map((sourceId, index) =>
      sourceEvidence(sourceId, `${gemini}-low`, gemini, 70 + index),
    );

    const product: PresetProductVersion = {
      ...productFixture,
      profiles,
      costs: [
        ...solCosts,
        ...solIncompleteCosts,
        ...claudeCosts,
        ...geminiCosts,
      ],
      evidence: [
        ...solEvidence,
        ...solIncompleteEvidence,
        ...claudeEvidence,
        ...geminiEvidence,
      ],
    };

    const series = buildAdvancedCostSeries(product, FIVE_SOURCES);

    // Only GPT-5.6 Sol and Claude Fable 5 qualify; Gemini is completely omitted
    expect(series.map(({ modelId }) => modelId)).toEqual([
      'anthropic-claude-fable-5',
      'openai-gpt-5-6-sol',
    ]);

    // Claude Fable 5 has a single qualifying effort and produces a 1-point series
    const claudeSeries = series.find(
      ({ modelId }) => modelId === 'anthropic-claude-fable-5',
    )!;
    expect(claudeSeries.points).toHaveLength(1);
    expect(claudeSeries.points[0]?.profileId).toBe(
      'anthropic-claude-fable-5-low',
    );
    expect(claudeSeries.points[0]?.effort).toBe('low');

    // GPT-5.6 Sol has 3 qualifying efforts (the incomplete one is dropped)
    const solSeries = series.find(
      ({ modelId }) => modelId === 'openai-gpt-5-6-sol',
    )!;
    expect(solSeries.points).toHaveLength(3);
    expect(solSeries.points.map(({ effort }) => effort)).toEqual([
      'low',
      'max',
      'default',
    ]);
    expect(
      solSeries.points.find(({ effort }) => effort === 'default')
        ?.isDefaultEffort,
    ).toBe(true);

    const twoSourceSeries = buildAdvancedCostSeries(product, [
      'artificial-analysis',
      'deepswe',
    ]);
    const twoSourceSol = twoSourceSeries.find(
      ({ modelId }) => modelId === 'openai-gpt-5-6-sol',
    )!;
    expect(twoSourceSol.points.map(({ effort }) => effort)).toEqual([
      'low',
      'medium',
      'max',
      'default',
    ]);
    expect(
      twoSourceSol.points.find(({ effort }) => effort === 'medium')?.sources,
    ).toHaveLength(2);
    expect(
      twoSourceSol.points
        .find(({ effort }) => effort === 'medium')
        ?.sources.map(({ sourceId }) => sourceId),
    ).toEqual(['artificial-analysis', 'deepswe']);
    expect(
      twoSourceSol.points.find(({ effort }) => effort === 'medium')?.score,
    ).toBeCloseTo(50.5, 5);

    const options = buildAdvancedCostModelOptions(product);
    expect(
      options
        .find(({ modelId }) => modelId === 'openai-gpt-5-6-sol')
        ?.efforts.map(({ effort }) => effort),
    ).toEqual(['low', 'medium', 'max', 'default']);
    expect(buildAdvancedCostSeries(product, [])).toEqual([]);
  });

  it('computes Y as the plain arithmetic mean of the five source scores without min-max normalization', () => {
    const profile = {
      ...productFixture.profiles[0]!,
      id: 'test-model-high',
      modelId: 'test-model',
      displayName: 'Test Model · high',
      attributes: { effort: 'high', harness: null },
    };

    const scores = [60, 75, 90, 95, 30];
    const product: PresetProductVersion = {
      ...productFixture,
      profiles: [profile],
      costs: FIVE_SOURCES.map((sourceId, index) =>
        taskCost(sourceId, profile.id, profile.modelId, 1 + index),
      ),
      evidence: FIVE_SOURCES.map((sourceId, index) =>
        sourceEvidence(sourceId, profile.id, profile.modelId, scores[index]!),
      ),
    };

    const series = buildAdvancedCostSeries(product, FIVE_SOURCES);
    expect(series).toHaveLength(1);
    const point = series[0]!.points[0]!;

    // Expected Y = (60 + 75 + 90 + 95 + 30) / 5 = 70.0
    expect(point.score).toBeCloseTo(70.0, 5);
    expect(
      point.sources.find(
        ({ sourceId }) => sourceId === 'zapier-automationbench',
      ),
    ).toMatchObject({
      sourceId: 'zapier-automationbench',
      scoreBasis: 'ZAPIER_AUTOMATIONBENCH_1_5',
      scoreBenchmarkId: 'automationbench-1-5',
      score: 30,
      cost: 5,
    });
    expect(point.costIndex).toBeCloseTo(
      point.sources.reduce((sum, source) => sum + source.normalizedCost, 0) / 5,
      5,
    );

    const withoutZapierCost = {
      ...product,
      costs: product.costs.filter(
        (row) => row.sourceId !== 'zapier-automationbench',
      ),
    };
    expect(buildAdvancedCostSeries(withoutZapierCost, FIVE_SOURCES)).toEqual(
      [],
    );
    const fourSources = FIVE_SOURCES.filter(
      (id) => id !== 'zapier-automationbench',
    );
    expect(
      buildAdvancedCostSeries(withoutZapierCost, fourSources)[0]?.points[0]
        ?.score,
    ).toBeCloseTo(80, 5);
    expect(
      buildAdvancedCostSeries(
        {
          ...product,
          evidence: product.evidence.filter(
            (row) => row.sourceId !== 'zapier-automationbench',
          ),
        },
        FIVE_SOURCES,
      ),
    ).toEqual([]);
  });

  it('keeps point X values untouched when another model is removed from the product', () => {
    const profiles = [
      {
        ...productFixture.profiles[0]!,
        id: 'model-a-high',
        modelId: 'model-a',
        displayName: 'Model A · high',
        attributes: { effort: 'high', harness: null },
      },
      {
        ...productFixture.profiles[1]!,
        id: 'model-b-high',
        modelId: 'model-b',
        displayName: 'Model B · high',
        attributes: { effort: 'high', harness: null },
      },
    ];

    // Background task costs to anchor the population source ranges (min/max)
    const backgroundCosts = [
      taskCost('artificial-analysis', 'anchor-min', 'anchor-m', 0.5),
      taskCost('artificial-analysis', 'anchor-max', 'anchor-m', 10.0),
      taskCost('frontier-code', 'anchor-min', 'anchor-m', 2.0),
      taskCost('frontier-code', 'anchor-max', 'anchor-m', 50.0),
      taskCost('arc-prize', 'anchor-min', 'anchor-m', 0.25),
      taskCost('arc-prize', 'anchor-max', 'anchor-m', 5.0),
    ];

    const modelACosts = [
      taskCost('artificial-analysis', 'model-a-high', 'model-a', 2.0),
      taskCost('frontier-code', 'model-a-high', 'model-a', 10.0),
      taskCost('arc-prize', 'model-a-high', 'model-a', 1.0),
    ];
    const modelAEvidence = [
      sourceEvidence('artificial-analysis', 'model-a-high', 'model-a', 70),
      sourceEvidence('frontier-code', 'model-a-high', 'model-a', 80),
      sourceEvidence('arc-prize', 'model-a-high', 'model-a', 85),
    ];

    const modelBCosts = [
      taskCost('artificial-analysis', 'model-b-high', 'model-b', 3.0),
      taskCost('frontier-code', 'model-b-high', 'model-b', 15.0),
      taskCost('arc-prize', 'model-b-high', 'model-b', 1.5),
    ];
    const modelBEvidence = [
      sourceEvidence('artificial-analysis', 'model-b-high', 'model-b', 65),
      sourceEvidence('frontier-code', 'model-b-high', 'model-b', 75),
      sourceEvidence('arc-prize', 'model-b-high', 'model-b', 80),
    ];

    const fullProduct: PresetProductVersion = {
      ...productFixture,
      profiles,
      costs: [...backgroundCosts, ...modelACosts, ...modelBCosts],
      evidence: [...modelAEvidence, ...modelBEvidence],
    };

    const withoutModelBProduct: PresetProductVersion = {
      ...productFixture,
      profiles: [profiles[0]!],
      costs: [...backgroundCosts, ...modelACosts],
      evidence: [...modelAEvidence],
    };

    const sources = ADVANCED_COST_SOURCE_IDS.filter(
      (id) => id !== 'zapier-automationbench',
    );
    const seriesFull = buildAdvancedCostSeries(fullProduct, sources);
    const seriesWithoutB = buildAdvancedCostSeries(
      withoutModelBProduct,
      sources,
    );

    const modelAPointFull = seriesFull.find(
      ({ modelId }) => modelId === 'model-a',
    )?.points[0];
    const modelAPointWithoutB = seriesWithoutB.find(
      ({ modelId }) => modelId === 'model-a',
    )?.points[0];

    expect(modelAPointFull).toBeDefined();
    expect(modelAPointWithoutB).toBeDefined();
    expect(modelAPointFull?.costIndex).toBe(modelAPointWithoutB?.costIndex);
    expect(modelAPointFull?.score).toBe(modelAPointWithoutB?.score);
  });
});

describe('partial coverage disclosure (R19)', () => {
  it('lists profiles that hold four of the five dimensions with the axis they lack', () => {
    const rows = getPartialCoverageRows(productFixture);

    expect(rows.map(({ profileId }) => profileId)).toEqual([
      'anthropic-claude-fable-5-standard',
    ]);
    expect(rows[0]?.missingDimension).toBe('language');
    expect(rows[0]?.displayName).toBe('Claude Fable 5 · standard');
    expect(
      rows[0]?.dimensions.filter(({ score }) => score === null),
    ).toHaveLength(1);

    const twoMissing = {
      ...productFixture,
      leaderboard: productFixture.leaderboard.map((row) => ({
        ...row,
        dimensions: row.dimensions.map((dimension, index) =>
          index < 2
            ? { ...dimension, score: null, componentCount: 0 }
            : dimension,
        ),
        overallScore: null,
      })),
    };
    expect(getPartialCoverageRows(twoMissing)).toEqual([]);
  });
});
