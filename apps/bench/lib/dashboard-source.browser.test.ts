import { afterEach, expect, it, vi } from 'vitest';

import { productFixture } from '../test/fixture';
import { toDashboardProduct } from './dashboard-data';
import { fetchPayload, isPayloadForPage } from './dashboard-source.browser';
import { packDashboard } from './dashboard-transport';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('resets the idle timeout on progress and retries a stalled body', async () => {
  vi.useFakeTimers();
  let stream!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      stream = controller;
      controller.enqueue(new Uint8Array(1000));
    },
  });
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(new Response(body))
    .mockResolvedValueOnce(Response.json({ recovered: true }));
  vi.stubGlobal('fetch', fetch);
  const result = fetchPayload('/dashboard');
  await vi.advanceTimersByTimeAsync(20_000);
  stream.enqueue(new Uint8Array(1000));
  await vi.advanceTimersByTimeAsync(20_000);
  const signal = fetch.mock.calls[0]![1]!.signal!;
  expect(signal.aborted).toBe(false);
  await vi.advanceTimersByTimeAsync(11_000);
  expect(signal.aborted).toBe(true);
  await expect(result).resolves.toEqual({ recovered: true });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(vi.getTimerCount()).toBe(0);
});

it('reads JSON without TransformStream and clears the timeout', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('TransformStream', undefined);
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(Response.json({ ok: true })),
  );
  await expect(fetchPayload('/dashboard')).resolves.toEqual({ ok: true });
  expect(vi.getTimerCount()).toBe(0);
});

it('accepts null scores but rejects malformed dimension entries', () => {
  const data = packDashboard(
    structuredClone(toDashboardProduct(productFixture)),
  );
  const row = data.product.presets[0]!.leaderboard[0]!;
  const entry = row.dimensions[0]!;
  const accepts = (value: unknown) => {
    Object.assign(row, { dimensions: [value] });
    return isPayloadForPage(data, data.product.versionId);
  };
  expect(accepts({ ...entry, score: null })).toBe(true);
  expect(accepts(null)).toBe(false);
  expect(accepts({ ...entry, dimension: 'unknown' })).toBe(false);
  expect(accepts({ ...entry, score: '0' })).toBe(false);
  expect(accepts({ ...entry, componentCount: -1 })).toBe(false);
});

it('rejects missing arrays, uneven columns and out-of-range references', () => {
  const data = packDashboard(toDashboardProduct(productFixture));
  const { evidence, product } = data;
  const accepts = (payload: unknown) =>
    isPayloadForPage(payload, product.versionId);
  expect(accepts(data)).toBe(true);
  expect(accepts({ ...data, product: { ...product, profiles: null } })).toBe(
    false,
  );
  expect(accepts({ ...data, comparison: [0, -1] })).toBe(false);
  for (const change of [
    { url: undefined },
    { raw: evidence.raw.slice(1) },
    { metric: evidence.metric.map(() => data.metrics.length) },
    { model: evidence.model.map(() => -1) },
  ]) {
    expect(accepts({ ...data, evidence: { ...evidence, ...change } })).toBe(
      false,
    );
  }
});
