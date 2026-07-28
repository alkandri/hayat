const fs = require('fs');
let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');

c = c.replace("import('../../pages/WhatIfLab')", "import('../exercises/Simulator/WhatIfSimulator')");
c = c.replace('<Navigate to="/terminal" replace />', '<TerminalAppPlaceholder />');
c = c.replace('<Navigate to="/advanced-valuation" replace />', '<AdvancedValuation />');

fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
console.log('Fixed placeholders');
