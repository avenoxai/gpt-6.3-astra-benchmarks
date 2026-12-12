#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p ../bin/cache
export CLANG_MODULE_CACHE_PATH="$PWD/../bin/cache"
clang++ -std=c++17 -fobjc-arc -O2 -Wno-deprecated-declarations -framework Metal -framework Foundation alps.mm -o ../bin/alps
