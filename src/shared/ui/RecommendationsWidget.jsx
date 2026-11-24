import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { 
  Sparkles, ArrowRight, ArrowLeft, Lightbulb, Wallet, Scale, Shield, Landmark, ChevronLeft, ChevronRight 
} from 'lucide-react';
import { formatPct } from '@/shared/lib/utils/financeMath';

export default function RecommendationsWidget({ metrics }) {
  const { lang } = useLanguage();
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const isEn = lang === 'en';
  const [currentIndex, setCurrentIndex] = useState(0);

  const {
    savRate,
    debtRatio,
    efMonths,
    lifeInsRatio,
    totalLiab,
    netWorth
  } = metrics;

  // Evaluate rules and prioritize
  const recommendations = [];

  // Rule 1: Emergency Fund (Highest Priority)
  if (efMonths === null || efMonths < 3) {
    recommendations.push({
      priority: 1,
      icon: <Shield size={24} style={{ color: 'var(--accent-dash)' }} />,
      badgeColor: 'rgba(183, 148, 244, 0.1)',
      title: isEn ? "Build Your Emergency Fund" : "تأسيس صندوق الطوارئ الخاص بك",
      msg: isEn 
        ? `Your current liquid savings cover less than 3 months of expenses (${efMonths !== null ? efMonths.toFixed(1) : 0} months). We recommend building a safety net of 3-6 months.` 
        : `مدخراتك السائلة الحالية تغطي أقل من 3 أشهر من مصروفاتك الأساسية (${efMonths !== null ? efMonths.toFixed(1) : 0} أشهر). نوصي بالبدء ببناء وسادة أمان مالي تكفي لـ 3 إلى 6 أشهر.`,
      btnText: isEn ? "Audit Protection & Reserves" : "مراجعة الاحتياطيات والحماية",
      path: '/protection-audit'
    });
  }

  // Rule 2: High Debt Burden
  if (debtRatio >= 40) {
    recommendations.push({
      priority: 2,
      icon: <Scale size={24} style={{ color: 'var(--accent-make)' }} />,
      badgeColor: 'rgba(99, 179, 237, 0.1)',
      title: isEn ? "Optimize High Debt Burden" : "معالجة عبء الديون المرتفع",
      msg: isEn
        ? `Your debt-to-income ratio is high (${formatPct(debtRatio, 1)}). Using a structured payoff method like Debt Destroyer can help you regain control and save on interest.`
        : `تستقطع الديون نسبة عالية من دخلك (${formatPct(debtRatio, 1)}). استخدام استراتيجية منهجية مثل مدمر الديون سيساعدك على استعادة السيطرة وتوفير الفوائد.`,
      btnText: isEn ? "Launch Debt Destroyer" : "تشغيل مدمر الديون",
      path: '/debt-destroyer'
    });
  }

  // Rule 3: Negative or Low Savings Rate
  if (savRate !== null && savRate < 0) {
    recommendations.push({
      priority: 3,
      icon: <Wallet size={24} style={{ color: 'var(--danger)' }} />,
      badgeColor: 'rgba(244, 63, 94, 0.1)',
      title: isEn ? "Critical: Negative Cashflow" : "تنبيه هام: تدفق نقدي سلبي",
      msg: isEn
        ? `You are currently spending more than you earn. Reviewing and reducing discretionary expenses is critical to avoid debt accumulation.`
        : `مصاريفك الحالية تتجاوز دخلك الشهري. من الضروري جداً مراجعة وتقليص النفقات الكمالية لتجنب تراكم الديون وتآكل الثروة.`,
      btnText: isEn ? "Optimize Budget & Cashflow" : "تحسين الميزانية وقائمة الدخل",
      path: '/income-statement'
    });
  } else if (savRate !== null && savRate < 20) {
    recommendations.push({
      priority: 3,
      icon: <Wallet size={24} style={{ color: 'var(--accent-save)' }} />,
      badgeColor: 'rgba(62, 207, 142, 0.1)',
      title: isEn ? "Improve Monthly Savings Rate" : "زيادة نسبة الادخار الشهري",
      msg: isEn
        ? `Your current savings rate is ${formatPct(savRate, 1)} (Target is 20%+). Adjusting discretionary expenses could free up more cashflow for investing.`
        : `نسبة ادخارك الحالية هي ${formatPct(savRate, 1)} (المستهدف 20%+). تقليص بعض النفقات الكمالية سيمنحك فائضاً أكبر لتسريع نمو ثروتك.`,
      btnText: isEn ? "Optimize Budget & Cashflow" : "تحسين الميزانية وقائمة الدخل",
      path: '/income-statement'
    });
  }

  // Rule 4: Life Insurance Cover
  if (lifeInsRatio !== null && lifeInsRatio < 10) {
    recommendations.push({
      priority: 4,
      icon: <Shield size={24} style={{ color: 'var(--accent-protect)' }} />,
      badgeColor: 'rgba(56, 189, 248, 0.1)',
      title: isEn ? "Verify Life Insurance Coverage" : "مراجعة التغطية التأمينية",
      msg: isEn
        ? `If you have financial dependents, it is generally recommended to have life insurance coverage equivalent to 10x your annual income.`
        : `إذا كان لديك أفراد يعتمدون عليك مالياً، يُنصح بأن يكون مبلغ التغطية التأمينية على الحياة معادلاً لـ 10 أضعاف دخلك السنوي على الأقل.`,
      btnText: isEn ? "Run Protection Audit" : "بدء تدقيق الحماية",
      path: '/protection-audit'
    });
  }

  // Rule 5: Investment Diversification (Default/Lowest Priority)
  if (recommendations.length === 0 || netWorth > 10000) {
    recommendations.push({
      priority: 5,
      icon: <Landmark size={24} style={{ color: 'var(--accent-gold)' }} />,
      badgeColor: 'rgba(230, 157, 0, 0.1)',
      title: isEn ? "Optimize Asset Allocation" : "تنويع الاستثمارات والأصول",
      msg: isEn
        ? "Ensure your money is working for you. Verify your assets are balanced across different classes (stocks, real estate, cash) to manage risk."
        : "تأكد من أن أموالك تعمل لصالحك. قم بمراجعة توزيع أصولك بين الفئات المختلفة (أسهم، عقار، نقد) لتقليل المخاطر وتحقيق نمو متوازن المستدام.",
      btnText: isEn ? "Open Asset Radar" : "فتح رادار الأصول والتنويع",
      path: '/diversification'
    });
  }

  const total = recommendations.length;
  
  // Safe bounds check in case the metric parameters change dynamically
  const safeIndex = currentIndex >= total ? 0 : currentIndex;
  const currentAction = recommendations[safeIndex];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  return (
    <div 
      className="glass-panel interactive-card" 
      style={{ 
        padding: '1.5rem', 
        marginBottom: '1.5rem', 
        border: '1px solid var(--accent-gold)', 
        background: 'linear-gradient(135deg, rgba(230,157,0,0.08), rgba(230,157,0,0.02))',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        minWidth: 0,
        maxWidth: '100%',
        boxSizing: 'border-box',
        overflow: 'hidden'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', flexDirection: 'row', minWidth: 0, maxWidth: '100%' }}>
        
        {/* Navigation Arrow Left */}
        {total > 1 && (
          <button type="button" 
            onClick={handlePrev}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--glass-border)',
              borderRadius: '50%',
              width: '44px', minWidth: '44px', minHeight: '44px', padding: '10px',
              height: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer', textDecoration: 'none',
              color: 'var(--text-secondary)',
              transition: 'all 0.2s',
              outline: 'none',
              zIndex: 10
            }}
            className="hover-effect"
            title={isEn ? 'Previous' : 'السابق'}
          >
            {isEn ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexDirection: 'row', flex: 1, minWidth: 'min(280px, 100%)', maxWidth: '100%', padding: '0 0.5rem', boxSizing: 'border-box' }}>
          <div 
            style={{ 
              width: '48px', 
              height: '48px', 
              borderRadius: '12px', 
              background: currentAction.badgeColor, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: `0 4px 12px ${currentAction.badgeColor}`
            }}
          >
            {currentAction.icon}
          </div>
          <div style={{ textAlign: isEn ? 'left' : 'right', flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', flexDirection: 'row' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '0.05em', flexDirection: 'row' }}>
                <Lightbulb size={12} />
                {isEn ? "Smart Next Best Action" : "التوصيات"}
              </div>
              {total > 1 && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold', fontFamily: 'var(--font-mono)' }}>
                  {isEn ? `${safeIndex + 1} of ${total}` : `${safeIndex + 1} من ${total}`}
                </span>
              )}
            </div>
            <h3 style={{ margin: '0.2rem 0 0.4rem 0', fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              {currentAction.title}
            </h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {currentAction.msg}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <Link href={currentAction.path}
          className="btn btn-primary"
          style={{ 
            padding: '0.8rem 1.2rem', 
            background: 'var(--accent-gold)', 
            color: 'var(--text-on-gold)', 
            border: 'none', 
            fontWeight: 'bold', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '6px',
            fontSize: '0.85rem',
            cursor: 'pointer', textDecoration: 'none'
          }}
          data-cta="recommendation"
        >
          <Sparkles size={14} />
          {currentAction.btnText}
          {isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
        </Link>

        {/* Navigation Arrow Right */}
        {total > 1 && (
          <button type="button" 
            onClick={handleNext}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--glass-border)',
              borderRadius: '50%',
              width: '44px', minWidth: '44px', minHeight: '44px', padding: '10px',
              height: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer', textDecoration: 'none',
              color: 'var(--text-secondary)',
              transition: 'all 0.2s',
              outline: 'none',
              zIndex: 10
            }}
            className="hover-effect"
            title={isEn ? 'Next' : 'التالي'}
          >
            {isEn ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        )}
      </div>

      {/* Bullet Pagination Indicators */}
      {total > 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center', alignItems: 'center', marginTop: '0.25rem', maxWidth: '100%' }}>
          {recommendations.map((_, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button type="button"
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '44px',
                  height: '44px',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer', textDecoration: 'none',
                  outline: 'none'
                }}
                title={isEn ? `Go to slide ${idx + 1}` : `الانتقال للشريحة ${idx + 1}`}
              >
                <div style={{
                  width: isActive ? '18px' : '8px',
                  height: '8px',
                  borderRadius: '4px',
                  background: isActive ? 'var(--accent-gold)' : 'rgba(255, 255, 255, 0.15)',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
                }} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
