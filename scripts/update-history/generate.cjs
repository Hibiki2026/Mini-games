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
function workshopLabel(sha, original) {
  let changed = '';
  try { changed = git('diff','--name-only',sha+'^',sha); } catch {}
  const areas = {'miniature-city':'ミニチュアシティ','domino-workshop':'ひとふでドミノ工房','scrap-works':'スクラップワークス','deep-clean':'大掃除','deep-1000':'地下1000m 掘削会社','demolition-master':'ビル解体マスター'};
  const labels = Object.entries(areas).filter(([id])=>changed.includes('games/'+id+'/')).map(([,name])=>name);
  const area = labels.length ? labels.join('・') : '工場ゲーム集';
  const kind = /^(fix|prevent|correct|resolve|avoid|restore|repair)\b/i.test(original) ? '不具合を修正' : '内容を更新';
  return area+'：'+kind+'。詳しくはバージョン番号から確認できる。';
}
const rows = git('log','--first-parent','--full-history','-n','40','--format=%H%x09%cI%x09%s%x09%(trailers:key=Update-Note-Ja,valueonly,separator=%20)','HEAD','--',...paths);
const history = rows.trim().split('\n').filter(Boolean).map(line=>{
  const [sha, date, subject, ...trailers] = line.split('\t');
  const original = (subject || '').trim();
  const custom = trailers.join(' ').trim();
  let detail = notes[sha.slice(0,7)] || custom || original;
  if (!mini && !/[ぁ-ゖ。！？]/.test(detail)) detail = workshopLabel(sha, original);
  if (original === 'ゲーム集にアップデート履歴を追加') detail = 'ホームに「アップデート履歴」を追加。バージョン・更新日時・改善内容が見られるようになった。';
  return {sha,date,detail:detail.slice(0,380)};
}).filter(row=>row.detail);
if (!history.length) throw Error('No updates found');
fs.writeFileSync(output, JSON.stringify({site,history},null,2)+'\n');
