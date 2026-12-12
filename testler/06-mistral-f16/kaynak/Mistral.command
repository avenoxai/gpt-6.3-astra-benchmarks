#!/bin/zsh
set -e
cd "${0:A:h}"
if [[ -x /opt/homebrew/bin/python3 ]]; then
  exec /opt/homebrew/bin/python3 -B serve.py "$@"
else
  exec /usr/bin/env python3 -B serve.py "$@"
fi
