import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { api } from '@/shared/api/api';
import { 
  MessageSquare, Send, Mail, Phone, Calendar, Sparkles, 
  Check, Copy, Clock, ShieldCheck, Compass, HelpCircle, 
  ArrowRight, ArrowLeft, AlertTriangle, User
} from 'lucide-react';
import { formatMarkdown } from '@/shared/lib/utils/formatMarkdown';
import { useFinanceStore } from '@/shared/store/financeStore';
import { selectMetrics } from '@/shared/lib/context/selectors';

export default function ContactCenter() {
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const { lang } = useLanguage();
  const { financialData, getLiveFinancialData } = useFinanceData();
  const { addToast } = useToast();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';

  // Support Form State
  const [formData, setFormData] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    category: 'general',
    message: ''
  });
  const [formError, setFormError] = useState('');
  const [bookingError, setBookingError] = useState('');

  const [prevUser, setPrevUser] = useState(currentUser);
  if (currentUser !== prevUser) {
    setPrevUser(currentUser);
    if (currentUser) {
      setFormData(prev => ({
        ...prev,
        name: currentUser.name,
        email: currentUser.email || prev.email
      }));
    }
  }

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [lastTicketId, setLastTicketId] = useState('');

  // Smart Chat Assistant State
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState(() => [
    {
      sender: 'ai',
      text: isEn 
        ? `Hello ${currentUser?.name || 'there'}! I am Hayat's Smart Financial Copilot. I can analyze your financial numbers, draft professional support tickets, or guide you to relevant tools. What would you like to discuss today?`
        : `مرحباً بك يا ${currentUser?.name || 'صديقي'}! أنا مساعد حياة الذكي للاستشارات والدعم الفني. يمكنني تحليل مؤشراتك المالية، صياغة التذاكر باحترافية، أو إرشادك للأداة المناسبة. ما الذي ترغب بمناقشته اليوم؟`,
      timestamp: new Date()
    }
  ]);

  const [prevChatLang, setPrevChatLang] = useState(lang);
  const [prevChatUser, setPrevChatUser] = useState(currentUser);

  if (lang !== prevChatLang || currentUser !== prevChatUser) {
    setPrevChatLang(lang);
    setPrevChatUser(currentUser);
    setChatMessages([
      {
        sender: 'ai',
        text: isEn 
          ? `Hello ${currentUser?.name || 'there'}! I am Hayat's Smart Financial Copilot. I can analyze your financial numbers, draft professional support tickets, or guide you to relevant tools. What would you like to discuss today?`
          : `مرحباً بك يا ${currentUser?.name || 'صديقي'}! أنا مساعد حياة الذكي للاستشارات والدعم الفني. يمكنني تحليل مؤشراتك المالية، صياغة التذاكر باحترافية، أو إرشادك للأداة المناسبة. ما الذي ترغب بمناقشته اليوم؟`,
        timestamp: new Date()
      }
    ]);
  }

  const [isAiTyping, setIsAiTyping] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const chatContainerRef = useRef(null);

  // Booking Modal State
  const [showBooking, setShowBooking] = useState(false);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);

  // Real-time keyword suggestion widget for Support Form message field
  const formAiSuggestion = useMemo(() => {
    const text = formData.message.toLowerCase();
    if (text.length < 10) {
      return null;
    }

    if (text.includes('ميزانية') || text.includes('مصاريف') || text.includes('دخل') || text.includes('budget') || text.includes('expense') || text.includes('income')) {
      return {
        title: isEn ? 'Recommended Tool: Income Statement' : 'الأداة الموصى بها: قائمة الدخل والمصروفات',
        desc: isEn 
          ? 'Track and optimize your cashflow directly in the Income Statement module.'
          : 'تتبع تفاصيل تدفقك النقدي بدقة في صفحة "قائمة الدخل والمصروفات".',
        linkText: isEn ? 'Go to Income Statement' : 'انتقل لقائمة الدخل',
        path: '/income-statement'
      };
    }
    if (text.includes('استثمار') || text.includes('سهم') || text.includes('صناديق') || text.includes('invest') || text.includes('stock') || text.includes('portfolio') || text.includes('reit')) {
      return {
        title: isEn ? 'Recommended Tool: Diversification Radar' : 'الأداة الموصى بها: رادار توزيع الأصول',
        desc: isEn 
          ? 'Check out our Asset Diversification Radar to see if your portfolio matches your risk profile.'
          : 'نوصيك بزيارة "رادار توزيع الأصول" لمطابقة محفظتك مع مستوى المخاطرة الخاص بك.',
        linkText: isEn ? 'Go to Diversification' : 'انتقل لرادار التوزيع',
        path: '/diversification'
      };
    }
    if (text.includes('قرض') || text.includes('ديون') || text.includes('debt') || text.includes('loan') || text.includes('credit')) {
      return {
        title: isEn ? 'Recommended Tool: Debt Destroyer' : 'الأداة الموصى بها: مُدمّر الديون',
        desc: isEn 
          ? 'Use our Debt Destroyer tool to simulate the best repayment strategies (Snowball vs. Avalanche).'
          : 'ستساعدك أداة "مدمر الديون" على حساب خطة السداد الأمثل (طريقة كرة الثلج أو الانهيار الجليدي).',
        linkText: isEn ? 'Go to Debt Destroyer' : 'انتقل لمدمر الديون',
        path: '/debt-destroyer'
      };
    }
    return null;
  }, [formData.message, isEn]);

  // Autoscroll chat container
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages, isAiTyping]);

  // Smart responses generator using financialData context
  const generateAiResponse = (messageText) => {
    const text = messageText.toLowerCase();
    const userName = currentUser?.name || (isEn ? 'Valued Member' : 'عضو حياة الموقر');
    
    // Financial data analytics using single source of truth
    const liveData = getLiveFinancialData ? getLiveFinancialData() : financialData;
    const store = useFinanceStore.getState();
    const metrics = selectMetrics(liveData, 1, store);

    const inc = liveData?.incomeStatement?.income || {};
    const custom = liveData?.incomeStatement?.custom || {};
    const cSum = (sec) => custom[sec]?.reduce((s, i) => s + (Number(i.value) || 0), 0) || 0;
    
    const totalIncome = Number.isFinite(metrics?.rawIncome) && metrics.rawIncome > 0
      ? metrics.rawIncome
      : ((Object.values(inc).reduce((s, v) => s + (Number(v) || 0), 0) + cSum('incJob') + cSum('incOther')) || Number(liveData?.exercise3?.totalIncome) || 0);
    
    const expArgs = liveData?.incomeStatement?.expenses || {};
    const housing = (Number(expArgs.rent) || 0) + (Number(expArgs.mortgage) || 0) + (Number(expArgs.utilities) || 0) + (Number(expArgs.cable) || 0) + (Number(expArgs.homeIns) || 0) + (Number(expArgs.propTax) || 0) + (Number(expArgs.homeMaint) || 0) + (Number(expArgs.furniture) || 0) + cSum('expHousing');
    const food = (Number(expArgs.groceries) || 0) + (Number(expArgs.dining) || 0) + (Number(expArgs.coffee) || 0) + (Number(expArgs.otherFood) || 0) + cSum('expFood');
    
    const totalExpenses = Number.isFinite(metrics?.mExpenses) && metrics.mExpenses > 0
      ? metrics.mExpenses
      : ((Object.values(expArgs).reduce((s, v) => s + (Number(v) || 0), 0) + ['expTaxes', 'expHousing', 'expCar', 'expFood', 'expOther'].reduce((s, k) => s + cSum(k), 0)) || Number(liveData?.exercise3?.totalExpenses) || 0);
    
    const netCashflow = totalIncome - totalExpenses;
    const savings = Number.isFinite(metrics?.mSavings) ? metrics.mSavings : (netCashflow > 0 ? netCashflow : 0);
    const savingsRate = metrics?.savRate !== null && metrics?.savRate !== undefined
      ? Number(Number(metrics.savRate).toFixed(1))
      : (totalIncome > 0 ? Number(((savings / totalIncome) * 100).toFixed(1)) : 0);
    
    const totalAssets = Number.isFinite(metrics?.totalAssets) ? metrics.totalAssets : Object.values(liveData?.balanceSheet?.assets || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const totalLiabilities = Number.isFinite(metrics?.totalLiab) ? metrics.totalLiab : Object.values(liveData?.balanceSheet?.liabilities || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const netWorth = Number.isFinite(metrics?.netWorth) ? metrics.netWorth : (totalAssets - totalLiabilities);
    
    const primaryGoal = liveData?.settings?.primaryGoal || 'retirement';
    const riskTolerance = liveData?.settings?.riskTolerance || 'medium';

    if (isEn) {
      if (text.includes('budget') || text.includes('saving') || text.includes('cashflow') || text.includes('optimize') || text.includes('ادخار') || text.includes('ميزانية') || text.includes('توفير')) {
        const savingsRate = totalIncome > 0 ? ((savings / totalIncome) * 100).toFixed(1) : 0;
        let adviceEn = '';
        if (savingsRate >= 40) {
          adviceEn = `Your savings rate is outstanding at **${savingsRate}%**! Since your expenses are well-managed, you should focus entirely on growing this wealth. We highly recommend visiting the **Diversification Radar** to allocate this surplus efficiently based on your ${riskTolerance} risk profile.`;
        } else if (savingsRate >= 20) {
          adviceEn = `Your savings rate is healthy at **${savingsRate}%**. You are on the right track! You can try to optimize minor expenses, but your main focus should now shift toward consistent investing.`;
        } else {
          adviceEn = `Your savings rate is **${savingsRate}%**. We recommend striving for at least **20%** to hit your financial goals. Consider reviewing your largest expense categories (like Housing KWD ${housing.toLocaleString()} or Food KWD ${food.toLocaleString()}) to find optimization opportunities. You can use the **Income Statement** screen to adjust these numbers.`;
        }
        
        return {
          text: `Here is a custom budget analysis for you, **${userName}**:\n\n` +
                `* **Monthly Income:** KWD ${totalIncome.toLocaleString()}\n` +
                `* **Reported Savings:** KWD ${savings.toLocaleString()} (${savingsRate}% of income)\n` +
                `* **Net Cashflow:** KWD ${netCashflow.toLocaleString()} ${netCashflow < 0 ? '⚠️ (Deficit)' : '✅ (Surplus)'}\n\n` +
                `**Smart Advice:** ${adviceEn}`,
          action: { type: 'apply_draft', category: 'budgeting', prompt: `Optimize my budget of KWD ${totalIncome} with current savings of KWD ${savings}.` }
        };
      }
      
      if (text.includes('debt') || text.includes('loan') || text.includes('credit') || text.includes('دين') || text.includes('قرض')) {
        const debtToAsset = totalAssets > 0 ? ((totalLiabilities / totalAssets) * 100).toFixed(1) : 0;
        return {
          text: `I analyzed your outstanding liabilities, **${userName}**:\n\n` +
                `* **Total Liabilities:** KWD ${totalLiabilities.toLocaleString()}\n` +
                `* **Total Assets:** KWD ${totalAssets.toLocaleString()}\n` +
                `* **Debt-to-Asset Ratio:** ${debtToAsset}%\n\n` +
                `**Smart Advice:** Your debt-to-asset ratio is **${debtToAsset}%**. A ratio below **35%** is generally considered healthy. ` +
                `If your liabilities are high, we recommend visiting our **Debt Destroyer** module where you can compare the **Snowball method** (paying smallest debts first for psychological wins) vs. **Avalanche method** (paying highest interest rate first to save money).`,
          action: { type: 'apply_draft', category: 'debt', prompt: `Formulate a debt payoff plan for KWD ${totalLiabilities} in liabilities.` }
        };
      }

      if (text.includes('invest') || text.includes('portfolio') || text.includes('stock') || text.includes('استثمار') || text.includes('أسهم')) {
        return {
          text: `Based on your profile, **${userName}**:\n\n` +
                `* **Net Worth:** KWD ${netWorth.toLocaleString()}\n` +
                `* **Risk Tolerance:** ${riskTolerance.toUpperCase()}\n` +
                `* **Primary Financial Goal:** ${primaryGoal.toUpperCase()}\n\n` +
                `**Smart Advice:** For a **${riskTolerance}** risk tolerance, a diversified portfolio is key. Check out the **Diversification Radar** on your sidebar. It will map your stocks, REITs, cash, and real estate assets to verify if they match your ideal target allocation.`,
          action: { type: 'apply_draft', category: 'investments', prompt: `Create an investment allocation for a ${riskTolerance} risk profile.` }
        };
      }

      // Default fallback in English
      return {
        text: `Thank you for your message, **${userName}**. I've processed your query. Since this requires direct assistance from our management, I've drafted a professional support request for you.\n\n` +
              `* **Topic:** General Inquiry\n` +
              `* **Draft Content:** "${messageText}"\n\n` +
              `Would you like to auto-fill this into the support ticket form below so we can submit it to our team?`,
        action: { type: 'apply_draft', category: 'general', prompt: messageText }
      };
    } else {
      // Arabic responses
      if (text.includes('budget') || text.includes('saving') || text.includes('cashflow') || text.includes('optimize') || text.includes('ادخار') || text.includes('ميزانية') || text.includes('توفير')) {
        const savingsRate = totalIncome > 0 ? ((savings / totalIncome) * 100).toFixed(1) : 0;
        let adviceAr = '';
        if (savingsRate >= 40) {
          adviceAr = `معدل ادخارك مذهل ويبلغ **${savingsRate}%**! بما أن مصروفاتك مُدارة باحترافية وتعتبر قليلة، نوصيك الآن بالتركيز كلياً على تنمية واستثمار هذا الفائض. انتقل إلى **رادار توزيع الأصول** لتوجيه هذه المدخرات في الأماكن الصحيحة.`;
        } else if (savingsRate >= 20) {
          adviceAr = `معدل ادخارك صحي وممتاز يبلغ **${savingsRate}%**! أنت على الطريق الصحيح. يمكنك تحسين بعض المصروفات البسيطة، ولكن تركيزك القادم يجب أن يكون على الاستثمار المستمر.`;
        } else {
          adviceAr = `معدل ادخارك الحالي هو **${savingsRate}%**. نوصي دائماً باستهداف معدل لا يقل عن **20%** لبناء الملاءة المالية بشكل آمن. نقترح عليك مراجعة بنود مصروفاتك الكبيرة مثل (السكن: ${housing.toLocaleString()} د.ك أو الطعام: ${food.toLocaleString()} د.ك) لإيجاد فرص للترشيد.`;
        }

        return {
          text: `إليك تحليلاً مخصصاً لميزانيتك يا **${userName}**:\n\n` +
                `* **الدخل الشهري الإجمالي:** ${totalIncome.toLocaleString()} د.ك\n` +
                `* **الادخار الحالي:** ${savings.toLocaleString()} د.ك (${savingsRate}% من الدخل)\n` +
                `* **التدفق النقدي الصافي:** ${netCashflow.toLocaleString()} د.ك ${netCashflow < 0 ? '⚠️ (عجز في الميزانية)' : '✅ (فائض مالي)'}\n\n` +
                `**نصيحة النظام الذكي:** ${adviceAr}`,
          action: { type: 'apply_draft', category: 'budgeting', prompt: `تحسين ميزانيتي البالغة ${totalIncome} د.ك مع ادخار حالي يبلغ ${savings} د.ك.` }
        };
      }
      
      if (text.includes('debt') || text.includes('loan') || text.includes('credit') || text.includes('دين') || text.includes('قرض') || text.includes('التزامات')) {
        const debtToAsset = totalAssets > 0 ? ((totalLiabilities / totalAssets) * 100).toFixed(1) : 0;
        return {
          text: `لقد قمت بتحليل التزاماتك المالية الحالية يا **${userName}**:\n\n` +
                `* **إجمالي الديون/الالتزامات:** ${totalLiabilities.toLocaleString()} د.ك\n` +
                `* **إجمالي الأصول:** ${totalAssets.toLocaleString()} د.ك\n` +
                `* **نسبة الدين إلى الأصول:** ${debtToAsset}%\n\n` +
                `**نصيحة النظام الذكي:** نسبة الدين للأصول لديك هي **${debtToAsset}%**. تعتبر النسبة آمنة إذا كانت أقل من **35%**. ` +
                `إذا كانت الالتزامات مرتفعة، ننصحك بالانتقال فوراً لصفحة **مُدمّر الديون**، حيث يمكنك محاكاة أفضل طرق السداد: **كرة الثلج** (التركيز على أصغر الديون أولاً لدافع معنوي) أو **الانهيار الجليدي** (التركيز على الديون ذات الفائدة الأعلى لتوفير المال).`,
          action: { type: 'apply_draft', category: 'debt', prompt: `خطتي لسداد الالتزامات البالغة ${totalLiabilities} د.ك.` }
        };
      }

      if (text.includes('invest') || text.includes('portfolio') || text.includes('stock') || text.includes('استثمار') || text.includes('أسهم') || text.includes('محفظة')) {
        return {
          text: `تحليل ملفك الاستثماري يا **${userName}**:\n\n` +
                `* **صافي الثروة الحالي:** ${netWorth.toLocaleString()} د.ك\n` +
                `* **مستوى تحمل المخاطر:** ${riskTolerance === 'high' ? 'مرتفع' : riskTolerance === 'low' ? 'منخفض' : 'متوسط'}\n` +
                `* **الهدف المالي الرئيسي:** ${primaryGoal === 'retirement' ? 'التقاعد المبكر' : 'الحرية المالية'}\n\n` +
                `**نصيحة النظام الذكي:** لتحقيق نمو متوازن يناسب تحمل مخاطر **${riskTolerance === 'high' ? 'مرتفع' : riskTolerance === 'low' ? 'منخفض' : 'متوسط'}**، فإن التوزيع المتنوع للأصول هو سر النجاح. نقترح زيارة **رادار توزيع الأصول** في القائمة الجانبية للتأكد من مواءمة محفظتك الفعلية مع الأهداف الاستراتيجية.`,
          action: { type: 'apply_draft', category: 'investments', prompt: `صياغة توزيع استثماري مخصص لمستوى مخاطرة ${riskTolerance}.` }
        };
      }

      // Default fallback in Arabic
      return {
        text: `شكراً لتواصلك يا **${userName}**. لقد قمت بتحليل استفسارك، وبما أن هذا الأمر يتطلب تواصلاً مباشراً مع الإدارة، فقد قمت بصياغة تذكرة دعم احترافية لك:\n\n` +
              `* **الموضوع:** استفسار عام\n` +
              `* **محتوى الرسالة الصياغية:** "${messageText}"\n\n` +
              `هل تود تعبئة هذه الصياغة تلقائياً في نموذج تذكرة الدعم بالأسفل لإرسالها لفريقنا؟`,
        action: { type: 'apply_draft', category: 'general', prompt: messageText }
      };
    }
  };

  const handleSendChatMessage = (text) => {
    if (!text || !text.trim()) {
      addToast(isEn ? 'Please enter a message before sending' : 'يرجى كتابة رسالتك قبل الإرسال', 'info');
      return;
    }

    // Add User Message
    const userMsg = { sender: 'user', text, timestamp: new Date() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsAiTyping(true);

    // Smart thinking delay
    setTimeout(() => {
      const response = generateAiResponse(text);
      const aiMsg = { 
        sender: 'ai', 
        text: response.text, 
        timestamp: new Date(),
        action: response.action
      };
      setChatMessages(prev => [...prev, aiMsg]);
      setIsAiTyping(false);
    }, 1200);
  };

  const handleDraftTicket = (pText, category = 'general') => {
    setIsDrafting(true);
    setTimeout(() => {
      const userName = currentUser?.name || 'Hamad';
      const monthlyIncome = financialData?.incomeStatement?.income?.salary || 0;
      const primaryGoal = financialData?.settings?.primaryGoal || 'retirement';
      
      let generatedText = '';
      if (isEn) {
        generatedText = `Dear Hayat Finance Support Team,
        
My name is ${userName}, and I am writing to seek advice regarding my financial setup. 
I am currently analyzing my monthly cashflow (my salary is KWD ${monthlyIncome}) and my primary objective is to optimize my wealth trajectory for ${primaryGoal}.

Specifically, I am facing the following challenge:
"${pText}"

I would appreciate it if you could review my data or connect me with a certified financial advisor to address this.

Kind regards,
${userName}`;
      } else {
        generatedText = `السادة فريق دعم منصة حياة المالية المحترمين،

السلام عليكم ورحمة الله وبركاته،
أنا المشترك ${userName}، وأود الحصول على استشارة بخصوص وضعي المالي المسجل في المنصة.
أقوم حالياً بتحليل تدفقاتي المالية (الراتب الأساسي الحالي: ${monthlyIncome} د.ك) وهدفي الرئيسي هو تحقيق الاستقرار المالي من أجل "${primaryGoal === 'retirement' ? 'التقاعد المبكر' : 'الحرية المالية'}".

أواجه حالياً العقبة/الاستفسار التالي:
"${pText}"

أرجو منكم مراجعة حسابي أو توجيهي للتواصل مع مستشار مالي معتمد لمناقشة هذا الأمر بالتفصيل.

وتقبلوا فائق الاحترام والتقدير،
${userName}`;
      }

      setFormData(prev => ({
        ...prev,
        category: category,
        message: generatedText
      }));
      setIsDrafting(false);
      addToast(isEn ? 'Smart successfully drafted the ticket and filled the form!' : 'قام النظام الذكي بصياغة التذكرة وتعبئة النموذج!', 'success');
      
      // Smooth scroll to form
      const element = document.getElementById('support-form-container');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }, 800);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      const msg = isEn ? 'All fields are required.' : 'جميع الحقول مطلوبة.';
      setFormError(msg);
      addToast(msg, 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      const msg = isEn ? 'Please enter a valid email address.' : 'يرجى إدخال بريد إلكتروني صحيح.';
      setFormError(msg);
      addToast(msg, 'error');
      return;
    }
    setFormError('');

    setIsSubmitting(true);
    api
      .submitSupportTicket({
        name: formData.name.trim(),
        email: formData.email.trim(),
        message: formData.message.trim(),
        category: formData.category
      })
      .then((result) => {
        setLastTicketId(result.id);
        setSubmitSuccess(true);
        addToast(isEn ? `Ticket ${result.id} sent to our support team.` : `تم إرسال التذكرة ${result.id} إلى فريق الدعم.`, 'success');
      })
      .catch((err) => {
        setSubmitSuccess(false);
        setFormError(err.message);
        addToast(err.message, 'error');
      })
      .finally(() => setIsSubmitting(false));
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (!bookingDate || !bookingTime) {
      const msg = isEn ? 'Please select a date and time.' : 'يرجى اختيار التاريخ والوقت.';
      setBookingError(msg);
      addToast(msg, 'error');
      return;
    }
    setBookingError('');

    try {
      const existing = JSON.parse(localStorage.getItem('hayat_consultation_bookings') || '[]');
      existing.unshift({
        id: `BKG-${Math.floor(100000 + Math.random() * 900000)}`,
        user: currentUser?.name || formData.name || 'Guest',
        date: bookingDate,
        time: bookingTime,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem('hayat_consultation_bookings', JSON.stringify(existing.slice(0, 50)));
    } catch (err) {}
    setBookingSuccess(true);
    addToast(isEn ? 'Consultation booked successfully!' : 'تم حجز الجلسة الاستشارية بنجاح!', 'success');
    setTimeout(() => {
      setShowBooking(false);
      setBookingSuccess(false);
    }, 2500);
  };

  const copyToClipboard = async (text, label) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      addToast(isEn ? `${label} copied to clipboard!` : `تم نسخ ${label} إلى الحافظة!`, 'success');
    } catch (err) {
      addToast(isEn ? `Could not copy ${label}` : `تعذر نسخ ${label}`, 'error');
    }
  };

  const chatSuggestions = isEn ? [
    { label: '📊 Analyze my Budget', value: 'Analyze my budget and suggest savings improvements' },
    { label: '💰 Check Debt Status', value: 'I want to review my debt payoff options' },
    { label: '📈 Optimize Portfolio', value: 'Check if my investment portfolio fits my risk profile' }
  ] : [
    { label: '📊 تحليل الميزانية والادخار', value: 'أريد تحليل ميزانيتي والحصول على نصائح لزيادة الادخار' },
    { label: '💰 مراجعة خطة الديون', value: 'أحتاج لمراجعة ديوني وطريقة سدادها الأمثل' },
    { label: '📈 تحسين توزيع استثماراتي', value: 'هل توزيع استثماراتي الحالي يناسب مستوى المخاطرة الخاص بي؟' }
  ];

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1050px', margin: '0 auto', paddingBottom: '4rem' }}>
      
      {/* Styles Injection */}
      <style>{`
        .contact-hero-banner {
          padding: 1.5rem 2rem;
          margin-bottom: 1.5rem;
          text-align: center;
          background: linear-gradient(135deg, rgba(85, 214, 163, 0.05) 0%, var(--bg-card) 100%);
          border: 1px solid rgba(85, 214, 163, 0.15);
          position: relative;
          overflow: hidden;
          border-radius: 24px;
          box-shadow: var(--md-sys-elevation-1);
        }
        :root[data-theme='light'] .contact-hero-banner {
          background: linear-gradient(135deg, rgba(0, 108, 76, 0.03) 0%, var(--bg-card) 100%);
          border: 1px solid rgba(0, 108, 76, 0.1);
          box-shadow: 0 8px 24px rgba(103, 80, 164, 0.03);
        }
        .ai-chat-container {
          display: flex;
          flex-direction: column;
          height: 520px;
          border-radius: 24px;
          border: 1px solid rgba(135, 94, 244, 0.15);
          background: linear-gradient(135deg, rgba(85, 214, 163, 0.05) 0%, var(--bg-card) 60%, rgba(135, 94, 244, 0.04) 100%);
          overflow: hidden;
          box-shadow: var(--md-sys-elevation-1);
          transition: var(--transition-smooth);
        }
        :root[data-theme='light'] .ai-chat-container {
          border: 1px solid rgba(103, 80, 164, 0.15);
          background: linear-gradient(135deg, rgba(0, 108, 76, 0.03) 0%, var(--bg-card) 60%, rgba(103, 80, 164, 0.03) 100%);
          box-shadow: 0 10px 30px rgba(103, 80, 164, 0.04);
        }
        .ai-chat-header {
          padding: 1rem 1.5rem;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: var(--bg-hover);
        }
        .ai-chat-messages {
          flex: 1;
          padding: 1.25rem;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          background: transparent;
        }
        .ai-chat-suggestions {
          padding: 0.5rem 1rem;
          border-top: 1px solid var(--border);
          display: flex;
          gap: 0.5rem;
          overflow-x: auto;
          background: rgba(0, 0, 0, 0.02);
        }
        :root[data-theme='light'] .ai-chat-suggestions {
          background: rgba(255, 255, 255, 0.35);
        }
        .ai-chat-input-container {
          padding: 0.75rem 1rem;
          border-top: 1px solid var(--border);
          display: flex;
          gap: 0.75rem;
          background: var(--bg-panel);
        }
        .ai-chat-input {
          flex: 1;
          background: var(--bg-primary);
          border: 1px solid var(--border);
          color: var(--text-primary);
          padding: 0.6rem 1.2rem;
          border-radius: 24px;
          outline: none;
          font-size: 0.9rem;
          transition: var(--transition-smooth);
        }
        .ai-chat-input:focus {
          border-color: var(--md-sys-color-primary);
          box-shadow: 0 0 0 1px var(--md-sys-color-primary);
        }
        .chat-bubble-user {
          background: linear-gradient(135deg, var(--md-sys-color-primary) 0%, #10b981 100%);
          color: var(--md-sys-color-on-primary);
          border-radius: 18px 18px 2px 18px;
          padding: 0.85rem 1.25rem;
          max-width: 85%;
          align-self: flex-end;
          font-size: 0.95rem;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.15);
          position: relative;
          animation: bubbleSlideIn 0.3s ease forwards;
        }
        .chat-bubble-ai {
          background: var(--md-sys-color-surface-container-high);
          border: 1px solid var(--border);
          color: var(--text-primary);
          border-radius: 18px 18px 18px 2px;
          padding: 0.85rem 1.25rem;
          max-width: 85%;
          align-self: flex-start;
          font-size: 0.95rem;
          box-shadow: var(--md-sys-elevation-1);
          position: relative;
          animation: bubbleSlideIn 0.3s ease forwards;
        }
        .suggestion-chip {
          background: var(--bg-hover);
          border: 1px solid var(--border);
          color: var(--text-secondary);
          padding: 0.5rem 1rem;
          border-radius: 20px;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
        }
        .suggestion-chip:hover {
          background: rgba(85, 214, 163, 0.1);
          border-color: var(--md-sys-color-primary);
          color: var(--md-sys-color-primary);
          transform: translateY(-1px);
        }
        @keyframes bubbleSlideIn {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .typing-dot {
          width: 8px;
          height: 8px;
          background: var(--text-muted);
          border-radius: 50%;
          display: inline-block;
          animation: typingBounce 1.4s infinite ease-in-out both;
        }
        .typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .typing-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes typingBounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
        .glowing-card-whatsapp:hover {
          box-shadow: 0 0 15px rgba(37, 211, 102, 0.25) !important;
          border-color: #25D366 !important;
          transform: translateY(-2px);
        }
        .glowing-card-email:hover {
          box-shadow: 0 0 15px rgba(59, 130, 246, 0.25) !important;
          border-color: #3b82f6 !important;
          transform: translateY(-2px);
        }
        .glowing-card-phone:hover {
          box-shadow: 0 0 15px rgba(225, 29, 72, 0.25) !important;
          border-color: #e11d48 !important;
          transform: translateY(-2px);
        }
        .glowing-card-booking:hover {
          box-shadow: 0 0 15px rgba(212, 163, 89, 0.25) !important;
          border-color: var(--accent-gold) !important;
          transform: translateY(-2px);
        }
      `}</style>

      {/* Back Button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <button 
          onClick={() => navigate('/')} 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem', 
            background: 'transparent', 
            border: 'none', 
            color: 'var(--text-secondary)', 
            cursor: 'pointer', 
            fontSize: '0.95rem',
            fontWeight: '600'
          }}
        >
          <ArrowLeft size={18} style={{ transform: isEn ? 'none' : 'rotate(180deg)' }} />
          {isEn ? 'Back to Dashboard' : 'العودة للوحة التحكم'}
        </button>
      </div>

      {/* Hero Banner Section */}
      <div className="contact-hero-banner">
        <div style={{
          position: 'absolute', top: '-50px', right: '-50px', width: '200px', height: '200px',
          background: 'radial-gradient(circle, rgba(85, 214, 163, 0.1) 0%, transparent 70%)', filter: 'blur(30px)'
        }} />
        
        <div style={{ display: 'inline-flex', padding: '0.6rem', background: 'var(--md-sys-color-primary-container)', borderRadius: '16px', color: 'var(--md-sys-color-on-primary-container)', marginBottom: '0.75rem' }}>
          <MessageSquare size={28} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
          {isEn ? 'Contact & Smart Support Center' : 'مركز التواصل والدعم الذكي'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', maxWidth: '650px', margin: '0 auto', lineHeight: '1.6' }}>
          {isEn 
            ? 'Have a financial query or platform issue? Talk to our Smart Co-Pilot, view real-time data insights, or connect with our certified advisors instantly.' 
            : 'هل لديك استفسار مالي أو تواجه مشكلة؟ تحدث مع مساعدنا الذكي للبيانات والتحليلات، أو تواصل مباشرة مع فريق الدعم ومستشارينا الماليين.'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'start' }} className="contact-grid-layout">
        
        {/* LEFT COLUMN: SUPPORT TICKET FORM */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div id="support-form-container" className="glass-panel" style={{ padding: '2rem' }}>
            <h2 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Send size={20} color="var(--md-sys-color-primary)" />
              {isEn ? 'Send a Support Ticket' : 'إرسال تذكرة دعم مباشرة'}
            </h2>

            {submitSuccess ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                <div style={{ display: 'inline-flex', padding: '1rem', background: 'rgba(85, 214, 163, 0.1)', borderRadius: '50%', color: 'var(--md-sys-color-primary)', marginBottom: '1.5rem' }}>
                  <ShieldCheck size={50} />
                </div>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                  {isEn ? 'Ticket Submitted Successfully!' : 'تم إرسال تذكرتك بنجاح!'} {lastTicketId ? `(#${lastTicketId})` : ''}
                </h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  {isEn 
                    ? 'Our support agents will review your ticket and reply to your registered email address within 24 hours.' 
                    : 'سيقوم فريق الدعم لدينا بمراجعة طلبك والرد عليك عبر بريدك الإلكتروني المسجل في غضون 24 ساعة.'}
                </p>
                <button onClick={() => { setSubmitSuccess(false); setFormData(p => ({ ...p, message: '' })); }} className="btn btn-secondary" style={{ width: '100%', borderRadius: '12px' }}>
                  {isEn ? 'Send Another Message' : 'إرسال رسالة أخرى'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {formError && (
                  <div
                    role="alert"
                    style={{
                      color: 'var(--danger)',
                      fontSize: '0.85rem',
                      padding: '0.65rem 0.9rem',
                      background: 'rgba(244, 63, 94, 0.1)',
                      borderRadius: '10px',
                      border: '1px solid rgba(244, 63, 94, 0.25)',
                    }}
                  >
                    {formError}
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label htmlFor="support-name" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                      {isEn ? 'Your Name' : 'اسمك الكريم'}
                    </label>
                    <input 
                      type="text" 
                      name="name"
                      autoComplete="name"
                      className="input-field" 
                      id="support-name"
                      aria-label={isEn ? 'Your Name' : 'اسمك الكريم'}
                      value={formData.name}
                      onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                      required
                      style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--border)' }}
                    />
                  </div>
                  <div>
                    <label htmlFor="support-email" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                      {isEn ? 'Email Address' : 'البريد الإلكتروني'}
                    </label>
                    <input 
                      type="email" 
                      name="email"
                      autoComplete="email"
                      className="input-field" 
                      id="support-email"
                      aria-label={isEn ? 'Email Address' : 'البريد الإلكتروني'}
                      value={formData.email}
                      onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                      required
                      style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--border)' }}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="support-category" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                    {isEn ? 'Topic Category' : 'تصنيف الاستفسار'}
                  </label>
                  <select 
                    name="category"
                    className="input-field" 
                    id="support-category"
                    aria-label={isEn ? 'Topic Category' : 'تصنيف الاستفسار'}
                    value={formData.category} 
                    onChange={(e) => setFormData(p => ({ ...p, category: e.target.value }))}
                    style={{ width: '100%', background: 'var(--bg-panel)', color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '0.75rem', borderRadius: '12px' }}
                  >
                    <option value="general">{isEn ? 'General Inquiry / Support' : 'استفسار عام / دعم فني'}</option>
                    <option value="budgeting">{isEn ? 'Budgeting & Salary Planning' : 'الميزانية وتخطيط الرواتب'}</option>
                    <option value="investments">{isEn ? 'Investments & Portfolio Advice' : 'الاستثمار والمحفظة المالية'}</option>
                    <option value="debt">{isEn ? 'Debt Destroyer / Loans' : 'إدارة الديون والالتزامات'}</option>
                    <option value="pro">{isEn ? 'Pro Subscription & Partnership' : 'اشتراكات المحترفين والشراكات'}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="support-message" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                    {isEn ? 'How can we help you?' : 'اكتب رسالتك أو استفسارك هنا'}
                  </label>
                  <textarea 
                    name="message"
                    className="input-field" 
                    rows="6"
                    placeholder={isEn ? "Describe your question or issue in detail..." : "اكتب تفاصيل سؤالك أو المشكلة التي تواجهها هنا..."}
                    id="support-message"
                    aria-label={isEn ? 'How can we help you?' : 'اكتب رسالتك أو استفسارك هنا'}
                    value={formData.message}
                    onChange={(e) => setFormData(p => ({ ...p, message: e.target.value }))}
                    required
                    style={{ width: '100%', resize: 'vertical', lineHeight: '1.6', borderRadius: '12px', border: '1px solid var(--border)' }}
                  />
                </div>

                {/* Form Smart Suggestions Widget */}
                {formAiSuggestion && (
                  <div className="animate-fade-in-up" style={{ 
                    padding: '1.25rem', 
                    background: 'rgba(85, 214, 163, 0.08)', 
                    border: '1px solid rgba(85, 214, 163, 0.25)', 
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--md-sys-color-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Sparkles size={16} />
                      {formAiSuggestion.title}
                    </span>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                      {formAiSuggestion.desc}
                    </p>
                    <button 
                      type="button" 
                      onClick={() => navigate(formAiSuggestion.path)}
                      style={{ 
                        background: 'transparent', border: 'none', color: 'var(--accent-gold)', 
                        fontSize: '0.85rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', 
                        gap: '4px', cursor: 'pointer', padding: 0, marginTop: '0.25rem',
                        alignSelf: isEn ? 'flex-end' : 'flex-start'
                      }}
                    >
                      {formAiSuggestion.linkText}
                      <ArrowRight size={14} style={{ transform: isEn ? 'none' : 'rotate(180deg)' }} />
                    </button>
                  </div>
                )}

                <button 
                  type="submit" 
                  disabled={isSubmitting} 
                  className="btn btn-primary" 
                  style={{ width: '100%', padding: '0.85rem', background: 'linear-gradient(90deg, #006c4c 0%, #10b981 100%)', border: 'none', color: '#fff', fontSize: '1.05rem', fontWeight: 'bold', borderRadius: '12px' }}
                >
                  {isSubmitting ? (isEn ? 'Sending Ticket...' : 'جاري الإرسال...') : (isEn ? 'Submit Ticket' : 'إرسال تذكرة الدعم')}
                </button>
              </form>
            )}
          </div>

          {/* Operating hours */}
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(255,255,255,0.01)' }}>
            <div style={{ color: 'var(--accent-gold)' }}><Clock size={36} /></div>
            <div>
              <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                {isEn ? 'Operating Hours & Response Times' : 'أوقات العمل وسرعة الاستجابة'}
              </h4>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.4 }}>
                {isEn 
                  ? 'Our team operates Sun-Thu 8:00 AM to 5:00 PM (AST). Smart assistance and ticket submission is available 24/7.'
                  : 'يعمل فريقنا من الأحد للخميس، 8:00 صباحاً وحتى 5:00 مساءً. النظام الذكي واستقبال التذاكر متاح 24/7.'}
              </p>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: INTERACTIVE Smart CHAT COPILOT & CHANNELS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Smart Chat Co-Pilot Interface */}
          <div className="ai-chat-container">
            {/* Chat Header */}
            <div className="ai-chat-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '50%', background: 'var(--md-sys-color-primary-container)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--md-sys-color-on-primary-container)'
                }}>
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    {isEn ? "Hayat Financial Co-Pilot" : "مساعد حياة المالي الذكي"}
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--md-sys-color-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--md-sys-color-primary)', display: 'inline-block' }}></span>
                    {isEn ? "Online & Ready" : "متصل وجاهز للتحليل"}
                  </span>
                </div>
              </div>
            </div>

            {/* Chat Messages Frame */}
            <div ref={chatContainerRef} className="ai-chat-messages custom-scroll">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={msg.sender === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}>
                  <div 
                    style={{ lineHeight: '1.6' }}
                    onClick={(e) => {
                      const link = e.target.closest('a');
                      if (link) {
                        const href = link.getAttribute('href');
                        if (href && href.startsWith('/')) {
                          e.preventDefault();
                          navigate(href);
                        }
                      }
                    }}
                    dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.text) }}
                  />
                  
                  {/* Embedded Action trigger if response contains autofill metadata */}
                  {msg.action && msg.action.type === 'apply_draft' && (
                    <div style={{ marginTop: '0.85rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                      <button 
                        onClick={() => handleDraftTicket(msg.action.prompt, msg.action.category)}
                        disabled={isDrafting}
                        className="btn"
                        style={{
                          padding: '0.4rem 0.8rem',
                          background: 'var(--bg-hover)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-primary)',
                          fontSize: '0.8rem',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        <Sparkles size={12} />
                        {isDrafting 
                          ? (isEn ? 'Drafting Form...' : 'جاري التعبئة...') 
                          : (isEn ? 'Autofill Support Ticket' : 'تعبئة تذكرة الدعم تلقائياً')}
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {isAiTyping && (
                <div className="chat-bubble-ai" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '0.8rem 1rem' }}>
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                </div>
              )}
            </div>

            {/* Quick Suggestions scroll */}
            <div className="ai-chat-suggestions custom-scroll">
              {chatSuggestions.map((sug, i) => (
                <button
                  key={i}
                  className="suggestion-chip"
                  onClick={() => handleSendChatMessage(sug.value)}
                >
                  {sug.label}
                </button>
              ))}
            </div>

            {/* Chat input box */}
            <div className="ai-chat-input-container">
              <input 
                type="text"
                aria-label={isEn ? "Ask Financial Co-Pilot" : "اسأل المساعد المالي الذكي"}
                placeholder={isEn ? "Ask me about budget, saving, debt, or assets..." : "اسألني عن الميزانية، الادخار، الديون، أو الأصول..."}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSendChatMessage(chatInput);
                  }
                }}
                className="ai-chat-input"
              />
              <button 
                type="button"
                aria-label={isEn ? "Send message" : "إرسال الرسالة"}
                onClick={() => handleSendChatMessage(chatInput)}
                style={{
                  width: '40px', height: '40px', background: 'var(--md-sys-color-primary)',
                  color: 'var(--md-sys-color-on-primary)', border: 'none', borderRadius: '12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                }}
              >
                <Send size={16} />
              </button>
            </div>
          </div>

          {/* DYNAMIC SUPPORT CHANNELS GRID */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            
            {/* WhatsApp */}
            <a 
              href="https://wa.me/96512345678" 
              target="_blank" 
              rel="noopener noreferrer" 
              style={{ textDecoration: 'none' }}
            >
              <div className="glass-panel glowing-card-whatsapp interactive-card" style={{ 
                padding: '1.25rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                transition: '0.2s',
                borderLeft: isEn ? '4px solid #25D366' : '1px solid var(--border)',
                borderRight: isEn ? '1px solid var(--border)' : '4px solid #25D366'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '40px', height: '40px', background: 'rgba(37, 211, 102, 0.15)', color: '#25D366', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                      {isEn ? 'WhatsApp Support Hotline' : 'محادثة فورية عبر واتساب'}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {isEn ? 'Chat with support agent in minutes' : 'تواصل مع الدعم الفني بشكل فوري ومباشر'}
                    </p>
                  </div>
                </div>
                <div style={{ color: 'var(--text-muted)' }}><ArrowRight size={18} style={{ transform: isEn ? 'none' : 'rotate(180deg)' }} /></div>
              </div>
            </a>

            {/* Support Email */}
            <div 
              onClick={() => copyToClipboard('support@hayatfinance.com', isEn ? 'Email address' : 'البريد الإلكتروني')}
              className="glass-panel glowing-card-email interactive-card" 
              style={{ 
                padding: '1.25rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                cursor: 'pointer',
                borderLeft: isEn ? '4px solid #3b82f6' : '1px solid var(--border)',
                borderRight: isEn ? '1px solid var(--border)' : '4px solid #3b82f6'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '40px', height: '40px', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Mail size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                    {isEn ? 'Official Support Email' : 'البريد الإلكتروني الرسمي'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    support@hayatfinance.com — <a href="mailto:support@hayatfinance.com" onClick={(e) => e.stopPropagation()} style={{ color: '#3b82f6', fontWeight: 'bold', textDecoration: 'none' }}>{isEn ? 'Send Email' : 'إرسال بريد'}</a>
                  </p>
                </div>
              </div>
                <div style={{ color: 'var(--text-muted)' }}><Copy size={16} /></div>
            </div>

            {/* Hotline telephone */}
            <div 
              onClick={() => copyToClipboard('+965 2200 4400', isEn ? 'Phone number' : 'رقم الهاتف')}
              className="glass-panel glowing-card-phone interactive-card" 
              style={{ 
                padding: '1.25rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                cursor: 'pointer',
                borderLeft: isEn ? '4px solid #e11d48' : '1px solid var(--border)',
                borderRight: isEn ? '1px solid var(--border)' : '4px solid #e11d48'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '40px', height: '40px', background: 'rgba(225, 29, 72, 0.15)', color: '#e11d48', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Phone size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                    {isEn ? 'Call Hotline Center' : 'مركز الاتصال الهاتفي'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    +965 2200 4400 (KWD) — <a href="tel:+96522004400" onClick={(e) => e.stopPropagation()} style={{ color: '#e11d48', fontWeight: 'bold', textDecoration: 'none' }}>{isEn ? 'Call Now' : 'اتصال مباشر'}</a>
                  </p>
                </div>
              </div>
                <div style={{ color: 'var(--text-muted)' }}><Copy size={16} /></div>
            </div>

            {/* 1:1 Consultation */}
            <div 
              onClick={() => setShowBooking(true)}
              className="glass-panel glowing-card-booking interactive-card" 
              style={{ 
                padding: '1.25rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                cursor: 'pointer',
                borderLeft: isEn ? '4px solid var(--accent-gold)' : '1px solid var(--border)',
                borderRight: isEn ? '1px solid var(--border)' : '4px solid var(--accent-gold)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '40px', height: '40px', background: 'rgba(212, 163, 89, 0.15)', color: 'var(--accent-gold)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Calendar size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                    {isEn ? 'Book 1:1 Consultation' : 'حجز جلسة استشارية 1:1'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {isEn ? 'Schedule a free 15-minute call with an expert' : 'احجز مكالمة مجانية مدتها 15 دقيقة مع مستشار'}
                  </p>
                </div>
              </div>
              <div style={{ color: 'var(--text-muted)' }}><ArrowRight size={18} style={{ transform: isEn ? 'none' : 'rotate(180deg)' }} /></div>
            </div>

          </div>

        </div>

      </div>

      {/* BOOKING MODAL */}
      {showBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Book a Free 15-Min Consultation' : 'حجز استشارة مالية مجانية (15 دقيقة)'}
          style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999,
            backdropFilter: 'blur(4px)'
          }}
        >
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2.5rem', maxWidth: '450px', width: '90%', position: 'relative' }}>
            <button 
              type="button"
              aria-label={isEn ? 'Close modal' : 'إغلاق النافذة'}
              onClick={() => { setShowBooking(false); setBookingError(''); }} 
              style={{ position: 'absolute', top: '15px', right: isEn ? '15px' : 'auto', left: isEn ? 'auto' : '15px', background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.5rem', cursor: 'pointer' }}
            >
              ×
            </button>

            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'inline-flex', padding: '0.75rem', background: 'rgba(212, 163, 89, 0.1)', borderRadius: '50%', color: 'var(--accent-gold)', marginBottom: '1rem' }}>
                <Calendar size={32} />
              </div>
              <h3 style={{ color: 'var(--text-primary)', margin: 0 }}>
                {isEn ? 'Book a Free 15-Min Consultation' : 'حجز استشارة مالية مجانية (15 دقيقة)'}
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem', lineHeight: 1.4 }}>
                {isEn 
                  ? 'Connect with our certified financial advisors to optimize your budget and savings strategies.' 
                  : 'تحدث هاتفياً مع مستشار مالي معتمد لمناقشة أهدافك المالية ومراجعة ميزانيتك.'}
              </p>
            </div>

            {bookingSuccess ? (
              <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--accent-green)' }}>
                <div style={{ marginBottom: '1rem' }}><ShieldCheck size={48} /></div>
                <h4>{isEn ? 'Booking Request Sent!' : 'تم إرسال طلب الحجز!'}</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5 }}>
                  {isEn 
                    ? `We received your request for ${bookingDate} at ${bookingTime}. We will reply to you by email to secure the time.` 
                    : `تلقينا طلبك لتاريخ ${bookingDate} الساعة ${bookingTime}. سوف نقوم بالرد عليك بالبريد الإلكتروني لضمان وتأكيد الوقت.`}
                </p>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {bookingError && (
                  <div
                    role="alert"
                    style={{
                      color: 'var(--danger)',
                      fontSize: '0.85rem',
                      padding: '0.65rem 0.9rem',
                      background: 'rgba(244, 63, 94, 0.1)',
                      borderRadius: '10px',
                      border: '1px solid rgba(244, 63, 94, 0.25)',
                    }}
                  >
                    {bookingError}
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                    {isEn ? 'Select Date' : 'اختر التاريخ'}
                  </label>
                  <input 
                    type="date" 
                    required
                    className="input-field" 
                    min={new Date().toISOString().split('T')[0]}
                    id="booking-date"
                    aria-label={isEn ? 'Select Date' : 'اختر التاريخ'}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    style={{ width: '100%', background: 'var(--bg-panel)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '12px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                    <span>{isEn ? 'Select Time Slot' : 'اختر التوقيت'}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-blue)', fontWeight: 'bold' }}>{isEn ? '(Weekends Available)' : '(متاح أيام العطل والويكند)'}</span>
                  </label>
                  <select 
                    required
                    className="input-field" 
                    id="booking-time"
                    aria-label={isEn ? 'Select Time Slot' : 'اختر التوقيت'}
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    style={{ width: '100%', background: 'var(--bg-panel)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '12px', padding: '0.75rem' }}
                  >
                    <option value="">{isEn ? '-- Select Time --' : '-- اختر ساعة اللقاء --'}</option>
                    <option value="09:00 AM">09:00 AM (AST - UTC+3)</option>
                    <option value="11:00 AM">11:00 AM (AST - UTC+3)</option>
                    <option value="01:30 PM">01:30 PM (AST - UTC+3)</option>
                    <option value="03:00 PM">03:00 PM (AST - UTC+3)</option>
                    <option value="04:30 PM">04:30 PM (AST - UTC+3)</option>
                  </select>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>
                    {isEn ? 'Timezone: Arabian Standard Time (AST) - UTC+3 (Makkah/Kuwait Time)' : 'المنطقة الزمنية: توقيت مكة المكرمة/الكويت القياسي العربي (AST - UTC+3)'}
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ width: '100%', padding: '0.75rem', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)', color: 'var(--text-on-gold)', fontWeight: 'bold', borderRadius: '12px' }}
                >
                  {isEn ? 'Confirm Booking' : 'تأكيد موعد الجلسة'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
