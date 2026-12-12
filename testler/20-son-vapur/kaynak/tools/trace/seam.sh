#!/bin/bash
set -euo pipefail
d=qa/r7/seam
for tag in old new; do
  port=4176
  [ "$tag" != "new" ] || port=5176
  URL=http://127.0.0.1:$port/ LIVE=1 POSES=1 node tools/film.mjs "$d/$tag" -0.6 1.2 1920 60 play '' qa/r7/live-inner/keys.json
done
python3 -B tools/trace/seam.py "$d"
ffmpeg -v error -y -i "$d/old.mp4" -i "$d/new.mp4" -filter_complex '[0:v]scale=960:540[a];[1:v]scale=960:540[b];[a][b]hstack' -c:v libx264 -preset veryfast -crf 13 -movflags +faststart "$d/match.mp4"
