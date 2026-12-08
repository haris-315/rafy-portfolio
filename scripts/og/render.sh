#!/bin/bash
# Renders og.html to src/app/opengraph-image.png (the link-preview card) with headless Chrome.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
profile="$(mktemp -d)"
trap 'rm -rf "$profile"' EXIT
google-chrome-stable --headless=new --hide-scrollbars --user-data-dir="$profile" --allow-file-access-from-files \
  --window-size=1200,630 --virtual-time-budget=6000 --screenshot="$root/src/app/opengraph-image.png" "file://$here/og.html"
echo "Wrote src/app/opengraph-image.png"
