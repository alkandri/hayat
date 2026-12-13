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

// Batch 1 / H-03: a signed-in user can change the account PIN from Settings -> Security.
chai.config.truncateThreshold = 0;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const auth = { currentUser: null, isAuthLoading: false };
vi.mock('@/shared/lib/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/shared/lib/context/LanguageContext', () => ({ useLanguage: () => ({ lang: 'en', isEn: true }) }));
const toasts = [];
vi.mock('@/shared/lib/context/ToastContext', () => ({ useToast: () => ({ addToast: (m) => toasts.push(m) }) }));

const OLD = '4827';
const NEW = '5274';
const derive = (pin, salt) => `pbkdf2:${salt}:${nodeCrypto.pbkdf2Sync(pin, Buffer.from(salt, 'hex'), 100000, 32, 'sha256').toString('hex')}`;
let shim, api, dataDir, host, root;

const render = async (el) => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => root.render(el)); };
const setValue = async (label, v) => {
  const el = host.querySelector(`input[aria-label="${label}"]`);
  if (!el) throw new Error(`no field labelled "${label}"`);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  await act(async () => { setter.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });
};
const submit = async () => {
  const b = [...host.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Change PIN');
  if (!b) throw new Error('no "Change PIN" button');
  await act(async () => { b.click(); });
  await act(async () => { await new Promise((r) => setTimeout(r, 1200)); });
};
const login = (name, pin) => shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, pin }) });
const signInAs = async (name, pin) => { await api.api.login(name, pin); auth.currentUser = JSON.parse(localStorage.getItem('finance_app_current_user')); };

beforeEach(async () => {
  localStorage.clear(); sessionStorage.clear(); vi.resetModules(); toasts.length = 0;
  document.cookie = 'finance_app_lang=en; path=/'; // what LanguageContext writes for an English UI
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'b1-pin-'));
  shim = await makeServerShim(dataDir);
  global.fetch = shim.fetchShim;
  api = await import('@/shared/api/api');
  await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Pin Changer', email: 'pin.changer@example.com', pin: OLD, isRegister: true }) });
  shim.jar.clear();
});
afterEach(async () => { if (root) await act(async () => root.unmount()); host?.remove(); root = null; });

const renderSettings = async () => { const { SecuritySettings } = await import('@/features/settings/SecuritySettings'); await render(<SecuritySettings />); };
const fillAndSubmit = async (current, next, confirm = next) => { await setValue('Current PIN', current); await setValue('New PIN', next); await setValue('Confirm new PIN', confirm); await submit(); };

describe('1.2 change the account PIN (H-03)', () => {
  it('a wrong current PIN shows the server message and changes nothing', async () => {
    await signInAs('Pin Changer', OLD);
    await renderSettings();
    await fillAndSubmit('1593', NEW);
    expect(host.textContent).toMatch(/Invalid username or PIN/);
    expect((await login('Pin Changer', OLD)).status).toBe(200);
    expect((await login('Pin Changer', NEW)).status).toBe(401);
  });

  it('a successful change signs in with the new PIN and not the old one', async () => {
    await signInAs('Pin Changer', OLD);
    await renderSettings();
    await fillAndSubmit(OLD, NEW);
    expect(host.textContent + toasts.join(' ')).toMatch(/PIN changed/i);
    shim.jar.clear();
    expect((await login('Pin Changer', NEW)).status).toBe(200);
    expect((await login('Pin Changer', OLD)).status).toBe(401);
  });

  it('the vault key is re-derived: a local write after the change opens with the new key only', async () => {
    await signInAs('Pin Changer', OLD);
    const oldSalt = JSON.parse(fs.readFileSync(path.join(dataDir, 'credentials.json'), 'utf-8'))['pin changer'].split(':')[1];
    await renderSettings();
    await fillAndSubmit(OLD, NEW);
    const newSalt = JSON.parse(fs.readFileSync(path.join(dataDir, 'credentials.json'), 'utf-8'))['pin changer'].split(':')[1];
    expect(newSalt).not.toBe(oldSalt);
    expect(api.writeLocalFinancialCopy(auth.currentUser.id, JSON.stringify({ income: { salary: 1 } }))).toBe(true);
    const blob = localStorage.getItem(`finance_app_data_${auth.currentUser.id}`);
    const opens = (k) => { try { return CryptoJS.AES.decrypt(blob, k).toString(CryptoJS.enc.Utf8).startsWith('{'); } catch { return false; } };
    expect({ newKey: opens(derive(NEW, newSalt)), oldKey: opens(derive(OLD, oldSalt)) }).toEqual({ newKey: true, oldKey: false });
  });

  it('the demo account gets demoPinFixed', async () => {
    await signInAs('user', '1234');
    await renderSettings();
    await fillAndSubmit('1234', NEW);
    expect(host.textContent).toMatch(/demo account PIN is fixed/i);
  });

  it('inside the Settings page form: Change PIN works and does not submit the page form (button or Enter)', async () => {
    await signInAs('Pin Changer', OLD);
    const { SecuritySettings } = await import('@/features/settings/SecuritySettings');
    let pageSubmits = 0;
    // SettingsProfile wraps every tab in <form onSubmit={...}>; mirror that.
    await render(<form onSubmit={(e) => { e.preventDefault(); pageSubmits += 1; }}><SecuritySettings /></form>);
    await setValue('Current PIN', OLD); await setValue('New PIN', NEW); await setValue('Confirm new PIN', NEW);
    await submit();
    expect({ pageSubmits, nestedForms: host.querySelectorAll('form form').length }).toEqual({ pageSubmits: 0, nestedForms: 0 });
    shim.jar.clear();
    expect((await login('Pin Changer', NEW)).status, 'changed by the button').toBe(200);
    // Enter in the last field changes it again, without submitting the page form.
    await signInAs('Pin Changer', NEW);
    await setValue('Current PIN', NEW); await setValue('New PIN', '6391'); await setValue('Confirm new PIN', '6391');
    const confirmField = host.querySelector('input[aria-label="Confirm new PIN"]');
    await act(async () => { confirmField.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    await act(async () => { await new Promise((r) => setTimeout(r, 1200)); });
    expect(pageSubmits, 'page form submits after Enter').toBe(0);
    shim.jar.clear();
    expect((await login('Pin Changer', '6391')).status, 'changed by Enter').toBe(200);
  });

  it('the Security tab no longer promises session timeouts', async () => {
    const { default: SecurityTab } = await import('@/features/settings/components/SecurityTab');
    auth.currentUser = { id: 'x', name: 'X', email: 'x@example.com' };
    await render(<SecurityTab isEn />);
    expect(host.textContent).not.toMatch(/session timeouts/i);
  });
});
