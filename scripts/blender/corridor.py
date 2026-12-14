"""
One bay of a palace gallery (회랑): a stone platform, two rows of columns, beams and a tiled gable roof, as a
3.6 m module that tiles end to end; and the plaster wall and bar-window panels that close one side of it.
The stage's corridor() (src/lib/stage/build/kit.ts) lays them along every gallery and cloister, fitted to
each run's bay, width and height.

    ~/blender/blender -b --python scripts/blender/corridor.py -- static/models/scenes/corridor-bay.glb \
        [--part bay|wall|window] [--preview <png>] [--quick] [--size 1024]

Frame: X along the gallery (-1.8..1.8), Z up, origin on the ground under the middle. Made at the stage's
defaults: 5.2 m between the column rows, columns 3.3 m on a 0.45 m platform, eaves 1.15 m out. The wall
panels stand on the column row at -Y (the stage's +z side); the stage turns them for the other side.

RECORD: galleries on stone platforms with round foundation stones enclose the courts at Hwangnyongsa, Donggung
and the Gwanbuk-ri palace site (their column pads survive in rows). READING: red columns, a tie beam and block
brackets, a two-slope tiled roof, plastered wall panels with bar windows. INVENTION: sizes above the pads, colours.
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
ARGV = sys.argv[sys.argv.index('--') + 1:]
PART = ARGV[ARGV.index('--part') + 1] if '--part' in ARGV else 'bay'
bkit.reset()
rnd = random.Random(4)
random.seed(4)
L, WID, COLH, BASE, OVER = 3.6, 5.2, 3.3, 0.45, 1.15
HW = WID / 2
R = 0.19
CT = BASE + 0.18 + COLH        # column tops (the kit's column stands on a 0.18 m foundation stone)
Y0 = BASE + COLH + 0.52        # the code's wall plate, where its roof begins

if PART in ('wall', 'window'):
    hk.face_fill(PART, -L / 2, L / 2, -HW, 'x', BASE, CT, rnd)
    M = hk.materials('silla')
    SIZES = {'stone': 0.25, 'lacquer': 0.25, 'plaster': 0.5, 'lattice': 0.25}
    views = (((-4, -8, 2.6), (0, -HW, 2.0), 30),)
else:
    box('core', 0, 0, -0.25, L, WID + 1.0, 0.5)
    hk.platform_frame(L / 2, HW + 0.55, 0.0, BASE)
    hk.paving(L / 2, HW + 0.55, BASE, rnd)
    for x in (-L / 2, L / 2):
        for sy in (-1, 1):
            hk.column(x, sy * HW, BASE, COLH, R)
            box('paint', x, sy * HW, CT + 0.09, 0.44, 0.44, 0.18)
            box('paint', x, sy * HW, CT + 0.25, 0.3, 0.72, 0.14)
        box('lacquer', x, 0, CT - 0.2, 0.2, WID + 0.3, 0.3)                      # tie beam
        box('lacquer', x, 0, CT + 0.6, 0.16, WID * 0.5, 0.2)                     # collar beam under the ridge
        for sy in (-1, 1):
            bkit.square_between('lacquer', (x, sy * HW * 0.5, CT + 0.6), (x, sy * 0.1, Y0 + WID * 0.38 - 0.5), 0.14, 0.16)
    for sy in (-1, 1):
        box('lacquer', 0, sy * HW, CT - 0.16, L, 0.22, 0.3)                      # lintel
        box('paint', 0, sy * HW, CT + 0.4, L, 0.26, 0.16)                        # wall plate
    box('lacquer', 0, 0, Y0 + WID * 0.38 - 0.42, L, 0.22, 0.26)                  # ridge purlin
    # the roof: two slopes with a little sag, tile rows, end tiles, rafters, a ridge
    EW, RZ = HW + OVER, Y0 + WID * 0.38
    half = [(math.cos(math.pi * q / 3) * 0.085, math.sin(math.pi * q / 3) * 0.08) for q in range(4)]

    def slope(sy, t, lift=0.0):
        d = EW * (1 - t)
        return Vector((0, sy * d, Y0 - 0.25 + (RZ - Y0 + 0.25) * t ** 1.18 + lift))

    for sy in (-1, 1):
        ts = [0, 0.3, 0.65, 1]
        rows = [[(-L / 2, slope(sy, t).y, slope(sy, t).z), (L / 2, slope(sy, t).y, slope(sy, t).z)] for t in ts]
        grid_surface('roofSurface', rows if sy < 0 else [list(reversed(r)) for r in rows], smooth=False)
        under = [[(L / 2, sy * EW, slope(sy, 0).z - 0.16), (-L / 2, sy * EW, slope(sy, 0).z - 0.16)],
                 [(L / 2, sy * 0.2, RZ - 0.3), (-L / 2, sy * 0.2, RZ - 0.3)]]
        grid_surface('soffit', under if sy < 0 else [list(reversed(r)) for r in under], smooth=False)
        n = 10
        for i in range(n):
            x = -L / 2 + (i + 0.5) * L / n
            pts = [Vector((x, slope(sy, t).y, slope(sy, t).z + 0.02)) for t in ts]
            sweep('tile', pts, (1, 0, 0), half)
            beam_between('endTile', pts[0] + Vector((0, sy * 0.01, 0.03)), pts[0] + Vector((0, sy * 0.07, 0.03)), 0.085, 0.08, 8)
        n = 6
        for i in range(n):
            x = -L / 2 + (i + 0.5) * L / n
            beam_between('rafter', (x, sy * (HW - 0.4), slope(sy, 1 - (HW - 0.4) / EW).z - 0.2), (x, sy * (EW - 0.1), slope(sy, 0).z - 0.12), 0.07, 0.065, 6)
        low = [[(-L / 2, sy * EW, slope(sy, 0).z - 0.2), (L / 2, sy * EW, slope(sy, 0).z - 0.2)], [(-L / 2, sy * EW, slope(sy, 0).z + 0.02), (L / 2, sy * EW, slope(sy, 0).z + 0.02)]]
        grid_surface('rafter', low if sy < 0 else [list(reversed(r)) for r in low], smooth=False)
    box('ridge', 0, 0, RZ + 0.04, L, 0.44, 0.34)
    box('mortar', 0, 0, RZ + 0.235, L, 0.47, 0.05)
    M = hk.materials('silla')
    SIZES = {'stone': 0.25, 'stone2': 0.25, 'paving': 0.25, 'core': 0.0625, 'lacquer': 0.5, 'paint': 0.125, 'roofSurface': 0.25, 'soffit': 0.25,
             'tile': 0.25, 'endTile': 0.125, 'rafter': 0.25, 'ridge': 0.125, 'mortar': 0.0625}
    views = (((-7.5, -10, 4.2), (0, 0, 2.6), 30), ((-5.2, -1.2, 1.9), (0, 0.4, 2.9), 26))
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, ao_distance=0.9, bevels={} if PART == 'bay' else {'stone': 0.02, 'lacquer': 0.01}, views=views)
