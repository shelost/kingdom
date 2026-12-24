"""
Stands the sculpted land at its real height.

    python3 scripts/map-scroll/truth.py <work dir with h.npy and the blocks> <out dir>

The sculptor gives a range its shape for the picture, and in doing so let some stand too high and some too low
(Baekdusan at seven tenths of itself, under Hallasan). Here the real ground (h.npy, metres) says how high the tops and
the floors stand about each place, and the sculpted ground is stretched between them, so every range keeps its drawn
shape and its true height. Run after pack.py: it rewrites the heights in the .bin files from the blocks' own land, keeps
their trees, and writes calm.bin, the real ground itself, a sheet unit a step, for the calm look.
"""
import os
import struct
import sys

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter, minimum_filter

sys.argv, (W, OUT) = [sys.argv[0], sys.argv[1], sys.argv[2]], sys.argv[1:3]
from common import BH, BW, NTX, NTY, PAD, PER, R, TH, TW

NX, NY = R["w"] + 1, R["h"] + 1
LS = round(R["landStep"] * PER)


def cells(a, how):
    """A block's samples gathered a sheet unit at a time."""
    ny, nx = a.shape[0] // PER, a.shape[1] // PER
    b = a[: ny * PER, : nx * PER].reshape(ny, PER, nx, PER)
    return {"max": b.max((1, 3)), "mean": b.mean((1, 3)), "min": b.min((1, 3))}[how]


h = np.load(f"{W}/h.npy", mmap_mode="r")
real = h[PAD - PER // 2 : PAD - PER // 2 + NY * PER, PAD - PER // 2 : PAD - PER // 2 + NX * PER].clip(0)
Rmax, Rmin, Rmean = cells(real, "max"), cells(real, "min"), cells(real, "mean")
lands = {}
Smax, Smin = np.zeros((NY, NX), "f4"), np.zeros((NY, NX), "f4")
for bj in range(0, NTY, BH):
    for bi in range(0, NTX, BW):
        f = f"{W}/{bi}-{bj}/land.npy"
        if not os.path.exists(f):
            continue
        a = np.load(f, mmap_mode="r")[PAD : PAD + BH * TH * PER + 1, PAD : PAD + BW * TW * PER + 1].astype("f4")
        lands[bi, bj] = a
        y, x = bj * TH, bi * TW
        Smax[y : y + BH * TH, x : x + BW * TW], Smin[y : y + BH * TH, x : x + BW * TW] = cells(a, "max"), cells(a, "min")


def tops(a, w, s):
    return gaussian_filter(maximum_filter(a, w), s)


def floors(a, w, s):
    return gaussian_filter(minimum_filter(a, w), s)


# floor and stretch, first broad, then closer in
lift, gain = np.zeros((NY, NX)), np.ones((NY, NX))
top, low = Smax.copy(), Smin.copy()
for w, s in ((13, 4.0), (9, 2.6), (7, 2.0)):
    fr, fs = floors(Rmin, w, s), floors(low, w, s)
    g = np.clip((tops(Rmax, w, s) - fr + 40) / (tops(top, w, s) - fs + 40), 0.45, 2.6)
    # m' = fr + (m - fs) g, on top of what the passes before did
    lift, gain = fr + (lift - fs) * g, gain * g
    top, low = Smax * gain + lift, Smin * gain + lift


def stand(m, x0, y0, step):
    ny, nx = m.shape
    at = np.meshgrid(y0 + np.arange(ny) * step, x0 + np.arange(nx) * step, indexing="ij")
    g, l = (map_coordinates(a, at, order=1, mode="nearest") for a in (gain, lift))
    return np.where(m > 0.5, np.maximum(m * g + l, 1), 0).clip(0)


def rewrite(path, land):
    sys.path.insert(0, os.path.dirname(__file__))
    from packing import deltas

    old = open(path, "rb").read()
    trees = old[4 + int.from_bytes(old[:4], "little") :]
    z = deltas(land)
    open(path, "wb").write(struct.pack("<I", len(z)) + z + trees)


whole = np.zeros((NY, NX), "f4")
n = 0
for (bi, bj), a in lands.items():
    y, x = bj * TH, bi * TW
    whole[y : y + BH * TH + 1, x : x + BW * TW + 1] = stand(a[::PER, ::PER], x, y, 1)
    for q in range(BH):
        for p in range(BW):
            f = f"{OUT}/t/{bi + p}-{bj + q}.bin"
            if os.path.exists(f):
                part = a[q * TH * PER : (q + 1) * TH * PER + 1 : LS, p * TW * PER : (p + 1) * TW * PER + 1 : LS]
                rewrite(f, stand(part, x + p * TW, y + q * TH, 1 / (PER // LS)))
                n += 1
rewrite(f"{OUT}/base.bin", whole)

# the calm land: the real ground, each range worn round but standing at its own height
soft = gaussian_filter(Rmean * 0.45 + Rmax * 0.55, 1.1)
soft *= np.clip((tops(Rmax, 5, 1.6) + 60) / (tops(soft, 5, 1.6) + 60), 1, 1.5)
soft = np.where(Rmax > 0.5, soft, 0)
if not os.path.exists(f"{OUT}/calm.bin"):
    open(f"{OUT}/calm.bin", "wb").write(struct.pack("<I", 0))
rewrite(f"{OUT}/calm.bin", soft)
print(n, "tiles; whole", whole.max(), "calm", soft.max(), os.path.getsize(f"{OUT}/calm.bin"), "B")
