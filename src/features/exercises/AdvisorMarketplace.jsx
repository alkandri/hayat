import React from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { Star, MessageCircle, CalendarCheck, ShieldCheck } from 'lucide-react';

export default function AdvisorMarketplace() {
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  const advisors = [
    {
      id: 1,
      name: isEn ? "Omar Al-Farsi" : "عمر الفارسي",
      title: isEn ? "Certified Wealth Manager" : "مدير ثروات معتمد",
      specialty: isEn ? "Retirement & Real Estate" : "التقاعد والعقارات",
      rating: 4.9,
      reviews: 124,
      price: "$150",
      image: "https://i.pravatar.cc/150?img=11"
    },
    {
      id: 2,
      name: isEn ? "Sarah Khaled" : "سارة خالد",
      title: isEn ? "Investment Strategist" : "خبيرة استراتيجيات الاستثمار",
      specialty: isEn ? "Stock Market & ETFs" : "سوق الأسهم وصناديق المؤشرات",
      rating: 4.8,
      reviews: 89,
      price: "$120",
      image: "https://i.pravatar.cc/150?img=5"
    },
    {
      id: 3,
      name: isEn ? "Dr. Fahad Al-Saud" : "د. فهد السعود",
      title: isEn ? "Tax & Estate Planner" : "مخطط ضرائب وتركات",
      specialty: isEn ? "Business Structuring" : "هيكلة الشركات",
      rating: 5.0,
      reviews: 210,
      price: "$250",
      image: "https://i.pravatar.cc/150?img=14"
    }
  ];

  return (
    <div className="center-content" style={{ paddingBottom: '4rem', textAlign: isEn ? 'left' : 'right' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px' }}>
        
        <header style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(212, 175, 55, 0.1)', padding: '0.5rem 1rem', borderRadius: '20px', color: 'var(--accent-gold)', marginBottom: '1rem', fontWeight: 'bold' }}>
            <ShieldCheck size={18} /> {isEn ? 'Verified Professionals' : 'مستشارون معتمدون'}
          </div>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--text-primary)', fontFamily: 'var(--font-display)', marginBottom: '1rem' }}>
            {isEn ? 'Advisor Marketplace' : 'سوق المستشارين الماليين'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
            {isEn 
              ? 'Need personalized guidance? Connect with top-tier financial advisors to review your portfolio and help you reach your goals faster.' 
              : 'هل تحتاج إلى توجيه مخصص؟ تواصل مع نخبة من المستشارين الماليين لمراجعة محفظتك ومساعدتك في الوصول لأهدافك أسرع.'}
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {advisors.map(advisor => (
            <div key={advisor.id} className="glass-panel hover-effect" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', alignItems: 'center', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={advisor.image} alt={advisor.name} style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--accent-gold)' }} />
                <div style={{ flex: 1, textAlign: isEn ? 'left' : 'right' }}>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{advisor.name}</h3>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{advisor.title}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--accent-make)', justifyContent: isEn ? 'flex-start' : 'flex-end' }}>
                    <Star size={14} fill="currentColor" />
                    <span style={{ fontWeight: 'bold', marginLeft: isEn ? '0.2rem' : 0, marginRight: isEn ? 0 : '0.2rem' }}>{advisor.rating}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({advisor.reviews} {isEn ? 'reviews' : 'تقييم'})</span>
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <strong>{isEn ? 'Specialty:' : 'التخصص:'}</strong> {advisor.specialty}
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', gap: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                <button 
                  className="btn btn-primary" 
                  disabled={true} 
                  style={{ flex: 1, background: 'var(--accent-gold)', color: 'var(--text-on-gold)', border: 'none', display: 'flex', gap: '0.5rem', alignItems: 'center', justifyContent: 'center', opacity: 0.6, cursor: 'not-allowed' }} 
                  onClick={() => {
                    try { addToast(isEn ? 'Feature coming soon!' : 'الميزة قادمة قريباً!', 'info'); } catch(e) {}
                  }}
                >
                  <CalendarCheck size={16} /> {isEn ? `Book (${advisor.price}) (Coming Soon)` : `احجز (${advisor.price}) (قريباً)`}
                </button>
                <button 
                  type="button"
                  className="btn btn-secondary" 
                  disabled={true}
                  aria-label={isEn ? `Message ${advisor.name} (Coming Soon)` : `مراسلة ${advisor.name} (قريباً)`}
                  title={isEn ? `Message ${advisor.name} (Coming Soon)` : `مراسلة ${advisor.name} (قريباً)`}
                  style={{ padding: '0.6rem', border: '1px solid var(--border)', opacity: 0.6, cursor: 'not-allowed' }} 
                  onClick={() => {
                    try { addToast(isEn ? 'Feature coming soon!' : 'الميزة قادمة قريباً!', 'info'); } catch(e) {}
                  }}
                >
                  <MessageCircle size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
