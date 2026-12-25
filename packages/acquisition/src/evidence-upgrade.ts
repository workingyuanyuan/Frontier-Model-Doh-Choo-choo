/**
 * `pnpm evidence upgrade`: converts a schema 3 store, which repeated every
 * file and reference in every snapshot, to schema 4 (evidence-contents.ts).
 * Delete this file once no schema 3 store is left.
 *
 * The new store is built and proved in a file beside the old one, which stays
 * complete until the swap and is kept as `<store>.v3-retired` afterwards.
 */
import {
  existsSync,
  fsyncSync,
  linkSync,
  openSync,
  closeSync,
  renameSync,
  rmSync,
  statSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { writeSnapshotFile } from './evidence-contents.js';
import { EvidenceStore } from './evidence-store.js';

/**
 * Marks the replaced store. Every version of the code refuses it as newer
 * than supported, so a session that waited for the lock cannot write to it.
 * To go back: `PRAGMA user_version=3`, and rename the file.
 */
const RETIRED_SCHEMA = 3000;
const SNAPSHOT_COLUMNS =
  'seq,id,source_id,created_at,imported_at,provenance,digest';
const COPIED_TABLES = [
  'blobs',
  'captures',
  'current_snapshots',
  'processes',
  'export_journal',
  'attempts',
  'source_updates',
];

const sync = (path: string): void => {
  const fd = openSync(path, 'r');
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
};
const value = (db: DatabaseSync, sql: string): unknown =>
  Object.values(db.prepare(sql).get() ?? {})[0];

/** Fills an empty schema 4 store from the schema 3 one, in one transaction. */
const convert = (from: string, to: string): void => {
  const db = new DatabaseSync(to);
  try {
    // The file is discarded unless it is complete, so it needs no journal.
    db.exec('PRAGMA synchronous=OFF; PRAGMA journal_mode=OFF');
    db.prepare('ATTACH ? AS old').run(from);
    db.exec('BEGIN');
    const addSnapshot = db.prepare(
      `INSERT INTO main.snapshots(${SNAPSHOT_COLUMNS}) SELECT ${SNAPSHOT_COLUMNS} FROM old.snapshots WHERE seq=?`,
    );
    const texts = db.prepare('SELECT files FROM old.snapshots WHERE seq=?');
    // Only the numbers are read ahead: the rows hold gigabytes of text.
    for (const { seq, id } of db
      .prepare('SELECT seq,id FROM old.snapshots ORDER BY seq')
      .all() as Array<{ seq: number; id: string }>) {
      addSnapshot.run(seq);
      const { files } = texts.get(seq) as { files: string };
      for (const [file, text] of Object.entries(
        JSON.parse(files) as Record<string, string>,
      ))
        writeSnapshotFile(db, id, file, text);
    }
    for (const table of COPIED_TABLES)
      db.exec(
        `INSERT INTO main.${table} SELECT * FROM old.${table} ORDER BY rowid`,
      );
    // AUTOINCREMENT numbers of deleted rows are not handed out again.
    db.exec(
      `UPDATE main.sqlite_sequence SET seq=(SELECT o.seq FROM old.sqlite_sequence o WHERE o.name=sqlite_sequence.name)
       WHERE name IN (SELECT name FROM old.sqlite_sequence)`,
    );
    db.exec('COMMIT');
  } finally {
    db.close();
  }
  sync(to);
};

/** Throws unless both stores hold the same records, references and models. */
const proveEqual = (from: string, to: string): void => {
  const db = new DatabaseSync(to);
  try {
    db.exec('PRAGMA temp_store=MEMORY');
    db.prepare('ATTACH ? AS old').run(from);
    const pairs: Array<[string, string, string]> = [
      ...COPIED_TABLES.map((table): [string, string, string] => [
        table,
        `SELECT * FROM old.${table}`,
        `SELECT * FROM main.${table}`,
      ]),
      [
        'snapshots',
        `SELECT ${SNAPSHOT_COLUMNS} FROM old.snapshots`,
        `SELECT ${SNAPSHOT_COLUMNS} FROM main.snapshots`,
      ],
      [
        'references',
        'SELECT snapshot_id,file,hash FROM old.snapshot_refs',
        "SELECT f.snapshot_id,f.file,h.hash FROM main.snapshot_files f JOIN main.content_hashes h ON h.content_id=f.content_id WHERE f.file GLOB '*.json'",
      ],
      [
        'models',
        'SELECT snapshot_id,model FROM old.snapshot_models',
        "SELECT f.snapshot_id,m.model FROM main.snapshot_files f JOIN main.content_models m ON m.content_id=f.content_id WHERE f.file GLOB '*.json'",
      ],
    ];
    for (const [name, before, after] of pairs)
      for (const [left, right] of [
        [before, after],
        [after, before],
      ])
        if (value(db, `SELECT COUNT(*) FROM (${left} EXCEPT ${right})`) !== 0)
          throw new Error(`The converted store differs in: ${name}`);
  } finally {
    db.close();
  }
};

export function upgradeEvidenceStore(root: string, dbPath?: string) {
  const started = performance.now();
  const path = dbPath
    ? resolve(root, dbPath)
    : join(resolve(root), 'artifacts/evidence/store.sqlite');
  const retired = `${path}.v3-retired`;
  const staged = `${path}.upgrade.tmp`;
  const discardStaged = (): void => {
    for (const suffix of ['', '-wal', '-shm', '-journal'])
      rmSync(`${staged}${suffix}`, { force: true });
  };
  if (!existsSync(path)) throw new Error(`No evidence store at ${path}`);
  if (existsSync(retired))
    throw new Error(`${retired} already exists; move it away first`);

  const old = new DatabaseSync(path);
  try {
    const schema = value(old, 'PRAGMA user_version');
    if (schema !== 3 && schema !== RETIRED_SCHEMA)
      throw new Error(
        `Only schema 3 stores can be upgraded; this one has schema ${String(schema)}`,
      );
    // Leaving WAL mode needs the file to itself, so this finds any session
    // that has the store open. Taking the write lock then keeps others out.
    const claim = (): void => {
      let mode: unknown;
      try {
        mode = value(old, 'PRAGMA journal_mode=DELETE');
      } catch (error) {
        throw new Error(
          'Another process has the evidence store open; close it and rerun',
          { cause: error },
        );
      }
      if (mode !== 'delete')
        throw new Error(`Cannot leave WAL mode (${String(mode)})`);
    };
    claim();
    old.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL');
    old.exec('BEGIN IMMEDIATE');
    for (const table of ['source_updates', 'export_journal'])
      if (
        value(old, `SELECT COUNT(*) FROM ${table} WHERE state='pending'`) !== 0
      )
        throw new Error(
          `${table} has an interrupted operation. Run \`pnpm evidence recover\` with the code from before schema 4, then rerun`,
        );

    discardStaged();
    new EvidenceStore(root, staged).close();
    convert(path, staged);
    proveEqual(path, staged);
    // Each snapshot ID is a hash of its source, files and provenance, so with
    // equal IDs this proves that every file came through unchanged.
    const store = new EvidenceStore(root, staged);
    let report;
    try {
      report = store.verify({ databaseOnly: true });
    } finally {
      store.close();
    }
    if (!report.ok)
      throw new Error(
        `The converted store fails verification: ${JSON.stringify(report.issues.slice(0, 5))}`,
      );

    old.exec(`PRAGMA user_version=${RETIRED_SCHEMA}`);
    old.exec('COMMIT');
    claim();
    old.close();
    sync(staged);
    const bytes = { before: statSync(path).size, after: statSync(staged).size };
    // A link and a rename: there is no moment without a store, which the next
    // command would answer by creating an empty one.
    linkSync(path, retired);
    renameSync(staged, path);
    rmSync(`${path}.verify-cache.json`, { force: true });
    sync(dirname(path));
    return {
      schema: 4,
      snapshots: report.snapshots,
      captures: report.captures,
      bytes,
      retired,
      elapsedMs: Math.round(performance.now() - started),
    };
  } catch (error) {
    if (old.isOpen) {
      if (old.isTransaction) old.exec('ROLLBACK');
      old.close();
    }
    discardStaged();
    throw error;
  }
}
