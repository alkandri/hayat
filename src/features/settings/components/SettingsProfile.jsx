import { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { Check, Save, FolderUp, RefreshCw, User, Briefcase, Settings2, ShieldCheck } from 'lucide-react';

import { IdentityTab } from './IdentityTab';
import { FinancialTab } from './FinancialTab';
import { TaxesTab } from './TaxesTab';
import { SystemTab } from './SystemTab';

export default function SettingsProfile() {
  const { financialData, updateExerciseData, exportData, importData, clearFinancialData, loadDemoFinancialData, convertAllFinancialData } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const { currentUser, logout, updateUserName } = useAuth();
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState('identity');

  const defaultProfile = {
    firstName: currentUser?.name || '',
    charity: '',
    country: 'Kuwait',
    currency: 'dinars',
    currencySymbol: 'KWD',
    fxRate: 0.30173,
    age: 0,
    retirementAge: 0,
    investReturn: 0,
    risk: 'moderate',
    monthlyExpenses: 0,
    lifeInsurance: 0,
    dependents: 0,
    primaryGoal: '',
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

  const p = financialData?.settings && financialData.settings.isProfileComplete !== undefined ? financialData.settings : defaultProfile;
  
  const currentFullName = currentUser?.name || p.firstName || '';
  const nameParts = currentFullName.trim().split(/\s+/);
  const currentFirstName = nameParts[0] || '';
  const currentLastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';

  const initialValues = {
    ...defaultProfile,
    ...p,
    firstName: currentFirstName,
    lastName: currentLastName
  };

  const methods = useForm({
    defaultValues: initialValues,
    values: initialValues, // Keeps form state in sync when financialData loads/updates, resetting isDirty
    mode: 'onChange'
  });

  const { handleSubmit, reset, formState: { isDirty } } = methods;

  // Removed useBlocker because the app uses <HashRouter> which does not support useBlocker (Data Router only).

  // Window beforeunload (prevents closing tab/window if dirty)
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const onSubmit = async (data) => {
    const newFullName = `${data.firstName || ''} ${data.lastName || ''}`.trim();
    const settingsData = { ...data, isProfileComplete: true, firstName: newFullName };

    const oldCurrency = p.currencySymbol || 'KWD';
    const newCurrency = settingsData.currencySymbol || 'KWD';
    const oldFxRate = p.fxRate || 1;
    const newFxRate = settingsData.fxRate || 1;

    if (newFullName && newFullName !== currentUser?.name) {
      try {
        await updateUserName(currentUser.name, newFullName);
        addToast(isEn ? 'Name updated successfully! Reloading...' : 'تم تحديث الاسم بنجاح! جاري إعادة التحميل...', 'success');
        setTimeout(() => window.location.reload(), 1000);
        return;
      } catch (err) {
        addToast(err.message, 'error');
        return;
      }
    }

    if (oldCurrency !== newCurrency && oldFxRate !== newFxRate && newFxRate > 0) {
      const ratio = newFxRate / oldFxRate;
      convertAllFinancialData(ratio);
      addToast(isEn ? 'Financial data converted to new currency.' : 'تم تحويل البيانات المالية للعملة الجديدة.', 'success');
    }

    updateExerciseData('settings', settingsData);
    addToast(isEn ? 'Settings saved successfully' : 'تم حفظ البيانات بنجاح', 'success');
    
    // Reset form to clear dirty state, but with the new saved data
    reset(data);
  };

  const handleExportData = () => {
    exportData();
  };

  const handleImportData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    importData(file);
    e.target.value = null;
  };

  const handleClearData = () => {
    if (window.confirm(isEn ? 'Wipe all data and start empty? This cannot be undone.' : 'هل تريد مسح كافة البيانات والبدء من الصفر؟ لا يمكن التراجع عن هذا الإجراء.')) {
      clearFinancialData();
      addToast(isEn ? 'Profile data cleared' : 'تم مسح وإعادة تعيين البيانات', 'info');
      window.location.reload();
    }
  };

  const handleClearSession = async () => {
    if (window.confirm(isEn ? 'Clear only this session data and logout?' : 'هل تريد مسح بيانات هذه الجلسة وتسجيل الخروج؟')) {
      await logout();
      addToast(isEn ? 'Session cleared' : 'تم مسح الجلسة', 'info');
    }
  };

  const handleLoadDemo = () => {
    if (window.confirm(isEn ? 'Load sample demo data? This will overwrite your current numbers.' : 'هل تريد تحميل البيانات التجريبية؟ سيؤدي ذلك لمسح وتجاوز أرقامك الحالية.')) {
      loadDemoFinancialData();
      addToast(isEn ? 'Demo data loaded successfully' : 'تم تحميل البيانات التجريبية بنجاح', 'success');
      window.location.reload();
    }
  };

  const tabs = [
    { id: 'identity', icon: User, labelEn: 'Identity', labelAr: 'الهوية' },
    { id: 'financial', icon: Briefcase, labelEn: 'Financial', labelAr: 'المالية' },
    { id: 'taxes', icon: ShieldCheck, labelEn: 'Taxes & Goals', labelAr: 'الضرائب والأهداف' },
    { id: 'system', icon: Settings2, labelEn: 'System', labelAr: 'النظام' }
  ];

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="animate-fade-in" style={{ padding: '2rem 1rem', maxWidth: '1200px', margin: '0 auto' }}>
        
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
             <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 2rem', fontSize: '1.1rem', opacity: isDirty ? 1 : 0.8 }}>
               <Check size={18} /> {isEn ? 'Save Changes' : 'حفظ التعديلات'}
             </button>
             <button type="button" className="btn-secondary" onClick={handleExportData} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1rem', background: 'rgba(99,179,237,0.1)', color: 'var(--accent-protect)', border: '1px solid rgba(99,179,237,0.3)' }}>
               <Save size={18} /> {isEn ? 'Backup' : 'نسخة احتياطية'}
             </button>
             <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1rem', background: 'rgba(246,173,85,0.1)', color: 'var(--accent-make)', border: '1px solid rgba(246,173,85,0.3)', borderRadius: '12px', fontWeight: 'bold', transition: '0.2s' }}>
               <FolderUp size={18} /> {isEn ? 'Restore' : 'استعادة'}
               <input type="file" accept=".json" onChange={handleImportData} style={{ display: 'none' }} />
             </label>
          </div>
        </div>

        {isDirty && (
          <div className="animate-fade-in-up" style={{ padding: '1rem', background: 'rgba(246,173,85,0.1)', color: 'var(--accent-make)', border: '1px solid var(--accent-make)', borderRadius: '12px', marginBottom: '1.5rem', fontWeight: 'bold' }}>
            {isEn ? '⚠️ You have unsaved changes. Please save before leaving this page.' : '⚠️ لديك تغييرات غير محفوظة. يرجى الحفظ قبل مغادرة الصفحة.'}
          </div>
        )}

        <div style={{ display: 'flex', gap: '2rem', flexDirection: 'row', alignItems: 'flex-start' }} className="settings-layout">
          
          {/* Sidebar */}
          <div className="glass-panel" style={{ width: '250px', flexShrink: 0, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {tabs.map(t => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (isDirty && activeTab !== t.id) {
                      const proceed = window.confirm(
                        isEn 
                        ? "You have unsaved changes on this tab. Are you sure you want to switch tabs?" 
                        : "لديك تغييرات غير محفوظة في هذه الشاشة. هل أنت متأكد أنك تريد التبديل؟"
                      );
                      if (proceed) setActiveTab(t.id);
                    } else {
                      setActiveTab(t.id);
                    }
                  }}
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
          <div style={{ flex: 1, minWidth: 0 }}>
            {activeTab === 'identity' && <IdentityTab isEn={isEn} onAutoSave={handleSubmit(onSubmit)} />}
            {activeTab === 'financial' && <FinancialTab isEn={isEn} onAutoSave={handleSubmit(onSubmit)} />}
            {activeTab === 'taxes' && <TaxesTab isEn={isEn} onAutoSave={handleSubmit(onSubmit)} />}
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
