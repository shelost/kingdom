"""
A length of palace court wall (담장): a dressed-stone footing, a plastered body and a tiled coping, as one 4 m
module that tiles end to end. The stage's fence() (src/lib/stage/build/kit.ts) lays it along every court
wall, stretched a little to fit each run and scaled to the wall's height and thickness.

    ~/blender/blender -b --python scripts/blender/court-wall.py -- static/models/scenes/court-wall.glb \
        [--preview <png>] [--quick] [--size 1024]

Frame: X along the wall (-2..2), Z up, origin on the ground under the wall's middle. Made 2.4 m to the eave
and 0.55 m thick, the stage's defaults; the footing runs 0.4 m below the ground.

RECORD: tile-capped walls round palace and temple precincts are found by their footings and fallen tiles at
Wolseong, Donggung and Hwangnyongsa. READING: the plastered body, the coping as a small two-slope tile roof
with round end tiles. INVENTION: the height, the courses of the footing, colours.
"""
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import scenehall as hk  # noqa: E402
from bkit import box, sweep, beam_between, grid_surface  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rnd = random.Random(3)
L, H, T = 4.0, 2.4, 0.55

# footing: two courses of dressed blocks, joints staggered, standing 0.1 m proud of the plaster
for row, (z0, z1) in enumerate(((-0.4, 0.12), (0.12, 0.6))):
    n = 4
    off = 0.0 if row == 0 else L / n / 2
    for i in range(-1, n + 1):
        x0, x1 = max(-L / 2, -L / 2 + off + i * L / n), min(L / 2, -L / 2 + off + (i + 1) * L / n)
        if x1 - x0 < 0.05:
            continue
        box('stone', (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0 - 0.012, T + 0.2 + rnd.uniform(-0.015, 0.015), z1 - z0 - 0.012)
box('core', 0, 0, 0.1, L, T + 0.1, 0.98)
box('plaster', 0, 0, 0.6 + (H - 0.6) / 2, L, T, H - 0.6)
# coping: a plate, two tiled slopes, a ridge
EW = T / 2 + 0.35
RZ = H + 0.42
box('lacquer', 0, 0, H + 0.03, L, T + 0.16, 0.1)
for sy in (-1, 1):
    eave, top = (sy * EW, H - 0.02), (sy * 0.04, RZ - 0.06)
    rows = [[(-L / 2, eave[0], eave[1]), (L / 2, eave[0], eave[1])], [(-L / 2, top[0], top[1]), (L / 2, top[0], top[1])]]
    grid_surface('roofSurface', rows if sy < 0 else [list(reversed(r)) for r in rows], smooth=False)
    under = [[(L / 2, eave[0], eave[1] - 0.05), (-L / 2, eave[0], eave[1] - 0.05)], [(L / 2, sy * T / 2, H + 0.06), (-L / 2, sy * T / 2, H + 0.06)]]
    grid_surface('soffit', under if sy < 0 else [list(reversed(r)) for r in under], smooth=False)
    half = [(math.cos(math.pi * q / 3) * 0.075, math.sin(math.pi * q / 3) * 0.07) for q in range(4)]
    n = 16
    for i in range(n):
        x = -L / 2 + (i + 0.5) * L / n
        pts = [Vector((x, eave[0] + (top[0] - eave[0]) * t, eave[1] + 0.02 + (top[1] - eave[1]) * t)) for t in (0, 0.5, 1)]
        sweep('tile', pts, (1, 0, 0), half)
        beam_between('endTile', pts[0] + Vector((0, sy * 0.01, 0.03)), pts[0] + Vector((0, sy * 0.06, 0.03)), 0.075, 0.07, 8)
# the coping's ends, closed (hidden where modules meet, seen at a run's end)
for sx in (-1, 1):
    tri = [[(sx * L / 2, -EW, H - 0.02), (sx * L / 2, EW, H - 0.02)], [(sx * L / 2, -0.04, RZ - 0.06), (sx * L / 2, 0.04, RZ - 0.06)]]
    grid_surface('roofSurface', tri if sx > 0 else [list(reversed(r)) for r in tri], smooth=False)
box('ridge', 0, 0, RZ - 0.02, L, 0.2, 0.16)
box('mortar', 0, 0, RZ + 0.075, L, 0.23, 0.03)

M = hk.materials('silla')
bkit.timber(M, 'lacquer', (0.17, 0.11, 0.07), (0.3, 0.2, 0.12), axis='X')
SIZES = {'stone': 0.5, 'core': 0.0625, 'plaster': 0.5, 'lacquer': 0.125, 'roofSurface': 0.25, 'soffit': 0.125, 'tile': 0.25, 'endTile': 0.125,
         'ridge': 0.125, 'mortar': 0.0625}
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, ao_distance=0.6, bevels={'stone': 0.015},
            views=(((-5.5, -6.5, 2.6), (0, 0, 1.3), 30), ((1.2, -2.4, 3.2), (0.2, 0, 2.3), 28)))
