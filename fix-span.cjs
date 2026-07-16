const fs = require('fs');

let content = fs.readFileSync('src/components/TargetStats.tsx', 'utf8');
content = content.replace(/<\/span>\n          <span className="text-\[14px\]/g, '</label>\n          <span className="text-[14px]');
fs.writeFileSync('src/components/TargetStats.tsx', content);

