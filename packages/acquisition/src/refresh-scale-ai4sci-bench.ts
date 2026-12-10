import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { SourceManifestSchema } from '@llm-bench/benchmark-data';
import {
  SCALE_AI4SCI_BENCH_CHART_URL,
  SCALE_AI4SCI_BENCH_PAGE_URL,
  materializeScaleAi4sciBench,
} from './scale-ai4sci-bench-materializer.js';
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
  const chart = await captureArtifact({
    root,
    sourceId: 'scale-ai4sci-bench',
    url: SCALE_AI4SCI_BENCH_CHART_URL,
    retrievedAt: observedAt,
    mediaType: 'image/svg+xml',
    method: 'DOM',
    metadata: {
      captureScope:
        'organizer repository leaderboard chart naming the effort and harness of each arm',
    },
  });
  const catalog = await readJson<{
    models: { modelId: string; displayName: string; aliases?: string[] }[];
  }>(join(root, 'data/mappings/models.json'));
  const result = materializeScaleAi4sciBench(page.text, chart.text, {
    pageEvidenceId: page.record.id,
    chartEvidenceId: chart.record.id,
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
    targetUrls: [SCALE_AI4SCI_BENCH_PAGE_URL, SCALE_AI4SCI_BENCH_CHART_URL],
    benchmarkIds: ['ai4sci-bench'],
    accessMethods: ['NEXT_RSC', 'DOM'],
    completeness: {
      expectedCountMethod:
        'Compare the rendered leaderboard population with the complete Next RSC entry list and with the arms of the organizer repository chart.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      'entries[].model': 'model.rawName',
      'entries[].score': 'normalizedScore',
      'leaderboard_light.svg agent label effort': 'profile.effort',
      'leaderboard_light.svg harness line': 'profile.harness',
      'entries[].confidenceInterval_upper':
        'Evidence.metadata.confidenceIntervals; provenance.confidenceIntervalUpper',
    },
    fallbackMethods: ['DOM', 'VISUAL'],
    lastVerifiedAt: observedAt,
    notes: [
      'Headline Pass@1: share of single attempts that pass, over 100 end-to-end scientific analysis tasks with three attempts per task. No benchmark version is published.',
      "Each model runs in its developer's harness; three models also ran at a higher reasoning effort, so one model name can appear twice on the page.",
      'The page carries no effort label. Effort and harness come from the organizer repository chart, joined on model name and score to 0.1; arms sharing model and score are paired in listed order.',
      'Exact catalog display names and aliases resolve existing model identities; unresolved identities remain null.',
      'No cost records are materialized.',
    ],
  });
  const directory = join(root, 'data/sources/scale-ai4sci-bench');
  await mkdir(directory, { recursive: true });
  await writeMetadataJson(join(directory, 'manifest.json'), manifest);
  await writeMetadataJson(join(directory, 'evidence-index.json'), [
    page.record,
    chart.record,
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
