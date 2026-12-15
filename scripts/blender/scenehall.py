"""
scenehall: a Three Kingdoms timber hall from a plan, for builder 5's sites (palace halls, gates, side halls).

The spec follows the stage's HallSpec (src/lib/walk/hall.ts, src/lib/stage/build/kit.ts hall()):
bays across the front, bays in depth, column height, platform height, and what each face holds. Geometry is
gathered per material with bkit (so bkit.finish bakes and exports it); this module only lays it out.

    import scenehall as hk
    M = hk.materials(style='baekje')
    hk.hall(bays=[4.6, 4.8, 5, 5.6, 5, 4.8, 4.6], depth=[4.2, 5, 5, 4.2], colh=5.8, base=2.0, tiers=2,
            platform='tile', faces={'s': 'doors', 'n': 'wall', 'e': 'window', 'w': 'window'}, steps='sew')
    bkit.finish(out, M, hk.SIZES, ...)

Z up; the hall's front ('s', the stage's local +z) toward -Y; origin at the middle of the platform's foot.

What is record and what is reading lives in each site's script; the kit's own choices:
RECORD (excavated platforms and foundation stones of the 6th–7th century; tomb murals; roof tiles):
  frame-type dressed-stone platforms (Silla, and Baekje temple halls), tile-stacked platforms (와적기단, Baekje:
  Gunsu-ri, Jeongnimsa, Gwanbuk-ri), round foundation stones, grey tiles with lotus end tiles, chimi.
READING: one-step bracket sets with inverted-V struts between columns; swelling columns; hip-and-gable roofs;
  iron-oxide red timber; plank doors, vertical-bar windows (살창) and plastered walls.
INVENTION: proportions of the roof, timber sizes, the shades of the colours.
"""
import math
import random

from mathutils import Vector

import bkit
from bkit import box, sweep, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, grid_surface, extrude_profile, lathe

SIZES = {'stone': 0.5, 'stone2': 0.5, 'paving': 0.5, 'core': 0.125, 'tileStack': 0.5, 'tile': 0.5, 'roofSurface': 0.5, 'rafter': 0.5,
         'lacquer': 0.5, 'paint': 0.25, 'door': 0.25, 'iron': 0.125, 'soffit': 0.25, 'endTile': 0.25, 'plaster': 0.25,
         'ridge': 0.25, 'chimi': 0.125, 'mortar': 0.0625, 'lattice': 0.25}
BEVELS = {'stone': 0.025, 'stone2': 0.02, 'lacquer': 0.012, 'door': 0.008}


# ------------------------------------------------------------------ platforms

def platform_frame(bx, by, z0, h):
    """Silla / Baekje temple frame-type platform (가구식 기단): footing course, face slabs between posts, cap stones."""
    box('stone', 0, 0, z0 - 0.08, 2 * bx + 0.36, 2 * by + 0.36, 0.16)
    box('core', 0, 0, z0 + h / 2, 2 * bx - 0.1, 2 * by - 0.1, h - 0.02)
    hs = h - 0.16
    for side in range(4):
        along = 2 * bx if side < 2 else 2 * by
        n = max(2, int(round(along / 1.6)))
        for k in range(n):
            a = -along / 2 + k * along / n
            mid, ln = a + along / (2 * n), along / n
            if side < 2:
                y = (-1 if side == 0 else 1) * by
                box('stone2', mid, y, z0 + hs / 2, ln - 0.03, 0.14, hs)
                box('stone', a, y, z0 + hs / 2, 0.22, 0.18, hs)
            else:
                x = (-1 if side == 2 else 1) * bx
                box('stone2', x, mid, z0 + hs / 2, 0.14, ln - 0.03, hs)
                box('stone', x, a, z0 + hs / 2, 0.18, 0.22, hs)
    _caps(bx, by, z0 + h)


def platform_tile(bx, by, z0, h):
    """Baekje tile-stacked platform (와적기단): faces of broken roof tiles laid flat in courses, on a stone footing,
    under a cap of dressed stone. The courses are in the material ('tileStack'), the face's relief in the geometry."""
    box('stone', 0, 0, z0 + 0.06, 2 * bx + 0.3, 2 * by + 0.3, 0.16)
    box('core', 0, 0, z0 + h / 2, 2 * bx - 0.2, 2 * by - 0.2, h - 0.02)
    # the faces in bands of a few courses, each set a hair back, so light catches the layering
    bands = max(3, int(h / 0.18))
    for k in range(bands):
        za = z0 + 0.14 + k * (h - 0.28) / bands
        zb = za + (h - 0.28) / bands
        inset = 0.012 * (k % 3)
        for (cx, cy, sx, sy) in ((0, -by, 2 * bx, 0.2), (0, by, 2 * bx, 0.2), (-bx, 0, 0.2, 2 * by), (bx, 0, 0.2, 2 * by)):
            if sx > sy:
                box('tileStack', cx, cy + (inset if cy < 0 else -inset), (za + zb) / 2, sx - 2 * inset, sy, zb - za)
            else:
                box('tileStack', cx + (inset if cx < 0 else -inset), cy, (za + zb) / 2, sx, sy - 2 * inset, zb - za)
    _caps(bx, by, z0 + h)


def _caps(bx, by, top):
    for (cx, cy, sx, sy) in ((0, -by, 2 * bx + 0.2, 0.5), (0, by, 2 * bx + 0.2, 0.5), (-bx, 0, 0.5, 2 * by - 0.8), (bx, 0, 0.5, 2 * by - 0.8)):
        n = max(1, int(round(max(sx, sy) / 1.4)))
        for k in range(n):
            if sx > sy:
                box('stone', cx - sx / 2 + (k + 0.5) * sx / n, cy, top - 0.07, sx / n - 0.02, sy, 0.14)
            else:
                box('stone', cx, cy - sy / 2 + (k + 0.5) * sy / n, top - 0.07, sx, sy / n - 0.02, 0.14)


def paving(bx, by, z, rnd):
    for j in range(int(2 * by / 0.6)):
        y = -by + 0.25 + j * 0.6
        x = -bx + 0.25 - rnd.random() * 0.5
        while x < bx - 0.25:
            w = rnd.uniform(0.55, 0.95)
            a, b_ = max(x, -bx + 0.25), min(x + w, bx - 0.25)
            if b_ - a > 0.15:
                # top faces only (the core's top shows dark in the joints): 2 triangles a slab, not 12
                y0, y1, x0, x1, zz = y + 0.0125, y + 0.5875, a + 0.0125, b_ - 0.0125, z + 0.02
                grid_surface('paving', [[(x0, y0, zz), (x1, y0, zz)], [(x0, y1, zz), (x1, y1, zz)]], smooth=False)
            x += w


def steps(side, bx, by, z0, h, width):
    """A stone stair up the middle of a face, `side` in 'sewn'."""
    n = max(2, int(round(h / 0.22)))
    rise = h / n
    for k in range(n):
        d = 0.32 * (n - k)
        zc = z0 + rise * (k + 0.5)
        if side == 's':
            box('stone', 0, -by - d / 2, zc, width, d, rise)
        elif side == 'n':
            box('stone', 0, by + d / 2, zc, width, d, rise)
        elif side == 'w':
            box('stone', -bx - d / 2, 0, zc, d, width, rise)
        else:
            box('stone', bx + d / 2, 0, zc, d, width, rise)
    run = 0.32 * n
    for s in (-1, 1):
        if side in 'sn':
            y = (-by - run / 2) if side == 's' else (by + run / 2)
            box('stone', s * (width / 2 + 0.15), y, z0 + h / 2, 0.3, run, h)
        else:
            x = (-bx - run / 2) if side == 'w' else (bx + run / 2)
            box('stone', x, s * (width / 2 + 0.15), z0 + h / 2, run, 0.3, h)


# ------------------------------------------------------------------ frame

def column(x, y, fl, colh, r):
    lathe('paving', [(0.0, fl), (r * 2.0, fl), (r * 2.0, fl + 0.04), (r * 1.45, fl + 0.08), (r * 1.3, fl + 0.18), (0.0, fl + 0.18)], x, y, 0, seg=12)
    prof = []
    for i in range(6):
        t = i / 5
        rr = r * (1.0 + 0.07 * math.sin(math.pi * min(1, t / 0.66) * 0.5) - 0.12 * max(0, t - 0.33))
        prof.append((rr, fl + 0.18 + colh * t))
    lathe('lacquer', [(0.0, fl + 0.18)] + prof + [(0.0, fl + 0.18 + colh)], x, y, 0, seg=12)


def bracket(x, y, br, s=1.0):
    box('paint', x, y, br + 0.1 * s, 0.5 * s, 0.5 * s, 0.22 * s)
    for a in (0.0, math.pi / 2):
        extrude_profile('paint', [(-0.75 * s, 0.0), (0.75 * s, 0.0), (0.82 * s, 0.08 * s), (0.75 * s, 0.2 * s), (-0.75 * s, 0.2 * s), (-0.82 * s, 0.08 * s)], 0.18 * s, (x, y, br + 0.21 * s), a)
    for d in (-0.6 * s, 0.6 * s):
        for a in (0.0, math.pi / 2):
            box('paint', x + math.cos(a) * d, y + math.sin(a) * d, br + 0.5 * s, 0.24 * s, 0.24 * s, 0.18 * s)
    box('lacquer', x, y, br + 0.72 * s, 0.3 * s, 0.3 * s, 0.26 * s)


def face_fill(kind, a, b_, line, axis, fl, ct, rnd):
    """Fill one bay between columns at a and b_ on a row: 'doors', 'door' (a pair open a little), 'window', 'wall', 'open'."""
    if kind == 'open':
        return
    w = b_ - a
    m = (a + b_) / 2

    def bx(cu, cz, su, sz, th=0.14, mat='plaster'):
        if axis == 'x':
            box(mat, cu, line, cz, su, th, sz)
        else:
            box(mat, line, cu, cz, th, su, sz)
    top = ct - 0.4
    if kind in ('doors', 'door'):
        dt = fl + min(3.4, (ct - fl) * 0.72)
        bx(m, fl + 0.12, w - 0.3, 0.24, 0.3, 'lacquer')
        bx(m, dt + 0.12, w - 0.3, 0.24, 0.26, 'lacquer')
        for s in (-1, 1):
            bx(m + s * (w / 2 - 0.28), (fl + dt) / 2 + 0.1, 0.18, dt - fl, 0.24, 'lacquer')
        lw = (w - 0.76) / 2
        for s in (-1, 1):
            c = m + s * (lw / 2 + 0.01)
            bx(c, (fl + 0.24 + dt) / 2, lw, dt - fl - 0.26, 0.09, 'door')
            for z in (fl + 0.7, dt - 0.5):
                bx(c, z, lw - 0.06, 0.09, 0.12, 'iron')
            for r in range(6):
                z = fl + 0.6 + r * (dt - fl - 1.0) / 5
                for cc in range(3):
                    u = c - lw / 2 + 0.2 + cc * (lw - 0.4) / 2
                    bx(u, z, 0.06, 0.06, 0.13, 'iron')
        if top - dt - 0.24 > 0.1:
            # a bar-lattice transom (살창) over the doors
            bx(m, (dt + 0.24 + top) / 2, w - 0.4, top - dt - 0.24, 0.06, 'plaster')
            n = max(3, int((w - 0.5) / 0.16))
            for i in range(n):
                u = m - (w - 0.5) / 2 + (i + 0.5) * (w - 0.5) / n
                bx(u, (dt + 0.24 + top) / 2, 0.05, top - dt - 0.3, 0.1, 'lattice')
        return
    # walls and windows: a stone sill, a middle rail, plaster
    bx(m, fl + 0.18, w - 0.3, 0.36, 0.28, 'stone')
    bx(m, fl + 1.2, w - 0.3, 0.18, 0.16, 'lacquer')
    bx(m, fl + 0.75, w - 0.4, 0.75, 0.14, 'plaster')
    if kind == 'window':
        wt = fl + min(2.9, top - 0.5)
        bx(m, fl + 1.29 + (wt - fl - 1.29) / 2, w - 0.4, wt - fl - 1.29, 0.04, 'plaster')
        bx(m, wt + 0.08, w - 0.3, 0.16, 0.16, 'lacquer')
        n = max(4, int((w - 0.8) / 0.13))
        for i in range(n):
            u = m - (w - 0.8) / 2 + (i + 0.5) * (w - 0.8) / n
            bx(u, fl + 1.29 + (wt - fl - 1.29) / 2, 0.06, wt - fl - 1.35, 0.12, 'lattice')
        bx(m, (wt + 0.16 + top) / 2, w - 0.4, top - wt - 0.16, 0.14, 'plaster')
    else:
        bx(m, (fl + 1.3 + top) / 2, w - 0.4, top - fl - 1.3, 0.14, 'plaster')


# ------------------------------------------------------------------ roof

def roof(pw, pd, br, over=1.7, rh=None, gable=0.5, tp=0.3, seg=0.9, chimi_h=1.0, kind='hipgable'):
    """A tiled roof over a pw × pd frame whose bracket tops are at br: hip-and-gable (팔작), 'hip' (우진각),
    'pyramid' (사모) or 'gable' (맞배). Returns the ridge height."""
    gable = {'hip': 1.0, 'pyramid': 1.0, 'gable': 0.0}.get(kind, gable)
    HW, HD = pw / 2, pd / 2
    EHW, EHD = HW + over, HD + over
    EAVE = br + 1.0
    RH = rh if rh is not None else 0.42 * EHD + 1.0
    GABLE_D = gable * EHD
    XG = max(0.0, EHW - GABLE_D)
    HIPS, FLAT = GABLE_D > 0.05, XG > 0.05   # are there hipped ends; is there a level ridge

    def rh_(x, y, d):
        u = max(0.0, min(1.0, d / EHD))
        c = (abs(x) / EHW) * (abs(y) / EHD)
        return EAVE + RH * u ** 1.3 + 0.5 * c ** 3 * (1 - u) ** 0.5

    nx = max(12, int(2 * XG / 1.0))
    for sy in (-1, 1) if FLAT else ():
        rows = []
        nd = int(EHD / 0.4) + 1
        for j in range(nd + 1):
            d = EHD * j / nd
            y = sy * (EHD - d)
            rows.append([(-XG + 2 * XG * i / nx, y, rh_(-XG + 2 * XG * i / nx, y, d)) for i in range(nx + 1)])
        grid_surface('roofSurface', rows if sy < 0 else [list(reversed(r)) for r in rows])
    for sx in (-1, 1) if HIPS else ():
        for sy in (-1, 1):
            rows = []
            nd = int(GABLE_D / 0.4) + 1
            for j in range(nd + 1):
                d = GABLE_D * j / nd
                y = sy * (EHD - d)
                row = [(sx * (XG + (EHW - d - XG) * a / 8), y, rh_(sx * (XG + (EHW - d - XG) * a / 8), y, d)) for a in range(9)]
                rows.append(row if sx * sy > 0 else list(reversed(row)))
            grid_surface('roofSurface', rows)
        rows = []
        nd = int(GABLE_D / 0.4) + 1
        for j in range(nd + 1):
            d = GABLE_D * j / nd
            x = sx * (EHW - d)
            rows.append([(x, -(EHD - d) + 2 * (EHD - d) * a / 20, rh_(x, -(EHD - d) + 2 * (EHD - d) * a / 20, d)) for a in range(21)])
        grid_surface('roofSurface', rows if sx > 0 else [list(reversed(r)) for r in rows])

    half = [(math.cos(math.pi * q / 3) * 0.085, math.sin(math.pi * q / 3) * 0.08) for q in range(4)]

    def row_down(pts, lateral, out):
        sweep('tile', pts, lateral, half)
        o = Vector(out).normalized()
        base = pts[0] + o * 0.03 + Vector((0, 0, 0.03))
        beam_between('endTile', base, base + o * 0.06, 0.085, 0.08, 8)

    for sy in (-1, 1):
        n = int(2 * EHW / tp)
        for i in range(n):
            x = -EHW + (i + 0.5) * 2 * EHW / n
            dmax = EHD - 0.2 if abs(x) <= XG else (EHW - abs(x)) - 0.1
            if dmax < 0.3:
                continue
            k = max(2, int(dmax / seg))
            row_down([Vector((x, sy * (EHD - dmax * j / k), rh_(x, sy * (EHD - dmax * j / k), dmax * j / k))) for j in range(k + 1)], (1, 0, 0), Vector((0, sy, 0)))
    for sx in (-1, 1):
        n = int(2 * EHD / tp)
        for i in range(n):
            y = -EHD + (i + 0.5) * 2 * EHD / n
            dmax = min(GABLE_D - 0.25, (EHD - abs(y)) - 0.1)
            if dmax < 0.3:
                continue
            k = max(2, int(dmax / seg))
            row_down([Vector((sx * (EHW - dmax * j / k), y, rh_(sx * (EHW - dmax * j / k), y, dmax * j / k))) for j in range(k + 1)], (0, 1, 0), Vector((sx, 0, 0)))
    for sx in (-1, 1) if EHD - GABLE_D > 0.05 else ():
        x = sx * (XG - 0.25)
        yb = EHD - GABLE_D
        top, bot = [], []
        for i in range(21):
            y = -yb + 2 * yb * i / 20
            top.append((x, y, rh_(x, y, EHD - abs(y)) - 0.1))
            bot.append((x, y, rh_(sx * XG, y, GABLE_D) - 0.05))
        grid_surface('plaster', [bot, top] if sx > 0 else [top, bot], smooth=False)
        for sy in (-1, 1):
            edge = [Vector((x + sx * 0.06, sy * yb * (1 - t), rh_(x, sy * yb * (1 - t), EHD - yb * (1 - t)) - 0.05)) for t in [i / 10 for i in range(11)]]
            sweep('lacquer', edge, (0, 0, 1), [(-0.05, -0.2), (0.05, -0.2), (0.05, 0.06), (-0.05, 0.06), (-0.05, -0.2)], smooth=False, caps=True)
    w = 0.2 + 0.006 * pw
    prof = [(-w, 0), (w, 0), (w, 2 * w + 0.02), (-w, 2 * w + 0.02), (-w, 0)]
    rtop = EAVE + RH
    if FLAT:
        sweep('ridge', [Vector((-XG + 2 * XG * t, 0, rtop - 0.08)) for t in [i / 10 for i in range(11)]], (0, 1, 0), prof, smooth=False, caps=True)
        sweep('mortar', [Vector((-XG + 2 * XG * t, 0, rtop + 0.03)) for t in [i / 10 for i in range(11)]], (0, 1, 0), [(-w - 0.015, 0), (w + 0.015, 0), (w + 0.015, 0.05), (-w - 0.015, 0.05), (-w - 0.015, 0)], smooth=False, caps=True)
    else:
        # a pyramid's point: a dew basin, a jewel and a spike of fired clay (절병통)
        f = 0.75 + 0.03 * pw
        lathe('ridge', [(0.02, -0.1), (0.62 * f, -0.1), (0.5 * f, 0.34 * f), (0.3 * f, 0.42 * f), (0.44 * f, 0.62 * f), (0.44 * f, 0.9 * f), (0.2 * f, 1.12 * f),
                        (0.13 * f, 1.2 * f), (0.1 * f, 1.75 * f), (0.02, 1.8 * f)], 0, 0, rtop - 0.12, 14)
    hw = 0.13 + 0.003 * pw
    hp = [(-hw, 0), (hw, 0), (hw, 2 * hw), (-hw, 2 * hw), (-hw, 0)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            yb = EHD - GABLE_D
            if yb < 0.4:
                down = []
            else:
              down = [Vector((sx * (XG + 0.05), sy * (0.3 + (yb - 0.3) * t), rh_(sx * XG, sy * (0.3 + (yb - 0.3) * t), EHD - (0.3 + (yb - 0.3) * t)) - 0.04)) for t in [i / 8 for i in range(9)]]
              sweep('ridge', down, (1, 0, 0), hp, smooth=False, caps=True)
            if not HIPS:
                continue
            hip = [Vector((sx * (EHW - GABLE_D * (1 - t)), sy * (EHD - GABLE_D * (1 - t)), rh_(sx * (EHW - GABLE_D * (1 - t)), sy * (EHD - GABLE_D * (1 - t)), GABLE_D * (1 - t)) - 0.03)) for t in [i / 10 for i in range(11)]]
            sweep('ridge', hip, (sy, -sx, 0), hp, smooth=False, caps=True)
        if not FLAT or chimi_h <= 0:
            continue
        # chimi: a tall fin at the ridge end, its outer edge in feather steps
        CH = chimi_h
        pts = [(1.0 - 0.55 * (i / 10) ** 1.8 + 0.15 * math.sin(i / 10 * math.pi), CH * i / 10) for i in range(11)]
        for k in range(5):
            t0, t1 = 1 - k / 5, 1 - (k + 1) / 5
            pts += [(0.35 - 0.7 * (1 - t0) + 0.15, CH * t0 - 0.06 * CH), (0.35 - 0.7 * (1 - t1), CH * t1 + 0.04 * CH)]
        pts.append((-0.45, 0.0))
        sc = 0.6 * CH
        pts = [(sx * u * sc, v) for (u, v) in pts]
        if sx < 0:
            pts = list(reversed(pts))
        extrude_profile('chimi', pts, 0.36 * max(1.0, CH), (sx * (XG - 0.1), 0, rtop + 0.3 + w), 0)
    # rafters and soffit
    for sy in (-1, 1):
        n = int(2 * EHW / 0.36)
        for i in range(n + 1):
            x = -EHW + 0.3 + i * (2 * EHW - 0.6) / n
            sx_ = max(-HW, min(HW, x * 0.85))
            e = Vector((x, sy * EHD, rh_(x, sy * EHD, 0)))
            beam_between('rafter', (sx_, sy * HD, br + 1.0), (e.x, e.y - sy * 0.3, e.z - 0.28), 0.075, 0.07, 6)
    for sx in (-1, 1) if HIPS else ():
        n = int(2 * EHD / 0.36)
        for i in range(n + 1):
            y = -EHD + 0.3 + i * (2 * EHD - 0.6) / n
            sy_ = max(-HD, min(HD, y * 0.85))
            e = Vector((sx * EHW, y, rh_(sx * EHW, y, 0)))
            beam_between('rafter', (sx * HW, sy_, br + 1.0), (e.x - sx * 0.3, e.y, e.z - 0.28), 0.075, 0.07, 6)
    N = 40
    for side in range(4):
        outer, inner, top, low = [], [], [], []
        for i in range(N + 1):
            t = i / N
            if side == 0:
                o, w_ = (-EHW + 2 * EHW * t, -EHD), (-HW + 2 * HW * t, -HD)
            elif side == 1:
                o, w_ = (EHW - 2 * EHW * t, EHD), (HW - 2 * HW * t, HD)
            elif side == 2:
                o, w_ = (-EHW, EHD - 2 * EHD * t), (-HW, HD - 2 * HD * t)
            else:
                o, w_ = (EHW, -EHD + 2 * EHD * t), (HW, -HD + 2 * HD * t)
            h = rh_(o[0], o[1], 0)
            outer.append((o[0], o[1], h - 0.2))
            inner.append((w_[0], w_[1], br + 1.1))
            top.append((o[0], o[1], h + 0.02))
            low.append((o[0], o[1], h - 0.25))
        grid_surface('soffit', [outer, inner], smooth=False)
        grid_surface('rafter', [low, top], smooth=False)
    if XG > 0.5:
        box('lacquer', 0, 0, br + 1.7, 2 * XG - 0.6, 0.34, 0.34)
    return rtop if FLAT else rtop + 1.3 * (0.75 + 0.03 * pw)


def skirt(pw, pd, br, over, iw, idp, zi, tp=0.33, seg=1.0):
    """The pent roof round a lower storey (a pw × pd frame, bracket tops at br): four tiled slopes rising
    from the eave to the upper storey's foot, an iw × idp rectangle at height zi, with a hip ridge at each corner."""
    HW, HD = pw / 2, pd / 2
    EHW, EHD = HW + over, HD + over
    IW, ID = iw / 2, idp / 2
    EAVE = br + 1.0

    def half(side, t):   # (half length along the side, distance out from the middle) at t: 0 the eave, 1 the top
        a, o = EHW + (IW - EHW) * t, EHD + (ID - EHD) * t
        return (a, o) if side < 2 else (o, a)

    def at_(side, u, t):  # a point on the slope: u metres along the side from its middle
        a, o = half(side, t)
        sg = -1 if side in (0, 2) else 1
        z = EAVE + (zi - EAVE) * t ** 1.25 + 0.5 * min(1.0, abs(u) / a) ** 3 * (1 - t) ** 0.5
        return (u, sg * o, z) if side < 2 else (sg * o, u, z)

    half_tile = [(math.cos(math.pi * q / 3) * 0.085, math.sin(math.pi * q / 3) * 0.08) for q in range(4)]
    for side in range(4):
        E, I = (EHW, IW) if side < 2 else (EHD, ID)
        depth = (EHD - ID) if side < 2 else (EHW - IW)
        nt, ns = max(3, int(depth / 0.4) + 1), max(12, int(2 * E))
        rows = [[at_(side, (-1 + 2 * i / ns) * half(side, j / nt)[0], j / nt) for i in range(ns + 1)] for j in range(nt + 1)]
        grid_surface('roofSurface', rows if side in (0, 3) else [list(reversed(r)) for r in rows])
        sg = -1 if side in (0, 2) else 1
        lat, out = ((1, 0, 0), Vector((0, sg, 0))) if side < 2 else ((0, 1, 0), Vector((sg, 0, 0)))
        n = int(2 * E / tp)
        for i in range(n):
            u = -E + (i + 0.5) * 2 * E / n
            tmax = 1.0 if abs(u) <= I else (E - abs(u)) / (E - I) - 0.04
            if tmax * depth < 0.3:
                continue
            k = max(2, int(tmax * depth / seg))
            pts = [Vector(at_(side, u, tmax * j / k)) for j in range(k + 1)]
            sweep('tile', pts, lat, half_tile)
            b0 = pts[0] + out * 0.03 + Vector((0, 0, 0.03))
            beam_between('endTile', b0, b0 + out * 0.06, 0.085, 0.08, 8)
        # rafters, the eave board and the soffit
        nr = int(2 * E / 0.36)
        for i in range(nr + 1):
            u = -E + 0.3 + i * (2 * E - 0.6) / nr
            e = Vector(at_(side, u, 0))
            wall = max(-(HW if side < 2 else HD), min(HW if side < 2 else HD, u * 0.85))
            foot = (wall, sg * HD, br + 1.0) if side < 2 else (sg * HW, wall, br + 1.0)
            beam_between('rafter', foot, tuple(e - out * 0.3 - Vector((0, 0, 0.28))), 0.075, 0.07, 6)
        outer, inner, top, low = [], [], [], []
        for i in range(41):
            f = -1 + 2 * i / 40
            if side in (1, 2):
                f = -f
            e = at_(side, f * E, 0)
            w_ = (f * HW, sg * HD) if side < 2 else (sg * HW, f * HD)
            outer.append((e[0], e[1], e[2] - 0.2))
            inner.append((w_[0], w_[1], br + 1.1))
            top.append((e[0], e[1], e[2] + 0.02))
            low.append((e[0], e[1], e[2] - 0.25))
        grid_surface('soffit', [outer, inner], smooth=False)
        grid_surface('rafter', [low, top], smooth=False)
    hw = 0.13 + 0.003 * pw
    hp = [(-hw, 0), (hw, 0), (hw, 2 * hw), (-hw, 2 * hw), (-hw, 0)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            hip = [Vector((sx * (EHW + (IW - EHW) * t), sy * (EHD + (ID - EHD) * t), EAVE + (zi - EAVE) * t ** 1.25 + 0.5 * (1 - t) ** 0.5 - 0.03)) for t in [i / 10 for i in range(11)]]
            sweep('ridge', hip, (sy, -sx, 0), hp, smooth=False, caps=True)
    for y in (-ID, ID):
        box('ridge', 0, y, zi + 0.06, iw + 0.5, 0.3, 0.3)
    for x in (-IW, IW):
        box('ridge', x, 0, zi + 0.06, 0.3, idp + 0.5, 0.3)


# ------------------------------------------------------------------ the whole hall

def railing(pw, pd, fl, steps_on='', gap=2.4):
    """A balustrade round the floor, 0.7 m out from the column lines, open where a stair lands."""
    hw, hd = pw / 2 + 0.7, pd / 2 + 0.7
    box('door', 0, 0, fl - 0.07, 2 * hw + 0.2, 2 * hd + 0.2, 0.14)
    for side, (ax, line, half) in {'s': ('x', -hd, hw), 'n': ('x', hd, hw), 'w': ('y', -hw, hd), 'e': ('y', hw, hd)}.items():
        runs = [(-half, -gap / 2), (gap / 2, half)] if side in steps_on else [(-half, half)]
        for a, b_ in runs:
            m, ln = (a + b_) / 2, b_ - a
            for z, t in ((fl + 0.85, 0.12), (fl + 0.4, 0.07)):
                if ax == 'x':
                    box('lacquer', m, line, z, ln, t, t)
                else:
                    box('lacquer', line, m, z, t, ln, t)
            n = max(1, round(ln / 1.3))
            for i in range(n + 1):
                u = a + ln * i / n
                x, y = (u, line) if ax == 'x' else (line, u)
                box('lacquer', x, y, fl + 0.46, 0.13, 0.13, 0.92)
                box('paint', x, y, fl + 0.96, 0.17, 0.17, 0.08)


def hall(bays, depth, colh, base, faces, tiers=1, platform='frame', steps_on='s', margin=(1.48, 1.48), seed=7, roof_kw=None,
         col_r=None, inner_cols=True, gate_line=None, rail=False, roof_on=True, posts=0.0, z0=0.0):
    """Lay out a whole hall. faces: {'s','n','e','w'} → kind or list of kinds per bay. Returns sizes for cameras."""
    rnd = random.Random(seed)
    random.seed(seed)
    PW, PD = sum(bays), sum(depth)
    XS = [-PW / 2 + sum(bays[:i]) for i in range(len(bays) + 1)]
    YS = [-PD / 2 + sum(depth[:i]) for i in range(len(depth) + 1)]
    BX, BY = PW / 2 + margin[0], PD / 2 + margin[1]
    kinds = platform if isinstance(platform, (tuple, list)) else (platform, platform)
    plat = [platform_tile if k == 'tile' else platform_frame for k in kinds]
    r = col_r or max(0.2, colh * 0.05)
    FL = z0 + base + posts
    if base > 0:
        LO = base * 0.45
        if tiers == 2:
            plat[0](BX + 0.8, BY + 0.8, 0.0, LO)
            plat[1](BX, BY, LO, base - LO)
        else:
            plat[1](BX, BY, 0.0, base)
        paving(BX, BY, base, rnd)
        for s in steps_on:
            w = max(2.2, 0.85 * (bays[len(bays) // 2] if s in 'sn' else depth[len(depth) // 2]))
            steps(s, BX, BY, 0.0, base, w)   # one flight from the ground, through the lower tier, as the code's hall()
    if posts > 0:
        # a floor raised on posts (storehouses, waterside pavilions): short posts on the stones, a plank deck over them
        for x in XS:
            for y in YS:
                lathe('lacquer', [(r * 0.95, 0.0), (r * 0.85, posts - 0.3)], x, y, z0 + base, 10)
                lathe('stone2', [(r * 1.7, -0.02), (r * 1.6, 0.1), (r * 1.15, 0.14)], x, y, z0 + base, 12)
        for x in XS:
            box('lacquer', x, 0, FL - 0.42, 0.22, PD + 0.7, 0.24)
    if posts > 0 or base <= 0:
        box('door', 0, 0, FL - 0.15, PW + 0.7, PD + 0.7, 0.3)
    CT = FL + 0.18 + colh
    for i, x in enumerate(XS):
        for j, y in enumerate(YS):
            edge = i in (0, len(XS) - 1) or j in (0, len(YS) - 1)
            if edge or inner_cols:
                column(x, y, FL, colh if edge else colh + 0.9, r)
    for y in (YS[0], YS[-1]):
        box('lacquer', 0, y, CT - 0.2, PW + 0.5, 0.28, 0.42)
    for x in (XS[0], XS[-1]):
        box('lacquer', x, 0, CT - 0.2, 0.28, PD + 0.5, 0.42)
    for x in XS[1:-1]:
        box('lacquer', x, 0, CT + 0.6, 0.26, PD, 0.4)
    s = 1.0 + 0.1 * max(0, colh - 4.5)
    BR = CT
    for i, x in enumerate(XS):
        for j, y in enumerate(YS):
            if i in (0, len(XS) - 1) or j in (0, len(YS) - 1):
                bracket(x, y, BR, s)
    for y in (YS[0], YS[-1]):
        for a, b_ in zip(XS, XS[1:]):
            m = (a + b_) / 2
            extrude_profile('paint', [(-0.36, 0), (0.36, 0), (0.1, 0.3), (-0.1, 0.3)], 0.14, (m, y + 0.07, BR), 0)
            box('paint', m, y, BR + 0.4, 0.22, 0.22, 0.18)
    for y in (YS[0], YS[-1]):
        box('lacquer', 0, y, BR + 0.93 * s, PW + 1.6, 0.24, 0.24)
    for x in (XS[0], XS[-1]):
        box('lacquer', x, 0, BR + 0.93 * s, 0.24, PD + 1.6, 0.24)
    for side, line, axis, cuts in (('s', YS[0], 'x', XS), ('n', YS[-1], 'x', XS), ('w', XS[0], 'y', YS), ('e', XS[-1], 'y', YS)):
        spec = faces.get(side, 'wall')
        n = len(cuts) - 1
        kinds = spec if isinstance(spec, list) else [spec] * n
        for k, (a, b_) in enumerate(zip(cuts, cuts[1:])):
            face_fill(kinds[k], a, b_, line, axis, FL, CT, rnd)
    if gate_line is not None:
        # a gate: a wall across this column line (counted from the back, as the stage's depth runs), leaves in the middle
        gy = YS[len(YS) - 1 - gate_line]
        mid = len(bays) // 2
        for k, (a, b_) in enumerate(zip(XS, XS[1:])):
            face_fill('door' if abs(k - mid) <= (1 if len(bays) >= 5 else 0) else 'wall', a, b_, gy, 'x', FL, CT, rnd)
        for x in XS[1:-1]:
            column(x, gy, FL, colh, r)
    if rail:
        railing(PW, PD, FL, steps_on if base > 0 else '', max(2.2, 0.85 * bays[len(bays) // 2]))
    kw = dict(roof_kw or {})
    ridge = roof(PW, PD, BR, **kw) if roof_on else BR + 1.0
    return {'PW': PW, 'PD': PD, 'BX': BX, 'BY': BY, 'FL': FL, 'CT': CT, 'ridge': ridge}


# ------------------------------------------------------------------ materials

def materials(style='silla'):
    M = {}
    stone = (0.30, 0.28, 0.25) if style == 'silla' else (0.31, 0.30, 0.27)
    for nm, tint in (('stone', stone), ('stone2', tuple(min(1, t * 1.08) for t in stone)), ('paving', tuple(t * 0.92 for t in stone)), ('core', (0.3, 0.28, 0.25))):
        nt, b = make(M, nm, 0.86)
        c = coord(nt)
        col = ramp(nt, noise(nt, 1.8, 8, c), [(0.3, tuple(t * 0.82 for t in tint)), (0.55, tint), (0.75, tuple(min(1, t * 1.1) for t in tint))])
        col = mix_rgb(nt, ramp(nt, noise(nt, 60, 2, c), [(0.62, (0, 0, 0)), (0.7, (1, 1, 1))]), col, (0.12, 0.11, 0.1))
        col = mix_rgb(nt, ramp(nt, noise(nt, 5, 6, c), [(0.62, (0, 0, 0)), (0.8, (0.7, 0.7, 0.7))]), col, (0.36, 0.37, 0.28))
        col = mix_rgb(nt, edge_mask(nt, 0.05), col, tuple(min(1, t * 1.2) for t in tint))
        col = mix_rgb(nt, bkit.height_grime(nt, -0.2, 0.7), (0.24, 0.22, 0.18), col)
        link(nt, col, b.inputs['Base Color'])
    # 와적기단: grey and buff tile sherds laid flat, ~3 cm a course, dark mortar between, a little green at the foot
    nt, b = make(M, 'tileStack', 0.85)
    c = coord(nt)
    bands = bkit.wave(nt, 9.0, 0.6, 1.0, c, 'Z')   # ~3.5 cm courses
    sherd = ramp(nt, noise(nt, 14, 3, c), [(0.35, (0.10, 0.10, 0.10)), (0.5, (0.22, 0.21, 0.20)), (0.65, (0.34, 0.27, 0.19))])
    col = mix_rgb(nt, ramp(nt, bands, [(0.2, (1, 1, 1)), (0.4, (0, 0, 0))]), sherd, (0.035, 0.032, 0.03))
    col = mix_rgb(nt, bkit.height_grime(nt, 0.0, 0.8), (0.16, 0.17, 0.12), col)
    link(nt, col, b.inputs['Base Color'])
    for nm, lo, hi, r in (('lacquer', (0.30, 0.085, 0.05), (0.37, 0.11, 0.065), 0.62), ('rafter', (0.29, 0.085, 0.05), (0.36, 0.11, 0.065), 0.66),
                          ('door', (0.16, 0.09, 0.05), (0.24, 0.14, 0.08), 0.72), ('soffit', (0.46, 0.4, 0.3), (0.55, 0.48, 0.36), 0.82),
                          ('lattice', (0.26, 0.08, 0.05), (0.32, 0.1, 0.06), 0.66)):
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
    for nm, base in (('tile', (0.105, 0.105, 0.105)), ('roofSurface', (0.07, 0.07, 0.07)), ('ridge', (0.09, 0.09, 0.09)), ('endTile', (0.12, 0.12, 0.115)), ('chimi', (0.1, 0.098, 0.095))):
        nt, b = make(M, nm, 0.72)
        c = coord(nt)
        col = ramp(nt, noise(nt, 2.5, 6, c), [(0.3, base), (0.7, tuple(x * 1.35 for x in base))])
        col = mix_rgb(nt, ramp(nt, noise(nt, 12, 6, c), [(0.64, (0, 0, 0)), (0.8, (0.6, 0.6, 0.6))]), col, (0.2, 0.21, 0.15))
        link(nt, col, b.inputs['Base Color'])
    nt, b = make(M, 'mortar', 0.95)
    b.inputs['Base Color'].default_value = (0.66, 0.64, 0.58, 1)
    return M
