// Regression properties for the Pages deployment guard. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every
// fix.
import '../test-support/fast-check.mjs';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import fc from 'fast-check';

import { verifyDeployment } from './verify-pages-deployment.mjs';

const shaArb = fc.stringMatching(/^[a-f0-9]{40}$/u);

/** Values a field can hold in a run that must not deploy. */
const WRONG = {
  GITHUB_EVENT_NAME: fc.constantFrom(
    undefined,
    '',
    'pull_request',
    'workflow_dispatch',
    'Push',
    'schedule',
  ),
  GITHUB_REPOSITORY: fc.constantFrom(
    undefined,
    '',
    'someone/fork',
    'workingyuanyuan/frontier-model-doh-choo-choo',
    'workingyuanyuan/Frontier-Model-Doh-Choo-choo-fork',
  ),
  GITHUB_REF: fc.constantFrom(
    undefined,
    '',
    'refs/heads/topic',
    'refs/tags/v1',
    'refs/heads/main2',
    'main',
  ),
  QUALITY_RESULT: fc.constantFrom(
    undefined,
    '',
    'failure',
    'cancelled',
    'skipped',
  ),
};

const malformedShaArb = fc.oneof(
  fc.constantFrom(undefined, '', 'null', 'bad-response'),
  fc.stringMatching(/^[a-f0-9]{39}$/u),
  fc.stringMatching(/^[a-f0-9]{41}$/u),
  shaArb.map((sha) => sha.toUpperCase()).filter((sha) => /[A-F]/u.test(sha)),
);

/**
 * A run that may deploy, plus unrelated variables (rerun attempts and the
 * like) that must not matter.
 */
const validRunArb = fc.record({
  sha: shaArb,
  extra: fc.dictionary(
    fc.constantFrom('GITHUB_RUN_ATTEMPT', 'GITHUB_ACTOR', 'CI'),
    fc.string({ maxLength: 4 }),
  ),
});

const validEnv = (sha, extra = {}) => ({
  ...extra,
  GITHUB_EVENT_NAME: 'push',
  GITHUB_REPOSITORY: 'workingyuanyuan/Frontier-Model-Doh-Choo-choo',
  GITHUB_REF: 'refs/heads/main',
  GITHUB_SHA: sha,
  VERIFIED_SHA: sha,
  QUALITY_RESULT: 'success',
});

/** One or more ways a run differs from a deployable one. */
const breakageArb = fc.uniqueArray(
  fc.oneof(
    ...Object.entries(WRONG).map(([field, values]) =>
      values.map((value) => ({ field, value })),
    ),
    fc.oneof(shaArb, malformedShaArb).map((value) => ({
      field: 'VERIFIED_SHA',
      value,
    })),
    malformedShaArb.map((value) => ({ field: 'GITHUB_SHA', value })),
    fc.oneof(shaArb, malformedShaArb).map((value) => ({
      field: 'mainSha',
      value,
    })),
  ),
  { minLength: 1, maxLength: 3, selector: ({ field }) => field },
);

describe('Pages deployment guard properties', () => {
  it('deploys a trusted main push whose quality gates passed for this same SHA, which main still points at, and nothing else (fix 1ff1df6-b)', () => {
    fc.assert(
      fc.property(validRunArb, ({ sha, extra }) => {
        assert.doesNotThrow(() => verifyDeployment(validEnv(sha, extra), sha));
      }),
    );
    fc.assert(
      fc.property(validRunArb, breakageArb, ({ sha, extra }, breakage) => {
        const env = validEnv(sha, extra);
        let mainSha = sha;
        for (const { field, value } of breakage) {
          if (field === 'mainSha') mainSha = value;
          else env[field] = value;
        }
        // A replacement SHA can coincide with the original; that is no change.
        const changed =
          breakage.some(({ field }) => field in WRONG) ||
          env.GITHUB_SHA !== sha ||
          env.VERIFIED_SHA !== sha ||
          mainSha !== sha;
        fc.pre(changed);
        assert.throws(() => verifyDeployment(env, mainSha));
      }),
      {
        examples: [
          // The old workflow deployed a main push without same-SHA gates:
          // failed quality, a different artifact, or a stale run.
          [
            { sha: 'a'.repeat(40), extra: {} },
            [{ field: 'QUALITY_RESULT', value: 'failure' }],
          ],
          [
            { sha: 'a'.repeat(40), extra: {} },
            [{ field: 'VERIFIED_SHA', value: 'b'.repeat(40) }],
          ],
          [
            { sha: 'a'.repeat(40), extra: { GITHUB_RUN_ATTEMPT: '2' } },
            [{ field: 'mainSha', value: 'b'.repeat(40) }],
          ],
        ],
      },
    );
  });
});
