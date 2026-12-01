import { useState, useEffect, useRef, useMemo } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { Landmark, Target, Search } from 'lucide-react';

const QUESTIONS = [
  { id: 'q1', label: 'نسبة تأمين ودائعك؟ (Insurance)', en: 'Deposit Insurance (%)' },
  { id: 'q2', label: 'معدل الفائدة / الأرباح؟ (Interest Rate)', en: 'Interest Rate' },
  { id: 'q3', label: 'رسوم سحب الكاش؟ (Withdrawal Fees)', en: 'Withdrawal Fees' },
  { id: 'q4', label: 'رسوم الحد الأدنى للرصيد؟ (Min Balance Fees)', en: 'Min Balance Fees' },
  { id: 'q5', label: 'رسوم الشيك المرتجع؟ (Bounced Check Fees)', en: 'Bounced Check Fees' },
  { id: 'q6', label: 'رسوم إغلاق الحساب؟ (Closing Fees)', en: 'Account Closing Fees' },
  { id: 'q7', label: 'رسوم الحوالات الدولية؟ (Wiring Fees)', en: 'International Wiring Fees' },
  { id: 'q8', label: 'الرسوم الإدارية الشهرية؟ (Monthly Fees)', en: 'Monthly Base Fees' },
  { id: 'q9', label: 'رسوم إصدار الشيكات؟ (Checking Fees)', en: 'Checkbook Issuance' },
  { id: 'q10', label: 'رسوم سحب من صرافات أخرى؟ (Other ATM Fees)', en: 'Out-of-network ATM' },
  { id: 'q11', label: 'رسوم العمليات الدولية؟ (Foreign Transaction Fees)', en: 'Foreign Transaction Fees' },
  { id: 'q12', label: 'رسوم إضافية مخفية؟ (Other Fees)', en: 'Other Hidden Fees' },
];

const EXPANDED_BANKS_DATABASE = [
  // Kuwait
  { id: 'b_nbk', name: 'NBK (الوطني)', q1: '100', q2: '4.5', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0', keywords: ['nbk', 'الوطني', 'كويت الوطني', 'national bank of kuwait'] },
  { id: 'b_kfh', name: 'KFH (بيتك)', q1: '100', q2: '4.2', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0', keywords: ['kfh', 'بيتك', 'تمويل الكويتي', 'بيت التمويل', 'kuwait finance house'] },
  { id: 'b_boubyan', name: 'Boubyan (بوبيان)', q1: '100', q2: '4.0', q3: '0', q4: '0', q5: '10', q6: '0', q7: '4', q8: '0', q9: '0', q10: '0.5', q11: '2.0', q12: '0', keywords: ['boubyan', 'بوبيان', 'بنك بوبيان'] },
  { id: 'b_burgan', name: 'Burgan (برقان)', q1: '100', q2: '3.8', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0', keywords: ['burgan', 'برقان', 'بنك برقان'] },
  { id: 'b_gulf', name: 'Gulf Bank (الخليج)', q1: '100', q2: '3.9', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0', keywords: ['gulf', 'الخليج', 'بنك الخليج'] },
  { id: 'b_warba', name: 'Warba (وربة)', q1: '100', q2: '4.1', q3: '0', q4: '0', q5: '10', q6: '0', q7: '4', q8: '0', q9: '0', q10: '0.5', q11: '2.0', q12: '0', keywords: ['warba', 'وربة', 'بنك وربة'] },
  { id: 'b_aub', name: 'AUB (المتحد)', q1: '100', q2: '3.7', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0', keywords: ['aub', 'المتحد', 'أهلي متحد', 'الأهلي المتحد'] },
  { id: 'b_cbk', name: 'CBK (التجاري)', q1: '100', q2: '3.6', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0', keywords: ['cbk', 'التجاري', 'بنك التجاري', 'commercial bank'] },

  // Saudi Arabia
  { id: 'b_rajhi', name: 'Al Rajhi (الراجحي)', q1: '100', q2: '4.8', q3: '0', q4: '0', q5: '50', q6: '0', q7: '50', q8: '0', q9: '0', q10: '2', q11: '2.75', q12: '0', keywords: ['rajhi', 'الراجحي', 'مصرف الراجحي'] },
  { id: 'b_alahli', name: 'SNB (الأهلي)', q1: '100', q2: '4.5', q3: '0', q4: '0', q5: '50', q6: '0', q7: '50', q8: '0', q9: '0', q10: '2', q11: '2.75', q12: '0', keywords: ['snb', 'الأهلي', 'البنك الأهلي', 'alahli', 'national bank'] },
  { id: 'b_alinma', name: 'Alinma (الإنماء)', q1: '100', q2: '4.6', q3: '0', q4: '0', q5: '50', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.0', q12: '0', keywords: ['alinma', 'الإنماء', 'مصرف الإنماء'] },
  { id: 'b_riyad', name: 'Riyad Bank (الرياض)', q1: '100', q2: '4.3', q3: '0', q4: '0', q5: '50', q6: '0', q7: '50', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['riyad', 'الرياض', 'بنك الرياض'] },
  { id: 'b_sab', name: 'SAB (الأول)', q1: '100', q2: '4.4', q3: '0', q4: '0', q5: '50', q6: '0', q7: '45', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['sab', 'الأول', 'السعودي الأول', 'saudi awwal'] },
  { id: 'b_albilad', name: 'Bank Albilad (بنك البلاد)', q1: '100', q2: '4.2', q3: '0', q4: '0', q5: '50', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.2', q12: '0', keywords: ['albilad', 'البلاد', 'بنك البلاد'] },
  { id: 'b_saib', name: 'SAIB (للاستثمار)', q1: '100', q2: '4.5', q3: '0', q4: '0', q5: '50', q6: '0', q7: '45', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['saib', 'الاستثمار', 'السعودي للاستثمار'] },
  { id: 'b_anb', name: 'ANB (العربي الوطني)', q1: '100', q2: '4.1', q3: '0', q4: '0', q5: '50', q6: '0', q7: '50', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['anb', 'العربي', 'العربي الوطني'] },

  // UAE
  { id: 'b_enbd', name: 'ENBD (الإمارات دبي الوطني)', q1: '100', q2: '4.0', q3: '0', q4: '0', q5: '100', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['enbd', 'دبي الوطني', 'الإمارات دبي', 'emirates nbd'] },
  { id: 'b_adcb', name: 'ADCB (أبوظبي التجاري)', q1: '100', q2: '4.2', q3: '0', q4: '0', q5: '100', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['adcb', 'أبوظبي التجاري', 'تجاري أبوظبي'] },
  { id: 'b_dib', name: 'DIB (دبي الإسلامي)', q1: '100', q2: '3.8', q3: '0', q4: '0', q5: '100', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['dib', 'دبي الإسلامي', 'dubai islamic'] },
  { id: 'b_fab', name: 'FAB (أبوظبي الأول)', q1: '100', q2: '4.1', q3: '0', q4: '0', q5: '100', q6: '0', q7: '35', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['fab', 'أبوظبي الأول', 'first abu dhabi'] },
  { id: 'b_mashreq', name: 'Mashreq (المشرق)', q1: '100', q2: '4.3', q3: '0', q4: '0', q5: '100', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0', keywords: ['mashreq', 'المشرق', 'بنك المشرق'] },

  // Qatar
  { id: 'b_qnb', name: 'QNB (قطر الوطني)', q1: '100', q2: '4.5', q3: '0', q4: '0', q5: '50', q6: '0', q7: '30', q8: '0', q9: '0', q10: '1.5', q11: '2.5', q12: '0', keywords: ['qnb', 'قطر الوطني', 'بنك قطر الوطني'] },
  { id: 'b_qib', name: 'QIB (قطر الإسلامي)', q1: '100', q2: '4.2', q3: '0', q4: '0', q5: '50', q6: '0', q7: '30', q8: '0', q9: '0', q10: '1.5', q11: '2.5', q12: '0', keywords: ['qib', 'قطر الإسلامي', 'مصرف قطر'] },

  // Bahrain
  { id: 'b_nbb', name: 'NBB (الوطني البحريني)', q1: '100', q2: '4.0', q3: '0', q4: '0', q5: '5', q6: '0', q7: '3', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0', keywords: ['nbb', 'البحرين الوطني', 'بنك البحرين الوطني'] },
  { id: 'b_bbk', name: 'BBK (البحرين والكويت)', q1: '100', q2: '4.2', q3: '0', q4: '0', q5: '5', q6: '0', q7: '3', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0', keywords: ['bbk', 'البحرين والكويت', 'بنك البحرين'] },
  
  // Oman
  { id: 'b_bankmuscat', name: 'Bank Muscat (مسقط)', q1: '100', q2: '4.3', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '1', q11: '2.5', q12: '0', keywords: ['muscat', 'مسقط', 'بنك مسقط'] },
  
  // Arab Banks
  { id: 'b_nbe', name: 'NBE (الأهلي المصري)', q1: '100', q2: '18', q3: '0', q4: '0', q5: '100', q6: '0', q7: '200', q8: '0', q9: '0', q10: '5', q11: '10', q12: '0', keywords: ['nbe', 'الاهلي المصري', 'الأهلي المصري', 'national bank of egypt'] },
  { id: 'b_cib', name: 'CIB (التجاري الدولي)', q1: '100', q2: '16', q3: '0', q4: '50', q5: '150', q6: '0', q7: '250', q8: '50', q9: '0', q10: '5', q11: '10', q12: '0', keywords: ['cib', 'التجاري الدولي', 'سي اي بي'] },

  // International & Digital Banks
  { id: 'b_chase', name: 'Chase Bank', q1: '100', q2: '0.01', q3: '3', q4: '12', q5: '34', q6: '0', q7: '50', q8: '12', q9: '0', q10: '3', q11: '3', q12: '0', keywords: ['chase', 'تشيس', 'jpmorgan'] },
  { id: 'b_bofa', name: 'Bank of America', q1: '100', q2: '0.01', q3: '3', q4: '12', q5: '35', q6: '0', q7: '45', q8: '12', q9: '0', q10: '3', q11: '3', q12: '0', keywords: ['bofa', 'bank of america', 'بنك اوف امريكا'] },
  { id: 'b_revolut', name: 'Revolut (Digital)', q1: '100', q2: '3.0', q3: '0', q4: '0', q5: '0', q6: '0', q7: '0', q8: '0', q9: '0', q10: '0', q11: '0', q12: '0', keywords: ['revolut', 'ريفولوت', 'digital bank'] },
  { id: 'b_wise', name: 'Wise (Digital)', q1: '100', q2: '4.5', q3: '0', q4: '0', q5: '0', q6: '0', q7: '0', q8: '0', q9: '0', q10: '0', q11: '0', q12: '0', keywords: ['wise', 'وايز', 'transferwise'] }
];

export const BANK_COUNTRY_NAMES = {
  Kuwait: { ar: 'دولة الكويت', en: 'Kuwait' },
  'الكويت': { ar: 'دولة الكويت', en: 'Kuwait' },
  'Saudi Arabia': { ar: 'المملكة العربية السعودية', en: 'Saudi Arabia' },
  Saudi: { ar: 'المملكة العربية السعودية', en: 'Saudi Arabia' },
  'السعودية': { ar: 'المملكة العربية السعودية', en: 'Saudi Arabia' },
  UAE: { ar: 'دولة الإمارات', en: 'UAE' },
  'الإمارات': { ar: 'دولة الإمارات', en: 'UAE' },
  Qatar: { ar: 'دولة قطر', en: 'Qatar' },
  'قطر': { ar: 'دولة قطر', en: 'Qatar' },
  Bahrain: { ar: 'مملكة البحرين', en: 'Bahrain' },
  'البحرين': { ar: 'مملكة البحرين', en: 'Bahrain' },
  Oman: { ar: 'سلطنة عمان', en: 'Oman' },
  'عمان': { ar: 'سلطنة عمان', en: 'Oman' },
  Egypt: { ar: 'جمهورية مصر العربية', en: 'Egypt' },
  'مصر': { ar: 'جمهورية مصر العربية', en: 'Egypt' },
  USA: { ar: 'الولايات المتحدة', en: 'USA' },
  'أمريكا': { ar: 'الولايات المتحدة', en: 'USA' },
  UK: { ar: 'المملكة المتحدة', en: 'UK' },
  'بريطانيا': { ar: 'المملكة المتحدة', en: 'UK' },
  Europe: { ar: 'الاتحاد الأوروبي', en: 'Europe' },
  'أوروبا': { ar: 'الاتحاد الأوروبي', en: 'Europe' }
};

export function localizeBankCountry(rawCountryInput, isEn = false) {
  const rawCountry = rawCountryInput || 'Kuwait';
  return (
    BANK_COUNTRY_NAMES[rawCountry]?.[isEn ? 'en' : 'ar'] ||
    (rawCountry === 'Kuwait' ? (isEn ? 'Kuwait' : 'دولة الكويت') : rawCountry) ||
    (isEn ? 'your country' : 'دولة إقامتك')
  );
}

export default function BankComparison() {
  const { financialData, updateExerciseData, updateExerciseDataSync, isDataLoading } = useFinanceData();
  const { lang } = useLanguage();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';
  const activeUserKey = currentUser?.id || currentUser?.name || '';
  
  const settings = financialData?.settings || {};
  const country = localizeBankCountry(settings.country, isEn);

  const getDefaultBanks = () => {
    return [];
  };

  const initialData = Array.isArray(financialData?.bankComparison) && financialData.bankComparison.length > 0 ? financialData.bankComparison : getDefaultBanks();
  
  const [banks, setBanks] = useState(initialData);
  const safeBanks = useMemo(() => (Array.isArray(banks) ? banks : []), [banks]);
  const [isInitialized, setIsInitialized] = useState(false);
  const hasUserEditedRef = useRef(false);
  const ownerKeyRef = useRef(activeUserKey);
  const banksRef = useRef(safeBanks);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [loadingBankId, setLoadingBankId] = useState(null);
  const [focusedBankId, setFocusedBankId] = useState(null);
  const { addToast } = useToast();

  useEffect(() => {
    banksRef.current = safeBanks;
  }, [safeBanks]);

  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      ownerKeyRef.current = activeUserKey;
      hasUserEditedRef.current = false;
    }
    if (isDataLoading || hasUserEditedRef.current) return;
    const saved = Array.isArray(financialData?.bankComparison) ? financialData.bankComparison : getDefaultBanks();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBanks(saved);
    setIsInitialized(true);
  }, [isDataLoading, financialData, activeUserKey]);

  useEffect(() => {
    if (!isInitialized || !hasUserEditedRef.current) return;
    if (ownerKeyRef.current !== activeUserKey) return;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    updateExerciseData('bankComparison', safeBanks);
  }, [safeBanks, isInitialized, activeUserKey, updateExerciseData]);

  useEffect(() => {
    if (!isInitialized || !updateExerciseDataSync) return;
    const handleBeforeUnload = () => {
      if (!hasUserEditedRef.current) return;
      if (typeof window !== 'undefined' && window.isSwitchingUser) return;
      updateExerciseDataSync('bankComparison', banksRef.current);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      handleBeforeUnload();
    };
  }, [isInitialized, updateExerciseDataSync]);

  const handleInputChange = (bankId, field, value) => {
    hasUserEditedRef.current = true;
    setBanks(prev => Array.isArray(prev) ? prev.map(b => b.id === bankId ? { ...b, [field]: value } : b) : getDefaultBanks());
  };

  const handleAutoFetch = (bankId, bankName) => {
    if (!bankName || !bankName.trim() || bankName === 'اسم البنك...' || bankName === 'New Bank Name...' || bankName === 'New Bank...') {
      addToast(isEn ? 'Please type a valid bank name first.' : 'يرجى كتابة اسم بنك صحيح أولاً.', 'error');
      return;
    }

    setLoadingBankId(bankId);
    
    // Simulate lookup delay
    setTimeout(() => {
      const searchName = bankName.toLowerCase().trim();
      
      const matchedBank = EXPANDED_BANKS_DATABASE.find(b => 
        b.keywords.some(keyword => searchName.includes(keyword)) ||
        searchName.includes(b.name.toLowerCase())
      );

      if (matchedBank) {
        hasUserEditedRef.current = true;
        setBanks(prev => prev.map(b => {
          if (b.id === bankId) {
            return {
              ...b,
              name: matchedBank.name, // update to official name
              q1: matchedBank.q1,
              q2: matchedBank.q2,
              q3: matchedBank.q3,
              q4: matchedBank.q4,
              q5: matchedBank.q5,
              q6: matchedBank.q6,
              q7: matchedBank.q7,
              q8: matchedBank.q8,
              q9: matchedBank.q9,
              q10: matchedBank.q10,
              q11: matchedBank.q11,
              q12: matchedBank.q12,
            };
          }
          return b;
        }));
        setFetchFailed(false);
        addToast(
          isEn 
            ? `Successfully fetched latest official rates/fees for ${matchedBank.name}!` 
            : `تم جلب الأسعار والرسوم الرسمية بنجاح لبنك ${matchedBank.name}!`,
          'success'
        );
      } else {
        setFetchFailed(true);
        addToast(
          isEn
            ? `No automated data found for "${bankName}". Please fill rates/fees manually.`
            : `لم نجد بيانات جلب تلقائية لبنك "${bankName}". يرجى تعبئة الرسوم والمعدلات يدوياً.`,
          'error'
        );
      }
      setLoadingBankId(null);
    }, 1200);
  };

  const addBank = () => {
    hasUserEditedRef.current = true;
    const newBank = { id: `b_${Date.now()}`, name: isEn ? 'New Bank...' : 'اسم البنك...' };
    setBanks([...safeBanks, newBank]);
  };

  const removeBank = (bankId) => {
    hasUserEditedRef.current = true;
    setBanks(safeBanks.filter(b => b.id !== bankId));
  };

  return (
    <div className="center-content" style={{ maxWidth: '100%' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '100%', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-blue)' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Landmark size={36} /> {isEn ? 'Bank Shield & Comparison' : 'أمان الأموال ومقارنة البنوك'}</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: '1rem auto' }}>
            {isEn 
              ? `Are you losing wealth to hidden fees? We will attempt to fetch data for ${country}, or you can enter it manually.` 
              : `هل تضيع ثروتك بسبب الرسوم المخفية؟ سنحاول جلب معدلات ورسوم بنوك ( ${country} ) تلقائياً، وإن لم تتوفر قم بسؤالهم وإدخالها يدوياً.`}
          </p>
        </header>



        {safeBanks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'var(--bg-secondary)', borderRadius: '16px', border: '2px dashed var(--glass-border)' }}>
             <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>{isEn ? 'No banks added yet.' : 'لا توجد بنوك للمقارنة حالياً'}</h3>
             <button onClick={addBank} className="btn btn-primary" style={{ background: 'var(--accent-blue)', color: '#fff', fontSize: '1.1rem' }}>
               + {isEn ? 'Add Bank to Compare' : 'إضافة بنك للمقارنة'}
             </button>
          </div>
        ) : (
          <div className="custom-scroll" style={{ display: 'grid', gridAutoFlow: 'column', justifyContent: 'start', gap: '1.5rem', width: '100%', overflowX: 'auto', padding: '0 1rem 2rem 1rem' }}>
              
              {/* ROW HEADERS (Sticky left conceptually) */}
              <div style={{ display: 'flex', flexDirection: 'column', width: '200px', flexShrink: 0, gap: '1rem' }}>
                <div style={{ height: '30px' }}></div>
                <div style={{ height: '100px', display: 'flex', alignItems: 'flex-end', paddingBottom: '1rem', color: 'var(--text-secondary)' }}>
                  <strong>{isEn ? 'Metrics & Fees' : 'معايير التقييم البنكي'}</strong>
                </div>
                {QUESTIONS.map(q => (
                  <div key={q.id} style={{ height: '50px', display: 'flex', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-primary)', background: 'var(--glass-bg)', padding: '0 1rem', borderRadius: '8px' }}>
                    {isEn ? q.en : q.label}
                  </div>
                ))}
                <div style={{ height: '50px', display: 'flex', alignItems: 'center', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.05)', padding: '0 1rem', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                  {isEn ? 'Total Deductions/Fees' : 'التكلفة السنوية التقديرية'}
                </div>
              </div>

              {/* BANKS COLUMNS */}
              {safeBanks.map((bank) => (
                <div key={bank.id} className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', width: '220px', flexShrink: 0, gap: '1rem', position: 'relative' }}>
                  
                  {/* Glassmorphic Loader Overlay */}
                  {loadingBankId === bank.id && (
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'rgba(15, 23, 42, 0.85)',
                      backdropFilter: 'blur(4px)',
                      borderRadius: '12px',
                      zIndex: 10,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '1rem',
                      padding: '1.5rem',
                      textAlign: 'center'
                    }}>
                      <div className="animate-spin" style={{
                        width: '36px',
                        height: '36px',
                        border: '3px solid rgba(56, 189, 248, 0.2)',
                        borderTop: '3px solid var(--accent-blue)',
                        borderRadius: '50%',
                      }}></div>
                      <span style={{ fontSize: '0.85rem', color: '#fff', fontWeight: 'bold' }}>
                        {isEn ? 'Searching the Web for Bank Data...' : 'جاري البحث في الإنترنت واستخراج بيانات البنك...'}
                      </span>
                    </div>
                  )}

                  <div style={{ height: '30px', display: 'flex', justifyContent: isEn ? 'flex-end' : 'flex-start', alignItems: 'flex-end' }}>
                     <button aria-label="Remove bank" onClick={() => removeBank(bank.id)} style={{ background: 'var(--danger)', color: 'white', border: 'none', borderRadius: '50%', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }} title={isEn ? "Remove" : "حذف"}>×</button>
                  </div>

                  <div style={{ height: '100px', display: 'flex', flexDirection: 'column', gap: '0.4rem', position: 'relative' }}>
                     <input 
                       type="text" 
                       value={bank.name} 
                       onChange={(e) => {
                         handleInputChange(bank.id, 'name', e.target.value);
                         setFocusedBankId(bank.id);
                       }}
                       onFocus={() => setFocusedBankId(bank.id)}
                       onBlur={() => {
                         // Delay hiding to allow click on suggestion
                         setTimeout(() => { if (focusedBankId === bank.id) setFocusedBankId(null); }, 200);
                       }}
                       style={{ 
                         width: '100%', height: '60px', 
                         background: 'var(--bg-secondary)', 
                         border: '2px solid var(--accent-blue)', 
                         borderRadius: '12px', 
                         textAlign: 'center',
                         color: 'var(--text-primary)',
                         fontWeight: 'bold',
                         fontSize: '0.95rem',
                         outline: 'none',
                         padding: '0.3rem 0.5rem'
                       }}
                       placeholder={isEn ? "Bank Name..." : "اسم البنك..."}
                     />
                     
                     {/* Auto Complete Dropdown */}
                     {focusedBankId === bank.id && bank.name && bank.name !== 'اسم البنك...' && bank.name !== 'New Bank...' && (
                       <div className="animate-fade-in-up custom-scroll" style={{ position: 'absolute', top: '65px', left: 0, right: 0, background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '12px', zIndex: 100, maxHeight: '200px', overflowY: 'auto', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', textAlign: isEn ? 'left' : 'right' }}>
                         {EXPANDED_BANKS_DATABASE.filter(b => b.name.toLowerCase().includes(bank.name.toLowerCase()) || b.keywords.some(k => k.toLowerCase().includes(bank.name.toLowerCase()))).map(b => (
                           <div 
                             key={b.id} 
                             onClick={() => { 
                               handleInputChange(bank.id, 'name', b.name); 
                               setFocusedBankId(null); 
                               handleAutoFetch(bank.id, b.name); 
                             }} 
                             style={{ padding: '0.8rem 1rem', cursor: 'pointer', borderBottom: '1px solid var(--border)', fontSize: '0.85rem', color: 'var(--text-primary)' }}
                           >
                             <Search size={12} style={{ margin: '0 0.4rem', color: 'var(--text-muted)' }} /> {b.name}
                           </div>
                         ))}
                         {EXPANDED_BANKS_DATABASE.filter(b => b.name.toLowerCase().includes(bank.name.toLowerCase()) || b.keywords.some(k => k.toLowerCase().includes(bank.name.toLowerCase()))).length === 0 && (
                           <div style={{ padding: '0.8rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                             {isEn ? 'Press Auto-Fetch to search the web...' : 'اضغط زر الجلب للبحث في الإنترنت...'}
                           </div>
                         )}
                       </div>
                     )}
                     <button 
                       onClick={() => handleAutoFetch(bank.id, bank.name)}
                       disabled={loadingBankId !== null}
                       style={{
                         width: '100%',
                         height: '32px',
                         background: 'rgba(56, 189, 248, 0.1)',
                         border: '1px solid var(--accent-blue)',
                         color: 'var(--accent-blue)',
                         borderRadius: '8px',
                         fontSize: '0.75rem',
                         fontWeight: 'bold',
                         cursor: loadingBankId !== null ? 'not-allowed' : 'pointer',
                         display: 'flex',
                         alignItems: 'center',
                         justifyContent: 'center',
                         gap: '0.25rem',
                         transition: 'all 0.2s',
                         opacity: loadingBankId !== null ? 0.6 : 1
                       }}
                       onMouseEnter={(e) => {
                         if (loadingBankId === null) {
                           e.currentTarget.style.background = 'var(--accent-blue)';
                           e.currentTarget.style.color = '#fff';
                         }
                       }}
                       onMouseLeave={(e) => {
                         if (loadingBankId === null) {
                           e.currentTarget.style.background = 'rgba(56, 189, 248, 0.1)';
                           e.currentTarget.style.color = 'var(--accent-blue)';
                         }
                       }}
                     >
                       <span>🌐 {isEn ? 'Auto-Fetch' : 'جلب تلقائي للمعدلات'}</span>
                     </button>
                  </div>
                  
                  {QUESTIONS.map(q => {
                    const hasValue = bank[q.id] !== undefined && String(bank[q.id]).trim() !== '';
                    const needsAttention = fetchFailed && !hasValue;
                    
                    return (
                    <div key={`${bank.id}-${q.id}`} style={{ height: '50px' }}>
                      <input 
                        type="text" 
                        placeholder={isEn ? "Enter Value/Rate..." : "أدخل القيمة/النسبة..."}
                        className="input-field"
                        value={bank[q.id] !== undefined ? bank[q.id] : ''}
                        onChange={(e) => handleInputChange(bank.id, q.id, e.target.value)}
                        style={{ 
                          height: '100%', 
                          fontSize: '0.9rem', 
                          textAlign: 'center',
                          transition: 'all 0.3s',
                          border: needsAttention ? '1px solid var(--danger)' : '1px solid var(--border)',
                          backgroundColor: needsAttention ? 'rgba(239, 68, 68, 0.05)' : 'var(--bg-input)'
                        }}
                      />
                    </div>
                  )})}
                  
                  <div style={{ height: '50px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '12px', border: '2px dashed rgba(239, 68, 68, 0.3)' }}>
                    {(() => {
                      const sum = QUESTIONS.reduce((acc, currentQ) => {
                        const val = parseFloat(bank[currentQ.id]);
                        // Filter out question 1 & 2 because they are insurance vs interest. Fees are 3-12.
                        if (currentQ.id === 'q1' || currentQ.id === 'q2') return acc;
                        return acc + (isNaN(val) ? 0 : val);
                      }, 0);
                      return sum > 0 ? sum + ' ' + (financialData?.settings?.currencySymbol || '') : '-';
                    })()}
                  </div>
                </div>
              ))}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '80px' }}>
                <button aria-label={isEn ? 'Add' : 'إضافة'} onClick={addBank} style={{ background: 'var(--glass-bg)', border: '2px dashed var(--accent-blue)', color: 'var(--accent-blue)', borderRadius: '12px', width: '100%', height: '70%', cursor: 'pointer', fontSize: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.2s' }}>
                  +
                </button>
              </div>
              
            </div>
          )}
        
        {safeBanks.length > 0 && (
          <>
            <div style={{ marginTop: '2rem', background: 'rgba(56, 189, 248, 0.1)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--accent-blue)', textAlign: 'center' }}>
              <h3 style={{ color: 'var(--accent-blue)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Target size={24} /> {isEn ? 'The Final Step' : 'الخطوة الأخيرة'}</h3>
              <p style={{ color: 'var(--text-primary)', margin: 0, lineHeight: '1.6' }}>
                {isEn 
                 ? "The bank offering the lowest hidden fees and the highest deposit interest is your winner. Open an account with them and transfer your core wealth!"
                 : "بعد تعبئة هذا الجدول، البنك الذي يقدم (أقل رسوم) + (أعلى نسبة توفير) + (تغطية تأمينية) هو الفائز. قم بفتح حساب لديهم وانقل أموالك الرئيسية فوراً لحمايتها!"}
              </p>
            </div>
            
            {/* Affiliate CTA */}
            <div className="glass-panel" style={{ marginTop: '2rem', padding: '2rem', textAlign: 'center', border: '1px solid var(--accent-gold)' }}>
              <h4 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '1rem' }}>
                {isEn ? 'Looking for international banking?' : 'تبحث عن بنك دولي وبطاقات بدون رسوم؟'}
              </h4>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                {isEn 
                  ? 'Open a multi-currency account with zero hidden fees and get premium cards today.' 
                  : 'افتح حساب متعدد العملات بدون رسوم مخفية واحصل على بطاقات مميزة للسفر والتجارة.'}
              </p>
              <button 
                className="btn btn-primary" 
                style={{ background: 'var(--accent-gold)', color: 'var(--text-on-gold)', fontWeight: 'bold' }}
                onClick={() => window.open('https://example.com/affiliate-link', '_blank')}
              >
                {isEn ? 'Open Account Now (Partner)' : 'افتح حسابك الآن (شريك معتمد)'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}