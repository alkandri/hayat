const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const isVercel = process.env.VERCEL === '1' || process.env.VERCEL;
const DB_DIR =
  process.env.HAYAT_DATA_DIR || (isVercel ? path.join('/tmp', 'data') : path.join(process.cwd(), 'data'));
const DB_FILE = path.join(DB_DIR, 'db.json');
const CREDS_FILE = path.join(DB_DIR, 'credentials.json');
const USERS_FILE = path.join(DB_DIR, 'users.json');
const TICKETS_FILE = path.join(DB_DIR, 'tickets.json');
const RECOVERY_FILE = path.join(DB_DIR, 'recovery.json');

const KEY_PREFIX = 'hayat:';
const KEY_USERS = `${KEY_PREFIX}users`;
const KEY_CREDS = `${KEY_PREFIX}credentials`;
const KEY_TICKETS = `${KEY_PREFIX}support_tickets`;
const KEY_RECOVERY = `${KEY_PREFIX}recovery_codes`;
const userDataKey = (username) => `${KEY_PREFIX}data:${String(username).trim().normalize('NFC').toLowerCase()}`;

const DEFAULT_DEMO_USERS = {
  user: {
    id: 'demo-user',
    name: 'user',
    role: 'user',
    status: 'active',
    created_at: '2026-01-01T00:00:00.000Z',
  },
  'demo-user': {
    id: 'demo-user',
    name: 'user',
    role: 'user',
    status: 'active',
    created_at: '2026-01-01T00:00:00.000Z',
  },
};

// The public "Try Demo" account signs in with a documented PIN through the normal PIN check
// (AUTH-01: no PIN-free path for any name). Keep in sync with src/shared/lib/demoAccount.js.
const DEMO_PIN = '1234';
const DEMO_CRED_KEYS = ['demo-user', 'user'];

let demoHashPromise = null;
let knownGoodDemoHash = null;

function pbkdf2Hex(pin, salt) {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(pin, salt, 100000, 32, 'sha256', (err, key) => (err ? reject(err) : resolve(key.toString('hex'))));
  });
}

function demoCredentialHash() {
  if (!demoHashPromise) {
    const salt = crypto.randomBytes(16).toString('hex');
    demoHashPromise = pbkdf2Hex(DEMO_PIN, salt).then((hex) => `pbkdf2:${salt}:${hex}`);
  }
  return demoHashPromise;
}

async function isDemoPinHash(stored) {
  if (typeof stored !== 'string' || !stored.startsWith('pbkdf2:')) return false;
  const [, salt, hex] = stored.split(':');
  if (!salt || !hex) return false;
  const actual = Buffer.from(await pbkdf2Hex(DEMO_PIN, salt), 'hex');
  const expected = Buffer.from(hex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// Seed the demo credential when the store has none, and repair it when what is stored is not the
// documented PIN (a store written before the demo PIN was fixed). Verified once per stored value.
async function withDemoCredential(creds) {
  const c = creds && typeof creds === 'object' ? { ...creds } : {};
  const stored = DEMO_CRED_KEYS.map((k) => c[k]).find(Boolean);
  const consistent = DEMO_CRED_KEYS.every((k) => c[k] === stored);
  if (stored && consistent && (stored === knownGoodDemoHash || (await isDemoPinHash(stored)))) {
    knownGoodDemoHash = stored;
    return c;
  }
  const hash = await demoCredentialHash();
  for (const k of DEMO_CRED_KEYS) c[k] = hash;
  knownGoodDemoHash = hash;
  return c;
}

let redisClient;

function getRedis() {
  if (redisClient !== undefined) return redisClient;
  redisClient = null;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    try {
      const { Redis } = require('@upstash/redis');
      redisClient = new Redis({ url, token });
    } catch (err) {
      console.warn('Persistent store unavailable, using file storage:', err?.message);
      redisClient = null;
    }
  }
  return redisClient;
}

function isPersistent() {
  return Boolean(getRedis()) || !isVercel;
}

async function ensureDB() {
  try {
    await fs.access(DB_DIR);
  } catch {
    await fs.mkdir(DB_DIR, { recursive: true });
  }
  const defaults = [
    [DB_FILE, {}],
    [CREDS_FILE, {}],
    [USERS_FILE, DEFAULT_DEMO_USERS],
    [TICKETS_FILE, []],
  ];
  for (const [file, value] of defaults) {
    try {
      await fs.access(file);
    } catch {
      await fs.writeFile(file, JSON.stringify(value, null, 2));
    }
  }
}

async function readFileJSON(file, fallback) {
  await ensureDB();
  try {
    return JSON.parse(await fs.readFile(file, 'utf-8'));
  } catch {
    return fallback;
  }
}

async function writeFileJSON(file, value) {
  await ensureDB();
  await fs.writeFile(file, JSON.stringify(value, null, 2));
}

async function getUserData(username) {
  if (!username) return null;
  const redis = getRedis();
  if (redis) {
    const value = await redis.get(userDataKey(username));
    return value ?? null;
  }
  const db = await readFileJSON(DB_FILE, {});
  return db[username] || null;
}

async function saveUserData(username, userData) {
  if (!username) return;
  const redis = getRedis();
  if (redis) {
    if (userData === undefined || userData === null) {
      await redis.del(userDataKey(username));
    } else {
      await redis.set(userDataKey(username), userData);
    }
    return;
  }
  const db = await readFileJSON(DB_FILE, {});
  if (userData === undefined || userData === null) {
    delete db[username];
  } else {
    db[username] = userData;
  }
  await writeFileJSON(DB_FILE, db);
}

async function getCredentials() {
  const redis = getRedis();
  if (redis) return withDemoCredential((await redis.get(KEY_CREDS)) || {});
  return withDemoCredential(await readFileJSON(CREDS_FILE, {}));
}

async function saveCredentials(creds) {
  const redis = getRedis();
  if (redis) {
    await redis.set(KEY_CREDS, creds);
    return;
  }
  await writeFileJSON(CREDS_FILE, creds);
}

async function getUsers() {
  const redis = getRedis();
  if (redis) {
    const users = await redis.get(KEY_USERS);
    return users && typeof users === 'object' ? { ...DEFAULT_DEMO_USERS, ...users } : { ...DEFAULT_DEMO_USERS };
  }
  return readFileJSON(USERS_FILE, { ...DEFAULT_DEMO_USERS });
}

async function saveUsers(users) {
  const redis = getRedis();
  if (redis) {
    await redis.set(KEY_USERS, users);
    return;
  }
  await writeFileJSON(USERS_FILE, users);
}

async function addSupportTicket(ticket) {
  const redis = getRedis();
  if (redis) {
    await redis.lpush(KEY_TICKETS, ticket);
    await redis.ltrim(KEY_TICKETS, 0, 4999);
    return ticket;
  }
  const tickets = await readFileJSON(TICKETS_FILE, []);
  tickets.unshift(ticket);
  await writeFileJSON(TICKETS_FILE, tickets.slice(0, 5000));
  return ticket;
}

async function getSupportTickets() {
  const redis = getRedis();
  if (redis) return (await redis.lrange(KEY_TICKETS, 0, -1)) || [];
  return readFileJSON(TICKETS_FILE, []);
}

async function saveSupportTickets(tickets) {
  const redis = getRedis();
  if (redis) {
    await redis.del(KEY_TICKETS);
    if (tickets.length) await redis.rpush(KEY_TICKETS, ...tickets);
    return;
  }
  await writeFileJSON(TICKETS_FILE, tickets);
}

// One-time PIN-recovery codes (hashed, short-lived). Kept apart from credentials so a code store
// problem can never corrupt PIN hashes.
async function getRecoveryCodes() {
  const redis = getRedis();
  if (redis) return (await redis.get(KEY_RECOVERY)) || {};
  return readFileJSON(RECOVERY_FILE, {});
}

async function saveRecoveryCodes(codes) {
  const redis = getRedis();
  if (redis) {
    await redis.set(KEY_RECOVERY, codes);
    return;
  }
  await writeFileJSON(RECOVERY_FILE, codes);
}

module.exports = {
  getRecoveryCodes,
  saveRecoveryCodes,
  getUserData,
  saveUserData,
  getCredentials,
  saveCredentials,
  getUsers,
  saveUsers,
  addSupportTicket,
  getSupportTickets,
  saveSupportTickets,
  isPersistent,
  DEMO_PIN,
};
