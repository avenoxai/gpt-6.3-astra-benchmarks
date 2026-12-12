#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
W=${W:-1080}
H=$((W*16/9))
ff=(ffmpeg -hide_banner -v error -y -f rawvideo -pixel_format rgba -s "${W}x${H}" -framerate 60 -i pipe:0)
run=(epidemic/src/reel "$W" "${LO:-0}" "${HI:-1200}" "${STEP:-1}")
if [[ $1 = sheet ]]; then
 "${run[@]}" | "${ff[@]}" -vf "tile=${TILE:-8x7}:padding=3:color=#242023" -frames:v 1 -q:v 2 "${OUT:-epidemic/qa/sheet.jpg}"
elif [[ $1 = frame ]]; then
 "${run[@]}" "${OPT:-native}" | "${ff[@]}" -frames:v 1 -q:v 1 "${OUT:-epidemic/qa/shot.png}"
else
 "${run[@]}" | "${ff[@]}" -i epidemic/ses/film.wav -map 0:v -map 1:a -vf "${FRAMEFX:-null},scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -preset "${SPEED:-fast}" -profile:v high -level 4.2 -crf "${CRF:-16}" -maxrate "${RATE:-32M}" -bufsize "${BUF:-48M}" -g 60 -c:a aac -ar 48000 -b:a 256k -movflags +faststart -metadata title="Levent Alpöge | Gördük. Epidemic Sound" -metadata comment="Portrait adaptation CC BY-SA 2.0 DE, Petra Lein 2018 and Marlene Ruf 2024, Oberwolfach Photo Collection. Archive CNN Turk, BIRS. https://opc.mfo.de/detail?photo_id=22611 and https://opc.mfo.de/detail?photo_id=26361 . https://creativecommons.org/licenses/by-sa/2.0/de/ . Music White Rooftops by FormantX, Epidemic Sound. Sources in KAYNAKLAR.md." -t 20 "${OUT:-epidemic/final/Gorduk-Epidemic.mp4}"
fi
