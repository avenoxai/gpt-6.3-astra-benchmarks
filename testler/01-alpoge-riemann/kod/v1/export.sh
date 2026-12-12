#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
node src/type.cjs
node src/critical.cjs
bash src/mix.sh
swiftc -O src/edit.swift -o src/reel
W=1080 LO=1090 HI=1091 OUT=03-kapak/Gorduk.jpg bash src/run.sh frame
W=1080 LO=1090 HI=1091 OPT=cover OUT=03-kapak/Levent-Alpoge.jpg bash src/run.sh frame
W=1080 SPEED=medium CRF=15 RATE=36M BUF=54M OUT=final/Levent-Alpoge-Gorduk-Master.mp4 bash src/run.sh video
W=1080 SPEED=medium CRF=19 RATE=13M BUF=18M OUT=final/Levent-Alpoge-Gorduk.mp4 bash src/run.sh video
