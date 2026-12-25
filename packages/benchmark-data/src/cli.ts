import { reportCliError } from './node-utils.js';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

import { checkWorkspaceFreshness } from './product-freshness.js';
import { writeWorkspaceCurrent } from './workspace.js';

const usage = [
  'Usage:',
  '  product-version build-workspace [repository-root]',
  '  product-version verify-fresh [repository-root]',
].join('\n');

export const runProductVersionCli = async (args: string[]): Promise<string> => {
  const [command, first] = args;

  if (command === 'build-workspace') {
    const root = resolve(first ?? '.');
    const product = await writeWorkspaceCurrent(root, new Date().toISOString());
    return `Current product ${product.versionId} built from verified workspace sources`;
  }

  if (command === 'verify-fresh') {
    const report = await checkWorkspaceFreshness(resolve(first ?? '.'));
    if (!report.fresh) {
      throw new Error(
        [
          'Committed product is stale; run `pnpm data:release`.',
          ...report.mismatches.map((mismatch) => `- ${mismatch}`),
        ].join('\n'),
      );
    }
    return `Current product ${report.versionId} matches its sources and mappings`;
  }

  throw new Error(usage);
};

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : null;
if (invokedPath === fileURLToPath(import.meta.url)) {
  runProductVersionCli(process.argv.slice(2))
    .then((message) => {
      console.log(message);
    })
    .catch(reportCliError);
}
