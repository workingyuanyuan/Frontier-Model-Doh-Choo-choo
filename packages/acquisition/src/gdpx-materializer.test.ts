import { describe, expect, it } from 'vitest';
import {
  findGdpxDataChunk,
  materializeGdpx,
  parseGdpxData,
} from './gdpx-materializer.js';

const PARTNERS = [
  'aria',
  'arcverex',
  'ergodex',
  'arithmetic',
  'latchbio',
  'living-context',
  'chakra',
  'third-moment',
  'extrapolate',
  'beautiful-machines',
  'valenceforge',
  'emulated',
  'fleet',
  'datacurve',
];

const model = (id: string, name: string, reasoning: string, extra = {}) => ({
  id,
  name,
  lab: 'Lab',
  harness: "Lab's Code",
  reasoning,
  ...extra,
});
const results = (modelId: string, scores: Record<string, number> = {}) =>
  PARTNERS.map((partnerId) => ({
    modelId,
    partnerId,
    tasks: 10,
    tasksScored: 10,
    score: scores[partnerId] ?? 0,
  }));
// Chip Design has three partners: (30 + 0 + 0) / 3 = 10. RSI has one: 34.
// (10 + 34) / 11 domains = 4; a flat mean over partners would be 64 / 14.
const SCORES = { aria: 30, extrapolate: 34 };

const dataset = () => ({
  updatedAt: '2026-12-21',
  source: 'final',
  models: [
    model('model-a', 'Model A', 'xHigh'),
    model('model-b', 'Model B', 'Persistent'),
    model('model-c', 'Model C', 'Highest'),
    model('model-s', 'Model S', 'Default', { specialist: 'cybersecurity' }),
  ] as Record<string, unknown>[],
  overall: {
    'model-a': { costPerTask: 1.5 },
    'model-b': { costPerTask: 20 },
    'model-c': { costPerTask: null },
  },
  results: [
    ...results('model-a', SCORES),
    ...results('model-b', SCORES),
    ...results('model-c'),
    { ...results('model-s')[3]! },
  ],
});
const chunk = (data: unknown) =>
  `(s,t)=>{t.exports=JSON.parse('${JSON.stringify(data).replace(/['\\]/gu, '\\$&')}')}`;
const html = (shown = '4.0', version = 'v1.0') =>
  `<script src="/_next/static/a.js"></script><script src="/_next/static/b.js?dpl=1"></script>
  <span>${version}</span><h2>GDPx Leaderboard</h2>
  <p>The GDPx score averages each model across all <!-- -->11<!-- --> domains, each weighted equally, as is each partner within a domain.</p>
  <i>1</i><b>Model A</b><i>Lab</i><i>${shown}<!-- -->%</i>
  <p>The default score uses the intended grading method for each task and takes the average across 3 attempts.</p>`;
const run = (data = dataset(), page = html(), visualModelCount = 3) =>
  materializeGdpx(page, chunk(data), {
    pageEvidenceId: `sha256:${'a'.repeat(64)}`,
    chunkEvidenceId: `sha256:${'b'.repeat(64)}`,
    observedAt: '2026-12-22T00:00:00.000Z',
    visualModelCount,
  });

describe('GDPx materializer', () => {
  it('weights domains equally and partners equally within a domain', () => {
    const { candidates, specialists, renderedRows } = run();
    expect(candidates.map((row) => row.model.rawName)).toEqual([
      'Model A',
      'Model B',
      'Model C',
    ]);
    expect(candidates[0]!.normalizedScore).toBeCloseTo(4, 10);
    expect(candidates[0]!.profile).toMatchObject({
      effort: 'xhigh',
      harness: "Lab's Code",
      attempts: 3,
    });
    expect(specialists).toEqual(['Model S']);
    expect(renderedRows).toBe(1);
  });

  it('scores Persistent rows and costs as the persistent tier', () => {
    const { candidates, costs } = run();
    for (const row of [candidates[1]!, costs[1]!]) {
      expect(row.model.rawName).toBe('Model B');
      expect(row.inclusion).toBe('INCLUDED');
      expect(row.profile.effort).toBe('persistent');
    }
  });

  it('leaves `Highest` unlabelled and an unpublished cost missing', () => {
    const { candidates, costs } = run();
    expect(candidates[2]).toMatchObject({
      inclusion: 'INCLUDED',
      profile: { effort: null },
    });
    expect(costs.map((row) => row.model.rawName)).toEqual([
      'Model A',
      'Model B',
    ]);
  });

  it('stops when the page and the recomputed data disagree', () => {
    expect(() => run(dataset(), html('4.2'))).toThrow(/renders 4\.2/u);
    expect(() => run(dataset(), html(), 4)).toThrow(/model counts differ/u);
    expect(() => run(dataset(), html('4.0', 'v1.1'))).toThrow(
      /version changed/u,
    );
  });

  it('stops on a missing or unreviewed partner and on a new reasoning label', () => {
    const missing = dataset();
    missing.results.shift();
    expect(() => run(missing)).toThrow(/13 of 14 partners/u);
    const added = dataset();
    added.results.push({ ...added.results[0]!, partnerId: 'new-partner' });
    expect(() => run(added)).toThrow(/Unreviewed GDPx partner/u);
    const label = dataset();
    label.models[0]!.reasoning = 'Turbo';
    expect(() => run(label)).toThrow(/Unreviewed GDPx reasoning label/u);
  });
});

describe('GDPx results chunk', () => {
  it('is found by content among the page chunks', async () => {
    const chunks: Record<string, string> = {
      'https://gdpx.semianalysis.com/_next/static/a.js': 'other',
      'https://gdpx.semianalysis.com/_next/static/b.js?dpl=1': chunk(dataset()),
    };
    const found = await findGdpxDataChunk(html(), (url) =>
      Promise.resolve(chunks[url]!),
    );
    expect(found.url).toMatch(/b\.js\?dpl=1$/u);
    expect(parseGdpxData(found.text)).toEqual(dataset());
    await expect(
      findGdpxDataChunk(html(), () => Promise.resolve('other')),
    ).rejects.toThrow(/found 0 in 2 chunks/u);
  });
});
