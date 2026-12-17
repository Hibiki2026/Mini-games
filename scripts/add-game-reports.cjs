// Run from the repo root after importing standalone HTML games.
// The shared player already handles every catalog entry, including hash URLs.
const fs = require('node:fs');
const path = require('node:path');
const dir = process.argv[2] || '.';
const tag = '<script defer src="../../game-report.js?v=feedback2" data-source="mini"></script>';
for (const game of fs.readdirSync(path.join(dir,'games'), {withFileTypes:true})) {
  if (!game.isDirectory()) continue;
  const folder = path.join(dir,'games',game.name);
  for (const file of fs.readdirSync(folder).filter(name => name.endsWith('.html'))) {
    const page = path.join(folder,file);
    const html = fs.readFileSync(page,'utf8');
    if (html.includes('../../game-report.js')) continue;
    const result = html.replace(/<\/title>/i, '$&' + tag);
    if (html === result) throw Error('Missing game title in ' + page);
    fs.writeFileSync(page,result);
  }
}
