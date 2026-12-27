import { expect, it } from 'vitest';
import { productFixture } from '../test/fixture';
import { commonBenchmarkRows } from './common-benchmark-table';

it('keeps benchmark and first-profile metric order and uses the first matching cell', () => {
  const profiles = productFixture.profiles.slice(0, 2);
  const base = productFixture.evidence[0]!;
  const evidence = (
    id: string,
    benchmarkId: string,
    metricId: string,
    profileIndex: number,
    score: number,
  ) => ({
    ...base,
    id,
    benchmarkId,
    metric: { ...base.metric, id: metricId, name: metricId },
    model: { ...base.model, profileId: profiles[profileIndex]!.id },
    normalizedScore: score,
  });
  const rows = commonBenchmarkRows({
    profiles,
    benchmarkIds: ['b', 'a'],
    evidence: [
      evidence('a-first', 'a', 'score', 0, 40),
      evidence('b-score-second', 'b', 'score', 1, 55),
      evidence('b-speed-first', 'b', 'speed', 0, 70),
      evidence('a-second', 'a', 'score', 1, 60),
      evidence('b-score-first', 'b', 'score', 0, 75),
      evidence('b-speed-second', 'b', 'speed', 1, 50),
      evidence('b-speed-duplicate-first', 'b', 'speed', 0, 95),
      evidence('b-speed-duplicate-second', 'b', 'speed', 1, 99),
    ],
  });
  expect(
    rows.map(({ key, label, scores, difference }) => ({
      key,
      label,
      scores,
      difference,
    })),
  ).toEqual([
    {
      key: 'b:speed',
      label: 'speed · speed',
      scores: [70, 50],
      difference: 20,
    },
    {
      key: 'b:score',
      label: 'score · score',
      scores: [75, 55],
      difference: 20,
    },
    {
      key: 'b:speed',
      label: 'speed · speed',
      scores: [70, 50],
      difference: 20,
    },
    { key: 'a:score', label: 'score', scores: [40, 60], difference: -20 },
  ]);
  expect(rows[2]?.cells.map(({ id }) => id)).toEqual([
    'b-speed-first',
    'b-speed-second',
  ]);
});
