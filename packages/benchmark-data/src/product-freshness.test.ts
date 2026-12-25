import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  syntheticSources,
  writeSyntheticWorkspace,
} from '../test-support/synthetic-workspace.js';
import { checkWorkspaceFreshness } from './product-freshness.js';
import { writeWorkspaceCurrent } from './workspace.js';

describe('checkWorkspaceFreshness', () => {
  let root: string;
  const outputs = () => [
    join(root, 'data/derived/frontier-selection-audit.json'),
    join(root, 'data/derived/frontier-set.json'),
    join(root, 'data/product/current.json'),
  ];
  const readOutputs = () =>
    Promise.all(outputs().map((path) => readFile(path, 'utf8')));

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'product-freshness-'));
    await writeSyntheticWorkspace(root);
    await writeWorkspaceCurrent(root, '2026-10-23T00:00:00.000Z');
  });

  afterAll(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('accepts a product built from the current inputs without writing', async () => {
    const before = await readOutputs();
    const report = await checkWorkspaceFreshness(root);
    expect(report).toMatchObject({ fresh: true, mismatches: [] });
    expect(report.recomputedVersionId).toBe(report.versionId);
    expect(await readOutputs()).toEqual(before);
  });

  it('reports stale frontier files and products after an input edit', async () => {
    const auditPath = outputs()[0]!;
    await writeFile(auditPath, `${await readFile(auditPath, 'utf8')}\n`);
    await writeFile(
      join(root, 'data/sources/org-a/candidates.json'),
      JSON.stringify(
        syntheticSources['org-a']!.map((row, index) =>
          index ? row : { ...row, normalizedScore: 99 },
        ),
      ),
    );
    const before = await readOutputs();
    const report = await checkWorkspaceFreshness(root);
    expect(report.fresh).toBe(false);
    expect(report.mismatches.join('\n')).toMatch(
      /frontier-selection-audit\.json differs/u,
    );
    expect(report.mismatches.join('\n')).toMatch(
      /current inputs build sha256:/u,
    );
    expect(await readOutputs()).toEqual(before);
  });
});
