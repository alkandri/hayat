const fs = require('fs/promises');
const path = require('path');

const isVercel = process.env.VERCEL === '1' || process.env.VERCEL;
const DB_DIR = isVercel ? path.join('/tmp', 'data') : path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');
const CREDS_FILE = path.join(DB_DIR, 'credentials.json');
const USERS_FILE = path.join(DB_DIR, 'users.json');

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

async function ensureDB() {
  try {
    await fs.access(DB_DIR);
  } catch {
    await fs.mkdir(DB_DIR, { recursive: true });
  }

  try {
    await fs.access(DB_FILE);
  } catch {
    await fs.writeFile(DB_FILE, JSON.stringify({}));
  }

  try {
    await fs.access(CREDS_FILE);
  } catch {
    await fs.writeFile(CREDS_FILE, JSON.stringify({}));
  }

  try {
    await fs.access(USERS_FILE);
  } catch {
    await fs.writeFile(USERS_FILE, JSON.stringify(DEFAULT_DEMO_USERS, null, 2));
  }
}

async function getUserData(username) {
  await ensureDB();
  const data = await fs.readFile(DB_FILE, 'utf-8');
  const db = JSON.parse(data);
  return db[username] || null;
}

async function saveUserData(username, userData) {
  await ensureDB();
  const data = await fs.readFile(DB_FILE, 'utf-8');
  const db = JSON.parse(data);
  db[username] = userData;
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2));
}

async function getCredentials() {
  await ensureDB();
  const data = await fs.readFile(CREDS_FILE, 'utf-8');
  return JSON.parse(data);
}

async function saveCredentials(creds) {
  await ensureDB();
  await fs.writeFile(CREDS_FILE, JSON.stringify(creds, null, 2));
}

async function getUsers() {
  await ensureDB();
  try {
    const data = await fs.readFile(USERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { ...DEFAULT_DEMO_USERS };
  }
}

async function saveUsers(users) {
  await ensureDB();
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

module.exports = {
  getUserData,
  saveUserData,
  getCredentials,
  saveCredentials,
  getUsers,
  saveUsers,
};
