import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { X, ArrowRight, ArrowLeft, Play } from 'lucide-react';

export default function OnboardingTour({ active, onClose }) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [currentStep, setCurrentStep] = useState(0);
  const [hasGateModal, setHasGateModal] = useState(() => typeof document !== 'undefined' && Boolean(document.querySelector('[data-modal="data-required"]')));
  useEffect(() => {
    if (typeof document === 'undefined' || !active) return;
    const checkModal = () => setHasGateModal(Boolean(document.querySelector('[data-modal="data-required"]')));
    checkModal();
    const obs = new MutationObserver(checkModal);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [active]);
  const [spotlightStyle, setSpotlightStyle] = useState(null);
  const [popoverStyle, setPopoverStyle] = useState({});
  const popoverRef = useRef(null);

  const [prevActive, setPrevActive] = useState(active);
  if (active !== prevActive) {
    setPrevActive(active);
    if (active) {
      setCurrentStep(0);
    }
  }

  const steps = useMemo(() => [
    {
      target: null,
      title: isEn ? "Welcome to Hayat!" : "مرحباً بك في منصة حياة!",
      content: isEn 
        ? "Let's take a quick 1-minute tour to guide you through your financial command center." 
        : "دعنا نأخذك في جولة سريعة مدتها دقيقة واحدة لنستكشف سوياً مركز قيادتك المالي.",
    },
    {
      target: '[data-tour="step-speedometer"]',
      title: isEn ? "Financial Health Score" : "مؤشر الصحة المالية",
      content: isEn 
        ? "This gauge measures your financial health from 0 to 1000. It dynamically updates as you log savings, reduce debt, and build emergency funds." 
        : "هذا المؤشر يقيس صحتك المالية من 0 إلى 1000. يتحدث تلقائياً كلما سجلت ادخاراً، خفضت ديونك، أو أنشأت صندوق الطوارئ.",
    },
    {
      target: '[data-tour="step-networth"]',
      title: isEn ? "Net Worth Hub" : "صافي الثروة الخاص بك",
      content: isEn 
        ? "Your assets minus your liabilities. Here you can track your absolute wealth, or export a professional PDF snapshot of your numbers." 
        : "أصولك ناقصاً التزاماتك. هنا يمكنك تتبع ثروتك المطلقة، أو تصدير لقطة PDF احترافية لبياناتك.",
    },
    {
      target: '[data-tour="step-gamification"]',
      title: isEn ? "Financial Milestones & Badges" : "الأوسمة والتقدم المالي",
      content: isEn 
        ? "Level up your financial literacy! Earn XP and unlock prestigious badges as you complete various planning exercises and tasks." 
        : "ارتقِ بمستوى وعيك المالي! اكسب نقاط خبرة وافتح أوسمة متميزة كلما أنجزت مهام التخطيط والتمارين المتنوعة.",
    },
    {
      target: '[data-tour="step-footer"]',
      title: isEn ? "Quick Access Controls" : "أزرار التحكم السريع",
      content: isEn 
        ? "Toggle light/dark theme, enable privacy mode (which hides all dollar amounts), manage system settings, or contact our support team and Smart Copilot." 
        : "بدل المظهر، فعل وضع الخصوصية (الذي يخفي الأرقام والعملات)، تحكم بالإعدادات، أو تواصل مع الدعم الفني والمساعد المالي.",
    }
  ], [isEn]);

  const activeStepIndex = Math.min(Math.max(0, currentStep), steps.length - 1);

  useEffect(() => {
    if (!active) return;
    
    const updateSpotlight = (shouldScroll = false) => {
      const step = steps[activeStepIndex];
      if (!step || !step.target) {
        setSpotlightStyle(null);
        setPopoverStyle({
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 10001,
          width: '380px',
          maxWidth: '90vw'
        });
        return;
      }

      const element = document.querySelector(step.target);
      if (element) {
        if (shouldScroll) {
          element.scrollIntoView({ block: 'center', behavior: 'auto' });
        }
        
        const calculatePosition = () => {
          const rect = element.getBoundingClientRect();
          
          if (rect.width === 0 || rect.height === 0) {
            // Target is hidden or not rendered fully yet, fallback to center
            setSpotlightStyle(null);
            setPopoverStyle({
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 10001,
              width: '380px',
              maxWidth: '90vw'
            });
            return;
          }

          const padding = 10;
          setSpotlightStyle({
            top: `${rect.top - padding}px`,
            left: `${rect.left - padding}px`,
            width: `${rect.width + padding * 2}px`,
            height: `${rect.height + padding * 2}px`,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.75)',
            border: '2.5px solid var(--accent-gold)',
            borderRadius: '12px'
          });

          // Position popover relative to element
          const popWidth = Math.min(360, window.innerWidth - 40);
          const popHeight = popoverRef.current ? popoverRef.current.offsetHeight : 240;
          let popLeft = rect.left + rect.width / 2 - popWidth / 2;
          let popTop = rect.bottom + 15;

          // Adjust boundaries vertically to avoid screen clipping
          if (popTop + popHeight > window.innerHeight - 20) {
            // Try putting it above the element
            if (rect.top - popHeight - 15 > 20) {
              popTop = rect.top - popHeight - 15;
            } else {
              // Position inside the viewport limits
              popTop = Math.max(20, window.innerHeight - popHeight - 20);
            }
          }
          if (popTop < 20) {
            popTop = 20;
          }

          // Adjust boundaries horizontally
          if (popLeft < 20) popLeft = 20;
          if (popLeft + popWidth > window.innerWidth - 20) {
            popLeft = window.innerWidth - popWidth - 20;
          }

          setPopoverStyle({
            position: 'fixed',
            top: `${popTop}px`,
            left: `${popLeft}px`,
            width: `${popWidth}px`,
            transform: 'none',
            zIndex: 10001
          });
        };

        if (shouldScroll) {
          calculatePosition();
          requestAnimationFrame(calculatePosition);
        } else {
          calculatePosition();
        }
      } else {
        // Fallback if target not found on current page/view
        setSpotlightStyle(null);
        setPopoverStyle({
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 10001,
          width: '380px',
          maxWidth: '90vw'
        });
      }
    };

    // Scroll and update position on step change
    updateSpotlight(true);

    const handleUpdateOnly = () => updateSpotlight(false);

    window.addEventListener('resize', handleUpdateOnly);
    document.addEventListener('scroll', handleUpdateOnly, { capture: true });
    
    return () => {
      window.removeEventListener('resize', handleUpdateOnly);
      document.removeEventListener('scroll', handleUpdateOnly, { capture: true });
    };
  }, [active, activeStepIndex, steps]);

  const handleClose = useCallback(() => {
    setCurrentStep(0);
    setSpotlightStyle(null);
    if (typeof onClose === 'function') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, handleClose]);

  if (!active) return null;

  const currentData = steps[activeStepIndex] || steps[0];

  const handleNext = () => {
    if (activeStepIndex < steps.length - 1) {
      setCurrentStep(activeStepIndex + 1);
    } else {
      handleClose();
    }
  };

  const handleBack = () => {
    if (activeStepIndex > 0) {
      setCurrentStep(activeStepIndex - 1);
    }
  };

  if (hasGateModal || (typeof document !== 'undefined' && document.querySelector('[data-modal="data-required"]'))) {
    return null;
  }

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 10000, pointerEvents: 'auto' }}>
      
      {/* Backdrop (Only when spotlight is not active) */}
      {!spotlightStyle && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0, 0, 0, 0.75)', zIndex: 9999 }} onClick={handleClose} />
      )}

      {/* Spotlight highlight overlay */}
      {spotlightStyle && (
        <div style={{ position: 'fixed', transition: 'opacity 0.18s ease', zIndex: 9999, pointerEvents: 'none', ...spotlightStyle }} />
      )}

      {/* Popover Card */}
      <div 
        ref={popoverRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-tour-title"
        className="glass-panel" 
        style={{ 
          padding: '1.5rem', 
          background: 'var(--bg-card)', 
          border: '1px solid var(--accent-gold)', 
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5), 0 0 10px rgba(230, 157, 0, 0.15)',
          borderRadius: 'var(--radius)',
          transition: 'opacity 0.18s ease',
          ...popoverStyle 
        }}
      >
        <button 
          type="button"
          onClick={handleClose} 
          aria-label={isEn ? "Skip Tour" : "تخطي الجولة"}
          style={{ position: 'absolute', top: '4px', [isEn ? 'right' : 'left']: '4px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px' }}
          title={isEn ? "Skip Tour" : "تخطي الجولة"}
        >
          <X size={18} />
        </button>

        <div data-testid="onboarding-tour-step-counter" style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--accent-gold)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {isEn ? `Step ${activeStepIndex + 1} of ${steps.length}` : `الخطوة ${activeStepIndex + 1} من ${steps.length}`}
        </div>

        <h3 id="onboarding-tour-title" style={{ margin: '0 0 0.75rem 0', fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
          {currentData.title}
        </h3>

        <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          {currentData.content}
        </p>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button 
            type="button"
            onClick={handleClose} 
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', cursor: 'pointer', minWidth: '44px', minHeight: '44px', padding: '0.5rem 0.75rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            {isEn ? "Skip" : "تخطي"}
          </button>

          <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'row' }}>
            {activeStepIndex > 0 && (
              <button 
                type="button"
                onClick={handleBack} 
                className="btn btn-secondary" 
                style={{ padding: '0.5rem 0.85rem', minHeight: '44px', minWidth: '44px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
              >
                {isEn ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
                {isEn ? "Back" : "السابق"}
              </button>
            )}
            <button 
              type="button"
              onClick={activeStepIndex === steps.length - 1 ? handleClose : handleNext} 
              className="btn btn-primary" 
              style={{ padding: '0.5rem 1rem', minHeight: '44px', minWidth: '44px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--accent-gold)', color: 'var(--text-on-gold)', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}
            >
              {activeStepIndex === steps.length - 1 ? (isEn ? "Finish" : "تم") : (isEn ? "Next" : "التالي")}
              {activeStepIndex < steps.length - 1 && (isEn ? <ArrowRight size={14} /> : <ArrowLeft size={14} />)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
