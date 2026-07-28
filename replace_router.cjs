const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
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
  let modified = false;
  
  if (content.includes('react-router-dom')) {
    content = content.replace(/import\s+\{([^}]+)\}\s+from\s+['"]react-router-dom['"];?/g, (match, imports) => {
      let newImports = imports
        .replace(/useNavigate/g, 'useRouter')
        .replace(/useLocation/g, 'usePathname')
        .replace(/NavLink/g, '')
        .replace(/Link/g, '')
        .replace(/\bRoutes\b/g, '')
        .replace(/\bRoute\b/g, '')
        .replace(/\bNavigate\b/g, '')
        .replace(/,/g, ' ')
        .trim();
      
      let nextNavImports = newImports.split(/\s+/).filter(i => i.trim().length > 0).join(', ');
      
      let res = `import Link from 'next/link';\n`;
      if (nextNavImports.length > 0) {
        res += `import { ${nextNavImports} } from 'next/navigation';\n`;
      }
      return res;
    });
    modified = true;
  }
  
  if (content.includes('<NavLink')) {
    content = content.replace(/<NavLink/g, '<Link').replace(/<\/NavLink>/g, '</Link>');
    modified = true;
  }
  
  if (content.includes('useNavigate(')) {
    content = content.replace(/useNavigate\(/g, 'useRouter(');
    modified = true;
  }
  
  if (content.includes('useLocation(')) {
    content = content.replace(/useLocation\(/g, 'usePathname(');
    modified = true;
  }
  
  if (content.includes('<Navigate ')) {
    content = content.replace(/<Navigate\s+to=\{([^}]+)\}.*?\/>/g, 'null /* redirect needed */');
    modified = true;
  }
  
  // Also 'to=' needs to be 'href=' in Link
  if (content.includes('<Link ')) {
    content = content.replace(/<Link\s+([^>]*?)to=/g, '<Link $1href=');
    modified = true;
  }

  if (modified) {
    fs.writeFileSync(file, content);
  }
});
console.log('Router replaced successfully');
