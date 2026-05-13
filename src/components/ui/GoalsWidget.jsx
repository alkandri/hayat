import React from 'react';
import { useFinanceData } from '../../context/FinanceContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency, formatPct } from '../../utils/financeMath';
import { Target, Home, Car, Plane, ShieldCheck, GraduationCap, Heart, Sparkles } from 'lucide-react';

const ICONS = {
  Home: <Home size={18} />,
  Car: <Car size={18} />,
  Plane: <Plane size={18} />,
  ShieldCheck: <ShieldCheck size={18} />,
  GraduationCap: <GraduationCap size={18} />,
  Heart: <Heart size={18} />,
  Target: <Target size={18} />
};

export default function GoalsWidget() {
  const { financialData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const goals = financialData?.goals || [];

  if (goals.length === 0) {
    return (
      <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        <Target size={32} style={{ opacity: 0.5, margin: '0 auto 0.5rem' }} />
        {isEn ? 'No financial goals set yet.' : 'لم يتم تحديد أهداف مالية بعد.'}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {goals.map((goal, idx) => {
        const progress = Math.min(100, Math.max(0, (goal.current / goal.target) * 100));
        const iconNode = ICONS[goal.icon] || <Target size={18} />;
        
        return (
          <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: goal.color || 'var(--accent-protect)', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.4rem', borderRadius: '50%', display: 'flex' }}>
                  {iconNode}
                </div>
                <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)' }}>{goal.name}</span>
              </div>
              <div style={{ fontSize: '0.8rem', fontWeight: 'bold', color: progress === 100 ? 'var(--accent-save)' : 'var(--text-secondary)' }}>
                {formatPct(progress, 0)}
              </div>
            </div>
            
            <div style={{ height: '8px', background: 'var(--bg-input)', borderRadius: '4px', overflow: 'hidden', marginBottom: '0.5rem', transform: isEn ? 'none' : 'scaleX(-1)' }}>
              <div style={{ height: '100%', width: `${progress}%`, background: goal.color || 'var(--accent-protect)', transition: 'width 1s ease' }}></div>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', flexDirection: isEn ? 'row' : 'row-reverse' }}>
              <span>{formatCurrency(goal.current, financialData?.settings?.currencySymbol)}</span>
              <span>{formatCurrency(goal.target, financialData?.settings?.currencySymbol)}</span>
            </div>
            
            {progress === 100 && (
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--accent-save)', display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                <Sparkles size={14} /> {isEn ? 'Goal Reached!' : 'تم تحقيق الهدف!'}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
