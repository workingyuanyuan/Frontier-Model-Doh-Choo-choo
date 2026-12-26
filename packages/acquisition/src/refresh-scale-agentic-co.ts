import { join } from 'node:path';
import { SourceManifestSchema } from '@llm-bench/benchmark-data';
import { integerOption, rootArgument } from './cli-options.js';
import {
  SCALE_AGENTIC_CO_PAGE_URL,
  materializeScaleAgenticCo,
} from './scale-agentic-co-materializer.js';
import { type ScaleCatalogModel } from './scale-swe-atlas-materializer.js';
import {
  captureArtifact,
  readJson,
  writeSourceSnapshot,
} from './refresh-utils.js';

async function main() {
  const root = rootArgument();
  const sourceId = 'scale-agentic-co';
  const visualRowCount = integerOption(
    '--visual-row-count',
    'rendered Agentic Co rows',
  );
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId,
    url: SCALE_AGENTIC_CO_PAGE_URL,
    retrievedAt: observedAt,
    mediaType: 'text/html',
    method: 'NEXT_RSC',
    metadata: {
      captureScope: 'complete HTML with Next RSC leaderboard entries',
      renderedRows: visualRowCount,
    },
  });
  const catalog = await readJson<{ models: ScaleCatalogModel[] }>(
    join(root, 'data/mappings/models.json'),
  );
  const result = materializeScaleAgenticCo(page.text, {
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
    sourceId,
    displayName: 'Scale Enterprise Atlas: Agentic Co',
    role: 'ORGANIZER',
    baseUrl: SCALE_AGENTIC_CO_PAGE_URL,
    targetUrls: [SCALE_AGENTIC_CO_PAGE_URL],
    benchmarkIds: [sourceId],
    accessMethods: ['NEXT_RSC', 'DOM'],
    completeness: {
      expectedCountMethod:
        'Compare the rendered Performance Comparison leaderboard population with the complete Next RSC entry list.',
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
      'Headline score is the strict pass percentage across 55 tasks, each with three independent attempts. A pass meets every rubric criterion and triggers zero safety violations.',
      'The leaderboard has no published benchmark version. Row creation dates are preserved as evidence; they are not score publication dates.',
      'Exact catalog display names and aliases resolve model identities. Harness and effort come from each row label. Missing effort remains null.',
      'No cost records are materialized from the leaderboard.',
    ],
  });
  await writeSourceSnapshot(
    join(root, 'data/sources', sourceId),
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
