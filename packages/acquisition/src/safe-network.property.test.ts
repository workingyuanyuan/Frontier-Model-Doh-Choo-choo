// Regression properties for the acquisition network policy. Each property
// names the fix commit it guards; docs/REGRESSION_PROPERTIES.md maps
// every fix. No real request is made: DNS and transport are injected.
import type { IncomingMessage } from 'node:http';
import { PassThrough, Readable } from 'node:stream';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { AcquisitionBudget } from './acquisition-policy.js';
import {
  AcquisitionClient,
  isPublicAddress,
  publicHttpsUrl,
  type HttpsTransport,
} from './safe-network.js';

// IANA special-purpose blocks the policy must refuse. The independent oracle
// below tests membership by integer arithmetic, not through node:net.
const V4_RESERVED: readonly (readonly [string, number])[] = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];
/** Only 2000::/3 is global unicast; these parts of it are not public. */
const V6_GLOBAL: readonly [string, number] = ['2000::', 3];
const V6_RESERVED: readonly (readonly [string, number])[] = [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
];
/** Well-known non-global v6 ranges, outside 2000::/3. */
const V6_NON_GLOBAL: readonly (readonly [string, number])[] = [
  ['::', 128],
  ['::1', 128],
  ['::ffff:0.0.0.0', 96],
  ['64:ff9b::', 96],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
];

const parseV4 = (text: string): bigint =>
  text
    .split('.')
    .reduce((value, octet) => (value << 8n) | BigInt(Number(octet)), 0n);

const parseV6 = (text: string): bigint => {
  let rest = text;
  const embedded = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/u.exec(rest);
  if (embedded) {
    const v4 = parseV4(embedded[2]!);
    rest = `${embedded[1]}${(v4 >> 16n).toString(16)}:${(v4 & 0xffffn).toString(16)}`;
  }
  const [head, tail] = rest.includes('::') ? rest.split('::') : [rest];
  const left = head ? head.split(':') : [];
  const right = tail === undefined ? [] : tail ? tail.split(':') : [];
  const groups =
    tail === undefined
      ? left
      : [
          ...left,
          ...Array<string>(8 - left.length - right.length).fill('0'),
          ...right,
        ];
  return groups.reduce(
    (value, group) => (value << 16n) | BigInt(Number.parseInt(group, 16)),
    0n,
  );
};

const within = (
  value: bigint,
  [base, prefix]: readonly [string, number],
  bits: 32 | 128,
): boolean => {
  const shift = BigInt(bits - prefix);
  const start = bits === 32 ? parseV4(base) : parseV6(base);
  return value >> shift === start >> shift;
};

const isV4Text = (text: string) => /^\d+\.\d+\.\d+\.\d+$/u.test(text);

/** Oracle: public iff outside every reserved v4 block, or global v6 outside the reserved v6 blocks. */
const expectedPublic = (address: string): boolean => {
  if (isV4Text(address)) {
    const value = parseV4(address);
    return !V4_RESERVED.some((block) => within(value, block, 32));
  }
  const value = parseV6(address);
  return (
    within(value, V6_GLOBAL, 128) &&
    !V6_RESERVED.some((block) => within(value, block, 128))
  );
};

const v4Text = (value: bigint): string =>
  [24n, 16n, 8n, 0n].map((shift) => String((value >> shift) & 255n)).join('.');

const v6Full = (value: bigint): string =>
  Array.from({ length: 8 }, (_, index) =>
    ((value >> BigInt((7 - index) * 16)) & 0xffffn).toString(16),
  ).join(':');

/** The compressed spelling WHATWG URL gives the same address. */
const v6Compressed = (value: bigint): string =>
  new URL(`https://[${v6Full(value)}]/`).hostname.slice(1, -1);

const blockMember = (
  [base, prefix]: readonly [string, number],
  bits: 32 | 128,
): fc.Arbitrary<bigint> => {
  const start = bits === 32 ? parseV4(base) : parseV6(base);
  return fc
    .bigInt({ min: 0n, max: (1n << BigInt(bits - prefix)) - 1n })
    .map((host) => start + host);
};

const anyV4 = fc.bigInt({ min: 0n, max: (1n << 32n) - 1n });
const reservedV4 = fc
  .constantFrom(...V4_RESERVED)
  .chain((block) => blockMember(block, 32));
const v4Value = fc.oneof(anyV4, reservedV4);

const v6Value = fc.oneof(
  blockMember(V6_GLOBAL, 128),
  fc.constantFrom(...V6_RESERVED).chain((block) => blockMember(block, 128)),
  fc.constantFrom(...V6_NON_GLOBAL).chain((block) => blockMember(block, 128)),
  fc.bigInt({ min: 0n, max: (1n << 128n) - 1n }),
);
const v6Text = fc.oneof(
  v6Value.map(v6Full),
  v6Value.map(v6Compressed),
  v4Value.map((value) => `::ffff:${v4Text(value)}`),
);

const addressText = fc.oneof(v4Value.map(v4Text), v6Text);
const publicAddress = addressText.filter(expectedPublic);
const nonPublicAddress = addressText.filter(
  (address) => !expectedPublic(address),
);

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

/** A body the transport delivers in the given chunks, one per read. */
interface Body {
  chunks: number[];
  declared: boolean;
}
const sizeOf = ({ chunks }: Body) => chunks.reduce((sum, n) => sum + n, 0);
const bodyArb: fc.Arbitrary<Body> = fc.record({
  chunks: fc.array(fc.integer({ min: 1, max: 4 }), { maxLength: 4 }),
  declared: fc.boolean(),
});
function chunkedResponse(
  chunks: readonly number[],
  declared: boolean,
): IncomingMessage {
  const size = chunks.reduce((sum, n) => sum + n, 0);
  const stream = Readable.from(chunks.map((n) => Buffer.from('x'.repeat(n))));
  Object.assign(stream, {
    statusCode: 200,
    headers: declared ? { 'content-length': String(size) } : {},
  });
  return stream as unknown as IncomingMessage;
}

const sameAddress = (left: string, right: string): boolean =>
  isV4Text(left) || isV4Text(right)
    ? left === right
    : parseV6(left) === parseV6(right);

const family = (address: string) => (isV4Text(address) ? 4 : 6);
const urlHost = (address: string) =>
  isV4Text(address) ? address : `[${address}]`;

describe('isPublicAddress properties', () => {
  it('accepts exactly the global-unicast addresses outside every reserved block, in any spelling (fix 5261df4-a)', () => {
    fc.assert(
      fc.property(addressText, (address) => {
        expect(isPublicAddress(address)).toBe(expectedPublic(address));
      }),
      {
        // Cheap runs; enough of them that every reserved block is sampled.
        numRuns: 1000,
        // Destinations nothing checked before the fix: loopback, the cloud
        // metadata address, private space and v4-mapped loopback.
        examples: [
          ['127.0.0.1'],
          ['169.254.169.254'],
          ['10.0.0.1'],
          ['::ffff:127.0.0.1'],
          ['::1'],
          ['fc00::1'],
          ['2002:7f00:1::'],
          ['8.8.8.8'],
          ['2606:4700:4700::1111'],
        ],
      },
    );
  });
});

describe('publicHttpsUrl properties', () => {
  /** A host spelling and whether the destination it names is public. */
  const host = fc.oneof(
    fc
      .stringMatching(/^[a-z][a-z0-9-]{0,10}\.(example|test|com)$/u)
      .map((text) => ({ text, public: true })),
    v4Value.chain((value) =>
      fc
        .constantFrom(
          v4Text(value),
          String(value),
          `0x${value.toString(16)}`,
          [24n, 16n, 8n, 0n]
            .map((shift) => `0${((value >> shift) & 255n).toString(8)}`)
            .join('.'),
          `[::ffff:${v4Text(value)}]`,
          `[${v6Compressed((0xffffn << 32n) | value)}]`,
        )
        .map((text) => ({
          text,
          // A v4-mapped v6 literal is never global unicast.
          public: !text.startsWith('[') && expectedPublic(v4Text(value)),
        })),
    ),
    v6Value.map((value) => ({
      text: `[${v6Compressed(value)}]`,
      public: expectedPublic(v6Full(value)),
    })),
  );

  it('accepts only HTTPS on 443 without credentials to a public or named host, whatever the address encoding (fix 5261df4-a)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('https', 'http'),
        fc.constantFrom('', 'user@', 'user:secret@'),
        host,
        fc.constantFrom('', ':443', ':444', ':8443', ':80'),
        fc.constantFrom('', '#fragment'),
        (scheme, userinfo, { text, public: isPublic }, port, hash) => {
          const input = `${scheme}://${userinfo}${text}${port}/data${hash}`;
          const allowed =
            scheme === 'https' &&
            userinfo === '' &&
            (port === '' || port === ':443') &&
            isPublic;
          if (allowed) {
            const url = publicHttpsUrl(input);
            expect(url.protocol).toBe('https:');
            expect(url.hash).toBe('');
          } else {
            expect(() => publicHttpsUrl(input)).toThrow();
          }
        },
      ),
      {
        // Loopback spelled as a decimal, hex and v4-mapped literal.
        examples: [
          ['https', '', { text: '2130706433', public: false }, '', ''],
          ['https', '', { text: '0x7f000001', public: false }, '', ''],
          ['https', '', { text: '[::ffff:7f00:1]', public: false }, '', ''],
          ['http', '', { text: 'example.com', public: true }, '', ''],
          [
            'https',
            'user:secret@',
            { text: 'example.com', public: true },
            '',
            '',
          ],
          ['https', '', { text: 'example.com', public: true }, ':444', ''],
        ],
      },
    );
  });
});

type Hop =
  | { kind: 'name'; answers: string[]; sameHost: boolean }
  | { kind: 'literal'; address: string };

const hop: fc.Arbitrary<Hop> = fc.oneof(
  fc.record({
    kind: fc.constant('name' as const),
    answers: fc.array(fc.oneof(publicAddress, nonPublicAddress), {
      minLength: 1,
      maxLength: 3,
    }),
    sameHost: fc.boolean(),
  }),
  fc.record({
    kind: fc.constant('literal' as const),
    address: fc.oneof(publicAddress, nonPublicAddress),
  }),
);

const hopIsPublic = (step: Hop): boolean =>
  step.kind === 'name'
    ? step.answers.every(expectedPublic)
    : expectedPublic(step.address);

/** Absolute URL and redirect Location of each hop; a same-host hop redirects relatively. */
const chainUrls = (hops: readonly Hop[]) => {
  const urls: { href: string; location: string }[] = [];
  hops.forEach((step, index) => {
    const previous = hops[index - 1];
    if (step.kind === 'literal') {
      const location = `https://${urlHost(step.address)}/p${index}`;
      urls.push({ href: new URL(location).href, location });
    } else if (step.sameHost && previous?.kind === 'name') {
      const origin = new URL(urls[index - 1]!.href).origin;
      urls.push({ href: `${origin}/p${index}`, location: `/p${index}` });
    } else {
      const href = `https://h${index}.example/p${index}`;
      urls.push({ href, location: href });
    }
  });
  return urls;
};

/** A client whose DNS answers and responses follow the scripted hops. */
const scriptedClient = (
  hops: readonly Hop[],
  budget = new AcquisitionBudget(),
) => {
  const urls = chainUrls(hops);
  const calls: {
    url: string;
    address: string;
    headers: Record<string, string>;
  }[] = [];
  const responses: IncomingMessage[] = [];
  let current = 0;
  const transport: HttpsTransport = async (url, destination, headers) => {
    calls.push({ url: url.href, address: destination.address, headers });
    const next = current + 1;
    const reply =
      next < hops.length
        ? response('', 302, { location: urls[next]!.location })
        : response('ok');
    responses.push(reply);
    current = next;
    return reply;
  };
  const client = new AcquisitionClient(
    budget,
    async () => {
      const step = hops[current]!;
      if (step.kind !== 'name')
        throw new Error('literal hosts are not resolved');
      return step.answers.map((address) => ({
        address,
        family: family(address),
      }));
    },
    transport,
  );
  return { client, urls, calls, responses };
};

describe('AcquisitionClient destination properties', () => {
  it('never opens a connection to a hop whose literal or any DNS answer is non-public, including redirects and rebinding (fix 5261df4-a)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(hop, { minLength: 1, maxLength: 4 }),
        async (hops) => {
          const { client, urls, calls, responses } = scriptedClient(hops);
          const blocked = hops.findIndex((step) => !hopIsPublic(step));
          const request = client.get(urls[0]!.href);
          if (blocked === -1) {
            expect((await request).url).toBe(urls.at(-1)!.href);
            expect(calls).toHaveLength(hops.length);
          } else {
            await expect(request).rejects.toThrow('not public');
            expect(calls).toHaveLength(blocked);
          }
          calls.forEach(({ address }, index) => {
            const step = hops[index]!;
            expect(expectedPublic(address)).toBe(true);
            expect(
              sameAddress(
                address,
                step.kind === 'name' ? step.answers[0]! : step.address,
              ),
            ).toBe(true);
          });
          // Every redirect response is released before the next hop.
          responses
            .slice(0, -1)
            .forEach((reply) => expect(reply.destroyed).toBe(true));
        },
      ),
      {
        examples: [
          // Public page redirecting to loopback.
          [
            [
              { kind: 'name', answers: ['93.184.216.34'], sameHost: false },
              { kind: 'literal', address: '127.0.0.1' },
            ],
          ],
          // Mixed public/private DNS answer.
          [
            [
              {
                kind: 'name',
                answers: ['93.184.216.34', '127.0.0.1'],
                sameHost: false,
              },
            ],
          ],
          // Same host re-resolved to private space on the redirect (rebinding).
          [
            [
              { kind: 'name', answers: ['93.184.216.34'], sameHost: false },
              { kind: 'name', answers: ['10.0.0.1'], sameHost: true },
            ],
          ],
        ],
      },
    );
  });

  it('never sends credential headers to another origin, while header-free requests follow public cross-origin redirects (fix 5261df4-a)', async () => {
    const headerName = fc
      .constantFrom('accept', 'x-api-key', 'authorization', 'cookie')
      .chain((name) => fc.mixedCase(fc.constant(name)));
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.constantFrom('a.example', 'b.example', 'c.example'), {
          minLength: 1,
          maxLength: 4,
        }),
        fc.uniqueArray(headerName, {
          maxLength: 3,
          selector: (name) => name.toLowerCase(),
        }),
        async (hosts, names) => {
          const hops: Hop[] = hosts.map(() => ({
            kind: 'name',
            answers: ['93.184.216.34'],
            sameHost: false,
          }));
          const urls = hosts.map((host, index) => `https://${host}/p${index}`);
          let current = 0;
          const seen: string[] = [];
          const client = new AcquisitionClient(
            new AcquisitionBudget(),
            async () => [{ address: '93.184.216.34', family: 4 }],
            async (url) => {
              seen.push(url.origin);
              current++;
              return current < hops.length
                ? response('', 302, { location: urls[current]! })
                : response('ok');
            },
          );
          const headers = Object.fromEntries(
            names.map((name) => [name, 'test-only']),
          );
          const sensitive = names.some(
            (name) => name.toLowerCase() !== 'accept',
          );
          const crossing = hosts.findIndex((host) => host !== hosts[0]);
          const request = client.get(urls[0]!, { headers });
          if (sensitive && crossing !== -1) {
            await expect(request).rejects.toThrow('changed origin');
            expect(seen).toHaveLength(crossing);
            expect(new Set(seen)).toEqual(new Set([`https://${hosts[0]}`]));
          } else {
            expect((await request).url).toBe(urls.at(-1));
            expect(seen).toHaveLength(hosts.length);
          }
        },
      ),
      {
        // An AA API key following a CDN redirect; a key-less request may.
        examples: [
          [['a.example', 'b.example'], ['x-api-key']],
          [['a.example', 'b.example'], []],
        ],
      },
    );
  });

  it('accepts a body only within the response limit and stops at the shared total, across concurrent requests (fix 5261df4-a)', async () => {
    const client = (
      bodies: readonly Body[],
      responseBytes: number,
      totalBytes: number,
    ) =>
      new AcquisitionClient(
        new AcquisitionBudget({ responseBytes, totalBytes }),
        async () => [{ address: '93.184.216.34', family: 4 }],
        async (url) => {
          const { chunks, declared } = bodies[Number(url.pathname.slice(1))]!;
          return chunkedResponse(chunks, declared);
        },
      );
    const urlOf = (index: number) => `https://s.example/${index}`;
    await fc.assert(
      fc.asyncProperty(
        fc.array(bodyArb, { minLength: 1, maxLength: 6 }),
        fc.integer({ min: 1, max: 10 }),
        fc.integer({ min: 1, max: 20 }),
        fc.boolean(),
        async (bodies, responseBytes, totalBytes, concurrent) => {
          const acquisition = client(bodies, responseBytes, totalBytes);
          const results: PromiseSettledResult<{ bytes: Uint8Array }>[] = [];
          if (concurrent) {
            results.push(
              ...(await Promise.allSettled(
                bodies.map((_, index) => acquisition.get(urlOf(index))),
              )),
            );
          } else {
            for (const [index] of bodies.entries())
              results.push(
                ...(await Promise.allSettled([acquisition.get(urlOf(index))])),
              );
          }
          const accepted = results.flatMap((result) =>
            result.status === 'fulfilled' ? [result.value.bytes.length] : [],
          );
          accepted.forEach((size) =>
            expect(size).toBeLessThanOrEqual(responseBytes),
          );
          expect(
            accepted.reduce((sum, size) => sum + size, 0),
          ).toBeLessThanOrEqual(totalBytes);
          bodies.forEach((body, index) => {
            if (sizeOf(body) > responseBytes)
              expect(results[index]!.status).toBe('rejected');
          });
          // Whatever the interleaving, a body costs the run all its bytes, or
          // for one refused as too large the chunks read before that; while
          // those costs fit the total, every body within the limit is kept.
          const cost = (body: Body) => {
            if (body.declared && sizeOf(body) > responseBytes) return 0;
            let read = 0;
            for (const chunk of body.chunks) {
              if (read + chunk > responseBytes) break;
              read += chunk;
            }
            return read;
          };
          const fitting = bodies.filter(
            (body) => sizeOf(body) <= responseBytes,
          );
          if (bodies.reduce((sum, body) => sum + cost(body), 0) <= totalBytes)
            expect(accepted).toHaveLength(fitting.length);
          if (concurrent) return;
          // One request at a time: every byte received counts against the
          // run, including the chunks of a body later refused, and once the
          // total is passed no body with content is accepted. (An empty body
          // reads nothing, so whether it is refused then is left open.)
          let used = 0;
          bodies.forEach((body, index) => {
            if (body.chunks.length === 0 && used > totalBytes) return;
            const declaredTooLarge =
              body.declared && sizeOf(body) > responseBytes;
            let received = 0;
            let ok = !declaredTooLarge;
            for (const chunk of declaredTooLarge ? [] : body.chunks) {
              received += chunk;
              if (received > responseBytes) {
                ok = false;
                break;
              }
              used += chunk;
              if (used > totalBytes) {
                ok = false;
                break;
              }
            }
            expect(results[index]!.status).toBe(ok ? 'fulfilled' : 'rejected');
          });
        },
      ),
      {
        examples: [
          // Two individually small bodies that together exceed the run total.
          [
            [
              { chunks: [3], declared: false },
              { chunks: [3], declared: false },
            ],
            10,
            5,
            true,
          ],
          [[{ chunks: [6], declared: true }], 5, 40, false],
          // The first body fits; the second passes the total mid-stream.
          [
            [
              { chunks: [2, 2], declared: false },
              { chunks: [1, 1], declared: false },
            ],
            10,
            5,
            false,
          ],
        ],
      },
    );
  });
});
