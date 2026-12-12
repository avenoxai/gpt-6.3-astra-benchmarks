#!/bin/sh
set -eu
./node_modules/.bin/esbuild app.js --bundle --loader:.frag=text --outfile=live.js --log-level=warning
