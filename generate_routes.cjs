const fs = require('fs');
const path = require('path');

const routes = [
  { path: '/', component: 'Dashboard', file: '../src/components/layout/Dashboard' },
  { path: '/make-money', component: 'Exercise1', file: '../src/components/exercises/MakeMoneyModule/MakeMoney' },
  { path: '/income-statement', component: 'IncomeStatement', file: '../src/components/exercises/Exercise2_3/IncomeStatement' },
  { path: '/analytics', component: 'Ex4Analytics', file: '../src/components/exercises/Exercise4/Ex4Analytics' },
  { path: '/meeting', component: 'Meeting', file: '../src/components/exercises/Exercise5/Meeting' },
  { path: '/smart-habits', component: 'ChecklistVault', file: '../src/components/exercises/Exercise6/ChecklistVault' },
  { path: '/balance-sheet', component: 'BalanceSheet', file: '../src/components/exercises/Exercise7/BalanceSheet' },
  { path: '/debt-destroyer', component: 'DebtDestroyer', file: '../src/components/exercises/Exercise9/DebtDestroyer' },
  { path: '/education-planner', component: 'EducationPlanner', file: '../src/components/exercises/Exercise11/EducationPlanner' },
  { path: '/tax-dreams', component: 'TaxAndDreams', file: '../src/components/exercises/Exercise12/TaxAndDreams' },
  { path: '/doc-organizer', component: 'DocOrganizer', file: '../src/components/exercises/Exercise13/DocOrganizer' },
  { path: '/annual-tracker', component: 'AnnualTracker', file: '../src/components/exercises/Exercise14/AnnualTracker' },
  { path: '/bank-comparison', component: 'BankComparison', file: '../src/components/exercises/Exercise15/BankComparison' },
  { path: '/protection-audit', component: 'ProtectionAudit', file: '../src/components/exercises/Exercise16/ProtectionAudit' },
  { path: '/bonds-discovery', component: 'BondsDiscovery', file: '../src/components/exercises/Exercise20/BondsDiscovery' },
  { path: '/commodities', component: 'CommoditiesDiscovery', file: '../src/components/exercises/Exercise21/CommoditiesDiscovery' },
  { path: '/reits-discovery', component: 'ReitsDiscovery', file: '../src/components/exercises/Exercise23/ReitsDiscovery' },
  { path: '/diversification', component: 'Diversification', file: '../src/components/exercises/Exercise24/Diversification' },
  { path: '/make-checklist', component: 'MakeChecklist', file: '../src/components/exercises/Exercise25/MakeChecklist' },
  { path: '/time-machine', component: 'TimeMachine', file: '../src/components/exercises/Exercise26/TimeMachine' },
  { path: '/self-assessment', component: 'SelfAssessment', file: '../src/components/exercises/SelfAssessment' },
  { path: '/terminal', component: 'TerminalAppPlaceholder', file: '../src/features/portfolios/MyPortfolios' },
  { path: '/advanced-valuation', component: 'AdvancedValuation', file: '../src/features/advanced-valuation/components/StockValuationPage' },
  { path: '/what-if', component: 'WhatIfLab', file: '../src/page_components/WhatIfLab' },
  { path: '/advisors', component: 'AdvisorMarketplace', file: '../src/components/exercises/AdvisorMarketplace' },
  { path: '/contact-center', component: 'ContactCenter', file: '../src/components/ui/ContactCenter' },
  { path: '/help-center', component: 'HelpCenter', file: '../src/components/ui/HelpCenter' },
  { path: '/settings', component: 'SettingsProfile', file: '../src/components/SettingsProfile' },
  { path: '/ticker-help', component: 'TickerHelp', file: '../src/components/exercises/BonusTools/TickerHelp' },
  { path: '/offers', component: 'FinancialMarketplace', file: '../src/components/exercises/FinancialMarketplace' },
  { path: '/control-panel', component: 'AdminControlPanel', file: '../src/components/layout/AdminControlPanel' },
];

routes.forEach(route => {
  const dirPath = path.join(__dirname, 'app', route.path === '/' ? '' : route.path);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }

  const pagePath = path.join(dirPath, 'page.jsx');
  
  // Calculate relative path correctly for components inside nested routes
  const depth = route.path === '/' ? 0 : route.path.split('/').filter(Boolean).length;
  let prefix = '../';
  for (let i = 0; i < depth; i++) { prefix += '../'; }
  if (depth === 0) prefix = '../';
  
  const compPath = route.file.replace('../', prefix);

  const content = `"use client";
import ${route.component} from '${compPath}';

export default function Page() {
  return <${route.component} />;
}
`;
  
  fs.writeFileSync(pagePath, content);
});

console.log('Routes generated successfully.');
