import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';

const HABITS = [
  { id: '1',  en: 'Use home coffee / buy coffee machine instead of cafes', title: 'استخدام القهوة المنزلية / شراء آلة قهوة بدلاً من الكافيهات' },
  { id: '2',  en: 'Limit fast food & dining out, set weekly budget', title: 'تقنين وجبات المطاعم السريعة والأكل بالخارج وتحديد ميزانية أسبوعية' },
  { id: '3',  en: 'Cancel unused subscriptions and services', title: 'إلغاء اشتراكات التطبيقات والقنوات والخدمات غير المستخدمة' },
  { id: '4',  en: 'Spend family time in parks & free activities', title: 'قضاء أوقات عائلية بالحدائق والأنشطة المجانية بدلاً من الترفيه المكلف' },
  { id: '5',  en: 'Control impulse clothing shopping (7-day rule)', title: 'تقنين التسوق العشوائي للملابس (تطبيق قانون تأجيل الشراء لمدة 7 أيام)' },
  { id: '6',  en: 'Bring lunch from home instead of ordering daily', title: 'اصطحاب وجبات الغداء من المنزل للعمل بدلاً من طلب الطعام يومياً' },
  { id: '7',  en: 'Bulk shopping for daily consumables', title: 'الشراء بالجملة للمنتجات المستهلكة يومياً (Bulk Shopping)' },
  { id: '8',  en: 'Use Airbnb alternatives or book early to avoid luxury hotels', title: 'استخدام بدائل Airbnb أو حجز الإجازات مبكراً للابتعاد عن أسعار الفنادق الفاخرة' },
  { id: '9',  en: 'Downgrade unused mobile/internet plans', title: 'تقليص باقة الموبايل أو الإنترنت إذا كان فيها فائض لا يُستخدم' },
  { id: '10', en: 'Cancel credit card fees, use cash, avoid interest', title: 'إلغاء رسوم البطاقات البنكية الائتمانية والاعتماد على الكاش وتجنب الفوائد' },
  // Extra habits below for "Show All" Expand
  { id: '11', en: 'Sell unused items/devices on selling apps', title: 'بيع الأشياء والأجهزة المستعملة غير الضرورية في تطبيقات البيع' },
  { id: '12', en: 'Use reusable shopping bags', title: 'استخدام أكياس تسوق قابلة لإعادة الاستخدام' },
  { id: '13', en: 'Drink filtered water at home instead of daily plastic bottles', title: 'شرب ماء مفلتر في المنزل بدلاً من شراء العبوات البلاستيكية يومياً' },
  { id: '14', en: 'Fill gas using discount programs or bank points', title: 'تعبئة وقود السيارة من برامج الخصم أو النقاط البنكية' },
  { id: '15', en: 'Buy digital (eBooks) or used books instead of new', title: 'شراء النسخ الرقمية (eBooks) أو المستعملة للكتب بدلاً من الجديدة' },
  { id: '16', en: 'Walk or bike for very short trips', title: 'الاعتماد على المشي أو ركوب الدراجة للمشاوير القريبة جداً' },
  { id: '17', en: 'Reduce electricity consumption (Lights Off)', title: 'تقنين استهلاك الكهرباء وإطفاء الإضاءة الزائدة (Lights Off)' },
  { id: '18', en: 'Avoid buying new releases immediately (Never Buy New Releases)', title: 'تجنب شراء الإصدارات الأحدث فور نزولها (هواتف، ألعاب) (Never Buy New Releases)' },
  { id: '19', en: 'Buy generic medicine and personal care items', title: 'شراء بدائل الأدوية (Generics) والمستحضرات الشخصية' },
  { id: '20', en: 'Never shop for groceries hungry! Stick to a list', title: 'تجنب التبضع من السوبرماركت وأنت جائع! والتزم بقائمة مشتروات محددة' }
];

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { CircleDollarSign, Rocket, ChevronUp, ChevronDown } from 'lucide-react';
export default function ChecklistVault() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const { financialData, updateExerciseData } = useFinanceData();
  const settings = financialData?.settings || {};
  
  const savedSelections = financialData?.checklistSelections || {};
  const [selections, setSelections] = useState(savedSelections);
  const [showAll, setShowAll] = useState(false);

  // Auto-save changes
  useEffect(() => {
    updateExerciseData('checklistSelections', selections);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selections]);

  const handleToggle = (id) => {
    setSelections(prev => {
      const copy = { ...prev };
      if (copy[id] !== undefined) {
        delete copy[id]; // Toggle off
      } else {
        copy[id] = 10; // Default expected saving is 10 KD
      }
      return copy;
    });
  };

  const handleAmountChange = (id, newAmount) => {
    setSelections(prev => ({
      ...prev,
      [id]: Number(newAmount)
    }));
  };

  const displayedHabits = showAll ? HABITS : HABITS.slice(0, 10);

  // Financial Math for Output
  const interestRate = 0.04; // 4% Rule from standard module
  const years = 10;
  
  let monthlyTotal = 0;
  Object.values(selections).forEach(amt => {
    monthlyTotal += (amt || 0);
  });
  const yearlyTotal = monthlyTotal * 12;
  
  // Future Value of ordinary annuity formula: FV = PMT * [((1 + r)^n - 1) / r]
  // PMT = monthlyTotal, r = annualRate/12, n = months
  const monthlyRate = interestRate / 12;
  const totalMonths = years * 12;
  let futureValue = 0;

  if (monthlyTotal > 0 && monthlyRate > 0) {
    futureValue = monthlyTotal * ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate);
  } else if (monthlyRate === 0) {
    futureValue = monthlyTotal * totalMonths;
  }

  const formatCurrency = (val) => {
    const num = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', maximumFractionDigits: 0 }).format(Math.round(val));
    return `${num} ${settings?.currency || 'د.ك'}`;
  };

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: isEn ? 'left' : 'right' }}>
        
        {/* HUGE WEALTH ACCUMULATOR DISPLAY */}
        <div style={{ background: 'var(--bg-secondary)', padding: '3rem', borderRadius: '24px', border: '2px solid var(--accent-gold)', boxShadow: '0 10px 40px rgba(234, 179, 8, 0.15)', marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.5rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <CircleDollarSign size={24} /> {isEn ? 'The Compound Wealth Machine (Accelerated Savings)' : 'آلة الثروة التراكمية (عبر التوفير المتسارعة)'}
          </h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', alignItems: 'stretch' }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '1rem', height: '100%' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Monthly Savings from Habits' : 'توفيرك الشهري من العادات'}</div>
              <div style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 'bold', color: 'var(--accent-green)', whiteSpace: 'nowrap' }}>{formatCurrency(monthlyTotal)}</div>
            </div>
            <div style={{ borderRight: isEn ? '1px solid var(--glass-border)' : 'none', borderLeft: isEn ? 'none' : '1px solid var(--glass-border)', padding: '0 1rem', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '1rem', height: '100%' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Net Annual Savings' : 'التوفير السنوي الصافي'}</div>
              <div style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 'bold', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{formatCurrency(yearlyTotal)}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '1rem', height: '100%' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--accent-gold)' }}>{isEn ? 'Value of these savings in 10 years! (4% yield)' : 'قيمة هذا التوفير بعد 10 سنوات! (4% أرباح)'}</div>
              <div style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 'bold', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '8px', flexDirection: isEn ? 'row' : 'row-reverse', whiteSpace: 'nowrap' }}>
                <span>{formatCurrency(futureValue)}</span> <Rocket size={32} />
              </div>
            </div>
          </div>
          
          <p style={{ marginTop: '1.5rem', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
            {isEn 
              ? <>Notice how seemingly small and insignificant savings turn into <strong>massive wealth</strong> when given &quot;Time&quot; (the time value of money). Select the habits that suit you below and watch the meter rise!</>
              : <>لاحظ كيف تتحول المدخرات التي تبدو بسيطة جداً وغير مؤثرة إلى <strong>ثروة طائلة</strong> عندما نعطيها &quot;الوقت&quot; (قيمة المال الزمنية). اختر العادات التي تناسبك بالأسفل وشاهد العداد يرتفع!</>}
          </p>
        </div>

        {/* LIST OF HABITS */}
        <header style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.8rem', color: 'var(--text-primary)' }}>{isEn ? 'Smart Habits Vault' : 'قبو العادات الذكية (Smarts Vault)'}</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>{isEn ? 'Activate the habits you find realistic to apply in your life now, and specify how much you will save from them.' : `قم بتفعيل العادات التي تراها واقعية للتطبيق في حياتك الآن، وحدد كم ${settings?.currency || 'د.ك'} ستوفر منها لك.`}</p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {displayedHabits.map((habit) => {
            const isActive = selections[habit.id] !== undefined;

            return (
              <div 
                key={habit.id} 
                style={{ 
                  background: isActive ? 'rgba(16, 185, 129, 0.05)' : 'var(--glass-bg)', 
                  padding: '1.5rem', borderRadius: '12px', 
                  border: `1px solid ${isActive ? 'var(--accent-green)' : 'var(--glass-border)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'all 0.3s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                  {/* Switch Toggle */}
                  <div tabIndex={0} role="switch" aria-checked={isActive} aria-label={isEn ? habit.en : habit.title} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggle(habit.id); } }} 
                    onClick={() => handleToggle(habit.id)}
                    style={{ 
                      width: '50px', height: '26px', borderRadius: '26px', 
                      background: isActive ? 'var(--accent-green)' : 'var(--glass-border)', 
                      position: 'relative', cursor: 'pointer', transition: '0.3s', flexShrink: 0
                    }}
                  >
                    <div style={{ 
                      width: '22px', height: '22px', background: '#fff', borderRadius: '50%', 
                      position: 'absolute', top: '2px', left: isActive ? '26px' : '2px', transition: '0.3s' 
                    }}></div>
                  </div>
                  
                  <span style={{ fontSize: '1.1rem', color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                    {isEn ? habit.en : habit.title}
                  </span>
                </div>

                {/* Amount Input */}
                {isActive && (
                  <div className="animate-fade-in-up" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ color: 'var(--accent-green)', fontSize: '0.85rem' }}>{isEn ? 'Monthly Savings:' : 'توفير شهري:'}</span>
                    <FinancialNumberInput
                      className="input-field" aria-label={isEn ? `Monthly Savings: ${habit.en}` : `توفير شهري: ${habit.title}`}
                      style={{ width: '120px', textAlign: 'center', border: '1px solid var(--accent-green)' }}
                      value={selections[habit.id]}
                      onChange={(e) => handleAmountChange(habit.id, e.target.value)}
                    />
                  </div>
                )}

              </div>
            );
          })}
        </div>
        
        <div style={{ textAlign: 'center', marginTop: '3rem', marginBottom: '4rem' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => setShowAll(!showAll)}
            style={{ width: '100%', maxWidth: '300px' }}
          >
            {showAll 
              ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>{isEn ? 'Hide Extra Habits' : 'إخفاء العادات الإضافية'} <ChevronUp size={18} /></span>
              : <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>{isEn ? 'Show All Available Habits (50+)' : 'استعراض كل العادات المتاحة (50+)'} <ChevronDown size={18} /></span>}
          </button>
        </div>

      </div>
    </div>
  );
}
