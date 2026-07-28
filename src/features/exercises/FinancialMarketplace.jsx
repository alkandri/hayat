import React from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { CreditCard, Building, Sparkles, Percent, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import ProTag from '@/shared/ui/ProTag';

export default function FinancialMarketplace() {
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  // Analyze user profile to show tailored offers
  const bs = financialData?.balanceSheet || {};
  const income = financialData?.incomeStatement?.income || {};
  const exp = financialData?.incomeStatement?.expenses || {};
  
  const totalIncome = Object.values(income).reduce((a, b) => a + (Number(b)||0), 0);
  const totalAssets = Number(bs.totalAssets) || 0;
  const totalLiab = Number(bs.totalLiabilities) || 0;
  
  const isHighIncome = totalIncome > 3000;
  const hasCash = (Number(bs.assets?.cash) || 0) > 10000;
  
  const diningExp = (Number(exp.dining) || 0) + (Number(exp.coffee) || 0);
  const isHighDining = diningExp > (totalIncome * 0.1); // Spends >10% of income on dining
  
  const isHighDebt = totalLiab > (totalAssets * 0.4); // Liabilities are >40% of assets

  return (
    <div className="animate-fade-in-up screen-container" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(253, 185, 49, 0.1)', color: 'var(--accent-gold)', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
          <Sparkles size={40} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          {isEn ? 'Exclusive Offers' : 'عروض حصرية'} <ProTag />
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto' }}>
          {isEn 
            ? 'Tailored financial products to help you grow your wealth, curated based on your Hayat profile.' 
            : 'منتجات مالية مخصصة لمساعدتك على تنمية ثروتك، مصممة خصيصاً بناءً على ملفك في منصة حياة.'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        
        {/* Offer 1: High Yield Savings (If user has cash) */}
        {hasCash && (
          <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '4px solid var(--accent-save)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ padding: '0.75rem', background: 'rgba(52, 211, 153, 0.1)', borderRadius: '12px', color: 'var(--accent-save)' }}>
                <Building size={24} />
              </div>
              <span style={{ background: 'var(--accent-save)', color: 'var(--text-on-save)', padding: '0.2rem 0.6rem', borderRadius: '100px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                {isEn ? 'High Match' : 'تطابق عالي'}
              </span>
            </div>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)' }}>
              {isEn ? 'Premium Savings Account' : 'حساب التوفير الممتاز'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flex: 1 }}>
              {isEn 
                ? 'Your idle cash could be earning more. Open a high-yield account with 4.5% annual return.' 
                : 'أموالك النقدية الحالية يمكنها تحقيق عوائد أكبر. افتح حساب توفير بعائد سنوي يصل إلى 4.5%.'}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
              <Percent size={18} color="var(--accent-save)" /> 4.5% {isEn ? 'APY' : 'عائد سنوي'}
            </div>
            <button 
              className="btn btn-primary" 
              disabled={true} 
              style={{ width: '100%', marginTop: '1rem', opacity: 0.6, cursor: 'not-allowed' }}
              onClick={() => {
                try { addToast(isEn ? 'Integration coming soon!' : 'الربط قادم قريباً!', 'info'); } catch(e) {}
              }}
            >
              {isEn ? 'Apply Now (Coming Soon)' : 'قدم طلبك الآن (قريباً)'}
            </button>
          </div>
        )}

        {/* Offer 2: Premium Credit Card (If high income) */}
        {isHighIncome && (
          <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '4px solid var(--accent-dash)' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ padding: '0.75rem', background: 'rgba(183, 148, 244, 0.1)', borderRadius: '12px', color: 'var(--accent-dash)' }}>
                <CreditCard size={24} />
              </div>
            </div>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)' }}>
              {isEn ? 'Hayat Signature Card' : 'بطاقة سيغنتشر הائتمانية'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flex: 1 }}>
              {isEn 
                ? 'Based on your income, you qualify for our exclusive rewards card with free lounge access and 5% cashback.' 
                : 'بناءً على دخلك الشهري، أنت مؤهل للحصول على بطاقة المكافآت الحصرية مع دخول مجاني لصالات المطارات وكاش باك 5%.'}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
              <ShieldCheck size={18} color="var(--accent-dash)" /> {isEn ? 'Pre-Approved' : 'موافق عليها مسبقاً'}
            </div>
            {isHighDining && (
              <div style={{ background: 'rgba(230, 157, 0, 0.1)', color: 'var(--accent-gold)', padding: '0.5rem', borderRadius: '6px', fontSize: '0.8rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={14} /> {isEn ? 'Perfect for your high dining expenses!' : 'مثالية لمصروفاتك العالية على المطاعم!'}
              </div>
            )}
            <button 
              className="btn btn-primary" 
              disabled={true} 
              style={{ width: '100%', marginTop: '1rem', opacity: 0.6, cursor: 'not-allowed' }}
              onClick={() => {
                try { addToast(isEn ? 'Integration coming soon!' : 'الربط قادم قريباً!', 'info'); } catch(e) {}
              }}
            >
              {isEn ? 'Claim Offer (Coming Soon)' : 'احصل على العرض (قريباً)'}
            </button>
          </div>
        )}

        {/* Standard Offer: Debt Consolidation */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '4px solid var(--accent-blue)' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ padding: '0.75rem', background: 'rgba(56, 189, 248, 0.1)', borderRadius: '12px', color: 'var(--accent-blue)' }}>
                <Percent size={24} />
              </div>
            </div>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)' }}>
              {isEn ? 'Debt Consolidation Loan' : 'قرض دمج وتوحيد الديون'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flex: 1 }}>
              {isEn 
                ? 'Combine multiple high-interest debts into one simple monthly payment at a lower rate.' 
                : 'اجمع ديونك المتعددة ذات الفوائد العالية في قسط شهري واحد وبنسبة فائدة أقل لترتاح من تشتت الأقساط.'}
            </p>
            {isHighDebt && (
              <div style={{ background: 'rgba(230, 157, 0, 0.1)', color: 'var(--accent-gold)', padding: '0.5rem', borderRadius: '6px', fontSize: '0.8rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={14} /> {isEn ? 'Smart Match: Based on your high debt ratio.' : 'تطابق ذكي: مقترح بناءً على ارتفاع نسبة ديونك.'}
              </div>
            )}
            <button 
              className="btn btn-secondary" 
              disabled={true} 
              style={{ width: '100%', marginTop: '1rem', border: isHighDebt ? '1px solid var(--accent-gold)' : '1px solid var(--border)', color: isHighDebt ? 'var(--accent-gold)' : 'var(--text-primary)', opacity: 0.6, cursor: 'not-allowed' }}
              onClick={() => {
                try { addToast(isEn ? 'Integration coming soon!' : 'الربط قادم قريباً!', 'info'); } catch(e) {}
              }}
            >
              {isEn ? 'Check Rates (Coming Soon)' : 'اكتشف النسب المتاحة (قريباً)'}
            </button>
        </div>

      </div>

    </div>
  );
}
