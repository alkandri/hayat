import { useState, useEffect } from 'react';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { api } from '@/shared/api/api';
import { 
  Users, Shield, Lock, Unlock, ShieldAlert, KeyRound, 
  Trash2, Search, CheckCircle, Clock, MessageSquare, 
  Settings, History, ChevronRight, FileText, AlertTriangle, ExternalLink 
} from 'lucide-react';

export default function AdminControlPanel() {
  const { currentUser, refreshUsers, createStaffUser } = useAuth();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  const getRoleScore = (role) => {
    switch (role) {
      case 'superadmin': return 3;
      case 'admin': return 2;
      case 'employee': return 1;
      case 'user': return 0;
      default: return 0;
    }
  };

  const canManageTarget = (currentRole, targetRole) => {
    return getRoleScore(currentRole) > getRoleScore(targetRole);
  };

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'support' | 'audit'
  const [usersList, setUsersList] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [globalSettings, setGlobalSettings] = useState({
    globalLockSimulator: false,
    globalLockTerminal: false,
    globalLockAdvisors: false,
    globalLockExercises: false
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [selectedUserForFeatures, setSelectedUserForFeatures] = useState(null);
  const [loading, setLoading] = useState(true);

  // New administrative state variables
  const [adminKeyVal, setAdminKeyVal] = useState('admin');
  const [inspectingUser, setInspectingUser] = useState(null);
  const [inspectingData, setInspectingData] = useState(null);
  const [inspectingLoading, setInspectingLoading] = useState(false);
  const [userPinOverride, setUserPinOverride] = useState('');
  const [activeInspectorTab, setActiveInspectorTab] = useState('settings');
  
  // Temp form states for adding items
  const [newAsset, setNewAsset] = useState({ name: '', value: '', category: 'Cash' });
  const [newLiability, setNewLiability] = useState({ name: '', value: '', category: 'Debt', interestRate: '' });
  const [newIncome, setNewIncome] = useState({ name: '', value: '', period: 'monthly' });
  const [newExpense, setNewExpense] = useState({ name: '', value: '', period: 'monthly' });

  const [showCreateStaffModal, setShowCreateStaffModal] = useState(false);
  const [createStaffForm, setCreateStaffForm] = useState({
    username: '',
    email: '',
    pin: '',
    role: 'employee'
  });
  const [createStaffLoading, setCreateStaffLoading] = useState(false);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    const { username, email, pin, role } = createStaffForm;

    if (!username || !pin || !role) {
      addToast(isEn ? 'All fields except email are required' : 'جميع الحقول مطلوبة باستثناء البريد الإلكتروني', 'error');
      return;
    }

    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      addToast(isEn ? 'PIN must be exactly 4 digits' : 'يجب أن يكون الرمز السري 4 أرقام', 'error');
      return;
    }

    if (getRoleScore(role) >= getRoleScore(currentUser.role)) {
      addToast(isEn ? 'You cannot create users with a rank equal to or higher than yours' : 'لا يمكنك إنشاء مستخدم برتبة مساوية أو أعلى منك', 'error');
      return;
    }

    try {
      setCreateStaffLoading(true);
      await createStaffUser({ name: username, email, pin, role });
      
      // Log audit
      api.addAuditLog(
        currentUser.name || currentUser.email,
        'CREATE_STAFF_USER',
        `Created staff account [${username}] with role [${role}]`
      );

      addToast(isEn ? 'Staff user created successfully' : 'تم إنشاء الحساب الإداري بنجاح', 'success');
      setShowCreateStaffModal(false);
      setCreateStaffForm({ username: '', email: '', pin: '', role: 'employee' });
      loadAdminData();
    } catch (err) {
      addToast(err.message || (isEn ? 'Failed to create staff user' : 'فشل إنشاء حساب إداري'), 'error');
    } finally {
      setCreateStaffLoading(false);
    }
  };

  // Load administrative data
  const loadAdminData = async () => {
    try {
      setLoading(true);
      const [allUsers, tickets, logs, settings] = await Promise.all([
        api.getAllUsers(),
        api.getSupportInquiries(),
        api.getAuditLogs(),
        api.getGlobalSettings()
      ]);
      setUsersList(allUsers);
      setSupportTickets(tickets);
      setAuditLogs(logs);
      setGlobalSettings(settings);
      
      // Load current admin key
      if (currentUser && currentUser.role === 'superadmin') {
        const key = await api.getAdminKey();
        setAdminKeyVal(key);
        // Pre-fill PIN field for inspection safety
      }
    } catch {
      addToast(isEn ? 'Failed to load control panel data' : 'فشل تحميل بيانات لوحة التحكم', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser && ['superadmin', 'admin', 'employee'].includes(currentUser.role)) {
      loadAdminData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  // Authorization Check
  if (!currentUser || !['superadmin', 'admin', 'employee'].includes(currentUser.role)) {
    return (
      <div className="glass-panel animate-fade-in-up" style={{
        margin: '4rem auto',
        maxWidth: '550px',
        padding: '3rem 2rem',
        textAlign: 'center',
        background: 'var(--bg-card)',
        borderRadius: '24px',
        border: '1px solid var(--border)',
        boxShadow: 'var(--md-sys-elevation-3)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        <div style={{
          padding: '1.25rem',
          background: 'rgba(239, 68, 68, 0.1)',
          color: '#ef4444',
          borderRadius: '50%',
          marginBottom: '1.5rem',
          border: '1px solid rgba(239, 68, 68, 0.2)'
        }}>
          <ShieldAlert size={48} />
        </div>
        <h3 style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
          {isEn ? 'Access Denied (403)' : 'وصول غير مصرح به (403)'}
        </h3>
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '1rem', marginBottom: '2rem' }}>
          {isEn 
            ? 'You do not have administrative permissions to access the control panel. Please login with a staff profile.' 
            : 'عذراً، لا تملك الصلاحيات الإدارية الكافية للدخول للوحة التحكم. يرجى تسجيل الدخول بحساب مشرف.'}
        </p>
      </div>
    );
  }

  // Handle Global Lock toggle
  const handleToggleGlobalSetting = async (key) => {
    try {
      const updatedSettings = {
        ...globalSettings,
        [key]: !globalSettings[key]
      };
      await api.saveGlobalSettings(currentUser.name || currentUser.email, updatedSettings);
      setGlobalSettings(updatedSettings);
      
      // Log audit
      api.addAuditLog(
        currentUser.name || currentUser.email,
        'TOGGLE_GLOBAL_LOCK',
        `Toggled global lock flag [${key}] to [${updatedSettings[key]}]`
      );

      addToast(isEn ? 'Global settings updated successfully' : 'تم تحديث الإعدادات العامة بنجاح', 'success');
      loadAdminData();
    } catch {
      addToast(isEn ? 'Failed to update setting' : 'فشل تعديل الإعداد الإداري', 'error');
    }
  };

  // Handle User Status toggle (Active / Suspended)
  const handleToggleUserStatus = async (userName, currentStatus) => {
    try {
      const targetUser = usersList.find(u => u.name === userName);
      if (!canManageTarget(currentUser.role, targetUser?.role)) {
        throw new Error(isEn ? 'You cannot modify users of equal or higher rank.' : 'لا يمكنك التعديل على مستخدمين في نفس مستواك أو أعلى.');
      }
      const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
      await api.updateUserRoleAndStatus(currentUser.name || currentUser.email, userName, { status: nextStatus });
      
      // Log audit
      api.addAuditLog(
        currentUser.name || currentUser.email,
        nextStatus === 'suspended' ? 'SUSPEND_USER' : 'ACTIVATE_USER',
        `Changed status of user [${userName}] to [${nextStatus}]`
      );

      addToast(
        isEn 
          ? `User ${nextStatus === 'suspended' ? 'suspended' : 'activated'} successfully` 
          : `تم ${nextStatus === 'suspended' ? 'تجميد' : 'تنشيط'} حساب المستخدم بنجاح`,
        'success'
      );
      loadAdminData();
      refreshUsers();
    } catch (e) {
      addToast(e.message || 'Error updating status', 'error');
    }
  };

  // Handle User Role update
  const handleUpdateUserRole = async (userName, newRole) => {
    try {
      const targetUser = usersList.find(u => u.name === userName);
      if (!canManageTarget(currentUser.role, targetUser?.role)) {
        throw new Error(isEn ? 'You cannot modify users of equal or higher rank.' : 'لا يمكنك التعديل على مستخدمين في نفس مستواك أو أعلى.');
      }
      if (getRoleScore(newRole) >= getRoleScore(currentUser.role)) {
        throw new Error(isEn ? 'You cannot assign a role equal to or higher than your own.' : 'لا يمكنك تعيين صلاحية تساوي صلاحيتك أو تعلوها.');
      }
      
      await api.updateUserRoleAndStatus(currentUser.name || currentUser.email, userName, { role: newRole });
      
      // Log audit
      api.addAuditLog(
        currentUser.name || currentUser.email,
        'UPDATE_USER_ROLE',
        `Changed role of user [${userName}] to [${newRole}]`
      );

      addToast(isEn ? 'User role updated successfully' : 'تم تعديل صلاحية المستخدم بنجاح', 'success');
      loadAdminData();
      refreshUsers();
    } catch (e) {
      addToast(e.message || 'Error updating role', 'error');
    }
  };

  // Handle User Module Override toggle
  const handleToggleModuleOverride = async (userName, moduleId, isCurrentlyDisabled) => {
    try {
      const targetUser = usersList.find(u => u.name === userName);
      if (!canManageTarget(currentUser.role, targetUser?.role)) {
        throw new Error(isEn ? 'You cannot modify users of equal or higher rank.' : 'لا يمكنك التعديل على مستخدمين في نفس مستواك أو أعلى.');
      }
      const nextDisabledModules = {
        ...(targetUser?.disabledModules || {}),
        [moduleId]: !isCurrentlyDisabled
      };
      
      await api.updateUserRoleAndStatus(currentUser.name || currentUser.email, userName, { disabledModules: nextDisabledModules });
      
      // Log audit
      api.addAuditLog(
        currentUser.name || currentUser.email,
        'MODULE_OVERRIDE',
        `Toggled override for user [${userName}] on module [${moduleId}] to [${!isCurrentlyDisabled}]`
      );

      addToast(isEn ? 'Module override updated' : 'تم تعديل الصلاحية الخاصة بالقسم للمستخدم', 'success');
      
      // Update local overlay state if open
      if (selectedUserForFeatures && selectedUserForFeatures.name === userName) {
        const updatedUsers = await api.getAllUsers();
        const found = updatedUsers.find(u => u.name === userName);
        setSelectedUserForFeatures(found);
      }
      loadAdminData();
      refreshUsers();
    } catch (e) {
      addToast(e.message || 'Error updating override', 'error');
    }
  };

  // Handle Delete User
  const handleDeleteUser = async (userName) => {
    if (!window.confirm(isEn ? `Are you sure you want to delete user "${userName}"? All their local files and data will be erased permanently.` : `هل أنت متأكد من حذف حساب المستخدم "${userName}" نهائياً؟ سيتم مسح جميع بياناته وملفاته.`)) {
      return;
    }

    try {
      const targetUser = usersList.find(u => u.name === userName);
      if (!canManageTarget(currentUser.role, targetUser?.role)) {
        throw new Error(isEn ? 'You cannot delete users of equal or higher rank.' : 'لا يمكنك حذف مستخدمين في نفس مستواك أو أعلى.');
      }

      await api.deleteUser(currentUser.name || currentUser.email, userName);
      
      // Log audit
      api.addAuditLog(
        currentUser.name || currentUser.email,
        'DELETE_USER',
        `Permanently deleted user account [${userName}]`
      );

      addToast(isEn ? 'User deleted successfully' : 'تم حذف حساب المستخدم بنجاح', 'success');
      loadAdminData();
      refreshUsers();
    } catch (e) {
      addToast(e.message || 'Error deleting user', 'error');
    }
  };

  // Handle Resolve Support ticket
  const handleResolveTicket = async (ticketId) => {
    try {
      await api.resolveSupportInquiry(currentUser.name || currentUser.email, ticketId);
      
      // Log audit
      api.addAuditLog(
        currentUser.name || currentUser.email,
        'RESOLVE_TICKET',
        `Marked support ticket ID [${ticketId}] as RESOLVED`
      );

      addToast(isEn ? 'Ticket marked as resolved' : 'تم تمييز التذكرة كمحلولة بنجاح', 'success');
      loadAdminData();
    } catch (e) {
      addToast(e.message || 'Error resolving ticket', 'error');
    }
  };

  // Handle Admin Key Update
  const handleUpdateAdminKey = async (newKey) => {
    if (!newKey || newKey.trim() === '') {
      addToast(isEn ? 'Admin key cannot be empty' : 'لا يمكن أن يكون رمز التسجيل فارغاً', 'error');
      return;
    }
    try {
      await api.updateAdminKey(currentUser.name || currentUser.email, newKey);
      setAdminKeyVal(newKey);
      addToast(isEn ? 'Admin activation key updated successfully' : 'تم تحديث رمز التسجيل الإداري بنجاح', 'success');
    } catch {
      addToast(isEn ? 'Failed to update key' : 'فشل تحديث رمز التسجيل', 'error');
    }
  };

  // Handle local database backup
  const handleBackup = () => {
    try {
      const backupData = {};
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('finance_app_')) {
          backupData[key] = window.localStorage.getItem(key);
        }
      }
      const dataStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '_');
      link.href = url;
      link.download = `hayat_backup_${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      api.addAuditLog(currentUser.name || currentUser.email, 'BACKUP_DB', 'Exported local database backup file');
      addToast(isEn ? 'Backup exported successfully' : 'تم تصدير النسخة الاحتياطية لقاعدة البيانات بنجاح', 'success');
    } catch {
      addToast(isEn ? 'Failed to export backup' : 'فشل تصدير النسخة الاحتياطية', 'error');
    }
  };

  // Handle local database restore
  const handleRestore = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = JSON.parse(e.target.result);
        if (!json || typeof json !== 'object' || Array.isArray(json)) {
          throw new Error(isEn ? 'Invalid format: must be a JSON object' : 'صيغة غير صالحة: يجب أن يكون ملف JSON');
        }
        
        // Validate keys and values
        const keys = Object.keys(json);
        if (keys.length === 0) {
          throw new Error(isEn ? 'Backup file is empty' : 'ملف النسخة الاحتياطية فارغ');
        }
        
        for (const key of keys) {
          if (!key.startsWith('finance_app_')) {
            throw new Error(isEn ? `Invalid key prefix: ${key}` : `بادئة مفتاح غير صالحة: ${key}`);
          }
          if (typeof json[key] !== 'string') {
            throw new Error(isEn ? `Invalid data format for key: ${key}` : `صيغة بيانات غير صالحة للمفتاح: ${key}`);
          }
          
          // Structural validation for critical keys
          if (key === 'finance_app_users_list') {
            try {
              const list = JSON.parse(json[key]);
              if (!Array.isArray(list)) throw new Error();
              for (const u of list) {
                if (!u.name || !u.role) throw new Error();
              }
            } catch {
              throw new Error(isEn ? 'Corrupt users list in backup' : 'قائمة الأعضاء في النسخة الاحتياطية تالفة أو غير صالحة');
            }
          }
          
          if (key === 'finance_app_current_user') {
            try {
              const userObj = JSON.parse(json[key]);
              if (typeof userObj !== 'object' || !userObj.name || !userObj.role) throw new Error();
            } catch {
              throw new Error(isEn ? 'Corrupt current user session in backup' : 'بيانات الجلسة الحالية في النسخة الاحتياطية تالفة');
            }
          }
        }
        
        const confirmRestore = window.confirm(
          isEn 
            ? 'WARNING: Importing this backup will overwrite ALL current users, logs, financial data, and configurations. Do you want to proceed?' 
            : 'تنبيه هام جداً: استيراد هذه النسخة سيمسح ويستبدل كافة بيانات الأعضاء والعمليات والشكاوى في الموقع حالياً بالبيانات المستوردة! هل أنت متأكد من المتابعة؟'
        );
        
        if (!confirmRestore) return;
        
        // Write keys
        Object.keys(json).forEach(key => {
          if (key.startsWith('finance_app_')) {
            window.localStorage.setItem(key, json[key]);
          }
        });
        
        // Add audit log
        api.addAuditLog(currentUser.name || currentUser.email, 'RESTORE_DB', 'Imported local database backup file and restored system state');
        
        addToast(isEn ? 'Database restored successfully! Reloading...' : 'تمت استعادة قاعدة البيانات بنجاح! جاري إعادة التحميل والتحديث...', 'success');
        
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (err) {
        addToast(err.message || (isEn ? 'Invalid backup file structure' : 'ملف النسخة الاحتياطية غير صالح أو تالف'), 'error');
      }
    };
    reader.readAsText(file);
  };

  // Filtered Users list
  const filteredUsers = usersList.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (u.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filtered Audit Logs
  const filteredAudit = auditLogs.filter(log => 
    (log.actor || '').toLowerCase().includes(auditSearch.toLowerCase()) || 
    (log.action || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
    (log.details || '').toLowerCase().includes(auditSearch.toLowerCase())
  );

  const modulesMetadata = [
    { id: 'simulator', title: isEn ? 'Smart Decision Lab' : 'مختبر القرارات ' },
    { id: 'terminal', title: isEn ? 'Pro Terminal' : 'منصة التداول' },
    { id: 'advisors', title: isEn ? 'Advisor Marketplace' : 'سوق المستشارين' },
    { id: 'exercises', title: isEn ? 'Interactive Exercises' : 'التمارين والمهام المالية' }
  ];

  const availableRoles = [
    { value: 'user', label: isEn ? 'Standard User' : 'مستخدم عادي' },
    { value: 'employee', label: isEn ? 'Staff / Employee' : 'موظف دعم' },
    { value: 'admin', label: isEn ? 'Administrator' : 'مسؤول نظام' }
  ].filter(r => {
    return getRoleScore(currentUser.role) > getRoleScore(r.value);
  });

  return (
    <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1200px', margin: '0 auto', direction: isEn ? 'ltr' : 'rtl' }}>
      
      {/* Premium Header */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '2rem',
        gap: '1rem',
        borderBottom: '1px solid var(--border)',
        paddingBottom: '1.5rem'
      }}>
        <div>
          <h1 style={{ 
            fontSize: '2rem', 
            fontWeight: '800', 
            fontFamily: 'var(--font-display)',
            background: 'linear-gradient(135deg, var(--accent-gold, #cca43b), #e6c15c)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0
          }}>
            {isEn ? 'Administrative Control Panel' : 'لوحة التحكم والإدارة للموقع'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.4rem' }}>
            {isEn 
              ? `Manage system overrides, feature-locks, user privileges, and audit tracking. Active Role: ${currentUser.role}` 
              : `إدارة الصلاحيات، الإيقاف، قيود الأقسام، الدعم الفني وسجلات النظام. صلاحيتك الحالية: ${currentUser.role === 'superadmin' ? 'مدير عام' : currentUser.role === 'admin' ? 'مدير' : 'موظف'}`}
          </p>
        </div>

        <button 
          onClick={loadAdminData}
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '12px' }}
        >
          <History size={16} />
          {isEn ? 'Refresh Data' : 'تحديث البيانات'}
        </button>
      </div>

      {/* Overview Analytics Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.25rem',
        marginBottom: '2.5rem'
      }}>
        <div className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '18px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContext: 'center', justifyContent: 'center' }}>
            <Users size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>{isEn ? 'Total Accounts' : 'إجمالي الحسابات'}</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{usersList.length}</span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '18px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(204, 164, 59, 0.1)', color: 'var(--accent-gold, #cca43b)', display: 'flex', alignItems: 'center', justifyContext: 'center', justifyContent: 'center' }}>
            <Shield size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>{isEn ? 'Staff & Admins' : 'طاقم الإدارة'}</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              {usersList.filter(u => ['superadmin', 'admin', 'employee'].includes(u.role)).length}
            </span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '18px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContext: 'center', justifyContent: 'center' }}>
            <MessageSquare size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>{isEn ? 'Active Tickets' : 'تذاكر الدعم المفتوحة'}</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              {supportTickets.filter(t => t.status === 'open').length}
            </span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '18px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ 
            width: '48px', height: '48px', borderRadius: '12px', 
            background: Object.values(globalSettings).some(Boolean) ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)', 
            color: Object.values(globalSettings).some(Boolean) ? '#f59e0b' : 'var(--accent-green)', 
            display: 'flex', alignItems: 'center', justifyContext: 'center', justifyContent: 'center' 
          }}>
            <Lock size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>{isEn ? 'Global Locks Active' : 'القيود العامة المفعلة'}</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              {Object.values(globalSettings).filter(Boolean).length} / 4
            </span>
          </div>
        </div>
      </div>

      {/* Main Panel Layout */}
      <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        
        {/* Navigation Sidebar */}
        <div style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <button
            onClick={() => setActiveTab('overview')}
            style={{
              padding: '1rem',
              borderRadius: '12px',
              border: 'none',
              background: activeTab === 'overview' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'overview' ? 'var(--accent-gold, #cca43b)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              textAlign: isEn ? 'left' : 'right',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              borderLeft: activeTab === 'overview' && isEn ? '3px solid var(--accent-gold, #cca43b)' : 'none',
              borderRight: activeTab === 'overview' && !isEn ? '3px solid var(--accent-gold, #cca43b)' : 'none',
              boxShadow: activeTab === 'overview' ? 'var(--md-sys-elevation-1)' : 'none'
            }}
          >
            <Settings size={18} />
            {isEn ? 'Global Settings & Overrides' : 'لوحة القيادة والميزات العامة'}
          </button>
          
          <button
            onClick={() => setActiveTab('users')}
            style={{
              padding: '1rem',
              borderRadius: '12px',
              border: 'none',
              background: activeTab === 'users' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'users' ? 'var(--accent-gold, #cca43b)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              textAlign: isEn ? 'left' : 'right',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              borderLeft: activeTab === 'users' && isEn ? '3px solid var(--accent-gold, #cca43b)' : 'none',
              borderRight: activeTab === 'users' && !isEn ? '3px solid var(--accent-gold, #cca43b)' : 'none',
              boxShadow: activeTab === 'users' ? 'var(--md-sys-elevation-1)' : 'none'
            }}
          >
            <Users size={18} />
            {isEn ? 'User Accounts Directory' : 'إدارة حسابات الأعضاء'}
          </button>

          <button
            onClick={() => setActiveTab('support')}
            style={{
              padding: '1rem',
              borderRadius: '12px',
              border: 'none',
              background: activeTab === 'support' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'support' ? 'var(--accent-gold, #cca43b)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              textAlign: isEn ? 'left' : 'right',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              borderLeft: activeTab === 'support' && isEn ? '3px solid var(--accent-gold, #cca43b)' : 'none',
              borderRight: activeTab === 'support' && !isEn ? '3px solid var(--accent-gold, #cca43b)' : 'none',
              boxShadow: activeTab === 'support' ? 'var(--md-sys-elevation-1)' : 'none'
            }}
          >
            <MessageSquare size={18} />
            {isEn ? 'Support Ticket Hub' : 'تذاكر الدعم والاستفسارات'}
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            style={{
              padding: '1rem',
              borderRadius: '12px',
              border: 'none',
              background: activeTab === 'audit' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'audit' ? 'var(--accent-gold, #cca43b)' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              textAlign: isEn ? 'left' : 'right',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              borderLeft: activeTab === 'audit' && isEn ? '3px solid var(--accent-gold, #cca43b)' : 'none',
              borderRight: activeTab === 'audit' && !isEn ? '3px solid var(--accent-gold, #cca43b)' : 'none',
              boxShadow: activeTab === 'audit' ? 'var(--md-sys-elevation-1)' : 'none'
            }}
          >
            <History size={18} />
            {isEn ? 'Security Audit Logging' : 'سجلات العمليات والمراقبة'}
          </button>
        </div>

        {/* Content Panel */}
        <div style={{ flex: '99 1 600px' }} className="glass-panel">
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
              <div className="animate-spin" style={{ width: '36px', height: '36px', border: '3px solid var(--border)', borderTopColor: 'var(--accent-gold, #cca43b)', borderRadius: '50%' }} />
            </div>
          ) : (
            <div style={{ padding: '2rem' }}>
              
              {/* TAB 1: OVERVIEW & GLOBAL LOCKS */}
              {activeTab === 'overview' && (
                <div className="animate-fade-in">
                  <h3 style={{ margin: '0 0 1.5rem 0', color: 'var(--text-primary)', fontSize: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                    {isEn ? 'Global Service Lock Override' : 'مفاتيح قيود التشغيل العامة'}
                  </h3>
                  
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '2rem' }}>
                    {isEn 
                      ? 'Toggle global access flags. Turning a lock ON will instantly restrict that specific feature for all standard users (staff/admins are unaffected for testing purposes).'
                      : 'تحكم في إتاحة وتشغيل الأقسام العامة للموقع. عند تشغيل القفل العام، سيتم حظر الميزة فوراً عن جميع الأعضاء المشتركين باستثناء الموظفين والمسؤولين لاختبار الميزات.'}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{
                      padding: '1.25rem',
                      background: 'var(--bg-input)',
                      borderRadius: '16px',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem' }}>{isEn ? 'Lock Smart What-If Simulator' : 'قفل مختبر القرارات  العام'}</h4>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Blocks access to the What-If simulation dashboard' : 'يعطل وصول المستخدمين العاديين للمحاكي المالي'}</span>
                      </div>
                      <button
                        onClick={() => handleToggleGlobalSetting('globalLockSimulator')}
                        style={{
                          padding: '0.5rem 1.25rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: globalSettings.globalLockSimulator ? '#ef4444' : 'rgba(16, 185, 129, 0.15)',
                          color: globalSettings.globalLockSimulator ? '#fff' : 'var(--accent-green)',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        {globalSettings.globalLockSimulator ? (isEn ? 'LOCKED' : 'مغلق') : (isEn ? 'ACTIVE' : 'نشط')}
                      </button>
                    </div>

                    <div style={{
                      padding: '1.25rem',
                      background: 'var(--bg-input)',
                      borderRadius: '16px',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem' }}>{isEn ? 'Lock Pro Trading Terminal' : 'قفل منصة التداول الاحترافية العامة'}</h4>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Blocks terminal dashboard component' : 'يعطل تصفح منصة التداول والبورصة المدمجة'}</span>
                      </div>
                      <button
                        onClick={() => handleToggleGlobalSetting('globalLockTerminal')}
                        style={{
                          padding: '0.5rem 1.25rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: globalSettings.globalLockTerminal ? '#ef4444' : 'rgba(16, 185, 129, 0.15)',
                          color: globalSettings.globalLockTerminal ? '#fff' : 'var(--accent-green)',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        {globalSettings.globalLockTerminal ? (isEn ? 'LOCKED' : 'مغلق') : (isEn ? 'ACTIVE' : 'نشط')}
                      </button>
                    </div>

                    <div style={{
                      padding: '1.25rem',
                      background: 'var(--bg-input)',
                      borderRadius: '16px',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem' }}>{isEn ? 'Lock Financial Advisor Marketplace' : 'قفل سوق المستشارين العام'}</h4>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Blocks access to hiring advisors' : 'يعطل تصفح المشرفين الماليين وسوق الاستشارات'}</span>
                      </div>
                      <button
                        onClick={() => handleToggleGlobalSetting('globalLockAdvisors')}
                        style={{
                          padding: '0.5rem 1.25rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: globalSettings.globalLockAdvisors ? '#ef4444' : 'rgba(16, 185, 129, 0.15)',
                          color: globalSettings.globalLockAdvisors ? '#fff' : 'var(--accent-green)',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        {globalSettings.globalLockAdvisors ? (isEn ? 'LOCKED' : 'مغلق') : (isEn ? 'ACTIVE' : 'نشط')}
                      </button>
                    </div>

                    <div style={{
                      padding: '1.25rem',
                      background: 'var(--bg-input)',
                      borderRadius: '16px',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem' }}>{isEn ? 'Lock All Interactive Exercises' : 'قفل جميع المهام والتمارين المالية'}</h4>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Locks all guided worksheets and budgeting calculators' : 'يعطل وصول المستخدمين لكافة التمرينات التفاعلية'}</span>
                      </div>
                      <button
                        onClick={() => handleToggleGlobalSetting('globalLockExercises')}
                        style={{
                          padding: '0.5rem 1.25rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: globalSettings.globalLockExercises ? '#ef4444' : 'rgba(16, 185, 129, 0.15)',
                          color: globalSettings.globalLockExercises ? '#fff' : 'var(--accent-green)',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        {globalSettings.globalLockExercises ? (isEn ? 'LOCKED' : 'مغلق') : (isEn ? 'ACTIVE' : 'نشط')}
                      </button>
                    </div>
                  </div>

                  {/* Admin Key Password Management */}
                  {currentUser.role === 'superadmin' && (
                    <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--border)', paddingTop: '2rem' }}>
                      <h3 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)', fontSize: '1.25rem' }}>
                        {isEn ? 'Admin Key Password Management' : 'إدارة رمز تسجيل الحسابات الإدارية'}
                      </h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.5' }}>
                        {isEn 
                          ? 'This password is required by staff or employees to register. Modify it here to restrict who can sign up as staff.' 
                          : 'هذا الرمز مطلوب لتسجيل أي حساب بصلاحية (موظف أو مسؤول). قم بتعديله هنا لحماية النظام ومنع أي شخص من التسجيل كموظف.'}
                      </p>
                      
                      <div style={{ display: 'flex', gap: '0.75rem', maxWidth: '400px' }}>
                        <input
                          type="text"
                          value={adminKeyVal}
                          onChange={(e) => setAdminKeyVal(e.target.value)}
                          className="input-field"
                          style={{ flex: 1, padding: '0.6rem 1rem', borderRadius: '8px' }}
                        />
                        <button
                          onClick={() => handleUpdateAdminKey(adminKeyVal)}
                          className="btn btn-primary"
                          style={{ borderRadius: '8px', padding: '0.6rem 1.25rem' }}
                        >
                          {isEn ? 'Update Key' : 'تحديث الرمز'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Database Backup & Restore */}
                  <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--border)', paddingTop: '2rem' }}>
                    <h3 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)', fontSize: '1.25rem' }}>
                      {isEn ? 'Database Backup & System Recovery' : 'النسخ الاحتياطي للنظام واسترجاع البيانات'}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem', lineHeight: '1.5' }}>
                      {isEn 
                        ? 'Export a snapshot of all user profiles, financial models, support tickets, and logs into a local JSON backup file, or restore the database from a previous backup file.' 
                        : 'قم بتصدير نسخة كاملة من قاعدة بيانات الموقع (تشمل الحسابات، الأصول، التذاكر، وسجلات العمليات) بصيغة ملف JSON لحفظه، أو استرجع نسخة احتياطية سابقة.'}
                    </p>
                    
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                      <button
                        onClick={handleBackup}
                        className="btn btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', borderRadius: '8px', padding: '0.6rem 1.25rem' }}
                      >
                        <FileText size={16} />
                        {isEn ? 'Export JSON Backup' : 'تصدير نسخة احتياطية (JSON)'}
                      </button>
                      
                      <label 
                        className="btn btn-primary"
                        style={{ 
                          display: 'inline-flex', 
                          alignItems: 'center', 
                          gap: '8px', 
                          borderRadius: '8px', 
                          padding: '0.6rem 1.25rem', 
                          cursor: 'pointer',
                          background: 'rgba(204, 164, 59, 0.15)',
                          border: '1px solid var(--accent-gold, #cca43b)',
                          color: 'var(--accent-gold, #cca43b)'
                        }}
                      >
                        <History size={16} />
                        {isEn ? 'Import / Restore Backup' : 'استيراد واستعادة نسخة احتياطية'}
                        <input
                          type="file"
                          accept=".json"
                          onChange={handleRestore}
                          style={{ display: 'none' }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: USER DIRECTORY & PERMISSIONS */}
              {activeTab === 'users' && (
                <div className="animate-fade-in">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                    <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.25rem' }}>
                      {isEn ? 'User Accounts & Roles' : 'دليل حسابات الأعضاء والصلاحيات'}
                    </h3>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                      {(currentUser.role === 'superadmin' || currentUser.role === 'admin') && (
                        <button
                          onClick={() => {
                            const defaultRole = currentUser.role === 'superadmin' ? 'admin' : 'employee';
                            setCreateStaffForm({ username: '', email: '', pin: '', role: defaultRole });
                            setShowCreateStaffModal(true);
                          }}
                          className="btn btn-primary"
                          style={{
                            padding: '0.5rem 1.25rem',
                            borderRadius: '8px',
                            fontSize: '0.9rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'var(--accent-gold, #cca43b)',
                            color: 'var(--text-on-gold)',
                            border: 'none',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                          }}
                        >
                          <Shield size={16} />
                          {isEn ? 'Create Staff Account' : 'إنشاء حساب إداري جديد'}
                        </button>
                      )}
                      
                      <div style={{ position: 'relative', width: '240px' }}>
                        <input
                          type="text"
                          placeholder={isEn ? "Search by name or email..." : "ابحث عن الاسم أو البريد..."}
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="input-field"
                          style={{ width: '100%', padding: '0.5rem 2rem 0.5rem 1rem', borderRadius: '8px' }}
                        />
                        <Search size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {filteredUsers.map(user => (
                      <div 
                        key={user.name} 
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          borderRadius: '16px',
                          padding: '1.25rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '1rem'
                        }}
                      >
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{
                              width: '40px', height: '40px', 
                              background: user.status === 'suspended' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                              color: user.status === 'suspended' ? '#ef4444' : 'var(--accent-green)',
                              borderRadius: '50%',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontWeight: 'bold'
                            }}>
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {user.name}
                                {user.status === 'suspended' && (
                                  <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '100px', background: '#ef4444', color: '#fff', fontWeight: 'bold' }}>
                                    {isEn ? 'SUSPENDED' : 'موقوف'}
                                  </span>
                                )}
                              </h4>
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{user.email || (isEn ? 'No email' : 'لا يوجد بريد')}</span>
                            </div>
                          </div>

                          {/* Quick Controls */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'nowrap' }}>
                            {/* Role Select Dropdown */}
                            <select
                              value={user.role || 'user'}
                              onChange={(e) => handleUpdateUserRole(user.name, e.target.value)}
                              disabled={!canManageTarget(currentUser.role, user.role)}
                              style={{
                                padding: '0.4rem 0.6rem',
                                borderRadius: '8px',
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border)',
                                color: 'var(--text-primary)',
                                fontSize: '0.85rem',
                                cursor: !canManageTarget(currentUser.role, user.role) ? 'not-allowed' : 'pointer',
                                opacity: !canManageTarget(currentUser.role, user.role) ? 0.7 : 1
                              }}
                            >
                              <option value="user">{isEn ? 'User' : 'مستخدم'}</option>
                              {getRoleScore(currentUser.role) > 1 && (
                                <option value="employee">{isEn ? 'Staff' : 'موظف'}</option>
                              )}
                              {getRoleScore(currentUser.role) > 2 && (
                                <option value="admin">{isEn ? 'Admin' : 'مسؤول'}</option>
                              )}
                              {currentUser.role === 'superadmin' && user.role === 'superadmin' && (
                                <option value="superadmin">{isEn ? 'Super' : 'مدير عام'}</option>
                              )}
                            </select>

                            {/* Suspend/Activate Toggle Button */}
                            <button
                              onClick={() => handleToggleUserStatus(user.name, user.status)}
                              disabled={!canManageTarget(currentUser.role, user.role)}
                              style={{
                                padding: '0.4rem 0.6rem',
                                borderRadius: '8px',
                                border: 'none',
                                background: user.status === 'suspended' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                color: user.status === 'suspended' ? 'var(--accent-green)' : '#ef4444',
                                fontWeight: 'bold',
                                fontSize: '0.8rem',
                                cursor: !canManageTarget(currentUser.role, user.role) ? 'not-allowed' : 'pointer',
                                opacity: !canManageTarget(currentUser.role, user.role) ? 0.5 : 1,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              title={user.status === 'suspended' ? (isEn ? 'Activate User' : 'تنشيط الحساب') : (isEn ? 'Suspend User' : 'إيقاف الحساب')}
                            >
                              {user.status === 'suspended' ? <Unlock size={14} /> : <Lock size={14} />}
                              <span className="btn-text-mobile-hide">{user.status === 'suspended' ? (isEn ? 'Activate' : 'تنشيط') : (isEn ? 'Suspend' : 'إيقاف')}</span>
                            </button>

                            {/* Inspect & Edit Financial Data Button */}
                            <button
                              onClick={async () => {
                                setInspectingUser(user);
                                setUserPinOverride('');
                                setInspectingLoading(true);
                                try {
                                  const data = await api.getFinancialData(user.name);
                                  setInspectingData(data || {
                                    assets: [],
                                    liabilities: [],
                                    income: [],
                                    expenses: [],
                                    settings: {
                                      country: '',
                                      currency: 'KWD',
                                      retirementAge: 60,
                                      annualInvestmentReturn: 7,
                                      riskLevel: 'Moderate',
                                      primaryGoal: ''
                                    }
                                  });
                                } catch {
                                  addToast(isEn ? 'Failed to fetch financial data' : 'فشل تحميل بيانات المستخدم المالية', 'error');
                                } finally {
                                  setInspectingLoading(false);
                                }
                              }}
                              disabled={!canManageTarget(currentUser.role, user.role)}
                              style={{
                                padding: '0.4rem 0.6rem',
                                borderRadius: '8px',
                                border: 'none',
                                background: 'rgba(59, 130, 246, 0.15)',
                                color: '#3b82f6',
                                fontWeight: 'bold',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              title={isEn ? "Inspect & Edit User Financial Profile" : "فحص وتعديل الملف المالي والأصول"}
                            >
                              <FileText size={14} />
                              <span className="btn-text-mobile-hide">{isEn ? 'Inspect' : 'فحص البيانات'}</span>
                            </button>

                            {/* Delete User Profile Button */}
                            <button
                              onClick={() => handleDeleteUser(user.name)}
                              disabled={user.role === 'superadmin' && currentUser.role !== 'superadmin'}
                              style={{
                                padding: '0.4rem 0.6rem',
                                borderRadius: '8px',
                                border: 'none',
                                background: 'rgba(239, 68, 68, 0.08)',
                                color: '#ef4444',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title={isEn ? "Delete Account Permanently" : "حذف الحساب نهائياً"}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Expandable Module Override Settings */}
                        <div style={{
                          borderTop: '1px dashed var(--border)',
                          paddingTop: '0.75rem',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem'
                        }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                            {isEn ? 'Module Exceptions:' : 'قيود مخصصة لهذا المستخدم:'}
                          </span>
                          
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {modulesMetadata.map(mod => {
                              const isOverridden = user.disabledModules?.[mod.id] === true;
                              return (
                                <button
                                  key={mod.id}
                                  onClick={() => handleToggleModuleOverride(user.name, mod.id, isOverridden)}
                                  disabled={!canManageTarget(currentUser.role, user.role)}
                                  style={{
                                    padding: '0.3rem 0.75rem',
                                    borderRadius: '100px',
                                    border: '1px solid',
                                    borderColor: isOverridden ? '#ef4444' : 'var(--border)',
                                    background: isOverridden ? 'rgba(239, 68, 68, 0.05)' : 'transparent',
                                    color: isOverridden ? '#ef4444' : 'var(--text-secondary)',
                                    fontSize: '0.75rem',
                                    cursor: !canManageTarget(currentUser.role, user.role) ? 'not-allowed' : 'pointer',
                                    opacity: !canManageTarget(currentUser.role, user.role) ? 0.6 : 1,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    transition: 'all 0.2s'
                                  }}
                                >
                                  {isOverridden ? <Lock size={12} /> : <Unlock size={12} />}
                                  {mod.title}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}

                    {filteredUsers.length === 0 && (
                      <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                        {isEn ? 'No users found matching filter.' : 'لم يتم العثور على أي نتائج.'}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: SUPPORT INQUIRIES */}
              {activeTab === 'support' && (
                <div className="animate-fade-in">
                  <h3 style={{ margin: '0 0 1.5rem 0', color: 'var(--text-primary)', fontSize: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                    {isEn ? 'Support Requests Directory' : 'صندوق الرسائل واستفسارات الأعضاء'}
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {supportTickets.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '3rem 1rem', border: '1px dashed var(--border)', borderRadius: '16px' }}>
                        <CheckCircle size={40} color="var(--accent-green)" style={{ marginBottom: '1rem' }} />
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', margin: '0 0 0.5rem 0', fontWeight: 'bold' }}>
                          {isEn ? 'All caught up!' : 'صندوق الدعم فارغ تماماً'}
                        </p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                          {isEn ? 'No pending user support tickets or lockout complaints.' : 'لا توجد أي رسائل أو طلبات مساعدة معلقة حالياً.'}
                        </p>
                      </div>
                    ) : (
                      supportTickets.map(ticket => (
                        <div
                          key={ticket.id}
                          style={{
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            borderRadius: '16px',
                            padding: '1.25rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.75rem'
                          }}
                        >
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
                            <div>
                              <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-primary)', fontSize: '1rem' }}>{ticket.userName}</h4>
                              <div style={{ display: 'flex', gap: '12px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                <span>{ticket.contactInfo}</span>
                                <span>•</span>
                                <span>{new Date(ticket.timestamp).toLocaleString(isEn ? 'en-US' : 'ar-KW')}</span>
                              </div>
                            </div>

                            <span style={{
                              fontSize: '0.75rem',
                              padding: '2px 8px',
                              borderRadius: '100px',
                              background: ticket.status === 'open' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                              color: ticket.status === 'open' ? '#f59e0b' : 'var(--accent-green)',
                              fontWeight: 'bold'
                            }}>
                              {ticket.status === 'open' ? (isEn ? 'OPEN' : 'مفتوحة') : (isEn ? 'RESOLVED' : 'محلولة')}
                            </span>
                          </div>

                          <div style={{
                            padding: '0.85rem 1rem',
                            background: 'var(--bg-card)',
                            borderRadius: '10px',
                            border: '1px solid var(--border)',
                            color: 'var(--text-primary)',
                            fontSize: '0.9rem',
                            lineHeight: '1.5',
                            whiteSpace: 'pre-wrap'
                          }}>
                            {ticket.message}
                          </div>

                          {ticket.status === 'open' && (
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                              <a
                                href={`https://wa.me/${ticket.contactInfo.replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-secondary"
                                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                              >
                                <ExternalLink size={12} />
                                {isEn ? 'Reply via Whatsapp' : 'الرد واتساب'}
                              </a>
                              
                              <button
                                onClick={() => handleResolveTicket(ticket.id)}
                                className="btn btn-primary"
                                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem', background: 'var(--accent-green)', color: '#fff', border: 'none', fontWeight: 'bold' }}
                              >
                                {isEn ? 'Mark as Resolved' : 'تمييز كمكتمل'}
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: SECURITY AUDIT LOGGER */}
              {activeTab === 'audit' && (
                <div className="animate-fade-in">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                    <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.25rem' }}>
                      {isEn ? 'Security Operations Audit Log' : 'سجل العمليات الإدارية والمراقبة'}
                    </h3>

                    <div style={{ position: 'relative', width: '100%', maxWidth: '280px' }}>
                      <input
                        type="text"
                        placeholder={isEn ? "Search operations..." : "ابحث عن عملية أو إداري..."}
                        value={auditSearch}
                        onChange={(e) => setAuditSearch(e.target.value)}
                        className="input-field"
                        style={{ width: '100%', padding: '0.5rem 2rem 0.5rem 1rem', borderRadius: '8px' }}
                      />
                      <Search size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    </div>
                  </div>

                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                    {isEn 
                      ? 'System operations tracking log. Any staff promotion, user lockout/override or configuration shift is archived automatically with timestamp and operator details.'
                      : 'سجل تتبع أمان النظام. أي ترقية رتبة، أو حظر للمستخدمين، أو تغيير إعدادات يُسجّل تلقائياً مع الوقت وتفاصيل المنفّذ.'}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {filteredAudit.length === 0 ? (
                      <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                        {isEn ? 'No audit logs found matching filter.' : 'سجل المراقبة فارغ.'}
                      </p>
                    ) : (
                      filteredAudit.slice(0, 50).map(log => (
                        <div
                          key={log.id}
                          style={{
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            borderRadius: '12px',
                            padding: '0.75rem 1rem',
                            fontSize: '0.85rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.25rem'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                            <span style={{ fontWeight: 'bold', color: 'var(--accent-gold, #cca43b)' }}>{log.action}</span>
                            <span>{new Date(log.timestamp).toLocaleString(isEn ? 'en-US' : 'ar-KW')}</span>
                          </div>
                          <div style={{ color: 'var(--text-primary)', marginTop: '0.2rem' }}>{log.details}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>
                            {isEn ? `Operator: ${log.actor || 'System'}` : `بواسطة المشرف: ${log.actor || 'النظام'}`}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      </div>

      {/* Financial Inspector Modal */}
      {inspectingUser && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          direction: isEn ? 'ltr' : 'rtl'
        }}>
          <div className="glass-panel animate-fade-in-up" style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '24px',
            width: '100%',
            maxWidth: '850px',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: 'var(--md-sys-elevation-4)'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--bg-input)'
            }}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 'bold' }}>
                  {isEn ? `Financial Inspector: ${inspectingUser.name}` : `مفتش ومحرر السجلات المالية: ${inspectingUser.name}`}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {isEn ? `Role: ${inspectingUser.role} | Status: ${inspectingUser.status}` : `الصلاحية: ${inspectingUser.role} | الحالة: ${inspectingUser.status}`}
                </span>
              </div>
              <button
                onClick={() => {
                  setInspectingUser(null);
                  setInspectingData(null);
                }}
                className="btn btn-secondary"
                style={{ padding: '0.4rem 0.8rem', borderRadius: '8px' }}
              >
                {isEn ? 'Close' : 'إغلاق'}
              </button>
            </div>

            {inspectingLoading ? (
              <div style={{ padding: '4rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                <div className="animate-spin" style={{ width: '36px', height: '36px', border: '3px solid var(--border)', borderTopColor: 'var(--accent-gold, #cca43b)', borderRadius: '50%' }} />
              </div>
            ) : inspectingData ? (
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
                
                {/* Modal Sub-Tabs */}
                <div style={{
                  display: 'flex',
                  borderBottom: '1px solid var(--border)',
                  background: 'var(--bg-input)',
                  padding: '0.5rem 1rem',
                  gap: '0.5rem'
                }}>
                  <button
                    onClick={() => setActiveInspectorTab('settings')}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: activeInspectorTab === 'settings' ? 'var(--bg-card)' : 'transparent',
                      color: activeInspectorTab === 'settings' ? 'var(--accent-gold)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 'bold'
                    }}
                  >
                    {isEn ? 'Journey Parameters' : 'إعدادات خطة الرحلة'}
                  </button>
                  <button
                    onClick={() => setActiveInspectorTab('assets')}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: activeInspectorTab === 'assets' ? 'var(--bg-card)' : 'transparent',
                      color: activeInspectorTab === 'assets' ? 'var(--accent-gold)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 'bold'
                    }}
                  >
                    {isEn ? 'Assets & Liabilities' : 'الأصول والالتزامات'}
                  </button>
                  <button
                    onClick={() => setActiveInspectorTab('income_expense')}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: activeInspectorTab === 'income_expense' ? 'var(--bg-card)' : 'transparent',
                      color: activeInspectorTab === 'income_expense' ? 'var(--accent-gold)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 'bold'
                    }}
                  >
                    {isEn ? 'Income & Expenses' : 'المداخيل والمصاريف'}
                  </button>
                  
                  {/* PIN Reset Shortcut */}
                  <div style={{
                    marginLeft: isEn ? 'auto' : '0',
                    marginRight: !isEn ? 'auto' : '0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>PIN:</span>
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="••••"
                      value={userPinOverride}
                      onChange={(e) => setUserPinOverride(e.target.value.replace(/\D/g, ''))}
                      style={{
                        width: '60px',
                        padding: '0.2rem 0.4rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        textAlign: 'center',
                        fontSize: '0.85rem'
                      }}
                    />
                    <button
                      onClick={async () => {
                        if (userPinOverride.length !== 4) {
                          addToast(isEn ? 'PIN must be exactly 4 digits' : 'يجب أن يكون الرمز السري مكوناً من 4 أرقام', 'error');
                          return;
                        }
                        try {
                          if (!canManageTarget(currentUser.role, inspectingUser.role)) {
                            throw new Error(isEn ? 'You cannot modify PINs for users of equal or higher rank.' : 'لا يمكنك تعديل الرمز السري لمستخدمين في نفس مستواك أو أعلى.');
                          }
                          await api.updatePin(inspectingUser.name, userPinOverride);
                          api.addAuditLog(currentUser.name || currentUser.email, 'RESET_PIN', `Admin reset PIN for user [${inspectingUser.name}]`);
                          addToast(isEn ? 'PIN reset successfully' : 'تم تغيير الرمز السري بنجاح', 'success');
                          loadAdminData();
                          setUserPinOverride(''); // Clear input after successful reset
                        } catch (e) {
                          addToast(e.message || (isEn ? 'Failed to update PIN' : 'فشل تغيير الرمز السري'), 'error');
                        }
                      }}
                      className="btn btn-primary"
                      style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px' }}
                    >
                      {isEn ? 'Reset' : 'تحديث'}
                    </button>
                  </div>
                </div>

                {/* Tab Scroll Content */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  
                  {/* INSPECTOR TAB 1: SETTINGS */}
                  {activeInspectorTab === 'settings' && (
                    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                          {isEn ? 'Country of Residence' : 'بلد الإقامة'}
                        </label>
                        <input
                          type="text"
                          value={inspectingData.settings?.country || ''}
                          onChange={(e) => {
                            const settings = inspectingData.settings || {};
                            setInspectingData({
                              ...inspectingData,
                              settings: { ...settings, country: e.target.value }
                            });
                          }}
                          className="input-field"
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px' }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                          {isEn ? 'Preferred Currency' : 'العملة المفضلة'}
                        </label>
                        <select
                          value={inspectingData.settings?.currency || 'KWD'}
                          onChange={(e) => {
                            const settings = inspectingData.settings || {};
                            setInspectingData({
                              ...inspectingData,
                              settings: { ...settings, currency: e.target.value }
                            });
                          }}
                          style={{
                            width: '100%',
                            padding: '0.5rem',
                            borderRadius: '8px',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-primary)'
                          }}
                        >
                          <option value="KWD">KWD (دينار كويتي)</option>
                          <option value="USD">USD (دولار أمريكي)</option>
                          <option value="SAR">SAR (ريال سعودي)</option>
                          <option value="AED">AED (درهم إماراتي)</option>
                          <option value="QAR">QAR (ريال قطري)</option>
                          <option value="BHD">BHD (دينار بحريني)</option>
                          <option value="OMR">OMR (ريال عماني)</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                          {isEn ? 'Target Retirement Age' : 'سن التقاعد المستهدف'}
                        </label>
                        <input
                          type="number"
                          value={inspectingData.settings?.retirementAge || 60}
                          onChange={(e) => {
                            const settings = inspectingData.settings || {};
                            setInspectingData({
                              ...inspectingData,
                              settings: { ...settings, retirementAge: parseInt(e.target.value, 10) || 60 }
                            });
                          }}
                          className="input-field"
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px' }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                          {isEn ? 'Expected Annual Return (%)' : 'العائد الاستثماري المتوقع (%)'}
                        </label>
                        <input
                          type="number"
                          value={inspectingData.settings?.annualInvestmentReturn || 7}
                          onChange={(e) => {
                            const settings = inspectingData.settings || {};
                            setInspectingData({
                              ...inspectingData,
                              settings: { ...settings, annualInvestmentReturn: parseFloat(e.target.value) || 7 }
                            });
                          }}
                          className="input-field"
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px' }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                          {isEn ? 'Risk Tolerance Profile' : 'الملف الاستثماري ودرجة المخاطرة'}
                        </label>
                        <select
                          value={inspectingData.settings?.riskLevel || 'Moderate'}
                          onChange={(e) => {
                            const settings = inspectingData.settings || {};
                            setInspectingData({
                              ...inspectingData,
                              settings: { ...settings, riskLevel: e.target.value }
                            });
                          }}
                          style={{
                            width: '100%',
                            padding: '0.5rem',
                            borderRadius: '8px',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-primary)'
                          }}
                        >
                          <option value="Conservative">{isEn ? 'Conservative' : 'محافظ جداً'}</option>
                          <option value="Moderate">{isEn ? 'Moderate / Balanced' : 'متوازن / معتدل'}</option>
                          <option value="Aggressive">{isEn ? 'Aggressive' : 'مغامر / نمو عالي'}</option>
                        </select>
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                          {isEn ? 'Primary Financial Target' : 'الهدف المالي الرئيسي للمستخدم'}
                        </label>
                        <input
                          type="text"
                          value={inspectingData.settings?.primaryGoal || ''}
                          onChange={(e) => {
                            const settings = inspectingData.settings || {};
                            setInspectingData({
                              ...inspectingData,
                              settings: { ...settings, primaryGoal: e.target.value }
                            });
                          }}
                          className="input-field"
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px' }}
                        />
                      </div>
                    </div>
                  )}

                  {/* INSPECTOR TAB 2: ASSETS & LIABILITIES */}
                  {activeInspectorTab === 'assets' && (
                    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                      
                      {/* Assets Column */}
                      <div>
                        <h4 style={{ margin: '0 0 1rem 0', color: 'var(--accent-green)', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                          {isEn ? 'Assets Inventory' : 'أصول وممتلكات العضو'}
                        </h4>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                          {(inspectingData.assets || []).length === 0 ? (
                            <p style={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              {isEn ? 'No assets registered.' : 'لا توجد أصول مسجلة حالياً.'}
                            </p>
                          ) : (
                            (inspectingData.assets || []).map((asset, idx) => (
                              <div key={asset.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-input)', padding: '0.4rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{asset.name}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <input
                                    type="number"
                                    value={asset.value}
                                    onChange={(e) => {
                                      const updatedAssets = [...(inspectingData.assets || [])];
                                      updatedAssets[idx].value = parseFloat(e.target.value) || 0;
                                      setInspectingData({ ...inspectingData, assets: updatedAssets });
                                    }}
                                    style={{
                                      width: '90px',
                                      padding: '0.2rem 0.4rem',
                                      borderRadius: '4px',
                                      border: '1px solid var(--border)',
                                      background: 'var(--bg-card)',
                                      color: 'var(--text-primary)',
                                      fontSize: '0.8rem'
                                    }}
                                  />
                                  <button
                                    onClick={() => {
                                      const updated = (inspectingData.assets || []).filter((_, i) => i !== idx);
                                      setInspectingData({ ...inspectingData, assets: updated });
                                    }}
                                    style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Add Asset Sub-form */}
                        <div style={{ background: 'var(--bg-input)', padding: '0.85rem', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{isEn ? 'Add New Asset' : 'إضافة أصل جديد'}</span>
                          <input
                            type="text"
                            placeholder={isEn ? "Asset Name (e.g. Real Estate)" : "اسم الأصل (مثال: عقار)"}
                            value={newAsset.name}
                            onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
                            className="input-field"
                            style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px' }}
                          />
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <input
                              type="number"
                              placeholder={isEn ? "Value" : "القيمة"}
                              value={newAsset.value}
                              onChange={(e) => setNewAsset({ ...newAsset, value: e.target.value })}
                              className="input-field"
                              style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px', flex: 1 }}
                            />
                            <button
                              onClick={() => {
                                if (!newAsset.name || !newAsset.value) return;
                                const updated = [...(inspectingData.assets || [])];
                                updated.push({
                                  id: Date.now().toString(),
                                  name: newAsset.name,
                                  value: parseFloat(newAsset.value) || 0,
                                  category: newAsset.category
                                });
                                setInspectingData({ ...inspectingData, assets: updated });
                                setNewAsset({ name: '', value: '', category: 'Cash' });
                              }}
                              className="btn btn-primary"
                              style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', borderRadius: '6px' }}
                            >
                              {isEn ? 'Add' : 'إضافة'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Liabilities Column */}
                      <div>
                        <h4 style={{ margin: '0 0 1rem 0', color: '#ef4444', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                          {isEn ? 'Liabilities Inventory' : 'التزامات وديون العضو'}
                        </h4>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                          {(inspectingData.liabilities || []).length === 0 ? (
                            <p style={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              {isEn ? 'No liabilities registered.' : 'لا توجد ديون مسجلة حالياً.'}
                            </p>
                          ) : (
                            (inspectingData.liabilities || []).map((liab, idx) => (
                              <div key={liab.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-input)', padding: '0.4rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{liab.name}</span>
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? `Rate: ${liab.interestRate || 0}%` : `الفائدة: ${liab.interestRate || 0}%`}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <input
                                    type="number"
                                    value={liab.value}
                                    onChange={(e) => {
                                      const updatedLiab = [...(inspectingData.liabilities || [])];
                                      updatedLiab[idx].value = parseFloat(e.target.value) || 0;
                                      setInspectingData({ ...inspectingData, liabilities: updatedLiab });
                                    }}
                                    style={{
                                      width: '90px',
                                      padding: '0.2rem 0.4rem',
                                      borderRadius: '4px',
                                      border: '1px solid var(--border)',
                                      background: 'var(--bg-card)',
                                      color: 'var(--text-primary)',
                                      fontSize: '0.8rem'
                                    }}
                                  />
                                  <button
                                    onClick={() => {
                                      const updated = (inspectingData.liabilities || []).filter((_, i) => i !== idx);
                                      setInspectingData({ ...inspectingData, liabilities: updated });
                                    }}
                                    style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Add Liability Sub-form */}
                        <div style={{ background: 'var(--bg-input)', padding: '0.85rem', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{isEn ? 'Add New Liability' : 'إضافة التزام/دين جديد'}</span>
                          <input
                            type="text"
                            placeholder={isEn ? "Liability Name (e.g. Car Loan)" : "اسم الدين (مثال: قرض السيارة)"}
                            value={newLiability.name}
                            onChange={(e) => setNewLiability({ ...newLiability, name: e.target.value })}
                            className="input-field"
                            style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px' }}
                          />
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <input
                              type="number"
                              placeholder={isEn ? "Balance" : "المبلغ المتبقي"}
                              value={newLiability.value}
                              onChange={(e) => setNewLiability({ ...newLiability, value: e.target.value })}
                              className="input-field"
                              style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px', flex: 2 }}
                            />
                            <input
                              type="number"
                              placeholder="%"
                              value={newLiability.interestRate}
                              onChange={(e) => setNewLiability({ ...newLiability, interestRate: e.target.value })}
                              className="input-field"
                              style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px', flex: 1 }}
                            />
                            <button
                              onClick={() => {
                                if (!newLiability.name || !newLiability.value) return;
                                const updated = [...(inspectingData.liabilities || [])];
                                updated.push({
                                  id: Date.now().toString(),
                                  name: newLiability.name,
                                  value: parseFloat(newLiability.value) || 0,
                                  interestRate: parseFloat(newLiability.interestRate) || 0,
                                  category: newLiability.category
                                });
                                setInspectingData({ ...inspectingData, liabilities: updated });
                                setNewLiability({ name: '', value: '', category: 'Debt', interestRate: '' });
                              }}
                              className="btn btn-primary"
                              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', borderRadius: '6px' }}
                            >
                              {isEn ? 'Add' : 'إضافة'}
                            </button>
                          </div>
                        </div>
                      </div>

                    </div>
                  )}

                  {/* INSPECTOR TAB 3: INCOME & EXPENSE */}
                  {activeInspectorTab === 'income_expense' && (
                    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                      
                      {/* Income Column */}
                      <div>
                        <h4 style={{ margin: '0 0 1rem 0', color: 'var(--accent-green)', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                          {isEn ? 'Income Sources' : 'مصادر الدخل والمداخيل'}
                        </h4>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                          {(inspectingData.income || []).length === 0 ? (
                            <p style={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              {isEn ? 'No income source registered.' : 'لا توجد مداخيل مسجلة حالياً.'}
                            </p>
                          ) : (
                            (inspectingData.income || []).map((inc, idx) => (
                              <div key={inc.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-input)', padding: '0.4rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{inc.name}</span>
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{inc.period === 'yearly' ? (isEn ? 'Yearly' : 'سنوي') : (isEn ? 'Monthly' : 'شهري')}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <input
                                    type="number"
                                    value={inc.value}
                                    onChange={(e) => {
                                      const updatedInc = [...(inspectingData.income || [])];
                                      updatedInc[idx].value = parseFloat(e.target.value) || 0;
                                      setInspectingData({ ...inspectingData, income: updatedInc });
                                    }}
                                    style={{
                                      width: '90px',
                                      padding: '0.2rem 0.4rem',
                                      borderRadius: '4px',
                                      border: '1px solid var(--border)',
                                      background: 'var(--bg-card)',
                                      color: 'var(--text-primary)',
                                      fontSize: '0.8rem'
                                    }}
                                  />
                                  <button
                                    onClick={() => {
                                      const updated = (inspectingData.income || []).filter((_, i) => i !== idx);
                                      setInspectingData({ ...inspectingData, income: updated });
                                    }}
                                    style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Add Income Sub-form */}
                        <div style={{ background: 'var(--bg-input)', padding: '0.85rem', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{isEn ? 'Add New Income' : 'إضافة دخل جديد'}</span>
                          <input
                            type="text"
                            placeholder={isEn ? "Income Name (e.g. Base Salary)" : "اسم الدخل (مثال: الراتب الأساسي)"}
                            value={newIncome.name}
                            onChange={(e) => setNewIncome({ ...newIncome, name: e.target.value })}
                            className="input-field"
                            style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px' }}
                          />
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <input
                              type="number"
                              placeholder={isEn ? "Amount" : "المبلغ"}
                              value={newIncome.value}
                              onChange={(e) => setNewIncome({ ...newIncome, value: e.target.value })}
                              className="input-field"
                              style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px', flex: 1 }}
                            />
                            <select
                              value={newIncome.period}
                              onChange={(e) => setNewIncome({ ...newIncome, period: e.target.value })}
                              style={{
                                padding: '0.4rem',
                                borderRadius: '6px',
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border)',
                                color: 'var(--text-primary)',
                                fontSize: '0.8rem'
                              }}
                            >
                              <option value="monthly">{isEn ? 'Monthly' : 'شهري'}</option>
                              <option value="yearly">{isEn ? 'Yearly' : 'سنوي'}</option>
                            </select>
                            <button
                              onClick={() => {
                                if (!newIncome.name || !newIncome.value) return;
                                const updated = [...(inspectingData.income || [])];
                                updated.push({
                                  id: Date.now().toString(),
                                  name: newIncome.name,
                                  value: parseFloat(newIncome.value) || 0,
                                  period: newIncome.period
                                });
                                setInspectingData({ ...inspectingData, income: updated });
                                setNewIncome({ name: '', value: '', period: 'monthly' });
                              }}
                              className="btn btn-primary"
                              style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', borderRadius: '6px' }}
                            >
                              {isEn ? 'Add' : 'إضافة'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Expense Column */}
                      <div>
                        <h4 style={{ margin: '0 0 1rem 0', color: '#ef4444', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                          {isEn ? 'Monthly Expenses' : 'المصاريف والتكاليف'}
                        </h4>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                          {(inspectingData.expenses || []).length === 0 ? (
                            <p style={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              {isEn ? 'No expenses registered.' : 'لا توجد مصاريف مسجلة حالياً.'}
                            </p>
                          ) : (
                            (inspectingData.expenses || []).map((exp, idx) => (
                              <div key={exp.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-input)', padding: '0.4rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{exp.name}</span>
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{exp.period === 'yearly' ? (isEn ? 'Yearly' : 'سنوي') : (isEn ? 'Monthly' : 'شهري')}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <input
                                    type="number"
                                    value={exp.value}
                                    onChange={(e) => {
                                      const updatedExp = [...(inspectingData.expenses || [])];
                                      updatedExp[idx].value = parseFloat(e.target.value) || 0;
                                      setInspectingData({ ...inspectingData, expenses: updatedExp });
                                    }}
                                    style={{
                                      width: '90px',
                                      padding: '0.2rem 0.4rem',
                                      borderRadius: '4px',
                                      border: '1px solid var(--border)',
                                      background: 'var(--bg-card)',
                                      color: 'var(--text-primary)',
                                      fontSize: '0.8rem'
                                    }}
                                  />
                                  <button
                                    onClick={() => {
                                      const updated = (inspectingData.expenses || []).filter((_, i) => i !== idx);
                                      setInspectingData({ ...inspectingData, expenses: updated });
                                    }}
                                    style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Add Expense Sub-form */}
                        <div style={{ background: 'var(--bg-input)', padding: '0.85rem', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{isEn ? 'Add New Expense' : 'إضافة مصروف جديد'}</span>
                          <input
                            type="text"
                            placeholder={isEn ? "Expense Name (e.g. Rent)" : "اسم المصروف (مثال: إيجار)"}
                            value={newExpense.name}
                            onChange={(e) => setNewExpense({ ...newExpense, name: e.target.value })}
                            className="input-field"
                            style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px' }}
                          />
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <input
                              type="number"
                              placeholder={isEn ? "Amount" : "المبلغ"}
                              value={newExpense.value}
                              onChange={(e) => setNewExpense({ ...newExpense, value: e.target.value })}
                              className="input-field"
                              style={{ padding: '0.4rem', fontSize: '0.8rem', borderRadius: '6px', flex: 1 }}
                            />
                            <select
                              value={newExpense.period}
                              onChange={(e) => setNewExpense({ ...newExpense, period: e.target.value })}
                              style={{
                                padding: '0.4rem',
                                borderRadius: '6px',
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border)',
                                color: 'var(--text-primary)',
                                fontSize: '0.8rem'
                              }}
                            >
                              <option value="monthly">{isEn ? 'Monthly' : 'شهري'}</option>
                              <option value="yearly">{isEn ? 'Yearly' : 'سنوي'}</option>
                            </select>
                            <button
                              onClick={() => {
                                if (!newExpense.name || !newExpense.value) return;
                                const updated = [...(inspectingData.expenses || [])];
                                updated.push({
                                  id: Date.now().toString(),
                                  name: newExpense.name,
                                  value: parseFloat(newExpense.value) || 0,
                                  period: newExpense.period
                                });
                                setInspectingData({ ...inspectingData, expenses: updated });
                                setNewExpense({ name: '', value: '', period: 'monthly' });
                              }}
                              className="btn btn-primary"
                              style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', borderRadius: '6px' }}
                            >
                              {isEn ? 'Add' : 'إضافة'}
                            </button>
                          </div>
                        </div>
                      </div>

                    </div>
                  )}

                </div>

                {/* Modal Footer Controls */}
                <div style={{
                  padding: '1.25rem 1.5rem',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--bg-input)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.75rem'
                }}>
                  <button
                    onClick={() => {
                      setInspectingUser(null);
                      setInspectingData(null);
                    }}
                    className="btn btn-secondary"
                    style={{ padding: '0.6rem 1.5rem', borderRadius: '8px' }}
                  >
                    {isEn ? 'Cancel' : 'إلغاء'}
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        if (!canManageTarget(currentUser.role, inspectingUser.role)) {
                          throw new Error(isEn ? 'You cannot modify financial records for users of equal or higher rank.' : 'لا يمكنك تعديل بيانات مستخدمين في نفس مستواك أو أعلى.');
                        }
                        await api.saveFinancialData(inspectingUser.name, inspectingData);
                        api.addAuditLog(
                          currentUser.name || currentUser.email,
                          'INSPECT_OVERRIDE',
                          `Overrode/updated financial records & settings for user [${inspectingUser.name}]`
                        );
                        addToast(isEn ? 'User financial profile saved successfully' : 'تم حفظ وتحديث السجل المالي للمستخدم بنجاح', 'success');
                        setInspectingUser(null);
                        setInspectingData(null);
                        loadAdminData();
                      } catch (e) {
                        addToast(e.message || (isEn ? 'Failed to save changes' : 'فشل حفظ التعديلات'), 'error');
                      }
                    }}
                    className="btn btn-primary"
                    style={{ padding: '0.6rem 2rem', borderRadius: '8px', background: 'var(--accent-green)', color: '#fff', border: 'none', fontWeight: 'bold' }}
                  >
                    {isEn ? 'Save Profile Data' : 'حفظ بيانات الملف'}
                  </button>
                </div>

              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Create Staff Account Modal */}
      {showCreateStaffModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          direction: isEn ? 'ltr' : 'rtl'
        }}>
          <form 
            onSubmit={handleCreateStaff}
            className="glass-panel animate-fade-in-up" 
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '24px',
              width: '100%',
              maxWidth: '450px',
              boxShadow: 'var(--md-sys-elevation-4)',
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--bg-input)'
            }}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 'bold' }}>
                  {isEn ? 'Create Staff Account' : 'إنشاء حساب إداري جديد'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateStaffModal(false)}
                className="btn btn-secondary"
                style={{ padding: '0.4rem 0.8rem', borderRadius: '8px' }}
              >
                {isEn ? 'Close' : 'إغلاق'}
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                  {isEn ? 'Username / Profile Name' : 'اسم المستخدم / اسم الملف الشخصي'} <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={isEn ? "Enter profile name" : "أدخل اسم الملف الشخصي"}
                  value={createStaffForm.username}
                  onChange={(e) => setCreateStaffForm({ ...createStaffForm, username: e.target.value })}
                  className="input-field"
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                  {isEn ? 'Email Address' : 'البريد الإلكتروني'}
                </label>
                <input
                  type="email"
                  placeholder={isEn ? "Enter email address (optional)" : "أدخل البريد الإلكتروني (اختياري)"}
                  value={createStaffForm.email}
                  onChange={(e) => setCreateStaffForm({ ...createStaffForm, email: e.target.value })}
                  className="input-field"
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                  {isEn ? 'PIN Code (4 Digits)' : 'الرمز السري (4 أرقام)'} <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={4}
                  placeholder={isEn ? "Enter 4-digit PIN" : "أدخل 4 أرقام للرمز السري"}
                  value={createStaffForm.pin}
                  onChange={(e) => setCreateStaffForm({ ...createStaffForm, pin: e.target.value.replace(/\D/g, '') })}
                  className="input-field"
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', textAlign: 'center', letterSpacing: '0.2em', fontWeight: 'bold' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.35rem' }}>
                  {isEn ? 'Administrative Role' : 'الصلاحية الإدارية'} <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  value={createStaffForm.role}
                  onChange={(e) => setCreateStaffForm({ ...createStaffForm, role: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem',
                    borderRadius: '8px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    cursor: 'pointer'
                  }}
                >
                  {availableRoles.map(role => (
                    <option key={role.value} value={role.value}>{role.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-input)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem'
            }}>
              <button
                type="button"
                onClick={() => setShowCreateStaffModal(false)}
                className="btn btn-secondary"
                style={{ padding: '0.6rem 1.5rem', borderRadius: '8px' }}
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                disabled={createStaffLoading}
                className="btn btn-primary"
                style={{ 
                  padding: '0.6rem 2rem', 
                  borderRadius: '8px', 
                  background: 'var(--accent-gold, #cca43b)', 
                  color: 'var(--text-on-gold)', 
                  border: 'none', 
                  fontWeight: 'bold',
                  cursor: createStaffLoading ? 'not-allowed' : 'pointer',
                  opacity: createStaffLoading ? 0.7 : 1
                }}
              >
                {createStaffLoading 
                  ? (isEn ? 'Creating...' : 'جاري الإنشاء...') 
                  : (isEn ? 'Create Account' : 'إنشاء الحساب')
                }
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
