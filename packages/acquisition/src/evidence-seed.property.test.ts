// Regression properties for the off-site evidence seed. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every
// fix. Every run works in its own directory under os.tmpdir().
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildArtifactRecord } from './index.js';
import { exportSeed } from './evidence-seed.js';

const roots: string[] = [];
const temporary = (prefix: string) => {
  const root = mkdtempSync(join(tmpdir(), prefix));
  roots.push(root);
  return root;
};
afterAll(() =>
  roots.forEach((root) => rmSync(root, { recursive: true, force: true })),
);

/** A checkout whose one source cites one raw file that is present. */
let checkoutRoot: string;
beforeAll(() => {
  checkoutRoot = temporary('evidence-seed-prop-root-');
  const path = 'artifacts/sha256/ab/indexed.json';
  const bytes = Buffer.from('{"score":42}');
  mkdirSync(dirname(join(checkoutRoot, path)), { recursive: true });
  writeFileSync(join(checkoutRoot, path), bytes);
  const record = buildArtifactRecord(bytes, 'application/json', path, {
    sourceId: 'source',
    retrievedAt: '2026-10-01T00:00:00.000Z',
  });
  const source = join(checkoutRoot, 'data/sources/source');
  mkdirSync(source, { recursive: true });
  writeFileSync(join(source, 'evidence-index.json'), JSON.stringify([record]));
});

/** Every path under `root` with its kind and, for files, its content. */
const tree = (root: string): string[] =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return entry.isFile()
        ? `file ${path} ${readFileSync(path, 'hex')}`
        : `${entry.isDirectory() ? 'dir' : 'other'} ${path}`;
    })
    .toSorted();

/** A file-name segment: any characters but `/` and NUL, never `.` or `..`. */
const segment = fc
  .oneof(
    fc.string({ unit: 'grapheme', minLength: 1, maxLength: 8 }),
    fc.constantFrom('My Drive', 'seed', 'Seed Export', '雲端硬碟'),
  )
  .filter(
    (name) =>
      !name.includes('/') &&
      !name.includes('\0') &&
      name !== '.' &&
      name !== '..' &&
      Buffer.byteLength(name) <= 255,
  );

describe('exportSeed properties', () => {
  it('refuses any destination that is not an existing directory and creates nothing (fix 1b29560)', () => {
    fc.assert(
      fc.property(
        fc.array(segment, { minLength: 1, maxLength: 4 }),
        // Where along the path a regular file sits, if anywhere.
        fc.option(fc.nat({ max: 3 })),
        (segments, fileAt) => {
          // The mount point exists; the path below it does not, or meets a file.
          const mountPoint = temporary('evidence-seed-prop-mount-');
          if (fileAt !== null) {
            const blocker = join(
              mountPoint,
              ...segments.slice(0, (fileAt % segments.length) + 1),
            );
            mkdirSync(dirname(blocker), { recursive: true });
            writeFileSync(blocker, 'not a directory');
          }
          const before = tree(mountPoint);
          expect(() =>
            exportSeed(checkoutRoot, join(mountPoint, ...segments)),
          ).toThrow('Seed directory does not exist');
          expect(tree(mountPoint)).toEqual(before);
        },
      ),
      {
        // The unmounted cloud drive: an empty local mount point.
        examples: [[['My Drive', 'seed'], null]],
      },
    );
  });
});
