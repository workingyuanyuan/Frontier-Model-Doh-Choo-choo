import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, it } from 'vitest';

import { runEvidenceCommand } from './evidence-cli.js';
import { hashReferences } from './evidence-contents.js';
import { EvidenceStore, OLD_STORE_PATH } from './evidence-store.js';
import { upgradeEvidenceStore } from './evidence-upgrade.js';

const HASH = `sha256:${'a'.repeat(64)}`;
const FILES = {
  'models.json': JSON.stringify([{ rawName: 'model-a', 'a/b': [HASH, HASH] }]),
  'notes.md': HASH,
};
let root: string;
let path: string;
let old: string;

/** Rewrites a store the way schema 3 kept it: whole snapshots, every pointer. */
const downgrade = (): void => {
  const db = new DatabaseSync(old);
  db.prepare('ATTACH ? AS new').run(path);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE snapshots (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, source_id TEXT NOT NULL,
      created_at TEXT, imported_at TEXT NOT NULL, files TEXT NOT NULL, provenance TEXT NOT NULL, digest TEXT NOT NULL);
    CREATE TABLE snapshot_refs (snapshot_id TEXT, hash TEXT, file TEXT, pointer TEXT);
    CREATE TABLE snapshot_models (snapshot_id TEXT, model TEXT);`);
  for (const { sql } of db
    .prepare(
      "SELECT sql FROM new.sqlite_master WHERE type='table' AND name IN ('blobs','captures','current_snapshots','processes','export_journal','attempts','source_updates') ORDER BY rowid",
    )
    .all() as Array<{ sql: string }>)
    db.exec(sql);
  // Never written, `attempts` has no AUTOINCREMENT entry in the old store.
  for (const table of ['blobs', 'captures', 'processes'])
    db.exec(`INSERT INTO main.${table} SELECT * FROM new.${table}`);
  for (const { id } of db.prepare('SELECT id FROM new.snapshots').all()) {
    db.prepare(
      'INSERT INTO main.snapshots SELECT seq,id,source_id,created_at,imported_at,?,provenance,digest FROM new.snapshots WHERE id=?',
    ).run(JSON.stringify(FILES), id!);
    for (const { pointer, hash } of hashReferences(FILES['models.json']))
      db.prepare('INSERT INTO snapshot_refs VALUES(?,?,?,?)').run(
        id!,
        hash,
        'models.json',
        pointer,
      );
    db.prepare("INSERT INTO snapshot_models VALUES(?,'model-a')").run(id!);
  }
  db.exec(`INSERT INTO main.current_snapshots SELECT * FROM new.current_snapshots;
    PRAGMA user_version=3`);
  db.close();
  rmSync(path);
};
const contents = () => {
  const store = new EvidenceStore(root);
  try {
    return {
      snapshots: store.snapshots(),
      byModel: store.snapshots({ model: 'model-a' }),
      references: store.references(HASH),
      current: store.currentSnapshot('example'),
    };
  } finally {
    store.close();
  }
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'evidence-upgrade-'));
  const store = new EvidenceStore(root);
  path = store.dbPath;
  old = join(root, OLD_STORE_PATH);
  for (const revision of ['a', 'b'])
    store.setCurrentSnapshot(
      store.importSnapshot('example', FILES, { kind: 'git', revision }),
    );
  store.close();
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it('converts a schema 3 store without changing what it answers', () => {
  const before = contents();
  expect(before.references).toHaveLength(4);
  downgrade();
  expect(() => new EvidenceStore(root)).toThrow('pnpm evidence upgrade');

  const { value } = runEvidenceCommand(['upgrade', '--root', root]);
  expect(value).toMatchObject({ schema: 4, snapshots: 2 });
  expect(contents()).toEqual(before);
  // The old store is kept, and no version of the code opens it by mistake.
  expect(() => new EvidenceStore(root, old)).toThrow('newer than supported');
  expect(() => upgradeEvidenceStore(root)).toThrow('is upgraded');

  // Records made since the upgrade would be lost by converting again.
  rmSync(path);
  expect(() => new EvidenceStore(root)).toThrow('pnpm evidence upgrade');
  expect(() => upgradeEvidenceStore(root)).toThrow('already replaced');
});

it('leaves the schema 3 store in place when it cannot prove or claim it', () => {
  downgrade();
  const other = new DatabaseSync(old);
  other.prepare('SELECT COUNT(*) FROM snapshots').get();
  expect(() => upgradeEvidenceStore(root)).toThrow('Another process');
  // The same hash stays cited elsewhere in the file; only one place is lost.
  other.exec("UPDATE snapshot_refs SET pointer='/9' WHERE rowid=1");
  other.close();
  expect(() => upgradeEvidenceStore(root)).toThrow('references of');

  const db = new DatabaseSync(old);
  db.exec("UPDATE snapshot_refs SET pointer='/0/a~1b/0' WHERE rowid=1");
  // A text that no longer matches its snapshot ID.
  db.exec("UPDATE snapshots SET files=replace(files,'model-a','model-a ')");
  db.exec("UPDATE snapshot_models SET model='model-a '");
  db.close();
  expect(() => upgradeEvidenceStore(root)).toThrow('corrupt-snapshot');
  expect(existsSync(`${path}.tmp`)).toBe(false);
  expect(existsSync(path)).toBe(false);
  expect(() => new EvidenceStore(root)).toThrow('pnpm evidence upgrade');
});
