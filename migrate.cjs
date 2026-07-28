const fs = require('fs');
let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');

// 1. Imports
c = c.replace(
  "import { Routes, Route, NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';",
  "import Link from 'next/link';\nimport { useRouter, usePathname } from 'next/navigation';"
);

// 2. Hooks
c = c.replace('const navigate = useNavigate();', 'const router = useRouter();\n  const navigate = (path) => router.push(path);');
c = c.replace('const location = useLocation();', 'const pathname = usePathname();\n  const location = { pathname };');

// 3. Links
c = c.replace(/<NavLink to=/g, '<Link href=');
c = c.replace(/<\/NavLink>/g, '</Link>');

// 4. Routes block
// The Routes block renders allPages and NotFound, we just want to replace it with {children}
c = c.replace(/<Routes>[\s\S]*?<\/Routes>/, '{children}');

fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
console.log('Migration successful');
