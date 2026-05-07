const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

function addA11y(content) {
  // Add tabIndex={0} and role="button" to interactive divs
  // Match <div ... onClick={...} ... >
  let newContent = content.replace(/(<div)([^>]*onClick={[^}]+})([^>]*>)/g, (match, p1, p2, p3) => {
    if (match.includes('tabIndex')) return match;
    // Add tabIndex={0} and role="button"
    // Also, we should theoretically add onKeyDown, but standardizing tabindex is the first request.
    return p1 + ' tabIndex={0} role="button"' + p2 + p3;
  });
  
  // Find <button ...>icon</button> and add aria-label
  newContent = newContent.replace(/<button([^>]*)>([^<]+)<\/button>/g, (match, attrs, text) => {
    if (attrs.includes('aria-label')) return match;
    const cleanText = text.trim();
    // If it contains Arabic or English letters, it's not an icon-only button
    if (/[a-zA-Z\u0600-\u06FF]/.test(cleanText)) {
      return match;
    }
    
    // It's icon only! Let's infer label
    let label = "isEn ? 'Action' : 'إجراء'";
    if (attrs.includes('title={')) {
      let titleMatch = attrs.match(/title={([^}]+)}/);
      if (titleMatch) label = titleMatch[1];
    } else if (cleanText === '×' || cleanText === '✕' || cleanText === '❌') {
      label = "isEn ? 'Close' : 'إغلاق'";
    } else if (cleanText === '+') {
      label = "isEn ? 'Add' : 'إضافة'";
    } else if (cleanText.includes('🔄')) {
      label = "isEn ? 'Toggle Currency' : 'تغيير العملة'";
    } else if (cleanText.includes('💡')) {
      label = "isEn ? 'Excel Tip' : 'نصيحة الإكسل'";
    }
    
    return `<button aria-label={${label}}${attrs}>${text}</button>`;
  });

  return newContent;
}

let changedFiles = 0;
walkDir('./src/components', (filePath) => {
  if (filePath.endsWith('.jsx')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let updated = addA11y(content);
    if (updated !== content) {
      fs.writeFileSync(filePath, updated, 'utf8');
      changedFiles++;
    }
  }
});

let appPath = './src/App.jsx';
let appContent = fs.readFileSync(appPath, 'utf8');
let appUpdated = addA11y(appContent);
if (appUpdated !== appContent) {
  fs.writeFileSync(appPath, appUpdated, 'utf8');
  changedFiles++;
}

console.log('Fixed ' + changedFiles + ' files.');
