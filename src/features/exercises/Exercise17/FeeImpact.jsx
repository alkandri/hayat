import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import React, { useState, useEffect } from 'react';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { fvAnnuity, fvLump, formatCurrency } from '@/shared/lib/utils/financeMath';
import GrowthChart from '@/shared/ui/GrowthChart';
import { AlertTriangle, Banknote, TrendingDown, CheckCircle2 } from 'lucide-react';

export default function FeeImpact() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const settings = financialData?.settings || {};
  const data = financialData?.feeImpact || {};
  const isDemo = isDemoUser(settings.firstName);

  // Default savings if none is provided
  const exp = financialData?.exercise3?.totalExpenses || 0;
  const inc = financialData?.exercise3?.totalIncome || 0;
  const mSavings = Math.max(0, inc - exp);

  const [monthly, setMonthly] = useState(
    data.monthlySavings !== undefined 
      ? data.monthlySavings 
      : (mSavings || (isDemo ? 300 : 0))
  );
  const [initial, setInitial] = useState(
    data.initialCapital !== undefined
      ? data.initialCapital
      : (isDemo ? 10000 : 0)
  );
  const [returnRate, setReturnRate] = useState(
    data.expectedReturn !== undefined 
      ? data.expectedReturn 
      : (settings.investReturn || (isDemo ? 9.5 : 0))
  );
  const [mfFee, setMfFee] = useState(
    data.annualFee !== undefined 
      ? data.annualFee 
      : (isDemo ? 2.5 : 0)
  );
  const [etfFee, setEtfFee] = useState(
    data.etfFee !== undefined 
      ? data.etfFee 
      : (isDemo ? 0.09 : 0)
  );
  const [years, setYears] = useState(
    data.years !== undefined 
      ? data.years 
      : (isDemo ? 30 : 0)
  );

  useEffect(() => {
    updateExerciseData('feeImpact', {
      monthlySavings: monthly, initialCapital: initial, expectedReturn: returnRate, annualFee: mfFee, etfFee, years
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthly, initial, returnRate, mfFee, etfFee, years]);

  // Calculations
  const etfRate = returnRate - etfFee;
  const mfRate = returnRate - mfFee;
  
  const etfFV = fvAnnuity(monthly, etfRate, years, 12) + fvLump(initial, etfRate, years);
  const mfFV = fvAnnuity(monthly, mfRate, years, 12) + fvLump(initial, mfRate, years);
  const lost = etfFV - mfFV;
  const pctLost = etfFV > 0 ? (lost / etfFV) * 100 : 0;

  // Chart Data
  const chartPts = [];
  const step = Math.max(1, Math.floor(years / 10));
  for (let y = step; y <= years; y += step) {
    const etfVal = fvAnnuity(monthly, etfRate, y, 12) + fvLump(initial, etfRate, y);
    const mfVal = fvAnnuity(monthly, mfRate, y, 12) + fvLump(initial, mfRate, y);
    chartPts.push({ value1: etfVal, value2: mfVal, label: `${y}y` });
  }

  const GuideCard = ({ title, fee, desc, color }) => (
    <div style={{ padding: '1.25rem', background: `var(--bg-secondary)`, border: `1px solid ${color}`, borderRadius: 'var(--radius-sm)', opacity: 0.9 }}>
      <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: color, marginBottom: '0.2rem' }}>{title}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)' }}>{fee}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{desc}</div>
    </div>
  );

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', background: 'rgba(252, 129, 129, 0.05)', borderColor: 'rgba(252, 129, 129, 0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}><AlertTriangle size={32} color="var(--danger)" /></div>
        <div>
          <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
            {isEn ? '"A 3% fee can cost you over half your wealth over 50 years. 95% of mutual funds cannot beat index funds: yet they charge up to 5% more in fees. This is why I only recommend low-cost ETFs."' : '"استقطاع ضئيل بنسبة 3% كرسوم إدارة، من الممكن أن يدمر نصف ثروتك على مدار 50 عاماً. 95٪ من صناديق الاستثمار المشتركة لا تتغلب على السوق وتتقاضى رسوماً خيالية. لهذا السبب ننصح بصناديق المؤشرات ذات الرسوم المنخفضة (ETFs)."'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>- {isEn ? 'Course · Exercise #17 · Avoid Damaging Fees' : 'الدورة · تمرين #17 · تجنب أضرار الرسوم'}</div>
        </div>
      </div>

      <div className="glass-panel accent-danger" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Banknote size={24} /> {isEn ? 'Fee Impact Calculator' : 'آلة حساب أضرار الرسوم الخفية'}</span>
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          {isEn ? 'See exactly how much a high-fee mutual fund costs you vs a low-fee ETF like Vanguard.' : 'قارن بالضبط حجم الثروة المفقودة عند الاستثمار في صندوق مشترك (Mutual Fund) عالي التكلفة، مقابل صندوق (ETF) منخفض التكلفة كـ Vanguard.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Initial Capital' : 'رأس المال الأولي'}</label>
            <FinancialNumberInput className="input-field" value={initial === 0 ? '' : initial} onChange={e => setInitial(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Monthly Investment Amount' : 'المبلغ المستثمر شهرياً'}</label>
            <FinancialNumberInput className="input-field" value={monthly === 0 ? '' : monthly} onChange={e => setMonthly(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Gross Annual Return (%)' : 'عائد السوق السنوي الإجمالي (%)'}</label>
            <FinancialNumberInput step="0.5" className="input-field" value={returnRate === 0 ? '' : returnRate} onChange={e => setReturnRate(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Mutual Fund Annual Fee (%)' : 'رسوم الصندوق العالية (%)'}</label>
            <FinancialNumberInput step="0.1" className="input-field" value={mfFee === 0 ? '' : mfFee} onChange={e => setMfFee(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'ETF Annual Fee (%)' : 'رسوم الـ ETF المنخفضة (%)'}</label>
            <FinancialNumberInput step="0.01" className="input-field" value={etfFee === 0 ? '' : etfFee} onChange={e => setEtfFee(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{isEn ? 'Investment Horizon (Years)' : 'أفق الاستثمار (سنوات)'}</span>
              <span style={{ color: 'var(--danger)' }}>{years}</span>
            </label>
            <input type="range" min="0" max="60" value={years} onChange={e => setYears(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', border: '1px solid var(--danger)', marginBottom: '1.5rem' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'ETF Portfolio Value (low fee)' : 'قيمة المحفظة المنخفضة الرسوم (ETF)'}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(etfFV, settings.currencySymbol)}</div>
            </div>
            <div style={{ textAlign: isEn ? 'right' : 'left' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Mutual Fund Value (high fee)' : 'قيمة المحفظة العالية الرسوم (Mutual Fund)'}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--danger)' }}>{formatCurrency(mfFV, settings.currencySymbol)}</div>
            </div>
          </div>

          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><TrendingDown size={20} /> {isEn ? 'Amount Destroyed by High Fees' : 'المبلغ المدمر بسبب الرسوم العالية'}</div>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--danger)', margin: '0.5rem 0' }}>{formatCurrency(lost, settings.currencySymbol)}</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--danger)' }}>{pctLost.toFixed(1)}% {isEn ? 'of potential wealth lost' : 'من ثروتك المستقبلية تدمرت للأسف'}</div>
          </div>

        </div>

        <GrowthChart data={chartPts} maxVal={Math.max(etfFV, mfFV)} isSideBySide={true}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'var(--accent-save)', flexShrink: 0 }}></div>
            {isEn ? 'ETF (low fee)' : 'صندوق مؤشرات (ETF)'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'var(--danger)', flexShrink: 0 }}></div>
            {isEn ? 'Mutual fund (high fee)' : 'صندوق مشترك (عالي الرسوم)'}
          </div>
        </GrowthChart>
      </div>

      <div className="glass-panel accent-save" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CheckCircle2 size={20} /> {isEn ? 'Low-Fee ETF Reference Guide' : 'دليل صناديق المؤشرات المنخفضة الرسوم'}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <GuideCard title="Vanguard" fee="0.04%" desc={isEn ? "S&P 500 index (VTI/VOO)" : "أشهر صندوق مؤشرات (VOO)"} color="var(--accent-save)" />
          <GuideCard title="iShares (BlackRock)" fee="0.03%" desc={isEn ? "Core S&P 500 (IVV)" : "مؤشر بلاك روك (IVV)"} color="var(--accent-protect)" />
          <GuideCard title="Schwab ETFs" fee="0.03%" desc={isEn ? "US broad market (SCHB)" : "صندوق مؤشرات شواب (SCHB)"} color="var(--accent-make)" />
          <GuideCard title={isEn ? "Average Mutual Fund" : "الصندوق المشترك العادي"} fee="1–3%+" desc={isEn ? "Plus hidden soft-dollar fees" : "أضف لها رسوم إدارية مخفية أخرى"} color="var(--danger)" />
          <GuideCard title={isEn ? "The Golden Rule" : "القاعدة الذهبية"} fee="≤ 0.5%" desc={isEn ? "Maximum fee you should ever pay" : "أقصى رسم إداري مسموح لك بدفعه"} color="var(--text-primary)" />
        </div>
      </div>

    </div>
  );
}
