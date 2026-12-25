import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, expect, test } from 'vitest';

import { buildArtifactRecord } from './index.js';
import { runEvidenceCommand } from './evidence-cli.js';
import {
  SEED_MANIFESTS_KEPT,
  exportSeed,
  importSeed,
} from './evidence-seed.js';

const roots: string[] = [];
afterEach(() =>
  roots
    .splice(0)
    .forEach((root) => rmSync(root, { recursive: true, force: true })),
);
const temporary = (prefix: string) => {
  const root = mkdtempSync(join(tmpdir(), prefix));
  roots.push(root);
  return root;
};

/** A checkout whose one source cites one raw file in its index and one elsewhere. */
const checkout = (withBytes: boolean) => {
  const root = temporary('evidence-seed-root-');
  const record = (text: string, name: string) => {
    const bytes = Buffer.from(text);
    const path = `artifacts/sha256/ab/${name}.json`;
    if (withBytes) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), bytes);
    }
    return buildArtifactRecord(bytes, 'application/json', path, {
      sourceId: 'source',
      retrievedAt: '2026-10-01T00:00:00.000Z',
    });
  };
  const indexed = record('{"score":42}', 'indexed');
  const embedded = record('{"note":"cross-check"}', 'embedded');
  const dir = join(root, 'data/sources/source');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'evidence-index.json'), JSON.stringify([indexed]));
  writeFileSync(join(dir, 'cross-checks.json'), JSON.stringify({ embedded }));
  return { root, indexed, embedded };
};

test('a seed carries every cited raw file to a fresh checkout and initializes its store', () => {
  const origin = checkout(true);
  const seed = temporary('evidence-seed-dir-');
  const exported = exportSeed(origin.root, seed);
  expect(exported).toMatchObject({ blobs: 2, copied: 2, pruned: 0 });
  expect(exportSeed(origin.root, seed).copied).toBe(0);

  const fresh = checkout(false);
  const result = runEvidenceCommand([
    'seed-import',
    '--root',
    fresh.root,
    '--directory',
    seed,
  ]);
  expect(result.code).toBe(0);
  expect(result.value).toMatchObject({ imported: 2, uncovered: [] });
  expect(
    readFileSync(join(fresh.root, fresh.embedded.artifactPath), 'utf8'),
  ).toBe('{"note":"cross-check"}');
});

test('import writes nothing when any seed blob is missing or altered', () => {
  const origin = checkout(true);
  const seed = temporary('evidence-seed-dir-');
  exportSeed(origin.root, seed);
  writeFileSync(join(seed, 'blobs', origin.indexed.artifactPath), 'tampered');

  const fresh = checkout(false);
  expect(() => importSeed(fresh.root, seed)).toThrow('seed bytes differ');
  expect(existsSync(join(fresh.root, fresh.embedded.artifactPath))).toBe(false);
});

test('export refuses sources whose raw files are absent', () => {
  const origin = checkout(true);
  rmSync(join(origin.root, origin.embedded.artifactPath));
  expect(() =>
    exportSeed(origin.root, temporary('evidence-seed-dir-')),
  ).toThrow('missing artifacts/sha256/ab/embedded.json');
});

test('old manifests are pruned along with blobs no kept manifest cites', () => {
  const origin = checkout(true);
  const seed = temporary('evidence-seed-dir-');
  exportSeed(origin.root, seed, new Date('2026-01-01T00:00:00Z'));
  // The embedded file stops being cited; later exports no longer list it.
  writeFileSync(
    join(origin.root, 'data/sources/source/cross-checks.json'),
    '{}',
  );
  const { manifest } = exportSeed(
    origin.root,
    seed,
    new Date('2026-01-02T00:00:00Z'),
  );
  // Stand-ins for the exports of the days between, without running each one.
  for (let day = 3; day <= SEED_MANIFESTS_KEPT; day++)
    copyFileSync(
      join(seed, manifest),
      join(seed, manifest.replace('-02T', `-${String(day).padStart(2, '0')}T`)),
    );
  exportSeed(
    origin.root,
    seed,
    new Date(Date.UTC(2026, 0, SEED_MANIFESTS_KEPT + 1)),
  );

  expect(readdirSync(join(seed, 'manifests'))).toHaveLength(
    SEED_MANIFESTS_KEPT,
  );
  expect(existsSync(join(seed, 'blobs', origin.embedded.artifactPath))).toBe(
    false,
  );
  expect(existsSync(join(seed, 'blobs', origin.indexed.artifactPath))).toBe(
    true,
  );
});
