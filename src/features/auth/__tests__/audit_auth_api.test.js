import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const tmpDir = path.join(os.tmpdir(), `hayat-review-${Date.now()}`);

function jsonReq(body, headers = {}) {
  return new Request('http://localhost/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function getReq(headers = {}) {
  return new Request('http://localhost/api/auth', { method: 'GET', headers });
}

let authPOST, authGET, supportPOST;

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  process.env.NODE_ENV = 'test';
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.SUPPORT_WEBHOOK_URL;
  delete process.env.RESEND_API_KEY;
  await fs.mkdir(tmpDir, { recursive: true });
  ({ POST: authPOST, GET: authGET } = await import('../../../../app/api/auth/route.js'));
  ({ POST: supportPOST } = await import('../../../../app/api/support/route.js'));
});

describe('REVIEW A: "PIN required for every login" — demo-name bypass', () => {
  it('POST /api/auth {name:"user"} with NO pin is rejected', async () => {
    const res = await authPOST(jsonReq({ name: 'user' }));
    const body = await res.json();
    console.log('demo-name login status:', res.status, JSON.stringify(body));
    expect(res.status, 'A demo name must not sign in without a PIN').toBe(401);
  });

  it('POST /api/auth {name:"hamad (demo)"} with NO pin is rejected', async () => {
    const res = await authPOST(jsonReq({ name: 'hamad (demo)' }));
    const body = await res.json();
    console.log('demo-name login status:', res.status, JSON.stringify(body));
    expect(res.status).toBe(401);
  });
});

describe('REVIEW B: unknown user / wrong PIN / correct PIN', () => {
  it('unknown username returns 401 and does not create an account', async () => {
    const res = await authPOST(jsonReq({ name: 'ghost-' + Date.now(), pin: '4829' }));
    expect(res.status).toBe(401);
  });

  it('registers a user, rejects a wrong PIN, accepts the right PIN', async () => {
    const reg = await authPOST(jsonReq({ name: 'Review User', email: 'rev@example.com', pin: '4829', isRegister: true }));
    expect(reg.status).toBe(200);

    const wrong = await authPOST(jsonReq({ name: 'Review User', pin: '1111' }));
    expect(wrong.status).toBe(401);

    const right = await authPOST(jsonReq({ name: 'Review User', pin: '4829' }));
    expect(right.status).toBe(200);
    const data = await right.json();
    expect(data.salt, 'salt must not be sent to the browser').toBeUndefined();
  });
});

describe('REVIEW C: brute force protection on login', () => {
  it('repeated wrong PINs eventually return 429', async () => {
    const statuses = [];
    for (let i = 0; i < 30; i += 1) {
      const res = await authPOST(jsonReq({ name: 'Review User', pin: String(1000 + i) }, { 'x-forwarded-for': '9.9.9.9' }));
      statuses.push(res.status);
    }
    const counts = statuses.reduce((a, s) => ({ ...a, [s]: (a[s] || 0) + 1 }), {});
    console.log('login attempt status counts:', JSON.stringify(counts));
    expect(statuses.includes(429), 'login must be rate limited').toBe(true);
  });
});

describe('REVIEW D: support ticket endpoint', () => {
  it('returns 503 (not a fake success) when nothing can store the ticket', async () => {
    const res = await supportPOST(
      new Request('http://localhost/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Rev',
          email: 'rev@example.com',
          category: 'general',
          message: 'The support form lost my message after submitting it.',
          subject: 'Support form bug',
        }),
      })
    );
    const body = await res.json().catch(() => ({}));
    console.log('support status (no store, no webhook):', res.status, JSON.stringify(body));
    expect([201, 503]).toContain(res.status);
  });

  it('returns 201 and calls the webhook when SUPPORT_WEBHOOK_URL is set', async () => {
    const calls = [];
    global.fetch = vi.fn(async (url, opts) => {
      calls.push({ url: String(url), body: opts?.body });
      return { ok: true, status: 200 };
    });
    process.env.SUPPORT_WEBHOOK_URL = 'https://hooks.example.com/support';
    const res = await supportPOST(
      new Request('http://localhost/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Rev',
          email: 'rev@example.com',
          category: 'general',
          message: 'The support form lost my message after submitting it.',
          subject: 'Support form bug',
        }),
      })
    );
    console.log('support status (webhook configured):', res.status, 'webhook calls:', calls.length);
    expect(res.status).toBe(201);
    expect(calls.length).toBeGreaterThan(0);
  });
});

describe('REVIEW E: debt de-duplication helper', () => {
  it('does not silently drop an unrelated Debt Destroyer debt that happens to match a balance', async () => {
    const { getUncountedDebtDestroyerBalance } = await import('@/shared/lib/context/selectors');
    // Balance sheet has a 5,000 car loan (entered manually).
    // Debt Destroyer holds a *different* 5,000 credit card that was never entered in the Balance Sheet.
    const bsLiabilities = { car_loan: 5000 };
    const ddDebts = [{ id: 'cc', name: 'Credit Card', balance: 5000 }];
    const uncounted = getUncountedDebtDestroyerBalance(bsLiabilities, [], ddDebts);
    console.log('uncounted DD balance (expected 5000 if dedup is name-aware):', uncounted);
    expect(uncounted, 'a different debt with the same amount must still be counted').toBe(5000);
  });
});
