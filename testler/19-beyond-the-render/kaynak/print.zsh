#!/bin/zsh
set -e
cd "${0:A:h:h}"
blender -b --factory-startup --python-exit-code 1 -P src/poster.py -- 5120 1070 B
blender -b --factory-startup --python-exit-code 1 -P src/poster.py -- 3840 1011 D noletters
