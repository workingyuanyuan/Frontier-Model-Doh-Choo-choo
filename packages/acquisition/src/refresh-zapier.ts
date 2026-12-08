import { acquisitionClient } from './safe-network.js';
import { writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { SourceManifestSchema } from '@llm-bench/benchmark-data';

import {
  ZAPIER_BENCHMARK_ID,
  ZAPIER_DEDICATED_NOTE,
  ZAPIER_PAGE_URL,
  ZAPIER_PROMO_NOTE,
  ZAPIER_ROUTE_FEATURE,
  ZAPIER_SOURCE_ID,
  ZAPIER_V15_BENCHMARK_ID,
  findZapierRouteModule,
  materializeZapier,
} from './zapier-materializer.js';
import {
  captureArtifact,
  getWorkspaceRoot,
  prettyDeterministicJson,
  writeMetadataJson,
  previousSnapshotValue,
  readOptionalSnapshotComparison,
  snapshotDeltaMarkdown,
} from './refresh-utils.js';

async function main() {
  const rootArgument = process.argv
    .slice(2)
    .find((argument) => !argument.startsWith('--'));
  const root = resolve(rootArgument ?? getWorkspaceRoot());
  const retrievedAt = new Date().toISOString();
  const sourceDirectory = join(root, 'data', 'sources', ZAPIER_SOURCE_ID);

  const { previousCandidates, previousCosts, previousReport } =
    await readOptionalSnapshotComparison(sourceDirectory);

  const page = await captureArtifact({
    root,
    sourceId: ZAPIER_SOURCE_ID,
    url: ZAPIER_PAGE_URL,
    retrievedAt,
    mediaType: 'text/html',
    method: 'DOM',
    metadata: { captureScope: 'official AutomationBench page and module list' },
  });
  const found = await findZapierRouteModule(
    page.text,
    async (url) =>
      (
        await captureArtifact({
          root,
          sourceId: ZAPIER_SOURCE_ID,
          url,
          retrievedAt,
          mediaType: 'text/javascript',
          method: 'EMBEDDED_JSON',
          metadata: { captureScope: 'route module discovery' },
        })
      ).text,
    ZAPIER_PAGE_URL,
    acquisitionClient.budget,
  );
  const routeModule = await captureArtifact({
    root,
    sourceId: ZAPIER_SOURCE_ID,
    url: found.url,
    retrievedAt,
    mediaType: 'text/javascript',
    method: 'EMBEDDED_JSON',
    metadata: {
      captureScope: 'Framer route module containing AutomationBench table',
      selectedByContentFeature: ZAPIER_ROUTE_FEATURE,
    },
  });

  const result = materializeZapier(routeModule.text, {
    moduleEvidenceId: routeModule.record.id,
    pageEvidenceId: page.record.id,
    moduleUrl: found.url,
    observedAt: retrievedAt,
    discoveredModuleCount: found.discoveredModuleCount,
  });

  // The live page has shipped AutomationBench 1.5 since 2026-12-08; a module
  // without the 1.5 board means the page changed again and needs review.
  const v15 = result.v15;
  if (v15 === null) {
    throw new Error(
      `Zapier route module has no AutomationBench 1.5 board (${ZAPIER_V15_BENCHMARK_ID}); review the source before refreshing`,
    );
  }

  // Each board is checked on its own so 1.5 rows cannot hide lost 1.0 rows.
  for (const { benchmarkId, refreshed } of [
    { benchmarkId: ZAPIER_BENCHMARK_ID, refreshed: result.rowCount },
    { benchmarkId: ZAPIER_V15_BENCHMARK_ID, refreshed: v15.rowCount },
  ]) {
    const previous = previousCandidates.filter(
      (candidate) => candidate.benchmarkId === benchmarkId,
    ).length;
    if (previous > 0 && refreshed < previous) {
      throw new Error(
        `Zapier ${benchmarkId} candidate row count decreased from ${previous} to ${refreshed}`,
      );
    }
  }
  const previousCandidateCount = previousSnapshotValue(
    previousReport,
    'Candidate rows',
    previousCandidates.length,
  );

  page.record.metadata = {
    ...page.record.metadata,
    discoveredModuleCount: found.discoveredModuleCount,
    selectedModuleUrl: found.url,
  };
  routeModule.record.metadata = {
    ...routeModule.record.metadata,
    automationBenchVersion: result.version,
    parsedRows: result.rowCount,
    maximumRank: result.maxRank,
    automationBench15Version: v15.version,
    automationBench15ParsedRows: v15.rowCount,
    automationBench15MaximumRank: v15.maxRank,
    costRecords: result.costs.length,
  };

  const boardRows = (benchmarkId: string) =>
    previousCandidates.filter(
      (candidate) => candidate.benchmarkId === benchmarkId,
    ).length;
  const delta = snapshotDeltaMarkdown([
    {
      label: 'Candidate rows',
      previous: previousCandidateCount,
      refreshed: result.candidates.length,
    },
    {
      label: `Candidate rows (${ZAPIER_BENCHMARK_ID})`,
      previous: boardRows(ZAPIER_BENCHMARK_ID),
      refreshed: result.rowCount,
    },
    {
      label: `Candidate rows (${ZAPIER_V15_BENCHMARK_ID})`,
      previous: boardRows(ZAPIER_V15_BENCHMARK_ID),
      refreshed: v15.rowCount,
    },
    {
      label: 'Cost records',
      previous: previousSnapshotValue(
        previousReport,
        'Cost records',
        previousCosts.length,
      ),
      refreshed: result.costs.length,
    },
    {
      label: 'Canonically unresolved rows',
      previous: previousSnapshotValue(
        previousReport,
        'Canonically unresolved rows',
        previousCandidates.filter(
          ({ model }) => model.canonicalModelId === null,
        ).length,
      ),
      refreshed: result.unresolvedRowsCount + v15.unresolvedRowsCount,
    },
  ]);

  const manifest = SourceManifestSchema.parse({
    schemaVersion: 'source-manifest-v1',
    sourceId: ZAPIER_SOURCE_ID,
    displayName: 'Zapier AutomationBench official leaderboard',
    role: 'ORGANIZER',
    baseUrl: 'https://zapier.com',
    targetUrls: [ZAPIER_PAGE_URL, found.url],
    benchmarkIds: [ZAPIER_BENCHMARK_ID, ZAPIER_V15_BENCHMARK_ID],
    accessMethods: ['DOM', 'EMBEDDED_JSON'],
    completeness: {
      expectedCountMethod:
        'Enumerate every .mjs URL in the official Framer page, select the unique module containing task_completed_correctly, parse every four-column AutomationBench 1.0 row (the "1.0 archive" tab) and every eight-column AutomationBench 1.5 row (the default "1.5" tab, "All" view), and require each board\'s maximum rank to equal its parsed row count.',
      pagination: null,
      visibleComparisonRequired: true,
    },
    fieldMapping: {
      'route module leaderboard model': 'model.rawName / profile.effort',
      'route module 1.0 leaderboard score': `rawScore and normalizedScore for ${ZAPIER_ROUTE_FEATURE} (${ZAPIER_BENCHMARK_ID})`,
      'route module 1.5 leaderboard pass^5': `rawScore and normalizedScore for pass^5 (${ZAPIER_V15_BENCHMARK_ID})`,
      'route module leaderboard Cost / task': 'CostRecord.cost',
      'route module version': 'benchmarkVersion',
    },
    fallbackMethods: ['DOM', 'VISUAL'],
    lastVerifiedAt: retrievedAt,
    notes: [
      `AutomationBench version ${result.version} (${ZAPIER_BENCHMARK_ID}); ${result.rowCount} rows and maximum rank ${result.maxRank}.`,
      `AutomationBench version ${v15.version} (${ZAPIER_V15_BENCHMARK_ID}); ${v15.tasks} tasks x ${v15.trials} trials; ${v15.rowCount} rows and maximum rank ${v15.maxRank}.`,
      `The route module is discovered by the content feature ${ZAPIER_ROUTE_FEATURE}; deployment hashes are never hard-coded.`,
      'AutomationBench 1.0: API-mode task_completed_correctly is the strict headline metric; partial_credit is diagnostic-only and not materialized.',
      `AutomationBench 1.5: pass^5 (solved on all five trials) is the headline metric; pass@1, pass@5, Mastery and tool calls stay in the rawScore locator and are not materialized. Zapier reports 1.5 separately from 1.0 (a different task set), so ${ZAPIER_V15_BENCHMARK_ID} never shares the 1.0 benchmark ID. Followed by agent decision 2026-12-08 (version follow-up per AGENTS.md).`,
      'User ruling 2026-08-23: Zapier AutomationBench is ADOPTED; comparable scores and standard-list task costs are INCLUDED under the approved source policy.',
      `Starred standard price ruling: ${ZAPIER_PROMO_NOTE}`,
      'Raw — means missing cost and emits no CostRecord.',
      `Dedicated-deployment price ruling: ${ZAPIER_DEDICATED_NOTE} The score value remains preserved in the excluded candidate, but the incomparable cost emits no CostRecord.`,
    ],
  });

  const evidenceRecords = [page.record, routeModule.record].toSorted(
    (left, right) => left.requestUrl.localeCompare(right.requestUrl),
  );
  await Promise.all([
    writeMetadataJson(
      join(sourceDirectory, 'evidence-index.json'),
      evidenceRecords,
    ),
    writeFile(
      join(sourceDirectory, 'candidates.json'),
      prettyDeterministicJson(result.candidates),
    ),
    writeFile(
      join(sourceDirectory, 'costs.json'),
      prettyDeterministicJson(result.costs),
    ),
    writeFile(
      join(sourceDirectory, 'validation-report.md'),
      `${result.validationReport.trimEnd()}\n\n${delta}`,
    ),
    writeMetadataJson(join(sourceDirectory, 'manifest.json'), manifest),
  ]);

  console.log(
    JSON.stringify({
      version: result.version,
      modules: found.discoveredModuleCount,
      rows: result.rowCount,
      maxRank: result.maxRank,
      v15Version: v15.version,
      v15Rows: v15.rowCount,
      v15MaxRank: v15.maxRank,
      costs: result.costs.length,
      unresolvedRows: result.unresolvedRowsCount + v15.unresolvedRowsCount,
      v15UnresolvedModels: v15.unresolvedModels,
      excludedRows:
        result.excludedCandidatesCount + v15.excludedCandidatesCount,
    }),
  );
}

await main();
