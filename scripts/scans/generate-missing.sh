#!/bin/bash
# Makes every scene that does not exist yet in public/scans (one at a time, so a quota stop loses nothing),
# then refreshes the link-preview JPEGs for the case studies.
#   scripts/scans/generate-missing.sh            # only what is missing
#   scripts/scans/generate-missing.sh thesis     # also remake these, even if they exist
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
for prompt in "$here"/prompts/*.txt; do
  slug="$(basename "$prompt" .txt)"
  if [ -f "$root/public/scans/$slug.webp" ] && [[ " $* " != *" $slug "* ]]; then continue; fi
  echo "== $slug"
  "$here/generate.sh" "$slug" || { echo "stopped at $slug (quota?); run again later to continue"; break; }
done
mkdir -p "$root/public/covers/share"
for f in "$root"/public/scans/the-*.webp; do
  [ -f "$f" ] || continue
  magick "$f" -resize 1200x900 -gravity center -extent 1200x675 -quality 80 "$root/public/covers/share/$(basename "$f" .webp).jpg"
done
ls "$root/public/scans"
