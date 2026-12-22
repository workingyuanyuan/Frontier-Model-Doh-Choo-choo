import { expect, it } from 'vitest';
import type { EvidenceRecord } from '@llm-bench/benchmark-data';
import { AA_3D_URL, materializeAA3D } from './artificial-analysis-3d.js';
import { rebuildArtificialAnalysisSnapshot } from './artificial-analysis-rsc.js';

const evidence = (url: string, day: string, key: string): EvidenceRecord => {
  const id = 'sha256:' + key.repeat(64);
  return {
    schemaVersion: 'evidence-record-v1',
    id,
    sha256: id,
    sourceId: 'artificial-analysis',
    method: 'NEXT_RSC',
    retrievedAt: `2026-12-${day}T00:00:00.000Z`,
    requestUrl: url,
    finalUrl: url,
    artifactPath: 'example.html',
    mediaType: 'text/html',
    byteLength: 1,
    metadata: {},
  };
};
const page = evidence(AA_3D_URL, '02', 'a');
const fixtures = [
  { id: 'a', name: 'GPT-6 Luna (Max)', slug: 'luna', score: 1000 },
  {
    id: 'b',
    name: 'Synthetic model',
    slug: 'synthetic',
    score: 1400,
    effort: { slug: 'xhigh' },
  },
];
const render = (initialModels: typeof fixtures) =>
  '<tr><td></td></tr>'.repeat(initialModels.length) +
  JSON.stringify({
    harness: 'Stirrup',
    initialModels,
    title: 'AA-3D v2 Leaderboard',
    models: initialModels
      .map((row) => ({ id: row.id, displayName: row.name, elo: row.score }))
      .reverse(),
  });

const html = render(fixtures);

it('rejects conflicting tiers and distinct slugs that map to the same profile', () => {
  expect(() =>
    materializeAA3D(
      html.replaceAll('Synthetic model', 'Synthetic model (High)'),
      page,
    ),
  ).toThrow(/effort mismatch/);
  const duplicates = ['Minimal', 'Low'].map((tier) => ({
    id: tier,
    name: `GPT-6 Luna (${tier})`,
    slug: 'luna-' + tier,
    score: 900,
  }));
  expect(() =>
    materializeAA3D(render([...fixtures, ...duplicates]), page),
  ).toThrow(/Duplicate AA-3D profile/);
});

it('replays a newer 3D capture separately, retaining earlier AA rows and original Elo', () => {
  const models = evidence('https://artificialanalysis.ai/models', '01', 'b');
  const replay = rebuildArtificialAnalysisSnapshot(
    [models, page],
    (record) =>
      record === page
        ? html
        : JSON.stringify({
            initialModels: [
              {
                slug: 'test',
                name: 'Synthetic model',
                releaseDate: '2026-09-01',
                mkaClimbWsr: 0.42,
              },
            ],
          }),
    [],
  );
  const rows = replay.retention.candidates;
  expect(rows.find((row) => row.benchmarkId === 'mka')?.observedAt).toBe(
    models.retrievedAt,
  );
  expect(rows.find((row) => row.rawScore === 1000)?.normalizedScore).toBe(50);
  const challenger = rows.find((row) => row.rawScore === 1400);
  expect(challenger?.normalizedScore).toBeCloseTo(1000 / 11);
  expect(challenger).toMatchObject({
    benchmarkId: 'aa-3d-v2',
    observedAt: page.retrievedAt,
    evidenceIds: [page.id],
    profile: { effort: 'xhigh', harness: 'Stirrup' },
    model: { canonicalModelId: null },
  });
});

it('rejects mismatched leaderboard Elo, missing displayed rows and a changed scale anchor', () => {
  expect(() =>
    materializeAA3D(html.replace('"elo":1400', '"elo":1401'), page),
  ).toThrow(/mismatch/);
  expect(() => materializeAA3D(html.replace('<td>', ''), page)).toThrow(
    /displayed/,
  );
  expect(() => materializeAA3D(html.replaceAll('1000', '1050'), page)).toThrow(
    /baseline/,
  );
});
