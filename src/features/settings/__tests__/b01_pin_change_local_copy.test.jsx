/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi, chai } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import os from 'os';
import path from 'path';
import nodeCrypto from 'crypto';
import CryptoJS from 'crypto-js';
import { makeServerShim } from '../../../test-helpers/serverShim.js';

// B-01: changing the PIN must not strand the local copy encrypted under the OLD key.
chai.config.truncateThreshold = 0;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const auth = { currentUser: null, isAuthLoading: false };
vi.mock('@/shared/lib/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/shared/lib/context/LanguageContext', () => ({ useLanguage: () => ({ lang: 'en', isEn: true }) }));
const toasts = [];
vi.mock('@/shared/lib/context/ToastContext', () => ({ useToast: () => ({ addToast: (m) => toasts.push(m) }) }));

const NAME = 'Copy Keeper';
const OLD = '4827';
const NEW = '5274';
const derive = (pin, salt) => `pbkdf2:${salt}:${nodeCrypto.pbkdf2Sync(pin, Buffer.from(salt, 'hex'), 100000, 32, 'sha256').toString('hex')}`;
const opens = (blob, key) => {
  try {
    const out = CryptoJS.AES.decrypt(blob, key).toString(CryptoJS.enc.Utf8);
    return out.startsWith('{') ? JSON.parse(out) : null;
  } catch {
    return null;
  }
};
// A blob nobody's PIN opens: the shape of a real local copy, encrypted under an unrelated key.
const CORRUPT = CryptoJS.AES.encrypt(JSON.stringify({ income: { salary: 1 } }), 'not-this-accounts-key').toString();

let shim, api, dataDir, host, root, user;
const saltOf = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'credentials.json'), 'utf-8'))[NAME.toLowerCase()].split(':')[1];
const slots = () => [`finance_app_data_${user.id}`, `finance_app_data_${user.name}`];
const render = async (el) => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => root.render(el)); };
const setValue = async (label, v) => {
  const el = host.querySelector(`input[aria-label="${label}"]`);
  if (!el) throw new Error(`no field labelled "${label}"`);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  await act(async () => { setter.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });
};
const changePinInSettings = async () => {
  const { SecuritySettings } = await import('@/features/settings/SecuritySettings');
  await render(<SecuritySettings />);
  await setValue('Current PIN', OLD); await setValue('New PIN', NEW); await setValue('Confirm new PIN', NEW);
  const b = [...host.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Change PIN');
  await act(async () => { b.click(); });
  await act(async () => { await new Promise((r) => setTimeout(r, 1500)); });
};

beforeEach(async () => {
  localStorage.clear(); sessionStorage.clear(); vi.resetModules(); toasts.length = 0;
  document.cookie = 'finance_app_lang=en; path=/';
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'b01-'));
  shim = await makeServerShim(dataDir);
  global.fetch = shim.fetchShim;
  api = await import('@/shared/api/api');
  await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: NAME, email: 'copy.keeper@example.com', pin: OLD, isRegister: true }) });
  shim.jar.clear();
  await api.api.login(NAME, OLD);
  user = JSON.parse(localStorage.getItem('finance_app_current_user'));
  auth.currentUser = user;
});
afterEach(async () => { if (root) await act(async () => root.unmount()); host?.remove(); root = null; });

describe('B-01 a PIN change re-encrypts the existing local copy', () => {
  it('(a) a value changed locally (not yet on the server) is still there after the change', async () => {
    expect(api.writeLocalFinancialCopy(user.id, JSON.stringify({ income: { salary: 777 }, _updatedAt: Date.now() }))).toBe(true);
    await changePinInSettings();
    const loaded = await api.api.getFinancialData(user.id);
    expect(loaded?.income?.salary, 'locally edited salary after the PIN change').toBe(777);
  });

  it('(b) every slot of the local copy opens with the new key and not the old one', async () => {
    const oldSalt = saltOf();
    api.writeLocalFinancialCopy(user.id, JSON.stringify({ income: { salary: 778 } }));
    await changePinInSettings();
    const newSalt = saltOf();
    const result = slots().map((k) => {
      const blob = localStorage.getItem(k);
      return { slot: k.replace(user.id, '<id>').replace(user.name, '<name>'), newKey: opens(blob, derive(NEW, newSalt))?.income?.salary ?? null, oldKey: opens(blob, derive(OLD, oldSalt))?.income?.salary ?? null };
    });
    expect(result).toEqual([
      { slot: 'finance_app_data_<id>', newKey: 778, oldKey: null },
      { slot: 'finance_app_data_<name>', newKey: 778, oldKey: null },
    ]);
  });

  it('(c) a blob that will not decrypt is replaced by the server copy under the new key', async () => {
    await api.api.saveFinancialData(user.id, { income: { salary: 555 } }); // server copy
    for (const k of slots()) localStorage.setItem(k, CORRUPT);
    await changePinInSettings();
    const newKey = derive(NEW, saltOf());
    const result = slots().map((k) => ({ corruptGone: localStorage.getItem(k) !== CORRUPT, newKeySalary: opens(localStorage.getItem(k), newKey)?.income?.salary ?? null }));
    expect(result).toEqual([{ corruptGone: true, newKeySalary: 555 }, { corruptGone: true, newKeySalary: 555 }]);
  });

  it('(d) with no server copy, the unreadable blob is kept and the user is told', async () => {
    for (const k of slots()) localStorage.setItem(k, CORRUPT);
    await changePinInSettings();
    expect(slots().map((k) => localStorage.getItem(k) === CORRUPT), 'blob kept in both slots').toEqual([true, true]);
    expect(host.textContent + ' ' + toasts.join(' ')).toMatch(/PIN changed, but a local copy could not be re-encrypted; it was left in place/);
    // and the PIN itself did change
    shim.jar.clear();
    const res = await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: NAME, pin: NEW }) });
    expect(res.status).toBe(200);
  });
});
