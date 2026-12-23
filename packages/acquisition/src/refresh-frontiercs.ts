import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { SourceManifestSchema } from '@llm-bench/benchmark-data';
import {
  FRONTIERCS_BENCHMARK_ID,
  FRONTIERCS_PAGE_URL,
  FRONTIERCS_SOURCE_ID,
  frontierCsDataUrl,
  materializeFrontierCs,
} from './frontiercs-materializer.js';
import {
  captureArtifact,
  getWorkspaceRoot,
  writeMetadataJson,
} from './refresh-utils.js';

async function main() {
  const root = resolve(
    process.argv.slice(2).find((argument) => !argument.startsWith('--')) ??
      getWorkspaceRoot(),
  );
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId: FRONTIERCS_SOURCE_ID,
    url: FRONTIERCS_PAGE_URL,
    retrievedAt: observedAt,
    mediaType: 'text/html',
    method: 'DOM',
    metadata: { captureScope: 'complete FrontierCS 2 page' },
  });
  const data = await captureArtifact({
    root,
    sourceId: FRONTIERCS_SOURCE_ID,
    url: frontierCsDataUrl(page.text),
    retrievedAt: observedAt,
    mediaType: 'text/javascript',
    method: 'EMBEDDED_JSON',
    metadata: { captureScope: 'results script loaded by the page' },
  });
  const result = materializeFrontierCs(page.text, data.text, {
    pageEvidenceId: page.record.id,
    dataEvidenceId: data.record.id,
    observedAt,
  });
  const manifest = SourceManifestSchema.parse({
    schemaVersion: 'source-manifest-v1',
    sourceId: FRONTIERCS_SOURCE_ID,
    displayName: 'FrontierCS',
    role: 'ORGANIZER',
    baseUrl: FRONTIERCS_PAGE_URL,
    targetUrls: [FRONTIERCS_PAGE_URL],
    benchmarkIds: [FRONTIERCS_BENCHMARK_ID],
    accessMethods: ['DOM', 'EMBEDDED_JSON'],
    completeness: {
      expectedCountMethod:
        'Every listed model needs a published pass rate and 48 runs whose passes add up to it.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      'MODELS[].name': 'model.rawName',
      'MODELS[].h': 'profile.harness',
      'PASS[id]': 'rawScore = 100 * passed / total',
    },
    fallbackMethods: ['VISUAL'],
    lastVerifiedAt: observedAt,
    notes: [
      'Pass rate only (2026-12-23 user decision); FCI, mean score and estimated cost stay in raw evidence.',
      'The page states no reasoning effort. Efforts come from a reviewed list; a model outside it stays EXCLUDED until reviewed.',
    ],
  });
  const directory = join(root, 'data/sources', FRONTIERCS_SOURCE_ID);
  await mkdir(directory, { recursive: true });
  await writeMetadataJson(join(directory, 'manifest.json'), manifest);
  await writeMetadataJson(join(directory, 'evidence-index.json'), [
    page.record,
    data.record,
  ]);
  await writeMetadataJson(
    join(directory, 'candidates.json'),
    result.candidates,
  );
  await writeFile(
    join(directory, 'validation-report.md'),
    result.validationReport,
  );
  console.log(
    JSON.stringify({
      candidates: result.candidates.length,
      excluded: result.candidates
        .filter(({ inclusion }) => inclusion === 'EXCLUDED')
        .map(({ model }) => model.rawName),
      unresolved: result.candidates
        .filter(({ model }) => model.canonicalModelId === null)
        .map(({ model }) => model.rawName),
    }),
  );
}

await main();
