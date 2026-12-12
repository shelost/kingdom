"""
A Silla post station (우역, 郵驛) of the 6th century: a palisaded compound on the road, the station hall,
the stable, a raised fodder store, the well and the drum that calls the next horse. Objects only, no ground.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/silla-post-station.py -- \
        static/models/sites/silla-post-station.glb [--preview <png>] [--quick]

RECORD: Samguk Sagi 3, King Soji 9 (487): "for the first time post stations were set up in the four
  directions, and the office in charge was ordered to repair the official roads" (始置四方郵驛 命所司修理官道).
  King Jinpyeong 6 (584): the Seungbu (乘府), the office of carriages and horses. Munmu 8 (668): the king
  halts at Yokdol station (褥突驛) near Chungju and is feasted there. Silla wooden tablets (목간), as at
  Haman Seongsan Sanseong in the mid-6th century, are the period's paperwork: tags and documents on
  slips about 20 cm long.
MEASURED (later): a Silla-to-Goryeo road at Daegu Bongmu-dong, 3.0–5.2 m wide, two cart ruts about 2.0 m
  apart.
UNKNOWN: no Silla station building has been dug or identified; how many horses a station kept is not
  recorded. The mapae (horse tally) is Joseon, from 1414, and is not used here.
INVENTION: everything built here. The compound (30 x 25 m, a palisade of split logs), the hall (three
  bays by two, thatched, on an earth platform), the stable for six horses, the raised fodder store, the
  well, the drum by the gate, the hitching rail, the tablets on the clerk's table. Thatch, not tile, for
  a country station of the 500s.

Z up. Origin at the middle of the compound on the ground; the gate on the south side (-Y), the road
passing outside it along X.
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
rng = random.Random(487)
M = {}
HX, HY = 15.0, 12.5        # the palisade's half sizes


def post(name, x, y, h, r=0.1, z0=0.0):
    beam_between(name, (x + rng.uniform(-0.02, 0.02), y + rng.uniform(-0.02, 0.02), z0 - 0.3), (x, y, z0 + h), r, r * 0.88, 9)


def hip_roof(cx, cy, w, d, eave, ridge, o=0.7, name='thatch'):
    """A hipped thatched roof: the ridge runs along x, the hips at both ends."""
    x0, x1 = cx - w / 2 - o, cx + w / 2 + o
    y0, y1 = cy - d / 2 - o, cy + d / 2 + o
    run = d / 2 + o
    rh = max(0.2, (w - d) / 2)
    pitch = (ridge - eave) / run
    e = eave - pitch * o * 0.0
    rx0, rx1 = cx - rh, cx + rh
    bkit.thatch_slope(name, (x0, y0, e), (x1, y0, e), (rx1, cy, ridge), (rx0, cy, ridge), layers=5, thick=0.2, seg=int(w * 2), rng=rng)
    bkit.thatch_slope(name, (x1, y1, e), (x0, y1, e), (rx0, cy, ridge), (rx1, cy, ridge), layers=5, thick=0.2, seg=int(w * 2), rng=rng)
    bkit.thatch_slope(name, (x1, y0, e), (x1, y1, e), (rx1, cy, ridge), (rx1, cy, ridge), layers=5, thick=0.2, seg=int(d * 2), rng=rng)
    bkit.thatch_slope(name, (x0, y1, e), (x0, y0, e), (rx0, cy, ridge), (rx0, cy, ridge), layers=5, thick=0.2, seg=int(d * 2), rng=rng)
    beam_between(name, (rx0 - 0.2, cy, ridge + 0.12), (rx1 + 0.2, cy, ridge + 0.12), 0.18, 0.18, 10)


# ------------------------------------------------------------------ the palisade and the gate
GW = 3.6
def palisade_run(a, b, skip=None):
    a, b = Vector(a), Vector(b)
    n = int((b - a).length / 0.24)
    for i in range(n + 1):
        p = a + (b - a) * (i / n)
        if skip and skip(p):
            continue
        h = 2.3 + rng.uniform(-0.12, 0.12)
        r = rng.uniform(0.09, 0.12)
        beam_between('pale', (p.x, p.y, -0.3), (p.x, p.y, h), r, r * 0.9, 6)
        # the pointed top
        beam_between('pale', (p.x, p.y, h), (p.x, p.y, h + 0.25), r * 0.9, 0.01, 6)
    # two rails tying the pales on the inside
    for z in (0.6, 1.8):
        d = (b - a).normalized()
        nrm = Vector((-d.y, d.x, 0)) * 0.14
        if skip is None:
            beam_between('post', (a.x + nrm.x, a.y + nrm.y, z), (b.x + nrm.x, b.y + nrm.y, z), 0.05, 0.05, 6)
        else:
            beam_between('post', (a.x + nrm.x, a.y + nrm.y, z), (-GW / 2 - 0.3 + nrm.x, a.y + nrm.y, z), 0.05, 0.05, 6)
            beam_between('post', (GW / 2 + 0.3 + nrm.x, a.y + nrm.y, z), (b.x + nrm.x, b.y + nrm.y, z), 0.05, 0.05, 6)


palisade_run((-HX, -HY), (HX, -HY), skip=lambda p: abs(p.x) < GW / 2 + 0.3)
palisade_run((HX, -HY), (HX, HY))
palisade_run((HX, HY), (-HX, HY))
palisade_run((-HX, HY), (-HX, -HY))
# the gate: two great posts, a lintel, a little thatched roof, two plank leaves standing open
for sx in (-1, 1):
    post('post', sx * (GW / 2 + 0.2), -HY, 3.4, 0.17)
beam_between('post', (-GW / 2 - 0.8, -HY, 3.3), (GW / 2 + 0.8, -HY, 3.3), 0.12, 0.12, 8)
bkit.thatch_slope('thatch', (-GW / 2 - 1.0, -HY - 1.0, 3.25), (GW / 2 + 1.0, -HY - 1.0, 3.25), (GW / 2 + 1.0, -HY, 3.9), (-GW / 2 - 1.0, -HY, 3.9), layers=3, thick=0.16, seg=8, rng=rng)
bkit.thatch_slope('thatch', (GW / 2 + 1.0, -HY + 1.0, 3.25), (-GW / 2 - 1.0, -HY + 1.0, 3.25), (-GW / 2 - 1.0, -HY, 3.9), (GW / 2 + 1.0, -HY, 3.9), layers=3, thick=0.16, seg=8, rng=rng)
for sx in (-1, 1):
    # a leaf swung in against the palisade
    hx = sx * (GW / 2)
    box('board', hx - sx * 0.1, -HY + 0.95, 1.2, 0.08, GW / 2 - 0.1, 2.3)
    for z in (0.5, 1.9):
        box('post', hx - sx * 0.18, -HY + 0.95, z, 0.06, GW / 2 - 0.2, 0.12)

# ------------------------------------------------------------------ the station hall: three bays by two, on an earth platform
HCX, HCY = -3.0, 6.0
PW, PD = 9.0, 5.0
box('earth', HCX, HCY, 0.2, PW + 1.6, PD + 1.6, 0.5)
for i in range(int((PW + 1.6) / 0.42)):
    x = HCX - (PW + 1.6) / 2 + 0.21 + i * 0.42
    for y in (HCY - (PD + 1.6) / 2, HCY + (PD + 1.6) / 2):
        r = rng.uniform(0.17, 0.22)
        lathe('stone', [(0.0, -0.05), (r, -0.05), (r * 1.05, 0.2), (r * 0.8, 0.42), (0.0, 0.46)], x, y, 0.0, 7, a0=rng.random())
# three steps up the front middle
for k in range(2):
    box('stone', HCX, HCY - (PD + 1.6) / 2 - 0.35 + k * 0.25, 0.1 + k * 0.17, 1.6, 0.5, 0.2 + k * 0.17)
FZ = 0.45
xs = [HCX - PW / 2 + PW * i / 3 for i in range(4)]
ys = (HCY - PD / 2, HCY + PD / 2)
for x in xs:
    for y in ys:
        cyl('stone', x, y, FZ - 0.05, FZ + 0.12, 0.26, 0.22, 8)
        post('post', x, y, 2.55, 0.12, FZ + 0.1)
    post('post', x, HCY, 3.5, 0.11, FZ + 0.1)
for y in ys:
    beam_between('post', (xs[0] - 0.4, y, FZ + 2.6), (xs[-1] + 0.4, y, FZ + 2.6), 0.1, 0.1, 8)
for x in xs:
    beam_between('post', (x, ys[0], FZ + 2.6), (x, ys[1], FZ + 2.6), 0.09, 0.09, 8)
# the walls: daub between the posts, the front's middle bay a door, the side bays latticed windows
WT = 0.16
for i in range(3):
    x0, x1 = xs[i], xs[i + 1]
    cx = (x0 + x1) / 2
    wl = x1 - x0 - 0.24
    # back and the two ends are plain daub
    box('daub', cx, ys[1], FZ + 0.1 + 1.2, wl, WT, 2.4)
    if i == 1:
        box('daub', cx, ys[0], FZ + 2.2, wl, WT, 0.6)          # over the door
        box('hole', cx, ys[0] - 0.02, FZ + 0.95, 1.3, 0.05, 1.9)  # the open door, dark within
        for sx in (-1, 1):
            box('daub', cx + sx * (wl / 2 - (wl - 1.3) / 4), ys[0], FZ + 1.0, (wl - 1.3) / 2, WT, 1.9)
    else:
        box('daub', cx, ys[0], FZ + 0.55, wl, WT, 0.9)
        box('daub', cx, ys[0], FZ + 2.15, wl, WT, 0.7)
        box('hole', cx, ys[0] + 0.03, FZ + 1.4, 1.6, 0.05, 0.8)
        for k in range(6):
            box('post', cx - 0.7 + k * 0.28, ys[0] - 0.03, FZ + 1.4, 0.035, 0.05, 0.8)
        for z in (1.15, 1.65):
            box('post', cx, ys[0] - 0.03, FZ + z, 1.6, 0.05, 0.035)
        for sx in (-1, 1):
            box('daub', cx + sx * (wl / 2 - (wl - 1.6) / 4), ys[0], FZ + 1.4, (wl - 1.6) / 2, WT, 0.8)
for x in (xs[0], xs[-1]):
    box('daub', x, HCY, FZ + 0.1 + 1.2, WT, PD - 0.24, 2.4)
hip_roof(HCX, HCY, PW, PD, FZ + 2.75, FZ + 5.1, 0.9)
# the clerk's table on the porch: a low lacquered board, the tablets, a brush, an ink stone
TX, TY = HCX + 2.6, HCY - PD / 2 - 0.45
box('board', TX, TY, FZ + 0.3, 1.1, 0.5, 0.05)
for sx in (-1, 1):
    box('board', TX + sx * 0.45, TY, FZ + 0.14, 0.06, 0.4, 0.28)
for k in range(6):
    box('slip', TX - 0.35 + k * 0.07 + rng.uniform(-0.01, 0.01), TY + rng.uniform(-0.05, 0.05), FZ + 0.335, 0.025, 0.2, 0.01, rz=rng.uniform(-0.1, 0.1))
box('stone', TX + 0.3, TY + 0.05, FZ + 0.34, 0.12, 0.18, 0.03)
beam_between('post', (TX + 0.15, TY - 0.12, FZ + 0.33), (TX + 0.35, TY - 0.08, FZ + 0.33), 0.006, 0.006, 4)

# ------------------------------------------------------------------ the stable: six stalls, open to the yard on the west
SX0, SCY = 10.5, 2.0
SL, SD = 12.0, 4.0
sxs = [SCY - SL / 2 + SL * i / 6 for i in range(7)]
for y in sxs:
    post('post', SX0 - SD / 2, y, 2.3)
    post('post', SX0 + SD / 2, y, 2.0)
    # the stall partitions: two rails
    for z in (0.6, 1.1):
        beam_between('board', (SX0 - SD / 2 + 0.6, y, z), (SX0 + SD / 2, y, z), 0.05, 0.05, 6)
for x, z in ((SX0 - SD / 2, 2.3), (SX0 + SD / 2, 2.0)):
    beam_between('post', (x, sxs[0] - 0.4, z), (x, sxs[-1] + 0.4, z), 0.09, 0.09, 8)
# the back wall of planks, the manger trough along it, a single-pitch thatch falling to the back
box('board', SX0 + SD / 2 + 0.05, SCY, 1.0, 0.08, SL, 2.0)
box('stump', SX0 + SD / 2 - 0.45, SCY, 0.55, 0.55, SL - 0.4, 0.4)
box('fodder', SX0 + SD / 2 - 0.45, SCY, 0.74, 0.42, SL - 0.6, 0.06)
bkit.thatch_slope('thatch', (SX0 + SD / 2 + 0.7, sxs[-1] + 0.6, 1.75), (SX0 + SD / 2 + 0.7, sxs[0] - 0.6, 1.75), (SX0 - SD / 2 - 0.7, sxs[0] - 0.6, 2.75), (SX0 - SD / 2 - 0.7, sxs[-1] + 0.6, 2.75), layers=5, thick=0.2, seg=24, rng=rng)
# straw bedding in the stalls, a haystack and a water trough outside
box('straw', SX0 + 0.3, SCY, 0.03, SD - 0.6, SL - 0.3, 0.06)
lathe('straw', [(0.0, 0.0), (1.4, 0.0), (1.5, 0.8), (1.3, 1.6), (0.8, 2.3), (0.0, 2.6)], SX0 + 1.0, SCY + SL / 2 + 2.2, 0, 16)
beam_between('post', (SX0 + 1.0, SCY + SL / 2 + 2.2, 0), (SX0 + 1.0, SCY + SL / 2 + 2.2, 3.2), 0.05, 0.04, 6)
box('stump', SX0 - SD / 2 - 1.2, SCY - 3.0, 0.25, 0.5, 2.4, 0.4)
box('water', SX0 - SD / 2 - 1.2, SCY - 3.0, 0.43, 0.38, 2.2, 0.02)

# ------------------------------------------------------------------ the fodder store, raised on nine posts against damp and rats
GX, GY = -11.0, 7.5
for i in range(3):
    for j in range(3):
        post('post', GX - 1.3 + i * 1.3, GY - 1.3 + j * 1.3, 1.35, 0.11)
box('board', GX, GY, 1.42, 3.0, 3.0, 0.1)
for sx in (-1, 1):
    box('daub', GX + sx * 1.45, GY, 2.35, WT, 2.9, 1.8)
    box('daub', GX, GY + sx * 1.45, 2.35, 2.9, WT, 1.8)
box('hole', GX, GY - 1.55, 2.2, 0.7, 0.05, 1.1)
bkit.thatch_slope('thatch', (GX - 2.1, GY - 2.1, 3.2), (GX + 2.1, GY - 2.1, 3.2), (GX, GY, 4.6), (GX, GY, 4.6), layers=4, thick=0.18, seg=8, rng=rng)
bkit.thatch_slope('thatch', (GX + 2.1, GY - 2.1, 3.2), (GX + 2.1, GY + 2.1, 3.2), (GX, GY, 4.6), (GX, GY, 4.6), layers=4, thick=0.18, seg=8, rng=rng)
bkit.thatch_slope('thatch', (GX + 2.1, GY + 2.1, 3.2), (GX - 2.1, GY + 2.1, 3.2), (GX, GY, 4.6), (GX, GY, 4.6), layers=4, thick=0.18, seg=8, rng=rng)
bkit.thatch_slope('thatch', (GX - 2.1, GY + 2.1, 3.2), (GX - 2.1, GY - 2.1, 3.2), (GX, GY, 4.6), (GX, GY, 4.6), layers=4, thick=0.18, seg=8, rng=rng)
# a notched log ladder up to it
beam_between('post', (GX, GY - 2.6, 0.0), (GX, GY - 1.5, 1.45), 0.1, 0.09, 8)

# ------------------------------------------------------------------ the well, the drum, the hitching rail
WX, WY = -9.0, -6.0
for i in range(14):
    a = 2 * math.pi * i / 14
    for k in range(3):
        r = rng.uniform(0.17, 0.21)
        lathe('stone', [(0.0, -0.1), (r, -0.1), (r * 1.05, 0.1), (r * 0.8, 0.2), (0.0, 0.22)], WX + math.cos(a + k * 0.22) * 0.75, WY + math.sin(a + k * 0.22) * 0.75, k * 0.22, 6, a0=rng.random())
cyl('hole', WX, WY, 0.6, 0.62, 0.55, 0.55, 14)
for sx in (-1, 1):
    post('post', WX + sx * 1.0, WY, 1.9, 0.08)
beam_between('post', (WX - 1.1, WY, 1.85), (WX + 1.1, WY, 1.85), 0.07, 0.07, 8)
beam_between('rope', (WX + 0.2, WY, 1.82), (WX + 0.2, WY, 1.0), 0.012, 0.012, 4)
cyl('board', WX + 0.2, WY, 0.75, 1.0, 0.14, 0.16, 10)
# the drum by the gate on a stand: struck when a courier is sighted, to ready the next horse
DX, DY = 3.2, -HY + 1.6
for sx in (-1, 1):
    beam_between('post', (DX + sx * 0.45, DY - 0.3, 0.0), (DX + sx * 0.4, DY, 1.75), 0.05, 0.05, 6)
    beam_between('post', (DX + sx * 0.45, DY + 0.3, 0.0), (DX + sx * 0.4, DY, 1.75), 0.05, 0.05, 6)


def lying_lathe(name, profile, seg, at):
    """A lathe turned on its side: its axis along X, centred at `at`."""
    p = part(name)
    n0 = len(p.bm.verts)
    lathe(name, profile, 0, 0, 0, seg)
    p.bm.verts.ensure_lookup_table()
    for v in p.bm.verts[n0:]:
        x, y, z = v.co.x, v.co.y, v.co.z
        v.co = Vector((at[0] + z, at[1] + y, at[2] + x))


DC = (DX, DY, 1.25)
lying_lathe('drum', [(0.0, -0.31), (0.36, -0.31), (0.42, -0.15), (0.44, 0.0), (0.42, 0.15), (0.36, 0.31), (0.0, 0.31)], 18, DC)
for sx in (-1, 1):
    lying_lathe('hide', [(0.0, 0.0), (0.375, 0.0), (0.375, 0.012), (0.0, 0.012)], 18, (DX + sx * 0.312 - (0.012 if sx > 0 else 0), DY, 1.25))
for sx in (-1, 1):
    beam_between('post', (DX + 0.6, DY + sx * 0.2, 1.0), (DX + 0.9, DY + sx * 0.3, 0.1), 0.02, 0.02, 5)
# the hitching rail outside the gate, by the road
for x in (-6.0, -3.6):
    post('post', x, -HY - 2.2, 1.1, 0.09)
beam_between('post', (-6.3, -HY - 2.2, 1.0), (-3.3, -HY - 2.2, 1.0), 0.06, 0.06, 8)
for x in (3.6, 6.0):
    post('post', x, -HY - 2.2, 1.1, 0.09)
beam_between('post', (3.3, -HY - 2.2, 1.0), (6.3, -HY - 2.2, 1.0), 0.06, 0.06, 8)
# firewood and a cart under the palisade by the hall
for i in range(24):
    beam_between('wood', (-14.2, 1.0 + i * 0.16, 0.08 + (i % 3) * 0.15), (-12.8, 1.0 + i * 0.16, 0.08 + (i % 3) * 0.15), 0.07, 0.07, 6)

# ------------------------------------------------------------------ materials
bkit.thatch(M, 'thatch')
bkit.timber(M, 'post', (0.12, 0.08, 0.05), (0.25, 0.17, 0.1), axis='Z')
bkit.timber(M, 'pale', (0.14, 0.1, 0.06), (0.27, 0.19, 0.11), axis='Z', grain_scale=1.4)
bkit.timber(M, 'board', (0.16, 0.11, 0.07), (0.3, 0.21, 0.13), axis='X')
bkit.timber(M, 'stump', (0.14, 0.09, 0.055), (0.28, 0.19, 0.11), axis='Y')
bkit.timber(M, 'wood', (0.2, 0.14, 0.08), (0.38, 0.27, 0.16), axis='X')
bkit.plaster(M, 'daub', (0.5, 0.42, 0.3), (0.6, 0.51, 0.38), stain=(0.3, 0.24, 0.16))
nt, b = make(M, 'earth', 0.95)
link(nt, ramp(nt, noise(nt, 3, 6, coord(nt)), [(0.3, (0.27, 0.2, 0.13)), (0.7, (0.36, 0.27, 0.18))]), b.inputs['Base Color'])
nt, b = make(M, 'stone', 0.9)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 9, 5, c), [(0.3, (0.2, 0.19, 0.17)), (0.7, (0.33, 0.31, 0.28))]), b.inputs['Base Color'])
bkit.bump(nt, b, noise(nt, 20, 5, c), 0.4, 0.01)
bkit.flat(M, 'hole', (0.012, 0.01, 0.009))
nt, b = make(M, 'straw', 0.95)
link(nt, ramp(nt, noise(nt, 40, 3, coord(nt)), [(0.3, (0.38, 0.3, 0.15)), (0.7, (0.55, 0.45, 0.25))]), b.inputs['Base Color'])
nt, b = make(M, 'fodder', 0.95)
link(nt, ramp(nt, noise(nt, 40, 3, coord(nt)), [(0.3, (0.3, 0.3, 0.13)), (0.7, (0.45, 0.42, 0.2))]), b.inputs['Base Color'])
nt, b = make(M, 'water', 0.08)
b.inputs['Base Color'].default_value = (0.03, 0.035, 0.035, 1)
nt, b = make(M, 'rope', 0.95)
link(nt, ramp(nt, noise(nt, 60, 3, coord(nt)), [(0.3, (0.3, 0.23, 0.12)), (0.7, (0.5, 0.4, 0.22))]), b.inputs['Base Color'])
nt, b = make(M, 'drum', 0.6)
b.inputs['Base Color'].default_value = (0.32, 0.04, 0.03, 1)
nt, b = make(M, 'hide', 0.8)
link(nt, ramp(nt, noise(nt, 8, 4, coord(nt)), [(0.3, (0.45, 0.38, 0.26)), (0.7, (0.55, 0.47, 0.33))]), b.inputs['Base Color'])
nt, b = make(M, 'slip', 0.85)
b.inputs['Base Color'].default_value = (0.55, 0.45, 0.3, 1)
for name, (_m, nt, b) in M.items():
    for lk in list(b.inputs['Roughness'].links):
        nt.links.remove(lk)
    b.inputs['Roughness'].default_value = bkit.ROUGH[name]

VIEWS = (((26, -34, 18), (0, 0, 1.5), 30), ((4, -20, 1.7), (0, 0, 2.0), 32), ((2, 0, 1.7), (11, 3, 1.2), 30))
SIZES = {'thatch': 1.0, 'post': 0.5, 'pale': 0.5, 'board': 0.25, 'stump': 0.125, 'wood': 0.125, 'daub': 0.5, 'earth': 0.25, 'stone': 0.25,
         'hole': 0.03125, 'straw': 0.25, 'fodder': 0.0625, 'water': 0.03125, 'rope': 0.03125, 'drum': 0.0625, 'hide': 0.0625, 'slip': 0.03125}
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.0, ground=0.0, pbr=True)
