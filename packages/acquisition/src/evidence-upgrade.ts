/**
 * `pnpm evidence upgrade`: converts a schema 3 store, which repeated every
 * file and reference in every snapshot, to schema 4 (evidence-contents.ts).
 * Delete this file once no schema 3 store is left.
 *
 * The new store gets its own file name and appears there only when it is
 * complete and proved equal. The old file stays where it is, marked retired.
 */
import {
  closeSync,
  existsSync,
  fsyncSync,
  linkSync,
  openSync,
  rmSync,
  statSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  contentText,
  digest,
  hashReferences,
  writeSnapshotFile,
  type ContentRow,
} from './evidence-contents.js';
import { EvidenceStore, OLD_STORE_PATH, STORE_PATH } from './evidence-store.js';

/**
 * Marks the replaced store: schema 3 code refuses it as newer than supported,
 * so an old checkout cannot add records that the new store would lack.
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

/**
 * Locks everyone else out of the old store until `db` closes. Leaving WAL mode
 * fails while any other session has the file open, and in the exclusive
 * locking mode the write lock outlives its transaction.
 */
const claim = (db: DatabaseSync): void => {
  try {
    db.exec('PRAGMA journal_mode=DELETE; PRAGMA locking_mode=EXCLUSIVE');
    db.exec('BEGIN EXCLUSIVE; COMMIT');
  } catch (error) {
    throw new Error(
      'Another process has the evidence store open; close it and rerun',
      { cause: error },
    );
  }
  // A session that came in between the two steps has turned WAL back on.
  if (value(db, 'PRAGMA journal_mode') !== 'delete')
    throw new Error('Another process opened the evidence store; rerun');
};

/** Copies the old store into the attached, empty `new` one. */
const convert = (db: DatabaseSync): void => {
  db.exec('BEGIN');
  const addSnapshot = db.prepare(
    `INSERT INTO new.snapshots(${SNAPSHOT_COLUMNS}) SELECT ${SNAPSHOT_COLUMNS} FROM main.snapshots WHERE seq=?`,
  );
  const texts = db.prepare('SELECT files FROM main.snapshots WHERE seq=?');
  // Only the numbers are read ahead: the rows hold gigabytes of text.
  for (const { seq, id } of db
    .prepare('SELECT seq,id FROM main.snapshots ORDER BY seq')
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
      `INSERT INTO new.${table} SELECT * FROM main.${table} ORDER BY rowid`,
    );
  // AUTOINCREMENT numbers of deleted rows must not be handed out again.
  db.exec(`DELETE FROM new.sqlite_sequence WHERE name<>'contents';
    INSERT INTO new.sqlite_sequence(name,seq) SELECT name,seq FROM main.sqlite_sequence`);
  db.exec('COMMIT');
};

/**
 * Schema 4 finds JSON pointers again on demand, so what it finds must be what
 * schema 3 stored for each file of each snapshot, and nothing may be left over.
 */
const provePointers = (db: DatabaseSync): void => {
  const fingerprint = (
    refs: Array<{ pointer?: unknown; hash?: unknown }>,
  ): string =>
    digest(
      refs
        .map(({ pointer, hash }) => JSON.stringify([pointer, hash]))
        .sort()
        .join('\n'),
    );
  const content = db.prepare('SELECT * FROM new.contents WHERE id=?');
  const stored = db.prepare(
    'SELECT pointer,hash FROM main.snapshot_refs WHERE snapshot_id=? AND file=?',
  );
  const derived = new Map<number, string>();
  let rows = 0;
  for (const { snapshot_id, file, content_id } of db
    .prepare(
      "SELECT snapshot_id,file,content_id FROM new.snapshot_files WHERE file GLOB '*.json'",
    )
    .all() as Array<{
    snapshot_id: string;
    file: string;
    content_id: number;
  }>) {
    let expected = derived.get(content_id);
    if (!expected) {
      const row = content.get(content_id) as unknown as ContentRow;
      expected = fingerprint(hashReferences(contentText(row)));
      derived.set(content_id, expected);
    }
    const refs = stored.all(snapshot_id, file);
    rows += refs.length;
    if (fingerprint(refs) !== expected)
      throw new Error(
        `The old store's references of ${snapshot_id} ${file} differ from its text`,
      );
  }
  if (rows !== value(db, 'SELECT COUNT(*) FROM main.snapshot_refs'))
    throw new Error('The old store has references outside its JSON files');
};

/** Throws unless both stores hold the same records, references and models. */
const proveEqual = (db: DatabaseSync): void => {
  const pairs: Array<[string, string, string]> = [
    ...[...COPIED_TABLES, 'sqlite_sequence'].map(
      (table): [string, string, string] => [
        table,
        `SELECT * FROM main.${table}`,
        // `contents` is numbered only in the new store.
        `SELECT * FROM new.${table}${table === 'sqlite_sequence' ? " WHERE name<>'contents'" : ''}`,
      ],
    ),
    [
      'snapshots',
      `SELECT ${SNAPSHOT_COLUMNS} FROM main.snapshots`,
      `SELECT ${SNAPSHOT_COLUMNS} FROM new.snapshots`,
    ],
    [
      'models',
      'SELECT snapshot_id,model FROM main.snapshot_models',
      "SELECT f.snapshot_id,m.model FROM new.snapshot_files f JOIN new.content_models m ON m.content_id=f.content_id WHERE f.file GLOB '*.json'",
    ],
  ];
  for (const [name, before, after] of pairs)
    for (const [left, right] of [
      [before, after],
      [after, before],
    ])
      if (value(db, `SELECT COUNT(*) FROM (${left} EXCEPT ${right})`) !== 0)
        throw new Error(`The converted store differs in: ${name}`);
  provePointers(db);
};

export function upgradeEvidenceStore(root: string) {
  const started = performance.now();
  const from = join(resolve(root), OLD_STORE_PATH);
  const to = join(resolve(root), STORE_PATH);
  const staged = `${to}.tmp`;
  const discardStaged = (): void => {
    for (const suffix of ['', '-wal', '-shm', '-journal'])
      rmSync(`${staged}${suffix}`, { force: true });
  };
  if (existsSync(to))
    throw new Error(`${to} already exists: this store is upgraded`);
  if (!existsSync(from)) throw new Error(`No evidence store at ${from}`);

  const db = new DatabaseSync(from);
  try {
    claim(db);
    const schema = value(db, 'PRAGMA user_version');
    // Converting again would drop everything recorded since. A run can also
    // stop just before the new store appears, but only a person can tell.
    if (schema === RETIRED_SCHEMA)
      throw new Error(
        `${from} was already replaced by ${to}, which is missing. Restore that file, or see docs/EVIDENCE_STORE.md if an upgrade was interrupted`,
      );
    if (schema !== 3)
      throw new Error(
        `Only schema 3 stores can be upgraded; this one has schema ${String(schema)}`,
      );
    for (const table of ['source_updates', 'export_journal'])
      if (
        value(db, `SELECT COUNT(*) FROM ${table} WHERE state='pending'`) !== 0
      )
        throw new Error(
          `${table} has an interrupted operation. Run \`pnpm evidence recover\` with the code from before schema 4, then rerun`,
        );
    if (value(db, 'PRAGMA integrity_check(1)') !== 'ok')
      throw new Error('The old store fails its integrity check');
    // Only the run that holds the old store may touch the staged file.
    try {
      discardStaged();
      // SQLite would replay a log left by a removed store into the new one.
      for (const suffix of ['-wal', '-shm', '-journal'])
        rmSync(`${to}${suffix}`, { force: true });
      new EvidenceStore(root, staged).close();
      db.exec('PRAGMA temp_store=MEMORY; PRAGMA foreign_keys=ON');
      db.prepare('ATTACH ? AS new').run(staged);
      // An incomplete staged file is discarded, and a complete one is synced.
      db.exec('PRAGMA new.synchronous=OFF');
      convert(db);
      proveEqual(db);
      db.exec('DETACH new');
      // A snapshot ID is a hash of the source, files and provenance. The IDs
      // are equal, so this proves that every file came through unchanged.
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
      sync(staged);
      db.exec(`PRAGMA synchronous=FULL; PRAGMA user_version=${RETIRED_SCHEMA}`);
      // Unlike a rename, a link never replaces a store created meanwhile.
      linkSync(staged, to);
      sync(dirname(to));
      rmSync(staged);
      return {
        schema: 4,
        store: to,
        snapshots: report.snapshots,
        captures: report.captures,
        bytes: { before: statSync(from).size, after: statSync(to).size },
        retired: from,
        elapsedMs: Math.round(performance.now() - started),
      };
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK');
      discardStaged();
      throw error;
    }
  } finally {
    db.close();
  }
}
