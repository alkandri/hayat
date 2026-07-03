import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useFinanceData } from '../../context/FinanceContext';
import { useFinanceStore } from '../../store/financeStore';
import { Bot, Send, Sparkles, X, ChevronDown, Search, ArrowUpRight, Compass, ThumbsUp, ThumbsDown, CheckCircle2, RotateCcw } from 'lucide-react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { useNavigate } from 'react-router-dom';
import { getGeminiKey } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
export default function TopAIGuide() {
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';
  const navigate = useNavigate();
  
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    const saved = sessionStorage.getItem(`hayat_${currentUser?.name || 'default'}_aiChat`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return [
      { role: 'ai', text: isEn ? "Hi! I'm Hayat Smart Copilot. Ask me anything about your finances or how to use the platform!" : "أهلاً! أنا المرشد الذكي من حياة. اسألني أي شيء يخص أموالك أو عن كيفية استخدام المنصة!" }
    ];
  });
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState(-1);
  const [isTyping, setIsTyping] = useState(false);
  const [localApiKey, setLocalApiKey] = useState('');
  const messagesEndRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleStorage = () => {
      const key = localStorage.getItem(getGeminiKey(currentUser?.name));
      if (key) setLocalApiKey(key);
    };
    handleStorage();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [currentUser?.name]);

  const aiSuggestions = isEn ? [
    "How to build an emergency fund?",
    "Best way to pay off debt?",
    "How should I allocate my assets?",
    "What is the 50/30/20 rule?"
  ] : [
    "كيف أبدأ بصندوق الطوارئ؟",
    "ما هي أفضل طريقة لسداد الديون؟",
    "كيف أوزع أصولي وممتلكاتي؟",
    "ما هي قاعدة 50/30/20 للميزانية؟"
  ];

  const sitePages = isEn ? [
    { title: 'Dashboard / Net Worth', path: '/' },
    { title: 'Income & Expenses', path: '/income-statement' },
    { title: 'Balance Sheet (Debts)', path: '/balance-sheet' },
    { title: 'Compound Time Machine', path: '/time-machine' },
    { title: 'Debt Destroyer', path: '/debt-destroyer' },
    { title: 'Decision Lab', path: '/what-if' },
    { title: 'Protection Audit', path: '/protection-audit' },
    { title: 'Portfolio Journal', path: '/portfolio-journal' },
    { title: 'Stock Valuations', path: '/stock-valuations' },
    { title: 'Annual Tracker', path: '/annual-tracker' },
    { title: 'Document Organizer', path: '/doc-organizer' },
  ] : [
    { title: 'لوحة القيادة / صافي الثروة', path: '/' },
    { title: 'بيان الدخل والمصروفات', path: '/income-statement' },
    { title: 'الميزانية العمومية والديون', path: '/balance-sheet' },
    { title: 'المحاكي المالي المستقبلي (التراكم)', path: '/time-machine' },
    { title: 'مدمر الديون (كرة الثلج)', path: '/debt-destroyer' },
    { title: 'مختبر القرارات (المحاكي)', path: '/what-if' },
    { title: 'تدقيق الحماية والأمان', path: '/protection-audit' },
    { title: 'سجل الاستثمارات', path: '/portfolio-journal' },
    { title: 'تقييم الأسهم', path: '/stock-valuations' },
    { title: 'المتتبع السنوي', path: '/annual-tracker' },
    { title: 'منظم المستندات', path: '/doc-organizer' },
  ];

  const filteredAi = inputValue 
    ? aiSuggestions.filter(s => s.toLowerCase().includes(inputValue.toLowerCase())).map(s => ({ type: 'ai', text: s }))
    : aiSuggestions.map(s => ({ type: 'ai', text: s }));

  const filteredPages = inputValue
    ? sitePages.filter(p => p.title.toLowerCase().includes(inputValue.toLowerCase())).map(p => ({ type: 'page', ...p }))
    : [];

  const filteredSuggestions = [...filteredPages, ...filteredAi].slice(0, 8);

  useEffect(() => {
    if (messagesEndRef.current && isOpen && !showSuggestions) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, showSuggestions]);

  useEffect(() => {
    sessionStorage.setItem(`hayat_${currentUser?.name || 'default'}_aiChat`, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFeedback = (index, type) => {
    // In a real implementation, this would send an API request to log the feedback for RLHF (Reinforcement Learning from Human Feedback)
    setMessages(prev => {
      const newMsg = [...prev];
      if (!newMsg[index].feedback) {
        newMsg[index].feedback = type;
      }
      return newMsg;
    });
  };

  const buildUserContext = () => {
    const { netWorth, totalAssets, totalLiabilities: debt } = useFinanceStore.getState();
    const income = financialData?.exercise2?.totalIncome || 0;

    const goal = financialData?.settings?.primaryGoal || (isEn ? 'Financial Freedom' : 'الحرية المالية');
    const risk = financialData?.settings?.risk || 'moderate';
    const savings = financialData?.exercise2?.monthlySavings || 0;
    const savingsRate = income > 0 ? ((savings / income) * 100).toFixed(1) : 0;
    const age = financialData?.settings?.age || 'Unknown';
    const name = financialData?.settings?.firstName || 'User';

    return `
    You are "Hayat Smart Copilot" (حياة - المرشد الذكي), an elite, highly intelligent financial advisor built specifically for the MENA (Middle East and North Africa) region. 
    You communicate flawlessly in the language the user speaks to you (Arabic or English). 
    CRITICAL: When speaking Arabic, you MUST use ONLY standard, formal Arabic. NEVER mix other languages like Spanish or Greek in the middle of sentences. NEVER use glitch characters.
    Your tone must be deeply analytical, encouraging, professional, and directly actionable. NEVER give generic, copy-pasted advice. Be smart.

    CRITICAL CONTEXT - Current User Profile:
    - Name: ${name}
    - Age: ${age}
    - Primary Goal: ${goal}
    - Risk Tolerance: ${risk}
    - Monthly Income: ${income}
    - Monthly Savings: ${savings} (Savings Rate: ${savingsRate}%)
    - Total Debt: ${debt}
    - Net Worth: ${netWorth}
    
    If the user asks for financial advice, refer to their profile data to give highly personalized, actionable advice. Format your response cleanly using markdown. Keep responses concise unless asked for details.
    `;
  };

  const handleSend = async (text = inputValue) => {
    if (!text.trim()) return;

    const newMsg = { role: 'user', text };
    setMessages(prev => [...prev, newMsg]);
    setInputValue('');
    setShowSuggestions(false);
    setIsTyping(true);

    const fallbackKey = localStorage.getItem(getGeminiKey(currentUser?.name));
    const apiKey = localApiKey || financialData?.settings?.aiApiKey || fallbackKey;
    const finalKey = apiKey ? apiKey.trim() : '';

    if (!finalKey) {
      setTimeout(() => {
        setIsTyping(false);
        setMessages(prev => [...prev, {
          role: 'ai',
          text: isEn 
            ? "I am currently disconnected from the Gemini engine. Please add your Gemini API Key in the Settings page to unlock my full potential!"
            : "أنا غير متصل بمحرك جيميناي حالياً. يرجى إضافة مفتاح (Gemini API Key) في صفحة الإعدادات لتفعيل قدراتي الذكية!",
          action: { label: isEn ? "Go to Settings" : "الذهاب للإعدادات", path: '/settings' }
        }]);
      }, 600);
      return;
    }

    try {
      let responseText = "";
      const systemInstruction = buildUserContext();

      if (finalKey.startsWith('gsk_') || finalKey.startsWith('sk-or')) {
        // Groq or OpenRouter
        const isGroq = finalKey.startsWith('gsk_');
        const endpoint = isGroq ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions";
        const modelName = isGroq ? "llama-3.3-70b-versatile" : "google/gemini-1.5-flash";
        
        const openAiMessages = [
          { role: "system", content: systemInstruction },
          ...messages
            .filter(m => !m.text.includes('خطأ') && !m.text.includes('Hi! I') && !m.text.includes('أهلاً! أنا'))
            .map(m => ({
              role: m.role === 'ai' ? 'assistant' : 'user',
              content: m.text
            })),
          { role: "user", content: text }
        ];

        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${finalKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": window.location.href,
            "X-Title": "Hayat Copilot"
          },
          body: JSON.stringify({
            model: modelName,
            temperature: 0.2,
            messages: openAiMessages
          })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || "API Error");
        responseText = data.choices[0].message.content;
        
      } else {
        // Gemini (Default)
        const genAI = new GoogleGenerativeAI(finalKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        // Transform messages to Gemini format and ensure strict alternating user/model roles
        const validHistory = [];
        let expectedRole = 'user';
        for (const msg of messages) {
          const mappedRole = msg.role === 'ai' ? 'model' : 'user';
          if (mappedRole === expectedRole) {
            validHistory.push({ role: mappedRole, parts: [{ text: msg.text }] });
            expectedRole = expectedRole === 'user' ? 'model' : 'user';
          }
        }
        if (validHistory.length > 0 && validHistory[validHistory.length - 1].role === 'user') {
          validHistory.pop();
        }

        const chat = model.startChat({
          history: validHistory,
          generationConfig: { maxOutputTokens: 1000 },
        });

        const prompt = `[SYSTEM INSTRUCTION (Do not reply to this directly, just keep it in mind): ${systemInstruction}]\n\nUser: ${text}`;
        const result = await chat.sendMessage(prompt);
        responseText = result.response.text();
      }

      setMessages(prev => [...prev, {
        role: 'ai',
        text: responseText
      }]);
    } catch (error) {
      console.error("Gemini API Error:", error);
      setMessages(prev => [...prev, {
        role: 'ai',
        text: isEn 
          ? "I'm sorry, I encountered an error while trying to generate a response. Please check your API key or try again later."
          : "عذراً، واجهت خطأ أثناء محاولة توليد الرد. يرجى التحقق من مفتاح الـ API الخاص بك أو المحاولة لاحقاً."
      }]);
    } finally {
      setIsTyping(false);
    }
  };


  return (
    <div ref={dropdownRef} style={{ position: 'relative', width: '100%', maxWidth: '500px', margin: '0 auto' }}>
      {/* Search Input Bar */}
      <div 
        onClick={() => {
          setIsOpen(true);
          if (inputValue.trim() === '' && messages.length > 1) {
            setShowSuggestions(false);
          } else {
            setShowSuggestions(true);
          }
        }}
        style={{
          display: 'flex', alignItems: 'center', gap: '0.75rem',
          background: 'var(--bg-input)', border: '1px solid var(--border)',
          borderRadius: '100px', padding: '0.6rem 1.2rem', cursor: 'text',
          boxShadow: isOpen ? '0 0 0 2px var(--accent-blue)' : 'none',
          transition: 'all 0.2s ease',
          direction: isEn ? 'ltr' : 'rtl'
        }}
      >
        <Sparkles size={20} color="var(--accent-blue)" style={{ flexShrink: 0 }} />
        <span style={{ 
          background: 'linear-gradient(135deg, #FFD700, #FDB931)', 
          color: '#000', fontSize: '0.65rem', fontWeight: 'bold', 
          padding: '2px 6px', borderRadius: '4px', flexShrink: 0 
        }}>PRO</span>
        <input 
          type="text" 
          aria-label={isEn ? "Ask the smart financial advisor" : "اسأل المرشد المالي الذكي"}
          placeholder={isEn ? "Ask Smart Copilot anything..." : "اسأل المرشد الذكي عن أي موضوع مالي..."}
          value={inputValue}
          onChange={e => {
            setInputValue(e.target.value);
            if (e.target.value.trim() === '' && messages.length > 1) {
              setShowSuggestions(false);
            } else {
              setShowSuggestions(true);
            }
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              if (!isOpen) setIsOpen(true);
              handleSend();
            }
          }}
          onFocus={() => {
            setIsOpen(true);
            if (inputValue.trim() === '' && messages.length > 1) {
              setShowSuggestions(false);
            } else {
              setShowSuggestions(true);
            }
          }}
          style={{
            flex: 1, border: 'none', background: 'transparent', outline: 'none',
            color: 'var(--text-primary)', fontSize: '0.95rem', fontFamily: 'inherit'
          }}
        />
        <button 
          aria-label={inputValue.trim() ? (isEn ? "Send message" : "إرسال رسالة") : (isEn ? "Open/close suggestions" : "فتح/إغلاق الاقتراحات")}
          onClick={(e) => {
            e.stopPropagation();
            if (inputValue.trim()) {
              if (!isOpen) setIsOpen(true);
              handleSend();
            } else {
              setIsOpen(!isOpen);
            }
          }}
          style={{ 
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: inputValue.trim() ? 'var(--accent-blue)' : 'transparent',
            color: inputValue.trim() ? '#fff' : 'var(--text-muted)',
            border: 'none', borderRadius: '50%', width: '28px', height: '28px',
            transition: 'all 0.2s ease', padding: 0
          }}
        >
          {inputValue.trim() ? <Send size={14} /> : <ChevronDown size={18} style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)' }} />}
        </button>
      </div>

      {/* Auto Suggestions Dropdown (floating above Chat Window) */}
      {isOpen && showSuggestions && filteredSuggestions.length > 0 && (
        <div 
          className="animate-fade-in-up"
          style={{
            position: 'absolute', top: '120%', right: isEn ? 'auto' : 0, left: isEn ? 0 : 'auto',
            width: '100%', minWidth: '350px',
            background: 'var(--bg-secondary)', border: '1px solid var(--border)',
            borderRadius: '12px', padding: '0.5rem 0',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 10000,
            direction: isEn ? 'ltr' : 'rtl'
          }}
        >
          <div style={{ padding: '0.5rem 1.2rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>
            {isEn ? 'Suggestions:' : 'اقتراحات لك:'}
          </div>
          {filteredSuggestions.map((s, i) => (
            <div 
              key={i}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(-1)}
              onClick={() => {
                if (s.type === 'page') {
                  setInputValue('');
                  setShowSuggestions(false);
                  setIsOpen(false);
                  navigate(s.path);
                } else {
                  setInputValue(s.text);
                  setShowSuggestions(false);
                  handleSend(s.text);
                }
              }}
              style={{
                padding: '0.75rem 1.2rem', cursor: 'pointer',
                color: 'var(--text-primary)', fontSize: '0.9rem',
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                borderBottom: i < filteredSuggestions.length - 1 ? '1px solid var(--border)' : 'none',
                background: hoveredIndex === i ? 'rgba(255,255,255,0.05)' : 'transparent',
                transition: 'background 0.2s'
              }}
            >
              {s.type === 'page' ? <Compass size={14} color="var(--accent-green)" /> : <Search size={14} color="var(--text-muted)" />}
              {s.type === 'page' ? <span style={{ fontWeight: 'bold' }}>{s.title}</span> : <span>{s.text}</span>}
              {s.type === 'page' && <ArrowUpRight size={14} color="var(--text-muted)" style={{ marginLeft: isEn ? 'auto' : '0', marginRight: isEn ? '0' : 'auto' }} />}
            </div>
          ))}
        </div>
      )}

      {/* Dropdown Chat Window */}
      {isOpen && !showSuggestions && (
        <div 
          className="glass-panel animate-fade-in-up"
          style={{
            position: 'absolute', top: '120%', right: isEn ? 'auto' : 0, left: isEn ? 0 : 'auto',
            width: '100%', minWidth: '350px', height: '400px',
            display: 'flex', flexDirection: 'column',
            zIndex: 9999, borderRadius: '16px', overflow: 'hidden',
            boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
            border: '1px solid var(--border)',
            direction: isEn ? 'ltr' : 'rtl'
          }}
        >
          {/* Header */}
          <div style={{ padding: '0.75rem 1rem', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ background: 'var(--accent-blue)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bot color="#fff" size={18} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{isEn ? 'Hayat Smart Copilot' : 'المرشد الذكي'}</h3>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-green)' }}>{isEn ? 'Online' : 'متصل ومستعد للمساعدة'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button 
                onClick={() => {
                  setMessages([{ role: 'ai', text: isEn ? "Hi! I'm Hayat Smart Copilot. Ask me anything about your finances or how to use the platform!" : "أهلاً! أنا المرشد الذكي من حياة. اسألني أي شيء يخص أموالك أو عن كيفية استخدام المنصة!" }]);
                  setInputValue('');
                  sessionStorage.removeItem('hayatAiChat');
                }}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: '6px', padding: '0.3rem 0.6rem', fontSize: '0.75rem', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', transition: 'all 0.2s' }}
                onMouseOver={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
                onMouseOut={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
              >
                <RotateCcw size={12} /> {isEn ? 'New Chat' : 'محادثة جديدة'}
              </button>
              <button aria-label={isEn ? "Close Copilot" : "إغلاق المرشد"} onClick={() => setIsOpen(false)} style={{ background: 'transparent', border: 'none', padding: 0, display: 'flex', alignItems: 'center' }}>
                <X size={18} color="var(--text-muted)" style={{ cursor: 'pointer' }} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="custom-scroll" style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--bg-primary)' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '85%', padding: '0.75rem 1rem', borderRadius: '12px',
                  background: m.role === 'user' ? 'var(--accent-blue)' : 'var(--bg-input)',
                  color: m.role === 'user' ? '#fff' : 'var(--text-primary)',
                  borderBottomRightRadius: m.role === 'user' ? (isEn ? '4px' : '12px') : (isEn ? '12px' : '4px'),
                  borderBottomLeftRadius: m.role === 'user' ? (isEn ? '12px' : '4px') : (isEn ? '4px' : '12px'),
                  lineHeight: '1.5', fontSize: '0.9rem',
                  position: 'relative'
                }}>
                  <div>{m.text}</div>
                  
                  {m.role === 'ai' && i !== 0 && (
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', justifyContent: 'flex-end' }}>
                      {!m.feedback ? (
                        <>
                          <button aria-label={isEn ? "Good response" : "إجابة جيدة"} onClick={() => handleFeedback(i, 'up')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} title={isEn ? "Good response" : "إجابة جيدة"}>
                            <ThumbsUp size={14} className="hover:text-green-500 transition-colors" />
                          </button>
                          <button aria-label={isEn ? "Poor response" : "إجابة سيئة"} onClick={() => handleFeedback(i, 'down')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} title={isEn ? "Poor response" : "إجابة سيئة"}>
                            <ThumbsDown size={14} className="hover:text-red-500 transition-colors" />
                          </button>
                        </>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: m.feedback === 'up' ? 'var(--accent-save)' : 'var(--danger)' }}>
                          <CheckCircle2 size={12} /> {isEn ? 'Feedback sent' : 'تم إرسال التقييم للتعلم'}
                        </div>
                      )}
                    </div>
                  )}

                  {m.action && (
                    <button 
                      onClick={() => {
                        navigate(m.action.path);
                        setIsOpen(false);
                      }}
                      className="btn btn-primary"
                      style={{ marginTop: '0.75rem', fontSize: '0.8rem', padding: '0.4rem 0.8rem', width: '100%', background: 'var(--accent-green)', borderColor: 'var(--accent-green)', display: 'flex', justifyContent: 'center', gap: '0.5rem', alignItems: 'center' }}
                    >
                      {m.action.label} <ArrowUpRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div style={{
                  maxWidth: '85%', padding: '0.75rem 1rem', borderRadius: '12px',
                  background: 'var(--bg-input)', color: 'var(--text-muted)',
                  borderBottomRightRadius: isEn ? '12px' : '4px',
                  borderBottomLeftRadius: isEn ? '4px' : '12px',
                  fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem'
                }}>
                  <div className="typing-dots"><span>.</span><span>.</span><span>.</span></div>
                  {isEn ? 'Smart models analyzing context...' : 'جاري المعالجة الذكية والسريعة باستخدام نماذج تعلم الآلة...'}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>
      )}
    </div>
  );
}
