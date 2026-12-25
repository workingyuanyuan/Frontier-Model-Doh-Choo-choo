import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { connect } from 'node:net';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { setTimeout as sleep } from 'node:timers/promises';
import { CONTENT_TYPES } from './serve-static.mjs';

const parseHttpResponse = (rawResponse) => {
  const [headerSection, ...bodyParts] = rawResponse.split('\r\n\r\n');
  const lines = headerSection.split('\r\n');
  const statusLine = lines[0] ?? '';
  const statusMatch = statusLine.match(/^HTTP\/[0-9.]+\s+(\d+)/);
  const status = statusMatch ? Number(statusMatch[1]) : 0;
  const headers = {};
  for (let i = 1; i < lines.length; i++) {
    const colon = lines[i].indexOf(':');
    if (colon > 0) {
      const key = lines[i].slice(0, colon).trim().toLowerCase();
      const value = lines[i].slice(colon + 1).trim();
      headers[key] = value;
    }
  }
  const body = bodyParts.join('\r\n\r\n');
  return { status, headers, body, raw: rawResponse };
};

const sendRawRequest = (port, requestString) =>
  new Promise((resolvePromise, rejectPromise) => {
    const socket = connect(port, '127.0.0.1', () => {
      socket.write(requestString);
    });
    let data = '';
    socket.on('data', (chunk) => {
      data += chunk.toString();
    });
    socket.on('end', () => {
      resolvePromise(parseHttpResponse(data));
    });
    socket.on('error', (err) => {
      rejectPromise(err);
    });
  });

const spawnServer = async (rootDir, basePath = '') => {
  const scriptPath = resolve('scripts/serve-static.mjs');
  const child = spawn(process.execPath, [scriptPath, rootDir, '0'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NEXT_PUBLIC_BASE_PATH: basePath },
  });

  const port = await new Promise((resolvePromise, rejectPromise) => {
    let output = '';
    const onData = (chunk) => {
      output += chunk.toString();
      const match = output.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (match) {
        child.stdout.off('data', onData);
        resolvePromise(Number(match[1]));
      }
    };
    child.stdout.on('data', onData);
    child.on('error', rejectPromise);
    child.on('exit', (code) => {
      rejectPromise(
        new Error(
          `Server process exited prematurely with code ${code}: ${output}`,
        ),
      );
    });
  });

  const stop = () =>
    new Promise((resolvePromise) => {
      if (child.exitCode !== null) {
        resolvePromise();
        return;
      }
      child.on('exit', () => resolvePromise());
      child.kill();
    });

  return { child, port, stop };
};

describe('scripts/serve-static.mjs integration tests', () => {
  let tempBaseDir;
  let fixtureDir;
  let serverInstance;

  before(async () => {
    tempBaseDir = await mkdtemp(join(tmpdir(), 'serve-static-test-'));
    fixtureDir = join(tempBaseDir, 'root');

    await mkdir(fixtureDir, { recursive: true });
    await mkdir(join(fixtureDir, 'sub'), { recursive: true });

    await writeFile(
      join(fixtureDir, 'index.html'),
      '<h1>Hello Index</h1>',
      'utf-8',
    );
    await writeFile(
      join(fixtureDir, 'style.css'),
      'body { margin: 0; }',
      'utf-8',
    );
    await writeFile(
      join(fixtureDir, 'app.js'),
      'console.log("static");',
      'utf-8',
    );
    await writeFile(join(fixtureDir, 'data.json'), '{"bench": true}', 'utf-8');
    await writeFile(
      join(fixtureDir, 'clean-page.html'),
      '<h1>Clean Page</h1>',
      'utf-8',
    );
    await writeFile(
      join(fixtureDir, 'sub', 'nested.html'),
      '<h1>Nested</h1>',
      'utf-8',
    );
    await writeFile(
      join(fixtureDir, 'large.txt'),
      'A'.repeat(1024 * 1024),
      'utf-8',
    );

    serverInstance = await spawnServer(fixtureDir);
  });

  after(async () => {
    if (serverInstance) {
      await serverInstance.stop();
    }
    if (tempBaseDir) {
      await rm(tempBaseDir, { recursive: true, force: true }).catch(() => {});
    }
  });

  test('reports a missing export before advertising a ready server', () => {
    const result = spawnSync(
      process.execPath,
      ['scripts/serve-static.mjs', join(tempBaseDir, 'missing'), '0'],
      { encoding: 'utf8', timeout: 5000 },
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, /pnpm --filter @llm-bench\/bench build/);
    assert.doesNotMatch(result.stdout, /Serving/);
  });

  test('handles pipelined malformed then valid requests on same socket without terminating', async () => {
    const initialPid = serverInstance.child.pid;
    const rawData = await new Promise((resolvePromise, rejectPromise) => {
      const socket = connect(serverInstance.port, '127.0.0.1', () => {
        socket.write(
          'GET /%ff HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n' +
            'GET /index.html HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n',
        );
      });
      let buf = '';
      socket.on('data', (chunk) => {
        buf += chunk.toString();
      });
      socket.on('end', () => resolvePromise(buf));
      socket.on('error', rejectPromise);
    });

    assert.ok(rawData.includes('HTTP/1.1 400 Bad Request'));
    assert.ok(rawData.includes('HTTP/1.1 200 OK'));
    assert.ok(rawData.includes('<h1>Hello Index</h1>'));
    assert.equal(serverInstance.child.exitCode, null);
    assert.equal(serverInstance.child.pid, initialPid);
  });

  // GitHub Pages answers a trailing slash only from a directory index.
  test('serves an extensionless page but not its trailing-slash URL', async () => {
    const page = await sendRawRequest(
      serverInstance.port,
      'GET /clean-page HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n',
    );
    assert.equal(page.status, 200);
    assert.ok(page.body.includes('<h1>Clean Page</h1>'));

    const slash = await sendRawRequest(
      serverInstance.port,
      'GET /clean-page/ HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n',
    );
    assert.equal(slash.status, 404);
  });

  test('client premature disconnect during stream does not terminate server process', async () => {
    await new Promise((resolvePromise) => {
      const socket = connect(serverInstance.port, '127.0.0.1', () => {
        socket.write('GET /large.txt HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n');
      });
      socket.on('data', () => {
        socket.destroy();
        resolvePromise();
      });
      socket.on('error', () => {
        resolvePromise();
      });
    });

    await sleep(100);

    assert.equal(
      serverInstance.child.exitCode,
      null,
      'Server crashed after client premature disconnect',
    );

    const checkRes = await sendRawRequest(
      serverInstance.port,
      'GET / HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n',
    );
    assert.equal(checkRes.status, 200);
    assert.ok(checkRes.body.includes('<h1>Hello Index</h1>'));
  });

  describe('repository base path', () => {
    let mountedServer;
    const basePath = '/Frontier-Model-Doh-Choo-choo';
    const request = (path) =>
      sendRawRequest(
        mountedServer.port,
        `GET ${path} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n`,
      );

    before(async () => {
      mountedServer = await spawnServer(fixtureDir, basePath);
    });

    after(async () => {
      if (mountedServer) await mountedServer.stop();
    });

    test('serves mounted HTML, assets and evidence data from the export', async () => {
      for (const [path, contentType, body] of [
        ['/', '.html', '<h1>Hello Index</h1>'],
        ['/style.css', '.css', 'body { margin: 0; }'],
        ['/app.js', '.js', 'console.log("static");'],
        ['/data.json?revision=current', '.json', '{"bench": true}'],
        ['/sub/nested.html', '.html', '<h1>Nested</h1>'],
      ]) {
        const response = await request(`${basePath}${path}`);
        assert.equal(response.status, 200, path);
        assert.equal(
          response.headers['content-type'],
          CONTENT_TYPES.get(contentType),
        );
        assert.ok(response.body.includes(body), path);
      }
    });
  });
});
