import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { formatCurrency, formatNum } from '@/shared/lib/utils/financeMath';
import { Hourglass, TrendingUp, Sparkles, AlertCircle, Banknote, Clock, Percent, ArrowLeft, ArrowRight } from 'lucide-react';

export default function TimeMachine() {
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';
  
  const settings = financialData?.settings || {};
  const currency = settings.currencySymbol || 'KWD';

  const markSimulated = () => {
    try {
      if (typeof window === 'undefined') return;
      const u = useAuthStore.getState().currentUser;
      const k = u?.id || u?.name;
      if (k) window.localStorage.setItem(`hayat_simulated_${k}`, 'true');
    } catch {}
  };
  
  // Default states
  const [principal, setPrincipal] = useState(10000);
  const [monthly, setMonthly] = useState(500);
  const [years, setYears] = useState(settings.retirementAge && settings.age ? Math.max(1, Math.min(40, Number(settings.retirementAge) - Number(settings.age))) : 20);
  const [rate, setRate] = useState(settings.investReturn !== undefined && settings.investReturn !== null && Number(settings.investReturn) > 0 ? Number(settings.investReturn) : 8);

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
      
      if (y === Number(years) || y % step === 0 || y === 1) {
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

  const simulatedTotalAt8 = useMemo(() => {
    let total = Number(principal);
    const r = 0.08;
    const m = Number(monthly);
    for (let y = 1; y <= years; y++) {
      for (let i = 0; i < 12; i++) {
        total = total * (1 + r / 12) + m;
      }
    }
    return total;
  }, [principal, monthly, years]);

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
          {isEn ? 'The Compound Time Machine' : 'المحاكي المالي المستقبلي'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto' }}>
          {isEn 
            ? 'See how time and consistency turn small habits into massive wealth.' 
            : 'اكتشف كيف يحول الوقت والاستمرارية مبالغك الصغيرة إلى ثروة هائلة عبر سحر الفائدة التراكمية.'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        
        {/* Controls */}
        <div onChangeCapture={markSimulated} className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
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
              aria-label={isEn ? 'Initial Investment' : 'رأس المال المبدئي'} onChange={(e) => setPrincipal(Number(e.target.value))} 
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
              aria-label={isEn ? 'Monthly Contribution' : 'الإضافة الشهرية'} onChange={(e) => setMonthly(Number(e.target.value))} 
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
              aria-label={isEn ? 'Years to Grow' : 'السنوات للنمو'} onChange={(e) => setYears(Number(e.target.value))} 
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
              min="0" max="20" step="1" 
              value={rate} 
              aria-label={isEn ? 'Expected Annual Return' : 'العائد السنوي المتوقع'} onChange={(e) => setRate(Number(e.target.value))} 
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
                {formatCurrency(finalData.interest, currency)} ({formatNum(finalData.total > 0 ? (finalData.interest / finalData.total) * 100 : 0)}%)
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

      {/* Dynamic Explanation */}
      <div className="glass-panel animate-fade-in" style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(56, 189, 248, 0.05)', borderColor: 'rgba(56, 189, 248, 0.2)' }}>
        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-blue)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>
          <Sparkles size={20} />
          {isEn ? 'Smart Read of Your Time Machine' : '💡 قراءة ذكية للمحاكي المالي المستقبلي الخاص بك'}
        </h4>
        <p style={{ color: 'var(--text-primary)', lineHeight: '1.7', fontSize: '1rem', margin: 0 }}>
          {isEn ? (
            <>
              In <strong>{years} years</strong>, you will deposit a total of <strong>{formatCurrency(finalData.principal, currency)}</strong> from your own savings. {Number(rate) > 0 ? <>Thanks to the magic of compounding (at <strong>{rate}%</strong>), your invested funds will work on your behalf to generate net profits of <strong style={{ color: 'var(--accent-make)' }}>{formatCurrency(finalData.interest, currency)}</strong> without any extra effort, bringing your total future wealth to <strong style={{ color: 'var(--accent-save)' }}>{formatCurrency(finalData.total, currency)}</strong>. This means that profits alone will make up about <strong>{(finalData.total > 0 ? (finalData.interest / finalData.total) * 100 : 0).toFixed(0)}%</strong> of your future wealth!</> : <>At a <strong>0%</strong> expected return, your deposits do not compound, keeping your future balance at <strong style={{ color: 'var(--accent-save)' }}>{formatCurrency(finalData.total, currency)}</strong>. Increase the expected return slider to see compound growth!</>}
            </>
          ) : (
            <>
              في غضون <strong>{years} سنة</strong>، ستقوم بإيداع مبالغ إجمالية من تعبك الخاص تعادل <strong>{formatCurrency(finalData.principal, currency)}</strong>. {Number(rate) > 0 ? <>بفضل سحر العائد التراكمي (<strong>{rate}%</strong>)، فإن أموالك المستثمرة ستعمل بالنيابة عنك لتوليد أرباح صافية بقيمة <strong style={{ color: 'var(--accent-make)' }}>{formatCurrency(finalData.interest, currency)}</strong> دون أي جهد إضافي منك، لتبلغ ثروتك الإجمالية <strong style={{ color: 'var(--accent-save)' }}>{formatCurrency(finalData.total, currency)}</strong>. هذا يعني أن الأرباح وحدها شكّلت حوالي <strong>{(finalData.total > 0 ? (finalData.interest / finalData.total) * 100 : 0).toFixed(0)}%</strong> من إجمالي ثروتك المستقبلية!</> : <>عند معدل عائد متوقع <strong>0%</strong>، لا تتراكم أرباح استثمارية، فيبقى رصيدك المستقبلي مساوياً لإيداعاتك (<strong style={{ color: 'var(--accent-save)' }}>{formatCurrency(finalData.total, currency)}</strong>). ارفع مؤشر العائد السنوي المتوقع لمشاهدة أثر الفائدة المركبة!</>}
            </>
          )}
        </p>
      </div>

      {/* Smart Tip */}
      <div className="glass-panel animate-fade-in" style={{ marginTop: '1.5rem', padding: '1.5rem', background: rate < 8 ? 'rgba(16, 185, 129, 0.05)' : 'rgba(246, 173, 85, 0.05)', borderColor: rate < 8 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(246, 173, 85, 0.2)' }}>
        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: rate < 8 ? 'var(--accent-save)' : 'var(--accent-gold)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>
          <TrendingUp size={20} />
          {rate < 8 ? (
            isEn ? 'Double Your Time Power' : 'ضاعف قوتك الزمنية'
          ) : (
            isEn ? 'Excellent Investment Return Target' : 'هدف استثماري ممتاز'
          )}
        </h4>
        <p style={{ color: 'var(--text-primary)', lineHeight: '1.7', fontSize: '0.95rem', margin: 0 }}>
          {rate < 8 ? (
            isEn ? (
              <>
                You are currently expecting a return of <strong>{rate}%</strong>. Did you know that if you raise your return target to <strong>8%</strong> (by investing in balanced index funds) while keeping the same contributions, your future value would jump from <strong>{formatCurrency(finalData.total, currency)}</strong> to <strong>{formatCurrency(simulatedTotalAt8, currency)}</strong>? Try adjusting the Expected Return slider to see the difference!
              </>
            ) : (
              <>
                أنت تستخدم حالياً عائداً متوقعاً بنسبة <strong>{rate}%</strong>. هل تعلم أنه إذا قمت برفع العائد إلى <strong>8%</strong> (عبر استثمار متوازن في صناديق المؤشرات) مع الحفاظ على نفس مدخراتك، فإن قيمتك المستقبلية ستقفز من <strong>{formatCurrency(finalData.total, currency)}</strong> إلى <strong>{formatCurrency(simulatedTotalAt8, currency)}</strong>؟ جرب تحريك مؤشر العائد الآن وشاهد الفرق السحري!
              </>
            )
          ) : (
            isEn ? (
              <>
                Great job! You are targeting an excellent return of <strong>{rate}%</strong>, which aligns with long-term historical stock market returns (~8-10% for the S&P 500). Keep maintaining this long-term investment perspective!
              </>
            ) : (
              <>
                أحسنت! أنت تستهدف عائداً ممتازاً بنسبة <strong>{rate}%</strong> يتماشى مع عوائد الأسواق العالمية ومؤشر S&P 500 على المدى الطويل (8-10% تاريخياً). استمر في الحفاظ على هذا المنظور الاستثماري بعيد المدى!
              </>
            )
          )}
        </p>
      </div>

      {/* Educational Guide */}
      <div className="glass-panel" style={{ marginTop: '1.5rem', padding: '2rem', background: 'rgba(255, 255, 255, 0.02)' }}>
        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
          {isEn ? '❓ How does the Compound Time Machine work?' : '❓ كيف يعمل المحاكي المالي المستقبلي؟'}
        </h4>
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.8', fontSize: '0.95rem', marginBottom: '1rem' }}>
          {isEn ? (
            <>
              Compound interest is what Albert Einstein called the <strong>&quot;Eighth Wonder of the World&quot;</strong>. When you invest, you earn profits. In the following year, you do not just earn profits on your original capital, but you earn profits on the cumulative sum of <strong>(Capital + Previous Profits)</strong>.
            </>
          ) : (
            <>
              الفائدة التراكمية هي ما أسماه ألبرت أينشتاين <strong>&quot;الأعجوبة الثامنة في العالم&quot;</strong>. عندما تستثمر، فإنك تحقق أرباحاً. في السنة التالية، أنت لا تجني أرباحاً على رأس مالك الأصلي فقط، بل تجني أرباحاً على <strong>(رأس المال + الأرباح السابقة)</strong>.
            </>
          )}
        </p>
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.8', fontSize: '0.95rem', margin: 0 }}>
          {isEn ? (
            <>
              The secret lies in the time curve: in the early years (from Year 1 to 5) you will notice that growth is slow and the curve is low, but after Year 10 and 15, the curve takes off vertically in an exponential fashion (<strong>Exponential Growth</strong>) because profits start generating massive profits on their own.
            </>
          ) : (
            <>
              السر يكمن في منحنى الوقت: في السنوات الأولى (من السنة 1 إلى 5) ستلاحظ أن النمو بطيء والمنحنى منخفض، ولكن بعد السنة 10 و 15، ينطلق المنحنى بشكل عمودي أسي (<strong>Exponential Growth</strong>) لأن الأرباح تبدأ بتوليد أرباح ضخمة بشكل ذاتي.
            </>
          )}
        </p>
      </div>
      
    </div>
  );
}
