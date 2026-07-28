const fs = require('fs');
let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');

if (c.includes('const navigate = useNavigate();')) {
  c = c.replace(/const navigate = useNavigate\(\);/g, 'const router = useRouter();\n  const navigate = (path) => router.push(path);');
  fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
  console.log('Replaced useNavigate');
} else {
  console.log('useNavigate not found!');
}
