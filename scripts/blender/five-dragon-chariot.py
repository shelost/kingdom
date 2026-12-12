"""
The Five-Dragon Chariot of Haemosu (오룡거, 五龍車), modelled in Blender: the sun's car, two-wheeled, white
lacquer and gold, its high breastwork carved with the five dragons' heads coming out of it side by side,
the middle one largest, each in a gold ring. The car 1.4 m wide and 1.45 m deep, the wheels
1.4 m high, the breastwork 2.3 m over the ground.

    ~/blender/blender -b --python scripts/blender/five-dragon-chariot.py -- \
        static/models/vehicles/five-dragon-chariot.glb [--preview <png>] [--quick]

RECORD: the Samguk Yusa (Northern Buyeo) has the Lord of Heaven come down at Heulseunggol riding a chariot
of five dragons (乘五龍車); Yi Gyubo's Lay of King Dongmyeong (1193), from the lost Old History of the
Three Kingdoms, has Haemosu come down in it every morning with a hundred followers on white swans and go
back up at evening.
READING: two wheels, a car open at the back and high in front, studs and openwork in gilt bronze: the
fittings are those of Goguryeo and Gaya horse gear and the Silla crowns, the wheels many-spoked as in
the Deokheung-ri murals. White is the colour of Buyeo and of the sun at noon, as the chronicle dresses
Haemosu himself.
INVENTION: everything else. The record gives the chariot no form. Here the five dragons are not harnessed
to it but carved into it: five heads come out of the breastwork in relief, as faces out of a cliff,
white as the car, each ringed in gold with gold horns and a short gold mane pressed flat on the wall. The cloud windows down the sides and the streaming
gold ribbons are the chronicle's.

Z is up, the car faces -Y, the wheels stand on z = 0, the origin under the axle (three.js: y up, the car to +z).
"""
import math
import os
import sys
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import vkit  # noqa: E402
import dragonkit as dk  # noqa: E402
from dragonkit import ttube, curve_pts, plate, stud, disc  # noqa: E402
from bkit import box, sweep, part, make, link, noise, ramp, coord, mix_rgb, beam_between, grid_surface  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
TAU = dk.TAU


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
    # the felloe: gold, a white-lacquered channel round its face, a gilt-bronze tyre studded outside
    lathe_x('gold', [(R - 0.02, -0.05), (R - 0.02, 0.05), (R - 0.13, 0.045), (R - 0.13, -0.045), (R - 0.02, -0.05)], x, 0, R, 64)
    for side in (-1, 1):
        lathe_x('white', [(R - 0.045, side * 0.051), (R - 0.105, side * 0.047), (R - 0.105, side * 0.049), (R - 0.045, side * 0.053)], x, 0, R, 64)
    lathe_x('gilt', [(R - 0.02, -0.054), (R, -0.05), (R, 0.05), (R - 0.02, 0.054)], x, 0, R, 64)
    for k in range(16):
        a = TAU * (k + 0.5) / 16
        n = Vector((0, math.cos(a), math.sin(a)))
        stud('gilt', Vector((x, 0, R)) + n * R, n, 0.016, 6)
    # small suns between the spokes on the felloe's face
    for k in range(SPOKES):
        a = TAU * (k + 0.5) / SPOKES
        for side in (1,):
            stud('gold', Vector((x + side * sx * 0.056, math.cos(a) * (R - 0.075), R + math.sin(a) * (R - 0.075))), (side * sx, 0, 0), 0.014, 6)
    # the spokes: turned, swelling to the nave, dished outward, a ring where each meets the felloe
    for k in range(SPOKES):
        a = TAU * k / SPOKES
        c, s = math.cos(a), math.sin(a)
        inner = Vector((x - sx * 0.04, c * 0.14, R + s * 0.14))
        outer = Vector((x, c * (R - 0.12), R + s * (R - 0.12)))
        beam_between('gold', inner, outer, 0.024, 0.016, 6)
        beam_between('gilt', outer - (outer - inner).normalized() * 0.03, outer - (outer - inner).normalized() * 0.005, 0.022, 0.022, 8)
    # the nave: a turned barrel, a skirt of lotus petals round its inner end, a sun on its cap
    lathe_x('gold', [(0.0, -0.2), (0.07, -0.2), (0.11, -0.13), (0.15, -0.05), (0.16, 0.0), (0.15, 0.05), (0.12, 0.12), (0.095, 0.17), (0.0, 0.17)], x, 0, R, 24, sx)
    for o in (-0.13, -0.05, 0.05, 0.12):
        r = 0.115 if abs(o) > 0.1 else 0.155
        lathe_x('gilt', [(r, o - 0.01), (r + 0.008, o - 0.008), (r + 0.008, o + 0.008), (r, o + 0.01)], x, 0, R, 24, sx)
    for k in range(8):
        a = TAU * k / 8
        n = Vector((0, math.cos(a), math.sin(a)))
        pts = [Vector((x - sx * (0.12 + 0.07 * t), 0, R)) + n * (0.115 + 0.05 * math.sin(t * 2.4)) for t in [i / 6 for i in range(7)]]
        ttube('gold', pts, [0.012 + 0.026 * math.sin(math.pi * min(1, i / 6 * 0.95 + 0.05)) for i in range(7)], 6, flat=0.35, ref=n)
    disc('gold', Vector((x + sx * 0.175, 0, R)), (sx, 0, 0), 0.09, 0.012, 40)
    for k in range(16):
        a = TAU * k / 16
        tip = Vector((x + sx * 0.178, math.cos(a) * 0.125, R + math.sin(a) * 0.125))
        base = Vector((x + sx * 0.178, math.cos(a) * 0.088, R + math.sin(a) * 0.088))
        beam_between('gold', base, tip, 0.014, 0.003, 4)
    stud('pearl', Vector((x + sx * 0.182, 0, R)), (sx, 0, 0), 0.035, 12)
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
FRONT_S = LTOT / 2
FRONT = 0.95      # the breastwork, carved with the dragons, runs this far either way of the front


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
    return 0.42 + 1.02 * t ** 2.6


def wall_xf(s, v, w):
    p, n = plan(s)
    return p + n * w + Vector((0, 0, FLOOR + v))


# the wall: white lacquer, in panels; down the sides each panel is cut through with a cloud window and a
# sun-hole, across the front the panels are whole, for the dragons
SP = 0.255
cuts = [0.0] + [0.0925 + k * SP for k in range(15) if 0.0925 + k * SP < LTOT - 0.05] + [LTOT]
holes_all = []
for a, b in zip(cuts, cuts[1:]):
    c = (a + b) / 2
    holes = []
    if abs(c - FRONT_S) > FRONT and b - a > 0.2:
        holes.append(cloud_window(c, 0.17, 0.085, 0.055))
        if wall_h(c) > 0.55:
            holes.append(petal_hole(c, wall_h(c) - 0.13, 0.042))
    n_ = max(2, round((b - a) / 0.04))
    outline = [(a + (b - a) * i / n_, -0.03) for i in range(n_ + 1)] + [(b - (b - a) * i / n_, wall_h(b - (b - a) * i / n_)) for i in range(n_ + 1)]
    plate('white', outline, holes, 0.024, wall_xf, max_edge=0.05)
    holes_all += holes
# raised gold frames round every window, on the outer face
for hole in holes_all:
    cs = sum(p[0] for p in hole) / len(hole)
    cv = sum(p[1] for p in hole) / len(hole)
    ring = []
    for (s1, v1) in hole + [hole[0]]:
        d = Vector((s1 - cs, v1 - cv))
        d = d * (1 + 0.012 / max(d.length, 1e-4))
        ring.append(wall_xf(cs + d.x, cv + d.y, 0.016))
    sweep('gilt', ring, lambda i, c_=cs: plan(c_)[1], [(math.cos(q * math.pi / 2) * 0.008, math.sin(q * math.pi / 2) * 0.008) for q in range(5)])
# the lining: gold inside, glinting through the windows
NW = 96
inner = []
for i in range(NW + 1):
    s = LTOT * i / NW
    h = wall_h(s) - 0.015
    inner.append([wall_xf(s, -0.02, -0.05), wall_xf(s, h, -0.05), wall_xf(s, h, -0.035), wall_xf(s, -0.02, -0.035), wall_xf(s, -0.02, -0.05)])
grid_surface('gilt', inner)
# the rim: a rolled gold bead along the top of the wall
rim = [wall_xf(LTOT * i / NW, wall_h(LTOT * i / NW) + 0.006, -0.012) for i in range(NW + 1)]
sweep('gold', rim, lambda i: plan(LTOT * i / NW)[1], [(math.cos(q * math.pi / 3) * 0.03, math.sin(q * math.pi / 3) * 0.022) for q in range(7)], caps=True)
# a gold band along the foot, studded, and a row of small studs under the rim down the sides
foot = [wall_xf(LTOT * i / NW, 0.0, 0.016) for i in range(NW + 1)]
sweep('gold', foot, lambda i: plan(LTOT * i / NW)[1], [(-0.006, -0.035), (0.006, -0.035), (0.006, 0.035), (-0.006, 0.035), (-0.006, -0.035)], smooth=False)
for i in range(30):
    s = LTOT * (i + 0.5) / 30
    p, n = plan(s)
    stud('gilt', p + n * 0.024 + Vector((0, 0, FLOOR)), n, 0.015, 6)
    if 0.2 < s < LTOT - 0.2 and abs(s - FRONT_S) > FRONT:
        stud('gilt', p + n * 0.016 + Vector((0, 0, FLOOR + wall_h(s) - 0.045)), n, 0.01, 6)
# cloud scrolls in gold relief beside each lower window
for a, b in zip(cuts, cuts[1:]):
    c = (a + b) / 2
    if abs(c - FRONT_S) <= FRONT or b - a <= 0.2:
        continue
    for side in (-1, 1):
        pts = []
        for i in range(17):
            t = i / 16
            q = t * 1.7 * TAU
            rr = 0.03 * (1 - t * 0.8)
            pts.append(wall_xf(c + side * (0.115 + math.cos(q) * rr * 0.6), 0.36 + math.sin(q) * rr * side, 0.016))
        ttube('gold', pts, [0.0065 * (1 - 0.6 * i / 16) for i in range(17)], 4, close_tip=False)
# a band of gold cloud-scroll across the breastwork under the dragons, the length of the front
band = [wall_xf(FRONT_S + q, 0.38 + 0.03 * math.sin(q * 40), 0.016) for q in [(-FRONT + 2 * FRONT * i / 80) for i in range(81)]]
ttube('gold', band, [0.012] * 81, 5, close_tip=False)
for k in range(17):
    c = FRONT_S - FRONT + 0.06 + k * (2 * FRONT - 0.12) / 16
    pts = []
    for i in range(17):
        t = i / 16
        q = t * 1.6 * TAU
        rr = 0.05 * (1 - t * 0.78)
        pts.append(wall_xf(c + math.cos(q) * rr, 0.26 + math.sin(q) * rr, 0.016))
    ttube('gold', pts, [0.009 * (1 - 0.6 * i / 16) for i in range(17)], 4, close_tip=False)
# the back posts: where the walls end at the open back, a gold post with a lotus-bud finial
for sx in (-1, 1):
    p = Vector((sx * W, YB, 0))
    h = wall_h(0)
    beam_between('gold', (p.x, p.y, FLOOR - 0.04), (p.x, p.y, FLOOR + h + 0.06), 0.03, 0.03, 12)
    bkit.lathe('gold', [(0.0, 0.0), (0.04, 0.0), (0.055, 0.04), (0.05, 0.09), (0.03, 0.13), (0.0, 0.16)], p.x, p.y, FLOOR + h + 0.06, 12)

# ------------------------------------------------------------------ the floor, the frame under it, the step, a cushion
fl = [(plan(LTOT * i / 64)[0].x, plan(LTOT * i / 64)[0].y) for i in range(65)]
plate('white', fl, [], 0.05, lambda a, b, c: Vector((a, b, FLOOR - 0.025 + c)), smooth=False)
edge = [plan(LTOT * i / 96)[0] + Vector((0, 0, FLOOR - 0.04)) for i in range(97)]
sweep('gold', edge, lambda i: plan(LTOT * i / 96)[1], [(-0.004, -0.02), (0.022, -0.02), (0.022, 0.02), (-0.004, 0.02), (-0.004, -0.02)], smooth=False)
for sx in (-1, 1):
    box('white', sx * 0.42, (YB + YC - W) / 2, FLOOR - 0.1, 0.09, YB - YC + W - 0.1, 0.1)
    for y in (YB - 0.1, 0.0, -0.5):
        box('gold', sx * 0.42, y, FLOOR - 0.1, 0.1, 0.045, 0.11)
    box('gilt', sx * 0.42, 0, R + 0.05, 0.13, 0.12, 0.06)
for y in (YB - 0.12, 0.25, -0.25, -0.7):
    box('white', 0, y, FLOOR - 0.065, 2 * W - 0.25, 0.07, 0.04)
box('gold', 0, YB + 0.17, FLOOR - 0.3, 0.52, 0.2, 0.035)
for sx in (-1, 1):
    box('gilt', sx * 0.22, YB + 0.08, FLOOR - 0.17, 0.035, 0.035, 0.26)
for i in range(7):
    stud('gilt', Vector((-0.21 + i * 0.07, YB + 0.27, FLOOR - 0.3)), (0, 1, 0), 0.01, 6)
cx0, cy0, cz0 = 0, 0.32, FLOOR + 0.05
cw, cd, ch = 0.96, 0.42, 0.09
box('silk', cx0, cy0, cz0, cw, cd, ch)
pipe = [Vector((cx0 + a * cw / 2, cy0 + b * cd / 2, cz0 + ch / 2)) for (a, b) in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))]
sweep('gold', pipe, (0, 0, 1), [(math.cos(q * math.pi / 3) * 0.009, math.sin(q * math.pi / 3) * 0.009) for q in range(7)])
for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
    c = Vector((cx0 + a * cw / 2, cy0 + b * cd / 2, cz0 + ch / 2))
    bkit.cyl('gold', c.x + a * 0.02, c.y + b * 0.02, c.z - 0.13, c.z - 0.03, 0.028, 0.012, 8)

# ------------------------------------------------------------------ the five dragons, carved out of the breastwork
HEADS = (
    # plan angle (0 left, pi/2 front), height over the floor, head length
    (0.15 * math.pi, 0.78, 0.48),
    (0.33 * math.pi, 0.88, 0.54),
    (0.5 * math.pi, 0.95, 0.6),
    (0.67 * math.pi, 0.88, 0.54),
    (0.85 * math.pi, 0.78, 0.48),
)
SQUASH = 0.42
up = Vector((0, 0, 1))
for i, (ang, v, K) in enumerate(HEADS):
    s_at = STRAIGHT + ang / math.pi * L_ARC
    p, n = plan(s_at)
    O = p + Vector((0, 0, FLOOR + v)) + n * 0.04
    F = (n - up * 0.12).normalized()
    neck = [O - n * 0.16 + n * 0.04 * k for k in range(5)]
    rad = [K * 0.24] * 5
    before = {k: len(part(k).bm.verts) for k in ('dragon', 'gold', 'gilt', 'ivory', 'pearl')}
    dk.dragon('dragon', 'gold', neck, rad, F, K, faces=1250, pearl=False, spines=None, plates=None, horn='gold', whisker='gold',
              teeth='ivory', tongue='gilt', eye='gilt', manes=4, relief=-0.03 * K / 0.42, whiskers=False, mane_len=0.5)
    # press the whole head back into the wall, as a sculptor cuts relief: depth over the wall's face is squashed
    Wp = p + Vector((0, 0, FLOOR + v))
    for k, n0 in before.items():
        bm = part(k).bm
        bm.verts.ensure_lookup_table()
        for vv in bm.verts[n0:]:
            d = (vv.co - Wp).dot(n)
            if d > 0:
                vv.co -= n * d * (1 - SQUASH)
            elif d < -0.03:                          # nothing comes through the lining inside the car
                vv.co -= n * (d + 0.03)
    # a gold ring round where each head comes out of the wall
    ring = [O + (up * math.cos(q) + n.cross(up).normalized() * math.sin(q)) * K * 0.34 - n * 0.02 for q in [TAU * k / 40 for k in range(41)]]
    ttube('gold', ring, [0.012] * 41, 5, close_tip=False)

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
dk.lacquer(M, 'white', (0.74, 0.72, 0.66), (0.86, 0.84, 0.78), (0.55, 0.42, 0.2), 0.22, 0.35)
# the dragons: the car's own white, cut into scales, gold just showing in the seams
dk.scales(M, 'dragon', (0.7, 0.68, 0.62), (0.88, 0.86, 0.8), (0.55, 0.4, 0.14), 0.25, 60)
dk.small_parts(M)
nt, b = make(M, 'iron', 0.5, 1.0)
link(nt, ramp(nt, noise(nt, 40, 4, coord(nt)), [(0.3, (0.07, 0.07, 0.075)), (0.7, (0.14, 0.14, 0.15))]), b.inputs['Base Color'])
# white silk brocade: cloud roundels woven in gold thread
nt, b = make(M, 'silk', 0.6)
c = coord(nt)
roundel = ramp(nt, bkit.voronoi(nt, 9, c, 'F1', 'Distance'), [(0.16, (1, 1, 1)), (0.2, (0, 0, 0))])
ground_c = ramp(nt, bkit.wave(nt, 160, 1, 2, c, 'Z'), [(0.0, (0.72, 0.7, 0.64)), (1.0, (0.86, 0.84, 0.78))])
link(nt, mix_rgb(nt, roundel, ground_c, (0.62, 0.42, 0.12)), b.inputs['Base Color'])
nt, b = make(M, 'ribbon', 0.45)
link(nt, ramp(nt, bkit.wave(nt, 60, 2, 2, coord(nt), 'Z'), [(0.0, (0.62, 0.42, 0.1)), (1.0, (0.88, 0.66, 0.22))]), b.inputs['Base Color'])
M = {k: v for k, v in M.items() if k in bkit.PARTS}

VIEWS = (((4.6, -5.4, 2.4), (0, -0.4, 1.5), 38), ((-1.8, -4.4, 2.2), (0, -0.9, 1.85), 42), ((4.6, 2.6, 1.9), (0, 0, 1.3), 38), ((0.5, -2.4, 1.9), (0, -0.9, 1.9), 40))
SIZES = {'gold': 0.75, 'gilt': 0.5, 'white': 0.5, 'dragon': 0.5, 'silk': 0.25, 'ribbon': 0.25, 'ivory': 0.125, 'pearl': 0.06, 'iron': 0.06}
vkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.35, ground=0.0,
            thin=('ribbon',), solid=('gilt',), shells=('gold', 'gilt', 'dragon', 'ivory', 'iron'),
            pbr=('gold', 'gilt', 'white', 'dragon'), pbr_scale=0.5)
