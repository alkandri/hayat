import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';

export default function TaxAndDreams() {
  const { financialData, updateExerciseData } = useFinanceData();
  const settings = financialData?.settings || {};
  
  const initialData = financialData?.taxAndDreams || {
    taxRate: 0, 
    annualSavings: 16000,
    years: 30,
    expectedReturn: 12.5,
    dreamCost: 65000000,
    dreamYears: 50,
    dreamReturn: 17,
    dreamTaxRate: 0
  };

  const [state, setState] = useState(initialData);

  useEffect(() => {
    updateExerciseData('taxAndDreams', state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const handleChange = (e) => {
    setState({ ...state, [e.target.name]: Number(e.target.value) });
  };

  // Math Logic for Tax Impact Calculation (Future Value of Series, Annual)
  // Non-taxed account FV
  const calculateFV = (P, rate, years) => {
    if (years <= 0 || rate <= 0) return P * years;
    const r = rate / 100;
    return P * ((Math.pow(1 + r, years) - 1) / r);
  };
  
  // Annual growth but tax applies ONLY at the final massive payout (Tax Deferred logic in Ex12)
  // According to EX12: We grow it at 12.5%, then hit the Final Amount with 40% tax.
  // BUT the exercise also compares it to paying 40% tax *annually*. Let's stick to the simplest "Tax Deferred vs Tax Free" or "Final Tax Impact" mechanic.
  // Actually EX12 compares: "Tax Free Account (0%)" vs "Tax Deferred (Tax applied at very end)".
  const fvNoTax = calculateFV(state.annualSavings, state.expectedReturn, state.years);
  const taxLoss = fvNoTax * (state.taxRate / 100);
  const fvWithTax = fvNoTax - taxLoss;

  // Dream Section (PMT Calculation)
  // Needs to find P where (P * FV_Factor) * (1 - dreamTaxRate) = DreamCost
  const calculateDreamPMT = (targetCost, rate, years, taxPct) => {
    if (years <= 0 || targetCost <= 0) return 0;
    const r = rate / 100;
    const postTaxTarget = targetCost / (1 - (taxPct/100)); // The gross amount needed before tax slice
    if (r === 0) return postTaxTarget / years;
    const divisor = ((Math.pow(1 + r, years) - 1) / r);
    return postTaxTarget / divisor;
  };

  const dreamReq = calculateDreamPMT(state.dreamCost, state.dreamReturn, state.dreamYears, state.dreamTaxRate);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', { numberingSystem: 'latn', maximumFractionDigits: 0 }).format(val);
  };

  const hasTax = state.taxRate > 0;

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: 'right' }}>
        
        {/* PART 1: THE TAX MONSTER */}
        <div style={{ marginBottom: '5rem' }}>
          <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
            <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-red)' }}>💸 أثر الضرائب على الثروة</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
              كيف يقوم قانون الضرائب بالتهام أرباحك التراكمية؟
            </p>
          </header>

          {state.taxRate === 0 && (
            <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', border: '1px solid var(--accent-green)', textAlign: 'center', marginBottom: '2rem', color: 'var(--accent-green)' }}>
              <strong>ملاحظة هامة (نعمة كويتية 🇰🇼):</strong> في الكويت والعديد من دول الخليج لا توجد ضرائب على الدخل، وهذا يعطيك ميزة استثمارية هائلة. ولكن خذ في الاعتبار أنك ستدفع ضرائب فعلية إذا كنت تستثمر في الأسواق الأجنبية (مثل اقتطاع 30% من أرباح الأسهم الأمريكية لغير الأمريكيين). جرب وضع نسبة ضريبية لترى كيف تتبخر الأرباح!
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr', gap: '2rem' }}>
            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الادخار السنوي المتوقع</label>
                <input type="number" name="annualSavings" className="input-field" value={state.annualSavings || ''} onChange={handleChange} min="0"/>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>عدد السنوات</label>
                <input type="number" name="years" className="input-field" value={state.years || ''} onChange={handleChange} min="1"/>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>العائد السنوي (%)</label>
                <input type="number" min="0" name="expectedReturn" className="input-field" value={state.expectedReturn || ''} onChange={handleChange} step="0.5"/>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--accent-red)', fontWeight: 'bold' }}>معدل الضريبة (%)</label>
                <input type="number" name="taxRate" className="input-field" style={{ borderColor: hasTax ? 'var(--accent-red)' : ''}} value={state.taxRate || ''} onChange={handleChange} min="0" max="99"/>
              </div>
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <h3 style={{ fontSize: '1.2rem', textAlign: 'center', marginBottom: '2rem', color: 'var(--text-primary)' }}>المقارنة الفاجعة: حساب معفى ضد حساب خاضع للضريبة</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--accent-green)' }}>ثروتك الصافية (دون ضرائب 0%):</span>
                    <strong style={{ color: 'var(--accent-green)' }}>{formatCurrency(fvNoTax)}</strong>
                  </div>
                  <div style={{ width: '100%', height: '10px', background: 'var(--glass-bg)', borderRadius: '5px', overflow: 'hidden' }}>
                    <div style={{ width: '100%', height: '100%', background: 'var(--accent-green)' }}></div>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>ثروتك المتبقية (بعد {state.taxRate}% ضريبة):</span>
                    <strong style={{ color: hasTax ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{formatCurrency(fvWithTax)}</strong>
                  </div>
                  <div style={{ width: '100%', height: '10px', background: 'var(--glass-bg)', borderRadius: '5px', overflow: 'hidden' }}>
                    <div style={{ width: `${(fvWithTax/fvNoTax)*100}%`, height: '100%', background: 'var(--accent-blue)' }}></div>
                  </div>
                </div>

                {hasTax && (
                  <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', borderLeft: '4px solid var(--accent-red)' }}>
                    <div style={{ color: 'var(--accent-red)', fontSize: '1.1rem', marginBottom: '0.3rem' }}>الثروة المهدورة والضائعة للتراب:</div>
                    <div style={{ color: 'var(--accent-red)', fontSize: '2rem', fontWeight: 'bold' }}>{formatCurrency(taxLoss)} {settings?.currency || 'د.ك'}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>


        {/* PART 2: DREAM FUND REVERSE ENGINEERING */}
        <div style={{ paddingTop: '3rem', borderTop: '2px dashed var(--glass-border)' }}>
            <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
              <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)' }}>🛩️ صندوق الأحلام الكبيرة (الطيارة الخاصة)</h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
                هذا سؤال مجنون ولكنه ممتع جداً في الإكسيل! لو أردت أن تشتري يوماً ما هدفاً فلكياً عند تقاعدك.. كم يجب أن تدفع سنوياً من الآن لتحصل عليه؟
              </p>
            </header>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
              
              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <div style={{ width: '200px' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>ما هو سعر حلمك؟</label>
                  <input type="number" name="dreamCost" className="input-field" value={state.dreamCost || ''} onChange={handleChange} min="0"/>
                </div>
                <div style={{ width: '150px' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>بعد كم سنة؟</label>
                  <input type="number" name="dreamYears" className="input-field" value={state.dreamYears || ''} onChange={handleChange} min="1"/>
                </div>
                <div style={{ width: '150px' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>عائد المغامرة (%)</label>
                  <input type="number" min="0" name="dreamReturn" className="input-field" value={state.dreamReturn || ''} onChange={handleChange} step="0.5"/>
                </div>
                <div style={{ width: '150px' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الضريبة (%)</label>
                  <input type="number" name="dreamTaxRate" className="input-field" value={state.dreamTaxRate || ''} onChange={handleChange} min="0" max="99"/>
                </div>
              </div>

              <div style={{ background: 'var(--bg-secondary)', padding: '3rem', borderRadius: '24px', border: '1px solid var(--accent-gold)', textAlign: 'center', width: '100%', maxWidth: '600px' }}>
                <h4 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.5rem' }}>لتحقيق هذا الحلم الفلكي، عليك اقتطاع وادخار:</h4>
                <div style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 'bold', color: 'var(--accent-gold)', marginBottom: '0.5rem', letterSpacing: '2px' }}>
                  {formatCurrency(dreamReq)}
                </div>
                <div style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>سنوياً لمدة {state.dreamYears} سنة</div>
                <div style={{ marginTop: '1.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  باستخدام الهندسة المالية العكسية، أخذنا في الحسبان الوصول لمبلغ {(state.dreamCost / (1-(state.dreamTaxRate/100))).toFixed(0)} الإجمالي لتغطية المشتريات والضرائب معاً.
                </div>
              </div>

            </div>
        </div>

      </div>
    </div>
  );
}
