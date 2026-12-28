import { describe, expect, it } from 'vitest';
import { materializeScaleAi4sciBench } from './scale-ai4sci-bench-materializer.js';

const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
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
  entry('Example model (example-cli) max', 20.4),
  entry('Example model (example-cli) high', 20.4),
  entry('Other model (Other CLI) xhigh', 9.6, 3),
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

describe('Scale AI4Sci-Bench materializer', () => {
  it('takes scores, effort and harness from the page labels', () => {
    const result = materializeScaleAi4sciBench(page(), context);
    expect(
      result.candidates.map((row) => ({
        id: row.id,
        rawName: row.model.rawName,
        profileId: row.model.profileId,
        effort: row.profile.effort,
        harness: row.profile.harness,
        score: row.normalizedScore,
      })),
    ).toEqual([
      {
        id: 'scale-ai4sci-bench:ai4sci-bench:example-model-example-cli-high',
        rawName: 'Example model (example-cli) high',
        profileId: 'example-model-high',
        effort: 'high',
        harness: 'example-cli',
        score: 20.4,
      },
      {
        id: 'scale-ai4sci-bench:ai4sci-bench:example-model-example-cli-max',
        rawName: 'Example model (example-cli) max',
        profileId: 'example-model-max',
        effort: 'max',
        harness: 'example-cli',
        score: 20.4,
      },
      {
        id: 'scale-ai4sci-bench:ai4sci-bench:other-model-other-cli-xhigh',
        rawName: 'Other model (Other CLI) xhigh',
        profileId: 'other-model-xhigh',
        effort: 'xhigh',
        harness: 'Other CLI',
        score: 9.6,
      },
    ]);
    expect(result.candidates[0]).toMatchObject({
      sourceRole: 'ORGANIZER',
      benchmarkVersion: null,
      profile: { attempts: 3 },
      evidenceIds: [context.evidenceId],
      provenance: {
        rawScore: { evidenceId: context.evidenceId, method: 'NEXT_RSC' },
        'profile.effort': { evidenceId: context.evidenceId },
      },
    });
  });

  it('keeps an unknown model unresolved', () => {
    const result = materializeScaleAi4sciBench(
      page({ rows: [entry('New model (example-cli) max', 30)] }),
      { ...context, visualRowCount: 1 },
    );
    expect(result.candidates[0]!.model).toEqual({
      rawName: 'New model (example-cli) max',
      canonicalModelId: null,
      profileId: null,
    });
  });

  it.each([
    'Other model',
    'Other model (Other CLI)',
    'Other model (max)',
    'Other model (Other CLI) turbo',
  ])(
    'stops on the label "%s", which lacks a harness or known effort',
    (label) => {
      expect(() =>
        materializeScaleAi4sciBench(
          page({ rows: [rows[0], rows[1], entry(label, 9.6, 3)] }),
          context,
        ),
      ).toThrow('does not name a harness and a known effort');
    },
  );

  it('stops when the rows or the methodology change', () => {
    expect(() =>
      materializeScaleAi4sciBench(page({ rows: rows.slice(0, 2) }), context),
    ).toThrow('row count mismatch');
    expect(() =>
      materializeScaleAi4sciBench(
        page({ rows: [rows[0], rows[0], rows[2]] }),
        context,
      ),
    ).toThrow('Duplicate');
    expect(() =>
      materializeScaleAi4sciBench(page({ tasks: 120 }), context),
    ).toThrow('methodology marker');
    expect(() =>
      materializeScaleAi4sciBench(
        page({
          rows: [rows[0], rows[1], entry('Other model (Other CLI) max', 120)],
        }),
        context,
      ),
    ).toThrow('outside 0-100');
    expect(() =>
      materializeScaleAi4sciBench(page({ variants: true }), context),
    ).toThrow('variants');
  });
});
