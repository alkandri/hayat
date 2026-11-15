import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { Scale, CheckCircle2, AlertTriangle, CircleDot, Info } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';

const templates = [
  {
    id: 'custom',
    nameEn: 'Custom Portfolio (Manual)',
    nameAr: 'محفظة مخصصة (إدخال يدوي)',
    allocations: null
  },
  {
    id: 'balancedGrowth',
    nameEn: 'Balanced Growth',
    nameAr: 'نمو متوازن',
    allocations: { stocks: 60, bonds: 20, reits: 10, commodities: 5, cash: 5 }
  },
  {
    id: 'conservative',
    nameEn: 'Conservative',
    nameAr: 'محفظة محافظه / دفاعية',
    allocations: { stocks: 25, bonds: 55, reits: 5, commodities: 5, cash: 10 }
  },
  {
    id: 'aggressiveGrowth',
    nameEn: 'Aggressive Growth',
    nameAr: 'نمو عالي / جريئة',
    allocations: { stocks: 85, bonds: 5, reits: 5, commodities: 3, cash: 2 }
  },
  {
    id: 'allWeather',
    nameEn: 'All Weather Portfolio',
    nameAr: 'محفظة جميع الفصول',
    allocations: { stocks: 30, bonds: 55, reits: 0, commodities: 15, cash: 0 }
  },
  {
    id: 'endowmentYale',
    nameEn: 'Endowment Model (Yale)',
    nameAr: 'محفظة الوقف (نموذج ييل)',
    allocations: { stocks: 30, bonds: 15, reits: 20, commodities: 35, cash: 0 }
  }
];

const findMatchingTemplate = (currentAllocations) => {
  if (!currentAllocations) return 'custom';
  const match = templates.find(t => {
    if (!t.allocations) return false;
    return (
      Number(t.allocations.stocks) === Number(currentAllocations.stocks) &&
      Number(t.allocations.bonds) === Number(currentAllocations.bonds) &&
      Number(t.allocations.reits) === Number(currentAllocations.reits) &&
      Number(t.allocations.commodities) === Number(currentAllocations.commodities) &&
      Number(t.allocations.cash) === Number(currentAllocations.cash)
    );
  });
  return match ? match.id : 'custom';
};

const templateDescriptions = {
  custom: {
    en: "You have selected a custom allocation. Make sure to pass the 10 golden rules below to ensure proper diversification.",
    ar: "توزيع مخصص لك بناءً على إدخالك اليدوي. يرجى التأكد من اجتيازك للقواعد الذهبية العشرة في الأسفل لضمان حماية محفظتك من الانهيارات."
  },
  balancedGrowth: {
    en: "An allocation aimed at achieving good growth while maintaining a degree of safety. Suitable for moderate risk investors.",
    ar: "توزيع يهدف إلى تحقيق نمو جيد مع الحفاظ على درجة من الأمان والموازنة. مناسب جداً للمستثمرين ذوي المخاطر المتوسطة."
  },
  conservative: {
    en: "An allocation focused on capital preservation and minimizing risk through heavy reliance on bonds. Suitable for near-retirees.",
    ar: "توزيع يركز على حماية رأس المال وتقليل المخاطر إلى الحد الأدنى عبر الاعتماد الأكبر على السندات. مناسب جداً للمتقاعدين وكبار السن."
  },
  aggressiveGrowth: {
    en: "An allocation aiming for maximum growth while accepting very high risk and volatility. Suitable for young investors with a long time horizon.",
    ar: "توزيع يهدف إلى تحقيق أقصى نمو ممكن مع تقبل مخاطر وتذبذبات عالية جداً. مناسب للشباب ذوي الأفق الزمني الطويل والقدرة العالية على تحمل المخاطر."
  },
  allWeather: {
    en: "Ray Dalio's famous portfolio designed to weather all economic environments (inflation, deflation, recession, or growth) with minimal drawdowns.",
    ar: "محفظة الملياردير (راي داليو) الشهيرة، المصممة خصيصاً للصمود في وجه جميع الدورات الاقتصادية (التضخم، الانكماش، الركود، أو النمو) بأقل قدر ممكن من التذبذب في الأزمات."
  },
  endowmentYale: {
    en: "The Endowment Model (e.g., Yale University): Focuses heavily on alternative assets, real estate, and commodities to achieve high returns uncorrelated with stock market volatility. Excellent for trusts that don't need immediate liquidity.",
    ar: "نموذج الوقف (مثل جامعة ييل): يركز على الأصول البديلة (العقارات والسلع) لتحقيق عوائد عالية غير مرتبطة بشكل مباشر بتقلبات أسواق الأسهم. ممتاز للمؤسسات أو الأوقاف التي لا تحتاج لسيولة نقدية (كاش) على المدى القريب، حيث يوفر تنويعاً فريداً وحماية ممتازة من التضخم."
  }
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div style={{
        background: 'var(--md-sys-color-surface-container-highest, rgba(30, 30, 40, 0.95))',
        border: '1px solid var(--border)',
        padding: '0.75rem 1rem',
        borderRadius: '8px',
        boxShadow: 'var(--md-sys-elevation-2)',
        backdropFilter: 'blur(10px)',
        color: 'var(--text-primary)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold' }}>
          <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: data.color }} />
          <span>{data.name}</span>
        </div>
        <div style={{ marginTop: '4px', fontSize: '1.1rem', color: 'var(--accent-gold)' }}>
          {data.value}%
        </div>
      </div>
    );
  }
  return null;
};



export default function Diversification() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';



  const defaultInitial = {
    allocations: { stocks: 60, bonds: 20, reits: 10, commodities: 5, cash: 5 },
    rules: { r1: false, r2: false, r3: false, r4: false, r5: false, r6: false, r7: false, r8: false, r9: false, r10: false }
  };

  const initialData = financialData?.diversificationRadar || defaultInitial;

  const [allocations, setAllocations] = useState(initialData.allocations || defaultInitial.allocations);
  const [rules, setRules] = useState(initialData.rules || defaultInitial.rules);
  const [selectedTemplate, setSelectedTemplate] = useState(() => {
    return findMatchingTemplate(initialData.allocations);
  });

  useEffect(() => {
    updateExerciseData('diversificationRadar', { allocations, rules });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allocations, rules]);

  const handleAllocationChange = (type, value) => {
    const val = Number(value);
    const newAllocations = { ...allocations, [type]: val };
    setAllocations(newAllocations);
    setSelectedTemplate(findMatchingTemplate(newAllocations));
  };

  const handleTemplateChange = (templateId) => {
    setSelectedTemplate(templateId);
    const template = templates.find(t => t.id === templateId);
    if (template && template.allocations) {
      setAllocations(template.allocations);
    }
  };

  const handleRuleToggle = (id) => {
    setRules(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const totalAllocation = Object.values(allocations).reduce((a, b) => a + b, 0);
  const isAllocationValid = totalAllocation === 100;
  
  const checkedRulesCount = Object.values(rules).filter(Boolean).length;
  const scorePercentage = (checkedRulesCount / 10) * 100;
  
  let scoreColor = 'var(--accent-red)';
  let scoreBadge = <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>{isEn ? 'Very High Risk' : 'مخاطرة عالية جداً'} <CircleDot color="var(--accent-red)" size={20} /></span>;
  if (scorePercentage >= 80) {
    scoreColor = 'var(--accent-green)';
    scoreBadge = <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>{isEn ? 'Bulletproof Portfolio' : 'محفظة حصينة'} <CheckCircle2 color="var(--accent-green)" size={20} /></span>;
  } else if (scorePercentage >= 50) {
    scoreColor = 'var(--accent-gold)';
    scoreBadge = <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>{isEn ? 'Acceptable Diversification' : 'تنويع مقبول'} <CircleDot color="var(--accent-gold)" size={20} /></span>;
  }

  const diversificationRules = [
    { id: 'r1', text: isEn ? 'I hold no more than 5% in any single stock to avoid bankruptcy ruin.' : 'لا أمتلك أكثر من 5% من محفظتي في سهم شركة واحدة، لتجنب خطر إفلاس السهم.' },
    { id: 'r2', text: isEn ? 'I hold no more than 15-20% in any single sector (e.g., Tech or Banking).' : 'لا أمتلك أكثر من 15% إلى 20% في قطاع واحد (مثال: قطاع التكنولوجيا أو البنوك).' },
    { id: 'r3', text: isEn ? 'I hold enough bonds to protect my portfolio during stock market crashes.' : 'أمتلك صناديق سندات (Bonds) بنسبة كافية تحمي محفظتي عند انهيار سوق الأسهم.' },
    { id: 'r4', text: isEn ? 'I have international exposure and don’t bet everything on one country’s economy.' : 'لدي تنوع دولي وجغرافي ولا أضع كامل استثماري في دولة أو اقتصاد واحد.' },
    { id: 'r5', text: isEn ? 'I allocated a portion to inflation hedges (Commodities or REITs).' : 'خصصت جزءاً للحماية من التضخم (Commodities أو REITs).' },
    { id: 'r6', text: isEn ? 'My invested capital is surplus money I won’t need in the next 3-5 years.' : 'أموالي المستثمرة هي أموال فائضة ولن أحتاج لبيعها خلال الـ 3 إلى 5 سنوات القادمة.' },
    { id: 'r7', text: isEn ? 'I maintain a healthy mix of stable Value stocks and rapid Growth stocks.' : 'أمتلك مزيجاً صحياً بين "أسهم القيمة" المستقرة و"أسهم النمو" السريعة.' },
    { id: 'r8', text: isEn ? 'I hold sufficient cash reserves to seize opportunities during crashes.' : 'حجم الكاش (النقد) لدي كافٍ لاقتناص الفرص عند انهيار الأسواق (لا أستثمر 100% دوماً).' },
    { id: 'r9', text: isEn ? 'I rebalance my portfolio at least once a year to restore target weights.' : 'أراجع أوزان محفظتي (Rebalancing) مرة سنوياً على الأقل لإعادتها للنسب المستهدفة.' },
    { id: 'r10', text: isEn ? 'I invest in low-cost ETFs and avoid expensive mutual funds.' : 'أسعى للاستثمار في الصناديق المتداولة (ETFs) ذات الرسوم الإدارية المنخفضة وأتجنب الصناديق المشتركة باهظة التكاليف.' },
  ];

  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
           <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
             <Scale size={36} /> {isEn ? 'Diversification & Risk Radar' : 'رادار التنويع وإدارة المخاطر'}
           </h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
             {isEn 
               ? 'No matter how great your stock picks are, terrible diversification will wipe you out. Enter your target allocation and pass the "10 Golden Rules" test for a bulletproof portfolio license.' 
               : 'مهما كانت مهاراتك في اختيار الأصول ممتازة، إذا اختلّت نسب التنويع ستفقد ثروتك. ضع توزيع محفظتك النموذجي هنا واجتز اختبار "القواعد الذهبية العشرة" لتحصل على رخصة المحفظة الحصينة.'}
           </p>
        </header>

        {/* ALLOCATION PLANNER */}
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '3rem' }}>
           <h3 style={{ margin: 0, marginBottom: '1.5rem', color: 'var(--accent-gold)', display: 'flex', justifyContent: 'space-between' }}>
             {isEn ? 'Target Allocation Plan' : 'توزيع المحفظة النموذجي (Target Allocation)'}
              <span style={{ color: isAllocationValid ? 'var(--accent-green)' : 'var(--accent-red)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               {totalAllocation}% {isAllocationValid ? <CheckCircle2 size={20} /> : (isEn ? <><AlertTriangle size={20} /> Must equal 100%</> : <><AlertTriangle size={20} /> يجب أن يكون المجموع 100%</>)}
             </span>
           </h3>

           {(() => {
             const pieData = [
               { name: isEn ? 'Stocks' : 'الأسهم', value: Number(allocations.stocks), color: 'var(--accent-blue)' },
               { name: isEn ? 'Bonds' : 'السندات', value: Number(allocations.bonds), color: 'var(--accent-primary)' },
               { name: isEn ? 'REITs' : 'العقارات', value: Number(allocations.reits), color: 'var(--accent-green)' },
               { name: isEn ? 'Commodities' : 'السلع', value: Number(allocations.commodities), color: 'var(--accent-orange)' },
               { name: isEn ? 'Cash' : 'النقد', value: Number(allocations.cash), color: 'var(--text-muted)' },
             ].filter(item => item.value > 0);

             return (
               <div style={{ 
                 display: 'grid', 
                 gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', 
                 gap: '2rem', 
                 alignItems: 'start' 
               }}>
                 {/* Column 1: Controls & Inputs */}
                 <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                   {/* Predefined Portfolio Templates Dropdown */}
                   <div style={{ 
                     display: 'flex', 
                     flexDirection: 'column', 
                     gap: '0.5rem', 
                     background: 'rgba(255, 255, 255, 0.02)',
                     padding: '1rem',
                     borderRadius: '8px',
                     border: '1px solid var(--border)'
                   }}>
                     <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
                       {isEn ? 'Portfolio Strategy / Template:' : 'استراتيجية / نموذج المحفظة الاستثمارية:'}
                     </label>
                     <select
                       value={selectedTemplate}
                       onChange={(e) => handleTemplateChange(e.target.value)}
                       style={{
                         width: '100%',
                         padding: '0.6rem 1rem',
                         background: 'var(--bg-input, rgba(0, 0, 0, 0.2))',
                         border: '1px solid var(--border)',
                         borderRadius: '6px',
                         color: 'var(--text-primary)',
                         fontSize: '0.95rem',
                         outline: 'none',
                         cursor: 'pointer',
                         transition: 'border-color 0.2s',
                       }}
                       onFocus={(e) => e.target.style.borderColor = 'var(--accent-primary)'}
                       onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                     >
                       {templates.map(t => (
                         <option key={t.id} value={t.id} style={{ background: 'var(--bg-card, #1e293b)', color: 'var(--text-primary)' }}>
                           {isEn ? t.nameEn : t.nameAr}
                         </option>
                       ))}
                     </select>

                     {/* Strategy Info Box */}
                     <div className="animate-fade-in-up" style={{ 
                       marginTop: '0.75rem', 
                       padding: '1rem', 
                       background: 'var(--bg-primary)', 
                       borderRadius: '8px', 
                       borderLeft: isEn ? '3px solid var(--accent-blue)' : 'none', 
                       borderRight: isEn ? 'none' : '3px solid var(--accent-blue)' 
                     }}>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-blue)', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 'bold' }}>
                         <Info size={16} /> {isEn ? 'Strategy Insights' : 'نبذة وتفسير للتوزيع'}
                       </div>
                       <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.6', margin: 0 }}>
                         {isEn ? templateDescriptions[selectedTemplate]?.en : templateDescriptions[selectedTemplate]?.ar}
                       </p>
                     </div>
                   </div>

                   {/* Inputs Grid */}
                   <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
                     {[
                       { id: 'stocks', label: isEn ? 'Stocks' : 'الأسهم (Stocks)', color: 'var(--accent-blue)' },
                       { id: 'bonds', label: isEn ? 'Bonds' : 'السندات (Bonds)', color: 'var(--accent-primary)' },
                       { id: 'reits', label: isEn ? 'REITs' : 'عقارات (REITs)', color: 'var(--accent-green)' },
                       { id: 'commodities', label: isEn ? 'Commodities' : 'السلع (Commodities)', color: 'var(--accent-orange)' },
                       { id: 'cash', label: isEn ? 'Cash' : 'كاش (Cash)', color: 'var(--text-secondary)' },
                     ].map(item => (
                        <div key={item.id} style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: isEn ? '0 8px 8px 0' : '8px 0 0 8px', borderLeft: isEn ? `4px solid ${item.color}` : 'none', borderRight: isEn ? 'none' : `4px solid ${item.color}` }}>
                          <label style={{ display: 'block', color: 'var(--text-primary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>{item.label}</label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <FinancialNumberInput 
                              className="input-field" 
                              value={allocations[item.id] ?? ''} formatAs="number" min={0} max={100} aria-label={item.label} 
                              onChange={e => handleAllocationChange(item.id, e.target.value)}
                              style={{ padding: '0.5rem', fontSize: '1.1rem', width: '100%', textAlign: 'center' }}
                            />
                            <span style={{ color: 'var(--text-secondary)' }}>%</span>
                          </div>
                        </div>
                     ))}
                   </div>
                 </div>

                 {/* Column 2: Pie Chart Visualization */}
                 <div style={{ 
                   display: 'flex', 
                   flexDirection: 'column', 
                   alignItems: 'center', 
                   justifyContent: 'center', 
                   background: 'rgba(255, 255, 255, 0.01)',
                   padding: '1.5rem',
                   borderRadius: '12px',
                   border: '1px solid var(--border)',
                   alignSelf: 'stretch',
                   minHeight: '280px'
                 }}>
                   <h4 style={{ margin: 0, marginBottom: '1rem', fontSize: '1rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                     {isEn ? 'Visual Target Allocation' : 'التوزيع البصري للمحفظة'}
                   </h4>
                   {pieData.length > 0 ? (
                     <div style={{ width: '100%', height: '240px', position: 'relative' }}>
                       <div className="min-w-0 w-full" style={{ width: '100%', height: 240, minWidth: 0 }}>
                         <ResponsiveContainer width="100%" height={240} minWidth={1} minHeight={1} initialDimension={{ width: 280, height: 240 }}>
                         <PieChart>
                           <Pie
                             data={pieData}
                             cx="50%"
                             cy="50%"
                             innerRadius={45}
                             outerRadius={65}
                             paddingAngle={3}
                             dataKey="value"
                           >
                             {pieData.map((entry, index) => (
                               <Cell key={`cell-${index}`} fill={entry.color} />
                             ))}
                           </Pie>
                           <Tooltip content={<CustomTooltip />} />
                           <Legend 
                              formatter={(value, entry) => (
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontFamily: 'Tajawal, sans-serif' }}>
                                  {value} ({entry.payload.value}%)
                                </span>
                              )}
                              wrapperStyle={{
                                fontSize: '0.85rem',
                                marginTop: '10px'
                              }}
                            />
                         </PieChart>
                       </ResponsiveContainer>
</div>
                     </div>
                   ) : (
                     <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 'auto', textAlign: 'center', padding: '2rem' }}>
                       {isEn ? 'Please allocate percentages to see the chart' : 'الرجاء إدخال نسب مئوية لعرض الرسم البياني'}
                     </div>
                   )}
                 </div>
               </div>
             );
           })()}
        </div>

        {/* 10 GOLDEN RULES RADAR */}
        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', flexDirection: isEn ? 'row' : 'row' }}>
           <div className="glass-panel" style={{ flex: '1 1 500px', padding: '2rem' }}>
              <h3 style={{ margin: 0, marginBottom: '1.5rem', color: 'var(--accent-primary)' }}>
                {isEn ? '10 Commandments of Risk Management' : 'الوصايا العشر لإدارة المخاطر'}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                 {diversificationRules.map((rule, idx) => (
                    <label key={rule.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', cursor: 'pointer', padding: '0.8rem', background: rules[rule.id] ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-secondary)', border: rules[rule.id] ? '1px solid var(--accent-green)' : '1px solid transparent', borderRadius: '8px', transition: 'all 0.2s' }}>
                       <input 
                         type="checkbox" 
                         checked={rules[rule.id]}
                         onChange={() => handleRuleToggle(rule.id)}
                         style={{ marginTop: '0.3rem', transform: 'scale(1.2)', accentColor: 'var(--accent-green)' }}
                       />
                       <div style={{ flex: 1, color: rules[rule.id] ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5' }}>
                         <strong>{isEn ? `Rule ${idx + 1}:` : `القاعدة ${idx + 1}:`} </strong> {rule.text}
                       </div>
                    </label>
                 ))}
              </div>
           </div>

           {/* SCORING HEALTH DASHBOARD */}
           <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                 <h4 style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                   {isEn ? 'Portfolio Safety Score' : 'علامة أمان المحفظة'}
                 </h4>
                 <div style={{ 
                   width: '150px', height: '150px', borderRadius: '50%', 
                   border: `10px solid ${scoreColor}`, display: 'flex', 
                   justifyContent: 'center', alignItems: 'center', 
                   fontSize: '3rem', fontWeight: 'bold', color: scoreColor,
                   marginBottom: '1rem',
                   boxShadow: `0 0 20px ${scoreColor}40`
                 }}>
                    {scorePercentage}%
                 </div>
                 <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                   {scoreBadge}
                 </div>
                 <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '1rem', maxWidth: '250px' }}>
                   {isEn 
                     ? 'Ensure you follow all rules before purchasing any asset to preserve your wealth.' 
                     : 'تأكد من الالتزام بكافة القواعد قبل البدء بشراء أي أصل مالي للحفاظ على ثروتك.'}
                 </p>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
}
