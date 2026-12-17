import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { writeSourceSnapshot, previousSnapshotValue } from './refresh-utils.js';

describe('snapshot comparison baseline', () => {
  it('compares the next refresh against the prior refreshed count', () => {
    const prior = '| Candidate results | 1223 | 1167 | -56 |';
    expect(previousSnapshotValue(prior, 'Candidate results', 0)).toBe(1167);
    const repeated = '| Candidate results   | 1167 | 1167 | 0 |';
    expect(previousSnapshotValue(repeated, 'Candidate results', 0)).toBe(1167);
  });

  it('preserves a zero count and falls back for missing or invalid rows', () => {
    expect(previousSnapshotValue('| Costs | 5 | 0 | -5 |', 'Costs', 9)).toBe(0);
    for (const report of [
      '',
      '| Costs | 5 | | -5 |',
      '| Costs | 5 | unknown | 0 |',
      '| Costs | 5 |',
    ]) {
      expect(previousSnapshotValue(report, 'Costs', 9)).toBe(9);
    }
  });
});

it('preserves snapshot writes before a late validation-report failure', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'snapshot-writer-'));
  try {
    await expect(
      writeSourceSnapshot(directory, { sourceId: 'test' }, [], [], () => {
        throw new Error('report failed');
      }),
    ).rejects.toThrow('report failed');
    expect(
      JSON.parse(await readFile(join(directory, 'manifest.json'), 'utf8')),
    ).toEqual({ sourceId: 'test' });
    expect(
      JSON.parse(
        await readFile(join(directory, 'evidence-index.json'), 'utf8'),
      ),
    ).toEqual([]);
    expect(await readFile(join(directory, 'candidates.json'), 'utf8')).toBe(
      '[]\n',
    );
    await expect(
      readFile(join(directory, 'validation-report.md'), 'utf8'),
    ).rejects.toMatchObject({ code: 'ENOENT' });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
