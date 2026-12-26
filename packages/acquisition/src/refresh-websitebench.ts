import { join } from 'node:path';

import { SourceManifestSchema } from '@llm-bench/benchmark-data';

import { integerOption, rootArgument } from './cli-options.js';
import {
  captureArtifact,
  readJson,
  writeSourceSnapshot,
} from './refresh-utils.js';
import type { ScaleCatalogModel } from './scale-swe-atlas-materializer.js';
import {
  materializeWebsiteBench,
  WEBSITEBENCH_PAGE_URL,
  WEBSITEBENCH_PAPER_URL,
} from './websitebench-materializer.js';

const root = rootArgument();
const visualRowCount = integerOption(
  '--visual-row-count',
  'rendered WebsiteBench leaderboard rows',
);
const observedAt = new Date().toISOString();

const page = await captureArtifact({
  root,
  sourceId: 'websitebench',
  url: WEBSITEBENCH_PAGE_URL,
  retrievedAt: observedAt,
  mediaType: 'text/html',
  method: 'EMBEDDED_JSON',
  metadata: {
    captureScope: 'complete organizer page with the default leaderboard',
    renderedRows: visualRowCount,
  },
});
const paper = await captureArtifact({
  root,
  sourceId: 'websitebench',
  url: WEBSITEBENCH_PAPER_URL,
  retrievedAt: observedAt,
  mediaType: 'text/html',
  method: 'DOM',
  metadata: {
    captureScope: 'paper Table 2, Section 4.1, and Table 10',
  },
});
const catalog = await readJson<{ models: ScaleCatalogModel[] }>(
  join(root, 'data/mappings/models.json'),
);
const result = materializeWebsiteBench(page.text, paper.text, {
  pageEvidenceId: page.record.id,
  paperEvidenceId: paper.record.id,
  observedAt,
  visualRowCount,
  models: catalog.models,
});
const manifest = SourceManifestSchema.parse({
  schemaVersion: 'source-manifest-v1',
  sourceId: 'websitebench',
  displayName: 'WebsiteBench',
  role: 'ORGANIZER',
  baseUrl: WEBSITEBENCH_PAGE_URL,
  targetUrls: [WEBSITEBENCH_PAGE_URL, WEBSITEBENCH_PAPER_URL],
  benchmarkIds: ['websitebench'],
  accessMethods: ['EMBEDDED_JSON', 'DOM'],
  completeness: {
    expectedCountMethod:
      'Compare the unfiltered browser table, embedded model list and paper Table 2. Match each Overall score and mean task cost to the displayed precision.',
    pagination: null,
    visibleComparisonRequired: true,
  },
  fieldMapping: {
    '#leaderboard-data models[].name': 'model.rawName',
    '#leaderboard-data models[].source_id': 'model.canonicalModelId lookup',
    '#leaderboard-data models[].overall': 'rawScore / normalizedScore',
    '#leaderboard-data models[].cost': 'CostRecord.cost',
    'Paper Table 10': 'profile.effort / profile.harness',
    'Paper Section 4.1': 'profile.attempts',
  },
  fallbackMethods: ['DOM', 'VISUAL'],
  lastVerifiedAt: observedAt,
  notes: [
    'Use the Overall hidden-test pass rate. The publisher may use the paper headline when tests in the per-site archive differ.',
    'The 70-site corpus has 46,916 declared hidden tests. Each model’s denominator reflects its eligible trials and site test revisions.',
    'No benchmark version is published. The ingestion gate ties the reviewed cohort to the author paper settings.',
    'Use mean reported USD per task from the organizer for cost. Raw evidence retains the tier-specific scores, token counts and turns.',
  ],
});
await writeSourceSnapshot(
  join(root, 'data/sources/websitebench'),
  manifest,
  [page.record, paper.record],
  result.candidates,
  () => result.validationReport,
  { costs: result.costs, prettyCandidates: true },
);
console.log(
  JSON.stringify({
    candidates: result.candidates.length,
    costs: result.costs.length,
    renderedRows: visualRowCount,
  }),
);
