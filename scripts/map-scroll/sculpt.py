"""
The painted-scroll map's land and ink, from its real heights, one block of tiles at a time.

    python3 scripts/map-scroll/sculpt.py <work dir> <block i> <block j>

Reads h.npy and writes to <work dir>/<i>-<j>/, each on the block and its margin:
  land.npy   the sculpted land, metres on the heights' own grid: the great ranges raised and their
             ridges drawn bold, the low hills let down to gentle swells, as a landscape painter
             keeps the mountains and leaves out the rest
  ink.npz    (without the margin) strokes (0..1) at INK pixels a sheet unit: brush lines running down each slope
             (수직준, Jeong Seon's hanging strokes), dark at the ridge and gone at the foot
  mass.npy   how much of a mountain each sample is (0 plain, 1 the heart of a range)

The ridges are the real ones (Sobaek, Taebaek, Palgongsan, the Gaji peaks, Tohamsan): nothing moves,
the sculpting only changes how much each one is raised and drawn.
"""
import os
import sys

import numpy as np
from numba import njit, prange
from scipy.ndimage import gaussian_filter, minimum_filter

from common import BH, BW, INK, PAD, PER, STEP, TH, TW, coarse, grow, lay, smooth, soft


# the spread of each smear, measured once, so every block's strokes weigh the same
S1, S2 = 0.343, 0.41


def g(a, units):
    return gaussian_filter(a, units / STEP, mode="nearest")


def sculpt(h):
    sea = h <= 0.5
    m = np.maximum(h, 0)
    # the ground each height stands on: the lowest nearby, eased
    small = m[::4, ::4]
    fl = minimum_filter(gaussian_filter(small, 1), size=int(6.5 / STEP / 4) | 1)
    fl = gaussian_filter(fl, 3.0 / STEP / 4)
    floor = grow(fl, 4, *m.shape)
    prom = np.maximum(m - floor, 0)
    # a mountain is ground that stands well up over its surroundings, over some breadth
    mass = smooth((g(prom, 0.8) - 125) / 300)
    body = g(prom, 0.55)
    fine = g(prom, 0.09) - g(prom, 0.5)
    # bold ridges: what stands over the slope's own mean is pushed up, what lies under it down
    bold = g(prom, 0.4) - g(prom, 1.6)
    rock = body * 0.9 + bold * 0.75 + fine * 0.6
    hill = g(m, 0.7) * 0.42 + bold * 0.25
    land = floor * 0.42 + rock * mass * 1.2 + (hill - floor * 0.42) * (1 - mass)
    land = np.maximum(land, 2)
    land[sea] = 0
    return land, mass, floor, prom, sea


@njit(parallel=True, fastmath=True, cache=True)
def lic(vx, vy, noise, length, y0, x0, ht, w):
    """Line-integral smear of `noise` along a flow (pixels): brush strokes that follow the slope."""
    out = np.empty((ht, w), np.float32)
    ny, nx = noise.shape

    def at(a, y, x):
        x = min(max(x, 0.0), nx - 1.001)
        y = min(max(y, 0.0), ny - 1.001)
        i, j = int(x), int(y)
        fx, fy = x - i, y - j
        return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy

    for r in prange(ht):
        for c in range(w):
            acc = noise[r + y0, c + x0]
            tot = 1.0
            for sgn in (1, -1):
                x, y = float(c + x0), float(r + y0)
                for k in range(length):
                    u, v = at(vx, y, x), at(vy, y, x)
                    x += sgn * u
                    y += sgn * v
                    # heavier where the brush lands (up the slope), lighter as it lifts
                    kw = 1 - k / length
                    if sgn < 0:
                        kw = kw**0.5
                    acc += kw * at(noise, y, x)
                    tot += kw
            out[r, c] = acc / tot
    return out


def ink(land, mass, prom, bx, by):
    """bx, by: the block's corner in sheet units from the box's own."""
    E = 2  # sheet units of margin the strokes run in from
    ht, w = TH * BH * INK, TW * BW * INK
    e = E * INK

    def up(a, m=0):
        return lay(a, PER, ht, w, m)

    S = g(land, 0.09)
    gy, gx = np.gradient(S, STEP)  # metres a sheet unit
    gx, gy = up(gx, e), up(gy, e)
    # strokes run downhill, never quite straight
    ox, oy = bx * INK - e, by * INK - e
    shape = (w + 2 * e, ht + 2 * e)
    a = np.arctan2(-gy, -gx) + coarse(632, 6, 4, ox, oy, *shape) * 0.28
    vx, vy = np.cos(a), np.sin(a)
    s1 = lic(vx, vy, soft(633, 0.9, ox, oy, *shape), 15, e, e, ht, w) / S1
    s2 = lic(vx * 1.6, vy * 1.6, soft(634, 2.1, ox, oy, *shape), 18, e, e, ht, w) / S2
    gx, gy = gx[e:-e, e:-e], gy[e:-e, e:-e]
    slope = np.hypot(gx, gy) + 1e-3
    M = up(mass)
    # how far up its own mountain: 0 at the foot, 1 at the crest
    P = g(prom, 0.2)
    crest = np.maximum(gaussian_filter(np.where(mass > 0.05, P, 0), 2.2 / STEP) * 1.7, 240)
    rise = up(np.clip(P / crest, 0, 1.3))
    # ridge line: where the land bends over
    c = g(land, 0.13)
    lap = -(np.gradient(np.gradient(c, STEP, axis=0), STEP, axis=0) + np.gradient(np.gradient(c, STEP, axis=1), STEP, axis=1))
    ridge = up(np.clip(lap / 3200, -1, 1))
    # light from the upper left, as the map's own hillshade
    lit = (-gx * -0.62 - gy * -0.62)
    shade = np.clip(-lit / (slope * 0.35 + 520), -1, 1)
    steep = smooth(slope / 620)
    return dict(s1=s1, s2=s2, M=M, rise=rise, ridge=ridge, shade=shade, steep=steep)


if __name__ == "__main__":
    work, i, j = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    out = f"{work}/{i}-{j}"
    os.makedirs(out, exist_ok=True)
    y0, x0 = j * TH * PER, i * TW * PER
    h = np.array(np.load(f"{work}/h.npy", mmap_mode="r")[y0 : y0 + TH * BH * PER + 2 * PAD + 1, x0 : x0 + TW * BW * PER + 2 * PAD + 1])
    np.save(f"{out}/h.npy", h)
    if (h[PAD:-PAD, PAD:-PAD] > 0.5).sum() < 40:
        print(i, j, "all sea")
        raise SystemExit
    land, mass, floor, prom, sea = sculpt(h)
    np.save(f"{out}/land.npy", land.astype(np.float32))
    np.save(f"{out}/mass.npy", mass.astype(np.float32))
    p = ink(land, mass, prom, i * TW, j * TH)
    np.savez(f"{out}/ink.npz", **{k: v.astype(np.float16) for k, v in p.items()})
    on = p["M"] > 0.3
    print(i, j, "land", int(land.max()), "strokes", float(p["s1"][on].std()), float(p["s2"][on].std()), "of land in mountains", float(mass[~sea].mean()))
