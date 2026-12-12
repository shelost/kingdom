"""
A backstrap loom (허리틀) set up with cloth half woven, a spindle with its clay whorl, and a dish of whorls.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/loom.py -- \
        static/models/props/loom.glb [--preview <png>] [--quick]

RECORD: spindle whorls (가락바퀴) of fired clay and stone are among the commonest finds of every Three Kingdoms
village; the records say the Samhan grew hemp and silk (Records of the Three Kingdoms 30: they know
sericulture and make cloth of silk and hemp), and Silla's queens set the women of the capital to spinning
contests (the gabae of Samguk Sagi 1, under King Yuri).
READING: the loom itself. No loom of the period survives; the backstrap loom, the weaver's body keeping
the warp taut by a strap round her back, is the oldest kind and is read here after the loom parts of later
Korean and Japanese finds. Its warp beam lashed to two stakes, the shed rod, the heddle rod with its leashes,
the sword beater and the breast beam, follow that type. The whorls' shapes (a truncated cone, a disc, a
drum) are the kinds dug.
INVENTION: the hemp's colour; the cloth's length.

Z is up; the floor at z = 0. The warp runs along X: the stakes at -X, the breast beam and strap at +X,
where the weaver would sit.
"""
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import housekit as hk  # noqa: E402
from bkit import box, cyl, beam_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

WX, WZ = -0.75, 0.42          # warp beam
BX, BZ = 0.45, 0.32           # breast beam
HW = 0.18                     # half the warp's width
N = 44                        # warp threads
CLOTH = 0.28                  # woven length at the breast beam

# the stakes and the warp beam lashed to them
for sy in (-1, 1):
    beam_between('wood', (WX - 0.05, sy * (HW + 0.07), -0.05), (WX - 0.06, sy * (HW + 0.07), WZ + 0.12), 0.028, 0.024, 8)
beam_between('wood', (WX, -(HW + 0.11), WZ), (WX, HW + 0.11, WZ), 0.018, 0.018, 10)
# the breast beam and the strap that goes round the weaver's back, lying open on the floor
beam_between('wood', (BX, -(HW + 0.06), BZ), (BX, HW + 0.06, BZ), 0.018, 0.018, 10)
strap = []
for i in range(25):
    t = i / 24
    a = math.pi * t
    z = 0.012 if 0.15 < t < 0.85 else BZ * (1 - min(t, 1 - t) / 0.15) + 0.012 * min(t, 1 - t) / 0.15
    strap.append(Vector((BX + 0.02 + 0.34 * math.sin(a), -(HW + 0.05) * math.cos(a), z)))


def across(i):
    t = (strap[min(i + 1, 24)] - strap[max(i - 1, 0)])
    return Vector((-t.y, t.x, 0)).normalized()


bkit.sweep('strap', strap, across, [(-0.025, -0.003), (0.025, -0.003), (0.025, 0.003), (-0.025, 0.003), (-0.025, -0.003)], caps=True)


def at(t):
    """A point on the warp's plane: t from 0 at the warp beam to 1 at the breast beam (it sags a little)."""
    x = WX + (BX - WX) * t
    z = WZ + (BZ - WZ) * t - 0.03 * math.sin(math.pi * t)
    return x, z


# the warp threads, from the warp beam to where the cloth begins
tc = 1 - CLOTH / (BX - WX)
for k in range(N):
    y = -HW + 2 * HW * k / (N - 1)
    pts = []
    for i in range(7):
        t = tc * i / 6
        x, z = at(t)
        # the shed: odd threads lifted by the heddle in the middle stretch
        lift = 0.025 * math.sin(math.pi * min(1, max(0, (t - 0.35) / 0.35))) if k % 2 else 0
        pts.append((x, y, z + lift + 0.0))
    hk.tube('warp', pts, 0.0012, 4, caps=False)
# the woven cloth
x0, z0 = at(tc)
x1, z1 = at(1.0)
p = bkit.part('cloth')
bm = p.bm
vs = [bm.verts.new(Vector(q)) for q in ((x0, -HW - 0.004, z0), (x1, -HW - 0.004, z1 + 0.012), (x1, HW + 0.004, z1 + 0.012), (x0, HW + 0.004, z0))]
bm.faces.new(vs)
vs = [bm.verts.new(Vector(q)) for q in ((x0, -HW - 0.004, z0 - 0.003), (x0, HW + 0.004, z0 - 0.003), (x1, HW + 0.004, z1 + 0.009), (x1, -HW - 0.004, z1 + 0.009))]
bm.faces.new(vs)
# the shed rod, the heddle rod with its leashes, the sword beater in the shed
xs, zs = at(0.22)
beam_between('wood', (xs, -(HW + 0.05), zs + 0.012), (xs, HW + 0.05, zs + 0.012), 0.016, 0.016, 8)
xh, zh = at(0.52)
beam_between('wood', (xh, -(HW + 0.06), zh + 0.07), (xh, HW + 0.06, zh + 0.07), 0.01, 0.01, 8)
for k in range(1, N, 2):
    y = -HW + 2 * HW * k / (N - 1)
    hk.tube('warp', [(xh, y, zh + 0.07), (xh, y, zh + 0.025)], 0.0008, 3, caps=False)
xb, zb = at(tc - 0.08)
box('wood', xb, 0, zb + 0.018, 0.045, 2 * HW + 0.12, 0.008)
# the weft shuttle stick lying on the cloth
beam_between('wood', (x0 + 0.06, -HW - 0.08, z0 + 0.012), (x0 + 0.1, HW + 0.08, z0 + 0.02), 0.006, 0.006, 6)

# the spindle with its whorl and a cop of spun hemp, leaning on a dish of whorls
SP = Vector((0.15, -0.42, 0.0))
beam_between('wood', SP + Vector((0, 0, 0.01)), SP + Vector((0.05, 0.0, 0.3)), 0.004, 0.0025, 6)
hk.revolve('whorl', [(0.003, 0.0), (0.022, 0.0), (0.016, 0.016), (0.003, 0.016)], SP.x + 0.008, SP.y, 0.04, seg=20, closed=True)
hk.revolve('hemp', [(0.004, 0.0), (0.012, 0.02), (0.016, 0.06), (0.01, 0.1), (0.004, 0.11)], SP.x + 0.02, SP.y, 0.07, seg=14)
# a shallow dish with whorls of the three dug shapes
hk.vessel('dish', [(0.05, 0.0), (0.07, 0.01), (0.09, 0.03)], 0.005, 0.0, -0.42, 0.0, seg=32)
for k, (dx, dy, shape) in enumerate(((-0.03, 0.01, 'cone'), (0.02, -0.03, 'disc'), (0.03, 0.025, 'drum'), (-0.02, -0.035, 'cone'))):
    prof = {'cone': [(0.003, 0.0), (0.021, 0.0), (0.012, 0.018), (0.003, 0.018)],
            'disc': [(0.003, 0.0), (0.024, 0.0), (0.024, 0.008), (0.003, 0.008)],
            'drum': [(0.003, 0.0), (0.014, 0.0), (0.018, 0.009), (0.014, 0.018), (0.003, 0.018)]}[shape]
    hk.revolve('whorl', prof, dx, -0.42 + dy, 0.006, seg=18, closed=True)

M = {}
bkit.timber(M, 'wood', lo=(0.2, 0.13, 0.075), hi=(0.36, 0.26, 0.15), axis='Y', wear=0.004)
nt, b = bkit.make(M, 'warp', 0.9)
b.inputs['Base Color'].default_value = (0.62, 0.55, 0.42, 1)
nt, b = bkit.make(M, 'cloth', 0.9)
c = bkit.coord(nt)
weave = bkit.wave(nt, 420, 0.0, 0.0, c, direction='X')
bkit.link(nt, bkit.mix_rgb(nt, bkit.math_node(nt, 'MULTIPLY', weave, 0.4), (0.6, 0.53, 0.4), (0.42, 0.36, 0.26)), b.inputs['Base Color'])
nt, b = bkit.make(M, 'strap', 0.8)
b.inputs['Base Color'].default_value = (0.3, 0.2, 0.12, 1)
hk.clay(M, 'whorl', 'buff')
hk.clay(M, 'dish', 'grey')
hk.straw(M, 'hemp', lo=(0.55, 0.48, 0.34), hi=(0.7, 0.63, 0.48))

VIEWS = (((0.7, -1.45, 1.0), (-0.1, 0, 0.25), 40), ((-1.3, -0.9, 0.8), (-0.2, 0, 0.3), 40), ((0.35, -0.75, 0.35), (0.05, -0.4, 0.05), 40))
bkit.finish(OUT, M, {'wood': 0.5, 'warp': 0.06, 'cloth': 0.25, 'strap': 0.06, 'whorl': 0.125, 'dish': 0.125, 'hemp': 0.06}, tex=1024, preview=PREVIEW,
            quick=QUICK, views=VIEWS, ao_distance=0.05, ground=0.0)
