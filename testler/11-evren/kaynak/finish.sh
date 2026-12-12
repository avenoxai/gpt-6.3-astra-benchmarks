#!/bin/sh
set -eu
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
node render.mjs
python3 -c 'import shutil,time
while shutil.disk_usage(".").free < 5.35*2**30:time.sleep(30)'
ffmpeg -hide_banner -loglevel error -y -threads 1 -f concat -safe 0 -i chunks.txt -i iz.m4a -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart -metadata title='İZ • Evrenin ölçeği' -metadata comment='Three.js • 8 Nisan 2024 TDB • HYG 4.1 Astronexus CC BY-SA 4.0 • Solar System Scope CC BY 4.0 • JPL Horizons' -video_track_timescale 60000 Iz.mp4
python3 verify.py
