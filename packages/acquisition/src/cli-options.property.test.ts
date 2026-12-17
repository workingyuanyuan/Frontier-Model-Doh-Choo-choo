// Regression properties for refresh CLI option parsing. Each property names
// the fix commit it guards; docs/testing/regression-properties.md maps every
// fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { option } from './cli-options.js';

const name = fc.stringMatching(/^--[a-z][a-z0-9-]{0,15}$/u);
/** A value; it may contain `=` but is not itself another option. */
const value = fc
  .string({ maxLength: 12 })
  .filter((text) => !text.startsWith('--'));

describe('option properties', () => {
  it('reads `--name=value` and `--name value` alike, among any other arguments, and null when absent (fix 8573fe4-e)', () => {
    fc.assert(
      fc.property(
        name,
        value,
        fc.array(fc.string({ maxLength: 12 }), { maxLength: 4 }),
        fc.array(fc.string({ maxLength: 12 }), { maxLength: 4 }),
        (flag, text, before, after) => {
          const unrelated = (arg: string) =>
            arg !== flag && !arg.startsWith(`${flag}=`);
          fc.pre(before.every(unrelated) && after.every(unrelated));
          expect(option([...before, `${flag}=${text}`, ...after], flag)).toBe(
            text,
          );
          expect(option([...before, flag, text, ...after], flag)).toBe(text);
          expect(option([...before, ...after], flag)).toBeNull();
        },
      ),
      {
        // `--visual-row-count=8` read as missing, so the CLI refused to run.
        examples: [
          ['--visual-row-count', '8', ['tsx', 'refresh-frontier-code.ts'], []],
        ],
      },
    );
  });
});
