#!/bin/zsh
set -e
cd "${0:A:h:h}"
exec caffeinate -i src/reel A --engine EEVEE --size 3840 --samples 80 --save projects/01_Canopy.blend --frames 1,62,97,141,212,258,300,378,461,480,1:480 --out frames/A
