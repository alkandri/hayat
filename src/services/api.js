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

// PIN hashing infrastructure - SHA-256 Hashing for security.
export const hashPin = (pin) => {
  if (!pin) return '';
  return CryptoJS.SHA256(pin).toString();
};

// Helper to simulate network latency
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const api = {
  hashPin,
  // --- Auth Service ---
  
  async getSession() {
    await delay(NETWORK_DELAY_MS);
    const userStr = window.localStorage.getItem('finance_app_current_user');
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
    const usersStr = window.localStorage.getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    const userIndex = users.findIndex(u => u.name === name);
    if (userIndex === -1) throw new Error('User not found');
    
    const user = users[userIndex];
    user.role = user.role || 'user';
    user.status = user.status || 'active';
    user.disabledModules = user.disabledModules || {};
    user.last_active = new Date().toISOString();
    
    users[userIndex] = user;
    window.localStorage.setItem('finance_app_users_list', JSON.stringify(users));
    window.localStorage.setItem('finance_app_current_user', JSON.stringify(user));
    
    // Write login log
    this.addAuditLog(user.name, 'login', `User logged in. Role: ${user.role}`);
    
    return user;
  },

  async register({ name, email, pin, role = 'user', adminKey }) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = window.localStorage.getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    
    if (name.length > 50) throw new Error('Name exceeds 50 characters');
    const existingUser = users.find(u => u.name === name);
    if (existingUser) {
      if (existingUser.hideFromLogin) {
        if (existingUser.email !== email || existingUser.pin !== pin) {
          throw new Error(
            window.localStorage.getItem('finance_app_lang') === 'en'
              ? 'This profile is already registered. Please enter the correct email and PIN to restore it.'
              : 'هذا الحساب مسجل بالفعل. يرجى إدخال البريد الإلكتروني والرمز السري الصحيحين لاستعادته.'
          );
        }
        existingUser.hideFromLogin = false;
        existingUser.last_active = new Date().toISOString();
        window.localStorage.setItem('finance_app_users_list', JSON.stringify(users));
        window.localStorage.setItem('finance_app_current_user', JSON.stringify(existingUser));
        this.addAuditLog(name, 'restore_profile', `Restored profile from onboarding login screen`);
        return existingUser;
      } else {
        throw new Error(
          window.localStorage.getItem('finance_app_lang') === 'en'
            ? 'User already exists'
            : 'اسم المستخدم مسجل بالفعل'
        );
      }
    }
    
    // If attempting to register with an elevated role, validate the admin activation key
    if (role !== 'user') {
      const activeAdminKey = window.localStorage.getItem('finance_app_admin_key') || 'admin';
      if (adminKey !== activeAdminKey) {
        throw new Error('Invalid Admin Activation Key');
      }
    }
    
    const normalizedPin = (pin || '1234').trim().normalize('NFC');
    const newUser = { 
      name, 
      email, 
      pin: hashPin(normalizedPin),
      pinLength: normalizedPin.length,
      role,
      status: 'active',
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    };
    users.push(newUser);
    
    window.localStorage.setItem('finance_app_users_list', JSON.stringify(users));
    window.localStorage.setItem('finance_app_current_user', JSON.stringify(newUser));
    
    // Write registration log
    this.addAuditLog(newUser.name, 'register', `New user registered with role: ${role}`);
    
    return newUser;
  },

  async logout() {
    await delay(NETWORK_DELAY_MS);
    const userStr = window.localStorage.getItem('finance_app_current_user');
    if (userStr) {
      const user = JSON.parse(userStr);
      this.addAuditLog(user.name, 'logout', 'User logged out');
      
      // Purge all user namespaced data (BUG-STORE-11)
      const keysToRemove = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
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
      keysToRemove.forEach(k => window.localStorage.removeItem(k));
      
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
    window.localStorage.removeItem('finance_app_current_user');
    return true;
  },

  async updatePin(name, newPin) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = window.localStorage.getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    
    const updatedUsers = users.map(u => u.name === name ? { ...u, pin: hashPin(newPin) } : u);
    window.localStorage.setItem('finance_app_users_list', JSON.stringify(updatedUsers));
    
    const currUserStr = window.localStorage.getItem('finance_app_current_user');
    if (currUserStr) {
      const currUser = JSON.parse(currUserStr);
      if (currUser.name === name) {
        window.localStorage.setItem('finance_app_current_user', JSON.stringify({ ...currUser, pin: hashPin(newPin) }));
      }
    }
    this.addAuditLog(name, 'update_pin', 'User updated security PIN');
    return true;
  },

  async getAllUsers() {
    await delay(NETWORK_DELAY_MS);
    const usersStr = window.localStorage.getItem('finance_app_users_list');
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
    window.localStorage.setItem('finance_app_admin_key', newKey);
    this.addAuditLog(adminName, 'update_admin_key', 'Admin changed the administration activation password');
    return true;
  },

  async getAdminKey() {
    await delay(NETWORK_DELAY_MS);
    return window.localStorage.getItem('finance_app_admin_key') || 'admin';
  },

  async updateUserRoleAndStatus(adminName, targetName, { role, status, disabledModules }) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = window.localStorage.getItem('finance_app_users_list');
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
    window.localStorage.setItem('finance_app_users_list', JSON.stringify(users));
    
    // If the edited user is the current user, update their session
    const currUserStr = window.localStorage.getItem('finance_app_current_user');
    if (currUserStr) {
      const currUser = JSON.parse(currUserStr);
      if (currUser.name === targetName) {
        window.localStorage.setItem('finance_app_current_user', JSON.stringify(updatedUser));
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
    const usersStr = window.localStorage.getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    
    if (name.length > 50) throw new Error('Name exceeds 50 characters');
    const existingUser = users.find(u => u.name.toLowerCase() === name.toLowerCase());
    if (existingUser) {
      throw new Error(
        window.localStorage.getItem('finance_app_lang') === 'en'
          ? 'User already exists'
          : 'اسم المستخدم مسجل بالفعل'
      );
    }
    
    const newUser = { 
      name, 
      email, 
      pin: hashPin(pin || '1234'),
      role,
      status: 'active',
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString()
    };
    users.push(newUser);
    window.localStorage.setItem('finance_app_users_list', JSON.stringify(users));
    
    // Write registration log
    this.addAuditLog(adminName, 'register', `Created staff account: ${name} with role: ${role}`);
    
    return newUser;
  },

  async deleteUser(adminName, targetName, softDelete = false) {
    await delay(NETWORK_DELAY_MS);
    const usersStr = window.localStorage.getItem('finance_app_users_list');
    const users = usersStr ? JSON.parse(usersStr) : [];
    
    if (softDelete) {
      const updatedUsers = users.map(u => u.name === targetName ? { ...u, hideFromLogin: true } : u);
      window.localStorage.setItem('finance_app_users_list', JSON.stringify(updatedUsers));
      this.addAuditLog(adminName, 'remove_profile', `Removed profile ${targetName} from the onboarding login screen list`);
      return true;
    } else {
      const filteredUsers = users.filter(u => u.name !== targetName);
      window.localStorage.setItem('finance_app_users_list', JSON.stringify(filteredUsers));
      
      // Clear financial data
      window.localStorage.removeItem(`finance_app_data_${targetName}`);
      window.localStorage.removeItem(`finance_app_navMode_${targetName}`);
      
      this.addAuditLog(adminName, 'delete_user', `Deleted user account and financial records of ${targetName}`);
      return true;
    }
  },

  // --- Audit Logs ---

  addAuditLog(actor, action, details) {
    try {
      const logsStr = window.localStorage.getItem('finance_app_audit_logs');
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
      window.localStorage.setItem('finance_app_audit_logs', JSON.stringify(logs));
    } catch (e) {
      console.error('Error logging audit action:', e);
    }
  },

  async getAuditLogs() {
    await delay(NETWORK_DELAY_MS);
    const logsStr = window.localStorage.getItem('finance_app_audit_logs');
    return logsStr ? JSON.parse(logsStr) : [];
  },

  async clearAuditLogs(adminName) {
    await delay(NETWORK_DELAY_MS);
    window.localStorage.setItem('finance_app_audit_logs', JSON.stringify([]));
    this.addAuditLog(adminName, 'clear_logs', 'Admin cleared system audit trail logs');
    return true;
  },

  // --- Support Inquiries Service ---

  async addSupportInquiry(name, contact, message) {
    await delay(NETWORK_DELAY_MS);
    const inquiriesStr = window.localStorage.getItem('finance_app_support_inquiries');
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
    window.localStorage.setItem('finance_app_support_inquiries', JSON.stringify(inquiries));
    return newInquiry;
  },

  async getSupportInquiries() {
    await delay(NETWORK_DELAY_MS);
    const inquiriesStr = window.localStorage.getItem('finance_app_support_inquiries');
    return inquiriesStr ? JSON.parse(inquiriesStr) : [];
  },

  async resolveSupportInquiry(adminName, id) {
    await delay(NETWORK_DELAY_MS);
    const inquiriesStr = window.localStorage.getItem('finance_app_support_inquiries');
    const inquiries = inquiriesStr ? JSON.parse(inquiriesStr) : [];
    const index = inquiries.findIndex(i => i.id === id);
    if (index !== -1) {
      inquiries[index].status = 'resolved';
      window.localStorage.setItem('finance_app_support_inquiries', JSON.stringify(inquiries));
      this.addAuditLog(adminName, 'resolve_inquiry', `Marked support inquiry #${id} from ${inquiries[index].name} as resolved`);
    }
    return true;
  },

  async deleteSupportInquiry(adminName, id) {
    await delay(NETWORK_DELAY_MS);
    const inquiriesStr = window.localStorage.getItem('finance_app_support_inquiries');
    const inquiries = inquiriesStr ? JSON.parse(inquiriesStr) : [];
    const target = inquiries.find(i => i.id === id);
    const filtered = inquiries.filter(i => i.id !== id);
    window.localStorage.setItem('finance_app_support_inquiries', JSON.stringify(filtered));
    if (target) {
      this.addAuditLog(adminName, 'delete_inquiry', `Deleted support inquiry from ${target.name}`);
    }
    return true;
  },

  // --- Global Settings Toggles ---

  async getGlobalSettings() {
    await delay(NETWORK_DELAY_MS);
    const settingsStr = window.localStorage.getItem('finance_app_global_settings');
    const defaultSettings = {
      globalLockSimulator: false,
      globalLockTerminal: false,
      globalLockAdvisors: false,
      globalLockExercises: false,
      requireSessionPin: true
    };
    return settingsStr ? { ...defaultSettings, ...JSON.parse(settingsStr) } : defaultSettings;
  },

  async saveGlobalSettings(adminName, settings) {
    await delay(NETWORK_DELAY_MS);
    window.localStorage.setItem('finance_app_global_settings', JSON.stringify(settings));
    this.addAuditLog(adminName, 'save_global_settings', 'Updated global platform access switches and configurations');
    return settings;
  },

  // --- Finance Data Service ---

  async getFinancialData(userName) {
    await delay(NETWORK_DELAY_MS);
    if (!userName) return null;
    
    let dataStr = window.localStorage.getItem(`finance_app_data_${userName}`);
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
    window.localStorage.setItem(`finance_app_data_${userName}`, finalString);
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
