// The lobby's accessible labels are the canonical game names. Include titles
// supplied during the build (Gashan), and older URLs no longer in the lobby.
const fs = require('node:fs');
const path = require('node:path');
const dist = process.argv[2];
const lobby = fs.readFileSync(path.join(dist,'index.html'),'utf8');
const names = new Map();
for (const [link] of lobby.matchAll(/<a\b[^>]*\bdata-game="[^"]+"[^>]*>/gi)) {
  const id = link.match(/data-game="([^"]+)"/)[1];
  const label = link.match(/aria-label="([^"]+)"/)?.[1];
  if (label) names.set(id,label.replace(/を遊ぶ$/,''));
}
for (const game of fs.readdirSync(path.join(dist,'games'), {withFileTypes:true})) {
  if (!game.isDirectory()) continue;
  const folder = path.join(dist,'games',game.name);
  const name = names.get(game.name);
  const tutorial = name ? `<script src="../../tutorial-mode.js?v=3" data-game="${game.name}"></script>` : '';
  const tag = tutorial + `<script defer src="../../game-report.js?v=feedback2" data-source="workshop"${name ? ' data-name="'+name+'"' : ''}></script>`;
  for (const file of fs.readdirSync(folder).filter(name => name.endsWith('.html'))) {
    const page = path.join(folder,file);
    const html = fs.readFileSync(page,'utf8');
    if (html.includes('../../game-report.js')) {
      fs.writeFileSync(page, html.replace(/(\.\.\/\.\.\/game-report\.js)(?:\?v=[^"']+)?(?=["'])/g, '$1?v=feedback2'));
      continue;
    }
    const result = html.replace(/workshop-tutorial\.js(?:\?[^"]*)?"/g,'workshop-tutorial.js?v=3"').replace(/<\/title>/i, () => '</title>' + tag);
    if (html === result) throw Error('Missing game title in ' + page);
    fs.writeFileSync(page,result);
  }
}
