/**
 * API Service Layer (Mock Backend)
 * 
 * This file serves as the abstraction layer between the React application
 * and the data storage. Currently, it uses localStorage to persist data,
 * but wraps all calls in Promises with artificial delays to simulate a real
 * network environment.
 * 
 * When migrating to a real backend (Node.js, Firebase, etc.), simply 
 * replace these functions with actual `fetch` or `axios` calls.
 */

import CryptoJS from 'crypto-js';
import glossaryV2 from './glossary_v2.json';
import { forgetDeviceData as purgeDeviceData } from '@/shared/lib/utils/deviceData';
import { readRetryAfter } from '@/shared/lib/retryWait';

const NETWORK_DELAY_MS = 300;
const SECRET_KEY = "hayat_finance_local_secret_key";

// finance_app_credentials was removed to resolve N1 security finding.
// PIN Hashes (acting as AES keys) are no longer stored indefinitely in localStorage.

let inMemorySessionKey = null;
// Vault keys are kept per identity so one account's key can never decrypt another's data.
const identitySessionKeys = new Map();
let activeIdentity = null;

export const setIdentitySessionKey = (identity, key) => {
  if (!identity) return;
  const id = String(identity).trim().normalize('NFC').toLowerCase();
  if (key) identitySessionKeys.set(id, key);
  else identitySessionKeys.delete(id);
};

export const getIdentitySessionKey = (identity) => {
  if (!identity) return null;
  return identitySessionKeys.get(String(identity).trim().normalize('NFC').toLowerCase()) || null;
};

/**
 * Resolves the vault key for an identity, but ONLY for the identity that is currently active.
 * Cached keys let a returning user read data their own key decrypts (e.g. right after login, or
 * when sessionStorage was wiped), yet the active-identity check stops Account B from ever using
 * Account A's cached key to read Account A's blob.
 */
export const resolveVaultKey = (identity) => {
  const norm = (v) => String(v || '').trim().normalize('NFC').toLowerCase();
  const target = norm(identity);
  if (!target) return null;

  const candidates = new Set([target]);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const list = JSON.parse(window.localStorage.getItem('finance_app_users_list') || '[]');
      if (Array.isArray(list)) {
        const match = list.find(
          (u) => u && ((u.id && norm(u.id) === target) || (u.name && norm(u.name) === target))
        );
        if (match) {
          if (match.id) candidates.add(norm(match.id));
          if (match.name) candidates.add(norm(match.name));
        }
      }
    } catch (e) {}
  }

  if (!activeIdentity || !candidates.has(activeIdentity)) return null;
  for (const candidate of candidates) {
    const key = identitySessionKeys.get(candidate);
    if (key) return key;
  }
  return null;
};

export const setActiveIdentity = (identity) => {
  activeIdentity = identity ? String(identity).trim().normalize('NFC').toLowerCase() : null;
};

// Round 9 (keyless-tab fix): a session key is only a *vault* key when sign-in derived it from the
// PIN and the server's keySalt. Only vault keys may encrypt a local copy of financial data.
const SESSION_KEY_KIND = 'finance_app_session_key_kind';
let inMemorySessionKeyKind = null;

export const setSessionKey = (key, kind = null) => {
  inMemorySessionKey = key || null;
  inMemorySessionKeyKind = key && kind === 'vault' ? 'vault' : null;
  if (typeof window !== 'undefined') {
    try {
      if (key) {
        window.sessionStorage.setItem('finance_app_session_key', key);
      } else {
        window.sessionStorage.removeItem('finance_app_session_key');
      }
      if (key && kind === 'vault') {
        window.sessionStorage.setItem(SESSION_KEY_KIND, 'vault');
      } else {
        window.sessionStorage.removeItem(SESSION_KEY_KIND);
      }
    } catch (e) {}
  }
};

/** Stores the key derived at sign-in (PBKDF2 of the PIN with the server keySalt). */
export const setVaultSessionKey = (key) => setSessionKey(key, 'vault');

export const getSessionKey = () => {
  if (typeof window !== 'undefined') {
    try {
      const key = window.sessionStorage.getItem('finance_app_session_key');
      if (key && key !== 'null') {
        inMemorySessionKey = key;
        return key;
      }
    } catch (e) {}
  }
  return inMemorySessionKey;
};

const getSessionKeyKind = () => {
  if (typeof window !== 'undefined') {
    try {
      if (window.sessionStorage.getItem('finance_app_session_key')) {
        return window.sessionStorage.getItem(SESSION_KEY_KIND) === 'vault' ? 'vault' : null;
      }
    } catch (e) {}
  }
  return inMemorySessionKeyKind;
};

/**
 * The only key a local copy of financial data may be encrypted with: the vault key derived at
 * sign-in. Never the bundle literal, and never a key derived from the default PIN 0000 and the
 * stored salt: both can be reproduced from the device files alone. Returns null in a tab that has no
 * vault key (a second tab starts with an empty sessionStorage); callers then skip the local write
 * and rely on the server copy.
 */
export const getLocalVaultKey = (...identities) => {
  for (const identity of identities) {
    const key = identity ? resolveVaultKey(identity) : null;
    if (key && key !== SECRET_KEY) return key;
  }
  const sessionKey = getSessionKey();
  if (!sessionKey || sessionKey === SECRET_KEY) return null;
  return getSessionKeyKind() === 'vault' ? sessionKey : null;
};

const readStoredCurrentUser = () => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return JSON.parse(window.localStorage.getItem('finance_app_current_user') || 'null');
  } catch (e) {
    return null;
  }
};

/** True when this tab can encrypt the user's local copy. */
export const hasLocalVaultKey = (user) => {
  const stored = readStoredCurrentUser();
  return Boolean(getLocalVaultKey(user?.id, user?.name, activeIdentity, stored?.id, stored?.name));
};

/**
 * Whether to offer the lock screen so the PIN can re-derive the vault key: a signed-in user with a
 * server salt, in a tab that has no vault key. Without a salt there is nothing to derive.
 */
export const shouldOfferVaultUnlock = (user) => {
  if (!user || !(user.id || user.name)) return false;
  const stored = readStoredCurrentUser();
  const sameUser = stored && ((user.id && stored.id === user.id) || (user.name && stored.name === user.name));
  const salt = user.salt || (sameUser ? stored.salt : null);
  return Boolean(salt) && !hasLocalVaultKey(user);
};

/**
 * Writes the encrypted local copy of a user's financial data under the vault key, to both the id
 * and the name slot. Writes nothing (and leaves any existing copy untouched) when this tab has no
 * vault key. Returns true when a copy was written.
 */
export const writeLocalFinancialCopy = (userName, jsonString) => {
  if (!userName || typeof window === 'undefined' || !window.localStorage) return false;
  const currUser = readStoredCurrentUser();
  const key = getLocalVaultKey(userName, activeIdentity, currUser?.id, currUser?.name);
  if (!key) return false;
  const finalString = CryptoJS.AES.encrypt(jsonString, key).toString();
  const local = window.localStorage;
  local.setItem(`finance_app_data_${userName}`, finalString);
  try {
    if (currUser) {
      if (currUser.id === userName && currUser.name) {
        local.setItem(`finance_app_data_${currUser.name}`, finalString);
      } else if (currUser.name === userName && currUser.id) {
        local.setItem(`finance_app_data_${currUser.id}`, finalString);
      }
    }
  } catch (e) {}
  return true;
};

/**
 * B-01: after a PIN change, moves this identity's local copy from the old vault key to the new one.
 * A slot that no old key opens is replaced by the server copy written under the new key; when there is
 * no server copy either, the slot is left untouched and counted in `kept`. Never logs the contents.
 */
const reencryptLocalCopies = async ({ identities, oldKeys, newKey, serverIdentity }) => {
  if (typeof window === 'undefined' || !window.localStorage) return { kept: 0 };
  const local = window.localStorage;
  const slots = [...new Set(identities.filter(Boolean).map((i) => `finance_app_data_${i}`))];
  let serverJson; // undefined: not fetched yet; null: no server copy
  const serverCopy = async () => {
    if (serverJson !== undefined) return serverJson;
    serverJson = null;
    try {
      const res = await fetch('/api/user/data', { cache: 'no-store', headers: { 'x-user-id': serverIdentity } });
      if (res.ok) {
        const body = await res.json();
        if (body && typeof body === 'object') serverJson = JSON.stringify(body);
      }
    } catch (e) {}
    return serverJson;
  };
  let kept = 0;
  for (const slot of slots) {
    const blob = local.getItem(slot);
    if (!blob || !blob.startsWith('U2FsdGVkX1')) continue; // empty, or not an encrypted copy
    let plain = '';
    for (const k of oldKeys) {
      try {
        const out = CryptoJS.AES.decrypt(blob, k).toString(CryptoJS.enc.Utf8);
        if (out && out.trim().startsWith('{')) {
          plain = out;
          break;
        }
      } catch (e) {}
    }
    if (!plain) plain = (await serverCopy()) || '';
    let rewritten = false;
    if (plain) {
      try {
        // Overwrites the old (or unreadable) blob only once the new ciphertext is in hand.
        local.setItem(slot, CryptoJS.AES.encrypt(plain, newKey).toString());
        rewritten = true;
      } catch (e) {}
    }
    if (!rewritten) kept += 1;
  }
  return { kept };
};

/** @param {string} name @param {string|null} [id] */
export const getStoredPinHash = (name, id = '') => {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const usersStr = window.localStorage.getItem('finance_app_users_list');
      const normTarget = (name || '').trim().normalize('NFC').toLowerCase();
      if (usersStr) {
        let users = [];
        try {
          const parsed = JSON.parse(usersStr);
          users = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          users = [];
        }
        const u = users.find(x => 
          x && (
            (id && x.id && x.id === id) ||
            (normTarget && (x.name || '').trim().normalize('NFC').toLowerCase() === normTarget)
          )
        );
        // SEC-02: only the vault (data-encryption) key may be cached; never a credential hash.
        if (u && u.pin && u.pin.startsWith('pbkdf2-vault:')) return u.pin;
      }
      const currentMetaStr = window.localStorage.getItem('finance_app_current_user');
      if (currentMetaStr) {
        const currentMeta = JSON.parse(currentMetaStr);
        const normMeta = (currentMeta.name || '').trim().normalize('NFC').toLowerCase();
        if ((id && currentMeta.id && currentMeta.id === id) || (normTarget && normMeta === normTarget)) {
          if (currentMeta.pin && currentMeta.pin.startsWith('pbkdf2-vault:')) return currentMeta.pin;
        }
      }
    } catch (e) {}
  }
  return null;
};


// The server names the KDF salt `keySalt` (SEC-02: it is not the PIN hash). `salt` is accepted
// for compatibility with older responses and existing tests.
const sessionSalt = (data) => (data && (data.keySalt || data.salt)) || null;

export const hashPinSha256 = async (pin) => {
  if (!pin) return '';
  const msgUint8 = new TextEncoder().encode(pin.trim().normalize('NFC'));
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
};

/**
 * PIN hashing infrastructure - PBKDF2 with Salt for enhanced security.
 * @param {string} pin
 * @param {string|null} [providedSalt]
 * @returns {Promise<string>}
 */
export const hashPin = async (pin, providedSalt = null) => {
  if (!pin) return '';
  const encoder = new TextEncoder();
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  let saltArray;
  const isHexSalt = typeof providedSalt === 'string' && providedSalt.length >= 2 && providedSalt.length % 2 === 0 && /^[0-9a-fA-F]+$/.test(providedSalt);
  if (isHexSalt) {
    saltArray = new Uint8Array(providedSalt.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
  } else if (providedSalt) {
    saltArray = encoder.encode(String(providedSalt));
  } else {
    saltArray = crypto.getRandomValues(new Uint8Array(16));
  }

  const hashBuffer = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltArray,
      iterations: 100000,
      hash: 'SHA-256'
    },
    passwordKey,
    256
  );

  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  const saltHex = Array.from(saltArray).map(b => b.toString(16).padStart(2, '0')).join('');
  
  return `pbkdf2:${saltHex}:${hashHex}`;
};

export const verifyPin = async (rawPin, _storedHash, name, id = '') => {
  const normalizedPin = (rawPin || '').trim().normalize('NFC');
  if (!normalizedPin || !name) return { matches: false, needsUpgrade: false };
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, pin: normalizedPin, ...(id ? { id } : {}) })
    });
    if (!res.ok) {
      // Say why it failed, so a lock screen can tell a wrong PIN from a lockout or an outage.
      let code = null;
      let message = null;
      let body = null;
      try {
        body = await res.json();
        code = body?.code || null;
        message = body?.error || null;
      } catch (e) {}
      return {
        matches: false,
        needsUpgrade: false,
        error: res.status === 429 ? 'locked' : 'invalid',
        code,
        message,
        retryAfter: res.status === 429 ? readRetryAfter(res, body) : null,
      };
    }
    const data = await res.json();
    if (sessionSalt(data)) {
      const vaultKey = await hashPin(normalizedPin, sessionSalt(data));
      setVaultSessionKey(vaultKey);
      if (name) {
        setIdentitySessionKey(name, vaultKey);
        if (id) setIdentitySessionKey(id, vaultKey);
        setActiveIdentity(name);
      }
    }
    return { matches: true, needsUpgrade: false };
  } catch (e) {
    return { matches: false, needsUpgrade: false, error: 'network' };
  }
};


// Helper to simulate network latency
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const parseStoredArray = (raw) => {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
};

export const api = {
  hashPin,
  hashPinSha256,
  verifyPin,
  getStoredPinHash,
  // --- Auth Service ---
  
  async getSession() {
    await delay(NETWORK_DELAY_MS);
    
    let user = null;
    let serverReachable = false;
    try {
      const res = await fetch('/api/auth', { method: 'GET' });
      serverReachable = res.ok;
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.name) {
          user = { 
            name: data.name, 
            role: data.role || 'user', 
            status: 'active', 
            id: data.id || null,
            email: data.email || '',
            disabledModules: {},
            created_at: new Date().toISOString(),
            last_active: new Date().toISOString()
          };
          if (sessionSalt(data)) {
            user.salt = sessionSalt(data);
          }
        }
      }
    } catch (err) {
      console.error('Failed to get session from server', err);
    }

    if (!user && serverReachable) {
      // The server says there is no session. Clear the stale identity so a cached vault key can
      // never be reused, but keep the encrypted data blobs (they are unreadable without the key).
      if (typeof window !== 'undefined') window.localStorage.removeItem('finance_app_current_user');
      setActiveIdentity(null);
      return null;
    }

    if (!user) {
      const userStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
      if (userStr) {
        try {
          user = JSON.parse(userStr);
        } catch (e) {}
      }
    }

    if (!user) return null;

    // SEC-02: a hash persisted by an older build is dead weight (PINs can't be re-derived from it
    // and it enables offline guessing). Purge it on sight.
    if (user && typeof user.pin === 'string' && user.pin.startsWith('pbkdf2:')) {
      delete user.pin;
    }

    // Normalize properties
    user.role = user.role || 'user';
    user.status = user.status || 'active';
    user.disabledModules = user.disabledModules || {};
    
    // UUID Migration & Persistent Decoupling
    const local = (typeof window !== 'undefined' ? window.localStorage : null);
    if (local) {
      try {
        const normTarget = (user.name || '').trim().normalize('NFC').toLowerCase();

        // 1. Recover existing ID from current_user if matching
        const currUserStr = local.getItem('finance_app_current_user');
        if (currUserStr) {
          try {
            const curr = JSON.parse(currUserStr);
            const normCurr = (curr?.name || '').trim().normalize('NFC').toLowerCase();
            if (curr?.id && (normCurr === normTarget || (user.id && curr.id === user.id))) {
              if (!user.id) user.id = curr.id;
              if (curr.pinLength) user.pinLength = curr.pinLength;
              if (curr.hasCustomPin !== undefined) user.hasCustomPin = curr.hasCustomPin;
              if (curr.created_at) user.created_at = curr.created_at;
              if (curr.salt && !user.salt) user.salt = curr.salt;
              if (curr.email && !user.email) user.email = curr.email;
              if (curr.role && curr.role !== 'user' && !serverReachable) user.role = curr.role;
            }
          } catch (e) {}
        }

        // 2. Recover existing ID from users_list if matching
        const listStr = local.getItem('finance_app_users_list');
        if (listStr) {
          const parsed = JSON.parse(listStr);
          const list = Array.isArray(parsed) ? parsed : [];
          const found = list.find(u => 
            u && (
              (user.id && u.id && u.id === user.id) ||
              (normTarget && (u.name || '').trim().normalize('NFC').toLowerCase() === normTarget)
            )
          );
          if (found) {
            if (found.id && !user.id) user.id = found.id;
            if (found.pinLength) user.pinLength = found.pinLength;
            if (found.hasCustomPin !== undefined && user.hasCustomPin === undefined) user.hasCustomPin = found.hasCustomPin;
            if (found.created_at) user.created_at = found.created_at;
            if (found.salt && !user.salt) user.salt = found.salt;
            if (found.email && !user.email) user.email = found.email;
            if (found.role && !serverReachable) user.role = found.role;
          }
        }
      } catch (e) {}
    }
    if (!user.id) {
      user.id = crypto.randomUUID();
    }

    // Restore session encryption key safely without poisoning custom-PIN accounts with '0000'

    // Always ensure user.id is persisted into localStorage structures (omitting PIN hash per N1)
    if (local && user.id) {
      try {
        const { pin: _omitSessionPin, ...safeSessionUser } = user;
        local.setItem('finance_app_current_user', JSON.stringify(safeSessionUser));
        const listStr = local.getItem('finance_app_users_list');
        if (listStr) {
          const parsed = JSON.parse(listStr);
          const list = Array.isArray(parsed) ? parsed : [];
          let listModified = false;
          const updatedList = list.map(u => {
            if (u && u.name === user.name && (!u.id || u.id !== user.id)) {
              listModified = true;
              return { ...u, id: user.id };
            }
            return u;
          });
          if (listModified) {
            local.setItem('finance_app_users_list', JSON.stringify(updatedList));
          }
        }
      } catch (e) {}
    }
    
    return user;
  },

  async login(name, pin) {
    const normalizedPin = pin ? pin.trim().normalize('NFC') : '';

    // A different person is signing in: drop the previous user's in-memory vault key first.
    const previousUserStr = typeof window !== 'undefined' && window.localStorage
      ? window.localStorage.getItem('finance_app_current_user')
      : null;
    if (previousUserStr) {
      try {
        const previous = JSON.parse(previousUserStr);
        const incoming = (name || '').trim().normalize('NFC').toLowerCase();
        const previousName = (previous?.name || '').trim().normalize('NFC').toLowerCase();
        if (previousName && previousName !== incoming) {
          setSessionKey(null);
          setActiveIdentity(null);
        }
      } catch (e) {
        setSessionKey(null);
      }
    }

    // Lookup existing user to preserve their UUID and credentials, else defer to server canonical ID
    const local = (typeof window !== 'undefined' ? window.localStorage : null);
    const usersStr = local ? local.getItem('finance_app_users_list') : null;
    const fallbackGeneratedId = crypto.randomUUID();
    let clientExistingId = undefined;
    let users = [];
    let existingUser = null;
    const normName = (name || '').trim().normalize('NFC').toLowerCase();
    if (usersStr) {
      try {
        const parsed = JSON.parse(usersStr);
        users = Array.isArray(parsed) ? parsed : [];
        existingUser = users.find(
          u =>
            u &&
            ((u.name || '').trim().normalize('NFC').toLowerCase() === normName ||
              (u.email || '').trim().normalize('NFC').toLowerCase() === normName)
        );
        if (existingUser && existingUser.id) {
          clientExistingId = existingUser.id;
        }
      } catch (e) {}
    }

    const effectiveLoginName = existingUser?.name || name;

    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: effectiveLoginName,
        pin: normalizedPin,
        ...(clientExistingId ? { id: clientExistingId } : {})
      })
    });

    if (!res.ok) {
      let message = 'Login failed';
      let errData = null;
      try {
        errData = await res.json();
        if (errData?.error) message = errData.error;
        if (errData?.migratable) {
          // Legacy account without a PIN: let the UI offer first-time PIN setup.
          const error = new Error(message);
          // @ts-ignore - additive metadata on the thrown error
          error.code = 'legacyPin';
          // @ts-ignore
          error.migratable = true;
          // @ts-ignore
          error.loginName = effectiveLoginName;
          throw error;
        }
      } catch (e) {
        if (e && e.code === 'legacyPin') throw e;
      }
      const loginError = new Error(message);
      // @ts-ignore - server code, and how long to wait after too many attempts (sign-in countdown)
      loginError.code = errData?.code || null;
      // @ts-ignore
      loginError.retryAfter = res.status === 429 ? readRetryAfter(res, errData) : null;
      throw loginError;
    }
    
    const data = await res.json();
    const serverSalt = sessionSalt(data) || data.salt || null;
    const finalId = data.id || clientExistingId || fallbackGeneratedId;
    const resolvedPinLength = normalizedPin.length >= 4 
      ? normalizedPin.length 
      : existingUser?.pinLength;

    const user = { 
      name: data.name || effectiveLoginName, 
      role: data.role || existingUser?.role || 'user', 
      status: existingUser?.status || 'active', 
      id: finalId,
      email: data.email || existingUser?.email || '',
      salt: serverSalt || existingUser?.salt || undefined,
      pinLength: resolvedPinLength,
      hasCustomPin: effectiveLoginName.toLowerCase() !== 'user',
      disabledModules: existingUser?.disabledModules || {},
      created_at: existingUser?.created_at || new Date().toISOString(),
      last_active: new Date().toISOString()
    };
    
    if (local) {
      local.setItem('finance_app_current_user', JSON.stringify(user));
      const idx = users.findIndex(
        u =>
          u &&
          ((u.name || '').trim().normalize('NFC').toLowerCase() === normName ||
            (u.email || '').trim().normalize('NFC').toLowerCase() === normName)
      );
      if (idx !== -1) {
        users[idx] = {
          ...users[idx],
          id: finalId,
          email: user.email || users[idx].email || '',
          salt: user.salt || users[idx].salt,
          pin: undefined,
          pinLength: resolvedPinLength,
          hasCustomPin: user.hasCustomPin,
        };
        delete users[idx].hideFromLogin;
      } else {
        users.push({ ...user });
      }
      local.setItem('finance_app_users_list', JSON.stringify(users));
    }
    
    if (serverSalt && normalizedPin) {
      const vaultKey = await hashPin(normalizedPin, serverSalt);
      setVaultSessionKey(vaultKey);
      setIdentitySessionKey(user.name, vaultKey);
      setIdentitySessionKey(user.id, vaultKey);
      setActiveIdentity(user.name);
      if (typeof window !== 'undefined' && window.sessionStorage) {
        try {
          window.sessionStorage.setItem('finance_app_active_identity', user.name);
        } catch (e) {}
      }
    }
    
    return user;
  },

  /**
   * @param {Object} params
   * @param {string} params.name
   * @param {string} [params.email]
   * @param {string} [params.pin]
   * @param {string} [params.role]
   * @param {string} [params.adminKey]
   */
  async register({ name, email, pin, role = 'user', adminKey = undefined }) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    let users = parseStoredArray(usersStr);
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) throw new Error('Valid name is required');
    if (name.length > 50) throw new Error('Name exceeds 50 characters');
    const normName = name.trim().normalize('NFC').toLowerCase();
    const normEmail = email ? String(email).trim().normalize('NFC').toLowerCase() : '';
    const normalizedPin = pin != null ? String(pin).trim().normalize('NFC') : '';
    const newId = crypto.randomUUID();

    const existingUser = users.find(u => u && (u.name || '').trim().normalize('NFC').toLowerCase() === normName);
    if (existingUser) {
      if (existingUser.hideFromLogin) {
        return this.login(existingUser.name, normalizedPin);
      } else {
        throw new Error(
          (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_lang') === 'en'
            ? 'User already exists'
            : 'اسم المستخدم مسجل بالفعل'
        );
      }
    }

    if (normEmail) {
      const existingEmail = users.find(u => u && (u.email || '').trim().normalize('NFC').toLowerCase() === normEmail && !u.hideFromLogin);
      if (existingEmail) {
        throw new Error(
          (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_lang') === 'en'
            ? 'This email is already associated with another account'
            : 'هذا البريد الإلكتروني مسجل بالفعل بحساب آخر'
        );
      }
    }
    
    // Elevated role validation is enforced strictly server-side via ADMIN_ACTIVATION_KEY / admin session in /api/auth
    if (role !== 'user' && (!adminKey || typeof adminKey !== 'string' || !adminKey.trim())) {
      throw new Error('Valid Admin Activation Key is required');
    }
    
    // Call backend to register credentials
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, pin: normalizedPin, id: newId, isRegister: true, role, adminKey })
    });
    
    if (!res.ok) {
       let errorMsg = 'Failed to register on backend';
       try {
         const errData = await res.json();
         if (errData?.error) errorMsg = errData.error;
       } catch (e) {}
       throw new Error(errorMsg);
    }
    
    const data = await res.json();
    
    const newUser = {
      id: data.id || newId,
      name,
      email,
      role: data.role || role,
      status: 'active',
      salt: sessionSalt(data) || undefined,
      pinLength: normalizedPin.length || 4,
      hasCustomPin: Boolean(normalizedPin && normalizedPin !== '0000' && normName !== 'user'),
      disabledModules: {},
      last_active: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    
    users.push(newUser);
    
    const { pin: _omitSessionPin, ...sessionUserMeta } = newUser;
    (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem('finance_app_users_list', JSON.stringify(users));
    (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem('finance_app_current_user', JSON.stringify(sessionUserMeta));
    
    if (sessionSalt(data) && normalizedPin) {
      const vaultKey = await hashPin(normalizedPin, sessionSalt(data));
      setVaultSessionKey(vaultKey);
      setIdentitySessionKey(newUser.name, vaultKey);
      setIdentitySessionKey(newUser.id, vaultKey);
      setActiveIdentity(newUser.name);
    }
    
    // Write registration log
    this.addAuditLog(newUser.name, 'register', `New user registered with role: ${role}`);
    
    return newUser;
  },

  /**
   * First-time PIN setup for a legacy (PIN-less) account. Returns the same shape as login().
   */
  /**
   * Step 1 of PIN recovery / first-time PIN setup: ask the server to e-mail a one-time code to the
   * account's registered address. Resolves with the server message; rejects with `code`
   * 'recoveryUnavailable' when e-mail delivery is not configured on the server.
   */
  async startPinRecovery({ name, email }) {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'recovery-start',
        name: (name || '').trim().normalize('NFC'),
        ...(email ? { email: String(email).trim().normalize('NFC') } : {}),
      }),
    });
    let data = {};
    try {
      data = await res.json();
    } catch (e) {}
    if (!res.ok) {
      const err = new Error(data?.error || 'Could not send a recovery code.');
      // @ts-ignore - attach the machine-readable reason for the UI
      err.code = data?.code || 'recoveryFailed';
      throw err;
    }
    return data;
  },

  async migrateLegacyAccount({ name, pin, code }) {
    await delay(NETWORK_DELAY_MS);
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'migrate',
        name: (name || '').trim().normalize('NFC'),
        pin: String(pin || '').trim().normalize('NFC'),
        recoveryCode: String(code || '').trim(),
      }),
    });
    if (!res.ok) {
      let message = 'Could not set a PIN for this account.';
      try {
        const errData = await res.json();
        if (errData?.error) message = errData.error;
      } catch (e) {}
      throw new Error(message);
    }
    const data = await res.json();
    const user = {
      name: data.name,
      email: data.email || '',
      role: data.role || 'user',
      id: data.id,
      status: 'active',
      salt: sessionSalt(data) || undefined,
      pinLength: String(pin || '').length || 4,
      hasCustomPin: true,
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString(),
    };
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('finance_app_current_user', JSON.stringify(user));
      const list = parseStoredArray(window.localStorage.getItem('finance_app_users_list'));
      const idx = list.findIndex((u) => u && u.id === user.id);
      if (idx === -1) list.push(user);
      else list[idx] = { ...list[idx], ...user };
      window.localStorage.setItem('finance_app_users_list', JSON.stringify(list));
    }
    if (sessionSalt(data) && pin) {
      const vaultKey = await hashPin(String(pin).trim().normalize('NFC'), sessionSalt(data));
      setVaultSessionKey(vaultKey);
      setIdentitySessionKey(user.name, vaultKey);
      setIdentitySessionKey(user.id, vaultKey);
      setActiveIdentity(user.name);
    }
    return user;
  },

  async logout() {
    // Deliberately NOT clearing the per-identity vault keys: the store re-hydrates right after
    // logout and the same user's data must still decrypt. Nothing is written to storage here.
    setSessionKey(null);
    setActiveIdentity(null);
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        window.sessionStorage.removeItem('finance_app_active_identity');
      } catch (e) {}
    }
    const currentUserStr =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem('finance_app_current_user')
        : null;
    let currentUser = null;
    try {
      currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    } catch (e) {
      currentUser = null;
    }

    // Keep the vault key in memory until the app has finished switching users: the finance store
    // re-hydrates (and must decrypt) *after* logout resolves, and wiping the key here would make
    // the returning user's own data unreadable. The key is dropped once the next user signs in.
    let serverConfirmed = false;
    try {
      const res = await fetch('/api/auth', { method: 'DELETE' });
      serverConfirmed = Boolean(res && res.ok);
    } catch (e) {}

    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem('finance_app_current_user');
      window.localStorage.removeItem('finance_app_data_guest');
      window.localStorage.removeItem('hayat_finance_store_guest');
      window.localStorage.removeItem('hayatech_stockval_session');
      window.localStorage.removeItem('hayatech_stockval_session_guest');
      window.localStorage.removeItem('GUEST_hayatech_stockval_session');
      window.localStorage.removeItem('guest_hayatech_stockval_session');
      window.localStorage.removeItem('hayat_support_tickets');
      window.localStorage.removeItem('finance_app_support_inquiries');
      try {
        const list = parseStoredArray(window.localStorage.getItem('finance_app_users_list'));
        if (list.length) {
          window.localStorage.setItem(
            'finance_app_users_list',
            JSON.stringify(list.map(({ pin: _pin, salt: _salt, ...rest }) => rest))
          );
        }
      } catch (e) {}

      // PRIV-01 (partial): the PIN hash is no longer stored at all (see below), and every
      // credential/PII-bearing guest key is removed above. A user's own encrypted finance store is
      // intentionally KEPT on logout: deleting it would destroy their history whenever the server
      // sync is incomplete, and (worse) any "purge other identities" sweep also wipes a second
      // account's data when it logs out. A per-device "forget my data" action is still required.
    }
    return true;
  },

  /**
   * Explicit "remove my data from this device" (PRIV-01). Unlike logout this is destructive on
   * purpose, so the UI asks for confirmation first. It never calls the server.
   */
  forgetDeviceData(identity) {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    let removed = 0;
    try {
      removed = purgeDeviceData(identity);
    } catch (e) {}
    try {
      window.localStorage.removeItem('finance_app_audit_logs');
      removed += 1;
    } catch (e) {}
    return removed;
  },

  async updatePin(name, newPin, currentPin, recoveryCode) {
    await delay(NETWORK_DELAY_MS);
    const normalizedPin = newPin ? newPin.trim().normalize('NFC') : '';
    const currUserStrForPin = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null }).getItem('finance_app_current_user');
    let userIdForPin = undefined;
    if (currUserStrForPin) {
      try {
        userIdForPin = JSON.parse(currUserStrForPin)?.id;
      } catch (e) {}
    }

    // B-01: the existing local copy is encrypted with the key from the current PIN and the account's
    // current salt. Read that salt (and this tab's vault key) now, before the change replaces them.
    const normTargetForCopy = (name || '').trim().normalize('NFC').toLowerCase();
    const storedForCopy = readStoredCurrentUser();
    const ownsStoredUser = Boolean(
      storedForCopy &&
        ((userIdForPin && storedForCopy.id === userIdForPin) ||
          (storedForCopy.name || '').trim().normalize('NFC').toLowerCase() === normTargetForCopy)
    );
    const listForCopy = parseStoredArray(
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null }).getItem('finance_app_users_list')
    );
    const listedForCopy = listForCopy.find(
      (u) => u && ((userIdForPin && u.id === userIdForPin) || (u.name || '').trim().normalize('NFC').toLowerCase() === normTargetForCopy)
    );
    const oldSaltForCopy = (ownsStoredUser && storedForCopy.salt) || listedForCopy?.salt || null;
    const oldTabKeyForCopy = getLocalVaultKey(name, userIdForPin);

    // Call backend to update PIN
    const res = await fetch('/api/auth', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        newPin: normalizedPin,
        id: userIdForPin,
        ...(currentPin ? { currentPin: String(currentPin).trim().normalize('NFC') } : {}),
        ...(recoveryCode ? { recoveryCode: String(recoveryCode).trim() } : {}),
      })
    });
    
    if (!res.ok) {
      let message = 'Failed to update PIN';
      let code = null;
      let errData = null;
      try {
        errData = await res.json();
        if (errData?.error) message = errData.error;
        code = errData?.code || null;
      } catch (e) {}
      const error = new Error(message);
      // @ts-ignore - server code (currentPinRequired, pinTooWeak, tooManyAttempts, demoPinFixed, ...)
      error.code = code;
      // @ts-ignore
      error.retryAfter = res.status === 429 ? readRetryAfter(res, errData) : null;
      throw error;
    }
    
    const data = await res.json();
    let localCopyKept = false;
    
    if (newPin && sessionSalt(data)) {
      // Re-derive the vault key from the new PIN and the new salt for every handle of this identity,
      // so local copies written after the change use the new key (not a stale per-identity key).
      const pinHash = await hashPin(normalizedPin, sessionSalt(data));
      // B-01: before the new key replaces the old one, re-encrypt the copy already on this device.
      const oldKeys = [];
      if (currentPin && oldSaltForCopy) {
        oldKeys.push(await hashPin(String(currentPin).trim().normalize('NFC'), oldSaltForCopy));
      }
      if (oldTabKeyForCopy) oldKeys.push(oldTabKeyForCopy);
      const { kept } = await reencryptLocalCopies({
        identities: [userIdForPin, name, ownsStoredUser ? storedForCopy.id : null, ownsStoredUser ? storedForCopy.name : null],
        oldKeys,
        newKey: pinHash,
        serverIdentity: userIdForPin || name,
      });
      localCopyKept = kept > 0;
      setVaultSessionKey(pinHash);
      if (name) {
        setIdentitySessionKey(name, pinHash);
        if (userIdForPin) setIdentitySessionKey(userIdForPin, pinHash);
        setActiveIdentity(name);
      }
    }
    

    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = parseStoredArray(usersStr);
    const normTarget = (name || '').trim().normalize('NFC').toLowerCase();
    const hasCustomPin = Boolean(normalizedPin && normalizedPin !== '0000' && normTarget !== 'user');
    const updatedUsers = users.map(u => 
      (u.name || '').trim().normalize('NFC').toLowerCase() === normTarget 
        ? {
            ...u,
            salt: sessionSalt(data) || u.salt,
            pin: undefined,
            pinLength: normalizedPin.length || 4,
            hasCustomPin,
          } 
        : u
    );
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(updatedUsers));
    
    const currUserStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
    if (currUserStr) {
      const currUser = JSON.parse(currUserStr);
      if ((currUser.name || '').trim().normalize('NFC').toLowerCase() === normTarget) {
        const { pin: _omitCurrPin, ...safeCurr } = currUser;
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify({ ...safeCurr, salt: sessionSalt(data) || safeCurr.salt, pinLength: normalizedPin.length || 4, hasCustomPin }));
      }
    }
    this.addAuditLog(name, 'update_pin', 'User updated security PIN');
    // true, or (B-01) an object when a local copy could not be re-encrypted and was left in place.
    return localCopyKept ? { success: true, localCopyKept: true } : true;
  },

  async getAllUsers() {
    await delay(NETWORK_DELAY_MS);
    const local = (typeof window !== 'undefined' ? window.localStorage : null);
    const usersStr = local ? local.getItem('finance_app_users_list') : null;
    const list = parseStoredArray(usersStr);
    let updated = false;
    const safeList = list.map(u => {
      let id = u.id;
      if (!id) {
        id = crypto.randomUUID();
        u.id = id;
        updated = true;
      }
      const { pin, ...safeUser } = u; // Omit legacy plain-text pin
      return {
        ...safeUser,
        id,
        role: u.role || 'user',
        status: u.status || 'active',
        disabledModules: u.disabledModules || {}
      };
    });
    if (updated && local) {
      local.setItem('finance_app_users_list', JSON.stringify(list));
    }
    return safeList;
  },

  // --- Admin Functions ---

  async updateAdminKey(adminName) {
    await delay(NETWORK_DELAY_MS);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem('finance_app_admin_key');
    }
    this.addAuditLog(adminName, 'update_admin_key', 'Admin activation key is managed exclusively via server environment variables');
    return true;
  },

  async updateUserName(adminName, oldName, newName) {
    await delay(NETWORK_DELAY_MS);
    let effectiveAdmin = adminName;
    let effectiveOld = oldName;
    let effectiveNew = newName;
    if (effectiveNew === undefined) {
      effectiveNew = effectiveOld;
      effectiveOld = effectiveAdmin;
    }

    const local = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null });
    const usersStr = local.getItem('finance_app_users_list');
    let users = parseStoredArray(usersStr);

    const normOld = (effectiveOld || '').trim().normalize('NFC').toLowerCase();
    const normNew = (effectiveNew || '').trim().normalize('NFC').toLowerCase();

    if (normOld === normNew) {
      const match = users.find(u => (u.name || '').trim().normalize('NFC').toLowerCase() === normOld);
      return match || true;
    }
    
    const existing = users.find(u => (u.name || '').trim().normalize('NFC').toLowerCase() === normNew);
    if (existing) {
      throw new Error(local.getItem('finance_app_lang') === 'en' ? 'Name already exists' : 'الاسم مستخدم بالفعل');
    }
    
    let index = users.findIndex(u => (u.name || '').trim().normalize('NFC').toLowerCase() === normOld);
    if (index === -1) {
      const currUserStr = local.getItem('finance_app_current_user');
      if (currUserStr) {
        const currUser = JSON.parse(currUserStr);
        if ((currUser.name || '').trim().normalize('NFC').toLowerCase() === normOld || !currUser.name) {
          users.push(currUser);
          index = users.length - 1;
        }
      }
    }

    if (index !== -1) {
      if (!users[index].id) {
        users[index].id = crypto.randomUUID();
      }
      const stableId = users[index].id;
      users[index].name = effectiveNew;
      delete users[index].hideFromLogin;
      local.setItem('finance_app_users_list', JSON.stringify(users));
      
      const currUserStr = local.getItem('finance_app_current_user');
      if (currUserStr) {
        const currUser = JSON.parse(currUserStr);
        if ((currUser.name || '').trim().normalize('NFC').toLowerCase() === normOld || (currUser.id && currUser.id === stableId)) {
          currUser.name = effectiveNew;
          currUser.id = stableId;
          const { pin: _omitCurrPin, ...safeCurrMeta } = currUser;
          local.setItem('finance_app_current_user', JSON.stringify(safeCurrMeta));
        }
      }
      
      // Migrate all user-scoped storage keys from oldName to stableId and newName:
      const storePrefixes = [
        'finance_app_data',
        'finance_app_navMode',
        'hayat_finance_store',
        'hayat-app-storage',
        'hayatech_stockval_session',
        'hayat_slides_completed',
        'hayat_settings',
        'hayat_simulated'
      ];
      storePrefixes.forEach(prefix => {
        const oldBlob = local.getItem(`${prefix}_${effectiveOld}`);
        if (oldBlob) {
          if (stableId) local.setItem(`${prefix}_${stableId}`, oldBlob);
          local.setItem(`${prefix}_${effectiveNew}`, oldBlob);
          local.removeItem(`${prefix}_${effectiveOld}`);
        }
      });
      const oldStockVal = local.getItem(`${effectiveOld}_hayatech_stockval_session`);
      if (oldStockVal) {
        if (stableId) local.setItem(`${stableId}_hayatech_stockval_session`, oldStockVal);
        local.setItem(`${effectiveNew}_hayatech_stockval_session`, oldStockVal);
        local.removeItem(`${effectiveOld}_hayatech_stockval_session`);
      }
      ['portfolios', 'transactions', 'targets', 'incomeTarget', 'costOverrides'].forEach(pfKey => {
        const oldPf = local.getItem(`myportfolios.${pfKey}.v1.${effectiveOld}`);
        if (oldPf) {
          if (stableId) local.setItem(`myportfolios.${pfKey}.v1.${stableId}`, oldPf);
          local.setItem(`myportfolios.${pfKey}.v1.${effectiveNew}`, oldPf);
          local.removeItem(`myportfolios.${pfKey}.v1.${effectiveOld}`);
        }
      });
      
      // Update backend auth and session cookie
      try {
        await fetch('/api/auth', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oldName: effectiveOld, newName: effectiveNew, id: stableId })
        });
      } catch (e) {
        console.error('Failed to update auth session on server', e);
      }

      // Call backend to rename user financial data and prevent old data from being leaked to new signups
      try {
        await fetch('/api/user/data', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oldName: effectiveOld, newName: effectiveNew, id: stableId })
        });
      } catch (e) {
        console.error('Failed to rename backend data', e);
      }

      this.addAuditLog(effectiveAdmin, 'update_name', `User ${effectiveOld} changed name to ${effectiveNew}`);
      const { pin: _omitReturnedPin, ...safeUpdatedUser } = users[index];
      return safeUpdatedUser;
    }
    return false;
  },

  async getAdminKey() {
    await delay(NETWORK_DELAY_MS);
    return '';
  },

  async updateUserRoleAndStatus(adminName, targetName, { role, status, disabledModules }) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = parseStoredArray(usersStr);
    
    const index = users.findIndex(u => u.name === targetName);
    if (index === -1) throw new Error('User not found');
    
    const oldUser = users[index];
    const updatedUser = {
      ...oldUser,
      role: role !== undefined ? role : (oldUser.role || 'user'),
      status: status !== undefined ? status : (oldUser.status || 'active'),
      disabledModules: disabledModules !== undefined ? disabledModules : (oldUser.disabledModules || {})
    };
    
    users[index] = updatedUser;
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(users));
    
    // If the edited user is the current user, update their session
    const currUserStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
    if (currUserStr) {
      const currUser = JSON.parse(currUserStr);
      if (currUser.name === targetName) {
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify(updatedUser));
      }
    }
    
    // Log actions
    if (role && oldUser.role !== role) {
      this.addAuditLog(adminName, 'change_role', `Changed role of user ${targetName} from ${oldUser.role || 'user'} to ${role}`);
    }
    if (status && oldUser.status !== status) {
      this.addAuditLog(adminName, status === 'suspended' ? 'suspend_user' : 'activate_user', `${status === 'suspended' ? 'Suspended' : 'Activated'} account of user ${targetName}`);
    }
    if (disabledModules) {
      this.addAuditLog(adminName, 'update_permissions', `Updated module access permissions for user ${targetName}`);
    }
    
    return updatedUser;
  },

  async createStaffUser(adminName, { name, email, pin, role }) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = parseStoredArray(usersStr);
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) throw new Error('Valid name is required');
    if (name.length > 50) throw new Error('Name exceeds 50 characters');
    const existingUser = users.find(u => u.name.toLowerCase() === name.toLowerCase());
    if (existingUser) {
      throw new Error(
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_lang') === 'en'
          ? 'User already exists'
          : 'اسم المستخدم مسجل بالفعل'
      );
    }
    
    const normalizedPin = pin ? pin.trim().normalize('NFC') : '';
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        pin: normalizedPin,
        id: crypto.randomUUID(),
        isRegister: true,
        createdByAdmin: true,
        role
      })
    });
    if (!res.ok) {
      let message = 'Failed to create account';
      try {
        const errData = await res.json();
        if (errData?.error) message = errData.error;
      } catch (e) {}
      throw new Error(message);
    }
    const created = await res.json();
    const newId = created.id;

    const newUser = { 
      id: newId,
      name, 
      email, 
      role,
      status: 'active',
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    };
    users.push(newUser);
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(users));
    
    // Write registration log
    this.addAuditLog(adminName, 'register', `Created staff account: ${name} with role: ${role}`);
    
    return newUser;
  },

  async deleteUser(adminName, targetName, softDelete = false) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = parseStoredArray(usersStr);
    
    if (softDelete) {
      const updatedUsers = users.map(u => u.name === targetName ? { ...u, hideFromLogin: true } : u);
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(updatedUsers));
      this.addAuditLog(adminName, 'remove_profile', `Removed profile ${targetName} from the onboarding login screen list`);
      return true;
    } else {
      const targetUser = users.find(u => u.name === targetName);
      const filteredUsers = users.filter(u => u.name !== targetName);
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(filteredUsers));
      
      // Clear financial data and scoped storage across all key formats
      if (targetUser) {
        const local = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null });
        const keysToPurge = [targetUser.id, targetUser.name, targetName].filter(Boolean);
        for (const k of keysToPurge) {
          local.removeItem(`finance_app_data_${k}`);
          local.removeItem(`finance_app_navMode_${k}`);
          local.removeItem(`hayat_finance_store_${k}`);
          local.removeItem(`hayat-app-storage_${k}`);
          local.removeItem(`hayatech_stockval_session_${k}`);
          local.removeItem(`${k}_hayatech_stockval_session`);
          local.removeItem(`hayat_slides_completed_${k}`);
          local.removeItem(`myportfolios.portfolios.v1.${k}`);
          local.removeItem(`myportfolios.transactions.v1.${k}`);
          local.removeItem(`myportfolios.targets.v1.${k}`);
          local.removeItem(`myportfolios.incomeTarget.v1.${k}`);
          local.removeItem(`myportfolios.costOverrides.v1.${k}`);
        }
      }
      
      // Clear backend data to prevent cross-account leak if name is reused
      try {
        await fetch('/api/user/data', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetName })
        });
      } catch (e) {
        console.error('Failed to clear backend data for deleted user', e);
      }
      
      this.addAuditLog(adminName, 'delete_user', `Deleted user account and financial records of ${targetName}`);
      return true;
    }
  },

  // --- Audit Logs ---

  addAuditLog(actor, action, details) {
    try {
      const logsStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_audit_logs');
      const logs = parseStoredArray(logsStr);
      logs.unshift({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        actor,
        action,
        details,
        timestamp: new Date().toISOString()
      });
      // Cap logs at 500 records
      if (logs.length > 500) logs.pop();
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_audit_logs', JSON.stringify(logs));
    } catch (e) {
      console.error('Error logging audit action:', e);
    }
  },

  async getAuditLogs() {
    await delay(NETWORK_DELAY_MS);
    const logsStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_audit_logs');
    return logsStr ? JSON.parse(logsStr) : [];
  },

  async clearAuditLogs(adminName) {
    await delay(NETWORK_DELAY_MS);
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_audit_logs', JSON.stringify([]));
    this.addAuditLog(adminName, 'clear_logs', 'Admin cleared system audit trail logs');
    return true;
  },

  // --- Support Inquiries Service ---

  async submitSupportTicket({ name, email, message, category = 'general', subject = '', website = '' }) {
    const isEn = typeof window !== 'undefined' && window.localStorage?.getItem('finance_app_lang') === 'en';
    let res;
    try {
      res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message, category, subject, website })
      });
    } catch (e) {
      throw new Error(isEn ? 'Network error. Your ticket was not sent, please try again.' : 'خطأ في الاتصال. لم يتم إرسال تذكرتك، يرجى المحاولة مرة أخرى.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.id) {
      if (res.status === 400 && data?.fields?.message) {
        throw new Error(isEn ? 'Please describe your request in at least 10 characters.' : 'يرجى وصف طلبك في 10 أحرف على الأقل.');
      }
      if (res.status === 400 && data?.fields?.email) {
        throw new Error(isEn ? 'Please enter a valid email address or phone number.' : 'يرجى إدخال بريد إلكتروني أو رقم هاتف صحيح.');
      }
      throw new Error(
        isEn
          ? 'Your ticket could not be sent. Please email support@hayatfinance.com.'
          : 'تعذر إرسال تذكرتك. يرجى مراسلتنا على support@hayatfinance.com.'
      );
    }
    return data;
  },

  async addSupportInquiry(name, contact, message) {
    return this.submitSupportTicket({ name, email: contact, message, category: 'login' });
  },

  async getSupportInquiries() {
    try {
      const res = await fetch('/api/support', { method: 'GET' });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data?.tickets)
        ? data.tickets.map(t => ({ ...t, userName: t.name, contact: t.email, contactInfo: t.email, timestamp: t.createdAt, status: t.status === 'resolved' ? 'resolved' : 'open' }))
        : [];
    } catch (e) {
      return [];
    }
  },

  async resolveSupportInquiry(adminName, id) {
    const res = await fetch('/api/support', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'resolved' })
    });
    if (!res.ok) throw new Error('Failed to update ticket');
    this.addAuditLog(adminName, 'resolve_support', `Resolved support ticket ${id}`);
    return true;
  },

  async deleteSupportInquiry(adminName, id) {
    await delay(NETWORK_DELAY_MS);
    const inquiriesStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_support_inquiries');
    const inquiries = inquiriesStr ? JSON.parse(inquiriesStr) : [];
    const target = inquiries.find(i => i.id === id);
    const filtered = inquiries.filter(i => i.id !== id);
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_support_inquiries', JSON.stringify(filtered));
    if (target) {
      this.addAuditLog(adminName, 'delete_inquiry', `Deleted support inquiry from ${target.name}`);
    }
    return true;
  },

  // --- Global Settings Toggles ---

  async getGlobalSettings() {
    await delay(NETWORK_DELAY_MS);
    const settingsStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_global_settings');
    const defaultSettings = {
      globalLockSimulator: false,
      globalLockTerminal: false,
      globalLockAdvisors: false,
      globalLockExercises: false,
      requireSessionPin: false
    };
    return settingsStr ? { ...defaultSettings, ...JSON.parse(settingsStr) } : defaultSettings;
  },

  async saveGlobalSettings(adminName, settings) {
    await delay(NETWORK_DELAY_MS);
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_global_settings', JSON.stringify(settings));
    this.addAuditLog(adminName, 'save_global_settings', 'Updated global platform access switches and configurations');
    return settings;
  },

  // --- AI Service (Proxy) ---

  /**
   * @param {Array<Record<string, unknown>>} messages
   * @param {string} [systemInstruction]
   * @param {string} [text]
   * @param {Record<string, unknown> | null} [userProfile]
   */
  async askAI(messages, _legacySystemInstruction, text, userProfile = null) {
    const fetchOpts = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages,
        text,
        userProfile
      })
    };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      fetchOpts.signal = AbortSignal.timeout(15000);
    }

    const res = await fetch('/api/ai', fetchOpts);

    const rawText = typeof res.text === 'function' ? await res.text() : null;
    if (!res.ok) {
      if (typeof rawText === 'string' && rawText.trim()) {
        try {
          const errParsed = JSON.parse(rawText);
          if (
            errParsed &&
            typeof errParsed === 'object' &&
            !Array.isArray(errParsed) &&
            (errParsed.unavailable === true || typeof errParsed.userMessage === 'string')
          ) {
            return errParsed;
          }
        } catch {
          // fall through to standard status error
        }
      }
      throw new Error(`AI proxy returned ${res.status}`);
    }

    if (typeof rawText === 'string') {
      if (!rawText.trim()) {
        return { text: null, unavailable: true, userMessage: null };
      }
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
        if (typeof parsed === 'string' && parsed.trim()) {
          return { text: parsed.trim(), unavailable: false, userMessage: null };
        }
        return { text: null, unavailable: true, userMessage: null };
      } catch {
        return { text: null, unavailable: true, userMessage: null };
      }
    }

    const data = await res.json();
    return data && typeof data === 'object' && !Array.isArray(data)
      ? data
      : { text: null, unavailable: true, userMessage: null };
  },

  // --- Finance Data Service ---

  async getFinancialData(userName) {
    if (!userName || userName === 'guest') return null;
    
    let serverData = null;
    try {
      const res = await fetch('/api/user/data', { 
        cache: 'no-store',
        headers: { 'x-user-id': userName }
      });
      if (res.ok) {
        serverData = await res.json();
      }
    } catch (e) {
      console.error('Failed to load data from backend:', e);
    }
    
    // Also read local cache so newer local changes (e.g. saved right before reload or while serverless /tmp reset) are never lost
    const local = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {} });
    let dataStr = local.getItem(`finance_app_data_${userName}`);

    // If data not found under userName, check for decoupled UUID <-> Name migration
    if (!dataStr && typeof window !== 'undefined' && window.localStorage) {
      try {
        const usersStr = local.getItem('finance_app_users_list');
        const currUserStr = local.getItem('finance_app_current_user');
        const users = parseStoredArray(usersStr);
        const currUser = currUserStr ? JSON.parse(currUserStr) : null;

        // Scenario 1: userName is an ID (UUID), legacy data stored under display name
        const matchById = users.find(u => u.id === userName) || (currUser?.id === userName ? currUser : null);
        if (matchById && matchById.name) {
          const legacyStr = local.getItem(`finance_app_data_${matchById.name}`);
          if (legacyStr) {
            dataStr = legacyStr;
            local.setItem(`finance_app_data_${userName}`, legacyStr);
          }
        }

        // Scenario 2: userName is a display name, data stored under modern user.id
        if (!dataStr) {
          const matchByName = users.find(u => u.name === userName) || (currUser?.name === userName ? currUser : null);
          if (matchByName && matchByName.id) {
            const idStr = local.getItem(`finance_app_data_${matchByName.id}`);
            if (idStr) {
              dataStr = idStr;
            }
          }
        }

        // Scenario 3: Orphaned data blob recovery across UUID regeneration or hard reload
        // Guard against cross-profile data leaks: NEVER copy demo data or another person's blob into a fresh profile.
        if (!dataStr && typeof local.length === 'number') {
          const activeKey = getSessionKey();
          const normStr = (v) => String(v || '').trim().normalize('NFC').toLowerCase();
          const isDemoIdentity = (v) => {
            const l = normStr(v);
            return (
              !l ||
              ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'مستخدم تجريبي', 'guest', 'ضيف', 'user', 'demo-user'].includes(l) ||
              l.includes('demo') ||
              l.includes('تجريب')
            );
          };
          const knownUserKeys = new Set();
          users.forEach(u => {
            if (u?.id && u.id !== userName && u.name !== userName) knownUserKeys.add(`finance_app_data_${u.id}`);
            if (u?.name && u.name !== userName && u.id !== userName) knownUserKeys.add(`finance_app_data_${u.name}`);
          });
          const targetDisplayName = currUser?.name || userName;
          const targetEmail = normStr(currUser?.email);
          const targetIsDemo = isDemoIdentity(targetDisplayName) || isDemoIdentity(userName);

          const isDemoKey = (keyStr) => {
            const suffix = String(keyStr || '').replace(/^finance_app_data_/, '');
            return isDemoIdentity(suffix);
          };

          const matchesTargetOwner = (parsedBlob) => {
            if (!parsedBlob || typeof parsedBlob !== 'object') return false;
            const s = parsedBlob.settings || {};
            const ownerEmail = normStr(s.email);
            const ownerNames = [
              s.fullName,
              [s.firstName, s.lastName].filter(Boolean).join(' '),
              s.firstName,
            ].map(normStr).filter(Boolean);

            if (!targetIsDemo) {
              if (ownerEmail === 'demo@financeos.com' || ownerEmail === 'demo@hayat.com') return false;
              if (ownerNames.some((n) => isDemoIdentity(n))) return false;
            }

            if (targetEmail && ownerEmail && ownerEmail === targetEmail) return true;
            const normTargetName = normStr(targetDisplayName);
            if (normTargetName && ownerNames.includes(normTargetName)) return true;
            return false;
          };

          for (let i = 0; i < local.length; i++) {
            const k = local.key(i);
            if (
              k &&
              k.startsWith('finance_app_data_') &&
              k !== 'finance_app_data_guest' &&
              k !== 'finance_app_data_undefined' &&
              !knownUserKeys.has(k) &&
              (targetIsDemo || !isDemoKey(k))
            ) {
              const candidate = local.getItem(k);
              if (candidate && candidate.length > 50) {
                if (candidate.startsWith('U2FsdGVkX1')) {
                  if (activeKey) {
                    try {
                      const dec = CryptoJS.AES.decrypt(candidate, activeKey).toString(CryptoJS.enc.Utf8);
                      if (dec && (dec.includes('incomeStatement') || dec.includes('balanceSheet') || dec.includes('settings'))) {
                        const parsedDec = JSON.parse(dec);
                        if (matchesTargetOwner(parsedDec)) {
                          dataStr = candidate;
                          local.setItem(`finance_app_data_${userName}`, candidate);
                          break;
                        }
                      }
                    } catch (e) {}
                  }
                } else {
                  try {
                    const parsed = JSON.parse(candidate);
                    if (parsed && (parsed.incomeStatement || parsed.balanceSheet || parsed.settings)) {
                      if (matchesTargetOwner(parsed)) {
                        dataStr = candidate;
                        local.setItem(`finance_app_data_${userName}`, candidate);
                        break;
                      }
                    }
                  } catch (e) {}
                }
              }
            }
          }
        }
      } catch (e) {}
    }

    if (dataStr && dataStr.startsWith('U2FsdGVkX1')) {
      try {
        const tryDecryptWithKey = (k) => {
          if (!k) return '';
          try {
            const out = CryptoJS.AES.decrypt(dataStr, k).toString(CryptoJS.enc.Utf8);
            if (out && out.trim().startsWith('{')) return out;
            return '';
          } catch {
            return '';
          }
        };
        const usersStr = local.getItem('finance_app_users_list');
        const currUserStr = local.getItem('finance_app_current_user');
        const users = parseStoredArray(usersStr);
        const currUser = currUserStr ? JSON.parse(currUserStr) : null;
        const normTarget = (userName || '').trim().normalize('NFC').toLowerCase();
        const uObj = users.find(u => u && (u.id === userName || (u.name || '').trim().normalize('NFC').toLowerCase() === normTarget)) || currUser;
        const userSalt = uObj?.salt || currUser?.salt;
        const isOwner = Boolean(currUser && (currUser.id === userName || (currUser.name || '').trim().normalize('NFC').toLowerCase() === normTarget || (normTarget === 'demo-user' && String(currUser.name || '').toLowerCase() === 'user')));

        const identityKey =
          resolveVaultKey(uObj?.id) ||
          resolveVaultKey(uObj?.name) ||
          resolveVaultKey(normTarget) ||
          resolveVaultKey(activeIdentity) ||
          null;
        let decryptedString = tryDecryptWithKey(identityKey) || tryDecryptWithKey(getSessionKey());
        if (!decryptedString) {
        }
        if (!decryptedString && isOwner) {
          const ownerStoredHash = getStoredPinHash(uObj?.name || currUser?.name, uObj?.id || currUser?.id);
          if (ownerStoredHash) {
            decryptedString = tryDecryptWithKey(ownerStoredHash);
            if (decryptedString) {
              setSessionKey(ownerStoredHash);
            }
          }
        }
        if (!decryptedString && isOwner) {
          decryptedString = tryDecryptWithKey(SECRET_KEY);
        }
        if (decryptedString) {
          dataStr = decryptedString;
        } else {
          console.warn('Security Block: Decryption yielded empty content for user:', userName);
          return serverData || null;
        }
      } catch (decErr) {
        console.warn('Failed to decrypt data for user:', userName, decErr);
        return serverData || null;
      }
    }
    let localData = null;
    try {
      localData = dataStr ? JSON.parse(dataStr) : null;
    } catch (parseErr) {
      console.warn('Failed to parse financial data for user:', userName, parseErr);
    }

    if (localData && serverData) {
      const localTs = Number(localData._updatedAt) || 0;
      const serverTs = Number(serverData._updatedAt) || 0;
      return localTs >= serverTs ? { ...serverData, ...localData } : { ...localData, ...serverData };
    }
    return localData || serverData || null;
  },

  async saveFinancialData(userName, data, deltaPayload = null) {
    if (!userName || userName === 'guest') return data;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return data;

    // Q1 Cross-Account Write Guard:
    // If localStorage already shows a DIFFERENT active user, abort stale saves so Account A's
    // debounced write can never hit Account B's active server cookie or local storage.
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const currStr = window.localStorage.getItem('finance_app_current_user');
        if (currStr) {
          const curr = JSON.parse(currStr);
          const normReq = String(userName).trim().normalize('NFC').toLowerCase();
          const normId = String(curr?.id || '').trim().normalize('NFC').toLowerCase();
          const normName = String(curr?.name || '').trim().normalize('NFC').toLowerCase();
          const isDemoAlias =
            (normReq === 'demo-user' && normName === 'user') ||
            (normReq === 'user' && normId === 'demo-user');
          if ((normId || normName) && normReq !== normId && normReq !== normName && !isDemoAlias) {
            return data;
          }
        }
      } catch (e) {}
    }
    
    const stampedData = data && typeof data === 'object' ? { ...data, _updatedAt: Date.now() } : data;
    // Local cache: only under the vault key. A tab without one (e.g. a second tab) writes no local
    // copy and keeps any existing one intact; the server copy below still persists the data.
    const jsonString = JSON.stringify(stampedData);
    writeLocalFinancialCopy(userName, jsonString);

    let synced = false;
    let syncStatus = 0;
    try {
      const networkBody = deltaPayload
        ? JSON.stringify({ _delta: true, ...deltaPayload, _updatedAt: stampedData._updatedAt })
        : jsonString;
      const res = await fetch('/api/user/data', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-id': userName 
        },
        body: networkBody
      });
      syncStatus = res ? res.status : 0;
      synced = Boolean(res && res.ok);
    } catch (e) {
      console.error('Failed to sync to backend:', e);
      synced = false;
    }
    
    if (stampedData && typeof stampedData === 'object') {
      Object.defineProperty(stampedData, '_synced', { value: synced, enumerable: false, configurable: true });
      Object.defineProperty(stampedData, '_syncStatus', { value: syncStatus, enumerable: false, configurable: true });
    }
    return stampedData;
  },

  saveFinancialDataSync(userName, data, deltaPayload = null) {
    if (!userName || userName === 'guest') return;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    // Q1 Cross-Account Write Guard: never flush Account A's unload payload under Account B's session
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const currStr = window.localStorage.getItem('finance_app_current_user');
        if (!currStr) return;
        const curr = JSON.parse(currStr);
        const normReq = String(userName).trim().normalize('NFC').toLowerCase();
        const normId = String(curr?.id || '').trim().normalize('NFC').toLowerCase();
        const normName = String(curr?.name || '').trim().normalize('NFC').toLowerCase();
        const isDemoAlias =
          (normReq === 'demo-user' && normName === 'user') ||
          (normReq === 'user' && normId === 'demo-user');
        if ((normId || normName) && normReq !== normId && normReq !== normName && !isDemoAlias) {
          return;
        }
      } catch (e) {}
    }
    try {
      const stampedData = data && typeof data === 'object' ? { ...data, _updatedAt: Date.now() } : data;
      const jsonString = JSON.stringify(stampedData);
      // Same rule as saveFinancialData: local copy only under the vault key.
      writeLocalFinancialCopy(userName, jsonString);

      const networkBody = deltaPayload
        ? JSON.stringify({ _delta: true, ...deltaPayload, _updatedAt: stampedData._updatedAt })
        : jsonString;
      // Fire and forget with keepalive so instant page reloads still complete server persistence
      fetch('/api/user/data', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-id': userName 
        },
        body: networkBody,
        keepalive: true
      }).catch(() => {});

    } catch (e) {
      console.error('Failed to sync save financial data:', e);
    }
  },

  // --- Glossary & Terminology Service ---
  async getGlossaryTerms() {
    await delay(NETWORK_DELAY_MS);
    return glossaryV2.faqs_and_terms;
  },

  async getGlossaryTermById(id) {
    await delay(NETWORK_DELAY_MS);
    return glossaryV2.faqs_and_terms.find(item => item.id === id) || null;
  },

  async searchGlossaryTerms(query) {
    await delay(NETWORK_DELAY_MS);
    if (!query) return glossaryV2.faqs_and_terms;
    const s = query.toLowerCase();
    return glossaryV2.faqs_and_terms.filter(item => {
      const matchAr = item.ar_title.toLowerCase().includes(s) || 
                      item.quick_summary.toLowerCase().includes(s) || 
                      item.details.toLowerCase().includes(s);
      const matchEn = item.en_title.toLowerCase().includes(s) || 
                      item.quick_summary.toLowerCase().includes(s) ||
                      item.details.toLowerCase().includes(s);
      const matchTags = item.tags && item.tags.some(tag => tag.toLowerCase().includes(s));
      return matchAr || matchEn || matchTags;
    });
  }
};
