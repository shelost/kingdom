"""
Iron farm tools of the Three Kingdoms laid on a straw mat: a spade with its U-shaped iron edge, a plough
share, a hoe, a three-pronged rake and a sickle.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/farm-tools.py -- \
        static/models/props/farm-tools.glb [--preview <png>] [--quick]

RECORD: iron tools are dug from Gaya, Silla and Goguryeo graves and forts: U-shaped iron edges (U자형 쇠날)
that shod the end of a wooden spade or hoe, V-shaped plough shares (보습) and share-guards, iron hoes,
three-pronged rakes (쇠스랑) and flat-bladed sickles (쇠낫) whose tang is bent to be hafted. The iron
went on only where the earth wears the tool; the rest is wood. The Samguk Sagi has Silla's King Jijeung
order ox-ploughing in 502 (始用牛耕).
READING: the hafts and their lengths (they do not survive); the wooden blades the U-edges shod; how the
pieces lie.
INVENTION: the straw mat.

Z is up; the ground at z = 0. The tools lie along X on the mat.
"""
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, cyl, beam_between, extrude_profile  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

# the mat
box('mat', 0, 0, 0.005, 1.5, 0.95, 0.01)


Z = 0.01
# --- the spade: a long wooden blade shod with a U-shaped iron edge, and its haft
S = Vector((-0.05, -0.32, Z))
box('wood', S.x - 0.25, S.y, Z + 0.012, 0.36, 0.15, 0.024)                 # the wooden blade
beam_between('wood', (S.x - 0.42, S.y, Z + 0.02), (S.x - 1.0 + 0.3, S.y + 0.02, Z + 0.03), 0.018, 0.016, 8)   # haft
# the U-edge: a thick U wrapping the blade's end
u = []
for i in range(17):
    a = math.pi * i / 16
    u.append((S.x - 0.04 + 0.05 * math.sin(a), S.y + 0.085 * math.cos(a)))
inner = [(x - 0.02 * math.sin(math.pi * i / 16), y * 0 + S.y + (y - S.y) * 0.8) for i, (x, y) in enumerate(u)]
p = bkit.part('iron')
bm = p.bm
ring = []
for (x, y), (xi, yi) in zip(u, inner):
    ring.append([bm.verts.new(q) for q in ((xi, yi, Z + 0.002), (x, y, Z + 0.008), (xi, yi, Z + 0.022), (xi - 0.03, yi, Z + 0.024), (xi - 0.03, yi, Z + 0.0))])
for i in range(16):
    for k in range(5):
        k2 = (k + 1) % 5
        bm.faces.new((ring[i][k], ring[i + 1][k], ring[i + 1][k2], ring[i][k2]))
bm.faces.new(ring[0])
bm.faces.new(list(reversed(ring[-1])))

# --- the plough share: a V-shaped iron point with a socket behind
P = (0.42, -0.28)
pts = [(0.0, 0.0), (0.2, 0.09), (0.21, 0.07), (0.17, 0.0), (0.21, -0.07), (0.2, -0.09)]
p = bkit.part('iron')
bm = p.bm
for zz, sc in ((Z + 0.002, 1.0),):
    top = [bm.verts.new((P[0] + x, P[1] + y, Z + 0.016 + 0.012 * (x / 0.2))) for (x, y) in pts]
    bot = [bm.verts.new((P[0] + x, P[1] + y, Z + 0.002)) for (x, y) in pts]
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((bot[i], bot[j], top[j], top[i]))

# --- the hoe: a broad iron blade on a socket, a haft at a sharp angle
H = Vector((0.15, 0.05, Z))
box('iron', H.x, H.y, Z + 0.006, 0.12, 0.17, 0.008, rz=0.25)
cyl('iron', H.x + 0.08, H.y + 0.02, Z + 0.004, Z + 0.05, 0.022, 0.018, seg=12)
beam_between('wood', (H.x + 0.08, H.y + 0.02, Z + 0.04), (H.x + 0.95 - 0.35, H.y + 0.18, Z + 0.03), 0.017, 0.015, 8)

# --- the three-pronged rake: three iron tines off a crossbar, a socket for the haft
K = Vector((-0.45, -0.06, Z))
for t in (-1, 0, 1):
    hk.tube('iron', [(K.x, K.y + t * 0.05, Z + 0.008), (K.x - 0.12, K.y + t * 0.055, Z + 0.008), (K.x - 0.2, K.y + t * 0.06, Z + 0.014)], 0.006, 6)
box('iron', K.x + 0.005, K.y, Z + 0.01, 0.025, 0.13, 0.014)
cyl('iron', K.x + 0.03, K.y, Z + 0.002, Z + 0.035, 0.018, 0.015, seg=10)
beam_between('wood', (K.x + 0.03, K.y, Z + 0.03), (K.x + 0.72, K.y - 0.03, Z + 0.025), 0.016, 0.014, 8)

# --- the sickle: a flat curved blade with its tang bent round into a wooden grip
C = Vector((0.12, 0.33, Z))
blade = []
for i in range(13):
    t = i / 12
    blade.append((C.x - 0.02 - 0.27 * t, C.y + 0.1 * math.sin(t * 1.5)))
outer = blade
inner = [(x + 0.0, y - 0.045 * (1 - 0.85 * (i / 12))) for i, (x, y) in enumerate(blade)]
p = bkit.part('iron')
bm = p.bm
loop = outer + list(reversed(inner))
top = [bm.verts.new((x, y, Z + 0.007)) for (x, y) in loop]
bot = [bm.verts.new((x, y, Z + 0.002)) for (x, y) in loop]
bm.faces.new(top)
bm.faces.new(list(reversed(bot)))
for i in range(len(loop)):
    j = (i + 1) % len(loop)
    bm.faces.new((bot[i], bot[j], top[j], top[i]))
beam_between('wood', (C.x - 0.02, C.y - 0.01, Z + 0.016), (C.x + 0.28, C.y - 0.04, Z + 0.016), 0.016, 0.015, 8)
import bmesh  # noqa: E402
for nm in ('iron', 'wood'):
    bmesh.ops.recalc_face_normals(bkit.part(nm).bm, faces=bkit.part(nm).bm.faces[:])

M = {}
bkit.iron(M, 'iron', rust=0.7)
bkit.timber(M, 'wood', lo=(0.2, 0.13, 0.075), hi=(0.36, 0.26, 0.15), axis='X', wear=0.004)
hk.straw(M, 'mat', lo=(0.24, 0.19, 0.1), hi=(0.4, 0.33, 0.18))

VIEWS = (((0.2, -1.4, 1.2), (0.0, 0, 0.0), 40), ((-0.6, -0.8, 0.45), (-0.25, -0.2, 0.0), 40), ((0.6, 0.0, 0.7), (0.2, 0.15, 0.0), 40))
bkit.finish(OUT, M, {'iron': 0.75, 'wood': 0.5, 'mat': 0.25}, tex=1024, preview=PREVIEW, quick=QUICK, views=VIEWS,
            ao_distance=0.05, ground=0.0, bevels={'wood': 0.003})
