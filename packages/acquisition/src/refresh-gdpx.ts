import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { SourceManifestSchema } from '@llm-bench/benchmark-data';
import {
  GDPX_PAGE_URL,
  GDPX_SOURCE_ID,
  findGdpxDataChunk,
  materializeGdpx,
} from './gdpx-materializer.js';
import {
  captureArtifact,
  getWorkspaceRoot,
  writeMetadataJson,
} from './refresh-utils.js';
import { acquisitionClient } from './safe-network.js';

async function main() {
  const args = process.argv.slice(2).filter((argument) => argument !== '--');
  const root = resolve(
    args.find((argument) => !argument.startsWith('--')) ?? getWorkspaceRoot(),
  );
  const visualModelCount = Number(
    args
      .find((argument) => argument.startsWith('--visual-model-count='))
      ?.split('=')[1],
  );
  if (!Number.isInteger(visualModelCount) || visualModelCount <= 0)
    throw new Error(
      'A verified --visual-model-count=<positive integer> is required',
    );
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId: GDPX_SOURCE_ID,
    url: GDPX_PAGE_URL,
    retrievedAt: observedAt,
    mediaType: 'text/html',
    method: 'DOM',
    metadata: {
      captureScope: 'complete server-rendered GDPx leaderboard page',
      renderedModels: visualModelCount,
    },
  });
  const capture = (url: string) =>
    captureArtifact({
      root,
      sourceId: GDPX_SOURCE_ID,
      url,
      retrievedAt: observedAt,
      mediaType: 'text/javascript',
      method: 'EMBEDDED_JSON',
      metadata: { captureScope: 'page chunk with the GDPx results' },
    });
  const captured = new Map<string, Awaited<ReturnType<typeof capture>>>();
  const found = await findGdpxDataChunk(
    page.text,
    async (url) => {
      const chunk = await capture(url);
      captured.set(url, chunk);
      return chunk.text;
    },
    acquisitionClient.budget,
  );
  const chunk = captured.get(found.url)!;
  const result = materializeGdpx(page.text, chunk.text, {
    pageEvidenceId: page.record.id,
    chunkEvidenceId: chunk.record.id,
    observedAt,
    visualModelCount,
  });
  const manifest = SourceManifestSchema.parse({
    schemaVersion: 'source-manifest-v1',
    sourceId: GDPX_SOURCE_ID,
    displayName: 'SemiAnalysis GDPx',
    role: 'ORGANIZER',
    baseUrl: GDPX_PAGE_URL,
    targetUrls: [GDPX_PAGE_URL],
    benchmarkIds: ['gdpx'],
    accessMethods: ['DOM', 'EMBEDDED_JSON'],
    completeness: {
      expectedCountMethod:
        'Compare the rendered "Models N of M" total with the embedded models that are not one-domain specialists; every model needs all 14 partners.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      'models[].name': 'model.rawName',
      'models[].reasoning': 'profile.effort',
      'models[].harness': 'profile.harness',
      'results[].score':
        'rawScore = mean over domains of the mean over partners',
      'overall[].costPerTask': 'cost',
    },
    fallbackMethods: ['VISUAL'],
    lastVerifiedAt: observedAt,
    notes: [
      'GDPx score only (2026-12-22 user decision); domain, partner and partial scores stay in raw evidence.',
      '`Persistent` is the effort tier above `max` (user decision 2026-12-22).',
      '`Highest` names no effort tier and stays unlabelled.',
      'Models scored on one domain only (specialists) are omitted.',
    ],
  });
  const directory = join(root, 'data/sources', GDPX_SOURCE_ID);
  await mkdir(directory, { recursive: true });
  await writeMetadataJson(join(directory, 'manifest.json'), manifest);
  await writeMetadataJson(join(directory, 'evidence-index.json'), [
    page.record,
    chunk.record,
  ]);
  await writeMetadataJson(
    join(directory, 'candidates.json'),
    result.candidates,
  );
  await writeMetadataJson(join(directory, 'costs.json'), result.costs);
  await writeFile(
    join(directory, 'validation-report.md'),
    result.validationReport,
  );
  console.log(
    JSON.stringify({
      candidates: result.candidates.length,
      costs: result.costs.length,
      specialists: result.specialists,
      renderedRowsChecked: result.renderedRows,
    }),
  );
}

await main();
