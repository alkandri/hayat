import React, { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { FlaskConical, Settings, LineChart, AlertTriangle, CheckCircle } from 'lucide-react';
export default function WhatIfSimulator() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang, t } = useLanguage();
  const isEn = lang === 'en';
  
  const simData = financialData?.simulatorData || { assetCost: 30000, downPayment: 5000, interestRate: 5, years: 5, enabled: false };
  const currency = financialData?.settings?.currencySymbol || '';
  
  const [cost, setCost] = useState(simData.assetCost);
  const [down, setDown] = useState(simData.downPayment);
  const [rate, setRate] = useState(simData.interestRate);
  const [years, setYears] = useState(simData.years);
  
  // Formatters
  const fmtC = (val) => new Intl.NumberFormat('en-US', { numberingSystem: 'latn', style: 'currency', currency: 'KWD' }).format(val).replace('KWD', currency);
  
  // Math
  const financed = Math.max(0, cost - down);
  const monthlyRate = rate / 100 / 12;
  const numPayments = years * 12;
  let monthlyPayment = 0;
  if (rate === 0) {
    monthlyPayment = numPayments > 0 ? financed / numPayments : 0;
  } else {
    monthlyPayment = numPayments > 0 ? (financed * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -numPayments)) : 0;
  }
  
  const totalInterest = Math.max(0, (monthlyPayment * numPayments) - financed);
  
  // Baseline Data
  const dInc = financialData?.incomeStatement?.income || {};
  const dExp = financialData?.incomeStatement?.expenses || {};
  const mIncome = Object.values(dInc).reduce((a, b) => a + (Number(b) || 0), 0);
  const mExpensesOrig = Object.values(dExp).reduce((a, b) => a + (Number(b) || 0), 0);
  const mSavingsOrig = mIncome - mExpensesOrig;
  
  const mSavingsNew = mSavingsOrig - monthlyPayment;
  
  // Impact Arrays (for 5 years)
  const chartPoints = 60; // 5 years * 12 months
  const baselineNetWorth = [];
  const simulatedNetWorth = [];
  
  const assets = financialData?.balanceSheet?.assets || {};
  const liab = financialData?.balanceSheet?.liabilities || {};
  const startAssets = Object.values(assets).reduce((a, b) => a + (Number(b)||0), 0);
  const startLiab = Object.values(liab).reduce((a, b) => a + (Number(b)||0), 0);
  const startNw = startAssets - startLiab;
  
  let currentNwBase = startNw;
  let currentNwSim = startNw - down + cost - financed; // Initial drop is 0 since we traded down payment for equity + debt. Wait: Assets = startAssets - down + cost. Liab = startLiab + financed. NW = (startAssets - down + cost) - (startLiab + financed) = startNw. No immediate drop in NW conceptually unless we account for immediate depreciation. We'll add 10% depreciation upon purchase for realism (like buying a car).
  const immediateDepreciation = cost * 0.10;
  currentNwSim -= immediateDepreciation;
  
  let assetValue = cost - immediateDepreciation;
  let currentDebt = financed;
  
  for (let m = 1; m <= chartPoints; m++) {
     // Baseline: NW grows by monthly savings
     currentNwBase += mSavingsOrig;
     baselineNetWorth.push(currentNwBase);
     
     // Simulated: NW grows by new monthly savings + equity paid down - depreciation
     if (m <= numPayments) {
        const intPortion = currentDebt * monthlyRate;
        const princPortion = monthlyPayment - intPortion;
        currentDebt -= princPortion;
     }
     
     // Depreciate asset 1% per month roughly (12% per year)
     const depAmount = assetValue * 0.01;
     assetValue -= depAmount;
     
     currentNwSim += mSavingsNew; // Cash adds up
     // Debt decreases already accounted for by cash payment, wait.
     // To track exact NW:
     // Cash = startingCash + (mSavingsNew * m) - down
     // Asset value = assetValue
     // Debt = currentDebt
     // Let's just do a simplified step:
     // NW change = savings (adds to NW) - interest paid (reduces NW) - depreciation (reduces NW)
     const intPaid = m <= numPayments ? currentDebt * monthlyRate : 0;
     const nwChange = mSavingsNew - intPaid - depAmount + (m <= numPayments ? monthlyPayment - intPaid : 0); // Wait, principal payment moves cash to equity, net 0.
     // Better simple NW: NW += Savings + PrincipalPaid - MonthlyPayment. Since Principal = Monthly - Int, NW += Savings - Int. But Asset depreciates.
     // So NW += mSavingsOrig (with old cashflow) OR NW += mSavingsNew - Depreciation. Wait, savings new already has monthlyPayment deducted.
     // Let's just track:
     // NW_sim = BaseNW_simulator (Cash + Investments + ... - overall Liab)
     // Let's keep it simple: 
     currentNwSim = currentNwSim + mSavingsNew + (m <= numPayments ? (monthlyPayment - intPaid) : 0) - depAmount;
     
     simulatedNetWorth.push(currentNwSim);
  }
  
  // Scale for SVG
  const minNW = Math.min(startNw, ...baselineNetWorth, ...simulatedNetWorth);
  const maxNW = Math.max(startNw, ...baselineNetWorth, ...simulatedNetWorth);
  const range = maxNW - minNW || 1;
  const svgWidth = 800;
  const svgHeight = 200;
  
  const getPath = (data) => {
    return data.map((val, i) => {
      const x = (i / (chartPoints - 1)) * svgWidth;
      const y = svgHeight - ((val - minNW) / range) * svgHeight;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };
  
  const handleSave = () => {
    updateExerciseData('simulatorData', { assetCost: parseFloat(cost)||0, downPayment: parseFloat(down)||0, interestRate: parseFloat(rate)||0, years: parseFloat(years)||0, enabled: true });
  };
  
  return (
    <div className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.75rem' }}><FlaskConical size={32} color="var(--accent-dash)" /> {isEn ? '"What-If" Simulator' : 'محاكي القرارات (ماذا لو؟)'}</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Preview how a major purchase impacts your cash flow and net worth over time.' : 'اختبر تأثير القرارات المالية الكبيرة (سكن، سيارة) على سيولتك وصافي ثروتك في المستقبل.'}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '2rem' }}>
        
        {/* Controls */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
           <h3 style={{ marginBottom: '1.5rem', color: 'var(--text-primary)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Settings size={20} color="var(--text-muted)" /> {isEn ? 'Configure Asset' : 'إعدادات الشراء'}</h3>
           
           <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
             <div>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                 <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Asset Price' : 'قيمة الأصل (سعر الشراء)'}</label>
                 <span style={{ fontWeight: 'bold', color: 'var(--accent-make)' }}>{fmtC(cost)}</span>
               </div>
               <input type="range" min="1000" max="150000" step="1000" value={cost} onChange={e => setCost(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-make)' }} />
             </div>
             
             <div>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                 <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Down Payment' : 'الدفعة الأولى (كاش)'}</label>
                 <span style={{ fontWeight: 'bold', color: 'var(--accent-protect)' }}>{fmtC(down)}</span>
               </div>
               <input type="range" min="0" max={cost} step="500" value={down} onChange={e => setDown(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-protect)' }} />
             </div>
             
             <div>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                 <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Interest / Profit Rate' : 'نسبة المرابحة / الفائدة السنوية'}</label>
                 <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>{rate}%</span>
               </div>
               <input type="range" min="0" max="15" step="0.5" value={rate} onChange={e => setRate(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--danger)' }} />
             </div>
             
             <div>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                 <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Term (Years)' : 'سنوات السداد'}</label>
                 <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{years} {isEn ? 'Years' : 'سنوات'}</span>
               </div>
               <input type="range" min="1" max="15" step="1" value={years} onChange={e => setYears(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--text-primary)' }} />
             </div>
           </div>
           
           <button onClick={handleSave} className="btn btn-secondary" style={{ width: '100%', marginTop: '2rem' }}>
             {isEn ? 'Save Scenario' : 'حفظ السيناريو'}
           </button>
        </div>
        
        {/* Results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
             <div style={{ textAlign: 'center', padding: '1.5rem 1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', overflow: 'hidden' }}>
               <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{isEn ? 'Monthly Payment' : 'القسط الشهري'}</div>
               <div style={{ fontSize: 'clamp(1.2rem, 4vw, 1.6rem)', fontWeight: 'bold', color: 'var(--danger)' }}>
                 {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'KWD', maximumFractionDigits: 0 }).format(monthlyPayment).replace('KWD', currency)}
               </div>
             </div>
             <div style={{ textAlign: 'center', padding: '1.5rem 1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', overflow: 'hidden' }}>
               <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{isEn ? 'Total Interest' : 'إجمالي الفوائد'}</div>
               <div style={{ fontSize: 'clamp(1.2rem, 4vw, 1.6rem)', fontWeight: 'bold', color: 'var(--danger)' }}>
                 {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'KWD', maximumFractionDigits: 0 }).format(totalInterest).replace('KWD', currency)}
               </div>
             </div>
          </div>
          
          <div className="glass-panel" style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
             <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><LineChart size={20} color="var(--accent-make)" /> {isEn ? '5-Year Net Worth Projection' : 'تأثير القرار على صافي ثروتك (٥ سنوات)'}</h3>
             
             <div style={{ flex: 1, position: 'relative', marginTop: '1rem' }}>
               <svg style={{ width: '100%', height: '100%', overflow: 'visible' }} preserveAspectRatio="none" viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
                  {/* Grid Lines */}
                  <line x1="0" y1={svgHeight/2} x2={svgWidth} y2={svgHeight/2} stroke="var(--border)" strokeDasharray="5,5" />
                  <line x1="0" y1={svgHeight} x2={svgWidth} y2={svgHeight} stroke="var(--border)" strokeDasharray="5,5" />
                  
                  {/* Lines */}
                  <path d={getPath(baselineNetWorth)} fill="none" stroke="var(--save)" strokeWidth="3" opacity="0.4" strokeDasharray="10,5" />
                  <path d={getPath(simulatedNetWorth)} fill="none" stroke="var(--accent-dash)" strokeWidth="4" />
               </svg>
             </div>
             
             <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '12px', height: '4px', background: 'var(--save)', opacity: 0.4 }}></div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'Without Purchase' : 'بدون الشراء'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '12px', height: '4px', background: 'var(--accent-dash)' }}></div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'With Purchase' : 'بعد تحقيق السيناريو'}</span>
                </div>
             </div>
             
          </div>

        </div>

      </div>
      
      {/* Alert Card */}
      {mSavingsNew < 0 && (
        <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '4px solid var(--danger)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
           <AlertTriangle size={36} color="var(--danger)" style={{ flexShrink: 0 }} />
           <div>
              <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{isEn ? 'Negative Cash-flow Warning!' : 'تحذير سيولة نقدية!'}</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{isEn ? `This purchase will put your monthly savings in the negative (${fmtC(mSavingsNew)}). You cannot safely afford this.` : `هذا القسط سيجعل توفيرك الشهري بالسالب (${fmtC(mSavingsNew)}). اتخاذ هذا القرار يشكل خطراً كبيراً على صحتك المالية.`}</p>
           </div>
        </div>
      )}
      
      {mSavingsNew > 0 && monthlyPayment > 0 && (
        <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '4px solid var(--save)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
           <CheckCircle size={36} color="var(--save)" style={{ flexShrink: 0 }} />
           <div>
              <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{isEn ? 'Cash-flow is Safe' : 'حالة سيولة آمنة'}</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{isEn ? `You will still have ${fmtC(mSavingsNew)} saved every month after this purchase.` : `ستتمكن من تغطية القسط بأمان وسيتبقى لك فائض نقدي بقيمة ${fmtC(mSavingsNew)} شهرياً.`}</p>
           </div>
        </div>
      )}

    </div>
  );
}
