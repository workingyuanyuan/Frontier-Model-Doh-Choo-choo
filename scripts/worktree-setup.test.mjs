import '../test-support/isolated-git.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  prepareWorktreeArtifacts,
  resolveWorktrees,
} from './worktree-setup.mjs';

const git = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: 'pipe' });

/** A repository with a store at `schema`, code at schema 4, and a worktree. */
const repository = (schema = 4) => {
  const main = mkdtempSync(join(tmpdir(), 'worktree-setup-'));
  const source = join(main, 'packages/acquisition/src');
  mkdirSync(source, { recursive: true });
  writeFileSync(
    join(source, 'evidence-store.ts'),
    'const SCHEMA_VERSION = 4;\n',
  );
  writeFileSync(join(main, '.gitignore'), 'artifacts/\n.worktrees/\n');
  git(main, 'init', '-q');
  git(main, 'add', '.');
  git(
    main,
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@t',
    'commit',
    '-qm',
    'init',
  );
  git(main, 'worktree', 'add', '-q', '-b', 'work', join(main, '.worktrees/w'));
  mkdirSync(join(main, 'artifacts/sha256/ab'), { recursive: true });
  writeFileSync(join(main, 'artifacts/sha256/ab/abcd.html'), 'raw bytes');
  mkdirSync(join(main, 'artifacts/research/day'), { recursive: true });
  writeFileSync(join(main, 'artifacts/research/day/notes.txt'), 'notes');
  mkdirSync(join(main, 'artifacts/evidence'));
  const db = new DatabaseSync(
    join(main, `artifacts/evidence/store-v${schema}.sqlite`),
  );
  db.exec(
    `PRAGMA journal_mode=WAL; PRAGMA user_version=${schema}; CREATE TABLE t(v); INSERT INTO t VALUES ('kept');`,
  );
  db.close();
  return { main, worktree: join(main, '.worktrees/w') };
};

test('worktree setup links blobs and leaves the store to evidence init', async () => {
  // The main store's schema only matters for a copy.
  const { main, worktree } = repository(5);
  try {
    await prepareWorktreeArtifacts({ main, worktree, log: () => {} });
    const blob = 'artifacts/sha256/ab/abcd.html';
    assert.equal(
      statSync(join(worktree, blob)).ino,
      statSync(join(main, blob)).ino,
    );
    assert.equal(existsSync(join(worktree, 'artifacts/evidence')), false);
    assert.equal(
      existsSync(join(worktree, 'artifacts/.worktree-setup')),
      false,
    );
  } finally {
    rmSync(main, { recursive: true, force: true });
  }
});

test('worktree setup copies the store when its history is asked for', async () => {
  const { main, worktree } = repository();
  try {
    const resolved = resolveWorktrees(worktree);
    assert.equal(resolved.worktree, worktree);
    await prepareWorktreeArtifacts({
      ...resolved,
      history: true,
      log: () => {},
    });
    const blob = 'artifacts/sha256/ab/abcd.html';
    assert.equal(
      statSync(join(worktree, blob)).ino,
      statSync(join(main, blob)).ino,
    );
    const research = 'artifacts/research/day/notes.txt';
    assert.equal(
      statSync(join(worktree, research)).ino,
      statSync(join(main, research)).ino,
    );
    const store = 'artifacts/evidence/store-v4.sqlite';
    assert.notEqual(
      statSync(join(worktree, store)).ino,
      statSync(join(main, store)).ino,
    );
    const copy = new DatabaseSync(join(worktree, store), { readOnly: true });
    assert.deepEqual(
      { ...copy.prepare('SELECT v FROM t').get() },
      { v: 'kept' },
    );
    copy.close();
    await assert.rejects(
      prepareWorktreeArtifacts({
        ...resolved,
        history: true,
        log: () => {},
      }),
      /already exists/u,
    );
  } finally {
    rmSync(main, { recursive: true, force: true });
  }
});

test('worktree setup refuses the main checkout, symlinks and other schemas', async () => {
  const { main, worktree } = repository(5);
  try {
    assert.throws(() => resolveWorktrees(main), /is the main checkout/u);
    await assert.rejects(
      prepareWorktreeArtifacts({
        main,
        worktree,
        history: true,
        log: () => {},
      }),
      /has no .*store-v4\.sqlite.*current main/u,
    );
    // A dangling link would make SQLite create the store at its target.
    mkdirSync(join(worktree, 'artifacts/evidence'), { recursive: true });
    symlinkSync(
      join(main, 'missing.sqlite'),
      join(worktree, 'artifacts/evidence/store-v4.sqlite'),
    );
    await assert.rejects(
      prepareWorktreeArtifacts({ main, worktree, log: () => {} }),
      /is a symlink/u,
    );
    rmSync(join(worktree, 'artifacts'), { recursive: true });
    symlinkSync(join(main, 'artifacts'), join(worktree, 'artifacts'));
    await assert.rejects(
      prepareWorktreeArtifacts({ main, worktree, log: () => {} }),
      /is a symlink/u,
    );
  } finally {
    rmSync(main, { recursive: true, force: true });
  }
});
