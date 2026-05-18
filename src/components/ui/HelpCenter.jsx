import React, { useState } from 'react';
import { Search, BookOpen, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigate } from 'react-router-dom';

const glossaryItems = [
  {
    id: 'trading',
    termAr: 'التداول (Trading)',
    termEn: 'Trading',
    descAr: 'التداول هو عملية بيع وشراء الأصول المالية (مثل الأسهم أو العملات) بهدف تحقيق أرباح من التغير في الأسعار.',
    usageAr: 'يمكنك الوصول إلى منصة التداول التجريبية عبر قسم "منصة التداول (قريباً)" في القائمة الجانبية لتجربة البيع والشراء.',
    descEn: 'Trading is the buying and selling of financial assets (like stocks or currencies) to profit from price changes.',
    usageEn: 'You can access the mock trading platform via "Pro Terminal (Soon)" in the sidebar.',
    path: '/terminal'
  },
  {
    id: 'emergency_fund',
    termAr: 'صندوق الطوارئ (Emergency Fund)',
    termEn: 'Emergency Fund',
    descAr: 'مبلغ مالي يعادل مصاريفك الأساسية من 3 إلى 6 أشهر، مخصص للحالات غير المتوقعة (مثل فقدان الوظيفة أو الأعطال الكبيرة).',
    usageAr: 'يتم حسابه تلقائياً في "لوحة التحكم" بناءً على مدخلاتك في المصروفات وصافي السيولة النقدية لديك.',
    descEn: 'A stash of money covering 3 to 6 months of basic expenses, reserved for unexpected events.',
    usageEn: 'Calculated automatically on your Dashboard based on your expenses and liquid assets.',
    path: '/'
  },
  {
    id: 'net_worth',
    termAr: 'صافي الثروة (Net Worth)',
    termEn: 'Net Worth',
    descAr: 'الرقم الذي يمثل قيمتك المالية الحقيقية. ويُحسب عن طريق جمع كل ما تملكه (الأصول) وطرح ما تدين به (الالتزامات).',
    usageAr: 'يتم احتسابه وتوضيحه بالتفصيل في صفحة "الميزانية العمومية". وهو المقياس الأساسي في لوحة التحكم.',
    descEn: 'The core measure of your wealth, calculated by subtracting your total liabilities from your total assets.',
    usageEn: 'Detailed on the "Balance Sheet" page and tracked on your Dashboard.',
    path: '/balance-sheet'
  },
  {
    id: 'balance_sheet',
    termAr: 'الميزانية العمومية (Balance Sheet)',
    termEn: 'Balance Sheet',
    descAr: 'كشف يوضح موقفك المالي في لحظة معينة، يتضمن كل أصولك (سيولة، استثمارات، عقارات) والتزاماتك (قروض شخصية، عقارية، بطاقات).',
    usageAr: 'موجودة في القائمة الجانبية. يجب تحديثها دورياً لتعكس تطور صافي ثروتك.',
    descEn: 'A snapshot of your financial position detailing your assets and liabilities.',
    usageEn: 'Located in the sidebar menu. Update it regularly to track your wealth progress.',
    path: '/balance-sheet'
  },
  {
    id: 'inflation',
    termAr: 'التضخم (Inflation)',
    termEn: 'Inflation',
    descAr: 'معدل الارتفاع في أسعار السلع والخدمات مع مرور الوقت، مما يعني انخفاض القوة الشرائية لأموالك النقدية.',
    usageAr: 'يتم استخدام نسبة التضخم في "آلة الزمن المالي" و "المحاكي" لمعرفة القيمة الحقيقية لأموالك مستقبلاً.',
    descEn: 'The rate at which prices rise over time, decreasing the purchasing power of your money.',
    usageEn: 'Factored into calculations in the "Time Machine" and "AI Lab" simulators.',
    path: '/time-machine'
  },
  {
    id: 'dti',
    termAr: 'معدل عبء الدين (DTI)',
    termEn: 'Debt-to-Income Ratio (DTI)',
    descAr: 'نسبة الديون الشهرية إلى دخلك الشهري. يفضل أن تكون أقل من 35% لضمان الاستقرار المالي.',
    usageAr: 'تظهر هذه النسبة بوضوح كمؤشر في "لوحة التحكم" لتقييم صحتك المالية.',
    descEn: 'The percentage of your monthly income that goes towards paying debts. Ideally kept under 35%.',
    usageEn: 'Displayed as a key metric on your Dashboard to assess financial health.',
    path: '/'
  },
  {
    id: 'household_mode',
    termAr: 'وضع الأسرة (Household Mode)',
    termEn: 'Household Mode',
    descAr: 'وضع افتراضي يضاعف الدخل والمصروفات والأصول لمحاكاة الميزانية المشتركة بين الزوجين.',
    usageAr: 'يمكنك تفعيله من "لوحة التحكم" عبر زر "وضع الأسرة" في أعلى الصفحة لرؤية التأثير على نمو الثروة.',
    descEn: 'A mock simulation mode that doubles income and expenses to reflect a joint spousal budget.',
    usageEn: 'Toggle it on the Dashboard using the "Household Mode" button.',
    path: '/'
  },
  {
    id: 'time_machine',
    termAr: 'آلة الزمن المالي (Time Machine)',
    termEn: 'Financial Time Machine',
    descAr: 'أداة تحاكي المستقبل المالي بناءً على مدخراتك الحالية بافتراض استثمارها بنسبة نمو معينة (كالعائد التاريخي 7%).',
    usageAr: 'متاحة عبر زر "آلة الزمن" في لوحة التحكم، أو كصفحة منفصلة.',
    descEn: 'A tool projecting your future net worth based on current savings and an assumed 7% growth rate.',
    usageEn: 'Available via the "Time Machine" button on the Dashboard or as a separate page.',
    path: '/time-machine'
  },
  {
    id: 'ai_copilot',
    termAr: 'المساعد الذكي (AI Copilot)',
    termEn: 'AI Copilot',
    descAr: 'مساعد افتراضي يعمل بالذكاء الاصطناعي لتحليل أرقامك المالية وتقديم نصائح مخصصة بناءً على وضعك الحالي.',
    usageAr: 'تجد الأيقونة العائمة أسفل يمين الشاشة. متاح للمشتركين بخدمة Pro.',
    descEn: 'An AI assistant that analyzes your financials to offer customized advice.',
    usageEn: 'Accessible via the floating icon on the bottom right. Available for Pro users.',
    path: '/'
  },
  {
    id: 'reits',
    termAr: 'صناديق الريت (REITs)',
    termEn: 'REITs (Real Estate Investment Trusts)',
    descAr: 'صناديق استثمار عقارية متداولة تتيح لك الاستثمار في العقارات المدرة للدخل بشراء أسهم بدلاً من شراء العقار كاملاً.',
    usageAr: 'اكتشف المزيد حولها في صفحة "صناديق الريت" لتقييم العوائد والمخاطر.',
    descEn: 'Companies that own or finance income-producing real estate across a range of property sectors.',
    usageEn: 'Explore REIT opportunities and analysis in the "REITs Discovery" page.',
    path: '/reits-discovery'
  }
];

export default function HelpCenter() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const isEn = lang === 'en';
  const [searchTerm, setSearchTerm] = useState('');

  const filteredItems = glossaryItems.filter(item => {
    const s = searchTerm.toLowerCase();
    const matchAr = item.termAr.toLowerCase().includes(s) || item.descAr.toLowerCase().includes(s);
    const matchEn = item.termEn.toLowerCase().includes(s) || item.descEn.toLowerCase().includes(s);
    return isEn ? matchEn : matchAr;
  });

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', margin: '0 auto', paddingBottom: '3rem' }}>
      
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--accent-make)', marginBottom: '1rem' }}>
          <BookOpen size={48} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
          {isEn ? 'Help Center & Glossary' : 'مركز المساعدة والمصطلحات'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: '600px', margin: '0 auto' }}>
          {isEn 
            ? 'Search for any financial term or platform feature to understand how it works and where to find it.' 
            : 'ابحث عن أي مصطلح مالي أو ميزة في المنصة لتفهم معناها وشرحاً مفصلاً لكيفية استخدامها.'}
        </p>
      </div>

      {/* Search Bar */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', position: 'relative' }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={20} style={{ position: 'absolute', left: isEn ? '1rem' : 'auto', right: isEn ? 'auto' : '1rem', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder={isEn ? "Search terms (e.g., Trading, Net Worth)..." : "ابحث عن كلمة (مثال: تداول، صافي الثروة)..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ 
              width: '100%', 
              background: 'rgba(255,255,255,0.03)', 
              border: '1px solid var(--border)', 
              borderRadius: 'var(--radius-md)', 
              padding: '1rem', 
              paddingLeft: isEn ? '3rem' : '1rem', 
              paddingRight: isEn ? '1rem' : '3rem',
              color: 'var(--text-primary)', 
              fontSize: '1.1rem',
              outline: 'none',
              textAlign: isEn ? 'left' : 'right'
            }}
          />
        </div>
      </div>

      {/* Results */}
      <div style={{ display: 'grid', gap: '1rem' }}>
        {filteredItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            {isEn ? 'No results found for your search.' : 'لا توجد نتائج مطابقة لبحثك.'}
          </div>
        ) : (
          filteredItems.map(item => (
            <div key={item.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', transition: '0.2s', borderLeft: isEn ? '3px solid var(--accent-make)' : '1px solid var(--border)', borderRight: isEn ? '1px solid var(--border)' : '3px solid var(--accent-make)' }}>
              <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', margin: 0 }}>
                {isEn ? item.termEn : item.termAr}
              </h3>
              
              <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)' }}>
                <strong style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                  {isEn ? 'Definition:' : 'التعريف:'}
                </strong>
                <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: '1.6' }}>
                  {isEn ? item.descEn : item.descAr}
                </p>
              </div>

              <div style={{ padding: '1rem', background: 'rgba(52,211,153,0.05)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(52,211,153,0.1)' }}>
                <strong style={{ color: 'var(--save)', display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                  {isEn ? 'How to use it:' : 'كيف تستخدمها في المنصة:'}
                </strong>
                <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: '1.6' }}>
                  {isEn ? item.usageEn : item.usageAr}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: isEn ? 'flex-end' : 'flex-start', marginTop: '0.5rem' }}>
                <button 
                  onClick={() => navigate(item.path)}
                  className="btn-secondary"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem', flexDirection: isEn ? 'row' : 'row-reverse' }}
                >
                  <span>{isEn ? 'Go to feature' : 'الذهاب إلى الخاصية'}</span>
                  <ChevronRight size={16} style={{ transform: isEn ? 'none' : 'rotate(180deg)' }} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
