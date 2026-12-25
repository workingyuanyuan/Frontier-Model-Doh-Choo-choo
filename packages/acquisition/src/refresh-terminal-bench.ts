import { join } from 'node:path';
import { integerOption, rootArgument } from './cli-options.js';
import {
  TERMINAL_BENCH_PAGE_URL,
  TERMINAL_BENCH_SOURCE_ID,
  materializeTerminalBench,
  terminalBenchManifest,
} from './terminal-bench-materializer.js';
import { captureArtifact, writeSourceSnapshot } from './refresh-utils.js';

/** Usage: refresh-terminal-bench [root] --visual-model-count=<rendered rows> */
async function main() {
  const root = rootArgument();
  const visualModelCount = integerOption(
    '--visual-model-count',
    'rendered Terminal-Bench rows',
  );
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId: TERMINAL_BENCH_SOURCE_ID,
    url: TERMINAL_BENCH_PAGE_URL,
    retrievedAt: observedAt,
    mediaType: 'text/html',
    method: 'NEXT_RSC',
    metadata: {
      captureScope: 'leaderboard page with embedded Terminal-Bench 4.1 query',
      renderedRows: visualModelCount,
    },
  });
  const result = materializeTerminalBench(page.text, {
    evidenceId: page.record.id,
    observedAt,
    visualModelCount,
  });
  page.record.metadata = {
    ...page.record.metadata,
    configurations: result.configurations,
    distinctModels: result.distinctModels,
    leaderboardUpdatedAt: result.leaderboardUpdatedAt,
    visibleComparisonMatched: true,
  };
  await writeSourceSnapshot(
    join(root, 'data', 'sources', TERMINAL_BENCH_SOURCE_ID),
    terminalBenchManifest(
      observedAt,
      result.configurations,
      result.distinctModels,
    ),
    [page.record],
    result.candidates,
    () => result.validationReport,
  );
  console.log(
    JSON.stringify({
      configurations: result.configurations,
      models: result.distinctModels,
      leaderboardUpdatedAt: result.leaderboardUpdatedAt,
    }),
  );
}

await main();
