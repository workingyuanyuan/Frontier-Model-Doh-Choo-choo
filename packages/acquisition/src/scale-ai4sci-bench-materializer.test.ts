import { describe, expect, it } from 'vitest';
import { materializeScaleAi4sciBench } from './scale-ai4sci-bench-materializer.js';

const context = {
  pageEvidenceId: `sha256:${'a'.repeat(64)}`,
  chartEvidenceId: `sha256:${'b'.repeat(64)}`,
  observedAt: '2026-12-10T00:00:00Z',
  visualRowCount: 3,
  models: [
    { modelId: 'example-model', displayName: 'Example model' },
    { modelId: 'other-model', displayName: 'Other model' },
  ],
};
const entry = (model: string, score: number, rank = 1) => ({
  model,
  version: '',
  rank,
  score,
  confidenceInterval_upper: 4.2,
  contaminationMessage: '',
  createdAt: '2026-12-06T12:16:26.000Z',
  deprecated: false,
  maxScore: 30,
});
const rows = [
  entry('Example model', 20.4),
  entry('Example model', 20.4),
  entry('Other model', 9.6, 3),
];
const arms: [string, string, string, string][] = [
  ['Example model', 'high', 'example-cli', '20.4'],
  ['Example model', 'max', 'example-cli', '20.4'],
  ['Other model', 'xhigh', 'other-cli', '9.6'],
];
function page(
  options: { rows?: unknown[]; tasks?: number; variants?: boolean } = {},
) {
  const chunk = (id: number, value: unknown) =>
    `<script>self.__next_f.push(${JSON.stringify([1, `${id}:${JSON.stringify(value)}\n`])})</script>`;
  return [
    `<meta name="description" content="AI4Sci-Bench is a benchmark of ${options.tasks ?? 100} end-to-end scientific analysis tasks that tests..."/>`,
    chunk(1, { leaderboards: [{ id: 'ai4sci', deprecated: false }] }),
    chunk(2, [
      '$',
      '$L1',
      null,
      {
        entries: options.rows ?? rows,
        ...(options.variants ? { variants: [] } : {}),
      },
    ]),
  ].join('');
}
function chart(options: { arms?: typeof arms; tasks?: number } = {}) {
  return [
    '<svg>',
    `<text x="28" y="68">pass@1 on ${options.tasks ?? 100} tasks, three attempts per task, December 2026</text>`,
    ...(options.arms ?? arms).map(
      ([model, effort, harness, score], index) =>
        `<text x="78" y="${133 + 46 * index}.0" font-size="15">${model} <tspan font-weight="400">${effort}</tspan></text>` +
        `<text x="78" y="${150 + 46 * index}.0" font-size="12">${harness}</text>` +
        `<text x="592" y="${140 + 46 * index}.0" font-size="15">${score}%</text>`,
    ),
    '</svg>',
  ].join('\n');
}

describe('Scale AI4Sci-Bench materializer', () => {
  it('takes scores from the page and effort and harness from the chart', () => {
    const result = materializeScaleAi4sciBench(page(), chart(), context);
    expect(
      result.candidates.map((row) => ({
        id: row.id,
        canonicalModelId: row.model.canonicalModelId,
        profileId: row.model.profileId,
        effort: row.profile.effort,
        harness: row.profile.harness,
        score: row.normalizedScore,
        evidenceIds: row.evidenceIds,
      })),
    ).toEqual([
      {
        id: 'scale-ai4sci-bench:ai4sci-bench:example-model-high',
        canonicalModelId: 'example-model',
        profileId: 'example-model-high',
        effort: 'high',
        harness: 'example-cli',
        score: 20.4,
        evidenceIds: [context.pageEvidenceId, context.chartEvidenceId],
      },
      {
        id: 'scale-ai4sci-bench:ai4sci-bench:example-model-max',
        canonicalModelId: 'example-model',
        profileId: 'example-model-max',
        effort: 'max',
        harness: 'example-cli',
        score: 20.4,
        evidenceIds: [context.pageEvidenceId, context.chartEvidenceId],
      },
      {
        id: 'scale-ai4sci-bench:ai4sci-bench:other-model-xhigh',
        canonicalModelId: 'other-model',
        profileId: 'other-model-xhigh',
        effort: 'xhigh',
        harness: 'other-cli',
        score: 9.6,
        evidenceIds: [context.pageEvidenceId, context.chartEvidenceId],
      },
    ]);
    expect(result.candidates[0]).toMatchObject({
      sourceRole: 'ORGANIZER',
      benchmarkVersion: null,
      profile: { attempts: 3 },
      provenance: {
        rawScore: { evidenceId: context.pageEvidenceId, method: 'NEXT_RSC' },
        'profile.effort': { evidenceId: context.chartEvidenceId },
      },
    });
    expect(result.validationReport).toContain(
      'paired in listed order; the pairing preserves every published score either way (1)',
    );
  });

  it('joins on the score, not on the listed order, when scores differ', () => {
    const result = materializeScaleAi4sciBench(
      page({
        rows: [entry('Example model', 18.1), entry('Example model', 20.4)],
      }),
      chart({
        arms: [
          ['Example model', 'max', 'example-cli', '20.4'],
          ['Example model', 'high', 'example-cli', '18.1'],
        ],
      }),
      { ...context, visualRowCount: 2 },
    );
    expect(
      result.candidates.map((row) => [row.profile.effort, row.normalizedScore]),
    ).toEqual([
      ['high', 18.1],
      ['max', 20.4],
    ]);
  });

  it('stops when the page and chart disagree or the methodology changes', () => {
    expect(() =>
      materializeScaleAi4sciBench(page(), chart({ arms: arms.slice(0, 2) }), {
        ...context,
      }),
    ).toThrow('differ');
    expect(() =>
      materializeScaleAi4sciBench(
        page(),
        chart({
          arms: [arms[0]!, arms[1]!, ['Other model', 'xhigh', 'x', '9.7']],
        }),
        context,
      ),
    ).toThrow('has no chart arm');
    expect(() =>
      materializeScaleAi4sciBench(page({ tasks: 120 }), chart(), context),
    ).toThrow('methodology marker');
    expect(() =>
      materializeScaleAi4sciBench(page(), chart({ tasks: 120 }), context),
    ).toThrow('methodology marker');
    expect(() =>
      materializeScaleAi4sciBench(
        page({ rows: [rows[0], rows[1], entry('Other model', 120)] }),
        chart({ arms: [arms[0]!, arms[1]!, ['Other model', 'x', 'y', '120']] }),
        context,
      ),
    ).toThrow('not a known effort tier');
    expect(() =>
      materializeScaleAi4sciBench(
        page({ rows: [rows[0], rows[1], entry('Other model', 120)] }),
        chart({
          arms: [arms[0]!, arms[1]!, ['Other model', 'high', 'y', '120']],
        }),
        context,
      ),
    ).toThrow('outside 0-100');
    expect(() =>
      materializeScaleAi4sciBench(page({ variants: true }), chart(), context),
    ).toThrow('variants');
  });
});
