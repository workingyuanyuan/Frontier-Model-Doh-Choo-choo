import { describe, expect, it } from 'vitest';

import { materializeWebsiteBench } from './websitebench-materializer.js';

const context = {
  pageEvidenceId: `sha256:${'a'.repeat(64)}`,
  paperEvidenceId: `sha256:${'b'.repeat(64)}`,
  observedAt: '2026-12-26T00:00:00.000Z',
  visualRowCount: 2,
  models: [
    {
      modelId: 'example-model',
      displayName: 'Example-Pro',
      aliases: ['example-pro'],
    },
    { modelId: 'example-flash-1026', displayName: 'Example Flash 1026' },
  ],
};

const rows = [
  {
    id: 'example',
    name: 'Example Pro',
    source_id: 'example-pro',
    score_counts: { overall: { passed: 25, total: 100 } },
    overall: 24.1,
    overall_source: 'WebsiteBench, Table 2',
    archived_overall: 25,
    cost: 7.123,
  },
  {
    id: 'flash',
    name: 'Example Flash',
    source_id: 'example-flash',
    score_counts: { overall: { passed: 7, total: 32 } },
    overall: 21.875,
    cost: 2.299,
  },
];

const page = (models = rows) => `
<script type="application/json" id="leaderboard-data">${JSON.stringify({
  schema_version: 3,
  cohort_id: 'websitebench-70-20261017',
  total_tasks: 70,
  resources: 'Cost, tokens and turns are per-task means.',
  models,
})}</script>
<tbody id="board-body">
<tr data-model="example"><th><span class="m-name"><img src="logo.svg">Example Pro</span></th><td data-col="overall"><b class="best">24.1</b></td><td data-col="cost">$7.1</td></tr>
<tr data-model="flash"><th><span class="m-name">Example Flash</span></th><td data-col="overall"><b>21.9</b></td><td data-col="cost">$2.3</td></tr>
</tbody>`;

const paper = `
<figure id="S5.T2">
<table>
<tr><td>Example-Pro</td><td>24.1</td><td>45.0</td><td>20.0</td><td>13.0</td><td>$7.1</td><td>1M</td><td>10</td></tr>
<tr><td>Example Flash</td><td>21.9</td><td>35.0</td><td>21.0</td><td>19.0</td><td>$2.3</td><td>1M</td><td>10</td></tr>
</table>
</figure>
<figure id="A4.T10">
<table>
<tr><td>harness name</td><td>Harbor 0.25.0; Claude Code 2.1.268 (7 models); Codex CLI v0.160.0–v0.162.1 (GPT-6.1 Sol)</td></tr>
<tr><td>reasoning effort/budget</td><td>max</td></tr>
</table>
</figure>
<p>We schedule one trial per model and website under a 16-hour generation limit.</p>`;

describe('WebsiteBench materialization', () => {
  it('uses the paper headline where declared and keeps organizer precision elsewhere', () => {
    const result = materializeWebsiteBench(page(), paper, context);
    expect(result.candidates).toMatchObject([
      {
        model: {
          canonicalModelId: 'example-model',
          profileId: 'example-model-max',
        },
        normalizedScore: 24.1,
        profile: { effort: 'max', attempts: 1 },
        provenance: { overallSource: { evidenceId: context.paperEvidenceId } },
      },
      {
        model: { canonicalModelId: null, profileId: null },
        normalizedScore: 21.875,
      },
    ]);
    expect(result.costs.map(({ cost, unit }) => [cost, unit])).toEqual([
      [7.123, 'USD_PER_TASK'],
      [2.299, 'USD_PER_TASK'],
    ]);
  });

  it('rejects a dropped leaderboard row or a displayed score change', () => {
    expect(() =>
      materializeWebsiteBench(page(rows.slice(0, 1)), paper, context),
    ).toThrow('row count mismatch');
    expect(() =>
      materializeWebsiteBench(page().replace('21.9', '21.8'), paper, context),
    ).toThrow('rendered values disagree');
  });

  it('rejects inconsistent archive counts and an unreviewed run configuration', () => {
    const changed = { ...rows[0]!, archived_overall: 26 };
    expect(() =>
      materializeWebsiteBench(page([changed, rows[1]!]), paper, context),
    ).toThrow('Overall aggregation disagrees');
    expect(() =>
      materializeWebsiteBench(
        page(),
        paper.replace('>max<', '>high<'),
        context,
      ),
    ).toThrow('paper run configuration changed');
  });
});
