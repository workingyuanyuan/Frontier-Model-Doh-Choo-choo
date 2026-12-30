import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { LeaderboardRow } from '../lib/view-model';
import { LeaderboardSummary } from './leaderboard-summary';

const row = (
  modelId: string,
  effort: string,
  overallScore: number | null,
): LeaderboardRow =>
  ({
    modelId,
    profileId: `${modelId}-${effort}`,
    overallScore,
    dimensions: [],
  }) as unknown as LeaderboardRow;

const profile = (modelId: string, effort: string) => ({
  id: `${modelId}-${effort}`,
  modelId,
  baseModelName: modelId.toUpperCase(),
  displayName: `${modelId.toUpperCase()} · ${effort}`,
  providerId: 'lab',
  attributes: { effort, harness: null },
  pricing: [],
  releaseDate: null,
});

const summary = (rows: LeaderboardRow[], benchmarkCount = 3) =>
  renderToStaticMarkup(
    createElement(LeaderboardSummary, {
      rows,
      profiles: rows.map((r) =>
        profile(r.modelId, r.profileId.slice(r.modelId.length + 1)),
      ),
      benchmarkCount,
      generatedAt: '2026-01-02T23:30:00.000Z',
    }),
  );

describe('LeaderboardSummary', () => {
  it('names the leader and the lead a reader gets from the printed scores', () => {
    // 69.74 and 65.96 print as 69.7 and 66.0: the lead reads 3.7, not 3.8.
    const html = summary([
      row('b', 'max', 65.96),
      row('a', 'max', 69.74),
      row('c', 'max', null),
    ]);

    expect(html).toContain('<dt>Leads by 3.7</dt><dd>A</dd>');
    expect(html).toContain('<dt>Models</dt><dd>3</dd>');
    expect(html).toContain('<dt>Shared tests</dt><dd>3</dd>');
    expect(html).toContain('2 Jan 2026');
  });

  it('tells two efforts of one model apart and counts the model once', () => {
    const html = summary([row('a', 'max', 70), row('a', 'low', 60)], 1);

    expect(html).toContain('<dt>Leads by 10.0</dt><dd>A max</dd>');
    expect(html).toContain('<dt>Model</dt><dd>1</dd>');
    expect(html).toContain('<dt>Shared test</dt><dd>1</dd>');
  });

  it('says so when first place is shared or uncontested', () => {
    expect(summary([row('a', 'max', 50.01), row('b', 'max', 50.04)])).toContain(
      '<dt>Tied for first</dt>',
    );
    expect(summary([row('a', 'max', 50)])).toContain('<dt>Leader</dt>');
    expect(summary([])).not.toContain('intro-fact-leader');
  });
});
