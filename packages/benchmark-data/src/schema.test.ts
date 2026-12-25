import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import sourcesConfig from '../../../data/mappings/sources.json';

import {
  BenchmarkDimensionMappingSchema,
  CandidateResultSchema,
  DIMENSION_IDS,
  DisplaySetSchema,
  OrderedDimensionScoresSchema,
  ProductEvidenceSchema,
  ProductVersionSchema,
  SourcesConfigSchema,
  buildFrontierSet,
  deterministicJson,
  isReleaseDateQualified,
  toProductEvidence,
  validateDisplaySet,
} from './index.js';

// One benchmark per five-dimension category plus a comparison-only entry.
const benchmarkMappings = {
  schemaVersion: 'benchmark-dimensions-v1',
  dimensions: [...DIMENSION_IDS],
  benchmarks: [
    ...(
      [
        ['livebench-reasoning', 'reasoning'],
        ['mmlu-pro', 'knowledge'],
        ['swe-bench', 'coding'],
        ['tau3-banking', 'agentic'],
        ['livebench-language', 'language'],
      ] as const
    ).map(([id, primaryDimension]) => ({
      id,
      primaryDimension,
      secondaryDimensions: [],
    })),
    {
      id: 'frontier-swe-v2',
      primaryDimension: 'coding',
      secondaryDimensions: [],
      comparisonOnly: true,
    },
  ],
};

const candidate = {
  schemaVersion: 'candidate-result-v1',
  id: 'terminal-bench:gpt-5-6-sol:max',
  sourceId: 'terminal-bench',
  sourceRole: 'ORGANIZER',
  benchmarkId: 'terminal-bench-2-1',
  benchmarkVersion: '2.1',
  model: {
    rawName: 'GPT-5.6 Sol (max)',
    canonicalModelId: 'openai-gpt-5-6-sol',
    profileId: 'openai-gpt-5-6-sol-max',
  },
  profile: {
    effort: 'max',
    thinking: null,
    tools: true,
    harness: 'terminus-2',
    contextWindowTokens: null,
    quantization: null,
    attempts: 1,
  },
  metric: {
    id: 'terminal-bench-score',
    name: 'Score',
    unit: 'percent',
    higherIsBetter: true,
  },
  rawScore: 85.8,
  normalizedScore: 85.8,
  acquisitionStatus: 'FULL',
  inclusion: 'INCLUDED',
  exclusionReason: null,
  sourceUrl: 'https://www.tbench.ai/leaderboard/terminal-bench/2.1',
  observedAt: '2026-07-16T00:00:00.000Z',
  sourcePublishedAt: '2026-07-11T00:00:00.000Z',
  evidenceIds: [
    'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  ],
  provenance: {
    rawScore: {
      evidenceId:
        'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      method: 'EMBEDDED_JSON',
      locator: '$.leaderboard[0].score',
    },
  },
} as const;

describe('CandidateResultSchema', () => {
  it('rejects a result without an exact numeric score', () => {
    expect(() =>
      CandidateResultSchema.parse({ ...candidate, rawScore: null }),
    ).toThrow();
  });

  it('requires an exclusion reason when a row is excluded', () => {
    expect(() =>
      CandidateResultSchema.parse({
        ...candidate,
        inclusion: 'EXCLUDED',
        exclusionReason: null,
      }),
    ).toThrow('exclusionReason');
  });
});

describe('ProductEvidenceSchema', () => {
  it('collapses field provenance to one strict score provenance record', () => {
    const evidence = toProductEvidence(CandidateResultSchema.parse(candidate));

    expect(evidence.provenance).toEqual({
      sourceUrl: candidate.sourceUrl,
      locator: candidate.provenance.rawScore.locator,
      method: candidate.provenance.rawScore.method,
      retrievedAt: candidate.observedAt,
      evidenceId: candidate.provenance.rawScore.evidenceId,
    });
  });

  it('requires every score provenance field', () => {
    const evidence = toProductEvidence(CandidateResultSchema.parse(candidate));
    for (const field of Object.keys(evidence.provenance))
      expect(() =>
        ProductEvidenceSchema.parse({
          ...evidence,
          provenance: { ...evidence.provenance, [field]: undefined },
        }),
      ).toThrow(field);
  });
});

describe('ProductVersionSchema', () => {
  it('accepts any ordered subset of active dimensions, including an empty custom selection', () => {
    expect(OrderedDimensionScoresSchema.parse([])).toEqual([]);
    const row = (dimension: 'reasoning' | 'comprehension' | 'language') => ({
      dimension,
      score: 75,
      componentCount: 1,
    });
    expect(
      OrderedDimensionScoresSchema.parse([
        row('reasoning'),
        row('comprehension'),
        row('language'),
      ]),
    ).toHaveLength(3);
    expect(() =>
      OrderedDimensionScoresSchema.parse([
        row('language'),
        row('comprehension'),
      ]),
    ).toThrow();
    expect(() =>
      OrderedDimensionScoresSchema.parse([
        row('comprehension'),
        row('comprehension'),
      ]),
    ).toThrow();
  });

  it('rejects a leaderboard row with a field the product does not have', () => {
    const entry =
      ProductVersionSchema.shape.presets.element.shape.leaderboard.element;
    const row = {
      modelId: 'openai-gpt-5-6-sol',
      profileId: 'openai-gpt-5-6-sol-max',
      rank: 1,
      overallScore: 85.8,
      dimensions: [],
      evidenceResultIds: [],
    };
    expect(entry.parse(row)).toEqual(row);
    expect(() => entry.parse({ ...row, status: 'ESTIMATED' })).toThrow();
  });
});

describe('deterministicJson', () => {
  it('serializes object keys deterministically without changing array order', () => {
    expect(
      deterministicJson({
        z: 1,
        nested: { b: 2, a: 1 },
        list: [{ d: 4, c: 3 }, 2],
      }),
    ).toBe('{"list":[{"c":3,"d":4},2],"nested":{"a":1,"b":2},"z":1}\n');
  });
});

describe('SourcesConfigSchema', () => {
  it('validates the committed sources.json whitelist', () => {
    const parsed = SourcesConfigSchema.parse(sourcesConfig);
    expect(new Set(parsed.whitelist).size).toBe(parsed.whitelist.length);
    for (const sourceId of parsed.whitelist)
      expect(
        existsSync(
          new URL(
            `../../../data/sources/${sourceId}/manifest.json`,
            import.meta.url,
          ),
        ),
      ).toBe(true);
  });

  it('rejects an empty whitelist or invalid source slug', () => {
    expect(() =>
      SourcesConfigSchema.parse({
        schemaVersion: 'sources-config-v1',
        whitelist: [],
      }),
    ).toThrow();

    expect(() =>
      SourcesConfigSchema.parse({
        schemaVersion: 'sources-config-v1',
        whitelist: ['INVALID_SLUG!'],
      }),
    ).toThrow();
  });
});

describe('DisplaySetSchema and validateDisplaySet', () => {
  const mapping = () =>
    BenchmarkDimensionMappingSchema.parse(benchmarkMappings);
  // One benchmark per primary dimension, so the full-coverage rule passes and
  // each test below fails for the single reason it is about.
  const allDimensionIds = [
    'livebench-reasoning',
    'mmlu-pro',
    'swe-bench',
    'tau3-banking',
    'livebench-language',
  ];
  const preset = (overrides: Record<string, unknown> = {}) => ({
    id: 'sample-preset',
    targetModelCount: 4,
    family: 'aa-frontier' as const,
    benchmarkIds: allDimensionIds,
    ...overrides,
  });
  const displaySet = (overrides: Record<string, unknown> = {}) => ({
    schemaVersion: 'display-set-v2',
    defaultPresetId: 'sample-preset',
    presets: [preset()],
    ...overrides,
  });

  it('rejects comparison-only benchmarks in every preset', () => {
    expect(() =>
      validateDisplaySet(
        DisplaySetSchema.parse(
          displaySet({
            presets: [
              preset({
                benchmarkIds: [...allDimensionIds, 'frontier-swe-v2'],
              }),
            ],
          }),
        ),
        mapping(),
      ),
    ).toThrow('comparison-only benchmark');
  });

  it('rejects an empty benchmark list, an invalid slug, or no presets', () => {
    expect(() =>
      DisplaySetSchema.parse(
        displaySet({ presets: [preset({ benchmarkIds: [] })] }),
      ),
    ).toThrow();
    expect(() =>
      DisplaySetSchema.parse(
        displaySet({
          presets: [preset({ benchmarkIds: ['NOT_A_VALID_SLUG!'] })],
        }),
      ),
    ).toThrow();
    expect(() => DisplaySetSchema.parse(displaySet({ presets: [] }))).toThrow();
  });

  it('throws an explicit error identifying unknown benchmark IDs', () => {
    expect(() =>
      validateDisplaySet(
        DisplaySetSchema.parse(
          displaySet({
            presets: [
              preset({
                benchmarkIds: [
                  ...allDimensionIds,
                  'non-existent-bench-foo',
                  'another-missing-bench-bar',
                ],
              }),
            ],
          }),
        ),
        mapping(),
      ),
    ).toThrowError(
      'Display set preset sample-preset contains unknown benchmark IDs: non-existent-bench-foo, another-missing-bench-bar',
    );
  });

  it('rejects a preset that leaves a dimension with no primary benchmark', () => {
    // Ruling D-N10-3: a preset is the scoring basis, so one that cannot fill
    // every dimension would publish an Overall Score nobody can reach.
    expect(() =>
      validateDisplaySet(
        DisplaySetSchema.parse(
          displaySet({
            presets: [
              preset({
                benchmarkIds: allDimensionIds.filter(
                  (id) => id !== 'livebench-language',
                ),
              }),
            ],
          }),
        ),
        mapping(),
      ),
    ).toThrowError(
      'Display set preset sample-preset leaves dimensions with no benchmark: language',
    );
  });

  it('rejects duplicate preset ids, repeated benchmarks, and a dangling default', () => {
    expect(() =>
      validateDisplaySet(
        DisplaySetSchema.parse(displaySet({ presets: [preset(), preset()] })),
        mapping(),
      ),
    ).toThrowError('Display set has duplicate preset id: sample-preset');

    expect(() =>
      validateDisplaySet(
        DisplaySetSchema.parse(
          displaySet({
            presets: [
              preset({ benchmarkIds: [...allDimensionIds, 'mmlu-pro'] }),
            ],
          }),
        ),
        mapping(),
      ),
    ).toThrowError(
      'Display set preset sample-preset repeats benchmark IDs: mmlu-pro',
    );

    expect(() =>
      validateDisplaySet(
        DisplaySetSchema.parse(displaySet({ defaultPresetId: 'not-a-preset' })),
        mapping(),
      ),
    ).toThrowError(
      'Display set defaultPresetId not-a-preset is not one of its presets',
    );
  });
});

describe('model qualification', () => {
  it.each([
    ['2025-07-16', 12, true],
    ['2025-07-15', 12, false],
    ['2026-01-01', 6, false],
    ['2026-02-01', 6, true],
  ])(
    'qualifies a %s release within %i months of 2026-07-16: %s',
    (releaseDate, windowMonths, expected) => {
      expect(
        isReleaseDateQualified(
          releaseDate,
          '2026-07-16T14:00:00.000Z',
          windowMonths,
        ),
      ).toBe(expected);
    },
  );

  it('records why each model is in the frontier', () => {
    const model = {
      providerId: 'provider',
      displayName: 'Model',
      pricing: [],
      profilePricing: {},
    };
    const frontier = buildFrontierSet({
      catalog: {
        schemaVersion: 'model-catalog-v1',
        models: [
          { ...model, modelId: 'dated', releaseDate: '2026-01-01' },
          { ...model, modelId: 'undated', releaseDate: null },
        ],
      },
      manualModels: [{ modelId: 'manual', reason: 'Early preview' }],
      referenceDate: '2026-07-16T14:00:00.000Z',
    });
    expect(
      frontier.map(({ modelId, reasons }) => [modelId, reasons.join()]),
    ).toEqual([
      ['dated', expect.stringContaining('12 month')],
      ['manual', 'Early preview'],
      ['undated', expect.stringContaining('no known release date')],
    ]);
  });
});
