import { describe, expect, it } from 'vitest';

import {
  APPROVED_VALS_BENCHMARKS,
  EXCLUDED_VALS_ROWS,
  decodeHtmlEntities,
  decodeValsEffort,
  extractValsBenchmarkSlugs,
  valsSlugsToMaterialize,
  extractValsBenchmarkDataUrl,
  parseValsBenchmarkData,
  materializeVals,
  parseValsBenchmarkPage,
  unwrapAstroValue,
  valsPageUrl,
} from './vals-materializer.js';

const evidenceId = `sha256:${'a'.repeat(64)}`;

describe('Vals external loader data', () => {
  const loader = (url: string) =>
    `<astro-island component-url="/_astro/BenchmarkViewLoader.ABC.js" props="${JSON.stringify({ benchmarkViewUrl: [0, url] }).replaceAll('"', '&quot;')}">`;
  // Origins, router and other chart views: vals-materializer.property.test.ts.
  it('rejects non-data paths and finds no URL without a loader island', () => {
    for (const url of ['/_astro/code.js', '//other.test/a.json'])
      expect(() => extractValsBenchmarkDataUrl(loader(url))).toThrow();
    expect(
      extractValsBenchmarkDataUrl(
        '<astro-island component-url="/_astro/RsiBenchmarkView.A.js">',
      ),
    ).toBeNull();
  });
  it('checks external JSON population and gives score/cost locators at the JSON root', () => {
    const payload = {
      metadata: { total_models: 1, benchmark: 'GPQA Diamond', version: '1' },
      tasks: {
        overall: {
          'openai/gpt-6-sol': {
            accuracy: 91,
            cost_per_test: 0.5,
            reasoning_effort: 'high',
          },
        },
      },
    };
    const parsed = parseValsBenchmarkData(payload);
    expect(() =>
      parseValsBenchmarkData({ ...payload, metadata: { total_models: 2 } }),
    ).toThrow('total_models mismatch');
    expect(() =>
      parseValsBenchmarkData({ metadata: { total_models: 0 } }),
    ).toThrow('tasks');
    const result = materializeVals(
      [
        {
          slug: 'gpqa',
          sourceUrl: 'https://www.vals.ai/benchmarks/gpqa',
          evidenceId,
          parsed,
          dataRoot: 'document',
        },
      ],
      {
        observedAt: '2026-10-04T00:00:00.000Z',
        indexEvidenceId: evidenceId,
        discoveredSlugs: ['gpqa'],
      },
    );
    expect(result.candidates[0]?.provenance.rawScore?.locator).toBe(
      'tasks.overall["openai/gpt-6-sol"].accuracy',
    );
    expect(result.costs[0]?.provenance.cost?.locator).toBe(
      'tasks.overall["openai/gpt-6-sol"].cost_per_test',
    );
  });
});

const fixture = (totalModels = 2): string => {
  const props = {
    benchmarkView: [
      0,
      {
        default: [
          0,
          {
            metadata: [
              0,
              {
                benchmark: [0, 'Fixture Bench'],
                version: [0, '1.2'],
                updated: [0, '2026-08-21'],
                total_models: [0, totalModels],
              },
            ],
            tasks: [
              0,
              {
                overall: [
                  0,
                  {
                    'GPT-5.6 Sol': [
                      0,
                      {
                        accuracy: [0, 81.25],
                        cost_per_test: [0, 0.42],
                        reasoning_effort: [0, 'max'],
                        compute_effort: [0, null],
                        harness: [0, 'fixture'],
                      },
                    ],
                    'unknown/model': [
                      0,
                      {
                        accuracy: [0, 12.5],
                        cost_per_test: [0, null],
                        reasoning_effort: [0, '0.99'],
                        compute_effort: [0, null],
                        harness: [0, null],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
  const encoded = JSON.stringify(props)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;');
  return `<astro-island component-url="/_astro/ScatterGraph.js" props="{}"></astro-island><astro-island component-url="/_astro/BenchmarkView.hash.js" props="${encoded}"></astro-island>`;
};

describe('Vals Astro parsing', () => {
  it('decodes HTML entities independently', () => {
    expect(decodeHtmlEntities('&quot;x&amp;y&#39;&#x21;&quot;')).toBe(
      '"x&y\'!"',
    );
  });

  it('unwraps nested Astro envelopes independently', () => {
    expect(unwrapAstroValue([0, { a: [0, 'x'], b: [0, [1, 2, 3]] }])).toEqual({
      a: 'x',
      b: [1, 2, 3],
    });
  });

  it('selects BenchmarkView rather than another Astro island', () => {
    const parsed = parseValsBenchmarkPage(fixture());
    expect(parsed?.metadata.total_models).toBe(2);
    expect(Object.keys(parsed?.rows ?? {})).toEqual([
      'GPT-5.6 Sol',
      'unknown/model',
    ]);
  });

  it('ignores RSI views while preserving duplicate benchmark detection', () => {
    const rsi =
      '<astro-island component-url="/_astro/RsiBenchmarkView._8slnq0o.js" props="{}"></astro-island>';
    expect(parseValsBenchmarkPage(rsi + rsi)).toBeNull();
    expect(parseValsBenchmarkPage(rsi + fixture())).toEqual(
      parseValsBenchmarkPage(fixture()),
    );
    expect(() => parseValsBenchmarkPage(fixture() + fixture())).toThrow(
      /found 2/u,
    );
  });

  it('fails when metadata.total_models differs from overall rows', () => {
    expect(() => parseValsBenchmarkPage(fixture(3))).toThrow(
      /total_models mismatch/u,
    );
  });

  it('returns null for a page without BenchmarkView data', () => {
    expect(parseValsBenchmarkPage('<main>No results</main>')).toBeNull();
    expect(
      parseValsBenchmarkPage(
        '<astro-island component-url="/_astro/BenchmarkView.hash.js" props="{&quot;empty&quot;:[0,true]}"></astro-island>',
      ),
    ).toBeNull();
  });

  it('enumerates and de-duplicates slugs from the live-style index markup', () => {
    expect(
      extractValsBenchmarkSlugs(
        '<a href="/benchmarks/swebench">a</a><a href="/benchmarks/new_one">b</a><a href="/benchmarks/swebench">c</a>',
      ),
    ).toEqual(['new_one', 'swebench']);
  });

  it('keys community pages by directory and rebuilds each page URL from its key', () => {
    const slugs = extractValsBenchmarkSlugs(
      '<a href="/benchmarks/example">a</a><a href="/community/example">b</a><a href="/community/other_page">c</a><a href="/news/example">d</a>',
    );
    expect(slugs).toEqual([
      'community/example',
      'community/other_page',
      'example',
    ]);
    expect(slugs.map(valsPageUrl)).toEqual([
      'https://www.vals.ai/community/example',
      'https://www.vals.ai/community/other_page',
      'https://www.vals.ai/benchmarks/example',
    ]);
  });

  it('keeps capturing a known approved page the index stopped linking, and only that', () => {
    // community/salesbench is approved; community/retired_page is not.
    expect(
      valsSlugsToMaterialize(
        ['community/recruiterbench', 'swebench'],
        ['community/salesbench', 'community/retired_page', 'swebench'],
      ),
    ).toEqual({
      slugs: ['community/recruiterbench', 'community/salesbench', 'swebench'],
      unlinkedApprovedSlugs: ['community/salesbench'],
    });
    expect(
      valsSlugsToMaterialize(['swebench'], ['constructor'])
        .unlinkedApprovedSlugs,
    ).toEqual([]);
  });

  it('does not keep an unlinked page whose benchmark a linked page now scores', () => {
    const [first, second] = Object.entries(APPROVED_VALS_BENCHMARKS)
      .filter(([, { benchmarkId }]) => benchmarkId === 'vibe-code-bench')
      .map(([slug]) => slug);
    expect(
      valsSlugsToMaterialize([second!], [first!, second!])
        .unlinkedApprovedSlugs,
    ).toEqual([]);
  });
});

describe('Vals materialization policy', () => {
  it('produces identical results after releasing each raw page body', () => {
    const page = {
      slug: 'swebench',
      evidenceId,
      sourceUrl: 'https://www.vals.ai/benchmarks/swebench',
    };
    const context = {
      observedAt: '2026-08-22T00:00:00.000Z',
      indexEvidenceId: evidenceId,
      discoveredSlugs: ['swebench'],
    };
    expect(
      materializeVals(
        [{ ...page, parsed: parseValsBenchmarkPage(fixture()) }],
        context,
      ),
    ).toEqual(materializeVals([{ ...page, html: fixture() }], context));
  });

  it('maps underscore slugs explicitly and records per-benchmark roles', () => {
    expect(APPROVED_VALS_BENCHMARKS.corp_fin_v2).toEqual({
      benchmarkId: 'corpfin',
      role: 'ORGANIZER',
    });
    expect(APPROVED_VALS_BENCHMARKS.legal_research?.benchmarkId).toBe(
      'legal-research',
    );
    expect(APPROVED_VALS_BENCHMARKS.mmlu_pro?.benchmarkId).toBe('mmlu-pro');
    expect(APPROVED_VALS_BENCHMARKS.ioi?.role).toBe('INDEPENDENT');
    expect(APPROVED_VALS_BENCHMARKS.emb?.role).toBe('ORGANIZER');
    expect(APPROVED_VALS_BENCHMARKS.cyber?.role).toBe('INDEPENDENT');
    // Terminal-Bench generations keep separate IDs.
    expect(APPROVED_VALS_BENCHMARKS['terminal-bench-4']).toEqual({
      benchmarkId: 'terminal-bench-4-0',
      role: 'INDEPENDENT',
    });
    // 4.1 shares the organizer's metric ID so one profile has one metric.
    expect(APPROVED_VALS_BENCHMARKS['terminal-bench-4-1']).toEqual({
      benchmarkId: 'terminal-bench-4-1',
      role: 'INDEPENDENT',
      metricId: 'resolution-rate',
    });
    expect(APPROVED_VALS_BENCHMARKS['terminal-bench-2']).toBeUndefined();
    // A revision gets its own ID instead of joining the archived version.
    for (const [archived, revision] of [
      ['code-migration', 'code-migration-v1-1'],
      ['fabv2', 'fabv2-1'],
      ['emb', 'emb-v1-1'],
    ] as const) {
      expect(APPROVED_VALS_BENCHMARKS[revision]).toBeDefined();
      expect(APPROVED_VALS_BENCHMARKS[revision]?.benchmarkId).not.toBe(
        APPROVED_VALS_BENCHMARKS[archived]?.benchmarkId,
      );
    }
  });

  it('keeps the v1.1 ID when Vibe Code Bench v1.1 moves to its versioned slug', () => {
    const result = materializeVals(
      [
        {
          slug: 'vibe-code-v1-1',
          html: fixture(),
          evidenceId,
          sourceUrl: 'https://www.vals.ai/benchmarks/vibe-code-v1-1',
        },
      ],
      {
        observedAt: '2026-12-05T00:00:00.000Z',
        indexEvidenceId: evidenceId,
        discoveredSlugs: ['vibe-code-v1-1'],
      },
    );
    expect(result.candidates).not.toHaveLength(0);
    for (const row of result.candidates)
      expect(row).toMatchObject({
        benchmarkId: 'vibe-code-bench',
        inclusion: 'INCLUDED',
      });
  });

  it('scores Vals Terminal-Bench 4.1 under the organizer metric ID', () => {
    const result = materializeVals(
      [
        {
          slug: 'terminal-bench-4-1',
          html: fixture(),
          evidenceId,
          sourceUrl: 'https://www.vals.ai/benchmarks/terminal-bench-4-1',
        },
      ],
      {
        observedAt: '2026-12-12T00:00:00.000Z',
        indexEvidenceId: evidenceId,
        discoveredSlugs: ['terminal-bench-4-1'],
      },
    );
    expect(result.candidates).not.toHaveLength(0);
    for (const row of result.candidates)
      expect(row).toMatchObject({
        benchmarkId: 'terminal-bench-4-1',
        inclusion: 'INCLUDED',
        metric: { id: 'resolution-rate' },
      });
  });

  it('maps archived Vibe Code Bench v1.1 and its v1.1.1 revision to separate IDs', () => {
    const result = materializeVals(
      ['vibe-code', 'vibe-code-v1-1-1'].map((slug) => ({
        slug,
        html: fixture(),
        evidenceId,
        sourceUrl: `https://www.vals.ai/benchmarks/${slug}`,
      })),
      {
        observedAt: '2026-11-26T00:00:00.000Z',
        indexEvidenceId: evidenceId,
        discoveredSlugs: ['vibe-code', 'vibe-code-v1-1-1'],
      },
    );
    const expected = new Map([
      ['https://www.vals.ai/benchmarks/vibe-code', 'vibe-code-bench'],
      [
        'https://www.vals.ai/benchmarks/vibe-code-v1-1-1',
        'vibe-code-bench-v1-1-1',
      ],
    ]);
    for (const [sourceUrl, benchmarkId] of expected) {
      const rows = result.candidates.filter(
        (row) => row.sourceUrl === sourceUrl,
      );
      expect(rows).not.toHaveLength(0);
      for (const row of rows) {
        expect(row).toMatchObject({
          benchmarkId,
          inclusion: 'INCLUDED',
          sourceRole: 'ORGANIZER',
        });
      }
    }
    expect(new Set(result.candidates.map(({ id }) => id)).size).toBe(
      result.candidates.length,
    );
    expect(result.newlyDiscoveredSlugs).toEqual([]);
  });

  it('keeps the fallback-assisted Claude Opus 5.5 row of VCB 1-100 v1.1 as evidence and fails when its score changes', () => {
    const slug = 'vcb-1-100-v1-1';
    const rawName = 'anthropic/claude-opus-5-5';
    const pin = EXCLUDED_VALS_ROWS[slug]?.[rawName];
    expect(pin).toBeDefined();
    const { reviewedScore, reason } = pin!;
    const page = (score: number) => ({
      slug,
      sourceUrl: `https://www.vals.ai/benchmarks/${slug}`,
      evidenceId,
      dataRoot: 'document' as const,
      parsed: parseValsBenchmarkData({
        metadata: { total_models: 2, version: '1' },
        tasks: {
          overall: {
            [rawName]: { accuracy: score, compute_effort: 'max' },
            'fixture/other-model': { accuracy: 40, reasoning_effort: 'high' },
          },
        },
      }),
    });
    const context = {
      observedAt: '2026-11-26T00:00:00.000Z',
      indexEvidenceId: evidenceId,
      discoveredSlugs: [slug],
    };
    const { candidates } = materializeVals([page(reviewedScore)], context);
    const byName = new Map(candidates.map((row) => [row.model.rawName, row]));
    expect(byName.get(rawName)).toMatchObject({
      inclusion: 'EXCLUDED',
      exclusionReason: reason,
    });
    expect(byName.get('fixture/other-model')).toMatchObject({
      inclusion: 'INCLUDED',
      exclusionReason: null,
    });
    for (const row of candidates) {
      expect(row).toMatchObject({
        benchmarkId: 'vibe-code-bench-1-100-v1-1',
        sourceRole: 'ORGANIZER',
      });
    }
    expect(() => materializeVals([page(reviewedScore + 1)], context)).toThrow(
      'review EXCLUDED_VALS_ROWS',
    );
  });

  it('decodes reasoning and compute effort but rejects 0.99', () => {
    expect(
      decodeValsEffort({ reasoning_effort: '0.99', compute_effort: null }),
    ).toBeNull();
    expect(
      decodeValsEffort({ reasoning_effort: null, compute_effort: 'max' }),
    ).toBe('max');
  });

  it('promotes only allow-listed pages and preserves unknown identity as null', () => {
    const result = materializeVals(
      [
        {
          slug: 'swebench',
          html: fixture(),
          evidenceId,
          sourceUrl: 'https://www.vals.ai/benchmarks/swebench',
        },
        {
          slug: 'brand_new',
          html: fixture(),
          evidenceId,
          sourceUrl: 'https://www.vals.ai/benchmarks/brand_new',
        },
      ],
      {
        observedAt: '2026-08-22T00:00:00.000Z',
        indexEvidenceId: evidenceId,
        discoveredSlugs: ['swebench', 'brand_new'],
      },
    );
    expect(
      result.candidates.filter(({ inclusion }) => inclusion === 'INCLUDED'),
    ).toHaveLength(2);
    expect(
      result.candidates
        .filter(({ benchmarkId }) => benchmarkId === 'brand-new')
        .every(({ inclusion }) => inclusion === 'EXCLUDED'),
    ).toBe(true);
    const unknown = result.candidates.find(
      ({ model }) => model.rawName === 'unknown/model',
    );
    expect(unknown?.model).toMatchObject({
      canonicalModelId: null,
      profileId: null,
    });
    expect(unknown?.profile.effort).toBeNull();
    expect(result.newlyDiscoveredSlugs).toEqual(['brand_new']);
  });

  it('always excludes composite scores but includes only vals_index costs', () => {
    const result = materializeVals(
      [
        {
          slug: 'vals_index',
          html: fixture(),
          evidenceId,
          sourceUrl: 'https://www.vals.ai/benchmarks/vals_index',
        },
      ],
      {
        observedAt: '2026-08-22T00:00:00.000Z',
        indexEvidenceId: evidenceId,
        discoveredSlugs: ['vals_index'],
      },
    );
    expect(
      result.candidates.every(({ inclusion }) => inclusion === 'EXCLUDED'),
    ).toBe(true);
    expect(result.costs).toHaveLength(1);
    expect(result.costs[0]?.inclusion).toBe('INCLUDED');
  });

  it('labels the Finance and Legal indexes as composites of other Vals tests', () => {
    const result = materializeVals(
      ['finance_index', 'legal_index'].map((slug) => ({
        slug,
        html: fixture(),
        evidenceId,
        sourceUrl: `https://www.vals.ai/benchmarks/${slug}`,
      })),
      {
        observedAt: '2026-10-24T00:00:00.000Z',
        indexEvidenceId: evidenceId,
        discoveredSlugs: ['finance_index', 'legal_index'],
      },
    );
    expect([
      ...new Set(result.candidates.map(({ benchmarkId }) => benchmarkId)),
    ]).toEqual(['finance-index', 'legal-index']);
    for (const candidate of result.candidates) {
      expect(candidate.inclusion).toBe('EXCLUDED');
      expect(candidate.exclusionReason).toMatch(/^Composite index/u);
    }
    // Only vals_index supplies the Vals chart cost.
    expect(
      result.costs.every(({ inclusion }) => inclusion === 'EXCLUDED'),
    ).toBe(true);
  });

  it('retains a non-percent unapproved raw score without inventing normalization', () => {
    const html = fixture().replace('12.5', '994.5');
    const result = materializeVals(
      [
        {
          slug: 'poker_agent',
          html,
          evidenceId,
          sourceUrl: 'https://www.vals.ai/benchmarks/poker_agent',
        },
      ],
      {
        observedAt: '2026-08-22T00:00:00.000Z',
        indexEvidenceId: evidenceId,
        discoveredSlugs: ['poker_agent'],
      },
    );
    const row = result.candidates.find(
      ({ model }) => model.rawName === 'unknown/model',
    );
    expect(row).toMatchObject({
      rawScore: 994.5,
      normalizedScore: null,
      inclusion: 'EXCLUDED',
    });
  });
});
