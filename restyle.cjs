const fs = require('fs');
const path = require('path');

const replacements = [
  // Layout containers
  { regex: /bg-slate-900\/40 border border-slate-800 rounded-xl/g, replace: 'bg-black/20 border-r border-white/10 rounded-none' },
  { regex: /bg-slate-900\/40 border border-slate-800 rounded-lg/g, replace: 'bg-black/20 border-l border-white/10 rounded-none' },
  { regex: /bg-slate-950\/60 border-t border-slate-850/g, replace: 'bg-black/40 border-t border-white/10' },

  // Headers
  { regex: /text-xs font-mono font-bold tracking-wider text-orange-400 mb-3/g, replace: 'text-[10px] uppercase tracking-tighter text-white/30 font-bold mb-3 block' },
  
  // Specific buttons
  { regex: /bg-slate-800\/80 border-orange-500\/60 shadow-lg text-slate-100/g, replace: 'bg-white/10 border-yellow-500/50 text-white' },
  { regex: /bg-slate-950\/40 border-slate-850 text-slate-400 hover:bg-slate-900\/60 hover:border-slate-800 hover:text-slate-200/g, replace: 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80' },
  { regex: /bg-slate-950\/40 text-slate-400 border-slate-800 hover:bg-slate-900/g, replace: 'bg-white/5 text-white/40 border-white/10 hover:bg-white/10' },
  { regex: /bg-slate-950\/40 border-slate-850 text-slate-500 hover:text-slate-300/g, replace: 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80' },
  { regex: /bg-slate-950\/40 border-slate-800 text-slate-400 hover:bg-slate-900 hover:text-slate-200/g, replace: 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80' },
  { regex: /bg-slate-950\/40 border-slate-800 text-slate-400 hover:bg-slate-900\/60/g, replace: 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10' },
  { regex: /bg-slate-950\/40 border-slate-800/g, replace: 'bg-white/5 border-white/10' },

  // Generic slate colors
  { regex: /text-slate-300/g, replace: 'text-white/80' },
  { regex: /text-slate-400/g, replace: 'text-white/60' },
  { regex: /text-slate-500/g, replace: 'text-white/40' },
  { regex: /text-slate-200/g, replace: 'text-white' },
  { regex: /text-slate-100/g, replace: 'text-white' },
  { regex: /text-slate-600/g, replace: 'text-white/30' },
  
  { regex: /bg-slate-950\/60/g, replace: 'bg-white/5' },
  { regex: /border-slate-800\/80/g, replace: 'border-white/10' },
  
  { regex: /bg-slate-900\/60/g, replace: 'bg-white/5' },
  { regex: /bg-slate-900\/40/g, replace: 'bg-black/20' },
  { regex: /bg-slate-900/g, replace: 'bg-white/10' },
  
  { regex: /bg-slate-950\/40/g, replace: 'bg-white/5' },
  { regex: /bg-slate-950\/30/g, replace: 'bg-black/40' },
  { regex: /bg-slate-950/g, replace: 'bg-black' },
  
  { regex: /bg-slate-800/g, replace: 'bg-white/10' },
  { regex: /bg-slate-500/g, replace: 'bg-white/60' },
  { regex: /bg-slate-400/g, replace: 'bg-white/40' },
  
  { regex: /border-slate-800/g, replace: 'border-white/10' },
  { regex: /border-slate-850/g, replace: 'border-white/10' },
  
  // Orange -> Yellow
  { regex: /orange-400/g, replace: 'yellow-500' },
  { regex: /orange-500/g, replace: 'yellow-500' },
  { regex: /orange-600/g, replace: 'yellow-600' },
  
  // Emerald -> Green
  { regex: /emerald-400/g, replace: 'green-400' },
  { regex: /emerald-500/g, replace: 'green-500' },
];

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let modified = false;
      for (const r of replacements) {
        if (content.match(r.regex)) {
          content = content.replace(r.regex, r.replace);
          modified = true;
        }
      }
      if (modified) {
        fs.writeFileSync(fullPath, content);
      }
    }
  }
}

processDir('src/components');
console.log('Styles replaced in src/components');
