import { createHash } from 'node:crypto';
import {
  copyFileSync,
  linkSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { zstdCompressSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EvidenceRecord } from '@llm-bench/benchmark-data';
import {
  EvidenceStore,
  FULL_VERIFY_INTERVAL_MS,
  STORE_PATH,
  type ProcessInput,
} from './evidence-store.js';

const roots: string[] = [];
const stores: EvidenceStore[] = [];
const root = (): string => {
  const path = mkdtempSync(join(tmpdir(), 'evidence-store-'));
  roots.push(path);
  return path;
};
const store = (path = root()): EvidenceStore => {
  const result = new EvidenceStore(path);
  stores.push(result);
  return result;
};
const close = (database: EvidenceStore): void => {
  stores.splice(stores.indexOf(database), 1);
  database.close();
};
/** Leaves the update as a killed process would. */
const killOwner = (database: EvidenceStore, update: string): void => {
  close(database);
  const sqlite = new DatabaseSync(database.dbPath);
  sqlite
    .prepare(
      'UPDATE source_updates SET owner_pid=?,owner_identity=? WHERE id=?',
    )
    .run(2147483647, 'dead', update);
  sqlite.close();
};
const record = (
  directory: string,
  text = 'captured bytes',
  overrides: Partial<EvidenceRecord> = {},
): EvidenceRecord => {
  const sha = createHash('sha256').update(text).digest('hex');
  const path = `artifacts/sha256/${sha.slice(0, 2)}/${sha}.txt`;
  mkdirSync(dirname(join(directory, path)), { recursive: true });
  writeFileSync(join(directory, path), text);
  return {
    schemaVersion: 'evidence-record-v1',
    id: `sha256:${sha}`,
    sha256: `sha256:${sha}`,
    sourceId: 'example',
    retrievedAt: '2026-10-01T00:00:00.000Z',
    artifactPath: path,
    mediaType: 'text/plain',
    byteLength: Buffer.byteLength(text),
    requestUrl: 'https://example.test/input',
    finalUrl: 'https://example.test/final',
    method: 'API_RESPONSE',
    metadata: {},
    ...overrides,
  };
};
const files = (
  evidence: EvidenceRecord[],
  value = 1,
): Record<string, string> => ({
  'evidence-index.json': JSON.stringify(evidence),
  'manifest.json': JSON.stringify({ sourceId: 'example' }),
  'candidates.json': JSON.stringify([
    {
      id: 'candidate-1',
      model: { canonicalModelId: 'model-a' },
      evidenceIds: evidence.map((item) => item.id),
      value,
    },
  ]),
  'validation-report.md': `Validated ${value}\n`,
});
const processInput = (inputs: EvidenceRecord[]): ProcessInput => ({
  sourceId: 'example',
  inputs,
  parserVersion: 'parser-1',
  config: { aliases: ['a'] },
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const database of stores.splice(0)) database.close();
  for (const directory of roots.splice(0))
    rmSync(directory, { recursive: true, force: true });
});

describe('EvidenceStore', () => {
  it('separates durable capture identity from shared content and retains HTTP context', () => {
    const database = store();
    const captured = record(database.root);
    const first = database.recordCapture(captured, {
      status: 200,
      headers: { etag: 'v1' },
    });
    const second = database.recordCapture(
      { ...captured, retrievedAt: '2026-10-02T00:00:00.000Z' },
      { status: 304 },
    );
    expect(first).not.toBe(second);
    expect(database.captures()).toHaveLength(2);
    expect(database.captures()[0]?.http).toEqual({
      status: 200,
      headers: { etag: 'v1' },
    });
    expect(database.verify()).toMatchObject({
      ok: true,
      blobs: 1,
      captures: 2,
    });
    const directory = database.root;
    close(database);
    expect(store(directory).captures()).toHaveLength(2);
  });

  it('imports observations and snapshots idempotently without manufacturing timestamps', () => {
    const database = store();
    const captured = record(database.root);
    const snapshot = database.importSnapshot('example', files([captured]), {
      kind: 'git',
      revision: 'a',
    });
    expect(
      database.importSnapshot('example', files([captured]), {
        kind: 'git',
        revision: 'a',
      }),
    ).toBe(snapshot);
    // Dated reports cite snapshot IDs, so how they are computed must not change.
    const sorted = Object.fromEntries(Object.entries(files([captured])).sort());
    expect(snapshot).toBe(
      `sha256:${createHash('sha256')
        .update(
          JSON.stringify({
            files: sorted,
            provenance: { kind: 'git', revision: 'a' },
            sourceId: 'example',
          }),
        )
        .digest('hex')}`,
    );
    // The same observation from another revision stays one capture.
    database.importSnapshot('example', files([captured]), {
      kind: 'git',
      revision: 'b',
    });
    expect(database.captures()).toHaveLength(1);
    expect(database.getSnapshot(snapshot).createdAt).toBe(captured.retrievedAt);
    const noObservation = database.importSnapshot(
      'another',
      { 'manifest.json': '{}' },
      { kind: 'git', revision: 'a' },
    );
    expect(database.getSnapshot(noObservation).createdAt).toBeNull();
    expect(database.currentSnapshot('example')).toBeNull();
  });

  it('imports embedded cross-source evidence and verifies legitimate auxiliary references', () => {
    const database = store();
    const captured = record(database.root);
    const foreign = record(database.root, 'foreign', { sourceId: 'foreign' });
    const snapshotFiles = {
      ...files([captured]),
      'cross-checks.json': JSON.stringify({
        cursorEvidence: foreign,
        evidenceIds: [foreign.id],
      }),
    };
    database.importSnapshot('example', snapshotFiles, { kind: 'git' });
    expect(database.captures({ sourceId: 'foreign' })).toHaveLength(1);
    expect(database.references(foreign.id).length).toBeGreaterThan(0);
    expect(database.verify().ok).toBe(true);
  });

  it('keeps exact snapshot bytes and queries stable source/model/time/hash pages', () => {
    const database = store();
    const captured = record(database.root);
    const firstFiles = files([captured]);
    firstFiles['candidates.json'] =
      `${JSON.stringify(JSON.parse(firstFiles['candidates.json']!), null, 2)}\n`;
    const first = database.importSnapshot('example', firstFiles, {
      kind: 'git',
      revision: 'a',
    });
    const second = database.importSnapshot('example', files([captured], 2), {
      kind: 'git',
      revision: 'b',
    });
    expect(database.getSnapshot(first).files).toEqual(firstFiles);
    expect(
      database
        .snapshots({
          sourceId: 'example',
          model: 'model-a',
          hash: captured.sha256,
          from: captured.retrievedAt,
          to: captured.retrievedAt,
          offset: 1,
          limit: 1,
        })
        .map((item) => item.id),
    ).toEqual([second]);
    expect(database.snapshots({ model: 'absent' })).toEqual([]);
    expect(() => database.snapshots({ offset: -1 })).toThrow('Pagination');
    database.setCurrentSnapshot(second);
    expect(
      database
        .references(captured.id, { scope: 'current' })
        .every((item) => item.snapshotId === second),
    ).toBe(true);
    expect(
      new Set(
        database
          .references(captured.id, { scope: 'history' })
          .map((item) => item.snapshotId),
      ),
    ).toEqual(new Set([first, second]));
    expect(
      database
        .diffSnapshots(first, second)
        .files.find((item) => item.file === 'candidates.json')?.structured
        ?.changed,
    ).toHaveLength(1);
  });

  it('keys cache over every ordered input, parser, metadata and config and supports force', () => {
    const database = store();
    const one = record(database.root, 'one');
    const two = record(database.root, 'two', {
      requestUrl: 'https://example.test/two',
    });
    const input = processInput([one, two]);
    expect(database.lookupProcess(input)).toMatchObject({
      hit: false,
      reason: 'key-not-found',
    });
    const cached = database.storeProcess(input, files([one, two]));
    expect(database.lookupProcess(input)).toMatchObject({
      hit: true,
      snapshotId: cached,
      files: files([one, two]),
    });
    expect(database.lookupProcess(input, { force: true })).toMatchObject({
      hit: false,
      reason: 'forced',
    });
    expect(
      database.lookupProcess({ ...input, parserVersion: 'parser-2' }).hit,
    ).toBe(false);
    expect(
      database.lookupProcess({ ...input, config: { aliases: ['b'] } }).hit,
    ).toBe(false);
    expect(database.lookupProcess({ ...input, inputs: [two, one] }).hit).toBe(
      false,
    );
    expect(
      database.lookupProcess({
        ...input,
        inputs: [one, { ...two, retrievedAt: '2026-10-02T00:00:00.000Z' }],
      }).hit,
    ).toBe(false);
    const three = record(database.root, 'changed second input');
    expect(database.lookupProcess({ ...input, inputs: [one, three] }).hit).toBe(
      false,
    );
    expect(() => database.exportSnapshot(cached)).toThrow(
      'Process cache snapshots',
    );
  });

  it('rechecks blobs on cache hits and refuses corrupted input and backup', () => {
    const database = store();
    const captured = record(database.root);
    const input = processInput([captured]);
    database.storeProcess(input, files([captured]));
    writeFileSync(join(database.root, captured.artifactPath), 'corrupt bytes');
    expect(database.lookupProcess(input)).toMatchObject({
      hit: false,
      reason: `input-corrupt:${captured.artifactPath}`,
    });
    expect(() => database.storeProcess(input, files([captured]))).toThrow(
      'Cannot cache',
    );
    expect(() => database.recordCapture(captured)).toThrow(
      'Corrupt evidence blob',
    );
    expect(database.verify()).toMatchObject({
      ok: false,
      issues: [expect.objectContaining({ kind: 'corrupt-blob' })],
    });
    expect(() => database.backup(root())).toThrow(
      'Cannot back up corrupt blob',
    );
    rmSync(join(database.root, captured.artifactPath));
    expect(database.lookupProcess(input).reason).toContain('input-missing');
    expect(() => database.recordCapture(captured)).toThrow(
      'Missing evidence blob',
    );
  });

  it('reports unknown historical bytes and inventories unreferenced blobs', () => {
    const database = store();
    const historical = record(database.root);
    rmSync(join(database.root, historical.artifactPath));
    database.importSnapshot('example', files([historical]), { kind: 'git' });
    expect(database.verify()).toMatchObject({
      ok: false,
      unknown: 1,
      issues: [expect.objectContaining({ kind: 'missing-blob' })],
    });
    record(database.root, 'unreferenced');
    expect(database.scanArtifacts()).toEqual({ added: 1, files: 1 });
    expect(database.scanArtifacts()).toEqual({ added: 0, files: 1 });
  });

  it('exports a complete source projection and removes files absent from selected snapshot', () => {
    const database = store();
    const captured = record(database.root);
    const older = database.importSnapshot('example', files([captured]), {
      kind: 'git',
      revision: 'a',
    });
    const newer = database.importSnapshot(
      'example',
      { ...files([captured], 2), 'costs.json': '[]' },
      { kind: 'git', revision: 'b' },
    );
    database.exportSnapshot(newer);
    const directory = join(database.root, 'data/sources/example');
    expect(existsSync(join(directory, 'costs.json'))).toBe(true);
    database.exportSnapshot(older);
    expect(existsSync(join(directory, 'costs.json'))).toBe(false);
    expect(readFileSync(join(directory, 'candidates.json'), 'utf8')).toBe(
      files([captured])['candidates.json'],
    );
    expect(database.currentSnapshot('example')?.id).toBe(older);
    expect(() => database.exportSnapshot(older, 'outside')).toThrow(
      'inside data/sources',
    );
  });

  it('recovers an interrupted export at the next open', () => {
    const database = store();
    const directory = database.root;
    const captured = record(directory);
    const snapshot = database.importSnapshot('example', files([captured]), {
      kind: 'git',
    });
    const dbPath = database.dbPath;
    close(database);
    const sqlite = new DatabaseSync(dbPath);
    sqlite
      .prepare(
        'INSERT INTO export_journal(id,snapshot_id,destination,state) VALUES(?,?,?,?)',
      )
      .run('crashed-export', snapshot, 'data/sources/example', 'pending');
    sqlite.close();
    mkdirSync(join(directory, 'data/sources/example'), { recursive: true });
    writeFileSync(
      join(directory, 'data/sources/example/candidates.json'),
      'partial',
    );
    writeFileSync(join(directory, 'data/sources/example/stale.json'), '[]');
    const reopened = store(directory);
    expect(reopened.currentSnapshot('example')?.id).toBe(snapshot);
    expect(
      readFileSync(
        join(directory, 'data/sources/example/candidates.json'),
        'utf8',
      ),
    ).toBe(files([captured])['candidates.json']);
    expect(existsSync(join(directory, 'data/sources/example/stale.json'))).toBe(
      false,
    );
    expect(reopened.recoverExports()).toBe(0);
  });

  it('journals failed attempts independently of content captures', () => {
    const database = store();
    const input = {
      sourceId: 'example',
      requestUrl: 'https://example.test',
      retrievedAt: '2026-10-01T00:00:00.000Z',
      error: 'network failure',
      status: 503,
    };
    database.recordFailure(input);
    database.recordFailure(input);
    expect(database.failures({ sourceId: 'example' })).toHaveLength(2);
    expect(database.captures()).toHaveLength(0);
    expect(database.failures()[0]).toMatchObject(input);
  });

  it('keeps a live source update open and rolls back files, absence and current pointers after owner death', () => {
    const database = store();
    const captured = record(database.root);
    const original = database.importSnapshot('example', files([captured]), {
      kind: 'git',
      revision: 'original',
    });
    database.exportSnapshot(original);
    const update = database.beginSourceUpdate(['example', 'new-source']);
    expect(database.recoverSourceUpdates()).toBe(0);
    const next = database.importSnapshot('example', files([captured], 2), {
      kind: 'git',
      revision: 'new',
    });
    database.exportSnapshot(next);
    mkdirSync(join(database.root, 'data/sources/new-source'), {
      recursive: true,
    });
    writeFileSync(
      join(database.root, 'data/sources/new-source/candidates.json'),
      '[]',
    );
    database.recordSourceUpdateOutput(update);
    const directory = database.root;
    killOwner(database, update);
    const notices = vi.spyOn(console, 'error').mockImplementation(() => {});
    const reopened = store(directory);
    expect(notices).toHaveBeenCalledWith(
      expect.stringContaining('data/sources/example, data/sources/new-source'),
    );
    expect(reopened.currentSnapshot('example')?.id).toBe(original);
    expect(
      readFileSync(
        join(directory, 'data/sources/example/candidates.json'),
        'utf8',
      ),
    ).toBe(files([captured])['candidates.json']);
    expect(existsSync(join(directory, 'data/sources/new-source'))).toBe(false);
    expect(reopened.recoverSourceUpdates()).toBe(0);
  });

  describe('files changed after an update was interrupted', () => {
    const interrupted = () => {
      const database = store();
      const directory = join(database.root, 'data/sources/example');
      const write = (file: string, text: string) =>
        writeFileSync(join(directory, file), text);
      const read = (file: string) =>
        readFileSync(join(directory, file), 'utf8');
      mkdirSync(directory, { recursive: true });
      write('candidates.json', '[1]');
      write('reviewed.json', '{"v":"old"}');
      const update = database.beginSourceUpdate(['example']);
      write('candidates.json', '[2]');
      database.recordSourceUpdateOutput(update);
      killOwner(database, update);
      write('reviewed.json', '{"v":"edited by hand"}');
      write('added.json', '{}');
      return { root: database.root, read };
    };

    it('stops, names them and changes nothing until told what to do', () => {
      const { root: directory, read } = interrupted();
      for (let attempt = 0; attempt < 2; attempt++) {
        let message = '';
        try {
          new EvidenceStore(directory);
        } catch (error) {
          message = String(error);
        }
        expect(message).toContain('data/sources/example/reviewed.json');
        expect(message).toContain('data/sources/example/added.json');
        // The update itself wrote this one.
        expect(message).not.toContain('candidates.json');
        expect(message).toContain('pnpm evidence recover --keep-files');
        expect(message).toContain('pnpm evidence recover --restore-baseline');
      }
      expect(read('reviewed.json')).toBe('{"v":"edited by hand"}');
      expect(read('added.json')).toBe('{}');
      expect(read('candidates.json')).toBe('[2]');
    });

    it('keeps the current files on request', () => {
      const { root: directory, read } = interrupted();
      const database = new EvidenceStore(directory, undefined, {
        recover: false,
      });
      stores.push(database);
      expect(database.verify().issues).toMatchObject([{ kind: 'interrupted' }]);
      expect(database.recoverSourceUpdates('keep')).toBe(1);
      expect(database.verify().ok).toBe(true);
      expect(read('reviewed.json')).toBe('{"v":"edited by hand"}');
      expect(read('candidates.json')).toBe('[2]');
      close(store(directory));
    });

    it('puts the baseline back on request and saves what it replaces', () => {
      const { root: directory, read } = interrupted();
      const notices = vi.spyOn(console, 'error').mockImplementation(() => {});
      const database = new EvidenceStore(directory, undefined, {
        recover: false,
      });
      stores.push(database);
      expect(database.recoverSourceUpdates('restore')).toBe(1);
      expect(read('reviewed.json')).toBe('{"v":"old"}');
      expect(read('candidates.json')).toBe('[1]');
      expect(
        existsSync(join(directory, 'data/sources/example/added.json')),
      ).toBe(false);
      const copies = /artifacts\/evidence\/replaced\/\S+/u.exec(
        notices.mock.calls.flat().join('\n'),
      )![0];
      const saved = (file: string) =>
        readFileSync(join(directory, copies, 'example', file), 'utf8');
      expect(saved('reviewed.json')).toBe('{"v":"edited by hand"}');
      expect(saved('added.json')).toBe('{}');
    });

    it('restores a backup without the update that ran in the other checkout', () => {
      const { root: directory } = interrupted();
      const database = new EvidenceStore(directory, undefined, {
        recover: false,
      });
      stores.push(database);
      const backup = root();
      database.backup(backup);
      const destination = root();
      const file = join(destination, 'data/sources/example/candidates.json');
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, '[3]');
      const restored = EvidenceStore.restore(backup, destination);
      stores.push(restored);
      expect(restored.interruptions()).toEqual([]);
      expect(readFileSync(file, 'utf8')).toBe('[3]');
    });
  });

  it('does not call the export of a running update interrupted', () => {
    const database = store();
    const id = database.importSnapshot(
      'example',
      { 'a.json': '[]' },
      { kind: 'test' },
    );
    const update = database.beginSourceUpdate(['example']);
    const sqlite = new DatabaseSync(database.dbPath);
    sqlite
      .prepare('INSERT INTO export_journal VALUES(?,?,?,?)')
      .run('plan', id, 'data/sources/example', 'pending');
    sqlite.close();
    expect(database.interruptions()).toEqual([]);
    expect(database.verify().ok).toBe(true);
    database.completeSourceUpdate(update);
    expect(database.interruptions()).toEqual([
      expect.stringContaining('An export to data/sources/example'),
    ]);
  });

  it.runIf(existsSync('/proc/self/stat'))(
    'compares start times when another user owns the PID now',
    () => {
      const database = store();
      vi.spyOn(process, 'kill').mockImplementation(() => {
        throw Object.assign(new Error('kill EPERM'), { code: 'EPERM' });
      });
      const update = database.beginSourceUpdate(['example']);
      expect(database.recoverSourceUpdates()).toBe(0);
      const sqlite = new DatabaseSync(database.dbPath);
      sqlite
        .prepare('UPDATE source_updates SET owner_identity=? WHERE id=?')
        .run('0', update);
      sqlite.close();
      expect(database.recoverSourceUpdates()).toBe(1);
      database.beginSourceUpdate(['example']);
    },
  );

  it('backs up consistent SQLite and restores portable blobs/history/projections under another root', () => {
    const database = store();
    const captured = record(database.root);
    database.recordCapture(captured, { status: 200 });
    const snapshot = database.importSnapshot('example', files([captured]), {
      kind: 'git',
      revision: 'a',
    });
    database.exportSnapshot(snapshot);
    database.storeProcess(processInput([captured]), files([captured]));
    const backup = root();
    const manifest = database.backup(backup);
    expect(manifest.blobs).toHaveLength(1);
    expect(JSON.stringify(manifest)).not.toContain(database.root);
    const destination = root();
    const restored = EvidenceStore.restore(backup, destination);
    stores.push(restored);
    expect(restored.verify().ok).toBe(true);
    expect(restored.getSnapshot(snapshot).files).toEqual(files([captured]));
    expect(restored.lookupProcess(processInput([captured])).hit).toBe(true);
    expect(readFileSync(join(destination, captured.artifactPath), 'utf8')).toBe(
      'captured bytes',
    );
    expect(
      readFileSync(
        join(destination, 'data/sources/example/manifest.json'),
        'utf8',
      ),
    ).toBe(files([captured])['manifest.json']);
    expect(() => EvidenceStore.restore(backup, destination)).toThrow(
      'empty database',
    );
  });

  it('verifies the whole backup before writing restored database or blobs', () => {
    const database = store();
    const captured = record(database.root);
    database.recordCapture(captured);
    const backup = root();
    database.backup(backup);
    writeFileSync(join(backup, 'blobs', captured.artifactPath), 'broken');
    const destination = root();
    expect(() => EvidenceStore.restore(backup, destination)).toThrow(
      'Backup blob checksum mismatch',
    );
    expect(existsSync(join(destination, STORE_PATH))).toBe(false);
    expect(existsSync(join(destination, captured.artifactPath))).toBe(false);
  });

  it('rejects future schema versions, invalid snapshot JSON and escaping paths', () => {
    const database = store();
    expect(() =>
      database.importSnapshot(
        'example',
        { '../evil.json': '{}' },
        { kind: 'git' },
      ),
    ).toThrow('Unsafe relative path');
    expect(() =>
      database.importSnapshot(
        'example',
        { 'data.json': 'bad json' },
        { kind: 'git' },
      ),
    ).toThrow();
    const captured = record(database.root);
    expect(() =>
      database.recordCapture({ ...captured, artifactPath: '../outside' }),
    ).toThrow('Unsafe relative path');
    const directory = database.root;
    const dbPath = database.dbPath;
    close(database);
    const sqlite = new DatabaseSync(dbPath);
    sqlite.exec('PRAGMA user_version=999');
    sqlite.close();
    expect(() => new EvidenceStore(directory)).toThrow('newer than supported');
  });

  it('stores a text shared by snapshots and file names once and answers queries by JSON file only', () => {
    const database = store();
    const captured = record(database.root);
    const text = JSON.stringify({ rawName: 'model-b', hashes: [captured.id] });
    const first = database.importSnapshot(
      'example',
      { 'notes.md': text },
      { kind: 'git', revision: 'a' },
    );
    // Cited only from a file that is not JSON: no reference, no model.
    expect(database.references(captured.id)).toEqual([]);
    expect(database.snapshots({ model: 'model-b' })).toEqual([]);
    const second = database.importSnapshot(
      'example',
      { 'a.json': text, 'b.json': text, 'notes.md': text },
      { kind: 'git', revision: 'b' },
    );
    const sqlite = new DatabaseSync(database.dbPath, { readOnly: true });
    expect(sqlite.prepare('SELECT COUNT(*) AS n FROM contents').get()).toEqual({
      n: 1,
    });
    sqlite.close();
    expect(database.references(captured.id)).toEqual(
      ['a.json', 'b.json'].map((file) => ({
        snapshotId: second,
        sourceId: 'example',
        file,
        pointer: '/hashes/0',
        hash: captured.id,
      })),
    );
    expect(
      database.snapshots({ model: 'model-b' }).map(({ id }) => id),
    ).toEqual([second]);
    expect(database.getSnapshot(first).files).toEqual({ 'notes.md': text });
    expect(database.verify().ok).toBe(true);
    expect(() =>
      database.importSnapshot(
        'example',
        { 'notes.md': '\ud800' },
        { kind: 'git' },
      ),
    ).toThrow('not valid Unicode');
  });

  it('reports damage to a shared content for every snapshot that uses it', () => {
    const database = store();
    const captured = record(database.root);
    const [first, second] = ['a', 'b'].map((revision) =>
      database.importSnapshot('example', files([captured]), {
        kind: 'git',
        revision,
      }),
    );
    const cached = { cache: true, now: Date.parse('2026-11-01T00:00:00.000Z') };
    expect(database.verify(cached).ok).toBe(true);
    const sqlite = new DatabaseSync(database.dbPath);
    const candidates =
      "(SELECT content_id FROM snapshot_files WHERE file='candidates.json')";

    // A write to the index alone leaves the snapshots readable.
    sqlite.exec(`DELETE FROM content_models WHERE content_id IN ${candidates}`);
    expect(database.verify(cached)).toMatchObject({
      mode: 'incremental',
      issues: [{ kind: 'content-index' }],
    });
    sqlite.exec(
      `INSERT INTO content_models SELECT DISTINCT content_id,'model-a' FROM snapshot_files WHERE file='candidates.json'`,
    );
    expect(database.verify(cached).ok).toBe(true);

    // SQL gives a content that was never indexed its first JSON name.
    sqlite.exec(
      `INSERT INTO snapshot_files SELECT snapshot_id,'extra.json',content_id FROM snapshot_files WHERE file='validation-report.md'`,
    );
    expect(database.verify(cached)).toMatchObject({
      mode: 'incremental',
      issues: expect.arrayContaining([
        expect.objectContaining({ kind: 'content-index' }),
      ]) as unknown,
    });
    sqlite.exec("DELETE FROM snapshot_files WHERE file='extra.json'");
    expect(database.verify(cached).ok).toBe(true);

    // Another text stored with its own correct hash and index passes the
    // content check; the snapshot IDs still give it away.
    const other = '{}';
    sqlite.exec(`DELETE FROM content_models WHERE content_id IN ${candidates};
      DELETE FROM content_hashes WHERE content_id IN ${candidates}`);
    sqlite
      .prepare(
        `UPDATE contents SET hash=?,bytes=?,body=? WHERE id IN ${candidates}`,
      )
      .run(
        `sha256:${createHash('sha256').update(other).digest('hex')}`,
        other.length,
        zstdCompressSync(other),
      );
    const swapped = database.verify(cached);
    expect(swapped.mode).toBe('incremental');
    expect(
      swapped.issues.map(({ kind, snapshotId }) => [kind, snapshotId]),
    ).toEqual([first, second].map((id) => ['corrupt-snapshot', id]));

    sqlite.exec(`UPDATE contents SET body=x'00' WHERE id IN ${candidates}`);
    sqlite.close();
    expect(database.verify().issues.map(({ kind }) => kind)).toEqual([
      'corrupt-content',
      'corrupt-snapshot',
      'corrupt-snapshot',
    ]);
    expect(() => database.getSnapshot(first!)).toThrow(
      'Corrupt stored content',
    );
    // A new snapshot must not start to rely on the damaged copy.
    expect(() =>
      database.importSnapshot(
        'example',
        { 'candidates.json': other },
        { kind: 'git' },
      ),
    ).toThrow('Corrupt stored content');
  });

  it('cached verify skips unchanged evidence but still catches edits', () => {
    const database = store();
    const captured = record(database.root);
    database.recordCapture(captured, { status: 200 });
    const snapshot = database.importSnapshot('example', files([captured]), {
      kind: 'git',
    });
    const start = Date.parse('2026-11-01T00:00:00.000Z');
    const at = (ms: number) => ({ cache: true, now: start + ms });
    expect(database.verify(at(0))).toMatchObject({ ok: true, mode: 'full' });
    expect(existsSync(database.verifyCachePath)).toBe(true);

    const decode = vi.spyOn(database, 'getSnapshot');
    expect(database.verify(at(1))).toMatchObject({
      ok: true,
      mode: 'incremental',
    });
    expect(decode).not.toHaveBeenCalled();
    expect(database.verify({ ...at(2), full: true }).mode).toBe('full');
    expect(database.verify(at(FULL_VERIFY_INTERVAL_MS + 3)).mode).toBe('full');
    decode.mockRestore();

    // Same length, different bytes: the file signature changes, so the blob
    // is hashed again.
    const blobPath = join(database.root, captured.artifactPath);
    const original = readFileSync(blobPath);
    writeFileSync(blobPath, Buffer.alloc(original.length, 120));
    const tampered = database.verify(at(FULL_VERIFY_INTERVAL_MS + 4));
    expect(tampered.mode).toBe('incremental');
    expect(tampered.issues).toContainEqual(
      expect.objectContaining({ kind: 'corrupt-blob' }),
    );
    // A failed check withdraws the cache: the next run is full again.
    expect(existsSync(database.verifyCachePath)).toBe(false);
    writeFileSync(blobPath, original);
    expect(database.verify(at(FULL_VERIFY_INTERVAL_MS + 5))).toMatchObject({
      ok: true,
      mode: 'full',
    });

    // Same text stored as a BLOB is a write, so the snapshot is checked.
    const sqlite = new DatabaseSync(database.dbPath);
    const retype = (type: string) =>
      sqlite
        .prepare(
          `UPDATE snapshots SET source_id=CAST(source_id AS ${type}) WHERE id=?`,
        )
        .run(snapshot);
    retype('BLOB');
    const retyped = database.verify(at(FULL_VERIFY_INTERVAL_MS + 6));
    expect(retyped.mode).toBe('incremental');
    expect(retyped.issues).toContainEqual(
      expect.objectContaining({ kind: 'corrupt-snapshot' }),
    );
    retype('TEXT');
    expect(database.verify(at(FULL_VERIFY_INTERVAL_MS + 7)).ok).toBe(true);

    sqlite
      .prepare('UPDATE snapshots SET provenance=? WHERE id=?')
      .run('{}', snapshot);
    sqlite.close();
    const edited = database.verify(at(FULL_VERIFY_INTERVAL_MS + 8));
    expect(edited.mode).toBe('incremental');
    expect(edited.issues).toContainEqual(
      expect.objectContaining({ kind: 'corrupt-snapshot' }),
    );
  });

  it.for(['file', 'directory'] as const)(
    'rechecks a retargeted %s symlink even when the cached blob inode matches',
    (kind, { skip }) => {
      const database = store();
      const captured = record(database.root);
      database.recordCapture(captured);
      const blob = join(database.root, captured.artifactPath);
      const alias = kind === 'file' ? blob : dirname(blob);
      const inside = `${alias}.original`;
      const outsideRoot = root();
      const outsideBlob = join(outsideRoot, captured.artifactPath);
      const outside = kind === 'file' ? outsideBlob : dirname(outsideBlob);
      mkdirSync(dirname(outsideBlob), { recursive: true });
      // Both targets resolve to the same file signature, even after the swap.
      linkSync(blob, outsideBlob);
      renameSync(alias, inside);
      try {
        symlinkSync(inside, alias, kind === 'file' ? 'file' : 'dir');
      } catch (error) {
        if (
          process.platform === 'win32' &&
          (error as NodeJS.ErrnoException).code === 'EPERM'
        )
          skip(
            'Creating symlinks requires Windows Developer Mode or privilege',
          );
        throw error;
      }
      const options = { cache: true };
      expect(database.verify(options)).toMatchObject({
        ok: true,
        mode: 'full',
      });
      expect(database.verify(options)).toMatchObject({
        ok: true,
        mode: 'incremental',
      });

      rmSync(alias);
      symlinkSync(outside, alias, kind === 'file' ? 'file' : 'dir');
      const invalid = {
        kind: 'invalid-path',
        path: captured.artifactPath,
        message: `Error: Path escapes root through a symlink: ${captured.artifactPath}`,
      };
      expect(database.verify(options)).toMatchObject({
        ok: false,
        mode: 'incremental',
        unknown: 0,
        issues: [invalid],
      });

      // A missing leaf still requires checking the existing ancestor.
      rmSync(outsideBlob);
      expect(database.verify()).toMatchObject(
        kind === 'directory'
          ? { ok: false, unknown: 0, issues: [invalid] }
          : {
              ok: false,
              unknown: 1,
              issues: [{ kind: 'missing-blob', path: captured.artifactPath }],
            },
      );
    },
  );

  it.runIf(process.platform === 'linux' && existsSync('/proc/self/fd'))(
    'rejects a symlink to a path that only matches the root after lossy UTF-8 decoding',
    () => {
      const parent = root();
      const database = store(join(parent, '\uFFFD'));
      const captured = record(database.root);
      database.recordCapture(captured);
      expect(database.verify().ok).toBe(true);
      const blob = join(database.root, captured.artifactPath);
      const outside = Buffer.concat([
        Buffer.from(`${parent}/`),
        Buffer.of(0xff),
      ]);
      const outsideBlob = Buffer.concat([outside, Buffer.from('/blob')]);
      mkdirSync(outside);
      renameSync(blob, outsideBlob);
      symlinkSync(outsideBlob, blob);

      expect(database.verify()).toMatchObject({
        ok: false,
        unknown: 0,
        issues: [
          {
            kind: 'invalid-path',
            path: captured.artifactPath,
            message: expect.stringContaining(
              'Path is not valid UTF-8',
            ) as unknown,
          },
        ],
      });
    },
  );

  it('cached verify cannot be blinded by resetting change counters', () => {
    const database = store();
    const captured = record(database.root);
    database.recordCapture(captured, { status: 200 });
    database.importSnapshot('example', files([captured]), { kind: 'git' });
    const sqlite = new DatabaseSync(database.dbPath);
    for (const counters of ['snapshot_changes', 'content_changes']) {
      expect(() => sqlite.exec(`DELETE FROM ${counters}`)).toThrow('only grow');
      expect(() => sqlite.exec(`UPDATE ${counters} SET n=0`)).toThrow(
        'only grow',
      );
      expect(() =>
        sqlite.exec(`REPLACE INTO ${counters} SELECT * FROM ${counters}`),
      ).toThrow('only grow');
    }
    sqlite.close();
  });

  it('cached verify does not trust a cache left beside another database', () => {
    const database = store();
    const captured = record(database.root);
    database.recordCapture(captured, { status: 200 });
    database.importSnapshot('example', files([captured]), { kind: 'git' });
    const start = Date.parse('2026-11-01T00:00:00.000Z');
    expect(database.verify({ cache: true, now: start }).ok).toBe(true);
    const cache = readFileSync(database.verifyCachePath);
    close(database);

    // Same path, same schema and counters, but a different file.
    const copy = `${database.dbPath}.copy`;
    copyFileSync(database.dbPath, copy);
    renameSync(copy, database.dbPath);
    writeFileSync(database.verifyCachePath, cache);
    expect(
      store(database.root).verify({ cache: true, now: start + 1 }).mode,
    ).toBe('full');
  });

  it('cached verify cannot be blinded by dropping the change triggers', () => {
    const database = store();
    const captured = record(database.root);
    database.recordCapture(captured, { status: 200 });
    const snapshot = database.importSnapshot('example', files([captured]), {
      kind: 'git',
    });
    const start = Date.parse('2026-11-01T00:00:00.000Z');
    const at = (ms: number) => ({ cache: true, now: start + ms });
    expect(database.verify(at(0)).ok).toBe(true);

    const sqlite = new DatabaseSync(database.dbPath);
    const definition = (
      sqlite
        .prepare(
          "SELECT sql FROM sqlite_master WHERE name='snapshots_count_update'",
        )
        .get() as { sql: string }
    ).sql;
    sqlite.exec('DROP TRIGGER snapshots_count_update');
    expect(database.verify(at(1)).issues).toContainEqual(
      expect.objectContaining({ kind: 'sqlite' }),
    );
    sqlite.exec(definition);
    expect(database.verify(at(2)).ok).toBe(true);
    expect(database.verify(at(3)).mode).toBe('incremental');

    // An edit made while the trigger is gone is not counted, but putting the
    // trigger back changes the schema, so the next run is full.
    sqlite.exec('DROP TRIGGER snapshots_count_update');
    sqlite
      .prepare('UPDATE snapshots SET provenance=? WHERE id=?')
      .run('{}', snapshot);
    sqlite.exec(definition);
    sqlite.close();
    const restored = database.verify(at(4));
    expect(restored.mode).toBe('full');
    expect(restored.issues).toContainEqual(
      expect.objectContaining({ kind: 'corrupt-snapshot' }),
    );
  });
});
