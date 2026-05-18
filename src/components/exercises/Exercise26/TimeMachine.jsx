import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../../context/LanguageContext';
import { useFinanceData } from '../../../context/FinanceContext';
import { formatCurrency, formatNum } from '../../../utils/financeMath';
import { Hourglass, TrendingUp, Sparkles, AlertCircle, Banknote, Clock, Percent, ArrowLeft, ArrowRight } from 'lucide-react';

export default function TimeMachine() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';
  
  const settings = financialData?.settings || {};
  const currency = settings.currencySymbol || 'KWD';
  
  // Default states
  const [principal, setPrincipal] = useState(10000);
  const [monthly, setMonthly] = useState(500);
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(8);

  const calculateData = useMemo(() => {
    const data = [];
    let currentPrincipal = Number(principal);
    let currentTotal = Number(principal);
    const r = Number(rate) / 100;
    const m = Number(monthly);
    
    // We want to show about 10-20 bars maximum so it fits nicely
    const step = Math.max(1, Math.floor(years / 20));

    for (let y = 1; y <= years; y++) {
      // Add 12 months of contributions and interest
      for (let i = 0; i < 12; i++) {
        currentTotal = currentTotal * (1 + r / 12) + m;
        currentPrincipal += m;
      }
      
      if (y === years || y % step === 0 || y === 1) {
        data.push({
          year: y,
          principal: currentPrincipal,
          interest: currentTotal - currentPrincipal,
          total: currentTotal
        });
      }
    }
    return data;
  }, [principal, monthly, years, rate]);

  const maxTotal = calculateData.length > 0 ? calculateData[calculateData.length - 1].total : 1;
  const finalData = calculateData.length > 0 ? calculateData[calculateData.length - 1] : { total: 0, interest: 0, principal: 0 };

  return (
    <div className="animate-fade-in-up screen-container" style={{ maxWidth: '1200px' }}>
      
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '-1rem', position: 'relative', zIndex: 50 }}>
        <button onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold' }} className="hover-effect">
          {isEn ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {isEn ? 'Back to Dashboard' : 'العودة للداشبورد'}
        </button>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-blue)', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
          <Hourglass size={40} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', marginBottom: '1rem', color: 'var(--text-primary)' }}>
          {isEn ? 'The Compound Time Machine' : 'آلة الزمن التراكمية'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto' }}>
          {isEn 
            ? 'See how time and consistency turn small habits into massive wealth.' 
            : 'اكتشف كيف يحول الوقت والاستمرارية مبالغك الصغيرة إلى ثروة هائلة عبر سحر الفائدة التراكمية.'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        
        {/* Controls */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Sparkles size={20} color="var(--accent-gold)" /> 
            {isEn ? 'Set Your Parameters' : 'أدخل متغيراتك الزمنية'}
          </h3>

          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Banknote size={16} /> {isEn ? 'Initial Investment' : 'رأس المال المبدئي'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatCurrency(principal, currency)}</span>
            </label>
            <input 
              type="range" 
              min="0" max="100000" step="1000" 
              value={principal} 
              onChange={(e) => setPrincipal(e.target.value)} 
              style={{ width: '100%', accentColor: 'var(--accent-blue)' }} 
            />
          </div>

          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><TrendingUp size={16} /> {isEn ? 'Monthly Contribution' : 'الإضافة الشهرية'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatCurrency(monthly, currency)}</span>
            </label>
            <input 
              type="range" 
              min="0" max="5000" step="50" 
              value={monthly} 
              onChange={(e) => setMonthly(e.target.value)} 
              style={{ width: '100%', accentColor: 'var(--accent-save)' }} 
            />
          </div>

          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Clock size={16} /> {isEn ? 'Years to Grow' : 'السنوات للنمو'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{years} {isEn ? 'Years' : 'سنة'}</span>
            </label>
            <input 
              type="range" 
              min="1" max="40" step="1" 
              value={years} 
              onChange={(e) => setYears(e.target.value)} 
              style={{ width: '100%', accentColor: 'var(--accent-protect)' }} 
            />
          </div>

          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Percent size={16} /> {isEn ? 'Expected Annual Return' : 'العائد السنوي المتوقع'}</span>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{rate}%</span>
            </label>
            <input 
              type="range" 
              min="1" max="20" step="1" 
              value={rate} 
              onChange={(e) => setRate(e.target.value)} 
              style={{ width: '100%', accentColor: 'var(--accent-make)' }} 
            />
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <AlertCircle size={12} /> {isEn ? 'S&P 500 average is ~8-10% historically.' : 'المتوسط التاريخي لمؤشر S&P 500 هو حوالي 8-10%.'}
            </div>
          </div>
        </div>

        {/* Visualizer */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                {isEn ? 'Future Value' : 'القيمة المستقبلية المتوقعة'}
              </div>
              <div style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)', fontWeight: 'bold', color: 'var(--accent-save)' }}>
                {formatCurrency(finalData.total, currency)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div style={{ width: '12px', height: '12px', background: 'var(--bg-input)', borderRadius: '3px' }}></div>
                {isEn ? 'Your Money' : 'أموالك التي دفعتها'}
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {formatCurrency(finalData.principal, currency)}
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div style={{ width: '12px', height: '12px', background: 'var(--accent-make)', borderRadius: '3px', boxShadow: '0 0 10px rgba(246,173,85,0.4)' }}></div>
                {isEn ? 'Compound Magic' : 'سحر التراكم (أرباح)'}
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--accent-make)', marginTop: '0.2rem' }}>
                {formatCurrency(finalData.interest, currency)} ({formatNum((finalData.interest / finalData.total) * 100)}%)
              </div>
            </div>
          </div>

          {/* Chart Area */}
          <div style={{ flex: 1, minHeight: '250px', display: 'flex', alignItems: 'flex-end', gap: '4px', position: 'relative' }}>
            {calculateData.map((d, idx) => {
              const hPrin = (d.principal / maxTotal) * 100;
              const hInt = (d.interest / maxTotal) * 100;
              return (
                <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', group: 'true', position: 'relative' }}>
                  <div className="tooltip-container" style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', borderBottom: 'none' }}>
                     {/* Interest Bar */}
                     <div style={{ width: '100%', height: `${hInt}%`, background: 'var(--accent-make)', borderRadius: '4px 4px 0 0', opacity: 0.85, transition: 'height 0.5s cubic-bezier(0.4, 0, 0.2, 1)' }}></div>
                     {/* Principal Bar */}
                     <div style={{ width: '100%', height: `${hPrin}%`, background: 'var(--bg-hover)', borderRadius: hInt === 0 ? '4px 4px 0 0' : '0', transition: 'height 0.5s cubic-bezier(0.4, 0, 0.2, 1)' }}></div>
                     
                     <div className="tooltip-text" style={{ bottom: '110%', width: '180px' }}>
                       <strong>{isEn ? `Year ${d.year}` : `السنة ${d.year}`}</strong>
                       <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.8rem' }}>
                         <span>{isEn ? 'Total:' : 'الإجمالي:'}</span>
                         <span style={{ color: 'var(--save)' }}>{formatCurrency(d.total, currency)}</span>
                       </div>
                       <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.25rem', fontSize: '0.8rem' }}>
                         <span>{isEn ? 'Profits:' : 'الأرباح:'}</span>
                         <span style={{ color: 'var(--accent-make)' }}>{formatCurrency(d.interest, currency)}</span>
                       </div>
                     </div>
                  </div>
                  
                  {/* X-Axis Label */}
                  <div style={{ position: 'absolute', bottom: '-25px', left: '0', width: '100%', textAlign: 'center', fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                    {idx === 0 || idx === calculateData.length - 1 || d.year % 5 === 0 ? d.year : ''}
                  </div>
                </div>
              )
            })}
          </div>

        </div>
      </div>
      
    </div>
  );
}
