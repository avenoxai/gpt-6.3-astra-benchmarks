#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
ffmpeg -v error -y -i v4/voice/dialogue.wav -i v3/ses/matushka.wav -i v3/ses/effects.wav -i v4/fx/extra.wav -filter_complex "
[0:a]volume=0.967[v];
[1:a]volume='if(lt(t,4.45),1.52,0.99)':eval=frame[s];
[2:a]volume=1.0[f];
[3:a]volume=1.0[g];
[v][s][f][g]amix=inputs=4:normalize=0,alimiter=limit=0.800:attack=3:release=63:level=false:latency=true,atrim=end=20[m]" -map '[m]' -ar 48000 -c:a pcm_s24le v4/ses/film.wav
