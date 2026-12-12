#!/bin/zsh
set -e
cd "${0:A:h:h}"
exec caffeinate -i src/reel B --engine EEVEE --size 3840 --samples 48 --save projects/02_Substrate.blend --frames 481,542,600,671,710 --out frames/B
