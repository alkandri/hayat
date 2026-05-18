import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useFinanceData } from '../../context/FinanceContext';
import { useNavigate } from 'react-router-dom';
import { Play, ArrowRight, Check, X } from 'lucide-react';

export default function OnboardingTour() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const navigate = useNavigate();
  const { financialData, updateExerciseData } = useFinanceData();
  
  // Only show if not completed
  const hasCompleted = financialData?.settings?.hasCompletedOnboarding || false;
  const [isVisible, setIsVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!hasCompleted) {
      // Delay showing the modal slightly for better UX
      const timer = setTimeout(() => setIsVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [hasCompleted]);

  if (!isVisible || hasCompleted) return null;

  const steps = [
    {
      title: isEn ? 'Welcome to Hayat Finance!' : 'مرحباً بك في حياة المالية!',
      desc: isEn 
        ? 'Your ultimate personal finance operating system. Let\'s get you set up to take control of your wealth.' 
        : 'نظامك الشخصي لإدارة الثروة. دعنا نأخذك في جولة سريعة للبدء بالتحكم بأموالك.',
      icon: <Play size={40} color="var(--accent-gold)" />
    },
    {
      title: isEn ? 'Step 1: Your Income & Expenses' : 'الخطوة ١: قائمة الدخل والمصروفات',
      desc: isEn 
        ? 'We need to know what comes in and what goes out. Head to the "Income Statement" to set your monthly cashflow.' 
        : 'نحتاج لمعرفة دخلك الشهري ومصروفاتك. ابدأ بتعبئة "قائمة الدخل" لتحديد التدفق النقدي الخاص بك.',
      route: '/income-statement'
    },
    {
      title: isEn ? 'Step 2: AI What-If Lab' : 'الخطوة ٢: مختبر القرارات',
      desc: isEn 
        ? 'Test your financial decisions before making them. See how buying a car or changing jobs impacts your wealth trajectory.' 
        : 'اختبر قراراتك المالية قبل اتخاذها! شاهد كيف يؤثر شراء سيارة أو تغيير وظيفتك على نمو ثروتك.',
      route: '/what-if'
    },
    {
      title: isEn ? 'Step 3: Time Machine' : 'الخطوة ٣: آلة الزمن المالي',
      desc: isEn 
        ? 'Travel back in time to see how much your money would be worth today if you invested it in Apple, Bitcoin, or Real Estate.' 
        : 'سافر بالزمن لترى كم ستكون قيمة أموالك اليوم لو استثمرتها سابقاً في أسهم أبل، البيتكوين، أو العقار.',
      route: '/time-machine'
    },
    {
      title: isEn ? 'Step 4: Your Dashboard' : 'الخطوة ٤: مركز القيادة',
      desc: isEn 
        ? 'Once your numbers are in, your Dashboard comes alive! Track your goals, net worth, and unlock gamified badges.' 
        : 'بمجرد إدخال أرقامك، ستنبض "الرئيسية" بالحياة! وتتمكن من متابعة أهدافك وفتح أوسمة المكافآت.',
      route: '/'
    }
  ];

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(prev => prev + 1);
    } else {
      completeTour();
    }
  };

  const completeTour = () => {
    setIsVisible(false);
    updateExerciseData('settings', { hasCompletedOnboarding: true });
    // Navigate to the recommended first step if on last slide
    if (step === steps.length - 1 && steps[step].route) {
      navigate(steps[1].route); // Go to Income Statement
    }
  };

  const currentStep = steps[step];

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 10000
    }}>
      <div className="glass-panel animate-fade-in-up" style={{ 
        maxWidth: '500px', width: '90%', padding: '2.5rem', 
        position: 'relative', textAlign: 'center',
        border: '1px solid var(--accent-gold)'
      }}>
        
        <button 
          onClick={completeTour} 
          style={{ position: 'absolute', top: '15px', right: '15px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
        >
          <X size={24} />
        </button>

        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
          {currentStep.icon || <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--accent-gold)', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>{step}</div>}
        </div>

        <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
          {currentStep.title}
        </h2>
        
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '2.5rem', fontSize: '1.05rem' }}>
          {currentStep.desc}
        </p>

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '2rem' }}>
          {steps.map((_, i) => (
            <div key={i} style={{ 
              width: i === step ? '20px' : '8px', 
              height: '8px', 
              borderRadius: '4px', 
              background: i === step ? 'var(--accent-gold)' : 'rgba(255,255,255,0.2)',
              transition: 'all 0.3s ease'
            }} />
          ))}
        </div>

        <button 
          onClick={handleNext} 
          className="btn btn-primary" 
          style={{ width: '100%', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)', color: '#000', fontSize: '1.1rem', padding: '0.8rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
        >
          {step === steps.length - 1 ? (isEn ? 'Let\'s Go!' : 'هيا نبدأ!') : (isEn ? 'Next' : 'التالي')} 
          {step === steps.length - 1 ? <Check size={18} /> : <ArrowRight size={18} />}
        </button>
      </div>
    </div>
  );
}
