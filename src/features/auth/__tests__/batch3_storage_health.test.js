import { describe, it, expect, beforeEach, afterEach, vi, chai } from 'vitest';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { NextRequest } from 'next/server';

// Batch 3: /api/health reports storage "ok" only after a real, time-bounded read of the credentials
// key; a store that cannot be read makes sign-in answer 503 storageUnavailable, never 500.
// The "store" here is a local stand-in for the Upstash REST endpoint (POST <url> or <url>/pipeline with
// JSON commands, answered with {"result": ...}), or a closed port.
chai.config.truncateThreshold = 0;
const STORE_VARS = ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN'];
let server = null;
let seen = [];

const startStore = (mode) =>
  new Promise((resolve) => {
    seen = [];
    server = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        seen.push(body);
        if (mode === 'hang') return; // accepts the connection, never answers
        res.writeHead(200, { 'Content-Type': 'application/json' });
        // The client auto-pipelines: POST /pipeline with [[cmd...], ...] expects one {result} per command.
        const commands = req.url.startsWith('/pipeline') ? JSON.parse(body || '[]') : null;
        res.end(JSON.stringify(commands ? commands.map(() => ({ result: null })) : { result: null }));
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
const closedPortUrl = async () => {
  const s = http.createServer();
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const { port } = s.address();
  await new Promise((r) => s.close(r));
  return `http://127.0.0.1:${port}`;
};
const useStore = (url) => {
  process.env.UPSTASH_REDIS_REST_URL = url;
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token-not-a-secret';
};
const health = async () => {
  const { GET } = await import('../../../../app/api/health/route.js');
  const t = Date.now();
  const body = await (await GET()).json();
  return { body, ms: Date.now() - t };
};
const signIn = async (name, pin) => {
  const { POST } = await import('../../../../app/api/auth/route.js');
  const res = await POST(new NextRequest('http://localhost/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.55.0.1' },
    body: JSON.stringify({ name, pin }),
  }));
  return { status: res.status, code: (await res.json()).code };
};

beforeEach(() => {
  vi.resetModules();
  for (const v of STORE_VARS) delete process.env[v];
  process.env.HAYAT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'b3-store-'));
  // A valid session secret, so `status` reflects the storage check alone.
  process.env.SESSION_SECRET = 'batch3-test-session-secret-0123456789';
});
afterEach(async () => {
  for (const v of STORE_VARS) delete process.env[v];
  delete process.env.SESSION_SECRET;
  if (server) {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
    server = null;
  }
});

describe('3 /api/health: storage is "ok" only after a real read', () => {
  it('unreachable store (connection refused) -> storage "unreachable", status "degraded"', async () => {
    useStore(await closedPortUrl());
    const { body } = await health();
    expect({ storage: body.checks.storage, status: body.status }).toEqual({ storage: 'unreachable', status: 'degraded' });
  }, 20_000);

  it('a store that accepts but never answers -> "unreachable" within the short timeout', async () => {
    useStore(await startStore('hang'));
    const { body, ms } = await health();
    expect({ storage: body.checks.storage, status: body.status, answeredWithin4s: ms < 4000 }).toEqual({ storage: 'unreachable', status: 'degraded', answeredWithin4s: true });
  }, 20_000);

  it('reachable store -> "ok", and the check really read the credentials key', async () => {
    useStore(await startStore('ok'));
    const { body } = await health();
    expect({ storage: body.checks.storage, status: body.status }).toEqual({ storage: 'ok', status: 'ok' });
    expect(seen.some((b) => b.includes('hayat:credentials')), 'a read of hayat:credentials reached the store').toBe(true);
  }, 20_000);
});

describe('3 sign-in against an unreachable store -> 503 storageUnavailable', () => {
  it('demo sign-in', async () => {
    useStore(await closedPortUrl());
    expect(await signIn('user', '1234')).toEqual({ status: 503, code: 'storageUnavailable' });
  }, 40_000);

  it('regular sign-in', async () => {
    useStore(await closedPortUrl());
    expect(await signIn('Store Down Person', '4827')).toEqual({ status: 503, code: 'storageUnavailable' });
  }, 40_000);
});
