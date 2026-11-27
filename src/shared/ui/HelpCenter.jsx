import React, { useState, useEffect, useRef } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, ChevronRight, CheckCircle2, AlertCircle, RefreshCw, X, Search, FileText, PieChart, Calculator, TrendingUp, Building, ArrowRight, Video, FileText as FileTextIcon, MonitorPlay, Zap, ExternalLink, BookOpen, Sparkles, ShieldAlert, Copy, Check, Bookmark } from 'lucide-react';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { api } from '@/shared/api/api';

const popularSearches = [
  { id: 'savings-rate', labelEn: 'Savings Rate', labelAr: 'معدل الادخار' },
  { id: 'pifss-deductions', labelEn: 'PIFSS Deductions', labelAr: 'التأمينات الاجتماعية' },
  { id: 'dti-ratio', labelEn: 'DTI Ratio', labelAr: 'نسبة الدين للدخل' },
  { id: 'housing-kpi', labelEn: 'Housing Burden KPI', labelAr: 'مؤشر عبء السكن' },
  { id: 'compound-interest', labelEn: 'Compound Interest', labelAr: 'الفائدة المركبة' }
];

const pathMap = {
  'savings-rate': '/income-statement',
  'pifss-deductions': '/income-statement',
  'dti-ratio': '/debt-destroyer',
  'housing-kpi': '/income-statement',
  'compound-interest': '/time-machine',
  'real-return': '/time-machine',
  'etfs-reits': '/reits-discovery',
  'lifestyle-creep': '/income-statement'
};

const actionLabels = {
  'savings-rate': { en: 'Analyze Savings', ar: 'حلل ادخارك في قائمة الدخل' },
  'pifss-deductions': { en: 'Optimize Deductions', ar: 'راجع استقطاعات راتبك' },
  'dti-ratio': { en: 'Launch Debt Destroyer', ar: 'شغّل مدمر الديون' },
  'housing-kpi': { en: 'Audit Housing Costs', ar: 'راجع ميزانية السكن' },
  'compound-interest': { en: 'Launch Time Machine', ar: 'افتح المحاكي المالي المستقبلي' },
  'real-return': { en: 'Project Real Returns', ar: 'شغّل المحاكي المالي المستقبلي' },
  'etfs-reits': { en: 'Explore REITs & ETFs', ar: 'استكشف صناديق الريت' },
  'lifestyle-creep': { en: 'Audit Budget Habits', ar: 'راجع كشف الدخل والمصروفات' }
};

// Arabic Text Normalization Helper
const normalizeArabic = (text) => {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u0652]/g, '') // Remove tashkeel diacritics
    .replace(/[أإآ]/g, 'ا')         // Map alef varieties
    .replace(/ة/g, 'ه')            // Map teh marbuta
    .replace(/ى/g, 'ي');           // Map alef maksura
};

const normalizeText = (text) => {
  if (!text) return '';
  let cleaned = text.toLowerCase();
  cleaned = normalizeArabic(cleaned);
  return cleaned.trim();
};

// Inline Calculator Sub-component
const MiniCalculator = ({ formulaType, isEn, activeTotals, onReset }) => {
  // savings_rate_calc
  const [savings, setSavings] = useState(activeTotals.savings);
  const [netIncome, setNetIncome] = useState(activeTotals.income);

  // pifss_calc
  const [gross, setGross] = useState(activeTotals.grossSalary);
  const [pifss, setPifss] = useState(activeTotals.ssTax);

  // dti_calc
  const [debt, setDebt] = useState(activeTotals.debt);
  const [dtiIncome, setDtiIncome] = useState(activeTotals.income);

  // housing_calc
  const [housing, setHousing] = useState(activeTotals.housing);
  const [housingIncome, setHousingIncome] = useState(activeTotals.income);

  // Keep state in sync if activeTotals change
  useEffect(() => {
    setSavings(activeTotals.savings);
    setNetIncome(activeTotals.income);
    setGross(activeTotals.grossSalary);
    setPifss(activeTotals.ssTax);
    setDebt(activeTotals.debt);
    setDtiIncome(activeTotals.income);
    setHousing(activeTotals.housing);
    setHousingIncome(activeTotals.income);
  }, [activeTotals]);

  const handleReset = (e) => {
    e.stopPropagation();
    onReset();
  };

  const inputStyle = {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: '8px 12px',
    color: 'var(--text-primary)',
    width: '100%',
    outline: 'none',
    fontSize: '0.9rem',
    textAlign: isEn ? 'left' : 'right'
  };

  const labelStyle = {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    marginBottom: '4px',
    fontWeight: 'bold',
    display: 'block'
  };

  const resultContainerStyle = {
    marginTop: '1rem',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.9rem',
    fontWeight: '500',
    transition: 'all 0.3s ease'
  };

  if (formulaType === 'savings_rate_calc') {
    const rate = netIncome > 0 ? (savings / netIncome) * 100 : 0;
    
    let color = '';
    let zoneText = '';
    let Icon = ShieldAlert;

    if (rate < 10) {
      color = '#ef4444';
      zoneText = isEn 
        ? '🔴 Danger Zone: Minimize discretionary spending' 
        : '🔴 منطقة خطر: قلل من المصروفات الكمالية فوراً';
    } else if (rate < 20) {
      color = '#eab308';
      zoneText = isEn 
        ? '🟡 Acceptable: Push forward to hit the 20% golden target' 
        : '🟡 مقبول: اضغط على مصاريفك لتصل إلى الهدف الذهبي 20%';
    } else if (rate < 50) {
      color = '#22c55e';
      zoneText = isEn 
        ? '🟢 Excellent: You are efficiently building wealth' 
        : '🟢 ممتاز: أنت تبني ثروتك بطريقة ذكية وفعالة';
      Icon = CheckCircle2;
    } else {
      color = '#8c5000';
      zoneText = isEn 
        ? 'Exceptional: The Fast Track to Financial Independence' 
        : 'استثنائي: أنت في المسار السريع نحو الاستقلال المالي';
      Icon = CheckCircle2;
    }

    return (
      <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 'var(--radius-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-primary)' }}>
            <Calculator size={14} /> {isEn ? 'Savings Rate Simulator' : 'محاكي معدل الادخار'}
          </span>
          <button onClick={handleReset} title={isEn ? "Sync with profile data" : "مزامنة مع بيانات حسابي"} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }} className="hover-effect">
            <RefreshCw size={12} /> {isEn ? 'Sync Profile' : 'مزامنة مع الملف'}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={labelStyle}>{isEn ? 'Monthly Savings' : 'الادخار الشهري'}</label>
            <FinancialNumberInput aria-label={isEn ? 'Monthly Savings' : 'الادخار الشهري'} min={0} max={999999999} value={savings ?? ''} onChange={e => setSavings(Math.min(999999999, Math.max(0, Number(e.target.value))))} style={inputStyle} placeholder="0" />
          </div>
          <div>
            <label style={labelStyle}>{isEn ? 'Net Income' : 'صافي الدخل'}</label>
            <FinancialNumberInput aria-label={isEn ? 'Net Income' : 'صافي الدخل'} min={0} max={999999999} value={netIncome ?? ''} onChange={e => setNetIncome(Math.min(999999999, Math.max(0, Number(e.target.value))))} style={inputStyle} placeholder="0" />
          </div>
        </div>
        <div style={{ ...resultContainerStyle, background: `${color}15`, color: color, border: `1px solid ${color}33` }}>
          <Icon size={16} />
          <div>
            {isEn ? 'Calculated Savings Rate:' : 'معدل ادخارك الحالي:'} <strong style={{ fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>{rate.toFixed(1)}%</strong>
            <div style={{ fontSize: '0.8rem', marginTop: '2px', fontWeight: 'bold' }}>{zoneText}</div>
          </div>
        </div>
      </div>
    );
  }

  if (formulaType === 'pifss_calc') {
    const net = Math.max(0, gross - pifss);

    return (
      <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 'var(--radius-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-primary)' }}>
            <Calculator size={14} /> {isEn ? 'Net Salary Calculator' : 'حاسبة صافي الراتب'}
          </span>
          <button onClick={handleReset} title={isEn ? "Sync with profile data" : "مزامنة مع بيانات حسابي"} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }} className="hover-effect">
            <RefreshCw size={12} /> {isEn ? 'Sync Profile' : 'مزامنة مع الملف'}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={labelStyle}>{isEn ? 'Gross Salary' : 'الراتب الإجمالي'}</label>
            <FinancialNumberInput aria-label={isEn ? 'Gross Salary' : 'الراتب الإجمالي'} max={999999999} min={0} value={gross ?? ''} onChange={e => setGross(Number(e.target.value) || 0)} style={inputStyle} placeholder="0" />
          </div>
          <div>
            <label style={labelStyle}>{isEn ? 'PIFSS Deduction' : 'استقطاع التأمينات'}</label>
            <FinancialNumberInput aria-label={isEn ? 'PIFSS Deduction' : 'استقطاع التأمينات'} max={999999999} min={0} value={pifss ?? ''} onChange={e => setPifss(Number(e.target.value) || 0)} style={inputStyle} placeholder="0" />
          </div>
        </div>
        <div style={{ ...resultContainerStyle, background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)' }}>
          <CheckCircle2 size={16} />
          <div>
            {isEn ? 'Actual Net Salary:' : 'صافي الراتب الفعلي:'} <strong style={{ fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>{new Intl.NumberFormat('en-US').format(net)} KWD</strong>
            <div style={{ fontSize: '0.8rem', marginTop: '2px', fontWeight: 'normal' }}>
              {isEn ? 'This is the net cash available for your budget statement.' : 'هذا هو النقد الفعلي المستلم والمتاح لتغطية ميزانيتك.'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (formulaType === 'dti_calc') {
    const dti = dtiIncome > 0 ? (debt / dtiIncome) * 100 : 0;
    
    let color = '';
    let zoneText = '';
    let Icon = ShieldAlert;

    if (dti <= 36) {
      color = '#22c55e';
      zoneText = isEn 
        ? '🟢 Secure Zone: Debt levels are well-managed and safe' 
        : '🟢 منطقة آمنة: نسبة ديونك مدروسة وتحت السيطرة';
      Icon = CheckCircle2;
    } else if (dti <= 42) {
      color = '#eab308';
      zoneText = isEn 
        ? '🟡 Caution Zone: New credit lines should be avoided' 
        : '🟡 منطقة حذر: يفضل تجنب فتح أي خطوط ائتمان أو قروض جديدة';
    } else {
      color = '#ef4444';
      zoneText = isEn 
        ? '🔴 High Risk: Critical limit; institutions will reject further leverage' 
        : '🔴 مخاطر عالية: تجاوزت الحد الحرج؛ سترفض الجهات التمويلية إقراضك';
    }

    return (
      <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 'var(--radius-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-primary)' }}>
            <Calculator size={14} /> {isEn ? 'DTI Ratio Calculator' : 'حاسبة نسبة الدين للدخل'}
          </span>
          <button onClick={handleReset} title={isEn ? "Sync with profile data" : "مزامنة مع بيانات حسابي"} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }} className="hover-effect">
            <RefreshCw size={12} /> {isEn ? 'Sync Profile' : 'مزامنة مع الملف'}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={labelStyle}>{isEn ? 'Monthly Debt Payments' : 'أقساط الديون الشهرية'}</label>
            <FinancialNumberInput aria-label={isEn ? 'Monthly Debt Payments' : 'أقساط الديون الشهرية'} max={999999999} min={0} value={debt ?? ''} onChange={e => setDebt(Number(e.target.value) || 0)} style={inputStyle} placeholder="0" />
          </div>
          <div>
            <label style={labelStyle}>{isEn ? 'Gross Income' : 'إجمالي الدخل الشهري'}</label>
            <FinancialNumberInput aria-label={isEn ? 'Gross Income' : 'إجمالي الدخل الشهري'} max={999999999} min={0} value={dtiIncome ?? ''} onChange={e => setDtiIncome(Number(e.target.value) || 0)} style={inputStyle} placeholder="0" />
          </div>
        </div>
        <div style={{ ...resultContainerStyle, background: `${color}15`, color: color, border: `1px solid ${color}33` }}>
          <Icon size={16} />
          <div>
            {isEn ? 'Debt-to-Income (DTI) Ratio:' : 'نسبة الدين للدخل (DTI):'} <strong style={{ fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>{dti.toFixed(1)}%</strong>
            <div style={{ fontSize: '0.8rem', marginTop: '2px', fontWeight: 'bold' }}>{zoneText}</div>
          </div>
        </div>
      </div>
    );
  }

  if (formulaType === 'housing_calc') {
    const ratio = housingIncome > 0 ? (housing / housingIncome) * 100 : 0;
    const isOverburdened = ratio > 28;

    let color = isOverburdened ? '#ef4444' : '#22c55e';
    let zoneText = isOverburdened
      ? (isEn ? '🔴 High Burden (>28%): Consider downsizing housing costs.' : '🔴 عبء سكن مرتفع (>28%): تكاليف السكن تتجاوز الحدود الآمنة.')
      : (isEn ? '🟢 Safe Housing Budget (<= 28%).' : '🟢 نطاق سكن آمن (<= 28%): مصاريف السكن تقع ضمن الحدود الموصى بها.');
    
    let Icon = isOverburdened ? ShieldAlert : CheckCircle2;

    return (
      <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 'var(--radius-sm)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-primary)' }}>
            <Calculator size={14} /> {isEn ? 'Housing Burden Calculator' : 'حاسبة عبء السكن'}
          </span>
          <button onClick={handleReset} title={isEn ? "Sync with profile data" : "مزامنة مع بيانات حسابي"} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }} className="hover-effect">
            <RefreshCw size={12} /> {isEn ? 'Sync Profile' : 'مزامنة مع الملف'}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={labelStyle}>{isEn ? 'Housing Expenses' : 'إجمالي تكاليف السكن'}</label>
            <FinancialNumberInput aria-label={isEn ? 'Housing Expenses' : 'إجمالي تكاليف السكن'} max={999999999} min={0} value={housing ?? ''} onChange={e => setHousing(Number(e.target.value) || 0)} style={inputStyle} placeholder="0" />
          </div>
          <div>
            <label style={labelStyle}>{isEn ? 'Gross Income' : 'إجمالي الدخل'}</label>
            <FinancialNumberInput aria-label={isEn ? 'Gross Income' : 'إجمالي الدخل'} max={999999999} min={0} value={housingIncome ?? ''} onChange={e => setHousingIncome(Number(e.target.value) || 0)} style={inputStyle} placeholder="0" />
          </div>
        </div>
        <div style={{ ...resultContainerStyle, background: `${color}15`, color: color, border: `1px solid ${color}33` }}>
          <Icon size={16} />
          <div>
            {isEn ? 'Housing Burden KPI:' : 'مؤشر عبء السكن الحالي:'} <strong style={{ fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>{ratio.toFixed(1)}%</strong>
            <div style={{ fontSize: '0.8rem', marginTop: '2px', fontWeight: 'bold' }}>{zoneText}</div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

// Term Card Sub-component
const TermCard = ({ item, isEn, navigate, activeTotals, onReset, isBookmarked, onToggleBookmark }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);
  const isCalcAvailable = item.formula_type && item.formula_type !== 'none';

  const handleCopy = (e) => {
    e.stopPropagation();
    const title = isEn ? item.en_title : item.ar_title;
    const textToCopy = `${title}\n\n${item.quick_summary}\n\n${item.details || ''}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleBookmarkClick = (e) => {
    e.stopPropagation();
    onToggleBookmark(item.id);
  };

  return (
    <div 
      className="glass-panel" 
      style={{ 
        padding: '1.5rem', 
        display: 'flex', 
        flexDirection: 'column', 
        gap: '1rem',
        border: '1px solid var(--border)',
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius)',
        transition: 'all 0.3s ease',
        textAlign: isEn ? 'left' : 'right'
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', margin: 0, fontWeight: '700', flex: 1 }}>
          {isEn ? item.en_title : item.ar_title}
        </h3>
        
        {/* Actions Container */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          {isCalcAvailable && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-green)', fontSize: '0.7rem', fontWeight: 'bold', background: 'rgba(85, 214, 163, 0.1)', padding: '4px 8px', borderRadius: '100px' }}>
              <Calculator size={12} /> {isEn ? 'Interactive' : 'تفاعلي'}
            </span>
          )}
          
          {/* Copy Button */}
          <button 
            onClick={handleCopy} 
            title={isEn ? "Copy to clipboard" : "نسخ إلى الحافظة"} aria-label={isEn ? "Copy to clipboard" : "نسخ إلى الحافظة"}
            style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border)', borderRadius: '6px', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: copied ? 'var(--accent-green)' : 'var(--text-secondary)' }}
            className="hover-effect"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>

          {/* Bookmark Button */}
          <button 
            onClick={handleBookmarkClick}
            title={isBookmarked ? (isEn ? "Remove Bookmark" : "إلغاء الحفظ") : (isEn ? "Bookmark insight" : "حفظ المؤشر")} aria-label={isBookmarked ? (isEn ? "Remove Bookmark" : "إلغاء الحفظ") : (isEn ? "Bookmark insight" : "حفظ المؤشر")}
            style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border)', borderRadius: '6px', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: isBookmarked ? 'var(--accent-gold)' : 'var(--text-secondary)' }}
            className="hover-effect"
          >
            <Bookmark size={16} fill={isBookmarked ? 'var(--accent-gold)' : 'none'} />
          </button>
        </div>
      </div>

      {/* Summary */}
      <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '0.95rem' }}>
        {item.quick_summary}
      </p>

      {/* Accordion / Details Toggle */}
      <div>
        <button 
          onClick={() => setShowDetails(!showDetails)}
          style={{ 
            background: 'transparent', 
            border: 'none', 
            color: 'var(--accent-blue)', 
            cursor: 'pointer', 
            padding: 0, 
            display: 'flex', 
            alignItems: 'center', 
            gap: '4px', 
            fontSize: '0.85rem', 
            fontWeight: 'bold' 
          }}
          className="hover-effect"
        >
          {showDetails ? (
            <>
              {isEn ? 'Hide Formula & Info' : 'إخفاء التفاصيل والمعادلة'} <ChevronUp size={14} />
            </>
          ) : (
            <>
              {isEn ? 'Read More / Explain' : 'اشرح أكثر / قراءة التفاصيل'} <ChevronDown size={14} />
            </>
          )}
        </button>

        {showDetails && (
          <div className="animate-fade-in-up" style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Detailed Description */}
            <div style={{ padding: '0.75rem 1rem', background: 'rgba(127, 207, 255, 0.03)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(127, 207, 255, 0.08)', fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: '1.6' }}>
              {item.details}
            </div>

            {/* Embedded Calculator */}
            {isCalcAvailable && (
              <MiniCalculator 
                formulaType={item.formula_type} 
                isEn={isEn} 
                activeTotals={activeTotals} 
                onReset={onReset} 
              />
            )}

            {/* Route Button */}
            {pathMap[item.id] && (
              <div style={{ display: 'flex', justifyContent: isEn ? 'flex-end' : 'flex-start', paddingTop: '0.5rem' }}>
                <button 
                  onClick={() => navigate(pathMap[item.id])}
                  className="btn btn-secondary"
                  style={{ 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    gap: '0.5rem', 
                    padding: '0.5rem 1.25rem', 
                    fontSize: '0.85rem', 
                    borderRadius: '100px',
                    flexDirection: isEn ? 'row' : 'row-reverse'
                  }}
                >
                  <span>{isEn ? actionLabels[item.id].en : actionLabels[item.id].ar}</span>
                  <ChevronRight size={16} style={{ transform: isEn ? 'none' : 'rotate(180deg)' }} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default function HelpCenter() {
  const { lang } = useLanguage();
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const { financialData } = useFinanceData();
  const { currentUser } = useAuth();
  
  const [isOpen, setIsOpen] = useState(false);

  const isEn = lang === 'en';

  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  
  // Bookmarked ids state
  const [savedIds, setSavedIds] = useState([]);

  // Predictive search autocomplete list
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [activeTotals, setActiveTotals] = useState({
    income: 3000,
    savings: 600,
    grossSalary: 3000,
    ssTax: 300,
    debt: 400,
    housing: 800
  });

  const searchContainerRef = useRef(null);

  // Debounce effect: 200ms delay for search matching list
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 200);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Load Bookmarked Items on mount
  useEffect(() => {
    const userKey = currentUser?.id || currentUser?.name || 'default';
    const stored = localStorage.getItem(`hayat_${userKey}_glossary_saved`) || (currentUser?.name ? localStorage.getItem(`hayat_${currentUser.name}_glossary_saved`) : null);
    if (stored) {
      try {
        setSavedIds(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse bookmarks:', e);
      }
    }
  }, [currentUser?.id, currentUser?.name]);

  const toggleBookmark = (id) => {
    setSavedIds(prev => {
      const next = prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id];
      localStorage.setItem(`hayat_${currentUser?.id || currentUser?.name || 'default'}_glossary_saved`, JSON.stringify(next));
      return next;
    });
  };

  // Load and calculate active user financial totals for calculators pre-population
  const calculateActiveTotals = () => {
    if (!financialData || !financialData.incomeStatement) return;

    const income = financialData.incomeStatement.income || {};
    const expenses = financialData.incomeStatement.expenses || {};
    const custom = financialData.incomeStatement.custom || { incJob: [], incOther: [], expTaxes: [], expHousing: [], expCar: [], expFood: [], expOther: [] };

    const cSum = (sec) => (custom[sec] || []).reduce((s, i) => s + (Number(i.value) || 0), 0);

    const ssTax = Number(expenses.ssTax) || 0;
    const grossSalary = Number(income.salary) || 0;

    const jobTotal = grossSalary + (Number(income.commissions)||0) + (Number(income.jobOther1)||0) + (Number(income.jobOther2)||0) + cSum('incJob') - ssTax;
    const otherIncTotal = (Number(income.dividends)||0) + (Number(income.interest)||0) + (Number(income.rental)||0) + (Number(income.freelance)||0) + (Number(income.other1)||0) + cSum('incOther');
    const totalIncome = jobTotal + otherIncTotal;

    const tax = (Number(expenses.fedTax)||0) + (Number(expenses.stateTax)||0) + (Number(expenses.hcTax)||0) + (Number(expenses.otherTax)||0) + cSum('expTaxes');
    const housing = (Number(expenses.rent)||0) + (Number(expenses.mortgage)||0) + (Number(expenses.utilities)||0) + (Number(expenses.cable)||0) + (Number(expenses.homeIns)||0) + (Number(expenses.propTax)||0) + (Number(expenses.homeMaint)||0) + (Number(expenses.furniture)||0) + cSum('expHousing');
    const car = (Number(expenses.carIns)||0) + (Number(expenses.carMaint)||0) + (Number(expenses.carPmt)||0) + (Number(expenses.gas)||0) + (Number(expenses.parking)||0) + (Number(expenses.transit)||0) + (Number(expenses.transportOther)||0) + cSum('expCar');
    const food = (Number(expenses.groceries)||0) + (Number(expenses.dining)||0) + (Number(expenses.coffee)||0) + (Number(expenses.otherFood)||0) + cSum('expFood');
    const other = (Number(expenses.otherLoans)||0) + (Number(expenses.daycare)||0) + (Number(expenses.mobile)||0) + (Number(expenses.hobbies)||0) + (Number(expenses.clothing)||0) + (Number(expenses.healthIns)||0) + (Number(expenses.gym)||0) + (Number(expenses.otherExp1)||0) + cSum('expOther');

    const totalExpenses = tax + housing + car + food + other;
    const totalSavings = totalIncome - totalExpenses;

    const debt = (Number(expenses.carPmt)||0) + (Number(expenses.otherLoans)||0) + (Number(expenses.studentLoans)||0) + (Number(expenses.ccInterest)||0) + (Number(expenses.otherDebt)||0);

    setActiveTotals({
      income: totalIncome > 0 ? totalIncome : 3000,
      savings: totalIncome > 0 ? totalSavings : 600,
      grossSalary: grossSalary > 0 ? grossSalary : 3000,
      ssTax: ssTax > 0 ? ssTax : 300,
      debt: debt > 0 ? debt : 400,
      housing: housing > 0 ? housing : 800
    });
  };

  useEffect(() => {
    calculateActiveTotals();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [financialData]);

  // Fetch glossary terms from local database
  useEffect(() => {
    let isMounted = true;
    const fetchTerms = async () => {
      try {
        setLoading(true);
        const data = await api.getGlossaryTerms();
        if (isMounted) {
          setTerms(data);
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching glossary terms:', err);
        if (isMounted) setLoading(false);
      }
    };
    fetchTerms();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter terms shown in the main list below using Arabic diacritics/character Normalization
  const filteredItems = terms.filter(item => {
    if (!debouncedSearchTerm.trim()) return false; // Enforce Zero-items on empty query rule!

    const query = normalizeText(debouncedSearchTerm);
    
    const titleAr = normalizeText(item.ar_title);
    const titleEn = normalizeText(item.en_title);
    const summary = normalizeText(item.quick_summary);
    const details = normalizeText(item.details || '');
    
    const matchAr = titleAr.includes(query) || summary.includes(query) || details.includes(query);
    const matchEn = titleEn.includes(query) || summary.includes(query) || details.includes(query);
    
    const matchTags = item.tags && item.tags.some(tag => normalizeText(tag).includes(query));

    return matchAr || matchEn || matchTags;
  });

  // Handle outside click to close suggestion dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync suggestion filtering as search term changes (using immediate term for responsive autocomplete dropdown)
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSuggestions([]);
      return;
    }
    const query = normalizeText(searchTerm);
    const matches = terms.filter(item => {
      const matchEn = normalizeText(item.en_title).includes(query);
      const matchAr = normalizeText(item.ar_title).includes(query);
      const matchTags = item.tags && item.tags.some(tag => normalizeText(tag).includes(query));
      return matchEn || matchAr || matchTags;
    });
    setSuggestions(matches);
  }, [searchTerm, terms]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    setShowSuggestions(true);
    setActiveSuggestionIndex(-1);
  };

  const handleInputFocus = () => {
    if (searchTerm.trim()) {
      setShowSuggestions(true);
    }
  };

  const handleSuggestionClick = (item) => {
    setSearchTerm(isEn ? item.en_title : item.ar_title);
    setShowSuggestions(false);
  };

  const handleTagClick = (tag) => {
    const matchedTerm = terms.find(item => item.id === tag.id);
    if (matchedTerm) {
      setSearchTerm(isEn ? matchedTerm.en_title : matchedTerm.ar_title);
      setShowSuggestions(false);
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
  };

  // Keyboard navigation inside dropdown
  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => 
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => 
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeSuggestionIndex >= 0 && activeSuggestionIndex < suggestions.length) {
        handleSuggestionClick(suggestions[activeSuggestionIndex]);
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
    }
  };

  // Utility to bold matching text in suggestion dropdown
  const highlightMatch = (text, query) => {
    if (!query) return text;
    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index === -1) return text;

    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);

    return (
      <span>
        {before}
        <strong style={{ color: 'var(--accent-green)', fontWeight: '800' }}>{match}</strong>
        {after}
      </span>
    );
  };

  const SkeletonCard = () => (
    <div className="glass-panel animate-pulse" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', height: '200px', opacity: 0.5, border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
      <div style={{ height: '24px', background: 'rgba(255,255,255,0.06)', borderRadius: '6px', width: '40%' }}></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <div style={{ height: '16px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px' }}></div>
        <div style={{ height: '16px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', width: '85%' }}></div>
      </div>
      <div style={{ height: '36px', background: 'rgba(255,255,255,0.06)', borderRadius: '100px', width: '130px', alignSelf: isEn ? 'flex-end' : 'flex-start', marginTop: 'auto' }}></div>
    </div>
  );

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '950px', margin: '0 auto', paddingBottom: '4rem' }}>
      
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--accent-green)', marginBottom: '1rem' }}>
          <BookOpen size={52} strokeWidth={1.75} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.25rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
          {isEn ? 'Smart Search Glossary & FAQ' : 'الباحث الذكي وقاموس المصطلحات'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '650px', margin: '0 auto', lineHeight: '1.6' }}>
          {isEn 
            ? 'Type any financial concept, synonym, or tag to view quick summaries, use inline calculators, and navigate directly to OS tools.' 
            : 'ابحث عن أي مصطلح أو مؤشر مالي أو مرادف لعرض الملخص، واستخدام الحاسبة التفاعلية المباشرة، والوصول السريع للميزة.'}
        </p>
      </div>

      {/* Prominent Smart Search Bar */}
      <div ref={searchContainerRef} style={{ position: 'relative', marginBottom: '2.5rem', zIndex: 100 }}>
        <div className="glass-panel" style={{ padding: '1.25rem', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1rem', border: '1px solid rgba(85, 214, 163, 0.3)', boxShadow: '0 4px 20px rgba(85, 214, 163, 0.05)' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={22} style={{ position: 'absolute', left: isEn ? '1.25rem' : 'auto', right: isEn ? 'auto' : '1.25rem', color: 'var(--text-muted)' }} />
            
            <input 
              type="text" 
              placeholder={isEn ? "Search term (e.g., Savings, PIFSS, DTI, Compound)..." : "ابحث عن أي مصطلح مالي (مثل: ادخار، تأمينات، قرض، تراكمي)..."}
              aria-label={isEn ? "Search financial glossary" : "ابحث في القاموس المالي"}
              value={searchTerm}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              onKeyDown={handleKeyDown}
              style={{ 
                width: '100%', 
                background: 'var(--bg-input)', 
                border: '1px solid var(--border)', 
                borderRadius: 'var(--radius-sm)', 
                padding: '1.1rem', 
                paddingLeft: isEn ? '3.25rem' : '1.25rem', 
                paddingRight: isEn ? '1.25rem' : '3.25rem',
                color: 'var(--text-primary)', 
                fontSize: '1.05rem',
                outline: 'none',
                textAlign: isEn ? 'left' : 'right',
                transition: 'border-color 0.2s'
              }}
            />

            {searchTerm && (
              <button 
                aria-label={isEn ? "Clear search" : "مسح البحث"}
                onClick={handleClearSearch}
                style={{
                  position: 'absolute',
                  right: isEn ? '1.25rem' : 'auto',
                  left: isEn ? 'auto' : '1.25rem',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>

          {/* Popular Tag Suggestions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>
              {isEn ? 'Quick filters:' : 'روابط بحث سريعة:'}
            </span>
            {popularSearches.map(tag => (
              <button
                key={tag.id}
                onClick={() => handleTagClick(tag)}
                className="btn-secondary"
                style={{
                  padding: '0.25rem 0.75rem',
                  fontSize: '0.8rem',
                  borderRadius: '100px',
                  cursor: 'pointer',
                  background: 'rgba(255,255,255,0.02)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-secondary)',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-green)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }}
              >
                {isEn ? tag.labelEn : tag.labelAr}
              </button>
            ))}
          </div>
        </div>

        {/* Floating Autocomplete Dropdown List */}
        {showSuggestions && suggestions.length > 0 && (
          <div 
            className="glass-panel" 
            style={{ 
              position: 'absolute', 
              top: '102%', 
              left: 0, 
              right: 0, 
              maxHeight: '300px', 
              overflowY: 'auto', 
              background: 'var(--bg-card)', 
              boxShadow: 'var(--md-sys-elevation-3)', 
              borderRadius: 'var(--radius-sm)', 
              padding: '0.5rem 0',
              zIndex: 999,
              border: '1px solid var(--border)'
            }}
          >
            {suggestions.map((item, idx) => {
              const isActive = idx === activeSuggestionIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSuggestionClick(item)}
                  style={{
                    padding: '0.8rem 1.5rem',
                    cursor: 'pointer',
                    background: isActive ? 'var(--bg-hover)' : 'transparent',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transition: 'background 0.15s, color 0.15s',
                    textAlign: isEn ? 'left' : 'right'
                  }}
                  onMouseEnter={() => setActiveSuggestionIndex(idx)}
                >
                  <span style={{ fontWeight: '500' }}>
                    {isEn ? highlightMatch(item.en_title, searchTerm) : highlightMatch(item.ar_title, searchTerm)}
                  </span>
                  <ChevronRight size={14} style={{ opacity: 0.5, transform: isEn ? 'none' : 'rotate(180deg)' }} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Results View */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : !debouncedSearchTerm.trim() ? (
          // Enforce Zero-items on empty query rule! Render a beautiful intro layout.
          <div className="glass-panel animate-fade-in-up" style={{ textAlign: 'center', padding: '3.5rem 2rem', border: '1px dashed var(--border)', background: 'var(--bg-card)', borderRadius: 'var(--radius)' }}>
            <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'center', color: 'var(--text-muted)', opacity: 0.5 }}>
              <BookOpen size={48} strokeWidth={1.5} />
            </div>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem', fontWeight: 'bold' }}>
              {isEn ? 'Smart Search System Active' : 'محرك البحث الذكي مفعل'}
            </h3>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto', lineHeight: '1.6' }}>
              {isEn 
                ? 'Type any financial concept, parameter, or keyword above to access summaries, inline calculators, and platform shortcuts.' 
                : 'اكتب أي مصطلح مالي، مرادف، أو وسم في شريط البحث أعلاه لعرض الملخصات، واستخدام الحاسبات، والانتقال السريع للوظائف.'}
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          // Investopedia Search Fallback View
          <div 
            className="glass-panel animate-fade-in-up" 
            style={{ 
              textAlign: 'center', 
              padding: '3rem 2rem', 
              color: 'var(--text-secondary)', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              gap: '1.5rem', 
              border: '1px solid var(--accent-gold)', 
              background: 'linear-gradient(135deg, rgba(230,157,0,0.05), rgba(230,157,0,0.01))',
              boxShadow: 'var(--md-sys-elevation-2)',
              borderRadius: 'var(--radius)'
            }}
          >
            <div style={{ 
              width: '60px', 
              height: '60px', 
              borderRadius: '50%', 
              background: 'rgba(230,157,0,0.1)', 
              color: 'var(--accent-gold)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 0 15px rgba(230,157,0,0.15)'
            }}>
              <BookOpen size={30} />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.4rem', fontFamily: 'var(--font-display)' }}>
                {isEn ? 'Term Not Found Locally' : 'المصطلح غير موجود محلياً'}
              </h3>
              <p style={{ margin: '0 auto', fontSize: '0.95rem', maxWidth: '600px', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                {isEn 
                  ? "Our local glossary is continuously expanding. Since Investopedia contains over 32,000 financial and economic terms, you can search for this term directly in the world's largest financial encyclopedia:" 
                  : "قاموسنا المالي قيد التحديث المستمر. وبما أن موقع 'انفستوبيديا (Investopedia)' يحتوي على أكثر من 32,000 مصطلح مالي واقتصادي كأكبر موسوعة عالمية، يمكنك البحث عن هذا المصطلح هناك مباشرة:"}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
              <a 
                href={`https://www.investopedia.com/search?q=${encodeURIComponent(searchTerm)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ 
                  background: 'var(--accent-gold)', 
                  color: 'var(--text-on-gold)', 
                  border: 'none',
                  textDecoration: 'none',
                  padding: '0.75rem 2rem',
                  fontSize: '0.95rem',
                  fontWeight: 'bold',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 15px rgba(230,157,0,0.2)'
                }}
              >
                {isEn ? `Search "${searchTerm}" on Investopedia 🌐` : `ابحث عن "${searchTerm}" في انفستوبيديا 🌐`}
              </a>
              <button 
                aria-label={isEn ? "Clear search" : "مسح البحث"}
                onClick={handleClearSearch}
                className="btn btn-secondary" 
                style={{ padding: '0.75rem 1.5rem', fontSize: '0.95rem' }}
              >
                {isEn ? 'Clear Search' : 'مسح البحث'}
              </button>
            </div>
            
            <div style={{ borderTop: '1px solid var(--border)', width: '100%', paddingTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {isEn 
                ? "Or explore our comprehensive list of common terms by clearing the search query." 
                : "أو استعرض قائمتنا الشاملة للمصطلحات الشائعة عبر مسح حقل البحث."}
            </div>
          </div>
        ) : (
          filteredItems.map(item => (
            <TermCard 
              key={item.id} 
              item={item} 
              isEn={isEn} 
              navigate={navigate} 
              activeTotals={activeTotals} 
              onReset={calculateActiveTotals} 
              isBookmarked={savedIds.includes(item.id)}
              onToggleBookmark={toggleBookmark}
            />
          ))
        )}
      </div>

    </div>
  );
}
