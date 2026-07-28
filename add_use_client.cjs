const fs = require('fs');
const path = require('path');
const dir = 'src/context';
fs.readdirSync(dir).filter(f => f.endsWith('.jsx')).forEach(file => {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  if (!content.startsWith('"use client";')) {
    fs.writeFileSync(filePath, '"use client";\n' + content);
  }
});
