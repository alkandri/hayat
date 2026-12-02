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

const NETWORK_DELAY_MS = 300;
const SECRET_KEY = "hayat_finance_local_secret_key";

// finance_app_credentials was removed to resolve N1 security finding.
// PIN Hashes (acting as AES keys) are no longer stored indefinitely in localStorage.

let inMemorySessionKey = null;

export const setSessionKey = (key) => {
  inMemorySessionKey = key || null;
  if (typeof window !== 'undefined') {
    try {
      if (key) {
        window.sessionStorage.setItem('finance_app_session_key', key);
      } else {
        window.sessionStorage.removeItem('finance_app_session_key');
      }
    } catch (e) {}
  }
};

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
        if (u && u.pin) return u.pin;
      }
      const currentMetaStr = window.localStorage.getItem('finance_app_current_user');
      if (currentMetaStr) {
        const currentMeta = JSON.parse(currentMetaStr);
        const normMeta = (currentMeta.name || '').trim().normalize('NFC').toLowerCase();
        if ((id && currentMeta.id && currentMeta.id === id) || (normTarget && normMeta === normTarget)) {
          if (currentMeta.pin) return currentMeta.pin;
        }
      }
    } catch (e) {}
  }
  return null;
};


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

export const verifyPin = async (rawPin, storedHash, name, id = '') => {
  const normalizedPin = (rawPin || '').trim().normalize('NFC');
  const targetHash = storedHash || getStoredPinHash(name, id);
  const existingPbkdf2 = targetHash && typeof targetHash === 'string' && targetHash.startsWith('pbkdf2:') ? targetHash : undefined;

  // 1. Try backend authentication first (passing existingHash so cold serverless containers verify & preserve original salt)
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        pin: normalizedPin,
        ...(id ? { id } : {}),
        ...(existingPbkdf2 ? { existingHash: existingPbkdf2 } : {})
      })
    });
    if (res.ok) {
      const data = await res.json();
      const preferredSalt = (existingPbkdf2 ? existingPbkdf2.split(':')[1] : null) || data.salt;
      if (preferredSalt) {
        const pinHash = await hashPin(normalizedPin, preferredSalt);
        if (!existingPbkdf2 || pinHash.split(':')[2] === existingPbkdf2.split(':')[2] || data.salt) {
          setSessionKey(data.salt ? await hashPin(normalizedPin, data.salt) : pinHash);
        }
      }
      return { matches: true, needsUpgrade: false };
    }
  } catch (e) {
    console.warn('Backend verifyPin unreachable, attempting client validation', e);
  }

  // 2. Client-side fallback if backend failed (e.g. 401 or offline or missing credential sync)
  if (targetHash) {
    let clientMatches = false;

    // Check if targetHash is a 64-char SHA-256 hash
    const cleanSha = targetHash.startsWith('sha256:') ? targetHash.slice(7) : targetHash;
    if (cleanSha.length === 64 && /^[0-9a-fA-F]{64}$/.test(cleanSha)) {
      try {
        const computedSha = await hashPinSha256(normalizedPin);
        if (computedSha.toLowerCase() === cleanSha.toLowerCase()) {
          clientMatches = true;
        }
      } catch (err) {}
    } else if (targetHash.startsWith('pbkdf2:')) {
      const parts = targetHash.split(':');
      const salt = parts[1];
      const originalHash = parts[2];
      try {
        const computed = await hashPin(normalizedPin, salt);
        const computedParts = computed.split(':');
        if (computedParts[2] === originalHash) {
          clientMatches = true;
          setSessionKey(computed);
        }
      } catch (err) {}
    } else if (targetHash === normalizedPin) {
      clientMatches = true;
    }

    if (clientMatches) {
      // Auto-upgrade / sync credentials to backend via PUT /api/auth
      try {
        const putRes = await fetch('/api/auth', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            newPin: normalizedPin,
            ...(id ? { id } : {}),
            ...(existingPbkdf2 ? { existingHash: existingPbkdf2 } : {})
          })
        });
        if (putRes.ok) {
          const putData = await putRes.json();
          if (!existingPbkdf2 && putData.salt) {
            const pinHash = await hashPin(normalizedPin, putData.salt);
            setSessionKey(pinHash);
          }
        }
      } catch (e) {}

      if (!getSessionKey()) {
        try {
          const fallbackHash = await hashPin(normalizedPin);
          setSessionKey(fallbackHash);
        } catch (e) {}
      }

      return { matches: true, needsUpgrade: true };
    }
  }

  return { matches: false, needsUpgrade: false };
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
  addSupportInquiry: async (name, contact, msg) => {
    await delay(NETWORK_DELAY_MS);
    console.log("Support inquiry submitted:", { name, contact, msg });
    return { success: true };
  },
  getStoredPinHash,
  // --- Auth Service ---
  
  async getSession() {
    await delay(NETWORK_DELAY_MS);
    
    let user = null;
    try {
      const res = await fetch('/api/auth', { method: 'GET' });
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
          if (data.salt) {
            user.salt = data.salt;
          }
        }
      }
    } catch (err) {
      console.error('Failed to get session from server', err);
    }

    if (!user) {
      // Fallback to localStorage
      const userStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
      if (userStr) {
        try {
          user = JSON.parse(userStr);
        } catch (e) {}
      }
    }

    if (!user) return null;
    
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
              user.id = curr.id;
              if (curr.pin) user.pin = curr.pin;
              if (curr.pinLength) user.pinLength = curr.pinLength;
              if (curr.hasCustomPin !== undefined) user.hasCustomPin = curr.hasCustomPin;
              if (curr.created_at) user.created_at = curr.created_at;
              if (curr.salt && !user.salt) user.salt = curr.salt;
              if (curr.email && !user.email) user.email = curr.email;
              if (curr.role && curr.role !== 'user') user.role = curr.role;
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
            if (found.id) user.id = found.id;
            if (found.pinLength) user.pinLength = found.pinLength;
            if (found.hasCustomPin !== undefined && user.hasCustomPin === undefined) user.hasCustomPin = found.hasCustomPin;
            if (found.created_at) user.created_at = found.created_at;
            if (found.salt && !user.salt) user.salt = found.salt;
            if (found.email && !user.email) user.email = found.email;
            if (found.role) user.role = found.role;
          }
        }
      } catch (e) {}
    }
    if (!user.id) {
      user.id = crypto.randomUUID();
    }

    // Restore session encryption key safely without poisoning custom-PIN accounts with '0000'
    if (!getSessionKey()) {
      const storedHash = getStoredPinHash(user.name, user.id);
      if (storedHash && storedHash.startsWith('pbkdf2:')) {
        setSessionKey(storedHash);
      } else if (user.salt) {
        const isDemoAcct = user.id === 'demo-user' || String(user.id || '').startsWith('demo-') || ['user', 'demo-user', 'guest'].includes(String(user.name || '').toLowerCase());
        if (isDemoAcct || !user.hasCustomPin) {
          try {
            const fallbackKey = await hashPin(isDemoAcct ? '1234' : '0000', user.salt);
            setSessionKey(fallbackKey);
          } catch (e) {}
        }
      }
    }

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
    const localStoredHash = existingUser
      ? getStoredPinHash(existingUser.name, existingUser.id) || existingUser.pin
      : null;

    // Q3 Guard: If account registered with a custom PIN and caller explicitly passed default '0000',
    // block locally so '0000' can never overwrite the user's real PIN during a serverless cold start.
    if (existingUser?.hasCustomPin && pin === '0000') {
      let matchesZeroDefault = false;
      if (localStoredHash && localStoredHash.startsWith('pbkdf2:')) {
        try {
          const p = localStoredHash.split(':');
          const c = await hashPin('0000', p[1]);
          matchesZeroDefault = c.split(':')[2] === p[2];
        } catch (e) {}
      }
      if (!matchesZeroDefault) {
        const isLangEn = local?.getItem('finance_app_lang') === 'en';
        throw new Error(isLangEn ? 'Session PIN is required to sign in' : 'الرمز السري مطلوب لتسجيل الدخول');
      }
    }

    // Call backend API for login
    let res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: effectiveLoginName,
        email: existingUser?.email || '',
        pin: normalizedPin,
        ...(existingUser?.hasCustomPin ? { hasCustomPin: true } : {}),
        ...(clientExistingId ? { id: clientExistingId } : {}),
        ...(localStoredHash && localStoredHash.startsWith('pbkdf2:') ? { existingHash: localStoredHash } : {})
      })
    });
    
    // Q3 Cold-Start Self-Heal: If serverless /tmp credentials drifted (401) but the user entered
    // the exact PIN matching their salted PBKDF2 or legacy SHA-256 hash in localStorage, repair backend credentials cleanly.
    if (!res.ok && res.status === 401 && normalizedPin && localStoredHash) {
      try {
        let localMatches = false;
        const isPbkdf2 = localStoredHash.startsWith('pbkdf2:');
        if (isPbkdf2) {
          const parts = localStoredHash.split(':');
          const computed = await hashPin(normalizedPin, parts[1]);
          localMatches = computed.split(':')[2] === parts[2];
        } else {
          const cleanSha = localStoredHash.startsWith('sha256:') ? localStoredHash.slice(7) : localStoredHash;
          if (cleanSha.length === 64 && /^[0-9a-fA-F]{64}$/.test(cleanSha)) {
            const computedSha = await hashPinSha256(normalizedPin);
            localMatches = computedSha.toLowerCase() === cleanSha.toLowerCase();
          }
        }
        if (localMatches) {
          res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: effectiveLoginName,
              email: existingUser?.email || '',
              pin: normalizedPin,
              id: clientExistingId,
              isRegister: true,
              ...(isPbkdf2 ? { existingHash: localStoredHash } : {}),
            })
          });
        }
      } catch (e) {}
    }

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Login failed');
    }
    
    const data = await res.json();
    const finalId = clientExistingId || data.id || fallbackGeneratedId;
    const resolvedPinLength = normalizedPin.length >= 4 
      ? normalizedPin.length 
      : existingUser?.pinLength;

    // Refresh local salted PBKDF2 hash if server re-salted during cold-start self-heal
    let updatedPinHash = existingUser?.pin;
    if (normalizedPin && data.salt) {
      try {
        updatedPinHash = await hashPin(normalizedPin, data.salt);
      } catch (e) {}
    }

    const user = { 
      name: data.name || effectiveLoginName, 
      role: data.role || existingUser?.role || 'user', 
      status: existingUser?.status || 'active', 
      id: finalId,
      email: data.email || existingUser?.email || '',
      salt: data.salt || existingUser?.salt || undefined,
      pinLength: resolvedPinLength,
      hasCustomPin: Boolean(existingUser?.hasCustomPin || (normalizedPin && normalizedPin !== '0000' && effectiveLoginName.toLowerCase() !== 'user')),
      disabledModules: existingUser?.disabledModules || {},
      created_at: existingUser?.created_at || new Date().toISOString(),
      last_active: new Date().toISOString()
    };
    
    if (local) {
      local.setItem('finance_app_current_user', JSON.stringify(user));
      if (users && users.length > 0) {
        const idx = users.findIndex(
          u =>
            u &&
            ((u.name || '').trim().normalize('NFC').toLowerCase() === normName ||
              (u.email || '').trim().normalize('NFC').toLowerCase() === normName)
        );
        if (idx !== -1) {
          users[idx] = {
            ...users[idx],
            id: users[idx].id || finalId,
            email: user.email || users[idx].email || '',
            salt: user.salt || users[idx].salt,
            pin: updatedPinHash || users[idx].pin,
            pinLength: resolvedPinLength,
            hasCustomPin: user.hasCustomPin,
          };
          delete users[idx].hideFromLogin;
          local.setItem('finance_app_users_list', JSON.stringify(users));
        }
      }
    }
    
    // Set the AES encryption key into session (derived from PIN)
    const effectivePin = normalizedPin || '0000';
    if (data.salt) {
      const pinHash = await hashPin(effectivePin, data.salt);
      setSessionKey(pinHash);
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
        delete existingUser.hideFromLogin;
        if (email) existingUser.email = email;
        existingUser.last_active = new Date().toISOString();
        const local = typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null };
        const { pin: _omitRestoredPin, ...safeRestoredMeta } = existingUser;
        local.setItem('finance_app_users_list', JSON.stringify(users));
        local.setItem('finance_app_current_user', JSON.stringify(safeRestoredMeta));
        this.addAuditLog(name, 'restore_profile', `Restored profile from onboarding`);

        try {
          const res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, pin: normalizedPin, id: existingUser.id || newId, isRegister: true })
          });
          if (res.ok) {
            const data = await res.json();
            if (pin && data.salt) {
              const pinHash = await hashPin(normalizedPin, data.salt);
              setSessionKey(pinHash);
            }
          }
        } catch (e) {}

        return existingUser;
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
    
    let pinPbkdf2 = '';
    if (normalizedPin) {
      try {
        pinPbkdf2 = await hashPin(normalizedPin, data.salt || null);
      } catch (e) {}
    }

    const newUser = {
      id: newId,
      name,
      email,
      role: data.role || role,
      status: 'active',
      salt: data.salt || undefined,
      pin: pinPbkdf2 || undefined,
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
    
    // Set the AES encryption key into session (derived from PIN)
    const effectivePin = normalizedPin || '0000';
    if (data.salt) {
      const pinHash = await hashPin(effectivePin, data.salt);
      setSessionKey(pinHash);
    }
    
    // Write registration log
    this.addAuditLog(newUser.name, 'register', `New user registered with role: ${role}`);
    
    return newUser;
  },

  async logout() {
    setSessionKey(null);
    try {
      await fetch('/api/auth', { method: 'DELETE' });
    } catch (e) {}
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem('finance_app_current_user');
      window.localStorage.removeItem('finance_app_data_guest');
      window.localStorage.removeItem('hayat_finance_store_guest');
      window.localStorage.removeItem('hayatech_stockval_session');
      window.localStorage.removeItem('hayatech_stockval_session_guest');
      window.localStorage.removeItem('GUEST_hayatech_stockval_session');
      window.localStorage.removeItem('guest_hayatech_stockval_session');
    }
    return true;
  },

  async updatePin(name, newPin) {
    await delay(NETWORK_DELAY_MS);
    const normalizedPin = newPin ? newPin.trim().normalize('NFC') : '';
    const currUserStrForPin = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null }).getItem('finance_app_current_user');
    let userIdForPin = undefined;
    if (currUserStrForPin) {
      try {
        userIdForPin = JSON.parse(currUserStrForPin)?.id;
      } catch (e) {}
    }

    // Call backend to update PIN
    const res = await fetch('/api/auth', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, newPin: normalizedPin, id: userIdForPin })
    });
    
    if (!res.ok) {
       throw new Error('Failed to update PIN on backend');
    }
    
    const data = await res.json();
    
    if (newPin && data.salt) {
      const pinHash = await hashPin(normalizedPin, data.salt);
      setSessionKey(pinHash);
    }
    
    // Update local structures with salted PBKDF2 hash & pin length for offline/fallback access
    let pinPbkdf2 = '';
    if (normalizedPin) {
      try {
        pinPbkdf2 = await hashPin(normalizedPin, data.salt || null);
      } catch (e) {}
    }

    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = parseStoredArray(usersStr);
    const normTarget = (name || '').trim().normalize('NFC').toLowerCase();
    const hasCustomPin = Boolean(normalizedPin && normalizedPin !== '0000' && normTarget !== 'user');
    const updatedUsers = users.map(u => 
      (u.name || '').trim().normalize('NFC').toLowerCase() === normTarget 
        ? {
            ...u,
            salt: data.salt || u.salt,
            pin: pinPbkdf2 || undefined,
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
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify({ ...safeCurr, salt: data.salt || safeCurr.salt, pinLength: normalizedPin.length || 4, hasCustomPin }));
      }
    }
    this.addAuditLog(name, 'update_pin', 'User updated security PIN');
    return true;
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
    
    const normalizedPin = pin ? pin.trim().normalize('NFC') : '0000';
    const newId = crypto.randomUUID();

    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          pin: normalizedPin,
          id: newId,
          isRegister: true,
          role
        })
      });
    } catch (e) {
      console.warn('Backend staff registration sync warning:', e);
    }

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

  async addSupportInquiry(name, contact, message) {
    await delay(NETWORK_DELAY_MS);
    const inquiriesStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_support_inquiries');
    const inquiries = inquiriesStr ? JSON.parse(inquiriesStr) : [];
    const newInquiry = {
      id: Date.now().toString(),
      name,
      contact,
      message,
      status: 'new', // 'new' | 'resolved'
      timestamp: new Date().toISOString()
    };
    inquiries.unshift(newInquiry);
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_support_inquiries', JSON.stringify(inquiries));
    return newInquiry;
  },

  async getSupportInquiries() {
    await delay(NETWORK_DELAY_MS);
    const inquiriesStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_support_inquiries');
    return inquiriesStr ? JSON.parse(inquiriesStr) : [];
  },

  async resolveSupportInquiry(adminName, id) {
    await delay(NETWORK_DELAY_MS);
    const inquiriesStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_support_inquiries');
    const inquiries = inquiriesStr ? JSON.parse(inquiriesStr) : [];
    const index = inquiries.findIndex(i => i.id === id);
    if (index !== -1) {
      inquiries[index].status = 'resolved';
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_support_inquiries', JSON.stringify(inquiries));
      this.addAuditLog(adminName, 'resolve_inquiry', `Marked support inquiry #${id} from ${inquiries[index].name} as resolved`);
    }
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
  async askAI(messages, systemInstruction, text, userProfile = null) {
    const fetchOpts = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages,
        systemInstruction: systemInstruction ?? '',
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

        let decryptedString = tryDecryptWithKey(getSessionKey());
        if (!decryptedString) {
          const candidatePins = ['1234', '0000'];
          for (const pinCandidate of candidatePins) {
            if (userSalt) {
              const saltedKey = await hashPin(pinCandidate, userSalt);
              decryptedString = tryDecryptWithKey(saltedKey);
              if (decryptedString) {
                setSessionKey(saltedKey);
                break;
              }
            }
            const unsaltedKey = await hashPin(pinCandidate);
            decryptedString = tryDecryptWithKey(unsaltedKey);
            if (decryptedString) {
              setSessionKey(unsaltedKey);
              break;
            }
          }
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
    // Optimistically update local cache
    const jsonString = JSON.stringify(stampedData);
    let userKey = getSessionKey();
    if (!userKey) {
      try {
        const local = (typeof window !== 'undefined' ? window.localStorage : null);
        if (local) {
          const usersStr = local.getItem('finance_app_users_list');
          const currUserStr = local.getItem('finance_app_current_user');
          const users = parseStoredArray(usersStr);
          const currUser = currUserStr ? JSON.parse(currUserStr) : null;
          const normTarget = (userName || '').trim().normalize('NFC').toLowerCase();
          const uObj = users.find(u => u && (u.id === userName || (u.name || '').trim().normalize('NFC').toLowerCase() === normTarget)) || currUser;
          const storedOwnerHash = getStoredPinHash(uObj?.name || currUser?.name, uObj?.id || currUser?.id);
          if (storedOwnerHash) {
            userKey = storedOwnerHash;
            setSessionKey(storedOwnerHash);
          }
          const userSalt = uObj?.salt;
          if (!userKey && userSalt) {
            const defaultKeyWithSalt = await hashPin('0000', userSalt);
            userKey = defaultKeyWithSalt;
            setSessionKey(defaultKeyWithSalt);
          }
          if (!userKey) {
            const defaultKey = await hashPin('0000');
            userKey = defaultKey;
            setSessionKey(defaultKey);
          }
        }
      } catch (e) {}
    }
    if (!userKey) {
      userKey = SECRET_KEY;
    }
    const finalString = CryptoJS.AES.encrypt(jsonString, userKey).toString();
    const local = (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} });
    local.setItem(`finance_app_data_${userName}`, finalString);

    // Maintain sync across decoupled UUID and display name keys
    try {
      const currUserStr = local.getItem?.('finance_app_current_user');
      if (currUserStr) {
        const currUser = JSON.parse(currUserStr);
        if (currUser.id === userName && currUser.name) {
          local.setItem(`finance_app_data_${currUser.name}`, finalString);
        } else if (currUser.name === userName && currUser.id) {
          local.setItem(`finance_app_data_${currUser.id}`, finalString);
        }
      }
    } catch (e) {}
    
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
      const sessionKey = getSessionKey() || getStoredPinHash(userName, userName);
      const activeKey = sessionKey || SECRET_KEY;
      const finalString = CryptoJS.AES.encrypt(jsonString, activeKey).toString();
      const local = (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} });
      local.setItem(`finance_app_data_${userName}`, finalString);

      try {
        const currUserStr = local.getItem?.('finance_app_current_user');
        if (currUserStr) {
          const currUser = JSON.parse(currUserStr);
          if (currUser.id === userName && currUser.name) {
            local.setItem(`finance_app_data_${currUser.name}`, finalString);
          } else if (currUser.name === userName && currUser.id) {
            local.setItem(`finance_app_data_${currUser.id}`, finalString);
          }
        }
      } catch (e) {}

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

      if (!sessionKey) {
        this.saveFinancialData(userName, stampedData, deltaPayload).catch(() => {});
      }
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
