/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

// Round 9: the account-PIN screen is offered in a tab that has no vault key, for a user with a
// server salt; never for the demo (no salt) and never once the vault key is present.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const auth = { currentUser: null, isAuthLoading: false };
vi.mock('@/shared/lib/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/shared/ui/PinScreen', async () => {
  const R = await import('react');
  return { default: () => R.createElement('div', { 'data-testid': 'account-pin-screen' }) };
});

const SALT = 'aabbccddeeff00112233445566778899';
const USER = { id: 'u-gate-1', name: 'Gate Tester', salt: SALT };
let VaultUnlockGate, setVaultSessionKey;

const render = async () => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(<VaultUnlockGate />);
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 5));
  });
  const shown = Boolean(host.querySelector('[data-testid="account-pin-screen"]'));
  await act(async () => root.unmount());
  host.remove();
  return shown;
};

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
  ({ VaultUnlockGate } = await import('@/shared/ui/VaultUnlockGate'));
  ({ setVaultSessionKey } = await import('@/shared/api/api'));
});

describe('VaultUnlockGate', () => {
  it('offers the account-PIN screen in a keyless tab for a user with a salt', async () => {
    auth.currentUser = USER;
    auth.isAuthLoading = false;
    expect(await render()).toBe(true);
  });

  it('does not offer it once this tab has the vault key', async () => {
    auth.currentUser = USER;
    setVaultSessionKey(`pbkdf2:${SALT}:${'ab'.repeat(32)}`);
    expect(await render()).toBe(false);
  });

  it('never offers it to the demo (no salt) or before the session check finishes', async () => {
    auth.currentUser = { id: 'demo-user', name: 'user' };
    expect(await render()).toBe(false);
    auth.currentUser = USER;
    auth.isAuthLoading = true;
    expect(await render()).toBe(false);
    auth.isAuthLoading = false;
  });
});
