import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';

import { type ModelIdentity } from './materializer-utils.js';

import {
  ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS,
  compareArtificialAnalysisApi,
  extractArtificialAnalysisLeaderboardRows,
  extractArtificialAnalysisRscRows,
  extractArtificialAnalysisVariantSlugs,
  extractArtificialAnalysisVersionMetadata,
  isArtificialAnalysisValuePresent,
  materializeArtificialAnalysisRsc,
  retainArtificialAnalysisBriefcaseRows,
  retainArtificialAnalysisCritptRows,
  retainArtificialAnalysisSnapshotRows,
  artificialAnalysisRetentionReport,
  artificialAnalysisIdentity,
  capturedPageReferences,
  currentArtificialAnalysisCapture,
  excludedRunModeReason,
  readCapturedPageReferences,
  previousArtificialAnalysisProfileSlugs,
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

  it.each([
    ['mka', 'mkaClimbWsr'],
    ['terminalbench-4-1', 'terminalBench41'],
  ])(
    'takes the effort field on %s only when the display name states no tier',
    (page, field) => {
      const effort = { slug: 'high', label: 'high', level: 40 };
      const result = materializeArtificialAnalysisRsc([
        {
          kind: 'evaluation',
          slug: page,
          sourceUrl: `https://artificialanalysis.ai/evaluations/${page}`,
          evidenceId,
          retrievedAt: '2026-11-30T00:00:00.000Z',
          rows: [
            {
              slug: 'plain',
              name: 'Synthetic Model',
              releaseDate: '2026-11-01',
              effort,
              [field]: 0.5,
            },
            {
              slug: 'non-reasoning',
              name: 'Synthetic Model (Non-reasoning, High)',
              releaseDate: '2026-11-01',
              effort,
              [field]: 0.3,
            },
            {
              slug: 'string-field',
              name: 'Synthetic Model (High)',
              releaseDate: '2026-11-01',
              effort: 'medium',
              [field]: 0.4,
            },
          ],
        },
      ]);
      expect(
        Object.fromEntries(
          result.candidates.map(({ model, profile }) => [
            model.rawName,
            profile.effort,
          ]),
        ),
      ).toEqual({
        'Synthetic Model': 'high',
        'Synthetic Model (Non-reasoning, High)': 'non-reasoning',
        'Synthetic Model (High)': 'high',
      });
    },
  );

  it('keeps Intelligence Index rows of two slugs sharing a bare name apart by their effort fields', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'artificial-analysis-intelligence-index',
        sourceUrl:
          'https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index',
        evidenceId,
        retrievedAt: '2026-11-30T00:00:00.000Z',
        rows: ['high', 'low'].map((effort) => ({
          slug: `synthetic-${effort}`,
          name: 'Synthetic Model',
          releaseDate: '2026-11-01',
          effort: { slug: effort, label: effort, level: 0 },
          intelligenceIndex: effort === 'high' ? 50 : 40,
        })),
      },
    ]);
    expect(
      result.candidates
        .filter(({ metric }) => metric.id === 'index-score')
        .map(({ id, profile, rawScore }) => [id, profile.effort, rawScore])
        .toSorted(),
    ).toEqual([
      [
        'artificial-analysis:synthetic-model--high:intelligence-index-unversioned',
        'high',
        50,
      ],
      [
        'artificial-analysis:synthetic-model--low:intelligence-index-unversioned',
        'low',
        40,
      ],
    ]);
  });

  it('gives every row of a slug the effort any page states for it', () => {
    const row = {
      slug: 'plain',
      name: 'Synthetic Model',
      releaseDate: '2026-11-01',
    };
    const pages = (detailEffort: unknown, scoreEffort = 'high') =>
      [
        {
          kind: 'evaluation' as const,
          slug: 'mka',
          sourceUrl: 'https://artificialanalysis.ai/evaluations/mka',
          evidenceId,
          retrievedAt: '2026-11-30T00:00:00.000Z',
          rows: [{ ...row, mkaClimbWsr: 0.5, effort: scoreEffort }],
        },
        {
          kind: 'model-detail' as const,
          slug: 'plain',
          sourceUrl: 'https://artificialanalysis.ai/models/plain',
          evidenceId,
          retrievedAt: '2026-11-30T00:00:00.000Z',
          rows: [
            {
              ...row,
              effort: detailEffort,
              intelligenceIndexCostPerTask: { cost: { total: 1 } },
            },
          ],
        },
      ] as const;
    const result = materializeArtificialAnalysisRsc([...pages(undefined)]);
    expect(
      [...result.candidates, ...result.costs].map(
        ({ profile }) => profile.effort,
      ),
    ).toEqual(['high', 'high']);
    expect(() =>
      materializeArtificialAnalysisRsc([...pages({ slug: 'low' })]),
    ).toThrow(
      'Artificial Analysis slug plain states conflicting efforts: high, low',
    );
    // `minimal` is `low`, and fields cannot conflict where every name states
    // the tier: the name decides those rows.
    expect(
      materializeArtificialAnalysisRsc([
        ...pages({ slug: 'minimal' }, 'low'),
      ]).candidates.map(({ profile }) => profile.effort),
    ).toEqual(['low']);
    const named = materializeArtificialAnalysisRsc(
      pages({ slug: 'low' }).map((page) => ({
        ...page,
        rows: page.rows.map((row) => ({
          ...row,
          name: 'Synthetic Model (Non-reasoning, High)',
        })),
      })),
    );
    expect(named.candidates.map(({ profile }) => profile.effort)).toEqual([
      'non-reasoning',
    ]);
    expect(named.activeProfileEfforts.get('plain')).toBe('non-reasoning');
    // A bare row takes the tier the slug's named row gets, not its raw field.
    const mixed = materializeArtificialAnalysisRsc(
      pages(undefined).map((page) =>
        page.kind === 'evaluation'
          ? {
              ...page,
              rows: page.rows.map((row) => ({
                ...row,
                name: 'Synthetic Model (Non-reasoning, High)',
              })),
            }
          : page,
      ),
    );
    expect(
      [...mixed.candidates, ...mixed.costs].map(
        ({ profile }) => profile.effort,
      ),
    ).toEqual(['non-reasoning', 'non-reasoning']);
    // Another build kept under the same slug (another release day) lends its
    // tier to nothing and does not contradict the current build.
    const builds = materializeArtificialAnalysisRsc([
      {
        ...pages(undefined)[1],
        rows: [{ ...row, releaseDate: '2026-11-01', intelligenceIndex: 50 }],
      },
      {
        ...pages(undefined)[0],
        rows: [{ ...row, releaseDate: '2026-04-01', effort: 'low' }],
      },
    ]);
    expect(
      builds.candidates
        .filter(({ metric }) => metric.id === 'index-score')
        .map(({ profile }) => profile.effort),
    ).toEqual([null]);
    // A contradiction on a profile that is not eligible does not stop the run.
    expect(
      materializeArtificialAnalysisRsc(
        pages({ slug: 'low' }).map((page) => ({
          ...page,
          rows: page.rows.map((row) => ({ ...row, deleted: true })),
        })),
      ).candidates,
    ).toEqual([]);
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
  it('preserves patch index releases and the published Briefcase version', () => {
    expect(
      extractArtificialAnalysisVersionMetadata(
        'Artificial Analysis Intelligence Index v4.3.2 includes AA-Briefcase v1.1 and GDPval-AA v2.1.',
      ),
    ).toEqual({
      intelligenceIndexVersion: 'v4.3.2',
      benchmarkVersions: { 'aa-briefcase': 'v1.1', 'gdpval-aa': 'v2.1' },
    });
  });

  it('keeps Terminal-Bench generations separate on v4.3 pages', () => {
    const metadata = extractArtificialAnalysisVersionMetadata(
      'Artificial Analysis Intelligence Index v4.3 includes Terminal-Bench v4.0. Legacy evaluation: Terminal-Bench v2.1.',
    );
    expect(metadata.benchmarkVersions['terminal-bench-2-1']).toBe('v2.1');
    expect(
      extractArtificialAnalysisVersionMetadata('Terminal-Bench v4.0')
        .benchmarkVersions['terminal-bench-2-1'],
    ).toBeUndefined();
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

  it('extracts the current index and directly published benchmark versions', () => {
    const metadata = extractArtificialAnalysisVersionMetadata(
      'Artificial Analysis Intelligence Index v4.2 includes GDPval-AA v2, Terminal-Bench v2.1, and AA-LCR v1.1.',
    );

    expect(metadata).toEqual({
      intelligenceIndexVersion: 'v4.2',
      benchmarkVersions: {
        'gdpval-aa': 'v2',
        'terminal-bench-2-1': 'v2.1',
        'aa-lcr': 'v1.1',
      },
    });
  });

  it('preserves older page versions and leaves unpublished versions unknown', () => {
    const metadata = extractArtificialAnalysisVersionMetadata(
      'Artificial Analysis Intelligence Index v4.1 includes GDPval-AA v2 and Terminal-Bench v2.1.',
    );

    expect(metadata).toEqual({
      intelligenceIndexVersion: 'v4.1',
      benchmarkVersions: {
        'gdpval-aa': 'v2',
        'terminal-bench-2-1': 'v2.1',
      },
    });
  });

  it('extracts model rows and treats $undefined as missing, not as a score', () => {
    const html =
      '<script>self.__next_f.push([1,"21:[{\\"model_creator_id\\":\\"creator\\",\\"slug\\":\\"model\\",\\"name\\":\\"Model (high)\\",\\"release_date\\":\\"2026-08-01\\",\\"deprecated\\":false,\\"gpqa\\":\\"$undefined\\",\\"hle\\":0.5,\\"omniscience_breakdown\\":{\\"total\\":{\\"accuracy\\":0.7}},\\"intelligenceIndexCostPerTask\\":{\\"cost\\":{\\"total\\":1.25}}}]")])</script>';
    const rows = extractArtificialAnalysisRscRows(html);

    expect(rows).toHaveLength(1);
    expect(rows[0]?.gpqa).toBe('$undefined');
    expect(isArtificialAnalysisValuePresent(rows[0]?.gpqa)).toBe(false);
    expect(isArtificialAnalysisValuePresent(rows[0]?.hle)).toBe(true);
    expect(rows[0]?.omniscience_breakdown).toEqual({
      total: { accuracy: 0.7 },
    });
  });

  it('parses initialModels rows from evaluation pages', () => {
    const html =
      '<script>self.__next_f.push([1,"21:[\\"$\\",\\"$L1\\",null,{\\"initialModels\\":[{\\"id\\":\\"row-id\\",\\"slug\\":\\"model\\",\\"name\\":\\"Model (max)\\",\\"releaseDate\\":\\"2026-08-01\\",\\"deprecated\\":false,\\"gpqa\\":0.9}]}]")])</script>';
    const rows = extractArtificialAnalysisRscRows(html);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      slug: 'model',
      name: 'Model (max)',
      gpqa: 0.9,
    });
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

  it('retains the selected detail variant when the catalog list omits it', () => {
    const html = JSON.stringify({
      currentModel: {
        slug: 'claude-sonnet-5-5-low',
        name: 'Claude Sonnet 5.5 (Low)',
        releaseDate: '2026-09-28',
        deprecated: false,
        lcr: 0.76,
      },
      initialModels: [
        {
          slug: 'claude-sonnet-5-5',
          name: 'Claude Sonnet 5.5 (Max)',
          releaseDate: '2026-09-28',
          deprecated: false,
          lcr: 0.82,
        },
      ],
    });
    const rows = extractArtificialAnalysisRscRows(html);
    expect(rows).toHaveLength(2);
    expect(
      rows.find((row) => row.slug === 'claude-sonnet-5-5-low'),
    ).toMatchObject({
      deprecated: false,
      lcr: 0.76,
    });
  });

  it('deduplicates a selected detail row also listed in initialModels', () => {
    const row = {
      slug: 'claude-sonnet-5-5-low',
      name: 'Claude Sonnet 5.5 (Low)',
      releaseDate: '2026-09-28',
      deprecated: false,
      lcr: 0.76,
    };
    const rows = extractArtificialAnalysisRscRows(
      JSON.stringify({ currentModel: row, initialModels: [row] }),
    );
    expect(rows).toHaveLength(1);
  });

  it('does not scan past a null currentModel into an unrelated object', () => {
    const rows = extractArtificialAnalysisRscRows(
      JSON.stringify({ currentModel: null, other: { slug: 'unrelated' } }),
    );
    expect(rows).toHaveLength(0);
  });
});

describe('Artificial Analysis API cross-validation', () => {
  it('reports overlapping value mismatches without treating different populations as errors', () => {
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
    expect(result.mismatches).toEqual([
      {
        key: 'same',
        field: 'gpqa',
        pageValue: 0.8,
        apiValue: 0.81,
      },
    ]);
    expect(result.pageOnlyRows).toEqual(['page-only']);
    expect(result.apiOnlyRows).toEqual(['api-only']);
  });

  it('counts API rounding as a precision difference, not a disagreement', () => {
    // The API rounds to three decimals while the page payload is full
    // precision. Without a tolerance this reports a difference on roughly two
    // thirds of all comparisons and buries real drift in the noise.
    const result = compareArtificialAnalysisApi(
      [
        { slug: 'rounded', name: 'Rounded', gpqa: 0.856565656565657 },
        { slug: 'exact', name: 'Exact', gpqa: 0.5 },
      ],
      {
        data: [
          { slug: 'rounded', evaluations: { gpqa: 0.857 } },
          { slug: 'exact', evaluations: { gpqa: 0.5 } },
        ],
      },
    );

    expect(result.comparedValues).toBe(2);
    expect(result.precisionDifferences).toBe(1);
    expect(result.mismatches).toEqual([]);
  });

  it('accepts the exact half-step rounding boundary despite float noise', () => {
    const result = compareArtificialAnalysisApi(
      [{ slug: 'boundary', name: 'Boundary', gpqa: 0.3125 }],
      { data: [{ slug: 'boundary', evaluations: { gpqa: 0.313 } }] },
    );

    expect(result.precisionDifferences).toBe(1);
    expect(result.mismatches).toEqual([]);
  });

  it('still reports a difference that exceeds the rounding tolerance', () => {
    const result = compareArtificialAnalysisApi(
      [{ slug: 'drifted', name: 'Drifted', gpqa: 0.8 }],
      { data: [{ slug: 'drifted', evaluations: { gpqa: 0.81 } }] },
    );

    expect(result.precisionDifferences).toBe(0);
    expect(result.mismatches).toHaveLength(1);
    expect(result.mismatches[0]).toMatchObject({ field: 'gpqa' });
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

  it.each([null, '$undefined', undefined])(
    'omits missing GDP.pdf All-pass %s even when a breakdown exists',
    (gdpPdfAllPass) => {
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
              gdpPdfAllPass,
              gdpPdfBreakdown: { allPass: 0.99 },
            },
          ],
        },
      ]);
      expect(result.activeRows).toBe(1);
      expect(
        result.candidates.map((candidate) => candidate.benchmarkId),
      ).toEqual(['gpqa-diamond']);
    },
  );

  it('credits the preferred GDP.pdf page and falls back to the detail page carrying All-pass', () => {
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

  it('reads current accuracy and Terminal-Bench aliases with exact provenance', () => {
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
            omniscience: 32.0333,
            omniscienceAccuracy: 0.4745,
            terminalBench21: 0.73408,
            terminalBench40: 0.257575,
          },
        ],
      },
    ]);
    const accuracy = result.candidates.find(
      (c) => c.benchmarkId === 'aa-omniscience' && c.inclusion === 'INCLUDED',
    );
    expect(accuracy).toMatchObject({ normalizedScore: 47.449999999999996 });
    expect(accuracy?.provenance.rawScore?.locator).toContain(
      'field=omniscienceAccuracy',
    );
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
            terminalBench40: 0.25,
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
    // 4.0 stays its own row; neither value is relabelled as the other.
    expect(
      result.candidates.filter((c) => c.benchmarkId === 'terminal-bench-4-0'),
    ).toMatchObject([{ rawScore: 0.25 }]);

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

  it('maps AA-CalendarBench pass^5 and reads nothing else from its page', () => {
    const base = {
      slug: 'grok-4-7-high',
      name: 'Grok 4.7 (high)',
      releaseDate: '2026-09-21',
      deprecated: false,
    };
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'grok-4-7-high',
        sourceUrl: 'https://artificialanalysis.ai/models/grok-4-7-high',
        evidenceId,
        retrievedAt: '2026-12-12T00:00:00.000Z',
        rows: [{ ...base, calendarbench: 0.5 }],
      },
      {
        // The evaluation page lists a generic score and breakdowns only.
        kind: 'evaluation',
        slug: 'aa-calendarbench',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/aa-calendarbench',
        evidenceId,
        retrievedAt: '2026-12-12T00:00:00.000Z',
        rows: [
          {
            ...base,
            score: 0.25,
            meanScore: 0.75,
            hardFailRate: 0.125,
            std: 0.01,
            gpqa: 0.9,
          },
        ],
      },
    ]);
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]).toMatchObject({
      benchmarkId: 'aa-calendarbench',
      rawScore: 0.5,
      normalizedScore: 50,
      benchmarkVersion: null,
      sourceRole: 'INDEPENDENT',
      metric: { id: 'pass-hat-5', name: 'pass^5', unit: 'percent' },
      profile: {
        harness: 'Artificial Analysis Stirrup',
        attempts: 5,
        tools: true,
      },
      inclusion: 'INCLUDED',
    });
    expect(result.candidates[0]?.provenance.rawScore?.locator).toContain(
      'field=calendarbench',
    );
  });

  it('maps ATLAS-Finance-AA Pass Rate and reports page rows without it', () => {
    const base = {
      slug: 'grok-4-7',
      name: 'Grok 4.7 (Xhigh)',
      releaseDate: '2026-09-21',
      deprecated: false,
    };
    const onlyListed = {
      slug: 'muse-wonder',
      name: 'Muse Wonder (Max)',
      releaseDate: '2026-10-12',
      deprecated: false,
    };
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'model-detail',
        slug: 'grok-4-7',
        sourceUrl: 'https://artificialanalysis.ai/models/grok-4-7',
        evidenceId,
        retrievedAt: '2026-12-15T00:00:00.000Z',
        rows: [{ ...base, atlasFinance: 0.25 }],
      },
      {
        // The evaluation page lists a generic score and the rubric score.
        kind: 'evaluation',
        slug: 'atlas-finance-aa',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/atlas-finance-aa',
        evidenceId,
        retrievedAt: '2026-12-15T00:00:00.000Z',
        rows: [
          { ...base, score: 0.25, rubricScore: 0.75, gpqa: 0.9 },
          { ...onlyListed, score: 0.125, rubricScore: 0.5 },
        ],
      },
    ]);
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]).toMatchObject({
      benchmarkId: 'atlas-finance-aa',
      rawScore: 0.25,
      normalizedScore: 25,
      benchmarkVersion: null,
      sourceRole: 'INDEPENDENT',
      metric: { id: 'pass-rate', name: 'Pass rate', unit: 'percent' },
      profile: {
        harness: 'Artificial Analysis Stirrup',
        attempts: 3,
        tools: true,
      },
      inclusion: 'INCLUDED',
    });
    expect(result.candidates[0]?.provenance.rawScore?.locator).toContain(
      'field=atlasFinance',
    );
    expect(result.validationReport).toContain(
      'rows with a Pass Rate `score`: 2; equal to the candidate value: 1; without a candidate or with a different value: `muse-wonder`.',
    );
  });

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

  it('does not invent a version when a synthetic page has no version metadata', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'models',
        slug: 'models',
        sourceUrl: 'https://artificialanalysis.ai/models',
        evidenceId,
        retrievedAt: '2026-09-05T00:00:00.000Z',
        rows: [
          {
            slug: 'unknown-model',
            name: 'Unknown Model (max)',
            release_date: '2026-09-03',
            deprecated: false,
            intelligenceIndex: 20,
            intelligenceIndexCostPerTask: { cost: { total: 1 } },
            gdpvalNormalized: 0.5,
          },
        ],
      },
    ]);

    expect(
      result.candidates.find(
        ({ benchmarkId }) =>
          benchmarkId === 'artificial-analysis-intelligence-index',
      ),
    ).toMatchObject({
      id: 'artificial-analysis:unknown-model-max:intelligence-index-unversioned',
      benchmarkVersion: null,
    });
    expect(
      result.candidates.find(({ benchmarkId }) => benchmarkId === 'gdpval-aa'),
    ).toMatchObject({ benchmarkVersion: null });
    expect(
      result.costs.find(({ costType }) => costType === 'MEASURED_TASK'),
    ).toMatchObject({ benchmarkVersion: null });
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

  it('restores the excluded Index and falls back to the page carrying GDPval', () => {
    const model = {
      slug: 'gpt-5-6-sol',
      name: 'GPT-5.6 Sol (max)',
      releaseDate: '2026-08-01',
      deprecated: false,
      gpqa: 0.9,
      intelligenceIndex: 60.9,
      gdpvalNormalized: 0.55,
    };
    const result = materializeArtificialAnalysisRsc([
      page('models', 'models', `sha256:${'a'.repeat(64)}`, [model]),
      page('evaluation', 'gdpval-aa', `sha256:${'b'.repeat(64)}`, [
        {
          ...model,
          gdpvalNormalized: null,
          gdpval: 1234.5,
        },
      ]),
    ]);

    const index = result.candidates.filter(
      ({ benchmarkId }) =>
        benchmarkId === 'artificial-analysis-intelligence-index',
    );
    expect(index).toHaveLength(1);
    expect(index[0]).toMatchObject({
      rawScore: 60.9,
      inclusion: 'EXCLUDED',
      exclusionReason:
        'External composite is used for frontier selection and display only; including it would double-count constituent benchmarks.',
      sourceUrl: 'https://artificialanalysis.ai/models',
      evidenceIds: [`sha256:${'a'.repeat(64)}`],
    });

    const gdpval = result.candidates.find(
      ({ benchmarkId }) => benchmarkId === 'gdpval-aa',
    );
    expect(gdpval).toMatchObject({
      rawScore: 0.55,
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

describe('Artificial Analysis provenance URLs', () => {
  const detailPage = (slug: string, rows: Record<string, unknown>[]) => ({
    kind: 'model-detail' as const,
    slug,
    sourceUrl: `https://artificialanalysis.ai/models/${slug}`,
    evidenceId: `sha256:${'c'.repeat(64)}`,
    retrievedAt: '2026-08-17T00:00:00.000Z',
    versionMetadata: {
      intelligenceIndexVersion: 'v4.1',
      benchmarkVersions: {},
    },
    rows,
  });

  it('points a row at its own model page, not the detail page it was parsed from', () => {
    // A /models/<slug> payload carries the whole catalog. Attributing every row
    // to the alphabetically-first detail page sent 202 rows across 11 models to
    // https://artificialanalysis.ai/models/a-x-k2.
    const result = materializeArtificialAnalysisRsc([
      detailPage('a-x-k2', [
        {
          slug: 'a-x-k2',
          name: 'A.X K2',
          release_date: '2026-08-01',
          deprecated: false,
          gpqa: 0.5,
        },
        {
          slug: 'claude-opus-5-high',
          name: 'Claude Opus 5 (High)',
          release_date: '2026-08-01',
          deprecated: false,
          gpqa: 0.9,
        },
      ]),
    ]);

    const foreign = result.candidates.find(
      ({ model }) => model.rawName === 'Claude Opus 5 (High)',
    );
    const own = result.candidates.find(
      ({ model }) => model.rawName === 'A.X K2',
    );
    expect(foreign?.sourceUrl).toBe(
      'https://artificialanalysis.ai/models/claude-opus-5-high',
    );
    expect(own?.sourceUrl).toBe('https://artificialanalysis.ai/models/a-x-k2');
  });
});

describe('Artificial Analysis superseded builds', () => {
  it('retains same-release efforts whose AA row dates differ', () => {
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'gpqa-diamond',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/gpqa-diamond',
        evidenceId,
        retrievedAt: '2026-09-23T00:00:00.000Z',
        rows: [
          {
            slug: 'claude-opus-5-5',
            name: 'Claude Opus 5.5 (Adaptive Reasoning, Max Effort, Default Fallback)',
            releaseDate: '2026-09-22',
            deprecated: false,
            gpqa: 0.9,
          },
          {
            slug: 'claude-opus-5-5-xhigh',
            name: 'Claude Opus 5.5 (Adaptive Reasoning, Xhigh Effort, Default Fallback)',
            releaseDate: '2026-09-17',
            deprecated: false,
            gpqa: 0.8,
          },
        ],
      },
    ]);
    expect(
      result.candidates
        .filter((x) => x.benchmarkId === 'gpqa-diamond')
        .map((x) => x.profile.effort)
        .sort(),
    ).toEqual(['max', 'xhigh']);
  });
  it('keeps only the newest release_date for a model', () => {
    // AA lists the April build beside the current one and the display names do
    // not always say which is which, so the row's own release_date decides.
    // Both names resolve to deepseek-deepseek-v4-pro, so without this filter
    // the April scores would land under the current model's identity.
    const result = materializeArtificialAnalysisRsc([
      {
        kind: 'evaluation',
        slug: 'omniscience',
        sourceUrl: 'https://artificialanalysis.ai/evaluations/omniscience',
        evidenceId: `sha256:${'d'.repeat(64)}`,
        retrievedAt: '2026-08-18T00:00:00.000Z',
        versionMetadata: {
          intelligenceIndexVersion: 'v4.1',
          benchmarkVersions: {},
        },
        rows: [
          {
            slug: 'deepseek-v4-pro-0424',
            name: 'DeepSeek V4 Pro (Reasoning, Max Effort)',
            release_date: '2026-04-24',
            deprecated: false,
            gpqa: 0.1,
          },
          {
            slug: 'deepseek-v4-pro',
            name: 'DeepSeek V4 Pro 0813 (Reasoning, Max Effort)',
            release_date: '2026-08-13',
            deprecated: false,
            gpqa: 0.9,
          },
        ],
      },
    ]);

    const scores = result.candidates
      .filter(({ benchmarkId }) => benchmarkId === 'gpqa-diamond')
      .map(({ rawScore }) => rawScore);
    expect(scores).toEqual([0.9]);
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

  it('reads the v5 version labels the page publishes and leaves HLE-Diamond unversioned', () => {
    const { benchmarkVersions } =
      extractArtificialAnalysisVersionMetadata(html);
    expect(benchmarkVersions).toMatchObject({
      'terminal-bench-science': 'v0.1',
      'critpt-v2': 'v2',
    });
    expect(benchmarkVersions).not.toHaveProperty('hle-diamond');
  });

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

  it('reports the integrated v5 evaluations in the validation report', () => {
    expect(result.validationReport).toContain(
      `| \`critpt-v2\` | \`critptAgentic\` | \`critpt-v2\` | ${result.activeRows} |`,
    );
    expect(result.validationReport).toContain(
      'Not integrated: AutomationBench-AA',
    );
  });

  it('versions CritPt v2 only from a v2-family label', () => {
    expect(
      extractArtificialAnalysisVersionMetadata(
        'CritPt v1 results. Terminal-Bench-Science 0.1.0 dataset.',
      ).benchmarkVersions,
    ).toEqual({});
  });
});

describe('AA-Briefcase retention', () => {
  const today = '2026-11-14T00:00:00.000Z';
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
  const elo = { overall: { elo: 1500, lower95ci: 1490, upper95ci: 1510 } };
  const capture = materializeArtificialAnalysisRsc([
    page('evaluation', 'aa-briefcase', [
      {
        slug: 'gpt-6-sol',
        name: 'GPT-6 Sol (Max)',
        releaseDate: '2026-09-22',
        briefcaseBreakdown: { elo: 1500, rubricPassRate: 0.5 },
      },
    ]),
    page('model-detail', 'gpt-6-sol-low', [
      {
        slug: 'gpt-6-sol-low',
        name: 'GPT-6 Sol (Low)',
        releaseDate: '2026-09-22',
        intelligenceIndex: 40,
        briefcaseBreakdown: elo,
      },
      {
        slug: 'gpt-6-sol-medium',
        name: 'GPT-6 Sol (Medium)',
        releaseDate: '2026-09-22',
        deleted: true,
        intelligenceIndex: 41,
        briefcaseBreakdown: elo,
      },
    ]),
  ]);
  const current = capture.candidates.find(
    ({ id }) => id === 'artificial-analysis:aa-briefcase:gpt-6-sol',
  )!;
  const previous = (slug: string, rawScore: number) =>
    CandidateResultSchema.parse({
      ...current,
      id: `artificial-analysis:aa-briefcase:${slug}`,
      model: { ...current.model, rawName: slug, canonicalModelId: null },
      rawScore,
      normalizedScore: rawScore * 100,
      observedAt: '2026-11-13T00:00:00.000Z',
      evidenceIds: [`sha256:${'b'.repeat(64)}`],
    });

  // Synthetic resolvers, so these tests never depend on models.json.
  const keepIdentity = ({ model, profile }: CandidateResult) => ({
    ...model,
    effort: profile.effort,
  });
  const catalog =
    (identities: Record<string, ModelIdentity>) =>
    ({ model, profile }: CandidateResult) => ({
      ...(identities[model.rawName] ?? {
        canonicalModelId: null,
        profileId: null,
      }),
      effort: profile.effort,
    });

  it('emits no rubric row from an Elo-only detail payload and lists only eligible profiles', () => {
    expect(
      capture.candidates
        .filter(({ benchmarkId }) => benchmarkId === 'aa-briefcase')
        .map(({ id }) => id),
    ).toEqual(['artificial-analysis:aa-briefcase:gpt-6-sol']);
    expect(capture.activeProfileKeys).toEqual(['gpt-6-sol', 'gpt-6-sol-low']);
  });

  it('keeps an unexposed rubric row of a still-listed profile unchanged and lets current values win', () => {
    const stale = previous('gpt-6-sol', 0.4);
    const low = previous('gpt-6-sol-low', 0.3);
    const deleted = previous('gpt-6-sol-medium', 0.35);
    const unlisted = previous('gone-model', 0.2);
    const result = retainArtificialAnalysisBriefcaseRows(
      capture.candidates,
      [stale, low, deleted, unlisted],
      capture.activeProfileKeys,
      keepIdentity,
    );
    expect(result.retained).toEqual([low]);
    expect(result.candidates.find(({ id }) => id === stale.id)?.rawScore).toBe(
      0.5,
    );
    expect(result.candidates).toHaveLength(capture.candidates.length + 1);
  });

  it('does not retain a row whose canonical model and effort a current rubric row already covers', () => {
    const covered = CandidateResultSchema.parse({
      ...current,
      model: { ...current.model, canonicalModelId: 'model-a' },
    });
    const renamed = CandidateResultSchema.parse({
      ...previous('gpt-6-sol-low', 0.3),
      model: { ...covered.model },
      profile: { ...covered.profile },
    });
    expect(
      retainArtificialAnalysisBriefcaseRows(
        [covered],
        [renamed],
        capture.activeProfileKeys,
        keepIdentity,
      ).retained,
    ).toEqual([]);
  });

  it('does not retain a null-effort renamed slug whose resolved profile a current row covers', () => {
    const covered = CandidateResultSchema.parse({
      ...current,
      model: {
        ...current.model,
        canonicalModelId: 'model-b',
        profileId: 'model-b-default',
      },
      profile: { ...current.profile, effort: null },
    });
    const renamed = CandidateResultSchema.parse({
      ...previous('gpt-6-sol-low', 0.3),
      model: { ...covered.model, rawName: 'old slug' },
      profile: { ...covered.profile },
    });
    expect(
      retainArtificialAnalysisBriefcaseRows(
        [covered],
        [renamed],
        capture.activeProfileKeys,
        keepIdentity,
      ).retained,
    ).toEqual([]);
  });

  it('re-resolves a retained row against the current catalog and keeps its score and Evidence', () => {
    const low = previous('gpt-6-sol-low', 0.3);
    const result = retainArtificialAnalysisBriefcaseRows(
      capture.candidates,
      [low],
      capture.activeProfileKeys,
      catalog({
        'gpt-6-sol-low': {
          canonicalModelId: 'model-c',
          profileId: 'model-c-low',
        },
      }),
    );
    expect(result.retained).toEqual([
      {
        ...low,
        model: {
          ...low.model,
          canonicalModelId: 'model-c',
          profileId: 'model-c-low',
        },
      },
    ]);
    expect(result.reresolved).toEqual([
      `${low.id}: unresolved -> model-c, profile ${low.model.profileId ?? 'null'} -> model-c-low`,
    ]);
  });

  it('gives a stored null-effort row the effort its slug states today, so a current row of that profile covers it', () => {
    const covered = CandidateResultSchema.parse({
      ...current,
      model: {
        ...current.model,
        canonicalModelId: 'model-e',
        profileId: 'model-e-high',
      },
      profile: { ...current.profile, effort: 'high' },
    });
    const stale = CandidateResultSchema.parse({
      ...previous('gpt-6-sol-low', 0.3),
      model: { rawName: 'Bare Name', canonicalModelId: null, profileId: null },
      profile: { ...current.profile, effort: null },
    });
    const resolve = (rawName: string, fieldEffort: string | null) => ({
      canonicalModelId: 'model-e',
      profileId: `model-e-${fieldEffort ?? 'none'}`,
    });
    const retain = (effort: string | null) =>
      retainArtificialAnalysisBriefcaseRows(
        [covered],
        [stale],
        capture.activeProfileKeys,
        artificialAnalysisIdentity(
          new Map([['gpt-6-sol-low', effort]]),
          resolve,
        ),
      ).retained;
    expect(retain('high')).toEqual([]);
    // A tier stored with the score stays, even if AA has relabelled the slug.
    const storedLow = CandidateResultSchema.parse({
      ...stale,
      profile: { ...stale.profile, effort: 'low' },
    });
    expect(
      retainArtificialAnalysisBriefcaseRows(
        [covered],
        [storedLow],
        capture.activeProfileKeys,
        artificialAnalysisIdentity(
          new Map([['gpt-6-sol-low', 'high']]),
          resolve,
        ),
      ).retained.map(({ model, profile }) => [model.profileId, profile.effort]),
    ).toEqual([['model-e-low', 'low']]);
    // A stored `minimal` is `low`, so the current `low` row covers it.
    expect(
      retainArtificialAnalysisBriefcaseRows(
        [
          CandidateResultSchema.parse({
            ...covered,
            profile: { ...covered.profile, effort: 'low' },
          }),
        ],
        [
          CandidateResultSchema.parse({
            ...stale,
            profile: { ...stale.profile, effort: 'minimal' },
          }),
        ],
        capture.activeProfileKeys,
        artificialAnalysisIdentity(new Map(), resolve),
      ).retained,
    ).toEqual([]);
    expect(retain('low')).toEqual([
      {
        ...stale,
        model: {
          ...stale.model,
          canonicalModelId: 'model-e',
          profileId: 'model-e-low',
        },
        profile: { ...stale.profile, effort: 'low' },
      },
    ]);
  });

  it('drops a retained row whose re-resolved model and effort a current rubric row covers', () => {
    const covered = CandidateResultSchema.parse({
      ...current,
      model: { ...current.model, canonicalModelId: 'model-d' },
    });
    const stale = CandidateResultSchema.parse({
      ...previous('gpt-6-sol-low', 0.3),
      profile: { ...covered.profile },
    });
    const result = retainArtificialAnalysisBriefcaseRows(
      [covered],
      [stale],
      capture.activeProfileKeys,
      catalog({
        'gpt-6-sol-low': { canonicalModelId: 'model-d', profileId: null },
      }),
    );
    expect(result.retained).toEqual([]);
    expect(result.reresolved).toEqual([]);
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

  it('keeps an unexposed row of a still-eligible profile unchanged and lets current values win', () => {
    const stale = previous('model-a-max', 0.5);
    const high = previous('model-a-high', 0.4);
    const unlisted = previous('gone-model', 0.3);
    const result = retainArtificialAnalysisCritptRows(
      capture.candidates,
      [stale, high, unlisted],
      capture.activeProfileKeys,
      keepIdentity,
    );
    expect(result.retained).toEqual([high]);
    expect(result.candidates.find(({ id }) => id === stale.id)?.rawScore).toBe(
      0.6,
    );
    expect(result.candidates).toHaveLength(capture.candidates.length + 1);
  });

  it('does not retain a row whose canonical model and effort a current CritPt row covers', () => {
    const covered = CandidateResultSchema.parse({
      ...current,
      model: { ...current.model, canonicalModelId: 'model-a' },
    });
    const renamed = CandidateResultSchema.parse({
      ...previous('model-a-high', 0.4),
      model: { ...covered.model },
      profile: { ...covered.profile },
    });
    expect(
      retainArtificialAnalysisCritptRows(
        [covered],
        [renamed],
        capture.activeProfileKeys,
        keepIdentity,
      ).retained,
    ).toEqual([]);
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

  it('extracts slugless leaderboard rows and leaves profile rows out', () => {
    const html = `<script>self.__next_f.push([1,"41:[\\"$\\",\\"$L75\\",null,{\\"models\\":[{\\"id\\":\\"u-1\\",\\"name\\":\\"Model A (Medium)\\",\\"rubricPassRate\\":0.6},{\\"slug\\":\\"model-a\\",\\"id\\":\\"u-2\\",\\"name\\":\\"Model A\\"}]}]"])</script>`;
    expect(extractArtificialAnalysisLeaderboardRows(html)).toEqual([
      { id: 'u-1', name: 'Model A (Medium)', rubricPassRate: 0.6 },
    ]);
  });

  it('fills a profile without a breakdown rubric from the row with the identical name', () => {
    const result = materialize(
      [
        profile('model-a-medium', 'Model A (Medium)', {
          briefcaseBreakdown: { elo: 1500 },
        }),
      ],
      [listed('Model A (Medium)', 0.62)],
    );
    expect(rubricRows(result)).toMatchObject([
      {
        id: 'artificial-analysis:aa-briefcase:model-a-medium',
        rawScore: 0.62,
        sourceUrl: briefcaseUrl,
        observedAt: today,
        profile: { effort: 'medium' },
      },
    ]);
  });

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

  it('keeps a profile rubric from any captured row and reports a disagreeing leaderboard value', () => {
    const result = materialize(
      [
        profile('model-a', 'Model A (High)', {
          briefcaseBreakdown: { rubricPassRate: 0.5 },
        }),
      ],
      [listed('Model A (High)', 0.55)],
      // The Briefcase page's own row for this profile lacks the rubric.
      [profile('model-a', 'Model A (High)', { briefcaseBreakdown: {} })],
    );
    expect(rubricRows(result).map(({ rawScore }) => rawScore)).toEqual([0.5]);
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

describe('Artificial Analysis captured page list', () => {
  const page = (
    kind: 'models' | 'evaluation' | 'model-detail',
    slug: string,
    evidenceId: string,
  ) => ({
    kind,
    slug,
    sourceUrl: `https://example.test/${slug}`,
    evidenceId,
    retrievedAt: '2026-01-01T00:00:00.000Z',
    rows: [],
  });

  it('round-trips reading order, including pages that share Evidence', () => {
    const pages = [
      page('models', 'models', 'sha256:m'),
      page('model-detail', 'z-high', 'sha256:z'),
      page('model-detail', 'z-low', 'sha256:z'),
      page('model-detail', 'a-variant', 'sha256:a'),
    ];
    const stored = JSON.parse(
      JSON.stringify({ capturedPages: capturedPageReferences(pages) }),
    ) as Record<string, unknown>;

    expect(readCapturedPageReferences(stored)).toEqual(
      pages.map(({ kind, slug, sourceUrl, evidenceId }) => ({
        kind,
        slug,
        sourceUrl,
        evidenceId,
      })),
    );
  });

  it('returns null when a snapshot predates the list and rejects malformed entries', () => {
    expect(readCapturedPageReferences({})).toBeNull();
    expect(() =>
      readCapturedPageReferences({ capturedPages: [{ kind: 'other' }] }),
    ).toThrow('Invalid capturedPages entry 0');
  });
});

describe('Artificial Analysis current capture', () => {
  const OLD = '2026-01-01T00:00:00.000Z';
  const NEW = '2026-01-02T00:00:00.000Z';
  const evidence = (
    id: string,
    path: string,
    retrievedAt: string,
    metadata: Record<string, unknown> = {},
  ) => ({
    schemaVersion: 'evidence-record-v1' as const,
    id,
    sourceId: 'artificial-analysis',
    requestUrl: `https://artificialanalysis.ai/${path}`,
    finalUrl: `https://artificialanalysis.ai/${path}`,
    retrievedAt,
    sha256: id,
    byteLength: 1,
    mediaType: 'text/html',
    method: 'NEXT_RSC' as const,
    artifactPath: `artifacts/sha256/${id}.html`,
    metadata,
  });
  const [firstEvaluation, secondEvaluation] =
    ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS;
  const summary = (records: ReturnType<typeof evidence>[]) =>
    currentArtificialAnalysisCapture(records, () => '').pages.map(
      ({ kind, slug, evidenceId }) => `${kind}:${slug}:${evidenceId}`,
    );

  it('ignores earlier captures and orders pages without a recorded list', () => {
    expect(
      summary([
        evidence('sha256:old', 'models/retired', OLD),
        evidence('sha256:b', 'models/b', NEW),
        evidence('sha256:e2', `evaluations/${secondEvaluation}`, NEW),
        evidence('sha256:a', 'models/a', NEW),
        evidence('sha256:e1', `evaluations/${firstEvaluation}`, NEW),
        evidence('sha256:m', 'models', NEW),
      ]),
    ).toEqual([
      'models:models:sha256:m',
      `evaluation:${firstEvaluation}:sha256:e1`,
      `evaluation:${secondEvaluation}:sha256:e2`,
      'model-detail:a:sha256:a',
      'model-detail:b:sha256:b',
    ]);
  });

  it('follows the recorded reading order and shared Evidence', () => {
    const capturedPages = [
      { kind: 'models', slug: 'models', evidenceId: 'sha256:m' },
      { kind: 'model-detail', slug: 'z-high', evidenceId: 'sha256:z' },
      { kind: 'model-detail', slug: 'z-low', evidenceId: 'sha256:z' },
      { kind: 'model-detail', slug: 'a-variant', evidenceId: 'sha256:a' },
    ].map((page) => ({
      ...page,
      sourceUrl: `https://artificialanalysis.ai/models/${page.slug}`,
    }));

    expect(
      summary([
        evidence('sha256:a', 'models/a-variant', NEW),
        evidence('sha256:m', 'models', NEW, { capturedPages }),
        evidence('sha256:z', 'models/z-low', NEW),
      ]),
    ).toEqual([
      'models:models:sha256:m',
      'model-detail:z-high:sha256:z',
      'model-detail:z-low:sha256:z',
      'model-detail:a-variant:sha256:a',
    ]);
  });

  it('rejects a recorded page whose Evidence is not in the current capture', () => {
    expect(() =>
      summary([
        evidence('sha256:m', 'models', NEW, {
          capturedPages: [
            {
              kind: 'model-detail',
              slug: 'gone',
              sourceUrl: 'https://artificialanalysis.ai/models/gone',
              evidenceId: 'sha256:missing',
            },
          ],
        }),
      ]),
    ).toThrow('outside the current capture');
  });

  it('pairs only the API response of the current capture', () => {
    const api = (id: string, retrievedAt: string) => ({
      ...evidence(id, 'api/v2/data/llms/models', retrievedAt),
      method: 'API_RESPONSE' as const,
    });
    const pages = [evidence('sha256:m', 'models', NEW)];
    expect(
      currentArtificialAnalysisCapture(
        [...pages, api('sha256:x', OLD)],
        () => '',
      ).apiRecord,
    ).toBeNull();
    expect(
      currentArtificialAnalysisCapture(
        [...pages, api('sha256:y', NEW)],
        () => '',
      ).apiRecord?.id,
    ).toBe('sha256:y');
  });
});

describe('Artificial Analysis previous profile slugs', () => {
  const withLocators = (...locators: string[]) =>
    ({
      provenance: Object.fromEntries(
        locators.map((locator, index) => [
          `field${index}`,
          { evidenceId, locator, method: 'NEXT_RSC' },
        ]),
      ),
    }) as unknown as CandidateResult;

  it('collects scored profile slugs from provenance and skips name keys', () => {
    expect(
      previousArtificialAnalysisProfileSlugs([
        withLocators(
          'model slug=model-b; field=gpqa',
          'leaderboard row id=1; name="Model A" matched exactly to model slug=model-a; field=rubricPassRate',
        ),
        withLocators('model slug=model-b; field=ifbench'),
        withLocators('model slug=Some Name; field=gpqa', 'page row 3'),
        withLocators(
          'model slug=unknown; field=gpqa',
          'model slug=0f8e2a4c-1b2d-4e6f-8a9b-0c1d2e3f4a5b; field=gpqa',
        ),
      ]),
    ).toEqual(['model-a', 'model-b']);
  });
});

describe('Artificial Analysis run modes that are not effort tiers', () => {
  it('excludes Persistent rows and leaves effort tiers alone', () => {
    expect(excludedRunModeReason('Model X (Persistent)')).toMatch(
      /not an effort tier/u,
    );
    expect(excludedRunModeReason('Model X (Adaptive, persistent)')).toMatch(
      /not an effort tier/u,
    );
    expect(excludedRunModeReason('Model X (Max)')).toBeNull();
    expect(excludedRunModeReason('Persistent Model X')).toBeNull();
  });

  it('keeps Persistent score and cost rows as EXCLUDED evidence', () => {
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
      expect(record.inclusion).toBe('EXCLUDED');
      expect(record.exclusionReason).toMatch(/not an effort tier/u);
    }
  });
});
