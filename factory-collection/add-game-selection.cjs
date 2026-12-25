'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2]);

function addStyle(file) {
  const html = fs.readFileSync(file, 'utf8');
  if (/<link\b[^>]*\bhref=["'][^"']*game-selection\.css(?:\?[^"']*)?["']/i.test(html)) return;
  const href = path.relative(path.dirname(file), path.join(root, 'game-selection.css')).split(path.sep).join('/');
  const tag = '<link rel="stylesheet" href="' + href + '?v=1">';
  const result = html.replace(/<\/head\s*>/i, end => tag + end);
  if (result === html) {
    const fallback = html.replace(/<\/title\s*>/i, end => end + tag);
    if (fallback === html) throw Error('Missing HTML head in ' + file);
    fs.writeFileSync(file, fallback);
  } else {
    fs.writeFileSync(file, result);
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.isFile() && file.endsWith('.html')) addStyle(file);
  }
}

addStyle(path.join(root, 'index.html'));
walk(path.join(root, 'games'));
