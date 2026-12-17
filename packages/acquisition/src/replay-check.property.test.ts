// Regression properties for the snapshot replay check. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every
// fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  diffSourceFiles,
  replayCheckReport,
  type ReplayCheck,
} from './materialize-snapshots.js';

type Row = Record<string, unknown> & { id: string };

/** JSON text of a value with keys sorted, as an order-free identity. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, item: unknown) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(
          Object.entries(item as Record<string, unknown>).toSorted(([a], [b]) =>
            a.localeCompare(b),
          ),
        )
      : item,
  );

type Layout = 'compact' | 'pretty' | 'reversed-keys';
const layout = fc.constantFrom<Layout>('compact', 'pretty', 'reversed-keys');

/** The same rows written with a different JSON layout or key order. */
const write = (rows: readonly Row[], style: Layout): string =>
  style === 'compact'
    ? JSON.stringify(rows)
    : style === 'pretty'
      ? `${JSON.stringify(rows, null, 2)}\n`
      : JSON.stringify(
          rows.map((row) => Object.fromEntries(Object.entries(row).reverse())),
        );

const row = (ids: readonly string[]) =>
  fc
    .record({
      id: fc.constantFrom(...ids),
      score: fc.integer({ min: 1, max: 2 }),
      note: fc.option(fc.constantFrom('x', 'y'), { nil: undefined }),
    })
    .map(({ note, ...rest }) =>
      note === undefined ? rest : { ...rest, note },
    );

const uniqueRows = fc.uniqueArray(row(['a', 'b', 'c', 'd']), {
  maxLength: 4,
  selector: ({ id }) => id,
});

const FILES = [
  'candidates.json',
  'costs.json',
  'manifest.json',
  'validation-report.md',
];

describe('diffSourceFiles properties', () => {
  it('reports a file iff it is on one side only or its content differs; rows in any layout compare equal (fix b85097b-a)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            presence: fc.constantFrom('both', 'saved', 'rebuilt'),
            rows: uniqueRows,
            layouts: fc.tuple(layout, layout),
          }),
          { minLength: FILES.length, maxLength: FILES.length },
        ),
        (files) => {
          const saved: Record<string, string> = {};
          const rebuilt: Record<string, string> = {};
          files.forEach(({ presence, rows, layouts: [left, right] }, index) => {
            const name = FILES[index]!;
            const text = (style: Layout) =>
              name.endsWith('.json')
                ? write(rows, style)
                : rows.map(({ id }) => id).join('\n');
            if (presence !== 'rebuilt') saved[name] = text(left);
            if (presence !== 'saved') rebuilt[name] = text(right);
          });
          const reported = diffSourceFiles('demo', saved, rebuilt).map(
            ({ file }) => file,
          );
          expect(reported).toEqual(
            FILES.filter((_, index) => files[index]!.presence !== 'both'),
          );
        },
      ),
      {
        // `[]` on one side only compared equal to a missing file.
        examples: [
          [
            [
              {
                presence: 'rebuilt',
                rows: [],
                layouts: ['compact', 'compact'],
              },
              { presence: 'saved', rows: [], layouts: ['compact', 'compact'] },
              { presence: 'both', rows: [], layouts: ['compact', 'pretty'] },
              { presence: 'both', rows: [], layouts: ['compact', 'compact'] },
            ],
          ],
        ],
      },
    );
  });

  it('never calls files equal when their row multisets differ, duplicate ids included; equal rows in any order or layout stay equal (fix b85097b-b)', () => {
    const rows = fc.array(row(['a', 'b', 'c']), { maxLength: 5 });
    fc.assert(
      fc.property(
        rows,
        fc.oneof(
          rows.map((other) => ({ kind: 'independent' as const, other })),
          fc.constant({ kind: 'relayout' as const }),
          fc.nat().map((seed) => ({ kind: 'permute' as const, seed })),
          // One row repeated, or the rows a Map keyed by id would keep.
          fc.nat().map((at) => ({ kind: 'duplicate' as const, at })),
          fc.constant({ kind: 'collapse' as const }),
        ),
        fc.tuple(layout, layout),
        (left, change, [leftLayout, rightLayout]) => {
          const right = ((): Row[] => {
            switch (change.kind) {
              case 'independent':
                return change.other;
              case 'relayout':
                return left;
              case 'permute':
                return left
                  .map((value, index) => ({
                    value,
                    key: (index * 7919 + change.seed) % 101,
                  }))
                  .toSorted((a, b) => a.key - b.key)
                  .map(({ value }) => value);
              case 'duplicate': {
                if (left.length === 0) return left;
                const at = change.at % left.length;
                return [...left.slice(0, at + 1), ...left.slice(at)];
              }
              case 'collapse':
                return [
                  ...new Map(left.map((value) => [value.id, value])).values(),
                ];
            }
          })();
          const reported = diffSourceFiles(
            'demo',
            { 'candidates.json': write(left, leftLayout) },
            { 'candidates.json': write(right, rightLayout) },
          );
          const multiset = (values: readonly Row[]) =>
            values.map(canonical).toSorted();
          if (canonical(multiset(left)) !== canonical(multiset(right)))
            expect(reported).toHaveLength(1);
          const unique = new Set(left.map(({ id }) => id)).size === left.length;
          if (
            change.kind === 'relayout' ||
            (change.kind === 'permute' && unique)
          )
            expect(reported).toEqual([]);
        },
      ),
      {
        // A duplicated id collapsed to its last row: [a(1), a(2)] vs [a(2)].
        examples: [
          [
            [
              { id: 'a', score: 1 },
              { id: 'a', score: 2 },
            ],
            { kind: 'independent', other: [{ id: 'a', score: 2 }] },
            ['compact', 'compact'],
          ],
        ],
      },
    );
  });

  it('never throws on invalid JSON, reports such a file when it differs, and leaves the verdict on every other file unchanged (fix b85097b-c)', () => {
    const contents = fc.oneof(
      uniqueRows.map((rows) => JSON.stringify(rows)),
      fc.string({ maxLength: 12 }),
      fc.constantFrom('[', '{"id":', 'not json', ''),
    );
    const side = fc.dictionary(fc.constantFrom(...FILES), contents);
    fc.assert(
      fc.property(side, side, (saved, rebuilt) => {
        const parses = (text: string | undefined) => {
          if (text === undefined) return true;
          try {
            JSON.parse(text);
            return true;
          } catch {
            return false;
          }
        };
        const invalid = FILES.filter(
          (file) =>
            file.endsWith('.json') &&
            saved[file] !== rebuilt[file] &&
            (!parses(saved[file]) || !parses(rebuilt[file])),
        );
        const reported = diffSourceFiles('demo', saved, rebuilt);
        const files = reported.map(({ file }) => file);
        for (const file of invalid) expect(files).toContain(file);
        const without = (map: Record<string, string>) =>
          Object.fromEntries(
            Object.entries(map).filter(([file]) => !invalid.includes(file)),
          );
        expect(
          diffSourceFiles('demo', without(saved), without(rebuilt)),
        ).toEqual(reported.filter(({ file }) => !invalid.includes(file)));
      }),
      {
        // One truncated file used to abort the comparison of every file.
        examples: [
          [
            { 'candidates.json': '[', 'costs.json': '[{"id":"a","score":1}]' },
            { 'candidates.json': '[]', 'costs.json': '[{"id":"a","score":2}]' },
          ],
        ],
      },
    );
  });
});

describe('replayCheckReport properties', () => {
  const difference = fc.record({
    sourceId: fc.constantFrom('epoch-ai', 'vals-ai'),
    file: fc.constantFrom(...FILES),
    added: fc.array(fc.string({ maxLength: 4 }), { maxLength: 5 }),
    removed: fc.array(fc.string({ maxLength: 4 }), { maxLength: 5 }),
    changed: fc.array(fc.string({ maxLength: 4 }), { maxLength: 5 }),
  });
  const check: fc.Arbitrary<ReplayCheck> = fc.record({
    replayedSourceIds: fc.array(fc.string({ maxLength: 6 }), { maxLength: 3 }),
    notReplayableSourceIds: fc.array(fc.string({ maxLength: 6 }), {
      maxLength: 3,
    }),
    differences: fc.array(difference, { maxLength: 4 }),
  });
  const progress = fc.array(
    fc.record({ stream: fc.constantFrom('log', 'error'), line: fc.string() }),
    { maxLength: 6 },
  );

  it('keeps every rebuild progress line off stdout and returns one JSON report with the difference counts (fix b85097b-d)', () => {
    fc.assert(
      fc.property(progress, check, fc.boolean(), (lines, result, throws) => {
        const stdout: unknown[][] = [];
        const stderr: unknown[][] = [];
        const original = { log: console.log, error: console.error };
        const toStdout = (...args: unknown[]) => void stdout.push(args);
        const toStderr = (...args: unknown[]) => void stderr.push(args);
        console.log = toStdout;
        console.error = toStderr;
        try {
          const run = () => {
            for (const { stream, line } of lines) console[stream](line);
            if (throws) throw new Error('rebuild failed');
            return result;
          };
          if (throws) {
            expect(() => replayCheckReport(run)).toThrow('rebuild failed');
          } else {
            const report = replayCheckReport(run);
            const parsed = JSON.parse(report.text) as {
              replayedSourceIds: string[];
              differences: {
                file: string;
                added: number;
                removed: number;
                changed: number;
              }[];
            };
            expect(parsed.replayedSourceIds).toEqual(result.replayedSourceIds);
            expect(
              parsed.differences.map(({ file, added, removed, changed }) => [
                file,
                added,
                removed,
                changed,
              ]),
            ).toEqual(
              result.differences.map(({ file, added, removed, changed }) => [
                file,
                added.length,
                removed.length,
                changed.length,
              ]),
            );
            expect(report.failed).toBe(
              result.differences.some(({ file }) =>
                ['candidates.json', 'costs.json'].includes(file),
              ),
            );
          }
          expect(stdout).toEqual([]);
          expect(stderr).toEqual(lines.map(({ line }) => [line]));
          expect(console.log).toBe(toStdout);
        } finally {
          console.log = original.log;
          console.error = original.error;
        }
      }),
      {
        // Rebuild progress printed ahead of the JSON report on stdout.
        examples: [
          [
            [{ stream: 'log', line: 'Rebuilt epoch-ai from 3 captures' }],
            {
              replayedSourceIds: ['epoch-ai'],
              notReplayableSourceIds: [],
              differences: [],
            },
            false,
          ],
        ],
      },
    );
  });
});
