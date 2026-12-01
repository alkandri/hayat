import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { Check, Save, FolderUp, RefreshCw, User, Briefcase, Settings2, ShieldCheck, Lock } from 'lucide-react';

import { IdentityTab } from './IdentityTab';
import { FinancialTab } from './FinancialTab';
import { TaxesTab } from './TaxesTab';
import { SystemTab } from './SystemTab';
import SecurityTab from './SecurityTab';

const DEFAULT_PROFILE = {
  firstName: '',
  lastName: '',
  fullName: '',
  charity: '',
  country: 'Kuwait',
  currency: 'dinars',
  currencySymbol: 'KWD',
  fxRate: 0.30173,
  age: 30,
  retirementAge: 60,
  investReturn: 8,
  risk: 'moderate',
  monthlyExpenses: 0,
  lifeInsurance: 0,
  dependents: 0,
  primaryGoal: 'retirement',
  taxDeadline: '',
  eduProgram: '',
  fedTax: 0,
  stateTax: 0,
  ssTax: 0,
  otherTax: 0,
  hasTaxes: false,
  isProfileComplete: false,
  lockTimeout: 3,
  sidebarPinned: false,
  enablePushNotifications: true,
  showQuickActions: false,
  navStyle: 'sidebar',
  floatingDockItems: [],
  requireSessionPin: false,
};

export const isDemoDisplayLabel = (name) => {
  if (!name) return false;
  const n = String(name).trim().toLowerCase();
  return (
    ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'demo-user'].includes(n) ||
    n.includes('(demo)') ||
    n.includes('(تجريبي)')
  );
};

export const isEphemeralDemoAccount = (user) => {
  if (!user) return true;
  const uid = String(user.id || '').trim().toLowerCase();
  const role = String(user.role || '').trim().toLowerCase();
  const uname = String(user.name || '').trim().toLowerCase();
  const uemail = String(user.email || '').trim().toLowerCase();
  if (role === 'guest' || uid === 'guest' || uid === 'demo-user' || uid.startsWith('demo-')) {
    return true;
  }
  if (
    (!uemail || uemail === 'demo@financeos.com') &&
    ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'demo-user'].includes(uname)
  ) {
    return true;
  }
  return false;
};

export default function SettingsProfile() {
  const { financialData, updateExerciseData, updateExerciseDataSync, saveFinancialDataImmediate, exportData, importData, clearFinancialData, loadDemoFinancialData, convertAllFinancialData } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const { currentUser, logout, updateUserName } = useAuth();
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState('identity');

  const p = financialData?.settings && Object.keys(financialData.settings).length > 0 ? financialData.settings : DEFAULT_PROFILE;

  const isDemo = useMemo(() => isEphemeralDemoAccount(currentUser), [currentUser]);
  const hasDemoDisplayName = isDemoDisplayLabel(p.firstName) || isDemoDisplayLabel(currentUser?.name);

  // Resolve initial First Name and Last Name safely without concatenating compound first names into last name
  const { currentFirstName, currentLastName } = useMemo(() => {
    let fName = p.firstName;
    let lName = p.lastName;

    if (hasDemoDisplayName && typeof fName === 'string' && fName.trim()) {
      return { currentFirstName: fName.trim(), currentLastName: typeof lName === 'string' ? lName.trim() : '' };
    }

    // If both firstName and lastName are present as distinct fields in settings, prioritize them
    if (typeof fName === 'string' && typeof lName === 'string' && (fName || lName)) {
      // Check if fName was corrupted by legacy code into full name (ends with lName)
      if (lName && fName.endsWith(` ${lName}`)) {
        fName = fName.slice(0, -(` ${lName}`).length).trim();
      }
      return { currentFirstName: fName, currentLastName: lName };
    }

    // Fallback: derive from full name (currentUser.name or p.fullName or p.firstName)
    const rawFull = (p.fullName || p.firstName || currentUser?.name || '').trim();
    if (!rawFull) {
      return { currentFirstName: '', currentLastName: '' };
    }
    if (hasDemoDisplayName) {
      return { currentFirstName: rawFull, currentLastName: '' };
    }
    const parts = rawFull.split(/\s+/);
    return {
      currentFirstName: parts[0] || '',
      currentLastName: parts.slice(1).join(' ') || ''
    };
  }, [p.firstName, p.lastName, p.fullName, currentUser?.name, hasDemoDisplayName]);

  const initialValues = useMemo(() => ({
    ...DEFAULT_PROFILE,
    ...p,
    age: Number(p.age) >= 18 ? Number(p.age) : 30,
    retirementAge: Number(p.retirementAge) >= 40 ? Number(p.retirementAge) : 60,
    primaryGoal: p.primaryGoal || 'retirement',
    firstName: currentFirstName,
    lastName: currentLastName
  }), [p, currentFirstName, currentLastName]);

  const methods = useForm({
    defaultValues: initialValues,
    mode: 'onChange'
  });

  const { handleSubmit, reset, watch, getValues, formState: { isDirty } } = methods;
  const activeUserKey = currentUser?.id || currentUser?.name || '';
  const ownerKeyRef = useRef(activeUserKey);
  const pendingAutoSaveRef = useRef(false);
  const autoSaveTimerRef = useRef(null);

  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      ownerKeyRef.current = activeUserKey;
      pendingAutoSaveRef.current = false;
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    }
  }, [activeUserKey]);

  useEffect(() => {
    if (!isDirty) {
      reset(initialValues);
    }
  }, [initialValues, isDirty, reset]);

  const isActiveOwnerValid = useCallback(() => {
    if (typeof window !== 'undefined' && window.isSwitchingUser) return false;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const currStr = window.localStorage.getItem('finance_app_current_user');
        if (!currStr) return false;
        const curr = JSON.parse(currStr);
        const normOwner = String(ownerKeyRef.current || '').trim().normalize('NFC').toLowerCase();
        const normId = String(curr?.id || '').trim().normalize('NFC').toLowerCase();
        const normName = String(curr?.name || '').trim().normalize('NFC').toLowerCase();
        if (!normOwner || (normOwner !== normId && normOwner !== normName)) return false;
      } catch {
        return false;
      }
    }
    return true;
  }, []);

  const flushSettingsSync = useCallback((rawValues = null) => {
    if (!isActiveOwnerValid()) return;
    const currentData = rawValues || getValues();
    const first = (currentData.firstName || '').trim();
    const last = (currentData.lastName || '').trim();
    const newFullName = `${first} ${last}`.trim();
    const settingsData = {
      ...currentData,
      isProfileComplete: true,
      firstName: first,
      lastName: last,
      fullName: newFullName,
    };
    if (newFullName && currentUser?.name && newFullName !== currentUser.name && !isDemo && typeof updateUserName === 'function') {
      Promise.resolve(updateUserName(currentUser.name, newFullName)).catch(() => {});
    }
    if (typeof updateExerciseDataSync === 'function') {
      updateExerciseDataSync('settings', settingsData);
    } else {
      updateExerciseData('settings', settingsData);
    }
  }, [getValues, isActiveOwnerValid, currentUser?.name, isDemo, updateUserName, updateExerciseDataSync, updateExerciseData]);

  // Flush pending edits synchronously on page reload/close across ALL tabs without blocking the renderer (CP23 Q11)
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (pendingAutoSaveRef.current) {
        pendingAutoSaveRef.current = false;
        flushSettingsSync();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [flushSettingsSync]);

  const saveSettings = useCallback(async (data, isManual = false) => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    pendingAutoSaveRef.current = false;
    if (!isActiveOwnerValid()) return;

    const currentData = data || getValues();
    const first = (currentData.firstName || '').trim();
    const last = (currentData.lastName || '').trim();
    const newFullName = `${first} ${last}`.trim();

    const settingsData = { 
      ...currentData, 
      isProfileComplete: true, 
      firstName: first, 
      lastName: last,
      fullName: newFullName 
    };

    // If user modified their name, synchronize it with Auth store (reading live stored name fallback for rapid sequential saves)
    let nameChanged = false;
    let liveStoredName = currentUser?.name || '';
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const currStr = window.localStorage.getItem('finance_app_current_user');
        if (currStr) {
          const curr = JSON.parse(currStr);
          if (curr?.name && (!currentUser?.id || !curr?.id || curr.id === currentUser.id)) {
            liveStoredName = curr.name;
          }
        }
      } catch {}
    }
    if (newFullName && liveStoredName && newFullName !== liveStoredName && !isDemo) {
      try {
        const updatedUser = await updateUserName(liveStoredName, newFullName);
        ownerKeyRef.current = updatedUser?.id || currentUser?.id || newFullName;
        nameChanged = true;
      } catch (err) {
        console.error('Failed to update user name:', err);
        addToast(err.message || (isEn ? 'Failed to update user name' : 'فشل تحديث الاسم'), 'error');
        return;
      }
    }

    const oldCurrency = p.currencySymbol || 'KWD';
    const newCurrency = settingsData.currencySymbol || 'KWD';
    const oldFxRate = p.fxRate || 1;
    const newFxRate = settingsData.fxRate || 1;

    if (oldCurrency !== newCurrency && oldFxRate !== newFxRate && newFxRate > 0) {
      const ratio = newFxRate / oldFxRate;
      convertAllFinancialData(ratio);
      addToast(isEn ? 'Financial data converted to new currency.' : 'تم تحويل البيانات المالية للعملة الجديدة.', 'success');
    }

    let syncFailed = false;
    if (typeof updateExerciseDataSync === 'function') {
      updateExerciseDataSync('settings', settingsData);
    } else {
      updateExerciseData('settings', settingsData);
    }
    if (isManual && typeof saveFinancialDataImmediate === 'function') {
      const res = await saveFinancialDataImmediate('settings', settingsData);
      if (res && res.synced === false) {
        syncFailed = true;
      }
    }
    
    if (isManual) {
      if (syncFailed) {
        addToast(
          isEn
            ? 'Settings saved locally (Cloud sync unavailable)'
            : 'تم حفظ الإعدادات محلياً (تعذر المزامنة السحابية)',
          'warning'
        );
      } else if (nameChanged) {
        addToast(isEn ? 'Name updated successfully!' : 'تم تحديث الاسم بنجاح!', 'success');
      } else {
        addToast(isEn ? 'Settings saved successfully' : 'تم حفظ الإعدادات بنجاح', 'success');
      }
    }

    // Reset form state to the clean data so isDirty becomes false
    if (isManual) {
      reset({
        ...currentData,
        firstName: first,
        lastName: last
      });
    } else if (!pendingAutoSaveRef.current) {
      reset(currentData, { keepValues: true });
    }
  }, [getValues, isActiveOwnerValid, currentUser?.id, currentUser?.name, isDemo, updateUserName, p.currencySymbol, p.fxRate, convertAllFinancialData, updateExerciseData, updateExerciseDataSync, saveFinancialDataImmediate, reset, isEn, addToast]);

  // Auto-save debounced across all tabs (only on real field edits — ignore programmatic reset() hydration per CP21 Q8 / CP23 Q11)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/incompatible-library
    const subscription = watch((_, info) => {
      if (!info?.name) return;
      pendingAutoSaveRef.current = true;
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = setTimeout(() => {
        autoSaveTimerRef.current = null;
        pendingAutoSaveRef.current = false;
        saveSettings(getValues(), false);
      }, 800);
    });
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      subscription.unsubscribe();
      if (pendingAutoSaveRef.current) {
        pendingAutoSaveRef.current = false;
        flushSettingsSync();
      }
    };
  }, [watch, saveSettings, getValues, flushSettingsSync]);

  const handleTabSwitch = useCallback((nextTabId) => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (pendingAutoSaveRef.current) {
      pendingAutoSaveRef.current = false;
      flushSettingsSync();
    }
    setActiveTab(nextTabId);
  }, [flushSettingsSync]);

  const handleExportData = () => {
    exportData();
    addToast(isEn ? 'Backup file generated successfully' : 'تم استخراج النسخة الاحتياطية بنجاح', 'success');
  };

  const handleImportData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const ok = importData(ev.target?.result);
      if (ok) {
        addToast(isEn ? 'Backup restored successfully!' : 'تم استعادة النسخة الاحتياطية بنجاح!', 'success');
      } else {
        addToast(isEn ? 'Invalid backup file format' : 'صيغة ملف النسخة الاحتياطية غير صالحة', 'error');
      }
    };
    reader.onerror = () => {
      addToast(isEn ? 'Failed to read backup file' : 'تعذر قراءة ملف النسخة الاحتياطية', 'error');
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  const handleClearData = () => {
    if (window.confirm(isEn ? 'Wipe all data and start empty? This cannot be undone.' : 'هل تريد مسح كافة البيانات والبدء من الصفر؟ لا يمكن التراجع عن هذا الإجراء.')) {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      pendingAutoSaveRef.current = false;
      clearFinancialData();
      addToast(isEn ? 'Profile data cleared' : 'تم مسح وإعادة تعيين البيانات', 'info');
      window.location.reload();
    }
  };

  const handleClearSession = async () => {
    if (window.confirm(isEn ? 'Clear only this session data and logout?' : 'هل تريد مسح بيانات هذه الجلسة وتسجيل الخروج؟')) {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      pendingAutoSaveRef.current = false;
      await logout();
      addToast(isEn ? 'Session cleared' : 'تم مسح الجلسة', 'info');
    }
  };

  const handleLoadDemo = () => {
    if (window.confirm(isEn ? 'Load sample demo data? This will overwrite your current numbers.' : 'هل تريد تحميل البيانات التجريبية؟ سيؤدي ذلك لمسح وتجاوز أرقامك الحالية.')) {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      pendingAutoSaveRef.current = false;
      loadDemoFinancialData();
      addToast(isEn ? 'Demo data loaded successfully' : 'تم تحميل البيانات التجريبية بنجاح', 'success');
      window.location.reload();
    }
  };

  const tabs = [
    { id: 'identity', icon: User, labelEn: 'Identity', labelAr: 'الهوية' },
    { id: 'financial', icon: Briefcase, labelEn: 'Financial', labelAr: 'المالية' },
    { id: 'taxes', icon: ShieldCheck, labelEn: 'Taxes & Goals', labelAr: 'الضرائب والأهداف' },
    { id: 'system', icon: Settings2, labelEn: 'System', labelAr: 'النظام' },
    { id: 'security', icon: Lock, labelEn: 'Security', labelAr: 'الأمان' }
  ];

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit((d) => saveSettings(d, true))} className="animate-fade-in" style={{ padding: '2rem 1rem', maxWidth: '1200px', margin: '0 auto' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 className="gradient-text" style={{ fontSize: '2rem', margin: '0 0 0.5rem 0' }}>
              {isEn ? 'Global Settings' : 'إعدادات الملف الشخصي'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              {isEn ? 'Manage your identity, financial assumptions, and system preferences.' : 'إدارة الهوية والافتراضات المالية وتفضيلات النظام.'}
            </p>
          </div>
          
          {/* Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
             <button 
               type="submit" 
               id="save-settings-btn"
               data-testid="save-settings-btn"
               className="btn btn-primary" 
               style={{ 
                 display: 'flex', 
                 alignItems: 'center', 
                 gap: '0.5rem', 
                 padding: '0.8rem 1.25rem', 
                 background: 'var(--accent-primary)', 
                 color: 'var(--text-on-primary)', 
                 fontWeight: 'bold', 
                 borderRadius: '12px',
                 border: 'none',
                 cursor: 'pointer'
               }}
             >
               <Check size={18} /> {isEn ? 'Save Changes' : 'حفظ التغييرات'}
             </button>
             <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
               <Check size={14} style={{ color: 'var(--accent-make)' }} />
               {isEn ? 'Auto-save active' : 'الحفظ التلقائي مفعّل'}
             </div>
             <button type="button" className="btn-secondary" onClick={handleExportData} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1rem', background: 'rgba(99,179,237,0.1)', color: 'var(--accent-protect)', border: '1px solid rgba(99,179,237,0.3)' }}>
               <Save size={18} /> {isEn ? 'Backup' : 'نسخة احتياطية'}
             </button>
             <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1rem', background: 'rgba(246,173,85,0.1)', color: 'var(--accent-make)', border: '1px solid rgba(246,173,85,0.3)', borderRadius: '12px', fontWeight: 'bold', transition: '0.2s' }}>
               <FolderUp size={18} /> {isEn ? 'Restore' : 'استعادة'}
               <input aria-label={isEn ? 'Restore backup file' : 'استعادة ملف النسخة الاحتياطية'} type="file" accept=".json" onChange={handleImportData} style={{ display: 'none' }} />
             </label>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '2rem', flexDirection: 'row', alignItems: 'flex-start' }} className="settings-layout">
          
          {/* Sidebar */}
          <div role="tablist" aria-label={isEn ? 'Settings Sections' : 'أقسام الإعدادات'} className="glass-panel" style={{ width: '250px', flexShrink: 0, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {tabs.map(t => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  id={`settings-tab-${t.id}`}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`settings-panel-${t.id}`}
                  type="button"
                  onClick={() => handleTabSwitch(t.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem',
                    borderRadius: '12px', cursor: 'pointer', border: 'none',
                    background: isActive ? 'var(--accent-blue-10)' : 'transparent',
                    color: isActive ? 'var(--accent-blue)' : 'var(--text-secondary)',
                    fontWeight: isActive ? 'bold' : 'normal',
                    textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s'
                  }}
                  className="hover-effect"
                >
                  <Icon size={20} />
                  <span>{isEn ? t.labelEn : t.labelAr}</span>
                </button>
              );
            })}
          </div>

          {/* Content Area */}
          <div id={`settings-panel-${activeTab}`} role="tabpanel" aria-labelledby={`settings-tab-${activeTab}`} style={{ flex: 1, minWidth: 0 }}>
            {activeTab === 'identity' && <IdentityTab isEn={isEn} onAutoSave={() => saveSettings(getValues(), false)} isDemo={isDemo} />}
            {activeTab === 'financial' && <FinancialTab isEn={isEn} onAutoSave={() => saveSettings(getValues(), false)} />}
            {activeTab === 'taxes' && <TaxesTab isEn={isEn} onAutoSave={() => saveSettings(getValues(), false)} />}
            {activeTab === 'security' && <SecurityTab isEn={isEn} />}
            {activeTab === 'system' && (
              <SystemTab 
                isEn={isEn} 
                onClearData={handleClearData} 
                onClearSession={handleClearSession} 
                onLoadDemo={handleLoadDemo} 
              />
            )}
          </div>
          
        </div>

        <style>{`
          @media (max-width: 768px) {
            .settings-layout {
              flex-direction: column !important;
            }
            .settings-layout > div:first-child {
              width: 100% !important;
              flex-direction: row !important;
              overflow-x: auto;
            }
            .settings-layout > div:first-child > button {
              white-space: nowrap;
            }
          }
        `}</style>
      </form>
    </FormProvider>
  );
}
