import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { Banknote, ShieldAlert, TrendingUp, X } from 'lucide-react';

export default function OnboardingSlides({ onComplete }) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const isRTL = lang === 'ar';
  const [step, setStep] = useState(0);

  const slides = [
    {
      title: isEn ? "Take Control of Your Wealth" : "تحكم بثروتك بثقة",
      desc: isEn ? "Stop wondering where your money goes. Build intelligent budgets and master your cashflow effortlessly." : "توقف عن التساؤل أين تذهب أموالك. ابنِ ميزانيات ذكية وتحكم بتدفقاتك النقدية بكل سهولة.",
      icon: <Banknote size={100} color="#059669" />,
      bgColor: "#A7F3D0",
      accent: "#059669"
    },
    {
      title: isEn ? "Destroy Debt. Build Defenses." : "دمر ديونك. ابنِ دفاعاتك.",
      desc: isEn ? "Identify high-interest leaks, set up an emergency fund, and shield your family from financial shocks." : "تخلص من الديون عالية الفائدة، أسس صندوق الطوارئ الخاص بك، واحمِ عائلتك من الصدمات المالية.",
      icon: <ShieldAlert size={100} color="#B45309" />,
      bgColor: "#FDE68A",
      accent: "#B45309"
    },
    {
      title: isEn ? "Invest Like the Top 1%" : "استثمر كأفضل 1%",
      desc: isEn ? "Leverage compound interest and professional-grade tools to achieve financial independence faster." : "استفد من قوة الفائدة المركبة والأدوات الاحترافية لتحقيق الاستقلال المالي في وقت قياسي.",
      icon: <TrendingUp size={100} color="#0284C7" />,
      bgColor: "#BAE6FD",
      accent: "#0284C7"
    }
  ];

  const handleNext = useCallback(() => {
    if (step < slides.length - 1) {
      setStep(prev => prev + 1);
    } else {
      onComplete();
    }
  }, [step, slides.length, onComplete]);

  const handlePrev = useCallback(() => {
    if (step > 0) {
      setStep(prev => prev - 1);
    }
  }, [step]);
  
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        isRTL ? handlePrev() : handleNext();
      } else if (e.key === 'ArrowLeft') {
        isRTL ? handleNext() : handlePrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step, isRTL, handleNext, handlePrev]);

  const currentSlide = slides[step];

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      background: 'var(--bg-app, #141218)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem',
      boxSizing: 'border-box'
    }}>
      {/* Background soft glow */}
      <div style={{
        position: 'absolute',
        width: '300px',
        height: '300px',
        background: currentSlide.accent,
        opacity: 0.15,
        filter: 'blur(120px)',
        borderRadius: '50%',
        transition: 'all 0.5s ease',
        pointerEvents: 'none'
      }} />

      <div className="glass-panel" style={{
        position: 'relative',
        background: 'var(--bg-card, rgba(30, 30, 30, 0.6))',
        border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
        borderRadius: '24px',
        padding: '2.5rem',
        maxWidth: '500px',
        width: '100%',
        boxShadow: 'var(--md-sys-elevation-4, 0 12px 32px rgba(0,0,0,0.4))',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        boxSizing: 'border-box'
      }}>
        {/* Skip button in top corner */}
        <button
          onClick={onComplete}
          style={{
            position: 'absolute',
            top: '1.25rem',
            left: isRTL ? '1.25rem' : 'auto',
            right: isRTL ? 'auto' : '1.25rem',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary, #94a3b8)',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 8px',
            borderRadius: '8px',
            transition: 'color 0.2s',
            zIndex: 10
          }}
          className="btn-skip"
        >
          {isEn ? 'Skip' : 'تخطي'}
          <X size={16} />
        </button>

        {/* Animated Slide Content */}
        <div key={step} className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          {/* Icon container with background circle */}
          <div style={{
            width: '160px',
            height: '160px',
            background: `rgba(${currentSlide.accent === '#059669' ? '5, 150, 105' : currentSlide.accent === '#B45309' ? '180, 83, 9' : '2, 132, 199'}, 0.12)`,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '2rem',
            marginTop: '1rem',
            boxShadow: `0 8px 24px rgba(0,0,0,0.1)`,
            transition: 'all 0.3s ease'
          }}>
            {currentSlide.icon}
          </div>

          {/* Title */}
          <h2 style={{
            fontSize: '1.75rem',
            fontWeight: '700',
            marginBottom: '1rem',
            color: 'var(--text-primary, #ffffff)',
            fontFamily: 'var(--font-display)',
            lineHeight: '1.3'
          }}>
            {currentSlide.title}
          </h2>

          {/* Description */}
          <p style={{
            fontSize: '1rem',
            color: 'var(--text-secondary, #94a3b8)',
            lineHeight: '1.6',
            marginBottom: '2.5rem',
            minHeight: '4.8rem' // Keep height consistent to prevent jumping
          }}>
            {currentSlide.desc}
          </p>
        </div>

        {/* Dot Indicators */}
        <div style={{
          display: 'flex',
          gap: '8px',
          justifyContent: 'center',
          marginBottom: '2rem'
        }}>
          {slides.map((_, idx) => (
            <div
              key={idx}
              onClick={() => setStep(idx)}
              style={{
                width: idx === step ? '24px' : '8px',
                height: '8px',
                borderRadius: '4px',
                background: idx === step ? currentSlide.accent : 'var(--border, rgba(255, 255, 255, 0.2))',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            />
          ))}
        </div>

        {/* Navigation Buttons */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
          flexDirection: isRTL ? 'row-reverse' : 'row',
          gap: '1rem'
        }}>
          {/* Back button (Only visible from second slide onwards) */}
          <div style={{ flex: 1, display: 'flex', justifyContent: isRTL ? 'flex-end' : 'flex-start' }}>
            {step > 0 ? (
              <button
                onClick={handlePrev}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border, rgba(255,255,255,0.15))',
                  color: 'var(--text-primary, #ffffff)',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  transition: 'all 0.2s',
                  width: '100%',
                  maxWidth: '120px'
                }}
                className="btn btn-secondary"
              >
                {isEn ? 'Back' : 'السابق'}
              </button>
            ) : <div style={{ width: '100%', maxWidth: '120px' }} />}
          </div>

          {/* Next / Get Started button */}
          <div style={{ flex: 1, display: 'flex', justifyContent: isRTL ? 'flex-start' : 'flex-end' }}>
            <button
              onClick={handleNext}
              style={{
                background: currentSlide.accent,
                border: 'none',
                color: '#ffffff',
                padding: '0.75rem 1.5rem',
                borderRadius: '12px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '0.95rem',
                transition: 'all 0.2s',
                boxShadow: `0 4px 12px rgba(0, 0, 0, 0.2)`,
                width: '100%',
                maxWidth: '150px'
              }}
              className="btn btn-primary"
            >
              {step === slides.length - 1 
                ? (isEn ? 'Get Started' : 'ابدأ الآن') 
                : (isEn ? 'Next' : 'التالي')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
