#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
bash epidemic/src/mix.sh
python3 epidemic/src/frequencies.py
swiftc -O epidemic/src/edit.swift -o epidemic/src/reel
epidemic/src/reel 1080 0 0 1 edl > epidemic/docs/planlar.tsv
W=1080 LO=1114 HI=1115 OPT=cover OUT=epidemic/final/Alpoge-Kapak.jpg bash epidemic/src/run.sh frame
W=1080 SPEED=medium CRF=14 RATE=42M BUF=62M OUT=epidemic/final/Gorduk-Epidemic-Master.mp4 bash epidemic/src/run.sh video
W=1080 SPEED=medium FRAMEFX=fps=30 CRF=17 RATE=10M BUF=14M OUT=epidemic/final/Gorduk-Epidemic.mp4 bash epidemic/src/run.sh video
bash epidemic/src/check.sh
