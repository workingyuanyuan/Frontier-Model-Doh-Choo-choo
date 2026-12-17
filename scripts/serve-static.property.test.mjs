// Regression properties for the e2e static server. Each property names the
// fix commit it guards; docs/REGRESSION_PROPERTIES.md maps every fix.
import '../test-support/fast-check.mjs';

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { after, before, describe, it } from 'node:test';

import fc from 'fast-check';

import { createStaticServer, fileFor } from './serve-static.mjs';

const DIRS = ['presets', 'a', 'sub'];
const STEMS = ['index', 'alpha', 'a', 'presets', 'sub'];
const EXTENSIONS = ['.html', '.html', '.txt'];

/** Directory names never carry a dot, file names always do. */
const treeArb = fc.uniqueArray(
  fc
    .tuple(
      fc.array(fc.constantFrom(...DIRS), { maxLength: 2 }),
      fc.constantFrom(...STEMS),
      fc.constantFrom(...EXTENSIONS),
    )
    .map(([dirs, stem, ext]) => posix.join(...dirs, `${stem}${ext}`)),
  { maxLength: 10 },
);

const writeTree = (root, files) => {
  for (const file of files) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), file);
  }
};

/**
 * GitHub Pages' lookup, read off the file list: the file, the directory's
 * index, then <path>.html. A trailing slash names a directory, so only its
 * index answers it.
 */
const pagesLookup = (files, path, trailingSlash) => {
  const has = (file) => files.includes(file);
  const isDir = (dir) =>
    dir === '' || files.some((file) => file.startsWith(`${dir}/`));
  const index = path === '' ? 'index.html' : `${path}/index.html`;
  if (trailingSlash) return isDir(path) && has(index) ? index : null;
  if (has(path)) return path;
  if (isDir(path) && has(index)) return index;
  return has(`${path}.html`) ? `${path}.html` : null;
};

const sendRaw = (port, target) =>
  new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1', () => {
      socket.write(
        `GET ${target} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n`,
      );
    });
    let data = '';
    // Generous: a stalled CI runner must not turn a slow reply into a failure.
    socket.setTimeout(30_000, () => {
      socket.destroy();
      reject(new Error(`no response to ${JSON.stringify(target)}`));
    });
    socket.on('data', (chunk) => {
      data += chunk.toString('latin1');
    });
    socket.on('end', () => {
      const [head = '', ...body] = data.split('\r\n\r\n');
      const lines = head.split('\r\n');
      const location = lines
        .find((line) => line.toLowerCase().startsWith('location:'))
        ?.slice('location:'.length)
        .trim();
      resolve({
        status: Number(lines[0]?.split(' ')[1] ?? 0),
        location,
        body: body.join('\r\n\r\n'),
      });
    });
    socket.on('error', reject);
  });

const listen = (server) =>
  new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
const close = (server) => new Promise((resolve) => server.close(resolve));

describe('static server lookup properties', () => {
  it('answers a request exactly as GitHub Pages would, and a trailing slash only from a directory index (fix 0727113-b)', async () => {
    await fc.assert(
      fc.asyncProperty(
        treeArb.chain((files) =>
          fc.tuple(
            fc.constant(files),
            // Paths the tree suggests (a page, its directory, a file) or not.
            fc.oneof(
              files.length === 0
                ? fc.constant('')
                : fc
                    .constantFrom(...files)
                    .chain((file) =>
                      fc.constantFrom(
                        file,
                        file.replace(/\.html$/u, ''),
                        posix.dirname(file).replace(/^\.$/u, ''),
                      ),
                    ),
              fc
                .array(fc.constantFrom(...DIRS, ...STEMS, 'missing'), {
                  maxLength: 3,
                })
                .map((segments) => segments.join('/')),
            ),
            fc.boolean(),
          ),
        ),
        async ([files, path, trailingSlash]) => {
          const root = mkdtempSync(join(tmpdir(), 'serve-static-property-'));
          try {
            writeTree(root, files);
            const served = await fileFor(join(root, path), {
              directoryOnly: trailingSlash,
            });
            const expected = pagesLookup(files, path, trailingSlash);
            assert.equal(
              served,
              expected === null ? null : join(root, expected),
            );
          } finally {
            rmSync(root, { recursive: true, force: true });
          }
        },
      ),
      {
        numRuns: 60,
        examples: [[[['clean-page.html'], 'clean-page', true]]],
      },
    );
  });
});

describe('static server robustness and mount properties', () => {
  let base;
  let root;
  const servers = {};
  const MOUNT = '/Frontier-Model-Doh-Choo-choo';

  before(async () => {
    base = mkdtempSync(join(tmpdir(), 'serve-static-property-'));
    root = join(base, 'root');
    writeTree(root, [
      'index.html',
      'page.html',
      'app.js',
      'sub/index.html',
      'sub/nested.html',
      'data.json',
    ]);
    writeFileSync(join(base, 'outside.txt'), 'secret outside root');
    for (const [name, mount] of [
      ['plain', ''],
      ['mounted', MOUNT],
      ['slashed', `${MOUNT}/`],
    ]) {
      const server = createStaticServer(root, mount);
      servers[name] = { server, port: await listen(server) };
    }
  });

  after(async () => {
    await Promise.all(
      Object.values(servers).map(({ server }) => close(server)),
    );
    rmSync(base, { recursive: true, force: true });
  });

  /** Request targets: traversal, encoded and malformed escapes, queries. */
  const targetArb = fc
    .array(
      fc.oneof(
        fc.constantFrom(
          '',
          '.',
          '..',
          'sub',
          'page',
          'index.html',
          'outside.txt',
          '%2e%2e',
          '%2f',
          '%5c',
          '..%2f',
          '%ff',
          '%',
          '%E0%A4%A',
          '%c0%af',
          'a%2',
          '%zz',
          '\\',
          'é',
        ),
        fc.stringMatching(/^[a-z%0-9.]{1,4}$/u),
      ),
      { maxLength: 4 },
    )
    .chain((segments) =>
      fc
        .tuple(fc.boolean(), fc.constantFrom('', '?x=1', '?a=%2F&b', '?%'))
        .map(
          ([slash, query]) =>
            `/${segments.join('/')}${slash && segments.length ? '/' : ''}${query}`,
        ),
    );

  it('answers every request target, however malformed, with 200, 400 or 404, never leaks a file outside the export, and keeps serving (fix 5261df4-g)', async () => {
    await fc.assert(
      fc.asyncProperty(targetArb, async (target) => {
        const { port } = servers.plain;
        const response = await sendRaw(port, target);
        assert.ok(
          [200, 400, 404].includes(response.status),
          `${target} -> ${response.status}`,
        );
        assert.ok(!response.body.includes('secret outside root'), target);
        const next = await sendRaw(port, '/index.html');
        assert.equal(next.status, 200);
      }),
      { numRuns: 60, examples: [['/%E0%A4%A'], ['/%ff']] },
    );
  });

  it('redirects / and the bare mount to the mount, serves under the mount exactly what the root server serves, and nothing outside it (fix 1ff1df6-c)', async () => {
    const pathArb = fc.oneof(
      targetArb,
      fc.constantFrom('/', '/?preset=aa-top-10&value=a%2Fb'),
    );
    const requestArb = fc.oneof(
      // Inside the mount.
      pathArb.map((path) => ({
        kind: 'inside',
        path,
        target: `${MOUNT}${path}`,
      })),
      // The bare mount, with or without a query.
      fc
        .constantFrom('', '?preset=decision-2', '?a=%2F')
        .map((query) => ({ kind: 'bare', query, target: `${MOUNT}${query}` })),
      fc
        .constantFrom('', '?preset=decision-2')
        .map((query) => ({ kind: 'bare', query, target: `/${query}` })),
      // Siblings and paths at the root.
      fc
        .tuple(fc.constantFrom('-other', 'x', '.html', '%2F'), pathArb)
        .map(([suffix, path]) => ({
          kind: 'outside',
          target: `${MOUNT}${suffix}${path}`,
        })),
      pathArb
        .filter((path) => path !== '/' && !path.startsWith('/?'))
        .map((path) => ({ kind: 'outside', target: path })),
    );
    await fc.assert(
      fc.asyncProperty(
        requestArb,
        fc.constantFrom('mounted', 'slashed'),
        async (request, server) => {
          const response = await sendRaw(servers[server].port, request.target);
          if (request.kind === 'bare') {
            assert.equal(response.status, 302, request.target);
            assert.equal(response.location, `${MOUNT}/${request.query}`);
          } else if (request.kind === 'inside') {
            const plain = await sendRaw(servers.plain.port, request.path);
            assert.equal(response.status, plain.status, request.target);
            assert.equal(response.body, plain.body, request.target);
          } else {
            assert.ok(
              [400, 404].includes(response.status),
              `${request.target} -> ${response.status}`,
            );
          }
        },
      ),
      {
        numRuns: 60,
        examples: [
          [{ kind: 'bare', query: '', target: '/' }, 'mounted'],
          [{ kind: 'outside', target: `${MOUNT}-other/app.js` }, 'mounted'],
          [{ kind: 'outside', target: '/app.js' }, 'mounted'],
        ],
      },
    );
  });
});
