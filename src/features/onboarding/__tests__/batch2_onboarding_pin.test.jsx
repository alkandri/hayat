/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi, chai } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { makeServerShim } from '../../../test-helpers/serverShim.js';

// Batch 2, client side. 2.1 / M-04: no silent truncation, confirm-PIN at registration.
// 2.2 / M-06: the registration form shows the server's weak-PIN message before submitting.
// 2.3 / M-09: the sign-in form shows a countdown from Retry-After.
chai.config.truncateThreshold = 0;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.React = React; // Onboarding.jsx relies on the classic JSX runtime global (as checkpoint31 sets up)
vi.mock('@/shared/lib/context/LanguageContext', () => ({ useLanguage: () => ({ lang: 'en', isEn: true, toggleLanguage: () => {} }) }));
vi.mock('@/shared/lib/context/ThemeContext', () => ({ useTheme: () => ({ theme: 'dark', toggleTheme: () => {} }) }));
vi.mock('@/shared/lib/context/AuthContext', () => ({ useAuth: () => ({ users: [], refreshUsers: async () => {} }) }));
const toasts = [];
vi.mock('@/shared/lib/context/ToastContext', () => ({ useToast: () => ({ addToast: (m) => toasts.push(m) }) }));

let shim, api, dataDir, host, root, completed;
const render = async (el) => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => root.render(el)); };
const field = (label) => host.querySelector(`input[aria-label="${label}"]`);
const setValue = async (label, v) => {
  const el = field(label);
  if (!el) throw new Error(`no field labelled "${label}"`);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  await act(async () => { setter.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });
};
// Page text without the component's inline <style> block, so failure messages stay readable.
const visibleText = () => { const c = host.cloneNode(true); c.querySelectorAll('style').forEach((n) => n.remove()); return c.textContent; };
const setIfPresent = async (label, v) => { if (field(label)) await setValue(label, v); };
const click = async (testId) => { await act(async () => host.querySelector(`[data-testid="${testId}"]`).click()); await act(async () => { await new Promise((r) => setTimeout(r, 400)); }); };
const accountExists = (name) => {
  try { return Boolean(JSON.parse(fs.readFileSync(path.join(dataDir, 'credentials.json'), 'utf-8'))[name.toLowerCase()]); } catch { return false; }
};
const renderOnboarding = async () => {
  const { default: Onboarding } = await import('@/features/onboarding/components/Onboarding');
  // What App.jsx does with the form's result: register (or sign in) through the real API layer.
  const onComplete = async (p) => { completed.push(p); return p.isNew ? api.api.register({ name: p.name, email: p.email, pin: p.pin }) : api.api.login(p.name, p.pin); };
  await render(<Onboarding onComplete={onComplete} onDemoSelect={() => {}} />);
};
const fillRegistration = async (first, pin, confirm) => {
  await setValue('First Name', first); await setValue('Last Name', 'Tester'); await setValue('Email', `${first.toLowerCase()}.tester@example.com`);
  await setValue('Account PIN (4-6 digits)', pin);
  if (confirm !== undefined) await setValue('Confirm PIN', confirm);
};

beforeEach(async () => {
  localStorage.clear(); sessionStorage.clear(); vi.resetModules(); toasts.length = 0; completed = [];
  document.cookie = 'finance_app_lang=en; path=/';
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'b2-onb-'));
  shim = await makeServerShim(dataDir);
  global.fetch = shim.fetchShim;
  api = await import('@/shared/api/api');
});
afterEach(async () => { vi.useRealTimers(); if (root) await act(async () => root.unmount()); host?.remove(); root = null; });

describe('2.1 a PIN longer than 6 digits is never silently shortened (M-04)', () => {
  it('pasting 7 digits shows the error and creates no account until it is corrected', async () => {
    await renderOnboarding();
    await setValue('First Name', 'Seven'); await setValue('Last Name', 'Tester'); await setValue('Email', 'seven.tester@example.com');
    await setValue('Account PIN (4-6 digits)', '4827391');
    await setIfPresent('Confirm PIN', '4827391');
    await click('save-profile-btn');
    expect({ accountCreated: accountExists('Seven Tester'), submitted: completed.length }).toEqual({ accountCreated: false, submitted: 0 });
    expect(visibleText(), 'error visible after Save').toContain('Your PIN cannot be longer than 6 digits');
    // corrected: six digits in both fields
    await setValue('Account PIN (4-6 digits)', '482739');
    await setIfPresent('Confirm PIN', '482739');
    await click('save-profile-btn');
    expect(accountExists('Seven Tester'), 'account created once the PIN is 6 digits').toBe(true);
  });

  it('a matching confirmation registers the account with exactly that PIN', async () => {
    await renderOnboarding();
    await fillRegistration('Match', '4827', '4827');
    await click('save-profile-btn');
    expect(accountExists('Match Tester')).toBe(true);
    shim.jar.clear();
    expect((await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Match Tester', pin: '4827' }) })).status).toBe(200);
  });

  it('a mismatched confirmation is refused before anything is sent', async () => {
    await renderOnboarding();
    await fillRegistration('Mismatch', '4827', '4872');
    await click('save-profile-btn');
    expect({ accountCreated: accountExists('Mismatch Tester'), submitted: completed.length }).toEqual({ accountCreated: false, submitted: 0 });
    expect(visibleText()).toMatch(/PINs do not match/i);
  });
});

describe('2.2 the registration form refuses a weak PIN with the server message (M-06)', () => {
  it('1234 shows the same message the server returns, and nothing is sent', async () => {
    const serverRes = await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Probe Weak', email: 'probe.weak@example.com', pin: '1234', isRegister: true }) });
    const serverMsg = (await serverRes.json()).error;
    shim.calls.length = 0;
    await renderOnboarding();
    await fillRegistration('Weakling', '1234');
    await setIfPresent('Confirm PIN', '1234');
    await click('save-profile-btn');
    expect(shim.calls.filter((c) => c.path === '/api/auth' && c.method === 'POST').length, 'registration requests sent').toBe(0);
    expect(visibleText()).toContain(serverMsg);
  });
});

describe('2.3 the sign-in form shows a countdown from Retry-After (M-09)', () => {
  it('a 429 with Retry-After: 125 shows 2:05 and counts down', async () => {
    global.fetch = vi.fn(async () => new Response(JSON.stringify({ error: 'Too many attempts. Try again in 3 minutes.', code: 'tooManyAttempts', retryAfter: 125 }), { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '125' } }));
    await renderOnboarding();
    const toggle = [...host.querySelectorAll('button')].find((b) => /log in|sign in|already have/i.test(b.textContent) && !b.closest('form'));
    await act(async () => toggle.click());
    await setValue('Username / Profile Name', 'Locked Person');
    await setValue('Session PIN (If Enabled)', '4827');
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    await act(async () => { host.querySelector('[data-testid="manual-login-btn"]').click(); });
    await act(async () => { await Promise.resolve(); });
    await act(async () => { vi.advanceTimersByTime(0); });
    for (let i = 0; i < 5 && !/2:05/.test(visibleText()); i++) await act(async () => { await Promise.resolve(); });
    expect(visibleText(), 'countdown from Retry-After').toMatch(/2:05/);
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(visibleText(), 'one second later').toMatch(/2:04/);
  });
});
