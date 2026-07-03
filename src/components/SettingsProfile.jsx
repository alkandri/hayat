import { useState, useEffect } from 'react';
import { useFinanceData } from '../context/FinanceContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Check, Save, FolderUp, RefreshCw, Lock, HelpCircle } from 'lucide-react';
import { downloadCSVBackup } from '../utils/exportData';
import ProTag from './ui/ProTag';
import { getGeminiKey } from '../config/constants';
const COUNTRIES_CURRENCIES = [
  { country_en: 'Kuwait', country_ar: 'الكويت', currency: 'dinars', sym: 'KWD' },
  { country_en: 'Saudi Arabia', country_ar: 'السعودية', currency: 'riyals', sym: 'SAR' },
  { country_en: 'UAE', country_ar: 'الإمارات', currency: 'dirhams', sym: 'AED' },
  { country_en: 'USA', country_ar: 'أمريكا', currency: 'dollars', sym: 'USD' },
  { country_en: 'UK', country_ar: 'بريطانيا', currency: 'pounds', sym: 'GBP' },
  { country_en: 'Europe', country_ar: 'أوروبا', currency: 'euros', sym: 'EUR' },
  { country_en: 'Egypt', country_ar: 'مصر', currency: 'pounds', sym: 'EGP' },
  { country_en: 'Qatar', country_ar: 'قطر', currency: 'riyals', sym: 'QAR' },
  { country_en: 'Bahrain', country_ar: 'البحرين', currency: 'dinars', sym: 'BHD' },
  { country_en: 'Oman', country_ar: 'عمان', currency: 'riyals', sym: 'OMR' }
];

const SliderWithTooltip = ({ min, max, value, onChange, color = 'var(--accent-protect)', isEn }) => {
  const [dragging, setDragging] = useState(false);
  const isZero = value === 0 || value === null || value === undefined;
  const displayVal = isZero ? '—' : value;
  const effectiveValForPct = isZero ? min : value;
  const rawPct = ((effectiveValForPct - min) / (max - min)) * 100;
  const pct = isEn ? rawPct : 100 - rawPct;
  return (
    <div style={{ position: 'relative', paddingTop: '2rem', marginTop: '0.25rem' }}>
      <div style={{
        position: 'absolute',
        top: 0,
        left: `calc(${pct}% - 18px)`,
        background: color,
        color: '#fff',
        borderRadius: '8px',
        padding: '2px 8px',
        fontSize: '0.82rem',
        fontWeight: 'bold',
        pointerEvents: 'none',
        transition: dragging ? 'none' : 'left 0.1s ease',
        boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
        whiteSpace: 'nowrap',
        zIndex: 2
      }}>
        {displayVal}
        <div style={{
          position: 'absolute',
          bottom: '-5px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 0,
          height: 0,
          borderLeft: '5px solid transparent',
          borderRight: '5px solid transparent',
          borderTop: `5px solid ${color}`
        }} />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={effectiveValForPct}
        onMouseDown={() => setDragging(true)}
        onMouseUp={() => setDragging(false)}
        onTouchStart={() => setDragging(true)}
        onTouchEnd={() => setDragging(false)}
        onChange={e => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: color }}
      />
    </div>
  );
};

export default function SettingsProfile() {
  const { financialData, updateExerciseData, exportData, importData, clearFinancialData, loadDemoFinancialData } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const { currentUser, logout } = useAuth();
  const { theme, setSpecificTheme } = useTheme();
  const isEn = lang === 'en';
  const [isFxLoading, setIsFxLoading] = useState(false);
  const [showApiHelp, setShowApiHelp] = useState(false);

  const defaultProfile = {
    firstName: currentUser?.name || '',
    charity: '',
    country: 'Kuwait',
    currency: 'dinars',
    currencySymbol: 'KWD',
    fxRate: 0.30173,
    age: 0,
    retirementAge: 0,
    investReturn: 0,
    risk: 'moderate',
    monthlyExpenses: 0,
    lifeInsurance: 0,
    dependents: 0,
    primaryGoal: '',
    taxDeadline: '',
    eduProgram: '',
    fedTax: 0,
    stateTax: 0,
    ssTax: 0,
    otherTax: 0,
    hasTaxes: false,
    isProfileComplete: false,
    lockTimeout: 3,
    sidebarPinned: false
  };

  const p = financialData?.settings && financialData.settings.isProfileComplete !== undefined ? financialData.settings : defaultProfile;

  const [form, setForm] = useState({
    ...p,
    firstName: currentUser?.name || p.firstName || '',
    aiApiKey: localStorage.getItem(getGeminiKey(currentUser?.name)) || ''
  });

  const setSettings = (field, val) => {
    const numericFields = ['fxRate', 'age', 'retirementAge', 'investReturn', 'monthlyExpenses', 'lifeInsurance', 'dependents', 'fedTax', 'stateTax', 'ssTax', 'otherTax', 'lockTimeout'];
    if (numericFields.includes(field) && typeof val === 'number') {
      val = Math.max(0, val);
    }
    setForm(prev => ({ ...prev, [field]: val }));
  };

  useEffect(() => {
    const fetchFx = async () => {
      if(!form.currencySymbol) return;
      if(form.currencySymbol === 'USD') {
        setForm(prev => prev.fxRate !== 1 ? { ...prev, fxRate: 1 } : prev);
        return;
      }
      setIsFxLoading(true);
      try {
        let rateVsUsd = null;
        try {
          const res = await fetch(`https://economia.awesomeapi.com.br/json/last/USD-${form.currencySymbol}`);
          const data = await res.json();
          const pairKey = `USD${form.currencySymbol}`;
          if (data && data[pairKey] && data[pairKey].bid) {
            rateVsUsd = Number(data[pairKey].bid);
          }
        } catch {
          console.warn("Primary FX API failed, trying fallback...");
        }

        if (!rateVsUsd) {
          const res = await fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json`);
          const data = await res.json();
          const symLower = form.currencySymbol.toLowerCase();
          if (data && data.usd && data.usd[symLower]) {
            rateVsUsd = Number(data.usd[symLower]);
          }
        }

        if (rateVsUsd) {
          const calculatedRate = rateVsUsd.toFixed(5);
          setForm(prev => {
             if(prev.fxRate !== Number(calculatedRate)) {
                 return { ...prev, fxRate: Number(calculatedRate) };
             }
             return prev;
          });
        }
      } catch (err) {
        console.error("FX fetch failed", err);
      } finally {
        setIsFxLoading(false);
      }
    };
    fetchFx();
  }, [form.currencySymbol]);

  const handleSave = () => {
    const mashRegex = /(.)\1{2,}/; // catches aaa, bbb
    const letterSpaceRegex = /^[\p{L}\s]+$/u; // strict letters and spaces
    const noGarbageRegex = /[bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ]{5,}/; // English consonant mash
    const isGarbageWords = form.charity?.trim().split(/\s+/).some(w => {
      if (/^[\u0600-\u06FF]+$/.test(w)) return false; // Arabic words don't use english vowels
      return w.length > 4 && !/[aeiouyAEIOUY]/.test(w);
    });
    
    if (form.charity && form.charity.trim().length > 0) {
      const c = form.charity.trim();
      if (c.length < 3 || mashRegex.test(c) || !letterSpaceRegex.test(c) || noGarbageRegex.test(c) || isGarbageWords) {
        addToast(isEn ? "Please enter a valid charity name (letters only, no random characters)." : "يرجى إدخال اسم جمعية صحيح (حروف فقط، بدون رموز أو أحرف عشوائية).", 'error');
        return;
      }
    }
    if (form.retirementAge <= form.age) {
      addToast(isEn ? "Retirement age must be strictly greater than your current age." : "سن التقاعد المستهدف يجب أن يكون أكبر من عمرك الحالي.", 'error');
      return;
    }

    updateExerciseData('settings', { ...form, firstName: currentUser?.name || form.firstName, isProfileComplete: true });
    
    // Sync the Gemini API key to local storage for the AI Advisor to read
    if (form.aiApiKey !== undefined) {
      localStorage.setItem(getGeminiKey(currentUser?.name), form.aiApiKey);
      window.dispatchEvent(new Event('storage'));
    }

    addToast(isEn ? 'Settings saved successfully' : 'تم حفظ الإعدادات بنجاح', 'success');
  };

  const handleExportData = () => {
    exportData(); // Export JSON
    downloadCSVBackup(financialData); // Export CSV
  };

  const handleImportData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fileReader = new FileReader();
    fileReader.readAsText(file, "UTF-8");
    fileReader.onload = evt => {
      const success = importData(evt.target.result);
      if (success) {
        addToast(isEn ? "Data restored successfully." : "تم استعادة البيانات بنجاح.", 'success');
      } else {
        addToast(isEn ? "Error parsing backup file." : "خطأ في قراءة ملف النسخة الاحتياطية.", 'error');
      }
    };
  };

  // Compute FI Target
  const annualExp = (form.monthlyExpenses || 0) * 12;
  const fiNum = annualExp * 25;
  const yearsLeft = Math.max(0, (form.retirementAge || 60) - (form.age || 30));

  const formatCurrency = (n) => {
    if (!n) return `0 ${form.currencySymbol}`;
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M ${form.currencySymbol}`;
    if (n >= 1000) return `${Math.round(n).toLocaleString()} ${form.currencySymbol}`;
    return `${Math.round(n)} ${form.currencySymbol}`;
  };

  // Completion %
  const reqFields = ['firstName', 'country', 'currency', 'age', 'retirementAge', 'investReturn', 'monthlyExpenses'];
  const settingsFilled = reqFields.filter(f => {
    if (form[f] === '' || form[f] === 0 || form[f] === undefined || form[f] === null) return false;
    if (financialData?.settings?.isProfileComplete) return true;
    
    // Ignore default values so progress starts at 0%
    if (f === 'firstName' && form[f] === (currentUser?.name || '')) return false;
    if (f === 'country' && form[f] === 'Kuwait') return false;
    if (f === 'currency' && form[f] === 'dinars') return false;
    if (f === 'age' && form[f] === 30) return false;
    if (f === 'retirementAge' && form[f] === 60) return false;
    if (f === 'investReturn' && form[f] === 9.5) return false;
    
    return true;
  }).length;

  const incData = financialData?.incomeStatement || {};
  const incBase = incData.income || {};
  const customIncJob = incData.custom?.incJob || [];
  const customIncOther = incData.custom?.incOther || [];
  const hasIncome = Object.values(incBase).some(v => Number(v) > 0) ||
                    customIncJob.some(i => Number(i.value) > 0) ||
                    customIncOther.some(i => Number(i.value) > 0);
  const incomeFilled = hasIncome ? 10 : 0;

  const bsData = financialData?.balanceSheet || {};
  const bsAssets = bsData.assets || {};
  const bsLiabs = bsData.liabilities || {};
  const customA = bsData.customAssets || [];
  const customL = bsData.customLiabs || [];
  const foreignA = bsData.foreignAssets || [];
  const hasAssets = Object.values(bsAssets).some(v => Number(v) > 0) ||
                    customA.some(i => Number(i.amount) > 0) ||
                    foreignA.some(i => Number(i.amount) > 0);
  const hasLiabilities = Object.values(bsLiabs).some(v => Number(v) > 0) ||
                         customL.some(i => Number(i.amount) > 0);
  const hasExtra = Number(bsData.life_ins_payout) > 0 || (bsData.efTarget !== undefined && Number(bsData.efTarget) > 0 && bsData.efTarget !== 6);
  const bsFilled = (hasAssets || hasLiabilities || hasExtra) ? 22 : 0;

  const pct = Math.round(((settingsFilled + incomeFilled + bsFilled) / 39) * 100);



  return (
    <div className="center-content" style={{ paddingBottom: '4rem', textAlign: isEn ? 'left' : 'right' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '960px' }}>
        
        <header style={{ marginBottom: '2rem' }}>
           <h2 style={{ fontSize: '2rem', color: 'var(--text-primary)' }}>
             {isEn ? 'Your Financial Profile' : 'ملفك المالي الشخصي'}
           </h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
             {isEn 
               ? 'Set your base profile once. All modules automatically pull from these settings.'
               : 'قم بإعداد ملفك الأساسي لمرة واحدة. كافة التمارين تسحب بياناتك من هنا.'}
           </p>
        </header>

        {/* FI CARD */}
        <div className="glass-panel" style={{ 
          marginBottom: '2rem', padding: '1.5rem 2rem', display: 'flex', flexWrap: 'wrap', gap: '2rem', 
          justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, rgba(62,207,142,0.08), rgba(99,179,237,0.06))',
          border: '1px solid rgba(62,207,142,0.3)', flexDirection: isEn ? 'row' : 'row-reverse'
        }}>
          <div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Financial Independence Number' : 'مبلغ الاستقلال المالي'}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, color: 'var(--accent-save)' }}>
              {formatCurrency(fiNum)}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Annual expenses × 25 (4% safe withdrawal rule)' : 'النفقات السنوية × 25 (قاعدة السحب الآمن 4%)'}</div>
          </div>
          <div style={{ textAlign: isEn ? 'right' : 'left', minWidth: '200px' }}>
            <div style={{ 
              display: 'inline-block', padding: '0.4rem 1rem', background: 'rgba(99,179,237,0.1)', 
              border: '1px solid rgba(99,179,237,0.3)', borderRadius: '20px', color: 'var(--accent-protect)',
              fontFamily: 'var(--font-mono)', fontSize: '0.9rem', marginBottom: '0.5rem'
            }}>
              {yearsLeft} {isEn ? 'yrs to retirement' : 'سنة للتقاعد'}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
              <span>{isEn ? 'Profile complete' : 'اكتمال الملف'}</span>
              <span>{pct}%</span>
            </div>
            <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden' }}>
               <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-protect), var(--accent-save))', transition: 'width 0.5s ease' }}></div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
          {/* Identity */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
               {isEn ? 'Identity & Preferences' : 'الهوية والتفضيلات'}
             </h4>
             <div style={{ marginBottom: '1rem' }}>
               <label className="form-label">{isEn ? 'First and Last Name' : 'الاسم الأول والأخير'}</label>
               <input className="input-field" type="text" value={currentUser?.name || ''} disabled style={{ background: 'var(--glass-bg, #f1f5f9)', opacity: 0.7 }} />
             </div>
             <div style={{ marginBottom: '1.5rem' }}>
               <label className="form-label">{isEn ? 'Favorite charity' : 'الجمعية الخيرية المفضلة'}</label>
               <input className="input-field" type="text" placeholder={isEn ? "e.g. Direct-aid" : "مثال : العون المباشر"} value={form.charity} onChange={e => setSettings('charity', e.target.value.replace(/[^a-zA-Z\u0600-\u06FF\s-]/g, ''))} />
             </div>
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border)' }}>
               <div>
                 <div style={{ fontSize: '0.95rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{isEn ? 'Push Notifications' : 'إشعارات المتصفح'}</div>
                 <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Receive price alerts when not active' : 'تلقي تنبيهات الأسعار حتى عند إغلاق التطبيق'}</div>
               </div>
               <label style={{ position: 'relative', display: 'inline-block', width: '50px', height: '28px' }}>
                 <input 
                   type="checkbox" 
                   checked={form.enablePushNotifications !== false} 
                   onChange={e => {
                     setSettings('enablePushNotifications', e.target.checked);
                     if (e.target.checked && 'Notification' in window) {
                       Notification.requestPermission();
                     }
                   }} 
                   style={{ opacity: 0, width: 0, height: 0 }} 
                 />
                 <span style={{
                   position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                   backgroundColor: form.enablePushNotifications !== false ? 'var(--accent-make)' : 'var(--text-muted)',
                   transition: '.4s', borderRadius: '34px'
                 }}>
                   <span style={{
                     position: 'absolute', content: '""', height: '20px', width: '20px', left: form.enablePushNotifications !== false ? (isEn ? '26px' : '4px') : (isEn ? '4px' : '26px'), bottom: '4px',
                     backgroundColor: 'white', transition: '.4s', borderRadius: '50%'
                   }}></span>
                 </span>
               </label>
             </div>

             <div style={{ marginTop: '1.5rem' }}>
               <label className="form-label">{isEn ? 'Application Theme' : 'مظهر التطبيق'}</label>
               <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginTop: '0.5rem' }}>
                 {[
                   { id: 'dark', labelEn: 'Dark', labelAr: 'داكن' },
                   { id: 'light', labelEn: 'Light', labelAr: 'فاتح' },
                   { id: 'executive', labelEn: 'Executive', labelAr: 'متميز (برو)' }
                 ].map(t => (
                   <button
                     key={t.id}
                     onClick={() => setSpecificTheme(t.id)}
                     style={{
                       padding: '0.5rem', borderRadius: '8px', 
                       border: theme === t.id ? '1px solid var(--accent-gold)' : '1px solid var(--border)',
                       background: theme === t.id ? 'rgba(212, 175, 55, 0.1)' : 'var(--bg-input)', 
                       color: 'var(--text-primary)',
                       cursor: 'pointer', fontSize: '0.85rem'
                     }}
                     className="hover-effect"
                   >
                     {isEn ? t.labelEn : t.labelAr}
                   </button>
                 ))}
               </div>
             </div>

             <div style={{ marginTop: '1.5rem' }}>
                <label style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  <span>{isEn ? 'Screen Lock Timeout (Minutes)' : 'مدة قفل الشاشة (بالدقائق)'}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? '1 - 15' : '1 - 15'}</span>
                </label>
                <SliderWithTooltip min={1} max={15} value={form.lockTimeout || 3} onChange={v => setSettings('lockTimeout', v)} color="var(--accent-protect)" isEn={isEn} />
             </div>
          </div>

          {/* Location & Currency */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
               {isEn ? 'Location & Currency' : 'الموقع والعملة'}
             </h4>
             <div style={{ marginBottom: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
               <div>
                  <label className="form-label">{isEn ? 'Country' : 'البلد'}</label>
                  <select className="input-field" value={form.country} onChange={e => {
                      const selectedCtry = e.target.value;
                      const matched = COUNTRIES_CURRENCIES.find(c => c.country_en === selectedCtry || c.country_ar === selectedCtry);
                      if (matched && matched.sym !== form.currencySymbol) {
                        const proceed = window.confirm(
                           isEn 
                           ? "Changing your currency will NOT automatically convert your previously saved financial numbers across the dashboard. Proceed?" 
                           : "تغيير العملة لن يقوم بتحويل أرقامك المالية السابقة في البرنامج تلقائياً. هل أنت متأكد من المتابعة؟"
                        );
                        if (!proceed) return;
                        setSettings('country', selectedCtry);
                        setSettings('currencySymbol', matched.sym);
                        setSettings('currency', matched.currency);
                      } else {
                        setSettings('country', selectedCtry);
                      }
                  }}>
                    {COUNTRIES_CURRENCIES.map(c => (
                      <option key={c.country_en} value={c.country_en}>{isEn ? c.country_en : c.country_ar}</option>
                    ))}
                  </select>
               </div>
               <div>
                  <label className="form-label">{isEn ? 'Currency' : 'العملة'}</label>
                  <input className="input-field" type="text" value={form.currencySymbol} disabled style={{ background: 'var(--glass-bg, #f1f5f9)', opacity: 0.7 }} />
               </div>
             </div>
             <div>
               <label className="form-label">{isEn ? 'FX rate (1 Local = X USD)' : 'سعر الصرف (قيمة عملتك مقابل الدولار)'}</label>
               <div style={{ position: 'relative' }}>
                 <input className="input-field" type="number" min="0" step="0.01" value={form.fxRate || ''} disabled style={{ background: 'var(--glass-bg, #f1f5f9)', opacity: 0.7 }} />
                 {isFxLoading && <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)' }}>⏳</span>}
               </div>
             </div>
          </div>

          {/* PRO FEATURES TEASER */}
          <div className="glass-panel" style={{ padding: '1.5rem', border: '1px solid var(--accent-gold)' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
               {isEn ? 'Premium Features' : 'الميزات الإضافية'} <ProTag />
             </h4>
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '1rem', opacity: 0.7 }}>
               <div>
                 <div style={{ fontSize: '0.95rem', fontWeight: 'bold', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Lock size={14} color="var(--accent-gold)" /> {isEn ? 'Family Sync' : 'ربط حساب العائلة'}</div>
                 <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Sync your Dashboard with your spouse in real-time.' : 'مزامنة لوحة القيادة الخاصة بك مع شريك حياتك في الوقت الفعلي.'}</div>
               </div>
               <button className="btn-secondary" disabled style={{ opacity: 0.5 }}>{isEn ? 'Upgrade' : 'ترقية'}</button>
             </div>
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border)', opacity: 0.7 }}>
               <div>
                 <div style={{ fontSize: '0.95rem', fontWeight: 'bold', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Lock size={14} color="var(--accent-gold)" /> {isEn ? 'Live API Sync' : 'المزامنة الحية (API)'}</div>
                 <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Auto-update your stocks and crypto from live markets.' : 'تحديث أسعار الأسهم والعملات المشفرة تلقائياً من السوق المباشر.'}</div>
               </div>
               <button className="btn-secondary" disabled style={{ opacity: 0.5 }}>{isEn ? 'Upgrade' : 'ترقية'}</button>
             </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
          {/* Age & Retirement */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
               {isEn ? 'Age & Retirement' : 'العمر والتقاعد'}
             </h4>
             <div style={{ marginBottom: '1.5rem' }}>
               <label style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                 <span>{isEn ? 'Current age' : 'العمر الحالي'}</span>
                 <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? `${18}–${80}` : `${18}–${80}`}</span>
               </label>
               <SliderWithTooltip min={18} max={80} value={form.age} onChange={v => setSettings('age', v)} isEn={isEn} />
             </div>
             <div style={{ marginBottom: '1.5rem' }}>
               <label style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                 <span>{isEn ? 'Target retirement age' : 'سن التقاعد المستهدف'}</span>
                 <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? `${40}–${90}` : `${40}–${90}`}</span>
               </label>
               <SliderWithTooltip min={40} max={90} value={form.retirementAge} onChange={v => setSettings('retirementAge', v)} color="var(--accent-save)" isEn={isEn} />
             </div>
             <div>
               <label className="form-label">{isEn ? 'Expected investment return (%)' : 'عائد الاستثمار السنوي المتوقع (%)'}</label>
               <input className="input-field" type="number" min="0" step="0.1" value={form.investReturn} onChange={e => setSettings('investReturn', Number(e.target.value))} />
               <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{isEn ? 'Historical avg S&P 500 ≈ 9.5%' : 'المتوسط التاريخي لـ S&P 500 هو 9.5%'}</div>
             </div>
          </div>

          {/* Risk & Expenses */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
               {isEn ? 'Risk Profile & FI Base' : 'مستوى المخاطرة'}
             </h4>
             <div style={{ marginBottom: '1.5rem' }}>
               <label className="form-label">{isEn ? 'Risk Tolerance' : 'ما مدى تقبلك للمخاطر؟'}</label>
               <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                 {['conservative', 'moderate', 'aggressive'].map(r => {
                   const lbl = isEn ? r.charAt(0).toUpperCase() + r.slice(1) : (r === 'conservative' ? 'محافظ' : r === 'moderate' ? 'متوازن' : 'عالي المخاطر');
                   return (
                   <button 
                     key={r}
                     onClick={() => setSettings('risk', r)}
                     style={{ 
                       padding: '0.4rem 1rem', borderRadius: '20px', fontSize: '0.8rem', cursor: 'pointer',
                       border: `1px solid ${form.risk === r ? `var(--accent-${r === 'conservative' ? 'protect' : r === 'moderate' ? 'save' : 'make'})` : 'var(--border)'}`,
                       background: form.risk === r ? `rgba(${r === 'conservative' ? '99,179,237' : r === 'moderate' ? '62,207,142' : '246,173,85'}, 0.15)` : 'transparent',
                       color: form.risk === r ? `var(--accent-${r === 'conservative' ? 'protect' : r === 'moderate' ? 'save' : 'make'})` : 'var(--text-secondary)'
                     }}
                   >
                     {lbl}
                   </button>
                 )})}
               </div>
             </div>
             <div style={{ marginBottom: '1rem' }}>
               <label className="form-label">{isEn ? 'Estimated monthly expenses (for FI)' : 'الإنفاق الشهري المقدر (لحساب الاستقلال)'}</label>
               <input className="input-field" type="number" min="0" step="50" placeholder="1500" value={form.monthlyExpenses || ''} onChange={e => setSettings('monthlyExpenses', Number(e.target.value) || 0)} />
               <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{isEn ? 'Updates from Income Statement later' : 'سيتم المزامنة مع قائمة الدخل لاحقًا'}</div>
             </div>
             <div>
               <label className="form-label">{isEn ? 'Life insurance payout' : 'مبلغ تأمين الحياة (إن وجد)'}</label>
               <input className="input-field" type="number" min="0" step="1000" placeholder="50000" value={form.lifeInsurance === 0 ? 0 : form.lifeInsurance || ''} onChange={e => {
                 const val = Number(e.target.value);
                 if (val < 0) { addToast(isEn ? 'Negative values are not allowed.' : 'لا يمكن وضع قيمة سالبة.', 'error'); return; }
                 setSettings('lifeInsurance', val || 0);
               }} />
             </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          {/* Tax Settings */}
          <div className="glass-panel" style={{ padding: '1.5rem', transition: 'all 0.3s' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
               <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
                 {isEn ? 'Tax Settings (%)' : 'الضرائب (%)'}
               </h4>
               {/* Toggle Switch */}
               <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '0.6rem' }}>
                 <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Enable' : 'تفعيل'}</span>
                 <div tabIndex={0} role="button"
                   onClick={() => setSettings('hasTaxes', !form.hasTaxes)}
                   style={{
                     width: '42px', height: '24px', borderRadius: '12px', position: 'relative', cursor: 'pointer',
                     background: form.hasTaxes ? 'var(--accent-save)' : 'var(--border)',
                     transition: 'background 0.3s ease',
                     boxShadow: form.hasTaxes ? '0 0 8px rgba(62,207,142,0.4)' : 'none'
                   }}
                 >
                   <div style={{
                     position: 'absolute', top: '3px',
                     left: form.hasTaxes ? '21px' : '3px',
                     width: '18px', height: '18px', borderRadius: '50%',
                     background: '#fff',
                     transition: 'left 0.3s ease',
                     boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
                   }} />
                 </div>
               </label>
             </div>
             
             {form.hasTaxes === true ? (
               <>
                 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                      <label className="form-label">{isEn ? 'Federal Tax' : 'ضريبة اتحادية'}</label>
                      <input className="input-field" type="number" min="0" step="0.5" value={form.fedTax} onChange={e => setSettings('fedTax', Number(e.target.value))} style={{ marginTop: 'auto' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                      <label className="form-label">{isEn ? 'Social Security' : 'التأمينات الاجتماعية'}</label>
                      <input className="input-field" type="number" min="0" step="0.5" value={form.ssTax} onChange={e => setSettings('ssTax', Number(e.target.value))} style={{ marginTop: 'auto' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                      <label className="form-label">{isEn ? 'State Tax' : 'ضريبة محلية'}</label>
                      <input className="input-field" type="number" min="0" step="0.5" value={form.stateTax} onChange={e => setSettings('stateTax', Number(e.target.value))} style={{ marginTop: 'auto' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                      <label className="form-label">{isEn ? 'Other Tax' : 'ضرائب أخرى'}</label>
                      <input className="input-field" type="number" min="0" step="0.5" value={form.otherTax} onChange={e => setSettings('otherTax', Number(e.target.value))} style={{ marginTop: 'auto' }} />
                    </div>
                 </div>
                 <div>
                    <label className="form-label">{isEn ? 'Tax Deadline' : 'موعد تقديم الإقرار الضريبي'}</label>
                    <input className="input-field" type="text" placeholder={isEn ? "December 31" : "31 ديسمبر"} value={form.taxDeadline} onChange={e => setSettings('taxDeadline', e.target.value)} />
                 </div>
               </>
             ) : (
               <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
                 {isEn ? 'Taxes are disabled for your profile.' : 'حساب الضرائب غير مفعل لملفك.'}
               </div>
             )}
          </div>
          
          {/* Goals & Families */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
               {isEn ? 'Education & Goals' : 'الأهداف والتعليم'}
             </h4>
             <div style={{ marginBottom: '1rem' }}>
               <label className="form-label">{isEn ? 'Education program' : 'برنامج توفير تعليم الأبناء'}</label>
               <input className="input-field" type="text" placeholder={isEn ? "MetLife" : "برنامج تعليم المستقبل"} value={form.eduProgram} onChange={e => setSettings('eduProgram', e.target.value)} />
             </div>
             <div style={{ marginBottom: '1rem' }}>
               <label className="form-label">{isEn ? 'Primary Goal' : 'الهدف المالي الرئيسي'}</label>
               <select className="input-field" value={form.primaryGoal} onChange={e => setSettings('primaryGoal', e.target.value)}>
                 <option value="retirement">{isEn ? 'Retirement Freedom' : 'الاستقلال والتقاعد'}</option>
                 <option value="home">{isEn ? 'Buy a Home' : 'شراء منزل'}</option>
                 <option value="education">{isEn ? 'Children Education' : 'تعليم الأبناء'}</option>
               </select>
             </div>
             <div>
               <label className="form-label">{isEn ? 'Dependents' : 'المعالين (للإنفاق)'}</label>
               <input className="input-field" type="number" min="0" step="1" value={form.dependents} onChange={e => setSettings('dependents', Number(e.target.value))} />
             </div>
          </div>
          {/* AI Settings */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
               <span>{isEn ? 'AI Smart Copilot' : 'إعدادات المرشد الذكي'}</span>
               <button 
                 onClick={() => setShowApiHelp(!showApiHelp)} 
                 style={{ background: 'transparent', border: 'none', color: 'var(--accent-blue)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', textTransform: 'none', fontWeight: 'bold' }}
               >
                 <HelpCircle size={16} /> {isEn ? 'How to setup?' : 'كيف أحصل عليه؟'}
               </button>
             </h4>

             {showApiHelp && (
               <div className="animate-fade-in-up" style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                 <h5 style={{ color: 'var(--accent-blue)', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                   {isEn ? 'Get your Free API Key (Groq or Gemini):' : 'كيف تحصل على مفتاح API مجاني؟'}
                 </h5>
                 <ol style={{ paddingInlineStart: '1.5rem', margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                   <li>{isEn ? 'For Groq (Fastest): Go to ' : 'للحصول على مفتاح Groq (الأسرع والأفضل حالياً): اذهب إلى '} <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{color: 'var(--accent-blue)'}}>console.groq.com/keys</a></li>
                   <li>{isEn ? 'Sign in and click "Create API Key".' : 'سجل دخولك واضغط على "Create API Key".'}</li>
                   <li>{isEn ? 'Copy the generated key (starts with gsk_).' : 'انسخ المفتاح الذي يظهر لك (يبدأ بـ gsk_).'}</li>
                   <li>{isEn ? 'Paste it here and click "Save".' : 'ألصقه في الحقل أدناه واضغط على زر "حفظ".'}</li>
                 </ol>
                 <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                   * {isEn ? 'You can also use OpenRouter keys (sk-or-...) or standard Gemini keys (AIza...).' : 'يمكنك أيضاً استخدام مفاتيح OpenRouter أو مفاتيح Gemini العادية إذا توفرت لديك.'}
                 </p>
               </div>
             )}
             <div style={{ marginBottom: '1rem' }}>
               <label className="form-label">{isEn ? 'AI API Key (Groq, OpenRouter, Gemini)' : 'مفتاح الذكاء الاصطناعي (Groq أو Gemini)'}</label>
               <div style={{ display: 'flex', gap: '0.5rem' }}>
                 <input 
                   className="input-field" 
                   type="password" 
                   placeholder="gsk_... or AIzaSy..." 
                   value={form.aiApiKey || ''} 
                   onChange={e => setSettings('aiApiKey', e.target.value)} 
                   onKeyDown={e => { if(e.key === 'Enter') handleSave(); }}
                   style={{ letterSpacing: '0.1em', flex: 1 }}
                 />
                 <button 
                   className="btn-primary" 
                   onClick={handleSave} 
                   style={{ padding: '0 1rem', whiteSpace: 'nowrap' }}
                 >
                   {isEn ? 'Save' : 'حفظ'}
                 </button>
                 <button 
                   className="btn-secondary" 
                   onClick={() => setShowApiHelp(!showApiHelp)} 
                   style={{ padding: '0 1rem', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                   title={isEn ? 'How to setup?' : 'كيف أحصل عليه؟'}
                 >
                   <HelpCircle size={16} /> {isEn ? 'Tutorial' : 'شرح'}
                 </button>
               </div>
               <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                 {isEn 
                   ? 'Enter your own Google Gemini API key to enable the smart assistant. It is saved locally on your device.' 
                   : 'أدخل مفتاح Google Gemini الخاص بك لتفعيل المرشد الذكي. يتم حفظه محلياً في جهازك فقط.'}
                 <br />
                 <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-make)', textDecoration: 'none', fontWeight: 'bold' }}>
                   {isEn ? 'Get your free API key here' : 'احصل على مفتاح مجاني من هنا'}
                 </a>
               </p>
             </div>
          </div>
          
          {/* UI Preferences */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
               {isEn ? 'Display Preferences' : 'تفضيلات العرض'}
             </h4>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
               <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{isEn ? 'Pin Sidebar by Default' : 'تثبيت القائمة الجانبية افتراضياً'}</span>
               <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                 <div tabIndex={0} role="button"
                   onClick={() => setSettings('sidebarPinned', !form.sidebarPinned)}
                   style={{
                     width: '42px', height: '24px', borderRadius: '12px', position: 'relative', cursor: 'pointer',
                     background: form.sidebarPinned ? 'var(--accent-save)' : 'var(--border)',
                     transition: 'background 0.3s ease',
                     boxShadow: form.sidebarPinned ? '0 0 8px rgba(62,207,142,0.4)' : 'none'
                   }}
                 >
                   <div style={{
                     position: 'absolute', top: '3px',
                     left: form.sidebarPinned ? '21px' : '3px',
                     width: '18px', height: '18px', borderRadius: '50%',
                     background: '#fff',
                     transition: 'left 0.3s ease',
                     boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
                   }} />
                 </div>
               </label>
             </div>
             <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {isEn ? 'When disabled, the sidebar will be slim to maximize space for charts.' : 'عند الإيقاف، ستكون القائمة نحيفة لتوفير مساحة أكبر للرسوم البيانية.'}
             </p>
          </div>

          {/* Data Controls Card */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
             <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
               {isEn ? 'Data Management' : 'إدارة البيانات'}
             </h4>
             <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                {isEn ? 'Quickly initialize template numbers or wipe all your account data.' : 'تعبئة سريعة لأرقام تجريبية أو مسح جميع بيانات الحساب.'}
             </p>
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button 
                  className="btn-secondary" 
                  onClick={() => {
                    if (window.confirm(isEn ? 'Wipe all data and start empty? This cannot be undone.' : 'هل تريد مسح كافة البيانات والبدء من الصفر؟ لا يمكن التراجع عن هذا الإجراء.')) {
                      clearFinancialData();
                      addToast(isEn ? 'Profile data cleared' : 'تم مسح وإعادة تعيين البيانات', 'info');
                      window.location.reload();
                    }
                  }} 
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', background: 'rgba(244,63,94,0.1)', color: 'var(--danger)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  {isEn ? 'Clear All Data' : 'مسح كافة البيانات'}
                </button>
                <button 
                  className="btn-secondary" 
                  onClick={async () => {
                    if (window.confirm(isEn ? 'Clear only this session data and logout?' : 'هل تريد مسح بيانات هذه الجلسة وتسجيل الخروج؟')) {
                      await logout();
                      addToast(isEn ? 'Session cleared' : 'تم مسح الجلسة', 'info');
                    }
                  }} 
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', background: 'transparent', color: 'var(--text-secondary)', border: '1px dashed var(--border)', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  {isEn ? 'Clear Session Data' : 'مسح بيانات الجلسة الحالية'}
                </button>
                <button 
                  className="btn-secondary" 
                  onClick={() => {
                    if (window.confirm(isEn ? 'Load sample demo data? This will overwrite your current numbers.' : 'هل تريد تحميل البيانات التجريبية؟ سيؤدي ذلك لمسح وتجاوز أرقامك الحالية.')) {
                      loadDemoFinancialData();
                      addToast(isEn ? 'Demo data loaded successfully' : 'تم تحميل البيانات التجريبية بنجاح', 'success');
                      window.location.reload();
                    }
                  }} 
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', background: 'rgba(16,185,129,0.1)', color: 'var(--accent-save)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  {isEn ? 'Load Demo Template' : 'تحميل النموذج التجريبي'}
                </button>
             </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: isEn ? 'flex-start' : 'flex-end', alignItems: 'center' }}>
           <button className="btn-primary" onClick={handleSave} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 2rem', fontSize: '1.1rem' }}>
             <Check size={18} /> {isEn ? 'Save Profile' : 'حفظ البيانات والمتابعة'}
           </button>
           
           <div style={{ width: '1px', height: '40px', background: 'var(--border)', margin: '0 0.5rem' }}></div>
           
           <button className="btn-secondary" onClick={handleExportData} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1.5rem', background: 'rgba(99,179,237,0.1)', color: 'var(--accent-protect)', border: '1px solid rgba(99,179,237,0.3)' }}>
             <Save size={18} /> {isEn ? 'Backup Data' : 'تصدير نسخة احتياطية'}
           </button>
           <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1.5rem', background: 'rgba(246,173,85,0.1)', color: 'var(--accent-make)', border: '1px solid rgba(246,173,85,0.3)', borderRadius: '12px', fontWeight: 'bold', transition: '0.2s' }}>
             <FolderUp size={18} /> {isEn ? 'Restore Backup' : 'استعادة بيانات سابقة'}
             <input type="file" accept=".json" onChange={handleImportData} style={{ display: 'none' }} />
           </label>
           
           <button className="btn-secondary" onClick={() => window.location.reload()} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.8rem 1.5rem', background: 'rgba(244,63,94,0.1)', color: 'var(--danger)', border: '1px solid rgba(244,63,94,0.3)' }}>
             <RefreshCw size={18} /> {isEn ? 'Force Sync UI' : 'تحديث الواجهة'}
           </button>
        </div>

      </div>
    </div>
  );
}
