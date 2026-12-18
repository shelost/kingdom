"""
walkhall: the walk's timber hall (src/lib/walk/hall.ts, buildHall) made in Blender at exactly the code's
measures, so a glb can stand in for the code hall where the walk and the stage put one, while the code hall
keeps its solids, its door leaves and its doors' spots.

    import walkhall as wh
    wh.hall(spec)            # spec as the TypeScript HallSpec: bays, depth, colH, base, roof, rank, faces, steps, chimi
    M = wh.materials()
    bkit.finish(out, M, wh.SIZES, ...)

Every measure the code takes from the spec is taken the same way here (column centres, platform apron, column
radius, bracket height, the roof's curve `roofY`, ridge height, door and window openings), so the walk's
collision boxes, the door leaves that swing in the code's openings, the wind bells at the eave corners and the
labels over the ridge all still fit. What Blender adds is the making: dressed stone in courses, swelling
columns on round bases, shaped bracket arms, tiles laid as rows of half-round covers over pans with lotus end
tiles, a boarded soffit over real rafters, plaster with rain stains, all baked.

The door leaves are NOT in the glb: the doorways are open frames, and the code's leaves swing in them.

Frame: the code's hall frame (x right, y up, +z the front, the 's' face) is written as Blender (x, -z, y),
so the exported glTF (Y up) is the code frame again: origin at the middle of the platform's foot, front +Z.

RECORD (as hall.ts and evidence.ts): Silla dressed-granite platforms and round foundation stones (Hwangnyongsa,
Wolji, Bunhwangsa); grey tiles, lotus end tiles of eight petals, chimi (Hwangnyongsa's 1.82 m); timbers and
brackets recovered from Wolji.
READING: one or two tiers of bracket arms with inverted-V struts between columns; swelling columns; cinnabar
timber on royal halls and weathered brown on lesser ones; green-painted brackets; vertical-bar windows (살창).
INVENTION: the halls' sizes and plans (the code's), the roof curve, the colours' shades.
"""
import math

from mathutils import Vector

import bkit
from bkit import box, make, link, noise, ramp, coord, mix_rgb, edge_mask, beam_between, square_between, sweep, grid_surface, lathe

SIZES = {'stone': 0.5, 'granite': 0.5, 'paving': 0.5, 'core': 0.125, 'timber': 0.5, 'timberDark': 0.5, 'rafter': 0.5,
         'band': 0.25, 'paint': 0.25, 'plaster': 0.25, 'lattice': 0.125, 'soffit': 0.5, 'tile': 0.5, 'roofSurface': 0.5,
         'ridge': 0.25, 'endTile': 0.125, 'chimi': 0.125, 'gilt': 0.0625, 'iron': 0.0625, 'straw': 0.5, 'thatchStraw': 0.5, 'earth': 0.25}
BEVELS = {'stone': 0.02, 'timberDark': 0.012}

SIDE_YAW = {'s': 0.0, 'e': math.pi / 2, 'n': math.pi, 'w': -math.pi / 2}


def B(x, y, z):
    """The code's local point (x, y up, z front) in Blender."""
    return Vector((x, -z, y))


def cbox(mat, w, h, d, cx, cy, cz, yaw=0.0):
    """The code's b.box: w × h × d, its foot at (cx, cy, cz), turned yaw about the vertical."""
    box(mat, cx, -cz, cy + h / 2, w, d, h, rz=yaw)


def cbar(mat, a, b_, w, h=None, round_=False):
    """The code's b.bar: a timber from a to b (code points), w wide, h deep."""
    h = w if h is None else h
    if round_:
        beam_between(mat, B(*a), B(*b_), w / 2, h / 2, 8)
    else:
        d = Vector(b_) - Vector(a)
        up = (0, 0, 1) if abs(d.normalized().y) < 0.95 else (0, 1, 0)
        square_between(mat, B(*a), B(*b_), w, h, up)


def centres(spans):
    out = [-sum(spans) / 2]
    for s in spans:
        out.append(out[-1] + s)
    return out


def local(px, pz, yaw):
    """A local offset turned by yaw (the code's xf about y), as code (x, z)."""
    c, s = math.cos(yaw), math.sin(yaw)
    return px * c + pz * s, -px * s + pz * c


def hall(spec, detail=1.0):
    rank = spec.get('rank', 'office')
    royal = rank == 'royal'
    kind = spec.get('roof', 'hipgable' if royal else 'hip')
    bays, depth = spec['bays'], spec['depth']
    xs, zs = centres(bays), centres(depth)
    nb, nd = len(bays), len(depth)
    W, D = xs[-1] - xs[0], zs[-1] - zs[0]
    H, base = spec['colH'], spec['base']
    top = base + H
    R = max(0.17, min(0.34, H * 0.052))
    apron = 1.7 if royal else 1.2 if rank == 'office' else 0.9
    timber = 'timber' if royal else 'timberDark'
    thatch = spec.get('thatch', False)

    # ------------------------------------------------------------ platform and steps
    pw, pd = W + apron * 2, D + apron * 2
    hs = base - 0.14
    cbox('core', pw - 0.1, hs, pd - 0.1, 0, 0, 0)
    if hs > 0.05:
        if royal:
            # frame-type platform (가구식 기단): face slabs between posts, as Hwangnyongsa's and the Wolji halls'
            for side in range(4):
                along = pw if side < 2 else pd
                n = max(2, int(round(along / 1.5)))
                for k in range(n):
                    a = -along / 2 + k * along / n
                    mid, ln = a + along / (2 * n), along / n
                    if side < 2:
                        zz = (-1 if side == 0 else 1) * (pd / 2 - 0.06)
                        cbox('stone', ln - 0.03, hs, 0.12, mid, 0, zz)
                        cbox('granite', 0.24, hs, 0.16, a, 0, zz)
                    else:
                        xx = (-1 if side == 2 else 1) * (pw / 2 - 0.06)
                        cbox('stone', 0.12, hs, ln - 0.03, xx, 0, mid)
                        cbox('granite', 0.16, hs, 0.24, xx, 0, a)
            for sx in (-1, 1):
                for sz in (-1, 1):
                    cbox('granite', 0.34, hs, 0.34, sx * pw / 2, 0, sz * pd / 2)
        else:
            # dressed granite laid in courses, each course a hair back from the one under it
            courses = max(1, int(round(hs / 0.3)))
            ch = hs / courses
            for k in range(courses):
                inset = 0.02 * k
                y0 = k * ch
                for (cx, cz, w, d) in ((0, -pd / 2, pw, 0.3), (0, pd / 2, pw, 0.3), (-pw / 2, 0, 0.3, pd - 0.6), (pw / 2, 0, 0.3, pd - 0.6)):
                    along = max(w, d)
                    n = max(1, int(round(along / (0.9 + 0.25 * ((k * 7) % 3)))))
                    off = (k % 2) * 0.5
                    for i in range(n):
                        t0 = -along / 2 + ((i + off) % n) * along / n
                        L = along / n - 0.025
                        if w > d:
                            cbox('stone', L, ch - 0.02, 0.3, cx + t0 + along / (2 * n), y0, cz - math.copysign(inset, cz))
                        else:
                            cbox('stone', 0.3, ch - 0.02, L, cx - math.copysign(inset, cx), y0, cz + t0 + along / (2 * n))
    # the cap course
    for (cx, cz, w, d) in ((0, -pd / 2, pw + 0.16, 0.5), (0, pd / 2, pw + 0.16, 0.5), (-pw / 2, 0, 0.5, pd - 0.84), (pw / 2, 0, 0.5, pd - 0.84)):
        along = max(w, d)
        n = max(1, int(round(along / 1.3)))
        for i in range(n):
            c = -along / 2 + (i + 0.5) * along / n
            if w > d:
                cbox('granite', along / n - 0.02, 0.14, d, cx + c, hs, cz + math.copysign(0.17, cz))
            else:
                cbox('granite', w, 0.14, along / n - 0.02, cx + math.copysign(0.17, cx), hs, cz + c)
    # the floor of square bricks inside the cap (the code's brick sheet, as one surface; the joints are in the material)
    grid_surface('paving', [[B(-pw / 2 + 0.4, base + 0.005, pd / 2 - 0.4), B(pw / 2 - 0.4, base + 0.005, pd / 2 - 0.4)],
                            [B(-pw / 2 + 0.4, base + 0.005, -pd / 2 + 0.4), B(pw / 2 - 0.4, base + 0.005, -pd / 2 + 0.4)]], smooth=False)

    for side in spec.get('steps', ['s']):
        a = SIDE_YAW[side]
        along = side in 'sn'
        edge = (pd if along else pw) / 2 + 0.08
        spans = bays if along else depth
        sw = min(spans[len(spans) // 2] + (1.4 if royal else 0.4), (W if along else D) - 0.4)
        n = max(1, math.ceil(base / 0.19))
        rise = base / n
        run = 0.36
        for i in range(1, n):
            dd = (n - i) * run
            lx, lz = local(0, edge + dd / 2, a)
            cbox('granite', sw, i * rise, dd, lx, 0, lz, a)
        for sx in (-1, 1):
            p0 = local(sx * (sw + 0.3) / 2, edge, a)
            p1 = local(sx * (sw + 0.3) / 2, edge + (n - 1) * run + 0.2, a)
            cbar('granite', (p0[0], base + 0.05 - 0.11, p0[1]), (p1[0], 0.12 - 0.11, p1[1]), 0.3, 0.22)

    # ------------------------------------------------------------ columns
    def ring(i, j):
        return i == 0 or i == nb or j == 0 or j == nd

    def inner(i, j):
        return nd >= 3 and nb >= 4 and (i == 1 or i == nb - 1 or j == 1 or j == nd - 1) and 1 <= i <= nb - 1 and 1 <= j <= nd - 1

    seg = 12 if detail >= 1 else 10
    for i in range(nb + 1):
        for j in range(nd + 1):
            if not ring(i, j) and not inner(i, j):
                continue
            cx, cz = xs[i], zs[j]
            p = B(cx, 0, cz)
            # the round foundation stone on its square seat
            cbox('granite', R * 3.6, 0.07, R * 3.6, cx, base, cz)
            lathe('granite', [(0, base + 0.07), (R * 1.55, base + 0.07), (R * 1.42, base + 0.13), (R * 1.3, base + 0.16), (0, base + 0.16)], p.x, p.y, 0, seg=12)
            # swelling column (배흘림): fullest a third of the way up, as the code's lathe
            prof = [(0, base + 0.16)]
            for k in range(5):
                t = k / 4
                r = R * (0.93 + 0.07 * min(1, t / 0.33) - 0.13 * max(0, t - 0.4) / 0.6)
                prof.append((r, base + 0.16 + (H - 0.16) * t))
            prof.append((0, top))
            lathe(timber, prof, p.x, p.y, 0, seg=seg - 2)
            # the bearing block (주두), flared at the foot
            lathe('paint', [(0, top - 0.02), (R * 0.95, top - 0.02), (R * 1.15, top + 0.08), (R * 1.15, top + 0.18), (0, top + 0.18)], p.x, p.y, 0, seg=4, a0=math.pi / 4)

    # ------------------------------------------------------------ tie beams, struts, bracket arms, purlins
    braH = 0.2 if rank == 'plain' else 0.78 if royal else 0.5
    yP = top + braH
    beam = 'band' if royal else 'timberDark'
    perim = []
    for i in range(nb):
        for j in (0, nd):
            perim.append(((xs[i], zs[j]), (xs[i + 1], zs[j])))
    for j in range(nd):
        for i in (0, nb):
            perim.append(((xs[i], zs[j]), (xs[i], zs[j + 1])))
    for (p, q) in perim:
        cbar(beam, (p[0], top - 0.16, p[1]), (q[0], top - 0.16, q[1]), 0.22, 0.32)
        if rank != 'plain':
            mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            span = math.hypot(q[0] - p[0], q[1] - p[1])
            for s in (-1, 1):
                end = p if s < 0 else q
                t = min(0.42, 0.75 / span) * 2
                foot = (mid[0] + (end[0] - mid[0]) * t, mid[1] + (end[1] - mid[1]) * t)
                cbar('paint', (foot[0], top + 0.03, foot[1]), (mid[0], yP - 0.2, mid[1]), 0.1, 0.12)
            cbox('paint', 0.22, 0.14, 0.22, mid[0], yP - 0.3, mid[1])

    # ------------------------------------------------------------ roof shape (hall.ts roofY, exactly)
    over = 2.5 if royal else 1.8 if rank == 'office' else 1.3
    gable = kind == 'gable'
    ex = W / 2 + (0.95 if gable else over)
    ez = D / 2 + over
    pitch = 0.8 if thatch else 0.66 if royal else 0.6

    def f(d):
        return pitch * (0.7 * d + (0.3 * d * d) / ez)
    y0 = yP + 0.3 - f(over)
    dg = min(ez * 0.72, over + bays[0] * (1 if royal else 0.8))
    xg = ex - dg
    lift = 0.85 if royal else 0.5 if rank == 'office' else 0.25

    def roofY(px, pz):
        ax, az = abs(px), abs(pz)
        dz, dx = ez - az, ex - ax
        if gable:
            d = dz
        elif kind == 'hip':
            d = min(dz, dx)
        else:
            d = dz if ax <= xg else min(dz, dx)
        up = 0.25 * lift * (ax / ex) ** 3 if gable else lift * (ax / ex) ** 3 * (az / ez) ** 3
        return y0 + f(max(0.0, d)) + up
    yR = y0 + f(ez)
    xr = ex if gable else max(0.6, ex - ez) if kind == 'hip' else xg

    def purlin(off, r):
        # the code's eave purlin rides at yP and breaks through the low eave; here it sits under the tile
        hx, hz = W / 2 + off, D / 2 + off
        yy = min(yP, roofY(0, hz) - 0.32, roofY(hx, 0) - 0.32) if off else yP
        c = [(-hx, yy, -hz), (hx, yy, -hz), (hx, yy, hz), (-hx, yy, hz)]
        for k in range(4):
            cbar(timber, c[k], c[(k + 1) % 4], r * 2, r * 2, True)
    purlin(0, 0.14)
    if royal:
        purlin(0.92, 0.12)

    def arm(cx, cz, yy, reach, along_x, outward=0.0):
        """A shaped bracket arm (첨차 / 살미): straight on top, cut back in a curve underneath at each end."""
        h, w = 0.17, 0.17
        L = reach * 2 if not outward else reach + 0.3
        c0 = 0.0 if not outward else outward * reach / 2
        prof = [(-L / 2, h * 0.45), (-L / 2 + 0.06, h * 0.12), (-L / 2 + 0.16, 0.0), (L / 2 - 0.16, 0.0), (L / 2 - 0.06, h * 0.12), (L / 2, h * 0.45), (L / 2, h), (-L / 2, h)]
        # the code's roof comes down lower than its arms at the eaves and under the hips; keep each under the soffit
        ends = [(cx + c0 - L / 2, cz), (cx + c0 + L / 2, cz)] if along_x else [(cx, cz + c0 - L / 2), (cx, cz + c0 + L / 2)]
        yy = min([yy] + [roofY(ex_, ez_) - 0.3 - h for (ex_, ez_) in ends])
        if along_x:
            bkit.extrude_profile('paint', prof, w, B(cx + c0, yy, cz), 0.0)
        else:
            bkit.extrude_profile('paint', prof, w, B(cx, yy, cz + c0), math.pi / 2)

    def block_(px, py, pz):
        # a small bearing block (소로), lowered where the eave comes down on it
        cbox('paint', 0.2, 0.12, 0.2, px, min(py, roofY(px, pz) - 0.42), pz)

    if rank != 'plain':
        for i in range(nb + 1):
            for j in range(nd + 1):
                if not ring(i, j):
                    continue
                cx, cz = xs[i], zs[j]
                outX = -1 if i == 0 else 1 if i == nb else 0
                outZ = -1 if j == 0 else 1 if j == nd else 0
                for t in range(2 if royal else 1):
                    yy = top + 0.2 + t * 0.3
                    reach = 0.55 + t * 0.32
                    if outZ:
                        arm(cx, cz, yy, reach, True)
                        for s in (-1, 1):
                            block_(cx + s * (reach - 0.1), yy + 0.17, cz)
                        arm(cx, cz, yy, reach, False, outZ)
                        block_(cx, yy + 0.17, cz + outZ * (reach + 0.05))
                    if outX:
                        arm(cx, cz, yy, reach, False)
                        for s in (-1, 1):
                            block_(cx, yy + 0.17, cz + s * (reach - 0.1))
                        arm(cx, cz, yy, reach, True, outX)
                        block_(cx + outX * (reach + 0.05), yy + 0.17, cz)


    # ------------------------------------------------------------ tiles: pans, round covers, end tiles, soffit
    pitchW = 0.6 if thatch else 0.33
    rT = 0.088
    # one sheet per row: the pan's edges low, the half-round cover raised in the middle (smooth-shaded)
    cover = [(-pitchW * 0.53, 0.0), (-rT * 0.85, rT * 0.6), (0.0, rT * 1.0), (rT * 0.85, rT * 0.6), (pitchW * 0.53, 0.0)]
    step = 1.3 if detail >= 1 else 1.5

    def sample(fx, fz, tx, tz):
        L = math.hypot(tx - fx, tz - fz)
        n = max(1, math.ceil(L / step))
        return [(fx + (tx - fx) * k / n, roofY(fx + (tx - fx) * k / n, fz + (tz - fz) * k / n), fz + (tz - fz) * k / n) for k in range(n + 1)]

    eave_lines = []
    soffit_turn = [0]

    def row(pts, c, out):
        """One run of tile from the eave up: the pan under, a half-round cover over, the lotus end at the eave."""
        cv = B(*c)
        bp = [B(*p) for p in pts]
        half = cv * (pitchW / 2)
        if thatch:
            grid_surface('thatchStraw', [[q - half, q + half] for q in bp], smooth=False)
        if soffit_turn[0] % 3 == 0:
            wide = cv * (pitchW * 1.5)
            under = [[q - wide + Vector((0, 0, -0.11)), q + wide + Vector((0, 0, -0.11))] for q in bp]
            grid_surface('soffit', [list(reversed(r)) for r in under], smooth=False)
        soffit_turn[0] += 1
        if thatch:
            return
        sweep('tile', bp, cv, cover, smooth=True, caps=False)
        o = B(*out)
        t = (bp[1] - bp[0]).normalized()
        e0 = bp[0] - t * 0.01
        beam_between('endTile', e0 + Vector((0, 0, rT * 0.3)), e0 + Vector((0, 0, rT * 0.3)) - t * 0.05, rT * 1.28, rT * 1.28, 6)

    for sz in (-1, 1):
        line = []
        count = max(2, round(2 * ex / pitchW))
        for k in range(count):
            px = -ex + (k + 0.5) * 2 * ex / count
            ax = abs(px)
            hipHere = (not gable) and (kind == 'hip' or ax > xg)
            topZ = max(0.0, ez - (ex - ax)) if hipHere else 0.0
            if ez - topZ < 0.12:
                continue
            pts = sample(px, sz * ez, px, sz * topZ)
            row(pts, (1, 0, 0), (0, 0, sz))
            line.append(pts[0])
        eave_lines.append(line)
    if not gable:
        for sx in (-1, 1):
            line = []
            count = max(2, round(2 * ez / pitchW))
            for k in range(count):
                pz = -ez + (k + 0.5) * 2 * ez / count
                topX = ex - (ez - abs(pz))
                if kind == 'hipgable':
                    topX = max(topX, xg)
                topX = max(0.0, topX)
                if ex - topX < 0.12:
                    continue
                pts = sample(sx * ex, pz, sx * topX, pz)
                row(pts, (0, 0, 1), (sx, 0, 0))
                line.append(pts[0])
            eave_lines.append(line)
    # the eave board under the tile ends
    for line in eave_lines:
        for k in range(0, len(line) - 1, 2):
            p, q = line[k], line[min(len(line) - 1, k + 2)]
            cbar(timber, (p[0], p[1] - 0.13, p[2]), (q[0], q[1] - 0.13, q[2]), 0.1, 0.1)

    # ------------------------------------------------------------ rafters
    rr = 0.075 if royal else 0.06
    gap = 0.42 if royal else 0.5

    def rafter(fx, fz, tx, tz):
        L = math.hypot(tx - fx, tz - fz)
        n = 2 if L > 4.5 else 1
        pts = [(fx + (tx - fx) * k / n, fz + (tz - fz) * k / n) for k in range(n + 1)]
        for (a, b_) in zip(pts, pts[1:]):
            beam_between('rafter', B(a[0], roofY(*a) - 0.2, a[1]), B(b_[0], roofY(*b_) - 0.2, b_[1]), rr, rr, 5)
    for sz in (-1, 1):
        px = -ex + 0.35
        while px <= ex - 0.35:
            ax = abs(px)
            hipHere = (not gable) and (kind == 'hip' or ax > xg)
            topZ = max(0.0, ez - (ex - ax)) if hipHere else 0.0
            if ez - topZ >= 0.5:
                rafter(px, sz * (ez - 0.1), px, sz * topZ)
            px += gap
    if not gable:
        for sx in (-1, 1):
            pz = -ez + 0.35
            while pz <= ez - 0.35:
                topX = ex - (ez - abs(pz))
                if kind == 'hipgable':
                    topX = max(topX, xg + 0.35)   # stop short of the gable, which stands above the hip
                topX = max(0.0, topX)
                if ex - topX >= 0.5:
                    rafter(sx * (ex - 0.1), pz, sx * topX, pz)
                pz += gap

    # ------------------------------------------------------------ ridges, hips, gables, finials
    def ridge_bar(pts, w, h):
        bp = [B(*p) for p in pts]
        for (a, b_) in zip(bp, bp[1:]):
            # a stack of ridge tiles (적새) under a round cap
            square_between('ridge', a - Vector((0, 0, h / 2)), b_ - Vector((0, 0, h / 2)), w, h)
            beam_between('tile', a + Vector((0, 0, 0.02)), b_ + Vector((0, 0, 0.02)), w * 0.3, w * 0.3, 8)
    rh = 0.5 if royal else 0.34
    if not thatch:
        ridge_bar([(-xr, yR + rh / 2, 0), (xr, yR + rh / 2, 0)], 0.4 if royal else 0.3, rh)
        for sx in (-1, 1):
            for sz in (-1, 1):
                if gable:
                    pts = [(p[0], p[1] - 0.18, p[2]) for p in sample(sx * (ex - 0.06), sz * ez, sx * (ex - 0.06), 0)]
                    for (a, b_) in zip(pts, pts[1:]):
                        cbar('timberDark', a, b_, 0.07, 0.32)
                    top2 = [(p[0], p[1] + 0.12, p[2]) for p in sample(sx * (ex - 0.12), sz * ez, sx * (ex - 0.12), 0)]
                    ridge_bar(top2, 0.24, 0.2)
                    continue
                pts = []
                if kind == 'hip':
                    for k in range(7):
                        s = k / 6
                        px, pz = sx * (xr + s * (ex - xr)), sz * s * ez
                        pts.append((px, roofY(px, pz) + 0.15, pz))
                else:
                    for k in range(4):
                        pz = sz * (ez - dg) * k / 3
                        pts.append((sx * xg, roofY(sx * (xg - 0.02), pz) + 0.15, pz))
                    for k in range(1, 5):
                        s = k / 4
                        px, pz = sx * (xg + s * dg), sz * (ez - dg + s * dg)
                        pts.append((px, roofY(px, pz) + 0.15, pz))
                ridge_bar(pts, 0.3 if royal else 0.24, 0.3 if royal else 0.22)
                # the hip rafter out to the eave corner, and a small end tile on the hip's foot
                tip = (sx * (ex - 0.05), roofY(sx * ex, sz * ez) - 0.24, sz * (ez - 0.05))
                cbar(timber, (sx * W / 2, yP + 0.05, sz * D / 2), tip, 0.2, 0.26)
            if kind == 'hipgable':
                gx = sx * (xg - 0.22)
                yb = y0 + f(dg) + 0.02
                hz = ez - dg
                tri = [B(gx, yb, -hz), B(gx, yb, hz), B(gx, yR - 0.05, 0)]
                # the boarded gable (박공), set back under the tile
                n = 8
                rows = [[tri[0].lerp(tri[2], k / n), tri[1].lerp(tri[2], k / n)] for k in range(n + 1)]
                grid_surface('plaster', rows if sx > 0 else [list(reversed(r)) for r in rows], smooth=False)
                for s2 in (-1, 1):
                    cbar('timber', (gx + sx * 0.05, yb + 0.1, s2 * hz), (gx + sx * 0.05, yR - 0.1, 0), 0.08, 0.3)
                cbox('paint', 0.07, 0.75, 0.3, gx + sx * 0.1, yR - 1.05, 0)
                cbox('gilt', 0.08, 0.14, 0.14, gx + sx * 0.12, yR - 0.62, 0)
            if spec.get('chimi', royal):
                # the owl-tail finial (치미), after Hwangnyongsa's: the code's outline, with feather steps down its back
                s = 1.0 if royal else 0.62

                def bez(p0, p1, p2, p3, n=8):
                    return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(p0, p1, p2, p3)) for t in [k / n for k in range(1, n + 1)]]
                outline = [(-0.5, 0), (0.42, 0)] + bez((0.42, 0), (0.74, 0.5), (0.62, 1.25), (-0.18, 1.62)) + bez((-0.18, 1.62), (0.1, 1.2), (0.02, 0.72), (-0.5, 0.42))[:-1]
                pts = [(sx * u * s, v * s) for (u, v) in outline]
                if sx < 0:
                    pts = list(reversed(pts))
                org = B(sx * (xr - 0.42 * s), yR + rh * 0.6, 0)
                bkit.extrude_profile('chimi', pts, 0.34 * s, org, 0.0)
                for k in range(4):
                    box('chimi', org.x + sx * (0.02 + k * 0.07) * s, 0, org.z + (0.25 + k * 0.3) * s + 0.17 * s, 0.05 * s, 0.4 * s, 0.34 * s, ry=sx * 0.5)
    else:
        cbar('straw', (-xr, yR + 0.1, 0), (xr, yR + 0.1, 0), 0.5, 0.5, True)
    if gable:
        for sx in (-1, 1):
            gx = sx * W / 2
            tri = [B(gx, yP, -D / 2), B(gx, yP, D / 2), B(gx, roofY(gx, 0) - 0.2, 0)]
            rows = [[tri[0].lerp(tri[2], k / 6), tri[1].lerp(tri[2], k / 6)] for k in range(7)]
            grid_surface('earth' if thatch else 'plaster', rows if sx > 0 else [list(reversed(r)) for r in rows], smooth=False)

    # ------------------------------------------------------------ the roof frame seen from inside
    for i in (range(0, nb + 1) if gable else range(1, nb)):
        bx = xs[i]
        if abs(bx) > xr - 0.3 and not gable:
            continue
        cbar('rafter', (bx, yP - 0.05 - 0.21, -D / 2), (bx, yP - 0.05 - 0.21, D / 2), 0.3, 0.42)
        hf = D / 4
        yMid = min((yP + yR) / 2, roofY(bx, hf) - 0.5)
        cbar('rafter', (bx, yMid - 0.15, -hf), (bx, yMid - 0.15, hf), 0.24, 0.3)
        for s in (-1, 1):
            cbox('rafter', 0.22, yMid - yP - 0.15, 0.22, bx, yP + 0.15, s * hf)
        cbox('rafter', 0.22, max(0.1, yR - yMid - 0.5), 0.22, bx, yMid + 0.15, 0)
    cbar('rafter', (-xr, yR - 0.42, 0), (xr, yR - 0.42, 0), 0.26, 0.26, True)

    # ------------------------------------------------------------ walls, windows, doorways
    wall_top = top - 0.31
    faces = spec.get('faces', {})

    def face_of(side, k, n):
        f0 = faces.get(side)
        if not f0:
            return 'wall'
        if isinstance(f0, str):
            return f0
        return f0[min(k, n - 1)] if min(k, n - 1) < len(f0) else 'wall'

    def panel(side, k, n, p, q):
        face = face_of(side, k, n)
        if face == 'open':
            return
        L = math.hypot(q[0] - p[0], q[1] - p[1]) - R * 1.6
        mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        a = SIDE_YAW[side]
        hgt = wall_top - base

        def at(u, y, w, h, d, mat):
            lx, lz = local(u, 0, a)
            cbox(mat, w, h, d, mid[0] + lx, base + y, mid[1] + lz, a)
        at(0, 0, L, 0.2, 0.2, timber)   # the sill beam
        if face == 'wall':
            at(0, 0.2, L, hgt - 0.2, 0.12, 'plaster')
            at(0, hgt * 0.56, L, 0.14, 0.17, timber)
            if L > 3:
                at(0, 0.2, 0.14, hgt - 0.2, 0.17, timber)
        elif face == 'window':
            sill = 0.95
            head = min(hgt - 0.5, 2.5)
            at(0, 0.2, L, sill - 0.2, 0.12, 'plaster')
            at(0, sill, L, 0.12, 0.2, timber)
            at(0, head, L, 0.12, 0.2, timber)
            at(0, head + 0.12, L, hgt - head - 0.12, 0.12, 'plaster')
            nbar = max(3, round(L / 0.16))
            for i in range(nbar):
                u = -L / 2 + (i + 0.5) * L / nbar
                lx, lz = local(u, 0, a)
                cbox('lattice', 0.045, head - sill - 0.12, 0.045, mid[0] + lx, base + sill + 0.12, mid[1] + lz, a + math.pi / 4)
        else:
            dh = min(hgt - 0.35, 3.1 if royal else 2.4)
            dw = min(L - 0.36, 3.2 if royal else 2.2)
            jamb = (L - dw) / 2
            for s in (-1, 1):
                at(s * (dw / 2 + 0.09), 0, 0.18, dh + 0.2, 0.22, timber)
                if jamb > 0.3:
                    at(s * (dw / 2 + 0.18 + (jamb - 0.18) / 2), 0.2, jamb - 0.18, hgt - 0.2, 0.12, 'plaster')
                # the pivot sockets the leaves turn in
                at(s * (dw / 2 - 0.05), 0.2, 0.16, 0.08, 0.3, 'granite')
            at(0, dh, dw + 0.36, 0.2, 0.22, timber)
            if hgt - dh - 0.2 > 0.1:
                at(0, dh + 0.2, dw + 0.36, hgt - dh - 0.2, 0.12, 'plaster')
            # a stone threshold under the leaves
            at(0, 0.0, dw, 0.06, 0.34, 'granite')

    for i in range(nb):
        panel('s', i, nb, (xs[i], zs[nd]), (xs[i + 1], zs[nd]))
        panel('n', nb - 1 - i, nb, (xs[i], zs[0]), (xs[i + 1], zs[0]))
    for j in range(nd):
        panel('e', nd - 1 - j, nd, (xs[nb], zs[j]), (xs[nb], zs[j + 1]))
        panel('w', j, nd, (xs[0], zs[j]), (xs[0], zs[j + 1]))

    return {'W': W, 'D': D, 'pw': pw, 'pd': pd, 'floor': base + 0.02, 'ridge': yR + rh, 'ex': ex, 'ez': ez, 'roofY': roofY}


# ------------------------------------------------------------------ materials

def materials():
    """Silla stone, cinnabar and brown timber, green-painted brackets, lime plaster, grey tile."""
    M = {}
    bkit.dressed_stone(M, 'stone', tint=(0.34, 0.31, 0.27), pieces=False)
    bkit.dressed_stone(M, 'granite', tint=(0.38, 0.35, 0.31), pieces=False)
    for nm, tint in (('core', (0.25, 0.23, 0.2)),):
        bkit.flat(M, nm, tint, 0.95)
    # floor of square grey bricks (전돌), ~0.3 m, joints dark
    nt, b = make(M, 'paving', 0.9)
    c = coord(nt)
    col = ramp(nt, noise(nt, 4, 6, c), [(0.3, (0.17, 0.165, 0.155)), (0.7, (0.24, 0.23, 0.215))])
    col = mix_rgb(nt, ramp(nt, bkit.voronoi(nt, 3.0, bkit.scaled(nt, c, 1, 1, 0), feature='DISTANCE_TO_EDGE', randomness=0.0), [(0.0, (1, 1, 1)), (0.03, (0, 0, 0))]), col, (0.07, 0.065, 0.06))
    link(nt, col, b.inputs['Base Color'])
    bkit.timber(M, 'timber', lo=(0.30, 0.075, 0.045), hi=(0.40, 0.12, 0.07), lacquer=True, wear=0.02)
    bkit.timber(M, 'timberDark', lo=(0.075, 0.035, 0.018), hi=(0.14, 0.07, 0.038), lacquer=False, wear=0.02)
    bkit.timber(M, 'rafter', lo=(0.09, 0.045, 0.025), hi=(0.16, 0.085, 0.05), lacquer=False, wear=0.015)
    bkit.timber(M, 'soffit', lo=(0.24, 0.16, 0.1), hi=(0.36, 0.25, 0.16), lacquer=False, wear=0)
    bkit.timber(M, 'lattice', lo=(0.14, 0.075, 0.04), hi=(0.22, 0.12, 0.07), lacquer=False, wear=0.008)
    # painted beam band (단청 머리초 in its oldest, plainest form): green with a cinnabar border
    nt, b = make(M, 'band', 0.6)
    c = coord(nt)
    stripe = bkit.wave(nt, 3.0, 0.4, 1.0, c, 'Z')
    col = mix_rgb(nt, ramp(nt, stripe, [(0.42, (0, 0, 0)), (0.46, (1, 1, 1)), (0.6, (1, 1, 1)), (0.64, (0, 0, 0))]), (0.07, 0.16, 0.13), (0.38, 0.09, 0.05))
    col = mix_rgb(nt, edge_mask(nt, 0.02), col, (0.5, 0.42, 0.3))
    link(nt, col, b.inputs['Base Color'])
    nt, b = make(M, 'paint', 0.6)
    link(nt, mix_rgb(nt, edge_mask(nt, 0.015), ramp(nt, noise(nt, 6, 5, coord(nt)), [(0.35, (0.05, 0.12, 0.1)), (0.7, (0.07, 0.15, 0.125))]), (0.36, 0.3, 0.18)), b.inputs['Base Color'])
    bkit.plaster(M, 'plaster', lo=(0.66, 0.63, 0.56), hi=(0.76, 0.73, 0.66), grime=(0.0, 0.9))
    bkit.roof_tile(M, 'tile', base=(0.1, 0.1, 0.098), moss=0.5)
    bkit.roof_tile(M, 'roofSurface', base=(0.06, 0.06, 0.058), moss=0.3)
    bkit.roof_tile(M, 'ridge', base=(0.085, 0.085, 0.082), moss=0.4)
    bkit.roof_tile(M, 'endTile', base=(0.12, 0.12, 0.115), moss=0.2)
    bkit.roof_tile(M, 'chimi', base=(0.11, 0.105, 0.1), moss=0.3)
    nt, b = make(M, 'gilt', 0.3, 1.0)
    link(nt, ramp(nt, noise(nt, 20, 4, coord(nt)), [(0.4, (0.55, 0.38, 0.12)), (0.7, (0.8, 0.6, 0.25))]), b.inputs['Base Color'])
    bkit.iron(M, 'iron')
    bkit.thatch(M, 'straw')
    bkit.thatch(M, 'thatchStraw')
    bkit.plaster(M, 'earth', lo=(0.36, 0.28, 0.2), hi=(0.46, 0.37, 0.27))
    return M
