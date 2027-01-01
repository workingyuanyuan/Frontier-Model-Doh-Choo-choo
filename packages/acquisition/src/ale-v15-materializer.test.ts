import { describe, expect, it } from 'vitest';

import { ALE_MULTIPLE_HARNESS_REASON } from './ale-materializer.js';
import {
  ALE_V15_TASKS,
  materializeAleV15,
  parseAleV15Bundle,
} from './ale-v15-materializer.js';

// Synthetic board: names resolve through the catalog, numbers are invented.
const row = (overrides: Record<string, unknown> = {}) => ({
  harness: 'codex',
  model: 'GPT-5.6 Sol',
  harnessVariant: 'reasoning-high',
  pass90: Number((20 / ALE_V15_TASKS).toFixed(6)),
  score: 0.5,
  avgRuntimeS: 10,
  avgOutputTokens: 100,
  avgCostUsd: 2.5,
  ...overrides,
});
type Row = ReturnType<typeof row>;

const bundleFor = (rows: Row[]) =>
  `let o=JSON.parse('${JSON.stringify(rows)
    .replaceAll('\\', '\\\\')
    .replaceAll("'", String.raw`\'`)}'),u={split:"v1.5"};`;
const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
const HARNESS_LABELS: Record<string, string> = {
  codex: 'Codex',
  other_cli: 'Other CLI',
};
const pageFor = (rows: Row[], version = '1.5') =>
  `<p class="eyebrow">ALE v${version}</p><table><tr><th>#</th></tr>${rows
    .map((entry, index) => {
      const effort = entry.harnessVariant.replace('reasoning-', '');
      return `<tr><td>${index + 1}</td><td>${HARNESS_LABELS[entry.harness]}</td><td>${entry.model}</td><td><select><option>${effort.toUpperCase()}<!-- --> (Best)</option><option>Other</option></select></td><td>${percent(entry.pass90)}</td><td>${percent(entry.score)}</td><td>10s</td><td>100</td><td>${entry.avgCostUsd === null ? '—' : `$${entry.avgCostUsd.toFixed(2)}`}</td></tr>`;
    })
    .join('')}<tr><td>—</td><td>Codex</td><td>Pending</td></tr></table>`;
const run = (rows: Row[], pageHtml = pageFor(rows)) =>
  materializeAleV15(bundleFor(rows), {
    pageHtml,
    pageEvidenceId: `sha256:${'a'.repeat(64)}`,
    bundleEvidenceId: `sha256:${'b'.repeat(64)}`,
    observedAt: '2099-01-03T00:00:00.000Z',
  });

describe("Agents' Last Exam 1.5 materializer", () => {
  it('scores the average, keeps the pass rate as evidence and copies the cost', () => {
    const { candidates, costs } = run([row()]);
    expect(candidates[0]).toMatchObject({
      id: 'agents-last-exam:agents-last-exam-1-5:codex-gpt-5-6-sol-reasoning-high:1-5',
      benchmarkId: 'agents-last-exam-1-5',
      benchmarkVersion: '1.5',
      model: { profileId: 'openai-gpt-5-6-sol-high' },
      normalizedScore: 50,
      inclusion: 'INCLUDED',
    });
    expect(candidates[0]!.provenance.passRate?.locator).toMatch(/not scored/);
    expect(costs[0]).toMatchObject({
      benchmarkId: 'agents-last-exam-1-5',
      cost: 2.5,
      unit: 'USD_PER_TASK',
    });
  });

  it('gives models without results no score and rows without a price no cost', () => {
    const scored = row({ avgCostUsd: null });
    const pending = row({
      model: "Someone's Model",
      harnessVariant: null,
      pass90: null,
      score: null,
      avgCostUsd: null,
    });
    const result = run([scored, pending], pageFor([scored]));
    expect(result.candidates).toHaveLength(1);
    expect(result.costs).toHaveLength(0);
    expect(result.validationReport).toContain("- Someone's Model / codex");
  });

  it('excludes a profile published under several harnesses', () => {
    const { candidates } = run([row(), row({ harness: 'other_cli' })]);
    expect(candidates.map(({ exclusionReason }) => exclusionReason)).toEqual([
      ALE_MULTIPLE_HARNESS_REASON,
      ALE_MULTIPLE_HARNESS_REASON,
    ]);
  });

  it('accepts a page that shows only the best effort of each pair', () => {
    const best = row();
    const lower = row({ harnessVariant: 'reasoning-low', pass90: 0 });
    expect(run([lower, best], pageFor([best])).candidates).toHaveLength(2);
    expect(() => run([lower, best], pageFor([lower]))).toThrow(/differ in/);
  });

  it.each([
    ['score', { score: 0.6 }],
    ['harness', { harness: 'other_cli' }],
    ['effort', { harnessVariant: 'reasoning-low' }],
    ['cost', { avgCostUsd: 3 }],
  ])('fails closed when the page shows another %s', (_field, overrides) => {
    expect(() => run([row()], pageFor([row(overrides)]))).toThrow(/differ in/);
  });

  it('fails closed when the page misses a pair', () => {
    expect(() =>
      run([row(), row({ model: 'GPT-5.6 Luna' })], pageFor([row()])),
    ).toThrow(/renders 1 scored rows/);
  });

  it('fails closed on a new version, a changed task count or a partial row', () => {
    expect(() => run([row()], pageFor([row()], '1.6'))).toThrow(/found 1\.6/);
    expect(() =>
      parseAleV15Bundle(bundleFor([row({ pass90: 0.5 / ALE_V15_TASKS })])),
    ).toThrow(/whole number/);
    expect(() => parseAleV15Bundle(bundleFor([row({ score: null })]))).toThrow(
      /score is not a number/,
    );
    expect(() => parseAleV15Bundle('let o=1;')).toThrow(/found 0/);
  });
});
