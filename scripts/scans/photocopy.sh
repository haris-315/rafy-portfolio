#!/bin/bash
# Puts an existing dark diagram (bone lines, an orange fault mark, on carbon) through a photocopier:
# toner on grey copy paper, grain, scanner smear, and the orange mark kept as a highlighter stroke.
#   scripts/scans/photocopy.sh <in> <out.webp>
set -euo pipefail
in="$1"; out="$2"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
W=1600; H=1200
magick "$in" -resize ${W}x${H}^ -gravity center -extent ${W}x${H} "$work/src.png"
# The orange: strongly saturated pixels, roughened like a felt-tip stroke.
magick "$work/src.png" -channel R -separate "$work/r.png"
magick "$work/src.png" -channel B -separate "$work/b.png"
magick "$work/r.png" "$work/b.png" -compose Minus_Src -composite -threshold 38% \
  -morphology Dilate Disk:4 -blur 0x3 -threshold 40% "$work/mask.png"
# Toner on paper: invert the drawing, push the paper to a cool light grey, crush the ink.
magick "$work/src.png" -colorspace Gray -negate -level 8%,78% \
  -morphology Erode Disk:1.5 +level 6%,86% \
  \( -size ${W}x${H} radial-gradient:white-gray35 \) \
  -compose Multiply -composite \
  -attenuate 0.7 +noise Gaussian -blur 0x0.7 "$work/toner.png"
# Scanner smear: a few horizontal bands dragged sideways.
magick "$work/toner.png" -motion-blur 0x60+0 "$work/smear.png"
magick -size ${W}x${H} xc:black \
  -fill white -draw "rectangle 0,$((H*14/100)) $W,$((H*17/100))" \
  -draw "rectangle 0,$((H*58/100)) $W,$((H*60/100))" \
  -draw "rectangle 0,$((H*83/100)) $W,$((H*87/100))" -blur 0x6 "$work/bands.png"
magick "$work/toner.png" "$work/smear.png" "$work/bands.png" -composite "$work/copy.png"
# Highlighter: orange multiplied onto the copy through the roughened mask.
magick -size ${W}x${H} xc:'#ff5a1f' "$work/mask.png" -alpha off -compose CopyOpacity -composite "$work/hl.png"
magick "$work/copy.png" -colorspace sRGB "$work/hl.png" -compose Multiply -composite \
  -attenuate 0.25 +noise Impulse -quality 82 "$out"
echo "Wrote $out"
