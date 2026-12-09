import React, { useState, useEffect, lazy, Suspense } from 'react';
import Link from 'next/link';

import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { selectMetrics } from '@/shared/lib/context/selectors';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';

import { useAuth } from '@/shared/lib/context/AuthContext';
import { formatCurrency, formatPct, formatNum, getSavingsRate } from '@/shared/lib/utils/financeMath';
import AnimatedCounter from '@/shared/ui/AnimatedCounter';
import { 
  Lock, LayoutDashboard, Printer, PlusCircle, Scale, FlaskConical, Bot, Sparkles, 
  RefreshCcw, AlertTriangle, AlertCircle, Home, CreditCard, TrendingUp, Users,
  Trophy, Star, ThumbsUp, PartyPopper, Rocket, ClipboardList, Banknote, CheckCircle2, Target, Info, MessageSquare, Loader2
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip } from 'recharts';
import ExportPdfButton from '@/shared/ui/ExportPdfButton';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';
import { KpiCardGrid } from '@/components/KpiCardGrid';

const AssetAllocationChart = lazy(() => import('@/shared/ui/AssetAllocationChart'));
const HistoricalChart = lazy(() => import('@/shared/ui/HistoricalChart'));
const GoalsWidget = lazy(() => import('@/shared/ui/GoalsWidget'));
const GamificationWidget = lazy(() => import('@/shared/ui/GamificationWidget'));
const RecommendationsWidget = lazy(() => import('@/shared/ui/RecommendationsWidget'));
const GlobalBenchmarksWidget = lazy(() => import('@/shared/ui/GlobalBenchmarksWidget'));

const WidgetSkeleton = ({ height = '150px' }) => (
  <div 
    className="glass-panel animate-pulse" 
    style={{ 
      height, 
      width: '100%', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      background: 'var(--glass-bg)',
      border: '1px solid var(--glass-border)'
    }}
  >
    <Loader2 className="animate-spin" size={24} style={{ color: 'var(--accent-green)' }} />
  </div>
);
const RatioCard = ({ title, val, target, isBad = false, isWarn = false, isNeutral = false, customVal = null, tooltipText }) => {
  const vTxt = customVal !== null ? customVal : formatPct(val);
  const textColor = isNeutral 
    ? 'var(--text-muted)' 
    : isBad 
      ? 'var(--danger)' 
      : isWarn 
        ? 'var(--accent-gold)' 
        : 'var(--text-primary)';
  return (
    <div title={tooltipText} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '12px 8px', textAlign: 'center', minHeight: '108px', display: 'flex', flexDirection: 'column', justifyContent: 'center', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'help' }}>
      <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '0.4rem', lineHeight: 1.3 }}>{title}</div>
      <div style={{ fontSize: '1.45rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums', direction: 'ltr', color: textColor, marginBottom: '0.2rem' }}>{vTxt}</div>
      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', direction: 'inherit', whiteSpace: 'normal', wordBreak: 'break-word', lineHeight: 1.4 }}>{target}</div>
    </div>
  );
};

export default function Dashboard() {
  const { financialData, updateFinancialData, saveFinancialDataImmediate, isDataLoading } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';

  const uName = currentUser?.name || '';
  const isDemoUser = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(uName.toLowerCase()) || uName.toLowerCase().includes('demo') || uName.includes('تجريب');

  const settings = financialData?.settings || {};
  const currentAge = settings.age || 30;
  const currency = settings.currencySymbol || '';
  const [showPopup, setShowPopup] = useState(true);
  const [showUSD, setShowUSD] = useState(false);
  const [isHousehold, setIsHousehold] = useState(false);
  const fxRate = settings.fxRate || 1;
  
  const hhMult = isHousehold ? 2 : 1;
  const storeDebts = useFinanceStore(state => state.debts);
  const storePortfolio = useFinanceStore(state => state.portfolio);
  const metrics = selectMetrics(financialData, hhMult, { debts: storeDebts, portfolio: storePortfolio });
  const { 
    mIncome, mExpenses, mSavings, savRate, rawIncome, taxSum, baseExpenses, customExpSum, houseExp, debtExp, foodExp, 
    houseRatio, debtRatio, totalAssets, totalLiab, netWorth, solvency, dte, liquid, efMonths, monthlyInvested, investRate, 
    passiveInc, passiveCover, totalDti, fiNum, fiPct, lifeIns, lifeInsRatio 
  } = metrics;

  // Compile Health Score
  const components = [];
  if (savRate !== null) components.push({ pts: savRate >= 30 ? 25 : savRate >= 20 ? 20 : savRate >= 10 ? 12 : savRate >= 0 ? 6 : 0, max: 25 });
  if (solvency !== null) components.push({ pts: solvency >= 60 ? 20 : solvency >= 50 ? 16 : solvency >= 30 ? 10 : solvency >= 0 ? 4 : 0, max: 20 });
  if (efMonths !== null) components.push({ pts: efMonths >= 6 ? 20 : efMonths >= 3 ? 14 : efMonths >= 1 ? 8 : 2, max: 20 });
  if (houseRatio !== null) components.push({ pts: houseRatio <= 20 ? 15 : houseRatio <= 28 ? 11 : houseRatio <= 35 ? 6 : 2, max: 15 });
  if (debtRatio !== null) components.push({ pts: debtRatio <= 15 ? 10 : debtRatio <= 36 ? 7 : debtRatio <= 50 ? 3 : 1, max: 10 });
  if (fiPct !== null) components.push({ pts: fiPct >= 50 ? 10 : fiPct >= 25 ? 7 : fiPct >= 10 ? 4 : 1, max: 10 });

  let score = null;
  if (components.length >= 2) {
    const earned = components.reduce((a, c) => a + c.pts, 0);
    const max = components.reduce((a, c) => a + c.max, 0);
    score = Math.round((earned / max) * 1000); // M3 Credit Score style (0 - 1000)
  }

  // Speedometer UI logic
  const [speedVal, setSpeedVal] = useState(0);
  useEffect(() => {
    if (score !== null) {
      setTimeout(() => setSpeedVal(Math.max(0, Math.min(1000, score))), 200);
    }
  }, [score]);

  const needleAngle = -90 + (speedVal / 1000) * 180;

  const getGradeDetails = (s) => {
    if (s >= 850) {
      return {
        label: isEn ? 'ELITE' : 'نخبة',
        color: '#7e0095',
        bg: 'rgba(126, 0, 149, 0.05)',
        border: '#7e0095',
        icon: <Trophy size={18} style={{ color: '#7e0095' }} />,
        title: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><Trophy size={18} /> Elite</span>,
        arTitle: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><Trophy size={18} /> نخبة</span>,
        desc: isEn ? 'Elite saver. Your financial health is exceptional.' : 'وضع مالي فائق القوة والمثالية! استمر.'
      };
    } else if (s >= 700) {
      return {
        label: isEn ? 'ULTIMATE' : 'فائق',
        color: '#004b87',
        bg: 'rgba(0, 75, 135, 0.05)',
        border: '#004b87',
        icon: <Star size={18} style={{ color: '#004b87' }} />,
        title: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><Star size={18} /> Excellent</span>,
        arTitle: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><Star size={18} /> ممتاز</span>,
        desc: isEn ? 'Strong fundamentals. You are on track.' : 'أساسات صلبة جداً، أنت في المسار الصحيح للثروة.'
      };
    } else if (s >= 550) {
      return {
        label: isEn ? 'PRIME' : 'جيد',
        color: '#00a325',
        bg: 'rgba(0, 163, 37, 0.05)',
        border: '#00a325',
        icon: <ThumbsUp size={18} style={{ color: '#00a325' }} />,
        title: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><ThumbsUp size={18} /> Good</span>,
        arTitle: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><ThumbsUp size={18} /> جيد</span>,
        desc: isEn ? 'Solid progress. Focus on improving your weakest ratio.' : 'وضعك سليم، لكن حاول التركيز على نقاط ضعفك.'
      };
    } else if (s >= 400) {
      return {
        label: isEn ? 'SEVERE' : 'مقبول',
        color: '#e59f00',
        bg: 'rgba(229, 159, 0, 0.05)',
        border: '#e59f00',
        icon: <TrendingUp size={18} style={{ color: '#e59f00' }} />,
        title: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><TrendingUp size={18} /> Fair</span>,
        arTitle: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><TrendingUp size={18} /> مقبول</span>,
        desc: isEn ? 'Review your savings rate and emergency fund.' : 'هناك اختلالات واضحة، يجب تحسين معدل الادخار.'
      };
    } else if (s >= 250) {
      return {
        label: isEn ? 'RISK' : 'حرج',
        color: '#d31510',
        bg: 'rgba(211, 21, 16, 0.05)',
        border: '#d31510',
        icon: <AlertTriangle size={18} style={{ color: '#d31510' }} />,
        title: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><AlertTriangle size={18} /> Needs Work</span>,
        arTitle: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><AlertTriangle size={18} /> يحتاج تدخلاً</span>,
        desc: isEn ? 'Key ratios below target. Prioritize debt reduction.' : 'مؤشرات خطرة. ركز فوراً على سداد الالتزامات.'
      };
    } else {
      return {
        label: isEn ? 'RISK' : 'خطر',
        color: '#d31510',
        bg: 'rgba(211, 21, 16, 0.05)',
        border: '#d31510',
        icon: <AlertCircle size={18} style={{ color: '#d31510' }} />,
        title: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><AlertCircle size={18} /> Critical</span>,
        arTitle: <span style={{display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'center'}}><AlertCircle size={18} /> خطر غرق</span>,
        desc: isEn ? 'Immediate action needed. Start saving now.' : 'أنت في منطقة الخطر. ابدأ بتكوين صندوق طوارئ فوراً.'
      };
    }
  };
  const grade = getGradeDetails(speedVal);
  


  // Generate Insights
  const insights = [];
  if (efMonths !== null && efMonths < 3) insights.push({ icon: <AlertTriangle size={20} className="text-danger" />, title: isEn ? 'Low Emergency Fund' : 'صندوق الطوارئ فارغ', msg: isEn ? 'You have less than 3 months of expenses saved.' : 'تمتلك أقل من تغطية 3 أشهر من السيولة للطوارئ.' });
  if (efMonths !== null && efMonths > 12) insights.push({ icon: <Banknote size={20} className="text-protect" />, title: isEn ? 'Cash Drag Warning' : 'سيولة نقدية مفرطة', msg: isEn ? `You have ${formatNum(efMonths, 1)} months of cash. Consider investing the excess to avoid inflation drag.` : `تمتلك سيولة نقدية تزيد عن حاجتك (تغطي ${formatNum(efMonths, 1)} شهر). استثمر الفائض لحمايته من التضخم.` });
  
  if (savRate !== null && savRate < 10) insights.push({ icon: <AlertCircle size={20} className="text-make" />, title: isEn ? 'Low Savings Rate' : 'معدل ادخار ضعيف', msg: isEn ? 'You are saving less than 10%. Try reducing lifestyle costs.' : 'أنت تدخر أقل من الحد الموصى به (10%). قلص النفقات.' });
  if (savRate !== null && savRate >= 30) insights.push({ icon: <Trophy size={20} className="text-save" />, title: isEn ? 'Elite Wealth Builder' : 'أداء ادخاري فائق', msg: isEn ? 'Saving >30% puts you on a hyper-fast track to financial independence.' : 'ادخار أكثر من 30% يضعك في المسار السريع جداً نحو الاستقلال المالي.' });

  if (houseRatio !== null && houseRatio > 35) insights.push({ icon: <Home size={20} className="text-protect" />, title: isEn ? 'House Poor' : 'تضخم تكاليف السكن', msg: isEn ? 'Housing consumes >35% of income. Hard to build wealth.' : 'تكاليف سكنك تبتلع أكثر من 35% من دخلك. هذا يقتل الثروة.' });
  if (debtRatio !== null && debtRatio > 36) insights.push({ icon: <CreditCard size={20} className="text-danger" />, title: isEn ? 'High Debt Load' : 'عبء الالتزامات', msg: isEn ? 'Debt payments >36% of income. Focus on avalanche payoff.' : 'أقساطك تتجاوز 36% من الدخل. ركز على التخلص من الالتزامات.' });
  
  if (fiPct !== null && fiPct >= 50 && fiPct < 100) insights.push({ icon: <Sparkles size={20} className="text-save" />, title: isEn ? 'Coast FI Unlocked' : 'مرحلة الاستقلال الجزئي', msg: isEn ? 'You are halfway to full FI. Compounding is doing the heavy lifting now.' : 'لقد وصلت لمنتصف الطريق. الفائدة التراكمية تقوم بالعمل الصعب نيابة عنك الآن.' });

  if (insights.length === 0 && score > 75) insights.push({ icon: <TrendingUp size={20} className="text-save" />, title: isEn ? 'Exceptional Track' : 'متجه للحرية المالية', msg: isEn ? 'You are doing amazing. Stay the course.' : 'أرقامك مذهلة ولا توجد مشاكل ظاهرة. استمر!' });

  const saveSnapshot = async () => {
    const today = new Date();
    const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const history = financialData.history || [];
    
    // Check if snapshot for this month already exists
    const existingIndex = history.findIndex(h => h.date === currentMonth);
    const newSnapshot = { id: crypto.randomUUID(), date: currentMonth, netWorth: netWorth, savings: liquid };
    
    let newHistory;
    if (existingIndex >= 0) {
      newHistory = [...history];
      newHistory[existingIndex] = newSnapshot;
    } else {
      newHistory = [...history, newSnapshot];
    }
    
    if (saveFinancialDataImmediate) { const res = await saveFinancialDataImmediate('history', newHistory); if (res && res.synced === false) { addToast(isEn ? 'Snapshot saved locally (Cloud sync unavailable)' : 'تم حفظ اللقطة محلياً (تعذر المزامنة السحابية)', 'warning'); return; } } else { updateFinancialData('history', newHistory); }
    addToast(isEn ? 'Snapshot saved successfully!' : 'تم حفظ اللقطة بنجاح!', 'success');
  };

  // Top Expenses Array
  const rawTopExp = [
    { name: isEn ? 'Housing & Utils' : 'السكن والمرافق', v: houseExp },
    { name: isEn ? 'Debt & Auto' : 'أقساط والتزامات وسيارة', v: debtExp },
    { name: isEn ? 'Food & Dining' : 'الطعام والمطاعم', v: foodExp }
  ].filter(i => i.v > 0).sort((a,b) => b.v - a.v);

  return (
    <>
      {!isDataLoading && !isDemoUser && mIncome === 0 && showPopup && (
        <div
          role="dialog"
          aria-modal="true"
          data-modal="data-required"
          aria-labelledby="data-required-dialog-title"
          aria-label={isEn ? 'Data Required' : 'البيانات غير مكتملة'}
          onKeyDown={(e) => { if (e.key === 'Escape') setShowPopup(false); }}
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(5px)'
          }}
        >
          <div className="glass-panel animate-fade-in-up" style={{ padding: '3rem', textAlign: 'center', maxWidth: '500px', width: '90%', position: 'relative' }}>
            <button aria-label={isEn ? 'Close popup' : 'إغلاق النافذة'} onClick={() => setShowPopup(false)} style={{ position: 'absolute', top: '8px', right: isEn ? '8px' : 'auto', left: isEn ? 'auto' : '8px', background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.5rem', cursor: 'pointer', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            <div style={{ marginBottom: '1rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'center' }}><Lock size={64} strokeWidth={1.5} /></div>
            <h2 id="data-required-dialog-title" style={{ color: 'var(--accent-gold)', marginBottom: '1rem' }}>{isEn ? 'Data Required' : 'البيانات غير مكتملة'}</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.6 }}>
              {isEn ? 'You must complete your financial data to unlock dashboard insights.' : 'يرجى إكمال بيانات قائمة الدخل والمصروفات لكي تظهر البيانات والتحليلات في هذه الشاشة.'}
            </p>
            <Link 
              href="/income-statement"
              className="btn btn-primary" 
              onClick={() => setShowPopup(false)} 
              style={{ width: '100%', minHeight: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', textDecoration: 'none' }}
            >
              {isEn ? 'Go to Income Statement' : 'الذهاب لقائمة الدخل'}
            </Link>
          </div>
        </div>
      )}

      <div className="animate-fade-in-up dashboard-container" style={{ width: '100%', maxWidth: '1000px', minWidth: 0, boxSizing: 'border-box', overflowX: 'hidden', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem', position: 'relative' }}>

      {/* HEADER SECTION */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
           <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
             <LayoutDashboard size={32} /> {isEn ? 'Command Center' : 'لوحة التحكم الرئيسية'}
           </h1>
           <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{isEn ? 'Your financial dashboard. Everything connects here.' : 'بوابتك المالية، حيث تصب جميع الأرقام من كل الأقسام.'}</p>
        </div>
        <button 
          onClick={() => window.dispatchEvent(new CustomEvent('replay-tour'))} 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.35rem', 
            background: 'rgba(120, 67, 0, 0.12)', 
            border: '1px solid var(--accent-gold)', 
            color: 'var(--accent-gold)', 
            borderRadius: '100px', 
            padding: '0.5rem 1.1rem', 
            minHeight: '44px',
            minWidth: '44px',
            fontSize: '0.8rem', 
            cursor: 'pointer', 
            transition: 'all 0.2s ease', 
            fontWeight: 'bold' 
          }}
          onMouseOver={e => e.currentTarget.style.background = 'rgba(120, 67, 0, 0.18)'}
          onMouseOut={e => e.currentTarget.style.background = 'rgba(120, 67, 0, 0.12)'}
        >
          <Trophy size={14} /> {isEn ? 'Replay Tour' : 'جولة إرشادية للموقع'}
        </button>
      </div>

      {/* QUICK ACTIONS WIDGET */}
      {financialData?.settings?.showQuickActions && (
        <div className="no-print animate-fade-in-up" style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.5rem', marginBottom: '1rem', scrollbarWidth: 'none', flexDirection: 'row' }}>
          <Link href="/income-statement" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-card)', border: '1px solid var(--glass-border)', padding: '1rem', borderRadius: '16px', color: 'var(--text-primary)', cursor: 'pointer', transition: '0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', minWidth: '120px', textAlign: 'center', textDecoration: 'none' }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
            <span style={{ fontWeight: 'bold', fontSize: '0.9rem', lineHeight: 1.2 }}>{isEn ? 'Update Income' : 'تحديث الدخل'}</span>
            <span style={{ display: 'flex', alignItems: 'center', color: 'var(--accent-save)' }}><PlusCircle size={24} /></span>
          </Link>
          <Link href="/debt-destroyer" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-card)', border: '1px solid var(--glass-border)', padding: '1rem', borderRadius: '16px', color: 'var(--text-primary)', cursor: 'pointer', transition: '0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', minWidth: '120px', textAlign: 'center', textDecoration: 'none' }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
            <span style={{ fontWeight: 'bold', fontSize: '0.9rem', lineHeight: '1.2' }}>{isEn ? 'Update Balance' : 'تحديث الالتزامات'}</span>
            <span style={{ display: 'flex', alignItems: 'center', color: 'var(--accent-make)' }}><Scale size={24} /></span>
          </Link>

          <Link href="/time-machine" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-card)', border: '1px solid var(--glass-border)', padding: '1rem', borderRadius: '16px', color: 'var(--text-primary)', cursor: 'pointer', transition: '0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', minWidth: '120px', textAlign: 'center', textDecoration: 'none' }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
            <span style={{ fontWeight: 'bold', fontSize: '0.9rem', lineHeight: 1.2 }}>{isEn ? 'Time Machine' : 'المحاكي المالي المستقبلي'}</span>
            <span style={{ display: 'flex', alignItems: 'center', color: 'var(--accent-protect)' }}><RefreshCcw size={24} /></span>
          </Link>
          <Link href="/contact-center" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-card)', border: '1px solid var(--glass-border)', padding: '1rem', borderRadius: '16px', color: 'var(--text-primary)', cursor: 'pointer', transition: '0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', minWidth: '120px', textAlign: 'center', textDecoration: 'none' }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
            <span style={{ fontWeight: 'bold', fontSize: '0.9rem', lineHeight: 1.2 }}>{isEn ? 'Smart Support' : 'الدعم والتواصل'}</span>
            <span style={{ display: 'flex', alignItems: 'center', color: 'var(--accent-green)' }}><MessageSquare size={24} /></span>
          </Link>
          <button 
            onClick={() => {
              setIsHousehold(!isHousehold);
              addToast(isHousehold ? (isEn ? 'Household mode disabled' : 'تم إيقاف وضع الأسرة') : (isEn ? 'Household mode active' : 'تم تفعيل وضع الأسرة المدمج'), 'success');
            }} 
            title={isEn ? 'Household mode doubles your income and expenses to simulate a joint family budget.' : 'يقوم وضع الأسرة بمضاعفة أرقامك المالية لمحاكاة ميزانية مشتركة مع شريك حياتك.'}
            aria-pressed={isHousehold}
            aria-label={isEn ? 'Household Mode' : 'وضع الأسرة'}
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: isHousehold ? 'var(--accent-blue)' : 'var(--bg-card)', border: '1px solid var(--glass-border)', padding: '1rem', borderRadius: '16px', color: isHousehold ? '#fff' : 'var(--text-primary)', cursor: 'pointer', transition: '0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', minWidth: '120px', textAlign: 'center' }} 
            onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'} 
            onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <span style={{ fontWeight: 'bold', fontSize: '0.9rem', lineHeight: 1.2 }}>{isEn ? 'Household Mode' : 'وضع الأسرة'}</span>
            <span style={{ display: 'flex', alignItems: 'center', color: isHousehold ? '#fff' : 'var(--accent-make)' }}><Home size={24} /></span>
          </button>
          <ExportPdfButton />
        </div>
      )}

      {isHousehold && (
        <div className="animate-fade-in-up" style={{ padding: '0.75rem 1rem', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid var(--accent-blue)', borderRadius: '8px', color: 'var(--text-secondary)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '-0.5rem', marginBottom: '1rem', flexDirection: 'row' }}>
          <Info size={16} style={{ color: 'var(--accent-blue)', flexShrink: 0 }} />
          <span>{isEn ? 'Household Mode is active: Your income and expenses are doubled to simulate a joint spousal budget and its effect on your net worth trajectory.' : 'وضع الأسرة مفعل: يتم الآن مضاعفة أرقام الدخل والمصروفات لمحاكاة ميزانية مشتركة مع شريك حياتك ورؤية تأثيرها المباشر على نمو ثروتك.'}</span>
        </div>
      )}

      {/* SELF ASSESSMENT CTA BANNER */}
      {(() => {
        const sa = financialData?.selfAssessment;
        if (!sa) {
          return (
            <div className="glass-panel animate-fade-in-up" style={{
              padding: '1.5rem 2rem',
              marginBottom: '0.5rem',
              background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.08), rgba(212, 175, 55, 0.01))',
              border: '1.5px solid rgba(212, 175, 55, 0.3)',
              borderRadius: 'var(--radius)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1.5rem',
              flexDirection: 'row'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, flexDirection: 'row', textAlign: 'start' }}>
                <div style={{ color: 'var(--accent-gold)', background: 'rgba(212, 175, 55, 0.15)', padding: '0.75rem', borderRadius: '12px', display: 'flex', flexShrink: 0 }}>
                  <ClipboardList size={28} />
                </div>
                <div>
                  <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.25rem', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: 'row' }}>
                    <Sparkles size={16} color="var(--accent-gold)" />
                    {isEn ? 'Uncover Your Financial Persona' : 'اكتشف شخصيتك وسلوكك المالي'}
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0, lineHeight: 1.5 }}>
                    {isEn 
                      ? 'Take our fast self-assessment to evaluate your habits and unlock custom recommendation paths.'
                      : 'أكمل التقييم الذاتي المالي السريع لتشخيص نقاط القوة والضعف لديك وتفعيل التوصيات الذكية.'}
                  </p>
                </div>
              </div>
              <Link
                href="/self-assessment"
                className="btn btn-primary"
                style={{
                  padding: '0.8rem 1.8rem',
                  fontSize: '0.95rem',
                  background: 'var(--accent-gold)',
                  color: 'var(--text-on-gold)',
                  fontWeight: 'bold',
                  border: 'none',
                  whiteSpace: 'nowrap',
                  textDecoration: 'none'
                }}
              >
                {isEn ? 'Start Assessment' : 'ابدأ التقييم الآن'}
              </Link>
            </div>
          );
        }

        const pTheme = sa.persona === 'master' 
          ? { color: 'var(--accent-gold)', bg: 'rgba(212, 175, 55, 0.15)', border: 'rgba(212, 175, 55, 0.3)', label: isEn ? 'Financial Master' : 'مستشار مالي محترف' }
          : sa.persona === 'builder'
          ? { color: 'var(--accent-blue)', bg: 'rgba(56, 189, 248, 0.15)', border: 'rgba(56, 189, 248, 0.3)', label: isEn ? 'Balanced Builder' : 'باني متزن' }
          : { color: 'var(--accent-make)', bg: 'rgba(246, 173, 85, 0.15)', border: 'rgba(246, 173, 85, 0.3)', label: isEn ? 'Beginner Planner' : 'مخطط مبتدئ' };

        return (
          <div className="glass-panel animate-fade-in-up" style={{
            padding: '1.5rem 2rem',
            marginBottom: '0.5rem',
            background: `linear-gradient(135deg, ${pTheme.bg}, rgba(255,255,255,0.01))`,
            border: `1.5px solid ${pTheme.border}`,
            borderRadius: 'var(--radius)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1.5rem',
            flexDirection: 'row'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, flexDirection: 'row', textAlign: 'start' }}>
              <div style={{ color: pTheme.color, background: pTheme.bg, padding: '0.75rem', borderRadius: '12px', display: 'flex', flexShrink: 0 }}>
                <Trophy size={28} />
              </div>
              <div>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.25rem', fontSize: '1.15rem' }}>
                  {isEn ? 'Your Financial Diagnosis: ' : 'تشخيصك المالي: '}
                  <span style={{ color: pTheme.color, fontWeight: 'bold' }}>{pTheme.label}</span>
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0, lineHeight: 1.5 }}>
                  {isEn 
                    ? `You scored ${sa.score}/100 points. Track your recommendations to optimize your wealth growth plan.`
                    : `أحرزت درجة ${sa.score} من 100. تتبع التوصيات المخصصة لك في صفحة التقييم لرفع الكفاءة.`}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexDirection: 'row' }}>
              <Link
                href="/self-assessment"
                className="btn btn-secondary"
                style={{
                  padding: '0.8rem 1.5rem',
                  fontSize: '0.95rem',
                  whiteSpace: 'nowrap',
                  textDecoration: 'none'
                }}
              >
                {isEn ? 'View Analysis' : 'عرض التحليل المالي'}
              </Link>
            </div>
          </div>
        );
      })()}



      {/* SURPLUS PREDICTION CARD (AI FEATURE) */}
      {mSavings > 0 && (
        <div className="glass-panel animate-fade-in-up" style={{ padding: '1.5rem', marginBottom: '0.5rem', background: 'linear-gradient(135deg, rgba(52,211,153,0.1), rgba(16,185,129,0.02))', border: '1px solid var(--save)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', flexDirection: 'row' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexDirection: 'row' }}>
             <div style={{ flexShrink: 0, color: 'var(--save)', background: 'rgba(52,211,153,0.2)', padding: '0.75rem', borderRadius: '12px' }}><TrendingUp size={32} /></div>
             <div style={{ textAlign: 'start' }}>
               <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.25rem', fontSize: '1.1rem' }}>{isEn ? 'Projected Monthly Surplus' : 'الفائض الشهري المتوقع'}</h3>
               <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0, lineHeight: 1.5 }}>
                 {isEn ? `You're on track to have a surplus of ` : `بناءً على سلوكك وحساباتك، نتوقع فائضاً بقيمة `}
                 <strong style={{ color: 'var(--save)', fontSize: '1.1rem' }}>{formatCurrency(mSavings, currency)}</strong>
                 {isEn ? ` this month. Route it to investments?` : ` نهاية هذا الشهر. هل تود تحويله استباقياً للاستثمار؟`}
               </p>
             </div>
           </div>
           
           <button 
             disabled
             className="btn btn-secondary" 
             style={{ padding: '1rem 1.5rem', fontSize: '1rem', background: 'var(--bg-panel)', color: 'var(--text-secondary)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'center', opacity: 1, cursor: 'not-allowed' }}
           >
             <Sparkles size={16} /> {isEn ? 'Route to Portfolio (Coming Soon)' : 'تحويل للمحفظة (قريباً)'}
           </button>
        </div>
      )}

      {/* RECOMMENDATIONS WIDGET */}
      <Suspense fallback={<WidgetSkeleton height="150px" />}>
        <RecommendationsWidget metrics={{ savRate, debtRatio, efMonths, lifeInsRatio, solvency, totalLiab, totalAssets, netWorth }} />
      </Suspense>

      {/* GAMIFICATION WIDGET */}
      <Suspense fallback={<WidgetSkeleton height="100px" />}>
        <GamificationWidget />
      </Suspense>

      {/* HERO ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 min-w-0 max-w-full">
        
        {/* Speedometer */}
          <div data-tour="step-speedometer" className="glass-panel" style={{ padding: '2rem 1.5rem', textAlign: 'center', position: 'relative', overflow: 'hidden', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box', height: 'auto', minHeight: '100%', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #d31510, #e59f00, #00a325, #004b87, #7e0095)' }}></div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', fontWeight: 'bold' }}>{isEn ? 'Financial Health Score' : 'مؤشر الصحة المالية'}</div>
            
            <div style={{ width: '100%', maxWidth: '310px', margin: '0 auto', display: 'flex', justifyContent: 'center', overflow: 'hidden' }}>
              <PieChart width={310} height={175} aria-label={isEn ? "Current Status: " + grade.label : "الوضع الحالي: " + grade.label}>
                <Pie
                  data={[
                    { name: isEn ? 'Critical (0-200)' : 'حرج (0-200)', value: 200, fill: !isEn ? '#7e0095' : '#d31510' },
                    { name: isEn ? 'Poor (200-400)' : 'ضعيف (200-400)', value: 200, fill: !isEn ? '#004b87' : '#e59f00' },
                    { name: isEn ? 'Fair (400-600)' : 'مقبول (400-600)', value: 200, fill: '#00a325' },
                    { name: isEn ? 'Good (600-800)' : 'جيد (600-800)', value: 200, fill: !isEn ? '#e59f00' : '#004b87' },
                    { name: isEn ? 'Excellent (800-1000)' : 'ممتاز (800-1000)', value: 200, fill: !isEn ? '#d31510' : '#7e0095' }
                  ]}
                  cx={155}
                  cy={160}
                  startAngle={180}
                  endAngle={0}
                  innerRadius={105}
                  outerRadius={135}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {[0,1,2,3,4].map((entry, index) => (
                    <Cell key={`cell-${index}`} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  formatter={(value, name) => [null, name]}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                
                {/* Needle */}
                <line 
                  x1="155" y1="160" x2="155" y2="60" 
                  stroke="var(--text-primary)" strokeWidth="4" strokeLinecap="round" 
                  style={{ 
                    transition: 'transform 1.4s cubic-bezier(0.34, 1.56, 0.64, 1)', 
                    transformOrigin: '155px 160px', 
                    transform: `rotate(${!isEn ? -needleAngle : needleAngle}deg)` 
                  }} 
                />
                <circle cx="155" cy="160" r="10" fill="#1f2937" stroke="var(--text-primary)" strokeWidth="3"/>
                <circle cx="155" cy="160" r="3" fill="#ffffff" />
                
                {/* Scale ticks */}
                <text x="15" y="165" fontFamily="var(--font-mono)" fontSize="11" fontWeight="bold" fill="var(--text-secondary)" textAnchor="middle">{!isEn ? 1000 : 0}</text>
                <text x="45" y="45" fontFamily="var(--font-mono)" fontSize="11" fontWeight="bold" fill="var(--text-secondary)" textAnchor="middle">{!isEn ? 750 : 250}</text>
                <text x="155" y="10" fontFamily="var(--font-mono)" fontSize="11" fontWeight="bold" fill="var(--text-secondary)" textAnchor="middle">500</text>
                <text x="265" y="45" fontFamily="var(--font-mono)" fontSize="11" fontWeight="bold" fill="var(--text-secondary)" textAnchor="middle">{!isEn ? 250 : 750}</text>
                <text x="295" y="165" fontFamily="var(--font-mono)" fontSize="11" fontWeight="bold" fill="var(--text-secondary)" textAnchor="middle">{!isEn ? 0 : 1000}</text>
              </PieChart>
            </div>

            {/* Score display */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '-0.5rem' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '3.75rem', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1 }}>
                {score !== null ? formatNum(speedVal) : '-'}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                {isEn 
                  ? `is your financial health score as of ${(() => {
                      const today = new Date();
                      return `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
                    })()}`
                  : `هو تقييم صحتك المالية كما في ${(() => {
                      const today = new Date();
                      return `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
                    })()}`
                }
              </div>
            </div>

            {/* Standing outline badge */}
            {score !== null && (
              <div 
                style={{ 
                  border: `1.5px solid ${grade.border}`, 
                  background: grade.bg, 
                  color: grade.color, 
                  borderRadius: '8px', 
                  padding: '0.5rem 1.5rem', 
                  fontSize: '0.9rem', 
                  fontWeight: '900', 
                  letterSpacing: '0.05em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginTop: '0.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}
              >
                {isEn ? 'YOUR STANDING IS' : 'تصنيفك المالي هو'} {grade.label}
              </div>
            )}
            
            {score !== null && speedVal < 1000 && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px dashed var(--border)',
                borderRadius: '8px',
                padding: '0.4rem 0.6rem',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
                marginTop: '0.25rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                justifyContent: 'center',
                alignSelf: 'center'
              }}>
                <Sparkles size={14} style={{ color: 'var(--accent-gold)' }} />
                <span>
                  {isEn 
                    ? `You need ${1000 - speedVal} more points to reach the summit!` 
                    : `متبقي لك ${1000 - speedVal} نقطة لتصل إلى القمة (1000)`}
                </span>
              </div>
            )}
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 'auto', paddingTop: '0.75rem', lineHeight: 1.5 }}>
              {score !== null ? grade.desc : (isEn ? 'Complete the Income Statement and Balance Sheet to generate your score.' : 'يرجى إكمال قائمة الدخل والميزانية لصدور مؤشر صحتك.')}
            </div>
          </div>

        {/* Net Worth Hero */}
          <div data-tour="step-networth" className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box', height: 'auto', minHeight: '100%' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, width: '250px', height: '250px', background: 'radial-gradient(circle at top right, rgba(183,148,244,0.1), transparent 70%)', pointerEvents: 'none' }}></div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', fontWeight: 'bold' }}>{isEn ? 'Your Net Worth: (Assets Minus Liabilities)' : 'صافي الأصول = الأصول - الالتزامات'}</div>
                <div title={isEn ? "Verified match (NW = Assets - Liab)" : "تم التحقق (الأصول - الالتزامات)"} style={{ color: 'var(--accent-protect)', display: 'flex' }}><CheckCircle2 size={14} /></div>
              </div>
              <div className="no-print" style={{ display: 'flex', gap: '0.5rem' }}>
                <button aria-label={isEn ? 'Save Snapshot' : 'حفظ اللقطة'} onClick={saveSnapshot} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', background: 'rgba(52,211,153,0.1)', border: '1px solid var(--save)', color: 'var(--save)', borderRadius: '6px', padding: '8px 12px', minHeight: '44px', minWidth: '44px', fontSize: '0.7rem', cursor: 'pointer', transition: '0.2s' }}>
                  <Printer size={12} /> {isEn ? 'Save Snapshot' : 'حفظ اللقطة'}
                </button>
                <button aria-label={isEn ? 'Toggle Currency' : 'تبديل العملة'} onClick={() => setShowUSD(!showUSD)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'var(--text-muted)', borderRadius: '6px', padding: '8px 12px', minHeight: '44px', minWidth: '44px', fontSize: '0.7rem', cursor: 'pointer', transition: '0.2s' }}>
                  {showUSD ? currency : 'USD'} <RefreshCcw size={12} />
                </button>
              </div>
            </div>
            {totalAssets === 0 && totalLiab === 0 ? (
              <div style={{ padding: '2.5rem 1.5rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius)', border: '1px solid var(--glass-border)', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', marginTop: '1rem', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: '-50%', left: '-50%', width: '200%', height: '200%', background: 'radial-gradient(circle, rgba(255,255,255,0.03) 0%, transparent 60%)', zIndex: 0, pointerEvents: 'none' }} />
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', marginBottom: '1rem' }}>
                    <AlertCircle size={32} color="var(--accent-gold)" />
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
                    {isEn ? 'Your Net Worth is Waiting' : 'صافي ثروتك بانتظارك'}
                  </div>
                  <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '2rem', maxWidth: '400px', margin: '0 auto 2rem auto', lineHeight: 1.5 }}>
                    {isEn ? 'We need your financial data to calculate your Net Worth. Start by setting up your Income or Balance Sheet.' : 'نحتاج إلى بياناتك المالية لحساب صافي ثروتك. ابدأ بإعداد قائمة الدخل أو الميزانية العمومية.'}
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <Link href="/income-statement" className="btn-primary" style={{ padding: '0.75rem 1.5rem', minHeight: '44px', display: 'flex', alignItems: 'center', gap: '0.5rem', flex: '1 1 180px', justifyContent: 'center', fontSize: '0.95rem', background: 'var(--accent-save)', textDecoration: 'none' }}>
                      <PlusCircle size={18} /> {isEn ? 'Add Income' : 'إضافة الدخل'}
                    </Link>
                    <Link href="/balance-sheet" className="btn-primary" style={{ padding: '0.75rem 1.5rem', minHeight: '44px', display: 'flex', alignItems: 'center', gap: '0.5rem', flex: '1 1 180px', justifyContent: 'center', fontSize: '0.95rem', background: 'var(--accent-make)', textDecoration: 'none' }}>
                      <Scale size={18} /> {isEn ? 'Add Assets' : 'إضافة الأصول'}
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <AnimatedCounter 
                  value={showUSD ? netWorth / fxRate : netWorth} 
                  formatCurrencyFn={formatCurrency} 
                  currency={showUSD ? 'USD' : currency} 
                  className={FINANCE_TONE_CLASSES[toneForAmount(netWorth, { zeroIsNeutral: true })]}
                  isDanger={netWorth < 0}
                  style={{ fontSize: '3rem' }}
                />
                {financialData?.lastUpdated && (
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem', fontStyle: 'italic' }}>
                    {isEn ? 'Last updated: ' : 'آخر تحديث: '}
                    {new Date(financialData.lastUpdated).toLocaleTimeString(isEn ? 'en-US' : 'ar-KW', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </div>
                )}
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginTop: '1.5rem', flex: 1 }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '1rem', textAlign: 'center', minWidth: '100px' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{isEn ? 'Total Assets' : 'إجمالي الأصول'}</div>
                    <AnimatedCounter value={showUSD ? totalAssets / fxRate : totalAssets} formatCurrencyFn={formatCurrency} currency={showUSD ? 'USD' : currency} isDanger={false} style={{ fontSize: '1.25rem', color: 'var(--protect)' }} />
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--text-muted)' }}>−</div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '1rem', textAlign: 'center', minWidth: '100px' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{isEn ? 'Total Liabilities' : 'إجمالي الالتزامات'}</div>
                    <AnimatedCounter value={showUSD ? totalLiab / fxRate : totalLiab} formatCurrencyFn={formatCurrency} currency={showUSD ? 'USD' : currency} isDanger={true} style={{ fontSize: '1.25rem' }} />
                  </div>
                </div>

                {/* DEBT FREEDOM PROGRESS BAR (GAMIFICATION) */}
                <div style={{ marginTop: '1.5rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: 'var(--radius)', border: '1px solid var(--glass-border)', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Debt Freedom' : 'مؤشر التحرر من الديون'}</span>
                    <span style={{ fontWeight: 'bold', color: totalLiab === 0 ? 'var(--save)' : 'var(--text-primary)' }}>
                      {totalAssets === 0 ? '0%' : formatPct(Math.max(0, 100 - (totalLiab / totalAssets * 100)))}
                    </span>
                  </div>
                  <div style={{ 
                    height: '14px', 
                    background: 'rgba(0, 0, 0, 0.25)', 
                    borderRadius: '20px', 
                    overflow: 'hidden', 
                    display: 'flex', 
                    border: '1px solid rgba(255, 255, 255, 0.05)'
                  }}>
                    <div style={{ 
                      width: `${totalAssets === 0 ? 0 : Math.max(0, Math.min(100, 100 - (totalLiab / totalAssets * 100)))}%`, 
                      background: 'linear-gradient(90deg, #10b981, #059669)', 
                      transition: 'width 1.5s cubic-bezier(0.4, 0, 0.2, 1)',
                      borderRadius: '20px'
                    }}></div>
                  </div>
                  {totalLiab === 0 && totalAssets > 0 ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--save)', marginTop: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.3rem', fontWeight: 'bold' }}><PartyPopper size={16} /> {isEn ? 'You are completely debt-free!' : 'أنت متحرر مالياً من الديون بالكامل!'}</div>
                  ) : netWorth > 0 ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--protect)', marginTop: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.3rem' }}><Sparkles size={16} /> {isEn ? 'Your assets cover all your liabilities. Great job!' : 'ثروتك تغطي جميع التزاماتك بنجاح! استمر!'}</div>
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: 'var(--danger)', marginTop: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.3rem' }}><Rocket size={16} /> {isEn ? 'Keep pushing to flip your net worth positive!' : 'استمر في العمل لتقليل التزاماتك وتحقيق ثروة موجبة!'}</div>
                  )}
                </div>
              </>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '1rem', marginTop: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
              <div>
                <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Solvency' : 'الملاءة'}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatPct(solvency)}</div>
              </div>
              <div title={isEn ? "Monthly debt payments ÷ Monthly gross income" : "إجمالي أقساط الديون الشهرية ÷ إجمالي الدخل الشهري"}>
                <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? "Debt Burden" : "نسبة عبء الدين"}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 'bold', color: totalDti > 40 ? 'var(--danger)' : totalDti > 30 ? 'var(--accent-gold)' : 'var(--text-primary)' }}>{mIncome === 0 ? '-' : formatPct(totalDti)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Debt/Equity' : 'الدين للملكية'}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 'bold', color: dte === null ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                  {dte === null ? (isEn ? 'n/a' : 'غير متاح') : formatPct(dte)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Emergency' : 'الطوارئ'}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatNum(efMonths, 1)} {isEn ? (efMonths === 1 ? 'mo' : 'mos') : (efMonths > 2 && efMonths <= 10 ? 'أشهر' : 'شهر')}</div>
              </div>
            </div>

          </div>
      </div>

      {/* Ratios Row */}
      <KpiCardGrid
        cards={[
          {
            label: isEn ? "Savings Rate" : "الادخار",
            value: savRate !== null ? formatPct(savRate) : "-",
            target: isEn ? "Target 20% | Limit 10%" : "المستهدف \u200E20% | حد \u200E10%",
            tooltipText: isEn ? "(Income - Expenses) / Income. Global Limit is 10%." : "(الدخل - المصروفات) ÷ الدخل. الحد العالمي الأدنى هو \u200E10%.",
            tone: savRate === null ? 'text-[var(--text-muted)]' : savRate < 10 ? 'text-[var(--danger)]' : savRate < 20 ? 'text-[var(--accent-gold)]' : 'text-[var(--save)]'
          },
          {
            label: isEn ? "Housing Burden" : "السكن",
            value: formatPct(houseRatio),
            target: isEn ? "Target <28% | Limit 30%" : "المستهدف <\u200E28% | حد \u200E30%",
            tooltipText: isEn ? "Housing Costs / Income. Rule of 28% or 30%." : "تكاليف السكن ÷ الدخل. قاعدة الـ \u200E28% أو \u200E30%.",
            tone: houseRatio === null ? 'text-[var(--text-muted)]' : houseRatio > 30 ? 'text-[var(--danger)]' : houseRatio > 28 ? 'text-[var(--accent-gold)]' : 'text-[var(--save)]'
          },
          {
            label: isEn ? "Debt Drain (DTI)" : "الالتزامات (DTI)",
            value: formatPct(totalDti),
            target: isEn ? "Target <36% | Limit 43%" : "المستهدف <\u200E36% | حد \u200E43%",
            tooltipText: isEn ? "Total Debt Payments / Gross Income. Target <36%." : "إجمالي أقساط الديون ÷ إجمالي الدخل. المستهدف <\u200E36%.",
            tone: totalDti === null ? 'text-[var(--text-muted)]' : totalDti > 43 ? 'text-[var(--danger)]' : totalDti > 36 ? 'text-[var(--accent-gold)]' : 'text-[var(--save)]'
          },
          {
            label: isEn ? "Life Ins. Cover" : "التأمين",
            value: lifeInsRatio !== null ? `${formatNum(lifeInsRatio, 1)}×` : '-',
            target: isEn ? "Target 10.0×" : "المستهدف 10.0×",
            tooltipText: isEn ? "Life Insurance / Annual Income" : "مبلغ التأمين ÷ الدخل السنوي",
            tone: (lifeInsRatio === null || lifeInsRatio >= 10) ? 'text-[var(--text-muted)]' : (lifeInsRatio !== null && lifeInsRatio < 5) ? 'text-[var(--danger)]' : 'text-[var(--text-primary)]'
          },
          {
            label: isEn ? "FI Progress" : "الاستقلال المالي",
            value: formatPct(fiPct),
            target: isEn ? "Target 100%" : "المستهدف \u200E100%",
            tooltipText: isEn ? "Net Worth / FI Target (25x Expenses)" : "صافي الثروة ÷ هدف الاستقلال (25 ضعف المصروفات)",
            tone: 'text-[var(--text-muted)]'
          },
          {
            label: isEn ? "Retire Horizon" : "سنوات التقاعد",
            value: isEn ? `${formatNum(Math.max(0, (Number(settings.retirementAge) || 60) - currentAge))} Years` : `${formatNum(Math.max(0, (Number(settings.retirementAge) || 60) - currentAge))} سنة`,
            target: isEn ? `Target: ${Number(settings.retirementAge) || 60}` : `المستهدف: بلوغ سن ${Number(settings.retirementAge) || 60}`,
            tooltipText: isEn ? `Years remaining to age ${Number(settings.retirementAge) || 60}` : `السنوات المتبقية لسن ${Number(settings.retirementAge) || 60}`,
            tone: 'text-[var(--text-muted)]'
          }
        ]}
      />

      {/* GLOBAL BENCHMARKS ANALYSIS */}
      <Suspense fallback={<WidgetSkeleton height="350px" />}>
        <GlobalBenchmarksWidget savRate={savRate} houseRatio={houseRatio} debtRatio={debtRatio} efMonths={efMonths} liquid={liquid} netWorth={netWorth} investRate={investRate} passiveCover={passiveCover} totalDti={totalDti} />
      </Suspense>

      {/* Analytics Matrix */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem' }}>
        
        {/* Insights */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><ClipboardList size={20} color="var(--accent-make)" /></span> {isEn ? 'Financial Insights & Action Items' : 'تحليلات ذكية وتنبيهات'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {isDataLoading ? (
              <WidgetSkeleton height="200px" />
            ) : score === null ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{isEn ? 'Awaiting data insertion...' : 'بانتظار إدخال بياناتك لتحليل الموقف'}</div>
            ) : (
              insights.map((ins, i) => (
                <div key={i} style={{ display: 'flex', gap: '1rem', paddingBottom: '1rem', borderBottom: i < insights.length-1 ? '1px solid rgba(255,255,255,0.03)' : 'none' }}>
                  <div style={{ background: 'rgba(255,255,255,0.05)', width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>{ins.icon}</div>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{ins.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{ins.msg}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Expense Chart */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><Banknote size={20} color="var(--accent-make)" /></span> {isEn ? 'Top Expense Categories' : 'رسم بياني لأكبر المصروفات'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            {isDataLoading ? (
              <WidgetSkeleton height="200px" />
            ) : rawTopExp.length === 0 ? (
               <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{isEn ? 'No expenses recorded.' : 'لم يتم رصد مصاريف بعد.'}</div>
            ) : (
              rawTopExp.map((te, i) => {
                const w = Math.min(100, (te.v / mExpenses) * 100);
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexDirection: 'row' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', width: '120px', flexShrink: 0, textAlign: 'start' }}>{te.name}</div>
                    <div style={{ 
                      flex: 1, 
                      height: '14px', 
                      background: 'rgba(0, 0, 0, 0.25)', 
                      borderRadius: '20px', 
                      overflow: 'hidden', 
                      transform: isEn ? 'none' : 'scaleX(-1)',
                      border: '1px solid rgba(255, 255, 255, 0.05)'
                    }}>
                      <div style={{ 
                        height: '100%', 
                        width: `${w}%`, 
                        background: 'linear-gradient(90deg, var(--danger), #ef4444)', 
                        transition: 'width 1.5s cubic-bezier(0.4, 0, 0.2, 1)',
                        borderRadius: '20px'
                      }}></div>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', width: '35px', textAlign: isEn ? 'right' : 'left' }}>{formatPct(w, 0)}</div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Asset Allocation Chart */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><TrendingUp size={20} color="var(--accent-protect)" /></span> {isEn ? 'Asset Allocation' : 'توزيع الأصول'}
          </h3>
          <Suspense fallback={<WidgetSkeleton height="280px" />}>
            <AssetAllocationChart showUSD={showUSD} fxRate={fxRate} />
          </Suspense>
        </div>

        {/* Historical Net Worth Tracker */}
        <div className="glass-panel" style={{ padding: '1.5rem', gridColumn: '1 / -1' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><TrendingUp size={20} color="var(--save)" /></span> {isEn ? 'Net Worth Growth History' : 'نمو صافي الثروة التاريخي'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
            {isEn 
              ? 'This chart tracks the historical growth of your net worth and liquid savings. "Initialize Base Projection" will generate a 12-month baseline using your current monthly savings.'
              : 'يوضح هذا الرسم البياني مسار نمو صافي ثروتك وسيولتك النقدية. خيار "تهيئة مسار الثروة" سيقوم بتوليد مسار متوقع لـ 12 شهراً قادماً بناءً على معدل ادخارك الشهري الحالي.'}
          </p>
          <Suspense fallback={<WidgetSkeleton height="300px" />}>
            <HistoricalChart netWorth={netWorth} mSavings={mSavings} liquid={liquid} showUSD={showUSD} fxRate={fxRate} />
          </Suspense>
        </div>
        
        {/* Financial Goals Widget */}
        <div className="glass-panel" style={{ padding: '1.5rem', gridColumn: '1 / -1' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><Target size={20} color="var(--accent-blue)" /></span> {isEn ? 'Financial Goals Progress' : 'متابعة الأهداف المالية'}
          </h3>
          <Suspense fallback={<WidgetSkeleton height="250px" />}>
            <GoalsWidget showUSD={showUSD} fxRate={fxRate} />
          </Suspense>
        </div>

      </div>
      
      {/* FINANCIAL ADVISOR MEETING BANNER (MOVED TO BOTTOM) */}
      <div className="glass-panel animate-fade-in-up" style={{
        padding: '1.5rem 2rem',
        marginBottom: '0.5rem',
        marginTop: '1.5rem',
        background: 'linear-gradient(135deg, rgba(204, 164, 59, 0.12), rgba(204, 164, 59, 0.02))',
        border: '1.5px solid rgba(204, 164, 59, 0.4)',
        borderRadius: 'var(--radius)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1.5rem',
        flexDirection: 'row',
        boxShadow: '0 4px 20px rgba(204, 164, 59, 0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flex: 1, flexDirection: 'row', textAlign: 'start' }}>
          <div style={{ color: 'var(--accent-gold)', background: 'rgba(204, 164, 59, 0.2)', padding: '1rem', borderRadius: '50%', display: 'flex', flexShrink: 0, boxShadow: '0 0 15px rgba(204, 164, 59, 0.3)' }}>
            <Users size={32} />
          </div>
          <div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.3rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold' }}>
              {isEn ? 'Book Your Financial Advisory Session' : 'احجز جلستك الإرشادية مع المستشار المالي'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0, lineHeight: 1.5 }}>
              {isEn 
                ? 'Get personalized, 1-on-1 financial guidance tailored to your specific goals and numbers.'
                : 'احصل على توجيه مالي احترافي مخصص لك 1-لـ-1 لتقييم خطتك المالية والإجابة على استفساراتك وتطوير أهدافك.'}
            </p>
          </div>
        </div>
        <Link href="/advisors" className="btn btn-primary" 
          style={{
            padding: '0.85rem 2rem',
            fontSize: '1rem',
            background: 'var(--accent-gold)',
            color: 'var(--text-on-gold)',
            fontWeight: 'bold',
            border: 'none',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 15px rgba(204, 164, 59, 0.4)',
            transition: 'transform 0.2s, box-shadow 0.2s', textDecoration: 'none'
          }}
          onMouseOver={e => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 20px rgba(204, 164, 59, 0.6)';
          }}
          onMouseOut={e => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 15px rgba(204, 164, 59, 0.4)';
          }}
        >
          {isEn ? 'Schedule Meeting' : 'احجز موعدك الآن'}
        </Link>
      </div>
    </div>
    </>
  );
}