import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { Database, Search, Lightbulb } from 'lucide-react';
export default function CommoditiesDiscovery() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const initialData = financialData?.commoditiesDiscovery?.answers || {
    q1: '', q2: '', q3: '', q4: '', q5: '', q6: ''
  };

  const [answers, setAnswers] = useState(initialData);

  useEffect(() => {
    updateExerciseData('commoditiesDiscovery', { answers });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  const handleChange = (qId, value) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
  };

  const commodityETFs = [
    { symbol: 'GLD', name: 'SPDR Gold Shares', desc: isEn ? 'Gold Investment Fund.' : 'صندوق الاستثمار في الذهب.' },
    { symbol: 'SLV', name: 'iShares Silver Trust', desc: isEn ? 'Silver Investment Fund.' : 'صندوق الاستثمار في الفضة.' },
    { symbol: 'USO', name: 'United States Oil Fund', desc: isEn ? 'Oil Investment Fund.' : 'صندوق الاستثمار في النفط.' },
    { symbol: 'RJI', name: 'ELEMENTS Rogers Intl Cmdty', desc: isEn ? 'Diversified Global Commodities Index.' : 'مؤشر سلع عالمي متنوع.' },
    { symbol: 'JJC', name: 'iPath Bloomberg Copper', desc: isEn ? 'Copper Investment Fund.' : 'صندوق الاستثمار في النحاس.' },
    { symbol: 'GSG', name: 'iShares S&P GSCI Cmdty', desc: isEn ? 'Commodities Futures Investment Fund.' : 'صندوق الاستثمار في العقود الآجلة للسلع.' }
  ];

  const questions = [
    { id: 'q1', text: isEn ? 'Search Yahoo Finance: What is the Inception Date for the Gold Fund (GLD)?' : 'ابحث في Yahoo Finance: ما هو تاريخ التأسيس (Inception Date) لصندوق الذهب (GLD)؟', hint: isEn ? 'The inception date shows the fund’s history. Look in the Profile section.' : 'تاريخ التأسيس يعطيك فكرة عن مدى عراقة وتاريخ الصندوق المالي. ابحث في قسم Profile.' },
    { id: 'q2', text: isEn ? 'What was the trading Volume on November 9, 2017 for the Silver Fund (SLV)?' : 'ما هو حجم تداول الأسهم (Volume) الذي تم يوم 9 نوفمبر 2017 لصندوق الفضة (SLV)؟', hint: isEn ? 'Look in Historical Data and adjust dates to find the volume.' : 'ابحث في Historical Data وقم بتغيير التواريخ لمعرفة حجم التداول.' },
    { id: 'q3', text: isEn ? 'What is the Expense Ratio for the Oil Fund (USO)?' : 'ما هي نسبة الرسوم الإدارية (Expense Ratio) لصندوق النفط (USO)؟', hint: isEn ? 'Fees are critical. You can find this in the Summary or Profile tab.' : 'الرسوم من أهم محددات نجاح الاستثمار. يمكنك إيجادها في تبويب Summary أو Profile.' },
    { id: 'q4', text: isEn ? 'How many Futures Contracts are in the RJI fund?' : 'كم عدد العقود الآجلة (Futures Contracts) للسلع الموجودة في أداة (RJI)؟', hint: isEn ? 'This is a diversified commodities index built by Jim Rogers.' : 'هذا الصندوق هو صندوق مؤشرات سلع متنوع بناه الشهير جيم روجرز.' },
    { id: 'q5', text: isEn ? 'What is the Year to Date Return (YTD) for the Copper Fund (JJC)?' : 'ما هو العائد منذ بداية العام (Year to Date Return - YTD) لصندوق النحاس (JJC)؟', hint: isEn ? 'YTD return is a standard metric. You can easily find it in the Summary.' : 'العائد (YTD) هو مقياس قياسي مهم جداً. ستجده بسهولة في قسم Summary.' },
    { id: 'q6', text: isEn ? 'What is the Net Asset Value (NAV) for the GSG fund?' : 'ما هو صافي قيمة الأصول (Net Asset Value - NAV) لصندوق (GSG)؟', hint: isEn ? 'NAV represents the true value of the fund’s assets. Find it in fund statistics.' : 'الـ NAV تعبر عن الحجم الحقيقي لأصول الصندوق. يمكنك إيجادها ضمن إحصاءات الصندوق.' }
  ];

  return (
    <div className="center-content" style={{ paddingBottom: '4rem', direction: isEn ? 'ltr' : 'rtl' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
           <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-orange)' }}>
             <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Database size={36} /> {isEn ? 'Exploring Commodities' : 'استكشاف السلع الأساسية (Commodities)'}</span>
           </h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
             {isEn 
               ? 'Commodities (like gold and oil) are your safe haven against inflation. Do this field research to learn about major commodity ETFs and how to pull their true data.' 
               : 'السلع الأساسية (مثل الذهب والنفط) هي ملاذك الآمن للتحوط ضد التضخم (Inflation Hedge). قم بهذا البحث الميداني للتعرف على أبرز الصناديق المتداولة للسلع وكيفية الحصول على بياناتها الحقيقية.'}
           </p>
        </header>

        {/* COMMODITY ETFS CHEAT SHEET */}
        <div style={{ marginBottom: '3rem' }}>
           <h3 style={{ color: 'var(--accent-gold)', marginBottom: '1rem' }}>
             {isEn ? 'Popular Commodity ETFs' : 'أشهر صناديق السلع الأساسية (ETFs)'}
           </h3>
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
             {commodityETFs.map(bond => (
               <div key={bond.symbol} className="glass-panel" style={{ padding: '1rem', borderLeft: isEn ? '4px solid var(--accent-orange)' : 'none', borderRight: isEn ? 'none' : '4px solid var(--accent-orange)', borderRadius: isEn ? '0 12px 12px 0' : '12px 0 0 12px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                 <div style={{ background: 'var(--bg-primary)', padding: '0.5rem 1rem', borderRadius: '8px', fontWeight: 'bold', letterSpacing: '2px', color: 'var(--text-primary)' }}>
                   {bond.symbol}
                 </div>
                 <div>
                   <div style={{ color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 'bold' }}>{bond.name}</div>
                   <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '0.2rem' }}>{bond.desc}</div>
                 </div>
               </div>
             ))}
           </div>
        </div>

        {/* WORKBOOK QUESTIONNAIRE */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', flexDirection: isEn ? 'row' : 'row' }}>
               <h3 style={{ margin: 0, color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                 <Search size={24} /> {isEn ? 'Field Research Workbook (Yahoo Finance)' : 'دفتر البحث الميداني (Yahoo Finance)'}
               </h3>
               <a href="https://finance.yahoo.com/" target="_blank" rel="noreferrer" style={{ background: 'var(--accent-blue)', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  {isEn ? 'Open Yahoo Finance ↗' : 'افتح Yahoo Finance ↗'}
               </a>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
             {questions.map((q, i) => (
                <div key={q.id}>
                   <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      <div style={{ 
                        background: 'var(--bg-secondary)', color: 'var(--accent-orange)', 
                        minWidth: '35px', height: '35px', borderRadius: '50%', 
                        display: 'flex', justifyContent: 'center', alignItems: 'center', 
                        fontWeight: 'bold', fontSize: '1.1rem' 
                      }}>
                        {i + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                         <label style={{ fontSize: '1.1rem', color: 'var(--text-primary)', lineHeight: '1.5', display: 'block', marginBottom: '0.5rem' }}>
                           {q.text}
                         </label>
                         <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                           <span style={{ color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '4px' }}><Lightbulb size={14} /> {isEn ? 'Hint:' : 'تلميح:'}</span> {q.hint}
                         </div>
                         <textarea 
                           className="input-field" 
                           rows="2" 
                           placeholder={isEn ? "Write your answer here..." : "اكتب إجابتك هنا..."}
                           value={answers[q.id]}
                           onChange={e => handleChange(q.id, e.target.value)}
                           style={{ resize: 'vertical', borderLeft: isEn ? '2px solid var(--accent-orange)' : 'none', borderRight: isEn ? 'none' : '2px solid var(--accent-orange)' }}
                         />
                      </div>
                   </div>
                </div>
             ))}
           </div>
           
           <div style={{ marginTop: '3rem', padding: '1.5rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '12px', border: '1px solid var(--accent-orange)', textAlign: 'center' }}>
             <p style={{ color: 'var(--text-primary)', margin: 0 }}>
               {isEn 
                 ? 'During major economic crises and tensions, commodities become the primary safe haven to preserve purchasing power and capital!' 
                 : 'عند الأزمات والتوترات الاقتصادية الكبرى، تكون السلع الأساسية الملاذ الأول للحفاظ على القوة الشرائية ورأس المال!'}
             </p>
           </div>
        </div>

      </div>
    </div>
  );
}
