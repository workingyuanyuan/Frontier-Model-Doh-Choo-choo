import { randomUUID } from 'node:crypto';
import { link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  EvidenceRecordSchema,
  sha256,
  type EvidenceRecord,
} from '@llm-bench/benchmark-data';

const EXTENSIONS: Record<string, string> = {
  'application/json': '.json',
  'application/javascript': '.js',
  'text/javascript': '.js',
  'application/zip': '.zip',
  'application/octet-stream': '.bin',
  'application/pdf': '.pdf',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'text/html': '.html',
  'text/csv': '.csv',
  'text/plain': '.txt',
  'text/markdown': '.md',
};

const extensionForMediaType = (mediaType: string): string => {
  const extension = EXTENSIONS[mediaType];
  if (!extension) {
    throw new Error(`unsupported artifact media type: ${mediaType}`);
  }
  return extension;
};

export const buildArtifactRecord = (
  bytes: Uint8Array,
  mediaType: string,
  artifactPath: string,
  overrides: Partial<
    Pick<
      EvidenceRecord,
      | 'sourceId'
      | 'retrievedAt'
      | 'requestUrl'
      | 'finalUrl'
      | 'method'
      | 'metadata'
    >
  > = {},
): EvidenceRecord => {
  const digest = sha256(bytes);
  return EvidenceRecordSchema.parse({
    schemaVersion: 'evidence-record-v1',
    id: digest,
    sourceId: overrides.sourceId ?? 'local-fixture',
    retrievedAt: overrides.retrievedAt ?? '1970-01-01T00:00:00.000Z',
    requestUrl: overrides.requestUrl ?? 'https://example.test/evidence',
    finalUrl: overrides.finalUrl ?? 'https://example.test/evidence',
    mediaType,
    byteLength: bytes.byteLength,
    sha256: digest,
    artifactPath,
    method: overrides.method ?? 'MANUAL',
    metadata: overrides.metadata ?? {},
  });
};

export const verifyArtifactRecord = (
  record: EvidenceRecord,
  bytes: Uint8Array,
): void => {
  if (record.sha256 !== sha256(bytes)) {
    throw new Error('artifact hash does not match its evidence record');
  }
  if (record.byteLength !== bytes.byteLength) {
    throw new Error('artifact byte length does not match its evidence record');
  }
};

const errorCode = (error: unknown): unknown =>
  error instanceof Error && 'code' in error ? error.code : undefined;

export const writeContentAddressedArtifact = async (
  root: string,
  bytes: Uint8Array,
  mediaType: string,
): Promise<{ path: string; record: EvidenceRecord }> => {
  const digest = sha256(bytes).slice('sha256:'.length);
  const extension = extensionForMediaType(mediaType);
  const artifactPath = `${digest.slice(0, 2)}/${digest}${extension}`;
  const path = join(root, artifactPath);
  await mkdir(join(root, digest.slice(0, 2)), { recursive: true });

  const verifyExisting = async (): Promise<void> => {
    const existing = await readFile(path);
    if (sha256(existing) !== `sha256:${digest}`) {
      throw new Error('existing content-addressed artifact is corrupt');
    }
  };

  try {
    await verifyExisting();
  } catch (error) {
    if (errorCode(error) !== 'ENOENT') throw error;
    // Publish atomically: write a private temp file, then hard-link it into
    // place. A concurrent writer of the same bytes either wins the link or
    // gets EEXIST and verifies the complete file the winner published.
    const temp = `${path}.${process.pid}.${randomUUID()}.tmp`;
    try {
      await writeFile(temp, bytes, { flag: 'wx' });
      await link(temp, path);
    } catch (linkError) {
      if (errorCode(linkError) !== 'EEXIST') throw linkError;
      await verifyExisting();
    } finally {
      await rm(temp, { force: true });
    }
  }

  const record = buildArtifactRecord(bytes, mediaType, artifactPath);
  return { path, record };
};
