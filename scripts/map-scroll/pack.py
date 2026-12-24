"""
Writes the painted-scroll test region for the site.

    python3 scripts/map-scroll/pack.py <work dir> <out dir>

  ink.webp    the brushwork, one grey channel
  masks.webp  red fields, green woods, blue mountain
  land.z      the sculpted heights every LAND_STEP sheet units: Int16 steps of 2 m, each less the one to
              its west, gzipped (the sea is 0)
"""
import gzip
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(os.path.join(HERE, "region.json")))
W, OUT = sys.argv[1:3]
os.makedirs(OUT, exist_ok=True)
ink = np.load(f"{W}/ink_final.npy")
Image.fromarray(ink).convert("RGB").save(f"{OUT}/ink.webp", quality=72, method=6)
m = np.load(f"{W}/masks.npz")
im = Image.fromarray((np.stack([m["field"], m["wood"], m["mass"]], -1).astype("f4").clip(0, 1) * 255).astype("u1"))
im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f"{OUT}/masks.webp", quality=80, method=6)
land = np.load(f"{W}/land.npy")[:: R["pack"], :: R["pack"]]
q = np.round(land / 2).astype("<i2")
d = np.diff(q, axis=1, prepend=0).astype("<i2")
b = d.view(np.uint8).reshape(-1, 2)
# low bytes first, then high: the two compress far better apart
with open(f"{OUT}/land.z", "wb") as f:
    f.write(gzip.compress(np.concatenate([b[:, 0], b[:, 1]]).tobytes(), 9, mtime=0))
print("land grid", land.shape[::-1], {f: os.path.getsize(f"{OUT}/{f}") for f in sorted(os.listdir(OUT))})
