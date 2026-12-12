#!/bin/bash
# Run from project root, with final preview on 4176 and frozen v0 on 4076.
# Each action is separate to avoid contending for the graphics device.
set -euo pipefail
dest=qa/final
d="$dest/trailer"
pair="$dest/lock"
sea="$dest/trip"
run=qa/r7/live-inner
source_keys="$run/keys.json"
audio_check(){
  python3 -B tools/listener/release/check.py "$1" --reference "$2" --strict --json > "$3"
}
case "$1" in
 photos)
   node --import tsx tools/atlas/shoot.mjs
   ;;
 trailer)
   mkdir -p "$d"
   node --import tsx tools/edit.mts F "$d/picture" 3840
   node --import tsx tools/score.mts F "$d"
   bash tools/proxy.sh "$d" 3.5
   ;;
 trailer-test)
   node --import tsx tools/trace/proof.mts "$d"
   python3 -B tools/check-master.py "$d/film.mp4" "$d/mix.wav" "$d/decoded.json" --plan "$d/picture-plan.json" --n 2880
   audio_check "$d/film.mp4" "$d/mix.wav" "$d/listener.json"
   python3 -B tools/motion-check/scan.py "$d/film.mp4" "$d/motion" --plan "$d/picture-plan.json"
   python3 -B tools/motion-check/detail.py "$d/motion" bank_step bank_pulse edge pulse step
   ;;
 comparison)
   mkdir -p "$pair"
   node --import tsx tools/paired.mts "$pair" 1920
   python3 -B tools/compare/release.py "$pair"
   ;;
 comparison-test)
   audio_check "$pair/pair.mp4" qa/r5/pair-b/score.wav "$pair/listener.json"
   python3 -B tools/compare/halves.py "$pair"
   ;;
 trip)
   mkdir -p "$sea"
   span=$(node -p "(require('./$source_keys').keys.length+750+180)/60")
   node --import tsx tools/mix.mts "$sea/voice" "$source_keys"
   URL=http://127.0.0.1:4176/ LIVE=1 POSES=1 node tools/film.mjs "$sea/sailing" -12.5 "$span" 1920 60 play '' "$source_keys"
   ffmpeg -v error -y -i "$sea/sailing.mp4" -i "$sea/voice.wav" -map 0:v -map 1:a -c:v copy -af volume=3.5dB -c:a aac -ar 48000 -b:a 320k -movflags +faststart "$sea/trip.mp4"
   ;;
 trip-test)
   node --import tsx tools/trace/proof.mts "$sea" trip
   count=$(node -p "require('./$run/reconstruction.json').filmFrames")
   python3 -B tools/check-master.py "$sea/trip.mp4" "$sea/voice.wav" "$sea/decoded.json" --n "$count" --plan "$run/reconstruction.json" --ticket
   python3 -B tools/sonar/check.py "$sea/trip.mp4" --duration "$(node -p "$count/60")" --rate 48000 --max-tp -1 --strict --json "$sea/listen.json"
   audio_check "$sea/trip.mp4" "$sea/voice.wav" "$sea/listener.json"
   ;;
 *) echo "photos, trailer, trailer-test, comparison, comparison-test, trip, trip-test" >&2; exit 1;;
esac
