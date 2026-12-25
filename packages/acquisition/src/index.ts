import { randomUUID } from 'node:crypto';
import { link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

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

const ensureInside = (root: string, path: string): void => {
  const resolvedRoot = resolve(root);
  const resolvedPath = resolve(path);
  if (
    resolvedPath !== resolvedRoot &&
    !resolvedPath.startsWith(`${resolvedRoot}${sep}`)
  ) {
    throw new Error('artifact path escapes its configured root');
  }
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
  const path = join(root, digest.slice(0, 2), `${digest}${extension}`);
  ensureInside(root, path);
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

  const relativePath = path
    .slice(resolve(root).length)
    .replace(/^[/\\]+/u, '')
    .replaceAll('\\', '/');
  const record = buildArtifactRecord(bytes, mediaType, relativePath);
  if (extname(path) !== extension) {
    throw new Error('artifact extension does not match its media type');
  }
  return { path, record };
};

export { materializeEpoch } from './epoch-materializer.js';
export {
  extractLiveBenchMetadata,
  materializeLiveBench,
} from './livebench-materializer.js';
export { materializeDeepSwe } from './deepswe-materializer.js';
export {
  FRONTIER_CODE_1_1_BENCHMARK_ID,
  FRONTIER_CODE_2_0_BENCHMARK_ID,
  FRONTIER_CODE_2_0_DATA_URL,
  FRONTIER_CODE_DATA_URL,
  FRONTIER_CODE_PAGE_URL,
  extractFrontierCodeTopTen,
  frontierCodeValidationReport,
  materializeFrontierCode11,
  materializeFrontierCode20,
  rebuildFrontierCodeFromEvidence,
} from './frontier-code-materializer.js';
export {
  ARTIFICIAL_ANALYSIS_EVALUATION_SLUGS,
  compareArtificialAnalysisApi,
  decodeArtificialAnalysisRsc,
  extractArtificialAnalysisRscRows,
  isArtificialAnalysisActiveRow,
  isArtificialAnalysisValuePresent,
  materializeArtificialAnalysisRsc,
} from './artificial-analysis-rsc.js';
export {
  materializeArtificialAnalysisCosts,
  materializeDeepSweCosts,
  materializeLiveBenchCosts,
} from './pricing-materializers.js';
export {
  ARC_PRIZE_DATASETS_URL,
  ARC_PRIZE_EVALUATIONS_URL,
  ARC_PRIZE_MODELS_URL,
  ARC_PRIZE_PAGE_URL,
  BENCHMARK_ID as ARC_PRIZE_BENCHMARK_ID,
  BENCHMARK_VERSION as ARC_PRIZE_BENCHMARK_VERSION,
  PROMOTED_DATASET_ID as ARC_PRIZE_PROMOTED_DATASET_ID,
  materializeArcPrize,
} from './arc-prize-materializer.js';
export {
  ZAPIER_BENCHMARK_ID,
  ZAPIER_PAGE_URL,
  ZAPIER_ROUTE_FEATURE,
  ZAPIER_SOURCE_ID,
  ZAPIER_V15_BENCHMARK_ID,
  extractZapierModuleUrls,
  findZapierRouteModule,
  materializeZapier,
  parseZapierCost,
  parseZapierRouteModule,
  parseZapierV15Board,
} from './zapier-materializer.js';
export {
  APPROVED_VALS_BENCHMARKS,
  COMPOSITE_VALS_SLUGS,
  VALS_INDEX_URL,
  VALS_SOURCE_ID,
  decodeHtmlEntities,
  decodeValsEffort,
  extractValsBenchmarkSlugs,
  materializeVals,
  parseValsBenchmarkPage,
  unwrapAstroValue,
} from './vals-materializer.js';
