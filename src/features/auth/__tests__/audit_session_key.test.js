/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { api, hashPin, verifyPin } from '@/shared/api/api';

const pin = '4829';

function mockFetchSequence(handlers) {
  let i = 0;
  global.fetch = vi.fn(async (url, opts = {}) => {
    const handler = handlers[Math.min(i, handlers.length - 1)];
    i += 1;
    return handler(String(url), opts);
  });
}

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

describe('REVIEW: client-side session key after a successful login', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('login() derives a session key from salt, then getSession() must NOT lose it', async () => {
    // Server returns the salt for this account, as the real /api/auth does today.
    mockFetchSequence([
      // POST /api/auth  (login)
      () => jsonResponse({ success: true, name: 'Tariq QA', role: 'user', id: '11111111-2222-3333-4444-555555555555', email: 't@example.com', salt: 'aabbccddeeff00112233445566778899' }),
      // GET /api/auth  (getSession right after)
      () => jsonResponse({ success: true, name: 'Tariq QA', role: 'user', id: '11111111-2222-3333-4444-555555555555', email: 't@example.com', salt: 'aabbccddeeff00112233445566778899' }),
      // POST /api/auth (verifyPin attempt)
      () => jsonResponse({ success: true, name: 'Tariq QA', role: 'user', id: '11111111-2222-3333-4444-555555555555', salt: 'aabbccddeeff00112233445566778899' }),
    ]);

    const user = await api.login('Tariq QA', pin);
    expect(user.salt).toBe('aabbccddeeff00112233445566778899');

    const expectedKey = await hashPin(pin, user.salt); // the key the app *should* hold

    const session = await api.getSession();
    expect(session).toBeTruthy();

    const verifyResult = await verifyPin(pin, null, 'Tariq QA', user.id);
    expect(verifyResult.matches).toBe(true);

    // Inspect the key the client actually ended up holding.
    const { getSessionKey } = await import('@/shared/api/api');
    const actualKey = typeof getSessionKey === 'function' ? getSessionKey() : null;
    console.log('EXPECTED session key =', expectedKey.slice(0, 24) + '…');
    console.log('ACTUAL   session key =', actualKey ? actualKey.slice(0, 24) + '…' : actualKey);
    expect(actualKey).toBe(expectedKey);
  });
});
