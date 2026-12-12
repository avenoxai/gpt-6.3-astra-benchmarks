#!/bin/zsh
set -e
cd "${0:A:h:h}"
src/reel C --size 3840 --samples 20 --engine CYCLES --save projects/03_Ligature.blend --out frames/C
src/reel D --size 3840 --samples 96 --engine EEVEE --save projects/04_Murmuration.blend --out frames/D
for f in projects/03_Ligature.blend projects/04_Murmuration.blend; do
 blender -b "$f" --python-exit-code 1 -P src/inspect_reel.py
done
