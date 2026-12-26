#!/usr/bin/env bash
# Build the exact commit Render checked out; no fixed SHA.
set -euo pipefail
mkdir -p rescue-library
cp link-library/announcements.css rescue-library/
python3 - <<'PY'
from pathlib import Path
import re
from html import escape
from urllib.parse import urlencode
feedback='https://script.google.com/macros/s/AKfycbxD3VZU0S6O2QhTghJzE8WXEXtoneYEYi0YTb7l0MOFIhtwCkZCNZJLKZSatt06qn4BbA/exec'
admin='https://hibiki-library-admin-lite.onrender.com'
s=Path('link-library/index.html').read_text()
a='const ADMIN_API="https://link-library-admin.onrender.com";'
assert s.count(a)==1
s=s.replace(a,'const ADMIN_API="'+admin+'";')
s,n=re.subn(r'(<a class="bug-report-link" href=")https://linkbase-admin-message\.onrender\.com/[^"]*(")',lambda m:m[1]+escape(feedback+'?'+urlencode({'target':'エロハブ'}),quote=True)+m[2],s)
assert n==1
s,n=re.subn(r'<script defer src="https://linkbase-admin-message\.onrender\.com/maintenance\.js[^"]*" data-site="library"></script>','',s)
assert n==1
s=s.replace('https://linkbase-admin-message.onrender.com/?mode=admin',feedback+'?mode=admin')
s,n=re.subn(r'<script\b[^>]*src="[^"]*announcements\.js[^"]*"[^>]*>\s*</script>','',s)
assert n==1
Path('rescue-library/index.html').write_text(s)
PY
test -s rescue-library/index.html
python3 inject-site-gate.py rescue-library
test -s rescue-library/site-gate-v6.js
