set -e
UI=1 node test.mjs 1.28 5.6 6.3 6.8 7.7 8.52 10.7 11.8 12.2 13.4 14.84 16.36 18.9 20.1 21.9 22.5 23.8 24.9 26.2 27.2 28.62 29.4 30.4 31.3 32.7 33.8 35.7 36.8 38.8 39.92
node examine.mjs
echo 'visual QC'
for i in $(seq 1 35); do
 if test -e ready; then exec sh finish.sh; fi
 sleep 1
done
