import { useLanguage } from '../context/LanguageContext';
import { Settings, Wallet, ShieldAlert, TrendingUp } from 'lucide-react';
export default function Tutorial() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  return (
    <div className="center-content text-start" style={{ textAlign: isEn ? 'left' : 'right', paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px' }}>
        <header style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '2.2rem', color: 'var(--text-primary)' }}>
            {isEn ? 'Welcome to Your Financial Empire' : 'مرحباً بك في إمبراطوريتك المالية'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            {isEn 
              ? 'This Operating System is designed to guide you through 4 concrete steps to achieve Financial Independence.'
              : 'صُمم هذا النظام ليرشدك خطوة بخطوة عبر 4 مراحل عملية للوصول إلى الاستقلال المالي.'}
          </p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="glass-panel" style={{ padding: '2rem', borderLeft: isEn ? '4px solid var(--text-secondary)' : 'none', borderRight: !isEn ? '4px solid var(--text-secondary)' : 'none' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.4rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Settings size={24} /> {isEn ? 'Step 1: Settings & Base Profile' : 'الخطوة 1: لوحة الإعدادات الشخصية'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {isEn 
                ? 'Before starting any module, complete your profile. Set your target retirement age, expected investment return, currency, and risk tolerance. The system uses these to calculate your FI (Financial Independence) target.'
                : 'قبل البدء بأي تمرين، قم بتعبئة بياناتك الأساسية. حدد سن التقاعد المستهدف وعملتك ومدى تحملك للمخاطر، حيث سيستخدم النظام هذه البيانات لحساب رقم الاستقلال المالي الخاص بك.'}
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '2rem', borderLeft: isEn ? '4px solid var(--accent-save)' : 'none', borderRight: !isEn ? '4px solid var(--accent-save)' : 'none' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.4rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Wallet size={24} /> {isEn ? 'Step 2: Save Money' : 'الخطوة 2: توفير المال'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {isEn 
                ? 'Focuses on increasing your cash flow. Complete the Income Statement and Budget Summary. Discover how much you actually save each month.'
                : 'التركيز هنا على زيادة التدفق النقدي وصناعة الفائض. أكمل تمرين قائمة الدخل والميزانية لتعرف بالضبط أين تذهب أموالك وكم يمكنك أن تدخر شهرياً.'}
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '2rem', borderLeft: isEn ? '4px solid var(--accent-protect)' : 'none', borderRight: !isEn ? '4px solid var(--accent-protect)' : 'none' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.4rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldAlert size={24} /> {isEn ? 'Step 3: Protect Money' : 'الخطوة 3: حماية المال'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {isEn 
                ? 'Defend your wealth. Build your Balance Sheet (Assets vs Liabilities), set up your Emergency Fund, and establish your document vault so your empire survives any crisis.'
                : 'دافع عن ثروتك. قم ببناء الميزانية العمومية (الأصول مقابل الالتزامات)، وتأمين صندوق الطوارئ الخاص بك، بحيث تصمد إمبراطوريتك أمام أي أزمة مفاجئة.'}
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '2rem', borderLeft: isEn ? '4px solid var(--accent-make)' : 'none', borderRight: !isEn ? '4px solid var(--accent-make)' : 'none' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.4rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <TrendingUp size={24} /> {isEn ? 'Step 4: Make Money' : 'الخطوة 4: صناعة الثروة'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {isEn 
                ? 'Accelerate your wealth through investing. Determine stock valuations, analyze REITs, track portfolio growth, and reach your FI Number.'
                : 'قم بتسريع نمو ثروتك عبر الاستثمار الذكي. حلل الأسهم وصناديق الريت، وراقب نمو محفظتك بالاعتماد على الفائدة المركبة للوصول للحرية المالية.'}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
