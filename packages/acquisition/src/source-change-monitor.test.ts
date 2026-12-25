import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as RefreshUtils from './refresh-utils.js';

const mocks = vi.hoisted(() => ({ captureArtifact: vi.fn() }));
vi.mock('./refresh-utils.js', async (importOriginal) => ({
  ...(await importOriginal<typeof RefreshUtils>()),
  captureArtifact: mocks.captureArtifact,
}));

import {
  compareCatalogs,
  compareSnapshots,
  monitorSources,
  summarizeSource,
  readSourceSnapshots,
} from './source-change-monitor.js';
import type { CatalogEntry } from './source-catalog-discovery.js';

const SOURCE = 'surge-chartography';
const DATE = '2026-10-03T00:00:00.000Z';
const EVIDENCE = `sha256:${'a'.repeat(64)}`;
const candidate = (overrides: Partial<CandidateResult> = {}): CandidateResult =>
  CandidateResultSchema.parse({
    schemaVersion: 'candidate-result-v1',
    id: 'test-result',
    sourceId: SOURCE,
    benchmarkId: 'chartography',
    benchmarkVersion: 'v1',
    evidenceIds: [EVIDENCE],
    acquisitionStatus: 'FULL',
    inclusion: 'INCLUDED',
    exclusionReason: null,
    metric: {
      id: 'pass-at-1',
      name: 'Pass@1',
      unit: 'percent',
      higherIsBetter: true,
    },
    model: {
      canonicalModelId: 'model-a',
      profileId: 'model-a-high',
      rawName: 'Model A',
    },
    normalizedScore: 50,
    rawScore: 50,
    observedAt: DATE,
    sourcePublishedAt: null,
    sourceRole: 'ORGANIZER',
    sourceUrl: 'https://surgehq.ai/benchmarks/chartography',
    profile: {
      attempts: null,
      contextWindowTokens: null,
      effort: 'high',
      harness: null,
      quantization: null,
      thinking: null,
      tools: null,
    },
    provenance: {
      rawScore: { evidenceId: EVIDENCE, locator: 'row 1', method: 'DOM' },
    },
    ...overrides,
  });
const snapshot = (rows: CandidateResult[]) =>
  summarizeSource(SOURCE, rows, DATE);
const catalog = (
  id = 'chartography',
  title = 'Chartography',
  version: string | null = null,
): CatalogEntry => ({
  id,
  title,
  version,
  url: `https://surgehq.ai/benchmarks/${id}`,
});

describe('source change comparisons', () => {
  it.each([{ attempts: 5 }, { quantization: 'int8' }])(
    'detects a changed run setting as a profile change: %o',
    (changed) => {
      const before = candidate();
      const after = candidate({ profile: { ...before.profile, ...changed } });
      expect(
        compareSnapshots(snapshot([before]), snapshot([after])).map(
          ({ kind }) => kind,
        ),
      ).toEqual(['profiles-lost']);
    },
  );

  it('detects version changes and lost models and profiles despite equal row counts', () => {
    const before = candidate();
    const after = candidate({
      benchmarkVersion: 'v2',
      model: {
        canonicalModelId: 'model-b',
        profileId: 'model-b-low',
        rawName: 'Model B',
      },
      profile: { ...before.profile, effort: 'low' },
    });
    const findings = compareSnapshots(snapshot([before]), snapshot([after]));
    expect(findings.map(({ kind }) => kind)).toEqual([
      'versions-changed',
      'models-lost',
      'profiles-lost',
    ]);
    expect(
      findings.find(({ kind }) => kind === 'models-lost')?.detail,
    ).toContain('model-a');
  });

  it('detects included coverage reaching zero and an absent benchmark', () => {
    const before = snapshot([candidate()]);
    const zero = snapshot([
      candidate({ inclusion: 'EXCLUDED', exclusionReason: 'test exclusion' }),
    ]);
    expect(compareSnapshots(before, zero)).toContainEqual({
      kind: 'included-coverage-decreased',
      benchmarkId: 'chartography',
      detail: '1 -> 0 included rows',
    });
    expect(compareSnapshots(before, snapshot([]))).toEqual([
      {
        kind: 'benchmark-disappeared',
        benchmarkId: 'chartography',
        detail: 'Previously 1 rows; now absent from materialized snapshot.',
      },
    ]);
  });

  it('reports included rows carried forward instead of re-observed', () => {
    const earlier = '2026-10-01T00:00:00.000Z';
    const retained = candidate({ id: 'retained', observedAt: earlier });
    const fresh = candidate({ id: 'fresh' });
    const after = snapshot([fresh, retained]);
    expect(after.benchmarks[0]?.includedRetainedRows).toBe(1);
    expect(compareSnapshots(snapshot([fresh, fresh]), after)).toEqual([
      {
        kind: 'retained-rows-increased',
        benchmarkId: 'chartography',
        detail:
          '0 -> 1 included rows carried forward from earlier observations (1 of 2 observed in this snapshot)',
      },
    ]);
    const { includedRetainedRows: _, ...legacy } = snapshot([fresh, fresh])
      .benchmarks[0]!;
    expect(compareSnapshots({ ...after, benchmarks: [legacy] }, after)).toEqual(
      [],
    );
  });

  it('detects added and removed catalog entries', () => {
    expect(
      compareCatalogs([catalog()], [catalog('new-benchmark')]).map(
        ({ kind }) => kind,
      ),
    ).toEqual(['catalog-added', 'catalog-link-disappeared']);
  });

  it.each([
    catalog('chartography', 'Renamed Chartography'),
    catalog('chartography', 'Chartography', 'v2'),
  ])(
    'detects catalog title or version mutation: $title [$version]',
    (updated) => {
      expect(compareCatalogs([catalog()], [updated])).toHaveLength(1);
      expect(compareCatalogs([catalog()], [updated])[0]?.kind).toBe(
        'catalog-metadata-changed',
      );
    },
  );
});

const roots: string[] = [];
let root: string;
const statePath = () =>
  join(root, 'data', 'source-monitoring', 'state', `${SOURCE}.json`);
const readReport = async () =>
  JSON.parse(
    await readFile(
      join(root, 'data', 'source-monitoring', 'current.json'),
      'utf8',
    ),
  ) as {
    sources: Array<{
      sourceId: string;
      scope: string;
      error: string | null;
      findings: Array<{ kind: string }>;
      inventory: Array<{
        id: string;
        status: string;
        captureRegistered: boolean;
        benchmarkId: string | null;
        reason: string | null;
      }>;
    }>;
  };
const writeCandidates = async (rows: CandidateResult[], sourceId = SOURCE) =>
  writeFile(
    join(root, 'data', 'sources', sourceId, 'candidates.json'),
    JSON.stringify(rows),
  );
/** Directory slug, source and benchmark of each Surge adapter. */
const SURGE = {
  chartography: { sourceId: SOURCE, benchmarkId: 'chartography' },
  complexconstraints: {
    sourceId: 'surge-complex-constraints',
    benchmarkId: 'complex-constraints',
  },
  'enterprisebench-corecraft': {
    sourceId: 'surge-corecraft',
    benchmarkId: 'enterprisebench-corecraft',
  },
  'riemann-bench': { sourceId: 'surge-riemann', benchmarkId: 'riemann-bench' },
  'dayjob-finance': {
    sourceId: 'surge-dayjob-finance',
    benchmarkId: 'dayjob-finance',
  },
  'dayjob-healthcare': {
    sourceId: 'surge-dayjob-healthcare',
    benchmarkId: 'dayjob-healthcare',
  },
  'dayjob-tax': { sourceId: 'surge-dayjob-tax', benchmarkId: 'dayjob-tax' },
  'gdp-xlsx': { sourceId: 'surge-gdp-xlsx', benchmarkId: 'gdp-xlsx' },
};
const surgeLinks = (slugs: string[]) =>
  slugs.map((slug) => `<a href="/benchmarks/${slug}">${slug}</a>`).join('');
const whitelist = (sourceIds: string[]) =>
  writeFile(
    join(root, 'data', 'mappings', 'sources.json'),
    JSON.stringify({ whitelist: sourceIds }),
  );
const capture = (
  html = '<a href="/benchmarks/chartography">Chartography</a>',
) =>
  mocks.captureArtifact.mockResolvedValue({
    text: html,
    bytes: new TextEncoder().encode(html),
    record: {
      schemaVersion: 'evidence-record-v1',
      id: EVIDENCE,
      sha256: EVIDENCE,
      sourceId: SOURCE,
      requestUrl: 'https://surgehq.ai/benchmarks',
      finalUrl: 'https://surgehq.ai/benchmarks',
      retrievedAt: DATE,
      mediaType: 'text/html',
      method: 'DOM',
      byteLength: html.length,
      artifactPath: 'artifacts/test.html',
      metadata: {},
    },
  });

beforeEach(async () => {
  vi.clearAllMocks();
  root = await mkdtemp(join(tmpdir(), 'source-monitor-test-'));
  roots.push(root);
  await mkdir(join(root, 'data', 'mappings'), { recursive: true });
  await mkdir(join(root, 'data', 'sources', SOURCE), { recursive: true });
  await writeFile(
    join(root, 'data', 'mappings', 'sources.json'),
    JSON.stringify({ whitelist: [SOURCE] }),
  );
  await writeFile(
    join(root, 'data', 'sources', SOURCE, 'manifest.json'),
    JSON.stringify({ lastVerifiedAt: DATE }),
  );
  await writeCandidates([candidate()]);
  capture();
});
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((path) => rm(path, { recursive: true, force: true })),
  );
});

describe('source monitor in a temporary workspace', () => {
  it('shares the Surge inventory while keeping score baselines separate', async () => {
    const adapters = Object.entries(SURGE);
    await whitelist(Object.values(SURGE).map(({ sourceId }) => sourceId));
    const row = ([
      slug,
      { sourceId, benchmarkId },
    ]: (typeof adapters)[number]) =>
      candidate({
        sourceId,
        benchmarkId,
        sourceUrl: `https://surgehq.ai/benchmarks/${slug}`,
      });
    for (const adapter of adapters) {
      const { sourceId } = adapter[1];
      const directory = join(root, 'data', 'sources', sourceId);
      await mkdir(directory, { recursive: true });
      await writeFile(
        join(directory, 'manifest.json'),
        JSON.stringify({ lastVerifiedAt: DATE }),
      );
      await writeCandidates([row(adapter)], sourceId);
    }
    await writeFile(
      join(root, 'data', 'mappings', 'source-monitoring.json'),
      JSON.stringify({
        deferred: { [SOURCE]: { handbook: 'Pending adapter review.' } },
        integrated: { [SOURCE]: { 'gdp-xlsx': 'Integrated by decision.' } },
      }),
    );
    capture(surgeLinks([...Object.keys(SURGE), 'handbook']));
    expect(await monitorSources({ root })).toMatchObject({
      errorCount: 0,
      attentionCount: 0,
    });
    const initialReports = (await readReport()).sources;
    expect(initialReports).toHaveLength(adapters.length);
    for (const report of initialReports) {
      expect(report.scope).toBe('live-catalog-and-snapshot');
      expect(report.inventory).toEqual(
        expect.arrayContaining([
          ...adapters.map(([id, { benchmarkId }]) =>
            expect.objectContaining({
              id,
              status: 'scored',
              captureRegistered: true,
              benchmarkId,
              reason: id === 'gdp-xlsx' ? 'Integrated by decision.' : null,
            }),
          ),
          expect.objectContaining({
            id: 'handbook',
            status: 'reviewed-deferred',
            reason: 'Pending adapter review.',
          }),
        ]),
      );
      const state = JSON.parse(
        await readFile(
          join(
            root,
            'data',
            'source-monitoring',
            'state',
            `${report.sourceId}.json`,
          ),
          'utf8',
        ),
      );
      expect(
        state.snapshot.benchmarks.map(({ id }: { id: string }) => id),
      ).toEqual(
        adapters
          .filter(([, { sourceId }]) => sourceId === report.sourceId)
          .map(([, { benchmarkId }]) => benchmarkId),
      );
    }
    const riemann = row(['riemann-bench', SURGE['riemann-bench']]);
    await writeCandidates(
      [{ ...riemann, benchmarkVersion: 'v2' }],
      riemann.sourceId,
    );
    expect((await monitorSources({ root })).errorCount).toBe(0);
    expect(
      (await readReport()).sources.flatMap(({ sourceId, findings }) =>
        findings.map((finding) => ({ sourceId, ...finding })),
      ),
    ).toEqual([
      expect.objectContaining({
        sourceId: 'surge-riemann',
        kind: 'versions-changed',
        benchmarkId: 'riemann-bench',
      }),
    ]);
  });

  it('shares the Surge catalog inventory when active companion snapshots are absent', async () => {
    await whitelist(Object.values(SURGE).map(({ sourceId }) => sourceId));
    capture(surgeLinks(Object.keys(SURGE)));
    const companions = Object.entries(SURGE).filter(
      ([, { sourceId }]) => sourceId !== SOURCE,
    );
    expect(await monitorSources({ root, sourceIds: [SOURCE] })).toMatchObject({
      errorCount: 0,
      attentionCount: companions.length,
    });
    expect((await readReport()).sources[0]?.inventory).toEqual(
      expect.arrayContaining(
        companions.map(([id, { benchmarkId }]) =>
          expect.objectContaining({
            id,
            status: 'supported-no-scores',
            captureRegistered: true,
            benchmarkId,
          }),
        ),
      ),
    );
  });

  it('allows absent baselines only before refreshing, and rejects corrupted existing snapshots', async () => {
    await expect(
      readSourceSnapshots(root, ['new-source'], true),
    ).resolves.toEqual([]);
    await expect(readSourceSnapshots(root, ['new-source'])).rejects.toThrow();
    await writeFile(
      join(root, 'data', 'sources', SOURCE, 'candidates.json'),
      '{broken',
    );
    await expect(readSourceSnapshots(root, [SOURCE], true)).rejects.toThrow();
  });
  it('captures a directory through the safe capture API and writes reports and live state', async () => {
    const result = await monitorSources({ root });
    expect(result).toMatchObject({ attentionCount: 0, errorCount: 0 });
    expect(mocks.captureArtifact).toHaveBeenCalledWith(
      expect.objectContaining({
        root,
        sourceId: SOURCE,
        url: 'https://surgehq.ai/benchmarks',
        method: 'DOM',
      }),
    );
    const state = JSON.parse(await readFile(statePath(), 'utf8'));
    expect(state.snapshot.observedAt).toBe(DATE);
    expect(state.catalog).toEqual([catalog()]);
    expect(state.evidence.id).toBe(EVIDENCE);
    expect(await readFile(result.reportPath, 'utf8')).toContain(
      'live-catalog-and-snapshot',
    );
    await writeCandidates([candidate({ benchmarkVersion: 'v2' })]);
    capture(
      '<a href="/benchmarks/chartography">Chartography v2</a><a href="/benchmarks/new-benchmark">New Benchmark</a>',
    );
    expect((await monitorSources({ root })).errorCount).toBe(0);
    const kinds = (await readReport()).sources[0]!.findings.map(
      ({ kind }) => kind,
    );
    expect(kinds).toEqual(
      expect.arrayContaining([
        'versions-changed',
        'catalog-metadata-changed',
        'catalog-added',
        'unintegrated',
      ]),
    );
    expect(kinds).not.toContain('catalog-snapshot-version-mismatch');
  });

  it.each(['fetch rejection', 'unreadable catalog'])(
    'retains the live baseline on %s',
    async (failure) => {
      await monitorSources({ root });
      const before = await readFile(statePath(), 'utf8');
      await writeCandidates([candidate({ benchmarkVersion: 'v2' })]);
      if (failure === 'fetch rejection')
        mocks.captureArtifact.mockRejectedValue(new Error('fetch unavailable'));
      else capture('<html>verification required</html>');
      expect((await monitorSources({ root })).errorCount).toBe(1);
      expect(await readFile(statePath(), 'utf8')).toBe(before);
      expect((await readReport()).sources[0]?.error).toMatch(
        /fetch unavailable|no benchmark links/u,
      );
    },
  );

  it('does not fetch or advance a live baseline during an offline snapshot check', async () => {
    await monitorSources({ root });
    const before = await readFile(statePath(), 'utf8');
    mocks.captureArtifact.mockClear();
    await writeCandidates([candidate({ benchmarkVersion: 'v2' })]);
    expect((await monitorSources({ root, offline: true })).errorCount).toBe(0);
    expect(mocks.captureArtifact).not.toHaveBeenCalled();
    expect(await readFile(statePath(), 'utf8')).toBe(before);
    expect((await readReport()).sources[0]).toMatchObject({
      scope: 'offline-snapshot',
      findings: [{ kind: 'versions-changed' }],
    });
    await monitorSources({ root });
    expect((await readReport()).sources[0]?.findings).toContainEqual(
      expect.objectContaining({ kind: 'versions-changed' }),
    );
  });

  it.each([
    { rows: [] as CandidateResult[], status: 'supported-no-scores' },
    {
      rows: [
        candidate({ inclusion: 'EXCLUDED', exclusionReason: 'test exclusion' }),
      ],
      status: 'captured-not-scored',
    },
  ])('reports catalog coverage for $status', async ({ rows, status }) => {
    await writeCandidates(rows);
    const result = await monitorSources({ root });
    expect(result).toMatchObject({ errorCount: 0, attentionCount: 1 });
    expect((await readReport()).sources[0]?.inventory[0]?.status).toBe(status);
  });
});
