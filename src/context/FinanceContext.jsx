import { createContext, useContext, useState, useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useAuth } from './AuthContext';

const FinanceContext = createContext(null);

export const EMPTY_DATA = {
    settings: { 
      isProfileComplete: false,
      firstName: '',
      email: '',
      charity: '',
      country: 'Kuwait',
      currency: 'دينار',
      currencySymbol: 'KWD',
      fxRate: 0.30173,
      age: 30,
      retirementAge: 60,
      investReturn: 9.5,
      risk: 'moderate',
      monthlyExpenses: 0,
      lifeInsurance: 0,
      dependents: 0,
      primaryGoal: 'retirement',
      taxDeadline: 'December 31',
      eduProgram: '',
      fedTax: 0,
      stateTax: 0,
      ssTax: 0,
      otherTax: 0,
      isProUser: false
    },
    exercise1: { dailyCoffeeCost: 0, yearsToSave: 40, expectedReturnRate: 9.5, ex2_item: '', ex2_cost: 0, ex2_years: 0, ex2_rate: 0 },
    exercise2: { incomeSources: [] },
    exercise3: { expenses: [], totalIncome: 0, totalExpenses: 0 },
    incomeStatement: { 
      income: { salary: 0, commissions: 0, jobOther1: 0, jobOther2: 0, dividends: 0, interest: 0, rental: 0, freelance: 0, other1: 0, other2: 0 },
      expenses: { fedTax: 0, stateTax: 0, ssTax: 0, hcTax: 0, otherTax: 0, carIns: 0, carMaint: 0, carPmt: 0, gas: 0, parking: 0, transit: 0, transportOther: 0, allowance: 0, babySupplies: 0, daycare: 0, childAct: 0, childSupport: 0, giftsKids: 0, mobile: 0, homePhone: 0, internet: 0, computer: 0, commOther: 0, otherLoans: 0, studentLoans: 0, ccInterest: 0, otherDebt: 0, booksEdu: 0, tuition: 0, otherEdu: 0, movies: 0, hobbies: 0, streaming: 0, magazines: 0, groceries: 0, dining: 0, coffee: 0, otherFood: 0, atmFees: 0, lateFees: 0, advisorFee: 0, otherFees: 0, donations: 0, gifts: 0, healthIns: 0, dentalIns: 0, doctor: 0, pharmacy: 0, gym: 0, lifeIns: 0, rent: 0, mortgage: 0, utilities: 0, water: 0, cable: 0, homeIns: 0, propTax: 0, homeMaint: 0, furniture: 0, haircut: 0, laundry: 0, spa: 0, petFood: 0, petVet: 0, clothing: 0, electronics: 0, apps: 0, sporting: 0, hotel: 0, flights: 0, travelActivities: 0, otherExp1: 0, otherExp2: 0 }
    },
    budget: { current: { salary: 0, bonus: 0, otherIncome: 0, rent: 0, utilities: 0, food: 0, entertainment: 0, debt: 0 }, target: { salary: 0, bonus: 0, otherIncome: 0, rent: 0, entertainment: 0, debt: 0 } },
    mentorship: { mentorName: '', tips: [{ id: 1, tip: '', action: '' }, { id: 2, tip: '', action: '' }, { id: 3, tip: '', action: '' }, { id: 4, tip: '', action: '' }, { id: 5, tip: '', action: '' }] },
    ex4Analytics: { customKPIs: [] },
    checklistSelections: {},
    exercise7: { totalAssets: 0, totalLiabilities: 0 },
    balanceSheet: {
      assets: { checking: 0, savings: 0, money_market: 0, cash: 0, ret_acct: 0, inv_acct: 0, edu_sav: 0, home_val: 0, rental_prop: 0, car_val: 0, collectibles: 0, ins_val: 0, owed_to_you: 0, oa1: 0, oa2: 0 },
      liabilities: { mortg_bal: 0, heloc: 0, car_loan: 0, student_loan: 0, cc1: 0, cc2: 0, cc3: 0, pers_loan: 0, fam_loans: 0, tax_owed: 0, ol1: 0, ol2: 0 },
      life_ins_payout: 0,
      efTarget: 6,
      foreignAssets: []
    },
    riskManagement: { lifeInsurancePayout: 0 },
    retirement: { currentAge: 30, retirementAge: 60, monthlySavings: 100, expectedReturn: 9.5 },
    education: { goalCost: 40000, monthlySavings: 150, yearsToCollege: 10, expectedReturn: 9.5 },
    taxAndDreams: { taxRate: 0, annualSavings: 16000, years: 30, expectedReturn: 12.5, dreamCost: 65000000, dreamYears: 50, dreamReturn: 17, dreamTaxRate: 0 },
    docOrganizer: { yearsLog: {} },
    annualTracker: { months: {} },
    bankComparison: [
      { id: 1, name: 'NBK', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 2, name: 'KFH', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 3, name: 'Burgan', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 4, name: 'Gulf Bank', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 5, name: 'CBK', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' }
    ],
    protectionAudit: { completedTasks: [] },
    feeImpact: { monthlySavings: 300, years: 50, expectedReturn: 8, annualFee: 3 },
    portfolioJournal: { entries: [] },
    stockValuations: {
      valueStocks: [ { id: 1, ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' } ],
      growthStocks: [ { id: 4, ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' } ]
    },
    bondsDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    commoditiesDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    mortgageCalc: { scenarios: { s1: { size: 200000, rate: 5, years: 30, perYear: 12 }, s2: { size: 200000, rate: 8, years: 30, perYear: 12 }, s3: { size: 200000, rate: 4, years: 30, perYear: 12 } }, q3Answer: '' },
    reitsDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    diversificationRadar: { allocations: { stocks: 60, bonds: 20, reits: 10, commodities: 5, cash: 5 }, rules: { r1: false, r2: false, r3: false, r4: false, r5: false, r6: false, r7: false, r8: false, r9: false, r10: false } },
    makeChecklist: { items: { q1: { s: 'na', c: '' }, q2: { s: 'na', c: '' }, q3: { s: 'na', c: '' }, q4: { s: 'na', c: '' }, q5: { s: 'na', c: '' }, q6: { s: 'na', c: '' }, q7: { s: 'na', c: '' }, q8: { s: 'na', c: '' }, q9: { s: 'na', c: '' }, q10: { s: 'na', c: '' } } },
    mileageTracker: { trips: [] },
    simulatorData: { assetCost: 30000, downPayment: 5000, interestRate: 5, years: 5, enabled: false },
    history: [],
    goals: []
};

export const DEMO_DATA = {
    settings: { 
      isProfileComplete: true,
      firstName: 'حمد (تجريبي)',
      email: 'demo@financeos.com',
      charity: 'جمعية العون المباشر',
      country: 'Kuwait',
      currency: 'دينار',
      currencySymbol: 'KWD',
      fxRate: 0.30173,
      age: 34,
      retirementAge: 55,
      investReturn: 10,
      risk: 'aggressive',
      monthlyExpenses: 1250,
      lifeInsurance: 0,
      dependents: 2,
      primaryGoal: 'retirement',
      taxDeadline: 'December 31',
      eduProgram: '',
      fedTax: 0,
      stateTax: 0,
      ssTax: 0,
      otherTax: 0
    },
    exercise1: { dailyCoffeeCost: 2.5, yearsToSave: 20, expectedReturnRate: 10, ex2_item: 'سيارة Land Cruiser', ex2_cost: 32000, ex2_years: 7, ex2_rate: 9 },
    exercise2: { incomeSources: [{ id: 1, name: 'الراتب الأساسي', amount: 3200, category: 'W-2', notes: 'راتب شهري ثابت' }] },
    exercise3: { expenses: [{id: 1, name: 'إيجار السكن', amount: 800, category: 'Housing', type: 'Fixed'}, {id: 2, name: 'أقساط السيارة', amount: 250, category: 'Debt', type: 'Fixed'}, {id: 3, name: 'مقاضي الجمعية', amount: 200, category: 'Food', type: 'Variable'}], totalIncome: 3200, totalExpenses: 1250 },
    incomeStatement: { 
      income: { salary: 3200, commissions: 0, jobOther1: 0, jobOther2: 0, dividends: 0, interest: 0, rental: 0, freelance: 0, other1: 0, other2: 0 },
      expenses: { fedTax: 0, stateTax: 0, ssTax: 0, hcTax: 0, otherTax: 0, carIns: 0, carMaint: 0, carPmt: 250, gas: 0, parking: 0, transit: 0, transportOther: 0, allowance: 0, babySupplies: 0, daycare: 0, childAct: 0, childSupport: 0, giftsKids: 0, mobile: 0, homePhone: 0, internet: 0, computer: 0, commOther: 0, otherLoans: 0, studentLoans: 0, ccInterest: 0, otherDebt: 0, booksEdu: 0, tuition: 0, otherEdu: 0, movies: 0, hobbies: 0, streaming: 0, magazines: 0, groceries: 200, dining: 0, coffee: 0, otherFood: 0, atmFees: 0, lateFees: 0, advisorFee: 0, otherFees: 0, donations: 0, gifts: 0, healthIns: 0, dentalIns: 0, doctor: 0, pharmacy: 0, gym: 0, lifeIns: 0, rent: 800, mortgage: 0, utilities: 0, water: 0, cable: 0, homeIns: 0, propTax: 0, homeMaint: 0, furniture: 0, haircut: 0, laundry: 0, spa: 0, petFood: 0, petVet: 0, clothing: 0, electronics: 0, apps: 0, sporting: 0, hotel: 0, flights: 0, travelActivities: 0, otherExp1: 0, otherExp2: 0 }
    },
    budget: { current: { salary: 3200, bonus: 0, otherIncome: 0, rent: 800, utilities: 40, food: 200, entertainment: 150, debt: 250 }, target: { salary: 3200, bonus: 500, otherIncome: 0, rent: 800, entertainment: 100, debt: 0 } },
    mentorship: { mentorName: 'وارن بافيت', tips: [{ id: 1, tip: 'القاعدة الأولى: لا تخسر المال أبداً', action: 'وضع صندوق طوارئ' }, { id: 2, tip: '', action: '' }, { id: 3, tip: '', action: '' }, { id: 4, tip: '', action: '' }, { id: 5, tip: '', action: '' }] },
    ex4Analytics: { customKPIs: [] },
    checklistSelections: {},
    exercise7: { totalAssets: 125000, totalLiabilities: 18000 },
    balanceSheet: {
      assets: { checking: 5000, savings: 15000, money_market: 0, cash: 300, ret_acct: 45000, inv_acct: 60000, edu_sav: 0, home_val: 0, rental_prop: 0, car_val: 9000, collectibles: 0, ins_val: 0, owed_to_you: 0, oa1: 0, oa2: 0 },
      liabilities: { mortg_bal: 0, heloc: 0, car_loan: 18000, student_loan: 0, cc1: 0, cc2: 0, cc3: 0, pers_loan: 0, fam_loans: 0, tax_owed: 0, ol1: 0, ol2: 0 },
      life_ins_payout: 0,
      efTarget: 6,
      foreignAssets: [
        { id: '1', name: 'US Stocks', amount: 15000, currency: 'USD', fxRate: 0.30173 }
      ]
    },
    riskManagement: { lifeInsurancePayout: 0 },
    retirement: { currentAge: 34, retirementAge: 55, monthlySavings: 500, expectedReturn: 10 },
    education: { goalCost: 40000, monthlySavings: 150, yearsToCollege: 10, expectedReturn: 9.5 },
    taxAndDreams: { taxRate: 0, annualSavings: 16000, years: 30, expectedReturn: 12.5, dreamCost: 65000000, dreamYears: 50, dreamReturn: 17, dreamTaxRate: 0 },
    docOrganizer: { yearsLog: {} },
    annualTracker: { months: {} },
    bankComparison: [
      { id: 1, name: 'NBK', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 2, name: 'KFH', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 3, name: 'Burgan', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 4, name: 'Gulf Bank', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 5, name: 'CBK', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' }
    ],
    protectionAudit: { completedTasks: [] },
    feeImpact: { monthlySavings: 300, years: 50, expectedReturn: 8, annualFee: 3 },
    portfolioJournal: { entries: [] },
    stockValuations: {
      valueStocks: [ { id: 1, ticker: 'AAPL', name: 'Apple Inc.', price: '170', divYield: '0.5', pb: '40', peTrail: '28', peFwd: '26', growth: '8' } ],
      growthStocks: [ { id: 4, ticker: 'NVDA', name: 'Nvidia Corp.', price: '850', divYield: '0.02', pb: '60', peTrail: '75', peFwd: '40', growth: '45' } ]
    },
    bondsDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    commoditiesDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    mortgageCalc: { scenarios: { s1: { size: 200000, rate: 5, years: 30, perYear: 12 }, s2: { size: 200000, rate: 8, years: 30, perYear: 12 }, s3: { size: 200000, rate: 4, years: 30, perYear: 12 } }, q3Answer: '' },
    reitsDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    diversificationRadar: { allocations: { stocks: 60, bonds: 20, reits: 10, commodities: 5, cash: 5 }, rules: { r1: false, r2: false, r3: false, r4: false, r5: false, r6: false, r7: false, r8: false, r9: false, r10: false } },
    makeChecklist: { items: { q1: { s: 'na', c: '' }, q2: { s: 'na', c: '' }, q3: { s: 'na', c: '' }, q4: { s: 'na', c: '' }, q5: { s: 'na', c: '' }, q6: { s: 'na', c: '' }, q7: { s: 'na', c: '' }, q8: { s: 'na', c: '' }, q9: { s: 'na', c: '' }, q10: { s: 'na', c: '' } } },
    mileageTracker: { trips: [] },
    simulatorData: { assetCost: 30000, downPayment: 5000, interestRate: 5, years: 5, enabled: false },
    history: [
      { id: '1', date: '2025-01', netWorth: 15000, savings: 500 },
      { id: '2', date: '2025-02', netWorth: 16200, savings: 750 },
      { id: '3', date: '2025-03', netWorth: 18000, savings: 800 }
    ],
    goals: [
      { id: 'g1', name: 'Emergency Fund', target: 10000, current: 8000, targetDate: '2025-12-01', icon: 'ShieldCheck', color: '#10b981' },
      { id: 'g2', name: 'House Downpayment', target: 50000, current: 15000, targetDate: '2028-06-01', icon: 'Home', color: '#3b82f6' }
    ]
};

export const getEmptyData = (lang) => {
  const isEn = lang === 'en';
  return {
    ...EMPTY_DATA,
    settings: {
      ...EMPTY_DATA.settings,
      currency: isEn ? 'KWD' : 'دينار'
    },
    bankComparison: [
      { id: 1, name: isEn ? 'National Bank of Kuwait (NBK)' : 'بنك الكويت الوطني (NBK)', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 2, name: isEn ? 'Kuwait Finance House (KFH)' : 'بيت التمويل الكويتي (KFH)', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 3, name: isEn ? 'Burgan Bank' : 'بنك برقان (Burgan)', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 4, name: isEn ? 'Gulf Bank' : 'بنك الخليج (Gulf Bank)', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 5, name: isEn ? 'Commercial Bank (CBK)' : 'البنك التجاري (CBK)', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' }
    ]
  };
};

export const getDemoData = (lang) => {
  const isEn = lang === 'en';
  const name = isEn ? 'Demo User' : 'حمد (تجريبي)';
  return {
    ...DEMO_DATA,
    settings: {
      ...DEMO_DATA.settings,
      firstName: name,
      currency: isEn ? 'KWD' : 'دينار',
      charity: isEn ? 'Direct Aid' : 'جمعية العون المباشر'
    },
    exercise1: { ...DEMO_DATA.exercise1, ex2_item: isEn ? 'Land Cruiser' : 'سيارة Land Cruiser' },
    exercise2: { incomeSources: [{ id: 1, name: isEn ? 'Base Salary' : 'الراتب الأساسي', amount: 3200, category: 'W-2', notes: isEn ? 'Fixed monthly salary' : 'راتب شهري ثابت' }] },
    exercise3: { expenses: [{id: 1, name: isEn ? 'Rent' : 'إيجار السكن', amount: 800, category: 'Housing', type: 'Fixed'}, {id: 2, name: isEn ? 'Car Loan' : 'أقساط السيارة', amount: 250, category: 'Debt', type: 'Fixed'}, {id: 3, name: isEn ? 'Groceries' : 'مقاضي الجمعية', amount: 200, category: 'Food', type: 'Variable'}], totalIncome: 3200, totalExpenses: 1250 },
    mentorship: { mentorName: isEn ? 'Warren Buffett' : 'وارن بافيت', tips: [{ id: 1, tip: isEn ? 'Rule No. 1: Never lose money.' : 'القاعدة الأولى: لا تخسر المال أبداً', action: isEn ? 'Build emergency fund' : 'وضع صندوق طوارئ' }, { id: 2, tip: '', action: '' }, { id: 3, tip: '', action: '' }, { id: 4, tip: '', action: '' }, { id: 5, tip: '', action: '' }] },
    bankComparison: getEmptyData(lang).bankComparison
  };
};

export const FinanceProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const initialLang = (() => {
    if (typeof window === 'undefined') return 'en';
    const val = window.localStorage.getItem('finance_app_lang');
    if (!val) return 'en';
    if (val === 'en' || val === 'ar') return val; // Handle legacy unquoted strings
    try {
      return JSON.parse(val);
    } catch {
      return 'en';
    }
  })();
  const isDemoUser = currentUser && (currentUser.name === 'Hamad (Demo)' || currentUser.name === 'حمد (تجريبي)' || currentUser.name === 'Demo User');
  const initialData = isDemoUser ? getDemoData(initialLang) : getEmptyData(initialLang);
  const storageKey = currentUser ? `finance_app_data_${currentUser.name}` : 'finance_app_data_guest';

  // We use local storage to persist the user's financial inputs across sessions
  const [financialData, setFinancialData] = useLocalStorage(storageKey, initialData);
  const [privacyMode, setPrivacyMode] = useLocalStorage('finance_app_privacy', false);

  const togglePrivacyMode = () => {
    setPrivacyMode(prev => {
      const newMode = !prev;
      // We also update window object so pure functions can access it synchronously
      window.financeAppPrivacyMode = newMode;
      return newMode;
    });
  };

  // Sync window object on mount
  useEffect(() => {
    window.financeAppPrivacyMode = privacyMode;
    import('../utils/financeMath').then(m => m.setFinancePrivacyMode(privacyMode));
  }, [privacyMode]);

  const updateExerciseData = (exerciseKey, data) => {
    setFinancialData((prev) => ({
      ...prev,
      [exerciseKey]: {
        ...prev[exerciseKey],
        ...data,
      },
    }));
  };

  const clearFinancialData = () => {
    setFinancialData(getEmptyData(initialLang));
  };

  const exportData = () => {
    const dataStr = JSON.stringify(financialData, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance_os_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importData = (jsonData) => {
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed && typeof parsed === 'object') {
        setFinancialData({ ...EMPTY_DATA, ...parsed });
        return true;
      }
    } catch (e) {
      console.error("Invalid JSON file");
      return false;
    }
    return false;
  };

  return (
    <FinanceContext.Provider value={{ financialData, updateExerciseData, clearFinancialData, exportData, importData, privacyMode, togglePrivacyMode }}>
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinanceData = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinanceData must be used within a FinanceProvider');
  }
  return context;
};
