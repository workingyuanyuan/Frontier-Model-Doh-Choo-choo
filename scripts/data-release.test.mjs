import assert from 'node:assert/strict';
import test from 'node:test';

import { waitForCpu } from './data-release.mjs';

const run = async (loads, options = {}) => {
  let polls = 0;
  const waited = await waitForCpu({
    load: () => loads[Math.min(polls, loads.length - 1)],
    cores: 4,
    pollMs: 1000,
    limitMs: 5000,
    sleep: async () => {
      polls += 1;
    },
    log: () => {},
    ...options,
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
});
