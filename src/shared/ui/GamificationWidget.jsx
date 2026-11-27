import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { selectMetrics } from '@/shared/lib/context/selectors';
import { useFinanceStore } from '@/shared/store/financeStore';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { Trophy, Star, Target, ShieldCheck, Zap, Globe, Hourglass, Landmark, ShieldAlert, Lock } from 'lucide-react';
import { formatCurrency } from '@/shared/lib/utils/financeMath';

export default function GamificationWidget() {
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const storeState = useFinanceStore();
  const metrics = selectMetrics(financialData, 1, storeState);
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const isEn = lang === 'en';
  const [hoveredBadge, setHoveredBadge] = useState(null);

  // Calculate calculations matching Dashboard.jsx
  const dInc = financialData?.incomeStatement?.income || {};
  const dExp = financialData?.incomeStatement?.expenses || {};
  const mIncome = metrics.mIncome;
  const mExpenses = metrics.mExpenses;

  const bs = financialData?.balanceSheet || {};
  const assets = bs.assets || {};
  const liab = bs.liabilities || {};
  const settings = financialData?.settings || {};

  const baseAssets = metrics.totalAssets;
  const totalLiab = metrics.totalLiab;

  // Check badges criteria
  const badges = [
    {
      id: 'budget',
      unlocked: mIncome > 0 && mExpenses > 0,
      xp: 300,
      value: formatCurrency(mIncome, settings.currencySymbol),
      icon: <Zap size={22} />,
      title: isEn ? "Budget Builder" : "الميزانية",
      desc: isEn ? "Log monthly income & expenses" : "تسجيل الدخل والمصروفات الشهرية",
      unlockHint: isEn ? "Go to the Income Statement section and log your income and expenses." : "اذهب إلى قائمة الدخل وقم بتسجيل دخلك ومصروفاتك.",
      route: '/income-statement'
    },
    {
      id: 'wealth',
      unlocked: baseAssets > 0,
      xp: 300,
      value: formatCurrency(baseAssets, settings.currencySymbol),
      icon: <ShieldCheck size={22} />,
      title: isEn ? "Wealth Tracker" : "متتبع الثروة",
      desc: isEn ? "Populate your assets & net worth" : "إدخال الأصول وصافي الثروة",
      unlockHint: isEn ? "Go to the Balance Sheet and log your assets." : "اذهب إلى الميزانية العمومية وقم بتسجيل أصولك وممتلكاتك.",
      route: '/balance-sheet'
    },
    {
      id: 'debt',
      unlocked: totalLiab === 0 && baseAssets > 0,
      xp: 400,
      value: formatCurrency(totalLiab, settings.currencySymbol),
      icon: <Star size={22} />,
      title: isEn ? "Debt Conqueror" : "هازم الديون",
      desc: isEn ? "Maintain zero financial liabilities" : "الخلو التام من الديون والالتزامات",
      unlockHint: isEn ? "Go to Debt Destroyer and eliminate all your debts." : "اذهب إلى قسم هازم الديون وقم بتصفية جميع التزاماتك.",
      route: '/debt-destroyer'
    },
    {
      id: 'investor',
      unlocked: (Number(assets.ret_acct) > 0 || Number(assets.inv_acct) > 0 || Number(assets.edu_sav) > 0 || Number(assets.home_val) > 0 || Number(assets.rental_prop) > 0 || Number(assets.stocks) > 0 || Number(assets.mutual_funds) > 0 || Number(assets.real_estate) > 0 || Number(assets.other_assets) > 0),
      xp: 300,
      value: formatCurrency(Number(assets.ret_acct || 0) + Number(assets.inv_acct || 0) + Number(assets.edu_sav || 0) + Number(assets.home_val || 0) + Number(assets.rental_prop || 0) + Number(assets.stocks || 0) + Number(assets.mutual_funds || 0) + Number(assets.real_estate || 0) + Number(assets.other_assets || 0), settings.currencySymbol),
      icon: <Landmark size={22} />,
      title: isEn ? "Smart Investor" : "المستثمر الذكي",
      desc: isEn ? "Diversify assets in investment channels" : "تنويع الأصول في قنوات الاستثمار",
      unlockHint: isEn ? "Go to the Balance Sheet and add investment assets like Stocks or Real Estate." : "اذهب للميزانية العمومية وأضف أصولاً استثمارية مثل الأسهم أو العقارات.",
      route: '/balance-sheet'
    },
    {
      id: 'traveler',
      unlocked: (() => { const u = useAuthStore.getState().currentUser; const k = u?.id || u?.name; return Boolean((k && typeof window !== 'undefined' && localStorage.getItem(`hayat_simulated_${k}`) === 'true') || Number(financialData?.retirement?.monthlySavings) > 0); })(),
      xp: 200,
      value: isEn ? 'Simulated' : 'تمت المحاكاة',
      icon: <Hourglass size={22} />,
      title: isEn ? "Time Traveler" : "مسافر عبر الزمن",
      desc: isEn ? "Run a simulation in the Smart What-If Lab" : "تشغيل محاكاة في مختبر القرارات",
      unlockHint: isEn ? "Go to the Time Machine (What-If Lab) and run a simulation." : "اذهب إلى المحاكي المالي المستقبلي (مختبر القرارات) وقم بتشغيل محاكاة مالية.",
      route: '/time-machine'
    },
    {
      id: 'guardian',
      unlocked: (Number(bs.life_ins_payout) > 0 || Number(settings.lifeInsurance) > 0),
      xp: 200,
      value: formatCurrency(Number(bs.life_ins_payout || settings.lifeInsurance || 0), settings.currencySymbol),
      icon: <Globe size={22} />,
      title: isEn ? "Security Guardian" : "حارس الأمان المالي",
      desc: isEn ? "Verify and log insurance coverage" : "تسجيل مبالغ التغطية التأمينية",
      unlockHint: isEn ? "Add Life Insurance coverage in the Settings or Balance Sheet." : "قم بإضافة تغطية تأمين على الحياة من الإعدادات أو الميزانية.",
      route: '/balance-sheet'
    }
  ];

  // Calculate points & level
  let points = badges.reduce((acc, curr) => acc + (curr.unlocked ? curr.xp : 0), 0);
  
  let level = 1;
  if (points >= 1500) level = 6;
  else if (points >= 1200) level = 5;
  else if (points >= 900) level = 4;
  else if (points >= 600) level = 3;
  else if (points >= 300) level = 2;

  const nextLevel = level === 6 ? 1700 : level * 300;
  const prevLevel = (level - 1) * 300;
  const progress = level === 6 
    ? 100 
    : Math.min(100, ((points - prevLevel) / (nextLevel - prevLevel)) * 100);

  const getLevelTitle = () => {
    switch(level) {
      case 1: return isEn ? 'Financial Novice' : 'مبتدئ مالي';
      case 2: return isEn ? 'Budget Builder' : 'الميزانية';
      case 3: return isEn ? 'Wealth Tracker' : 'متتبع الثروة';
      case 4: return isEn ? 'Capital Guard' : 'حامي رأس المال';
      case 5: return isEn ? 'Strategic Planner' : 'المخطط الاستراتيجي';
      case 6: return isEn ? 'Master of Wealth' : 'سيد الثروة والقمة الماليّة';
      default: return isEn ? 'Financial Guru' : 'الخبير المالي المعتمد';
    }
  };

  return (
    <div 
      data-tour="step-gamification"
      className="glass-panel animate-fade-in-up" 
      style={{ 
        padding: '1.5rem', 
        marginBottom: '1.5rem', 
        border: '1px solid var(--accent-gold)', 
        background: 'linear-gradient(135deg, rgba(230,157,0,0.1), rgba(230,157,0,0.02))', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box', overflow: 'hidden' 
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        
        {/* Top Header Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', flexDirection: 'row' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexDirection: 'row' }}>
            <div 
              className="animate-pulse-gold"
              style={{ 
                width: '54px', height: '54px', borderRadius: '50%', background: 'var(--accent-gold)', 
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-on-gold)',
                border: '2px solid rgba(255,255,255,0.2)'
              }}
            >
              <Trophy size={26} />
            </div>
            <div style={{ textAlign: isEn ? 'left' : 'right' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--accent-gold)', fontWeight: 'bold' }}>
                {isEn ? `Level ${level}: ${getLevelTitle()}` : `المستوى ${level}: ${getLevelTitle()}`}
              </h3>
              <p style={{ margin: '0.2rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                {isEn ? `${points} / ${nextLevel} XP Points` : `${points} / ${nextLevel} نقطة خبرة`}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div style={{ flex: 1, minWidth: 'min(240px, 100%)', maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', flexDirection: 'row' }}>
              <span>{isEn ? 'XP Progress to next level' : 'التقدم للمستوى التالي'}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div style={{ 
              height: '12px', 
              background: 'rgba(0, 0, 0, 0.25)', 
              borderRadius: '20px', 
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.05)'
            }}>
              <div style={{ 
                height: '100%', 
                width: `${progress}%`, 
                background: 'linear-gradient(90deg, var(--accent-gold), #ffc107)',
                boxShadow: '0 0 8px var(--accent-gold)',
                transition: 'width 1s ease-in-out',
                borderRadius: '20px'
              }} />
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}></div>

        {/* Milestone Badges Grid */}
        <div>
          <h4 style={{ margin: '0 0 0.85rem 0', fontSize: '0.9rem', color: 'var(--text-secondary)', textAlign: isEn ? 'left' : 'right', fontWeight: 'bold' }}>
            {isEn ? "Financial Milestones & Badges" : "أوسمتك وإنجازاتك المالية"}
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '0.75rem', minWidth: 0 }}>
            {badges.map((badge) => (
              <div 
                key={badge.id}
                onMouseEnter={() => setHoveredBadge(badge.id)}
                onMouseLeave={() => setHoveredBadge(null)}
                onClick={() => {
                  if (!badge.unlocked && badge.route) {
                    navigate(badge.route);
                    window.scrollTo(0, 0);
                  }
                }}
                className="hover-card-highlight"
                style={{
                  position: 'relative',
                  background: badge.unlocked 
                    ? 'linear-gradient(135deg, rgba(230,157,0,0.12), rgba(230,157,0,0.03))' 
                    : 'rgba(255,255,255,0.02)',
                  border: badge.unlocked ? '1px solid var(--accent-gold)' : '1px solid var(--border)',
                  borderRadius: '12px',
                  padding: '0.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: 'default'
                }}
              >
                {/* Locked indicator badge */}
                {!badge.unlocked && (
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    insetInlineEnd: '8px',
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-muted)'
                  }}>
                    <Lock size={9} />
                  </div>
                )}
                <div 
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: badge.unlocked ? 'var(--accent-gold)' : 'var(--bg-input)',
                    color: badge.unlocked ? '#000' : 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: badge.unlocked ? '0 0 10px rgba(230,157,0,0.3)' : 'none'
                  }}
                >
                  {badge.icon}
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: badge.unlocked ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {badge.title}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.1rem', lineHeight: 1.3 }}>
                    {badge.desc}
                  </div>
                  {badge.unlocked && (
                    <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--accent-gold)', marginTop: '0.2rem' }}>
                      +{badge.xp} XP
                    </div>
                  )}
                  {badge.value && badge.unlocked && (
                    <div style={{ marginTop: '0.4rem', padding: '0.2rem 0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                      {badge.value}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
