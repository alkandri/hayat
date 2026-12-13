/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi, chai } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { makeServerShim } from '../../../test-helpers/serverShim.js';

// Batch 1 / H-02 + M-05: the opt-in screen lock must actually lock, must unlock with the ACCOUNT PIN
// through the server (not a second local hash), and must speak the UI language.
chai.config.truncateThreshold = 0;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const auth = { currentUser: null, isAuthLoading: false, logout: vi.fn() };
vi.mock('@/shared/lib/context/AuthContext', () => ({ useAuth: () => auth }));
const ui = { lang: 'en' };
vi.mock('@/shared/lib/context/LanguageContext', () => ({ useLanguage: () => ({ lang: ui.lang, isEn: ui.lang === 'en' }) }));
vi.mock('@/shared/lib/context/ToastContext', () => ({ useToast: () => ({ addToast: () => {} }) }));

const ACCOUNT_PIN = '4827';
const STALE_LOCAL_PIN = '6150';
let useScreenLock, LockScreenOverlay, pinCrypto, shim, USER, host, root;

const overlay = () => document.querySelector('[role=dialog][aria-modal=true]');
const render = async (el) => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => root.render(el)); };
const settle = async (ms = 30) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const pressDigits = async (digits) => { for (const d of digits) { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => x.textContent.trim() === d); await act(async () => b.click()); } await settle(300); };
const prefsKey = () => `hayat_lock_prefs:${USER.email.toLowerCase()}`;
const storeLegacyPrefs = async (extra = {}) => {
  const { hash, salt } = await pinCrypto.hashPin(STALE_LOCAL_PIN);
  const verification = await pinCrypto.createVerificationHash(hash);
  localStorage.setItem(prefsKey(), JSON.stringify({ enabled: true, autoLockMinutes: 1, pinHash: verification, pinSalt: salt, ...extra }));
};
function Harness() {
  const s = useScreenLock();
  return (<><button data-testid="lock-now" onClick={() => s.lockNow()}>lock now</button><LockScreenOverlay /></>);
}

beforeEach(async () => {
  localStorage.clear(); sessionStorage.clear(); vi.resetModules();
  shim = await makeServerShim(fs.mkdtempSync(path.join(os.tmpdir(), 'b1-lock-')));
  global.fetch = shim.fetchShim;
  const reg = await (await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Lock Tester', email: 'lock.tester@example.com', pin: ACCOUNT_PIN, isRegister: true }) })).json();
  USER = { id: reg.id, name: 'Lock Tester', email: 'lock.tester@example.com', role: 'user', pinLength: 4 };
  ({ useScreenLock } = await import('@/shared/hooks/useScreenLock'));
  ({ LockScreenOverlay } = await import('@/shared/ui/LockScreenOverlay'));
  pinCrypto = await import('@/shared/lib/utils/pinCrypto');
  auth.currentUser = USER; auth.isAuthLoading = false; delete auth.isAuthenticated; ui.lang = 'en';
});
afterEach(async () => { vi.useRealTimers(); if (root) await act(async () => root.unmount()); host?.remove(); root = null; });

describe('1.1 screen lock locks (H-02)', () => {
  it('(a) with the lock enabled and a PIN set, idling past the timeout shows the overlay', async () => {
    await storeLegacyPrefs();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await render(<Harness />);
    expect(overlay(), 'overlay before the timeout').toBeNull();
    await act(async () => { vi.advanceTimersByTime(61_000); });
    expect(overlay(), 'overlay after 61 s idle with a 1-minute auto-lock').not.toBeNull();
  });

  it('(a2) turning the lock on in Settings arms the idle timer at once, with no second PIN to create', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { SecuritySettings } = await import('@/features/settings/SecuritySettings');
    await render(<Harness />); // the app shell (providers) keeps the overlay mounted
    const page = document.createElement('div'); document.body.appendChild(page);
    const pageRoot = createRoot(page);
    await act(async () => pageRoot.render(<SecuritySettings />));
    await act(async () => page.querySelector('[role=switch]').click());
    await act(async () => pageRoot.unmount()); page.remove(); // the user leaves Settings
    await act(async () => { vi.advanceTimersByTime(5 * 60_000 + 1_000); });
    expect(overlay(), 'overlay 5 min after enabling the lock in Settings (default auto-lock 5 min)').not.toBeNull();
  });

  it('(b) lockNow() shows the overlay immediately (also for "Manual only")', async () => {
    await storeLegacyPrefs({ autoLockMinutes: 0 });
    await render(<Harness />);
    await act(async () => document.querySelector('[data-testid=lock-now]').click());
    expect(overlay(), 'overlay right after lockNow()').not.toBeNull();
  });

  it('(b2) a reload while locked stays locked (the session check is still loading at first)', async () => {
    await storeLegacyPrefs();
    await render(<Harness />);
    await act(async () => document.querySelector('[data-testid=lock-now]').click());
    await act(async () => root.unmount()); host.remove();
    auth.isAuthLoading = true; // what a fresh page load looks like
    await render(<Harness />);
    auth.isAuthLoading = false;
    await act(async () => root.render(<Harness />));
    expect(overlay(), 'overlay after the simulated reload').not.toBeNull();
  });

  it('(d) the overlay covers the whole app: fixed, opaque, above every app layer, 3-column keypad', async () => {
    await storeLegacyPrefs({ autoLockMinutes: 0 });
    await render(<Harness />);
    await act(async () => document.querySelector('[data-testid=lock-now]').click());
    const o = overlay();
    expect(o, 'overlay after lockNow()').not.toBeNull();
    const keypad = [...o.querySelectorAll('div')].find((d) => d.querySelectorAll(':scope > button').length >= 10);
    expect({
      position: o.style.position,
      insetZero: ['0', '0px'].includes(o.style.inset),
      aboveAppLayers: Number(o.style.zIndex) > 100000, // the highest z-index the app uses is 100000
      opaqueBackground: o.style.background,
      keypadColumns: keypad?.style.gridTemplateColumns,
    }).toEqual({ position: 'fixed', insetZero: true, aboveAppLayers: true, opaqueBackground: 'var(--bg-primary)', keypadColumns: 'repeat(3, 3.5rem)' });
  });

  it('(c) a guest never sees it', async () => {
    await storeLegacyPrefs();
    auth.currentUser = null;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await render(<Harness />);
    await act(async () => { vi.advanceTimersByTime(20 * 60_000); });
    await act(async () => document.querySelector('[data-testid=lock-now]').click());
    expect(overlay()).toBeNull();
  });
});

describe('1.3 unlock with the account PIN through the server (M-05)', () => {
  // isAuthenticated is set here only so the pre-fix overlay renders at all; the fixed hook ignores it.
  beforeEach(async () => { auth.isAuthenticated = true; sessionStorage.setItem('hayat_lock_state', '1'); await storeLegacyPrefs(); });

  it('a stale local hash alone cannot unlock', async () => {
    await render(<LockScreenOverlay />);
    expect(overlay()).not.toBeNull();
    await pressDigits(STALE_LOCAL_PIN);
    expect(overlay(), 'still locked after entering the PIN that only matches the old local hash').not.toBeNull();
  });

  it('the correct account PIN unlocks, and the legacy local hash is dropped', async () => {
    await render(<LockScreenOverlay />);
    await pressDigits(ACCOUNT_PIN);
    expect(overlay(), 'unlocked with the account PIN').toBeNull();
    const prefs = JSON.parse(localStorage.getItem(prefsKey()));
    expect(Object.keys(prefs).filter((k) => /pinHash|pinSalt/.test(k) && prefs[k])).toEqual([]);
  });

  it('a wrong PIN keeps it locked and counts toward the account lockout', async () => {
    await render(<LockScreenOverlay />);
    await pressDigits('5296');
    expect(overlay()).not.toBeNull();
    // 1 failure from the overlay + 9 at sign-in = 10 -> the account is locked
    for (let i = 0; i < 9; i++) await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: USER.name, pin: String(5300 + i * 7) }) });
    const right = await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: USER.name, pin: ACCOUNT_PIN }) });
    expect(right.status, 'correct PIN after 10 failures (one of them from the lock screen)').toBe(429);
  });

  it('if the server is unreachable, it stays locked and says so', async () => {
    global.fetch = () => Promise.reject(new TypeError('Failed to fetch'));
    await render(<LockScreenOverlay />);
    await pressDigits(ACCOUNT_PIN);
    expect(overlay()).not.toBeNull();
    expect(overlay().textContent).toMatch(/server/i);
  });

  it('the English locale shows English text', async () => {
    await render(<LockScreenOverlay />);
    expect(overlay().getAttribute('dir')).toBe('ltr');
    expect(overlay().textContent).toMatch(/Enter your account PIN/);
    expect(overlay().textContent).not.toMatch(/[؀-ۿ]/);
  });
});
