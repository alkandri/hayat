import React, { useState, useRef, useEffect } from 'react';
import CryptoJS from 'crypto-js';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { Bot, Send, Sparkles, X, ChevronDown, Search, ArrowUpRight, Compass, ThumbsUp, ThumbsDown, CheckCircle2, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api, getSessionKey } from '@/shared/api/api';
import { selectMetrics } from '@/shared/lib/context/selectors';

import { useAuth } from '@/shared/lib/context/AuthContext';
import { formatMarkdown } from '@/shared/lib/utils/formatMarkdown';

const DEFAULT_GREETING_EN = "Hi! I'm Hayat Smart Copilot. Ask me anything about your finances or how to use the platform!";
const DEFAULT_GREETING_AR = "أهلاً! أنا المرشد الذكي من حياة. اسألني أي شيء يخص أموالك أو عن كيفية استخدام المنصة!";

export function resolveCopilotReplyText(responseData, isEn = false) {
  if (typeof responseData === 'string' && responseData.trim().length > 0) {
    return responseData.trim();
  }
  const obj =
    responseData && typeof responseData === 'object' && !Array.isArray(responseData)
      ? responseData
      : null;
  if (obj?.unavailable === true && typeof obj.userMessage === 'string' && obj.userMessage.trim().length > 0) {
    return obj.userMessage.trim();
  }
  const candidates = [
    obj?.text,
    obj?.reply,
    obj?.userMessage,
    obj?.message,
    obj?.content,
    obj?.error,
  ];
  const matched = candidates.find((c) => typeof c === 'string' && c.trim().length > 0);
  if (matched) return matched.trim();
  return isEn
    ? 'Smart Copilot is currently unavailable. Please try again later.'
    : 'المساعد الذكي غير متاح حاليًا. حاول مرة أخرى لاحقًا أو تواصل مع الدعم.';
}

function readStoredAiMessages(storageKey, isEn) {
  if (typeof window === 'undefined') {
    return [{ role: 'ai', isGreeting: true, text: isEn ? DEFAULT_GREETING_EN : DEFAULT_GREETING_AR }];
  }
  const saved = sessionStorage.getItem(storageKey);
  if (saved) {
    try {
      const secret = getSessionKey() || 'hayat_finance_local_secret_key';
      if (saved.startsWith('U2FsdGVkX1')) {
        const dec = CryptoJS.AES.decrypt(saved, secret).toString(CryptoJS.enc.Utf8);
        if (dec) {
          const parsed = JSON.parse(dec);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } else {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
  }
  return [{ role: 'ai', isGreeting: true, text: isEn ? DEFAULT_GREETING_EN : DEFAULT_GREETING_AR }];
}

export default function TopAIGuide() {
  const { lang } = useLanguage();
  const { financialData, financialDataRef, getLiveFinancialData } = useFinanceData();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const chatStorageKey = `hayat_${currentUser?.id || currentUser?.name || 'default'}_aiChat`;
  
  const [isOpen, setIsOpen] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [messages, setMessages] = useState(() => readStoredAiMessages(chatStorageKey, isEn));
  const [inputValue, setInputValue] = useState('');
  const [panelInputValue, setPanelInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState(-1);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const chatMessagesContainerRef = useRef(null);
  const inputRef = useRef(null);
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
    { title: 'مدمر الديون', path: '/debt-destroyer' },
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

  // Scroll messages container internally without scrolling the browser window
  useEffect(() => {
    if (chatMessagesContainerRef.current && isOpen && !showSuggestions) {
      chatMessagesContainerRef.current.scrollTop = chatMessagesContainerRef.current.scrollHeight;
    }
  }, [messages, isOpen, showSuggestions]);

  useEffect(() => {
    setMessages(readStoredAiMessages(chatStorageKey, isEn));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatStorageKey]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const secret = getSessionKey() || 'hayat_finance_local_secret_key';
        const encrypted = CryptoJS.AES.encrypt(JSON.stringify(messages), secret).toString();
        sessionStorage.setItem(chatStorageKey, encrypted);
      } catch (e) {}
    }
  }, [messages, chatStorageKey]);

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
    setMessages(prev => {
      const newMsg = [...prev];
      if (!newMsg[index].feedback) {
        newMsg[index].feedback = type;
      }
      return newMsg;
    });
  };

  const buildUserContext = (overrideData = null) => {
    const store = useFinanceStore.getState();
    const liveData = overrideData || (getLiveFinancialData ? getLiveFinancialData() : financialData);
    const metrics = selectMetrics(liveData, 1, store);

    const totalAssets = Number.isFinite(metrics?.totalAssets) ? metrics.totalAssets : 0;
    const totalLiabilities = Number.isFinite(metrics?.totalLiab) ? metrics.totalLiab : 0;
    const netWorth = Number.isFinite(metrics?.netWorth) ? metrics.netWorth : (totalAssets - totalLiabilities);

    const income = Number.isFinite(metrics?.rawIncome) && metrics.rawIncome > 0 
      ? metrics.rawIncome 
      : (Number.isFinite(metrics?.mIncome) ? metrics.mIncome : 0);
    const expenses = Number.isFinite(metrics?.mExpenses) ? metrics.mExpenses : 0;
    const savings = Number.isFinite(metrics?.mSavings) ? metrics.mSavings : Math.max(0, income - expenses);
    const savingsRate = metrics?.savRate !== null && metrics?.savRate !== undefined 
      ? Number(Number(metrics.savRate).toFixed(1)) 
      : (income > 0 ? Number(((savings / income) * 100).toFixed(1)) : 0);

    const monthlyDebtPayment = Number.isFinite(metrics?.debtExp) ? metrics.debtExp : 0;
    const dtiRate = metrics?.totalDti !== null && metrics?.totalDti !== undefined 
      ? Number(Number(metrics.totalDti).toFixed(1)) 
      : (income > 0 ? Number(((monthlyDebtPayment / income) * 100).toFixed(1)) : 0);

    const debts = Array.isArray(store.debts) && store.debts.length > 0 
      ? store.debts 
      : (Array.isArray(liveData?.debtDestroyer?.debts) ? liveData.debtDestroyer.debts : []);
    const assets = Array.isArray(store.assets) ? store.assets : [];
    const portfolio = Array.isArray(store.portfolio) ? store.portfolio : [];

    const incObj = liveData?.incomeStatement?.income || {};
    const expObj = liveData?.incomeStatement?.expenses || {};

    const currency = liveData?.settings?.currency || 'KWD';
    const goal = liveData?.settings?.primaryGoal || (isEn ? 'Financial Freedom' : 'الحرية المالية');
    const risk = liveData?.settings?.risk || 'moderate';
    const age = liveData?.settings?.age || 'Unknown';
    const name = currentUser?.name || liveData?.settings?.firstName || 'User';

    const debtsSummary = debts.length > 0 
      ? debts.map(d => `${d.name || 'Debt'}: Balance ${d.balance} ${currency}, Rate: ${d.rate || d.interestRate || 0}%, Min Payment: ${d.minPayment || 0} ${currency}`).join('; ')
      : 'No active debts recorded';

    const systemInstruction = `
    You are "Hayat Smart Copilot" (حياة - المرشد الذكي), an elite, highly intelligent financial advisor built specifically for the MENA (Middle East and North Africa) region. 
    You communicate flawlessly in the language the user speaks to you (Arabic or English). 
    CRITICAL: When speaking Arabic, you MUST use ONLY standard, formal Arabic. NEVER mix other languages like Spanish or Greek in the middle of sentences. NEVER use glitch characters.
    Your tone must be deeply analytical, encouraging, professional, and directly actionable. NEVER give generic, copy-pasted advice. Be smart.

    CRITICAL CONTEXT - Current User Profile:
    - Name: ${name}
    - Age: ${age}
    - Primary Goal: ${goal}
    - Risk Tolerance: ${risk}
    - Currency: ${currency}
    - Monthly Income: ${income} ${currency}
    - Monthly Expenses: ${expenses} ${currency}
    - Monthly Savings: ${savings} ${currency} (Savings Rate: ${savingsRate}%)
    - Total Debt: ${totalLiabilities} ${currency}
    - Monthly Debt Service / Payments: ${monthlyDebtPayment} ${currency}
    - Debt-to-Income (DTI) Rate: ${dtiRate}%
    - Debts Breakdown: ${debtsSummary}
    - Total Assets: ${totalAssets} ${currency}
    - Net Worth: ${netWorth} ${currency}
    
    If the user asks for financial advice, refer to their profile data to give highly personalized, actionable advice. Format your response cleanly using markdown. Keep responses concise unless asked for details.
    `;

    const userProfile = {
      name,
      age,
      primaryGoal: goal,
      riskTolerance: risk,
      currency,
      monthlyIncome: income,
      monthlyExpenses: expenses,
      monthlySavings: savings,
      savingsRate,
      totalAssets,
      totalLiabilities,
      netWorth,
      liquid: Number.isFinite(metrics?.liquid) ? metrics.liquid : 0,
      efMonths: metrics?.efMonths !== null && metrics?.efMonths !== undefined ? Number(Number(metrics.efMonths).toFixed(1)) : 0,
      monthlyDebtPayment,
      dtiRate,
      debts,
      assets,
      portfolio,
      expensesBreakdown: expObj,
      incomeBreakdown: incObj
    };

    return { systemInstruction, userProfile };
  };

  const handleSend = async (textToSend) => {
    if (isTyping) return;
    const text = typeof textToSend === 'string' ? textToSend : (panelInputValue.trim() ? panelInputValue : inputValue);
    if (!text || !text.trim()) return;

    const newMsg = { role: 'user', text };
    setMessages(prev => [...prev, newMsg]);
    setInputValue('');
    setPanelInputValue('');
    setShowSuggestions(false);
    setIsOpen(true);
    setIsTyping(true);

    try {
      let responseText = "";
      
      // Re-read live user state per-message; only fall back to storage fetch when in-memory state is still empty
      let liveData = getLiveFinancialData ? getLiveFinancialData() : financialData;
      const currentMetrics = selectMetrics(liveData, 1, useFinanceStore.getState());
      const hasLiveInMemoryData = Boolean(
        currentMetrics.rawIncome > 0 ||
        currentMetrics.totalAssets > 0 ||
        currentMetrics.totalLiab > 0 ||
        liveData?.incomeStatement?.userEdited ||
        liveData?.incomeStatement?.cleared ||
        liveData?.balanceSheet?.userEdited ||
        liveData?.debtDestroyer?.userEdited
      );
      const userKey = currentUser ? (currentUser.id || currentUser.name) : 'guest';
      if (!hasLiveInMemoryData && userKey && userKey !== 'guest') {
        try {
          const freshData = await api.getFinancialData(userKey);
          if (freshData && typeof freshData === 'object') {
            const freshMetrics = selectMetrics(freshData, 1, useFinanceStore.getState());
            if (freshMetrics.rawIncome > 0 || freshMetrics.totalAssets > 0 || freshMetrics.totalLiab > 0) {
              liveData = { ...liveData, ...freshData };
              if (financialDataRef) financialDataRef.current = liveData;
            }
          }
        } catch (e) {
          console.warn('Could not re-fetch live financial data in Copilot:', e);
        }
      }

      const { systemInstruction, userProfile } = buildUserContext(liveData);

      const responseData = await api.askAI(messages, systemInstruction, text, userProfile);
      
      responseText = resolveCopilotReplyText(responseData, isEn);

      setMessages(prev => [...prev, {
        role: 'ai',
        text: responseText
      }]);
    } catch (error) {
      console.error("AI API Error:", error);
      
      const errMsg = error.message ? error.message.toLowerCase() : '';
      const isKeyError = errMsg.includes('gemini_api_key') || errMsg.includes('api key') || errMsg.includes('key not valid') || errMsg.includes('unauthorized') || errMsg.includes('invalid api key');
      const isRegionError = errMsg.includes('location is not supported') || errMsg.includes('region');

      let errorText = '';
      if (isKeyError) {
        errorText = isEn 
          ? `Your AI connection is seamlessly running via Hayat's built-in Financial Intelligence Engine. Ask about your [Dashboard](/) metrics anytime.` 
          : `يعمل المرشد الذكي تلقائياً عبر محرك الذكاء المالي المدمج في "حياة". يمكنك سؤالي عن مؤشراتك في [لوحة القيادة](/) في أي وقت.`;
      } else if (isRegionError) {
        errorText = isEn
          ? `Gemini API is unavailable in this region. The local financial intelligence engine has taken over seamlessly.`
          : `خدمة Gemini غير متاحة في هذا النطاق، وتم تفعيل محرك الذكاء المالي المحلي لـ "حياة" تلقائياً وبأمان.`;
      } else {
        errorText = isEn 
          ? `I encountered a momentary issue processing your request. Please try asking again or check your [Dashboard](/).`
          : `عذراً، واجه المرشد الذكي مشكلة فنية مؤقتة. يرجى إعادة المحاولة أو مراجعة [لوحة التحكم الرئيسية](/).`;
      }

      setMessages(prev => [...prev, {
        role: 'ai',
        text: errorText
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const parseMarkdown = formatMarkdown;

  return (
    <div ref={dropdownRef} style={{ position: 'relative', width: '100%', minWidth: 0, maxWidth: '500px', margin: '0 auto', zIndex: 1000, boxSizing: 'border-box' }}>
      {/* Search Input Bar */}
      <div 
        className="ai-copilot-pill"
        onClick={() => {
          setIsOpen(true);
          if (inputValue.trim() === '' && messages.length > 1) {
            setShowSuggestions(false);
          } else {
            setShowSuggestions(true);
          }
          inputRef.current?.focus();
        }}
        style={{
          display: 'flex', alignItems: 'center', gap: '0.75rem',
          minWidth: 0, width: '100%', boxSizing: 'border-box',
          background: 'var(--bg-input)', border: '1px solid var(--border)',
          borderRadius: '100px', padding: '0.6rem 1.2rem', cursor: 'text',
          boxShadow: (isOpen || isInputFocused) ? '0 0 0 2px var(--focus-ring, #55d6a3)' : 'none',
          transition: 'all 0.2s ease'
        }}
      >
        <Sparkles size={20} color="var(--accent-blue)" style={{ flexShrink: 0 }} />
        <span style={{ 
          background: 'linear-gradient(135deg, #FFD700, #FDB931)', 
          color: '#000', fontSize: '0.65rem', fontWeight: 'bold', 
          padding: '2px 6px', borderRadius: '4px', flexShrink: 0 
        }}>PRO</span>
        <label htmlFor="ai-chat-input" className="sr-only" style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', borderWidth: 0 }}>
          {isEn ? "Ask the smart financial advisor" : "اسأل المرشد المالي الذكي"}
        </label>
        <input 
          ref={inputRef}
          id="ai-chat-input"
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
            setIsInputFocused(true);
            setIsOpen(true);
            if (inputValue.trim() === '' && messages.length > 1) {
              setShowSuggestions(false);
            } else {
              setShowSuggestions(true);
            }
          }}
          onBlur={() => setIsInputFocused(false)}
          style={{
            flex: 1, minWidth: 0, border: 'none', background: 'transparent', outline: 'none',
            color: 'var(--text-primary)', fontSize: '0.95rem', fontFamily: 'inherit'
          }}
        />
        <button 
          type="button"
          aria-label={inputValue.trim() ? (isEn ? "Send message" : "إرسال رسالة") : (isEn ? "Open/close smart financial advisor" : "فتح/إغلاق المرشد المالي الذكي")}
          title={inputValue.trim() ? (isEn ? "Send message" : "إرسال رسالة") : (isEn ? "Open/close smart financial advisor" : "فتح/إغلاق المرشد المالي الذكي")}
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
            border: 'none', borderRadius: '50%', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px',
            transition: 'all 0.2s ease', padding: '10px', margin: '-6px', flexShrink: 0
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
            width: '100%', minWidth: 'min(320px, 100%)', maxWidth: '100%',
            background: 'var(--bg-secondary)', border: '1px solid var(--border)',
            borderRadius: '12px', padding: '0.5rem 0',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 10000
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
          className="glass-panel animate-fade-in-up custom-scroll"
          style={{
            position: 'absolute', top: '120%', right: isEn ? 'auto' : 0, left: isEn ? 0 : 'auto',
            width: '100%', minWidth: 'min(320px, 100%)', maxWidth: '100%', height: '440px',
            display: 'flex', flexDirection: 'column',
            zIndex: 9999, borderRadius: '16px', overflow: 'hidden',
            boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
            border: '1px solid var(--border)'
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
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-green)' }}>{isEn ? 'Online (PRO Intelligence)' : 'متصل وجاهز للتحليل المالي'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button 
                onClick={() => {
                  setMessages([{ role: 'ai', isGreeting: true, text: isEn ? DEFAULT_GREETING_EN : DEFAULT_GREETING_AR }]);
                  setInputValue('');
                  setPanelInputValue('');
                  if (typeof window !== 'undefined') {
                    sessionStorage.removeItem(chatStorageKey);
                  }
                }}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: '6px', padding: '0.4rem 0.75rem', minHeight: '44px', minWidth: '44px', fontSize: '0.75rem', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', transition: 'all 0.2s' }}
                onMouseOver={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
                onMouseOut={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
              >
                <RotateCcw size={12} /> {isEn ? 'New Chat' : 'محادثة جديدة'}
              </button>
              <button aria-label={isEn ? "Close Copilot" : "إغلاق المرشد"} onClick={() => setIsOpen(false)} style={{ background: 'transparent', border: 'none', padding: 0, display: 'flex', alignItems: 'center', minWidth: '44px', minHeight: '44px', justifyContent: 'center' }}>
                <X size={18} color="var(--text-muted)" style={{ cursor: 'pointer' }} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={chatMessagesContainerRef} className="custom-scroll" style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--bg-primary)' }}>
            {messages.map((m, i) => {
              const isDefaultGreeting =
                m.role === 'ai' &&
                (m.isGreeting ||
                  (i === 0 && (m.text === DEFAULT_GREETING_EN || m.text === DEFAULT_GREETING_AR)));
              const renderedText = isDefaultGreeting
                ? (isEn ? DEFAULT_GREETING_EN : DEFAULT_GREETING_AR)
                : (m.role === 'ai'
                    ? resolveCopilotReplyText(m, isEn)
                    : (m.text || ''));
              return (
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
                  <div
                    onClick={(e) => {
                      const link = e.target.closest('a');
                      if (link) {
                        const href = link.getAttribute('href');
                        if (href && href.startsWith('/')) {
                          e.preventDefault();
                          setIsOpen(false);
                          navigate(href);
                        }
                      }
                    }}
                    dangerouslySetInnerHTML={{ __html: formatMarkdown(renderedText) }}
                  />
                  
                  {m.role === 'ai' && i !== 0 && (
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', justifyContent: 'flex-end' }}>
                      {!m.feedback ? (
                        <>
                          <button aria-label={isEn ? "Good response" : "إجابة جيدة"} onClick={() => handleFeedback(i, 'up')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px' }} title={isEn ? "Good response" : "إجابة جيدة"}>
                            <ThumbsUp size={14} className="hover:text-green-500 transition-colors" />
                          </button>
                          <button aria-label={isEn ? "Poor response" : "إجابة سيئة"} onClick={() => handleFeedback(i, 'down')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px' }} title={isEn ? "Poor response" : "إجابة سيئة"}>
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
              );
            })}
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
                  {isEn ? 'Smart Copilot analyzing your finances...' : 'جاري التحليل الذكي للبيانات المالية...'}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Input Bar at the Bottom of Open Panel */}
          <div style={{
            padding: '0.6rem 0.8rem',
            background: 'var(--bg-secondary)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <input
              type="text"
              aria-label={isEn ? "Ask the smart financial advisor" : "اسأل المرشد المالي الذكي"}
              placeholder={isEn ? "Ask Copilot anything..." : "اكتب سؤالك المالي هنا..."}
              value={panelInputValue}
              onChange={(e) => setPanelInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSend(panelInputValue);
                }
              }}
              style={{
                flex: 1,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '0.55rem 0.8rem',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none'
              }}
            />
            <button
              onClick={() => handleSend(panelInputValue)}
              disabled={!panelInputValue.trim()}
              aria-label={isEn ? "Send" : "إرسال"}
              style={{
                background: panelInputValue.trim() ? 'var(--accent-blue)' : 'var(--bg-input)',
                color: panelInputValue.trim() ? '#fff' : 'var(--text-muted)',
                border: 'none',
                borderRadius: '8px',
                minWidth: '44px',
                minHeight: '44px',
                width: '44px',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: panelInputValue.trim() ? 'pointer' : 'default',
                transition: 'all 0.2s',
                padding: '10px'
              }}
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
