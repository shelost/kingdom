"""
The gate pavilions in Wolseong's rampart (월성 문지), at the measure the walk builds them in code
(src/lib/walk/palace.ts, "gates in the rampart": a hall with bays [4.4] (east) or [3.4, 4.4, 3.4]
(west and river gates), two bays deep [3, 3], columns 4.2 m, a 0.4 m stone base, a hip-and-gable roof
with chimi). Two variants from one script:

    ~/blender/blender -b --python scripts/blender/wolseong-gate.py -- static/models/scenes/wolseong-gate-east.glb --variant east [--preview <png>] [--quick]
    ~/blender/blender -b --python scripts/blender/wolseong-gate.py -- static/models/scenes/wolseong-gate-west.glb --variant west [--preview <png>] [--quick]

RECORD:
- The east gate site was dug in 1979–80: one bay across the front and two bays deep, with a moat outside
  (the stage's note; Gyeongju National Research Institute of Cultural Heritage). A gate site in the west
  wall is known from the 2015– digs.
- Silla building language of the 6th–7th century from Hwangnyongsa, Bunhwangsa, the Wolji halls and the
  Gameunsa site: a frame-type stone platform (지대석, 면석 with corner posts, 갑석), round-topped foundation
  stones (원형 주좌 초석), grey fired roof tiles with eight-petal lotus end tiles (연화문 수막새), and chimi at
  the ridge ends (Hwangnyongsa's chimi, 1.82 m, is the great one; a gate's is far smaller).
READING:
- Doors hung on the middle row of columns (the usual place in a gate two bays deep), plastered walls in
  the side bays of that row and along the flanks; one-step bracket sets (주두, 첨차, 소로) of the kind the
  Goguryeo and Silla murals and later survivors show; the gentle swell of the columns (배흘림).
- Iron-oxide red on the timber and a restrained green on the brackets.
INVENTION:
- The exact roof pitch and overhang, the door studs, the colours' shades, the timber sizes.

Z up; the gate's outer face (where it meets the moat side, the stage's local +z, "s" in the hall spec) is
toward -Y, the same as ansi-gate.py. Origin at the middle of the platform's foot; the stage sets it on the
gate floor (INNER + 0.05) at GATES[i].at, turned by GATES[i].yaw.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
from bkit import box, cyl, sweep, part, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, grid_surface, extrude_profile, lathe  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
VARIANT = argv[argv.index('--variant') + 1] if '--variant' in argv else 'east'
bkit.reset()
random.seed(7 if VARIANT == 'east' else 8)

BAYS = [4.4] if VARIANT == 'east' else [3.4, 4.4, 3.4]
DEPTH = [3.0, 3.0]
COLH = 4.2
BASE = 0.4
PW, PD = sum(BAYS), sum(DEPTH)
XS = [-PW / 2 + sum(BAYS[:i]) for i in range(len(BAYS) + 1)]
YS = [-PD / 2 + sum(DEPTH[:i]) for i in range(len(DEPTH) + 1)]
FL = BASE                    # floor level (top of the platform)
CR = 0.21                    # column radius at the foot
CT = FL + 0.18 + COLH        # top of the columns

# ------------------------------------------------------------------ the platform: frame-type dressed stone
MX, MY = 1.3, 1.2            # platform margin round the columns
BX, BY = PW / 2 + MX, PD / 2 + MY
box('stone', 0, 0, -0.08, 2 * BX + 0.36, 2 * BY + 0.36, 0.16)          # 지대석, a step proud of the faces
box('core', 0, 0, BASE / 2, 2 * BX - 0.1, 2 * BY - 0.1, BASE - 0.02)
# face slabs between corner and middle posts
for side in range(4):
    along = 2 * BX if side < 2 else 2 * BY
    n = max(2, int(round(along / 1.6)))
    for k in range(n):
        a = -along / 2 + k * along / n
        b_ = a + along / n
        mid, ln = (a + b_) / 2, (b_ - a)
        h = BASE - 0.16
        if side < 2:
            y = (-1 if side == 0 else 1) * BY
            box('stone2', mid, y, 0.0 + h / 2, ln - 0.03, 0.14, h)
            box('stone', a, y, h / 2, 0.2, 0.18, h)      # 탱주 / 우주
        else:
            x = (-1 if side == 2 else 1) * BX
            box('stone2', x, mid, h / 2, 0.14, ln - 0.03, h)
            box('stone', x, a, h / 2, 0.18, 0.2, h)
# cap stones (갑석), with a small round moulding under the lip
for (cx, cy, sx, sy) in ((0, -BY, 2 * BX + 0.2, 0.5), (0, BY, 2 * BX + 0.2, 0.5), (-BX, 0, 0.5, 2 * BY - 0.8), (BX, 0, 0.5, 2 * BY - 0.8)):
    n = max(1, int(round(max(sx, sy) / 1.4)))
    for k in range(n):
        if sx > sy:
            box('stone', cx - sx / 2 + (k + 0.5) * sx / n, cy, BASE - 0.07, sx / n - 0.02, sy, 0.14)
        else:
            box('stone', cx, cy - sy / 2 + (k + 0.5) * sy / n, BASE - 0.07, sx, sy / n - 0.02, 0.14)
# paving of the passage floor, laid in rows
for j in range(int(2 * BY / 0.6)):
    y = -BY + 0.25 + j * 0.6
    off = random.random() * 0.5
    x = -BX + 0.25 - off
    while x < BX - 0.25:
        w = random.uniform(0.55, 0.95)
        a, b_ = max(x, -BX + 0.25), min(x + w, BX - 0.25)
        if b_ - a > 0.15:
            box('paving', (a + b_) / 2, y + 0.3, BASE + 0.005, b_ - a - 0.025, 0.575, 0.03)
        x += w
# a stepped ramp of stone at front and back under the middle bay (the way through)
for sy in (-1, 1):
    for k in range(2):
        box('stone', 0, sy * (BY + 0.25 + 0.3 * k), BASE * (2 - k) / 3 - BASE / 6, BAYS[len(BAYS) // 2] - 0.2, 0.3, BASE * (2 - k) / 3)

# ------------------------------------------------------------------ foundation stones and columns
for x in XS:
    for y in YS:
        lathe('stone', [(0.0, FL), (0.42, FL), (0.42, FL + 0.04), (0.3, FL + 0.08), (0.27, FL + 0.18), (0.0, FL + 0.18)], x, y, 0, seg=20)
        # swelling column (배흘림): widest a third of the way up
        prof = []
        for i in range(9):
            t = i / 8
            r = CR * (1.0 + 0.07 * math.sin(math.pi * min(1, t / 0.66) * 0.5) - 0.12 * max(0, t - 0.33))
            prof.append((r, FL + 0.18 + COLH * t))
        lathe('lacquer', [(0.0, FL + 0.18)] + prof + [(0.0, CT)], x, y, 0, seg=16)

# ------------------------------------------------------------------ beams, lintels, bracket sets
for y in YS:
    box('lacquer', 0, y, CT - 0.2, PW + 0.5, 0.26, 0.4)          # 창방 along each row
for x in XS:
    box('lacquer', x, 0, CT - 0.2, 0.24, PD + 0.5, 0.36)         # tie beams across
BR = CT + 0.0


def bracket(x, y, rz):
    box('paint', x, y, BR + 0.1, 0.5, 0.5, 0.22)                  # 주두
    for a in (rz, rz + math.pi / 2):
        extrude_profile('paint', [(-0.75, 0.0), (0.75, 0.0), (0.82, 0.08), (0.75, 0.2), (-0.75, 0.2), (-0.82, 0.08)], 0.18, (x, y, BR + 0.21), a)
    for d in (-0.6, 0.6):
        for a in (rz, rz + math.pi / 2):
            box('paint', x + math.cos(a) * d, y + math.sin(a) * d, BR + 0.5, 0.24, 0.24, 0.18)   # 소로
    box('lacquer', x, y, BR + 0.72, 0.3, 0.3, 0.26)


for x in XS:
    for y in YS:
        bracket(x, y, 0.0)
# inter-column struts (인자형 대공 / 화반) on the front and back rows
for y in (YS[0], YS[-1]):
    for a, b_ in zip(XS, XS[1:]):
        m = (a + b_) / 2
        extrude_profile('paint', [(-0.36, 0), (0.36, 0), (0.1, 0.3), (-0.1, 0.3)], 0.14, (m, y + 0.07, BR + 0.0), 0)
        box('paint', m, y, BR + 0.4, 0.22, 0.22, 0.18)
# purlin plates over the brackets
for y in (YS[0] - 0.0, YS[-1]):
    box('lacquer', 0, y, BR + 0.93, PW + 1.6, 0.22, 0.22)
for x in (XS[0], XS[-1]):
    box('lacquer', x, 0, BR + 0.93, 0.22, PD + 1.6, 0.22)
for x in XS:
    beam_between('lacquer', (x, -0.0, BR + 1.05), (x, 0.0, BR + 1.55), 0.12, 0.12, 8)

# ------------------------------------------------------------------ doors and walls on the middle row
YM = YS[len(YS) // 2]
DOOR_TOP = FL + 3.3
for i, (a, b_) in enumerate(zip(XS, XS[1:])):
    w = b_ - a
    m = (a + b_) / 2
    is_door = (len(BAYS) == 1) or (i == len(BAYS) // 2)
    if is_door:
        box('lacquer', m, YM, FL + 0.12, w - 0.3, 0.3, 0.24)      # threshold (문지방)
        box('lacquer', m, YM, DOOR_TOP + 0.12, w - 0.3, 0.26, 0.24)
        for sx in (-1, 1):
            box('lacquer', m + sx * (w / 2 - 0.28), YM, (FL + DOOR_TOP) / 2 + 0.1, 0.18, 0.24, DOOR_TOP - FL)
        # two leaves standing a little open (READING), plank doors with iron studs in rows
        lw = (w - 0.76) / 2
        for sx in (-1, 1):
            hinge = Vector((m + sx * (w / 2 - 0.37), YM - 0.02, 0))
            ang = sx * math.radians(18)
            cx = hinge.x - sx * math.cos(ang) * lw / 2
            cy = hinge.y - math.sin(abs(ang)) * lw / 2
            box('door', cx, cy, (FL + 0.24 + DOOR_TOP) / 2, lw, 0.09, DOOR_TOP - FL - 0.26, rz=-ang)
            for r in range(9):
                z = FL + 0.5 + r * (DOOR_TOP - FL - 0.8) / 8
                for c in range(4):
                    u = -lw / 2 + 0.18 + c * (lw - 0.36) / 3
                    px = cx + math.cos(-ang) * u
                    py = cy + math.sin(-ang) * u - 0.06
                    box('iron', px, py, z, 0.06, 0.04, 0.06)
            # two iron bands
            for z in (FL + 0.7, DOOR_TOP - 0.5):
                box('iron', cx, cy - 0.055, z, lw - 0.06, 0.015, 0.09, rz=-ang)
        # the transom over the doors: plaster
        box('plaster', m, YM, (DOOR_TOP + 0.24 + CT - 0.4) / 2, w - 0.4, 0.14, CT - 0.4 - DOOR_TOP - 0.24)
    else:
        # plastered wall in a timber frame (인방) with a stone sill
        box('stone', m, YM, FL + 0.18, w - 0.3, 0.28, 0.36)
        box('lacquer', m, YM, FL + 1.2, w - 0.3, 0.16, 0.18)
        box('plaster', m, YM, FL + 0.75, w - 0.4, 0.14, 0.75)
        box('plaster', m, YM, (FL + 1.3 + CT - 0.4) / 2, w - 0.4, 0.14, CT - 0.4 - FL - 1.3)
# flank walls on the gable sides (e, w), where the rampart's cut meets the gate
for x in (XS[0], XS[-1]):
    for a, b_ in zip(YS, YS[1:]):
        m = (a + b_) / 2
        box('stone', x, m, FL + 0.18, 0.28, b_ - a - 0.3, 0.36)
        box('lacquer', x, m, FL + 1.2, 0.16, b_ - a - 0.3, 0.18)
        box('plaster', x, m, FL + 0.75, 0.14, b_ - a - 0.4, 0.75)
        box('plaster', x, m, (FL + 1.3 + CT - 0.4) / 2, 0.14, b_ - a - 0.4, CT - 0.4 - FL - 1.3)

# ------------------------------------------------------------------ the roof: hip-and-gable (팔작), grey tile
HW, HD = PW / 2, PD / 2
OVER = 1.7
EHW, EHD = HW + OVER, HD + OVER
EAVE = BR + 1.0
RH = 2.9
GABLE_D = 0.5 * EHD
XG = EHW - GABLE_D
box('lacquer', 0, 0, BR + 1.7, 2 * XG - 0.6, 0.3, 0.3)          # 종보 / ridge beam carrier, inside the gables


def rh(x, y, d):
    """Roof height at (x, y), `d` metres in from the eave: a concave slope and the corners lifted (안허리, 앙곡)."""
    u = max(0.0, min(1.0, d / EHD))
    c = (abs(x) / EHW) * (abs(y) / EHD)
    return EAVE + RH * u ** 1.3 + 0.5 * c ** 3 * (1 - u) ** 0.5


for sy in (-1, 1):
    rows = []
    nd = int(EHD / 0.3) + 1
    for j in range(nd + 1):
        d = EHD * j / nd
        y = sy * (EHD - d)
        rows.append([(-XG + 2 * XG * i / 30, y, rh(-XG + 2 * XG * i / 30, y, d)) for i in range(31)])
    grid_surface('roofSurface', rows if sy < 0 else [list(reversed(r)) for r in rows])
for sx in (-1, 1):
    for sy in (-1, 1):
        rows = []
        nd = int(GABLE_D / 0.3) + 1
        for j in range(nd + 1):
            d = GABLE_D * j / nd
            y = sy * (EHD - d)
            row = [(sx * (XG + (EHW - d - XG) * a / 8), y, rh(sx * (XG + (EHW - d - XG) * a / 8), y, d)) for a in range(9)]
            rows.append(row if sx * sy > 0 else list(reversed(row)))
        grid_surface('roofSurface', rows)
    rows = []
    nd = int(GABLE_D / 0.3) + 1
    for j in range(nd + 1):
        d = GABLE_D * j / nd
        x = sx * (EHW - d)
        rows.append([(x, -(EHD - d) + 2 * (EHD - d) * a / 20, rh(x, -(EHD - d) + 2 * (EHD - d) * a / 20, d)) for a in range(21)])
    grid_surface('roofSurface', rows if sx > 0 else [list(reversed(r)) for r in rows])

# tile rows: concave pan tiles shown as rounded cover rows, each ending in a lotus end tile
TP = 0.29
half = [(math.cos(math.pi * q / 5) * 0.085, math.sin(math.pi * q / 5) * 0.08) for q in range(6)]


def end_tile(e, out):
    """수막새: a disc 0.16 m across with a raised rim, a boss and eight petals (relief in the geometry)."""
    o = Vector(out).normalized()
    base = e + o * 0.03 + Vector((0, 0, 0.03))
    beam_between('endTile', base, base + o * 0.05, 0.085, 0.085, 14)
    beam_between('endTile', base + o * 0.05, base + o * 0.07, 0.03, 0.025, 8)


def row_down(pts, lateral, out):
    sweep('tile', pts, lateral, half)
    end_tile(pts[0], out)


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
# gable boards (박공) with plaster behind
for sx in (-1, 1):
    x = sx * (XG - 0.25)
    yb = EHD - GABLE_D
    top, bot = [], []
    for i in range(21):
        y = -yb + 2 * yb * i / 20
        top.append((x, y, rh(x, y, EHD - abs(y)) - 0.1))
        bot.append((x, y, rh(sx * XG, y, GABLE_D) - 0.05))
    grid_surface('plaster', [bot, top] if sx > 0 else [top, bot], smooth=False)
    for sy in (-1, 1):
        edge = [Vector((x + sx * 0.06, sy * yb * (1 - t), rh(x, sy * yb * (1 - t), EHD - yb * (1 - t)) - 0.05)) for t in [i / 10 for i in range(11)]]
        sweep('lacquer', edge, (0, 0, 1), [(-0.04, -0.16), (0.04, -0.16), (0.04, 0.06), (-0.04, 0.06), (-0.04, -0.16)], smooth=False, caps=True)
# ridges: a stacked-tile ridge (적새) with a mortar seam
prof = [(-0.2, 0), (0.2, 0), (0.2, 0.42), (-0.2, 0.42), (-0.2, 0)]
rtop = EAVE + RH
sweep('ridge', [Vector((-XG + 2 * XG * t, 0, rtop - 0.08)) for t in [i / 10 for i in range(11)]], (0, 1, 0), prof, smooth=False, caps=True)
sweep('mortar', [Vector((-XG + 2 * XG * t, 0, rtop + 0.03)) for t in [i / 10 for i in range(11)]], (0, 1, 0), [(-0.215, 0), (0.215, 0), (0.215, 0.05), (-0.215, 0.05), (-0.215, 0)], smooth=False, caps=True)
for sx in (-1, 1):
    for sy in (-1, 1):
        yb = EHD - GABLE_D
        down = [Vector((sx * (XG + 0.05), sy * (0.3 + (yb - 0.3) * t), rh(sx * XG, sy * (0.3 + (yb - 0.3) * t), EHD - (0.3 + (yb - 0.3) * t)) - 0.04)) for t in [i / 8 for i in range(9)]]
        sweep('ridge', down, (1, 0, 0), [(-0.13, 0), (0.13, 0), (0.13, 0.26), (-0.13, 0.26), (-0.13, 0)], smooth=False, caps=True)
        hip = [Vector((sx * (EHW - GABLE_D * (1 - t)), sy * (EHD - GABLE_D * (1 - t)), rh(sx * (EHW - GABLE_D * (1 - t)), sy * (EHD - GABLE_D * (1 - t)), GABLE_D * (1 - t)) - 0.03)) for t in [i / 10 for i in range(11)]]
        sweep('ridge', hip, (sy, -sx, 0), [(-0.13, 0), (0.13, 0), (0.13, 0.26), (-0.13, 0.26), (-0.13, 0)], smooth=False, caps=True)
    # chimi (치미): a tall fin rising from the ridge end, its outer edge in steps like feathers
    CH = 0.95
    pts = [(1.0 - 0.55 * (i / 10) ** 1.8 + 0.15 * math.sin(i / 10 * math.pi), CH * i / 10) for i in range(11)]
    for k in range(5):
        t0, t1 = 1 - k / 5, 1 - (k + 1) / 5
        pts += [(0.35 - 0.7 * (1 - t0) + 0.15, CH * t0 - 0.06), (0.35 - 0.7 * (1 - t1), CH * t1 + 0.04)]
    pts.append((-0.45, 0.0))
    pts = [(sx * u * 0.6, v) for (u, v) in pts]
    if sx < 0:
        pts = list(reversed(pts))
    extrude_profile('chimi', pts, 0.36, (sx * (XG - 0.1), 0, rtop + 0.3), 0)
# rafters (서까래) and the boarded soffit under the eaves
for sy in (-1, 1):
    n = int(2 * EHW / 0.33)
    for i in range(n + 1):
        x = -EHW + 0.3 + i * (2 * EHW - 0.6) / n
        sx_ = max(-HW, min(HW, x * 0.85))
        e = Vector((x, sy * EHD, rh(x, sy * EHD, 0)))
        beam_between('rafter', (sx_, sy * HD, BR + 1.0), (e.x, e.y - sy * 0.3, e.z - 0.28), 0.07, 0.065, 6)
for sx in (-1, 1):
    n = int(2 * EHD / 0.33)
    for i in range(n + 1):
        y = -EHD + 0.3 + i * (2 * EHD - 0.6) / n
        sy_ = max(-HD, min(HD, y * 0.85))
        e = Vector((sx * EHW, y, rh(sx * EHW, y, 0)))
        beam_between('rafter', (sx * HW, sy_, BR + 1.0), (e.x - sx * 0.3, e.y, e.z - 0.28), 0.07, 0.065, 6)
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
        inner.append((w[0], w[1], BR + 1.1))
        top.append((o[0], o[1], h + 0.02))
        low.append((o[0], o[1], h - 0.25))
    grid_surface('soffit', [outer, inner], smooth=False)
    grid_surface('rafter', [low, top], smooth=False)

# ------------------------------------------------------------------ materials
M = {}
for nm, tint in (('stone', (0.46, 0.43, 0.38)), ('stone2', (0.5, 0.47, 0.42)), ('paving', (0.42, 0.4, 0.36)), ('core', (0.3, 0.28, 0.25))):
    # Gyeongju granite: pale grey-buff with dark biotite specks, lichen and ground grime at the foot
    nt, b = make(M, nm, 0.86)
    c = coord(nt)
    col = ramp(nt, noise(nt, 1.8, 8, c), [(0.3, tuple(t * 0.82 for t in tint)), (0.55, tint), (0.75, tuple(min(1, t * 1.1) for t in tint))])
    speck = ramp(nt, noise(nt, 60, 2, c), [(0.62, (0, 0, 0)), (0.7, (1, 1, 1))])
    col = mix_rgb(nt, speck, col, (0.12, 0.11, 0.1))
    lich = ramp(nt, noise(nt, 5, 6, c), [(0.62, (0, 0, 0)), (0.8, (0.7, 0.7, 0.7))])
    col = mix_rgb(nt, lich, col, (0.36, 0.37, 0.28))
    col = mix_rgb(nt, edge_mask(nt, 0.05), col, tuple(min(1, t * 1.2) for t in tint))
    col = mix_rgb(nt, bkit.height_grime(nt, -0.2, 0.7), (0.24, 0.22, 0.18), col)
    link(nt, col, b.inputs['Base Color'])
# iron-oxide red (석간주) on the timber, worn paler at the edges; the door boards in plain oiled wood
for nm, lo, hi, r in (('lacquer', (0.30, 0.085, 0.05), (0.37, 0.11, 0.065), 0.62), ('rafter', (0.29, 0.085, 0.05), (0.36, 0.11, 0.065), 0.66),
                      ('door', (0.16, 0.09, 0.05), (0.24, 0.14, 0.08), 0.72), ('soffit', (0.46, 0.4, 0.3), (0.55, 0.48, 0.36), 0.82)):
    nt, b = make(M, nm, r)
    c = coord(nt)
    col = ramp(nt, noise(nt, 5, 6, c), [(0.3, lo), (0.7, hi)])
    grain = ramp(nt, bkit.wave(nt, 6.0, 3.0, 2.0, c, 'Z'), [(0.3, (0, 0, 0)), (0.7, (0.35, 0.35, 0.35))])
    col = mix_rgb(nt, grain, col, tuple(x * 0.8 for x in lo))
    col = mix_rgb(nt, edge_mask(nt, 0.025), col, tuple(min(1, x * 1.35) for x in hi))
    link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'plaster', 0.92)
c = coord(nt)
col = ramp(nt, noise(nt, 3, 6, c), [(0.3, (0.7, 0.67, 0.6)), (0.7, (0.78, 0.75, 0.68))])
col = mix_rgb(nt, bkit.height_grime(nt, 0.3, 1.6), (0.5, 0.45, 0.38), col)
link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'paint', 0.6)
link(nt, mix_rgb(nt, edge_mask(nt, 0.02), ramp(nt, noise(nt, 6, 5, coord(nt)), [(0.35, (0.045, 0.11, 0.095)), (0.7, (0.06, 0.14, 0.12))]), (0.42, 0.3, 0.12)), b.inputs['Base Color'])
nt, b = make(M, 'iron', 0.5, 1.0)
link(nt, ramp(nt, noise(nt, 30, 5, coord(nt)), [(0.4, (0.09, 0.085, 0.08)), (0.72, (0.25, 0.13, 0.06))]), b.inputs['Base Color'])
# Silla roof tile: grey fired clay, a little lighter and bluer than ash, moss in the channels
for nm, base in (('tile', (0.105, 0.105, 0.105)), ('roofSurface', (0.07, 0.07, 0.07)), ('ridge', (0.09, 0.09, 0.09)), ('endTile', (0.12, 0.12, 0.115)), ('chimi', (0.1, 0.098, 0.095))):
    nt, b = make(M, nm, 0.72)
    c = coord(nt)
    col = ramp(nt, noise(nt, 2.5, 6, c), [(0.3, base), (0.7, tuple(x * 1.35 for x in base))])
    col = mix_rgb(nt, ramp(nt, noise(nt, 12, 6, c), [(0.64, (0, 0, 0)), (0.8, (0.6, 0.6, 0.6))]), col, (0.2, 0.21, 0.15))
    link(nt, col, b.inputs['Base Color'])
nt, b = make(M, 'mortar', 0.95)
b.inputs['Base Color'].default_value = (0.66, 0.64, 0.58, 1)

VIEWS = (((-12, -15, 4.5), (0, 0, 3.6), 32), ((-3.5, -7.5, 1.7), (0, 0, 3.0), 24), ((9, 11, 9), (0, 0, 5.2), 35))
bkit.finish(OUT, M, {'stone': 0.5, 'stone2': 0.5, 'paving': 0.5, 'core': 0.125, 'tile': 0.5, 'roofSurface': 0.5, 'rafter': 0.5,
                     'lacquer': 0.5, 'paint': 0.25, 'door': 0.25, 'iron': 0.125, 'soffit': 0.25, 'endTile': 0.25, 'plaster': 0.25,
                     'ridge': 0.25, 'chimi': 0.125, 'mortar': 0.0625},
            tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=0.8,
            bevels={'stone': 0.025, 'stone2': 0.02, 'lacquer': 0.012, 'paint': 0.01, 'door': 0.008})
