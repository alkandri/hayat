import { describe, it, expect, beforeEach, afterEach, vi, chai } from 'vitest';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { NextRequest } from 'next/server';

// B-02: an account-store outage is a 503 storageUnavailable on EVERY method of /api/auth, not only on
// POST sign-in. The store is an Upstash REST URL pointing at a closed local port.
chai.config.truncateThreshold = 0;
const STORE_VARS = ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN'];
let route, session, server = null;

// A stand-in Upstash REST endpoint that serves reads from `data` but refuses every write, so a handler
// gets past its reads and fails while saving.
const startReadOnlyStore = (data) =>
  new Promise((resolve) => {
    server = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const pipeline = req.url.startsWith('/pipeline');
        const cmds = pipeline ? JSON.parse(body || '[]') : [JSON.parse(body || '[]')];
        const out = cmds.map(([cmd, key]) => {
          const c = String(cmd).toLowerCase();
          if (c === 'get') return { result: key in data ? Buffer.from(JSON.stringify(data[key])).toString('base64') : null };
          if (c === 'del' || c === 'incr' || c === 'expire' || c === 'ttl') return { result: 0 };
          return { error: 'ERR simulated write failure' };
        });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(pipeline ? out : out[0]));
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
const call = async (method, body, cookie = '') => {
  const headers = { 'Content-Type': 'application/json', 'x-forwarded-for': '10.66.0.1', ...(cookie ? { cookie } : {}) };
  const res = await route[method](new NextRequest('http://localhost/api/auth', { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }));
  let code;
  try { code = (await res.json()).code; } catch { code = undefined; }
  return { status: res.status, code };
};

beforeEach(async () => {
  vi.resetModules();
  for (const v of STORE_VARS) delete process.env[v];
  process.env.HAYAT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'b02-'));
  process.env.SESSION_SECRET = 'b02-test-session-secret-0123456789';
  process.env.UPSTASH_REDIS_REST_URL = await closedPortUrl();
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token-not-a-secret';
  route = await import('../../../../app/api/auth/route.js');
  ({ buildSessionCookieHeader: session } = await import('../../../../app/api/_lib/session.js'));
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

const OWNER = { name: 'Outage Owner', id: '6f1c2a9e-0b7d-4c3e-9a51-2d8e4f7b6c10' };

describe('B-02 store outage -> 503 storageUnavailable on every /api/auth method', () => {
  it('PUT: a PIN change', async () => {
    const r = await call('PUT', { name: OWNER.name, id: OWNER.id, newPin: '5274', currentPin: '4827' }, session(OWNER));
    expect(r).toEqual({ status: 503, code: 'storageUnavailable' });
  }, 40_000);

  it('PUT: a rename', async () => {
    const r = await call('PUT', { oldName: OWNER.name, newName: 'Outage Owner Renamed' }, session(OWNER));
    expect(r).toEqual({ status: 503, code: 'storageUnavailable' });
  }, 40_000);

  it('GET: the session check', async () => {
    const r = await call('GET', null, session(OWNER));
    expect(r).toEqual({ status: 503, code: 'storageUnavailable' });
  }, 40_000);

  it('PUT: the store fails while SAVING the new PIN (reads work) -> 503, not an escaped rejection', async () => {
    const { hashPin } = await import('../../../../app/api/auth/authUtils.js');
    const hash = await hashPin('4827');
    const rec = { id: OWNER.id, name: OWNER.name, email: 'outage.owner@example.com', role: 'user', status: 'active' };
    process.env.UPSTASH_REDIS_REST_URL = await startReadOnlyStore({
      'hayat:users': { 'outage owner': rec, [OWNER.id]: rec },
      'hayat:credentials': { 'outage owner': hash, [OWNER.id]: hash },
    });
    vi.resetModules();
    route = await import('../../../../app/api/auth/route.js');
    ({ buildSessionCookieHeader: session } = await import('../../../../app/api/_lib/session.js'));
    let r;
    try {
      r = await call('PUT', { name: OWNER.name, id: OWNER.id, newPin: '5274', currentPin: '4827' }, session(OWNER));
    } catch (err) {
      r = { threw: err?.code || err?.name || 'error' };
    }
    expect(r).toEqual({ status: 503, code: 'storageUnavailable' });
  }, 40_000);

  it('POST: sign-in still answers 503 (regression)', async () => {
    const r = await call('POST', { name: OWNER.name, pin: '4827' });
    expect(r).toEqual({ status: 503, code: 'storageUnavailable' });
  }, 40_000);
});
