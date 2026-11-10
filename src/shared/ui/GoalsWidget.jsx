import React from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { selectMetrics } from '@/shared/lib/context/selectors';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { formatCurrency, formatPct } from '@/shared/lib/utils/financeMath';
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

export default function GoalsWidget({ showUSD = false, fxRate = 1 }) {
  const { financialData } = useFinanceData();
  const storeDebts = useFinanceStore(state => state.debts);
  const storePortfolio = useFinanceStore(state => state.portfolio);
  const unifiedMetrics = selectMetrics(financialData, 1, { debts: storeDebts, portfolio: storePortfolio });
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const generateGoals = () => {
    const generated = [];
    const bs = financialData?.balanceSheet || {};
    const assets = bs.assets || {};
    const liab = bs.liabilities || {};
    const customAssets = bs.customAssets || [];
    const customLiabs = bs.customLiabs || [];
    const foreignAssets = bs.foreignAssets || [];
    
    // Total Assets & Liab for Net Worth
    const baseAssets = Object.values(assets).reduce((a, b) => a + (Number(b)||0), 0);
    const totalForeign = foreignAssets.reduce((sum, fa) => sum + ((Number(fa.amount)||0) * (Number(fa.fxRate)||1)), 0);
    const customSumA = customAssets.reduce((s, c) => s + (Number(c.amount)||0), 0);
    const totalAssets = baseAssets + totalForeign + customSumA;
    
    const baseLiab = Object.values(liab).reduce((a, b) => a + (Number(b)||0), 0);
    const customSumL = customLiabs.reduce((s, c) => s + (Number(c.amount)||0), 0);
    const totalLiab = baseLiab + customSumL;
    const netWorth = unifiedMetrics.netWorth;

    // Monthly Expenses
    const dExp = financialData?.incomeStatement?.expenses || {};
    const mExpenses = Object.values(dExp).reduce((a, b) => a + (Number(b)||0), 0);
    
    // 1. Emergency Fund
    const efTgt = bs.efTarget || 6;
    const efTargetValue = mExpenses * efTgt;
    if (efTargetValue > 0) {
      const customLiquid = customAssets.filter(c=>c.category==='liquid').reduce((a,c)=>a+(Number(c.amount)||0),0);
      const liquid = (assets.checking||0) + (assets.savings||0) + (assets.cash||0) + (assets.money_market||0) + customLiquid;
      generated.push({
        name: isEn ? 'Emergency Fund' : 'صندوق الطوارئ',
        target: efTargetValue,
        current: liquid,
        icon: 'ShieldCheck',
        color: '#10b981'
      });
    }

    // 2. Financial Independence
    const fiTarget = mExpenses * 12 * 25;
    if (fiTarget > 0) {
      generated.push({
        name: isEn ? 'Financial Independence' : 'الاستقلال المالي (التقاعد)',
        target: fiTarget,
        current: Math.max(0, netWorth),
        icon: 'Target',
        color: '#3b82f6'
      });
    }

    // 3. Education Goals
    const edu = financialData?.education?.children || [];
    edu.forEach(child => {
      if (child.goalCost > 0) {
        // Calculate FV (Future Value of current monthly savings)
        let currentFV = 0;
        if (child.yearsToCollege > 0) {
           const P = child.monthlySavings;
           let r = (child.expectedReturn || 9.5) / 100;
           if (r > 0.5) r = 0.5;
           const n = 12;
           if (r === 0) {
             currentFV = P * n * child.yearsToCollege;
           } else {
             const ratePerPeriod = r / n;
             currentFV = P * ((Math.pow(1 + ratePerPeriod, n * child.yearsToCollege) - 1) / ratePerPeriod);
           }
        }
        
        generated.push({
          name: isEn ? `${child.name || 'Child'}'s College` : `جامعة ${child.name || 'الطفل'}`,
          target: child.goalCost,
          current: currentFV,
          icon: 'GraduationCap',
          color: '#8b5cf6'
        });
      }
    });

    // 4. Tax & Dreams (Big Dream)
    const td = financialData?.taxAndDreams;
    if (td && td.dreamCost > 0) {
      generated.push({
        name: isEn ? 'Big Dream' : 'صندوق الأحلام الفلكية',
        target: td.dreamCost,
        current: 0,
        icon: 'Plane',
        color: 'var(--accent-gold)'
      });
    }

    // Map to active currency
    return generated.map(g => ({
      ...g,
      target: showUSD ? g.target / fxRate : g.target,
      current: showUSD ? g.current / fxRate : g.current
    }));
  };

  const goals = generateGoals();

  if (goals.length === 0) {
    return (
      <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        <Target size={32} style={{ opacity: 0.5, margin: '0 auto 0.5rem' }} />
        {isEn ? 'No financial goals set yet.' : 'لم يتم تحديد أهداف مالية بعد.'}
      </div>
    );
  }

  const activeCurrency = showUSD ? 'USD' : (financialData?.settings?.currencySymbol || (isEn ? 'KWD' : 'د.ك'));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
      {goals.map((goal, idx) => {
        const actualProgress = goal.target > 0 ? Math.max(0, (goal.current / goal.target) * 100) : 0;
        const progress = Math.min(100, actualProgress);
        const iconNode = ICONS[goal.icon] || <Target size={18} />;
        const isComplete = actualProgress >= 100;
        
        return (
          <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexDirection: 'row' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: goal.color || 'var(--accent-protect)', flexDirection: 'row' }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.4rem', borderRadius: '50%', display: 'flex' }}>
                  {iconNode}
                </div>
                <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)' }}>{goal.name}</span>
              </div>
              <div style={{ fontSize: '0.8rem', fontWeight: 'bold', color: actualProgress >= 100 ? 'var(--accent-save)' : 'var(--text-secondary)' }}>
                {formatPct(actualProgress, 0)}
              </div>
            </div>
            
            <div style={{ 
              height: '14px', 
              background: 'rgba(0, 0, 0, 0.25)', 
              borderRadius: '20px', 
              overflow: 'hidden', 
              marginBottom: '0.75rem', 
              border: '1px solid rgba(255, 255, 255, 0.05)'
            }}>
              <div style={{ 
                height: '100%', 
                width: `${progress}%`, 
                background: `linear-gradient(90deg, ${goal.color || 'var(--accent-protect)'}, ${goal.color ? goal.color + 'bb' : 'var(--accent-protect-hover)'})`, 
                transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
                borderRadius: '20px'
              }}></div>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', flexDirection: 'row' }}>
              <span>
                <span style={{opacity: 0.7, marginRight: isEn ? '4px' : '0', marginLeft: isEn ? '0' : '4px'}}>{isEn ? 'Current:' : 'الحالي:'}</span>
                {formatCurrency(goal.current, activeCurrency)}
              </span>
              <span>
                <span style={{opacity: 0.7, marginRight: isEn ? '4px' : '0', marginLeft: isEn ? '0' : '4px'}}>{isEn ? 'Target:' : 'المستهدف:'}</span>
                {formatCurrency(goal.target, activeCurrency)}
              </span>
            </div>
            
            {actualProgress >= 100 && (
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--accent-save)', display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                <Sparkles size={14} /> {isEn ? 'Goal Reached!' : 'تم تحقيق الهدف بنجاح!'}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
