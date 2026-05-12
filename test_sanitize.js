import fs from 'fs';
const sanitizeNumbers = (obj) => {
    if (obj === null || typeof obj !== 'object') {
      return (typeof obj === 'number' && obj < 0) ? Math.abs(obj) : obj;
    }
    if (Array.isArray(obj)) {
      return obj.map(sanitizeNumbers);
    }
    const sanitized = {};
    for (const [k, v] of Object.entries(obj)) {
      sanitized[k] = sanitizeNumbers(v);
    }
    return sanitized;
  };
const EMPTY_DATA = {}; // assume it works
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
      efTarget: 6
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
    simulatorData: { assetCost: 30000, downPayment: 5000, interestRate: 5, years: 5, enabled: false }
};

try {
  const jsonStr = JSON.stringify(DEMO_DATA);
  const parsed = JSON.parse(jsonStr);
  const sanitized = sanitizeNumbers(parsed);
  console.log(sanitized.incomeStatement.income.salary);
} catch (e) {
  console.error("FAIL", e);
}
