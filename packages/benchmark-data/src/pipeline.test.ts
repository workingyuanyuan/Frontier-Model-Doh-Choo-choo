import { describe, expect, it } from 'vitest';

import {
  applyProductProfilePolicy,
  applyProductProfilePolicyToCosts,
  buildProduct,
  deriveModelProfiles,
  scoreProfiles,
  type CandidateResult,
  type CostRecord,
  type ModelCatalog,
  type ProfilePolicy,
} from './index.js';

const evidenceId =
  'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' as const;

const profilePolicy: ProfilePolicy = {
  schemaVersion: 'profile-policy-v2',
  effortOrder: ['non-reasoning', 'low', 'medium', 'high', 'xhigh', 'max'],
  defaultEffort: 'default',
};

const makeCandidate = (
  overrides: Partial<CandidateResult> = {},
): CandidateResult => ({
  schemaVersion: 'candidate-result-v1',
  id: 'result-vendor',
  sourceId: 'openai',
  sourceRole: 'VENDOR',
  benchmarkId: 'terminal-bench-2-1',
  benchmarkVersion: '2.1',
  model: {
    rawName: 'GPT-5.6 Sol (max)',
    canonicalModelId: 'openai-gpt-5-6-sol',
    profileId: 'openai-gpt-5-6-sol-max',
  },
  profile: {
    effort: 'max',
    thinking: null,
    tools: true,
    harness: 'terminus-2',
    contextWindowTokens: null,
    quantization: null,
    attempts: 1,
  },
  metric: {
    id: 'terminal-bench-score',
    name: 'Score',
    unit: 'percent',
    higherIsBetter: true,
  },
  rawScore: 82,
  normalizedScore: 82,
  acquisitionStatus: 'FULL',
  inclusion: 'INCLUDED',
  exclusionReason: null,
  sourceUrl: 'https://openai.com/index/gpt-5-6/',
  observedAt: '2026-07-16T00:00:00.000Z',
  sourcePublishedAt: '2026-07-09T00:00:00.000Z',
  evidenceIds: [evidenceId],
  provenance: {
    rawScore: {
      evidenceId,
      method: 'DOM',
      locator: 'Terminal-Bench 2.1 table',
    },
  },
  ...overrides,
});

const makeCost = (overrides: Partial<CostRecord> = {}): CostRecord => ({
  schemaVersion: 'cost-record-v1',
  id: 'cost-vendor',
  sourceId: 'openai',
  model: {
    rawName: 'GPT-5.6 Sol',
    canonicalModelId: 'openai-gpt-5-6-sol',
    profileId: 'openai-gpt-5-6-sol-max',
  },
  profile: {
    effort: null,
    thinking: null,
    tools: null,
    harness: null,
    contextWindowTokens: null,
    quantization: null,
    attempts: null,
  },
  costType: 'AGENT_TASK',
  metricId: 'mean-cost',
  metricName: 'Mean cost',
  unit: 'USD_PER_TASK',
  inputPerMillionTokens: null,
  outputPerMillionTokens: null,
  cost: 1,
  assumptionId: null,
  benchmarkId: 'terminal-bench-2-1',
  benchmarkVersion: '2.1',
  inclusion: 'INCLUDED',
  exclusionReason: null,
  sourceUrl: 'https://example.test/cost',
  observedAt: '2026-07-16T00:00:00.000Z',
  sourcePublishedAt: null,
  evidenceIds: [evidenceId],
  provenance: {
    cost: {
      evidenceId,
      method: 'MANUAL',
      locator: '$.cost',
    },
  },
  ...overrides,
});

describe('scoreProfiles', () => {
  it('does not produce an overall score without a mapped normalized result', () => {
    const scored = scoreProfiles(
      [makeCandidate({ normalizedScore: null })],
      new Map([['terminal-bench-2-1', 'coding']]),
      new Set(['terminal-bench-2-1']),
    );

    expect(scored[0]?.overallScore).toBeNull();
  });

  it('weights a single independent benchmark at half a dimension with two designs', () => {
    const scored = scoreProfiles(
      [
        makeCandidate({
          id: 'r1',
          benchmarkId: 'reason-one',
          normalizedScore: 90,
        }),
        makeCandidate({
          id: 'r2',
          benchmarkId: 'reason-two',
          normalizedScore: 70,
        }),
        makeCandidate({
          id: 'c1',
          benchmarkId: 'comprehension-one',
          normalizedScore: 20,
        }),
      ],
      new Map([
        ['reason-one', 'reasoning'],
        ['reason-two', 'reasoning'],
        ['comprehension-one', 'comprehension'],
      ]),
      new Set(['reason-one', 'reason-two', 'comprehension-one']),
    );
    expect(scored[0]!.dimensions).toEqual([
      { dimension: 'reasoning', score: 80, componentCount: 2 },
      { dimension: 'comprehension', score: 20, componentCount: 1 },
    ]);
    expect(scored[0]!.overallScore).toBe(60);
  });

  it('averages metrics within a benchmark without adding an independent design', () => {
    const first = makeCandidate({
      id: 'first',
      benchmarkId: 'same-design',
      normalizedScore: 100,
    });
    const second = makeCandidate({
      id: 'second',
      benchmarkId: 'same-design',
      normalizedScore: 0,
      metric: { ...first.metric, id: 'second-metric' },
    });
    const scored = scoreProfiles(
      [first, second],
      new Map([['same-design', 'knowledge']]),
      new Set(['same-design']),
    );
    expect(scored[0]!.dimensions).toEqual([
      { dimension: 'knowledge', score: 50, componentCount: 1 },
    ]);
    expect(scored[0]!.overallScore).toBe(50);
  });

  it('activates language when scored evidence is present and returns no axes for an empty set', () => {
    const candidates = [
      makeCandidate({ benchmarkId: 'writing', normalizedScore: 75 }),
    ];
    const mapping = new Map([['writing', 'language' as const]]);
    expect(
      scoreProfiles(candidates, mapping, new Set(['writing']))[0]!.dimensions,
    ).toEqual([{ dimension: 'language', score: 75, componentCount: 1 }]);
    expect(scoreProfiles(candidates, mapping, new Set())).toEqual([]);
  });
});

/**
 * A one-preset display set covering the benchmarks a test actually uses.
 * Ruling R1 makes the preset the scoring basis, so `buildProduct` needs one;
 * these fixtures only care that their own benchmark is inside it.
 */
const displaySetFor = (
  benchmarkIds: string[],
): Parameters<typeof buildProduct>[0]['displaySet'] => ({
  schemaVersion: 'display-set-v2',
  defaultPresetId: 'test-preset',
  presets: [
    {
      id: 'test-preset',
      targetModelCount: 1,
      family: 'aa-frontier' as const,
      benchmarkIds,
    },
  ],
});

describe('buildProduct', () => {
  it('keeps preset scores, ranks, profiles and costs stable when comparison evidence is added', () => {
    const catalog: ModelCatalog = {
      schemaVersion: 'model-catalog-v1',
      models: [],
    };
    const unlabelled = makeCandidate({
      id: 'unlabelled',
      sourceId: 'livebench',
      model: {
        ...makeCandidate().model,
        rawName: 'GPT-5.6 Sol',
        profileId: null,
      },
      profile: { ...makeCandidate().profile, effort: null },
    });
    const high = makeCandidate({
      id: 'established-high',
      sourceId: 'deepswe',
      benchmarkId: 'deepswe-1-1',
      profile: { ...makeCandidate().profile, effort: 'high' },
    });
    const comparison = makeCandidate({
      id: 'comparison-max',
      sourceId: 'frontier-swe',
      benchmarkId: 'frontier-swe-v2',
      normalizedScore: 1,
    });
    const comparisonOnly = new Set(['frontier-swe-v2']);
    const baselineCandidates = applyProductProfilePolicy(
      [unlabelled, high],
      catalog,
      profilePolicy,
    );
    const candidates = applyProductProfilePolicy(
      [unlabelled, high, comparison],
      catalog,
      profilePolicy,
      comparisonOnly,
    );
    expect(candidates.slice(0, 2)).toEqual(baselineCandidates);
    expect(candidates[0]!.model.profileId).toBe('openai-gpt-5-6-sol-high');
    // Without the comparison boundary, a new max-effort source wins the tie.
    expect(
      applyProductProfilePolicy(
        [unlabelled, high, comparison],
        catalog,
        profilePolicy,
      )[0]!.model.profileId,
    ).toBe('openai-gpt-5-6-sol-max');
    const cost = makeCost({ sourceId: 'livebench' });
    const costs = applyProductProfilePolicyToCosts(
      [cost],
      [unlabelled, high, comparison],
      catalog,
      profilePolicy,
      comparisonOnly,
    );
    expect(costs).toEqual(
      applyProductProfilePolicyToCosts(
        [cost],
        [unlabelled, high],
        catalog,
        profilePolicy,
      ),
    );
    const input = {
      generatedAt: '2026-07-16T00:00:00.000Z',
      sourceSnapshotIds: [],
      catalog,
      manualModels: [{ modelId: 'openai-gpt-5-6-sol', reason: 'Fixture' }],
      benchmarkDimensions: new Map([
        ['terminal-bench-2-1', 'coding' as const],
        ['deepswe-1-1', 'coding' as const],
        ['frontier-swe-v2', 'coding' as const],
      ]),
      displaySet: displaySetFor(['terminal-bench-2-1', 'deepswe-1-1']),
      costRecords: costs,
      comparisonOnlyBenchmarkIds: comparisonOnly,
    };
    const baseline = buildProduct({
      ...input,
      candidates: baselineCandidates,
      profiles: deriveModelProfiles(baselineCandidates, catalog),
    });
    const added = buildProduct({
      ...input,
      candidates,
      profiles: deriveModelProfiles(candidates, catalog),
    });
    expect(added.presets).toEqual(baseline.presets);
    expect(added.costs).toEqual(baseline.costs);
    expect(added.frontier).toEqual(baseline.frontier);
    expect(added.comparisonEvidenceIds).toContain('comparison-max');
    expect(added.profiles.map(({ id }) => id)).toContain(
      'openai-gpt-5-6-sol-max',
    );
    expect(() =>
      buildProduct({
        ...input,
        candidates,
        profiles: deriveModelProfiles(candidates, catalog),
        displaySet: displaySetFor(['frontier-swe-v2']),
      }),
    ).toThrow('comparison-only benchmark');
  });

  it('publishes current comparison measurements and profiles beyond the presets', () => {
    const first = makeCandidate({ id: 'older', sourceRole: 'ORGANIZER' });
    const winner = {
      ...first,
      id: 'newer',
      sourcePublishedAt: '2026-07-15T00:00:00.000Z',
    };
    const extra = makeCandidate({
      id: 'outside-preset',
      benchmarkId: 'frontiermath',
      model: { ...first.model, profileId: 'openai-gpt-5-6-sol-low' },
      profile: { ...first.profile, effort: 'low' },
    });
    const excluded = {
      ...first,
      id: 'excluded',
      inclusion: 'EXCLUDED' as const,
      exclusionReason: 'Not comparable',
    };
    const candidates = [first, winner, extra, excluded];
    const catalog: ModelCatalog = {
      schemaVersion: 'model-catalog-v1',
      models: [],
    };
    const product = buildProduct({
      generatedAt: '2026-07-16T00:00:00.000Z',
      sourceSnapshotIds: ['test:snapshot'],
      candidates,
      profiles: deriveModelProfiles(candidates, catalog),
      catalog,
      manualModels: [{ modelId: 'openai-gpt-5-6-sol', reason: 'Fixture' }],
      benchmarkDimensions: new Map([
        ['terminal-bench-2-1', 'coding'],
        ['frontiermath', 'reasoning'],
      ]),
      displaySet: displaySetFor(['terminal-bench-2-1']),
    });
    expect(product.comparisonEvidenceIds).toEqual(['newer', 'outside-preset']);
    expect(product.profiles.map((profile) => profile.id)).toContain(
      'openai-gpt-5-6-sol-low',
    );
    expect(
      product.presets[0]!.leaderboard.map((row) => row.profileId),
    ).not.toContain('openai-gpt-5-6-sol-low');
  });
  it('detaches an excluded result whose effort has no scored profile', () => {
    const scored = makeCandidate({ id: 'scored' });
    const unscored = makeCandidate({
      id: 'unscored-effort',
      inclusion: 'EXCLUDED',
      exclusionReason: 'Not comparable',
      model: { ...scored.model, profileId: 'openai-gpt-5-6-sol-low' },
      profile: { ...scored.profile, effort: 'low' },
    });
    const candidates = [scored, unscored];
    const catalog: ModelCatalog = {
      schemaVersion: 'model-catalog-v1',
      models: [],
    };
    const product = buildProduct({
      generatedAt: '2026-07-16T00:00:00.000Z',
      sourceSnapshotIds: ['test:snapshot'],
      candidates,
      profiles: deriveModelProfiles(candidates, catalog),
      catalog,
      manualModels: [{ modelId: 'openai-gpt-5-6-sol', reason: 'Fixture' }],
      benchmarkDimensions: new Map([['terminal-bench-2-1', 'coding']]),
      displaySet: displaySetFor(['terminal-bench-2-1']),
    });
    const profileIds = new Set(product.profiles.map(({ id }) => id));
    expect(profileIds.has('openai-gpt-5-6-sol-low')).toBe(false);
    const detached = product.evidence.find(
      ({ id }) => id === 'unscored-effort',
    );
    expect(detached?.model).toMatchObject({
      canonicalModelId: scored.model.canonicalModelId,
      profileId: null,
    });
  });
  it('selects the frontier from qualified models in catalog and scores from direct evidence', () => {
    const catalog: ModelCatalog = {
      schemaVersion: 'model-catalog-v1',
      models: [
        {
          modelId: 'openai-gpt-5-6-sol',
          providerId: 'openai',
          displayName: 'GPT-5.6 Sol',
          releaseDate: '2026-07-09',
          pricing: [],
          profilePricing: {},
        },
      ],
    };
    const candidates = [
      makeCandidate({
        id: 'direct',
        benchmarkId: 'livebench-reasoning',
        rawScore: 91,
        normalizedScore: 91,
      }),
    ];
    const product = buildProduct({
      generatedAt: '2026-07-16T00:00:00.000Z',
      sourceSnapshotIds: ['livebench:2026-06-25'],
      candidates,
      profiles: deriveModelProfiles(candidates, catalog),
      benchmarkDimensions: new Map([['livebench-reasoning', 'reasoning']]),
      displaySet: displaySetFor(['livebench-reasoning']),
      catalog,
      manualModels: [],
    });

    expect(product.frontier).toHaveLength(1);
    expect(product.presets[0]!.leaderboard[0]?.overallScore).toBe(91);
    expect(product.evidence.map(({ id }) => id)).toEqual(['direct']);
    expect(product.comparisonEvidenceIds).toEqual(['direct']);
  });

  it('rejects a scored profile that is absent from the model catalog', () => {
    expect(() =>
      buildProduct({
        generatedAt: '2026-07-16T00:00:00.000Z',
        sourceSnapshotIds: [],
        candidates: [makeCandidate()],
        profiles: [],
        benchmarkDimensions: new Map([['terminal-bench-2-1', 'coding']]),
        displaySet: displaySetFor(['terminal-bench-2-1']),
        manualModels: [
          {
            modelId: 'openai-gpt-5-6-sol',
            reason: 'New release',
          },
        ],
      }),
    ).toThrow('model catalog is missing profiles');
  });
});

describe('deriveModelProfiles', () => {
  it('uses only effort in the user-facing identity', () => {
    const first = makeCandidate({
      profile: {
        effort: 'max',
        thinking: 'reasoning',
        tools: null,
        harness: null,
        contextWindowTokens: null,
        quantization: null,
        attempts: null,
      },
    });
    const second = makeCandidate({
      id: 'second',
      sourceId: 'artificial-analysis',
      sourceRole: 'INDEPENDENT',
      profile: {
        effort: 'max',
        thinking: null,
        tools: true,
        harness: 'benchmark-specific',
        contextWindowTokens: 1_000_000,
        quantization: null,
        attempts: 1,
      },
    });

    const catalog: ModelCatalog = {
      schemaVersion: 'model-catalog-v1',
      models: [
        {
          modelId: 'openai-gpt-5-6-sol',
          providerId: 'openai',
          displayName: 'GPT-5.6 Sol',
          releaseDate: '2026-07-09',
          pricing: [],
          profilePricing: {},
        },
      ],
    };
    const resolved = applyProductProfilePolicy(
      [first, second],
      catalog,
      profilePolicy,
    );
    // The raw harness and attempts stay with the measurement.
    expect(resolved[1]).toMatchObject({
      productProfile: { effort: 'max', harness: null },
      profile: second.profile,
    });
    expect(deriveModelProfiles(resolved, catalog)).toEqual([
      expect.objectContaining({
        id: 'openai-gpt-5-6-sol-max',
        displayName: 'GPT-5.6 Sol · max',
        attributes: { effort: 'max', harness: null },
      }),
    ]);
  });

  it('deduplicates merged Harness results without deleting source evidence', () => {
    const organizer = makeCandidate({
      id: 'organizer-bare',
      sourceId: 'livebench',
      sourceRole: 'ORGANIZER',
      rawScore: 91,
      normalizedScore: 91,
      profile: {
        effort: 'max',
        thinking: null,
        tools: false,
        harness: null,
        contextWindowTokens: null,
        quantization: null,
        attempts: 1,
      },
    });
    const independentHarness = makeCandidate({
      id: 'independent-epoch',
      sourceId: 'epoch-ai',
      sourceRole: 'INDEPENDENT',
      rawScore: 95,
      normalizedScore: 95,
      profile: {
        effort: 'max',
        thinking: null,
        tools: true,
        harness: 'Epoch AI Inspect',
        contextWindowTokens: null,
        quantization: null,
        attempts: 3,
      },
    });
    const catalog = {
      schemaVersion: 'model-catalog-v1' as const,
      models: [
        {
          modelId: 'openai-gpt-5-6-sol',
          providerId: 'openai',
          displayName: 'GPT-5.6 Sol',
          releaseDate: '2026-07-09',
          pricing: [],
          profilePricing: {},
        },
      ],
    };
    const candidates = applyProductProfilePolicy(
      [independentHarness, organizer],
      catalog,
      profilePolicy,
    );
    const product = buildProduct({
      generatedAt: '2026-07-16T00:00:00.000Z',
      sourceSnapshotIds: ['epoch-ai:test', 'livebench:test'],
      candidates,
      profiles: deriveModelProfiles(candidates, catalog),
      benchmarkDimensions: new Map([['terminal-bench-2-1', 'coding']]),
      displaySet: displaySetFor(['terminal-bench-2-1']),
      catalog,
      manualModels: [
        {
          modelId: 'openai-gpt-5-6-sol',
          reason: 'test frontier',
        },
      ],
    });

    expect(product.evidence.map(({ id }) => id)).toEqual([
      'independent-epoch',
      'organizer-bare',
    ]);
    expect(product.presets[0]!.leaderboard).toHaveLength(1);
    expect(product.presets[0]!.leaderboard[0]).toMatchObject({
      overallScore: 91,
      dimensions: expect.arrayContaining([
        expect.objectContaining({
          dimension: 'coding',
          componentCount: 1,
          score: 91,
        }),
      ]),
    });
  });
});
