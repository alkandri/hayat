import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { NextRequest } from 'next/server';
import { DEMO_ACCOUNT_NAME, DEMO_ACCOUNT_PIN } from '../../../shared/lib/demoAccount.js';

// Round 5 blocker: "Try Demo" must work against the REAL backend/db (no mock), starting from the
// state the repo ships in (an empty credentials.json), and only with the documented demo PIN.
const tmpDir = path.join(os.tmpdir(), `hayat-review3-demo-${Date.now()}`);
let authPOST, authPUT, db, hashPin, verifyPin;

const req = (method, body, { ip = '10.9.0.1', cookie = '' } = {}) =>
  new NextRequest('http://localhost/api/auth', {
    method,
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
const cookieOf = (res) => res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const demoLogin = (pin, ip) => authPOST(req('POST', { name: DEMO_ACCOUNT_NAME, pin }, { ip }));

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  await fs.mkdir(tmpDir, { recursive: true });
  await fs.writeFile(path.join(tmpDir, 'credentials.json'), '{}'); // as shipped
  ({ POST: authPOST, PUT: authPUT } = await import('../../../../app/api/auth/route.js'));
  db = await import('../../../../backend/db.js');
  ({ hashPin, verifyPinHash: verifyPin } = await import('../../../../app/api/auth/authUtils.js'));
});

describe('Try Demo against the real backend/db', () => {
  it('the button and the server agree on the demo PIN', async () => {
    expect(db.DEMO_PIN ?? db.default?.DEMO_PIN).toBe(DEMO_ACCOUNT_PIN);
    const src = await fs.readFile(path.join(process.cwd(), 'app/AppWrapper.jsx'), 'utf-8');
    expect(src).toMatch(/login\(demoName, DEMO_ACCOUNT_PIN\)/);
    expect(src).not.toMatch(/login\(demoName, ''\)/);
  });

  it('the documented PIN signs in from an empty credentials.json (200, demo-user)', async () => {
    const res = await demoLogin(DEMO_ACCOUNT_PIN, '10.9.1.1');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.id).toBe('demo-user');
  });

  it('no PIN and a wrong PIN are refused (401)', async () => {
    const empty = await demoLogin('', '10.9.1.2');
    expect(empty.status).toBe(401);
    expect((await empty.json()).code).toBe('pinRequired');
    const wrong = await demoLogin('0000', '10.9.1.3');
    expect(wrong.status).toBe(401);
    expect((await wrong.json()).code).toBe('invalidCredentials');
    const noPinField = await authPOST(req('POST', { name: DEMO_ACCOUNT_NAME }, { ip: '10.9.1.4' }));
    expect(noPinField.status).toBe(401);
    // A numeric PIN is not coerced: the route only accepts a string of 4-6 digits.
    const numericPin = await authPOST(req('POST', { name: DEMO_ACCOUNT_NAME, pin: Number(DEMO_ACCOUNT_PIN) }, { ip: '10.9.1.5' }));
    expect(numericPin.status).toBe(401);
    expect((await numericPin.json()).code).toBe('pinRequired');
  });

  it('a stored demo credential that is not the documented PIN is repaired, not trusted', async () => {
    const stale = await hashPin('9999');
    await fs.writeFile(path.join(tmpDir, 'credentials.json'), JSON.stringify({ user: stale, 'demo-user': stale }));
    expect((await demoLogin('9999', '10.9.2.1')).status).toBe(401);
    expect((await demoLogin(DEMO_ACCOUNT_PIN, '10.9.2.2')).status).toBe(200);
  });

  it('a demo visitor cannot change the shared PIN or rename the demo account', async () => {
    const login = await demoLogin(DEMO_ACCOUNT_PIN, '10.9.3.1');
    const cookie = cookieOf(login);
    const change = await authPUT(
      req('PUT', { name: DEMO_ACCOUNT_NAME, newPin: '5555', currentPin: DEMO_ACCOUNT_PIN }, { ip: '10.9.3.2', cookie }),
    );
    expect(change.status).toBe(403);
    expect((await change.json()).code).toBe('demoPinFixed');
    const rename = await authPUT(req('PUT', { oldName: DEMO_ACCOUNT_NAME, newName: 'Taken Over' }, { ip: '10.9.3.3', cookie }));
    expect(rename.status).toBe(403);
    expect((await demoLogin('5555', '10.9.3.4')).status).toBe(401);
    expect((await demoLogin(DEMO_ACCOUNT_PIN, '10.9.3.5')).status).toBe(200);
  });

  it('registering a normal account still works next to the seeded demo credential', async () => {
    const reg = await authPOST(req('POST', { name: 'Normal Person', pin: '4829', isRegister: true }, { ip: '10.9.4.1' }));
    expect(reg.status).toBeLessThan(300);
    const creds = JSON.parse(await fs.readFile(path.join(tmpDir, 'credentials.json'), 'utf-8'));
    expect(Object.keys(creds)).toEqual(expect.arrayContaining(['user', 'demo-user', 'normal person']));
    expect((await demoLogin(DEMO_ACCOUNT_PIN, '10.9.4.2')).status).toBe(200);
  });
});

describe('demo credential costs no key derivation and survives cold starts', () => {
  it('the precomputed demo hash verifies with the demo PIN and nothing else', async () => {
    const hash = db.DEMO_PIN_HASH ?? db.default?.DEMO_PIN_HASH;
    expect(await verifyPin(DEMO_ACCOUNT_PIN, hash)).toBe(true);
    for (const other of ['0000', '9999', '12345', '']) expect(await verifyPin(other, hash)).toBe(false);
  });

  it('a fresh module instance (cold start) sees the same demo credential and still signs in', async () => {
    const before = (await db.getCredentials()).user;
    vi.resetModules();
    const freshDb = await import('../../../../backend/db.js');
    const { POST: freshPOST } = await import('../../../../app/api/auth/route.js');
    const after = (await freshDb.getCredentials()).user;
    expect(after).toBe(before);
    expect(after).toBe(freshDb.DEMO_PIN_HASH ?? freshDb.default?.DEMO_PIN_HASH);
    const res = await freshPOST(req('POST', { name: DEMO_ACCOUNT_NAME, pin: DEMO_ACCOUNT_PIN }, { ip: '10.9.6.1' }));
    expect(res.status).toBe(200);
  });
});

describe('server messages follow the UI language cookie', () => {
  const withLang = (lang, header) =>
    new NextRequest('http://localhost/api/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '10.9.5.1',
        'accept-language': header,
        cookie: `finance_app_lang=${lang}`,
      },
      body: JSON.stringify({ name: DEMO_ACCOUNT_NAME, pin: '' }),
    });

  it('an English UI gets English even when the browser prefers Arabic', async () => {
    const res = await authPOST(withLang('en', 'ar-KW,ar;q=0.9'));
    expect((await res.json()).error).toMatch(/PIN/);
  });

  it('an Arabic UI gets Arabic even when the browser prefers English', async () => {
    const res = await authPOST(withLang('ar', 'en-US,en;q=0.9'));
    expect((await res.json()).error).toMatch(/الرمز السري/);
  });
});
