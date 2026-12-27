// Regression properties for the data release command. Each property names the
// fix commit it guards; docs/REGRESSION_PROPERTIES.md maps every fix.
import '../test-support/isolated-git.mjs';
import '../test-support/fast-check.mjs';

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import fc from 'fast-check';

import { readPreviousProduct } from './data-release.mjs';

const PRODUCT = 'data/product/current.json';
const committed = { versionId: 'sha256:committed', presets: ['p1'] };

const git = (cwd, ...args) =>
  execFileSync(
    'git',
    [
      '-c',
      'user.name=test',
      '-c',
      'user.email=test@example.com',
      // The fixture must not depend on the machine's signing or hooks.
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=/dev/null',
      ...args,
    ],
    { cwd, stdio: ['ignore', 'ignore', 'pipe'] },
  );

/** A repository whose HEAD holds `product` (or no product at all). */
const makeRepo = (base, name, product) => {
  const root = join(base, name);
  mkdirSync(join(root, 'data/product'), { recursive: true });
  git(root, 'init', '-q');
  writeFileSync(join(root, 'README.md'), name);
  if (product) writeFileSync(join(root, PRODUCT), JSON.stringify(product));
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'init');
  return root;
};

/** What a failed earlier run may have left in the working copy. */
const workingCopyArb = fc.oneof(
  fc.constant({ kind: 'committed' }),
  fc
    .record({
      versionId: fc.string({ maxLength: 12 }),
      presets: fc.array(fc.string({ maxLength: 4 }), { maxLength: 3 }),
    })
    .map((product) => ({ kind: 'rewritten', product })),
  fc.constant({ kind: 'missing' }),
  fc
    .string({ maxLength: 12 })
    .filter((text) => {
      try {
        JSON.parse(text);
        return false;
      } catch {
        return true;
      }
    })
    .map((text) => ({ kind: 'unparsable', text })),
);

describe('release diff baseline properties', () => {
  let base;
  let withProduct;
  let withoutProduct;

  before(() => {
    base = mkdtempSync(join(tmpdir(), 'release-baseline-'));
    withProduct = makeRepo(base, 'with-product', committed);
    withoutProduct = makeRepo(base, 'without-product', null);
  });

  after(() => rmSync(base, { recursive: true, force: true }));

  const setWorkingCopy = (root, state) => {
    const path = join(root, PRODUCT);
    rmSync(path, { force: true });
    if (state.kind === 'committed')
      writeFileSync(path, JSON.stringify(committed));
    if (state.kind === 'rewritten')
      writeFileSync(path, JSON.stringify(state.product));
    if (state.kind === 'unparsable') writeFileSync(path, state.text);
  };

  it('compares a release with the committed product whatever the working copy holds, and with the working copy only when HEAD has none (fix 8573fe4-c)', () => {
    fc.assert(
      fc.property(workingCopyArb, fc.boolean(), (state, headHasProduct) => {
        const root = headHasProduct ? withProduct : withoutProduct;
        setWorkingCopy(root, state);
        const previous = readPreviousProduct(root);
        if (headHasProduct) {
          assert.deepEqual(previous, committed);
        } else if (state.kind === 'rewritten') {
          assert.deepEqual(previous, JSON.parse(JSON.stringify(state.product)));
        } else if (state.kind === 'committed') {
          assert.deepEqual(previous, committed);
        } else {
          assert.equal(previous, null);
        }
      }),
      {
        numRuns: 30,
        examples: [
          // A failed run had already written this run's product.
          [
            {
              kind: 'rewritten',
              product: { versionId: 'sha256:next', presets: ['p1'] },
            },
            true,
          ],
        ],
      },
    );
  });
});
