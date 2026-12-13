/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { makeServerShim } from '../../../test-helpers/serverShim.js';
import { DEMO_ACCOUNT_NAME, DEMO_ACCOUNT_PIN } from '../../../shared/lib/demoAccount.js';

// B-03: the published demo PIN is one the weak-PIN policy refuses. Both facts are intentional: the
// policy governs PINs people CHOOSE (register, change, recovery), never the published demo sign-in.
let shim;
beforeEach(async () => {
  localStorage.clear(); sessionStorage.clear(); vi.resetModules();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b03-'));
  fs.writeFileSync(path.join(dir, 'credentials.json'), '{}'); // as shipped
  shim = await makeServerShim(dir);
  global.fetch = shim.fetchShim;
});

describe('B-03 the demo PIN is a documented exemption from the weak-PIN policy', () => {
  it('the policy calls the demo PIN weak (on purpose)', async () => {
    const { pinWeakness } = await import('@/shared/lib/pinPolicy');
    expect(pinWeakness(DEMO_ACCOUNT_PIN)).toBe('sequence');
  });

  it('demo sign-in with the published PIN is 200 at this tree', async () => {
    const res = await shim.fetchShim('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: DEMO_ACCOUNT_NAME, pin: DEMO_ACCOUNT_PIN }) });
    expect(res.status).toBe(200);
  });

  it('"Try Demo" (the auth store login AppWrapper calls) signs in as demo-user', async () => {
    const { useAuthStore } = await import('@/features/auth/store/useAuthStore');
    const user = await useAuthStore.getState().login(DEMO_ACCOUNT_NAME, DEMO_ACCOUNT_PIN);
    expect({ id: user?.id, signedIn: Boolean(useAuthStore.getState().currentUser) }).toEqual({ id: 'demo-user', signedIn: true });
  });

  it('pinPolicy.js documents the demo PIN as an intentional exemption', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/shared/lib/pinPolicy.js'), 'utf-8');
    expect(src).toMatch(/DEMO_ACCOUNT_PIN[\s\S]{0,300}intentional exemption|intentional exemption[\s\S]{0,300}DEMO_ACCOUNT_PIN/i);
  });
});
