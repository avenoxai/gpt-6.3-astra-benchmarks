#!/bin/bash
set -euo pipefail
d="$1"
level="${2:-3.5}"
f="$d/picture"
ffmpeg -v error -y -i "$f.mp4" -i "$d/mix.wav" -map 0:v:0 -map 1:a:0 -af "volume=${level}dB" -c:v copy -c:a aac -ar 48000 -b:a 320k -movflags +faststart "$d/film.mp4"
for t in 0 12 24 36; do
 ffmpeg -v error -y -ss "$t" -i "$d/film.mp4" -vn -t 12 -ar 48000 -b:a 144k "$d/t$t.mp3"
done
bounds="$(node -e "const p=require('./$f-plan.json');console.log([...p.cuts.map(v=>v.at),48].join(','))")"
node tools/film-eval.mjs "$f" "$bounds" >"$d/motion.log"
python3 tools/sonar/check.py "$d/film.mp4" --duration 48 --rate 48000 --cuts 2.0833,6,12,22,30,37,46 --range 9.6:10.72 --range 12:22 --range 22:30 --range 30:37 --range 37:46 --range 46:48 --max-tp -1 --strict --json "$d/listen.json" >"$d/listen.log"
head -8 "$d/listen.log"
