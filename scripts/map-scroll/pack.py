"""
Writes the painted-scroll map for the site.

    python3 scripts/map-scroll/pack.py <work dir> <out dir> <block i> <block j>     one block's tiles
    python3 scripts/map-scroll/pack.py <work dir> <out dir>                         the whole sheet, last

Each tile with land on it, <out>/t/<i>-<j>…, loaded as the reader comes near:
  .webp   the brushwork, one grey channel
  m.webp  red fields, green woods, blue mountain
  .bin    Uint32 length, then the sculpted heights every landStep sheet units (Int16 steps of 2 m, each less
          the one to its west, gzipped), then its trees: Uint16 x, y (share of the tile × 65535), Uint8 clump, size
And the whole box at once, coarser, for the far view: ink.webp, masks.webp, base.bin (heights a sheet unit
apart, and one stand of trees in fifteen).
"""
import gzip
import os
import struct
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from common import BH, BW, INK, NTX, NTY, PAD, PER, R, STEP, TH, TW, coarse, sm

W, OUT = sys.argv[1:3]
FEW = 15
TREE = [("x", "<u2"), ("y", "<u2"), ("k", "u1"), ("s", "u1")]


def deltas(land):
    q = np.round(land / 2).astype("<i2")
    b = np.diff(q, axis=1, prepend=0).astype("<i2").view(np.uint8).reshape(-1, 2)
    # low bytes first, then high: the two compress far better apart
    return gzip.compress(np.concatenate([b[:, 0], b[:, 1]]).tobytes(), 9, mtime=0)


def binary(path, land, trees):
    z = deltas(land)
    with open(path, "wb") as f:
        f.write(struct.pack("<I", len(z)) + z + trees.tobytes())


def grey(a, path, q):
    Image.fromarray(a).convert("RGB").save(path, quality=q, method=6)


def stands(m, h, bi, bj):
    """Trees follow the woods mask: the low hills and the mountains' feet, never on fields, water or bare crests."""
    wood, field, mass, bank = [m[k].astype(np.float32) for k in ("wood", "field", "mass", "bank")]
    ny, nx = h.shape
    rng = np.random.default_rng([1751, bi, bj])
    N = round(170000 / (94 * 124) * TW * BW * TH * BH)
    i = PAD + rng.uniform(0, TW * BW * PER, N)
    j = PAD + rng.uniform(0, TH * BH * PER, N)
    a, b = j.astype(int), i.astype(int)
    ox, oy = (R["x"] + bi * TW + 200) * PER - PAD, (R["y"] + bj * TH + 200) * PER - PAD
    # families of about a unit and of three
    clump = 0.5 + 0.2 * coarse(71, 1.6, 8, ox, oy, nx, ny)
    fam = coarse(72, 2.6, 16, ox, oy, nx, ny)[a, b]
    foot = np.exp(-(((mass - 0.32) / 0.22) ** 2))
    want = (wood**1.6 * 0.42 + foot * 0.30) * np.clip((clump - 0.34) * 2.6, 0, 1)
    want *= (field < 0.12) & (h > 3) & (bank > 0.45) & (mass < 0.72)
    keep = rng.uniform(0, 1, N) < want[a, b]
    i, j, a, b, fam = i[keep], j[keep], a[keep], b[keep], fam[keep]
    n = len(i)
    high = np.clip((h[a, b] - 250) / 500, 0, 1)
    r = rng.uniform(0, 1, n)
    kind = np.where(rng.uniform(0, 1, n) < 0.28 + 0.5 * high, np.where(r < 0.67, rng.integers(0, 4, n), rng.integers(10, 12, n)), np.where(r < 0.67, rng.integers(4, 8, n), rng.integers(8, 10, n)))
    # red and gold in small families, not salt and pepper
    kind = np.where((fam > 1.35) & (rng.uniform(0, 1, n) < 0.6), rng.integers(12, 16, n), kind)
    return (i - PAD) / PER, (j - PAD) / PER, kind, (120 + 100 * rng.uniform(0, 1, n)).astype(np.uint8)


def record(x, y, w, hgt, kind, size):
    o = np.argsort(y)
    rec = np.zeros(len(o), dtype=TREE)
    rec["x"], rec["y"], rec["k"], rec["s"] = (x / w * 65535)[o], (y / hgt * 65535)[o], kind[o], size[o]
    return rec


def block(bi, bj):
    D = f"{W}/{bi}-{bj}"
    if not os.path.exists(f"{D}/ink.npy"):
        return
    os.makedirs(f"{OUT}/t", exist_ok=True)
    ink, h, land = np.load(f"{D}/ink.npy"), np.load(f"{D}/h.npy"), np.load(f"{D}/land.npy")
    m = np.load(f"{D}/masks.npz")
    tx, ty, kind, size = stands(m, h, bi, bj)
    masks = (np.stack([m["field"], m["wood"], m["mass"]], -1).astype("f4").clip(0, 1) * 255).astype("u1")
    ls = round(R["landStep"] * PER)
    far = {"land": land[PAD : PAD + BH * TH * PER + 1 : PER, PAD : PAD + BW * TW * PER + 1 : PER]}
    few = np.random.default_rng([5, bi, bj]).uniform(0, 1, len(tx)) < 1 / FEW
    far.update(x=tx[few] + bi * TW, y=ty[few] + bj * TH, k=kind[few], s=size[few])
    # from afar a painter keeps the great ranges and lets the lesser hills go to a pale wash
    great = 0.40 + 0.75 * sm(240, 900, gaussian_filter(land, 2.4 * PER))
    n = 0
    for q in range(BH):
        for p in range(BW):
            i, j = bi + p, bj + q
            a = PAD + q * TH * PER, PAD + p * TW * PER
            part = ink[q * TH * INK : (q + 1) * TH * INK, p * TW * INK : (p + 1) * TW * INK]
            mk = Image.fromarray(masks[a[0] : a[0] + TH * PER, a[1] : a[1] + TW * PER])
            dim = TW * R["baseInk"], TH * R["baseInk"]
            keep = Image.fromarray(great[a[0] : a[0] + TH * PER, a[1] : a[1] + TW * PER].astype("f4")).resize(dim, Image.BILINEAR)
            small = np.asarray(Image.fromarray(part).resize(dim, Image.LANCZOS)) * np.asarray(keep)
            far[f"ink{p}{q}"] = small.clip(0, 255).astype("u1")
            far[f"mask{p}{q}"] = np.asarray(mk.resize((TW * R["baseMask"], TH * R["baseMask"]), Image.LANCZOS))
            if (h[a[0] : a[0] + TH * PER, a[1] : a[1] + TW * PER] > 0.5).sum() < 40:
                continue
            f = f"{OUT}/t/{i}-{j}"
            grey(part, f"{f}.webp", 70)
            mk.resize((TW * 8, TH * 8), Image.LANCZOS).save(f"{f}m.webp", quality=78, method=6)
            here = (tx >= p * TW) & (tx < (p + 1) * TW) & (ty >= q * TH) & (ty < (q + 1) * TH)
            binary(f"{f}.bin", land[a[0] : a[0] + TH * PER + 1 : ls, a[1] : a[1] + TW * PER + 1 : ls], record(tx[here] - p * TW, ty[here] - q * TH, TW, TH, kind[here], size[here]))
            n += 1
    np.savez(f"{D}/far.npz", **far)
    print(bi, bj, n, "tiles", len(tx), "stands")


def whole():
    k, km = R["baseInk"], R["baseMask"]
    ink = np.zeros((R["h"] * k, R["w"] * k), np.uint8)
    masks = np.zeros((R["h"] * km, R["w"] * km, 3), np.uint8)
    land = np.zeros((R["h"] + 1, R["w"] + 1), np.float32)
    trees = []
    for bj in range(0, NTY, BH):
        for bi in range(0, NTX, BW):
            f = f"{W}/{bi}-{bj}/far.npz"
            if not os.path.exists(f):
                continue
            z = np.load(f)
            land[bj * TH : (bj + BH) * TH + 1, bi * TW : (bi + BW) * TW + 1] = z["land"]
            for q in range(BH):
                for p in range(BW):
                    y, x = (bj + q) * TH, (bi + p) * TW
                    ink[y * k : (y + TH) * k, x * k : (x + TW) * k] = z[f"ink{p}{q}"]
                    masks[y * km : (y + TH) * km, x * km : (x + TW) * km] = z[f"mask{p}{q}"]
            trees.append((z["x"], z["y"], z["k"], z["s"]))
    x, y, kd, s = [np.concatenate([t[c] for t in trees]) for c in range(4)]
    grey(ink, f"{OUT}/ink.webp", 74)
    Image.fromarray(masks).save(f"{OUT}/masks.webp", quality=80, method=6)
    binary(f"{OUT}/base.bin", land, record(x, y, R["w"], R["h"], kd, s))
    tiles = sorted(f[:-4] for f in os.listdir(f"{OUT}/t") if f.endswith(".bin"))
    size = sum(os.path.getsize(f"{OUT}/t/{f}") for f in os.listdir(f"{OUT}/t"))
    print({f: os.path.getsize(f"{OUT}/{f}") for f in ("ink.webp", "masks.webp", "base.bin")}, len(x), "far stands;", len(tiles), "tiles", size, "B")
    print("SCROLL_TILES:", " ".join(tiles))


if len(sys.argv) > 3:
    block(int(sys.argv[3]), int(sys.argv[4]))
else:
    whole()
