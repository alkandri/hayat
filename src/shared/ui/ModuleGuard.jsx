import { useState, useEffect } from 'react';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { api } from '@/shared/api/api';
import { Lock, ShieldAlert } from 'lucide-react';

export default function ModuleGuard({ moduleId, children }) {
  const { currentUser } = useAuth();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [isLocked, setIsLocked] = useState(false);
  const [lockType, setLockType] = useState(null); // 'user' | 'global'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function checkLock() {
      if (!currentUser) return;
      
      // Admins and Super Admins bypass all module locks
      if (currentUser.role === 'admin' || currentUser.role === 'superadmin') {
        if (active) {
          setIsLocked(false);
          setLoading(false);
        }
        return;
      }

      try {
        // 1. Check user-specific lock
        const userDisabled = currentUser.disabledModules?.[moduleId] === true;
        if (userDisabled) {
          if (active) {
            setIsLocked(true);
            setLockType('user');
            setLoading(false);
          }
          return;
        }

        // 2. Check global lock
        const globalSettings = await api.getGlobalSettings();
        let isGloballyLocked = false;
        
        if (moduleId === 'simulator' && globalSettings.globalLockSimulator) isGloballyLocked = true;
        if (moduleId === 'terminal' && globalSettings.globalLockTerminal) isGloballyLocked = true;
        if (moduleId === 'advisors' && globalSettings.globalLockAdvisors) isGloballyLocked = true;
        if (moduleId === 'exercises' && globalSettings.globalLockExercises) isGloballyLocked = true;
        
        // Also check if any exercise pages are grouped under global lock
        const exerciseModuleIds = [
          'make-money', 'income-statement', 'analytics', 'meeting', 
          'smart-habits', 'balance-sheet', 'debt-destroyer', 'education-planner',
          'tax-dreams', 'doc-organizer', 'annual-tracker', 'bank-comparison',
          'protection-audit', 'portfolio-journal', 'stock-valuations', 
          'bonds-discovery', 'commodities', 'reits-discovery', 'diversification', 
          'make-checklist', 'time-machine'
        ];
        if (exerciseModuleIds.includes(moduleId) && globalSettings.globalLockExercises) {
          isGloballyLocked = true;
        }

        if (active) {
          setIsLocked(isGloballyLocked);
          setLockType(isGloballyLocked ? 'global' : null);
          setLoading(false);
        }
      } catch (e) {
        console.error('Error checking module lock state:', e);
        if (active) setLoading(false);
      }
    }

    checkLock();
    return () => { active = false; };
  }, [currentUser, moduleId]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', padding: '2rem' }}>
        <div className="animate-spin" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%' }} />
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className="glass-panel animate-fade-in-up" style={{
        margin: '2rem auto',
        maxWidth: '550px',
        padding: '3rem 2rem',
        textAlign: 'center',
        background: 'var(--bg-card)',
        borderRadius: '24px',
        border: '1px solid var(--border)',
        boxShadow: 'var(--md-sys-elevation-3)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          padding: '1.25rem',
          background: lockType === 'global' ? 'rgba(56, 189, 248, 0.1)' : 'rgba(212, 175, 55, 0.1)',
          color: lockType === 'global' ? 'var(--accent-blue)' : 'var(--accent-gold)',
          borderRadius: '50%',
          marginBottom: '1.5rem',
          border: lockType === 'global' ? '1px solid rgba(56, 189, 248, 0.2)' : '1px solid rgba(212, 175, 55, 0.2)',
          boxShadow: lockType === 'global' ? '0 0 20px rgba(56, 189, 248, 0.15)' : '0 0 20px rgba(212, 175, 55, 0.15)'
        }}>
          {lockType === 'global' ? <ShieldAlert size={36} /> : <Lock size={36} />}
        </div>
        
        <div style={{
          background: lockType === 'global' ? 'var(--accent-blue)' : 'var(--accent-gold)',
          color: lockType === 'global' ? '#fff' : 'var(--text-on-gold)',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '0.75rem',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          letterSpacing: '1px',
          marginBottom: '1rem'
        }}>
          {lockType === 'global' ? (isEn ? 'Coming Soon' : 'قريباً') : (isEn ? 'PRO Feature' : 'ميزة للمحترفين')}
        </div>

        <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
          {lockType === 'global' 
            ? (isEn ? 'Under Construction' : 'تحت الإنشاء') 
            : (isEn ? 'Unlock PRO Features' : 'افتح ميزات المحترفين (PRO)')}
        </h3>
        
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.95rem', marginBottom: '2rem', maxWidth: '400px' }}>
          {lockType === 'global' 
            ? (isEn 
                ? 'This module is currently being built or updated. It will be available soon!' 
                : 'هذا القسم قيد الإنشاء أو التحديث حالياً، وسيكون متاحاً قريباً!')
            : (isEn 
                ? 'Your profile does not have permission to access this module. Please upgrade to PRO.' 
                : 'حسابك الشخصي لا يملك صلاحية كافية لتصفح هذا القسم. يرجى الترقية لحساب المحترفين (PRO).')
          }
        </p>

        <a 
          href="https://wa.me/96512345678" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="btn btn-primary"
          style={{ 
            borderRadius: '12px', 
            padding: '0.75rem 2rem', 
            fontSize: '0.9rem', 
            background: lockType === 'global' ? 'var(--accent-blue)' : 'var(--accent-gold)',
            color: lockType === 'global' ? '#fff' : 'var(--text-on-gold)',
            fontWeight: '600',
            textDecoration: 'none'
          }}
        >
          {lockType === 'global' ? (isEn ? 'Learn More' : 'اكتشف المزيد') : (isEn ? 'Contact Support to Upgrade' : 'تواصل مع الإدارة للترقية')}
        </a>
      </div>
    );
  }

  return children;
}
