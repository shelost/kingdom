"""
Baekje ghost-face tiles (귀면와): a square rafter-end tile and an eave-end flat tile.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/baekje-ghost-tiles.py -- \
        static/models/props/baekje-ghost-tiles.glb [--preview <png>] [--quick]

RECORD: Baekje square rafter-end tiles (부연와) carved with a ghost face; the eave-end flat tile with a ghost
face and honeysuckle scrolls (귀면인동당초문 암막새) from the Jeseoksa and Mireuksa sites in Iksan, the stage at
which decoration first appears on Baekje's eave-end flat tiles (Shim Sang-yuk 2005). Before it, Baekje's
flat tiles ended plain.
READING: both faces (the horns, eyes, fangs and mane drawn after the type, not traced from a piece); the
  sizes (the rafter tile 14 cm square, the eave strip 30 by 7 cm); the nail hole's place; the broken run of
  the flat tile behind the strip.
INVENTION: none intended.

Z is up; both stand at z = 0, faces to -Y: the rafter tile on the left, the eave tile on the right.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import baekjetile as bt  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
M = {}

# the square rafter tile, a nail hole through the brow
S, T = 0.14, 0.028
arr = bt.load('ghost-rafter')
hole = np.zeros_like(arr)
n = arr.shape[0]
yy, xx = np.mgrid[0:n, 0:n] / n
hole[np.hypot(xx - 0.5, yy - 0.79) < 0.045] = 1.0
soft = bt.sampler(bt.box_blur(bt.box_blur(arr, 4), 4) - hole * 3.5)
edges = {'r': (1.0, 0.02), 'b': (2.0, 0.015)}


def at_r(s, t):
    s, t = bt.outline(s, t, edges)
    return (-0.16 + (s - 0.5) * S, -T, t * S), (0, -1, 0)


bt.sheet('ghost-rafter', at_r, 46, 46, T, field=soft, relief=0.008, uvf=lambda s, t: bt.outline(s, t, edges), back_flat=True)
bt.clay(M, 'ghost-rafter', height=bt.image_of('ghost-rafter', arr * (1 - hole), r=4), strength=0.9, base=(0.25, 0.25, 0.24), dust=0.7)

# the eave-end flat tile: a curved strip (the drop) and the flat tile it hangs from, broken off behind
R, Wd, Hd, Td = 0.3, 0.3, 0.07, 0.022
th = 2 * math.asin(Wd / (2 * R))
am = bt.load('ghost-amaksae')
asoft = bt.sampler(bt.box_blur(bt.box_blur(am, 2), 2))
X0 = 0.14


def at_d(s, t):
    a = (s - 0.5) * th
    return (X0 + R * math.sin(a), -Td, R * (1 - math.cos(a)) + t * Hd), (0, -1, 0)


bt.sheet('ghost-amaksae', at_d, 72, 14, Td, field=asoft, relief=0.007)
L = 0.16


def at_t(s, t):
    a = (s - 0.5) * th
    edge = 0.3 * math.sin(s * 9.1) * math.sin(s * 3.3 + 1)
    y = -Td + t * L * (0.85 + 0.15 * edge)
    return (X0 + R * math.sin(a), y, Hd + R * (1 - math.cos(a)) + 0.018), (math.sin(a) * -1, 0, math.cos(a))


bt.sheet('ghost-amaksae', at_t, 30, 6, 0.018, uvf=lambda s, t: (-1.0, -1.0))
bt.clay(M, 'ghost-amaksae', height=bt.image_of('ghost-amaksae', am, r=3), strength=0.9, base=(0.27, 0.26, 0.25), dust=0.7)

VIEWS = (((0.15, -0.85, 0.35), (0, 0, 0.07), 40), ((-0.16, -0.4, 0.1), (-0.16, 0, 0.07), 45), ((0.14, -0.45, 0.2), (0.14, 0, 0.06), 45))
bkit.finish(OUT, M, {n: 0.5 for n in M}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.02, ground=0.0, pbr=True, pbr_scale=1.0)
