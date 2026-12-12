#!/bin/bash
set -euo pipefail
name="$1"
for pair in start:0:14 pier:13:20 arch:56:12 fog:145:15 dock:190:14 child:201:13 end:248:18;do
 echo "$pair"|awk -F: '{print $1,$2,$3}'
done|while read -r tag t len;do
 ffmpeg -loglevel error -y -ss "$t" -t "$len" -i "$name/rough.wav" -b:a 160k "$name/$tag.mp3"
done
