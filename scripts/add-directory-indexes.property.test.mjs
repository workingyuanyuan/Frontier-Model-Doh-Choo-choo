// Regression properties for the directory index copies GitHub Pages needs.
// Each property names the fix commit it guards;
// docs/testing/regression-properties.md maps every fix.
import '../test-support/fast-check.mjs';

import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { describe, it } from 'node:test';

import fc from 'fast-check';

import { addDirectoryIndexes } from './add-directory-indexes.mjs';
import { fileFor } from './serve-static.mjs';

/** Directory names never carry a dot, file names always do. */
const DIRS = ['presets', 'a', '_next', 'index', '404'];
const STEMS = ['index', '404', 'alpha', 'beta', '_not-found', 'a', 'presets'];
const EXTENSIONS = ['.html', '.html', '.txt', '.json'];

/** An export tree: relative file paths, possibly with pre-existing indexes. */
const treeArb = fc.uniqueArray(
  fc
    .tuple(
      fc.array(fc.constantFrom(...DIRS), { maxLength: 2 }),
      fc.constantFrom(...STEMS),
      fc.constantFrom(...EXTENSIONS),
    )
    .map(([dirs, stem, ext]) => posix.join(...dirs, `${stem}${ext}`)),
  { maxLength: 10 },
);

const writeTree = (root, files) => {
  for (const file of files) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), `content of ${file}`);
  }
};

const readTree = (root, prefix = '') =>
  Object.fromEntries(
    readdirSync(join(root, prefix), { withFileTypes: true }).flatMap(
      (entry) => {
        const path = posix.join(prefix, entry.name);
        return entry.isDirectory()
          ? Object.entries(readTree(root, path))
          : [[path, readFileSync(join(root, path), 'utf8')]];
      },
    ),
  );

/** A page Pages serves at /X that must also answer /X/. */
const isPage = (file) =>
  file.endsWith('.html') &&
  !['index.html', '404.html'].includes(posix.basename(file)) &&
  !file.split('/').some((segment) => segment.startsWith('_'));

describe('directory index properties', () => {
  it('gives every page an identical <page>/index.html unless one exists, changes nothing else, is idempotent, and so every page also answers with a trailing slash (fix 0727113-a)', async () => {
    await fc.assert(
      fc.asyncProperty(treeArb, async (files) => {
        const root = mkdtempSync(join(tmpdir(), 'directory-index-property-'));
        try {
          writeTree(root, files);
          const before = readTree(root);
          const written = addDirectoryIndexes(root);
          const after = readTree(root);

          const expected = files
            .filter(isPage)
            .map((file) =>
              posix.join(file.slice(0, -'.html'.length), 'index.html'),
            )
            .filter((index) => !(index in before));
          assert.deepEqual(
            written.map((path) => path.split('\\').join('/')).toSorted(),
            [...new Set(expected)].toSorted(),
          );
          // Old files keep their bytes; the only new files are the copies.
          for (const [path, content] of Object.entries(before))
            assert.equal(after[path], content, path);
          assert.deepEqual(
            Object.keys(after)
              .filter((path) => !(path in before))
              .toSorted(),
            [...new Set(expected)].toSorted(),
          );
          for (const index of expected)
            assert.equal(
              after[index],
              before[`${posix.dirname(index)}.html`],
              index,
            );
          for (const page of files.filter(isPage)) {
            const served = await fileFor(
              join(root, page.slice(0, -'.html'.length)),
              { directoryOnly: true },
            );
            assert.notEqual(served, null, `${page} has no trailing-slash URL`);
          }
          assert.deepEqual(addDirectoryIndexes(root), []);
          assert.deepEqual(readTree(root), after);
        } finally {
          rmSync(root, { recursive: true, force: true });
        }
      }),
      {
        numRuns: 40,
        examples: [[['presets/alpha.html', 'presets/beta.html', 'index.html']]],
      },
    );
  });
});
