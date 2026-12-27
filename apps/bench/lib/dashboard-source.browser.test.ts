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
