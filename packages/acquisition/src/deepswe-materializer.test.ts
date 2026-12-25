import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { materializeDeepSwe } from './deepswe-materializer.js';
import { materializeDeepSweCosts } from './pricing-materializers.js';

describe('DeepSWE materializer', () => {
  it('resolves Astra scores and costs to the same model and effort', () => {
    const json = JSON.stringify({
      generated_at: '2026-09-03T00:00:00Z',
      rows: [
        {
          model: 'gpt-6-astra',
          reasoning_effort: 'xhigh',
          harness: 'mini-swe-agent',
          config: 'astra-xhigh',
          pass_rate: 0.74,
          mean_cost_usd: 6.52,
        },
      ],
    });
    const context = {
      evidenceId: `sha256:${'a'.repeat(64)}`,
      sourceUrl:
        'https://deepswe.datacurve.ai/artifacts/v1.1/leaderboard-live.json',
    };
    const score = materializeDeepSwe(json, '2026-09-06T00:00:00Z', context)
      .candidates[0]!;
    const costs = materializeDeepSweCosts(json, {
      ...context,
      observedAt: '2026-09-06T00:00:00Z',
      method: 'API_RESPONSE',
    });
    expect(score.model.canonicalModelId).toBe('openai-gpt-6-astra');
    expect(score.profile.effort).toBe('xhigh');
    expect(score.rawScore).toBe(74);
    expect(costs).toHaveLength(1);
    expect(costs[0]).toMatchObject({
      model: {
        canonicalModelId: 'openai-gpt-6-astra',
        profileId: 'openai-gpt-6-astra-xhigh',
      },
      profile: { effort: 'xhigh', harness: 'mini-swe-agent' },
      costType: 'AGENT_TASK',
      cost: 6.52,
    });
  });

  const jsonPath = fileURLToPath(
    new URL(
      '../test-fixtures/c4be4303194e8c91a6033b7e03cc1952845817412daaef42cab8679797191c3f.json',
      import.meta.url,
    ),
  );
  const jsonStr = readFileSync(jsonPath, 'utf8');

  it('materializes all 53 configuration rows preserving multi-effort reasoning ladders', () => {
    const result = materializeDeepSwe(jsonStr, '2026-08-12T16:44:09.579Z', {
      evidenceId:
        'sha256:c4be4303194e8c91a6033b7e03cc1952845817412daaef42cab8679797191c3f',
      sourceUrl:
        'https://deepswe.datacurve.ai/artifacts/v1.1/leaderboard-live.json',
    });

    // Exact count verification
    expect(result.configurationRows).toBe(53);
    expect(result.distinctModels).toBe(21);
    expect(result.candidates).toHaveLength(53);

    // Verify all candidates have benchmarkId deepswe-1-1
    expect(
      result.candidates.every((c) => c.benchmarkId === 'deepswe-1-1'),
    ).toBe(true);

    // Verify multi-effort reasoning ladder preservation for Claude Fable 5 (5 levels)
    const fableEfforts = result.candidates
      .filter((c) => c.model.rawName === 'claude-fable-5')
      .map((c) => c.profile.effort)
      .sort();
    expect(fableEfforts).toEqual(['high', 'low', 'max', 'medium', 'xhigh']);
  });

  it('rejects payload with empty rows array', () => {
    expect(() =>
      materializeDeepSwe(
        JSON.stringify({ rows: [] }),
        '2026-08-12T16:44:09.579Z',
        {
          evidenceId: 'sha256:dummy',
          sourceUrl: 'https://example.test',
        },
      ),
    ).toThrow('DeepSWE leaderboard JSON contains no rows');
  });
});
