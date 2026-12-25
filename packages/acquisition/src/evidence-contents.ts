/**
 * How the evidence store keeps snapshot files. Every distinct text is stored
 * once, zstd-compressed, in `contents`, and `snapshot_files` maps a snapshot's
 * file names to it. Snapshots of one source differ in few files, so sharing
 * and compressing them makes the store about thirty times smaller.
 *
 * The hashes and models a JSON text cites are indexed once per text too. JSON
 * pointers are not stored: `hashReferences` finds them again on demand.
 */
import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { zstdCompressSync, zstdDecompressSync } from 'node:zlib';

export const digest = (bytes: string | Uint8Array): string =>
  `sha256:${createHash('sha256').update(bytes).digest('hex')}`;

/**
 * `indexed` is 1 once the text was stored under a `.json` name. Only those are
 * searched for references, so a query must also look at the file name: the same
 * text may be stored under another name as well.
 */
export const CONTENT_TABLES = `
  CREATE TABLE contents (id INTEGER PRIMARY KEY AUTOINCREMENT, hash TEXT NOT NULL UNIQUE, bytes INTEGER NOT NULL,
    indexed INTEGER NOT NULL DEFAULT 0 CHECK(indexed IN (0,1)), body BLOB NOT NULL);
  CREATE TABLE snapshot_files (snapshot_id TEXT NOT NULL REFERENCES snapshots(id), file TEXT NOT NULL,
    content_id INTEGER NOT NULL REFERENCES contents(id), PRIMARY KEY(snapshot_id,file)) WITHOUT ROWID;
  CREATE INDEX snapshot_files_content ON snapshot_files(content_id);
  CREATE TABLE content_hashes (content_id INTEGER NOT NULL REFERENCES contents(id), hash TEXT NOT NULL,
    PRIMARY KEY(content_id,hash)) WITHOUT ROWID;
  CREATE INDEX content_hashes_hash ON content_hashes(hash);
  CREATE TABLE content_models (content_id INTEGER NOT NULL REFERENCES contents(id), model TEXT NOT NULL,
    PRIMARY KEY(content_id,model)) WITHOUT ROWID;
  CREATE INDEX content_models_model ON content_models(model);
`;

export interface ContentRow {
  id: number;
  hash: string;
  bytes: number;
  indexed: number;
  body: Uint8Array;
}

const isJson = (file: string): boolean => file.endsWith('.json');

/** The text of a stored content; throws unless it is exactly what was stored. */
export const contentText = (
  row: Pick<ContentRow, 'hash' | 'bytes' | 'body'>,
): string => {
  let bytes: Buffer;
  try {
    bytes = zstdDecompressSync(row.body, {
      // A damaged frame must not be able to claim gigabytes.
      maxOutputLength: Math.max(1, Number(row.bytes)),
    });
  } catch (error) {
    throw new Error(`Corrupt stored content ${row.hash}: ${String(error)}`, {
      cause: error,
    });
  }
  if (bytes.length !== row.bytes || digest(bytes) !== row.hash)
    throw new Error(`Corrupt stored content ${row.hash}`);
  return bytes.toString();
};

/** Every SHA-256 string in a JSON text, with its JSON pointer. */
export const hashReferences = (
  text: string,
): Array<{ pointer: string; hash: string }> => {
  const refs: Array<{ pointer: string; hash: string }> = [];
  const walk = (value: unknown, pointer: string): void => {
    if (typeof value === 'string') {
      if (/^sha256:[a-f0-9]{64}$/.test(value))
        refs.push({ pointer, hash: value });
    } else if (Array.isArray(value))
      value.forEach((item, index) => walk(item, `${pointer}/${index}`));
    else if (value && typeof value === 'object')
      for (const [key, item] of Object.entries(value))
        walk(
          item,
          `${pointer}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`,
        );
  };
  walk(JSON.parse(text), '');
  return refs;
};

const MODEL_KEYS = new Set(['canonicalModelId', 'modelId', 'rawName']);
const modelNames = (text: string): Set<string> => {
  const models = new Set<string>();
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object')
      for (const [key, item] of Object.entries(value)) {
        // SQLite stores a lone surrogate as U+FFFD, and so does this.
        if (MODEL_KEYS.has(key) && typeof item === 'string')
          models.add(Buffer.from(item).toString());
        walk(item);
      }
  };
  walk(JSON.parse(text));
  return models;
};

/** What `content_hashes` and `content_models` must hold for a JSON text. */
export const contentIndex = (
  text: string,
): { hashes: Set<string>; models: Set<string> } => ({
  hashes: new Set(hashReferences(text).map(({ hash }) => hash)),
  models: modelNames(text),
});

/** Stores one snapshot file, sharing the text with every earlier copy of it. */
export const writeSnapshotFile = (
  db: DatabaseSync,
  snapshotId: string,
  file: string,
  text: string,
): void => {
  const bytes = Buffer.from(text);
  if (bytes.toString() !== text)
    throw new Error(`Snapshot file is not valid Unicode text: ${file}`);
  const hash = digest(bytes);
  const known = db
    .prepare('SELECT id,hash,bytes,indexed,body FROM contents WHERE hash=?')
    .get(hash) as unknown as ContentRow | undefined;
  // A new snapshot must not come to depend on a copy that is already damaged.
  if (known) contentText(known);
  const id =
    known?.id ??
    Number(
      db
        .prepare('INSERT INTO contents(hash,bytes,body) VALUES(?,?,?)')
        .run(hash, bytes.length, zstdCompressSync(bytes)).lastInsertRowid,
    );
  if (isJson(file) && !known?.indexed) {
    const { hashes, models } = contentIndex(text);
    const addHash = db.prepare(
      'INSERT INTO content_hashes(content_id,hash) VALUES(?,?)',
    );
    for (const cited of hashes) addHash.run(id, cited);
    const addModel = db.prepare(
      'INSERT INTO content_models(content_id,model) VALUES(?,?)',
    );
    for (const model of models) addModel.run(id, model);
    db.prepare('UPDATE contents SET indexed=1 WHERE id=?').run(id);
  }
  db.prepare(
    'INSERT INTO snapshot_files(snapshot_id,file,content_id) VALUES(?,?,?)',
  ).run(snapshotId, file, id);
};

/** A snapshot's files, each checked against its content hash. */
export const readSnapshotFiles = (
  db: DatabaseSync,
  snapshotId: string,
): Record<string, string> => {
  const rows = db
    .prepare(
      'SELECT f.file,c.hash,c.bytes,c.body FROM snapshot_files f JOIN contents c ON c.id=f.content_id WHERE f.snapshot_id=?',
    )
    .all(snapshotId) as unknown as Array<ContentRow & { file: string }>;
  return Object.fromEntries(
    rows
      .sort((a, b) => a.file.localeCompare(b.file))
      .map((row) => [row.file, contentText(row)]),
  );
};
