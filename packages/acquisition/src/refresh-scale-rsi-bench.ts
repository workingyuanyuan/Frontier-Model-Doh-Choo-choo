import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { SourceManifestSchema } from '@llm-bench/benchmark-data';
import {
  SCALE_RSI_BENCH_PAGE_URL,
  materializeScaleRsiBench,
} from './scale-rsi-bench-materializer.js';
import {
  captureArtifact,
  getWorkspaceRoot,
  readJson,
  writeMetadataJson,
} from './refresh-utils.js';

async function main() {
  const args = process.argv.slice(2).filter((argument) => argument !== '--');
  const root = resolve(
    args.find((argument) => !argument.startsWith('--')) ?? getWorkspaceRoot(),
  );
  const visualRowCount = Number(
    args
      .find((argument) => argument.startsWith('--visual-row-count='))
      ?.split('=')[1],
  );
  if (!Number.isInteger(visualRowCount) || visualRowCount <= 0)
    throw new Error(
      'A verified --visual-row-count=<positive integer> is required',
    );
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId: 'scale-rsi-bench',
    url: SCALE_RSI_BENCH_PAGE_URL,
    retrievedAt: observedAt,
    mediaType: 'text/html',
    method: 'NEXT_RSC',
    metadata: {
      captureScope: 'complete HTML with Next RSC leaderboard entries',
      renderedRows: visualRowCount,
    },
  });
  const catalog = await readJson<{
    models: { modelId: string; displayName: string; aliases?: string[] }[];
  }>(join(root, 'data/mappings/models.json'));
  const result = materializeScaleRsiBench(page.text, {
    evidenceId: page.record.id,
    observedAt,
    visualRowCount,
    models: catalog.models,
  });
  page.record.metadata = {
    ...page.record.metadata,
    materializedRows: result.candidates.length,
    confidenceIntervals: result.confidenceIntervals,
  };
  const manifest = SourceManifestSchema.parse({
    schemaVersion: 'source-manifest-v1',
    sourceId: 'scale-rsi-bench',
    displayName: 'Scale RSI Bench',
    role: 'ORGANIZER',
    baseUrl: SCALE_RSI_BENCH_PAGE_URL,
    targetUrls: [SCALE_RSI_BENCH_PAGE_URL],
    benchmarkIds: ['rsi-bench'],
    accessMethods: ['NEXT_RSC', 'DOM'],
    completeness: {
      expectedCountMethod:
        'Compare the rendered leaderboard population with the complete Next RSC entry list.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      'entries[].model': 'model.rawName / profile.harness / profile.effort',
      'entries[].score': 'normalizedScore',
      'entries[].confidenceInterval_upper':
        'Evidence.metadata.confidenceIntervals; provenance.confidenceIntervalUpper',
    },
    fallbackMethods: ['DOM', 'VISUAL'],
    lastVerifiedAt: observedAt,
    notes: [
      'Headline mean score: share of the gap closed between each task baseline and its theoretical best, averaged over attempts, then over 45 LLM R&D tasks. No benchmark version is published.',
      'Three attempts are scheduled per model and task; a few results use two while reruns are pending.',
      'Exact catalog display names and aliases resolve existing model identities; unresolved identities remain null.',
      'Harness and effort come only from the row label. Configuration fields not disclosed for each model remain null.',
      'No cost records are materialized.',
    ],
  });
  const directory = join(root, 'data/sources/scale-rsi-bench');
  await mkdir(directory, { recursive: true });
  await writeMetadataJson(join(directory, 'manifest.json'), manifest);
  await writeMetadataJson(join(directory, 'evidence-index.json'), [
    page.record,
  ]);
  await writeMetadataJson(
    join(directory, 'candidates.json'),
    result.candidates,
  );
  await writeMetadataJson(join(directory, 'costs.json'), []);
  await writeFile(
    join(directory, 'validation-report.md'),
    result.validationReport,
  );
  console.log(
    JSON.stringify({
      configurations: result.candidates.length,
      visibleRows: result.visibleRows,
      costs: 0,
    }),
  );
}

await main();
