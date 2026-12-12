"""
The five-storey stone pagoda of Jeongnimsa (정림사지 오층석탑), in Baekje's last capital Sabi, stone by stone.

    ~/blender/blender -b --python scripts/blender/jeongnimsa-pagoda.py -- \
        static/models/sites/jeongnimsa-pagoda.glb [--preview <png>] [--quick]

RECORD (it stands in Buyeo; Encyclopedia of Korean Culture, 부여 정림사지 오층석탑): granite, 8.33 m, 149 stones.
Eight long ground stones. A low, narrow base of one tier: 16 face stones with a pillar at each corner and
one in the middle of each face, under a thick capstone of 8 pieces whose top slopes a little; the body
stands straight on it. The first storey is 12 stones: four corner pillars that swell (배흘림) and two long
panels a face. Storeys 2 and 3 are 4 stones, the 4th 2, the 5th 1, and each is far lower than the first.
Under every roof two courses stand in for timber brackets: a square one of 4 stones, then one of 8 with its
lower edge cut away. The roof stones are thin, wide and flat, of several slabs, their corners lifting a
little, with a hip ridge on each corner; a separate tall rest stone (굄대) on each roof carries the next
body. Of the finial only the near-conical dew basin (노반) is left. Yoneda Miyoji's survey reads the first
body as 7 Goguryeo feet wide (about 2.45 m) and the ground stones as 10.5 (about 3.7 m).
NOT SHOWN: the Tang inscription 大唐平百濟國碑銘 cut into the first storey in 660; this is the pagoda before
the fall.
READING: every width and height not named above (set by eye from photographs and scaled to 8.33 m), how the
roof slabs are divided, the weathering.
INVENTION: none.

Z is up, the origin on the ground at the centre; the faces look along the axes.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import sitekit as sk  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
random.seed(538)
G = 0.007


def pillared_body(name, z0, z1, half, pw, panels, recess=0.03, mid=False, swell=0.0, lean=0.012):
    """A body course: four corner pillars, `panels` slabs a face set back between them, and (for the base)
    a pillar in the middle of each face. The pillars swell by `swell` a third of the way up and the whole
    leans in by `lean` at the top."""
    h = z1 - z0
    for sx in (-1, 1):
        for sy in (-1, 1):
            secs = []
            for t in (0.0, 0.18, 0.36, 0.6, 0.8, 1.0):
                # outer corner leans in; the width swells then narrows
                out = half - lean * t
                w = pw * (1 + swell * math.sin(min(1.0, t / 0.36) * math.pi / 2) - (swell * 2.2) * (max(0.0, t - 0.36) / 0.64) ** 1.5)
                x0, x1 = sorted((sx * out, sx * (out - w)))
                y0, y1 = sorted((sy * out, sy * (out - w)))
                secs.append((z0 + h * t, x0, x1, y0, y1))
            sk.loft(name, secs)
    span = 2 * (half - pw * 0.55) - G
    for s in range(4):
        rz = s * math.pi / 2
        pieces = panels
        if mid:
            # centre pillar, a little proud of the panels
            c, sn = math.cos(rz), math.sin(rz)
            d = half - 0.006 - 0.2
            sk.block(name, sn * d, -c * d, (z0 + z1) / 2, pw * 0.86, 0.4, h - 0.004, rz=rz)
        for k in range(pieces):
            w = span / pieces
            u = -span / 2 + w * (k + 0.5)
            d = half - recess - 0.16 - lean * 0.5
            c, sn = math.cos(rz), math.sin(rz)
            sk.block(name, c * u + sn * d, sn * u - c * d, (z0 + z1) / 2, w - G, 0.32, h - 0.004, rz=rz)


def roof(name, z, half, inner, eave, rise, lift, parts=3):
    """A thin wide roof stone in slabs: flat underside, a top that rises gently from the eave to the rest
    stone, corners lifting at the tips; then the four hip ridges."""
    def lf(x, y):
        c = (abs(x) / half) * (abs(y) / half)
        return lift * c ** 4

    def zb(x, y):
        return z + lf(x, y)

    def zt(x, y):
        d = half - max(abs(x), abs(y))
        u = max(0.0, min(1.0, d / (half - inner)))
        return z + eave + rise * (u ** 0.85) + lf(x, y) * 1.15

    if parts == 3:
        cuts = [-half, -half * 0.36, half * 0.36, half]
    elif parts == 2:
        cuts = [-half, 0.0, half]
    else:
        cuts = [-half, half]
    n = len(cuts) - 1
    for i in range(n):
        for j in range(n):
            x0, x1 = cuts[i] + G / 2, cuts[i + 1] - G / 2
            y0, y1 = cuts[j] + G / 2, cuts[j + 1] - G / 2
            res = 6 if n > 1 else 12
            sk.slab(name, x0, x1, y0, y1, zt, zb, res, res)
    # hip ridges (우동): a low rib down each diagonal
    for sx in (-1, 1):
        for sy in (-1, 1):
            pts = []
            for k in range(9):
                t = k / 8
                d = inner + (half - 0.09 - inner) * t
                pts.append((sx * d, sy * d, zt(sx * d, sy * d) - 0.014))
            bkit.sweep(name + 'Rib', pts, (sx * -1.0, sy * 1.0, 0), [(-0.045, 0), (-0.025, 0.028), (0.025, 0.028), (0.045, 0)], smooth=False, caps=True)
    return z + eave + rise


# ------------------------------------------------------------------ ground stones and the base
z = 0.0
sk.ring_course('base', [(1.94, -0.2), (1.94, 0.17)], 1.2, per_side=[0.55, 0.45])
z = 0.17
BASE_H = 0.62
pillared_body('base', z + 0.002, z + BASE_H, 1.74, 0.3, 2, recess=0.035, mid=True, lean=0.0)
z += BASE_H
# the capstone: thick, its lower edge cut under a little, its top sloping to shed water
sk.ring_course('base', [(1.86, z + 0.004), (1.90, z + 0.06), (1.90, z + 0.2), (1.5, z + 0.25)], 1.0, per_side=[0.42, 0.58])
sk.block('base', 0, 0, z + 0.12, 2.0, 2.0, 0.26)
z += 0.25
Z_BASE = z

# ------------------------------------------------------------------ five storeys
BODY_W = [2.45, 2.12, 1.88, 1.64, 1.40]
BODY_H = [1.60, 0.60, 0.53, 0.47, 0.42]
ROOF_W = [3.90, 3.50, 3.12, 2.74, 2.38]
PANELS = [2, 1, 1, 1, 1]
# heights above the base are scaled so that the top of the dew basin stands at 8.33 m
raw = 0.0
for i in range(5):
    k = 0.94 ** i
    raw += BODY_H[i] + (0.13 + 0.2 + 0.36) * k + (0.2 * k if i < 4 else 0.0)
raw += 0.44
F = (8.33 - Z_BASE) / raw
for i in range(5):
    k = 0.94 ** i * F
    hw = BODY_W[i] / 2
    h = BODY_H[i] * F
    pw = 0.36 if i == 0 else 0.30 + 0.01 * i
    pillared_body('body', z + 0.002, z + h, hw, pw * (BODY_W[i] / 2.45) ** 0.5, PANELS[i], recess=0.035 if i == 0 else 0.025,
                  swell=0.035 if i == 0 else 0.0, lean=0.014 if i == 0 else 0.004)
    sk.block('core', 0, 0, z + h / 2, BODY_W[i] - 0.5, BODY_W[i] - 0.5, h)
    z += h
    # the square support course (4 stones), then the one with its lower edge cut away (8 stones)
    a = hw + 0.13
    sk.ring_course('roof', [(a, z + 0.003), (a, z + 0.13 * k)], hw - 0.3, per_side=1)
    z += 0.13 * k
    b0, b1 = hw + 0.2, hw + 0.2 + 0.2 * k * 1.05
    sk.ring_course('roof', [(b0, z + 0.003), (b1, z + 0.14 * k), (b1, z + 0.2 * k)], hw - 0.3, per_side=[0.46, 0.54] if i < 3 else 1)
    z += 0.2 * k
    nxt = BODY_W[i + 1] / 2 if i < 4 else 0.42
    top = roof('roof', z + 0.003, ROOF_W[i] / 2, nxt + 0.2, 0.15 * k, 0.21 * k, 0.07 * (1 - 0.08 * i), parts=3 if i < 3 else 2)
    z += 0.36 * k
    if i < 4:
        # the rest stone under the next body
        sk.ring_course('body', [(nxt + 0.14, z - 0.01), (nxt + 0.12, z + 0.2 * k)], nxt - 0.3, per_side=1 if i > 1 else 2)
        z += 0.2 * k
# the dew basin: a near-cone with the mast hole through it
h = 0.44 * F
sk.loft('body', [(z - 0.01, -0.4, 0.4, -0.4, 0.4), (z + h * 0.25, -0.38, 0.38, -0.38, 0.38), (z + h * 0.8, -0.24, 0.24, -0.24, 0.24), (z + h, -0.2, 0.2, -0.2, 0.2)])
bkit.cyl('core', 0, 0, z + h - 0.02, z + h + 0.004, 0.07, 0.07, 10)
z += h
print('[jeongnimsa] height', round(z, 3))

sk.chamfer('base', 0.014)
sk.chamfer('body', 0.012)
sk.chamfer('roof', 0.010)
sk.cull_hidden(0.02, skip=('core', 'roof', 'roofRib'))
print('[jeongnimsa] triangles', sk.tris())

# ------------------------------------------------------------------ materials
M = {}
# Buyeo granite as it stands: warm grey, black streaks under every roof's eave, grey-green and pale lichen
PALE = (0.55, 0.55, 0.5)
sk.granite(M, 'base', base=(0.40, 0.365, 0.31), grime=(-0.1, 0.9), lichen=0.6, streaks=0.3, lichen_pale=PALE)
sk.granite(M, 'body', base=(0.45, 0.41, 0.345), grime=None, lichen=0.4, streaks=0.6, lichen_pale=PALE)
sk.granite(M, 'roof', base=(0.42, 0.385, 0.33), grime=None, lichen=0.65, streaks=0.35, lichen_pale=PALE)
sk.granite(M, 'roofRib', base=(0.42, 0.385, 0.33), grime=None, lichen=0.5, streaks=0.0, edge=0.0, vary=0.0)
sk.flat(M, 'core', (0.05, 0.045, 0.04), 1.0)

VIEWS = (((7.0, -13.0, 2.6), (0, 0, 4.3), 35), ((3.2, -5.2, 1.7), (0, 0, 2.7), 35), ((4.6, -6.0, 9.0), (0, 0, 5.6), 40))
sk.finish(OUT, M, {'base': 0.5, 'body': 1, 'roof': 1, 'roofRib': 0.125, 'core': 0.0625}, tex=TEX, preview=PREVIEW, quick=QUICK,
            views=VIEWS, ao_distance=0.5, ground=0.0, pbr=('base', 'body', 'roof'))
