import { it, expect, beforeAll } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { NextRequest } from 'next/server';

const tmpDir = path.join(os.tmpdir(), `hayat-cookie-${Date.now()}`);
let authPOST, authGET;

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  await fs.mkdir(tmpDir, { recursive: true });
  ({ POST: authPOST, GET: authGET } = await import('../../../../app/api/auth/route.js'));
});

function cookieHeaderFrom(res) {
  const setCookies = res.headers.getSetCookie();
  // Take the value exactly as the browser will send it back.
  return setCookies.map((c) => c.split(';')[0]).join('; ');
}

async function roundTrip(name) {
  const reg = await authPOST(
    new NextRequest('http://localhost/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email: `${name.replace(/\W+/g, '.')}@example.com`, pin: '4829', isRegister: true }),
    })
  );
  const rawCookie = cookieHeaderFrom(reg);
  const getRes = await authGET(new NextRequest('http://localhost/api/auth', { method: 'GET', headers: { cookie: rawCookie } }));
  const body = await getRes.json();
  return { regStatus: reg.status, rawCookie, sessionStatus: getRes.status, body };
}

it('session survives a browser-style round trip for a two-word name', async () => {
  const out = await roundTrip('Tariq Al-Mansoor');
  console.log('raw cookie:', out.rawCookie);
  console.log('GET /api/auth after register:', out.sessionStatus, JSON.stringify(out.body));
  expect(out.body.success).toBe(true);
  expect(out.body.name).toBe('Tariq Al-Mansoor');
});

it('session survives a name containing a percent sign', async () => {
  const out = await roundTrip('Ali 50% Off');
  console.log('raw cookie:', out.rawCookie);
  console.log('GET /api/auth after register:', out.sessionStatus, JSON.stringify(out.body));
  expect(out.body.name).toBe('Ali 50% Off');
});
