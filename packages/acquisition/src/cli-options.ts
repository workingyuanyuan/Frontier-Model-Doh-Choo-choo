import { resolve } from 'node:path';

import { getWorkspaceRoot } from './workspace-root.js';

/** The value of `--name value` or `--name=value` in `argv`, or null when absent. */
export const option = (
  argv: readonly string[],
  name: string,
): string | null => {
  const inline = argv.find((arg) => arg.startsWith(`${name}=`));
  if (inline) return inline.slice(name.length + 1);
  const index = argv.indexOf(name);
  return index === -1 ? null : (argv[index + 1] ?? null);
};

/** Every value of a repeatable option, in either form, in argument order. */
export const repeatedOption = (
  argv: readonly string[],
  name: string,
): string[] =>
  argv.flatMap((arg, index) => {
    if (arg.startsWith(`${name}=`)) return [arg.slice(name.length + 1)];
    if (arg === name) {
      const value = argv[index + 1];
      return value === undefined ? [] : [value];
    }
    return [];
  });

/** The first argument that is not an option, or the current workspace root. */
export const rootArgument = (): string =>
  resolve(
    process.argv.slice(2).find((argument) => !argument.startsWith('--')) ??
      getWorkspaceRoot(),
  );

/** A required count, passed as `--name=<integer>` after a rendered-page check. */
export const integerOption = (name: string, purpose: string): number => {
  const argument = process.argv.find((value) => value.startsWith(`${name}=`));
  const value = argument ? Number(argument.split('=', 2)[1]) : NaN;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(
      `A verified ${name}=<positive integer> is required: ${purpose}`,
    );
  }
  return value;
};
