#!/bin/bash
# Generates one photocopy-style image with Antigravity (agy) in headless mode,
# then converts it to public/scans/<slug>.webp.
#
#   scripts/scans/generate.sh <slug>
#
# The subject is in scripts/scans/prompts/<slug>.txt; the shared look in scripts/scans/style.txt.
set -euo pipefail
slug="$1"
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

prompt="$(cat "$here/style.txt"; echo; cat "$here/prompts/$slug.txt"; echo
echo "TASK: Use your image-generator subagent to create this image. Save the final image as ./$slug.png in the current directory. Do not create or modify any other files. Reply with only the saved file path.")"

(cd "$work" && agy --sandbox --dangerously-skip-permissions --print-timeout 840s -p "$prompt")
mkdir -p "$root/public/scans"
magick "$work/$slug.png" -resize 1600x1200^ -gravity center -extent 1600x1200 -quality 82 "$root/public/scans/$slug.webp"
echo "Wrote public/scans/$slug.webp"
