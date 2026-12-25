import { describe, expect, it } from 'vitest';

import { sortLeaderboardRows } from './table-sort';
import { productFixture } from '../test/fixture';

describe('sortable product tables', () => {
  it('sorts comprehension scores and retains missing scores at the end', () => {
    const rows = productFixture.leaderboard.slice(0, 3).map((row, index) => ({
      ...row,
      dimensions: [
        {
          dimension: 'comprehension' as const,
          score: index === 1 ? null : 60 + index,
          componentCount: index === 1 ? 0 : 1,
        },
      ],
    }));
    expect(
      sortLeaderboardRows(productFixture, rows, {
        key: 'comprehension',
        direction: 'descending',
      }).map((row) => row.profileId),
    ).toEqual([rows[2]!.profileId, rows[0]!.profileId, rows[1]!.profileId]);
  });
  it('sorts by model name and keeps a missing score last in both directions', () => {
    const byModel = sortLeaderboardRows(
      productFixture,
      productFixture.leaderboard,
      {
        key: 'model',
        direction: 'ascending',
      },
    );
    const languageAscending = sortLeaderboardRows(
      productFixture,
      productFixture.leaderboard,
      {
        key: 'language',
        direction: 'ascending',
      },
    );
    const languageDescending = sortLeaderboardRows(
      productFixture,
      productFixture.leaderboard,
      {
        key: 'language',
        direction: 'descending',
      },
    );

    expect(byModel.map(({ modelId }) => modelId)).toEqual([
      'anthropic-claude-fable-5',
      'google-gemini-3-1-pro',
      'openai-gpt-5-6-sol',
      'openai-gpt-5-6-sol',
    ]);
    const byReasoning = sortLeaderboardRows(
      productFixture,
      productFixture.leaderboard,
      { key: 'reasoning', direction: 'descending' },
    );
    expect(byReasoning[0]?.profileId).toBe('openai-gpt-5-6-sol-max');
    expect(languageAscending.at(-1)?.modelId).toBe('anthropic-claude-fable-5');
    expect(languageDescending.at(-1)?.modelId).toBe('anthropic-claude-fable-5');
  });
});
