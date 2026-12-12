/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi, chai } from 'vitest';

chai.config.truncateThreshold = 0; // print the whole list of blobs / keys when a test fails
import nodeCrypto from 'crypto';
import fs from 'fs';
import path from 'path';

// Round 9: a local copy of financial data may only be encrypted with the vault key derived at
// sign-in. A tab without it (a second tab starts with an empty sessionStorage) writes no local copy
// and relies on the server copy. Never the bundle literal, never hashPin('0000', salt).
const PIN = '7315';
const SALT = 'aabbccddeeff00112233445566778899';
const ID = '11111111-2222-3333-4444-555555555555';
const NAME = 'Tab Tester';
const LITERAL = 'hayat_finance_local_secret_key';
const derive = (pin) =>
  `pbkdf2:${SALT}:${nodeCrypto.pbkdf2Sync(pin, Buffer.from(SALT, 'hex'), 100000, 32, 'sha256').toString('hex')}`;
const VAULT = derive(PIN);
const WEAK = derive('0000');
const USER = { id: ID, name: NAME, role: 'user', email: 'tab@example.com', salt: SALT };

let fetchCalls = [];
const mockFetch = () => {
  fetchCalls = [];
  global.fetch = vi.fn(async (url, opts = {}) => {
    fetchCalls.push({ url: String(url), opts });
    if (String(url).includes('/api/auth')) {
      return { ok: true, status: 200, json: async () => ({ success: true, name: NAME, role: 'user', id: ID, email: USER.email, keySalt: SALT }) };
    }
    return { ok: true, status: 200, json: async () => ({}) };
  });
};
const serverPosts = () => fetchCalls.filter((c) => c.url.includes('/api/user/data') && c.opts.method === 'POST');
const blobs = () =>
  Object.fromEntries(
    Object.keys(localStorage)
      .filter((k) => /^(finance_app_data_|hayat_finance_store_)/.test(k))
      .map((k) => [k, localStorage.getItem(k)]),
  );

// A browser tab: fresh module state (in-memory keys gone) and an empty sessionStorage, while
// localStorage and cookies are shared with the other tabs.
const openTab = async ({ signIn }) => {
  vi.resetModules();
  sessionStorage.clear();
  const apiMod = await import('@/shared/api/api');
  const { createUserScopedStorage } = await import('@/shared/store/createUserScopedStorage');
  const { useAuthStore } = await import('@/features/auth/store/useAuthStore');
  const CryptoJS = (await import('crypto-js')).default;
  if (signIn) await apiMod.api.login(NAME, PIN); // the real sign-in path derives the vault key
  localStorage.setItem('finance_app_current_user', JSON.stringify(USER));
  localStorage.setItem('finance_app_users_list', JSON.stringify([USER]));
  useAuthStore.setState({ currentUser: USER });
  return { ...apiMod, CryptoJS, store: createUserScopedStorage('hayat_finance_store') };
};
const opensWith = (CryptoJS, blob, key) => {
  try {
    return CryptoJS.AES.decrypt(blob, key).toString(CryptoJS.enc.Utf8).trim().startsWith('{');
  } catch {
    return false;
  }
};
// The three write paths (plus the unload variant of the first), through their public entry points.
const writeEverything = async (tab, marker) => {
  await tab.api.saveFinancialData(ID, { income: { freelance: marker } });
  tab.api.saveFinancialDataSync(ID, { income: { freelance: marker + 1 } });
  // createUserScopedStorage returns a zustand JSON storage: it takes the state object and stringifies it.
  tab.store.setItem('hayat_finance_store', { state: { assets: [{ id: 'a1', value: marker }] }, version: 0 });
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
  mockFetch();
});

describe('keyless tab: local copies only ever under the vault key', () => {
  it('(a) a save with no session key writes no local blob and still persists to the server', async () => {
    const tab = await openTab({ signIn: false });
    await writeEverything(tab, 150.75);
    expect(Object.keys(blobs()).map((k) => k.replace(ID, '<id>')), 'local blobs written by a keyless tab').toEqual([]);
    const posts = serverPosts();
    expect(posts.length).toBe(2);
    expect(posts[0].opts.body).toContain('150.75');
    expect(posts[1].opts.body).toContain('151.75');
  });

  it('(a) the FinanceContext autosave helper writes nothing without a vault key', async () => {
    const tab = await openTab({ signIn: false });
    expect(tab.writeLocalFinancialCopy(ID, JSON.stringify({ income: { freelance: 1 } }))).toBe(false);
    expect(blobs()).toEqual({});
  });

  it('(b) with a vault key, every blob is written and opens with that key only', async () => {
    const tab = await openTab({ signIn: true });
    expect(await tab.hashPin(PIN, SALT)).toBe(VAULT); // the client derives the same vault key
    await writeEverything(tab, 150.75);
    expect(tab.writeLocalFinancialCopy(ID, JSON.stringify({ income: { freelance: 2 } }))).toBe(true);
    const written = blobs();
    expect(Object.keys(written).sort()).toEqual([`finance_app_data_${ID}`, `finance_app_data_${NAME}`, `hayat_finance_store_${ID}`].sort());
    for (const blob of Object.values(written)) {
      expect(opensWith(tab.CryptoJS, blob, VAULT)).toBe(true);
      expect(opensWith(tab.CryptoJS, blob, LITERAL)).toBe(false);
      expect(opensWith(tab.CryptoJS, blob, WEAK)).toBe(false);
    }
  });

  it('(c) an existing vault-keyed blob is not re-encrypted by a keyless tab', async () => {
    const first = await openTab({ signIn: true });
    await writeEverything(first, 150.75);
    const before = blobs();
    expect(Object.keys(before).length).toBe(3);

    const second = await openTab({ signIn: false });
    await writeEverything(second, 999);
    expect(blobs()).toEqual(before);
    expect(serverPosts().some((c) => String(c.opts.body).includes('999'))).toBe(true);
    // The FinanceContext autosave path (shared helper) leaves them alone too.
    second.writeLocalFinancialCopy(ID, JSON.stringify({ income: { freelance: 999 } }));
    expect(blobs()).toEqual(before);
  });

  it('(d) no write path encrypts with the literal constant or with hashPin(0000, salt)', async () => {
    const used = [];
    const tabs = [];
    for (const signIn of [false, true]) {
      const tab = await openTab({ signIn });
      const spy = vi.spyOn(tab.CryptoJS.AES, 'encrypt');
      await writeEverything(tab, signIn ? 2 : 1);
      used.push(...spy.mock.calls.map((call) => ({ signIn, key: call[1] })));
      spy.mockRestore();
      tabs.push(tab);
    }
    const label = (k) => (k === LITERAL ? 'literal' : k === WEAK ? "hashPin('0000', salt)" : k === VAULT ? 'vault' : 'other');
    expect(used.filter((u) => u.key === LITERAL || u.key === WEAK).map((u) => label(u.key)), 'weak keys used to encrypt').toEqual([]);
    expect(used.filter((u) => !u.signIn).map((u) => label(u.key))).toEqual([]);
    expect(used.filter((u) => u.signIn).every((u) => u.key === VAULT)).toBe(true);
    // The FinanceContext autosave path (shared helper), keyed tab: vault key only.
    const spy = vi.spyOn(tabs[1].CryptoJS.AES, 'encrypt');
    tabs[1].writeLocalFinancialCopy(ID, JSON.stringify({ income: { freelance: 3 } }));
    expect(spy.mock.calls.map((call) => label(call[1]))).toEqual(['vault']);
  });

  it('(d) source: no encrypt call in the write-path files uses the literal, and none derives hashPin(0000, ...)', () => {
    const files = [
      'src/shared/api/api.js',
      'src/shared/lib/context/FinanceContext.jsx',
      'src/shared/store/createUserScopedStorage.ts',
    ].map((f) => [f, fs.readFileSync(path.join(process.cwd(), f), 'utf-8')]);
    for (const [file, src] of files) {
      expect(src.match(/AES\.encrypt\([^)]*(SECRET_KEY|hayat_finance_local_secret_key)/g), file).toBeNull();
      expect(src.match(/hashPin\(\s*['"]0000['"]/g), file).toBeNull();
    }
    expect(files[1][1]).toMatch(/writeLocalFinancialCopy\(targetUserId/);
  });
});

describe('the lock screen is offered to re-derive the key', () => {
  it('offered in a keyless tab for a user with a salt; not after sign-in; not without a salt', async () => {
    const keyless = await openTab({ signIn: false });
    expect(keyless.shouldOfferVaultUnlock(USER)).toBe(true);
    expect(keyless.shouldOfferVaultUnlock({ id: 'demo-user', name: 'user' })).toBe(false);
    const signedIn = await openTab({ signIn: true });
    expect(signedIn.shouldOfferVaultUnlock(USER)).toBe(false);
  });

  it('a session key without the vault tag (written by an older build) does not count as a vault key', async () => {
    const tab = await openTab({ signIn: false });
    sessionStorage.setItem('finance_app_session_key', WEAK);
    expect(tab.getLocalVaultKey(ID, NAME)).toBeNull();
    await writeEverything(tab, 5);
    expect(blobs()).toEqual({});
  });
});
