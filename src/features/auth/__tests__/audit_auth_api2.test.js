import { describe, it, expect, beforeAll } from 'vitest';
import { NextRequest } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const tmpDir = path.join(os.tmpdir(), `hayat-review2-${Date.now()}`);

const post = (url, body, headers = {}) =>
  new NextRequest(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const put = (url, body, headers = {}) =>
  new NextRequest(url, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const get = (url, headers = {}) => new NextRequest(url, { method: 'GET', headers });

let authPOST, authPUT, supportPOST, dataGET;

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  await fs.mkdir(tmpDir, { recursive: true });
  ({ POST: authPOST, PUT: authPUT } = await import('../../../../app/api/auth/route.js'));
  ({ POST: supportPOST } = await import('../../../../app/api/support/route.js'));
  ({ GET: dataGET } = await import('../../../../app/api/user/data/route.js'));
});

function cookiesOf(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  return list.map((c) => c.split(';')[0]).join('; ');
}

describe('REVIEW D2: support ticket with a realistic message', () => {
  it('stores the ticket to disk when not on Vercel (no Redis) and returns 201', async () => {
    const res = await supportPOST(
      post('http://localhost/api/support', {
        name: 'Review User',
        email: 'rev@example.com',
        category: 'technical',
        subject: 'Bug',
        message: 'The portfolio journal shows a stale price for my holding.',
      })
    );
    const body = await res.json();
    console.log('support status (file store available):', res.status, JSON.stringify(body));
    expect(res.status).toBe(201);
    const tickets = JSON.parse(await fs.readFile(path.join(tmpDir, 'tickets.json'), 'utf8').catch(() => '[]'));
    console.log('tickets persisted on server:', tickets.length);
    expect(tickets.length).toBeGreaterThan(0);
  });
});

describe('REVIEW F: PIN change without knowing the current PIN', () => {
  it('PUT /api/auth accepts a new PIN with no currentPin', async () => {
    const reg = await authPOST(post('http://localhost/api/auth', { name: 'Pin Owner', email: 'p@example.com', pin: '4829', isRegister: true }));
    const cookie = cookiesOf(reg);
    console.log('session cookie set after register:', cookie ? 'yes' : 'no');

    const res = await authPUT(put('http://localhost/api/auth', { name: 'Pin Owner', newPin: '7777' }, { cookie }));
    console.log('PIN change without currentPin status:', res.status, JSON.stringify(await res.json().catch(() => ({}))));
    expect(res.status, 'changing a PIN must require the current PIN').not.toBe(200);
  });
});

describe('REVIEW G: the shared demo account must also require its PIN', () => {
  it('POST /api/auth {name:"user"} with no PIN is rejected and grants no session', async () => {
    const res = await authPOST(post('http://localhost/api/auth', { name: 'user' }));
    const cookie = cookiesOf(res);
    console.log('demo login without PIN:', res.status, JSON.stringify(await res.json().catch(() => ({}))));
    expect(res.status).toBe(401);
    const dataRes = await dataGET(get('http://localhost/api/user/data', { cookie, 'x-user-id': 'user' }));
    expect(dataRes.status).toBe(401);
  });
});
