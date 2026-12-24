"""
The painted-scroll map's trees: a sheet of painted clumps, and where they stand in the test region.

    python3 scripts/map-scroll/trees.py <work dir> <out dir>

  trees.webp  4 × 4 clumps: pines (the flat-topped red pines of Jeong Seon's landscapes), broadleaf
              stands in dabs of green, and stands turned red and gold
  trees.bin   Uint16 x, y (share of the region × 65535) and Uint8 clump, size for each stand
The stands follow the woods mask (layers.py): the low hills and the mountains' feet, never on fields,
water or bare crests.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(os.path.join(HERE, "region.json")))
W, OUT = sys.argv[1:3]
rng = np.random.default_rng(1751)  # the year of Inwangjesaekdo
CELL, SS = 128, 4
C = CELL * SS


def dab(d, x, y, w, h, col, a, tilt=0.0):
    """One press of the brush: a lens, thicker at its left, its edge broken."""
    n = 18
    pts = []
    for k in range(n):
        t = 2 * np.pi * k / n
        r = 1 + rng.uniform(-0.13, 0.13)
        px, py = np.cos(t) * w * r, np.sin(t) * h * r * (1.0 if np.sin(t) > 0 else 0.8)
        pts.append((x + px * np.cos(tilt) - py * np.sin(tilt), y + px * np.sin(tilt) + py * np.cos(tilt)))
    d.polygon(pts, fill=(*[int(np.clip(c, 0, 255)) for c in col], int(a)))


def layer(im, fn):
    o = Image.new("RGBA", im.size, (0, 0, 0, 0))
    fn(ImageDraw.Draw(o))
    im.alpha_composite(o)


def broad(pal):
    im = Image.new("RGBA", (C, C), (0, 0, 0, 0))
    base = C * 0.90
    trees = sorted([(rng.uniform(0.24, 0.76) * C, base - rng.uniform(0, 0.16) * C, rng.uniform(0.75, 1.1)) for _ in range(rng.integers(3, 5))], key=lambda t: t[1])
    for x, y, k in trees:
        hgt = 0.40 * C * k
        layer(im, lambda d: [d.line([(x + o * 0.02 * C, y), (x + o * 0.05 * C, y - hgt * 0.62)], fill=(52, 48, 44, 235), width=int(0.011 * C)) for o in (-1, 0.6)])
        n = 15
        for i in range(n):
            t = i / (n - 1)  # dark below, light above
            yy = y - hgt * (0.38 + 0.72 * t) + rng.uniform(-0.02, 0.02) * C
            spread = 0.17 * C * k * (1.05 - 0.75 * abs(t - 0.32) - 0.35 * t)
            xx = x + rng.uniform(-1, 1) * spread
            col = np.array(pal[0]) * (1 - t) + np.array(pal[1]) * t + rng.uniform(-9, 9, 3)
            layer(im, lambda d: dab(d, xx, yy, rng.uniform(0.055, 0.10) * C * k, rng.uniform(0.026, 0.042) * C * k, col, 235, rng.uniform(-0.2, 0.2)))
        for _ in range(7):
            layer(im, lambda d: dab(d, x + rng.uniform(-0.13, 0.13) * C * k, y - hgt * rng.uniform(0.35, 0.95), 0.026 * C, 0.011 * C, np.array(pal[0]) * 0.55, 220))
    return im


def pine(pal):
    im = Image.new("RGBA", (C, C), (0, 0, 0, 0))
    base = C * 0.90
    trees = sorted([(rng.uniform(0.22, 0.78) * C, base - rng.uniform(0, 0.13) * C, rng.uniform(0.8, 1.2)) for _ in range(rng.integers(3, 5))], key=lambda t: t[1])
    for x, y, k in trees:
        hgt = 0.52 * C * k
        lean = rng.uniform(-0.05, 0.05) * C
        trunk = [(x + lean * np.sin(t * 2.6), y - hgt * t) for t in np.linspace(0, 1, 9)]
        layer(im, lambda d: d.line(trunk, fill=(74, 54, 44, 245), width=int(0.017 * C * k), joint="curve"))
        for lv, wide in ((0.52, 0.125), (0.70, 0.135), (0.86, 0.115), (1.0, 0.085)):
            cx, cy = x + lean * np.sin(lv * 2.6) + rng.uniform(-0.03, 0.03) * C, y - hgt * lv
            for j in range(5):
                t = j / 4
                col = np.array(pal[0]) * (1 - t) + np.array(pal[1]) * t + rng.uniform(-6, 6, 3)
                layer(im, lambda d: dab(d, cx + rng.uniform(-1, 1) * wide * 0.62 * C * k, cy + (0.016 - 0.03 * t) * C, wide * rng.uniform(0.34, 0.55) * C * k, 0.017 * C * k, col, 238, rng.uniform(-0.1, 0.1)))
            # needles: short ink ticks under each shelf
            layer(im, lambda d: [d.line([(cx + u * wide * C * k, cy + 0.012 * C), (cx + u * wide * C * k + 2, cy + 0.030 * C)], fill=(30, 46, 42, 150), width=max(2, int(0.004 * C))) for u in np.linspace(-0.8, 0.8, 9)])
    return im


PINE = [((26, 50, 47), (66, 98, 78)), ((30, 56, 50), (76, 108, 84)), ((24, 46, 48), (60, 92, 80)), ((32, 58, 48), (84, 112, 82))]
LEAF = [((46, 78, 62), (112, 146, 92)), ((40, 72, 62), (98, 136, 94)), ((52, 84, 58), (128, 154, 92)), ((44, 76, 66), (104, 142, 104))]
RED = [((126, 42, 34), (206, 86, 58)), ((138, 50, 34), (214, 104, 62))]
GOLD = [((150, 102, 38), (222, 172, 80)), ((142, 96, 44), (212, 160, 84))]
cells = [pine(p) for p in PINE] + [broad(p) for p in LEAF] + [broad(p) for p in (LEAF[1], LEAF[2])] + [pine(p) for p in (PINE[1], PINE[3])] + [broad(p) for p in RED + GOLD]
sheet = Image.new("RGBA", (CELL * 4, CELL * 4), (0, 0, 0, 0))
for i, c in enumerate(cells):
    a = np.asarray(c.filter(ImageFilter.GaussianBlur(1.2)).resize((CELL, CELL), Image.LANCZOS)).astype(np.float32)
    # colour bled into the empty paper round each clump, so its edge has no dark rim when it is drawn small
    al = a[..., 3:]
    rgb, w = a[..., :3] * al, al.copy()
    for _ in range(12):
        s = sum(np.roll(rgb, q, (0, 1)) for q in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        t = sum(np.roll(w, q, (0, 1)) for q in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        gap = w < 1
        rgb, w = np.where(gap, s, rgb), np.where(gap, t, w)
        k = np.maximum(w, 1e-3)
        big = w > 255
        rgb, w = np.where(big, rgb / k * 255, rgb), np.where(big, 255, w)
    out = np.concatenate([rgb / np.maximum(w, 1e-3), al], -1).clip(0, 255).astype(np.uint8)
    sheet.paste(Image.fromarray(out, "RGBA"), ((i % 4) * CELL, (i // 4) * CELL))
os.makedirs(OUT, exist_ok=True)
sheet.save(f"{OUT}/trees.webp", quality=88, exact=True, method=6)
sheet.save(f"{W}/trees.png")

# —— where they stand ——
m = np.load(f"{W}/masks.npz")
wood, field, mass, bank = [m[k].astype(np.float32) for k in ("wood", "field", "mass", "bank")]
h = np.load(f"{W}/h.npy")
ny, nx = h.shape
N = 170000
i = rng.uniform(0, nx - 1, N)
j = rng.uniform(0, ny - 1, N)
a, b = j.astype(int), i.astype(int)
clump = np.asarray(Image.fromarray(rng.uniform(0, 1, (ny // 14, nx // 14)).astype(np.float32)).resize((nx, ny), Image.BICUBIC))
foot = np.exp(-(((mass - 0.32) / 0.22) ** 2))
want = (wood**1.6 * 0.42 + foot * 0.30) * np.clip((clump - 0.34) * 2.6, 0, 1)
want *= (field < 0.12) & (h > 3) & (bank > 0.55) & (mass < 0.72)
edge = np.minimum(np.minimum(i, nx - 1 - i), np.minimum(j, ny - 1 - j)) * R["step"]
keep = rng.uniform(0, 1, N) < want[a, b] * np.clip((edge - 2) / 5, 0, 1)
i, j, a, b = i[keep], j[keep], a[keep], b[keep]
n = len(i)
high = np.clip((h[a, b] - 250) / 500, 0, 1)
r = rng.uniform(0, 1, n)
kind = np.where(rng.uniform(0, 1, n) < 0.28 + 0.5 * high, np.where(r < 0.67, rng.integers(0, 4, n), rng.integers(10, 12, n)), np.where(r < 0.67, rng.integers(4, 8, n), rng.integers(8, 10, n)))
# red and gold in small families, not salt and pepper
fam = np.asarray(Image.fromarray(rng.uniform(0, 1, (ny // 40, nx // 40)).astype(np.float32)).resize((nx, ny), Image.BICUBIC))[a, b]
turn = (fam > 0.80) & (rng.uniform(0, 1, n) < 0.6)
kind = np.where(turn, rng.integers(12, 16, n), kind)
size = (120 + 100 * rng.uniform(0, 1, n)).astype(np.uint8)
o = np.argsort(j)
rec = np.zeros(n, dtype=[("x", "<u2"), ("y", "<u2"), ("k", "u1"), ("s", "u1")])
rec["x"], rec["y"] = (i / (nx - 1) * 65535)[o], (j / (ny - 1) * 65535)[o]
rec["k"], rec["s"] = kind[o], size[o]
rec.tofile(f"{OUT}/trees.bin")
print(n, "stands", os.path.getsize(f"{OUT}/trees.webp"), "B sheet", rec.nbytes, "B places")
