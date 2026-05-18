import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { ArrowRight, ArrowLeft, AlertTriangle, X, MessageCircle, Wallet, Banknote, Home, Car, Utensils, CreditCard, Smartphone, CheckCircle, Trash2, TrendingUp, TrendingDown, Star, Sparkles, PartyPopper, Check, Save } from 'lucide-react';
import Tippy from '@tippyjs/react';
import 'tippy.js/dist/tippy.css';const Row = ({ label, name, val, impVal, onChange, onImpChange, totalIncome, impTotalIncome, isEn, isExp }) => {
  const v = Number(val) || 0;
  const iv = Number(impVal) || 0;
  const pct = totalIncome > 0 ? ((v / totalIncome) * 100).toFixed(1) : '—';
  const impPct = impTotalIncome > 0 ? ((iv / impTotalIncome) * 100).toFixed(1) : '—';
  
  const isImproved = isExp ? (iv > 0 && iv < v) : (iv > v);
  const arrowColor = isImproved ? (isExp ? 'var(--accent-save)' : 'var(--accent-protect)') : 'var(--border)';
  const arrowScale = isImproved ? 'scale(1.2)' : 'scale(1)';
  const arrowOpacity = isImproved ? 1 : 0.3;
  
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 45px 24px 90px 45px', gap: '8px', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
      <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>{label}</div>
      <input type="number" min="0" name={name} value={v === 0 ? '' : v} onChange={onChange} style={{ width: '100%', background: 'rgba(236,201,75,0.1)', border: '1px solid rgba(236,201,75,0.4)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} placeholder="0" />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)' }}>{pct !== '—' ? `${pct}%` : '—'}</div>
      
      <div style={{ textAlign: 'center', color: arrowColor, transform: arrowScale, opacity: arrowOpacity, transition: 'all 0.3s ease' }}>
        {isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
      </div>
      
      <input type="number" min="0" name={name} value={iv === 0 ? '' : iv} onChange={onImpChange} style={{ width: '100%', background: 'rgba(66,153,225,0.1)', border: '1px solid rgba(66,153,225,0.4)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} placeholder="0" />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)' }}>{impPct !== '—' ? `${impPct}%` : '—'}</div>
    </div>
  );
};

const Subtotal = ({ label, val, impVal, isExp = false, totalIncome, impTotalIncome, isEn, formatCurrency, warningThreshold = null }) => {
  const pctRaw = totalIncome > 0 ? (val / totalIncome) : 0;
  const pct = totalIncome > 0 ? (pctRaw * 100).toFixed(1) : '—';
  const isWarning = warningThreshold && pctRaw > warningThreshold;

  const impPctRaw = impTotalIncome > 0 ? (impVal / impTotalIncome) : 0;
  const impPct = impTotalIncome > 0 ? (impPctRaw * 100).toFixed(1) : '—';
  const isImpWarning = warningThreshold && impPctRaw > warningThreshold;

  const isImproved = isExp ? (impVal > 0 && impVal < val) : (impVal > val);
  const arrowColor = isImproved ? (isExp ? 'var(--accent-save)' : 'var(--accent-protect)') : 'var(--border)';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 45px 24px 90px 45px', gap: '8px', alignItems: 'center', padding: '10px 16px', background: isWarning ? 'rgba(252,129,129,0.15)' : (isExp ? 'rgba(252,129,129,0.05)' : 'rgba(62,207,142,0.05)'), borderTop: `1px solid ${isWarning ? 'var(--danger)' : (isExp ? 'rgba(252,129,129,0.2)' : 'rgba(62,207,142,0.2)')}` }}>
      <div style={{ fontSize: '0.85rem', color: isWarning ? 'var(--danger)' : 'var(--text-primary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>{label} {isWarning && <AlertTriangle size={14} />}</div>
      
      <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: isWarning ? 'var(--danger)' : (isExp ? 'var(--danger)' : 'var(--accent-save)'), textAlign: isEn ? 'left' : 'right', fontFamily: 'var(--font-mono)' }}>{formatCurrency(val, '')}</div>
      <div style={{ fontSize: '0.7rem', fontWeight: 'bold', color: isWarning ? 'var(--danger)' : (isExp ? 'var(--danger)' : 'var(--accent-save)'), textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)' }}>{pct !== '—' ? `${pct}%` : '—'}</div>

      <div style={{ textAlign: 'center', color: arrowColor, opacity: isImproved ? 1 : 0.3, transform: isImproved ? 'scale(1.2)' : 'scale(1)' }}>
        {isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
      </div>

      <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: isImpWarning ? 'var(--danger)' : (isExp ? 'var(--danger)' : 'var(--accent-protect)'), textAlign: isEn ? 'left' : 'right', fontFamily: 'var(--font-mono)' }}>{formatCurrency(impVal, '')}</div>
      <div style={{ fontSize: '0.7rem', fontWeight: 'bold', color: isImpWarning ? 'var(--danger)' : (isExp ? 'var(--danger)' : 'var(--accent-protect)'), textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)' }}>{impPct !== '—' ? `${impPct}%` : '—'}</div>
    </div>
  );
};

const GroupHeader = ({ title, onAdd, isEn }) => (
  <div style={{ padding: '10px 16px', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: 'bold', background: 'var(--glass-bg)', borderBottom: '1px solid var(--border)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <span>{title}</span>
    {onAdd && (
      <button aria-label={isEn ? 'Add row' : 'إضافة بند'} onClick={onAdd} title={isEn ? 'Add row' : 'إضافة بند'} style={{ background: 'rgba(99,179,237,0.15)', border: '1px solid rgba(99,179,237,0.4)', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', color: 'var(--accent-protect)', fontSize: '1rem', lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>+</button>
    )}
  </div>
);

const ColumnHeaders = ({ isEn }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 45px 24px 90px 45px', gap: '8px', padding: '8px 16px', background: 'rgba(255,255,255,0.02)', borderBottom: '1px dashed var(--border)', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'center' }}>
    <div style={{ textAlign: isEn ? 'left' : 'right' }}>{isEn ? 'Category' : 'البند'}</div>
    <div style={{ color: 'var(--text-primary)' }}>{isEn ? 'Current' : 'الحالية'}</div>
    <div>%</div>
    <div></div>
    <div style={{ color: 'var(--accent-protect)' }}>{isEn ? 'Target' : 'المستهدفة'}</div>
    <div>%</div>
  </div>
);

const CustomRow = ({ item, onLabel, onNote, onValue, onImpValue, onRemove, totalIncome, impTotalIncome, isEn, isExp }) => {
  const v = Number(item.value) || 0;
  const iv = Number(item.impValue) || 0;
  const pct = totalIncome > 0 ? ((v / totalIncome) * 100).toFixed(1) : '—';
  const impPct = impTotalIncome > 0 ? ((iv / impTotalIncome) * 100).toFixed(1) : '—';
  
  const isImproved = isExp ? (iv > 0 && iv < v) : (iv > v);
  const arrowColor = isImproved ? (isExp ? 'var(--accent-save)' : 'var(--accent-protect)') : 'var(--border)';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(80px, 1fr) minmax(100px, 1.2fr) 90px 45px 24px 90px 45px 28px', gap: '6px', alignItems: 'center', padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'rgba(99,179,237,0.03)' }}>
      <input aria-label={isEn ? "Custom Category Name" : "اسم البند المخصص"} value={item.label} onChange={e => onLabel(e.target.value)} placeholder={isEn ? 'Name…' : 'اسم البند…'} style={{ background: 'transparent', border: 'none', borderBottom: '1px dashed var(--border)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', padding: '2px 4px', textAlign: isEn ? 'left' : 'right', width: '100%' }} />
      <input aria-label={isEn ? "Why reduce this? Note" : "سبب تقليل المصروف؟ أو ملاحظة"} title={isEn ? "Why reduce this? Note" : "سبب تقليل المصروف؟ أو ملاحظة"} value={item.note || ''} onChange={e => onNote && onNote(e.target.value)} placeholder={isEn ? 'Why reduce this? Note...' : 'سبب تقليل المصروف؟ أو ملاحظة...'} style={{ background: 'transparent', border: 'none', borderBottom: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-secondary)', fontSize: '0.8rem', outline: 'none', padding: '2px 4px', textAlign: isEn ? 'left' : 'right', width: '100%' }} />
      
      <input type="number" min="0" value={v === 0 ? '' : v} onChange={e => onValue(Number(e.target.value))} placeholder="0" style={{ width: '100%', background: 'rgba(236,201,75,0.1)', border: '1px solid rgba(236,201,75,0.4)', borderRadius: 'var(--radius-sm)', padding: '6px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)' }}>{pct !== '—' ? `${pct}%` : '—'}</div>

      <div style={{ textAlign: 'center', color: arrowColor, opacity: isImproved ? 1 : 0.3, transform: isImproved ? 'scale(1.2)' : 'scale(1)' }}>
        {isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
      </div>

      <input type="number" min="0" value={iv === 0 ? '' : iv} onChange={e => onImpValue(Number(e.target.value))} placeholder="0" style={{ width: '100%', background: 'rgba(66,153,225,0.1)', border: '1px solid rgba(66,153,225,0.4)', borderRadius: 'var(--radius-sm)', padding: '6px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)' }}>{impPct !== '—' ? `${impPct}%` : '—'}</div>
      
      <button aria-label={isEn ? 'Delete row' : 'حذف البند'} onClick={onRemove} title={isEn ? 'Delete row' : 'حذف البند'} style={{ background: 'rgba(252,129,129,0.1)', border: '1px solid rgba(252,129,129,0.3)', borderRadius: '6px', cursor: 'pointer', color: 'var(--danger)', fontSize: '0.8rem', padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={14} /></button>
    </div>
  );
};

export default function IncomeStatement() {
  const navigate = useNavigate();
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const currency = financialData?.settings?.currencySymbol || '';

  const dataEn = financialData?.incomeStatement || {};
  const data = {
    income: dataEn.income || {},
    expenses: dataEn.expenses || {},
    improvedIncome: dataEn.improvedIncome || dataEn.income || {},
    improvedExpenses: dataEn.improvedExpenses || dataEn.expenses || {}
  };

  const emptyCustom = { incJob: [], incOther: [], expTaxes: [], expHousing: [], expCar: [], expFood: [], expOther: [] };

  const [incArgs, setIncArgs] = useState(data.income);
  const [expArgs, setExpArgs] = useState(data.expenses);
  const [impIncArgs, setImpIncArgs] = useState(data.improvedIncome);
  const [impExpArgs, setImpExpArgs] = useState(data.improvedExpenses);
  
  const [custom, setCustom] = useState(dataEn.custom || emptyCustom);
  const [openInc, setOpenInc] = useState(true);
  const [openExp, setOpenExp] = useState(true);

  // Auto-pull ssTax from Settings if not manually set
  useEffect(() => {
    const sTax = financialData?.settings?.ssTax;
    if (sTax && !(data.expenses?.ssTax)) {
      setExpArgs(prev => ({ ...prev, ssTax: sTax }));
      setImpExpArgs(prev => ({ ...prev, ssTax: sTax }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [financialData?.settings?.ssTax]);

  // Custom items helpers
  const addCustom = (sec) => setCustom(prev => ({ ...prev, [sec]: [...prev[sec], { id: Date.now(), label: '', note: '', value: 0, impValue: 0 }] }));
  const updCustom = (sec, id, field, val) => setCustom(prev => ({ ...prev, [sec]: prev[sec].map(i => i.id === id ? { ...i, [field]: val } : i) }));
  const delCustom = (sec, id) => setCustom(prev => ({ ...prev, [sec]: prev[sec].filter(i => i.id !== id) }));
  
  const cSum = (sec) => custom[sec].reduce((s, i) => s + (Number(i.value) || 0), 0);
  const cImpSum = (sec) => custom[sec].reduce((s, i) => s + (Number(i.impValue) || 0), 0);

  // Sync back to context
  useEffect(() => {
    const totalInc = Object.values(incArgs).reduce((s, v) => s + (Number(v)||0), 0) + cSum('incJob') + cSum('incOther');
    const totalExp = Object.values(expArgs).reduce((s, v) => s + (Number(v)||0), 0) + ['expTaxes','expHousing','expCar','expFood','expOther'].reduce((s,k) => s + cSum(k), 0);
    
    const impTotalInc = Object.values(impIncArgs).reduce((s, v) => s + (Number(v)||0), 0) + cImpSum('incJob') + cImpSum('incOther');
    const impTotalExp = Object.values(impExpArgs).reduce((s, v) => s + (Number(v)||0), 0) + ['expTaxes','expHousing','expCar','expFood','expOther'].reduce((s,k) => s + cImpSum(k), 0);

    updateExerciseData('incomeStatement', { income: incArgs, expenses: expArgs, improvedIncome: impIncArgs, improvedExpenses: impExpArgs, custom, targetTotalIncome: impTotalInc, targetTotalExpenses: impTotalExp });
    updateExerciseData('exercise2', { totalIncome: totalInc });
    updateExerciseData('exercise3', { totalExpenses: totalExp, totalIncome: totalInc });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incArgs, expArgs, impIncArgs, impExpArgs, custom]);

  const hInc = (e) => setIncArgs({ ...incArgs, [e.target.name]: Number(e.target.value) });
  const hExp = (e) => setExpArgs({ ...expArgs, [e.target.name]: Number(e.target.value) });
  const hImpInc = (e) => setImpIncArgs({ ...impIncArgs, [e.target.name]: Number(e.target.value) });
  const hImpExp = (e) => setImpExpArgs({ ...impExpArgs, [e.target.name]: Number(e.target.value) });

  const handleClear = () => {
    if (window.confirm(isEn ? 'Are you sure you want to clear all fields?' : 'هل أنت متأكد من مسح جميع الحقول؟')) {
      const resetInc = Object.keys(incArgs).reduce((acc, key) => ({ ...acc, [key]: 0 }), {});
      const resetExp = Object.keys(expArgs).reduce((acc, key) => ({ ...acc, [key]: 0 }), {});
      setIncArgs(resetInc);
      setExpArgs(resetExp);
      setImpIncArgs(resetInc);
      setImpExpArgs(resetExp);
      setCustom(emptyCustom);
      updateExerciseData('incomeStatement', { income: resetInc, expenses: resetExp, improvedIncome: resetInc, improvedExpenses: resetExp, custom: emptyCustom });
    }
  };

  // Totals - Current
  const jobTotal    = (incArgs.salary||0) + (incArgs.commissions||0) + (incArgs.jobOther1||0) + (incArgs.jobOther2||0) + cSum('incJob');
  const otherIncTotal = (incArgs.dividends||0) + (incArgs.interest||0) + (incArgs.rental||0) + (incArgs.freelance||0) + (incArgs.other1||0) + cSum('incOther');
  const totalIncome  = jobTotal + otherIncTotal;

  const trueTotalExp = Object.values(expArgs).reduce((s, v) => s + (Number(v)||0), 0) + ['expTaxes','expHousing','expCar','expFood','expOther'].reduce((s,k) => s + cSum(k), 0);

  const taxTotal     = (expArgs.fedTax||0) + (expArgs.stateTax||0) + (expArgs.ssTax||0) + (expArgs.hcTax||0) + (expArgs.otherTax||0) + cSum('expTaxes');
  const housingTotal = (expArgs.rent||0) + (expArgs.mortgage||0) + (expArgs.utilities||0) + (expArgs.water||0) + (expArgs.cable||0) + (expArgs.homeIns||0) + (expArgs.propTax||0) + (expArgs.homeMaint||0) + (expArgs.furniture||0) + cSum('expHousing');
  const carTotal     = (expArgs.carIns||0) + (expArgs.carMaint||0) + (expArgs.carPmt||0) + (expArgs.gas||0) + (expArgs.parking||0) + (expArgs.transit||0) + (expArgs.transportOther||0) + cSum('expCar');
  const foodTotal    = (expArgs.groceries||0) + (expArgs.dining||0) + (expArgs.coffee||0) + (expArgs.otherFood||0) + cSum('expFood');
  const otherExpTotal = trueTotalExp - taxTotal - housingTotal - carTotal - foodTotal;
  const totalExpenses = trueTotalExp;
  const totalSavings = totalIncome - totalExpenses;
  const savingsRate  = totalIncome > 0 ? (totalSavings / totalIncome) * 100 : 0;
  
  const housingRatio = totalIncome > 0 ? (housingTotal / totalIncome) * 100 : 0;
  const debtTotal = (expArgs.carPmt||0) + (expArgs.otherLoans||0);
  const debtRatio = totalIncome > 0 ? (debtTotal / totalIncome) * 100 : 0;
  const impDebtTotal = (impExpArgs.carPmt||0) + (impExpArgs.otherLoans||0);

  // Totals - Improved
  const impJobTotal    = (impIncArgs.salary||0) + (impIncArgs.commissions||0) + (impIncArgs.jobOther1||0) + (impIncArgs.jobOther2||0) + cImpSum('incJob');
  const impOtherIncTotal = (impIncArgs.dividends||0) + (impIncArgs.interest||0) + (impIncArgs.rental||0) + (impIncArgs.freelance||0) + (impIncArgs.other1||0) + cImpSum('incOther');
  const impTotalIncome  = impJobTotal + impOtherIncTotal;

  const trueImpTotalExp = Object.values(impExpArgs).reduce((s, v) => s + (Number(v)||0), 0) + ['expTaxes','expHousing','expCar','expFood','expOther'].reduce((s,k) => s + cImpSum(k), 0);

  const impTaxTotal     = (impExpArgs.fedTax||0) + (impExpArgs.stateTax||0) + (impExpArgs.ssTax||0) + (impExpArgs.hcTax||0) + (impExpArgs.otherTax||0) + cImpSum('expTaxes');
  const impHousingTotal = (impExpArgs.rent||0) + (impExpArgs.mortgage||0) + (impExpArgs.utilities||0) + (impExpArgs.water||0) + (impExpArgs.cable||0) + (impExpArgs.homeIns||0) + (impExpArgs.propTax||0) + (impExpArgs.homeMaint||0) + (impExpArgs.furniture||0) + cImpSum('expHousing');
  const impCarTotal     = (impExpArgs.carIns||0) + (impExpArgs.carMaint||0) + (impExpArgs.carPmt||0) + (impExpArgs.gas||0) + (impExpArgs.parking||0) + (impExpArgs.transit||0) + (impExpArgs.transportOther||0) + cImpSum('expCar');
  const impFoodTotal    = (impExpArgs.groceries||0) + (impExpArgs.dining||0) + (impExpArgs.coffee||0) + (impExpArgs.otherFood||0) + cImpSum('expFood');
  const impOtherExpTotal = trueImpTotalExp - impTaxTotal - impHousingTotal - impCarTotal - impFoodTotal;
  const impTotalExpenses = trueImpTotalExp;
  const impTotalSavings = impTotalIncome - impTotalExpenses;
  const impSavingsRate  = impTotalIncome > 0 ? (impTotalSavings / impTotalIncome) * 100 : 0;

  // Financial Win Calculator (5-Year)
  const monthlyDifference = impTotalSavings - totalSavings;
  const investReturnRaw = financialData?.settings?.investReturn || 9.5;
  const monthlyRate = (investReturnRaw / 100) / 12;
  const months = 60; // 5 years
  let futureWin = 0;
  
  if (monthlyDifference > 0) {
    if (monthlyRate > 0) {
      futureWin = monthlyDifference * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
    } else {
      futureWin = monthlyDifference * months;
    }
  }

  // Retirement Multiplier
  const age = financialData?.settings?.age || 30;
  const retAge = financialData?.settings?.retirementAge || 60;
  const yearsToRetire = Math.max(1, retAge - age);
  const retireMultiplier = Math.pow(1 + (investReturnRaw / 100), yearsToRetire).toFixed(1);

  // Gauge helpers (based on Current)
  const gaugePct = Math.max(0, Math.min(100, savingsRate));
  const gaugeColor = gaugePct >= 20 ? 'var(--accent-save)' : gaugePct >= 10 ? 'var(--accent-make)' : 'var(--danger)';
  const gaugeMsg = gaugePct >= 20 
    ? (isEn ? 'Excellent! You are saving 20%+ of your income.' : 'ممتاز! أنت تدخر أكثر من 20% وهي النسبة الذهبية.')
    : gaugePct >= 10 
      ? (isEn ? 'Good start. Try to reach 20%.' : 'جيد وبداية موفقة. حاول الوصول لـ 20% فأكثر.')
      : (isEn ? 'Warning: You are saving too little or spending more than you earn.' : 'احذر! أنت إما تصرف كل ما تجنيه أو مدين. انتبه لمستقبلك!');
      
  const debtColor = debtRatio > 15 ? 'var(--danger)' : 'var(--accent-make)';
  const housingColor = housingRatio > 28 ? 'var(--danger)' : 'var(--accent-protect)';

  // Gauge helpers (based on Improved)
  const impHousingRatio = impTotalIncome > 0 ? (impHousingTotal / impTotalIncome) * 100 : 0;
  const impDebtRatio = impTotalIncome > 0 ? (impDebtTotal / impTotalIncome) * 100 : 0;
  const impGaugePct = Math.max(0, Math.min(100, impSavingsRate));
  const impGaugeColor = impGaugePct >= 20 ? 'var(--accent-save)' : impGaugePct >= 10 ? 'var(--accent-make)' : 'var(--danger)';
  const impDebtColor = impDebtRatio > 15 ? 'var(--danger)' : 'var(--accent-make)';
  const impHousingColor = impHousingRatio > 28 ? 'var(--danger)' : 'var(--accent-protect)';

  const formatCurrency = (val) => new Intl.NumberFormat('en-US').format(val);

  const rowProps = { totalIncome, impTotalIncome, isEn };

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem', paddingBottom: '3rem' }}>
      
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '-1rem', position: 'relative', zIndex: 50 }}>
        <button onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold' }} className="hover-effect">
          {isEn ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {isEn ? 'Back to Dashboard' : 'العودة للداشبورد'}
        </button>
      </div>

      {/* Quote */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', background: 'rgba(62, 207, 142, 0.05)', borderColor: 'rgba(62, 207, 142, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MessageCircle size={32} color="var(--accent-save)" /></div>
        <div>
          <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
            {isEn ? '"Don\'t save what is left after spending. Instead, spend what is left after saving."' : '"لا تدخر ما يتبقى بعد الإنفاق، بل أنفق ما يتبقى بعد الادخار."'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>— Warren Buffett</div>
        </div>
      </div>

      {/* Summary Strip (Current vs Target) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: isEn ? '4px solid var(--accent-make)' : 'none', borderRight: isEn ? 'none' : '4px solid var(--accent-make)', background: 'linear-gradient(to right, rgba(236,201,75,0.05), transparent)' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '1.1rem' }}>{isEn ? 'Current Budget' : 'الميزانية الحالية'}</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>{isEn ? 'Income' : 'الدخل'}</span>
            <span style={{ color: 'var(--accent-save)', fontWeight: 'bold' }}>{formatCurrency(totalIncome)} {currency}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>{isEn ? 'Expenses' : 'المصروفات'}</span>
            <span style={{ color: 'var(--danger)', fontWeight: 'bold' }}>{formatCurrency(totalExpenses)} {currency}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem', borderTop: '1px dashed var(--border)' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 'bold' }}>{isEn ? 'Savings' : 'الادخار'}</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>{formatCurrency(totalSavings)} {currency}</span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: isEn ? '4px solid var(--accent-protect)' : 'none', borderRight: isEn ? 'none' : '4px solid var(--accent-protect)', background: 'linear-gradient(to right, rgba(66,153,225,0.05), transparent)' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '1.1rem' }}>{isEn ? 'Improved Budget' : 'الميزانية المحسنة'}</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>{isEn ? 'Income' : 'الدخل'}</span>
            <span style={{ color: 'var(--accent-save)', fontWeight: 'bold' }}>{formatCurrency(impTotalIncome)} {currency}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>{isEn ? 'Expenses' : 'المصروفات'}</span>
            <span style={{ color: 'var(--danger)', fontWeight: 'bold' }}>{formatCurrency(impTotalExpenses)} {currency}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem', borderTop: '1px dashed var(--border)' }}>
            <span style={{ color: 'var(--accent-protect)', fontWeight: 'bold' }}>{isEn ? 'Target Savings' : 'الادخار المستهدف'}</span>
            <span style={{ color: 'var(--accent-protect)', fontWeight: 'bold' }}>{formatCurrency(impTotalSavings)} {currency}</span>
          </div>
        </div>
      </div>

      {/* MONEY IN */}
      <div>
        <div tabIndex={0} role="button" onClick={() => setOpenInc(!openInc)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: openInc ? 'var(--radius) var(--radius) 0 0' : 'var(--radius)', borderRight: isEn ? 'none' : '3px solid var(--accent-save)', borderLeft: isEn ? '3px solid var(--accent-save)' : 'none', cursor: 'pointer' }}>
          <div style={{ fontWeight: 'bold', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><Wallet size={20} /></span> <span style={{ fontSize: '1.2rem' }}>{isEn ? 'Cash Inflow — Pre-Tax Income' : 'النقد الداخل — قائمة الدخل الشاملة'}</span>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span style={{ transform: openInc ? 'rotate(180deg)' : 'rotate(0)' }}>▼</span>
          </div>
        </div>
        
        {openInc && (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderTop: 'none', borderRadius: '0 0 var(--radius) var(--radius)' }}>
            <ColumnHeaders isEn={isEn} />
            <GroupHeader isEn={isEn} title={isEn ? "Income from Your Job" : "الدخل الوظيفي والراتب"} onAdd={() => addCustom('incJob')} />
            <Row {...rowProps} label={isEn ? "Salary" : "الراتب الشهري (قبل الخصومات)"} name="salary" val={incArgs.salary} impVal={impIncArgs.salary} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Commissions" : "عمولات / مكافآت سنوية مقسمة على ١٢"} name="commissions" val={incArgs.commissions} impVal={impIncArgs.commissions} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Other Job Income" : "دخل وظيفي إضافي"} name="jobOther1" val={incArgs.jobOther1} impVal={impIncArgs.jobOther1} onChange={hInc} onImpChange={hImpInc} />
            {custom.incJob.map(i => <CustomRow key={i.id} item={i} {...rowProps} onLabel={v => updCustom('incJob', i.id, 'label', v)} onNote={v => updCustom('incJob', i.id, 'note', v)} onValue={v => updCustom('incJob', i.id, 'value', v)} onImpValue={v => updCustom('incJob', i.id, 'impValue', v)} onRemove={() => delCustom('incJob', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={formatCurrency} label={isEn ? "Total Job Income" : "إجمالي الدخل الوظيفي"} val={jobTotal} impVal={impJobTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Income from Other Sources" : "المدخولات والاستثمارات الأخرى"} onAdd={() => addCustom('incOther')} />
            <Row {...rowProps} label={isEn ? "Dividends" : "توزيعات أرباح مقتطعة شهرياً"} name="dividends" val={incArgs.dividends} impVal={impIncArgs.dividends} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Investments" : "فوائد / أرباح استثمارية"} name="interest" val={incArgs.interest} impVal={impIncArgs.interest} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Rental" : "عائد تأجير عقارات / ملحق / غرفة"} name="rental" val={incArgs.rental} impVal={impIncArgs.rental} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Freelance" : "أعمال حرة / تجارة خفيفة"} name="freelance" val={incArgs.freelance} impVal={impIncArgs.freelance} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Other Source" : "أي مصادر أخرى"} name="other1" val={incArgs.other1} impVal={impIncArgs.other1} onChange={hInc} onImpChange={hImpInc} />
            {custom.incOther.map(i => <CustomRow key={i.id} item={i} {...rowProps} onLabel={v => updCustom('incOther', i.id, 'label', v)} onNote={v => updCustom('incOther', i.id, 'note', v)} onValue={v => updCustom('incOther', i.id, 'value', v)} onImpValue={v => updCustom('incOther', i.id, 'impValue', v)} onRemove={() => delCustom('incOther', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={formatCurrency} label={isEn ? "Total Other Sources" : "إجمالي المصادر المتفرقة"} val={otherIncTotal} impVal={impOtherIncTotal} />
            
            <div style={{ padding: '1rem', background: 'rgba(62,207,142,0.08)', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', borderTop: '2px solid rgba(62,207,142,0.3)' }}>
              <span style={{ color: 'var(--text-primary)' }}>{isEn ? 'Total Monthly Income' : 'إجمالي الدخل الكلي'}</span>
              <div style={{ display: 'flex', gap: '2rem' }}>
                <span style={{ color: 'var(--accent-save)', fontSize: '1.2rem' }}>{formatCurrency(totalIncome)}</span>
                <span style={{ color: 'var(--accent-protect)', fontSize: '1.2rem' }}>{formatCurrency(impTotalIncome)}</span>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* MONEY OUT */}
      <div>
        <div tabIndex={0} role="button" onClick={() => setOpenExp(!openExp)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: openExp ? 'var(--radius) var(--radius) 0 0' : 'var(--radius)', borderRight: isEn ? 'none' : '3px solid var(--danger)', borderLeft: isEn ? '3px solid var(--danger)' : 'none', cursor: 'pointer' }}>
          <div style={{ fontWeight: 'bold', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><Banknote size={20} /></span> <span style={{ fontSize: '1.2rem' }}>{isEn ? 'Cash Outflow — Monthly Expenses' : 'النقد الخارج — قائمة المصروفات الشاملة'}</span>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span style={{ transform: openExp ? 'rotate(180deg)' : 'rotate(0)' }}>▼</span>
          </div>
        </div>
        
        {openExp && (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderTop: 'none', borderRadius: '0 0 var(--radius) var(--radius)' }}>
            <ColumnHeaders isEn={isEn} />
            
            <GroupHeader isEn={isEn} title={isEn ? "Taxes & Deductions" : "الاستقطاعات الحكومية الإلزامية"} onAdd={() => addCustom('expTaxes')} />
            <Row {...rowProps} isExp label={isEn ? "Income Tax" : "استقطاعات عامة / ضرائب"} name="fedTax" val={expArgs.fedTax} impVal={impExpArgs.fedTax} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Social Security" : "التأمينات الاجتماعية (التقاعد)"} name="ssTax" val={expArgs.ssTax} impVal={impExpArgs.ssTax} onChange={hExp} onImpChange={hImpExp} />
            {custom.expTaxes.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expTaxes', i.id, 'label', v)} onNote={v => updCustom('expTaxes', i.id, 'note', v)} onValue={v => updCustom('expTaxes', i.id, 'value', v)} onImpValue={v => updCustom('expTaxes', i.id, 'impValue', v)} onRemove={() => delCustom('expTaxes', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={formatCurrency} isExp label={isEn ? "Total Taxes" : "إجمالي الاستقطاعات الحتمية"} val={taxTotal} impVal={impTaxTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Housing (Ideal < 28%)" : "السكن (يفضّل أن لا تتجاوز 28%)"} onAdd={() => addCustom('expHousing')} />
            <Row {...rowProps} isExp label={isEn ? "Rent" : "إيجار السكن"} name="rent" val={expArgs.rent} impVal={impExpArgs.rent} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Mortgage" : "قسط التمويل العقاري"} name="mortgage" val={expArgs.mortgage} impVal={impExpArgs.mortgage} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Utilities (Gas, Elec)" : "فواتير السكن (كهرباء وماء)"} name="utilities" val={expArgs.utilities} impVal={impExpArgs.utilities} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Water / Trash" : "مياه ونفايات"} name="water" val={expArgs.water} impVal={impExpArgs.water} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Cable / Internet" : "إنترنت السكن واشتراكات"} name="cable" val={expArgs.cable} impVal={impExpArgs.cable} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Home Insurance" : "تأمين المنزل"} name="homeIns" val={expArgs.homeIns} impVal={impExpArgs.homeIns} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Property Tax" : "ضريبة عقارية"} name="propTax" val={expArgs.propTax} impVal={impExpArgs.propTax} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Home Maintenance" : "صيانة المنزل والأثاث"} name="homeMaint" val={expArgs.homeMaint} impVal={impExpArgs.homeMaint} onChange={hExp} onImpChange={hImpExp} />
            {custom.expHousing.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expHousing', i.id, 'label', v)} onNote={v => updCustom('expHousing', i.id, 'note', v)} onValue={v => updCustom('expHousing', i.id, 'value', v)} onImpValue={v => updCustom('expHousing', i.id, 'impValue', v)} onRemove={() => delCustom('expHousing', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={formatCurrency} isExp warningThreshold={0.28} label={isEn ? "Total Housing" : "إجمالي منصرفات السكن"} val={housingTotal} impVal={impHousingTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Car & Transportation" : "السيارات والمواصلات"} onAdd={() => addCustom('expCar')} />
            <Row {...rowProps} isExp label={isEn ? "Car Payment" : "قسط السيارة الشهري"} name="carPmt" val={expArgs.carPmt} impVal={impExpArgs.carPmt} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Insurance & Maint." : "تأمين وصيانة السيارات"} name="carIns" val={expArgs.carIns} impVal={impExpArgs.carIns} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Gas" : "وقود السيارات (بنزين)"} name="gas" val={expArgs.gas} impVal={impExpArgs.gas} onChange={hExp} onImpChange={hImpExp} />
            {custom.expCar.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expCar', i.id, 'label', v)} onNote={v => updCustom('expCar', i.id, 'note', v)} onValue={v => updCustom('expCar', i.id, 'value', v)} onImpValue={v => updCustom('expCar', i.id, 'impValue', v)} onRemove={() => delCustom('expCar', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={formatCurrency} isExp label={isEn ? "Total Transportation" : "إجمالي المواصلات والسيارة"} val={carTotal} impVal={impCarTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Food & Drinks" : "الطعام والمأكولات"} onAdd={() => addCustom('expFood')} />
            <Row {...rowProps} isExp label={isEn ? "Groceries" : "أغراض الجمعية والبيت"} name="groceries" val={expArgs.groceries} impVal={impExpArgs.groceries} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Dining / Coffee" : "المطاعم والقهاوي"} name="dining" val={expArgs.dining} impVal={impExpArgs.dining} onChange={hExp} onImpChange={hImpExp} />
            {custom.expFood.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expFood', i.id, 'label', v)} onNote={v => updCustom('expFood', i.id, 'note', v)} onValue={v => updCustom('expFood', i.id, 'value', v)} onImpValue={v => updCustom('expFood', i.id, 'impValue', v)} onRemove={() => delCustom('expFood', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={formatCurrency} isExp label={isEn ? "Total Food" : "اجمالي الطعام والمأكولات"} val={foodTotal} impVal={impFoodTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Other Expense Categories" : "المصروفات الحياتية المتنوعة"} onAdd={() => addCustom('expOther')} />
            <Row {...rowProps} isExp label={isEn ? "Debt / Loans" : "بطاقات ائتمانية وأقساط"} name="otherLoans" val={expArgs.otherLoans} impVal={impExpArgs.otherLoans} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Kids & Childcare" : "مدارس، أطفال وعمالة"} name="daycare" val={expArgs.daycare} impVal={impExpArgs.daycare} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Telecom" : "هواتف واشتراكات إنترنت"} name="mobile" val={expArgs.mobile} impVal={impExpArgs.mobile} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Entertainment" : "ترفيه وسينما واشتراكات"} name="hobbies" val={expArgs.hobbies} impVal={impExpArgs.hobbies} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Shopping" : "التسوق والملابس والتجميل"} name="clothing" val={expArgs.clothing} impVal={impExpArgs.clothing} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Health & Medical" : "تأمين صحي / أدوية"} name="healthIns" val={expArgs.healthIns} impVal={impExpArgs.healthIns} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Gym & Fitness" : "النادي الصحي"} name="gym" val={expArgs.gym} impVal={impExpArgs.gym} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Internet" : "الإنترنت"} name="internet" val={expArgs.internet} impVal={impExpArgs.internet} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Streaming / Subscriptions" : "اشتراكات وتطبيقات (نتفليكس)"} name="streaming" val={expArgs.streaming} impVal={impExpArgs.streaming} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Other Costs" : "مصروفات متفرقة"} name="otherExp1" val={expArgs.otherExp1} impVal={impExpArgs.otherExp1} onChange={hExp} onImpChange={hImpExp} />
            {custom.expOther.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expOther', i.id, 'label', v)} onNote={v => updCustom('expOther', i.id, 'note', v)} onValue={v => updCustom('expOther', i.id, 'value', v)} onImpValue={v => updCustom('expOther', i.id, 'impValue', v)} onRemove={() => delCustom('expOther', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={formatCurrency} isExp label={isEn ? "Total Other" : "إجمالي المتنوعات"} val={otherExpTotal} impVal={impOtherExpTotal} />

            <div style={{ padding: '1rem', background: 'rgba(252,129,129,0.07)', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', borderTop: '2px solid rgba(252,129,129,0.3)' }}>
              <span style={{ color: 'var(--text-primary)' }}>{isEn ? 'Total Monthly Expenses' : 'إجمالي المصروفات الكلي'}</span>
              <div style={{ display: 'flex', gap: '2rem' }}>
                <span style={{ color: 'var(--danger)', fontSize: '1.2rem' }}>{formatCurrency(totalExpenses)}</span>
                <span style={{ color: 'var(--danger)', fontSize: '1.2rem' }}>{formatCurrency(impTotalExpenses)}</span>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* EXPENSE BAR CHARTS */}
      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-primary)' }}>
          {isEn ? 'Where is your money going?' : 'أين تذهب أموالك؟ (توزيع المصروفات كنسبة من الدخل)'}
        </h3>
        
        {/* FLUTTER_COMMENT: SIDE_BY_SIDE_CHARTS 
            "استخدم Row يحتوي على اثنين من الـ BarChart. العمود الأول يقرأ بيانات current_income_statement والعمود الثاني يقرأ improved_income_statement. تأكد من توحيد مقياس الرسم (Y-axis) لتكون المقارنة عادلة."
        */}
        {/* FLUTTER_COMMENT: DYNAMIC_ICON_LABELS 
            "بدلاً من الأسماء فقط، أضف الأيقونات المناسبة (Icons) فوق كل عمود في الرسم البياني لتطابق هوية ملف الإكسل."
        */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', flexWrap: 'wrap' }}>
          {[
            { icon: <Home size={28} />, label: isEn ? 'Housing' : 'السكن', benchmark: 28, cur: totalIncome > 0 ? ((housingTotal - cSum('expHousing')) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((impHousingTotal - cImpSum('expHousing')) / impTotalIncome) * 100 : 0 },
            { icon: <Car size={28} />, label: isEn ? 'Transport' : 'السيارة', benchmark: 15, cur: totalIncome > 0 ? ((carTotal - cSum('expCar')) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((impCarTotal - cImpSum('expCar')) / impTotalIncome) * 100 : 0 },
            { icon: <Utensils size={28} />, label: isEn ? 'Food' : 'الطعام', benchmark: 15, cur: totalIncome > 0 ? ((foodTotal - cSum('expFood')) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((impFoodTotal - cImpSum('expFood')) / impTotalIncome) * 100 : 0 },
            { icon: <CreditCard size={28} />, label: isEn ? 'Debt' : 'الديون', benchmark: 15, cur: totalIncome > 0 ? (debtTotal / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? (impDebtTotal / impTotalIncome) * 100 : 0 },
            { icon: <Smartphone size={28} />, label: isEn ? 'Other' : 'أخرى', cur: totalIncome > 0 ? ((otherExpTotal - cSum('expOther')) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((impOtherExpTotal - cImpSum('expOther')) / impTotalIncome) * 100 : 0 },
            ...custom.expHousing.map(i => ({ icon: <Home size={28} color="var(--accent-gold)" />, label: i.label || (isEn ? 'Extra' : 'إضافي'), cur: totalIncome > 0 ? ((Number(i.value)||0) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((Number(i.impValue)||0) / impTotalIncome) * 100 : 0 })),
            ...custom.expCar.map(i => ({ icon: <Car size={28} color="var(--accent-gold)" />, label: i.label || (isEn ? 'Extra' : 'إضافي'), cur: totalIncome > 0 ? ((Number(i.value)||0) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((Number(i.impValue)||0) / impTotalIncome) * 100 : 0 })),
            ...custom.expFood.map(i => ({ icon: <Utensils size={28} color="var(--accent-gold)" />, label: i.label || (isEn ? 'Extra' : 'إضافي'), cur: totalIncome > 0 ? ((Number(i.value)||0) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((Number(i.impValue)||0) / impTotalIncome) * 100 : 0 })),
            ...custom.expOther.map(i => ({ icon: <Sparkles size={28} color="var(--accent-gold)" />, label: i.label || (isEn ? 'Extra' : 'إضافي'), cur: totalIncome > 0 ? ((Number(i.value)||0) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((Number(i.impValue)||0) / impTotalIncome) * 100 : 0 }))
          ].map((cat, idx) => (
            <Tippy 
              key={idx}
              content={
                <div style={{ textAlign: isEn ? 'left' : 'right', fontSize: '0.85rem' }}>
                  <div>{isEn ? `You currently spend ${cat.cur.toFixed(1)}% of income on this.` : `أنت تصرف حالياً ${cat.cur.toFixed(1)}% من دخلك على هذا البند.`}</div>
                  {cat.benchmark && <div style={{ opacity: 0.8, marginTop: '4px' }}>{isEn ? `Global benchmarks suggest <${cat.benchmark}%` : `المعايير العالمية تنصح بأقل من ${cat.benchmark}%`}</div>}
                </div>
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', width: '70px', cursor: 'help' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '36px' }}>{cat.icon}</div>
                <div style={{ display: 'flex', gap: '4px', height: '120px', alignItems: 'flex-end', width: '100%', justifyContent: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '4px', padding: '0 4px' }}>
                   <div style={{ width: '20px', height: `${Math.min(100, cat.cur)}%`, background: 'var(--text-muted)', borderRadius: '4px 4px 0 0', position: 'relative', minHeight: '4px' }} title={isEn ? 'Current' : 'الحالي'}>
                      <span style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{cat.cur.toFixed(0)}%</span>
                   </div>
                   <div style={{ width: '20px', height: `${Math.min(100, cat.imp)}%`, background: 'var(--accent-green)', borderRadius: '4px 4px 0 0', position: 'relative', minHeight: '4px' }} title={isEn ? 'Improved' : 'المحسن'}>
                      <span style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', fontSize: '0.7rem', color: 'var(--accent-green)', fontWeight: 'bold' }}>{cat.imp.toFixed(0)}%</span>
                   </div>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center', fontWeight: 'bold' }}>{cat.label}</div>
              </div>
            </Tippy>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '2rem', fontSize: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ width: '12px', height: '12px', background: 'var(--text-muted)', borderRadius: '2px' }}></span>
            <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Current %' : 'الوضع الحالي'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ width: '12px', height: '12px', background: 'var(--accent-green)', borderRadius: '2px' }}></span>
            <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Target %' : 'الوضع المحسن'}</span>
          </div>
        </div>
      </div>

      {/* ANNUAL SAVING CAPACITY */}
      {monthlyDifference > 0 && (
        <Tippy content={<div style={{ textAlign: isEn ? 'left' : 'right', fontSize: '0.85rem' }}>{isEn ? `Based on your ${formatCurrency(monthlyDifference)} ${currency} monthly surplus, you could accumulate ${formatCurrency(futureWin)} ${currency} in 5 years at a 5% annual return.` : `بناءً على وفرتك الشهرية البالغة ${formatCurrency(monthlyDifference)} ${currency}، يمكنك تجميع ${formatCurrency(futureWin)} ${currency} خلال 5 سنوات بعائد سنوي 5%.`}</div>}>
          <div className="glass-panel" style={{ padding: '2rem', background: 'linear-gradient(135deg, rgba(62,207,142,0.1) 0%, rgba(62,207,142,0.2) 100%)', border: '1px solid rgba(62,207,142,0.4)', borderRadius: 'var(--radius-lg)', textAlign: 'center', boxShadow: '0 10px 25px -5px rgba(62,207,142,0.1)', cursor: 'help' }}>
            <h2 style={{ fontSize: '1.8rem', color: 'var(--accent-save)', marginBottom: '0.5rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>{isEn ? "Annual Saving Capacity" : "القدرة السنوية على الادخار"} <PartyPopper size={24} /></span>
            </h2>
            <p style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1rem', lineHeight: '1.5' }}>
              {isEn ? (
                <>By hitting your targets, you will save an extra <strong style={{ color: 'var(--accent-protect)', fontSize: '1.4rem' }}>{formatCurrency(futureWin)} {currency}</strong> over the next 5 years!</>
              ) : (
                <>إذا التزمت بأرقامك المستهدفة، ستوفر مبلغاً إضافياً قدره <strong style={{ color: 'var(--accent-protect)', fontSize: '1.4rem' }}>{formatCurrency(futureWin)} {currency}</strong> خلال 5 سنوات!</>
              )}
            </p>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', opacity: 0.8 }}>
              {isEn ? `*Assumes a ${investReturnRaw}% annual compounding return.` : `*يتضمن افتراض عوائد استثمارية مركبة بنسبة ${investReturnRaw}% سنوياً.`}
            </div>
          </div>
        </Tippy>
      )}

      {/* Retirement Multiplier Tip */}
      <Tippy content={<div style={{ textAlign: isEn ? 'left' : 'right', fontSize: '0.85rem' }}>{isEn ? "Based on Compound Interest; every 1 KWD saved today is an investment in your future purchasing power." : "بناءً على الفائدة المركبة؛ كل دينار تدخره اليوم هو استثمار في قوتك الشرائية المستقبلية."}</div>}>
        <div className="glass-panel" style={{ marginTop: '-1rem', background: 'rgba(66,153,225,0.05)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px dashed rgba(66,153,225,0.4)', textAlign: 'center', cursor: 'help' }}>
          <div style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Sparkles size={20} /> <strong>{isEn ? 'Future Value Tip' : 'تنبيه الهدف (عداد التغيير)'}</strong></div>
          <div style={{ fontSize: '1.05rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
            {isEn 
              ? <>Every <strong style={{ color: 'var(--accent-protect)' }}>1 {currency}</strong> you save in the blue column today will grow to roughly <strong style={{ color: 'var(--accent-protect)' }}>{retireMultiplier} {currency}</strong> by your retirement in {yearsToRetire} years!</> 
              : <>كل <strong style={{ color: 'var(--accent-protect)' }}>1 {currency}</strong> توفره في القائمة الزرقاء اليوم، سيصبح تقريباً <strong style={{ color: 'var(--accent-protect)' }}>{retireMultiplier} {currency}</strong> بفضل العوائد المتراكمة عند تقاعدك (بعد {yearsToRetire} سنة)!</>}
          </div>
        </div>
      </Tippy>

      {/* FINANCIAL HEALTH KPIs */}
      <div className="animate-fade-in-up" style={{ marginTop: '3rem' }}>
        <h3 style={{ fontSize: '1.6rem', color: 'var(--text-primary)', marginBottom: '1.5rem', textAlign: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Sparkles size={16} /> {isEn ? 'Your Financial Results (Auto-Updating)' : 'نتائجك المالية (تتحدث تلقائياً)'} <Sparkles size={16} /></span>
        </h3>
        {/* FLUTTER_COMMENT: RATIO_INPUT_SYNC 
            "الخانات البيضاء في الإكسل (Your Calculation) يجب أن تكون في الموقع حقولاً تُحسب تلقائياً (Auto-calculated) بمجرد إدخال الأرقام."
        */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
          
          {/* 1. Savings Rate */}
          {/* FLUTTER: SAVINGS_RATE_LOGIC */}
          <Tippy content={<div style={{ textAlign: isEn ? 'left' : 'right', fontSize: '0.85rem' }}>{isEn ? "The difference between Inflow & Outflow. Standard: Aim for at least 20%." : "الفرق بين الدخل والمصروفات. المعيار: استهدف 20% على الأقل."}</div>}>
            <div className="glass-panel" style={{ padding: '1.5rem', borderTop: '4px solid var(--accent-save)', cursor: 'help' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>{isEn ? 'Savings Rate' : 'مؤشر الادخار'}</span>
                <div style={{ textAlign: isEn ? 'right' : 'left' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.4rem', color: gaugeColor }}>{savingsRate.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Current)' : '(حالي)'}</span></div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: impGaugeColor }}>{impSavingsRate.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Target)' : '(مستهدف)'}</span></div>
                </div>
              </div>
              {/* Current Bar */}
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', marginBottom: '8px' }} title={isEn ? 'Current' : 'الحالي'}>
                <div style={{ height: '100%', width: `${gaugePct}%`, background: gaugeColor, transition: 'width 0.8s ease' }}></div>
              </div>
              {/* Improved Bar */}
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden' }} title={isEn ? 'Target' : 'الهدف'}>
                <div style={{ height: '100%', width: `${impGaugePct}%`, background: impGaugeColor, opacity: 0.8, border: '1px dashed rgba(255,255,255,0.5)', transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {gaugeMsg}
              </div>
            </div>
          </Tippy>

          {/* 2. Housing Ratio */}
          {/* FLUTTER: HOUSING_KPI_ALERT */}
          <Tippy content={<div style={{ textAlign: isEn ? 'left' : 'right', fontSize: '0.85rem' }}>{isEn ? "Includes Rent/Mortgage + Utilities. Standard: Keep under 30% to avoid financial strain." : "يشمل الإيجار/التمويل والفواتير. المعيار: أقل من 30% لتجنب الضغط المالي."}</div>}>
            <div className="glass-panel" style={{ padding: '1.5rem', borderTop: `4px solid ${housingColor}`, cursor: 'help' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>{isEn ? 'Housing Ratio (<28%)' : 'مؤشر السكن (<28%)'}</span>
                <div style={{ textAlign: isEn ? 'right' : 'left' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.4rem', color: housingColor }}>{housingRatio.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Current)' : '(حالي)'}</span></div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: impHousingColor }}>{impHousingRatio.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Target)' : '(مستهدف)'}</span></div>
                </div>
              </div>
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', marginBottom: '8px' }} title={isEn ? 'Current' : 'الحالي'}>
                <div style={{ height: '100%', width: `${Math.min(100, housingRatio)}%`, background: housingColor, transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden' }} title={isEn ? 'Target' : 'الهدف'}>
                <div style={{ height: '100%', width: `${Math.min(100, impHousingRatio)}%`, background: impHousingColor, opacity: 0.8, border: '1px dashed rgba(255,255,255,0.5)', transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: housingRatio > 28 ? 'var(--danger)' : 'var(--text-muted)' }}>
                {housingRatio > 28 ? (isEn ? 'Warning: Exceeds 28% of income' : 'تنبيه: السكن يتجاوز 28% من الدخل') : (isEn ? 'Within healthy limits' : 'ضمن الحدود الصحية')}
              </div>
            </div>
          </Tippy>

          {/* 3. Debt Ratio */}
          {/* FLUTTER: DEBT_WARNING_WIDGET */}
          <Tippy content={<div style={{ textAlign: isEn ? 'left' : 'right', fontSize: '0.85rem' }}>{isEn ? "Monthly installments vs. Gross income. Standard: 36% is safe; 40%+ is the danger zone." : "الأقساط الشهرية مقابل الدخل. المعيار: 36% آمن، وأكثر من 40% يعتبر منطقة خطر."}</div>}>
            <div className="glass-panel" style={{ padding: '1.5rem', borderTop: `4px solid ${debtColor}`, cursor: 'help' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>{isEn ? 'Debt Ratio (<15%)' : 'مؤشر الديون (<15%)'}</span>
                <div style={{ textAlign: isEn ? 'right' : 'left' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.4rem', color: debtColor }}>{debtRatio.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Current)' : '(حالي)'}</span></div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: impDebtColor }}>{impDebtRatio.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Target)' : '(مستهدف)'}</span></div>
                </div>
              </div>
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', marginBottom: '8px' }} title={isEn ? 'Current' : 'الحالي'}>
                <div style={{ height: '100%', width: `${Math.min(100, debtRatio)}%`, background: debtColor, transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden' }} title={isEn ? 'Target' : 'الهدف'}>
                <div style={{ height: '100%', width: `${Math.min(100, impDebtRatio)}%`, background: impDebtColor, opacity: 0.8, border: '1px dashed rgba(255,255,255,0.5)', transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {debtRatio <= 15 ? (isEn ? 'Debt is under control' : 'الديون تحت السيطرة') : ''}
              </div>
              
              {debtRatio > 15 && (
                <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(252,129,129,0.1)', border: '1px dashed var(--danger)', borderRadius: '8px', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                  <span style={{ display: 'flex', alignItems: 'center' }}><AlertTriangle size={20} /></span>
                  <span style={{ color: 'var(--danger)', fontSize: '0.85rem', fontWeight: 'bold', lineHeight: 1.4 }}>
                    {isEn ? 'High debt load! Consider paying off loans.' : 'تنبيه: عبء الديون مرتفع جداً! يرجى مراجعة التزاماتك لخفضها.'}
                  </span>
                </div>
              )}
            </div>
          </Tippy>

        </div>
      </div>

      {/* Smart Action Call */}
      <Tippy content={<div style={{ textAlign: isEn ? 'left' : 'right', fontSize: '0.85rem' }}>{isEn ? `Calculated via (Income - Essentials). Reducing luxury spend by 10% increases this to ${formatCurrency(totalSavings + (otherExpTotal * 0.10))} ${currency}.` : `محسوبة عبر (الدخل - الأساسيات). تقليل الصرف الكمالي بـ 10% يرفع الادخار إلى ${formatCurrency(totalSavings + (otherExpTotal * 0.10))} ${currency}.`}</div>}>
        <div className="glass-panel" style={{ padding: '1.5rem', marginTop: '2rem', border: '1px dashed var(--accent-save)', borderRadius: 'var(--radius)', textAlign: 'center', cursor: 'help', background: 'rgba(62,207,142,0.02)' }}>
          <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>
            {isEn ? 'Smart Action Call' : 'التوجيه الذكي'}
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>
            {isEn ? `You have ${formatCurrency(totalSavings)} ${currency} of free cash flow. Prioritize an emergency fund first!` : `لديك ${formatCurrency(totalSavings)} ${currency} كتدفق نقدي حر. أعطِ الأولوية لصندوق الطوارئ أولاً!`}
          </div>
        </div>
      </Tippy>

      {/* Manual Save Footer */}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '1.5rem', gap: '1.5rem', flexWrap: 'wrap' }}>
         <div style={{ color: 'var(--accent-green)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
           <Check size={18} /> {isEn ? 'Changes auto-saved' : 'يتم حفظ بياناتك تلقائياً'}
         </div>
         <button className="btn btn-secondary" style={{ padding: '0.6rem 2rem', fontSize: '1rem', border: '1px solid var(--danger)', color: 'var(--danger)', background: 'transparent' }} onClick={handleClear}>
           <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Trash2 size={16} /> {isEn ? 'Clear All' : 'مسح الأرقام'}</span>
         </button>
      </div>

    </div>
  );
}
