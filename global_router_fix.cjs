const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.resolve(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.jsx') || file.endsWith('.js') || file.endsWith('.tsx')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk('src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  // 1. Fix the typo: import { user, usePathname } -> import { useRouter, usePathname }
  if (content.includes('import { user, usePathname } from \'next/navigation\'')) {
    content = content.replace('import { user, usePathname } from \'next/navigation\'', 'import { useRouter, usePathname } from \'next/navigation\'');
    changed = true;
  }

  // 2. Some files might still import useNavigate from 'react-router-dom', remove it if Next.js imports are present or add Next.js imports
  if (content.includes("from 'react-router-dom'") && !file.includes('MainLayout')) {
    // If we have react-router-dom in random files, we should probably strip it, but let's just focus on navigate logic first.
  }

  // 3. Fix the hook call logic
  // Many files currently have `const navigate = useNavigate();`
  // Some might have `const navigate = useRouter();`
  // We want: `const router = useRouter(); const navigate = (path) => router.push(path);`
  
  if (content.includes('const navigate = useNavigate();')) {
    content = content.replace('const navigate = useNavigate();', 'const router = useRouter();\n  const navigate = (path) => router.push(path);');
    changed = true;
  }
  
  if (content.includes('const navigate = useRouter();')) {
    content = content.replace('const navigate = useRouter();', 'const router = useRouter();\n  const navigate = (path) => router.push(path);');
    changed = true;
  }

  // 4. If we added router but forgot to import it
  if (content.includes('useRouter()') && !content.includes('useRouter')) {
    // wait, if it includes useRouter(), it includes useRouter.
  }
  
  // ensure import { useRouter } is in there if we use it
  if (content.includes('useRouter()') && !content.includes("next/navigation")) {
    // Just inject it after the React import
    content = content.replace(/(import React.*?;\n)/, '$1import { useRouter } from "next/navigation";\n');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, content);
    console.log('Fixed routing logic in:', file);
  }
});
