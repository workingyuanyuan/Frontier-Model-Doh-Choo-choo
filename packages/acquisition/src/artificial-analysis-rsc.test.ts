import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';

import {
  compareArtificialAnalysisApi,
  extractArtificialAnalysisIndexedReleaseSlugs,
  extractArtificialAnalysisRscRows,
  extractArtificialAnalysisVariantSlugs,
  extractArtificialAnalysisVersionMetadata,
  materializeArtificialAnalysisRsc,
  RETAINED_BENCHMARKS,
  retainArtificialAnalysisRows,
  retainArtificialAnalysisSnapshotRows,
  artificialAnalysisRetentionReport,
  MINIMAL_WITH_LOW_EXCLUSION_REASON,
} from './artificial-analysis-rsc.js';

const evidenceId =
  'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

describe('Artificial Analysis RSC parser', () => {
  it('materializes MKA Climb WSR from its evaluation page with the documented single run and an unknown version', () => {
    const row = {
      slug: 'gpt-6-sol',
      name: 'GPT-6 Sol (Max)',
      releaseDate: '2026-09-22',
      mkaClimbWsr: 0.42,
      mkaBreakdown: { regressionWsr: 0.95 },
    };
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'models',
        slug: 'models',
        sourceUrl: 'https://artificialanalysis.ai/models',
        evidenceId,
        retrievedAt: '2026-11-12T00:00:00.000Z',
        rows: [{ ...row, mkaClimbWsr: 0.4 }],
      },
      {
        kind: 'evaluation',
        slug: 'mka',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/mka',
        evidenceId,
        retrievedAt: '2026-11-12T00:00:00.000Z',
        rows: [row, { ...row, slug: 'missing-score', mkaClimbWsr: null }],
      },
    ]);
    const scores = result.candidates.filter(
      ({ benchmarkId }) => benchmarkId === 'mka',
    );
    expect(scores).toHaveLength(1);
    expect(scores[0]).toMatchObject({
      benchmarkVersion: null,
      rawScore: 0.42,
      normalizedScore: 42,
      sourceRole: 'INDEPENDENT',
      metric: {
        id: 'climb-wsr',
        name: 'Climb WSR',
        unit: 'percent',
        higherIsBetter: true,
      },
      profile: {
        tools: true,
        harness: 'Artificial Analysis Stirrup',
        attempts: 1,
        effort: 'max',
      },
    });
  });

  it("keeps a row's version metadata when another page supplies its effort", () => {
    const row = {
      model_creator_id: 'creator',
      slug: 'plain',
      name: 'Synthetic Model',
      release_date: '2026-11-01',
      intelligenceIndex: 50,
    };
    const html = `Artificial Analysis Intelligence Index v4.2 includes GDPval-AA v2.<script>self.__next_f.push([1,${JSON.stringify(`21:${JSON.stringify([row])}`)}])</script>`;
    const rows = extractArtificialAnalysisRscRows(html);
    expect(rows).toHaveLength(1);
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'models',
        slug: 'models',
        sourceUrl: 'https://artificialanalysis.ai/models',
        evidenceId,
        retrievedAt: '2026-11-30T00:00:00.000Z',
        rows,
      },
      {
        kind: 'evaluation',
        slug: 'mka',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/mka',
        evidenceId,
        retrievedAt: '2026-11-30T00:00:00.000Z',
        rows: [{ ...row, intelligenceIndex: undefined, effort: 'high' }],
      },
    ]);
    expect(
      result.candidates
        .filter(({ metric }) => metric.id === 'index-score')
        .map(({ benchmarkVersion, profile }) => [
          benchmarkVersion,
          profile.effort,
        ]),
    ).toEqual([['v4.2', 'high']]);
  });

  it('materializes deprecated generation baselines with versioned scores and costs', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'gpt-6-sol',
        sourceUrl: 'https://artificialanalysis.ai/models/gpt-6-sol',
        evidenceId,
        retrievedAt: '2026-10-04T00:00:00.000Z',
        versionMetadata: {
          intelligenceIndexVersion: 'v4.3.2',
          benchmarkVersions: {},
        },
        rows: [
          {
            slug: 'gpt-6-sol',
            name: 'GPT-6 Sol (Max)',
            releaseDate: '2026-09-22',
            deprecated: true,
            intelligenceIndex: 47.63,
            intelligenceIndexCostPerTask: { cost: { total: 1.0447 } },
          },
        ],
      },
    ]);
    expect(result.candidates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          benchmarkId: 'artificial-analysis-intelligence-index',
          benchmarkVersion: 'v4.3.2',
          rawScore: 47.63,
        }),
      ]),
    );
    expect(result.costs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ benchmarkVersion: 'v4.3.2' }),
      ]),
    );
    expect(result.taskCostRows).toBe(1);
  });

  it('discovers explicit effort links in escaped RSC without treating score or provider links as variants', () => {
    const links = JSON.stringify([
      { label: 'xhigh', href: '/models/claude-opus-5-5-xhigh' },
      { label: 'low', href: '/models/claude-opus-5-5-low' },
      { label: 'Provider', href: '/models/other' },
      { label: 'max', href: '/models/other/providers' },
    ]);
    expect(
      extractArtificialAnalysisVariantSlugs(JSON.stringify(links)),
    ).toEqual(['claude-opus-5-5-low', 'claude-opus-5-5-xhigh']);
  });
  it.each<[string, string | null, Record<string, string>]>([
    [
      'Artificial Analysis Intelligence Index v4.3.2 includes AA-Briefcase v1.1 and GDPval-AA v2.1.',
      'v4.3.2',
      { 'aa-briefcase': 'v1.1', 'gdpval-aa': 'v2.1' },
    ],
    [
      'Artificial Analysis Intelligence Index v5.1 | GDP.pdf v1.1 Benchmark',
      'v5.1',
      { 'gdp-pdf': 'v1.1' },
    ],
    ['GDP.pdf Benchmark', null, {}],
    // A 4.0 mention never versions the 2.1 field.
    [
      'Terminal-Bench v4.0. Legacy evaluation: Terminal-Bench v2.1.',
      null,
      { 'terminal-bench-2-1': 'v2.1' },
    ],
    ['Terminal-Bench v4.0', null, {}],
    // Nor do a v1 label or a three-part dataset tag version these two.
    ['CritPt v1 results. Terminal-Bench-Science 0.1.0 dataset.', null, {}],
  ])(
    'reads only the versions stated in %j',
    (text, intelligenceIndexVersion, benchmarkVersions) => {
      expect(extractArtificialAnalysisVersionMetadata(text)).toEqual({
        intelligenceIndexVersion,
        benchmarkVersions,
      });
    },
  );

  it('versions the Terminal-Bench 2.1 field by itself, whatever the page metadata says', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'claude-opus-5-high',
        sourceUrl: 'https://artificialanalysis.ai/models/claude-opus-5-high',
        evidenceId,
        retrievedAt: '2026-09-08T00:00:00.000Z',
        versionMetadata: {
          intelligenceIndexVersion: 'v4.3',
          benchmarkVersions: { 'terminal-bench-2-1': 'v4.0' },
        },
        rows: [
          {
            slug: 'claude-opus-5-high',
            name: 'Claude Opus 5 (High)',
            releaseDate: '2026-07-24',
            deprecated: false,
            terminalbenchV21: 0.8764,
            terminalbenchV40: 0.4242,
          },
        ],
      },
    ]);
    expect(
      result.candidates.find((c) => c.benchmarkId === 'terminal-bench-2-1'),
    ).toMatchObject({ rawScore: 0.8764, benchmarkVersion: 'v2.1' });
  });

  it('reads CritPt v2 from the Full Set list score and leaves the Hard Subset and other lists unread', () => {
    const list = (slug: string, score: number) =>
      `{\\"slug\\":\\"${slug}\\",\\"initialModels\\":[{\\"id\\":\\"row-id\\",\\"slug\\":\\"model\\",\\"name\\":\\"Model (max)\\",\\"releaseDate\\":\\"2026-08-01\\",\\"deprecated\\":false,\\"score\\":${score}}]}`;
    const page = (slug: string, html: string) => ({
      kind: 'evaluation' as const,
      slug,
      sourceUrl: `https://artificialanalysis.ai/evaluations/${slug}`,
      evidenceId,
      retrievedAt: '2026-12-10T00:00:00.000Z',
      html: `<script>self.__next_f.push([1,"21:[\\"$\\",\\"$L1\\",null,{\\"full\\":[\\"$\\",\\"$L2\\",\\"critpt-v2\\",${html}]}]")])</script>`,
    });
    const result = materializeArtificialAnalysisRsc([
      page(
        'critpt-v2',
        `${list('critpt-v2-hard', 0.5)},${list('critpt-v2', 0.75)}`,
      ),
    ]);
    const critpt = result.candidates.filter(
      (row) => row.benchmarkId === 'critpt-v2',
    );
    expect(critpt).toHaveLength(1);
    expect(critpt[0]).toMatchObject({ rawScore: 0.75, normalizedScore: 75 });
    expect(critpt[0]?.provenance.rawScore?.locator).toBe(
      'model slug=model; field=initialModels[slug=critpt-v2].score',
    );
    expect(
      materializeArtificialAnalysisRsc([
        page('hle-diamond', list('hle-diamond', 0.75)),
      ]).candidates,
    ).toEqual([]);
  });

  it.each([false, true])(
    'reads the selected detail variant once (also in the catalog list: %s)',
    (listed) => {
      const row = (slug: string, name: string, lcr: number) => ({
        slug,
        name,
        releaseDate: '2026-09-28',
        deprecated: false,
        lcr,
      });
      const low = row('claude-sonnet-5-5-low', 'Claude Sonnet 5.5 (Low)', 0.76);
      const max = row('claude-sonnet-5-5', 'Claude Sonnet 5.5 (Max)', 0.82);
      expect(
        extractArtificialAnalysisRscRows(
          JSON.stringify({
            currentModel: low,
            initialModels: listed ? [max, low] : [max],
          }),
        ),
      ).toEqual([max, low]);
    },
  );

  it('does not scan past a null currentModel into an unrelated object', () => {
    const rows = extractArtificialAnalysisRscRows(
      JSON.stringify({ currentModel: null, other: { slug: 'unrelated' } }),
    );
    expect(rows).toHaveLength(0);
  });
});

describe('Artificial Analysis API cross-validation', () => {
  it("compares the shared rows and lists each side's own rows apart", () => {
    const result = compareArtificialAnalysisApi(
      [
        { slug: 'same', name: 'Same', gpqa: 0.8 },
        { slug: 'page-only', name: 'Page only', gpqa: 0.4 },
      ],
      {
        data: [
          { slug: 'same', evaluations: { gpqa: 0.81 } },
          { slug: 'api-only', evaluations: { gpqa: 0.2 } },
        ],
      },
    );

    expect(result.matchedRows).toBe(1);
    expect(result.comparedValues).toBe(1);
    expect(result.pageOnlyRows).toEqual(['page-only']);
    expect(result.apiOnlyRows).toEqual(['api-only']);
  });
});

describe('Artificial Analysis RSC materializer', () => {
  it.each([
    [0.425, 42.5],
    [0, 0],
    [1, 100],
  ])(
    'normalizes GDP.pdf All-pass %s to %s percent',
    (rawScore, normalizedScore) => {
      const result = materializeArtificialAnalysisRsc([
        {
          kind: 'evaluation',
          slug: 'gdp-pdf',
          sourceUrl: 'https://artificialanalysis.ai/evaluations/gdp-pdf',
          evidenceId,
          retrievedAt: '2026-10-03T00:00:00.000Z',
          html: JSON.stringify({
            initialModels: [
              {
                slug: 'grok-4-7',
                name: 'Grok 4.7 (xhigh)',
                releaseDate: '2026-09-21',
                deprecated: false,
                gdpPdfAllPass: rawScore,
                gdpPdfBreakdown: { total: 0.99 },
              },
            ],
          }),
        },
      ]);
      expect(result.activeRows).toBe(1);
      expect(result.candidates).toHaveLength(1);
      expect(result.candidates[0]).toMatchObject({
        benchmarkId: 'gdp-pdf',
        metric: { id: 'all-pass', name: 'All-pass', unit: 'percent' },
        sourceRole: 'INDEPENDENT',
        profile: { harness: 'Artificial Analysis GDP.pdf', attempts: 5 },
        rawScore,
        normalizedScore,
        inclusion: 'INCLUDED',
      });
    },
  );

  it('omits a missing GDP.pdf All-pass even when a breakdown exists', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'gdp-pdf',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/gdp-pdf',
        evidenceId,
        retrievedAt: '2026-10-03T00:00:00.000Z',
        rows: [
          {
            slug: 'grok-4-7',
            name: 'Grok 4.7 (xhigh)',
            releaseDate: '2026-09-21',
            deprecated: false,
            gpqa: 0.9,
            gdpPdfAllPass: null,
            gdpPdfBreakdown: { allPass: 0.99 },
          },
        ],
      },
    ]);
    expect(result.activeRows).toBe(1);
    expect(result.candidates.map((candidate) => candidate.benchmarkId)).toEqual(
      ['gpqa-diamond'],
    );
  });

  it('credits the preferred GDP.pdf page over the detail page', () => {
    const row = {
      slug: 'grok-4-7',
      name: 'Grok 4.7 (xhigh)',
      releaseDate: '2026-09-21',
      deprecated: false,
    };
    const detailPage = {
      kind: 'model-detail' as const,
      slug: row.slug,
      sourceUrl: `https://artificialanalysis.ai/models/${row.slug}`,
      evidenceId,
      retrievedAt: '2026-10-02T00:00:00.000Z',
      rows: [{ ...row, gdpPdfAllPass: 0.25 }],
    };
    const evaluationEvidenceId =
      'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
    const evaluationPage = {
      kind: 'evaluation' as const,
      slug: 'gdp-pdf',
      sourceUrl: 'https://artificialanalysis.ai/evaluations/gdp-pdf',
      evidenceId: evaluationEvidenceId,
      retrievedAt: '2026-10-03T00:00:00.000Z',
      rows: [{ ...row, gdpPdfAllPass: 0.5 }],
    };
    const preferred = materializeArtificialAnalysisRsc([
      detailPage,
      evaluationPage,
    ]).candidates[0];
    expect(preferred).toMatchObject({
      rawScore: 0.5,
      sourceUrl: detailPage.sourceUrl,
      observedAt: evaluationPage.retrievedAt,
      evidenceIds: [evaluationEvidenceId],
      provenance: {
        rawScore: {
          evidenceId: evaluationEvidenceId,
          method: 'NEXT_RSC',
          locator: 'model slug=grok-4-7; field=gdpPdfAllPass',
        },
      },
    });
    // Almost every published GDP.pdf score comes from the model page.
    const fallback = materializeArtificialAnalysisRsc([
      { ...evaluationPage, rows: [{ ...row, gdpPdfAllPass: null }] },
      detailPage,
    ]).candidates[0];
    expect(fallback).toMatchObject({
      rawScore: 0.25,
      sourceUrl: detailPage.sourceUrl,
      observedAt: detailPage.retrievedAt,
      evidenceIds: [evidenceId],
      provenance: { rawScore: { evidenceId, method: 'NEXT_RSC' } },
    });
  });

  it('reads the current Terminal-Bench aliases with exact provenance', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'grok-4-7',
        sourceUrl: 'https://artificialanalysis.ai/models/grok-4-7',
        evidenceId,
        retrievedAt: '2026-09-22T00:00:00.000Z',
        rows: [
          {
            slug: 'grok-4-7',
            name: 'Grok 4.7 (xhigh)',
            releaseDate: '2026-09-21',
            deprecated: false,
            terminalBench21: 0.73408,
            terminalBench40: 0.257575,
          },
        ],
      },
    ]);
    const terminal = result.candidates.find(
      (c) => c.benchmarkId === 'terminal-bench-2-1',
    );
    expect(terminal).toMatchObject({
      rawScore: 0.73408,
      benchmarkVersion: 'v2.1',
    });
    expect(terminal?.provenance.rawScore?.locator).toContain(
      'field=terminalBench21',
    );
    // 4.0 is its own benchmark, never a relabelled 2.1 value.
    const terminal40 = result.candidates.filter(
      (c) => c.benchmarkId === 'terminal-bench-4-0',
    );
    expect(terminal40).toHaveLength(1);
    expect(terminal40[0]).toMatchObject({
      rawScore: 0.257575,
      benchmarkVersion: 'v4.0',
      inclusion: 'INCLUDED',
      profile: { harness: 'mini-swe-agent', attempts: 3, tools: true },
    });
    expect(terminal40[0]?.provenance.rawScore?.locator).toContain(
      'field=terminalBench40',
    );
  });

  it('reads FrontierCode 2.0 from the lower-case field AA renamed it to', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'grok-4-7',
        sourceUrl: 'https://artificialanalysis.ai/models/grok-4-7',
        evidenceId,
        retrievedAt: '2026-12-18T00:00:00.000Z',
        rows: [
          {
            slug: 'grok-4-7',
            name: 'Grok 4.7 (xhigh)',
            releaseDate: '2026-09-21',
            deprecated: false,
            frontiercode20: 0.412,
          },
        ],
      },
    ]);
    const rows = result.candidates.filter(
      (c) => c.benchmarkId === 'frontier-code-2-0',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      rawScore: 0.412,
      benchmarkVersion: 'v2.0',
      inclusion: 'INCLUDED',
    });
    expect(rows[0]?.provenance.rawScore?.locator).toContain(
      'field=frontiercode20',
    );
  });

  it('reads only their own field from the Terminal-Bench 4.1 and FrontierPhysics pages', () => {
    const row = {
      slug: 'grok-4-7-high',
      name: 'Grok 4.7 (high)',
      releaseDate: '2026-09-21',
      deprecated: false,
      frontierphysics: 0.25,
      critptAgentic: 0.75,
      hleDiamond: 0.5,
    };
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'frontierphysics',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/frontierphysics',
        evidenceId,
        retrievedAt: '2026-11-26T00:00:00.000Z',
        rows: [row],
      },
    ]);
    expect(result.candidates.map((c) => c.benchmarkId)).toEqual([
      'frontierphysics',
    ]);
    // The same row on any other page is read in full.
    const elsewhere = materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'critpt-v2',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/critpt-v2',
        evidenceId,
        retrievedAt: '2026-11-26T00:00:00.000Z',
        rows: [row],
      },
    ]);
    expect(elsewhere.candidates.map((c) => c.benchmarkId).toSorted()).toEqual([
      'critpt-v2',
      'frontierphysics',
      'hle-diamond',
    ]);
  });

  it('never lets an own-field page override another page for the same profile', () => {
    const base = {
      slug: 'grok-4-7-high',
      name: 'Grok 4.7 (high)',
      releaseDate: '2026-09-21',
      deprecated: false,
    };
    const page = (slug: string, row: Record<string, unknown>) => ({
      kind: 'evaluation' as const,
      slug,
      sourceUrl: `https://artificialanalysis.ai/evaluations/${slug}`,
      evidenceId,
      retrievedAt: '2026-11-26T00:00:00.000Z',
      rows: [row],
    });
    const result = materializeArtificialAnalysisRsc([
      // A stale flag and a string-typed foreign score on the own-field page.
      page('terminalbench-4-1', {
        ...base,
        deleted: true,
        terminalBench41: 0.5,
        gpqa: '0.9',
      }),
      page('unlisted-evaluation', { ...base, gpqa: 0.8 }),
    ]);
    expect(
      result.candidates
        .map((c) => [c.benchmarkId, c.rawScore, c.sourceUrl])
        .toSorted(),
    ).toEqual([
      [
        'gpqa-diamond',
        0.8,
        'https://artificialanalysis.ai/models/grok-4-7-high',
      ],
      [
        'terminal-bench-4-1',
        0.5,
        'https://artificialanalysis.ai/models/grok-4-7-high',
      ],
    ]);

    // Alone, a projected row without its own score is not a scored profile.
    const empty = materializeArtificialAnalysisRsc([
      page('frontierphysics', { ...base, gpqa: '0.9' }),
    ]);
    expect(empty.candidates).toHaveLength(0);
  });

  it('maps Terminal-Bench 4.1 onto the organizer metric and FrontierPhysics to its own ID', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'grok-4-7',
        sourceUrl: 'https://artificialanalysis.ai/models/grok-4-7',
        evidenceId,
        retrievedAt: '2026-11-26T00:00:00.000Z',
        rows: [
          {
            slug: 'grok-4-7',
            name: 'Grok 4.7 (xhigh)',
            releaseDate: '2026-09-21',
            deprecated: false,
            terminalBench41: 0.5,
            frontierphysics: 0.125,
          },
        ],
      },
    ]);
    const terminal41 = result.candidates.filter(
      (c) => c.benchmarkId === 'terminal-bench-4-1',
    );
    expect(terminal41).toHaveLength(1);
    // Same metric ID as the organizer leaderboard, so duplicate-measurement
    // selection compares the two sources instead of keeping both.
    expect(terminal41[0]).toMatchObject({
      rawScore: 0.5,
      normalizedScore: 50,
      benchmarkVersion: 'v4.1',
      sourceRole: 'INDEPENDENT',
      metric: { id: 'resolution-rate' },
      profile: { harness: 'mini-swe-agent', attempts: 3, tools: true },
    });
    expect(terminal41[0]?.provenance.rawScore?.locator).toContain(
      'field=terminalBench41',
    );
    const physics = result.candidates.filter(
      (c) => c.benchmarkId === 'frontierphysics',
    );
    expect(physics).toHaveLength(1);
    expect(physics[0]).toMatchObject({
      rawScore: 0.125,
      normalizedScore: 12.5,
      metric: { id: 'score' },
      profile: { harness: 'Artificial Analysis Stirrup', attempts: 3 },
    });
  });

  const stirrup = (attempts: number) => ({
    harness: 'Artificial Analysis Stirrup',
    attempts,
    tools: true,
  });

  it.each([
    {
      benchmarkId: 'aa-calendarbench',
      field: 'calendarbench',
      metric: { id: 'pass-hat-5', name: 'pass^5', unit: 'percent' },
      profile: stirrup(5),
      pageScore: 0.75,
      report: '`calendarbench` field candidates: 1;',
    },
    {
      benchmarkId: 'atlas-finance-aa',
      field: 'atlasFinance',
      metric: { id: 'pass-rate', name: 'Pass rate', unit: 'percent' },
      profile: stirrup(3),
      pageScore: 0.25,
      report:
        'rows with a Pass Rate `score`: 2; equal to the candidate value: 1; without a candidate or with a different value: `muse-wonder`.',
    },
    {
      benchmarkId: 'mlcr-aa',
      field: 'mlcrOverall',
      metric: { id: 'pass-rate', unit: 'percent' },
      profile: { attempts: 3, harness: null, tools: null },
      pageScore: 0.5,
      report:
        'rows with a pass rate `score`: 2; equal to the candidate value: 0; without a candidate or with a different value: `grok-4-7`, `muse-wonder`.',
    },
  ])(
    'maps $benchmarkId from model pages and reads nothing from its own page',
    ({ benchmarkId, field, metric, profile, pageScore, report }) => {
      const base = {
        slug: 'grok-4-7',
        name: 'Grok 4.7 (Xhigh)',
        releaseDate: '2026-09-21',
        deprecated: false,
      };
      const page = { evidenceId, retrievedAt: '2026-12-15T00:00:00.000Z' };
      const result = materializeArtificialAnalysisRsc([
        {
          ...page,
          kind: 'model-detail',
          slug: 'grok-4-7',
          sourceUrl: 'https://artificialanalysis.ai/models/grok-4-7',
          rows: [{ ...base, [field]: 0.25 }],
        },
        {
          // The evaluation page lists a generic score and breakdowns only.
          ...page,
          kind: 'evaluation',
          slug: benchmarkId,
          sourceUrl: `https://artificialanalysis.ai/evaluations/${benchmarkId}`,
          rows: [
            {
              ...base,
              score: pageScore,
              rubricScore: 0.75,
              accuracy: 0.75,
              gpqa: 0.9,
            },
            {
              ...base,
              slug: 'muse-wonder',
              name: 'Muse Wonder (Max)',
              score: 0.125,
              meanScore: 0.5,
            },
          ],
        },
      ]);
      expect(result.candidates).toHaveLength(1);
      expect(result.candidates[0]).toMatchObject({
        benchmarkId,
        rawScore: 0.25,
        normalizedScore: 25,
        benchmarkVersion: null,
        sourceRole: 'INDEPENDENT',
        metric,
        profile,
        inclusion: 'INCLUDED',
      });
      expect(result.candidates[0]?.provenance.rawScore?.locator).toContain(
        `field=${field}`,
      );
      expect(result.validationReport).toContain(report);
    },
  );

  it('keeps missing sentinels out of candidates and emits separate cost semantics', () => {
    const html =
      '<script>self.__next_f.push([1,"21:[{\\"model_creator_id\\":\\"creator\\",\\"slug\\":\\"gpt-5-6-sol\\",\\"name\\":\\"GPT-5.6 Sol (max)\\",\\"release_date\\":\\"2026-08-01\\",\\"deprecated\\":false,\\"gpqa\\":0.9,\\"hle\\":\\"$undefined\\",\\"lcr\\":0.8,\\"omniscience\\":42,\\"omniscience_breakdown\\":{\\"total\\":{\\"accuracy\\":0.7}},\\"intelligenceIndexCostPerTask\\":{\\"cost\\":{\\"total\\":1.25}},\\"price1mInputTokens\\":5,\\"price1mOutputTokens\\":30}]")])</script>';
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'omniscience',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/omniscience',
        evidenceId,
        retrievedAt: '2026-08-17T00:00:00.000Z',
        html,
      },
    ]);

    expect(
      result.candidates.some(
        ({ benchmarkId }) => benchmarkId === 'humanitys-last-exam',
      ),
    ).toBe(false);
    expect(
      result.candidates.some(
        ({ benchmarkId }) => benchmarkId === 'gpqa-diamond',
      ),
    ).toBe(true);
    expect(
      result.candidates.some(
        ({ benchmarkId, inclusion }) =>
          benchmarkId === 'aa-omniscience' && inclusion === 'EXCLUDED',
      ),
    ).toBe(true);
    expect(result.costs.map(({ costType }) => costType)).toEqual([
      'API_STANDARDIZED',
      'MEASURED_TASK',
    ]);
    expect(result.validationReport).toContain(
      '$undefined` is treated as missing',
    );
  });

  it('keeps v4.2 metadata on credited scores and Intelligence Index task cost', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'models',
        slug: 'models',
        sourceUrl: 'https://artificialanalysis.ai/models',
        evidenceId,
        retrievedAt: '2026-09-05T00:00:00.000Z',
        html: 'Artificial Analysis Intelligence Index v4.2 includes GDPval-AA v2, Terminal-Bench v2.1, and AA-LCR v1.1.',
        rows: [
          {
            slug: 'gpt-6-astra',
            name: 'GPT-6 Astra (max)',
            release_date: '2026-09-03',
            deprecated: false,
            intelligenceIndex: 54.6573323423926,
            intelligenceIndexCostPerTask: { cost: { total: 2.5673 } },
            gdpvalNormalized: 0.542065,
            terminalbenchV21: 0.883895,
            lcr: 0.806666,
          },
        ],
      },
    ]);

    const index = result.candidates.find(
      ({ benchmarkId }) =>
        benchmarkId === 'artificial-analysis-intelligence-index',
    );
    expect(index).toMatchObject({ benchmarkVersion: 'v4.2' });
    expect(index?.id).toMatch(/:intelligence-index-v4-2$/u);
    expect(
      result.candidates.find(({ benchmarkId }) => benchmarkId === 'gdpval-aa'),
    ).toMatchObject({ benchmarkVersion: 'v2' });
    expect(
      result.candidates.find(({ benchmarkId }) => benchmarkId === 'aa-lcr'),
    ).toMatchObject({ benchmarkVersion: 'v1.1' });
    expect(
      result.candidates.find(
        ({ benchmarkId }) => benchmarkId === 'terminal-bench-2-1',
      ),
    ).toMatchObject({ benchmarkVersion: 'v2.1' });

    expect(
      result.costs.find(({ costType }) => costType === 'MEASURED_TASK'),
    ).toMatchObject({ benchmarkVersion: 'v4.2' });
    expect(
      result.costs.find(({ costType }) => costType === 'API_STANDARDIZED'),
    ).toBeUndefined();
  });

  it('derives normalized GDPval-AA from the published Elo when AA drops the field', () => {
    const rows = (extra: Record<string, unknown>) => [
      {
        slug: 'step-5',
        name: 'Step 5 Preview',
        release_date: '2026-09-18',
        deprecated: false,
        intelligenceIndex: 43.7,
        intelligenceIndexCostPerTask: { cost: { total: 1 } },
        ...extra,
      },
    ];
    const gdpval = (extra: Record<string, unknown>) =>
      materializeArtificialAnalysisRsc([
        {
          kind: 'models',
          slug: 'models',
          sourceUrl: 'https://artificialanalysis.ai/models',
          evidenceId,
          retrievedAt: '2026-10-23T00:00:00.000Z',
          rows: rows(extra),
        },
      ]).candidates.find(({ benchmarkId }) => benchmarkId === 'gdpval-aa');

    // The 2026-10-04 capture carried both fields for Step 5 Preview.
    const derived = gdpval({ gdpval: 1586.67 });
    expect(derived?.rawScore).toBeCloseTo(0.543335, 10);
    expect(derived?.provenance.rawScore?.locator).toMatch(
      /field=gdpval; normalized = clamp\(\(Elo - 500\) \/ 2000\)/u,
    );
    expect(gdpval({ gdpval: 2700 })?.rawScore).toBe(1);
    expect(gdpval({ gdpval: 300 })?.rawScore).toBe(0);
    const direct = gdpval({ gdpval: 1586.67, gdpvalNormalized: 0.5 });
    expect(direct?.rawScore).toBe(0.5);
    expect(direct?.provenance.rawScore?.locator).toMatch(
      /field=gdpvalNormalized$/u,
    );
  });
});

describe('Artificial Analysis Index and GDPval provenance', () => {
  const page = (
    kind: 'models' | 'evaluation' | 'model-detail',
    slug: string,
    evidenceId: string,
    rows: Record<string, unknown>[],
  ) => ({
    kind,
    slug,
    sourceUrl:
      kind === 'models'
        ? 'https://artificialanalysis.ai/models'
        : kind === 'evaluation'
          ? `https://artificialanalysis.ai/evaluations/${slug}`
          : `https://artificialanalysis.ai/models/${slug}`,
    evidenceId,
    retrievedAt: '2026-08-20T00:00:00.000Z',
    versionMetadata: {
      intelligenceIndexVersion: 'v4.1',
      benchmarkVersions: {},
    },
    rows,
  });

  it('emits the Index as an excluded composite', () => {
    const result = materializeArtificialAnalysisRsc([
      page('models', 'models', `sha256:${'a'.repeat(64)}`, [
        {
          slug: 'gpt-5-6-sol',
          name: 'GPT-5.6 Sol (max)',
          releaseDate: '2026-08-01',
          deprecated: false,
          intelligenceIndex: 60.9,
        },
      ]),
    ]);

    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]).toMatchObject({
      benchmarkId: 'artificial-analysis-intelligence-index',
      rawScore: 60.9,
      inclusion: 'EXCLUDED',
      exclusionReason:
        'External composite is used for frontier selection and display only; including it would double-count constituent benchmarks.',
      sourceUrl: 'https://artificialanalysis.ai/models',
      evidenceIds: [`sha256:${'a'.repeat(64)}`],
    });
  });

  it('prefers the model-detail observation when it carries both fields', () => {
    const model = {
      slug: 'gpt-5-6-sol',
      name: 'GPT-5.6 Sol (max)',
      releaseDate: '2026-08-01',
      deprecated: false,
      gpqa: 0.9,
      intelligenceIndex: 60.9,
      gdpvalNormalized: 0.55,
    };
    const detailEvidenceId = `sha256:${'c'.repeat(64)}`;
    const result = materializeArtificialAnalysisRsc([
      page('models', 'models', `sha256:${'a'.repeat(64)}`, [model]),
      page('evaluation', 'gdpval-aa', `sha256:${'b'.repeat(64)}`, [model]),
      page('model-detail', 'gpt-5-6-sol', detailEvidenceId, [model]),
    ]);

    for (const candidate of result.candidates.filter(
      ({ benchmarkId }) =>
        benchmarkId === 'artificial-analysis-intelligence-index' ||
        benchmarkId === 'gdpval-aa',
    )) {
      expect(candidate.sourceUrl).toBe(
        'https://artificialanalysis.ai/models/gpt-5-6-sol',
      );
      expect(candidate.evidenceIds).toEqual([detailEvidenceId]);
    }
  });

  it('does not turn null or $undefined Index/GDPval fields into candidates', () => {
    const result = materializeArtificialAnalysisRsc([
      page('models', 'models', `sha256:${'a'.repeat(64)}`, [
        {
          slug: 'gpt-5-6-sol',
          name: 'GPT-5.6 Sol (max)',
          releaseDate: '2026-08-01',
          deprecated: false,
          gpqa: 0.9,
          intelligenceIndex: '$undefined',
          gdpvalNormalized: null,
        },
      ]),
    ]);

    expect(
      result.candidates.filter(
        ({ benchmarkId }) =>
          benchmarkId === 'artificial-analysis-intelligence-index' ||
          benchmarkId === 'gdpval-aa',
      ),
    ).toHaveLength(0);
  });
});

describe('Artificial Analysis Intelligence Index v5 evaluations', () => {
  // Verbatim capture of https://artificialanalysis.ai/evaluations/critpt-v2
  // (2026-10-28T13:33:26.083Z). Every v5 evaluation page carries the same row
  // schema; this one also states the CritPt v2 Full Set leaders in prose.
  const fixtureId =
    'cd696e93d4763453047b8a659cca29d35b34935bbc2595fda3a753e7e1ab36b6';
  const html = readFileSync(
    new URL(`../test-fixtures/${fixtureId}.html`, import.meta.url),
    'utf8',
  );
  const result = materializeArtificialAnalysisRsc([
    {
      kind: 'evaluation',
      slug: 'critpt-v2',
      sourceUrl: 'https://artificialanalysis.ai/evaluations/critpt-v2',
      evidenceId: `sha256:${fixtureId}`,
      retrievedAt: '2026-10-28T13:33:26.083Z',
      html,
    },
  ]);
  const opus = 'Claude Opus 5.5 (Max, Default Fallback)';
  const candidate = (benchmarkId: string, rawName: string) =>
    result.candidates.find(
      (row) => row.benchmarkId === benchmarkId && row.model.rawName === rawName,
    );

  it('materializes HLE-Diamond, Terminal-Bench-Science, CritPt v2 and FrontierCode 2.0 from the live payload', () => {
    expect(candidate('hle-diamond', opus)).toMatchObject({
      benchmarkVersion: null,
      sourceRole: 'INDEPENDENT',
      metric: { id: 'accuracy', unit: 'percent', higherIsBetter: true },
      profile: { tools: false, attempts: 1, harness: null },
    });
    // The v5 article: Claude Opus 5.5 (max) leads HLE-Diamond at 68%.
    expect(candidate('hle-diamond', opus)?.normalizedScore).toBeCloseTo(
      67.9,
      1,
    );
    expect(candidate('terminal-bench-science', opus)).toMatchObject({
      benchmarkVersion: 'v0.1',
      profile: { tools: true, attempts: 3, harness: 'mini-swe-agent' },
    });
    expect(candidate('critpt-v2', opus)).toMatchObject({
      benchmarkVersion: 'v2',
      metric: { id: 'accuracy', name: 'Accuracy (Full Set)' },
      profile: { tools: true, harness: 'Artificial Analysis Stirrup' },
    });
    // The page headline: GPT-6 Astra (Max) scores 83.1% on the Full Set.
    expect(
      candidate('critpt-v2', 'GPT-6 Astra (Max)')?.normalizedScore,
    ).toBeCloseTo(83.1, 1);
    // The v5 article: Claude Opus 5.5 (max) leads FrontierCode 2.0 at 46%.
    expect(candidate('frontier-code-2-0', opus)).toMatchObject({
      benchmarkVersion: 'v2.0',
      sourceRole: 'INDEPENDENT',
      acquisitionStatus: 'PARTIAL_SOURCE',
      metric: { id: 'weighted-rubric-score', unit: 'percent' },
      profile: {
        tools: true,
        attempts: 3,
        harness: 'Artificial Analysis Stirrup',
      },
    });
    expect(candidate('frontier-code-2-0', opus)?.normalizedScore).toBeCloseTo(
      46.4,
      1,
    );
    for (const benchmarkId of [
      'hle-diamond',
      'terminal-bench-science',
      'critpt-v2',
      'frontier-code-2-0',
    ]) {
      expect(
        result.candidates.filter((row) => row.benchmarkId === benchmarkId),
      ).toHaveLength(result.activeRows);
    }
    // The report counts the same rows.
    expect(result.validationReport).toContain(
      `| \`critpt-v2\` | \`critptAgentic\` | \`critpt-v2\` | ${result.activeRows} |`,
    );
  });

  it('keeps the legacy HLE and CritPt fields and skips the Hard Subset and FrontierCode 1.1 fields', () => {
    const row = extractArtificialAnalysisRscRows(html).find(
      ({ name }) => name === opus,
    )!;
    expect(candidate('humanitys-last-exam', opus)?.rawScore).toBe(row.hle);
    expect(candidate('critpt', opus)?.rawScore).toBe(row.critpt);
    expect(candidate('critpt', opus)?.benchmarkVersion).toBeNull();
    expect(candidate('critpt-v2', opus)?.rawScore).toBe(row.critptAgentic);
    expect(candidate('critpt-v2', opus)?.rawScore).not.toBe(
      row.critptAgenticHard,
    );
    expect(candidate('frontier-code-2-0', opus)?.rawScore).toBe(
      row.frontierCode20,
    );
    expect(
      result.candidates.some(({ provenance }) =>
        /field=(?:frontierCode|critptAgenticHard)$/u.test(
          provenance.rawScore?.locator ?? '',
        ),
      ),
    ).toBe(false);
  });
});

describe('Artificial Analysis profile eligibility', () => {
  it('lists only profiles AA has not deleted', () => {
    const row = (slug: string, name: string, extra = {}) => ({
      slug,
      name,
      releaseDate: '2026-09-22',
      intelligenceIndex: 40,
      ...extra,
    });
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'gpt-6-sol-low',
        sourceUrl: 'https://artificialanalysis.ai/models/gpt-6-sol-low',
        evidenceId,
        retrievedAt: '2026-11-14T00:00:00.000Z',
        rows: [
          row('gpt-6-sol-low', 'GPT-6 Sol (Low)'),
          row('gpt-6-sol-medium', 'GPT-6 Sol (Medium)', { deleted: true }),
        ],
      },
    ]);
    expect(result.activeProfileKeys).toEqual(['gpt-6-sol-low']);
  });
});

describe('CritPt v2 retention', () => {
  const today = '2026-12-10T00:00:00.000Z';
  const page = (
    kind: 'evaluation' | 'model-detail',
    slug: string,
    rows: Record<string, unknown>[],
  ) => ({
    kind,
    slug,
    sourceUrl: `https://artificialanalysis.ai/${kind === 'evaluation' ? 'evaluations' : 'models'}/${slug}`,
    evidenceId,
    retrievedAt: today,
    rows,
  });
  const capture = materializeArtificialAnalysisRsc([
    page('evaluation', 'critpt-v2', [
      {
        slug: 'model-a-max',
        name: 'Model A (Max)',
        releaseDate: '2026-09-22',
        critptAgentic: 0.6,
      },
    ]),
    page('model-detail', 'model-a-high', [
      {
        slug: 'model-a-high',
        name: 'Model A (High)',
        releaseDate: '2026-09-22',
        intelligenceIndex: 40,
      },
    ]),
  ]);
  const current = capture.candidates.find(
    ({ id }) => id === 'artificial-analysis:critpt-v2:model-a-max',
  )!;
  const previous = (slug: string, rawScore: number) =>
    CandidateResultSchema.parse({
      ...current,
      id: `artificial-analysis:critpt-v2:${slug}`,
      model: { ...current.model, rawName: slug, canonicalModelId: null },
      rawScore,
      normalizedScore: rawScore * 100,
      observedAt: '2026-12-08T00:00:00.000Z',
      evidenceIds: [`sha256:${'c'.repeat(64)}`],
    });
  // Synthetic resolver, so these tests never depend on models.json.
  const keepIdentity = ({ model, profile }: CandidateResult) => ({
    ...model,
    effort: profile.effort,
  });

  it('retains CritPt and AA-Briefcase rows independently and reports each', () => {
    const high = previous('model-a-high', 0.4);
    const briefcase = CandidateResultSchema.parse({
      ...high,
      id: 'artificial-analysis:aa-briefcase:model-a-high',
      benchmarkId: 'aa-briefcase',
      metric: { ...high.metric, id: 'rubric-score' },
    });
    const retention = retainArtificialAnalysisSnapshotRows(
      capture.candidates,
      [high, briefcase],
      capture.activeProfileKeys,
      keepIdentity,
    );
    expect(retention.critpt.retained).toEqual([high]);
    expect(retention.briefcase.retained).toEqual([briefcase]);
    const report = artificialAnalysisRetentionReport(
      capture.candidates,
      retention,
    );
    expect(report.critptCurrentRows).toBe(1);
    expect(report.lines).toContain(
      '## CritPt v2 rows retained from the previous snapshot',
    );
    expect(report.lines.join('\n')).toContain(`- ${high.id}: 0.4;`);
  });
});

describe('AA-Briefcase leaderboard join', () => {
  const today = '2026-11-17T00:00:00.000Z';
  const briefcaseUrl = 'https://artificialanalysis.ai/evaluations/aa-briefcase';
  const listed = (
    name: string,
    rubricPassRate: number,
    releaseDate = '2026-09-30',
  ) => ({
    id: `uuid-${name}`,
    name,
    elo: 1400,
    rubricPassRate,
    releaseDate,
  });
  const profile = (
    slug: string,
    name: string,
    extra: Record<string, unknown> = {},
  ) => ({
    slug,
    name,
    releaseDate: '2026-09-30',
    intelligenceIndex: 40,
    ...extra,
  });
  const materialize = (
    profiles: Record<string, unknown>[],
    leaderboardRows: Record<string, unknown>[],
    evaluationRows: Record<string, unknown>[] = [],
  ) =>
    materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'aa-briefcase',
        sourceUrl: briefcaseUrl,
        evidenceId,
        retrievedAt: today,
        rows: evaluationRows,
        leaderboardRows,
      },
      {
        kind: 'model-detail',
        slug: 'model-a',
        sourceUrl: 'https://artificialanalysis.ai/models/model-a',
        evidenceId,
        retrievedAt: today,
        rows: profiles,
      },
    ]);
  const rubricRows = (result: ReturnType<typeof materialize>) =>
    result.candidates.filter(
      ({ benchmarkId }) => benchmarkId === 'aa-briefcase',
    );

  it('takes the joined identity row from a page other than an own-field page', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'aa-briefcase',
        sourceUrl: briefcaseUrl,
        evidenceId,
        retrievedAt: today,
        rows: [],
        leaderboardRows: [listed('Model A (Medium)', 0.62)],
      },
      {
        // Listed first, as captured evaluation pages are.
        kind: 'evaluation',
        slug: 'aa-calendarbench',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/aa-calendarbench',
        evidenceId,
        retrievedAt: today,
        rows: [profile('model-a-medium', 'Model A (Medium)')],
      },
      {
        kind: 'model-detail',
        slug: 'model-a',
        sourceUrl: 'https://artificialanalysis.ai/models/model-a',
        evidenceId,
        retrievedAt: today,
        rows: [
          profile('model-a-medium', 'Model A (Medium)', {
            contextWindowTokens: 200000,
          }),
        ],
      },
    ]);
    expect(rubricRows(result)).toMatchObject([
      { rawScore: 0.62, profile: { contextWindowTokens: 200000 } },
    ]);
  });

  it('reports a leaderboard rubric that disagrees with the profile row', () => {
    const result = materialize(
      [
        profile('model-a', 'Model A (High)', {
          briefcaseBreakdown: { rubricPassRate: 0.5 },
        }),
      ],
      [listed('Model A (High)', 0.55)],
    );
    expect(result.validationReport).toContain('leaderboard rubric disagree: 1');
  });

  it('joins nothing on a near name, a shared name, a duplicate listing, or a release day not stated on the same named row', () => {
    const { releaseDate: _omitted, ...undated } = listed('Model F', 0.4);
    const result = materialize(
      [
        profile('model-b', 'Model B 1019'),
        profile('model-c', 'Model C'),
        profile('model-c-old', 'Model C'),
        profile('model-d', 'Model D'),
        profile('model-e', 'Model E'),
        profile('model-f', 'Model F'),
        profile('model-g', 'Model G New'),
      ],
      [
        listed('Model B', 0.4),
        listed('Model C', 0.4),
        listed('Model D', 0.4),
        { ...listed('Model D', 0.41), id: 'uuid-second' },
        listed('Model E', 0.4, '2025-01-01'),
        undated,
        listed('Model G', 0.4),
      ],
      // Same slug, matching name but another release day.
      [profile('model-g', 'Model G', { releaseDate: '2026-08-30' })],
    );
    expect(rubricRows(result)).toEqual([]);
    expect(result.validationReport).toContain(
      '1 names match no captured profile',
    );
    expect(result.validationReport).toContain('2 ambiguous');
    expect(result.validationReport).toContain('3 release-day mismatches');
  });
});

describe('Artificial Analysis Persistent tier (SPEC §4.4)', () => {
  it('scores Persistent rows and costs as the persistent tier', () => {
    const row = {
      slug: 'model-x-persistent',
      name: 'Model X (Persistent)',
      releaseDate: '2026-12-11',
      mkaClimbWsr: 0.5,
      price1mInputTokens: 8,
      price1mOutputTokens: 40,
      intelligenceIndexCostPerTask: { cost: { total: 18.5 } },
    };
    const page = (kind: 'models' | 'evaluation', slug: string) => ({
      kind,
      slug,
      sourceUrl: `https://artificialanalysis.ai/${slug}`,
      evidenceId,
      retrievedAt: '2026-12-12T00:00:00.000Z',
      rows: [row],
    });
    const result = materializeArtificialAnalysisRsc([
      page('models', 'models'),
      page('evaluation', 'mka'),
    ]);
    const scores = result.candidates.filter(
      ({ benchmarkId }) => benchmarkId === 'mka',
    );
    expect(scores).toHaveLength(1);
    expect(result.costs.length).toBeGreaterThan(0);
    for (const record of [...scores, ...result.costs]) {
      expect(record.inclusion).toBe('INCLUDED');
      expect(record.profile.effort).toBe('persistent');
    }
  });
});

describe('Artificial Analysis Minimal beside Low (SPEC §4.4 rule 2 exception)', () => {
  const retrievedAt = '2026-12-19T00:00:00.000Z';
  const row = (slug: string, name: string, extra = {}) => ({
    slug,
    name,
    releaseDate: '2026-12-18',
    mkaClimbWsr: 0.4,
    intelligenceIndex: 30,
    price1mInputTokens: 1,
    price1mOutputTokens: 4,
    intelligenceIndexCostPerTask: { cost: { total: 0.2 } },
    ...extra,
  });
  const rows = [
    row('model-q-low', 'Model Q (Low)'),
    row('model-q-minimal', 'Model Q (Minimal)'),
    // Tier from the effort field only, same display name once stripped.
    row('model-r', 'Model R', { effort: { slug: 'minimal' } }),
    row('model-r-low', 'Model R (Low)'),
    // No Low sibling: still read as low and scored.
    row('model-s-minimal', 'Model S (Minimal)'),
  ];
  const result = materializeArtificialAnalysisRsc([
    {
      kind: 'evaluation',
      slug: 'mka',
      sourceUrl: 'https://artificialanalysis.ai/evaluations/mka',
      evidenceId,
      retrievedAt,
      rows,
    },
    {
      kind: 'models',
      slug: 'models',
      sourceUrl: 'https://artificialanalysis.ai/models',
      evidenceId,
      retrievedAt,
      rows,
    },
  ]);
  const of = (slug: string) => [
    ...result.candidates.filter(({ provenance }) =>
      provenance.rawScore?.locator.includes(`model slug=${slug};`),
    ),
    ...result.costs.filter(({ id }) => id.endsWith(`:${slug}`)),
  ];

  it('excludes the Minimal profile scores and costs only when the same model has Low', () => {
    for (const slug of ['model-q-minimal', 'model-r']) {
      const records = of(slug);
      // The MKA score and both cost records.
      expect(records).toHaveLength(3);
      for (const record of records)
        expect(record).toMatchObject({
          inclusion: 'EXCLUDED',
          exclusionReason: MINIMAL_WITH_LOW_EXCLUSION_REASON,
          model: { profileId: null },
        });
    }
    for (const slug of ['model-q-low', 'model-r-low', 'model-s-minimal']) {
      const score = of(slug).find(({ id }) =>
        id.startsWith('artificial-analysis:mka:'),
      )!;
      expect(score).toMatchObject({
        inclusion: 'INCLUDED',
        profile: { effort: 'low' },
      });
    }
    expect([...result.minimalWithLowProfiles.keys()]).toEqual([
      'model-q-minimal',
      'model-r',
    ]);
    expect(result.validationReport).toContain(
      '- Profiles EXCLUDED: 2 (model-q-minimal, low sibling model-q-low; model-r, low sibling model-r-low).',
    );
  });

  it('lets an excluded Minimal row not cover a retained Low row', () => {
    const minimal = result.candidates.find(
      ({ id }) => id === 'artificial-analysis:mka:model-q-minimal',
    )!;
    const toCritpt = (candidate: CandidateResult, slug: string) =>
      CandidateResultSchema.parse({
        ...candidate,
        id: `artificial-analysis:critpt-v2:${slug}`,
        benchmarkId: 'critpt-v2',
        metric: { ...candidate.metric, id: 'accuracy' },
        model: { ...candidate.model, canonicalModelId: 'model-q' },
        profile: { ...candidate.profile, effort: 'low' },
      });
    const previousLow = toCritpt(
      { ...minimal, inclusion: 'INCLUDED', exclusionReason: null },
      'model-q-low',
    );
    const retained = retainArtificialAnalysisRows(
      RETAINED_BENCHMARKS.critpt,
      [toCritpt(minimal, 'model-q-minimal')],
      [previousLow],
      result.activeProfileKeys,
      ({ model, profile }) => ({ ...model, effort: profile.effort }),
    ).retained;
    expect(retained).toEqual([previousLow]);
  });
});

describe('Artificial Analysis release list discovery', () => {
  it('returns eligible release slugs AA gives an Intelligence Index', () => {
    const release = (slug: string, releaseDate: string, index: unknown) => ({
      slug,
      name: slug,
      releaseDate,
      intelligenceIndex: index,
      creator: { slug: 'lab', name: 'Lab' },
    });
    const payload = {
      currentRelease: release('model-current', '2026-12-18', 50),
      releases: [
        release('model-new', '2026-12-17', 33.2),
        release('model-unscored', '2026-12-17', null),
        release('model-undefined', '2026-12-17', '$undefined'),
        release('model-old', '2025-01-01', 20),
        release('model-current', '2026-12-18', 50),
      ],
    };
    // Escaped as in the Next.js flight stream.
    const html = `<script>self.__next_f.push([1,"${JSON.stringify(payload).replaceAll('"', '\\"')}"])</script>`;
    expect(extractArtificialAnalysisIndexedReleaseSlugs(html)).toEqual([
      'model-current',
      'model-new',
    ]);
    // Release entries are not profile rows.
    expect(extractArtificialAnalysisRscRows(html)).toEqual([]);
  });
});
