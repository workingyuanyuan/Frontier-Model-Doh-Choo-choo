import assert from 'node:assert/strict';
import test from 'node:test';

import { waitForCpu } from './data-release.mjs';

const run = async (loads, late = 1) => {
  let polls = 0;
  let clock = 0;
  const waited = await waitForCpu({
    load: () => loads[Math.min(polls, loads.length - 1)],
    cores: 4,
    pollMs: 1000,
    limitMs: 5000,
    now: () => clock,
    sleep: async (ms) => {
      polls += 1;
      clock += ms * late;
    },
    log: () => {},
  });
  return { waited, polls };
};

test('a release step with time limits waits only while the host is overloaded', async () => {
  assert.deepEqual(await run([6]), { waited: 0, polls: 0 });
  assert.deepEqual(await run([0]), { waited: 0, polls: 0 });
  assert.deepEqual(await run([20, 9, 6]), { waited: 2000, polls: 2 });
});

test('the wait is bounded, so a busy host delays a release but never blocks it', async () => {
  assert.deepEqual(await run([20]), { waited: 5000, polls: 5 });
  // Timers that fire late use up the same limit in fewer polls.
  assert.deepEqual(await run([20], 3), { waited: 6000, polls: 2 });
});
