"""
Wolseong's court wall (궁장): one 3 m bay, instanced along every run the walk lays (src/lib/walk/layout.ts
wallSection, wallRuns; palace.ts wall()), each bay stretched a little to fit its run.

    Blender -b --python scripts/blender/wolseong-wall.py -- static/models/scenes/wolseong-court-wall.glb [--preview <png>] [--quick] [--size 1024]

The section is the code's: a footing of split granite 0.7 m high and 0.62 m thick, a plastered wall to 2.3 m and
0.5 m thick, a tiled coping 0.95 m wide with a ridge of stacked tiles. Origin at the middle of the bay's foot,
the run along +X, up +Y in glTF (Z in Blender); both faces alike.

RECORD: Silla palace and temple precincts were closed by walls on stone footings with tiled copings; walls of
rammed earth faced with lime plaster are known from the period (Wolseong's own interior walls are not yet
published in plan).
READING: split-granite footing in rough courses, lime-plastered body, a small tile roof of pans and round covers
with lotus end tiles.
INVENTION: the exact courses, the coping's pitch, the colours.
"""
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, sweep, beam_between, square_between  # noqa: E402
import walkhall as wh  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rnd = random.Random(11)

L = 3.0          # the bay's length
H = 2.3          # WALL_H, to the coping's foot
FOOT, FT = 0.7, 0.62
WT = 0.5

# footing: split granite in three rough courses, both faces, the core between them
box('core', 0, 0, FOOT / 2, L, FT - 0.06, FOOT)
y0 = 0.0
for k, ch in enumerate((0.26, 0.24, 0.2)):
    x = -L / 2 - rnd.random() * 0.3
    while x < L / 2:
        w = rnd.uniform(0.42, 0.75)
        a, b = max(x, -L / 2), min(x + w, L / 2)
        if b - a > 0.08:
            for s in (-1, 1):
                d = rnd.uniform(0.0, 0.03)
                box('stone', (a + b) / 2, s * (FT / 2 - 0.08 + d / 2), y0 + ch / 2, b - a - 0.02, 0.16, ch - 0.02, rz=rnd.uniform(-0.02, 0.02))
        x += w
    y0 += ch
# plaster body with a slight batter, a timber-less lime face
bh = H - FOOT
box('plaster', 0, 0, FOOT + bh / 2, L, WT, bh)
box('plaster', 0, 0, FOOT + 0.04, L, WT + 0.04, 0.08)     # a lip over the footing

# coping: two short tile slopes over a plaster bed, a ridge of stacked tiles, end tiles at both eaves
bed = H
box('plaster', 0, 0, bed + 0.05, L, 0.7, 0.1)
half_w = 0.95 / 2
rise = 0.2
pitch = 0.3
n = int(round(L / pitch))
cover = [(-pitch * 0.53, 0.0), (-0.07, 0.045), (0.0, 0.07), (0.07, 0.045), (pitch * 0.53, 0.0)]
for s in (-1, 1):
    for i in range(n):
        x = -L / 2 + (i + 0.5) * L / n
        eave = Vector((x, s * half_w, bed + 0.1))
        top = Vector((x, s * 0.08, bed + 0.1 + rise))
        pts = [eave.lerp(top, t) + Vector((0, 0, 0.03 * math.sin(math.pi * t))) for t in (0, 0.5, 1)]
        sweep('tile', pts, (1, 0, 0), cover, smooth=True)
        t = (pts[1] - pts[0]).normalized()
        beam_between('endTile', pts[0] + Vector((0, 0, 0.025)), pts[0] + Vector((0, 0, 0.025)) - t * 0.04, 0.085, 0.085, 6)
ridge_z = bed + 0.1 + rise
square_between('ridge', Vector((-L / 2, 0, ridge_z + 0.06)), Vector((L / 2, 0, ridge_z + 0.06)), 0.3, 0.16)
beam_between('tile', Vector((-L / 2, 0, ridge_z + 0.16)), Vector((L / 2, 0, ridge_z + 0.16)), 0.08, 0.08, 8)

M = wh.materials()
bkit.finish(OUT, M, wh.SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, ao_distance=0.8, bevels={'stone': 0.015},
            views=(((-3.2, -4.5, 2.4), (0, 0, 1.3), 35), ((2.4, -2.2, 0.6), (0, 0, 0.6), 40), ((0.5, 3.6, 3.6), (0, 0, 2.2), 35)))
