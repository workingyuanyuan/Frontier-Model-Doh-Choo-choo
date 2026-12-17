import { describe, expect, it } from 'vitest';

import {
  BENCHMARK_ID,
  BENCHMARK_VERSION,
  materializeArcPrize,
} from './arc-prize-materializer.js';

const mockContext = {
  evaluationsEvidenceId: `sha256:${'a'.repeat(64)}`,
  modelsEvidenceId: `sha256:${'b'.repeat(64)}`,
  datasetsEvidenceId: `sha256:${'c'.repeat(64)}`,
  pageEvidenceId: `sha256:${'d'.repeat(64)}`,
  observedAt: '2026-08-22T00:00:00.000Z',
};

const mockDatasets = JSON.stringify([
  { id: 'v1_Semi_Private', displayName: 'ARC-AGI-1' },
  { id: 'v2_Public_Eval', displayName: 'ARC-AGI-2 Public' },
  { id: 'v2_Semi_Private', displayName: 'ARC-AGI-2' },
  { id: 'v3_Semi_Private', displayName: 'ARC-AGI-3' },
]);

const mockModels = JSON.stringify([
  {
    id: 'sol-max',
    displayName: 'GPT-5.6 Sol (Max)',
    modelReleaseDate: '2026-07-09T00:00:00.000Z',
  },
  {
    id: 'opus-high-120k',
    displayName: 'Claude Opus 4.6 (120K, High)',
    modelReleaseDate: '2026-01-15T00:00:00.000Z',
  },
  {
    id: 'gemini-thinking-16k',
    displayName: 'Gemini 2.5 Pro (Thinking 16K)',
    modelReleaseDate: '2025-06-01T00:00:00.000Z',
  },
  {
    id: 'claude-37-16k',
    displayName: 'Claude 3.7 (16K)',
    modelReleaseDate: '2025-02-24T00:00:00.000Z',
  },
  {
    id: 'human-panel',
    displayName: 'Human Panel',
    modelReleaseDate: null,
  },
  {
    id: 'v3-only-model',
    displayName: 'GPT-5.6 Sol',
    modelReleaseDate: '2026-07-09T00:00:00.000Z',
  },
]);

const mockEvaluations = JSON.stringify([
  // Promoted v2_Semi_Private with display: true and cost
  {
    datasetId: 'v2_Semi_Private',
    modelId: 'sol-max',
    score: 0.255,
    costPerTask: 1.5,
    display: true,
  },
  // Promoted v2_Semi_Private with display: true and comma-separated token/effort
  {
    datasetId: 'v2_Semi_Private',
    modelId: 'opus-high-120k',
    score: 0.18,
    costPerTask: 2.3,
    display: true,
  },
  // Promoted v2_Semi_Private with token budget in parenthetical (effort should be null)
  {
    datasetId: 'v2_Semi_Private',
    modelId: 'gemini-thinking-16k',
    score: 0.12,
    costPerTask: 0.5,
    display: true,
  },
  // Promoted v2_Semi_Private with unresolved identity and no cost
  {
    datasetId: 'v2_Semi_Private',
    modelId: 'human-panel',
    score: 0.98,
    costPerTask: null,
    display: true,
  },
  // Promoted v2_Semi_Private with unresolved 2025 model and numeric cost
  {
    datasetId: 'v2_Semi_Private',
    modelId: 'claude-37-16k',
    score: 0.1,
    costPerTask: 0.05,
    display: true,
  },
  // Excluded: display is false
  {
    datasetId: 'v2_Semi_Private',
    modelId: 'sol-max',
    score: 0.25,
    costPerTask: 1.5,
    display: false,
  },
  // Excluded: wrong dataset (v3_Semi_Private)
  {
    datasetId: 'v3_Semi_Private',
    modelId: 'v3-only-model',
    score: 0.05,
    costPerTask: null,
    display: true,
  },
  // Excluded: wrong dataset (v2_Public_Eval)
  {
    datasetId: 'v2_Public_Eval',
    modelId: 'sol-max',
    score: 0.3,
    costPerTask: 1.0,
    display: true,
  },
]);

describe('ARC Prize materializer', () => {
  it('filters by split (v2_Semi_Private only) and display: true', () => {
    const result = materializeArcPrize(
      mockEvaluations,
      mockModels,
      mockDatasets,
      mockContext,
    );

    expect(result.candidates).toHaveLength(5);
    expect(result.costs).toHaveLength(4); // human-panel has costPerTask: null
    expect(
      result.candidates.every(
        ({ benchmarkId, benchmarkVersion }) =>
          benchmarkId === BENCHMARK_ID &&
          benchmarkVersion === BENCHMARK_VERSION,
      ),
    ).toBe(true);
    expect(
      result.costs.every(
        ({ benchmarkId, benchmarkVersion }) =>
          benchmarkId === BENCHMARK_ID &&
          benchmarkVersion === BENCHMARK_VERSION,
      ),
    ).toBe(true);
  });

  it('normalizes scores from 0-1 fraction to 0-100 percentage', () => {
    const result = materializeArcPrize(
      mockEvaluations,
      mockModels,
      mockDatasets,
      mockContext,
    );

    const sol = result.candidates.find((c) => c.model.rawName.includes('Sol'));
    expect(sol).toBeDefined();
    expect(sol?.rawScore).toBe(0.255);
    expect(sol?.normalizedScore).toBe(25.5);
    expect(sol?.metric).toEqual({
      id: 'score',
      name: 'ARC-AGI-2 score',
      unit: 'fraction',
      higherIsBetter: true,
    });
  });

  it('parses named effort tiers and resolves canonical model identity', () => {
    const result = materializeArcPrize(
      mockEvaluations,
      mockModels,
      mockDatasets,
      mockContext,
    );

    const sol = result.candidates.find((c) => c.model.rawName.includes('Sol'))!;
    expect(sol.model.canonicalModelId).toBe('openai-gpt-5-6-sol');
    expect(sol.model.profileId).toBe('openai-gpt-5-6-sol-max');
    expect(sol.profile.effort).toBe('max');

    const opus = result.candidates.find((c) =>
      c.model.rawName.includes('Opus 4.6'),
    )!;
    expect(opus.model.canonicalModelId).toBe('anthropic-claude-opus-4-6');
    expect(opus.model.profileId).toBe('anthropic-claude-opus-4-6-high');
    expect(opus.profile.effort).toBe('high');
  });

  it('treats token-budget parentheticals as null effort (not illegal effort profile IDs)', () => {
    const result = materializeArcPrize(
      mockEvaluations,
      mockModels,
      mockDatasets,
      mockContext,
    );

    const gemini = result.candidates.find((c) =>
      c.model.rawName.includes('Gemini 2.5 Pro'),
    )!;
    expect(gemini.profile.effort).toBeNull();
    // When effort is null, profileId must be null
    expect(gemini.model.profileId).toBeNull();
    expect(
      result.candidates.every(
        ({ model }) =>
          model.profileId === null ||
          /-(non-reasoning|low|medium|high|xhigh|max)$/u.test(model.profileId),
      ),
    ).toBe(true);
  });

  it('preserves unresolved models with canonicalModelId: null and profileId: null', () => {
    const result = materializeArcPrize(
      mockEvaluations,
      mockModels,
      mockDatasets,
      mockContext,
    );

    const human = result.candidates.find(
      (c) => c.model.rawName === 'Human Panel',
    )!;
    expect(human.model.canonicalModelId).toBeNull();
    expect(human.model.profileId).toBeNull();
    expect(result.unresolvedModels).toContain('Human Panel');
    expect(result.unresolvedModels).toContain('Claude 3.7 (16K)');
  });

  it('emits cost records only when costPerTask is present and numeric', () => {
    const result = materializeArcPrize(
      mockEvaluations,
      mockModels,
      mockDatasets,
      mockContext,
    );

    expect(result.costs).toHaveLength(4);
    const humanCost = result.costs.find(
      (c) => c.model.rawName === 'Human Panel',
    );
    expect(humanCost).toBeUndefined();

    const solCost = result.costs.find((c) => c.model.rawName.includes('Sol'))!;
    expect(solCost.cost).toBe(1.5);
    expect(solCost.costType).toBe('AGENT_TASK');
    expect(solCost.unit).toBe('USD_PER_TASK');
    expect(solCost.metricId).toBe('cost-per-task');
  });

  it('fails if a promoted row has a modelId not present in models.json', () => {
    const missingModelEval = JSON.stringify([
      {
        datasetId: 'v2_Semi_Private',
        modelId: 'unknown-model-not-in-models-json',
        score: 0.5,
        costPerTask: 1.0,
        display: true,
      },
    ]);

    expect(() =>
      materializeArcPrize(
        missingModelEval,
        mockModels,
        mockDatasets,
        mockContext,
      ),
    ).toThrowError(/missing modelId in models\.json/iu);
  });

  describe('Defect 3: unreviewed configuration markers exclusion', () => {
    it('recognises token budgets (120K, Thinking 16K) and produces null effort without excluding', () => {
      const models = JSON.stringify([
        {
          id: 'gemini-thinking-16k',
          displayName: 'Gemini 2.5 Pro (Thinking 16K)',
        },
        {
          id: 'claude-120k',
          displayName: 'Claude Opus 4.6 (120K)',
        },
      ]);
      const evaluations = JSON.stringify([
        {
          datasetId: 'v2_Semi_Private',
          modelId: 'gemini-thinking-16k',
          score: 0.12,
          costPerTask: 0.5,
          display: true,
        },
        {
          datasetId: 'v2_Semi_Private',
          modelId: 'claude-120k',
          score: 0.15,
          costPerTask: 0.6,
          display: true,
        },
      ]);

      const result = materializeArcPrize(
        evaluations,
        models,
        mockDatasets,
        mockContext,
      );

      const gemini = result.candidates.find((c) =>
        c.model.rawName.includes('Gemini 2.5 Pro'),
      )!;
      expect(gemini.profile.effort).toBeNull();
      expect(gemini.inclusion).toBe('INCLUDED');
      expect(gemini.exclusionReason).toBeNull();

      const opus = result.candidates.find((c) =>
        c.model.rawName.includes('Claude Opus 4.6'),
      )!;
      expect(opus.model.canonicalModelId).toBe('anthropic-claude-opus-4-6');
      expect(opus.profile.effort).toBeNull();
      expect(opus.inclusion).toBe('INCLUDED');
      expect(opus.exclusionReason).toBeNull();
    });
  });
});
