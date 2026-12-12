#!/bin/sh
set -eu
sh build.sh
W=1920 MODE=render SHUTTER=1 N=2400 FPS=60 OUT="${1:-film.mp4}" node test.mjs
