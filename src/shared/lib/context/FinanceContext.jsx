"use client";
import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useLocalStorage } from '@/shared/hooks/useLocalStorage';
import { useAuth } from './AuthContext';
import { api, getSessionKey, getStoredPinHash } from '@/shared/api/api';
import { useFinanceStore } from '@/shared/store/financeStore';
import CryptoJS from 'crypto-js';

const FinanceContext = createContext(null);

export const isDemoUser = (uName) => {
  if (!uName) return false;
  const lower = uName.toLowerCase();
  return ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(lower) || lower.includes('demo') || lower.includes('تجريب');
};

export const DEMO_ACCOUNT_ALIASES = [
  'user',
  'demo-user',
  'Demo User',
  'مستخدم تجريبي',
  'حمد (تجريبي)',
  'Hamad (Demo)',
];

export const purgeUserAuxiliaryStorage = (targetUser, includeDemoAliases = false) => {
  if (typeof window === 'undefined') return;
  try {
    const activeId = targetUser?.id ? String(targetUser.id).trim() : '';
    const activeName = targetUser?.name ? String(targetUser.name).trim() : '';
    const activeEmail = targetUser?.email ? String(targetUser.email).trim().toLowerCase() : '';
    const extraIds = new Set(includeDemoAliases ? DEMO_ACCOUNT_ALIASES : []);
    if (includeDemoAliases && window.localStorage) {
      try {
        const usersRaw = window.localStorage.getItem('finance_app_users_list');
        const usersList = usersRaw ? JSON.parse(usersRaw) : [];
        if (Array.isArray(usersList)) {
          usersList.forEach((u) => {
            if (isDemoUser(u?.name || '') || isDemoUser(u?.id || '')) {
              if (u?.id) extraIds.add(String(u.id).trim());
              if (u?.name) extraIds.add(String(u.name).trim());
            }
          });
        }
      } catch {}
    }

    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      const matchesExtraSuffix = Array.from(extraIds).some((alias) => alias && k.endsWith(`.${alias}`));
      const matchesExtraStockVal = Array.from(extraIds).some(
        (alias) => alias && k === `${alias}_hayatech_stockval_session`
      );
      const matchesExtraChatOrSim = Array.from(extraIds).some(
        (alias) =>
          alias &&
          (k === `hayat_${alias}_aiChat` ||
            k === `hayat_${alias}_self_assessment_session` ||
            k === `hayat_simulated_${alias}`)
      );

      if (
        (activeId && k === `${activeId}_hayatech_stockval_session`) ||
        (activeName && k === `${activeName}_hayatech_stockval_session`) ||
        matchesExtraStockVal ||
        k === 'hayatech_stockval_session' ||
        k === 'hayatech_stockval_session_guest' ||
        k === 'GUEST_hayatech_stockval_session' ||
        k === 'guest_hayatech_stockval_session'
      ) {
        keysToRemove.push(k);
      } else if (k.startsWith('myportfolios.')) {
        if (
          (activeId && k.endsWith(`.${activeId}`)) ||
          (activeName && k.endsWith(`.${activeName}`)) ||
          matchesExtraSuffix ||
          k.endsWith('.default') ||
          k.endsWith('.guest') ||
          k.endsWith('.unauthenticated_dummy_key') ||
          k === 'myportfolios.portfolios.v1' ||
          k === 'myportfolios.transactions.v1'
        ) {
          keysToRemove.push(k);
        }
      } else if (
        k === `hayat_${activeName || 'default'}_aiChat` ||
        (activeId && k === `hayat_${activeId}_aiChat`) ||
        (activeId && k === `hayat_${activeId}_self_assessment_session`) ||
        (activeName && k === `hayat_${activeName}_self_assessment_session`) ||
        (activeId && k === `hayat_simulated_${activeId}`) ||
        (activeName && k === `hayat_simulated_${activeName}`) ||
        (activeEmail && k === `hayat_lock_prefs:${activeEmail}`) ||
        matchesExtraChatOrSim
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));

    if (window.sessionStorage) {
      for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
        const k = window.sessionStorage.key(i);
        const matchesExtraSession = Array.from(extraIds).some(
          (alias) => alias && (k === `${alias}_hayatech_stockval_session` || k === `hayat_${alias}_aiChat`)
        );
        if (
          k &&
          ((activeId && k === `${activeId}_hayatech_stockval_session`) ||
            (activeName && k === `${activeName}_hayatech_stockval_session`) ||
            (activeId && k === `hayat_${activeId}_aiChat`) ||
            (activeName && k === `hayat_${activeName}_aiChat`) ||
            matchesExtraSession ||
            k === 'hayatech_stockval_session' ||
            k === 'hayatech_stockval_session_guest' ||
            k === 'GUEST_hayatech_stockval_session' ||
            k === 'guest_hayatech_stockval_session')
        ) {
          window.sessionStorage.removeItem(k);
        }
      }
    }
  } catch {
    // Ignore storage cleanup errors
  }
};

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
      investReturn: 8,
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
      isProUser: false,
      navStyle: 'sidebar',
      floatingDockItems: ['/', '/analytics', '/terminal', '/what-if', '/settings']
    },
    exercise1: { dailyCoffeeCost: 0, yearsToSave: 0, expectedReturnRate: 0, ex2_item: '', ex2_cost: 0, ex2_years: 0, ex2_rate: 0 },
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
      efTarget: 0,
      foreignAssets: []
    },
    riskManagement: { lifeInsurancePayout: 0 },
    retirement: { currentAge: 30, retirementAge: 60, monthlySavings: 0, expectedReturn: 8 },
    education: { children: [], goalCost: 0, monthlySavings: 0, yearsToCollege: 0, expectedReturn: 8 },
    taxAndDreams: { taxRate: 0, annualSavings: 0, years: 0, expectedReturn: 0, dreamCost: 0, dreamYears: 0, dreamReturn: 0, dreamTaxRate: 0 },
    docOrganizer: { yearsLog: {} },
    annualTracker: { months: {} },
    bankComparison: [],
    protectionAudit: { completedTasks: [] },
    feeImpact: { monthlySavings: 0, years: 0, expectedReturn: 0, annualFee: 0 },
    portfolioJournal: { entries: [] },
    stockValuations: {
      valueStocks: [],
      growthStocks: []
    },
    bondsDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    commoditiesDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    mortgageCalc: { scenarios: { s1: { size: 0, rate: 0, years: 0, perYear: 12 }, s2: { size: 0, rate: 0, years: 0, perYear: 12 }, s3: { size: 0, rate: 0, years: 0, perYear: 12 } }, q3Answer: '' },
    reitsDiscovery: { answers: { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' } },
    diversificationRadar: { allocations: { stocks: 0, bonds: 0, reits: 0, commodities: 0, cash: 0 }, rules: { r1: false, r2: false, r3: false, r4: false, r5: false, r6: false, r7: false, r8: false, r9: false, r10: false } },
    makeChecklist: { items: { q1: { s: 'na', c: '' }, q2: { s: 'na', c: '' }, q3: { s: 'na', c: '' }, q4: { s: 'na', c: '' }, q5: { s: 'na', c: '' }, q6: { s: 'na', c: '' }, q7: { s: 'na', c: '' }, q8: { s: 'na', c: '' }, q9: { s: 'na', c: '' }, q10: { s: 'na', c: '' } } },
    mileageTracker: { trips: [] },
    simulatorData: { assetCost: 0, downPayment: 0, interestRate: 0, years: 0, enabled: false },
    history: [],
    goals: [],
    selfAssessment: null,
    debtDestroyer: { debts: [], extraPayment: 0 }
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
      risk: 'moderate',
      monthlyExpenses: 1250,
      lifeInsurance: 0,
      dependents: 2,
      primaryGoal: 'retirement',
      taxDeadline: 'December 31',
      eduProgram: '',
      fedTax: 0,
      stateTax: 0,
      ssTax: 0,
      otherTax: 0,
      navStyle: 'sidebar',
      floatingDockItems: ['/', '/analytics', '/terminal', '/what-if', '/settings']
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
    exercise7: { totalAssets: 138826, totalLiabilities: 9500 },
    balanceSheet: {
      assets: { checking: 5000, savings: 15000, money_market: 0, cash: 300, ret_acct: 45000, inv_acct: 60000, edu_sav: 0, home_val: 0, rental_prop: 0, car_val: 9000, collectibles: 0, ins_val: 0, owed_to_you: 0, oa1: 0, oa2: 0 },
      liabilities: { mortg_bal: 0, heloc: 0, car_loan: 0, student_loan: 0, cc1: 0, cc2: 0, cc3: 0, pers_loan: 0, fam_loans: 0, tax_owed: 0, ol1: 0, ol2: 0 },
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
    ],
    selfAssessment: null
};

export const consolidateFinancialData = (data) => {
  if (!data) return data;
  
  if (data.incomeStatement) {
    const exp = data.incomeStatement.expenses || {};
    const impExp = data.incomeStatement.improvedExpenses || exp;
    
    if (exp.water > 0 || exp.internet > 0 || exp.streaming > 0 || exp.medical > 0 || exp.healthInsurance > 0) {
      const nextExp = {
        ...exp,
        utilities: Number(exp.utilities) > 0 ? Number(exp.utilities) : (Number(exp.water) || 0),
        cable: Number(exp.cable) > 0 ? Number(exp.cable) : ((Number(exp.internet) || 0) + (Number(exp.streaming) || 0)),
        healthIns: Number(exp.healthIns) > 0 ? Number(exp.healthIns) : (Number(exp.medical) || Number(exp.healthInsurance) || 0),
      };
      delete nextExp.water;
      delete nextExp.internet;
      delete nextExp.streaming;
      delete nextExp.medical;
      delete nextExp.healthInsurance;
      data.incomeStatement.expenses = nextExp;
    }
    
    if (impExp.water > 0 || impExp.internet > 0 || impExp.streaming > 0 || impExp.medical > 0 || impExp.healthInsurance > 0) {
      const nextImpExp = {
        ...impExp,
        utilities: Number(impExp.utilities) > 0 ? Number(impExp.utilities) : (Number(impExp.water) || 0),
        cable: Number(impExp.cable) > 0 ? Number(impExp.cable) : ((Number(impExp.internet) || 0) + (Number(impExp.streaming) || 0)),
        healthIns: Number(impExp.healthIns) > 0 ? Number(impExp.healthIns) : (Number(impExp.medical) || Number(impExp.healthInsurance) || 0),
      };
      delete nextImpExp.water;
      delete nextImpExp.internet;
      delete nextImpExp.streaming;
      delete nextImpExp.medical;
      delete nextImpExp.healthInsurance;
      data.incomeStatement.improvedExpenses = nextImpExp;
    }
  }

  if (data.annualTracker && data.annualTracker.months) {
    Object.keys(data.annualTracker.months).forEach(monthId => {
      const mData = data.annualTracker.months[monthId] || {};
      if (mData.water > 0 || mData.internet > 0 || mData.streaming > 0) {
        const nextMonth = {
          ...mData,
          utilities: (Number(mData.utilities) || 0) + (Number(mData.water) || 0),
          cable: (Number(mData.cable) || 0) + (Number(mData.internet) || 0) + (Number(mData.streaming) || 0),
        };
        delete nextMonth.water;
        delete nextMonth.internet;
        delete nextMonth.streaming;
        data.annualTracker.months[monthId] = nextMonth;
      }
    });
  }
  
  return data;
};

export const getEmptyData = (lang) => {
  const isEn = lang === 'en';
  const base = JSON.parse(JSON.stringify(EMPTY_DATA));
  return {
    ...base,
    settings: {
      ...base.settings,
      currency: isEn ? 'KWD' : 'دينار'
    },
    debtDestroyer: {
      debts: [],
      extraPayment: 0
    },
    bankComparison: []
  };
};

export const getDemoData = (lang) => {
  const isEn = lang === 'en';
  const name = isEn ? 'Demo User' : 'مستخدم تجريبي';
  const base = JSON.parse(JSON.stringify(DEMO_DATA));
  return {
    ...base,
    settings: {
      ...base.settings,
      firstName: name,
      currency: isEn ? 'KWD' : 'دينار',
      charity: isEn ? 'Direct Aid' : 'جمعية العون المباشر'
    },
    exercise1: { ...base.exercise1, ex2_item: isEn ? 'Land Cruiser' : 'سيارة Land Cruiser' },
    exercise2: { incomeSources: [
      { id: 1, name: isEn ? 'Base Salary' : 'الراتب الأساسي', amount: 3200, category: 'W-2', notes: isEn ? 'Fixed monthly salary' : 'راتب شهري ثابت' },
      { id: 2, name: isEn ? 'Rental Income' : 'إيراد عقار استثماري', amount: 450, category: 'Rental', notes: isEn ? 'Monthly rent' : 'إيجار شهري مستلم' },
      { id: 3, name: isEn ? 'Freelance UI Design' : 'عمل حر - تصميم واجهات', amount: 350, category: 'Freelance', notes: isEn ? 'Side projects' : 'مشاريع جانبية' }
    ]},
    exercise3: { expenses: [
      {id: 1, name: isEn ? 'Rent' : 'إيجار السكن', amount: 800, category: 'Housing', type: 'Fixed'},
      {id: 2, name: isEn ? 'Car Loan' : 'أقساط السيارة', amount: 250, category: 'Debt', type: 'Fixed'},
      {id: 3, name: isEn ? 'Groceries' : 'مقاضي الجمعية والمنزل', amount: 200, category: 'Food', type: 'Variable'},
      {id: 4, name: isEn ? 'Dining & Coffee' : 'المطاعم والقهوة', amount: 150, category: 'Food', type: 'Variable'},
      {id: 5, name: isEn ? 'Core Utilities' : 'المرافق الأساسية', amount: 60, category: 'Utilities', type: 'Fixed'},
      {id: 6, name: isEn ? 'Home Internet & Subscriptions' : 'الإنترنت المنزلي والاشتراكات', amount: 15, category: 'Entertainment', type: 'Fixed'},
      {id: 8, name: isEn ? 'Fuel & Car Maint.' : 'وقود وصيانة السيارة', amount: 40, category: 'Transportation', type: 'Variable'}
    ], totalIncome: 4000, totalExpenses: 1515 },
    incomeStatement: { 
      income: { salary: 3200, rental: 450, freelance: 350, commissions: 0, jobOther1: 0, jobOther2: 0, dividends: 0, interest: 0, other1: 0, other2: 0 },
      expenses: { rent: 800, carPmt: 250, groceries: 200, dining: 150, mobile: 30, internet: 0, streaming: 0, childAct: 0, gas: 40, fedTax: 0, stateTax: 0, ssTax: 0, hcTax: 0, otherTax: 0, carIns: 0, carMaint: 0, parking: 0, transit: 0, transportOther: 0, allowance: 0, babySupplies: 0, daycare: 0, childSupport: 0, giftsKids: 0, computer: 0, commOther: 0, otherLoans: 0, studentLoans: 0, ccInterest: 0, otherDebt: 0, booksEdu: 0, tuition: 0, otherEdu: 0, movies: 0, hobbies: 0, magazines: 0, coffee: 0, otherFood: 0, atmFees: 0, lateFees: 0, advisorFee: 0, otherFees: 0, donations: 0, gifts: 0, healthIns: 0, dentalIns: 0, doctor: 0, pharmacy: 0, gym: 0, lifeIns: 0, mortgage: 0, utilities: 0, water: 0, cable: 45, homeIns: 0, propTax: 0, homeMaint: 0, furniture: 0, haircut: 0, laundry: 0, spa: 0, petFood: 0, petVet: 0, clothing: 0, electronics: 0, apps: 0, sporting: 0, hotel: 0, flights: 0, travelActivities: 0, otherExp1: 0, otherExp2: 0 }
    },
    budget: {
      current: { salary: 3200, bonus: 0, otherIncome: 800, rent: 800, utilities: 60, food: 350, entertainment: 150, debt: 250 },
      target: { salary: 3200, bonus: 500, otherIncome: 800, rent: 800, entertainment: 100, debt: 0 }
    },
    debtDestroyer: {
      debts: [
        { id: 1, name: isEn ? 'Credit Card' : 'بطاقة ائتمان', balance: 1500, rate: 18, minPayment: 50 },
        { id: 2, name: isEn ? 'Car Loan' : 'قرض سيارة', balance: 8000, rate: 5, minPayment: 200 }
      ],
      extraPayment: 100
    },
    mentorship: { mentorName: isEn ? 'Warren Buffett' : 'وارن بافيت', tips: [
      { id: 1, tip: isEn ? 'Rule No. 1: Never lose money.' : 'القاعدة الأولى: لا تخسر المال أبداً', action: isEn ? 'Build emergency fund' : 'وضع صندوق طوارئ' },
      { id: 2, tip: isEn ? 'Do not save what is left after spending, spend what is left after saving.' : 'لا تدخر ما يتبقى بعد الإنفاق، بل أنفق ما يتبقى بعد الادخار.', action: isEn ? 'Automate savings' : 'أتمتة الادخار الشهري' },
      { id: 3, tip: '', action: '' },
      { id: 4, tip: '', action: '' },
      { id: 5, tip: '', action: '' }
    ]},
    goals: [
      { id: 'g1', name: isEn ? 'Emergency Fund' : 'صندوق الطوارئ', target: 10000, current: 8000, targetDate: '2025-12-01', icon: 'ShieldCheck', color: '#10b981' },
      { id: 'g2', name: isEn ? 'House Downpayment' : 'دفعة مقدمة لبيت العمر', target: 50000, current: 15000, targetDate: '2028-06-01', icon: 'Home', color: '#3b82f6' },
      { id: 'g3', name: isEn ? 'Kids Education Fund' : 'صندوق تعليم الأبناء', target: 20000, current: 4000, targetDate: '2032-09-01', icon: 'GraduationCap', color: '#8b5cf6' }
    ],
    bankComparison: getEmptyData(lang).bankComparison
  };
};

export const FinanceProvider = ({ children }) => {
  const { currentUser, isAuthLoading } = useAuth();
  const initialLang = (() => {
    if (typeof window === 'undefined') return 'ar';
    const val = window.localStorage.getItem('finance_app_lang');
    if (!val) return 'ar';
    if (val === 'en' || val === 'ar') return val; // Handle legacy unquoted strings
    try {
      return JSON.parse(val);
    } catch {
      return 'ar';
    }
  })();
  const userName = currentUser?.id || currentUser?.name || '';
  const isDemo = isDemoUser(currentUser?.name || userName);
  const initialData = consolidateFinancialData(isDemo ? getDemoData(initialLang) : getEmptyData(initialLang));

  const [financialData, setFinancialData] = useState(initialData);
  const [isDataLoading, setIsDataLoadingState] = useState(true);
  const isDataLoadingRef = useRef(true);
  const setIsDataLoading = useCallback((val) => {
    isDataLoadingRef.current = Boolean(val);
    setIsDataLoadingState(Boolean(val));
  }, []);
  const [isSaving, setIsSaving] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle');
  const saveTimeoutRef = useRef(null);
  const pendingDeltasRef = useRef({});
  
  const financialDataRef = useRef(initialData);
  const lastUserName = useRef(userName);
  const loadedIdentityRef = useRef('');
  
  // Render-phase state update to prevent stale data leaks when switching users
  const isSameUser = Boolean(
    userName === lastUserName.current ||
    (currentUser && (
      (currentUser.name && lastUserName.current === currentUser.name) ||
      (currentUser.id && lastUserName.current === currentUser.id)
    ))
  );

  if (!isSameUser) {
    lastUserName.current = userName;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const newData = consolidateFinancialData(isDemo ? getDemoData(initialLang) : getEmptyData(initialLang));
    setIsDataLoading(true);
    setFinancialData(newData);
    financialDataRef.current = newData;
  } else {
    lastUserName.current = userName;
  }
  
  const [privacyMode, setPrivacyMode] = useLocalStorage('finance_app_privacy', false);

  const calculateDerivedState = useFinanceStore(state => state.calculateDerivedState);
  
  useEffect(() => {
    if (!currentUser) return;
    calculateDerivedState(financialData);
  }, [currentUser, financialData, calculateDerivedState]);

  // Load data asynchronously on mount or when user changes
  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      // If auth is still determining whether a user is logged in, wait for it
      if (isAuthLoading && !currentUser) {
        setIsDataLoading(true);
        return;
      }
      if (!currentUser) {
        if (mounted) {
          loadedIdentityRef.current = '';
          const empty = consolidateFinancialData(getEmptyData(initialLang));
          setFinancialData(empty);
          financialDataRef.current = empty;
          if (typeof window !== "undefined") window.isSwitchingUser = true;
          useFinanceStore.getState().reset();
          if (typeof window !== "undefined") window.isSwitchingUser = false;
          setIsDataLoading(false);
        }
        return;
      }
      const uName = currentUser.id || currentUser.name;
      const hasPendingDemoReset = (() => {
        if (typeof window === 'undefined' || !isDemoUser(currentUser?.name || uName)) return false;
        try {
          return window.sessionStorage.getItem('hayat_fresh_demo_reset') === 'true';
        } catch {
          return false;
        }
      })();
      if (loadedIdentityRef.current === uName && uName && !hasPendingDemoReset) {
        if (mounted) setIsDataLoading(false);
        return;
      }
      setIsDataLoading(true);
      try {
        // Fix C-5: Prevent stale data leak across sessions by clearing immediately
        if (mounted) {
          setFinancialData(isDemoUser(currentUser?.name || uName) ? consolidateFinancialData(getDemoData(initialLang)) : consolidateFinancialData(getEmptyData(initialLang)));
          
          // Clear Zustand store in-memory without wiping localStorage
          if (typeof window !== "undefined") window.isSwitchingUser = true;
          useFinanceStore.getState().reset();
          if (typeof window !== "undefined") window.isSwitchingUser = false;
        }
        const isFreshDemoReset = (() => {
          if (typeof window === 'undefined' || !isDemoUser(currentUser?.name || uName)) return false;
          try {
            if (window.sessionStorage.getItem('hayat_fresh_demo_reset') === 'true') {
              window.sessionStorage.removeItem('hayat_fresh_demo_reset');
              purgeUserAuxiliaryStorage(currentUser, true);
              return true;
            }
          } catch (e) {}
          return false;
        })();

        let data = isFreshDemoReset ? null : await api.getFinancialData(uName);
        
        if (data === null) {
          const isDemoAccount = isDemoUser(currentUser?.name || uName);
          data = isDemoAccount ? getDemoData(initialLang) : getEmptyData(initialLang);
          data = consolidateFinancialData(data);
          if (isDemoAccount) {
            await api.saveFinancialData(uName, data);
          }
        } else {
          data = consolidateFinancialData(data);
          const isDemoUserFlag = isDemoUser(currentUser?.name || uName);
          if (isDemoUserFlag) {
            const dInc = data?.incomeStatement?.income || {};
            const mIncome = Object.values(dInc).reduce((a, b) => a + (Number(b)||0), 0);
            if (mIncome === 0 && !data?.incomeStatement?.cleared && !data?._updatedAt) {
              data = consolidateFinancialData(getDemoData(initialLang));
              await api.saveFinancialData(uName, data);
            }
          }
        }

        const matchesActiveLocalUser = () => {
          if (typeof window === 'undefined' || !window.localStorage) return true;
          try {
            const currStr = window.localStorage.getItem('finance_app_current_user');
            if (!currStr) return !currentUser;
            const curr = JSON.parse(currStr);
            const normTarget = String(uName || '').trim().normalize('NFC').toLowerCase();
            const normId = String(curr?.id || '').trim().normalize('NFC').toLowerCase();
            const normName = String(curr?.name || '').trim().normalize('NFC').toLowerCase();
            return normTarget === normId || normTarget === normName || (normTarget === 'demo-user' && normName === 'user');
          } catch {
            return true;
          }
        };

        if (mounted && matchesActiveLocalUser()) {
          if (!isFreshDemoReset && useFinanceStore.persist && useFinanceStore.persist.rehydrate) {
            useFinanceStore.persist.rehydrate();
          } else if (isFreshDemoReset) {
            useFinanceStore.getState().reset();
          }
          useFinanceStore.getState().calculateDerivedState(data);
          setFinancialData(data);
          financialDataRef.current = data;
          loadedIdentityRef.current = uName;
        }
      } catch (err) {
        console.error('Failed to load financial data', err);
      } finally {
        if (mounted) setIsDataLoading(false);
      }
    };
    loadData();
    return () => { 
      mounted = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userName, isAuthLoading]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
    };
  }, []);

  // Optimistic background save (debounced network call, immediate local cache write)
  const saveInBackground = useCallback((newData, deltaPayload = null) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    
    const targetUserId = currentUser ? (currentUser.id || currentUser.name) : 'guest';
    if (!targetUserId || targetUserId === 'guest') {
      return;
    }

    const isStillActiveLocalUser = () => {
      if (typeof window === 'undefined' || !window.localStorage) return true;
      try {
        const currStr = window.localStorage.getItem('finance_app_current_user');
        if (!currStr) return false;
        const curr = JSON.parse(currStr);
        const normTarget = String(targetUserId).trim().normalize('NFC').toLowerCase();
        const normId = String(curr?.id || '').trim().normalize('NFC').toLowerCase();
        const normName = String(curr?.name || '').trim().normalize('NFC').toLowerCase();
        return normTarget === normId || normTarget === normName || (normTarget === 'demo-user' && normName === 'user');
      } catch {
        return false;
      }
    };

    if (!isStillActiveLocalUser()) {
      return;
    }

    if (deltaPayload && deltaPayload.section) {
      if (!pendingDeltasRef.current.__full) {
        pendingDeltasRef.current[deltaPayload.section] = deltaPayload.data;
      }
    } else {
      pendingDeltasRef.current = { __full: true };
    }

    // Write synchronously to localStorage right away so reload never loses edits
    try {
      const stamped = { ...newData, _updatedAt: Date.now() };
      const jsonString = JSON.stringify(stamped);
      const userKey =
        getSessionKey() ||
        getStoredPinHash(currentUser?.name, currentUser?.id) ||
        'hayat_finance_local_secret_key';
      const finalString = CryptoJS.AES.encrypt(jsonString, userKey).toString();
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(`finance_app_data_${targetUserId}`, finalString);
        if (currentUser?.name && currentUser.name !== targetUserId) {
          window.localStorage.setItem(`finance_app_data_${currentUser.name}`, finalString);
        }
      }
    } catch (e) {}
    
    setIsSaving(true);
    saveTimeoutRef.current = setTimeout(async () => {
      const batch = pendingDeltasRef.current;
      pendingDeltasRef.current = {};
      try {
        if (typeof window !== 'undefined' && window.isSwitchingUser) return;
        if (!isStillActiveLocalUser()) return;
        const currentActiveId = currentUser ? (currentUser.id || currentUser.name) : 'guest';
        if (currentActiveId === targetUserId && targetUserId !== 'guest') {
          let effectiveDelta = null;
          if (!batch.__full) {
            const keys = Object.keys(batch);
            if (keys.length === 1) {
              effectiveDelta = { section: keys[0], data: batch[keys[0]] };
            } else if (keys.length > 1) {
              effectiveDelta = { sections: batch };
            }
          }
          const latestData = financialDataRef.current || newData;
          const saved = await api.saveFinancialData(targetUserId, latestData, effectiveDelta);
          setSyncStatus(saved && saved._synced ? 'synced' : 'local-only');
        }
      } catch (err) {
        console.error('Failed to save data', err);
        setSyncStatus('local-only');
      } finally {
        setIsSaving(false);
      }
    }, 1500);
  }, [currentUser]);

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
    import('@/shared/lib/utils/financeMath').then(m => m.setFinancePrivacyMode(privacyMode));
  }, [privacyMode]);

  useEffect(() => {
    financialDataRef.current = financialData;
  }, [financialData]);

  const updateExerciseData = useCallback((exerciseKey, data) => {
    if (isDataLoadingRef.current) return;
    setFinancialData((prev) => {
      const mergedSection = Array.isArray(data)
        ? [...data]
        : {
            ...(prev[exerciseKey] || {}),
            ...data,
          };
      const newData = {
        ...prev,
        [exerciseKey]: mergedSection,
        _updatedAt: Date.now(),
      };
      financialDataRef.current = newData;
      saveInBackground(newData, { section: exerciseKey, data: mergedSection });
      return newData;
    });
  }, [saveInBackground]);

  const updateExerciseDataSync = useCallback((exerciseKey, data) => {
    if (isDataLoadingRef.current) return;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    let userName = currentUser ? (currentUser.id || currentUser.name) : 'guest';
    if (!userName || userName === 'guest') return;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const currStr = window.localStorage.getItem('finance_app_current_user');
        if (!currStr) return;
        const curr = JSON.parse(currStr);
        const normTarget = String(userName).trim().normalize('NFC').toLowerCase();
        const normId = String(curr?.id || '').trim().normalize('NFC').toLowerCase();
        const normName = String(curr?.name || '').trim().normalize('NFC').toLowerCase();
        const normRenamedFull =
          exerciseKey === 'settings' && data?.fullName
            ? String(data.fullName).trim().normalize('NFC').toLowerCase()
            : '';
        if (normRenamedFull && normRenamedFull === normName) {
          userName = curr?.id || curr?.name || userName;
        } else if (normTarget !== normId && normTarget !== normName && !(normTarget === 'demo-user' && normName === 'user')) {
          return;
        }
      } catch {
        return;
      }
    }
    const prev = financialDataRef.current;
    const mergedSection = Array.isArray(data)
      ? [...data]
      : {
          ...(prev[exerciseKey] || {}),
          ...data,
        };
    const newData = {
      ...prev,
      [exerciseKey]: mergedSection,
      _updatedAt: Date.now(),
    };
    financialDataRef.current = newData; // Ensure back-to-back calls see each other's changes
    setFinancialData(newData);
    const pending = { ...pendingDeltasRef.current };
    pendingDeltasRef.current = {};
    delete pending.__full;
    pending[exerciseKey] = mergedSection;
    const keys = Object.keys(pending);
    const deltaOut = keys.length > 1 ? { sections: pending } : { section: exerciseKey, data: mergedSection };
    api.saveFinancialDataSync(userName, newData, deltaOut);
  }, [currentUser]);

  const updateFinancialData = useCallback((key, data) => {
    if (isDataLoadingRef.current) return;
    setFinancialData((prev) => {
      const newData = {
        ...prev,
        [key]: data,
        _updatedAt: Date.now(),
      };
      financialDataRef.current = newData;
      saveInBackground(newData, { section: key, data });
      return newData;
    });
  }, [saveInBackground]);

  const saveFinancialDataImmediate = useCallback(async (key, data) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const prev = financialDataRef.current || {};
    const nextSection =
      data && typeof data === 'object' && !Array.isArray(data) && prev[key] && typeof prev[key] === 'object' && !Array.isArray(prev[key])
        ? { ...prev[key], ...data }
        : data;
    const newData = { ...prev, [key]: nextSection, _updatedAt: Date.now() };
    financialDataRef.current = newData;
    setFinancialData(newData);
    const pending = { ...pendingDeltasRef.current };
    pendingDeltasRef.current = {};
    delete pending.__full;
    pending[key] = nextSection;
    const deltaOut = Object.keys(pending).length > 1 ? { sections: pending } : { section: key, data: nextSection };
    let targetUserId = currentUser ? (currentUser.id || currentUser.name) : 'guest';
    if (key === 'settings' && data?.fullName && typeof window !== 'undefined' && window.localStorage) {
      try {
        const currStr = window.localStorage.getItem('finance_app_current_user');
        if (currStr) {
          const curr = JSON.parse(currStr);
          const normFull = String(data.fullName).trim().normalize('NFC').toLowerCase();
          const normCurr = String(curr?.name || '').trim().normalize('NFC').toLowerCase();
          if (normFull && normFull === normCurr) {
            targetUserId = curr.id || curr.name || targetUserId;
          }
        }
      } catch {}
    }
    if (!targetUserId || targetUserId === 'guest') {
      setSyncStatus('local-only');
      return { synced: false, status: 401 };
    }
    setIsSaving(true);
    try {
      const saved = await api.saveFinancialData(targetUserId, newData, deltaOut);
      const ok = Boolean(saved && saved._synced);
      setSyncStatus(ok ? 'synced' : 'local-only');
      return { synced: ok, status: saved?._syncStatus ?? 0 };
    } catch {
      setSyncStatus('local-only');
      return { synced: false, status: 0 };
    } finally {
      setIsSaving(false);
    }
  }, [currentUser]);
  const convertAllFinancialData = useCallback((ratio) => {
    setFinancialData((prev) => {
      const applyRatio = (val) => (typeof val === 'number' ? Number((val * ratio).toFixed(2)) : val);
      const convertObj = (obj) => {
        if (!obj) return obj;
        const newObj = { ...obj };
        Object.keys(newObj).forEach(k => {
          if (typeof newObj[k] === 'number') newObj[k] = applyRatio(newObj[k]);
        });
        return newObj;
      };

      const newData = {
        ...prev,
        exercise1: {
          ...prev.exercise1,
          dailyCoffeeCost: applyRatio(prev.exercise1?.dailyCoffeeCost),
          ex2_cost: applyRatio(prev.exercise1?.ex2_cost)
        },
        exercise2: {
          ...prev.exercise2,
          incomeSources: (prev.exercise2?.incomeSources || []).map(s => ({ ...s, amount: applyRatio(s.amount) }))
        },
        exercise3: {
          ...prev.exercise3,
          expenses: (prev.exercise3?.expenses || []).map(e => ({ ...e, amount: applyRatio(e.amount) })),
          totalIncome: applyRatio(prev.exercise3?.totalIncome),
          totalExpenses: applyRatio(prev.exercise3?.totalExpenses)
        },
        incomeStatement: {
          ...prev.incomeStatement,
          income: convertObj(prev.incomeStatement?.income),
          expenses: convertObj(prev.incomeStatement?.expenses),
          improvedExpenses: prev.incomeStatement?.improvedExpenses ? convertObj(prev.incomeStatement.improvedExpenses) : undefined,
          custom: prev.incomeStatement?.custom ? {
            income: (prev.incomeStatement.custom.income || []).map(item => ({ ...item, val: applyRatio(item.val), amount: item.amount !== undefined ? applyRatio(item.amount) : undefined })),
            expenses: (prev.incomeStatement.custom.expenses || []).map(item => ({ ...item, val: applyRatio(item.val), amount: item.amount !== undefined ? applyRatio(item.amount) : undefined }))
          } : undefined
        },
        budget: {
          ...prev.budget,
          current: convertObj(prev.budget?.current),
          target: convertObj(prev.budget?.target)
        },
        exercise7: {
          ...prev.exercise7,
          totalAssets: applyRatio(prev.exercise7?.totalAssets),
          totalLiabilities: applyRatio(prev.exercise7?.totalLiabilities)
        },
        balanceSheet: {
          ...prev.balanceSheet,
          assets: convertObj(prev.balanceSheet?.assets),
          liabilities: convertObj(prev.balanceSheet?.liabilities),
          life_ins_payout: applyRatio(prev.balanceSheet?.life_ins_payout),
          foreignAssets: (prev.balanceSheet?.foreignAssets || []).map(f => ({ ...f, amount: applyRatio(f.amount) }))
        },
        riskManagement: {
          ...prev.riskManagement,
          lifeInsurancePayout: applyRatio(prev.riskManagement?.lifeInsurancePayout)
        },
        retirement: {
          ...prev.retirement,
          monthlySavings: applyRatio(prev.retirement?.monthlySavings)
        },
        education: {
          ...prev.education,
          goalCost: applyRatio(prev.education?.goalCost),
          monthlySavings: applyRatio(prev.education?.monthlySavings)
        },
        taxAndDreams: {
          ...prev.taxAndDreams,
          annualSavings: applyRatio(prev.taxAndDreams?.annualSavings),
          dreamCost: applyRatio(prev.taxAndDreams?.dreamCost)
        },
        feeImpact: {
          ...prev.feeImpact,
          monthlySavings: applyRatio(prev.feeImpact?.monthlySavings)
        },
        portfolioJournal: {
          ...prev.portfolioJournal,
          entries: (prev.portfolioJournal?.entries || []).map(e => ({ ...e, price: applyRatio(e.price), amount: applyRatio(e.amount), fees: applyRatio(e.fees) }))
        },
        mortgageCalc: {
          ...prev.mortgageCalc,
          scenarios: {
            s1: { ...prev.mortgageCalc?.scenarios?.s1, size: applyRatio(prev.mortgageCalc?.scenarios?.s1?.size) },
            s2: { ...prev.mortgageCalc?.scenarios?.s2, size: applyRatio(prev.mortgageCalc?.scenarios?.s2?.size) },
            s3: { ...prev.mortgageCalc?.scenarios?.s3, size: applyRatio(prev.mortgageCalc?.scenarios?.s3?.size) }
          }
        },
        simulatorData: {
          ...prev.simulatorData,
          assetCost: applyRatio(prev.simulatorData?.assetCost),
          downPayment: applyRatio(prev.simulatorData?.downPayment)
        },
        history: (prev.history || []).map(h => ({ ...h, netWorth: applyRatio(h.netWorth), savings: applyRatio(h.savings) })),
        goals: (prev.goals || []).map(g => ({ ...g, target: applyRatio(g.target), current: applyRatio(g.current) })),
        debtDestroyer: {
          ...prev.debtDestroyer,
          extraPayment: applyRatio(prev.debtDestroyer?.extraPayment),
          debts: (prev.debtDestroyer?.debts || []).map(d => ({
            ...d,
            balance: applyRatio(d.balance),
            minimumPayment: d.minimumPayment !== undefined ? applyRatio(d.minimumPayment) : undefined,
            minPayment: d.minPayment !== undefined ? applyRatio(d.minPayment) : undefined
          }))
        },
        annualTracker: prev.annualTracker ? {
          ...prev.annualTracker,
          months: (prev.annualTracker.months || []).map(m => ({
            ...m,
            income: applyRatio(m.income),
            expenses: applyRatio(m.expenses),
            savings: m.savings !== undefined ? applyRatio(m.savings) : undefined
          }))
        } : prev.annualTracker
      };
      financialDataRef.current = newData;
      saveInBackground(newData);
      return newData;
    });
  }, [saveInBackground]);

  const clearFinancialData = () => {
    try {
      purgeUserAuxiliaryStorage(currentUser, isDemoUser(currentUser?.name || currentUser?.id));
      const store = useFinanceStore.getState();
      if (store.reset) store.reset();
      if (store.setDebts) store.setDebts([]);
      if (store.setPortfolio) store.setPortfolio([]);
      if (store.setBalanceSheetAssets) store.setBalanceSheetAssets([]);
      if (store.setBalanceSheetLiabilities) store.setBalanceSheetLiabilities([]);
    } catch {
      // Ignore storage cleanup errors
    }
    const baseEmpty = consolidateFinancialData(getEmptyData(initialLang));
    const newData = {
      ...baseEmpty,
      incomeStatement: {
        ...baseEmpty.incomeStatement,
        cleared: true,
        userEdited: true,
      },
      balanceSheet: {
        ...baseEmpty.balanceSheet,
        cleared: true,
        userEdited: false,
      },
      debtDestroyer: {
        debts: [],
        extraPayment: 0,
        cleared: true,
        userEdited: true,
      },
      _updatedAt: Date.now(),
    };
    financialDataRef.current = newData;
    setFinancialData(newData);
    const targetId = currentUser ? (currentUser.id || currentUser.name) : '';
    if (targetId && targetId !== 'guest') {
      api.saveFinancialDataSync(targetId, newData);
    }
    saveInBackground(newData);
  };

  const loadDemoFinancialData = () => {
    const targetId = currentUser ? (currentUser.id || currentUser.name) : '';
    try {
      purgeUserAuxiliaryStorage(currentUser, isDemoUser(currentUser?.name || targetId));
    } catch {}
    const newData = {
      ...consolidateFinancialData(getDemoData(initialLang)),
      _updatedAt: Date.now(),
    };
    financialDataRef.current = newData;
    setFinancialData(newData);
    const store = useFinanceStore.getState();
    if (store.reset) store.reset();
    if (store.setPortfolio) store.setPortfolio([]);
    if (store.setBalanceSheetAssets) store.setBalanceSheetAssets([]);
    if (store.setBalanceSheetLiabilities) store.setBalanceSheetLiabilities([]);
    if (store.updateDebts) store.updateDebts(newData?.debtDestroyer?.debts || []);
    if (targetId && targetId !== 'guest') {
      api.saveFinancialDataSync(targetId, newData);
    }
    saveInBackground(newData);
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
      if (typeof jsonData !== 'string' && jsonData && typeof jsonData.text === 'function') {
        jsonData.text().then((txt) => importData(txt)).catch(() => console.error("Invalid JSON file"));
        return true;
      }
      const parsed = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
      if (parsed && typeof parsed === 'object') {
        const consolidated = consolidateFinancialData(parsed);
        const merged = { ...EMPTY_DATA, ...consolidated };
        financialDataRef.current = merged;
        setFinancialData(merged);
        saveInBackground(merged);
        return true;
      }
    } catch {
      console.error("Invalid JSON file");
      return false;
    }
    return false;
  };

  const getLiveFinancialData = useCallback(() => {
    let current = financialDataRef.current || financialData;
    
    // Check localStorage cache if currentUser is logged in to guarantee live figures
    if (typeof window !== 'undefined' && currentUser) {
      const userKey = currentUser.id || currentUser.name;
      const raw = localStorage.getItem(`finance_app_data_${userKey}`) || 
                  (currentUser.name ? localStorage.getItem(`finance_app_data_${currentUser.name}`) : null);
      if (raw) {
        try {
          let parsed = null;
          if (raw.startsWith('U2FsdGVkX1')) {
            const secret =
              getSessionKey() ||
              getStoredPinHash(currentUser?.name, currentUser?.id) ||
              'hayat_finance_local_secret_key';
            let dec = '';
            try {
              const bytes = CryptoJS.AES.decrypt(raw, secret);
              dec = bytes.toString(CryptoJS.enc.Utf8);
            } catch (e) {}
            if (!dec && secret !== 'hayat_finance_local_secret_key') {
              try {
                const bytes = CryptoJS.AES.decrypt(raw, 'hayat_finance_local_secret_key');
                dec = bytes.toString(CryptoJS.enc.Utf8);
              } catch (e) {}
            }
            if (dec) parsed = JSON.parse(dec);
          } else {
            parsed = JSON.parse(raw);
          }
          if (parsed && typeof parsed === 'object') {
            const sumActualObj = (obj) =>
              Object.entries(obj || {}).reduce(
                (a, [k, b]) => (k.endsWith('_target') || k === 'customItems' ? a : a + (Number(b) || 0)),
                0
              );
            const incCurrent = sumActualObj(current?.incomeStatement?.income) || Number(current?.exercise3?.totalIncome) || 0;
            const incParsed = sumActualObj(parsed?.incomeStatement?.income) || Number(parsed?.exercise3?.totalIncome) || 0;
            const assetsCurrent = sumActualObj(current?.balanceSheet?.assets) || 0;
            const assetsParsed = sumActualObj(parsed?.balanceSheet?.assets) || 0;
            const parsedTs = Number(parsed?._updatedAt) || 0;
            const currentTs = Number(current?._updatedAt) || 0;
            if (
              (parsedTs > 0 && parsedTs > currentTs) ||
              (currentTs === 0 && (incParsed > 0 || assetsParsed > 0)) ||
              (incParsed > 0 && incCurrent === 0) ||
              (assetsParsed > 0 && assetsCurrent === 0)
            ) {
              current = consolidateFinancialData({ ...current, ...parsed });
              financialDataRef.current = current;
              setFinancialData(current);
            }
          }
        } catch (e) {
          console.warn('Failed to parse storage for live financial data:', e);
        }
      }
    }
    return current;
  }, [currentUser, financialData]);

  return (
    <FinanceContext.Provider value={{ 
      financialData, 
      financialDataRef,
      getLiveFinancialData,
      isDataLoading, 
      isSaving, 
      syncStatus,
      updateExerciseData, 
      updateExerciseDataSync,
      updateFinancialData, 
      saveFinancialDataImmediate,
      convertAllFinancialData,
      clearFinancialData, 
      loadDemoFinancialData, 
      exportData, 
      importData, 
      privacyMode, 
      togglePrivacyMode,
      currentUser
    }}>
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
