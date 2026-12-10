import React, { useState, useEffect, useRef } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { formatCurrency } from '@/shared/lib/utils/financeMath';
import { selectMetrics, getUncountedDebtDestroyerBalance } from '@/shared/lib/context/selectors';
import AnimatedCounter from '@/shared/ui/AnimatedCounter';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';

import { Package, CreditCard, Scale, Info, PieChart as PieChartIcon, ShieldAlert, CheckCircle, AlertTriangle, Bot } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const Row = ({ label, name, val, onChange, isLiab, pctBase, isEn, action, explicitZeros }) => {
  const v = Number(val) || 0;
  const showZero = Boolean(explicitZeros?.[name]);
  const pct = pctBase > 0 ? ((v / pctBase) * 100).toFixed(1) : '-';
  return (
    <div style={{ display: 'grid', gridTemplateColumns: action ? 'minmax(0,1fr) 120px 60px 44px' : 'minmax(0,1fr) 120px 80px', gap: '8px', alignItems: 'center', padding: '8px 16px', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {label}
      </div>
      <FinancialNumberInput min={0} max={9999999} name={name} value={v === 0 && !showZero ? '' : v} onChange={onChange}
        style={{ width: '100%', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }}
        placeholder="0"
      />
      <div style={{ fontSize: '0.75rem', color: isLiab ? 'var(--danger)' : 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pct !== '-' ? `${pct}%` : '-'}</div>
      {action && <div style={{ display: 'flex', justifyContent: 'center' }}>{action}</div>}
    </div>
  );
};

const CustomRow = ({ itm, val, onValChange, onLabelChange, onRemove, isLiab, pctBase, isEn, explicitZeros }) => {
  const v = Number(val) || 0;
  const showZero = Boolean(explicitZeros?.[itm.id]);
  const pct = pctBase > 0 ? ((v / pctBase) * 100).toFixed(1) : '-';
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 120px 60px 44px', gap: '8px', alignItems: 'center', padding: '8px 16px', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
      <input type="text" value={itm.label} onChange={(e) => onLabelChange(itm.id, e.target.value)} style={{ width: '100%', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'transparent', border: 'none', borderBottom: '1px dashed var(--border)', color: 'var(--text-secondary)', outline: 'none', fontSize: '0.85rem', padding: '4px' }} placeholder={isEn ? "Label" : "الوصف"} />
      <FinancialNumberInput min={0} max={9999999} value={v === 0 && !showZero ? '' : v} onChange={(e) => onValChange(e, itm.id)} style={{ width: '100%', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} placeholder="0" />
      <div style={{ fontSize: '0.75rem', color: isLiab ? 'var(--danger)' : 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pct !== '-' ? `${pct}%` : '-'}</div>
      <button aria-label="Remove item" onClick={() => onRemove(itm.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '1.2rem', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
    </div>
  );
};

const ForeignRow = ({ itm, onUpdate, onRemove, isEn, baseCurrencySymbol }) => {
  const amount = Number(itm.amount) || 0;
  const fx = Number(itm.fxRate) || 1;
  const total = amount * fx;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.03)', background: 'rgba(255,255,255,0.01)' }}>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexDirection: isEn ? 'row' : 'row-reverse' }}>
        <input type="text" value={itm.name} onChange={(e) => onUpdate(itm.id, 'name', e.target.value)} style={{ flex: 1, background: 'transparent', border: 'none', borderBottom: '1px dashed var(--border)', color: 'var(--text-secondary)', outline: 'none', fontSize: '0.85rem', padding: '4px' }} placeholder={isEn ? "Asset Name (e.g. US Stocks)" : "اسم الأصل (مثال: أسهم أمريكية)"} />
        <button aria-label="Remove item" onClick={() => onRemove(itm.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '1.2rem', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
      </div>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexDirection: isEn ? 'row' : 'row-reverse' }}>
        <input type="text" value={itm.currency} onChange={(e) => onUpdate(itm.id, 'currency', e.target.value)} style={{ width: '60px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '6px', color: 'var(--text-primary)', textAlign: 'center', outline: 'none', fontSize: '0.8rem' }} placeholder="USD" />
        <FinancialNumberInput min={0} max={9999999} currency={itm.currency || 'USD'} value={amount === 0 ? '' : amount} onChange={(e) => onUpdate(itm.id, 'amount', e.target.value)} style={{ flex: 1, background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', outline: 'none' }} placeholder={isEn ? "Foreign Amount" : "القيمة الأجنبية"} />
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>×</div>
        <FinancialNumberInput min={0} max={10000} formatAs="number" value={fx === 0 ? '' : fx} onChange={(e) => onUpdate(itm.id, 'fxRate', e.target.value)} style={{ width: '80px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', outline: 'none' }} placeholder="Rate" title={isEn ? "Exchange Rate to Base Currency" : "سعر الصرف للعملة الأساسية"} />
        <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--accent-protect)', minWidth: '80px', textAlign: isEn ? 'right' : 'left' }}>
          {formatCurrency(total, baseCurrencySymbol)}
        </div>
      </div>
    </div>
  );
};

const Subtotal = ({ label, val, isLiab, pctBase, isEn }) => {
  const pct = pctBase > 0 ? ((val / pctBase) * 100).toFixed(1) : '-';
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 80px', gap: '8px', alignItems: 'center', padding: '10px 16px', background: isLiab ? 'rgba(252,129,129,0.05)' : 'rgba(99,179,237,0.05)', borderTop: `1px solid ${isLiab ? 'rgba(252,129,129,0.15)' : 'rgba(99,179,237,0.15)'}`, borderBottom: `1px solid ${isLiab ? 'rgba(252,129,129,0.15)' : 'rgba(99,179,237,0.15)'}` }}>
      <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 'bold', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</div>
      <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: isLiab ? 'var(--danger)' : 'var(--text-primary)', textAlign: isEn ? 'left' : 'right', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={formatCurrency(val, '')}>{formatCurrency(val, '')}</div>
      <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: isLiab ? 'var(--danger)' : 'var(--accent-protect)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pct !== '-' ? `${pct}%` : '-'}</div>
    </div>
  );
};

const GroupHeader = ({ title }) => (
  <div style={{ padding: '8px 16px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 'bold', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)' }}>
    {title}
  </div>
);


export default function BalanceSheet() {
  const { financialData, updateExerciseData, updateExerciseDataSync, isDataLoading } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const isEn = lang === 'en';

  const settings = financialData?.settings || {};
  const currency = settings.currencySymbol || '';

  const bs = financialData?.balanceSheet || {};
  const [aArgs, setAArgs] = useState(() => {
    const args = { ...(bs.assets || {}) };
    Object.keys(args).forEach(k => { if (k.startsWith('ca_')) delete args[k]; });
    return args;
  });
  const [lArgs, setLArgs] = useState(() => {
    const args = { ...(bs.liabilities || {}) };
    Object.keys(args).forEach(k => { if (k.startsWith('cl_')) delete args[k]; });
    return args;
  });
  const [lifeIns, setLifeIns] = useState(bs.life_ins_payout || settings.lifeInsurance || 0);
  const [efTgt, setEfTgt] = useState(bs.efTarget || 6);

  // Dynamic Custom Rows with integrated amounts
  const [customAssets, setCustomAssets] = useState(() => {
    const raw = bs.customAssets || [];
    return raw.map(c => {
      if (c.amount === undefined && bs.assets?.[c.id] !== undefined) {
        return { ...c, amount: Number(bs.assets[c.id]) };
      }
      return { ...c, amount: Number(c.amount) || 0 };
    });
  }); 

  const [customLiabs, setCustomLiabs] = useState(() => {
    const raw = bs.customLiabs || [];
    return raw.map(c => {
      if (c.amount === undefined && bs.liabilities?.[c.id] !== undefined) {
        return { ...c, amount: Number(bs.liabilities[c.id]) };
      }
      return { ...c, amount: Number(c.amount) || 0 };
    });
  });

  const [foreignAssets, setForeignAssets] = useState(bs.foreignAssets || []);
  const [explicitZeros, setExplicitZeros] = useState(bs.explicitZeros || {});
  const currentUser = useAuthStore(state => state.currentUser);
  const activeUserKey = currentUser?.id || currentUser?.name || '';
  const [isInitialized, setIsInitialized] = useState(false);
  const hasUserEditedRef = useRef(false);
  const ownerKeyRef = useRef(activeUserKey);

  const { setBalanceSheetAssets, setBalanceSheetLiabilities } = useFinanceStore();

  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      ownerKeyRef.current = activeUserKey;
      hasUserEditedRef.current = false;
    }
    if (isDataLoading) return;
    if (hasUserEditedRef.current) return;

    const currentBs = financialData?.balanceSheet || {};
    
    const newAArgs = { ...(currentBs.assets || {}) };
    Object.keys(newAArgs).forEach(k => { if (k.startsWith('ca_')) delete newAArgs[k]; });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAArgs(newAArgs);
  
    const newLArgs = { ...(currentBs.liabilities || {}) };
    Object.keys(newLArgs).forEach(k => { if (k.startsWith('cl_')) delete newLArgs[k]; });
    setLArgs(newLArgs);
  
    setLifeIns(currentBs.life_ins_payout || financialData?.settings?.lifeInsurance || 0);
    setEfTgt(currentBs.efTarget || 6);
  
    const rawA = currentBs.customAssets || [];
    setCustomAssets(rawA.map(c => {
      if (c.amount === undefined && currentBs.assets?.[c.id] !== undefined) {
        return { ...c, amount: Number(currentBs.assets[c.id]) };
      }
      return { ...c, amount: Number(c.amount) || 0 };
    }));
  
    const rawL = currentBs.customLiabs || [];
    setCustomLiabs(rawL.map(c => {
      if (c.amount === undefined && currentBs.liabilities?.[c.id] !== undefined) {
        return { ...c, amount: Number(currentBs.liabilities[c.id]) };
      }
      return { ...c, amount: Number(c.amount) || 0 };
    }));
  
    setForeignAssets(currentBs.foreignAssets || []);
    setExplicitZeros(currentBs.explicitZeros || {});
    setIsInitialized(true);
  }, [isDataLoading, financialData, activeUserKey]);

  // Calculations needed for ref and syncing
  const customSumA = customAssets.reduce((s, c) => s + (Number(c.amount)||0), 0);
  const customSumL = customLiabs.reduce((s, c) => s + (Number(c.amount)||0), 0);
  const foreignSumA = foreignAssets.reduce((s, fa) => s + ((Number(fa.amount)||0) * (Number(fa.fxRate)||1)), 0);
  
  const storeDebts = useFinanceStore(state => state.debts);
  const activeStoreDebts = (storeDebts || []).filter(d => !d.isExample);
  const fallbackDebts = (financialData?.debtDestroyer?.debts || []).filter(d => !d.isExample);
  const ddCleared = Boolean(financialData?.debtDestroyer?.cleared);
  const effectiveDebts = ddCleared
    ? (activeStoreDebts.length > 0 ? activeStoreDebts : [])
    : (activeStoreDebts.length > 0 ? activeStoreDebts : fallbackDebts);
  const ddDebtsSum = getUncountedDebtDestroyerBalance(lArgs, customLiabs, effectiveDebts);
  
  const storePortfolio = useFinanceStore(state => state.portfolio);
  const effectivePortfolio = (storePortfolio && storePortfolio.length > 0)
    ? storePortfolio
    : (financialData?.portfolioJournal?.holdings || []);
  const portfolioSum = effectivePortfolio.reduce((s, h) => {
    const price = (h.currentPrice && h.currentPrice > 0) ? h.currentPrice : h.avgPrice;
    return s + ((Number(h.quantity) || 0) * (Number(price) || 0));
  }, 0);

  const tA = Object.values(aArgs).reduce((s, v) => s + (Number(v)||0), 0) + customSumA + foreignSumA + portfolioSum;
  const tL = Object.values(lArgs).reduce((s, v) => s + (Number(v)||0), 0) + customSumL + ddDebtsSum;
  
  const stateRef = useRef({ aArgs, lArgs, lifeIns, efTgt, customAssets, customLiabs, foreignAssets, explicitZeros, tA, tL });
  useEffect(() => {
    stateRef.current = { aArgs, lArgs, lifeIns, efTgt, customAssets, customLiabs, foreignAssets, explicitZeros, tA, tL };
  }, [aArgs, lArgs, lifeIns, efTgt, customAssets, customLiabs, foreignAssets, explicitZeros, tA, tL]);

  // Handle normal background saving whenever user edits
  useEffect(() => {
    if (!isInitialized || !hasUserEditedRef.current) return;
    if (ownerKeyRef.current !== activeUserKey) return;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    updateExerciseData('balanceSheet', {
      assets: aArgs,
      liabilities: lArgs,
      customAssets,
      customLiabs,
      foreignAssets,
      explicitZeros,
      life_ins_payout: lifeIns,
      efTarget: efTgt,
      userEdited: true
    });
    updateExerciseData('exercise7', { totalAssets: tA, totalLiabilities: tL });
  }, [isInitialized, aArgs, lArgs, customAssets, customLiabs, foreignAssets, explicitZeros, lifeIns, efTgt, tA, tL, updateExerciseData, activeUserKey]);

  useEffect(() => {
    if (!isInitialized) return;
    
    const handleBeforeUnload = () => {
      if (!hasUserEditedRef.current) return;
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
      updateExerciseDataSync('balanceSheet', {
        assets: s.aArgs, liabilities: s.lArgs, customAssets: s.customAssets, customLiabs: s.customLiabs, foreignAssets: s.foreignAssets, explicitZeros: s.explicitZeros, life_ins_payout: s.lifeIns, efTarget: s.efTgt, userEdited: true
      });
      updateExerciseDataSync('exercise7', { totalAssets: s.tA, totalLiabilities: s.tL });
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      handleBeforeUnload();
    };
  }, [isInitialized, updateExerciseDataSync]);

  useEffect(() => {
    if (!isInitialized) return;
    if (ownerKeyRef.current !== activeUserKey) return;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    
    // Sync to global store
    const bsAssets = [
      ...Object.entries(aArgs).map(([k, v]) => ({ id: `bs_${k}`, name: k, amount: Number(v)||0, source: 'balance-sheet' })),
      ...customAssets.map(c => ({ id: `bs_ca_${c.id}`, name: c.label || 'Custom Asset', amount: Number(c.amount)||0, source: 'balance-sheet' })),
      ...foreignAssets.map(f => ({ id: `bs_fa_${f.id}`, name: f.name || 'Foreign Asset', amount: (Number(f.amount)||0) * (Number(f.fxRate)||1), source: 'balance-sheet' }))
    ].filter(a => a.amount > 0);
    
    const bsLiabs = [
      ...Object.entries(lArgs).map(([k, v]) => ({ id: `bs_${k}`, name: k, amount: Number(v)||0, source: 'balance-sheet' })),
      ...customLiabs.map(c => ({ id: `bs_cl_${c.id}`, name: c.label || 'Custom Liab', amount: Number(c.amount)||0, source: 'balance-sheet' }))
    ].filter(l => l.amount > 0);

    setBalanceSheetAssets(bsAssets);
    setBalanceSheetLiabilities(bsLiabs);
    
    const tA = Object.values(aArgs).reduce((s, v) => s + (Number(v)||0), 0) + customAssets.reduce((s, c) => s + (Number(c.amount)||0), 0) + foreignAssets.reduce((s, fa) => s + ((Number(fa.amount)||0) * (Number(fa.fxRate)||1)), 0);
    const tL = Object.values(lArgs).reduce((s, v) => s + (Number(v)||0), 0) + customLiabs.reduce((s, c) => s + (Number(c.amount)||0), 0);
    
  }, [isInitialized, aArgs, lArgs, customAssets, customLiabs, foreignAssets, lifeIns, efTgt, tA, tL, setBalanceSheetAssets, setBalanceSheetLiabilities, activeUserKey]);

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

  const hA = (e) => {
    hasUserEditedRef.current = true;
    updateZeroFlag(e.target.name, e.target.value);
    setAArgs({ ...aArgs, [e.target.name]: Math.min(9999999, Math.max(0, Number(e.target.value) || 0)) });
  };
  const hL = (e) => {
    hasUserEditedRef.current = true;
    updateZeroFlag(e.target.name, e.target.value);
    setLArgs({ ...lArgs, [e.target.name]: Math.min(9999999, Math.max(0, Number(e.target.value) || 0)) });
  };

  const hCustomA = (e, id) => {
    hasUserEditedRef.current = true;
    updateZeroFlag(id, e.target.value);
    setCustomAssets(customAssets.map(c => c.id === id ? { ...c, amount: Math.min(9999999, Math.max(0, Number(e.target.value) || 0)) } : c));
  };
  const hCustomL = (e, id) => {
    hasUserEditedRef.current = true;
    updateZeroFlag(id, e.target.value);
    setCustomLiabs(customLiabs.map(c => c.id === id ? { ...c, amount: Math.min(9999999, Math.max(0, Number(e.target.value) || 0)) } : c));
  };

  const addCustomAsset = (category = 'personal') => {
    hasUserEditedRef.current = true;
    setCustomAssets([...customAssets, { id: `ca_${Date.now()}`, label: '', amount: 0, category }]);
  };
  const addCustomLiab = (category = 'other') => {
    hasUserEditedRef.current = true;
    setCustomLiabs([...customLiabs, { id: `cl_${Date.now()}`, label: '', amount: 0, category }]);
  };

  const handleCustomLabelA = (id, newLabel) => {
    hasUserEditedRef.current = true;
    setCustomAssets(customAssets.map(c => c.id === id ? { ...c, label: newLabel } : c));
  };
  const handleCustomLabelL = (id, newLabel) => {
    hasUserEditedRef.current = true;
    setCustomLiabs(customLiabs.map(c => c.id === id ? { ...c, label: newLabel } : c));
  };

  const removeCustomA = (id) => {
    hasUserEditedRef.current = true;
    setExplicitZeros(prev => { const next = { ...prev }; delete next[id]; return next; });
    setCustomAssets(customAssets.filter(c => c.id !== id));
  };
  const removeCustomL = (id) => {
    hasUserEditedRef.current = true;
    setExplicitZeros(prev => { const next = { ...prev }; delete next[id]; return next; });
    setCustomLiabs(customLiabs.filter(c => c.id !== id));
  };

  const addForeignAsset = () => {
    hasUserEditedRef.current = true;
    setForeignAssets([...foreignAssets, { id: `fa_${Date.now()}`, name: '', amount: 0, currency: 'USD', fxRate: settings.fxRate || 1 }]);
  };
  const updateForeignAsset = (id, field, value) => {
    hasUserEditedRef.current = true;
    let nextVal = value;
    if (field === 'amount') {
      nextVal = Math.min(9999999, Math.max(0, Number(value) || 0));
    } else if (field === 'fxRate') {
      nextVal = Math.min(10000, Math.max(0, Number(value) || 0));
    }
    setForeignAssets(foreignAssets.map(fa => fa.id === id ? { ...fa, [field]: nextVal } : fa));
  };
  const removeForeignAsset = (id) => {
    hasUserEditedRef.current = true;
    setForeignAssets(foreignAssets.filter(fa => fa.id !== id));
  };

  // FLUTTER_COMMENT: TOTAL_CALCULATION_LOGIC
  // "كل سطر جديد يتم إضافته عبر زر (+) يجب أن يتم تضمين قيمته برمجياً في متغير الـ TotalAssets أو TotalLiabilities لضمان صحة رقم الـ Net Worth النهائي."
  // Totals
  // Custom sums
  const getCustomSumA = (cat) => customAssets.filter(c => c.category === cat || (!c.category && cat === 'personal')).reduce((s, c) => s + (Number(c.amount)||0), 0);
  const getCustomSumL = (cat) => customLiabs.filter(c => c.category === cat || (!c.category && cat === 'other')).reduce((s, c) => s + (Number(c.amount)||0), 0);
  const nw = tA - tL;

  // Subtotals
  // Subtotals
  // Subtotals
  const liq = (Number(aArgs.checking)||0) + (Number(aArgs.savings)||0) + (Number(aArgs.money_market)||0) + (Number(aArgs.cash)||0) + getCustomSumA('liquid');
  // Product decision (review §6.1): "Total Investments (excl. foreign assets)" equals the rows shown under Investments.
  // Foreign assets have their own section and subtotal, and appear as their own slice in the
  // allocation charts, so the five category subtotals always add up to Total Assets (tA).
  const inv = (Number(aArgs.ret_acct)||0) + (Number(aArgs.inv_acct)||0) + (Number(aArgs.edu_sav)||0) + getCustomSumA('invest') + portfolioSum;
  const re = (Number(aArgs.home_val)||0) + (Number(aArgs.rental_prop)||0) + getCustomSumA('real_estate');

  const pp = (Number(aArgs.car_val)||0) + (Number(aArgs.collectibles)||0) + (Number(aArgs.owed_to_you)||0) + getCustomSumA('personal');

  const morg = (Number(lArgs.mortg_bal)||0) + (Number(lArgs.heloc)||0) + getCustomSumL('mortgage');
  const carD = (Number(lArgs.car_loan)||0) + getCustomSumL('vehicle');
  const ccD = (Number(lArgs.cc1)||0) + (Number(lArgs.cc2)||0) + (Number(lArgs.cc3)||0) + getCustomSumL('credit_cards');
  const othD = (Number(lArgs.pers_loan)||0) + (Number(lArgs.fam_loans)||0) + (Number(lArgs.tax_owed)||0) + getCustomSumL('other') + ddDebtsSum;

  // Live unified metrics as single source of truth across Dashboard, Balance Sheet & AI Copilot
  const liveBsData = {
    ...(financialData || {}),
    balanceSheet: {
      ...(financialData?.balanceSheet || {}),
      assets: aArgs,
      liabilities: lArgs,
      customAssets,
      customLiabs,
      foreignAssets,
      life_ins_payout: lifeIns,
      efTarget: efTgt,
    },
  };
  const metrics = selectMetrics(liveBsData, 1, { debts: effectiveDebts, portfolio: storePortfolio });

  // Income Statement data
  const expSt = financialData?.incomeStatement?.expenses || {};
  const incSt = financialData?.incomeStatement?.income || {};
  const mExp = (metrics?.mExpenses ?? metrics?.baseExpenses) || Object.values(expSt).reduce((s, v) => s + (Number(v)||0), 0) || (financialData?.exercise3?.totalExpenses) || 0;
  const mIncome = (metrics?.rawIncome) || Object.values(incSt).reduce((s, v) => s + (Number(v)||0), 0) || (financialData?.exercise3?.totalIncome) || 0;
  
  // Calculate estimated monthly payments from Balance Sheet liabilities as fallback
  const estMortgage = ((Number(lArgs.mortg_bal)||0) + (Number(lArgs.heloc)||0) + getCustomSumL('mortgage')) * 0.006;
  const estCar = ((Number(lArgs.car_loan)||0) + getCustomSumL('vehicle')) * 0.02;
  const estCC = ((Number(lArgs.cc1)||0) + (Number(lArgs.cc2)||0) + (Number(lArgs.cc3)||0) + getCustomSumL('credit_cards')) * 0.03;
  const estOther = ((Number(lArgs.pers_loan)||0) + (Number(lArgs.fam_loans)||0) + (Number(lArgs.tax_owed)||0) + getCustomSumL('other')) * 0.02;

  const ddMinPayments = effectiveDebts.reduce((s, d) => s + Math.max(0, Number(d.minPayment) || 0), 0);

  const explicitDebt = (
    (Number(expSt.mortgage) || estMortgage) +
    (Number(expSt.carPmt) || estCar) +
    (Number(expSt.ccInterest) || estCC) +
    (Number(expSt.otherLoans) || estOther) +
    (Number(expSt.studentLoans) || 0) +
    (Number(expSt.otherDebt) || 0)
  );

  const mDebt = metrics?.debtExp || Math.max(explicitDebt, ddMinPayments);
  
  const mSavings = (metrics?.mSavings !== null && metrics?.mSavings !== undefined) ? metrics.mSavings : Math.max(0, mIncome - mExp);
  const taxSum = (Number(expSt.fedTax)||0) + (Number(expSt.stateTax)||0) + (Number(expSt.ssTax)||0) + (Number(expSt.hcTax)||0) + (Number(expSt.otherTax)||0);
  const annExpNoTax = (mExp - taxSum) * 12;

  // The Golden Six Ratios & Legacy (Unified with selectMetrics)
  const liqRatio = (metrics?.efMonths !== null && metrics?.efMonths !== undefined) ? metrics.efMonths : (mExp > 0 ? (liq / mExp) : 0);
  const dtiRatio = mIncome > 0
    ? Math.max(metrics?.totalDti ?? 0, (mDebt / mIncome) * 100)
    : (metrics?.totalDti ?? null);
  const savingsRatio = (metrics?.savRate !== null && metrics?.savRate !== undefined) ? metrics.savRate : (mIncome > 0 ? (mSavings / mIncome) * 100 : 0);
  const nwProgress = nw; 
  const solvRatio = tA > 0 ? (nw / tA) * 100 : 0;
  const invRatio = nw > 0 ? (inv / nw) * 100 : 0;

  const ljR = (nw > 0 && annExpNoTax > 0) ? nw / annExpNoTax : null;
  const liR = (annExpNoTax > 0) ? (lifeIns + Math.max(0,nw)) / annExpNoTax : null;
  const moCov = mExp > 0 ? liq / mExp : 0;
  const neededEf = Math.max(0, mExp * efTgt - liq);

  const currentYear = new Date().getFullYear();

  // Traffic Light Color Functions
  const getDtiColor = (val) => val <= 36 ? 'var(--accent-save)' : (val <= 43 ? 'var(--accent-make)' : 'var(--danger)');
  const getSavingsColor = (val) => val >= 20 ? 'var(--accent-save)' : (val >= 10 ? 'var(--accent-make)' : 'var(--danger)');
  const getLiqColor = (val) => val >= 3 ? 'var(--accent-save)' : (val >= 1 ? 'var(--accent-make)' : 'var(--danger)');
  const getSolvColor = (val) => val >= 50 ? 'var(--accent-save)' : (val >= 20 ? 'var(--accent-make)' : 'var(--danger)');
  const getInvColor = (val) => val >= 50 ? 'var(--accent-save)' : (val >= 20 ? 'var(--accent-make)' : 'var(--danger)');

  if (!isInitialized) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', color: 'var(--text-muted)' }}>
        {isEn ? 'Loading Balance Sheet...' : 'جاري تحميل الميزانية العمومية...'}
      </div>
    );
  }

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem', paddingBottom: '3rem' }}>
      
      {/* HERO EQUATION */}
      <div className="glass-panel" style={{ padding: '2rem 2.5rem', display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'center', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, var(--accent-protect), var(--accent-dash))' }}></div>
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '1rem' }}>
            {isEn ? `Your Balance Sheet Equation (${currentYear})` : `معادلة الميزانية العمومية الخاصة بك لعام ${currentYear}`}
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{isEn ? 'Total Assets' : 'إجمالي الأصول'}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent-protect)' }}>{formatCurrency(tA, '')}</div>
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--text-muted)', marginTop: '0.8rem' }}>−</div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{isEn ? 'Total Liabilities' : 'إجمالي الالتزامات'}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--danger)' }}>{formatCurrency(tL, '')}</div>
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--text-muted)', marginTop: '0.8rem' }}>=</div>
            <div style={{ textAlign: 'center' }}>
              <div className="tooltip-container" style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem', cursor: 'help' }}>
                <span style={{ borderBottom: '1px dotted var(--text-muted)' }}>{isEn ? 'Net Worth' : 'صافي الثروة'}</span>
                <div className="tooltip-text" style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{isEn ? '(Total Assets - Total Liabilities)' : '(إجمالي الأصول - إجمالي الالتزامات)'}</div>
              </div>
              <div className={FINANCE_TONE_CLASSES[toneForAmount(nw, { zeroIsNeutral: true })]} style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 'bold' }}>{formatCurrency(nw, '')}</div>
            </div>
          </div>
          
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '1rem', fontStyle: 'italic' }}>
            {isEn ? '"Buy land: they\'re not making it anymore." Your assets grow. Your liabilities shrink.' : '"اشترِ الأصول لتنمو، وقلص الالتزامات للمركز القوي."'}
          </div>
        </div>
        
        <div style={{ textAlign: isEn ? 'right' : 'left', minWidth: '200px' }}>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{isEn ? 'Net Worth' : 'الرقم الإجمالي للثروة'}</div>
          <AnimatedCounter value={nw} formatCurrencyFn={formatCurrency} currency={currency} isDanger={nw < 0} />
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>{isEn ? 'Enter assets & liabilities below' : 'أدخل أصولك والتزاماتك بالأسفل للتحديث'}</div>
        </div>
      </div>

      {/* INPUT COLUMNS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem' }}>
        
        {/* ASSETS */}
        <div className="glass-panel accent-protect" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Package size={18} /> {isEn ? 'What You Own (Assets)' : 'إجمالي الأصول الكلية'}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', color: 'var(--accent-protect)' }}>{formatCurrency(tA, '')}</div>
          </div>

          {tA > 0 && (
            <div className="animate-fade-in-up" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', background: 'rgba(255,255,255,0.01)', borderBottom: '1px solid var(--border)' }}>
              <div style={{ width: '100%', height: '140px', minWidth: 0 }}>
                <div className="min-w-0 w-full" style={{ width: '100%', height: 140, minWidth: 0 }}>
                  <ResponsiveContainer width="100%" height={140} minWidth={1} minHeight={1} initialDimension={{ width: 280, height: 140 }}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: isEn ? 'Liquid' : 'السيولة', value: liq, color: 'var(--accent-green)' },
                        { name: isEn ? 'Invests' : 'الاستثمارات', value: inv, color: 'var(--accent-blue)' },
                        { name: isEn ? 'Real Est.' : 'العقار', value: re, color: 'var(--accent-gold)' },
                        { name: isEn ? 'Others' : 'أخرى', value: pp, color: 'var(--accent-dash)' },
                        { name: isEn ? 'Foreign' : 'أجنبية', value: foreignSumA, color: 'var(--accent-purple, #8b5cf6)' }
                      ].filter(d => d.value > 0)}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={55}
                      paddingAngle={2}
                      dataKey="value"
                      label={false}
                    >
                      {[
                        { name: isEn ? 'Liquid' : 'السيولة', value: liq, color: 'var(--accent-green)' },
                        { name: isEn ? 'Invests' : 'الاستثمارات', value: inv, color: 'var(--accent-blue)' },
                        { name: isEn ? 'Real Est.' : 'العقار', value: re, color: 'var(--accent-gold)' },
                        { name: isEn ? 'Others' : 'أخرى', value: pp, color: 'var(--accent-dash)' },
                        { name: isEn ? 'Foreign' : 'أجنبية', value: foreignSumA, color: 'var(--accent-purple, #8b5cf6)' }
                      ].filter(d => d.value > 0).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="var(--bg-card)" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => formatCurrency(value, currency)}
                      contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '0.85rem' }}
                      itemStyle={{ color: 'var(--text-primary)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
</div>
              </div>
              <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.8rem', padding: '0 1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width:'10px', height:'10px', borderRadius:'50%', background:'var(--accent-green)' }}></div> {isEn?'Liquid':'السيولة'} ({((liq/tA)*100).toFixed(0)}%)</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width:'10px', height:'10px', borderRadius:'50%', background:'var(--accent-blue)' }}></div> {isEn?'Invests':'الاستثمارات'} ({((inv/tA)*100).toFixed(0)}%)</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width:'10px', height:'10px', borderRadius:'50%', background:'var(--accent-gold)' }}></div> {isEn?'Real Est.':'العقار'} ({((re/tA)*100).toFixed(0)}%)</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width:'10px', height:'10px', borderRadius:'50%', background:'var(--accent-dash)' }}></div> {isEn?'Others':'أخرى'} ({((pp/tA)*100).toFixed(0)}%)</div>
                {foreignSumA > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width:'10px', height:'10px', borderRadius:'50%', background:'var(--accent-purple, #8b5cf6)' }}></div> {isEn?'Foreign':'أجنبية'} ({((foreignSumA/tA)*100).toFixed(0)}%)</div>
                )}
              </div>
            </div>
          )}

          <GroupHeader title={isEn ? "Liquid Assets: Cash & Bank" : "السيولة"} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Checking Account' : 'الحساب الجاري'} name="checking" val={aArgs.checking} onChange={hA} pctBase={tA} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Savings Account' : 'حساب التوفير / الودائع'} name="savings" val={aArgs.savings} onChange={hA} pctBase={tA} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Cash on Hand' : 'كاش نقدي'} name="cash" val={aArgs.cash} onChange={hA} pctBase={tA} />
          {customAssets.filter(c => c.category === 'liquid').map(itm => (
            <CustomRow key={itm.id} explicitZeros={explicitZeros} itm={itm} val={itm.amount} onValChange={hCustomA} onLabelChange={handleCustomLabelA} onRemove={removeCustomA} pctBase={tA} isEn={isEn} />
          ))}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={() => addCustomAsset('liquid')} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Liquid Asset' : 'إضافة سيولة جديدة'}
            </button>
          </div>
          <Subtotal isEn={isEn} formatCurrency={formatCurrency} label={isEn ? "Total Liquid" : "إجمالي السيولة النقدية"} val={liq} pctBase={tA} />

          <GroupHeader title={isEn ? "Investments" : "الاستثمارات وصناديق التقاعد"} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Retirement Account' : 'حساب المؤسسة العامة للتأمينات'} name="ret_acct" val={aArgs.ret_acct} onChange={hA} pctBase={tA} />
          <Row 
            explicitZeros={explicitZeros}
            isEn={isEn} 
            label={isEn ? 'Stocks & Brokerage' : 'الأسهم والأوراق المالية'} 
            name="inv_acct" 
            val={aArgs.inv_acct} 
            onChange={hA} 
            pctBase={tA} 
            action={
              <Link href="/stock-valuations" title={isEn ? 'Smart Valuer (Pro)' : 'مُقيّم الأصول (برو)'} aria-label={isEn ? 'Smart Valuer (Pro)' : 'مُقيّم الأصول (برو)'} style={{ background: 'var(--accent-save)', color: '#fff', border: 'none', borderRadius: '6px', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}><Bot size={14} /></Link>
            }
          />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Education Savings' : 'صناديق ادخار الأبناء / الجامعة'} name="edu_sav" val={aArgs.edu_sav} onChange={hA} pctBase={tA} />
          {customAssets.filter(c => c.category === 'invest').map(itm => (
            <CustomRow key={itm.id} explicitZeros={explicitZeros} itm={itm} val={itm.amount} onValChange={hCustomA} onLabelChange={handleCustomLabelA} onRemove={removeCustomA} pctBase={tA} isEn={isEn} />
          ))}
          {portfolioSum > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 120px 80px', gap: '8px', alignItems: 'center', padding: '8px 16px', borderBottom: '1px solid rgba(255,255,255,0.03)', opacity: 0.8 }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Portfolio Journal (Auto)' : 'محفظة الأوراق المالية (تلقائي)'}</div>
              <FinancialNumberInput readOnly value={portfolioSum} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid transparent', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--accent-blue)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} />
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)' }}>{tA > 0 ? ((portfolioSum / tA) * 100).toFixed(1) : '-'}%</div>
            </div>
          )}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={() => addCustomAsset('invest')} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Investment' : 'إضافة استثمار جديد'}
            </button>
          </div>
          <Subtotal isEn={isEn} formatCurrency={formatCurrency} label={isEn ? "Total Investments (excl. foreign assets)" : "إجمالي الاستثمارات (باستثناء الأصول الأجنبية)"} val={inv} pctBase={tA} />

          <GroupHeader title={isEn ? "Real Estate" : "العقار (حسب فرصة بيعه الآن)"} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Primary Home' : 'منزل العمر / السكن الخاص'} name="home_val" val={aArgs.home_val} onChange={hA} pctBase={tA} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Rental Property' : 'عقار استثماري / تجاري'} name="rental_prop" val={aArgs.rental_prop} onChange={hA} pctBase={tA} />
          {customAssets.filter(c => c.category === 'real_estate').map(itm => (
            <CustomRow key={itm.id} explicitZeros={explicitZeros} itm={itm} val={itm.amount} onValChange={hCustomA} onLabelChange={handleCustomLabelA} onRemove={removeCustomA} pctBase={tA} isEn={isEn} />
          ))}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={() => addCustomAsset('real_estate')} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Real Estate' : 'إضافة عقار جديد'}
            </button>
          </div>
          <Subtotal isEn={isEn} formatCurrency={formatCurrency} label={isEn ? "Total Real Estate" : "إجمالي الأصول العقارية"} val={re} pctBase={tA} />

          <GroupHeader title={isEn ? "Personal Property & Others" : "الممتلكات العينية وأخرى"} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Car(s) Resale Value' : 'قيمة السيارات السوقية حالياً'} name="car_val" val={aArgs.car_val} onChange={hA} pctBase={tA} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Collectibles / Gold' : 'مقتنيات ذهبية ومجوهرات'} name="collectibles" val={aArgs.collectibles} onChange={hA} pctBase={tA} />
          <Row explicitZeros={explicitZeros} isEn={isEn} label={isEn ? 'Money Owed to You' : 'مستحقات مالية لدى الغير (ذمم مدينة)'} name="owed_to_you" val={aArgs.owed_to_you} onChange={hA} pctBase={tA} />
          
          {customAssets.filter(c => c.category === 'personal' || !c.category).map(itm => (
            <CustomRow key={itm.id} explicitZeros={explicitZeros} itm={itm} val={itm.amount} onValChange={hCustomA} onLabelChange={handleCustomLabelA} onRemove={removeCustomA} pctBase={tA} isEn={isEn} />
          ))}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={() => addCustomAsset('personal')} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Asset' : 'إضافة أصل جديد'}
            </button>
          </div>

          <Subtotal isEn={isEn} formatCurrency={formatCurrency} label={isEn ? "Total Personal & Other" : "إجمالي الممتلكات"} val={pp} pctBase={tA} />

          <GroupHeader title={isEn ? "Foreign Assets (Multi-Currency)" : "أصول بعملات أجنبية"} />
          {foreignAssets.map(itm => (
            <ForeignRow key={itm.id} itm={itm} onUpdate={updateForeignAsset} onRemove={removeForeignAsset} isEn={isEn} baseCurrencySymbol={currency} />
          ))}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={addForeignAsset} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Foreign Asset' : 'إضافة أصل أجنبي'}
            </button>
          </div>
          <Subtotal isEn={isEn} formatCurrency={formatCurrency} label={isEn ? "Total Foreign Assets" : "إجمالي الأصول الأجنبية"} val={foreignSumA} pctBase={tA} />

          <div style={{ padding: '1rem', background: 'rgba(99,179,237,0.08)', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span style={{ color: 'var(--text-primary)' }}>{isEn ? 'TOTAL ASSETS' : 'إجمالي الأصول الخالصة'}</span>
            <span style={{ color: 'var(--accent-protect)', fontSize: '1.1rem' }}>{formatCurrency(tA, currency)}</span>
          </div>
        </div>

        {/* LIABILITIES */}
        <div className="glass-panel accent-danger" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CreditCard size={18} /> {isEn ? 'What You Owe (Liabilities)' : 'إجمالي الالتزامات الكلية'}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', color: 'var(--danger)' }}>{formatCurrency(tL, '')}</div>
          </div>

          <GroupHeader title={isEn ? "Mortgage & Housing" : "القروض العقارية"} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Outstanding Mortgage' : 'رصيد القرض الإسكاني / العقاري (المتبقي)'} name="mortg_bal" val={lArgs.mortg_bal} onChange={hL} pctBase={tL} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Home Equity Line (HELOC)' : 'قرض بضمان العقار'} name="heloc" val={lArgs.heloc} onChange={hL} pctBase={tL} />
          {customLiabs.filter(c => c.category === 'mortgage').map(itm => (
            <CustomRow key={itm.id} explicitZeros={explicitZeros} isLiab itm={itm} val={itm.amount} onValChange={hCustomL} onLabelChange={handleCustomLabelL} onRemove={removeCustomL} pctBase={tL} isEn={isEn} />
          ))}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={() => addCustomLiab('mortgage')} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Mortgage' : 'إضافة دين عقاري'}
            </button>
          </div>
          <Subtotal isEn={isEn} formatCurrency={formatCurrency} isLiab label={isEn ? "Total Mortgage" : "إجمالي الدين العقاري"} val={morg} pctBase={tL} />

          <GroupHeader title={isEn ? "Vehicle Loans" : "قروض ومرابحات السيارات"} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Car Loan Balance' : 'إجمالي المتبقي من سيارتك'} name="car_loan" val={lArgs.car_loan} onChange={hL} pctBase={tL} />
          {customLiabs.filter(c => c.category === 'vehicle').map(itm => (
            <CustomRow key={itm.id} explicitZeros={explicitZeros} isLiab itm={itm} val={itm.amount} onValChange={hCustomL} onLabelChange={handleCustomLabelL} onRemove={removeCustomL} pctBase={tL} isEn={isEn} />
          ))}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={() => addCustomLiab('vehicle')} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Vehicle Loan' : 'إضافة دين سيارة'}
            </button>
          </div>
          <Subtotal isEn={isEn} formatCurrency={formatCurrency} isLiab label={isEn ? "Total Vehicle Debt" : "إجمالي التزامات السيارات"} val={carD} pctBase={tL} />

          <GroupHeader title={isEn ? "Credit Cards" : "البطاقات المفتوحة والفيزا"} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Credit Card 1' : 'بطاقة الائتمان 1'} name="cc1" val={lArgs.cc1} onChange={hL} pctBase={tL} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Credit Card 2' : 'بطاقة الائتمان 2'} name="cc2" val={lArgs.cc2} onChange={hL} pctBase={tL} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Credit Card 3' : 'بطاقة الائتمان 3'} name="cc3" val={lArgs.cc3} onChange={hL} pctBase={tL} />
          {customLiabs.filter(c => c.category === 'credit_cards').map(itm => (
            <CustomRow key={itm.id} explicitZeros={explicitZeros} isLiab itm={itm} val={itm.amount} onValChange={hCustomL} onLabelChange={handleCustomLabelL} onRemove={removeCustomL} pctBase={tL} isEn={isEn} />
          ))}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={() => addCustomLiab('credit_cards')} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Credit Card' : 'إضافة بطاقة ائتمان'}
            </button>
          </div>
          <Subtotal isEn={isEn} formatCurrency={formatCurrency} isLiab label={isEn ? "Total Credit Cards" : "إجمالي التزامات البطاقات"} val={ccD} pctBase={tL} />

          <GroupHeader title={isEn ? "Other Loans" : "ديون استهلاكية وعائلية عامة"} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Student / Personal Loans' : 'ديون شخصية وأقساط لشركات'} name="pers_loan" val={lArgs.pers_loan} onChange={hL} pctBase={tL} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Owed to Family' : 'سلف من الأهل والأصدقاء'} name="fam_loans" val={lArgs.fam_loans} onChange={hL} pctBase={tL} />
          <Row explicitZeros={explicitZeros} isEn={isEn} isLiab label={isEn ? 'Taxes Owed' : 'ضرائب / رسوم حكومية مستحقة'} name="tax_owed" val={lArgs.tax_owed} onChange={hL} pctBase={tL} />
          
          {customLiabs.filter(c => c.category === 'other' || !c.category).map(itm => (
            <CustomRow key={itm.id} explicitZeros={explicitZeros} isLiab itm={itm} val={itm.amount} onValChange={hCustomL} onLabelChange={handleCustomLabelL} onRemove={removeCustomL} pctBase={tL} isEn={isEn} />
          ))}
          {ddDebtsSum > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 120px 80px', gap: '8px', alignItems: 'center', padding: '8px 16px', borderBottom: '1px solid rgba(255,255,255,0.03)', opacity: 0.8 }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Debt Destroyer (not listed above)' : 'خطة سداد الديون (غير مدرجة أعلاه)'}</div>
              <FinancialNumberInput readOnly value={ddDebtsSum} style={{ width: '100%', background: 'rgba(252,129,129,0.05)', border: '1px solid transparent', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--danger)', textAlign: isEn ? 'left' : 'right', outline: 'none' }} />
              <div style={{ fontSize: '0.75rem', color: 'var(--danger)', textAlign: isEn ? 'right' : 'left', fontFamily: 'var(--font-mono)' }}>{tL > 0 ? ((ddDebtsSum / tL) * 100).toFixed(1) : '-'}%</div>
            </div>
          )}
          <div style={{ padding: '0.5rem', textAlign: 'center' }}>
            <button onClick={() => addCustomLiab('other')} className="btn-secondary" style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              + {isEn ? 'Add Liability' : 'إضافة التزام جديد'}
            </button>
          </div>

          <Subtotal isEn={isEn} formatCurrency={formatCurrency} isLiab label={isEn ? "Total Other Debt" : "إجمالي الالتزامات الأخرى"} val={othD} pctBase={tL} />

          <div style={{ padding: '1rem', background: 'rgba(252,129,129,0.08)', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span style={{ color: 'var(--text-primary)' }}>{isEn ? 'TOTAL LIABILITIES' : 'إجمالي الالتزامات الكلي'}</span>
            <span style={{ color: 'var(--danger)', fontSize: '1.1rem' }}>{formatCurrency(tL, currency)}</span>
          </div>

          <div style={{ padding: '1rem', background: 'rgba(183,148,244,0.06)', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', borderTop: '2px solid rgba(183,148,244,0.3)' }}>
            <span style={{ color: 'var(--accent-dash)', fontSize: '0.85rem' }}>{isEn ? 'NET WORTH (Assets - Liab)' : 'صافي الثروة المنتجة'}</span>
            <span style={{ color: 'var(--accent-dash)' }}>{formatCurrency(nw, currency)}</span>
          </div>
        </div>

      </div>

      {/* RATIOS & ANALYTICS (THE GOLDEN SIX) */}
      <h3 style={{ fontSize: '1.2rem', marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Scale size={20} /> {isEn ? 'The Golden Six Ratios' : 'المؤشرات الذهبية الستة'}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
        
        {/* 1. Liquidity Ratio */}
        <div className="glass-panel" style={{ padding: '1.25rem', border: `1px solid ${getLiqColor(liqRatio)}33` }}>
          <div className="tooltip-container" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '0.5rem', cursor: 'help' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', borderBottom: '1px dotted var(--text-muted)' }}>{isEn ? 'Liquidity Ratio' : 'نسبة السيولة'} <Info size={14} /></span>
            <div className="tooltip-text" style={{ fontSize: '0.85rem' }}>
              <strong>{isEn ? 'Standard: 3-6 months' : 'المعيار: 3-6 أشهر'}</strong>
              <br/><span style={{ opacity: 0.8 }}>{isEn ? 'Measures how many months you can cover expenses without income.' : 'توضح للمستخدم كم شهر يمكنه العيش بمدخراته دون دخل.'}</span>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, color: getLiqColor(liqRatio) }}>{liqRatio.toFixed(1)} {isEn ? 'mo' : 'شهر'}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Cash on Hand ÷ Monthly Expenses' : 'السيولة النقدية ÷ المصروفات الشهرية'}</div>
          <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', margin: '0.75rem 0' }}><div style={{ height: '100%', width: `${Math.max(0, Math.min(100, (liqRatio/6)*100))}%`, background: getLiqColor(liqRatio), borderRadius: '3px', transition: '0.5s' }}></div></div>
        </div>

        {/* 2. Debt-to-Income */}
        <div className="glass-panel" style={{ padding: '1.25rem', border: `1px solid ${getDtiColor(dtiRatio)}33` }}>
          <div className="tooltip-container" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '0.5rem', cursor: 'help' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', borderBottom: '1px dotted var(--text-muted)' }}>{isEn ? 'Debt-to-Income' : 'عبء الدين'} <Info size={14} /></span>
            <div className="tooltip-text" style={{ fontSize: '0.85rem' }}>
              <strong>{isEn ? 'Standard: Ideal <36%; Danger >43%' : 'المعيار: ممتاز <36%، خطر >43%'}</strong>
              <br/><span style={{ opacity: 0.8 }}>{isEn ? 'Measures debt pressure on your income.' : 'تحذر المستخدم إذا تجاوزت ديونه النسبة الآمنة من دخله.'}</span>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, color: getDtiColor(dtiRatio) }}>{dtiRatio !== null ? dtiRatio.toFixed(1) + '%' : '-'}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            {dtiRatio === null
              ? (isEn ? 'Total Monthly Debt ÷ Gross Monthly Income (requires income input)' : 'إجمالي الديون الشهرية ÷ إجمالي الدخل (يتطلب إدخال الدخل)')
              : (isEn ? 'Total Monthly Debt ÷ Gross Monthly Income' : 'إجمالي الديون الشهرية ÷ إجمالي الدخل')}
          </div>
          <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', margin: '0.75rem 0' }}><div style={{ height: '100%', width: `${Math.max(0, Math.min(100, dtiRatio || 0))}%`, background: getDtiColor(dtiRatio), borderRadius: '3px', transition: '0.5s' }}></div></div>
        </div>

        {/* 3. Savings Ratio */}
        <div className="glass-panel" style={{ padding: '1.25rem', border: `1px solid ${getSavingsColor(savingsRatio)}33` }}>
          <div className="tooltip-container" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '0.5rem', cursor: 'help' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', borderBottom: '1px dotted var(--text-muted)' }}>{isEn ? 'Savings Ratio' : 'نسبة الادخار'} <Info size={14} /></span>
            <div className="tooltip-text" style={{ fontSize: '0.85rem' }}>
              <strong>{isEn ? 'Standard: 20% for Savings/Investment' : 'المعيار: 20% للادخار والاستثمار'}</strong>
              <br/><span style={{ opacity: 0.8 }}>{isEn ? 'Measures wealth-building speed.' : 'تشجع على ادخار نسبة كافية من الدخل لتسريع بناء الثروة.'}</span>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, color: getSavingsColor(savingsRatio) }}>{savingsRatio.toFixed(1)}%</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Monthly Savings ÷ Gross Monthly Income' : 'الادخار الشهري ÷ إجمالي الدخل'}</div>
          <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', margin: '0.75rem 0' }}><div style={{ height: '100%', width: `${Math.max(0, Math.min(100, (savingsRatio/20)*100))}%`, background: getSavingsColor(savingsRatio), borderRadius: '3px', transition: '0.5s' }}></div></div>
        </div>

        {/* 4. Net Worth Progress */}
        <div className="glass-panel" style={{ padding: '1.25rem', border: `1px solid ${nwProgress >= 0 ? 'var(--accent-save)' : 'var(--danger)'}33` }}>
          <div className="tooltip-container" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '0.5rem', cursor: 'help' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', borderBottom: '1px dotted var(--text-muted)' }}>{isEn ? 'Net Worth' : 'صافي الثروة'} <Info size={14} /></span>
            <div className="tooltip-text" style={{ fontSize: '0.85rem' }}>
              <strong>{isEn ? 'Standard: Should trend upward annually' : 'المعيار: يجب أن تنمو وتصعد سنوياً'}</strong>
              <br/><span style={{ opacity: 0.8 }}>{isEn ? 'The true measure of your wealth.' : 'المقياس الحقيقي لثروتك ومدى تقدمك المالي.'}</span>
            </div>
          </div>
          <div className={FINANCE_TONE_CLASSES[toneForAmount(nwProgress, { zeroIsNeutral: true })]} style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800 }}>{formatCurrency(nwProgress, currency)}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Total Assets - Total Liabilities' : 'الأصول الكلية - الالتزامات الكلية'}</div>
          <div style={{ height: '6px', background: 'transparent', borderRadius: '3px', margin: '0.75rem 0' }}></div>
        </div>

        {/* 5. Solvency Ratio */}
        <div className="glass-panel" style={{ padding: '1.25rem', border: `1px solid ${getSolvColor(solvRatio)}33` }}>
          <div className="tooltip-container" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '0.5rem', cursor: 'help' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', borderBottom: '1px dotted var(--text-muted)' }}>{isEn ? 'Solvency Ratio' : 'نسبة الملاءة'} <Info size={14} /></span>
            <div className="tooltip-text" style={{ fontSize: '0.85rem' }}>
              <strong>{isEn ? 'Standard: Ideally >50%' : 'المعيار: يفضل أكثر من 50%'}</strong>
              <br/><span style={{ opacity: 0.8 }}>{isEn ? 'Measures actual ownership vs. debt-financed assets.' : 'توضح كم يملك المستخدم فعلياً من أصوله غير ممولة بالديون.'}</span>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, color: getSolvColor(solvRatio) }}>{solvRatio.toFixed(1)}%</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Net Worth ÷ Total Assets' : 'الثروة الصافية ÷ إجمالي الأصول'}</div>
          <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', margin: '0.75rem 0' }}><div style={{ height: '100%', width: `${Math.max(0, Math.min(100, solvRatio))}%`, background: getSolvColor(solvRatio), borderRadius: '3px', transition: '0.5s' }}></div></div>
        </div>

        {/* 6. Investment Assets Ratio */}
        <div className="glass-panel" style={{ padding: '1.25rem', border: `1px solid ${getInvColor(invRatio)}33` }}>
          <div className="tooltip-container" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '0.5rem', cursor: 'help' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', borderBottom: '1px dotted var(--text-muted)' }}>{isEn ? 'Investment Assets Ratio' : 'الأصول الاستثمارية'} <Info size={14} /></span>
            <div className="tooltip-text" style={{ fontSize: '0.85rem' }}>
              <strong>{isEn ? 'Standard: Target 50% near retirement' : 'المعيار: استهدف 50% مع اقتراب التقاعد'}</strong>
              <br/><span style={{ opacity: 0.8 }}>{isEn ? 'Measures working capital vs. personal assets.' : 'تقيس مدى فاعلية الثروة في توليد دخل سلبي.'}</span>
              <br/><br/>
              <span style={{ color: getInvColor(invRatio), fontWeight: 'bold' }}>{isEn ? 'Status' : 'التقييم'}: {invRatio >= 50 ? (isEn ? 'Stable' : 'مستقر') : (isEn ? 'High Risk' : 'مخاطرة عالية')}</span>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, color: getInvColor(invRatio) }}>{invRatio.toFixed(1)}%</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Total Investments (excl. foreign assets) ÷ Net Worth' : 'إجمالي الاستثمارات (باستثناء الأصول الأجنبية) ÷ الثروة الصافية'}</div>
          <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', margin: '0.75rem 0' }}><div style={{ height: '100%', width: `${Math.max(0, Math.min(100, invRatio))}%`, background: getInvColor(invRatio), borderRadius: '3px', transition: '0.5s' }}></div></div>
        </div>

      </div>

      {/* ASSET ALLOCATION PIECHART */}
      <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '3rem', justifyContent: 'center' }}>
        <div style={{ textAlign: isEn ? 'left' : 'right', minWidth: '250px', flex: 1 }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><PieChartIcon size={20} /> {isEn ? 'Asset Allocation' : 'توزيع الأصول'}</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{isEn ? 'See how your wealth is distributed across different asset classes.' : 'تعرف على نسبة تركز ثروتك في كل فئة من فئات الأصول.'}</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-green)' }}></span><span style={{ fontSize: '0.9rem' }}>{isEn ? 'Liquid Assets' : 'السيولة'}</span></div>
              <strong style={{ fontSize: '0.9rem' }}>{tA > 0 ? ((liq/tA)*100).toFixed(1) : 0}%</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-blue)' }}></span><span style={{ fontSize: '0.9rem' }}>{isEn ? 'Investments' : 'الاستثمارات'}</span></div>
              <strong style={{ fontSize: '0.9rem' }}>{tA > 0 ? ((inv/tA)*100).toFixed(1) : 0}%</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-gold)' }}></span><span style={{ fontSize: '0.9rem' }}>{isEn ? 'Real Estate' : 'العقار'}</span></div>
              <strong style={{ fontSize: '0.9rem' }}>{tA > 0 ? ((re/tA)*100).toFixed(1) : 0}%</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-dash)' }}></span><span style={{ fontSize: '0.9rem' }}>{isEn ? 'Personal Property' : 'ممتلكات عينية'}</span></div>
              <strong style={{ fontSize: '0.9rem' }}>{tA > 0 ? ((pp/tA)*100).toFixed(1) : 0}%</strong>
            </div>
            {foreignSumA > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-purple, #8b5cf6)' }}></span><span style={{ fontSize: '0.9rem' }}>{isEn ? 'Foreign Assets' : 'أصول أجنبية'}</span></div>
                <strong style={{ fontSize: '0.9rem' }}>{tA > 0 ? ((foreignSumA/tA)*100).toFixed(1) : 0}%</strong>
              </div>
            )}
          </div>
        </div>
        
        <div style={{ width: '100%', maxWidth: '250px', height: '250px', flex: 1, minWidth: 0 }}>
          {tA > 0 ? (
            <div className="min-w-0 w-full" style={{ width: '100%', height: 250, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height={250} minWidth={1} minHeight={1} initialDimension={{ width: 250, height: 250 }}>
              <PieChart>
                <Pie
                  data={[
                    { name: isEn ? 'Liquid Assets' : 'السيولة', value: liq, color: 'var(--accent-green)' },
                    { name: isEn ? 'Investments' : 'الاستثمارات', value: inv, color: 'var(--accent-blue)' },
                    { name: isEn ? 'Real Estate' : 'العقار', value: re, color: 'var(--accent-gold)' },
                    { name: isEn ? 'Personal Property' : 'ممتلكات عينية', value: pp, color: 'var(--accent-dash)' },
                    { name: isEn ? 'Foreign Assets' : 'أصول أجنبية', value: foreignSumA, color: 'var(--accent-purple, #8b5cf6)' }
                  ].filter(d => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={2}
                  dataKey="value"
                  label={false}
                >
                  {[
                    { name: isEn ? 'Liquid Assets' : 'السيولة', value: liq, color: 'var(--accent-green)' },
                    { name: isEn ? 'Investments' : 'الاستثمارات', value: inv, color: 'var(--accent-blue)' },
                    { name: isEn ? 'Real Estate' : 'العقار', value: re, color: 'var(--accent-gold)' },
                    { name: isEn ? 'Personal Property' : 'ممتلكات عينية', value: pp, color: 'var(--accent-dash)' },
                    { name: isEn ? 'Foreign Assets' : 'أصول أجنبية', value: foreignSumA, color: 'var(--accent-purple, #8b5cf6)' }
                  ].filter(d => d.value > 0).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="var(--bg-primary)" strokeWidth={3} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => formatCurrency(value, currency)}
                  contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '0.85rem' }}
                  itemStyle={{ color: 'var(--text-primary)' }}
                />
              </PieChart>
            </ResponsiveContainer>
</div>
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              {isEn ? 'Add assets to see allocation' : 'أضف أصولاً لرؤية التوزيع'}
            </div>
          )}
        </div>
      </div>

      {/* EMERGENCY FUND TRACKER */}
      <hr style={{ border: 'none', borderTop: '2px dashed var(--border)', margin: '2rem 0' }} />
      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><ShieldAlert size={20} /> {isEn ? 'Emergency Fund & Catastrophe Shield' : 'درع الطوارئ والعجز الكامل وفقدان الوظيفة'}</h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.25rem', borderRadius: 'var(--radius)' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{isEn ? 'Lost Job Coverage' : 'سنوات النجاة (وفقد الوظيفة)'}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{ljR !== null ? `${ljR.toFixed(1)} ${isEn ? 'Years' : 'سنوات'}` : '-'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              <span style={{ color: ljR >= 1 ? 'var(--accent-protect)' : 'var(--danger)', fontWeight: 'bold' }}>
                {ljR !== null ? (ljR >= 1 ? <CheckCircle size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '4px' }} /> : <AlertTriangle size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '4px' }} />) : ''}
              </span>
              {isEn ? 'Target: >1 Year' : 'المستهدف: أكثر من سنة'}
            </div>
          </div>
          
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.25rem', borderRadius: 'var(--radius)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{isEn ? 'Catastrophe Coverage' : 'غطاء أمان الأسرة (Life Ins)'}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{liR !== null ? `${liR.toFixed(1)}x ${isEn ? 'Years' : 'سنوات'}` : '-'}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{isEn ? 'Your Life Insurance Payout:' : 'مبلغ تأمين الحياة المتوقع لك:'}</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FinancialNumberInput min={0} max={9999999} placeholder="0" value={lifeIns === 0 ? '' : lifeIns} onChange={e => {
                  const val = Number(e.target.value);
                  if (val < 0) { addToast(isEn ? 'Negative values are not allowed.' : 'لا يمكن وضع قيمة سالبة.', 'error'); return; }
                  hasUserEditedRef.current = true;
                  setLifeIns(Math.min(9999999, Math.max(0, Number.isFinite(val) ? val : 0)));
                }} style={{ padding: '0.5rem', width: '100%', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }} />
              </div>
            </div>
          </div>

        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.5rem' }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{isEn ? 'Emergency Fund Liquidity' : 'مخزون الطوارئ النقدي'}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{isEn ? 'Liquid Assets ÷ Monthly Expenses' : 'هذا المؤشر يخبرك كم شهر يمكنك الصمود نقداً'}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{isEn ? 'Target' : 'الهدف'}:</span>
              <FinancialNumberInput formatAs="number" min={0} max={120} value={efTgt === 0 ? '' : efTgt} onChange={e => {
                const val = Number(e.target.value);
                if (val < 0) { addToast(isEn ? 'Negative values are not allowed.' : 'لا يمكن وضع قيمة سالبة.', 'error'); return; }
                hasUserEditedRef.current = true;
                setEfTgt(Math.min(120, Math.max(0, Number.isFinite(val) ? val : 0)));
              }} style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', width: '60px', padding: '4px', textAlign: 'center' }} />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{isEn ? 'mo' : 'أشهر'}</span>
            </div>
          </div>

          <div style={{ height: '12px', background: 'var(--bg-input)', borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.min(100, (moCov / efTgt) * 100)}%`, background: moCov >= efTgt ? 'var(--accent-save)' : moCov >= efTgt/2 ? 'var(--accent-make)' : 'var(--danger)', transition: '1s' }}></div>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.8rem' }}>
            <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{moCov.toFixed(1)} {isEn ? 'Months saved' : 'أشهر محفوظة'}</div>
            <div style={{ color: neededEf > 0 ? 'var(--danger)' : 'var(--accent-save)', fontWeight: 'bold' }}>
              {neededEf > 0 ? `${formatCurrency(neededEf, currency)} ${isEn ? 'needed' : 'متبقي للهدف'}` : <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{isEn ? 'Target Achieved' : 'اكتمل الدرع'} <CheckCircle size={16} /></span>}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
