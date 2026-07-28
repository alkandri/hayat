const fs = require('fs');
let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');
c = c.replace("import('../../pages/WhatIfLab')", "import('../exercises/Simulator/WhatIfSimulator')");
c = c.replace(/<Link href=/g, '<NavLink to=');
c = c.replace(/<\/Link>/g, '</NavLink>');
fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
console.log('Fixed MainLayout!');
