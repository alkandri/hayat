import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { NextRequest } from 'next/server';

// Follow-up review: account takeover through "proof by known e-mail", per-account brute force,
// and the session-cookie lifetime.
const tmpDir = path.join(os.tmpdir(), `hayat-review2-${Date.now()}`);
let authPOST, authPUT, authGET, setRecoveryMailer;
const outbox = [];

const req = (method, body, { ip = '10.0.0.1', cookie = '' } = {}) =>
  new NextRequest('http://localhost/api/auth', {
    method,
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
const cookieOf = (res) => res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const lastCode = () => outbox[outbox.length - 1]?.code;

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.RESEND_API_KEY;
  await fs.mkdir(tmpDir, { recursive: true });
  ({ POST: authPOST, PUT: authPUT, GET: authGET } = await import('../../../../app/api/auth/route.js'));
  ({ setRecoveryMailer } = await import('../../../../app/api/_lib/recovery.js'));
});

afterAll(() => setRecoveryMailer(null));

describe('PIN recovery requires proof of inbox, not knowledge of the address', () => {
  it('is honestly unavailable (503) when no e-mail delivery is configured', async () => {
    setRecoveryMailer(null);
    await authPOST(req('POST', { name: 'Recover Me', email: 'recover.me@example.com', pin: '4829', isRegister: true }));
    const res = await authPOST(req('POST', { action: 'recovery-start', name: 'Recover Me', email: 'recover.me@example.com' }, { ip: '10.1.0.1' }));
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe('recoveryUnavailable');
  });

  it('a logged-out reset with name + e-mail but no code is refused (was 200 = takeover)', async () => {
    setRecoveryMailer(async (m) => { outbox.push(m); return true; });
    const reset = await authPUT(req('PUT', { name: 'Recover Me', newPin: '1357', recoveryEmail: 'recover.me@example.com' }, { ip: '10.1.0.2' }));
    expect(reset.status).toBe(401);
    const attacker = await authPOST(req('POST', { name: 'Recover Me', pin: '1357' }, { ip: '10.1.0.3' }));
    expect(attacker.status).toBe(401);
  });

  it('the e-mailed code resets the PIN exactly once', async () => {
    const start = await authPOST(req('POST', { action: 'recovery-start', name: 'Recover Me', email: 'recover.me@example.com' }, { ip: '10.1.0.4' }));
    expect(start.status).toBe(202);
    const code = lastCode();
    expect(code).toMatch(/^[0-9]{6}$/);
    const ok = await authPUT(req('PUT', { name: 'Recover Me', newPin: '2468', recoveryCode: code }, { ip: '10.1.0.5' }));
    expect(ok.status).toBe(200);
    const replay = await authPUT(req('PUT', { name: 'Recover Me', newPin: '9753', recoveryCode: code }, { ip: '10.1.0.6' }));
    expect(replay.status).toBe(401);
    const login = await authPOST(req('POST', { name: 'Recover Me', pin: '2468' }, { ip: '10.1.0.7' }));
    expect(login.status).toBe(200);
  });

  it('a code survives only 5 wrong guesses', async () => {
    await authPOST(req('POST', { action: 'recovery-start', name: 'Recover Me', email: 'recover.me@example.com' }, { ip: '10.1.1.1' }));
    const code = lastCode();
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      const r = await authPUT(req('PUT', { name: 'Recover Me', newPin: '8642', recoveryCode: wrong }, { ip: `10.1.2.${i + 1}` }));
      expect(r.status).toBe(401);
    }
    const late = await authPUT(req('PUT', { name: 'Recover Me', newPin: '8642', recoveryCode: code }, { ip: '10.1.3.1' }));
    expect(late.status).toBe(401);
  });

  it('a signed-in owner can change the PIN with the e-mailed code instead of the current PIN', async () => {
    const login = await authPOST(req('POST', { name: 'Recover Me', pin: '2468' }, { ip: '10.1.4.1' }));
    expect(login.status).toBe(200);
    await authPOST(req('POST', { action: 'recovery-start', name: 'Recover Me' }, { ip: '10.1.4.2' }));
    const change = await authPUT(req('PUT', { name: 'Recover Me', newPin: '1593', recoveryCode: lastCode() }, { ip: '10.1.4.3', cookie: cookieOf(login) }));
    expect(change.status).toBe(200);
  });
});

describe('per-account lockout', () => {
  it('10 wrong PINs from 10 different addresses lock the account; the right PIN is refused while locked', async () => {
    await authPOST(req('POST', { name: 'Lock Target', email: 'lock@example.com', pin: '4829', isRegister: true }, { ip: '10.2.0.1' }));
    const statuses = [];
    for (let i = 0; i < 12; i++) {
      statuses.push((await authPOST(req('POST', { name: 'Lock Target', pin: String(3000 + i) }, { ip: `10.3.0.${i + 1}` }))).status);
    }
    expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
    expect(statuses.slice(10)).toEqual([429, 429]);
    const right = await authPOST(req('POST', { name: 'Lock Target', pin: '4829' }, { ip: '10.3.1.1' }));
    expect(right.status).toBe(429);
  });

  it('a different account is not affected by another account being locked', async () => {
    await authPOST(req('POST', { name: 'Other Account', email: 'other@example.com', pin: '4829', isRegister: true }, { ip: '10.4.0.1' }));
    const ok = await authPOST(req('POST', { name: 'Other Account', pin: '4829' }, { ip: '10.4.0.2' }));
    expect(ok.status).toBe(200);
  });
});

describe('session cookie', () => {
  it('is a browser-session cookie (no Max-Age / Expires); the signed value still expires server-side', async () => {
    const reg = await authPOST(req('POST', { name: 'Cookie Person', email: 'cookie@example.com', pin: '4829', isRegister: true }, { ip: '10.5.0.1' }));
    for (const c of reg.headers.getSetCookie()) {
      expect(c).not.toMatch(/max-age|expires/i);
    }
    const sig = reg.headers.getSetCookie().find((c) => c.startsWith('finance_session_sig='));
    const exp = Number(decodeURIComponent(sig.split('=')[1].split(';')[0]).split('.')[0]);
    expect(exp - Date.now()).toBeLessThanOrEqual(12 * 60 * 60 * 1000);
    const me = await authGET(new NextRequest('http://localhost/api/auth', { headers: { cookie: cookieOf(reg) } }));
    expect((await me.json()).success).toBe(true);
  });
});
