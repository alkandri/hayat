import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { Sparkles, ArrowRight, ArrowLeft, Lightbulb, Wallet, Scale, Shield, Landmark } from 'lucide-react';

export default function RecommendationsWidget({ metrics }) {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const isEn = lang === 'en';

  const {
    savRate,
    debtRatio,
    efMonths,
    lifeInsRatio,
    solvency,
    totalLiab,
    totalAssets,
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
        ? `Your current liquid savings cover less than 3 months of expenses (${efMonths !== null ? efMonths.toFixed(1) : 0} months). We recommend building a safety net.` 
        : `مدخراتك السائلة الحالية تغطي أقل من 3 أشهر من مصروفاتك (${efMonths !== null ? efMonths.toFixed(1) : 0} أشهر). نوصي بالبدء ببناء وسادة أمان مالي.`,
      btnText: isEn ? "Audit Protection & Reserves" : "مراجعة الاحتياطيات والحماية",
      path: '/protection-audit'
    });
  }

  // Rule 2: Debt-to-Income / Outstanding Debts
  if (debtRatio > 36 || totalLiab > 0) {
    recommendations.push({
      priority: 2,
      icon: <Scale size={24} style={{ color: 'var(--accent-make)' }} />,
      badgeColor: 'rgba(99, 179, 237, 0.1)',
      title: isEn ? "Optimize High-Interest Debts" : "تسريع سداد الديون والالتزامات",
      msg: isEn
        ? `You have outstanding liabilities. Using a structured payoff method like Debt Snowball can save you significant interest costs.`
        : `لديك التزامات مالية مستحقة. استخدام استراتيجية كرة الثلج أو كرة الانهيار سيساعدك على توفير مئات الدنانير من الفوائد.`,
      btnText: isEn ? "Launch Debt Destroyer" : "تشغيل مدمر الديون",
      path: '/debt-destroyer'
    });
  }

  // Rule 3: Savings Rate
  if (savRate !== null && savRate < 20) {
    recommendations.push({
      priority: 3,
      icon: <Wallet size={24} style={{ color: 'var(--accent-save)' }} />,
      badgeColor: 'rgba(62, 207, 142, 0.1)',
      title: isEn ? "Improve Monthly Savings Rate" : "زيادة نسبة الادخار الشهري",
      msg: isEn
        ? `Your current savings rate is ${savRate.toFixed(1)}% (Target is 20%+). Adjusting discretionary expenses could free up more cashflow.`
        : `نسبة ادخارك الحالية هي ${savRate.toFixed(1)}% (المستهدف 20%+). تقليص بعض النفقات الكمالية سيمنحك فائضاً أكبر للاستثمار.`,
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
      title: isEn ? "Verify Life Insurance Payout" : "مراجعة التغطية التأمينية",
      msg: isEn
        ? `Your life insurance cover is ${lifeInsRatio.toFixed(1)}x your annual income (Target is 10x). Ensure your dependents are protected.`
        : `مبلغ التغطية التأمينية لديك يبلغ ${lifeInsRatio.toFixed(1)} ضعف دخلك السنوي (المستهدف 10 أضعاف). تأكد من حماية عائلتك.`,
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
        ? "Ensure your money is working for you. Verify your assets are balanced across stocks, bonds, gold, and real estate to minimize risk."
        : "تأكد من أن أموالك تعمل لصالحك. قم بتوزيع أصولك بين الأسهم، السندات، العقارات، والذهب لتقليل المخاطر وتحقيق نمو متوازن.",
      btnText: isEn ? "Open Asset Radar" : "فتح رادار الأصول والتنويع",
      path: '/diversification'
    });
  }

  // Pick the highest priority item (lowest priority value index)
  const currentAction = recommendations[0];

  return (
    <div 
      className="glass-panel animate-fade-in-up" 
      style={{ 
        padding: '1.5rem', 
        marginBottom: '1.5rem', 
        border: '1px solid var(--accent-gold)', 
        background: 'linear-gradient(135deg, rgba(230,157,0,0.08), rgba(230,157,0,0.02))',
        position: 'relative'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexDirection: isEn ? 'row' : 'row-reverse', flex: 1, minWidth: '280px' }}>
          <div 
            style={{ 
              width: '48px', 
              height: '48px', 
              borderRadius: '12px', 
              background: currentAction.badgeColor, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {currentAction.icon}
          </div>
          <div style={{ textAlign: isEn ? 'left' : 'right' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '0.05em', flexDirection: isEn ? 'row' : 'row-reverse' }}>
              <Lightbulb size={12} />
              {isEn ? "AI Next Best Action" : "الخطوة التالية الموصى بها ماليّاً"}
            </div>
            <h3 style={{ margin: '0.2rem 0 0.4rem 0', fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
              {currentAction.title}
            </h3>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {currentAction.msg}
            </p>
          </div>
        </div>

        <button 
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
            cursor: 'pointer',
            marginLeft: isEn ? 'auto' : '0',
            marginRight: isEn ? '0' : 'auto'
          }}
          onClick={() => navigate(currentAction.path)}
        >
          <Sparkles size={14} />
          {currentAction.btnText}
          {isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
        </button>
      </div>
    </div>
  );
}
