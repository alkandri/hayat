import { useState } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import Ex1CoffeeInteractive from './Ex1CoffeeInteractive';
import Ex1LandCruiserInteractive from './Ex1LandCruiserInteractive';

export default function Ex1Story() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    <Ex1CoffeeInteractive key={0} />,
    <Ex1LandCruiserInteractive key={1} />,
    <div key={2} className="glass-panel" style={{padding: '5rem', textAlign: 'center', color: 'var(--text-secondary)'}}>
      <h2 style={{ color: 'var(--accent-green)' }}>{isEn ? 'Question 1: Quick Financial Goal' : 'سؤال 1: الهدف المالي السريع'}</h2>
      <p>{isEn ? 'Are you ready for the challenge? Enter your numbers...' : 'هل أنت مستعد للتحدي؟ أدخل أرقامك...'}</p>
    </div>
  ];

  const handleNext = () => {
    if (currentSlide < slides.length - 1) setCurrentSlide(prev => prev + 1);
  };

  const handlePrev = () => {
    if (currentSlide > 0) setCurrentSlide(prev => prev - 1);
  };

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', margin: '0 auto', position: 'relative' }}>
      
      {/* Progress Bar */}
      <div style={{ width: '100%', height: '4px', background: 'var(--glass-bg)', marginBottom: '2rem', borderRadius: '4px', overflow: 'hidden' }}>
        <div style={{ 
          height: '100%', 
          background: 'var(--accent-green)', 
          width: `${((currentSlide + 1) / slides.length) * 100}%`,
          transition: 'width 0.4s ease'
        }}></div>
      </div>

      {/* Main Slide Content */}
      <div style={{ minHeight: '400px' }}>
        {slides[currentSlide]}
      </div>

      {/* Navigation Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem' }}>
        <button 
          onClick={handleNext} 
          disabled={currentSlide === slides.length - 1}
          className="btn btn-primary"
          style={{ padding: '0.75rem 2rem', opacity: currentSlide === slides.length - 1 ? 0.5 : 1 }}
        >
          {isEn ? 'Next ⬅️' : 'التالي ⬅️'}
        </button>

        <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          {isEn ? `${currentSlide + 1} of ${slides.length}` : `${currentSlide + 1} من ${slides.length}`}
        </div>

        <button 
          onClick={handlePrev} 
          disabled={currentSlide === 0}
          className="btn btn-secondary"
          style={{ padding: '0.75rem 2rem', opacity: currentSlide === 0 ? 0.5 : 1 }}
        >
          {isEn ? '➡️ Prev' : '➡️ السابق'}
        </button>
      </div>

    </div>
  );
}
