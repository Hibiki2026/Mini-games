const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const [site, output] = process.argv.slice(2);
const mini = site === 'mini';
if ((!mini && site !== 'workshop') || !output) throw Error('Usage: node generate.cjs mini|workshop output.json');
const paths = mini ? [
  'index.html','app.js','style.css','assets','games','arcade-intro.js','cinematic-intro.js','eight-ball-intro.js','badminton-intro.js','scenes-a.js','scenes-b.js','migration.html','migration.js','offline-2048-sw.js',
  ...['scrap-works','deep-clean','pitagora-factory','deep-1000','demolition-master','miniature-city','domino-workshop','mini-railway','gashan'].map(game=>':(exclude)games/'+game)
] : [
  'factory-collection','workshop-tutorial.js','games/scrap-works','games/deep-clean','games/deep-1000','games/demolition-master','games/miniature-city','games/domino-workshop','assets/thumbnails/scrap-works.svg'
];
const notes = require('./notes.json');
const git = (...args) => execFileSync('git', args, {encoding:'utf8', maxBuffer: 8 * 1024 * 1024});
const names = new Map(Object.entries({
  '2048':'2048','giri-slide':'ギリ止めスライド','quarry-rush':'クォーリー・ラッシュ',
  'block-nuki-volley':'ブロック抜きバレー',
  'tricky-free-kick':'フリーキック','homerun-sign':'3D野球',
  'pin-bowling':'ピンで決めろ！ボウリング','smart-ball':'十球スマートボール',
  'table-tennis':'卓球','hib-brawl':'Hibブロスタ','crane-game':'クレーンハブ',
  'coaster-workshop':'ジェットコースター工房','aqua-park':'巨大ウォータースライダー建設',
  'eight-ball':'8 BALL / ビリヤード','badminton':'逆を突け！バドミントン','board-games':'将棋・オセロ・チェス',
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
// Board games use a shared implementation. Only a game-specific note can
// identify a single board game; a general board-games change stands alone.
const boardNames = new Map([['shogi','将棋'],['othello','オセロ'],['chess','チェス']]);
function fileGame(path) {
  const [, dir] = /^games\/([^/]+)\//.exec(path) || [];
  if (dir) return dir;
  if (/^(?:badminton-intro\.js|assets\/entrance-art\/badminton-smash\.mp4)$/.test(path)) return 'badminton';
  if (/^(?:eight-ball-intro\.js|assets\/entrance-art\/eight-ball-shot\.mp4)$/.test(path)) return 'eight-ball';
  const [, art] = /^assets\/(?:arcade-covers|thumbnails|entrance-art)\/([^/]+)\.[^/.]+$/.exec(path) || [];
  return art === 'block-nuki-volley-gal' ? 'block-nuki-volley' : art || null;
}
function namedGame(detail) {
  const match = /^([^：:]{1,30})[：:]/u.exec(detail);
  if (!match) return null;
  for (const [id, name] of [...names, ...boardNames]) {
    if (id !== 'board-games' && (match[1].trim() === name || match[1].trim() === id)) return id;
  }
  if (match[1].trim() === '裏をかくフリーキック') return 'tricky-free-kick';
  if (match[1].trim() === '当てろ！ホームラン看板') return 'homerun-sign';
  if (match[1].trim() === 'Quarry Rush') return 'quarry-rush';
  return null;
}
function gameFor(changes, detail) {
  const ids = new Set(changes.map(fileGame).filter(Boolean));
  const named = namedGame(detail);
  if (ids.size > 1) {
    // The game itself and its card art can use different folder names.
    if (named && boardNames.has(named) && ids.size === 2 && ids.has(named) && ids.has('board-games') &&
        changes.every(path => fileGame(path) === named || fileGame(path) === 'board-games')) return named;
    return null;
  }
  if (ids.size === 1) {
    const [id] = ids;
    if (id === 'board-games') return named && boardNames.has(named) ? named : null;
    if (!(names.has(id) || boardNames.has(id)) || (named && named !== id)) return null;
    // Shared code, workflow changes and other games break otherwise-adjacent runs.
    if (changes.some(path => !fileGame(path) && !/^(?:README\.md)$/i.test(path))) {
      if (!(named === id && changes.every(path => fileGame(path) || /^(?:app\.js|index\.html|README\.md)$/.test(path)))) return null;
    }
    return id;
  }
  // A description explicitly naming one game can attribute a lobby-only card change.
  if (named && changes.length && changes.every(path => /^(?:app\.js|index\.html)$/.test(path))) return named;
  return null;
}
function localizedFallback(changes, game) {
  const art = changes.length > 0 && changes.every(path => /^assets\/(?:arcade-covers|thumbnails)\//.test(path));
  const area = names.get(game) || boardNames.get(game) || (mini ? 'ミニゲーム集' : '工場ゲーム集');
  return area+(art ? '：サムネイルを更新。' : '：軽微な修正。');
}
const historyPath = path => /^(?:scripts\/update-history\/|updates\.(?:js|css)$|update-history(?:-backup)?\.json$|\.github\/workflows\/pages\.yml$)/.test(path);
function maintenanceOnly(sha, changes) {
  if (!changes.length || !changes.some(historyPath) || !changes.every(p=>p==='index.html'||historyPath(p))) return false;
  if (!changes.includes('index.html')) return true;
  const normalized = html => html.replace(/(\bupdates\.(?:css|js))(?:\?v=[\w.-]+)?(?=["'])/g,'$1');
  try { return normalized(git('show',sha+'^1:index.html')) === normalized(git('show',sha+':index.html')); }
  catch { return false; }
}
const topics = [
  [/\b(?:ai|cpu|autoplay)\b/i,'AI・CPU'],
  [/\b(?:sav(?:e|ed|ing)|transfer|backup|import|export|checkpoint)\b/i,'保存・引き継ぎ'],
  [/\b(?:touch|swip(?:e|es|ed|ing)|pointer|keyboard|drag)\b/i,'入力操作'],
  [/\b(?:paddle|claw|ball|(?:top|side|back)?spin|bounce|scoop|smash|pieces?|collisions?|physics)\b/i,'ゲーム内の動き・当たり判定'],
  [/\b(?:camera|render|view|visual|animation|canvas|webgl)\b/i,'画面表示・演出'],
  [/\b(?:score|ranking|record|leaderboard)\b/i,'得点・記録'],
  [/\b(?:replay|start|restart|menu)\b/i,'開始・やり直しの操作']
];
function expandedFallback(changes, original, game, detail) {
  if (!game || !/：軽微な修正。$/.test(detail)) return detail;
  const title = names.get(game) || boardNames.get(game);
  const found = topics.filter(([pattern]) => pattern.test(original)).map(([,label])=>label).slice(0,3);
  if (found.length) return title+'：'+found.join('、')+'に関する実装を更新。';
  if (changes.some(path=>/\.(?:[cm]?js|html|ts)$/i.test(path) && path.startsWith('games/'))) {
    return title+'：ゲーム本体の実装を更新。';
  }
  if (changes.some(path=>/\.css$/i.test(path))) return title+'：ゲーム画面のスタイルを修正。';
  return title+'：ゲーム用のファイルを更新。';
}
const records = git('log','--first-parent','--full-history','--full-diff','--diff-merges=first-parent',
  '--no-renames','--name-only','-z','--format=%x1e%H%x00%cI%x00%s%x00%(trailers:key=Update-Note-Ja,valueonly,separator=%20)%x00',
  'HEAD','--',...paths);
const history = records.split('\x1e').filter(record=>record.trim()).map(record=>{
  const [sha, date, original='', custom='', ...rawChanges] = record.split('\0');
  const changes = rawChanges.map(s=>s.replace(/^\n+/, '')).filter(Boolean);
  if (maintenanceOnly(sha, changes)) return null;
  let detail = notes[sha] || notes[sha.slice(0,7)] || [custom, original].map(s=>s.trim()).find(japaneseNote) || '';
  if (original === 'ゲーム集にアップデート履歴を追加') detail = 'ホームに「アップデート履歴」を追加。バージョンと更新日時が見られるようになった。';
  // Reviewed exceptions: these shared files only add or change one game's feature.
  const reviewedGame = {'d846d58':'2048','8b88626':'hib-brawl','ef9da30':'hib-brawl','bbd5336':'hib-brawl','f4d87c8':'suika','f117e1e':'homerun-sign','f6a4d12':'pin-bowling','21cc42c':'table-tennis','28be3ec':'pacman','9832a82':'eight-ball','ac5520c':'eight-ball','df9d92e':'table-tennis','27d8066':'table-tennis','812431d':'table-tennis'};
  const game = reviewedGame[sha.slice(0,7)] || gameFor(changes, detail);
  if (!detail) detail = localizedFallback(changes,game);
  const fullDetail = expandedFallback(changes,original,game,detail);
  return {sha,date,detail:detail.slice(0,380),...(fullDetail===detail ? {} : {fullDetail}),game,gameName: game ? names.get(game) || boardNames.get(game) : null};
}).filter(row=>row && /^[0-9a-f]{40}$/.test(row.sha) && row.detail);
if (!history.length) throw Error('No updates found');
fs.writeFileSync(output, JSON.stringify({site,language:'ja',format:4,history},null,2)+'\n');

