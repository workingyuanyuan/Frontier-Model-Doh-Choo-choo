import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  captureAllPages,
  writeSourceSnapshot,
  previousSnapshotValue,
} from './refresh-utils.js';

describe('snapshot comparison baseline', () => {
  it('falls back for malformed rows', () => {
    for (const report of [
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

describe('captureAllPages', () => {
  const options = { concurrency: 2, isFatal: () => false, retryDelayMs: 0 };

  it('retries a page that failed once and keeps the requested order', async () => {
    const failed = new Set<string>();
    const result = await captureAllPages(
      ['a', 'b', 'c'],
      options,
      async (item) => {
        if (item === 'a' && !failed.has(item)) {
          failed.add(item);
          throw new Error('The operation was aborted');
        }
        return item.toUpperCase();
      },
    );
    expect(result).toEqual({ values: ['A', 'B', 'C'], missing: [] });
  });

  it('reports a page the site no longer has without retrying it', async () => {
    let calls = 0;
    const result = await captureAllPages(['gone'], options, async () => {
      calls += 1;
      throw new Error('https://example.com/gone returned HTTP 404');
    });
    expect(calls).toBe(1);
    expect(result.values).toEqual([]);
    expect(result.missing).toHaveLength(1);
  });

  it('throws when a page still fails, and at once on a fatal error', async () => {
    let calls = 0;
    const fail = async () => {
      calls += 1;
      throw new Error('getaddrinfo EAI_AGAIN');
    };
    await expect(captureAllPages(['a'], options, fail)).rejects.toThrow(
      /still failed after retries: a/,
    );
    expect(calls).toBe(3);
    await expect(
      captureAllPages(['a'], { ...options, isFatal: () => true }, fail),
    ).rejects.toThrow('getaddrinfo EAI_AGAIN');
    expect(calls).toBe(4);
  });
});
