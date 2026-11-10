import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { Bot, Send, X, MessageSquare, Sparkles } from 'lucide-react';
import { formatMarkdown } from '@/shared/lib/utils/formatMarkdown';

export default function HayatAICopilot() {
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';
  
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'ai', text: isEn ? "Hi! I'm Hayat. I can analyze your portfolio and answer financial questions. How can I help?" : "أهلاً! أنا حياة للذكاء الاصطناعي. يمكنني تحليل محفظتك والإجابة على أسئلتك المالية. كيف أساعدك؟" }
  ]);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef(null);

  const isPro = financialData?.settings?.isProUser;

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = () => {
    if (!inputValue.trim()) return;

    const newMsg = { role: 'user', text: inputValue };
    setMessages(prev => [...prev, newMsg]);
    setInputValue('');

    if (!isPro) {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          role: 'ai',
          text: isEn 
            ? "🔒 Pro Feature: Smart Copilot analysis is limited in the free version. Please upgrade to Pro for personalized portfolio insights!" 
            : "🔒 ميزة برو: تحليل مساعد النظام الذكي محدود في النسخة المجانية. يرجى الترقية للحصول على استشارات مخصصة!"
        }]);
      }, 800);
      return;
    }

    setTimeout(() => {
      setMessages(prev => [...prev, {
        role: 'ai',
        text: isEn
          ? `Based on your data, your primary goal is ${financialData?.settings?.primaryGoal}. I recommend increasing your emergency fund to 6 months of expenses.`
          : `بناءً على بياناتك، هدفك الرئيسي هو ${financialData?.settings?.primaryGoal}. أنصحك بزيادة صندوق الطوارئ ليغطي 6 أشهر من مصاريفك.`
      }]);
    }, 1000);
  };

  return (
    <>
      {/* Floating Action Button */}
      <div 
        onClick={() => setIsOpen(!isOpen)} role="button" tabIndex={0} aria-label={isEn ? "Open/close smart financial advisor" : "فتح/إغلاق المرشد المالي الذكي"}
        className="hover-glow"
        style={{
          position: 'fixed', bottom: '2rem', right: isEn ? '2rem' : 'auto', left: isEn ? 'auto' : '2rem',
          width: '60px', height: '60px', borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--md-sys-color-primary), var(--accent-blue))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)', cursor: 'pointer', zIndex: 9999,
          border: '2px solid rgba(255,255,255,0.2)'
        }}
      >
        {isOpen ? <X color="#fff" size={28} /> : <Bot color="#fff" size={30} />}
      </div>

      {/* Chat Window */}
      {isOpen && (
        <div 
          className="glass-panel animate-fade-in-up"
          style={{
            position: 'fixed', bottom: '6rem', right: isEn ? '2rem' : 'auto', left: isEn ? 'auto' : '2rem',
            width: '350px', height: '500px',
            display: 'flex', flexDirection: 'column',
            zIndex: 9998, borderRadius: '24px', overflow: 'hidden',
            boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
            border: '1px solid var(--border)'
          }}
        >
          {/* Header */}
          <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <div style={{ background: 'var(--accent-blue)', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles color="#fff" size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{isEn ? 'Hayat Smart Copilot' : 'مساعد حياة الذكي'}</h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-green)' }}>{isEn ? 'Online' : 'متصل'}</div>
            </div>
          </div>

          {/* Messages */}
          <div className="custom-scroll" style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--bg-primary)' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '80%', padding: '0.8rem 1rem', borderRadius: '16px',
                  background: m.role === 'user' ? 'var(--accent-blue)' : 'var(--bg-input)',
                  color: m.role === 'user' ? '#fff' : 'var(--text-primary)',
                  borderBottomRightRadius: m.role === 'user' ? '4px' : '16px',
                  borderBottomLeftRadius: m.role === 'ai' ? '4px' : '16px',
                  lineHeight: '1.4', fontSize: '0.95rem'
                }}
                  dangerouslySetInnerHTML={{ __html: formatMarkdown(m.text) }}
                />
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.5rem' }}>
            <input 
              type="text" 
              className="input-field" 
              aria-label={isEn ? "Ask the smart financial advisor" : "اسأل المرشد المالي الذكي"}
              placeholder={isEn ? "Ask me anything..." : "اسألني أي شيء..."}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              style={{ borderRadius: '100px', padding: '0.6rem 1rem' }}
            />
            <button 
              onClick={handleSend} aria-label={isEn ? "Send message" : "إرسال رسالة"}
              className="btn btn-primary"
              style={{ background: 'var(--accent-blue)', color: '#fff', padding: '0', width: '42px', height: '42px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
