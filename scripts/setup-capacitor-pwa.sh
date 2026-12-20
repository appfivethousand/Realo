#!/usr/bin/env bash
set -euo pipefail

# Run this script from the root of the Realo Vite repository.
if [[ ! -f package.json || ! -f index.html ]]; then
  echo "ERROR: Run from the Realo repository root (package.json and index.html must be present)." >&2
  exit 1
fi

mkdir -p public/icons
python3 - <<'PY'
from pathlib import Path
import re
p = Path('index.html')
s = p.read_text()
block = '''\n    <!-- Realo PWA / Safari Home Screen installation -->\n    <link rel="manifest" href="/manifest.webmanifest" />\n    <meta name="theme-color" content="#0B1120" />\n    <meta name="apple-mobile-web-app-capable" content="yes" />\n    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n    <meta name="apple-mobile-web-app-title" content="Realo" />\n    <link rel="apple-touch-icon" href="/icons/realo-apple-touch-icon.png" />\n'''
if 'rel="manifest" href="/manifest.webmanifest"' not in s:
    if not re.search(r'<head[^>]*>', s, re.I):
        raise SystemExit('index.html has no <head> tag; no changes were made.')
    s = re.sub(r'(<head[^>]*>)', lambda m: m.group(1) + block, s, count=1, flags=re.I)
    p.write_text(s)
PY

cat > public/manifest.webmanifest <<'MANIFEST'
{
  "id": "/",
  "name": "Realo — Real Estate Learning Game",
  "short_name": "Realo",
  "description": "Learn real estate through interactive game stages.",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#0B1120",
  "theme_color": "#0B1120",
  "icons": [
    { "src": "/icons/realo-icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any maskable" },
    { "src": "/icons/realo-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "/icons/realo-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
MANIFEST
