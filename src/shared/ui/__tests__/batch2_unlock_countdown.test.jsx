/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi, chai } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

// Batch 2 / 2.3 (M-09): the unlock screens (screen lock and the session-PIN screen) show a countdown
// built from the server's Retry-After when the account is locked out.
chai.config.truncateThreshold = 0;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const auth = { currentUser: null, isAuthLoading: false, logout: vi.fn(), updateUserPin: vi.fn() };
vi.mock('@/shared/lib/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/shared/lib/context/LanguageContext', () => ({ useLanguage: () => ({ lang: 'en', isEn: true }) }));
vi.mock('@/shared/lib/context/ToastContext', () => ({ useToast: () => ({ addToast: () => {} }) }));

const USER = { id: 'u-count-1', name: 'Count Down', email: 'count.down@example.com', role: 'user', pinLength: 4, salt: 'aabbccddeeff00112233445566778899' };
let host, root;
const render = async (el) => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => root.render(el)); };
const locked429 = () => vi.fn(async () => new Response(JSON.stringify({ error: 'Too many attempts. Try again in 3 minutes.', code: 'tooManyAttempts', retryAfter: 125 }), { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '125' } }));
const flush = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const pressDigits = async (scope, digits) => {
  for (const d of digits) {
    const b = [...scope.querySelectorAll('button')].find((x) => x.textContent.trim() === d);
    await act(async () => b.click());
  }
};

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); vi.resetModules();
  localStorage.setItem('finance_app_current_user', JSON.stringify(USER));
  localStorage.setItem('finance_app_users_list', JSON.stringify([USER]));
  auth.currentUser = USER;
});
afterEach(async () => { vi.useRealTimers(); if (root) await act(async () => root.unmount()); host?.remove(); root = null; });

describe('2.3 unlock screens count down from Retry-After (M-09)', () => {
  it('screen lock: a 429 with Retry-After: 125 shows 2:05, then 2:04', async () => {
    global.fetch = locked429();
    localStorage.setItem(`hayat_lock_prefs:${USER.email}`, JSON.stringify({ enabled: true, autoLockMinutes: 0 }));
    sessionStorage.setItem('hayat_lock_state', '1');
    auth.isAuthenticated = true; // lets the pre-batch-1 overlay render too
    const { LockScreenOverlay } = await import('@/shared/ui/LockScreenOverlay');
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    await render(<LockScreenOverlay />);
    await pressDigits(document, '4827');
    await flush();
    expect(document.body.textContent, 'countdown from Retry-After').toMatch(/2:05/);
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(document.body.textContent, 'one second later').toMatch(/2:04/);
  });

  it('session-PIN screen: a 429 with Retry-After: 125 shows 2:05, not a 60 s local cooldown', async () => {
    global.fetch = locked429();
    const { default: PinScreen } = await import('@/shared/ui/PinScreen');
    await render(<PinScreen onUnlock={() => {}} />);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    await pressDigits(host, '4827');
    await flush();
    await act(async () => { vi.advanceTimersByTime(0); });
    await flush();
    expect(host.textContent, 'countdown from Retry-After').toMatch(/2:05/);
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(host.textContent, 'one second later').toMatch(/2:04/);
  });
});
