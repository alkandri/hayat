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
          background: lockType === 'global' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          color: lockType === 'global' ? 'var(--accent-gold)' : '#ef4444',
          borderRadius: '50%',
          marginBottom: '1.5rem',
          border: lockType === 'global' ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid rgba(239, 68, 68, 0.2)',
          boxShadow: lockType === 'global' ? '0 0 20px rgba(245, 158, 11, 0.15)' : '0 0 20px rgba(239, 68, 68, 0.15)'
        }}>
          {lockType === 'global' ? <ShieldAlert size={36} /> : <Lock size={36} />}
        </div>
        
        <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
          {isEn ? 'Feature Locked By Admin' : 'الميزة مقفلة من قِبل الإدارة'}
        </h3>
        
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.95rem', marginBottom: '2rem', maxWidth: '400px' }}>
          {lockType === 'global' 
            ? (isEn 
                ? 'This module is temporarily locked for all users due to scheduled maintenance or updates.' 
                : 'تم إيقاف هذا القسم مؤقتاً لجميع المستخدمين نظراً لأعمال الصيانة أو التحديثات المجدولة.')
            : (isEn 
                ? 'Your profile does not have permission to access this module. Please contact support to request access.' 
                : 'حسابك الشخصي لا يملك صلاحية كافية لتصفح هذا القسم. يرجى التواصل مع الدعم الفني أو المشرف لطلب التنشيط.')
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
            background: lockType === 'global' ? 'var(--accent-gold)' : 'var(--accent-primary)',
            color: lockType === 'global' ? 'var(--text-on-gold)' : 'var(--text-on-primary)',
            fontWeight: '600'
          }}
        >
          {isEn ? 'Contact Support & Admin' : 'التواصل مع الإدارة'}
        </a>
      </div>
    );
  }

  return children;
}
