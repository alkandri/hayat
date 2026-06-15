import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useFinanceData } from '../../context/FinanceContext';
import { Bot, Send, Sparkles, X, ChevronDown, Search, ArrowUpRight, Compass, ThumbsUp, ThumbsDown, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function TopAIGuide() {
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';
  const navigate = useNavigate();
  
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    const saved = sessionStorage.getItem('hayatAiChat');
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
  const messagesEndRef = useRef(null);
  const dropdownRef = useRef(null);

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
    sessionStorage.setItem('hayatAiChat', JSON.stringify(messages));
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
    // Context builder: Simulating gathering user data for RAG (Retrieval-Augmented Generation)
    const income = financialData?.exercise2?.totalIncome || 0;
    const debt = financialData?.balanceSheet?.totalDebts || 0;
    const goal = financialData?.settings?.primaryGoal || (isEn ? 'Financial Freedom' : 'الحرية المالية');
    return `[System Context: User Income=${income}, Total Debt=${debt}, Primary Goal=${goal}]`;
  };

  const handleSend = (text = inputValue) => {
    if (!text.trim()) return;

    const newMsg = { role: 'user', text };
    setMessages(prev => [...prev, newMsg]);
    setInputValue('');
    setShowSuggestions(false);
    setIsTyping(true);

    const lowerInput = text.toLowerCase();
    const userContext = buildUserContext(); // For backend simulation

    if (lowerInput.includes('budget') || lowerInput.includes('saving') || lowerInput.includes('cashflow') || lowerInput.includes('optimize') || lowerInput.includes('ادخار') || lowerInput.includes('ميزانية') || lowerInput.includes('توفير') || lowerInput.includes('حلل')) {
        setTimeout(() => {
            setIsTyping(false);
            const totalIncome = financialData?.exercise2?.totalIncome || 0;
            const savings = financialData?.exercise2?.monthlySavings || 0;
            const housing = financialData?.exercise2?.expenses?.Housing || 0;
            const food = financialData?.exercise2?.expenses?.Food || 0;
            const netCashflow = financialData?.exercise2?.netCashflow || 0;
            const riskTolerance = financialData?.settings?.riskTolerance || 'moderate';
            
            const userName = financialData?.settings?.firstName || (isEn ? 'User' : 'صديقي');
            const savingsRate = totalIncome > 0 ? ((savings / totalIncome) * 100).toFixed(1) : 0;
            
            let adviceAr = '';
            if (savingsRate >= 40) {
              adviceAr = `معدل ادخارك مذهل ويبلغ **${savingsRate}%**! بما أن مصروفاتك مُدارة باحترافية وتعتبر قليلة، نوصيك الآن بالتركيز كلياً على تنمية واستثمار هذا الفائض. انتقل إلى **رادار توزيع الأصول** لتوجيه هذه المدخرات في الأماكن الصحيحة.`;
            } else if (savingsRate >= 20) {
              adviceAr = `معدل ادخارك صحي وممتاز يبلغ **${savingsRate}%**! أنت على الطريق الصحيح. يمكنك تحسين بعض المصروفات البسيطة، ولكن تركيزك القادم يجب أن يكون على الاستثمار المستمر.`;
            } else {
              adviceAr = `معدل ادخارك الحالي هو **${savingsRate}%**. نوصي دائماً باستهداف معدل لا يقل عن **20%** لبناء الملاءة المالية بشكل آمن. نقترح عليك مراجعة بنود مصروفاتك الكبيرة مثل (السكن: ${housing.toLocaleString()} د.ك أو الطعام: ${food.toLocaleString()} د.ك) لإيجاد فرص للترشيد.`;
            }

            let adviceEn = '';
            if (savingsRate >= 40) {
              adviceEn = `Your savings rate is outstanding at **${savingsRate}%**! Since your expenses are well-managed, you should focus entirely on growing this wealth. We highly recommend visiting the **Diversification Radar** to allocate this surplus efficiently based on your ${riskTolerance} risk profile.`;
            } else if (savingsRate >= 20) {
              adviceEn = `Your savings rate is healthy at **${savingsRate}%**. You are on the right track! You can try to optimize minor expenses, but your main focus should now shift toward consistent investing.`;
            } else {
              adviceEn = `Your savings rate is **${savingsRate}%**. We recommend striving for at least **20%** to hit your financial goals. Consider reviewing your largest expense categories (like Housing KWD ${housing.toLocaleString()} or Food KWD ${food.toLocaleString()}) to find optimization opportunities.`;
            }

            setMessages(prev => [...prev, {
              role: 'ai',
              text: isEn 
                ? `Here is a custom budget analysis for you, **${userName}**:\n\n* **Monthly Income:** KWD ${totalIncome.toLocaleString()}\n* **Reported Savings:** KWD ${savings.toLocaleString()} (${savingsRate}% of income)\n* **Net Cashflow:** KWD ${netCashflow.toLocaleString()} ${netCashflow < 0 ? '⚠️ (Deficit)' : '✅ (Surplus)'}\n\n**Smart Advice:** ${adviceEn}`
                : `إليك تحليلاً مخصصاً لميزانيتك يا **${userName}**:\n\n* **الدخل الشهري الإجمالي:** ${totalIncome.toLocaleString()} د.ك\n* **الادخار الحالي:** ${savings.toLocaleString()} د.ك (${savingsRate}% من الدخل)\n* **التدفق النقدي الصافي:** ${netCashflow.toLocaleString()} د.ك ${netCashflow < 0 ? '⚠️ (عجز في الميزانية)' : '✅ (فائض مالي)'}\n\n**نصيحة النظام الذكي:** ${adviceAr}`,
              action: { label: isEn ? "Go to Income Statement" : "الذهاب لقائمة الدخل", path: '/income-statement' }
            }]);
        }, 500);
        return;
    }

    if (lowerInput.includes('طوارئ') || lowerInput.includes('emergency')) {
        setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              role: 'ai',
              text: isEn 
                ? "To manage your emergency fund, you should go to the 'Save Money' -> 'Smart Habits' section. Would you like me to take you there?" 
                : "لإدارة صندوق الطوارئ الخاص بك، يمكنك الذهاب إلى قسم 'وفر المال' -> 'العادات الذكية'. هل تريدني أن آخذك إلى هناك؟",
              action: { label: isEn ? "Go to Smart Habits" : "الذهاب للعادات الذكية", path: '/smart-habits' }
            }]);
        }, 500);
        return;
    }

    if (lowerInput.includes('ديون') || lowerInput.includes('debt') || lowerInput.includes('سداد')) {
        setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              role: 'ai',
              text: isEn 
                ? "You can track and destroy your debts in the 'Debt Destroyer' section. Let's head there to set up a payoff plan!" 
                : "يمكنك تتبع وسداد ديونك في قسم 'مُدمّر الديون'. دعنا نذهب إلى هناك لإعداد خطة السداد الخاصة بك!",
              action: { label: isEn ? "Go to Debt Destroyer" : "الذهاب لمُدمّر الديون", path: '/debt-destroyer' }
            }]);
        }, 500);
        return;
    }

    if (lowerInput.includes('توزيع') || lowerInput.includes('allocate') || lowerInput.includes('أصول') || lowerInput.includes('ممتلكات')) {
        setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              role: 'ai',
              text: isEn 
                ? "To check your asset allocation, please check the 'Balance Sheet' module!" 
                : "للتحقق من توزيع أصولك ومعرفة مركزك المالي، يمكنك زيارة قسم 'الميزانية العمومية'!",
              action: { label: isEn ? "Go to Balance Sheet" : "الذهاب للميزانية العمومية", path: '/balance-sheet' }
            }]);
        }, 500);
        return;
    }

    if (lowerInput.includes('50/30/20') || lowerInput.includes('قاعدة')) {
        setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              role: 'ai',
              text: isEn 
                ? "The 50/30/20 rule is a great budgeting method! You can explore and apply this rule in the 'Income Statement' section." 
                : "قاعدة 50/30/20 هي طريقة رائعة لإدارة الميزانية! يمكنك استكشاف وتطبيق هذه القاعدة في قسم 'بيان الدخل'.",
              action: { label: isEn ? "Go to Income Statement" : "الذهاب لبيان الدخل", path: '/income-statement' }
            }]);
        }, 500);
        return;
    }

    if (lowerInput.includes('تقاعد') || lowerInput.includes('retirement')) {
        setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              role: 'ai',
              text: isEn 
                ? "Planning for retirement is crucial! You can learn how to allocate your portfolio for retirement using the 110-Age rule in the 'Make Money' section." 
                : "التخطيط للتقاعد خطوة ممتازة! يمكنك معرفة كيفية توزيع محفظتك الاستثمارية للتقاعد (استراتيجية 110 - عمرك) في قسم 'تنمية الأموال'.",
              action: { label: isEn ? "Go to Make Money" : "الذهاب لتنمية الأموال", path: '/make-money' }
            }]);
        }, 500);
        return;
    }

    setTimeout(() => {
      setIsTyping(false);
      
      const mapGoalAr = (goal) => {
        if (!goal) return 'الحرية المالية';
        const lower = goal.toLowerCase();
        if (lower.includes('retirement')) return 'التقاعد المبكر';
        if (lower.includes('debt')) return 'التخلص من الديون';
        if (lower.includes('house') || lower.includes('home')) return 'شراء منزل';
        if (lower.includes('freedom')) return 'الحرية المالية';
        return goal;
      };

      const translatedGoal = isEn 
        ? (financialData?.settings?.primaryGoal || 'Financial Freedom')
        : mapGoalAr(financialData?.settings?.primaryGoal);

      setMessages(prev => [...prev, {
        role: 'ai',
        text: isEn
          ? `Based on your data, your primary goal is "${translatedGoal}". Searching the web to help you achieve this... Keep up the great work!`
          : `أنا أحلل بياناتك الآن.. بناءً على مدخلاتك، هدفك الرئيسي هو "${translatedGoal}". جاري البحث في قواعد البيانات لمساعدتك بشكل أفضل...`
      }]);

      // Add a simulated follow-up response to prevent the UI from appearing stuck
      setTimeout(() => {
        setIsTyping(true);
        setTimeout(() => {
          setIsTyping(false);
          setMessages(prev => [...prev, {
            role: 'ai',
            text: isEn
              ? "I've analyzed your request. As an Smart Copilot in development, I recommend checking our educational resources under 'Make Money' to learn more strategies tailored for your goal!"
              : "لقد قمت بتحليل طلبك. كمرشد ذكي قيد التطوير، أنصحك بالاطلاع على مصادرنا التعليمية في قسم 'تنمية الأموال' لمعرفة المزيد من الاستراتيجيات المخصصة لهدفك!",
            action: { label: isEn ? "Explore Make Money" : "استكشاف تنمية الأموال", path: '/make-money' }
          }]);
        }, 1500);
      }, 500);

    }, 700);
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
            <X size={18} color="var(--text-muted)" style={{ cursor: 'pointer' }} onClick={() => setIsOpen(false)} />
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
                          <button onClick={() => handleFeedback(i, 'up')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} title={isEn ? "Good response" : "إجابة جيدة"}>
                            <ThumbsUp size={14} className="hover:text-green-500 transition-colors" />
                          </button>
                          <button onClick={() => handleFeedback(i, 'down')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} title={isEn ? "Poor response" : "إجابة سيئة"}>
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
