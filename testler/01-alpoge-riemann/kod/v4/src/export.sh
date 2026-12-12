#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
test -s v4/proof/064.jpg
node v4/src/type.cjs
bash v4/src/mix.sh
python3 v4/src/frequencies.py
swiftc -O v4/src/edit.swift -o v4/src/reel
v4/src/reel 1080 0 0 1 edl > v4/docs/planlar.tsv
W=1080 LO=1114 HI=1115 OUT=v4/final/Gorduk.jpg bash v4/src/run.sh frame
W=1080 LO=1114 HI=1115 OPT=cover OUT=v4/final/Alpoge-Kapak.jpg bash v4/src/run.sh frame
W=1080 LO=407 HI=408 OUT=v4/final/Alpoge-Kirmizi.jpg bash v4/src/run.sh frame
W=1080 SPEED=medium CRF=14 RATE=42M BUF=62M OUT=v4/final/Gorduk-Final-Master.mp4 bash v4/src/run.sh video
W=1080 SPEED=medium CRF=18 RATE=15M BUF=23M OUT=v4/final/Gorduk-Final.mp4 bash v4/src/run.sh video
bash v4/src/check.sh
