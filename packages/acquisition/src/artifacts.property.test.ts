// Regression properties for content-addressed artifact writes. Each property
// names the fix commit it guards; docs/testing/regression-properties.md maps
// every fix. Every run writes into its own directory under os.tmpdir().
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import fc from 'fast-check';
import { afterAll, describe, expect, it } from 'vitest';

import { writeContentAddressedArtifact } from './index.js';

const roots: string[] = [];
afterAll(() =>
  Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))),
);
const freshRoot = async () => {
  const root = await mkdtemp(join(tmpdir(), 'llm-bench-artifact-prop-'));
  roots.push(root);
  return root;
};

const MEDIA_TYPES = [
  'application/json',
  'text/html',
  'text/csv',
  'application/zip',
];

/** Bytes: a random head, then a long run of one byte so large sizes stay cheap. */
const content = fc
  .tuple(
    fc.uint8Array({ maxLength: 64 }),
    fc.nat({ max: 255 }),
    fc.oneof(
      fc.integer({ min: 0, max: 1024 }),
      fc.integer({ min: 0, max: 1_000_000 }),
    ),
  )
  .map(([head, fill, length]) =>
    Buffer.concat([Buffer.from(head), Buffer.alloc(length, fill)]),
  );

describe('writeContentAddressedArtifact properties', () => {
  it('lets any number of concurrent writers of identical bytes all succeed with one complete file and no leftovers (fix d387c8f)', async () => {
    await fc.assert(
      fc.asyncProperty(
        content,
        fc.integer({ min: 1, max: 10 }),
        fc.constantFrom(...MEDIA_TYPES),
        async (bytes, writers, mediaType) => {
          const root = await freshRoot();
          const results = await Promise.all(
            Array.from({ length: writers }, () =>
              writeContentAddressedArtifact(root, bytes, mediaType),
            ),
          );
          for (const result of results) expect(result).toEqual(results[0]);
          const { path } = results[0]!;
          expect((await readFile(path)).equals(bytes)).toBe(true);
          expect(await readdir(dirname(path))).toEqual([
            path.split('/').at(-1),
          ]);
        },
      ),
      {
        numRuns: 25,
        // Eight concurrent writers of a 5 MB page lost with EEXIST.
        examples: [[Buffer.alloc(5_000_000, 'a'), 8, 'text/html']],
      },
    );
  });
});
