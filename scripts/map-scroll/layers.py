"""
The painted-scroll test region's layers: what the ground shader reads.

    python3 scripts/map-scroll/layers.py <work dir>

From heights, sculpted land, strokes (sculpt.py) and Blender's light (scripts/blender/map-scroll-light.py):
  ink    the mountains' brushwork
  masks  fields, woods and how much of a mountain each point is
Fields lie on the map's own farmlands (FARMLANDS, src/lib/economy.ts) and the flat valley floors beside
the traced rivers; woods on the low hills. Both are readings from the ground, as the map's land cover is.
"""
import json
import os
import re
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "../..")
R = json.load(open(os.path.join(HERE, "region.json")))
STEP = R["step"]
W = sys.argv[1]


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grow(a, shape):
    return zoom(a.astype(np.float32), (shape[0] / a.shape[0], shape[1] / a.shape[1]), order=1)[: shape[0], : shape[1]]


z = np.load(f"{W}/ink.npz")
s1, s2, M, rise, ridge, shade, steep = [z[k].astype(np.float32) for k in ("s1", "s2", "M", "rise", "ridge", "shade", "steep")]
sky = np.load(f"{W}/light.npz")["sky"].astype(np.float32)
gully = grow(gaussian_filter(1 - np.clip(sky, 0, 1), 0.7), M.shape)

# —— ink ——
dark = np.maximum(shade, 0)
body = M * sm(0.08, 0.55, rise)
brush = sm(-0.5, 1.6, s1 * 0.85 + s2 * 0.55 + dark * 0.7 - 0.25)
wash = 0.06 + 0.26 * dark + 0.34 * sm(0.12, 0.8, gully) * (0.35 + 0.65 * dark)
line = sm(0.12, 0.6, ridge) * M * sm(0.10, 0.5, rise)
ink = body * (wash + brush * (0.35 + 0.65 * steep) * (0.16 + 0.44 * dark)) + line * 0.40 * (0.35 + 0.65 * sm(-0.8, 1.0, s2))
# the crests carry the darkest ink, the slopes let go of it on the way down
ink *= 0.55 + 0.6 * sm(0.25, 0.95, rise)
# the low hills: only a few pale strokes
hill = sm(0.03, 0.25, M) * (1 - body) * steep
ink = np.clip(np.maximum(ink, hill * brush * 0.18), 0, 1)
np.save(f"{W}/ink_final.npy", (ink * 255).astype(np.uint8))

# —— masks, on a quarter of the ink's grid ——
h = np.load(f"{W}/h.npy")
mass = np.load(f"{W}/mass.npy")
sea = h <= 0.5
gy, gx = np.gradient(gaussian_filter(np.maximum(h, 0), 1.5), STEP)
slope = np.hypot(gx, gy) / 2000  # rise over run
ny, nx = h.shape
yy, xx = np.meshgrid(R["y"] + np.arange(ny) * STEP, R["x"] + np.arange(nx) * STEP, indexing="ij")

PX = [308.0639, 41.7308, 0.6657, -0.1233, -0.1548, 0.1738]
PY = [507.4412, -0.6506, -51.5349, -0.1756, -0.0447, 0.1223]


def project(lon, lat):
    u, v = lon - 127, lat - 38
    f = [1, u, v, u * u, u * v, v * v]
    return sum(a * b for a, b in zip(PX, f)), sum(a * b for a, b in zip(PY, f))


farm = np.zeros_like(h)
src = open(os.path.join(ROOT, "src/lib/economy.ts")).read()
block = src[src.index("export const FARMLANDS") :]
block = block[: block.index("\n];")]
for lon, lat, km in re.findall(r"\[(12\d\.\d+), (3\d\.\d+), (\d+)\]", block):
    x, y = project(float(lon), float(lat))
    r = float(km) / 2
    d = np.hypot(xx - x, yy - y) / r
    farm = np.maximum(farm, 1 - sm(0.75, 1.5, d))
rivers = json.load(open(os.path.join(ROOT, "src/lib/data/rivers-traced.json")))
wet = np.ones_like(h, dtype=bool)
for course in rivers.values():
    pts = course["pts"] if isinstance(course, dict) else course
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(2, int(np.hypot(x1 - x0, y1 - y0) / STEP) + 1)
        i = np.round((np.linspace(x0, x1, n) - R["x"]) / STEP).astype(int)
        j = np.round((np.linspace(y0, y1, n) - R["y"]) / STEP).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < nx) & (j < ny)
        wet[j[ok], i[ok]] = False
bank = distance_transform_edt(wet) * STEP
rng = np.random.default_rng(57)


def cloud(units):
    n = gaussian_filter(rng.standard_normal((ny // 4 + 2, nx // 4 + 2)), units / STEP / 4)
    n = zoom(n / n.std(), 4, order=1)[:ny, :nx]
    return n


flat = 1 - sm(0.035, 0.085, gaussian_filter(slope, 3))
valley = flat * (1 - sm(3.0, 7.0, bank)) * sm(-0.6, 0.8, cloud(3.0) + 0.3)
field = np.clip(np.maximum(farm * (0.35 + 0.65 * flat), valley * 0.85), 0, 1) * (1 - sm(0.05, 0.3, mass)) * (~sea)
field = gaussian_filter(field.astype(np.float32), 0.45 / STEP)
wood = sm(-0.35, 0.9, cloud(2.2) * 0.8 + sm(0.04, 0.16, gaussian_filter(slope, 4)) * 1.1 - 0.45) * (1 - sm(0.45, 0.9, mass)) * (~sea)
wood = gaussian_filter(wood.astype(np.float32), 0.3 / STEP) * (1 - sm(0.2, 0.5, field))
np.savez(f"{W}/masks.npz", field=field.astype(np.float16), wood=wood.astype(np.float16), mass=mass.astype(np.float16), bank=bank.astype(np.float16))
Image.fromarray(np.stack([field, wood, mass], -1).clip(0, 1).__mul__(255).astype("u1")).resize((752, 992)).save(f"{W}/masks.png")
print("fields", float(field[~sea].mean()), "woods", float(wood[~sea].mean()))
