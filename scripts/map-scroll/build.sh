#!/bin/sh
# The painted-scroll map from nothing: scripts/map-scroll/build.sh <work dir>   (about 15 minutes, 6 GB of work files)
# Needs numpy, scipy, numba, pillow and Blender's `bpy` module.
set -e
H=$(cd "$(dirname "$0")" && pwd); W=$1; OUT=$H/../../static/map-scroll
mkdir -p "$W"; rm -rf "$OUT/t"
[ -f "$W/h.npy" ] || python3 "$H/heights.py" "$W/h.npy"
each() { for j in 0 2 4 6 8; do for i in 0 2 4 6 8; do echo $i $j; done; done | xargs -P 4 -L 1 "$@"; }
NUMBA_NUM_THREADS=2 each python3 "$H/sculpt.py" "$W"
set --; for d in "$W"/*-*/; do [ -f "$d/land.npy" ] && set -- "$@" "$d/land.npy" "$d/light.npz"; done
python3 "$H/../blender/map-scroll-light.py" "$@"
each python3 "$H/layers.py" "$W"
each python3 "$H/pack.py" "$W" "$OUT"
python3 "$H/trees.py" "$OUT"
python3 "$H/pack.py" "$W" "$OUT"   # prints the tile list src/lib/mapScroll.ts keeps
