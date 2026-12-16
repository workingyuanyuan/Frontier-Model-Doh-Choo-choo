import { describe, expect, it } from 'vitest';

import {
  DECISION_GROUP_POLICY,
  createDecisionCohorts,
  selectDecisionWindow,
} from './generate-frontier-set.js';
import type {
  BenchmarkDimensionMapping,
  BenchmarkQualityPolicy,
  CandidateResult,
} from './index.js';

// Synthetic fixture: the index evaluations plus one extra test only some
// models hold. No value here comes from a data snapshot.
const [paperclip, onet, when2call, , , symmetry] =
  DECISION_GROUP_POLICY.componentBenchmarkIds;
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
  benchmarks: [...DECISION_GROUP_POLICY.componentBenchmarkIds, 'claim-x'].map(
    (id) => ({
      id,
      primaryDimension: 'comprehension',
      secondaryDimensions: [],
    }),
  ),
} as BenchmarkDimensionMapping;
const quality: BenchmarkQualityPolicy = {
  reviewedAt: '2026-01-01',
  evidencePath: 'fixture',
  excludedBenchmarkIds: [],
  limitedBenchmarkIds: [],
  minOtherBenchmarksPerLimited: 2,
};
const evidenceId = `sha256:${'c'.repeat(64)}`;

const row = (
  modelId: string | null,
  benchmarkId: string,
  options: {
    effort?: string;
    score?: number;
    sourceId?: string;
    version?: string | null;
  } = {},
): CandidateResult => {
  const {
    effort = 'default',
    score = 50,
    sourceId = 'artificial-analysis',
    version = null,
  } = options;
  const index = benchmarkId === DECISION_GROUP_POLICY.benchmarkId;
  return {
    schemaVersion: 'candidate-result-v1',
    id: `${sourceId}:${benchmarkId}:${modelId ?? 'unknown'}-${effort}`,
    sourceId,
    sourceRole: 'ORGANIZER',
    benchmarkId,
    benchmarkVersion: version,
    model: {
      rawName: modelId ?? 'Unregistered Decider',
      canonicalModelId: modelId,
      profileId: modelId && `${modelId}-${effort}`,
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
    metric: {
      id: 'score',
      name: 'Score',
      unit: 'points',
      higherIsBetter: true,
    },
    rawScore: score,
    normalizedScore: index ? null : score,
    acquisitionStatus: 'PARTIAL_SOURCE',
    inclusion: index ? 'EXCLUDED' : 'INCLUDED',
    exclusionReason: index ? 'composite' : null,
    sourceUrl: 'https://example.test/result',
    observedAt: '2026-01-01T00:00:00.000Z',
    sourcePublishedAt: null,
    evidenceIds: [evidenceId],
    provenance: { rawScore: { evidenceId, method: 'MANUAL', locator: '$' } },
  };
};
const index = (
  modelId: string | null,
  score: number,
  effort = 'default',
  version: string | null = 'v2.1',
) =>
  row(modelId, DECISION_GROUP_POLICY.benchmarkId, { effort, score, version });
const scored = (modelId: string, ids: readonly string[], effort = 'default') =>
  ids.map((id) => row(modelId, id, { effort }));

describe('Decision group', () => {
  it('ranks models by their best index profile and records skipped and unresolved names', () => {
    const candidates = [
      // d1 is best at max; its low effort ranks lower and is not used.
      index('d1', 80, 'max'),
      index('d1', 60, 'low'),
      ...scored('d1', [paperclip!, onet!], 'max'),
      ...scored('d1', [paperclip!, onet!, when2call!], 'low'),
      index(null, 79),
      index('d2', 70),
      ...scored('d2', [paperclip!, onet!]),
      // Registered but holds no index evaluation result.
      index('d3', 65),
    ];
    const window = selectDecisionWindow(candidates, mapping, quality);
    expect(window.benchmarkVersion).toBe('v2.1');
    expect(
      window.leaders.map(({ modelId, profileId, rank }) => [
        modelId,
        profileId,
        rank,
      ]),
    ).toEqual([
      ['d1', 'd1-max', 1],
      ['d2', 'd2-default', 2],
    ]);
    expect(window.skipped.map(({ modelId }) => modelId)).toEqual(['d3']);
    expect(window.unresolved).toEqual([
      expect.objectContaining({ rawName: 'Unregistered Decider', score: 79 }),
    ]);
    const { cohorts, stoppedAt } = createDecisionCohorts(
      candidates,
      window.leaders,
      mapping,
      quality,
    );
    expect(stoppedAt).toBeNull();
    expect(cohorts).toHaveLength(1);
    expect(cohorts[0]).toMatchObject({
      id: 'decision-2',
      family: 'decision',
      targetModelCount: 2,
      profileIds: ['d1-max', 'd2-default'],
      benchmarkIds: [paperclip, onet].toSorted(),
    });
  });

  it('keeps no preset when fewer than two models are eligible', () => {
    const candidates = [
      index('d1', 80),
      ...scored('d1', [paperclip!]),
      index(null, 90),
    ];
    const window = selectDecisionWindow(candidates, mapping, quality);
    const result = createDecisionCohorts(
      candidates,
      window.leaders,
      mapping,
      quality,
    );
    expect(result.cohorts).toEqual([]);
    expect(result.stoppedAt?.reason).toMatch(/Only 1 eligible/u);
    expect(createDecisionCohorts([], [], mapping, quality).cohorts).toEqual([]);
  });

  it('stops at the first size whose top models share no test', () => {
    const candidates = [
      index('d1', 90),
      ...scored('d1', [paperclip!, 'claim-x']),
      index('d2', 80),
      ...scored('d2', [paperclip!, 'claim-x']),
      index('d3', 70),
      ...scored('d3', [symmetry!]),
      index('d4', 60),
      ...scored('d4', [paperclip!, symmetry!]),
    ];
    const window = selectDecisionWindow(candidates, mapping, quality);
    expect(window.leaders).toHaveLength(4);
    const { cohorts, stoppedAt } = createDecisionCohorts(
      candidates,
      window.leaders,
      mapping,
      quality,
    );
    expect(cohorts.map(({ id, benchmarkIds }) => [id, benchmarkIds])).toEqual([
      ['decision-2', ['aa-paperclip', 'claim-x']],
    ]);
    expect(stoppedAt).toEqual({
      targetModelCount: 3,
      reason: 'The top 3 share no quality-feasible test.',
    });
  });

  it('keeps the window to the policy size', () => {
    const candidates = Array.from({ length: 12 }, (_, i) => {
      const modelId = `d${String(i + 1).padStart(2, '0')}`;
      return [index(modelId, 100 - i), ...scored(modelId, [paperclip!])];
    }).flat();
    const window = selectDecisionWindow(candidates, mapping, quality);
    expect(window.leaders).toHaveLength(DECISION_GROUP_POLICY.windowModels);
    expect(
      createDecisionCohorts(
        candidates,
        window.leaders,
        mapping,
        quality,
      ).cohorts.map(({ targetModelCount }) => targetModelCount),
    ).toEqual(Array.from({ length: 9 }, (_, i) => i + 2));
  });

  it('rejects index rows with mixed or missing versions', () => {
    expect(() =>
      selectDecisionWindow(
        [index('d1', 80), index('d2', 70, 'default', 'v3.0')],
        mapping,
        quality,
      ),
    ).toThrow(/one known version/u);
    expect(() =>
      selectDecisionWindow(
        [index('d1', 80, 'default', null)],
        mapping,
        quality,
      ),
    ).toThrow(/one known version/u);
    expect(selectDecisionWindow([], mapping, quality).leaders).toEqual([]);
  });
});
