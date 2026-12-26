#!/usr/bin/env bash
# Build the exact commit Render checked out; preserve the existing Lite transform.
set -euo pipefail
printf '%s' "$RESCUE_SCRIPT" | base64 -d | bash
test -s factory-hub-dist/index.html
python3 inject-site-gate.py factory-hub-dist
test -s factory-hub-dist/site-gate-v6.js
