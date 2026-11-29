import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import React, { useState, useEffect, useRef } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { formatCurrency, MAX_FINANCIAL_ITEM, getIncFieldVal, getExpFieldVal } from '@/shared/lib/utils/financeMath';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';
import { Calendar, Sparkles } from 'lucide-react';
const MONTHS = [
  { id: 1, name: 'يناير', en: 'Jan' }, { id: 2, name: 'فبراير', en: 'Feb' }, { id: 3, name: 'مارس', en: 'Mar' },
  { id: 4, name: 'أبريل', en: 'Apr' }, { id: 5, name: 'مايو', en: 'May' }, { id: 6, name: 'يونيو', en: 'Jun' },
  { id: 7, name: 'يوليو', en: 'Jul' }, { id: 8, name: 'أغسطس', en: 'Aug' }, { id: 9, name: 'سبتمبر', en: 'Sep' },
  { id: 10, name: 'أكتوبر', en: 'Oct' }, { id: 11, name: 'نوفمبر', en: 'Nov' }, { id: 12, name: 'ديسمبر', en: 'Dec' }
];

const CATEGORIES = [
  { id: 'incJob', isIncome: true, name: 'Job Income', ar: 'الدخل الوظيفي', fields: ['salary', 'commissions', 'jobOther1', 'jobOther2'], customKey: 'incJob' },
  { id: 'incOther', isIncome: true, name: 'Other Income', ar: 'دخل إضافي', fields: ['dividends', 'interest', 'rental', 'freelance', 'other1', 'other2'], customKey: 'incOther' },
  { id: 'expTaxes', isIncome: false, name: 'Taxes', ar: 'الاستقطاعات', fields: ['fedTax', 'stateTax', 'ssTax', 'hcTax', 'otherTax'], customKey: 'expTaxes' },
  { id: 'expHousing', isIncome: false, name: 'Housing', ar: 'السكن', fields: ['rent', 'mortgage', 'utilities', 'cable', 'homeIns', 'propTax', 'homeMaint', 'furniture'], customKey: 'expHousing' },
  { id: 'expCar', isIncome: false, name: 'Transport', ar: 'المواصلات', fields: ['carPmt', 'carIns', 'carMaint', 'gas', 'parking', 'transit', 'transportOther'], customKey: 'expCar' },
  { id: 'expFood', isIncome: false, name: 'Food', ar: 'الطعام', fields: ['groceries', 'dining', 'coffee', 'otherFood'], customKey: 'expFood' },
  { id: 'expDebt', isIncome: false, name: 'Debt', ar: 'الديون', fields: ['otherLoans', 'studentLoans', 'ccInterest', 'otherDebt'], customKey: 'expDebt' },
  { id: 'expOther', isIncome: false, name: 'Other', ar: 'أخرى', fields: ['daycare', 'mobile', 'hobbies', 'clothing', 'pharmacy', 'otherExp1', 'otherExp2', 'booksEdu', 'tuition', 'otherEdu', 'movies', 'magazines', 'atmFees', 'lateFees', 'advisorFee', 'otherFees', 'donations', 'gifts', 'healthIns', 'dentalIns', 'doctor', 'gym', 'lifeIns', 'haircut', 'laundry', 'spa', 'petFood', 'petVet', 'electronics', 'apps', 'sporting', 'hotel', 'flights', 'travelActivities'], customKey: 'expOther' }
];

const EN_FIELD_NAMES = {
  salary: 'Salary', commissions: 'Commissions', jobOther1: 'Other Job 1', jobOther2: 'Other Job 2',
  dividends: 'Dividends', interest: 'Interest', rental: 'Rental', freelance: 'Freelance', other1: 'Other 1', other2: 'Other 2',
  fedTax: 'Federal Tax', stateTax: 'State Tax', ssTax: 'Social Security', hcTax: 'Health Care Tax', otherTax: 'Other Tax',
  rent: 'Rent', mortgage: 'Mortgage', utilities: 'Core Utilities (Electricity, Water, Waste)', cable: 'Home Internet & Subscriptions (Fixed, Streaming)', homeIns: 'Home Insurance', propTax: 'Property Tax', homeMaint: 'Home Maintenance', furniture: 'Furniture',
  carPmt: 'Car Payment', carIns: 'Car Insurance', carMaint: 'Car Maintenance', gas: 'Gas', parking: 'Parking', transit: 'Transit', transportOther: 'Other Transport',
  groceries: 'Groceries', dining: 'Dining', coffee: 'Coffee', otherFood: 'Other Food',
  otherLoans: 'Other Loans', studentLoans: 'Student Loans', ccInterest: 'Credit Card Interest', otherDebt: 'Other Debt',
  daycare: 'Daycare', mobile: 'Mobile Plans & Data', hobbies: 'Hobbies & Leisure', clothing: 'Clothing', pharmacy: 'Pharmacy', otherExp1: 'Other 1', otherExp2: 'Other 2', booksEdu: 'Books/Edu', tuition: 'Tuition', otherEdu: 'Other Edu', movies: 'Movies', magazines: 'Magazines', atmFees: 'ATM Fees', lateFees: 'Late Fees', advisorFee: 'Advisor Fee', otherFees: 'Other Fees', donations: 'Donations', gifts: 'Gifts', healthIns: 'Health Insurance', dentalIns: 'Dental Insurance', doctor: 'Doctor', gym: 'Gym', lifeIns: 'Life Insurance', haircut: 'Haircut', laundry: 'Laundry', spa: 'Spa', petFood: 'Pet Food', petVet: 'Pet Vet', electronics: 'Electronics', apps: 'Apps', sporting: 'Sporting', hotel: 'Hotel', flights: 'Flights', travelActivities: 'Travel Activities'
};

const AR_FIELD_NAMES = {
  salary: 'الراتب', commissions: 'عمولات', jobOther1: 'دخل وظيفي 1', jobOther2: 'دخل وظيفي 2',
  dividends: 'أرباح موزعة', interest: 'فوائد', rental: 'إيجارات', freelance: 'عمل حر', other1: 'أخرى 1', other2: 'أخرى 2',
  fedTax: 'ضريبة دخل', stateTax: 'ضريبة دولة', ssTax: 'تأمينات', hcTax: 'رعاية صحية', otherTax: 'ضرائب أخرى',
  rent: 'إيجار السكن', mortgage: 'قسط عقاري', utilities: 'المرافق الأساسية (كهرباء، ماء، نفايات)', cable: 'الإنترنت المنزلي والاشتراكات (إنترنت ثابت، اشتراكات منزلية)', homeIns: 'تأمين السكن', propTax: 'ضريبة عقار', homeMaint: 'صيانة', furniture: 'أثاث',
  carPmt: 'قسط سيارة', carIns: 'تأمين سيارة', carMaint: 'صيانة سيارة', gas: 'وقود', parking: 'مواقف', transit: 'مواصلات عامة', transportOther: 'مواصلات أخرى',
  groceries: 'مقاضي الجمعية', dining: 'مطاعم', coffee: 'قهوة', otherFood: 'طعام آخر',
  otherLoans: 'قروض أخرى', studentLoans: 'قروض دراسية', ccInterest: 'فوائد بطاقات', otherDebt: 'ديون أخرى',
  daycare: 'حضانة', mobile: 'باقات الموبايل والبيانات', hobbies: 'الهوايات والترفيه', clothing: 'ملابس', pharmacy: 'صيدلية', otherExp1: 'أخرى 1', otherExp2: 'أخرى 2', booksEdu: 'كتب', tuition: 'رسوم دراسية', otherEdu: 'تعليم آخر', movies: 'سينما', magazines: 'مجلات', atmFees: 'رسوم صراف', lateFees: 'غرامات', advisorFee: 'رسوم مستشار', otherFees: 'رسوم أخرى', donations: 'تبرعات', gifts: 'هدايا', healthIns: 'تأمين صحي', dentalIns: 'تأمين أسنان', doctor: 'طبيب', gym: 'نادي رياضي', lifeIns: 'تأمين حياة', haircut: 'حلاقة/صالون', laundry: 'مصبغة', spa: 'عناية شخصية', petFood: 'طعام حيوانات', petVet: 'بيطري', electronics: 'إلكترونيات', apps: 'تطبيقات', sporting: 'رياضة', hotel: 'فنادق', flights: 'طيران', travelActivities: 'أنشطة سفر'
};

const clampTrackerAmount = (val) => {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? Math.min(MAX_FINANCIAL_ITEM, n) : 0;
};

export default function AnnualTracker() {
  const { lang } = useLanguage() || {};
  const isEn = lang === 'en';
  const { financialData, updateExerciseData, updateExerciseDataSync, isDataLoading, privacyMode } = useFinanceData() || {};
  const settings = financialData?.settings || {};

  const incomeStatement = financialData?.incomeStatement || {};
  const targetIncome = incomeStatement.improvedIncome || incomeStatement.income || {};
  const targetExpenses = incomeStatement.improvedExpenses || incomeStatement.expenses || {};
  const customTarget = incomeStatement.custom || {};

  const targets = {};
  CATEGORIES.forEach(cat => {
    cat.fields.forEach(f => {
      const explicitTargetZero = Boolean(incomeStatement.explicitZeros?.[`${f}_target`]);
      if (explicitTargetZero) {
        targets[f] = 0;
        return;
      }
      const extras = f === 'utilities' ? ['water'] : f === 'cable' ? ['internet', 'streaming'] : [];
      targets[f] = cat.isIncome
        ? (getIncFieldVal(targetIncome, f) || getIncFieldVal(incomeStatement.income, f))
        : (getExpFieldVal(targetExpenses, f, extras) || getExpFieldVal(incomeStatement.expenses, f, extras));
    });
  });

  const [state, setState] = useState(() => {
    const raw = financialData?.annualTracker || { months: {} };
    const cleanMonths = {};
    Object.entries(raw.months || {}).forEach(([mId, mObj]) => {
      if (!mObj || typeof mObj !== 'object') return;
      const cleaned = {};
      Object.entries(mObj).forEach(([k, v]) => {
        if (v === '' || v === null || v === undefined) return;
        const parsed = Number(v);
        if (Number.isFinite(parsed) && parsed >= 0) {
          cleaned[k] = Math.min(MAX_FINANCIAL_ITEM, parsed);
        }
      });
      cleanMonths[mId] = cleaned;
    });
    return { ...raw, months: cleanMonths };
  });
  const currentUser = useAuthStore(state => state.currentUser);
  const activeUserKey = currentUser?.id || currentUser?.name || '';
  const [expandedCats, setExpandedCats] = useState({});
  const [isInitialized, setIsInitialized] = useState(!isDataLoading);
  const hasUserEditedRef = useRef(false);
  const ownerKeyRef = useRef(activeUserKey);

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const currentInput = e.target;
      const cell = currentInput.closest('td');
      const row = cell.closest('tr');
      const cellIndex = Array.from(row.children).indexOf(cell);
      const tbody = row.closest('tbody');
      const rows = Array.from(tbody.children);
      const currentRowIndex = rows.indexOf(row);
      
      let nextRowIndex = currentRowIndex + (e.shiftKey ? -1 : 1);
      while (nextRowIndex >= 0 && nextRowIndex < rows.length) {
        const targetCell = rows[nextRowIndex].children[cellIndex];
        if (targetCell) {
            const input = targetCell.querySelector('input');
            if (input) {
                input.focus();
                return;
            }
        }
        nextRowIndex += e.shiftKey ? -1 : 1;
      }
    }
  };

  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      ownerKeyRef.current = activeUserKey;
      hasUserEditedRef.current = false;
    }
    if (isDataLoading) return;
    if (hasUserEditedRef.current) return;
      const loadedState = financialData?.annualTracker || { months: {} };
      const newMonths = {};
      
      Object.keys(loadedState.months || {}).forEach(monthId => {
        const rawMonth = loadedState.months[monthId] || {};
        const mData = { ...rawMonth };
        if (mData.water > 0 || mData.internet > 0 || mData.streaming > 0) {
          mData.utilities = (Number(mData.utilities) || 0) + (Number(mData.water) || 0);
          mData.cable = (Number(mData.cable) || 0) + (Number(mData.internet) || 0) + (Number(mData.streaming) || 0);
          mData.water = 0;
          mData.internet = 0;
          mData.streaming = 0;
        }
        const cleanedMonth = {};
        Object.entries(mData).forEach(([k, v]) => {
          if (v === '' || v === null || v === undefined) return;
          const parsed = Number(v);
          if (Number.isFinite(parsed) && parsed >= 0) {
            cleanedMonth[k] = Math.min(MAX_FINANCIAL_ITEM, parsed);
          }
        });
        newMonths[monthId] = cleanedMonth;
      });
      
      setState({ ...loadedState, months: newMonths });
      setIsInitialized(true);

  }, [isDataLoading, financialData, activeUserKey]);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!isInitialized) return;
    
    // Ensure data persists even on fast unmounts or beforeunload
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
      updateExerciseDataSync('annualTracker', stateRef.current);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      handleBeforeUnload();
    };
  }, [isInitialized, updateExerciseDataSync]);

  // Handle normal background saving
  useEffect(() => {
    if (!isInitialized || !hasUserEditedRef.current) return;
    if (ownerKeyRef.current !== activeUserKey) return;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    updateExerciseData('annualTracker', state);
  }, [state, isInitialized, updateExerciseData, activeUserKey]);

  const toggleCat = (catId) => {
    setExpandedCats(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  const handleActualChange = (monthId, fieldKey, value) => {
    hasUserEditedRef.current = true;
    setState(prev => {
      const monthData = prev.months[monthId] || {};
      const parsed = parseFloat(value);
      const finalValue = (value === "" || Number.isNaN(parsed) || parsed < 0)
        ? ""
        : Math.min(MAX_FINANCIAL_ITEM, parsed);
      return {
        ...prev,
        months: {
          ...prev.months,
          [monthId]: {
            ...monthData,
            [fieldKey]: finalValue
          }
        }
      };
    });
  };

  const getTargetSum = (cat) => {
    let sum = cat.fields.reduce((acc, f) => acc + clampTrackerAmount(targets[f]), 0);
    const customs = customTarget[cat.customKey] || [];
    sum += customs.reduce((acc, c) => acc + clampTrackerAmount(c.impValue ?? c.value), 0);
    return sum;
  };

  const getActualDetailsSum = (cat, monthId) => {
    const monthData = state.months[monthId] || {};
    let sum = cat.fields.reduce((acc, f) => acc + clampTrackerAmount(monthData[f]), 0);
    const customs = customTarget[cat.customKey] || [];
    sum += customs.reduce((acc, c) => acc + clampTrackerAmount(monthData[`custom_${c.id}`]), 0);
    return sum;
  };

  const hasDetailsEntered = (cat, monthId) => {
    const monthData = state.months[monthId] || {};
    const hasField = cat.fields.some(f => monthData[f] !== undefined && monthData[f] !== "");
    const customs = customTarget[cat.customKey] || [];
    const hasCustom = customs.some(c => monthData[`custom_${c.id}`] !== undefined && monthData[`custom_${c.id}`] !== "");
    return hasField || hasCustom;
  };

  const getActualSum = (cat, monthId) => {
    const monthData = state.months[monthId] || {};
    if (hasDetailsEntered(cat, monthId)) {
      return getActualDetailsSum(cat, monthId);
    }
    const mainSum = monthData[`__main_${cat.id}`];
    return (mainSum !== undefined && mainSum !== "") ? clampTrackerAmount(mainSum) : 0;
  };

  const isMonthLogged = (monthId) => {
    return state.months[monthId] && Object.values(state.months[monthId]).some(v => v !== "" && v !== undefined && v !== null);
  };

  let totalVarIncome = 0;
  let totalVarExpense = 0;
  let loggedMonthsCount = 0;

  MONTHS.forEach(m => {
    if (isMonthLogged(m.id)) {
      loggedMonthsCount++;
      CATEGORIES.forEach(cat => {
        const target = getTargetSum(cat);
        const actual = getActualSum(cat, m.id);
        if (cat.isIncome) {
           totalVarIncome += (actual - target); 
        } else {
           totalVarExpense += (target - actual); 
        }
      });
    }
  });

  const ytdVariance = totalVarIncome + totalVarExpense;
  const currentYear = new Date().getFullYear();

  if (!isInitialized) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', color: 'var(--text-muted)' }}>
        {isEn ? 'Loading Annual Tracker...' : 'جاري تحميل المتتبع السنوي...'}
      </div>
    );
  }

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '100%', textAlign: isEn ? 'left' : 'right', paddingBottom: '4rem' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-dash)' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Calendar size={36} /> {isEn ? `Annual Budget Tracker - ${currentYear}` : `متتبع الميزانية السنوي لعام ${currentYear}`}</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: '1rem auto' }}>
            {isEn 
              ? 'Enter your actual numbers each month. Use the [+] button to break down specific categories, or input totals directly.'
              : 'أدخل أرقامك الفعلية لكل شهر. اضغط على زر [+] لفتح التفاصيل أو أدخل الإجمالي مباشرة في البند الرئيسي.'
            }
          </p>
        </header>

        {/* TOP METRICS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--accent-dash)', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Year-To-Date Variance' : 'محصلة الالتزام للعام بأكمله (Variance)'}</div>
            <div className={FINANCE_TONE_CLASSES[toneForAmount(ytdVariance, { zeroIsNeutral: true })]} style={{ fontSize: '2rem', fontWeight: 'bold' }}>
              {ytdVariance > 0 ? '+' : ''}{formatCurrency(ytdVariance, settings.currencySymbol || 'KWD', privacyMode)}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {loggedMonthsCount} {isEn ? 'Months Logged' : 'أشهر مسجلة'}
              {loggedMonthsCount > 0 && (
                ytdVariance > 0
                  ? (isEn ? ' (You are saving more than planned!)' : ' (أنت توفر أكثر مما خططت له!)')
                  : ytdVariance < 0
                    ? (isEn ? ' (You are overspending!)' : ' (لديك عجز في الميزانية!)')
                    : (isEn ? ' (Right on target!)' : ' (مطابق للخطة تماماً!)')
              )}
            </div>
          </div>
        </div>

        {/* SPREADSHEET WRAPPER */}
        <div className="glass-panel table-responsive" style={{ padding: '1px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1300px' }}>
            <thead>
              <tr>
                <th style={{ position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border)', borderRight: '2px solid var(--border)', padding: '1rem', width: '220px', textAlign: isEn ? 'left' : 'right' }}>
                  {isEn ? 'Category' : 'التصنيف البند'}
                </th>
                {MONTHS.map(m => (
                  <th key={m.id} colSpan={2} style={{ borderBottom: '2px solid var(--border)', borderRight: '1px solid var(--border)', padding: '0.5rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)' }}>
                    {isEn ? m.en : m.name}
                  </th>
                ))}
              </tr>
              <tr>
                <th style={{ position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', borderRight: '2px solid var(--border)' }}></th>
                {MONTHS.map(m => (
                  <td key={`sub-${m.id}`} colSpan={2} style={{ padding: 0, borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                      <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', borderRight: isEn ? '1px solid var(--border)' : 'none', borderLeft: isEn ? 'none' : '1px solid var(--border)' }}>
                        {isEn ? 'Target' : 'المخطط'}
                      </div>
                      <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--accent-dash)' }}>
                        {isEn ? 'Actual' : 'الفعلي'}
                      </div>
                    </div>
                  </td>
                ))}
              </tr>
            </thead>
            <tbody>
              {CATEGORIES.map(cat => {
                const isExpanded = expandedCats[cat.id];
                const customItems = customTarget[cat.customKey] || [];
                let catVariance = 0; let catLogged = false; MONTHS.forEach(m => { const mv = state.months[m.id]?.[`__main_${cat.id}`]; const hd = hasDetailsEntered(cat, m.id); if (hd || (mv !== undefined && mv !== "")) { catLogged = true; const t = getTargetSum(cat); const a = getActualSum(cat, m.id); catVariance += cat.isIncome ? (a - t) : (t - a); } }); const catIsFav = catVariance >= 0;
                
                return (
                  <React.Fragment key={cat.id}>
                    {/* MAIN CATEGORY ROW */}
                    <tr data-variance={catLogged ? (catIsFav ? 'favorable' : 'unfavorable') : 'neutral'} style={{ background: catLogged ? (catIsFav ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)') : 'transparent', borderBottom: '1px solid var(--border)' }}>
                      <td style={{ position: 'sticky', left: 0, zIndex: 10, background: cat.isIncome ? 'var(--bg-secondary)' : 'var(--bg-secondary)', borderRight: '2px solid var(--border)', padding: '0.8rem 1rem', fontWeight: 'bold' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <button aria-label={isEn ? "Toggle category" : "توسيع/طي"} onClick={() => toggleCat(cat.id)} style={{ background: 'var(--glass-bg)', border: '1px solid var(--border)', borderRadius: '4px', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '1.2rem' }}>
                            {isExpanded ? '-' : '+'}
                          </button>
                          <span style={{ color: catLogged ? (catIsFav ? 'var(--accent-save)' : 'var(--danger)') : 'var(--text-primary)' }}>{isEn ? cat.name : cat.ar}</span>
                        </div>
                      </td>
                      {MONTHS.map(m => {
                        const target = getTargetSum(cat);
                        const actual = getActualSum(cat, m.id);
                        const hasDetails = hasDetailsEntered(cat, m.id);
                        const mainValue = state.months[m.id]?.[`__main_${cat.id}`] ?? "";
                        const isFavorable = cat.isIncome
                          ? Number(actual) >= Number(target)
                          : (Number(target) > 0 ? Number(actual) <= Number(target) : Number(actual) === 0);
                        const activeBg = isFavorable ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)';
                        const activeBorder = isFavorable ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)';
                        
                        return (
                          <td key={`${cat.id}-${m.id}`} colSpan={2} style={{ padding: 0, borderRight: '1px solid var(--border)' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
                              <div style={{ padding: '0.8rem 0.5rem', textAlign: 'center', fontSize: '0.95rem', color: 'var(--text-secondary)', borderRight: isEn ? '1px dashed var(--border)' : 'none', borderLeft: isEn ? 'none' : '1px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {formatCurrency(target, '', privacyMode)}
                              </div>
                              <div style={{ padding: '0.4rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {hasDetails ? (
                                   <div style={{ width: '100%', padding: '0.4rem', background: activeBg, border: `1px solid ${activeBorder}`, borderRadius: '4px', textAlign: 'center', color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 'bold' }}>
                                     {formatCurrency(actual, '', privacyMode)}
                                   </div>
                                ) : (
                                   <FinancialNumberInput
                                     min={0}
                                     max={MAX_FINANCIAL_ITEM}
                                     allowNegative={false}
                                     formatAs="number"
                                     placeholder="0"
                                     value={mainValue}
                                     onChange={(e) => handleActualChange(m.id, `__main_${cat.id}`, e.target.value)}
                                     onKeyDown={handleKeyDown}
                                     style={{ 
                                       width: '100%', padding: '0.4rem', 
                                       background: mainValue !== "" ? activeBg : 'rgba(255,255,255,0.03)', 
                                       border: `1px solid ${mainValue !== "" ? activeBorder : 'var(--border)'}`, 
                                       borderRadius: '4px', textAlign: 'center', color: 'var(--text-primary)', outline: 'none', fontSize: '0.95rem'
                                     }} 
                                   />
                                )}
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>

                    {/* DETAILED ROWS */}
                    {isExpanded && cat.fields.map(field => {
                      const target = targets[field] || 0;
                      return (
                        <tr key={field} style={{ borderBottom: '1px dashed rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.1)' }}>
                          <td style={{ position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-card)', borderRight: '2px solid var(--border)', padding: '0.6rem 1rem', paddingLeft: isEn ? '3rem' : '1rem', paddingRight: isEn ? '1rem' : '3rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            ↳ {isEn ? EN_FIELD_NAMES[field] || field : AR_FIELD_NAMES[field] || field}
                          </td>
                          {MONTHS.map(m => {
                             const actual = state.months[m.id]?.[field] ?? ""; const isFav = cat.isIncome ? Number(actual) >= Number(target) : (Number(target) > 0 ? Number(actual) <= Number(target) : Number(actual) === 0); const dBg = actual !== "" ? (isFav ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)') : 'transparent'; const dBorder = actual !== "" ? (isFav ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)') : 'rgba(255,255,255,0.1)';
                             return (
                               <td key={`${field}-${m.id}`} colSpan={2} style={{ padding: 0, borderRight: '1px solid var(--border)' }}>
                                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
                                    <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', borderRight: isEn ? '1px dashed rgba(255,255,255,0.05)' : 'none', borderLeft: isEn ? 'none' : '1px dashed rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                      {target > 0 ? formatCurrency(target, '', privacyMode) : '-'}
                                    </div>
                                    <div style={{ padding: '0.3rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                      <FinancialNumberInput
                                        min={0}
                                        max={MAX_FINANCIAL_ITEM}
                                        allowNegative={false}
                                        formatAs="number"
                                        placeholder="0"
                                        value={actual}
                                        onChange={(e) => handleActualChange(m.id, field, e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        style={{ width: '100%', padding: '0.3rem', background: dBg, border: `1px solid ${dBorder}`, borderRadius: '4px', textAlign: 'center', color: 'var(--text-primary)', fontSize: '0.85rem' }} 
                                      />
                                    </div>
                                 </div>
                               </td>
                             )
                          })}
                        </tr>
                      );
                    })}

                    {/* CUSTOM DETAILS */}
                    {isExpanded && customItems.map(cItem => {
                      const fieldKey = `custom_${cItem.id}`;
                      const target = clampTrackerAmount(cItem.impValue ?? cItem.value);
                      return (
                        <tr key={fieldKey} style={{ borderBottom: '1px dashed rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.1)' }}>
                          <td style={{ position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-card)', borderRight: '2px solid var(--border)', padding: '0.6rem 1rem', paddingLeft: isEn ? '3rem' : '1rem', paddingRight: isEn ? '1rem' : '3rem', fontSize: '0.85rem', color: 'var(--accent-dash)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Sparkles size={16} /> {cItem.label || (isEn ? 'Custom Item' : 'بند مخصص')}</span>
                          </td>
                          {MONTHS.map(m => {
                             const actual = state.months[m.id]?.[fieldKey] ?? ""; const isFav = cat.isIncome ? Number(actual) >= Number(target) : (Number(target) > 0 ? Number(actual) <= Number(target) : Number(actual) === 0); const dBg = actual !== "" ? (isFav ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)') : 'transparent'; const dBorder = actual !== "" ? (isFav ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)') : 'rgba(255,255,255,0.1)';
                             return (
                               <td key={`${fieldKey}-${m.id}`} colSpan={2} style={{ padding: 0, borderRight: '1px solid var(--border)' }}>
                                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
                                    <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', borderRight: isEn ? '1px dashed rgba(255,255,255,0.05)' : 'none', borderLeft: isEn ? 'none' : '1px dashed rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                      {target > 0 ? formatCurrency(target, '', privacyMode) : '-'}
                                    </div>
                                    <div style={{ padding: '0.3rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                      <FinancialNumberInput
                                        min={0}
                                        max={MAX_FINANCIAL_ITEM}
                                        allowNegative={false}
                                        formatAs="number"
                                        placeholder="0"
                                        value={actual}
                                        onChange={(e) => handleActualChange(m.id, fieldKey, e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        style={{ width: '100%', padding: '0.3rem', background: dBg, border: `1px solid ${dBorder}`, borderRadius: '4px', textAlign: 'center', color: 'var(--text-primary)', fontSize: '0.85rem' }} 
                                      />
                                    </div>
                                 </div>
                               </td>
                             )
                          })}
                        </tr>
                      )
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
            {/* FOOTER TOTALS */}
            <tfoot>
              <tr style={{ background: 'var(--bg-secondary)', borderTop: '2px solid var(--border)' }}>
                <td style={{ position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-secondary)', borderRight: '2px solid var(--border)', padding: '1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                  {isEn ? 'Net Savings / Month' : 'صافي الادخار / الشهر'}
                </td>
                {MONTHS.map(m => {
                  let mTargetIncome = 0; let mTargetExpense = 0;
                  let mActualIncome = 0; let mActualExpense = 0;
                  
                  CATEGORIES.forEach(cat => {
                    if (cat.isIncome) {
                      mTargetIncome += getTargetSum(cat);
                      mActualIncome += getActualSum(cat, m.id);
                    } else {
                      mTargetExpense += getTargetSum(cat);
                      mActualExpense += getActualSum(cat, m.id);
                    }
                  });

                  const mTargetNet = mTargetIncome - mTargetExpense;
                  const mActualNet = isMonthLogged(m.id) ? (mActualIncome - mActualExpense) : 0;
                  const isLogged = isMonthLogged(m.id);
                  const targetNetTone = FINANCE_TONE_CLASSES[toneForAmount(mTargetNet, { zeroIsNeutral: true })];
                  const actualNetTone = isLogged
                    ? FINANCE_TONE_CLASSES[toneForAmount(mActualNet, { zeroIsNeutral: true })]
                    : 'finance-neutral';

                  return (
                    <td key={`total-${m.id}`} colSpan={2} style={{ padding: 0, borderRight: '1px solid var(--border)' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
                        <div className={targetNetTone} style={{ padding: '1rem 0.5rem', textAlign: 'center', fontSize: '0.95rem', fontWeight: 'bold', borderRight: isEn ? '1px solid var(--border)' : 'none', borderLeft: isEn ? 'none' : '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {formatCurrency(mTargetNet, '', privacyMode)}
                        </div>
                        <div className={actualNetTone} style={{ padding: '1rem 0.5rem', textAlign: 'center', fontSize: '1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {isLogged ? formatCurrency(mActualNet, '', privacyMode) : '-'}
                        </div>
                      </div>
                    </td>
                  )
                })}
              </tr>
            </tfoot>
          </table>
        </div>

      </div>
    </div>
  );
}
