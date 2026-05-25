import React, { useState, useEffect, useRef } from 'react';
import { Search, BookOpen, ChevronRight, Loader2, X, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

const popularSearches = [
  { id: 'stocks', labelEn: 'Stocks', labelAr: 'الأسهم' },
  { id: 'bonds', labelEn: 'Bonds', labelAr: 'السندات' },
  { id: 'pe_ratio', labelEn: 'P/E Ratio', labelAr: 'مكرر الربحية' },
  { id: 'beta', labelEn: 'Beta', labelAr: 'مقياس بيتا' },
  { id: 'net_worth', labelEn: 'Net Worth', labelAr: 'صافي الثروة' },
  { id: 'inflation', labelEn: 'Inflation', labelAr: 'التضخم' }
];

export default function HelpCenter() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const isEn = lang === 'en';

  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Predictive search states
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [selectedTermId, setSelectedTermId] = useState(null);

  const searchContainerRef = useRef(null);
  const cardRefs = useRef({});

  // Fetch glossary terms from simulated backend database
  useEffect(() => {
    let isMounted = true;
    const fetchTerms = async () => {
      try {
        setLoading(true);
        const data = await api.getGlossaryTerms();
        if (isMounted) {
          setTerms(data);
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching glossary terms:', err);
        if (isMounted) setLoading(false);
      }
    };
    fetchTerms();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter terms shown in the main list below
  const filteredItems = terms.filter(item => {
    const s = searchTerm.toLowerCase();
    const matchAr = item.termAr.toLowerCase().includes(s) || 
                    item.definitionAr.toLowerCase().includes(s) ||
                    (item.whyItMattersAr && item.whyItMattersAr.toLowerCase().includes(s)) ||
                    (item.howToUseAr && item.howToUseAr.toLowerCase().includes(s));
    
    const matchEn = item.termEn.toLowerCase().includes(s) || 
                    item.definitionEn.toLowerCase().includes(s) ||
                    (item.whyItMattersEn && item.whyItMattersEn.toLowerCase().includes(s)) ||
                    (item.howToUseEn && item.howToUseEn.toLowerCase().includes(s));
    
    return isEn ? matchEn : matchAr;
  });

  // Handle outside click to close suggestion dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync suggestion filtering as search term changes
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSuggestions([]);
      return;
    }
    const s = searchTerm.toLowerCase();
    const matches = terms.filter(item => {
      const matchEn = item.termEn.toLowerCase().includes(s);
      const matchAr = item.termAr.toLowerCase().includes(s);
      return isEn ? matchEn : matchAr;
    });
    setSuggestions(matches);
  }, [searchTerm, terms, isEn]);

  // Handle selected term action (scrolling and highlight)
  const handleSelectTerm = (id) => {
    setSelectedTermId(id);
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);

    setTimeout(() => {
      const element = cardRefs.current[id];
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    setShowSuggestions(true);
    setActiveSuggestionIndex(-1);
    setSelectedTermId(null);
  };

  const handleInputFocus = () => {
    if (searchTerm.trim()) {
      setShowSuggestions(true);
    }
  };

  const handleSuggestionClick = (item) => {
    setSearchTerm(isEn ? item.termEn : item.termAr);
    handleSelectTerm(item.id);
  };

  const handleTagClick = (tag) => {
    const matchedTerm = terms.find(item => item.id === tag.id);
    if (matchedTerm) {
      setSearchTerm(isEn ? matchedTerm.termEn : matchedTerm.termAr);
      handleSelectTerm(matchedTerm.id);
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
    setSelectedTermId(null);
  };

  // Keyboard navigation inside dropdown
  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => 
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => 
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeSuggestionIndex >= 0 && activeSuggestionIndex < suggestions.length) {
        handleSuggestionClick(suggestions[activeSuggestionIndex]);
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
    }
  };

  // Utility to bold matching text in suggestion dropdown
  const highlightMatch = (text, query) => {
    if (!query) return text;
    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index === -1) return text;

    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);

    return (
      <span>
        {before}
        <strong style={{ color: 'var(--accent-green)', fontWeight: '800' }}>{match}</strong>
        {after}
      </span>
    );
  };

  const SkeletonCard = () => (
    <div className="glass-panel animate-pulse" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', height: '280px', opacity: 0.5, border: '1px solid var(--border)' }}>
      <div style={{ height: '24px', background: 'rgba(255,255,255,0.06)', borderRadius: '6px', width: '40%' }}></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <div style={{ height: '16px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px' }}></div>
        <div style={{ height: '16px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', width: '85%' }}></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div style={{ height: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', width: '95%' }}></div>
      </div>
      <div style={{ height: '36px', background: 'rgba(255,255,255,0.06)', borderRadius: '100px', width: '130px', alignSelf: isEn ? 'flex-end' : 'flex-start', marginTop: 'auto' }}></div>
    </div>
  );

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '950px', margin: '0 auto', paddingBottom: '4rem', direction: isEn ? 'ltr' : 'rtl' }}>
      
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--accent-green)', marginBottom: '1rem' }}>
          <BookOpen size={52} strokeWidth={1.75} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.25rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
          {isEn ? 'Help Center & Glossary' : 'مركز المساعدة وقاموس المصطلحات'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '650px', margin: '0 auto', lineHeight: '1.6' }}>
          {isEn 
            ? 'Search for any financial term, ratio, or metric to learn how it works and why it matters to your portfolio.' 
            : 'ابحث عن أي مصطلح مالي أو مؤشر استثماري لتعرف طريقة عمله ومدى أهميته لمحفظتك المالية.'}
        </p>
      </div>

      {/* Search Container with Predictive Autocomplete */}
      <div ref={searchContainerRef} style={{ position: 'relative', marginBottom: '2.5rem', zIndex: 100 }}>
        <div className="glass-panel" style={{ padding: '1.25rem', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={22} style={{ position: 'absolute', left: isEn ? '1.25rem' : 'auto', right: isEn ? 'auto' : '1.25rem', color: 'var(--text-muted)' }} />
            
            <input 
              type="text" 
              placeholder={isEn ? "Search financial terms (e.g., Stocks, P/E Ratio, Beta)..." : "ابحث عن مصطلح مالي (مثل: الأسهم، مكرر الربحية، بيتا)..."}
              value={searchTerm}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              onKeyDown={handleKeyDown}
              style={{ 
                width: '100%', 
                background: 'var(--bg-input)', 
                border: '1px solid var(--border)', 
                borderRadius: 'var(--radius-sm)', 
                padding: '1.1rem', 
                paddingLeft: isEn ? '3.25rem' : '1.25rem', 
                paddingRight: isEn ? '1.25rem' : '3.25rem',
                color: 'var(--text-primary)', 
                fontSize: '1.05rem',
                outline: 'none',
                textAlign: isEn ? 'left' : 'right',
                transition: 'border-color 0.2s'
              }}
            />

            {searchTerm && (
              <button 
                onClick={handleClearSearch}
                style={{
                  position: 'absolute',
                  right: isEn ? '1.25rem' : 'auto',
                  left: isEn ? 'auto' : '1.25rem',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>

          {/* Popular Tag Suggestions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>
              {isEn ? 'Popular searches:' : 'عمليات بحث شائعة:'}
            </span>
            {popularSearches.map(tag => (
              <button
                key={tag.id}
                onClick={() => handleTagClick(tag)}
                className="btn-secondary"
                style={{
                  padding: '0.25rem 0.75rem',
                  fontSize: '0.8rem',
                  borderRadius: '100px',
                  cursor: 'pointer',
                  background: 'rgba(255,255,255,0.02)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-secondary)',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-green)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }}
              >
                {isEn ? tag.labelEn : tag.labelAr}
              </button>
            ))}
          </div>
        </div>

        {/* Floating Autocomplete Dropdown List */}
        {showSuggestions && suggestions.length > 0 && (
          <div 
            className="glass-panel" 
            style={{ 
              position: 'absolute', 
              top: '102%', 
              left: 0, 
              right: 0, 
              maxHeight: '300px', 
              overflowY: 'auto', 
              background: 'var(--bg-card)', 
              boxShadow: 'var(--md-sys-elevation-3)', 
              borderRadius: 'var(--radius-sm)', 
              padding: '0.5rem 0',
              zIndex: 999,
              border: '1px solid var(--border)'
            }}
          >
            {suggestions.map((item, idx) => {
              const isActive = idx === activeSuggestionIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSuggestionClick(item)}
                  style={{
                    padding: '0.8rem 1.5rem',
                    cursor: 'pointer',
                    background: isActive ? 'var(--bg-hover)' : 'transparent',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transition: 'background 0.15s, color 0.15s',
                    textAlign: isEn ? 'left' : 'right'
                  }}
                  onMouseEnter={() => setActiveSuggestionIndex(idx)}
                >
                  <span style={{ fontWeight: '500' }}>
                    {isEn ? highlightMatch(item.termEn, searchTerm) : highlightMatch(item.termAr, searchTerm)}
                  </span>
                  <ChevronRight size={14} style={{ opacity: 0.5, transform: isEn ? 'none' : 'rotate(180deg)' }} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content & Results list */}
      <div style={{ display: 'grid', gap: '1.75rem' }}>
        {loading ? (
          // Skeleton loader during data fetch
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : filteredItems.length === 0 ? (
          // Investopedia Search Fallback View
          <div 
            className="glass-panel animate-fade-in-up" 
            style={{ 
              textAlign: 'center', 
              padding: '3rem 2rem', 
              color: 'var(--text-secondary)', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              gap: '1.5rem', 
              border: '1px solid var(--accent-gold)', 
              background: 'linear-gradient(135deg, rgba(230,157,0,0.05), rgba(230,157,0,0.01))',
              boxShadow: 'var(--md-sys-elevation-2)'
            }}
          >
            <div style={{ 
              width: '60px', 
              height: '60px', 
              borderRadius: '50%', 
              background: 'rgba(230,157,0,0.1)', 
              color: 'var(--accent-gold)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 0 15px rgba(230,157,0,0.15)'
            }}>
              <BookOpen size={30} />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.4rem', fontFamily: 'var(--font-display)' }}>
                {isEn ? 'Term Not Found Locally' : 'المصطلح غير موجود محلياً'}
              </h3>
              <p style={{ margin: '0 auto', fontSize: '0.95rem', maxWidth: '600px', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                {isEn 
                  ? "Our local glossary is continuously expanding. Since Investopedia contains over 32,000 financial and economic terms, you can search for this term directly in the world's largest financial encyclopedia:" 
                  : "قاموسنا المالي قيد التحديث المستمر. وبما أن موقع 'انفستوبيديا (Investopedia)' يحتوي على أكثر من 32,000 مصطلح مالي واقتصادي كأكبر موسوعة عالمية، يمكنك البحث عن هذا المصطلح هناك مباشرة:"}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
              <a 
                href={`https://www.investopedia.com/search?q=${encodeURIComponent(searchTerm)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ 
                  background: 'var(--accent-gold)', 
                  color: 'var(--text-on-gold)', 
                  border: 'none',
                  textDecoration: 'none',
                  padding: '0.75rem 2rem',
                  fontSize: '0.95rem',
                  fontWeight: 'bold',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 15px rgba(230,157,0,0.2)'
                }}
              >
                {isEn ? `Search "${searchTerm}" on Investopedia 🌐` : `ابحث عن "${searchTerm}" في انفستوبيديا 🌐`}
              </a>
              <button 
                onClick={handleClearSearch}
                className="btn btn-secondary" 
                style={{ padding: '0.75rem 1.5rem', fontSize: '0.95rem' }}
              >
                {isEn ? 'Clear Search' : 'مسح البحث'}
              </button>
            </div>
            
            <div style={{ borderTop: '1px solid var(--border)', width: '100%', paddingTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {isEn 
                ? "Or explore our comprehensive list of common terms by clearing the search query." 
                : "أو استعرض قائمتنا الشاملة للمصطلحات الشائعة عبر مسح حقل البحث."}
            </div>
          </div>
        ) : (
          // Glossary terms mapping
          filteredItems.map(item => {
            const isSelected = selectedTermId === item.id;
            return (
              <div 
                key={item.id} 
                ref={el => cardRefs.current[item.id] = el}
                className="glass-panel" 
                style={{ 
                  padding: '1.75rem', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '1.25rem', 
                  transition: 'all 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)', 
                  borderLeft: isEn ? (isSelected ? '4px solid var(--accent-green)' : '3px solid var(--border)') : '1px solid var(--border)', 
                  borderRight: !isEn ? (isSelected ? '4px solid var(--accent-green)' : '3px solid var(--border)') : '1px solid var(--border)',
                  boxShadow: isSelected ? '0 8px 30px rgba(85, 214, 163, 0.15)' : 'var(--md-sys-elevation-1)',
                  transform: isSelected ? 'scale(1.015)' : 'none',
                  borderColor: isSelected ? 'var(--accent-green)' : 'var(--border)',
                  background: isSelected ? 'rgba(85, 214, 163, 0.02)' : 'var(--bg-card)'
                }}
              >
                {/* Header Section */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.35rem', color: isSelected ? 'var(--accent-green)' : 'var(--text-primary)', margin: 0, fontWeight: '700', transition: 'color 0.2s' }}>
                    {isEn ? item.termEn : item.termAr}
                  </h3>
                  {isSelected && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-green)', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 'bold', background: 'rgba(85, 214, 163, 0.1)', padding: '0.25rem 0.6rem', borderRadius: '100px' }}>
                      <Sparkles size={12} /> {isEn ? 'Selected' : 'محدد'}
                    </span>
                  )}
                </div>
                
                {/* 1. Definition Sub-card */}
                <div style={{ padding: '1rem 1.25rem', background: 'rgba(255,255,255,0.015)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <strong style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem', fontSize: '0.825rem', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.04em' }}>
                    {isEn ? 'Simple Definition:' : 'تعريف مبسط:'}
                  </strong>
                  <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: '1.6', fontSize: '0.98rem' }}>
                    {isEn ? item.definitionEn : item.definitionAr}
                  </p>
                </div>

                {/* 2. Why It Matters Sub-card */}
                <div style={{ padding: '1rem 1.25rem', background: 'rgba(127, 207, 255, 0.03)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(127, 207, 255, 0.08)' }}>
                  <strong style={{ color: 'var(--accent-blue)', display: 'block', marginBottom: '0.4rem', fontSize: '0.825rem', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.04em' }}>
                    {isEn ? 'Why it matters to your portfolio:' : 'أهميته لمحفظتك الاستثمارية:'}
                  </strong>
                  <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: '1.6', fontSize: '0.98rem' }}>
                    {isEn ? item.whyItMattersEn : item.whyItMattersAr}
                  </p>
                </div>

                {/* 3. How to Use Sub-card */}
                <div style={{ padding: '1rem 1.25rem', background: 'rgba(85, 214, 163, 0.03)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(85, 214, 163, 0.08)' }}>
                  <strong style={{ color: 'var(--save)', display: 'block', marginBottom: '0.4rem', fontSize: '0.825rem', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.04em' }}>
                    {isEn ? 'How to use it in decision-making:' : 'كيفية الاستخدام في اتخاذ القرار:'}
                  </strong>
                  <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: '1.6', fontSize: '0.98rem' }}>
                    {isEn ? item.howToUseEn : item.howToUseAr}
                  </p>
                </div>

                {/* Action button */}
                {item.path && (
                  <div style={{ display: 'flex', justifyContent: isEn ? 'flex-end' : 'flex-start', marginTop: '0.5rem' }}>
                    <button 
                      onClick={() => navigate(item.path)}
                      className="btn btn-secondary"
                      style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '0.5rem', 
                        padding: '0.5rem 1.25rem', 
                        fontSize: '0.85rem', 
                        borderRadius: '100px',
                        flexDirection: isEn ? 'row' : 'row-reverse' 
                      }}
                    >
                      <span>{isEn ? 'Explore feature' : 'استكشف الميزة'}</span>
                      <ChevronRight size={16} style={{ transform: isEn ? 'none' : 'rotate(180deg)' }} />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
