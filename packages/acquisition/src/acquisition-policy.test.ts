import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { describe, expect, it, vi } from 'vitest';

import {
  AcquisitionBudget,
  AcquisitionLimitError,
  DEFAULT_ACQUISITION_LIMITS,
  mapAcquisitionItems,
} from './acquisition-policy.js';

const root = resolve(import.meta.dirname, '../../..');
const readJson = (path: string) =>
  JSON.parse(readFileSync(resolve(root, path), 'utf8')) as unknown;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe('default acquisition limits', () => {
  // AA's detail pages reached 478 MiB of the old 512 MiB budget on
  // 2026-10-23, and the 2026-10-24 capture needed 716 MiB. Keep a third of the
  // budget free so growth shows up here before a refresh hits the limit.
  it('leaves headroom over every active source capture', () => {
    const { whitelist } = readJson('data/mappings/sources.json') as {
      whitelist: string[];
    };
    for (const sourceId of whitelist) {
      const evidence = readJson(
        `data/sources/${sourceId}/evidence-index.json`,
      ) as { byteLength: number }[];
      const bytes = evidence.reduce((sum, row) => sum + row.byteLength, 0);
      expect(
        bytes,
        `${sourceId} capture is ${Math.round(bytes / 2 ** 20)} MiB`,
      ).toBeLessThanOrEqual((DEFAULT_ACQUISITION_LIMITS.totalBytes * 2) / 3);
    }
  });
});

describe('mapAcquisitionItems', () => {
  it('keeps filling free slots in a large batch and returns results in input order', async () => {
    const items = Array.from({ length: 512 }, (_, index) => index);
    const slow = deferred<void>();
    const completed: number[] = [];
    const run = mapAcquisitionItems(
      items,
      new AcquisitionBudget({ concurrency: 6 }),
      async (item) => {
        if (item === 0) await slow.promise;
        completed.push(item);
        return item * 2;
      },
    );

    await setImmediate();
    slow.resolve();
    expect(completed).toHaveLength(items.length - 1);
    expect(completed).not.toContain(0);
    expect(await run).toEqual(items.map((item) => item * 2));
  });

  it('checks the deadline before dispatching the next item', async () => {
    using clock = vi.spyOn(Date, 'now').mockReturnValue(0);
    const started: number[] = [];
    const run = mapAcquisitionItems(
      [0, 1],
      new AcquisitionBudget({ concurrency: 2, runTimeoutMs: 10 }),
      async (item) => {
        started.push(item);
        clock.mockReturnValue(10);
      },
    );
    await expect(run).rejects.toThrow(AcquisitionLimitError);
    expect(started).toEqual([0]);
  });

  it('handles a synchronous throw before starting another callback', async () => {
    const failure = new Error('synchronous failure');
    const consume = vi.fn(() => {
      throw failure;
    });
    await expect(
      mapAcquisitionItems([0, 1, 2], new AcquisitionBudget(), consume),
    ).rejects.toBe(failure);
    expect(consume).toHaveBeenCalledTimes(1);
  });

  it('keeps the first rejection reason even when another active callback rejects', async () => {
    const slow = deferred<void>();
    const fast = deferred<void>();
    const consume = vi.fn((item: number) =>
      item === 0 ? slow.promise : fast.promise,
    );
    const run = mapAcquisitionItems(
      [0, 1, 2],
      new AcquisitionBudget({ concurrency: 2 }),
      consume,
    );
    const rejected = expect(run).rejects.toBeUndefined();
    fast.reject(undefined);
    await setImmediate();
    slow.reject(new Error('later failure'));
    await rejected;
    expect(consume.mock.calls).toEqual([[0], [1]]);
  });

  it('stops dispatch after an interrupted HTTP body and waits for the slow request', async () => {
    const slow = deferred<ServerResponse>();
    const interrupted = deferred<ServerResponse>();
    const bodyStarted = deferred<void>();
    const failed = deferred<unknown>();
    const server = createServer((request, response) => {
      if (request.url === '/slow') {
        slow.resolve(response);
      } else if (request.url === '/interrupted') {
        response.write('partial');
        interrupted.resolve(response);
      } else {
        response.end('unexpected request');
      }
    }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      const address = server.address();
      if (!address || typeof address === 'string')
        throw new Error('Expected loopback server address');
      const consume = vi.fn(async (path: string) => {
        try {
          const response = await fetch(
            `http://127.0.0.1:${address.port}/${path}`,
            {
              signal: AbortSignal.timeout(2_000),
            },
          );
          if (path === 'interrupted') bodyStarted.resolve();
          return await response.text();
        } catch (error) {
          failed.resolve(error);
          throw error;
        }
      });
      const onSettled = vi.fn();
      const run = mapAcquisitionItems(
        ['slow', 'interrupted', 'queued'],
        new AcquisitionBudget({ concurrency: 2 }),
        consume,
      );
      void run.then(onSettled, onSettled);

      const [slowResponse, interruptedResponse] = await Promise.race([
        Promise.all([slow.promise, interrupted.promise, bodyStarted.promise]),
        failed.promise.then((error) => {
          throw error;
        }),
      ]);
      interruptedResponse.destroy();
      const failure = await failed.promise;
      expect(failure).toBeInstanceOf(TypeError);
      await setImmediate();
      expect(onSettled).not.toHaveBeenCalled();

      slowResponse.end('ok');
      await expect(run).rejects.toBe(failure);
      expect(consume.mock.calls).toEqual([['slow'], ['interrupted']]);
    } finally {
      const closed = once(server, 'close');
      server.close();
      server.closeAllConnections();
      await closed;
    }
  });
});
