"""
Grain money and its measures: a straw sack of barnyard millet with a Haman-type cargo tag tied to its
neck, and the wooden measures it was counted in, the seok (석, 石) and the du (말, 斗), with the
strickle that levels them.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/grain-measures.py -- \
        static/models/props/grain-measures.glb [--preview <png>] [--quick] [--size 1024]

RECORD: grain is tax, salary and loan: Book of Sui 81 (Goguryeo, five seok a household a year);
Goguryeo's spring loans of 194 (Samguk Sagi). The Haman Seongsan tags (6th century) were tied to
sacks of grain sent to the fort; many end in 稗石, one seok of barnyard millet. Han and Tang count
10 sheng to the dou and 10 dou to the shi (唐六典 3); the Han dou is about 2 litres. A Baekje square
wooden box from Ssangbuk-ri, Buyeo, about 29.5 cm a side, served as both ruler and measure
(Buyeo National Museum, the 2003 weights and measures exhibition).
READING: the seok box as a square wooden measure of ten du (about 20 litres, the Han scale; Tang's
large dou was three times that), the du box a tenth of it; their plank construction; the sack as a
straw bag (섬) holding about one seok; the heaped grain.
INVENTION: the words on the tag (after the tags' formula of place, village, name, grain, measure).

Z is up; the sack stands at the back left, the seok box at the front right with the du box and the
strickle beside it. The front faces -Y (glTF +Z). The origin is on the floor at the group's middle.
"""
import math
import os
import random
import sys
import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import relic_kit as rk  # noqa: E402
import propkit as pk  # noqa: E402
from bkit import make, coord, noise, ramp, link, mix_rgb, rough_map, bump, scaled  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
pk.setup()
rnd = random.Random(194)


def box_measure(cx, cy, inner, depth, plank, yaw=0.0):
    """An open square box of planks: four sides lapped at the corners, a floor, grain heaped inside."""
    M = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(yaw, 4, 'Z')
    o = inner / 2 + plank / 2
    H = depth + plank
    for (x, y, sx, sy) in ((0, -o, inner + plank * 2, plank), (0, o, inner + plank * 2, plank), (-o, 0, plank, inner), (o, 0, plank, inner)):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0, matrix=M @ Matrix.Translation((x, y, H / 2)) @ Matrix.Diagonal((sx, sy, H, 1)))
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=plank * 0.12, segments=1, affect='EDGES')
        pk.merge('wood', bm)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=M @ Matrix.Translation((0, 0, plank / 2)) @ Matrix.Diagonal((inner, inner, plank, 1)))
    pk.merge('wood', bm)
    # the grain, struck level with the rim, a little heap left in the middle
    bm = bmesh.new()
    n = 10
    vs = []
    for i in range(n + 1):
        row = []
        for j in range(n + 1):
            u, v = i / n * 2 - 1, j / n * 2 - 1
            h = H - 0.003 + 0.03 * max(0, 1 - (u * u + v * v) * 0.8) ** 1.3 * inner / 0.3 + rnd.uniform(-0.0008, 0.0008)
            row.append(bm.verts.new(M @ Vector((u * inner / 2, v * inner / 2, h))))
        vs.append(row)
    for i in range(n):
        for j in range(n):
            bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1])).smooth = True
    pk.merge('grain', bm, smooth=True)
    return H


# the seok: ten du, about 20 litres
H1 = box_measure(0.13, -0.09, 0.29, 0.24, 0.018, yaw=0.12)
# the du: about 2 litres
H2 = box_measure(-0.12, -0.2, 0.135, 0.11, 0.012, yaw=-0.3)
# the strickle, a round stick laid across the seok box
bkit.beam_between('wood', (0.13 - 0.2, -0.09 - 0.03, H1 + 0.012), (0.13 + 0.2, -0.09 + 0.07, H1 + 0.012), 0.011, seg=10)

# the straw sack: a fat cylinder of woven straw, the neck gathered and tied, the tag on it
sx, sy = -0.14, 0.17
prof = [(0.0, 0.0), (0.17, 0.0), (0.205, 0.03), (0.22, 0.12), (0.215, 0.3), (0.2, 0.44), (0.16, 0.52), (0.09, 0.56), (0.05, 0.575),
        (0.06, 0.6), (0.085, 0.64), (0.1, 0.68), (0.085, 0.7), (0.05, 0.69), (0.0, 0.68)]
bm = bmesh.new()
seg = 28
rings = []
for (r, z) in prof:
    ring = []
    for k in range(seg):
        a = 2 * math.pi * k / seg
        # lumps where the grain presses out the straw
        rr = r * (1 + 0.04 * math.sin(a * 3 + z * 20) + 0.03 * math.sin(a * 5 - z * 9)) if 0.02 < z < 0.55 else r
        ring.append(bm.verts.new((sx + rr * math.cos(a), sy + rr * math.sin(a) * 0.92, z)))
    rings.append(ring)
for j in range(len(rings) - 1):
    for k in range(seg):
        k2 = (k + 1) % seg
        bm.faces.new((rings[j][k], rings[j][k2], rings[j + 1][k2], rings[j + 1][k])).smooth = True
bm.faces.new(list(reversed(rings[0])))
bm.faces.new(rings[-1])
pk.merge('straw', bm, smooth=True)
# the rope round the neck, two turns, and a band round the belly
for zt, R in ((0.575, 0.056), (0.583, 0.058)):
    rk.tube('rope', [Vector((sx + R * math.cos(2 * math.pi * k / 20), sy + R * math.sin(2 * math.pi * k / 20) * 0.92, zt + 0.002 * math.sin(k))) for k in range(21)], 0.006, seg=6)
for zt, R in ((0.2, 0.222), (0.4, 0.212)):
    rk.tube('rope', [Vector((sx + R * math.cos(2 * math.pi * k / 36), sy + R * math.sin(2 * math.pi * k / 36) * 0.92, zt + 0.003 * math.sin(k * 0.7))) for k in range(37)], 0.005, seg=6)
# the cargo tag on a string from the neck, lying against the sack's shoulder and following its bulge:
# 16 x 2.3 x 0.6 cm of pine, notched near its top, its inked face out
a = -1.9


def on_sack(R, z):
    """A point R from the sack's axis at angle a, height z (the sack is squashed 0.92 in y)."""
    return Vector((sx + R * math.cos(a), sy + R * math.sin(a) * 0.92, z))


top, bot = on_sack(0.207, 0.5), on_sack(0.257, 0.345)
rk.tube('rope', [on_sack(0.062, 0.575), on_sack(0.15, 0.56), on_sack(0.19, 0.53), top], 0.0018, seg=5)
ty_ = (top - bot).normalized()                       # the tag's length, pointing up to its head
tx_ = Vector((-math.sin(a), math.cos(a) * 0.92, 0.0)).normalized()
tz_ = tx_.cross(ty_).normalized()                    # out of the sack
if tz_.dot(on_sack(1.0, 0.0) - on_sack(0.0, 0.0)) < 0:
    tx_, tz_ = -tx_, -tz_
MT = Matrix((tuple(tx_) + (0,), tuple(ty_) + (0,), tuple(tz_) + (0,), (0, 0, 0, 1))).transposed()
MT.translation = top
L, Wd, Tk = 0.16, 0.023, 0.006
tag = [(-Wd / 2, 0), (-Wd / 2, -0.012), (-Wd / 2 + 0.004, -0.017), (-Wd / 2, -0.022), (-Wd / 2, -L + 0.012), (0, -L), (Wd / 2, -L + 0.012),
       (Wd / 2, -0.022), (Wd / 2 - 0.004, -0.017), (Wd / 2, -0.012), (Wd / 2, 0)]
rk.plate('tagwood', tag, Tk, MT @ Matrix.Translation((0, 0, -Tk / 2)))
pk.text_mesh('ink', '古阤伊骨利村稗石', 0.0135, MT @ Matrix.Translation((0, -0.032, Tk / 2)), depth=0.00012, spacing=1.0)

M = {}
pk.fibre(M, 'straw', (0.22, 0.16, 0.07), (0.46, 0.36, 0.17), axis='Z', scale=3, rough=0.95, weave=140)
pk.fibre(M, 'rope', (0.18, 0.13, 0.06), (0.34, 0.26, 0.13), axis='X', scale=8)
bkit.timber(M, 'wood', lo=(0.11, 0.065, 0.032), hi=(0.21, 0.13, 0.065), axis='Z', grain_scale=6, wear=0.003)
bkit.timber(M, 'tagwood', lo=(0.3, 0.22, 0.13), hi=(0.46, 0.35, 0.22), axis='Y', grain_scale=12, wear=0.002)
# barnyard millet: tiny round grains, buff to pale brown
nt, b = make(M, 'grain', 0.8)
c = coord(nt)
g = bkit.voronoi(nt, 900, c, 'F1', 'Distance')
col = ramp(nt, noise(nt, 600, 3, c), [(0.3, (0.34, 0.22, 0.05)), (0.7, (0.55, 0.38, 0.1))])
col = mix_rgb(nt, ramp(nt, g, [(0.0, (0, 0, 0)), (0.45, (0, 0, 0)), (0.6, (0.7, 0.7, 0.7))]), col, (0.25, 0.2, 0.12))
link(nt, col, b.inputs['Base Color'])
bump(nt, b, ramp(nt, g, [(0.0, (1, 1, 1)), (0.55, (0, 0, 0))]), 0.8, 0.0012)
pk.ink(M, 'ink')

VIEWS = (((1.1, -1.8, 1.15), (0.0, 0.0, 0.3), 50), ((0.0, -2.0, 0.5), (0.0, 0.0, 0.33), 50), ((-0.05, -0.45, 0.75), (-0.08, 0.0, 0.42), 50))
objs = bkit.finish(OUT, M, {'straw': 0.5, 'rope': 0.125, 'wood': 0.5, 'tagwood': 0.125, 'grain': 0.25, 'ink': 0.0625}, tex=TEX, preview=PREVIEW,
                   quick=QUICK, views=VIEWS, ao_distance=0.03, ground=0.0, pbr=('straw', 'wood', 'grain'), pbr_scale=0.5)
print('[grain] triangles', rk.tri_count(objs), {o.name: rk.tri_count([o]) for o in objs})
