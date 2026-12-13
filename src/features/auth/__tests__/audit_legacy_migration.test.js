import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { NextRequest } from 'next/server';

const tmpDir = path.join(os.tmpdir(), `hayat-migrate-${Date.now()}`);
let authPOST, authGET, healthGET, setRecoveryMailer;
const outbox = [];

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  await fs.mkdir(tmpDir, { recursive: true });
  ({ POST: authPOST, GET: authGET } = await import('../../../../app/api/auth/route.js'));
  ({ GET: healthGET } = await import('../../../../app/api/health/route.js'));
  ({ setRecoveryMailer } = await import('../../../../app/api/_lib/recovery.js'));
  // Capture the one-time code instead of sending e-mail.
  setRecoveryMailer(async (msg) => {
    outbox.push(msg);
    return true;
  });
});

const lastCode = () => outbox[outbox.length - 1]?.code;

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
    const reg = await authPOST(post({ name, email, pin: '4826', isRegister: true }));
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
    // The registered address is personal data: it is not hinted to whoever types the name.
    expect(body.emailHint).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/@example\.com/);
  });

  it('knowing the registered e-mail is NOT enough: migration needs the e-mailed code', async () => {
    const res = await authPOST(post({ action: 'migrate', name, pin: '4829', recoveryEmail: email }));
    console.log('migrate with e-mail but no code:', res.status);
    expect(res.status).toBe(401);
  });

  it('asking for a code with the wrong e-mail sends nothing but answers the same way', async () => {
    const before = outbox.length;
    const res = await authPOST(post({ action: 'recovery-start', name, email: 'wrong@example.com' }));
    expect(res.status).toBe(202);
    expect(outbox.length).toBe(before);
  });

  it('rejects a weak PIN during migration', async () => {
    await authPOST(post({ action: 'recovery-start', name, email }));
    const res = await authPOST(post({ action: 'migrate', name, pin: '0000', recoveryCode: lastCode() }));
    expect(res.status).toBe(400);
    const res2 = await authPOST(post({ action: 'migrate', name, pin: '12', recoveryCode: lastCode() }));
    expect(res2.status).toBe(400);
  });

  it('sets the PIN, returns a working session, and the new PIN signs in afterwards', async () => {
    const start = await authPOST(post({ action: 'recovery-start', name, email }));
    expect(start.status).toBe(202);
    expect(outbox[outbox.length - 1].to).toBe(email);
    const res = await authPOST(post({ action: 'migrate', name, pin: '4829', recoveryCode: lastCode() }));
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
    const start = await authPOST(post({ action: 'recovery-start', name: 'Nobody Here', email }));
    expect(start.status).toBe(202);
    const res = await authPOST(post({ action: 'migrate', name: 'Nobody Here', pin: '4829', recoveryCode: '123456' }));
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
