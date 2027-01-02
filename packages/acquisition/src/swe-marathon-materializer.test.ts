import { describe, expect, it } from 'vitest';
import {
  materializeSweMarathon,
  sweMarathonScriptUrl,
} from './swe-marathon-materializer.js';

const trials = (passed: number) =>
  Array.from({ length: 6 }, (_, index) => ({ reward: index < passed ? 1 : 0 }));
const script = ({
  version = 'v1.2',
  passed = 3,
  extra = ',{id:`b`,name:`Added Model`,scaffold:`Codex`,reasoningEffort:`high`,pass1:44}',
  trialText = 'k=6 trials per task',
  build = '',
  label = '50.0',
  logged = 120,
  variant = 'x/sol@max',
} = {}) => {
  const tasks = Object.fromEntries(
    Array.from({ length: 20 }, (_, index) => [
      `task-${index}`,
      { configs: [{ modelVariant: variant, trials: trials(passed) }] },
    ]),
  );
  return [
    `cur=\`${version}\`,old=\`v1.1\``,
    `d$={version:\`v1.2\`,collection:\`abc\`,scoredTasks:20,sampleTasks:20,nTrials:120,leaderboard:[{id:\`a\`,name:\`GPT-6.1 Sol\`,reasoningEffort:\`max\`,modelVariant:\`x/sol@max\`,scaffold:\`Codex\`,pass1:50,pass1Label:\`${label}\`,nLoggedTrials:${logged}}],tasks:JSON.parse(\`${JSON.stringify(tasks)}\`)}`,
    `all=[...d$.leaderboard${extra}]${build}.sort((e,t)=>t.pass1-e.pass1).map((e,t)=>({...e,rank:t+1,highlight:t===0}))`,
    'eds={[old]:{version:old,status:`archive`,resultsPending:!1,headline:{},leaderboard:zz,tasks:q},[cur]:{version:cur,status:`current`,resultsPending:!1,hideCost:!0,headline:{n:1},leaderboard:all,tasks:k}}',
    `"${trialText}","each model's pass rate is the average of its per-task pass rates",\`All evals were conducted by Abundant.\``,
  ].join(',');
};
const run = (source = script()) =>
  materializeSweMarathon(source, {
    pageEvidenceId: `sha256:${'a'.repeat(64)}`,
    dataEvidenceId: `sha256:${'b'.repeat(64)}`,
    observedAt: '2027-01-02T00:00:00.000Z',
  });

describe('SWE-Marathon materializer', () => {
  it('finds the one application script', () => {
    expect(
      sweMarathonScriptUrl(
        '<script type="module" crossorigin src="/assets/index-Ab_1-c.js"></script>',
      ),
    ).toBe('https://www.swe-marathon.org/assets/index-Ab_1-c.js');
    expect(() => sweMarathonScriptUrl('<p></p>')).toThrow('found 0');
  });

  it('reads the tested rows and the rows added to the displayed board', () => {
    const { candidates, validationReport } = run();
    expect(candidates).toHaveLength(2);
    expect(
      candidates.find(({ model }) => model.rawName === 'GPT-6.1 Sol'),
    ).toMatchObject({
      benchmarkId: 'swe-marathon-1-2',
      rawScore: 50,
      profile: { effort: 'max', harness: 'Codex', attempts: 6 },
    });
    expect(
      candidates.find(({ model }) => model.rawName === 'Added Model'),
    ).toMatchObject({ rawScore: 44, profile: { attempts: null } });
    expect(validationReport).toContain('as displayed: Added Model.');
    expect(run(script({ extra: '' })).candidates).toHaveLength(1);
  });

  it('stops when the edition, method, trials or row shape change', () => {
    expect(() => run(script({ version: 'v1.3' }))).toThrow('publishes v1.3');
    expect(() => run(script({ passed: 2 }))).toThrow('its trials give');
    expect(() => run(script({ build: '.filter(e=>e.id)' }))).toThrow(
      'built differently',
    );
    expect(() => run(script({ label: '60.0' }))).toThrow('needs a review');
    expect(() => run(script({ logged: 100 }))).toThrow('its trials give');
    expect(() => run(script({ variant: 'x/other@max' }))).toThrow(
      '1 tested models',
    );
    expect(() => run(script({ trialText: 'k=8 trials per task' }))).toThrow(
      'methodology text changed',
    );
    expect(() =>
      run(script({ extra: ',{name:`A`,scaffold:`B`,pass1:fn(1)}' })),
    ).toThrow('row shape changed');
    expect(() =>
      run(
        script({
          extra: ',{name:`A`,scaffold:`B`,pass1:1,footnote:`partial`}',
        }),
      ),
    ).toThrow('needs a review');
  });
});
