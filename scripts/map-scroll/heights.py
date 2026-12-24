"""
Real heights for the painted-scroll map's test region (Silla), on the flat sheet's own grid.

    python3 scripts/map-scroll/heights.py <out.npy>

Metres from AWS Terrain Tiles (terrarium PNG, zoom 11, ~60 m a pixel), sampled on REGION: the box of
sheet units (src/lib/mapTerrain.ts) the test paints, STEP units a sample (~135 m). The lon/lat → sheet
fit is `project` in src/lib/borders.ts, inverted by Newton, so the ground lies under the map's own coasts.
"""
import concurrent.futures as cf
import io
import json
import os
import sys
import urllib.request

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "../.cache/dem")
REGION = json.load(open(os.path.join(HERE, "region.json")))
Z = 11
PX = [308.0639, 41.7308, 0.6657, -0.1233, -0.1548, 0.1738]
PY = [507.4412, -0.6506, -51.5349, -0.1756, -0.0447, 0.1223]


def project(lon, lat):
    u, v = lon - 127, lat - 38
    f = [1, u, v, u * u, u * v, v * v]
    return sum(a * b for a, b in zip(PX, f)), sum(a * b for a, b in zip(PY, f))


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
    r = REGION
    nx, ny = round(r["w"] / r["step"]) + 1, round(r["h"] / r["step"]) + 1
    x, y = np.meshgrid(r["x"] + np.arange(nx) * r["step"], r["y"] + np.arange(ny) * r["step"])
    lon, lat = unproject(x, y)
    n = 2**Z * 256
    rad = np.radians(lat)
    gx = (lon + 180) / 360 * n - 0.5
    gy = (1 - np.log(np.tan(rad) + 1 / np.cos(rad)) / np.pi) / 2 * n - 0.5
    x0, x1 = int(gx.min()) // 256, (int(gx.max()) + 1) // 256
    y0, y1 = int(gy.min()) // 256, (int(gy.max()) + 1) // 256
    big = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    with cf.ThreadPoolExecutor(12) as ex:
        for tx, ty, a in ex.map(lambda t: tile(*t), [(i, j) for j in range(y0, y1 + 1) for i in range(x0, x1 + 1)]):
            big[(ty - y0) * 256 : (ty - y0 + 1) * 256, (tx - x0) * 256 : (tx - x0 + 1) * 256] = a
    from scipy.ndimage import gaussian_filter, map_coordinates

    big = gaussian_filter(big, 0.9)
    m = map_coordinates(big, [gy - y0 * 256, gx - x0 * 256], order=1).astype(np.float32)
    np.save(out, m)
    print(nx, ny, "samples; lon", lon.min(), lon.max(), "lat", lat.min(), lat.max(), "metres", m.min(), m.max())


main(sys.argv[1])
