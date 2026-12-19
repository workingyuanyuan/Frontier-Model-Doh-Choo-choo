import { describe, expect, it } from 'vitest';

import {
  applyProductProfilePolicy,
  applyProductProfilePolicyToCosts,
  decideProductEffort,
  MINIMAL_BESIDE_LOW_EXCLUSION_REASON,
  isMinimalBesideLowExclusion,
  type CandidateResult,
  type CostRecord,
  type ModelCatalog,
  type ProfilePolicy,
} from './index.js';

const catalog: ModelCatalog = { schemaVersion: 'model-catalog-v1', models: [] };
const policy: ProfilePolicy = {
  schemaVersion: 'profile-policy-v2',
  effortOrder: ['non-reasoning', 'low', 'medium', 'high', 'xhigh', 'max'],
  defaultEffort: 'default',
};
const comparisonOnly = new Set(['comparison']);
const evidenceId = `sha256:${'a'.repeat(64)}`;

const candidate = (
  id: string,
  sourceId: string,
  modelId: string | null,
  effort: string | null = null,
  overrides: Partial<CandidateResult> = {},
): CandidateResult => ({
  schemaVersion: 'candidate-result-v1',
  id,
  sourceId,
  sourceRole: 'INDEPENDENT',
  benchmarkId: 'benchmark',
  benchmarkVersion: null,
  model: {
    rawName: modelId ?? 'Unknown',
    canonicalModelId: modelId,
    profileId: null,
  },
  profile: {
    effort,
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
  observedAt: '2026-07-16T00:00:00.000Z',
  sourcePublishedAt: null,
  evidenceIds: [evidenceId],
  provenance: {
    rawScore: { evidenceId, method: 'MANUAL', locator: '$.score' },
  },
  ...overrides,
});

const cost = (row: CandidateResult, id = `cost-${row.id}`): CostRecord => ({
  schemaVersion: 'cost-record-v1',
  id,
  sourceId: row.sourceId,
  model: { ...row.model },
  profile: { ...row.profile },
  costType: 'AGENT_TASK',
  metricId: 'mean-cost',
  metricName: 'Mean cost',
  unit: 'USD_PER_TASK',
  inputPerMillionTokens: null,
  outputPerMillionTokens: null,
  cost: 1,
  assumptionId: null,
  benchmarkId: row.benchmarkId,
  benchmarkVersion: null,
  inclusion: 'INCLUDED',
  exclusionReason: null,
  sourceUrl: 'https://example.test/cost',
  observedAt: row.observedAt,
  sourcePublishedAt: null,
  evidenceIds: [evidenceId],
  provenance: { cost: { evidenceId, method: 'MANUAL', locator: '$.cost' } },
});

describe('product profile evidence indexing', () => {
  it('matches full-list effort decisions across models and evidence exclusions', () => {
    const rows = [
      candidate('shared', 'target', 'alpha'),
      candidate('shared', 'foreign', 'alpha', 'max'),
      candidate('same-source', 'target', 'alpha', 'max'),
      candidate('excluded', 'excluded-source', 'alpha', 'max', {
        inclusion: 'EXCLUDED',
        exclusionReason: 'Excluded fixture',
      }),
      candidate('comparison', 'comparison-source', 'alpha', 'max', {
        benchmarkId: 'comparison',
      }),
      candidate('alpha-high-a', 'source-a', 'alpha', 'high'),
      candidate('alpha-low', 'source-a', 'alpha', 'low'),
      candidate('shared', 'foreign', 'beta', 'low'),
      candidate('beta-target', 'target', 'beta'),
      candidate('gamma-target', 'target', 'gamma'),
      candidate('gamma-name', 'source-a', 'gamma', null, {
        model: {
          rawName: 'Gamma (xhigh)',
          canonicalModelId: 'gamma',
          profileId: null,
        },
      }),
      candidate('delta-target', 'target', 'delta'),
      candidate('delta-mode', 'source-a', 'delta', 'non-reasoning'),
      candidate('null-target', 'target', null),
      candidate('null-evidence', 'source-a', null, 'max'),
    ];
    const evidence = rows.filter((row) => !comparisonOnly.has(row.benchmarkId));
    const expected = rows.map((row) => {
      if (row.model.canonicalModelId === null) return row;
      const decision = decideProductEffort(row, evidence);
      return {
        ...row,
        model: {
          ...row.model,
          profileId: `${row.model.canonicalModelId}-${decision.effort}`,
        },
        productProfile: { effort: decision.effort, harness: null },
      };
    });

    const actual = applyProductProfilePolicy(
      rows,
      catalog,
      policy,
      comparisonOnly,
    );
    expect(actual).toEqual(expected);
    expect(
      [actual[0], actual[8], actual[9], actual[11]].map(
        (row) => row?.productProfile?.effort,
      ),
    ).toEqual(['high', 'low', 'xhigh', 'default']);
    expect(actual[13]).toBe(rows[13]);
  });

  it('projects OpenAI none as source-labelled non-reasoning for scores and costs', () => {
    const unlabelled = candidate('a-unlabelled', 'openai-releases', 'alpha');
    const none = candidate('b-none', 'openai-releases', 'alpha', 'none');
    none.provenance['profile.effort'] = {
      evidenceId,
      method: 'MANUAL',
      locator: '$.effortLabel; captured="none"',
    };
    none.provenance.effortOrder = {
      evidenceId,
      method: 'MANUAL',
      locator: '$.order; captured=0',
    };
    const otherNone = candidate('other-none', 'other-source', 'alpha', 'none');
    const max = candidate('max', 'max-source', 'alpha', 'max');
    const bioNone = candidate('bio-none', 'biobasicsbench', 'alpha', 'none');
    expect(decideProductEffort(bioNone, [bioNone, max])).toMatchObject({
      effort: 'non-reasoning',
      basis: 'SOURCE_FIELD',
      basisSourceId: 'biobasicsbench',
    });
    const rows = [unlabelled, none, otherNone, max];
    const originalRows = structuredClone(rows);
    const matchedCost = cost(none);
    const unmatchedCost = cost(
      candidate('cost-only', 'openai-releases', 'alpha', 'none', {
        model: {
          rawName: 'Alpha cost-only',
          canonicalModelId: 'alpha',
          profileId: null,
        },
      }),
    );
    const costs = [matchedCost, unmatchedCost];
    const originalCosts = structuredClone(costs);

    expect(decideProductEffort(none, rows)).toEqual({
      effort: 'non-reasoning',
      basis: 'SOURCE_FIELD',
      basisSourceId: 'openai-releases',
      basisCandidateId: none.id,
    });
    expect(decideProductEffort(otherNone, rows)).toMatchObject({
      effort: 'max',
      basis: 'CROSS_SOURCE',
      basisSourceId: 'max-source',
    });
    expect(decideProductEffort(otherNone, [otherNone])).toMatchObject({
      effort: 'default',
      basis: 'DEFAULT',
    });

    const projected = applyProductProfilePolicy(rows, catalog, policy);
    expect(projected[0]?.productProfile?.effort).toBe('max');
    expect(projected[1]).toMatchObject({
      model: { profileId: 'alpha-non-reasoning' },
      productProfile: { effort: 'non-reasoning', harness: null },
      profile: { effort: 'none' },
      rawScore: none.rawScore,
      normalizedScore: none.normalizedScore,
      provenance: none.provenance,
    });
    expect(projected[2]?.productProfile?.effort).toBe('max');

    const projectedCosts = applyProductProfilePolicyToCosts(
      costs,
      rows,
      catalog,
      policy,
    );
    expect(projectedCosts.map((row) => row.model.profileId)).toEqual([
      'alpha-non-reasoning',
      'alpha-non-reasoning',
    ]);
    expect(projectedCosts.map((row) => row.profile)).toEqual(
      costs.map((row) => row.profile),
    );
    expect(projectedCosts.map((row) => row.provenance)).toEqual(
      costs.map((row) => row.provenance),
    );
    expect(projectedCosts.map((row) => row.cost)).toEqual(
      costs.map((row) => row.cost),
    );
    expect(rows).toEqual(originalRows);
    expect(costs).toEqual(originalCosts);
  });

  it('resolves each invocation from its current candidates and comparison filter', () => {
    const target = candidate('target', 'target-source', 'alpha');
    const evidence = candidate('evidence', 'other-source', 'alpha', 'low');
    const rows = [target, evidence];
    const projectedEffort = () =>
      applyProductProfilePolicy(rows, catalog, policy)[0]?.productProfile
        ?.effort;

    expect(projectedEffort()).toBe('low');
    evidence.profile.effort = 'max';
    expect(projectedEffort()).toBe('max');
    expect(
      applyProductProfilePolicy(
        rows,
        catalog,
        policy,
        new Set(['benchmark']),
      )[0]?.productProfile?.effort,
    ).toBe('default');
    rows.pop();
    expect(projectedEffort()).toBe('default');

    const unmatched = cost(candidate('unmatched', 'cost-source', 'alpha'));
    expect(
      applyProductProfilePolicyToCosts(
        [unmatched],
        [target, evidence],
        catalog,
        policy,
      )[0]?.model.profileId,
    ).toBe('alpha-max');
    evidence.profile.effort = 'medium';
    expect(
      applyProductProfilePolicyToCosts(
        [unmatched],
        [target, evidence],
        catalog,
        policy,
      )[0]?.model.profileId,
    ).toBe('alpha-medium');
  });

  it('keeps matched and unmatched cost profile selection equivalent to full-list decisions', () => {
    const plain = candidate('plain', 'target', 'alpha');
    const direct = candidate('direct', 'target', 'alpha', 'low');
    const duplicate = candidate('shared', 'duplicate-source', 'alpha');
    const foreignDuplicate = candidate('shared', 'other-source', 'beta', 'max');
    const comparison = candidate(
      'comparison',
      'comparison-source',
      'alpha',
      'max',
      {
        benchmarkId: 'comparison',
      },
    );
    const rows = [
      plain,
      direct,
      candidate('high', 'evidence', 'alpha', 'high'),
      duplicate,
      foreignDuplicate,
      comparison,
    ];
    const evidence = rows.filter((row) => !comparisonOnly.has(row.benchmarkId));
    const unmatched = cost(candidate('unmatched', 'cost-source', 'alpha'));
    const nullCost = cost(candidate('unknown', 'cost-source', null));
    const costs = [
      cost(plain),
      cost(direct),
      cost(duplicate),
      cost(comparison),
      unmatched,
      nullCost,
    ];
    // Compare with the existing full-list decision lookup for matched costs.
    const decisions = new Map(
      rows.map((row) => [row.id, decideProductEffort(row, evidence)]),
    );
    const expectedEfforts = [
      decisions.get(plain.id)!.effort,
      decisions.get(direct.id)!.effort,
      decisions.get(duplicate.id)!.effort,
      decisions.get(comparison.id)!.effort,
      decideProductEffort(unmatched, evidence).effort,
    ];
    const actual = applyProductProfilePolicyToCosts(
      costs,
      rows,
      catalog,
      policy,
      comparisonOnly,
    );

    expect(actual.slice(0, 5).map((row) => row.model.profileId)).toEqual(
      expectedEfforts.map((effort) => `alpha-${effort}`),
    );
    expect(actual.map((row) => row.profile)).toEqual(
      costs.map((row) => row.profile),
    );
    expect(actual[5]).toBe(nullCost);
  });

  it('resolves a cost identity only from a unique exact candidate setting', () => {
    const resolved = candidate('resolved', 'maxxbench', 'alpha', 'max', {
      model: { rawName: 'Alpha', canonicalModelId: 'alpha', profileId: null },
    });
    const unresolved = cost(
      candidate('price', 'maxxbench', null, 'max', {
        model: { rawName: 'Alpha', canonicalModelId: null, profileId: null },
      }),
    );
    const result = applyProductProfilePolicyToCosts(
      [unresolved],
      [resolved],
      catalog,
      policy,
    )[0]!;
    expect(result).toEqual({
      ...unresolved,
      model: {
        ...unresolved.model,
        canonicalModelId: 'alpha',
        profileId: 'alpha-max',
      },
    });
    const mismatches = [
      { ...unresolved, sourceId: 'other' },
      { ...unresolved, model: { ...unresolved.model, rawName: 'Other' } },
      { ...unresolved, benchmarkId: 'other' },
      { ...unresolved, profile: { ...unresolved.profile, effort: 'high' } },
    ];
    expect(
      applyProductProfilePolicyToCosts(mismatches, [resolved], catalog, policy),
    ).toEqual(mismatches);
    const conflict = candidate('conflict', 'maxxbench', 'beta', 'max', {
      model: { rawName: 'Alpha', canonicalModelId: 'beta', profileId: null },
    });
    expect(() =>
      applyProductProfilePolicyToCosts(
        [unresolved],
        [resolved, conflict],
        catalog,
        policy,
      ),
    ).toThrow('Conflicting candidate identities');
  });

  describe('model-highest-tier labels (SPEC §4.4 rule 1a)', () => {
    const labels = [
      {
        sourceId: 'vals',
        benchmarkId: 'sales',
        label: 'max',
        decidedAt: '2026-12-10',
        reason: 'synthetic',
      },
    ];
    const labelled = (id: string, modelId: string | null) =>
      candidate(id, 'vals', modelId, 'max', { benchmarkId: 'sales' });

    it('maps the label to the highest tier other rows state directly', () => {
      const target = labelled('target', 'alpha');
      const rows = [
        target,
        candidate('same-source', 'vals', 'alpha', 'xhigh'),
        candidate('other', 'aa', 'alpha', 'high'),
        candidate('off', 'aa', 'alpha', 'non-reasoning'),
        candidate('excluded', 'zap', 'alpha', 'max', { inclusion: 'EXCLUDED' }),
        labelled('sibling', 'alpha'),
        candidate('beta', 'aa', 'beta', 'max'),
      ];
      expect(decideProductEffort(target, rows, labels)).toEqual({
        effort: 'xhigh',
        basis: 'MODEL_HIGHEST',
        basisSourceId: 'vals',
        basisCandidateId: 'same-source',
      });
    });

    it('keeps the literal label without evidence or outside the rule', () => {
      const target = labelled('target', 'alpha');
      expect(decideProductEffort(target, [target], labels)).toMatchObject({
        effort: 'max',
        basis: 'SOURCE_FIELD',
      });
      const evidence = candidate('other', 'aa', 'alpha', 'high');
      const otherBenchmark = candidate('plain', 'vals', 'alpha', 'max');
      expect(
        decideProductEffort(otherBenchmark, [otherBenchmark, evidence], labels),
      ).toMatchObject({ effort: 'max', basis: 'SOURCE_FIELD' });
      expect(decideProductEffort(target, [target, evidence])).toMatchObject({
        effort: 'max',
        basis: 'SOURCE_FIELD',
      });
    });

    it('applies through the product policy', () => {
      const rows = [
        labelled('target', 'alpha'),
        candidate('other', 'aa', 'alpha', 'xhigh'),
      ];
      const [target] = applyProductProfilePolicy(rows, catalog, {
        ...policy,
        modelHighestTierLabels: labels,
      });
      expect(target?.model.profileId).toBe('alpha-xhigh');
    });
  });
});

describe('a minimal kept beside its low sibling (SPEC §4.4 rule 2)', () => {
  it('gets no product profile, so nothing pairs it with the low profile', () => {
    const low = candidate('low', 'artificial-analysis', 'model-q', 'low');
    const minimal = candidate(
      'minimal',
      'artificial-analysis',
      'model-q',
      'low',
      {
        model: {
          rawName: 'Model Q (Minimal)',
          canonicalModelId: 'model-q',
          profileId: null,
        },
        inclusion: 'EXCLUDED',
        exclusionReason: MINIMAL_BESIDE_LOW_EXCLUSION_REASON,
      },
    );
    const [projectedLow, projectedMinimal] = applyProductProfilePolicy(
      [low, minimal],
      catalog,
      policy,
    );
    expect(projectedLow?.model.profileId).toBe('model-q-low');
    expect(projectedMinimal?.model).toEqual(minimal.model);
    const [lowCost, minimalCost] = applyProductProfilePolicyToCosts(
      [
        cost(low),
        {
          ...cost(minimal),
          inclusion: 'EXCLUDED',
          exclusionReason: MINIMAL_BESIDE_LOW_EXCLUSION_REASON,
        },
      ],
      [low, minimal],
      catalog,
      policy,
    );
    expect(lowCost?.model.profileId).toBe('model-q-low');
    expect(minimalCost?.model).toMatchObject({
      canonicalModelId: 'model-q',
      profileId: null,
    });
  });

  it('recognizes the minimal-beside-low reason when a source appends it to another', () => {
    expect(
      isMinimalBesideLowExclusion({
        exclusionReason: `Not a model row; ${MINIMAL_BESIDE_LOW_EXCLUSION_REASON}`,
      }),
    ).toBe(true);
    expect(
      isMinimalBesideLowExclusion({ exclusionReason: 'Composite index.' }),
    ).toBe(false);
    expect(isMinimalBesideLowExclusion({ exclusionReason: null })).toBe(false);
  });
});
