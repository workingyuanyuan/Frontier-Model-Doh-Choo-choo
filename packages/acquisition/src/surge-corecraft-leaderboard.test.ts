import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  materializeSurgePercentLeaderboard,
  type SurgePercentLeaderboardContext,
} from './surge-percent-leaderboard.js';
import { SURGE_PERCENT_LEADERBOARDS } from './surge-percent-leaderboard-specs.js';

const materializeCorecraft = (
  html: string,
  context: SurgePercentLeaderboardContext,
) =>
  materializeSurgePercentLeaderboard(
    SURGE_PERCENT_LEADERBOARDS['surge-corecraft'],
    html,
    context,
  );

const fixture = readFileSync(
  new URL('../test-fixtures/corecraft-page.html', import.meta.url),
  'utf8',
);
const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-10-03T00:00:00.000Z',
  visualRowCount: 50,
};

describe('Surge CoreCraft acquisition', () => {
  it('captures the official 50-row main leaderboard with exact scores and provenance', () => {
    const result = materializeCorecraft(fixture, context);
    expect(result.candidates).toHaveLength(50);
    expect(
      result.candidates.every((candidate) =>
        candidate.evidenceIds.includes(context.evidenceId),
      ),
    ).toBe(true);
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'GPT 6 Astra (Max reasoning)',
      ),
    ).toMatchObject({
      sourceId: 'surge-corecraft',
      benchmarkId: 'enterprisebench-corecraft',
      sourceRole: 'ORGANIZER',
      metric: {
        id: 'task-pass-rate',
        name: 'Task pass rate',
        unit: 'percent',
        higherIsBetter: true,
      },
      rawScore: 42.6,
      normalizedScore: 42.6,
      profile: { effort: 'max', thinking: 'Max reasoning', attempts: null },
    });
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'Claude Opus 4.7 (Adaptive/Max)',
      ),
    ).toMatchObject({ rawScore: 35.9, profile: { effort: 'max' } });
    expect(
      result.candidates.find(
        ({ model }) =>
          model.rawName ===
          'DeepSeek V4 Flash Vision (experimental) (Max reasoning)',
      ),
    ).toMatchObject({ model: { canonicalModelId: null }, rawScore: 45.6 });
  });

  it('keeps Fast in model identity and Auto reasoning outside the effort ladder', () => {
    const candidates = materializeCorecraft(fixture, context).candidates;
    const fast = candidates.find(
      ({ model }) => model.rawName === 'Grok 4.1 (Fast)',
    );
    expect(fast).toMatchObject({
      rawScore: 20.5,
      profile: { effort: null, thinking: null },
      model: { profileId: null },
    });
    expect(fast?.model.canonicalModelId).not.toBe('xai-grok-4-1');
    expect(
      candidates.find(
        ({ model }) => model.rawName === 'GLM 5 (Auto reasoning)',
      ),
    ).toMatchObject({
      rawScore: 17.4,
      profile: { effort: null, thinking: 'Auto reasoning' },
    });
    expect(
      candidates.every(
        ({ profile, benchmarkVersion, sourcePublishedAt }) =>
          profile.harness === null &&
          profile.tools === null &&
          profile.attempts === null &&
          benchmarkVersion === null &&
          sourcePublishedAt === null,
      ),
    ).toBe(true);
  });
});
