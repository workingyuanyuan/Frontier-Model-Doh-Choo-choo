import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { materializeComplexConstraints } from './surge-complex-constraints-materializer.js';

const fixture = readFileSync(
  new URL('../test-fixtures/complex-constraints-page.html', import.meta.url),
  'utf8',
);
const context = {
  evidenceId: `sha256:${'a'.repeat(64)}`,
  observedAt: '2026-10-03T00:00:00.000Z',
  visualRowCount: 56,
};
const row = (brand: string, name: string, score: string, visible = score) =>
  `<div data-leaderboard-row=""><div><div class="head-rank-table-brand">${brand}</div></div><div><div class="head-rank-table-name">${name}</div></div><div><div data-score="${score}">${visible}</div></div></div>`;
const page = (...rows: string[]) =>
  `<h1>ComplexConstraints</h1><section class="lead-main"><div data-leaderboard-table="">${rows.join('')}</div></section>`;

describe('Surge ComplexConstraints acquisition', () => {
  it('captures the official 56-row main leaderboard with exact scores and provenance', () => {
    const result = materializeComplexConstraints(fixture, context);
    expect(result.candidates).toHaveLength(56);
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
      sourceId: 'surge-complex-constraints',
      benchmarkId: 'complex-constraints',
      sourceRole: 'ORGANIZER',
      metric: {
        id: 'pass-at-1',
        name: 'Pass@1',
        unit: 'percent',
        higherIsBetter: true,
      },
      rawScore: 57.7,
      normalizedScore: 57.7,
      profile: { effort: 'max', thinking: 'Max reasoning', attempts: null },
    });
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'Claude Opus 4.7 (Adaptive/High)',
      ),
    ).toMatchObject({ rawScore: 30.3, profile: { effort: 'high' } });
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'Nova 2 Pro (No reasoning)',
      ),
    ).toMatchObject({ rawScore: 0, profile: { effort: 'non-reasoning' } });
    expect(
      result.candidates.find(
        ({ model }) =>
          model.rawName ===
          'DeepSeek V4 Flash Vision (experimental) (Max reasoning)',
      ),
    ).toMatchObject({ model: { canonicalModelId: null }, rawScore: 39.9 });
  });

  it.each([
    ['Adaptive/Max', 'max'],
    ['Adaptive/High', 'high'],
    ['xHigh reasoning', 'xhigh'],
    ['Minimal reasoning', 'low'],
    ['No reasoning', 'non-reasoning'],
    ['Thinking off', 'non-reasoning'],
    ['Thinking on', null],
  ])('preserves configuration %s with effort %s', (label, effort) => {
    const candidate = materializeComplexConstraints(
      page(row('Example', `Unknown v9 (experimental) (${label})`, '12.3')),
      { ...context, visualRowCount: 1 },
    ).candidates[0];
    expect(candidate).toMatchObject({
      model: {
        rawName: `Example Unknown v9 (experimental) (${label})`,
        canonicalModelId: null,
        profileId: null,
      },
      profile: { effort, thinking: label },
    });
  });

  it('retains unlabelled effort and joins brand and model names', () => {
    const result = materializeComplexConstraints(
      page(
        row('Nemotron', '3 Ultra', '17.8'),
        row('Qwen', '3.7 Max (Thinking on)', '33.5'),
        row('Inkling', 'Inkling (High reasoning)', '34.1'),
      ),
      { ...context, visualRowCount: 3 },
    );
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'Nemotron 3 Ultra',
      ),
    ).toMatchObject({ profile: { effort: null, thinking: null } });
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'Qwen 3.7 Max (Thinking on)',
      ),
    ).toMatchObject({
      model: { canonicalModelId: 'alibaba-qwen3-7-max', profileId: null },
      profile: { effort: null },
    });
    expect(
      result.candidates.find(
        ({ model }) => model.rawName === 'Inkling (High reasoning)',
      ),
    ).toMatchObject({
      model: { canonicalModelId: 'thinking-machines-inkling' },
    });
  });

  it('fails on duplicate configurations or unrecognized labels', () => {
    expect(() =>
      materializeComplexConstraints(
        page(
          row('GPT', '6 Astra (Max reasoning)', '10'),
          row('GPT', '6 Astra (Max reasoning)', '11'),
        ),
        { ...context, visualRowCount: 2 },
      ),
    ).toThrow('Duplicate ComplexConstraints');
    expect(() =>
      materializeComplexConstraints(
        page(row('GPT', '6 Astra (Super reasoning)', '10')),
        { ...context, visualRowCount: 1 },
      ),
    ).toThrow('Unrecognized ComplexConstraints configuration');
  });

  it('fails on a row count mismatch or another page', () => {
    const html = page(row('GPT', '6 Astra (Max reasoning)', '57.7'));
    expect(() => materializeComplexConstraints(html, context)).toThrow(
      'row count mismatch',
    );
    expect(() =>
      materializeComplexConstraints(
        html.replace('ComplexConstraints', 'Other'),
        { ...context, visualRowCount: 1 },
      ),
    ).toThrow('page marker missing');
  });
});
