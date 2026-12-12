#!/bin/sh
set -eu
# Finder and Terminal can start in different working directories.
CDPATH=''
cd -P -- "$(/usr/bin/dirname "$0")"
if [ ! -x /usr/bin/python3 ] || [ ! -f ./Oyun/sunucu.py ]; then
    printf '%s\n' 'Başlatılamadı. Oyun klasörünü başlatıcının yanında tutun. Bu Mac’te /usr/bin/python3 gerekir.' >&2
    exit 1
fi
exec /usr/bin/python3 -I -B -u ./Oyun/sunucu.py "$@"
