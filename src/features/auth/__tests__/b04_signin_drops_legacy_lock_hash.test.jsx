/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { makeServerShim } from '../../../test-helpers/serverShim.js';

// B-04(b): the legacy screen-lock hash (pinHash/pinSalt in hayat_lock_prefs:<email>) was dropped only
// on a successful unlock. Signing in drops it too, keeping the user's other lock preferences.
const EMAIL = 'legacy.lock@example.com';
const KEY = `hayat_lock_prefs:${EMAIL}`;
let shim;

beforeEach(async () => {
  localStorage.clear(); sessionStorage.clear(); vi.resetModules();
  shim = await makeServerShim(fs.mkdtempSync(path.join(os.tmpdir(), 'b04-')));
  global.fetch = shim.fetchShim;
  await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Legacy Lock', email: EMAIL, pin: '4827', isRegister: true }) });
  shim.jar.clear();
  localStorage.setItem(KEY, JSON.stringify({ enabled: true, autoLockMinutes: 15, pinHash: 'legacy-verification-hash', pinSalt: 'legacy-salt' }));
});

describe('B-04(b) sign-in drops the legacy local lock hash', () => {
  it('after sign-in the prefs keep enabled/autoLockMinutes and lose pinHash/pinSalt', async () => {
    const { useAuthStore } = await import('@/features/auth/store/useAuthStore');
    await useAuthStore.getState().login('Legacy Lock', '4827');
    expect(JSON.parse(localStorage.getItem(KEY))).toEqual({ enabled: true, autoLockMinutes: 15 });
  });

  it('a failed sign-in leaves the prefs untouched', async () => {
    const { useAuthStore } = await import('@/features/auth/store/useAuthStore');
    await useAuthStore.getState().login('Legacy Lock', '5938').catch(() => {});
    expect(JSON.parse(localStorage.getItem(KEY)).pinHash).toBe('legacy-verification-hash');
  });
});
