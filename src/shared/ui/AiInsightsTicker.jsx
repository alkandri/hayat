import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { Sparkles, TrendingUp, AlertCircle, ShieldCheck } from 'lucide-react';

export default function AiInsightsTicker() {
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';
  const [currentInsight, setCurrentInsight] = useState(0);

  const mIncome = financialData?.incomeStatement?.monthlyIncome || 0;
  const mExp = financialData?.incomeStatement?.monthlyExpenses || 0;
  const totalAssets = financialData?.balanceSheet?.totalAssets || 0;
  const totalLiab = financialData?.balanceSheet?.totalLiabilities || 0;
  const mSavings = mIncome - mExp;

  const insights = [];

  // Generate dynamic insights
  if (mIncome === 0 && mExp === 0 && totalAssets === 0) {
    insights.push({
      icon: <Sparkles size={16} color="var(--accent-gold)" />,
      text: isEn 
        ? "Welcome to Hayat! Start by adding your income to unlock Financial Insights."
        : "مرحباً بك في حياة! ابدأ بإضافة دخلك لتفعيل التحليل المالي الذكي."
    });
  }

  if (mSavings > 0) {
    insights.push({
      icon: <TrendingUp size={16} color="var(--save)" />,
      text: isEn 
        ? `Great job! You have a monthly surplus. Consider routing this to an emergency fund or investments.`
        : `عمل رائع! لديك فائض شهري. فكر في توجيهه نحو صندوق الطوارئ أو الاستثمار.`
    });
  } else if (mSavings < 0 && mIncome > 0) {
    insights.push({
      icon: <AlertCircle size={16} color="var(--danger)" />,
      text: isEn 
        ? `Warning: Your expenses exceed your income. Review your dining or shopping habits to reduce cash burn.`
        : `تنبيه: مصروفاتك تتجاوز دخلك. راجع عادات التسوق أو المطاعم لتقليل حرق النقدية.`
    });
  }

  if (totalLiab > 0 && totalAssets > 0) {
    const debtRatio = (totalLiab / totalAssets) * 100;
    if (debtRatio > 50) {
      insights.push({
        icon: <AlertCircle size={16} color="var(--accent-make)" />,
        text: isEn 
          ? `Your debt ratio is high (${debtRatio.toFixed(0)}%). Consider the Debt Destroyer tool to accelerate paydown.`
          : `نسبة ديونك للأصول مرتفعة (${debtRatio.toFixed(0)}%). استخدم أداة "مدمر الديون" لتسريع السداد.`
      });
    }
  }

  if (totalAssets > 0 && totalLiab === 0) {
    insights.push({
      icon: <ShieldCheck size={16} color="var(--protect)" />,
      text: isEn 
        ? "You are Debt Free! Focus entirely on growing your assets and long-term wealth."
        : "أنت خالي من الديون! ركز طاقتك بالكامل على تنمية أصولك وثروتك طويلة الأجل."
    });
  }

  // Fallback insight if only a few exist
  if (insights.length < 2 && mIncome > 0) {
    insights.push({
      icon: <Sparkles size={16} color="var(--accent-blue)" />,
      text: isEn 
        ? "Pro Tip: Try the 'Household Mode' toggle to simulate a joint family budget."
        : "نصيحة للمحترفين: جرب تفعيل 'وضع الأسرة' لمحاكاة ميزانية مشتركة."
    });
  }

  useEffect(() => {
    if (insights.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentInsight((prev) => (prev + 1) % insights.length);
    }, 6000); // Rotate every 6 seconds
    return () => clearInterval(interval);
  }, [insights.length]);

  if (insights.length === 0) return null;

  return (
    <div style={{
      background: 'rgba(230, 157, 0, 0.1)',
      border: '1px solid rgba(230, 157, 0, 0.3)',
      borderRadius: '8px',
      padding: '0.75rem 1rem',
      marginBottom: '1.5rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      overflow: 'hidden',
      position: 'relative'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-card)', padding: '0.4rem', borderRadius: '50%' }}>
        {insights[currentInsight].icon}
      </div>
      <div 
        key={currentInsight} 
        className="animate-fade-in-up" 
        style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
      >
        <span style={{ color: 'var(--accent-gold)', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {isEn ? 'Financial Insight:' : 'الرؤية المالية:'}
        </span>
        {insights[currentInsight].text}
      </div>
    </div>
  );
}
