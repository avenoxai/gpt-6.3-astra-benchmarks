#!/bin/bash
set -euo pipefail
src="$1"
rate="${2:-2}"
nx="${3:-4}"
ny="${4:-5}"
tw="${5:-384}"
ffmpeg -loglevel error -y -i "$src.mp4" -vf "fps=$rate,scale=$tw:-2:flags=lanczos,tile=${nx}x${ny}:padding=2:margin=1" -q:v 2 -frames:v 1 "$src.jpg"
