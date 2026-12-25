/**
 * `pnpm worktree:setup [path]`: gives a git worktree of this repository the
 * gitignored `artifacts/` that source and release commands need: installs and
 * builds the packages there, takes the artifacts from the main checkout, then
 * runs `pnpm evidence init`.
 *
 * - `artifacts/sha256` and `artifacts/research` are hard-linked (`cp -al`):
 *   the blobs are content-addressed and never rewritten, and without them the
 *   store reports missing blobs. Symlinks do not work: the evidence store
 *   refuses paths that leave the root through one.
 * - The evidence store starts empty and `evidence init` registers the
 *   worktree's own source snapshots, which is all that the source commands and
 *   `data:release` read. Checking the main store's history takes minutes.
 * - `--with-history` copies that store too, for `pnpm evidence` queries on
 *   earlier captures and snapshots. It uses SQLite's online backup, never a
 *   hard link: two checkouts writing one database file through their own WAL
 *   files corrupt it. The worktree's code must use the main store's schema:
 *   create the worktree from current main.
 *
 * Usage: pnpm worktree:setup [worktree-path] [--with-history]
 *        (default path: the current worktree)
 */
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

const LINKED = ['sha256', 'research'];
const STAGING = join('artifacts', '.worktree-setup');

const fail = (message) => {
  throw Object.assign(new Error(message), { setupError: true });
};

const git = (cwd, args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

/** The main checkout and the worktree to set up, both as real paths. */
export const resolveWorktrees = (target) => {
  if (!existsSync(target)) fail(`No such directory: ${target}`);
  let top;
  try {
    top = realpathSync(git(target, ['rev-parse', '--show-toplevel']));
  } catch {
    fail(`${target} is not inside a git checkout.`);
  }
  const worktrees = git(top, ['worktree', 'list', '--porcelain'])
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => realpathSync(line.slice('worktree '.length)));
  const main = worktrees[0];
  if (top === main)
    fail(
      `${top} is the main checkout. Pass the path of a worktree created with \`git worktree add\`.`,
    );
  return { main, worktree: top };
};

/**
 * The evidence store that the worktree's code opens. Each schema has its own
 * file; see STORE_PATH in evidence-store.ts.
 */
const storePath = (worktree) => {
  const path = join(worktree, 'packages/acquisition/src/evidence-store.ts');
  const match = existsSync(path)
    ? /const SCHEMA_VERSION = (\d+);/u.exec(readFileSync(path, 'utf8'))
    : null;
  if (!match)
    fail(`Cannot find SCHEMA_VERSION in ${path}; is this worktree current?`);
  return join('artifacts', 'evidence', `store-v${match[1]}.sqlite`);
};

/** Refuses a worktree whose artifacts would be overwritten or redirected. */
const checkTarget = (worktree) => {
  const stores = [storePath(worktree), 'artifacts/evidence/store.sqlite'];
  for (const part of [
    'artifacts',
    'artifacts/evidence',
    ...stores,
    ...LINKED.map((name) => `artifacts/${name}`),
  ]) {
    const path = join(worktree, part);
    if (isLink(path))
      fail(
        `${path} is a symlink. The evidence store refuses paths that leave the worktree through a symlink; remove it and rerun.`,
      );
  }
  const present = stores.find((path) => existsSync(join(worktree, path)));
  if (present)
    fail(
      `${join(worktree, present)} already exists: this worktree is set up. Run \`pnpm evidence init\` there to register its checkout.`,
    );
  for (const name of LINKED) {
    if (existsSync(join(worktree, 'artifacts', name)))
      fail(
        `${join(worktree, 'artifacts', name)} already exists but the store does not. Delete the worktree's artifacts/ and rerun.`,
      );
  }
};

const isLink = (path) => {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
};

/**
 * Links the blobs, and with `history` copies the store, from `main` into
 * `worktree`. Everything is staged under artifacts/.worktree-setup and moved
 * into place at the end, the store last, so an interrupted run leaves no
 * half-copied store behind.
 */
export const prepareWorktreeArtifacts = async ({
  main,
  worktree,
  history = false,
  log = console.log,
}) => {
  const store = storePath(worktree);
  if (history && !existsSync(join(main, store)))
    fail(
      `The main checkout has no ${store}. Upgrade its store (\`pnpm evidence upgrade\`), or create the worktree from current main.`,
    );
  if (!existsSync(join(main, 'artifacts', 'sha256')))
    fail(`The main checkout has no artifacts/sha256.`);
  checkTarget(worktree);

  const source = history
    ? new DatabaseSync(join(main, store), { readOnly: true })
    : null;
  try {
    const schema = source?.prepare('PRAGMA user_version').get().user_version;
    if (source && !store.endsWith(`-v${schema}.sqlite`))
      fail(
        `${join(main, store)} holds schema ${schema}, not what its name says.`,
      );
    mkdirSync(join(worktree, 'artifacts'), { recursive: true });
    if (
      statSync(join(main, 'artifacts')).dev !==
      statSync(join(worktree, 'artifacts')).dev
    )
      fail(
        'The worktree is on another filesystem than the main checkout, so artifacts cannot be hard-linked. Create it inside the same filesystem (for example under .claude/worktrees/).',
      );
    const staging = join(worktree, STAGING);
    rmSync(staging, { recursive: true, force: true });
    mkdirSync(staging, { recursive: true });

    for (const name of LINKED) {
      const from = join(main, 'artifacts', name);
      if (!existsSync(from)) {
        log(`artifacts/${name}: not in the main checkout, skipped`);
        continue;
      }
      log(`artifacts/${name}: hard-linking from the main checkout`);
      execFileSync('cp', ['-al', from, join(staging, name)], {
        stdio: 'inherit',
      });
    }

    if (source) {
      log(`${store}: copying with SQLite backup (not a hard link)`);
      let reported = -1;
      await backup(source, join(staging, 'store.sqlite'), {
        rate: 4096,
        progress: ({ totalPages, remainingPages }) => {
          const percent = Math.floor(
            ((totalPages - remainingPages) / totalPages) * 10,
          );
          if (percent > reported) {
            reported = percent;
            log(`  ${percent * 10}%`);
          }
        },
      });
    }
  } finally {
    source?.close();
  }

  const staging = join(worktree, STAGING);
  for (const name of LINKED) {
    if (existsSync(join(staging, name)))
      renameSync(join(staging, name), join(worktree, 'artifacts', name));
  }
  if (history) {
    mkdirSync(join(worktree, 'artifacts', 'evidence'), { recursive: true });
    renameSync(join(staging, 'store.sqlite'), join(worktree, store));
  }
  rmSync(staging, { recursive: true, force: true });
};

const run = (cwd, args) => {
  console.log(`\n$ pnpm ${args.join(' ')}`);
  const result = spawnSync('pnpm', args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0)
    fail(
      `\`pnpm ${args.join(' ')}\` failed in ${cwd} (exit ${result.status}).`,
    );
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const typed = process.argv.slice(2).filter((arg) => arg !== '--');
    const history = typed.includes('--with-history');
    const args = typed.filter((arg) => arg !== '--with-history');
    if (args.length > 1 || args.some((arg) => arg.startsWith('-')))
      fail('Usage: pnpm worktree:setup [worktree-path] [--with-history]');
    // pnpm runs root scripts from the root; INIT_CWD is where it was typed.
    const base = process.env.INIT_CWD ?? process.cwd();
    const { main, worktree } = resolveWorktrees(resolve(base, args[0] ?? '.'));
    console.log(`Setting up ${worktree}\n  from ${main}`);
    // Artifacts come last: after a failed install or build, the same command
    // can simply run again.
    checkTarget(worktree);
    if (!existsSync(join(worktree, 'node_modules')))
      run(worktree, ['install', '--frozen-lockfile', '--prefer-offline']);
    run(worktree, ['--filter', './packages/*', 'build']);
    await prepareWorktreeArtifacts({ main, worktree, history });
    // The linked blobs were hashed when the main checkout stored them, and
    // `verify` still hashes every one that the worktree's sources cite. The
    // scan would hash the other tens of gigabytes as well.
    run(worktree, ['evidence', 'init', ...(history ? [] : ['--no-scan'])]);
    console.log(`\nWorktree ready: ${worktree}`);
  } catch (error) {
    if (!error?.setupError) throw error;
    console.error(`worktree:setup: ${error.message}`);
    process.exitCode = 1;
  }
}
