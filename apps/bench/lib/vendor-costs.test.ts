import { describe, expect, it } from 'vitest';
import {
  buildAdvancedCostSeries,
  type AdvancedCostSourceId,
} from './view-model';
import { productFixture } from '../test/fixture';

const profile = productFixture.profiles[0]!;
const templateEvidence = productFixture.evidence[0]!;
const templateCost = productFixture.costs.find(
  ({ costType }) => costType === 'MEASURED_TASK',
)!;
const publisher = 'openai-releases';
const sourceUrl = 'https://openai.com/zh-Hant/index/introducing-gpt-6-1-sol/';
const definitions = [
  ['deepswe', 'deepswe-1-1', '1.1', publisher],
  ['zapier-automationbench', 'automationbench-1-5', '1.5.3', publisher],
  ['cursorbench', 'cursorbench-4', '4.0', 'xai-releases'],
  ['frontier-code', 'frontier-code-2-0', '2.0', publisher],
] as const;
/** Costs of the superseded version must never enter the current group. */
const superseded = [
  {
    channel: 'frontier-code',
    current: { id: 'frontier-code-2-0', version: '2.0' },
    legacy: { id: 'frontier-code-1-1', version: '1.1' },
    basis: 'FRONTIER_CODE_2_0',
    vendor: 'anthropic-releases',
  },
  {
    channel: 'zapier-automationbench',
    current: { id: 'automationbench-1-5', version: '1.5.3' },
    legacy: { id: 'automationbench', version: '1.0.6' },
    basis: 'ZAPIER_AUTOMATIONBENCH_1_5',
    vendor: 'openai-releases',
  },
] as const;

function fixture(
  benchmarkId: string,
  version: string,
  sourceId = publisher,
  score = 75,
  cost = 0.65,
) {
  const evidence = {
    ...templateEvidence,
    id: `vendor-score:${benchmarkId}:${sourceId}`,
    sourceId,
    sourceRole: 'VENDOR' as const,
    benchmarkId,
    benchmarkVersion: version,
    model: {
      ...templateEvidence.model,
      canonicalModelId: profile.modelId,
      profileId: profile.id,
    },
    profile: { ...templateEvidence.profile, effort: profile.attributes.effort },
    inclusion: 'INCLUDED' as const,
    rawScore: score,
    normalizedScore: score,
    sourceUrl,
    provenance: { ...templateEvidence.provenance, sourceUrl },
  };
  const taskCost = {
    ...templateCost,
    sourceId,
    profileId: profile.id,
    modelId: profile.modelId,
    cost,
    costType: 'AGENT_TASK' as const,
    unit: 'USD_PER_TASK' as const,
    benchmarkId,
    benchmarkVersion: version,
    sourceUrl,
    evidenceIds: ['sha256:' + 'a'.repeat(64)],
  };
  return {
    ...productFixture,
    profiles: [profile],
    evidence: [evidence],
    costs: [taskCost],
  };
}

const pointFor = (
  product: ReturnType<typeof fixture>,
  channel: AdvancedCostSourceId,
) => buildAdvancedCostSeries(product, [channel])[0]?.points[0];

describe('vendor benchmark quality and cost pairing', () => {
  it('keeps repeated release pages as separate pairs instead of averaging their costs', () => {
    const product = fixture('deepswe-1-1', '1.1');
    const second = fixture('deepswe-1-1', '1.1', publisher, 60, 2);
    second.evidence[0]!.provenance.sourceUrl =
      'https://openai.com/another-release';
    second.costs[0]!.sourceUrl = 'https://openai.com/another-release';
    product.evidence.push(...second.evidence);
    product.costs.push(...second.costs);
    expect(pointFor(product, 'deepswe')).toMatchObject({
      score: 60,
      sources: [expect.objectContaining({ cost: 2 })],
    });
  });
  it.each(definitions)(
    'shows a vendor pair under %s with original publisher provenance',
    (channel, benchmarkId, version, sourceId) => {
      const product = fixture(benchmarkId, version, sourceId);
      const point = pointFor(product, channel);
      expect(point).toMatchObject({ profileId: profile.id, score: 75 });
      expect(point?.sources).toEqual([
        expect.objectContaining({
          sourceId: channel,
          reportedSourceId: sourceId,
          sourceUrl,
          benchmarkId,
          scoreBenchmarkVersion: version,
          cost: 0.65,
          evidenceIds: ['sha256:' + 'a'.repeat(64)],
        }),
      ]);
    },
  );

  it.each(definitions)(
    'prefers the organizer pair over a vendor duplicate in %s without averaging costs',
    (channel, benchmarkId, version, sourceId) => {
      const product = fixture(benchmarkId, version, sourceId);
      const organizer = fixture(benchmarkId, version, channel, 74, 2);
      product.costs.push(...organizer.costs);
      product.evidence.push(...organizer.evidence);
      const point = pointFor(product, channel);
      expect(point).toMatchObject({ score: 74 });
      expect(point?.sources[0]).toMatchObject({ sourceId: channel, cost: 2 });
      expect(point?.sources[0]?.reportedSourceId).toBeUndefined();
    },
  );

  it.each([
    'missing',
    'excluded',
    'version',
    'publisher',
    'profile',
    'cost version',
  ] as const)('omits a vendor cost without a matching score: %s', (kind) => {
    const product = fixture('deepswe-1-1', '1.1');
    const evidence = product.evidence[0]!;
    if (kind === 'missing') product.evidence = [];
    if (kind === 'excluded')
      Object.assign(evidence, {
        inclusion: 'EXCLUDED',
        exclusionReason: 'Reviewed conflict',
      });
    if (kind === 'version') evidence.benchmarkVersion = '1.2';
    if (kind === 'publisher') evidence.sourceId = 'deepswe';
    if (kind === 'profile') evidence.model.profileId = 'different-high';
    if (kind === 'cost version') product.costs[0]!.benchmarkVersion = '1.2';
    expect(buildAdvancedCostSeries(product, ['deepswe'])).toEqual([]);
  });

  it.each(superseded)(
    'pairs $channel costs with $current.id only and never blends $legacy.id',
    ({ channel, current, legacy, basis }) => {
      const product = fixture(current.id, current.version, channel, 40, 3);
      const old = fixture(legacy.id, legacy.version, channel, 80, 30);
      product.evidence.push(...old.evidence);
      product.costs.push(...old.costs);
      const point = pointFor(product, channel);
      expect(point).toMatchObject({ score: 40 });
      expect(point?.sources).toEqual([
        expect.objectContaining({
          sourceId: channel,
          benchmarkId: current.id,
          scoreBasis: basis,
          scoreBenchmarkId: current.id,
          cost: 3,
        }),
      ]);
    },
  );

  it.each(superseded)(
    'drops $channel costs of $legacy.id even when there are no others',
    ({ channel, legacy, vendor }) => {
      for (const sourceId of [channel, vendor])
        expect(
          buildAdvancedCostSeries(
            fixture(legacy.id, legacy.version, sourceId),
            [channel],
          ),
        ).toEqual([]);
    },
  );
});
