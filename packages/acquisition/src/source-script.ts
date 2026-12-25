import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const CANCEL_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;
/** Far above the 30 ms that tsx allows, for a busy machine. */
const SIGNAL_GRACE_MS = 500;

/**
 * Runs cleanup after a cancelled script. On Ctrl+C pnpm exits and sends the
 * tsx CLI another SIGTERM; tsx passes it on and then kills a process that does
 * not react at once, which one busy restoring files cannot. So let those
 * signals arrive first, and ignore them.
 */
export const finishCancelled = async (cleanup: () => void): Promise<void> => {
  const ignore = () => {};
  for (const signal of CANCEL_SIGNALS) process.on(signal, ignore);
  try {
    await delay(SIGNAL_GRACE_MS);
    cleanup();
  } finally {
    for (const signal of CANCEL_SIGNALS) process.off(signal, ignore);
  }
};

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
    let cancelled: NodeJS.Signals | null = null;
    const forward = (signal: NodeJS.Signals) => {
      cancelled = signal;
      child.kill(signal);
    };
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
      // A script that finished as the signal came is still a cancelled one.
      resolveResult({ code: code ?? 1, signal: signal ?? cancelled });
    });
  });
