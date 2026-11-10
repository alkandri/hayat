import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { Search, Compass, ChevronRight, X } from 'lucide-react';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { lang } = useLanguage();
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const inputRef = useRef(null);
  const isEn = lang === 'en';

  const commands = [
    { id: 'dashboard', title: isEn ? 'Dashboard / Net Worth' : 'لوحة القيادة / صافي الثروة', path: '/' },
    { id: 'income', title: isEn ? 'Income & Expenses' : 'بيان الدخل والمصروفات', path: '/income-statement' },
    { id: 'balance', title: isEn ? 'Balance Sheet (Debts)' : 'الميزانية العمومية والديون', path: '/balance-sheet' },
    { id: 'time-machine', title: isEn ? 'Compound Time Machine' : 'المحاكي المالي المستقبلي (سحر التراكم)', path: '/time-machine' },
    { id: 'debt-destroyer', title: isEn ? 'Debt Destroyer (Snowball)' : 'مدمر الديون (استراتيجية كرة الثلج)', path: '/debt-destroyer' },
    { id: 'what-if', title: isEn ? 'Decision Lab (Simulator)' : 'مختبر القرارات (المحاكي)', path: '/what-if' },
    { id: 'protection', title: isEn ? 'Protection Audit' : 'تدقيق الحماية والأمان', path: '/protection-audit' },
    { id: 'portfolio', title: isEn ? 'Portfolio Journal' : 'سجل الاستثمارات', path: '/portfolio-journal' },
    { id: 'stocks', title: isEn ? 'Stock Valuations' : 'تقييم الأسهم', path: '/stock-valuations' },
    { id: 'annual', title: isEn ? 'Annual Tracker' : 'المتتبع السنوي', path: '/annual-tracker' },
    { id: 'doc', title: isEn ? 'Document Organizer' : 'منظم المستندات', path: '/doc-organizer' },
  ];

  const filteredCommands = commands.filter(cmd => 
    cmd.title.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(prev => {
          const next = !prev;
          if (next) {
            setQuery('');
            setSelectedIndex(0);
          }
          return next;
        });
      }
      
      if (e.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleExecute = (path) => {
    navigate(path);
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filteredCommands.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        handleExecute(filteredCommands[selectedIndex].path);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, display: 'flex', justifyContent: 'center', paddingTop: '15vh', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)' }} onClick={() => setIsOpen(false)}>
      <div 
        style={{ width: '90%', maxWidth: '600px', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', overflow: 'hidden', display: 'flex', flexDirection: 'column', height: 'max-content', maxHeight: '60vh', animation: 'fadeInUp 0.2s ease-out' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', padding: '1rem', borderBottom: '1px solid var(--border)' }}>
          <Search size={20} color="var(--text-muted)" style={{ margin: '0 0.5rem' }} />
          <input 
            ref={inputRef}
            value={query}
            onChange={e => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKeyDown}
            aria-label={isEn ? "Search tools, exercises, and actions" : "ابحث عن أدوات، تحليلات، أو قرارات"} placeholder={isEn ? "Search tools, exercises, and actions... (Press Esc to close)" : "ابحث عن أدوات، تحليلات، أو قرارات... (اضغط Esc للإغلاق)"}
            style={{ flex: 1, background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '1.1rem', outline: 'none' }}
          />
          <button 
            onClick={() => setIsOpen(false)} 
            aria-label={isEn ? "Close command palette" : "إغلاق نافذة الأوامر"}
            title={isEn ? "Close" : "إغلاق"}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', padding: '0.5rem' }} className="custom-scroll">
          {filteredCommands.length > 0 ? filteredCommands.map((cmd, idx) => (
            <div 
              key={cmd.id}
              onClick={() => handleExecute(cmd.path)}
              onMouseEnter={() => setSelectedIndex(idx)}
              style={{ padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', borderRadius: '8px', background: idx === selectedIndex ? 'var(--bg-hover)' : 'transparent', color: idx === selectedIndex ? 'var(--text-primary)' : 'var(--text-secondary)', transition: 'background 0.1s' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Compass size={16} color={idx === selectedIndex ? "var(--accent-blue)" : "var(--text-muted)"} />
                <span style={{ fontWeight: idx === selectedIndex ? 'bold' : 'normal' }}>{cmd.title}</span>
              </div>
              {idx === selectedIndex && <ChevronRight size={16} />}
            </div>
          )) : (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              {isEn ? "No results found." : "لم يتم العثور على نتائج."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
