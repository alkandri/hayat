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

// Helper to decouple credentials from user profiles
const getCredentials = () => {
  const credsStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_credentials');
  return credsStr ? JSON.parse(credsStr) : {};
};
const saveCredentials = (creds) => {
  (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_credentials', JSON.stringify(creds));
};

export const getStoredPinHash = (name) => {
  const creds = getCredentials();
  if (creds[name]) return creds[name];
  // Fallback to legacy user list for migration
  const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
  const users = usersStr ? JSON.parse(usersStr) : [];
  const user = users.find(u => u.name === name);
  return user ? user.pin : null;
};

// PIN hashing infrastructure - PBKDF2 with Salt for enhanced security.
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
  if (providedSalt) {
    saltArray = new Uint8Array(providedSalt.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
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

export const verifyPin = async (rawPin, storedHash) => {
  if (!storedHash) return { matches: false, needsUpgrade: false };
  
  if (storedHash.startsWith('pbkdf2:')) {
    const [, salt, hash] = storedHash.split(':');
    const computedHashString = await hashPin(rawPin, salt);
    const [, , computedHashHex] = computedHashString.split(':');
    return { matches: computedHashHex === hash, needsUpgrade: false };
  } else if (storedHash.includes(':')) {
    const [salt, hash] = storedHash.split(':');
    const computedHash = CryptoJS.HmacSHA256(rawPin, salt).toString(CryptoJS.enc.Hex);
    const matches = computedHash === hash;
    return { matches, needsUpgrade: matches };
  } else {
    const legacyHash = CryptoJS.SHA256(rawPin).toString(CryptoJS.enc.Hex);
    const matches = legacyHash === storedHash;
    return { matches, needsUpgrade: matches };
  }
};


// Helper to simulate network latency
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const api = {
  hashPin,
  verifyPin,
  // --- Auth Service ---
  
  async getSession() {
    await delay(NETWORK_DELAY_MS);
    const userStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
    if (!userStr) return null;
    const user = JSON.parse(userStr);
    
    // Normalize properties
    user.role = user.role || 'user';
    user.status = user.status || 'active';
    user.disabledModules = user.disabledModules || {};
    return user;
  },

  async login(name) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    const userIndex = users.findIndex(u => u.name === name);
    if (userIndex === -1) throw new Error('User not found');
    
    const user = users[userIndex];
    user.role = user.role || 'user';
    user.status = user.status || 'active';
    user.disabledModules = user.disabledModules || {};
    user.last_active = new Date().toISOString();
    
    users[userIndex] = user;
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(users));
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify(user));
    
    // Write login log
    this.addAuditLog(user.name, 'login', `User logged in. Role: ${user.role}`);
    
    return user;
  },

  async register({ name, email, pin, role = 'user', adminKey }) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    
    if (name.length > 50) throw new Error('Name exceeds 50 characters');
    const existingUser = users.find(u => u.name === name);
    if (existingUser) {
      if (existingUser.hideFromLogin) {
        if (existingUser.email !== email || existingUser.pin !== pin) {
          throw new Error(
            (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_lang') === 'en'
              ? 'This profile is already registered. Please enter the correct email and PIN to restore it.'
              : 'هذا الحساب مسجل بالفعل. يرجى إدخال البريد الإلكتروني والرمز السري الصحيحين لاستعادته.'
          );
        }
        existingUser.hideFromLogin = false;
        existingUser.last_active = new Date().toISOString();
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(users));
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify(existingUser));
        this.addAuditLog(name, 'restore_profile', `Restored profile from onboarding login screen`);
        return existingUser;
      } else {
        throw new Error(
          (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_lang') === 'en'
            ? 'User already exists'
            : 'اسم المستخدم مسجل بالفعل'
        );
      }
    }
    
    // If attempting to register with an elevated role, validate the admin activation key
    if (role !== 'user') {
      const activeAdminKey = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_admin_key') || 'admin';
      if (adminKey !== activeAdminKey) {
        throw new Error('Invalid Admin Activation Key');
      }
    }
    
    const normalizedPin = pin ? pin.trim().normalize('NFC') : '';
    const pinHash = await hashPin(normalizedPin);
    
    // Decouple PIN from users_list
    const newUser = {
      name,
      email,
      role,
      status: 'active',
      disabledModules: {},
      last_active: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    
    users.push(newUser);
    
    const creds = getCredentials();
    creds[name] = pinHash;
    saveCredentials(creds);
    
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(users));
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify(newUser));
    
    // Write registration log
    this.addAuditLog(newUser.name, 'register', `New user registered with role: ${role}`);
    
    return newUser;
  },

  async logout() {
    await delay(NETWORK_DELAY_MS);
    const userStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
    if (userStr) {
      const user = JSON.parse(userStr);
      this.addAuditLog(user.name, 'logout', 'User logged out');
      
      // Purge all user namespaced data (BUG-STORE-11)
      const keysToRemove = [];
      for (let i = 0; i < (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).length; i++) {
        const key = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).key(i);
        if (
          key && (
            key.startsWith(`hayat_${user.name}_`) || 
            key.startsWith(`finance_app_data_${user.name}`) ||
            key.startsWith(`finance_app_navMode_${user.name}`)
          )
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem(k));
      
      // Also clear sessionStorage chats
      const sessionKeysToRemove = [];
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const key = window.sessionStorage.key(i);
        if (key && key.startsWith(`hayat_${user.name}_`)) {
          sessionKeysToRemove.push(key);
        }
      }
      sessionKeysToRemove.forEach(k => window.sessionStorage.removeItem(k));
    }
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem('finance_app_current_user');
    return true;
  },

  async updatePin(name, newPin) {
    await delay(NETWORK_DELAY_MS);
    const pinHash = await hashPin(newPin);
    
    // Store in credentials 
    const creds = getCredentials();
    creds[name] = pinHash;
    saveCredentials(creds);
    
    // Clean it up from legacy users_list if it's there
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    const updatedUsers = users.map(u => u.name === name ? { ...u, pin: undefined } : u);
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(updatedUsers));
    
    const currUserStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
    if (currUserStr) {
      const currUser = JSON.parse(currUserStr);
      if (currUser.name === name) {
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify({ ...currUser, pin: undefined }));
      }
    }
    this.addAuditLog(name, 'update_pin', 'User updated security PIN');
    return true;
  },

  async getAllUsers() {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const list = usersStr ? JSON.parse(usersStr) : [];
    return list.map(u => {
      const { pin, ...safeUser } = u; // Omit legacy plain-text pin
      return {
        ...safeUser,
        role: u.role || 'user',
        status: u.status || 'active',
        disabledModules: u.disabledModules || {}
      };
    });
  },

  // --- Admin Functions ---

  async updateAdminKey(adminName, newKey) {
    await delay(NETWORK_DELAY_MS);
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_admin_key', newKey);
    this.addAuditLog(adminName, 'update_admin_key', 'Admin changed the administration activation password');
    return true;
  },

  async updateUserName(adminName, oldName, newName) {
    await delay(NETWORK_DELAY_MS);
    if (oldName === newName) return true;
    
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    
    const existing = users.find(u => u.name.toLowerCase() === newName.toLowerCase());
    if (existing) {
      throw new Error((typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_lang') === 'en' ? 'Name already exists' : 'الاسم مستخدم بالفعل');
    }
    
    const index = users.findIndex(u => u.name === oldName);
    if (index !== -1) {
      users[index].name = newName;
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(users));
      
      const currUserStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
      if (currUserStr) {
        const currUser = JSON.parse(currUserStr);
        if (currUser.name === oldName) {
          currUser.name = newName;
          (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify(currUser));
        }
      }
      
      const dataStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem(`finance_app_data_${oldName}`);
      if (dataStr) {
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem(`finance_app_data_${newName}`, dataStr);
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem(`finance_app_data_${oldName}`);
      }
      
      const navMode = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem(`finance_app_navMode_${oldName}`);
      if (navMode) {
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem(`finance_app_navMode_${newName}`, navMode);
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem(`finance_app_navMode_${oldName}`);
      }
      
      const tour = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem(`hayat_${oldName}_tour_completed`);
      if (tour) {
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem(`hayat_${newName}_tour_completed`, tour);
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem(`hayat_${oldName}_tour_completed`);
      }
      
      this.addAuditLog(adminName, 'update_name', `User ${oldName} changed name to ${newName}`);
      return users[index];
    }
    return false;
  },

  async getAdminKey() {
    await delay(NETWORK_DELAY_MS);
    return (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_admin_key') || 'admin';
  },

  async updateUserRoleAndStatus(adminName, targetName, { role, status, disabledModules }) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    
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
    const users = usersStr ? JSON.parse(usersStr) : [];
    
    if (name.length > 50) throw new Error('Name exceeds 50 characters');
    const existingUser = users.find(u => u.name.toLowerCase() === name.toLowerCase());
    if (existingUser) {
      throw new Error(
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_lang') === 'en'
          ? 'User already exists'
          : 'اسم المستخدم مسجل بالفعل'
      );
    }
    
    const newUser = { 
      name, 
      email, 
      pin: await hashPin(pin ? pin.trim().normalize('NFC') : ''),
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
    const users = usersStr ? JSON.parse(usersStr) : [];
    
    if (softDelete) {
      const updatedUsers = users.map(u => u.name === targetName ? { ...u, hideFromLogin: true } : u);
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(updatedUsers));
      this.addAuditLog(adminName, 'remove_profile', `Removed profile ${targetName} from the onboarding login screen list`);
      return true;
    } else {
      const filteredUsers = users.filter(u => u.name !== targetName);
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(filteredUsers));
      
      // Clear financial data
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem(`finance_app_data_${targetName}`);
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem(`finance_app_navMode_${targetName}`);
      
      this.addAuditLog(adminName, 'delete_user', `Deleted user account and financial records of ${targetName}`);
      return true;
    }
  },

  // --- Audit Logs ---

  addAuditLog(actor, action, details) {
    try {
      const logsStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_audit_logs');
      const logs = logsStr ? JSON.parse(logsStr) : [];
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

  // --- Finance Data Service ---

  async getFinancialData(userName) {
    await delay(NETWORK_DELAY_MS);
    if (!userName) return null;
    
    let dataStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem(`finance_app_data_${userName}`);
    if (dataStr && dataStr.startsWith('U2FsdGVkX1')) {
      try {
        const bytes = CryptoJS.AES.decrypt(dataStr, SECRET_KEY);
        const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
        if (decryptedString) {
          dataStr = decryptedString;
        }
      } catch (decErr) {
        console.warn('Failed to decrypt data for user:', userName, decErr);
      }
    }
    return dataStr ? JSON.parse(dataStr) : null;
  },

  async saveFinancialData(userName, data) {
    await delay(NETWORK_DELAY_MS); // Simulate saving delay
    if (!userName) throw new Error('No user provided');
    const jsonString = JSON.stringify(data);
    const finalString = CryptoJS.AES.encrypt(jsonString, SECRET_KEY).toString();
    (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem(`finance_app_data_${userName}`, finalString);
    return data;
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
