import { describe, expect, it } from 'vitest';

import type { CandidateResult, ProfilePolicy } from '@llm-bench/benchmark-data';

import {
  EFFORT_INFERENCE_END,
  EFFORT_INFERENCE_START,
  renderEffortInferenceSection,
  upsertEffortInferenceSection,
} from './effort-inference-report.js';

const evidenceId = `sha256:${'a'.repeat(64)}`;
const policy: ProfilePolicy = {
  schemaVersion: 'profile-policy-v2',
  effortOrder: ['non-reasoning', 'low', 'medium', 'high', 'xhigh', 'max'],
  defaultEffort: 'default',
};

const candidate = (
  id: string,
  sourceId: string,
  effort: string | null,
  rawName = 'GPT-5.6 Sol',
): CandidateResult => ({
  schemaVersion: 'candidate-result-v1',
  id,
  sourceId,
  sourceRole: 'ORGANIZER',
  benchmarkId: 'test-benchmark',
  benchmarkVersion: '1',
  model: {
    rawName,
    canonicalModelId: 'openai-gpt-5-6-sol',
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
  metric: {
    id: 'score',
    name: 'Score',
    unit: 'percent',
    higherIsBetter: true,
  },
  rawScore: 1,
  normalizedScore: 100,
  acquisitionStatus: 'FULL',
  inclusion: 'INCLUDED',
  exclusionReason: null,
  sourceUrl: 'https://example.test/score',
  observedAt: '2026-08-18T00:00:00.000Z',
  sourcePublishedAt: null,
  evidenceIds: [evidenceId],
  provenance: {
    rawScore: {
      evidenceId,
      method: 'MANUAL',
      locator: '$.score',
    },
  },
});

describe('effort inference report', () => {
  it('lists the product effort of cross-source and default rows', () => {
    const missing = candidate('frontier-missing', 'frontier-code', null);
    const explicit = candidate('aa-max', 'artificial-analysis', 'max');
    const row = (all: CandidateResult[]) =>
      renderEffortInferenceSection('frontier-code', [missing], all, policy)
        .split('\n')
        .find((line) => line.includes('`frontier-missing`'));

    expect(row([missing, explicit])).toContain(
      '| `max` | artificial-analysis | aa-max |',
    );
    expect(row([missing])).toContain('| `default` |');
  });

  it('replaces a tagged section idempotently without duplicating it', () => {
    const missing = candidate('missing', 'frontier-code', null);
    const section = renderEffortInferenceSection(
      'frontier-code',
      [missing],
      [missing],
      policy,
    );
    const first = upsertEffortInferenceSection(
      '# source validation\n\nOriginal content.\n',
      section,
    );

    expect(first).toContain('Original content.');
    expect(first.split(EFFORT_INFERENCE_START)).toHaveLength(2);
    expect(first.split(EFFORT_INFERENCE_END)).toHaveLength(2);
    expect(upsertEffortInferenceSection(first, section)).toBe(first);
  });
});
