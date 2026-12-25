import { readFile } from 'node:fs/promises';

export const readJson = async <T = unknown>(path: string): Promise<T> =>
  JSON.parse(await readFile(path, 'utf8')) as T;

export const reportCliError = (error: unknown): void => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
};
