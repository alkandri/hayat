import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { getSavingsRate, formatCurrency, calculateIncomeStatementTotals, getExpFieldVal, getIncFieldVal } from '@/shared/lib/utils/financeMath';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';
import { ArrowRight, ArrowLeft, AlertTriangle, X, MessageCircle, Wallet, Banknote, Home, Car, Utensils, CreditCard, Smartphone, CheckCircle, Trash2, TrendingUp, TrendingDown, Star, Sparkles, PartyPopper, Check, Save } from 'lucide-react';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { KpiCardGrid } from '@/components/KpiCardGrid';

const Row = ({ label, name, currentName, targetName, val, impVal, onChange, onImpChange, totalIncome, impTotalIncome, isEn, isExp, placeholder = "0", explicitZeros }) => {
  const baseName = String(name || currentName || targetName || '').replace(/_target$|_current$/, '');
  const curFieldName = currentName || `${baseName}_current`;
  const tgtFieldName = targetName || `${baseName}_target`;
  const v = Number(val) || 0;
  const iv = Number(impVal) || 0;
  const showCurZero = Boolean(explicitZeros?.[curFieldName]);
  const showImpZero = Boolean(explicitZeros?.[tgtFieldName]);
  const pct = totalIncome > 0 ? ((v / totalIncome) * 100).toFixed(1) : '-';
  const impPct = impTotalIncome > 0 ? ((iv / impTotalIncome) * 100).toFixed(1) : '-';
  
  const isImproved = isExp ? (iv > 0 && iv < v) : (iv > v);
  const arrowColor = isImproved ? (isExp ? 'var(--accent-save)' : 'var(--accent-protect)') : 'var(--border)';
  const arrowScale = isImproved ? 'scale(1.2)' : 'scale(1)';
  const arrowOpacity = isImproved ? 1 : 0.3;
  
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 45px 24px 90px 45px', gap: '8px', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
      <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 'bold', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</div>
      <FinancialNumberInput min={0} max={9999999} id={curFieldName} name={curFieldName} aria-label={`${label} (${isEn ? 'Current' : 'الحالية'})`} value={v === 0 && !showCurZero ? '' : v} onChange={e => onChange({ target: { name: curFieldName, value: e.target.value } })} style={{ width: '100%', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'rgba(236,201,75,0.1)', border: '1px solid rgba(236,201,75,0.4)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} placeholder={placeholder} />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pct !== '-' ? `${pct}%` : '-'}</div>
      
      <div style={{ textAlign: 'center', color: arrowColor, transform: arrowScale, opacity: arrowOpacity, transition: 'all 0.3s ease' }}>
        {isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
      </div>
      
      <FinancialNumberInput min={0} max={9999999} id={tgtFieldName} name={tgtFieldName} aria-label={`${label} (${isEn ? 'Target' : 'المستهدفة'})`} value={iv === 0 && !showImpZero ? '' : iv} onChange={e => onImpChange({ target: { name: tgtFieldName, value: e.target.value } })} style={{ width: '100%', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'rgba(66,153,225,0.1)', border: '1px solid rgba(66,153,225,0.4)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} placeholder={placeholder} />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{impPct !== '-' ? `${impPct}%` : '-'}</div>
    </div>
  );
};

const Subtotal = ({ label, val, impVal, isExp = false, totalIncome, impTotalIncome, isEn, formatCurrency, warningThreshold = null }) => {
  const pctRaw = totalIncome > 0 ? (val / totalIncome) : 0;
  const pct = totalIncome > 0 ? (pctRaw * 100).toFixed(1) : '-';
  const isWarning = warningThreshold && pctRaw > warningThreshold;

  const impPctRaw = impTotalIncome > 0 ? (impVal / impTotalIncome) : 0;
  const impPct = impTotalIncome > 0 ? (impPctRaw * 100).toFixed(1) : '-';
  const isImpWarning = warningThreshold && impPctRaw > warningThreshold;

  const isImproved = isExp ? (impVal > 0 && impVal < val) : (impVal > val);
  const arrowColor = isImproved ? (isExp ? 'var(--accent-save)' : 'var(--accent-protect)') : 'var(--border)';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 45px 24px 90px 45px', gap: '8px', alignItems: 'center', padding: '10px 16px', background: isWarning ? 'rgba(252,129,129,0.15)' : (isExp ? 'rgba(252,129,129,0.05)' : 'rgba(62,207,142,0.05)'), borderTop: `1px solid ${isWarning ? 'var(--danger)' : (isExp ? 'rgba(252,129,129,0.2)' : 'rgba(62,207,142,0.2)')}` }}>
      <div style={{ fontSize: '0.85rem', color: isWarning ? 'var(--danger)' : 'var(--text-primary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label} {isWarning && <AlertTriangle size={14} />}</div>
      
      <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: isWarning ? 'var(--danger)' : (isExp ? 'var(--danger)' : 'var(--accent-save)'), textAlign: isEn ? 'left' : 'right', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={formatCurrency(val, '')}>{formatCurrency(val, '')}</div>
      <div style={{ fontSize: '0.7rem', fontWeight: 'bold', color: isWarning ? 'var(--danger)' : (isExp ? 'var(--danger)' : 'var(--accent-save)'), textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pct !== '-' ? `${pct}%` : '-'}</div>

      <div style={{ textAlign: 'center', color: arrowColor, opacity: isImproved ? 1 : 0.3, transform: isImproved ? 'scale(1.2)' : 'scale(1)' }}>
        {isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
      </div>

      <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: isImpWarning ? 'var(--danger)' : (isExp ? 'var(--danger)' : 'var(--accent-protect)'), textAlign: isEn ? 'left' : 'right', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={formatCurrency(impVal, '')}>{formatCurrency(impVal, '')}</div>
      <div style={{ fontSize: '0.7rem', fontWeight: 'bold', color: isImpWarning ? 'var(--danger)' : (isExp ? 'var(--danger)' : 'var(--accent-protect)'), textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{impPct !== '-' ? `${impPct}%` : '-'}</div>
    </div>
  );
};

const GroupHeader = ({ title, onAdd, isEn }) => (
  <div style={{ padding: '10px 16px', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', fontWeight: 'bold', background: 'var(--glass-bg)', borderBottom: '1px solid var(--border)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <span>{title}</span>
    {onAdd && (
      <button aria-label={isEn ? 'Add row' : 'إضافة بند'} onClick={onAdd} title={isEn ? 'Add row' : 'إضافة بند'} style={{ background: 'rgba(99,179,237,0.15)', border: '1px solid rgba(99,179,237,0.4)', borderRadius: '50%', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', cursor: 'pointer', color: 'var(--accent-protect)', fontSize: '1.2rem', lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>+</button>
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

const CustomRow = ({ item, onLabel, onNote, onValue, onImpValue, onRemove, totalIncome, impTotalIncome, isEn, isExp, explicitZeros }) => {
  const v = Number(item.value) || 0;
  const iv = Number(item.impValue) || 0;
  const showCurZero = Boolean(explicitZeros?.[`custom_${item.id}_current`]);
  const showImpZero = Boolean(explicitZeros?.[`custom_${item.id}_target`]);
  const pct = totalIncome > 0 ? ((v / totalIncome) * 100).toFixed(1) : '-';
  const impPct = impTotalIncome > 0 ? ((iv / impTotalIncome) * 100).toFixed(1) : '-';
  
  const isImproved = isExp ? (iv > 0 && iv < v) : (iv > v);
  const arrowColor = isImproved ? (isExp ? 'var(--accent-save)' : 'var(--accent-protect)') : 'var(--border)';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.2fr) 90px 45px 24px 90px 45px 44px', gap: '6px', alignItems: 'center', padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'rgba(99,179,237,0.03)' }}>
      <input id={`custom_${item.id}_label`} name={`custom_${item.id}_label`} aria-label={isEn ? "Custom Category Name" : "اسم البند المخصص"} value={item.label} onChange={e => onLabel(e.target.value)} placeholder={isEn ? 'Name…' : 'اسم البند…'} style={{ background: 'transparent', border: 'none', borderBottom: '1px dashed var(--border)', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', padding: '2px 4px', textAlign: isEn ? 'left' : 'right', width: '100%', minWidth: 0, textOverflow: 'ellipsis', overflow: 'hidden' }} />
      <input id={`custom_${item.id}_note`} name={`custom_${item.id}_note`} aria-label={isEn ? "Why reduce this? Note" : "سبب تقليل المصروف؟ أو ملاحظة"} title={isEn ? "Why reduce this? Note" : "سبب تقليل المصروف؟ أو ملاحظة"} value={item.note || ''} onChange={e => onNote && onNote(e.target.value)} placeholder={isEn ? 'Why reduce this? Note...' : 'سبب تقليل المصروف؟ أو ملاحظة...'} style={{ background: 'transparent', border: 'none', borderBottom: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-secondary)', fontSize: '0.8rem', outline: 'none', padding: '2px 4px', textAlign: isEn ? 'left' : 'right', width: '100%', minWidth: 0, textOverflow: 'ellipsis', overflow: 'hidden' }} />
      <FinancialNumberInput min={0} max={9999999} id={`custom_${item.id}_current`} name={`custom_${item.id}_current`} value={v === 0 && !showCurZero ? '' : v} onChange={e => onValue(e.target.value)} placeholder="0" style={{ width: '100%', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'rgba(236,201,75,0.1)', border: '1px solid rgba(236,201,75,0.4)', borderRadius: 'var(--radius-sm)', padding: '6px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pct !== '-' ? `${pct}%` : '-'}</div>

      <div style={{ textAlign: 'center', color: arrowColor, opacity: isImproved ? 1 : 0.3, transform: isImproved ? 'scale(1.2)' : 'scale(1)' }}>
        {isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
      </div>

      <FinancialNumberInput min={0} max={9999999} id={`custom_${item.id}_target`} name={`custom_${item.id}_target`} value={iv === 0 && !showImpZero ? '' : iv} onChange={e => onImpValue(e.target.value)} placeholder="0" style={{ width: '100%', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'rgba(66,153,225,0.1)', border: '1px solid rgba(66,153,225,0.4)', borderRadius: 'var(--radius-sm)', padding: '6px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} />
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{impPct !== '-' ? `${impPct}%` : '-'}</div>
      
      <button aria-label={isEn ? 'Delete row' : 'حذف البند'} onClick={onRemove} title={isEn ? 'Delete row' : 'حذف البند'} style={{ background: 'rgba(252,129,129,0.1)', border: '1px solid rgba(252,129,129,0.3)', borderRadius: '6px', cursor: 'pointer', color: 'var(--danger)', fontSize: '0.8rem', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={14} /></button>
    </div>
  );
};

const EMPTY_CUSTOM = { incJob: [], incOther: [], expTaxes: [], expHousing: [], expCar: [], expFood: [], expOther: [] };

export default function IncomeStatement() {
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const { financialData, updateExerciseData, updateExerciseDataSync, isDataLoading, syncStatus } = useFinanceData();
  const storeDebts = useFinanceStore(state => state.debts);
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';
  const currency = financialData?.settings?.currencySymbol || '';
  const activeUserKey = currentUser?.id || currentUser?.name || '';

  const dataEn = financialData?.incomeStatement || {};
  const data = {
    income: dataEn.income || {},
    expenses: dataEn.expenses || {},
    improvedIncome: dataEn.improvedIncome || dataEn.income || {},
    improvedExpenses: dataEn.improvedExpenses || dataEn.expenses || {}
  };

  const [incArgs, setIncArgs] = useState(data.income);
  const [expArgs, setExpArgs] = useState(data.expenses);
  const [impIncArgs, setImpIncArgs] = useState(data.improvedIncome);
  const [impExpArgs, setImpExpArgs] = useState(data.improvedExpenses);
  
  const [custom, setCustom] = useState(dataEn.custom || EMPTY_CUSTOM);
  const [explicitZeros, setExplicitZeros] = useState(dataEn.explicitZeros || {});
  const [openInc, setOpenInc] = useState(true);
  const [openExp, setOpenExp] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const hasUserEditedRef = useRef(false);
  const ownerKeyRef = useRef(activeUserKey);

  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      ownerKeyRef.current = activeUserKey;
      hasUserEditedRef.current = false;
    }
    if (isDataLoading) return;
    if (hasUserEditedRef.current) return;

    const dataEn = financialData?.incomeStatement || {};
    const sanitizeNonNegativeMap = (obj = {}) => {
      if (!obj || typeof obj !== 'object') return {};
      const out = {};
      Object.entries(obj).forEach(([k, v]) => {
        const n = Number(v);
        out[k] = Number.isFinite(n) && n > 0 ? Math.min(9999999, n) : 0;
      });
      return out;
    };
    const normalizeExpenseKeys = (obj = {}) => {
      if (!obj) return {};
      const normalized = { ...obj };
      if ((normalized.medical || normalized.healthInsurance || normalized.pharmacy || normalized.health) && !normalized.healthIns) {
        normalized.healthIns = normalized.healthIns || normalized.medical || normalized.healthInsurance || normalized.pharmacy || normalized.health || 0;
      }
      if (normalized.water && !normalized.utilities) {
        normalized.utilities = normalized.water;
      }
      if ((normalized.internet || normalized.streaming) && !normalized.cable) {
        normalized.cable = (Number(normalized.internet) || 0) + (Number(normalized.streaming) || 0);
      }
      delete normalized.medical;
      delete normalized.healthInsurance;
      delete normalized.pharmacy;
      delete normalized.health;
      delete normalized.water;
      delete normalized.internet;
      delete normalized.streaming;
      return sanitizeNonNegativeMap(normalized);
    };
    setIncArgs(sanitizeNonNegativeMap(dataEn.income || {}));
    setExpArgs(normalizeExpenseKeys(dataEn.expenses || {}));
    setImpIncArgs(sanitizeNonNegativeMap(dataEn.improvedIncome || dataEn.income || {}));
    setImpExpArgs(normalizeExpenseKeys(dataEn.improvedExpenses || dataEn.expenses || {}));
    setCustom(dataEn.custom || EMPTY_CUSTOM);
    setExplicitZeros(dataEn.explicitZeros || {});
    setIsInitialized(true);
  }, [isDataLoading, financialData, activeUserKey]);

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
  const addCustom = (sec) => { hasUserEditedRef.current = true; setCustom(prev => ({ ...prev, [sec]: [...prev[sec], { id: Date.now(), label: '', note: '', value: 0, impValue: 0 }] })); };
  const updCustom = (sec, id, field, val) => {
    hasUserEditedRef.current = true;
    if (field === 'value') updateZeroFlag(`custom_${id}_current`, val);
    else if (field === 'impValue') updateZeroFlag(`custom_${id}_target`, val);
    setCustom(prev => ({ ...prev, [sec]: prev[sec].map(i => i.id === id ? { ...i, [field]: (field === 'value' || field === 'impValue') ? Math.min(9999999, Math.max(0, Number(val) || 0)) : val } : i) }));
  };
  const delCustom = (sec, id) => {
    hasUserEditedRef.current = true;
    setExplicitZeros(prev => {
      const next = { ...prev };
      delete next[`custom_${id}_current`];
      delete next[`custom_${id}_target`];
      return next;
    });
    setCustom(prev => ({ ...prev, [sec]: prev[sec].filter(i => i.id !== id) }));
  };
  
  const cSum = (sec) => custom[sec].reduce((s, i) => s + Math.max(0, Number(i.value) || 0), 0);
  const cImpSum = (sec) => custom[sec].reduce((s, i) => s + Math.max(0, Number(i.impValue) || 0), 0);

  const cleanFieldName = (rawName) => {
    if (!rawName) return '';
    let cleaned = String(rawName).replace(/_target$|_current$/, '');
    if (cleaned === 'medical' || cleaned === 'healthInsurance' || cleaned === 'pharmacy' || cleaned === 'health') {
      cleaned = 'healthIns';
    }
    return cleaned;
  };

  const getExpVal = (obj, key, aliases = []) => getExpFieldVal(obj, key, aliases);

  const getIncVal = (obj, key) => getIncFieldVal(obj, key);

  const getExpensesTotals = (expensesData, isImproved = false) => {
    return calculateIncomeStatementTotals(
      isImproved ? impIncArgs : incArgs,
      expensesData,
      custom,
      isImproved
    );
  };

  // Totals - Current
  const currentExp = getExpensesTotals(expArgs, false);
  const jobTotal = currentExp.jobTotal;
  const otherIncTotal = currentExp.otherIncTotal;
  const totalIncome = currentExp.totalIncome;
  const housingTotal = currentExp.housing;
  const carTotal     = currentExp.car;
  const foodTotal    = currentExp.food;
  const otherExpTotal = currentExp.other;
  const totalExpenses = currentExp.total;
  const totalSavings = currentExp.totalSavings;
  const savingsRate  = getSavingsRate(totalIncome, totalExpenses);
  
  const housingRatio = totalIncome > 0 ? (housingTotal / totalIncome) * 100 : 0;
  const activeDebts = (storeDebts || []).filter(d => !d.isExample);
  const ddCleared = Boolean(financialData?.debtDestroyer?.cleared);
  const isDebtEdited = Boolean(financialData?.debtDestroyer?.userEdited || ddCleared);
  const isIncomeEdited = Boolean(hasUserEditedRef.current || financialData?.incomeStatement?.userEdited || financialData?.incomeStatement?.cleared);
  const fallbackDdDebts = (financialData?.debtDestroyer?.debts || []).filter(d => !d.isExample);
  const effectiveDebtsForMin = ddCleared
    ? (activeDebts.length > 0 ? activeDebts : [])
    : (activeDebts.length > 0 && (!isIncomeEdited || isDebtEdited)
        ? activeDebts
        : (isIncomeEdited && !isDebtEdited ? [] : fallbackDdDebts));
  const ddMinPayments = effectiveDebtsForMin.reduce((s, d) => s + (Number(d.minPayment) || 0), 0);
  const explicitDebt = getExpVal(expArgs, 'mortgage') + getExpVal(expArgs, 'otherLoans') + getExpVal(expArgs, 'carPmt') + getExpVal(expArgs, 'studentLoans') + getExpVal(expArgs, 'ccInterest') + getExpVal(expArgs, 'otherDebt');
  const debtTotal = Math.max(explicitDebt, ddMinPayments);
  const debtRatio = totalIncome > 0 ? (debtTotal / totalIncome) * 100 : 0;

  // Totals - Improved
  const improvedExp = getExpensesTotals(impExpArgs, true);
  const impJobTotal = improvedExp.jobTotal;
  const impOtherIncTotal = improvedExp.otherIncTotal;
  const impTotalIncome = improvedExp.totalIncome;
  const impHousingTotal = improvedExp.housing;
  const impCarTotal     = improvedExp.car;
  const impFoodTotal    = improvedExp.food;
  const impOtherExpTotal = improvedExp.other;
  const impTotalExpenses = improvedExp.total;
  const impTotalSavings = improvedExp.totalSavings;
  const impSavingsRate  = getSavingsRate(impTotalIncome, impTotalExpenses);
  const impExplicitDebt = getExpVal(impExpArgs, 'mortgage') + getExpVal(impExpArgs, 'otherLoans') + getExpVal(impExpArgs, 'carPmt') + getExpVal(impExpArgs, 'studentLoans') + getExpVal(impExpArgs, 'ccInterest') + getExpVal(impExpArgs, 'otherDebt');
  const impDebtTotal = Math.max(impExplicitDebt, ddMinPayments);

  const totalInc = totalIncome;
  const totalExp = totalExpenses;
  const impTotalInc = impTotalIncome;
  const impTotalExp = impTotalExpenses;

  const stateRef = useRef({ incArgs, expArgs, impIncArgs, impExpArgs, custom, explicitZeros, impTotalInc, impTotalExp, totalInc, totalExp });
  useEffect(() => {
    stateRef.current = { incArgs, expArgs, impIncArgs, impExpArgs, custom, explicitZeros, impTotalInc, impTotalExp, totalInc, totalExp };
  }, [incArgs, expArgs, impIncArgs, impExpArgs, custom, explicitZeros, impTotalInc, impTotalExp, totalInc, totalExp]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!hasUserEditedRef.current || !isInitialized) return;
      if (typeof window !== 'undefined' && window.isSwitchingUser) return;
      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          const currStr = window.localStorage.getItem('finance_app_current_user');
          if (!currStr) return;
          const curr = JSON.parse(currStr);
          const normOwner = String(ownerKeyRef.current || '').trim().normalize('NFC').toLowerCase();
          const normId = String(curr?.id || '').trim().normalize('NFC').toLowerCase();
          const normName = String(curr?.name || '').trim().normalize('NFC').toLowerCase();
          if (!normOwner || (normOwner !== normId && normOwner !== normName)) return;
        } catch {
          return;
        }
      }
      const s = stateRef.current;
      updateExerciseDataSync('incomeStatement', { income: s.incArgs, expenses: s.expArgs, improvedIncome: s.impIncArgs, improvedExpenses: s.impExpArgs, custom: s.custom, explicitZeros: s.explicitZeros, targetTotalIncome: s.impTotalInc, targetTotalExpenses: s.impTotalExp, cleared: s.totalInc === 0 && s.totalExp === 0 && s.impTotalInc === 0 && s.impTotalExp === 0, userEdited: true });
      updateExerciseDataSync('exercise3', { expenses: [], totalIncome: s.totalInc, totalExpenses: s.totalExp });
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      handleBeforeUnload();
    };
  }, [updateExerciseDataSync, isInitialized]);

  // Sync back to context
  useEffect(() => {
    if (!isInitialized || !hasUserEditedRef.current) return;
    if (ownerKeyRef.current !== activeUserKey) return;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    updateExerciseData('incomeStatement', { income: incArgs, expenses: expArgs, improvedIncome: impIncArgs, improvedExpenses: impExpArgs, custom, explicitZeros, targetTotalIncome: impTotalInc, targetTotalExpenses: impTotalExp, cleared: totalInc === 0 && totalExp === 0 && impTotalInc === 0 && impTotalExp === 0, userEdited: true });
    updateExerciseData('exercise2', { totalIncome: totalInc });
    updateExerciseData('exercise3', { totalExpenses: totalExp, totalIncome: totalInc });
  }, [incArgs, expArgs, impIncArgs, impExpArgs, custom, explicitZeros, impTotalInc, impTotalExp, totalInc, totalExp, updateExerciseData, isInitialized, activeUserKey]);

  const updateZeroFlag = (key, rawVal) => {
    setExplicitZeros(prev => {
      const next = { ...prev };
      if (rawVal === '0' || rawVal === 0) {
        next[key] = true;
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const hInc = (e) => {
    hasUserEditedRef.current = true;
    const field = cleanFieldName(e.target?.name);
    if (!field) return;
    updateZeroFlag(`${field}_current`, e.target?.value);
    const val = Math.min(9999999, Math.max(0, Number(e.target?.value) || 0));
    setIncArgs(prev => {
      const next = { ...prev, [field]: val };
      if (next[`${field}_current`] !== undefined) delete next[`${field}_current`];
      return next;
    });
  };

  const hExp = (e) => {
    hasUserEditedRef.current = true;
    const field = cleanFieldName(e.target?.name);
    if (!field) return;
    updateZeroFlag(`${field}_current`, e.target?.value);
    const val = Math.min(9999999, Math.max(0, Number(e.target?.value) || 0));
    setExpArgs(prev => {
      const next = { ...prev, [field]: val };
      if (next[`${field}_current`] !== undefined) delete next[`${field}_current`];
      return next;
    });
  };

  const hImpInc = (e) => {
    hasUserEditedRef.current = true;
    const field = cleanFieldName(e.target?.name);
    if (!field) return;
    updateZeroFlag(`${field}_target`, e.target?.value);
    const val = Math.min(9999999, Math.max(0, Number(e.target?.value) || 0));
    setImpIncArgs(prev => {
      const next = { ...prev, [field]: val };
      if (next[`${field}_target`] !== undefined) delete next[`${field}_target`];
      return next;
    });
  };

  const hImpExp = (e) => {
    hasUserEditedRef.current = true;
    const field = cleanFieldName(e.target?.name);
    if (!field) return;
    updateZeroFlag(`${field}_target`, e.target?.value);
    const val = Math.min(9999999, Math.max(0, Number(e.target?.value) || 0));
    setImpExpArgs(prev => {
      const next = { ...prev, [field]: val };
      if (next[`${field}_target`] !== undefined) delete next[`${field}_target`];
      return next;
    });
  };

  const handleCopyCurrentToOptimized = () => {
    hasUserEditedRef.current = true;
    setImpIncArgs({ ...incArgs });
    setImpExpArgs({ ...expArgs });
    setExplicitZeros(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => {
        if (k.endsWith('_target')) delete next[k];
      });
      Object.keys(prev).forEach(k => {
        if (k.endsWith('_current') && prev[k]) {
          next[k.replace(/_current$/, '_target')] = true;
        }
      });
      return next;
    });
    setCustom(prev => {
      const nextCustom = {};
      Object.keys(prev).forEach(key => {
        nextCustom[key] = prev[key].map(item => ({
          ...item,
          impValue: item.value
        }));
      });
      return nextCustom;
    });
    addToast(isEn ? 'All current values copied to target plan!' : 'تم نسخ جميع القيم الحالية إلى الأهداف المستهدفة!', 'success');
  };

  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleClear = () => {
    setShowClearConfirm(true);
  };

  const confirmClear = () => {
    hasUserEditedRef.current = true;
    const resetInc = Object.keys(incArgs).reduce((acc, key) => ({ ...acc, [key]: 0 }), {});
    const resetExp = Object.keys(expArgs).reduce((acc, key) => ({ ...acc, [key]: 0 }), {});
    stateRef.current = { incArgs: resetInc, expArgs: resetExp, impIncArgs: resetInc, impExpArgs: resetExp, custom: EMPTY_CUSTOM, explicitZeros: {}, impTotalInc: 0, impTotalExp: 0, totalInc: 0, totalExp: 0 };
    setIncArgs(resetInc);
    setExpArgs(resetExp);
    setImpIncArgs(resetInc);
    setImpExpArgs(resetExp);
    setCustom(EMPTY_CUSTOM);
    setExplicitZeros({});
    updateExerciseData('incomeStatement', {
      income: resetInc,
      expenses: resetExp,
      improvedIncome: resetInc,
      improvedExpenses: resetExp,
      custom: EMPTY_CUSTOM,
      explicitZeros: {},
      targetTotalIncome: 0,
      targetTotalExpenses: 0,
      cleared: true,
      userEdited: true
    });
    updateExerciseData('exercise2', { totalIncome: 0 });
    updateExerciseData('exercise3', { expenses: [], totalExpenses: 0, totalIncome: 0 });
    if (financialData?.budget) {
      updateExerciseData('budget', {
        ...financialData.budget,
        current: { ...(financialData.budget.current || {}), salary: 0 }
      });
    }
    setShowClearConfirm(false);
    addToast(isEn ? 'All income statement numbers cleared.' : 'تم مسح جميع أرقام قائمة الدخل بنجاح.', 'info');
  };

  const monthlyDifference = impTotalSavings - totalSavings;
  const investReturnRaw = financialData?.settings?.investReturn !== undefined && financialData?.settings?.investReturn !== null && financialData?.settings?.investReturn !== '' ? Number(financialData.settings.investReturn) : 8;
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

  const fmtCurrency = (val) => {
    // Avoid name collision with the imported formatCurrency
    return formatCurrency(val, '');
  };

  const rowProps = { totalIncome, impTotalIncome, isEn, explicitZeros };

  if (!isInitialized) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', color: 'var(--text-muted)' }}>
        {isEn ? 'Loading Income Statement...' : 'جاري تحميل قائمة الدخل...'}
      </div>
    );
  }

  return (
    <div className="animate-fade-in-up income-statement-container" style={{ width: '100%', maxWidth: '1000px', minWidth: 0, boxSizing: 'border-box', overflowX: 'hidden', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem', paddingBottom: '3rem' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '-1rem', position: 'relative', zIndex: 50, flexDirection: isEn ? 'row' : 'row-reverse', flexWrap: 'wrap', gap: '0.5rem' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold', textDecoration: 'none', minHeight: '44px', minWidth: '44px', padding: '0.5rem 0.75rem' }} className="hover-effect">
          {isEn ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {isEn ? 'Back to Dashboard' : 'العودة للداشبورد'}
        </Link>
        <button onClick={handleCopyCurrentToOptimized} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(62,207,142,0.1)', border: '1px solid rgba(62,207,142,0.3)', borderRadius: '12px', padding: '0.5rem 1.1rem', color: 'var(--accent-save)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold', minHeight: '44px', minWidth: '44px' }} className="hover-effect">
          <Save size={16} />
          {isEn ? 'Copy All Current to Target' : 'نسخ الخطة الحالية إلى المستهدفة'}
        </button>
      </div>

      {/* Quote */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', background: 'rgba(62, 207, 142, 0.05)', borderColor: 'rgba(62, 207, 142, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MessageCircle size={32} color="var(--accent-save)" /></div>
        <div>
          <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
            {isEn ? '"Don\'t save what is left after spending. Instead, spend what is left after saving."' : '"لا تدخر ما يتبقى بعد الإنفاق، بل أنفق ما يتبقى بعد الادخار."'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>- Warren Buffett</div>
        </div>
      </div>

      {/* Summary Strip (Current vs Target) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
        <div>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '1.1rem' }}>{isEn ? 'Current Plan' : 'الخطة الحالية'}</h3>
          <KpiCardGrid
            cards={[
              { label: isEn ? 'Income' : 'الدخل', value: `${fmtCurrency(totalIncome)} ${currency}`, tone: 'finance-emerald' },
              { label: isEn ? 'Expenses' : 'المصروفات', value: `${fmtCurrency(totalExpenses)} ${currency}`, tone: 'finance-rose' },
              { label: isEn ? 'Savings' : 'الصافي', value: `${fmtCurrency(totalSavings)} ${currency}`, tone: FINANCE_TONE_CLASSES[toneForAmount(totalSavings, { zeroIsNeutral: true })] }
            ]}
          />
        </div>

        <div>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '1.1rem' }}>{isEn ? 'Target Plan' : 'الخطة المستهدفة'}</h3>
          <KpiCardGrid
            cards={[
              { label: isEn ? 'Income' : 'الدخل', value: `${fmtCurrency(impTotalIncome)} ${currency}`, tone: 'finance-emerald' },
              { label: isEn ? 'Expenses' : 'المصروفات', value: `${fmtCurrency(impTotalExpenses)} ${currency}`, tone: 'finance-rose' },
              { label: isEn ? 'Target Savings' : 'الصافي المحسن', value: `${fmtCurrency(impTotalSavings)} ${currency}`, tone: FINANCE_TONE_CLASSES[toneForAmount(impTotalSavings, { zeroIsNeutral: true })] }
            ]}
          />
        </div>
      </div>

      {/* MONEY IN */}
      <div>
        <div tabIndex={0} role="button" className="glass-panel accent-save" onClick={() => setOpenInc(!openInc)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderRadius: openInc ? 'var(--radius) var(--radius) 0 0' : 'var(--radius)', cursor: 'pointer' }}>
          <div style={{ fontWeight: 'bold', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><Wallet size={20} /></span> <span style={{ fontSize: '1.2rem' }}>{isEn ? 'Income' : 'الإيرادات (الدخل)'}</span>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span style={{ transform: openInc ? 'rotate(180deg)' : 'rotate(0)' }}>▼</span>
          </div>
        </div>
        
        {openInc && (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderTop: 'none', borderRadius: '0 0 var(--radius) var(--radius)' }}>
            <ColumnHeaders isEn={isEn} />
            <GroupHeader isEn={isEn} title={isEn ? "Income from Your Job" : "الدخل الوظيفي والراتب"} onAdd={() => addCustom('incJob')} />
            <Row {...rowProps} label={isEn ? "Net Salary" : "الراتب الشهري (صافي الراتب المستلم)"} currentName="salary_current" targetName="salary_target" val={getIncVal(incArgs, 'salary')} impVal={getIncVal(impIncArgs, 'salary')} onChange={hInc} onImpChange={hImpInc} placeholder={isEn ? "Actual amount deposited into account" : "المبلغ الفعلي المودع في الحساب"} />
            <Row {...rowProps} label={isEn ? "Commissions / Bonuses" : "عمولات / مكافآت سنوية مقسمة على 12"} currentName="commissions_current" targetName="commissions_target" val={getIncVal(incArgs, 'commissions')} impVal={getIncVal(impIncArgs, 'commissions')} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Other Job Income" : "دخل وظيفي إضافي"} currentName="jobOther1_current" targetName="jobOther1_target" val={getIncVal(incArgs, 'jobOther1')} impVal={getIncVal(impIncArgs, 'jobOther1')} onChange={hInc} onImpChange={hImpInc} />
            {custom.incJob.map(i => <CustomRow key={i.id} item={i} {...rowProps} onLabel={v => updCustom('incJob', i.id, 'label', v)} onNote={v => updCustom('incJob', i.id, 'note', v)} onValue={v => updCustom('incJob', i.id, 'value', v)} onImpValue={v => updCustom('incJob', i.id, 'impValue', v)} onRemove={() => delCustom('incJob', i.id)} />)}
            
            <Subtotal {...rowProps} formatCurrency={fmtCurrency} label={isEn ? "Total Job Income" : "إجمالي الدخل الوظيفي"} val={jobTotal} impVal={impJobTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Income from Other Sources" : "إيرادات استثمارية أخرى"} onAdd={() => addCustom('incOther')} />
            <Row {...rowProps} label={isEn ? "Dividends" : "توزيعات أرباح مقتطعة شهرياً"} currentName="dividends_current" targetName="dividends_target" val={getIncVal(incArgs, 'dividends')} impVal={getIncVal(impIncArgs, 'dividends')} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Investments" : "فوائد / أرباح استثمارية"} currentName="interest_current" targetName="interest_target" val={getIncVal(incArgs, 'interest')} impVal={getIncVal(impIncArgs, 'interest')} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Rental" : "عائد تأجير عقارات / ملحق / غرفة"} currentName="rental_current" targetName="rental_target" val={getIncVal(incArgs, 'rental')} impVal={getIncVal(impIncArgs, 'rental')} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Freelance" : "أعمال حرة / تجارة خفيفة"} currentName="freelance_current" targetName="freelance_target" val={getIncVal(incArgs, 'freelance')} impVal={getIncVal(impIncArgs, 'freelance')} onChange={hInc} onImpChange={hImpInc} />
            <Row {...rowProps} label={isEn ? "Other Source" : "أي مصادر أخرى"} currentName="other1_current" targetName="other1_target" val={getIncVal(incArgs, 'other1')} impVal={getIncVal(impIncArgs, 'other1')} onChange={hInc} onImpChange={hImpInc} />
            {custom.incOther.map(i => <CustomRow key={i.id} item={i} {...rowProps} onLabel={v => updCustom('incOther', i.id, 'label', v)} onNote={v => updCustom('incOther', i.id, 'note', v)} onValue={v => updCustom('incOther', i.id, 'value', v)} onImpValue={v => updCustom('incOther', i.id, 'impValue', v)} onRemove={() => delCustom('incOther', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={fmtCurrency} label={isEn ? "Total Other Sources" : "إجمالي المصادر المتفرقة"} val={otherIncTotal} impVal={impOtherIncTotal} />
            
            <div style={{ padding: '1rem', background: 'rgba(62,207,142,0.08)', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', borderTop: '2px solid rgba(62,207,142,0.3)' }}>
              <span style={{ color: 'var(--text-primary)' }}>{isEn ? 'Total Monthly Income' : 'إجمالي الدخل الكلي'}</span>
              <div style={{ display: 'flex', gap: '2rem' }}>
                <span style={{ color: 'var(--accent-save)', fontSize: '1.2rem' }}>{fmtCurrency(totalIncome)}</span>
                <span style={{ color: 'var(--accent-protect)', fontSize: '1.2rem' }}>{fmtCurrency(impTotalIncome)}</span>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* MONEY OUT */}
      <div>
        <div tabIndex={0} role="button" className="glass-panel accent-danger" onClick={() => setOpenExp(!openExp)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderRadius: openExp ? 'var(--radius) var(--radius) 0 0' : 'var(--radius)', cursor: 'pointer' }}>
          <div style={{ fontWeight: 'bold', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}><Banknote size={20} /></span> <span style={{ fontSize: '1.2rem' }}>{isEn ? 'Monthly Expenses' : 'تفاصيل المصروفات'}</span>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span style={{ transform: openExp ? 'rotate(180deg)' : 'rotate(0)' }}>▼</span>
          </div>
        </div>
        
        {openExp && (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderTop: 'none', borderRadius: '0 0 var(--radius) var(--radius)' }}>
            <ColumnHeaders isEn={isEn} />
            
            <GroupHeader isEn={isEn} title={isEn ? "Housing (Ideal < 28%)" : "السكن (يفضّل أن لا تتجاوز 28%)"} onAdd={() => addCustom('expHousing')} />
            <Row {...rowProps} isExp label={isEn ? "Rent" : "إيجار السكن"} currentName="rent_current" targetName="rent_target" val={getExpVal(expArgs, 'rent')} impVal={getExpVal(impExpArgs, 'rent')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Mortgage" : "قسط التمويل العقاري"} currentName="mortgage_current" targetName="mortgage_target" val={getExpVal(expArgs, 'mortgage')} impVal={getExpVal(impExpArgs, 'mortgage')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Core Utilities (Electricity, Water, Waste)" : "🚰 المرافق الأساسية (كهرباء، ماء، نفايات)"} currentName="utilities_current" targetName="utilities_target" val={getExpVal(expArgs, 'utilities', ['water'])} impVal={getExpVal(impExpArgs, 'utilities', ['water'])} onChange={hExp} onImpChange={hImpExp} placeholder={isEn ? "e.g. 15 KWD" : "مثال: 15 د.ك"} />
            <Row {...rowProps} isExp label={isEn ? "Home Internet & Subscriptions (Fixed, Streaming)" : "🌐 الإنترنت المنزلي والاشتراكات (إنترنت ثابت، اشتراكات منزلية)"} currentName="cable_current" targetName="cable_target" val={getExpVal(expArgs, 'cable', ['internet', 'streaming'])} impVal={getExpVal(impExpArgs, 'cable', ['internet', 'streaming'])} onChange={hExp} onImpChange={hImpExp} placeholder={isEn ? "e.g. 25 KWD" : "مثال: 25 د.ك"} />
            <Row {...rowProps} isExp label={isEn ? "Home Insurance" : "تأمين المنزل"} currentName="homeIns_current" targetName="homeIns_target" val={getExpVal(expArgs, 'homeIns')} impVal={getExpVal(impExpArgs, 'homeIns')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Property Tax" : "ضريبة عقارية"} currentName="propTax_current" targetName="propTax_target" val={getExpVal(expArgs, 'propTax')} impVal={getExpVal(impExpArgs, 'propTax')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Home Maintenance" : "صيانة المنزل والأثاث"} currentName="homeMaint_current" targetName="homeMaint_target" val={getExpVal(expArgs, 'homeMaint')} impVal={getExpVal(impExpArgs, 'homeMaint')} onChange={hExp} onImpChange={hImpExp} />
            {custom.expHousing.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expHousing', i.id, 'label', v)} onNote={v => updCustom('expHousing', i.id, 'note', v)} onValue={v => updCustom('expHousing', i.id, 'value', v)} onImpValue={v => updCustom('expHousing', i.id, 'impValue', v)} onRemove={() => delCustom('expHousing', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={fmtCurrency} isExp warningThreshold={0.28} label={isEn ? "Total Housing" : "إجمالي منصرفات السكن"} val={housingTotal} impVal={impHousingTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Car & Transportation" : "مصروفات التنقل والسيارات"} onAdd={() => addCustom('expCar')} />
            <Row {...rowProps} isExp label={isEn ? "Car Payment" : "قسط السيارة الشهري"} currentName="carPmt_current" targetName="carPmt_target" val={getExpVal(expArgs, 'carPmt')} impVal={getExpVal(impExpArgs, 'carPmt')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Insurance & Maint." : "تأمين وصيانة السيارات"} currentName="carIns_current" targetName="carIns_target" val={getExpVal(expArgs, 'carIns')} impVal={getExpVal(impExpArgs, 'carIns')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Gas" : "وقود السيارات (بنزين)"} currentName="gas_current" targetName="gas_target" val={getExpVal(expArgs, 'gas')} impVal={getExpVal(impExpArgs, 'gas')} onChange={hExp} onImpChange={hImpExp} />
            {custom.expCar.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expCar', i.id, 'label', v)} onNote={v => updCustom('expCar', i.id, 'note', v)} onValue={v => updCustom('expCar', i.id, 'value', v)} onImpValue={v => updCustom('expCar', i.id, 'impValue', v)} onRemove={() => delCustom('expCar', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={fmtCurrency} isExp label={isEn ? "Total Transportation" : "إجمالي التنقل والسيارات"} val={carTotal} impVal={impCarTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Food & Drinks" : "المأكولات والمطاعم"} onAdd={() => addCustom('expFood')} />
            <Row {...rowProps} isExp label={isEn ? "Groceries" : "أغراض الجمعية والبيت"} currentName="groceries_current" targetName="groceries_target" val={getExpVal(expArgs, 'groceries')} impVal={getExpVal(impExpArgs, 'groceries')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Dining / Coffee" : "المطاعم والمقاهي"} currentName="dining_current" targetName="dining_target" val={getExpVal(expArgs, 'dining', ['coffee', 'otherFood'])} impVal={getExpVal(impExpArgs, 'dining', ['coffee', 'otherFood'])} onChange={hExp} onImpChange={hImpExp} />
            {custom.expFood.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expFood', i.id, 'label', v)} onNote={v => updCustom('expFood', i.id, 'note', v)} onValue={v => updCustom('expFood', i.id, 'value', v)} onImpValue={v => updCustom('expFood', i.id, 'impValue', v)} onRemove={() => delCustom('expFood', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={fmtCurrency} isExp label={isEn ? "Total Food" : "إجمالي مصروفات المأكولات والمطاعم"} val={foodTotal} impVal={impFoodTotal} />

            <GroupHeader isEn={isEn} title={isEn ? "Other Expense Categories" : "المصروفات الحياتية المتنوعة"} onAdd={() => addCustom('expOther')} />
            <Row {...rowProps} isExp label={isEn ? "Debt / Loans" : "بطاقات ائتمانية وأقساط"} currentName="otherLoans_current" targetName="otherLoans_target" val={getExpVal(expArgs, 'otherLoans')} impVal={getExpVal(impExpArgs, 'otherLoans')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Kids & Childcare" : "مدارس، أطفال وعمالة"} currentName="daycare_current" targetName="daycare_target" val={getExpVal(expArgs, 'daycare')} impVal={getExpVal(impExpArgs, 'daycare')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Mobile Plans & Data" : "باقات الموبايل والبيانات"} currentName="mobile_current" targetName="mobile_target" val={getExpVal(expArgs, 'mobile')} impVal={getExpVal(impExpArgs, 'mobile')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Hobbies & Leisure" : "الهوايات والترفيه"} currentName="hobbies_current" targetName="hobbies_target" val={getExpVal(expArgs, 'hobbies')} impVal={getExpVal(impExpArgs, 'hobbies')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Shopping" : "التسوق والملابس والتجميل"} currentName="clothing_current" targetName="clothing_target" val={getExpVal(expArgs, 'clothing')} impVal={getExpVal(impExpArgs, 'clothing')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Health & Medical" : "تأمين صحي / أدوية"} currentName="healthIns_current" targetName="healthIns_target" val={getExpVal(expArgs, 'healthIns', ['medical', 'healthInsurance', 'pharmacy', 'health'])} impVal={getExpVal(impExpArgs, 'healthIns', ['medical', 'healthInsurance', 'pharmacy', 'health'])} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Gym & Fitness" : "النادي الصحي"} currentName="gym_current" targetName="gym_target" val={getExpVal(expArgs, 'gym')} impVal={getExpVal(impExpArgs, 'gym')} onChange={hExp} onImpChange={hImpExp} />
            <Row {...rowProps} isExp label={isEn ? "Other Costs" : "مصروفات متفرقة"} currentName="otherExp1_current" targetName="otherExp1_target" val={getExpVal(expArgs, 'otherExp1')} impVal={getExpVal(impExpArgs, 'otherExp1')} onChange={hExp} onImpChange={hImpExp} />
            {custom.expOther.map(i => <CustomRow key={i.id} item={i} {...rowProps} isExp onLabel={v => updCustom('expOther', i.id, 'label', v)} onNote={v => updCustom('expOther', i.id, 'note', v)} onValue={v => updCustom('expOther', i.id, 'value', v)} onImpValue={v => updCustom('expOther', i.id, 'impValue', v)} onRemove={() => delCustom('expOther', i.id)} />)}
            <Subtotal {...rowProps} formatCurrency={fmtCurrency} isExp label={isEn ? "Total Other" : "إجمالي المتنوعات"} val={otherExpTotal} impVal={impOtherExpTotal} />

            <div style={{ padding: '1rem', background: 'rgba(252,129,129,0.07)', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', borderTop: '2px solid rgba(252,129,129,0.3)' }}>
              <span style={{ color: 'var(--text-primary)' }}>{isEn ? 'Total Monthly Expenses' : 'إجمالي المصروفات الكلي'}</span>
              <div style={{ display: 'flex', gap: '2rem' }}>
                <span className="finance-rose" style={{ color: 'var(--danger)', fontSize: '1.2rem' }}>{fmtCurrency(totalExpenses)}</span>
                <span className="finance-rose" style={{ color: 'var(--danger)', fontSize: '1.2rem' }}>{fmtCurrency(impTotalExpenses)}</span>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* NET SAVINGS / DEFICIT LINE-TOTAL */}
      <div
        data-testid="income-net-savings-bar"
        className="glass-panel"
        style={{
          padding: '1rem 1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          fontWeight: 'bold',
          background: totalSavings < 0 ? 'rgba(252,129,129,0.07)' : totalSavings > 0 ? 'rgba(62,207,142,0.08)' : 'var(--bg-card)',
          border: `1.5px solid ${totalSavings < 0 ? 'rgba(252,129,129,0.35)' : totalSavings > 0 ? 'rgba(62,207,142,0.35)' : 'var(--border)'}`
        }}
      >
        <span style={{ color: 'var(--text-primary)', fontSize: '1.05rem' }}>
          {isEn
            ? (totalSavings < 0 ? 'Net Monthly Deficit' : 'Net Monthly Savings')
            : (totalSavings < 0 ? 'صافي العجز الشهري' : 'صافي الادخار الشهري')}
        </span>
        <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
          <span
            data-testid="net-savings-current"
            className={FINANCE_TONE_CLASSES[toneForAmount(totalSavings, { zeroIsNeutral: true })]}
            style={{ fontSize: '1.25rem', fontFamily: 'var(--font-mono)' }}
          >
            {fmtCurrency(totalSavings)} {currency}
          </span>
          <span
            data-testid="net-savings-target"
            className={FINANCE_TONE_CLASSES[toneForAmount(impTotalSavings, { zeroIsNeutral: true })]}
            style={{ fontSize: '1.25rem', fontFamily: 'var(--font-mono)' }}
          >
            {fmtCurrency(impTotalSavings)} {currency}
          </span>
        </div>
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
            { icon: <Home size={28} />, label: isEn ? 'Housing' : 'السكن', benchmark: 28, cur: totalIncome > 0 ? (Math.max(0, housingTotal - cSum('expHousing') - getExpVal(expArgs, 'mortgage')) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? (Math.max(0, impHousingTotal - cImpSum('expHousing') - getExpVal(impExpArgs, 'mortgage')) / impTotalIncome) * 100 : 0 },
            { icon: <Car size={28} />, label: isEn ? 'Transport' : 'السيارة', benchmark: 15, cur: totalIncome > 0 ? (Math.max(0, carTotal - cSum('expCar') - getExpVal(expArgs, 'carPmt')) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? (Math.max(0, impCarTotal - cImpSum('expCar') - getExpVal(impExpArgs, 'carPmt')) / impTotalIncome) * 100 : 0 },
            { icon: <Utensils size={28} />, label: isEn ? 'Food' : 'الطعام', benchmark: 15, cur: totalIncome > 0 ? ((foodTotal - cSum('expFood')) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((impFoodTotal - cImpSum('expFood')) / impTotalIncome) * 100 : 0 },
            { icon: <CreditCard size={28} />, label: isEn ? 'Debt' : 'الديون', benchmark: 15, cur: totalIncome > 0 ? (explicitDebt / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? (impExplicitDebt / impTotalIncome) * 100 : 0 },
            { icon: <Smartphone size={28} />, label: isEn ? 'Other' : 'أخرى', cur: totalIncome > 0 ? (Math.max(0, otherExpTotal - cSum('expOther') - getExpVal(expArgs, 'otherLoans')) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? (Math.max(0, impOtherExpTotal - cImpSum('expOther') - getExpVal(impExpArgs, 'otherLoans')) / impTotalIncome) * 100 : 0 },
            ...custom.expHousing.map(i => ({ icon: <Home size={28} color="var(--accent-gold)" />, label: i.label || (isEn ? 'Extra' : 'إضافي'), cur: totalIncome > 0 ? ((Number(i.value)||0) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((Number(i.impValue)||0) / impTotalIncome) * 100 : 0 })),
            ...custom.expCar.map(i => ({ icon: <Car size={28} color="var(--accent-gold)" />, label: i.label || (isEn ? 'Extra' : 'إضافي'), cur: totalIncome > 0 ? ((Number(i.value)||0) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((Number(i.impValue)||0) / impTotalIncome) * 100 : 0 })),
            ...custom.expFood.map(i => ({ icon: <Utensils size={28} color="var(--accent-gold)" />, label: i.label || (isEn ? 'Extra' : 'إضافي'), cur: totalIncome > 0 ? ((Number(i.value)||0) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((Number(i.impValue)||0) / impTotalIncome) * 100 : 0 })),
            ...custom.expOther.map(i => ({ icon: <Sparkles size={28} color="var(--accent-gold)" />, label: i.label || (isEn ? 'Extra' : 'إضافي'), cur: totalIncome > 0 ? ((Number(i.value)||0) / totalIncome) * 100 : 0, imp: impTotalIncome > 0 ? ((Number(i.impValue)||0) / impTotalIncome) * 100 : 0 }))
          ].map((cat, idx) => (
              <div key={idx} title={isEn ? `You currently spend ${cat.cur.toFixed(1)}% of income on this.${cat.benchmark ? `\nGlobal benchmarks suggest <${cat.benchmark}%` : ''}` : `أنت تصرف حالياً ${cat.cur.toFixed(1)}% من دخلك على هذا البند.${cat.benchmark ? `\nالمعايير العالمية تنصح بأقل من ${cat.benchmark}%` : ''}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', width: '70px', cursor: 'help' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '36px' }}>{cat.icon}</div>
                <div style={{ display: 'flex', gap: '4px', height: '120px', alignItems: 'flex-end', width: '100%', justifyContent: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '4px', padding: '0 4px' }}>
                   <div style={{ width: '20px', height: `${Math.min(100, cat.cur)}%`, background: 'var(--text-muted)', borderRadius: '4px 4px 0 0', position: 'relative', minHeight: '4px' }}>
                      <span style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{cat.cur.toFixed(0)}%</span>
                   </div>
                   <div style={{ width: '20px', height: `${Math.min(100, cat.imp)}%`, background: 'var(--accent-green)', borderRadius: '4px 4px 0 0', position: 'relative', minHeight: '4px' }}>
                      <span style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', fontSize: '0.7rem', color: 'var(--accent-green)', fontWeight: 'bold' }}>{cat.imp.toFixed(0)}%</span>
                   </div>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center', fontWeight: 'bold' }}>{cat.label}</div>
              </div>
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
          <div title={isEn ? `Based on your ${fmtCurrency(monthlyDifference)} ${currency} monthly surplus, you could accumulate ${fmtCurrency(futureWin)} ${currency} in 5 years at a ${investReturnRaw}% annual return.` : `بناءً على وفرتك الشهرية البالغة ${fmtCurrency(monthlyDifference)} ${currency}، يمكنك تجميع ${fmtCurrency(futureWin)} ${currency} خلال 5 سنوات بعائد سنوي ${investReturnRaw}%.`} className="glass-panel" style={{ padding: '2rem', background: 'linear-gradient(135deg, rgba(62,207,142,0.1) 0%, rgba(62,207,142,0.2) 100%)', border: '1px solid rgba(62,207,142,0.4)', borderRadius: 'var(--radius-lg)', textAlign: 'center', boxShadow: '0 10px 25px -5px rgba(62,207,142,0.1)', cursor: 'help' }}>
            <h2 style={{ fontSize: '1.8rem', color: 'var(--accent-save)', marginBottom: '0.5rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>{isEn ? "Annual Saving Capacity" : "القدرة السنوية على الادخار"} <PartyPopper size={24} /></span>
            </h2>
            <p style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1rem', lineHeight: '1.5' }}>
              {isEn ? (
                <>By hitting your targets, you will save an extra <strong style={{ color: 'var(--accent-protect)', fontSize: '1.4rem' }}>{fmtCurrency(futureWin)} {currency}</strong> over the next 5 years!</>
              ) : (
                <>إذا التزمت بأرقامك المستهدفة، ستوفر مبلغاً إضافياً قدره <strong style={{ color: 'var(--accent-protect)', fontSize: '1.4rem' }}>{fmtCurrency(futureWin)} {currency}</strong> خلال 5 سنوات!</>
              )}
            </p>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', opacity: 0.8 }}>
              {investReturnRaw > 0
                ? (isEn ? `*Assumes a ${investReturnRaw}% annual compounding return.` : `*يتضمن افتراض عوائد استثمارية مركبة بنسبة ${investReturnRaw}% سنوياً.`)
                : (isEn ? '*Calculated on principal savings alone (0% expected return in Settings).' : '*محسوب بناءً على الادخار المباشر فقط (العائد المتوقع 0% في الإعدادات).')}
            </div>
          </div>
      )}

      {/* Retirement Multiplier Tip */}
        <div title={investReturnRaw > 0 ? (isEn ? `Based on Compound Interest; every 1 ${currency} saved today is an investment in your future purchasing power.` : `بناءً على الفائدة المركبة؛ كل 1 ${currency} تدخره اليوم هو استثمار في قوتك الشرائية المستقبلية.`) : (isEn ? `Expected annual return is 0% in Settings; set a positive rate to model compound growth.` : `العائد السنوي المتوقع في الإعدادات 0%؛ حدد نسبة عائد موجبة لاحتساب النمو المركب.`)} className="glass-panel" style={{ marginTop: '-1rem', background: 'rgba(66,153,225,0.05)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px dashed rgba(66,153,225,0.4)', textAlign: 'center', cursor: 'help' }}>
          <div style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Sparkles size={20} /> <strong>{isEn ? 'Future Value Tip' : 'تنبيه الهدف (عداد التغيير)'}</strong></div>
          <div style={{ fontSize: '1.05rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
            {investReturnRaw > 0 ? (
              isEn 
                ? <>Every <strong style={{ color: 'var(--accent-protect)' }}>1 {currency}</strong> you save in the blue column today will grow to roughly <strong style={{ color: 'var(--accent-protect)' }}>{retireMultiplier} {currency}</strong> by your retirement in {yearsToRetire} years!</> 
                : <>كل <strong style={{ color: 'var(--accent-protect)' }}>1 {currency}</strong> توفره في القائمة الزرقاء اليوم، سيصبح تقريباً <strong style={{ color: 'var(--accent-protect)' }}>{retireMultiplier} {currency}</strong> بفضل العوائد المتراكمة عند تقاعدك (بعد {yearsToRetire} سنة)!</>
            ) : (
              isEn
                ? <>Your expected investment return in Settings is currently <strong style={{ color: 'var(--accent-protect)' }}>0%</strong>, so every <strong style={{ color: 'var(--accent-protect)' }}>1 {currency}</strong> saved stays <strong style={{ color: 'var(--accent-protect)' }}>1 {currency}</strong> over the {yearsToRetire} years to retirement. Set a target annual return in Settings to see compound growth.</>
                : <>عائد الاستثمار المتوقع في الإعدادات مضبوط حالياً على <strong style={{ color: 'var(--accent-protect)' }}>0%</strong>، لذا كل <strong style={{ color: 'var(--accent-protect)' }}>1 {currency}</strong> تدخره اليوم يبقى <strong style={{ color: 'var(--accent-protect)' }}>1 {currency}</strong> حتى تقاعدك (بعد {yearsToRetire} سنة). حدد عائداً سنوياً متوقعاً في الإعدادات لتفعيل النمو المركب.</>
            )}
          </div>
        </div>

      {/* FINANCIAL HEALTH KPIs */}
      <div className="animate-fade-in-up" style={{ marginTop: '3rem' }}>
        <h3 style={{ fontSize: '1.6rem', color: 'var(--text-primary)', marginBottom: '1.5rem', textAlign: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Sparkles size={16} /> {isEn ? 'Your Financial Results (Auto-Updating)' : 'نتائجك المالية (تتحدث تلقائياً)'} <Sparkles size={16} /></span>
        </h3>
        {/* FLUTTER_COMMENT: RATIO_INPUT_SYNC 
            "الخانات البيضاء في الإكسل (Your Calculation) يجب أن تكون في الموقع حقولاً تُحسب تلقائياً (Auto-calculated) بمجرد إدخال الأرقام."
        */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1.5rem' }}>
          
          {/* 1. Savings Rate */}
          {/* FLUTTER: SAVINGS_RATE_LOGIC */}
            <div title={isEn ? "The difference between Inflow & Outflow. Standard: Aim for at least 20%." : "الفرق بين الدخل والمصروفات. المعيار: استهدف 20% على الأقل."} className="glass-panel" style={{ padding: '1.5rem', borderTop: '4px solid var(--accent-save)', cursor: 'help' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>{isEn ? 'Savings Rate' : 'مؤشر الادخار'}</span>
                <div style={{ textAlign: isEn ? 'right' : 'left' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.4rem', color: gaugeColor }}>{savingsRate.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Current)' : '(حالي)'}</span></div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: impGaugeColor }}>{impSavingsRate.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Target)' : '(مستهدف)'}</span></div>
                </div>
              </div>
              {/* Current Bar */}
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', marginBottom: '8px' }}>
                <div style={{ height: '100%', width: `${gaugePct}%`, background: gaugeColor, transition: 'width 0.8s ease' }}></div>
              </div>
              {/* Improved Bar */}
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${impGaugePct}%`, background: impGaugeColor, opacity: 0.8, border: '1px dashed rgba(255,255,255,0.5)', transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {gaugeMsg}
              </div>
            </div>

          {/* 2. Housing Ratio */}
          {/* FLUTTER: HOUSING_KPI_ALERT */}
            <div title={isEn ? "Includes Rent/Mortgage + Utilities. Standard: Keep under 30% to avoid financial strain." : "يشمل الإيجار/التمويل والفواتير. المعيار: أقل من 30% لتجنب الضغط المالي."} className="glass-panel" style={{ padding: '1.5rem', borderTop: `4px solid ${housingColor}`, cursor: 'help' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>{isEn ? 'Housing Ratio (<28%)' : 'مؤشر السكن (<28%)'}</span>
                <div style={{ textAlign: isEn ? 'right' : 'left' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.4rem', color: housingColor }}>{housingRatio.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Current)' : '(حالي)'}</span></div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: impHousingColor }}>{impHousingRatio.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Target)' : '(مستهدف)'}</span></div>
                </div>
              </div>
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', marginBottom: '8px' }}>
                <div style={{ height: '100%', width: `${Math.min(100, housingRatio)}%`, background: housingColor, transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.min(100, impHousingRatio)}%`, background: impHousingColor, opacity: 0.8, border: '1px dashed rgba(255,255,255,0.5)', transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: housingRatio > 28 ? 'var(--danger)' : 'var(--text-muted)' }}>
                {housingRatio > 28 ? (isEn ? 'Warning: Exceeds 28% of income' : 'تنبيه: السكن يتجاوز 28% من الدخل') : (isEn ? 'Within healthy limits' : 'ضمن الحدود الصحية')}
              </div>
            </div>

          {/* 3. Debt Ratio */}
          {/* FLUTTER: DEBT_WARNING_WIDGET */}
            <div title={isEn ? "Monthly installments vs. Gross income. Standard: 36% is safe; 40%+ is the danger zone." : "الأقساط الشهرية مقابل الدخل. المعيار: 36% آمن، وأكثر من 40% يعتبر منطقة خطر."} className="glass-panel" style={{ padding: '1.5rem', borderTop: `4px solid ${debtColor}`, cursor: 'help' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>{isEn ? 'Debt Ratio (<15%)' : 'مؤشر الديون (<15%)'}</span>
                <div style={{ textAlign: isEn ? 'right' : 'left' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.4rem', color: debtColor }}>{debtRatio.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Current)' : '(حالي)'}</span></div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: impDebtColor }}>{impDebtRatio.toFixed(1)}% <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? '(Target)' : '(مستهدف)'}</span></div>
                </div>
              </div>
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden', marginBottom: '8px' }}>
                <div style={{ height: '100%', width: `${Math.min(100, debtRatio)}%`, background: debtColor, transition: 'width 0.8s ease' }}></div>
              </div>
              <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden' }}>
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

        </div>
      </div>

      {/* Smart Action Call */}
        <div
          title={isEn ? `Calculated via (Income - Essentials). Reducing luxury spend by 10% increases this to ${fmtCurrency(totalSavings + (otherExpTotal * 0.10))} ${currency}.` : `محسوبة عبر (الدخل - الأساسيات). تقليل الصرف الكمالي بـ 10% يرفع الادخار إلى ${fmtCurrency(totalSavings + (otherExpTotal * 0.10))} ${currency}.`}
          className="glass-panel"
          style={{
            padding: '1.5rem',
            marginTop: '2rem',
            border: `1px dashed ${totalSavings < 0 ? 'var(--danger)' : totalSavings > 0 ? 'var(--accent-save)' : 'var(--border)'}`,
            borderRadius: 'var(--radius)',
            textAlign: 'center',
            cursor: 'help',
            background: totalSavings < 0 ? 'rgba(252,129,129,0.04)' : totalSavings > 0 ? 'rgba(62,207,142,0.02)' : 'transparent'
          }}
        >
          <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>
            {isEn ? 'Smart Action Call' : 'التوجيه الذكي'}
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>
            {totalSavings < 0 ? (
              isEn ? (
                <>You have a monthly deficit of <strong className={FINANCE_TONE_CLASSES[toneForAmount(totalSavings, { zeroIsNeutral: true })]}>{fmtCurrency(totalSavings)} {currency}</strong>. Reduce discretionary expenses or increase income to restore positive cash flow!</>
              ) : (
                <>لديك عجز شهري بقيمة <strong className={FINANCE_TONE_CLASSES[toneForAmount(totalSavings, { zeroIsNeutral: true })]}>{fmtCurrency(totalSavings)} {currency}</strong>. قلّص المصروفات الكمالية أو ارفع الدخل لاستعادة التدفق النقدي الموجب!</>
              )
            ) : (
              isEn ? (
                <>You have <strong className={FINANCE_TONE_CLASSES[toneForAmount(totalSavings, { zeroIsNeutral: true })]}>{fmtCurrency(totalSavings)} {currency}</strong> of free cash flow. Prioritize an emergency fund first!</>
              ) : (
                <>لديك <strong className={FINANCE_TONE_CLASSES[toneForAmount(totalSavings, { zeroIsNeutral: true })]}>{fmtCurrency(totalSavings)} {currency}</strong> كتدفق نقدي حر. أعطِ الأولوية لصندوق الطوارئ أولاً!</>
              )
            )}
          </div>
        </div>

      {/* Manual Save Footer */}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '1.5rem', gap: '1.5rem', flexWrap: 'wrap' }}>
         <div data-testid="income-autosave-status" style={{ color: syncStatus === 'local-only' ? 'var(--warning, var(--accent-gold))' : 'var(--accent-green)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
           {syncStatus === 'local-only' ? <AlertTriangle size={18} /> : <Check size={18} />}
           {syncStatus === 'local-only'
             ? (isEn ? 'Saved locally (Cloud sync unavailable)' : 'محفوظ محلياً (تعذر المزامنة السحابية)')
             : (isEn ? 'Changes auto-saved' : 'يتم حفظ بياناتك تلقائياً')}
         </div>
         <button type="button" data-testid="clear-income-statement-btn" className="btn btn-secondary" style={{ padding: '0.6rem 2rem', fontSize: '1rem', border: '1px solid var(--danger)', color: 'var(--danger)', background: 'transparent' }} onClick={handleClear}>
           <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Trash2 size={16} /> {isEn ? 'Clear All' : 'مسح الأرقام'}</span>
         </button>
      </div>

      {showClearConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-income-dialog-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div className="glass-panel" style={{ maxWidth: '420px', width: '100%', padding: '1.75rem', background: 'var(--bg-card)', border: '1px solid var(--border)', textAlign: 'center' }}>
            <h3 id="clear-income-dialog-title" style={{ margin: '0 0 0.75rem 0', color: 'var(--text-primary)', fontSize: '1.15rem' }}>
              {isEn ? 'Clear all numbers?' : 'مسح جميع الأرقام؟'}
            </h3>
            <p style={{ margin: '0 0 1.5rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
              {isEn ? 'Are you sure you want to reset all current and target fields to zero?' : 'هل أنت متأكد من تصفير جميع حقول الدخل والمصاريف الحالية والمستهدفة؟'}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                type="button"
                data-testid="cancel-clear-income-btn"
                className="btn btn-secondary"
                onClick={() => setShowClearConfirm(false)}
                style={{ flex: 1, padding: '0.65rem 1rem' }}
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="button"
                data-testid="confirm-clear-income-btn"
                className="btn btn-primary"
                onClick={confirmClear}
                style={{ flex: 1, padding: '0.65rem 1rem', background: 'var(--danger)', color: '#fff', border: 'none' }}
              >
                {isEn ? 'Yes, Clear All' : 'نعم، مسح الأرقام'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
