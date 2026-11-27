import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useTheme } from '@/shared/lib/context/ThemeContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { 
  ResponsiveContainer, RadarChart, PolarGrid, 
  PolarAngleAxis, PolarRadiusAxis, Radar 
} from 'recharts';
import { 
  Wallet, TrendingUp, Shield, Calendar, Award, 
  ChevronLeft, ChevronRight, RefreshCw, ArrowLeft, ArrowRight,
  ClipboardList, CheckCircle, BookOpen, FileText, ShieldCheck,
  GraduationCap, Target, Flame, ChevronRight as ChevronRightIcon,
  Timer, Pause, Play, Square, AlertTriangle
} from 'lucide-react';

const QUESTIONS_CONFIG = [
  { id: 'q1', category: 'budgeting', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q2', category: 'budgeting', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q3', category: 'budgeting', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q4', category: 'budgeting', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q5', category: 'budgeting', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q6', category: 'protection', maxPoints: 10, correctAnswer: 'a3' },
  { id: 'q7', category: 'protection', maxPoints: 10, correctAnswer: 'a3' },
  { id: 'q8', category: 'protection', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q9', category: 'protection', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q10', category: 'protection', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q11', category: 'investing', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q12', category: 'investing', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q13', category: 'investing', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q14', category: 'investing', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q15', category: 'investing', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q16', category: 'future', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q17', category: 'future', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q18', category: 'future', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q19', category: 'future', maxPoints: 10, correctAnswer: 'a2' },
  { id: 'q20', category: 'future', maxPoints: 10, correctAnswer: 'a2' },
];

export default function SelfAssessment() {
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const { lang, t } = useLanguage();
  const { financialData, updateFinancialData } = useFinanceData();
  const { theme } = useTheme();
  const { addToast } = useToast();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';

  // Read saved self-assessment from local/simulate-cloud context
  const savedAssessment = financialData?.selfAssessment || null;

  // Views: 'intro' | 'quiz' | 'results'
  const [view, setView] = useState('intro');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // e.g. { q1: 'a2', q2: 'a3' }
  const [isCurrentSubmitted, setIsCurrentSubmitted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showConfirmEnd, setShowConfirmEnd] = useState(false);
  const [timer, setTimer] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(1);
  const [showReview, setShowReview] = useState(false);
  const [userName, setUserName] = useState('');
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const certificateRef = useRef(null);
  const [localResults, setLocalResults] = useState(null);
  const [finishError, setFinishError] = useState(null);
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    if (financialData?.settings?.firstName) {
      setUserName(financialData.settings.firstName);
    }
  }, [financialData]);

  // Helper helper to save session to local storage
  const saveSessionToStorage = useCallback((index, answersMap, elapsedSecs, submittedFlag, attempts) => {
    localStorage.setItem(`hayat_${currentUser?.id || currentUser?.name || 'default'}_self_assessment_session`, JSON.stringify({
      currentQuestionIndex: index,
      answers: answersMap,
      elapsedTime: elapsedSecs,
      isCurrentSubmitted: submittedFlag,
      attemptsCount: attempts
    }));
  }, [currentUser?.id, currentUser?.name]);

  // Initialize view if already completed or session cached
  useEffect(() => {
    const cachedSession = localStorage.getItem(`hayat_${currentUser?.id || currentUser?.name || 'default'}_self_assessment_session`) || (currentUser?.name ? localStorage.getItem(`hayat_${currentUser.name}_self_assessment_session`) : null);
    if (cachedSession) {
      try {
        const session = JSON.parse(cachedSession);
        setView('quiz');
        setCurrentQuestionIndex(session.currentQuestionIndex || 0);
        const loadedAnswers = session.answers || {};
        setAnswers(loadedAnswers);
        answersRef.current = loadedAnswers;
        setTimer(session.elapsedTime || 0);
        setIsCurrentSubmitted(session.isCurrentSubmitted || false);
        setAttemptsCount(session.attemptsCount || 1);
        return;
      } catch (e) {
        console.error("Error parsing self-assessment session:", e);
      }
    }

    if (savedAssessment) {
      setView('results');
      const savedResponses = savedAssessment.responses || {};
      setAnswers(savedResponses);
      answersRef.current = savedResponses;
      setAttemptsCount(savedAssessment.attemptsCount || 1);
      setTimer(savedAssessment.elapsedTime || 0);
    } else {
      setView('intro');
      setAttemptsCount(1);
    }
  }, [savedAssessment, currentUser?.id, currentUser?.name]);

  // Keep a robust ref for answers and timer state to avoid stale closures and race conditions
  const answersRef = useRef(answers);
  const isResultsViewRef = useRef(false);
  const stateRef = useRef();
  // Only update stateRef properties without overwriting the entire object,
  // to avoid losing synchronous mutations made by handleSelectOption during render phases.
  useEffect(() => {
    if (!stateRef.current) {
      stateRef.current = {};
    }
    stateRef.current.currentQuestionIndex = currentQuestionIndex;
    stateRef.current.answers = answers;
    stateRef.current.isCurrentSubmitted = isCurrentSubmitted;
    stateRef.current.attemptsCount = attemptsCount;
    isResultsViewRef.current = view === 'results';
  }, [currentQuestionIndex, answers, isCurrentSubmitted, attemptsCount, view]);

  // Live Global Stopwatch
  useEffect(() => {
    if (view !== 'quiz' || isPaused || showConfirmEnd) return;

    const interval = setInterval(() => {
      if (isResultsViewRef.current) return;
      setTimer((prev) => {
        if (isResultsViewRef.current) return prev;
        const nextTime = prev + 1;
        const state = stateRef.current;
        saveSessionToStorage(
          state.currentQuestionIndex,
          state.answers,
          nextTime,
          state.isCurrentSubmitted,
          state.attemptsCount
        );
        return nextTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [view, isPaused, showConfirmEnd, saveSessionToStorage]);

  // Format time in MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Start Assessment
  const handleStartAssessment = () => {
    const startingAttempts = savedAssessment?.attemptsCount || 1;
    isResultsViewRef.current = false;
    setLocalResults(null);
    setFinishError(null);
    setAnswers({});
    answersRef.current = {};
    setCurrentQuestionIndex(0);
    setTimer(0);
    setIsCurrentSubmitted(false);
    setIsPaused(false);
    setShowConfirmEnd(false);
    setAttemptsCount(startingAttempts);
    setView('quiz');
    saveSessionToStorage(0, {}, 0, false, startingAttempts);
  };

  const handleSelectOption = (questionId, optionId) => {
    if (isCurrentSubmitted) return;
    
    // SYNCHRONOUS UPDATE TO REF to avoid race condition when clicking Next/Finish immediately
    answersRef.current = {
      ...answersRef.current,
      [questionId]: optionId
    };
    if (stateRef.current) {
      stateRef.current.answers = answersRef.current;
    }

    setAnswers(prev => {
      const newAnswers = {
        ...prev,
        [questionId]: optionId
      };
      saveSessionToStorage(currentQuestionIndex, newAnswers, timer, false, attemptsCount);
      return newAnswers;
    });
  };

  const getPoints = (questionId, optionObj) => {
    const question = QUESTIONS_CONFIG.find(q => q.id === questionId);
    if (!question) return 0;
    const optionId = optionObj ? (optionObj.selected || optionObj) : null;
    return optionId === question.correctAnswer ? (question.maxPoints || 10) : 0;
  };

  const getFeedbackText = (qId, selectedOption) => {
    const question = QUESTIONS_CONFIG.find(q => q.id === qId);
    if (!question) return '';
    const isCorrect = selectedOption === question.correctAnswer;
    
    if (isCorrect) {
      const key = `selfAssessment.questions.${qId}.feedback.correct`;
      const text = t(key);
      if (text !== key) return text;
    } else {
      const key = `selfAssessment.questions.${qId}.feedback.incorrect`;
      const text = t(key);
      if (text !== key) return text;
    }
    
    const generalKey = `selfAssessment.questions.${qId}.feedback.general`;
    const generalText = t(generalKey);
    if (generalText !== generalKey) return generalText;
    
    // In case there is an old general feedback map
    const oldFeedbackKey = `selfAssessment.questions.${qId}.feedback.${selectedOption}`;
    const oldFeedbackText = t(oldFeedbackKey);
    if (oldFeedbackText !== oldFeedbackKey) return oldFeedbackText;
    
    return '';
  };

  // Calculations
  const calculateResults = (responsesObj = answers) => {
    let totalScore = 0;
    const categoryScores = {
      budgeting: 0,
      investing: 0,
      protection: 0,
      future: 0
    };

    QUESTIONS_CONFIG.forEach(q => {
      const selectedOption = responsesObj[q.id];
      const points = getPoints(q.id, selectedOption) || 0;
      totalScore += (isNaN(points) ? 0 : points);
      categoryScores[q.category] += (isNaN(points) ? 0 : points);
    });

    // Determine Persona
    let persona = 'beginner';
    if (totalScore >= 85) {
      persona = 'master';
    } else if (totalScore >= 55) {
      persona = 'builder';
    }

    return {
      score: totalScore,
      categoryScores,
      persona
    };
  };

  // Submit assessment
  const handleSubmit = async () => {
    isResultsViewRef.current = true;
    setIsFinishing(true);
    setFinishError(null);
    try {
      const finalAnswers = answersRef.current || answers;

      const { score, persona, categoryScores } = calculateResults(finalAnswers);
      
      const assessmentData = {
        score,
        responses: finalAnswers,
        completedAt: new Date().toISOString(),
        persona,
        categoryScores,
        attemptsCount: attemptsCount,
        elapsedTime: timer
      };

      localStorage.removeItem(`hayat_${currentUser?.name || 'default'}_self_assessment_session`);
      updateFinancialData('selfAssessment', assessmentData);
      setLocalResults(assessmentData);
      setView('results');
    } catch (err) {
      isResultsViewRef.current = false;
      console.error('[Quiz] finish failed:', err);
      setFinishError(isEn ? 'Error submitting assessment. Try again.' : 'حدث خطأ أثناء تحليل النتائج. حاول مرة أخرى.');
    } finally {
      setIsFinishing(false);
    }
  };

  // Reset quiz
  const handleRetake = () => {
    const newAttempts = (savedAssessment?.attemptsCount || 1) + 1;
    isResultsViewRef.current = false;
    setLocalResults(null);
    setFinishError(null);
    setAnswers({});
    answersRef.current = {};
    setCurrentQuestionIndex(0);
    setTimer(0);
    setIsCurrentSubmitted(false);
    setIsPaused(false);
    setShowConfirmEnd(false);
    setAttemptsCount(newAttempts);
    setView('quiz');
    setShowReview(false);
    saveSessionToStorage(0, {}, 0, false, newAttempts);
  };

  const handleDownloadPDF = async () => {
    if (!results) return;
    setIsDownloadingPDF(true);
    try {
      const element = certificateRef.current;
      if (!element) return;
      
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        addToast(isEn ? 'Please allow popups to download the certificate.' : 'الرجاء السماح بالنوافذ المنبثقة لتحميل الشهادة.', 'error');
        return;
      }
      
      printWindow.document.write(`
        <!DOCTYPE html>
        <html dir="${isEn ? 'ltr' : 'rtl'}">
        <head>
          <title>${isEn ? 'Hayat Financial Certificate' : 'شهادة حياة للتمكين المالي'}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=Inter:wght@400;600;700&display=swap');
            body { 
              margin: 0; 
              padding: 0; 
              display: flex; 
              justify-content: center; 
              align-items: flex-start; 
              min-height: 100vh;
              background: #f4f4f6; 
              font-family: ${isEn ? "'Inter', sans-serif" : "'Cairo', Arial, sans-serif"};
            }
            @media print {
              @page { size: A4 landscape; margin: 0; }
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: #fff; align-items: center; }
              .no-print { display: none !important; }
              .cert-wrapper { margin-top: 0 !important; }
            }
            /* Reset inline absolute positioning from the hidden container */
            .cert-wrapper {
              margin-top: 100px;
              margin-bottom: 40px;
              box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            }
            .cert-wrapper > div {
              position: relative !important;
              left: auto !important;
              top: auto !important;
              transform: scale(0.95);
              transform-origin: center center;
            }
            
            .toolbar {
              position: fixed; top: 0; left: 0; right: 0; 
              background: #ffffff; padding: 15px 30px; 
              display: flex; justify-content: space-between; align-items: center; 
              box-shadow: 0 2px 10px rgba(0,0,0,0.05); z-index: 1000; 
              border-bottom: 1px solid #e2e8f0;
              direction: ${isEn ? 'ltr' : 'rtl'};
            }
            
            .btn-print {
              background: #d4af37; color: #fff; border: none; padding: 10px 24px; 
              border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 0.95rem; 
              display: flex; align-items: center; gap: 8px; font-family: inherit;
              transition: all 0.2s ease;
            }
            .btn-print:hover {
              background: #bfa030;
              transform: translateY(-2px);
            }
          </style>
        </head>
        <body>
          <div class="toolbar no-print">
            <div>
              <h3 style="margin: 0; color: #1a202c; font-size: 1.1rem;">${isEn ? 'Certificate Ready' : 'الشهادة جاهزة للعرض'}</h3>
              <p style="margin: 5px 0 0 0; color: #718096; font-size: 0.85rem;">${isEn ? 'Click the button to save as PDF or print.' : 'اضغط على زر الطباعة أدناه لحفظ الشهادة كملف PDF أو لطباعتها ورقياً.'}</p>
            </div>
            <button class="btn-print" onclick="window.print()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 6 2 18 2 18 9"></polyline>
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                <rect x="6" y="14" width="12" height="8"></rect>
              </svg>
              ${isEn ? 'Print / Save PDF' : 'طباعة / حفظ PDF'}
            </button>
          </div>
          <div class="cert-wrapper">
            ${element.outerHTML}
          </div>
        </body>
        </html>
      `);
      printWindow.document.close();
    } catch (error) {
      console.error("Error creating certificate:", error);
      addToast(isEn ? 'Failed to download certificate. Please try again.' : 'فشل تحميل الشهادة. الرجاء المحاولة مرة أخرى.', 'error');
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  const activeQuestion = QUESTIONS_CONFIG[currentQuestionIndex];
  const totalQuestions = QUESTIONS_CONFIG.length;
  const isAnswered = answers[activeQuestion?.id] !== undefined;
  const progressPercent = Math.round(((currentQuestionIndex + 1) / totalQuestions) * 100);

  // Dynamic recommendations based on category score rules
  const getRecommendations = (catScores) => {
    const recs = [];
    
    if (catScores.budgeting < 35) {
      recs.push({
        id: 'rec-budget1',
        title: isEn ? 'Income Statement' : 'ميزان الدخل والمصروفات',
        desc: isEn 
          ? 'Track every expense and analyze your primary core outflows to plug leakages.' 
          : 'تتبع كافة مصروفاتك بالتفصيل وحلل بنود تدفقاتك النقدية لسد الثغرات الاستهلاكية.',
        path: '/income-statement',
        icon: <FileText size={20} color="var(--accent-save)" />
      });
      recs.push({
        id: 'rec-budget2',
        title: isEn ? 'Annual Budget Tracker' : 'متتبع الميزانية السنوي',
        desc: isEn 
          ? 'Build your long-term forecasting model to gain ultimate clarity on savings.' 
          : 'ابنِ نموذج التنبؤ طويل المدى والادخار السنوي المتوقع لتحقيق الاستقرار.',
        path: '/annual-tracker',
        icon: <Calendar size={20} color="var(--accent-save)" />
      });
    }

    if (catScores.investing < 35) {
      recs.push({
        id: 'rec-invest1',
        title: isEn ? 'Smart What-If Lab' : 'مختبر القرارات الذكي ',
        desc: isEn 
          ? 'Simulate return rates and model compound interest timelines to project your targets.' 
          : 'حاكي معدلات العائد المتوقعة وسنوات النمو لرؤية مفعول سحر الفائدة التراكمية.',
        path: '/what-if',
        icon: <TrendingUp size={20} color="var(--accent-blue)" />
      });
      recs.push({
        id: 'rec-invest2',
        title: isEn ? 'Asset Diversification Radar' : 'رادار توزيع الأصول والتنويع',
        desc: isEn 
          ? 'Audit your current asset categories to build a bulletproof modern portfolio.' 
          : 'قيّم تصنيفات استثماراتك ووزع ثروتك بشكل سليم لتقليل المخاطر المباشرة.',
        path: '/diversification',
        icon: <Wallet size={20} color="var(--accent-make)" />
      });
    }

    if (catScores.protection < 35) {
      recs.push({
        id: 'rec-protect1',
        title: isEn ? 'Debt Destroyer' : 'مُدمّر الديون الاستهلاكية',
        desc: isEn 
          ? 'Formulate a payoff roadmap using Snowball or Avalanche strategies to get interest-free.' 
          : 'خطط لإنهاء التزاماتك الائتمانية عبر استراتيجيات كرة الثلج والانهيار الجليدي.',
        path: '/debt-destroyer',
        icon: <Flame size={20} color="var(--accent-protect)" />
      });
      recs.push({
        id: 'rec-protect2',
        title: isEn ? 'Protection & Safety Audit' : 'تدقيق الحماية والمستندات',
        desc: isEn 
          ? 'Verify your insurance policies, emergency fund targets, and archive vital documents.' 
          : 'أمن تغطياتك التأمينية وصندوق طوارئك ورتب أوراقك الثبوتية في مكان واحد.',
        path: '/protection-audit',
        icon: <ShieldCheck size={20} color="var(--accent-protect)" />
      });
    }

    if (catScores.future < 35) {
      recs.push({
        id: 'rec-future1',
        title: isEn ? 'Future Retirement Planner' : 'حاسبة التخطيط للتقاعد',
        desc: isEn 
          ? 'Calculate how inflation impacts your targeted corpus and define annual retirement savings.' 
          : 'احسب احتياجاتك التقاعدية بدقة مع أخذ التضخم ومعدل الاستثمار السنوي بالاعتبار.',
        path: '/tax-dreams',
        icon: <Target size={20} color="var(--text-primary)" />
      });
      recs.push({
        id: 'rec-future2',
        title: isEn ? 'Education Fund Architect' : 'مخطط الصندوق التعليمي للأبناء',
        desc: isEn 
          ? 'Determine how much to compound monthly to cover future university tuitions.' 
          : 'اعرف كم تحتاج للادخار شهرياً لتغطية الرسوم الدراسية والجامعية المستقبلية لأبنائك.',
        path: '/education-planner',
        icon: <GraduationCap size={20} color="var(--text-primary)" />
      });
    }

    return recs;
  };

  // Results
  const rawResults = localResults || savedAssessment || null;
  const results = rawResults
    ? {
        ...rawResults,
        categoryScores: rawResults.categoryScores || calculateResults(rawResults.responses).categoryScores,
        attemptsCount: rawResults.attemptsCount || 1
      }
    : (view === 'results' ? { ...calculateResults(answers), attemptsCount } : null);
  const recommendations = results ? getRecommendations(results.categoryScores) : [];

  const getShortCategoryLabel = (catKey) => {
    if (catKey === 'budgeting') return isEn ? 'Budget' : 'الادخار';
    if (catKey === 'investing') return isEn ? 'Investing' : 'الاستثمار';
    if (catKey === 'protection') return isEn ? 'Protection' : 'الحماية';
    if (catKey === 'future') return isEn ? 'Planning' : 'التخطيط';
    return catKey;
  };

  const radarData = results ? [
    { subject: getShortCategoryLabel('budgeting'), A: results.categoryScores.budgeting, fullMark: 50 },
    { subject: getShortCategoryLabel('investing'), A: results.categoryScores.investing, fullMark: 50 },
    { subject: getShortCategoryLabel('protection'), A: results.categoryScores.protection, fullMark: 50 },
    { subject: getShortCategoryLabel('future'), A: results.categoryScores.future, fullMark: 50 },
  ] : [];

  // Helper styles for personas
  const getPersonaTheme = (personaId) => {
    if (personaId === 'master') return {
      borderColor: 'rgba(212, 175, 55, 0.4)',
      gradient: 'linear-gradient(135deg, rgba(212, 175, 55, 0.15) 0%, rgba(184, 134, 11, 0.05) 100%)',
      textColor: 'var(--accent-gold)',
      badgeBg: 'rgba(212, 175, 55, 0.2)',
      label: t('selfAssessment.personas.master.title'),
      desc: t('selfAssessment.personas.master.desc')
    };
    if (personaId === 'builder') return {
      borderColor: 'rgba(99, 179, 237, 0.4)',
      gradient: 'linear-gradient(135deg, rgba(99, 179, 237, 0.15) 0%, rgba(43, 108, 176, 0.05) 100%)',
      textColor: 'var(--accent-protect)',
      badgeBg: 'rgba(99, 179, 237, 0.2)',
      label: t('selfAssessment.personas.builder.title'),
      desc: t('selfAssessment.personas.builder.desc')
    };
    return { // beginner
      borderColor: 'rgba(239, 68, 68, 0.4)',
      gradient: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(153, 27, 27, 0.05) 100%)',
      textColor: 'var(--accent-red)',
      badgeBg: 'rgba(239, 68, 68, 0.2)',
      label: t('selfAssessment.personas.beginner.title'),
      desc: t('selfAssessment.personas.beginner.desc')
    };
  };

  const personaLabel = results ? getPersonaTheme(results.persona).label : '';
  const shareUrl = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'https://hayat.wealthmap.com' 
    : (typeof window !== 'undefined' ? window.location.origin : '');
  const shareText = results
    ? (isEn 
      ? `I just analyzed my financial profile on the Hayat Web index and scored as a "${personaLabel}" (${results.score}/200)! 🏆 Test your financial intelligence here: ${shareUrl}`
      : `لقد حصلت على لقب "${personaLabel}" بمعدل جدارة ${results.score}/200 في تقييم حياة المالي! 🏆 اختبر وعيك وقدراتك المالية الآن عبر هذا الرابط: ${shareUrl}`)
    : '';

  return (
    <div className="animate-fade-in-up screen-container" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* -------------------- PAUSE OVERLAY -------------------- */}
      {isPaused && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 9999,
          background: theme === 'light' ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(24px) saturate(120%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          textAlign: 'center'
        }} className="animate-fade-in">
          <div style={{
            background: 'var(--glass-bg)',
            border: '1.5px solid var(--border)',
            borderRadius: '24px',
            padding: '3rem 2rem',
            maxWidth: '500px',
            width: '100%',
            boxShadow: 'var(--glass-shadow)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1.5rem',
          }} className="glass-panel animate-zoom-in">
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(204, 164, 59, 0.1)',
              color: 'var(--accent-gold)',
              padding: '1.25rem',
              borderRadius: '50%',
            }} className="animate-pulse-gold">
              <Pause size={42} fill="var(--accent-gold)" />
            </div>
            <h2 style={{ 
              fontFamily: 'var(--font-display)', 
              color: 'var(--text-primary)', 
              margin: 0,
              fontSize: '1.75rem',
              fontWeight: 'bold'
            }}>
              {t('selfAssessment.pauseTitle')}
            </h2>
            <p style={{ 
              color: 'var(--text-secondary)', 
              fontSize: '1rem', 
              lineHeight: '1.6', 
              margin: 0 
            }}>
              {t('selfAssessment.pauseDesc')}
            </p>
            <button
              onClick={() => setIsPaused(false)}
              className="btn btn-primary"
              style={{
                marginTop: '1rem',
                padding: '0.85rem 2.5rem',
                fontSize: '1.05rem',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                borderRadius: '12px',
                background: 'var(--accent-gold)',
                color: 'var(--text-on-gold)',
                cursor: 'pointer',
                border: 'none',
                transition: 'transform 0.2s ease, filter 0.2s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.filter = 'brightness(1.1)'}
              onMouseLeave={(e) => e.currentTarget.style.filter = 'none'}
            >
              <Play size={18} fill="var(--text-on-gold)" />
              <span>{t('selfAssessment.resumeBtn')}</span>
            </button>
          </div>
        </div>
      )}

      {/* -------------------- END ASSESSMENT CONFIRMATION MODAL -------------------- */}
      {showConfirmEnd && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 9999,
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem'
        }} className="animate-fade-in">
          <div style={{
            background: theme === 'light' ? '#ffffff' : '#1e1e1e',
            border: '1.5px solid var(--border)',
            borderRadius: '24px',
            padding: '2.5rem',
            maxWidth: '520px',
            width: '100%',
            boxShadow: 'var(--glass-shadow)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1.5rem'
          }} className="glass-panel animate-zoom-in">
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(239, 68, 68, 0.1)',
              color: 'var(--accent-red)',
              padding: '1.25rem',
              borderRadius: '50%'
            }}>
              <AlertTriangle size={36} color="var(--accent-red)" />
            </div>
            
            <h2 style={{ 
              fontFamily: 'var(--font-display)', 
              color: 'var(--text-primary)', 
              margin: 0,
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}>
              {t('selfAssessment.confirmEndTitle')}
            </h2>
            
            <p style={{ 
              color: 'var(--text-secondary)', 
              fontSize: '0.95rem', 
              lineHeight: '1.6', 
              margin: 0 
            }}>
              {t('selfAssessment.confirmEndDesc')}
            </p>

            {/* Statistics box */}
            <div style={{
              width: '100%',
              background: theme === 'light' ? 'rgba(0, 0, 0, 0.02)' : 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '1.25rem',
              display: 'flex',
              justifyContent: 'space-around',
              alignItems: 'center',
              gap: '1rem',
              margin: '0.5rem 0'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  {isEn ? 'Answered' : 'الأسئلة المجابة'}
                </span>
                <span style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>
                  {Object.keys(answers).length} / {totalQuestions}
                </span>
              </div>
              <div style={{ width: '1px', height: '30px', background: 'var(--border)' }}></div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  {isEn ? 'Unanswered' : 'غير المجابة'}
                </span>
                <span style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--accent-red)' }}>
                  {totalQuestions - Object.keys(answers).length} / {totalQuestions}
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '0.75rem', 
              width: '100%',
              marginTop: '0.5rem'
            }}>
              <button
                onClick={() => {
                  setShowConfirmEnd(false);
                  handleSubmit();
                }}
                className="btn btn-primary"
                style={{
                  padding: '0.85rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  background: 'var(--accent-red)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  width: '100%',
                  transition: 'filter 0.2s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.filter = 'brightness(1.1)'}
                onMouseLeave={(e) => e.currentTarget.style.filter = 'none'}
              >
                {t('selfAssessment.confirmEndBtn')}
              </button>
              
              <button
                onClick={() => setShowConfirmEnd(false)}
                className="btn btn-secondary"
                style={{
                  padding: '0.85rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  width: '100%',
                  transition: 'background 0.2s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-hover)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                {t('selfAssessment.cancelBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* -------------------- REAL-TIME HUD (Sticky Viewport-Anchored Header) -------------------- */}
      {view === 'quiz' && (
        <div style={{
          position: 'sticky',
          top: '1rem',
          zIndex: 100,
          background: theme === 'light' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(18, 18, 18, 0.8)',
          backdropFilter: 'blur(16px) saturate(180%)',
          border: '1px solid var(--border)',
          borderRadius: '16px',
          padding: '0.85rem 1.5rem',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          boxShadow: theme === 'light' ? '0 8px 32px 0 rgba(0, 0, 0, 0.06)' : '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
          flexWrap: 'wrap'
        }} className="glass-panel">
          
          {/* Attempt Counter Badge */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            background: theme === 'light' ? 'rgba(140, 80, 0, 0.08)' : 'rgba(204, 164, 59, 0.12)',
            border: theme === 'light' ? '1px solid rgba(140, 80, 0, 0.2)' : '1px solid rgba(204, 164, 59, 0.25)',
            color: 'var(--accent-gold)',
            padding: '0.4rem 0.8rem',
            borderRadius: '8px',
            fontSize: '0.85rem',
            fontWeight: '600',
            flexShrink: 0
          }}>
            <Award size={16} />
            <span>
              {attemptsCount === 1 
                ? (isEn ? `Attempt #${attemptsCount}` : `المحاولة #${attemptsCount}`)
                : (isEn ? `Retake Attempt #${attemptsCount}` : `إعادة المحاولة #${attemptsCount}`)}
            </span>
          </div>

          {/* Progress Bar (Fluid Meter) */}
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            flex: '1 1 180px',
            maxWidth: '320px',
            margin: '0 0.5rem'
          }}>
            <span style={{ 
              fontSize: '0.75rem', 
              color: 'var(--text-secondary)', 
              fontWeight: '600', 
              marginBottom: '0.25rem' 
            }}>
              {isEn ? `Progress: ${progressPercent}%` : `التقدم: ${progressPercent}%`}
            </span>
            <div style={{ 
              width: '100%', 
              height: '6px', 
              background: theme === 'light' ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.1)', 
              borderRadius: '100px', 
              overflow: 'hidden' 
            }}>
              <div style={{ 
                width: `${progressPercent}%`, 
                height: '100%', 
                background: 'var(--accent-gold)', 
                borderRadius: '100px', 
                transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)' 
              }}></div>
            </div>
          </div>

          {/* Action Buttons & Timer Group */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            flexShrink: 0,
            flexWrap: 'wrap'
          }}>
            {/* Pause Button */}
            <button
              onClick={() => setIsPaused(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: theme === 'light' ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
                padding: '0.4rem 0.8rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              className="hover-effect"
            >
              <Pause size={14} color="var(--accent-gold)" />
              <span>{t('selfAssessment.pauseBtn')}</span>
            </button>

            {/* End Exam Early Button */}
            <button
              onClick={() => setShowConfirmEnd(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: theme === 'light' ? 'rgba(239, 68, 68, 0.05)' : 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: 'var(--accent-red)',
                padding: '0.4rem 0.8rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              className="hover-effect"
            >
              <Square size={12} color="var(--accent-red)" fill="var(--accent-red)" />
              <span>{t('selfAssessment.endEarlyBtn')}</span>
            </button>

            {/* Live Global Stopwatch */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem',
              background: theme === 'light' ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              padding: '0.4rem 0.8rem',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 'bold',
              fontFamily: 'monospace'
            }}>
              <Timer size={16} color="var(--accent-gold)" />
              <span>
                {isEn ? `Time: ${formatTime(timer)}` : `الوقت: ${formatTime(timer)}`}
              </span>
            </div>
          </div>

        </div>
      )}

      {/* HEADER SECTION */}
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '1.5rem' }}>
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
            fontSize: '0.9rem', 
            fontWeight: 'bold' 
          }} 
          className="hover-effect"
        >
          {isEn ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {isEn ? 'Back to Dashboard' : 'العودة لمركز القيادة'}
        </button>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          background: 'rgba(204, 164, 59, 0.1)', 
          color: 'var(--accent-gold)', 
          padding: '1rem', 
          borderRadius: '50%', 
          marginBottom: '1rem' 
        }}>
          <ClipboardList size={38} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
          {t('selfAssessment.title')}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '650px', margin: '0 auto', lineHeight: '1.6' }}>
          {t('selfAssessment.subtitle')}
        </p>
      </div>

      {/* -------------------- 1. INTRO VIEW -------------------- */}
      {view === 'intro' && (
        <div className="glass-panel animate-fade-in-up" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
            <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--accent-save)', display: 'inline-flex', marginBottom: '0.75rem' }}><Wallet size={28} /></div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>{t('selfAssessment.categories.budgeting')}</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                {isEn ? 'Evaluate budgeting accuracy, monthly tracking, and emergency resilience.' : 'قياس دقة الميزانية وتتبع المصاريف الشهرية ومستوى الطوارئ.'}
              </p>
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--accent-blue)', display: 'inline-flex', marginBottom: '0.75rem' }}><TrendingUp size={28} /></div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>{t('selfAssessment.categories.investing')}</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                {isEn ? 'Assess stock market literacy and compound rate metrics.' : 'تقييم الفهم الاستثماري بسوق المال وقوانين الفائدة التراكمية.'}
              </p>
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--accent-protect)', display: 'inline-flex', marginBottom: '0.75rem' }}><Shield size={28} /></div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>{t('selfAssessment.categories.protection')}</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                {isEn ? 'Review debt liabilities, repayment methods, and policy safety.' : 'تدقيق الالتزامات المالية وطرق السداد وتأمين المخاطر.'}
              </p>
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--text-primary)', display: 'inline-flex', marginBottom: '0.75rem' }}><Calendar size={28} /></div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>{t('selfAssessment.categories.future')}</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                {isEn ? 'Check preparedness for long-term targets and pension calculations.' : 'التحقق من التخطيط طويل المدى وحسابات التقاعد المريح.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1rem' }}>
            <button 
              onClick={handleStartAssessment} 
              className="btn btn-primary" 
              style={{ padding: '1rem 3rem', fontSize: '1.1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {t('selfAssessment.startBtn')}
              {isEn ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>
          </div>
        </div>
      )}

      {/* -------------------- 2. QUIZ VIEW -------------------- */}
      {view === 'quiz' && activeQuestion && (
        <div className="glass-panel animate-fade-in-up" style={{ padding: '2.5rem' }}>
          
          {/* Section Category Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <span style={{ 
              fontSize: '0.85rem', 
              color: 'var(--accent-gold)', 
              fontWeight: 'bold', 
              background: 'rgba(204,164,59,0.1)', 
              padding: '0.25rem 0.75rem', 
              borderRadius: '100px'
            }}>
              {t(`selfAssessment.categories.${activeQuestion.category}`)}
            </span>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
              {isEn 
                ? `Question ${currentQuestionIndex + 1} of ${totalQuestions}`
                : `السؤال ${currentQuestionIndex + 1} من ${totalQuestions}`}
            </span>
          </div>

          {/* Question Text */}
          <h2 style={{ 
            fontSize: '1.5rem', 
            lineHeight: '1.5', 
            color: 'var(--text-primary)', 
            marginBottom: '2rem', 
            fontWeight: 'bold',
            textAlign: isEn ? 'left' : 'right'
          }}>
            {t(`selfAssessment.questions.${activeQuestion.id}.text`)}
          </h2>

          {/* Options (cards) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            {['a1', 'a2', 'a3'].filter(optId => {
              const text = t(`selfAssessment.questions.${activeQuestion.id}.${optId}`);
              return text !== `selfAssessment.questions.${activeQuestion.id}.${optId}`;
            }).map((optId) => {
              const isSelected = answers[activeQuestion.id] === optId;
              const isCorrectOpt = optId === activeQuestion.correctAnswer;
              
              let borderStyle = '1.5px solid var(--border)';
              let bgStyle = 'var(--glass-bg)';
              let radioBorderColor = 'var(--text-muted)';
              let radioBg = 'transparent';
              let radioBorderWidth = '2px';
              
              if (isCurrentSubmitted) {
                if (isCorrectOpt) {
                  borderStyle = '2.5px solid var(--accent-save)';
                  bgStyle = theme === 'light' ? 'rgba(0, 108, 76, 0.08)' : 'rgba(85, 214, 163, 0.08)';
                  radioBorderColor = 'var(--accent-save)';
                  radioBg = 'var(--accent-save)';
                  radioBorderWidth = '6px';
                } else if (isSelected) {
                  borderStyle = '2.5px solid var(--accent-red)';
                  bgStyle = theme === 'light' ? 'rgba(105, 0, 5, 0.08)' : 'rgba(255, 180, 171, 0.08)';
                  radioBorderColor = 'var(--accent-red)';
                  radioBg = 'var(--accent-red)';
                  radioBorderWidth = '6px';
                }
              } else if (isSelected) {
                borderStyle = '2px solid var(--accent-gold)';
                bgStyle = 'rgba(204, 164, 59, 0.08)';
                radioBorderColor = 'var(--accent-gold)';
                radioBg = '#000';
                radioBorderWidth = '6px';
              }

              return (
                <button
                  key={optId}
                  disabled={isCurrentSubmitted}
                  onClick={() => handleSelectOption(activeQuestion.id, optId)}
                  className="glass-panel hover-effect"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1.25rem',
                    padding: '1.25rem 1.5rem',
                    textAlign: isEn ? 'left' : 'right',
                    cursor: isCurrentSubmitted ? 'default' : 'pointer',
                    width: '100%',
                    border: borderStyle,
                    background: bgStyle,
                    borderRadius: '16px',
                    transition: 'all 0.2s ease',
                    flexDirection: isEn ? 'row' : 'row-reverse',
                    opacity: isCurrentSubmitted && !isSelected && !isCorrectOpt ? 0.5 : 1
                  }}
                >
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    border: `${radioBorderWidth} solid ${radioBorderColor}`,
                    background: radioBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'all 0.15s ease'
                  }}></div>
                  <span style={{ 
                    fontSize: '1.05rem', 
                    color: isSelected || (isCurrentSubmitted && isCorrectOpt) ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: isSelected || (isCurrentSubmitted && isCorrectOpt) ? 'bold' : 'normal',
                    lineHeight: '1.4'
                  }}>
                    {t(`selfAssessment.questions.${activeQuestion.id}.${optId}`)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Immediate Feedback Insights */}
          {isCurrentSubmitted && (
            <div 
              className="glass-panel animate-fade-in-up" 
              style={{ 
                padding: '1.25rem 1.5rem', 
                border: '1.5px solid rgba(204, 164, 59, 0.3)', 
                background: 'rgba(204, 164, 59, 0.04)', 
                borderRadius: '16px', 
                marginTop: '1.5rem',
                marginBottom: '2rem',
                textAlign: isEn ? 'left' : 'right'
              }}
            >
              <h4 style={{ 
                margin: '0 0 0.5rem 0', 
                color: 'var(--accent-gold)', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem', 
                fontSize: '1rem',
                flexDirection: isEn ? 'row' : 'row-reverse' 
              }}>
                <BookOpen size={18} />
                <span>{isEn ? 'Educational Insights' : 'إضاءة تعليمية'}</span>
              </h4>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6' }}>
                {getFeedbackText(activeQuestion.id, answers[activeQuestion.id])}
              </p>
            </div>
          )}

          {/* Navigation Action Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
            {!isCurrentSubmitted ? (
              <button
                onClick={() => {
                  setIsCurrentSubmitted(true);
                  saveSessionToStorage(currentQuestionIndex, answers, timer, true, attemptsCount);
                }}
                disabled={!isAnswered}
                className="btn btn-primary"
                style={{ 
                  padding: '0.75rem 2.5rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem',
                  opacity: !isAnswered ? 0.5 : 1,
                  background: 'var(--accent-gold)',
                  color: 'var(--text-on-gold)',
                  fontWeight: 'bold',
                  borderRadius: '12px'
                }}
              >
                <span>{t('selfAssessment.submitQuestionBtn')}</span>
                <CheckCircle size={16} />
              </button>
            ) : (
              currentQuestionIndex < totalQuestions - 1 ? (
                <button
                  onClick={() => {
                    const nextIdx = currentQuestionIndex + 1;
                    setCurrentQuestionIndex(nextIdx);
                    setIsCurrentSubmitted(false);
                    saveSessionToStorage(nextIdx, answers, timer, false, attemptsCount);
                  }}
                  className="btn btn-primary"
                  style={{ 
                    padding: '0.75rem 2.5rem', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.5rem',
                    borderRadius: '12px'
                  }}
                >
                  <span>{t('selfAssessment.nextBtn')}</span>
                  {isEn ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    onClick={handleSubmit}
                    disabled={isFinishing}
                    className="btn btn-primary"
                    style={{ 
                      padding: '0.75rem 2.5rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem',
                      background: 'var(--accent-gold)',
                      color: 'var(--text-on-gold)',
                      fontWeight: 'bold',
                      borderRadius: '12px',
                      opacity: isFinishing ? 0.7 : 1,
                      cursor: isFinishing ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <span>{isFinishing ? (isEn ? 'Analyzing...' : 'جارٍ التحليل…') : (isEn ? 'Finish and Show Results' : 'إنهاء وعرض النتيجة')}</span>
                    {!isFinishing && <CheckCircle size={16} />}
                  </button>
                  {finishError && (
                    <p role="alert" style={{ margin: '0.5rem 0 0 0', color: 'var(--chart-down)', fontSize: '0.875rem' }}>
                      {finishError}
                    </p>
                  )}
                </div>
              )
            )}
          </div>

        </div>
      )}

      {/* -------------------- 3. RESULTS VIEW -------------------- */}
      {view === 'results' && !results && (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', border: '1px solid var(--border)' }}>
          <h3 style={{ color: 'var(--accent-red)' }}>
            {isEn ? 'Results Unavailable' : 'النتائج غير متوفرة'}
          </h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            {isEn 
              ? 'There was an issue loading your results. Please try refreshing or retaking the assessment.' 
              : 'حدثت مشكلة أثناء تحميل نتائجك. يرجى محاولة التحديث أو إعادة التقييم.'}
          </p>
          <button 
            onClick={handleRetake}
            className="btn btn-primary"
            style={{ marginTop: '1.5rem', padding: '0.75rem 2rem' }}
          >
            {isEn ? 'Retake Assessment' : 'إعادة التقييم'}
          </button>
        </div>
      )}

      {view === 'results' && results && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem', alignItems: 'stretch' }}>
            
            {/* Score & Persona Card */}
            <div className="glass-panel animate-fade-in-up" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', border: '1px solid var(--border)' }}>
              
              {/* Attempt and Time Badges at top of results */}
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <div style={{ 
                  fontSize: '0.85rem', 
                  color: 'var(--text-muted)', 
                  background: theme === 'light' ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.03)', 
                  padding: '0.3rem 0.8rem', 
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  fontWeight: '600'
                }}>
                  {results.attemptsCount === 1 
                    ? (isEn ? `Attempt #${results.attemptsCount}` : `المحاولة #${results.attemptsCount}`)
                    : (isEn ? `Retake Attempt #${results.attemptsCount}` : `إعادة المحاولة #${results.attemptsCount}`)}
                </div>
                <div style={{ 
                  fontSize: '0.85rem', 
                  color: 'var(--text-muted)', 
                  background: theme === 'light' ? 'rgba(0, 0, 0, 0.03)' : 'rgba(255, 255, 255, 0.03)', 
                  padding: '0.3rem 0.8rem', 
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem'
                }}>
                  <Timer size={14} color="var(--accent-gold)" />
                  <span>
                    {isEn ? `Time: ${formatTime(timer)}` : `الوقت: ${formatTime(timer)}`}
                  </span>
                </div>
              </div>

              <div style={{ position: 'relative', width: '160px', height: '160px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* SVG Progress Circle */}
                <svg width="100%" height="100%" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
                  <circle 
                    cx="50" cy="50" r="42" 
                    fill="transparent" 
                    stroke="var(--bg-hover)" 
                    strokeWidth="8" 
                  />
                  <circle 
                    cx="50" cy="50" r="42" 
                    fill="transparent" 
                    stroke="var(--accent-gold)" 
                    strokeWidth="8" 
                    strokeDasharray={2 * Math.PI * 42}
                    strokeDashoffset={2 * Math.PI * 42 * (1 - results.score / 200)}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
                  />
                </svg>
                {/* Center score labels */}
                <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: '2.2rem', fontWeight: 'bold', fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                    {results.score}
                  </span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: '0.2rem', width: '50px' }}>
                    200
                  </span>
                </div>
              </div>

              <div style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', fontWeight: 'bold' }}>
                {isEn ? 'Total Score' : 'درجتك الإجمالية'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                ({Math.round((results.score / 200) * 100)}%)
              </div>

              {/* Persona Section */}
              <div style={{ width: '100%' }}>
                <h4 style={{ color: 'var(--text-secondary)', margin: '0 0 1rem 0', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '1px' }}>
                  {t('selfAssessment.diagnosticsTitle')}
                </h4>
                
                {/* Badge gradient box */}
                <div style={{
                  border: `1.5px solid ${getPersonaTheme(results.persona).borderColor}`,
                  background: getPersonaTheme(results.persona).gradient,
                  padding: '1.5rem',
                  borderRadius: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                  alignItems: 'center'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.5rem',
                    color: getPersonaTheme(results.persona).textColor,
                    fontWeight: 'bold',
                    fontSize: '1.15rem'
                  }}>
                    <Award size={22} />
                    <span>{getPersonaTheme(results.persona).label}</span>
                  </div>
                  <p style={{ 
                    margin: 0, 
                    color: 'var(--text-secondary)', 
                    fontSize: '0.9rem', 
                    lineHeight: '1.5',
                    textAlign: 'center'
                  }}>
                    {getPersonaTheme(results.persona).desc}
                  </p>
                </div>
              </div>

              {/* Certificate Download Card Section */}
              {Object.keys(answers).length >= QUESTIONS_CONFIG.length && (
              <>
              <div style={{ 
                width: '100%', 
                marginTop: '1.5rem', 
                paddingTop: '1.5rem', 
                borderTop: '1px solid var(--border)',
                textAlign: isEn ? 'left' : 'right'
              }}>
                <h4 style={{ 
                  color: 'var(--text-secondary)', 
                  margin: '0 0 0.75rem 0', 
                  textTransform: 'uppercase', 
                  fontSize: '0.8rem', 
                  letterSpacing: '1px',
                  textAlign: 'center',
                  fontWeight: 'bold'
                }}>
                  {isEn ? 'Official Certification' : 'الشهادة المعتمدة والمشاركة'}
                </h4>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                      {isEn ? 'Recipient Name on Certificate:' : 'الاسم المطبوع على الشهادة:'}
                    </label>
                    <input 
                      type="text" 
                      value={userName} 
                      onChange={(e) => setUserName(e.target.value)} 
                      placeholder={isEn ? 'Enter your name' : 'أدخل اسمك الكريم'}
                      style={{
                        width: '100%',
                        padding: '0.6rem 1rem',
                        background: 'var(--glass-bg)',
                        border: '1.5px solid var(--border)',
                        borderRadius: '8px',
                        color: 'var(--text-primary)',
                        fontSize: '0.9rem',
                        outline: 'none',
                        textAlign: isEn ? 'left' : 'right'
                      }}
                    />
                  </div>
                  
                  <button 
                    onClick={handleDownloadPDF} 
                    disabled={isDownloadingPDF}
                    className="btn btn-secondary" 
                    style={{ 
                      padding: '0.85rem 1rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem', 
                      width: '100%', 
                      justifyContent: 'center',
                      fontWeight: 'bold',
                      borderRadius: '12px',
                      borderColor: 'var(--accent-gold)',
                      color: 'var(--text-primary)',
                      opacity: isDownloadingPDF ? 0.6 : 1,
                      cursor: isDownloadingPDF ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <FileText size={16} color="var(--accent-gold)" />
                    {isDownloadingPDF 
                      ? (isEn ? 'Generating PDF...' : 'جاري إنشاء الشهادة...') 
                      : (isEn ? 'Download Certificate Summary (PDF)' : 'تحميل ملخص ملفي المالي (PDF)')}
                  </button>
                </div>
              </div>


              {/* Social Share Buttons */}
              <div style={{ 
                width: '100%', 
                marginTop: '1.25rem', 
                paddingTop: '1.25rem', 
                borderTop: '1px solid var(--border)',
                textAlign: 'center'
              }}>
                <h5 style={{ 
                  color: 'var(--text-muted)', 
                  margin: '0 0 0.75rem 0', 
                  textTransform: 'uppercase', 
                  fontSize: '0.75rem', 
                  letterSpacing: '1.5px',
                  fontWeight: '600'
                }}>
                  {isEn ? 'Share Your Success' : 'انشر نجاحك المالي'}
                </h5>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  {/* Twitter/X */}
                  <a 
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.5rem 0.9rem',
                      borderRadius: '8px',
                      background: '#000000',
                      color: '#ffffff',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      textDecoration: 'none',
                      transition: 'opacity 0.2s'
                    }}
                    className="hover-effect"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    <span>X</span>
                  </a>

                  {/* LinkedIn */}
                  <a 
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.5rem 0.9rem',
                      borderRadius: '8px',
                      background: '#0077b5',
                      color: '#ffffff',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      textDecoration: 'none',
                      transition: 'opacity 0.2s'
                    }}
                    className="hover-effect"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                    </svg>
                    <span>LinkedIn</span>
                  </a>

                  {/* WhatsApp */}
                  <a 
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.5rem 0.9rem',
                      borderRadius: '8px',
                      background: '#25d366',
                      color: '#ffffff',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      textDecoration: 'none',
                      transition: 'opacity 0.2s'
                    }}
                    className="hover-effect"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.739-1.456L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.963C16.59 2.017 14.113 1.01 11.5 1.012c-5.436 0-9.861 4.372-9.865 9.802-.002 1.757.485 3.473 1.411 4.974l-.993 3.627 3.738-.971zm11.393-5.283c-.303-.151-1.793-.884-2.072-.985-.279-.102-.483-.153-.686.152-.203.305-.785.985-.962 1.188-.177.203-.355.228-.658.077-.303-.151-1.278-.47-2.433-1.499-.899-.8-1.505-1.79-1.682-2.094-.177-.305-.019-.47.133-.62.136-.136.303-.355.456-.533.152-.178.203-.305.305-.508.102-.203.051-.381-.025-.533-.076-.152-.686-1.653-.94-2.263-.247-.595-.5-.514-.686-.524-.178-.009-.381-.01-.584-.01-.203 0-.533.076-.812.381-.279.305-1.066 1.042-1.066 2.541 0 1.498 1.091 2.946 1.243 3.149.152.203 2.148 3.281 5.204 4.602.727.314 1.293.501 1.734.641.73.232 1.395.2 1.92.122.585-.087 1.793-.733 2.047-1.423.254-.69.254-1.282.178-1.402-.076-.12-.279-.221-.582-.372z"/>
                    </svg>
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
              </>
              )}

              <button 
                onClick={handleRetake} 
                className="btn btn-primary" 
                style={{ 
                  marginTop: '1.5rem', 
                  padding: '0.85rem 2rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem', 
                  width: '100%', 
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  borderRadius: '12px'
                }}
              >
                <RefreshCw size={16} />
                {t('selfAssessment.retakeBtn')}
              </button>

            </div>

            {/* Category Performance Breakdown */}
            <div className="glass-panel animate-fade-in-up" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--border)' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-primary)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle size={22} color="var(--accent-gold)" />
                {isEn ? 'Sectional Diagnostics' : 'تحليل الأداء حسب الأقسام'}
              </h3>

              {QUESTIONS_CONFIG.reduce((acc, current) => {
                if (!acc.includes(current.category)) acc.push(current.category);
                return acc;
              }, []).map((catKey) => {
                const score = results.categoryScores[catKey];
                const max = 50;
                const pct = (score / max) * 100;
                
                // Color mapping
                let catColor = 'var(--accent-save)';
                if (catKey === 'investing') catColor = 'var(--accent-blue)';
                if (catKey === 'protection') catColor = 'var(--accent-protect)';
                if (catKey === 'future') catColor = 'var(--text-primary)';

                return (
                  <div key={catKey} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                        {t(`selfAssessment.categories.${catKey}`)}
                      </span>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>
                        {score} / {max} ({Math.round(pct)}%)
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: 'var(--bg-hover)', borderRadius: '100px', overflow: 'hidden' }}>
                      <div style={{ 
                        width: `${pct}%`, 
                        height: '100%', 
                        background: catColor, 
                        borderRadius: '100px',
                        transition: 'width 0.5s ease-out' 
                      }}></div>
                    </div>
                  </div>
                );
              })}

              <div style={{ 
                marginTop: '1rem', 
                padding: '1.25rem', 
                background: 'rgba(255,255,255,0.02)', 
                border: '1px solid var(--border)', 
                borderRadius: '12px',
                fontSize: '0.85rem',
                lineHeight: '1.5',
                color: 'var(--text-muted)'
              }}>
                <div style={{ fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <BookOpen size={16} />
                  {isEn ? 'Understanding Scores:' : 'فهم طريقة احتساب النقاط:'}
                </div>
                {isEn 
                  ? 'Each question awards 10 points for a correct answer. Aim for 170+ points overall to achieve a Sustainable Wealth Expert rank.' 
                  : 'تمنح الأسئلة 10 نقاط لكل إجابة صحيحة. اسعَ لتحقيق 170 نقطة أو أكثر للارتقاء إلى مرتبة خبير الثروة المستدامة.'}
              </div>
            </div>

            {/* Radar Chart Card */}
            <div className="glass-panel animate-fade-in-up" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--border)', justifyContent: 'center', alignItems: 'center' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-primary)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                <TrendingUp size={22} color="var(--accent-gold)" />
                <span>{isEn ? 'Radar Performance Analysis' : 'تحليل رادار الأداء'}</span>
              </h3>
              
              <div style={{ width: '100%', height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="min-w-0 w-full" style={{ width: '100%', height: 300, minWidth: 0 }}>
                  <ResponsiveContainer width="100%" height={300} minWidth={1} minHeight={1} initialDimension={{ width: 300, height: 300 }}>
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                    <PolarGrid stroke={theme === 'light' ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.1)'} />
                    <PolarAngleAxis 
                      dataKey="subject" 
                      tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 'bold' }} 
                    />
                    <PolarRadiusAxis 
                      angle={90} 
                      domain={[0, 50]} 
                      tick={{ fill: 'var(--text-muted)', fontSize: 9 }} 
                    />
                    <Radar 
                      name="Score" 
                      dataKey="A" 
                      stroke="var(--accent-gold)" 
                      fill="var(--accent-gold)" 
                      fillOpacity={0.25} 
                    />
                  </RadarChart>
                </ResponsiveContainer>
</div>
              </div>
              
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', lineHeight: '1.4' }}>
                {isEn 
                  ? 'Your financial profile visual footprint. A larger balanced diamond shape represents well-rounded financial health.' 
                  : 'البصمة المرئية لملفك المالي. يعبر الشكل المتناسق والواسع عن ملاءة متوازنة وصحة مالية شاملة.'}
              </p>
            </div>

          </div>

          {/* Recommendations Area */}
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem' }}>
            <h3 style={{ margin: '0 0 1.5rem 0', color: 'var(--text-primary)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={22} color="var(--accent-gold)" />
              {t('selfAssessment.recommendationsTitle')}
            </h3>

            {recommendations.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                {recommendations.map((rec) => (
                  <div 
                    key={rec.id} 
                    className="glass-panel hover-effect"
                    style={{ 
                      padding: '1.5rem', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      justifyContent: 'space-between',
                      border: '1px solid var(--border)',
                      gap: '1rem',
                      height: '100%'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                        {rec.icon}
                        <span>{rec.title}</span>
                      </div>
                      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.5' }}>
                        {rec.desc}
                      </p>
                    </div>

                    <button 
                      onClick={() => navigate(rec.path)}
                      className="btn btn-secondary" 
                      style={{ 
                        padding: '0.5rem 1rem', 
                        fontSize: '0.85rem', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        gap: '0.3rem', 
                        width: '100%',
                        borderColor: 'var(--border)'
                      }}
                    >
                      <span>{isEn ? 'Open Module' : 'افتح التمرين المخصص'}</span>
                      {isEn ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)' }}>
                <CheckCircle size={32} color="var(--accent-save)" style={{ marginBottom: '0.75rem' }} />
                <p style={{ margin: 0, fontWeight: 'bold' }}>
                  {isEn ? 'Excellent work! No immediate recommendations. You score optimal across all categories.' : 'عمل رائع جداً! لا توجد ممارسات ضعيفة تستدعي توجيهك إليها. مستواك مستقر في كل الأقسام.'}
                </p>
              </div>
            )}
          </div>

          {/* Toggle answers review */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <button 
              onClick={() => setShowReview(prev => !prev)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-gold)',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem',
                margin: '0 auto'
              }}
            >
              <span>{showReview ? (isEn ? 'Hide Question Review' : 'إخفاء مراجعة إجاباتك') : (isEn ? 'Show Question Review' : 'عرض مراجعة إجاباتك')}</span>
              <ChevronRightIcon size={16} style={{ transform: showReview ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
            </button>

            {showReview && (
              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                {QUESTIONS_CONFIG.map((q, idx) => {
                  const selectedOpt = answers[q.id];
                  const isCorrect = selectedOpt === q.correctAnswer;
                  const points = getPoints(q.id, selectedOpt);
                  const optionText = t(`selfAssessment.questions.${q.id}.${selectedOpt}`);

                  return (
                    <div key={q.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', borderBottom: idx < totalQuestions - 1 ? '1px solid var(--border)' : 'none', paddingBottom: idx < totalQuestions - 1 ? '1.25rem' : 0 }}>
                      <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', display: 'flex', gap: '0.5rem', textAlign: isEn ? 'left' : 'right', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                        <span>{idx + 1}.</span>
                        <span>{t(`selfAssessment.questions.${q.id}.text`)}</span>
                      </div>
                      
                      <div style={{ 
                        padding: '0.75rem 1rem', 
                        background: isCorrect 
                          ? (theme === 'light' ? 'rgba(0, 108, 76, 0.04)' : 'rgba(85, 214, 163, 0.04)')
                          : (theme === 'light' ? 'rgba(105, 0, 5, 0.04)' : 'rgba(255, 180, 171, 0.04)'),
                        border: isCorrect 
                          ? '1px solid var(--accent-save)' 
                          : '1px solid var(--accent-red)', 
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexDirection: isEn ? 'row' : 'row-reverse',
                        gap: '0.5rem'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                          <span style={{ 
                            color: isCorrect ? 'var(--accent-save)' : 'var(--accent-red)',
                            fontWeight: '600'
                          }}>
                            {optionText}
                          </span>
                          <span style={{ 
                            fontSize: '0.75rem', 
                            padding: '0.15rem 0.5rem', 
                            borderRadius: '100px', 
                            background: isCorrect 
                              ? (theme === 'light' ? 'rgba(0, 108, 76, 0.12)' : 'rgba(85, 214, 163, 0.15)')
                              : (theme === 'light' ? 'rgba(105, 0, 5, 0.12)' : 'rgba(255, 180, 171, 0.15)'),
                            color: isCorrect ? 'var(--accent-save)' : 'var(--accent-red)',
                            fontWeight: 'bold'
                          }}>
                            {isCorrect 
                              ? (isEn ? 'Correct' : 'صحيح') 
                              : (isEn ? 'Incorrect' : 'غير صحيح')}
                          </span>
                        </div>
                        <span style={{ 
                          fontSize: '0.8rem', 
                          color: isCorrect ? 'var(--accent-save)' : 'var(--text-muted)', 
                          fontWeight: 'bold' 
                        }}>
                          +{points} {isEn ? 'Points' : 'نقاط'}
                        </span>
                      </div>

                      {/* Educational Insight in Review */}
                      <div className="glass-panel accent-gold" style={{ 
                        fontSize: '0.82rem', 
                        color: 'var(--text-secondary)', 
                        padding: '0.5rem 0.75rem',
                        background: 'rgba(255, 255, 255, 0.01)',
                        marginTop: '0.25rem',
                        textAlign: isEn ? 'left' : 'right'
                      }}>
                        <span style={{ fontWeight: 'bold', color: 'var(--accent-gold)' }}>
                          {isEn ? 'Insight: ' : 'إضاءة: '}
                        </span>
                        {getFeedbackText(q.id, selectedOpt)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* -------------------- HIDDEN CERTIFICATE FOR PDF -------------------- */}
          <div style={{ position: 'absolute', left: '-9999px', top: '-9999px' }}>
            <div 
              ref={certificateRef} 
              style={{
                width: '1122px',
                height: '793px',
                padding: '50px 60px',
                boxSizing: 'border-box',
                background: '#ffffff',
                backgroundImage: 'radial-gradient(circle at center, #fbfbfb 0%, #f4f4f6 100%)',
                color: '#1a202c',
                fontFamily: isEn ? "'Inter', 'Segoe UI', sans-serif" : "Arial, 'Segoe UI', Tahoma, sans-serif",
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '18px solid #d4af37', // Luxury gold outer border
                boxShadow: 'inset 0 0 0 6px #1a202c', // Dark inner border line
                overflow: 'hidden'
              }}
            >
              {/* Elegant Corner Decorations */}
              {/* Top Left */}
              <div style={{ position: 'absolute', top: '15px', left: '15px', width: '30px', height: '30px', borderTop: '4px solid #d4af37', borderLeft: '4px solid #d4af37' }}></div>
              {/* Top Right */}
              <div style={{ position: 'absolute', top: '15px', right: '15px', width: '30px', height: '30px', borderTop: '4px solid #d4af37', borderRight: '4px solid #d4af37' }}></div>
              {/* Bottom Left */}
              <div style={{ position: 'absolute', bottom: '15px', left: '15px', width: '30px', height: '30px', borderBottom: '4px solid #d4af37', borderLeft: '4px solid #d4af37' }}></div>
              {/* Bottom Right */}
              <div style={{ position: 'absolute', bottom: '15px', right: '15px', width: '30px', height: '30px', borderBottom: '4px solid #d4af37', borderRight: '4px solid #d4af37' }}></div>

              {/* Watermark Logo Icon in center background */}
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                opacity: 0.04,
                pointerEvents: 'none',
                zIndex: 0
              }}>
                <svg width="450" height="450" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2L2 22h20L12 2zm0 3.99L19.53 19H4.47L12 5.99zM13 16h-2v2h2v-2zm0-6h-2v4h2v-4z" />
                </svg>
              </div>

              {/* Certificate Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 1, borderBottom: '2px solid #e2e8f0', paddingBottom: '15px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ background: '#d4af37', color: '#fff', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px' }}>
                    <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '24px', height: '24px' }}>
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z" />
                    </svg>
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold', color: '#1a202c', letterSpacing: '1px' }}>
                      {isEn ? 'HAYAT WEALTH MAP' : 'خريطة حياة للملاءة المالية'}
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: '#718096', textTransform: 'uppercase' }}>
                      {isEn ? 'Interactive Financial Intelligence Index' : 'المؤشر التفاعلي للوعي والجدارة المالية'}
                    </span>
                  </div>
                </div>
                
                <div style={{ textAlign: isEn ? 'right' : 'left' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#d4af37', border: '1px solid #d4af37', padding: '4px 10px', borderRadius: '4px' }}>
                    {isEn ? 'OFFICIAL DOCUMENT' : 'وثيقة معتمدة رسمياً'}
                  </span>
                </div>
              </div>

              {/* Main Body */}
              <div style={{ display: 'flex', flex: 1, gap: '40px', marginTop: '20px', zIndex: 1, alignItems: 'center' }}>
                
                {/* Certification Statement */}
                <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div>
                    <span style={{ textTransform: 'uppercase', fontSize: '0.85rem', color: '#718096', fontWeight: '600', letterSpacing: '2px', display: 'block', marginBottom: '5px' }}>
                      {isEn ? 'Certificate of Achievement' : 'شهادة إنجاز وجدارة مالية'}
                    </span>
                    <h2 style={{ margin: 0, fontSize: '2.2rem', color: '#1a202c', fontWeight: '800', lineHeight: '1.2' }}>
                      {isEn ? 'FINANCIAL PROFILE SUMMARY' : 'ملخص وملاءمة الملف المالي'}
                    </h2>
                  </div>

                  <p style={{ margin: 0, fontSize: '1rem', color: '#4a5568', lineHeight: '1.6' }}>
                    {isEn ? 'This is to officially certify that:' : 'تشهد منصة حياة للتمكين المالي والوعي الاستثماري بأن:'}
                  </p>

                  {/* Recipient Name Display */}
                  <div style={{ borderBottom: '2px solid #d4af37', padding: '5px 0', width: '90%' }}>
                    <span style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#1a202c', fontFamily: 'serif' }}>
                      {userName ? userName.trim() : (isEn ? 'Valued Participant' : 'شريك حياة المالي')}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.95rem', color: '#4a5568', lineHeight: '1.6' }}>
                    {isEn 
                      ? 'has successfully completed the 20-Question Financial Self-Assessment, evaluating core financial capabilities across Saving, Investing, Protection, and Future Retirement Planning.'
                      : 'قد أكمل بنجاح اختبار التقييم الذاتي المالي الشامل المكون من 20 سؤالاً تفصيلياً، وتم تحليل أهليته وتوجهاته السلوكية في مجالات الادخار، الاستثمار، الحماية والديون، والتخطيط للتقاعد.'}
                  </p>

                  {/* Achievement Persona Rank */}
                  <div style={{ display: 'flex', gap: '15px', alignItems: 'center', background: '#f7fafc', padding: '12px 20px', borderRadius: '12px', borderRight: isEn ? 'none' : '4px solid #d4af37', borderLeft: isEn ? '4px solid #d4af37' : 'none' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: '#718096', textTransform: 'uppercase', display: 'block' }}>
                        {isEn ? 'Achieved Financial Rank & Persona' : 'مرتبة الجدارة الشخصية المحققة'}
                      </span>
                      <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#d4af37' }}>
                        {personaLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Radar Chart Visualizer (Print Friendly) */}
                <div style={{ 
                  flex: 0.8, 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  background: '#fcfcfd', 
                  border: '1px solid #e2e8f0', 
                  borderRadius: '16px', 
                  padding: '20px',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
                }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#2d3748', marginBottom: '10px' }}>
                    {isEn ? 'Visual Capabilities Footprint' : 'بصمة القدرات والمهارات المالية'}
                  </span>
                  
                  {/* FIXED size Radar Chart for PDF rendering to avoid 0 width/height inside offscreen div */}
                  <RadarChart width={310} height={230} cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#2d3748', fontSize: 9, fontWeight: 'bold' }} />
                    <PolarRadiusAxis angle={90} domain={[0, 25]} tick={{ fill: '#718096', fontSize: 8 }} />
                    <Radar name="Score" dataKey="A" stroke="#d4af37" fill="#d4af37" fillOpacity={0.3} />
                  </RadarChart>

                  {/* Summary of scores inside the box */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', width: '100%', marginTop: '10px', borderTop: '1px solid #e2e8f0', paddingTop: '10px', fontSize: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 5px' }}>
                      <span style={{ color: '#718096' }}>{isEn ? 'Budgeting:' : 'الادخار:'}</span>
                      <span style={{ fontWeight: 'bold' }}>{results.categoryScores.budgeting}/25</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 5px' }}>
                      <span style={{ color: '#718096' }}>{isEn ? 'Investing:' : 'الاستثمار:'}</span>
                      <span style={{ fontWeight: 'bold' }}>{results.categoryScores.investing}/25</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 5px' }}>
                      <span style={{ color: '#718096' }}>{isEn ? 'Protection:' : 'الحماية:'}</span>
                      <span style={{ fontWeight: 'bold' }}>{results.categoryScores.protection}/25</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 5px' }}>
                      <span style={{ color: '#718096' }}>{isEn ? 'Future:' : 'التخطيط:'}</span>
                      <span style={{ fontWeight: 'bold' }}>{results.categoryScores.future}/25</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Certificate Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '20px', zIndex: 1, borderTop: '1px solid #e2e8f0', paddingTop: '15px' }}>
                {/* Left signature */}
                <div style={{ textAlign: 'center', width: '220px' }}>
                  <span style={{ fontFamily: 'cursive', fontSize: '1rem', color: '#4a5568', display: 'block', height: '24px', lineHeight: '24px' }}>
                    Hayat Wealth
                  </span>
                  <div style={{ borderTop: '1.5px solid #cbd5e0', marginTop: '8px', paddingTop: '4px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#4a5568', display: 'block' }}>
                      {isEn ? 'Hayat Certification Engine' : 'منصة حياة لتمكين الثروة'}
                    </span>
                    <span style={{ fontSize: '0.65rem', color: '#a0aec0' }}>
                      {isEn ? 'Issuer Entity' : 'جهة التقييم والإصدار'}
                    </span>
                  </div>
                </div>

                {/* Central Seal */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{
                    width: '75px',
                    height: '75px',
                    borderRadius: '50%',
                    border: '3px double #d4af37',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#fff8e6',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                    position: 'relative'
                  }}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="#d4af37">
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 15l-3-3 1.41-1.41L10 13.17l5.59-5.59L17 9l-7 7z" />
                    </svg>
                    <div style={{
                      position: 'absolute',
                      fontSize: '5px',
                      fontWeight: '900',
                      color: '#d4af37',
                      transform: 'rotate(-10deg)'
                    }}>
                      SEAL OF APPROVAL
                    </div>
                  </div>
                  <span style={{ fontSize: '0.65rem', color: '#718096', marginTop: '4px' }}>
                    ID: {Math.random().toString(36).substring(2, 9).toUpperCase()}
                  </span>
                </div>

                {/* Right signature */}
                <div style={{ textAlign: 'center', width: '220px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-around', fontSize: '0.75rem', color: '#2d3748', marginBottom: '4px' }}>
                    <div>
                      <span style={{ color: '#718096' }}>{isEn ? 'Score:' : 'الدرجة:'}</span>{' '}
                      <span style={{ fontWeight: 'bold' }}>{results.score}/100</span>
                    </div>
                    <div>
                      <span style={{ color: '#718096' }}>{isEn ? 'Time:' : 'الوقت:'}</span>{' '}
                      <span style={{ fontWeight: 'bold' }}>{formatTime(timer)}</span>
                    </div>
                  </div>
                  <div style={{ borderTop: '1.5px solid #cbd5e0', marginTop: '8px', paddingTop: '4px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#4a5568', display: 'block' }}>
                      {isEn ? 'Date of Issue:' : 'تاريخ الإصدار:'}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: '#718096' }}>
                      {new Date(results.completedAt || Date.now()).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}

    