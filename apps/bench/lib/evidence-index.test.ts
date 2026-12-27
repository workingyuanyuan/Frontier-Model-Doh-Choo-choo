import { describe, expect, it } from 'vitest';

import type { ProductEvidence } from '@llm-bench/benchmark-data';

import { productFixture } from '../test/fixture';
import { buildProfileEvidencePayload } from './dashboard-data';
import { buildIndexedProfileEvidencePayload } from './evidence-index';

const profile = productFixture.profiles[0]!;
const sample = productFixture.evidence[0]!;

const row = (
  id: string,
  inclusion: ProductEvidence['inclusion'],
  profileId: string | null,
  canonicalModelId: string | null,
  sourceId = 'source-a',
): ProductEvidence => ({
  ...sample,
  id,
  inclusion,
  benchmarkId: 'benchmark-a',
  sourceId,
  model: { ...sample.model, profileId, canonicalModelId },
});

describe('indexed profile evidence', () => {
  it('matches the existing payload bytes for shared efforts, unmatched rows and empty profiles', () => {
    const product = {
      ...productFixture,
      profiles: [
        { ...profile, id: 'effort-a', modelId: 'model-a' },
        { ...profile, id: 'effort-b', modelId: 'model-a' },
        { ...profile, id: 'effort-c', modelId: 'model-a' },
        { ...profile, id: 'unmeasured', modelId: 'model-b' },
        { ...profile, id: 'effort-a', modelId: 'model-b' },
      ],
      evidence: [
        row('excluded-z', 'EXCLUDED', 'effort-b', 'model-a', 'source-b'),
        row('included-b', 'INCLUDED', 'effort-a', 'model-a'),
        row('unbound', 'EXCLUDED', 'effort-a', null),
        row('included-a', 'INCLUDED', 'effort-a', 'model-a'),
        {
          ...row('different-benchmark', 'INCLUDED', 'effort-a', 'model-a'),
          benchmarkId: 'benchmark-b',
        },
        row('excluded-a', 'EXCLUDED', null, 'model-a'),
        row('other-effort', 'INCLUDED', 'effort-b', 'model-a'),
        row('unknown-effort', 'INCLUDED', 'missing', 'model-a'),
      ],
    };

    for (const id of [
      'effort-a',
      'effort-b',
      'effort-c',
      'unmeasured',
      'missing',
    ]) {
      expect(
        JSON.stringify(buildIndexedProfileEvidencePayload(product, id)),
      ).toBe(JSON.stringify(buildProfileEvidencePayload(product, id)));
    }
  });

  it('reads replacement evidence when the loaded product identity changes', () => {
    const first = { ...productFixture, evidence: [] };
    const replacement = {
      ...first,
      evidence: [row('new', 'INCLUDED', profile.id, profile.modelId)],
    };

    expect(
      buildIndexedProfileEvidencePayload(first, profile.id)?.evidence,
    ).toEqual([]);
    expect(
      buildIndexedProfileEvidencePayload(replacement, profile.id)?.evidence,
    ).toEqual(replacement.evidence);
  });
});
