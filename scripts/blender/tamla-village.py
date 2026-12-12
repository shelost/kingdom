"""
A Tamla shore village of the 2nd-3rd century after Samyang-dong, Jeju: round pit houses under conical thatch
in rings round small yards, raised stores, a well, pens of cattle and pigs, a boat drawn up for the
crossing to the Han markets, nets on poles, and dolmens apart to the south. Objects only, no ground.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/tamla-village.py -- \
        static/models/sites/tamla-village.glb [--preview <png>] [--quick]

RECORD, Records of the Three Kingdoms 30 (Han), on Juho (州胡), the island people off Mahan: small in
  stature, heads shaved like the Xianbei, dressed in leather, a top and nothing below; they raise cattle
  and pigs; they go back and forth by boat to trade in the Han markets. Book of Sui: many deer; a
  dependency of Baekje. New Book of Tang (the 660s): pigskin clothes, hide houses in summer and caves in
  winter, iron-toothed rakes, no ox plough.
MEASURED: Samyang-dong, 236 round pit houses of the 10th c. BCE to the 2nd c. CE over 18,363 m2, raised
  stores, glass beads and a glass ring, charred grain, graves kept apart; Yongdam-dong, 52 more houses,
  raised-post stores, graves with iron long swords; Sanjihang, Han wuzhu and eleven Wang Mang huoquan
  coins and a small mirror; Jongdal-ri, horse bones (about 100 BCE-100 CE); shell middens of abalone and
  turban shell with deer and boar bone.
READING: the houses in groups round a yard (the Jeju heritage text); the Songguk-ri type pit with an oval
  work pit and a post at each end.
UNKNOWN: the houses' diameters at Jeju; the boat's form.
INVENTION: every size (houses 5 m across, stores 3 x 3 m with floors 1.2 m up, the well 1.5 m), the
  layout, the boat (a dugout with a plank added to each side, 9 m), the nets, the pens, the counts.
LATER, and not built: stone-walled houses with roped thatch, batdam field walls (about 1234), the teu raft
  (1530), divers with floats (1629), the stone grandfathers, orange groves, Mongol-size horses.

Z up. Origin at the middle of the village ground. The sea is to +Y (the stage's -z, north), Halla to -Y.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, cyl, lathe, make, link, noise, ramp, coord, beam_between  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
rng = random.Random(250)
M = {}


def roundhouse(x, y, r=2.5, h=3.2, door=0.0):
    """A round pit house: a conical thatched roof down to the ground on a ring of rafters, a low gabled
    porch over the door, a smoke gap at the top."""
    # one continuous cone of thatch, thick at the eave, the eave's edge a little ragged
    prof = [(r + 0.35, -0.05), (r + 0.42, 0.12), (r + 0.1, 0.35)]
    for k in range(1, 6):
        t = k / 6
        prof.append((r * (1 - t) + 0.12 + 0.05 * math.sin(k * 2.1), 0.35 + (h - 0.45) * t))
    prof.append((0.0, h))
    lathe('thatch', prof, x, y, 0.0, 28, a0=rng.random())
    # the top knot of thatch, with the smoke gap under it
    lathe('thatch', [(0.42, 0.0), (0.38, 0.25), (0.1, 0.45), (0.0, 0.5)], x, y, h - 0.15, 10)
    # the porch: two posts and a little gable over the door
    ca, sa = math.cos(door), math.sin(door)
    px, py = x + ca * (r + 0.5), y + sa * (r + 0.5)
    na, nb = -sa, ca
    for s in (-1, 1):
        beam_between('post', (px + na * s * 0.5, py + nb * s * 0.5, -0.2), (px + na * s * 0.5, py + nb * s * 0.5, 1.35), 0.06, 0.05, 6)
    for s in (-1, 1):
        bkit.thatch_slope('thatch', (px + na * s * 0.8 + ca * 0.4, py + nb * s * 0.8 + sa * 0.4, 1.1), (px + na * s * 0.8 - ca * 1.0, py + nb * s * 0.8 - sa * 1.0, 1.5),
                          (px - ca * 1.0, py - sa * 1.0, 1.95), (px + ca * 0.4, py + sa * 0.4, 1.7), layers=2, thick=0.15, seg=2, rng=rng)
    box('hole', x + ca * (r + 0.14), y + sa * (r + 0.14), 0.5, 0.05, 0.8, 0.95, rz=door)


def store(x, y, w=3.0, floor=1.2, rz=0.0):
    c, s = math.cos(rz), math.sin(rz)
    R = lambda u, v: (x + u * c - v * s, y + u * s + v * c)
    for u in (-w / 2, w / 2):
        for v in (-w / 2, w / 2):
            p = R(u, v)
            beam_between('post', (p[0], p[1], -0.3), (p[0], p[1], floor + 1.3), 0.1, 0.09, 8)
    box('board', x, y, floor, w + 0.3, w + 0.3, 0.1, rz=rz)
    box('wall', x, y, floor + 0.6, w - 0.1, w - 0.1, 1.1, rz=rz)
    a, b = R(-w / 2 - 0.5, -w / 2 - 0.5), R(w / 2 + 0.5, -w / 2 - 0.5)
    cc, d = R(w / 2 + 0.5, 0), R(-w / 2 - 0.5, 0)
    bkit.thatch_slope('thatch', (a[0], a[1], floor + 1.05), (b[0], b[1], floor + 1.05), (cc[0], cc[1], floor + 2.4), (d[0], d[1], floor + 2.4), layers=3, thick=0.2, seg=6, rng=rng)
    a, b = R(w / 2 + 0.5, w / 2 + 0.5), R(-w / 2 - 0.5, w / 2 + 0.5)
    cc, d = R(-w / 2 - 0.5, 0), R(w / 2 + 0.5, 0)
    bkit.thatch_slope('thatch', (a[0], a[1], floor + 1.05), (b[0], b[1], floor + 1.05), (cc[0], cc[1], floor + 2.4), (d[0], d[1], floor + 2.4), layers=3, thick=0.2, seg=6, rng=rng)
    p = R(0, -w / 2 - 1.2)
    q = R(0, -w / 2 - 0.1)
    beam_between('post', (p[0], p[1], 0.0), (q[0], q[1], floor), 0.1, 0.09, 6)


# ------------------------------------------------------------------ three groups of houses round their yards
GROUPS = [(-18.0, 4.0, 6), (6.0, 10.0, 6), (16.0, -12.0, 5)]   # keep the same as GROUPS in tamla.ts
for (gx, gy, n) in GROUPS:
    R = 9.5
    for i in range(n):
        a = i / n * math.tau + rng.uniform(-0.15, 0.15)
        hx, hy = gx + math.cos(a) * R, gy + math.sin(a) * R
        roundhouse(hx, hy, rng.uniform(2.2, 2.8), rng.uniform(2.9, 3.4), door=a + math.pi)
    # the yard's hearth, grinding slabs and pots
    lathe('stone', [(0.0, 0.0), (0.55, 0.0), (0.6, 0.12), (0.45, 0.14), (0.0, 0.05)], gx, gy, 0.0, 10)
    lathe('ash', [(0.0, 0.09), (0.42, 0.09), (0.0, 0.13)], gx, gy, 0.0, 10)
    for k in range(2):
        box('stone', gx + 2.2 + k * 0.9, gy - 1.6, 0.08, 0.6, 0.35, 0.16, rz=rng.uniform(-0.4, 0.4))
        box('stone', gx + 2.2 + k * 0.9, gy - 1.6, 0.21, 0.2, 0.12, 0.08, rz=rng.uniform(-0.4, 0.4))
    for k in range(3):
        x, y = gx - 2 + k * 0.55, gy + 2.2
        lathe('pot', [(0.0, 0.0), (0.08, 0.0), (0.16, 0.12), (0.18, 0.28), (0.15, 0.4), (0.17, 0.44), (0.0, 0.42)], x, y, 0.0, 12)
    # storage pits beside the yard, lidded with boards
    for k in range(2):
        a = rng.uniform(0, math.tau)
        x, y = gx + math.cos(a) * 4.5, gy + math.sin(a) * 4.5
        cyl('hole', x, y, -0.02, 0.02, 0.55, 0.55, 12)
        box('board', x + 0.15, y, 0.04, 0.9, 0.35, 0.04, rz=a)

# ------------------------------------------------------------------ raised stores, the well
for (x, y, rz) in ((-4.0, -4.0, 0.2), (-1.0, -6.5, 0.1), (28.0, -2.0, -0.2)):
    store(x, y, 3.0, 1.2, rz)
WX, WY = 4.0, -2.0
for i in range(14):
    a = i / 14 * math.tau
    box('stone', WX + math.cos(a) * 0.85, WY + math.sin(a) * 0.85, 0.15, 0.42, 0.3, 0.32, rz=a)
cyl('water', WX, WY, -0.4, -0.35, 0.7, 0.7, 16)
lathe('pot', [(0.0, 0.0), (0.1, 0.0), (0.2, 0.15), (0.2, 0.32), (0.1, 0.45), (0.12, 0.5), (0.0, 0.48)], WX + 1.3, WY + 0.3, 0.0, 12)


# ------------------------------------------------------------------ pens: cattle and pigs, the pigs modelled here
def pen(x, y, w, d):
    for (a, b) in (((x - w / 2, y - d / 2), (x + w / 2, y - d / 2)), ((x + w / 2, y - d / 2), (x + w / 2, y + d / 2)),
                   ((x + w / 2, y + d / 2), (x - w / 2, y + d / 2)), ((x - w / 2, y + d / 2), (x - w / 2, y - d / 2))):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = int(L / 1.4) + 1
        for i in range(n + 1):
            t = i / n
            px, py = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            beam_between('post', (px, py, -0.2), (px, py, 1.1), 0.05, 0.045, 6)
        for z in (0.35, 0.7, 1.0):
            beam_between('wattle', (a[0], a[1], z), (b[0], b[1], z), 0.045, 0.045, 5)


def pig(x, y, rz, s=1.0):
    c, sn = math.cos(rz), math.sin(rz)
    P = lambda u, v=0.0, z=0.0: (x + (u * c - v * sn) * s, y + (u * sn + v * c) * s, z * s)
    beam_between('pig', P(-0.38, 0, 0.42), P(0.3, 0, 0.44), 0.24 * s, 0.22 * s, 12)
    lathe('pig', [(0.0, -0.24), (0.18, -0.2), (0.24, 0.0), (0.18, 0.2), (0.0, 0.24)], *P(-0.38, 0, 0.42), 10)
    beam_between('pig', P(0.32, 0, 0.46), P(0.62, 0, 0.38), 0.17 * s, 0.08 * s, 10)
    for (u, v) in ((-0.3, -0.12), (-0.3, 0.12), (0.22, -0.12), (0.22, 0.12)):
        beam_between('pig', P(u, v, 0.3), P(u, v, 0.0), 0.05 * s, 0.04 * s, 6)
    for v in (-0.08, 0.08):
        box('pig', *P(0.42, v, 0.6), 0.06 * s, 0.03 * s, 0.1 * s, rz=rz)


pen(-8.0, -20.0, 10.0, 7.0)          # the cattle pen; the cattle are the stage's oxen
pen(10.0, -24.0, 6.0, 5.0)           # the pig pen
for k in range(4):
    pig(10.0 + rng.uniform(-2, 2), -24.0 + rng.uniform(-1.5, 1.5), rng.uniform(0, math.tau), rng.uniform(0.85, 1.05))
for k in range(2):
    beam_between('board', (8.0 + k * 2.6, -22.3, 0.15), (9.8 + k * 2.6, -22.3, 0.15), 0.12, 0.12, 6)  # troughs

# ------------------------------------------------------------------ the shore: the boat drawn up, nets on poles
SHORE_Y = 34.0           # keep the same as SHORE in tamla.ts (the stage's z = -SHORE_Y)
BX, BY = -6.0, SHORE_Y - 3.0
# a dugout with a plank added along each side, drawn up on rollers, its bow to the sea
L, Wd = 9.0, 1.1
# the hull: a log hollowed to a U, its ends left blunt, one plank pegged along each side
U = []
for i in range(13):
    a = math.pi + i / 12 * math.pi
    U.append((math.cos(a) * Wd / 2, 0.55 + math.sin(a) * 0.5))
for i in range(13):
    a = 2 * math.pi - i / 12 * math.pi
    U.append((math.cos(a) * (Wd / 2 - 0.07), 0.55 + math.sin(a) * 0.42))
bkit.extrude_profile('hull', [(u, v) for (u, v) in U], L, (BX, BY, 0.0), rz=0.0)
for s_ in (-1, 1):
    box('board', BX + s_ * (Wd / 2 - 0.02), BY, 0.72, 0.05, L * 0.92, 0.34)
for k in range(3):
    beam_between('board', (BX - Wd / 2 - 0.1, BY - 2.5 + k * 2.5, 0.75), (BX + Wd / 2 + 0.1, BY - 2.5 + k * 2.5, 0.75), 0.04, 0.04, 6)
for k in range(3):
    beam_between('post', (BX - 1.0, BY - 3 + k * 3, 0.08), (BX + 1.0, BY - 3 + k * 3, 0.08), 0.08, 0.08, 8)
for s in (-1, 1):
    beam_between('post', (BX + s * 0.25, BY + 1.0, 0.8), (BX + s * 0.4, BY + 5.0, 1.6), 0.035, 0.03, 6)  # oars laid in
# nets hung to dry on a pole frame, with stone sinkers along the foot
NX, NY = 6.0, SHORE_Y - 6.0
for k in range(4):
    beam_between('post', (NX + k * 2.0, NY, -0.3), (NX + k * 2.0, NY, 2.1), 0.05, 0.045, 6)
beam_between('post', (NX - 0.2, NY, 2.0), (NX + 6.2, NY, 2.0), 0.04, 0.04, 6)
box('net', NX + 3.0, NY, 1.3, 6.0, 0.02, 1.4)
for k in range(16):
    lathe('stone', [(0.0, -0.04), (0.04, -0.03), (0.045, 0.0), (0.03, 0.03), (0.0, 0.035)], NX + 0.2 + k * 0.38, NY, 0.56, 6)
# shells heaped by the work place on the shore
for k in range(40):
    x, y = 14.0 + rng.uniform(-1.5, 1.5), SHORE_Y - 5.0 + rng.uniform(-1, 1)
    lathe('shell', [(0.0, 0.0), (0.05, 0.0), (0.06, 0.02), (0.0, 0.03)], x, y, rng.uniform(0, 0.25), 8, a0=rng.random())

# ------------------------------------------------------------------ dolmens apart to the south
for (x, y, rz) in ((-14.0, -40.0, 0.3), (2.0, -44.0, -0.2), (14.0, -39.0, 0.9)):
    c, s = math.cos(rz), math.sin(rz)
    for (u, v) in ((-0.8, -0.6), (0.8, -0.6), (-0.8, 0.6), (0.8, 0.6), (0.0, 0.9), (0.0, -0.9)):
        lathe('basalt', [(0.0, -0.1), (0.28, -0.1), (0.32, 0.25), (0.26, 0.5), (0.0, 0.55)], x + u * c - v * s, y + u * s + v * c, 0.0, 7, a0=rng.random())
    box('basalt', x, y, 0.75, 2.9, 2.1, 0.45, rz=rz, rx=rng.uniform(-0.05, 0.05))

# ------------------------------------------------------------------ materials
bkit.thatch(M, 'thatch')
bkit.timber(M, 'post', (0.12, 0.08, 0.05), (0.25, 0.17, 0.1), axis='Z')
bkit.timber(M, 'board', (0.15, 0.1, 0.065), (0.3, 0.21, 0.13), axis='X')
bkit.timber(M, 'hull', (0.14, 0.09, 0.05), (0.3, 0.2, 0.11), axis='Y')
bkit.plaster(M, 'wall', (0.42, 0.34, 0.24), (0.52, 0.43, 0.31), stain=(0.25, 0.2, 0.13))
nt, b = make(M, 'stone', 0.9)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 8, 5, c), [(0.3, (0.2, 0.19, 0.17)), (0.7, (0.33, 0.31, 0.28))]), b.inputs['Base Color'])
nt, b = make(M, 'basalt', 0.92)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 6, 5, c), [(0.3, (0.06, 0.06, 0.06)), (0.7, (0.14, 0.135, 0.13))]), b.inputs['Base Color'])
bkit.bump(nt, b, bkit.voronoi(nt, 25, c) if hasattr(bkit, 'voronoi') else noise(nt, 25, 4, c), 0.6, 0.02)
nt, b = make(M, 'ash', 0.95)
b.inputs['Base Color'].default_value = (0.12, 0.11, 0.1, 1)
nt, b = make(M, 'pot', 0.85)
link(nt, ramp(nt, noise(nt, 10, 4, coord(nt)), [(0.3, (0.38, 0.22, 0.13)), (0.7, (0.5, 0.31, 0.19))]), b.inputs['Base Color'])
nt, b = make(M, 'wattle', 0.95)
link(nt, ramp(nt, noise(nt, 30, 3, coord(nt)), [(0.3, (0.22, 0.16, 0.09)), (0.7, (0.34, 0.26, 0.15))]), b.inputs['Base Color'])
nt, b = make(M, 'pig', 0.85)
link(nt, ramp(nt, noise(nt, 6, 4, coord(nt)), [(0.4, (0.05, 0.045, 0.045)), (0.7, (0.11, 0.09, 0.085))]), b.inputs['Base Color'])
nt, b = make(M, 'net', 0.95)
link(nt, ramp(nt, noise(nt, 80, 2, coord(nt)), [(0.45, (0.1, 0.08, 0.05)), (0.55, (0.45, 0.38, 0.25))]), b.inputs['Base Color'])
nt, b = make(M, 'shell', 0.6)
b.inputs['Base Color'].default_value = (0.75, 0.7, 0.62, 1)
nt, b = make(M, 'water', 0.08)
b.inputs['Base Color'].default_value = (0.03, 0.035, 0.035, 1)
bkit.flat(M, 'hole', (0.012, 0.01, 0.009))
for name, (_m, nt, b) in M.items():
    for lk in list(b.inputs['Roughness'].links):
        nt.links.remove(lk)
    b.inputs['Roughness'].default_value = bkit.ROUGH[name]

VIEWS = (((40, -50, 26), (0, 0, 1.0), 30), ((-10, -4, 1.7), (-18, 4, 1.4), 36), ((-2, 22, 2.0), (-6, 31, 0.6), 34))
SIZES = {'thatch': 1.0, 'post': 0.5, 'board': 0.25, 'hull': 0.125, 'wall': 0.25, 'stone': 0.25, 'basalt': 0.25, 'ash': 0.03125,
         'pot': 0.0625, 'wattle': 0.125, 'pig': 0.0625, 'net': 0.125, 'shell': 0.03125, 'water': 0.03125, 'hole': 0.03125}
bkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.0, ground=0.0, pbr=True)
