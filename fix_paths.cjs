const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, 'src/features/advanced-valuation');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts') || fullPath.endsWith('.js') || fullPath.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      // We need to replace @/ with the relative path to src/features/advanced-valuation
      // Calculate relative path from this file's dir to the advanced-valuation dir
      let relativeToRoot = path.relative(path.dirname(fullPath), targetDir);
      if (relativeToRoot === '') relativeToRoot = '.';
      
      const newImportBase = relativeToRoot.replace(/\\/g, '/');
      
      // Replace @/ with relative path + /
      const newContent = content.replace(/@\//g, newImportBase + '/');
      
      if (content !== newContent) {
        fs.writeFileSync(fullPath, newContent, 'utf8');
        console.log(`Updated ${fullPath}`);
      }
    }
  }
}

processDir(targetDir);
console.log('Done fixing paths.');
