"""
The Goguryeo ox-cart (우차, 牛車) with its ox, modelled in Blender: the roofed two-wheeled carriage
that nobles and their wives ride in the tomb murals. Wheels 1.5 m high, the body 1.3 m wide, the
whole 5.4 m from the ox's nose to the tail of the roof.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/ox-cart.py -- \
        static/models/vehicles/ox-cart.glb [--preview <png>] [--quick]

RECORD: ox-carts stand in the stables and roll in the processions of Anak Tomb no. 3 (357),
Deokheung-ri (408), Ssangyeongchong, Muyongchong and the Yaksu-ri tomb: two large many-spoked
wheels, a box body, a roof bowed like a barrel that overhangs far in front and a little behind,
curtains, two long shafts and a yoke on one ox. Silla and Gaya cart-shaped stoneware (Gyeongju
Gyerim-ro tomb 25; Haman) shows the same two wheels, boarded box and paired shafts. Iron axle caps
and linchpins (차관, 車轄) were dug from Goguryeo forts (Achasan, Guui-dong).
READING: sizes are read off the murals against the figures beside them; sixteen spokes after the
Deokheung-ri wheels; the ox is the yellow-brown native ox (한우).
INVENTION: the colours (black lacquer frame, red curtains and fringe, a tan oiled cover), the lattice
of the side windows, the floor mat.

Z is up, the ox faces -Y, the wheels stand on z = 0, the origin under the axle (three.js: y up, the ox to +z).
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import vkit  # noqa: E402
from bkit import box, sweep, part, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, square_between, grid_surface  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()


def P(fwd, z, x=0.0):
    return Vector((x, -fwd, z))


# ------------------------------------------------------------------ the wheels
R = 0.75          # wheel radius
TRACK = 0.86      # half the distance between the wheels
SPOKES = 16


def lathe_x(name, profile, x0, cy, cz, seg=20, flip=1):
    """Revolve [(radius, offset along x)] about the axle (the x axis) through (cy, cz)."""
    bm = part(name).bm
    rings = []
    for (r, o) in profile:
        rings.append([bm.verts.new((x0 + flip * o, cy + r * math.cos(2 * math.pi * i / seg), cz + r * math.sin(2 * math.pi * i / seg))) for i in range(seg)])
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
    # the felloes: a rim of eight bent segments, a nail-studded iron tyre outside it
    lathe_x('wheel', [(R - 0.012, -0.036), (R - 0.012, 0.036), (R - 0.105, 0.03), (R - 0.105, -0.03), (R - 0.012, -0.036)], x, 0, R, 64)
    lathe_x('tyre', [(R - 0.012, -0.038), (R, -0.036), (R, 0.036), (R - 0.012, 0.038)], x, 0, R, 64)
    for k in range(8):
        a = 2 * math.pi * (k + 0.5) / 8
        c, s = math.cos(a), math.sin(a)
        square_between('wheelDark', (x, c * (R - 0.108), R + s * (R - 0.108)), (x, c * (R - 0.008), R + s * (R - 0.008)), 0.076, 0.012, up=(0, -s, c))
    for k in range(32):
        a = 2 * math.pi * (k + 0.25) / 32
        c, s = math.cos(a), math.sin(a)
        beam_between('iron', (x, c * (R - 0.004), R + s * (R - 0.004)), (x, c * (R + 0.006), R + s * (R + 0.006)), 0.012, 0.009, 6)
    # the nave: a turned barrel of elm, banded in iron, the axle's end and its linchpin outside
    lathe_x('wheel', [(0.0, -0.17), (0.085, -0.17), (0.105, -0.11), (0.135, -0.05), (0.14, 0.0), (0.135, 0.05), (0.105, 0.11), (0.085, 0.17), (0.0, 0.17)], x, 0, R, 20, sx)
    for o in (-0.15, -0.075, 0.075, 0.15):
        r = 0.092 if abs(o) > 0.1 else 0.126
        lathe_x('iron', [(r, o - 0.014), (r + 0.006, o - 0.012), (r + 0.006, o + 0.012), (r, o + 0.014)], x, 0, R, 20, sx)
    lathe_x('iron', [(0.0, 0.25), (0.035, 0.25), (0.045, 0.17), (0.06, 0.168)], x, 0, R, 12, sx)
    box('iron', x + sx * 0.215, 0, R, 0.014, 0.02, 0.13)
    for k in range(SPOKES):
        a = 2 * math.pi * k / SPOKES
        c, s = math.cos(a), math.sin(a)
        # spokes swell a little toward the nave, as turned spokes do
        beam_between('spoke', (x, c * 0.12, R + s * 0.12), (x, c * (R - 0.1), R + s * (R - 0.1)), 0.026, 0.019, 8)
# the axle
beam_between('frame', (-TRACK - 0.16, 0, R), (TRACK + 0.16, 0, R), 0.05, 0.05, 12)

# ------------------------------------------------------------------ the frame: two shafts run the whole length, the body rides on them
BW = 0.66         # half the body's width
BF, BB = 0.95, -1.0   # the body's front and back (forward of the axle)
FLOOR = R + 0.17
OX = 3.05         # the ox's withers, forward of the axle
for sx in (-1, 1):
    pts = []
    for i in range(33):
        t = i / 32
        f = BB - 0.25 + (OX + 0.28 - BB + 0.25) * t
        # level under the body, then rising in a long bow to the yoke
        rise = max(0.0, (f - BF) / (OX + 0.28 - BF))
        z = R + 0.1 + 0.36 * rise ** 1.6
        x = sx * (BW - 0.06 - 0.2 * rise ** 1.2)
        pts.append(Vector((x, -f, z)))
    sweep('frame', pts, (1, 0, 0), [(-0.045, -0.04), (0.045, -0.04), (0.045, 0.04), (-0.045, 0.04), (-0.045, -0.04)], smooth=False, caps=True)
    SHAFT_TIP = pts[-1]
    # blocks that seat the shafts on the axle
    box('frame', sx * (BW - 0.06), 0, R + 0.055, 0.12, 0.2, 0.07)
for f in (BB, BB + 0.48, 0.0, 0.48, BF):
    box('frame', 0, -f, FLOOR - 0.055, 2 * BW + 0.1, 0.09, 0.07)
# the floor: boards along the cart, a woven mat over them
for i in range(9):
    x = -BW + (i + 0.5) * 2 * BW / 9
    box('board', x, -(BF + BB) / 2, FLOOR - 0.005, 2 * BW / 9 - 0.006, BF - BB, 0.03)
box('mat', 0, -(BF + BB) / 2, FLOOR + 0.016, 2 * BW - 0.12, BF - BB - 0.12, 0.012)

# ------------------------------------------------------------------ the body: posts, boarded dado, lattice windows, an open front with a low board
WALL = 1.02       # the height of the walls over the floor
DADO = 0.46
posts_f = (BB + 0.04, (BB + BF) / 2, BF - 0.04)
for sx in (-1, 1):
    for f in posts_f:
        box('frame', sx * BW, -f, FLOOR + WALL / 2, 0.07, 0.07, WALL)
    # rails: sill, dado rail, top plate
    for z, h in ((0.035, 0.07), (DADO, 0.055), (WALL - 0.03, 0.07)):
        box('frame', sx * BW, -(BF + BB) / 2, FLOOR + z, 0.075, BF - BB, h)
    for a, b in ((posts_f[0], posts_f[1]), (posts_f[1], posts_f[2])):
        mid = (a + b) / 2
        ln = b - a - 0.07
        # the dado: upright boards
        nb = 5
        for i in range(nb):
            f = a + 0.035 + (i + 0.5) * ln / nb
            box('panel', sx * BW, -f, FLOOR + DADO / 2 + 0.02, 0.03, ln / nb - 0.006, DADO - 0.07)
        # the window: a lattice of upright and level slats, a red blind behind it
        for i in range(1, 8):
            f = a + 0.035 + i * ln / 8
            box('lattice', sx * BW, -f, FLOOR + (DADO + WALL) / 2, 0.022, 0.018, WALL - DADO - 0.08)
        for i in range(1, 4):
            box('lattice', sx * (BW + 0.004), -mid, FLOOR + DADO + i * (WALL - DADO - 0.03) / 4, 0.018, ln, 0.018)
        box('curtain', sx * (BW - 0.025), -mid, FLOOR + (DADO + WALL) / 2, 0.008, ln, WALL - DADO - 0.07)
# the back: boarded below, a hanging red curtain above (the passenger climbs in from behind)
box('frame', 0, -BB - 0.04, FLOOR + 0.035, 2 * BW, 0.07, 0.07)
box('frame', 0, -BB - 0.04, FLOOR + WALL - 0.03, 2 * BW, 0.07, 0.07)
for i in range(8):
    x = -BW + 0.04 + (i + 0.5) * (2 * BW - 0.08) / 8
    box('panel', x, -BB - 0.04, FLOOR + 0.2, (2 * BW - 0.08) / 8 - 0.006, 0.03, 0.3)
box('frame', 0, -BB - 0.04, FLOOR + 0.36, 2 * BW, 0.06, 0.05)


def curtain(f, z0, z1, x0, x1, n=24, depth=0.03, face=1):
    rows = []
    for j in range(7):
        z = z1 + (z0 - z1) * j / 6
        rows.append([Vector((x0 + (x1 - x0) * i / n, -f - face * depth * math.sin(i * 1.9) * (0.4 + 0.6 * j / 6), z)) for i in range(n + 1)])
    grid_surface('curtain', rows)
    grid_surface('curtain', [list(reversed(r)) for r in rows])


curtain(BB + 0.02, FLOOR + 0.4, FLOOR + WALL - 0.04, -BW + 0.05, BW - 0.05, face=-1)
# the front: a low dashboard, the upper half open under a short tied-back curtain at each side
box('frame', 0, -BF + 0.04, FLOOR + 0.035, 2 * BW, 0.07, 0.07)
for i in range(8):
    x = -BW + 0.04 + (i + 0.5) * (2 * BW - 0.08) / 8
    box('panel', x, -BF + 0.04, FLOOR + 0.2, (2 * BW - 0.08) / 8 - 0.006, 0.03, 0.3)
box('frame', 0, -BF + 0.04, FLOOR + 0.36, 2 * BW, 0.06, 0.05)
for sx in (-1, 1):
    curtain(BF - 0.03, FLOOR + 0.42, FLOOR + WALL - 0.04, sx * (BW - 0.05), sx * (BW - 0.33), n=8, depth=0.025)

# ------------------------------------------------------------------ the roof: bowed like a barrel, overhanging far in front, fringed
RF, RB = BF + 0.85, BB - 0.38
RH = 0.42         # the roof's rise over the wall plates
RW = BW + 0.2


def roof_z(x, f):
    # a little lift toward the front lip, as the murals draw it
    t = (f - BB) / (RF - BB)
    return FLOOR + WALL + RH * (1 - (x / RW) ** 2) ** 0.75 + 0.1 * max(0.0, t) ** 2 - 0.02


NX, NF = 20, 24
top, under = [], []
for j in range(NF + 1):
    f = RB + (RF - RB) * j / NF
    top.append([Vector((RW * (2 * i / NX - 1), -f, roof_z(RW * (2 * i / NX - 1) * 0.985, f) + 0.035)) for i in range(NX + 1)])
    under.append([Vector((RW * (2 * i / NX - 1), -f, roof_z(RW * (2 * i / NX - 1) * 0.985, f))) for i in range(NX + 1)])
grid_surface('cover', [list(reversed(r)) for r in top])   # facing up and out
grid_surface('coverIn', under)                             # facing down into the car
# the lacquered rim round the roof, and the ribs under it
edge = [top[0][i] for i in range(NX + 1)] + [top[j][NX] for j in range(1, NF + 1)] + [top[NF][i] for i in range(NX - 1, -1, -1)] + [top[j][0] for j in range(NF - 1, -1, -1)]
edge = [p - Vector((0, 0, 0.018)) for p in edge]
sweep('frame', edge, lambda i: Vector((edge[i].x, edge[i].y + (RF + RB) / 2, 0)), [(-0.02, -0.03), (0.02, -0.03), (0.02, 0.03), (-0.02, 0.03), (-0.02, -0.03)], smooth=False)
for j in range(0, NF + 1, 3):
    rib = [p - Vector((0, 0, 0.02)) for p in under[j]]
    sweep('frame', rib, (0, 1, 0), [(-0.02, -0.02), (0.02, -0.02), (0.02, 0.02), (-0.02, 0.02), (-0.02, -0.02)], smooth=False)
# cords laced over the cover, front to back
for i in (4, 10, 16):
    sweep('cord', [top[j][i] + Vector((0, 0, 0.004)) for j in range(NF + 1)], (1, 0, 0), [(-0.012, 0), (0, 0.01), (0.012, 0)], smooth=False)
# two slim posts carry the front overhang from the shafts
for sx in (-1, 1):
    f = RF - 0.12
    beam_between('frame', (sx * (BW - 0.1), -f, R + 0.2), (sx * (RW - 0.1), -f, roof_z(RW - 0.1, f)), 0.022, 0.018, 8)
# a red fringe (유소) along both eaves and across the front lip
for sx in (-1, 1):
    rows = [[Vector((sx * RW, -(RB + (RF - RB) * j / NF), roof_z(RW * 0.985, RB + (RF - RB) * j / NF) - d + 0.01)) for j in range(NF + 1)] for d in (0, 0.07, 0.14)]
    rows[2] = [p + Vector((0, 0, 0.012 * math.sin(k * 2.4))) for k, p in enumerate(rows[2])]
    grid_surface('curtain', rows)
    grid_surface('curtain', [list(reversed(r)) for r in rows])
rows = [[Vector((RW * (2 * i / NX - 1), -RF, roof_z(RW * (2 * i / NX - 1) * 0.985, RF) - d + 0.01)) for i in range(NX + 1)] for d in (0, 0.07, 0.14)]
rows[2] = [p + Vector((0, 0, 0.012 * math.sin(k * 2.4))) for k, p in enumerate(rows[2])]
grid_surface('curtain', rows)
grid_surface('curtain', [list(reversed(r)) for r in rows])
# a step hung behind
box('frame', 0, -BB + 0.22, FLOOR - 0.3, 0.7, 0.2, 0.035)
for sx in (-1, 1):
    box('iron', sx * 0.33, -BB + 0.2, FLOOR - 0.17, 0.02, 0.02, 0.26)

# ------------------------------------------------------------------ the ox: lofted masses made one skin
body = bmesh.new()


def loft(rings, cap=True):
    vs = [[body.verts.new(p) for p in ring] for ring in rings]
    n = len(vs[0])
    for j in range(len(vs) - 1):
        for i in range(n):
            i2 = (i + 1) % n
            body.faces.new((vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]))
    if cap:
        body.faces.new(list(reversed(vs[0])))
        body.faces.new(vs[-1])


def tube(pts, x=0.0, n=16):
    rings = []
    for i, (f, z, d, w) in enumerate(pts):
        a = pts[max(i - 1, 0)]
        b = pts[min(i + 1, len(pts) - 1)]
        t = Vector((b[0] - a[0], b[1] - a[1])).normalized()
        u = Vector((-t.y, t.x))
        rings.append([P(OX + f + u.x * d * math.cos(2 * math.pi * k / n), z + u.y * d * math.cos(2 * math.pi * k / n), x + w * math.sin(2 * math.pi * k / n)) for k in range(n)])
    loft(rings)


def ellipsoid(c, r, n=14):
    rings = []
    for j in range(1, n):
        ph = math.pi * j / n
        rings.append([c + Vector((r[0] * math.sin(ph) * math.sin(2 * math.pi * k / n), -r[1] * math.cos(ph), r[2] * math.sin(ph) * math.cos(2 * math.pi * k / n))) for k in range(n)])
    loft(rings)


TRUNK = [(-1.30, 1.17, 0.96, 0.10, 0.1), (-1.25, 1.27, 0.80, 0.22, 0.1), (-1.08, 1.31, 0.70, 0.29, 0.15), (-0.82, 1.29, 0.6, 0.35, 0.2), (-0.5, 1.265, 0.54, 0.38, 0.25),
         (-0.22, 1.285, 0.57, 0.36, 0.35), (0.0, 1.35, 0.6, 0.32, 0.55), (0.15, 1.30, 0.66, 0.26, 0.5), (0.28, 1.2, 0.72, 0.2, 0.4), (0.36, 1.06, 0.82, 0.1, 0.3)]
rings = []
for (f, zt, zb, w, k) in TRUNK:
    zc = zb + (zt - zb) * 0.45
    ring = []
    for i in range(24):
        a = 2 * math.pi * i / 24
        s, c = math.sin(a), math.cos(a)
        ring.append(P(OX + f, zc + ((zt - zc) if c > 0 else (zc - zb)) * math.copysign(abs(c) ** 0.9, c), w * math.copysign(abs(s) ** 0.8, s) * (1 - k * max(0.0, c) ** 2)))
    rings.append(ring)
loft(rings)
tube([(0.16, 0.98, 0.32, 0.19), (0.3, 1.07, 0.28, 0.17), (0.45, 1.16, 0.23, 0.145), (0.58, 1.23, 0.19, 0.13), (0.67, 1.27, 0.16, 0.12)], n=18)
# the dewlap
tube([(0.2, 0.74, 0.1, 0.035), (0.34, 0.8, 0.09, 0.03), (0.48, 0.92, 0.06, 0.025), (0.56, 1.02, 0.03, 0.02)], n=10)
POLL, MUZZLE = Vector((0.66, 1.34)), Vector((1.02, 1.0))
HDIR = (MUZZLE - POLL).normalized()
HLEN = (MUZZLE - POLL).length
HUP = Vector((-HDIR.y, HDIR.x))
if HUP.x < 0:
    HUP = -HUP
hp = []
for (t, d, w) in ((-0.05, 0.09, 0.1), (0.0, 0.125, 0.125), (0.2, 0.13, 0.13), (0.45, 0.105, 0.105), (0.7, 0.085, 0.085), (0.9, 0.08, 0.09), (0.98, 0.07, 0.085), (1.03, 0.035, 0.05)):
    c = POLL + HDIR * (t * HLEN) - HUP * (d - 0.08)
    hp.append((c.x, c.y, d, w))
tube(hp, n=16)
for sx in (-1, 1):
    # ears, held out level under the horns
    rings = []
    for (h, r) in ((0.0, 0.03), (0.07, 0.04), (0.14, 0.03), (0.19, 0.004)):
        c = P(OX + POLL.x + 0.02, POLL.y - 0.075 + 0.02 * h / 0.19, sx * (0.1 + h))
        rings.append([c + Vector((0, r * math.cos(2 * math.pi * k / 8) * 0.5, r * math.sin(2 * math.pi * k / 8))) for k in range(8)])
    loft(rings)
    ellipsoid(P(OX + 0.1, 0.95, sx * 0.19), (0.09, 0.17, 0.25))
    ellipsoid(P(OX - 1.02, 0.98, sx * 0.19), (0.12, 0.25, 0.29))
    tube([(0.1, 0.9, 0.16, 0.1), (0.09, 0.66, 0.1, 0.08), (0.085, 0.5, 0.072, 0.064), (0.085, 0.42, 0.078, 0.068), (0.085, 0.36, 0.058, 0.053), (0.085, 0.17, 0.052, 0.047),
          (0.09, 0.105, 0.064, 0.057), (0.1, 0.06, 0.06, 0.062), (0.11, 0.0, 0.074, 0.074)], sx * 0.19, 14)
    tube([(-1.0, 0.92, 0.22, 0.11), (-0.97, 0.72, 0.15, 0.092), (-1.06, 0.57, 0.1, 0.068), (-1.14, 0.48, 0.076, 0.057), (-1.125, 0.41, 0.06, 0.052), (-1.1, 0.18, 0.053, 0.047),
          (-1.095, 0.105, 0.064, 0.057), (-1.075, 0.06, 0.06, 0.062), (-1.06, 0.0, 0.074, 0.074)], sx * 0.2, 14)
# the tail: a thin switch with a tuft
tube([(-1.27, 1.2, 0.035, 0.035), (-1.34, 1.14, 0.028, 0.028), (-1.37, 0.95, 0.02, 0.02), (-1.375, 0.7, 0.017, 0.017), (-1.37, 0.58, 0.035, 0.03), (-1.36, 0.46, 0.04, 0.035), (-1.35, 0.38, 0.01, 0.01)], n=8)
bmesh.ops.recalc_face_normals(body, faces=body.faces)
me = bpy.data.meshes.new('ox_raw')
body.to_mesh(me)
body.free()
ob = bpy.data.objects.new('ox_raw', me)
bkit.scene.collection.objects.link(ob)
rm = ob.modifiers.new('remesh', 'REMESH')
rm.mode = 'VOXEL'
rm.voxel_size = 0.012
rm.use_smooth_shade = True
sm = ob.modifiers.new('smooth', 'SMOOTH')
sm.factor = 0.6
sm.iterations = 10
dc = ob.modifiers.new('decimate', 'DECIMATE')
dc.ratio = 0.1
skin = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
bpy.data.objects.remove(ob)
op = part('ox')
op.bm.from_mesh(skin)
for f in op.bm.faces:
    f.smooth = True
print('[cart] ox faces', len(op.bm.faces))
# horns: short, curving out, forward and up
for sx in (-1, 1):
    pts = []
    for i in range(9):
        t = i / 8
        pts.append((P(OX + POLL.x + 0.01 + 0.1 * t * t, POLL.y + 0.0 + 0.16 * t ** 1.5, sx * (0.09 + 0.17 * math.sin(t * 1.6))), 0.032 * (1 - t) ** 0.7 + 0.003))
    rs = []
    for i, (c, r) in enumerate(pts):
        a = pts[max(i - 1, 0)][0]
        b = pts[min(i + 1, len(pts) - 1)][0]
        t = (b - a).normalized()
        u = t.cross(Vector((0, 1, 0))).normalized()
        v = t.cross(u)
        rs.append([c + (u * math.cos(2 * math.pi * k / 10) + v * math.sin(2 * math.pi * k / 10)) * r for k in range(11)])
    grid_surface('horn', rs)
    # eyes
    ec = POLL + HDIR * 0.3 * HLEN + HUP * 0.02
    c = P(OX + ec.x, ec.y, sx * 0.118)
    rs = []
    for j in range(1, 6):
        ph = math.pi * j / 6
        rs.append([c + Vector((0.022 * math.cos(ph) * sx, 0.022 * math.sin(ph) * math.cos(2 * math.pi * k / 10), 0.022 * math.sin(ph) * math.sin(2 * math.pi * k / 10))) for k in range(11)])
    grid_surface('eye', rs)
    grid_surface('eye', [list(reversed(r)) for r in rs])

# ------------------------------------------------------------------ the yoke (멍에) on the neck before the withers, lashed to the shaft tips; the nose rope
yk = []
for i in range(21):
    a = math.pi * i / 20
    yk.append(Vector((0.46 * math.cos(a), -(OX + 0.2), 1.02 + 0.36 * math.sin(a) ** 0.7)))
sweep('frame', yk, (0, 1, 0), [(math.cos(q * math.pi / 4) * 0.05, math.sin(q * math.pi / 4) * 0.04) for q in range(8, -1, -1)], caps=True)
for sx in (-1, 1):
    tip = SHAFT_TIP.copy()
    tip.x = sx * abs(tip.x)
    for k in range(4):
        ring = [tip + Vector((0, 0.05 + k * 0.035, 0)) + Vector((0.075 * math.cos(a * math.pi / 6), 0, 0.075 * math.sin(a * math.pi / 6))) for a in range(13)]
        sweep('cord', ring, (0, 1, 0), [(math.cos(q * math.pi / 3) * 0.012, math.sin(q * math.pi / 3) * 0.012) for q in range(7)])
    # a strap under the throat keeps the yoke down
    under = [Vector((sx * 0.44 * math.cos(a), -(OX + 0.2), 1.02 - 0.3 * math.sin(a))) for a in [math.pi / 2 * q / 8 for q in range(9)]]
    sweep('cord', under, (0, 1, 0), [(-0.02, -0.004), (0.02, -0.004), (0.02, 0.004), (-0.02, 0.004), (-0.02, -0.004)], smooth=False)
nose = P(OX + MUZZLE.x - 0.02, MUZZLE.y + 0.02, 0)
ring = [nose + Vector((0, 0.035 * math.cos(a * math.pi / 8), -0.045 + 0.035 * math.sin(a * math.pi / 8))) for a in range(17)]
sweep('iron', ring, (1, 0, 0), [(math.cos(q * math.pi / 3) * 0.005, math.sin(q * math.pi / 3) * 0.005) for q in range(7)])
rope = []
for i in range(25):
    t = i / 24
    p = (nose + Vector((0, 0, -0.08))).lerp(Vector((0.36, -(OX + 0.2), 1.3)), t)
    p.z -= 0.16 * math.sin(math.pi * t)
    p.x += 0.12 * math.sin(math.pi * t)
    rope.append(p)
sweep('cord', rope, (1, 0, 0), [(math.cos(q * math.pi / 3) * 0.009, math.sin(q * math.pi / 3) * 0.009) for q in range(7)])

# ------------------------------------------------------------------ materials
M = {}


def wood(name, lo, hi, rough=0.75, grain=(0.6, 0.05, 6), wear=1.3, dist=0.03):
    nt, b = make(M, name, rough)
    c = coord(nt)
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = grain
    link(nt, c, mp.inputs['Vector'])
    grain = noise(nt, 6, 8, mp.outputs['Vector'])
    col = ramp(nt, grain, [(0.3, lo), (0.7, hi)])
    em = edge_mask(nt, dist)
    col = mix_rgb(nt, em, col, tuple(min(1, x * wear) for x in hi))
    link(nt, col, b.inputs['Base Color'])
    # hands and harness rub the edges smooth; the grain stands in low relief
    bkit.rough_map(nt, b, em, rough, rough * 0.7)
    bkit.bump(nt, b, grain, 0.3, 0.004)
    return nt, b


def plain(name, lo, hi, rough, scale=18, metal=0.0):
    nt, b = make(M, name, rough, metal)
    link(nt, ramp(nt, noise(nt, scale, 5, coord(nt)), [(0.3, lo), (0.7, hi)]), b.inputs['Base Color'])


wood('frame', (0.012, 0.01, 0.009), (0.035, 0.028, 0.024), 0.42, wear=2.2)          # black lacquer, rubbed brown at the edges
wood('wheel', (0.16, 0.09, 0.045), (0.26, 0.15, 0.08), 0.75, grain=(4, 4, 0.4))
wood('wheelDark', (0.03, 0.02, 0.012), (0.05, 0.035, 0.02), 0.8)
wood('spoke', (0.2, 0.12, 0.06), (0.3, 0.18, 0.1), 0.7, grain=(3, 3, 3))
wood('board', (0.2, 0.13, 0.07), (0.3, 0.2, 0.11), 0.8)
wood('panel', (0.2, 0.05, 0.03), (0.3, 0.08, 0.045), 0.5, grain=(3, 3, 0.3))            # red-brown lacquered boards
wood('lattice', (0.012, 0.01, 0.009), (0.03, 0.025, 0.02), 0.5)
plain('mat', (0.42, 0.33, 0.16), (0.55, 0.44, 0.24), 0.9, 60)
plain('curtain', (0.33, 0.02, 0.015), (0.48, 0.04, 0.03), 0.8, 9)
plain('cord', (0.3, 0.03, 0.02), (0.42, 0.05, 0.035), 0.85, 40)
plain('horn', (0.25, 0.22, 0.17), (0.5, 0.46, 0.38), 0.4, 6)
plain('eye', (0.008, 0.005, 0.004), (0.012, 0.008, 0.006), 0.15)
for nm in ('iron', 'tyre'):
    nt, b = make(M, nm, 0.55, 1.0)
    c = coord(nt)
    col = ramp(nt, noise(nt, 40, 4, c), [(0.3, (0.1, 0.1, 0.105)), (0.7, (0.2, 0.2, 0.21))])
    rust = ramp(nt, noise(nt, 7, 6, c), [(0.5, (0, 0, 0)), (0.75, (1, 1, 1))])
    col = mix_rgb(nt, rust, col, (0.16, 0.1, 0.07))
    bkit.rough_map(nt, b, rust, 0.5, 0.85)
    link(nt, mix_rgb(nt, edge_mask(nt, 0.015), col, (0.4, 0.4, 0.42)), b.inputs['Base Color'])
# the cover: tan oiled cloth over woven bamboo, weathered along the crown
for nm, lo, hi in (('cover', (0.36, 0.26, 0.13), (0.5, 0.38, 0.2)), ('coverIn', (0.2, 0.15, 0.08), (0.3, 0.22, 0.12))):
    nt, b = make(M, nm, 0.8)
    c = coord(nt)
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.inputs['Scale'].default_value = 14
    wv.inputs['Distortion'].default_value = 1.0
    link(nt, c, wv.inputs['Vector'])
    weave = ramp(nt, wv.outputs['Fac'], [(0.0, lo), (1.0, hi)])
    stain = ramp(nt, noise(nt, 2.5, 6, c), [(0.4, (0, 0, 0)), (0.8, (0.6, 0.6, 0.6))])
    link(nt, mix_rgb(nt, stain, weave, tuple(x * 0.55 for x in lo)), b.inputs['Base Color'])
# the ox: the yellow-brown coat of the native ox, paler under the belly and round the muzzle, slate hooves
nt, b = make(M, 'ox', 0.65)
c = coord(nt)
coat = ramp(nt, noise(nt, 4, 6, c), [(0.3, (0.2, 0.095, 0.035)), (0.7, (0.3, 0.16, 0.065))])
col = mix_rgb(nt, bkit.height_grime(nt, 0.55, 0.85), (0.36, 0.24, 0.12), coat)
col = mix_rgb(nt, bkit.height_grime(nt, 0.05, 0.065), (0.07, 0.065, 0.06), col)
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
link(nt, c, sep.inputs[0])
mr = nt.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = -(OX + 0.95)
mr.inputs['From Max'].default_value = -(OX + 1.02)
link(nt, sep.outputs['Y'], mr.inputs['Value'])
col = mix_rgb(nt, mr.outputs['Result'], col, (0.5, 0.38, 0.3))
link(nt, col, b.inputs['Base Color'])

VIEWS = (((5.2, -6.2, 2.6), (0, -1.2, 1.2), 40), ((3.0, 2.6, 1.9), (0, -0.2, 1.3), 35), ((-3.2, -6.0, 1.6), (0, -2.2, 1.0), 40))
vkit.finish(OUT, M, {'ox': 0.5, 'frame': 0.5, 'wheel': 0.5, 'spoke': 0.25, 'cover': 0.5, 'coverIn': 0.25, 'panel': 0.25, 'board': 0.25, 'curtain': 0.25,
                     'lattice': 0.125, 'wheelDark': 0.06, 'mat': 0.125, 'cord': 0.125, 'horn': 0.06, 'eye': 0.03, 'iron': 0.25, 'tyre': 0.25},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.4, ground=0.0,
            bevels={'frame': 0.008, 'panel': 0.004, 'board': 0.004}, thin=('curtain', 'eye'), solid=('cord',), shells=('frame', 'iron', 'wheel', 'tyre', 'spoke'),
            pbr=('wheel', 'spoke', 'frame', 'iron', 'tyre'), pbr_scale=0.5)
