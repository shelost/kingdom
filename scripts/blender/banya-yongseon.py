"""
Bari's Soul Dragon Boat, the Banya Yongseon (반야용선, 般若龍船), modelled in Blender: the ship of wisdom
that carries the dead over the sea of suffering. About 15 m from the curl of the tail to the dragon's
snout, 3.4 m in the beam, the dragon's crest 6 m over the keel.

    ~/blender/blender -b --python scripts/blender/banya-yongseon.py -- \
        static/models/vehicles/banya-yongseon.glb [--preview <png>] [--quick]

RECORD of the image: the dragon ship of wisdom that ferries the dead to the Pure Land is painted on Korean
temple walls (the outer wall of Tongdosa's Geungnak-jeon is the best known; others at Beopjusa, Unmunsa,
Sinheungsa) and sung in the musok rites for the dead (the Bari song of the Jinogwi-gut), where Bari,
the abandoned princess who brought back the water of life, leads the dead on their way. The paintings
give it a dragon's head for a prow and a dragon's tail for a stern, and a pavilion with the dead aboard.
READING: the hull is the flat-floored Korean hull, rounded at the bilge; the pavilion's posts, brackets
and dancheong are those of a Joseon temple hall, read back; the lanterns are the lotus lanterns of
Buddha's Birthday (연등).
INVENTION: the form is the chronicle's (the code's `banyaYongseon` in vehicleHall.ts): a black-lacquered
hull, its flanks the dragon's green scales under a gold cloud frieze and a gold gunwale; the neck rising
off the bow in an S, the jaw open on a pearl; the tail curling up and over into a gold flame; a red
pavilion amidships under a green-glazed hip roof with a gold lotus seat for Bari; lotus lanterns at its
eaves and along the rails; five streamers in the five colours down the mast behind it.

Z is up, the bow (the dragon's head) to -Y; the keel's lowest point at z = 0.27, as the code's model, so the
hall's seat (-0.97) floats it on its 0.7 m draught (three.js: y up, the bow to +z).
"""
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import vkit  # noqa: E402
import shipkit  # noqa: E402
import dragonkit as dk  # noqa: E402
from dragonkit import ttube, curve_pts, stud  # noqa: E402
from bkit import box, sweep, part, make, link, noise, ramp, coord, mix_rgb, beam_between, grid_surface  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
TAU = dk.TAU

# ------------------------------------------------------------------ the hull
LH = 12.6         # the hull from stern post to stem
HB = 1.7          # half the beam


def hb(u):
    return HB * max(0.02, 1 - abs(2 * u - 1) ** 2.4) ** 0.55


def zk(u):
    return 0.27 + 0.8 * abs(2 * u - 1) ** 3


def zs(u):
    return 1.5 + 0.85 * abs(2 * u - 1) ** 2.6


def yu(u):
    return LH / 2 - LH * u


def hull_pt(u, th, side, off=0.0):
    x = hb(u) * math.sin(th) ** 0.6 * (1 - 0.06 * (th / (math.pi / 2)) ** 4)
    z = zk(u) + (zs(u) - zk(u)) * (1 - math.cos(th))
    p = Vector((side * x, yu(u), z))
    if off:
        e = 1e-3
        du = Vector((side * hb(u + e) * math.sin(th) ** 0.6 * (1 - 0.06 * (th / (math.pi / 2)) ** 4), yu(u + e), zk(u + e) + (zs(u + e) - zk(u + e)) * (1 - math.cos(th)))) - p
        t2 = min(th + e, math.pi / 2)
        t1 = max(th - e, 1e-4)
        a = Vector((side * hb(u) * math.sin(t2) ** 0.6 * (1 - 0.06 * (t2 / (math.pi / 2)) ** 4), yu(u), zk(u) + (zs(u) - zk(u)) * (1 - math.cos(t2))))
        b = Vector((side * hb(u) * math.sin(t1) ** 0.6 * (1 - 0.06 * (t1 / (math.pi / 2)) ** 4), yu(u), zk(u) + (zs(u) - zk(u)) * (1 - math.cos(t1))))
        n = du.cross(a - b).normalized()
        if n.x * side < 0:
            n = -n
        p = p + n * off
    return p


NU = 72
TH_SPLIT = 0.5 * math.pi * 0.52      # below: black lacquer; above: the dragon's flank


def ths(a, b, n):
    return [a + (b - a) * i / n for i in range(n + 1)]


def band(name, t0, t1, n, off=0.0, u0=0.0, u1=1.0):
    rows = []
    for j in range(NU + 1):
        u = u0 + (u1 - u0) * j / NU
        row = [hull_pt(u, th, -1, off) for th in ths(t1, t0, n)] + [hull_pt(u, th, 1, off) for th in ths(t0, t1, n)][1 if t0 < 1e-6 else 0:]
        rows.append(row)
    grid_surface(name, rows)


# the lower hull runs keel to keel across; the flanks are two separate bands
rows = []
for j in range(NU + 1):
    u = j / NU
    rows.append([hull_pt(u, th, -1) for th in ths(TH_SPLIT, 0, 10)] + [hull_pt(u, th, 1) for th in ths(0, TH_SPLIT, 10)][1:])
grid_surface('hull', rows)
for side in (-1, 1):
    rows = []
    for j in range(NU + 1):
        u = j / NU
        r = [hull_pt(u, th, side) for th in ths(TH_SPLIT, math.pi / 2, 8)]
        rows.append(r if side > 0 else list(reversed(r)))
    grid_surface('flank', rows)
# the stem and stern post close the ends
for u in (0.0, 1.0):
    pts = [hull_pt(u, th, 1) for th in ths(0, math.pi / 2, 12)]
    for a, b in zip(pts, pts[1:]):
        beam_between('hull', a, b, 0.07, 0.07, 8)


def deck_z(u):
    return zs(u) - 0.38


def deck_half(u):
    z = deck_z(u)
    ratio = max(0.0, min(1.0, (z - zk(u)) / max(1e-4, zs(u) - zk(u))))
    th = math.acos(1 - ratio)
    return hb(u) * math.sin(th) ** 0.6 * (1 - 0.06 * (th / (math.pi / 2)) ** 4), th


# the inner face of the bulwark, red lacquer, from the deck up to the gunwale
for side in (-1, 1):
    rows = []
    for j in range(NU + 1):
        u = 0.03 + 0.94 * j / NU
        th0 = deck_half(u)[1]
        r = [hull_pt(u, th, side, -0.07) for th in ths(th0, math.pi / 2, 3)]
        rows.append(list(reversed(r)) if side > 0 else r)
    grid_surface('lining', rows)
# the deck: planks across a gentle camber
rows = []
for j in range(NU + 1):
    u = 0.03 + 0.94 * j / NU
    w = deck_half(u)[0] - 0.06
    rows.append([Vector((w * (2 * i / 10 - 1), yu(u), deck_z(u) + 0.04 * (1 - (2 * i / 10 - 1) ** 2))) for i in range(11)])
grid_surface('deck', [list(reversed(r)) for r in rows])
# the gunwale: a rolled gold rail; a gold wale at the waist; the frieze of gold clouds between
for side in (-1, 1):
    g = [hull_pt(0.01 + 0.98 * j / 56, math.pi / 2, side) + Vector((0, 0, 0.02)) for j in range(57)]
    sweep('gold', g, (side, 0, 0), [(math.cos(q * math.pi / 3) * 0.09, math.sin(q * math.pi / 3) * 0.07) for q in range(7)])
    w = [hull_pt(0.02 + 0.96 * j / 48, TH_SPLIT, side, 0.015) for j in range(49)]
    sweep('gold', w, lambda i, s=side: (s, 0, -0.3), [(math.cos(q * math.pi / 3) * 0.035, math.sin(q * math.pi / 3) * 0.035) for q in range(7)])
    w2 = [hull_pt(0.04 + 0.92 * j / 48, TH_SPLIT * 0.7, side, 0.01) for j in range(49)]
    sweep('gold', w2, lambda i, s=side: (s, 0, -0.6), [(math.cos(q * math.pi / 2) * 0.022, math.sin(q * math.pi / 2) * 0.022) for q in range(5)])
    # cloud scrolls in relief along the flank, each a pair of coils back to back with a tail
    for k in range(6):
        uc = 0.13 + k * 0.148
        thc = (TH_SPLIT + math.pi / 2) / 2 + 0.03
        for d in (-1, 1):
            pts = []
            for i in range(15):
                t = i / 14
                a = t * 1.6 * TAU
                rr = 0.17 * (1 - 0.78 * t)
                pts.append(hull_pt(uc + d * 0.012 + d * math.cos(a) * rr / LH * side * -1, thc + math.sin(a) * rr / 1.4 * d, side, 0.02))
            ttube('gold', pts, [0.028 * (1 - 0.55 * i / 14) for i in range(15)], 4, close_tip=False)
        tail = [hull_pt(uc - 0.03 + 0.06 * t, thc - 0.17 + 0.03 * math.sin(t * math.pi), side, 0.02) for t in [i / 6 for i in range(7)]]
        ttube('gold', tail, [0.02 * (1 - 0.7 * i / 6) for i in range(7)], 4, close_tip=False)
    # gold studs along the gunwale's foot
    for j in range(24):
        u = 0.06 + 0.88 * j / 23
        stud('gold', hull_pt(u, math.pi / 2 - 0.09, side, 0.02), hull_pt(u, math.pi / 2 - 0.09, side, 0.1) - hull_pt(u, math.pi / 2 - 0.09, side, 0.0), 0.034, 6)

# ------------------------------------------------------------------ the balustrade along the gunwale, lotus lanterns on arms
LANTERN = [(0.001, 0.0), (0.09, 0.02), (0.16, 0.08), (0.19, 0.17), (0.17, 0.27), (0.11, 0.34), (0.05, 0.37), (0.001, 0.38)]


def lotus_lantern(c, s=1.0):
    """A lotus lantern: a pink bud of petals over a green calyx, a red tassel under it."""
    bkit.lathe('lotus', [(r * s, h * s) for (r, h) in LANTERN], c.x, c.y, c.z - 0.38 * s, 8)
    for k in range(6):
        a = TAU * (k + 0.5) / 6
        d = Vector((math.cos(a), math.sin(a), 0))
        pts = [c + Vector((0, 0, -0.34 * s)) + d * 0.1 * s, c + Vector((0, 0, -0.24 * s)) + d * 0.21 * s, c + Vector((0, 0, -0.08 * s)) + d * 0.2 * s, c + Vector((0, 0, 0.04 * s)) + d * 0.08 * s]
        ttube('lotus', pts, [0.035 * s, 0.085 * s, 0.06 * s, 0.003], 4, flat=0.3, ref=d)
    bkit.lathe('calyx', [(0.001, 0.0), (0.09 * s, 0.01 * s), (0.07 * s, 0.05 * s), (0.001, 0.06 * s)], c.x, c.y, c.z - 0.43 * s, 10)
    bkit.cyl('tassel', c.x, c.y, c.z - 0.75 * s, c.z - 0.44 * s, 0.05 * s, 0.012 * s, 8)


for side in (-1, 1):
    posts = []
    for j in range(34):
        u = 0.1 + 0.8 * j / 33
        p = hull_pt(u, math.pi / 2, side) + Vector((-side * 0.03, 0, 0.09))
        posts.append(p)
        box('red', p.x, p.y, p.z + 0.22, 0.06, 0.06, 0.44)
        bkit.lathe('gold', [(0.0, 0.0), (0.055, 0.03), (0.035, 0.09), (0.0, 0.14)], p.x, p.y, p.z + 0.44, 6)
    for zz, w_, h_ in ((0.4, 0.06, 0.05), (0.14, 0.05, 0.04)):
        rail = [p + Vector((0, 0, zz)) for p in posts]
        sweep('red', rail, (side, 0, 0), [(-w_ / 2, -h_ / 2), (w_ / 2, -h_ / 2), (w_ / 2, h_ / 2), (-w_ / 2, h_ / 2), (-w_ / 2, -h_ / 2)], smooth=False)
    # gilt cloud panels between the rails
    for a, b in zip(posts, posts[1:]):
        m = (a + b) / 2
        box('gold', m.x, m.y, m.z + 0.27, 0.02, (a - b).length - 0.12, 0.17)
    # lanterns hung from gilt arms over the water, at every fourth post
    for j in range(3, 34, 7):
        p = posts[j]
        arm = [p + Vector((0, 0, 0.42)), p + Vector((side * 0.2, 0, 0.62)), p + Vector((side * 0.45, 0, 0.66)), p + Vector((side * 0.58, 0, 0.58))]
        ttube('gold', arm, [0.018, 0.016, 0.014, 0.012], 6, close_tip=False)
        top = p + Vector((side * 0.58, 0, 0.56))
        beam_between('gold', top, top - Vector((0, 0, 0.1)), 0.004, 0.004, 4)
        lotus_lantern(top - Vector((0, 0, 0.1)), 0.85)

# ------------------------------------------------------------------ the dragon: the neck off the bow, the head, the pearl
UB = 0.985
root = hull_pt(UB, 0.0, 1) + Vector((0, 0.15, 0))
root.x = 0
root.z = zs(UB) - 0.6
up = Vector((0, 0, 1))
ctrl = [root + Vector((0, 0.5, -0.1)), root, root + Vector((0, -0.55, 1.0)), root + Vector((0, -0.6, 2.1)), root + Vector((0, -0.15, 2.95)),
        root + Vector((0, -0.45, 3.7)), root + Vector((0, -1.1, 3.95))]
neck = curve_pts(ctrl, 56)
K = 1.65
rad = [0.62 - 0.3 * (i / 56) ** 0.7 for i in range(57)]
L, F, S, U = dk.dragon('dragon', 'mane', neck, rad, Vector((0, -1, -0.12)), K, faces=3600, pearl=True, lean=(0, 1, 0), manes=9)
# a beard of flames down the front of the neck, and fins at the throat
for i in range(10, 44, 4):
    p = neck[i]
    t = (neck[i + 1] - neck[i - 1]).normalized()
    fr = (Vector((0, -1, 0)) - t * Vector((0, -1, 0)).dot(t)).normalized()
    for sd in (-1, 1):
        d = (fr + Vector((sd * 0.9, 0, 0))).normalized()
        b0 = p + d * rad[i] * 0.9
        fp = [b0, b0 + d * 0.18 + t * -0.1, b0 + d * 0.3 + t * -0.3 + Vector((sd * 0.05, 0, 0))]
        ttube('mane', fp, [0.06, 0.04, 0.004], 5, flat=0.3, ref=t.cross(d))

# ------------------------------------------------------------------ the tail: up off the stern, curling over and forward into a gold flame
UT = 0.012
troot = Vector((0, yu(UT) - 0.2, zs(UT) - 0.7))
tctrl = [troot + Vector((0, -0.6, 0.0)), troot, troot + Vector((0, 0.55, 0.9)), troot + Vector((0, 0.75, 2.0)), troot + Vector((0, 0.45, 2.85)),
         troot + Vector((0, -0.2, 3.15)), troot + Vector((0, -0.6, 2.75)), troot + Vector((0, -0.45, 2.3))]
tail = curve_pts(tctrl, 60)
trad = [0.62 * (1 - 0.9 * (i / 60) ** 0.9) + 0.02 for i in range(61)]
ttube('dragon', tail, trad, 16)
ctr = troot + Vector((0, 0.1, 2.25))
for i in range(4, 56, 3):
    p = tail[i]
    t = (tail[i + 1] - tail[i - 1]).normalized()
    out = p - ctr
    out = (out - t * out.dot(t)).normalized()
    h = 0.14 + 0.3 * trad[i]
    b0 = p + out * trad[i] * 0.85
    ttube('gold', [b0, b0 + out * h * 0.6 - t * h * 0.25, b0 + out * h - t * h * 0.6], [0.06 * (0.4 + trad[i]), 0.04 * (0.4 + trad[i]), 0.003], 5, flat=0.3, ref=t.cross(out))
    side_ = t.cross(out).normalized()
    arc = [p + (-out * math.cos(q) + side_ * math.sin(q)) * trad[i] * 1.02 for q in [(-1 + 2 * m / 8) * 0.9 for m in range(9)]]
    wdt = 0.03 * (0.4 + trad[i])
    sweep('gold', arc, t, [(-wdt, -0.006), (wdt, -0.006), (wdt, 0.006), (-wdt, 0.006), (-wdt, -0.006)], smooth=False)
# the flame at the tip: tongues of gold fanning out of it
tip = tail[-1]
tdir = (tail[-1] - tail[-4]).normalized()
for k in range(9):
    a = (k - 4) * 0.32
    side_ = Vector((1, 0, 0))
    d = (tdir * math.cos(a) + side_ * math.sin(a) * 0.7 + Vector((0, 0.3, 0.4)) * 0.4).normalized()
    ln = 0.75 - 0.08 * abs(k - 4)
    fp = curve_pts([tip, tip + d * ln * 0.35 + Vector((0, 0, 0.1)), tip + d * ln * 0.7 + Vector((0, 0.1, 0.25)), tip + d * ln + Vector((0, 0.25, 0.45))], 10)
    ttube('gold', fp, [0.09 * math.sin(math.pi * min(1, i / 10 * 0.9 + 0.12)) + 0.003 for i in range(11)], 6, flat=0.35, ref=Vector((0, 1, 0)).cross(d))
# fins down both sides of the tail's root, in the mane's colour
for i in range(6, 30, 4):
    p = tail[i]
    t = (tail[i + 1] - tail[i - 1]).normalized()
    for sd in (-1, 1):
        d = Vector((sd, 0, 0))
        b0 = p + d * trad[i] * 0.9
        fp = [b0, b0 + d * 0.2 - t * 0.12, b0 + d * 0.32 - t * 0.38]
        ttube('mane', fp, [0.07, 0.05, 0.004], 5, flat=0.3, ref=t.cross(d))

# ------------------------------------------------------------------ the pavilion amidships: Bari's lotus seat under a green-glazed roof
UP = 0.47
CY = yu(UP)
DZ = deck_z(UP) + 0.04
CW, CL, CH = 1.9, 3.2, 2.2
# the dais: red lacquer, gold-edged, a skirt of gold lotus petals
box('red', 0, CY, DZ + 0.15, CW + 0.5, CL + 0.5, 0.3)
for sy in (-1, 1):
    sweep('gold', [Vector((x2, CY + sy * (CL / 2 + 0.26), DZ + 0.3)) for x2 in (-(CW / 2 + 0.26), CW / 2 + 0.26)], (0, 1, 0), [(-0.03, -0.02), (0.03, -0.02), (0.03, 0.02), (-0.03, 0.02), (-0.03, -0.02)], smooth=False)
for sx in (-1, 1):
    sweep('gold', [Vector((sx * (CW / 2 + 0.26), CY + y2, DZ + 0.3)) for y2 in (-(CL / 2 + 0.26), CL / 2 + 0.26)], (1, 0, 0), [(-0.03, -0.02), (0.03, -0.02), (0.03, 0.02), (-0.03, 0.02), (-0.03, -0.02)], smooth=False)
edge = [(-(CW / 2 + 0.25), -(CL / 2 + 0.25)), ((CW / 2 + 0.25), -(CL / 2 + 0.25)), ((CW / 2 + 0.25), (CL / 2 + 0.25)), (-(CW / 2 + 0.25), (CL / 2 + 0.25))]
for i in range(4):
    a, b = Vector((*edge[i], 0)), Vector((*edge[(i + 1) % 4], 0))
    n_ = max(4, round((b - a).length / 0.2))
    out = Vector((0, 0, 1)).cross(b - a).normalized() * -1
    for q in range(n_):
        c = a.lerp(b, (q + 0.5) / n_) + Vector((0, CY, DZ + 0.02))
        pts = [c + out * 0.01, c + out * 0.05 + Vector((0, 0, 0.1)), c + out * 0.03 + Vector((0, 0, 0.22))]
        ttube('gold', pts, [0.06, 0.07, 0.006], 5, flat=0.3, ref=out)
# six red pillars on stone-coloured bases, the dancheong lintels and brackets over them
cols = [(sx * CW / 2, sy * CL / 2) for sx in (-1, 1) for sy in (-1, 0, 1)]
for (x2, y2) in cols:
    bkit.cyl('gold', x2, CY + y2, DZ + 0.3, DZ + 0.38, 0.15, 0.13, 16)
    bkit.cyl('lacquer', x2, CY + y2, DZ + 0.38, DZ + 0.3 + CH, 0.11, 0.1, 16)
    # brackets: three stepped blocks and an arm, each way
    zt = DZ + 0.3 + CH
    for q in range(3):
        box('dancheong', x2, CY + y2, zt + 0.06 + q * 0.12, 0.24 + q * 0.12, 0.24 + q * 0.12, 0.1)
for (bx, by, sx_, sy_) in ((0, -CL / 2, CW + 0.3, 0.2), (0, CL / 2, CW + 0.3, 0.2), (CW / 2, 0, 0.2, CL + 0.3), (-CW / 2, 0, 0.2, CL + 0.3)):
    box('dancheong', bx, CY + by, DZ + 0.3 + CH - 0.12, sx_, sy_, 0.26)
    box('dancheong', bx, CY + by, DZ + 0.3 + CH + 0.32, sx_ + 0.15, sy_ + 0.05, 0.14)
# hanging lattice valances between the pillars at the top, red with gold
for sx in (-1, 1):
    for k in (-1, 1):
        yc = CY + k * CL / 4
        for q in range(7):
            box('red', sx * CW / 2, yc - CL / 4 + 0.15 + q * (CL / 2 - 0.3) / 6, DZ + 0.3 + CH - 0.4, 0.04, 0.03, 0.3)
rz0 = DZ + 0.3 + CH + 0.42
shipkit.tiled_roof(0, CY, rz0, CW, CL, RO=0.75, RH=1.05, chimi=True, lift=0.32, rafters='lacquer', rafter_n=14)
# the lotus seat on the dais: three rings of gold petals round a red cushion, a gold flame behind it
LZ = DZ + 0.3
for tier, (r0, n_, h) in enumerate(((0.62, 16, 0.24), (0.5, 12, 0.3), (0.36, 10, 0.32))):
    for q in range(n_):
        a = TAU * (q + 0.5 * tier) / n_
        d = Vector((math.cos(a), math.sin(a), 0))
        base = Vector((0, CY, LZ + tier * 0.1)) + d * r0 * 0.55
        pts = [base, base + d * r0 * 0.45 + Vector((0, 0, h * 0.35)), base + d * r0 * 0.5 + Vector((0, 0, h * 0.8)), base + d * r0 * 0.38 + Vector((0, 0, h))]
        ttube('gold', pts, [0.05, 0.13, 0.1, 0.006], 6, flat=0.25, ref=d)
bkit.cyl('red', 0, CY, LZ, LZ + 0.32, 0.4, 0.4, 24)
bkit.lathe('silk', [(0.001, 0.0), (0.36, 0.0), (0.38, 0.05), (0.34, 0.1), (0.001, 0.11)], 0, CY, LZ + 0.32, 24)
halo = [Vector((math.cos(a) * 0.62, CY + 0.42, LZ + 1.25 + math.sin(a) * 0.82)) for a in [math.pi * (-0.15 + 1.3 * i / 40) for i in range(41)]]
for k, sc in enumerate((1.0, 0.8)):
    ring = [Vector((h.x * sc, h.y, LZ + 1.25 + (h.z - LZ - 1.25) * sc)) for h in halo]
    ttube('gold', ring, [0.045 - 0.012 * k] * 41, 4, flat=0.4, ref=(0, 1, 0), close_tip=False)
for i in range(0, 41, 3):
    h = halo[i]
    d = Vector((h.x, 0, h.z - LZ - 1.25)).normalized()
    pts = [h, h + d * 0.1 + Vector((0, 0, 0.04)), h + d * 0.17 + Vector((0, 0, 0.12))]
    ttube('gold', pts, [0.035, 0.025, 0.003], 5, flat=0.3, ref=(0, 1, 0))
# lanterns at the four eaves and the middle of the long sides
rw, rl = CW / 2 + 0.75, CL / 2 + 0.75
for (x2, y2) in ((-rw + 0.15, -rl + 0.15), (rw - 0.15, -rl + 0.15), (-rw + 0.15, rl - 0.15), (rw - 0.15, rl - 0.15), (-rw + 0.1, 0), (rw - 0.1, 0)):
    top = Vector((x2, CY + y2, rz0 + 0.25))
    beam_between('gold', top, top - Vector((0, 0, 0.5)), 0.006, 0.006, 4)
    lotus_lantern(top - Vector((0, 0, 0.5)), 1.0)

# ------------------------------------------------------------------ the mast behind the pavilion, the five-colour streamers
UM = 0.27
my = yu(UM)
mz = deck_z(UM)
bkit.cyl('lacquer', 0, my, mz, mz + 6.6, 0.13, 0.085, 16)
for z2 in (mz + 0.4, mz + 3.0, mz + 5.6):
    bkit.lathe('gold', [(0.001, -0.05), (0.14, -0.04), (0.16, 0.0), (0.14, 0.04), (0.001, 0.05)], 0, my, z2, 16)
bkit.lathe('gold', [(0.0, 0.0), (0.1, 0.0), (0.18, 0.12), (0.16, 0.26), (0.08, 0.36), (0.0, 0.45)], 0, my, mz + 6.6, 16)
stud('gem', Vector((0, my, mz + 7.08)), (0, 0, 1), 0.06, 12)
STREAMERS = ('streamerBlue', 'streamerRed', 'streamerYellow', 'streamerWhite', 'streamerBlack')
for i, nm in enumerate(STREAMERS):
    rows = []
    z0 = mz + 6.3 - i * 0.04
    ln = 5.2 - i * 0.35
    for k in range(37):
        t = k / 36
        c = Vector(((i - 2) * 0.14 * (1 + t * 3), my + 0.05 + ln * 0.62 * t, z0 - ln * 0.8 * t ** 1.3 + 0.18 * math.sin(t * 9 + i)))
        c.x += 0.25 * math.sin(t * 6 + i * 1.3) * t
        wd = 0.13 * (1 - 0.35 * t)
        tw = 0.5 * math.sin(t * 4 + i)
        sd = Vector((math.cos(tw), 0, math.sin(tw) * 0.3)).normalized()
        rows.append([c - sd * wd, c + sd * wd])
    grid_surface(nm, rows)
    grid_surface(nm, [list(reversed(r)) for r in rows])
# two lotus lanterns on tall gilt stands at the foot of the neck, and a gilt censer on the foredeck
for sx in (-1, 1):
    u = 0.86
    b0 = Vector((sx * 0.75, yu(u), deck_z(u)))
    bkit.cyl('gold', b0.x, b0.y, b0.z, b0.z + 1.4, 0.035, 0.03, 10)
    bkit.lathe('gold', [(0.001, 0.0), (0.2, 0.0), (0.16, 0.06), (0.06, 0.1), (0.001, 0.12)], b0.x, b0.y, b0.z, 16)
    arm = [b0 + Vector((0, 0, 1.38)), b0 + Vector((sx * 0.12, 0, 1.55)), b0 + Vector((sx * 0.3, 0, 1.55))]
    ttube('gold', arm, [0.025, 0.02, 0.018], 6, close_tip=False)
    lotus_lantern(b0 + Vector((sx * 0.3, 0, 1.5)), 1.15)
u = 0.74
c0 = Vector((0, yu(u), deck_z(u) + 0.04))
bkit.lathe('gold', [(0.001, 0.0), (0.22, 0.0), (0.2, 0.05), (0.08, 0.12), (0.07, 0.3), (0.22, 0.38), (0.3, 0.5), (0.28, 0.62), (0.2, 0.66), (0.22, 0.72),
                    (0.12, 0.86), (0.04, 0.9), (0.001, 0.95)], c0.x, c0.y, c0.z, 20)
for q in range(12):
    a = TAU * q / 12
    d = Vector((math.cos(a), math.sin(a), 0))
    pts = [c0 + d * 0.2 + Vector((0, 0, 0.42)), c0 + d * 0.33 + Vector((0, 0, 0.5)), c0 + d * 0.3 + Vector((0, 0, 0.64))]
    ttube('gold', pts, [0.04, 0.05, 0.004], 5, flat=0.3, ref=d)

# ------------------------------------------------------------------ materials
M = shipkit.materials(colors={'deck': ((0.2, 0.12, 0.06), (0.3, 0.19, 0.1))}, tile=(0.03, 0.12, 0.09))
for k in list(M):
    if k not in ('deck', 'lacquer', 'tile', 'tileRoof', 'ridge', 'rope'):
        del M[k]
dk.gold_mat(M, 'gold', (0.62, 0.38, 0.08), (0.9, 0.62, 0.17))
dk.gold_mat(M, 'gilt', (0.62, 0.38, 0.08), (0.9, 0.62, 0.17))
dk.gold_mat(M, 'horn', (0.66, 0.44, 0.13), (0.88, 0.68, 0.28), 0.3, 0.3)
dk.lacquer(M, 'hull', (0.012, 0.011, 0.014), (0.03, 0.028, 0.032), (0.12, 0.08, 0.05), 0.22, 0.5)
dk.lacquer(M, 'red', (0.3, 0.025, 0.02), (0.42, 0.04, 0.03), (0.05, 0.01, 0.01))
dk.lacquer(M, 'lining', (0.3, 0.025, 0.02), (0.42, 0.04, 0.03), (0.05, 0.01, 0.01))
dk.scales(M, 'flank', (0.012, 0.05, 0.035), (0.05, 0.17, 0.11), (0.25, 0.17, 0.05), 0.3, 9)
dk.scales(M, 'dragon', (0.015, 0.07, 0.045), (0.07, 0.24, 0.15), (0.3, 0.2, 0.06), 0.3, 14)
dk.mane_mat(M, 'mane', (0.02, 0.12, 0.08), (0.12, 0.42, 0.3))
dk.small_parts(M)
# dancheong: a green ground with bands of red, blue and white across it
nt, b = make(M, 'dancheong', 0.6)
c = coord(nt)
bands = bkit.wave(nt, 2.4, 0.0, 0.0, c, 'X')
bands2 = bkit.wave(nt, 2.4, 0.0, 0.0, c, 'Y')
col = ramp(nt, bkit.math_node(nt, 'MAXIMUM', bands, bands2), [(0.0, (0.04, 0.2, 0.14)), (0.55, (0.04, 0.2, 0.14)), (0.6, (0.6, 0.6, 0.55)), (0.7, (0.04, 0.09, 0.3)),
                                                              (0.8, (0.35, 0.03, 0.02)), (0.95, (0.04, 0.2, 0.14))])
link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'lotus', 0.5)
c = coord(nt)
link(nt, ramp(nt, noise(nt, 6, 3, c), [(0.3, (0.78, 0.36, 0.42)), (0.7, (0.95, 0.6, 0.64))]), b.inputs['Base Color'])
dk.plain(M, 'calyx', (0.05, 0.2, 0.08), (0.1, 0.32, 0.12), 0.5, 20)
dk.plain(M, 'tassel', (0.35, 0.03, 0.02), (0.5, 0.05, 0.03), 0.8, 60)
nt, b = make(M, 'silk', 0.6)
link(nt, ramp(nt, bkit.wave(nt, 80, 1, 2, coord(nt), 'Z'), [(0.0, (0.3, 0.02, 0.02)), (1.0, (0.45, 0.05, 0.04))]), b.inputs['Base Color'])
for nm, lo, hi in (('streamerBlue', (0.03, 0.1, 0.35), (0.08, 0.2, 0.55)), ('streamerRed', (0.4, 0.03, 0.02), (0.62, 0.07, 0.04)),
                   ('streamerYellow', (0.6, 0.4, 0.04), (0.85, 0.62, 0.1)), ('streamerWhite', (0.7, 0.68, 0.62), (0.88, 0.86, 0.8)),
                   ('streamerBlack', (0.015, 0.014, 0.014), (0.04, 0.035, 0.035))):
    nt, b = make(M, nm, 0.65)
    link(nt, ramp(nt, bkit.wave(nt, 90, 1, 2, coord(nt), 'Z'), [(0.0, lo), (1.0, hi)]), b.inputs['Base Color'])
M = shipkit.used(M)

VIEWS = (((13.0, -12.0, 6.0), (0, -0.5, 2.6), 36), ((-9.0, -10.5, 5.5), (0, -5.0, 3.6), 40), ((10.0, 9.0, 5.0), (0, 2.0, 2.4), 38), ((4.5, -5.0, 3.8), (0, 0.2, 2.6), 36))
SIZES = {'hull': 0.5, 'flank': 0.5, 'red': 0.5, 'lining': 0.25, 'deck': 0.5, 'gold': 0.5, 'gilt': 0.125, 'horn': 0.25, 'dragon': 0.5, 'mane': 0.25, 'lacquer': 0.25, 'dancheong': 0.25,
         'tile': 0.5, 'tileRoof': 0.25, 'ridge': 0.125, 'lotus': 0.25, 'calyx': 0.06, 'tassel': 0.06, 'silk': 0.06, 'rope': 0.06,
         'ivory': 0.125, 'tongue': 0.06, 'gem': 0.06, 'pearl': 0.125}
for nm in STREAMERS:
    SIZES[nm] = 0.125
vkit.finish(OUT, M, SIZES, tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.8, ground=0.97,
            thin=STREAMERS, solid=(), shells=('gold', 'red', 'lotus', 'calyx', 'tassel', 'lacquer', 'mane', 'dancheong', 'horn', 'ivory'), bevels={'dancheong': 0.012},
            pbr=('gold', 'hull', 'flank', 'dragon', 'red', 'deck', 'tile'), pbr_scale=0.5)
