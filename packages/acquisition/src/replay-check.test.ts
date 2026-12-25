import { describe, expect, it } from 'vitest';

import { diffSourceFiles } from './materialize-snapshots.js';

const rows = (...values: { id: string; score: number }[]) =>
  JSON.stringify(values);

describe('diffSourceFiles', () => {
  // Layout, one-sided files, duplicate ids and invalid JSON:
  // replay-check.property.test.ts.
  it('names added, removed and changed rows by id', () => {
    expect(
      diffSourceFiles(
        'demo',
        {
          'candidates.json': rows(
            { id: 'kept', score: 1 },
            { id: 'changed', score: 2 },
            { id: 'removed', score: 3 },
          ),
        },
        {
          'candidates.json': rows(
            { id: 'kept', score: 1 },
            { id: 'changed', score: 9 },
            { id: 'added', score: 4 },
          ),
          'costs.json': rows({ id: 'one-sided', score: 1 }),
        },
      ),
    ).toEqual([
      {
        sourceId: 'demo',
        file: 'candidates.json',
        added: ['added'],
        removed: ['removed'],
        changed: ['changed'],
      },
      {
        sourceId: 'demo',
        file: 'costs.json',
        added: ['one-sided'],
        removed: [],
        changed: [],
      },
    ]);
  });

  it('reports changed text and non-row JSON without row ids', () => {
    expect(
      diffSourceFiles(
        'demo',
        { 'validation-report.md': 'old', 'manifest.json': '{"a":1}' },
        { 'validation-report.md': 'new', 'manifest.json': '{"a":2}' },
      ).map(({ file, added, removed, changed }) => ({
        file,
        rows: added.length + removed.length + changed.length,
      })),
    ).toEqual([
      { file: 'manifest.json', rows: 0 },
      { file: 'validation-report.md', rows: 0 },
    ]);
  });
});
