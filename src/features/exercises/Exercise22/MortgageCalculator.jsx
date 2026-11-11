import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import React, { useState, useEffect } from 'react';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { mortgagePayment, formatCurrency } from '@/shared/lib/utils/financeMath';
import { Home, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

export default function MortgageCalculator() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const settings = financialData?.settings || {};
  const isDemo = isDemoUser(settings.firstName);

  const data = financialData?.mortgageCalc || {};
  const incomeStr = financialData?.exercise2?.totalIncome || 0;
  const annualIncome = incomeStr * 12;

  const [price, setPrice] = useState(data.price !== undefined ? data.price : (isDemo ? 400000 : 0));
  const [down, setDown] = useState(data.down !== undefined ? data.down : (isDemo ? 100000 : 0));
  const [rate, setRate] = useState(data.rate !== undefined ? data.rate : (isDemo ? 5 : 0));
  const [term, setTerm] = useState(data.term !== undefined ? data.term : 30);
  const [varRate, setVarRate] = useState(data.varRate !== undefined ? data.varRate : (isDemo ? 8 : 0));
  const [income, setIncome] = useState(annualIncome || 0);
  
  const [amortView, setAmortView] = useState('yearly');

  // Sync external data injection to local state
  useEffect(() => {
    if (data && Object.keys(data).length > 0) {
      if (data.price !== undefined && data.price !== price) setPrice(data.price);
      if (data.down !== undefined && data.down !== down) setDown(data.down);
      if (data.rate !== undefined && data.rate !== rate) setRate(data.rate);
      if (data.term !== undefined && data.term !== term) setTerm(data.term);
      if (data.varRate !== undefined && data.varRate !== varRate) setVarRate(data.varRate);
    }
    if (annualIncome !== undefined && annualIncome !== income) {
      setIncome(annualIncome);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.price, data.down, data.rate, data.term, data.varRate, annualIncome]);

  useEffect(() => {
    updateExerciseData('mortgageCalc', {
      price, down, rate, term, varRate
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [price, down, rate, term, varRate]);

  const loan = Math.max(0, price - down);
  const pmtF = mortgagePayment(loan, rate, term);
  const pmtV = mortgagePayment(loan, varRate, term);
  
  const totalF = pmtF * term * 12;
  const totalV = pmtV * term * 12;
  const intF = Math.max(0, totalF - loan);
  const intV = Math.max(0, totalV - loan);
  const isFixedAmortResolvable = loan <= 0 || (term > 0 && pmtF > (loan * (Math.max(0, rate) / 100 / 12)) && Number.isFinite(intF));
  const isVarAmortResolvable = loan <= 0 || (term > 0 && pmtV > (loan * (Math.max(0, varRate) / 100 / 12)) && Number.isFinite(intV));

  // 2x Rule
  const ok2x = loan <= (income * 2);

  // Amortization logic
  const buildAmort = () => {
    if (loan <= 0) return [];
    const r = rate / 100 / 12;
    const n = term * 12;
    const rows = [];
    let bal = loan;

    for (let i = 1; i <= n; i++) {
      const intPmt = bal * r;
      const princPmt = pmtF - intPmt;
      bal = Math.max(0, bal - princPmt);
      rows.push({
        period: i,
        payment: pmtF,
        principal: princPmt,
        interest: intPmt,
        balance: bal,
        equity: ((loan - bal) / loan) * 100
      });
    }

    if (amortView === 'yearly') {
      const yrs = {};
      rows.forEach(r => {
        const y = Math.ceil(r.period / 12);
        if (!yrs[y]) yrs[y] = { year: y, payment: 0, principal: 0, interest: 0, balance: r.balance, equity: r.equity };
        yrs[y].payment += r.payment;
        yrs[y].principal += r.principal;
        yrs[y].interest += r.interest;
        yrs[y].balance = r.balance;
        yrs[y].equity = r.equity;
      });
      return Object.values(yrs);
    }
    return rows;
  };

  const amortData = buildAmort();

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', background: 'rgba(59, 130, 246, 0.05)', borderColor: 'rgba(59, 130, 246, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}><Home size={32} /></div>
        <div>
          <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
            {isEn ? '"The best investment you might ever make is your house. Never let your mortgage exceed 2× your annual pre-tax income. Always choose a fixed rate over a variable rate."' : '"أفضل استثمار قد تقوم به في حياتك هو منزلك المباشر. لا تدع قرضك العقاري يتجاوز ضعف دخلك السنوي أبداً. واختر دائماً نسبة الفائدة الثابتة وتجنب المتغيرة."'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>- {isEn ? 'Course · Exercise #22 · Mortgage Calculator' : 'الدورة · تمرين #22 · حاسبة الرهن العقاري'}</div>
        </div>
      </div>

      <div className="glass-panel accent-blue" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Home size={24} /> <span>{isEn ? 'Exercise #22: Mortgage Calculator' : 'تمرين #22: حاسبة الرهن العقاري العملاقة'}</span>
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          {isEn ? 'Calculate monthly payments, total interest paid, and compare fixed vs variable rates. See the full amortization schedule below.' : 'احسب القسط الشهري، إجمالي الفوائد، وقارن بين أسوأ سيناريوهات الفائدة المتغيرة مقابل الثابتة. وتتبع جدول السداد الكامل في الأسفل.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Home Purchase Price' : 'إجمالي سعر المنزل'}</label>
            <FinancialNumberInput min={0} max={9999999} className="input-field" value={price} onChange={e => setPrice(Math.min(9999999, Math.max(0, Number(e.target.value) || 0)))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Down Payment (Cash)' : 'الدفعة المقدمة (الكاش)'}</label>
            <FinancialNumberInput min={0} max={9999999} className="input-field" value={down} onChange={e => setDown(Math.min(9999999, Math.max(0, Number(e.target.value) || 0)))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Annual Rate: Fixed (%)' : 'معدل الفائدة السنوي: الثابت (%)'}</label>
            <FinancialNumberInput formatAs="number" min={0} max={100} step="0.1" className="input-field" value={rate} onChange={e => setRate(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Loan Term (Years)' : 'مدة القرض (سنوات)'}</label>
            <select className="input-field" value={term} onChange={e => setTerm(Number(e.target.value))}>
              <option value={30}>{isEn ? '30 years (recommended)' : '30 سنة (ينصح به)'}</option>
              <option value={25}>{isEn ? '25 years' : '25 سنة'}</option>
              <option value={20}>{isEn ? '20 years' : '20 سنة'}</option>
              <option value={15}>{isEn ? '15 years' : '15 سنة'}</option>
            </select>
          </div>
          <div>
            <label className="input-label">{isEn ? 'Annual Rate: Variable/Worst Case (%)' : 'الفائدة المتغيرة: أسوأ سيناريو (%)'}</label>
            <FinancialNumberInput formatAs="number" min={0} max={100} step="0.1" className="input-field" value={varRate} onChange={e => setVarRate(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Annual Household Income (For 2× check)' : 'الدخل السنوي للأسرة (لفحص قاعدة الضعف)'}</label>
            <FinancialNumberInput min={0} max={9999999} className="input-field" value={income} onChange={e => setIncome(Math.min(9999999, Math.max(0, Number(e.target.value) || 0)))} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{ background: 'rgba(62, 207, 142, 0.05)', borderRadius: 'var(--radius)', padding: '1.5rem', border: '1px solid rgba(62, 207, 142, 0.3)' }}>
            <h4 className="tooltip-container" style={{ color: 'var(--accent-save)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'help' }}>
              <CheckCircle2 size={16} /> {isEn ? 'Fixed Rate Mortgage' : 'قرض النسبة الثابتة'} <Info size={14} color="var(--text-muted)" />
              <div className="tooltip-text" style={{ bottom: 'auto', top: '100%', marginTop: '8px' }}>
                {isEn ? 'A loan where the interest rate stays the same for the entire duration, protecting you from market shocks.' : 'قرض تظل فيه نسبة الفائدة ثابتة طوال فترة السداد، مما يحميك من تقلبات السوق المفاجئة ويعطيك استقراراً في ميزانيتك.'}
              </div>
            </h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
              <span className="tooltip-container" style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                {isEn ? 'Loan Amount' : 'حجم القرض'} <Info size={12} />
                <div className="tooltip-text" style={{ bottom: 'auto', top: '100%' }}>{isEn ? 'Purchase price minus your down payment.' : 'قيمة المنزل بعد خصم الدفعة المقدمة التي دفعتها نقداً.'}</div>
              </span>
              <span style={{ fontWeight: 'bold' }}>{formatCurrency(loan, '')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Monthly Payment' : 'القسط الشهري'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(pmtF, '')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Total Interest Paid' : 'إجمالي الفوائد المدفوعة'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>
                {isFixedAmortResolvable
                  ? formatCurrency(intF, '')
                  : (isEn ? "Not calculable — current payment doesn't cover interest" : 'غير قابل للحساب — الدفعة الحالية لا تغطي الفائدة')}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Interest % of Total' : 'نسبة الفوائد من الإجمالي'}</span>
              <span style={{ fontWeight: 'bold' }}>{isFixedAmortResolvable && totalF > 0 ? `${(intF / totalF * 100).toFixed(1)}%` : '-'}</span>
            </div>
          </div>

          <div style={{ background: 'rgba(252, 129, 129, 0.05)', borderRadius: 'var(--radius)', padding: '1.5rem', border: '1px solid rgba(252, 129, 129, 0.3)' }}>
            <h4 className="tooltip-container" style={{ color: 'var(--danger)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'help' }}>
              <AlertTriangle size={16} /> {isEn ? 'Variable/ARM (Worst Case)' : 'النسبة المتغيرة (الخطر)'} <Info size={14} color="var(--text-muted)" />
              <div className="tooltip-text" style={{ bottom: 'auto', top: '100%', marginTop: '8px' }}>
                {isEn ? 'A loan where the rate can increase unpredictably. This shows the worst-case scenario.' : 'قرض تتغير فيه الفائدة وقد ترتفع بشكل مفاجئ. هذا يحسب لك أسوأ سيناريو لتكون مستعداً للمخاطرة.'}
              </div>
            </h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
              <span className="tooltip-container" style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                {isEn ? 'Loan Amount' : 'حجم القرض'} <Info size={12} />
                <div className="tooltip-text" style={{ bottom: 'auto', top: '100%' }}>{isEn ? 'Purchase price minus your down payment.' : 'قيمة المنزل بعد خصم الدفعة المقدمة.'}</div>
              </span>
              <span style={{ fontWeight: 'bold' }}>{formatCurrency(loan, '')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Monthly Payment' : 'القسط الشهري'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>{formatCurrency(pmtV, '')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Total Interest Paid' : 'إجمالي الفوائد المدفوعة'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>
                {isVarAmortResolvable
                  ? formatCurrency(intV, '')
                  : (isEn ? "Not calculable — current payment doesn't cover interest" : 'غير قابل للحساب — الدفعة الحالية لا تغطي الفائدة')}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Extra Cost vs Fixed' : 'التكلفة الإضافية المرعبة للمتغير'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>{isFixedAmortResolvable && isVarAmortResolvable ? formatCurrency(Math.max(0, totalV - totalF), '') : '-'}</span>
            </div>
          </div>
        </div>

        <div style={{ padding: '1rem', borderRadius: 'var(--radius-sm)', border: `1px solid ${income > 0 ? (ok2x ? 'var(--accent-save)' : 'var(--danger)') : 'var(--text-muted)'}`, color: income > 0 ? (ok2x ? 'var(--accent-save)' : 'var(--danger)') : 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '2rem' }}>
          {income > 0 
           ? (ok2x 
              ? <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CheckCircle2 size={16} /> {isEn ? '2× Rule Passed: Your loan' : 'قاعدة الـ 2× محققة: قرضك'} ({formatCurrency(loan, '')}) {isEn ? 'is' : 'يعادل'} {(loan/income).toFixed(2)}× {isEn ? 'your income' : 'من دخلك السنوي'} ({formatCurrency(income, '')}).</span> 
              : <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertTriangle size={16} /> {isEn ? '2× Rule Failed: Your loan' : 'تحذير قاعدة الـ 2×: قرضك'} ({formatCurrency(loan, '')}) {isEn ? 'is' : 'يعادل'} {(loan/income).toFixed(2)}× {isEn ? 'your income' : 'من دخلك السنوي'} ({formatCurrency(income, '')}). {isEn ? 'Exceeds the 2× maximum. Consider a larger down payment.' : 'يتجاوز الحد الأقصى الآمن. خفف قيمة القرض أو ارفع الدفعة المقدمة.'}</span>)
           : (isEn ? 'Enter your annual household income above to check the 2× mortgage rule.' : 'أدخل الراتب السنوي للأسرة لنتحقق من أمان القرض بناءً على قاعدة الضعف.')}
        </div>

        {/* Amortization Schedule */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', margin: '2rem 0 1rem' }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--glass-border)' }}></div>
          <div style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>{isEn ? 'Full Amortization Schedule' : 'جدول السداد وإطفاء القرض الكامل'}</div>
          <div style={{ flex: 1, height: '1px', background: 'var(--glass-border)' }}></div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{isEn ? 'View:' : 'طريقة العرض:'}</span>
          <button onClick={() => setAmortView('monthly')} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: amortView === 'monthly' ? 'var(--accent-blue)' : 'transparent', color: amortView === 'monthly' ? '#fff' : '' }}>
            {isEn ? 'Monthly' : 'شهري'}
          </button>
          <button onClick={() => setAmortView('yearly')} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: amortView === 'yearly' ? 'var(--accent-blue)' : 'transparent', color: amortView === 'yearly' ? '#fff' : '' }}>
            {isEn ? 'Yearly Summary' : 'ملخص سنوي'}
          </button>
        </div>

        <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid var(--glass-border)', borderRadius: 'var(--radius-sm)' }} className="custom-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: isEn ? 'left' : 'right' }}>
            <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-surface)', zIndex: 1 }}>
              <tr>
                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>{isEn ? 'Period' : 'الفترة'}</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>{isEn ? 'Payment' : 'الدفعة'}</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>{isEn ? 'Principal' : 'أصل الدين الأصول'}</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>{isEn ? 'Interest' : 'الفوائد المتبخرة'}</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>{isEn ? 'Balance' : 'الرصيد المتبقي للقرض'}</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>{isEn ? 'Equity %' : 'ملكية البيت %'}</th>
              </tr>
            </thead>
            <tbody>
              {amortData.map((row, i) => (
                <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent' }}>
                  <td style={{ padding: '0.75rem 1rem', color: 'var(--text-primary)' }}>{amortView === 'yearly' ? (isEn ? `Year ${row.year}` : `سنة ${row.year}`) : (isEn ? `Month ${row.period}` : `شهر ${row.period}`)}</td>
                  <td style={{ padding: '0.75rem 1rem', fontFamily: 'var(--font-mono)' }}>{formatCurrency(row.payment, '')}</td>
                  <td style={{ padding: '0.75rem 1rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-save)' }}>{formatCurrency(row.principal, '')}</td>
                  <td style={{ padding: '0.75rem 1rem', fontFamily: 'var(--font-mono)', color: 'var(--danger)' }}>{formatCurrency(row.interest, '')}</td>
                  <td style={{ padding: '0.75rem 1rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-make)' }}>{formatCurrency(row.balance, '')}</td>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 'bold', color: row.equity > 50 ? 'var(--accent-save)' : row.equity > 25 ? 'var(--accent-make)' : 'var(--text-secondary)' }}>{row.equity.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
