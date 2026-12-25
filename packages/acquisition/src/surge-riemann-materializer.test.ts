import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { materializeRiemann } from './surge-riemann-materializer.js';

const fixture = readFileSync(
  new URL('../test-fixtures/riemann-page.html', import.meta.url),
  'utf8',
);
const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-10-03T00:00:00.000Z',
  visualRowCount: 44,
};
const row = (brand: string, name: string, score: string, visible = score) =>
  `<div data-leaderboard-row=""><div><div class="head-rank-table-brand">${brand}</div></div><div><div class="head-rank-table-name">${name}</div></div><div><div data-score="${score}">${visible}</div></div></div>`;
const page = (...rows: string[]) =>
  `<h1>Riemann-bench</h1><section class="lead-main"><div data-leaderboard-table="">${rows.join('')}</div></section>`;

describe('Surge Riemann-bench acquisition', () => {
  it('captures the official 44-row main leaderboard with exact scores and provenance', () => {
    const result = materializeRiemann(fixture, context);
    expect(result.candidates).toHaveLength(44);
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'GPT 6 Astra (Max reasoning)',
      ),
    ).toMatchObject({
      sourceId: 'surge-riemann',
      benchmarkId: 'riemann-bench',
      sourceRole: 'ORGANIZER',
      metric: {
        id: 'pass-rate',
        name: 'Pass rate',
        unit: 'percent',
        higherIsBetter: true,
      },
      rawScore: 72,
      normalizedScore: 72,
      profile: { effort: 'max', thinking: 'Max reasoning', attempts: null },
    });
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'Claude Opus 4.7 (Adaptive/Max)',
      ),
    ).toMatchObject({ rawScore: 32.8, profile: { effort: 'max' } });
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'Gemini 3.8 Flash (High reasoning)',
      ),
    ).toMatchObject({ rawScore: 51.2, profile: { effort: 'high' } });
    expect(
      result.candidates.find(
        ({ model }) =>
          model.rawName ===
          'DeepSeek V4 Flash Vision (experimental) (High reasoning)',
      ),
    ).toMatchObject({ model: { canonicalModelId: null }, rawScore: 23.2 });
    // The page repeats this brand as the model name.
    expect(result.candidates.map(({ model }) => model.rawName)).toContain(
      'Inkling (xHigh reasoning)',
    );
  });

  it('keeps current estimator and evaluation metadata unpublished', () => {
    const result = materializeRiemann(fixture, context);
    expect(
      result.candidates.every(
        ({ profile, benchmarkVersion, sourcePublishedAt }) =>
          profile.harness === null &&
          profile.tools === null &&
          profile.attempts === null &&
          benchmarkVersion === null &&
          sourcePublishedAt === null,
      ),
    ).toBe(true);
    expect(
      result.candidates.find(({ model }) => model.rawName === 'MAI Thinking 1'),
    ).toMatchObject({
      rawScore: 4.8,
      profile: { effort: null, thinking: null },
    });
  });

  it('fails on duplicate configurations', () => {
    expect(() =>
      materializeRiemann(
        page(
          row('GPT', '6 Astra (Max reasoning)', '10'),
          row('GPT', '6 Astra (Max reasoning)', '11'),
        ),
        { ...context, visualRowCount: 2 },
      ),
    ).toThrow('Duplicate Riemann-bench');
  });

  it('fails on a row count mismatch or another page', () => {
    const html = page(row('GPT', '6 Astra (Max reasoning)', '57.7'));
    expect(() => materializeRiemann(html, context)).toThrow(
      'row count mismatch',
    );
    expect(() =>
      materializeRiemann(html.replace('Riemann-bench', 'Other'), {
        ...context,
        visualRowCount: 1,
      }),
    ).toThrow('page marker missing');
  });
});
