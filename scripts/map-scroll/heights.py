"""
Real heights for the painted-scroll map, on the flat sheet's own grid.

    python3 scripts/map-scroll/heights.py <out.npy>

Metres from AWS Terrain Tiles (terrarium PNG, zoom 11, ~60 m a pixel), sampled over the
painted box and its margin (region.json, sheet units of src/lib/mapTerrain.ts), ~135 m a sample. The lon/lat → sheet
fit is `project` in src/lib/borders.ts, inverted by Newton, so the ground lies under the map's own coasts.
"""
import concurrent.futures as cf
import io
import os
import sys
import urllib.request

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

from common import MARGIN, PER, R, STEP, project

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "../.cache/dem")
Z = 11


def unproject(x, y):
    lon, lat = 127 + (x - 308) / 41.7, 38 - (y - 507) / 51.5
    for _ in range(12):
        px, py = project(lon, lat)
        e = 1e-4
        ax, ay = project(lon + e, lat)
        bx, by = project(lon, lat + e)
        a, b, c, d = (ax - px) / e, (bx - px) / e, (ay - py) / e, (by - py) / e
        det = a * d - b * c
        dx, dy = x - px, y - py
        lon = lon + (d * dx - b * dy) / det
        lat = lat + (-c * dx + a * dy) / det
    return lon, lat


def tile(tx, ty):
    os.makedirs(CACHE, exist_ok=True)
    f = os.path.join(CACHE, f"{Z}_{tx}_{ty}.png")
    if not os.path.exists(f):
        with urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png", timeout=60) as r:
            data = r.read()
        with open(f, "wb") as o:
            o.write(data)
    a = np.asarray(Image.open(f).convert("RGB"), dtype=np.float32)
    return tx, ty, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def main(out):
    nx, ny = (R["w"] + 2 * MARGIN) * PER + 1, (R["h"] + 2 * MARGIN) * PER + 1
    # the fit bends slowly: worked every 16th sample and laid straight between
    gx8, gy8 = np.meshgrid(R["x"] - MARGIN + np.arange(0, nx + 15, 16) * STEP, R["y"] - MARGIN + np.arange(0, ny + 15, 16) * STEP)
    lon, lat = unproject(gx8, gy8)
    n = 2**Z * 256
    rad = np.radians(lat)
    gx = (lon + 180) / 360 * n - 0.5
    gy = (1 - np.log(np.tan(rad) + 1 / np.cos(rad)) / np.pi) / 2 * n - 0.5
    x0, x1 = int(gx.min()) // 256, (int(gx.max()) + 1) // 256
    y0, y1 = int(gy.min()) // 256, (int(gy.max()) + 1) // 256
    print("tiles", (x1 - x0 + 1) * (y1 - y0 + 1), "lon", lon.min(), lon.max(), "lat", lat.min(), lat.max(), flush=True)
    big = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    with cf.ThreadPoolExecutor(40) as ex:
        for tx, ty, a in ex.map(lambda t: tile(*t), [(i, j) for j in range(y0, y1 + 1) for i in range(x0, x1 + 1)]):
            big[(ty - y0) * 256 : (ty - y0 + 1) * 256, (tx - x0) * 256 : (tx - x0 + 1) * 256] = a
    big = gaussian_filter(big, 0.9)
    m = np.lib.format.open_memmap(out, "w+", np.float32, (ny, nx))
    for j in range(0, ny, 512):
        rows, cols = np.meshgrid(np.arange(j, min(ny, j + 512)) / 16, np.arange(nx) / 16, indexing="ij")
        at = [map_coordinates(g, [rows, cols], order=1) - o * 256 for g, o in ((gy, y0), (gx, x0))]
        m[j : j + 512] = map_coordinates(big, at, order=1)
    print(nx, ny, "samples; metres", m.min(), m.max())


main(sys.argv[1])
