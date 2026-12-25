import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  materializeSurgePercentLeaderboard,
  type SurgePercentLeaderboardContext,
} from './surge-percent-leaderboard.js';
import { SURGE_PERCENT_LEADERBOARDS } from './surge-percent-leaderboard-specs.js';

const materializeDayjobTax = (
  html: string,
  context: SurgePercentLeaderboardContext,
) =>
  materializeSurgePercentLeaderboard(
    SURGE_PERCENT_LEADERBOARDS['surge-dayjob-tax'],
    html,
    context,
  );

const fixture = readFileSync(
  new URL('../test-fixtures/dayjob-tax-page.html', import.meta.url),
  'utf8',
);
const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-10-28T00:00:00.000Z',
  visualRowCount: 16,
};

describe('Surge DAYJOB Tax acquisition', () => {
  it('captures the official 16-row main leaderboard with exact scores and provenance', () => {
    const result = materializeDayjobTax(fixture, context);
    expect(result.candidates).toHaveLength(16);
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'GPT 6 Astra (Max reasoning)',
      ),
    ).toMatchObject({
      sourceId: 'surge-dayjob-tax',
      benchmarkId: 'dayjob-tax',
      sourceRole: 'ORGANIZER',
      metric: {
        id: 'pass-at-1',
        name: 'Pass@1',
        unit: 'percent',
        higherIsBetter: true,
      },
      rawScore: 4.8,
      normalizedScore: 4.8,
      profile: { effort: 'max', thinking: 'Max reasoning', attempts: 5 },
    });
    expect(
      result.candidates.filter(({ rawScore }) => rawScore === 0),
    ).toHaveLength(3);
    for (const candidate of result.candidates) {
      expect(candidate.normalizedScore).toBe(candidate.rawScore);
      expect(candidate.provenance.rawScore).toMatchObject({
        evidenceId: context.evidenceId,
        method: 'DOM',
      });
      expect(candidate.provenance.rawScore?.locator).toContain(
        candidate.model.rawName,
      );
      expect(candidate.provenance.profile?.locator).toContain(
        candidate.model.rawName,
      );
    }
  });
});
