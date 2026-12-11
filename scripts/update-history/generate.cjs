const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const [site, output] = process.argv.slice(2);
const mini = site === 'mini';
if ((!mini && site !== 'workshop') || !output) throw Error('Usage: node generate.cjs mini|workshop output.json');
const gameNames = Object.freeze({
  'gashan':'ガシャン！ リサイクル工場',
  'scrap-works':'スクラップワークス',
  'deep-clean':'大掃除',
  'pitagora-factory':'無限ピタゴラ工房',
  'deep-1000':'地下1000m 掘削会社',
  'demolition-master':'ビル解体マスター',
  'miniature-city':'ミニチュアシティ',
  'domino-workshop':'ひとふでドミノ工房',
  'mini-railway':'ミニ鉄道王国',
  'full-load-rush':'満載ラッシュ',
  'coaster-workshop':'ジェットコースター工房',
  'karakuri-factory':'からくり機械製造所',
  'aqua-park':'巨大ウォータースライダー建設'
});
const artwork = Object.freeze({
  'factory-collection/gashan-press.webp':'gashan',
  'factory-collection/gashan-tutorial.patch':'gashan',
  'factory-collection/scrap-works-cover.webp':'scrap-works',
  'assets/thumbnails/scrap-works.svg':'scrap-works',
  'factory-collection/pitagora-factory-cover.webp':'pitagora-factory',
  'factory-collection/deep-1000-cover.webp':'deep-1000',
  'factory-collection/demolition-master-cover.webp':'demolition-master',
  'factory-collection/miniature-city-cover.webp':'miniature-city',
  'factory-collection/domino-workshop-cover.webp':'domino-workshop',
  'factory-collection/coaster-workshop-cover.svg':'coaster-workshop',
  'factory-collection/karakuri-factory-cover.svg':'karakuri-factory'
});
const paths = mini ? [
  'index.html','app.js','style.css','assets','games','arcade-intro.js','scenes-a.js','scenes-b.js','migration.html','migration.js','offline-2048-sw.js',
  ...['scrap-works','deep-clean','pitagora-factory','deep-1000','demolition-master','miniature-city','domino-workshop','mini-railway','gashan'].map(game=>':(exclude)games/'+game)
] : [
  'factory-collection','workshop-tutorial.js',...Object.keys(gameNames).map(game=>'games/'+game),'assets/thumbnails/scrap-works.svg'
];
const notes = require('./notes.json');
const git = (...args) => execFileSync('git', args, {encoding:'utf8', maxBuffer: 32 * 1024 * 1024});
const title = '%H%x09%cI%x09%s%x09%(trailers:key=Update-Note-Ja,valueonly,separator=%20)';
const base = ['log','--first-parent','--full-history'];
const own = (object,key) => Object.prototype.hasOwnProperty.call(object,key);
function identity(changed,detail,currentSha) {
  const games = new Set();
  let shared = false, otherGame = false;
  for (const path of changed) {
    const id = /^games\/([^/]+)\//.exec(path)?.[1];
    if (id && own(gameNames,id)) games.add(id);
    else if (own(artwork,path)) games.add(artwork[path]);
    else if (id) otherGame = true;
    else if (path.startsWith('factory-collection/') || path === 'workshop-tutorial.js') shared = true;
  }
  if (games.size > 1 || otherGame) return null;
  if (shared) {
    // A specifically annotated single-game catalog/build change is not a hub-wide update.
    if (games.size === 0 && changed.length === 1 && notes[currentSha] &&
        /^factory-collection\/(?:index\.html|build\.sh|transitions\.js)$/.test(changed[0]))
      return Object.keys(gameNames).find(id=>detail.startsWith(gameNames[id]+'：')) || null;
    return null;
  }
  if (games.size === 1) return games.values().next().value;
  return Object.keys(gameNames).find(id=>detail.startsWith(gameNames[id]+'：')) || null;
}
const entries = mini
  ? git(...base,'-n','40','--format='+title,'HEAD','--',...paths).trim().split('\n').filter(Boolean).map(header=>[header,[]])
  : git(...base,'--diff-merges=first-parent','--name-only','--full-diff','--no-renames','--root','-z','--format=%x1e'+title,'HEAD','--',...paths)
    .split('\x1e').filter(Boolean).map(record=>{
      const [header,...files]=record.split('\0');
      return [header,files.map(file=>file.replace(/^\n+/,'')).filter(Boolean)];
    });
const history = entries.map(([header,changed])=>{
  const [sha, date, subject, ...trailers] = header.split('\t');
  const original = (subject || '').trim();
  const custom = trailers.join(' ').trim();
  let detail = notes[sha.slice(0,7)] || custom || original;
  const game = mini ? null : identity(changed,detail,sha.slice(0,7));
  if (!mini && !/[ぁ-ゖァ-ヺ一-龯]/.test(detail)) detail = (gameNames[game] || '工場ゲーム集')+'：軽微な修正';
  if (original === 'ゲーム集にアップデート履歴を追加') detail = 'ホームに「アップデート履歴」を追加。バージョン・更新日時・改善内容が見られるようになった。';
  return {sha,date,detail:detail.slice(0,380),...(!mini ? {game} : {})};
}).filter(row=>row.detail);
if (!history.length) throw Error('No updates found');
fs.writeFileSync(output, JSON.stringify({site,...(!mini ? {gameNames} : {}),history},null,2)+'\n');
