import React, { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { formatCurrency } from '../../../utils/financeMath';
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
  { id: 'expHousing', isIncome: false, name: 'Housing', ar: 'السكن', fields: ['rent', 'mortgage', 'utilities', 'water', 'cable', 'homeIns', 'propTax', 'homeMaint', 'furniture'], customKey: 'expHousing' },
  { id: 'expCar', isIncome: false, name: 'Transport', ar: 'المواصلات', fields: ['carPmt', 'carIns', 'carMaint', 'gas', 'parking', 'transit', 'transportOther'], customKey: 'expCar' },
  { id: 'expFood', isIncome: false, name: 'Food', ar: 'الطعام', fields: ['groceries', 'dining', 'coffee', 'otherFood'], customKey: 'expFood' },
  { id: 'expDebt', isIncome: false, name: 'Debt', ar: 'الديون', fields: ['otherLoans', 'studentLoans', 'ccInterest', 'otherDebt'], customKey: 'expDebt' },
  { id: 'expOther', isIncome: false, name: 'Other', ar: 'أخرى', fields: ['daycare', 'mobile', 'hobbies', 'clothing', 'pharmacy', 'otherExp1', 'otherExp2', 'booksEdu', 'tuition', 'otherEdu', 'movies', 'streaming', 'magazines', 'atmFees', 'lateFees', 'advisorFee', 'otherFees', 'donations', 'gifts', 'healthIns', 'dentalIns', 'doctor', 'gym', 'lifeIns', 'haircut', 'laundry', 'spa', 'petFood', 'petVet', 'electronics', 'apps', 'sporting', 'hotel', 'flights', 'travelActivities'], customKey: 'expOther' }
];

const EN_FIELD_NAMES = {
  salary: 'Salary', commissions: 'Commissions', jobOther1: 'Other Job 1', jobOther2: 'Other Job 2',
  dividends: 'Dividends', interest: 'Interest', rental: 'Rental', freelance: 'Freelance', other1: 'Other 1', other2: 'Other 2',
  fedTax: 'Federal Tax', stateTax: 'State Tax', ssTax: 'Social Security', hcTax: 'Health Care Tax', otherTax: 'Other Tax',
  rent: 'Rent', mortgage: 'Mortgage', utilities: 'Utilities', water: 'Water', cable: 'Cable', homeIns: 'Home Insurance', propTax: 'Property Tax', homeMaint: 'Home Maintenance', furniture: 'Furniture',
  carPmt: 'Car Payment', carIns: 'Car Insurance', carMaint: 'Car Maintenance', gas: 'Gas', parking: 'Parking', transit: 'Transit', transportOther: 'Other Transport',
  groceries: 'Groceries', dining: 'Dining', coffee: 'Coffee', otherFood: 'Other Food',
  otherLoans: 'Other Loans', studentLoans: 'Student Loans', ccInterest: 'Credit Card Interest', otherDebt: 'Other Debt',
  daycare: 'Daycare', mobile: 'Mobile', hobbies: 'Hobbies', clothing: 'Clothing', pharmacy: 'Pharmacy', otherExp1: 'Other 1', otherExp2: 'Other 2', booksEdu: 'Books/Edu', tuition: 'Tuition', otherEdu: 'Other Edu', movies: 'Movies', streaming: 'Streaming', magazines: 'Magazines', atmFees: 'ATM Fees', lateFees: 'Late Fees', advisorFee: 'Advisor Fee', otherFees: 'Other Fees', donations: 'Donations', gifts: 'Gifts', healthIns: 'Health Insurance', dentalIns: 'Dental Insurance', doctor: 'Doctor', gym: 'Gym', lifeIns: 'Life Insurance', haircut: 'Haircut', laundry: 'Laundry', spa: 'Spa', petFood: 'Pet Food', petVet: 'Pet Vet', electronics: 'Electronics', apps: 'Apps', sporting: 'Sporting', hotel: 'Hotel', flights: 'Flights', travelActivities: 'Travel Activities'
};

const AR_FIELD_NAMES = {
  salary: 'الراتب', commissions: 'عمولات', jobOther1: 'دخل وظيفي 1', jobOther2: 'دخل وظيفي 2',
  dividends: 'أرباح موزعة', interest: 'فوائد', rental: 'إيجارات', freelance: 'عمل حر', other1: 'أخرى 1', other2: 'أخرى 2',
  fedTax: 'ضريبة دخل', stateTax: 'ضريبة دولة', ssTax: 'تأمينات', hcTax: 'رعاية صحية', otherTax: 'ضرائب أخرى',
  rent: 'إيجار السكن', mortgage: 'قسط عقاري', utilities: 'فواتير (كهرباء)', water: 'ماء', cable: 'إنترنت وتلفاز', homeIns: 'تأمين السكن', propTax: 'ضريبة عقار', homeMaint: 'صيانة', furniture: 'أثاث',
  carPmt: 'قسط سيارة', carIns: 'تأمين سيارة', carMaint: 'صيانة سيارة', gas: 'وقود', parking: 'مواقف', transit: 'مواصلات عامة', transportOther: 'مواصلات أخرى',
  groceries: 'مقاضي الجمعية', dining: 'مطاعم', coffee: 'قهوة', otherFood: 'طعام آخر',
  otherLoans: 'قروض أخرى', studentLoans: 'قروض دراسية', ccInterest: 'فوائد بطاقات', otherDebt: 'ديون أخرى',
  daycare: 'حضانة', mobile: 'هاتف', hobbies: 'هوايات', clothing: 'ملابس', pharmacy: 'صيدلية', otherExp1: 'أخرى 1', otherExp2: 'أخرى 2', booksEdu: 'كتب', tuition: 'رسوم دراسية', otherEdu: 'تعليم آخر', movies: 'سينما', streaming: 'اشتراكات', magazines: 'مجلات', atmFees: 'رسوم صراف', lateFees: 'غرامات', advisorFee: 'رسوم مستشار', otherFees: 'رسوم أخرى', donations: 'تبرعات', gifts: 'هدايا', healthIns: 'تأمين صحي', dentalIns: 'تأمين أسنان', doctor: 'طبيب', gym: 'نادي رياضي', lifeIns: 'تأمين حياة', haircut: 'حلاقة/صالون', laundry: 'مصبغة', spa: 'عناية شخصية', petFood: 'طعام حيوانات', petVet: 'بيطري', electronics: 'إلكترونيات', apps: 'تطبيقات', sporting: 'رياضة', hotel: 'فنادق', flights: 'طيران', travelActivities: 'أنشطة سفر'
};

export default function AnnualTracker() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const { financialData, updateExerciseData } = useFinanceData();
  const settings = financialData?.settings || {};

  const incomeStatement = financialData?.incomeStatement || {};
  const targetIncome = incomeStatement.improvedIncome || {};
  const targetExpenses = incomeStatement.improvedExpenses || {};
  const customTarget = incomeStatement.custom || {};

  const targets = {};
  Object.keys(targetIncome).forEach(k => targets[k] = Number(targetIncome[k]) || 0);
  Object.keys(targetExpenses).forEach(k => targets[k] = Number(targetExpenses[k]) || 0);

  const [state, setState] = useState(financialData?.annualTracker || { months: {} });
  const [expandedCats, setExpandedCats] = useState({});

  const handleKeyDown = (e, rowId, colKey) => {
    // Enable matrix navigation with Arrow Keys
    const currentInput = e.target;
    const cell = currentInput.closest('td');
    const row = cell.closest('tr');
    
    // Find index of current cell in the row
    const cellIndex = Array.from(row.children).indexOf(cell);

    if (e.key === 'ArrowDown' || (e.key === 'Enter')) {
      e.preventDefault();
      const nextRow = row.nextElementSibling;
      if (nextRow) {
        const targetCell = nextRow.children[cellIndex];
        const input = targetCell?.querySelector('input');
        if (input) input.focus();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevRow = row.previousElementSibling;
      if (prevRow) {
        const targetCell = prevRow.children[cellIndex];
        const input = targetCell?.querySelector('input');
        if (input) input.focus();
      }
    } else if (e.key === 'ArrowRight' && currentInput.selectionStart === currentInput.value.length) {
      e.preventDefault();
      const nextCell = cell.nextElementSibling;
      const input = nextCell?.querySelector('input');
      if (input) input.focus();
    } else if (e.key === 'ArrowLeft' && currentInput.selectionEnd === 0) {
      e.preventDefault();
      const prevCell = cell.previousElementSibling;
      const input = prevCell?.querySelector('input');
      if (input) input.focus();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      // User explicitly asked for Tab to go DOWN vertically instead of horizontally to the left/right!
      e.preventDefault();
      const nextRow = row.nextElementSibling;
      if (nextRow) {
        const targetCell = nextRow.children[cellIndex];
        const input = targetCell?.querySelector('input');
        if (input) input.focus();
      } else {
        // If at bottom, go to next column top
        const nextCellIndex = cellIndex + 1;
        const topRow = row.parentElement.firstElementChild;
        if (topRow && topRow.children[nextCellIndex]) {
           const input = topRow.children[nextCellIndex].querySelector('input');
           if (input) input.focus();
        }
      }
    } else if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault();
      const prevRow = row.previousElementSibling;
      if (prevRow) {
        const targetCell = prevRow.children[cellIndex];
        const input = targetCell?.querySelector('input');
        if (input) input.focus();
      } else {
        // If at top, go to prev column bottom
        const prevCellIndex = cellIndex - 1;
        const bottomRow = row.parentElement.lastElementChild;
        if (bottomRow && bottomRow.children[prevCellIndex]) {
           const input = bottomRow.children[prevCellIndex].querySelector('input');
           if (input) input.focus();
        }
      }
    }
  };

  useEffect(() => {
    updateExerciseData('annualTracker', state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const toggleCat = (catId) => {
    setExpandedCats(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  const handleActualChange = (monthId, fieldKey, value) => {
    setState(prev => {
      const monthData = prev.months[monthId] || {};
      return {
        ...prev,
        months: {
          ...prev.months,
          [monthId]: {
            ...monthData,
            [fieldKey]: Number(value)
          }
        }
      };
    });
  };

  const getTargetSum = (cat) => {
    let sum = cat.fields.reduce((acc, f) => acc + (targets[f] || 0), 0);
    const customs = customTarget[cat.customKey] || [];
    sum += customs.reduce((acc, c) => acc + (Number(c.impValue) || 0), 0);
    return sum;
  };

  const getActualDetailsSum = (cat, monthId) => {
    const monthData = state.months[monthId] || {};
    let sum = cat.fields.reduce((acc, f) => acc + (monthData[f] || 0), 0);
    const customs = customTarget[cat.customKey] || [];
    sum += customs.reduce((acc, c) => acc + (monthData[`custom_${c.id}`] || 0), 0);
    return sum;
  };

  const getActualSum = (cat, monthId) => {
    const monthData = state.months[monthId] || {};
    const detailsSum = getActualDetailsSum(cat, monthId);
    const mainSum = monthData[`__main_${cat.id}`] || 0;
    return detailsSum > 0 ? (mainSum + detailsSum) : mainSum;
  };

  const isMonthLogged = (monthId) => {
    return state.months[monthId] && Object.values(state.months[monthId]).some(v => v > 0);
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
            <div style={{ fontSize: '2rem', color: ytdVariance >= 0 ? 'var(--accent-save)' : 'var(--danger)', fontWeight: 'bold' }}>
              {ytdVariance > 0 ? '+' : ''}{formatCurrency(ytdVariance, settings.currencySymbol)}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {loggedMonthsCount} {isEn ? 'Months Logged' : 'أشهر مسجلة'} 
              {ytdVariance >= 0 
                ? (isEn ? ' (You are saving more than planned!)' : ' (أنت توفر أكثر مما خططت له!)')
                : (isEn ? ' (You are overspending!)' : ' (لديك عجز في الميزانية!)')}
            </div>
          </div>
        </div>

        {/* SPREADSHEET WRAPPER */}
        <div className="glass-panel table-responsive" style={{ padding: '1px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1300px' }}>
            <thead>
              <tr>
                <th style={{ position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border)', borderRight: '2px solid var(--border)', padding: '1rem', width: '150px', textAlign: isEn ? 'left' : 'right' }}>
                  {isEn ? 'Month' : 'الشهر'}
                </th>
                {CATEGORIES.map(cat => {
                   const isExpanded = expandedCats[cat.id];
                   const customItems = customTarget[cat.customKey] || [];
                   const colSpan = isExpanded ? 1 + cat.fields.length + customItems.length : 1;
                   return (
                     <th key={cat.id} colSpan={colSpan} style={{ borderBottom: '2px solid var(--border)', borderRight: '2px solid var(--border)', padding: '0.5rem', textAlign: 'center', background: cat.isIncome ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)', color: cat.isIncome ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                       <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                         <button aria-label={isEn ? "Toggle category" : "توسيع/طي"} onClick={() => toggleCat(cat.id)} style={{ background: 'var(--glass-bg)', border: `1px solid ${cat.isIncome ? 'var(--accent-green)' : 'var(--accent-red)'}`, borderRadius: '4px', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'inherit', fontSize: '1.2rem' }}>
                           {isExpanded ? '-' : '+'}
                         </button>
                         {isEn ? cat.name : cat.ar}
                       </div>
                     </th>
                   );
                })}
                <th style={{ borderBottom: '2px solid var(--border)', padding: '1rem', background: 'var(--bg-secondary)' }}>
                  {isEn ? 'Net Savings' : 'صافي التوفير'}
                </th>
              </tr>
              <tr>
                <th style={{ position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border)', borderRight: '2px solid var(--border)' }}></th>
                {CATEGORIES.map(cat => {
                   const isExpanded = expandedCats[cat.id];
                   const customItems = customTarget[cat.customKey] || [];
                   const cols = [{ key: `main_${cat.id}`, label: isEn ? 'Total' : 'الإجمالي', isMain: true }];
                   if (isExpanded) {
                     cat.fields.forEach(f => cols.push({ key: f, label: isEn ? EN_FIELD_NAMES[f] || f : AR_FIELD_NAMES[f] || f, isMain: false }));
                     customItems.forEach(cItem => cols.push({ key: `custom_${cItem.id}`, label: cItem.label || (isEn ? 'Custom' : 'مخصص'), isMain: false }));
                   }
                   return cols.map((col, idx) => (
                     <td key={col.key} style={{ padding: 0, borderBottom: '1px solid var(--border)', borderRight: idx === cols.length - 1 ? '2px solid var(--border)' : '1px solid var(--border)', background: col.isMain ? 'rgba(255,255,255,0.02)' : 'transparent' }}>
                       <div style={{ textAlign: 'center', padding: '0.5rem', fontSize: '0.85rem', color: col.isMain ? 'var(--text-primary)' : 'var(--text-secondary)', borderBottom: '1px solid var(--border)', fontWeight: col.isMain ? 'bold' : 'normal', whiteSpace: 'nowrap' }}>
                         {col.label}
                       </div>
                       <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                         <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', borderRight: isEn ? '1px solid var(--border)' : 'none', borderLeft: isEn ? 'none' : '1px solid var(--border)' }}>
                           {isEn ? 'Target' : 'المخطط'}
                         </div>
                         <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--accent-dash)' }}>
                           {isEn ? 'Actual' : 'الفعلي'}
                         </div>
                       </div>
                     </td>
                   ));
                })}
                <td style={{ padding: 0, borderBottom: '1px solid var(--border)' }}>
                   <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
                     <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', borderRight: isEn ? '1px solid var(--border)' : 'none', borderLeft: isEn ? 'none' : '1px solid var(--border)' }}>{isEn ? 'Target Net' : 'المخطط'}</div>
                     <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--accent-dash)' }}>{isEn ? 'Actual Net' : 'الفعلي'}</div>
                   </div>
                </td>
              </tr>
            </thead>
            <tbody>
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

                 return (
                   <tr key={m.id} style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.01)' }}>
                     <td style={{ position: 'sticky', left: 0, zIndex: 10, background: 'var(--bg-card)', borderRight: '2px solid var(--border)', padding: '1rem', fontWeight: 'bold' }}>
                       {isEn ? m.en : m.name}
                     </td>
                     
                     {CATEGORIES.map(cat => {
                       const isExpanded = expandedCats[cat.id];
                       const customItems = customTarget[cat.customKey] || [];
                       
                       const mainTarget = getTargetSum(cat);
                       const mainActual = getActualSum(cat, m.id);
                       const detailsSum = getActualDetailsSum(cat, m.id);
                       const hasDetails = detailsSum > 0;
                       const mainValue = state.months[m.id]?.[`__main_${cat.id}`] || '';

                       const cells = [];
                       
                       // Main Cell
                       cells.push(
                         <td key={`main_${cat.id}_${m.id}`} style={{ padding: 0, borderRight: isExpanded ? '1px solid var(--border)' : '2px solid var(--border)', background: cat.isIncome ? 'rgba(16, 185, 129, 0.02)' : 'rgba(239, 68, 68, 0.02)' }}>
                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
                             <div style={{ padding: '0.8rem 0.5rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)', borderRight: isEn ? '1px dashed var(--border)' : 'none', borderLeft: isEn ? 'none' : '1px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                               {formatCurrency(mainTarget, '')}
                             </div>
                             <div style={{ padding: '0.4rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                               {hasDetails ? (
                                  <div style={{ width: '100%', padding: '0.4rem', background: cat.isIncome ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', borderRadius: '4px', textAlign: 'center', color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 'bold' }}>
                                    {formatCurrency(mainActual, '')}
                                  </div>
                               ) : (
                                  <input 
                                    type="number" min="0"
                                    placeholder={mainActual === 0 ? '0' : ''}
                                    value={mainValue}
                                    onChange={(e) => handleActualChange(m.id, `__main_${cat.id}`, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(e, m.id, `__main_${cat.id}`)}
                                    style={{ 
                                      width: '100%', minWidth: '70px', padding: '0.4rem', 
                                      background: mainActual > 0 ? (cat.isIncome ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)') : 'var(--bg-input)', 
                                      border: `1px solid ${mainActual > 0 ? (cat.isIncome ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)') : 'var(--border)'}`, 
                                      borderRadius: '4px', textAlign: 'center', color: 'var(--text-primary)', outline: 'none', fontSize: '0.95rem'
                                    }} 
                                  />
                               )}
                             </div>
                           </div>
                         </td>
                       );

                       // Sub cells
                       if (isExpanded) {
                         const allSubFields = [...cat.fields.map(f => ({ key: f, target: targets[f] || 0 })), ...customItems.map(c => ({ key: `custom_${c.id}`, target: Number(c.impValue) || 0 }))];
                         
                         allSubFields.forEach((sub, idx) => {
                           const isLast = idx === allSubFields.length - 1;
                           const actual = state.months[m.id]?.[sub.key] || 0;
                           
                           cells.push(
                             <td key={`${sub.key}_${m.id}`} style={{ padding: 0, borderRight: isLast ? '2px solid var(--border)' : '1px solid var(--border)' }}>
                               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
                                  <div style={{ padding: '0.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', borderRight: isEn ? '1px dashed rgba(255,255,255,0.05)' : 'none', borderLeft: isEn ? 'none' : '1px dashed rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {sub.target > 0 ? formatCurrency(sub.target, '') : '-'}
                                  </div>
                                  <div style={{ padding: '0.3rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <input 
                                      type="number" min="0"
                                      placeholder="0"
                                      value={actual === 0 ? '' : actual}
                                      onChange={(e) => handleActualChange(m.id, sub.key, e.target.value)}
                                      onKeyDown={(e) => handleKeyDown(e, m.id, sub.key)}
                                      style={{ width: '100%', minWidth: '60px', padding: '0.3rem', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', textAlign: 'center', color: 'var(--text-primary)', fontSize: '0.85rem' }} 
                                    />
                                  </div>
                               </div>
                             </td>
                           );
                         });
                       }
                       return cells;
                     })}
                     
                     <td style={{ padding: 0, borderRight: '1px solid var(--border)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100%' }}>
                          <div style={{ padding: '1rem 0.5rem', textAlign: 'center', fontSize: '0.95rem', color: mTargetNet >= 0 ? 'var(--accent-save)' : 'var(--danger)', fontWeight: 'bold', borderRight: isEn ? '1px solid var(--border)' : 'none', borderLeft: isEn ? 'none' : '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {formatCurrency(mTargetNet, '')}
                          </div>
                          <div style={{ padding: '1rem 0.5rem', textAlign: 'center', fontSize: '1rem', color: isLogged ? (mActualNet >= 0 ? 'var(--accent-save)' : 'var(--danger)') : 'var(--text-muted)', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {isLogged ? formatCurrency(mActualNet, '') : '-'}
                          </div>
                        </div>
                     </td>

                   </tr>
                 );
              })}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
