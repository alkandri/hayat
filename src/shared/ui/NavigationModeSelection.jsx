import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { FolderOpen, Compass } from 'lucide-react';

export default function NavigationModeSelection({ onModeSelect }) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  return (
    <div className="center-content">
      <div className="glass-panel animate-fade-in-up" style={{ padding: '3rem', maxWidth: '700px', width: '100%', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '1.5rem', color: 'var(--accent-green)' }}>{isEn ? 'How would you like to continue your journey?' : 'كيف تفضل أن تواصل رحلتك؟'}</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '3rem', fontSize: '1.1rem' }}>
          {isEn ? 'This program contains 25 golden steps to organize, protect, and grow your wealth. We have designed two great ways to navigate these steps, choose what suits you:' : 'يحتوي هذا البرنامج على 25 خطوة ذهبية لتنظيم وحماية وتنمية ثروتك. لقد صممنا طريقتين رائعتين لتصفح هذه الخطوات، اختر ما يناسبك:'}
        </p>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', textAlign: isEn ? 'left' : 'right' }}>
          {/* Sidebar Mode Option */}
          <div tabIndex={0} role="button" 
            onClick={() => onModeSelect('sidebar')}
            className="glass-panel hover-card"
            style={{ 
              padding: '2rem', 
              cursor: 'pointer', 
              transition: 'var(--transition-smooth)',
              border: '1px solid rgba(16, 185, 129, 0.2)'
            }}
          >
            <div style={{ marginBottom: '1rem' }}><FolderOpen size={40} color="var(--accent-green)" /></div>
            <h3 style={{ marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{isEn ? 'Free Roam Mode (Sidebar)' : 'نظام التصفح الحر (القائمة)'}</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              {isEn ? 'Gives you a side menu to jump freely between all available exercises and calculators. Ideal for those who like to explore things themselves.' : 'يمنحك قائمة جانبية تتيح لك القفز والتحرك بحرية بين جميع التدريبات والآلات الحاسبة المتاحة. مناسب لمن يحب استكشاف الأمور بنفسه.'}
            </p>
          </div>

          {/* Wizard Mode Option */}
          <div tabIndex={0} role="button" 
            onClick={() => onModeSelect('wizard')}
            className="glass-panel hover-card"
            style={{ 
              padding: '2rem', 
              cursor: 'pointer', 
              transition: 'var(--transition-smooth)',
              border: '1px solid rgba(212, 175, 55, 0.2)' 
            }}
          >
            <div style={{ marginBottom: '1rem' }}><Compass size={40} color="var(--accent-gold)" /></div>
            <h3 style={{ marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{isEn ? 'Guided Wizard Mode' : 'نظام المرشد التدريجي (المُعالج)'}</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              {isEn ? 'Takes you step by step in a fun narrative way, so we don\'t move to the next step until finishing the previous one. Ideal to ensure you don\'t miss anything!' : 'يأخذك خطوة بخطوة بطريقة قصصية ممتعة، بحيث لا ننتقل للخطوة التالية إلا بعد الانتهاء من التي قبلها. مثالي لضمان عدم تفويت أي شيء!'}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        .hover-card:hover {
          transform: translateY(-5px);
          background-color: rgba(255, 255, 255, 0.05);
          box-shadow: 0 10px 30px rgba(0,0,0,0.4);
        }
      `}</style>
    </div>
  );
}
