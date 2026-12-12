#!/bin/zsh
set -e
cd "$(dirname "$0")"
xcrun clang++ -std=c++17 -O3 -fobjc-arc -framework Foundation -framework AppKit -framework MetalKit -framework Metal -framework MetalPerformanceShaders -framework ImageIO -framework CoreGraphics draw.mm -o draw
./draw "$@"
