"""Post-build cleanup for the Lite site.

Remove only standalone external account/maintenance loader tags.
Do not remove inline game scripts: they may contain essential game controls.
"""
import atexit
import os
import re

_GATE_SCRIPT = re.compile(
    r"<script\\b(?=[^>]*\\bsrc\\s*=\\s*[\"'][^\"]*(?:"
    r"linkbase-admin-message\\.onrender\\.com/maintenance\\.js|"
    r"site-gate-v6\\.js)[^\"]*[\"'])[^>]*>\\s*</script\\s*>",
    re.IGNORECASE | re.DOTALL,
)
_GATE_IFRAME = re.compile(
    r"<iframe\\b(?=[^>]*\\bsrc\\s*=\\s*[\"'][^\"]*(?:"
    r"linkbase-admin-message\\.onrender\\.com/maintenance\\.js|"
    r"site-gate-v6\\.js)[^\"]*[\"'])[^>]*>.*?</iframe\\s*>",
    re.IGNORECASE | re.DOTALL,
)

def _remove_account_check_loader():
    for root, dirs, files in os.walk("."):
        dirs[:] = [d for d in dirs if d not in {".git", "__pycache__"}]
        for filename in files:
            if not filename.lower().endswith((".html", ".htm")):
                continue
            path = os.path.join(root, filename)
            try:
                with open(path, "r", encoding="utf-8") as f:
                    original = f.read()
                updated = _GATE_SCRIPT.sub("", original)
                updated = _GATE_IFRAME.sub("", updated)
                if updated != original:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(updated)
            except (OSError, UnicodeError):
                continue

atexit.register(_remove_account_check_loader)
