const fs = require('fs');
let code = fs.readFileSync('src/context/FinanceContext.jsx', 'utf8');
code = code.replace(/import.*?from.*?;/g, '');
code = code.replace(/export const/g, 'const');
code = code.replace(/export /g, '');
// Remove JSX components from the file since they can't run in Node
code = code.substring(0, code.indexOf('const FinanceProvider'));
code += '\nconsole.log(JSON.stringify(getDemoData("en"), null, 2));';
fs.writeFileSync('test.js', code);
