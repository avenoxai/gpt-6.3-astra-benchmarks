#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
for i in 51 112 148 181 202 332 381 422 430 479 495 544 577 634 675 692 716 765 806 872 921 945 958 970 986 1003; do
 W=1080 LO=$i HI=$((i+1)) OUT=v4/stills/$i.png v3/src/run.sh frame
done
# The last page frame belongs to V4 because the hourglass from V3 was replaced.
W=1080 LO=872 HI=873 OUT=v4/stills/872.png v4/src/run.sh frame
