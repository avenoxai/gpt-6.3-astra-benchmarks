#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
for file in final/*.mp4; do
  b="${file##*/}"
  ffprobe -loglevel error -show_entries stream=codec_name,width,height,nb_frames,duration,avg_frame_rate,channels,sample_rate,pix_fmt,bit_rate:format=size -of json "$file" > "qa/$b.json"
  cat "qa/$b.json"
  ffmpeg -hide_banner -nostats -v info -xerror -i "$file" -vf "blackdetect=d=0.1:pix_th=0.07" -af "ebur128=peak=true" -f null - 2>"qa/$b.log"
  tail -14 "qa/$b.log"
  grep 'black_start:' "qa/$b.log" || true
  shasum -a 256 "$file"
done
ffmpeg -v error -y -i final/Levent-Alpoge-Gorduk.mp4 -vf "select='eq(mod(n,24),9)',scale=198:352,tile=10x5:padding=2" -frames:v 1 -q:v 1 qa/teslim.jpg
