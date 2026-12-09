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
  ['deepswe', 'deepswe-1-1', '1.1'],
  ['zapier-automationbench', 'automationbench-1-5', '1.5.3'],
  ['cursorbench', 'cursorbench-4', '4.0'],
  ['frontier-code', 'frontier-code-2-0', '2.0'],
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
  it('includes xAI CursorBench score and cost provenance', () => {
    const product = fixture('cursorbench-4', '4.0', 'xai-releases', 46.3, 6.01);
    expect(pointFor(product, 'cursorbench')).toMatchObject({
      score: 46.3,
      sources: [
        expect.objectContaining({
          reportedSourceId: 'xai-releases',
          cost: 6.01,
        }),
      ],
    });
  });
  it.each(definitions)(
    'shows a vendor pair under %s with original publisher provenance',
    (channel, benchmarkId, version) => {
      const product = fixture(benchmarkId, version);
      const point = pointFor(product, channel);
      expect(point).toMatchObject({ profileId: profile.id, score: 75 });
      expect(point?.sources).toEqual([
        expect.objectContaining({
          sourceId: channel,
          reportedSourceId: publisher,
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
    (channel, benchmarkId, version) => {
      const product = fixture(benchmarkId, version);
      const organizer = fixture(benchmarkId, version, channel, 74, 2);
      product.costs.push(...organizer.costs);
      product.evidence.push(...organizer.evidence);
      const point = pointFor(product, channel);
      expect(point).toMatchObject({ score: 74 });
      expect(point?.sources[0]).toMatchObject({ sourceId: channel, cost: 2 });
      expect(point?.sources[0]?.reportedSourceId).toBeUndefined();
    },
  );

  it.each(['missing', 'excluded', 'version', 'publisher', 'profile'] as const)(
    'omits a vendor cost with %s score evidence',
    (kind) => {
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
      expect(buildAdvancedCostSeries(product, ['deepswe'])).toEqual([]);
    },
  );

  it('pairs Frontier Code costs with FrontierCode 2.0 only and never blends 1.1', () => {
    // Organizer 2.0 pair: the one that must appear.
    const product = fixture('frontier-code-2-0', '2.0', 'frontier-code', 40, 3);
    // A stray organizer 1.1 cost (EXCLUDED in the snapshot, but defend
    // anyway) with its own 1.1 score must not enter the 2.0 median.
    const legacy = fixture('frontier-code-1-1', '1.1', 'frontier-code', 80, 30);
    legacy.evidence[0]!.id = 'organizer-1-1';
    product.evidence.push(...legacy.evidence);
    product.costs.push(...legacy.costs);
    const point = pointFor(product, 'frontier-code');
    expect(point).toMatchObject({ score: 40 });
    expect(point?.sources).toEqual([
      expect.objectContaining({
        sourceId: 'frontier-code',
        benchmarkId: 'frontier-code-2-0',
        scoreBasis: 'FRONTIER_CODE_2_0',
        scoreBenchmarkId: 'frontier-code-2-0',
        cost: 3,
      }),
    ]);
  });

  it('drops a FrontierCode 1.1 cost even when it is the only Frontier Code cost', () => {
    const organizer = fixture('frontier-code-1-1', '1.1', 'frontier-code');
    expect(buildAdvancedCostSeries(organizer, ['frontier-code'])).toEqual([]);
    // Anthropic's release page publishes FrontierCode 1.1 Main pairs; they no
    // longer fill the Frontier Code group once it pairs with 2.0.
    const vendor = fixture('frontier-code-1-1', '1.1', 'anthropic-releases');
    expect(buildAdvancedCostSeries(vendor, ['frontier-code'])).toEqual([]);
  });

  it('pairs Zapier costs with AutomationBench 1.5 only and never blends 1.0', () => {
    const product = fixture(
      'automationbench-1-5',
      '1.5.3',
      'zapier-automationbench',
      40,
      3,
    );
    // The organizer still publishes 1.0 scores and costs on its archive board;
    // they must not enter the 1.5 group.
    const legacy = fixture(
      'automationbench',
      '1.0.6',
      'zapier-automationbench',
      80,
      30,
    );
    legacy.evidence[0]!.id = 'organizer-1-0';
    product.evidence.push(...legacy.evidence);
    product.costs.push(...legacy.costs);
    expect(pointFor(product, 'zapier-automationbench')).toMatchObject({
      score: 40,
      sources: [
        expect.objectContaining({
          benchmarkId: 'automationbench-1-5',
          scoreBasis: 'ZAPIER_AUTOMATIONBENCH_1_5',
          scoreBenchmarkId: 'automationbench-1-5',
          cost: 3,
        }),
      ],
    });
  });

  it('drops AutomationBench 1.0 costs even when they are the only Zapier costs', () => {
    const organizer = fixture(
      'automationbench',
      '1.0.6',
      'zapier-automationbench',
    );
    expect(
      buildAdvancedCostSeries(organizer, ['zapier-automationbench']),
    ).toEqual([]);
    const vendor = fixture('automationbench', '1.0.6', 'openai-releases');
    expect(buildAdvancedCostSeries(vendor, ['zapier-automationbench'])).toEqual(
      [],
    );
  });

  it('omits a vendor cost with a different chart version', () => {
    const product = fixture('deepswe-1-1', '1.1');
    product.costs[0]!.benchmarkVersion = '1.2';
    expect(buildAdvancedCostSeries(product, ['deepswe'])).toEqual([]);
  });
});
