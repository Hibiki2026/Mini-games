const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const [site, output] = process.argv.slice(2);
const mini = site === 'mini';
if ((!mini && site !== 'workshop') || !output) throw Error('Usage: node generate.cjs mini|workshop output.json');
const paths = mini ? [
  'index.html','app.js','style.css','assets','games','arcade-intro.js','scenes-a.js','scenes-b.js','migration.html','migration.js','offline-2048-sw.js',
  ...['scrap-works','deep-clean','pitagora-factory','deep-1000','demolition-master','miniature-city','domino-workshop','mini-railway','gashan'].map(game=>':(exclude)games/'+game)
] : [
  'factory-collection','workshop-tutorial.js','games/scrap-works','games/deep-clean','games/deep-1000','games/demolition-master','games/miniature-city','games/domino-workshop','assets/thumbnails/scrap-works.svg'
];
const notes = require('./notes.json');
const git = (...args) => execFileSync('git', args, {encoding:'utf8', maxBuffer: 8 * 1024 * 1024});
const rows = git('log','--first-parent','--full-history','-n','40','--format=%H%x09%cI%x09%s','HEAD','--',...paths);
const history = rows.trim().split('\n').filter(Boolean).map(line=>{
  const [sha, date, ...subject] = line.split('\t');
  const original = subject.join(' ').trim();
  let detail = notes[sha.slice(0,7)] || original;
  if (original === 'ゲーム集にアップデート履歴を追加') detail = 'ホームに「アップデート履歴」を追加。バージョン・更新日時・改善内容が見られるようになった。';
  return {sha,date,detail:detail.slice(0,380)};
}).filter(row=>row.detail);
if (!history.length) throw Error('No updates found');
fs.writeFileSync(output, JSON.stringify({site,history},null,2)+'\n');
