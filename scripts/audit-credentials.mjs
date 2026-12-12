#!/usr/bin/env node
/**
 * Read-only credential audit: lists the accounts whose stored credential does not start with
 * "pbkdf2:" (legacy plaintext, unsalted SHA-256, the PIN-less marker, or anything else), with
 * counts per kind.
 *
 * Guarantees:
 * - It never prints a credential value, or any part of one: only its kind.
 * - It never writes. On Upstash it only calls GET; on the file store it only reads.
 *
 * Usage:
 *   node scripts/audit-credentials.mjs            # human-readable report
 *   node scripts/audit-credentials.mjs --json     # same report as JSON
 *
 * Source: Upstash when UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL +
 * KV_REST_API_TOKEN) are set; otherwise the file store in HAYAT_DATA_DIR (default ./data), i.e.
 * credentials.json and users.json, the same files backend/db.js uses.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const KEY_CREDS = 'hayat:credentials';
const KEY_USERS = 'hayat:users';

const normKey = (value) => (typeof value === 'string' ? value.trim().normalize('NFC').toLowerCase() : '');

/** The kind of a stored credential. Never returns any part of the value. */
export function classifyCredential(value) {
  if (typeof value !== 'string') return 'non-string';
  if (value.startsWith('pbkdf2:')) return 'pbkdf2';
  if (/^(sha256:)?[0-9a-fA-F]{64}$/.test(value)) return 'sha256-legacy';
  if (value === '0000') return 'pinless-marker';
  if (/^[0-9]{4,6}$/.test(value)) return 'plaintext-legacy';
  return 'other';
}

/**
 * Groups credential keys into accounts (a user record is stored under its normalised name and its
 * id; its credential under the same keys) and classifies each. Pure: no I/O.
 */
export function auditCredentials(users, creds) {
  const userMap = users && typeof users === 'object' ? users : {};
  const credMap = creds && typeof creds === 'object' ? creds : {};
  const accounts = new Map();
  for (const record of Object.values(userMap)) {
    if (!record || typeof record !== 'object') continue;
    const id = typeof record.id === 'string' ? record.id : '';
    const name = typeof record.name === 'string' ? record.name : '';
    const accountKey = id || normKey(name);
    if (!accountKey || accounts.has(accountKey)) continue;
    accounts.set(accountKey, { id, name, keys: [id, normKey(name)].filter(Boolean) });
  }
  const claimed = new Set();
  const rows = [];
  for (const account of accounts.values()) {
    const present = account.keys.filter((k) => Object.prototype.hasOwnProperty.call(credMap, k));
    present.forEach((k) => claimed.add(k));
    const kinds = [...new Set(present.map((k) => classifyCredential(credMap[k])))];
    const kind = kinds.length === 0 ? 'no-credential' : kinds.length === 1 ? kinds[0] : `mixed(${kinds.sort().join('+')})`;
    rows.push({ id: account.id, name: account.name, kind });
  }
  const orphans = Object.keys(credMap).filter((k) => !claimed.has(k));
  const count = (list) => list.reduce((acc, kind) => ({ ...acc, [kind]: (acc[kind] || 0) + 1 }), {});
  const nonPbkdf2 = rows.filter((r) => r.kind !== 'pbkdf2' && r.kind !== 'no-credential');
  return {
    credentialKeys: Object.keys(credMap).length,
    accounts: rows.length,
    byKind: count(rows.map((r) => r.kind)),
    nonPbkdf2Accounts: nonPbkdf2.sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name)),
    orphanCredentialKeys: orphans.length,
    orphanByKind: count(orphans.map((k) => classifyCredential(credMap[k]))),
  };
}

/** Loads users and credentials read-only. `redis` may be injected (tests); it is only ever asked to get(). */
export async function loadStore({ env = process.env, redis = null, cwd = process.cwd() } = {}) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (redis || (url && token)) {
    let client = redis;
    if (!client) {
      const { Redis } = await import('@upstash/redis');
      client = new Redis({ url, token });
    }
    const [users, creds] = [await client.get(KEY_USERS), await client.get(KEY_CREDS)];
    return { source: 'upstash (GET only)', users: users || {}, creds: creds || {} };
  }
  const dir = env.HAYAT_DATA_DIR || path.join(cwd, 'data');
  const read = async (file) => {
    try {
      return JSON.parse(await fs.readFile(path.join(dir, file), 'utf-8'));
    } catch {
      return {};
    }
  };
  return { source: `file store ${dir} (read only)`, users: await read('users.json'), creds: await read('credentials.json') };
}

export function formatReport(source, report) {
  const kinds = Object.entries(report.byKind)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, n]) => `${k}=${n}`)
    .join(' ');
  const lines = [
    `source: ${source}`,
    `accounts: ${report.accounts}  credential keys: ${report.credentialKeys}  by kind: ${kinds || '(none)'}`,
    `accounts without a pbkdf2 credential: ${report.nonPbkdf2Accounts.length}`,
    ...report.nonPbkdf2Accounts.map((r) => `  kind=${r.kind}  id=${r.id || '-'}  name=${JSON.stringify(r.name)}`),
    `credential keys with no matching account: ${report.orphanCredentialKeys}` +
      (report.orphanCredentialKeys ? `  (${Object.entries(report.orphanByKind).map(([k, n]) => `${k}=${n}`).join(' ')})` : ''),
  ];
  return lines.join('\n');
}

async function main() {
  const { source, users, creds } = await loadStore();
  const report = auditCredentials(users, creds);
  if (process.argv.includes('--json')) {
    process.stdout.write(`${JSON.stringify({ source, ...report }, null, 2)}\n`);
  } else {
    process.stdout.write(`${formatReport(source, report)}\n`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((err) => {
    process.stderr.write(`audit failed: ${err?.message || err}\n`);
    process.exit(1);
  });
}
