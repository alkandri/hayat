import { describe, it, expect } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { classifyCredential, auditCredentials, loadStore } from '../../../../scripts/audit-credentials.mjs';

// Round 9, step 3: read-only audit of non-PBKDF2 credentials. No value is ever printed; nothing is written.
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const pbkdf2 = `pbkdf2:${'ab'.repeat(16)}:${'cd'.repeat(32)}`;
const SECRETS = ['4829', sha('5150'), pbkdf2, '0000', '7777'];
const rec = (id, name) => ({ id, name, role: 'user', status: 'active' });
const USERS = {
  modern: rec('id-modern', 'Modern'), 'id-modern': rec('id-modern', 'Modern'),
  'legacy plain': rec('id-plain', 'Legacy Plain'), 'id-plain': rec('id-plain', 'Legacy Plain'),
  'legacy sha': rec('id-sha', 'Legacy Sha'), 'id-sha': rec('id-sha', 'Legacy Sha'),
  pinless: rec('id-pinless', 'Pinless'), 'id-pinless': rec('id-pinless', 'Pinless'),
  broken: rec('id-broken', 'Broken'),
  mixed: rec('id-mixed', 'Mixed'), 'id-mixed': rec('id-mixed', 'Mixed'),
  nocred: rec('id-none', 'No Cred'),
};
const CREDS = {
  modern: pbkdf2, 'id-modern': pbkdf2,
  'legacy plain': '4829', 'id-plain': '4829',
  'legacy sha': sha('5150'), 'id-sha': sha('5150'),
  pinless: '0000', 'id-pinless': '0000',
  broken: 1234, 'id-broken': 1234,
  mixed: '7777', 'id-mixed': pbkdf2,
  'ghost-key': '4829',
};

describe('credential audit script', () => {
  it('classifies kinds without touching the value', () => {
    expect(classifyCredential(pbkdf2)).toBe('pbkdf2');
    expect(classifyCredential('4829')).toBe('plaintext-legacy');
    expect(classifyCredential(sha('5150'))).toBe('sha256-legacy');
    expect(classifyCredential(`sha256:${sha('5150').toUpperCase()}`)).toBe('sha256-legacy');
    expect(classifyCredential('0000')).toBe('pinless-marker');
    expect(classifyCredential(1234)).toBe('non-string');
    expect(classifyCredential('abc')).toBe('other');
  });

  it('lists every account that is not pbkdf2, with counts, and no credential value anywhere', () => {
    const report = auditCredentials(USERS, CREDS);
    expect(report.accounts).toBe(7);
    expect(report.byKind).toEqual({
      pbkdf2: 1, 'plaintext-legacy': 1, 'sha256-legacy': 1, 'pinless-marker': 1, 'non-string': 1,
      'mixed(pbkdf2+plaintext-legacy)': 1, 'no-credential': 1,
    });
    expect(report.nonPbkdf2Accounts.map((r) => r.name).sort()).toEqual(['Broken', 'Legacy Plain', 'Legacy Sha', 'Mixed', 'Pinless']);
    expect(report.orphanCredentialKeys).toBe(1);
    const text = JSON.stringify(report);
    for (const secret of SECRETS) expect(text.includes(secret), `leaked ${secret.slice(0, 4)}…`).toBe(false);
  });

  it('on Upstash it only ever calls get()', async () => {
    const calls = [];
    const fake = new Proxy({}, {
      get: (_, method) => async (key) => {
        calls.push(method);
        return key === 'hayat:users' ? USERS : key === 'hayat:credentials' ? CREDS : null;
      },
    });
    const { source, users, creds } = await loadStore({ env: {}, redis: fake });
    expect(source).toMatch(/upstash/);
    expect(new Set(calls)).toEqual(new Set(['get']));
    expect(auditCredentials(users, creds).nonPbkdf2Accounts.length).toBe(5);
  });

  it('dry run on a file store: report printed, no value printed, files byte-identical and untouched', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hayat-audit-'));
    fs.writeFileSync(path.join(dir, 'users.json'), JSON.stringify(USERS));
    fs.writeFileSync(path.join(dir, 'credentials.json'), JSON.stringify(CREDS));
    const fingerprint = () => ['users.json', 'credentials.json'].map((f) => {
      const p = path.join(dir, f);
      return `${crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')}:${fs.statSync(p).mtimeMs}`;
    });
    const before = fingerprint();
    const env = { ...process.env, HAYAT_DATA_DIR: dir };
    delete env.UPSTASH_REDIS_REST_URL; delete env.UPSTASH_REDIS_REST_TOKEN; delete env.KV_REST_API_URL; delete env.KV_REST_API_TOKEN;
    const out = execFileSync(process.execPath, [path.join(process.cwd(), 'scripts/audit-credentials.mjs')], { env, encoding: 'utf-8' });
    expect(out).toMatch(/accounts without a pbkdf2 credential: 5/);
    expect(out).toMatch(/kind=plaintext-legacy {2}id=id-plain {2}name="Legacy Plain"/);
    for (const secret of SECRETS) expect(out.includes(secret)).toBe(false);
    expect(fingerprint()).toEqual(before);
    expect(fs.readdirSync(dir).sort()).toEqual(['credentials.json', 'users.json']);
  });
});
