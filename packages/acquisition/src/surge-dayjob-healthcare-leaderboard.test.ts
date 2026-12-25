import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  materializeSurgePercentLeaderboard,
  type SurgePercentLeaderboardContext,
} from './surge-percent-leaderboard.js';
import { SURGE_PERCENT_LEADERBOARDS } from './surge-percent-leaderboard-specs.js';

const materializeDayjobHealthcare = (
  html: string,
  context: SurgePercentLeaderboardContext,
) =>
  materializeSurgePercentLeaderboard(
    SURGE_PERCENT_LEADERBOARDS['surge-dayjob-healthcare'],
    html,
    context,
  );

const fixture = readFileSync(
  new URL('../test-fixtures/dayjob-healthcare-page.html', import.meta.url),
  'utf8',
);
const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-10-03T00:00:00.000Z',
  visualRowCount: 32,
};

describe('Surge DAYJOB Healthcare acquisition', () => {
  it('captures the official 32-row main leaderboard with exact scores and provenance', () => {
    const result = materializeDayjobHealthcare(fixture, context);
    expect(result.candidates).toHaveLength(32);
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'GPT 6 Astra (Max reasoning)',
      ),
    ).toMatchObject({
      sourceId: 'surge-dayjob-healthcare',
      benchmarkId: 'dayjob-healthcare',
      sourceRole: 'ORGANIZER',
      metric: {
        id: 'mean-reward',
        name: 'Mean reward',
        unit: 'percent',
        higherIsBetter: true,
      },
      rawScore: 11.6,
      normalizedScore: 11.6,
      profile: { effort: 'max', thinking: 'Max reasoning', attempts: 5 },
    });
    expect(
      result.candidates.filter(({ rawScore }) => rawScore === 0),
    ).toHaveLength(10);
  });
});
