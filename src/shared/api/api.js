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

export const setSessionKey = (key) => {
  if (typeof window !== 'undefined') window.sessionStorage.setItem('finance_app_session_key', key);
};

export const getSessionKey = () => {
  if (typeof window !== 'undefined') return window.sessionStorage.getItem('finance_app_session_key');
  return null;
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

export const verifyPin = async (rawPin, storedHash, name) => {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, pin: rawPin })
    });
    if (res.ok) {
      setSessionKey(rawPin);
      return { matches: true, needsUpgrade: false };
    }
  } catch (e) {
    console.error('Verify pin error', e);
  }
  return { matches: false, needsUpgrade: false };
};


// Helper to simulate network latency
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const api = {
  hashPin,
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
            role: 'user', 
            status: 'active', 
            id: crypto.randomUUID(),
            email: '',
            disabledModules: {},
            created_at: new Date().toISOString(),
            last_active: new Date().toISOString()
          };
        }
      }
    } catch (err) {
      console.error('Failed to get session from server', err);
    }

    if (!user) {
      // Fallback to localStorage
      const userStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
      if (userStr) {
        user = JSON.parse(userStr);
      }
    }

    if (!user) return null;
    
    // Normalize properties
    user.role = user.role || 'user';
    user.status = user.status || 'active';
    user.disabledModules = user.disabledModules || {};
    
    // UUID Migration
    if (!user.id) {
      user.id = crypto.randomUUID();
    }
    
    return user;
  },

  async login(name, pin) {
    // Call backend API for login
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, pin })
    });
    
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Login failed');
    }
    
    const data = await res.json();
    const user = { 
      name: data.name, 
      role: 'user', 
      status: 'active', 
      id: crypto.randomUUID(),
      email: '',
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    };
    
    (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem('finance_app_current_user', JSON.stringify(user));
    
    return user;
  },

  async register({ name, email, pin, role = 'user', adminKey }) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_users_list');
    let users = [];
    try {
      const parsed = JSON.parse(usersStr || '[]');
      users = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      users = [];
    }
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) throw new Error('Valid name is required');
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
    
    // Call backend to register credentials
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, pin: normalizedPin })
    });
    
    if (!res.ok) {
       throw new Error('Failed to register on backend');
    }
    
    // Decouple PIN from users_list
    const newUser = {
      id: crypto.randomUUID(),
      name,
      email,
      role,
      status: 'active',
      disabledModules: {},
      last_active: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    
    users.push(newUser);
    
    (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem('finance_app_users_list', JSON.stringify(users));
    (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem('finance_app_current_user', JSON.stringify(newUser));
    setSessionKey(normalizedPin);
    
    // Write registration log
    this.addAuditLog(newUser.name, 'register', `New user registered with role: ${role}`);
    
    return newUser;
  },

  async logout() {
    await fetch('/api/auth', { method: 'DELETE' });
    (typeof window !== 'undefined' ? window.localStorage : { removeItem: () => {} }).removeItem('finance_app_current_user');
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
      users[index].hideFromLogin = false;
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(users));
      
      // Update credentials mapping for PIN (Fix C-4)
      const credsStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_credentials');
      const creds = credsStr ? JSON.parse(credsStr) : {};
      if (creds[oldName]) {
        creds[newName] = creds[oldName];
        delete creds[oldName];
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_credentials', JSON.stringify(creds));
      }
      
      const currUserStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).getItem('finance_app_current_user');
      if (currUserStr) {
        const currUser = JSON.parse(currUserStr);
        if (currUser.name === oldName) {
          currUser.name = newName;
          (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_current_user', JSON.stringify(currUser));
        }
      }
      
      // Migrate legacy localStorage data (for users created before UUIDs were added)
      if (!users[index].id) {
        const local = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null });
        const oldDataStr = local.getItem(`finance_app_data_${oldName}`);
        if (oldDataStr) {
          local.setItem(`finance_app_data_${newName}`, oldDataStr);
          local.removeItem(`finance_app_data_${oldName}`);
        }
        const oldNavStr = local.getItem(`finance_app_navMode_${oldName}`);
        if (oldNavStr) {
          local.setItem(`finance_app_navMode_${newName}`, oldNavStr);
          local.removeItem(`finance_app_navMode_${oldName}`);
        }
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
    
    const newUser = { 
      id: crypto.randomUUID(),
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
      const targetUser = users.find(u => u.name === targetName);
      const filteredUsers = users.filter(u => u.name !== targetName);
      (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).setItem('finance_app_users_list', JSON.stringify(filteredUsers));
      
      // Clear financial data
      if (targetUser) {
        const storageKey = targetUser.id || targetUser.name;
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem(`finance_app_data_${storageKey}`);
        (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {}, length: 0, key: () => null }).removeItem(`finance_app_navMode_${storageKey}`);
      }
      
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
    if (!userName || userName === 'guest') return null;
    
    try {
      const res = await fetch('/api/user/data');
      if (res.ok) {
        const data = await res.json();
        return data;
      }
    } catch (e) {
      console.error('Failed to load data from backend:', e);
    }
    
    // Fallback to local cache if backend fails or offline
    let dataStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null }).getItem(`finance_app_data_${userName}`);
    if (dataStr && dataStr.startsWith('U2FsdGVkX1')) {
      try {
        const userKey = this.getStoredPinHash(userName) || SECRET_KEY;
        const bytes = CryptoJS.AES.decrypt(dataStr, userKey);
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
    if (!userName || userName === 'guest') return data;
    
    // Optimistically update local cache
    const jsonString = JSON.stringify(data);
    const userKey = this.getStoredPinHash(userName) || SECRET_KEY;
    const finalString = CryptoJS.AES.encrypt(jsonString, userKey).toString();
    (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem(`finance_app_data_${userName}`, finalString);
    
    try {
      await fetch('/api/user/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonString
      });
    } catch (e) {
      console.error('Failed to sync to backend:', e);
    }
    
    return data;
  },

  saveFinancialDataSync(userName, data) {
    if (!userName || userName === 'guest') return;
    try {
      const jsonString = JSON.stringify(data);
      const userKey = this.getStoredPinHash(userName) || SECRET_KEY;
      const finalString = CryptoJS.AES.encrypt(jsonString, userKey).toString();
      (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem(`finance_app_data_${userName}`, finalString);
      
      // Fire and forget
      fetch('/api/user/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonString,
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
