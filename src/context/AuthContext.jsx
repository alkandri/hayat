import { createContext, useContext } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [users, setUsers] = useLocalStorage('finance_app_users_list', []);
  const [currentUser, setCurrentUser] = useLocalStorage('finance_app_current_user', null);
  const [legacyUserName, setLegacyUserName] = useLocalStorage('finance_app_userName', '');
  const [legacyData, setLegacyData] = useLocalStorage('finance_app_data', null);

  // Migration for existing single user
  if (legacyUserName && users.length === 0) {
    const legacyUser = { name: legacyUserName, email: '' };
    setUsers([legacyUser]);
    setCurrentUser(legacyUser);
    
    // Copy their old data into the new specific key to preserve it
    if (legacyData) {
      window.localStorage.setItem(`finance_app_data_${legacyUserName}`, JSON.stringify(legacyData));
      // Clear legacy
      window.localStorage.removeItem('finance_app_userName');
    }
  }

  const register = ({ name, email, pin }) => {
    if (name.length > 50) {
      throw new Error('Name exceeds 50 characters');
    }
    if (users.find(u => u.name === name)) {
      throw new Error('User already exists');
    }
    const newUser = { name, email, pin: pin || '1234' };
    setUsers([...users, newUser]);
    setCurrentUser(newUser);
    
    const guestDataStr = window.localStorage.getItem('finance_app_data_guest');
    if (guestDataStr) {
      try {
        const guestData = JSON.parse(guestDataStr);
        guestData.settings = { ...guestData.settings, firstName: name, email: email };
        window.localStorage.setItem(`finance_app_data_${name}`, JSON.stringify(guestData));
      } catch (e) { }
    }
    
    return newUser;
  };

  const login = (name) => {
    const user = users.find(u => u.name === name);
    if (!user) throw new Error('User not found');
    setCurrentUser(user);
    return user;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const updateUserPin = (name, newPin) => {
    const updatedUsers = users.map(u => u.name === name ? { ...u, pin: newPin } : u);
    setUsers(updatedUsers);
    if (currentUser?.name === name) {
      setCurrentUser({ ...currentUser, pin: newPin });
    }
  };

  return (
    <AuthContext.Provider value={{ users, currentUser, register, login, logout, updateUserPin }}>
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
