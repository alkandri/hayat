import { createContext, useContext, useState, useEffect } from 'react';
import { setFinanceLang } from '../utils/financeMath';

const LanguageContext = createContext();

const translations = {
  ar: {
    sidebarTitle: 'إمبراطوريتك المالية',
    navMode: 'تصفح كـ',
    btnDashboard: 'اللوحة الرئيسية',
    btnSettings: 'الإعدادات والمساعدة',
    btnSwitchLang: 'English',
    welcomeMsg: 'مرحباً',
    financeNav: 'التمارين المالية',
    bonusNav: 'أدوات مساعدة (Bonus)',
    exTitles: {
      dash: 'اللوحة الرئيسية',
      settings: 'الإعدادات الشخصية',
      tutorial: 'البرنامج التعليمي',
      e1: 'تنمية واستثمار المال',
      e2: 'قائمة الدخل والمصروفات',
      e3: 'المصروفات الأساسية',
      e4: 'خلاصة الميزانية',
      e5: 'مؤشرات الصحة المالية',
      e6: 'اجتماع المستشار المالي',
      e7: 'قبو العادات الذكية',
      e8: 'الميزانية العمومية والمركز المالي',
      e9: 'تحليل قوة المركز المالي (مدمجة)',
      e10: 'مستقبل التقاعد (مدمجة)',
      e11: 'صندوق الجامعة',
      e12: 'الضرائب وصندوق الأحلام',
      e13: 'خزانة المستندات',
      e14: 'متتبع الميزانية السنوي',
      e15: 'مقارنة البنوك',
      e16: 'درع الحماية (التدقيق)',
      e17: 'مقبرة الرسوم (مدمجة)',
      e18: 'سجل المحفظة',
      e19: 'تقييم الأسهم',
      e20: 'استكشاف السندات',
      e21: 'استكشاف السلع',
      e22: 'حاسبة القروض (مدمجة)',
      e23: 'صناديق العقار (REITs)',
      e24: 'الرادار والتنويع',
      e25: 'خلاصة صناعة الثروة',
      bonus1: 'متتبع الأميال الضريبي',
      bonus2: 'دليل رموز الأسواق العالمية'
    }
  },
  en: {
    sidebarTitle: 'Financial Empire',
    navMode: 'Browsing as',
    btnDashboard: 'Dashboard',
    btnSettings: 'Settings & Help',
    btnSwitchLang: 'العربية',
    welcomeMsg: 'Welcome',
    financeNav: 'Financial Exercises',
    bonusNav: 'Bonus Tools',
    exTitles: {
      dash: 'Financial Dashboard',
      settings: 'Profile Settings',
      tutorial: 'Tutorial & Guide',
      e1: 'Make Money & Invest Hub',
      e2: 'Income Statement',
      e3: 'Core Expenses',
      e4: 'Budget Summary',
      e5: 'Financial Health Metrics',
      e6: 'Financial Advisor Meeting',
      e7: 'Smart Habits Vault',
      e8: 'Balance Sheet & Protect',
      e9: 'Net Worth Analytics (Merged)',
      e10: 'Retirement Future (Merged)',
      e11: 'Education Fund',
      e12: 'Taxes & Dreams Fund',
      e13: 'Document Vault',
      e14: 'Annual Budget Tracker',
      e15: 'Bank Comparison',
      e16: 'Protection Audit',
      e17: 'Fee Graveyard (Merged)',
      e18: 'Portfolio Journal',
      e19: 'Stock Valuations',
      e20: 'Bonds Discovery',
      e21: 'Commodities Discovery',
      e22: 'Mortgage Calculator (Merged)',
      e23: 'REITs Discovery',
      e24: 'Diversification Radar',
      e25: 'Make Money Checklist',
      bonus1: 'Tax Mileage Tracker',
      bonus2: 'Global Ticker Suffix Guide'
    }
  }
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    return localStorage.getItem('finance_app_lang') || 'ar';
  });

  useEffect(() => {
    localStorage.setItem('finance_app_lang', lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    setFinanceLang(lang);
  }, [lang]);

  const toggleLanguage = () => {
    setLang(prev => (prev === 'ar' ? 'en' : 'ar'));
  };

  const t = (key) => {
    const keys = key.split('.');
    let val = translations[lang];
    for (let k of keys) {
      if (!val) break;
      val = val[k];
    }
    return val || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
