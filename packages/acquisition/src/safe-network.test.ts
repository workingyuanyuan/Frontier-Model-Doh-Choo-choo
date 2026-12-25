import { PassThrough } from 'node:stream';
import type { IncomingMessage } from 'node:http';
import { describe, expect, it, vi } from 'vitest';
import { AcquisitionBudget } from './acquisition-policy.js';
import {
  AcquisitionClient,
  readAcquisitionBody,
  type HttpsTransport,
} from './safe-network.js';

function response(
  body = '',
  status = 200,
  headers: Record<string, string> = {},
): IncomingMessage {
  const stream = new PassThrough();
  Object.assign(stream, { statusCode: status, headers });
  stream.end(body);
  return stream as unknown as IncomingMessage;
}

const dns = async () => [{ address: '93.184.216.34', family: 4 }];
const readReset = () =>
  Object.assign(new Error('read ECONNRESET'), {
    code: 'ECONNRESET',
    syscall: 'read',
  });

describe('public HTTPS destination policy', () => {
  it('passes the validated address to transport without a second DNS lookup', async () => {
    const resolve = vi
      .fn()
      .mockResolvedValueOnce(await dns())
      .mockResolvedValue([{ address: '127.0.0.1', family: 4 }]);
    const transport = vi
      .fn<HttpsTransport>()
      .mockImplementation(async (_url, destination) => {
        expect(destination).toEqual({ address: '93.184.216.34', family: 4 });
        return response('ok');
      });
    const client = new AcquisitionClient(
      new AcquisitionBudget(),
      resolve,
      transport,
    );
    expect(
      new TextDecoder().decode(
        (await client.get('https://source.example')).bytes,
      ),
    ).toBe('ok');
    expect(resolve).toHaveBeenCalledTimes(1);
  });
});

describe('redirect and deadline enforcement', () => {
  it('bounds redirect loops', async () => {
    const transport = vi
      .fn<HttpsTransport>()
      .mockImplementation(async () => response('', 302, { location: '/loop' }));
    await expect(
      new AcquisitionClient(
        new AcquisitionBudget({ redirects: 2 }),
        dns,
        transport,
      ).get('https://source.example'),
    ).rejects.toThrow('redirect limit');
    expect(transport).toHaveBeenCalledTimes(3);
  });

  it('includes DNS time in the deadline', async () => {
    const client = new AcquisitionClient(
      new AcquisitionBudget({ requestTimeoutMs: 10 }),
      () => new Promise(() => {}),
    );
    await expect(client.get('https://source.example')).rejects.toThrow(
      'deadline',
    );
  });

  it('aborts and destroys a slow response body', async () => {
    const stream = new PassThrough();
    Object.assign(stream, { statusCode: 200, headers: {} });
    const client = new AcquisitionClient(
      new AcquisitionBudget({ requestTimeoutMs: 20 }),
      dns,
      async () => stream as unknown as IncomingMessage,
    );
    await expect(client.get('https://source.example')).rejects.toThrow(
      'deadline',
    );
    expect(stream.destroyed).toBe(true);
  });
});

describe('transient socket read resets', () => {
  it('retries a read ECONNRESET and succeeds within the request budget', async () => {
    const transport = vi
      .fn<HttpsTransport>()
      .mockRejectedValueOnce(readReset())
      .mockResolvedValueOnce(response('ok'));
    const resolve = vi.fn(dns);
    const budget = new AcquisitionBudget({ requests: 2 });
    const client = new AcquisitionClient(budget, resolve, transport);

    expect(
      new TextDecoder().decode(
        (await client.get('https://source.example/data')).bytes,
      ),
    ).toBe('ok');
    expect(transport).toHaveBeenCalledTimes(2);
    expect(resolve).toHaveBeenCalledTimes(2);
    await expect(client.get('https://source.example/next')).rejects.toThrow(
      'request budget',
    );
  });

  it('shares the two-retry allowance across redirects', async () => {
    const reset = readReset();
    const transport = vi
      .fn<HttpsTransport>()
      .mockRejectedValueOnce(readReset())
      .mockResolvedValueOnce(response('', 302, { location: '/next' }))
      .mockRejectedValueOnce(readReset())
      .mockRejectedValueOnce(reset);
    const client = new AcquisitionClient(
      new AcquisitionBudget(),
      dns,
      transport,
    );

    await expect(client.get('https://source.example/data')).rejects.toBe(reset);
    expect(transport).toHaveBeenCalledTimes(4);
  });

  it('keeps partial response bytes charged when retrying a body read reset', async () => {
    const partial = new PassThrough();
    Object.assign(partial, { statusCode: 200, headers: {} });
    partial.write('abc');
    setImmediate(() => partial.destroy(readReset()));
    const transport = vi
      .fn<HttpsTransport>()
      .mockResolvedValueOnce(partial as unknown as IncomingMessage)
      .mockResolvedValueOnce(response('xy'));
    const client = new AcquisitionClient(
      new AcquisitionBudget({ totalBytes: 4, responseBytes: 10 }),
      dns,
      transport,
    );

    await expect(client.get('https://source.example/data')).rejects.toThrow(
      'total byte budget',
    );
    expect(transport).toHaveBeenCalledTimes(2);
  });
});

describe('response and run budgets', () => {
  it('releases the socket of a body declared oversized', async () => {
    const stream = response('123456', 200, { 'content-length': '100' });
    await expect(
      readAcquisitionBody(
        stream,
        new AcquisitionBudget({ responseBytes: 5 }),
        new AbortController().signal,
      ),
    ).rejects.toThrow('byte limit');
    expect(stream.destroyed).toBe(true);
  });

  it('rejects encoded bodies outside this decoder', async () => {
    await expect(
      readAcquisitionBody(
        response('data', 200, { 'content-encoding': 'gzip' }),
        new AcquisitionBudget(),
        new AbortController().signal,
      ),
    ).rejects.toThrow('encoding');
  });

  it('enforces request counts before transport', async () => {
    const transport = vi
      .fn<HttpsTransport>()
      .mockImplementation(async () => response());
    const client = new AcquisitionClient(
      new AcquisitionBudget({ requests: 1 }),
      dns,
      transport,
    );
    await client.get('https://a.example');
    await expect(client.get('https://b.example')).rejects.toThrow(
      'request budget',
    );
    expect(transport).toHaveBeenCalledTimes(1);
  });
});
