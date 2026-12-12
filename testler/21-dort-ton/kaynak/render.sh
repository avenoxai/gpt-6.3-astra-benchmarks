#!/bin/bash
# A single render worker, streaming H.264. Keep every original AAC packet.
set -euo pipefail
cd "$(dirname "$0")"
out="${1:-../14-avenox-reel.mp4}"
if [[ -e "$out" ]]; then
  echo "Bu dosya zaten var, başka bir MP4 adı seçin. $out" >&2
  exit 2
fi
scratch="$(mktemp -d "${TMPDIR:-/tmp}/dort-ton.XXXXXXXX")"
trap 'rm -f "$scratch/video.mp4" "$scratch/birlesik.mp4"; rmdir "$scratch" 2>/dev/null || true' EXIT
export PRODUCER_ENABLE_STREAMING_ENCODE=true
export PRODUCER_STREAMING_ENCODE_DURATION_CAP_ENABLED=false
export HYPERFRAMES_NO_TELEMETRY=1
if [[ -n "${AVX_LOCAL_HF:-}" ]]; then
  cli=("$AVX_LOCAL_HF")
else
  cli=(npx --yes hyperframes@0.10.31)
fi
"${cli[@]}" render . --fps 60 --workers 1 --quality delivery --crf 16 --max-bitrate 24M --strict --low-memory-mode --experimental-fast-capture=false --output "$scratch/video.mp4"
ffmpeg -v error -nostdin -n -i "$scratch/video.mp4" -i assets/kayit.m4a -map 0:v:0 -map 1:a:0 -map_metadata -1 -map_chapters -1 -c copy -movflags +faststart -movie_timescale 48000 "$scratch/birlesik.mp4"
hashaudio() { ffmpeg -v error -nostdin -i "$1" -map 0:a:0 -c:a "$2" -f hash -; }
for format in copy pcm_f32le; do
  test "$(hashaudio assets/kayit.m4a "$format")" = "$(hashaudio "$scratch/birlesik.mp4" "$format")" || { echo "Ses kontrolü başarısız." >&2; exit 1; }
done
ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate,duration,nb_frames -of compact "$scratch/birlesik.mp4"
mv -n "$scratch/birlesik.mp4" "$out"
test -s "$out" && echo "Kaydedildi  $out"
