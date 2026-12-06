'use strict';

// Zero-install build gate, also used by Render's Static Site build command.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=__dirname;
const required=[
  'index.html','world.js','core.js','scene.js','game.js','README.md',
  'precision.js','helpers.js','navigation.js','workshop.css',
  'vendor/three.module.js','vendor/THREE-LICENSE.txt',
  'world.test.cjs','core.test.cjs'
];

function fail(message){console.error('Validation failed: '+message);process.exit(1);}
function run(args,options={}){
  const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',...options});
  if(result.error)fail(result.error.message);
  if(result.status!==0)fail('node '+args.join(' ')+' exited with '+(result.status??result.signal));
}

for(const file of required){
  const absolute=path.join(root,file);
  if(!fs.existsSync(absolute)||!fs.statSync(absolute).isFile()||fs.statSync(absolute).size===0)fail('Missing or empty '+file);
}
console.log('Required distribution files: present.');

// Validate every local runtime module, including precision controls and helper
// navigation added after the first release. Missing nested imports fail the build.
const modules=fs.readdirSync(root).filter(file=>file.endsWith('.js'));
for(const file of modules){
  const source=fs.readFileSync(path.join(root,file),'utf8');
  // Explicit module input avoids relying on the parent repository's package type.
  run(['--input-type=module','--check'],{input:source,stdio:['pipe','inherit','inherit']});
  for(const match of source.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)){
    const dependency=match[1].split('?')[0].split('#')[0];
    if(!dependency.startsWith('./')&&!dependency.startsWith('../'))fail(file+' has a non-local import: '+dependency);
    const resolved=path.resolve(root,dependency);
    if(!resolved.startsWith(root+path.sep)||!fs.existsSync(resolved))fail(file+' has an unresolved local import: '+dependency);
  }
}
run(['--check','world.js']);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const match of html.matchAll(/<script\b[^>]*\bsrc=['"]([^'"]+)['"]/g)){
  const source=match[1].split('?')[0];
  if(!fs.existsSync(path.join(root,source)))fail('Missing HTML script '+source);
}
for(const match of html.matchAll(/<link\b[^>]*\bhref=['"]([^'"]+)['"]/g)){
  const resource=match[1].split('?')[0].split('#')[0];
  if(resource&&!/^(https?:|data:)/.test(resource)&&!fs.existsSync(path.join(root,resource)))fail('Missing HTML resource '+resource);
}
const vendor=fs.readFileSync(path.join(root,'vendor/three.module.js'),'utf8');
if(!/REVISION\s*=\s*['"]170['"]/.test(vendor))fail('Expected bundled Three.js r170.');
if(!/MIT License/.test(fs.readFileSync(path.join(root,'vendor/THREE-LICENSE.txt'),'utf8')))fail('Missing Three.js license notice.');
console.log('JavaScript syntax and bundled references: valid.');

run(['world.test.cjs']);
run(['core.test.cjs']);
require('./world.js');
const W=globalThis.CleanWorld;
const totals={stages:W.STAGES.length,areas:W.STAGES.reduce((n,s)=>n+s.zones.length,0),tasks:W.stageTotals.reduce((n,t)=>n+t,0)};
if(totals.stages!==12||totals.areas!==75||totals.tasks!==24801)fail('Campaign totals changed unexpectedly: '+JSON.stringify(totals));
console.log('\nDEEP CLEAN validation passed: '+totals.stages+' stages / '+totals.areas+' areas / '+totals.tasks.toLocaleString('en-US')+' tasks.');
