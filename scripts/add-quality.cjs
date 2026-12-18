'use strict';
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(process.argv[2]||'.');
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){if(!['vendor','node_modules'].includes(e.name))walk(p);continue;}if(!e.name.endsWith('.html')||e.name==='bridge.html')continue;let s=fs.readFileSync(p,'utf8');const game=path.relative(path.join(root,'games'),p).split(path.sep)[0];if(!game||game==='..')continue;const rel=f=>path.relative(path.dirname(p),path.join(root,f)).split(path.sep).join('/');const tags='<script src="'+rel('quality-ui.js')+'?v=fx2" data-game="'+game+'"></script>';
 // Replace legacy shared scripts on existing pages; inject the same effects-only runtime for imported Gashan.
 const legacy=/<script\s+src="[^"]*\/quality-core\.js(?:\?[^"]*)?"\s*><\/script>\s*<script\s+src="[^"]*\/quality-ui\.js(?:\?[^"]*)?"\s+data-game="[^"]*"\s*><\/script>/i;
 if(legacy.test(s)){fs.writeFileSync(p,s.replace(legacy,tags));continue;}
 if(s.includes('quality-ui.js'))continue;
 const re=/<meta[^>]*charset[^>]*>/i;if(re.test(s))s=s.replace(re,m=>m+tags);else s=s.replace(/<head[^>]*>/i,m=>m+tags);fs.writeFileSync(p,s);}}
walk(path.join(root,'games'));
