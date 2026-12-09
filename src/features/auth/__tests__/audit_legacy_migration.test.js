import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { NextRequest } from 'next/server';

const tmpDir = path.join(os.tmpdir(), `hayat-migrate-${Date.now()}`);
let authPOST, authGET, healthGET;

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  await fs.mkdir(tmpDir, { recursive: true });
  ({ POST: authPOST, GET: authGET } = await import('../../../../app/api/auth/route.js'));
  ({ GET: healthGET } = await import('../../../../app/api/health/route.js'));
});

const post = (body, headers = {}) =>
  new NextRequest('http://localhost/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

const cookieOf = (res) => res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

describe('Legacy (PIN-less) accounts can self-migrate', () => {
  const name = 'Legacy User';
  const email = 'legacy@example.com';

  it('seeds a legacy account whose PIN is 0000, then refuses a normal sign-in but offers migration', async () => {
    // Simulate a pre-PIN account: register normally, then delete its credential record, exactly as
    // the old PIN-less signup left it.
    const reg = await authPOST(post({ name, email, pin: '1234', isRegister: true }));
    expect(reg.status).toBe(200);
    const credsPath = path.join(process.env.HAYAT_DATA_DIR, 'credentials.json');
    const creds = JSON.parse(await fs.readFile(credsPath, 'utf8'));
    for (const key of Object.keys(creds)) delete creds[key];
    await fs.writeFile(credsPath, JSON.stringify(creds));

    const res = await authPOST(post({ name, pin: '0000' }));
    const body = await res.json();
    console.log('legacy sign-in:', res.status, JSON.stringify(body));
    expect(res.status).toBe(403);
    expect(body.code).toBe('legacyPin');
    expect(body.migratable).toBe(true);
    expect(body.emailHint).toMatch(/@example\.com$/);
  });

  it('rejects migration with the wrong email', async () => {
    const res = await authPOST(post({ action: 'migrate', name, pin: '4829', recoveryEmail: 'wrong@example.com' }));
    console.log('migrate with wrong email:', res.status);
    expect(res.status).toBe(401);
  });

  it('rejects a weak PIN during migration', async () => {
    const res = await authPOST(post({ action: 'migrate', name, pin: '0000', recoveryEmail: email }));
    expect(res.status).toBe(400);
    const res2 = await authPOST(post({ action: 'migrate', name, pin: '12', recoveryEmail: email }));
    expect(res2.status).toBe(400);
  });

  it('sets the PIN, returns a working session, and the new PIN signs in afterwards', async () => {
    const res = await authPOST(post({ action: 'migrate', name, pin: '4829', recoveryEmail: email }));
    const body = await res.json();
    console.log('migrate:', res.status, JSON.stringify(body).slice(0, 120));
    expect(res.status).toBe(200);
    expect(body.keySalt).toBeTruthy();

    const session = await authGET(
      new NextRequest('http://localhost/api/auth', { method: 'GET', headers: { cookie: cookieOf(res) } })
    );
    expect((await session.json()).name).toBe(name);

    const login = await authPOST(post({ name, pin: '4829' }));
    expect(login.status).toBe(200);
    const oldPin = await authPOST(post({ name, pin: '0000' }));
    expect(oldPin.status).toBe(401);
  });

  it('does not reveal whether an unknown account exists', async () => {
    const res = await authPOST(post({ action: 'migrate', name: 'Nobody Here', pin: '4829', recoveryEmail: email }));
    const body = await res.json();
    console.log('migrate unknown account:', res.status, JSON.stringify(body));
    expect(res.status).toBe(401);
    expect(JSON.stringify(body)).not.toMatch(/not found|غير موجود/i);
  });
});

describe('Health endpoint reports production readiness', () => {
  it('reports degraded when the session secret and storage are not configured', async () => {
    delete process.env.SESSION_SECRET;
    delete process.env.AUTH_SECRET;
    const res = await healthGET();
    const body = await res.json();
    console.log('health:', JSON.stringify(body));
    expect(body.checks).toBeDefined();
    expect(body.checks.sessionSecret).toBe('missing');
    expect(body.status).toBe('degraded');
    expect(JSON.stringify(body)).not.toMatch(/hayat-dev-session-secret/);
  });

  it('reports ok for the session secret once SESSION_SECRET is set', async () => {
    process.env.SESSION_SECRET = 'a-test-secret-that-is-long-enough';
    const body = await (await healthGET()).json();
    expect(body.checks.sessionSecret).toBe('ok');
    expect(body.checks.sessionSecretSource).toBe('env');
  });
});
