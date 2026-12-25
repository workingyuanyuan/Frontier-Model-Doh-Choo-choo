import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync,
  copyFileSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  EvidenceRecordSchema,
  type EvidenceRecord,
} from '@llm-bench/benchmark-data';

import {
  CONTENT_TABLES,
  contentIndex,
  contentText,
  digest,
  hashReferences,
  readSnapshotFiles,
  writeSnapshotFile,
  type ContentRow,
} from './evidence-contents.js';

export interface EvidenceProvenance {
  kind: string;
  revision?: string;
  createdAt?: string;
}
export interface EvidenceQuery {
  sourceId?: string;
  model?: string;
  from?: string;
  to?: string;
  hash?: string;
  offset?: number;
  limit?: number;
}
export interface CaptureHttp {
  status?: number;
  headers?: Record<string, string>;
}
export interface StoredCapture {
  id: string;
  record: EvidenceRecord;
  http: CaptureHttp;
  provenance: EvidenceProvenance;
}
export interface StoredSnapshot {
  id: string;
  sourceId: string;
  files: Record<string, string>;
  provenance: EvidenceProvenance;
  createdAt: string | null;
}
export interface EvidenceReference {
  snapshotId: string;
  sourceId: string;
  file: string;
  pointer: string;
  hash: string;
}
export interface ProcessInput {
  sourceId: string;
  inputs: EvidenceRecord[];
  parserVersion: string;
  config: unknown;
}
export interface ProcessLookup {
  hit: boolean;
  reason: string;
  key: string;
  snapshotId?: string;
  files?: Record<string, string>;
}
export interface VerificationIssue {
  kind: string;
  hash?: string;
  path?: string;
  snapshotId?: string;
  message: string;
}
export interface VerifyOptions {
  /**
   * Read and refresh the verification cache beside the database. With a
   * usable cache the check is incremental: SQLite runs `quick_check`, blobs
   * whose file signature is unchanged are not hashed again, and only the
   * snapshots and file contents that SQL wrote since the last passing check
   * (counted by triggers) are decoded. Byte-level damage that bypasses SQL
   * waits for the full check, which runs when there is no usable cache, the
   * schema changed, or the last full check is older than
   * FULL_VERIFY_INTERVAL_MS.
   */
  cache?: boolean;
  /** Run the full check even when the cache is usable. */
  full?: boolean;
  /** Skip the raw files: the upgrade changes only the database. */
  databaseOnly?: boolean;
  /** Clock override for tests. */
  now?: number;
}
export interface VerificationReport {
  ok: boolean;
  mode: 'full' | 'incremental';
  blobs: number;
  captures: number;
  snapshots: number;
  unknown: number;
  issues: VerificationIssue[];
}
interface SnapshotRow {
  id: string;
  source_id: string;
  provenance: string;
  created_at: string | null;
  digest: string;
}
interface BlobRow {
  hash: string;
  path: string;
  size: number | null;
}
interface BackupManifest {
  version: 1;
  database: { path: string; sha256: string; bytes: number };
  blobs: Array<{ path: string; sha256: string; bytes: number }>;
  unknown: Array<{ hash: string; path: string }>;
}

/** The files a source had when an update began, and what the update wrote. */
interface SourceBaseline {
  exists: boolean;
  /** Path to base64 contents. */
  files: Record<string, string>;
  currentSnapshotId?: string | null;
  /** Path to digest, once `recordSourceUpdateOutput` ran. */
  written?: Record<string, string>;
}
interface SourceUpdate {
  id: string;
  baselines: Record<string, SourceBaseline>;
}
export interface EvidenceStoreOptions {
  /**
   * Settle what a dead process left behind, which can rewrite `data/sources`.
   * Turn it off where the caller only reads or records evidence.
   */
  recover?: boolean;
}

const SCHEMA_VERSION = 4;
/**
 * Each schema has its own file. Replacing a database file that another session
 * may have open can corrupt it, so an upgrade writes a new one instead.
 */
export const STORE_PATH = `artifacts/evidence/store-v${SCHEMA_VERSION}.sqlite`;
/** Schemas 1 to 3; `pnpm evidence upgrade` converts it. */
export const OLD_STORE_PATH = 'artifacts/evidence/store.sqlite';
/** Where `recover --restore-baseline` puts copies of the files it replaces. */
const REPLACED_PATH = 'artifacts/evidence/replaced';
/** A file the store was still writing when its process died. */
const STORE_TEMPORARY = /\.evidence-[0-9a-f-]{36}\.tmp$/u;
const VERIFY_CACHE_VERSION = 4;
/**
 * Every SQL write to the rows a snapshot or content check reads bumps that
 * snapshot's or content's counter, so an incremental verify finds what changed
 * without reading the rest. The counters can only grow, so an edit cannot be
 * hidden by resetting one. Verify requires these exact texts: changing any of
 * them needs a schema migration that recreates the triggers.
 */
const CHANGE_TRIGGERS: Record<string, string> = Object.fromEntries(
  (
    [
      ['snapshot_changes', 'snapshot_id', 'snapshots', 'id'],
      ['snapshot_changes', 'snapshot_id', 'snapshot_files', 'snapshot_id'],
      ['content_changes', 'content_id', 'contents', 'id'],
      ['content_changes', 'content_id', 'content_hashes', 'content_id'],
      ['content_changes', 'content_id', 'content_models', 'content_id'],
    ] as const
  ).flatMap(([counters, key, table, column]) => {
    // Not an upsert: that would also fire the `_no_replace` guard.
    const bump = (row: 'OLD' | 'NEW') =>
      `INSERT INTO ${counters}(${key},n) SELECT ${row}.${column},0 WHERE NOT EXISTS(SELECT 1 FROM ${counters} WHERE ${key}=${row}.${column}); UPDATE ${counters} SET n=n+1 WHERE ${key}=${row}.${column};`;
    return [
      [
        `${table}_count_insert`,
        `CREATE TRIGGER ${table}_count_insert AFTER INSERT ON ${table} BEGIN ${bump('NEW')} END`,
      ],
      [
        `${table}_count_update`,
        `CREATE TRIGGER ${table}_count_update AFTER UPDATE ON ${table} BEGIN ${bump('OLD')} ${bump('NEW')} END`,
      ],
      [
        `${table}_count_delete`,
        `CREATE TRIGGER ${table}_count_delete AFTER DELETE ON ${table} BEGIN ${bump('OLD')} END`,
      ],
      [
        `${counters}_no_delete`,
        `CREATE TRIGGER ${counters}_no_delete BEFORE DELETE ON ${counters} BEGIN SELECT RAISE(ABORT,'change counters only grow'); END`,
      ],
      // REPLACE deletes a row without firing its delete trigger.
      [
        `${counters}_no_replace`,
        `CREATE TRIGGER ${counters}_no_replace BEFORE INSERT ON ${counters} WHEN EXISTS(SELECT 1 FROM ${counters} WHERE ${key}=NEW.${key}) BEGIN SELECT RAISE(ABORT,'change counters only grow'); END`,
      ],
      [
        `${counters}_only_grow`,
        `CREATE TRIGGER ${counters}_only_grow BEFORE UPDATE ON ${counters} WHEN NEW.n <= OLD.n OR NEW.${key} IS NOT OLD.${key} BEGIN SELECT RAISE(ABORT,'change counters only grow'); END`,
      ],
    ];
  }),
);
/** Silent disk corruption only shows up in a full check; bound its age. */
export const FULL_VERIFY_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
interface VerifyCache {
  version: number;
  schemaVersion: number;
  /** SQLite's own `schema_version`: any DDL, VACUUM or restore changes it. */
  sqliteSchemaVersion: number;
  /** The database file's device and inode: a replaced file is checked in full. */
  database: string;
  fullAt: string;
  blobs: Record<string, { hash: string; signature: string }>;
  /** Each snapshot's and content's change counter when it last passed. */
  snapshots: Record<string, number>;
  contents: Record<string, number>;
}
/** Changes whenever the file is rewritten, replaced, resized or touched. */
const fileSignature = (path: string): { signature: string; size: bigint } => {
  const info = statSync(path, { bigint: true });
  return {
    signature: `${info.dev}:${info.ino}:${info.size}:${info.mtimeNs}:${info.ctimeNs}`,
    size: info.size,
  };
};
const fileDescriptor = (path: string): { sha256: string; bytes: number } => {
  const fd = openSync(path, 'r');
  const hash = createHash('sha256');
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  let bytes = 0;
  try {
    while (true) {
      const count = readSync(fd, buffer, 0, buffer.length, null);
      if (!count) break;
      hash.update(buffer.subarray(0, count));
      bytes += count;
    }
  } finally {
    closeSync(fd);
  }
  return { sha256: `sha256:${hash.digest('hex')}`, bytes };
};
const durableCopy = (source: string, target: string): void => {
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(source, target);
  const fd = openSync(target, 'r');
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
};
const canonical = (value: unknown): string => {
  const normalize = (item: unknown): unknown => {
    if (Array.isArray(item)) return item.map(normalize);
    if (item !== null && typeof item === 'object')
      return Object.fromEntries(
        Object.entries(item)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, val]) => [key, normalize(val)]),
      );
    return item;
  };
  return JSON.stringify(normalize(value)) ?? 'null';
};
const parse = <T>(value: string): T => JSON.parse(value) as T;
const portable = (path: string): string => path.split(sep).join('/');
const safeRelative = (path: string): string => {
  if (
    !path ||
    isAbsolute(path) ||
    path.includes('\\') ||
    path.includes('\0') ||
    path.split('/').some((part) => part === '..' || part === '')
  ) {
    throw new Error(`Unsafe relative path: ${path}`);
  }
  return path;
};
const inside = (root: string, path: string): string => {
  const target = resolve(root, safeRelative(path));
  if (!target.startsWith(`${resolve(root)}${sep}`))
    throw new Error(`Path escapes root: ${path}`);
  // Existing symlinks must not redirect reads or writes beyond the configured root.
  let ancestor = target;
  while (!existsSync(ancestor)) ancestor = dirname(ancestor);
  const actual = realpathSync(ancestor);
  const actualRoot = realpathSync(root);
  if (actual !== actualRoot && !actual.startsWith(`${actualRoot}${sep}`))
    throw new Error(`Path escapes root through a symlink: ${path}`);
  return target;
};
const durableWrite = (path: string, bytes: string | Uint8Array): void => {
  mkdirSync(dirname(path), { recursive: true });
  const fd = openSync(path, 'w');
  try {
    writeFileSync(fd, bytes);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
};
const syncDirectory = (directory: string): void => {
  const fd = openSync(directory, 'r');
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
};
const normalizeFiles = (
  files: Record<string, string>,
): Record<string, string> => {
  for (const [name, contents] of Object.entries(files)) {
    safeRelative(name);
    if (typeof contents !== 'string')
      throw new Error(`Snapshot file must contain text: ${name}`);
    if (name.endsWith('.json')) JSON.parse(contents);
  }
  const sorted = Object.entries(files).sort(([a], [b]) => a.localeCompare(b));
  // The order is part of the snapshot's hash, so it must not be ambiguous.
  if (sorted.some(([name], i) => i && !sorted[i - 1]![0].localeCompare(name)))
    throw new Error('Snapshot file names differ only in Unicode form');
  return Object.fromEntries(sorted);
};
const sourceName = (sourceId: string): string => {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(sourceId))
    throw new Error(`Invalid source ID: ${sourceId}`);
  return sourceId;
};
const listFiles = (
  files: Array<{ sourceId: string; file: string }>,
): string => {
  const shown = files
    .slice(0, 10)
    .map(({ sourceId, file }) => `data/sources/${sourceId}/${file}`)
    .join(', ');
  return files.length > 10 ? `${shown} and ${files.length - 10} more` : shown;
};
export const embeddedRecords = (
  files: Record<string, string>,
): EvidenceRecord[] => {
  const records = new Map<string, EvidenceRecord>();
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      if (
        'schemaVersion' in value &&
        value.schemaVersion === 'evidence-record-v1'
      ) {
        const record = EvidenceRecordSchema.parse(value);
        records.set(canonical(record), record);
      }
      Object.values(value).forEach(walk);
    }
  };
  for (const [file, contents] of Object.entries(files))
    if (file.endsWith('.json')) walk(JSON.parse(contents));
  return [...records.values()];
};
/**
 * A snapshot's ID, the hash of `canonical({ files, provenance, sourceId })`,
 * and the hash of `canonical(files)`. The files run to megabytes, so they are
 * serialized once for both.
 */
const snapshotHashes = (
  sourceId: string,
  files: Record<string, string>,
  provenance: EvidenceProvenance,
): { id: string; digest: string } => {
  const body = Buffer.from(canonical(files));
  const id = createHash('sha256')
    .update('{"files":')
    .update(body)
    .update(
      `,"provenance":${canonical(provenance)},"sourceId":${canonical(sourceId)}}`,
    )
    .digest('hex');
  return { id: `sha256:${id}`, digest: digest(body) };
};

const UPGRADE_HINT = `this evidence store must be converted to schema ${SCHEMA_VERSION} first: run \`pnpm evidence upgrade\` (docs/EVIDENCE_STORE.md)`;

/** References and models count only in files named `.json`. */
const JSON_FILE = "f.file GLOB '*.json'";
const SNAPSHOTS_WITH_MODEL = `SELECT f.snapshot_id FROM content_models m JOIN snapshot_files f ON f.content_id=m.content_id WHERE m.model=? AND ${JSON_FILE}`;

/** SQLite owns acquisition history; source JSON files remain portable projections. */
export class EvidenceStore {
  readonly root: string;
  readonly dbPath: string;
  private readonly db: DatabaseSync;
  private readonly verifiedImports = new Map<
    string,
    { signature: string; hash: string }
  >();

  constructor(
    root: string,
    dbPath?: string,
    { recover = true }: EvidenceStoreOptions = {},
  ) {
    this.root = resolve(root);
    mkdirSync(this.root, { recursive: true });
    this.dbPath = dbPath
      ? resolve(this.root, dbPath)
      : join(this.root, STORE_PATH);
    // An empty store beside the old one would look like lost history.
    if (
      !dbPath &&
      !existsSync(this.dbPath) &&
      existsSync(join(this.root, OLD_STORE_PATH))
    )
      throw new Error(`${OLD_STORE_PATH}: ${UPGRADE_HINT}`);
    mkdirSync(dirname(this.dbPath), { recursive: true });
    this.db = new DatabaseSync(this.dbPath);
    try {
      this.db.exec(
        'PRAGMA foreign_keys=ON; PRAGMA busy_timeout=15000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;',
      );
      this.migrate();
      if (recover) {
        this.recoverSourceUpdates();
        this.recoverExports();
      }
    } catch (error) {
      this.db.close();
      throw error;
    }
  }

  close(): void {
    this.db.close();
  }

  private transaction<T>(work: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  private migrate(): void {
    this.transaction(() => {
      const version = Number(
        (
          this.db.prepare('PRAGMA user_version').get() as {
            user_version: number;
          }
        ).user_version,
      );
      if (version > SCHEMA_VERSION)
        throw new Error(
          `Evidence store schema ${version} is newer than supported schema ${SCHEMA_VERSION}`,
        );
      if (version === SCHEMA_VERSION) return;
      if (version > 0) throw new Error(`Schema ${version}: ${UPGRADE_HINT}`);
      this.db.exec(`
        CREATE TABLE blobs (hash TEXT NOT NULL, path TEXT NOT NULL, size INTEGER, PRIMARY KEY(hash,path));
        CREATE TABLE captures (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, hash TEXT NOT NULL,
          source_id TEXT NOT NULL, retrieved_at TEXT NOT NULL, record TEXT NOT NULL, http TEXT NOT NULL, provenance TEXT NOT NULL);
        CREATE INDEX captures_source_time ON captures(source_id,retrieved_at,seq);
        CREATE INDEX captures_hash ON captures(hash);
        CREATE TABLE snapshots (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, source_id TEXT NOT NULL,
          created_at TEXT, imported_at TEXT NOT NULL, provenance TEXT NOT NULL, digest TEXT NOT NULL);
        CREATE INDEX snapshots_source_time ON snapshots(source_id,created_at,seq);
        ${CONTENT_TABLES}
        CREATE TABLE current_snapshots (source_id TEXT PRIMARY KEY, snapshot_id TEXT NOT NULL REFERENCES snapshots(id));
        CREATE TABLE processes (key TEXT PRIMARY KEY, source_id TEXT NOT NULL, inputs TEXT NOT NULL, parser_version TEXT NOT NULL,
          config TEXT NOT NULL, snapshot_id TEXT NOT NULL REFERENCES snapshots(id));
        CREATE TABLE export_journal (id TEXT PRIMARY KEY, snapshot_id TEXT NOT NULL REFERENCES snapshots(id), destination TEXT NOT NULL,
          state TEXT NOT NULL CHECK(state IN ('pending','complete')));
        CREATE TABLE attempts (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, source_id TEXT NOT NULL, retrieved_at TEXT NOT NULL, request_url TEXT NOT NULL, error TEXT NOT NULL, status INTEGER);
        CREATE INDEX attempts_source_time ON attempts(source_id,retrieved_at,seq);
        CREATE TABLE source_updates (id TEXT PRIMARY KEY, owner_pid INTEGER NOT NULL, owner_identity TEXT NOT NULL, baselines TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('pending','complete','aborted')));
        CREATE TABLE snapshot_changes (snapshot_id TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID;
        CREATE TABLE content_changes (content_id INTEGER PRIMARY KEY, n INTEGER NOT NULL);
      `);
      for (const sql of Object.values(CHANGE_TRIGGERS)) this.db.exec(sql);
      this.db.exec(`PRAGMA user_version=${SCHEMA_VERSION}`);
    });
  }

  private registerRecord(record: EvidenceRecord, requireBytes = false): void {
    EvidenceRecordSchema.parse(record);
    if (record.id !== record.sha256)
      throw new Error('Evidence ID must equal its content hash');
    const path = inside(this.root, record.artifactPath);
    if (!existsSync(path) && requireBytes)
      throw new Error(`Missing evidence blob: ${record.artifactPath}`);
    if (existsSync(path)) {
      const { signature, size } = fileSignature(path);
      const verified = this.verifiedImports.get(path);
      if (
        requireBytes ||
        verified?.signature !== signature ||
        verified.hash !== record.sha256 ||
        size !== BigInt(record.byteLength)
      ) {
        const descriptor = fileDescriptor(path);
        if (
          descriptor.sha256 !== record.sha256 ||
          descriptor.bytes !== record.byteLength
        )
          throw new Error(`Corrupt evidence blob: ${record.artifactPath}`);
        this.verifiedImports.set(path, { signature, hash: descriptor.sha256 });
      }
      if (requireBytes) {
        const fd = openSync(path, 'r');
        try {
          fsyncSync(fd);
        } finally {
          closeSync(fd);
        }
        syncDirectory(dirname(path));
      }
    }
    this.db
      .prepare(
        'INSERT INTO blobs(hash,path,size) VALUES(?,?,?) ON CONFLICT(hash,path) DO UPDATE SET size=excluded.size',
      )
      .run(record.sha256, record.artifactPath, record.byteLength);
  }

  recordCapture(record: EvidenceRecord, http: CaptureHttp = {}): string {
    const id = `capture:${randomUUID()}`;
    return this.transaction(() => {
      this.registerRecord(record, true);
      this.db
        .prepare(
          'INSERT INTO captures(id,hash,source_id,retrieved_at,record,http,provenance) VALUES(?,?,?,?,?,?,?)',
        )
        .run(
          id,
          record.sha256,
          record.sourceId,
          record.retrievedAt,
          canonical(record),
          canonical(http),
          canonical({ kind: 'capture' }),
        );
      return id;
    });
  }

  /** Imports retain the observation timestamp; the same historical event imports once. */
  importCapture(
    record: EvidenceRecord,
    provenance: EvidenceProvenance = { kind: 'import' },
  ): string {
    const id = `capture:${digest(canonical(record)).slice(7)}`;
    return this.transaction(() => {
      this.registerRecord(record);
      this.db
        .prepare(
          'INSERT OR IGNORE INTO captures(id,hash,source_id,retrieved_at,record,http,provenance) VALUES(?,?,?,?,?,?,?)',
        )
        .run(
          id,
          record.sha256,
          record.sourceId,
          record.retrievedAt,
          canonical(record),
          '{}',
          canonical(provenance),
        );
      return id;
    });
  }

  importBlob(path: string): string {
    const target = inside(this.root, path);
    const descriptor = fileDescriptor(target);
    const hash = descriptor.sha256;
    // Content-addressed filenames are also evidence and must agree with the bytes.
    const filenameHash = /(?:^|\/)([a-f0-9]{64})(?:\.[^/]*)?$/.exec(path)?.[1];
    if (filenameHash && hash !== `sha256:${filenameHash}`)
      throw new Error(`Corrupt evidence blob: ${path}`);
    this.db
      .prepare(
        'INSERT INTO blobs(hash,path,size) VALUES(?,?,?) ON CONFLICT(hash,path) DO UPDATE SET size=excluded.size',
      )
      .run(hash, path, descriptor.bytes);
    return hash;
  }

  scanArtifacts(): { added: number; files: number } {
    let added = 0;
    let files = 0;
    const directory = join(this.root, 'artifacts/sha256');
    const walk = (path: string): void => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        const child = join(path, entry.name);
        if (entry.isDirectory()) walk(child);
        else if (entry.isFile()) {
          const portablePath = portable(relative(this.root, child));
          if (
            !this.db
              .prepare('SELECT 1 FROM blobs WHERE path=?')
              .get(portablePath)
          )
            added++;
          this.importBlob(portablePath);
          files++;
        }
      }
    };
    if (existsSync(directory)) this.transaction(() => walk(directory));
    return { added, files };
  }

  importSnapshot(
    sourceId: string,
    files: Record<string, string>,
    provenance: EvidenceProvenance,
  ): string {
    sourceName(sourceId);
    const normalized = normalizeFiles(files);
    if (!provenance.kind)
      throw new Error('Snapshot provenance kind is required');
    const { id, digest: filesDigest } = snapshotHashes(
      sourceId,
      normalized,
      provenance,
    );
    const evidence = embeddedRecords(normalized);
    const createdAt =
      provenance.createdAt ??
      evidence
        .map((record) => record.retrievedAt)
        .sort()
        .at(-1) ??
      null;
    this.transaction(() => {
      for (const record of evidence) {
        this.registerRecord(record);
        const captureId = `capture:${digest(canonical(record)).slice(7)}`;
        if (
          !this.db
            .prepare(
              'SELECT 1 FROM captures WHERE hash=? AND source_id=? AND retrieved_at=? AND record=? LIMIT 1',
            )
            .get(
              record.sha256,
              record.sourceId,
              record.retrievedAt,
              canonical(record),
            )
        )
          this.db
            .prepare(
              'INSERT OR IGNORE INTO captures(id,hash,source_id,retrieved_at,record,http,provenance) VALUES(?,?,?,?,?,?,?)',
            )
            .run(
              captureId,
              record.sha256,
              record.sourceId,
              record.retrievedAt,
              canonical(record),
              '{}',
              canonical(provenance),
            );
      }
      const inserted = this.db
        .prepare(
          'INSERT OR IGNORE INTO snapshots(id,source_id,created_at,imported_at,provenance,digest) VALUES(?,?,?,?,?,?)',
        )
        .run(
          id,
          sourceId,
          createdAt,
          new Date().toISOString(),
          canonical(provenance),
          filesDigest,
        );
      if (!Number(inserted.changes)) return;
      for (const [file, text] of Object.entries(normalized))
        writeSnapshotFile(this.db, id, file, text);
    });
    return id;
  }

  getSnapshot(id: string): StoredSnapshot {
    const row = this.db
      .prepare('SELECT * FROM snapshots WHERE id=?')
      .get(id) as SnapshotRow | undefined;
    if (!row) throw new Error(`Unknown snapshot: ${id}`);
    const snapshot: StoredSnapshot = {
      id: row.id,
      sourceId: row.source_id,
      files: readSnapshotFiles(this.db, id),
      provenance: parse(row.provenance),
      createdAt: row.created_at,
    };
    const expected = snapshotHashes(
      row.source_id,
      snapshot.files,
      snapshot.provenance,
    );
    if (expected.digest !== row.digest || expected.id !== row.id)
      throw new Error(`Corrupt stored snapshot: ${id}`);
    return snapshot;
  }

  private queryParts(
    query: EvidenceQuery,
    kind: 'snapshots' | 'captures',
  ): { where: string; args: Array<string | number> } {
    const clauses: string[] = [];
    const args: Array<string | number> = [];
    if (query.sourceId) {
      clauses.push('s.source_id=?');
      args.push(query.sourceId);
    }
    const time = kind === 'captures' ? 's.retrieved_at' : 's.created_at';
    if (query.from) {
      clauses.push(`${time}>=?`);
      args.push(query.from);
    }
    if (query.to) {
      clauses.push(`${time}<=?`);
      args.push(query.to);
    }
    if (query.hash) {
      clauses.push(
        kind === 'captures'
          ? 's.hash=?'
          : `EXISTS(SELECT 1 FROM snapshot_files f JOIN content_hashes h ON h.content_id=f.content_id WHERE f.snapshot_id=s.id AND ${JSON_FILE} AND h.hash=?)`,
      );
      args.push(query.hash);
    }
    if (query.model) {
      clauses.push(
        kind === 'snapshots'
          ? `s.id IN (${SNAPSHOTS_WITH_MODEL})`
          : `s.hash IN (SELECT h.hash FROM snapshot_files f JOIN content_hashes h ON h.content_id=f.content_id WHERE ${JSON_FILE} AND f.snapshot_id IN (${SNAPSHOTS_WITH_MODEL}))`,
      );
      args.push(query.model);
    }
    const limit = query.limit ?? 100;
    const offset = query.offset ?? 0;
    if (
      !Number.isSafeInteger(limit) ||
      limit < 0 ||
      !Number.isSafeInteger(offset) ||
      offset < 0
    )
      throw new Error(
        'Pagination requires nonnegative integer limit and offset',
      );
    args.push(limit, offset);
    return {
      where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
      args,
    };
  }

  snapshots(query: EvidenceQuery = {}): StoredSnapshot[] {
    const { where, args } = this.queryParts(query, 'snapshots');
    return (
      this.db
        .prepare(
          `SELECT s.* FROM snapshots s ${where} ORDER BY s.seq LIMIT ? OFFSET ?`,
        )
        .all(...args) as unknown as SnapshotRow[]
    ).map((row) => this.getSnapshot(row.id));
  }
  history(query: EvidenceQuery = {}): StoredSnapshot[] {
    return this.snapshots(query);
  }
  captures(query: EvidenceQuery = {}): StoredCapture[] {
    const { where, args } = this.queryParts(query, 'captures');
    const rows = this.db
      .prepare(
        `SELECT s.* FROM captures s ${where} ORDER BY s.seq LIMIT ? OFFSET ?`,
      )
      .all(...args) as unknown as Array<{
      id: string;
      record: string;
      http: string;
      provenance: string;
    }>;
    return rows.map((row) => ({
      id: row.id,
      record: parse(row.record),
      http: parse(row.http),
      provenance: parse(row.provenance),
    }));
  }

  currentSnapshot(sourceId: string): StoredSnapshot | null {
    const row = this.db
      .prepare('SELECT snapshot_id FROM current_snapshots WHERE source_id=?')
      .get(sourceId) as { snapshot_id: string } | undefined;
    return row ? this.getSnapshot(row.snapshot_id) : null;
  }

  setCurrentSnapshot(id: string): void {
    const snapshot = this.getSnapshot(id);
    if (snapshot.provenance.kind === 'process')
      throw new Error(
        'Process cache snapshots cannot be current source projections',
      );
    this.db
      .prepare(
        'INSERT INTO current_snapshots(source_id,snapshot_id) VALUES(?,?) ON CONFLICT(source_id) DO UPDATE SET snapshot_id=excluded.snapshot_id',
      )
      .run(snapshot.sourceId, id);
  }

  references(
    hash: string,
    options: { scope?: 'current' | 'history' } = {},
  ): EvidenceReference[] {
    const current =
      options.scope === 'current'
        ? 'JOIN current_snapshots c ON c.snapshot_id=s.id'
        : '';
    const rows = this.db
      .prepare(
        `SELECT s.id AS snapshotId,s.source_id AS sourceId,f.file,f.content_id AS contentId FROM content_hashes h JOIN snapshot_files f ON f.content_id=h.content_id JOIN snapshots s ON s.id=f.snapshot_id ${current} WHERE h.hash=? AND ${JSON_FILE} ORDER BY s.seq,f.file`,
      )
      .all(hash) as unknown as Array<
      Omit<EvidenceReference, 'pointer' | 'hash'> & { contentId: number }
    >;
    const pointers = new Map<number, string[]>();
    const pointersIn = (contentId: number): string[] => {
      let found = pointers.get(contentId);
      if (!found) {
        found = hashReferences(contentText(this.content(contentId)))
          .filter((ref) => ref.hash === hash)
          .map((ref) => ref.pointer)
          .sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
        pointers.set(contentId, found);
      }
      return found;
    };
    return rows.flatMap(({ contentId, ...row }) =>
      pointersIn(contentId).map((pointer) => ({ ...row, pointer, hash })),
    );
  }

  private content(id: number): ContentRow {
    return this.db
      .prepare('SELECT * FROM contents WHERE id=?')
      .get(id) as unknown as ContentRow;
  }

  diffSnapshots(
    from: string,
    to: string,
  ): {
    from: string;
    to: string;
    files: Array<{
      file: string;
      before: string | null;
      after: string | null;
      structured?: {
        added: unknown[];
        removed: unknown[];
        changed: Array<{ id: string; before: unknown; after: unknown }>;
      };
    }>;
  } {
    const before = this.getSnapshot(from).files;
    const after = this.getSnapshot(to).files;
    const files: ReturnType<EvidenceStore['diffSnapshots']>['files'] = [];
    for (const file of [
      ...new Set([...Object.keys(before), ...Object.keys(after)]),
    ].sort()) {
      if (before[file] === after[file]) continue;
      const change: (typeof files)[number] = {
        file,
        before: before[file] ?? null,
        after: after[file] ?? null,
      };
      if (file.endsWith('.json')) {
        const a: unknown = before[file] ? JSON.parse(before[file]) : [];
        const b: unknown = after[file] ? JSON.parse(after[file]) : [];
        if (Array.isArray(a) && Array.isArray(b)) {
          const key = (item: unknown): string =>
            item && typeof item === 'object' && 'id' in item
              ? String(item.id)
              : canonical(item);
          const left = new Map(a.map((item: unknown) => [key(item), item]));
          const right = new Map(b.map((item: unknown) => [key(item), item]));
          change.structured = {
            added: [...right]
              .filter(([id]) => !left.has(id))
              .map(([, item]) => item),
            removed: [...left]
              .filter(([id]) => !right.has(id))
              .map(([, item]) => item),
            changed: [...left]
              .filter(
                ([id, item]) =>
                  right.has(id) && canonical(item) !== canonical(right.get(id)),
              )
              .map(([id, item]) => ({
                id,
                before: item,
                after: right.get(id),
              })),
          };
        }
      }
      files.push(change);
    }
    return { from, to, files };
  }

  private processKey(input: ProcessInput): string {
    return digest(
      canonical({
        ...input,
        inputs: input.inputs.map((record) =>
          EvidenceRecordSchema.parse(record),
        ),
      }),
    );
  }
  lookupProcess(
    input: ProcessInput,
    options: { force?: boolean | undefined } = {},
  ): ProcessLookup {
    const key = this.processKey(input);
    if (options.force) return { hit: false, reason: 'forced', key };
    for (const record of input.inputs) {
      const path = inside(this.root, record.artifactPath);
      if (!existsSync(path))
        return {
          hit: false,
          reason: `input-missing:${record.artifactPath}`,
          key,
        };
      const descriptor = fileDescriptor(path);
      if (
        descriptor.sha256 !== record.sha256 ||
        descriptor.bytes !== record.byteLength
      )
        return {
          hit: false,
          reason: `input-corrupt:${record.artifactPath}`,
          key,
        };
    }
    const row = this.db
      .prepare('SELECT snapshot_id FROM processes WHERE key=?')
      .get(key) as { snapshot_id: string } | undefined;
    if (!row) return { hit: false, reason: 'key-not-found', key };
    try {
      const snapshot = this.getSnapshot(row.snapshot_id);
      return {
        hit: true,
        reason: 'verified-inputs',
        key,
        snapshotId: snapshot.id,
        files: snapshot.files,
      };
    } catch {
      return { hit: false, reason: 'output-corrupt', key };
    }
  }
  storeProcess(input: ProcessInput, files: Record<string, string>): string {
    const invalid = this.lookupProcess(input);
    if (invalid.reason.startsWith('input-'))
      throw new Error(`Cannot cache ${invalid.reason}`);
    const key = this.processKey(input);
    const snapshotId = this.importSnapshot(input.sourceId, files, {
      kind: 'process',
      revision: key,
    });
    this.transaction(() => {
      for (const record of input.inputs) this.registerRecord(record);
      this.db
        .prepare(
          'INSERT INTO processes(key,source_id,inputs,parser_version,config,snapshot_id) VALUES(?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET snapshot_id=excluded.snapshot_id',
        )
        .run(
          key,
          input.sourceId,
          canonical(input.inputs),
          input.parserVersion,
          canonical(input.config),
          snapshotId,
        );
    });
    return snapshotId;
  }

  /** Pending plans are durable before publication; opening the store finishes them. */
  exportSnapshot(id: string, directory?: string): void {
    const snapshot = this.getSnapshot(id);
    if (snapshot.provenance.kind === 'process')
      throw new Error(
        'Process cache snapshots cannot be exported as source projections',
      );
    const destination = directory
      ? resolve(this.root, directory)
      : join(this.root, 'data/sources', snapshot.sourceId);
    const sourceRoot = join(this.root, 'data/sources');
    mkdirSync(sourceRoot, { recursive: true });
    if (
      destination === sourceRoot ||
      !destination.startsWith(`${sourceRoot}${sep}`)
    )
      throw new Error('Snapshot export must be inside data/sources');
    const portableDestination = portable(relative(this.root, destination));
    inside(this.root, portableDestination);
    const journalId = randomUUID();
    this.transaction(() => {
      this.db
        .prepare(
          'INSERT INTO export_journal(id,snapshot_id,destination,state) VALUES(?,?,?,?)',
        )
        .run(journalId, id, portableDestination, 'pending');
    });
    this.recoverExports();
  }
  recoverExports(): number {
    return this.transaction(() => {
      const plans = this.db
        .prepare(
          "SELECT * FROM export_journal WHERE state='pending' ORDER BY rowid",
        )
        .all() as unknown as Array<{
        id: string;
        snapshot_id: string;
        destination: string;
      }>;
      for (const plan of plans) {
        const snapshot = this.getSnapshot(plan.snapshot_id);
        const destination = inside(this.root, plan.destination);
        const sourceRoot = join(this.root, 'data/sources');
        if (!destination.startsWith(`${sourceRoot}${sep}`))
          throw new Error(
            'Journal export destination must be inside data/sources',
          );
        mkdirSync(destination, { recursive: true });
        const prune = (directory: string): void => {
          for (const entry of readdirSync(directory, { withFileTypes: true })) {
            const target = join(directory, entry.name);
            if (entry.isDirectory()) {
              prune(target);
              if (
                !readdirSync(target).length &&
                !Object.keys(snapshot.files).some((file) =>
                  file.startsWith(
                    `${portable(relative(destination, target))}/`,
                  ),
                )
              )
                rmSync(target, { recursive: true });
            } else if (
              !(portable(relative(destination, target)) in snapshot.files)
            )
              rmSync(target, { force: true });
          }
          syncDirectory(directory);
        };
        prune(destination);
        for (const [file, contents] of Object.entries(snapshot.files)) {
          const target = inside(this.root, `${plan.destination}/${file}`);
          const temporary = `${target}.evidence-${plan.id}.tmp`;
          durableWrite(temporary, contents);
          renameSync(temporary, target);
          syncDirectory(dirname(target));
        }
        syncDirectory(dirname(destination));
        this.setCurrentSnapshot(snapshot.id);
        this.db
          .prepare("UPDATE export_journal SET state='complete' WHERE id=?")
          .run(plan.id);
      }
      return plans.length;
    });
  }

  /** Where `verify({ cache: true })` keeps what the last passing check saw. */
  get verifyCachePath(): string {
    return `${this.dbPath}.verify-cache.json`;
  }

  private databaseIdentity(): string {
    const { dev, ino } = statSync(this.dbPath, { bigint: true });
    return `${dev}:${ino}`;
  }

  private readVerifyCache(
    now: number,
    sqliteSchemaVersion: number,
  ): VerifyCache | null {
    try {
      const cache = JSON.parse(
        readFileSync(this.verifyCachePath, 'utf8'),
      ) as Partial<VerifyCache>;
      const fullAt = Date.parse(cache.fullAt ?? '');
      if (
        cache.version !== VERIFY_CACHE_VERSION ||
        cache.schemaVersion !== SCHEMA_VERSION ||
        cache.sqliteSchemaVersion !== sqliteSchemaVersion ||
        cache.database !== this.databaseIdentity() ||
        !Number.isFinite(fullAt) ||
        fullAt > now ||
        now - fullAt > FULL_VERIFY_INTERVAL_MS ||
        typeof cache.blobs !== 'object' ||
        cache.blobs === null ||
        typeof cache.snapshots !== 'object' ||
        cache.snapshots === null ||
        typeof cache.contents !== 'object' ||
        cache.contents === null
      )
        return null;
      return cache as VerifyCache;
    } catch {
      return null;
    }
  }

  /**
   * Checks stored file contents against their hash and their index rows: all
   * of them, or with a cache those written since. `changedSnapshots` use a
   * content the cache does not vouch for, so they must be checked again: a
   * content rewritten together with its hash passes here and fails there.
   */
  private verifyContents(cache: VerifyCache | null): {
    issues: VerificationIssue[];
    verified: VerifyCache['contents'];
    changedSnapshots: Set<string>;
  } {
    const issues: VerificationIssue[] = [];
    const verified: VerifyCache['contents'] = {};
    const changedSnapshots = new Set<string>();
    const rows = this.db
      .prepare(
        `SELECT c.id,c.hash,c.indexed,COALESCE(n.n,0) AS n,(SELECT COUNT(*) FROM snapshot_files f WHERE f.content_id=c.id) AS uses,EXISTS(SELECT 1 FROM snapshot_files f WHERE f.content_id=c.id AND ${JSON_FILE}) AS json FROM contents c LEFT JOIN content_changes n ON n.content_id=c.id ORDER BY c.id`,
      )
      .all() as unknown as Array<{
      id: number;
      hash: string;
      indexed: number;
      n: number;
      uses: number;
      json: number;
    }>;
    const column = (sql: string, id: number): string =>
      JSON.stringify(
        this.db
          .prepare(sql)
          .all(id)
          .map((row) => Object.values(row)[0])
          .sort(),
      );
    const users = this.db.prepare(
      'SELECT snapshot_id FROM snapshot_files WHERE content_id=?',
    );
    for (const { id, hash, indexed, n, uses, json } of rows) {
      const issuesBefore = issues.length;
      if (!uses)
        issues.push({
          kind: 'orphan-content',
          hash,
          message: 'No snapshot uses this stored content',
        });
      // Another snapshot can give an unchanged content its first JSON name.
      if (json && !indexed)
        issues.push({
          kind: 'content-index',
          hash,
          message: 'A JSON file uses this content but it was never indexed',
        });
      if (cache?.contents[id] === n) {
        if (issues.length === issuesBefore) verified[id] = n;
        continue;
      }
      if (cache)
        for (const row of users.all(id) as Array<{ snapshot_id: string }>)
          changedSnapshots.add(row.snapshot_id);
      try {
        const row = this.content(id);
        const text = contentText(row);
        const expected = row.indexed
          ? contentIndex(text)
          : { hashes: [], models: [] };
        if (
          column('SELECT hash FROM content_hashes WHERE content_id=?', id) !==
            JSON.stringify([...expected.hashes].sort()) ||
          column('SELECT model FROM content_models WHERE content_id=?', id) !==
            JSON.stringify([...expected.models].sort())
        )
          issues.push({
            kind: 'content-index',
            hash,
            message: 'Reference or model index differs from the stored content',
          });
      } catch (error) {
        issues.push({ kind: 'corrupt-content', hash, message: String(error) });
      }
      if (issues.length === issuesBefore) verified[id] = n;
    }
    return { issues, verified, changedSnapshots };
  }

  verify(options: VerifyOptions = {}): VerificationReport {
    const now = options.now ?? Date.now();
    const verifiedBlobs: VerifyCache['blobs'] = {};
    const verifiedSnapshots: VerifyCache['snapshots'] = {};
    const verifiedContents: VerifyCache['contents'] = {};
    const issues: VerificationIssue[] = [];
    // One read transaction, so the counters cached below describe the same
    // database state the checks read.
    this.db.exec('BEGIN');
    let counts: Pick<
      VerificationReport,
      'blobs' | 'captures' | 'snapshots' | 'unknown'
    >;
    let cache: VerifyCache | null = null;
    let sqliteSchemaVersion: number;
    try {
      sqliteSchemaVersion = Number(
        (
          this.db.prepare('PRAGMA schema_version').get() as {
            schema_version: number;
          }
        ).schema_version,
      );
      if (options.cache && !options.full)
        cache = this.readVerifyCache(now, sqliteSchemaVersion);
      // Without the triggers a cached run could miss an edit.
      const triggers = new Map(
        (
          this.db
            .prepare("SELECT name,sql FROM sqlite_master WHERE type='trigger'")
            .all() as Array<{ name: string; sql: string }>
        ).map(({ name, sql }) => [name, sql]),
      );
      for (const [name, sql] of Object.entries(CHANGE_TRIGGERS))
        if (triggers.get(name) !== sql)
          issues.push({
            kind: 'sqlite',
            message: `Change trigger ${name} is missing or altered`,
          });
      // A cached run's quick_check skips matching index entries against their
      // tables.
      const integrity = this.db
        .prepare(`PRAGMA ${cache ? 'quick_check' : 'integrity_check'}`)
        .all() as unknown as Array<Record<string, unknown>>;
      for (const row of integrity) {
        const [result] = Object.values(row);
        if (result !== 'ok')
          issues.push({ kind: 'sqlite', message: String(result) });
      }
      for (const row of this.db.prepare('PRAGMA foreign_key_check').all())
        issues.push({ kind: 'foreign-key', message: canonical(row) });
      const blobs = (options.databaseOnly
        ? []
        : this.db
            .prepare('SELECT * FROM blobs ORDER BY hash,path')
            .all()) as unknown as BlobRow[];
      let unknown = 0;
      for (const blob of blobs) {
        try {
          const path = inside(this.root, blob.path);
          if (!existsSync(path)) {
            unknown++;
            issues.push({
              kind: 'missing-blob',
              hash: blob.hash,
              path: blob.path,
              message: 'Historical bytes unavailable',
            });
            continue;
          }
          const key = `${blob.hash} ${blob.path}`;
          const { signature, size } = fileSignature(path);
          // A size SQLite stored with another type never takes the cached path.
          const sizeMatches =
            blob.size === null ||
            (typeof blob.size === 'number' && BigInt(blob.size) === size);
          const cached = cache?.blobs[key];
          if (
            cached?.hash === blob.hash &&
            cached.signature === signature &&
            sizeMatches
          ) {
            verifiedBlobs[key] = cached;
            continue;
          }
          const descriptor = fileDescriptor(path);
          if (
            descriptor.sha256 !== blob.hash ||
            (blob.size !== null && blob.size !== descriptor.bytes)
          )
            issues.push({
              kind: 'corrupt-blob',
              hash: blob.hash,
              path: blob.path,
              message: 'Blob hash or size differs from stored descriptor',
            });
          else verifiedBlobs[key] = { hash: blob.hash, signature };
        } catch (error) {
          issues.push({
            kind: 'invalid-path',
            hash: blob.hash,
            path: blob.path,
            message: String(error),
          });
        }
      }
      const contents = this.verifyContents(cache);
      issues.push(...contents.issues);
      Object.assign(verifiedContents, contents.verified);
      const counters = new Map(
        (
          this.db
            .prepare('SELECT snapshot_id,n FROM snapshot_changes')
            .all() as Array<{ snapshot_id: string; n: number }>
        ).map(({ snapshot_id, n }) => [snapshot_id, Number(n)]),
      );
      const snapshots = this.db
        .prepare('SELECT id FROM snapshots ORDER BY seq')
        .all() as unknown as Array<{ id: string }>;
      const cited = this.db.prepare(
        "SELECT f.file,h.hash FROM snapshot_files f JOIN content_hashes h ON h.content_id=f.content_id WHERE f.snapshot_id=? AND f.file IN ('candidates.json','costs.json')",
      );
      for (const { id } of snapshots) {
        const counter = counters.get(id) ?? 0;
        if (
          cache?.snapshots[id] === counter &&
          !contents.changedSnapshots.has(id)
        ) {
          verifiedSnapshots[id] = counter;
          continue;
        }
        const issuesBefore = issues.length;
        try {
          const { files } = this.getSnapshot(id);
          const indexed = new Set(
            EvidenceRecordSchema.array()
              .parse(JSON.parse(files['evidence-index.json'] ?? '[]'))
              .map((record) => record.id),
          );
          for (const { file, hash } of cited.all(id) as Array<{
            file: string;
            hash: string;
          }>)
            if (!indexed.has(hash))
              issues.push({
                kind: 'unindexed-reference',
                snapshotId: id,
                hash,
                path: file,
                message: 'Cited hash has no evidence-index record',
              });
        } catch (error) {
          issues.push({
            kind: 'corrupt-snapshot',
            snapshotId: id,
            message: String(error),
          });
        }
        if (issues.length === issuesBefore) verifiedSnapshots[id] = counter;
      }
      const captureRows = this.db
        .prepare('SELECT id,hash,record FROM captures ORDER BY seq')
        .all() as unknown as Array<{
        id: string;
        hash: string;
        record: string;
      }>;
      for (const row of captureRows) {
        try {
          const record = EvidenceRecordSchema.parse(JSON.parse(row.record));
          if (row.hash !== record.sha256 || record.id !== record.sha256)
            throw new Error('Capture digest differs from record');
        } catch (error) {
          issues.push({
            kind: 'corrupt-capture',
            message: `${row.id}: ${String(error)}`,
          });
        }
      }
      counts = {
        blobs: blobs.length,
        captures: captureRows.length,
        snapshots: snapshots.length,
        unknown,
      };
    } finally {
      this.db.exec('COMMIT');
    }
    // A failed check here says nothing about the stored bytes, so it leaves the
    // cache alone.
    const interruptions = this.interruptions().map((message) => ({
      kind: 'interrupted' as const,
      message,
    }));
    // Only a passing check may vouch for what the next run skips, and a
    // failing one withdraws the old cache so the next run checks everything.
    if (options.cache && issues.length > 0)
      rmSync(this.verifyCachePath, { force: true });
    if (options.cache && issues.length === 0) {
      const next: VerifyCache = {
        version: VERIFY_CACHE_VERSION,
        schemaVersion: SCHEMA_VERSION,
        sqliteSchemaVersion,
        database: this.databaseIdentity(),
        fullAt: cache ? cache.fullAt : new Date(now).toISOString(),
        blobs: verifiedBlobs,
        snapshots: verifiedSnapshots,
        contents: verifiedContents,
      };
      const temporary = `${this.verifyCachePath}.${randomUUID()}.tmp`;
      durableWrite(temporary, JSON.stringify(next));
      renameSync(temporary, this.verifyCachePath);
    }
    return {
      ok: issues.length + interruptions.length === 0,
      mode: cache ? 'incremental' : 'full',
      ...counts,
      issues: [...issues, ...interruptions],
    };
  }

  recordFailure(input: {
    sourceId: string;
    requestUrl: string;
    retrievedAt: string;
    error: string;
    status?: number | undefined;
  }): string {
    sourceName(input.sourceId);
    if (!Number.isFinite(Date.parse(input.retrievedAt)))
      throw new Error('Failure timestamp must be an observation time');
    const id = `attempt:${randomUUID()}`;
    this.db
      .prepare(
        'INSERT INTO attempts(id,source_id,retrieved_at,request_url,error,status) VALUES(?,?,?,?,?,?)',
      )
      .run(
        id,
        input.sourceId,
        input.retrievedAt,
        input.requestUrl,
        input.error,
        input.status ?? null,
      );
    return id;
  }
  failures(query: EvidenceQuery = {}): Array<{
    id: string;
    sourceId: string;
    retrievedAt: string;
    requestUrl: string;
    error: string;
    status: number | null;
  }> {
    const { model: _model, hash: _hash, ...filters } = query;
    const { where, args } = this.queryParts(filters, 'captures');
    return this.db
      .prepare(
        `SELECT s.id,s.source_id AS sourceId,s.retrieved_at AS retrievedAt,s.request_url AS requestUrl,s.error,s.status FROM attempts s ${where} ORDER BY s.seq LIMIT ? OFFSET ?`,
      )
      .all(...args) as unknown as ReturnType<EvidenceStore['failures']>;
  }

  /** When the process started, or null where `/proc` does not say. */
  private startTime(pid: number): string | null {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
      return stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19] ?? null;
    } catch {
      return null;
    }
  }
  private ownerIdentity(pid: number): string {
    return this.startTime(pid) ?? String(pid);
  }
  private ownerAlive(pid: number, identity: string): boolean {
    let otherUser = false;
    try {
      process.kill(pid, 0);
    } catch (error) {
      // EPERM: the PID exists under another user, perhaps reused after a reboot.
      if ((error as NodeJS.ErrnoException).code !== 'EPERM') return false;
      otherUser = true;
    }
    const started = this.startTime(pid);
    return started === null
      ? otherUser || identity === String(pid)
      : started === identity;
  }
  private sourceFiles(sourceId: string): {
    exists: boolean;
    files: Record<string, string>;
  } {
    const directory = join(this.root, 'data/sources', sourceName(sourceId));
    const files: Record<string, string> = {};
    const walk = (path: string): void => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        const child = join(path, entry.name);
        if (entry.isSymbolicLink())
          throw new Error(`Source update cannot journal a symlink: ${child}`);
        if (entry.isDirectory()) walk(child);
        else if (entry.isFile())
          files[portable(relative(directory, child))] =
            readFileSync(child).toString('base64');
      }
    };
    const present = existsSync(directory);
    if (present) walk(directory);
    return { exists: present, files };
  }
  beginSourceUpdate(sourceIds: readonly string[]): string {
    const id = `update:${randomUUID()}`;
    this.transaction(() => {
      const pending = this.db
        .prepare("SELECT baselines FROM source_updates WHERE state='pending'")
        .all() as unknown as Array<{ baselines: string }>;
      const activeSources = new Set(
        pending.flatMap((row) =>
          Object.keys(parse<Record<string, unknown>>(row.baselines)),
        ),
      );
      for (const sourceId of sourceIds)
        if (activeSources.has(sourceId))
          throw new Error(`Source update already in progress: ${sourceId}`);
      const baselines = Object.fromEntries(
        [...new Set(sourceIds)].map((sourceId) => [
          sourceName(sourceId),
          {
            ...this.sourceFiles(sourceId),
            currentSnapshotId: this.currentSnapshot(sourceId)?.id ?? null,
          },
        ]),
      );
      this.db
        .prepare(
          'INSERT INTO source_updates(id,owner_pid,owner_identity,baselines,state) VALUES(?,?,?,?,?)',
        )
        .run(
          id,
          process.pid,
          this.ownerIdentity(process.pid),
          canonical(baselines),
          'pending',
        );
    });
    return id;
  }
  completeSourceUpdate(id: string): void {
    const result = this.db
      .prepare(
        "UPDATE source_updates SET state='complete',baselines='{}' WHERE id=? AND state='pending'",
      )
      .run(id);
    if (!Number(result.changes))
      throw new Error(`Unknown pending source update: ${id}`);
  }
  /**
   * Journal what this update wrote, so that a later recovery can tell it from
   * files that someone else changed. Without `outputs`, reads the disk.
   */
  recordSourceUpdateOutput(
    id: string,
    outputs?: ReadonlyMap<string, Record<string, string>>,
  ): void {
    this.transaction(() => {
      const baselines = this.pendingBaselines(id);
      if (!baselines) throw new Error(`Unknown pending source update: ${id}`);
      for (const [sourceId, baseline] of Object.entries(baselines))
        baseline.written = Object.fromEntries(
          Object.entries(
            outputs
              ? (outputs.get(sourceId) ?? {})
              : this.sourceFiles(sourceId).files,
          ).map(([file, contents]) => [
            file,
            digest(Buffer.from(contents, outputs ? 'utf8' : 'base64')),
          ]),
        );
      this.db
        .prepare('UPDATE source_updates SET baselines=? WHERE id=?')
        .run(canonical(baselines), id);
    });
  }
  abortSourceUpdate(id: string): void {
    this.transaction(() => {
      const baselines = this.pendingBaselines(id);
      if (baselines) this.settleSourceUpdate({ id, baselines }, 'restore');
    });
  }
  private pendingBaselines(id: string): SourceUpdate['baselines'] | null {
    const row = this.db
      .prepare(
        "SELECT baselines FROM source_updates WHERE id=? AND state='pending'",
      )
      .get(id) as { baselines: string } | undefined;
    return row ? parse(row.baselines) : null;
  }
  /** Ends a pending update; the only way out besides `completeSourceUpdate`. */
  private settleSourceUpdate(
    { id, baselines }: SourceUpdate,
    files: 'restore' | 'keep',
  ): void {
    for (const [sourceId, baseline] of Object.entries(baselines)) {
      const directory = inside(
        this.root,
        `data/sources/${sourceName(sourceId)}`,
      );
      this.db
        .prepare(
          "UPDATE export_journal SET state='complete' WHERE state='pending' AND snapshot_id IN (SELECT id FROM snapshots WHERE source_id=?)",
        )
        .run(sourceId);
      if (baseline.currentSnapshotId)
        this.setCurrentSnapshot(baseline.currentSnapshotId);
      else
        this.db
          .prepare('DELETE FROM current_snapshots WHERE source_id=?')
          .run(sourceId);
      if (files === 'keep') continue;
      // The durable baseline remains pending until every original file and directory is restored.
      rmSync(directory, { recursive: true, force: true });
      if (baseline.exists) {
        mkdirSync(directory, { recursive: true });
        for (const [file, bytes] of Object.entries(baseline.files)) {
          const target = inside(
            this.root,
            `data/sources/${sourceId}/${safeRelative(file)}`,
          );
          // A half-written file would look like someone else's change.
          const temporary = `${target}.evidence-${randomUUID()}.tmp`;
          durableWrite(temporary, Buffer.from(bytes, 'base64'));
          renameSync(temporary, target);
        }
        syncDirectory(directory);
      }
      if (existsSync(dirname(directory))) syncDirectory(dirname(directory));
    }
    this.db
      .prepare(
        "UPDATE source_updates SET state='aborted',baselines='{}' WHERE id=?",
      )
      .run(id);
  }
  /** Pending updates whose process is gone. */
  private interruptedUpdates(): SourceUpdate[] {
    const rows = this.db
      .prepare(
        "SELECT id,owner_pid,owner_identity FROM source_updates WHERE state='pending' ORDER BY rowid",
      )
      .all() as unknown as Array<{
      id: string;
      owner_pid: number;
      owner_identity: string;
    }>;
    return rows
      .filter((row) => !this.ownerAlive(row.owner_pid, row.owner_identity))
      .map(({ id }) => ({ id, baselines: this.pendingBaselines(id) ?? {} }));
  }
  /** What waits for `pnpm evidence recover`, for commands that only read. */
  interruptions(): string[] {
    const exports = this.db
      .prepare(
        // An update's exports are settled with it, and a live one is still writing.
        "SELECT destination FROM export_journal e JOIN snapshots s ON s.id=e.snapshot_id WHERE e.state='pending' AND s.source_id NOT IN (SELECT b.key FROM source_updates u,json_each(u.baselines) b WHERE u.state='pending') ORDER BY e.rowid",
      )
      .all() as unknown as Array<{ destination: string }>;
    return [
      ...this.interruptedUpdates().map(
        ({ baselines }) =>
          `An interrupted update of data/sources (${Object.keys(baselines).join(', ')}) is not settled: run \`pnpm evidence recover\``,
      ),
      ...exports.map(
        ({ destination }) =>
          `An export to ${destination} is not finished: run \`pnpm evidence recover\``,
      ),
    ];
  }
  /** How the files on disk differ from the baseline. */
  private changedFiles({ baselines }: SourceUpdate): Array<{
    sourceId: string;
    file: string;
    /** `own`: the update itself wrote it. */
    now: 'missing' | 'own' | 'unknown';
  }> {
    return Object.entries(baselines).flatMap(([sourceId, baseline]) => {
      const { files } = this.sourceFiles(sourceId);
      return [
        ...new Set([...Object.keys(baseline.files), ...Object.keys(files)]),
      ]
        .filter((file) => files[file] !== baseline.files[file])
        .map((file) => {
          const bytes = files[file];
          if (bytes === undefined)
            return { sourceId, file, now: 'missing' as const };
          const own =
            STORE_TEMPORARY.test(file) ||
            baseline.written?.[file] === digest(Buffer.from(bytes, 'base64'));
          return { sourceId, file, now: own ? 'own' : 'unknown' } as const;
        });
    });
  }
  /**
   * Settles updates whose process died. By itself it puts a baseline back only
   * over files that the update wrote: any other content (a pull, a hand edit, a
   * script cut off while writing) stops it until the caller chooses. `keep`
   * leaves `data/sources` as it is; `restore` first copies the files it
   * replaces.
   */
  recoverSourceUpdates(choice?: 'keep' | 'restore'): number {
    return this.transaction(() => {
      const updates = this.interruptedUpdates();
      // Look at every update before changing any file.
      const changed =
        choice === 'keep'
          ? []
          : updates.flatMap((update) => this.changedFiles(update));
      const unknown = changed.filter(({ now }) => now === 'unknown');
      if (!choice && unknown.length > 0)
        throw new Error(
          `A source update was interrupted, and these files are neither its baseline nor its output: ${listFiles(unknown)}. Nothing was changed. Run \`pnpm evidence recover --keep-files\` to keep data/sources as it is now, or \`pnpm evidence recover --restore-baseline\` to put back the files from before that update (the current ones are first copied to ${REPLACED_PATH})`,
        );
      const present = changed.filter(({ now }) => now !== 'missing');
      if (choice === 'restore' && present.length > 0) {
        const copies = `${REPLACED_PATH}/${new Date().toISOString().replaceAll(':', '-')}`;
        for (const { sourceId, file } of present)
          durableCopy(
            inside(this.root, `data/sources/${sourceId}/${file}`),
            inside(this.root, `${copies}/${sourceId}/${file}`),
          );
        console.error(`Copied the current files to ${copies}`);
      }
      for (const update of updates)
        this.settleSourceUpdate(update, choice ?? 'restore');
      if (changed.length > 0)
        console.error(
          `Restored the files from before an interrupted update: ${[...new Set(changed.map(({ sourceId }) => `data/sources/${sourceId}`))].join(', ')}`,
        );
      return updates.length;
    });
  }

  backup(directory: string): BackupManifest {
    const destination = resolve(directory);
    if (existsSync(destination) && readdirSync(destination).length > 0)
      throw new Error('Backup destination must be empty');
    mkdirSync(destination, { recursive: true });
    const databasePath = 'store.sqlite';
    // VACUUM INTO creates a consistent, standalone SQLite image including committed WAL pages.
    this.db.prepare('VACUUM INTO ?').run(join(destination, databasePath));
    const snapshotDb = new DatabaseSync(join(destination, databasePath), {
      readOnly: true,
    });
    const blobRows = snapshotDb
      .prepare('SELECT * FROM blobs ORDER BY path,hash')
      .all() as unknown as BlobRow[];
    snapshotDb.close();
    const databaseDescriptor = fileDescriptor(join(destination, databasePath));
    const manifest: BackupManifest = {
      version: 1,
      database: {
        path: databasePath,
        sha256: databaseDescriptor.sha256,
        bytes: databaseDescriptor.bytes,
      },
      blobs: [],
      unknown: [],
    };
    const copied = new Set<string>();
    for (const blob of blobRows) {
      const source = inside(this.root, blob.path);
      if (!existsSync(source)) {
        manifest.unknown.push({ hash: blob.hash, path: blob.path });
        continue;
      }
      const descriptor = fileDescriptor(source);
      if (
        descriptor.sha256 !== blob.hash ||
        (blob.size !== null && blob.size !== descriptor.bytes)
      )
        throw new Error(`Cannot back up corrupt blob: ${blob.path}`);
      if (copied.has(blob.path)) continue;
      const path = `blobs/${safeRelative(blob.path)}`;
      durableCopy(source, join(destination, path));
      manifest.blobs.push({
        path: blob.path,
        sha256: blob.hash,
        bytes: descriptor.bytes,
      });
      copied.add(blob.path);
    }
    const backupFd = openSync(join(destination, databasePath), 'r');
    try {
      fsyncSync(backupFd);
    } finally {
      closeSync(backupFd);
    }
    durableWrite(
      join(destination, 'manifest.json'),
      `${canonical(manifest)}\n`,
    );
    syncDirectory(destination);
    return manifest;
  }

  static restore(
    directory: string,
    root: string,
    dbPath?: string,
  ): EvidenceStore {
    const backupRoot = resolve(directory);
    const manifest = parse<BackupManifest>(
      readFileSync(join(backupRoot, 'manifest.json'), 'utf8'),
    );
    if (
      manifest.version !== 1 ||
      !Array.isArray(manifest.blobs) ||
      !Array.isArray(manifest.unknown)
    )
      throw new Error('Unsupported backup manifest');
    const targetRoot = resolve(root);
    mkdirSync(targetRoot, { recursive: true });
    const targetDb = dbPath
      ? resolve(targetRoot, dbPath)
      : join(targetRoot, STORE_PATH);
    if (
      existsSync(targetDb) ||
      existsSync(`${targetDb}-wal`) ||
      existsSync(`${targetDb}-shm`)
    )
      throw new Error('Restore requires an empty database destination');
    const backupDbPath = inside(backupRoot, manifest.database.path);
    const databaseDescriptor = fileDescriptor(backupDbPath);
    if (
      databaseDescriptor.sha256 !== manifest.database.sha256 ||
      databaseDescriptor.bytes !== manifest.database.bytes
    )
      throw new Error('Backup database checksum mismatch');
    const validation = new DatabaseSync(
      inside(backupRoot, manifest.database.path),
      { readOnly: true },
    );
    try {
      const { user_version: schema } = validation
        .prepare('PRAGMA user_version')
        .get() as { user_version: number };
      if (schema !== SCHEMA_VERSION)
        throw new Error(
          `The backup has schema ${schema}, not ${SCHEMA_VERSION}. Restore it with the code that made it, then run \`pnpm evidence upgrade\``,
        );
      const check = validation.prepare('PRAGMA integrity_check').get() as {
        integrity_check: string;
      };
      if (check.integrity_check !== 'ok')
        throw new Error('Backup database integrity check failed');
      const rows = validation
        .prepare('SELECT * FROM blobs')
        .all() as unknown as BlobRow[];
      const listed = new Map(
        manifest.blobs.map((blob) => [`${blob.sha256}\0${blob.path}`, blob]),
      );
      const unknown = new Set(
        manifest.unknown.map((blob) => `${blob.hash}\0${blob.path}`),
      );
      for (const row of rows)
        if (
          !listed.has(`${row.hash}\0${row.path}`) &&
          !unknown.has(`${row.hash}\0${row.path}`)
        )
          throw new Error(`Backup manifest omits blob: ${row.path}`);
    } finally {
      validation.close();
    }
    // Verify the complete package before creating any live database.
    for (const blob of manifest.blobs) {
      safeRelative(blob.path);
      const descriptor = fileDescriptor(
        inside(backupRoot, `blobs/${blob.path}`),
      );
      if (descriptor.sha256 !== blob.sha256 || descriptor.bytes !== blob.bytes)
        throw new Error(`Backup blob checksum mismatch: ${blob.path}`);
      const path = inside(targetRoot, blob.path);
      if (existsSync(path) && fileDescriptor(path).sha256 !== blob.sha256)
        throw new Error(`Restore would replace different bytes: ${blob.path}`);
    }
    for (const blob of manifest.blobs)
      durableCopy(
        inside(backupRoot, `blobs/${blob.path}`),
        inside(targetRoot, blob.path),
      );
    mkdirSync(dirname(targetDb), { recursive: true });
    durableCopy(backupDbPath, `${targetDb}.restore.tmp`);
    renameSync(`${targetDb}.restore.tmp`, targetDb);
    syncDirectory(dirname(targetDb));
    const store = new EvidenceStore(targetRoot, targetDb, { recover: false });
    try {
      // An update that was running during the backup belongs to that checkout.
      store.transaction(() => {
        const rows = store.db
          .prepare("SELECT id FROM source_updates WHERE state='pending'")
          .all() as unknown as Array<{ id: string }>;
        for (const { id } of rows)
          store.settleSourceUpdate(
            { id, baselines: store.pendingBaselines(id) ?? {} },
            'keep',
          );
      });
      store.recoverExports();
      const current = store.db
        .prepare('SELECT snapshot_id FROM current_snapshots ORDER BY source_id')
        .all() as unknown as Array<{ snapshot_id: string }>;
      for (const row of current) store.exportSnapshot(row.snapshot_id);
      return store;
    } catch (error) {
      store.close();
      throw error;
    }
  }
}
