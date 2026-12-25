import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { materializeChartography } from './surge-chartography-materializer.js';

const fixture = readFileSync(
  new URL('./fixtures/chartography-page.html', import.meta.url),
  'utf8',
);

const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-10-02T00:00:00.000Z',
  visualRowCount: 42,
};

const row = (
  brand: string,
  name: string,
  score: string,
  visibleScore = score,
): string =>
  `<div data-leaderboard-row=""><div><div class="head-rank-table-brand">${brand}</div></div><div><div class="head-rank-table-name">${name}</div></div><div><div data-score="${score}">${visibleScore}</div></div></div>`;

const page = (...rows: string[]): string =>
  `<h1>Chartography</h1><section class="lead-main"><div data-leaderboard-table="">${rows.join('')}</div></section>`;

describe('Surge Chartography acquisition', () => {
  it('materializes the 42-row main leaderboard and ignores unrelated leaderboard scores', () => {
    const result = materializeChartography(fixture, context);

    expect(result.visibleRows).toBe(42);
    expect(result.candidates).toHaveLength(42);
    expect(new Set(result.candidates.map(({ id }) => id)).size).toBe(42);
    expect(result.candidates).toEqual(
      [...result.candidates].toSorted((left, right) =>
        left.id.localeCompare(right.id),
      ),
    );
    expect(
      result.candidates.every((candidate) =>
        candidate.evidenceIds.includes(context.evidenceId),
      ),
    ).toBe(true);

    const visionVariant = result.candidates.find(({ model }) =>
      model.rawName.includes('V4 Flash Vision (experimental)'),
    );
    expect(visionVariant).toMatchObject({
      sourceId: 'surge-chartography',
      sourceRole: 'ORGANIZER',
      benchmarkId: 'chartography',
      benchmarkVersion: null,
      metric: { id: 'pass-at-1', unit: 'percent', higherIsBetter: true },
      model: {
        canonicalModelId: null,
        rawName: expect.stringContaining('(experimental) (Max reasoning)'),
      },
      profile: { effort: 'max', thinking: 'Max reasoning', attempts: null },
    });
    expect(result.candidates.some(({ rawScore }) => rawScore === 1099)).toBe(
      false,
    );
    const ranking = [...result.candidates].toSorted(
      (left, right) => right.rawScore - left.rawScore,
    );
    expect(ranking[0]).toMatchObject({
      model: { rawName: 'Gemini 4 Argon (High reasoning)' },
      rawScore: 71.6,
      normalizedScore: 71.6,
    });
    expect(ranking[20]).toMatchObject({
      model: { rawName: 'Gemini 3.1 Pro (High reasoning)' },
      rawScore: 26.1,
      normalizedScore: 26.1,
    });
  });

  it.each([
    ['GPT', '6.1 Sol', 'Thinking on', 'openai-gpt-6-1-sol', null],
    [
      'Gemini',
      '3.5 Flash-Lite',
      'Minimal reasoning',
      'google-gemini-3-5-flash-lite',
      'low',
    ],
    ['Claude', 'Opus 5.5', 'Adaptive/Max', 'anthropic-claude-opus-5-5', 'max'],
  ])(
    'reads %s %s (%s) with its published label',
    (brand, name, thinking, canonicalModelId, effort) => {
      const result = materializeChartography(
        page(row(brand, `${name} (${thinking})`, '41.2')),
        { ...context, visualRowCount: 1 },
      );
      expect(result.candidates[0]).toMatchObject({
        model: { canonicalModelId },
        profile: { effort, thinking },
      });
    },
  );

  it.each([
    ['missing score', row('GPT', '6.1 Sol', '')],
    ['negative score', row('GPT', '6.1 Sol', '-1')],
    ['out-of-range score', row('GPT', '6.1 Sol', '101')],
    [
      'attribute and visible text disagreement',
      row('GPT', '6.1 Sol', '41.2', '41.3'),
    ],
  ])('rejects %s', (_description, invalidRow) => {
    expect(() =>
      materializeChartography(page(invalidRow), {
        ...context,
        visualRowCount: 1,
      }),
    ).toThrow('Invalid or conflicting Chartography score');
  });

  it('rejects an unexpected visible row count and duplicate rows', () => {
    expect(() =>
      materializeChartography(page(row('GPT', '6.1 Sol', '41.2')), {
        ...context,
        visualRowCount: 2,
      }),
    ).toThrow('row count mismatch');
    expect(() =>
      materializeChartography(
        page(row('GPT', '6.1 Sol', '41.2'), row('GPT', '6.1 Sol', '39.8')),
        { ...context, visualRowCount: 2 },
      ),
    ).toThrow('Duplicate Chartography');
  });

  it('rejects a missing page marker', () => {
    expect(() =>
      materializeChartography(
        fixture.replace(
          '<h1 class="heading h1">Chartography</h1>',
          '<h1>Other</h1>',
        ),
        context,
      ),
    ).toThrow('page marker missing');
  });
});
