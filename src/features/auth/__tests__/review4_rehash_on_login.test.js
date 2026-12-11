import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { NextRequest } from 'next/server';

// Round 8: a legacy plaintext or unsalted SHA-256 credential is upgraded to PBKDF2 on the first
// successful sign-in (reviewer's invariants a-d), and a corrupted credential is a 401, never a 500.
const tmpDir = path.join(os.tmpdir(), `hayat-rehash-${Date.now()}`);
const CREDS = path.join(tmpDir, 'credentials.json');
const USERS = path.join(tmpDir, 'users.json');
let authPOST, authGET, verifyPinHash;
let ipSeq = 0;

const rec = (name, id) => ({ id, name, email: '', role: 'user', status: 'active', created_at: '2026-01-01T00:00:00.000Z' });
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const login = (name, pin) =>
  authPOST(
    new NextRequest('http://localhost/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.8.${++ipSeq}.1` },
      body: JSON.stringify({ name, pin }),
    }),
  );
const readCreds = async () => JSON.parse(await fs.readFile(CREDS, 'utf-8'));
const seed = async (users, creds) => {
  await fs.writeFile(USERS, JSON.stringify(users));
  await fs.writeFile(CREDS, JSON.stringify(creds));
};
const cookieOf = (res) => res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  await fs.mkdir(tmpDir, { recursive: true });
  ({ POST: authPOST, GET: authGET } = await import('../../../../app/api/auth/route.js'));
  ({ verifyPinHash } = await import('../../../../app/api/auth/authUtils.js'));
});

describe('rehash on successful login', () => {
  for (const [label, stored] of [
    ['plaintext', '4829'],
    ['bare SHA-256', sha('4829')],
  ]) {
    it(`${label}: (a) rewritten to PBKDF2 that verifies, (b) 200 with a working session, (c) second login works`, async () => {
      await seed({ legacy: rec('legacy', 'legacy-id'), 'legacy-id': rec('legacy', 'legacy-id') }, { legacy: stored, 'legacy-id': stored });
      const first = await login('legacy', '4829');
      expect(first.status).toBe(200);
      const body = await first.json();
      const creds = await readCreds();
      for (const k of ['legacy', 'legacy-id']) {
        expect(creds[k].startsWith('pbkdf2:')).toBe(true);
        expect(await verifyPinHash('4829', creds[k])).toBe(true);
        expect(await verifyPinHash('4830', creds[k])).toBe(false);
      }
      expect(JSON.stringify(creds)).not.toContain('"4829"');
      expect(body.keySalt).toBe(creds.legacy.split(':')[1]);
      const me = await authGET(new NextRequest('http://localhost/api/auth', { headers: { cookie: cookieOf(first) } }));
      expect((await me.json()).success).toBe(true);
      const second = await login('legacy', '4829');
      expect(second.status).toBe(200);
      expect((await readCreds()).legacy).toBe(creds.legacy);
    });
  }

  it('(d) a failed login never rewrites', async () => {
    await seed({ legacy: rec('legacy', 'legacy-id'), 'legacy-id': rec('legacy', 'legacy-id') }, { legacy: '4829', 'legacy-id': '4829' });
    expect((await login('legacy', '4830')).status).toBe(401);
    expect((await login('legacy', '')).status).toBe(401);
    const creds = await readCreds();
    expect(creds.legacy).toBe('4829');
    expect(creds['legacy-id']).toBe('4829');
  });

  it('an existing PBKDF2 record is not rewritten', async () => {
    const { hashPin } = await import('../../../../app/api/auth/authUtils.js');
    const h = await hashPin('4829');
    await seed({ modern: rec('modern', 'modern-id'), 'modern-id': rec('modern', 'modern-id') }, { modern: h, 'modern-id': h });
    expect((await login('modern', '4829')).status).toBe(200);
    expect((await readCreds()).modern).toBe(h);
  });

  it('the legacy PIN-less marker (0000) is left for the e-mailed migration, not rehashed', async () => {
    await seed({ old: rec('old', 'old-id'), 'old-id': rec('old', 'old-id') }, { old: '0000', 'old-id': '0000' });
    expect((await login('old', '0000')).status).toBe(403);
    expect((await readCreds()).old).toBe('0000');
  });
});

describe('a corrupted stored credential is a 401, not a 500', () => {
  for (const value of [1234, { a: 1 }, ['x'], true]) {
    it(`stored ${JSON.stringify(value)}`, async () => {
      await seed({ broken: rec('broken', 'broken-id'), 'broken-id': rec('broken', 'broken-id') }, { broken: value, 'broken-id': value });
      const res = await login('broken', '1234');
      expect(res.status).toBe(401);
      expect((await res.json()).code).toBe('invalidCredentials');
    });
  }
});
