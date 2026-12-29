"""Post-build cleanup for the Lite site.

Remove external account/maintenance gate loaders from every generated HTML page.
Preserve unrelated game scripts, game-specific password flows, and chat nickname UI.
"""
import atexit
import os
import re

_GATE_URL = (
    r"(?:"
    r"linkbase-admin-message\.onrender\.com/maintenance\.js|"
    r"site-gate-v6\.js"
    r")"
)
# These gate loaders are written as bare opening script tags in many game pages
# (without an explicit </script>), so matching only paired tags misses them.
_GATE_SCRIPT = re.compile(
    r"<script\b(?=[^>]*\bsrc\s*=\s*[\"'][^\"']*" + _GATE_URL +
    r"[^\"']*[\"'])[^>]*>(?:\s*</script\s*>)?",
    re.IGNORECASE | re.DOTALL,
)
_GATE_IFRAME = re.compile(
    r"<iframe\b(?=[^>]*\bsrc\s*=\s*[\"'][^\"']*" + _GATE_URL +
    r"[^\"']*[\"'])[^>]*>.*?</iframe\s*>",
    re.IGNORECASE | re.DOTALL,
)

def _remove_account_check_loader():
    removed = 0
    for root, dirs, files in os.walk("."):
        dirs[:] = [d for d in dirs if d not in {".git", "__pycache__"}]
        for filename in files:
            if not filename.lower().endswith((".html", ".htm")):
                continue
            path = os.path.join(root, filename)
            try:
                with open(path, "r", encoding="utf-8") as f:
                    original = f.read()
                updated, count = _GATE_SCRIPT.subn("", original)
                updated, iframe_count = _GATE_IFRAME.subn("", updated)
                if updated != original:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(updated)
                removed += count + iframe_count
            except (OSError, UnicodeError):
                continue
    print("Lite account-gate cleanup: removed", removed, "gate loader(s)")

atexit.register(_remove_account_check_loader)
