import { surgeVisualRowCount } from './surge-refresh-utils.js';
import { join } from 'node:path';
import {
  materializeSurgePercentLeaderboard,
  surgePercentLeaderboardManifest,
} from './surge-percent-leaderboard.js';
import { SURGE_PERCENT_LEADERBOARDS } from './surge-percent-leaderboard-specs.js';
import {
  captureArtifact,
  getWorkspaceRoot,
  writeSourceSnapshot,
} from './refresh-utils.js';

const SPEC = SURGE_PERCENT_LEADERBOARDS['surge-gdp-xlsx'];

async function main() {
  const visualRowCount = surgeVisualRowCount('GDP.xlsx');
  const root = getWorkspaceRoot();
  const observedAt = new Date().toISOString();
  const page = await captureArtifact({
    root,
    sourceId: 'surge-gdp-xlsx',
    url: SPEC.pageUrl,
    retrievedAt: observedAt,
    mediaType: 'text/html',
    method: 'DOM',
    metadata: { renderedRows: visualRowCount, scope: 'main leaderboard' },
  });
  const result = materializeSurgePercentLeaderboard(SPEC, page.text, {
    evidenceId: page.record.id,
    observedAt,
    visualRowCount,
  });
  const manifest = surgePercentLeaderboardManifest(SPEC, observedAt);
  const directory = join(root, 'data', 'sources', 'surge-gdp-xlsx');
  await writeSourceSnapshot(
    directory,
    manifest,
    [page.record],
    result.candidates,
    () => result.validationReport,
  );
  console.log(
    JSON.stringify({
      candidates: result.candidates.length,
      renderedRows: result.visibleRows,
    }),
  );
}
await main();
