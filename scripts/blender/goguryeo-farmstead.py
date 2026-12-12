"""
A Goguryeo farmstead's yard of the 4th–5th century, after the household scenes of Anak Tomb no. 3 (357):
the kitchen, the meat store, the carriage shed, the byre, the stable, the treadle mill, the jars and troughs
by the well, and the wattle fence. The house, the well and the raised store (bugyeong) are their own models
(goguryeo-house.py, goguryeo-well.py, goguryeo-bugyeong.py); the stage sets them in the gaps left here.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/goguryeo-farmstead.py -- \
        static/models/sites/goguryeo-farmstead.glb [--preview <png>] [--quick]

RECORD (Anak Tomb no. 3, the east side chamber): a kitchen where one woman works at a big steamer on a
  cauldron over the stove, another feeds the fire and a third sets out dishes; beside it a meat store, the
  carcasses of a roe deer, a pig and a dog hanging from a beam; a carriage shed with ox-carts; a well with
  a sweep, water jars and troughs; a mill where a woman treads a pestle; a byre of three cattle at a trough;
  a stable. Records of the Three Kingdoms 30: "each house has its own small store, called bugyeong."
READING: the kitchen's stove with its flue run sideways to a chimney, as the murals and the excavated
  ondol show; the treadle pestle (디딜방아) rather than a hand pestle (the mural is read both ways).
INVENTION: every size and the plan of the yard (the mural draws at the scale of rank, not of life), the
  thatch (a farm's, not the noble's tile), the fence, the carcasses' hooks, the counts of jars.

Z up. Origin at the middle of the yard on the ground; the gate on the south (-Y).
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, cyl, lathe, part, make, link, noise, ramp, coord, mix_rgb, beam_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(357)
M = {}
FX, FY = 17.5, 12.5


def post(name, x, y, h, r=0.09):
    beam_between(name, (x + rng.uniform(-0.02, 0.02), y + rng.uniform(-0.02, 0.02), -0.3), (x, y, h), r, r * 0.85, 9)


def shed(cx, cy, w, d, eave, ridge, posts, rz=0.0, back_wall=True, side_walls=True):
    """A thatched gable shed, its long side open to local -y; rz turns it about its middle."""
    c, s = math.cos(rz), math.sin(rz)
    R = lambda x, y, z=0.0: (cx + x * c - y * s, cy + x * s + y * c, z)
    for i in range(posts):
        x = -w / 2 + w * i / (posts - 1)
        for sy in (-1, 1):
            p = R(x, sy * d / 2)
            post('post', p[0], p[1], eave)
        beam_between('post', R(x, -d / 2, eave - 0.05), R(x, d / 2, eave - 0.05), 0.07, 0.07, 8)
        beam_between('post', R(x, 0, eave - 0.05), R(x, 0, ridge - 0.1), 0.06, 0.06, 8)
    for sy in (-1, 1):
        beam_between('post', R(-w / 2 - 0.4, sy * d / 2, eave), R(w / 2 + 0.4, sy * d / 2, eave), 0.08, 0.08, 8)
    beam_between('post', R(-w / 2 - 0.5, 0, ridge - 0.05), R(w / 2 + 0.5, 0, ridge - 0.05), 0.09, 0.09, 8)
    o = 0.6
    run = d / 2 + o
    drop = (ridge - eave) / (d / 2) * o
    for sy in (-1, 1):
        a, b = R(-w / 2 - o, sy * run, eave - drop), R(w / 2 + o, sy * run, eave - drop)
        cc, dd = R(w / 2 + o, 0, ridge), R(-w / 2 - o, 0, ridge)
        if sy > 0:
            a, b, cc, dd = b, a, dd, cc
        bkit.thatch_slope('thatch', a, b, cc, dd, layers=5, thick=0.2, seg=int(w * 2), rng=rng)
    beam_between('thatch', R(-w / 2 - o, 0, ridge + 0.15), R(w / 2 + o, 0, ridge + 0.15), 0.2, 0.2, 10)
    # walls of daub on the back and the ends
    if back_wall:
        p = R(0, d / 2)
        box('daub', p[0], p[1], eave / 2, w if abs(s) < 0.5 else 0.14, 0.14 if abs(s) < 0.5 else w, eave, )
    if side_walls:
        for sx in (-1, 1):
            p = R(sx * w / 2, 0)
            box('daub', p[0], p[1], eave / 2, 0.14 if abs(s) < 0.5 else d, d if abs(s) < 0.5 else 0.14, eave)
    return R


def jar(x, y, s=1.0, name='pot'):
    lathe(name, [(0.0, 0.0), (0.12 * s, 0.0), (0.24 * s, 0.12 * s), (0.28 * s, 0.3 * s), (0.24 * s, 0.5 * s), (0.14 * s, 0.6 * s),
                 (0.13 * s, 0.66 * s), (0.16 * s, 0.7 * s), (0.0, 0.62 * s)], x, y, 0, 16, a0=rng.random())


def trough(x, y, length, rz=0.0):
    box('stump', x, y, 0.22, length, 0.5, 0.42, rz=rz)
    box('water', x, y, 0.42, length - 0.12, 0.36, 0.02, rz=rz)


# ------------------------------------------------------------------ the kitchen: stove, cauldron and steamer, the flue run to a chimney
KX, KY = -11.0, 6.5
shed(KX, KY, 5.0, 3.6, 2.3, 3.8, 3)
# the stove: a long clay block, its fire mouth to the front, the cauldron sunk in its top
box('clay', KX - 0.6, KY + 0.6, 0.35, 1.6, 1.0, 0.7)
box('hole', KX - 0.6, KY + 0.08, 0.22, 0.4, 0.05, 0.34)
lathe('glow', [(0.0, 0.0), (0.16, 0.0), (0.16, 0.01), (0.0, 0.01)], KX - 0.6, KY + 0.1, 0.06, 10)
lathe('iron', [(0.0, 0.42), (0.3, 0.45), (0.42, 0.62), (0.46, 0.72), (0.5, 0.74), (0.5, 0.76), (0.0, 0.7)], KX - 0.6, KY + 0.6, 0, 18)
# the great steamer: a clay pot with a holed floor, a lid of wood on it, steam's not shown
lathe('pot', [(0.0, 0.76), (0.24, 0.76), (0.3, 0.84), (0.36, 1.2), (0.38, 1.24), (0.33, 1.24), (0.0, 1.22)], KX - 0.6, KY + 0.6, 0, 18)
for sx in (-1, 1):
    box('pot', KX - 0.6 + sx * 0.36, KY + 0.6, 1.05, 0.06, 0.08, 0.05)
lathe('board', [(0.0, 1.24), (0.37, 1.24), (0.37, 1.28), (0.0, 1.3)], KX - 0.6, KY + 0.6, 0, 16)
# the flue: a clay channel along the back wall to the chimney outside the end wall
box('clay', KX + 0.9, KY + 1.3, 0.2, 2.2, 0.45, 0.4)
cyl('clay', KX + 2.85, KY + 1.3, 0.0, 3.6, 0.32, 0.22, 12)
cyl('hole', KX + 2.85, KY + 1.3, 3.59, 3.61, 0.16, 0.16, 10)
# a shelf of bowls and a dish table, jars of sauce by the door
box('board', KX + 1.2, KY + 1.55, 1.3, 1.6, 0.35, 0.04)
for i in range(5):
    lathe('pot', [(0.0, 0.0), (0.05, 0.0), (0.1, 0.05), (0.11, 0.07), (0.0, 0.03)], KX + 0.6 + i * 0.3, KY + 1.55, 1.32, 12)
box('board', KX + 1.0, KY + 0.2, 0.32, 1.0, 0.55, 0.04)
for sx in (-1, 1):
    box('board', KX + 1.0 + sx * 0.42, KY + 0.2, 0.15, 0.05, 0.45, 0.3)
for i in range(4):
    jar(KX - 2.2 + (i % 2) * 0.55, KY - 1.6 - (i // 2) * 0.55, 0.8 + 0.2 * (i % 3) / 2)

# ------------------------------------------------------------------ the meat store: open-fronted, a beam of hooks; a roe deer, a pig, a dog
MX, MY = -11.0, 0.0
shed(MX, MY, 3.6, 2.6, 2.2, 3.4, 2)
beam_between('post', (MX - 1.7, MY + 0.2, 1.95), (MX + 1.7, MY + 0.2, 1.95), 0.07, 0.07, 8)


def carcass(x, y, top, length, girth, legs, name):
    """A carcass hung by the hind legs: a body tapering to the neck, the head below, four legs stiff."""
    b0 = top - 0.25
    prof = [(0.0, 0.0), (girth * 0.45, 0.05), (girth * 0.8, length * 0.25), (girth, length * 0.5), (girth * 0.8, length * 0.75), (girth * 0.4, length * 0.95), (0.0, length)]
    lathe(name, [(r, -h) for r, h in prof], x, y, b0, 12)
    pv = part(name)
    # flatten the body side to side a little
    lathe(name, [(0.0, 0.0), (girth * 0.35, -0.02), (girth * 0.45, -girth * 0.6), (girth * 0.3, -girth * 1.2), (0.0, -girth * 1.3)], x, y + 0.02, b0 - length, 10)
    for sx in (-1, 1):
        beam_between(name, (x + sx * girth * 0.4, y, b0 - 0.05), (x + sx * girth * 0.25, y, top), 0.035 * girth / 0.15, 0.025 * girth / 0.15, 6)
        beam_between(name, (x + sx * girth * 0.4, y - girth * 0.2, b0 - length * 0.75), (x + sx * girth * 0.55, y - girth * 0.4 - legs, b0 - length * 0.55), 0.03 * girth / 0.15, 0.02 * girth / 0.15, 6)
    beam_between('rope', (x, y, top - 0.02), (x, y, 1.95), 0.012, 0.012, 4)


carcass(MX - 1.0, MY + 0.2, 1.85, 0.95, 0.18, 0.35, 'deer')
carcass(MX + 0.1, MY + 0.2, 1.85, 0.9, 0.24, 0.12, 'pig')
carcass(MX + 1.1, MY + 0.2, 1.85, 0.6, 0.13, 0.22, 'dog')
box('stump', MX + 0.6, MY - 0.6, 0.35, 0.7, 0.45, 0.7)          # the butcher's block

# ------------------------------------------------------------------ the carriage shed (two bays, one cart out), the byre, the stable
CX, CY = 13.0, 6.0
shed(CX, CY, 4.4, 7.0, 2.6, 4.0, 3, rz=-math.pi / 2, back_wall=True, side_walls=False)
BX, BY = 13.0, -1.5
shed(BX, BY, 6.0, 4.0, 2.2, 3.6, 3, rz=-math.pi / 2)
trough(BX + 1.4, BY, 5.2, rz=math.pi / 2)
box('straw', BX, BY, 0.03, 3.6, 5.6, 0.06)
SX_, SY_ = 13.0, -8.5
shed(SX_, SY_, 5.0, 4.0, 2.2, 3.6, 3, rz=-math.pi / 2)
trough(SX_ + 1.4, SY_, 4.2, rz=math.pi / 2)
box('straw', SX_, SY_, 0.03, 3.6, 4.6, 0.06)
for y in (SY_ - 0.8, SY_ + 0.8):
    beam_between('board', (SX_ - 1.2, y, 0.9), (SX_ + 1.8, y, 0.9), 0.04, 0.04, 6)

# ------------------------------------------------------------------ the mill: a treadle pestle over a stone mortar, the winnowing floor
TX, TY = -10.5, -7.5
shed(TX, TY, 4.0, 3.2, 2.1, 3.3, 2)
# the beam: a log 2.8 m on a pivot near its foot end, the pestle head down into the mortar at the far end
PIV = Vector((TX + 0.5, TY + 0.2, 0.42))
for sy in (-1, 1):
    beam_between('post', (PIV.x, PIV.y + sy * 0.28, -0.2), (PIV.x, PIV.y + sy * 0.28, 0.5), 0.06, 0.06, 6)
beam_between('stump', (PIV.x, PIV.y - 0.3, PIV.z), (PIV.x, PIV.y + 0.3, PIV.z), 0.04, 0.04, 6)
foot = Vector((TX + 1.4, TY + 0.2, 0.18))
head = Vector((TX - 1.3, TY + 0.2, 0.78))
beam_between('stump', foot, head, 0.11, 0.13, 10)
beam_between('stump', head + Vector((0, 0, 0.1)), head + Vector((0, 0, -0.55)), 0.08, 0.07, 8)     # the pestle
lathe('stone', [(0.0, 0.08), (0.18, 0.1), (0.3, 0.28), (0.36, 0.3), (0.38, 0.0), (0.38, -0.2)], head.x, head.y, 0.0, 14)
lathe('grain', [(0.0, 0.2), (0.17, 0.2), (0.0, 0.24)], head.x, head.y, 0.0, 10)
# a winnowing basket on the floor, grain heaped
lathe('basket', [(0.0, 0.02), (0.3, 0.03), (0.38, 0.08), (0.4, 0.1)], TX - 0.4, TY - 1.1, 0.0, 14)
lathe('grain', [(0.0, 0.0), (0.5, 0.0), (0.0, 0.22)], TX + 1.0, TY - 1.0, 0.0, 12)

# ------------------------------------------------------------------ jars and troughs by the well (the well itself is its own model, at (-3, -5))
WX, WY = -3.0, -5.0
for i, (dx, dy, s) in enumerate(((1.4, 0.4, 1.0), (1.6, -0.3, 0.8), (1.2, -0.9, 1.2), (-1.6, 0.9, 0.9), (-1.3, 1.4, 0.7))):
    jar(WX + dx, WY + dy, s)
trough(WX + 0.2, WY - 1.9, 2.4)

# ------------------------------------------------------------------ the fence: wattle between stakes, a plank gate on the south
GW = 3.0
def fence(a, b, gap=None):
    a, b = Vector(a), Vector(b)
    n = max(2, int((b - a).length / 1.2))
    d = (b - a).normalized()
    for i in range(n + 1):
        p = a + (b - a) * (i / n)
        if gap and gap(p):
            continue
        post('post', p.x, p.y, 1.5, 0.05)
    # the wattle: a woven band, shown as a thin wall of brush with a ragged top
    segs = []
    t = 0.0
    L = (b - a).length
    while t < L:
        t1 = min(L, t + 1.2)
        m = a + d * ((t + t1) / 2)
        if not (gap and gap(m)):
            h = 1.15 + rng.uniform(-0.08, 0.08)
            box('wattle', m.x, m.y, h / 2, (t1 - t) if abs(d.x) > 0.5 else 0.08, (t1 - t) if abs(d.y) > 0.5 else 0.08, h)
        t = t1


fence((-FX, -FY), (FX, -FY), gap=lambda p: abs(p.x) < GW / 2)
fence((FX, -FY), (FX, FY))
fence((FX, FY), (-FX, FY))
fence((-FX, FY), (-FX, -FY))
for sx in (-1, 1):
    post('post', sx * GW / 2, -FY, 2.0, 0.1)
    box('board', sx * (GW / 2 - 0.05), -FY + 0.75, 0.75, 0.06, 1.45, 1.3)      # the leaves swung in

# firewood against the kitchen's end, a haystack behind the byre
for i in range(26):
    beam_between('wood', (KX - 2.9, KY - 1.6 + i * 0.13, 0.08 + (i % 4) * 0.14), (KX - 2.9 - 1.1, KY - 1.6 + i * 0.13, 0.08 + (i % 4) * 0.14), 0.065, 0.06, 6)
lathe('straw', [(0.0, 0.0), (1.5, 0.0), (1.6, 0.9), (1.35, 1.7), (0.8, 2.4), (0.0, 2.7)], 20.0, 0.0, 0, 16)

# ------------------------------------------------------------------ materials
bkit.thatch(M, 'thatch')
bkit.timber(M, 'post', (0.12, 0.08, 0.05), (0.25, 0.17, 0.1), axis='Z')
bkit.timber(M, 'board', (0.16, 0.11, 0.07), (0.3, 0.21, 0.13), axis='X')
bkit.timber(M, 'stump', (0.14, 0.09, 0.055), (0.28, 0.19, 0.11), axis='X')
bkit.timber(M, 'wood', (0.2, 0.14, 0.08), (0.38, 0.27, 0.16), axis='X')
bkit.plaster(M, 'daub', (0.5, 0.42, 0.3), (0.6, 0.51, 0.38), stain=(0.3, 0.24, 0.16))
nt, b = make(M, 'clay', 0.92)
c = coord(nt)
col = ramp(nt, noise(nt, 4.0, 6, c), [(0.3, (0.36, 0.26, 0.17)), (0.7, (0.46, 0.34, 0.22))])
col = mix_rgb(nt, bkit.height_grime(nt, 0.2, 0.8), col, (0.06, 0.05, 0.045))
link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'pot', 0.8)
link(nt, ramp(nt, noise(nt, 12, 5, coord(nt)), [(0.3, (0.2, 0.17, 0.14)), (0.7, (0.3, 0.25, 0.2))]), b.inputs['Base Color'])
bkit.iron(M, 'iron', rust=0.3)
bkit.flat(M, 'hole', (0.01, 0.009, 0.008))
nt, b = make(M, 'glow', 0.9)
b.inputs['Base Color'].default_value = (1.0, 0.42, 0.08, 1)
nt, b = make(M, 'deer', 0.7)
link(nt, ramp(nt, noise(nt, 14, 5, coord(nt)), [(0.3, (0.3, 0.16, 0.08)), (0.7, (0.42, 0.24, 0.12))]), b.inputs['Base Color'])
nt, b = make(M, 'pig', 0.7)
link(nt, ramp(nt, noise(nt, 14, 5, coord(nt)), [(0.3, (0.05, 0.045, 0.04)), (0.7, (0.12, 0.1, 0.09))]), b.inputs['Base Color'])
nt, b = make(M, 'dog', 0.7)
link(nt, ramp(nt, noise(nt, 14, 5, coord(nt)), [(0.3, (0.38, 0.27, 0.14)), (0.7, (0.5, 0.38, 0.2))]), b.inputs['Base Color'])
nt, b = make(M, 'rope', 0.95)
link(nt, ramp(nt, noise(nt, 60, 3, coord(nt)), [(0.3, (0.3, 0.23, 0.12)), (0.7, (0.5, 0.4, 0.22))]), b.inputs['Base Color'])
nt, b = make(M, 'stone', 0.9)
link(nt, ramp(nt, noise(nt, 9, 5, coord(nt)), [(0.3, (0.2, 0.19, 0.17)), (0.7, (0.33, 0.31, 0.28))]), b.inputs['Base Color'])
nt, b = make(M, 'grain', 0.95)
link(nt, ramp(nt, noise(nt, 80, 3, coord(nt)), [(0.3, (0.5, 0.4, 0.18)), (0.7, (0.62, 0.52, 0.26))]), b.inputs['Base Color'])
nt, b = make(M, 'basket', 0.95)
link(nt, ramp(nt, noise(nt, 50, 3, coord(nt)), [(0.3, (0.32, 0.24, 0.12)), (0.7, (0.45, 0.35, 0.18))]), b.inputs['Base Color'])
nt, b = make(M, 'straw', 0.95)
link(nt, ramp(nt, noise(nt, 40, 3, coord(nt)), [(0.3, (0.38, 0.3, 0.15)), (0.7, (0.55, 0.45, 0.25))]), b.inputs['Base Color'])
nt, b = make(M, 'wattle', 0.95)
c = coord(nt)
link(nt, ramp(nt, bkit.wave(nt, 30, 3.0, 2.0, c, 'Z'), [(0.3, (0.12, 0.09, 0.05)), (0.7, (0.27, 0.2, 0.11))]), b.inputs['Base Color'])
bkit.bump(nt, b, bkit.wave(nt, 30, 3.0, 2.0, c, 'Z'), 0.8, 0.03)
nt, b = make(M, 'water', 0.08)
b.inputs['Base Color'].default_value = (0.03, 0.035, 0.035, 1)
for name, (_m, nt, b) in M.items():
    for lk in list(b.inputs['Roughness'].links):
        nt.links.remove(lk)
    b.inputs['Roughness'].default_value = bkit.ROUGH[name]

VIEWS = (((22, -30, 16), (0, 0, 1.0), 30), ((-6, -4, 1.7), (-11, 2, 1.2), 30), ((-6, -9, 1.6), (-10.5, -7.5, 0.6), 34))
SIZES = {'thatch': 1.0, 'post': 0.5, 'board': 0.25, 'stump': 0.25, 'wood': 0.125, 'daub': 0.5, 'clay': 0.25, 'pot': 0.25, 'iron': 0.125,
         'hole': 0.03125, 'glow': 0.03125, 'deer': 0.125, 'pig': 0.125, 'dog': 0.125, 'rope': 0.03125, 'stone': 0.125, 'grain': 0.0625,
         'basket': 0.0625, 'straw': 0.25, 'wattle': 0.5, 'water': 0.03125}
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.0, ground=0.0, pbr=True)
