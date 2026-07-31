const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/**/*.{jsx,tsx}');

let modifiedCount = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Pattern 1: Wrap <ResponsiveContainer ...> ... </ResponsiveContainer> with the div wrapper
  // We have to be careful with indentation and multiline.
  // We'll use a regex that finds <ResponsiveContainer and its matching closing tag if we can,
  // or we can just replace the opening tag and closing tag separately.
  
  // This is tricky because there might be multiple per file, and they could be already wrapped.
  if (content.includes('<ResponsiveContainer') && !content.includes('min-w-0 w-full')) {
    content = content.replace(/(<ResponsiveContainer[^>]*>)/g, '<div className="min-w-0 w-full" style={{ minWidth: 260, minHeight: 260 }}>\n$1');
    content = content.replace(/(<\/ResponsiveContainer>)/g, '$1\n</div>');
  }

  // Pattern 2: Fix Legend
  if (content.includes('<Legend') && !content.includes('wrapperStyle={{ fontSize: 12, whiteSpace: \'normal\', overflowWrap: \'break-word\' }}')) {
    // If it's a self-closing legend <Legend ... />
    content = content.replace(/<Legend([^>]*)\/>/g, (match, p1) => {
      // Don't add if wrapperStyle already exists
      if (p1.includes('wrapperStyle')) return match;
      return `<Legend${p1} wrapperStyle={{ fontSize: 12, whiteSpace: 'normal', overflowWrap: 'break-word' }} layout="horizontal" />`;
    });
    // If it's <Legend ...></Legend>
    content = content.replace(/<Legend([^>]*)>(.*?)<\/Legend>/gs, (match, p1, p2) => {
       if (p1.includes('wrapperStyle')) return match;
       return `<Legend${p1} wrapperStyle={{ fontSize: 12, whiteSpace: 'normal', overflowWrap: 'break-word' }} layout="horizontal">${p2}</Legend>`;
    });
  }

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    modifiedCount++;
    console.log(`Modified ${file}`);
  }
});

console.log(`Done. Modified ${modifiedCount} files.`);
