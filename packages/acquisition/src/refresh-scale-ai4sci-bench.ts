import { join } from 'node:path';
import { integerOption, rootArgument } from './cli-options.js';
import { SourceManifestSchema } from '@llm-bench/benchmark-data';
import {
  SCALE_AI4SCI_BENCH_PAGE_URL,
  materializeScaleAi4sciBench,
} from './scale-ai4sci-bench-materializer.js';
import {
  captureArtifact,
  readJson,
  writeSourceSnapshot,
} from './refresh-utils.js';

async function main() {
  const root = rootArgument();
  const visualRowCount = integerOption(
    '--visual-row-count',
    'rendered AI4Sci-Bench rows',
  );
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId: 'scale-ai4sci-bench',
    url: SCALE_AI4SCI_BENCH_PAGE_URL,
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
  const result = materializeScaleAi4sciBench(page.text, {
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
    sourceId: 'scale-ai4sci-bench',
    displayName: 'Scale AI4Sci-Bench',
    role: 'ORGANIZER',
    baseUrl: SCALE_AI4SCI_BENCH_PAGE_URL,
    targetUrls: [SCALE_AI4SCI_BENCH_PAGE_URL],
    benchmarkIds: ['ai4sci-bench'],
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
      'Headline Pass@1: share of single attempts that pass, over 100 end-to-end scientific analysis tasks with three attempts per task. No benchmark version is published.',
      "Each model runs in its developer's harness. Harness and effort come only from the row label; a label without both stops the refresh.",
      'The leaderboard page is the only source (user decision 2026-12-28); the organizer repository chart is no longer read.',
      'Exact catalog display names and aliases resolve existing model identities; unresolved identities remain null.',
      'No cost records are materialized.',
    ],
  });
  const directory = join(root, 'data/sources/scale-ai4sci-bench');
  await writeSourceSnapshot(
    directory,
    manifest,
    [page.record],
    result.candidates,
    () => result.validationReport,
    { costs: [], prettyCandidates: true },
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
