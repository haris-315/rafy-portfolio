#!/bin/bash
# Prints a real product screenshot as a page of the zine: toner on grey copy paper with a paper margin,
# grain and a faint scanner drag, plus an optional hand-drawn highlighter loop around one region.
#   scripts/scans/print-screen.sh <in> <out.webp> [cx cy rx ry]   (loop centre and radii, in input pixels)
set -euo pipefail
in="$1"; out="$2"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
W=1600; H=1200; M=90   # canvas and paper margin
IW=$((W - 2*M)); IH=$((H - 2*M))
iw=$(magick identify -format "%w" "$in")
# Toner: grey, harder contrast, grain, a slight soften like a copy of a copy.
magick "$in" -background white -alpha remove -colorspace Gray -resize ${IW}x${IH} \
  -sigmoidal-contrast 6x50% -level 4%,94% -attenuate 0.5 +noise Gaussian -blur 0x0.5 "$work/toner.png"
tw=$(magick identify -format "%w" "$work/toner.png"); th=$(magick identify -format "%h" "$work/toner.png")
scale=$(python3 -c "print($tw/$iw)")
# Paper with the print pasted on it, and a faint drag across one band.
magick -size ${W}x${H} xc:'#d9dbdd' "$work/toner.png" -gravity center -composite "$work/page.png"
by=$((H*71/100)); bh=$((H*3/100))
magick "$work/page.png" -crop ${W}x${bh}+0+${by} +repage -motion-blur 0x40+0 "$work/band.png"
magick "$work/page.png" "$work/band.png" -geometry +0+${by} -composite -attenuate 0.18 +noise Impulse "$work/copy.png"
if [ -n "${3:-}" ]; then
  set -- $(python3 -c "s=$scale;ox=($W-$tw)/2;oy=($H-$th)/2;print(int(ox+$3*s),int(oy+$4*s),int($5*s),int($6*s))")
  cx=$1; cy=$2; rx=$3; ry=$4
  # A loose loop that overshoots its start, roughened like a felt tip.
  magick -size ${W}x${H} xc:none -fill none -stroke '#ff5a1f' -strokewidth 16 \
    -draw "ellipse $cx,$cy $rx,$ry 200,560" -spread 2 -blur 0x0.8 "$work/loop.png"
  magick "$work/copy.png" "$work/loop.png" -compose Multiply -composite "$work/copy.png"
fi
magick "$work/copy.png" -quality 84 "$out"
echo "Wrote $out"
