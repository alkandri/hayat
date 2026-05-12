import fs from 'fs';
const code = fs.readFileSync('src/context/FinanceContext.jsx', 'utf8');
const noJsx = code.substring(0, code.indexOf('const FinanceProvider'));
const script = noJsx.replace(/export /g, '') + '\n\nconsole.log(Object.keys(getDemoData("en").incomeStatement.income).length);\nconsole.log(getDemoData("en").incomeStatement.income.salary);';
fs.writeFileSync('verify_exec.js', script);
