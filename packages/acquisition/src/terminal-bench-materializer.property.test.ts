// Regression properties for the Terminal-Bench materializer. Each property
// names the fix commit it guards; docs/testing/regression-properties.md maps
// every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { materializeTerminalBench } from './terminal-bench-materializer.js';

const row = (id: string, model: string, effort: string, successes: number) => ({
  id,
  rank: 1,
  status: 'display',
  updated_at: '2026-11-17T17:27:40.25888+00:00',
  metadata: {
    date: '2026-11-17',
    agent_display: { url: 'https://example.com/agent', label: 'Claude Code' },
    model_display: { url: `https://example.com/${id}`, label: model },
    model_org: { url: 'https://example.com', label: 'Org' },
    reasoning_effort: effort,
  },
  metrics: {
    accuracy: Math.round((successes / 330) * 10000) / 100,
    n_trials: 330,
    successes,
    pass_at_5: 0.5,
    accuracy_ci95_half_width: 3,
  },
});

const ROWS = [
  row('a', 'Opus 5.5', 'max', 165),
  row('b', 'Opus 5.5', 'high', 150),
  row('d', 'MiniMax M3', 'none', 25),
].map((r, index) => ({ ...r, rank: index + 1 }));

const DATA = JSON.stringify({
  leaderboard: {
    package: 'terminal-bench/terminal-bench',
    name: '4-1-0',
    title: 'Terminal-Bench 4.1',
    updated_at: '2026-12-12T05:30:27.410125+00:00',
    rank_by: [{ accessor: 'metrics.accuracy', direction: 'desc' }],
  },
  rows: ROWS,
});

const context = {
  evidenceId: `sha256:${'d'.repeat(64)}`,
  observedAt: '2026-12-13T00:00:00.000Z',
  visualModelCount: 2,
};

/** The query dehydrated with its data inline. */
const inlineQuery = `{"state":{"data":${DATA}}}`;
/** The query dehydrated as pending, its data promised as flight row `id`. */
const pendingQuery = (id: string) =>
  JSON.stringify({
    state: {
      data: '$undefined',
      dataUpdateCount: 0,
      status: 'pending',
      fetchStatus: 'fetching',
    },
    queryKey: ['leaderboard', 'terminal-bench/terminal-bench', '4-1-0'],
    queryHash: '["leaderboard","terminal-bench/terminal-bench","4-1-0"]',
    promise: `$@${id}`,
  });

/** Flight rows as a page streams them, cut into push chunks anywhere. */
const html = (rows: readonly string[], cuts: readonly number[]) => {
  const flight = rows.join('');
  const points = [
    ...new Set(cuts.map((cut) => cut % (flight.length + 1))),
  ].toSorted((a, b) => a - b);
  const chunks = [0, ...points].map((start, index) =>
    flight.slice(start, [...points, flight.length][index]),
  );
  return chunks
    .map(
      (chunk) =>
        `<script>self.__next_f.push([1,${JSON.stringify(chunk)}])</script>`,
    )
    .join('');
};

const hexId = fc.stringMatching(/^[0-9a-f]{1,3}$/u);
const unrelated = fc
  .tuple(hexId, fc.stringMatching(/^[a-z ]{0,12}$/u))
  .map(
    ([id, text]) =>
      `${id}:["$","div",null,${JSON.stringify({ children: text })}]\n`,
  );

describe('Terminal-Bench flight properties', () => {
  const reference = materializeTerminalBench(
    html([`1d:["$","$L1e",null,{"state":{"queries":[${inlineQuery}]}}]\n`], []),
    context,
  ).candidates;

  it('reads the leaderboard the same whether its query carries the data inline or streams it as a promised flight row, among any other rows and chunk cuts (fix 92979de-a)', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        hexId,
        fc.array(unrelated, { maxLength: 3 }),
        fc.array(unrelated, { maxLength: 3 }),
        fc.array(fc.nat(), { maxLength: 4 }),
        (streamed, id, before, after, cuts) => {
          const rows = streamed
            ? [
                ...before,
                `1d:[${pendingQuery(id)}]\n`,
                ...after,
                `${id}:${DATA}\n`,
              ]
            : [
                ...before,
                `1d:["$","$L1e",null,{"state":{"queries":[${inlineQuery}]}}]\n`,
                ...after,
              ];
          expect(
            materializeTerminalBench(html(rows, cuts), context).candidates,
          ).toEqual(reference);
        },
      ),
      // The pending query whose data streamed as row 28 threw.
      { examples: [[true, '28', [], [], []]] },
    );
  });

  // Not asserted: an inline query beside a pending one is read from the
  // inline data without complaint (see the W2 report).
  it('refuses a flight with no leaderboard query, two inline ones, or a promise naming no single row (fix 92979de-a)', () => {
    fc.assert(
      fc.property(
        hexId,
        hexId,
        fc.constantFrom('none', 'two-inline', 'wrong-id', 'two-rows'),
        fc.array(unrelated, { maxLength: 2 }),
        (id, other, shape, noise) => {
          fc.pre(shape !== 'wrong-id' || other !== id);
          const query = `1d:[${pendingQuery(id)}]\n`;
          const inline = `2:["$","$L1e",null,{"state":{"queries":[${inlineQuery}]}}]\n`;
          const rows = {
            none: [...noise],
            'two-inline': [inline, ...noise, inline],
            'wrong-id': [query, ...noise, `${other}:${DATA}\n`],
            'two-rows': [query, `${id}:${DATA}\n`, `${id}:${DATA}\n`],
          }[shape];
          expect(() =>
            materializeTerminalBench(html(['0:"$"\n', ...rows], []), context),
          ).toThrow(/exactly one/u);
        },
      ),
    );
  });
});
