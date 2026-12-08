import React, { useState, useEffect, useRef } from 'react';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { formatCurrency, formatNum } from '@/shared/lib/utils/financeMath';
import { Flame, Plus, Trash2, TrendingDown, Target, Save, CheckCircle, AlertTriangle, ArrowRight, ArrowLeft } from 'lucide-react';
import { useToast } from '@/shared/lib/context/ToastContext';

export const MAX_PAYOFF_HORIZON_MONTHS = 600;

export function isPayoffScenarioResolvable(payoff, totalDebt = 0) {
  if ((Number(totalDebt) || 0) <= 0) return true;
  if (!payoff || payoff.resolvable === false) return false;
  return (
    Number.isFinite(payoff.months) &&
    payoff.months > 0 &&
    payoff.months <= MAX_PAYOFF_HORIZON_MONTHS &&
    Number.isFinite(payoff.interest) &&
    payoff.interest >= 0
  );
}

/**
 * @param {{
 *   sortedDebts?: Array<{ id?: number | string; name?: string; balance?: number; rate?: number; minPayment?: number; isExample?: boolean }>;
 *   payoff?: { months: number; interest: number; resolvable?: boolean; blockingDebt?: any } | null;
 *   extraPayment?: number;
 *   totalDebt?: number;
 *   currency?: string;
 *   isEn?: boolean;
 * }} [options]
 */
export function getSnowballCoachingPlan(options = {}) {
  const {
    sortedDebts = [],
    payoff = null,
    extraPayment = 0,
    totalDebt = 0,
    currency = 'KWD',
    isEn = false,
  } = options || {};
  const activeDebts = (sortedDebts || []).filter(d => !d?.isExample && (Number(d?.balance) || 0) > 0);
  const effectiveTotalDebt = (Number(totalDebt) || 0) > 0
    ? Number(totalDebt)
    : activeDebts.reduce((sum, d) => sum + (Number(d.balance) || 0), 0);

  if (activeDebts.length === 0 || effectiveTotalDebt <= 0) {
    return null;
  }

  const fallbackName = isEn ? 'Unnamed Debt' : 'دين غير مسمى';
  const resolvable = isPayoffScenarioResolvable(payoff, effectiveTotalDebt);

  if (!resolvable) {
    const underInterestDebt = activeDebts.find(
      d => (Number(d.minPayment) || 0) <= ((Number(d.balance) || 0) * (((Number(d.rate) || 0) / 100) / 12))
    );
    const focusDebt = payoff?.blockingDebt || underInterestDebt || activeDebts[0];
    const targetName = String(focusDebt?.name || '').trim() || fallbackName;
    return {
      mode: 'unresolvable',
      isWarning: true,
      focusDebt,
      targetName,
      label: isEn ? 'Payoff Blocker (Action Needed)' : 'الالتزام المُعطِّل للخطة:',
      message: isEn
        ? 'This debt will not be paid off at current payment levels — increase the monthly payment'
        : 'لن يختفي هذا الالتزام بمعدلات السداد الحالية — يلزم رفع الدفعة الشهرية',
    };
  }

  const targetDebt = activeDebts[0];
  const targetName = String(targetDebt?.name || '').trim() || fallbackName;
  const safeMin = Math.max(0, Number(targetDebt?.minPayment) || 0);
  const safeExtra = Math.max(0, Number(extraPayment) || 0);
  const targetMonthlyPayment = safeMin + safeExtra;
  const targetMonthlyInterest =
    Math.max(0, Number(targetDebt?.balance) || 0) * ((Math.max(0, Number(targetDebt?.rate) || 0) / 100) / 12);

  if (targetMonthlyPayment <= 0 || targetMonthlyPayment <= targetMonthlyInterest) {
    const rolloverSource = activeDebts.find(
      d =>
        d.id !== targetDebt.id &&
        (Number(d.minPayment) || 0) > ((Number(d.balance) || 0) * (((Number(d.rate) || 0) / 100) / 12))
    );

    if (!rolloverSource) {
      return {
        mode: 'unresolvable',
        isWarning: true,
        focusDebt: targetDebt,
        targetName,
        label: isEn ? 'Payoff Blocker (Action Needed)' : 'الالتزام المُعطِّل للخطة:',
        message: isEn
          ? 'This debt will not be paid off at current payment levels — increase the monthly payment'
          : 'لن يختفي هذا الالتزام بمعدلات السداد الحالية — يلزم رفع الدفعة الشهرية',
      };
    }

    const sourceName = String(rolloverSource?.name || '').trim() || fallbackName;
    return {
      mode: 'rollover_pending',
      isWarning: true,
      focusDebt: targetDebt,
      targetName,
      label: isEn ? 'Payoff Warning (Rollover Needed)' : 'تنبيه السداد (يتطلب ترحيل الفائض):',
      message: isEn
        ? `Current payment on "${targetName}" (${formatCurrency(targetMonthlyPayment, currency)}/mo) does not cover its monthly interest — it will only begin shrinking after "${sourceName}" clears and rolls over its installment. Increase your monthly payment to pay it down sooner.`
        : `الدفعة الحالية على "${targetName}" (${formatCurrency(targetMonthlyPayment, currency)} شهرياً) لا تغطي الفائدة الشهرية — لن يبدأ بالتناقص إلا بعد سداد "${sourceName}" وترحيل قسطه، أو ارفع الدفعة الشهرية الآن.`,
    };
  }

  return {
    mode: 'attack',
    isWarning: false,
    focusDebt: targetDebt,
    targetName,
    label: isEn ? 'Focus Order (Snowball Target)' : 'ترتيب الهجوم الآن:',
    message: activeDebts.length > 1
      ? (isEn
          ? `Pay the minimum on everything else. Attack "${targetName}" with ${formatCurrency(targetMonthlyPayment, currency)}/mo until it's gone!`
          : `ادفع الحد الأدنى للبقية. سدد "${targetName}" بقيمة ${formatCurrency(targetMonthlyPayment, currency)} شهرياً حتى يختفي تماماً!`)
      : (isEn
          ? `Attack "${targetName}" with ${formatCurrency(targetMonthlyPayment, currency)}/mo until it's gone!`
          : `سدد "${targetName}" بقيمة ${formatCurrency(targetMonthlyPayment, currency)} شهرياً حتى يختفي تماماً!`),
  };
}

export function calculateSnowballPayoff(debtsInput = [], extraPayment = 0) {
  const validDebts = (debtsInput || []).filter(d => !d?.isExample && (Number(d?.balance) || 0) > 0);
  const sortedDebts = [...validDebts].sort((a, b) => Number(a.balance) - Number(b.balance));
  const totalDebt = sortedDebts.reduce((sum, d) => sum + (Number(d.balance) || 0), 0);
  if (totalDebt <= 0) return { months: 0, interest: 0, resolvable: true, blockingDebt: null };

  let months = 0;
  let currentDebts = sortedDebts.map(d => ({
    ...d,
    balance: Math.min(9999999, Math.max(0, Number(d.balance) || 0)),
    rate: Math.min(100, Math.max(0, Number(d.rate) || 0)),
    minPayment: Math.min(9999999, Math.max(0, Number(d.minPayment) || 0)),
  }));
  let extra = Math.min(9999999, Math.max(0, Number(extraPayment) || 0));
  let totalInterestPaid = 0;
  let failsafe = 0;

  const zeroMinDebt = currentDebts.find(d => d.minPayment <= 0);
  if (zeroMinDebt) {
    return { months: -1, interest: -1, resolvable: false, blockingDebt: zeroMinDebt };
  }

  const totalInitialMonthly = currentDebts.reduce((s, d) => s + d.minPayment, 0) + extra;
  if (totalInitialMonthly <= 0) {
    return { months: -1, interest: -1, resolvable: false, blockingDebt: currentDebts[0] || null };
  }

  // Mathematical ceiling check: even after all other debts roll their minimums into a single debt,
  // total monthly payment can never exceed totalInitialMonthly. If any debt's monthly interest alone
  // already equals or exceeds totalInitialMonthly, it can never amortize.
  const mathematicallyUnpayableDebt = currentDebts.find(
    d => d.rate > 0 && (d.balance * ((d.rate / 100) / 12)) >= totalInitialMonthly
  );
  if (mathematicallyUnpayableDebt) {
    return { months: -1, interest: -1, resolvable: false, blockingDebt: mathematicallyUnpayableDebt };
  }

  while (currentDebts.length > 0 && failsafe < MAX_PAYOFF_HORIZON_MONTHS) {
    failsafe++;
    months++;
    let freedUpMin = 0;
    let anyPrincipalPaid = false;
    let extraToApply = extra;

    for (let i = 0; i < currentDebts.length; i++) {
      let d = currentDebts[i];

      if (d.balance <= 0) {
        d.paidOff = true;
        continue;
      }

      let interest = d.balance * ((d.rate / 100) / 12);
      if (d.rate > 0 && interest >= totalInitialMonthly) {
        return { months: -1, interest: -1, resolvable: false, blockingDebt: d };
      }

      let payment = d.minPayment + extraToApply;

      if (payment > interest) {
        anyPrincipalPaid = true;
      }

      totalInterestPaid += interest;
      extraToApply = 0;

      let totalRequired = d.balance + interest;

      if (payment >= totalRequired) {
        let leftover = payment - totalRequired;
        extraToApply += leftover;
        freedUpMin += d.minPayment;
        d.balance = 0;
        d.paidOff = true;
      } else {
        d.balance = totalRequired - payment;
      }

      if (!Number.isFinite(d.balance) || !Number.isFinite(totalInterestPaid)) {
        return { months: -1, interest: -1, resolvable: false, blockingDebt: d };
      }
    }

    if (!anyPrincipalPaid) {
      const blocking = currentDebts.find(d => !d.paidOff) || sortedDebts[0] || null;
      return { months: -1, interest: -1, resolvable: false, blockingDebt: blocking };
    }

    extra += freedUpMin;
    currentDebts = currentDebts.filter(d => !d.paidOff);
  }

  if (failsafe >= MAX_PAYOFF_HORIZON_MONTHS || currentDebts.length > 0) {
    return { months: -1, interest: -1, resolvable: false, blockingDebt: currentDebts[0] || sortedDebts[0] || null };
  }

  return { months, interest: totalInterestPaid, resolvable: true, blockingDebt: null };
}

export default function DebtDestroyer() {
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const { lang } = useLanguage();
  const { currentUser } = useAuth();
  const { financialData, isDataLoading, updateFinancialData, updateExerciseData, updateExerciseDataSync, saveFinancialDataImmediate } = useFinanceData();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  
  const settings = financialData?.settings || {};
  const currency = settings.currencySymbol || 'KWD';
  const isDemo = isDemoUser(settings.firstName);
  const activeUserKey = currentUser?.id || currentUser?.name || '';
  
  // Load debts from Zustand store
  const allStoreDebts = useFinanceStore(state => state.debts);
  const storeDebts = allStoreDebts.filter(d => !d.isExample);
  const updateStoreDebts = useFinanceStore(state => state.updateDebts);
  
  // Still keep extraPayment in Context or local state as it's specific to this module's calculation
  const [localExtraState, setLocalExtraState] = useState({ userKey: activeUserKey, value: null });
  const extraPayment =
    localExtraState.userKey === activeUserKey && localExtraState.value !== null
      ? localExtraState.value
      : (Number(financialData?.debtDestroyer?.extraPayment) || 0);
  const hasUserEditedRef = useRef(false);
  const isHydratedRef = useRef(false);
  const ownerKeyRef = useRef(activeUserKey);

  // Q1 Cross-Account Guard: reset local refs whenever active user changes
  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      ownerKeyRef.current = activeUserKey;
      hasUserEditedRef.current = false;
      isHydratedRef.current = false;
    }
  }, [activeUserKey]);

  // Hydrate store from financialData.debtDestroyer on initial load if Zustand store is empty and not explicitly cleared
  useEffect(() => {
    if (isDataLoading || isHydratedRef.current) return;
    isHydratedRef.current = true;
    const dd = financialData?.debtDestroyer;
    const realDebts = Array.isArray(dd?.debts) ? dd.debts.filter(d => !d.isExample) : [];
    if (allStoreDebts.length === 0 && !dd?.cleared && realDebts.length > 0) {
      updateStoreDebts(realDebts);
    }
  }, [isDataLoading, financialData, allStoreDebts.length, updateStoreDebts]);

  const syncDebtStateToContext = (nextAllDebts, nextExtra) => {
    hasUserEditedRef.current = true;
    const cleanDebts = (nextAllDebts || []).filter(d => !d.isExample);
    const payload = {
      debts: cleanDebts,
      extraPayment: nextExtra,
      cleared: cleanDebts.length === 0,
      userEdited: true,
    };
    if (updateExerciseData) {
      updateExerciseData('debtDestroyer', payload);
    } else if (updateFinancialData) {
      updateFinancialData('debtDestroyer', payload);
    }
  };

  const stateRef = useRef({ storeDebts, extraPayment });
  const nextDebtIdRef = useRef(1000);
  useEffect(() => {
    stateRef.current = { storeDebts, extraPayment };
  }, [storeDebts, extraPayment]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!hasUserEditedRef.current || !updateExerciseDataSync) return;
      if (typeof window !== 'undefined' && window.isSwitchingUser) return;
      // Never flush Account A's debts on logout or after switching to Account B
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
      updateExerciseDataSync('debtDestroyer', {
        debts: s.storeDebts,
        extraPayment: s.extraPayment,
        cleared: s.storeDebts.length === 0,
        userEdited: true,
      });
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      handleBeforeUnload();
    };
  }, [updateExerciseDataSync]);

  const handleAddDebt = () => {
    const maxExistingId = allStoreDebts.reduce((max, d) => Math.max(max, Number(d.id) || 0), 0);
    nextDebtIdRef.current = Math.max(nextDebtIdRef.current + 1, maxExistingId + 1);
    const nextDebts = [...allStoreDebts, { id: nextDebtIdRef.current, name: '', balance: 0, rate: 0, minPayment: 0 }];
    updateStoreDebts(nextDebts);
    syncDebtStateToContext(nextDebts, extraPayment);
  };

  const handleUpdate = (id, field, value) => {
    const nextDebts = allStoreDebts.map(d => {
      if (d.id !== id) return d;
      let val = field === 'name' ? value : (Number(value) || 0);
      if (field === 'balance' || field === 'minPayment' || field === 'rate') {
        const upperBound = field === 'rate' ? 100 : 9999999;
        val = Math.min(upperBound, Math.max(0, Number(val) || 0));
      }
      return { ...d, [field]: val };
    });
    updateStoreDebts(nextDebts);
    syncDebtStateToContext(nextDebts, extraPayment);
  };

  const handleRemove = (id) => {
    const nextDebts = allStoreDebts.filter(d => d.id !== id);
    updateStoreDebts(nextDebts);
    syncDebtStateToContext(nextDebts, extraPayment);
  };

  const handleExtraPaymentChange = (nextExtra) => {
    setLocalExtraState({ userKey: activeUserKey, value: nextExtra });
    syncDebtStateToContext(allStoreDebts, nextExtra);
  };

  const handleSave = async () => {
    const payload = { debts: storeDebts, extraPayment, cleared: storeDebts.length === 0, userEdited: true };
    if (saveFinancialDataImmediate) { const res = await saveFinancialDataImmediate('debtDestroyer', payload); if (res && res.synced === false) { addToast(isEn ? 'Debt plan saved locally (Cloud sync unavailable)' : 'تم حفظ خطة السداد محلياً (تعذر المزامنة السحابية)', 'warning'); return; } } else { updateFinancialData('debtDestroyer', payload); }
    addToast(isEn ? 'Debt plan saved successfully!' : 'تم حفظ خطة التخلص من الديون!', 'success');
  };

  // Sort debts by balance (Snowball Method)
  const sortedDebts = [...storeDebts].sort((a, b) => Number(a.balance) - Number(b.balance));
  const totalDebt = storeDebts.reduce((sum, d) => sum + Math.min(9999999, Math.max(0, Number(d.balance) || 0)), 0);
  const totalMinPayment = storeDebts.reduce((sum, d) => (Number(d.balance) > 0 ? sum + Math.min(9999999, Math.max(0, Number(d.minPayment) || 0)) : sum), 0);

  const payoff = calculateSnowballPayoff(storeDebts, extraPayment);
  const isResolvable = isPayoffScenarioResolvable(payoff, totalDebt);
  const coachingPlan = getSnowballCoachingPlan({
    sortedDebts,
    payoff,
    extraPayment,
    totalDebt,
    currency,
    isEn,
  });
  const yearsToPayoff = totalDebt === 0 ? '0' : isResolvable ? formatNum(payoff.months / 12, 1) : '∞';

  return (
    <div className="animate-fade-in-up screen-container" style={{ maxWidth: '1000px' }}>
      
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '-1rem', position: 'relative', zIndex: 50 }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold', textDecoration: 'none' }} className="hover-effect">
          {isEn ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {isEn ? 'Back to Dashboard' : 'العودة للداشبورد'}
        </Link>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
          <Flame size={40} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', marginBottom: '1rem', color: 'var(--text-primary)' }}>
          {isEn ? 'Debt Destroyer (Snowball)' : 'مُدمّر الديون (كرة الثلج)'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto' }}>
          {isEn 
            ? 'Knock out your debts one by one using the famous Snowball Strategy.' 
            : 'تخلص من التزاماتك للأبد باستخدام استراتيجية "كرة الثلج" الشهيرة (سداد الأصغر أولاً).'}
        </p>
      </div>

      {/* Summary Widget */}
      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', display: 'flex', flexWrap: 'wrap', gap: '2rem', background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.05), transparent)' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{isEn ? 'Total Debt' : 'إجمالي الديون'}</div>
          <div style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)', fontWeight: 'bold', color: 'var(--danger)' }}>{formatCurrency(totalDebt, currency)}</div>
        </div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{isEn ? 'Monthly Minimums' : 'إجمالي الأقساط الأدنى'}</div>
          <div style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)', fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatCurrency(totalMinPayment, currency)}</div>
        </div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{isEn ? 'Debt-Free In' : 'التحرر من الديون خلال'}</div>
          <div style={{ fontSize: (totalDebt === 0 || !isResolvable) ? '1.75rem' : '2.5rem', fontFamily: 'var(--font-display)', fontWeight: 'bold', color: 'var(--save)' }}>
            {totalDebt === 0 ? (isEn ? 'Debt Free!' : 'متحرر من الديون!') : !isResolvable ? (isEn ? 'Never (Increase Payments)' : 'أبدًا (زد الدفعات)') : `${yearsToPayoff} ${isEn ? 'Yrs' : 'سنة'}`}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        
        {/* Left Col: Debts Input */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
            <Target size={20} color="var(--danger)" /> {isEn ? 'Your Debt Arsenal' : 'قائمة الديون المتبقية'}
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxHeight: '500px', overflowY: 'auto', paddingRight: '0.5rem' }} className="custom-scroll">
            {storeDebts.map((d, index) => (
              <div key={d.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'var(--bg-card)', padding: '1rem', borderRadius: 'var(--radius)', border: '1px solid var(--glass-border)' }}>
                
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <div style={{ 
                    background: (coachingPlan ? coachingPlan.focusDebt?.id === d.id : index === 0) ? 'var(--danger)' : 'var(--bg-input)', 
                    color: (coachingPlan ? coachingPlan.focusDebt?.id === d.id : index === 0) ? '#fff' : 'var(--text-secondary)', 
                    border: `1px solid ${(coachingPlan ? coachingPlan.focusDebt?.id === d.id : index === 0) ? 'var(--danger)' : 'var(--border)'}`,
                    width: '24px', 
                    height: '24px', 
                    borderRadius: '50%', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    fontSize: '0.8rem', 
                    fontWeight: 'bold',
                    flexShrink: 0 
                  }}>
                    {index + 1}
                  </div>
                  <input type="text" className="input-field" placeholder={isEn ? "Debt Name" : "اسم الدين"} value={d.name} onChange={(e) => handleUpdate(d.id, 'name', e.target.value)} style={{ flex: 1, padding: '0.5rem' }} />
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => handleRemove(d.id)} 
                    aria-label={isEn ? "Delete debt" : "حذف الدين"}
                    title={isEn ? "Delete debt" : "حذف الدين"}
                    style={{ padding: '10px', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', borderColor: 'transparent', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Balance' : 'المتبقي'}</label>
                    <FinancialNumberInput min={0} max={9999999} aria-label={isEn ? 'Balance' : 'المتبقي'} className="input-field" value={d.balance ?? ''} onChange={e => handleUpdate(d.id, 'balance', e.target.value)} style={{ padding: '0.5rem', color: 'var(--danger)', fontWeight: 'bold' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Rate %' : 'الفائدة %'}</label>
                    <FinancialNumberInput min={0} max={100} aria-label={isEn ? 'Rate %' : 'الفائدة %'} formatAs="number" className="input-field" value={d.rate ?? ''} onChange={e => handleUpdate(d.id, 'rate', e.target.value)} style={{ padding: '0.5rem' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Min Pmt' : 'القسط الأدنى'}</label>
                    <FinancialNumberInput min={0} max={9999999} aria-label={isEn ? 'Min Pmt' : 'القسط الأدنى'} className="input-field" value={d.minPayment ?? ''} onChange={e => handleUpdate(d.id, 'minPayment', e.target.value)} style={{ padding: '0.5rem' }} />
                    {Number(d.balance) > 0 && Number(d.minPayment || 0) === 0 && (
                      <span style={{ fontSize: '0.65rem', color: isResolvable ? 'var(--accent-gold)' : 'var(--danger)', display: 'block', marginTop: '2px', fontWeight: 600 }}>
                        {isResolvable
                          ? (isEn ? '⏳ Clears via snowball rollover' : '⏳ يُسدد بعد ترحيل الفائض')
                          : (isEn ? '⚠️ 0 pmt: infinite debt' : '⚠️ القسط 0: سداد لا نهائي')}
                      </span>
                    )}
                    {Number(d.balance) > 0 && Number(d.minPayment || 0) > 0 && Number(d.minPayment) <= (Number(d.balance) * ((Number(d.rate || 0) / 100) / 12)) && (
                      <span style={{ fontSize: '0.65rem', color: 'var(--accent-gold)', display: 'block', marginTop: '2px', fontWeight: 600 }}>
                        {isResolvable
                          ? (isEn ? '⚠️ Min < interest (snowball covers)' : '⚠️ أقل من الفائدة (يغطيه فائض السداد)')
                          : (isEn ? '⚠️ Below interest' : '⚠️ أقل من الفائدة')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button className="btn btn-secondary" onClick={handleAddDebt} style={{ width: '100%', borderStyle: 'dashed' }}>
            <Plus size={16} /> {isEn ? 'Add Debt' : 'إضافة التزام آخر'}
          </button>
        </div>

        {/* Right Col: Strategy */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <div>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <TrendingDown size={20} color="var(--save)" /> {isEn ? 'Accelerate Payoff (The Snowball)' : '🔥 القوة الضاربة (تسريع السداد)'}
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: '1.6' }}>
              {isEn 
                ? "Every extra dollar saves you months of interest! How much extra can you commit monthly to crush your debt faster?" 
                : "كل دينار إضافي تدفعه اليوم، يختصر عليك أشهراً من الفوائد والهم! كم تستطيع أن تخصص شهرياً لسحق ديونك أسرع؟"}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--save)' }}>+</span>
              <FinancialNumberInput 
                min={0}
                max={9999999}
                aria-label={isEn ? 'Extra Monthly Payment' : 'دفعة إضافية شهرية'}
                className="input-field" 
                value={extraPayment ?? ''} 
                onChange={e => handleExtraPaymentChange(Math.min(9999999, Math.max(0, Number(e.target.value))))} 
                style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--save)', width: '140px', height: '60px', textAlign: 'center' }} 
              />
              <span style={{ color: 'var(--text-muted)' }}>/ {isEn ? 'mo' : 'شهر'}</span>
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>{isEn ? 'Strategy Visualization' : 'الخطة الزمنية المتوقعة'}</div>
            
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.75rem', fontSize: '0.9rem' }}>
                 <span>{isEn ? 'Total Interest Paid' : 'إجمالي الفوائد المدفوعة'}</span>
                 <span style={{ color: 'var(--danger)', fontWeight: 'bold', textAlign: 'end' }}>
                   {totalDebt === 0
                     ? formatCurrency(0, currency)
                     : !isResolvable
                       ? (isEn ? "Not calculable — current payment doesn't cover interest" : 'غير قابل للحساب — الدفعة الحالية لا تغطي الفائدة')
                       : formatCurrency(payoff.interest, currency)}
                 </span>
               </div>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.75rem', fontSize: '0.9rem' }}>
                 <span>{isEn ? 'Months to Freedom' : 'أشهر حتى التحرر'}</span>
                 <span style={{ color: 'var(--save)', fontWeight: 'bold', textAlign: 'end' }}>
                    {totalDebt === 0 
                      ? '0' 
                      : !isResolvable 
                        ? (isEn ? 'Never (Increase Payments)' : 'أبدًا (زد الدفعات)') 
                        : `${payoff.months} ${isEn ? 'Months' : 'شهر'}`}
                 </span>
               </div>
             </div>
            
            {coachingPlan && (
              <div
                role={coachingPlan.isWarning ? 'alert' : undefined}
                style={{
                  marginTop: '1.5rem',
                  ...(coachingPlan.isWarning
                    ? {
                        background: 'rgba(239, 68, 68, 0.06)',
                        border: '1px solid rgba(239, 68, 68, 0.35)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0.85rem 1rem',
                      }
                    : {}),
                }}
              >
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: coachingPlan.isWarning ? 'var(--danger)' : 'var(--text-muted)', fontWeight: coachingPlan.isWarning ? 700 : 600, marginBottom: '0.5rem' }}>
                  {coachingPlan.label}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                  {coachingPlan.isWarning ? (
                    <AlertTriangle size={16} color="var(--danger)" />
                  ) : (
                    <CheckCircle size={16} color="var(--save)" />
                  )}
                  <span>{coachingPlan.targetName}</span>
                </div>
                <p style={{ fontSize: '0.8rem', color: coachingPlan.isWarning ? 'var(--text-primary)' : 'var(--text-secondary)', marginTop: '0.5rem', lineHeight: 1.5, marginBottom: 0 }}>
                  {coachingPlan.message}
                </p>
              </div>
            )}
          </div>

          <div style={{ marginTop: 'auto' }}>
            <button className="btn btn-primary" onClick={handleSave} style={{ width: '100%' }}>
              <Save size={18} /> {isEn ? 'Save Plan' : 'حفظ خطة السداد'}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
