/**
 * Evidence seed: the raw bytes a fresh checkout needs before `pnpm evidence
 * init` and `pnpm data:release` can run, kept outside Git (the repository is
 * public and `artifacts/` is ignored). The set is derived from the working
 * tree's source snapshots, exactly as `init` registers them, never from the
 * local store, which also holds history and other branches' blobs.
 *
 * Layout of a seed directory:
 *   blobs/<artifactPath>          content-addressed bytes, never rewritten
 *   manifests/<timestamp>.json    one manifest per export
 *   latest.json                   copy of the newest manifest, written last
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';

import { embeddedRecords } from './evidence-store.js';
import { readSourceFiles, retainedSourceIds } from './evidence-migration.js';

export const SEED_SCHEMA = 'evidence-seed-v1';
/** Blobs stay while any of the newest manifests cites them. */
export const SEED_MANIFESTS_KEPT = 30;

export interface SeedBlob {
  path: string;
  sha256: string;
  bytes: number;
}
export interface SeedManifest {
  schemaVersion: typeof SEED_SCHEMA;
  createdAt: string;
  gitHead: string | null;
  /** False when data/sources differed from HEAD at export (a release runs before its commit). */
  sourcesMatchHead: boolean | null;
  blobs: SeedBlob[];
}

const ARTIFACT_PATH = /^artifacts\/sha256\/[A-Za-z0-9._/-]+$/u;

const checkedPath = (path: string): string => {
  if (
    !ARTIFACT_PATH.test(path) ||
    path.split('/').some((part) => part === '..' || part === '.')
  )
    throw new Error(`Unsafe seed path: ${path}`);
  return path;
};

const within = (base: string, path: string): string => {
  const target = resolve(base, checkedPath(path));
  if (!target.startsWith(`${resolve(base)}${sep}`))
    throw new Error(`Seed path escapes its root: ${path}`);
  return target;
};

const describe = (path: string): { sha256: string; bytes: number } => {
  const bytes = readFileSync(path);
  return {
    sha256: `sha256:${createHash('sha256').update(bytes).digest('hex')}`,
    bytes: bytes.length,
  };
};

/** Copy through a temporary name so an interrupted copy never looks complete. */
const copyAtomic = (from: string, to: string): void => {
  mkdirSync(dirname(to), { recursive: true });
  const temporary = `${to}.tmp-${process.pid}`;
  copyFileSync(from, temporary);
  renameSync(temporary, to);
};

const writeAtomic = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.tmp-${process.pid}`;
  writeFileSync(temporary, text);
  renameSync(temporary, path);
};

const git = (root: string, args: string[]): string | null => {
  try {
    return execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
};

/** Every raw file the retained source snapshots cite, as `init` registers them. */
export function seedBlobs(root: string): SeedBlob[] {
  const blobs = new Map<string, SeedBlob>();
  for (const sourceId of retainedSourceIds(root))
    for (const record of embeddedRecords(readSourceFiles(root, sourceId))) {
      const path = checkedPath(record.artifactPath);
      const known = blobs.get(path);
      if (known && known.sha256 !== record.sha256)
        throw new Error(`Two hashes cite one artifact path: ${path}`);
      blobs.set(path, {
        path,
        sha256: record.sha256,
        bytes: record.byteLength,
      });
    }
  return [...blobs.values()].sort((a, b) => a.path.localeCompare(b.path));
}

const readManifest = (path: string): SeedManifest => {
  const manifest = JSON.parse(readFileSync(path, 'utf8')) as SeedManifest;
  if (manifest.schemaVersion !== SEED_SCHEMA || !Array.isArray(manifest.blobs))
    throw new Error(`Unsupported seed manifest: ${path}`);
  for (const blob of manifest.blobs) checkedPath(blob.path);
  return manifest;
};

const listFiles = (directory: string): string[] =>
  existsSync(directory)
    ? readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
    : [];

export function exportSeed(
  root: string,
  directory: string,
  now: Date = new Date(),
) {
  // Never create the destination: on an unmounted cloud drive the mount point
  // is an empty local directory, and creating the path there would look like success.
  if (!existsSync(directory) || !statSync(directory).isDirectory())
    throw new Error(
      `Seed directory does not exist (cloud drive not mounted?): ${directory}. Create it once by hand.`,
    );
  const blobs = seedBlobs(root);
  const problems: string[] = [];
  for (const blob of blobs) {
    const local = within(root, blob.path);
    if (!existsSync(local)) {
      problems.push(`missing ${blob.path}`);
      continue;
    }
    const actual = describe(local);
    if (actual.sha256 !== blob.sha256 || actual.bytes !== blob.bytes)
      problems.push(`differs ${blob.path}`);
  }
  if (problems.length > 0)
    throw new Error(
      `Cannot export a seed the sources do not match (${problems.length}): ${problems.slice(0, 5).join('; ')}`,
    );

  const blobRoot = join(directory, 'blobs');
  let copied = 0;
  let copiedBytes = 0;
  for (const blob of blobs) {
    const target = within(blobRoot, blob.path);
    // Content-addressed names never change meaning, so a same-size file is the same blob;
    // reading it back would download every file the Drive client has evicted.
    if (existsSync(target) && statSync(target).size === blob.bytes) continue;
    copyAtomic(within(root, blob.path), target);
    copied++;
    copiedBytes += blob.bytes;
  }

  const head = git(root, ['rev-parse', 'HEAD']);
  const status = git(root, ['status', '--porcelain', '--', 'data/sources']);
  const manifest: SeedManifest = {
    schemaVersion: SEED_SCHEMA,
    createdAt: now.toISOString(),
    gitHead: head,
    sourcesMatchHead: status === null ? null : status === '',
    blobs,
  };
  const text = `${JSON.stringify(manifest, null, 2)}\n`;
  const name = `${manifest.createdAt.replace(/[:.]/gu, '-')}.json`;
  writeAtomic(join(directory, 'manifests', name), text);
  // latest.json is written only after every blob and the manifest are in place.
  writeAtomic(join(directory, 'latest.json'), text);

  const manifests = readdirSync(join(directory, 'manifests'))
    .filter((file) => file.endsWith('.json'))
    .sort();
  const kept = manifests.slice(-SEED_MANIFESTS_KEPT);
  for (const file of manifests.slice(0, -SEED_MANIFESTS_KEPT))
    rmSync(join(directory, 'manifests', file));
  const cited = new Set(
    kept.flatMap((file) =>
      readManifest(join(directory, 'manifests', file)).blobs.map((blob) =>
        within(blobRoot, blob.path),
      ),
    ),
  );
  let pruned = 0;
  for (const file of listFiles(blobRoot))
    if (!cited.has(file)) {
      rmSync(file);
      pruned++;
    }

  return {
    directory,
    manifest: `manifests/${name}`,
    gitHead: head,
    sourcesMatchHead: manifest.sourcesMatchHead,
    blobs: blobs.length,
    bytes: blobs.reduce((sum, blob) => sum + blob.bytes, 0),
    copied,
    copiedBytes,
    pruned,
  };
}

/**
 * Copies the newest manifest's blobs into `root` after verifying every one.
 * Reports blobs the local sources cite that the seed lacks (a checkout newer
 * than the seed). Registering them in the store is the caller's job (`init`).
 */
export function importSeed(root: string, directory: string) {
  const latest = join(directory, 'latest.json');
  if (!existsSync(latest)) throw new Error(`No seed manifest at ${latest}`);
  const manifest = readManifest(latest);
  const blobRoot = join(directory, 'blobs');
  const pending: SeedBlob[] = [];
  const problems: string[] = [];
  let present = 0;
  for (const blob of manifest.blobs) {
    const local = within(root, blob.path);
    if (existsSync(local)) {
      const actual = describe(local);
      if (actual.sha256 === blob.sha256 && actual.bytes === blob.bytes) {
        present++;
        continue;
      }
      problems.push(`local file differs ${blob.path}`);
      continue;
    }
    const source = within(blobRoot, blob.path);
    if (!existsSync(source)) {
      problems.push(`seed lacks ${blob.path}`);
      continue;
    }
    const actual = describe(source);
    if (actual.sha256 !== blob.sha256 || actual.bytes !== blob.bytes)
      problems.push(`seed bytes differ ${blob.path}`);
    else pending.push(blob);
  }
  // Nothing is written unless the whole seed checks out.
  if (problems.length > 0)
    throw new Error(
      `Seed import refused (${problems.length}): ${problems.slice(0, 5).join('; ')}`,
    );
  for (const blob of pending)
    copyAtomic(within(blobRoot, blob.path), within(root, blob.path));

  const uncovered = seedBlobs(root)
    .filter((blob) => !existsSync(within(root, blob.path)))
    .map((blob) => blob.path);
  return {
    directory,
    seedCreatedAt: manifest.createdAt,
    seedGitHead: manifest.gitHead,
    localGitHead: git(root, ['rev-parse', 'HEAD']),
    imported: pending.length,
    alreadyPresent: present,
    uncovered,
  };
}
