#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
python3 epidemic/src/remix.py
ffmpeg -nostdin -loglevel error -y -i epidemic/ses/raw.wav -af 'alimiter=limit=0.792:attack=3:release=64:level=false:latency=true,atrim=end=20' -c:a pcm_s24le -ar 48000 epidemic/ses/lim.wav
ffmpeg -nostats -hide_banner -i epidemic/ses/lim.wav -af 'ebur128=peak=true' -f null - 2>epidemic/qa/levels.log
val=$(awk '/I: .*LUFS/ {v=$2} END {print -14-v}' epidemic/qa/levels.log)
echo "$val dB"
ffmpeg -nostdin -v error -y -i epidemic/ses/lim.wav -af "volume=${val}dB" -ar 48000 -c:a pcm_s24le epidemic/ses/film.wav
