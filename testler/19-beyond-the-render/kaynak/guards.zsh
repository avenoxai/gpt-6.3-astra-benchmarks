#!/bin/zsh
set -e
cd "${0:A:h:h}"
src/reel A --open projects/01_Canopy.blend --view shutter.py --size 3840 --engine EEVEE --samples 80 --out tests/retime/A --frames 67,138,259,324,66,139,258,325,1,480 --save projects/retime/01_Canopy.blend
