#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p 01-kurgu/{tv,ders,masa,kapi,yazi,tip}
function sureslice {
  ffmpeg -y -loglevel error -ss "$1" -i "materyal/portre/$2.mp4" -t "$3" -vf "fps=$4" -q:v 1 -start_number "$5" "01-kurgu/$6/%03d.jpg"
}
sureslice 7.08 cnn 2.9 30 0 tv
sureslice 15.10 cnn 1.89 30 100 tv
sureslice 0 lecture420 11 25 0 ders
sureslice 0 lecture1440 11 25 0 yazi
sureslice 0 lecture13 11 25 0 kapi
sureslice 0 lecture63 11 25 0 masa
