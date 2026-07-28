const fs = require('fs');
let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');

c = c.replace(/<NavLink/g, '<Link');
c = c.replace(/to=\{/g, 'href=\{');
c = c.replace(/to=\"/g, 'href=\"');

fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
console.log('Fixed NavLink to Link tags');
