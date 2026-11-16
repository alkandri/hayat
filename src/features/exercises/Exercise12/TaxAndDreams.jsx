import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useState, useEffect } from 'react';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { Landmark, Plane } from 'lucide-react';
export default function TaxAndDreams() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const settings = financialData?.settings || {};
  const isDemo = isDemoUser(settings.firstName);
  
  const defaultValues = isDemo ? {
    taxRate: 0, 
    annualSavings: 16000,
    years: 30,
    expectedReturn: 8,
    dreamCost: 65000000,
    dreamYears: 50,
    dreamReturn: 10,
    dreamTaxRate: 0
  } : {
    taxRate: 0, 
    annualSavings: 0,
    years: 20,
    expectedReturn: 8,
    dreamCost: 0,
    dreamYears: 20,
    dreamReturn: 8,
    dreamTaxRate: 0
  };

  const initialData = financialData?.taxAndDreams || defaultValues;

  const [state, setState] = useState(initialData);

  useEffect(() => {
    updateExerciseData('taxAndDreams', state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const handleChange = (e) => {
    setState({ ...state, [e.target.name]: Number(e.target.value) });
  };

  const calculateFV = (P, rate, years) => {
    if (years <= 0 || rate <= 0) return P * years;
    const r = rate / 100;
    return P * ((Math.pow(1 + r, years) - 1) / r);
  };
  
  const fvNoTax = calculateFV(state.annualSavings, state.expectedReturn, state.years);
  const netTaxReturn = state.expectedReturn * (1 - (Math.min(100, Math.max(0, Number(state.taxRate) || 0)) / 100));
  const fvWithTax = calculateFV(state.annualSavings, netTaxReturn, state.years);
  const taxLoss = Math.max(0, fvNoTax - fvWithTax);

  const calculateDreamPMT = (targetCost, rate, years, taxPct) => {
    if (years <= 0 || targetCost <= 0) return 0;
    const netRate = rate * (1 - (Math.min(100, Math.max(0, Number(taxPct) || 0)) / 100));
    const r = netRate / 100;
    if (r <= 0) return targetCost / years;
    const divisor = ((Math.pow(1 + r, years) - 1) / r);
    return targetCost / divisor;
  };

  const dreamReq = calculateDreamPMT(state.dreamCost, state.dreamReturn, state.dreamYears, state.dreamTaxRate);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat(isEn ? 'en-US' : 'ar-KW', { numberingSystem: 'latn', maximumFractionDigits: 0 }).format(val);
  };

  const hasTax = state.taxRate > 0;
  const currencySymbol = settings?.currency || (isEn ? 'KWD' : 'د.ك');

  return (
    <div className="center-content" style={{}}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: isEn ? 'left' : 'right' }}>
        
        {/* PART 1: THE TAX MONSTER */}
        <div style={{ marginBottom: '5rem' }}>
          <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
            <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-red)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
              <Landmark size={36} /> {isEn ? 'The Wealth Tax Monster' : 'أثر الضرائب على الثروة'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
              {isEn ? 'How the tax code devours your compound interest.' : 'كيف يقوم قانون الضرائب بالتهام أرباحك التراكمية؟'}
            </p>
          </header>

          {state.taxRate === 0 && (
            <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', border: '1px solid var(--accent-green)', textAlign: 'center', marginBottom: '2rem', color: 'var(--accent-green)' }}>
              <strong>{isEn ? 'Important Note (The Gulf Blessing): ' : 'ملاحظة هامة (نعمة كويتية): '}</strong> 
              {isEn 
                ? 'In the Gulf there are usually no income taxes, a massive investing advantage. However, you pay actual taxes if you invest in foreign markets (like 30% withholding tax on US dividends). Try adding a tax rate to see how profits evaporate!' 
                : 'في الكويت والعديد من دول الخليج لا توجد ضرائب على الدخل، وهذا يعطيك ميزة استثمارية هائلة. ولكن خذ في الاعتبار أنك ستدفع ضرائب فعلية إذا كنت تستثمر في الأسواق الأجنبية (مثل اقتطاع 30% من أرباح الأسهم الأمريكية لغير الأمريكيين). جرب وضع نسبة ضريبية لترى كيف تتبخر الأرباح!'}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr', gap: '2rem' }}>
            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                  {isEn ? 'Expected Annual Savings' : 'الادخار السنوي المتوقع'}
                </label>
                <FinancialNumberInput aria-label={isEn ? 'Expected Annual Savings' : 'الادخار السنوي المتوقع'} name="annualSavings" className="input-field" value={state.annualSavings ?? ''} onChange={handleChange}/>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                  {isEn ? 'Years' : 'عدد السنوات'}
                </label>
                <FinancialNumberInput aria-label={isEn ? 'Years' : 'عدد السنوات'} formatAs="number" name="years" className="input-field" value={state.years ?? ''} onChange={handleChange} min="1" max="60"/>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                  {isEn ? 'Annual Return (%)' : 'العائد السنوي (%)'}
                </label>
                <FinancialNumberInput aria-label={isEn ? 'Annual Return (%)' : 'العائد السنوي (%)'} formatAs="number" name="expectedReturn" className="input-field" value={state.expectedReturn ?? ''} onChange={handleChange} step="0.5" max="30"/>
                <small style={{ display: 'block', marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {isEn ? 'Historical equity benchmark: 7%–10% annually before inflation.' : 'المتوسط التاريخي الواقعي للأسهم: 7%–10% سنوياً قبل التضخم.'}
                </small>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--accent-red)', fontWeight: 'bold' }}>
                  {isEn ? 'Tax Rate (%)' : 'معدل الضريبة (%)'}
                </label>
                <FinancialNumberInput aria-label={isEn ? 'Tax Rate (%)' : 'معدل الضريبة (%)'} formatAs="number" name="taxRate" className="input-field" style={{ borderColor: hasTax ? 'var(--accent-red)' : ''}} value={state.taxRate ?? ''} onChange={handleChange} max="60"/>
              </div>
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <h3 style={{ fontSize: '1.2rem', textAlign: 'center', marginBottom: '2rem', color: 'var(--text-primary)' }}>
                {isEn ? 'The Brutal Reality: Tax-Free vs Taxable Account' : 'المقارنة الفاجعة: حساب معفى ضد حساب خاضع للضريبة'}
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--accent-green)' }}>{isEn ? 'Net Wealth (0% Taxes):' : 'ثروتك الصافية (دون ضرائب 0%):'}</span>
                    <strong style={{ color: 'var(--accent-green)' }}>{formatCurrency(fvNoTax)} {currencySymbol}</strong>
                  </div>
                  <div style={{ 
                    width: '100%', 
                    height: '14px', 
                    background: 'rgba(0, 0, 0, 0.25)', 
                    borderRadius: '20px', 
                    overflow: 'hidden',
                    border: '1px solid rgba(255, 255, 255, 0.05)'
                  }}>
                    <div style={{ 
                      width: fvNoTax > 0 ? '100%' : '0%', 
                      height: '100%', 
                      background: 'linear-gradient(90deg, var(--accent-green), #059669)',
                      borderRadius: '20px',
                      transition: 'width 0.5s ease-in-out'
                    }}></div>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{isEn ? `Remaining Wealth (After ${state.taxRate}% Tax):` : `ثروتك المتبقية (بعد ${state.taxRate}% ضريبة):`}</span>
                    <strong style={{ color: hasTax ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{formatCurrency(fvWithTax)} {currencySymbol}</strong>
                  </div>
                  <div style={{ 
                    width: '100%', 
                    height: '14px', 
                    background: 'rgba(0, 0, 0, 0.25)', 
                    borderRadius: '20px', 
                    overflow: 'hidden',
                    border: '1px solid rgba(255, 255, 255, 0.05)'
                  }}>
                    <div style={{ 
                      width: fvNoTax > 0 ? `${(fvWithTax/fvNoTax)*100}%` : '0%', 
                      height: '100%', 
                      background: 'linear-gradient(90deg, var(--accent-blue), #2563eb)',
                      borderRadius: '20px',
                      transition: 'width 0.5s ease-in-out'
                    }}></div>
                  </div>
                </div>

                {hasTax && (
                  <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', borderLeft: isEn ? '4px solid var(--accent-red)' : 'none', borderRight: isEn ? 'none' : '4px solid var(--accent-red)' }}>
                    <div style={{ color: 'var(--accent-red)', fontSize: '1.1rem', marginBottom: '0.3rem' }}>
                      {isEn ? 'Wealth Vaporized into thin air:' : 'الثروة المهدورة والضائعة للتراب:'}
                    </div>
                    <div style={{ color: 'var(--accent-red)', fontSize: '2rem', fontWeight: 'bold' }}>{formatCurrency(taxLoss)} {currencySymbol}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* PART 2: DREAM FUND REVERSE ENGINEERING */}
        <div style={{ paddingTop: '3rem', borderTop: '2px dashed var(--glass-border)' }}>
            <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
              <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
                <Plane size={36} /> {isEn ? 'The Big Dreams Fund (Private Jet)' : 'صندوق الأحلام الكبيرة (الطيارة الخاصة)'}
              </h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
                {isEn 
                  ? 'A crazy but fun Excel question! If you wanted to buy a massive dream at retirement.. how much do you need to save yearly right now?' 
                  : 'هذا سؤال مجنون ولكنه ممتع جداً في الإكسيل! لو أردت أن تشتري يوماً ما هدفاً فلكياً عند تقاعدك.. كم يجب أن تدفع سنوياً من الآن لتحصل عليه؟'}
              </p>
            </header>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
              
              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <div style={{ width: '200px' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                    {isEn ? 'Dream Price?' : 'ما هو سعر حلمك؟'}
                  </label>
                  <FinancialNumberInput aria-label={isEn ? 'Dream Price?' : 'ما هو سعر حلمك؟'} name="dreamCost" className="input-field" value={state.dreamCost ?? ''} onChange={handleChange}/>
                </div>
                <div style={{ width: '150px' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                    {isEn ? 'In how many years?' : 'بعد كم سنة؟'}
                  </label>
                  <FinancialNumberInput aria-label={isEn ? 'In how many years?' : 'بعد كم سنة؟'} formatAs="number" name="dreamYears" className="input-field" value={state.dreamYears ?? ''} onChange={handleChange} min="1" max="60"/>
                </div>
                <div style={{ width: '150px' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                    {isEn ? 'Target Return (%)' : 'العائد المستهدف (%)'}
                  </label>
                  <FinancialNumberInput aria-label={isEn ? 'Target Return (%)' : 'العائد المستهدف (%)'} formatAs="number" name="dreamReturn" className="input-field" value={state.dreamReturn ?? ''} onChange={handleChange} step="0.5" max="30"/>
                </div>
                <div style={{ width: '150px' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                    {isEn ? 'Tax Rate (%)' : 'الضريبة (%)'}
                  </label>
                  <FinancialNumberInput aria-label={isEn ? 'Tax Rate (%)' : 'الضريبة (%)'} formatAs="number" name="dreamTaxRate" className="input-field" value={state.dreamTaxRate ?? ''} onChange={handleChange} max="60"/>
                </div>
              </div>

              <div style={{ background: 'var(--bg-secondary)', padding: '3rem', borderRadius: '24px', border: '1px solid var(--accent-gold)', textAlign: 'center', width: '100%', maxWidth: '600px' }}>
                <h4 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.5rem' }}>
                  {isEn ? 'To achieve this massive dream, you must save:' : 'لتحقيق هذا الحلم الفلكي، عليك اقتطاع وادخار:'}
                </h4>
                <div style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 'bold', color: 'var(--accent-gold)', marginBottom: '0.5rem', letterSpacing: '2px', direction: 'ltr' }}>
                  {formatCurrency(dreamReq)} {currencySymbol}
                </div>
                <div style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>
                  {isEn ? `annually for ${state.dreamYears} years` : `سنوياً لمدة ${state.dreamYears} سنة`}
                </div>
                <div style={{ marginTop: '1.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {isEn 
                    ? `Using reverse financial engineering, we account for reaching ${formatCurrency(state.dreamCost / (1-(state.dreamTaxRate/100)))} gross to cover both purchases and taxes.` 
                    : `باستخدام الهندسة المالية العكسية، أخذنا في الحسبان الوصول لمبلغ ${formatCurrency(state.dreamCost / (1-(state.dreamTaxRate/100)))} الإجمالي لتغطية المشتريات والضرائب معاً.`}
                </div>
              </div>

            </div>
        </div>

      </div>
    </div>
  );
}
