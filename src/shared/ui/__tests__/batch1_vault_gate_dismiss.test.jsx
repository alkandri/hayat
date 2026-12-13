/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

// Batch 1 / 1.4: the keyless-tab PIN gate can be dismissed; the tab then works in server-only mode.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const auth = { currentUser: null, isAuthLoading: false };
vi.mock('@/shared/lib/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/shared/lib/context/LanguageContext', () => ({ useLanguage: () => ({ lang: 'en', isEn: true }) }));
vi.mock('@/shared/ui/PinScreen', async () => {
  const R = await import('react');
  return { default: () => R.createElement('div', { 'data-testid': 'account-pin-screen' }) };
});

const USER = { id: 'u-gate-2', name: 'Gate Dismisser', salt: 'aabbccddeeff00112233445566778899' };
let VaultUnlockGate, api, posts;
const mount = async () => {
  const host = document.createElement('div'); document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => root.render(<VaultUnlockGate />));
  await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
  return { host, root, gate: () => host.querySelector('[data-testid="account-pin-screen"]') };
};
const blobs = () => Object.keys(localStorage).filter((k) => /^(finance_app_data_|hayat_finance_store_)/.test(k));

beforeEach(async () => {
  localStorage.clear(); sessionStorage.clear(); vi.resetModules();
  posts = [];
  global.fetch = vi.fn(async (url, opts = {}) => { if (String(url).includes('/api/user/data') && opts.method === 'POST') posts.push(String(opts.body)); return { ok: true, status: 200, json: async () => ({}) }; });
  localStorage.setItem('finance_app_current_user', JSON.stringify(USER));
  localStorage.setItem('finance_app_users_list', JSON.stringify([USER]));
  auth.currentUser = USER;
  ({ VaultUnlockGate } = await import('@/shared/ui/VaultUnlockGate'));
  api = await import('@/shared/api/api');
});

describe('1.4 the vault-unlock gate can be dismissed', () => {
  it('dismissing closes the gate and it stays closed for this tab', async () => {
    const first = await mount();
    expect(first.gate()).not.toBeNull();
    const dismiss = [...first.host.querySelectorAll('button')].find((b) => /Continue without PIN/.test(b.textContent));
    expect(dismiss, 'a "Continue without PIN" control').toBeTruthy();
    await act(async () => dismiss.click());
    expect(first.gate()).toBeNull();
    await act(async () => first.root.unmount()); first.host.remove();
    const again = await mount();
    expect(again.gate(), 'not offered again in the same tab').toBeNull();
    await act(async () => again.root.unmount()); again.host.remove();
  });

  it('after dismissing, no local copy is written and saves still reach the server', async () => {
    const m = await mount();
    const dismiss = [...m.host.querySelectorAll('button')].find((b) => /Continue without PIN/.test(b.textContent));
    await act(async () => dismiss.click());
    await api.api.saveFinancialData(USER.id, { income: { salary: 4242 } });
    api.api.saveFinancialDataSync(USER.id, { income: { salary: 4343 } });
    expect(blobs()).toEqual([]);
    expect(posts.some((b) => b.includes('4242')) && posts.some((b) => b.includes('4343'))).toBe(true);
    await act(async () => m.root.unmount()); m.host.remove();
  });
});
