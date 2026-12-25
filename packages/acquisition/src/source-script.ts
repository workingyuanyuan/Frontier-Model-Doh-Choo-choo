import { spawn } from 'node:child_process';

const CANCEL_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;
/**
 * Preloaded into the script: a parent that was killed outright cannot stop it,
 * and its files would then land in `data/sources` after the cancelled refresh.
 */
const EXIT_WITHOUT_PARENT = `data:text/javascript,${encodeURIComponent(
  'const parent = process.ppid; setInterval(() => process.ppid === parent || process.exit(1), 500).unref();',
)}`;

/**
 * Runs a script and outlives it: a signal goes to the script, so the caller
 * still gets a result and can put the source files back.
 */
export const runSourceScript = (
  script: string,
  args: readonly string[],
): Promise<{ code: number; signal: NodeJS.Signals | null }> =>
  new Promise<{
    code: number;
    signal: NodeJS.Signals | null;
  }>((resolveResult, reject) => {
    const child = spawn(
      process.execPath,
      ['--import', EXIT_WITHOUT_PARENT, '--import', 'tsx', script, ...args],
      {
        cwd: process.cwd(),
        env: process.env,
        stdio: 'inherit',
        shell: false,
      },
    );
    const forward = (signal: NodeJS.Signals) => child.kill(signal);
    for (const signal of CANCEL_SIGNALS) process.on(signal, forward);
    const release = () => {
      for (const signal of CANCEL_SIGNALS) process.off(signal, forward);
    };
    child.once('error', (error) => {
      release();
      reject(error);
    });
    child.once('exit', (code, signal) => {
      release();
      resolveResult({ code: code ?? 1, signal });
    });
  });
