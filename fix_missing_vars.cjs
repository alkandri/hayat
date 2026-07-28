const fs = require('fs');
let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');

c = c.replace('export default function MainLayout({ navMode, userName }) {', 'export default function MainLayout({ navMode, userName, children }) {');

if (!c.includes("const isFloating = navStyle === 'floating';")) {
  c = c.replace(
    "const navStyle = financialData?.settings?.navStyle || 'sidebar';", 
    "const navStyle = financialData?.settings?.navStyle || 'sidebar';\n  const isFloating = navStyle === 'floating';"
  );
}

fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
console.log('Fixed MainLayout vars');
