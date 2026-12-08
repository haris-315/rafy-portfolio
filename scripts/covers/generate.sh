#!/bin/bash
# Generates a diagram with Antigravity (agy) in headless mode,
# then converts it to public/<dir>/<slug>.webp (dir defaults to covers).
#
#   scripts/covers/generate.sh <slug> [dir]
#
# Write the subject in scripts/covers/prompts/<slug>.txt first; the shared
# style (palette, no text, 16:9) lives in scripts/covers/style.txt.
set -euo pipefail
slug="$1"
dir="${2:-covers}"
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

prompt="$(cat "$here/style.txt"; echo; cat "$here/prompts/$slug.txt"; echo
echo "TASK: Use your image-generator subagent to create this image. Save the final image as ./$slug.png in the current directory. Do not create or modify any other files. Reply with only the saved file path.")"

(cd "$work" && agy --sandbox --dangerously-skip-permissions --print-timeout 840s -p "$prompt")
mkdir -p "$root/public/$dir"
magick "$work/$slug.png" -resize 1600x900^ -gravity center -extent 1600x900 -quality 84 "$root/public/$dir/$slug.webp"
echo "Wrote public/$dir/$slug.webp"
if [ "$dir" = covers ]; then
  # JPEG copy for link previews, which don't all accept WebP.
  mkdir -p "$root/public/covers/share"
  magick "$root/public/covers/$slug.webp" -resize 1200x675 -quality 80 "$root/public/covers/share/$slug.jpg"
fi
