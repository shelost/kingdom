"""
The nine-storey wooden pagoda of Hwangnyongsa (황룡사 구층목탑), Silla's capital, raised in 645.

    ~/blender/blender -b --python scripts/blender/hwangnyongsa-pagoda.py -- \
        static/models/sites/hwangnyongsa-pagoda.glb [--preview <png>] [--quick]

RECORD (Samguk Yusa, 황룡사구층탑; the 872 sarira-pillar record 찰주본기; the 1976-83 excavation as the Encyclopedia
of Korean Culture gives it): raised in 645, the fourteenth year of Queen Seondeok, at Jajang's urging, by the
Baekje master Abiji with two hundred craftsmen under Yongchun; nine storeys, one for each neighbour to be
subdued; 225 feet in all, 42 for the iron finial and 183 below it (with the Goguryeo foot of about 35 cm,
some 80 m, which is the figure usually given). The site keeps a square platform about 22 m a side, a plan
of seven bays by seven on a grid of 8 by 8 column stones, and the great central pillar stone (심초석) under
the mast. Burnt by the Mongols in 1238.
READING: everything above the platform. No drawing survives. The storeys follow the nearest standing
relatives, the pagodas Baekje-trained builders raised in Japan in the same century (Horyu-ji): square
storeys, each a little narrower than the one below, a deep tiled roof on bracket sets at every storey,
plastered walls between red columns, a door in the middle bay of each face, and a gilt-bronze finial of a
dew basin, an inverted bowl, an upturned flower, nine rings, a water flame and a jewel. Bays narrow from
seven a face to five and three as the tower rises; the roofs curve up at the corners in the Korean way.
The colours: red-ochre columns, green-painted brackets and rafters with red ends, white walls, grey tiles.
INVENTION: the storey heights and overhangs (set to reach 64 m at the top roof and 80 m at the jewel), the
bracket set's shape, the door leaves, the stairs' form.

Z is up; the doors face along the axes (south is -Y, three.js +z). The origin is on the ground at the
centre of the platform; the platform's top is at 1.5 m.
"""
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit  # noqa: E402
import sitekit as sk  # noqa: E402
from bkit import box, cyl, lathe, part  # noqa: E402

OUT, PREVIEW, QUICK, TEX = bkit.args()
bkit.reset()
random.seed(645)

PLAT = 11.1          # half the platform
PH = 1.5             # platform height
BODY_TOP = 64.0      # the top roof's peak (183 Goguryeo feet)
TOP = 80.0           # the jewel's tip (225 feet)


def surface(name, rows, uv=None, smooth=True):
    """Quads between rows of points; uv(i, j) -> (u, v) for each vertex, written to 'UVMap'."""
    p = part(name)
    bm = p.bm
    vs = [[bm.verts.new(Vector(q)) for q in row] for row in rows]
    out = []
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
            out.append(f)
    return out


# ------------------------------------------------------------------ the platform, stairs, column stones
def platform():
    # facing stones with posts (우주, 탱주), a moulded cap, the core of rammed earth behind
    cap = 0.22
    sk.ring_course('stone', [(PLAT + 0.12, -0.3), (PLAT + 0.12, 0.08)], PLAT - 0.6, per_side=8)
    sk.ring_course('stone', [(PLAT, 0.08), (PLAT, PH - cap)], PLAT - 0.6, per_side=12)
    for s in range(4):
        rz = s * math.pi / 2
        c, sn = math.cos(rz), math.sin(rz)
        for k in range(-3, 4):
            u = k * (2 * PLAT / 7)
            sk.block('stone', c * u + sn * (PLAT + 0.04), sn * u - c * (PLAT + 0.04), (0.08 + PH - cap) / 2, 0.34, 0.2, PH - cap - 0.09, rz=rz)
    sk.ring_course('stone', [(PLAT + 0.1, PH - cap), (PLAT + 0.16, PH - cap + 0.08), (PLAT + 0.16, PH)], PLAT - 0.7, per_side=10)
    sk.block('ground', 0, 0, PH - 0.04, 2 * PLAT - 0.5, 2 * PLAT - 0.5, 0.06)
    # a flight of steps in the middle of each face
    for s in range(4):
        rz = s * math.pi / 2
        c, sn = math.cos(rz), math.sin(rz)
        n = 6
        for k in range(n):
            d = PLAT + 0.3 + (n - k) * 0.36
            z = PH * (k + 1) / n
            sk.block('stone', sn * (d - 0.18), -c * (d - 0.18), z / 2 - 0.05, 3.2 if s % 2 == 0 else 3.2, 0.4, z + 0.1, rz=rz)
        for e in (-1, 1):
            u = e * 1.8
            a = Vector((c * u + sn * (PLAT + 0.1), sn * u - c * (PLAT + 0.1), PH))
            b = Vector((c * u + sn * (PLAT + 0.3 + n * 0.36 + 0.2), sn * u - c * (PLAT + 0.3 + n * 0.36 + 0.2), 0.12))
            bkit.square_between('stone', a, b, 0.32, 0.3)


# ------------------------------------------------------------------ a storey: columns, walls, brackets
COL = 'column'


def storey(z0, half, bays, col_h, col_r, door=True):
    """Columns on the square of half-width `half`, `bays` a face; plaster walls between them with a door in
    the middle bay; a lintel and a bracket set on every column. Returns the top of the bracketing."""
    step = 2 * half / bays
    pts = [-half + step * i for i in range(bays + 1)]
    cols = set()
    for x in pts:
        cols.add((round(x, 4), -half))
        cols.add((round(x, 4), half))
        cols.add((-half, round(x, 4)))
        cols.add((half, round(x, 4)))
    for (x, y) in cols:
        # a little entasis: widest a third of the way up
        cyl(COL, x, y, z0, z0 + col_h * 0.35, col_r * 0.97, col_r, 12)
        cyl(COL, x, y, z0 + col_h * 0.35, z0 + col_h, col_r, col_r * 0.88, 12)
        if z0 < PH + 0.5:
            # the column stone under it
            sk.block('stone', x, y, z0 - 0.06, col_r * 3.0, col_r * 3.0, 0.14, taper=0.05)
    wt = 0.16
    for s in range(4):
        rz = s * math.pi / 2
        c, sn = math.cos(rz), math.sin(rz)
        for i in range(bays):
            u0, u1 = pts[i] + col_r * 0.8, pts[i + 1] - col_r * 0.8
            um = (u0 + u1) / 2
            w = u1 - u0
            cx, cy = c * um + sn * half, sn * um - c * half
            mid = door and i == bays // 2
            if mid:
                # a door of two leaves, set back, under a transom
                dh = col_h * 0.78
                box('door', cx - sn * 0.06, cy + c * 0.06, z0 + dh / 2, w if s % 2 == 0 else wt, wt if s % 2 == 0 else w, dh)
                box('wall', cx, cy, z0 + dh + (col_h - dh) / 2, w if s % 2 == 0 else wt, wt if s % 2 == 0 else w, col_h - dh)
                for e in (-1, 1):
                    box(COL, cx + c * e * (w / 2 - 0.05), cy + sn * e * (w / 2 - 0.05), z0 + dh / 2, 0.12 if s % 2 == 0 else wt + 0.06, wt + 0.06 if s % 2 == 0 else 0.12, dh)
                box(COL, cx, cy, z0 + dh, w + 0.1 if s % 2 == 0 else wt + 0.06, wt + 0.06 if s % 2 == 0 else w + 0.1, 0.12)
            else:
                # a plastered wall with a low timber sill and a middle rail
                box('wall', cx, cy, z0 + col_h / 2, w if s % 2 == 0 else wt, wt if s % 2 == 0 else w, col_h)
                box(COL, cx, cy, z0 + 0.15, w if s % 2 == 0 else wt + 0.05, wt + 0.05 if s % 2 == 0 else w, 0.3)
                box(COL, cx, cy, z0 + col_h * 0.55, w if s % 2 == 0 else wt + 0.04, wt + 0.04 if s % 2 == 0 else w, 0.14)
        # the lintel (창방) over the columns, and the plate (평방) above it
        L = 2 * half + col_r * 2
        lx, ly = sn * half, -c * half
        box('paint', lx, ly, z0 + col_h - 0.18, L if s % 2 == 0 else col_r * 1.3, col_r * 1.3 if s % 2 == 0 else L, 0.36)
        box('paint', lx, ly, z0 + col_h + 0.1, (L + 0.3) if s % 2 == 0 else col_r * 1.6, col_r * 1.6 if s % 2 == 0 else (L + 0.3), 0.2)
    # bracket sets: on each column a bearing block, a cross-arm along the wall, and two arms stepping out
    zb = z0 + col_h + 0.2
    bh = 0.3 * (col_r / 0.36)
    for (x, y) in cols:
        corner = abs(abs(x) - half) < 1e-3 and abs(abs(y) - half) < 1e-3
        box('paint', x, y, zb + bh * 0.5, col_r * 1.7, col_r * 1.7, bh)
        nx = (1 if x > half - 1e-3 else -1 if x < -half + 1e-3 else 0)
        ny = (1 if y > half - 1e-3 else -1 if y < -half + 1e-3 else 0)
        outs = [(nx, 0), (0, ny)] if corner else [(nx, ny)]
        for ox, oy in outs:
            along = (abs(oy), abs(ox))
            for k, (reach, wide) in enumerate(((0.55, 1.9), (1.1, 1.4))):
                zz = zb + bh * (1.5 + k)
                cxk, cyk = x + ox * reach * col_r / 0.36, y + oy * reach * col_r / 0.36
                # the arm stepping out
                box('paint', x + ox * reach * 0.5 * col_r / 0.36, y + oy * reach * 0.5 * col_r / 0.36, zz,
                    max(0.22, abs(ox) * reach * col_r / 0.36 * 1.4), max(0.22, abs(oy) * reach * col_r / 0.36 * 1.4), bh * 0.9)
                # a cross-arm along the wall with a block on it
                box('paint', cxk, cyk, zz + bh * 0.6, max(0.22, along[0] * wide * col_r / 0.36), max(0.22, along[1] * wide * col_r / 0.36), bh * 0.6)
                box('paint', cxk, cyk, zz + bh * 1.1, col_r * 1.2, col_r * 1.2, bh * 0.45)
        if corner:
            # the diagonal arm under the corner
            for k in range(3):
                r = (0.5 + 0.55 * k) * col_r / 0.36
                box('paint', x + (1 if x > 0 else -1) * r * 0.7, y + (1 if y > 0 else -1) * r * 0.7, zb + bh * (1.5 + k), 0.26, 1.2 * col_r / 0.36, bh * 0.9,
                    rz=math.atan2(y, x) + math.pi / 2)
    top = zb + bh * 4.2
    # the wall plate that carries the rafters, all round
    for s in range(4):
        rz = s * math.pi / 2
        c, sn = math.cos(rz), math.sin(rz)
        r = half + 1.1 * col_r / 0.36
        L = 2 * r + 0.3
        box('paint', sn * r, -c * r, top - 0.15, L if s % 2 == 0 else 0.3, 0.3 if s % 2 == 0 else L, 0.3)
    # a dark ceiling over the bays, so nothing shows through between the brackets
    box('dark', 0, 0, top - 0.25, 2 * half + 1.4 * col_r / 0.36, 2 * half + 1.4 * col_r / 0.36, 0.1)
    return top


# ------------------------------------------------------------------ a roof: curved, lifted at the corners, tiled
PITCH = 0.44          # one cover-tile row to the next


def roof(z_eave, eave, inner, z_in, lift, sweep_out, plate, sag=0.25, rows=5, top=False):
    """A tiled roof between the eave square (half `eave`, at z_eave) and the wall of the storey above (half
    `inner`, at z_in). The slope is concave; the corners lift by `lift` and push out by `sweep_out`; the eave
    line sags inward a little in the middle of each face (안허리). Cover tiles run down the slope.
    top=True closes it to a point (the top roof, a pyramid with a finial)."""
    def edge_half(u):
        return eave + sweep_out * abs(u) ** 3 - sag * (1 - u * u)

    ncol = max(24, int(round(2 * eave / PITCH)))
    ncol -= ncol % 2
    tiles = []
    for s in range(4):
        rz = s * math.pi / 2
        c, sn = math.cos(rz), math.sin(rz)
        rows_pts = []
        for j in range(rows + 1):
            t = j / rows
            # concave slope: flatter at the eave, steeper above
            zt = z_eave + (z_in - z_eave) * (t ** 1.55)
            wrow = []
            k = 0
            sub = 3     # vertices per tile pitch: pan, cover, pan
            for i in range(ncol * sub + 1):
                u = -1 + 2 * i / (ncol * sub)
                he = edge_half(u)
                hi = inner if not top else 0.35
                h = he + (hi - he) * t
                # along the face the row's half-length follows the hips (the diagonals)
                x = u * h
                y = -h
                zl = lift * (abs(u) ** 2.6) * (1 - t) ** 1.4
                cov = 0.07 if i % sub == 1 else -0.02
                cov *= (1 - 0.6 * t) if not top else (1 - t)
                if abs(u) > 0.985:
                    cov = 0.0
                z = zt + zl + cov
                wrow.append((c * x - sn * y, sn * x + c * y, z))
            rows_pts.append(wrow)
        tiles += surface('tile', rows_pts, uv=lambda a, b, _t=rows: (a / (3.0 * 2.0), b / _t * 4.0))
        # the eave: a fascia of rafter ends under the tile edge, and the soffit back to the bracket line
        fascia = []
        soff = []
        for i in range(ncol + 1):
            u = -1 + 2 * i / ncol
            he = edge_half(u)
            x, y = u * he, -he
            zl = lift * abs(u) ** 2.6
            p0 = (c * x - sn * y, sn * x + c * y)
            fascia.append([(p0[0], p0[1], z_eave + zl - 0.05), (p0[0], p0[1], z_eave + zl - 0.45)])
            # the soffit (the rafters' underside) rises from the eave to the wall plate over the brackets
            hb = plate[0]
            x2, y2 = u * hb, -hb
            soff.append([(p0[0], p0[1], z_eave + zl - 0.45), (c * x2 - sn * y2, sn * x2 + c * y2, plate[1])])
        surface('rafter', [[r[0] for r in fascia], [r[1] for r in fascia]], smooth=False)
        surface('rafter', [[r[1] for r in soff], [r[0] for r in soff]], smooth=False)
        # the hip ridge: a stack of ridge tiles down the diagonal, ending in a lifted tip
        pts = []
        for j in range(rows + 1):
            t = j / rows
            zt = z_eave + (z_in - z_eave) * (t ** 1.55)
            he = edge_half(1.0)
            hi = inner if not top else 0.35
            h = he + (hi - he) * t
            zl = lift * (1 - t) ** 1.4
            pts.append((h * (c + sn) * 1.0, h * (sn - c), zt + zl + 0.04))
        if j:
            dx, dy = c + sn, sn - c
            bkit.sweep('ridge', pts, (-dy, dx, 0), [(-0.2, -0.05), (-0.17, 0.2), (0.0, 0.28), (0.17, 0.2), (0.2, -0.05)], smooth=True, caps=True)
            # the roof-end tile at the tip of the hip
            e = pts[0]
            sk.blob('ridge', bkit.mat4(), (e[0], e[1], e[2] + 0.12), (0.26, 0.26, 0.3), seg=10, rings=6)
    return tiles


# ------------------------------------------------------------------ build it
platform()
N = 9
BAYS = [7, 7, 5, 5, 5, 5, 3, 3, 3]
HALF0, HALF9 = 9.6, 5.2
z = PH + 0.06
roof_tops = []
# heights: the first storey tallest; then a steady rhythm, scaled to reach BODY_TOP at the last roof's peak
COLH = [5.6] + [4.25 - 0.07 * i for i in range(1, N)]
for i in range(N):
    t = i / (N - 1)
    half = HALF0 + (HALF9 - HALF0) * t
    nxt = HALF0 + (HALF9 - HALF0) * min(1.0, (i + 1) / (N - 1)) if i < N - 1 else 0.0
    col_r = 0.36 - 0.012 * i
    top = storey(z, half, BAYS[i], COLH[i], col_r)
    over = 3.4 - 0.13 * i
    eave = half + over
    z_eave = top - 0.2
    if i < N - 1:
        z_in = z_eave + 1.35 - 0.04 * i
        roof(z_eave, eave, nxt + 0.25, z_in, lift=0.55 - 0.025 * i, sweep_out=0.8 - 0.04 * i, plate=(half + 1.1 * col_r / 0.36 + 0.15, top), sag=0.22)
        # the short wall over the roof where the next storey starts (a balcony-less step)
        z = z_in - 0.05
    else:
        peak = z_eave + 5.2
        roof(z_eave, eave, 0.0, peak, lift=0.42, sweep_out=0.55, plate=(half + 1.1 * col_r / 0.36 + 0.15, top), sag=0.15, top=True, rows=7)
        z = peak
print('[hwangnyongsa] body top', round(z, 2))

# ------------------------------------------------------------------ the finial (상륜부), gilt bronze on an iron mast
zf = z - 0.35
fin = TOP - zf
# dew basin (노반): a square stepped block; inverted bowl (복발); upturned flower (앙화)
FS = 1.7
sk.loft('gilt', [(zf, -0.95 * FS, 0.95 * FS, -0.95 * FS, 0.95 * FS), (zf + 0.55 * FS, -0.95 * FS, 0.95 * FS, -0.95 * FS, 0.95 * FS),
                 (zf + 0.62 * FS, -0.8 * FS, 0.8 * FS, -0.8 * FS, 0.8 * FS)])
lathe('gilt', [(r * FS, h * FS) for r, h in [(0.82, 0.0), (0.9, 0.18), (0.86, 0.45), (0.62, 0.72), (0.3, 0.85), (0.22, 0.9)]], 0, 0, zf + 0.62 * FS, 24)
lathe('gilt', [(r * FS, h * FS) for r, h in [(0.2, 0.0), (0.55, 0.12), (0.85, 0.42), (0.95, 0.62), (0.7, 0.58), (0.25, 0.45)]], 0, 0, zf + 1.5 * FS, 24)
# the mast and nine rings, narrowing
zr = zf + 2.2 * FS + 0.4
ring_span = fin * 0.5
cyl('gilt', 0, 0, zf + 1.4, TOP - 0.8, 0.26, 0.16, 12)
for k in range(9):
    r = 1.45 - 0.06 * k
    zz = zr + ring_span * k / 8.5
    lathe('gilt', [(0.2, -0.11), (r * 0.92, -0.11), (r, -0.03), (r, 0.03), (r * 0.92, 0.11), (0.2, 0.11)], 0, 0, zz, 28)
# water flame (수연): four openwork vanes, here as thin flame-cut plates
zw = zr + ring_span + 0.5
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    prof = [(0.1, 0.0), (0.55, 0.3), (0.8, 0.9), (0.7, 1.5), (0.85, 2.0), (0.5, 2.4), (0.35, 2.0), (0.1, 2.6)]
    pts = [(r, h) for r, h in prof]
    bkit.extrude_profile('gilt', [(r, h + zw) for r, h in pts] + [(0.1, zw)], 0.04, (0, 0, 0), rz=a)
# dragon cart (용차) and jewel (보주)
lathe('gilt', [(0.0, 0.0), (0.32, 0.1), (0.36, 0.3), (0.2, 0.45), (0.0, 0.5)], 0, 0, zw + 2.8, 18)
lathe('gilt', [(0.0, 0.0), (0.28, 0.12), (0.34, 0.42), (0.22, 0.72), (0.06, 0.92), (0.0, 1.0)], 0, 0, TOP - 1.0, 20)
# the four chains from the rings to the roof's corners
eave_top = HALF9 + 3.4 - 0.13 * 8 + 0.6
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    p0 = Vector((0, 0, zr + ring_span * 0.95))
    p1 = Vector((math.cos(a) * eave_top * 0.92 * math.sqrt(2) * 0.72, math.sin(a) * eave_top * 0.92 * math.sqrt(2) * 0.72, z - 3.3))
    pts = []
    for q in range(13):
        t = q / 12
        p = p0.lerp(p1, t)
        p.z -= math.sin(t * math.pi) * 0.9
        pts.append(tuple(p))
    for q in range(12):
        bkit.beam_between('gilt', pts[q], pts[q + 1], 0.035, 0.035, 5)

sk.chamfer('stone', 0.02)
print('[hwangnyongsa] triangles', sk.tris())

# ------------------------------------------------------------------ materials
M = {}
sk.granite(M, 'stone', base=(0.42, 0.39, 0.34), grime=(-0.2, 0.9), lichen=0.4, streaks=0.3, lichen_pale=(0.5, 0.5, 0.46))
sk.plaster(M, 'ground', base=(0.38, 0.33, 0.26), rough=0.97)
# red ochre (석간주) on the columns and frames, worn darker below
nt, b = sk.timber(M, COL, lo=(0.24, 0.06, 0.035), hi=(0.36, 0.1, 0.055), rough=0.62, grain=0.6, edge=0.02, worn=1.2)
# brackets and plates in green (뇌록) ground with red ochre ends: one paint, the colour shifting by noise
nt, b = sk.timber(M, 'paint', lo=(0.07, 0.2, 0.15), hi=(0.12, 0.28, 0.21), rough=0.66, grain=0.4, edge=0.02, worn=1.3)
nt, b = sk.timber(M, 'rafter', lo=(0.1, 0.22, 0.16), hi=(0.16, 0.3, 0.22), rough=0.7, grain=0.4, edge=0.0)
nt, b = sk.timber(M, 'door', lo=(0.2, 0.06, 0.035), hi=(0.3, 0.1, 0.055), rough=0.6, grain=1.0, edge=0.01, axis='z')
sk.plaster(M, 'wall', base=(0.78, 0.75, 0.68), rough=0.93, grime=None)
# grey fired tile: rows of courses as relief, moss and wash streaks in the pans
nt, b = sk.fired_tile(M, 'tile', base=(0.075, 0.074, 0.072), rough=0.7, moss=0.35)
uvn = nt.nodes.new('ShaderNodeUVMap')
uvn.uv_map = 'UVMap'
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
bkit.link(nt, uvn.outputs['UV'], sep.inputs[0])
course = sk.math_node(nt, 'FRACT', sk.math_node(nt, 'MULTIPLY', sep.outputs['Y'], 3.0))
bkit.bump(nt, b, course, strength=0.6, distance=0.03)
sk.fired_tile(M, 'ridge', base=(0.07, 0.068, 0.066), rough=0.7, moss=0.2)
sk.flat(M, 'dark', (0.03, 0.025, 0.02), 1.0)
sk.gilt(M, 'gilt', rough=0.35, wear=0.45)

VIEWS = (((80.0, -150.0, 26.0), (0, 0, 39.0), 35), ((14.0, -26.0, 4.0), (0, 0, 7.0), 30), ((26.0, -30.0, 70.0), (0, 0, 64.0), 35))
sk.finish(OUT, M, {'stone': 0.5, 'ground': 0.125, COL: 0.5, 'paint': 0.5, 'rafter': 0.25, 'door': 0.125, 'wall': 0.25, 'tile': 1.0,
                   'ridge': 0.25, 'dark': 0.03125, 'gilt': 0.25},
          tex=TEX, preview=PREVIEW, quick=QUICK, views=VIEWS, ao_distance=1.5, ground=0.0, pbr=('stone', 'tile'))
