import { describe, expect, it } from 'vitest';
import {
  FRONTIERCS_EFFORTS,
  frontierCsDataUrl,
  materializeFrontierCs,
} from './frontiercs-materializer.js';

const TASKS = 48;
const html = `<meta name="description" content="A benchmark of 48 open-ended computer science R&amp;D tasks built from papers">
  <script defer src="/assets/js/fcs2-data.js?v=7"></script>
  <p>An agent passes a task only if its implementation beats the original one on all metrics of our hidden workloads.</p>`;
const model = (id: string, name: string) =>
  `{id:"${id}",name:"${name}",short:"S",h:"Codex CLI",lab:"Lab"}`;
const runs = (id: string, passed: number, total = TASKS) =>
  Array.from(
    { length: total },
    (_, task) =>
      `["${id}","Domain","Task [${task}]",${task % 2 ? '.5' : '12.25'},${task < passed ? 1 : 0}]`,
  );
const script = ({
  models = [model('sol', 'GPT-6.1 Sol'), model('new-id', 'Unlisted Model')],
  pass = 'sol:[37.5,18,48],"new-id":[25,12,48]',
  rows = [...runs('sol', 18), ...runs('new-id', 12)],
} = {}) =>
  `const N=e=>e,RUNS=[${rows.join(',')}],MODELS=[${models.join(',')}],UPDATED="December 20, 2026",PASS={${pass}},ECI={sol:[1,2,3,48]},MODELS_BY=1;`;
const run = (data = script(), page = html) =>
  materializeFrontierCs(page, data, {
    pageEvidenceId: `sha256:${'a'.repeat(64)}`,
    dataEvidenceId: `sha256:${'b'.repeat(64)}`,
    observedAt: '2026-12-23T00:00:00.000Z',
  });

describe('FrontierCS materializer', () => {
  it('finds the results script the page loads', () => {
    expect(frontierCsDataUrl(html)).toBe(
      'https://frontier-cs.org/assets/js/fcs2-data.js?v=7',
    );
    expect(() => frontierCsDataUrl('<p></p>')).toThrow('found 0');
  });

  it('scores the pass rate at the reviewed effort', () => {
    const row = run().candidates.find(({ id }) => id.endsWith(':sol'))!;
    expect(row).toMatchObject({
      benchmarkId: 'frontiercs-2',
      rawScore: 37.5,
      normalizedScore: 37.5,
      inclusion: 'INCLUDED',
      profile: { effort: FRONTIERCS_EFFORTS.get('sol'), harness: 'Codex CLI' },
      sourcePublishedAt: '2026-12-20T00:00:00.000Z',
    });
  });

  it('keeps a model without a reviewed effort out of scoring', () => {
    const { candidates, validationReport } = run();
    expect(candidates.find(({ id }) => id.endsWith(':new-id'))).toMatchObject({
      inclusion: 'EXCLUDED',
      profile: { effort: null },
      model: { profileId: null },
    });
    expect(validationReport).toContain('is reviewed: Unlisted Model.');
  });

  it('stops when pass rates, runs or the data shape disagree', () => {
    const only = { models: [model('sol', 'GPT-6.1 Sol')] };
    expect(() =>
      run(script({ ...only, pass: 'sol:[37.5,18,48]', rows: runs('sol', 17) })),
    ).toThrow('its runs give 17/48');
    expect(() =>
      run(script({ ...only, pass: 'sol:[40,18,48]', rows: runs('sol', 18) })),
    ).toThrow('publishes 40');
    expect(() =>
      run(
        script({
          ...only,
          pass: 'sol:[37.5,18,48]',
          rows: runs('sol', 18, 47),
        }),
      ),
    ).toThrow('its runs give 18/47');
    expect(() => run(script(only))).toThrow('model counts differ');
    expect(() => run(script({ pass: 'sol:["37.5",18,48]' }))).toThrow(
      'PASS shape changed',
    );
    expect(() => run(script(), html.replace('48', '60'))).toThrow(
      'methodology text changed',
    );
  });
});
