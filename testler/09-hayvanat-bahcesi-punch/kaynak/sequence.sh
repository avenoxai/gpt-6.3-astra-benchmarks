#!/bin/zsh
set -e
cd ~/Projects/punch-wild
for shot in "$@"; do
 name="${shot%%:*}"
 range="${shot#*:}"
 node capture.mjs film "$range" "$name" 60 > "review/$name.log" 2>&1
 echo "$name" done
done
