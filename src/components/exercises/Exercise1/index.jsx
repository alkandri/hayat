import React, { useState, useEffect } from 'react';
import { useFinanceData, isDemoUser } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { fvAnnuity, fvLump, pmtForFV, formatCurrency } from '../../../utils/financeMath';
import GrowthChart, { LegendItem } from '../../ui/GrowthChart';
import { MessageCircle, Coffee, Car, Calculator, Target, Globe, Home } from 'lucide-react';

const CardHeader = ({ icon, title, subtitle }) => (
  <div style={{ marginBottom: '1.5rem' }}>
    <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
      <span>{icon}</span> <span>{title}</span>
    </h3>
    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>{subtitle}</p>
  </div>
);

export default function Exercise1() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const settings = financialData?.settings || {};
  const data = financialData?.exercise1 || {};
  const isDemo = isDemoUser(settings.firstName);

  // Example 1: Coffee
  const [e1Daily, setE1Daily] = useState(data.dailyCoffeeCost !== undefined && data.dailyCoffeeCost !== null ? data.dailyCoffeeCost : 0);
  const [e1Rate, setE1Rate] = useState(data.expectedReturnRate !== undefined && data.expectedReturnRate !== null ? data.expectedReturnRate : (settings.investReturn !== undefined && settings.investReturn !== null && settings.investReturn !== 0 ? settings.investReturn : (isDemo ? 9.5 : 0)));
  const [e1Years, setE1Years] = useState(data.yearsToSave !== undefined && data.yearsToSave !== null ? data.yearsToSave : (isDemo ? 40 : 0));
  const [e1Couple, setE1Couple] = useState(1);

  // Example 2: Land Cruiser (Opportunity Cost)
  const [e2Item, setE2Item] = useState(data.ex2_item !== undefined && data.ex2_item !== null ? data.ex2_item : (isDemo ? (isEn ? 'Land Cruiser' : 'سيارة Land Cruiser') : ''));
  const [e2Cost, setE2Cost] = useState(data.ex2_cost !== undefined && data.ex2_cost !== null ? data.ex2_cost : (isDemo ? 32000 : 0));
  const [e2Years, setE2Years] = useState(data.ex2_years !== undefined && data.ex2_years !== null ? data.ex2_years : (isDemo ? 7 : 0));
  const [e2Rate, setE2Rate] = useState(data.ex2_rate !== undefined && data.ex2_rate !== null ? data.ex2_rate : (isDemo ? 9.0 : 0));

  // Example 3: Rule of 72
  const [e3Rate, setE3Rate] = useState(settings.investReturn !== undefined && settings.investReturn !== null && settings.investReturn !== 0 ? settings.investReturn : (isDemo ? 9.5 : 0));
  const [e3Amount, setE3Amount] = useState(isDemo ? 10000 : 0);

  // Example 4: Target Goal (e.g. 1M)
  const [e4Target, setE4Target] = useState(isDemo ? 1000000 : 0);
  const [e4Rate, setE4Rate] = useState(settings.investReturn !== undefined && settings.investReturn !== null && settings.investReturn !== 0 ? settings.investReturn : (isDemo ? 9.5 : 0));
  const [e4Years, setE4Years] = useState(isDemo ? 35 : 0);

  // Example 5: Charity
  const [e5Target, setE5Target] = useState(isDemo ? 1000000000 : 0);
  const [e5Rate, setE5Rate] = useState(isDemo ? 15 : 0);
  const [e5Years, setE5Years] = useState(isDemo ? 60 : 0);
  const charityName = settings.charity || (isDemo ? (isEn ? 'Direct Aid' : 'جمعية العون المباشر') : '');

  // Example 6: Rent vs Buy
  const [e6Rent, setE6Rent] = useState(600);
  const [e6Rate, setE6Rate] = useState(8);
  const [e6Years, setE6Years] = useState(30);

  useEffect(() => {
    updateExerciseData('exercise1', {
      dailyCoffeeCost: e1Daily,
      expectedReturnRate: e1Rate,
      yearsToSave: e1Years,
      ex2_item: e2Item,
      ex2_cost: e2Cost,
      ex2_years: e2Years,
      ex2_rate: e2Rate
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e1Daily, e1Rate, e1Years, e2Item, e2Cost, e2Years, e2Rate]);

  // Derived E1
  const e1Monthly = e1Daily * 30 * e1Couple;
  const e1Fv = fvAnnuity(e1Monthly, e1Rate, e1Years, 12);
  const e1Invested = e1Monthly * 12 * e1Years;
  const e1Interest = e1Fv - e1Invested;

  const e1ChartData = [];
  const step1 = Math.max(1, Math.floor(e1Years / 10));
  for (let y = step1; y <= e1Years; y += step1) {
    const fvy = fvAnnuity(e1Monthly, e1Rate, y, 12);
    const inv = e1Monthly * 12 * y;
    e1ChartData.push({ invested: inv, interest: fvy - inv, label: `${y}y` });
  }

  // Derived E2
  const e2Fv = fvLump(e2Cost, e2Rate, e2Years);

  // Derived E4
  const e4Monthly = pmtForFV(e4Target, e4Rate, e4Years, 12);
  const e4Daily = e4Monthly / 30;
  const e4Invested = e4Monthly * 12 * e4Years;

  // Derived E5
  const e5Monthly = pmtForFV(e5Target, e5Rate, e5Years, 12);

  // Derived E6
  const e6Fv = fvAnnuity(e6Rent, e6Rate, e6Years, 12);
  const e6Paid = e6Rent * 12 * e6Years;
  const e6Opp = e6Fv - e6Paid;



  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', background: 'rgba(246, 173, 85, 0.05)', borderColor: 'rgba(246, 173, 85, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}><MessageCircle size={32} color="var(--accent-make)" /></div>
        <div>
          <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
            {isEn ? '"Small daily savings can lead to a fortune later in life. It all adds up. The earlier you start, the better — but it\'s never too late."' : '"المدخرات اليومية البسيطة قد تقود إلى ثروة طائلة في المستقبل. الأرقام تتراكم، وكلما بدأت مبكراً كان أفضل — لكن لم يفت الأوان أبداً."'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>— {isEn ? 'Course Principle · Exercise #1 · Time Value of Money' : 'مبدأ الدورة · تمرين #1 · القيمة الزمنية للنقود'}</div>
        </div>
      </div>

      {/* Ex 1 */}
      <div className="glass-panel" style={{ padding: '2rem', borderRight: isEn ? 'none' : '3px solid var(--accent-make)', borderLeft: isEn ? '3px solid var(--accent-make)' : 'none' }}>
        <CardHeader icon={<Coffee size={24} color="var(--accent-make)" />} title={isEn ? "Example 1 of 6 — Daily Habit Savings" : "مثال 1 من 6 — مدخرات العادات اليومية (قهوة، شاي، إلخ)"} subtitle={isEn ? "How much will you save by eliminating one daily expense and investing it instead? The results will blow you away." : "كم سيتجمع لديك إذا تخلصت من مصروف يومي واحد ووجهته للاستثمار بدلاً من ذلك؟ العب بالأرقام، فالنتائج ستذهلك."} />
        
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Daily Cost' : 'التكلفة اليومية'}</label>
            <input type="number" min="0" className="input-field" value={e1Daily} onChange={e => setE1Daily(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Annual Return (%)' : 'معدل العائد السنوي (%)'}</label>
            <input type="number" min="0" step="0.5" className="input-field" value={e1Rate} onChange={e => setE1Rate(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{isEn ? 'Number of Years' : 'عدد السنوات'}</span>
              <span style={{ color: 'var(--accent-make)' }}>{e1Years}</span>
            </label>
            <input type="range" min="1" max="60" value={e1Years} onChange={e => setE1Years(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'For person or couple?' : 'لشخص أم زوجين؟'}</label>
            <select className="input-field" value={e1Couple} onChange={e => setE1Couple(Number(e.target.value))}>
              <option value={1}>{isEn ? 'One person' : 'شخص אחד'}</option>
              <option value={2}>{isEn ? 'Couple (x2)' : 'زوجين (×2)'}</option>
            </select>
          </div>
        </div>

        <div style={{ background: 'linear-gradient(135deg, rgba(246,173,85,0.08), rgba(62,207,142,0.05))', borderRadius: 'var(--radius)', padding: '1.5rem', border: '1px solid rgba(246,173,85,0.2)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>{isEn ? 'Future Value of Your Daily Savings' : 'القيمة المستقبلية لمدخراتك اليومية'}</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-make)', marginBottom: '1rem' }}>{formatCurrency(e1Fv, settings.currencySymbol)}</div>
          
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Monthly Savings' : 'الادخار الشهري'}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>{formatCurrency(e1Monthly, settings.currencySymbol)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Total Invested' : 'إجمالي المستثمر'}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>{formatCurrency(e1Invested, settings.currencySymbol)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Interest Earned' : 'الأرباح المحققة'}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--accent-save)' }}>{formatCurrency(e1Interest, settings.currencySymbol)}</div>
            </div>
          </div>
        </div>

        <GrowthChart data={e1ChartData} maxVal={e1Fv}>
          <LegendItem color="var(--accent-protect)" label={isEn ? "Amount Invested" : "المبلغ المستثمر"} />
          <LegendItem color="var(--accent-save)" label={isEn ? "Interest Earned" : "الأرباح (الفائدة)"} />
        </GrowthChart>
      </div>

      {/* Ex 2 */}
      <div className="glass-panel" style={{ padding: '2rem', borderRight: isEn ? 'none' : '3px solid var(--accent-make)', borderLeft: isEn ? '3px solid var(--accent-make)' : 'none' }}>
        <CardHeader icon={<Car size={24} color="var(--accent-make)" />} title={isEn ? "Example 2 of 6 — Opportunity Cost" : "مثال 2 من 6 — تكلفة الفرصة البديلة"} subtitle={isEn ? "What is that expensive purchase REALLY costing you? See what it would be worth if you invested it instead." : "ما هي التكلفة الحقيقية لعمليات الشراء الكبيرة؟ وضعنا كمثال سيارة اللاند كروزر لمعرفة قيمتها لو تم استثمار مبلغها بدلاً من ذلك."} />
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Item Name' : 'اسم السلعة / المشتريات'}</label>
            <input type="text" className="input-field" value={e2Item} onChange={e => setE2Item(e.target.value)} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Cost of the Item' : 'التكلفة الإجمالية'}</label>
            <input type="number" min="0" className="input-field" value={e2Cost} onChange={e => setE2Cost(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{isEn ? 'Years to Hold Investment' : 'سنوات الاحتفاظ بالاستثمار'}</span>
              <span style={{ color: 'var(--accent-make)' }}>{e2Years}</span>
            </label>
            <input type="range" min="1" max="50" value={e2Years} onChange={e => setE2Years(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Annual Return (%)' : 'عائد الاستثمار (%)'}</label>
            <input type="number" min="0" step="0.5" className="input-field" value={e2Rate} onChange={e => setE2Rate(Number(e.target.value))} />
          </div>
        </div>
        <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius)', padding: '1.5rem', border: '1px solid var(--glass-border)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Future Value if You Invested Instead' : 'القيمة المستقبلية لو أنك استثمرته بدلا من الشراء'}</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--accent-make)', marginTop: '0.5rem' }}>{formatCurrency(e2Fv, settings.currencySymbol)}</div>
        </div>
      </div>

      {/* Ex 3 */}
      <div className="glass-panel" style={{ padding: '2rem', borderRight: isEn ? 'none' : '3px solid var(--accent-make)', borderLeft: isEn ? '3px solid var(--accent-make)' : 'none' }}>
        <CardHeader icon={<Calculator size={24} color="var(--accent-make)" />} title={isEn ? "Example 3 of 6 — Rule of 72" : "مثال 3 من 6 — قاعدة الـ 72 (متى يتضاعف مالي؟)"} subtitle={isEn ? "Divide 72 by your interest rate to find how many years it takes for your money to double." : "اقسم 72 على معدل العائد لتعرف عدد السنوات الدقيقة المطلوبة ليتضاعف رأس مالك مرة واحدة."} />
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Starting Amount' : 'المبلغ المبدئي'}</label>
            <input type="number" min="0" className="input-field" value={e3Amount} onChange={e => setE3Amount(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Your Interest Rate (%)' : 'العائد الخاص بك (%)'}</label>
            <input type="number" min="0" step="0.5" className="input-field" value={e3Rate} onChange={e => setE3Rate(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Years to Double' : 'سنوات التضاعف'}</label>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent-make)', padding: '0.5rem 0' }}>{(72 / (e3Rate || 1)).toFixed(1)} {isEn ? 'years' : 'سنوات'}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
          {[4, 6, 8, 10, 12, 15, 20].map(r => {
            const isSelected = Math.abs(r - e3Rate) < 1;
            return (
              <div key={r} style={{ background: isSelected ? 'var(--accent-make-dim)' : 'var(--bg-input)', border: '1px solid', borderColor: isSelected ? 'var(--accent-make)' : 'var(--glass-border)', padding: '1rem', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{r}%</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: isSelected ? 'var(--accent-save)' : 'var(--text-primary)' }}>{(72/r).toFixed(1)} <span style={{ fontSize:'0.7rem', fontWeight:'normal' }}>{isEn ? 'yrs' : 'سنة'}</span></div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>{formatCurrency(e3Amount, '')} → {formatCurrency(e3Amount * 2, '')}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ex 4 */}
      <div className="glass-panel" style={{ padding: '2rem', borderRight: isEn ? 'none' : '3px solid var(--accent-make)', borderLeft: isEn ? '3px solid var(--accent-make)' : 'none' }}>
        <CardHeader icon={<Target size={24} color="var(--accent-make)" />} title={isEn ? "Example 4 of 6 — Reaching a Target Goal" : "مثال 4 من 6 — كم أحتاج لأصل لهدفي؟"} subtitle={isEn ? "Work backwards: enter your target amount and see exactly how much you need to save per day." : "هندسة عكسية: أدخل المبلغ المستهدف (مثلاً مليون) وشاهد كم يطلب منك أن توفر في اليوم الواحد لتحقيقه."} />
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Target Amount' : 'المبلغ المستهدف (الهدف)'}</label>
            <input type="number" min="0" className="input-field" value={e4Target} onChange={e => setE4Target(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Annual Return (%)' : 'معدل العائد (%)'}</label>
            <input type="number" min="0" step="0.5" className="input-field" value={e4Rate} onChange={e => setE4Rate(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{isEn ? 'Years to Reach Goal' : 'المدة الزمنية للهدف'}</span>
              <span style={{ color: 'var(--accent-make)' }}>{e4Years}</span>
            </label>
            <input type="range" min="1" max="60" value={e4Years} onChange={e => setE4Years(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
        </div>

        <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius)', padding: '1.5rem', border: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Save per Day' : 'التوفير المطلوب يومياً'}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatCurrency(e4Daily, settings.currencySymbol)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Save per Month' : 'التوفير الشهري'}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(e4Monthly, settings.currencySymbol)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Total Invested' : 'كم دفعت أنت فعلياً'}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{formatCurrency(e4Invested, settings.currencySymbol)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Ex 5 */}
      <div className="glass-panel" style={{ padding: '2rem', borderRight: isEn ? 'none' : '3px solid var(--accent-make)', borderLeft: isEn ? '3px solid var(--accent-make)' : 'none' }}>
        <CardHeader icon={<Globe size={24} color="var(--accent-make)" />} title={isEn ? "Example 5 of 6 — Save for Charity" : "مثال 5 من 6 — بناء صدقة جارية ضخمة"} subtitle={isEn ? "How much do you need to save to leave a massive legacy for your charity?" : "كم تحتاج للادخار لترك مليار كامل كصدقة جارية بعد عمر طويل؟"} />
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Legacy Goal Amount' : 'المبلغ الخيري المستهدف'}</label>
            <input type="number" min="0" className="input-field" value={e5Target} onChange={e => setE5Target(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{isEn ? 'Years' : 'السنوات (طويلة المدى)'}</span>
              <span style={{ color: 'var(--accent-make)' }}>{e5Years}</span>
            </label>
            <input type="range" min="1" max="80" value={e5Years} onChange={e => setE5Years(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Aggressive Return (%)' : 'عائد جريء (%)'}</label>
            <input type="number" min="0" step="0.5" className="input-field" value={e5Rate} onChange={e => setE5Rate(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label" style={{ color: 'var(--accent-save)' }}>{isEn ? 'Charity Name' : 'اسم الجهة الخيرية'}</label>
            <input type="text" className="input-field" value={charityName} disabled style={{ opacity: 0.7 }} />
          </div>
        </div>
        <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius)', padding: '1.5rem', border: '1px solid var(--glass-border)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Monthly Savings Needed' : 'المتطلب الشهري'}</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatCurrency(e5Monthly, settings.currencySymbol)}</div>
        </div>
      </div>

      {/* Ex 6 */}
      <div className="glass-panel" style={{ padding: '2rem', borderRight: isEn ? 'none' : '3px solid var(--accent-make)', borderLeft: isEn ? '3px solid var(--accent-make)' : 'none' }}>
        <CardHeader icon={<Home size={24} color="var(--accent-make)" />} title={isEn ? "Example 6 of 6 — The True Cost of Renting" : "مثال 6 من 6 — التكلفة الحقيقية للإيجار"} subtitle={isEn ? "See what your rent payments would be worth if you owned your home and invested the difference." : "ماذا لو استثمرت كل مبالغ الإيجار التي دفعتها في حياتك بدلاً من إعطائها للمالك للمجهول؟"} />
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Monthly Rent' : 'قسط الإيجار الشهري'}</label>
            <input type="number" min="0" className="input-field" value={e6Rent} onChange={e => setE6Rent(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Potential Investment Return (%)' : 'عائد الاستثمار البديل (%)'}</label>
            <input type="number" min="0" step="0.5" className="input-field" value={e6Rate} onChange={e => setE6Rate(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{isEn ? 'Years of Renting' : 'سنوات الإيجار'}</span>
              <span style={{ color: 'var(--accent-make)' }}>{e6Years}</span>
            </label>
            <input type="range" min="1" max="60" value={e6Years} onChange={e => setE6Years(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
        </div>
        
        <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius)', padding: '1.5rem', border: '1px solid var(--glass-border)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Future Value of all your rent payments' : 'القيمة المستقبلية لكل أموال الإيجار لو استثمرتها'}</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: 'var(--danger)', marginTop: '0.5rem', marginBottom: '1rem' }}>{formatCurrency(e6Fv, settings.currencySymbol)}</div>
          
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'Total Rent Cash Paid' : 'إجمالي كاش الإيجار المدفوع'}</div>
              <div style={{ fontSize: '1rem', fontWeight: '600' }}>{formatCurrency(e6Paid, settings.currencySymbol)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'Lost Growth (Opportunity Cost)' : 'النمو المفقود (ضياع الفرصة)'}</div>
              <div style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--danger)' }}>{formatCurrency(e6Opp, settings.currencySymbol)}</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
