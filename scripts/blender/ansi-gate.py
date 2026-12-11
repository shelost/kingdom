"""
The east gate of Ansi fortress, modelled in Blender: the gate block and the red pavilion on it, at the
measure the stage builds in code (src/lib/stage/build/ansi.ts, munru(...): block 16 x 8 m, 6.5 m
high, a 4 m passage; one storey of red walls, bays 3.2-4-3.2 by 3-3, columns 3.4 m).

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/ansi-gate.py -- \
        static/models/stages/ansi-gate.glb [--preview <png>] [--quick]

RECORD: Goguryeo fortress walls were faced with dressed stone, each course set a little back from the
one below; the parapets carried loopholes. Ansi held against Tang Taizong for some sixty days in 645.
READING: the arched passage (the stage keeps it; many Goguryeo gates were square-headed).
INVENTION: the doors' studs, the pavilion's colours and its exact form.

Z is up, the gate's outer face to -Y (three.js: +z, as the code-built gate).
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, sweep, lathe, part, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, square_between, grid_surface, extrude_profile  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
random.seed(11)

BW, BD, BH = 16.0, 8.0, 6.5
ARCH = 4.0
R = ARCH / 2
SPRING = min(BH - 1.6, max(R + 2.4, BH * 0.62)) - R   # as gateBlock: top of the arch at `top`
BATTER = 0.035   # how far each course steps back


def batter(z):
    return BATTER * max(0.0, z) / 0.4


# ------------------------------------------------------------------ the stone block: coursed facing with real joints
courses = int(BH / 0.42)
ch = BH / courses
for c in range(-2, courses):
    z0 = c * ch
    zc = z0 + ch / 2
    inset = batter(z0)
    off = random.random() * 0.7
    for face in range(4):
        # faces: 0 outer (-Y), 1 inner (+Y), 2 west (-X), 3 east (+X)
        along = (BW if face < 2 else BD) - 2 * inset
        pos = -along / 2 - off
        while pos < along / 2:
            ln = random.uniform(0.55, 1.15)
            a, b = max(pos, -along / 2), min(pos + ln, along / 2)
            pos += ln
            if b - a < 0.12:
                continue
            mid = (a + b) / 2
            # leave the passage open through the long faces
            if face < 2 and abs(mid) < R + 0.05 and zc < SPRING + math.sqrt(max(0, R * R - mid * mid)) + 0.05:
                continue
            dep = 0.45
            j = random.uniform(-0.015, 0.015)
            hgt = ch - 0.03
            if face == 0:
                box('stone', mid, -BD / 2 + inset + dep / 2 + j, zc, b - a - 0.03, dep, hgt)
            elif face == 1:
                box('stone', mid, BD / 2 - inset - dep / 2 - j, zc, b - a - 0.03, dep, hgt)
            elif face == 2:
                box('stone', -BW / 2 + inset + dep / 2 + j, mid, zc, dep, b - a - 0.03, hgt)
            else:
                box('stone', BW / 2 - inset - dep / 2 - j, mid, zc, dep, b - a - 0.03, hgt)
# the rubble core
CW, CD = BW - 0.9 - 2 * batter(BH), BD - 0.9 - 2 * batter(BH)
for sx in (-1, 1):
    pw = CW / 2 - (R + 0.4)
    box('core', sx * (R + 0.4 + pw / 2), 0, BH / 2 - 0.5, pw, CD, BH + 1.0)
box('core', 0, 0, (SPRING + R + 0.8 + BH) / 2, 2 * (R + 0.4), CD, BH - (SPRING + R + 0.8))
# the passage: its walls and paving, then the arch of wedge stones (voussoirs)
for sx in (-1, 1):
    box('stone2', sx * (R + 0.2), 0, (SPRING - 0.85) / 2, 0.4, BD - 0.3, SPRING + 0.85)
box('paving', 0, 0, 0.04, ARCH, BD + 0.8, 0.12)
nv = 19
for face_y in (-BD / 2 + batter(SPRING) + 0.25, BD / 2 - batter(SPRING) - 0.25):
    for k in range(nv):
        a0 = math.pi * k / nv
        a1 = math.pi * (k + 1) / nv
        am = (a0 + a1) / 2
        r0, r1 = R, R + 0.75
        pts = []
        for (r, a) in ((r0, a0 + 0.006), (r1, a0 + 0.004), (r1, a1 - 0.004), (r0, a1 - 0.006)):
            pts.append((math.cos(a) * r, math.sin(a) * r))
        extrude_profile('stone2', pts, 0.55, (0, face_y, SPRING), 0)
# the vault under the arch, plain dressed stone
rows = []
for k in range(25):
    a = math.pi * k / 24
    rows.append([(math.cos(a) * (R + 0.02), y, SPRING + math.sin(a) * (R + 0.02)) for y in (-BD / 2 + 0.3, BD / 2 - 0.3)])
grid_surface('stone2', [[r[0] for r in rows], [r[1] for r in rows]], smooth=True)
# the doors: two leaves of heavy planks, iron bands and studs, set back in the passage
dy = -BD / 2 + 1.1
door_h = SPRING + R * 0.92
for sx in (-1, 1):
    x0 = sx * ARCH / 4
    box('door', x0, dy, door_h / 2, ARCH / 2 - 0.04, 0.22, door_h)
    for z in (0.5, door_h * 0.35, door_h * 0.65, door_h - 0.5):
        box('iron', x0, dy - 0.12, z, ARCH / 2 - 0.1, 0.03, 0.12)
        for q in range(7):
            bkit.cyl('iron', x0 - ARCH / 4 + 0.2 + q * (ARCH / 2 - 0.4) / 6, dy - 0.13, z, z, 0.045, 0.045, 8)
    # ring pull
    ring = [Vector((x0 - sx * 0.35 + 0.12 * math.cos(a * math.pi / 8), dy - 0.18, 1.6 + 0.12 * math.sin(a * math.pi / 8))) for a in range(17)]
    sweep('iron', ring, (0, 1, 0), [(math.cos(q * math.pi / 3) * 0.02, math.sin(q * math.pi / 3) * 0.02) for q in range(7)])
# the door's arch-shaped head is filled with plank above the leaves
rows = []
for k in range(13):
    a = math.pi * k / 12
    rows.append([(0, dy, SPRING), (math.cos(a) * R, dy, SPRING + math.sin(a) * R)])
for k in range(12):
    p = part('door')
    bm = p.bm
    a0, a1 = rows[k][1], rows[k + 1][1]
    vs = [bm.verts.new(Vector(v)) for v in ((0, dy + 0.02, SPRING), a0, a1)]
    bm.faces.new(vs)

# ------------------------------------------------------------------ the top: paving and a parapet with loopholes
TOPW = BW - 2 * batter(BH)
TOPD = BD - 2 * batter(BH)
box('paving', 0, 0, BH + 0.05, TOPW, TOPD, 0.1)
for sy in (-1, 1):
    y = sy * (TOPD / 2 - 0.3)
    n = int(TOPW / 2.4)
    for i in range(n):
        x0 = -TOPW / 2 + i * TOPW / n
        w = TOPW / n - 0.55
        box('stone', x0 + w / 2, y, BH + 0.9, w, 0.6, 1.6)
        # a loophole slit through each merlon, and its cap stone
        box('dark', x0 + w / 2, y, BH + 1.05, 0.12, 0.62, 0.5)
        box('stone2', x0 + w / 2, y, BH + 1.75, w + 0.08, 0.7, 0.12)
    for i in range(n - 1):
        x = -TOPW / 2 + (i + 1) * TOPW / n - 0.275
        box('stone', x, y, BH + 0.4, 0.55, 0.6, 0.6)

# ------------------------------------------------------------------ the pavilion (문루): red walls, columns, brackets, hip-and-gable roof
BAYS = [3.2, 4.0, 3.2]
DEP = [3.0, 3.0]
XS = [-sum(BAYS) / 2]
for b_ in BAYS:
    XS.append(XS[-1] + b_)
YS = [-sum(DEP) / 2]
for d_ in DEP:
    YS.append(YS[-1] + d_)
PW, PD = XS[-1] - XS[0], YS[-1] - YS[0]
F0 = BH + 0.1
box('stone2', 0, 0, F0 + 0.25, PW + 1.6, PD + 1.6, 0.5)
FL = F0 + 0.5
COLH = 3.4
CR = 0.24
for i, x in enumerate(XS):
    for j, y in enumerate(YS):
        if i in (0, len(XS) - 1) or j in (0, len(YS) - 1):
            lathe('stone', [(0.42, -0.02), (0.42, 0.08), (0.32, 0.14), (0.0, 0.14)], x, y, FL, 14)
            lathe('lacquer', [(CR, 0.12), (CR * 1.02, 0.12 + COLH * 0.4), (CR * 0.88, COLH + 0.12), (0.0, COLH + 0.12)], x, y, FL, 16)
CT = FL + COLH + 0.12
# red plastered walls with timber rails; the middle bay of the front and back left open as the doorway
for (line, axis, nodes_) in ((YS[0], 'x', XS), (YS[-1], 'x', XS), (XS[0], 'y', YS), (XS[-1], 'y', YS)):
    for k in range(len(nodes_) - 1):
        a, b_ = nodes_[k] + CR, nodes_[k + 1] - CR
        c = (a + b_) / 2
        w = b_ - a
        opening = axis == 'x' and k == 1
        for (zc, h, nm) in ((FL + 0.15, 0.3, 'lacquer'), (CT - 0.35, 0.3, 'lacquer'), (FL + 1.2, 0.22, 'lacquer')):
            if opening and nm and zc < FL + 2:
                continue
            if axis == 'x':
                box(nm, c, line, zc, w, 0.22, h)
            else:
                box(nm, line, c, zc, 0.22, w, h)
        if opening:
            continue
        for (z0, z1) in ((FL + 0.3, FL + 1.09), (FL + 1.31, CT - 0.5)):
            if axis == 'x':
                box('redwall', c, line, (z0 + z1) / 2, w, 0.16, z1 - z0)
            else:
                box('redwall', line, c, (z0 + z1) / 2, 0.16, w, z1 - z0)
# lintels and a band of brackets
for y in (YS[0], YS[-1]):
    box('lacquer', 0, y, CT - 0.1, PW + 0.4, 0.3, 0.4)
    box('paint', 0, y, CT + 0.55, PW + 0.9, 0.26, 0.24)
for x in (XS[0], XS[-1]):
    box('lacquer', x, 0, CT - 0.1, 0.3, PD + 0.4, 0.4)
    box('paint', x, 0, CT + 0.55, 0.26, PD + 0.9, 0.24)
for i, x in enumerate(XS):
    for j, y in enumerate(YS):
        if not (i in (0, len(XS) - 1) or j in (0, len(YS) - 1)):
            continue
        box('paint', x, y, CT + 0.2, 0.46, 0.46, 0.22)
        ox = (1 if x > 0 else -1) if i in (0, len(XS) - 1) else 0
        oy = (1 if y > 0 else -1) if j in (0, len(YS) - 1) else 0
        for (dx, dy_) in ((ox, 0), (0, oy)):
            if dx == 0 and dy_ == 0:
                continue
            rz = math.atan2(dy_, dx)
            extrude_profile('paint', [(-0.3, 0.0), (0.7, 0.0), (0.95, -0.12), (1.0, 0.05), (0.9, 0.26), (-0.3, 0.26)], 0.2, (x, y, CT + 0.31), rz)
# the roof
HW, HD = PW / 2, PD / 2
OVER = 1.5
EHW, EHD = HW + OVER, HD + OVER
EAVE = CT + 0.75
RH = 3.1
GABLE_D = 0.55 * EHD
XG = EHW - GABLE_D


def rh(x, y, d):
    u = max(0.0, min(1.0, d / EHD))
    c = (abs(x) / EHW) * (abs(y) / EHD)
    return EAVE + RH * u ** 1.25 + 0.55 * c ** 3 * (1 - u) ** 0.5


step = 0.35
for sy in (-1, 1):
    rows = []
    nd = int(EHD / step) + 1
    for j in range(nd + 1):
        d = EHD * j / nd
        y = sy * (EHD - d)
        rows.append([(-XG + 2 * XG * i / 30, y, rh(-XG + 2 * XG * i / 30, y, d)) for i in range(31)])
    grid_surface('roofSurface', rows if sy < 0 else [list(reversed(r)) for r in rows])
for sx in (-1, 1):
    for sy in (-1, 1):
        rows = []
        nd = int(GABLE_D / step) + 1
        for j in range(nd + 1):
            d = GABLE_D * j / nd
            y = sy * (EHD - d)
            row = [(sx * (XG + (EHW - d - XG) * a / 8), y, rh(sx * (XG + (EHW - d - XG) * a / 8), y, d)) for a in range(9)]
            rows.append(row if sx * sy > 0 else list(reversed(row)))
        grid_surface('roofSurface', rows)
    rows = []
    nd = int(GABLE_D / step) + 1
    for j in range(nd + 1):
        d = GABLE_D * j / nd
        x = sx * (EHW - d)
        rows.append([(x, -(EHD - d) + 2 * (EHD - d) * a / 20, rh(x, -(EHD - d) + 2 * (EHD - d) * a / 20, d)) for a in range(21)])
    grid_surface('roofSurface', rows if sx > 0 else [list(reversed(r)) for r in rows])
# tile rows with end tiles
TP = 0.3
half = [(math.cos(math.pi * q / 5) * 0.085, math.sin(math.pi * q / 5) * 0.08) for q in range(6)]


def row_down(pts, lateral, out):
    sweep('tile', pts, lateral, half)
    e = pts[0]
    beam_between('endTile', e + out * 0.02 + Vector((0, 0, 0.02)), e + out * 0.08 + Vector((0, 0, 0.02)), 0.11, 0.11, 12)


for sy in (-1, 1):
    n = int(2 * EHW / TP)
    for i in range(n):
        x = -EHW + (i + 0.5) * 2 * EHW / n
        dmax = EHD - 0.2 if abs(x) <= XG else (EHW - abs(x)) - 0.1
        if dmax < 0.3:
            continue
        k = max(2, int(dmax / 0.5))
        row_down([Vector((x, sy * (EHD - dmax * j / k), rh(x, sy * (EHD - dmax * j / k), dmax * j / k))) for j in range(k + 1)], (1, 0, 0), Vector((0, sy, 0)))
for sx in (-1, 1):
    n = int(2 * EHD / TP)
    for i in range(n):
        y = -EHD + (i + 0.5) * 2 * EHD / n
        dmax = min(GABLE_D - 0.25, (EHD - abs(y)) - 0.1)
        if dmax < 0.3:
            continue
        k = max(2, int(dmax / 0.5))
        row_down([Vector((sx * (EHW - dmax * j / k), y, rh(sx * (EHW - dmax * j / k), y, dmax * j / k))) for j in range(k + 1)], (0, 1, 0), Vector((sx, 0, 0)))
# gable walls
for sx in (-1, 1):
    x = sx * (XG - 0.25)
    yb = EHD - GABLE_D
    top, bot = [], []
    for i in range(21):
        y = -yb + 2 * yb * i / 20
        top.append((x, y, rh(x, y, EHD - abs(y)) - 0.1))
        bot.append((x, y, rh(sx * XG, y, GABLE_D) - 0.05))
    grid_surface('redwall', [bot, top] if sx > 0 else [top, bot], smooth=False)
# ridges
prof = [(-0.22, 0), (0.22, 0), (0.22, 0.45), (-0.22, 0.45), (-0.22, 0)]
rtop = EAVE + RH
sweep('ridge', [Vector((-XG + 2 * XG * t, 0, rtop - 0.08)) for t in [i / 10 for i in range(11)]], (0, 1, 0), prof, smooth=False, caps=True)
sweep('mortar', [Vector((-XG + 2 * XG * t, 0, rtop + 0.18)) for t in [i / 10 for i in range(11)]], (0, 1, 0), [(-0.235, 0), (0.235, 0), (0.235, 0.05), (-0.235, 0.05), (-0.235, 0)], smooth=False, caps=True)
for sx in (-1, 1):
    for sy in (-1, 1):
        yb = EHD - GABLE_D
        down = [Vector((sx * (XG + 0.05), sy * (0.3 + (yb - 0.3) * t), rh(sx * XG, sy * (0.3 + (yb - 0.3) * t), EHD - (0.3 + (yb - 0.3) * t)) - 0.04)) for t in [i / 8 for i in range(9)]]
        sweep('ridge', down, (1, 0, 0), [(-0.18, 0), (0.18, 0), (0.18, 0.35), (-0.18, 0.35), (-0.18, 0)], smooth=False, caps=True)
        hip = [Vector((sx * (EHW - GABLE_D * (1 - t)), sy * (EHD - GABLE_D * (1 - t)), rh(sx * (EHW - GABLE_D * (1 - t)), sy * (EHD - GABLE_D * (1 - t)), GABLE_D * (1 - t)) - 0.03)) for t in [i / 10 for i in range(11)]]
        sweep('ridge', hip, (sy, -sx, 0), [(-0.18, 0), (0.18, 0), (0.18, 0.35), (-0.18, 0.35), (-0.18, 0)], smooth=False, caps=True)
    # chimi
    H = 1.3
    pts = [(1.0 - 0.55 * (i / 10) ** 1.8 + 0.15 * math.sin(i / 10 * math.pi), H * i / 10) for i in range(11)]
    for k in range(5):
        t0, t1 = 1 - k / 5, 1 - (k + 1) / 5
        pts += [(0.35 - 0.7 * (1 - t0) + 0.15, H * t0 - 0.06), (0.35 - 0.7 * (1 - t1), H * t1 + 0.04)]
    pts.append((-0.5, 0.0))
    pts = [(sx * u * 0.75, v) for (u, v) in pts]
    if sx < 0:
        pts = list(reversed(pts))
    extrude_profile('chimi', pts, 0.42, (sx * (XG - 0.1), 0, rtop + 0.3), 0)
# rafters and soffit under the eaves
for sy in (-1, 1):
    n = int(2 * EHW / 0.34)
    for i in range(n + 1):
        x = -EHW + 0.3 + i * (2 * EHW - 0.6) / n
        sx_ = max(-HW, min(HW, x * 0.85))
        e = Vector((x, sy * EHD, rh(x, sy * EHD, 0)))
        beam_between('rafter', (sx_, sy * HD, CT + 0.7), (e.x, e.y - sy * 0.35, e.z - 0.3), 0.07, 0.065, 6)
for sx in (-1, 1):
    n = int(2 * EHD / 0.34)
    for i in range(n + 1):
        y = -EHD + 0.3 + i * (2 * EHD - 0.6) / n
        sy_ = max(-HD, min(HD, y * 0.85))
        e = Vector((sx * EHW, y, rh(sx * EHW, y, 0)))
        beam_between('rafter', (sx * HW, sy_, CT + 0.7), (e.x - sx * 0.35, e.y, e.z - 0.3), 0.07, 0.065, 6)
N = 40
for side in range(4):
    outer, inner, top, low = [], [], [], []
    for i in range(N + 1):
        t = i / N
        if side == 0:
            o, w = (-EHW + 2 * EHW * t, -EHD), (-HW + 2 * HW * t, -HD)
        elif side == 1:
            o, w = (EHW - 2 * EHW * t, EHD), (HW - 2 * HW * t, HD)
        elif side == 2:
            o, w = (-EHW, EHD - 2 * EHD * t), (-HW, HD - 2 * HD * t)
        else:
            o, w = (EHW, -EHD + 2 * EHD * t), (HW, -HD + 2 * HD * t)
        h = rh(o[0], o[1], 0)
        outer.append((o[0], o[1], h - 0.2))
        inner.append((w[0], w[1], CT + 0.8))
        top.append((o[0], o[1], h + 0.02))
        low.append((o[0], o[1], h - 0.25))
    grid_surface('soffit', [outer, inner], smooth=False)
    grid_surface('rafter', [low, top], smooth=False)

# ------------------------------------------------------------------ materials
M = {}
for nm, tint in (('stone', (0.33, 0.31, 0.27)), ('stone2', (0.37, 0.35, 0.31)), ('paving', (0.3, 0.28, 0.25)), ('core', (0.2, 0.19, 0.17))):
    nt, b = make(M, nm, 0.88)
    c = coord(nt)
    col = ramp(nt, noise(nt, 1.8, 8, c), [(0.3, tuple(t * 0.78 for t in tint)), (0.55, tint), (0.75, tuple(min(1, t * 1.12) for t in tint))])
    lich = ramp(nt, noise(nt, 5, 6, c), [(0.6, (0, 0, 0)), (0.78, (0.8, 0.8, 0.8))])
    col = mix_rgb(nt, lich, col, (0.32, 0.33, 0.25))
    col = mix_rgb(nt, edge_mask(nt, 0.06), col, tuple(min(1, t * 1.3) for t in tint))
    col = mix_rgb(nt, bkit.height_grime(nt, -0.5, 1.5), (0.18, 0.17, 0.14), col)
    link(nt, col, b.inputs['Base Color'])
for nm, lo, hi, r in (('lacquer', (0.33, 0.075, 0.042), (0.38, 0.09, 0.05), 0.5), ('door', (0.12, 0.07, 0.04), (0.18, 0.11, 0.06), 0.75),
                      ('rafter', (0.3, 0.07, 0.04), (0.38, 0.1, 0.06), 0.6), ('soffit', (0.5, 0.42, 0.3), (0.6, 0.52, 0.38), 0.8)):
    nt, b = make(M, nm, r)
    c = coord(nt)
    col = ramp(nt, noise(nt, 5, 6, c), [(0.3, lo), (0.7, hi)])
    col = mix_rgb(nt, edge_mask(nt, 0.03), col, tuple(min(1, x * 1.4) for x in hi))
    link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'redwall', 0.9)
c = coord(nt)
col = ramp(nt, noise(nt, 2, 8, c), [(0.3, (0.36, 0.08, 0.04)), (0.7, (0.44, 0.12, 0.06))])
col = mix_rgb(nt, ramp(nt, noise(nt, 9, 5, c), [(0.55, (0, 0, 0)), (0.8, (1, 1, 1))]), col, (0.3, 0.12, 0.08))
link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'paint', 0.6)
link(nt, mix_rgb(nt, edge_mask(nt, 0.02), ramp(nt, noise(nt, 6, 5, coord(nt)), [(0.35, (0.05, 0.16, 0.14)), (0.7, (0.07, 0.22, 0.19))]), (0.55, 0.38, 0.12)), b.inputs['Base Color'])
nt, b = make(M, 'iron', 0.55, 1.0)
link(nt, ramp(nt, noise(nt, 30, 5, coord(nt)), [(0.4, (0.08, 0.075, 0.07)), (0.7, (0.22, 0.12, 0.06))]), b.inputs['Base Color'])
nt, b = make(M, 'dark', 1.0)
b.inputs['Base Color'].default_value = (0.02, 0.02, 0.02, 1)
for nm, base in (('tile', (0.085, 0.08, 0.075)), ('roofSurface', (0.06, 0.057, 0.054)), ('ridge', (0.05, 0.048, 0.046)), ('endTile', (0.1, 0.095, 0.09)), ('chimi', (0.07, 0.066, 0.062))):
    nt, b = make(M, nm, 0.7)
    c = coord(nt)
    col = ramp(nt, noise(nt, 2.5, 6, c), [(0.3, base), (0.7, tuple(x * 1.5 for x in base))])
    col = mix_rgb(nt, ramp(nt, noise(nt, 12, 6, c), [(0.62, (0, 0, 0)), (0.78, (0.7, 0.7, 0.7))]), col, (0.2, 0.2, 0.15))
    link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'mortar', 0.95)
b.inputs['Base Color'].default_value = (0.62, 0.6, 0.55, 1)

VIEWS = (((-18, -24, 8), (0, 0, 6), 35), ((-4, -12, 1.6), (0, -3, 4), 30), ((10, -10, 14), (0, 0, 11), 40))
bkit.finish(OUT, M, {'stone': 1, 'stone2': 0.5, 'paving': 0.5, 'core': 0.125, 'tile': 0.5, 'roofSurface': 0.5, 'rafter': 0.5,
                     'redwall': 0.5, 'lacquer': 0.5, 'paint': 0.25, 'door': 0.25, 'iron': 0.25, 'soffit': 0.25, 'endTile': 0.25,
                     'ridge': 0.25, 'chimi': 0.125, 'mortar': 0.0625, 'dark': 0.0625},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.8,
            bevels={'stone': 0.035, 'stone2': 0.03, 'lacquer': 0.015, 'paint': 0.012, 'door': 0.01})
