#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node v2/src/type.cjs
bash v2/src/mix.sh
swiftc -O v2/src/edit.swift -o v2/src/reel
v2/src/reel 1080 0 0 1 edl > v2/docs/planlar.tsv
W=1080 LO=1104 HI=1105 OUT=v2/final/Gorduk.jpg bash v2/src/run.sh frame
W=1080 LO=1104 HI=1105 OPT=cover OUT=v2/final/Alpoge-Kapak.jpg bash v2/src/run.sh frame
W=1080 LO=409 HI=410 OUT=v2/final/Alpoge-Kirmizi.jpg bash v2/src/run.sh frame
W=1080 SPEED=medium CRF=14 RATE=42M BUF=62M OUT=v2/final/Gorduk-II-Master.mp4 bash v2/src/run.sh video
W=1080 SPEED=medium CRF=18 RATE=15M BUF=23M OUT=v2/final/Gorduk-II.mp4 bash v2/src/run.sh video
bash v2/src/check.sh
