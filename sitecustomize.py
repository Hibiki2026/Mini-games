"""Post-build cleanup for the Lite site.

The Render build runs RESCUE_SCRIPT after extracting the repository. Python imports
sitecustomize before executing that script; this atexit hook then removes only the
shared account-verification loader from the generated HTML, leaving other rescue
changes and site content untouched.
"""
import atexit
import os
import re

_ACCOUNT_CHECK_SCRIPT = re.compile(
    r"<script\b(?=[^>]*https?://linkbase-admin-message\.onrender\.com/maintenance\.js)[^>]*>.*?</script\s*>",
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
                updated, count = _ACCOUNT_CHECK_SCRIPT.subn("", original)
                if count:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(updated)
            except (OSError, UnicodeError):
                continue

atexit.register(_remove_account_check_loader)
