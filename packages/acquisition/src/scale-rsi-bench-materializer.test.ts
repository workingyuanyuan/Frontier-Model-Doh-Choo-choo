import { describe, expect, it } from 'vitest';
import { materializeScaleRsiBench } from './scale-rsi-bench-materializer.js';

const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-12-08T00:00:00Z',
  visualRowCount: 1,
  models: [{ modelId: 'example-model', displayName: 'Example model' }],
};
const row = {
  model: 'Example model (example-cli) max',
  version: '',
  rank: 1,
  score: 29.7,
  confidenceInterval_upper: 1.9,
  contaminationMessage: '',
  createdAt: '2026-12-02T01:58:55.000Z',
  deprecated: false,
  maxScore: 32.5,
};
function page(options: { rows?: unknown[]; tasks?: number } = {}) {
  const chunk = (id: number, value: unknown) =>
    `<script>self.__next_f.push(${JSON.stringify([1, `${id}:${JSON.stringify(value)}\n`])})</script>`;
  return [
    `<p>RSI Bench measures how much frontier AI agents can improve on working baselines across ${options.tasks ?? 45} real LLM R&amp;D tasks.</p>`,
    chunk(1, { leaderboards: [{ id: 'rsi-bench', deprecated: false }] }),
    chunk(2, ['$', '$L1', null, { entries: options.rows ?? [row] }]),
  ].join('');
}

describe('Scale RSI Bench materializer', () => {
  it('splits harness and effort from the label and keeps the published score', () => {
    const result = materializeScaleRsiBench(page(), context);
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]).toMatchObject({
      id: 'scale-rsi-bench:rsi-bench:example-model-example-cli-max',
      sourceId: 'scale-rsi-bench',
      benchmarkId: 'rsi-bench',
      benchmarkVersion: null,
      sourceRole: 'ORGANIZER',
      normalizedScore: 29.7,
      model: {
        canonicalModelId: 'example-model',
        profileId: 'example-model-max',
      },
      profile: { effort: 'max', harness: 'example-cli', attempts: 3 },
    });
    expect(result.confidenceIntervals).toEqual([
      { model: row.model, confidenceInterval_upper: 1.9 },
    ]);
  });

  it('stops when the methodology, population or score scale changes', () => {
    expect(() =>
      materializeScaleRsiBench(page({ tasks: 50 }), context),
    ).toThrow('methodology marker');
    expect(() =>
      materializeScaleRsiBench(page(), { ...context, visualRowCount: 2 }),
    ).toThrow('row count mismatch');
    expect(() =>
      materializeScaleRsiBench(
        page({ rows: [{ ...row, score: -1.2 }] }),
        context,
      ),
    ).toThrow('scoring decision');
    expect(() =>
      materializeScaleRsiBench(page({ rows: [row, row] }), {
        ...context,
        visualRowCount: 2,
      }),
    ).toThrow('Duplicate');
  });
});
