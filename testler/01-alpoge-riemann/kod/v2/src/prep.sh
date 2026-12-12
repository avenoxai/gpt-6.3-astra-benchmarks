#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
src="$HOME/Desktop/ThreeJS-Renders"
while IFS=$'\t' read -r id file start end cx x y w h s note; do
 if [ "$id" = id ]; then continue; fi
 mkdir -p "v2/film/$id"
 dur=$(awk -v e="$end" -v t="$start" 'BEGIN{print e-t}')
 ffmpeg -nostdin -v error -y -ss "$start" -i "$src/$file" -an -t "$dur" -vf "crop=$w:$h:$x:$y,fps=60" -q:v 1 -start_number 0 "v2/film/$id/%03d.jpg"
 echo $id;ls -1 "v2/film/$id" | tail -1
done <v2/raw/selects.tsv
