import { createContext, useContext, useState, useEffect } from 'react';
import { api, hashPin } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Initialize session on mount
  useEffect(() => {
    let mounted = true;
    const initAuth = async () => {
      try {
        // Handle legacy migration if needed
        const legacyUserName = window.localStorage.getItem('finance_app_userName');
        if (legacyUserName) {
          const legacyName = JSON.parse(legacyUserName);
          const legacyData = window.localStorage.getItem('finance_app_data');
          if (legacyData) {
            window.localStorage.setItem(`finance_app_data_${legacyName}`, legacyData);
            window.localStorage.removeItem('finance_app_userName');
            
            // Register them silently
            const usersStr = window.localStorage.getItem('finance_app_users_list');
            const allUsers = usersStr ? JSON.parse(usersStr) : [];
            if (allUsers.length === 0) {
              const legacyUser = { name: legacyName, email: '', pin: '1234' };
              window.localStorage.setItem('finance_app_users_list', JSON.stringify([legacyUser]));
              window.localStorage.setItem('finance_app_current_user', JSON.stringify(legacyUser));
            }
          }
        }

        const usersStr = window.localStorage.getItem('finance_app_users_list') || '[]';
        let allUsers = [];
        try { allUsers = JSON.parse(usersStr); } catch { /* ignore parsing errors */ }
        if (!Array.isArray(allUsers)) allUsers = [];
        
        const defaultAdmins = [
          {
            name: 's1234',
            email: 'gm@financeos.com',
            pin: hashPin('1234'),
            role: 'superadmin',
            status: 'active',
            disabledModules: {},
            created_at: new Date().toISOString(),
            last_active: new Date().toISOString()
          },
          {
            name: 'm1234',
            email: 'manager@financeos.com',
            pin: hashPin('1234'),
            role: 'admin',
            status: 'active',
            disabledModules: {},
            created_at: new Date().toISOString(),
            last_active: new Date().toISOString()
          },
          {
            name: 'e1234',
            email: 'employee@financeos.com',
            pin: hashPin('1234'),
            role: 'employee',
            status: 'active',
            disabledModules: {},
            created_at: new Date().toISOString(),
            last_active: new Date().toISOString()
          },
          {
            name: 'user',
            email: 'user@hayat.com',
            pin: hashPin('1234'),
            role: 'user',
            status: 'active',
            disabledModules: {},
            created_at: new Date().toISOString(),
            last_active: new Date().toISOString()
          }
        ];

        let listChanged = false;
        const oldDemoNames = [
          'المدير العام (تجريبي)', 'General Manager (Demo)',
          'المدير (تجريبي)', 'Manager (Demo)',
          'الموظف (تجريبي)', 'Employee (Demo)'
        ];
        const initialLen = allUsers.length;
        allUsers = allUsers.filter(u => !oldDemoNames.includes(u.name));
        if (allUsers.length !== initialLen) {
          listChanged = true;
        }

        defaultAdmins.forEach(admin => {
          const existingIdx = allUsers.findIndex(u => u.name === admin.name);
          if (existingIdx === -1) {
            allUsers.push(admin);
            listChanged = true;
          } else {
            const existing = allUsers[existingIdx];
            if (existing.pin !== admin.pin) {
              allUsers[existingIdx] = {
                ...existing,
                pin: admin.pin
              };
              listChanged = true;
            }
          }
        });

        if (listChanged) {
          window.localStorage.setItem('finance_app_users_list', JSON.stringify(allUsers));
        }

        const [sessionUser, fetchedUsers] = await Promise.all([
          api.getSession(),
          api.getAllUsers()
        ]);
        
        if (mounted) {
          setCurrentUser(sessionUser);
          setUsers(fetchedUsers);
        }
      } catch (err) {
        console.error("Auth init failed:", err);
      } finally {
        if (mounted) setIsAuthLoading(false);
      }
    };
    initAuth();
    return () => { mounted = false; };
  }, []);

  const register = async ({ name, email, pin, role = 'user', adminKey }) => {
    const newUser = await api.register({ name, email, pin, role, adminKey });
    setUsers(await api.getAllUsers());
    setCurrentUser(newUser);
    return newUser;
  };

  const createStaffUser = async ({ name, email, pin, role }) => {
    const newUser = await api.createStaffUser(currentUser?.name || 'System', { name, email, pin, role });
    setUsers(await api.getAllUsers());
    return newUser;
  };

  const login = async (name) => {
    const user = await api.login(name);
    setCurrentUser(user);
    return user;
  };

  const logout = async () => {
    sessionStorage.removeItem('hayat_lock_state'); // ✅ lock flag never survives logout
    await api.logout();
    setCurrentUser(null);
  };

  const updateUserPin = async (name, newPin) => {
    await api.updatePin(name, newPin);
    setUsers(await api.getAllUsers());
    if (currentUser?.name === name) {
      setCurrentUser({ ...currentUser, pin: newPin });
    }
  };

  const refreshUsers = async () => {
    setUsers(await api.getAllUsers());
    const sessionUser = await api.getSession();
    setCurrentUser(sessionUser);
  };

  // Implement session timeout (BUG-STORE-11)
  useEffect(() => {
    let timeoutId;
    
    const resetTimeout = () => {
      clearTimeout(timeoutId);
      if (currentUser) {
        // 15 minutes = 15 * 60 * 1000 = 900000 ms
        timeoutId = setTimeout(() => {
          logout();
          // Optional: we can alert the user they were logged out due to inactivity, 
          // but since addToast is not in this context, we just log out.
        }, 900000);
      }
    };

    if (currentUser) {
      resetTimeout();
      window.addEventListener('mousemove', resetTimeout);
      window.addEventListener('keydown', resetTimeout);
      window.addEventListener('scroll', resetTimeout);
      window.addEventListener('click', resetTimeout);
    }

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('mousemove', resetTimeout);
      window.removeEventListener('keydown', resetTimeout);
      window.removeEventListener('scroll', resetTimeout);
      window.removeEventListener('click', resetTimeout);
    };
  }, [currentUser]);

  return (
    <AuthContext.Provider value={{ users, currentUser, isAuthLoading, register, createStaffUser, login, logout, updateUserPin, refreshUsers }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
