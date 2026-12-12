#!/bin/bash
set -euo pipefail
folder="$1"
src="$2"
shift
shift
while (( $# ));do
 stem="$1";t="$2";seconds="$3";shift 3
 ffmpeg -loglevel error -y -i "$folder/$stem.mp4" -ss "$t" -t "$seconds" -i "$src" -map 0:v -c:v copy -map 1:a -c:a aac -b:a 256k -movflags +faststart "$folder/$stem-av.mp4"
 ffmpeg -loglevel error -y -i "$folder/$stem-av.mp4" -vn -b:a 160k "$folder/$stem-av.mp3"
 node tools/film-eval.mjs "$folder/$stem-av" "0,$seconds"
done
