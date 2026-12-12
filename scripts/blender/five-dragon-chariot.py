"""
The Five-Dragon Chariot of Haemosu (오룡거, 五龍車), modelled in Blender: the sun's car, two-wheeled, its
front a fan of five great dragon heads in the five colours, a parasol of crimson silk over the god.
The car 1.4 m wide and 1.45 m deep, the wheels 1.4 m high, the centre dragon's crest 3.2 m over the ground.

    ~/blender/blender -b --python scripts/blender/five-dragon-chariot.py -- \
        static/models/vehicles/five-dragon-chariot.glb [--preview <png>] [--quick]

RECORD: the Samguk Yusa (Northern Buyeo) has the Lord of Heaven come down at Heulseunggol riding a chariot
of five dragons (乘五龍車); Yi Gyubo's Lay of King Dongmyeong (1193), from the lost Old History of the
Three Kingdoms, has Haemosu come down in it every morning with a hundred followers on white swans and go
back up at evening. The three-legged crow in the sun (삼족오) is Goguryeo's own: it is painted in the sun
disc of the Ohoe-bun tomb 4 and Gakjeo-chong ceilings.
READING: two wheels, a car open at the back and high in front, studs and openwork in gilt bronze: the
fittings are those of Goguryeo and Gaya horse gear and the Silla crowns (cut-through gold sheet, spangles
on wire), the wheels many-spoked as in the Deokheung-ri murals.
INVENTION: everything else. The record gives the chariot no form. The five dragons are worked into the
car instead of harnessed to it: five necks rise from the breastwork, each head in one of the five
colours (오방색: blue east, red south, yellow centre, white west, black north), the yellow one in the
middle and highest, holding the flaming pearl. The crow in the sun on the breastwork, the cloud windows,
the parasol and the streaming gold ribbons are the chronicle's.

Z is up, the car faces -Y, the wheels stand on z = 0, the origin under the axle (three.js: y up, the car to +z).
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import vkit  # noqa: E402
import dragonkit as dk  # noqa: E402
from dragonkit import ttube, curve_pts, plate, stud, disc  # noqa: E402
from bkit import box, sweep, part, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, grid_surface  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()

TAU = dk.TAU


# ------------------------------------------------------------------ helpers
def cloud_window(cs, cv, w, h, n=28):
    """A ruyi cloud: three lobes over a flat foot."""
    out = []
    for i in range(n):
        a = TAU * i / n
        r = 1 + 0.2 * max(0.0, math.cos(3 * (a - math.pi / 2))) * (1 if math.sin(a) > -0.2 else 0)
        out.append((cs + math.cos(a) * w * r, cv + math.sin(a) * h * r))
    return out


def petal_hole(cs, cv, r, n=24, lobes=8):
    return [(cs + math.cos(TAU * i / n) * r * (1 + 0.12 * math.cos(lobes * TAU * i / n)), cv + math.sin(TAU * i / n) * r * (1 + 0.12 * math.cos(lobes * TAU * i / n))) for i in range(n)]


# ------------------------------------------------------------------ the wheels: two, 1.4 m high, eighteen spokes
R = 0.7
TRACK = 0.94
SPOKES = 18


def lathe_x(name, profile, x0, cy, cz, seg=24, flip=1):
    bm = part(name).bm
    rings = []
    for (r, o) in profile:
        rings.append([bm.verts.new((x0 + flip * o, cy + r * math.cos(TAU * i / seg), cz + r * math.sin(TAU * i / seg))) for i in range(seg)])
    faces = []
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            f.smooth = True
            faces.append(f)
    bmesh.ops.recalc_face_normals(bm, faces=faces)


for sx in (-1, 1):
    x = sx * TRACK
    # the felloe: gold, a crimson-lacquered channel round its face, a gilt-bronze tyre studded outside
    lathe_x('gold', [(R - 0.02, -0.05), (R - 0.02, 0.05), (R - 0.13, 0.045), (R - 0.13, -0.045), (R - 0.02, -0.05)], x, 0, R, 96)
    for side in (-1, 1):
        lathe_x('crimson', [(R - 0.045, side * 0.051), (R - 0.105, side * 0.047), (R - 0.105, side * 0.049), (R - 0.045, side * 0.053)], x, 0, R, 96)
    lathe_x('gilt', [(R - 0.02, -0.054), (R, -0.05), (R, 0.05), (R - 0.02, 0.054)], x, 0, R, 96)
    for k in range(36):
        a = TAU * (k + 0.5) / 36
        n = Vector((0, math.cos(a), math.sin(a)))
        stud('gilt', Vector((x, 0, R)) + n * R, n, 0.016, 8)
    # small suns between the spokes on the felloe's face
    for k in range(SPOKES):
        a = TAU * (k + 0.5) / SPOKES
        for side in (-1, 1):
            stud('gold', Vector((x + side * sx * 0.056, math.cos(a) * (R - 0.075), R + math.sin(a) * (R - 0.075))), (side * sx, 0, 0), 0.014, 8)
    # the spokes: turned, swelling to the nave, dished outward, a ring where each meets the felloe
    for k in range(SPOKES):
        a = TAU * k / SPOKES
        c, s = math.cos(a), math.sin(a)
        inner = Vector((x - sx * 0.04, c * 0.14, R + s * 0.14))
        outer = Vector((x, c * (R - 0.12), R + s * (R - 0.12)))
        beam_between('gold', inner, outer, 0.024, 0.016, 8)
        beam_between('gilt', outer - (outer - inner).normalized() * 0.03, outer - (outer - inner).normalized() * 0.005, 0.022, 0.022, 8)
        beam_between('gilt', inner + (outer - inner).normalized() * 0.04, inner + (outer - inner).normalized() * 0.065, 0.03, 0.03, 8)
    # the nave: a turned barrel, a skirt of lotus petals round its inner end, a sun on its cap
    lathe_x('gold', [(0.0, -0.2), (0.07, -0.2), (0.11, -0.13), (0.15, -0.05), (0.16, 0.0), (0.15, 0.05), (0.12, 0.12), (0.095, 0.17), (0.0, 0.17)], x, 0, R, 32, sx)
    for o in (-0.13, -0.05, 0.05, 0.12):
        r = 0.115 if abs(o) > 0.1 else 0.155
        lathe_x('gilt', [(r, o - 0.01), (r + 0.008, o - 0.008), (r + 0.008, o + 0.008), (r, o + 0.01)], x, 0, R, 32, sx)
    for k in range(12):
        a = TAU * k / 12
        n = Vector((0, math.cos(a), math.sin(a)))
        pts = [Vector((x - sx * (0.12 + 0.07 * t), 0, R)) + n * (0.115 + 0.05 * math.sin(t * 2.4)) for t in [i / 6 for i in range(7)]]
        ttube('gold', pts, [0.012 + 0.026 * math.sin(math.pi * min(1, i / 6 * 0.95 + 0.05)) for i in range(7)], 6, flat=0.35, ref=n)
    disc('gold', Vector((x + sx * 0.175, 0, R)), (sx, 0, 0), 0.09, 0.012, 40)
    for k in range(16):
        a = TAU * k / 16
        tip = Vector((x + sx * 0.178, math.cos(a) * 0.125, R + math.sin(a) * 0.125))
        base = Vector((x + sx * 0.178, math.cos(a) * 0.088, R + math.sin(a) * 0.088))
        beam_between('gold', base, tip, 0.014, 0.003, 4)
    stud('gem', Vector((x + sx * 0.182, 0, R)), (sx, 0, 0), 0.035, 16)
    # the linchpin through the axle's end, outside the nave
    box('iron', x + sx * 0.22, 0, R, 0.016, 0.03, 0.16)
# the axle, and its iron caps
beam_between('iron', (-TRACK - 0.24, 0, R), (TRACK + 0.24, 0, R), 0.045, 0.045, 16)

# ------------------------------------------------------------------ the car: open at the back, its sides sweeping round into a high breastwork
W = 0.7           # half the car's width
YB = 0.58         # the back edge
YC = -0.18        # where the sides begin to round into the front
FLOOR = 0.86
STRAIGHT = YB - YC
L_ARC = math.pi * W
LTOT = 2 * STRAIGHT + L_ARC


def plan(s):
    """A point round the car's edge (top view) and its outward normal, s from the back-left corner."""
    if s <= STRAIGHT:
        return Vector((-W, YB - s, 0)), Vector((-1, 0, 0))
    if s >= STRAIGHT + L_ARC:
        q = s - STRAIGHT - L_ARC
        return Vector((W, YC + q, 0)), Vector((1, 0, 0))
    a = math.pi * (s - STRAIGHT) / L_ARC          # 0 at the left, pi/2 at the front, pi at the right
    n = Vector((-math.cos(a), -math.sin(a), 0))
    return Vector((0, YC, 0)) + n * W, n


def wall_h(s):
    """The wall's height over the floor: low at the open back, high at the breastwork."""
    t = math.sin(math.pi * s / LTOT)
    return 0.42 + 0.58 * t ** 2.2


def wall_xf(s, v, w):
    p, n = plan(s)
    return p + n * w + Vector((0, 0, FLOOR + v))


# the outer wall: gold sheet cut through with two registers of windows
NW = 160
outline = [(s, -0.03) for s in [LTOT * i / NW for i in range(NW + 1)]] + [(s, wall_h(s)) for s in [LTOT * (NW - i) / NW for i in range(NW + 1)]]
holes = []
SUN_S = LTOT / 2
k = 0
s = 0.22
while s < LTOT - 0.2:
    if abs(s - SUN_S) > 0.42:
        holes.append(cloud_window(s, 0.17, 0.085, 0.055))
        if wall_h(s) > 0.55:
            holes.append(petal_hole(s, wall_h(s) - 0.13, 0.042))
    s += 0.255
plate('gold', outline, holes, 0.024, wall_xf)
# raised gilt frames round every window, on the outer face
for hole in holes:
    cs = sum(p[0] for p in hole) / len(hole)
    cv = sum(p[1] for p in hole) / len(hole)
    ring = []
    for (s1, v1) in hole + [hole[0]]:
        d = Vector((s1 - cs, v1 - cv))
        d = d * (1 + 0.012 / max(d.length, 1e-4))
        ring.append(wall_xf(cs + d.x, cv + d.y, 0.016))
    sweep('gilt', ring, lambda i, r=ring: plan(cs)[1], [(math.cos(q * math.pi / 3) * 0.008, math.sin(q * math.pi / 3) * 0.008) for q in range(7)])
# the lining: crimson lacquer inside, seen through the windows
inner = []
for i in range(NW + 1):
    s = LTOT * i / NW
    h = wall_h(s) - 0.015
    inner.append([wall_xf(s, -0.02, -0.05), wall_xf(s, h, -0.05), wall_xf(s, h, -0.035), wall_xf(s, -0.02, -0.035), wall_xf(s, -0.02, -0.05)])
grid_surface('crimson', inner)
# the rim: a rolled gilt bead along the top of the wall, a cap of crimson lacquer over the lining
rim = [wall_xf(LTOT * i / NW, wall_h(LTOT * i / NW) + 0.006, -0.012) for i in range(NW + 1)]
sweep('gilt', rim, lambda i: plan(LTOT * i / NW)[1], [(math.cos(q * math.pi / 5) * 0.026, math.sin(q * math.pi / 5) * 0.02) for q in range(11)], caps=True)
# the foot: a gilt band of studs where the wall meets the floor
foot = [wall_xf(LTOT * i / NW, 0.0, 0.016) for i in range(NW + 1)]
sweep('gilt', foot, lambda i: plan(LTOT * i / NW)[1], [(-0.006, -0.03), (0.006, -0.03), (0.006, 0.03), (-0.006, 0.03), (-0.006, -0.03)], smooth=False)
for i in range(46):
    s = LTOT * (i + 0.5) / 46
    p, n = plan(s)
    stud('gilt', p + n * 0.024 + Vector((0, 0, FLOOR)), n, 0.014, 8)
    if 0.2 < s < LTOT - 0.2 and abs(s - SUN_S) > 0.42:
        stud('gilt', p + n * 0.016 + Vector((0, 0, FLOOR + wall_h(s) - 0.045)), n, 0.009, 6)
# cloud scrolls in relief between the lower windows: a pair of coils back to back
s = 0.22 + 0.255 / 2
while s < LTOT - 0.3:
    if abs(s - SUN_S) > 0.5:
        for side in (-1, 1):
            pts = []
            for i in range(25):
                t = i / 24
                a = t * 1.7 * TAU
                rr = 0.034 * (1 - t * 0.8)
                pts.append(wall_xf(s + side * (0.026 + math.cos(a) * rr), 0.2 + math.sin(a) * rr * side, 0.017))
            ttube('gold', pts, [0.007 * (1 - 0.6 * i / 24) for i in range(25)], 5, close_tip=False)
    s += 0.255
# the back posts: where the walls end at the open back, a gilt post with a lotus-bud finial
for sx in (-1, 1):
    p = Vector((sx * W, YB, 0))
    h = wall_h(0)
    beam_between('gilt', (p.x, p.y, FLOOR - 0.04), (p.x, p.y, FLOOR + h + 0.06), 0.03, 0.03, 12)
    bkit.lathe('gold', [(0.0, 0.0), (0.04, 0.0), (0.055, 0.04), (0.05, 0.09), (0.03, 0.13), (0.0, 0.16)], p.x, p.y, FLOOR + h + 0.06, 16)

# ------------------------------------------------------------------ the floor, the frame under it, the step, a cushion
fl = [(plan(LTOT * i / 64)[0].x, plan(LTOT * i / 64)[0].y) for i in range(65)] + [(-W, YB)]
plate('crimson', [(x2, y2) for (x2, y2) in fl[:-1]], [], 0.05, lambda a, b, c: Vector((a, b, FLOOR - 0.025 + c)), smooth=False)
# gold border round the floor's edge, under the wall foot
edge = [plan(LTOT * i / 96)[0] + Vector((0, 0, FLOOR - 0.04)) for i in range(97)]
sweep('gold', edge, lambda i: plan(LTOT * i / 96)[1], [(-0.004, -0.02), (0.022, -0.02), (0.022, 0.02), (-0.004, 0.02), (-0.004, -0.02)], smooth=False)
# the frame: two long bearers on the axle, cross bearers, all crimson lacquer bound in gold
for sx in (-1, 1):
    box('crimson', sx * 0.42, (YB + YC - W) / 2, FLOOR - 0.1, 0.09, YB - YC + W - 0.1, 0.1)
    for y in (YB - 0.1, 0.0, -0.5):
        box('gold', sx * 0.42, y, FLOOR - 0.1, 0.1, 0.045, 0.11)
    # the bearer sits on the axle in a gilt saddle
    box('gilt', sx * 0.42, 0, R + 0.05, 0.13, 0.12, 0.06)
for y in (YB - 0.12, 0.25, -0.25, -0.7):
    box('crimson', 0, y, FLOOR - 0.065, 2 * W - 0.25, 0.07, 0.04)
# a step at the open back, hung on two gilt straps
box('gold', 0, YB + 0.17, FLOOR - 0.3, 0.52, 0.2, 0.035)
for sx in (-1, 1):
    box('gilt', sx * 0.22, YB + 0.08, FLOOR - 0.17, 0.035, 0.035, 0.26)
for i in range(7):
    stud('gilt', Vector((-0.21 + i * 0.07, YB + 0.27, FLOOR - 0.3)), (0, 1, 0), 0.01, 6)
# the cushion the god stands behind: crimson silk brocade, piped in gold, a tassel at each corner
cx0, cy0, cz0 = 0, 0.32, FLOOR + 0.05
cw, cd, ch = 0.96, 0.42, 0.09
verts = box('silk', cx0, cy0, cz0, cw, cd, ch)
pipe = [Vector((cx0 + a * cw / 2, cy0 + b * cd / 2, cz0 + ch / 2)) for (a, b) in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))]
sweep('gold', pipe, (0, 0, 1), [(math.cos(q * math.pi / 3) * 0.009, math.sin(q * math.pi / 3) * 0.009) for q in range(7)])
for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
    c = Vector((cx0 + a * cw / 2, cy0 + b * cd / 2, cz0 + ch / 2))
    beam_between('gold', c, c + Vector((a * 0.02, b * 0.02, -0.03)), 0.012, 0.02, 8)
    bkit.cyl('gold', c.x + a * 0.02, c.y + b * 0.02, c.z - 0.13, c.z - 0.03, 0.028, 0.012, 10)

# ------------------------------------------------------------------ the sun on the breastwork, the three-legged crow in it
sp, sn = plan(SUN_S)
SUNC = sp + sn * 0.03 + Vector((0, 0, FLOOR + 0.5))
disc('gold', SUNC, sn, 0.27, 0.03, 56)
# a ring of flames round the disc
for k in range(24):
    a = TAU * k / 24
    d = Vector((math.cos(a), 0, math.sin(a)))
    base = SUNC + d * 0.25 + sn * 0.005
    tip = SUNC + d * (0.36 if k % 2 == 0 else 0.32) + sn * 0.005
    side = Vector((-math.sin(a), 0, math.cos(a)))
    pts = [base, base.lerp(tip, 0.5) + side * 0.02, tip]
    ttube('gold', pts, [0.03, 0.02, 0.004], 5, flat=0.3, ref=sn)
sweep('gilt', [SUNC + Vector((math.cos(TAU * i / 64) * 0.255, 0, math.sin(TAU * i / 64) * 0.255)) + sn * 0.018 for i in range(65)], (0, 1, 0),
      [(math.cos(q * math.pi / 4) * 0.012, math.sin(q * math.pi / 4) * 0.012) for q in range(9)])
sweep('gilt', [SUNC + Vector((math.cos(TAU * i / 64) * 0.2, 0, math.sin(TAU * i / 64) * 0.2)) + sn * 0.018 for i in range(65)], (0, 1, 0),
      [(math.cos(q * math.pi / 4) * 0.005, math.sin(q * math.pi / 4) * 0.005) for q in range(9)])
# the crow: a black silhouette in low relief, crested, wings half open, three legs
CROW = [(-0.13, 0.02), (-0.09, 0.06), (-0.04, 0.07), (0.0, 0.11), (0.05, 0.16), (0.07, 0.13), (0.05, 0.09), (0.07, 0.07),
        (0.1, 0.085), (0.13, 0.08), (0.15, 0.065), (0.12, 0.055), (0.1, 0.035), (0.06, 0.01), (0.03, -0.03), (-0.01, -0.06),
        (-0.06, -0.05), (-0.12, -0.08), (-0.15, -0.07), (-0.1, -0.03)]
plate('black', CROW, [], 0.014, lambda a, b, c: SUNC + sn * (0.024 + c) + Vector((sn.y * a * 1.25, 0, b * 1.25)))
for k in (-1, 0, 1):
    a0 = Vector((sn.y * (0.0 + k * 0.03), 0, -0.04)) * 1.25
    beam_between('black', SUNC + sn * 0.026 + a0, SUNC + sn * 0.026 + a0 + Vector((sn.y * k * 0.02, 0, -0.07)), 0.006, 0.005, 5)
stud('gem', SUNC + sn * 0.03 + Vector((sn.y * 0.1, 0, 0.1)) * 1.25, sn, 0.01, 8)

# ------------------------------------------------------------------ the five dragons
DRAGONS = (
    # name,         plan angle (0 left, pi/2 front), neck rise, reach, head length
    ('dragonBlue', 0.28 * math.pi, 1.0, 0.62, 0.42),
    ('dragonRed', 0.39 * math.pi, 1.18, 0.6, 0.44),
    ('dragonYellow', 0.5 * math.pi, 1.42, 0.62, 0.52),
    ('dragonWhite', 0.61 * math.pi, 1.18, 0.6, 0.44),
    ('dragonBlack', 0.72 * math.pi, 1.0, 0.62, 0.42),
)


def dragon(name, ang, rise, reach, K):
    n = Vector((-math.cos(ang), -math.sin(ang), 0))
    base = Vector((0, YC, 0)) + n * (W - 0.03)
    base.z = FLOOR + wall_h(STRAIGHT + ang / math.pi * L_ARC) - 0.04
    up = Vector((0, 0, 1))
    # the neck: up out of the rim, back a little, then out and forward in an S
    ctrl = [base - up * 0.05, base + up * 0.25 * rise - n * 0.04, base + up * 0.58 * rise - n * 0.02,
            base + up * 0.84 * rise + n * reach * 0.35, base + up * 0.95 * rise + n * reach * 0.75, base + up * 0.97 * rise + n * reach]
    neck = curve_pts(ctrl, 40)
    rad = [K * (0.3 - 0.1 * (i / 40) ** 0.8) for i in range(41)]
    dk.dragon(name, 'mane' + name[6:], neck, rad, n + up * 0.12, K, pearl=(name == 'dragonYellow'))
    # a gilt collar where the neck comes out of the rim, set with gems
    ttube('gilt', [base + up * 0.02, base + up * 0.1], [rad[0] * 1.25, rad[0] * 1.15], 20, close_tip=False)
    for k2 in range(10):
        a = TAU * k2 / 10
        d = Vector((math.cos(a), math.sin(a), 0))
        stud('gem' if k2 % 2 == 0 else 'gilt', base + up * 0.06 + d * rad[0] * 1.2, d, 0.014, 8)


for d in DRAGONS:
    dragon(*d)

# ------------------------------------------------------------------ the parasol over the god: crimson silk on gold ribs, a fringe of spangles
PX, PY = 0, 0.36
PZ0, PZ1 = FLOOR, FLOOR + 2.05
beam_between('gold', (PX, PY, PZ0), (PX, PY, PZ1 + 0.18), 0.025, 0.022, 12)
for z in (PZ0 + 0.35, PZ0 + 0.9, PZ0 + 1.45):
    bkit.lathe('gilt', [(0.0, -0.025), (0.034, -0.02), (0.04, 0.0), (0.034, 0.02), (0.0, 0.025)], PX, PY, z, 16)
box('gilt', PX, PY, PZ0 + 0.03, 0.14, 0.14, 0.06)
PR = 0.95
NR = 16
rows = []
for j in range(9):
    t = j / 8
    rr = PR * t
    z = PZ1 + 0.28 * (1 - t ** 1.4) + 0.02
    rows.append([Vector((PX + math.cos(TAU * i / 64) * rr, PY + math.sin(TAU * i / 64) * rr, z - 0.03 * math.cos(NR * TAU * i / 64) * t * t)) for i in range(65)])
grid_surface('silk', rows)
grid_surface('silk', [list(reversed(r)) for r in rows])
for i in range(NR):
    a = TAU * i / NR
    pts = [Vector((PX + math.cos(a) * PR * t, PY + math.sin(a) * PR * t, PZ1 + 0.28 * (1 - t ** 1.4) - 0.005 - 0.03 * t * t)) for t in [k / 8 for k in range(9)]]
    sweep('gold', pts, (0, 0, 1), [(math.cos(q * math.pi / 2) * 0.008, math.sin(q * math.pi / 2) * 0.008) for q in range(5)])
    # struts from the pole to the ribs
    beam_between('gold', (PX, PY, PZ1 - 0.42), (PX + math.cos(a) * PR * 0.5, PY + math.sin(a) * PR * 0.5, PZ1 + 0.18), 0.006, 0.006, 5)
rim = [Vector((PX + math.cos(TAU * i / 128) * PR, PY + math.sin(TAU * i / 128) * PR, PZ1 + 0.02 - 0.03 * math.cos(NR * TAU * i / 128))) for i in range(129)]
sweep('gilt', rim, (0, 0, 1), [(math.cos(q * math.pi / 3) * 0.014, math.sin(q * math.pi / 3) * 0.014) for q in range(7)])
for i in range(48):
    a = TAU * (i + 0.5) / 48
    top = Vector((PX + math.cos(a) * PR, PY + math.sin(a) * PR, PZ1 + 0.02 - 0.03 * math.cos(NR * a)))
    beam_between('gold', top, top - Vector((0, 0, 0.1)), 0.002, 0.002, 4)
    disc('gold', top - Vector((0, 0, 0.12)), (math.cos(a), math.sin(a), 0), 0.02, 0.003, 10)
bkit.lathe('gold', [(0.0, 0.0), (0.05, 0.0), (0.07, 0.05), (0.06, 0.12), (0.03, 0.18), (0.0, 0.24)], PX, PY, PZ1 + 0.28, 16)
stud('gem', Vector((PX, PY, PZ1 + 0.53)), (0, 0, 1), 0.03, 12)

# ------------------------------------------------------------------ the ribbons: gold silk streaming up and back from the back posts
for sx in (-1, 1):
    for k2, (lift, spread) in enumerate(((0.9, 0.3), (0.55, 0.55))):
        rows = []
        for i in range(31):
            t = i / 30
            c = Vector((sx * (W + spread * t), YB + 0.02 + 1.5 * t, FLOOR + wall_h(0) + 0.08 + lift * math.sin(t * 2.2) + 0.12 * math.sin(t * 9 + k2)))
            wd = 0.07 * (1 - 0.5 * t)
            tw = 0.6 * math.sin(t * 5 + k2 * 2)
            side = Vector((math.cos(tw), 0, math.sin(tw)))
            rows.append([c - side * wd, c + side * wd])
        grid_surface('ribbon', rows)
        grid_surface('ribbon', [list(reversed(r)) for r in rows])

# ------------------------------------------------------------------ materials
M = {}


dk.gold_mat(M, 'gold', (0.62, 0.38, 0.08), (0.9, 0.62, 0.17))
dk.gold_mat(M, 'gilt', (0.5, 0.29, 0.07), (0.74, 0.47, 0.14), 0.36, 0.5)
dk.gold_mat(M, 'horn', (0.66, 0.44, 0.13), (0.88, 0.68, 0.28), 0.3, 0.3)
dk.lacquer(M, 'crimson', (0.3, 0.025, 0.02), (0.42, 0.04, 0.03), (0.05, 0.01, 0.01))
dk.lacquer(M, 'black', (0.01, 0.009, 0.009), (0.025, 0.02, 0.02), (0.1, 0.07, 0.04), 0.3)
dk.small_parts(M)
COLOURS = {
    'Blue': ((0.03, 0.12, 0.38), (0.1, 0.3, 0.7)),
    'Red': ((0.36, 0.03, 0.02), (0.72, 0.11, 0.05)),
    'Yellow': ((0.55, 0.36, 0.03), (0.9, 0.7, 0.12)),
    'White': ((0.62, 0.6, 0.55), (0.9, 0.89, 0.84)),
    'Black': ((0.012, 0.012, 0.016), (0.07, 0.07, 0.085)),
}
for nm, (lo, hi) in COLOURS.items():
    dk.scales(M, 'dragon' + nm, lo, hi, tuple(x * 0.35 for x in lo) if nm != 'Black' else (0.3, 0.2, 0.06))
    dk.mane_mat(M, 'mane' + nm, lo, hi)
nt, b = make(M, 'iron', 0.5, 1.0)
link(nt, ramp(nt, noise(nt, 40, 4, coord(nt)), [(0.3, (0.07, 0.07, 0.075)), (0.7, (0.14, 0.14, 0.15))]), b.inputs['Base Color'])
# crimson silk brocade: cloud roundels woven in gold thread
nt, b = make(M, 'silk', 0.6)
c = coord(nt)
roundel = ramp(nt, bkit.voronoi(nt, 9, c, 'F1', 'Distance'), [(0.16, (1, 1, 1)), (0.2, (0, 0, 0))])
ground_c = ramp(nt, bkit.wave(nt, 160, 1, 2, c, 'Z'), [(0.0, (0.3, 0.02, 0.02)), (1.0, (0.45, 0.05, 0.04))])
link(nt, mix_rgb(nt, roundel, ground_c, (0.62, 0.42, 0.12)), b.inputs['Base Color'])
nt, b = make(M, 'ribbon', 0.45)
link(nt, ramp(nt, bkit.wave(nt, 60, 2, 2, coord(nt), 'Z'), [(0.0, (0.62, 0.42, 0.1)), (1.0, (0.88, 0.66, 0.22))]), b.inputs['Base Color'])
M = {k: v for k, v in M.items() if k in bkit.PARTS}

VIEWS = (((5.2, -6.0, 2.6), (0, -0.6, 1.7), 38), ((-3.2, -4.4, 3.4), (0, -1.0, 2.4), 45), ((4.6, 2.6, 1.9), (0, 0, 1.4), 38), ((0.6, -2.6, 3.0), (0, -1.6, 2.7), 40))
SIZES = {'gold': 1, 'gilt': 0.5, 'horn': 0.25, 'crimson': 0.5, 'black': 0.125, 'silk': 0.5, 'ribbon': 0.25, 'ivory': 0.125, 'tongue': 0.06,
         'gem': 0.06, 'pearl': 0.06, 'iron': 0.06}
for nm in COLOURS:
    SIZES['dragon' + nm] = 0.5
    SIZES['mane' + nm] = 0.25
vkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.35, ground=0.0,
            thin=('silk', 'ribbon'), solid=('gilt',),
            pbr=('gold', 'gilt', 'horn', 'crimson') + tuple('dragon' + n for n in COLOURS), pbr_scale=0.5)
