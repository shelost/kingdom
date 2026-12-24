"""
The painted-scroll test region's land and ink, from its real heights.

    python3 scripts/map-scroll/sculpt.py <heights.npy> <work dir>

Writes to <work dir>:
  land.npy   the sculpted land, metres on the heights' own grid: the great ranges raised and their
             ridges drawn bold, the low hills let down to gentle swells, as a landscape painter
             keeps the mountains and leaves out the rest
  ink.npy    strokes (0..1) at INK pixels a sheet unit: brush lines running down each slope
             (수직준, Jeong Seon's hanging strokes), dark at the ridge and gone at the foot
  mass.npy   how much of a mountain each sample is (0 plain, 1 the heart of a range)
  floor.npy  the ground a mountain stands on

The ridges are the real ones (Sobaek, Taebaek, Palgongsan, the Gaji peaks, Tohamsan): nothing moves,
the sculpting only changes how much each one is raised and drawn.
"""
import json
import os
import sys

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, minimum_filter, zoom

HERE = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(os.path.join(HERE, "region.json")))
STEP = R["step"]
INK = 32  # ink pixels per sheet unit


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def g(a, units):
    return gaussian_filter(a, units / STEP, mode="nearest")


def sculpt(h):
    sea = h <= 0.5
    m = np.maximum(h, 0)
    # the ground each height stands on: the lowest nearby, eased
    small = m[::4, ::4]
    fl = minimum_filter(gaussian_filter(small, 1), size=int(6.5 / STEP / 4) | 1)
    fl = gaussian_filter(fl, 3.0 / STEP / 4)
    floor = zoom(fl, (m.shape[0] / fl.shape[0], m.shape[1] / fl.shape[1]), order=1)[: m.shape[0], : m.shape[1]]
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


def lic(vx, vy, noise, length, w, ht, warp=0.0):
    """Line-integral smear of `noise` along a flow (pixels): brush strokes that follow the slope."""
    yy, xx = np.meshgrid(np.arange(ht, dtype=np.float32), np.arange(w, dtype=np.float32), indexing="ij")
    acc = noise.copy()
    tot = 1.0
    for sgn in (1, -1):
        x, y = xx.copy(), yy.copy()
        for k in range(length):
            u = map_coordinates(vx, [y, x], order=1, mode="nearest")
            v = map_coordinates(vy, [y, x], order=1, mode="nearest")
            x += sgn * u
            y += sgn * v
            # heavier where the brush lands (up the slope), lighter as it lifts
            k_w = (1 - k / length) if sgn > 0 else (1 - k / length) ** 0.5
            acc += k_w * map_coordinates(noise, [y, x], order=1, mode="wrap")
            tot += k_w
    return acc / tot


def ink(land, mass, prom, sea):
    ht, w = round(R["h"] * INK), round(R["w"] * INK)
    k = STEP * INK

    def up(a, order=1):
        yy, xx = np.meshgrid((np.arange(ht) + 0.5) / k, (np.arange(w) + 0.5) / k, indexing="ij")
        return map_coordinates(a, [yy, xx], order=order, mode="nearest").astype(np.float32)

    S = g(land, 0.09)
    gy, gx = np.gradient(S, STEP)  # metres a sheet unit
    gx, gy = up(gx), up(gy)
    slope = np.hypot(gx, gy) + 1e-3
    # strokes run downhill, never quite straight
    rng = np.random.default_rng(632)
    wob = gaussian_filter(rng.standard_normal((ht // 4 + 1, w // 4 + 1)), 6)
    wob = zoom(wob / wob.std(), 4, order=1)[:ht, :w].astype(np.float32) * 0.28
    a = np.arctan2(-gy, -gx) + wob
    vx, vy = np.cos(a), np.sin(a)
    n1 = gaussian_filter(rng.standard_normal((ht, w)).astype(np.float32), 0.9, mode="wrap")
    n2 = gaussian_filter(rng.standard_normal((ht, w)).astype(np.float32), 2.1, mode="wrap")
    s1 = lic(vx, vy, n1 / n1.std(), 15, w, ht)
    s2 = lic(vx * 1.6, vy * 1.6, n2 / n2.std(), 18, w, ht)
    s1 = (s1 - s1.mean()) / s1.std()
    s2 = (s2 - s2.mean()) / s2.std()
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
    h = np.load(sys.argv[1])
    work = sys.argv[2]
    land, mass, floor, prom, sea = sculpt(h)
    np.save(f"{work}/land.npy", land.astype(np.float32))
    np.save(f"{work}/mass.npy", mass.astype(np.float32))
    p = ink(land, mass, prom, sea)
    np.savez(f"{work}/ink.npz", **{k: v.astype(np.float16) for k, v in p.items()})
    print("land", land.max(), "mountain share", float(mass[~sea].mean()))
