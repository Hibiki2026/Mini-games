#!/usr/bin/env bash
set -euo pipefail
node --check ai-daily-blog/app.js
node -e 'const fs=require("fs");for(const f of fs.readdirSync("ai-daily-blog/diaries"))if(f.endsWith(".json")){const a=JSON.parse(fs.readFileSync("ai-daily-blog/diaries/"+f,"utf8"));if(!Array.isArray(a))throw Error(f)}'
mkdir -p ai-daily-blog-dist
cp ai-daily-blog/{index.html,style.css,app.js,counter-config.js} ai-daily-blog-dist/
