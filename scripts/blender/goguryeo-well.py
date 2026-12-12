"""
A Goguryeo well (우물) with its sweep, after the well scene of Anak Tomb No. 3 (357).

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-well.py -- \
        static/models/stages/goguryeo-well.glb [--preview <png>] [--quick]

RECORD: the Anak No. 3 mural paints a well with a square curb of crossed timbers (井), a sweep (a long
pole balanced on a forked post, weighted at the tail) that lifts the bucket, a trough and jars beside it,
and women drawing water. Goguryeo wells dug up round Pyongyang are shafts lined with stone. Goguryeo
pots are flat-based, dark grey or yellow-brown, with band handles (띠고리 손잡이) and four-lugged jars.
READING: the paved apron of flat stones, the stone weight tied in a rope net, the measures.
INVENTION: the gourd dipper on the curb; exactly where the things stand.

Z is up. The shaft is at the origin, the ground at z = 0, the sweep's post to -X.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, lathe, part, make, link, noise, ramp, coord, mix_rgb, beam_between, stone_face, sweep  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(4)

R = 0.55          # the shaft's clear radius
DEPTH = 2.6

# ------------------------------------------------------------------ the apron: flat stones round the mouth
APR = 2.5
stone_face('stone', (-APR, -APR, 0.05), (1, 0, 0), (0, 0, 1), 2 * APR, 2 * APR, course=0.5, stone=(0.4, 0.85), up=(0, 1, 0),
           rng=rng, rough=0.012, chamfer=0.03, bulge=0.012, skew=0.05, joint=0.03,
           skip=lambda u, v, w, h: math.hypot(u - APR, v - APR) < R + 0.42 or math.hypot(u - APR, v - APR) > APR - 0.15 + 0.25 * math.sin(7 * math.atan2(v - APR, u - APR)))
# the earth the stones sit in
rows = []
for j in range(13):
    rows.append([(-3.2 + 6.4 * i / 12, -3.2 + 6.4 * j / 12, 0.0 + 0.02 * math.sin(i * 1.7 + j)) for i in range(13)])
bkit.grid_surface('earth', rows)

# ------------------------------------------------------------------ the shaft: a ring of stones going down, and the water
SEG = 12
for k in range(SEG):
    a0, a1 = 2 * math.pi * k / SEG, 2 * math.pi * (k + 1) / SEG
    p0 = Vector((math.cos(a0) * R, math.sin(a0) * R, -DEPTH))
    p1 = Vector((math.cos(a1) * R, math.sin(a1) * R, -DEPTH))
    am = (a0 + a1) / 2
    stone_face('stone', p0, p1 - p0, (-math.cos(am), -math.sin(am), 0), (p1 - p0).length, DEPTH + 0.12, course=0.24, stone=(0.5, 0.6),
               rng=rng, rough=0.01, chamfer=0.02, bulge=0.02, joint=0.014)
lathe('shaftback', [(R + 0.07, -DEPTH), (R + 0.07, 0.1)], 0, 0, 0, 24)
bkit.cyl('water', 0, 0, -DEPTH + 0.5, -DEPTH + 0.52, R + 0.06, R + 0.06, 24)
# the top ring of the shaft, seen between the curb timbers
for k in range(SEG):
    a = 2 * math.pi * (k + 0.5) / SEG
    vs = box('rim', math.cos(a) * (R + 0.2), math.sin(a) * (R + 0.2), 0.08, 0.42, 2 * math.pi * (R + 0.2) / SEG - 0.02, 0.16, rz=a)
    bkit.set_tone('rim', vs, rng=rng)

# ------------------------------------------------------------------ the curb: squared timbers crossed like 井, three high
CW = 0.74        # half the curb's clear side
BT = 0.2
for tier in range(3):
    for s in (-1, 1):
        z = 0.2 + tier * BT
        box('beamx', rng.uniform(-0.03, 0.03), s * CW, z, 2 * CW + 0.62, 0.19, BT - 0.006)
        box('beamy', s * CW, rng.uniform(-0.03, 0.03), z + BT / 2, 0.19, 2 * CW + 0.62, BT - 0.006)
TOP = 0.2 + 2 * BT + BT

# ------------------------------------------------------------------ the sweep: a forked post, the pole, the weight, the bucket
PX, PY = -2.35, 0.0
PIV = 3.0
beam_between('post', (PX - 0.06, PY, -0.5), (PX, PY, PIV - 0.5), 0.13, 0.1, 10)
for s in (-1, 1):
    beam_between('post', (PX, PY, PIV - 0.55), (PX + 0.02, PY + s * 0.2, PIV + 0.28), 0.075, 0.05, 8)
# the pole, heavy end down behind the post, light end over the well
tip = Vector((0.0, 0.0, 4.05))
piv = Vector((PX, PY, PIV + 0.02))
d = (tip - piv).normalized()
tail = piv - d * 1.9
beam_between('beamx', tail, tip, 0.075, 0.04, 10)
# the lashing at the fork
for q in range(4):
    c = piv + d * (q - 1.5) * 0.035
    ring = [c + Vector((0, math.cos(a) * 0.09, math.sin(a) * 0.09)) for a in [2 * math.pi * i / 10 for i in range(11)]]
    sweep('rope', ring, (1, 0, 0), [(math.cos(t) * 0.014, math.sin(t) * 0.014) for t in [2 * math.pi * i / 6 for i in range(7)]])
# the weight: a river stone in a rope net at the tail
w = tail + Vector((0, 0, -0.42))
lathe('weight', [(0.0, -0.2), (0.14, -0.17), (0.21, -0.06), (0.2, 0.06), (0.12, 0.17), (0.0, 0.2)], w.x, w.y, w.z, 12)
for a in range(4):
    an = math.pi * a / 4
    ring = [w + Vector((math.cos(an) * math.cos(t) * 0.215, math.sin(an) * math.cos(t) * 0.215, math.sin(t) * 0.215)) for t in [2 * math.pi * i / 14 for i in range(15)]]
    sweep('rope', ring, (math.cos(an + math.pi / 2), math.sin(an + math.pi / 2), 0), [(math.cos(t) * 0.011, math.sin(t) * 0.011) for t in [2 * math.pi * i / 5 for i in range(6)]])
beam_between('rope', tail + d * 0.1, w + Vector((0, 0, 0.2)), 0.012, 0.012, 6)
# the hanging rod and rope, then the bucket above the curb
BZ = TOP + 0.5
beam_between('beamx', tip - d * 0.06, (0.0, 0.0, BZ + 1.15), 0.022, 0.018, 8)
beam_between('rope', (0.0, 0.0, BZ + 1.2), (0.0, 0.0, BZ + 0.42), 0.011, 0.011, 6)
# a stave bucket bound with two withy hoops, a bow handle of rope
lathe('bucket', [(0.0, 0.0), (0.13, 0.0), (0.165, 0.3), (0.145, 0.3), (0.115, 0.03), (0.0, 0.03)], 0, 0, BZ, 14)
for z in (0.07, 0.23):
    lathe('rope', [(0.135 + z * 0.117, -0.012), (0.146 + z * 0.117, -0.012), (0.146 + z * 0.117, 0.012), (0.135 + z * 0.117, 0.012)], 0, 0, BZ + z, 14)
arc = [Vector((math.cos(t) * 0.15, 0, BZ + 0.29 + math.sin(t) * 0.14)) for t in [math.pi * i / 10 for i in range(11)]]
sweep('rope', arc, (0, 1, 0), [(math.cos(t) * 0.009, math.sin(t) * 0.009) for t in [2 * math.pi * i / 5 for i in range(6)]])

# ------------------------------------------------------------------ the trough, cut from one stone
TX, TY = 0.5, -1.75
box('trough', TX, TY, 0.09, 1.7, 0.6, 0.14)
for sy in (-1, 1):
    box('trough', TX, TY + sy * 0.25, 0.2, 1.7, 0.1, 0.36)
for sx in (-1, 1):
    box('trough', TX + sx * 0.79, TY, 0.2, 0.12, 0.42, 0.36)
p = part('water')
f = p.bm.faces.new([p.bm.verts.new(Vector(q)) for q in ((TX - 0.74, TY - 0.21, 0.3), (TX + 0.74, TY - 0.21, 0.3), (TX + 0.74, TY + 0.21, 0.3), (TX - 0.74, TY + 0.21, 0.3))])

# ------------------------------------------------------------------ the jars: flat-based, band-handled, one four-lugged
JAR = [(0.0, 0.0), (0.2, 0.0), (0.27, 0.06), (0.4, 0.3), (0.44, 0.48), (0.4, 0.66), (0.28, 0.8), (0.2, 0.86), (0.19, 0.92), (0.25, 0.99), (0.235, 1.0), (0.165, 0.92), (0.0, 0.92)]


def jar(x, y, s, lugs=0, bands=0):
    lathe('pot', [(r * s, h * s) for (r, h) in JAR], x, y, 0.03, 20)
    for k in range(lugs):
        a = math.pi / 4 + k * math.pi / 2
        vs = box('pot', x + math.cos(a) * 0.4 * s, y + math.sin(a) * 0.4 * s, 0.03 + 0.66 * s, 0.05 * s, 0.1 * s, 0.07 * s, rz=a)
    for k in range(bands):
        a = k * math.pi
        arc_ = [Vector((x + math.cos(a) * (0.42 + 0.07 * math.sin(t)) * s, y + math.sin(a) * (0.42 + 0.07 * math.sin(t)) * s, 0.03 + (0.4 + 0.2 * (1 - math.cos(t)) / 2) * s)) for t in [math.pi * i / 8 for i in range(9)]]
        sweep('pot', arc_, (-math.sin(a), math.cos(a), 0), [(-0.035 * s, -0.008 * s), (0.035 * s, -0.008 * s), (0.035 * s, 0.008 * s), (-0.035 * s, 0.008 * s), (-0.035 * s, -0.008 * s)], smooth=False)


jar(1.55, 1.05, 0.95, lugs=4)
jar(0.95, 1.6, 0.7, bands=2)
jar(1.9, 0.25, 0.55, bands=2)
# a gourd dipper left on the curb
lathe('gourd', [(0.0, 0.0), (0.07, 0.01), (0.115, 0.05), (0.125, 0.1), (0.118, 0.1), (0.105, 0.055), (0.06, 0.02), (0.0, 0.012)], CW, -0.3, TOP + 0.085, 14)

# ------------------------------------------------------------------ materials
M = {}
bkit.dressed_stone(M, 'stone', (0.33, 0.31, 0.27), grime=None, lichen=0.6)
bkit.dressed_stone(M, 'rim', (0.3, 0.285, 0.25), pieces=False, grime=None, lichen=0.4)
bkit.dressed_stone(M, 'trough', (0.36, 0.345, 0.31), pieces=False, grime=(-0.2, 0.5))
bkit.dressed_stone(M, 'weight', (0.3, 0.3, 0.29), pieces=False, grime=None, lichen=0)
bkit.flat(M, 'shaftback', (0.02, 0.02, 0.018))
nt, b = make(M, 'water', 0.06)
b.inputs['Base Color'].default_value = (0.015, 0.03, 0.03, 1)
bkit.timber(M, 'beamx', (0.16, 0.105, 0.065), (0.3, 0.21, 0.13), axis='X')
bkit.timber(M, 'beamy', (0.16, 0.105, 0.065), (0.3, 0.21, 0.13), axis='Y')
bkit.timber(M, 'post', (0.15, 0.1, 0.065), (0.27, 0.19, 0.12), axis='Z')
bkit.timber(M, 'bucket', (0.2, 0.13, 0.075), (0.36, 0.25, 0.15), axis='Z', grain_scale=2.0)
# straw rope
nt, b = make(M, 'rope', 0.95)
c = coord(nt)
tw = noise(nt, 60, 3, c)
link(nt, ramp(nt, tw, [(0.3, (0.3, 0.23, 0.12)), (0.7, (0.52, 0.42, 0.24))]), b.inputs['Base Color'])
bkit.bump(nt, b, tw, 0.8, 0.004)
# burnished grey-black pottery, a little ash and water scale
nt, b = make(M, 'pot', 0.5)
c = coord(nt)
col = ramp(nt, noise(nt, 3, 6, c), [(0.3, (0.07, 0.068, 0.066)), (0.7, (0.15, 0.14, 0.13))])
col = mix_rgb(nt, ramp(nt, noise(nt, 9, 6, c, 0.7), [(0.56, (0, 0, 0)), (0.75, (0.6, 0.6, 0.6))]), col, (0.3, 0.27, 0.22))
link(nt, col, b.inputs['Base Color'])
ringm = bkit.wave(nt, 26, 0.6, 2, c, direction='Z')
bkit.rough_map(nt, b, noise(nt, 12, 5, c), 0.38, 0.7)
bkit.bump(nt, b, ringm, 0.25, 0.003)
nt, b = make(M, 'gourd', 0.6)
link(nt, ramp(nt, noise(nt, 8, 4, coord(nt)), [(0.3, (0.5, 0.36, 0.16)), (0.7, (0.66, 0.52, 0.27))]), b.inputs['Base Color'])
# trodden wet earth
nt, b = make(M, 'earth', 0.95)
c = coord(nt)
wet = ramp(nt, noise(nt, 1.2, 4, c), [(0.4, (0, 0, 0)), (0.62, (1, 1, 1))])
link(nt, mix_rgb(nt, wet, ramp(nt, noise(nt, 6, 7, c), [(0.3, (0.2, 0.16, 0.11)), (0.7, (0.31, 0.26, 0.18))]), (0.1, 0.085, 0.06)), b.inputs['Base Color'])
bkit.rough_map(nt, b, wet, 0.97, 0.55)
bkit.bump(nt, b, noise(nt, 14, 7, c, 0.7), 0.6, 0.02)

VIEWS = (((4.6, -5.4, 2.9), (-0.6, 0, 1.3), 35), ((1.6, -2.4, 1.9), (0.1, 0, 0.5), 30), ((-5.5, 4.5, 3.4), (-0.6, 0, 1.5), 35))
bkit.finish(OUT, M, {'stone': 1, 'earth': 0.5, 'beamx': 0.5, 'beamy': 0.5, 'post': 0.25, 'pot': 0.5, 'rim': 0.25, 'trough': 0.25,
                     'bucket': 0.25, 'rope': 0.25, 'weight': 0.125, 'gourd': 0.125, 'water': 0.03125, 'shaftback': 0.03125},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.5, ground=-0.02,
            bevels={'beamx': 0.012, 'beamy': 0.012, 'trough': 0.03, 'rim': 0.02}, pbr=True)
