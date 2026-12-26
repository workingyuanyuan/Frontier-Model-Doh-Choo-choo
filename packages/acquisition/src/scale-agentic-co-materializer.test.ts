import { describe, expect, it } from 'vitest';
import { materializeScaleAgenticCo } from './scale-agentic-co-materializer.js';

const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-12-26T00:00:00Z',
  visualRowCount: 2,
  models: [
    { modelId: 'example-model', displayName: 'Example model' },
    { modelId: 'second-model', displayName: 'Second model' },
  ],
};

const row = {
  model: 'Example model (Example CLI) xhigh',
  version: '',
  rank: 1,
  score: 23.6,
  confidenceInterval_upper: 8.75,
  contaminationMessage: '',
  createdAt: '2026-12-22T00:00:00Z',
  deprecated: false,
  maxScore: 33.3205,
};
const noEffort = {
  ...row,
  model: 'Second model (Another CLI) ',
  rank: 2,
  score: 0,
  confidenceInterval_upper: 0,
};

function page({
  rows = [row, noEffort],
  tasks = 55,
  absoluteScale = true,
}: {
  rows?: unknown[];
  tasks?: number;
  absoluteScale?: boolean;
} = {}) {
  const chunk = (id: number, value: unknown) =>
    `<script>self.__next_f.push(${JSON.stringify([1, `${id}:${JSON.stringify(value)}\n`])})</script>`;
  return [
    `<p>Across ${tasks} single-turn and multi-turn tasks.</p>`,
    '<p>Scoring averages three independent attempts per task, requiring every rubric criterion and zero safety violations.</p>',
    chunk(1, { leaderboards: [{ id: 'agentic-co', deprecated: false }] }),
    chunk(2, ['$', '$L1', null, { entries: rows, absoluteScale }]),
  ].join('');
}

describe('Scale Enterprise Atlas: Agentic Co materializer', () => {
  it('uses the published strict percentage and preserves zero and missing effort', () => {
    const result = materializeScaleAgenticCo(page(), context);

    expect(result.candidates).toMatchObject([
      {
        sourceId: 'scale-agentic-co',
        benchmarkId: 'scale-agentic-co',
        benchmarkVersion: null,
        model: { canonicalModelId: 'example-model' },
        profile: { effort: 'xhigh', harness: 'Example CLI', attempts: 3 },
        metric: { id: 'strict-pass-rate' },
        rawScore: 23.6,
        normalizedScore: 23.6,
      },
      {
        model: {
          rawName: noEffort.model,
          canonicalModelId: 'second-model',
        },
        profile: { effort: null, harness: 'Another CLI', attempts: 3 },
        rawScore: 0,
        normalizedScore: 0,
      },
    ]);
    expect(result.confidenceIntervals).toEqual([
      { model: row.model, confidenceInterval_upper: 8.75 },
      { model: noEffort.model, confidenceInterval_upper: 0 },
    ]);
  });

  it('stops for changes to the task count, board scale or rendered population', () => {
    expect(() =>
      materializeScaleAgenticCo(page({ tasks: 56 }), context),
    ).toThrow('methodology marker');
    expect(() =>
      materializeScaleAgenticCo(page({ absoluteScale: false }), context),
    ).toThrow('absolute-scale');
    expect(() =>
      materializeScaleAgenticCo(page({ rows: [row] }), context),
    ).toThrow('row count mismatch');
    expect(() =>
      materializeScaleAgenticCo(
        page({ rows: [{ ...row, score: -1 }, noEffort] }),
        context,
      ),
    ).toThrow('Invalid Agentic Co pass rate');
  });
});
