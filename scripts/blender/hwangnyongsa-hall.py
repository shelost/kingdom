"""
The central golden hall of Hwangnyongsa (황룡사 중금당), Silla's great royal temple, as the Gyeongju stage builds it.

    ~/blender/blender -b --python scripts/blender/hwangnyongsa-hall.py -- \
        static/models/sites/hwangnyongsa-hall.glb [--preview <png>] [--quick]

RECORD (Samguk Sagi and Samguk Yusa; the 1976-83 excavation): the temple was begun in 553 and the golden hall
finished in 584; it held the sixteen-foot Buddha cast in 574. The dig found three golden halls side by side
behind the pagoda, the middle the largest, on stone platforms with column stones in rows, and a chimi (ridge-end
tile) 1.82 m tall, the largest known in East Asia: a tall wing with stepped feather ribs down its outer edge
and a row of lotus faces along its foot. Grey roof tiles and lotus roof-end tiles.
READING: the hall's size is the stage's own (src/lib/stage/build/moon.ts: nine bays of 4.4-5.4 m by four of
4.2-4.6 m, columns 6.2 m, a two-tier platform 1.9 m high); the hip-and-gable roof (팔작), drawn after the
Tamamushi shrine and the Horyu-ji golden hall that Baekje-trained builders raised in Japan in the same
century; doors across the front, walls with high windows on the other sides; the bracket sets; the colours
(red-ochre columns, green brackets with red ends, white walls, grey tile).
INVENTION: the door leaves and lattices, the stairs' stringers.

Z is up; the front (doors, stairs) faces -Y (three.js +z, the stage's 's'). The origin is on the ground at the
centre of the platform.
"""
import math
import os
import random
import sys
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import sitekit as sk  # noqa: E402
from bkit import box, cyl, part  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
random.seed(584)

BAYS = [4.4, 4.6, 4.6, 4.8, 5.4, 4.8, 4.6, 4.6, 4.4]
DEPTH = [4.2, 4.6, 4.6, 4.2]
COLH = 6.2
BASE = 1.9
R = 0.42
W = sum(BAYS)
D = sum(DEPTH)
HX, HY = W / 2, D / 2
PAD = 1.6


def nodes(bays):
    out = [-sum(bays) / 2]
    for b in bays:
        out.append(out[-1] + b)
    return out


XS, YS = nodes(BAYS), nodes(DEPTH)


def surface(name, rows, uv=None, smooth=True):
    p = part(name)
    bm = p.bm
    vs = [[bm.verts.new(Vector(q)) for q in row] for row in rows]
    for j in range(len(vs) - 1):
        for i in range(len(vs[j]) - 1):
            idx = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))
            try:
                f = bm.faces.new([vs[b][a] for a, b in idx])
            except ValueError:
                continue
            f.smooth = smooth
            if uv:
                for l, (a, b) in zip(f.loops, idx):
                    l[p.uv].uv = uv(a, b)


def side_frame(s):
    """For side s (0 front -Y, 1 east +X, 2 back +Y, 3 west -X): a function (u along, n outward) -> (x, y),
    and the half-lengths (along, across)."""
    if s == 0:
        return (lambda u, n: (u, -n)), HX, HY
    if s == 1:
        return (lambda u, n: (n, u)), HY, HX
    if s == 2:
        return (lambda u, n: (-u, n)), HX, HY
    return (lambda u, n: (-n, -u)), HY, HX


# ------------------------------------------------------------------ the platform: two tiers of frame-built stone
def tier(z0, z1, hx, hy, posts_every=3.2, name='stone'):
    """A frame-type platform tier (가구식 기단): a ground course, face slabs between posts, a cap."""
    for s in range(4):
        P, along, across = side_frame(s)
        a = hx if s % 2 == 0 else hy
        n = hy if s % 2 == 0 else hx
        cap = 0.2
        k = max(2, int(round(2 * a / posts_every)))
        for i in range(k):
            u0, u1 = -a + 2 * a * i / k, -a + 2 * a * (i + 1) / k
            x, y = P((u0 + u1) / 2, n - 0.12)
            lx = (u1 - u0 - 0.24) if s % 2 == 0 else 0.24
            ly = 0.24 if s % 2 == 0 else (u1 - u0 - 0.24)
            box(name, x, y, (z0 + 0.15 + z1 - cap) / 2, lx, ly, z1 - cap - z0 - 0.15)
            # the post between slabs, a little proud
            x, y = P(u0, n - 0.1)
            box(name, x, y, (z0 + 0.15 + z1 - cap) / 2, 0.36 if s % 2 == 0 else 0.3, 0.3 if s % 2 == 0 else 0.36, z1 - cap - z0 - 0.15)
    # ground course and cap as long rectangles (the platform is not square, so built side by side)
    for (zz0, zz1, grow) in ((z0, z0 + 0.15, 0.08), (z1 - 0.2, z1, 0.14)):
        for s in range(4):
            if s % 2 == 0:
                y = (hy + grow / 2 - 0.25) * (1 if s == 2 else -1)
                pieces = 7
                for i in range(pieces):
                    x0 = -hx - grow + (2 * (hx + grow)) * i / pieces
                    x1 = -hx - grow + (2 * (hx + grow)) * (i + 1) / pieces
                    sk.block(name, (x0 + x1) / 2, y, (zz0 + zz1) / 2, x1 - x0 - 0.008, 0.5 + grow, zz1 - zz0)
            else:
                x = (hx + grow / 2 - 0.25) * (1 if s == 1 else -1)
                pieces = 3
                for i in range(pieces):
                    y0 = -hy + 0.25 + (2 * (hy - 0.25)) * i / pieces
                    y1 = -hy + 0.25 + (2 * (hy - 0.25)) * (i + 1) / pieces
                    sk.block(name, x, (y0 + y1) / 2, (zz0 + zz1) / 2, 0.5 + grow, y1 - y0 - 0.008, zz1 - zz0)


Z1 = BASE * 0.45
LX, LY = HX + PAD + 0.8, HY + PAD + 0.8
UX, UY = HX + PAD, HY + PAD
tier(-0.3, Z1, LX, LY)
box('core', 0, 0, Z1 / 2 - 0.1, 2 * LX - 0.6, 2 * LY - 0.6, Z1 + 0.3)
# the lower tier's top: a walk of flat stones round the upper tier
box('pave', 0, 0, Z1 - 0.02, 2 * LX - 0.2, 2 * LY - 0.2, 0.04)
tier(Z1, BASE, UX, UY)
box('core', 0, 0, (Z1 + BASE) / 2 - 0.1, 2 * UX - 0.6, 2 * UY - 0.6, BASE - Z1)
box('pave', 0, 0, BASE - 0.03, 2 * UX - 0.4, 2 * UY - 0.4, 0.06)

# stairs: three flights on the front, to the middle bay and the bays either side of it
for cx, wdt in ((0.0, 4.4), (-(BAYS[4] / 2 + BAYS[3] + BAYS[2] / 2), 3.0), ((BAYS[4] / 2 + BAYS[5] + BAYS[6] / 2), 3.0)):
    n = 10
    for k in range(n):
        z = BASE * (k + 1) / n
        d = UY + (n - k) * 0.34
        sk.block('stone', cx, -(d - 0.17), z / 2 - 0.05, wdt, 0.36, z + 0.1)
    for e in (-1, 1):
        a = Vector((cx + e * (wdt / 2 + 0.2), -UY, BASE + 0.05))
        b2 = Vector((cx + e * (wdt / 2 + 0.2), -(UY + n * 0.34 + 0.25), 0.15))
        bkit.square_between('stone', a, b2, 0.4, 0.34)

# ------------------------------------------------------------------ columns, walls, doors
Z0 = BASE
for (x, y) in {(x, y) for x in XS for y in (YS[0], YS[-1])} | {(x, y) for x in (XS[0], XS[-1]) for y in YS}:
    sk.block('stone', x, y, Z0 + 0.06, R * 3.2, R * 3.2, 0.16, taper=0.06)
    cyl('column', x, y, Z0 + 0.12, Z0 + COLH * 0.35, R * 0.97, R, 14)
    cyl('column', x, y, Z0 + COLH * 0.35, Z0 + COLH, R, R * 0.88, 14)
# the inner columns, seen through the open doors
for x in XS[1:-1]:
    for y in YS[1:-1]:
        cyl('column', x, y, Z0, Z0 + COLH + 1.4, R * 1.05, R * 0.95, 10)

WT = 0.2
for s in range(4):
    P, along, across = side_frame(s)
    nds = XS if s % 2 == 0 else YS
    for i in range(len(nds) - 1):
        u0, u1 = nds[i] + R * 0.8, nds[i + 1] - R * 0.8
        um, w = (u0 + u1) / 2, u1 - u0
        x, y = P(um, across)
        sx, sy = (w, WT) if s % 2 == 0 else (WT, w)
        tx, ty = (w, WT + 0.06) if s % 2 == 0 else (WT + 0.06, w)
        if s == 0:
            # double doors in every front bay, under a transom lattice
            dh = COLH * 0.74
            box('door', x, y + 0.05, Z0 + 0.3 + (dh - 0.3) / 2, sx, sy, dh - 0.3)
            box('column', x, y, Z0 + 0.15, tx, ty, 0.3)
            box('column', x, y, Z0 + dh, tx, ty, 0.16)
            box('lattice', x, y + 0.02, Z0 + dh + (COLH - dh) / 2, sx, sy, COLH - dh - 0.1)
            # the leaves' meeting stile and frame
            box('column', x, y - 0.03, Z0 + dh / 2 + 0.15, 0.1 if s % 2 == 0 else WT + 0.06, WT + 0.06 if s % 2 == 0 else 0.1, dh - 0.3)
        else:
            # plastered wall, a band of high lattice windows in the middle bays
            win = (s == 2 and abs(um) < 6) or (s % 2 == 1 and 0 < i < len(nds) - 2)
            box('wall', x, y, Z0 + COLH * 0.36, sx, sy, COLH * 0.72)
            box('column', x, y, Z0 + 0.15, tx, ty, 0.3)
            box('column', x, y, Z0 + COLH * 0.72, tx, ty, 0.16)
            box('lattice' if win else 'wall', x, y, Z0 + COLH * 0.86, sx, sy, COLH * 0.28)
    # lintel and plate
    L = 2 * along + 2 * R
    x, y = P(0, across)
    box('paint', x, y, Z0 + COLH - 0.22, L if s % 2 == 0 else R * 1.3, R * 1.3 if s % 2 == 0 else L, 0.44)
    box('paint', x, y, Z0 + COLH + 0.12, (L + 0.4) if s % 2 == 0 else R * 1.7, R * 1.7 if s % 2 == 0 else (L + 0.4), 0.24)
# a dark interior behind the doors
box('dark', 0, 0, Z0 + COLH / 2, W - 1.2, D - 1.2, COLH)

# ------------------------------------------------------------------ bracket sets on every column and between them
ZB = Z0 + COLH + 0.24
BH = 0.36


def bracket(x, y, ox, oy, corner=False):
    box('paint', x, y, ZB + BH * 0.5, R * 1.8, R * 1.8, BH)
    outs = [(ox, 0), (0, oy)] if corner else [(ox, oy)]
    for dx, dy in outs:
        for k, (reach, wide) in enumerate(((0.65, 2.3), (1.3, 1.7))):
            zz = ZB + BH * (1.5 + k)
            box('paint', x + dx * reach * 0.5, y + dy * reach * 0.5, zz, max(0.26, abs(dx) * reach * 1.4), max(0.26, abs(dy) * reach * 1.4), BH * 0.9)
            cx, cy = x + dx * reach, y + dy * reach
            box('paint', cx, cy, zz + BH * 0.6, max(0.26, abs(dy) * wide), max(0.26, abs(dx) * wide), BH * 0.6)
            box('paint', cx, cy, zz + BH * 1.1, R * 1.3, R * 1.3, BH * 0.45)
    if corner:
        for k in range(3):
            r = 0.6 + 0.65 * k
            box('paint', x + (1 if x > 0 else -1) * r * 0.7, y + (1 if y > 0 else -1) * r * 0.7, ZB + BH * (1.5 + k), 0.3, 1.5, BH * 0.9,
                rz=math.atan2(y, x) + math.pi / 2)


for x in XS:
    for y in (YS[0], YS[-1]):
        corner = x in (XS[0], XS[-1])
        bracket(x, y, (1 if x > 0 else -1) if corner else 0, 1 if y > 0 else -1, corner)
for y in YS[1:-1]:
    for x in (XS[0], XS[-1]):
        bracket(x, y, 1 if x > 0 else -1, 0)
# the inverted-V struts (인자형 화반) between columns, as in the tomb murals and the Asuka halls
for s in range(4):
    P, along, across = side_frame(s)
    nds = XS if s % 2 == 0 else YS
    for i in range(len(nds) - 1):
        um = (nds[i] + nds[i + 1]) / 2
        a = P(um - 0.55, across)
        b2 = P(um, across)
        c = P(um + 0.55, across)
        bkit.square_between('paint', (a[0], a[1], ZB), (b2[0], b2[1], ZB + BH * 2.2), 0.18, 0.22)
        bkit.square_between('paint', (c[0], c[1], ZB), (b2[0], b2[1], ZB + BH * 2.2), 0.18, 0.22)
        box('paint', b2[0], b2[1], ZB + BH * 2.5, R * 1.3, R * 1.3, BH * 0.6)
TOP = ZB + BH * 4.2
PLATE = (HX + 1.45, HY + 1.45)
for s in range(4):
    P, along, across = side_frame(s)
    x, y = P(0, across + 1.45)
    L = 2 * (along + 1.45) + 0.3
    box('paint', x, y, TOP - 0.17, L if s % 2 == 0 else 0.34, 0.34 if s % 2 == 0 else L, 0.34)
box('dark', 0, 0, TOP - 0.3, W + 2.6, D + 2.6, 0.1)

# ------------------------------------------------------------------ the hip-and-gable roof
PITCH = 0.42
OVER = 3.6
EX, EY = HX + OVER, HY + OVER
Z_EAVE = TOP - 0.25
LIFT, SWEEP, SAG = 0.85, 1.1, 0.3
# the hipped skirt rises to the foot of the gable section
GX, GY = HX - 2.6, HY * 0.42
Z_G = Z_EAVE + 3.4
Z_RIDGE = Z_G + GY * 0.95 + 0.6


def edge_half(u, base):
    return base + SWEEP * abs(u) ** 3 - SAG * (1 - u * u)


ROWS = 6
for s in range(4):
    P, along, across = side_frame(s)
    e_along = EX if s % 2 == 0 else EY
    e_across = EY if s % 2 == 0 else EX
    g_along = GX if s % 2 == 0 else GY
    g_across = GY if s % 2 == 0 else GX
    ncol = max(24, int(round(2 * e_along / PITCH)))
    rows = []
    for j in range(ROWS + 1):
        t = j / ROWS
        zt = Z_EAVE + (Z_G - Z_EAVE) * (t ** 1.5)
        row = []
        for i in range(ncol * 3 + 1):
            u = -1 + 2 * i / (ncol * 3)
            ea = e_along + SWEEP * abs(u) ** 3
            ec = edge_half(u, e_across)
            ha = ea + (g_along - ea) * t
            hc = ec + (g_across - ec) * t
            zl = LIFT * abs(u) ** 2.6 * (1 - t) ** 1.4
            cov = (0.08 if i % 3 == 1 else -0.02) * (1 - 0.5 * t)
            if abs(u) > 0.985:
                cov = 0.0
            x, y = P(u * ha, hc)
            row.append((x, y, zt + zl + cov))
        rows.append(row)
    surface('tile', rows, uv=lambda a, b: (a / 6.0, b / ROWS * 5.0))
    # fascia and soffit
    fas, sof = [], []
    for i in range(ncol + 1):
        u = -1 + 2 * i / ncol
        ea = e_along + SWEEP * abs(u) ** 3
        ec = edge_half(u, e_across)
        zl = LIFT * abs(u) ** 2.6
        x, y = P(u * ea, ec)
        fas.append([(x, y, Z_EAVE + zl - 0.05), (x, y, Z_EAVE + zl - 0.5)])
        pa = (PLATE[0] if s % 2 == 0 else PLATE[1])
        pc = (PLATE[1] if s % 2 == 0 else PLATE[0])
        x2, y2 = P(u * pa, pc)
        sof.append([(x, y, Z_EAVE + zl - 0.5), (x2, y2, TOP)])
    surface('rafter', [[r[0] for r in fas], [r[1] for r in fas]], smooth=False)
    surface('rafter', [[r[1] for r in sof], [r[0] for r in sof]], smooth=False)
    # the hip ridge up the corner
    pts = []
    for j in range(ROWS + 1):
        t = j / ROWS
        zt = Z_EAVE + (Z_G - Z_EAVE) * (t ** 1.5)
        ea = e_along + SWEEP
        ec = edge_half(1.0, e_across)
        x, y = P(ea + (g_along - ea) * t, ec + (g_across - ec) * t)
        pts.append((x, y, zt + LIFT * (1 - t) ** 1.4 + 0.05))
    d = Vector(pts[-1]) - Vector(pts[0])
    lat = Vector((-d.y, d.x, 0)).normalized()
    bkit.sweep('ridge', pts, tuple(lat), [(-0.24, -0.05), (-0.2, 0.24), (0.0, 0.34), (0.2, 0.24), (0.24, -0.05)], smooth=True, caps=True)
    sk.blob('ridge', Matrix(), (pts[0][0], pts[0][1], pts[0][2] + 0.15), (0.3, 0.3, 0.34), seg=10, rings=6)

# the gable section: two slopes from the long sides of the skirt's top up to the ridge, gables at the ends
GO = 0.5     # the gable boards stand a little beyond the gable wall
for sgn in (-1, 1):
    rows = []
    for j in range(5):
        t = j / 4
        y = sgn * GY * (1 - t)
        z = Z_G + (Z_RIDGE - Z_G) * (t ** 0.85)
        row = []
        n = int(round(2 * (GX + GO) / PITCH)) * 3
        for i in range(n + 1):
            x = -(GX + GO) + 2 * (GX + GO) * i / n
            cov = (0.08 if i % 3 == 1 else -0.02) * (1 - 0.4 * t)
            row.append((x, y, z + cov))
        rows.append(row)
    if sgn > 0:
        rows = [list(reversed(r)) for r in rows]
    surface('tile', rows, uv=lambda a, b: (a / 6.0, b))
for e in (-1, 1):
    # the gable wall (박공 안쪽), set back, and the two gable boards
    p = part('gable')
    bm = p.bm
    tri = [bm.verts.new((e * (GX - 0.2), -GY, Z_G - 0.3)), bm.verts.new((e * (GX - 0.2), GY, Z_G - 0.3)),
           bm.verts.new((e * (GX - 0.2), 0, Z_RIDGE - 0.15))]
    f = bm.faces.new(tri if e > 0 else list(reversed(tri)))
    for sgn in (-1, 1):
        a = (e * (GX + GO), sgn * (GY + 0.15), Z_G - 0.15)
        b2 = (e * (GX + GO), 0, Z_RIDGE + 0.1)
        bkit.square_between('rafter', a, b2, 0.16, 0.5, up=(0, -sgn * 0.6, 1))
    # the gable's end tiles along the verge
    for sgn in (-1, 1):
        pts = [(e * (GX + GO + 0.05), sgn * GY * (1 - t), Z_G + (Z_RIDGE - Z_G) * (t ** 0.85) + 0.08) for t in [k / 6 for k in range(7)]]
        bkit.sweep('ridge', pts, (1, 0, 0), [(-0.16, -0.04), (-0.14, 0.16), (0.0, 0.22), (0.14, 0.16), (0.16, -0.04)], smooth=True, caps=True)

# the main ridge: a stack of tiles, a chimi at each end
rpts = [(x, 0, Z_RIDGE) for x in [-(GX + GO) + 2 * (GX + GO) * k / 12 for k in range(13)]]
bkit.sweep('ridge', rpts, (0, 1, 0), [(-0.34, -0.1), (-0.3, 0.5), (-0.24, 0.62), (0.0, 0.7), (0.24, 0.62), (0.3, 0.5), (0.34, -0.1)], smooth=False, caps=True)


def chimi(x, facing):
    """After the Hwangnyongsa chimi, 1.82 m: a tall wing rising from the ridge's end, curving inward, its
    outer edge stepped in feather ribs, a band of lotus faces along the foot."""
    H = 1.82
    prof = []
    for k in range(21):
        t = k / 20
        # the outer edge: rises from the ridge end and leans back over the ridge as it climbs
        u = 0.55 - 0.85 * t ** 1.6
        prof.append((u, H * t))
    for k in range(20, -1, -1):
        t = k / 20
        u = -0.6 - 0.1 * math.sin(t * math.pi) + 0.25 * t ** 2
        prof.append((u, H * t * 0.92))
    bkit.extrude_profile('chimi', [(facing * u, h) for u, h in prof], 0.62, (x, 0, Z_RIDGE + 0.55))
    # feather ribs stepped down the outer edge (the chimi's 날개 깃)
    for k in range(7):
        t = 0.18 + 0.11 * k
        u = 0.55 - 0.85 * t ** 1.6
        box('chimi', x + facing * (u - 0.08), 0, Z_RIDGE + 0.55 + H * t, 0.22, 0.72, 0.09)
    # the lotus faces along the foot
    for e in (-1, 1):
        for k in range(3):
            sk.blob('chimi', Matrix(), (x + facing * (0.35 - 0.3 * k), e * 0.33, Z_RIDGE + 0.7), (0.11, 0.05, 0.11), seg=10, rings=6)


for e in (-1, 1):
    chimi(e * (GX + GO - 0.3), e)

sk.chamfer('stone', 0.02)
print('[hwangnyongsa-hall] ridge at', round(Z_RIDGE + 0.7, 2), 'triangles', sk.tris())

# ------------------------------------------------------------------ materials
M = {}
sk.granite(M, 'stone', base=(0.43, 0.40, 0.35), grime=(-0.2, 1.4), lichen=0.4, streaks=0.3, lichen_pale=(0.52, 0.52, 0.48))
sk.granite(M, 'pave', base=(0.36, 0.33, 0.29), grime=None, lichen=0.5, streaks=0.0, edge=0.0, crevice=0.0, lichen_pale=(0.5, 0.5, 0.46))
sk.flat(M, 'core', (0.05, 0.045, 0.04), 1.0)
sk.timber(M, 'column', lo=(0.24, 0.06, 0.035), hi=(0.36, 0.1, 0.055), rough=0.62, grain=0.6, edge=0.02, worn=1.2)
sk.timber(M, 'paint', lo=(0.07, 0.2, 0.15), hi=(0.12, 0.28, 0.21), rough=0.66, grain=0.4, edge=0.02, worn=1.3)
sk.timber(M, 'rafter', lo=(0.1, 0.22, 0.16), hi=(0.16, 0.3, 0.22), rough=0.7, grain=0.4, edge=0.0)
sk.timber(M, 'door', lo=(0.2, 0.06, 0.035), hi=(0.3, 0.1, 0.055), rough=0.6, grain=1.0, edge=0.01, axis='z')
# lattice: a grid of red bars over dark paper-backed openings
nt, b = bkit.make(M, 'lattice', 0.7)
c = bkit.coord(nt)
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
bkit.link(nt, c, sep.inputs[0])
u = sk.math_node(nt, 'ADD', sep.outputs['X'], sep.outputs['Y'])
gu = sk.math_node(nt, 'PINGPONG', sk.math_node(nt, 'MULTIPLY', u, 6.0), 0.5)
gv = sk.math_node(nt, 'PINGPONG', sk.math_node(nt, 'MULTIPLY', sep.outputs['Z'], 6.0), 0.5)
bar = sk.math_node(nt, 'MAXIMUM', sk.math_node(nt, 'GREATER_THAN', gu, 0.36), sk.math_node(nt, 'GREATER_THAN', gv, 0.36))
col = bkit.mix_rgb(nt, bar, (0.05, 0.04, 0.035), (0.3, 0.09, 0.05))
bkit.link(nt, col, b.inputs['Base Color'])
sk.plaster(M, 'wall', base=(0.78, 0.75, 0.68), rough=0.93)
sk.plaster(M, 'gable', base=(0.74, 0.71, 0.64), rough=0.93)
nt, b = sk.fired_tile(M, 'tile', base=(0.075, 0.074, 0.072), rough=0.7, moss=0.35)
uvn = nt.nodes.new('ShaderNodeUVMap')
uvn.uv_map = 'UVMap'
sp = nt.nodes.new('ShaderNodeSeparateXYZ')
bkit.link(nt, uvn.outputs['UV'], sp.inputs[0])
bkit.bump(nt, b, sk.math_node(nt, 'FRACT', sk.math_node(nt, 'MULTIPLY', sp.outputs['Y'], 3.0)), strength=0.6, distance=0.03)
sk.fired_tile(M, 'ridge', base=(0.07, 0.068, 0.066), rough=0.7, moss=0.2)
sk.fired_tile(M, 'chimi', base=(0.08, 0.078, 0.075), rough=0.72, moss=0.15)
sk.flat(M, 'dark', (0.03, 0.025, 0.02), 1.0)

VIEWS = (((38.0, -62.0, 12.0), (0, 0, 7.5), 35), ((12.0, -26.0, 4.5), (6, -9, 6.0), 35), ((HX + 4, -8.0, Z_RIDGE + 3.0), (GX, 0, Z_RIDGE + 0.8), 40))
sk.finish(OUT, M, {'stone': 0.5, 'pave': 0.25, 'core': 0.03125, 'column': 0.5, 'paint': 0.5, 'rafter': 0.25, 'door': 0.25,
                   'lattice': 0.25, 'wall': 0.25, 'gable': 0.125, 'tile': 1.0, 'ridge': 0.25, 'chimi': 0.25, 'dark': 0.03125},
          tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.5, ground=0.0, pbr=('stone', 'tile'))
