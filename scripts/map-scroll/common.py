"""
What the painted-scroll map's scripts share: the painted box, its tiles, and noise that knows its place.

The box (region.json, sheet units of src/lib/mapTerrain.ts) is cut into tiles the site loads as the
reader comes near, and worked in blocks of a few tiles at a time, each with a margin of the land round
it. Everything here is laid on one lattice for the whole box, so two blocks draw the same stroke where
they meet and no seam shows.
"""
import json
import os

import numpy as np
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "../..")
R = json.load(open(os.path.join(HERE, "region.json")))
STEP, MARGIN, INK, LIFT = R["step"], R["margin"], R["ink"], R["lift"]
TW, TH = R["tile"]
NTX, NTY = R["w"] // TW, R["h"] // TH
BW, BH = R["block"]
PER = round(1 / STEP)  # height samples a sheet unit
PAD = MARGIN * PER
PX = [308.0639, 41.7308, 0.6657, -0.1233, -0.1548, 0.1738]
PY = [507.4412, -0.6506, -51.5349, -0.1756, -0.0447, 0.1223]


def project(lon, lat):
    """src/lib/borders.ts's lon/lat → sheet."""
    u, v = lon - 127, lat - 38
    f = [1, u, v, u * u, u * v, v * v]
    return sum(a * b for a, b in zip(PX, f)), sum(a * b for a, b in zip(PY, f))


def blocks():
    return [(i, j) for j in range(0, NTY, BH) for i in range(0, NTX, BW)]


def white(seed, x0, y0, nx, ny):
    """White noise on an endless lattice: the same number at the same place whoever asks."""
    out = np.empty((ny, nx), np.float32)
    C = 256
    for cy in range(y0 // C, (y0 + ny - 1) // C + 1):
        for cx in range(x0 // C, (x0 + nx - 1) // C + 1):
            t = np.random.default_rng([seed, cy + 5000, cx + 5000]).standard_normal((C, C), dtype=np.float32)
            a, b = max(y0, cy * C), min(y0 + ny, (cy + 1) * C)
            c, d = max(x0, cx * C), min(x0 + nx, (cx + 1) * C)
            out[a - y0 : b - y0, c - x0 : d - x0] = t[a - cy * C : b - cy * C, c - cx * C : d - cx * C]
    return out


def soft(seed, sigma, x0, y0, nx, ny):
    """White noise blurred over `sigma` lattice steps, brought back to a spread of 1."""
    p = int(4 * sigma) + 2
    n = gaussian_filter(white(seed, x0 - p, y0 - p, nx + 2 * p, ny + 2 * p), sigma)
    return n[p:-p, p:-p] * (2 * np.sqrt(np.pi) * sigma)


def grow(a, k, ny, nx):
    """A grid of every k-th sample back on the full one, straight lines between."""
    y, x = np.arange(ny) / k, np.arange(nx) / k
    j, i = np.minimum(y.astype(int), a.shape[0] - 2), np.minimum(x.astype(int), a.shape[1] - 2)
    fy, fx = (y - j)[:, None].astype(np.float32), (x - i)[None].astype(np.float32)
    top = a[j][:, i] * (1 - fx) + a[j][:, i + 1] * fx
    low = a[j + 1][:, i] * (1 - fx) + a[j + 1][:, i + 1] * fx
    return top * (1 - fy) + low * fy


def coarse(seed, sigma, k, x0, y0, nx, ny):
    """`soft` drawn on every k-th lattice point (x0, y0 multiples of k) and laid over the full grid."""
    return grow(soft(seed, sigma, x0 // k, y0 // k, nx // k + 3, ny // k + 3), k, ny, nx)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def sm(a, b, x):
    return smooth((x - a) / (b - a))


def lay(a, per, ht, w, m=0):
    """A grid of `per` samples a unit (block and margin) read at the ink's own pixels, m pixels past the block."""
    k = per / INK
    yy = (np.arange(ht + 2 * m) + 0.5 - m) * k + MARGIN * per
    xx = (np.arange(w + 2 * m) + 0.5 - m) * k + MARGIN * per
    j, i = yy.astype(int), xx.astype(int)
    fy, fx = (yy - j)[:, None].astype(np.float32), (xx - i)[None].astype(np.float32)
    a = a.astype(np.float32)
    return (a[j][:, i] * (1 - fx) + a[j][:, i + 1] * fx) * (1 - fy) + (a[j + 1][:, i] * (1 - fx) + a[j + 1][:, i + 1] * fx) * fy
