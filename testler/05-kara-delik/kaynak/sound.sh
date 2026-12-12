set -e
OPENBLAS_NUM_THREADS=1 python3 score.py
ffmpeg -v error -y -i tide.wav -c:a aac -b:a 256k -movflags +faststart tide.m4a
ffmpeg -hide_banner -i tide.m4a -af ebur128=peak=true -f null - 2>&1 | tail -15
