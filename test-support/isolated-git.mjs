// Only import in isolated test files that create their own repositories.
// Git hooks and callers can export GIT_DIR, GIT_INDEX_FILE, etc. These take
// precedence over cwd, including in tools spawned by the test's CLI.
import { devNull } from 'node:os';
import process from 'node:process';

for (const key of Object.keys(process.env)) {
  if (/^GIT_/iu.test(key)) delete process.env[key];
}
// Keep personal hooks, templates and signing settings out of fixture commits.
process.env.GIT_CONFIG_NOSYSTEM = '1';
process.env.GIT_CONFIG_GLOBAL = devNull;
