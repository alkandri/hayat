import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useFinanceData } from '../../context/FinanceContext';
import { Trophy, Star, Target, ShieldCheck, Zap } from 'lucide-react';

export default function GamificationWidget() {
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';

  const mIncome = financialData?.incomeStatement?.monthlyIncome || 0;
  const mExp = financialData?.incomeStatement?.monthlyExpenses || 0;
  const totalAssets = financialData?.balanceSheet?.totalAssets || 0;
  const totalLiab = financialData?.balanceSheet?.totalLiabilities || 0;
  
  // Calculate level based on filled data
  let level = 1;
  let points = 0;
  let nextLevel = 1000;
  
  if (mIncome > 0) {
    level = 2;
    points += 300;
  }
  if (mExp > 0) {
    level = 3;
    points += 300;
  }
  if (totalAssets > 0 || totalLiab > 0) {
    level = 4;
    points += 400;
  }
  
  // Additional points for specific achievements
  const isDebtFree = totalLiab === 0 && totalAssets > 0;
  if (isDebtFree) points += 500;
  
  if (points >= 1000) level = 5;
  if (points >= 1500) level = 6;
  
  nextLevel = level * 500;
  
  const progress = Math.min(100, (points / nextLevel) * 100);

  const getLevelTitle = () => {
    switch(level) {
      case 1: return isEn ? 'Novice Saver' : 'مبتدئ في الادخار';
      case 2: return isEn ? 'Budget Builder' : 'باني الميزانية';
      case 3: return isEn ? 'Cashflow Controller' : 'المتحكم بالتدفقات';
      case 4: return isEn ? 'Wealth Tracker' : 'متتبع الثروة';
      case 5: return isEn ? 'Financial Strategist' : 'مخطط مالي';
      case 6: return isEn ? 'Master of Wealth' : 'سيد الثروة';
      default: return isEn ? 'Financial Ninja' : 'نينجا مالي';
    }
  };

  return (
    <div className="glass-panel animate-fade-in-up" style={{ padding: '1.5rem', marginBottom: '1.5rem', border: '1px solid var(--accent-gold)', background: 'linear-gradient(135deg, rgba(230,157,0,0.1), rgba(230,157,0,0.02))' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
          <div style={{ 
            width: '60px', height: '60px', borderRadius: '50%', background: 'var(--accent-gold)', 
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000',
            boxShadow: '0 0 15px rgba(230,157,0,0.5)', border: '2px solid rgba(255,255,255,0.2)'
          }}>
            <Trophy size={28} />
          </div>
          <div style={{ textAlign: isEn ? 'left' : 'right' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
              {isEn ? `Level ${level}: ${getLevelTitle()}` : `المستوى ${level}: ${getLevelTitle()}`}
            </h3>
            <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {isEn ? `${points} / ${nextLevel} XP` : `${points} / ${nextLevel} نقطة`}
            </p>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <span>{isEn ? 'Progress to next level' : 'التقدم للمستوى التالي'}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div style={{ height: '10px', background: 'rgba(0,0,0,0.2)', borderRadius: '10px', overflow: 'hidden' }}>
            <div style={{ 
              height: '100%', width: `${progress}%`, 
              background: 'linear-gradient(90deg, var(--accent-gold), #ffc107)',
              transition: 'width 1s ease-in-out'
            }} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <div title={isEn ? "Income Logged" : "تم تسجيل الدخل"} style={{ color: mIncome > 0 ? 'var(--accent-gold)' : 'var(--text-muted)', opacity: mIncome > 0 ? 1 : 0.3 }}><Target size={24} /></div>
          <div title={isEn ? "Expenses Logged" : "تم تسجيل المصروفات"} style={{ color: mExp > 0 ? 'var(--accent-gold)' : 'var(--text-muted)', opacity: mExp > 0 ? 1 : 0.3 }}><Zap size={24} /></div>
          <div title={isEn ? "Assets/Liab Logged" : "تم تسجيل الميزانية"} style={{ color: (totalAssets > 0 || totalLiab > 0) ? 'var(--accent-gold)' : 'var(--text-muted)', opacity: (totalAssets > 0 || totalLiab > 0) ? 1 : 0.3 }}><ShieldCheck size={24} /></div>
          <div title={isEn ? "Debt Free" : "بدون ديون"} style={{ color: isDebtFree ? 'var(--accent-gold)' : 'var(--text-muted)', opacity: isDebtFree ? 1 : 0.3 }}><Star size={24} /></div>
        </div>

      </div>
    </div>
  );
}
