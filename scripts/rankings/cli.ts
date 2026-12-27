import { parseArgs } from 'node:util';
import { markdown } from './markdown';
import { review } from './review';
import { readSnapshot } from './snapshot';

const usage =
  'pnpm --silent report:rankings <before> <after> [--preset <id>] [--json]';
try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      preset: { type: 'string' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) console.log(usage);
  else {
    if (
      positionals.length !== 2 ||
      positionals.some((ref) => !ref || ref.startsWith('-')) ||
      values.preset === ''
    )
      throw new Error(usage);
    const before = readSnapshot(positionals[0]!);
    const after = readSnapshot(positionals[1]!);
    const report = review(before, after, values.preset);
    process.stdout.write(
      values.json ? JSON.stringify(report, null, 2) + '\n' : markdown(report),
    );
  }
} catch (error) {
  console.error(
    'Ranking review failed:',
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
}
