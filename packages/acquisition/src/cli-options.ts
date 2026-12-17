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
