const fs = require('fs');
const path = require('path');

let content = fs.readFileSync('src/components/TargetStats.tsx', 'utf8');

content = content.replace('bg-black/20 border-r border-white/10 rounded-none', 'bg-black/20 border-l border-white/10 p-4 gap-6');
content = content.replace(/bg-black\/80 p-5 rounded-lg border border-white\/10/g, 'bg-white/5 border border-white/10 rounded p-4');
content = content.replace(/bg-black\/50 p-3\.5 rounded-lg border border-white\/10/g, 'bg-white/5 p-3 rounded border border-white/10');
content = content.replace(/bg-white\/10\/90/g, 'bg-black');
content = content.replace(/<span className="text-\[10px\] font-mono text-white\/40 tracking-wider flex items-center gap-1\.5">/g, '<label className="text-[10px] uppercase tracking-tighter text-white/30 font-bold mb-3 block flex items-center gap-2">');

fs.writeFileSync('src/components/TargetStats.tsx', content);

let controlsContent = fs.readFileSync('src/components/SimulatorControls.tsx', 'utf8');
controlsContent = controlsContent.replace(/bg-white\/5 p-6/g, 'bg-black/40 p-6');
controlsContent = controlsContent.replace(/bg-white\/5 border-t/g, 'bg-black/40 border-t');
fs.writeFileSync('src/components/SimulatorControls.tsx', controlsContent);

let canvasContent = fs.readFileSync('src/components/CanvasSimulator.tsx', 'utf8');
canvasContent = canvasContent.replace(/bg-white\/10\/90/g, 'bg-black/60 backdrop-blur-md');
canvasContent = canvasContent.replace(/className="absolute top-4 left-4 z-10 flex gap-2"/g, 'className="absolute top-6 left-6 z-10 flex gap-2"');
fs.writeFileSync('src/components/CanvasSimulator.tsx', canvasContent);

