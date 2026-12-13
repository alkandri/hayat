import { describe, it, expect, beforeEach, afterEach, vi, chai } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { makeServerShim } from '../../../test-helpers/serverShim.js';

// Batch 2, server side. 2.2 / M-06: one weak-PIN rule on every set-PIN path, with the reason.
// 2.3 / M-09: the lockout message states the real wait, and the 429 carries Retry-After.
chai.config.truncateThreshold = 0;
let shim;
const json = { 'Content-Type': 'application/json' };
const post = (body, opts = {}) => shim.fetchShim('/api/auth', { method: 'POST', headers: { ...json, ...(opts.headers || {}) }, body: JSON.stringify(body), ip: opts.ip });
const register = (name, pin, opts) => post({ name, email: `${name.replace(/\s+/g, '.').toLowerCase()}@example.com`, pin, isRegister: true }, opts);
const EN = { headers: { cookie: 'finance_app_lang=en' } };
const AR = { headers: { cookie: 'finance_app_lang=ar' } };

beforeEach(async () => {
  vi.resetModules();
  shim = await makeServerShim(fs.mkdtempSync(path.join(os.tmpdir(), 'b2-srv-')));
});
afterEach(() => { vi.useRealTimers(); });

describe('2.2 weak PINs are refused by the server (M-06)', () => {
  for (const pin of ['1111', '1234', '4321', '123456', '0000']) {
    it(`registration with ${pin} is refused with pinTooWeak and a reason`, async () => {
      const res = await register(`Weak ${pin}`, pin, EN);
      const body = await res.json();
      expect({ status: res.status, code: body.code, hasReason: typeof body.reason === 'string' && body.reason.length > 0 }).toEqual({ status: 400, code: 'pinTooWeak', hasReason: true });
    });
  }

  it('4827 is accepted', async () => {
    const res = await register('Strong Pin', '4827', EN);
    expect(res.status).toBe(200);
  });

  it('changing to a weak PIN is refused the same way, and the old PIN still works', async () => {
    expect((await register('Changer Two', '4827', EN)).status).toBe(200); // signs in (cookie jar)
    const res = await shim.fetchShim('/api/auth', { method: 'PUT', headers: { ...json, ...EN.headers }, body: JSON.stringify({ name: 'Changer Two', newPin: '2222', currentPin: '4827' }) });
    const body = await res.json();
    expect({ status: res.status, code: body.code }).toEqual({ status: 400, code: 'pinTooWeak' });
    shim.jar.clear();
    expect((await post({ name: 'Changer Two', pin: '4827' })).status).toBe(200);
  });

  it('the reason is in the message, in both languages', async () => {
    const en = await (await register('Seq En', '1234', EN)).json();
    const ar = await (await register('Seq Ar', '1234', AR)).json();
    expect(en.error).toMatch(/1234|in a row|sequence/i);
    expect(ar.error).toMatch(/متتالي/);
  });
});

describe('2.3 lockout: real wait in the message, Retry-After on the 429 (M-09)', () => {
  const lockOut = async (name) => {
    for (let i = 0; i < 10; i++) expect((await post({ name, pin: '5938' })).status).toBe(401);
  };

  it('Retry-After matches the remaining lock, and shrinks as time passes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T10:00:00Z'));
    expect((await register('Locked One', '4827')).status).toBe(200);
    shim.jar.clear();
    await lockOut('Locked One');
    const first = await post({ name: 'Locked One', pin: '4827' });
    const firstBody = await first.json();
    expect({ status: first.status, retryAfter: first.headers.get('retry-after'), bodyRetryAfter: firstBody.retryAfter }).toEqual({ status: 429, retryAfter: '900', bodyRetryAfter: 900 });
    vi.setSystemTime(new Date('2026-12-13T10:05:00Z'));
    const later = await post({ name: 'Locked One', pin: '4827' });
    expect({ status: later.status, retryAfter: later.headers.get('retry-after') }).toEqual({ status: 429, retryAfter: '600' });
  });

  it('the message states the wait in English and in Arabic', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T11:00:00Z'));
    expect((await register('Locked Two', '4827')).status).toBe(200);
    shim.jar.clear();
    await lockOut('Locked Two');
    const en = await (await post({ name: 'Locked Two', pin: '4827' }, EN)).json();
    const ar = await (await post({ name: 'Locked Two', pin: '4827' }, AR)).json();
    expect(en.error).toMatch(/15 minutes/);
    expect(ar.error).toMatch(/15 دقيقة/);
  });

  it('the per-address limiter also says when to retry (Retry-After within its 10 s window)', async () => {
    let res;
    for (let i = 0; i < 21; i++) res = await post({ name: 'Nobody Here', pin: '5938' }, { ip: '10.99.0.1' });
    const ra = Number(res.headers.get('retry-after'));
    expect({ status: res.status, retryAfterInWindow: ra >= 1 && ra <= 10 }).toEqual({ status: 429, retryAfterInWindow: true });
  });
});
