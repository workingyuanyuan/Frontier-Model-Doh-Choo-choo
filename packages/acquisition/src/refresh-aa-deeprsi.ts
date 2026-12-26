import { join, resolve } from 'node:path';
import {
  EvidenceRecordSchema,
  SourceManifestSchema,
} from '@llm-bench/benchmark-data';
import {
  AA_DEEPRSI_BENCHMARK_ID,
  AA_DEEPRSI_CHART_URL,
  AA_DEEPRSI_METHODOLOGY,
  AA_DEEPRSI_PAGE_URL,
  AA_DEEPRSI_SOURCE_ID,
  materializeAADeepRsi,
} from './aa-deeprsi-materializer.js';
import { rootArgument } from './cli-options.js';
import { writeContentAddressedArtifact } from './index.js';
import {
  captureArtifact,
  readText,
  writeSourceSnapshot,
} from './refresh-utils.js';
import { asRecord } from './materializer-utils.js';
import { recordCapturedEvidence } from './source-processing.js';

const root = rootArgument();
const chartPath = process.argv
  .find((argument) => argument.startsWith('--rendered-chart='))
  ?.slice('--rendered-chart='.length);
if (!chartPath)
  throw new Error(
    'Provide --rendered-chart=<path> with the reviewed DeepRSI headline chart DOM capture',
  );

const chartText = await readText(resolve(root, chartPath));
const rendered = asRecord(JSON.parse(chartText));
const chartObservedAt = rendered?.observedAt;
if (
  typeof chartObservedAt !== 'string' ||
  !Number.isFinite(Date.parse(chartObservedAt))
)
  throw new Error(
    'DeepRSI headline chart capture must include its observedAt timestamp',
  );

const observedAt = new Date().toISOString();
const page = await captureArtifact({
  root,
  sourceId: AA_DEEPRSI_SOURCE_ID,
  url: AA_DEEPRSI_PAGE_URL,
  retrievedAt: observedAt,
  mediaType: 'text/html',
  method: 'NEXT_RSC',
  metadata: {
    captureScope: 'Original HTML with the headline initialModels array',
  },
});
const chart = await writeContentAddressedArtifact(
  join(root, 'artifacts/sha256'),
  new TextEncoder().encode(chartText),
  'application/json',
);
const result = materializeAADeepRsi(page.text, chartText, {
  pageEvidenceId: page.record.id,
  chartEvidenceId: chart.record.id,
  observedAt,
});
const chartEvidence = EvidenceRecordSchema.parse({
  ...chart.record,
  artifactPath: `artifacts/sha256/${chart.record.artifactPath}`,
  sourceId: AA_DEEPRSI_SOURCE_ID,
  requestUrl: AA_DEEPRSI_CHART_URL,
  finalUrl: AA_DEEPRSI_PAGE_URL,
  retrievedAt: chartObservedAt,
  method: 'DOM',
  metadata: {
    captureScope:
      'Rendered headline SVG bar-chart title, subtitle, selection and row labels',
    renderedRows: result.candidates.length,
    originalHttpBytes: false,
  },
});
recordCapturedEvidence(root, chartEvidence);
const manifest = SourceManifestSchema.parse({
  schemaVersion: 'source-manifest-v1',
  sourceId: AA_DEEPRSI_SOURCE_ID,
  displayName: 'Artificial Analysis DeepRSI',
  role: 'INDEPENDENT',
  baseUrl: AA_DEEPRSI_PAGE_URL,
  targetUrls: [AA_DEEPRSI_PAGE_URL, AA_DEEPRSI_CHART_URL],
  benchmarkIds: [AA_DEEPRSI_BENCHMARK_ID],
  accessMethods: ['NEXT_RSC', 'DOM'],
  completeness: {
    expectedCountMethod:
      'Match every initialModels entry to the visibly selected model, chart label and rounded Elo from the headline bar chart.',
    pagination: null,
    visibleComparisonRequired: true,
  },
  fieldMapping: {
    'initialModels[].name': 'model.rawName',
    'initialModels[].release.name': 'model.canonicalModelId',
    'initialModels[].effort.slug': 'profile.effort',
    'initialModels[].isReasoning': 'profile.thinking',
    'initialModels[].score': 'rawScore; normalizedScore derived from Elo',
  },
  fallbackMethods: ['VISUAL'],
  lastVerifiedAt: observedAt,
  notes: [
    AA_DEEPRSI_METHODOLOGY,
    'The headline raw score is an Elo rating with starter code fixed at 1000. The product estimates expected win probability against the starter code using an assumed Elo scale constant of 400.',
    'The complete published headline chart is captured. Task-level results and non-headline metrics remain outside this snapshot.',
  ],
});
await writeSourceSnapshot(
  join(root, 'data/sources', AA_DEEPRSI_SOURCE_ID),
  manifest,
  [page.record, chartEvidence],
  result.candidates,
  () => result.validationReport,
  { costs: [], prettyCandidates: true },
);
console.log(
  JSON.stringify({ configurations: result.candidates.length, costs: 0 }),
);
