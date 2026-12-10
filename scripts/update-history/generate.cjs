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
const names = new Map(Object.entries({
  '2048':'2048','giri-slide':'ギリ止めスライド','quarry-rush':'クォーリー・ラッシュ',
  'table-tennis':'卓球','crane-game':'クレーンハブ','board-games':'将棋・オセロ・チェス',
  'collapse-tower':'崩壊寸前タワー','sway-fruit':'横揺れフルーツ','block-blast':'ブロックブラスト',
  'tetris':'テトリス','suika':'スイカゲーム','garden-gnome':'ガーデンノーム','pacman':'パックマン',
  'floppy2048':'フロッピー2048','floppy-bird':'フロッピーバード'
}));
function japaneseNote(value) {
  const text = value.trim();
  // Japanese punctuation and a game name alone don't make English prose a Japanese note.
  return /[ぁ-ゖ]/u.test(text) &&
    !/^(?:add|fix|update|adjust|improve|remove|change|enable|restore|prevent|make|refresh|register|support|build|refactor|feat|chore)\b/i.test(text) &&
    !/(?:[A-Za-z]{2,}[ \t]+){2,}[A-Za-z]{2,}/.test(text);
}
function localizedFallback(sha, original) {
  let paths = [];
  try { paths = git('diff','--name-only','-z',sha+'^1',sha).split('\0'); } catch {}
  const keys = new Set(paths.flatMap(path => {
    const parts = path.split('/');
    return parts[0]==='games' ? [parts[1]] :
      /^(?:assets\/(?:arcade-covers|thumbnails)\/)/.test(path) ? [parts[2].replace(/\.[^.]+$/,'')] : [];
  }));
  const labels = [...keys].map(key => names.get(key)).filter(Boolean);
  const area = labels.length && labels.length<=3 ? labels.join('・') : (mini ? 'ミニゲーム集' : '工場ゲーム集');
  const onlyArt = paths.length>0 && paths.every(path=>/^(?:assets\/(?:arcade-covers|thumbnails)\/)/.test(path));
  const kind = onlyArt ? 'サムネイルを更新' :
    /^(?:fix|prevent|correct|resolve|avoid|restore|repair)\b/i.test(original) ? '不具合を修正' : '内容を更新';
  return area+'：'+kind+'。詳しくはバージョン番号から確認できる。';
}
const rows = git('log','--first-parent','--full-history','-n','40','--format=%H%x09%cI%x09%s%x09%(trailers:key=Update-Note-Ja,valueonly,separator=%20)','HEAD','--',...paths);
const history = rows.trim().split('\n').filter(Boolean).map(line=>{
  const [sha, date, subject = '', ...trailers] = line.split('\t');
  const original = subject.trim();
  const custom = trailers.join(' ').trim();
  let detail = notes[sha.slice(0,7)] || [custom, original].find(japaneseNote) || localizedFallback(sha, original);
  if (original === 'ゲーム集にアップデート履歴を追加') detail = 'ホームに「アップデート履歴」を追加。バージョン・更新日時・改善内容が見られるようになった。';
  return {sha,date,detail:detail.slice(0,380)};
}).filter(row=>row.detail);
if (!history.length) throw Error('No updates found');
fs.writeFileSync(output, JSON.stringify({site,language:'ja',history},null,2)+'\n');
